/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import Dexie, { type Table } from 'dexie';
import type {
  ChassisItem,
  ExteriorItem,
  Inspection,
  InspectionPhoto,
  InteriorItem,
  MechanicalItem,
  PaintComponent,
  TestDriveItem
} from '../types';
import { normalizeExteriorWorkflow } from '../data/exteriorZones';

export type SyncStatus = 'local_only' | 'pending' | 'synced' | 'failed';

type InspectionItem = ExteriorItem | InteriorItem | MechanicalItem | ChassisItem | TestDriveItem;
type InspectionSection = 'exterior' | 'interior' | 'mechanical' | 'chassis' | 'testDrive';

interface StoredInspection extends Omit<
  Inspection,
  'paintThickness' | 'exterior' | 'interior' | 'mechanical' | 'chassis' | 'testDrive' | 'photos'
> {
  sync_status: SyncStatus;
  paint_thickness_average?: number;
  section_notes: Partial<Record<Exclude<InspectionSection, 'exterior'>, string>>;
  section_presence: Record<InspectionSection | 'paintThickness' | 'photos', boolean>;
}

interface StoredInspectionItem {
  id: string;
  inspection_id: string;
  item_id: string;
  section: InspectionSection;
  position: number;
  data: InspectionItem;
  updated_at: string;
  sync_status: SyncStatus;
}

interface StoredPaintMeasurement {
  id: string;
  inspection_id: string;
  component_id: string;
  position: number;
  data: PaintComponent;
  updated_at: string;
  sync_status: SyncStatus;
}

interface StoredInspectionPhoto {
  id: string;
  inspection_id: string;
  photo_id: string;
  category: InspectionPhoto['category'];
  data: InspectionPhoto;
  file_blob?: Blob;
  thumbnail_blob?: Blob;
  uploaded_at: string;
  updated_at: string;
  sync_status: SyncStatus;
}

interface SyncQueueEntry {
  id: string;
  inspection_id: string;
  entity_type: 'inspection';
  entity_id: string;
  operation: 'upsert' | 'delete';
  status: 'pending' | 'failed';
  created_at: string;
  updated_at: string;
  attempts: number;
}

interface AppMetaRecord {
  key: string;
  value: string;
  updated_at: string;
}

class OtosureInspectionDatabase extends Dexie {
  inspections!: Table<StoredInspection, string>;
  inspection_items!: Table<StoredInspectionItem, string>;
  paint_measurements!: Table<StoredPaintMeasurement, string>;
  inspection_photos!: Table<StoredInspectionPhoto, string>;
  sync_queue!: Table<SyncQueueEntry, string>;
  app_meta!: Table<AppMetaRecord, string>;

  constructor() {
    super('otosure_inspection_db');

    this.version(1).stores({
      inspections: 'id, inspector_id, status, updated_at, sync_status',
      inspection_items: 'id, inspection_id, section, updated_at, sync_status',
      paint_measurements: 'id, inspection_id, updated_at, sync_status',
      inspection_photos: 'id, inspection_id, category, uploaded_at, sync_status',
      sync_queue: 'id, inspection_id, entity_type, updated_at, status',
      app_meta: 'key'
    });
  }
}

const db = new OtosureInspectionDatabase();
const LEGACY_STORAGE_KEY = 'otosure_inspections';
const pendingWrites = new Map<string, Promise<void>>();

function recordId(inspectionId: string, childId: string) {
  return `${inspectionId}:${childId}`;
}

function syncQueueId(inspectionId: string) {
  return `inspection:${inspectionId}`;
}

function sanitizePhotoMetadata(photo: InspectionPhoto): InspectionPhoto {
  return {
    ...photo,
    file_url: photo.file_url.startsWith('blob:') ? '' : photo.file_url,
    thumbnail_url: photo.thumbnail_url?.startsWith('blob:') ? undefined : photo.thumbnail_url
  };
}

function hydratePhotoPreview(photo: StoredInspectionPhoto): InspectionPhoto {
  return {
    ...photo.data,
    file_url: photo.file_blob ? URL.createObjectURL(photo.file_blob) : photo.data.file_url,
    thumbnail_url: photo.thumbnail_blob
      ? URL.createObjectURL(photo.thumbnail_blob)
      : photo.data.thumbnail_url
  };
}

function createQueueEntry(inspectionId: string, operation: SyncQueueEntry['operation']): SyncQueueEntry {
  const now = new Date().toISOString();

  return {
    id: syncQueueId(inspectionId),
    inspection_id: inspectionId,
    entity_type: 'inspection',
    entity_id: inspectionId,
    operation,
    status: 'pending',
    created_at: now,
    updated_at: now,
    attempts: 0
  };
}

function splitInspection(inspection: Inspection, syncStatus: SyncStatus) {
  const normalizedInspection = normalizeExteriorWorkflow(inspection);
  const {
    paintThickness,
    exterior,
    interior,
    mechanical,
    chassis,
    testDrive,
    photos,
    ...header
  } = normalizedInspection;

  const storedInspection: StoredInspection = {
    ...header,
    sync_status: syncStatus,
    paint_thickness_average: paintThickness?.rata_rata_keseluruhan,
    section_notes: {
      interior: interior?.catatan_general,
      mechanical: mechanical?.catatan_general,
      chassis: chassis?.catatan_general,
      testDrive: testDrive?.catatan_general
    },
    section_presence: {
      exterior: exterior !== undefined,
      interior: interior !== undefined,
      mechanical: mechanical !== undefined,
      chassis: chassis !== undefined,
      testDrive: testDrive !== undefined,
      paintThickness: paintThickness !== undefined,
      photos: photos !== undefined
    }
  };

  const itemGroups: Array<[InspectionSection, InspectionItem[]]> = [
    ['exterior', exterior || []],
    ['interior', interior?.items || []],
    ['mechanical', mechanical?.items || []],
    ['chassis', chassis?.items || []],
    ['testDrive', testDrive?.items || []]
  ];

  const items = itemGroups.flatMap(([section, sectionItems]) =>
    sectionItems.map((item, position): StoredInspectionItem => ({
      id: recordId(inspection.id, `${section}:${item.id}`),
      inspection_id: inspection.id,
      item_id: item.id,
      section,
      position,
      data: item,
      updated_at: inspection.updated_at,
      sync_status: syncStatus
    }))
  );

  const paintMeasurements = (paintThickness?.components || []).map(
    (component, position): StoredPaintMeasurement => ({
      id: recordId(inspection.id, `paint:${component.id}`),
      inspection_id: inspection.id,
      component_id: component.id,
      position,
      data: component,
      updated_at: inspection.updated_at,
      sync_status: syncStatus
    })
  );

  const inspectionPhotos = (photos || []).map(
    (photo): StoredInspectionPhoto => ({
      id: recordId(inspection.id, `photo:${photo.id}`),
      inspection_id: inspection.id,
      photo_id: photo.id,
      category: photo.category,
      data: sanitizePhotoMetadata(photo),
      uploaded_at: photo.uploaded_at,
      updated_at: inspection.updated_at,
      sync_status: syncStatus
    })
  );

  return { storedInspection, items, paintMeasurements, inspectionPhotos };
}

async function writeInspection(
  inspection: Inspection,
  options: { queueSync: boolean; syncStatus: SyncStatus }
) {
  const { storedInspection, items, paintMeasurements, inspectionPhotos } =
    splitInspection(inspection, options.syncStatus);

  await db.transaction(
    'rw',
    [
      db.inspections,
      db.inspection_items,
      db.paint_measurements,
      db.inspection_photos,
      db.sync_queue
    ],
    async () => {
      await db.inspections.put(storedInspection);
      await db.inspection_items.where('inspection_id').equals(inspection.id).delete();
      await db.paint_measurements.where('inspection_id').equals(inspection.id).delete();

      if (items.length) await db.inspection_items.bulkPut(items);
      if (paintMeasurements.length) await db.paint_measurements.bulkPut(paintMeasurements);
      const existingPhotos = await db.inspection_photos
        .where('inspection_id')
        .equals(inspection.id)
        .toArray();
      const existingPhotosById = new Map(existingPhotos.map(photo => [photo.id, photo]));
      const nextPhotoIds = new Set(inspectionPhotos.map(photo => photo.id));
      const removedPhotoIds = existingPhotos
        .filter(photo => !nextPhotoIds.has(photo.id))
        .map(photo => photo.id);

      if (removedPhotoIds.length) await db.inspection_photos.bulkDelete(removedPhotoIds);
      if (inspectionPhotos.length) {
        await db.inspection_photos.bulkPut(
          inspectionPhotos.map(photo => ({
            ...photo,
            file_blob: existingPhotosById.get(photo.id)?.file_blob,
            thumbnail_blob: existingPhotosById.get(photo.id)?.thumbnail_blob
          }))
        );
      }

      if (options.queueSync) {
        await db.sync_queue.put(createQueueEntry(inspection.id, 'upsert'));
      }
    }
  );
}

function itemsForSection(
  items: StoredInspectionItem[],
  inspectionId: string,
  section: InspectionSection
) {
  return items
    .filter(item => item.inspection_id === inspectionId && item.section === section)
    .sort((a, b) => a.position - b.position)
    .map(item => item.data);
}

function composeInspection(
  stored: StoredInspection,
  items: StoredInspectionItem[],
  paintMeasurements: StoredPaintMeasurement[],
  photos: StoredInspectionPhoto[]
): Inspection {
  const {
    sync_status: _syncStatus,
    paint_thickness_average: paintThicknessAverage,
    section_notes: sectionNotes,
    section_presence: sectionPresence,
    ...header
  } = stored;
  const inspection: Inspection = { ...header };

  if (sectionPresence.exterior) {
    inspection.exterior = itemsForSection(items, stored.id, 'exterior') as ExteriorItem[];
  }
  if (sectionPresence.interior) {
    inspection.interior = {
      items: itemsForSection(items, stored.id, 'interior') as InteriorItem[],
      catatan_general: sectionNotes.interior || ''
    };
  }
  if (sectionPresence.mechanical) {
    inspection.mechanical = {
      items: itemsForSection(items, stored.id, 'mechanical') as MechanicalItem[],
      catatan_general: sectionNotes.mechanical || ''
    };
  }
  if (sectionPresence.chassis) {
    inspection.chassis = {
      items: itemsForSection(items, stored.id, 'chassis') as ChassisItem[],
      catatan_general: sectionNotes.chassis || ''
    };
  }
  if (sectionPresence.testDrive) {
    inspection.testDrive = {
      items: itemsForSection(items, stored.id, 'testDrive') as TestDriveItem[],
      catatan_general: sectionNotes.testDrive || ''
    };
  }
  if (sectionPresence.paintThickness) {
    inspection.paintThickness = {
      rata_rata_keseluruhan: paintThicknessAverage || 0,
      components: paintMeasurements
        .filter(measurement => measurement.inspection_id === stored.id)
        .sort((a, b) => a.position - b.position)
        .map(measurement => measurement.data)
    };
  }
  if (sectionPresence.photos) {
    inspection.photos = photos
      .filter(photo => photo.inspection_id === stored.id)
      .sort((a, b) => a.uploaded_at.localeCompare(b.uploaded_at))
      .map(hydratePhotoPreview);
  }

  return normalizeExteriorWorkflow(inspection);
}

export async function getAllInspections() {
  const [inspections, items, paintMeasurements, photos] = await Promise.all([
    db.inspections.toArray(),
    db.inspection_items.toArray(),
    db.paint_measurements.toArray(),
    db.inspection_photos.toArray()
  ]);

  return inspections
    .sort((a, b) => b.updated_at.localeCompare(a.updated_at))
    .map(inspection => composeInspection(inspection, items, paintMeasurements, photos));
}

export async function saveInspection(inspection: Inspection) {
  const previousWrite = pendingWrites.get(inspection.id) || Promise.resolve();
  const nextWrite = previousWrite
    .catch(() => undefined)
    .then(() => writeInspection(inspection, { queueSync: true, syncStatus: 'pending' }));

  pendingWrites.set(inspection.id, nextWrite);

  try {
    await nextWrite;
  } finally {
    if (pendingWrites.get(inspection.id) === nextWrite) {
      pendingWrites.delete(inspection.id);
    }
  }
}

export async function saveInspectionPhotoAsset(
  inspectionId: string,
  photo: InspectionPhoto,
  fileBlob: Blob,
  thumbnailBlob: Blob
) {
  await pendingWrites.get(inspectionId)?.catch(() => undefined);

  await db.inspection_photos.put({
    id: recordId(inspectionId, `photo:${photo.id}`),
    inspection_id: inspectionId,
    photo_id: photo.id,
    category: photo.category,
    data: sanitizePhotoMetadata(photo),
    file_blob: fileBlob,
    thumbnail_blob: thumbnailBlob,
    uploaded_at: photo.uploaded_at,
    updated_at: new Date().toISOString(),
    sync_status: 'pending'
  });
}

export async function deleteInspection(inspectionId: string) {
  await pendingWrites.get(inspectionId)?.catch(() => undefined);

  await db.transaction(
    'rw',
    [
      db.inspections,
      db.inspection_items,
      db.paint_measurements,
      db.inspection_photos,
      db.sync_queue
    ],
    async () => {
      await db.inspections.delete(inspectionId);
      await db.inspection_items.where('inspection_id').equals(inspectionId).delete();
      await db.paint_measurements.where('inspection_id').equals(inspectionId).delete();
      await db.inspection_photos.where('inspection_id').equals(inspectionId).delete();
      await db.sync_queue.put(createQueueEntry(inspectionId, 'delete'));
    }
  );
}

export async function initializeInspectionStorage(defaultInspections: Inspection[]) {
  const inspectionCount = await db.inspections.count();

  if (inspectionCount === 0) {
    const legacyJson = localStorage.getItem(LEGACY_STORAGE_KEY);
    let initialInspections = defaultInspections;
    let migrationSource = 'mock_seed';

    if (legacyJson) {
      try {
        const parsed = JSON.parse(legacyJson);
        if (Array.isArray(parsed)) {
          initialInspections = parsed as Inspection[];
          migrationSource = 'local_storage';
        }
      } catch {
        migrationSource = 'mock_seed_after_invalid_local_storage';
      }
    }

    for (const inspection of initialInspections) {
      await writeInspection(inspection, { queueSync: false, syncStatus: 'local_only' });
    }

    await db.app_meta.put({
      key: 'initial_data_source',
      value: migrationSource,
      updated_at: new Date().toISOString()
    });
  }

  localStorage.removeItem(LEGACY_STORAGE_KEY);

  return getAllInspections();
}

export async function getPendingSyncCount() {
  return db.sync_queue.where('status').equals('pending').count();
}

export { db as inspectionDb };

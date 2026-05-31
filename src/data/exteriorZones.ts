/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import type {
  ExteriorItem,
  ExteriorItemScanStatus,
  ExteriorWorkflow,
  ExteriorZone,
  ExteriorZoneId,
  Inspection,
  InspectionPhoto,
  PaintComponent
} from '../types';

export interface ExteriorZoneDefinition {
  id: ExteriorZoneId;
  label: string;
  shortLabel: string;
  description: string;
  exteriorComponents: string[];
  paintComponents: string[];
}

export const EXTERIOR_ZONE_IDS: ExteriorZoneId[] = ['front', 'left', 'rear', 'right'];

export const EXTERIOR_ZONE_DEFINITIONS: ExteriorZoneDefinition[] = [
  {
    id: 'front',
    label: 'Depan',
    shortLabel: 'Depan',
    description: 'Bemper, kap mesin, kaca, fender, dan roda depan',
    exteriorComponents: [
      'Ban Kanan Depan',
      'Ban Kiri Depan',
      'Bemper Depan/Grille',
      'Fender Kanan Depan',
      'Fender Kiri Depan',
      'Guard Frame Kanan',
      'Guard Frame Kiri',
      'Kaca Depan',
      'Kap Mesin',
      'Panel Depan',
      'Roda Kanan Depan/Cover',
      'Roda Kiri Depan/Cover'
    ],
    paintComponents: ['Kap Mesin', 'Fender Kiri Depan', 'Fender Kanan Depan']
  },
  {
    id: 'left',
    label: 'Samping Kiri',
    shortLabel: 'Kiri',
    description: 'Pintu, panel, kaca samping, pijakan, dan spion kiri',
    exteriorComponents: [
      'Fender Kiri Belakang',
      'Kaca Samping Kiri',
      'Panel Kiri Belakang',
      'Panel Kiri Tengah',
      'Pijakan Kaki Kiri/Spoiler Samping',
      'Pintu Kiri Belakang',
      'Pintu Kiri Depan',
      'Pintu Samping Kiri',
      'Spion Kiri'
    ],
    paintComponents: ['Pintu Kiri Depan', 'Pintu Kiri Belakang', 'Fender Kiri Belakang']
  },
  {
    id: 'rear',
    label: 'Belakang',
    shortLabel: 'Belakang',
    description: 'Bagasi, panel belakang, knalpot, dan roda belakang',
    exteriorComponents: [
      'Ban Kanan Belakang',
      'Ban Kiri Belakang',
      'Bemper Belakang/Lampu/Panel',
      'Dek Bagasi',
      'Kaca Belakang',
      'Knalpot dan Bagasi Ban Cadangan',
      'Panel Kabin Belakang',
      'Pintu Bagasi/Pintu Belakang',
      'Pintu Belakang',
      'Roda Kanan Belakang/Cover',
      'Roda Kiri Belakang/Cover',
      'Spoiler Atap'
    ],
    paintComponents: ['Pintu Bagasi / Pintu Belakang']
  },
  {
    id: 'right',
    label: 'Samping Kanan',
    shortLabel: 'Kanan',
    description: 'Pintu, panel, kaca samping, pijakan, dan spion kanan',
    exteriorComponents: [
      'Fender Kanan Belakang',
      'Kaca Samping Kanan',
      'Panel Kanan Belakang',
      'Panel Kanan Tengah',
      'Pijakan Kaki Kanan/Spoiler Samping',
      'Pintu Kanan Belakang',
      'Pintu Kanan Depan',
      'Pintu Samping Kanan',
      'Spion Kanan'
    ],
    paintComponents: ['Pintu Kanan Depan', 'Pintu Kanan Belakang', 'Fender Kanan Belakang']
  }
];

export const SHARED_EXTERIOR_COMPONENTS = [
  'Antena',
  'Atap',
  'Baut Rangka',
  'Keseluruhan Eksterior',
  'Spion Tambahan'
];

export const SHARED_PAINT_COMPONENTS = ['Atap'];

const exteriorZoneByComponent = new Map<string, ExteriorZoneId>();
const paintZoneByComponent = new Map<string, ExteriorZoneId>();
const sharedExteriorComponents = new Set(SHARED_EXTERIOR_COMPONENTS);
const sharedPaintComponents = new Set(SHARED_PAINT_COMPONENTS);

EXTERIOR_ZONE_DEFINITIONS.forEach(zone => {
  zone.exteriorComponents.forEach(component => exteriorZoneByComponent.set(component, zone.id));
  zone.paintComponents.forEach(component => paintZoneByComponent.set(component, zone.id));
});

function getInlinePhotoIds(photos: InspectionPhoto[], itemId: string, componentName: string) {
  return photos
    .filter(photo =>
      photo.category === 'damage_detail' &&
      (
        photo.inspection_item_id === itemId ||
        photo.komponen_ref === componentName ||
        photo.sub_label.startsWith(`${componentName} >`)
      )
    )
    .map(photo => photo.id);
}

function inferExteriorItemStatus(
  item: ExteriorItem,
  inspection: Inspection,
  hadWorkflow: boolean
): ExteriorItemScanStatus {
  if (item.scan_status) return item.scan_status;
  if (inspection.status === 'submitted' || inspection.status === 'reviewed') {
    return item.kondisi === 'Normal' ? 'normal' : 'completed';
  }
  if (!hadWorkflow && item.kondisi !== 'Normal') {
    return item.level_kerusakan === null ? 'needs_detail' : 'completed';
  }
  return 'unchecked';
}

function inferPaintItemStatus(component: PaintComponent): ExteriorItemScanStatus {
  return component.scan_status || 'completed';
}

function createZone(
  definition: ExteriorZoneDefinition,
  exteriorItems: ExteriorItem[],
  paintComponents: PaintComponent[],
  previousZone?: ExteriorZone,
  finalized = false
): ExteriorZone {
  const zoneExteriorItems = exteriorItems.filter(item => item.zone_id === definition.id);
  const zonePaintComponents = paintComponents.filter(component => component.zone_id === definition.id);
  const hasActivity =
    zoneExteriorItems.some(item => item.scan_status !== 'unchecked') ||
    zonePaintComponents.length > 0;
  const hasIncompleteExterior = zoneExteriorItems.some(
    item =>
      item.scan_status === 'unchecked' ||
      item.scan_status === 'needs_detail' ||
      (item.kondisi !== 'Normal' && (item.photo_ids || []).length === 0)
  );
  const hasIncompletePaint = definition.paintComponents.some(componentName =>
    !zonePaintComponents.some(
      component => component.nama_komponen === componentName && component.scan_status === 'completed'
    )
  );

  let status: ExteriorZone['status'] = 'not_started';
  if (finalized && hasActivity) {
    status = 'completed';
  } else if (hasActivity) {
    status = hasIncompleteExterior || hasIncompletePaint ? 'needs_detail' : 'completed';
  }

  return {
    id: definition.id,
    status,
    mode: previousZone?.mode || 'quick_scan',
    exterior_item_ids: zoneExteriorItems.map(item => item.id),
    paint_component_ids: zonePaintComponents.map(component => component.id),
    opened_at: previousZone?.opened_at,
    updated_at: previousZone?.updated_at
  };
}

export function getExteriorZoneDefinition(zoneId: ExteriorZoneId) {
  return EXTERIOR_ZONE_DEFINITIONS.find(zone => zone.id === zoneId)!;
}

export function normalizeExteriorWorkflow(inspection: Inspection): Inspection {
  const hadWorkflow = inspection.exterior_workflow !== undefined;
  const photos = inspection.photos || [];
  const exterior = (inspection.exterior || []).map(item => {
    const zoneId = exteriorZoneByComponent.get(item.komponen);
    const photoIds = getInlinePhotoIds(photos, item.id, item.komponen);

    return {
      ...item,
      zone_id: zoneId,
      is_shared_zone_item: sharedExteriorComponents.has(item.komponen) || zoneId === undefined,
      scan_status: inferExteriorItemStatus(item, inspection, hadWorkflow),
      photo_ids: photoIds
    };
  });
  const paintComponents = (inspection.paintThickness?.components || []).map(component => {
    const zoneId = paintZoneByComponent.get(component.nama_komponen);
    const photoIds = getInlinePhotoIds(photos, component.id, component.nama_komponen);

    return {
      ...component,
      zone_id: zoneId,
      is_shared_zone_item:
        sharedPaintComponents.has(component.nama_komponen) || zoneId === undefined,
      scan_status: inferPaintItemStatus(component),
      photo_ids: photoIds
    };
  });
  const finalized = inspection.status === 'submitted' || inspection.status === 'reviewed';
  const zones = Object.fromEntries(
    EXTERIOR_ZONE_DEFINITIONS.map(definition => [
      definition.id,
      createZone(
        definition,
        exterior,
        paintComponents,
        inspection.exterior_workflow?.zones[definition.id],
        finalized
      )
    ])
  ) as ExteriorWorkflow['zones'];
  const pendingDetailItemIds = [
    ...exterior
      .filter(item => item.scan_status === 'needs_detail' && !item.tidak_dinilai)
      .map(item => item.id),
    ...paintComponents
      .filter(component => component.scan_status === 'needs_detail' && !component.tidak_dinilai)
      .map(component => component.id)
  ];

  return {
    ...inspection,
    exterior,
    paintThickness: inspection.paintThickness
      ? {
          ...inspection.paintThickness,
          components: paintComponents
        }
      : inspection.paintThickness,
    exterior_workflow: {
      zones,
      shared_exterior_item_ids: exterior
        .filter(item => item.is_shared_zone_item)
        .map(item => item.id),
      shared_paint_component_ids: paintComponents
        .filter(component => component.is_shared_zone_item)
        .map(component => component.id),
      pending_detail_item_ids: pendingDetailItemIds
    }
  };
}

export function applyExteriorQuickScanResult(
  inspection: Inspection,
  itemId: string,
  result: 'normal' | 'problem'
) {
  const normalizedInspection = normalizeExteriorWorkflow(inspection);

  return normalizeExteriorWorkflow({
    ...normalizedInspection,
    exterior: (normalizedInspection.exterior || []).map(item => {
      if (item.id !== itemId) return item;

      return {
        ...item,
        kondisi: result === 'normal' ? 'Normal' : item.kondisi,
        level_kerusakan: result === 'normal' ? null : item.level_kerusakan,
        scan_status: result === 'normal' ? 'normal' : 'needs_detail'
      };
    })
  });
}

export function markExteriorItemsNormal(inspection: Inspection, itemIds: string[]) {
  const normalizedInspection = normalizeExteriorWorkflow(inspection);
  const targetIds = new Set(itemIds);

  return normalizeExteriorWorkflow({
    ...normalizedInspection,
    exterior: (normalizedInspection.exterior || []).map(item => {
      if (!targetIds.has(item.id)) return item;

      return {
        ...item,
        kondisi: 'Normal',
        level_kerusakan: null,
        catatan: '',
        scan_status: 'normal'
      };
    })
  });
}

export function getPendingExteriorDetailItems(inspection: Inspection) {
  const normalizedInspection = normalizeExteriorWorkflow(inspection);
  const pendingItemIds = new Set(
    normalizedInspection.exterior_workflow?.pending_detail_item_ids || []
  );

  return {
    exteriorItems: (normalizedInspection.exterior || []).filter(item => pendingItemIds.has(item.id)),
    paintComponents: (normalizedInspection.paintThickness?.components || []).filter(component =>
      pendingItemIds.has(component.id)
    )
  };
}

/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React from 'react';
import { 
  Plus, Calendar, ChevronRight, ChevronLeft, Save, 
  MapPin, Camera, AlertCircle, Info, RefreshCw, X, LoaderCircle,
  SlidersHorizontal, Check, CheckSquare, Sparkles, Star, Smartphone,
  ClipboardList, Car, Wrench, Armchair, Gauge, Send, CheckCircle2
} from 'lucide-react';
import { 
  User, Inspection, InspectionStatus, Grade, PaintThicknessData,
  ExteriorItem, InteriorItem, MechanicalItem, ChassisItem, TestDriveItem, InspectionPhoto,
  InspectionPhase, InspectionPhaseSection, InspectionPhaseStatus,
  ExteriorZoneId, ExteriorZoneMode, KolongItem
} from './types';
import { MOCK_INSPECTIONS, MOCK_USERS_STATIC } from './data/mockInspections';
import {
  applyExteriorQuickScanResult,
  getPendingExteriorDetailItems,
  markExteriorItemsNormal,
  normalizeExteriorWorkflow
} from './data/exteriorZones';
import { getChassisItemsForLocation, getChassisItemsForZone, getChassisCountByZone } from './data/chassisLocations';
import {
  EXTERIOR_COMPONENTS_STATIC,
  INTERIOR_COMPONENTS_STATIC,
  MECHANICAL_COMPONENTS_STATIC,
  CHASSIS_COMPONENTS_STATIC,
  TEST_DRIVE_COMPONENTS_STATIC,
  KOLONG_INTERIOR_ROWS,
  KODE_KONDISI_KOLONG,
  DOKUMEN_NON_LEGALITAS_STATIC,
  INTERIOR_MEKANIKAL_STATIC,
  MEREK_MOBIL_PRESETS,
  MODEL_MOBIL_PRESETS
} from './data/componentsData';
import { 
  formatRupiah, formatKM, formatNoPolisi,
  calculateExteriorGrade, calculateInteriorGrade,
  calculateMechanicalGrade, calculateChassisGrade,
  calculateGrandTotalGrade
} from './utils';
import {
  deleteInspection as deleteStoredInspection,
  initializeInspectionStorage,
  saveInspection,
  saveInspectionPhotoAsset
} from './storage/inspectionRepository';
import {
  compressInspectionPhoto,
  createPhotoObjectUrl,
  revokePhotoObjectUrl
} from './utils/photoCompression';

// Imports children components
import Navbar from './components/Navbar';
import LoginScreen from './components/LoginScreen';
import InspectorDashboard from './components/InspectorDashboard';
import SupervisorDashboard from './components/SupervisorDashboard';
import PaintThicknessSection from './components/PaintThicknessSection';
import InspectionListSection from './components/InspectionListSection';
import ReportPDFView from './components/ReportPDFView';
import ExteriorZoneOverview from './components/ExteriorZoneOverview';
import ExteriorQuickScanPanel from './components/ExteriorQuickScanPanel';
import PendingExteriorDetailsPanel from './components/PendingExteriorDetailsPanel';

interface InspectionPhaseConfig {
  id: InspectionPhase;
  label: string;
  shortLabel: string;
  description: string;
  icon: React.ComponentType<{ className?: string }>;
  sections: Array<{ id: InspectionPhaseSection; label: string }>;
}

const INSPECTION_PHASES: InspectionPhaseConfig[] = [
  {
    id: 1,
    label: 'Persiapan',
    shortLabel: 'Persiapan',
    description: 'Detail kendaraan dan dokumentasi awal',
    icon: ClipboardList,
    sections: [
      { id: 'vehicle_details', label: 'Detail Kendaraan' },
      { id: 'initial_vehicle_photos', label: 'Foto Unit' },
      { id: 'initial_documents', label: 'Dokumen' },
      { id: 'initial_completeness', label: 'Kelengkapan' },
      { id: 'dokumen_non_legalitas', label: 'Dokumen Lainnya' }
    ]
  },
  {
    id: 2,
    label: 'Keliling Luar',
    shortLabel: 'Keliling',
    description: 'Ketebalan cat, kondisi eksterior, dan rangka',
    icon: Car,
    sections: [
      { id: 'paint_thickness', label: 'Ketebalan Cat' },
      { id: 'exterior', label: 'Eksterior' },
      { id: 'chassis', label: 'Rangka Depan' },
      { id: 'chassis_underbody', label: 'Rangka Bawah' }
    ]
  },
  {
    id: 3,
    label: 'Kap Mesin',
    shortLabel: 'Kap Mesin',
    description: 'Pemeriksaan mekanikal dan mesin',
    icon: Wrench,
    sections: [
      { id: 'mechanical', label: 'Mekanikal' }
    ]
  },
  {
    id: 4,
    label: 'Di Dalam Mobil',
    shortLabel: 'Interior',
    description: 'Kondisi interior, pengujian kolong, dan detail tertunda',
    icon: Armchair,
    sections: [
      { id: 'interior', label: 'Interior' },
      { id: 'interior_mekanikal', label: 'Mekanikal Kabin' },
      { id: 'kolong_interior', label: 'Pengujian Kolong' }
    ]
  },
  {
    id: 5,
    label: 'Test Drive',
    shortLabel: 'Test Drive',
    description: 'Pengujian jalan dan rasa berkendara',
    icon: Gauge,
    sections: [
      { id: 'test_drive', label: 'Test Drive' }
    ]
  },
  {
    id: 6,
    label: 'Grading & Submit',
    shortLabel: 'Submit',
    description: 'Lengkapi foto masalah, grading, dan review',
    icon: Send,
    sections: [
      { id: 'damage_photos', label: 'Foto Masalah' },
      { id: 'grading', label: 'Grading' },
      { id: 'review', label: 'Review & Submit' }
    ]
  }
];

const ORDERED_PHASE_SECTIONS = INSPECTION_PHASES.flatMap(phase => phase.sections.map(section => section.id));

// Phase 2 zone-centric navigation constants
const PHASE_2_ZONE_ORDER: ExteriorZoneId[] = ['front', 'left', 'rear', 'right'];
const PHASE_2_SECTION_ORDER: InspectionPhaseSection[] = ['paint_thickness', 'exterior', 'chassis'];

// Mapping paint component indices (from PAINT_COMPONENTS_STATIC) per zone
const PAINT_ZONE_INDICES: Record<ExteriorZoneId, number[]> = {
  front: [0, 2, 3, 7],  // Kap Mesin, Atap, Fender Kiri Depan, Fender Kanan Depan
  left: [4, 5, 6],       // Pintu Kiri Depan, Pintu Kiri Belakang, Fender Kiri Belakang
  rear: [1],             // Pintu Bagasi / Pintu Belakang
  right: [8, 9, 10]      // Pintu Kanan Depan, Pintu Kanan Belakang, Fender Kanan Belakang
};

type PhotoCategory = InspectionPhoto['category'];
type PhotoSource = NonNullable<InspectionPhoto['source']>;

interface InitialPhotoSlot {
  label: string;
  category: PhotoCategory;
  required: boolean;
  legacyLabels?: string[];
}

const INITIAL_VEHICLE_PHOTO_SLOTS: InitialPhotoSlot[] = [
  { label: 'Kiri Depan', category: 'vehicle_exterior', required: true },
  { label: 'Kanan Depan', category: 'vehicle_exterior', required: true },
  { label: 'Kanan Belakang', category: 'vehicle_exterior', required: true },
  { label: 'Kiri Belakang', category: 'vehicle_exterior', required: true },
  { label: 'Interior', category: 'vehicle_exterior', required: true },
  { label: 'Ruang Mesin', category: 'vehicle_exterior', required: true, legacyLabels: ['Mesin'] }
];

const INITIAL_DOCUMENT_PHOTO_SLOTS: InitialPhotoSlot[] = [
  { label: 'STNK', category: 'vehicle_document', required: true },
  { label: 'BPKB', category: 'vehicle_document', required: false }
];

const INITIAL_COMPLETENESS_PHOTO_SLOTS: InitialPhotoSlot[] = [
  { label: 'Odometer', category: 'unit_completeness', required: true },
  { label: 'Head Unit Audio', category: 'unit_completeness', required: false },
  { label: 'Bagasi', category: 'unit_completeness', required: false },
  { label: 'Ban Cadangan', category: 'unit_completeness', required: false }
];

const REQUIRED_INITIAL_PHOTO_SLOTS = [
  ...INITIAL_VEHICLE_PHOTO_SLOTS,
  ...INITIAL_DOCUMENT_PHOTO_SLOTS,
  ...INITIAL_COMPLETENESS_PHOTO_SLOTS
].filter(slot => slot.required);

const getPhotoSlotLabels = (slot: Pick<InitialPhotoSlot, 'label' | 'legacyLabels'>) => [
  slot.label,
  ...(slot.legacyLabels || [])
];

const findPhotoForSlot = (photos: InspectionPhoto[], slot: InitialPhotoSlot) =>
  photos.find(
    photo =>
      photo.category === slot.category &&
      getPhotoSlotLabels(slot).includes(photo.sub_label)
  );

const createInitialPhaseProgress = (): Partial<Record<InspectionPhase, InspectionPhaseStatus>> => ({
  1: 'in_progress',
  2: 'not_started',
  3: 'not_started',
  4: 'not_started',
  5: 'not_started',
  6: 'not_started'
});

const getPhaseConfig = (phaseId: InspectionPhase) =>
  INSPECTION_PHASES.find(phase => phase.id === phaseId)!;

const getPhaseForSection = (sectionId: InspectionPhaseSection) =>
  INSPECTION_PHASES.find(phase => phase.sections.some(section => section.id === sectionId))!.id;

const getFirstSectionForPhase = (phaseId: InspectionPhase) =>
  getPhaseConfig(phaseId).sections[0].id;

const getMissingDamagePhotoLabels = (inspection: Inspection) => {
  const requiredLabels: string[] = [];
  const damagePhotos = (inspection.photos || []).filter(
    photo => photo.category === 'damage_detail'
  );
  const hasDamagePhoto = (itemId: string, componentName: string, label: string) =>
    damagePhotos.some(
      photo =>
        photo.inspection_item_id === itemId ||
        photo.komponen_ref === componentName ||
        photo.sub_label === label
    );
  const requireDamagePhoto = (itemId: string, componentName: string, label: string) => {
    if (!hasDamagePhoto(itemId, componentName, label)) {
      requiredLabels.push(label);
    }
  };

  inspection.paintThickness?.components.forEach(component => {
    if (component.kondisi !== 'Normal' && !component.tidak_dinilai) {
      const label = `${component.nama_komponen} > Ketebalan Cat Tidak Normal`;
      requireDamagePhoto(component.id, component.nama_komponen, label);
    }
  });
  inspection.exterior?.forEach(item => {
    if (item.kondisi !== 'Normal' && !item.tidak_dinilai) {
      const label = `${item.komponen} > ${item.kondisi}`;
      requireDamagePhoto(item.id, item.komponen, label);
    }
  });
  inspection.interior?.items.forEach(item => {
    if (item.kondisi !== 'Normal' && !item.tidak_dinilai) {
      const label = `${item.komponen} > ${item.kondisi}`;
      requireDamagePhoto(item.id, item.komponen, label);
    }
  });
  inspection.mechanical?.items.forEach(item => {
    if (item.kondisi !== 'Normal' && !item.tidak_dinilai) {
      const label = `${item.komponen} > ${item.kondisi}`;
      requireDamagePhoto(item.id, item.komponen, label);
    }
  });
  inspection.chassis?.items.forEach(item => {
    if (item.kondisi !== 'Normal' && !item.tidak_dinilai) {
      const label = `${item.komponen} > ${item.kondisi}`;
      requireDamagePhoto(item.id, item.komponen, label);
    }
  });

  return requiredLabels;
};

const getSubmitValidationErrors = (inspection: Inspection) => {
  const errors: string[] = [];
  const requiredVehicleFields = [
    inspection.no_polisi,
    inspection.merek,
    inspection.tahun,
    inspection.km,
    inspection.nomor_rangka,
    inspection.bahan_bakar
  ];
  const missingInitialPhotoLabels = REQUIRED_INITIAL_PHOTO_SLOTS
    .filter(slot => !findPhotoForSlot(inspection.photos || [], slot))
    .map(slot => slot.label);
  const missingDamagePhotos = getMissingDamagePhotoLabels(inspection);
  const pendingExteriorDetailCount =
    normalizeExteriorWorkflow(inspection).exterior_workflow?.pending_detail_item_ids.length || 0;

  if (requiredVehicleFields.some(value => !value)) {
    errors.push('Lengkapi detail kendaraan wajib: nomor polisi, merek, tahun, KM, nomor rangka, dan bahan bakar.');
  }
  if (missingInitialPhotoLabels.length > 0) {
    errors.push(`Lengkapi foto dokumentasi awal wajib: ${missingInitialPhotoLabels.join(', ')}.`);
  }
  if (missingDamagePhotos.length > 0) {
    errors.push(`${missingDamagePhotos.length} item bermasalah masih memerlukan foto.`);
  }
  if (pendingExteriorDetailCount > 0) {
    errors.push(`${pendingExteriorDetailCount} item hasil scan cepat masih perlu dilengkapi.`);
  }
  if (
    !inspection.grade_eksterior ||
    !inspection.grade_interior ||
    !inspection.grade_mekanikal ||
    !inspection.grade_rangka ||
    !inspection.total_grade
  ) {
    errors.push('Lengkapi pemeriksaan agar grade setiap kategori dapat dihitung.');
  }
  if (!inspection.harga_min || !inspection.harga_max) {
    errors.push('Isi harga rekomendasi minimum dan maksimum.');
  } else if (inspection.harga_min > inspection.harga_max) {
    errors.push('Harga minimum tidak boleh lebih besar dari harga maksimum.');
  }
  if (inspection.grade_overridden && !inspection.grade_override_reason?.trim()) {
    errors.push('Isi alasan koreksi grade manual.');
  }

  return errors;
};

// Preset default values for newly created inspections
const createEmptyInspection = (id: string, user: User): Inspection => {
  const dateStr = new Date().toISOString().split('T')[0];
  
  return normalizeExteriorWorkflow({
    id: id,
    inspector_id: user.id,
    inspector_name: user.name,
    status: 'draft',
    current_phase: 1,
    active_phase_section: 'vehicle_details',
    phase_progress: createInitialPhaseProgress(),
    tanggal_inspeksi: dateStr,
    lokasi_inspeksi: user.location || 'Jakarta Pusat',
    no_polisi: '',
    merek: '',
    seri: '',
    cc: '',
    tipe: '',
    transmisi: '',
    tahun: new Date().getFullYear(),
    km: 0,
    warna: '',
    model: '',
    bahan_bakar: '',
    nomor_rangka: '',
    masa_berlaku_pajak: dateStr,
    bebas_banjir: true,
    bebas_tabrak: true,
    obd_result_url: '',
    catatan_inspector: '',
    
    // Auto empty states for children
    paintThickness: {
      rata_rata_keseluruhan: 0,
      components: []
    },
    
    // Populate defaults for list item sensors
    exterior: EXTERIOR_COMPONENTS_STATIC.map((comp, idx) => ({
      id: `ext_${idx}`,
      komponen: comp,
      kondisi: 'Normal',
      level_kerusakan: null
    })),
    
    interior: {
      catatan_general: '',
      items: INTERIOR_COMPONENTS_STATIC.map((comp, idx) => ({
        id: `int_${idx}`,
        komponen: comp,
        kondisi: 'Normal',
        level_kerusakan: null,
        catatan: ''
      }))
    },
    
    mechanical: {
      catatan_general: '',
      items: MECHANICAL_COMPONENTS_STATIC.map((comp, idx) => ({
        id: `mech_${idx}`,
        komponen: comp,
        kondisi: 'Normal'
      }))
    },
    
    chassis: {
      catatan_general: '',
      items: CHASSIS_COMPONENTS_STATIC.map((comp, idx) => ({
        id: `chas_${idx}`,
        komponen: comp,
        kondisi: 'Normal'
      }))
    },
    
    testDrive: {
      catatan_general: '',
      items: TEST_DRIVE_COMPONENTS_STATIC.map((comp, idx) => ({
        id: `td_${idx}`,
        komponen: comp,
        status_periksa: 'Normal'
      }))
    },

    dokumen_non_legalitas: {
      catatan_general: '',
      items: DOKUMEN_NON_LEGALITAS_STATIC.map((comp, idx) => ({
        id: `dok_${idx}`,
        komponen: comp,
        kondisi: 'Normal'
      }))
    },

    interior_mekanikal: {
      catatan_general: '',
      items: INTERIOR_MEKANIKAL_STATIC.map((comp, idx) => ({
        id: `imek_${idx}`,
        komponen: comp,
        kondisi: 'Normal'
      }))
    },

    kolong_interior: {
      catatan_general: '',
      items: KOLONG_INTERIOR_ROWS.flatMap((row, ri) => [
        { id: `kol_${ri * 2}`, komponen: row.kanan, kondisi: 'Normal' },
        { id: `kol_${ri * 2 + 1}`, komponen: row.kiri, kondisi: 'Normal' }
      ])
    },
    
    photos: [],
    created_at: new Date().toISOString(),
    updated_at: new Date().toISOString()
  });
};

export default function App() {
  const [currentUser, setCurrentUser] = React.useState<User | null>(null);
  const [isOffline, setIsOffline] = React.useState(() => !navigator.onLine);
  const [inspections, setInspections] = React.useState<Inspection[]>([]);
  const [currentView, setCurrentView] = React.useState<'login' | 'dashboard' | 'form' | 'report'>('login');
  
  // Workflow & active session states
  const [activeInspectionId, setActiveInspectionId] = React.useState<string | null>(null);
  const [activePhase, setActivePhase] = React.useState<InspectionPhase>(1);
  const [activePhaseSection, setActivePhaseSection] = React.useState<InspectionPhaseSection>('vehicle_details');
  const [activeExteriorZone, setActiveExteriorZone] = React.useState<ExteriorZoneId>('front');
  const [reportViewId, setReportViewId] = React.useState<string | null>(null);

  // Sync queues
  const [syncPendingCount, setSyncPendingCount] = React.useState(0);
  
  // Form submission / Alerts modals
  const [saveToast, setSaveToast] = React.useState<string | null>(null);
  const [submitError, setSubmitError] = React.useState<string | null>(null);
  const [showConfirmModal, setShowConfirmModal] = React.useState(false);
  const [showSuccessScreen, setShowSuccessScreen] = React.useState(false);

  // Native camera and gallery input states
  const [processingPhotoLabel, setProcessingPhotoLabel] = React.useState<string | null>(null);
  const cameraInputRef = React.useRef<HTMLInputElement>(null);
  const pendingPhotoCaptureRef = React.useRef<{
    inspectionId: string;
    category: PhotoCategory;
    label: string;
    inspectionItemId?: string;
    replacingPhotoId?: string;
    komponenRef?: string;
  } | null>(null);

  // Initialize IndexedDB and migrate the legacy localStorage data once.
  React.useEffect(() => {
    let isActive = true;

    initializeInspectionStorage(MOCK_INSPECTIONS)
      .then(storedInspections => {
        if (isActive) {
          setInspections(storedInspections);
        }
      })
      .catch(error => {
        console.error('Gagal memuat data inspeksi dari IndexedDB:', error);
        if (isActive) {
          // Keep the app usable if IndexedDB is unavailable in a restricted browser.
          setInspections(MOCK_INSPECTIONS);
        }
      });

    return () => {
      isActive = false;
    };
  }, []);

  // Deteksi online/offline nyata dari browser
  React.useEffect(() => {
    const handleOnline = () => setIsOffline(false);
    const handleOffline = () => setIsOffline(true);
    window.addEventListener('online', handleOnline);
    window.addEventListener('offline', handleOffline);
    return () => {
      window.removeEventListener('online', handleOnline);
      window.removeEventListener('offline', handleOffline);
    };
  }, []);

  // Terima pesan dari Service Worker (TRIGGER_SYNC saat background sync)
  React.useEffect(() => {
    if (!('serviceWorker' in navigator)) return;
    const handleSWMessage = (event: MessageEvent) => {
      if (event.data?.type === 'TRIGGER_SYNC') {
        handleTriggerSync();
      }
    };
    navigator.serviceWorker.addEventListener('message', handleSWMessage);
    return () => navigator.serviceWorker.removeEventListener('message', handleSWMessage);
  }, []);

  // Sync to database simulated triggers
  React.useEffect(() => {
    if (isOffline) {
      // Increments pending queues
    } else {
      if (syncPendingCount > 0) {
        handleTriggerSync();
      }
    }
  }, [isOffline]);

  const activeInspection = React.useMemo(() => {
    return inspections.find(i => i.id === activeInspectionId) || null;
  }, [inspections, activeInspectionId]);
  const phaseProgress = activeInspection?.phase_progress || createInitialPhaseProgress();
  const completedPhaseCount = INSPECTION_PHASES.filter(
    phase => phaseProgress[phase.id] === 'completed'
  ).length;
  const workflowProgressPercent =
    activeInspection?.status === 'submitted' || activeInspection?.status === 'reviewed'
      ? 100
      : Math.min(100, Math.round(((completedPhaseCount + 0.5) / INSPECTION_PHASES.length) * 100));
  const activeSubmitValidationErrors = activeInspection
    ? getSubmitValidationErrors(activeInspection)
    : [];
  const activeExteriorItems = (activeInspection?.exterior || []).filter(
    item => item.zone_id === activeExteriorZone || item.is_shared_zone_item
  );
  const pendingExteriorDetails = activeInspection
    ? getPendingExteriorDetailItems(activeInspection)
    : { exteriorItems: [], paintComponents: [] };
  const activeZoneChassisItems = getChassisItemsForZone(
    activeInspection?.chassis?.items || [],
    activeExteriorZone
  );
  const chassisCountByZone = getChassisCountByZone(activeInspection?.chassis?.items || []);

  // Trigger notifications
  const triggerToast = (msg: string) => {
    setSaveToast(msg);
    setTimeout(() => setSaveToast(null), 2500);
  };

  // Persist one changed inspection without blocking the form UI.
  const persistInspection = (inspection: Inspection) => {
    void saveInspection(inspection).catch(error => {
      console.error('Gagal menyimpan inspeksi ke IndexedDB:', error);
      triggerToast('Penyimpanan lokal gagal. Coba muat ulang aplikasi.');
    });
  };

  const handleSaveInspectionList = (updated: Inspection[], changedInspection: Inspection) => {
    setInspections(updated);
    persistInspection(changedInspection);
    if (isOffline) {
      setSyncPendingCount(prev => prev + 1);
      // Daftarkan background sync agar SW memproses saat kembali online
      if ('serviceWorker' in navigator && 'SyncManager' in window) {
        navigator.serviceWorker.ready
          .then(reg => (reg as ServiceWorkerRegistration & { sync: { register(tag: string): Promise<void> } }).sync.register('sync-inspections'))
          .catch(() => {});
      }
    }
  };

  // Login handler
  const handleLoginSuccess = (user: User) => {
    setCurrentUser(user);
    setCurrentView('dashboard');
    triggerToast(`Selamat datang, ${user.name}!`);
  };

  // Logout handler
  const handleLogout = () => {
    setCurrentUser(null);
    setCurrentView('login');
    setActiveInspectionId(null);
    setActivePhase(1);
    setActivePhaseSection('vehicle_details');
    setActiveExteriorZone('front');
  };

  // Delete draft handler
  const handleDeleteInspection = (id: string) => {
    const confirmed = window.confirm('Apakah Anda yakin ingin menghapus draf pemeriksaan ini?');
    if (confirmed) {
      const updated = inspections.filter(i => i.id !== id);
      setInspections(updated);
      void deleteStoredInspection(id).catch(error => {
        console.error('Gagal menghapus inspeksi dari IndexedDB:', error);
        triggerToast('Gagal menghapus draf dari penyimpanan lokal.');
      });
      if (isOffline) {
        setSyncPendingCount(prev => prev + 1);
      }
      triggerToast('Draf inspeksi berhasil dihapus.');
    }
  };

  // Start new empty inspection
  const handleStartNewInspection = () => {
    if (!currentUser) return;
    const newId = `session_${Math.random().toString(36).substr(2, 9)}`;
    const newIns = createEmptyInspection(newId, currentUser);
    const updated = [newIns, ...inspections];
    handleSaveInspectionList(updated, newIns);

    setActiveInspectionId(newId);
    setActivePhase(1);
    setActivePhaseSection('vehicle_details');
    setActiveExteriorZone('front');
    setCurrentView('form');
    triggerToast('Memulai sesi inspeksi baru.');
  };

  // Resume inspect session from list
  const handleEditInspection = (id: string) => {
    const inspection = inspections.find(item => item.id === id);
    const phase = inspection?.current_phase || 1;

    setActiveInspectionId(id);
    setActivePhase(phase);
    setActivePhaseSection(inspection?.active_phase_section || getFirstSectionForPhase(phase));
    setActiveExteriorZone('front');
    setCurrentView('form');
  };

  // View final summary certificate
  const handleViewReport = (id: string) => {
    setReportViewId(id);
    setCurrentView('report');
  };

  // Save draft state explicitly
  const handleSaveDraft = () => {
    if (!activeInspection) return;
    let savedInspection = activeInspection;
    const updated = inspections.map(i => {
      if (i.id === activeInspection.id) {
        const nextProgress = {
          ...createInitialPhaseProgress(),
          ...(activeInspection.phase_progress || {}),
          [activePhase]: activeInspection.phase_progress?.[activePhase] || 'in_progress'
        };
        savedInspection = {
          ...activeInspection,
          status: 'in_progress' as const,
          current_phase: activePhase,
          active_phase_section: activePhaseSection,
          phase_progress: nextProgress,
          updated_at: new Date().toISOString()
        };
        return savedInspection;
      }
      return i;
    });
    handleSaveInspectionList(updated, savedInspection);
    triggerToast('Draf berhasil disimpan pukul ' + new Date().toLocaleTimeString('id-ID', { hour: '2-digit', minute: '2-digit' }));
  };

  // Keep a ref to the latest handleSaveDraft so the interval never captures a stale closure.
  const handleSaveDraftRef = React.useRef(handleSaveDraft);
  React.useEffect(() => {
    handleSaveDraftRef.current = handleSaveDraft;
  });

  // Auto-save every 30 seconds while the form is open.
  React.useEffect(() => {
    if (currentView !== 'form' || !activeInspection) return;
    const timer = setInterval(() => {
      handleSaveDraftRef.current();
    }, 30000);
    return () => clearInterval(timer);
  }, [currentView, activeInspectionId]);

  // Synchronize simulation offline -> online
  const handleTriggerSync = () => {
    triggerToast('Menyelaraskan data sesi ke server otosure...');
    setTimeout(() => {
      setSyncPendingCount(0);
      triggerToast('Sinkronisasi Berhasil! Semua draf terbaru disinkronkan.');
    }, 1500);
  };

  // Step state change handler
  const handleUpdateStepData = (fields: Partial<Inspection>) => {
    if (!activeInspectionId) return;
    let changedInspection: Inspection | null = null;
    const updated = inspections.map(i => {
      if (i.id === activeInspectionId) {
        const nextProgress = {
          ...createInitialPhaseProgress(),
          ...(i.phase_progress || {})
        };
        if (nextProgress[activePhase] === 'not_started') {
          nextProgress[activePhase] = 'in_progress';
        }

        const fullUpdate = normalizeExteriorWorkflow({
          ...i,
          current_phase: i.current_phase || activePhase,
          active_phase_section: i.active_phase_section || activePhaseSection,
          phase_progress: nextProgress,
          ...fields,
          updated_at: new Date().toISOString()
        });

        // If grading fields or lists changed, recalculate grades in real-time!
        let extGrade = fullUpdate.grade_eksterior;
        let intGrade = fullUpdate.grade_interior;
        let mechGrade = fullUpdate.grade_mekanikal;
        let chaGrade = fullUpdate.grade_rangka;

        if (fields.exterior) {
          extGrade = calculateExteriorGrade(fields.exterior);
        }
        if (fields.interior?.items) {
          intGrade = calculateInteriorGrade(fields.interior.items);
        }
        if (fields.mechanical?.items) {
          mechGrade = calculateMechanicalGrade(fields.mechanical.items);
        }
        if (fields.chassis?.items || fields.bebas_tabrak !== undefined) {
          chaGrade = calculateChassisGrade(
            fields.chassis?.items || i.chassis?.items || [], 
            fields.bebas_tabrak !== undefined ? fields.bebas_tabrak : i.bebas_tabrak
          );
        }

        fullUpdate.grade_eksterior = extGrade;
        fullUpdate.grade_interior = intGrade;
        fullUpdate.grade_mekanikal = mechGrade;
        fullUpdate.grade_rangka = chaGrade;

        // Auto calculate grand total
        if (extGrade && intGrade && mechGrade && chaGrade) {
          fullUpdate.total_grade = calculateGrandTotalGrade(extGrade, intGrade, mechGrade, chaGrade);
          
          // Auto generate suggested prices if none set
          if (!fullUpdate.harga_min || !fullUpdate.harga_max) {
            let baseMin = 180000000;
            let baseMax = 200000000;
            switch (fullUpdate.total_grade) {
              case 'A': baseMin = 320000000; baseMax = 350000000; break;
              case 'B': baseMin = 220000000; baseMax = 245000000; break;
              case 'C': baseMin = 160000000; baseMax = 185000000; break;
              case 'D': baseMin = 110000000; baseMax = 135000000; break;
              case 'E': baseMin = 60000000; baseMax = 85000000; break;
            }
            fullUpdate.harga_min = baseMin;
            fullUpdate.harga_max = baseMax;
          }
        }

        changedInspection = fullUpdate;
        return fullUpdate;
      }
      return i;
    });
    setInspections(updated);
    if (changedInspection) {
      persistInspection(changedInspection);
    }
  };

  const handleNavigateToSection = (nextSection: InspectionPhaseSection) => {
    const nextPhase = getPhaseForSection(nextSection);
    const nextProgress = {
      ...(activeInspection?.phase_progress || createInitialPhaseProgress())
    };

    if (nextPhase > activePhase) {
      nextProgress[activePhase] = 'completed';
    }
    if (!nextProgress[nextPhase] || nextProgress[nextPhase] === 'not_started') {
      nextProgress[nextPhase] = 'in_progress';
    }

    setActivePhase(nextPhase);
    setActivePhaseSection(nextSection);
    setSubmitError(null);
    handleUpdateStepData({
      current_phase: nextPhase,
      active_phase_section: nextSection,
      phase_progress: nextProgress
    });
    window.scrollTo(0, 0);
  };

  const handleNavigateToPhase = (phase: InspectionPhase) => {
    const currentSectionBelongsToPhase = getPhaseForSection(activePhaseSection) === phase;
    handleNavigateToSection(
      currentSectionBelongsToPhase ? activePhaseSection : getFirstSectionForPhase(phase)
    );
  };

  const handleAdvanceZoneInPhase2 = (zoneId: ExteriorZoneId, sectionId: InspectionPhaseSection) => {
    if (!activeInspection?.exterior_workflow) return;
    const now = new Date().toISOString();
    const currentZone = activeInspection.exterior_workflow.zones[zoneId];
    const nextProgress = {
      ...(activeInspection.phase_progress || createInitialPhaseProgress()),
      2: 'in_progress' as const
    };
    setActivePhase(2);
    setActivePhaseSection(sectionId);
    setActiveExteriorZone(zoneId);
    setSubmitError(null);
    handleUpdateStepData({
      current_phase: 2,
      active_phase_section: sectionId,
      phase_progress: nextProgress,
      exterior_workflow: {
        ...activeInspection.exterior_workflow,
        zones: {
          ...activeInspection.exterior_workflow.zones,
          [zoneId]: {
            ...currentZone,
            opened_at: currentZone.opened_at || now,
            updated_at: now
          }
        }
      }
    });
    window.scrollTo(0, 0);
  };

  const handleNextStep = () => {
    if (activePhase === 2) {
      const sectionIdx = PHASE_2_SECTION_ORDER.indexOf(activePhaseSection as InspectionPhaseSection);
      if (sectionIdx >= 0 && sectionIdx < PHASE_2_SECTION_ORDER.length - 1) {
        handleAdvanceZoneInPhase2(activeExteriorZone, PHASE_2_SECTION_ORDER[sectionIdx + 1]);
      } else {
        const zoneIdx = PHASE_2_ZONE_ORDER.indexOf(activeExteriorZone);
        if (zoneIdx < PHASE_2_ZONE_ORDER.length - 1) {
          handleAdvanceZoneInPhase2(PHASE_2_ZONE_ORDER[zoneIdx + 1], 'paint_thickness');
        } else {
          handleNavigateToSection(getFirstSectionForPhase(3));
        }
      }
      return;
    }
    const sectionIndex = ORDERED_PHASE_SECTIONS.indexOf(activePhaseSection);
    if (sectionIndex < ORDERED_PHASE_SECTIONS.length - 1) {
      handleNavigateToSection(ORDERED_PHASE_SECTIONS[sectionIndex + 1]);
    }
  };

  const handlePrevStep = () => {
    if (activePhase === 2) {
      const sectionIdx = PHASE_2_SECTION_ORDER.indexOf(activePhaseSection as InspectionPhaseSection);
      if (sectionIdx > 0) {
        handleAdvanceZoneInPhase2(activeExteriorZone, PHASE_2_SECTION_ORDER[sectionIdx - 1]);
      } else {
        const zoneIdx = PHASE_2_ZONE_ORDER.indexOf(activeExteriorZone);
        if (zoneIdx > 0) {
          handleAdvanceZoneInPhase2(
            PHASE_2_ZONE_ORDER[zoneIdx - 1],
            PHASE_2_SECTION_ORDER[PHASE_2_SECTION_ORDER.length - 1]
          );
        } else {
          const phase1Sections = getPhaseConfig(1).sections;
          handleNavigateToSection(phase1Sections[phase1Sections.length - 1].id);
        }
      }
      return;
    }
    const sectionIndex = ORDERED_PHASE_SECTIONS.indexOf(activePhaseSection);
    if (sectionIndex > 0) {
      handleNavigateToSection(ORDERED_PHASE_SECTIONS[sectionIndex - 1]);
    }
  };

  const handleSelectExteriorZone = (zoneId: ExteriorZoneId) => {
    if (!activeInspection?.exterior_workflow) return;

    const now = new Date().toISOString();
    const currentZone = activeInspection.exterior_workflow.zones[zoneId];
    setActiveExteriorZone(zoneId);
    handleUpdateStepData({
      exterior_workflow: {
        ...activeInspection.exterior_workflow,
        zones: {
          ...activeInspection.exterior_workflow.zones,
          [zoneId]: {
            ...currentZone,
            opened_at: currentZone.opened_at || now,
            updated_at: now
          }
        }
      }
    });
  };

  const handleChangeExteriorZoneMode = (mode: ExteriorZoneMode) => {
    if (!activeInspection?.exterior_workflow) return;

    const now = new Date().toISOString();
    const currentZone = activeInspection.exterior_workflow.zones[activeExteriorZone];
    handleUpdateStepData({
      exterior_workflow: {
        ...activeInspection.exterior_workflow,
        zones: {
          ...activeInspection.exterior_workflow.zones,
          [activeExteriorZone]: {
            ...currentZone,
            mode,
            opened_at: currentZone.opened_at || now,
            updated_at: now
          }
        }
      }
    });
  };

  const handleRequestPhoto = (
    category: PhotoCategory,
    label: string,
    source: PhotoSource,
    inspectionItemId?: string,
    replacingPhotoId?: string,
    komponenRef?: string
  ) => {
    if (!activeInspection) return;

    pendingPhotoCaptureRef.current = {
      inspectionId: activeInspection.id,
      category,
      label,
      inspectionItemId,
      replacingPhotoId,
      komponenRef
    };

    cameraInputRef.current?.click();
  };

  const handleUpdateExteriorWorkflow = (inspection: Inspection) => {
    handleUpdateStepData({
      exterior: inspection.exterior,
      exterior_workflow: inspection.exterior_workflow
    });
  };

  const handleExteriorQuickScanResult = (
    item: ExteriorItem,
    result: 'normal' | 'problem'
  ) => {
    if (!activeInspection) return;

    handleUpdateExteriorWorkflow(applyExteriorQuickScanResult(activeInspection, item.id, result));

    if (result === 'problem') {
      handleRequestPhoto(
        'damage_detail',
        `${item.komponen} > Scan Cepat`,
        'camera',
        item.id,
        undefined,
        item.komponen
      );
    }
  };

  const handleExteriorQuickScanGallery = (item: ExteriorItem) => {
    if (!activeInspection) return;

    handleUpdateExteriorWorkflow(applyExteriorQuickScanResult(activeInspection, item.id, 'problem'));
    handleRequestPhoto(
      'damage_detail',
      `${item.komponen} > Scan Cepat`,
      'gallery',
      item.id,
      undefined,
      item.komponen
    );
  };

  const handleMarkExteriorItemsNormal = (items: ExteriorItem[]) => {
    if (!activeInspection || items.length === 0) return;

    const confirmed = window.confirm(
      `Tandai ${items.length} item pada zona ini sebagai Normal? Item tetap dapat diubah satu per satu.`
    );
    if (!confirmed) return;

    handleUpdateExteriorWorkflow(
      markExteriorItemsNormal(activeInspection, items.map(item => item.id))
    );
    triggerToast(`${items.length} item ditandai Normal.`);
  };

  const handleChangeActiveExteriorItems = (updatedItems: ExteriorItem[]) => {
    if (!activeInspection?.exterior) return;

    const updatedItemsById = new Map(updatedItems.map(item => [item.id, item]));
    handleUpdateStepData({
      exterior: activeInspection.exterior.map(item => updatedItemsById.get(item.id) || item)
    });
  };

  const handleCompletePendingExteriorItem = (
    itemId: string,
    fields: Partial<ExteriorItem>
  ) => {
    if (!activeInspection?.exterior) return;

    handleUpdateStepData({
      exterior: activeInspection.exterior.map(item =>
        item.id === itemId ? { ...item, ...fields } : item
      )
    });
    triggerToast('Detail temuan eksterior diperbarui.');
  };

  const handleRequestPendingExteriorPhoto = (
    item: ExteriorItem,
    source: PhotoSource
  ) => {
    handleRequestPhoto(
      'damage_detail',
      `${item.komponen} > Scan Cepat`,
      source,
      item.id,
      undefined,
      item.komponen
    );
  };

  const getInspectionItemCondition = (item: {
    kondisi?: string;
    status_periksa?: string;
  }) => item.status_periksa || item.kondisi || 'Tidak Normal';

  const handleRequestInspectionItemPhoto = (
    item: {
      id: string;
      komponen: string;
      kondisi?: string;
      status_periksa?: string;
    },
    source: PhotoSource
  ) => {
    const condition = getInspectionItemCondition(item);
    handleRequestPhoto(
      'damage_detail',
      `${item.komponen} > ${condition}`,
      source,
      item.id,
      undefined,
      item.komponen
    );
  };

  const getInspectionItemPhotoCount = (item: { id: string; komponen: string }) =>
    (activeInspection?.photos || []).filter(
      photo =>
        photo.category === 'damage_detail' &&
        (photo.inspection_item_id === item.id || photo.komponen_ref === item.komponen)
    ).length;

  const handleChangeVisibleChassisItems = (updatedItems: ChassisItem[]) => {
    if (!activeInspection?.chassis) return;

    const updatedItemsById = new Map(updatedItems.map(item => [item.id, item]));
    handleUpdateStepData({
      chassis: {
        ...activeInspection.chassis,
        items: activeInspection.chassis.items.map(item => updatedItemsById.get(item.id) || item)
      }
    });
  };

  const handleRemovePhoto = (photo: InspectionPhoto) => {
    revokePhotoObjectUrl(photo.file_url);
    revokePhotoObjectUrl(photo.thumbnail_url);
    handleUpdateStepData({
      photos: (activeInspection?.photos || []).filter(item => item.id !== photo.id)
    });
  };

  const handlePhotoFileSelected = async (
    source: PhotoSource,
    event: React.ChangeEvent<HTMLInputElement>
  ) => {
    const file = event.currentTarget.files?.[0];
    const capture = pendingPhotoCaptureRef.current;
    event.currentTarget.value = '';

    if (!file || !capture || !activeInspection || capture.inspectionId !== activeInspection.id) {
      return;
    }

    setProcessingPhotoLabel(capture.label);

    try {
      const { fileBlob, thumbnailBlob, fileName } = await compressInspectionPhoto(file);
      const currentPhotos = activeInspection.photos || [];
      const existingPhoto = capture.replacingPhotoId
        ? currentPhotos.find(photo => photo.id === capture.replacingPhotoId)
        : currentPhotos.find(
            photo => photo.category === capture.category && photo.sub_label === capture.label
          );
      const capturedAt = new Date().toISOString();
      const newPhoto: InspectionPhoto = {
        id: existingPhoto?.id || `photo_${Math.random().toString(36).substr(2, 9)}`,
        category: capture.category,
        sub_label: capture.label,
        file_url: createPhotoObjectUrl(fileBlob),
        thumbnail_url: createPhotoObjectUrl(thumbnailBlob),
        file_name: fileName,
        source,
        captured_at: capturedAt,
        file_size_bytes: fileBlob.size,
        thumbnail_size_bytes: thumbnailBlob.size,
        inspection_item_id: capture.inspectionItemId,
        komponen_ref: capture.komponenRef,
        uploaded_at: capturedAt
      };

      await saveInspectionPhotoAsset(activeInspection.id, newPhoto, fileBlob, thumbnailBlob);
      if (existingPhoto) {
        revokePhotoObjectUrl(existingPhoto.file_url);
        revokePhotoObjectUrl(existingPhoto.thumbnail_url);
      }
      handleUpdateStepData({
        photos: [...currentPhotos.filter(photo => photo.id !== newPhoto.id), newPhoto]
      });
      triggerToast(`Foto ${capture.label} dikompresi dan disimpan secara lokal.`);
    } catch (error) {
      console.error('Gagal memproses foto inspeksi:', error);
      triggerToast('Foto gagal diproses. Pilih foto lain dan coba lagi.');
    } finally {
      pendingPhotoCaptureRef.current = null;
      setProcessingPhotoLabel(null);
    }
  };

  const renderPhotoCaptureActions = (
    category: PhotoCategory,
    label: string,
    inspectionItemId?: string,
    replacingPhotoId?: string
  ) => {
    const isProcessing = processingPhotoLabel === label;
    const isDisabled = processingPhotoLabel !== null;

    return (
      <div className="mt-2">
        <button
          type="button"
          onClick={() => handleRequestPhoto(category, label, 'camera', inspectionItemId, replacingPhotoId)}
          disabled={isDisabled}
          className="w-full bg-indigo-600 hover:bg-indigo-700 disabled:bg-slate-300 text-white font-bold text-[10px] py-1.5 rounded-lg flex items-center justify-center gap-1 cursor-pointer disabled:cursor-wait"
          title="Ambil foto dengan kamera"
        >
          {isProcessing ? (
            <LoaderCircle className="w-3.5 h-3.5 animate-spin" />
          ) : (
            <Camera className="w-3.5 h-3.5" />
          )}
          <span>Ambil Foto</span>
        </button>
      </div>
    );
  };

  // Submission handler
  const handleSubmitFinalInspection = () => {
    if (!activeInspection) return;

    const validationErrors = getSubmitValidationErrors(activeInspection);
    if (validationErrors.length > 0) {
      setSubmitError(validationErrors.join(' '));
      setShowConfirmModal(false);
      return;
    }

    // Update status to submitted
    let submittedInspection = activeInspection;
    const updated = inspections.map(i => {
      if (i.id === activeInspection.id) {
        submittedInspection = {
          ...i,
          status: 'submitted' as const,
          current_phase: 6,
          active_phase_section: 'review',
          phase_progress: {
            ...createInitialPhaseProgress(),
            ...(i.phase_progress || {}),
            6: 'completed'
          },
          submitted_at: new Date().toISOString(),
          updated_at: new Date().toISOString()
        };
        return submittedInspection;
      }
      return i;
    });

    handleSaveInspectionList(updated, submittedInspection);
    setShowConfirmModal(false);
    setShowSuccessScreen(true);
  };

  // Supervisor approvals
  const handleSupervisorApprove = (id: string) => {
    let reviewedInspection: Inspection | null = null;
    const updated = inspections.map(i => {
      if (i.id === id) {
        reviewedInspection = {
          ...i,
          status: 'reviewed' as const,
          updated_at: new Date().toISOString()
        };
        return reviewedInspection;
      }
      return i;
    });
    if (reviewedInspection) {
      handleSaveInspectionList(updated, reviewedInspection);
    }
    triggerToast('Laporan Sesi Inspeksi ini disetujui (Approved) & dikonfirmasi!');
    setCurrentView('dashboard');
  };

  return (
    <div className="min-h-screen bg-slate-50 flex flex-col text-slate-800 font-sans">
      <input
        ref={cameraInputRef}
        type="file"
        accept="image/*"
        capture="environment"
        className="hidden"
        onChange={(event) => void handlePhotoFileSelected('camera', event)}
      />
      <Navbar
        currentUser={currentUser}
        isOffline={isOffline}
        syncPendingCount={syncPendingCount}
        onSync={handleTriggerSync}
        onLogout={handleLogout}
      />

      {/* Global save notifications */}
      {saveToast && (
        <div className="fixed top-20 right-6 z-50 bg-[#1A2B4A] text-white px-5 py-3 rounded-xl border border-slate-700 shadow-xl text-xs font-semibold leading-relaxed animate-bounce">
          {saveToast}
        </div>
      )}

      {/* Main Container */}
      <main className="flex-grow">
        {currentView === 'login' && (
          <LoginScreen onLoginSuccess={handleLoginSuccess} />
        )}

        {currentView === 'dashboard' && currentUser && (
          currentUser.role === 'supervisor' ? (
            <SupervisorDashboard
              inspections={inspections}
              onViewReport={handleViewReport}
            />
          ) : (
            <InspectorDashboard
              inspections={inspections}
              onStartNew={handleStartNewInspection}
              onEditInspection={handleEditInspection}
              onDeleteInspection={handleDeleteInspection}
              onViewReport={handleViewReport}
            />
          )
        )}

        {currentView === 'report' && reportViewId && (
          <ReportPDFView
            inspection={inspections.find(i => i.id === reportViewId)!}
            onBack={() => setCurrentView('dashboard')}
            isSupervisorUser={currentUser?.role === 'supervisor'}
            onApproveBySupervisor={() => handleSupervisorApprove(reportViewId)}
          />
        )}

        {currentView === 'form' && activeInspection && (
          <div className="max-w-4xl mx-auto px-4 py-8">
            {/* Header info */}
            <div className="bg-white rounded-2xl border border-gray-150 p-6 shadow-sm mb-6 flex flex-col md:flex-row md:items-center justify-between">
              <div>
                <span className="text-[10px] font-mono font-bold uppercase text-indigo-600">Sesi Inspeksi Aktif</span>
                <h3 className="text-lg font-bold text-slate-800 mt-1 leading-none font-sans">
                  {activeInspection.no_polisi || 'No Polisi Tambahan'} - {activeInspection.merek || 'Model Baru'}
                </h3>
              </div>
              <div className="mt-3 md:mt-0 flex space-x-2">
                <button
                  id="action-simpan-draft"
                  onClick={handleSaveDraft}
                  className="flex items-center space-x-1.5 bg-slate-100 hover:bg-slate-200 border text-slate-700 text-xs font-semibold px-4 py-2.5 rounded-lg active:scale-95 transition-all cursor-pointer"
                >
                  <Save className="w-4 h-4 text-slate-500" />
                  <span>Simpan Draf</span>
                </button>
                <button
                  onClick={() => {
                    const confirmClose = window.confirm('Kembali ke Dashboard? Data Anda tidak akan hilang.');
                    if (confirmClose) setCurrentView('dashboard');
                  }}
                  className="text-gray-500 hover:bg-gray-100 text-xs font-semibold px-4 py-2.5 rounded-lg"
                >
                  Dashboard
                </button>
              </div>
            </div>

            {/* Six-phase workflow shell */}
            <div className="sticky top-16 z-30 -mx-4 mb-6 border-y border-slate-700 bg-slate-900 px-4 py-3 text-white shadow-lg">
              <div className="max-w-4xl mx-auto">
                <div className="flex items-center justify-between gap-4">
                  <div className="min-w-0">
                    <p className="text-[10px] font-mono font-bold uppercase text-indigo-300">
                      Fase {activePhase} dari {INSPECTION_PHASES.length}
                    </p>
                    <h4 className="mt-0.5 truncate text-sm font-bold">
                      {getPhaseConfig(activePhase).label}
                    </h4>
                    <p className="mt-0.5 hidden truncate text-[10px] text-slate-400 sm:block">
                      {getPhaseConfig(activePhase).description}
                    </p>
                  </div>
                  <div className="w-28 shrink-0 sm:w-40">
                    <div className="mb-1 flex items-center justify-between text-[10px] font-mono">
                      <span className="text-slate-400">PROGRES</span>
                      <span className="font-bold text-indigo-200">{workflowProgressPercent}%</span>
                    </div>
                    <div className="h-1.5 overflow-hidden rounded-full bg-slate-700">
                      <div
                        className="h-full rounded-full bg-emerald-400 transition-all"
                        style={{ width: `${workflowProgressPercent}%` }}
                      />
                    </div>
                  </div>
                </div>

                <div className="mt-3 overflow-x-auto pb-1 scrolling-touch">
                  <div className="flex min-w-[720px] items-center gap-2">
                    {INSPECTION_PHASES.map(phase => {
                      const isActive = activePhase === phase.id;
                      const status = phaseProgress[phase.id] || 'not_started';
                      const PhaseIcon = phase.icon;

                      return (
                        <button
                          id={`phase-nav-btn-${phase.id}`}
                          key={phase.id}
                          type="button"
                          onClick={() => handleNavigateToPhase(phase.id)}
                          className={`flex h-12 flex-1 items-center gap-2 rounded-lg border px-3 text-left transition-colors ${
                            isActive
                              ? 'border-indigo-400 bg-indigo-600 text-white'
                              : status === 'completed'
                                ? 'border-emerald-700 bg-emerald-950/70 text-emerald-100'
                                : 'border-slate-700 bg-slate-800 text-slate-300 hover:bg-slate-700'
                          }`}
                        >
                          {status === 'completed' && !isActive ? (
                            <CheckCircle2 className="h-4 w-4 shrink-0 text-emerald-400" />
                          ) : (
                            <PhaseIcon className={`h-4 w-4 shrink-0 ${isActive ? 'text-white' : 'text-slate-400'}`} />
                          )}
                          <div className="min-w-0">
                            <p className="text-[9px] font-mono font-bold uppercase opacity-70">
                              Fase {phase.id}
                            </p>
                            <p className="truncate text-xs font-semibold">{phase.shortLabel}</p>
                          </div>
                        </button>
                      );
                    })}
                  </div>
                </div>
              </div>
            </div>

            {/* Subsections within the selected physical phase */}
            <div className="mb-6 overflow-x-auto pb-1 scrolling-touch">
              <div className="flex min-w-max gap-2">
                {getPhaseConfig(activePhase).sections.map(section => (
                  <button
                    id={`phase-section-btn-${section.id}`}
                    key={section.id}
                    type="button"
                    onClick={() => handleNavigateToSection(section.id)}
                    className={`rounded-lg border px-3.5 py-2 text-xs font-semibold transition-colors ${
                      activePhaseSection === section.id
                        ? 'border-[#1A2B4A] bg-[#1A2B4A] text-white'
                        : 'border-slate-200 bg-white text-slate-600 hover:bg-slate-50'
                    }`}
                  >
                    {section.label}
                  </button>
                ))}
              </div>
            </div>

            {activePhase === 2 && activeInspection.exterior_workflow && (
              <ExteriorZoneOverview
                workflow={activeInspection.exterior_workflow}
                activeZone={activeExteriorZone}
                activeSection={activePhaseSection}
                chassisCountByZone={chassisCountByZone}
                onSelectZone={handleSelectExteriorZone}
                onModeChange={handleChangeExteriorZoneMode}
              />
            )}

            {/* Validation errors */}
            {submitError && (
              <div className="mb-6 p-4 bg-red-50 text-red-700 border border-red-200. rounded-xl font-sans text-xs font-semibold flex items-start space-x-2">
                <AlertCircle className="w-4 h-4 mt-0.5 text-red-500" />
                <span>{submitError}</span>
              </div>
            )}

            {/* Main active steps forms */}
            <div className="bg-white p-6 rounded-3xl border border-gray-150 shadow-sm min-h-[400px]">
              
              {/* Phase 1: Detail Kendaraan */}
              {activePhaseSection === 'vehicle_details' && (
                <div className="space-y-4">
                  <h4 className="text-base font-bold text-gray-800 pb-2 border-b border-gray-100 flex items-center mb-4">
                    <Smartphone className="w-5 h-5 text-indigo-600 mr-2" />
                    <span>Persiapan: Spesifikasi Detail Kendaraan</span>
                  </h4>
                  
                  <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                    <div>
                      <label className="block text-[10px] font-mono font-bold text-gray-400 uppercase tracking-widest mb-1">
                        Nomor Polisi (Plat)*
                      </label>
                      <input
                        id="form-no-polisi"
                        type="text"
                        value={activeInspection.no_polisi}
                        onChange={(e) => handleUpdateStepData({ no_polisi: formatNoPolisi(e.target.value) })}
                        placeholder="B 1234 ABC"
                        className="w-full text-sm font-sans font-bold border border-gray-250 rounded-lg px-3 py-2.5 bg-white text-slate-800 uppercase"
                      />
                    </div>

                    <div>
                      <label className="block text-[10px] font-mono font-bold text-gray-400 uppercase tracking-widest mb-1">
                        Merek Kendaraan*
                      </label>
                      <select
                        id="form-merek"
                        value={activeInspection.merek}
                        onChange={(e) => handleUpdateStepData({ merek: e.target.value })}
                        className="w-full text-sm border border-gray-250 bg-white text-gray-800 rounded-lg px-3 py-2.5"
                      >
                        <option value="">-- Pilih Merek --</option>
                        {MEREK_MOBIL_PRESETS.map(m => (
                          <option key={m} value={m}>{m}</option>
                        ))}
                      </select>
                    </div>

                    <div>
                      <label className="block text-[10px] font-mono font-bold text-gray-400 uppercase tracking-widest mb-1">
                        Seri & Varian Konten*
                      </label>
                      <input
                        id="form-seri"
                        type="text"
                        value={activeInspection.seri}
                        onChange={(e) => handleUpdateStepData({ seri: e.target.value })}
                        placeholder="Avanza Veloz 1.5 GR"
                        className="w-full text-sm border border-gray-250 bg-white text-gray-800 rounded-lg px-3 py-2.5"
                      />
                    </div>

                    <div>
                      <label className="block text-[10px] font-mono font-bold text-gray-400 uppercase tracking-widest mb-1">
                        Tahun Produksi*
                      </label>
                      <select
                        id="form-tahun"
                        value={activeInspection.tahun}
                        onChange={(e) => handleUpdateStepData({ tahun: parseInt(e.target.value) || new Date().getFullYear() })}
                        className="w-full text-sm border border-gray-250 bg-white text-gray-800 rounded-lg px-3 py-2.5"
                      >
                        {Array.from({ length: 47 }).map((_, i) => {
                          const yr = new Date().getFullYear() - i;
                          return <option key={yr} value={yr}>{yr}</option>;
                        })}
                      </select>
                    </div>

                    <div>
                      <label className="block text-[10px] font-mono font-bold text-gray-400 uppercase tracking-widest mb-1">
                        Transmisi*
                      </label>
                      <div className="flex bg-slate-100 p-1 rounded-lg">
                        {(['AT', 'MT', 'CVT'] as const).map(tr => (
                          <button
                            id={`transmisi-btn-${tr}`}
                            key={tr}
                            type="button"
                            onClick={() => handleUpdateStepData({ transmisi: tr })}
                            className={`flex-grow text-center font-bold text-xs py-2 rounded-md ${
                              activeInspection.transmisi === tr
                                ? 'bg-indigo-650 text-white'
                                : 'text-gray-500 hover:text-gray-800'
                            }`}
                          >
                            {tr}
                          </button>
                        ))}
                      </div>
                    </div>

                    <div>
                      <label className="block text-[10px] font-mono font-bold text-gray-400 uppercase tracking-widest mb-1">
                        Kilometer (KM)*
                      </label>
                      <input
                        id="form-km"
                        type="number"
                        value={activeInspection.km || ''}
                        onChange={(e) => handleUpdateStepData({ km: parseInt(e.target.value) || 0 })}
                        className="w-full text-sm border border-gray-250 bg-white text-gray-800 rounded-lg px-3 py-2.5"
                        placeholder="Cth: 24000"
                      />
                    </div>

                    <div>
                      <label className="block text-[10px] font-mono font-bold text-gray-400 uppercase tracking-widest mb-1">
                        Nomor Rangka*
                      </label>
                      <input
                        id="form-nomor-rangka"
                        type="text"
                        value={activeInspection.nomor_rangka}
                        onChange={(e) => handleUpdateStepData({ nomor_rangka: e.target.value })}
                        placeholder="MHF11BA33MXXXX..."
                        className="w-full text-sm border border-gray-250 bg-white text-gray-800 rounded-lg px-3 py-2.5 font-mono uppercase"
                      />
                    </div>

                    <div>
                      <label className="block text-[10px] font-mono font-bold text-gray-400 uppercase tracking-widest mb-1">
                        Bahan Bakar*
                      </label>
                      <div className="flex bg-slate-100 p-1 rounded-lg">
                        {(['BENSIN', 'SOLAR', 'LISTRIK', 'HYBRID'] as const).map(bb => (
                          <button
                            id={`fuel-btn-${bb}`}
                            key={bb}
                            type="button"
                            onClick={() => handleUpdateStepData({ bahan_bakar: bb })}
                            className={`flex-grow text-center font-bold text-[10px] py-2 rounded-md ${
                              activeInspection.bahan_bakar === bb
                                ? 'bg-indigo-650 text-white'
                                : 'text-gray-500 hover:text-gray-800'
                            }`}
                          >
                            {bb}
                          </button>
                        ))}
                      </div>
                    </div>

                    <div>
                      <label className="block text-[10px] font-mono font-bold text-gray-400 uppercase tracking-widest mb-1">
                        CC Mesin
                      </label>
                      <input
                        id="form-cc"
                        type="text"
                        value={activeInspection.cc}
                        onChange={(e) => handleUpdateStepData({ cc: e.target.value })}
                        placeholder="1500"
                        className="w-full text-sm border border-gray-250 bg-white text-gray-800 rounded-lg px-3 py-2.5"
                      />
                    </div>
                  </div>

                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4 pt-4 border-t border-gray-100">
                    <div>
                      <label className="block text-[10px] font-mono font-bold text-gray-400 uppercase tracking-widest mb-1">
                        Bebas Banjir? (Ya / Tidak)
                      </label>
                      <div className="flex bg-slate-100 p-1 rounded-lg max-w-[240px]">
                        <button
                          id="btn-bebas-banjir-ya"
                          type="button"
                          onClick={() => handleUpdateStepData({ bebas_banjir: true })}
                          className={`flex-grow text-center font-bold text-xs py-2 rounded-md ${
                            activeInspection.bebas_banjir === true ? 'bg-emerald-600 text-white' : 'text-gray-500'
                          }`}
                        >
                          Ya
                        </button>
                        <button
                          id="btn-bebas-banjir-tidak"
                          type="button"
                          onClick={() => handleUpdateStepData({ bebas_banjir: false })}
                          className={`flex-grow text-center font-bold text-xs py-2 rounded-md ${
                            activeInspection.bebas_banjir === false ? 'bg-yellow-600 text-white' : 'text-gray-500'
                          }`}
                        >
                          Bukan
                        </button>
                      </div>
                    </div>

                    <div>
                      <label className="block text-[10px] font-mono font-bold text-gray-400 uppercase tracking-widest mb-1">
                        Bebas Tabrakan Keras? (Ya / Tidak)
                      </label>
                      <div className="flex bg-slate-100 p-1 rounded-lg max-w-[240px]">
                        <button
                          id="btn-bebas-tabrak-ya"
                          type="button"
                          onClick={() => handleUpdateStepData({ bebas_tabrak: true })}
                          className={`flex-grow text-center font-bold text-xs py-2 rounded-md ${
                            activeInspection.bebas_tabrak === true ? 'bg-emerald-600 text-white' : 'text-gray-500'
                          }`}
                        >
                          Ya
                        </button>
                        <button
                          id="btn-bebas-tabrak-tidak"
                          type="button"
                          onClick={() => handleUpdateStepData({ bebas_tabrak: false })}
                          className={`flex-grow text-center font-bold text-xs py-2 rounded-md ${
                            activeInspection.bebas_tabrak === false ? 'bg-red-650 text-white' : 'text-gray-500'
                          }`}
                        >
                          Bukan
                        </button>
                      </div>
                    </div>
                  </div>
                </div>
              )}

              {/* Phase 2: Paint Thickness (filtered by active zone) */}
              {activePhaseSection === 'paint_thickness' && (
                <PaintThicknessSection
                  data={activeInspection.paintThickness || { rata_rata_keseluruhan: 0, components: [] }}
                  onChange={(paintData) => handleUpdateStepData({ paintThickness: paintData })}
                  visibleIndices={PAINT_ZONE_INDICES[activeExteriorZone]}
                />
              )}

              {/* Phase 2: Exterior */}
              {activePhaseSection === 'exterior' && (
                activeInspection.exterior_workflow?.zones[activeExteriorZone].mode === 'quick_scan' ? (
                  <ExteriorQuickScanPanel
                    activeZone={activeExteriorZone}
                    items={activeInspection.exterior || []}
                    processingPhotoLabel={processingPhotoLabel}
                    onScanResult={handleExteriorQuickScanResult}
                    onMarkAllNormal={handleMarkExteriorItemsNormal}
                  />
                ) : (
                  <InspectionListSection
                    sectionType="exterior"
                    items={activeExteriorItems}
                    catatanGeneral={activeInspection.catatan_inspector || ''}
                    title={`Detail Eksterior: ${activeExteriorZone === 'front' ? 'Depan' : activeExteriorZone === 'right' ? 'Samping Kanan' : activeExteriorZone === 'rear' ? 'Belakang' : 'Samping Kiri'}`}
                    description="Lengkapi kode kondisi, level kerusakan, catatan, dan foto inline untuk item bermasalah."
                    processingPhotoLabel={processingPhotoLabel}
                    getPhotoCount={getInspectionItemPhotoCount}
                    onRequestPhoto={handleRequestInspectionItemPhoto}
                    onChangeItems={handleChangeActiveExteriorItems}
                    onChangeCatatanGeneral={(text) => handleUpdateStepData({ catatan_inspector: text })}
                  />
                )
              )}

              {/* Phase 4: Interior */}
              {activePhaseSection === 'interior' && (
                <div>
                  <PendingExteriorDetailsPanel
                    exteriorItems={pendingExteriorDetails.exteriorItems}
                    paintComponents={pendingExteriorDetails.paintComponents}
                    onCompleteItem={handleCompletePendingExteriorItem}
                    onRequestPhoto={handleRequestPendingExteriorPhoto}
                    onOpenPaintThickness={() => handleNavigateToSection('paint_thickness')}
                  />
                  <InspectionListSection
                    sectionType="interior"
                    items={activeInspection.interior?.items || []}
                    catatanGeneral={activeInspection.interior?.catatan_general || ''}
                    title="Interior Kabin"
                    description="Periksa komponen dari dalam kendaraan setelah detail eksterior tertunda diselesaikan."
                    processingPhotoLabel={processingPhotoLabel}
                    getPhotoCount={getInspectionItemPhotoCount}
                    onRequestPhoto={handleRequestInspectionItemPhoto}
                    onChangeItems={(updated) => handleUpdateStepData({
                      interior: { ...activeInspection.interior!, items: updated }
                    })}
                    onChangeCatatanGeneral={(text) => handleUpdateStepData({
                      interior: { ...activeInspection.interior!, catatan_general: text }
                    })}
                  />
                </div>
              )}

              {/* Phase 3: Mechanical */}
              {activePhaseSection === 'mechanical' && (
                <InspectionListSection
                  sectionType="mechanical"
                  items={activeInspection.mechanical?.items || []}
                  catatanGeneral={activeInspection.mechanical?.catatan_general || ''}
                  title="Mekanikal dan Mesin"
                  description="Kerjakan pemeriksaan ini saat kap mesin terbuka agar perpindahan inspector tetap efisien."
                  processingPhotoLabel={processingPhotoLabel}
                  getPhotoCount={getInspectionItemPhotoCount}
                  onRequestPhoto={handleRequestInspectionItemPhoto}
                  onChangeItems={(updated) => handleUpdateStepData({
                    mechanical: { ...activeInspection.mechanical!, items: updated }
                  })}
                  onChangeCatatanGeneral={(text) => handleUpdateStepData({
                    mechanical: { ...activeInspection.mechanical!, catatan_general: text }
                  })}
                />
              )}

              {/* Phase 2: Chassis (zone-based) */}
              {activePhaseSection === 'chassis' && (
                <InspectionListSection
                  sectionType="chassis"
                  items={activeZoneChassisItems}
                  catatanGeneral={activeInspection.chassis?.catatan_general || ''}
                  title={`Rangka — Zona ${activeExteriorZone === 'front' ? 'Depan' : activeExteriorZone === 'left' ? 'Samping Kiri' : activeExteriorZone === 'rear' ? 'Belakang' : 'Samping Kanan'}`}
                  description="Periksa komponen rangka pada sisi kendaraan yang sedang diinspeksi."
                  processingPhotoLabel={processingPhotoLabel}
                  getPhotoCount={getInspectionItemPhotoCount}
                  onRequestPhoto={handleRequestInspectionItemPhoto}
                  onChangeItems={handleChangeVisibleChassisItems}
                  onChangeCatatanGeneral={(text) => handleUpdateStepData({
                    chassis: { ...activeInspection.chassis!, catatan_general: text }
                  })}
                />
              )}

              {/* Phase 4: Pengujian Kolong Interior */}
              {activePhaseSection === 'kolong_interior' && (
                <div className="space-y-6">
                  <div className="border-b border-slate-100 pb-4">
                    <h4 className="text-base font-bold text-slate-800">Pengujian Kolong Interior</h4>
                    <p className="mt-1 text-xs text-slate-500">
                      Periksa tanda kebocoran atau kelembaban di bawah setiap area kabin. Lakukan saat kondisi kering untuk hasil akurat.
                    </p>
                  </div>

                  <div className="overflow-hidden rounded-xl border border-gray-150 shadow-sm">
                    {/* Header tabel */}
                    <div className="grid grid-cols-3 gap-px bg-slate-200 text-[10px] font-mono font-bold uppercase text-gray-500">
                      <div className="bg-slate-50 px-4 py-2.5">Area</div>
                      <div className="bg-slate-50 px-4 py-2.5">Kanan</div>
                      <div className="bg-slate-50 px-4 py-2.5">Kiri</div>
                    </div>

                    {/* Baris per area */}
                    <div className="divide-y divide-gray-100">
                      {KOLONG_INTERIOR_ROWS.map((row, ri) => {
                        const kananItem = (activeInspection.kolong_interior?.items || []).find(
                          i => i.komponen === row.kanan
                        );
                        const kiriItem = (activeInspection.kolong_interior?.items || []).find(
                          i => i.komponen === row.kiri
                        );

                        const updateKolongItem = (komponen: string, fields: Partial<KolongItem>) => {
                          const items = activeInspection.kolong_interior?.items || [];
                          handleUpdateStepData({
                            kolong_interior: {
                              ...activeInspection.kolong_interior!,
                              items: items.map(item =>
                                item.komponen === komponen ? { ...item, ...fields } : item
                              )
                            }
                          });
                        };

                        const renderCell = (item: KolongItem | undefined, komponen: string) => {
                          if (!item) return null;
                          const isTD = !!item.tidak_dinilai;
                          const isNormal = item.kondisi === 'Normal';
                          return (
                            <div className="space-y-1.5">
                              <select
                                value={isTD ? 'Normal' : item.kondisi}
                                disabled={isTD}
                                onChange={e => updateKolongItem(komponen, { kondisi: e.target.value })}
                                className={`w-full text-xs font-semibold border rounded-lg px-2 py-1.5 transition-all ${
                                  isTD
                                    ? 'bg-slate-100 text-slate-400 border-slate-200 cursor-not-allowed'
                                    : isNormal
                                      ? 'bg-white text-emerald-700 border-emerald-200 focus:outline-none focus:ring-1 focus:ring-emerald-400'
                                      : 'bg-red-50 text-red-700 border-red-300 focus:outline-none focus:ring-1 focus:ring-red-400'
                                }`}
                              >
                                <option value="Normal">✓ Normal</option>
                                <optgroup label="Kebocoran">
                                  {KODE_KONDISI_KOLONG.filter(k => ['Bocor/Basah','Lembab'].includes(k.kode)).map(k => (
                                    <option key={k.kode} value={k.kode}>⚠ {k.kode} - {k.keterangan}</option>
                                  ))}
                                </optgroup>
                                <optgroup label="Kerusakan Fisik">
                                  {KODE_KONDISI_KOLONG.filter(k => ['S','SC','U','X','Y'].includes(k.kode)).map(k => (
                                    <option key={k.kode} value={k.kode}>{k.kode} - {k.keterangan}</option>
                                  ))}
                                </optgroup>
                              </select>
                              {!isNormal && !isTD && (
                                <input
                                  type="text"
                                  value={item.catatan || ''}
                                  onChange={e => updateKolongItem(komponen, { catatan: e.target.value })}
                                  placeholder="Catatan..."
                                  className="w-full text-xs border border-gray-200 bg-white rounded-lg px-2 py-1 focus:outline-none"
                                />
                              )}
                              {/* Foto dokumentasi kolong — selalu tampil */}
                              {!isTD && (() => {
                                const kolongPhotoCount = getInspectionItemPhotoCount(item);
                                const kolongPhotoLabel = `${item.komponen} > ${item.kondisi}`;
                                const isProcessing = processingPhotoLabel === kolongPhotoLabel;
                                return (
                                  <div className="flex gap-1.5 pt-1">
                                    <button type="button"
                                      onClick={() => handleRequestPhoto('damage_detail', kolongPhotoLabel, 'camera', item.id, undefined, item.komponen)}
                                      disabled={processingPhotoLabel !== null}
                                      className="flex-1 flex h-7 items-center justify-center gap-1 rounded-md bg-indigo-600 text-[9px] font-bold text-white hover:bg-indigo-700 disabled:opacity-60">
                                      {isProcessing ? <LoaderCircle className="h-3 w-3 animate-spin" /> : <Camera className="h-3 w-3" />}
                                      Kamera
                                    </button>
                                    {kolongPhotoCount > 0 && (
                                      <span className="flex items-center text-[9px] font-mono text-emerald-600 ml-1">
                                        {kolongPhotoCount}✓
                                      </span>
                                    )}
                                  </div>
                                );
                              })()}
                              <label className="flex items-center gap-1 text-[9px] text-slate-400 cursor-pointer select-none">
                                <input
                                  type="checkbox"
                                  checked={isTD}
                                  onChange={() => updateKolongItem(komponen, {
                                    tidak_dinilai: !isTD,
                                    ...((!isTD) ? { kondisi: 'Normal', catatan: '' } : {})
                                  })}
                                  className="rounded w-3 h-3 border-gray-300 text-slate-400 cursor-pointer"
                                />
                                Tidak dinilai
                              </label>
                            </div>
                          );
                        };

                        return (
                          <div key={ri} className="grid grid-cols-3 gap-px bg-slate-100">
                            <div className="bg-white px-4 py-3 flex items-start pt-4">
                              <span className="text-xs font-bold text-slate-700">{row.label}</span>
                            </div>
                            <div className="bg-white px-4 py-3">{renderCell(kananItem, row.kanan)}</div>
                            <div className="bg-white px-4 py-3">{renderCell(kiriItem, row.kiri)}</div>
                          </div>
                        );
                      })}
                    </div>
                  </div>

                  {/* Catatan umum */}
                  <div className="pt-2">
                    <label className="block text-xs font-semibold text-gray-500 uppercase tracking-wider font-mono mb-2">
                      Catatan Pengujian Kolong
                    </label>
                    <textarea
                      rows={3}
                      value={activeInspection.kolong_interior?.catatan_general || ''}
                      onChange={(e) => handleUpdateStepData({
                        kolong_interior: { ...activeInspection.kolong_interior!, catatan_general: e.target.value }
                      })}
                      placeholder="Catatan tambahan hasil pengujian kolong..."
                      className="w-full text-sm font-sans border border-gray-250 bg-white text-gray-800 rounded-xl p-3.5 focus:outline-none"
                    />
                  </div>
                </div>
              )}

              {/* Phase 5: Test Drive */}
              {activePhaseSection === 'test_drive' && (
                <InspectionListSection
                  sectionType="testDrive"
                  items={activeInspection.testDrive?.items || []}
                  catatanGeneral={activeInspection.testDrive?.catatan_general || ''}
                  title="Hasil Test Drive"
                  description="Catat rasa berkendara, bunyi, fungsi kemudi, pengereman, dan komponen bergerak."
                  onChangeItems={(updated) => handleUpdateStepData({
                    testDrive: { ...activeInspection.testDrive!, items: updated }
                  })}
                  onChangeCatatanGeneral={(text) => handleUpdateStepData({
                    testDrive: { ...activeInspection.testDrive!, catatan_general: text }
                  })}
                />
              )}

              {/* Phase 1: Foto Kendaraan (6 standard photo fields) */}
              {activePhaseSection === 'initial_vehicle_photos' && (
                <div className="space-y-6">
                  <div className="border-b pb-3.5 mb-2">
                    <h4 className="text-base font-bold text-slate-800">Persiapan: Foto Kendaraan Standar</h4>
                    <p className="text-xs text-gray-400 font-mono mt-0.5">Wajib melampirkan minimal 6 foto orisinal berikut sebelum pengajuan.</p>
                  </div>

                  <div className="grid grid-cols-2 sm:grid-cols-3 gap-6">
                    {INITIAL_VEHICLE_PHOTO_SLOTS.map((slot) => {
                      const photo = findPhotoForSlot(activeInspection.photos || [], slot);
                      
                      return (
                        <div key={slot.label} className="bg-slate-50 border rounded-xl p-4 text-center flex flex-col justify-between aspect-square relative shadow-sm">
                          {photo ? (
                            <div className="relative group w-full h-[60%] border border-gray-100 rounded-lg overflow-hidden flex items-center justify-center bg-white mb-2">
                              <img
                                src={photo.thumbnail_url || photo.file_url}
                                alt={slot.label}
                                referrerPolicy="no-referrer"
                                className="w-full h-full object-cover"
                              />
                              <button
                                onClick={() => handleRemovePhoto(photo)}
                                className="absolute top-1 right-1 bg-red-650 text-white rounded-full p-1 border hover:bg-slate-900 shadow-lg"
                                title="Hapus Foto"
                              >
                                <X className="w-3.5 h-3.5" />
                              </button>
                            </div>
                          ) : (
                            <div className="w-full h-[60%] rounded-lg border-2 border-dashed border-gray-250 flex flex-col items-center justify-center py-4 bg-slate-100/50 mb-2">
                              <Camera className="w-6 h-6 text-slate-350" />
                              <span className="text-[10px] text-gray-400 mt-1">Kosong</span>
                            </div>
                          )}

                          <div>
                            <p className="text-xs font-bold text-gray-700">{slot.label}</p>
                            <span className="text-[9px] font-bold uppercase text-red-600">Wajib</span>
                          </div>
                          {renderPhotoCaptureActions(slot.category, slot.label, undefined, photo?.id)}
                        </div>
                      );
                    })}
                  </div>
                </div>
              )}

              {/* Phase 1: Foto Dokumen */}
              {activePhaseSection === 'initial_documents' && (
                <div className="space-y-6">
                  <div className="border-b pb-3">
                    <h4 className="text-base font-bold text-slate-700">Persiapan: Foto Dokumen Legalitas</h4>
                  </div>
                  <div className="grid grid-cols-2 md:grid-cols-3 gap-6">
                    {INITIAL_DOCUMENT_PHOTO_SLOTS.map((slot) => {
                      const photo = findPhotoForSlot(activeInspection.photos || [], slot);
                      return (
                        <div key={slot.label} className="bg-slate-50 border rounded-xl p-4 text-center flex flex-col justify-between aspect-square relative shadow-sm">
                          {photo ? (
                            <div className="relative group w-full h-[60%] border border-gray-150 rounded-lg overflow-hidden flex items-center justify-center bg-white mb-2">
                              <img src={photo.thumbnail_url || photo.file_url} alt={slot.label} referrerPolicy="no-referrer" className="w-full h-full object-cover" />
                              <button
                                onClick={() => handleRemovePhoto(photo)}
                                className="absolute top-1 right-1 bg-red-650 text-white rounded-full p-1 shadow-lg"
                              >
                                <X className="w-3.5 h-3.5" />
                              </button>
                            </div>
                          ) : (
                            <div className="w-full h-[60%] rounded-lg border-2 border-dashed border-gray-250 flex flex-col items-center justify-center py-4 bg-slate-100/50 mb-2">
                              <Camera className="w-6 h-6 text-slate-350" />
                              <span className="text-[10px] text-gray-400 mt-1">Belum diunggah</span>
                            </div>
                          )}
                          <div>
                            <p className="text-xs font-bold text-gray-700">{slot.label}</p>
                            <span className={`text-[9px] font-bold uppercase ${slot.required ? 'text-red-600' : 'text-slate-400'}`}>
                              {slot.required ? 'Wajib' : 'Opsional'}
                            </span>
                          </div>
                          {renderPhotoCaptureActions(slot.category, slot.label, undefined, photo?.id)}
                        </div>
                      );
                    })}
                  </div>
                </div>
              )}

              {/* Phase 1: Foto Kelengkapan Unit */}
              {activePhaseSection === 'initial_completeness' && (
                <div className="space-y-6">
                  <div className="border-b pb-3">
                    <h4 className="text-base font-bold text-slate-700">Persiapan: Foto Aksesoris & Kelengkapan</h4>
                  </div>
                  <div className="grid grid-cols-2 md:grid-cols-4 gap-6">
                    {INITIAL_COMPLETENESS_PHOTO_SLOTS.map((slot) => {
                      const photo = findPhotoForSlot(activeInspection.photos || [], slot);
                      return (
                        <div key={slot.label} className="bg-slate-50 border rounded-xl p-4 text-center flex flex-col justify-between aspect-square relative shadow-sm">
                          {photo ? (
                            <div className="relative group w-full h-[60%] border border-gray-150 rounded-lg overflow-hidden flex items-center justify-center bg-white mb-2">
                              <img src={photo.thumbnail_url || photo.file_url} alt={slot.label} referrerPolicy="no-referrer" className="w-full h-full object-cover" />
                              <button
                                onClick={() => handleRemovePhoto(photo)}
                                className="absolute top-1 right-1 bg-red-650 text-white rounded-full p-1 shadow-lg"
                              >
                                <X className="w-3.5 h-3.5" />
                              </button>
                            </div>
                          ) : (
                            <div className="w-full h-[60%] rounded-lg border-2 border-dashed border-gray-250 flex flex-col items-center justify-center py-4 bg-slate-100/50 mb-2">
                              <Camera className="w-6 h-6 text-slate-350" />
                              <span className="text-[10px] text-gray-400 mt-1">Kosong</span>
                            </div>
                          )}
                          <div>
                            <p className="text-xs font-bold text-gray-700">{slot.label}</p>
                            <span className={`text-[9px] font-bold uppercase ${slot.required ? 'text-red-600' : 'text-slate-400'}`}>
                              {slot.required ? 'Wajib' : 'Opsional'}
                            </span>
                          </div>
                          {renderPhotoCaptureActions(slot.category, slot.label, undefined, photo?.id)}
                        </div>
                      );
                    })}
                  </div>
                </div>
              )}

              {/* Phase 1: Dokumen Non-Legalitas */}
              {activePhaseSection === 'dokumen_non_legalitas' && (
                <InspectionListSection
                  sectionType="mechanical"
                  items={activeInspection.dokumen_non_legalitas?.items || []}
                  catatanGeneral={activeInspection.dokumen_non_legalitas?.catatan_general || ''}
                  title="Dokumen Non-Legalitas"
                  description="Periksa ketersediaan buku manual, kunci cadangan, dan riwayat servis kendaraan."
                  processingPhotoLabel={processingPhotoLabel}
                  getPhotoCount={getInspectionItemPhotoCount}
                  onRequestPhoto={handleRequestInspectionItemPhoto}
                  onChangeItems={(updated) => handleUpdateStepData({
                    dokumen_non_legalitas: { ...activeInspection.dokumen_non_legalitas!, items: updated }
                  })}
                  onChangeCatatanGeneral={(text) => handleUpdateStepData({
                    dokumen_non_legalitas: { ...activeInspection.dokumen_non_legalitas!, catatan_general: text }
                  })}
                />
              )}

              {/* Phase 4: Mekanikal Kabin */}
              {activePhaseSection === 'interior_mekanikal' && (
                <InspectionListSection
                  sectionType="mechanical"
                  items={activeInspection.interior_mekanikal?.items || []}
                  catatanGeneral={activeInspection.interior_mekanikal?.catatan_general || ''}
                  title="Mekanikal Kabin"
                  description="Pengujian fitur elektrikal dan mekanikal yang dioperasikan dari dalam kabin."
                  processingPhotoLabel={processingPhotoLabel}
                  getPhotoCount={getInspectionItemPhotoCount}
                  onRequestPhoto={handleRequestInspectionItemPhoto}
                  onChangeItems={(updated) => handleUpdateStepData({
                    interior_mekanikal: { ...activeInspection.interior_mekanikal!, items: updated }
                  })}
                  onChangeCatatanGeneral={(text) => handleUpdateStepData({
                    interior_mekanikal: { ...activeInspection.interior_mekanikal!, catatan_general: text }
                  })}
                />
              )}

              {/* Phase 6: Foto Detail Kerusakan */}
              {activePhaseSection === 'damage_photos' && (
                <div className="space-y-6">
                  <div className="border-b pb-3.5 mb-2 flex items-center justify-between">
                    <div>
                      <h4 className="text-base font-bold text-slate-800">Foto Detail Kerusakan</h4>
                      <p className="text-xs text-gray-400 font-mono mt-0.5">Auto-generate dari komponen non-normal yang Anda input sebelumnya.</p>
                    </div>
                  </div>

                  {/* Extract active components that entered abnormal state */}
                  {(() => {
                    const damagedList: { id: string; name: string; sectionName: string; cond: string }[] = [];
                    // Paint thickness
                    if (activeInspection.paintThickness?.components) {
                      activeInspection.paintThickness.components.forEach(c => {
                        if (c.kondisi === 'TidakNormal' && !c.tidak_dinilai) {
                          damagedList.push({ id: c.id, name: c.nama_komponen, sectionName: 'Ketebalan Cat', cond: 'Ketebalan Cat Tidak Normal' });
                        }
                      });
                    }
                    // Exterior
                    if (activeInspection.exterior) {
                      activeInspection.exterior.forEach(i => {
                        if (i.kondisi !== 'Normal' && !i.tidak_dinilai) {
                          damagedList.push({ id: i.id, name: i.komponen, sectionName: 'Eksterior', cond: i.kondisi });
                        }
                      });
                    }
                    // Interior
                    if (activeInspection.interior?.items) {
                      activeInspection.interior.items.forEach(i => {
                        if (i.kondisi !== 'Normal' && !i.tidak_dinilai) {
                          damagedList.push({ id: i.id, name: i.komponen, sectionName: 'Interior', cond: i.kondisi });
                        }
                      });
                    }
                    // Mechanical
                    if (activeInspection.mechanical?.items) {
                      activeInspection.mechanical.items.forEach(i => {
                        if (i.kondisi !== 'Normal' && !i.tidak_dinilai) {
                          damagedList.push({ id: i.id, name: i.komponen, sectionName: 'Mekanikal', cond: i.kondisi });
                        }
                      });
                    }
                    // Chassis
                    if (activeInspection.chassis?.items) {
                      activeInspection.chassis.items.forEach(i => {
                        if (i.kondisi !== 'Normal' && !i.tidak_dinilai) {
                          damagedList.push({ id: i.id, name: i.komponen, sectionName: 'Rangka', cond: i.kondisi });
                        }
                      });
                    }
                    if (damagedList.length === 0) {
                      return (
                        <div className="p-8 text-center bg-emerald-50 text-emerald-900 border border-emerald-100 rounded-xl font-semibold text-xs flex items-center justify-center space-x-2">
                          <Check className="w-5 h-5 text-emerald-600" />
                          <span>Tidak ada part rusak terdeteksi! Klik Next untuk melanjutkan.</span>
                        </div>
                      );
                    }

                    return (
                      <div className="space-y-4">
                        {damagedList.map((dmg) => {
                          const cameraLabel = `${dmg.name} > ${dmg.cond}`;
                          const photo = (activeInspection.photos || []).find(p => p.sub_label === cameraLabel && p.category === 'damage_detail');
                          
                          return (
                            <div key={dmg.id} className="p-4 bg-slate-50 border rounded-xl flex items-center justify-between shadow-sm">
                              <div>
                                <span className="text-[9px] uppercase font-mono font-bold text-red-500 bg-red-50 border border-red-200. px-2 py-0.5 rounded-full">{dmg.sectionName}</span>
                                <h5 className="font-bold text-sm text-gray-800 mt-1.5">{dmg.name}</h5>
                                <p className="text-xs text-gray-400 font-mono mt-0.5">Kondisi: {dmg.cond}</p>
                              </div>

                              <div className="flex items-center space-x-3">
                                {photo && (
                                  <div className="w-12 h-12 border rounded-lg overflow-hidden flex items-center justify-center bg-white relative">
                                    <img src={photo.thumbnail_url || photo.file_url} alt="Damage" referrerPolicy="no-referrer" className="w-[100%] h-[100%] object-cover" />
                                  </div>
                                )}
                                <div className="min-w-[150px]">
                                  {renderPhotoCaptureActions('damage_detail', cameraLabel, dmg.id, photo?.id)}
                                </div>
                              </div>
                            </div>
                          );
                        })}
                      </div>
                    );
                  })()}
                </div>
              )}

              {/* Phase 6: Grading & Harga */}
              {activePhaseSection === 'grading' && (
                <div className="space-y-6">
                  <div className="border-b pb-3">
                    <h4 className="text-base font-bold text-slate-700">Grading Final & Estimasi Harga</h4>
                  </div>

                  <div className="grid grid-cols-1 md:grid-cols-2 gap-6 bg-slate-50 p-5 rounded-2xl border border-gray-150">
                    {/* Realtime Grade indicator */}
                    <div className="flex flex-col items-center justify-center text-center p-4 bg-white rounded-xl border border-gray-200 shadow-sm">
                      <h4 className="text-xs font-mono font-bold uppercase text-gray-400">Total Grade Terkalkulasi</h4>
                      <span className="w-16 h-16 bg-indigo-650 border border-indigo-400 text-white flex items-center justify-center text-3xl font-extrabold rounded-2xl font-mono mt-3.5">
                        {activeInspection.total_grade || '-'}
                      </span>
                      <p className="text-xs text-gray-400 mt-2 font-mono">Formula: Rata-rata 4 Kategori</p>
                    </div>

                    {/* Manual overrides */}
                    <div>
                      <label className="flex items-center space-x-2 text-xs font-semibold text-gray-700 cursor-pointer">
                        <input
                          id="manual-override-checkbox"
                          type="checkbox"
                          checked={activeInspection.grade_overridden || false}
                          onChange={(e) => handleUpdateStepData({ grade_overridden: e.target.checked })}
                          className="rounded border-gray-305 text-indigo-600 focus:ring-indigo-300 w-4 h-4"
                        />
                        <span>Lakukan Koreksi Grade (Override) Manusia</span>
                      </label>

                      {activeInspection.grade_overridden && (
                        <div className="mt-3.5 space-y-3.5 bg-indigo-50/50 p-4 rounded-xl border border-indigo-100">
                          <div>
                            <label className="block text-[10px] font-mono font-bold text-slate-500 uppercase">Pilih Grade Baru*</label>
                            <select
                              id="override-grade-select"
                              value={activeInspection.total_grade}
                              onChange={(e) => handleUpdateStepData({ total_grade: e.target.value as Grade })}
                              className="w-full text-xs border border-gray-300 bg-white rounded-lg p-2 font-bold mt-1"
                            >
                              <option value="A">Grade A (Sangat Baik)</option>
                              <option value="B">Grade B (Baik)</option>
                              <option value="C">Grade C (Cukup)</option>
                              <option value="D">Grade D (Kurang Baik)</option>
                              <option value="E">Grade E (Buruk)</option>
                            </select>
                          </div>

                          <div>
                            <label className="block text-[10px] font-mono font-bold text-slate-500 uppercase">Alasan Otoritatif Override*</label>
                            <input
                              id="override-reason-input"
                              type="text"
                              value={activeInspection.grade_override_reason || ''}
                              onChange={(e) => handleUpdateStepData({ grade_override_reason: e.target.value })}
                              placeholder="Masukkan alasan koreksi terperinci..."
                              className="w-full text-xs font-sans border border-gray-300 bg-white rounded-lg px-2.5 py-1.5 mt-1 text-slate-800"
                            />
                          </div>
                        </div>
                      )}
                    </div>
                  </div>

                  {/* Sub-grade breakdown per kategori */}
                  <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
                    {([
                      { label: 'Eksterior', grade: activeInspection.grade_eksterior, count: (activeInspection.exterior || []).filter(i => !i.tidak_dinilai && i.kondisi !== 'Normal').length, Icon: Car },
                      { label: 'Interior', grade: activeInspection.grade_interior, count: (activeInspection.interior?.items || []).filter(i => !i.tidak_dinilai && i.kondisi !== 'Normal').length, Icon: Armchair },
                      { label: 'Mekanikal', grade: activeInspection.grade_mekanikal, count: (activeInspection.mechanical?.items || []).filter(i => !i.tidak_dinilai && i.kondisi !== 'Normal').length, Icon: Wrench },
                      { label: 'Rangka', grade: activeInspection.grade_rangka, count: (activeInspection.chassis?.items || []).filter(i => !i.tidak_dinilai && i.kondisi !== 'Normal').length, Icon: SlidersHorizontal }
                    ]).map(({ label, grade, count, Icon }) => {
                      const bgColor = !grade ? 'bg-slate-300' : grade === 'A' ? 'bg-emerald-600' : grade === 'B' ? 'bg-blue-600' : grade === 'C' ? 'bg-amber-500' : 'bg-red-600';
                      return (
                        <div key={label} className="flex flex-col items-center p-3 bg-white rounded-xl border border-gray-200 shadow-sm text-center">
                          <Icon className="w-4 h-4 text-slate-400 mb-1" />
                          <p className="text-[9px] font-mono font-bold uppercase text-gray-400">{label}</p>
                          <span className={`w-10 h-10 ${bgColor} text-white flex items-center justify-center text-lg font-extrabold rounded-xl font-mono mt-1.5`}>
                            {grade || '-'}
                          </span>
                          <p className="text-[9px] text-gray-400 mt-1">{count} temuan</p>
                        </div>
                      );
                    })}
                  </div>

                  {/* Pricing Inputs */}
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-6 pt-4 border-t border-gray-150">
                    <div>
                      <label className="block text-[10px] font-mono font-bold text-gray-400 uppercase tracking-widest mb-1.5">
                        Harga Penawaran Minimum (Rp)*
                      </label>
                      <input
                        id="form-harga-min"
                        type="number"
                        value={activeInspection.harga_min || ''}
                        onChange={(e) => handleUpdateStepData({ harga_min: parseInt(e.target.value) || 0 })}
                        className="w-full text-sm font-semibold text-[#1A2B4A] font-mono border border-gray-250 bg-white rounded-lg px-3.5 py-2.5"
                        placeholder="Cth: 195000000"
                      />
                      <span className="text-[10px] font-mono text-gray-400 mt-1 block">Formatted: {formatRupiah(activeInspection.harga_min)}</span>
                    </div>

                    <div>
                      <label className="block text-[10px] font-mono font-bold text-gray-400 uppercase tracking-widest mb-1.5">
                        Harga Penawaran Maksimum (Rp)*
                      </label>
                      <input
                        id="form-harga-max"
                        type="number"
                        value={activeInspection.harga_max || ''}
                        onChange={(e) => handleUpdateStepData({ harga_max: parseInt(e.target.value) || 0 })}
                        className="w-full text-sm font-semibold text-[#1A2B4A] font-mono border border-gray-250 bg-white rounded-lg px-3.5 py-2.5"
                        placeholder="Cth: 215000000"
                      />
                      <span className="text-[10px] font-mono text-gray-400 mt-1 block">Formatted: {formatRupiah(activeInspection.harga_max)}</span>
                    </div>
                  </div>
                </div>
              )}

              {/* Phase 6: Review & Submit */}
              {activePhaseSection === 'review' && (
                <div className="space-y-6">
                  <div className="border-b pb-3.5 mb-2">
                    <h4 className="text-base font-bold text-slate-800">Review Akhir & Submit Laporan</h4>
                    <p className="text-xs text-gray-400 font-mono mt-0.5">Harap tinjau kembali ringkasan pemeriksaan teknis sebelum dikirimkan ke supervisor.</p>
                  </div>

                  {activeSubmitValidationErrors.length > 0 ? (
                    <div className="rounded-xl border border-amber-200 bg-amber-50 p-4">
                      <div className="flex items-center gap-2 text-amber-900">
                        <AlertCircle className="h-4 w-4 shrink-0 text-amber-600" />
                        <h5 className="text-xs font-bold">
                          {activeSubmitValidationErrors.length} hal perlu dilengkapi sebelum submit
                        </h5>
                      </div>
                      <ul className="mt-3 space-y-1.5 pl-5 text-xs leading-relaxed text-amber-800 list-disc">
                        {activeSubmitValidationErrors.map(error => (
                          <li key={error}>{error}</li>
                        ))}
                      </ul>
                    </div>
                  ) : (
                    <div className="flex items-center gap-2 rounded-xl border border-emerald-200 bg-emerald-50 p-4 text-xs font-semibold text-emerald-800">
                      <CheckCircle2 className="h-4 w-4 shrink-0 text-emerald-600" />
                      Semua data wajib sudah lengkap. Laporan siap diajukan.
                    </div>
                  )}

                  <div className="bg-slate-50 p-5 rounded-2xl border border-gray-150 space-y-4">
                    <div className="grid grid-cols-2 gap-4 text-xs font-sans">
                      <div>
                        <p className="text-[9px] uppercase font-mono font-bold text-gray-400">Nomor Polisi</p>
                        <p className="font-bold text-slate-800 mt-0.5">{activeInspection.no_polisi}</p>
                      </div>
                      <div>
                        <p className="text-[9px] uppercase font-mono font-bold text-gray-400">Inspektor Penanggung Jawab</p>
                        <p className="font-bold text-slate-800 mt-0.5">{activeInspection.inspector_name}</p>
                      </div>
                      <div>
                        <p className="text-[9px] uppercase font-mono font-bold text-gray-400">Cabang Sesi</p>
                        <p className="font-bold text-slate-800 mt-0.5">{activeInspection.lokasi_inspeksi}</p>
                      </div>
                      <div>
                        <p className="text-[9px] uppercase font-mono font-bold text-gray-400">Grade Final Otomatis</p>
                        <p className="font-extrabold text-indigo-700 font-mono mt-0.5">{activeInspection.total_grade || '-'}</p>
                      </div>
                    </div>

                    <div className="bg-white border rounded-xl p-3.5 flex items-center justify-between text-xs">
                      <div className="flex items-center space-x-2 text-slate-700">
                        <CheckSquare className="w-5 h-5 text-emerald-500" />
                        <span>Foto Dokumentasi Terlampir</span>
                      </div>
                      <span className="font-mono font-black text-slate-800">{(activeInspection.photos || []).length} Foto</span>
                    </div>

                    {/* Per-category grade summary */}
                    <div className="grid grid-cols-4 gap-2">
                      {([
                        { label: 'Eksterior', grade: activeInspection.grade_eksterior },
                        { label: 'Interior', grade: activeInspection.grade_interior },
                        { label: 'Mekanikal', grade: activeInspection.grade_mekanikal },
                        { label: 'Rangka', grade: activeInspection.grade_rangka }
                      ]).map(({ label, grade }) => {
                        const textColor = !grade ? 'text-slate-300' : grade === 'A' ? 'text-emerald-600' : grade === 'B' ? 'text-blue-600' : grade === 'C' ? 'text-amber-500' : 'text-red-600';
                        return (
                          <div key={label} className="bg-white border rounded-lg p-2.5 text-center">
                            <p className="text-[9px] font-mono font-bold text-gray-400 uppercase">{label}</p>
                            <p className={`text-base font-extrabold font-mono mt-1 ${textColor}`}>{grade || '-'}</p>
                          </div>
                        );
                      })}
                    </div>

                    {/* Missing damage photos indicator */}
                    {(() => {
                      const missingPhotos = getMissingDamagePhotoLabels(activeInspection);
                      if (missingPhotos.length === 0) return null;
                      return (
                        <div className="bg-amber-50 border border-amber-200 rounded-xl p-3.5 flex items-center justify-between text-xs">
                          <div className="flex items-center space-x-2 text-amber-800">
                            <AlertCircle className="w-4 h-4 text-amber-600" />
                            <span className="font-semibold">{missingPhotos.length} item bermasalah belum ada foto kerusakan</span>
                          </div>
                          <button
                            type="button"
                            onClick={() => handleNavigateToSection('damage_photos')}
                            className="text-amber-800 font-bold hover:underline text-[10px] font-mono whitespace-nowrap ml-3"
                          >
                            Lengkapi →
                          </button>
                        </div>
                      );
                    })()}
                  </div>

                  <div className="flex justify-end mt-4">
                    <button
                      id="submit-session-final-btn"
                      type="button"
                      onClick={() => setShowConfirmModal(true)}
                      disabled={activeSubmitValidationErrors.length > 0}
                      className="bg-emerald-600 hover:bg-emerald-700 text-white font-bold text-sm px-8 py-4 rounded-xl cursor-pointer shadow-md tracking-wide disabled:cursor-not-allowed disabled:bg-slate-300 disabled:shadow-none"
                    >
                      Ajukan Laporan Akhir (Submit)
                    </button>
                  </div>
                </div>
              )}

            </div>

            {/* Pagination Back/Next controls */}
            <div className="mt-8 flex justify-between">
              <button
                id="pagination-prev"
                onClick={handlePrevStep}
                disabled={activePhaseSection === ORDERED_PHASE_SECTIONS[0]}
                className={`flex items-center space-x-1 text-slate-600 hover:text-slate-900 border rounded-xl py-3 px-5 transition-all text-sm font-semibold bg-white cursor-pointer ${
                  activePhaseSection === ORDERED_PHASE_SECTIONS[0] ? 'opacity-40 cursor-not-allowed' : 'active:scale-95'
                }`}
              >
                <ChevronLeft className="w-4.5 h-4.5" />
                <span>Sebelumnya</span>
              </button>

              <button
                id="pagination-next"
                onClick={handleNextStep}
                disabled={activePhaseSection === ORDERED_PHASE_SECTIONS[ORDERED_PHASE_SECTIONS.length - 1]}
                className={`flex items-center space-x-1 text-white bg-[#1A2B4A] hover:bg-slate-950 rounded-xl py-3 px-5 transition-all text-sm font-semibold cursor-pointer ${
                  activePhaseSection === ORDERED_PHASE_SECTIONS[ORDERED_PHASE_SECTIONS.length - 1] ? 'opacity-40 cursor-not-allowed' : 'active:scale-95'
                }`}
              >
                <span>Berikutnya</span>
                <ChevronRight className="w-4.5 h-4.5" />
              </button>
            </div>
          </div>
        )}
      </main>

      {/* Submission confirmation modal dialog */}
      {showConfirmModal && (
        <div className="fixed inset-0 z-50 bg-slate-950/65 flex items-center justify-center p-4">
          <div className="bg-white max-w-md w-full rounded-3xl p-6 border border-gray-100 shadow-2xl space-y-4">
            <h4 className="text-base font-bold text-slate-800">Kirimkan Sesi Sekarang?</h4>
            <p className="text-xs text-gray-400 font-sans leading-relaxed">
              Anda mengajukan hasil pemeriksaan kendaraan ini secara resmi. Setelah diajukan, status berubah ke 'Waiting Review' dan data masuk antrean sinkronisasi untuk dikirim ke supervisor saat layanan backend tersedia.
            </p>
            <div className="flex space-x-2.5 pt-2">
              <button
                id="confirm-submit-ok"
                onClick={handleSubmitFinalInspection}
                className="flex-grow bg-[#1A2B4A] hover:bg-slate-950 text-white font-bold text-xs py-3 rounded-xl transition-all shadow cursor-pointer uppercase"
              >
                Ya, Kirim Sekarang
              </button>
              <button
                onClick={() => setShowConfirmModal(false)}
                className="bg-gray-150 hover:bg-gray-200 text-gray-800 font-semibold text-xs py-3 px-5 rounded-xl cursor-pointer"
              >
                Batal
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Submission success screen overlay */}
      {showSuccessScreen && (
        <div className="fixed inset-0 z-50 bg-[#1A2B4A] flex flex-col items-center justify-center text-white p-4">
          <div className="w-[84px] h-[84px] bg-emerald-500 rounded-3xl flex items-center justify-center shadow-lg text-white mb-6">
            <Sparkles className="w-10 h-10 animate-bounce" />
          </div>
          <h3 className="text-2xl font-black tracking-tight mb-2 text-center">Inspeksi Selesai Diajukan!</h3>
          <p className="text-xs text-slate-350 max-w-sm text-center font-sans leading-normal mb-8">
            Laporan sesi teknis tersimpan aman di perangkat dan masuk antrean sinkronisasi. Setelah layanan backend tersedia, laporan akan dikirim untuk direview oleh Supervisor.
          </p>
          <div className="flex flex-col space-y-3.5 w-full max-w-[280px]">
            <button
              id="success-back-btn"
              onClick={() => {
                setShowSuccessScreen(false);
                setCurrentView('dashboard');
              }}
              className="bg-white hover:bg-slate-50 text-[#1A2B4A] font-bold text-xs py-3.5 rounded-xl cursor-pointer text-center tracking-wider block"
            >
              KEMBALI KE BERANDA
            </button>
          </div>
        </div>
      )}

      {/* Indonesian simple visual footer */}
      <footer className="bg-white border-t border-gray-150 py-5 mt-12 print:hidden">
        <div className="max-w-7xl mx-auto px-4 flex flex-col md:flex-row justify-between items-center text-[10px] text-gray-400 font-mono space-y-2 md:space-y-0">
          <p>© 2026 otosure ACV Inspeksi. Hak Cipta Dilindungi Undang-Undang.</p>
          <div className="flex space-x-4">
            <span>Server Container Cloud Run</span>
            <span>Local DB Storage</span>
          </div>
        </div>
      </footer>
    </div>
  );
}

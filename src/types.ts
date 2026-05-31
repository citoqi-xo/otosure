/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

export type UserRole = 'inspector' | 'supervisor' | 'admin';

export interface User {
  id: string;
  name: string;
  email: string;
  role: UserRole;
  location: string;
}

export type InspectionStatus = 'draft' | 'in_progress' | 'submitted' | 'reviewed';

export type Grade = 'A' | 'B' | 'C' | 'D' | 'E';

export type InspectionPhase = 1 | 2 | 3 | 4 | 5 | 6;

export type InspectionPhaseStatus = 'not_started' | 'in_progress' | 'completed';

export type InspectionPhaseSection =
  | 'vehicle_details'
  | 'initial_vehicle_photos'
  | 'initial_documents'
  | 'initial_completeness'
  | 'paint_thickness'
  | 'exterior'
  | 'mechanical'
  | 'chassis'
  | 'dokumen_non_legalitas'
  | 'interior'
  | 'interior_mekanikal'
  | 'kolong_interior'
  | 'test_drive'
  | 'chassis_underbody'
  | 'damage_photos'
  | 'grading'
  | 'review';

export type ExteriorZoneId = 'front' | 'right' | 'rear' | 'left';

export type ExteriorZoneStatus = 'not_started' | 'needs_detail' | 'completed';

export type ExteriorZoneMode = 'quick_scan' | 'detail';

export type ExteriorItemScanStatus = 'unchecked' | 'normal' | 'needs_detail' | 'completed';

export interface ExteriorZone {
  id: ExteriorZoneId;
  status: ExteriorZoneStatus;
  mode: ExteriorZoneMode;
  exterior_item_ids: string[];
  paint_component_ids: string[];
  opened_at?: string;
  updated_at?: string;
}

export interface ExteriorWorkflow {
  zones: Record<ExteriorZoneId, ExteriorZone>;
  shared_exterior_item_ids: string[];
  shared_paint_component_ids: string[];
  pending_detail_item_ids: string[];
}

export interface PaintThicknessSubPart {
  nama: string; // e.g. "Kiri", "Tengah", "Kanan"
  nilai: number; // in microns
}

export interface PaintComponent {
  id: string;
  nama_komponen: string;
  sub_parts: PaintThicknessSubPart[];
  rata2_nilai: number;
  kondisi: 'Normal' | 'TidakNormal';
  tidak_dinilai?: boolean;
  zone_id?: ExteriorZoneId;
  is_shared_zone_item?: boolean;
  scan_status?: ExteriorItemScanStatus;
  photo_ids?: string[];
}

export interface PaintThicknessData {
  rata_rata_keseluruhan: number;
  components: PaintComponent[];
}

export interface ExteriorItem {
  id: string;
  komponen: string;
  kondisi: string; // Kode: Normal, A, AU, B, C, G, P, S, SC, U, X, Y
  level_kerusakan: number | null; // 0, 1, 2, 3, 4
  catatan?: string;
  tidak_dinilai?: boolean;
  zone_id?: ExteriorZoneId;
  is_shared_zone_item?: boolean;
  scan_status?: ExteriorItemScanStatus;
  photo_ids?: string[];
}

export interface InteriorItem {
  id: string;
  komponen: string;
  kondisi: string; // Kode: Normal, a, d, k, s, t, x, y
  level_kerusakan: number | null; // 0, 1, 2, 3, 4
  catatan?: string;
  tidak_dinilai?: boolean;
}

export interface MechanicalItem {
  id: string;
  komponen: string;
  kondisi: string; // Normal, Tidak Ada, Rusak, Bocor/Lainnya, Bunyi Abnormal, Tidak Normal
  tidak_dinilai?: boolean;
}

export interface ChassisItem {
  id: string;
  komponen: string;
  kondisi: string; // Normal, or custom text
  tidak_dinilai?: boolean;
}

export interface TestDriveItem {
  id: string;
  komponen: string;
  status_periksa: string; // Normal, Tidak Normal, Bocor, dll
  tidak_dinilai?: boolean;
}

export interface KolongItem {
  id: string;
  komponen: string;
  kondisi: string; // Normal, Bocor/Basah, Lembab
  catatan?: string;
  tidak_dinilai?: boolean;
}

export interface InspectionPhoto {
  id: string;
  category: 'vehicle_exterior' | 'vehicle_document' | 'unit_completeness' | 'damage_detail';
  sub_label: string; // e.g. "Kiri Depan", "STNK", "Odometer", "Kap Mesin > Goresan"
  file_url: string;
  file_name: string;
  thumbnail_url?: string;
  source?: 'camera' | 'gallery';
  captured_at?: string;
  file_size_bytes?: number;
  thumbnail_size_bytes?: number;
  zone_id?: ExteriorZoneId;
  inspection_item_id?: string;
  komponen_ref?: string;
  kondisi_ref?: string;
  uploaded_at: string;
}

export interface Inspection {
  id: string;
  inspector_id: string;
  inspector_name: string;
  status: InspectionStatus;
  current_phase?: InspectionPhase;
  active_phase_section?: InspectionPhaseSection;
  phase_progress?: Partial<Record<InspectionPhase, InspectionPhaseStatus>>;
  
  // Header Info
  tanggal_inspeksi: string;
  lokasi_inspeksi: string;
  
  // Vehicle Detail
  no_polisi: string;
  merek: string;
  seri: string;
  cc: string;
  tipe: string;
  transmisi: 'AT' | 'MT' | 'CVT' | '';
  tahun: number;
  km: number;
  warna: string;
  model: string;
  bahan_bakar: 'BENSIN' | 'SOLAR' | 'LISTRIK' | 'HYBRID' | '';
  nomor_rangka: string;
  masa_berlaku_pajak: string;
  bebas_banjir: boolean;
  bebas_tabrak: boolean;
  obd_result_url: string;
  catatan_inspector?: string;
  
  // Sections
  exterior_workflow?: ExteriorWorkflow;
  paintThickness?: PaintThicknessData;
  exterior?: ExteriorItem[];
  interior?: {
    items: InteriorItem[];
    catatan_general: string;
  };
  mechanical?: {
    items: MechanicalItem[];
    catatan_general: string;
  };
  chassis?: {
    items: ChassisItem[];
    catatan_general: string;
  };
  testDrive?: {
    items: TestDriveItem[];
    catatan_general: string;
  };
  kolong_interior?: {
    items: KolongItem[];
    catatan_general: string;
  };
  dokumen_non_legalitas?: {
    items: MechanicalItem[];
    catatan_general: string;
  };
  interior_mekanikal?: {
    items: MechanicalItem[];
    catatan_general: string;
  };
  photos?: InspectionPhoto[];
  
  // Grading & Recommended Price
  grade_eksterior?: Grade;
  grade_interior?: Grade;
  grade_mekanikal?: Grade;
  grade_rangka?: Grade;
  total_grade?: Grade;
  grade_override_reason?: string;
  grade_overridden?: boolean;
  
  harga_min?: number;
  harga_max?: number;
  
  created_at: string;
  updated_at: string;
  submitted_at?: string;
}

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
}

export interface InteriorItem {
  id: string;
  komponen: string;
  kondisi: string; // Kode: Normal, a, d, k, s, t, x, y
  level_kerusakan: number | null; // 0, 1, 2, 3, 4
  catatan?: string;
}

export interface MechanicalItem {
  id: string;
  komponen: string;
  kondisi: string; // Normal, Tidak Ada, Rusak, Bocor/Lainnya, Bunyi Abnormal, Tidak Normal
}

export interface ChassisItem {
  id: string;
  komponen: string;
  kondisi: string; // Normal, or custom text
}

export interface TestDriveItem {
  id: string;
  komponen: string;
  status_periksa: string; // Normal, Tidak Normal, Bocor, dll
}

export interface InspectionPhoto {
  id: string;
  category: 'vehicle_exterior' | 'vehicle_document' | 'unit_completeness' | 'damage_detail';
  sub_label: string; // e.g. "Kiri Depan", "STNK", "Odometer", "Kap Mesin > Goresan"
  file_url: string;
  file_name: string;
  komponen_ref?: string;
  kondisi_ref?: string;
  uploaded_at: string;
}

export interface Inspection {
  id: string;
  inspector_id: string;
  inspector_name: string;
  status: InspectionStatus;
  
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

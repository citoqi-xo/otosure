/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { Inspection } from '../types';

export const MOCK_USERS_STATIC = [
  { id: "usr_1", name: "Andi Wijaya", email: "andi@inspeksi.id", role: "inspector" as const, location: "Jakarta Pusat" },
  { id: "usr_2", name: "Budi Santoso", email: "budi@inspeksi.id", role: "inspector" as const, location: "Surabaya Selatan" },
  { id: "usr_3", name: "Hendra Lesmana", email: "calybsr@gmail.com", role: "supervisor" as const, location: "Head Office Jakarta" }
];

export const MOCK_INSPECTIONS: Inspection[] = [
  {
    id: "ins_1",
    inspector_id: "usr_1",
    inspector_name: "Andi Wijaya",
    status: "submitted",
    tanggal_inspeksi: "2026-05-28",
    lokasi_inspeksi: "Jakarta Pusat",
    no_polisi: "B 1234 ABC",
    merek: "Toyota",
    seri: "Avanza Veloz 1.5 Q",
    cc: "1500",
    tipe: "Q CVT",
    transmisi: "CVT",
    tahun: 2022,
    km: 35200,
    warna: "Hitam Metalik",
    model: "MPV",
    bahan_bakar: "BENSIN",
    nomor_rangka: "MHF11BA33MXXXXXXX",
    masa_berlaku_pajak: "2027-02-15",
    bebas_banjir: true,
    bebas_tabrak: true,
    obd_result_url: "https://obd-scan.io/report/avanza-veloz-b1234abc",
    catatan_inspector: "Mesin halus, kaki-kaki prima. Hanya lecet halus karena pemakaian harian di Jakarta. Ketebalan cat masih relatif orisinal pabrik.",
    created_at: "2026-05-28T09:15:00Z",
    updated_at: "2026-05-28T11:30:00Z",
    submitted_at: "2026-05-28T11:30:00Z",
    
    // Grades
    grade_eksterior: "B",
    grade_interior: "A",
    grade_mekanikal: "A",
    grade_rangka: "A",
    total_grade: "B",
    harga_min: 195000000,
    harga_max: 215000000,
    
    paintThickness: {
      rata_rata_keseluruhan: 112.5,
      components: [
        { id: "p1", nama_komponen: "Kap Mesin", sub_parts: [{ nama: "Kiri", nilai: 115 }, { nama: "Tengah", nilai: 110 }, { nama: "Kanan", nilai: 112 }], rata2_nilai: 112.3, kondisi: "Normal" },
        { id: "p2", nama_komponen: "Atap", sub_parts: [{ nama: "Kanan Depan", nilai: 105 }, { nama: "Kanan Belakang", nilai: 108 }, { nama: "Kiri Depan", nilai: 106 }, { nama: "Kiri Belakang", nilai: 107 }], rata2_nilai: 106.5, kondisi: "Normal" },
        { id: "p3", nama_komponen: "Pintu Bagasi / Pintu Belakang", sub_parts: [{ nama: "Kiri", nilai: 118 }, { nama: "Tengah", nilai: 120 }, { nama: "Kanan", nilai: 117 }], rata2_nilai: 118.3, kondisi: "Normal" }
      ]
    },
    
    exterior: [
      { id: "e1", komponen: "Kap Mesin", kondisi: "Normal", level_kerusakan: null },
      { id: "e2", komponen: "Kaca Depan", kondisi: "Normal", level_kerusakan: null },
      { id: "e3", komponen: "Bemper Depan/Grille", kondisi: "A", level_kerusakan: 1 },
      { id: "e4", komponen: "Pintu Kiri Depan", kondisi: "Normal", level_kerusakan: null },
      { id: "e5", komponen: "Pintu Kanan Depan", kondisi: "AU", level_kerusakan: 2 }
    ],
    
    interior: {
      catatan_general: "Kondisi interior sangat bersih, jok kulit terawat tanpa sobek. Tombol switch AC berfungsi dengan mulus.",
      items: [
        { id: "i1", komponen: "Audio System", kondisi: "Normal", level_kerusakan: null },
        { id: "i2", komponen: "Dashboard", kondisi: "Normal", level_kerusakan: null },
        { id: "i3", komponen: "Karpet", kondisi: "y", level_kerusakan: 1, catatan: "Sedikit kotor pasir di baris kedua" }
      ]
    },
    
    mechanical: {
      catatan_general: "Mesin kering, tidak ada suara abnormal, oli baru ganti pekan lalu.",
      items: [
        { id: "m1", komponen: "Accu", kondisi: "Normal" },
        { id: "m2", komponen: "Oli Mesin", kondisi: "Normal" },
        { id: "m3", komponen: "Filter Udara", kondisi: "Normal" }
      ]
    },
    
    chassis: {
      catatan_general: "Aman dari hantaman keras, sealer di bagian fender depan orisinal pabrik.",
      items: [
        { id: "c1", komponen: "Rangka Depan", kondisi: "Normal" },
        { id: "c2", komponen: "Pilar Depan Kanan", kondisi: "Normal" }
      ]
    },
    
    testDrive: {
      catatan_general: "Akselerasi CVT responsif, perpindahan gigi halus, setir center.",
      items: [
        { id: "t1", komponen: "Fungsi Rem", status_periksa: "Normal" },
        { id: "t2", komponen: "Setir Mobil", status_periksa: "Normal" }
      ]
    },
    
    photos: [
      { id: "ph1", category: "vehicle_exterior", sub_label: "Kanan Depan", file_url: "https://images.unsplash.com/photo-1549399542-7e3f8b79c341?w=500&auto=format&fit=crop", file_name: "ext_kanan_depan.jpg", uploaded_at: "2026-05-28T10:00:00Z" },
      { id: "ph2", category: "vehicle_exterior", sub_label: "Kiri Depan", file_url: "https://images.unsplash.com/photo-1503376780353-7e6692767b70?w=500&auto=format&fit=crop", file_name: "ext_kiri_depan.jpg", uploaded_at: "2026-05-28T10:02:00Z" },
      { id: "ph3", category: "vehicle_exterior", sub_label: "Kiri Belakang", file_url: "https://images.unsplash.com/photo-1552519507-da3b142c6e3d?w=500&auto=format&fit=crop", file_name: "ext_kiri_belakang.jpg", uploaded_at: "2026-05-28T10:04:00Z" },
      { id: "ph4", category: "vehicle_exterior", sub_label: "Kanan Belakang", file_url: "https://images.unsplash.com/photo-1511919884226-fd3cad34687c?w=500&auto=format&fit=crop", file_name: "ext_kanan_belakang.jpg", uploaded_at: "2026-05-28T10:05:00Z" },
      { id: "ph5", category: "vehicle_exterior", sub_label: "Interior", file_url: "https://images.unsplash.com/photo-1568605117036-5fe5e7bab0b7?w=500&auto=format&fit=crop", file_name: "ext_interior.jpg", uploaded_at: "2026-05-28T10:10:00Z" },
      { id: "ph6", category: "vehicle_exterior", sub_label: "Mesin", file_url: "https://images.unsplash.com/photo-1486006920555-c77dce18193b?w=500&auto=format&fit=crop", file_name: "ext_mesin.jpg", uploaded_at: "2026-05-28T10:11:00Z" },
      { id: "ph7", category: "vehicle_document", sub_label: "STNK", file_url: "https://images.unsplash.com/photo-1554415707-6e8cfc93fe23?w=500&auto=format&fit=crop", file_name: "doc_stnk.jpg", uploaded_at: "2026-05-28T10:15:00Z" }
    ]
  },
  {
    id: "ins_2",
    inspector_id: "usr_1",
    inspector_name: "Andi Wijaya",
    status: "reviewed",
    tanggal_inspeksi: "2026-05-27",
    lokasi_inspeksi: "Jakarta Pusat",
    no_polisi: "D 9999 XYZ",
    merek: "Honda",
    seri: "HR-V 1.5 SE CVT",
    cc: "1500",
    tipe: "SE Special Edition",
    transmisi: "CVT",
    tahun: 2023,
    km: 12000,
    warna: "Putih Mutiara",
    model: "SUV",
    bahan_bakar: "BENSIN",
    nomor_rangka: "MHF11BA44NXXXXXXX",
    masa_berlaku_pajak: "2027-04-18",
    bebas_banjir: true,
    bebas_tabrak: true,
    obd_result_url: "https://obd-scan.io/report/hrv-d9999xyz",
    catatan_inspector: "Kondisi sangat mulus layaknya mobil baru. Cat orisinal, interior tanpa cacat, seluruh fungsi kelistrikan 100% normal. Lulus uji emisi.",
    created_at: "2026-05-27T08:00:00Z",
    updated_at: "2026-05-27T10:00:00Z",
    submitted_at: "2026-05-27T10:00:00Z",
    
    // Grades
    grade_eksterior: "A",
    grade_interior: "A",
    grade_mekanikal: "A",
    grade_rangka: "A",
    total_grade: "A",
    harga_min: 345000000,
    harga_max: 360000000,
    
    paintThickness: {
      rata_rata_keseluruhan: 108.2,
      components: [
        { id: "p1", nama_komponen: "Kap Mesin", sub_parts: [{ nama: "Kiri", nilai: 109 }, { nama: "Tengah", nilai: 108 }, { nama: "Kanan", nilai: 108 }], rata2_nilai: 108.3, kondisi: "Normal" }
      ]
    },
    
    exterior: [
      { id: "e1", komponen: "Atap", kondisi: "Normal", level_kerusakan: null }
    ],
    
    interior: {
      catatan_general: "Semua orisinal, jok kulit mulus.",
      items: []
    },
    
    mechanical: {
      catatan_general: "Semua komponen normal.",
      items: []
    },
    
    chassis: {
      catatan_general: "Semua komponen normal.",
      items: []
    },
    
    testDrive: {
      catatan_general: "Semua komponen normal.",
      items: []
    },
    
    photos: [
      { id: "ph10", category: "vehicle_exterior", sub_label: "Kiri Depan", file_url: "https://images.unsplash.com/photo-1533473359331-0135ef1b58bf?w=500&auto=format&fit=crop", file_name: "hrv_ext_kiri_depan.jpg", uploaded_at: "2026-05-27T08:15:00Z" },
      { id: "ph11", category: "vehicle_exterior", sub_label: "Kanan Depan", file_url: "https://images.unsplash.com/photo-1541899481282-d53bffe3c35d?w=500&auto=format&fit=crop", file_name: "hrv_ext_kanan_depan.jpg", uploaded_at: "2026-05-27T08:16:00Z" },
      { id: "ph12", category: "vehicle_exterior", sub_label: "Kanan Belakang", file_url: "https://images.unsplash.com/photo-1494976388531-d1058494cdd8?w=500&auto=format&fit=crop", file_name: "hrv_ext_kanan_belg.jpg", uploaded_at: "2026-05-27T08:17:00Z" },
      { id: "ph13", category: "vehicle_exterior", sub_label: "Kiri Belakang", file_url: "https://images.unsplash.com/photo-1502877338535-766e1452684a?w=500&auto=format&fit=crop", file_name: "hrv_ext_kiri_belg.jpg", uploaded_at: "2026-05-27T08:18:00Z" },
      { id: "ph14", category: "vehicle_exterior", sub_label: "Interior", file_url: "https://images.unsplash.com/photo-1563720223185-11003d516935?w=500&auto=format&fit=crop", file_name: "hrv_ext_interior.jpg", uploaded_at: "2026-05-27T08:20:00Z" },
      { id: "ph15", category: "vehicle_exterior", sub_label: "Mesin", file_url: "https://images.unsplash.com/photo-1508974239320-0a029497e820?w=500&auto=format&fit=crop", file_name: "hrv_ext_mesin.jpg", uploaded_at: "2026-05-27T08:21:00Z" },
      { id: "ph16", category: "vehicle_document", sub_label: "STNK", file_url: "https://images.unsplash.com/photo-1554415707-6e8cfc93fe23?w=500&auto=format&fit=crop", file_name: "hrv_stnk.jpg", uploaded_at: "2026-05-27T08:25:00Z" }
    ]
  },
  {
    id: "ins_3",
    inspector_id: "usr_2",
    inspector_name: "Budi Santoso",
    status: "in_progress",
    tanggal_inspeksi: "2026-05-29",
    lokasi_inspeksi: "Surabaya Selatan",
    no_polisi: "L 4321 QWE",
    merek: "Mitsubishi",
    seri: "Pajero Sport 2.4 Dakar",
    cc: "2400",
    tipe: "Dakar 4x2 Ultimate",
    transmisi: "AT",
    tahun: 2021,
    km: 68100,
    warna: "Abu-abu Baja",
    model: "SUV",
    bahan_bakar: "SOLAR",
    nomor_rangka: "MKH99AA22LXXXXXXX",
    masa_berlaku_pajak: "2026-11-20",
    bebas_banjir: true,
    bebas_tabrak: false,
    obd_result_url: "",
    catatan_inspector: "Terindikasi bekas tabrak minor di bagian fender kanan depan (baut rangka baret/bekas diputar dan pilar depan kanan tebal cat 260 mikron, terindikasi siram dempul). Perlu pemeriksaan pilar lebih detail.",
    created_at: "2026-05-29T11:00:00Z",
    updated_at: "2026-05-29T12:45:00Z",
    
    // Grades
    grade_eksterior: "C",
    grade_interior: "B",
    grade_mekanikal: "B",
    grade_rangka: "D",
    total_grade: "C",
    harga_min: 410000000,
    harga_max: 435000000,
    
    paintThickness: {
      rata_rata_keseluruhan: 122.1,
      components: [
        { id: "p1", nama_komponen: "Fender Kanan Depan", sub_parts: [{ nama: "Kiri", nilai: 112 }, { nama: "Tengah", nilai: 255 }, { nama: "Kanan", nilai: 260 }], rata2_nilai: 209.0, kondisi: "TidakNormal" }
      ]
    },
    
    exterior: [
      { id: "e1", komponen: "Fender Kanan Depan", kondisi: "SC", level_kerusakan: 3 }
    ],
    
    interior: {
      catatan_general: "Bau rokok ringan pada busa langit-langit.",
      items: [
        { id: "i1", komponen: "Langit-Langit", kondisi: "t", level_kerusakan: 1 }
      ]
    },
    
    mechanical: {
      catatan_general: "Ada baret di belt alternator, oli transmisi perlu dikuras.",
      items: []
    },
    chassis: {
      catatan_general: "",
      items: []
    },
    testDrive: {
      catatan_general: "",
      items: []
    },
    photos: []
  },
  {
    id: "ins_4",
    inspector_id: "usr_1",
    inspector_name: "Andi Wijaya",
    status: "draft",
    tanggal_inspeksi: "2026-05-29",
    lokasi_inspeksi: "Jakarta Pusat",
    no_polisi: "B 8888 SSS",
    merek: "Hyundai",
    seri: "Ioniq 5 Signature Long Range",
    cc: "EV",
    tipe: "Signature Long Range",
    transmisi: "AT",
    tahun: 2024,
    km: 4500,
    warna: "Matte Gold",
    model: "Sedan",
    bahan_bakar: "LISTRIK",
    nomor_rangka: "KMHC11EV8RXXXXXXX",
    masa_berlaku_pajak: "2027-01-10",
    bebas_banjir: true,
    bebas_tabrak: true,
    obd_result_url: "",
    catatan_inspector: "Unit demo mulus, kelistrikan EV baterai sehat (State of Health 100% via OBD scanner). Baru diisi draft data dasar kendaraan.",
    created_at: "2026-05-29T14:30:00Z",
    updated_at: "2026-05-29T14:40:00Z",
    photos: []
  }
];

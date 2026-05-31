/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

export const PAINT_COMPONENTS_STATIC = [
  { nama: "Kap Mesin", subParts: ["Kiri", "Tengah", "Kanan"], isTopView: true },
  { nama: "Pintu Bagasi / Pintu Belakang", subParts: ["Kiri", "Tengah", "Kanan"], isTopView: true },
  { nama: "Atap", subParts: ["Kanan Depan", "Kanan Belakang", "Kiri Depan", "Kiri Belakang"], isTopView: true },
  { nama: "Fender Kiri Depan", subParts: ["Kiri", "Tengah", "Kanan"] },
  { nama: "Pintu Kiri Depan", subParts: ["Kiri", "Tengah", "Kanan"] },
  { nama: "Pintu Kiri Belakang", subParts: ["Kiri", "Tengah", "Kanan"] },
  { nama: "Fender Kiri Belakang", subParts: ["Kiri", "Tengah", "Kanan"] },
  { nama: "Fender Kanan Depan", subParts: ["Kiri", "Tengah", "Kanan"] },
  { nama: "Pintu Kanan Depan", subParts: ["Kiri", "Tengah", "Kanan"] },
  { nama: "Pintu Kanan Belakang", subParts: ["Kiri", "Tengah", "Kanan"] },
  { nama: "Fender Kanan Belakang", subParts: ["Kiri", "Tengah", "Kanan"] }
];

export const EXTERIOR_COMPONENTS_STATIC = [
  "Antena", "Atap", "Ban Kanan Belakang", "Ban Kanan Depan", "Ban Kiri Belakang", "Ban Kiri Depan", 
  "Baut Rangka", "Bemper Belakang/Lampu/Panel", "Bemper Depan/Grille", "Dek Bagasi", 
  "Fender Kanan Belakang", "Fender Kanan Depan", "Fender Kiri Belakang", "Fender Kiri Depan", 
  "Guard Frame Kanan", "Guard Frame Kiri", "Kaca Belakang", "Kaca Depan", "Kaca Samping Kanan", 
  "Kaca Samping Kiri", "Kap Mesin", "Keseluruhan Eksterior", "Knalpot dan Bagasi Ban Cadangan", 
  "Panel Depan", "Panel Kabin Belakang", "Panel Kanan Belakang", "Panel Kanan Tengah", 
  "Panel Kiri Belakang", "Panel Kiri Tengah", "Pijakan Kaki Kanan/Spoiler Samping", 
  "Pijakan Kaki Kiri/Spoiler Samping", "Pintu Bagasi/Pintu Belakang", "Pintu Belakang", 
  "Pintu Kanan Belakang", "Pintu Kanan Depan", "Pintu Kiri Belakang", "Pintu Kiri Depan", 
  "Pintu Samping Kanan", "Pintu Samping Kiri", "Roda Kanan Belakang/Cover", "Roda Kanan Depan/Cover", 
  "Roda Kiri Belakang/Cover", "Roda Kiri Depan/Cover", "Spion Kanan", "Spion Kiri", 
  "Spion Tambahan", "Spoiler Atap"
];

export const INTERIOR_COMPONENTS_STATIC = [
  "Audio System", "Dashboard", "Glove Box", "Head Rest Kursi Belakang", "Head Rest Kursi Kanan Depan", 
  "Head Rest Kursi Kiri Depan", "Karpet", "Karpet Lembaran Kanan Depan", "Karpet Lembaran Kiri Depan", 
  "Karpet Lembaran Lainnya", "Keseluruhan Interior", "Kisi-kisi & Switch AC", "Knop", 
  "Knop Kursi Kanan Depan", "Knop Kursi Kiri Depan", "Konsol", "Kursi Belakang", "Kursi Kanan Depan", 
  "Kursi Kiri Depan", "Langit-Langit", "Panel Instrumen", "Ruang Bagasi", "Rumah Lampu", "Saklar", 
  "Seatbelt Kursi Kanan Depan", "Seatbelt Kursi Kiri Depan", "Seatbelt Lainnya", "Setir", "Spion Dalam", 
  "Sunvisor", "Trim Kanan Belakang", "Trim Kanan Depan", "Trim Kiri Belakang", "Trim Kiri Depan", 
  "Trim Lainnya"
];

export const MECHANICAL_COMPONENTS_STATIC = [
  "Accu", "Belt Alternator", "Belt Kompresor", "Belt Powersteering",
  "Busi", "Disc Brake", "Engine Core", "EPS (Electronic Power Steering)",
  "Extra Fan", "Filter Udara", "Fungsi Meteran & Lampu Peringatan", "Getaran & Suara Mesin", "Kabel Busi",
  "Kampas Rem", "Kompresor AC", "Kondensor AC", "Kotak Filter Udara", "Oli Mesin",
  "Paking dan Saluran Buang", "Pompa & Selang Air Wiper (Washer)", "Pompa Air Radiator",
  "Pompa Power Steering", "Power Steering Rack", "Radiator dan Selang Pendingin",
  "Selang AC", "Selang Pipa Rem", "Selang Udara", "Service AC",
  "Shift Shock", "Sistem Alarm", "Sliding Door Motor", "Stik Oli",
  "Stik Oli Transmisi (x2)", "Suspensi Belakang Kanan", "Suspensi Belakang Kiri",
  "Turbo Charger", "Warna & Endapan Oli"
];

export const DOKUMEN_NON_LEGALITAS_STATIC = [
  "Buku Manual & Buku Service",
  "Kunci Cadangan",
  "Riwayat Service"
];

export const INTERIOR_MEKANIKAL_STATIC = [
  "Central Lock System",
  "Elektrikal Jok",
  "Power Window",
  "Shift Lock",
  "Spion Retractable",
  "Sunroof"
];

export const CHASSIS_COMPONENTS_STATIC = [
  "Box Ban Cadangan", "Kanan Depan Bagian Dalam (Belakang)", "Kiri Depan Bagian Dalam (Belakang)",
  "Panel Kanan Depan Bagian Dalam (Depan)", "Panel Kiri Depan Bagian Dalam (Depan)", "Pilar Depan Kanan",
  "Pilar Depan Kiri", "Pilar Tengah Kanan", "Pilar Tengah Kiri", "Rangka Bawah dan Samping",
  "Rangka Belakang", "Rangka Belakang & Bagasi", "Rangka Depan", "Rangka Depan Bawah dan Rangka Depan",
  "Rangka Tengah Bawah", "Rumah Ban Sebelah Kanan", "Rumah Ban Sebelah Kiri",
  "Suspensi Depan Kanan", "Suspensi Depan Kiri"
];

export const CHASSIS_FRONT_COMPONENTS = [
  "Kanan Depan Bagian Dalam (Belakang)",
  "Kiri Depan Bagian Dalam (Belakang)",
  "Panel Kanan Depan Bagian Dalam (Depan)",
  "Panel Kiri Depan Bagian Dalam (Depan)",
  "Pilar Depan Kanan",
  "Pilar Depan Kiri",
  "Rangka Depan",
  "Rangka Depan Bawah dan Rangka Depan",
  "Suspensi Depan Kanan",
  "Suspensi Depan Kiri"
];

export const CHASSIS_UNDERBODY_COMPONENTS = [
  "Pilar Tengah Kanan",
  "Pilar Tengah Kiri",
  "Rangka Bawah dan Samping",
  "Rangka Belakang",
  "Rangka Belakang & Bagasi",
  "Rangka Tengah Bawah",
  "Rumah Ban Sebelah Kanan",
  "Rumah Ban Sebelah Kiri",
  "Box Ban Cadangan"
];

// Chassis components grouped by exterior zone (for zone-based walkthrough)
export const CHASSIS_ZONE_FRONT_COMPONENTS = [
  "Kanan Depan Bagian Dalam (Belakang)",
  "Kiri Depan Bagian Dalam (Belakang)",
  "Panel Kanan Depan Bagian Dalam (Depan)",
  "Panel Kiri Depan Bagian Dalam (Depan)",
  "Rangka Depan",
  "Rangka Depan Bawah dan Rangka Depan",
  "Suspensi Depan Kanan",
  "Suspensi Depan Kiri"
];

export const CHASSIS_ZONE_LEFT_COMPONENTS = [
  "Pilar Depan Kiri",
  "Pilar Tengah Kiri",
  "Rumah Ban Sebelah Kiri"
];

export const CHASSIS_ZONE_REAR_COMPONENTS = [
  "Box Ban Cadangan",
  "Rangka Bawah dan Samping",
  "Rangka Belakang",
  "Rangka Belakang & Bagasi",
  "Rangka Tengah Bawah"
];

export const CHASSIS_ZONE_RIGHT_COMPONENTS = [
  "Pilar Depan Kanan",
  "Pilar Tengah Kanan",
  "Rumah Ban Sebelah Kanan"
];

export const TEST_DRIVE_COMPONENTS_STATIC = [
  "Brake Booster", "Drive Shaft Boot (Kanan/Kiri)", "Fungsi Automatic (AT)", "Fungsi Rem", 
  "Gardan", "Joint Shaft", "Kopling", "Lower Arm", "Master & Wheel Silinder", "Propeller Shaft", 
  "Setir Mobil", "Stabilizer Joint (Depan/Belakang)", "Suara Kaki-Kaki", "Suara Setir Mobil", 
  "Tie Rod (Kanan/Kiri)", "Transfer (4x4)"
];

export const KOLONG_INTERIOR_ROWS = [
  { label: 'Dashboard', kanan: 'Dashboard Kanan', kiri: 'Dashboard Kiri' },
  { label: 'Kursi Depan', kanan: 'Kursi Depan Kanan', kiri: 'Kursi Depan Kiri' },
  { label: 'Kursi Tengah', kanan: 'Kursi Tengah Kanan', kiri: 'Kursi Tengah Kiri' },
  { label: 'Kursi Belakang', kanan: 'Kursi Belakang Kanan', kiri: 'Kursi Belakang Kiri' },
];

export const KODE_KONDISI_KOLONG = [
  { kode: 'Normal',      keterangan: 'Tidak ada masalah' },
  { kode: 'Bocor/Basah', keterangan: 'Ada tanda kebocoran air' },
  { kode: 'Lembab',      keterangan: 'Ada kelembaban / kondensasi' },
  { kode: 'S',           keterangan: 'Karat Ringan' },
  { kode: 'SC',          keterangan: 'Karat Ringan / Karat Berat' },
  { kode: 'U',           keterangan: 'Penyok / Bengkok' },
  { kode: 'X',           keterangan: 'Tidak Bergerak' },
  { kode: 'Y',           keterangan: 'Retak / Gap / Cap Retak / Rusak' },
];

// Condition Lookups
export const KODE_KONDISI_EKSTERIOR = [
  { kode: "Normal", keterangan: "Kondisi baik" },
  { kode: "A", keterangan: "Goresan / Cat Terkelupas / Retak / Terpotong" },
  { kode: "AU", keterangan: "Goresan / Penyok" },
  { kode: "B", keterangan: "Modifikasi" },
  { kode: "C", keterangan: "Retak / Goresan / Karat Berat" },
  { kode: "G", keterangan: "Goresan / Lemparan Batu" },
  { kode: "P", keterangan: "Warna Pudar / Kilau Memudar" },
  { kode: "S", keterangan: "Karat Ringan" },
  { kode: "SC", keterangan: "Karat Ringan / Karat Berat" },
  { kode: "U", keterangan: "Penyok / Bengkok" },
  { kode: "X", keterangan: "Tidak Bergerak" },
  { kode: "Y", keterangan: "Retak / Gap / Cap Retak / Rusak" }
];

export const KODE_KONDISI_INTERIOR = [
  { kode: "Normal", keterangan: "Kondisi baik" },
  { kode: "a", keterangan: "Kotor / Beset / Goresan / Usang / Lecet / Terpotong / Sobek / Terburai" },
  { kode: "d", keterangan: "Bekas Perbaikan / Bekas Selotip / Berkerut / Modifikasi / Terbakar Matahari / Terkelupas / Kendur / Usang" },
  { kode: "k", keterangan: "Bulu Hewan" },
  { kode: "s", keterangan: "Bau" },
  { kode: "t", keterangan: "Bekas Rokok" },
  { kode: "x", keterangan: "Hilang / Hilang Sebagian" },
  { kode: "y", keterangan: "Kotor" }
];

export const KODE_KONDISI_MEKANIKAL = [
  "Normal", "Tidak Ada", "Rusak", "Bocor/Lainnya", "Bunyi Abnormal", "Tidak Normal"
];

export const MEREK_MOBIL_PRESETS = [
  "Toyota", "Honda", "Daihatsu", "Mitsubishi", "Suzuki", "Nissan", "Hyundai", "Wuling", "BMW", "Mercedes-Benz", "Mazda", "Kia"
];

export const MODEL_MOBIL_PRESETS = [
  "Sedan", "SUV", "MPV", "Minibus", "Pick Up", "Truck", "Hatchback", "Coupe"
];

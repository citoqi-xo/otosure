# Design Requirements Document
## Aplikasi Inspeksi Kendaraan — Mobile Web App / PWA
**Version**: 3.1  
**Tanggal**: Mei 2026  
**Referensi Dokumen**: Laporan Inspeksi ACV Astra (18 halaman)

---

## 1. RINGKASAN PROYEK

Aplikasi inspeksi kendaraan berbasis Progressive Web App (PWA) yang digunakan oleh banyak inspector (user) untuk melakukan inspeksi kondisi fisik dan mekanikal kendaraan bekas. Setiap user dapat mengelola dan mengisi laporan inspeksi untuk beberapa kendaraan.

Alur inspeksi dirancang mengikuti **pergerakan fisik inspector** secara efisien: foto dokumentasi di awal, lalu keliling luar via navigasi tap-on-car, dilanjutkan kap mesin, interior, dan test drive. Di tahap keliling luar, inspector bisa memilih **mode scan cepat** (flag + foto, lanjut jalan) atau **mode detail** (isi kode kondisi & pengukuran langsung). Detail yang di-skip saat keliling bisa dilengkapi kapan saja, termasuk saat duduk di dalam mobil. Setiap temuan kerusakan wajib disertai foto langsung dari kamera device.

### 1.1 Tujuan Utama
- Digitalisasi proses inspeksi kendaraan yang sebelumnya mungkin berbasis kertas/form manual
- Multi-user: setiap inspector dapat login dan mengelola sesi inspeksi mereka sendiri
- Mobile-first: inspector menggunakan smartphone di lapangan
- Offline-capable: pengisian form tetap bisa dilakukan tanpa koneksi internet stabil
- Offline local storage menggunakan IndexedDB agar draft dan foto tetap tersedia setelah reload atau browser dibuka kembali
- Laporan terstandarisasi dan dapat diekspor

---

## 2. USER ROLES & AUTENTIKASI

### 2.1 Roles
| Role | Deskripsi |
|------|-----------|
| **Inspector** | User lapangan yang melakukan inspeksi. Bisa membuat, mengisi, dan submit laporan. |
| **Supervisor / Admin** | Dapat melihat semua laporan dari seluruh inspector, mengelola user, dan melihat statistik. |
| **Super Admin** | Mengelola sistem secara keseluruhan (opsional untuk fase 1). |

### 2.2 Fitur Autentikasi
- Login dengan username/email + password
- Session management dengan JWT atau token berbasis cookie
- Auto-refresh token (untuk penggunaan di lapangan yang lama)
- Logout manual
- (Opsional) Login dengan SSO / Google OAuth

---

## 3. ALUR INSPEKSI

Inspeksi dibagi menjadi **6 fase** yang mengikuti **posisi fisik inspector** secara berurutan. Setiap fase dapat disimpan sebagai draft kapan saja.

```
Fase 1 — PERSIAPAN          Di mana saja · sebelum keliling
         Detail kendaraan
         Foto dokumentasi awal (4 sudut, dokumen, odometer, ruang mesin)

Fase 2 — KELILING LUAR      Satu putaran mengelilingi kendaraan
         Navigasi: tap-on-car diagram (urutan zona bebas)
         Zona: Depan · Samping Kanan · Belakang · Samping Kiri
         Tiap zona: Ketebalan cat + Eksterior
         Mode per zona:
           [Scan Cepat]  → flag Normal/Masalah + foto, lanjut jalan
           [Detail]      → isi kode kondisi, mikron, level langsung
         → Detail yang di-skip bisa dilengkapi kapan saja (termasuk di Fase 4)

Fase 3 — KAP MESIN TERBUKA  Berdiri di depan kendaraan
         Mekanikal & mesin (49 komponen)
         Rangka depan (cek sambil kap terbuka)

Fase 4 — DI DALAM MOBIL     Duduk di kursi pengemudi
         Interior (35 komponen)
         Lengkapi detail eksterior/cat yang tertunda dari Fase 2

Fase 5 — TEST DRIVE          Mesin menyala · berkendara
         Test drive (16 komponen)
         Rangka bawah & samping (dicek saat kaki-kaki dirasakan)

Fase 6 — GRADING & SUBMIT   Duduk · semua data sudah lengkap
         Review kelengkapan — flag item yang belum terisi
         Grade per kategori + override manual
         Rekomendasi harga
         Submit laporan
```

### 3.1 Navigasi Tap-on-Car (Fase 2)

Fase 2 menggunakan UI navigasi berbasis diagram mobil top-view, bukan stepper linear:

- Layar menampilkan ilustrasi mobil tampak atas dengan 4 zona yang dapat di-tap (Depan, Samping Kanan, Belakang, Samping Kiri)
- Inspector tap zona yang sedang mereka periksa — urutan bebas, tidak harus searah jarum jam
- Setiap zona memiliki **indikator progres** yang berubah warna:
  - Abu-abu: belum dibuka
  - Kuning: sedang diisi / scan cepat selesai, detail belum lengkap
  - Hijau: semua detail terisi dan foto wajib terpenuhi
- Zona yang sudah hijau tetap bisa dibuka kembali untuk diedit

### 3.2 Dual Mode per Zona (Fase 2)

Saat membuka zona manapun, inspector memilih mode:

**Mode Scan Cepat**
- Tampilan kompak: satu baris per komponen, chip Normal / Masalah
- Jika "Masalah": kamera langsung terbuka untuk ambil foto
- Tidak perlu isi kode kondisi atau level kerusakan saat ini
- Selesai dalam hitungan detik per komponen — inspector bisa langsung lanjut jalan

**Mode Detail**
- Tampilan lengkap: kondisi chip + kode kondisi + level kerusakan + input mikron (cat)
- Bisa diaktifkan kapan saja: saat di lokasi, atau nanti dari kursi mobil (Fase 4)
- Item yang sudah scan cepat akan muncul di sini dengan flag "Perlu dilengkapi"

### 3.3 Navigasi Global & Draft
- Bottom nav: Beranda / Inspeksi Baru / Riwayat / Profil
- Sticky progress bar di atas saat mengisi form, menampilkan fase aktif dan persentase keseluruhan
- Tombol "Simpan Draft" tersedia di setiap fase
- Auto-save setiap 30 detik ke IndexedDB (offline-safe)
- Validasi hanya saat submit final — inspector tidak diblokir saat berpindah fase

---

## 4. DATA MODELS

### 4.1 User
```
User {
  id: UUID
  name: string
  email: string
  password_hash: string
  role: enum(inspector, supervisor, admin)
  default_location: string
  created_at: datetime
  updated_at: datetime
}
```

### 4.2 Inspection (Sesi Inspeksi)
```
Inspection {
  id: UUID
  inspector_id: UUID
  status: enum(draft, in_progress, submitted, reviewed)

  // Header
  tanggal_inspeksi: date
  lokasi_inspeksi: string

  // Detail kendaraan
  no_polisi: string
  merek: string
  seri: string
  cc: string
  tipe: string
  transmisi: enum(AT, MT, CVT)
  tahun: integer
  km: integer
  warna: string
  model: string
  bahan_bakar: enum(BENSIN, SOLAR, LISTRIK, HYBRID)
  nomor_rangka: string
  masa_berlaku_pajak: date
  bebas_banjir: boolean
  bebas_tabrak: boolean
  obd_result_url: string

  // Grading
  total_grade: enum(A,B,C,D,E)
  grade_eksterior: enum(A,B,C,D,E)
  grade_interior: enum(A,B,C,D,E)
  grade_mekanikal: enum(A,B,C,D,E)
  grade_rangka: enum(A,B,C,D,E)

  // Harga rekomendasi
  harga_min: integer
  harga_max: integer

  catatan_inspector: string
  created_at: datetime
  updated_at: datetime
  submitted_at: datetime
}
```

### 4.3 InspectionItem (Satu Komponen yang Diperiksa)

Model ini digunakan untuk semua kategori pengecekan: eksterior, interior, mekanikal, rangka, dan test drive.

```
InspectionItem {
  id: UUID
  inspection_id: UUID
  section: enum(
    depan, samping_kanan, belakang, samping_kiri,   // sisi eksterior
    interior,
    mekanikal,
    rangka,
    test_drive
  )
  item_type: enum(exterior, interior, mechanical, chassis, test_drive)
  no: integer
  komponen: string
  kondisi: string                 // "Normal" atau kode kondisi
  level_kerusakan: integer | null // 0–4, hanya untuk eksterior & interior
  catatan: string | null
  photos: InspectionPhoto[]
}
```

### 4.4 PaintMeasurement (Ketebalan Cat)

Ketebalan cat dikelompokkan per sisi kendaraan, diisi bersamaan dengan pengecekan eksterior sisi tersebut.

```
PaintMeasurement {
  id: UUID
  inspection_id: UUID
  side: enum(depan, samping_kanan, belakang, samping_kiri)
  komponen: string              // e.g. "Kap Mesin", "Fender Kiri Depan"
  sub_parts: [
    { nama: string, nilai: float }   // Bagian Kiri/Tengah/Kanan (mikron)
  ]
  rata2_nilai: float            // auto-kalkulasi
  kondisi: enum(Normal, TidakNormal)  // auto-kalkulasi
  photo: InspectionPhoto | null
}
```

**Logika kondisi ketebalan cat:**
- Tidak Normal jika rata-rata > 145 mikron
- Tidak Normal jika |nilai sub-part − rata-rata keseluruhan| > 30

**Pengelompokan komponen per sisi:**

| Sisi | Komponen |
|------|----------|
| Depan | Kap Mesin, Fender Kiri Depan, Fender Kanan Depan |
| Samping Kanan | Pintu Kanan Depan, Pintu Kanan Belakang, Fender Kanan Belakang |
| Belakang | Pintu Bagasi / Pintu Belakang |
| Samping Kiri | Pintu Kiri Depan, Pintu Kiri Belakang, Fender Kiri Belakang |
| (Shared) | Atap |

### 4.5 InspectionPhoto

```
InspectionPhoto {
  id: UUID
  inspection_id: UUID
  inspection_item_id: UUID | null   // null untuk foto dokumentasi awal
  category: enum(
    initial_exterior,    // Fase 1 — foto dokumentasi awal eksterior
    initial_document,    // Fase 1 — foto dokumen (STNK, BPKB)
    initial_completeness,// Fase 1 — foto kelengkapan (odometer, dll)
    item_damage          // Fase 2–5 — foto inline per item bermasalah
  )
  sub_label: string          // e.g. "Kiri Depan", "STNK", "Odometer"
  file_url: string
  thumbnail_url: string
  captured_at: datetime
  source: enum(camera, gallery)
}
```

---

## 5. ATURAN FOTO

### 5.1 Foto dokumentasi awal (Fase 1)
Diambil sebelum inspeksi dimulai. Merekam kondisi kendaraan apa adanya.

| Sub-label | Wajib |
|-----------|-------|
| Kiri depan | Ya |
| Kanan depan | Ya |
| Kanan belakang | Ya |
| Kiri belakang | Ya |
| Interior (dari pintu terbuka) | Ya |
| Ruang mesin | Ya |
| Odometer | Ya |
| Head unit audio | Opsional |
| Bagasi | Opsional |
| Ban cadangan | Opsional |
| STNK | Ya |
| BPKB | Opsional |

### 5.2 Foto inline per komponen (Fase 2–5)

| Kondisi item | Foto |
|--------------|------|
| Normal | Opsional — tidak wajib |
| Tidak normal / ada kerusakan | **Wajib minimal 1 foto** |

- Item bermasalah tidak bisa di-submit tanpa foto
- Maksimal 3 foto per item
- Kamera langsung terbuka via `<input type="file" accept="image/*" capture="environment">` (kamera belakang)
- Galeri sebagai fallback jika capture tidak tersedia
- Kompresi otomatis sisi klien sebelum upload (max 800KB per foto)

### 5.3 Tombol "Tandai semua normal"
Tersedia di header setiap zona pada Fase 2 (Depan, Samping Kanan, dll) dan di Fase 3–5. Menandai seluruh komponen di zona tersebut sebagai Normal sekaligus, tanpa kewajiban foto. Inspector tetap dapat mengubah kondisi item individual setelahnya.

---

## 6. DETAIL SETIAP FASE

### Fase 1 — Persiapan

**Detail kendaraan** (form fields):
- No. Polisi* (text, auto-uppercase)
- Merek* (dropdown/autocomplete)
- Seri*, CC, Tipe (text)
- Transmisi* (segmented: AT / MT / CVT)
- Tahun* (number picker, 1980–tahun ini)
- KM* (number, format ribuan otomatis)
- Warna*, Model, Bahan bakar* (dropdown/segmented)
- Nomor rangka* (text)
- Masa berlaku pajak (date picker)
- Bebas banjir / Bebas tabrak (toggle)
- Link OBD result (URL)
- Lokasi inspeksi* (text, pre-filled dari profil)
- Tanggal inspeksi* (date picker, default hari ini)

**Foto dokumentasi awal** — diambil sebelum inspeksi dimulai:

| Slot foto | Wajib |
|-----------|-------|
| Kiri depan | Ya |
| Kanan depan | Ya |
| Kanan belakang | Ya |
| Kiri belakang | Ya |
| Interior (dari pintu terbuka) | Ya |
| Ruang mesin | Ya |
| Odometer | Ya |
| STNK | Ya |
| Head unit audio | Opsional |
| Bagasi | Opsional |
| Ban cadangan | Opsional |
| BPKB | Opsional |

---

### Fase 2 — Keliling Luar (Tap-on-Car)

**UI Utama:**
- Ilustrasi mobil tampak atas (top-view SVG), 4 zona tap-able
- Badge progres per zona: abu-abu (belum) / kuning (scan cepat selesai) / hijau (detail lengkap)
- Tombol "Tandai semua normal" per zona (konfirmasi singkat sebelum eksekusi)

**Konten per zona:**

| Zona | Komponen Ketebalan Cat | Komponen Eksterior |
|------|------------------------|-------------------|
| Depan | Kap Mesin, Fender Kiri Depan, Fender Kanan Depan | Bemper depan/Grille, Kap Mesin, Fender Kiri/Kanan Depan, Kaca Depan, Spion Kiri/Kanan, Ban & Roda Depan, Panel Depan, Guard Frame |
| Samping kanan | Pintu Kanan Depan, Pintu Kanan Belakang, Fender Kanan Belakang | Pintu Kanan Depan/Belakang, Fender Kanan Belakang, Kaca Samping Kanan, Panel Kanan Tengah/Belakang, Pijakan Kaki Kanan, Pintu Samping Kanan |
| Belakang | Pintu Bagasi / Pintu Belakang | Bemper Belakang/Lampu/Panel, Pintu Bagasi, Kaca Belakang, Dek Bagasi, Knalpot, Ban & Roda Belakang, Spoiler Atap |
| Samping kiri | Pintu Kiri Depan, Pintu Kiri Belakang, Fender Kiri Belakang | Pintu Kiri Depan/Belakang, Fender Kiri Belakang, Kaca Samping Kiri, Panel Kiri Tengah/Belakang, Pijakan Kaki Kiri, Pintu Samping Kiri |
| Atap (dari mana saja) | Atap | Atap, Antena, Baut Rangka, Spion Tambahan |

**Input ketebalan cat per komponen:**
- Sub-bagian: Kiri / Tengah / Kanan (float, mikron, 1 desimal)
- Auto-kalkulasi rata-rata per komponen dan rata-rata keseluruhan
- Auto-flag Tidak Normal: rata-rata > 145µ ATAU selisih sub-part vs rata-rata keseluruhan > 30µ

**Mode Scan Cepat:**
- Tampilan kompak: satu baris per item, chip [Normal] [Masalah]
- Tap "Masalah" → kamera langsung terbuka, ambil foto, lanjut
- Kode kondisi & level kerusakan tidak wajib diisi sekarang
- Progress zona berubah ke kuning setelah semua item di-flag

**Mode Detail:**
- Tampilan lengkap: kondisi chip + kode kondisi spesifik + level kerusakan (0–4) + catatan
- Aktifkan dari toggle di header zona, atau tap item individual
- Item dari scan cepat muncul berlabel "Perlu dilengkapi" (kuning)
- Detail bisa diisi saat di lapangan atau nanti dari Fase 4

**Kode kondisi eksterior:**
| Kode | Keterangan |
|------|-----------|
| Normal | Kondisi baik |
| A | Goresan / Cat Terkelupas / Retak |
| AU | Goresan / Penyok |
| B | Modifikasi |
| C | Retak / Goresan / Karat Berat |
| G | Goresan / Lemparan Batu |
| P | Warna Pudar / Kilau Memudar |
| S | Karat Ringan |
| SC | Karat Ringan / Karat Berat |
| U | Penyok / Bengkok |
| X | Tidak Bergerak |
| Y | Retak / Gap / Rusak |

**Level kerusakan:** 0=Rusak, 1=Minimal, 2=Kecil, 3=Sedang, 4=Besar

---

### Fase 3 — Kap Mesin Terbuka

**Mekanikal & Mesin (49 komponen):**

Accu, Belt Alternator, Belt Kompresor, Belt Powersteering, Buku Manual & Buku Service, Busi, Central Lock System, Disc Brake, Elektrikal Jok, Engine Core, EPS, Extra Fan, Filter Udara, Fungsi Meteran & Lampu Peringatan, Getaran & Suara Mesin, Kabel Busi, Kampas Rem, Kompresor AC, Kondensor AC, Kotak Filter Udara, Kunci Cadangan, Oli Mesin, Paking dan Saluran Buang, Pompa & Selang Air Wiper, Pompa Air Radiator, Pompa Power Steering, Power Steering Rack, Power Window, Radiator dan Selang Pendingin, Riwayat Service, Selang AC, Selang Pipa Rem, Selang Udara, Service AC, Shift Lock, Shift Shock, Sistem Alarm, Sliding Door Motor, Spion Retractable, Stik Oli, Stik Oli Transmisi (x2), Sunroof, Suspensi Depan Kanan, Suspensi Depan Kiri, Turbo Charger, Warna & Endapan Oli

**Nilai kondisi:** Normal / Tidak Ada / Rusak / Bocor / Bunyi Abnormal / Tidak Normal / input bebas

**Rangka Depan (8 komponen, dicek sambil kap terbuka):**
Kanan Depan Bagian Dalam, Kiri Depan Bagian Dalam, Panel Kanan Depan Bagian Dalam, Panel Kiri Depan Bagian Dalam, Pilar Depan Kanan, Pilar Depan Kiri, Rangka Depan, Rangka Depan Bawah

Catatan inspector (textarea)

---

### Fase 4 — Di Dalam Mobil

**Interior (35 komponen):**

Audio System, Dashboard, Glove Box, Head Rest Kursi Belakang, Head Rest Kursi Kanan/Kiri Depan, Karpet, Karpet Lembaran (Kanan Depan, Kiri Depan, Lainnya), Keseluruhan Interior, Kisi-kisi & Switch AC, Knop, Knop Kursi Kanan/Kiri Depan, Konsol, Kursi Belakang, Kursi Kanan/Kiri Depan, Langit-Langit, Panel Instrumen, Ruang Bagasi, Rumah Lampu, Saklar, Seatbelt Kursi Kanan/Kiri Depan, Seatbelt Lainnya, Setir, Spion Dalam, Sunvisor, Trim Kanan/Kiri Belakang, Trim Kanan/Kiri Depan, Trim Lainnya

**Kode kondisi interior:**
| Kode | Keterangan |
|------|-----------|
| Normal | Kondisi baik |
| a | Kotor / Goresan / Sobek / Lecet / Usang |
| d | Bekas Perbaikan / Modifikasi / Terkelupas / Kendur |
| k | Bulu Hewan |
| s | Bau |
| t | Bekas Rokok |
| x | Hilang / Hilang Sebagian |
| y | Kotor |

**Panel "Perlu Dilengkapi" (dari Fase 2):**
- Muncul di bagian atas jika ada item eksterior/cat yang belum diisi detail
- Grouped per zona, bisa diselesaikan langsung dari sini
- Badge counter: "X item belum lengkap"
- Hilang otomatis setelah semua item selesai

Catatan inspector (textarea)

---

### Fase 5 — Test Drive

**Test Drive (16 komponen):**

Brake Booster, Drive Shaft Boot (Kanan/Kiri), Fungsi Automatic (AT), Fungsi Rem, Gardan, Joint Shaft, Kopling, Lower Arm, Master & Wheel Silinder, Propeller Shaft, Setir Mobil, Stabilizer Joint (Depan/Belakang), Suara Kaki-Kaki, Suara Setir Mobil, Tie Rod (Kanan/Kiri), Transfer (4x4)

**Nilai kondisi:** Normal / Tidak Normal / Bocor / input bebas

**Rangka Bawah & Samping (9 komponen):**
Pilar Tengah Kanan, Pilar Tengah Kiri, Rangka Bawah dan Samping, Rangka Belakang, Rangka Belakang & Bagasi, Rangka Tengah Bawah, Rumah Ban Kanan, Rumah Ban Kiri, Box Ban Cadangan

Catatan inspector (textarea)

---

### Fase 6 — Grading & Submit

**Review Kelengkapan:**
- List item yang belum terisi → tap untuk langsung edit
- List item bermasalah tanpa foto → tap untuk ambil foto
- Summary: total item bermasalah per kategori, total foto terlampir
- Harus 0 item "foto wajib" sebelum submit bisa dilakukan

**Grading:**
- Grade otomatis per kategori: Eksterior (akumulasi Fase 2), Interior, Mekanikal, Rangka
- Total grade keseluruhan (rata-rata 4 kategori)
- Inspector dapat override manual dengan wajib isi alasan
- Skala: A (Sangat Baik) / B (Baik) / C (Cukup) / D (Kurang Baik) / E (Buruk)

**Harga Rekomendasi:**
- Input Rp min dan Rp maks (format ribuan otomatis)
- Validasi: min ≤ maks
- Disclaimer otomatis di laporan: "Estimasi, bukan acuan resmi"

**Catatan Inspector:** Textarea ringkasan keseluruhan

**Submit:**
- Konfirmasi modal: tampilkan ringkasan singkat sebelum submit
- Setelah submit: success screen + opsi lihat laporan / bagikan PDF / kembali ke dashboard

---

## 7. UI/UX REQUIREMENTS

### 7.1 Tap-on-Car Navigator (Fase 2)

Komponen navigasi utama Fase 2 — menggantikan stepper linear untuk keliling luar:

```
┌─────────────────────────────────────┐
│         [  DEPAN  🟡 3/14 ]         │
│                                     │
│  [KIRI 🟢]  [ilustrasi mobil]  [KANAN 🔴] │
│             [   top-view    ]       │
│                                     │
│         [ BELAKANG ⚪ 0/10 ]        │
│                                     │
│  [Atap ⚪]          [Selesai: 2/5 zona] │
└─────────────────────────────────────┘
```

**Spesifikasi:**
- Ilustrasi SVG mobil tampak atas, zona Depan/Kanan/Belakang/Kiri sebagai area tap-able
- Badge per zona menampilkan: ikon warna + jumlah item selesai / total item
- Warna badge zona: ⚪ Abu-abu (belum dibuka) → 🟡 Kuning (scan cepat selesai, detail pending) → 🟢 Hijau (lengkap)
- Zona merah 🔴: ada item bermasalah tanpa foto
- Tap zona → masuk ke halaman zona dengan toggle mode di bagian atas
- Zona yang sudah hijau tetap bisa dibuka kembali

### 7.2 Dual Mode — Scan Cepat vs Detail

Toggle di header setiap zona, default ke Scan Cepat saat pertama dibuka:

**Scan Cepat:**
```
┌────────────────────────────────────┐
│ Bemper depan          [Normal] [!] │
│ Kap mesin             [Normal] [!] │
│ Fender kiri depan     [Normal] [!] │  ← tap [!] → kamera langsung terbuka
│ ...                                │
└────────────────────────────────────┘
```
- Satu baris per item: nama komponen + chip [Normal] / [!Masalah]
- Tap [!Masalah] → kamera terbuka → foto diambil → kembali ke list
- Tidak ada field kode kondisi atau level — disimpan sebagai "Perlu dilengkapi"
- Ideal saat berdiri di lapangan dan ingin bergerak cepat

**Mode Detail:**
```
┌────────────────────────────────────┐
│ Bemper depan              ⚠ Perlu  │
├────────────────────────────────────┤
│ Kondisi:                           │
│ [Normal][A][AU][B][C][G]...        │
│ Level: [0][1][2✓][3][4]           │
│ 📷 [foto1] [+tambah]  (maks 3)    │
│ ✏ Catatan...                       │
└────────────────────────────────────┘
```
- Tampilan lengkap per item
- Item dari scan cepat muncul dengan label "⚠ Perlu dilengkapi"
- Bisa diisi kapan saja, termasuk dari Fase 4 (panel "Perlu Dilengkapi")

### 7.3 Panel "Perlu Dilengkapi" (Fase 4)

Muncul di bagian atas Fase 4 jika ada item Fase 2 yang masih kuning:

```
┌────────────────────────────────────┐
│ ⚠  5 item belum lengkap           │
│ ─────────────────────────────────  │
│ Depan · Bemper depan    [Lengkapi] │
│ Depan · Kap mesin       [Lengkapi] │
│ Kanan · Pintu kanan dpn [Lengkapi] │
│                    [Lihat semua ›] │
└────────────────────────────────────┘
```
- Tap [Lengkapi] → buka item dalam mode detail inline
- Panel hilang otomatis saat semua item selesai

### 7.4 Anatomy Kartu Komponen (Mode Detail)

```
┌─────────────────────────────────────────┐
│ [No]  Nama Komponen            [Status] │
├─────────────────────────────────────────┤
│ Kondisi:                                │
│ [Normal] [Goresan] [Penyok] [Retak] ... │
│                                         │
│ Level kerusakan: (tampil jika ≠ Normal) │
│ [0] [1] [2✓] [3] [4]                   │
│                                         │
│ 📷 Foto wajib — ambil foto kerusakan   │
│ ┌──────┐  ┌──────┐                     │
│ │ foto │  │  +   │  (maks 3 foto)      │
│ └──────┘  └──────┘                     │
│                                         │
│ ✏ Catatan opsional...                  │
└─────────────────────────────────────────┘
```

**State kartu:**
- Default/Scan Cepat: satu baris kompak, chip Normal / Masalah
- Normal: collapse, border hijau tipis
- Masalah (scan cepat): kuning, badge "⚠ perlu dilengkapi"
- Masalah + detail lengkap + foto: hijau, badge "✓ selesai"
- Masalah tanpa foto: merah, badge "⚠ foto wajib"

### 7.5 Kamera
- `<input type="file" accept="image/*" capture="environment">` → kamera belakang langsung
- Fallback ke galeri jika `capture` tidak didukung
- Kompresi client-side sebelum upload (max 800KB, kualitas JPEG ~0.8)
- Preview thumbnail 52×52px setelah capture
- Retake: tap thumbnail → konfirmasi → buka kamera lagi

### 7.6 Tombol "Tandai semua normal"
- Tampil di header setiap zona eksterior
- Tap → dialog konfirmasi singkat → semua item di zona tersebut jadi Normal
- Inspector tetap bisa mengubah item individual setelahnya

### 7.7 Mobile-First
- Target utama: smartphone 375px–430px
- Touch target minimal 44×44px
- Bottom navigation: Beranda / Inspeksi Baru / Riwayat / Profil
- Sticky progress bar di atas saat mengisi form (fase aktif + % keseluruhan)
- Keyboard sesuai tipe input (numeric untuk KM, cc, mikron)

### 7.5 Status & Grade Badges

| Status | Warna |
|--------|-------|
| Draft | Abu-abu |
| Sedang diisi | Biru |
| Menunggu review | Kuning |
| Selesai | Hijau |

| Grade | Warna |
|-------|-------|
| A | Hijau tua |
| B | Hijau muda |
| C | Kuning |
| D | Oranye |
| E | Merah |

---

## 8. PWA REQUIREMENTS

### 8.1 Manifest
```json
{
  "name": "Inspeksi Kendaraan",
  "short_name": "InspeksiMobil",
  "display": "standalone",
  "orientation": "portrait",
  "start_url": "/"
}
```

### 8.2 Service Worker
- Network First untuk data API
- Cache First untuk aset statis
- Background sync untuk upload foto dan submit saat offline
- Pre-cache halaman utama dan shell aplikasi

### 8.3 Offline Mode
- Form inspeksi tetap bisa diisi tanpa koneksi
- IndexedDB menjadi penyimpanan lokal utama untuk draft inspeksi, item pemeriksaan, pengukuran cat, foto, dan antrean sinkronisasi
- Foto hasil kompresi disimpan sementara di IndexedDB sebagai `Blob`
- Sinkronisasi otomatis saat kembali online
- Indikator offline di header app
- Perubahan form disimpan ke IndexedDB setelah field berubah, dengan auto-save setiap 30 detik sebagai safety net
- Data inspeksi tidak disimpan di `localStorage`; `localStorage` hanya boleh digunakan untuk preferensi UI kecil yang tidak kritis
- Data lokal tetap tersedia setelah reload atau browser ditutup, tetapi dapat hilang jika user menghapus site data atau berpindah device sebelum sinkronisasi

### 8.4 Struktur IndexedDB

Gunakan Dexie.js sebagai wrapper IndexedDB. Penyimpanan lokal dirancang agar mendukung offline-first dan sinkronisasi ke backend pada fase berikutnya.

| Object Store | Isi Utama |
|--------------|-----------|
| `inspections` | Header inspeksi, detail kendaraan, status, grade, harga, timestamp |
| `inspection_items` | Item eksterior, interior, mekanikal, rangka, dan test drive |
| `paint_measurements` | Pengukuran ketebalan cat per sisi dan komponen |
| `inspection_photos` | Metadata foto, thumbnail, dan file hasil kompresi sebagai `Blob` |
| `sync_queue` | Daftar operasi lokal yang menunggu dikirim ke backend |
| `app_meta` | Versi schema IndexedDB dan metadata migrasi |

Setiap record lokal minimal memiliki:
```
id: UUID
updated_at: datetime
sync_status: enum(local_only, pending, synced, failed)
```

### 8.5 Alur Penyimpanan Offline
1. Saat user membuat atau mengubah inspeksi, aplikasi menulis perubahan ke IndexedDB terlebih dahulu.
2. UI membaca data dari IndexedDB agar tetap berfungsi tanpa koneksi.
3. Jika backend belum tersedia atau device sedang offline, operasi dicatat di `sync_queue`.
4. Saat koneksi kembali tersedia, background sync mengirim operasi yang tertunda ke backend.
5. Setelah backend mengonfirmasi penyimpanan, record lokal diperbarui menjadi `sync_status: synced`.

IndexedDB adalah penyimpanan offline lokal, bukan pengganti penyimpanan server untuk kebutuhan multi-user. Supervisor hanya dapat melihat data inspector lain setelah data tersebut tersinkronisasi ke backend.

---

## 9. TEKNOLOGI YANG DISARANKAN

| Layer | Pilihan |
|-------|---------|
| Framework | React (Vite) atau Next.js |
| State Management | Zustand |
| Form Management | React Hook Form + Zod |
| Styling | Tailwind CSS |
| UI Components | shadcn/ui |
| Offline Storage | Dexie.js (IndexedDB wrapper, source of truth untuk data offline lokal) |
| Kamera | Native `<input capture="environment">` |
| Kompresi foto | browser-image-compression (npm) |
| PDF Export | react-pdf atau puppeteer (server-side) |
| PWA | vite-plugin-pwa (Workbox) |
| Backend | Node.js (Fastify) atau Python (FastAPI) |
| Database | PostgreSQL |
| File Storage | AWS S3 / GCS / MinIO |
| Auth | JWT + refresh tokens |

---

## 10. API ENDPOINTS (REST)

### Auth
```
POST   /api/auth/login
POST   /api/auth/logout
POST   /api/auth/refresh
GET    /api/auth/me
```

### Inspections
```
GET    /api/inspections              # List + filter (status, tanggal, no polisi)
POST   /api/inspections              # Buat baru
GET    /api/inspections/:id          # Detail lengkap
PUT    /api/inspections/:id          # Update (draft/in_progress)
POST   /api/inspections/:id/submit   # Submit
DELETE /api/inspections/:id          # Hapus draft
```

### Items per Step
```
GET    /api/inspections/:id/items?section=depan
PUT    /api/inspections/:id/items/:itemId

GET    /api/inspections/:id/paint?side=depan
PUT    /api/inspections/:id/paint/:measurementId
```

### Photos
```
POST   /api/inspections/:id/photos          # Upload (multipart, max 800KB)
GET    /api/inspections/:id/photos
DELETE /api/inspections/:id/photos/:photoId
```

### Reports
```
GET    /api/inspections/:id/report/pdf
GET    /api/inspections/:id/report/share    # Buat shareable link
```

### Admin
```
GET    /api/admin/inspections
GET    /api/admin/users
GET    /api/admin/stats
```

---

## 11. VALIDASI & BUSINESS RULES

### 11.1 Validasi Field Wajib Sebelum Submit
- No Polisi, Merek, Tahun, KM, Nomor Rangka harus terisi
- Minimal 6 foto dokumentasi awal (Fase 1) harus ada
- Setiap item yang kondisinya ≠ Normal harus memiliki minimal 1 foto
- Grade per kategori harus terisi

### 11.2 Aturan Foto
- Kondisi Normal → foto opsional
- Kondisi bermasalah → wajib minimal 1 foto, maksimal 3 foto
- Format: JPEG/PNG/WEBP, max 800KB setelah kompresi
- Sumber: kamera langsung (preferred) atau galeri (fallback)

### 11.3 Aturan Bisnis
- Inspector hanya bisa lihat dan edit inspeksi milik sendiri (kecuali admin)
- Inspeksi yang sudah disubmit tidak bisa diedit tanpa persetujuan supervisor
- Harga Min tidak boleh lebih besar dari Harga Max

### 11.4 Logika Grading (Rekomendasi)
```
Grade Eksterior (akumulasi Fase 2 — semua zona):
  A: 0 item bermasalah
  B: 1–5 item bermasalah, maks level 2
  C: 6–15 item, atau ada level 3
  D: >15 item, atau ada level 4
  E: Kerusakan struktural berat

Grade Interior:
  A: 0 item bermasalah
  B: 1–5 item, maks level 2
  C: 6–15 item, atau ada level 3
  D: >15 item, atau ada level 4

Grade Mekanikal:
  A: Semua Normal
  B: 1–3 item tidak normal, tidak kritis
  C: 4–8 item tidak normal, atau 1 kritis
  D: >8 item, atau >1 kritis

Grade Rangka:
  A: Semua Normal
  B: 1–2 item minor
  C: 3–5 item atau ada tanda perbaikan
  D: Kerusakan signifikan
  E: Kerusakan berat
```

---

## 12. KEAMANAN

- HTTPS wajib di seluruh endpoint (wajib untuk akses kamera browser)
- Input sanitasi dan validasi server-side
- Rate limiting pada endpoint login dan upload foto
- File upload validation: tipe (JPEG/PNG/WEBP), ukuran max 5MB server-side
- Authorization: user hanya akses resource miliknya
- Audit log untuk aksi penting (submit, delete, update grade)

---

## 13. PERFORMA

- First Contentful Paint: < 1.5 detik pada koneksi 4G
- Time to Interactive: < 3 detik
- Lighthouse PWA score: > 90
- Image lazy loading dan kompresi otomatis (client-side sebelum upload)
- Pagination list inspeksi: 20 item per halaman

---

## 14. FASE PENGEMBANGAN

### Fase 1 — MVP (~8 minggu)
- Auth (login/logout)
- 6 fase inspeksi dengan alur berbasis posisi fisik
- Tap-on-car navigator (Fase 2) dengan dual mode: scan cepat + detail
- Panel "Perlu Dilengkapi" (Fase 4) untuk melengkapi detail tertunda
- Foto dokumentasi awal (Fase 1) + inline kamera per item bermasalah
- Persistensi draft dan foto offline lokal menggunakan IndexedDB + Dexie.js
- Submit & basic report view
- PWA installable + cache aset statis

### Fase 2 (~4 minggu)
- PDF export laporan
- Sinkronisasi data IndexedDB ke backend menggunakan background sync
- Dashboard admin/supervisor
- Push notification

### Fase 3 (~4 minggu)
- Statistik & analytics
- Share laporan via public link
- Template komponen per tipe kendaraan
- Bulk export data ke Excel/CSV

---

*Dokumen ini menjadi acuan bagi coding agent untuk membangun aplikasi inspeksi kendaraan. Versi 3.1 — alur 6 fase berbasis posisi fisik inspector, tap-on-car navigator, dual mode scan cepat + detail, panel pelengkap di Fase 4, dan persistensi offline lokal menggunakan IndexedDB.*

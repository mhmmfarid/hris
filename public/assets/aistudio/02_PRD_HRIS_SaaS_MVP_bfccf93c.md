# Product Requirements Document (PRD): HRIS SaaS Multi-Tenant (MVP)

| Atribut | Keterangan |
|---|---|
| Versi | 1.0 |
| Tanggal | 22 Desember 2026 |
| Referensi | Blueprint v1.0, BRD v1.0, SRS v1.0 |
| Platform | Web responsif |

> **[Usulan]** menandai aturan yang tidak ada di blueprint dan perlu dikonfirmasi.

## 1. Product Overview

HRIS SaaS untuk perusahaan 50–500 karyawan yang menyatukan data karyawan, kehadiran, cuti, persetujuan, dan laporan dalam satu platform multi-tenant.

**Visi:** platform operasional HR yang praktis, aman, dan mudah digunakan.

### 1.1 Prinsip Produk
1. Selesaikan masalah berdampak tinggi lebih dulu.
2. Data karyawan adalah single source of truth.
3. Persetujuan, histori, dan audit adalah bagian inti.
4. Isolasi tenant dirancang sejak fondasi.
5. Sederhana bagi HR, manager, dan karyawan.

## 2. User Personas dan Pain Points

| Role | Kebutuhan utama | Pain point | Perangkat utama |
|---|---|---|---|
| Tenant Admin | Menyiapkan perusahaan dan akses | Setup membingungkan | Laptop |
| HR | Data, absensi, cuti, laporan | Rekap manual, data tidak sinkron | Laptop |
| Manager | Persetujuan, visibilitas tim | Permintaan tercecer | Laptop/ponsel |
| Employee | Data pribadi, cuti, kehadiran | Status dan saldo tidak jelas | Ponsel |
| Platform Admin | Tenant, paket, dukungan | Tidak ada kontrol terpusat | Laptop |

Tenant Admin adalah pemegang hak tertinggi di sisi perusahaan (persona HR/Admin pada blueprint). Satu pengguna dapat memiliki lebih dari satu role, misalnya Manager sekaligus Employee. **[Usulan]**

### 2.1 Matriks Hak Akses

| Aksi | Tenant Admin | HR | Manager | Employee |
|---|---|---|---|---|
| Pengaturan perusahaan dan role | ✅ | ❌ | ❌ | ❌ |
| Kelola organisasi dan karyawan | ✅ | ✅ | ❌ | ❌ |
| Lihat data karyawan | Semua | Semua | Tim langsung (terbatas) | Diri sendiri |
| Kontrak dan dokumen | Semua | Semua | ❌ | Milik sendiri yang diizinkan |
| Check-in/out | Diri sendiri* | Diri sendiri* | Diri sendiri* | Diri sendiri |
| Putuskan cuti dan koreksi | ✅ | ✅ | Tim langsung | ❌ |
| Laporan dan ekspor | ✅ | ✅ | Tim langsung | Riwayat sendiri |

\* Jika akun terhubung ke profil karyawan. Tidak ada role yang boleh menyetujui pengajuannya sendiri.

## 3. Core Modules dan Batas MVP

| Area | Modul | MVP (P0) | P1 | Fase lanjut |
|---|---|---|---|---|
| SaaS Platform | Tenant dan onboarding | Registrasi, verifikasi, setup, status | | |
| SaaS Platform | Subscription | | Paket dan kuota manual | Invoice dan pembayaran otomatis |
| SaaS Platform | Platform admin | Daftar dan status tenant | Catatan dukungan | |
| Company HR | Organization | Departemen, jabatan, lokasi | Bagan organisasi | |
| Company HR | Core HR | Profil, status, kontrak, dokumen, histori | Impor CSV | |
| Company HR | Attendance | Shift, check-in/out, koreksi, rekap | Geofencing, QR | Biometrik |
| Company HR | Leave & Approval | Saldo, pengajuan, approval 1 tingkat | Approval bertingkat | |
| Company HR | Reporting | Dashboard, laporan, CSV | XLSX, laporan terjadwal | |
| Self-Service | Profile, Attendance, Leave | Lihat profil, riwayat, ajukan | Notifikasi | |
| Fase lanjut | Payroll, Recruitment, Performance | | | ✅ |

## 4. User Stories dan Acceptance Criteria

### Epic A: Onboarding Tenant

**US-01 (P0) Registrasi perusahaan**
Sebagai pemilik/admin perusahaan, saya ingin mendaftarkan perusahaan, agar memiliki ruang kerja sendiri.
- **Given** email belum terdaftar, **When** saya mengisi nama, perusahaan, email, dan password valid, **Then** akun dibuat dan email verifikasi dikirim.
- **Given** tautan verifikasi masih berlaku, **When** saya membukanya, **Then** tenant aktif dan saya menjadi Tenant Admin.
- **Given** email sudah terdaftar, **When** saya mendaftar, **Then** respons tetap generik dan tidak membocorkan keberadaan akun.

**US-02 (P0) Konfigurasi awal**
Sebagai Tenant Admin, saya ingin mengikuti checklist setup, agar sistem siap digunakan.
- **Given** tenant baru, **When** saya membuka Beranda, **Then** tampil checklist: profil perusahaan, lokasi, departemen, jabatan, jadwal, jenis cuti, undangan.
- **Given** satu langkah selesai, **When** saya kembali, **Then** statusnya diperbarui.

**US-03 (P0) Undang pengguna**
Sebagai Tenant Admin, saya ingin mengundang pengguna dengan role, agar mereka mendapat akses yang tepat.
- **Given** email valid, **When** undangan dikirim, **Then** tautan sekali pakai berlaku 72 jam. **[Usulan]**
- **Given** undangan kedaluwarsa atau sudah dipakai, **When** dibuka, **Then** akses ditolak dan admin dapat mengirim ulang.
- **Given** saya HR, **When** mencoba mengubah role, **Then** aksi ditolak.

### Epic B: Manajemen Karyawan dan Kontrak

**US-04 (P0) Struktur organisasi**
Sebagai HR, saya ingin mengelola departemen, jabatan, dan lokasi, agar data karyawan konsisten.
- **Given** nama departemen sudah ada di tenant, **When** disimpan lagi, **Then** tampil error duplikat.
- **Given** departemen masih memiliki karyawan aktif, **When** dihapus, **Then** ditolak dengan saran memindahkan karyawan.

**US-05 (P0) Tambah karyawan**
Sebagai HR, saya ingin membuat profil karyawan, agar datanya terpusat.
- **Given** field wajib valid, **When** disimpan, **Then** karyawan tampil di daftar dan tercatat di audit.
- **Given** nomor karyawan sudah dipakai di tenant yang sama, **When** disimpan, **Then** ditolak.
- **Given** nomor yang sama dipakai tenant lain, **When** disimpan, **Then** diterima.

**US-06 (P0) Cari dan perbarui**
Sebagai HR, saya ingin mencari dan memperbarui profil, agar data selalu akurat.
- **Given** daftar karyawan, **When** saya mencari nama/nomor atau memfilter departemen dan status, **Then** hasil tampil berpaginasi.
- **Given** perubahan jabatan atau departemen, **When** disimpan dengan tanggal efektif, **Then** histori lama tetap tersimpan.

**US-07 (P0) Kontrak dan dokumen**
Sebagai HR, saya ingin menyimpan kontrak dan dokumen, agar mudah dipantau dan aman.
- **Given** file PDF/JPG/PNG ≤ 5 MB **[Usulan]**, **When** diunggah, **Then** tersimpan privat.
- **Given** kontrak berakhir ≤ 30 hari **[Usulan]**, **When** HR membuka dashboard, **Then** kontrak tersebut tampil.
- **Given** pengguna tanpa hak, **When** meminta file, **Then** akses ditolak.

**US-08 (P0) Offboarding**
Sebagai HR, saya ingin menonaktifkan karyawan, agar aksesnya berhenti tanpa menghilangkan histori.
- **Given** tanggal berakhir telah berlaku, **When** offboarding diproses, **Then** status menjadi nonaktif, sesi dicabut, dan cuti yang masih menunggu dibatalkan.
- **Given** karyawan tersebut punya bawahan, **When** offboarding, **Then** HR diminta menunjuk atasan pengganti.

### Epic C: Jadwal, Shift, dan Check-in/out

**US-09 (P0) Atur jadwal**
Sebagai HR, saya ingin mengatur shift, hari kerja, dan libur, agar kehadiran dihitung sesuai kebijakan.
- **Given** jam mulai, selesai, istirahat, dan toleransi valid, **When** shift ditetapkan ke karyawan dengan tanggal efektif, **Then** berlaku mulai tanggal itu.
- **Given** shift melewati tengah malam, **When** disimpan, **Then** tanggal kerja mengikuti tanggal mulai shift.

**US-10 (P0) Check-in**
Sebagai Employee, saya ingin check-in, agar kehadiran saya tercatat.
- **Given** saya punya shift dan berada dalam jendela check-in, **When** menekan Check-in, **Then** waktu server tersimpan dan status tampil.
- **Given** sudah check-in, **When** menekan lagi, **Then** tidak ada record ganda.
- **Given** waktu lewat toleransi, **When** check-in, **Then** tercatat Terlambat beserta menitnya.

**US-11 (P0) Check-out**
Sebagai Employee, saya ingin check-out, agar jam kerja saya terhitung.
- **Given** sudah check-in, **When** check-out, **Then** durasi kerja dihitung dikurangi istirahat.
- **Given** lupa check-out sampai jendela berakhir, **When** sistem memeriksa, **Then** ditandai Tidak Lengkap dan dapat dikoreksi.

**US-12 (P0) Rekap dan kunci periode**
Sebagai HR, saya ingin memeriksa dan mengunci rekap, agar angkanya final.
- **Given** periode tanpa koreksi menunggu, **When** dikunci, **Then** status menjadi Final.
- **Given** periode Final, **When** ada perubahan, **Then** ditolak sampai dibuka kembali dengan alasan.

### Epic D: Koreksi Kehadiran

**US-13 (P0) Ajukan koreksi**
Sebagai Employee, saya ingin mengajukan koreksi, agar data yang salah diperbaiki.
- **Given** periode belum Final, **When** saya mengisi waktu usulan dan alasan (lampiran opsional), **Then** status Menunggu.
- **Given** sudah ada koreksi menunggu untuk tanggal itu, **When** mengajukan lagi, **Then** ditolak.

**US-14 (P0) Putuskan koreksi**
Sebagai Manager/HR, saya ingin menyetujui atau menolak koreksi, agar rekap akurat.
- **Given** saya berwenang, **When** menyetujui, **Then** kehadiran dihitung ulang dan nilai lama tersimpan di histori.
- **Given** menolak, **When** tanpa catatan, **Then** sistem meminta catatan.
- **Given** pengajuan milik saya sendiri, **When** memutuskan, **Then** ditolak.

### Epic E: Cuti dan Approval

**US-15 (P0) Konfigurasi cuti**
Sebagai HR, saya ingin mengatur jenis cuti dan saldo, agar pengajuan mengikuti kebijakan.
- **Given** jenis cuti dibuat, **When** saldo diberikan atau disesuaikan, **Then** alasan dan histori tercatat.

**US-16 (P0) Ajukan cuti**
Sebagai Employee, saya ingin mengajukan cuti dan melihat saldo, agar tahu apakah dapat diambil.
- **Given** saldo cukup, **When** mengajukan, **Then** status Menunggu dan hari tersebut direservasi.
- **Given** saldo kurang atau tanggal tumpang tindih, **When** mengajukan, **Then** ditolak dengan penjelasan.
- **Given** rentang berisi hari libur, **When** dihitung, **Then** hanya hari kerja yang mengurangi saldo.

**US-17 (P0) Putuskan cuti**
Sebagai Manager/HR, saya ingin memutuskan permohonan, agar karyawan mendapat kepastian.
- **Given** saya berwenang, **When** menyetujui, **Then** status Disetujui dan saldo diperbarui dalam satu transaksi.
- **Given** menolak dengan catatan, **When** disimpan, **Then** reservasi saldo dilepas.
- **Given** dua approver bertindak bersamaan, **When** keputusan kedua masuk, **Then** ditolak sebagai sudah diproses.

**US-18 (P0) Batalkan cuti**
Sebagai Employee, saya ingin membatalkan cuti, agar saldo kembali.
- **Given** status Menunggu, atau Disetujui tetapi belum dimulai **[Usulan]**, **When** dibatalkan, **Then** status Dibatalkan dan saldo dipulihkan.

### Epic F: Dashboard dan Laporan

**US-19 (P0) Dashboard operasional**
Sebagai HR/Manager, saya ingin melihat hal yang perlu ditindaklanjuti, agar dapat bertindak cepat.
- **Given** saya login, **When** membuka Beranda, **Then** tampil approval tertunda, anomali hadir, karyawan baru, dan kontrak akan berakhir sesuai hak akses.
- **Given** tidak ada data, **When** dibuka, **Then** tampil empty state dengan langkah berikutnya.

**US-20 (P0) Laporan dan ekspor**
Sebagai HR, saya ingin memfilter dan mengekspor laporan, agar data siap dipakai.
- **Given** filter periode/departemen, **When** ekspor CSV, **Then** isinya sama dengan filter dan hanya data tenant saya.
- **Given** ekspor besar, **When** diproses, **Then** berjalan di background dan saya diberi tahu saat siap.

### Epic G: Pendukung

| ID | Priority | Story | Acceptance criteria |
|---|---|---|---|
| US-21 | P1 | Sebagai pengguna, saya ingin menerima notifikasi status, agar tidak perlu bertanya | **Given** keputusan dibuat, **When** tersimpan, **Then** pemohon menerima notifikasi in-app dan email |
| US-22 | P1 | Sebagai Platform Admin, saya ingin mengatur paket dan status tenant, agar layanan terkendali | **Given** tenant disuspend, **When** penggunanya mengakses, **Then** akses operasional diblokir tanpa menghapus data |

## 5. User Flow Utama

**Onboarding**
```mermaid
flowchart LR
  A[Daftar] --> B[Verifikasi email] --> C[Tenant aktif] --> D[Profil, lokasi, departemen, jabatan] --> E[Jadwal dan jenis cuti] --> F[Undang pengguna]
```

**Siklus karyawan**
```mermaid
flowchart LR
  A[Buat profil] --> B[Penempatan dan atasan] --> C[Kontrak dan dokumen] --> D[Aktif] --> E[Perubahan dicatat sebagai histori] --> D
  D --> F[Offboarding] --> G[Akses nonaktif, data disimpan]
```

**Attendance**
```mermaid
flowchart LR
  A[Shift berlaku] --> B[Check-in] --> C[Check-out] --> D{Data benar?}
  D -- Ya --> E[Rekap] --> F[Kunci periode]
  D -- Tidak --> G[Ajukan koreksi] --> H[Approval] --> E
```

**Leave Approval**
```mermaid
flowchart LR
  A[Pilih jenis dan tanggal] --> B{Valid dan saldo cukup?}
  B -- Tidak --> A
  B -- Ya --> C[Menunggu] --> D{Keputusan}
  D -- Setuju --> E[Saldo dan kalender diperbarui]
  D -- Tolak --> F[Reservasi dilepas]
```

Approver adalah atasan langsung. Jika tidak ada atau tidak aktif, pengajuan masuk ke HR. **[Usulan]**

## 6. Validasi Kehadiran

### 6.1 Mekanisme Dasar (MVP, P0)

| No | Pemeriksaan | Aturan |
|---|---|---|
| 1 | Identitas | Sesi aktif, membership aktif, terhubung ke profil karyawan aktif |
| 2 | Waktu | Hanya waktu server (UTC); jam perangkat diabaikan |
| 3 | Jadwal | Ada shift pada tanggal kerja |
| 4 | Jendela | Check-in 120 menit sebelum shift sampai shift selesai **[Usulan]** |
| 5 | Duplikasi | Satu record per karyawan per tanggal kerja |
| 6 | Cuti | Ditolak jika sedang cuti yang disetujui |
| 7 | Jejak | Sumber, IP, dan user agent disimpan |

Keterbatasan: mekanisme ini **tidak membuktikan lokasi fisik** karyawan. Jelaskan hal ini kepada pelanggan pilot.

### 6.2 Fitur Unggulan (Opsional)

| Opsi | Cara kerja | Kelebihan | Kelemahan | Prioritas |
|---|---|---|---|---|
| GPS Geofencing | Koordinat dibandingkan radius lokasi kerja (misal 100 m), akurasi GPS diperiksa | Tanpa perangkat tambahan | GPS dapat dipalsukan, lemah di dalam gedung, isu privasi | P1 |
| QR Code Dinamis | Layar kantor menampilkan token bertanda tangan yang berganti tiap 30 detik | Membuktikan kedekatan dengan kantor | Perlu layar; QR dapat difoto dan diteruskan | P2 |
| Kombinasi | QR dan geofence | Lebih sulit dicurangi | Lebih rumit | P2 |

Syarat geofencing: persetujuan pengguna, lokasi diambil hanya saat check-in/out, kebijakan retensi, dan jalur koreksi jika GPS gagal.

**Rekomendasi portofolio:** selesaikan mekanisme dasar, lalu tambahkan geofencing sebagai fitur pembeda.

## 7. Panduan UI/UX Minimum

### 7.1 Navigasi

| Menu | Tenant Admin | HR | Manager | Employee |
|---|---|---|---|---|
| Beranda | ✅ | ✅ | ✅ | ✅ |
| Karyawan | ✅ | ✅ | Tim Saya | Profil Saya |
| Organisasi | ✅ | ✅ | ❌ | ❌ |
| Kehadiran | ✅ | ✅ | ✅ | ✅ |
| Cuti | ✅ | ✅ | ✅ | ✅ |
| Persetujuan | ✅ | ✅ | ✅ | ❌ |
| Laporan | ✅ | ✅ | Tim | ❌ |
| Pengaturan | ✅ | Terbatas | ❌ | ❌ |

Profil karyawan memiliki tab: Overview, Pekerjaan, Kontrak, Dokumen, Kehadiran, Cuti, Histori.

### 7.2 Status Standar

| Status | Arti | Warna | Dipakai pada |
|---|---|---|---|
| Draft | Belum diajukan/difinalkan | Abu-abu | Rekap periode |
| Menunggu | Menunggu keputusan | Kuning | Cuti, koreksi |
| Disetujui | Diterima | Hijau | Cuti, koreksi |
| Ditolak | Tidak diterima | Merah | Cuti, koreksi |
| Dibatalkan | Ditarik pemohon/sistem | Abu-abu gelap | Cuti, koreksi |
| Final | Dikunci | Biru | Rekap periode |

Status selalu memakai teks dan warna, tidak warna saja.

### 7.3 Responsif dan Komponen
- Desktop memakai sidebar; layar < 768 px memakai drawer atau bottom navigation.
- Tombol Check-in/out tampil di layar pertama ponsel; area sentuh minimal 44 px.
- Tabel besar berubah menjadi kartu atau dapat digulir horizontal.
- Tabel mendukung cari, filter, sort, pagination, empty state, dan bulk action dengan konfirmasi.
- Validasi inline, label form, fokus keyboard, dan kontras memadai.
- Tanggal, angka, dan zona waktu mengikuti locale perusahaan.

## 8. Metrik Produk [Usulan]

| Metrik | Definisi | Target awal |
|---|---|---|
| Aktivasi tenant | Menyelesaikan setup dan ≥ 5 karyawan dalam 7 hari | ≥ 60% |
| Adopsi check-in | Check-in / hari kerja terjadwal | ≥ 85% |
| Keberhasilan tugas cuti | Selesai tanpa bantuan saat uji usability | ≥ 90% |
| Waktu keputusan | Median pengajuan sampai keputusan | ≤ 24 jam kerja |
| Rasio koreksi | Koreksi / total record kehadiran | ≤ 5% |
| Pengguna aktif mingguan | Pengguna aktif / terdaftar | ≥ 70% |

## 9. Open Questions

| No | Pertanyaan | Asumsi sementara |
|---|---|---|
| 1 | Apakah approval perlu lebih dari satu tingkat? | Satu tingkat |
| 2 | Bagaimana akrual, carry-over, dan kedaluwarsa cuti? | Saldo diisi manual per tahun |
| 3 | Perlu cuti setengah hari? | Tidak di MVP |
| 4 | Bagaimana lembur diperlakukan? | Tidak dihitung |
| 5 | Perlu lebih dari satu sesi check-in per hari? | Satu sesi |
| 6 | Seberapa penting verifikasi lokasi? | Geofencing P1 |
| 7 | Perlu impor karyawan massal saat onboarding? | P1 (penting untuk >50 karyawan) |
| 8 | Berapa lama data karyawan nonaktif disimpan? | Perlu konsultasi hukum |
| 9 | Siapa yang membayar dan menyetujui pembelian? | Owner |
| 10 | Apakah 201–500 karyawan perlu paket tersendiri? | Masuk Enterprise |

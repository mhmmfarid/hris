# Business Requirements Document (BRD): HRIS SaaS Multi-Tenant

| Atribut | Keterangan |
|---|---|
| Versi | 1.0 (draft untuk validasi) |
| Tanggal | 22 Desember 2026 |
| Sumber | Blueprint HRIS SaaS v1.0 |
| Dokumen turunan | PRD v1.0, SRS v1.0 |

> **Konvensi:** tanda **[Usulan]** berarti angka atau keputusan tambahan yang tidak ada di blueprint. Semua harga, target, dan jadwal adalah hipotesis yang perlu divalidasi.

## 1. Executive Summary

Produk ini adalah HRIS berbasis SaaS untuk UKM dan perusahaan menengah dengan 50–500 karyawan. Satu platform melayani banyak perusahaan (tenant) dengan pemisahan data yang ketat.

MVP mencakup fondasi SaaS, Core HR, Attendance, Leave & Approval, serta Reporting dasar. Pendekatan teknisnya modular monolith. Proyek dirancang sebagai portofolio yang dapat didemokan dan berpotensi diuji bersama perusahaan pilot.

**Visi:** menjadi platform operasional HR yang praktis, aman, dan mudah digunakan untuk mengurangi administrasi manual, menjaga konsistensi data karyawan, dan mendukung keputusan SDM.

## 2. Latar Belakang Bisnis

Perusahaan pada segmen ini sudah memiliki administrasi HR rutin, tetapi banyak yang diperkirakan masih mengandalkan spreadsheet, chat, dan dokumen terpisah. Akibatnya data tidak sinkron, persetujuan tidak berjejak, dan laporan lambat disiapkan. Dugaan ini harus dibuktikan melalui wawancara dengan 8–12 calon pengguna.

## 3. Problem Statement

> HR di perusahaan 50–500 karyawan kesulitan menjaga satu data karyawan yang akurat serta memproses kehadiran dan cuti secara konsisten, karena data dan persetujuan tersebar di banyak media tanpa jejak yang dapat diaudit.

| ID | Masalah | Terdampak | Dampak bisnis |
|---|---|---|---|
| PS-01 | Data karyawan tersebar dan tidak sinkron | HR | Kerja ganda, salah data |
| PS-02 | Cuti dan koreksi absensi lewat chat | HR, Manager, Karyawan | Sengketa, status tidak jelas |
| PS-03 | Rekap kehadiran dan laporan manual | HR | Waktu terbuang, rawan salah hitung |
| PS-04 | Status kontrak, dokumen, dan jabatan sulit dipantau | HR, Manajemen | Kontrak terlewat |
| PS-05 | Manager tidak punya ringkasan tim | Manager | Keputusan lambat |

## 4. Proposed Value Proposition

**“Operasional HR yang terpusat dan mudah dijalankan, mulai dari data karyawan, kehadiran, cuti, sampai laporan.”**

| Persona | Nilai | Masalah terjawab |
|---|---|---|
| HR/Admin | Satu sumber data, pekerjaan berulang berkurang | PS-01, 03, 04 |
| Manager | Approval terstruktur dan visibilitas tim | PS-02, 05 |
| Karyawan | Self-service dengan status yang jelas | PS-02 |
| Platform Admin | Kontrol tenant, paket, dan dukungan | Operasional SaaS |

## 5. Tujuan Bisnis dan KPI

### 5.1 Tujuan

| ID | Tujuan |
|---|---|
| BO-01 | Memusatkan data karyawan sebagai single source of truth |
| BO-02 | Mendigitalkan kehadiran, cuti, dan persetujuan dengan jejak audit |
| BO-03 | Mempercepat penyediaan laporan HR |
| BO-04 | Menjamin isolasi data antarperusahaan |
| BO-05 | Memvalidasi minat bayar terhadap model langganan |

### 5.2 KPI / Success Metrics [Usulan]

| KPI | Cara ukur | Target awal | Tujuan |
|---|---|---|---|
| Kelengkapan data karyawan | Profil aktif dengan field wajib lengkap / total | ≥ 95% | BO-01 |
| Waktu onboarding tenant | Registrasi sampai karyawan pertama diundang | Median ≤ 1 hari kerja | BO-01 |
| Adopsi check-in | Check-in tercatat / hari kerja terjadwal | ≥ 85% | BO-02 |
| Cuti melalui sistem | Cuti di sistem / seluruh cuti pilot | ≥ 90% | BO-02 |
| Waktu keputusan cuti | Pengajuan sampai keputusan | Median ≤ 24 jam kerja | BO-02 |
| Waktu rekap bulanan | Dibandingkan baseline sebelum pilot | Turun ≥ 50% | BO-03 |
| Insiden lintas tenant | Temuan uji dan produksi | 0 | BO-04 |
| Minat bayar | Pilot yang bersedia lanjut berbayar | ≥ 1 dari 2–3 | BO-05 |

Baseline waktu rekap dan waktu keputusan harus dicatat sebelum pilot dimulai.

## 6. Stakeholder dan Persona

### 6.1 Stakeholder

| Stakeholder | Kepentingan | Keterlibatan |
|---|---|---|
| Product owner / developer | Arah produk, kualitas, portofolio | Pengambil keputusan |
| Owner / pimpinan perusahaan pelanggan | Biaya, efisiensi, kepatuhan | Sponsor pembelian |
| HR/Admin | Operasional harian | Pengguna utama, penguji UAT |
| Manager | Persetujuan dan tim | Pengguna, penguji |
| Karyawan | Pengajuan dan data pribadi | Pengguna mayoritas |
| Platform Admin | Tenant dan dukungan | Pengelola SaaS |

### 6.2 Persona (ilustratif, perlu divalidasi)

| Persona | Profil | Tujuan | Frustrasi | Kriteria puas |
|---|---|---|---|---|
| Rina, HR/Admin | Mengelola ±150 karyawan | Data rapi, rekap cepat | Menggabungkan banyak spreadsheet | Rekap tersedia tanpa olah ulang |
| Budi, Manager | Memimpin 12 orang | Memutuskan cuti cepat | Permintaan tercecer di chat | Semua pending di satu tempat |
| Sari, Karyawan | Bekerja di kantor, akses lewat ponsel | Tahu saldo dan status | Harus bertanya ke HR | Mengajukan cuti dalam < 2 menit |
| Dimas, Platform Admin | Operator SaaS | Memantau tenant | Status langganan tidak jelas | Kontrol tanpa membuka data HR |

## 7. Ruang Lingkup

### 7.1 In-Scope MVP

| Area | Cakupan | Prioritas |
|---|---|---|
| Fondasi SaaS | Onboarding tenant, autentikasi, membership, RBAC, tenant context, audit | P0 |
| Core HR | Departemen, jabatan, lokasi, profil, status kerja, kontrak dan dokumen dasar, histori | P0 |
| Attendance | Jadwal/shift dasar, check-in/out, koreksi, rekap, kunci periode | P0 |
| Leave & Approval | Jenis cuti, saldo, pengajuan, persetujuan satu tingkat | P0 |
| Reporting | Dashboard, laporan karyawan/kehadiran/cuti, ekspor CSV | P0 |
| Notifikasi dasar | Status pengajuan dan permintaan persetujuan | P1 |
| Paket tenant | Penetapan paket, kuota, dan status secara manual | P1 |

### 7.2 Out-of-Scope / Fase Lanjut

| Item | Alasan ditunda | Syarat masuk roadmap |
|---|---|---|
| Payroll | Aturan kompleks dan berisiko tinggi | Divalidasi praktisi; alur Core HR dan Attendance stabil |
| Recruitment | Bukan bagian dari masalah inti | Permintaan terbukti dari pilot |
| Performance | Proses berbeda antarperusahaan | Permintaan terbukti dari pilot |
| Billing otomatis dan payment gateway | Belum perlu untuk validasi | Ada pelanggan bersedia membayar |
| Integrasi biometrik | Ketergantungan perangkat | Kebutuhan pelanggan terverifikasi |
| Aplikasi mobile native | Web responsif cukup untuk MVP | Data penggunaan menunjukkan kebutuhan |
| GPS geofencing / QR dinamis | Fitur unggulan opsional | Setelah check-in dasar stabil |

## 8. Model Bisnis dan Monetisasi

Pendapatan berasal dari langganan bulanan atau tahunan.

| Paket | Batas | Fitur | Harga hipotesis | Per karyawan saat kuota penuh |
|---|---|---|---|---|
| Starter | ≤ 50 karyawan | Core HR, cuti, kehadiran dasar | Rp199.000/bulan | Rp3.980 |
| Business | ≤ 200 karyawan | Approval lanjutan, laporan, integrasi terbatas | Rp499.000/bulan | Rp2.495 |
| Enterprise | Khusus | SLA, integrasi, opsi isolasi data | Penawaran khusus | Sesuai kontrak |

**Catatan paket:**
- Perusahaan dengan 201–500 karyawan termasuk target pasar, tetapi otomatis masuk Enterprise. Pertimbangkan paket antara atau biaya tambahan per karyawan.
- “Approval lanjutan” dan “integrasi terbatas” belum termasuk MVP, sehingga jangan dijanjikan ke pilot.

### 8.1 Unit Economics yang Perlu Divalidasi

| Komponen | Yang diukur |
|---|---|
| Cloud (compute, database, backup) | Biaya per tenant aktif per bulan |
| Object storage dan bandwidth | GB per tenant |
| Email dan queue | Volume notifikasi per karyawan |
| Payment gateway | Biaya per transaksi |
| Support dan onboarding | Jam per tenant × biaya per jam |
| Pajak | Perlakuan PPN dan pajak penghasilan (konsultasikan) |
| Akuisisi | Customer Acquisition Cost (CAC) |
| Retensi | Churn bulanan dan umur pelanggan |

Rumus kerja:
- **Gross margin** = (pendapatan − biaya layanan langsung) / pendapatan
- **CAC payback (bulan)** = CAC / (pendapatan bulanan per tenant × gross margin)
- **LTV** = pendapatan bulanan per tenant × gross margin / churn bulanan

### 8.2 Keputusan Bisnis Terbuka

1. Penagihan berdasarkan karyawan aktif, jumlah akun, atau paket tetap?
2. Aturan grace period, downgrade, suspend, pembatalan, dan ekspor data?
3. Payroll sebagai add-on atau bagian paket tinggi?
4. Ada trial atau onboarding berbayar?

## 9. Risiko dan Mitigasi

| ID | Risiko | Kemungkinan [Usulan] | Dampak | Mitigasi |
|---|---|---|---|---|
| R-01 | Kebocoran data lintas tenant | Sedang | Sangat tinggi | Tenant scope terpusat, constraint, uji negatif, review file dan job |
| R-02 | Aturan absensi berbeda-beda | Tinggi | Tinggi | Konfigurasi per tenant/lokasi, dokumentasi edge case |
| R-03 | Scope melebar | Tinggi | Tinggi | Kunci MVP, perubahan lewat daftar prioritas |
| R-04 | Data tidak konsisten | Sedang | Tinggi | Transaksi, constraint, histori, idempotency, rekonsiliasi |
| R-05 | Aturan payroll keliru | Rendah di MVP | Tinggi | Tunda payroll; validasi praktisi |
| R-06 | Adopsi rendah | Sedang | Sedang | Uji usability, onboarding singkat |
| R-07 | Biaya SaaS naik | Sedang | Sedang | Pantau biaya per tenant |
| R-08 | Ketidakpatuhan perlindungan data pribadi (UU No. 27/2022) | Sedang | Tinggi | Minimalkan data, retensi jelas, konsultasi hukum |
| R-09 | Kapasitas developer terbatas | Tinggi | Tinggi | Prioritaskan P0, pangkas P1 lebih dulu |

## 10. Asumsi dan Batasan

### 10.1 Asumsi
- Calon pelanggan bersedia memakai sistem cloud.
- Karyawan memiliki akses ke ponsel atau komputer berinternet.
- Persetujuan satu tingkat cukup untuk MVP. **[Usulan]**
- Bahasa antarmuka adalah Bahasa Indonesia.

### 10.2 Batasan
- Tim kecil; estimasi 24 minggu. Untuk developer tunggal, jadwal perlu dihitung ulang.
- Arsitektur modular monolith.
- Stack rekomendasi: Next.js, Laravel, PostgreSQL, Redis, object storage S3-compatible.
- Demo portofolio hanya memakai data fiktif.

## 11. Roadmap

| Minggu | Fokus | Deliverable |
|---|---|---|
| 1–3 | Discovery | Wawancara, persona, scope |
| 4–5 | Product & UX | PRD, user flow, wireframe, ERD |
| 6–8 | Fondasi SaaS | Auth, tenant, RBAC, audit, uji isolasi |
| 9–12 | Core HR | Organisasi, karyawan, kontrak, dokumen |
| 13–16 | Operasional | Shift, absensi, cuti, approval, notifikasi |
| 17–18 | Reporting & QA | Dashboard, ekspor, E2E, security review, UAT |
| 19–21 | Advanced pilot | Validasi kebutuhan lanjutan |
| 22–24 | Peluncuran | Pilot, dokumentasi, monitoring |

## 12. Kriteria Sukses Peluncuran

### 12.1 Portfolio Demo
- [ ] Aplikasi dapat diakses online dengan minimal 2 tenant berisi data fiktif.
- [ ] Alur onboarding → karyawan → check-in → cuti → approval → laporan berjalan utuh.
- [ ] Akun demo tersedia untuk setiap role.
- [ ] Uji lintas tenant lulus 100% dan dapat ditunjukkan.
- [ ] CI hijau; README berisi arsitektur, ERD, dan cara menjalankan.

### 12.2 Pilot
- [ ] 2–3 perusahaan pilot aktif minimal 4 minggu. **[Usulan durasi]**
- [ ] Tidak ada bug kritis terbuka dan tidak ada insiden lintas tenant.
- [ ] Restore backup berhasil diuji.
- [ ] KPI bagian 5.2 terukur dibandingkan baseline.
- [ ] Ada persetujuan pemrosesan data dan kanal dukungan.

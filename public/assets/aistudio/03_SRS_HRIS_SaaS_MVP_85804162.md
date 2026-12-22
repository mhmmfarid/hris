# Software Requirements Specification (SRS): HRIS SaaS Multi-Tenant MVP

| Atribut | Keterangan |
|---|---|
| Versi | 1.0 |
| Tanggal | 22 Desember 2026 |
| Referensi | Blueprint v1.0, BRD v1.0, PRD v1.0 |

> “Harus” berarti wajib dan dapat diuji. **[Usulan]** menandai nilai default tambahan yang perlu dikonfirmasi.

## 1. Pendahuluan

### 1.1 Tujuan
Menjadi acuan implementasi dan pengujian bagi developer dan QA.

### 1.2 Ruang Lingkup
Web app multi-tenant: fondasi SaaS, Core HR, Attendance, Leave & Approval, Reporting dasar. Payroll, Recruitment, dan Performance tidak diimplementasikan.

### 1.3 Definisi

| Istilah | Definisi |
|---|---|
| Tenant | Satu perusahaan pelanggan dengan data terisolasi |
| User | Identitas login, email unik global |
| Membership | Relasi user dengan tenant, beserta status dan role |
| Employee | Profil kepegawaian dalam satu tenant; dapat tanpa akun |
| RBAC | Kontrol akses berdasarkan role |
| Tenant context | Tenant aktif pada request/job, diverifikasi server |
| Single Source of Truth | Data karyawan hanya dikelola di Core HR dan dirujuk modul lain |
| Work date | Tanggal mulai shift menurut zona waktu lokasi |
| Soft-deactivate | Menonaktifkan tanpa menghapus data |

## 2. Deskripsi Umum

### 2.1 Arsitektur

```mermaid
flowchart TB
  U[Browser] --> W[Next.js + TypeScript]
  W -->|REST /api/v1| A[Laravel Modular Monolith]
  A --> P[(PostgreSQL)]
  A --> R[(Redis: cache dan queue)]
  A --> S[(Object storage privat)]
  R --> Q[Queue worker dan scheduler] --> P
  Q --> E[Email]
```

Modul backend: `Identity`, `Tenancy`, `Organization`, `Employee`, `Attendance`, `Leave`, `Reporting`, `Notification`, `Audit`, `Platform`. Modul saling berkomunikasi lewat service/interface, tidak menulis langsung ke tabel modul lain.

### 2.2 Karakteristik Pengguna

| Role | Kode | Cakupan data |
|---|---|---|
| Platform Admin | `platform_admin` | Metadata tenant; **tanpa** akses data HR |
| Tenant Admin | `tenant_admin` | Seluruh data tenant |
| HR | `hr` | Data HR tenant |
| Manager | `manager` | Bawahan langsung |
| Employee | `employee` | Data sendiri |

### 2.3 Batasan Teknis
- Stack: Next.js, TypeScript, Tailwind, shadcn/ui; Laravel REST API; PostgreSQL; Redis; storage S3-compatible; Sanctum (cookie session); Pest; Playwright; Docker, Nginx, GitHub Actions.
- Shared database dan shared schema dengan `tenant_id`.
- Frontend dan API berada di bawah domain induk yang sama agar session cookie dan CSRF bekerja.
- RLS PostgreSQL bersifat opsional sebagai lapisan tambahan, bukan pengganti otorisasi.
- Browser modern: dua versi terakhir Chrome, Edge, Firefox, Safari.

### 2.4 Konvensi API

| Aspek | Ketentuan |
|---|---|
| Base path | `/api/v1` |
| Format | JSON; timestamp ISO 8601 UTC |
| ID | UUID |
| Pagination | `page`, `per_page` (default 20, maks 100) |
| Idempotency | Header `Idempotency-Key` untuk check-in/out dan pengajuan |
| Error | `{"error":{"code","message","details","request_id"}}` |

| HTTP | Penggunaan |
|---|---|
| 401 | Belum autentikasi |
| 403 | Role tidak berhak atas aksi |
| 404 | Tidak ada, **atau milik tenant lain / di luar cakupan data** |
| 409 | Konflik status atau duplikasi |
| 422 | Validasi input |
| 429 | Rate limit |

## 3. Kebutuhan Fungsional

### FR-001 Registrasi dan Pembuatan Tenant (Must)

| Aspek | Spesifikasi |
|---|---|
| Endpoint | `POST /auth/register`, `POST /auth/verify-email` |
| Input | `name`, `company_name`, `email`, `password`, `timezone` |
| Proses | Buat user dan tenant berstatus `pending_verification`; kirim token; saat verifikasi, aktifkan tenant dan buat membership `tenant_admin` dalam satu transaksi |
| Validasi | Email valid dan unik (case-insensitive); password ≥ 10 karakter; timezone IANA valid; slug unik; token berlaku 24 jam **[Usulan]** |
| Output | 202 dengan pesan generik; setelah verifikasi, tenant aktif |
| Error/Edge | Email terdaftar: respons tetap 202 dan kirim email pemberitahuan; token kedaluwarsa: 422 `TOKEN_EXPIRED` dan bisa kirim ulang; klik ganda tidak membuat tenant ganda |

### FR-002 Autentikasi dan Sesi (Must)

| Aspek | Spesifikasi |
|---|---|
| Endpoint | `POST /auth/login`, `/auth/logout`, `/auth/forgot-password`, `/auth/reset-password`, `GET /me` |
| Input | `email`, `password` |
| Proses | Verifikasi hash; regenerasi session ID; pilih tenant aktif dari membership |
| Validasi | Maks 5 percobaan/menit per email+IP; idle timeout 8 jam **[Usulan]**; reset token sekali pakai 60 menit |
| Output | Session cookie `HttpOnly`, `Secure`, `SameSite=Lax`; profil, role, daftar tenant |
| Error/Edge | Kredensial salah: 401 pesan generik; membership nonaktif: 403; reset password mencabut seluruh sesi |

### FR-003 Membership dan Role (Must)

| Aspek | Spesifikasi |
|---|---|
| Endpoint | `POST /invitations`, `POST /invitations/accept`, `PATCH /memberships/{id}`, `POST /me/active-tenant` |
| Input | `email`, `roles[]`, `employee_id` opsional |
| Proses | Buat undangan (token di-hash, 72 jam); saat diterima, buat/hubungkan user dan membership |
| Validasi | Hanya `tenant_admin`; unik `(tenant_id,user_id)`; tenant minimal punya satu `tenant_admin` aktif |
| Output | Membership dan audit entry |
| Error/Edge | Token terpakai/kedaluwarsa: 422; menghapus admin terakhir: 409 `LAST_ADMIN`; role berubah berlaku pada request berikutnya |

### FR-004 Departemen, Jabatan, Lokasi (Must)

| Aspek | Spesifikasi |
|---|---|
| Endpoint | CRUD `/departments`, `/positions`, `/locations` |
| Input | Departemen: `name`, `parent_id?`; Jabatan: `name`, `department_id`, `grade?`; Lokasi: `name`, `address`, `timezone` |
| Proses | Simpan dalam tenant context |
| Validasi | Nama unik per tenant (jabatan per departemen); parent tidak boleh membentuk siklus; timezone IANA |
| Output | Resource |
| Error/Edge | Masih dipakai: 409 `IN_USE`, hanya dapat diarsipkan setelah dipindahkan |

### FR-005 Profil dan Status Karyawan (Must)

| Aspek | Spesifikasi |
|---|---|
| Endpoint | `GET/POST /employees`, `GET/PATCH /employees/{id}`, `POST /employees/{id}/offboard` |
| Input | `employee_no`, `full_name`, `work_email?`, `phone?`, `join_date`, `department_id`, `position_id`, `location_id`, `manager_id?`, `employment_status` (`probation`, `contract`, `permanent`, `offboarded`) |
| Proses | Simpan profil; perubahan penempatan/status membuat `employee_histories` dengan `effective_date` |
| Validasi | `employee_no` unik per tenant; semua referensi satu tenant; manager bukan diri sendiri dan tidak siklik |
| Output | Profil, daftar berpaginasi dengan cari/filter/sort |
| Error/Edge | Duplikat: 409; offboarding mengikuti BR-05; tanggal efektif masa depan diterapkan scheduler |

### FR-006 Kontrak dan Dokumen (Should)

| Aspek | Spesifikasi |
|---|---|
| Endpoint | `/employees/{id}/contracts`, `/employees/{id}/documents`, `GET /documents/{id}/download` |
| Input | Kontrak: `type`, `start_date`, `end_date?`; Dokumen: `category`, file, `visible_to_employee` |
| Proses | Simpan di `tenants/{tenant_id}/employees/{employee_id}/{uuid}`; unduh lewat otorisasi lalu signed URL 5 menit |
| Validasi | PDF/JPG/PNG, cek MIME dari isi, ≤ 5 MB; `end_date ≥ start_date`; kontrak aktif tidak tumpang tindih |
| Output | Metadata; signed URL |
| Error/Edge | Tipe/ukuran salah: 422; storage gagal: metadata tidak disimpan; akses tak berhak: 404 |

### FR-007 Jadwal, Shift, Kalender (Must)

| Aspek | Spesifikasi |
|---|---|
| Endpoint | CRUD `/shifts`, `/holidays`, `POST /shift-assignments` |
| Input | `name`, `start_time`, `end_time`, `break_minutes`, `late_tolerance_minutes`, `working_days[]`, `employee_ids[]`, `effective_from`, `effective_to?` |
| Proses | Tetapkan shift per karyawan dengan periode efektif |
| Validasi | Penugasan tidak tumpang tindih; toleransi default 10 menit **[Usulan]**; `end_time < start_time` berarti lintas hari |
| Output | Jadwal efektif per karyawan per tanggal |
| Error/Edge | Tumpang tindih: 409; perubahan shift tidak mengubah record lama (record menyimpan snapshot shift) |

### FR-008 Check-in dan Check-out (Must)

| Aspek | Spesifikasi |
|---|---|
| Endpoint | `POST /attendance/check-in`, `/attendance/check-out`, `GET /attendance` |
| Input | Tanpa timestamp dari klien; `Idempotency-Key` |
| Proses | Tentukan work date dan shift; simpan `now()` UTC, `source=web`, IP, user agent |
| Validasi | PRD bagian 6.1; jendela mulai 120 menit sebelum shift sampai shift selesai **[Usulan]** |
| Kalkulasi | Jika `check_in > start + tolerance` maka `late_minutes = check_in − start`, selain itu 0. `worked_minutes = max(0, check_out − check_in − break_minutes)` |
| Output | Record dengan status `present`, `late`, `incomplete`, `absent`, `leave` |
| Error/Edge | Duplikat: 409 `ALREADY_CHECKED_IN`; tanpa shift: 422 `NO_SHIFT`; sedang cuti: 409 `ON_LEAVE`; tanpa check-out setelah shift selesai + 4 jam: `incomplete` **[Usulan]** |

### FR-009 Koreksi dan Periode Kehadiran (Must)

| Aspek | Spesifikasi |
|---|---|
| Endpoint | `POST /attendance-corrections`, `/{id}/approve`, `/{id}/reject`, `/{id}/cancel`, `POST /attendance-periods/{id}/lock` dan `/reopen` |
| Input | `work_date`, `requested_check_in?`, `requested_check_out?`, `reason`, lampiran opsional |
| Proses | Status `pending`; saat disetujui, simpan nilai lama, terapkan nilai baru, hitung ulang dalam transaksi |
| Validasi | Minimal satu waktu; `check_out > check_in`; satu koreksi `pending` per karyawan per tanggal; periode belum final; bukan self-approval; catatan wajib saat menolak |
| Output | Status koreksi, histori, notifikasi |
| Error/Edge | Periode final: 409 `PERIOD_LOCKED`; sudah diputuskan: 409 `ALREADY_DECIDED`; kunci ditolak jika ada `pending`; reopen wajib beralasan |

### FR-010 Pengajuan Cuti dan Saldo (Must)

| Aspek | Spesifikasi |
|---|---|
| Endpoint | CRUD `/leave-types`, `POST /leave-balances/adjustments`, `GET /leave-balances`, `POST /leave-requests`, `/{id}/cancel` |
| Input | `leave_type_id`, `start_date`, `end_date`, `reason`, lampiran opsional |
| Proses | Hitung hari kerja di luar libur; kunci baris saldo; reservasi; tentukan approver |
| Validasi | `end ≥ start`; hari kerja > 0; `available = entitled + adjustment − used − pending` harus ≥ hari diminta; tidak tumpang tindih dengan `pending`/`approved`; lintas tahun harus dipecah **[Usulan]** |
| Output | Request `pending` dan saldo terbaru |
| Error/Edge | `INSUFFICIENT_BALANCE` (422), `LEAVE_OVERLAP` (409); tanpa atasan aktif, approver = HR |

### FR-011 Persetujuan Cuti (Must)

| Aspek | Spesifikasi |
|---|---|
| Endpoint | `GET /approvals`, `POST /leave-requests/{id}/approve` dan `/reject` |
| Input | `note` (wajib saat menolak) |
| Proses | Transaksi: lock request dan saldo, cek status, ubah status, pindahkan `pending` ke `used` atau lepaskan, tandai kalender, tulis audit |
| Validasi | Approver = atasan langsung, HR, atau Tenant Admin; bukan diri sendiri |
| Output | `approved`/`rejected`; notifikasi setelah commit |
| Error/Edge | Keputusan ganda: 409 `ALREADY_DECIDED`; di luar kewenangan: 404; kegagalan sebagian di-rollback penuh |

### FR-012 Dashboard, Laporan, Ekspor (Must)

| Aspek | Spesifikasi |
|---|---|
| Endpoint | `GET /dashboard`, `/reports/{employees\|attendance\|leave}`, `POST /exports`, `GET /exports/{id}` |
| Input | Periode, departemen, lokasi, status |
| Proses | Query sesuai cakupan role; ekspor CSV lewat queue |
| Validasi | Rentang maks 12 bulan; job membawa `tenant_id` dan memeriksa ulang otorisasi |
| Output | Kartu ringkasan; tabel; file berlaku 24 jam |
| Error/Edge | Data kosong: CSV berisi header; job gagal: status `failed`, bisa diulang; sel diawali `= + - @` di-escape (CSV injection) |

### FR-013 Audit Log (Must)

| Aspek | Spesifikasi |
|---|---|
| Input | Peristiwa: login/gagal login, perubahan role, CRUD karyawan, dokumen (unggah/unduh), keputusan, penyesuaian saldo, lock/reopen, ekspor, status tenant |
| Proses | Simpan `tenant_id`, `actor_id`, `action`, `subject_type/id`, `metadata` (before/after), IP, `created_at` |
| Validasi | Append-only; tidak ada endpoint ubah/hapus; password, token, dan data rahasia tidak dicatat |
| Output | `GET /audit-logs` untuk Tenant Admin dengan filter |
| Error/Edge | Audit aksi kritis ditulis dalam transaksi yang sama; jika gagal, aksi dibatalkan |

### FR-014 Notifikasi (Should)

| Aspek | Spesifikasi |
|---|---|
| Input | Event pengajuan, keputusan, pembatalan, ekspor selesai |
| Proses | Dikirim lewat queue setelah commit: in-app dan email |
| Validasi | Penerima anggota aktif tenant yang sama; email tanpa data sensitif |
| Output | `GET /notifications`, `POST /notifications/{id}/read` |
| Error/Edge | Retry 3 kali dengan backoff; kegagalan email tidak membatalkan transaksi; job idempoten |

### FR-015 Paket dan Status Langganan (Should)

| Aspek | Spesifikasi |
|---|---|
| Endpoint | `GET /platform/tenants`, `PATCH /platform/tenants/{id}/subscription` |
| Input | `plan` (`starter`, `business`, `enterprise`), `status` (`trial`, `active`, `suspended`, `cancelled`), `employee_limit` |
| Proses | Diatur manual oleh Platform Admin; billing otomatis di luar MVP |
| Validasi | Guard platform terpisah; kuota dihitung dari karyawan non-offboarded |
| Output | Status dan penggunaan kuota |
| Error/Edge | Kuota penuh: 409 `QUOTA_EXCEEDED`; downgrade di bawah jumlah saat ini tidak menghapus data, hanya memblokir penambahan; `suspended`: API operasional 403 `TENANT_SUSPENDED` |

### FR-016 Payroll, Recruitment, Performance (Later)

| Aspek | Spesifikasi |
|---|---|
| Input / Proses / Output | Tidak diimplementasikan di MVP |
| Batasan desain | Modul lanjutan membaca data karyawan, kehadiran, dan cuti lewat service; payroll final kelak memakai snapshot; koreksi lewat adjustment baru |
| Validasi (testable) | Tidak ada route atau menu aktif untuk ketiga modul |
| Error/Edge | Akses ke path terkait menghasilkan 404 |

## 4. Aturan Bisnis Kritis

| ID | Aturan |
|---|---|
| BR-01 | Timestamp disimpan sebagai `timestamptz` UTC. Interpretasi memakai timezone lokasi; jika kosong, timezone tenant |
| BR-02 | Tanggal cuti dan work date disimpan sebagai `date`, tidak dikonversi antar zona waktu |
| BR-03 | Approval, penolakan, pembatalan cuti, dan perubahan saldo bersifat atomik dengan `SELECT ... FOR UPDATE` |
| BR-04 | Saldo tersedia tidak boleh negatif; setiap perubahan tercatat di ledger |
| BR-05 | Offboarding: status `offboarded`, membership nonaktif, sesi dan undangan dicabut, request `pending` dibatalkan, cuti disetujui di masa depan dibatalkan, bawahan dipindahkan, data tidak dihapus |
| BR-06 | Self-approval dilarang untuk semua role |
| BR-07 | `tenant_id` dari klien diabaikan atau ditolak |
| BR-08 | Data yang berubah seiring waktu disimpan sebagai histori bertanggal efektif |

### 4.1 Unique Constraint dan Integritas

| Tabel | Constraint |
|---|---|
| `users` | `UNIQUE (lower(email))` |
| `tenants` | `UNIQUE (slug)` |
| `tenant_memberships` | `UNIQUE (tenant_id, user_id)` |
| `departments` | `UNIQUE (tenant_id, lower(name))` |
| `positions` | `UNIQUE (tenant_id, department_id, lower(name))` |
| `employees` | `UNIQUE (tenant_id, employee_no)`; `UNIQUE (tenant_id, user_id) WHERE user_id IS NOT NULL` |
| `attendance_records` | `UNIQUE (tenant_id, employee_id, work_date)` |
| `leave_balances` | `UNIQUE (tenant_id, employee_id, leave_type_id, period_year)` |
| `leave_requests` | Exclusion constraint (`btree_gist`) pada tenant, karyawan, dan rentang tanggal untuk status `pending`/`approved` |

Setiap tabel tenant-scoped harus memiliki `UNIQUE (tenant_id, id)` dan relasi memakai composite FK, misalnya `(tenant_id, department_id) → departments(tenant_id, id)`.

### 4.2 Model Data Inti

`tenants`, `users`, `tenant_memberships`, `membership_roles`, `invitations`, `locations`, `departments`, `positions`, `employees`, `employee_histories`, `employee_contracts`, `employee_documents`, `shifts`, `shift_assignments`, `holidays`, `attendance_records`, `attendance_corrections`, `attendance_periods`, `leave_types`, `leave_balances`, `leave_ledger_entries`, `leave_requests`, `export_jobs`, `notifications`, `audit_logs`.

## 5. Kebutuhan Nonfungsional

| ID | Aspek | Kebutuhan terukur | Cara uji |
|---|---|---|---|
| NFR-01 | Security | TLS 1.2+; password bcrypt/argon2id; CSRF; rate limit; otorisasi server-side di 100% endpoint terproteksi | Feature test, scan konfigurasi |
| NFR-02 | Dependensi | 0 kerentanan high/critical yang diketahui saat rilis | `composer audit`, `npm audit` |
| NFR-03 | Tenant isolation | 100% endpoint, job, ekspor, dan unduhan tenant-scoped punya uji negatif; 0 kebocoran | Pest suite wajib di CI |
| NFR-04 | Performance | p95 API baca/tulis sederhana < 500 ms pada 50 pengguna konkuren **[Usulan]**, dataset 20 tenant, salah satunya 500 karyawan dengan 1 tahun absensi; error < 1% | k6 |
| NFR-05 | Ekspor | Rekap 500 karyawan × 12 bulan selesai ≤ 60 detik **[Usulan]** | Uji beban |
| NFR-06 | Capacity | 500 akun/karyawan per tenant; lonjakan check-in 500 dalam 10 menit tanpa duplikasi | k6 |
| NFR-07 | Availability | 99,5% per bulan; RPO ≤ 24 jam; RTO ≤ 4 jam **[Usulan]** | Monitoring, restore drill |
| NFR-08 | Backup | Harian, retensi 14 hari, restore diuji sebelum pilot dan tiap triwulan | Laporan drill |
| NFR-09 | Maintainability | Coverage modul domain ≥ 70%; lint dan static analysis lulus; migrasi lewat version control; OpenAPI diperbarui | Gate CI |
| NFR-10 | Auditability | 100% peristiwa FR-013 tercatat | Feature test |
| NFR-11 | Observability | Log terstruktur dengan `request_id` dan `tenant_id`; alert jika error 5xx > 2% selama 5 menit | Uji alert |
| NFR-12 | Usability/Aksesibilitas | Layar 360 px tanpa scroll halaman horizontal; kontras WCAG AA; alur utama bisa dengan keyboard | Playwright, axe |

### 5.1 Penegakan Tenant Isolation
1. Middleware menetapkan tenant context dari session dan memverifikasi membership tiap request.
2. Global scope pada model tenant-scoped; query tanpa context gagal (fail closed).
3. Job menyimpan `tenant_id`, menetapkan context saat mulai, dan membersihkannya saat selesai.
4. Key cache dan path file diawali `tenant_id`.
5. Penggunaan `withoutGlobalScope` hanya di modul Platform dan ditinjau.

## 6. Acceptance Criteria Pengujian

### 6.1 Fungsional

| Test ID | FR | Skenario | Hasil diharapkan | Alat |
|---|---|---|---|---|
| AT-01 | 001 | Registrasi dan verifikasi | Tenant aktif, satu Tenant Admin | Playwright |
| AT-02 | 002 | 6 kali login salah dalam 1 menit | Percobaan ke-6 dibalas 429 | Pest |
| AT-03 | 003 | Nonaktifkan admin terakhir | 409 `LAST_ADMIN` | Pest |
| AT-04 | 004 | Departemen duplikat | 409 | Pest |
| AT-05 | 005 | `employee_no` sama di tenant sama / beda | 409 / berhasil | Pest |
| AT-06 | 006 | Unggah file berekstensi .pdf berisi executable | 422 | Pest |
| AT-07 | 007 | Penugasan shift tumpang tindih | 409 | Pest |
| AT-08 | 008 | Shift 09.00, toleransi 10: check-in 09.10 dan 09.11 | `present` 0 menit; `late` 11 menit | Pest |
| AT-09 | 008 | Shift 22.00–06.00, check-out 06.05 | Masuk work date hari mulai | Pest |
| AT-10 | 008 | Dua check-in paralel | Tepat satu record | Pest/k6 |
| AT-11 | 009 | Koreksi pada periode final | 409 `PERIOD_LOCKED` | Pest |
| AT-12 | 010 | Saldo 2, ajukan 3 hari | 422, saldo tetap | Pest |
| AT-13 | 010 | Jumat–Senin dengan jadwal Senin–Jumat | 2 hari | Pest |
| AT-14 | 011 | Dua approval bersamaan | Satu sukses, satu 409; saldo terpotong sekali | Pest |
| AT-15 | 011 | Error disimulasikan di tengah approval | Status dan saldo tidak berubah | Pest |
| AT-16 | 012 | Nama karyawan diawali `=` | Di-escape di CSV | Pest |
| AT-17 | 013 | Ubah role | Audit berisi before/after | Pest |
| AT-18 | 014 | Server email gagal | Approval tetap tersimpan, job di-retry | Pest |
| AT-19 | 015 | Kuota 50, tambah karyawan ke-51 | 409 `QUOTA_EXCEEDED` | Pest |
| AT-20 | 016 | Akses `/api/v1/payroll` | 404 | Pest |
| AT-21 | 005 | Offboard karyawan yang sedang login | Request berikutnya 401; data tetap ada | Pest |
| AT-22 | 008–011 | E2E: check-in → ajukan cuti → manager setujui di ponsel | Saldo dan status benar | Playwright |

### 6.2 Skenario Negatif Lintas Tenant (wajib lulus 100%)

| Test ID | Skenario (user tenant A terhadap data tenant B) | Hasil diharapkan |
|---|---|---|
| NT-01 | `GET /employees/{idB}` | 404 |
| NT-02 | `PATCH` atau `DELETE` resource B | 404, data tidak berubah |
| NT-03 | Daftar, pencarian, dashboard | Tidak memuat data B |
| NT-04 | Kirim `tenant_id=B` di body, query, atau header | Diabaikan/ditolak |
| NT-05 | Buat karyawan dengan `department_id` B | 422; constraint juga menolak di database |
| NT-06 | Unduh dokumen B | 404, tanpa signed URL |
| NT-07 | Approve cuti/koreksi B | 404 |
| NT-08 | Ekspor, atau unduh hasil ekspor B | Hanya data A / 404 |
| NT-09 | Dua job berurutan beda tenant pada worker sama | Context tidak bocor |
| NT-10 | Pindah active tenant tanpa membership | 403 |
| NT-11 | Platform Admin memanggil API data HR | 403 |

Dalam tenant yang sama, uji juga: Employee membaca data karyawan lain (404) dan Manager memutuskan cuti di luar timnya (404).

### 6.3 Kriteria Rilis
- Seluruh FR berprioritas Must lulus. FR Should yang ditunda dicatat.
- Seluruh NT lulus.
- Tidak ada bug kritis atau tinggi yang terbuka.
- NFR-04 terukur dan restore backup berhasil.

## 7. Traceability

| FR | User Story | Test |
|---|---|---|
| 001–003 | US-01–03 | AT-01–03, NT-10 |
| 004–006 | US-04–08 | AT-04–06, AT-21, NT-01–06 |
| 007–008 | US-09–11 | AT-07–10, AT-22 |
| 009 | US-12–14 | AT-11, NT-07 |
| 010–011 | US-15–18 | AT-12–15, AT-22, NT-07 |
| 012 | US-19–20 | AT-16, NT-03, NT-08 |
| 013 | Lintas fitur | AT-17 |
| 014 | US-21 | AT-18, NT-09 |
| 015 | US-22 | AT-19, NT-11 |
| 016 | Fase lanjut | AT-20 |

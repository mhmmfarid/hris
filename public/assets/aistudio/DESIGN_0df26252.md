# DESIGN.md: HRIS SaaS

Panduan wajib untuk semua pekerjaan frontend (Next.js, Tailwind, shadcn/ui). Jika kode bertentangan dengan dokumen ini, ikuti dokumen ini atau ubah dokumennya lebih dulu.

## 1. Arah Desain: "Buku Kerja yang Rapi"

Aplikasi ini dipakai setiap hari untuk memeriksa waktu, nama, dan keputusan. Tampilannya harus terasa seperti lembar kerja kantor yang tertata: padat tetapi lega dibaca, tenang, dengan warna biru tinta.

| Prinsip | Artinya di layar |
|---|---|
| Pekerjaan dulu | Beranda menampilkan hal yang harus diputuskan, bukan angka pajangan |
| Waktu adalah bentuk | Kehadiran ditampilkan sebagai garis waktu, bukan hanya teks jam |
| Warna berarti sesuatu | Warna dipakai untuk aksi dan status, bukan dekorasi |
| Satu hal menonjol | Hanya **Pita Waktu** yang ekspresif; sisanya disiplin |

## 2. Larangan Anti-Slop

| Jangan | Lakukan |
|---|---|
| Deretan 4 kartu statistik besar di atas dashboard | Antrean tindakan, angka ringkas dalam satu baris |
| Semua konten dibungkus kartu berbayang | Bagian dipisah oleh jarak dan garis 1px |
| Gradien, glassmorphism, blob, ilustrasi 3D | Permukaan datar |
| Satu radius untuk semua elemen | Radius sesuai hierarki (bagian 5) |
| Ikon berwarna di dalam kotak pastel | Ikon hanya jika membantu mengenali aksi |
| Label HURUF KAPITAL di atas setiap judul | Judul biasa dengan sentence case |
| Sapaan "Selamat pagi, Rina 👋" | Judul halaman yang menyebut isinya |
| Grafik tanpa keputusan yang didukung | Tabel atau daftar |
| Animasi fade-in pada setiap bagian | Gerak hanya sebagai respons aksi pengguna |
| Emoji sebagai ikon | Lucide, stroke 1.75 |
| Data palsu "John Doe", "Lorem ipsum" | Data contoh Indonesia yang masuk akal |

## 3. Warna

| Nama | Hex (terang) | Fungsi |
|---|---|---|
| Kertas | `#F6F7F9` | Latar aplikasi |
| Lembar | `#FFFFFF` | Area kerja, tabel, form |
| Tinta | `#17203A` | Teks utama |
| Pensil | `#56607A` | Teks sekunder |
| Garis | `#DDE1EA` | Pemisah |
| Biru Tinta | `#2F3E9E` | Aksi utama, tautan, menu aktif, fokus |

```css
:root {
  --background: #F6F7F9;
  --card: #FFFFFF;
  --foreground: #17203A;
  --muted-foreground: #56607A;
  --border: #DDE1EA;
  --input: #858EA3;
  --primary: #2F3E9E;
  --primary-foreground: #FFFFFF;
  --accent: #ECEEFA;
  --ring: #2F3E9E;
  --destructive: #A92B2B;
}
.dark {
  --background: #121623;
  --card: #191E2E;
  --foreground: #E8EAF2;
  --muted-foreground: #A6AEC4;
  --border: #2C3348;
  --input: #69738F;
  --primary: #A3AEF5;
  --primary-foreground: #121623;
  --accent: #252C48;
  --ring: #A3AEF5;
  --destructive: #F29B9B;
}
```

Mode gelap bersifat P1. Gunakan token sejak awal agar mudah ditambahkan.

### 3.1 Status

| Status | Teks / latar (terang) | Ikon |
|---|---|---|
| Draft, Dibatalkan | `#4D566B` / `#ECEEF3` | pensil, lingkaran dicoret |
| Menunggu, Terlambat | `#855000` / `#FFF1D1` | jam |
| Disetujui, Hadir | `#1B6B43` / `#E2F3E9` | centang |
| Ditolak, Alpa | `#A92B2B` / `#FCE8E8` | silang |
| Final | `#1F5A8A` / `#E2EFF9` | gembok |
| Tidak lengkap | `#8A3D12` / `#FDEADF` | tanda seru |
| Cuti | `#5B3A8C` / `#F0E9FA` | kalender |

Status selalu berupa **ikon + teks + warna**. Buat satu komponen `StatusBadge`; dilarang menulis warna status langsung di halaman.

## 4. Tipografi

Satu keluarga: **Source Sans 3** (via `next/font`), fallback `system-ui, sans-serif`. Terbaca baik pada tabel padat dan punya angka tabular.

| Token | Ukuran / tinggi baris | Bobot | Dipakai |
|---|---|---|---|
| `display` | 40 / 44 | 600 | Jam di layar check-in saja |
| `title` | 24 / 32 | 600 | Judul halaman |
| `section` | 18 / 26 | 600 | Judul bagian |
| `body` | 15 / 22 | 400 | Teks dan tabel |
| `label` | 14 / 20 | 600 | Label form, header tabel |
| `caption` | 13 / 18 | 400 | Keterangan |

- Jam, tanggal, saldo, dan nominal memakai `font-variant-numeric: tabular-nums`.
- Input di ponsel minimal 16px agar iOS tidak melakukan zoom.
- Format: `22 Des 2026`, `09.00 WIB`, `Rp499.000`.

## 5. Ruang, Bentuk, Kedalaman

- Skala jarak: 4, 8, 12, 16, 24, 32, 48.
- Radius: badge 4px, input dan tombol 6px, panel 8px, modal 12px.
- Bayangan hanya untuk elemen melayang (dropdown, modal, drawer).
- Tinggi baris tabel 44px; tinggi kontrol 36px desktop, 44px ponsel.
- Rata kiri untuk teks; rata kanan untuk angka dalam tabel.

## 6. Elemen Khas: Pita Waktu

Garis waktu horizontal yang membandingkan jadwal shift dengan kehadiran aktual.

```
           07    09          12   13              17    19
Jadwal           ├───────────┤░░░░├───────────────┤
Sari               ▓▓▓▓▓▓▓▓▓▓▓    ▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓    09.14 – 17.05
                 └┘ terlambat 14 mnt
```

| Bagian | Gaya |
|---|---|
| Jadwal shift | Garis luar `--input`, tanpa isi |
| Jam kerja aktual | Isi `--primary` |
| Keterlambatan | Arsir diagonal warna Menunggu |
| Istirahat | Celah |
| Belum check-out | Ujung putus-putus |

- Dipakai di: check-in karyawan, kehadiran tim, detail koreksi (data lama di atas, usulan di bawah).
- Selalu sertakan jam dalam teks dan `aria-label`.
- Skala waktu sama untuk semua baris agar bisa dibandingkan. Dukung shift lintas tengah malam.
- Tinggi pita 12px; tanpa animasi berulang.

## 7. Layout

### 7.1 Desktop

Sidebar 232px (latar Lembar, menu aktif berlatar `--accent`), konten maksimal 1200px, rata kiri.

```
┌──────────┬──────────────────────────────────────────────┐
│ PT Maju  │ Beranda                    Sel, 22 Des 2026  │
│          │ 128 hadir   6 terlambat   4 cuti             │
│ Beranda  ├───────────────────────────┬──────────────────┤
│ Karyawan │ Perlu keputusan (5)       │ Kontrak berakhir │
│ ...      │ Sari  Cuti 2 hr  [Tinjau] │ Andi    12 hari  │
│          │ Budi  Koreksi    [Tinjau] │ Dewi    27 hari  │
│          ├───────────────────────────┴──────────────────┤
│          │ Kehadiran hari ini (Pita Waktu per orang)    │
└──────────┴──────────────────────────────────────────────┘
```

### 7.2 Ponsel: Beranda Karyawan

```
┌─────────────────────────┐
│ Selasa, 22 Des          │
│ 08.52                   │
│ Shift pagi 09.00–17.00  │
│ [Pita Waktu]            │
│ [      Check-in       ] │
├─────────────────────────┤
│ Sisa cuti tahunan  8 hr │
│ Pengajuan terakhir      │
├─────────────────────────┤
│ Beranda  Hadir  Cuti  … │
└─────────────────────────┘
```

### 7.3 Pola Halaman

| Halaman | Pola |
|---|---|
| Daftar karyawan | Judul + tombol "Tambah karyawan", filter, tabel, pagination |
| Profil karyawan | Header ringkas (nama, jabatan, status) + tab |
| Persetujuan | Daftar di kiri, detail di panel kanan; ponsel pindah halaman |
| Form | Satu kolom, maks 560px, dikelompokkan per topik |
| Pengaturan | Sub-navigasi kiri + form |

## 8. Komponen dan Perilaku

| Komponen | Aturan |
|---|---|
| Tombol | Satu tombol primary per area; label berupa kata kerja |
| Tabel | Header sticky, sort, filter tersimpan di URL; ponsel jadi daftar |
| Modal | Hanya untuk konfirmasi dan form pendek (≤ 4 field) |
| Drawer | Detail cepat tanpa kehilangan posisi daftar |
| Toast | Konfirmasi sukses; error form tetap tampil di form |
| Konfirmasi | Sebut objek dan akibatnya |
| Loading | Skeleton mengikuti bentuk isi; tombol nonaktif saat mengirim |

Modifikasi tema shadcn/ui sesuai token; jangan memakai tampilan bawaannya.

### 8.1 Empat Keadaan Wajib

Setiap halaman data harus punya keadaan **loading, kosong, error, dan berisi**. Tambahkan **tanpa akses** bila relevan.

## 9. Bahasa Antarmuka

Gunakan bahasa Indonesia lugas dan sentence case. Nama aksi konsisten dari tombol sampai toast.

| Situasi | Jangan | Gunakan |
|---|---|---|
| Tombol | Submit | Ajukan cuti |
| Sukses | Berhasil! 🎉 | Cuti diajukan |
| Saldo kurang | Terjadi kesalahan | Saldo tidak cukup. Sisa 2 hari, diminta 3 hari. |
| Kosong | No data | Belum ada karyawan. Tambahkan karyawan pertama. |
| Konfirmasi | Anda yakin? | Tolak cuti Sari, 24–26 Des? Saldonya akan dikembalikan. |

## 10. Responsif dan Aksesibilitas

- Breakpoint: < 768px ponsel, 768–1199px tablet, ≥ 1200px desktop.
- Lebar minimum 360px tanpa scroll halaman horizontal.
- Target sentuh minimal 44px; kontras minimal WCAG AA.
- Fokus keyboard terlihat (ring 2px); hormati `prefers-reduced-motion`.
- Transisi 120–200ms hanya untuk buka, tutup, dan konfirmasi.

## 11. Checklist Sebelum Merge

- [ ] Tugas utama halaman jelas dalam 3 detik.
- [ ] Tidak melanggar tabel Anti-Slop.
- [ ] Warna hanya dari token; status lewat `StatusBadge`.
- [ ] Empat keadaan tersedia.
- [ ] Diuji di 360px dan 1440px.
- [ ] Bisa dipakai dengan keyboard.
- [ ] Data contoh realistis, termasuk nama panjang dan angka besar.

## 12. Instruksi untuk AI Coding Assistant

> Baca DESIGN.md sebelum menulis UI. Pakai token dan komponen yang sudah ada. Jangan menambah warna, font, gradien, atau kartu statistik baru. Jika kebutuhan tidak tercakup, ajukan usulan perubahan DESIGN.md lebih dulu.

**Urutan pengerjaan:** token dan font, `StatusBadge`, layout aplikasi, `PitaWaktu`, Beranda karyawan (ponsel), Beranda HR, lalu halaman lainnya.

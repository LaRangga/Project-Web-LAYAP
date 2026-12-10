# FINAL PROJECT LAYANAN DAN APLIKASI — GYRO (Get Your Restaurant Online)

Aplikasi berbasis web yang dirancang untuk memudahkan pelanggan melakukan reservasi meja dan kursi restoran secara praktis, sekaligus membantu pemilik restoran mengelola reservasi secara terstruktur.

## Deskripsi Proyek

GYRO merupakan aplikasi web reservasi restoran yang memungkinkan pelanggan mencari restoran, melihat informasi dan menu, serta melakukan pemesanan tempat secara online.

Melalui GYRO, pelanggan dapat mengetahui informasi restoran dan mengajukan reservasi sebelum datang ke lokasi. Di sisi lain, pemilik restoran dapat mengelola informasi restoran, menerima permintaan reservasi, serta menentukan status pemesanan pelanggan.

Sistem ini dikembangkan untuk mengurangi antrean, meningkatkan efisiensi pengelolaan reservasi, dan memberikan pengalaman pemesanan yang lebih mudah bagi pelanggan maupun pemilik restoran.

---

## Anggota Kelompok

| Nama | NRP |
|---|---|
| Marselina F. Ema Pin | 5024241017 |
| Umar Abdurrahman | 5024241010 |
| La Rangga Abidzar Al Ghifari | 5024241064 |
| Athaya Ahmad Farrel Hatrian | 5024241068 |
| Danendra Nusi Putra Rahanda | 5024241052 |

---

## Fitur Utama

### 1. Customer (Pelanggan)
- Registrasi dan login akun.
- Pencarian restoran berdasarkan lokasi dan nama restoran.
- Melihat detail restoran, deskripsi, foto, dan menu.
- Melihat informasi ketersediaan tempat dan ketentuan reservasi.
- Melakukan reservasi berdasarkan jumlah kursi, waktu, durasi, dan catatan tambahan.
- Mendapatkan informasi kode booking.
- Melihat status reservasi.
- Membatalkan reservasi sesuai ketentuan sistem.
- Memberikan ulasan dan penilaian restoran.

### 2. Restaurant Owner (Pemilik Restoran)
- Registrasi dan login sebagai pemilik restoran.
- Membuat dan mengelola profil restoran.
- Mengelola informasi restoran, menu, kategori menu, dan foto.
- Mengelola informasi ketersediaan tempat.
- Menerima notifikasi permintaan reservasi.
- Menerima atau menolak permintaan reservasi.
- Memberikan catatan pada keputusan reservasi.
- Mengelola status aktif dan nonaktif restoran.

### 3. Sistem
- Autentikasi dan pengelolaan sesi pengguna.
- Komunikasi antara frontend dan backend melalui API.
- Penyimpanan data menggunakan Supabase.
- Pengelolaan status reservasi.
- Sistem notifikasi untuk informasi reservasi.

---

## User Flow

### A. Customer Flow

1. Pengguna membuat akun.
2. Pengguna memilih peran sebagai pencari restoran.
3. Pengguna melakukan login.
4. Pengguna mencari restoran melalui halaman beranda.
5. Pengguna memilih restoran dan melihat detail informasi, foto, serta menu.
6. Pengguna menentukan jumlah kursi, tanggal, waktu, durasi, dan catatan reservasi.
7. Pengguna menyelesaikan proses verifikasi jika tersedia.
8. Sistem memproses permintaan reservasi dan memberikan informasi booking.
9. Pengguna dapat memantau status reservasi.
10. Pengguna dapat memberikan ulasan setelah melakukan kunjungan.

### B. Restaurant Owner Flow

1. Pengguna membuat akun sebagai pemilik restoran.
2. Pemilik melakukan login.
3. Pemilik membuat profil restoran beserta deskripsi, alamat, kontak, dan ketentuan reservasi.
4. Pemilik mengelola informasi menu dan ketersediaan tempat.
5. Pemilik menerima notifikasi ketika terdapat permintaan reservasi.
6. Pemilik memeriksa detail permintaan reservasi.
7. Pemilik menerima atau menolak reservasi dengan memberikan catatan.
8. Sistem memperbarui status reservasi dan memberikan informasi kepada pelanggan.
9. Pemilik dapat menonaktifkan restoran sementara ketika kapasitas penuh.

---

## Teknologi yang Digunakan

| Teknologi | Kegunaan |
|---|---|
| HTML | Struktur halaman website |
| CSS | Tampilan dan desain antarmuka |
| JavaScript | Interaksi dan komunikasi frontend |
| PHP | Pengembangan backend dan REST API |
| Supabase | Database dan layanan autentikasi |
| MySQL / XAMPP | Lingkungan server lokal menggunakan Apache dan PHP |
| Git & GitHub | Version control dan kolaborasi pengembangan |

---

## Backend Architecture

Backend GYRO dikembangkan menggunakan PHP dengan Supabase sebagai layanan database.

Komunikasi antara frontend dan backend dilakukan melalui API yang menangani permintaan dan pengelolaan data aplikasi.

### API Modules

| Modul | Fungsi |
|---|---|
| Authentication | Registrasi, login, logout, dan pemeriksaan sesi |
| Restaurants | Mengambil dan menampilkan data restoran |
| Restaurant Detail | Mengambil informasi detail restoran |
| Menu Categories | Mengelola kategori menu |
| Menus | Mengambil data menu restoran |
| Reservations | Mengelola data reservasi |
| Create Reservation | Membuat permintaan reservasi |
| Cancel Reservation | Membatalkan reservasi |
| Owner Reservation | Menerima atau menolak reservasi |
| Notifications | Mengelola notifikasi pengguna |
| Restaurant Images | Mengelola foto restoran |
| Reviews | Menambahkan ulasan pelanggan |

### Database

Database menggunakan Supabase untuk menyimpan dan mengelola data aplikasi.

Tabel utama yang digunakan meliputi:

- `users`
- `restaurants`
- `menu_categories`
- `menus`
- `reservations`
- `notifications`
- `restaurant_images`
- `reviews`

---

## Struktur Proyek

Struktur utama backend:

```text
Gyro/
│
├── api/
│   ├── register.php
│   ├── login.php
│   ├── logout.php
│   ├── session_check.php
│   ├── restaurants.php
│   ├── restaurant_detail.php
│   ├── menu_categories.php
│   ├── menus.php
│   ├── reservations.php
│   ├── create_reservation.php
│   ├── cancel_reservation.php
│   ├── notifications.php
│   ├── restaurant_images.php
│   ├── create_review.php
│   └── ...
│
├── config/
│   ├── auth.php
│   └── supabase.php
│
├── user/
├── owner/
├── assets/
│
└── README.md
```

*Catatan: Struktur di atas merupakan gambaran modul proyek. Sesuaikan nama folder dan file dengan struktur final repository.*

---

## Instalasi dan Cara Menjalankan

### 1. Persyaratan

Pastikan perangkat sudah memiliki:
- XAMPP.
- PHP.
- Web Browser.
- Git.
- Akun dan akses ke proyek Supabase.

### 2. Clone Repository

```bash
git clone https://github.com/LaRangga/Project-Web-LAYAP.git
```

### 3. Masuk ke Folder Proyek

```bash
cd Project-Web-LAYAP
```

### 4. Konfigurasi Backend

- Pindahkan folder proyek ke direktori `htdocs` XAMPP.
- Konfigurasikan URL dan API Key Supabase pada file konfigurasi backend.
- Pastikan konfigurasi lokal tidak ikut diunggah ke repository publik.

### 5. Jalankan Server

- Buka XAMPP Control Panel.
- Aktifkan Apache.
- Buka browser.
- Akses proyek melalui alamat localhost sesuai nama folder proyek.

Contoh:

```text
http://localhost/Project-Web-LAYAP/
```

---

## Version Control

Proyek ini menggunakan Git dan GitHub untuk pengelolaan source code serta kolaborasi antaranggota kelompok.

Repository:

https://github.com/LaRangga/Project-Web-LAYAP

---

## Project Status

Gyro dikembangkan sebagai platform reservasi restoran berbasis web.

Pengembangan mencakup:
- Sistem autentikasi pengguna.
- Pengelolaan informasi restoran.
- Integrasi backend dengan Supabase.
- Pengelolaan data menu.
- Sistem reservasi pelanggan.
- Pengelolaan reservasi oleh pemilik restoran.
- Sistem notifikasi.
- Sistem ulasan restoran.

Pengembangan dan integrasi antarmuka frontend dengan backend dilakukan secara bertahap.

---

**LAYAP — Simplifying Restaurant Reservations.**

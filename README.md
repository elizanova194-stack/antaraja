# AntarAja — Jastip Mahasiswa Kos Balunijuk

AntarAja adalah prototipe layanan titip belanja dan pengantaran kebutuhan mahasiswa kos di sekitar Universitas Bangka Belitung. Aplikasi dipisah menjadi frontend React dan REST API Express dengan MySQL 8.4.3.

## Fitur

### Mahasiswa

- Jelajahi toko dan katalog produk di Balunijuk.
- Tambahkan produk ke keranjang, pilih kos tujuan, dan checkout tanpa akun menggunakan nama serta nomor WhatsApp.
- Lihat ongkir, subtotal, dan total COD secara instan berdasarkan tarif dasar dan jarak garis lurus sebelum memesan.
- Lacak pesanan dengan kode unik tanpa menampilkan nomor WhatsApp pada halaman publik.

### Admin AntarAja

- Login admin dengan token sesi.
- Pantau pesanan, ubah status pesanan dan pengantaran, dan buka kontak pemesan melalui WhatsApp.
- Kelola toko, katalog/harga/ketersediaan produk, kos, wilayah layanan, serta tarif.
- Perbarui data lokasi memakai longitude/latitude dan batas wilayah dalam WKT.

## Kebutuhan

- Node.js 20 atau lebih baru dan npm.
- MySQL 8.4.3 dengan dukungan tipe spasial.
- Koneksi internet untuk layanan rute jalan OSRM dan tile peta OpenStreetMap.

## Persiapan database

1. Untuk instalasi baru, pastikan database `antaraja_db` masih kosong lalu impor `backend/database/antaraja_db.sql` menggunakan MySQL Workbench atau CLI MySQL 8.4.3.
2. Jika database telah dibuat dari SQL lama, cadangkan dahulu lalu jalankan `backend/database/migrate_existing.sql` **satu kali** dengan database `antaraja_db` yang dipilih. Migrasi mempertahankan pesanan lama dan memberi kode tracking sementara untuk pesanan historis.
3. Dump baru menyediakan 31 data kos, 5 toko, dan satu polygon wilayah Balunijuk. Setelah impor atau migrasi, jalankan seed katalog di bawah untuk menambahkan toko dan produk contoh anak kos, termasuk menu Warung Asyik. Seed aman dijalankan ulang dan tidak menimpa harga/stok yang sudah dikelola admin.

Kolom `POINT`, `POLYGON`, dan `LINESTRING` menggunakan SRID 4326. Penghitungan rute jalan menggunakan OSRM; bila OSRM tidak tersedia, kalkulasi dan checkout akan menampilkan error dan tidak membuat pesanan.

## Menjalankan backend

Buka terminal pertama:

```powershell
cd backend
npm install
Copy-Item .env.example .env
```

Isi konfigurasi database di `backend/.env`, lalu tetapkan `JWT_SECRET` acak dengan panjang minimal 32 karakter dan kata sandi admin minimal 12 karakter. Setelah database diimpor:

```powershell
npm run seed:admin
npm run seed:catalog
npm run dev
```

`seed:catalog` membutuhkan minimal satu wilayah pelayanan aktif. Script memeriksa kolom `kategori`, `stok`, `tersedia`, dan `gambar_url` pada tabel produk, lalu menambahkan kolom yang belum ada dengan nilai default tanpa menimpa data produk lama. Seed dapat dijalankan ulang dengan aman dan akan mengganti nama toko lama `Warung Makan Bu Nita` menjadi `Warung Asyik` jika toko baru belum ada. Katalog memakai foto lokal untuk menu dan produk utama, dengan ilustrasi SVG kategori sebagai fallback; kredit/lisensi foto ada di `frontend/public/images/products/ATTRIBUTION.txt`. Marker kurir pada tracking bergerak mengikuti progress perkiraan perjalanan. Produk contoh mencakup makanan/minuman, sembako, kebersihan kos, ATK/kuliah, elektronik, dan kesehatan.

Untuk memakai foto sendiri, simpan file `.jpg`, `.jpeg`, `.png`, atau `.webp` di `frontend/public/images/products/`; frontend memindai daftar file tersebut saat Vite dijalankan atau dibuild dan mencocokkannya otomatis dengan nama produk. Untuk mengisi URL foto seed ke database, tambahkan pemetaan pada `productImageByName` di `backend/src/data/catalog.js`, lalu jalankan `npm run seed:catalog` dari folder `backend`. Seed hanya mengganti foto kosong atau ilustrasi katalog lama dan tidak menimpa URL gambar khusus yang sudah dikelola admin.

API berjalan pada `http://localhost:4000`; pemeriksaan status tersedia pada `/api/health`.

## Menjalankan frontend

Buka terminal kedua:

```powershell
cd frontend
npm install
npm run dev
```

Buka alamat yang ditampilkan Vite (default `http://localhost:5173`). Jika API berjalan di alamat lain, buat `frontend/.env` berisi `VITE_API_URL=http://localhost:4000/api`.

## Tarif dan status

Ongkir = tarif dasar wilayah + (jarak garis lurus dalam kilometer × tarif per km), dibulatkan ke atas ke rupiah penuh. Jarak tarif dibulatkan ke atas ke 0,01 km. Checkout menghitung nominal langsung dari koordinat toko/kostan dan tarif aktif yang dikirim bersama daftar kostan, tanpa meminta quote jaringan saat lokasi berubah. Lokasi tambahan memakai titik acuan kost terdekat; jika tarifnya belum tersedia, checkout memakai nilai standar Rp3.000 + Rp1.500/km. Setelah pesanan dibuat, rute jalan dan estimasi waktu tetap berasal dari OSRM; biaya, jarak rute, estimasi, dan snapshot harga produk disimpan pada pesanan.

Status pesanan: `Menunggu`, `Dikonfirmasi`, `Diproses`, `Dalam Pengantaran`, `Selesai`, `Dibatalkan`. Status pengantaran: `Menunggu`, `Diambil`, `Dalam Perjalanan`, `Selesai`, `Gagal`.

Stok produk dikurangi secara transaksional saat checkout dan dikembalikan satu kali jika pesanan dibatalkan. Pesanan yang sudah dibatalkan bersifat final.

## Pengujian

Jalankan tes backend dan build frontend:

```powershell
cd backend
npm test
```

```powershell
cd frontend
npm run build
```

Checkout memerlukan MySQL, data awal, serta koneksi OSRM yang aktif.

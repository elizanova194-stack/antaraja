-- phpMyAdmin SQL Dump
-- version 5.2.3
-- https://www.phpmyadmin.net/
--
-- Host: localhost:3306
-- Generation Time: Nov 03, 2026 at 05:45 AM
-- Server version: 8.4.3
-- PHP Version: 8.3.33

SET SQL_MODE = "NO_AUTO_VALUE_ON_ZERO";
SET time_zone = "+00:00";

CREATE DATABASE IF NOT EXISTS `antaraja_db`
  CHARACTER SET utf8mb4
  COLLATE utf8mb4_0900_ai_ci;
USE `antaraja_db`;

START TRANSACTION;

/*!40101 SET @OLD_CHARACTER_SET_CLIENT=@@CHARACTER_SET_CLIENT */;
/*!40101 SET @OLD_CHARACTER_SET_RESULTS=@@CHARACTER_SET_RESULTS */;
/*!40101 SET @OLD_COLLATION_CONNECTION=@@COLLATION_CONNECTION */;
/*!40101 SET NAMES utf8mb4 */;

--
-- Database: `antaraja_db`
--

-- --------------------------------------------------------

--
-- Table structure for table `kos`
--

CREATE TABLE `kos` (
  `kos_id` int NOT NULL,
  `nama_kos` varchar(100) NOT NULL,
  `alamat` text,
  `lokasi` point NOT NULL SRID 4326,
  `wilayah_id` int DEFAULT NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci;

--
-- Table structure for table `admin`
--

CREATE TABLE `admin` (
  `admin_id` int NOT NULL AUTO_INCREMENT,
  `nama_admin` varchar(100) NOT NULL,
  `email` varchar(190) NOT NULL,
  `password_hash` varchar(255) NOT NULL,
  `aktif` tinyint(1) NOT NULL DEFAULT '1',
  `dibuat_pada` datetime NOT NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (`admin_id`),
  UNIQUE KEY `uq_admin_email` (`email`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci;

--
-- Dumping data for table `kos`
--

INSERT INTO `kos` (`kos_id`, `nama_kos`, `alamat`, `lokasi`, `wilayah_id`) VALUES
(1, 'Kos Putri Bekawan', 'Balunijuk, Merawang, Bangka', 0xe61000000101000000125616007d845a409961f2aa188200c0, 1),
(2, 'Lean Kos', 'Balunijuk, Merawang, Bangka', 0xe61000000101000000db5c1628cd845a401777b9dce47a00c0, 1),
(3, 'Nauli Kos', 'Balunijuk, Merawang, Bangka', 0xe6100000010100000096a1409be2845a409cefcb61378200c0, 1),
(4, 'Bali Asri', 'Balunijuk, Merawang, Bangka', 0xe610000001010000007e2b50b5e6845a400a4ae240cc8300c0, 1),
(5, 'Kos Kuning Sriwijaya', 'Balunijuk, Merawang, Bangka', 0xe610000001010000001852a8f400855a40f2eaa15ba78300c0, 1),
(6, 'Kos Pelangi Putri', 'Balunijuk, Merawang, Bangka', 0xe61000000101000000ad317d4df8845a40923ad329ae8600c0, 1),
(7, 'Kos Khatulistiwa', 'Balunijuk, Merawang, Bangka', 0xe610000001010000006c9f01c1f8845a400dc4e113ca8600c0, 1),
(8, 'Kos Orange', 'Balunijuk, Merawang, Bangka', 0xe61000000101000000168cf8f4de845a40f92a7a0faf7d00c0, 1),
(9, 'Beta Kos', 'Balunijuk, Merawang, Bangka', 0xe61000000101000000b92c8ac1e6845a40e6e00065057e00c0, 1),
(10, 'Kos Graha', 'Balunijuk, Merawang, Bangka', 0xe61000000101000000e4b9357934855a40bd13b999d67b00c0, 1),
(11, 'Kos Dormitory', 'Balunijuk, Merawang, Bangka', 0xe6100000010100000026b7352114855a4003fb8130588700c0, 1),
(12, 'Kos Putri Ahelia', 'Balunijuk, Merawang, Bangka', 0xe6100000010100000042b6359509855a40a25284249f8400c0, 1),
(13, 'HN Kost', 'Balunijuk', 0xe610000001010000001a00a50158845a4051d8eb27658100c0, 1),
(14, 'Kost Amel UBB', 'Balunijuk', 0xe61000000101000000c301a5b16b845a40e84a58489e7d00c0, 1),
(15, 'Kos Kosan Putri', 'Balunijuk', 0xe610000001010000002504a5d187845a40da29d67e5c8200c0, 1),
(16, 'Kost Fadhil', 'Balunijuk', 0xe610000001010000001e06a5059f845a401db44df68c7f00c0, 1),
(17, 'DMars Kos', 'Balunijuk', 0xe610000001010000002d0ba5c9da845a400da76611e07800c0, 1),
(18, 'Kos 4 Pintu', 'Balunijuk', 0xe61000000101000000be09a5e9c9845a4095c8087a767f00c0, 1),
(19, 'Shafarah Kost', 'Balunijuk', 0xe61000000101000000380aa589cf845a4069c2a7ab4e8100c0, 1),
(20, 'Kost Deddy', 'Balunijuk', 0xe61000000101000000169f8081f9845a40eeeaca855b8600c0, 1),
(21, 'Kost Ibu Ummi', 'Balunijuk', 0xe61000000101000000169f8081f9845a4057dfb79db08400c0, 1),
(22, 'Kost Griya Putri', 'Balunijuk', 0xe61000000101000000590aa5f1d0845a40101f1cd61f8200c0, 1),
(23, 'Elya Kos', 'Balunijuk', 0xe610000001010000004a30eaa3fe845a404f801ba9497c00c0, 1),
(24, 'Kriwil Kost', 'Balunijuk', 0xe61000000101000000b452bde808855a40a6f44523ea7900c0, 1),
(25, 'Kost Abhirel', 'Balunijuk', 0xe61000000101000000f903aeb100855a40e12c4b558e7a00c0, 1),
(26, 'Balian Kost', 'Balunijuk', 0xe6100000010100000036255b27ff845a40f615c83a3f7800c0, 1),
(27, 'Kost Zainati 2', 'Balunijuk', 0xe61000000101000000cbb2873036855a402dd56e77478200c0, 1),
(28, 'Kos Merah', 'Balunijuk', 0xe61000000101000000abf4c73c08855a4010b0610b218300c0, 1),
(29, 'Rumah Kos Doi', 'Balunijuk', 0xe610000001010000008bdf366e01855a409cdbef1aa48100c0, 1),
(30, 'Jonassta Kost', 'Balunijuk', 0xe610000001010000009f153b9be9845a40667072d8008100c0, 1),
(31, 'Ide Kost', 'Balunijuk', 0xe61000000101000000012a8577dd845a400ff540ce7c8300c0, 1);

-- --------------------------------------------------------

--
-- Table structure for table `pengantaran`
--

CREATE TABLE `pengantaran` (
  `pengantaran_id` int NOT NULL,
  `pesanan_id` int NOT NULL,
  `jarak_km` decimal(8,2) DEFAULT NULL,
  `rute` linestring SRID 4326 DEFAULT NULL,
  `status_pengantaran` varchar(30) NOT NULL DEFAULT 'Menunggu',
  `estimasi_menit` smallint unsigned DEFAULT NULL,
  `waktu_mulai` datetime DEFAULT NULL,
  `waktu_sampai` datetime DEFAULT NULL,
  `dibuat_pada` datetime NOT NULL DEFAULT CURRENT_TIMESTAMP,
  `diperbarui_pada` datetime NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci;

-- --------------------------------------------------------

--
-- Table structure for table `pesanan`
--

CREATE TABLE `pesanan` (
  `pesanan_id` int NOT NULL AUTO_INCREMENT,
  `kos_id` int NOT NULL,
  `toko_id` int NOT NULL,
  `nama_pemesan` varchar(100) NOT NULL,
  `no_wa_pemesan` varchar(20) NOT NULL,
  `kode_tracking` char(12) NOT NULL,
  `tanggal_pesanan` datetime DEFAULT CURRENT_TIMESTAMP,
  `detail_pesanan` text NOT NULL,
  `total_harga` decimal(12,2) DEFAULT '0.00',
  `biaya_pengantaran` decimal(12,2) DEFAULT '3000.00',
  `status_pesanan` varchar(30) NOT NULL DEFAULT 'Menunggu',
  PRIMARY KEY (`pesanan_id`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci;

-- --------------------------------------------------------

--
-- Table structure for table `toko`
--

CREATE TABLE `toko` (
  `toko_id` int NOT NULL AUTO_INCREMENT,
  `nama_toko` varchar(100) NOT NULL,
  `jenis_toko` varchar(50) DEFAULT NULL,
  `alamat` text,
  `lokasi` point NOT NULL SRID 4326,
  `wilayah_id` int DEFAULT NULL,
  PRIMARY KEY (`toko_id`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci;

--
-- Table structure for table `produk`
--

CREATE TABLE `produk` (
  `produk_id` int NOT NULL AUTO_INCREMENT,
  `toko_id` int NOT NULL,
  `nama_produk` varchar(150) NOT NULL,
  `kategori` varchar(50) NOT NULL DEFAULT 'Kebutuhan kos',
  `deskripsi` text,
  `harga` decimal(12,2) NOT NULL,
  `gambar_url` varchar(500) DEFAULT NULL,
  `stok` int unsigned NOT NULL DEFAULT '20',
  `tersedia` tinyint(1) NOT NULL DEFAULT '1',
  `dibuat_pada` datetime NOT NULL DEFAULT CURRENT_TIMESTAMP,
  `diperbarui_pada` datetime NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (`produk_id`),
  UNIQUE KEY `uq_produk_toko_nama` (`toko_id`, `nama_produk`),
  KEY `idx_produk_toko_tersedia` (`toko_id`, `tersedia`, `stok`),
  CONSTRAINT `fk_produk_toko` FOREIGN KEY (`toko_id`) REFERENCES `toko` (`toko_id`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci;

--
-- Table structure for table `pesanan_item`
--

CREATE TABLE `pesanan_item` (
  `pesanan_item_id` int NOT NULL AUTO_INCREMENT,
  `pesanan_id` int NOT NULL,
  `produk_id` int DEFAULT NULL,
  `nama_produk` varchar(150) NOT NULL,
  `harga_satuan` decimal(12,2) NOT NULL,
  `jumlah` int unsigned NOT NULL,
  `subtotal` decimal(12,2) NOT NULL,
  PRIMARY KEY (`pesanan_item_id`),
  KEY `idx_pesanan_item_pesanan` (`pesanan_id`),
  KEY `idx_pesanan_item_produk` (`produk_id`),
  CONSTRAINT `fk_pesanan_item_pesanan` FOREIGN KEY (`pesanan_id`) REFERENCES `pesanan` (`pesanan_id`) ON DELETE CASCADE,
  CONSTRAINT `fk_pesanan_item_produk` FOREIGN KEY (`produk_id`) REFERENCES `produk` (`produk_id`) ON DELETE SET NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci;

--
-- Dumping data for table `toko`
--

INSERT INTO `toko` (`toko_id`, `nama_toko`, `jenis_toko`, `alamat`, `lokasi`, `wilayah_id`) VALUES
(1, 'Toko Mora', 'Sembako', 'Balunijuk, Merawang, Bangka', 0xe6100000010100000042da7aa93b855a40324191f9817d00c0, 1),
(2, 'Toko Melia Jaya', 'Sembako', 'Balunijuk, Merawang, Bangka', 0xe610000001010000000d521582eb845a40390c6f03717f00c0, 1),
(3, 'Toko Sanov Tjen Sembahko', 'Sembako', 'Balunijuk, Merawang, Bangka', 0xe610000001010000001b3bc517e7845a40e2b105ef5b7f00c0, 1),
(4, 'DD Mart', 'Minimarket', 'Balunijuk, Merawang, Bangka', 0xe6100000010100000073a90b2204855a409c82e9843c8200c0, 1),
(5, 'Jose Sembako 24 Jam', 'Sembako 24 Jam', 'Balun Ijuk, Merawang, Bangka', 0xe61000000101000000f14e03c9b3865a400156f93335ad00c0, 1);

--
-- Sample product catalog. Prices are editable through the admin panel.
--

-- --------------------------------------------------------

--
-- Table structure for table `wilayah_pelayanan`
--

CREATE TABLE `wilayah_pelayanan` (
  `wilayah_id` int NOT NULL,
  `nama_wilayah` varchar(100) NOT NULL,
  `keterangan` text,
  `batas_wilayah` polygon NOT NULL SRID 4326,
  `tarif_dasar` decimal(12,2) NOT NULL DEFAULT '3000.00',
  `tarif_per_km` decimal(12,2) NOT NULL DEFAULT '1500.00',
  `aktif` tinyint(1) NOT NULL DEFAULT '1'
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci;

--
-- Dumping data for table `wilayah_pelayanan`
--

INSERT INTO `wilayah_pelayanan` (`wilayah_id`, `nama_wilayah`, `keterangan`, `batas_wilayah`) VALUES
(1, 'Wilayah Pelayanan Balunijuk', 'Wilayah layanan AntarAja di sekitar Balunijuk', 0xe6100000010300000001000000050000006fcf22d313825a409b9572af588f00c0e51faa4dc5865a40ec83bfbbc5ae00c0c346de2d7b865a408ac1e3bc707600c0b251de88c3835a40cbaffd66777000c06fcf22d313825a409b9572af588f00c0);

--
-- Indexes for dumped tables
--

--
-- Indexes for table `kos`
--
ALTER TABLE `kos`
  ADD PRIMARY KEY (`kos_id`),
  ADD KEY `fk_kos_wilayah` (`wilayah_id`);

ALTER TABLE `kos`
  ADD SPATIAL INDEX `spx_kos_lokasi` (`lokasi`);

--
-- Indexes for table `pengantaran`
--
ALTER TABLE `pengantaran`
  ADD PRIMARY KEY (`pengantaran_id`),
  ADD UNIQUE KEY `pesanan_id` (`pesanan_id`),
  ADD KEY `idx_pengantaran_status` (`status_pengantaran`);

--
-- Indexes for table `pesanan`
--
ALTER TABLE `pesanan`
  ADD UNIQUE KEY `uq_pesanan_kode_tracking` (`kode_tracking`),
  ADD KEY `idx_pesanan_status_tanggal` (`status_pesanan`, `tanggal_pesanan`),
  ADD KEY `kos_id` (`kos_id`),
  ADD KEY `toko_id` (`toko_id`);

--
-- Indexes for table `toko`
--
ALTER TABLE `toko`
  ADD KEY `fk_toko_wilayah` (`wilayah_id`);

ALTER TABLE `toko`
  ADD SPATIAL INDEX `spx_toko_lokasi` (`lokasi`);

--
-- Indexes for table `wilayah_pelayanan`
--
ALTER TABLE `wilayah_pelayanan`
  ADD PRIMARY KEY (`wilayah_id`),
  ADD SPATIAL INDEX `spx_wilayah_batas` (`batas_wilayah`);

--
-- AUTO_INCREMENT for dumped tables
--

--
-- AUTO_INCREMENT for table `kos`
--
ALTER TABLE `kos`
  MODIFY `kos_id` int NOT NULL AUTO_INCREMENT, AUTO_INCREMENT=32;

--
-- AUTO_INCREMENT for table `pengantaran`
--
ALTER TABLE `pengantaran`
  MODIFY `pengantaran_id` int NOT NULL AUTO_INCREMENT, AUTO_INCREMENT=2;

--
-- AUTO_INCREMENT for table `wilayah_pelayanan`
--
ALTER TABLE `wilayah_pelayanan`
  MODIFY `wilayah_id` int NOT NULL AUTO_INCREMENT, AUTO_INCREMENT=2;

--
-- Constraints for dumped tables
--

--
-- Constraints for table `kos`
--
ALTER TABLE `kos`
  ADD CONSTRAINT `fk_kos_wilayah` FOREIGN KEY (`wilayah_id`) REFERENCES `wilayah_pelayanan` (`wilayah_id`);

--
-- Constraints for table `pengantaran`
--
ALTER TABLE `pengantaran`
  ADD CONSTRAINT `pengantaran_ibfk_1` FOREIGN KEY (`pesanan_id`) REFERENCES `pesanan` (`pesanan_id`);

--
-- Constraints for table `pesanan`
--
ALTER TABLE `pesanan`
  ADD CONSTRAINT `pesanan_ibfk_1` FOREIGN KEY (`kos_id`) REFERENCES `kos` (`kos_id`),
  ADD CONSTRAINT `pesanan_ibfk_2` FOREIGN KEY (`toko_id`) REFERENCES `toko` (`toko_id`);

--
-- Constraints for table `toko`
--
ALTER TABLE `toko`
  ADD CONSTRAINT `fk_toko_wilayah` FOREIGN KEY (`wilayah_id`) REFERENCES `wilayah_pelayanan` (`wilayah_id`);
COMMIT;

/*!40101 SET CHARACTER_SET_CLIENT=@OLD_CHARACTER_SET_CLIENT */;
/*!40101 SET CHARACTER_SET_RESULTS=@OLD_CHARACTER_SET_RESULTS */;
/*!40101 SET COLLATION_CONNECTION=@OLD_COLLATION_CONNECTION */;

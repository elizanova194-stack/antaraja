-- Run this once against an existing antaraja_db created from the original dump.
-- It preserves existing orders and backfills tracking codes for any legacy rows.

ALTER TABLE `wilayah_pelayanan`
  ADD COLUMN `tarif_dasar` decimal(12,2) NOT NULL DEFAULT '3000.00',
  ADD COLUMN `tarif_per_km` decimal(12,2) NOT NULL DEFAULT '1500.00',
  ADD COLUMN `aktif` tinyint(1) NOT NULL DEFAULT '1',
  ADD SPATIAL INDEX `spx_wilayah_batas` (`batas_wilayah`);

ALTER TABLE `pesanan`
  ADD COLUMN `nama_pemesan` varchar(100) NOT NULL DEFAULT 'Pemesan lama',
  ADD COLUMN `no_wa_pemesan` varchar(20) NOT NULL DEFAULT '',
  ADD COLUMN `kode_tracking` char(12) DEFAULT NULL,
  ADD KEY `idx_pesanan_status_tanggal` (`status_pesanan`, `tanggal_pesanan`);

UPDATE `pesanan`
SET `kode_tracking` = CONCAT('LGCY', UPPER(LPAD(HEX(`pesanan_id`), 8, '0')))
WHERE `kode_tracking` IS NULL;

UPDATE `pesanan` SET `status_pesanan` = 'Menunggu' WHERE `status_pesanan` IS NULL;

ALTER TABLE `pesanan`
  MODIFY COLUMN `kode_tracking` char(12) NOT NULL,
  MODIFY COLUMN `status_pesanan` varchar(30) NOT NULL DEFAULT 'Menunggu',
  ADD UNIQUE KEY `uq_pesanan_kode_tracking` (`kode_tracking`);

UPDATE `pengantaran` SET `status_pengantaran` = 'Menunggu' WHERE `status_pengantaran` IS NULL;

ALTER TABLE `pengantaran`
  MODIFY COLUMN `status_pengantaran` varchar(30) NOT NULL DEFAULT 'Menunggu',
  ADD COLUMN `estimasi_menit` smallint unsigned DEFAULT NULL,
  ADD COLUMN `waktu_mulai` datetime DEFAULT NULL,
  ADD COLUMN `waktu_sampai` datetime DEFAULT NULL,
  ADD COLUMN `dibuat_pada` datetime NOT NULL DEFAULT CURRENT_TIMESTAMP,
  ADD COLUMN `diperbarui_pada` datetime NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  ADD KEY `idx_pengantaran_status` (`status_pengantaran`);

ALTER TABLE `kos`
  ADD SPATIAL INDEX `spx_kos_lokasi` (`lokasi`);

ALTER TABLE `toko`
  ADD SPATIAL INDEX `spx_toko_lokasi` (`lokasi`);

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


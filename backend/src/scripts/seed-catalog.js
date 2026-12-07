import 'dotenv/config';
import pool from '../config/database.js';
import { productImageFor, productImages, products, stores } from '../data/catalog.js';

async function ensureCatalogColumns(connection) {
  const [tables] = await connection.execute(
    `SELECT TABLE_NAME FROM information_schema.TABLES
     WHERE TABLE_SCHEMA = DATABASE() AND TABLE_NAME = 'produk'`,
  );
  if (!tables.length) {
    throw new Error('Tabel produk belum tersedia. Jalankan impor atau migrasi database terlebih dahulu.');
  }

  const [rows] = await connection.execute(
    `SELECT COLUMN_NAME FROM information_schema.COLUMNS
     WHERE TABLE_SCHEMA = DATABASE() AND TABLE_NAME = 'produk'`,
  );
  const existingColumns = new Set(rows.map((row) => row.COLUMN_NAME));
  const migrations = [
    ['kategori', "ALTER TABLE produk ADD COLUMN kategori VARCHAR(50) NOT NULL DEFAULT 'Kebutuhan kos'"],
    ['stok', 'ALTER TABLE produk ADD COLUMN stok INT UNSIGNED NOT NULL DEFAULT 20'],
    ['tersedia', 'ALTER TABLE produk ADD COLUMN tersedia TINYINT(1) NOT NULL DEFAULT 1'],
    ['gambar_url', 'ALTER TABLE produk ADD COLUMN gambar_url VARCHAR(500) DEFAULT NULL'],
  ];

  for (const [column, statement] of migrations) {
    if (!existingColumns.has(column)) {
      await connection.query(statement);
      console.log(`Kolom produk.${column} ditambahkan.`);
    }
  }
}

try {
  const schemaConnection = await pool.getConnection();
  try {
    await ensureCatalogColumns(schemaConnection);
  } finally {
    schemaConnection.release();
  }

  const [areas] = await pool.query(
    `SELECT wilayah_id FROM wilayah_pelayanan WHERE aktif = 1 ORDER BY wilayah_id LIMIT 1`,
  );
  if (!areas.length) {
    throw new Error('Wilayah pelayanan aktif belum tersedia. Impor database terlebih dahulu.');
  }

  const areaId = areas[0].wilayah_id;
  const storeAliases = { 'Warung Asyik': ['Warung Makan Bu Nita'] };
  const legacyImagePaths = [...new Set([
    ...Object.values(productImages).filter((imagePath) => imagePath.endsWith('.svg')),
    '/images/products/fried-chicken.jpg',
  ])];
  const legacyImagePlaceholders = legacyImagePaths.map(() => '?').join(', ');
  const connection = await pool.getConnection();
  try {
    await connection.beginTransaction();

    for (const store of stores) {
      const [existing] = await connection.execute(
        'SELECT toko_id FROM toko WHERE nama_toko = ? LIMIT 1',
        [store.name],
      );
      if (existing.length) continue;

      const aliases = storeAliases[store.name] || [];
      let renamedExistingStore = false;
      for (const alias of aliases) {
        const [legacyStore] = await connection.execute(
          'SELECT toko_id FROM toko WHERE nama_toko = ? LIMIT 1',
          [alias],
        );
        if (!legacyStore.length) continue;

        await connection.execute(
          `UPDATE toko SET nama_toko = ?, jenis_toko = ?, alamat = ?,
           lokasi = ST_GeomFromText(?, 4326, 'axis-order=long-lat'), wilayah_id = ?
           WHERE toko_id = ?`,
          [
            store.name,
            store.type,
            store.address,
            `POINT(${store.longitude} ${store.latitude})`,
            areaId,
            legacyStore[0].toko_id,
          ],
        );
        renamedExistingStore = true;
        break;
      }
      if (renamedExistingStore) continue;

      await connection.execute(
        `INSERT INTO toko (nama_toko, jenis_toko, alamat, lokasi, wilayah_id)
         VALUES (?, ?, ?, ST_GeomFromText(?, 4326, 'axis-order=long-lat'), ?)`,
        [
          store.name,
          store.type,
          store.address,
          `POINT(${store.longitude} ${store.latitude})`,
          areaId,
        ],
      );
    }

    for (const [storeName, name, category, description, price, stock] of products) {
      const imagePath = productImageFor(name, category);
      await connection.execute(
        `INSERT INTO produk (toko_id, nama_produk, kategori, deskripsi, harga, stok, tersedia, gambar_url)
         SELECT t.toko_id, ?, ?, ?, ?, ?, 1, ?
         FROM toko t
         WHERE t.nama_toko = ?
           AND NOT EXISTS (
             SELECT 1 FROM produk p
             WHERE p.toko_id = t.toko_id AND p.nama_produk = ?
           )
         LIMIT 1`,
        [name, category, description, price, stock, imagePath, storeName, name],
      );
      await connection.execute(
        `UPDATE produk p JOIN toko t ON t.toko_id = p.toko_id
         SET p.gambar_url = ? WHERE t.nama_toko = ? AND p.nama_produk = ?
           AND (p.gambar_url IS NULL OR p.gambar_url = '' OR p.gambar_url IN (${legacyImagePlaceholders}))`,
        [imagePath, storeName, name, ...legacyImagePaths],
      );
    }

    await connection.commit();
  } catch (error) {
    await connection.rollback();
    throw error;
  } finally {
    connection.release();
  }

  const [summary] = await pool.query(
    `SELECT
       (SELECT COUNT(*) FROM toko WHERE wilayah_id = ?) AS total_toko,
       (SELECT COUNT(*) FROM produk WHERE tersedia = 1 AND stok > 0) AS total_produk,
       (SELECT COUNT(DISTINCT kategori) FROM produk WHERE tersedia = 1 AND stok > 0) AS total_kategori`,
    [areaId],
  );
  console.log(`Katalog AntarAja siap: ${summary[0].total_toko} toko, ${summary[0].total_produk} produk tersedia, ${summary[0].total_kategori} kategori.`);
} catch (error) {
  console.error('Gagal mengisi katalog AntarAja:', error.message);
  process.exitCode = 1;
} finally {
  await pool.end();
}

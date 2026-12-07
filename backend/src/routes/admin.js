import { Router } from 'express';
import pool from '../config/database.js';
import { asyncHandler, httpError } from '../middleware/errors.js';
import { requireAdmin } from '../middleware/require-admin.js';

const router = Router();
router.use(requireAdmin);

const ORDER_STATUSES = ['Menunggu', 'Dikonfirmasi', 'Diproses', 'Dalam Pengantaran', 'Selesai', 'Dibatalkan'];
const DELIVERY_STATUSES = ['Menunggu', 'Diambil', 'Dalam Perjalanan', 'Selesai', 'Gagal'];

function requiredText(value, label, maxLength) {
  if (typeof value !== 'string' || !value.trim() || value.trim().length > maxLength) {
    throw httpError(400, `${label} wajib diisi (maksimal ${maxLength} karakter).`);
  }
  return value.trim();
}

function positiveNumber(value, label, allowZero = false) {
  const number = Number(value);
  if (!Number.isFinite(number) || number > 9999999999.99 || (allowZero ? number < 0 : number <= 0)) {
    throw httpError(400, `${label} harus berupa angka ${allowZero ? 'nol atau lebih' : 'lebih besar dari nol'}.`);
  }
  return number;
}

function recordId(value, label) {
  const id = Number(value);
  if (!Number.isInteger(id) || id < 1) {
    throw httpError(400, `ID ${label} tidak valid.`);
  }
  return id;
}

function coordinates(longitude, latitude) {
  const lon = Number(longitude);
  const lat = Number(latitude);
  if (!Number.isFinite(lon) || lon < -180 || lon > 180 || !Number.isFinite(lat) || lat < -90 || lat > 90) {
    throw httpError(400, 'Koordinat longitude/latitude tidak valid.');
  }
  return { lon, lat };
}

async function setOrderStatus(connection, orderId, status) {
  const [orders] = await connection.execute(
    'SELECT status_pesanan FROM pesanan WHERE pesanan_id = ? FOR UPDATE',
    [orderId],
  );
  if (!orders.length) throw httpError(404, 'Pesanan tidak ditemukan.');

  const previousStatus = orders[0].status_pesanan;
  if (previousStatus === 'Dibatalkan' && status !== 'Dibatalkan') {
    throw httpError(409, 'Pesanan yang dibatalkan tidak dapat diaktifkan kembali.');
  }
  if (previousStatus !== 'Dibatalkan' && status === 'Dibatalkan') {
    const [items] = await connection.execute(
      `SELECT produk_id, SUM(jumlah) AS jumlah
       FROM pesanan_item WHERE pesanan_id = ? AND produk_id IS NOT NULL
       GROUP BY produk_id ORDER BY produk_id`,
      [orderId],
    );
    for (const item of items) {
      await connection.execute(
        `UPDATE produk SET tersedia = IF(stok = 0, 1, tersedia), stok = stok + ?
         WHERE produk_id = ?`,
        [item.jumlah, item.produk_id],
      );
    }
  }
  await connection.execute('UPDATE pesanan SET status_pesanan = ? WHERE pesanan_id = ?', [status, orderId]);
}

router.get('/summary', asyncHandler(async (req, res) => {
  const [[orders]] = await pool.query(
    `SELECT COUNT(*) AS total_pesanan,
       SUM(status_pesanan = 'Menunggu') AS menunggu,
       SUM(status_pesanan = 'Dalam Pengantaran') AS dalam_pengantaran,
       SUM(status_pesanan = 'Selesai') AS selesai
     FROM pesanan`,
  );
  const [[stores]] = await pool.query('SELECT COUNT(*) AS total_toko FROM toko');
  const [[dorms]] = await pool.query('SELECT COUNT(*) AS total_kos FROM kos');
  res.json({ ...orders, ...stores, ...dorms });
}));

router.get('/orders', asyncHandler(async (req, res) => {
  const [orders] = await pool.query(
    `SELECT p.pesanan_id, p.kode_tracking, p.nama_pemesan, p.no_wa_pemesan,
       p.tanggal_pesanan, p.total_harga, p.biaya_pengantaran, p.status_pesanan,
       p.detail_pesanan AS catatan, t.nama_toko, k.nama_kos,
       g.pengantaran_id, g.jarak_km, g.estimasi_menit, g.status_pengantaran, g.waktu_mulai, g.waktu_sampai
     FROM pesanan p
     JOIN toko t ON t.toko_id = p.toko_id
     JOIN kos k ON k.kos_id = p.kos_id
     LEFT JOIN pengantaran g ON g.pesanan_id = p.pesanan_id
     ORDER BY p.tanggal_pesanan DESC, p.pesanan_id DESC`,
  );
  res.json(orders);
}));

router.patch('/orders/:id/status', asyncHandler(async (req, res) => {
  const orderId = recordId(req.params.id, 'pesanan');
  const status = req.body.status_pesanan;
  if (!ORDER_STATUSES.includes(status)) {
    throw httpError(400, 'ID atau status pesanan tidak valid.');
  }

  const connection = await pool.getConnection();
  try {
    await connection.beginTransaction();
    await setOrderStatus(connection, orderId, status);
    const deliveryStatus = {
      'Dalam Pengantaran': 'Dalam Perjalanan',
      Selesai: 'Selesai',
      Dibatalkan: 'Gagal',
    }[status];
    if (deliveryStatus) {
      await connection.execute(
        `UPDATE pengantaran SET status_pengantaran = ?,
         waktu_mulai = IF(? = 'Dalam Perjalanan' AND waktu_mulai IS NULL, CURRENT_TIMESTAMP, waktu_mulai),
         waktu_sampai = IF(? IN ('Selesai', 'Gagal'), CURRENT_TIMESTAMP, waktu_sampai)
         WHERE pesanan_id = ?`,
        [deliveryStatus, deliveryStatus, deliveryStatus, orderId],
      );
    }
    await connection.commit();
    res.json({ pesanan_id: orderId, status_pesanan: status });
  } catch (error) {
    await connection.rollback();
    throw error;
  } finally {
    connection.release();
  }
}));

router.patch('/deliveries/:id/status', asyncHandler(async (req, res) => {
  const deliveryId = recordId(req.params.id, 'pengantaran');
  const status = req.body.status_pengantaran;
  if (!DELIVERY_STATUSES.includes(status)) {
    throw httpError(400, 'ID atau status pengantaran tidak valid.');
  }

  const connection = await pool.getConnection();
  try {
    await connection.beginTransaction();
    const [deliveries] = await connection.execute(
      'SELECT pesanan_id FROM pengantaran WHERE pengantaran_id = ?',
      [deliveryId],
    );
    if (!deliveries.length) {
      throw httpError(404, 'Pengantaran tidak ditemukan.');
    }

    const orderStatus = {
      Menunggu: 'Menunggu',
      Diambil: 'Diproses',
      'Dalam Perjalanan': 'Dalam Pengantaran',
      Selesai: 'Selesai',
      Gagal: 'Dibatalkan',
    }[status];
    await connection.execute(
      `UPDATE pengantaran SET status_pengantaran = ?,
       waktu_mulai = IF(? IN ('Diambil', 'Dalam Perjalanan') AND waktu_mulai IS NULL, CURRENT_TIMESTAMP, waktu_mulai),
       waktu_sampai = IF(? IN ('Selesai', 'Gagal'), CURRENT_TIMESTAMP, waktu_sampai)
       WHERE pengantaran_id = ?`,
      [status, status, status, deliveryId],
    );
    await setOrderStatus(connection, deliveries[0].pesanan_id, orderStatus);
    await connection.commit();
    res.json({ pengantaran_id: deliveryId, status_pengantaran: status, status_pesanan: orderStatus });
  } catch (error) {
    await connection.rollback();
    throw error;
  } finally {
    connection.release();
  }
}));

router.get('/stores', asyncHandler(async (req, res) => {
  const [stores] = await pool.query(
    `SELECT toko_id, nama_toko, jenis_toko, alamat, wilayah_id,
       ST_Longitude(lokasi) AS longitude,
       ST_Latitude(lokasi) AS latitude
     FROM toko ORDER BY nama_toko`,
  );
  res.json(stores);
}));

router.post('/stores', asyncHandler(async (req, res) => {
  const name = requiredText(req.body.nama_toko, 'Nama toko', 100);
  const type = req.body.jenis_toko ? requiredText(req.body.jenis_toko, 'Jenis toko', 50) : null;
  const address = requiredText(req.body.alamat, 'Alamat', 500);
  const areaId = Number(req.body.wilayah_id);
  const point = coordinates(req.body.longitude, req.body.latitude);
  if (!Number.isInteger(areaId) || areaId < 1) throw httpError(400, 'Wilayah layanan harus dipilih.');
  const [result] = await pool.execute(
    `INSERT INTO toko (nama_toko, jenis_toko, alamat, lokasi, wilayah_id)
     VALUES (?, ?, ?, ST_GeomFromText(?, 4326, 'axis-order=long-lat'), ?)`,
    [name, type, address, `POINT(${point.lon} ${point.lat})`, areaId],
  );
  res.status(201).json({ toko_id: result.insertId });
}));

router.put('/stores/:id', asyncHandler(async (req, res) => {
  const id = recordId(req.params.id, 'toko');
  const name = requiredText(req.body.nama_toko, 'Nama toko', 100);
  const type = req.body.jenis_toko ? requiredText(req.body.jenis_toko, 'Jenis toko', 50) : null;
  const address = requiredText(req.body.alamat, 'Alamat', 500);
  const areaId = Number(req.body.wilayah_id);
  const point = coordinates(req.body.longitude, req.body.latitude);
  if (!Number.isInteger(areaId) || areaId < 1) throw httpError(400, 'Wilayah layanan harus dipilih.');
  const [existing] = await pool.execute('SELECT toko_id FROM toko WHERE toko_id = ?', [id]);
  if (!existing.length) throw httpError(404, 'Toko tidak ditemukan.');
  await pool.execute(
    `UPDATE toko SET nama_toko = ?, jenis_toko = ?, alamat = ?,
     lokasi = ST_GeomFromText(?, 4326, 'axis-order=long-lat'), wilayah_id = ? WHERE toko_id = ?`,
    [name, type, address, `POINT(${point.lon} ${point.lat})`, areaId, id],
  );
  res.json({ toko_id: id });
}));

router.delete('/stores/:id', asyncHandler(async (req, res) => {
  const id = recordId(req.params.id, 'toko');
  const [result] = await pool.execute('DELETE FROM toko WHERE toko_id = ?', [id]);
  if (!result.affectedRows) throw httpError(404, 'Toko tidak ditemukan.');
  res.status(204).end();
}));

router.get('/products', asyncHandler(async (req, res) => {
  const [products] = await pool.query(
    `SELECT p.produk_id, p.toko_id, t.nama_toko, p.nama_produk, p.kategori,
       p.deskripsi, p.harga, p.gambar_url, p.stok, p.tersedia
     FROM produk p JOIN toko t ON t.toko_id = p.toko_id ORDER BY t.nama_toko, p.nama_produk`,
  );
  res.json(products);
}));

router.post('/products', asyncHandler(async (req, res) => {
  const storeId = Number(req.body.toko_id);
  const name = requiredText(req.body.nama_produk, 'Nama produk', 150);
  const category = requiredText(req.body.kategori, 'Kategori produk', 50);
  const description = typeof req.body.deskripsi === 'string' ? req.body.deskripsi.trim() : null;
  const price = positiveNumber(req.body.harga, 'Harga produk');
  const stock = Number(req.body.stok);
  const image = typeof req.body.gambar_url === 'string' && req.body.gambar_url.trim() ? requiredText(req.body.gambar_url, 'URL gambar', 500) : null;
  if (!Number.isInteger(storeId) || storeId < 1 || !Number.isInteger(stock) || stock < 0 || stock > 100000) {
    throw httpError(400, 'Toko atau stok produk tidak valid.');
  }
  const [result] = await pool.execute(
    `INSERT INTO produk (toko_id, nama_produk, kategori, deskripsi, harga, gambar_url, stok, tersedia)
     VALUES (?, ?, ?, ?, ?, ?, ?, ?)`,
    [storeId, name, category, description, price, image, stock, stock > 0],
  );
  res.status(201).json({ produk_id: result.insertId });
}));

router.put('/products/:id', asyncHandler(async (req, res) => {
  const id = recordId(req.params.id, 'produk');
  const storeId = Number(req.body.toko_id);
  const name = requiredText(req.body.nama_produk, 'Nama produk', 150);
  const category = requiredText(req.body.kategori, 'Kategori produk', 50);
  const description = typeof req.body.deskripsi === 'string' ? req.body.deskripsi.trim() : null;
  const price = positiveNumber(req.body.harga, 'Harga produk');
  const stock = Number(req.body.stok);
  const image = typeof req.body.gambar_url === 'string' && req.body.gambar_url.trim() ? requiredText(req.body.gambar_url, 'URL gambar', 500) : null;
  if (!Number.isInteger(storeId) || storeId < 1 || !Number.isInteger(stock) || stock < 0 || stock > 100000) {
    throw httpError(400, 'Toko atau stok produk tidak valid.');
  }
  const [existing] = await pool.execute('SELECT produk_id FROM produk WHERE produk_id = ?', [id]);
  if (!existing.length) throw httpError(404, 'Produk tidak ditemukan.');
  await pool.execute(
    `UPDATE produk SET toko_id = ?, nama_produk = ?, kategori = ?, deskripsi = ?,
       harga = ?, gambar_url = ?, stok = ?, tersedia = IF(? = 0, 0, tersedia)
     WHERE produk_id = ?`,
    [storeId, name, category, description, price, image, stock, stock, id],
  );
  res.json({ produk_id: id });
}));

router.patch('/products/:id/availability', asyncHandler(async (req, res) => {
  const id = recordId(req.params.id, 'produk');
  const available = req.body.tersedia;
  if (typeof available !== 'boolean') {
    throw httpError(400, 'ID produk atau status ketersediaan tidak valid.');
  }
  const [existing] = await pool.execute('SELECT produk_id, stok FROM produk WHERE produk_id = ?', [id]);
  if (!existing.length) throw httpError(404, 'Produk tidak ditemukan.');
  if (available && existing[0].stok < 1) {
    throw httpError(409, 'Stok produk habis. Perbarui stok sebelum mengaktifkan produk.');
  }
  await pool.execute(
    'UPDATE produk SET tersedia = ? WHERE produk_id = ?',
    [available, id],
  );
  res.json({ produk_id: id, tersedia: available });
}));

router.get('/dorms', asyncHandler(async (req, res) => {
  const [dorms] = await pool.query(
    `SELECT k.kos_id, k.nama_kos, k.alamat, k.wilayah_id,
       ST_Longitude(k.lokasi) AS longitude,
       ST_Latitude(k.lokasi) AS latitude
     FROM kos k ORDER BY k.nama_kos`,
  );
  res.json(dorms);
}));

router.post('/dorms', asyncHandler(async (req, res) => {
  const name = requiredText(req.body.nama_kos, 'Nama kos', 100);
  const address = typeof req.body.alamat === 'string' ? req.body.alamat.trim() : null;
  const areaId = Number(req.body.wilayah_id);
  const point = coordinates(req.body.longitude, req.body.latitude);
  if (!Number.isInteger(areaId) || areaId < 1) throw httpError(400, 'Wilayah layanan harus dipilih.');
  const [result] = await pool.execute(
    `INSERT INTO kos (nama_kos, alamat, lokasi, wilayah_id)
     VALUES (?, ?, ST_GeomFromText(?, 4326, 'axis-order=long-lat'), ?)`,
    [name, address, `POINT(${point.lon} ${point.lat})`, areaId],
  );
  res.status(201).json({ kos_id: result.insertId });
}));

router.put('/dorms/:id', asyncHandler(async (req, res) => {
  const id = recordId(req.params.id, 'kos');
  const name = requiredText(req.body.nama_kos, 'Nama kos', 100);
  const address = typeof req.body.alamat === 'string' ? req.body.alamat.trim() : null;
  const areaId = Number(req.body.wilayah_id);
  const point = coordinates(req.body.longitude, req.body.latitude);
  if (!Number.isInteger(areaId) || areaId < 1) throw httpError(400, 'Wilayah layanan harus dipilih.');
  const [existing] = await pool.execute('SELECT kos_id FROM kos WHERE kos_id = ?', [id]);
  if (!existing.length) throw httpError(404, 'Kos tidak ditemukan.');
  await pool.execute(
    `UPDATE kos SET nama_kos = ?, alamat = ?, lokasi = ST_GeomFromText(?, 4326, 'axis-order=long-lat'), wilayah_id = ?
     WHERE kos_id = ?`,
    [name, address, `POINT(${point.lon} ${point.lat})`, areaId, id],
  );
  res.json({ kos_id: id });
}));

router.delete('/dorms/:id', asyncHandler(async (req, res) => {
  const id = recordId(req.params.id, 'kos');
  const [result] = await pool.execute('DELETE FROM kos WHERE kos_id = ?', [id]);
  if (!result.affectedRows) throw httpError(404, 'Kos tidak ditemukan.');
  res.status(204).end();
}));

router.get('/service-areas', asyncHandler(async (req, res) => {
  const [areas] = await pool.query(
    `SELECT wilayah_id, nama_wilayah, keterangan, tarif_dasar, tarif_per_km, aktif,
       ST_AsText(batas_wilayah, 'axis-order=long-lat') AS batas_wkt
     FROM wilayah_pelayanan ORDER BY nama_wilayah`,
  );
  res.json(areas);
}));

router.post('/service-areas', asyncHandler(async (req, res) => {
  const name = requiredText(req.body.nama_wilayah, 'Nama wilayah', 100);
  const description = typeof req.body.keterangan === 'string' ? req.body.keterangan.trim() : null;
  const polygon = requiredText(req.body.batas_wkt, 'Batas wilayah WKT', 10000);
  const base = positiveNumber(req.body.tarif_dasar, 'Tarif dasar', true);
  const rate = positiveNumber(req.body.tarif_per_km, 'Tarif per km', true);
  const active = req.body.aktif !== false;
  const [result] = await pool.execute(
    `INSERT INTO wilayah_pelayanan (nama_wilayah, keterangan, batas_wilayah, tarif_dasar, tarif_per_km, aktif)
     VALUES (?, ?, ST_GeomFromText(?, 4326, 'axis-order=long-lat'), ?, ?, ?)`,
    [name, description, polygon, base, rate, active],
  );
  res.status(201).json({ wilayah_id: result.insertId });
}));

router.put('/service-areas/:id', asyncHandler(async (req, res) => {
  const id = recordId(req.params.id, 'wilayah');
  const name = requiredText(req.body.nama_wilayah, 'Nama wilayah', 100);
  const description = typeof req.body.keterangan === 'string' ? req.body.keterangan.trim() : null;
  const polygon = requiredText(req.body.batas_wkt, 'Batas wilayah WKT', 10000);
  const base = positiveNumber(req.body.tarif_dasar, 'Tarif dasar', true);
  const rate = positiveNumber(req.body.tarif_per_km, 'Tarif per km', true);
  const active = req.body.aktif !== false;
  const [existing] = await pool.execute('SELECT wilayah_id FROM wilayah_pelayanan WHERE wilayah_id = ?', [id]);
  if (!existing.length) throw httpError(404, 'Wilayah pelayanan tidak ditemukan.');
  await pool.execute(
    `UPDATE wilayah_pelayanan SET nama_wilayah = ?, keterangan = ?,
       batas_wilayah = ST_GeomFromText(?, 4326, 'axis-order=long-lat'),
       tarif_dasar = ?, tarif_per_km = ?, aktif = ?
     WHERE wilayah_id = ?`,
    [name, description, polygon, base, rate, active, id],
  );
  res.json({ wilayah_id: id });
}));

router.delete('/service-areas/:id', asyncHandler(async (req, res) => {
  const id = recordId(req.params.id, 'wilayah');
  const [result] = await pool.execute('DELETE FROM wilayah_pelayanan WHERE wilayah_id = ?', [id]);
  if (!result.affectedRows) throw httpError(404, 'Wilayah pelayanan tidak ditemukan.');
  res.status(204).end();
}));

export default router;

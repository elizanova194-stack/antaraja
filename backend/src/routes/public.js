import { randomInt } from 'node:crypto';
import { Router } from 'express';
import pool from '../config/database.js';
import { asyncHandler, httpError } from '../middleware/errors.js';
import { coordinatesToWkt, getRoadRoute } from '../services/routing.js';
import { createQuote, straightLineDistanceKm } from '../utils/pricing.js';

const router = Router();

function destinationCoordinates(longitude, latitude) {
  const hasLongitude = longitude !== undefined && longitude !== null && longitude !== '';
  const hasLatitude = latitude !== undefined && latitude !== null && latitude !== '';
  if (!hasLongitude && !hasLatitude) return null;

  const lon = Number(longitude);
  const lat = Number(latitude);
  if (!hasLongitude || !hasLatitude || !Number.isFinite(lon) || !Number.isFinite(lat)
    || Math.abs(lon) > 180 || Math.abs(lat) > 90) {
    throw httpError(400, 'Koordinat pin tujuan tidak valid.');
  }
  return { longitude: lon, latitude: lat };
}

async function getLocationPair(connection, storeId, dormId, selectedDestination = null) {
  const [rows] = await connection.execute(
    `SELECT
       t.toko_id, t.nama_toko, t.jenis_toko, t.alamat AS alamat_toko, t.wilayah_id,
       ST_Longitude(t.lokasi) AS toko_longitude,
       ST_Latitude(t.lokasi) AS toko_latitude,
       k.kos_id, k.nama_kos, k.alamat AS alamat_kos,
       ST_Longitude(k.lokasi) AS kos_longitude,
       ST_Latitude(k.lokasi) AS kos_latitude,
       w.nama_wilayah, w.tarif_dasar, w.tarif_per_km
     FROM toko t
     JOIN kos k ON k.kos_id = ?
     JOIN wilayah_pelayanan w ON w.wilayah_id = t.wilayah_id AND w.aktif = 1
     WHERE t.toko_id = ? AND t.wilayah_id = k.wilayah_id`,
    [dormId, storeId],
  );

  if (!rows.length) {
    throw httpError(400, 'Toko dan kos harus berada dalam wilayah pelayanan yang sama dan aktif.');
  }

  const row = rows[0];
  if (![row.toko_longitude, row.toko_latitude, row.kos_longitude, row.kos_latitude].every(Number.isFinite)) {
    throw httpError(500, 'Koordinat toko atau kos belum dapat dibaca.');
  }

  const destination = selectedDestination || {
    longitude: row.kos_longitude,
    latitude: row.kos_latitude,
  };
  if (selectedDestination) {
    const [coverageRows] = await connection.execute(
      `SELECT ST_Contains(batas_wilayah, ST_GeomFromText(?, 4326, 'axis-order=long-lat')) AS is_inside
       FROM wilayah_pelayanan WHERE wilayah_id = ? AND aktif = 1`,
      [`POINT(${destination.longitude} ${destination.latitude})`, row.wilayah_id],
    );
    if (!coverageRows.length || Number(coverageRows[0].is_inside) !== 1) {
      throw httpError(400, 'Pin tujuan harus berada dalam wilayah pelayanan Balunijuk.');
    }
  }

  const origin = { longitude: row.toko_longitude, latitude: row.toko_latitude };
  return {
    row,
    destination,
    route: await getRoadRoute(origin, destination),
    tariffDistanceKm: straightLineDistanceKm(origin, destination),
  };
}

function createTrackingCode() {
  const alphabet = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
  return Array.from({ length: 12 }, () => alphabet[randomInt(alphabet.length)]).join('');
}

router.get('/stores', asyncHandler(async (req, res) => {
  const [stores] = await pool.query(
    `SELECT t.toko_id, t.nama_toko, t.jenis_toko, t.alamat, t.wilayah_id, w.nama_wilayah,
       ST_Longitude(t.lokasi) AS longitude,
       ST_Latitude(t.lokasi) AS latitude,
       (SELECT COUNT(*) FROM produk p WHERE p.toko_id = t.toko_id AND p.tersedia = 1) AS jumlah_produk
     FROM toko t
     LEFT JOIN wilayah_pelayanan w ON w.wilayah_id = t.wilayah_id
     WHERE w.aktif = 1
     ORDER BY t.nama_toko`,
  );
  res.json(stores);
}));

router.get('/stores/:storeId/products', asyncHandler(async (req, res) => {
  const storeId = Number(req.params.storeId);
  if (!Number.isInteger(storeId) || storeId < 1) {
    throw httpError(400, 'ID toko tidak valid.');
  }

  const [products] = await pool.execute(
    `SELECT produk_id, toko_id, nama_produk, kategori, deskripsi, harga, gambar_url, stok, tersedia
     FROM produk WHERE toko_id = ? ORDER BY kategori, nama_produk`,
    [storeId],
  );
  res.json(products);
}));

router.get('/dorms', asyncHandler(async (req, res) => {
  const [dorms] = await pool.query(
    `SELECT k.kos_id, k.nama_kos, k.alamat, k.wilayah_id, w.nama_wilayah,
       w.tarif_dasar, w.tarif_per_km,
       ST_Longitude(k.lokasi) AS longitude,
       ST_Latitude(k.lokasi) AS latitude
     FROM kos k JOIN wilayah_pelayanan w ON w.wilayah_id = k.wilayah_id
     WHERE w.aktif = 1 ORDER BY k.nama_kos`,
  );
  res.json(dorms);
}));

router.get('/service-areas', asyncHandler(async (req, res) => {
  const [areas] = await pool.query(
    `SELECT wilayah_id, nama_wilayah, keterangan, tarif_dasar, tarif_per_km,
       ST_AsGeoJSON(batas_wilayah) AS batas_geojson
     FROM wilayah_pelayanan WHERE aktif = 1 ORDER BY nama_wilayah`,
  );
  res.json(areas);
}));

router.get('/quote', asyncHandler(async (req, res) => {
  const storeId = Number(req.query.store_id);
  const dormId = Number(req.query.kos_id);
  const destination = destinationCoordinates(req.query.longitude, req.query.latitude);
  if (!Number.isInteger(storeId) || storeId < 1 || !Number.isInteger(dormId) || dormId < 1) {
    throw httpError(400, 'Pilih toko dan kos tujuan untuk menghitung ongkir.');
  }

  const { row, route, tariffDistanceKm } = await getLocationPair(pool, storeId, dormId, destination);
  const quote = createQuote(route, row, tariffDistanceKm);
  res.json({
    ...quote,
    tarif_dasar: row.tarif_dasar,
    tarif_per_km: row.tarif_per_km,
    nama_wilayah: row.nama_wilayah,
    tujuan_latitude: destination?.latitude ?? row.kos_latitude,
    tujuan_longitude: destination?.longitude ?? row.kos_longitude,
    rute: { type: 'LineString', coordinates: route.coordinates },
  });
}));

router.post('/orders', asyncHandler(async (req, res) => {
  const {
    nama_pemesan, no_wa_pemesan, toko_id, kos_id, items, catatan,
    tujuan_longitude, tujuan_latitude,
  } = req.body;
  const storeId = Number(toko_id);
  const dormId = Number(kos_id);
  const destination = destinationCoordinates(tujuan_longitude, tujuan_latitude);

  if (typeof nama_pemesan !== 'string' || nama_pemesan.trim().length < 2 || nama_pemesan.trim().length > 100) {
    throw httpError(400, 'Nama pemesan harus berisi 2-100 karakter.');
  }
  if (typeof no_wa_pemesan !== 'string' || !/^[+0-9][0-9\s-]{7,19}$/.test(no_wa_pemesan.trim())) {
    throw httpError(400, 'Nomor WhatsApp tidak valid.');
  }
  if (!Number.isInteger(storeId) || storeId < 1 || !Number.isInteger(dormId) || dormId < 1) {
    throw httpError(400, 'Pilih toko dan kos tujuan yang valid.');
  }
  if (!Array.isArray(items) || items.length < 1 || items.length > 20) {
    throw httpError(400, 'Pesanan harus berisi 1-20 jenis produk.');
  }
  if (catatan !== undefined && (typeof catatan !== 'string' || catatan.length > 1000)) {
    throw httpError(400, 'Catatan pesanan maksimal 1.000 karakter.');
  }

  const quantities = new Map();
  for (const item of items) {
    const productId = Number(item.produk_id);
    const quantity = Number(item.jumlah);
    if (!Number.isInteger(productId) || productId < 1 || !Number.isInteger(quantity) || quantity < 1 || quantity > 100) {
      throw httpError(400, 'Produk dan jumlah pesanan tidak valid (maksimal 100 per produk).');
    }
    quantities.set(productId, (quantities.get(productId) || 0) + quantity);
    if (quantities.get(productId) > 100) {
      throw httpError(400, 'Jumlah setiap produk maksimal 100.');
    }
  }

  const { row, route, tariffDistanceKm } = await getLocationPair(pool, storeId, dormId, destination);
  const [products] = await pool.query(
    `    SELECT produk_id, nama_produk, harga, stok FROM produk
     WHERE toko_id = ? AND tersedia = 1 AND produk_id IN (?)`,
    [storeId, [...quantities.keys()]],
  );
  if (products.length !== quantities.size) {
    throw httpError(400, 'Sebagian produk tidak tersedia di toko yang dipilih. Perbarui keranjang Anda.');
  }
  const unavailableProduct = products.find((product) => product.stok < quantities.get(product.produk_id));
  if (unavailableProduct) {
    throw httpError(409, `Stok ${unavailableProduct.nama_produk} tidak mencukupi. Perbarui jumlah di keranjang.`);
  }

  const quote = createQuote(route, row, tariffDistanceKm);
  const orderTotal = products.reduce((sum, product) => sum + Number(product.harga) * quantities.get(product.produk_id), 0);
  if (!Number.isFinite(orderTotal) || orderTotal > 9999999999.99) {
    throw httpError(400, 'Total belanja melebihi batas transaksi.');
  }
  const connection = await pool.getConnection();
  let trackingCode = createTrackingCode();

  try {
    await connection.beginTransaction();
    const [lockedProducts] = await connection.query(
      `SELECT produk_id, nama_produk, harga, stok FROM produk
       WHERE toko_id = ? AND tersedia = 1 AND produk_id IN (?) FOR UPDATE`,
      [storeId, [...quantities.keys()]],
    );
    if (lockedProducts.length !== quantities.size) {
      throw httpError(400, 'Sebagian produk tidak tersedia di toko yang dipilih. Perbarui keranjang Anda.');
    }
    const outOfStock = lockedProducts.find((product) => product.stok < quantities.get(product.produk_id));
    if (outOfStock) {
      throw httpError(409, `Stok ${outOfStock.nama_produk} tidak mencukupi. Perbarui jumlah di keranjang.`);
    }

    const [existing] = await connection.execute('SELECT pesanan_id FROM pesanan WHERE kode_tracking = ?', [trackingCode]);
    while (existing.length) {
      trackingCode = createTrackingCode();
      const [collision] = await connection.execute('SELECT pesanan_id FROM pesanan WHERE kode_tracking = ?', [trackingCode]);
      if (!collision.length) break;
    }

    const lockedTotal = lockedProducts.reduce(
      (sum, product) => sum + Number(product.harga) * quantities.get(product.produk_id),
      0,
    );
    if (!Number.isFinite(lockedTotal) || lockedTotal > 9999999999.99) {
      throw httpError(400, 'Total belanja melebihi batas transaksi.');
    }

    const [orderResult] = await connection.execute(
      `INSERT INTO pesanan
         (kos_id, toko_id, nama_pemesan, no_wa_pemesan, kode_tracking, detail_pesanan, total_harga, biaya_pengantaran, status_pesanan)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, 'Menunggu')`,
      [dormId, storeId, nama_pemesan.trim(), no_wa_pemesan.trim(), trackingCode, catatan?.trim() || '', lockedTotal, quote.biaya_pengantaran],
    );

    const itemValues = lockedProducts.map((product) => [
      orderResult.insertId,
      product.produk_id,
      product.nama_produk,
      product.harga,
      quantities.get(product.produk_id),
      Number(product.harga) * quantities.get(product.produk_id),
    ]);
    await connection.query(
      `INSERT INTO pesanan_item (pesanan_id, produk_id, nama_produk, harga_satuan, jumlah, subtotal) VALUES ?`,
      [itemValues],
    );

    for (const product of lockedProducts) {
      await connection.execute(
        `UPDATE produk SET tersedia = IF(stok = ?, 0, tersedia), stok = stok - ?
         WHERE produk_id = ? AND stok >= ?`,
        [quantities.get(product.produk_id), quantities.get(product.produk_id), product.produk_id, quantities.get(product.produk_id)],
      );
    }

    await connection.execute(
      `INSERT INTO pengantaran (pesanan_id, jarak_km, rute, status_pengantaran, estimasi_menit)
       VALUES (?, ?, ST_GeomFromText(?, 4326, 'axis-order=long-lat'), 'Menunggu', ?)`,
      [orderResult.insertId, quote.jarak_km, coordinatesToWkt(route.coordinates), quote.estimasi_menit],
    );
    await connection.commit();

    res.status(201).json({
      pesanan_id: orderResult.insertId,
      kode_tracking: trackingCode,
      nama_pemesan: nama_pemesan.trim(),
      items: itemValues.map((item) => ({
        nama_produk: item[2],
        harga_satuan: item[3],
        jumlah: item[4],
        subtotal: item[5],
      })),
      total_harga: lockedTotal,
      ...quote,
      total_pembayaran: orderTotal + quote.biaya_pengantaran,
      status_pesanan: 'Menunggu',
      tujuan_latitude: destination?.latitude ?? row.kos_latitude,
      tujuan_longitude: destination?.longitude ?? row.kos_longitude,
    });
  } catch (error) {
    await connection.rollback();
    throw error;
  } finally {
    connection.release();
  }
}));

router.get('/orders/:trackingCode', asyncHandler(async (req, res) => {
  const code = req.params.trackingCode.trim().toUpperCase();
  if (!/^[A-Z0-9]{12}$/.test(code)) {
    throw httpError(404, 'Pesanan dengan kode tersebut tidak ditemukan.');
  }

  const [orders] = await pool.execute(
    `SELECT p.pesanan_id, p.kode_tracking, p.nama_pemesan, p.tanggal_pesanan,
       p.total_harga, p.biaya_pengantaran, p.status_pesanan, p.detail_pesanan AS catatan,
       t.nama_toko, k.nama_kos, k.alamat AS alamat_kos,
       ST_Longitude(t.lokasi) AS toko_longitude, ST_Latitude(t.lokasi) AS toko_latitude,
       ST_Longitude(k.lokasi) AS kos_longitude, ST_Latitude(k.lokasi) AS kos_latitude,
       g.jarak_km, g.estimasi_menit, g.status_pengantaran,
       g.waktu_mulai, g.waktu_sampai, ST_AsGeoJSON(g.rute) AS rute_geojson
     FROM pesanan p
     JOIN toko t ON t.toko_id = p.toko_id
     JOIN kos k ON k.kos_id = p.kos_id
     LEFT JOIN pengantaran g ON g.pesanan_id = p.pesanan_id
     WHERE p.kode_tracking = ?`,
    [code],
  );
  if (!orders.length) {
    throw httpError(404, 'Pesanan dengan kode tersebut tidak ditemukan.');
  }

  const order = orders[0];
  const [items] = await pool.execute(
    `SELECT nama_produk, harga_satuan, jumlah, subtotal FROM pesanan_item WHERE pesanan_id = ?`,
    [order.pesanan_id],
  );
  res.json({ ...order, items });
}));

export default router;

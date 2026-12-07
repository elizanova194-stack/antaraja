import assert from 'node:assert/strict';
import { readdirSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import test from 'node:test';
import { isCategoryArtworkPath, listProductImageFiles, normalizeProductName, resolveProductImage } from './productImages.js';

const productImageDirectory = fileURLToPath(new URL('../../public/images/products/', import.meta.url));
const productImageFiles = listProductImageFiles(readdirSync(productImageDirectory));

test('referensi gambar hanya berisi file gambar produk aktual', () => {
  assert.ok(productImageFiles.includes('/images/products/air_mineral_600ml.jpg'));
  assert.ok(productImageFiles.includes('/images/products/ayam-geprek.png'));
  assert.ok(productImageFiles.includes('/images/products/ati_ampela.jpeg'));
  assert.ok(productImageFiles.includes('/images/products/gula_pasir_1kg.jpeg'));
  assert.ok(productImageFiles.includes('/images/products/kantong_sampah_isi_20.jpeg'));
  assert.ok(productImageFiles.includes('/images/products/kerupuk.jpeg'));
  assert.ok(productImageFiles.includes('/images/products/map_kertas_folio.jpeg'));
  assert.ok(productImageFiles.includes('/images/products/minyak_goreng_1l.jpeg'));
  assert.ok(productImageFiles.includes('/images/products/Pembersih_kamar_mandi_500ml.jpeg'));
  assert.ok(productImageFiles.includes('/images/products/Pembersih_lantai_ 700ml.jpeg'));
  assert.ok(productImageFiles.includes('/images/products/pengharum_ruangan225ml.jpeg'));
  assert.ok(productImageFiles.includes('/images/products/biskuit.jpeg'));
  assert.ok(productImageFiles.includes('/images/products/pentol_kuah_pedas.jpeg'));
  assert.ok(productImageFiles.includes('/images/products/nasi_telur_balado.jpeg'));
  assert.ok(productImageFiles.includes('/images/products/nasi_ayam_penyet.jpeg'));
  assert.ok(productImageFiles.includes('/images/products/laundry-detergent.jpg'));
  assert.ok(productImageFiles.includes('/images/products/obat_maag_sachet.jpeg'));
  assert.ok(productImageFiles.includes('/images/products/telur_ayam.jpeg'));
  assert.ok(productImageFiles.includes('/images/products/roti_isi.jpg'));
  assert.ok(productImageFiles.every((imagePath) => /\.(?:jpe?g|png|webp)$/i.test(imagePath)));
  assert.ok(!productImageFiles.some((imagePath) => /\/(?:atk|elektronik|kebersihan|kesehatan)\./i.test(imagePath)));
  assert.ok(isCategoryArtworkPath('https://localhost/images/products/makanan.svg?v=1'));
  assert.deepEqual(listProductImageFiles([
    'photo.jpg',
    'photo.jpeg',
    'photo.webp',
    'photo.png',
    'notes.txt',
    'atk.png',
    'elektronik.jpg',
    'kebersihan.webp',
    'kesehatan.png',
  ]), [
    '/images/products/photo.jpeg',
    '/images/products/photo.jpg',
    '/images/products/photo.png',
    '/images/products/photo.webp',
  ]);
});

test('nama produk dinormalisasi dan dicocokkan dengan file persis atau kata kunci', () => {
  const requestedProducts = {
    Biskuit: '/images/products/biskuit.jpeg',
    'Tempe Goreng': '/images/products/tempe_goreng.jpeg',
    'Telur Dadar': '/images/products/telur_dadar.jpeg',
    'Tahu Goreng': '/images/products/tahu_goreng.jpeg',
    'Sambal Tambahan': '/images/products/sambal_tambahan.jpeg',
    'Pentol Kuah': '/images/products/pentol_kuah_pedas.jpeg',
    'Nasi Telur Balado': '/images/products/nasi_telur_balado.jpeg',
    'Nasi Putih': '/images/products/nasi_putih.jpeg',
    'Nasi Ayam Penyet': '/images/products/nasi_ayam_penyet.jpeg',
    'Pembersih Kamar Mandi': '/images/products/Pembersih_kamar_mandi_500ml.jpeg',
    'Pembersih Lantai': '/images/products/Pembersih_lantai_ 700ml.jpeg',
    'Pengharum Ruangan': '/images/products/pengharum_ruangan225ml.jpeg',
    Detergen: '/images/products/laundry-detergent.jpg',
    'Obat Maag Sachet': '/images/products/obat_maag_sachet.jpeg',
  };
  for (const [name, imagePath] of Object.entries(requestedProducts)) {
    assert.equal(resolveProductImage(name, productImageFiles), imagePath);
  }
  assert.equal(normalizeProductName('Air mineral 600 ml'), 'air_mineral_600ml');
  assert.equal(resolveProductImage('Air mineral 600 ml', productImageFiles), '/images/products/air_mineral_600ml.jpg');
  assert.equal(resolveProductImage('Air mineral 1.5 L', productImageFiles), '/images/products/air_mineral_600ml_varian.jpg');
  assert.equal(resolveProductImage('Air galon isi ulang 19 L', productImageFiles), '/images/products/air_mineral_600ml_varian.jpg');
  assert.equal(resolveProductImage('Ati Ampela', productImageFiles), '/images/products/ati_ampela.jpeg');
  assert.equal(resolveProductImage('Gula pasir 1 KG', productImageFiles), '/images/products/gula_pasir_1kg.jpeg');
  assert.equal(resolveProductImage('Kantong-sampah, isi 20', productImageFiles), '/images/products/kantong_sampah_isi_20.jpeg');
  assert.equal(resolveProductImage('KERUPUK', productImageFiles), '/images/products/kerupuk.jpeg');
  assert.equal(resolveProductImage('Map kertas folio', productImageFiles), '/images/products/map_kertas_folio.jpeg');
  assert.equal(resolveProductImage('Minyak goreng 1 L', productImageFiles), '/images/products/minyak_goreng_1l.jpeg');
  assert.equal(resolveProductImage('Pembersih kamar mandi 500 ml', productImageFiles), '/images/products/Pembersih_kamar_mandi_500ml.jpeg');
  assert.equal(resolveProductImage('Pembersih lantai 700 ml', productImageFiles), '/images/products/Pembersih_lantai_ 700ml.jpeg');
  assert.equal(resolveProductImage('Pengharum ruangan 225 ml', productImageFiles), '/images/products/pengharum_ruangan225ml.jpeg');
  assert.equal(resolveProductImage('Nasi Putih', productImageFiles), '/images/products/nasi_putih.jpeg');
  assert.equal(resolveProductImage('Sambal Tambahan', productImageFiles), '/images/products/sambal_tambahan.jpeg');
  assert.equal(resolveProductImage('Tahu Goreng', productImageFiles), '/images/products/tahu_goreng.jpeg');
  assert.equal(resolveProductImage('Telur ayam 1 kg', productImageFiles), '/images/products/telur_ayam.jpeg');
  assert.equal(resolveProductImage('Telur Dadar', productImageFiles), '/images/products/telur_dadar.jpeg');
  assert.equal(resolveProductImage('Tempe Goreng', productImageFiles), '/images/products/tempe_goreng.jpeg');
  assert.equal(resolveProductImage('Obat maag cair sachet', productImageFiles), '/images/products/obat_maag_cair_sachet.jpeg');
  assert.equal(resolveProductImage('Susu UHT 250 ml', productImageFiles), '/images/products/susu_uht_cokelat_250ml.jpg');
  assert.equal(resolveProductImage('Roti isi siap santap', productImageFiles), '/images/products/roti_isi.jpg');
  assert.equal(resolveProductImage('Obat nyamuk lotion', productImageFiles), '/images/products/obat_nyamuk_lotion.jpg');
  assert.equal(resolveProductImage('Paracetamol 500 mg', productImageFiles), '/images/products/obat_demam_dewasa.jpg');
  assert.equal(resolveProductImage('Pensil mekanik 0,5 mm', productImageFiles), '/images/products/pulpen_hitam_05mm.jpg');
  assert.equal(resolveProductImage('Produk xyz tanpa gambar khusus', productImageFiles), null);
});

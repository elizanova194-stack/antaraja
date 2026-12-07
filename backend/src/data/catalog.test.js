import assert from 'node:assert/strict';
import { existsSync } from 'node:fs';
import { resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import test from 'node:test';
import { productImageByName, productImageFor, productImages, products, stores } from './catalog.js';

test('Warung Asyik memiliki menu utama anak kos dengan harga dan stok', () => {
  const requiredMenu = [
    'Nasi Goreng',
    'Ayam Geprek',
    'Ayam Bakar',
    'Ati Ampela',
    'Nasi Putih',
    'Soto Ayam',
    'Ayam Goreng',
    'Es Teh',
    'Es Jeruk',
  ];
  const warungMenu = products.filter(([storeName]) => storeName === 'Warung Asyik');
  const menuNames = new Set(warungMenu.map(([, name]) => name));

  assert.ok(stores.some((store) => store.name === 'Warung Asyik' && store.type === 'Makanan & Minuman'));
  for (const name of requiredMenu) {
    const item = warungMenu.find(([, productName]) => productName === name);
    assert.ok(item, `Menu ${name} harus tersedia.`);
    assert.ok(item[4] > 0, `Harga ${name} harus lebih besar dari nol.`);
    assert.ok(item[5] > 0, `Stok ${name} harus tersedia.`);
  }
  assert.equal(menuNames.size, warungMenu.length);
});

test('fallback kategori tetap memakai ilustrasi SVG lokal', () => {
  assert.ok(products.every(([, , category]) => productImages[category]?.startsWith('/images/products/')));
  assert.ok(Object.values(productImages).every((imagePath) => imagePath.endsWith('.svg')));
});

test('produk utama memakai foto lokal yang sesuai dan berbeda untuk binder serta buku', () => {
  const imageDirectory = fileURLToPath(new URL('../../../frontend/public/images/products/', import.meta.url));
  const expectedPhotos = [
    'Nasi Goreng',
    'Ayam Geprek',
    'Ayam Bakar',
    'Ayam Goreng',
    'Soto Ayam',
    'Es Teh',
    'Es Jeruk',
    'Beras 5 kg',
    'Sabun mandi cair 250 ml',
    'Detergen bubuk 800 g',
    'Buku tulis 38 lembar',
    'Binder A5 20 ring',
    'Kabel charger USB-C 1 m',
    'Earphone kabel 3.5 mm',
  ];

  for (const name of expectedPhotos) {
    const imagePath = productImageByName[name];
    assert.ok(imagePath, `Foto untuk ${name} harus tersedia.`);
  }
  for (const [name, imagePath] of Object.entries(productImageByName)) {
    assert.ok(existsSync(resolve(imageDirectory, imagePath.replace('/images/products/', ''))), `File ${imagePath} untuk ${name} harus tersedia.`);
  }
  assert.notEqual(productImageByName['Binder A5 20 ring'], productImageByName['Buku tulis 38 lembar']);
  assert.equal(productImageFor('Produk tanpa foto khusus', 'Makanan & Minuman'), productImages['Makanan & Minuman']);
});

test('produk katalog memakai foto spesifik yang tersedia untuk aset utama', () => {
  const expectedMappings = {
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
    'Obat maag sachet': '/images/products/obat_maag_sachet.jpeg',
    'Ati Ampela': '/images/products/ati_ampela.jpeg',
    'Air mineral 600 ml': '/images/products/air_mineral_600ml.jpg',
    'Gula pasir 1 kg': '/images/products/gula_pasir_1kg.jpeg',
    'Kantong sampah isi 20': '/images/products/kantong_sampah_isi_20.jpeg',
    Kerupuk: '/images/products/kerupuk.jpeg',
    'Map kertas folio': '/images/products/map_kertas_folio.jpeg',
    'Minyak goreng 1 L': '/images/products/minyak_goreng_1l.jpeg',
    'Obat nyamuk lotion': '/images/products/obat_nyamuk_lotion.jpg',
    'Roti isi siap santap': '/images/products/roti_isi.jpg',
    'Susu UHT 250 ml': '/images/products/susu_uht_cokelat_250ml.jpg',
    'Kopi susu gula aren': '/images/products/kopi_susu_gula_aren.jpg',
    'Es kopi susu pandan': '/images/products/es_kopi_susu_pandan.jpg',
    'Mi instan goreng': '/images/products/mie_instangoreng.jpg',
    'Keripik singkong balado': '/images/products/keripik_singkong_balado.jpg',
    'Binder A5 20 ring': '/images/products/binder_a5_20_ring.jpg',
    'Kabel charger USB-C 1 m': '/images/products/kabel_charger_usb_c_1m.jpg',
    'Minyak kayu putih 30 ml': '/images/products/minyak_kayu_putih_30ml.jpg',
  };

  for (const [name, imagePath] of Object.entries(expectedMappings)) {
    assert.equal(productImageByName[name], imagePath);
  }
});

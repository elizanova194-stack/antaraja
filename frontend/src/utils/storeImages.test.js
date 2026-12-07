import assert from 'node:assert/strict';
import { readdirSync } from 'node:fs';
import { basename } from 'node:path';
import { fileURLToPath } from 'node:url';
import test from 'node:test';
import { storeImageFor } from './storeImages.js';

const storeImageDirectory = fileURLToPath(new URL('../../public/images/stores/', import.meta.url));
const storeImageFiles = readdirSync(storeImageDirectory);

test('nama toko memakai foto lokal yang tersedia', () => {
  const expectedImages = {
    'Warung Asyik': '/images/stores/warung_asyik.jpeg',
    'Kedai Kopi': '/images/stores/kedai_kopi.jpeg',
    'ATK & Elektronik': '/images/stores/atk_balunijuk.jpeg',
    'DD Mart': '/images/stores/dd_mart.jpeg',
    'Jose Sembako': '/images/stores/jose_sembako.jpeg',
    'Melia Jaya': '/images/stores/melia_jaya.jpeg',
    'Toko Mora': '/images/stores/mora_sembako.jpeg',
    Sanov: '/images/stores/sanov_sembako.jpeg',
  };

  for (const [nama_toko, imagePath] of Object.entries(expectedImages)) {
    assert.equal(storeImageFor({ nama_toko }), imagePath);
    assert.ok(storeImageFiles.includes(basename(imagePath)), `File ${imagePath} harus tersedia.`);
  }
});

test('jenis toko memakai foto lokal kategori dan toko yang tidak dikenal aman', () => {
  assert.equal(storeImageFor({ nama_toko: 'Warung Baru', jenis_toko: 'Makanan' }), '/images/stores/warung_asyik.jpeg');
  assert.equal(storeImageFor({ nama_toko: 'Toko Baru', jenis_toko: 'Minimarket' }), '/images/stores/dd_mart.jpeg');
  assert.equal(storeImageFor({ nama_toko: 'Toko Baru', jenis_toko: 'Lainnya' }), null);
});

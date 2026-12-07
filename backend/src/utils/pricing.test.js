import test from 'node:test';
import assert from 'node:assert/strict';
import { createQuote, straightLineDistanceKm } from './pricing.js';

test('menghitung ongkir dari jarak garis lurus dan mempertahankan jarak jalan untuk rute', () => {
  const tariffDistanceKm = straightLineDistanceKm(
    { longitude: 0, latitude: 0 },
    { longitude: 0.021, latitude: 0 },
  );
  const quote = createQuote(
    { distanceKm: 5.67, durationSeconds: 601 },
    { tarif_dasar: 3000, tarif_per_km: 1500 },
    tariffDistanceKm,
  );

  assert.deepEqual(quote, {
    jarak_km: 5.67,
    jarak_tarif_km: 2.34,
    estimasi_menit: 11,
    biaya_pengantaran: 6510,
  });
});

test('estimasi minimum satu menit dan tarif dasar tetap berlaku untuk jarak nol', () => {
  const quote = createQuote(
    { distanceKm: 0, durationSeconds: 0 },
    { tarif_dasar: 3000, tarif_per_km: 1500 },
    straightLineDistanceKm(
      { longitude: 0, latitude: 0 },
      { longitude: 0, latitude: 0 },
    ),
  );

  assert.equal(quote.estimasi_menit, 1);
  assert.equal(quote.jarak_tarif_km, 0);
  assert.equal(quote.biaya_pengantaran, 3000);
});

test('jarak garis lurus membulatkan ke atas pada dua desimal', () => {
  assert.equal(straightLineDistanceKm(
    { longitude: 0, latitude: 0 },
    { longitude: 1, latitude: 0 },
  ), 111.2);
});

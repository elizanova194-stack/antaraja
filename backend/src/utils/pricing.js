export function straightLineDistanceKm(origin, destination) {
  const coordinates = [
    Number(origin.longitude),
    Number(origin.latitude),
    Number(destination.longitude),
    Number(destination.latitude),
  ];
  if (!coordinates.every(Number.isFinite)
    || Math.abs(coordinates[0]) > 180 || Math.abs(coordinates[2]) > 180
    || Math.abs(coordinates[1]) > 90 || Math.abs(coordinates[3]) > 90) {
    throw new TypeError('Koordinat untuk perhitungan jarak garis lurus tidak valid.');
  }

  const radians = (degrees) => degrees * Math.PI / 180;
  const latitudeDelta = radians(coordinates[3] - coordinates[1]);
  const longitudeDelta = radians(coordinates[2] - coordinates[0]);
  const originLatitude = radians(coordinates[1]);
  const destinationLatitude = radians(coordinates[3]);
  const haversine = Math.sin(latitudeDelta / 2) ** 2
    + Math.cos(originLatitude) * Math.cos(destinationLatitude) * Math.sin(longitudeDelta / 2) ** 2;
  const boundedHaversine = Math.min(1, Math.max(0, haversine));
  const distance = 6371 * 2 * Math.atan2(Math.sqrt(boundedHaversine), Math.sqrt(1 - boundedHaversine));
  return Math.max(0, Math.ceil(distance * 100 - Number.EPSILON) / 100);
}

export function createQuote(route, area, tariffDistanceKm) {
  const baseFee = Number(area.tarif_dasar);
  const ratePerKm = Number(area.tarif_per_km);
  const distanceKm = Number(tariffDistanceKm);
  if (![baseFee, ratePerKm, distanceKm].every(Number.isFinite)
    || baseFee < 0 || ratePerKm < 0 || distanceKm < 0) {
    throw new TypeError('Tarif atau jarak untuk perhitungan ongkir tidak valid.');
  }
  const deliveryFee = Math.ceil(baseFee + distanceKm * ratePerKm);

  return {
    jarak_km: route.distanceKm,
    jarak_tarif_km: distanceKm,
    estimasi_menit: Math.max(1, Math.ceil(route.durationSeconds / 60)),
    biaya_pengantaran: deliveryFee,
  };
}

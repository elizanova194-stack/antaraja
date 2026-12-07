import { httpError } from '../middleware/errors.js';

const ROUTING_TIMEOUT_MS = 10000;

export async function getRoadRoute(origin, destination) {
  const baseUrl = (process.env.OSRM_BASE_URL || 'https://router.project-osrm.org').replace(/\/+$/, '');
  const coordinates = `${origin.longitude},${origin.latitude};${destination.longitude},${destination.latitude}`;
  const url = `${baseUrl}/route/v1/driving/${coordinates}?overview=full&geometries=geojson&steps=false`;
  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), ROUTING_TIMEOUT_MS);

  try {
    const response = await fetch(url, { signal: controller.signal });
    if (!response.ok) {
      throw httpError(502, 'Layanan pencarian rute sedang tidak tersedia.');
    }

    const data = await response.json();
    const route = data.routes?.[0];
    if (data.code !== 'Ok' || !route || !Number.isFinite(route.distance) || route.distance < 0
      || !Number.isFinite(route.duration) || route.duration < 0 || !Array.isArray(route.geometry?.coordinates)) {
      throw httpError(422, 'Rute jalan antara toko dan kos tidak ditemukan.');
    }

    if (route.geometry.coordinates.length < 2 || route.geometry.coordinates.length > 20000) {
      throw httpError(502, 'Layanan rute mengembalikan geometri yang tidak valid.');
    }
    if (route.geometry.coordinates.some((point) => !Array.isArray(point)
      || point.length < 2 || !Number.isFinite(point[0]) || !Number.isFinite(point[1])
      || Math.abs(point[0]) > 180 || Math.abs(point[1]) > 90)) {
      throw httpError(502, 'Layanan rute mengembalikan koordinat yang tidak valid.');
    }

    return {
      distanceKm: Math.ceil((route.distance / 10) - Number.EPSILON) / 100,
      durationSeconds: route.duration,
      coordinates: route.geometry.coordinates,
    };
  } catch (error) {
    if (error.name === 'AbortError') {
      throw httpError(504, 'Layanan pencarian rute melewati batas waktu. Coba lagi.');
    }

    if (error.status) {
      throw error;
    }

    throw httpError(502, 'Tidak dapat menghubungi layanan pencarian rute. Coba lagi nanti.');
  } finally {
    clearTimeout(timeout);
  }
}

export function coordinatesToWkt(coordinates) {
  return `LINESTRING(${coordinates.map(([longitude, latitude]) => {
    if (!Number.isFinite(longitude) || !Number.isFinite(latitude)) {
      throw httpError(502, 'Geometri rute tidak valid.');
    }
    return `${longitude} ${latitude}`;
  }).join(',')})`;
}

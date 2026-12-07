const API_URL = import.meta.env.VITE_API_URL || 'http://localhost:4000/api';

export async function api(path, options = {}) {
  const headers = { 'Content-Type': 'application/json', ...options.headers };
  const token = localStorage.getItem('antaraja-admin-token');
  if (token) headers.Authorization = `Bearer ${token}`;

  let response;
  try {
    response = await fetch(`${API_URL}${path}`, { ...options, headers });
  } catch {
    throw new Error('API belum dapat dihubungi. Pastikan backend sedang berjalan.');
  }

  if (response.status === 204) return null;
  let data;
  try {
    data = await response.json();
  } catch {
    if (response.ok) throw new Error('Respons API tidak valid.');
    data = {};
  }
  if (!response.ok) throw new Error(data.message || `Permintaan gagal (${response.status}).`);
  return data;
}

export function postJson(path, body) {
  return api(path, { method: 'POST', body: JSON.stringify(body) });
}

export function putJson(path, body) {
  return api(path, { method: 'PUT', body: JSON.stringify(body) });
}

export function patchJson(path, body) {
  return api(path, { method: 'PATCH', body: JSON.stringify(body) });
}

export const formatRupiah = (value) => new Intl.NumberFormat('id-ID', {
  style: 'currency',
  currency: 'IDR',
  maximumFractionDigits: 0,
}).format(Number(value || 0));

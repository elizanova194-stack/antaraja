import { ArrowLeft, ArrowRight, Bike, Check, Clock3, MapPin, PackageCheck, Search, Truck } from 'lucide-react';
import { useEffect, useMemo, useRef, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { api, formatRupiah } from '../api.js';
import Loading from '../components/Loading.jsx';
import MapPreview from '../components/MapPreview.jsx';

const stages = ['Menunggu', 'Dikonfirmasi', 'Diproses', 'Dalam Pengantaran', 'Selesai'];
const stageLabels = {
  Menunggu: 'Menunggu diproses',
  'Dalam Pengantaran': 'Kurir sedang jalan',
  Selesai: 'Tiba di tujuan',
  Terkirim: 'Tiba di tujuan',
};
const noRouteCoordinates = [];

function normalizeOrderResponse(result) {
  if (!result || typeof result !== 'object' || Array.isArray(result)) {
    throw new Error('Respons pesanan tidak valid.');
  }
  const trackingCode = result.kode_tracking || result.tracking_code || result.trackingCode;
  if (typeof trackingCode !== 'string' || !trackingCode.trim()) {
    throw new Error('Kode lacak tidak tersedia pada respons pesanan.');
  }
  return {
    ...result,
    kode_tracking: trackingCode.trim().toUpperCase(),
    items: Array.isArray(result.items)
      ? result.items.filter((item) => item && typeof item === 'object' && !Array.isArray(item))
      : [],
  };
}

function validCoordinate(longitude, latitude) {
  const lon = Number(longitude);
  const lat = Number(latitude);
  if (longitude === null || longitude === undefined || longitude === ''
    || latitude === null || latitude === undefined || latitude === ''
    || !Number.isFinite(lon) || !Number.isFinite(lat) || Math.abs(lon) > 180 || Math.abs(lat) > 90) {
    return null;
  }
  return { latitude: lat, longitude: lon };
}

function parseRoute(routeValue) {
  if (!routeValue) return null;
  try {
    let geometry = typeof routeValue === 'string' ? JSON.parse(routeValue) : routeValue;
    if (geometry?.type === 'Feature') geometry = geometry.geometry;
    if (geometry?.type !== 'LineString' || !Array.isArray(geometry.coordinates)) return null;
    const coordinates = geometry.coordinates.filter((coordinate) => Array.isArray(coordinate)
      && coordinate[0] !== null && coordinate[0] !== undefined && coordinate[0] !== ''
      && coordinate[1] !== null && coordinate[1] !== undefined && coordinate[1] !== ''
      && Number.isFinite(Number(coordinate[0]))
      && Number.isFinite(Number(coordinate[1]))
      && Math.abs(Number(coordinate[0])) <= 180
      && Math.abs(Number(coordinate[1])) <= 90)
      .map(([longitude, latitude]) => [Number(longitude), Number(latitude)]);
    return coordinates.length ? { type: 'LineString', coordinates } : null;
  } catch {
    return null;
  }
}

function TrackingPage() {
  const { code } = useParams();
  const navigate = useNavigate();
  const [query, setQuery] = useState(code || '');
  const [order, setOrder] = useState(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [clockNow, setClockNow] = useState(Date.now());
  const fallbackStart = useRef(null);

  async function loadOrder(trackingCode) {
    setLoading(true);
    setError('');
    setOrder(null);
    try {
      const result = await api(`/orders/${encodeURIComponent(trackingCode.trim().toUpperCase())}`);
      setOrder(normalizeOrderResponse(result));
    } catch (requestError) {
      setError(requestError.message);
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    if (!code) return undefined;

    let active = true;
    let firstRequest = true;
    const trackingCode = code.trim().toUpperCase();
    setQuery(trackingCode);

    async function refreshOrder() {
      if (firstRequest) {
        setLoading(true);
        setOrder(null);
      }
      setError('');
      try {
        const result = await api(`/orders/${encodeURIComponent(trackingCode)}`);
        if (active) setOrder(normalizeOrderResponse(result));
      } catch (requestError) {
        if (active) setError(requestError.message);
      } finally {
        if (active) setLoading(false);
        firstRequest = false;
      }
    }

    refreshOrder();
    const interval = setInterval(refreshOrder, 15000);
    return () => {
      active = false;
      clearInterval(interval);
    };
  }, [code]);

  function submit(event) {
    event.preventDefault();
    const trackingCode = query.trim().toUpperCase();
    if (!trackingCode) return;
    if (trackingCode === code?.toUpperCase()) loadOrder(trackingCode);
    else navigate(`/lacak/${trackingCode}`);
  }

  const currentStage = order?.status_pesanan === 'Terkirim'
    ? stages.indexOf('Selesai')
    : stages.indexOf(order?.status_pesanan);
  const cancelled = order?.status_pesanan === 'Dibatalkan';
  const statusLabel = stageLabels[order?.status_pesanan] || order?.status_pesanan;
  const route = useMemo(() => parseRoute(order?.rute_geojson), [order?.rute_geojson]);
  const routeCoordinates = route?.coordinates || noRouteCoordinates;
  const store = useMemo(() => order
    ? validCoordinate(order.toko_longitude, order.toko_latitude)
      || (routeCoordinates[0] ? validCoordinate(routeCoordinates[0][0], routeCoordinates[0][1]) : null)
    : null, [order, routeCoordinates]);
  const dorm = useMemo(() => order
    ? (routeCoordinates.length
      ? validCoordinate(...routeCoordinates[routeCoordinates.length - 1])
      : null)
      || validCoordinate(order.kos_longitude, order.kos_latitude)
    : null, [order, routeCoordinates]);
  const mapAvailable = Boolean(store && dorm);
  const isComplete = ['Selesai', 'Terkirim'].includes(order?.status_pesanan)
    || ['Selesai', 'Terkirim'].includes(order?.status_pengantaran);
  const isInTransit = order?.status_pesanan === 'Dalam Pengantaran'
    || order?.status_pengantaran === 'Dalam Perjalanan';
  const serverStart = Date.parse(order?.waktu_mulai || '');

  useEffect(() => {
    if (isInTransit && !Number.isFinite(serverStart)) {
      fallbackStart.current = fallbackStart.current || Date.now();
    } else {
      fallbackStart.current = null;
    }
  }, [isInTransit, serverStart]);

  useEffect(() => {
    if (!isInTransit) return undefined;
    const interval = setInterval(() => setClockNow(Date.now()), 1000);
    return () => clearInterval(interval);
  }, [isInTransit]);

  const estimateMinutes = Math.max(1, Number(order?.estimasi_menit) || 1);
  const tripDurationMs = Math.max(estimateMinutes * 60 * 1000, 30000);
  const tripStart = Number.isFinite(serverStart) ? serverStart : fallbackStart.current || clockNow;
  const elapsedMs = Math.max(0, clockNow - tripStart);
  const courierProgress = isComplete ? 1 : isInTransit ? Math.min(1, elapsedMs / tripDurationMs) : 0;
  const minutesRemaining = isComplete ? 0 : Math.max(0, Math.ceil((tripDurationMs - elapsedMs) / 60000));

  return (
    <div className="mx-auto max-w-6xl px-4 pb-16 pt-8 sm:px-6 sm:pt-12 lg:px-8">
      <Link to="/" className="inline-flex items-center gap-2 text-sm font-bold text-slate-500 hover:text-brand-700"><ArrowLeft size={17} /> Kembali ke toko</Link>
      <div className="mx-auto mt-7 max-w-2xl">
        <p className="text-xs font-bold uppercase tracking-wider text-brand-700">Lacak pesanan</p>
        <h1 className="mt-2 text-3xl font-bold tracking-tight text-slate-900 sm:text-4xl">Cek status pengantaran</h1>
        <p className="mt-2 text-sm leading-6 text-slate-600">Masukkan kode lacak yang kamu dapat setelah memesan.</p>
      </div>
      <form onSubmit={submit} className="mx-auto mt-5 flex max-w-2xl flex-col gap-2 rounded-xl border border-slate-200 bg-white p-2 sm:flex-row">
        <label className="flex min-w-0 flex-1 items-center gap-3 px-3"><Search size={19} className="shrink-0 text-slate-400" /><input value={query} onChange={(event) => setQuery(event.target.value.toUpperCase())} placeholder="Contoh: 4AK8M2QR7XCD" className="w-full border-0 bg-transparent py-3 font-mono text-base font-black tracking-widest text-slate-950 outline-none placeholder:font-sans placeholder:text-sm placeholder:font-semibold placeholder:tracking-normal" aria-label="Kode lacak pesanan" /></label>
        <button type="submit" disabled={!query.trim() || loading} className="inline-flex items-center justify-center gap-2 rounded-lg bg-brand-600 px-6 py-3 text-sm font-bold text-white transition hover:bg-brand-700 disabled:cursor-not-allowed disabled:bg-slate-300">Lacak <ArrowRight size={16} /></button>
      </form>

      <div className="mx-auto mt-4 max-w-xl">
        {error && <div className="rounded-2xl border border-rose-200 bg-rose-50 px-4 py-3 text-sm font-bold text-rose-700">{error}</div>}
      </div>
      {loading && <div className="mx-auto mt-4 max-w-xl"><Loading label="Mencari pesananmu..." /></div>}

      {order && (
        <section className="mx-auto mt-8 grid max-w-6xl gap-5 lg:grid-cols-[1.15fr_.85fr]">
          <div className="rounded-xl border border-slate-200 bg-white p-5 sm:p-7">
            <div className="flex flex-wrap items-start justify-between gap-4">
              <div>
                <p className="text-xs font-black uppercase tracking-[.15em] text-slate-400">Kode pesanan</p>
                <p className="mt-1 font-mono text-xl font-black tracking-widest text-slate-950">{order.kode_tracking}</p>
              </div>
              <span className={`rounded-full px-3 py-2 text-xs font-black ${cancelled ? 'bg-rose-100 text-rose-700' : 'bg-brand-50 text-brand-700'}`}>{statusLabel}</span>
            </div>
            <div className="mt-6 rounded-xl border border-slate-200 bg-slate-50 p-4">
              <p className="text-sm font-bold text-slate-500">Hai, {order.nama_pemesan} 👋</p>
              <h2 className="mt-1 text-2xl font-black text-slate-950">Pesanan dari {order.nama_toko}</h2>
              <p className="mt-2 flex items-center gap-2 text-sm font-semibold text-slate-500"><MapPin size={16} className="text-brand-600" /> Tujuan {order.nama_kos}</p>
            </div>

            {!cancelled ? (
              <ol className="mt-7 space-y-0">
                {stages.map((stage, index) => {
                  const done = currentStage >= index;
                  const current = currentStage === index;
                  return (
                    <li key={stage} className="relative flex min-h-[61px] gap-4">
                      {index < stages.length - 1 && <span className={`absolute left-[15px] top-8 h-[calc(100%-7px)] w-0.5 ${currentStage > index ? 'bg-brand-500' : 'bg-slate-200'}`} />}
                      <span className={`relative z-10 grid h-8 w-8 shrink-0 place-items-center rounded-xl ${done ? 'bg-brand-600 text-white' : 'border-2 border-slate-200 bg-white text-slate-300'}`}>{done ? <Check size={16} strokeWidth={3} /> : <span className="text-xs font-black">{index + 1}</span>}</span>
                      <div className="pb-5">
                        <p className={`text-sm font-extrabold ${done ? 'text-slate-950' : 'text-slate-400'}`}>{stageLabels[stage] || stage}</p>
                        {current && <p className="mt-1 text-xs font-semibold text-brand-700">Status terakhir pesananmu</p>}
                      </div>
                    </li>
                  );
                })}
              </ol>
            ) : (
              <div className="mt-6 rounded-2xl bg-rose-50 p-4 text-sm font-bold text-rose-700">Pesanan ini dibatalkan. Silakan hubungi pengelola jika perlu bantuan.</div>
            )}
            {order.status_pengantaran && (
              <div className="mt-2 flex items-center gap-3 rounded-2xl border border-slate-200 p-4">
                <span className="grid h-10 w-10 place-items-center rounded-xl bg-brand-50 text-brand-700"><Truck size={20} /></span>
                <div className="flex-1"><p className="text-[11px] font-black uppercase tracking-wider text-slate-400">Status kurir</p><p className="font-extrabold">{order.status_pengantaran}</p></div>
                <div className="text-right"><p className="text-[11px] font-black uppercase tracking-wider text-slate-400">Estimasi awal</p><p className="font-extrabold">{order.estimasi_menit ?? '—'} menit</p></div>
              </div>
            )}
          </div>

          <div className="space-y-5">
            {mapAvailable ? (
              <MapPreview
                route={route}
                store={store}
                dorm={dorm}
                showCourier={!cancelled}
                courierProgress={courierProgress}
                className="h-64"
              />
            ) : (
              <div className="flex min-h-48 flex-col justify-center rounded-xl border border-slate-200 bg-white p-6">
                <span className="grid h-11 w-11 place-items-center rounded-lg bg-slate-100 text-brand-700"><Bike size={22} /></span>
                <p className="mt-4 font-semibold text-slate-900">Peta belum tersedia</p>
                <p className="mt-1 text-sm leading-6 text-slate-500">Koordinat toko atau kos belum dapat dibaca. Status pesanan dan estimasi tetap bisa dilihat di bawah.</p>
              </div>
            )}
            <div className="rounded-xl border border-slate-200 bg-white p-5">
              <div className="flex items-start gap-3">
                <span className="grid h-10 w-10 shrink-0 place-items-center rounded-xl bg-sky-50 text-brand-700"><Bike size={20} /></span>
                <div className="min-w-0 flex-1">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <p className="font-semibold text-slate-900">Pergerakan kurir</p>
                      <span className="rounded-md bg-sky-50 px-2.5 py-1 text-xs font-semibold text-brand-700">
                      {cancelled ? 'Dibatalkan' : isComplete ? 'Tiba di kos' : isInTransit ? `${Math.round(courierProgress * 100)}%` : 'Menunggu di toko'}
                    </span>
                  </div>
                  <p className="mt-1 text-xs leading-5 text-slate-500">
                    {cancelled
                      ? 'Perjalanan tidak dilanjutkan.'
                      : isComplete
                        ? 'Kurir telah tiba di titik kos tujuan.'
                        : isInTransit
                          ? minutesRemaining > 0
                            ? `Estimasi tiba sekitar ${minutesRemaining} menit lagi.`
                            : 'Estimasi perjalanan tercapai; menunggu konfirmasi pengelola.'
                          : `Kurir berangkat setelah pesanan diproses. Estimasi awal ${estimateMinutes} menit.`}
                  </p>
                  <div className="mt-3 h-2 overflow-hidden rounded-full bg-slate-100">
                    <div className="h-full rounded-full bg-brand-600 transition-[width] duration-700" style={{ width: `${cancelled ? 0 : Math.round(courierProgress * 100)}%` }} />
                  </div>
                  {mapAvailable && !route && <p className="mt-2 text-[11px] font-semibold text-slate-400">Rute jalan belum tersedia; posisi disimulasikan pada garis langsung toko–kos.</p>}
                </div>
              </div>
            </div>
            <div className="rounded-xl border border-slate-200 bg-white p-5 sm:p-6">
              <h3 className="font-semibold text-slate-900">Ringkasan belanja</h3>
              <div className="mt-4 space-y-3">
                {order.items.map((item, index) => (
                  <div key={`${item.nama_produk}-${index}`} className="flex items-start justify-between gap-3 text-sm">
                    <span className="font-semibold text-slate-600">{item.jumlah}× {item.nama_produk}</span><span className="font-extrabold">{formatRupiah(item.subtotal)}</span>
                  </div>
                ))}
              </div>
              {order.catatan && <p className="mt-4 rounded-xl bg-amber-50 p-3 text-xs font-semibold text-amber-800">Catatan: {order.catatan}</p>}
              <div className="my-4 border-t border-dashed border-slate-200" />
              <div className="flex justify-between text-sm"><span className="font-semibold text-slate-500">Belanja</span><span className="font-extrabold">{formatRupiah(order.total_harga)}</span></div>
              <div className="mt-2 flex justify-between text-sm"><span className="font-semibold text-slate-500">Ongkir · {order.jarak_km ?? '—'} km</span><span className="font-extrabold">{formatRupiah(order.biaya_pengantaran)}</span></div>
              <div className="mt-4 flex items-end justify-between"><span className="font-black">Total bayar</span><span className="text-2xl font-black text-brand-700">{formatRupiah(Number(order.total_harga) + Number(order.biaya_pengantaran))}</span></div>
              <p className="mt-2 inline-flex items-center gap-1.5 text-xs font-semibold text-slate-400"><Clock3 size={13} /> Dipesan {new Date(order.tanggal_pesanan).toLocaleString('id-ID')}</p>
            </div>
          </div>
        </section>
      )}
    </div>
  );
}

export default TrackingPage;

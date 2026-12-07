import { ArrowLeft, ArrowRight, Boxes, Building2, Check, ChevronDown, CircleDollarSign, Clock3, LayoutDashboard, LogOut, MapPinned, PackageCheck, Pencil, Plus, RefreshCw, Store, Trash2, Truck, X } from 'lucide-react';
import { useEffect, useMemo, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { api, formatRupiah, patchJson, postJson, putJson } from '../api.js';
import Loading from '../components/Loading.jsx';

const orderStatuses = ['Menunggu', 'Dikonfirmasi', 'Diproses', 'Dalam Pengantaran', 'Selesai', 'Dibatalkan'];
const deliveryStatuses = ['Menunggu', 'Diambil', 'Dalam Perjalanan', 'Selesai', 'Gagal'];
const productCategories = ['Makanan & Minuman', 'Sembako', 'Kebersihan Kos', 'ATK & Kuliah', 'Elektronik', 'Kesehatan'];

const entityConfig = {
  stores: {
    title: 'Toko', id: 'toko_id', endpoint: 'stores', icon: Store, canDelete: true,
    fields: [
      { name: 'nama_toko', label: 'Nama toko', required: true },
      { name: 'jenis_toko', label: 'Jenis toko' },
      { name: 'alamat', label: 'Alamat', required: true },
      { name: 'wilayah_id', label: 'Wilayah layanan', type: 'area', required: true },
      { name: 'longitude', label: 'Longitude', type: 'number', step: 'any', required: true },
      { name: 'latitude', label: 'Latitude', type: 'number', step: 'any', required: true },
    ],
  },
  products: {
    title: 'Produk', id: 'produk_id', endpoint: 'products', icon: Boxes, canDelete: false,
    fields: [
      { name: 'toko_id', label: 'Toko', type: 'store', required: true },
      { name: 'nama_produk', label: 'Nama produk', required: true },
      { name: 'kategori', label: 'Kategori', type: 'category', required: true },
      { name: 'deskripsi', label: 'Deskripsi', type: 'textarea' },
      { name: 'harga', label: 'Harga', type: 'number', min: '1', required: true },
      { name: 'stok', label: 'Stok tersedia', type: 'number', min: '0', required: true },
      { name: 'gambar_url', label: 'URL gambar' },
    ],
  },
  dorms: {
    title: 'Kos', id: 'kos_id', endpoint: 'dorms', icon: Building2, canDelete: true,
    fields: [
      { name: 'nama_kos', label: 'Nama kos', required: true },
      { name: 'alamat', label: 'Alamat' },
      { name: 'wilayah_id', label: 'Wilayah layanan', type: 'area', required: true },
      { name: 'longitude', label: 'Longitude', type: 'number', step: 'any', required: true },
      { name: 'latitude', label: 'Latitude', type: 'number', step: 'any', required: true },
    ],
  },
  'service-areas': {
    title: 'Wilayah', id: 'wilayah_id', endpoint: 'service-areas', icon: MapPinned, canDelete: true,
    fields: [
      { name: 'nama_wilayah', label: 'Nama wilayah', required: true },
      { name: 'keterangan', label: 'Keterangan', type: 'textarea' },
      { name: 'tarif_dasar', label: 'Tarif dasar (Rp)', type: 'number', min: '0', required: true },
      { name: 'tarif_per_km', label: 'Tarif per km (Rp)', type: 'number', min: '0', required: true },
      { name: 'aktif', label: 'Wilayah aktif', type: 'checkbox' },
      { name: 'batas_wkt', label: 'Batas polygon WKT (SRID 4326)', type: 'textarea', required: true, wide: true },
    ],
  },
};

function AdminPage() {
  const [token, setToken] = useState(() => localStorage.getItem('antaraja-admin-token'));
  const [admin, setAdmin] = useState(null);
  const [page, setPage] = useState('dashboard');
  const navigate = useNavigate();

  useEffect(() => {
    if (!token) return;
    api('/auth/admin/me')
      .then(setAdmin)
      .catch(() => {
        localStorage.removeItem('antaraja-admin-token');
        setToken(null);
      });
  }, [token]);

  function logout() {
    localStorage.removeItem('antaraja-admin-token');
    setToken(null);
    setAdmin(null);
    navigate('/admin');
  }

  if (!token) return <AdminLogin onLogin={(result) => {
    localStorage.setItem('antaraja-admin-token', result.token);
    setToken(result.token);
    setAdmin(result.admin);
  }} />;
  if (!admin) return <div className="min-h-[65vh]"><Loading label="Memeriksa sesi admin..." /></div>;

  return <AdminDashboard admin={admin} page={page} setPage={setPage} logout={logout} />;
}

function AdminLogin({ onLogin }) {
  const navigate = useNavigate();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  async function submit(event) {
    event.preventDefault();
    setLoading(true);
    setError('');
    try {
      const result = await postJson('/auth/admin/login', { email, password });
      onLogin(result);
    } catch (requestError) {
      setError(requestError.message);
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="flex min-h-[calc(100vh-72px)] items-center justify-center bg-slate-50 px-4 py-12">
      <form onSubmit={submit} className="w-full max-w-md rounded-xl border border-slate-200 bg-white p-7 sm:p-9">
        <button type="button" onClick={() => navigate('/')} className="mb-8 inline-flex items-center gap-2 text-sm font-bold text-slate-500 hover:text-brand-700"><ArrowLeft size={17} /> Kembali ke beranda</button>
        <span className="grid h-12 w-12 place-items-center rounded-lg bg-sky-50 text-brand-700"><LayoutDashboard size={24} /></span>
        <p className="mt-5 text-xs font-bold uppercase tracking-wider text-brand-700">Area pengelola</p>
        <h1 className="mt-2 text-3xl font-bold tracking-tight text-slate-900">Masuk admin</h1>
        <p className="mt-2 text-sm leading-6 text-slate-500">Kelola pesanan dan layanan AntarAja Balunijuk.</p>
        {error && <div className="mt-5 rounded-2xl border border-rose-200 bg-rose-50 px-4 py-3 text-sm font-bold text-rose-700">{error}</div>}
        <label className="mt-6 block"><span className="label-text">Email admin</span><input required type="email" autoComplete="username" value={email} onChange={(event) => setEmail(event.target.value)} className="input-field" placeholder="admin@antaraja.local" /></label>
        <label className="mt-4 block"><span className="label-text">Kata sandi</span><input required type="password" autoComplete="current-password" value={password} onChange={(event) => setPassword(event.target.value)} className="input-field" placeholder="Kata sandi admin" /></label>
        <button disabled={loading} className="button-primary mt-6 w-full py-4 disabled:bg-slate-300">{loading ? 'Memeriksa akun...' : 'Masuk ke dashboard'} <ArrowRight size={17} /></button>
        <p className="mt-5 text-center text-xs font-semibold text-slate-400">Akun awal dibuat dengan <code>npm run seed:admin</code></p>
      </form>
    </div>
  );
}

function AdminDashboard({ admin, page, setPage, logout }) {
  const [refreshKey, setRefreshKey] = useState(0);
  const sections = [
    { key: 'dashboard', label: 'Ringkasan', icon: LayoutDashboard },
    { key: 'orders', label: 'Pesanan', icon: PackageCheck },
    { key: 'stores', label: 'Toko', icon: Store },
    { key: 'products', label: 'Katalog', icon: Boxes },
    { key: 'dorms', label: 'Kos', icon: Building2 },
    { key: 'service-areas', label: 'Wilayah & tarif', icon: MapPinned },
  ];

  return (
    <div className="min-h-[calc(100vh-72px)] bg-slate-50">
      <div className="mx-auto max-w-7xl px-4 py-6 sm:px-6 lg:px-8">
        <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
          <div><p className="text-xs font-bold uppercase tracking-wider text-brand-700">Dashboard operasional</p><h1 className="mt-1 text-3xl font-bold tracking-tight text-slate-900">Halo, {admin.nama || 'Admin'}</h1></div>
          <div className="flex items-center gap-2">
            <button onClick={() => setRefreshKey((key) => key + 1)} className="inline-flex items-center gap-2 rounded-xl border border-slate-200 bg-white px-3 py-2.5 text-sm font-bold text-slate-600 hover:text-brand-700"><RefreshCw size={16} /> Muat ulang</button>
            <button onClick={logout} className="inline-flex items-center gap-2 rounded-xl bg-brand-600 px-3 py-2.5 text-sm font-bold text-white hover:bg-rose-600"><LogOut size={16} /><span className="hidden sm:inline">Keluar</span></button>
          </div>
        </div>

        <div className="mt-6 flex gap-2 overflow-x-auto pb-1">
          {sections.map(({ key, label, icon: Icon }) => (
            <button key={key} onClick={() => setPage(key)} className={`inline-flex shrink-0 items-center gap-2 rounded-lg px-4 py-3 text-sm font-semibold transition ${page === key ? 'bg-brand-600 text-white' : 'border border-slate-200 bg-white text-slate-600 hover:border-brand-300 hover:text-brand-700'}`}><Icon size={17} />{label}</button>
          ))}
        </div>
        <div className="mt-6">
          {page === 'dashboard' && <Overview refreshKey={refreshKey} setPage={setPage} />}
          {page === 'orders' && <OrdersManager refreshKey={refreshKey} />}
          {entityConfig[page] && <EntityManager key={page} config={entityConfig[page]} refreshKey={refreshKey} />}
        </div>
      </div>
    </div>
  );
}

function Overview({ refreshKey, setPage }) {
  const [summary, setSummary] = useState(null);
  const [orders, setOrders] = useState([]);
  const [error, setError] = useState('');
  useEffect(() => {
    Promise.all([api('/admin/summary'), api('/admin/orders')])
      .then(([summaryResult, orderRows]) => { setSummary(summaryResult); setOrders(orderRows.slice(0, 5)); })
      .catch((requestError) => setError(requestError.message));
  }, [refreshKey]);
  if (error) return <ErrorBox message={error} />;
  if (!summary) return <Loading label="Menyiapkan ringkasan..." />;

  const cards = [
    { label: 'Total pesanan', value: summary.total_pesanan || 0, icon: PackageCheck, color: 'bg-brand-50 text-brand-700' },
    { label: 'Perlu diproses', value: summary.menunggu || 0, icon: Clock3, color: 'bg-orange-50 text-orange-700' },
    { label: 'Dalam perjalanan', value: summary.dalam_pengantaran || 0, icon: Truck, color: 'bg-sky-50 text-sky-700' },
    { label: 'Selesai', value: summary.selesai || 0, icon: Check, color: 'bg-emerald-50 text-emerald-700' },
  ];
  return (
    <>
      <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
        {cards.map(({ label, value, icon: Icon, color }) => <div key={label} className="rounded-xl border border-slate-200 bg-white p-5"><span className={`grid h-10 w-10 place-items-center rounded-lg ${color}`}><Icon size={20} /></span><p className="mt-4 text-sm font-medium text-slate-500">{label}</p><p className="mt-1 tabular-nums text-3xl font-bold tracking-tight text-slate-900">{value}</p></div>)}
      </div>
      <div className="mt-5 grid gap-5 lg:grid-cols-[1.2fr_.8fr]">
        <div className="rounded-xl border border-slate-200 bg-white p-5 sm:p-6">
          <div className="flex items-center justify-between gap-3"><h2 className="text-lg font-bold text-slate-900">Pesanan terbaru</h2><button onClick={() => setPage('orders')} className="text-sm font-semibold text-brand-700">Lihat semua <ArrowRight size={15} className="inline" /></button></div>
          <div className="mt-4 space-y-3">
            {orders.map((order) => <div key={order.pesanan_id} className="flex items-center justify-between gap-3 rounded-lg border border-slate-200 p-3"><div className="min-w-0"><p className="truncate font-semibold text-slate-800">{order.nama_pemesan} · {order.nama_toko}</p><p className="mt-1 text-xs text-slate-500">{order.nama_kos} · {order.kode_tracking}</p></div><span className="shrink-0 rounded-md bg-sky-50 px-2.5 py-1.5 text-[11px] font-semibold text-brand-700">{order.status_pesanan}</span></div>)}
            {!orders.length && <p className="rounded-2xl bg-slate-50 p-5 text-sm text-slate-500">Belum ada pesanan masuk.</p>}
          </div>
        </div>
        <div className="rounded-xl border border-slate-200 bg-white p-6">
          <span className="grid h-10 w-10 place-items-center rounded-lg bg-sky-50 text-brand-700"><CircleDollarSign size={21} /></span>
          <h2 className="mt-5 text-xl font-bold text-slate-900">Data layanan</h2>
          <p className="mt-2 text-sm leading-6 text-slate-600">Pastikan ketersediaan produk dan tarif wilayah selalu diperbarui agar informasi ke mahasiswa tetap akurat.</p>
          <div className="mt-5 flex flex-wrap gap-2"><button onClick={() => setPage('products')} className="rounded-lg bg-brand-600 px-4 py-2.5 text-sm font-semibold text-white hover:bg-brand-700">Kelola katalog</button><button onClick={() => setPage('service-areas')} className="rounded-lg border border-slate-200 bg-white px-4 py-2.5 text-sm font-semibold text-slate-700 hover:bg-slate-50">Atur tarif</button></div>
        </div>
      </div>
    </>
  );
}

function OrdersManager({ refreshKey }) {
  const [orders, setOrders] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  async function reload() {
    setLoading(true);
    try { setOrders(await api('/admin/orders')); setError(''); }
    catch (requestError) { setError(requestError.message); }
    finally { setLoading(false); }
  }
  useEffect(() => { reload(); }, [refreshKey]);

  async function updateOrder(id, status) {
    try {
      await patchJson(`/admin/orders/${id}/status`, { status_pesanan: status });
      await reload();
    } catch (requestError) { setError(requestError.message); }
  }
  async function updateDelivery(id, status) {
    try {
      await patchJson(`/admin/deliveries/${id}/status`, { status_pengantaran: status });
      await reload();
    } catch (requestError) { setError(requestError.message); }
  }

  return (
    <div className="rounded-xl border border-slate-200 bg-white p-4 sm:p-6">
      <div className="flex items-center justify-between"><div><p className="text-xs font-bold uppercase tracking-wider text-brand-700">Operasional</p><h2 className="mt-1 text-2xl font-bold text-slate-900">Daftar pesanan</h2></div><span className="rounded-md bg-slate-100 px-3 py-2 text-xs font-semibold text-slate-600">{orders.length} pesanan</span></div>
      {error && <div className="mt-4"><ErrorBox message={error} /></div>}
      {loading ? <Loading label="Memuat pesanan..." /> : (
        <div className="mt-5 overflow-x-auto">
          <table className="w-full min-w-[980px] text-left text-sm">
            <thead><tr className="border-b border-slate-200 text-[11px] font-black uppercase tracking-wider text-slate-400"><th className="pb-3 pr-4">Pesanan</th><th className="pb-3 pr-4">Penerima</th><th className="pb-3 pr-4">Toko / Kos</th><th className="pb-3 pr-4">Total</th><th className="pb-3 pr-4">Status pesanan</th><th className="pb-3">Status pengantaran</th></tr></thead>
            <tbody>{orders.map((order) => (
              <tr key={order.pesanan_id} className="border-b border-slate-100 align-top">
                <td className="py-4 pr-4"><p className="font-mono font-black tracking-wider">{order.kode_tracking}</p><p className="mt-1 text-xs text-slate-400">{new Date(order.tanggal_pesanan).toLocaleString('id-ID')}</p></td>
                <td className="py-4 pr-4"><p className="font-extrabold">{order.nama_pemesan}</p><a href={`https://wa.me/${order.no_wa_pemesan.replace(/\D/g, '')}`} target="_blank" rel="noreferrer" className="mt-1 block text-xs font-semibold text-emerald-700">{order.no_wa_pemesan}</a></td>
                <td className="py-4 pr-4"><p className="font-bold">{order.nama_toko}</p><p className="mt-1 text-xs text-slate-500">{order.nama_kos}</p>{order.catatan && <p title={order.catatan} className="mt-1 max-w-[240px] line-clamp-2 whitespace-normal text-[11px] font-medium text-amber-700">{order.catatan}</p>}<p className="mt-1 text-xs font-semibold text-slate-400">{order.jarak_km} km · {order.estimasi_menit} mnt</p></td>
                <td className="py-4 pr-4"><p className="font-black">{formatRupiah(Number(order.total_harga) + Number(order.biaya_pengantaran))}</p><p className="mt-1 text-xs text-slate-400">Ongkir {formatRupiah(order.biaya_pengantaran)}</p></td>
                <td className="py-4 pr-4"><select disabled={order.status_pesanan === 'Dibatalkan'} value={order.status_pesanan} onChange={(event) => updateOrder(order.pesanan_id, event.target.value)} className="rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs font-bold disabled:bg-slate-100 disabled:text-slate-400"><option value="">Pilih status</option>{orderStatuses.map((status) => <option key={status}>{status}</option>)}</select></td>
                <td className="py-4">{order.pengantaran_id ? <select disabled={order.status_pesanan === 'Dibatalkan'} value={order.status_pengantaran} onChange={(event) => updateDelivery(order.pengantaran_id, event.target.value)} className="rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs font-bold disabled:bg-slate-100 disabled:text-slate-400"><option value="">Pilih status</option>{deliveryStatuses.map((status) => <option key={status}>{status}</option>)}</select> : <span className="text-xs text-slate-400">Belum dibuat</span>}</td>
              </tr>
            ))}</tbody>
          </table>
          {!orders.length && <p className="py-10 text-center text-sm font-semibold text-slate-500">Belum ada pesanan masuk.</p>}
        </div>
      )}
    </div>
  );
}

function EntityManager({ config, refreshKey }) {
  const [rows, setRows] = useState([]);
  const [stores, setStores] = useState([]);
  const [areas, setAreas] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [formError, setFormError] = useState('');
  const [editing, setEditing] = useState(null);
  const [formOpen, setFormOpen] = useState(false);
  const [form, setForm] = useState({});
  const [saving, setSaving] = useState(false);
  const Icon = config.icon;

  async function reload() {
    setLoading(true);
    try {
      const requests = [api(`/admin/${config.endpoint}`)];
      if (config.endpoint === 'products' || config.fields.some((field) => field.type === 'store')) requests.push(api('/admin/stores'));
      if (config.fields.some((field) => field.type === 'area')) requests.push(api('/admin/service-areas'));
      const results = await Promise.all(requests);
      setRows(results[0]);
      let index = 1;
      if (config.endpoint === 'products' || config.fields.some((field) => field.type === 'store')) setStores(results[index++]);
      if (config.fields.some((field) => field.type === 'area')) setAreas(results[index]);
      setError('');
    } catch (requestError) {
      setError(requestError.message);
    } finally {
      setLoading(false);
    }
  }
  useEffect(() => { reload(); }, [config.endpoint, refreshKey]);

  function openForm(row = null) {
    setEditing(row);
    setFormOpen(true);
    setForm(row ? { ...row, aktif: Boolean(row.aktif), tersedia: Boolean(row.tersedia) } : {
      aktif: true,
      tersedia: true,
      wilayah_id: areas[0]?.wilayah_id || '',
      toko_id: stores[0]?.toko_id || '',
    });
    setFormError('');
  }

  function setField(name, value) {
    setForm((current) => ({ ...current, [name]: value }));
  }

  async function submit(event) {
    event.preventDefault();
    setSaving(true);
    setFormError('');
    const payload = { ...form };
    for (const field of config.fields) {
      if (field.type === 'number' || field.type === 'area' || field.type === 'store') {
        if (payload[field.name] !== '' && payload[field.name] !== undefined) payload[field.name] = Number(payload[field.name]);
      }
    }
    try {
      if (editing) await putJson(`/admin/${config.endpoint}/${editing[config.id]}`, payload);
      else await postJson(`/admin/${config.endpoint}`, payload);
      setFormOpen(false);
      setEditing(null);
      await reload();
    } catch (requestError) {
      setFormError(requestError.message);
    } finally {
      setSaving(false);
    }
  }

  async function remove(row) {
    if (!window.confirm(`Hapus ${config.title.toLowerCase()} "${row.nama_toko || row.nama_produk || row.nama_kos || row.nama_wilayah}"?`)) return;
    try {
      await api(`/admin/${config.endpoint}/${row[config.id]}`, { method: 'DELETE' });
      await reload();
    } catch (requestError) { setError(requestError.message); }
  }

  async function toggleAvailability(row) {
    try {
      await patchJson(`/admin/products/${row.produk_id}/availability`, { tersedia: !row.tersedia });
      await reload();
    } catch (requestError) { setError(requestError.message); }
  }

  const columns = useMemo(() => {
    if (config.endpoint === 'stores') return ['nama_toko', 'jenis_toko', 'alamat'];
    if (config.endpoint === 'products') return ['nama_produk', 'nama_toko', 'kategori', 'harga', 'stok', 'tersedia'];
    if (config.endpoint === 'dorms') return ['nama_kos', 'alamat'];
    return ['nama_wilayah', 'tarif_dasar', 'tarif_per_km', 'aktif'];
  }, [config.endpoint]);

  function displayValue(row, key) {
    if (key === 'harga' || key === 'tarif_dasar' || key === 'tarif_per_km') return formatRupiah(row[key]);
    if (key === 'aktif' || key === 'tersedia') return row[key] ? 'Aktif' : 'Nonaktif';
    return row[key] ?? '—';
  }

  return (
    <div className="rounded-xl border border-slate-200 bg-white p-4 sm:p-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-3"><span className="grid h-10 w-10 place-items-center rounded-lg bg-sky-50 text-brand-700"><Icon size={20} /></span><div><p className="text-xs font-bold uppercase tracking-wider text-brand-700">Data layanan</p><h2 className="text-2xl font-bold text-slate-900">Kelola {config.title.toLowerCase()}</h2></div></div>
        <button onClick={() => openForm()} className="inline-flex items-center gap-2 rounded-xl bg-brand-600 px-4 py-3 text-sm font-black text-white hover:bg-brand-700"><Plus size={17} /> Tambah {config.title.toLowerCase()}</button>
      </div>
      {error && <div className="mt-4"><ErrorBox message={error} /></div>}
      {loading ? <Loading label={`Memuat data ${config.title.toLowerCase()}...`} /> : (
        <div className="mt-5 overflow-x-auto">
          <table className="w-full min-w-[640px] text-left text-sm">
            <thead><tr className="border-b border-slate-200 text-[11px] font-black uppercase tracking-wider text-slate-400">{columns.map((key) => <th key={key} className="pb-3 pr-4">{({ nama_toko: 'Nama toko', jenis_toko: 'Kategori toko', kategori: 'Kategori produk', nama_produk: 'Nama produk', nama_kos: 'Nama kos', nama_wilayah: 'Nama wilayah', alamat: 'Alamat', harga: 'Harga', stok: 'Stok', tarif_dasar: 'Tarif dasar', tarif_per_km: 'Per km', tersedia: 'Ketersediaan', aktif: 'Status' })[key] || key}</th>)}<th className="pb-3 text-right">Aksi</th></tr></thead>
            <tbody>{rows.map((row) => (
              <tr key={row[config.id]} className="border-b border-slate-100">
                {columns.map((key) => <td key={key} className="max-w-[260px] truncate py-4 pr-4 font-semibold text-slate-700">{displayValue(row, key)}</td>)}
                <td className="py-3 text-right"><div className="inline-flex items-center gap-1.5">
                  {config.endpoint === 'products' && <button disabled={!row.tersedia && Number(row.stok) < 1} onClick={() => toggleAvailability(row)} className={`rounded-lg px-2.5 py-2 text-xs font-black disabled:cursor-not-allowed disabled:opacity-50 ${row.tersedia ? 'bg-emerald-50 text-emerald-700' : 'bg-slate-100 text-slate-600'}`}>{row.tersedia ? 'Nonaktifkan' : Number(row.stok) < 1 ? 'Stok habis' : 'Aktifkan'}</button>}
                  <button onClick={() => openForm(row)} className="grid h-9 w-9 place-items-center rounded-xl bg-slate-100 text-slate-600 hover:bg-brand-50 hover:text-brand-700" aria-label="Ubah"><Pencil size={15} /></button>
                  {config.canDelete && <button onClick={() => remove(row)} className="grid h-9 w-9 place-items-center rounded-xl bg-slate-100 text-slate-600 hover:bg-rose-50 hover:text-rose-700" aria-label="Hapus"><Trash2 size={15} /></button>}
                </div></td>
              </tr>
            ))}</tbody>
          </table>
          {!rows.length && <p className="py-10 text-center text-sm font-semibold text-slate-500">Belum ada data. Tambahkan data pertama.</p>}
        </div>
      )}

      {formOpen && (
        <div className="fixed inset-0 z-[1200] flex items-end justify-center bg-slate-950/50 p-0 backdrop-blur-sm sm:items-center sm:p-4" onMouseDown={(event) => { if (event.target === event.currentTarget) { setFormOpen(false); setEditing(null); } }}>
          <form onSubmit={submit} className="max-h-[92vh] w-full max-w-2xl overflow-y-auto rounded-t-xl border border-slate-200 bg-white p-5 shadow-sm sm:rounded-xl sm:p-7">
            <div className="flex items-start justify-between gap-3"><div><p className="text-xs font-black uppercase tracking-widest text-brand-600">{editing?.[config.id] ? 'Perbarui data' : 'Data baru'}</p><h3 className="mt-1 text-2xl font-black">{editing?.[config.id] ? 'Ubah' : 'Tambah'} {config.title.toLowerCase()}</h3></div><button type="button" onClick={() => { setFormOpen(false); setEditing(null); }} className="grid h-9 w-9 place-items-center rounded-xl bg-slate-100 text-slate-600"><X size={17} /></button></div>
            {formError && <div className="mt-4"><ErrorBox message={formError} /></div>}
            <div className="mt-5 grid gap-4 sm:grid-cols-2">
              {config.fields.map((field) => (
                <label key={field.name} className={`block ${field.wide || field.type === 'textarea' ? 'sm:col-span-2' : ''}`}>
                  {field.type !== 'checkbox' && <span className="label-text">{field.label}</span>}
                  {field.type === 'textarea' ? (
                    <textarea required={field.required} maxLength={field.name === 'batas_wkt' ? 10000 : 1000} rows={field.name === 'batas_wkt' ? 4 : 3} value={form[field.name] ?? ''} onChange={(event) => setField(field.name, event.target.value)} className="input-field resize-y font-mono text-xs" />
                  ) : field.type === 'category' ? (
                    <span className="relative block"><select required={field.required} value={form[field.name] ?? ''} onChange={(event) => setField(field.name, event.target.value)} className="input-field appearance-none pr-10"><option value="">Pilih kategori produk</option>{[...productCategories, ...(form[field.name] && !productCategories.includes(form[field.name]) ? [form[field.name]] : [])].map((category) => <option key={category} value={category}>{category}</option>)}</select><ChevronDown size={17} className="pointer-events-none absolute right-4 top-1/2 -translate-y-1/2 text-slate-400" /></span>
                  ) : field.type === 'area' || field.type === 'store' ? (
                    <span className="relative block"><select required={field.required} value={form[field.name] ?? ''} onChange={(event) => setField(field.name, event.target.value)} className="input-field appearance-none pr-10"><option value="">Pilih {field.label.toLowerCase()}</option>{(field.type === 'area' ? areas : stores).map((option) => <option key={field.type === 'area' ? option.wilayah_id : option.toko_id} value={field.type === 'area' ? option.wilayah_id : option.toko_id}>{field.type === 'area' ? option.nama_wilayah : option.nama_toko}</option>)}</select><ChevronDown size={17} className="pointer-events-none absolute right-4 top-1/2 -translate-y-1/2 text-slate-400" /></span>
                  ) : field.type === 'checkbox' ? (
                    <span className="flex items-center gap-3 rounded-2xl border border-slate-200 px-4 py-3.5"><input type="checkbox" checked={Boolean(form[field.name])} onChange={(event) => setField(field.name, event.target.checked)} className="h-4 w-4 accent-sky-600" /><span className="text-sm font-bold">{field.label}</span></span>
                  ) : (
                    <input type={field.type || 'text'} required={field.required} min={field.min} step={field.step} value={form[field.name] ?? ''} onChange={(event) => setField(field.name, event.target.value)} className="input-field" />
                  )}
                  {field.name === 'batas_wkt' && <span className="mt-1 block text-[11px] font-semibold text-slate-400">Contoh: POLYGON((106.10 -2.01, 106.15 -2.01, 106.15 -1.98, 106.10 -1.98, 106.10 -2.01))</span>}
                </label>
              ))}
            </div>
            <div className="mt-6 flex flex-col-reverse gap-2 sm:flex-row sm:justify-end"><button type="button" onClick={() => { setFormOpen(false); setEditing(null); }} className="rounded-xl px-5 py-3 text-sm font-bold text-slate-500 hover:bg-slate-100">Batal</button><button disabled={saving} className="inline-flex items-center justify-center gap-2 rounded-xl bg-brand-600 px-6 py-3 text-sm font-black text-white hover:bg-brand-700 disabled:bg-slate-300">{saving ? 'Menyimpan...' : 'Simpan data'} <Check size={16} /></button></div>
          </form>
        </div>
      )}
    </div>
  );
}

function ErrorBox({ message }) {
  return <div className="rounded-2xl border border-rose-200 bg-rose-50 px-4 py-3 text-sm font-bold text-rose-700">{message}</div>;
}

export default AdminPage;

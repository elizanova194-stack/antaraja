import { ArrowRight, Bike, ChevronDown, ClipboardList, Home, LayoutDashboard, LogIn, LogOut, MapPin, Package, PackageCheck, Search, ShoppingCart, UserRound } from 'lucide-react';
import { useEffect, useState } from 'react';
import { Link, Navigate, NavLink, Route, Routes, useLocation, useNavigate } from 'react-router-dom';
import AdminPage from './pages/AdminPage.jsx';
import ShopPage from './pages/ShopPage.jsx';
import TrackingPage from './pages/TrackingPage.jsx';

function Brand() {
  return (
    <Link to="/" className="flex items-center gap-2.5" aria-label="AntarAja beranda">
      <span className="grid h-11 w-11 place-items-center rounded-2xl bg-brand-600 text-white shadow-sm">
        <Bike size={21} strokeWidth={2.6} />
      </span>
      <span className="leading-tight">
        <span className="block text-xl font-black tracking-tight text-slate-950">Antar<span className="text-brand-600">Aja</span></span>
        <span className="block text-[10px] font-bold uppercase tracking-[.14em] text-slate-400">Jastip & Antar · UBB</span>
      </span>
    </Link>
  );
}

function CustomerLoginPage({ loginName, setLoginName, loginPhone, setLoginPhone, loginError, setLoginError, onSubmit }) {
  return (
    <div className="min-h-screen bg-[#EFF5FB] px-4 py-6 sm:px-8 sm:py-8">
      <header className="mx-auto flex max-w-6xl items-center justify-between gap-4">
        <Brand />
        <span className="inline-flex items-center gap-2 rounded-full border border-sky-100 bg-white px-3 py-2 text-xs font-bold text-brand-700 shadow-sm sm:text-sm">
          <MapPin size={16} className="text-orange-600" /> Balunijuk, UBB
        </span>
      </header>
      <main className="mx-auto grid min-h-[calc(100vh-112px)] max-w-6xl items-center gap-8 py-8 lg:grid-cols-[1.1fr_.9fr] lg:gap-14">
        <section className="hidden lg:block">
          <p className="inline-flex items-center gap-2 rounded-full border border-sky-100 bg-white px-3 py-2 text-xs font-bold text-brand-700">
            <Bike size={16} /> Jastip & Antar Kebutuhan di Sekitar UBB
          </p>
          <h1 className="mt-5 max-w-xl text-4xl font-black leading-tight tracking-tight text-slate-950 xl:text-5xl">
            Kebutuhan dekat, diantar sampai tujuan.
          </h1>
          <p className="mt-4 max-w-lg text-base leading-7 text-slate-600">
            Masuk untuk menjelajahi toko Balunijuk, memilih kebutuhan, dan melacak pesananmu dengan mudah.
          </p>
          <div className="mt-7 overflow-hidden rounded-3xl border border-white bg-white shadow-soft">
            <img src="/images/hero-courier.png" alt="Kurir AntarAja siap mengantar pesanan di Balunijuk" className="h-64 w-full object-cover object-[center_45%] xl:h-72" />
          </div>
        </section>
        <section className="mx-auto w-full max-w-md rounded-3xl border border-slate-200 bg-white p-6 shadow-soft sm:p-8">
          <div className="grid h-12 w-12 place-items-center rounded-2xl bg-sky-50 text-brand-700">
            <LogIn size={23} />
          </div>
          <p className="mt-5 text-xs font-black uppercase tracking-[.16em] text-brand-700">Selamat datang di AntarAja</p>
          <h2 className="mt-2 text-2xl font-black tracking-tight text-slate-950 sm:text-3xl">Login pelanggan</h2>
          <p className="mt-2 text-sm leading-6 text-slate-600">Masuk untuk mulai belanja praktis di sekitar kampus UBB.</p>
          <form onSubmit={onSubmit} className="mt-6 space-y-4">
            <label className="block">
              <span className="label-text">Nama panggilan</span>
              <input required minLength={2} maxLength={60} autoComplete="name" value={loginName} onChange={(event) => { setLoginName(event.target.value); setLoginError(''); }} className="input-field" placeholder="Contoh: Aulia" />
            </label>
            <label className="block">
              <span className="label-text">Nomor HP</span>
              <input required type="tel" autoComplete="tel" value={loginPhone} onChange={(event) => { setLoginPhone(event.target.value); setLoginError(''); }} className="input-field" placeholder="Contoh: 081234567890" />
            </label>
            {loginError && <p role="alert" className="rounded-lg border border-rose-200 bg-rose-50 px-3 py-2 text-sm font-semibold text-rose-700">{loginError}</p>}
            <button type="submit" className="button-primary w-full py-3.5">
              Masuk ke AntarAja <ArrowRight size={17} />
            </button>
          </form>
          <p className="mt-4 text-xs leading-5 text-slate-500">
            Profil pelanggan tersimpan hanya di sesi browser ini. Nomor HP tidak dikirim ke API; checkout tetap bisa dilakukan tanpa akun server.
          </p>
          <div className="my-5 border-t border-slate-100" />
          <Link to="/admin" className="flex items-center justify-center gap-2 rounded-xl border border-orange-200 bg-orange-50 px-4 py-3 text-sm font-bold text-orange-800 transition hover:bg-orange-100">
            <LayoutDashboard size={17} /> Masuk sebagai Admin
          </Link>
          <p className="mt-3 text-center text-xs text-slate-500">Akses Admin menggunakan login dan autentikasi pengelola terpisah.</p>
        </section>
      </main>
      <footer className="mx-auto max-w-6xl text-center text-xs font-semibold text-slate-400">© 2026 AntarAja · Balunijuk, UBB</footer>
    </div>
  );
}

function Layout({ children, cartItemCount, isCatalogActive, onCatalogViewChange, onRequestCartOpen }) {
  const location = useLocation();
  const navigate = useNavigate();
  const isAdmin = location.pathname.startsWith('/admin');
  const [search, setSearch] = useState('');
  const [customer, setCustomer] = useState(() => {
    const name = sessionStorage.getItem('antaraja-customer-name');
    return name ? { name } : null;
  });
  const [loginName, setLoginName] = useState('');
  const [loginPhone, setLoginPhone] = useState('');
  const [loginError, setLoginError] = useState('');
  const [locationMenuOpen, setLocationMenuOpen] = useState(false);

  useEffect(() => {
    if (location.pathname !== '/') onCatalogViewChange(false);
  }, [location.pathname, onCatalogViewChange]);

  useEffect(() => {
    setSearch(new URLSearchParams(location.search).get('q') || '');
  }, [location.search]);

  function searchCatalog(event) {
    event.preventDefault();
    navigate(`/?q=${encodeURIComponent(search.trim())}#toko`);
  }

  function openCart() {
    setLocationMenuOpen(false);
    onRequestCartOpen();
    if (location.pathname !== '/') navigate('/');
  }

  function logoutCustomer() {
    sessionStorage.removeItem('antaraja-customer-name');
    setCustomer(null);
    navigate('/login', { replace: true });
  }

  function submitCustomerLogin(event) {
    event.preventDefault();
    const name = loginName.trim();
    const phone = loginPhone.trim();
    const phoneDigits = phone.replace(/\D/g, '');

    if (name.length < 2 || name.length > 60) {
      setLoginError('Nama panggilan harus berisi 2–60 karakter.');
      return;
    }
    if (!/^\+?[\d\s().-]+$/.test(phone) || phoneDigits.length < 8 || phoneDigits.length > 15) {
      setLoginError('Masukkan nomor HP yang valid (8–15 digit).');
      return;
    }

    sessionStorage.setItem('antaraja-customer-name', name);
    setCustomer({ name });
    setLoginName('');
    setLoginPhone('');
    setLoginError('');
    if (location.pathname === '/login') navigate('/', { replace: true });
  }

  if (!isAdmin && !customer) {
    return (
      <CustomerLoginPage
        loginName={loginName}
        setLoginName={setLoginName}
        loginPhone={loginPhone}
        setLoginPhone={setLoginPhone}
        loginError={loginError}
        setLoginError={setLoginError}
        onSubmit={submitCustomerLogin}
      />
    );
  }

  if (!isAdmin && location.pathname === '/login') return <Navigate to="/" replace />;

  return (
    <div className={isAdmin ? 'min-h-screen' : 'min-h-screen md:flex'}>
      {!isAdmin && (
        <aside className="border-b border-slate-200 bg-white px-4 py-4 md:sticky md:top-0 md:flex md:h-screen md:w-[260px] md:shrink-0 md:flex-col md:border-b-0 md:border-r md:px-5 md:py-6">
          <div className="md:px-1">
            <Brand />
            <p className="mt-3 hidden max-w-[210px] text-xs leading-5 text-slate-500 md:block">Jastip & Antar Kebutuhan di Sekitar UBB</p>
          </div>
          <nav aria-label="Navigasi utama" className="mt-4 flex gap-1 overflow-x-auto pb-1 md:mt-8 md:flex-col md:overflow-visible md:pb-0">
            <NavLink to="/" end onClick={() => { onCatalogViewChange(false); window.scrollTo(0, 0); }} className={({ isActive }) => `flex shrink-0 items-center gap-3 rounded-xl px-3 py-2.5 text-sm font-bold transition ${isActive && !isCatalogActive ? 'bg-sky-50 text-brand-700' : 'text-slate-600 hover:bg-slate-50 hover:text-slate-900'}`}>
              <Home size={18} /> Beranda
            </NavLink>
            <Link to="/" className={`flex shrink-0 items-center gap-3 rounded-xl px-3 py-2.5 text-sm font-semibold transition ${location.pathname === '/' && isCatalogActive ? 'bg-sky-50 text-brand-700' : 'text-slate-600 hover:bg-slate-50 hover:text-slate-900'}`}>
              <Package size={18} /> Katalog Produk
            </Link>
            <NavLink to="/lacak" className={({ isActive }) => `flex shrink-0 items-center gap-3 rounded-xl px-3 py-2.5 text-sm font-semibold transition ${isActive ? 'bg-sky-50 text-brand-700' : 'text-slate-600 hover:bg-slate-50 hover:text-slate-900'}`}>
              <PackageCheck size={18} /> Pesanan Saya / Lacak Pesanan
            </NavLink>
            <button type="button" onClick={openCart} className="flex shrink-0 items-center gap-3 rounded-xl px-3 py-2.5 text-left text-sm font-semibold text-slate-600 transition hover:bg-slate-50 hover:text-slate-900">
              <MapPin size={18} /> Lokasi
            </button>
            {customer ? (
              <div className="flex shrink-0 items-center gap-1 rounded-xl bg-sky-50 px-3 py-2.5 text-sm font-semibold text-brand-700 md:justify-between">
                <span className="flex min-w-0 items-center gap-3"><UserRound size={18} className="shrink-0" /><span className="truncate">Hai, {customer.name.split(/\s+/)[0]}</span></span>
                <button type="button" onClick={logoutCustomer} aria-label="Keluar dari profil pelanggan" className="rounded-md p-1 hover:bg-white"><LogOut size={15} /></button>
              </div>
            ) : (
              <Link to="/login" className="flex shrink-0 items-center gap-3 rounded-xl px-3 py-2.5 text-left text-sm font-semibold text-slate-600 transition hover:bg-slate-50 hover:text-slate-900">
                <UserRound size={18} /> Profil / Login Pelanggan
              </Link>
            )}
          </nav>
          <div className="mt-3 border-t border-slate-100 pt-3 md:mt-6 md:pt-5">
            <Link to="/admin" className="flex items-center gap-3 rounded-xl px-3 py-2.5 text-sm font-semibold text-slate-500 transition hover:bg-slate-50 hover:text-brand-700">
              <LayoutDashboard size={18} /> Akses Admin
            </Link>
          </div>
          <div className="mt-auto hidden overflow-hidden rounded-2xl bg-sky-50 md:mt-8 md:block">
            <img src="/images/hero-courier.png" alt="Kurir AntarAja siap mengantar pesanan" className="h-32 w-full object-cover object-[center_45%]" />
            <p className="px-3 py-3 text-center text-xs font-bold text-brand-800">Dekat, praktis, sampai tujuan.</p>
          </div>
        </aside>
      )}
      <div className={isAdmin ? '' : 'min-w-0 flex-1'}>
        <header className="sticky top-0 z-[1400] border-b border-slate-200 bg-white/95 shadow-sm backdrop-blur">
          <div className="mx-auto flex min-h-[72px] max-w-7xl flex-wrap items-center justify-between gap-3 px-4 py-3 sm:px-6 lg:px-8">
            {isAdmin ? (
              <>
                <Brand />
                <span className="rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-xs font-semibold text-slate-700 sm:text-sm">Panel pengelola</span>
              </>
            ) : (
              <>
                <form onSubmit={searchCatalog} role="search" className="order-last flex w-full min-w-0 flex-1 items-center rounded-xl border border-slate-200 bg-slate-50 px-3 focus-within:border-brand-600 focus-within:bg-white md:order-none md:mx-3 md:max-w-2xl">
                  <Search size={18} className="shrink-0 text-slate-400" />
                  <input value={search} onChange={(event) => setSearch(event.target.value)} aria-label="Cari produk" placeholder="Cari produk yang kamu butuhkan..." className="min-w-0 flex-1 border-0 bg-transparent px-3 py-3 text-sm text-slate-800 outline-none placeholder:text-slate-400" />
                  <button type="submit" aria-label="Cari" className="grid h-9 w-9 shrink-0 place-items-center rounded-lg bg-brand-600 text-white transition hover:bg-brand-700"><Search size={16} /></button>
                </form>
                <nav aria-label="Aksi pelanggan" className="ml-auto flex shrink-0 items-center gap-2">
                  <button type="button" onClick={openCart} aria-label={`Buka keranjang, ${cartItemCount} item`} className="relative z-[1401] grid h-11 w-11 place-items-center rounded-xl border border-orange-100 bg-orange-50 text-orange-700 transition hover:bg-orange-100">
                    <ShoppingCart size={19} strokeWidth={2.2} />
                    <span aria-hidden="true" className="absolute -right-1.5 -top-1.5 grid h-5 min-w-5 place-items-center rounded-full bg-orange-600 px-1 text-[9px] font-black leading-none text-white">{cartItemCount > 99 ? '99+' : cartItemCount}</span>
                  </button>
                  <div className="relative">
                    <button type="button" aria-expanded={locationMenuOpen} onClick={() => setLocationMenuOpen((open) => !open)} className="inline-flex min-h-11 items-center gap-2 rounded-xl border border-slate-200 bg-white px-3 text-left transition hover:border-brand-300">
                      <MapPin size={17} className="shrink-0 text-orange-600" />
                      <span className="hidden sm:block"><span className="block text-[10px] font-semibold text-slate-500">Area Layanan</span><span className="block text-xs font-bold text-slate-800">Balunijuk, UBB</span></span>
                      <ChevronDown size={15} className="text-slate-400" />
                    </button>
                    {locationMenuOpen && (
                      <div className="absolute right-0 top-full z-20 mt-2 w-72 rounded-2xl border border-slate-200 bg-white p-4 shadow-soft">
                        <p className="text-sm font-bold text-slate-900">Tujuan pengantaran</p>
                        <p className="mt-1 text-xs leading-5 text-slate-500">Pilih kos atau lokasi manual di Balunijuk pada langkah checkout. Guest checkout tetap tersedia.</p>
                        <button type="button" onClick={openCart} className="mt-3 w-full rounded-lg bg-brand-600 px-3 py-2.5 text-xs font-bold text-white transition hover:bg-brand-700">Atur lokasi di checkout</button>
                      </div>
                    )}
                  </div>
                </nav>
              </>
            )}
          </div>
        </header>
      <main>{children}</main>
      {!isAdmin && (
        <footer className="mt-16 border-t border-slate-200 bg-white">
          <div className="mx-auto flex max-w-7xl flex-col gap-3 px-4 py-8 text-sm text-slate-500 sm:flex-row sm:items-center sm:justify-between sm:px-6 lg:px-8">
            <Brand />
            <p>Teman belanja anak kos Balunijuk. Dekat, praktis, beres.</p>
            <span className="font-bold text-slate-400">© 2026 AntarAja</span>
          </div>
        </footer>
      )}
      </div>
    </div>
  );
}

function NotFound() {
  return (
    <div className="mx-auto flex min-h-[65vh] max-w-lg flex-col items-center justify-center px-6 text-center">
      <span className="mb-5 grid h-14 w-14 place-items-center rounded-xl bg-sky-50 text-brand-600"><ClipboardList size={26} /></span>
      <p className="text-sm font-extrabold uppercase tracking-[.16em] text-brand-600">Ups, nyasar</p>
      <h1 className="mt-2 text-3xl font-black text-slate-950">Halaman belum ada</h1>
      <p className="mt-2 text-slate-500">Yuk, kembali pilih kebutuhanmu.</p>
      <Link to="/" className="button-primary mt-6">Kembali belanja <ArrowRight size={17} /></Link>
    </div>
  );
}

export default function App() {
  const [cartItemCount, setCartItemCount] = useState(0);
  const [cartOpenRequest, setCartOpenRequest] = useState(0);
  const [catalogView, setCatalogView] = useState(false);

  return (
    <Layout
      cartItemCount={cartItemCount}
      isCatalogActive={catalogView}
      onCatalogViewChange={setCatalogView}
      onRequestCartOpen={() => setCartOpenRequest((request) => request + 1)}
    >
      <Routes>
        <Route
          path="/"
          element={(
            <ShopPage
              cartOpenRequest={cartOpenRequest}
              catalogView={catalogView}
              onCatalogViewChange={setCatalogView}
              onCartCountChange={setCartItemCount}
            />
          )}
        />
        <Route path="/lacak" element={<TrackingPage />} />
        <Route path="/lacak/:code" element={<TrackingPage />} />
        <Route path="/admin/*" element={<AdminPage />} />
        <Route path="*" element={<NotFound />} />
      </Routes>
    </Layout>
  );
}


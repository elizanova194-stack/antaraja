import { ArrowRight, Bike, BookOpenCheck, Check, ChevronDown, Clock3, Coffee, MapPin, Minus, PackageCheck, Plus, Search, ShoppingCart, Sparkles, Store, Truck, UtensilsCrossed, X } from 'lucide-react';
import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { Link, useLocation } from 'react-router-dom';
import { api, formatRupiah, postJson } from '../api.js';
import Loading from '../components/Loading.jsx';
import { isCategoryArtworkPath, resolveProductImage } from '../utils/productImages.js';
import { storeImageFor } from '../utils/storeImages.js';

const storeCategories = ['Semua toko', 'Makanan & Minuman', 'Sembako', 'Minimarket', 'ATK & Elektronik'];
const quickCategories = [
  { label: 'Semua toko', note: 'Jelajahi pilihan', icon: Store, iconTone: 'bg-sky-100 text-sky-700', activeTone: 'border-sky-300 bg-sky-50', stripe: 'border-t-sky-500' },
  { label: 'Makanan & Minuman', note: 'Warung dan kedai', icon: UtensilsCrossed, iconTone: 'bg-orange-100 text-orange-700', activeTone: 'border-orange-300 bg-orange-50', stripe: 'border-t-orange-500' },
  { label: 'Sembako', note: 'Stok kebutuhan dapur', icon: ShoppingCart, iconTone: 'bg-emerald-100 text-emerald-700', activeTone: 'border-emerald-300 bg-emerald-50', stripe: 'border-t-emerald-500' },
  { label: 'Minimarket', note: 'Belanja harian', icon: PackageCheck, iconTone: 'bg-brand-100 text-brand-700', activeTone: 'border-brand-300 bg-brand-50', stripe: 'border-t-brand-500' },
  { label: 'ATK & Elektronik', note: 'Bekal kuliah dan kos', icon: BookOpenCheck, iconTone: 'bg-amber-100 text-amber-800', activeTone: 'border-amber-300 bg-amber-50', stripe: 'border-t-amber-500' },
];
const productCategories = ['Semua', 'Snack', 'Minuman', 'Mie Instan', 'Perlengkapan', 'Alat Tulis'];
const categoryFilters = {
  'Makanan & Minuman': ['makanan', 'minuman', 'warung', 'kedai', 'kopi'],
  Sembako: ['sembako'],
  Minimarket: ['minimarket', 'mart'],
  'ATK & Elektronik': ['atk', 'elektronik', 'fotokopi'],
};
const categoryArtwork = {
  'Makanan & Minuman': { image: '/images/products/makanan.svg', icon: '🍜' },
  Sembako: { image: '/images/products/sembako.svg', icon: '🧺' },
  'Kebersihan Kos': { image: '/images/products/kebersihan.svg', icon: '🫧' },
  'ATK & Kuliah': { image: '/images/products/atk.svg', icon: '📚' },
  Elektronik: { image: '/images/products/elektronik.svg', icon: '🔌' },
  Kesehatan: { image: '/images/products/kesehatan.svg', icon: '🩹' },
};
const defaultCategoryArtwork = { image: null, icon: '🛍️' };
const productImageFiles = __PRODUCT_IMAGE_FILES__;
const DEFAULT_DELIVERY_BASE_FEE = 3000;
const DEFAULT_DELIVERY_RATE_PER_KM = 1500;

function isDrinkProduct(product) {
  return /\b(es|kopi|teh|susu|air|minuman|matcha)\b/i.test(product.nama_produk || '');
}

function matchesProductCategory(product, category) {
  if (category === 'Semua') return true;
  if (category === 'Snack') return product.kategori === 'Makanan & Minuman' && /\b(snack|camilan|wafer|keripik|roti|dimsum|pisang|kentang|kerupuk|tempe|tahu)\b/i.test(`${product.nama_produk || ''} ${product.deskripsi || ''}`);
  if (category === 'Minuman') return product.kategori === 'Makanan & Minuman' && isDrinkProduct(product);
  if (category === 'Mie Instan') return /\bmi(?:e)?\s+instan\b/i.test(product.nama_produk || '');
  if (category === 'Perlengkapan') return ['Sembako', 'Kebersihan Kos', 'Kesehatan', 'Elektronik'].includes(product.kategori);
  if (category === 'Alat Tulis') return product.kategori === 'ATK & Kuliah';
  return product.kategori === category;
}

function findReferenceDorm(dorms, store) {
  const candidates = dorms.filter((dorm) => (
    (!store || Number(dorm.wilayah_id) === Number(store.wilayah_id))
    && dorm.longitude !== null && dorm.longitude !== undefined
    && dorm.latitude !== null && dorm.latitude !== undefined
    && Number.isFinite(Number(dorm.longitude))
    && Number.isFinite(Number(dorm.latitude))
    && Math.abs(Number(dorm.longitude)) <= 180
    && Math.abs(Number(dorm.latitude)) <= 90
  ));
  if (!candidates.length) return null;

  const center = candidates.reduce((sum, dorm) => ({
    longitude: sum.longitude + Number(dorm.longitude) / candidates.length,
    latitude: sum.latitude + Number(dorm.latitude) / candidates.length,
  }), { longitude: 0, latitude: 0 });

  return candidates.reduce((nearest, dorm) => {
    const latitudeDelta = Number(dorm.latitude) - center.latitude;
    const longitudeDelta = (Number(dorm.longitude) - center.longitude) * Math.cos(center.latitude * Math.PI / 180);
    const distance = Math.hypot(latitudeDelta, longitudeDelta);
    return distance < nearest.distance ? { dorm, distance } : nearest;
  }, { dorm: candidates[0], distance: Infinity }).dorm;
}

function straightLineDistanceKm(origin, destination) {
  const coordinates = [
    Number(origin.longitude),
    Number(origin.latitude),
    Number(destination.longitude),
    Number(destination.latitude),
  ];
  if (!coordinates.every(Number.isFinite)
    || Math.abs(coordinates[0]) > 180 || Math.abs(coordinates[2]) > 180
    || Math.abs(coordinates[1]) > 90 || Math.abs(coordinates[3]) > 90) {
    return Number.NaN;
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

function ErrorBanner({ message, onClose }) {
  if (!message) return null;
  return (
    <div className="flex items-start justify-between gap-3 rounded-2xl border border-rose-200 bg-rose-50 px-4 py-3 text-sm font-semibold text-rose-700">
      <span>{message}</span>
      {onClose && <button onClick={onClose} aria-label="Tutup pesan"><X size={17} /></button>}
    </div>
  );
}

function ProductPhoto({ product, artwork, className = '', fallbackIconClassName = '' }) {
  const productImage = useMemo(
    () => resolveProductImage(product.nama_produk, productImageFiles),
    [product.nama_produk],
  );
  const configuredImage = typeof product.gambar_url === 'string' ? product.gambar_url.trim() : '';
  const isCategoryArtwork = isCategoryArtworkPath(configuredImage);
  const isLocalProductImage = /\/images\/products\//i.test(configuredImage);
  const imageCandidates = [...new Set([productImage && isLocalProductImage ? productImage : configuredImage, productImage]
    .filter((image) => image !== configuredImage || !isCategoryArtwork)
    .filter((image) => typeof image === 'string' && image.trim()))];
  const imageKey = imageCandidates.join('|');
  const [imageIndex, setImageIndex] = useState(0);
  useEffect(() => setImageIndex(0), [imageKey]);
  const image = imageCandidates[imageIndex] || null;

  if (image) {
    return (
      <img
        src={image}
        alt={product.nama_produk}
        loading="lazy"
        decoding="async"
        onError={() => setImageIndex((current) => current + 1)}
        className={`h-full w-full object-cover object-center ${className}`}
      />
    );
  }

  return (
    <span className={`grid h-full w-full place-items-center bg-gradient-to-br from-sky-50 via-white to-orange-50 ${className}`} aria-hidden="true">
      <span className={`grid h-20 w-20 place-items-center rounded-2xl bg-gradient-to-br from-sky-100 to-orange-100 text-5xl drop-shadow-sm ${fallbackIconClassName}`}>
        {artwork.icon}
      </span>
    </span>
  );
}

function ProductArtwork({ product, artwork, available }) {
  return (
    <div className="relative aspect-[4/3] w-full overflow-hidden bg-white">
      <ProductPhoto product={product} artwork={artwork} className="transition duration-300 group-hover:scale-105" fallbackIconClassName="sm:h-24 sm:w-24 sm:text-6xl" />
      <span className={`absolute right-3 top-3 inline-flex items-center gap-1 rounded-md border border-white/80 bg-white/95 px-2 py-1.5 text-[9px] font-semibold ${available ? Number(product.stok) <= 5 ? 'text-amber-700' : 'text-emerald-700' : 'text-slate-500'}`}>
        <span className={`h-1.5 w-1.5 rounded-full ${available ? Number(product.stok) <= 5 ? 'bg-amber-400' : 'bg-emerald-500' : 'bg-slate-300'}`} />
        {available ? Number(product.stok) <= 5 ? `Sisa ${product.stok}` : 'Tersedia' : 'Stok habis'}
      </span>
    </div>
  );
}

function StorePhoto({ store, className = '' }) {
  const image = storeImageFor(store);
  const [imageFailed, setImageFailed] = useState(false);
  useEffect(() => setImageFailed(false), [image]);

  if (image && !imageFailed) {
    return (
      <img
        src={image}
        alt={`Foto toko ${store.nama_toko}`}
        loading="lazy"
        decoding="async"
        onError={() => setImageFailed(true)}
        className={`object-cover object-center ${className}`}
      />
    );
  }

  const initials = (store.nama_toko || 'Toko')
    .split(/\s+/)
    .slice(0, 2)
    .map((word) => word[0])
    .join('')
    .toUpperCase();

  return (
    <div className={`grid place-items-center bg-gradient-to-br from-slate-800 via-slate-700 to-brand-900 text-white ${className}`} role="img" aria-label={`Foto toko ${store.nama_toko} belum tersedia`}>
      <div className="text-center">
        <span className="mx-auto grid h-14 w-14 place-items-center rounded-full border border-white/40 bg-white/15 text-lg font-black tracking-wide shadow-lg">{initials}</span>
        <span className="mt-3 block text-xs font-semibold text-white/85">Foto toko belum tersedia</span>
      </div>
    </div>
  );
}

function StoreCard({ store, active, onClick }) {
  const featured = store.nama_toko?.toLowerCase().includes('warung asyik');
  const name = store.nama_toko?.toLowerCase() || '';
  const category = store.jenis_toko?.toLowerCase() || '';
  const StoreIcon = category.includes('makanan')
    ? (name.includes('kopi') ? Coffee : UtensilsCrossed)
    : category.includes('atk') ? BookOpenCheck : Store;
  const availableProducts = Number(store.jumlah_produk) || 0;

  return (
    <button
      onClick={onClick}
      className={`group min-w-0 overflow-hidden rounded-xl border bg-white text-left shadow-sm transition duration-200 hover:-translate-y-0.5 hover:shadow-md ${active ? 'border-brand-600 ring-1 ring-brand-600' : 'border-slate-200 hover:border-slate-400'}`}
    >
      <div className="relative aspect-[4/3] w-full overflow-hidden bg-gradient-to-br from-sky-100 via-white to-orange-50">
        <StorePhoto store={store} className="absolute inset-0 h-full w-full transition duration-500 group-hover:scale-105" />
        <div className="pointer-events-none absolute inset-0 bg-gradient-to-t from-slate-950/25 via-transparent to-slate-950/10" />
        <span className="absolute left-3 top-3 inline-flex items-center gap-1 rounded-md border border-orange-200 bg-orange-50/95 px-2 py-1 text-[9px] font-bold uppercase tracking-wide text-orange-800">
          <MapPin size={11} className="text-orange-700" /> Balunijuk
        </span>
        {featured && (
          <span className="absolute bottom-3 left-3 inline-flex items-center gap-1 rounded-md bg-orange-700 px-2 py-1 text-[9px] font-bold text-white shadow-sm">
            <Sparkles size={11} /> Pilihan anak kos
          </span>
        )}
      </div>
      <div className="p-3.5">
        <span className="flex items-start justify-between gap-2">
          <span className="min-w-0">
            <span className="line-clamp-2 block text-sm font-bold leading-5 text-slate-900">{store.nama_toko}</span>
            <span className="mt-0.5 block truncate text-[11px] font-medium text-slate-500">{store.jenis_toko || 'Toko kebutuhan harian'}</span>
          </span>
          <span className={`grid h-8 w-8 shrink-0 place-items-center rounded-lg ${featured ? 'bg-orange-50 text-orange-700' : 'bg-sky-50 text-brand-700'}`}>
            <StoreIcon size={16} />
          </span>
        </span>
        <span className="mt-3 flex items-center justify-between gap-2 border-t border-slate-100 pt-2.5">
          <span className="flex min-w-0 items-center gap-1 truncate text-[10px] font-medium text-slate-500">
            <MapPin size={12} className="shrink-0 text-brand-600" /> {store.nama_wilayah || 'Balunijuk · dekat kos UBB'}
          </span>
          <span className={`inline-flex shrink-0 items-center gap-1 rounded-full px-2 py-1 text-[10px] font-semibold ${availableProducts ? 'bg-emerald-50 text-emerald-700' : 'bg-slate-100 text-slate-500'}`}>
            <span className={`h-1.5 w-1.5 rounded-full ${availableProducts ? 'bg-emerald-500' : 'bg-slate-300'}`} />
            {availableProducts ? `${availableProducts} produk` : 'Belum tersedia'}
          </span>
        </span>
      </div>
    </button>
  );
}

function ShopPage({ cartOpenRequest, catalogView, onCatalogViewChange, onCartCountChange }) {
  const location = useLocation();
  const handledCartOpenRequest = useRef(0);
  const [stores, setStores] = useState([]);
  const [dorms, setDorms] = useState([]);
  const [selectedStore, setSelectedStore] = useState(null);
  const [products, setProducts] = useState([]);
  const [cart, setCart] = useState({});
  const [cartPanelOpen, setCartPanelOpen] = useState(false);
  const [pendingStore, setPendingStore] = useState(null);
  const [storeCategory, setStoreCategory] = useState('Semua toko');
  const [productCategory, setProductCategory] = useState('Semua');
  const [productSearch, setProductSearch] = useState('');
  const [loading, setLoading] = useState(true);
  const [loadingProducts, setLoadingProducts] = useState(false);
  const [error, setError] = useState('');
  const [checkoutOpen, setCheckoutOpen] = useState(false);
  const [form, setForm] = useState({ nama_pemesan: '', no_wa_pemesan: '', kos_id: '', nama_lokasi_manual: '', lokasi_manual: '', catatan: '' });
  const [placedOrder, setPlacedOrder] = useState(null);
  const [submitting, setSubmitting] = useState(false);
  const [query, setQuery] = useState('');
  const [heroImageSource, setHeroImageSource] = useState('/images/hero-courier.png');
  const otherDestination = Boolean(form.kos_id);
  const manualDestination = form.kos_id === 'manual';
  const referenceDorm = useMemo(
    () => findReferenceDorm(dorms, selectedStore),
    [dorms, selectedStore],
  );
  const selectedDorm = useMemo(() => {
    if (!form.kos_id) return null;
    if (manualDestination) return referenceDorm;
    return dorms.find((dorm) => Number(dorm.kos_id) === Number(form.kos_id)) || null;
  }, [dorms, form.kos_id, manualDestination, referenceDorm]);
  const destinationLabel = manualDestination
    ? form.nama_lokasi_manual.trim() || 'Lokasi lain'
    : selectedDorm?.nama_kos || 'Pilih lokasi';

  useEffect(() => {
    setQuery(new URLSearchParams(location.search).get('q') || '');
  }, [location.search]);

  useEffect(() => {
    Promise.all([api('/stores'), api('/dorms')])
      .then(([storeRows, dormRows]) => {
        setStores(storeRows);
        setDorms(dormRows);
      })
      .catch((requestError) => setError(requestError.message))
      .finally(() => setLoading(false));
  }, []);

  useEffect(() => {
    if (!selectedStore) {
      setProducts([]);
      return;
    }

    let active = true;
    setLoadingProducts(true);
    api(`/stores/${selectedStore.toko_id}/products`)
      .then((rows) => { if (active) setProducts(rows); })
      .catch((requestError) => { if (active) setError(requestError.message); })
      .finally(() => { if (active) setLoadingProducts(false); });
    return () => { active = false; };
  }, [selectedStore]);

  const matchingStoreQuery = useMemo(() => {
    const term = query.trim().toLowerCase();
    return Boolean(term && stores.some((store) => `${store.nama_toko} ${store.jenis_toko || ''} ${store.alamat || ''}`.toLowerCase().includes(term)));
  }, [stores, query]);

  const filteredStores = useMemo(() => {
    const filterTerms = categoryFilters[storeCategory] || [];
    const categoryMatches = stores.filter((store) => !filterTerms.length
      || filterTerms.some((word) => `${store.nama_toko} ${store.jenis_toko || ''}`.toLowerCase().includes(word)));
    if (!query.trim()) return categoryMatches;
    const term = query.trim().toLowerCase();
    const searchMatches = categoryMatches.filter((store) => `${store.nama_toko} ${store.jenis_toko || ''} ${store.alamat || ''}`.toLowerCase().includes(term));
    return searchMatches.length ? searchMatches : categoryMatches;
  }, [stores, query, storeCategory]);

  const filteredProducts = useMemo(() => products.filter((product) => {
    const categoryMatches = matchesProductCategory(product, productCategory);
    const term = (productSearch || (matchingStoreQuery ? '' : query)).trim().toLowerCase();
    const matchesSearch = !term || `${product.nama_produk} ${product.deskripsi || ''} ${product.kategori || ''}`.toLowerCase().includes(term);
    return categoryMatches && matchesSearch;
  }), [products, productCategory, productSearch, matchingStoreQuery, query]);

  const cartItems = useMemo(
    () => Object.values(cart).filter((item) => item.quantity > 0),
    [cart],
  );
  const subtotal = cartItems.reduce((sum, item) => sum + Number(item.product.harga) * item.quantity, 0);
  const itemCount = cartItems.reduce((sum, item) => sum + item.quantity, 0);
  const quote = useMemo(() => {
    if (!selectedStore || !selectedDorm) return null;
    const distanceKm = straightLineDistanceKm(selectedStore, selectedDorm);
    const configuredBaseFee = Number(selectedDorm.tarif_dasar);
    const configuredRatePerKm = Number(selectedDorm.tarif_per_km);
    const hasConfiguredTariff = selectedDorm.tarif_dasar !== null
      && selectedDorm.tarif_dasar !== undefined
      && selectedDorm.tarif_per_km !== null
      && selectedDorm.tarif_per_km !== undefined
      && Number.isFinite(configuredBaseFee)
      && Number.isFinite(configuredRatePerKm);
    const useDefaultTariff = manualDestination && !hasConfiguredTariff;
    if (!hasConfiguredTariff && !useDefaultTariff) return null;
    const baseFee = useDefaultTariff ? DEFAULT_DELIVERY_BASE_FEE : configuredBaseFee;
    const ratePerKm = useDefaultTariff ? DEFAULT_DELIVERY_RATE_PER_KM : configuredRatePerKm;
    if (![distanceKm, baseFee, ratePerKm].every(Number.isFinite)) return null;
    return {
      jarak_tarif_km: distanceKm,
      biaya_pengantaran: Math.ceil(baseFee + distanceKm * ratePerKm),
      tarif_default: useDefaultTariff,
    };
  }, [manualDestination, selectedStore, selectedDorm]);
  const quoteError = selectedStore && selectedDorm && !quote
    ? 'Ongkir tidak dapat dihitung karena koordinat atau tarif wilayah tidak valid.'
    : '';

  useEffect(() => {
    onCartCountChange(itemCount);
  }, [itemCount, onCartCountChange]);

  useEffect(() => () => onCartCountChange(0), [onCartCountChange]);

  const startCheckout = useCallback(() => {
    onCatalogViewChange(true);
    setError('');
    setCheckoutOpen(true);
    setPlacedOrder(null);
    document.getElementById('checkout')?.scrollIntoView({ behavior: 'smooth', block: 'start' });
    window.requestAnimationFrame(() => {
      document.getElementById('checkout')?.scrollIntoView({ behavior: 'smooth', block: 'start' });
    });
  }, [onCatalogViewChange]);

  useEffect(() => {
    if (cartOpenRequest === handledCartOpenRequest.current) return;
    handledCartOpenRequest.current = cartOpenRequest;
    setCartPanelOpen(true);
  }, [cartOpenRequest]);

  function selectStore(store) {
    setSelectedStore(store);
    setCart({});
    setForm((current) => ({ ...current, kos_id: '', nama_lokasi_manual: '', lokasi_manual: '' }));
    setProductCategory('Semua');
    setProductSearch('');
    setCheckoutOpen(false);
    setPlacedOrder(null);
    onCatalogViewChange(true);
    window.scrollTo(0, 0);
  }

  function chooseStore(store) {
    if (selectedStore?.toko_id === store.toko_id) {
      onCatalogViewChange(true);
      window.scrollTo(0, 0);
      return;
    }
    if (selectedStore && cartItems.length > 0) {
      setPendingStore(store);
      return;
    }
    selectStore(store);
  }

  function confirmStoreChange() {
    if (!pendingStore) return;
    selectStore(pendingStore);
    setPendingStore(null);
  }

  function continueToCheckout() {
    setCartPanelOpen(false);
    if (!cartItems.length) {
      document.getElementById(selectedStore ? 'produk' : 'toko')?.scrollIntoView({ behavior: 'smooth', block: 'start' });
      return;
    }
    startCheckout();
    window.requestAnimationFrame(() => {
      document.getElementById('checkout')?.scrollIntoView({ behavior: 'smooth', block: 'start' });
    });
  }

  function changeQuantity(product, delta) {
    if (!product.tersedia || Number(product.stok) < 1) return;
    setCart((current) => {
      const currentQuantity = current[product.produk_id]?.quantity || 0;
      const nextQuantity = Math.min(Number(product.stok), Math.max(0, currentQuantity + delta));
      const updated = { ...current };
      if (nextQuantity === 0) delete updated[product.produk_id];
      else updated[product.produk_id] = { product, quantity: nextQuantity };
      return updated;
    });
  }

  async function submitOrder(event) {
    event.preventDefault();
    setError('');
    if (!selectedStore || !selectedDorm || !cartItems.length) {
      setError('Pilih toko, tujuan pengiriman, dan produk sebelum memesan.');
      return;
    }

    const locationNote = manualDestination
      ? `Tujuan tambahan: ${form.nama_lokasi_manual.trim()}${form.lokasi_manual.trim() ? `; patokan: ${form.lokasi_manual.trim()}` : ''}.`
      : otherDestination && form.lokasi_manual.trim()
        ? `Patokan tujuan ${selectedDorm.nama_kos}: ${form.lokasi_manual.trim()}.`
        : '';
    if (manualDestination && !form.nama_lokasi_manual.trim()) {
      setError('Isi nama lokasi tujuan tambahan.');
      return;
    }
    const notes = [locationNote, form.catatan.trim()].filter(Boolean).join('\n');
    if (notes.length > 1000) {
      setError('Detail lokasi dan catatan tambahan maksimal 1.000 karakter.');
      return;
    }

    setSubmitting(true);
    try {
      const result = await postJson('/orders', {
        nama_pemesan: form.nama_pemesan,
        no_wa_pemesan: form.no_wa_pemesan,
        kos_id: Number(selectedDorm.kos_id),
        toko_id: selectedStore.toko_id,
        catatan: notes,
        items: cartItems.map(({ product, quantity }) => ({ produk_id: product.produk_id, jumlah: quantity })),
      });
      const trackingCode = result?.kode_tracking || result?.tracking_code || result?.trackingCode;
      if (typeof trackingCode !== 'string' || !/^[A-Z0-9]{12}$/i.test(trackingCode.trim())) {
        throw new Error('Pesanan terkirim, tetapi kode lacak tidak tersedia pada respons API.');
      }
      const orderTotal = Number(result.total_harga ?? subtotal);
      const deliveryFee = Number(result.biaya_pengantaran ?? quote?.biaya_pengantaran ?? 0);
      const paymentTotal = Number(result.total_pembayaran ?? orderTotal + deliveryFee);
      setPlacedOrder({
        ...result,
        kode_tracking: trackingCode.trim().toUpperCase(),
        total_harga: orderTotal,
        biaya_pengantaran: deliveryFee,
        total_pembayaran: paymentTotal,
        jarak_tarif_km: Number(result.jarak_tarif_km ?? result.jarak_km ?? quote?.jarak_tarif_km),
        lokasi_manual: otherDestination ? form.lokasi_manual.trim() : '',
        nama_lokasi_manual: manualDestination ? form.nama_lokasi_manual.trim() : '',
        cartItems,
      });
      setCart({});
    } catch (requestError) {
      setError(requestError.message);
    } finally {
      setSubmitting(false);
    }
  }

  function chooseQuickCategory(category) {
    setStoreCategory(category);
    document.getElementById('toko')?.scrollIntoView({ behavior: 'smooth', block: 'start' });
  }

  return (
    <div className="mx-auto max-w-7xl px-4 pb-16 sm:px-6 lg:px-8">
      {!catalogView && (
        <>
      <section className="relative isolate mt-4 grid overflow-hidden rounded-2xl border border-sky-100 bg-white shadow-sm md:min-h-[360px] md:grid-cols-[1.02fr_.98fr]">
        <div className="relative order-1 min-h-[210px] overflow-hidden bg-gradient-to-br from-sky-100 via-cyan-50 to-emerald-100 sm:min-h-56 md:order-2 md:min-h-full">
          {heroImageSource ? (
            <img
              src={heroImageSource}
              alt="Kurir AntarAja mengendarai motor mengantar pesanan di Balunijuk"
              onError={() => setHeroImageSource((source) => (
                source === '/images/hero-courier.png' ? '/images/hero-courier.jpg.jpeg' : null
              ))}
              className="absolute inset-0 h-full w-full object-cover object-[center_45%]"
            />
          ) : (
            <div className="absolute inset-0 flex flex-col items-center justify-center gap-3 bg-gradient-to-br from-sky-100 via-white to-orange-100 text-brand-700">
              <span className="grid h-16 w-16 place-items-center rounded-2xl bg-white text-orange-600 shadow-sm"><Bike size={38} strokeWidth={1.7} /></span>
              <span className="text-sm font-bold">Kurir AntarAja Balunijuk</span>
            </div>
          )}
          <span className="absolute bottom-0 right-0 inline-flex items-center gap-2 rounded-lg border border-white/70 bg-white/95 px-3 py-2 text-[11px] font-bold text-slate-800 shadow-sm sm:bottom-4 sm:right-4 sm:text-xs md:bottom-5 md:right-5">
            <Truck size={15} className="text-brand-600" /> Siap antar · Balunijuk
          </span>
        </div>
        <div className="catalog-hero relative order-2 flex flex-col justify-center overflow-hidden p-5 sm:p-8 md:order-1 md:p-9 lg:p-11">
          <div aria-hidden="true" className="catalog-hero__pattern absolute inset-0" />
          <div aria-hidden="true" className="pointer-events-none absolute -left-20 -top-32 h-72 w-72 rounded-full bg-white/70 blur-3xl" />
          <div className="relative z-10">
            <p className="inline-flex items-center gap-1.5 rounded-full border border-sky-200 bg-white/90 px-3 py-1.5 text-[10px] font-bold uppercase tracking-wider text-brand-700 sm:text-xs">
              <MapPin size={13} /> Balunijuk · UBB <span className="hidden sm:inline">· layanan sekitar kampus</span>
            </p>
            <h1 className="mt-4 max-w-[17ch] text-3xl font-extrabold leading-tight tracking-tight text-slate-950 sm:text-4xl lg:text-[2.75rem]">
              Yang kamu perlu, diantar dekat kampus.
            </h1>
            <p className="mt-3 max-w-lg text-sm leading-6 text-slate-600 sm:text-base">
              Makan dari Warung Asyik, belanja kebutuhan kos, sampai kirim ke tujuanmu di Balunijuk.
            </p>
            <div className="mt-4 flex flex-wrap gap-2">
              <span className="inline-flex items-center gap-1.5 rounded-lg border border-orange-200 bg-orange-50 px-3 py-2 text-[10px] font-bold text-orange-800 sm:text-xs">
                <MapPin size={14} className="text-orange-700" /> Area antar Balunijuk
              </span>
              <span className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-white/85 px-3 py-2 text-[10px] font-semibold text-slate-700 sm:text-xs">
                <Clock3 size={14} className="text-brand-600" /> Ongkir & estimasi muncul saat pilih tujuan
              </span>
            </div>
            <div className="mt-5 flex flex-wrap items-center gap-2.5">
              <a href="#toko" className="inline-flex items-center gap-2 rounded-lg bg-brand-600 px-4 py-3 text-xs font-bold text-white transition hover:-translate-y-0.5 hover:bg-brand-700 sm:text-sm">
                Jelajahi toko <ArrowRight size={16} />
              </a>
              <Link to="/lacak" className="inline-flex items-center gap-2 rounded-lg border border-slate-200 bg-white px-3.5 py-3 text-xs font-semibold text-slate-700 transition hover:border-brand-300 hover:text-brand-700 sm:text-sm">
                <PackageCheck size={16} /> Lacak pesanan
              </Link>
            </div>
            <p className="mt-4 flex items-center gap-2 text-[11px] font-semibold text-slate-500 sm:text-xs">
              <Clock3 size={14} className="text-brand-600" /> Praktis untuk makan, nugas, dan kebutuhan harian.
            </p>
          </div>
        </div>
      </section>

      <section aria-labelledby="quick-categories-heading" className="mt-7 rounded-2xl border border-slate-200 bg-slate-100/80 p-3.5 sm:mt-9 sm:p-5">
        <div className="flex items-end justify-between gap-3">
          <div>
            <p className="text-[11px] font-bold uppercase tracking-[.14em] text-brand-700">Mulai dari kebutuhanmu</p>
            <h2 id="quick-categories-heading" className="mt-1 text-lg font-bold tracking-tight text-slate-900 sm:text-xl">Cari cepat</h2>
          </div>
          <a href="#toko" className="mb-1 inline-flex items-center gap-1 text-xs font-bold text-brand-700 hover:text-brand-800">Semua pilihan <ArrowRight size={14} /></a>
        </div>
        <div className="mt-3 grid grid-cols-2 gap-2.5 sm:grid-cols-3 lg:grid-cols-5">
          {quickCategories.map(({ label, note, icon: Icon, iconTone, activeTone, stripe }) => {
            const active = storeCategory === label;
            return (
              <button
                key={label}
                type="button"
                onClick={() => chooseQuickCategory(label)}
                aria-pressed={active}
                className={`group flex min-h-[76px] items-center gap-3 rounded-xl border border-t-[3px] px-3.5 py-3 text-left shadow-sm transition duration-200 hover:-translate-y-0.5 hover:shadow-md sm:min-h-[84px] sm:px-4 ${stripe} ${active ? activeTone : 'border-slate-200 bg-white'}`}
              >
                <span className={`grid h-10 w-10 shrink-0 place-items-center rounded-lg transition ${iconTone}`}>
                  <Icon size={19} strokeWidth={1.9} />
                </span>
                <span className="min-w-0">
                  <span className="block text-xs font-bold leading-4 text-slate-900 sm:text-sm">{label === 'Makanan & Minuman' ? 'Makan & minum' : label}</span>
                  <span className="mt-1 block text-[10px] leading-4 text-slate-500 sm:text-[11px]">{note}</span>
                </span>
              </button>
            );
          })}
        </div>
      </section>

      <section className="mt-6" id="toko">
        <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
          <div>
            <p className="text-xs font-semibold uppercase tracking-wide text-brand-700">Favorit sekitar kampus</p>
            <h2 className="mt-1 text-xl font-bold tracking-tight text-slate-900 sm:text-2xl">Katalog Produk</h2>
            <p className="mt-1 text-sm text-slate-500">Belanja praktis, kami antar sampai tujuan!</p>
            <p className="mt-1 text-xs text-slate-500">Pilih toko lokal untuk melihat produk dan harga yang tersedia.</p>
          </div>
        </div>

        <div className="mt-3 flex gap-2 overflow-x-auto pb-1">
          {storeCategories.map((item) => {
            const active = storeCategory === item;
            return (
              <button
                key={item}
                onClick={() => setStoreCategory(item)}
                aria-pressed={active}
                className={`inline-flex items-center gap-2 whitespace-nowrap rounded-lg px-4 py-2.5 text-xs font-semibold transition sm:text-sm ${active ? 'bg-brand-600 text-white shadow-sm ring-2 ring-brand-100' : 'border border-slate-200 bg-white text-slate-600 hover:border-brand-300 hover:text-brand-700'}`}
              >
                {active && <span className="grid h-4 w-4 place-items-center rounded-full bg-orange-500 text-white"><Check size={10} strokeWidth={3} /></span>}
                {item}
              </button>
            );
          })}
        </div>
        {query.trim() && !matchingStoreQuery && <p className="mt-2 text-xs text-slate-500">Pilih toko untuk mencari menu atau produk “{query.trim()}”.</p>}
        {error && <div className="mt-5"><ErrorBanner message={error} onClose={() => setError('')} /></div>}

        {loading ? <Loading label="Mencari toko sekitar kos..." /> : (
          <div className="mt-3 grid grid-cols-1 gap-3 pb-2 sm:grid-cols-2 lg:grid-cols-3 sm:gap-4">
            {filteredStores.map((store) => {
              const active = selectedStore?.toko_id === store.toko_id;
              return (
                <StoreCard key={store.toko_id} store={store} active={active} onClick={() => chooseStore(store)} />
              );
            })}
            {!filteredStores.length && <div className="col-span-full rounded-xl border border-dashed border-slate-300 p-10 text-center text-slate-500">Toko yang kamu cari belum ditemukan.</div>}
          </div>
        )}
      </section>
        </>
      )}

      {catalogView && selectedStore && (
        <section className="mt-8 scroll-mt-24 border-t border-slate-200 pt-6" id="produk">
          <div className="mb-5 flex flex-wrap items-center justify-between gap-3">
            <button
              type="button"
              onClick={() => {
                onCatalogViewChange(false);
                window.scrollTo(0, 0);
              }}
              className="inline-flex items-center gap-2 rounded-xl border border-slate-200 bg-white px-3.5 py-2.5 text-sm font-bold text-slate-700 transition hover:border-brand-300 hover:text-brand-700"
            >
              <ArrowRight size={16} className="rotate-180" /> Kembali ke Daftar Toko
            </button>
            <span className="inline-flex items-center gap-2 rounded-xl bg-sky-50 px-3.5 py-2.5 text-xs font-bold text-brand-700">
              <Store size={15} /> Toko aktif: {selectedStore.nama_toko}
            </span>
          </div>
          <div className="relative mt-4 aspect-[4/3] min-h-[260px] overflow-hidden rounded-2xl bg-slate-950 shadow-lg sm:aspect-video sm:min-h-[300px]">
            <StorePhoto store={selectedStore} className="absolute inset-0 h-full w-full" />
            <div className="absolute inset-0 bg-gradient-to-r from-slate-950/85 via-slate-950/55 to-slate-950/10" />
            <div className="relative z-10 flex min-h-[260px] flex-col justify-between gap-6 p-5 text-white sm:min-h-[300px] sm:flex-row sm:items-end sm:p-8">
              <div className="max-w-2xl">
                <span className="inline-flex rounded-full border border-white/30 bg-white/15 px-3 py-1 text-xs font-bold backdrop-blur-sm">
                  {selectedStore.jenis_toko || 'Toko lokal Balunijuk'}
                </span>
                <h1 className="mt-3 text-3xl font-black tracking-tight drop-shadow sm:text-4xl">{selectedStore.nama_toko}</h1>
                <p className="mt-2 flex items-center gap-2 text-sm font-semibold text-white/90">
                  <MapPin size={16} className="shrink-0" />
                  <span>{[selectedStore.alamat, selectedStore.nama_wilayah].filter(Boolean).join(' · ') || 'Balunijuk'}</span>
                </p>
                <span className="mt-4 inline-flex items-center gap-2 rounded-full border border-emerald-200/50 bg-emerald-950/60 px-3 py-1.5 text-xs font-bold text-emerald-100 shadow-sm backdrop-blur-sm">
                  <span className="h-2 w-2 rounded-full bg-emerald-400" /> Menerima pesanan
                </span>
              </div>
              <button
                type="button"
                onClick={() => document.getElementById('product-list')?.scrollIntoView({ behavior: 'smooth', block: 'start' })}
                className="inline-flex w-fit shrink-0 items-center gap-2 rounded-xl bg-white px-4 py-3 text-sm font-black text-slate-950 shadow-lg transition hover:bg-orange-50"
              >
                Lihat produk <ArrowRight size={17} />
              </button>
            </div>
          </div>
          <div className="mt-5 flex flex-col gap-2 sm:flex-row sm:items-end sm:justify-between">
            <div>
              <p className="text-xs font-bold uppercase tracking-wider text-brand-700">Belanja praktis, kami antar sampai tujuan!</p>
              <h2 className="mt-1 text-2xl font-bold tracking-tight text-slate-900">Katalog Produk</h2>
              <p className="mt-1 text-sm text-slate-500">Pilih menu dan kebutuhan yang tersedia di {selectedStore.nama_toko}.</p>
            </div>
          </div>

          {loadingProducts ? <Loading label="Memuat katalog toko..." /> : (
            <>
            <div className="mt-4 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
              <div className="relative w-full sm:max-w-xs">
                <Search size={17} className="absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400" />
                <input value={productSearch} onChange={(event) => setProductSearch(event.target.value)} placeholder="Cari menu atau kebutuhan..." className="w-full rounded-xl border border-slate-200 bg-slate-50 py-3 pl-10 pr-3 text-sm font-semibold outline-none transition focus:border-brand-400 focus:bg-white focus:ring-4 focus:ring-brand-50" />
              </div>
              <div className="flex gap-2 overflow-x-auto pb-0.5">
                {productCategories.map((item) => {
                  const count = products.filter((product) => matchesProductCategory(product, item)).length;
                  if (item !== 'Semua' && count === 0) return null;
                  return (
                    <button key={item} onClick={() => setProductCategory(item)} className={`inline-flex shrink-0 items-center gap-1.5 rounded-lg border px-3 py-2 text-[11px] font-semibold transition sm:text-xs ${productCategory === item ? 'border-brand-600 bg-brand-600 text-white' : 'border-slate-200 bg-white text-slate-600 hover:border-brand-300 hover:text-brand-700'}`}>
                      {item}<span className={`rounded-full px-1.5 py-0.5 text-[9px] ${productCategory === item ? 'bg-white text-brand-700' : 'bg-slate-100 text-slate-500'}`}>{count}</span>
                    </button>
                  );
                })}
              </div>
            </div>
            <div className="mt-4 flex items-center justify-between gap-3">
              <p className="text-xs font-semibold text-slate-500"><span className="font-black text-slate-800">{filteredProducts.length} pilihan</span> di {selectedStore.nama_toko}</p>
              <span className="hidden items-center gap-1.5 text-[11px] font-bold text-emerald-700 sm:inline-flex"><span className="h-1.5 w-1.5 rounded-full bg-emerald-500" /> Ketersediaan diperbarui pengelola</span>
            </div>
            <div id="product-list" className="mt-3 grid scroll-mt-24 grid-cols-2 gap-3 lg:grid-cols-4">
              {filteredProducts.map((product) => {
                const quantity = cart[product.produk_id]?.quantity || 0;
                const available = Boolean(product.tersedia) && Number(product.stok) > 0;
                const artwork = categoryArtwork[product.kategori] || defaultCategoryArtwork;
                return (
                  <article key={product.produk_id} className={`group overflow-hidden rounded-2xl border bg-white shadow-sm transition duration-200 ${available ? 'border-slate-200 hover:-translate-y-0.5 hover:border-slate-300 hover:shadow-md' : 'border-slate-200 opacity-75'}`}>
                  <ProductArtwork product={product} artwork={artwork} available={available} />
                    <div className="p-3.5 sm:p-4">
                      <p className="mb-1 text-[10px] font-semibold uppercase tracking-wide text-slate-500">{product.kategori || 'Kebutuhan kos'}</p>
                      <h3 className="line-clamp-2 min-h-10 text-sm font-semibold leading-5 text-slate-800 sm:text-base">{product.nama_produk}</h3>
                      <p className="mt-1 line-clamp-1 min-h-4 text-[11px] leading-4 text-slate-500 sm:text-xs">{product.deskripsi || 'Pilihan praktis untuk kebutuhan sehari-hari di kos.'}</p>
                      <div className="mt-3 flex items-end justify-between gap-2">
                        <div className="min-w-0">
                          <p className="tabular-nums text-base font-extrabold tracking-tight text-brand-700 sm:text-lg">{formatRupiah(product.harga)}</p>
                        </div>
                        {quantity ? (
                          <div className="flex items-center gap-1 rounded-lg border border-slate-200 p-0.5">
                            <button onClick={() => changeQuantity(product, -1)} className="grid h-7 w-7 place-items-center rounded-md text-slate-700 transition hover:bg-slate-100 hover:text-brand-700" aria-label={`Kurangi ${product.nama_produk}`}><Minus size={13} /></button>
                            <span className="w-4 text-center text-xs font-bold tabular-nums text-slate-900">{quantity}</span>
                            <button onClick={() => changeQuantity(product, 1)} disabled={quantity >= Number(product.stok)} className="grid h-7 w-7 place-items-center rounded-md bg-brand-600 text-white transition hover:bg-brand-700 disabled:cursor-not-allowed disabled:bg-slate-300" aria-label={`Tambah ${product.nama_produk}`}><Plus size={13} /></button>
                          </div>
                        ) : (
                          <button onClick={() => changeQuantity(product, 1)} disabled={!available} className="grid h-10 w-10 shrink-0 place-items-center rounded-full bg-orange-600 text-white transition hover:bg-orange-700 disabled:cursor-not-allowed disabled:bg-slate-200 disabled:text-slate-400" aria-label={`Tambah ${product.nama_produk}`} title={available ? 'Tambah ke keranjang' : 'Stok habis'}>
                            <Plus size={17} />
                          </button>
                        )}
                      </div>
                    </div>
                  </article>
                );
              })}
              {!filteredProducts.length && <div className="col-span-full rounded-xl border border-dashed border-slate-300 bg-white p-10 text-center text-sm font-semibold text-slate-500">{products.length ? 'Tidak ada produk yang cocok dengan pencarian ini.' : 'Katalog toko ini belum tersedia.'}</div>}
            </div>
            </>
          )}

          {!!itemCount && !checkoutOpen && (
            <div role="status" aria-live="polite" className="fixed inset-x-3 bottom-3 z-[1100] mx-auto flex max-w-xl items-center justify-between gap-4 rounded-xl border border-orange-200 bg-white p-3 text-slate-900 shadow-soft sm:bottom-5 sm:p-4 sm:px-6">
              <div className="flex items-center gap-3">
                <span className="relative grid h-12 w-12 shrink-0 place-items-center rounded-xl bg-orange-50 text-orange-700">
                  <ShoppingCart size={23} strokeWidth={2.2} aria-hidden="true" />
                  <span aria-hidden="true" className="absolute -right-1.5 -top-1.5 grid min-h-5 min-w-5 place-items-center rounded-full border-2 border-white bg-orange-600 px-1 text-[10px] font-black leading-none text-white">
                    {itemCount > 99 ? '99+' : itemCount}
                  </span>
                </span>
                <div>
                  <p className="text-xs font-bold text-slate-700">{itemCount} item di keranjang</p>
                  <p className="tabular-nums text-lg font-bold">{formatRupiah(subtotal)}</p>
                </div>
              </div>
              <button onClick={startCheckout} className="inline-flex items-center gap-2 rounded-lg bg-brand-600 px-4 py-3 text-sm font-bold text-white transition hover:bg-brand-700">Lanjut <ArrowRight size={17} /></button>
            </div>
          )}

          {checkoutOpen && (
            <section id="checkout" className="mt-8 scroll-mt-24 rounded-xl border border-slate-200 bg-white p-5 sm:p-8">
              {placedOrder ? (
                <div className="grid gap-6 lg:grid-cols-[1fr_.85fr]">
                  <div className="flex flex-col items-start justify-center">
                    <span className="grid h-14 w-14 place-items-center rounded-2xl bg-emerald-100 text-emerald-700"><Check size={27} /></span>
                    <p className="mt-5 text-xs font-black uppercase tracking-[.18em] text-emerald-700">Pesanan berhasil dikirim</p>
                    <h3 className="mt-2 text-3xl font-black text-slate-950">Tunggu kabar, ya!</h3>
                    <p className="mt-2 max-w-md text-sm leading-6 text-slate-500">Simpan kode ini untuk melihat perkembangan pesanan. Kami juga akan menghubungimu melalui WhatsApp.</p>
                    <p className="mt-3 rounded-xl bg-sky-50 p-3 text-sm font-semibold text-slate-700">
                      Tujuan: {placedOrder.nama_lokasi_manual || selectedDorm?.nama_kos || 'Tujuan pengantaran'} · {selectedDorm?.nama_wilayah || 'Balunijuk'}
                      {placedOrder.lokasi_manual && <><br /><span className="text-xs font-medium text-slate-500">Patokan: {placedOrder.lokasi_manual}</span></>}
                    </p>
                    <div className="mt-5 rounded-2xl bg-brand-50 px-5 py-4">
                      <p className="text-[11px] font-black uppercase tracking-widest text-brand-600">Kode lacak pesanan</p>
                      <p className="mt-1 font-mono text-2xl font-black tracking-[.18em] text-slate-950">{placedOrder.kode_tracking}</p>
                    </div>
                    <Link to={`/lacak/${placedOrder.kode_tracking}`} className="button-primary mt-5">Lacak pesanan <ArrowRight size={17} /></Link>
                  </div>
                  <div className="rounded-xl bg-slate-50 p-5">
                    <p className="mb-3 text-xs font-black uppercase tracking-wider text-slate-500">Item pesanan</p>
                    <ul className="mb-4 space-y-3">
                      {placedOrder.cartItems?.map(({ product, quantity }) => (
                        <li key={product.produk_id} className="flex items-center gap-3">
                          <ProductPhoto product={product} artwork={categoryArtwork[product.kategori] || defaultCategoryArtwork} className="h-12 w-12 shrink-0 rounded-lg border border-slate-200" />
                          <div className="min-w-0 flex-1">
                            <p className="truncate text-sm font-bold text-slate-900">{product.nama_produk}</p>
                            <p className="text-xs font-semibold text-slate-500">{quantity} × {formatRupiah(product.harga)}</p>
                          </div>
                        </li>
                      ))}
                    </ul>
                    <div className="my-4 border-t border-dashed border-slate-300" />
                    <div className="flex items-center justify-between gap-3"><span className="font-bold text-slate-600">Total belanja</span><span className="font-black">{formatRupiah(placedOrder.total_harga)}</span></div>
                    <div className="mt-3 flex items-center justify-between gap-3"><span className="font-bold text-slate-600">Ongkir · {Number.isFinite(placedOrder.jarak_tarif_km) ? `${placedOrder.jarak_tarif_km.toFixed(2)} km garis lurus` : 'jarak tidak tersedia'}</span><span className="font-black">{formatRupiah(placedOrder.biaya_pengantaran)}</span></div>
                    <div className="my-4 border-t border-dashed border-slate-300" />
                    <div className="flex items-center justify-between gap-3 text-lg"><span className="font-black">Total bayar COD</span><span className="text-2xl font-black text-brand-700">{formatRupiah(placedOrder.total_pembayaran)}</span></div>
                    <p className="mt-3 text-xs font-semibold text-slate-500">Estimasi {placedOrder.estimasi_menit} menit · pembayaran COD saat pesanan diterima.</p>
                  </div>
                </div>
              ) : (
                <form onSubmit={submitOrder}>
                  <div className="flex flex-col gap-2 sm:flex-row sm:items-end sm:justify-between">
                    <div><p className="text-xs font-black uppercase tracking-[.18em] text-brand-600">Satu langkah lagi</p><h3 className="mt-1 text-2xl font-black text-slate-950 sm:text-3xl">Ke mana kami antar?</h3></div>
                    <button type="button" onClick={() => setCheckoutOpen(false)} className="hidden text-sm font-bold text-slate-500 hover:text-slate-950 sm:block">Tutup</button>
                  </div>
                  <div className="mt-6 grid gap-6 lg:grid-cols-[1fr_.95fr]">
                    <div className="space-y-4">
                      <label className="block"><span className="label-text">Nama penerima</span><input required maxLength={100} value={form.nama_pemesan} onChange={(event) => setForm({ ...form, nama_pemesan: event.target.value })} placeholder="Nama kamu" className="input-field" /></label>
                      <label className="block"><span className="label-text">Nomor WhatsApp</span><input required type="tel" maxLength={20} value={form.no_wa_pemesan} onChange={(event) => setForm({ ...form, no_wa_pemesan: event.target.value })} placeholder="08xxxxxxxxxx" className="input-field" /></label>
                      <label className="block">
                        <span className="label-text">Lokasi kostan / tujuan</span>
                        <span className="relative block">
                          <select
                            required
                            value={form.kos_id}
                            onChange={(event) => {
                              setError('');
                              setForm((current) => ({ ...current, kos_id: event.target.value, nama_lokasi_manual: '', lokasi_manual: '' }));
                            }}
                            className="input-field appearance-none pr-10"
                          >
                            <option value="">Pilih kostan atau lokasi tujuan</option>
                            {dorms
                              .filter((dorm) => !selectedStore || Number(dorm.wilayah_id) === Number(selectedStore.wilayah_id))
                              .map((dorm) => <option key={dorm.kos_id} value={dorm.kos_id}>{dorm.nama_kos}</option>)}
                            <option value="manual" disabled={!referenceDorm}>Tambah Lokasi Lain</option>
                          </select>
                          <ChevronDown size={18} className="pointer-events-none absolute right-4 top-1/2 -translate-y-1/2 text-slate-400" />
                        </span>
                      </label>
                      {manualDestination && (
                        <label className="block">
                          <span className="label-text">Nama lokasi / area</span>
                          <input
                            required
                            maxLength={100}
                            value={form.nama_lokasi_manual}
                            onChange={(event) => setForm((current) => ({ ...current, nama_lokasi_manual: event.target.value }))}
                            placeholder="Contoh: Kampus UBB atau kontrakan"
                            className="input-field"
                          />
                        </label>
                      )}
                      {form.kos_id && <label className="block">
                        <span className="label-text">Catatan patokan <span className="font-medium text-slate-400">(opsional)</span></span>
                        <input
                          maxLength={250}
                          value={form.lokasi_manual}
                          onChange={(event) => setForm((current) => ({ ...current, lokasi_manual: event.target.value }))}
                          placeholder="Contoh: nama kos, gang, atau patokan bangunan"
                          className="input-field"
                        />
                      </label>}
                      <label className="block"><span className="label-text">Catatan tambahan <span className="font-medium text-slate-400">(opsional)</span></span><textarea rows={3} maxLength={1000} value={form.catatan} onChange={(event) => setForm({ ...form, catatan: event.target.value })} placeholder="Catatan untuk pesanan..." className="input-field resize-y" /></label>
                      <div className="rounded-2xl bg-amber-50 p-4 text-xs font-semibold leading-5 text-amber-800">Pembayaran COD dilakukan langsung saat pesanan diterima. Pastikan nomor WhatsApp aktif untuk konfirmasi.</div>
                    </div>
                    <div className="space-y-4">
                      <div className="rounded-xl border border-slate-200 bg-white p-4">
                        <h4 className="mb-3 text-sm font-black text-slate-900">Ringkasan item</h4>
                        <ul className="space-y-3">
                          {cartItems.map(({ product, quantity }) => (
                            <li key={product.produk_id} className="flex items-center gap-3">
                              <ProductPhoto product={product} artwork={categoryArtwork[product.kategori] || defaultCategoryArtwork} className="h-12 w-12 shrink-0 rounded-lg border border-slate-200" />
                              <div className="min-w-0 flex-1">
                                <p className="truncate text-sm font-bold text-slate-900">{product.nama_produk}</p>
                                <p className="text-xs font-semibold text-slate-500">{quantity} × {formatRupiah(product.harga)}</p>
                              </div>
                              <span className="shrink-0 text-xs font-black text-slate-700">{formatRupiah(Number(product.harga) * quantity)}</span>
                            </li>
                          ))}
                        </ul>
                      </div>
                      {selectedDorm && (
                        <div className="rounded-xl border border-sky-100 bg-sky-50 p-4">
                          <p className="text-xs font-bold uppercase tracking-wide text-brand-700">Tujuan pengantaran</p>
                          <p className="mt-1 font-extrabold text-slate-900">{destinationLabel}</p>
                          <p className="mt-1 text-xs text-slate-600">{manualDestination ? `Ongkir memakai titik acuan ${selectedDorm.nama_kos}; tuliskan lokasi dan patokan dengan jelas.` : selectedDorm.alamat || selectedDorm.nama_wilayah || 'Balunijuk'}</p>
                          {otherDestination && form.lokasi_manual.trim() && <p className="mt-2 text-xs font-semibold text-slate-700">Patokan: {form.lokasi_manual.trim()}</p>}
                        </div>
                      )}
                      {quote ? (
                        <div className="rounded-xl bg-slate-50 p-5">
                          <div className="flex items-center gap-3"><span className="grid h-10 w-10 place-items-center rounded-xl bg-brand-100 text-brand-700"><Truck size={20} /></span><div><p className="text-xs font-bold uppercase tracking-wider text-slate-400">Ongkir instan ke {destinationLabel}</p><p className="font-extrabold text-slate-950">Jarak garis lurus {quote.jarak_tarif_km.toFixed(2)} km</p></div></div>
                          <div className="my-4 border-t border-dashed border-slate-300" />
                          <div className="flex items-center justify-between text-sm"><span className="font-semibold text-slate-500">Subtotal belanja</span><span className="font-extrabold">{formatRupiah(subtotal)}</span></div>
                          <div className="mt-3 flex items-center justify-between text-sm"><span className="font-semibold text-slate-500">Ongkir</span><span className="text-xl font-black text-brand-700">{formatRupiah(quote.biaya_pengantaran)}</span></div>
                          <div className="mt-1 text-right text-[11px] font-semibold text-slate-400">{manualDestination ? `${quote.tarif_default ? 'Tarif standar' : 'Tarif lokasi'}; memakai titik acuan ${selectedDorm.nama_kos}` : 'Tarif dasar + tarif per km × jarak garis lurus'}</div>
                          <div className="my-4 border-t border-slate-200" />
                          <div className="flex items-center justify-between"><span className="font-black text-slate-900">Total bayar COD</span><span className="text-2xl font-black text-slate-950">{formatRupiah(subtotal + quote.biaya_pengantaran)}</span></div>
                        </div>
                      ) : quoteError ? <p role="alert" className="rounded-xl border border-rose-200 bg-rose-50 p-4 text-sm font-semibold text-rose-700">{quoteError}</p> : <div className="flex min-h-[180px] flex-col items-center justify-center rounded-xl border border-dashed border-slate-300 bg-slate-50 px-5 text-center"><MapPin size={23} className="text-brand-500" /><p className="mt-3 font-extrabold text-slate-700">Pilih kostan atau tambahkan lokasi untuk melihat ongkir</p><p className="mt-1 text-xs text-slate-500">Ongkir muncul langsung memakai tarif wilayah.</p></div>}
                      <ErrorBanner message={error} />
                      <button type="submit" disabled={submitting || !quote || !cartItems.length || !form.nama_pemesan.trim() || !form.no_wa_pemesan.trim() || !form.kos_id || (manualDestination && !form.nama_lokasi_manual.trim())} className="button-primary w-full py-4 text-base disabled:cursor-not-allowed disabled:bg-slate-300 disabled:shadow-none">
                        {submitting ? 'Mengirim pesanan...' : quote ? `Pesan sekarang · ${formatRupiah(subtotal + quote.biaya_pengantaran)}` : 'Pilih lokasi untuk menghitung ongkir'} <ArrowRight size={18} />
                      </button>
                      <button type="button" onClick={() => setCheckoutOpen(false)} className="w-full rounded-2xl py-2 text-sm font-bold text-slate-500 hover:text-slate-900 sm:hidden">Tutup</button>
                    </div>
                  </div>
                </form>
              )}
            </section>
          )}
        </section>
      )}

      {cartPanelOpen && (
        <div className="cart-backdrop-enter fixed inset-0 z-[1600] bg-slate-950/45" onClick={() => setCartPanelOpen(false)}>
          <section
            role="dialog"
            aria-modal="true"
            aria-labelledby="cart-panel-title"
            className="cart-drawer-enter absolute inset-y-0 right-0 flex w-full max-w-md flex-col bg-white shadow-2xl"
            onClick={(event) => event.stopPropagation()}
          >
            <header className="flex items-center justify-between border-b border-slate-200 px-5 py-4">
              <div>
                <h2 id="cart-panel-title" className="text-xl font-black text-slate-950">Keranjang</h2>
                <p className="mt-0.5 text-xs font-semibold text-slate-500">{itemCount} item · {selectedStore?.nama_toko || 'Belum memilih toko'}</p>
              </div>
              <button type="button" onClick={() => setCartPanelOpen(false)} aria-label="Tutup keranjang" className="grid h-10 w-10 place-items-center rounded-xl text-slate-500 transition hover:bg-slate-100 hover:text-slate-900">
                <X size={19} />
              </button>
            </header>
            <div className="flex-1 overflow-y-auto p-5">
              {cartItems.length ? (
                <ul className="space-y-3">
                  {cartItems.map(({ product, quantity }) => (
                    <li key={product.produk_id} className="flex items-center justify-between gap-3 rounded-xl border border-slate-200 p-3">
                      <ProductPhoto product={product} artwork={categoryArtwork[product.kategori] || defaultCategoryArtwork} className="h-16 w-16 shrink-0 rounded-lg border border-slate-200" />
                      <div className="min-w-0 flex-1">
                        <p className="truncate text-sm font-bold text-slate-900">{product.nama_produk}</p>
                        <p className="mt-1 text-xs font-semibold text-brand-700">{formatRupiah(product.harga)}</p>
                      </div>
                      <div className="flex shrink-0 items-center gap-1 rounded-lg border border-slate-200 p-0.5">
                        <button type="button" onClick={() => changeQuantity(product, -1)} aria-label={`Kurangi ${product.nama_produk}`} className="grid h-8 w-8 place-items-center rounded-md text-slate-700 transition hover:bg-slate-100"><Minus size={14} /></button>
                        <span className="w-5 text-center text-xs font-bold tabular-nums">{quantity}</span>
                        <button type="button" onClick={() => changeQuantity(product, 1)} disabled={quantity >= Number(product.stok)} aria-label={`Tambah ${product.nama_produk}`} className="grid h-8 w-8 place-items-center rounded-md bg-brand-600 text-white transition hover:bg-brand-700 disabled:cursor-not-allowed disabled:bg-slate-300"><Plus size={14} /></button>
                      </div>
                    </li>
                  ))}
                </ul>
              ) : (
                <div className="flex h-full min-h-64 flex-col items-center justify-center text-center">
                  <span className="grid h-16 w-16 place-items-center rounded-2xl bg-orange-50 text-orange-600"><ShoppingCart size={29} /></span>
                  <h3 className="mt-4 text-lg font-extrabold text-slate-900">Keranjangmu masih kosong</h3>
                  <p className="mt-1 max-w-xs text-sm leading-6 text-slate-500">Pilih toko dan tambahkan produk. Kami simpan pesanan dalam satu toko agar ongkir dan pelacakan tetap akurat.</p>
                </div>
              )}
            </div>
            <div className="border-t border-slate-200 p-5">
              <div className="mb-4 flex items-center justify-between">
                <span className="text-sm font-semibold text-slate-600">Subtotal</span>
                <span className="text-lg font-black text-slate-950">{formatRupiah(subtotal)}</span>
              </div>
              <button type="button" onClick={continueToCheckout} className="button-primary w-full">
                {cartItems.length ? <>Lanjut ke checkout <ArrowRight size={17} /></> : 'Jelajahi katalog'}
              </button>
            </div>
          </section>
        </div>
      )}

      {pendingStore && (
        <div className="fixed inset-0 z-[1700] grid place-items-center bg-slate-950/45 p-4" onClick={() => setPendingStore(null)}>
          <section
            role="alertdialog"
            aria-modal="true"
            aria-labelledby="store-switch-title"
            className="w-full max-w-lg rounded-2xl border border-slate-200 bg-white p-6 shadow-2xl sm:p-7"
            onClick={(event) => event.stopPropagation()}
          >
            <span className="grid h-11 w-11 place-items-center rounded-xl bg-orange-50 text-orange-700"><Store size={21} /></span>
            <h2 id="store-switch-title" className="mt-4 text-xl font-black text-slate-950">Satu pesanan untuk satu toko</h2>
            <p className="mt-2 text-sm leading-6 text-slate-600">
              Keranjangmu berisi produk dari <strong>{selectedStore?.nama_toko}</strong>. Produk dari <strong>{pendingStore.nama_toko}</strong> perlu dipesan terpisah supaya ongkir, pesanan, dan kode lacak tetap sesuai.
            </p>
            <div className="mt-5 grid gap-2 sm:grid-cols-2">
              <button
                type="button"
                onClick={() => {
                  setPendingStore(null);
                  startCheckout();
                  window.requestAnimationFrame(() => document.getElementById('checkout')?.scrollIntoView({ behavior: 'smooth', block: 'start' }));
                }}
                className="button-primary w-full"
              >
                Selesaikan pesanan ini
              </button>
              <button type="button" onClick={confirmStoreChange} className="rounded-xl border border-orange-200 bg-orange-50 px-4 py-3 text-sm font-bold text-orange-800 transition hover:bg-orange-100">
                Kosongkan & ganti toko
              </button>
            </div>
            <button type="button" onClick={() => setPendingStore(null)} className="mt-3 w-full rounded-xl px-4 py-2 text-sm font-semibold text-slate-500 transition hover:bg-slate-50 hover:text-slate-800">
              Tetap di toko saat ini
            </button>
          </section>
        </div>
      )}
    </div>
  );
}

export default ShopPage;

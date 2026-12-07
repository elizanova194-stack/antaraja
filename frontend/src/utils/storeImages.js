export function storeImageFor(store) {
  const name = store.nama_toko?.toLowerCase() || '';
  const type = store.jenis_toko?.toLowerCase() || '';

  if (name.includes('warung asyik')) return '/images/stores/warung_asyik.jpeg';
  if (name.includes('kedai kopi')) return '/images/stores/kedai_kopi.jpeg';
  if (name.includes('atk & elektronik')) return '/images/stores/atk_balunijuk.jpeg';
  if (name.includes('dd mart')) return '/images/stores/dd_mart.jpeg';
  if (name.includes('jose sembako')) return '/images/stores/jose_sembako.jpeg';
  if (name.includes('melia jaya')) return '/images/stores/melia_jaya.jpeg';
  if (name.includes('toko mora')) return '/images/stores/mora_sembako.jpeg';
  if (name.includes('sanov')) return '/images/stores/sanov_sembako.jpeg';
  if (type.includes('atk') || type.includes('elektronik')) return '/images/stores/atk_balunijuk.jpeg';
  if (name.includes('kopi') || type.includes('kopi')) return '/images/stores/kedai_kopi.jpeg';
  if (type.includes('makanan') || type.includes('warung') || type.includes('camilan')) return '/images/stores/warung_asyik.jpeg';
  if (type.includes('minimarket') || type.includes('mart')) return '/images/stores/dd_mart.jpeg';
  if (type.includes('sembako')) return '/images/stores/mora_sembako.jpeg';
  return null;
}

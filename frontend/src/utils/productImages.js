const PRODUCT_IMAGE_PATTERN = /\.(?:jpe?g|png|webp)$/i;
const CATEGORY_IMAGE_NAMES = new Set(['atk', 'elektronik', 'kebersihan', 'kesehatan', 'makanan', 'sembako']);
const IGNORED_TOKENS = new Set([
  'aneka',
  'dewasa',
  'item',
  'mekanik',
  'produk',
  'rasa',
  'santap',
  'siap',
  'untuk',
  'ulang',
  'whiteboard',
]);
const TOKEN_ALIASES = {
  angin: 'kayu',
  beras: 'rice',
  bubuk: null,
  cair: 'liquid',
  detergen: 'detergent',
  es: null,
  flu: 'demam',
  galon: 'mineral',
  hitam: null,
  iced: null,
  jeruk: 'orange',
  kuning: null,
  kuah: 'ayam',
  keluarga: null,
  kopi: 'coffee',
  mandi: 'soap',
  mi: 'mie',
  pakaian: 'laundry',
  paracetamol: 'demam',
  pensil: 'pen',
  pewangi: 'laundry',
  pulpen: 'pen',
  spidol: 'pen',
  sampo: 'shampoo',
  sabun: 'soap',
  susu: 'milk',
  tawar: 'isi',
  teh: 'tea',
  biru: null,
};

function getImageName(imagePath) {
  return String(imagePath)
    .split(/[?#]/, 1)[0]
    .split(/[\\/]/)
    .pop()
    .replace(/\.[^.]+$/, '');
}

export function isCategoryArtworkPath(imagePath) {
  return CATEGORY_IMAGE_NAMES.has(getImageName(imagePath).toLowerCase());
}

function getTokens(value) {
  const normalized = normalizeProductName(value)
    .replace(/instan(goreng|ayam|kuah|cup)/g, 'instan_$1')
    .replace(/isi_(?:ulang_)?\d+(?:ml|mg|kg|g|mm|cm|m|l)?\b/g, '');

  return normalized.split('_').flatMap((token) => {
    if (!token || /^\d+(?:\.\d+)?(?:ml|mg|l|kg|g|mm|cm|m)?$/.test(token)) return [];
    if (IGNORED_TOKENS.has(token)) return [];
    const alias = Object.prototype.hasOwnProperty.call(TOKEN_ALIASES, token)
      ? TOKEN_ALIASES[token]
      : token;
    return alias ? alias.split('_') : [];
  });
}

export function normalizeProductName(value) {
  return String(value || '')
    .normalize('NFKD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .replace(/(\d+(?:[.,]\d+)?)\s*(ml|mg|kg|g|mm|cm|m|l)\b/g, (_, amount, unit) => (
      `${amount.replace(/[.,]/g, '')}${unit}`
    ))
    .replace(/([a-z])(\d+(?:[.,]\d+)?(?:ml|mg|kg|g|mm|cm|m|l)\b)/g, '$1_$2')
    .replace(/[^a-z0-9]+/g, '_')
    .replace(/^_+|_+$/g, '');
}

function getMeasurements(value) {
  const normalized = normalizeProductName(value);
  return [...normalized.matchAll(/(?:^|_)(\d+(?:p\d+)?(?:ml|mg|kg|g|mm|cm|m|l))(?=_|$)/g)]
    .map((match) => match[1]);
}

export function listProductImageFiles(fileNames) {
  return [...new Set(fileNames
    .filter((fileName) => PRODUCT_IMAGE_PATTERN.test(fileName))
    .filter((fileName) => !isCategoryArtworkPath(fileName))
    .map((fileName) => `/images/products/${fileName}`))]
    .sort((left, right) => left.localeCompare(right));
}

export function resolveProductImage(productName, imagePaths) {
  const normalizedName = normalizeProductName(productName);
  if (!normalizedName) return null;

  const candidates = listProductImageFiles(imagePaths.map((imagePath) => (
    imagePath.split(/[\\/]/).pop()
  )));
  const exactMatch = candidates.find((imagePath) => (
    normalizeProductName(getImageName(imagePath)) === normalizedName
  ));
  if (exactMatch) return exactMatch;

  const productTokens = new Set(getTokens(productName));
  if (!productTokens.size) return null;

  let bestMatch = null;
  const productMeasurements = getMeasurements(productName);
  for (const imagePath of candidates) {
    const imageTokens = new Set(getTokens(getImageName(imagePath)));
    if (!imageTokens.size) continue;

    const overlap = [...productTokens].filter((token) => imageTokens.has(token)).length;
    if (!overlap) continue;
    const imageMeasurements = getMeasurements(getImageName(imagePath));
    const hasMatchingMeasurement = productMeasurements.some((measurement) => imageMeasurements.includes(measurement));
    if (
      overlap === productTokens.size
      && overlap === imageTokens.size
      && (!productMeasurements.length || !imageMeasurements.length || hasMatchingMeasurement)
    ) return imagePath;

    const productCoverage = overlap / productTokens.size;
    const imageCoverage = overlap / imageTokens.size;
    const score = productCoverage * 0.7
      + imageCoverage * 0.3
      - (productMeasurements.length && imageMeasurements.length && !hasMatchingMeasurement ? 0.2 : 0)
      + (productMeasurements.length && imageTokens.has('varian') && !hasMatchingMeasurement ? 0.12 : 0);
    if (score < 0.62 || (bestMatch && score <= bestMatch.score)) continue;
    bestMatch = { imagePath, score };
  }

  return bestMatch?.imagePath || null;
}

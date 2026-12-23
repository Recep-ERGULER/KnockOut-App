// utils/bodyMetrics.js
// Vücut kütle indeksi (VKİ) ve kilo takibi hesapları (saf fonksiyonlar).
// React veya Expo'ya bağlı değildir; scripts/body-metrics.test.mjs doğrudan test eder.

/** Kilo kaydı: gün (YYYY-AA-GG) → kg. null: kullanıcı o günün kaydını sildi (diğer cihazlara da silinsin diye tutulur). */
/** @typedef {Object<string, number | null>} WeightLog */
/** @typedef {{ day: string, kg: number, time: number }} WeightEntry */

export const MIN_KG = 30;
export const MAX_KG = 250;
/** Yetişkin VKİ aralıkları 18 yaşından küçüklere uygulanmaz. */
export const ADULT_AGE = 18;
const DAY_MS = 24 * 60 * 60 * 1000;

/** Yetişkinler için Dünya Sağlık Örgütü aralıkları (alt sınır dahil). Çubuk 15–40 arasını gösterir. */
export const BMI_BANDS = [
  { id: 'under', label: 'Zayıf', from: 15, to: 18.5, range: '18,5 altı' },
  { id: 'normal', label: 'Normal', from: 18.5, to: 25, range: '18,5–24,9' },
  { id: 'over', label: 'Fazla kilolu', from: 25, to: 30, range: '25–29,9' },
  { id: 'obese', label: 'Obezite', from: 30, to: 40, range: '30 ve üstü' },
];

/** @param {number} value */
const round1 = value => Math.round(value * 10) / 10;

/**
 * "72,4" veya "72.4" → 72.4. Aralık dışı ya da geçersiz değerde null.
 * @param {unknown} value @returns {number | null}
 */
export function parseBodyWeight(value) {
  const text = String(value ?? '').trim().replace(',', '.');
  if (!/^\d{2,3}(\.\d+)?$/.test(text)) return null;
  const kg = round1(Number(text));
  return kg >= MIN_KG && kg <= MAX_KG ? kg : null;
}

/** Kilo alanına yazılanı süzer: en fazla 3 rakam, bir virgül ve bir ondalık. @param {string} text */
export function cleanWeightInput(text) {
  const [whole, ...rest] = text.replace(/\./g, ',').replace(/[^0-9,]/g, '').split(',');
  return rest.length ? `${whole.slice(0, 3)},${rest.join('').slice(0, 1)}` : whole.slice(0, 3);
}

/** 72.4 → "72,4" @param {number} value */
export const formatNumber = value => String(round1(value)).replace('.', ',');

/** Artı/eksi işaretli fark: -1.2 → "−1,2" @param {number} value */
export function formatChange(value) {
  const rounded = round1(value);
  return `${rounded > 0 ? '+' : rounded < 0 ? '−' : ''}${formatNumber(Math.abs(rounded))}`;
}

/**
 * Boy ve kilodan VKİ (kg / m²). Eksik ya da gerçekçi olmayan değerde null.
 * @param {unknown} heightCm @param {unknown} weightKg @returns {number | null}
 */
export function bodyMassIndex(heightCm, weightKg) {
  const height = Number(heightCm);
  const kg = parseBodyWeight(weightKg);
  if (!(height >= 50 && height <= 250) || kg === null) return null;
  const bmi = round1(kg / (height / 100) ** 2);
  return bmi >= 10 && bmi <= 80 ? bmi : null;
}

/** VKİ değerinin yetişkin aralığı. @param {number} bmi */
export function bmiBand(bmi) {
  return BMI_BANDS.find(band => bmi < band.to) || BMI_BANDS[BMI_BANDS.length - 1];
}

/** VKİ'nin 15–40 çubuğundaki yeri, 0–1. @param {number} bmi */
export function bmiPosition(bmi) {
  return Math.min(1, Math.max(0, (bmi - 15) / 25));
}

/** Yaş girilmişse ve 18'den küçükse true. @param {unknown} age */
export function isMinor(age) {
  const value = Number(age);
  return value > 0 && value < ADULT_AGE;
}

/** Boya göre VKİ'nin normal çıktığı kilo aralığı. @param {unknown} heightCm @returns {{ min: number, max: number } | null} */
export function healthyWeightRange(heightCm) {
  const height = Number(heightCm);
  if (!(height >= 50 && height <= 250)) return null;
  const square = (height / 100) ** 2;
  return { min: Math.ceil(18.5 * square * 10) / 10, max: Math.floor(24.9 * square * 10) / 10 };
}

/** Yerel saate göre gün anahtarı. @param {Date} [date] */
export function dayKey(date = new Date()) {
  const pad = (/** @type {number} */ n) => String(n).padStart(2, '0');
  return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}`;
}

/** Gün anahtarını o günün öğlenine çevirir; geçersizse NaN. @param {string} day */
export function dayTime(day) {
  const match = /^(\d{4})-(\d{2})-(\d{2})$/.exec(day);
  if (!match) return NaN;
  const date = new Date(Number(match[1]), Number(match[2]) - 1, Number(match[3]), 12);
  return dayKey(date) === day ? date.getTime() : NaN;
}

/** Günü ileri/geri kaydırır. @param {string} day @param {number} amount */
export function shiftDay(day, amount) {
  const date = new Date(dayTime(day));
  date.setDate(date.getDate() + amount);
  return dayKey(date);
}

/** Kayıtları eskiden yeniye sıralar; silinen ve bozuk olanları atar. @param {unknown} log @returns {WeightEntry[]} */
export function weightEntries(log) {
  if (!log || typeof log !== 'object') return [];
  return Object.entries(log).flatMap(([day, value]) => {
    const time = dayTime(day);
    const kg = typeof value === 'number' ? parseBodyWeight(value) : null;
    return kg === null || !Number.isFinite(time) ? [] : [{ day, kg, time }];
  }).sort((a, b) => a.time - b.time);
}

/** Son `days` günün kayıtları; 0 hepsi. @param {WeightEntry[]} entries @param {number} days @param {string} [today] */
export function entriesInPeriod(entries, days, today = dayKey()) {
  return days ? entries.filter(entry => entry.day > shiftDay(today, -days)) : entries;
}

/**
 * Haftalık ortalama değişim (kg): son 28 günün kayıtlarına en uygun doğrunun eğimi. Günlük su oynamalarından
 * az etkilenir. Kayıtlar en az 7 günü kapsamıyorsa null.
 * @param {WeightEntry[]} entries @param {string} [today]
 */
export function weeklyTrend(entries, today = dayKey()) {
  const recent = entriesInPeriod(entries, 28, today);
  if (recent.length < 2 || recent[recent.length - 1].time - recent[0].time < 6.5 * DAY_MS) return null;
  const x = recent.map(entry => (entry.time - recent[0].time) / (7 * DAY_MS));
  const meanX = x.reduce((sum, value) => sum + value, 0) / x.length;
  const meanY = recent.reduce((sum, entry) => sum + entry.kg, 0) / x.length;
  const top = recent.reduce((sum, entry, i) => sum + (x[i] - meanX) * (entry.kg - meanY), 0);
  return top / x.reduce((sum, value) => sum + (value - meanX) ** 2, 0);
}

/**
 * Hedefe giden yol. `from` hedef konduğu andaki kilodur; kilo verme ve alma hedefinde aynı çalışır.
 * @param {{ from: number, current: number, target: number, trend?: number | null }} input
 */
export function targetProgress({ from, current, target, trend = null }) {
  const losing = target < from;
  const remaining = Math.max(0, round1(losing ? current - target : target - current));
  const total = Math.abs(from - target);
  const done = losing ? from - current : current - from;
  const reached = remaining === 0;
  const speed = trend === null ? 0 : losing ? -trend : trend;
  const weeks = !reached && speed >= 0.1 ? Math.ceil(remaining / speed) : null;
  return {
    losing, remaining, reached,
    percent: reached ? 100 : total > 0 ? Math.min(100, Math.max(0, Math.round(done / total * 100))) : 0,
    // İki yıldan uzun tahmin anlamlı değildir.
    weeks: weeks !== null && weeks <= 104 ? weeks : null,
  };
}

/**
 * Hedef kiloyu denetler; sorun yoksa boş metin döner.
 * @param {{ target: number | null, current: number | null, height: unknown }} input
 */
export function targetError({ target, current, height }) {
  if (target === null) return `Hedefini ${MIN_KG}–${MAX_KG} kg arasında gir.`;
  if (current !== null && target === current) return 'Hedefin şu anki kilonla aynı.';
  const range = healthyWeightRange(height);
  if (range && target < range.min && (current === null || target < current))
    return `Boyuna göre bu hedef sağlıklı aralığın altında. En az ${formatNumber(range.min)} kg seçebilirsin.`;
  return '';
}

/** Grafik için 3–6 yuvarlak eksen değeri. @param {number} min @param {number} max @returns {number[]} */
export function axisTicks(min, max) {
  const pad = Math.max(0.5, (max - min) * 0.1);
  const span = max - min + pad * 2;
  const step = [0.5, 1, 2, 5, 10, 20, 50].find(value => span / value <= 4) || 100;
  const first = Math.floor((min - pad) / step) * step;
  const ticks = [first];
  while (ticks[ticks.length - 1] < max + pad) ticks.push(round1(ticks[ticks.length - 1] + step));
  return ticks;
}

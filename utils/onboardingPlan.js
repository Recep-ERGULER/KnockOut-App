// utils/onboardingPlan.js
// Tanıtım sorularının tanımı ve cevaplardan kişisel başlangıç planı çıkaran saf fonksiyonlar.
// React veya Expo'ya bağlı değildir; scripts/onboarding.test.mjs doğrudan test eder.
import { riskyProgram } from './planLogic.js';

/**
 * @typedef {object} QuestionOption
 * @property {string} id
 * @property {string} label
 * @property {string} [hint]   Seçeneğin altındaki kısa açıklama
 * @property {string} icon     MaterialCommunityIcons adı
 * @property {string} [note]   Seçilince çıkan "köşe notu"
 * @property {boolean} [exclusive] Çoklu seçimde tek başına seçilir (ör. "Yok")
 */
/**
 * @typedef {object} Question
 * @property {string} id
 * @property {number} round   1–3: ekrandaki raunt
 * @property {string} title
 * @property {string} [subtitle]
 * @property {'single' | 'multi' | 'scale' | 'stepper' | 'weekdays' | 'name' | 'body' | 'age'} kind
 * @property {QuestionOption[]} [options]
 * @property {{ min: number, max: number, unit: string, notes: Record<number, string> }} [range]
 */

/**
 * Tanıtım cevapları (isim, boy, kilo…). Tek kullanımlıktır: soruların hemen ardından açılan hesaba
 * uygulanır ve silinir. Var olan hesaba girişte ve çıkışta da atılır; başka bir hesaba geçmez.
 */
export const ONBOARDING_KEY = '@onboarding_profile';
/** Bu cihazda tanıtımın bir kez görüldüğü bilgisi. Varsa sorular yerine kısa "Ringe dön" ekranı çıkar. */
export const ONBOARDING_SEEN_KEY = '@onboarding_seen';
/** Cevaplar en fazla bu kadar süre bekler; daha geç açılan hesaba uygulanmaz. */
export const ONBOARDING_ANSWERS_TTL_MS = 24 * 60 * 60 * 1000;

// Soru turları (raunt) ve isimleri.
export const ROUNDS = ['SEN', 'HEDEF', 'ANTRENMAN'];

/** @type {Question[]} */
export const QUESTIONS = [
  { id: 'name', round: 1, kind: 'name', title: 'Sana nasıl seslenelim?', subtitle: 'Profilinde bu isim görünecek. İstersen takma adını da yazabilirsin.' },
  { id: 'age', round: 1, kind: 'age', title: 'Kaç yaşındasın?', subtitle: 'Isınma süresini ve tempoyu yaşına göre ayarlarım.' },
  { id: 'body', round: 1, kind: 'body', title: 'Boyun ve kilon kaç?', subtitle: 'Yoğunluğu ve ilerlemeni buna göre hesaplarım. Profilinde görünür, başkasıyla paylaşılmaz.' },
  { id: 'goal', round: 2, kind: 'single', title: 'Antrenmanla neyi başarmak istiyorsun?', subtitle: 'Planını bu hedefe göre kuracağım.', options: [
    { id: 'technique', label: 'Boks tekniğini öğrenmek', hint: 'Gard, jab, ayak oyunu', icon: 'boxing-glove', note: 'Temel önce gelir. İlk haftalar duruş, denge ve düz yumruklar üzerine olacak.' },
    { id: 'conditioning', label: 'Kondisyonumu artırmak', hint: 'Raunt sonuna kadar nefes', icon: 'heart-pulse', note: 'Raunt–dinlenme düzeninde çalışacağız; nefesin her hafta biraz daha uzun dayanacak.' },
    { id: 'fatloss', label: 'Yağ yakıp forma girmek', hint: 'Tempolu, terleten seanslar', icon: 'fire', note: 'Boks en çok kalori yakan sporlardan. Tempoyu adım adım artırırız. Kilonun değişimini Profil sekmesindeki kilo takibinden izleyebilirsin.' },
    { id: 'power', label: 'Güç ve patlayıcılık', hint: 'Daha sert, daha hızlı', icon: 'lightning-bolt', note: 'Güç bacaktan ve gövdeden gelir. Kuvvet ve core çalışmalarını öne alacağım.' },
  ] },
  { id: 'experience', round: 2, kind: 'single', title: 'Boks tecrüben ne kadar?', options: [
    { id: 'none', label: 'Hiç eldiven giymedim', icon: 'sprout', note: 'Harika bir başlangıç noktası. Kötü alışkanlık yok, sıfırdan doğru öğreneceğiz.' },
    { id: 'some', label: 'Birkaç kez denedim', icon: 'hand-back-right-outline', note: 'Temeli tazeleyip hızla kombinasyonlara geçeriz.' },
    { id: 'regular', label: 'Düzenli çalışıyorum', icon: 'calendar-check-outline', note: 'O zaman temel turu kısa tutup yoğunluğu artırırız.' },
    { id: 'fighter', label: 'Ring / maç tecrübem var', icon: 'trophy-outline', note: 'Saygılar. Programın kamp temposuna yakın olacak.' },
  ] },
  { id: 'activity', round: 2, kind: 'scale', title: 'Gün içinde ne kadar hareket ediyorsun?', subtitle: 'Antrenman dışındaki günlük hayatını düşün.', options: [
    { id: 'sedentary', label: 'Masa başı', hint: 'Günün çoğu oturarak geçiyor', icon: 'seat-recline-normal' },
    { id: 'light', label: 'Hafif aktif', hint: 'Ara sıra yürüyüş, hafif egzersiz', icon: 'walk' },
    { id: 'active', label: 'Aktif', hint: 'Haftada birkaç kez spor yapıyorum', icon: 'run' },
    { id: 'athlete', label: 'Çok aktif', hint: 'Neredeyse her gün antrenman', icon: 'run-fast' },
  ] },
  { id: 'limits', round: 2, kind: 'multi', title: 'Ağrı ya da sakatlık yaşadığın bir bölge var mı?', subtitle: 'O bölgeyi zorlayan hareketleri hafifleteceğim. Birden fazla seçebilirsin.', options: [
    { id: 'none', label: 'Yok, her şey yolunda', icon: 'shield-check-outline', exclusive: true },
    { id: 'shoulder', label: 'Omuz', icon: 'arm-flex-outline' },
    { id: 'wrist', label: 'Bilek / el', icon: 'hand-back-left-outline' },
    { id: 'knee', label: 'Diz', icon: 'human-handsdown' },
    { id: 'back', label: 'Bel / sırt', icon: 'human' },
  ] },
  { id: 'equipment', round: 3, kind: 'multi', title: 'Antrenman yapmak için hangi ekipmanlara sahipsin?', subtitle: 'Hiçbiri yoksa sorun değil; ekipmansız da çok iyi çalışırız.', options: [
    { id: 'none', label: 'Sadece ben ve boş alan', icon: 'human-handsup', exclusive: true },
    { id: 'rope', label: 'Atlama ipi', icon: 'jump-rope' },
    { id: 'bag', label: 'Kum torbası', icon: 'sack' },
    { id: 'weights', label: 'Dambıl / ağırlık', icon: 'dumbbell' },
  ] },
  { id: 'days', round: 3, kind: 'weekdays', title: 'Hangi günler antrenman yapacaksın?', subtitle: 'Antrenman yapacağın günlere dokun. En az 2 gün seç.', range: { min: 2, max: 7, unit: 'gün', notes: {
    2: 'Az ama düzenli. Başlamak için en sağlam yol.',
    3: 'Altın oran: çalışma ve toparlanma dengede.',
    4: 'Ciddi bir tempo. Dinlenme günlerini atlama.',
    5: 'Kamp temposu. Uykuna ve beslenmene dikkat.',
    6: 'Profesyonel yük. En az bir tam dinlenme günü şart.',
    7: 'Her gün yüklenmek sakatlık riskini artırır; en az bir günü hafif tut.',
  } } },
  { id: 'minutes', round: 3, kind: 'single', title: 'Bir antrenmana ne kadar zaman ayırabilirsin?', options: [
    { id: '15', label: '15–20 dakika', hint: 'Kısa ve yoğun', icon: 'timer-sand' },
    { id: '30', label: '25–35 dakika', hint: 'Isınma + 4–6 raunt', icon: 'timer-outline' },
    { id: '45', label: '40 dakika ve üstü', hint: 'Tam antrenman', icon: 'timer-cog-outline' },
  ] },
];

/** @typedef {Record<string, string | string[] | number>} Answers */

/** @param {unknown} v */
export const validName = v => typeof v === 'string' && v.trim().length >= 2 && v.trim().length <= 40;
/** @param {unknown} v */
export const validHeight = v => typeof v === 'string' && /^\d{2,3}$/.test(v) && Number(v) >= 50 && Number(v) <= 250;
/** @param {unknown} v */
export const validBodyWeight = v => typeof v === 'string' && /^\d{2,3}$/.test(v) && Number(v) >= 30 && Number(v) <= 250;
/** @param {unknown} v */
/** Asgari yaş 13 (çocuk gizliliği kuralları nedeniyle). */
export const MIN_AGE = 13;
export const validAge = v => typeof v === 'string' && /^\d{1,2}$/.test(v) && Number(v) >= MIN_AGE && Number(v) <= 90;

/** @param {Question} question @param {Answers} answers */
export function isAnswered(question, answers) {
  const value = answers[question.id];
  if (question.kind === 'name') return validName(value);
  if (question.kind === 'body') return validHeight(answers.height) && validBodyWeight(answers.weight);
  if (question.kind === 'age') return validAge(value);
  if (question.kind === 'multi') return Array.isArray(value) && value.length > 0;
  if (question.kind === 'stepper') return typeof value === 'number';
  if (question.kind === 'weekdays') return Array.isArray(value) && value.length >= (question.range?.min ?? 1);
  return typeof value === 'string' && value.length > 0;
}

/**
 * Çoklu seçimde bir seçeneği açar/kapatır. "Yok" gibi tekil seçenek diğerlerini temizler.
 * @param {Question} question @param {string[] | undefined} current @param {string} id
 * @returns {string[]}
 */
export function toggleMulti(question, current, id) {
  const list = current || [];
  const option = question.options?.find(o => o.id === id);
  if (list.includes(id)) return list.filter(x => x !== id);
  if (option?.exclusive) return [id];
  const exclusive = new Set((question.options || []).filter(o => o.exclusive).map(o => o.id));
  return [...list.filter(x => !exclusive.has(x)), id];
}

// Cevapları ekranda gösterilecek seviye ve hedef adlarına çevirir.
const LEVEL_BY_EXPERIENCE = { none: 'Başlangıç', some: 'Başlangıç', regular: 'Orta', fighter: 'İleri' };
const GOAL_LABEL = { technique: 'Teknik', conditioning: 'Kondisyon', fatloss: 'Yağ yakımı', power: 'Güç' };

/**
 * Hedef ve seviyeye göre önerilen program kimlikleri (data/workouts.js içindeki id'ler).
 * @param {Answers} answers @returns {string[]}
 */
export function recommendPrograms(answers) {
  const goal = String(answers.goal || 'technique');
  const beginner = ['none', 'some'].includes(String(answers.experience || 'none'));
  const equipment = Array.isArray(answers.equipment) ? answers.equipment : [];
  const hasBag = equipment.includes('bag');
  const hasWeights = equipment.includes('weights');
  /** @type {Record<string, string[]>} */
  const table = beginner ? {
    technique: ['boksa-baslangic', 'ayak-hareketleri', 'golge-boksu'],
    conditioning: ['boks-kondisyonu', 'aerobik-temel', 'golge-boksu'],
    fatloss: ['aerobik-temel', 'boks-kondisyonu', 'golge-boksu'],
    power: hasWeights ? ['boks-icin-kuvvet', 'zirh-ve-core', 'boksa-baslangic'] : ['zirh-ve-core', 'boksa-baslangic', 'boks-kondisyonu'],
  } : {
    technique: ['golge-boksu', 'ayak-hareketleri', 'kum-torbasi'],
    conditioning: ['boks-kondisyonu', 'taktiksel-kondisyon', 'golge-boksu'],
    fatloss: ['boks-kondisyonu', 'taktiksel-kondisyon', 'golge-boksu'],
    power: hasWeights ? ['patlayici-guc', 'boks-icin-kuvvet', 'zirh-ve-core'] : ['zirh-ve-core', 'boks-kondisyonu', 'golge-boksu'],
  };
  let list = [...(table[goal] || table.technique)];
  // Kum torbası ve taktiksel kondisyon torba ister; torbası olmayana önermeyiz.
  if (!hasBag) list = list.filter(id => id !== 'kum-torbasi' && id !== 'taktiksel-kondisyon');
  else if (!beginner && !list.includes('kum-torbasi')) list.splice(1, 0, 'kum-torbasi');
  // Hassas bölgeyi zorlayan programlar (ör. diz için sıçramalı güç) öneriden çıkar.
  list = list.filter(id => !riskyProgram(id, answers.limits));
  for (const fallback of ['golge-boksu', 'ayak-hareketleri', 'zirh-ve-core', 'aerobik-temel', 'boksa-baslangic']) {
    if (list.length < 3 && !list.includes(fallback) && !riskyProgram(fallback, answers.limits)) list.push(fallback);
  }
  return [...new Set(list)].slice(0, 3);
}

/**
 * Cevaplardan ekranda gösterilecek planı üretir.
 * @param {Answers} answers
 */
export function buildPlan(answers) {
  const weekDays = planWeekDays(answers.days);
  const days = weekDays.length;
  const minutes = String(answers.minutes || '30');
  const rounds = { 15: 3, 30: 5, 45: 8 }[minutes] || 5;
  const beginner = ['none', 'some'].includes(String(answers.experience || 'none'));
  const sedentary = answers.activity === 'sedentary';
  const older = Number(answers.age) >= 50;
  const roundSeconds = beginner || sedentary || older ? 120 : 180;
  const limits = (Array.isArray(answers.limits) ? answers.limits : []).filter(x => x !== 'none');
  return {
    days,
    weekDays,
    rounds,
    roundSeconds,
    restSeconds: beginner || older ? 60 : 45,
    name: typeof answers.name === 'string' ? answers.name.trim() : '',
    level: LEVEL_BY_EXPERIENCE[String(answers.experience || 'none')] || 'Başlangıç',
    goalLabel: GOAL_LABEL[String(answers.goal || 'technique')] || 'Teknik',
    programIds: recommendPrograms(answers),
    limits,
    caution: limits.length > 0,
  };
}

/** Haftanın günleri (0 = Pazartesi). */
export const WEEKDAYS = ['Pzt', 'Sal', 'Çar', 'Per', 'Cum', 'Cmt', 'Paz'];
export const WEEKDAY_NAMES = ['Pazartesi', 'Salı', 'Çarşamba', 'Perşembe', 'Cuma', 'Cumartesi', 'Pazar'];
/** Hazır seçimler: tek dokunuşla gün seti. */
export const WEEKDAY_PRESETS = [
  { id: 'three', label: '3 gün', days: [0, 2, 4] },
  { id: 'weekdays', label: 'Hafta içi', days: [0, 1, 2, 3, 4] },
  { id: 'every', label: 'Her gün', days: [0, 1, 2, 3, 4, 5, 6] },
];
// Eski kayıtlarda gün sayısı varsa kullanılan örnek hafta düzenleri.
const DEFAULT_PATTERN = { 1: [0], 2: [0, 3], 3: [0, 2, 4], 4: [0, 1, 3, 4], 5: [0, 1, 2, 4, 5], 6: [0, 1, 2, 3, 4, 5], 7: [0, 1, 2, 3, 4, 5, 6] };

/**
 * Seçilen günleri sıralı, tekrarsız bir listeye çevirir. Eski kayıtlardaki sayı (ör. 4) için örnek bir hafta üretir.
 * @param {unknown} value
 * @returns {number[]}
 */
export function planWeekDays(value) {
  if (Array.isArray(value)) return [...new Set(value.filter(d => Number.isInteger(d) && d >= 0 && d <= 6))].sort((a, b) => a - b);
  const count = typeof value === 'number' ? Math.min(7, Math.max(1, Math.round(value))) : 3;
  return DEFAULT_PATTERN[count];
}

/** @param {number[]} days @param {number} day */
export function toggleWeekDay(days, day) {
  return planWeekDays(days.includes(day) ? days.filter(d => d !== day) : [...days, day]);
}

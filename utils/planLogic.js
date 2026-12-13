// utils/planLogic.js
// Kişisel plan ve sakatlık uyarıları için saf fonksiyonlar. React'e bağlı değildir;
// testler doğrudan çağırır. Uyarılar engellemez, yalnızca bilgi verir.

/** @typedef {'shoulder' | 'wrist' | 'knee' | 'back'} LimitId */
/**
 * @typedef {Object} StoredPlan
 * @property {number[]} weekDays 0 = Pazartesi
 * @property {LimitId[]} limits
 * @property {string[]} programIds önerilen programlar, sırayla dönülür
 * @property {string} [level]
 * @property {string} [goalLabel]
 * @property {string} [updatedAt]
 */

export const LIMIT_IDS = /** @type {LimitId[]} */ (['shoulder', 'wrist', 'knee', 'back']);
/** Kısa etiket ("Dikkat: omuz") ve seçim etiketi. */
export const LIMIT_LABELS = { shoulder: 'omuz', wrist: 'bilek', knee: 'diz', back: 'bel' };
export const LIMIT_TITLES = { shoulder: 'Omuz', wrist: 'Bilek / el', knee: 'Diz', back: 'Bel / sırt' };
/** Bölgeyi zorlayan hareket için güvenli çalışma notu ve alternatif öneri. */
export const LIMIT_TIPS = {
  shoulder: 'Ağrısız aralıkta, hafif ağırlıkla çalış. Ağrı olursa Göğüs Destekli Row veya Pallof Press ile değiştir.',
  wrist: 'Bileğini düz tut, bandaj kullan. Şınavı dambıl tutarak yap; torba yerine gölge boksu seç.',
  knee: 'Derinliği ağrısız aralıkla sınırla, sıçramayı çıkar. Ağrı olursa Glute Bridge veya Leg Curl ile değiştir.',
  back: 'Belini nötr tut, ağırlığı düşür. Ağrı olursa Glute Bridge, Bird Dog veya Dead Bug ile değiştir.',
};

/** Hareket adına göre bölgeyi zorlayan hareketler (Türkçe karakterler sadeleştirilmiş adla). */
const EXERCISE_RULES = {
  shoulder: /omuz press|bench press|floor press|barfiks|pull-?up|lat pulldown|lateral raise|sinav|medisin topu|agir cuval/,
  wrist: /sinav|push-?up|agir cuval|medisin topu/,
  knee: /squat|box jump|sicrama|leg press|lunge|ip atlama|kosu/,
  back: /deadlift|romanian|\brdl\b|farmer|^squat$|good morning/,
};
/** Programın tamamı bölgeyi zorluyorsa (ör. torba çalışması bilek ve omuz ister). */
const PROGRAM_RULES = {
  shoulder: ['kum-torbasi', 'taktiksel-kondisyon', 'patlayici-guc'],
  wrist: ['kum-torbasi', 'taktiksel-kondisyon', 'patlayici-guc'],
  knee: ['patlayici-guc', 'boks-kondisyonu'],
  back: ['patlayici-guc', 'boks-icin-kuvvet'],
};

/** @param {string} text */
export function simplify(text) {
  return String(text ?? '').replace(/İ/g, 'i').replace(/I/g, 'ı').toLowerCase()
    .replace(/ı/g, 'i').replace(/ş/g, 's').replace(/ç/g, 'c').replace(/ğ/g, 'g').replace(/ö/g, 'o').replace(/ü/g, 'u')
    .replace(/[’`]/g, "'").replace(/\s+/g, ' ').trim();
}

/** @param {unknown} value @returns {LimitId[]} */
export function cleanLimits(value) {
  return Array.isArray(value) ? LIMIT_IDS.filter(id => value.includes(id)) : [];
}

/**
 * Hareketin kullanıcının hassas bölgelerinden hangilerini zorladığı.
 * @param {{ name?: string }} exercise @param {string | undefined} programId @param {unknown} limits
 * @returns {{ id: LimitId, label: string, tip: string }[]}
 */
export function exerciseCautions(exercise, programId, limits) {
  const name = simplify(exercise?.name);
  return cleanLimits(limits)
    .filter(id => EXERCISE_RULES[id].test(name) || (!!programId && PROGRAM_RULES[id].includes(programId)))
    .map(id => ({ id, label: LIMIT_LABELS[id], tip: LIMIT_TIPS[id] }));
}

/**
 * Programdaki dikkat gerektiren bölgeler ve kaç hareketi etkiledikleri.
 * @param {{ id?: string, exercises?: { name?: string }[] }} program @param {unknown} limits
 */
export function programCautions(program, limits) {
  /** @type {Map<LimitId, number>} */
  const counts = new Map();
  for (const exercise of program?.exercises || []) {
    for (const caution of exerciseCautions(exercise, program?.id, limits)) counts.set(caution.id, (counts.get(caution.id) || 0) + 1);
  }
  return [...counts.entries()].map(([id, count]) => ({ id, label: LIMIT_LABELS[id], count }));
}

/** Öneri listesinde bu bölge için uygun olmayan program mı? @param {string} programId @param {unknown} limits */
export function riskyProgram(programId, limits) {
  return cleanLimits(limits).some(id => PROGRAM_RULES[id].includes(programId));
}

/** Kayıttaki planı doğrular; bozuksa null. @param {any} value @returns {StoredPlan | null} */
export function normalizePlan(value) {
  if (!value || typeof value !== 'object') return null;
  const weekDays = Array.isArray(value.weekDays)
    ? [...new Set(value.weekDays.filter((/** @type {unknown} */ d) => Number.isInteger(d) && Number(d) >= 0 && Number(d) <= 6))].sort((a, b) => Number(a) - Number(b))
    : [];
  if (weekDays.length === 0) return null;
  const text = (/** @type {unknown} */ v) => typeof v === 'string' ? v.slice(0, 40) : undefined;
  return {
    weekDays: /** @type {number[]} */ (weekDays),
    limits: cleanLimits(value.limits),
    programIds: Array.isArray(value.programIds) ? value.programIds.filter((/** @type {unknown} */ id) => typeof id === 'string').slice(0, 5) : [],
    level: text(value.level),
    goalLabel: text(value.goalLabel),
    updatedAt: text(value.updatedAt),
  };
}

/** Yerel takvime göre haftanın günü (0 = Pazartesi). @param {Date} date */
export const weekdayIndex = date => (date.getDay() + 6) % 7;

/**
 * Bu haftanın plan durumu: hangi günler planlı, hangilerinde antrenman yapıldı, bugün ne öneriliyor.
 * @param {StoredPlan} plan
 * @param {{ date: string, deleted?: boolean, sets?: unknown[], plannedSets?: number }[]} workouts
 * @param {Date} [now]
 * @param {(workout: any) => number} [points] puan getirmeyen antrenman (0 set) sayılmaz
 */
export function planWeek(plan, workouts, now = new Date(), points = () => 1) {
  const today = weekdayIndex(now);
  const monday = new Date(now.getFullYear(), now.getMonth(), now.getDate() - today);
  const nextMonday = new Date(monday.getFullYear(), monday.getMonth(), monday.getDate() + 7);
  const doneDays = new Set();
  for (const workout of workouts || []) {
    if (workout.deleted || points(workout) <= 0) continue;
    const date = new Date(workout.date);
    if (date >= monday && date < nextMonday) doneDays.add(weekdayIndex(date));
  }
  const goal = plan.weekDays.length;
  const done = doneDays.size;
  const ids = plan.programIds;
  return {
    days: [0, 1, 2, 3, 4, 5, 6].map(index => ({ index, planned: plan.weekDays.includes(index), done: doneDays.has(index), today: index === today })),
    goal,
    done,
    goalMet: done >= goal,
    todayPlanned: plan.weekDays.includes(today),
    todayDone: doneDays.has(today),
    // Önerilen programlar sırayla döner: bu hafta yapılan antrenman sayısı kadar ilerler.
    nextProgramId: ids.length ? ids[(done - (doneDays.has(today) ? 1 : 0)) % ids.length] : undefined,
    nextPlannedDay: plan.weekDays.find(d => d > today),
  };
}

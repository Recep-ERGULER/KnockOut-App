// services/progress.js
// Puan, XP ve rütbe hesapları. Saf fonksiyonlardır: ana sayfa ve bitiş ekranı
// aynı kuralı kullanır, testler de doğrudan çağırır.
/** @typedef {import('./models').Workout} Workout */

/** Planlanan set bilgisi olmayan eski antrenmanlar bu puanla sayılır. */
export const LEGACY_POINTS = 200;
/** Haftalık hedef tutturulunca kazanılan ek puan. */
export const WEEKLY_BONUS = 100;
/** Plan yoksa haftalık hedef (farklı gün sayısı). */
export const DEFAULT_WEEKLY_GOAL = 3;
/** Tam puan için gereken antrenman süresi (sn). Daha kısa antrenmanın puanı süreyle orantılı azalır. */
export const FULL_POINTS_SECONDS = 600;
/** Haftalık hedefe sayılması için gereken en kısa antrenman süresi (sn). */
export const MIN_GOAL_SECONDS = 300;

/** Rütbeler ve başlangıç XP'leri (tam antrenman ≈ 200 XP: yaklaşık 10 / 40 / 100 / 250 antrenman). */
export const RANKS = [
  { title: 'Gölge Boksörü', min: 0, icon: 'karate', color: '#9A9AA3' },
  { title: 'Amatör Boksör', min: 2000, icon: 'boxing-glove', color: '#CD7F32' },
  { title: 'Profesyonel', min: 8000, icon: 'star-shooting', color: '#C0C0C0' },
  { title: 'Şampiyon', min: 20000, icon: 'crown', color: '#FFD700' },
  { title: 'Efsane', min: 50000, icon: 'trophy', color: '#FF4500' },
];

/** Programdaki toplam planlanan set. @param {{ exercises?: { sets?: number | string }[] } | undefined} program */
export function plannedSetCount(program) {
  return (program?.exercises || []).reduce((sum, ex) => sum + Math.max(1, Math.floor(Number(ex.sets)) || 1), 0);
}

/** Süre bilgisi olan antrenmanda 0–1 arası süre çarpanı; süre yoksa (eski kayıt) 1. @param {{ duration?: number }} workout */
export function timeFactor(workout) {
  if (workout?.duration == null) return 1;
  const duration = Number(workout.duration);
  return Number.isFinite(duration) && duration > 0 ? Math.min(1, duration / FULL_POINTS_SECONDS) : 0;
}

/**
 * Bir antrenmanın puanı: 50 taban + yapılan set oranına göre en fazla 150, antrenman
 * 10 dakikadan kısaysa süreyle orantılı azalır (setlere hızlıca basıp puan toplanmasın).
 * Hiç set yapılmadıysa 0. Planlanan set bilgisi olmayan eski kayıtlar 200 sayılır.
 * @param {Pick<Workout, 'sets' | 'deleted'> & { plannedSets?: number, duration?: number }} workout
 */
export function workoutPoints(workout) {
  if (!workout || workout.deleted) return 0;
  const planned = Number(workout.plannedSets);
  if (!(planned > 0)) return LEGACY_POINTS;
  const done = Array.isArray(workout.sets) ? workout.sets.length : 0;
  if (done === 0) return 0;
  return Math.round((50 + 150 * Math.min(1, done / planned)) * timeFactor(workout));
}

/**
 * Antrenman haftalık hedefe sayılır mı: puan getirmeli ve en az 5 dakika sürmeli
 * (süre bilgisi olmayan eski kayıtlar sayılır).
 * @param {Pick<Workout, 'sets' | 'deleted'> & { plannedSets?: number, duration?: number }} workout
 */
export function countsForGoal(workout) {
  if (workoutPoints(workout) <= 0) return false;
  return workout.duration == null || Number(workout.duration) >= MIN_GOAL_SECONDS;
}

/** Tarihin yerel saate göre haftasının pazartesi anahtarı ("2026-12-7"). @param {string} iso */
export function weekKey(iso) {
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return '';
  const monday = new Date(date.getFullYear(), date.getMonth(), date.getDate() - ((date.getDay() + 6) % 7));
  return `${monday.getFullYear()}-${monday.getMonth() + 1}-${monday.getDate()}`;
}
/** @param {string} iso */
const dayKey = iso => { const d = new Date(iso); return `${d.getFullYear()}-${d.getMonth() + 1}-${d.getDate()}`; };

/** @param {unknown} goal @returns {number} 1–7, geçersizse 0 */
const validGoal = goal => { const value = Math.floor(Number(goal)); return value >= 1 && value <= 7 ? value : 0; };

/**
 * Hedefin tutturulduğu hafta sayısı: haftada en az hedef kadar farklı günde, haftalık hedefe
 * sayılan antrenman. Her haftanın hedefi o haftanın son antrenmanına kaydedilen hedeftir
 * (weeklyGoal): plan sonradan değişse de geçmiş haftalar değişmez, her cihazda aynı çıkar.
 * Hedef kaydı olmayan eski antrenmanlarda `goal` kullanılır.
 * @param {Workout[]} workouts @param {number} [goal]
 */
export function goalWeeks(workouts, goal = DEFAULT_WEEKLY_GOAL) {
  const fallback = validGoal(goal) || DEFAULT_WEEKLY_GOAL;
  /** @type {Map<string, { days: Set<string>, goal: number, at: number }>} */
  const weeks = new Map();
  for (const workout of workouts || []) {
    if (!countsForGoal(workout)) continue;
    const week = weekKey(workout.date);
    if (!week) continue;
    const entry = weeks.get(week) || { days: new Set(), goal: 0, at: -Infinity };
    entry.days.add(dayKey(workout.date));
    const recorded = validGoal(/** @type {any} */ (workout).weeklyGoal);
    const at = Date.parse(workout.date);
    if (recorded && at >= entry.at) { entry.goal = recorded; entry.at = at; }
    weeks.set(week, entry);
  }
  let count = 0;
  for (const entry of weeks.values()) if (entry.days.size >= (entry.goal || fallback)) count++;
  return count;
}

/** XP'ye göre rütbe, sonraki eşik ve rütbe içindeki ilerleme yüzdesi. @param {number} xp */
export function rankFor(xp) {
  let index = 0;
  while (index + 1 < RANKS.length && xp >= RANKS[index + 1].min) index++;
  const rank = RANKS[index];
  const next = RANKS[index + 1];
  return { ...rank, next: next ? next.min : null,
    percent: next ? Math.min(100, Math.max(0, ((xp - rank.min) / (next.min - rank.min)) * 100)) : 100 };
}

/**
 * Toplam XP = antrenman puanları + haftalık hedef bonusları.
 * weeklyGoal yalnızca hedef kaydı olmayan eski antrenmanlar için kullanılır (varsayılan 3).
 * @param {Workout[]} workouts @param {{ weeklyGoal?: number }} [options]
 */
export function computeProgress(workouts, options = {}) {
  const active = (workouts || []).filter(w => !w.deleted);
  const points = active.reduce((sum, w) => sum + workoutPoints(w), 0);
  const weeks = goalWeeks(active, options.weeklyGoal ?? DEFAULT_WEEKLY_GOAL);
  const xp = points + weeks * WEEKLY_BONUS;
  return { xp, points, goalWeeks: weeks, workoutCount: active.length, rank: rankFor(xp) };
}

/** 12500 → "12.500" @param {number} value */
export const formatXp = value => String(Math.max(0, Math.round(value))).replace(/\B(?=(\d{3})+(?!\d))/g, '.');

/**
 * Rütbe ekranı için her rütbenin durumu: ulaşıldı mı, şu anki mi, kalan XP,
 * bir sonraki rütbeye giden yolun doluluğu (fill, 0–1), kartın kenarındaki şerit (strip:
 * geçilen rütbede dolu, şu ankinde ilerleme kadar, kilitlide boş) ve rütbeye toplam yaklaşma (overall).
 * @param {number} xp
 */
export function rankSteps(xp) {
  return RANKS.map((rank, index) => {
    const next = RANKS[index + 1];
    const reached = xp >= rank.min;
    const current = reached && (!next || xp < next.min);
    const fill = !next ? 0 : xp >= next.min ? 1 : reached ? (xp - rank.min) / (next.min - rank.min) : 0;
    const strip = !reached ? 0 : current && next ? fill : 1;
    const overall = rank.min > 0 ? Math.min(1, Math.max(0, xp) / rank.min) : 1;
    return { ...rank, index, reached, current, fill, strip, overall, remaining: Math.max(0, rank.min - xp),
      nextMin: next ? next.min : null, nextTitle: next ? next.title : null };
  });
}

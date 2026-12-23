// utils/leaderboard.js
// Liderlik tablosu kuralları (saf fonksiyonlar): hangi hareketler tabloya girer, vücut ağırlığına göre
// üst sınır ve tabloya gönderilecek herkese açık kayıt.
// Yalnızca bu hareketlerin rekorları kişisel profilden çıkıp tabloya gidebilir.
export const LEADERBOARD_EXERCISES = [
  'Squat',
  'Ağır Deadlift',
  'Bench Press / Floor Press',
  'Ağırlıklı Barfiks (Pull-up)',
  'Farmer’s Walk (Çift El)',
];
// Firestore'da kullanılan hareket anahtarları (aynı sırayla).
export const LEADERBOARD_KEYS = ['squat', 'deadlift', 'bench_press', 'weighted_pullup', 'farmers_walk'];
export const leaderboardKey = name => LEADERBOARD_KEYS[LEADERBOARD_EXERCISES.indexOf(name)];
// Programlarda aynı hareket farklı yazılabiliyor; bu adlar da aynı sıralamaya sayılır.
/** @type {Object<string, string[]>} */
export const LEADERBOARD_ALIASES = {
  // Eski sürümde sıralama adı tireyle yazılıyordu; o adla girilen rekorlar da sayılır.
  'Bench Press / Floor Press': ['Bench Press - Floor Press'],
};
/** Hareket adı (veya eski yazımı) bir sıralama hareketiyse onun asıl adı, değilse undefined. @param {string} name */
export function canonicalLeaderboardExercise(name) {
  return LEADERBOARD_EXERCISES.find(exercise => exercise === name || (LEADERBOARD_ALIASES[exercise] || []).includes(name));
}
/** Bir sıralama hareketi için profildeki en yüksek rekor (takma adlar dahil). @param {Object<string, number>} prs @param {string} exercise */
export function leaderboardRecord(prs, exercise) {
  let best = 0;
  for (const name of [exercise, ...(LEADERBOARD_ALIASES[exercise] || [])]) {
    const weight = prs?.[name];
    if (typeof weight === 'number' && Number.isFinite(weight) && weight > 0 && weight <= 600) best = Math.max(best, weight);
  }
  return best;
}

/**
 * Vücut ağırlığına göre üst sınır çarpanları. Bu sınırı aşan değer (ör. 70 kg biri için 400 kg squat)
 * büyük ihtimalle hatalı girilmiştir; profilde kalır ama tabloya gönderilmez.
 */
export const BODYWEIGHT_CAPS = { squat: 4, deadlift: 4.5, bench_press: 3, weighted_pullup: 1.5, farmers_walk: 2 };
/** Kilo girilmemişse bu ağırlık esas alınır. */
export const REFERENCE_BODYWEIGHT = 100;

/** @param {{ weight?: string | number } | undefined} profile */
export function bodyWeightOf(profile) {
  const kg = Number(profile?.weight);
  return Number.isFinite(kg) && kg >= 30 && kg <= 250 ? kg : REFERENCE_BODYWEIGHT;
}
/** @param {{ weight?: string | number } | undefined} profile @param {string} exercise */
export function leaderboardCap(profile, exercise) {
  return Math.round((BODYWEIGHT_CAPS[leaderboardKey(exercise)] || 0) * bodyWeightOf(profile));
}

/**
 * @param {{ workoutPrs?: Object<string, number>, weight?: string | number } | undefined} profile @param {string} exercise
 */
export function leaderboardValue(profile, exercise) {
  const value = leaderboardRecord(profile?.workoutPrs, exercise);
  return value > 0 && value <= leaderboardCap(profile, exercise) ? value : 0;
}

/**
 * Profilde gösterilen rekorun tablodaki durumu.
 * 'published': tabloda; 'manual': elle girildi, antrenman kaydı daha düşük veya yok; 'cap': kiloya göre çok yüksek.
 * @param {{ prs?: Object<string, number>, workoutPrs?: Object<string, number>, weight?: string | number } | undefined} profile @param {string} exercise
 * @returns {{ status: 'published' | 'manual' | 'cap' | 'none', value: number }}
 */
export function leaderboardStatus(profile, exercise) {
  const shown = leaderboardRecord(profile?.prs, exercise);
  const logged = leaderboardRecord(profile?.workoutPrs, exercise);
  const value = leaderboardValue(profile, exercise);
  if (logged > leaderboardCap(profile, exercise)) return { status: 'cap', value: 0 };
  if (shown > value) return { status: 'manual', value };
  return { status: value > 0 ? 'published' : 'none', value };
}

// Herkese açık tablo kaydı: yalnızca isim ve izin verilen rekorlar. Paylaşım kapalıysa null.
export function publicLeaderboardEntry(profile) {
  if (profile.isPublic !== true) return null;

  const prs = {};
  for (const exercise of LEADERBOARD_EXERCISES) {
    const weight = leaderboardValue(profile, exercise);
    if (weight > 0) prs[leaderboardKey(exercise)] = weight;
  }

  return {
    displayName: typeof profile.displayName === 'string'
      ? profile.displayName.trim().slice(0, 100) || 'İsimsiz Savaşçı'
      : 'İsimsiz Savaşçı',
    prs,
  };
}

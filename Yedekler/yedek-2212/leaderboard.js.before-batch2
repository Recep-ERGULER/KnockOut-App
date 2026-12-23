// Only these records may leave the private user profile.
export const LEADERBOARD_EXERCISES = [
  'Squat',
  'Ağır Deadlift',
  'Bench Press - Floor Press',
  'Ağırlıklı Barfiks (Pull-up)',
  'Farmer’s Walk (Çift El)',
];
export const LEADERBOARD_KEYS = ['squat', 'deadlift', 'bench_press', 'weighted_pullup', 'farmers_walk'];
export const leaderboardKey = name => LEADERBOARD_KEYS[LEADERBOARD_EXERCISES.indexOf(name)];
// Programlarda aynı hareket farklı yazılabiliyor; bu adlar da aynı sıralamaya sayılır.
/** @type {Object<string, string[]>} */
export const LEADERBOARD_ALIASES = {
  'Bench Press - Floor Press': ['Bench Press / Floor Press'],
};
/** Bir sıralama hareketi için profildeki en yüksek rekor (takma adlar dahil). @param {Object<string, number>} prs @param {string} exercise */
export function leaderboardRecord(prs, exercise) {
  let best = 0;
  for (const name of [exercise, ...(LEADERBOARD_ALIASES[exercise] || [])]) {
    const weight = prs?.[name];
    if (typeof weight === 'number' && Number.isFinite(weight) && weight > 0 && weight <= 600) best = Math.max(best, weight);
  }
  return best;
}

export function publicLeaderboardEntry(profile) {
  if (profile.isPublic !== true) return null;

  const prs = {};
  for (const exercise of LEADERBOARD_EXERCISES) {
    const weight = leaderboardRecord(profile.prs, exercise);
    if (weight > 0) prs[leaderboardKey(exercise)] = weight;
  }

  return {
    displayName: typeof profile.displayName === 'string'
      ? profile.displayName.trim().slice(0, 100) || 'İsimsiz Savaşçı'
      : 'İsimsiz Savaşçı',
    prs,
  };
}

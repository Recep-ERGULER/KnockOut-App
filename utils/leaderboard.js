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

export function publicLeaderboardEntry(profile) {
  if (profile.isPublic !== true) return null;

  const prs = {};
  for (const exercise of LEADERBOARD_EXERCISES) {
    const weight = profile.prs?.[exercise];
    if (typeof weight === 'number' && Number.isFinite(weight) && weight > 0 && weight <= 600) {
      prs[leaderboardKey(exercise)] = weight;
    }
  }

  return {
    displayName: typeof profile.displayName === 'string'
      ? profile.displayName.trim().slice(0, 100) || 'İsimsiz Savaşçı'
      : 'İsimsiz Savaşçı',
    prs,
  };
}

export function workoutProfileChanges(profile, weights, totalWeight) {
  const prs = { ...profile.prs };
  for (const [exercise, input] of Object.entries(weights)) {
    const weight = Number(input);
    const name = exercise.replace(/[~*/\[\]]/g, '-');
    if (Number.isFinite(weight) && weight > 0 && weight <= 600 && weight > (prs[name] || 0)) {
      prs[name] = weight;
    }
  }
  return {
    prs,
    stats: {
      ...profile.stats,
      totalWorkouts: (profile.stats?.totalWorkouts || 0) + 1,
      totalWeight: (profile.stats?.totalWeight || 0) + totalWeight,
    },
  };
}

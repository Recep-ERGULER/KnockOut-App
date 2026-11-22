import type { Draft, Exercise, Profile, SetRecord, Workout } from './models';

export function seconds(value: string): number {
  const match = String(value).trim().match(/^(\d+)\s*(sn|saniye|dk|dakika)?$/i);
  return match ? Number(match[1]) * (/dk|dakika/i.test(match[2] || '') ? 60 : 1) : 0;
}
export function roundSeconds(exercise: Exercise): number {
  const value = exercise.workSeconds || seconds(exercise.reps);
  return /sn|saniye|dk|dakika/i.test(exercise.reps) || exercise.trackingType === 'round' ? value : 0;
}
export function elapsed(draft: Draft, now: number): number {
  return draft.elapsed + Math.max(0, ((draft.pausedAt ?? now) - draft.startedAt) / 1000);
}
export function remaining(draft: Draft, now: number): number {
  return Math.max(0, draft.phaseSeconds - Math.floor(((draft.pausedAt ?? now) - draft.phaseStartedAt) / 1000));
}
export function pause(draft: Draft, now: number): Draft {
  return draft.pausedAt === null ? { ...draft, pausedAt: now } : draft;
}
export function resume(draft: Draft, now: number): Draft {
  if (draft.pausedAt === null) return draft;
  const gap = now - draft.pausedAt;
  return { ...draft, pausedAt: null, startedAt: draft.startedAt + gap, phaseStartedAt: draft.phaseStartedAt + gap };
}
export function advance(draft: Draft, now: number, record?: SetRecord): Draft {
  const next = { ...draft, phaseStartedAt: now, pausedAt: null, sets: record ? [...draft.sets, record] : draft.sets };
  const ex = draft.program.exercises[draft.index];
  if (draft.phase === 'prepare') return { ...next, phase: 'exercise', phaseSeconds: roundSeconds(ex) };
  if (draft.phase === 'exercise') {
    const last = draft.index === draft.program.exercises.length - 1 && draft.set >= ex.sets;
    if (last) return { ...next, phase: 'finished', elapsed: elapsed(draft, now), startedAt: now, pausedAt: now };
    return { ...next, phase: 'rest', phaseSeconds: seconds(ex.rest) };
  }
  if (draft.phase === 'rest') {
    const index = draft.set < ex.sets ? draft.index : draft.index + 1;
    return { ...next, index, set: index === draft.index ? draft.set + 1 : 1,
      phase: 'exercise', phaseSeconds: roundSeconds(draft.program.exercises[index]) };
  }
  return draft;
}
export function workoutFromDraft(draft: Draft, now: number): Workout {
  const weights: Record<string, number> = {};
  for (const set of draft.sets) if (set.weight > 0) weights[set.name] = Math.max(weights[set.name] || 0, set.weight);
  return { id: draft.id, date: new Date(now).toISOString(), categoryId: draft.program.id,
    categoryTitle: draft.program.title, duration: Math.floor(elapsed(draft, now)), weights, sets: draft.sets };
}
export function deriveProfile(profile: Profile, workouts: Workout[]): Profile {
  const prs = { ...profile.manualPrs };
  let totalWorkouts = 0, totalWeight = 0;
  for (const workout of workouts) {
    if (workout.deleted) continue;
    totalWorkouts++;
    for (const [name, value] of Object.entries(workout.weights || {})) {
      const kg = Number(value);
      if (Number.isFinite(kg) && kg > 0 && kg <= 600) prs[name] = Math.max(prs[name] || 0, kg);
    }
    for (const set of workout.sets || []) totalWeight += set.weight * set.reps;
  }
  return { ...profile, prs, stats: { totalWorkouts, totalWeight } };
}
export function validProgram(program: { title?: string; exercises?: Exercise[] }): boolean {
  return !!program.title?.trim() && program.title.length <= 100 && !!program.exercises?.length && program.exercises.length <= 50 && program.exercises.every(ex =>
    !!ex.name.trim() && Number.isInteger(ex.sets) && ex.sets >= 1 && ex.sets <= 30 &&
    (roundSeconds(ex) > 0 ? roundSeconds(ex) <= 3600 :
      /^\d+(?:\s*[–-]\s*\d+)?$/.test(ex.reps.trim()) &&
      ex.reps.split(/[–-]/).every(value => Number(value) >= 1 && Number(value) <= 200) &&
      (ex.reps.split(/[–-]/).length === 1 || Number(ex.reps.split(/[–-]/)[0]) <= Number(ex.reps.split(/[–-]/)[1]))) &&
    seconds(ex.rest) >= 0 && /^\d+\s*(sn|dk|saniye|dakika)?$/i.test(ex.rest.trim()) && seconds(ex.rest) <= 1800);
}

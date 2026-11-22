import AsyncStorage from '@react-native-async-storage/async-storage';
import { readAccount, writeAccount } from './persistence';
import { deriveProfile } from './workoutLogic';
import type { Account, Draft, Pending, Profile, Program, Workout } from './models';

let queue: Promise<unknown> = Promise.resolve();
const listeners = new Set<() => void>();
export function subscribeLocal(listener: () => void) { listeners.add(listener); return () => { listeners.delete(listener); }; }
export const makeId = () => `${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 12)}`;
const empty = (): Account => ({ schema: 1, profile: {}, workouts: [], programs: [], draft: null,
  pending: [], cloudReady: false, migrationDone: false, legacyHistoryAvailable: false });

async function read(uid: string): Promise<Account> {
  if (!uid) throw new Error('Oturum bulunamadı.');
  const raw = await readAccount(uid);
  return raw ? JSON.parse(raw) : empty();
}
export async function getAccount(uid: string): Promise<Account> { await queue; return read(uid); }
export function updateAccount(uid: string, mutate: (state: Account) => void): Promise<Account> {
  const operation = queue.then(async () => {
    const state = await read(uid);
    mutate(state);
    await writeAccount(uid, JSON.stringify(state));
    listeners.forEach(listener => listener());
    return state;
  });
  queue = operation.catch(() => {});
  return operation;
}
export function markPending(state: Account, kind: Pending['kind'], id: string) {
  state.pending = state.pending.filter(op => op.kind !== kind || op.id !== id);
  state.pending.push({ kind, id, version: makeId() });
}
export async function initializeLocal(uid: string, email?: string | null) {
  if ((await getAccount(uid)).migrationDone) return getAccount(uid);
  const programs = await AsyncStorage.getItem(`@custom_workouts_${uid}`);
  const legacy = await AsyncStorage.getItem('@workout_history');
  const parsed: Program[] = programs ? JSON.parse(programs) : [];
  return updateAccount(uid, state => {
    if (state.migrationDone) return;
    if (email && !state.profile.email) { state.profile.email = email; markPending(state, 'profile', 'profile'); }
    state.programs = Array.isArray(parsed) ? parsed : [];
    state.programs.forEach(program => markPending(state, 'programs', program.id));
    state.legacyHistoryAvailable = !!legacy;
    state.migrationDone = true;
  });
}
export async function importLegacyHistory(uid: string) {
  // The old key had no owner. Never silently assign it to the next account.
  const owner = await AsyncStorage.getItem('@legacy_history_owner');
  if (owner && owner !== uid) throw new Error('Eski geçmiş başka bir hesaba aktarılmış.');
  const raw = await AsyncStorage.getItem('@workout_history');
  const history: Workout[] = raw ? JSON.parse(raw) : [];
  if (!Array.isArray(history)) throw new Error('Eski geçmiş okunamadı. Orijinal veri korunuyor.');
  await AsyncStorage.setItem('@legacy_history_owner', uid);
  return updateAccount(uid, state => {
    for (const item of history) {
      const id = `legacy-${item.id}`;
      if (!state.workouts.some(w => w.id === id)) {
        state.workouts.push({ ...item, id, legacy: true }); markPending(state, 'workouts', id);
      }
    }
    state.legacyHistoryAvailable = false;
    state.profile = deriveProfile(state.profile, state.workouts);
    markPending(state, 'profile', 'profile');
  });
}
export function saveDraft(uid: string, draft: Draft | null) { return updateAccount(uid, state => { state.draft = draft; }); }
export function saveWorkout(uid: string, workout: Workout) {
  return updateAccount(uid, state => {
    if (!state.workouts.some(w => w.id === workout.id)) {
      state.workouts.push(workout); markPending(state, 'workouts', workout.id);
      state.profile = deriveProfile(state.profile, state.workouts); markPending(state, 'profile', 'profile');
    }
    state.draft = null;
  });
}
export function deleteWorkouts(uid: string, ids: string[]) {
  return updateAccount(uid, state => {
    state.workouts = state.workouts.map(w => {
      if (!ids.includes(w.id)) return w;
      markPending(state, 'workouts', w.id); return { ...w, deleted: true };
    });
    state.profile = deriveProfile(state.profile, state.workouts); markPending(state, 'profile', 'profile');
  });
}
export function saveProfile(uid: string, patch: Profile) {
  return updateAccount(uid, state => {
    const manualPrs = { ...state.profile.manualPrs, ...patch.prs };
    state.profile = deriveProfile({ ...state.profile, ...patch, manualPrs }, state.workouts);
    markPending(state, 'profile', 'profile');
  });
}
export function saveProgram(uid: string, program: Program) {
  return updateAccount(uid, state => {
    state.programs = [...state.programs.filter(p => p.id !== program.id), program]; markPending(state, 'programs', program.id);
  });
}

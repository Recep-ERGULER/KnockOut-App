import AsyncStorage from '@react-native-async-storage/async-storage';
import { readAccount, readDraft, writeAccount, writeDraft } from './persistence';
import { deriveProfile } from './workoutLogic';

/** @typedef {import('./models').Account} Account */
/** @typedef {import('./models').Draft} Draft */
/** @typedef {import('./models').Pending} Pending */
/** @typedef {import('./models').Profile} Profile */
/** @typedef {import('./models').Program} Program */
/** @typedef {import('./models').Workout} Workout */

/** @type {Promise<unknown>} */
let queue = Promise.resolve();
/** @type {Set<() => void>} */
const listeners = new Set();
/** @param {() => void} listener */
export function subscribeLocal(listener) { listeners.add(listener); return () => { listeners.delete(listener); }; }
export const makeId = () => `${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 12)}`;
/** @returns {Account} */
const empty = () => ({ schema: 1, profile: {}, workouts: [], programs: [], draft: null,
  pending: [], cloudReady: false, migrationDone: false, legacyHistoryAvailable: false });

/** Bozuk veya eksik alanlı kayıtları güvenli varsayılanlarla tamamlar. @param {unknown} value @returns {Account} */
function normalize(value) {
  const base = empty();
  if (!value || typeof value !== 'object') return base;
  const state = /** @type {Account} */ ({ ...base, ...value });
  if (!state.profile || typeof state.profile !== 'object') state.profile = {};
  for (const key of ['workouts', 'programs', 'pending']) if (!Array.isArray(state[key])) state[key] = [];
  return state;
}
/** @type {Map<string, string | null>} */
const lastDraftKey = new Map();
/**
 * undefined: no draft row yet (older versions kept it inside the account payload);
 * null: explicitly no draft.
 * @param {string} uid @returns {Promise<Draft | null | undefined>}
 */
async function loadDraft(uid) {
  const raw = await readDraft(uid);
  return raw === null ? undefined : JSON.parse(raw);
}
/** @param {string} uid @param {Draft | null} draft */
async function storeDraft(uid, draft) {
  await writeDraft(uid, JSON.stringify(draft ?? null));
  lastDraftKey.set(uid, draft?.id ?? null);
}
/** @param {string} uid @returns {Promise<Account>} */
async function read(uid) {
  if (!uid) throw new Error('Oturum bulunamadı.');
  const [raw, draft] = await Promise.all([readAccount(uid), loadDraft(uid)]);
  const state = raw ? normalize(JSON.parse(raw)) : empty();
  // Older versions kept the draft inside the account payload; use it until a newer draft exists.
  state.draft = draft === undefined ? state.draft ?? null : draft;
  return state;
}
/** @param {string} uid @returns {Promise<Account>} */
export async function getAccount(uid) { await queue; return read(uid); }
/** @param {string} uid @param {(state: Account) => void} mutate @returns {Promise<Account>} */
export function updateAccount(uid, mutate) {
  const operation = queue.then(async () => {
    const state = await read(uid);
    const before = state.draft;
    mutate(state);
    // Account first: if the app dies before the draft write, the saved workout keeps its
    // stable id, so finishing the leftover draft again cannot create a duplicate.
    await writeAccount(uid, JSON.stringify({ ...state, draft: null }));
    if (state.draft !== before) await storeDraft(uid, state.draft);
    listeners.forEach(listener => listener());
    return state;
  });
  queue = operation.catch(() => {});
  return operation;
}
/** @param {Account} state @param {Pending['kind']} kind @param {string} id */
export function markPending(state, kind, id) {
  state.pending = state.pending.filter(op => op.kind !== kind || op.id !== id);
  state.pending.push({ kind, id, version: makeId() });
}
/** @param {string} uid @param {string | null} [email] */
export async function initializeLocal(uid, email) {
  const current = await getAccount(uid);
  if (current.migrationDone) {
    // Misafir hesap e-postaya bağlandığında aynı UID kalır; e-posta profile sonradan eklenir.
    if (email && !current.profile.email) return updateAccount(uid, state => {
      if (!state.profile.email) { state.profile.email = email; markPending(state, 'profile', 'profile'); }
    });
    return current;
  }
  const programs = await AsyncStorage.getItem(`@custom_workouts_${uid}`);
  const legacy = await AsyncStorage.getItem('@workout_history');
  /** @type {Program[]} */
  const parsed = programs ? JSON.parse(programs) : [];
  return updateAccount(uid, state => {
    if (state.migrationDone) return;
    if (email && !state.profile.email) { state.profile.email = email; markPending(state, 'profile', 'profile'); }
    state.programs = Array.isArray(parsed) ? parsed : [];
    state.programs.forEach(program => markPending(state, 'programs', program.id));
    state.legacyHistoryAvailable = !!legacy;
    state.migrationDone = true;
  });
}
/** @param {string} uid */
export async function importLegacyHistory(uid) {
  // The old key had no owner. Never silently assign it to the next account.
  const owner = await AsyncStorage.getItem('@legacy_history_owner');
  if (owner && owner !== uid) throw new Error('Eski geçmiş başka bir hesaba aktarılmış.');
  const raw = await AsyncStorage.getItem('@workout_history');
  /** @type {Workout[]} */
  const history = raw ? JSON.parse(raw) : [];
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
/**
 * Saves the in-progress workout without touching the account payload. Screens are told
 * about it only when a draft starts, ends or switches workouts, not on every checkpoint.
 * @param {string} uid @param {Draft | null} draft
 */
export function saveDraft(uid, draft) {
  const operation = queue.then(async () => {
    if (!uid) throw new Error('Oturum bulunamadı.');
    const previous = lastDraftKey.has(uid) ? lastDraftKey.get(uid) : (await read(uid)).draft?.id ?? null;
    await storeDraft(uid, draft);
    if ((draft?.id ?? null) !== previous) listeners.forEach(listener => listener());
  });
  queue = operation.catch(() => {});
  return operation;
}
/** @param {string} uid @param {Workout} workout */
export function saveWorkout(uid, workout) {
  return updateAccount(uid, state => {
    if (!state.workouts.some(w => w.id === workout.id)) {
      state.workouts.push(workout); markPending(state, 'workouts', workout.id);
      state.profile = deriveProfile(state.profile, state.workouts); markPending(state, 'profile', 'profile');
    }
    state.draft = null;
  });
}
/** @param {string} uid @param {string[]} ids */
export function deleteWorkouts(uid, ids) {
  return updateAccount(uid, state => {
    state.workouts = state.workouts.map(w => {
      if (!ids.includes(w.id)) return w;
      markPending(state, 'workouts', w.id); return { ...w, deleted: true };
    });
    state.profile = deriveProfile(state.profile, state.workouts); markPending(state, 'profile', 'profile');
  });
}
/**
 * Profil alanlarını kaydeder. `patch.prs` içindeki her değer elle girilen rekordur:
 * o hareket için önceki antrenmanların yerine geçer, 0 ise rekoru kaldırır.
 * @param {string} uid @param {Profile} patch
 */
export function saveProfile(uid, patch) {
  return updateAccount(uid, state => {
    const { prs: manual, ...rest } = patch;
    const manualPrs = { ...state.profile.manualPrs };
    const prResetAt = { ...state.profile.prResetAt };
    const now = new Date().toISOString();
    for (const [name, value] of Object.entries(manual || {})) {
      const kg = Number(value);
      if (!Number.isFinite(kg) || kg < 0 || kg > 600) throw new Error('Rekor 0–600 kg arasında olmalı.');
      manualPrs[name] = kg; prResetAt[name] = now;
    }
    state.profile = deriveProfile({ ...state.profile, ...rest, manualPrs, prResetAt }, state.workouts);
    markPending(state, 'profile', 'profile');
  });
}
/** @param {string} uid @param {Program} program */
export function saveProgram(uid, program) {
  return updateAccount(uid, state => {
    state.programs = [...state.programs.filter(p => p.id !== program.id), program]; markPending(state, 'programs', program.id);
  });
}

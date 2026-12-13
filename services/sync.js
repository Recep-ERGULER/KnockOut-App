import { collection, doc, getDoc, getDocs, query, runTransaction, serverTimestamp, setDoc, Timestamp, where } from 'firebase/firestore';
import { auth, db } from '../firebaseConfig';
import { publicLeaderboardEntry } from '../utils/leaderboard';
import { getAccount, markPending, updateAccount } from './localStore';
import { deriveProfile } from './workoutLogic';
/** @typedef {import('./models').Pending} Pending */
/** @typedef {import('./models').Profile} Profile */
/** @typedef {import('./models').Program} Program */
/** @typedef {import('./models').Workout} Workout */

/** @type {Map<string, Promise<void>>} */
const running = new Map();
/** Aynı hesap için eşzamanlı çağrıları tek işlemde birleştirir. @param {string} uid @returns {Promise<void>} */
export function syncAccount(uid) {
  const active = running.get(uid);
  if (active) return active;
  const operation = synchronize(uid).finally(() => running.delete(uid));
  running.set(uid, operation);
  return operation;
}
/** Tabloya yalnızca e-postası doğrulanmış (misafir olmayan) hesap yazabilir; kural da bunu ister. */
function canPublish() {
  const user = auth.currentUser;
  return !!user && !user.isAnonymous && user.emailVerified === true;
}
/** @param {string} uid */
function checkUser(uid) {
  if (auth.currentUser?.uid !== uid) throw new Error('Oturum değişti; aktarım durduruldu.');
}
/** @param {string} uid @param {Pending} op */
async function acknowledge(uid, op) {
  await updateAccount(uid, state => {
    state.pending = state.pending.filter(item => item.version !== op.version);
  });
}
/**
 * İki düz nesne aynı mı? Anahtar sırası önemsenmez (Firestore alanları sıralı döndürebilir;
 * sıra farkı yüzünden her eşitlemede gereksiz yazma yapılmasın).
 * @param {unknown} a @param {unknown} b
 */
export function sameFields(a, b) {
  /** @param {any} value */
  const stable = value => JSON.stringify(Object.keys(value || {}).sort().map(key => [key, value[key]]));
  return stable(a) === stable(b);
}
/** Firestore Timestamp, sayı ya da {seconds, nanoseconds} → milisaniye. @param {unknown} value */
export function millis(value) {
  const v = /** @type {any} */ (value);
  if (typeof v?.toMillis === 'function') return v.toMillis();
  if (typeof v === 'number') return v;
  if (typeof v?.seconds === 'number') return v.seconds * 1000 + Math.floor((v.nanoseconds || 0) / 1e6);
  return 0;
}
/**
 * Yalnızca son senkrondan sonra değişen kayıtları okur. İlk senkronda (imleç yokken) hepsini okur.
 * Her kayıt yazılırken sunucu saatiyle `updatedAt` alır; imleç görülen en büyük `updatedAt` değeridir.
 * @param {import('firebase/firestore').CollectionReference} ref @param {number} cursor
 */
function pull(ref, cursor) {
  return cursor > 0 ? getDocs(query(ref, where('updatedAt', '>', Timestamp.fromMillis(cursor)))) : getDocs(ref);
}
/** @param {string} uid */
async function synchronize(uid) {
  checkUser(uid);
  const root = doc(db, 'users', uid);
  const before = await getAccount(uid);
  const cursors = before.cloudReady ? before.syncCursor || {} : {};
  const [profileSnapshot, workoutsSnapshot, programsSnapshot] = await Promise.all([
    getDoc(root), pull(collection(root, 'workouts'), cursors.workouts || 0), pull(collection(root, 'programs'), cursors.programs || 0),
  ]);
  checkUser(uid);
  await updateAccount(uid, state => {
    /** @type {Profile} */
    const remoteProfile = profileSnapshot.data() || {};
    const profilePending = state.pending.some(op => op.kind === 'profile');
    if (!state.cloudReady) {
      // Preserve historical cloud PRs without inventing missing workout records.
      remoteProfile.manualPrs ??= remoteProfile.prs || {};
      remoteProfile.legacyStats ??= remoteProfile.stats || {};
    }
    state.profile = profilePending ? { ...remoteProfile, ...state.profile,
      manualPrs: { ...remoteProfile.manualPrs, ...state.profile.manualPrs },
      prResetAt: { ...remoteProfile.prResetAt, ...state.profile.prResetAt } } : remoteProfile;
    const nextCursor = { ...(state.cloudReady ? state.syncCursor : {}) };
    for (const [kind, snapshots] of [['workouts', workoutsSnapshot], ['programs', programsSnapshot]]) {
      // Tam okuma bitti: eski (updatedAt'siz) kayıtlar artık cihazda; bundan sonra yalnızca yeniler istenir.
      let newest = Math.max(nextCursor[kind] || 0, 1);
      for (const snapshot of snapshots.docs) {
        const { updatedAt, ...data } = snapshot.data() || {};
        newest = Math.max(newest, millis(updatedAt));
        if (state.pending.some(op => op.kind === kind && op.id === snapshot.id)) continue;
        if (kind === 'workouts') state.workouts = [...state.workouts.filter(w => w.id !== snapshot.id), /** @type {Workout} */ ({ ...data, id: snapshot.id })];
        else state.programs = [...state.programs.filter(p => p.id !== snapshot.id), /** @type {Program} */ ({ ...data, id: snapshot.id })];
      }
      nextCursor[kind] = newest;
    }
    state.syncCursor = nextCursor;
    state.profile = deriveProfile(state.profile, state.workouts);
    // workoutPrs de karşılaştırılır: tablo kuralı değişince (ör. eski kayıttaki elle girilmiş rekor)
    // liderlik kaydı bir sonraki eşitlemede yeniden yazılır.
    if (!state.cloudReady || !profileSnapshot.exists() ||
        !sameFields(state.profile.stats, remoteProfile.stats) ||
        !sameFields(state.profile.prs, remoteProfile.prs) ||
        !sameFields(state.profile.workoutPrs, remoteProfile.workoutPrs)) markPending(state, 'profile', 'profile');
    state.cloudReady = true;
  });

  const snapshot = await getAccount(uid);
  // Stable document IDs and deletion tombstones make retries idempotent.
  for (const op of snapshot.pending.filter(item => item.kind !== 'profile')) {
    checkUser(uid);
    const value = op.kind === 'workouts' ? snapshot.workouts.find(w => w.id === op.id) : snapshot.programs.find(p => p.id === op.id);
    if (value) await setDoc(doc(root, op.kind, op.id), { ...JSON.parse(JSON.stringify(value)), updatedAt: serverTimestamp() });
    await acknowledge(uid, op);
  }
  const state = await getAccount(uid);
  // A newer local workout may have arrived while the frozen upload list ran.
  // Leave its profile operation pending until that workout is uploaded too.
  if (state.pending.some(item => item.kind !== 'profile')) return;
  const op = state.pending.find(item => item.kind === 'profile');
  if (!op) return;
  checkUser(uid);
  // Diğer cihazların antrenmanları yukarıda (değişenler okunurken) cihaza geldi; bütün geçmişi
  // buluttan yeniden okumaya gerek yok.
  const profile = deriveProfile(state.profile, state.workouts);
  await runTransaction(db, async transaction => {
    checkUser(uid);
    const current = await transaction.get(root);
    // An update from an old in-flight sync must not re-enable sharing. Privacy
    // is changed only by confirmPrivacy(), never by background workout uploads.
    const isPublic = current.data()?.isPublic === true;
    const next = { ...current.data(), ...profile, isPublic };
    // Belgenin tamamı yazılır (merge yok): merge iç içe haritaları birleştirir, silinen bir rekor
    // (prs/workoutPrs) bulutta kalırdı. `next` mevcut belgeyi zaten içerdiği için başka alan kaybolmaz.
    transaction.set(root, JSON.parse(JSON.stringify(next)));
    const publicRef = doc(db, 'leaderboard', uid);
    const entry = canPublish() ? publicLeaderboardEntry(next) : null;
    if (entry) transaction.set(publicRef, entry);
    else transaction.delete(publicRef);
  });
  await acknowledge(uid, op);
}

/** Paylaşım tercihini sunucu onayıyla değiştirir. @param {string} uid @param {boolean} isPublic */
export async function confirmPrivacy(uid, isPublic) {
  checkUser(uid);
  // Ensure the newest locally saved profile/records are available before sharing.
  await syncAccount(uid);
  checkUser(uid);
  const root = doc(db, 'users', uid);
  const state = await getAccount(uid);
  const local = deriveProfile(state.profile, state.workouts);
  const profile = await runTransaction(db, async transaction => {
    checkUser(uid);
    const snapshot = await transaction.get(root);
    // Tablo değeri cihazdaki güncel antrenman rekorlarından ve kilodan hesaplanır.
    const next = { ...snapshot.data(), workoutPrs: local.workoutPrs, weight: local.weight ?? snapshot.data()?.weight, isPublic };
    transaction.set(root, { isPublic }, { merge: true });
    const entry = canPublish() ? publicLeaderboardEntry(next) : null;
    if (entry) transaction.set(doc(db, 'leaderboard', uid), entry);
    else transaction.delete(doc(db, 'leaderboard', uid));
    return next;
  });
  await updateAccount(uid, state => { state.profile.isPublic = isPublic; });
  return profile;
}

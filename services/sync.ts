import { collection, doc, getDoc, getDocs, runTransaction, setDoc } from 'firebase/firestore';
import { auth, db } from '../firebaseConfig';
import { publicLeaderboardEntry } from '../utils/leaderboard';
import { getAccount, markPending, updateAccount } from './localStore';
import { deriveProfile } from './workoutLogic';
import type { Pending, Profile, Program, Workout } from './models';

const running = new Map<string, Promise<void>>();
export function syncAccount(uid: string): Promise<void> {
  const active = running.get(uid);
  if (active) return active;
  const operation = synchronize(uid).finally(() => running.delete(uid));
  running.set(uid, operation);
  return operation;
}
function checkUser(uid: string) {
  if (auth.currentUser?.uid !== uid) throw new Error('Oturum değişti; aktarım durduruldu.');
}
async function acknowledge(uid: string, op: Pending) {
  await updateAccount(uid, state => {
    state.pending = state.pending.filter(item => item.version !== op.version);
  });
}
async function synchronize(uid: string) {
  checkUser(uid);
  const root = doc(db, 'users', uid);
  const [profileSnapshot, workoutsSnapshot, programsSnapshot] = await Promise.all([
    getDoc(root), getDocs(collection(root, 'workouts')), getDocs(collection(root, 'programs')),
  ]);
  checkUser(uid);
  await updateAccount(uid, state => {
    const remoteProfile = (profileSnapshot.data() || {}) as Profile;
    const profilePending = state.pending.some(op => op.kind === 'profile');
    if (!state.cloudReady) {
      // Preserve historical cloud PRs without inventing missing workout records.
      remoteProfile.manualPrs ??= remoteProfile.prs || {};
      remoteProfile.legacyStats ??= remoteProfile.stats || {};
    }
    state.profile = profilePending ? { ...remoteProfile, ...state.profile,
      manualPrs: { ...remoteProfile.manualPrs, ...state.profile.manualPrs } } : remoteProfile;
    for (const [kind, snapshots] of [['workouts', workoutsSnapshot], ['programs', programsSnapshot]] as const) {
      for (const snapshot of snapshots.docs) {
        if (state.pending.some(op => op.kind === kind && op.id === snapshot.id)) continue;
        if (kind === 'workouts') state.workouts = [...state.workouts.filter(w => w.id !== snapshot.id), { ...snapshot.data(), id: snapshot.id } as Workout];
        else state.programs = [...state.programs.filter(p => p.id !== snapshot.id), { ...snapshot.data(), id: snapshot.id } as Program];
      }
    }
    state.profile = deriveProfile(state.profile, state.workouts);
    if (!state.cloudReady || !profileSnapshot.exists() ||
        JSON.stringify(state.profile.stats) !== JSON.stringify(remoteProfile.stats) ||
        JSON.stringify(state.profile.prs) !== JSON.stringify(remoteProfile.prs)) markPending(state, 'profile', 'profile');
    state.cloudReady = true;
  });

  const snapshot = await getAccount(uid);
  // Stable document IDs and deletion tombstones make retries idempotent.
  for (const op of snapshot.pending.filter(item => item.kind !== 'profile')) {
    checkUser(uid);
    const value = op.kind === 'workouts' ? snapshot.workouts.find(w => w.id === op.id) : snapshot.programs.find(p => p.id === op.id);
    if (value) await setDoc(doc(root, op.kind, op.id), JSON.parse(JSON.stringify(value)));
    await acknowledge(uid, op);
  }
  const state = await getAccount(uid);
  // A newer local workout may have arrived while the frozen upload list ran.
  // Leave its profile operation pending until that workout is uploaded too.
  if (state.pending.some(item => item.kind !== 'profile')) return;
  const op = state.pending.find(item => item.kind === 'profile');
  if (!op) return;
  checkUser(uid);
  // Re-read the cloud ledger after uploads, so another device's sessions count too.
  const allWorkouts = await getDocs(collection(root, 'workouts'));
  const profile = deriveProfile(state.profile, allWorkouts.docs.map(s => ({ ...s.data(), id: s.id }) as Workout));
  await runTransaction(db, async transaction => {
    checkUser(uid);
    const current = await transaction.get(root);
    // An update from an old in-flight sync must not re-enable sharing. Privacy
    // is changed only by confirmPrivacy(), never by background workout uploads.
    const isPublic = current.data()?.isPublic === true;
    const next = { ...current.data(), ...profile, isPublic };
    transaction.set(root, JSON.parse(JSON.stringify(next)), { merge: true });
    const publicRef = doc(db, 'leaderboard', uid);
    const entry = publicLeaderboardEntry(next);
    if (entry) transaction.set(publicRef, entry);
    else transaction.delete(publicRef);
  });
  await acknowledge(uid, op);
}

export async function confirmPrivacy(uid: string, isPublic: boolean) {
  checkUser(uid);
  // Ensure the newest locally saved profile/records are available before sharing.
  await syncAccount(uid);
  checkUser(uid);
  const root = doc(db, 'users', uid);
  const profile = await runTransaction(db, async transaction => {
    checkUser(uid);
    const snapshot = await transaction.get(root);
    const next = { ...snapshot.data(), isPublic };
    transaction.set(root, { isPublic }, { merge: true });
    const entry = publicLeaderboardEntry(next);
    if (entry) transaction.set(doc(db, 'leaderboard', uid), entry);
    else transaction.delete(doc(db, 'leaderboard', uid));
    return next;
  });
  await updateAccount(uid, state => { state.profile.isPublic = isPublic; });
  return profile;
}

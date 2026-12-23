// scripts/offline.test.mjs
// Otomatik test (npm test): çevrimdışı kayıt, eşitleme, rekorlar ve liderlik tablosu kuralları.
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import vm from 'node:vm';
import test from 'node:test';
import ts from 'typescript';

const root = path.resolve(import.meta.dirname, '..');
// Nesneyi düz JSON kopyasına çevirir (karşılaştırma için).
const plain = value => JSON.parse(JSON.stringify(value));
// Firebase ve depolama yerine sahte (mock) sürümlerle test ortamı kurar.
function fixture() {
  const disk = new Map(), drafts = new Map(), legacy = new Map(), cloud = new Map(), modules = new Map();
  const auth = { currentUser: { uid: 'alice', emailVerified: true, isAnonymous: false } };
  const control = { failWrite: false, failDisk: false, afterWrite: null, clock: 1000, reads: [] };
  const snapshot = key => ({ id: key.split('/').at(-1), exists: () => cloud.has(key), data: () => cloud.has(key) ? plain(cloud.get(key)) : undefined });
  const firestore = {
    doc: (base, ...parts) => [typeof base === 'string' ? base : '', ...parts].filter(Boolean).join('/'),
    collection: (base, name) => `${base}/${name}`,
    getDoc: async key => snapshot(key),
    getDocs: async ref => {
      const key = typeof ref === 'string' ? ref : ref.ref;
      control.reads.push(key);
      const docs = [...cloud.keys()].filter(k => k.startsWith(`${key}/`) && k.split('/').length === key.split('/').length + 1).map(snapshot);
      return { docs: typeof ref === 'string' ? docs : docs.filter(d => (d.data().updatedAt || 0) > ref.after) };
    },
    query: (ref, condition) => ({ ref, after: condition.value }),
    where: (field, op, value) => ({ field, op, value }),
    Timestamp: { fromMillis: ms => ms },
    serverTimestamp: () => '__server_time__',
    setDoc: async (key, value) => {
      if (control.failWrite) throw Error('offline');
      const stored = plain(value);
      if (stored.updatedAt === '__server_time__') stored.updatedAt = ++control.clock;
      cloud.set(key, stored);
      if (control.afterWrite) { const callback = control.afterWrite; control.afterWrite = null; await callback(); }
    },
    runTransaction: async (_, callback) => {
      const writes = [];
      const result = await callback({ get: async key => snapshot(key),
        set: (key, value, options) => writes.push([key, options?.merge ? { ...cloud.get(key), ...plain(value) } : plain(value)]),
        delete: key => writes.push([key, null]) });
      if (control.failWrite) throw Error('offline');
      for (const [key, value] of writes) { if (value === null) cloud.delete(key); else cloud.set(key, value); }
      return result;
    },
  };
  const mocks = {
    '@react-native-async-storage/async-storage': { getItem: async key => legacy.get(key) ?? null, setItem: async (key, value) => legacy.set(key, value) },
    'firebase/firestore': firestore,
    [path.join(root, 'firebaseConfig')]: { auth, db: {} },
    [path.join(root, 'services/persistence')]: {
      readAccount: async uid => disk.get(uid) ?? null,
      readDraft: async uid => drafts.get(uid) ?? null,
      writeDraft: async (uid, data) => { if (control.failDisk) throw Error('disk full'); drafts.set(uid, data); },
      writeAccount: async (uid, data) => { if (control.failDisk) throw Error('disk full'); disk.set(uid, data); },
    },
  };
  function load(name, parent = root) {
    const key = name.startsWith('.') ? path.resolve(parent, name) : name;
    if (mocks[key]) return mocks[key];
    if (modules.has(key)) return modules.get(key).exports;
    const filename = ['.js'].map(ext => key + ext).find(file => fs.existsSync(file));
    if (!filename) throw Error(`Unknown module ${key}`);
    const code = ts.transpileModule(fs.readFileSync(filename, 'utf8'), { compilerOptions: { module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2022, esModuleInterop: true } }).outputText;
    const module = { exports: {} }; modules.set(key, module);
    vm.runInNewContext(code, { module, exports: module.exports, require: id => load(id, path.dirname(filename)), console, Date, Math, Promise, Set, Map }, { filename });
    return module.exports;
  }
  return { store: load('./services/localStore'), logic: load('./services/workoutLogic'), sync: load('./services/sync'), utils: load('./utils/leaderboard'), disk, drafts, legacy, cloud, auth, control };
}
// Test için örnek antrenman kaydı.
const workout = id => ({ id, date: '2026-10-31T12:00:00Z', categoryId: 'custom', categoryTitle: 'Test', duration: 60, weights: { Squat: 100 }, sets: [{ exerciseId: 'squat', name: 'Squat', set: 1, reps: 5, weight: 100, seconds: 0, type: 'strength' }] });

test('duplicate taps save one record; accounts remain isolated; deletion recalculates volume and PR', async () => {
  const f = fixture();
  await Promise.all([f.store.saveWorkout('alice', workout('one')), f.store.saveWorkout('alice', workout('one'))]);
  let state = await f.store.getAccount('alice');
  assert.equal(state.workouts.length, 1); assert.equal(state.profile.stats.totalWeight, 500);
  assert.equal((await f.store.getAccount('bob')).workouts.length, 0);
  await f.store.saveProfile('alice', { prs: { Squat: 80 } });
  await f.store.deleteWorkouts('alice', ['one']);
  state = await f.store.getAccount('alice');
  assert.equal(state.profile.prs.Squat, 80); assert.equal(state.profile.stats.totalWorkouts, 0);
  assert.equal(state.workouts[0].deleted, true);
});
test('failed durable write changes neither workout nor outbox and remains retryable', async () => {
  const f = fixture(); f.control.failDisk = true;
  await assert.rejects(f.store.saveWorkout('alice', workout('one')), /disk full/);
  f.control.failDisk = false;
  assert.equal((await f.store.getAccount('alice')).pending.length, 0);
  await f.store.saveWorkout('alice', workout('one'));
  assert.equal((await f.store.getAccount('alice')).workouts.length, 1);
});
test('offline upload preserves pending operations; retry is idempotent', async () => {
  const f = fixture(); await f.store.saveWorkout('alice', workout('one'));
  f.control.failWrite = true; await assert.rejects(f.sync.syncAccount('alice'), /offline/);
  assert.ok((await f.store.getAccount('alice')).pending.length);
  f.control.failWrite = false; await f.sync.syncAccount('alice'); await f.sync.syncAccount('alice');
  assert.equal((await f.store.getAccount('alice')).pending.length, 0);
  assert.equal(f.cloud.get('users/alice').stats.totalWorkouts, 1);
  assert.equal(f.cloud.get('users/alice').stats.totalWeight, 500);
});
test('new deletion during upload retains its newer outbox version', async () => {
  const f = fixture(); await f.store.saveWorkout('alice', workout('one'));
  f.control.afterWrite = () => f.store.deleteWorkouts('alice', ['one']);
  await f.sync.syncAccount('alice');
  assert.ok((await f.store.getAccount('alice')).pending.some(op => op.kind === 'workouts'));
  await f.sync.syncAccount('alice');
  assert.equal(f.cloud.get('users/alice/workouts/one').deleted, true);
  assert.equal(f.cloud.get('users/alice').stats.totalWorkouts, 0);
});
test('unverified accounts never publish to the leaderboard', async () => {
  const f = fixture(); f.auth.currentUser.emailVerified = false;
  await f.store.saveProfile('alice', { displayName: 'Ada', prs: { Squat: 90 } });
  await f.sync.confirmPrivacy('alice', true);
  assert.equal(f.cloud.has('leaderboard/alice'), false);
});
test('privacy publishes only allowlisted workout records and background sync cannot opt back in', async () => {
  const f = fixture();
  await f.store.saveWorkout('alice', workout('one'));
  // Elle girilen rekor (deadlift) profilde kalır, tabloya gitmez; antrenmandaki squat gider.
  await f.store.saveProfile('alice', { displayName: ' Ada ', email: 'secret@example.com', prs: { 'Ağır Deadlift': 250, secret: 123 } });
  await f.sync.confirmPrivacy('alice', true);
  assert.deepEqual(f.cloud.get('leaderboard/alice'), { displayName: 'Ada', prs: { squat: 100 } });
  assert.equal((await f.store.getAccount('alice')).profile.prs['Ağır Deadlift'], 250);
  await f.sync.confirmPrivacy('alice', false);
  await f.store.saveWorkout('alice', workout('two')); await f.sync.syncAccount('alice');
  assert.equal(f.cloud.has('leaderboard/alice'), false);
  assert.equal(f.cloud.get('users/alice').isPublic, false);
});
test('failed privacy transaction leaves local and remote privacy unchanged', async () => {
  const f = fixture(); await f.sync.confirmPrivacy('alice', true);
  f.control.failWrite = true; await assert.rejects(f.sync.confirmPrivacy('alice', false));
  assert.equal((await f.store.getAccount('alice')).profile.isPublic, true);
  assert.equal(f.cloud.get('users/alice').isPublic, true);
});
test('signed out or different user cannot synchronize another account', async () => {
  const f = fixture(); await assert.rejects(f.sync.syncAccount('bob'));
  f.auth.currentUser = null; await assert.rejects(f.sync.syncAccount('alice'));
});
test('legacy import is explicit, repeatable and keeps original backup', async () => {
  const f = fixture(); const original = JSON.stringify([workout('old')]);
  f.legacy.set('@workout_history', original);
  await f.store.initializeLocal('alice'); assert.equal((await f.store.getAccount('alice')).workouts.length, 0);
  await f.store.importLegacyHistory('alice'); await f.store.importLegacyHistory('alice');
  assert.equal((await f.store.getAccount('alice')).workouts.length, 1);
  assert.equal(f.legacy.get('@workout_history'), original);
  await assert.rejects(f.store.importLegacyHistory('bob'));
});
test('round engine respects work/rest and paused wall-clock time', () => {
  const { logic } = fixture(); const exercise = { id: 'box', name: 'Box', sets: 2, reps: '3 dk', rest: '30 sn', trackingType: 'round' };
  let draft = { id: 'one', program: { id: 'box', title: 'Box', exercises: [exercise] }, index: 0, set: 1, phase: 'prepare', phaseStartedAt: 0, phaseSeconds: 5, elapsed: 0, startedAt: 0, pausedAt: null, sets: [] };
  draft = logic.advance(draft, 5000); assert.equal(draft.phaseSeconds, 180);
  draft = logic.pause(draft, 15000); assert.equal(logic.remaining(draft, 999999), 170);
  draft = logic.resume(draft, 115000); assert.equal(logic.remaining(draft, 125000), 160);
  assert.equal(logic.elapsed(draft, 125000), 25);
  draft = logic.advance(draft, 285000); assert.equal(draft.phase, 'rest'); assert.equal(draft.phaseSeconds, 30);
  draft = logic.advance(draft, 315000); assert.equal(draft.set, 2);
  draft = logic.advance(draft, 495000); assert.equal(draft.phase, 'finished');
  assert.equal(logic.workoutFromDraft(draft, 999999).id, 'one');
});
test('program validation rejects zero, backwards range, excessive duration and accepts timed rounds', () => {
  const { logic } = fixture();
  const program = reps => ({ title: 'Box', exercises: [{ name: 'Box', sets: 2, reps, rest: '30 sn' }] });
  for (const reps of ['0', '12-8', '99999', '1000 dk']) assert.equal(logic.validProgram(program(reps)), false, reps);
  for (const reps of ['8-12', '3 dk', '10']) assert.equal(logic.validProgram(program(reps)), true, reps);
});

test('manual record replaces earlier workouts, later workouts can raise it, zero removes it', async () => {
  const f = fixture();
  await f.store.saveWorkout('alice', workout('one'));
  assert.equal((await f.store.getAccount('alice')).profile.prs.Squat, 100);
  await f.store.saveProfile('alice', { prs: { Squat: 90 } });
  assert.equal((await f.store.getAccount('alice')).profile.prs.Squat, 90);
  await f.store.saveProfile('alice', { prs: { Squat: 0 } });
  assert.equal((await f.store.getAccount('alice')).profile.prs.Squat, undefined);
  const later = { ...workout('two'), date: new Date(Date.now() + 60000).toISOString(), weights: { Squat: 110 } };
  await f.store.saveWorkout('alice', later);
  assert.equal((await f.store.getAccount('alice')).profile.prs.Squat, 110);
});
test('leaderboard counts the program spelling of bench press', () => {
  const { utils } = fixture();
  const entry = utils.publicLeaderboardEntry({ isPublic: true, displayName: 'Ada', workoutPrs: { 'Bench Press / Floor Press': 70, Squat: 100 } });
  assert.deepEqual(plain(entry.prs), { squat: 100, bench_press: 70 });
});
test('leaderboard ignores manual records and values above the body-weight cap', () => {
  const { utils, logic } = fixture();
  assert.deepEqual(plain(utils.publicLeaderboardEntry({ isPublic: true, displayName: 'Ada', prs: { Squat: 300 } }).prs), {});
  // 50 kg: squat en fazla 200, bench en fazla 150, ağırlıklı barfiks en fazla 75.
  const light = { isPublic: true, displayName: 'Ada', weight: '50', workoutPrs: { Squat: 250, 'Bench Press / Floor Press': 150, 'Ağırlıklı Barfiks (Pull-up)': 80 } };
  assert.deepEqual(plain(utils.publicLeaderboardEntry(light).prs), { bench_press: 150 });
  assert.equal(utils.leaderboardStatus(light, 'Squat').status, 'cap');
  // Kilo yoksa 100 kg esas alınır: 400 kg squat sınırda, 401 değil.
  assert.equal(utils.leaderboardValue({ workoutPrs: { Squat: 400 } }, 'Squat'), 400);
  assert.equal(utils.leaderboardValue({ workoutPrs: { Squat: 401 } }, 'Squat'), 0);
  assert.equal(utils.leaderboardStatus({ prs: { Squat: 120 }, workoutPrs: { Squat: 100 } }, 'Squat').status, 'manual');
  // Antrenman rekorları elle girilen değeri içermez.
  const profile = logic.deriveProfile({ manualPrs: { Squat: 300 } }, [workout('one')]);
  assert.equal(profile.prs.Squat, 300);
  assert.equal(profile.workoutPrs.Squat, 100);
});
test('day records typed on the finish screen stay personal; only logged sets reach the leaderboard', () => {
  const { logic, utils } = fixture();
  // Hiç set yokken "Günün Rekorları"na 180 kg yazılırsa kişisel rekor olur, tablo rekoru olmaz.
  const typedOnly = { ...workout('typed'), weights: { Squat: 180 }, sets: [] };
  // Sette 100 kg varken günün rekoruna 150 yazılırsa tablo yine setteki 100'ü kullanır.
  const raised = { ...workout('raised'), weights: { Squat: 150 } };
  // Raunt ve tekrarsız set tablo rekoru sayılmaz.
  const odd = { ...workout('odd'), weights: {}, sets: [
    { exerciseId: 'dl', name: 'Ağır Deadlift', set: 1, reps: 0, weight: 200, seconds: 0, type: 'strength' },
    { exerciseId: 'dl', name: 'Ağır Deadlift', set: 2, reps: 0, weight: 220, seconds: 60, type: 'round' },
  ] };
  const profile = logic.deriveProfile({}, [typedOnly, raised, odd]);
  assert.equal(profile.prs.Squat, 180);
  assert.equal(profile.workoutPrs.Squat, 100);
  assert.equal(profile.workoutPrs['Ağır Deadlift'], undefined);
  assert.deepEqual(plain(utils.publicLeaderboardEntry({ ...profile, isPublic: true, displayName: 'Ada' }).prs), { squat: 100 });
  // Setteki ağırlık kişisel rekoru da en az o kadar yapar.
  assert.equal(logic.deriveProfile({}, [{ ...workout('low'), weights: { Squat: 80 } }]).prs.Squat, 100);
});
test('every leaderboard exercise can be logged from a program', () => {
  const source = fs.readFileSync(path.join(root, 'data/workouts.js'), 'utf8');
  const { utils } = fixture();
  for (const name of utils.LEADERBOARD_EXERCISES) assert.ok(source.includes(`"name": "${name}"`), name);
  assert.deepEqual([...utils.LEADERBOARD_ALIASES['Bench Press / Floor Press']], ['Bench Press - Floor Press']);
});
test('custom programs accept every library rep format', () => {
  const { logic } = fixture();
  for (const reps of ['10', '8–12', '6–8 / taraf', '8–10 / bacak', '4 / taraf', '30 m']) assert.equal(logic.validRepsText(reps), true, reps);
  for (const reps of ['12–8', '0', 'abc', '201']) assert.equal(logic.validRepsText(reps), false, reps);
  assert.equal(logic.roundSeconds({ reps: '20 sn / taraf' }), 40);
  assert.equal(logic.targetReps('30 m'), 0);
});
test('runnable program check rejects malformed programs', () => {
  const { logic } = fixture();
  assert.equal(logic.runnableProgram({ id: 'x', title: 'X', exercises: [{ name: 'A', sets: 3, reps: '6–8 / taraf', rest: '60 sn' }] }), true);
  for (const bad of [null, { id: 'x', title: 'X', exercises: [] }, { id: 'x', title: 'X', exercises: [{ name: 'A', reps: '5', rest: '60 sn' }] }, { title: 'X', exercises: [{ name: 'A', sets: 1, reps: '5', rest: '1' }] }])
    assert.equal(logic.runnableProgram(bad), false);
  assert.equal(logic.seconds('0 sn'), 0);
});

test('draft checkpoints skip the account payload and notify only when the session changes', async () => {
  const f = fixture(); await f.store.saveWorkout('alice', workout('one'));
  const payload = f.disk.get('alice'); let notified = 0;
  const stop = f.store.subscribeLocal(() => { notified++; });
  const draft = { id: 'd1', program: { id: 'p', title: 'P', exercises: [] }, sets: [] };
  await f.store.saveDraft('alice', draft); await f.store.saveDraft('alice', { ...draft, index: 1 });
  assert.equal(f.disk.get('alice'), payload); assert.equal(notified, 1);
  assert.equal((await f.store.getAccount('alice')).draft.index, 1);
  await f.store.saveWorkout('alice', { ...workout('d1') });
  assert.equal((await f.store.getAccount('alice')).draft, null);
  assert.equal(JSON.parse(f.disk.get('alice')).draft, null);
  stop();
});
test('a draft stored by an older version inside the account is still resumable, then replaced', async () => {
  const f = fixture();
  f.disk.set('alice', JSON.stringify({ schema: 1, profile: {}, workouts: [], programs: [], pending: [], draft: { id: 'old' } }));
  assert.equal((await f.store.getAccount('alice')).draft.id, 'old');
  await f.store.saveDraft('alice', null);
  assert.equal((await f.store.getAccount('alice')).draft, null);
});

test('sync reads only changed records after the first full read', async () => {
  const f = fixture();
  await f.store.saveWorkout('alice', workout('one'));
  await f.sync.syncAccount('alice');
  assert.equal(typeof f.cloud.get('users/alice/workouts/one').updatedAt, 'number');
  const local = await f.store.getAccount('alice');
  assert.ok(local.syncCursor.workouts >= 1);
  assert.equal('updatedAt' in local.workouts[0], false);
  // Başka bir cihaz yeni antrenman ekler; sonraki senkron yalnızca onu getirir.
  f.cloud.set('users/alice/workouts/two', { ...workout('two'), updatedAt: ++f.control.clock + 100 });
  f.control.reads.length = 0;
  await f.sync.syncAccount('alice');
  const after = await f.store.getAccount('alice');
  assert.equal(after.workouts.map(w => w.id).sort().join(','), 'one,two');
  assert.equal(after.profile.stats.totalWorkouts, 2);
  assert.equal(f.cloud.get('users/alice').stats.totalWorkouts, 2);
});

test('kilo takibi: profil kilosu son kayıttır, silme ve iki cihaz birleşmesi veri kaybettirmez', async () => {
  const f = fixture();
  const { dayKey, shiftDay } = await import('../utils/bodyMetrics.js');
  const today = dayKey(), week = shiftDay(today, -7), yesterday = shiftDay(today, -1);
  const profile = async () => plain((await f.store.getAccount('alice')).profile);
  await f.store.saveProfile('alice', { weight: '80', height: '180' });
  assert.deepEqual((await profile()).weightLog, { [today]: 80 });
  // Kilo değişmeden profil kaydetmek yeni tartı sayılmaz.
  await f.store.saveWeight('alice', today, null);
  await f.store.saveProfile('alice', { weight: '80', displayName: 'Ada' });
  assert.deepEqual((await profile()).weightLog, { [today]: null });
  // Geçmiş tarihli kayıt, daha yeni kayıt varken güncel kiloyu değiştirmez.
  await f.store.saveWeight('alice', today, 78.4);
  await f.store.saveWeight('alice', week, 81);
  assert.equal((await profile()).weight, '78.4');
  await assert.rejects(f.store.saveWeight('alice', shiftDay(today, 1), 78));
  await assert.rejects(f.store.saveWeight('alice', today, 900));
  await f.sync.syncAccount('alice');
  // Diğer cihaz dünü ekler; bu cihazda çevrimdışı bugünün kaydı düzeltilir.
  const cloud = f.cloud.get('users/alice');
  f.cloud.set('users/alice', { ...cloud, weightLog: { ...cloud.weightLog, [yesterday]: 79 } });
  await f.store.saveWeight('alice', today, 78);
  await f.sync.syncAccount('alice');
  assert.deepEqual((await profile()).weightLog, { [week]: 81, [yesterday]: 79, [today]: 78 });
  assert.deepEqual(plain(f.cloud.get('users/alice').weightLog), { [week]: 81, [yesterday]: 79, [today]: 78 });
  // Son kayıt silinince güncel kilo bir öncekine döner; silme buluttan geri gelmez.
  await f.store.saveWeight('alice', today, null);
  await f.sync.syncAccount('alice');
  assert.equal((await profile()).weight, '79');
  assert.equal(f.cloud.get('users/alice').weight, '79');
  assert.equal((await profile()).weightLog[today], null);
});

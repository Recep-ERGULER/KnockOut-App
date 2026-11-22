import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import vm from 'node:vm';
import test from 'node:test';
import ts from 'typescript';
import crypto from 'node:crypto';
import { spawnSync } from 'node:child_process';

const root = path.resolve(import.meta.dirname, '..');
const plain = value => JSON.parse(JSON.stringify(value));
function fixture() {
  const disk = new Map(), drafts = new Map(), legacy = new Map(), cloud = new Map(), modules = new Map();
  const auth = { currentUser: { uid: 'alice' } };
  const control = { failWrite: false, failDisk: false, afterWrite: null };
  const snapshot = key => ({ id: key.split('/').at(-1), exists: () => cloud.has(key), data: () => cloud.has(key) ? plain(cloud.get(key)) : undefined });
  const firestore = {
    doc: (base, ...parts) => [typeof base === 'string' ? base : '', ...parts].filter(Boolean).join('/'),
    collection: (base, name) => `${base}/${name}`,
    getDoc: async key => snapshot(key),
    getDocs: async key => ({ docs: [...cloud.keys()].filter(k => k.startsWith(`${key}/`) && k.split('/').length === key.split('/').length + 1).map(snapshot) }),
    setDoc: async (key, value) => {
      if (control.failWrite) throw Error('offline');
      cloud.set(key, plain(value));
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
test('privacy publishes only allowlisted data and background sync cannot opt back in', async () => {
  const f = fixture(); await f.store.saveProfile('alice', { displayName: ' Ada ', email: 'secret@example.com', prs: { Squat: 90, secret: 123 } });
  await f.sync.confirmPrivacy('alice', true);
  assert.deepEqual(f.cloud.get('leaderboard/alice'), { displayName: 'Ada', prs: { squat: 90 } });
  await f.sync.confirmPrivacy('alice', false);
  await f.store.saveWorkout('alice', workout('one')); await f.sync.syncAccount('alice');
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

test('rollback preview is read-only; apply preserves a rescue copy and unrelated new files', () => {
  const directory = fs.mkdtempSync(path.join(root, '.expo/restore-test-'));
  const backup = path.join(directory, '.expo/checkpoints/before-offline-2026-10-31');
  fs.mkdirSync(path.join(backup, 'files'), { recursive: true });
  fs.mkdirSync(path.join(directory, 'scripts'));
  fs.copyFileSync(path.join(root, 'scripts/restore-checkpoint.cjs'), path.join(directory, 'scripts/restore-checkpoint.cjs'));
  fs.writeFileSync(path.join(backup, 'files/original.txt'), 'before');
  const sha256 = crypto.createHash('sha256').update('before').digest('hex');
  fs.writeFileSync(path.join(backup, 'manifest.json'), JSON.stringify({ files: [{ path: 'original.txt', sha256 }] }));
  fs.writeFileSync(path.join(directory, 'original.txt'), 'after');
  fs.writeFileSync(path.join(directory, 'added.txt'), 'new');
  const run = args => spawnSync(process.execPath, ['scripts/restore-checkpoint.cjs', ...args], { cwd: directory, encoding: 'utf8' });
  assert.equal(run(['--record']).status, 0);
  fs.writeFileSync(path.join(directory, 'unrelated.txt'), 'keep');
  assert.equal(run([]).status, 0);
  assert.equal(fs.readFileSync(path.join(directory, 'original.txt'), 'utf8'), 'after');
  fs.writeFileSync(path.join(directory, 'original.txt'), 'later edit');
  assert.equal(run(['--apply']).status, 1);
  assert.equal(fs.readFileSync(path.join(directory, 'original.txt'), 'utf8'), 'later edit');
  fs.writeFileSync(path.join(directory, 'original.txt'), 'after');
  const result = run(['--apply']); assert.equal(result.status, 0, result.stderr);
  assert.equal(fs.readFileSync(path.join(directory, 'original.txt'), 'utf8'), 'before');
  assert.equal(fs.existsSync(path.join(directory, 'added.txt')), false);
  assert.equal(fs.readFileSync(path.join(directory, 'unrelated.txt'), 'utf8'), 'keep');
  const rescue = fs.readdirSync(path.join(directory, '.expo/checkpoints')).find(name => name.startsWith('before-restore-'));
  assert.equal(fs.readFileSync(path.join(directory, '.expo/checkpoints', rescue, 'original.txt'), 'utf8'), 'after');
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
  const entry = utils.publicLeaderboardEntry({ isPublic: true, displayName: 'Ada', prs: { 'Bench Press / Floor Press': 70, Squat: 100 } });
  assert.deepEqual(plain(entry.prs), { squat: 100, bench_press: 70 });
});
test('bench press alias points at a real program exercise', () => {
  const source = fs.readFileSync(path.join(root, 'data/workouts.js'), 'utf8');
  const { utils } = fixture();
  assert.ok(source.includes('"name": "Squat"'));
  assert.ok(utils.LEADERBOARD_ALIASES['Bench Press - Floor Press'].every(name => source.includes(`"name": "${name}"`)));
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

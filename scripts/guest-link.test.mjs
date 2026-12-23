// scripts/guest-link.test.mjs
// Otomatik test (npm test): misafir hesabın e-postalı hesaba bağlanması.
// Aynı kullanıcı kimliğinin (uid) korunduğu ve verilerin kaybolmadığı kontrol edilir.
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
  const auth = { currentUser: { uid: 'alice' } };
  const control = { failWrite: false, failDisk: false, afterWrite: null };
  const snapshot = key => ({ id: key.split('/').at(-1), exists: () => cloud.has(key), data: () => cloud.has(key) ? plain(cloud.get(key)) : undefined });
  const firestore = {
    doc: (base, ...parts) => [typeof base === 'string' ? base : '', ...parts].filter(Boolean).join('/'),
    collection: (base, name) => `${base}/${name}`,
    getDoc: async key => snapshot(key),
    getDocs: async ref => {
      const key = typeof ref === 'string' ? ref : ref.ref;
      const docs = [...cloud.keys()].filter(k => k.startsWith(`${key}/`) && k.split('/').length === key.split('/').length + 1).map(snapshot);
      return { docs: typeof ref === 'string' ? docs : docs.filter(d => (d.data().updatedAt || 0) > ref.after) };
    },
    query: (ref, condition) => ({ ref, after: condition.value }),
    where: (field, op, value) => ({ field, op, value }),
    Timestamp: { fromMillis: ms => ms },
    serverTimestamp: () => Date.now(),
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
// Test için örnek antrenman kaydı.
const workout = id => ({ id, date: '2026-10-31T12:00:00Z', categoryId: 'custom', categoryTitle: 'Test', duration: 60, weights: { Squat: 100 }, sets: [{ exerciseId: 'squat', name: 'Squat', set: 1, reps: 5, weight: 100, seconds: 0, type: 'strength' }] });
test('misafir: profil bilgileri hesap bağlanınca korunur', async () => {
  const f = fixture();
  // giriş: initializeLocal + eşzamanlı sync, aynı anda tanıtım bilgileri yazılıyor
  await f.store.initializeLocal('alice', null);
  const s1 = f.sync.syncAccount('alice');
  const p = f.store.saveProfile('alice', { displayName: 'Recep', height: '180', weight: '80', age: '25' });
  await Promise.all([s1, p]);
  await f.sync.syncAccount('alice');
  let st = await f.store.getAccount('alice');
  // hesap bağlama: aynı uid, e-posta geldi
  await f.store.initializeLocal('alice', 'a@b.com');
  await f.sync.syncAccount('alice');
  st = await f.store.getAccount('alice');
  assert.equal(st.profile.displayName, 'Recep'); assert.equal(st.profile.age, '25');
  assert.equal(st.profile.height, '180'); assert.equal(st.profile.weight, '80');
  assert.equal(st.profile.email, 'a@b.com');
  assert.equal(f.cloud.get('users/alice').email, 'a@b.com');
  assert.equal(f.cloud.get('users/alice').displayName, 'Recep');
});

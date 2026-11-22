import assert from 'node:assert/strict';
import fs from 'node:fs';
import vm from 'node:vm';
import test from 'node:test';
import ts from 'typescript';

function screen(initialDraft = null) {
  const states = []; let cursor = 0; let tree;
  const saved = [];
  const drafts = [];
  let exits = 0;
  let failDraft = false;
  let hardwareBack;
  const React = {
    createElement: (type, props, ...children) => ({ type, props: props || {}, children: children.flat(Infinity) }),
    useState(initial) {
      const index = cursor++;
      if (!(index in states)) states[index] = typeof initial === 'function' ? initial() : initial;
      return [states[index], value => { states[index] = typeof value === 'function' ? value(states[index]) : value; }];
    },
    useRef(initial) { const [ref] = React.useState(() => ({ current: initial })); return ref; },
    useEffect() {},
    useCallback: callback => callback,
  };
  const program = { id: 'test', title: 'Test', exercises: [
    { id: 'one', name: 'Squat', sets: 2, reps: '5', rest: '60 sn' },
    { id: 'two', name: 'Press', sets: 1, reps: '8', rest: '60 sn' },
  ] };
  const native = Object.fromEntries(['ActivityIndicator','KeyboardAvoidingView','Modal','Pressable','ScrollView','Text','TextInput','View'].map(name => [name,name]));
  const mocks = {
    react: React,
    'react-native': { ...native, BackHandler: { addEventListener: (_, callback) => { hardwareBack = callback; return { remove() {} }; } }, Platform: { OS: 'android' }, StyleSheet: { create: value => value } },
    'expo-router': { useFocusEffect: callback => callback() },
    'react-native-safe-area-context': { SafeAreaView: 'SafeAreaView' },
    '@expo/vector-icons': { MaterialCommunityIcons: 'Icon' },
    '../components/AccountProvider': { useAccount: () => ({ retrySync: async () => {} }) },
    '../services/localStore': { makeId: () => 'stable-id', saveWorkout: async (uid, value) => saved.push(value), saveDraft: async (uid, value) => { if (failDraft) throw Error('disk'); drafts.push(value); } },
    '../services/workoutLogic': { remaining: () => 5, elapsed: () => 0 },
    '../utils/weightValidation': { isValidWeight: value => value === '' || Number(value) >= 0 && Number(value) <= 600 },
    '../firebaseConfig': { auth: { currentUser: { uid: 'alice' } } },
    '../data/workouts': { getCategoryById: id => ({ ...program, id }) },
    '../theme/theme': { radius: {}, shadows: {}, spacing: {}, typography: {} },
    '../theme/ThemeContext': { useTheme: () => ({ colors: {} }) },
  };
  const source = fs.readFileSync(new URL('../screens/ActiveWorkoutScreen.js', import.meta.url), 'utf8') + '\nexport { ActiveSession };';
  const code = ts.transpileModule(source, { fileName: 'screen.jsx', compilerOptions: { jsx: ts.JsxEmit.React, module: ts.ModuleKind.CommonJS } }).outputText;
  const module = { exports: {} };
  vm.runInNewContext(code, { module, exports: module.exports, React, require: name => {
    if (!(name in mocks)) throw Error(name); return mocks[name];
  }, Date, setInterval, clearInterval, setTimeout, clearTimeout });
  const render = () => { cursor = 0; tree = module.exports.ActiveSession({ category: program, initialDraft, navigation: { reset() {}, goBack() { exits++; } } }); };
  const hidden = node => node?.type === 'Modal' && !node.props.visible;
  const text = node => hidden(node) ? '' : typeof node === 'string' || typeof node === 'number' ? String(node) : (node?.children?.map(text).join(' ') || '').replace(/\s+/g, ' ');
  const find = (node, label) => hidden(node) ? undefined : node?.type === 'Pressable' && (text(node).includes(label) || node.props.accessibilityLabel === label) ? node : node?.children?.map(child => find(child,label)).find(Boolean);
  render();
  return { saved, drafts, exits: () => exits, failDraft: () => { failDraft = true; }, select: module.exports.selectWorkoutSession,
    back() { const handled = hardwareBack(); render(); return handled; },
    text: () => text(tree), async click(label) { const button = find(tree,label); assert.ok(button, label); await button.props.onPress(); render(); } };
}

test('restored workout skips preparation, rest and whole exercises without required inputs', async () => {
  const s = screen();
  await s.click('Hazırlığı Atla');
  assert.match(s.text(), /SET 1 \/ 2/);
  await s.click('Seti Bitir & Dinlen');
  await s.click('Dinlenmeyi Atla');
  assert.match(s.text(), /SET 2 \/ 2/);
  await s.click('Bu Egzersizi Komple Atla');
  await s.click('Hazırlığı Atla');
  assert.match(s.text(), /Press/);
  await s.click('Egzersizi Bitir');
  assert.match(s.text(), /Günün Rekorları \(Opsiyonel\)/);
  await s.click('Kaydet ve Çık');
  assert.equal(s.saved.length, 1);
  assert.equal(s.saved[0].id, 'stable-id');
  assert.deepEqual(Object.keys(s.saved[0].weights), []);
});

test('exit requires confirmation; cancel keeps the session and Android back also asks', async () => {
  const s = screen();
  await s.click('Antrenmandan çık');
  assert.equal(s.exits(), 0);
  assert.match(s.text(), /çıkmak istiyor musun/);
  await s.click('Antrenmana Devam Et');
  assert.doesNotMatch(s.text(), /çıkmak istiyor musun/);
  assert.equal(s.exits(), 0);
  assert.equal(s.back(), true);
  await s.click('Evet, Çık');
  assert.equal(s.drafts.length, 1);
  assert.equal(s.exits(), 1);
});

test('failed checkpoint keeps exit dialog open and does not navigate away', async () => {
  const s = screen();
  s.failDraft();
  await s.click('Antrenmandan çık');
  await s.click('Evet, Çık');
  assert.equal(s.exits(), 0);
  assert.match(s.text(), /İlerleme kaydedilemedi/);
});

test('new selection ignores prior draft; only explicit resume restores it', () => {
  const s = screen();
  const draft = { id: 'old-session', program: { id: 'old-program' } };
  const program = { id: 'new-program' };
  assert.equal(s.select({ workoutData: program }, draft).category, program);
  assert.equal(s.select({ workoutData: program }, draft).initialDraft, null);
  assert.equal(s.select({ categoryId: 'new-category' }, draft).category.id, 'new-category');
  assert.equal(s.select({ resume: 'true' }, draft).initialDraft, draft);
  assert.equal(s.select({ resume: 'true' }, draft).category, draft.program);
  assert.equal(s.select({ resume: 'true' }, null).category, undefined);
});

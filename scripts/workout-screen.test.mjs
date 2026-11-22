import assert from 'node:assert/strict';
import fs from 'node:fs';
import vm from 'node:vm';
import test from 'node:test';
import ts from 'typescript';

const defaultProgram = { id: 'test', title: 'Test', exercises: [
  { id: 'one', name: 'Squat', sets: 2, reps: '5', rest: '60 sn' },
  { id: 'two', name: 'Press', sets: 1, reps: '8', rest: '60 sn' },
] };
function loadCommonJs(relative) {
  const source = fs.readFileSync(new URL(relative, import.meta.url), 'utf8');
  const code = ts.transpileModule(source, { compilerOptions: { module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2022 } }).outputText;
  const module = { exports: {} };
  vm.runInNewContext(code, { module, exports: module.exports, require: () => ({}), Date, Math }, { filename: relative });
  return module.exports;
}
const workoutLogic = loadCommonJs('../services/workoutLogic.js');

function screen(initialDraft = null, program = defaultProgram) {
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
  const native = Object.fromEntries(['ActivityIndicator','KeyboardAvoidingView','Modal','Pressable','ScrollView','Text','TextInput','View'].map(name => [name,name]));
  const mocks = {
    react: React,
    'react-native': { ...native, BackHandler: { addEventListener: (_, callback) => { hardwareBack = callback; return { remove() {} }; } }, Platform: { OS: 'android' }, StyleSheet: { create: value => value } },
    'expo-router': { useFocusEffect: callback => callback() },
    'react-native-reanimated': { default: { View: 'View' }, __esModule: true, Easing: { out: f => f, quad: t => t }, ReduceMotion: { System: 'system' },
      useSharedValue: value => ({ get: () => value, set() {} }), useAnimatedStyle: fn => fn(), withTiming: value => value },
    'react-native-safe-area-context': { SafeAreaView: 'SafeAreaView' },
    '@expo/vector-icons': { MaterialCommunityIcons: 'Icon' },
    '../components/motion': { revealIn: undefined, revealOut: undefined, listLayout: undefined },
    '../components/AccountProvider': { useAccount: () => ({ retrySync: async () => {} }) },
    '../services/localStore': { makeId: () => 'stable-id', saveWorkout: async (uid, value) => saved.push(value), saveDraft: async (uid, value) => { if (failDraft) throw Error('disk'); drafts.push(value); } },
    '../services/workoutLogic': { ...workoutLogic, remaining: () => 5, elapsed: () => 0 },
    '../utils/weightValidation': { isValidWeight: value => value === '' || Number(value) >= 0 && Number(value) <= 600 },
    '../data/workouts': { getCategoryById: id => id === 'missing' ? undefined : ({ ...program, id }), getExerciseUsesWeight: ex => ex.usesWeight === true },
    '../theme/theme': { radius: {}, shadows: {}, spacing: {}, typography: {} },
    '../theme/ThemeContext': { useTheme: () => ({ colors: {} }) },
  };
  const source = fs.readFileSync(new URL('../screens/ActiveWorkoutScreen.js', import.meta.url), 'utf8');
  const code = ts.transpileModule(source, { fileName: 'screen.jsx', compilerOptions: { jsx: ts.JsxEmit.React, module: ts.ModuleKind.CommonJS } }).outputText;
  const module = { exports: {} };
  vm.runInNewContext(code, { module, exports: module.exports, React, require: name => {
    if (!(name in mocks)) throw Error(name); return mocks[name];
  }, Date, setInterval, clearInterval, setTimeout, clearTimeout });
  const render = () => { cursor = 0; tree = module.exports.ActiveSession({ uid: 'alice', category: program, initialDraft, navigation: { reset() {}, goBack() { exits++; } } }); };
  const hidden = node => node?.type === 'Modal' && !node.props.visible;
  const text = node => hidden(node) ? '' : typeof node === 'string' || typeof node === 'number' ? String(node) : (node?.children?.map(text).join(' ') || '').replace(/\s+/g, ' ');
  const find = (node, label) => hidden(node) ? undefined : node?.type === 'Pressable' && (text(node).includes(label) || node.props.accessibilityLabel === label) ? node : node?.children?.map(child => find(child,label)).find(Boolean);
  const findInput = (node, label) => hidden(node) ? undefined : node?.type === 'TextInput' && node.props.accessibilityLabel === label ? node : node?.children?.map(child => findInput(child, label)).find(Boolean);
  render();
  return { saved, drafts, exits: () => exits, failDraft: () => { failDraft = true; }, select: module.exports.selectWorkoutSession,
    back() { const handled = hardwareBack(); render(); return handled; },
    text: () => text(tree),
    input(label, value) { const node = findInput(tree, label); assert.ok(node, label); node.props.onChangeText(value); render(); },
    async click(label) { const button = find(tree,label); assert.ok(button, label); await button.props.onPress(); render(); } };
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
  // No weighted exercise in this program: the bodyweight summary replaces the kg form.
  assert.match(s.text(), /Hareket Özeti/);
  assert.doesNotMatch(s.text(), /Günün Rekorları/);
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
  const exercises = [{ id: 'a', name: 'A', sets: 1, reps: '5', rest: '60 sn' }];
  const draft = { id: 'old-session', program: { id: 'old-program', title: 'Old', exercises } };
  const custom = { id: 'custom-1', title: 'Mine', exercises };
  assert.equal(s.select({ categoryId: 'custom-1' }, draft, [custom]).category, custom);
  assert.equal(s.select({ categoryId: 'custom-1' }, draft, [custom]).initialDraft, null);
  assert.equal(s.select({ categoryId: 'new-category' }, draft).category.id, 'new-category');
  assert.equal(s.select({ categoryId: 'missing' }, draft).category, undefined);
  assert.equal(s.select({ resume: 'true' }, draft).initialDraft, draft);
  assert.equal(s.select({ resume: 'true' }, draft).category, draft.program);
  assert.equal(s.select({ resume: 'true' }, null).category, undefined);
  assert.equal(s.select({ resume: 'true' }, { id: 'bad', program: { id: 'x' } }).category, undefined);
});

test('strength sets store entered reps and weight; empty reps skips the record', async () => {
  const s = screen(null, { id: 'p', title: 'P', exercises: [
    { id: 'one', name: 'Squat', sets: 2, reps: '5', rest: '0 sn', usesWeight: true },
    { id: 'two', name: 'Gard', sets: 1, reps: '60 sn', rest: '60 sn', trackingType: 'round' },
  ] });
  await s.click('Hazırlığı Atla');
  s.input('Gerçekleşen tekrar', '6'); s.input('Set ağırlığı, kilogram', '80');
  await s.click('Seti Bitir & Dinlen');
  await s.click('Dinlenmeyi Atla');
  s.input('Gerçekleşen tekrar', '');
  await s.click('Egzersizi Bitir');
  await s.click('Hazırlığı Atla');
  await s.click('Egzersizi Bitir');
  await s.click('Kaydet ve Çık');
  const [record] = s.saved;
  assert.deepEqual(JSON.parse(JSON.stringify(record.sets.map(set => [set.name, set.type, set.reps, set.weight]))), [['Squat', 'strength', 6, 80], ['Gard', 'round', 0, 0]]);
  assert.equal(record.weights.Squat, 80);
});

test('invalid reps block the set and show a message', async () => {
  const s = screen();
  await s.click('Hazırlığı Atla');
  s.input('Gerçekleşen tekrar', '999');
  await s.click('Seti Bitir & Dinlen');
  assert.match(s.text(), /Tekrarı 1–200 arasında gir/);
  assert.match(s.text(), /SET 1 \/ 2/);
});

test('weighted programs still ask for the records of the day on the finish screen', async () => {
  const s = screen(null, { id: 'w', title: 'W', exercises: [{ id: 'one', name: 'Squat', sets: 1, reps: '5', rest: '0 sn', usesWeight: true }] });
  await s.click('Hazırlığı Atla');
  await s.click('Egzersizi Bitir');
  assert.match(s.text(), /Günün Rekorları \(Opsiyonel\)/);
});

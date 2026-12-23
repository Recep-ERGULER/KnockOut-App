// scripts/workout-screen.test.mjs
// Otomatik test (npm test): canlı antrenman ekranının akışı ve bitişte verilen puan.
import assert from 'node:assert/strict';
import fs from 'node:fs';
import vm from 'node:vm';
import test from 'node:test';
import ts from 'typescript';

// Testlerde kullanılan örnek program.
const defaultProgram = { id: 'test', title: 'Test', exercises: [
  { id: 'one', name: 'Squat', sets: 2, reps: '5', rest: '60 sn' },
  { id: 'two', name: 'Press', sets: 1, reps: '8', rest: '60 sn' },
] };
// CommonJS biçimine çevrilen dosyayı test için yükler.
function loadCommonJs(relative) {
  const source = fs.readFileSync(new URL(relative, import.meta.url), 'utf8');
  const code = ts.transpileModule(source, { compilerOptions: { module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2022 } }).outputText;
  const module = { exports: {} };
  vm.runInNewContext(code, { module, exports: module.exports, require: () => ({}), Date, Math }, { filename: relative });
  return module.exports;
}
const workoutLogic = loadCommonJs('../services/workoutLogic.js');
const progress = loadCommonJs('../services/progress.js');
const planLogic = loadCommonJs('../utils/planLogic.js');

// Antrenman ekranını sahte (mock) bileşenlerle çalıştırır.
function screen(initialDraft = null, program = defaultProgram, limits = null, elapsedSeconds = 0) {
  const states = []; let cursor = 0; let tree;
  const saved = [];
  const drafts = [];
  let exits = 0;
  let failDraft = false;
  let hardwareBack;
  const React = {
    createElement: (type, props, ...children) => typeof type === 'function' && type.mock ? type({ ...props }) : ({ type, props: props || {}, children: children.flat(Infinity) }),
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
    '../components/TapPressable': { __esModule: true, default: 'Pressable', tapFeedback() {} },
    '../services/workoutCues': { tick() {} },
    'expo-keep-awake': { useKeepAwake() {} },
    '../components/AccountProvider': { useAccount: () => ({ retrySync: async () => {} }) },
    '../services/localStore': { makeId: () => 'stable-id', saveWorkout: async (uid, value) => saved.push(value), saveDraft: async (uid, value) => { if (failDraft) throw Error('disk'); drafts.push(value); } },
    '../services/workoutLogic': { ...workoutLogic, remaining: () => 5, elapsed: () => elapsedSeconds },
    '../services/progress': progress,
    '../services/plan': { usePlan: () => ({ plan: limits ? { weekDays: [0], limits, programIds: [] } : null, ready: true }) },
    '../utils/planLogic': planLogic,
    '../components/CautionBadge': { __esModule: true, default: Object.assign(({ cautions, note }) => cautions.length ? `Dikkat: ${cautions.map(c => c.label).join(', ')} ${note || ''}` : null, { mock: true }) },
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
  // Bu programda ağırlıklı hareket yok: kg formu yerine vücut ağırlığı özeti gösterilir.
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

test('finish screen shows points from completed sets; an empty workout asks before saving', async () => {
  // 15 dakika süren (kaldığı yerden devam eden) antrenman: tam puan.
  const full = screen({ id: 'resumed', index: 0, set: 1, phase: 'prepare', sets: [], weights: {}, pausedAt: 1 }, defaultProgram, null, 900);
  await full.click('Hazırlığı Atla');
  await full.click('Seti Bitir & Dinlen');
  await full.click('Dinlenmeyi Atla');
  await full.click('Egzersizi Bitir');
  await full.click('Hazırlığı Atla');
  await full.click('Egzersizi Bitir');
  assert.match(full.text(), /\+200/);
  assert.doesNotMatch(full.text(), /dakikadan kısa/);
  await full.click('Kaydet ve Çık');
  assert.equal(full.saved.length, 1);
  assert.equal(full.saved[0].plannedSets, 3);
  assert.equal(full.saved[0].weeklyGoal, 3);

  // Setlere hızlıca basılan çok kısa antrenman: puan süreyle azalır ve ekranda söylenir.
  const quick = screen();
  await quick.click('Hazırlığı Atla');
  await quick.click('Seti Bitir & Dinlen');
  await quick.click('Dinlenmeyi Atla');
  await quick.click('Egzersizi Bitir');
  await quick.click('Hazırlığı Atla');
  await quick.click('Egzersizi Bitir');
  assert.match(quick.text(), /\+0/);
  assert.match(quick.text(), /10 dakikadan kısa/);

  const empty = screen();
  await empty.click('Hazırlığı Atla');
  empty.input('Gerçekleşen tekrar', '');
  await empty.click('Seti Bitir & Dinlen');
  await empty.click('Dinlenmeyi Atla');
  empty.input('Gerçekleşen tekrar', '');
  await empty.click('Egzersizi Bitir');
  await empty.click('Hazırlığı Atla');
  empty.input('Gerçekleşen tekrar', '');
  await empty.click('Egzersizi Bitir');
  assert.match(empty.text(), /\+0/);
  await empty.click('Kaydet ve Çık');
  assert.equal(empty.saved.length, 0);
  assert.match(empty.text(), /Hiç set kaydedilmedi/);
  await empty.click('Kaydetmeden Çık');
  assert.equal(empty.saved.length, 0);
  assert.equal(empty.drafts.at(-1), null);
});

test('an exercise that loads a sensitive area shows a warning but can still be done', async () => {
  const s = screen(null, { id: 'p', title: 'P', exercises: [{ id: 'one', name: 'Box Jump (Kutu Sıçraması)', sets: 1, reps: '5', rest: '0 sn' }] }, ['knee']);
  assert.match(s.text(), /Dikkat: diz/);
  await s.click('Hazırlığı Atla');
  assert.match(s.text(), /Dikkat: diz/);
  await s.click('Egzersizi Bitir');
  assert.match(s.text(), /Hareket Özeti/);
  const calm = screen(null, { id: 'p', title: 'P', exercises: [{ id: 'one', name: 'Dead Bug', sets: 1, reps: '5', rest: '0 sn' }] }, ['knee']);
  await calm.click('Hazırlığı Atla');
  assert.doesNotMatch(calm.text(), /Dikkat/);
});

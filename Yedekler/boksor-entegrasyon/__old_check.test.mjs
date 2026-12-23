import assert from 'node:assert/strict';
import fs from 'node:fs';
import vm from 'node:vm';
import test from 'node:test';
import ts from 'typescript';

/** ES modülünü CommonJS'e çevirip verilen bağımlılıklarla çalıştırır. */
function load(relative, deps = {}) {
  const source = fs.readFileSync(new URL(relative, import.meta.url), 'utf8');
  const code = ts.transpileModule(source, { compilerOptions: { module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2022 } }).outputText;
  const module = { exports: {} };
  vm.runInNewContext(code, { module, exports: module.exports, Math, require: name => {
    if (!(name in deps)) throw Error(`beklenmeyen bağımlılık: ${name}`);
    return deps[name];
  } }, { filename: relative });
  return module.exports;
}

const poseMath = load('../utils/poseMath.js');
const motions = load('../data/exerciseMotions.js', { '../utils/poseMath': poseMath });
const body = load('../utils/characterBody.js');
const catalog = load('../data/workouts.js');

const catalogExercises = () => {
  const all = [];
  for (const category of catalog.getAllWorkoutCategories()) {
    for (const exercise of category.exercises ?? []) all.push(exercise);
  }
  return all;
};

test('every catalog exercise is mapped by name, not by keyword guess', () => {
  const missing = [...new Set(catalogExercises().filter(ex => !motions.MOTION_BY_NAME[ex.name]).map(ex => ex.name))];
  assert.deepEqual(missing, []);
});

test('name map only points at existing motions', () => {
  for (const [name, key] of Object.entries(motions.MOTION_BY_NAME)) {
    assert.ok(motions.EXERCISE_MOTIONS[key], `${name} → ${key}`);
  }
});

test('every frame of every motion draws finite coordinates inside the view', () => {
  const numbers = path => (path.match(/-?\d+(\.\d+)?/g) ?? []).map(Number);
  for (const motion of Object.values(motions.EXERCISE_MOTIONS)) {
    for (let step = 0; step <= 40; step++) {
      const frame = poseMath.computeFrame(motion, (motion.total * step) / 40);
      for (const key of ['body', 'far', 'equip', 'gear', 'scene', 'rope']) {
        for (const value of numbers(frame[key])) assert.ok(Number.isFinite(value), `${motion.key}.${key}`);
      }
      assert.ok(Number.isFinite(frame.headX) && Number.isFinite(frame.headY), motion.key);
      // Baş ve gövde çizim alanının dışına taşmasın.
      assert.ok(frame.headY > 0 && frame.headY < poseMath.VIEW_H, `${motion.key} baş dikeyde taşıyor`);
      assert.ok(frame.headX > 0 && frame.headX < poseMath.VIEW_W, `${motion.key} baş yatayda taşıyor`);
      const body = numbers(frame.body);
      for (let i = 1; i < body.length; i += 2) assert.ok(body[i] <= poseMath.GROUND_Y + 0.5, `${motion.key} zeminin altına iniyor`);
    }
  }
});

test('custom exercise names fall back to keywords; unknown names draw nothing', () => {
  assert.equal(motions.getExerciseMotion({ name: 'Sabah squat serisi' })?.key, 'squat_bw');
  assert.equal(motions.getExerciseMotion({ name: 'Uzun JAB' })?.key, 'jab');
  assert.equal(motions.getExerciseMotion({ name: 'Bilinmeyen Hareket' }), null);
  assert.equal(motions.getExerciseMotion({ name: 'Squat', animation: 'rope' })?.key, 'rope');
  assert.equal(motions.getExerciseMotion(null), null);
});

for (const file of ['../utils/poseMath.js', '../utils/characterBody.js']) {
  test(`worklets in ${file.slice(3)} are defined before the worklets that call them (Reanimated does not hoist them)`, () => {
    const source = fs.readFileSync(new URL(file, import.meta.url), 'utf8');
    const declarations = [...source.matchAll(/^(?:export )?function (\w+)\([^)]*\) \{\r?\n\s*'worklet';/gm)]
      .map(match => ({ name: match[1], start: match.index }));
    assert.ok(declarations.length > 5, 'worklet fonksiyonları bulunamadı');
    declarations.forEach((fn, index) => {
      const code = source.slice(fn.start, declarations[index + 1]?.start ?? source.length);
      for (const other of declarations) {
        if (other.name === fn.name || !new RegExp(`\\b${other.name}\\(`).test(code.slice(code.indexOf('{')))) continue;
        assert.ok(other.start < fn.start, `${fn.name}, kendisinden sonra tanımlanan ${other.name} fonksiyonunu çağırıyor`);
      }
    });
  });
}

test('the boxer character draws every layer with finite coordinates in every motion', () => {
  const numbers = path => (path.match(/-?\d+(\.\d+)?/g) ?? []).map(Number);
  const theme = { text: '#F5F3EE', red: '#E63946', surface: '#25252B' };
  for (const style of body.CHARACTERS) {
    for (const motion of Object.values(motions.EXERCISE_MOTIONS)) {
      const front = motion.view === 'front';
      assert.equal(body.characterColors(style, theme, motion.gloves, front).length, body.LAYERS.length);
      for (let step = 0; step <= 20; step++) {
        const p = poseMath.poseAt(motion, (motion.total * step) / 20);
        const layers = body.characterLayers(style, poseMath.placeJoints(motion, p), p, motion.gloves, front);
        assert.equal(layers.length, body.LAYERS.length, `${style.key} ${motion.key}`);
        for (const d of layers) for (const value of numbers(d)) assert.ok(Number.isFinite(value), `${style.key} ${motion.key}`);
      }
    }
  }
});

test('boxing motions wear gloves; strength and conditioning motions do not', () => {
  assert.equal(motions.getExerciseMotion({ name: 'Jab–Direkt' }).gloves, true);
  assert.equal(motions.getExerciseMotion({ name: 'Ağır Çuval · Kontrollü Raunt' }).gloves, true);
  assert.equal(motions.getExerciseMotion({ name: 'Squat' }).gloves, false);
  assert.equal(motions.getExerciseMotion({ name: 'Ritmik İp Atlama' }).gloves, false);
  assert.equal(body.DEFAULT_CHARACTER.key, 'amateur');
});

test('animations count as visible only while part of them is inside the scroll viewport', () => {
  const viewport = load('../utils/viewport.js');
  const screen = { top: 100, bottom: 700 };
  assert.equal(viewport.isInViewport({ top: 200, bottom: 400 }, screen), true);
  assert.equal(viewport.isInViewport({ top: 0, bottom: 101 }, screen), true, 'kısmen görünen');
  assert.equal(viewport.isInViewport({ top: -200, bottom: 100 }, screen), false, 'yukarı kaydırılmış');
  assert.equal(viewport.isInViewport({ top: 700, bottom: 900 }, screen), false, 'aşağıda kalan');
});

for (const file of ['../components/ExerciseAnimation.js', '../components/ExerciseAnimation.web.js']) {
  test(`${file.slice(14)} stops its loop when scrolled out of view`, () => {
    const source = fs.readFileSync(new URL(file, import.meta.url), 'utf8');
    assert.match(source, /const running = playing && !paused && !reduceMotion && visible;/);
    assert.ok((source.match(/ref=\{viewRef\} onLayout=\{onLayout\}/g)?.length ?? 0) >= 2, 'View ve Pressable ölçülmeli');
  });
}

// ---------------------------------------------------------------- Mixamo klipleri
const clipAssets = new Map();
const clipRequire = name => {
  if (name === './exerciseMotions') return motions;
  if (name.startsWith('../assets/exercises/')) {
    if (!clipAssets.has(name)) clipAssets.set(name, clipAssets.size + 1);
    return clipAssets.get(name);
  }
  throw Error(`beklenmeyen bağımlılık: ${name}`);
};
function loadClips() {
  const source = fs.readFileSync(new URL('../data/exerciseClips.js', import.meta.url), 'utf8');
  const code = ts.transpileModule(source, { compilerOptions: { module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2022 } }).outputText;
  const module = { exports: {} };
  vm.runInNewContext(code, { module, exports: module.exports, require: clipRequire }, { filename: 'exerciseClips.js' });
  return module.exports;
}
const clips = loadClips();

test('every clip and poster file exists and is a small animated/still WebP', () => {
  for (const name of clipAssets.keys()) {
    const file = new URL(name, import.meta.url);
    assert.ok(fs.existsSync(file), `${name} yok`);
    const bytes = fs.readFileSync(file);
    assert.equal(bytes.subarray(0, 4).toString(), 'RIFF', name);
    assert.equal(bytes.subarray(8, 12).toString(), 'WEBP', name);
    assert.ok(bytes.length < 1200 * 1024, `${name} çok büyük (${Math.round(bytes.length / 1024)} KB)`);
  }
  for (const clip of Object.values(clips.EXERCISE_CLIPS)) {
    const animated = [...clipAssets.entries()].find(([, id]) => id === clip.source)[0];
    const data = fs.readFileSync(new URL(animated, import.meta.url));
    assert.ok(data.includes(Buffer.from('ANIM')), `${clip.key} animasyonlu değil`);
  }
});

test('motion → clip map only points at existing clips and motions', () => {
  for (const [motion, clip] of Object.entries(clips.CLIP_BY_MOTION)) {
    assert.ok(motions.EXERCISE_MOTIONS[motion], motion);
    assert.ok(clips.EXERCISE_CLIPS[clip], clip);
  }
});

test('catalog exercises pick the Crypto clip when one exists, otherwise the stick figure', () => {
  assert.equal(clips.getExerciseClip({ name: 'Vücut Ağırlığı Squat' })?.key, 'air_squat');
  // Klip hareketi birebir göstermiyorsa çizgi figür kalır (yükselti, dambıl, kombinasyon farkı)
  // Mixamo klibinde olmayan ekipmanla yapılanlar da (barbell, ip, çuval)
  for (const name of ['Squat', 'Ritmik İp Atlama', 'Rahat İp Atlama', 'Ağır Çuval · Kontrollü Raunt', 'Yükseltide Şınav', 'Goblet Squat', 'Çift Jab', 'Çift Jab–Direkt', 'Jab–Direkt ve Çıkış', 'Jab · Mesafe']) {
    assert.equal(clips.getExerciseClip({ name }), null, name);
  }
  assert.equal(clips.getExerciseClip({ name: 'Hafif Gölge Boksu' })?.key, 'punch_combo');
  assert.equal(clips.getExerciseClip({ name: 'Jab–Direkt' })?.key, 'jab_cross');
  // Klibi olmayanlar çizgi figürle kalır
  assert.equal(clips.getExerciseClip({ name: 'Yan Plank' }), null);
  assert.equal(clips.getExerciseClip({ name: 'Lat Pulldown' }), null);
  assert.equal(clips.getExerciseClip(null), null);
});

test('user-typed names reach clip-only moves; an explicit animation field wins', () => {
  assert.equal(clips.getExerciseClip({ name: '30 sn Jumping Jacks' })?.key, 'jumping_jacks');
  assert.equal(clips.getExerciseClip({ name: 'Burpee' })?.key, 'burpee');
  assert.equal(clips.getExerciseClip({ name: 'Mekik' })?.key, 'situps');
  assert.equal(clips.getExerciseClip({ name: 'Plank' })?.key, 'plank');
  assert.equal(clips.getExerciseClip({ name: 'Şınav' })?.key, 'push_up');
  assert.equal(clips.getExerciseClip({ name: 'Dizüstü şınav' }), null, 'varyasyon klibe düşmez');
  assert.equal(clips.getExerciseClip({ name: 'Yan plank' }), null);
  assert.equal(clips.getExerciseClip({ name: 'Kettlebell Swing' }), null, 'kettlebell olmadan gösterilmez');
  assert.equal(clips.getExerciseClip({ name: 'Squat', animation: 'burpee' })?.key, 'burpee');
  assert.equal(clips.getExerciseClip({ name: 'Plank', animation: 'side_plank' }), null);
});

test('exercise animations fill the available width but stay within height and tablet limits', () => {
  const { figureSize } = load('../utils/figureSize.js', { './poseMath': poseMath });
  const phone = { width: 390, height: 844 };
  assert.equal(figureSize(phone, 32, { max: 480, maxHeightRatio: 0.4 }), 358, 'telefonda kenardan kenara');
  assert.equal(figureSize({ width: 1024, height: 1366 }, 32, { max: 480 }), 480, 'tablette sınırlı');
  assert.equal(figureSize({ width: 844, height: 390 }, 32, { max: 480, maxHeightRatio: 0.4 }), 187, 'yatay ekranda yükseklikten sınırlı');
  assert.equal(figureSize({ width: 100, height: 100 }, 98), 120, 'en küçük boyut');
});

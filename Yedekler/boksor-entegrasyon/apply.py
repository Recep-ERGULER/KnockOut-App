# Applies the boxer clips to data/exerciseClips.js and updates the test expectations.
import io, os, re, sys
root = sys.argv[1]; here = os.path.dirname(os.path.abspath(__file__))
clips = open(os.path.join(here, 'clips_snippet.txt'), encoding='utf-8').read()
mapping = open(os.path.join(here, 'map_snippet.txt'), encoding='utf-8').read()
p = os.path.join(root, 'data', 'exerciseClips.js')
raw = open(p, 'rb').read().decode('utf-8'); crlf = '\r\n' in raw; s = raw.replace('\r\n', '\n')
s = s.replace("""// Mixamo "Crypto" karakteriyle önceden render edilmiş egzersiz döngüleri.""", """// Önceden render edilmiş egzersiz döngüleri. Ana karakter boksördür (bx_*): uygulamanın 2B hareket
// kalıpları (data/exerciseMotions.js) Blender'da Mixamo iskeletli 3B boksöre uygulanıp render edilir
// (tools/mixamo/pose_clip.py). Yalnızca klip olarak var olan birkaç hareket Mixamo "Crypto" karakteriyle kalır.""")
assert "};\n\n/** Çizgi figür kalıbı anahtarı" in s
s = s.replace("};\n\n/** Çizgi figür kalıbı anahtarı", "  // Boksör karakteri (ekipmansız hareketler + curl)\n" + clips + "\n};\n\n/** Çizgi figür kalıbı anahtarı", 1)
start = s.index("export const CLIP_BY_MOTION = {"); end = s.index("};", start) + 2
s = s[:start] + """export const CLIP_BY_MOTION = {
  // Ekipmansız hareketlerin hepsi boksör karakterinin kendi klibine eşlenir (curl da: önceki Crypto klibi
  // gibi dambılsız). Barbell, ip, çuval, makine gibi ekipman gerektiren hareketler ekipmanı da çizen
  // çizgi figürde kalır.
""" + mapping + "\n};" + s[end:]
open(p, 'wb').write((s.replace('\n', '\r\n') if crlf else s).encode('utf-8'))
print('clips ok')

t = os.path.join(root, 'scripts', 'exercise-animation.test.mjs')
raw = open(t, 'rb').read().decode('utf-8'); crlf = '\r\n' in raw; s = raw.replace('\r\n', '\n')
old_block = s[s.index("test('catalog exercises pick the Crypto clip"):s.index("test('user-typed names reach clip-only moves")]
new_block = """test('catalog exercises pick the boxer clip when one exists, otherwise the stick figure', () => {
  assert.equal(clips.getExerciseClip({ name: 'Vücut Ağırlığı Squat' })?.key, 'bx_squat_bw');
  // Ekipman gerektirenler ekipmanı çizen çizgi figürde kalır (barbell, ip, çuval, yükselti, dambıl)
  for (const name of ['Squat', 'Ritmik İp Atlama', 'Rahat İp Atlama', 'Ağır Çuval · Kontrollü Raunt', 'Yükseltide Şınav', 'Goblet Squat', 'Lat Pulldown']) {
    assert.equal(clips.getExerciseClip({ name }), null, name);
  }
  assert.equal(clips.getExerciseClip({ name: 'Hafif Gölge Boksu' })?.key, 'bx_shadowbox_light');
  assert.equal(clips.getExerciseClip({ name: 'Jab–Direkt' })?.key, 'bx_jab_cross');
  assert.equal(clips.getExerciseClip({ name: 'Çift Jab' })?.key, 'bx_double_jab');
  assert.equal(clips.getExerciseClip({ name: 'Yan Plank' })?.key, 'bx_side_plank');
  assert.equal(clips.getExerciseClip({ name: 'Dead Bug' })?.key, 'bx_dead_bug');
  assert.equal(clips.getExerciseClip(null), null);
});

test('every equipment-free motion has a boxer clip', () => {
  for (const motion of Object.values(motions.EXERCISE_MOTIONS)) {
    if (motion.props && motion.props.length) continue;
    assert.equal(clips.CLIP_BY_MOTION[motion.key], `bx_${motion.key}`, motion.key);
  }
});

"""
s = s.replace(old_block, new_block)
s = s.replace("""  assert.equal(clips.getExerciseClip({ name: 'Yan plank' }), null);\n""", """  assert.equal(clips.getExerciseClip({ name: 'Yan plank' })?.key, 'bx_side_plank', 'yan plank kendi klibine düşer');\n""")
s = s.replace("""  assert.equal(clips.getExerciseClip({ name: 'Plank', animation: 'side_plank' }), null);""", """  assert.equal(clips.getExerciseClip({ name: 'Plank', animation: 'side_plank' })?.key, 'bx_side_plank');""")
open(t, 'wb').write((s.replace('\n', '\r\n') if crlf else s).encode('utf-8'))
print('test ok')

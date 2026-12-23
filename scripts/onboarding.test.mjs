// scripts/onboarding.test.mjs
// Otomatik test (npm test): tanıtım soruları, yaş/isim kontrolleri, plan önerisi, puan ve haftalık hedef.
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import test from 'node:test';

// Test edilen dosyalar doğrudan yüklenir.
const root = path.resolve(import.meta.dirname, '..');
const plan = await import('../utils/onboardingPlan.js');
const { workoutCategories, legacyWorkoutCategories } = await import('../data/workouts.js');
const ids = new Set([...workoutCategories, ...legacyWorkoutCategories].map(c => c.id));

test('her soru bir raunda ait ve seçenekleri benzersiz', () => {
  for (const q of plan.QUESTIONS) {
    assert.ok(q.round >= 1 && q.round <= plan.ROUNDS.length, q.id);
    if (q.options) assert.equal(new Set(q.options.map(o => o.id)).size, q.options.length, q.id);
  }
});

test('önerilen programlar gerçekten var ve en fazla 3 tane', () => {
  for (const goal of ['technique', 'conditioning', 'fatloss', 'power'])
    for (const experience of ['none', 'some', 'regular', 'fighter'])
      for (const equipment of [['none'], ['bag'], ['weights'], ['bag', 'weights', 'rope']]) {
        const list = plan.recommendPrograms({ goal, experience, equipment });
        assert.ok(list.length >= 1 && list.length <= 3);
        assert.equal(new Set(list).size, list.length);
        for (const id of list) assert.ok(ids.has(id), `${id} yok`);
        if (!equipment.includes('bag')) assert.ok(!list.includes('kum-torbasi') && !list.includes('taktiksel-kondisyon'));
      }
});

test('"Yok" seçeneği diğerlerini temizler, diğerleri "Yok"u kaldırır', () => {
  const limits = plan.QUESTIONS.find(q => q.id === 'limits');
  assert.deepEqual(plan.toggleMulti(limits, ['shoulder', 'knee'], 'none'), ['none']);
  assert.deepEqual(plan.toggleMulti(limits, ['none'], 'knee'), ['knee']);
  assert.deepEqual(plan.toggleMulti(limits, ['knee'], 'knee'), []);
});

test('plan cevaplara göre süre ve uyarı üretir', () => {
  const p = plan.buildPlan({ goal: 'conditioning', experience: 'none', activity: 'light', limits: ['wrist'], equipment: ['none'], days: 4, minutes: '15' });
  assert.equal(p.days, 4); assert.equal(p.rounds, 3); assert.equal(p.roundSeconds, 120); assert.equal(p.caution, true);
  const q = plan.buildPlan({ experience: 'fighter', activity: 'athlete', limits: ['none'], minutes: '45' });
  assert.equal(q.roundSeconds, 180); assert.equal(q.rounds, 8); assert.equal(q.caution, false);
});

test('liderlik tablosu misafire kapalı (ekran ve Firestore kuralı)', () => {
  const screen = fs.readFileSync(path.join(root, 'screens/LeaderboardScreen.js'), 'utf8');
  assert.match(screen, /isGuest/);
  const rules = fs.readFileSync(path.join(root, 'firestore.rules'), 'utf8');
  assert.match(rules, /sign_in_provider\s*!=\s*"anonymous"/);
  assert.match(rules, /email_verified == true/);
  assert.match(screen, /needsVerification/);
});

test('isim, boy-kilo ve yaş doğrulanır; toplam 10 soru', () => {
  assert.equal(plan.QUESTIONS.length, 10);
  const q = id => plan.QUESTIONS.find(x => x.id === id);
  assert.equal(plan.isAnswered(q('name'), { name: ' A ' }), false);
  assert.equal(plan.isAnswered(q('name'), { name: 'Recep' }), true);
  assert.equal(plan.isAnswered(q('body'), { height: '175', weight: '7' }), false);
  assert.equal(plan.isAnswered(q('body'), { height: '175', weight: '75' }), true);
  assert.equal(plan.isAnswered(q('body'), { height: '49', weight: '75' }), false);
  assert.equal(plan.isAnswered(q('body'), { height: '50', weight: '30' }), true);
  assert.equal(plan.isAnswered(q('body'), { height: '251', weight: '75' }), false);
  assert.equal(plan.isAnswered(q('body'), { height: '175', weight: '251' }), false);
  assert.equal(plan.isAnswered(q('age'), { age: '9' }), false);
  assert.equal(plan.isAnswered(q('age'), { age: '12' }), false);
  assert.equal(plan.isAnswered(q('age'), { age: '13' }), true);
  assert.equal(plan.isAnswered(q('age'), { age: '25' }), true);
  assert.equal(plan.buildPlan({ experience: 'fighter', age: '55' }).roundSeconds, 120);
  assert.equal(plan.buildPlan({ name: '  Recep ' }).name, 'Recep');
});

test('tanıtım anahtarı tanımlı (AsyncStorage undefined anahtar almaz)', () => {
  assert.equal(typeof plan.ONBOARDING_KEY, 'string');
  assert.ok(plan.ONBOARDING_KEY.length > 0);
});

test('days question picks actual weekdays; plan keeps them and handles old numeric answers', () => {
  const q = plan.QUESTIONS.find(x => x.id === 'days');
  assert.equal(q.kind, 'weekdays');
  assert.equal(plan.isAnswered(q, { days: [0] }), false);
  assert.equal(plan.isAnswered(q, { days: [0, 3] }), true);
  assert.deepEqual(plan.toggleWeekDay([4, 0], 2), [0, 2, 4]);
  assert.deepEqual(plan.toggleWeekDay([0, 2, 4], 2), [0, 4]);
  const p = plan.buildPlan({ days: [5, 1, 3, 1] });
  assert.equal(p.days, 3); assert.deepEqual(p.weekDays, [1, 3, 5]);
  assert.deepEqual(plan.buildPlan({ days: 4 }).weekDays, [0, 1, 3, 4]);
  assert.equal(plan.WEEKDAY_PRESETS.find(x => x.id === 'every').days.length, 7);
});

const progress = await import('../services/progress.js');
const planLogic = await import('../utils/planLogic.js');

test('puan yapılan set oranına göre; boş antrenman 0, eski kayıt 200', () => {
  const sets = n => Array.from({ length: n }, () => ({}));
  assert.equal(progress.workoutPoints({ plannedSets: 10, sets: sets(10) }), 200);
  assert.equal(progress.workoutPoints({ plannedSets: 10, sets: sets(5) }), 125);
  assert.equal(progress.workoutPoints({ plannedSets: 10, sets: sets(1) }), 65);
  assert.equal(progress.workoutPoints({ plannedSets: 10, sets: [] }), 0);
  assert.equal(progress.workoutPoints({ plannedSets: 4, sets: sets(9) }), 200);
  assert.equal(progress.workoutPoints({ sets: [] }), 200);
  assert.equal(progress.workoutPoints({ plannedSets: 4, sets: sets(4), deleted: true }), 0);
  assert.equal(progress.plannedSetCount({ exercises: [{ sets: 3 }, { sets: 2 }, {}] }), 6);
});

test('rütbe eşikleri ve haftalık hedef bonusu', () => {
  assert.equal(progress.rankFor(0).title, 'Gölge Boksörü');
  assert.equal(progress.rankFor(1999).title, 'Gölge Boksörü');
  assert.equal(progress.rankFor(2000).title, 'Amatör Boksör');
  assert.equal(progress.rankFor(5000).percent, 50);
  assert.equal(progress.rankFor(50000).title, 'Efsane');
  assert.equal(progress.rankFor(50000).next, null);
  const full = date => ({ date, plannedSets: 1, sets: [{}] });
  // Pazartesi 7 Aralık 2026 haftası: 3 farklı gün → hedef 3 tuttu. Aynı gün iki antrenman tek gün sayılır.
  const week = [full('2026-12-07T10:00:00'), full('2026-12-07T18:00:00'), full('2026-12-09T10:00:00'), full('2026-12-11T10:00:00')];
  assert.equal(progress.goalWeeks(week, 3), 1);
  assert.equal(progress.goalWeeks(week, 4), 0);
  assert.equal(progress.goalWeeks([...week, { date: '2026-12-12T10:00:00', plannedSets: 3, sets: [] }], 4), 0);
  const result = progress.computeProgress(week, { weeklyGoal: 3 });
  assert.equal(result.xp, 4 * 200 + 100);
  assert.equal(result.workoutCount, 4);
});

test('kısa antrenmanın puanı süreyle azalır; 5 dakikadan kısası haftalık hedefe sayılmaz', () => {
  const sets = n => Array.from({ length: n }, () => ({}));
  assert.equal(progress.workoutPoints({ plannedSets: 4, sets: sets(4), duration: 600 }), 200);
  assert.equal(progress.workoutPoints({ plannedSets: 4, sets: sets(4), duration: 1800 }), 200);
  assert.equal(progress.workoutPoints({ plannedSets: 4, sets: sets(4), duration: 300 }), 100);
  assert.equal(progress.workoutPoints({ plannedSets: 4, sets: sets(4), duration: 6 }), 2);
  assert.equal(progress.workoutPoints({ plannedSets: 4, sets: sets(4), duration: 0 }), 0);
  assert.equal(progress.workoutPoints({ plannedSets: 4, sets: sets(4) }), 200, 'süresi olmayan eski kayıt');
  assert.equal(progress.countsForGoal({ plannedSets: 1, sets: sets(1), duration: 299 }), false);
  assert.equal(progress.countsForGoal({ plannedSets: 1, sets: sets(1), duration: 300 }), true);
  assert.equal(progress.countsForGoal({ plannedSets: 1, sets: [], duration: 900 }), false);
});

test('haftalık hedef antrenmana kaydedilen hedefle hesaplanır; plan değişince geçmiş haftalar değişmez', () => {
  const day = (date, weeklyGoal) => ({ date, plannedSets: 1, sets: [{}], duration: 900, ...(weeklyGoal ? { weeklyGoal } : {}) });
  // Hedefi 2 gün olan hafta 2 günle tutar; şimdiki plan 5 gün olsa da (fallback) değişmez.
  const week = [day('2026-12-07T10:00:00', 2), day('2026-12-09T10:00:00', 2)];
  assert.equal(progress.goalWeeks(week, 5), 1);
  // Hafta içinde hedef 4'e çıkarıldıysa son antrenmanın hedefi geçerlidir.
  assert.equal(progress.goalWeeks([...week, day('2026-12-10T10:00:00', 4)], 3), 0);
  // Hedef kaydı olmayan eski antrenmanlarda varsayılan (3) kullanılır.
  assert.equal(progress.goalWeeks([day('2026-12-07T10:00:00'), day('2026-12-08T10:00:00'), day('2026-12-09T10:00:00')]), 1);
  // 5 dakikadan kısa antrenman günü sayılmaz.
  assert.equal(progress.goalWeeks([...week.slice(0, 1), { ...day('2026-12-09T10:00:00', 2), duration: 120 }]), 0);
});

test('sakatlık bölgesi zorlayan hareketleri işaretler ve öneriden riskli programı çıkarır', () => {
  assert.deepEqual(planLogic.exerciseCautions({ name: 'Box Jump (Kutu Sıçraması)' }, 'x', ['knee']).map(c => c.label), ['diz']);
  assert.deepEqual(planLogic.exerciseCautions({ name: 'Oturarak Dambıl Omuz Press' }, 'x', ['shoulder', 'knee']).map(c => c.id), ['shoulder']);
  assert.deepEqual(planLogic.exerciseCautions({ name: 'Ağır Deadlift' }, 'x', ['back']).map(c => c.id), ['back']);
  assert.deepEqual(planLogic.exerciseCautions({ name: 'Jab · Mesafe' }, 'kum-torbasi', ['wrist']).map(c => c.id), ['wrist']);
  assert.equal(planLogic.exerciseCautions({ name: 'Dead Bug' }, 'zirh-ve-core', ['shoulder', 'wrist', 'knee', 'back']).length, 0);
  assert.equal(planLogic.exerciseCautions({ name: 'Squat' }, 'x', []).length, 0);
  for (const goal of ['technique', 'conditioning', 'fatloss', 'power'])
    for (const experience of ['none', 'regular'])
      for (const limits of [['knee'], ['wrist'], ['back'], ['shoulder', 'knee']]) {
        const list = plan.recommendPrograms({ goal, experience, equipment: ['bag', 'weights', 'rope'], limits });
        assert.ok(list.length >= 1 && list.length <= 3, `${goal} ${experience} ${limits}`);
        for (const id of list) { assert.ok(ids.has(id), id); assert.equal(planLogic.riskyProgram(id, limits), false, `${id} ${limits}`); }
      }
  assert.ok(!plan.recommendPrograms({ goal: 'power', experience: 'regular', equipment: ['weights'], limits: ['knee'] }).includes('patlayici-guc'));
});

test('plan haftası: planlı günler, yapılanlar ve sıradaki program', () => {
  assert.equal(planLogic.normalizePlan({ weekDays: [] }), null);
  assert.equal(planLogic.normalizePlan(null), null);
  const stored = planLogic.normalizePlan({ weekDays: [4, 0, 2, 2, 9], limits: ['knee', 'bad'], programIds: ['a', 'b'] });
  assert.equal(stored.weekDays.join(), '0,2,4');
  assert.equal(stored.limits.join(), 'knee');
  // Çarşamba 9 Aralık 2026; pazartesi antrenman yapılmış.
  const now = new Date(2026, 11, 9, 12);
  const week = planLogic.planWeek(stored, [{ date: new Date(2026, 11, 7, 10).toISOString() }, { date: new Date(2026, 11, 1, 10).toISOString() }], now);
  assert.equal(week.done, 1);
  assert.equal(week.goal, 3);
  assert.equal(week.todayPlanned, true);
  assert.equal(week.todayDone, false);
  assert.equal(week.nextProgramId, 'b');
  assert.equal(week.days.filter(d => d.done).map(d => d.index).join(), '0');
  const rest = planLogic.planWeek(stored, [], new Date(2026, 11, 8, 12));
  assert.equal(rest.todayPlanned, false);
  assert.equal(rest.nextPlannedDay, 2);
});

test('rütbe yolu: tamamlanan rütbeler dolu, şu anki kısmen, sonrakiler kalan XP ile', () => {
  const steps = progress.rankSteps(5000);
  assert.deepEqual(steps.map(s => s.reached), [true, true, false, false, false]);
  assert.equal(steps.findIndex(s => s.current), 1);
  assert.equal(steps[0].fill, 1);
  assert.equal(steps[1].fill, 0.5);
  assert.equal(steps[2].fill, 0);
  assert.equal(steps[2].remaining, 3000);
  assert.equal(steps[4].remaining, 45000);
  assert.equal(progress.rankSteps(60000).at(-1).current, true);
  assert.equal(progress.formatXp(12500), '12.500');
  assert.equal(progress.formatXp(950), '950');
});

test('rütbe kartı şeridi: geçilen dolu, şu anki ilerleme kadar, kilitli boş; zirvede dolu', () => {
  const steps = progress.rankSteps(5000);
  assert.deepEqual(steps.map(s => s.strip), [1, 0.5, 0, 0, 0]);
  assert.equal(steps[2].overall, 0.625);
  assert.equal(steps[1].nextTitle, 'Profesyonel');
  assert.equal(steps[1].nextMin, 8000);
  assert.equal(progress.rankSteps(60000).at(-1).strip, 1);
});

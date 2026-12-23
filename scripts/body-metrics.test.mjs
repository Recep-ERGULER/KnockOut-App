// scripts/body-metrics.test.mjs
// Otomatik test (npm test): kütle indeksi, kilo girişi, hedef kilo ve haftalık değişim hesapları.
import assert from 'node:assert/strict';
import test from 'node:test';

const m = await import('../utils/bodyMetrics.js');

test('VKİ hesabı ve yetişkin aralık sınırları', () => {
  assert.equal(m.bodyMassIndex('175', '75'), 24.5);
  assert.equal(m.bodyMassIndex(180, '72,4'), 22.3);
  assert.equal(m.bodyMassIndex('', '75'), null);
  assert.equal(m.bodyMassIndex('175', ''), null);
  assert.equal(m.bodyMassIndex('50', '75'), null, 'gerçekçi olmayan sonuç gösterilmez');
  const id = bmi => m.bmiBand(bmi).id;
  assert.deepEqual([18.4, 18.5, 24.9, 25, 29.9, 30, 55].map(id), ['under', 'normal', 'normal', 'over', 'over', 'obese', 'obese']);
  assert.equal(m.bmiPosition(5), 0); assert.equal(m.bmiPosition(60), 1); assert.equal(m.bmiPosition(27.5), 0.5);
  assert.equal(m.isMinor('17'), true); assert.equal(m.isMinor('18'), false); assert.equal(m.isMinor(''), false);
});

test('boya göre normal aralığın iki ucu da "Normal" çıkar', () => {
  for (let height = 140; height <= 210; height++) {
    const range = m.healthyWeightRange(height);
    assert.equal(m.bmiBand(m.bodyMassIndex(height, range.min)).id, 'normal', `${height} alt`);
    assert.equal(m.bmiBand(m.bodyMassIndex(height, range.max)).id, 'normal', `${height} üst`);
  }
});

test('kilo girişi virgül ve noktayı kabul eder, aralık dışını reddeder', () => {
  assert.equal(m.parseBodyWeight('72,4'), 72.4); assert.equal(m.parseBodyWeight('72.4'), 72.4); assert.equal(m.parseBodyWeight('80'), 80);
  for (const bad of ['', '7', '29,9', '250,1', 'abc', '72,', null, undefined]) assert.equal(m.parseBodyWeight(bad), null, String(bad));
  assert.equal(m.cleanWeightInput('72.45'), '72,4'); assert.equal(m.cleanWeightInput('7a2,'), '72,'); assert.equal(m.cleanWeightInput('1234'), '123');
  assert.equal(m.formatChange(-1.24), '−1,2'); assert.equal(m.formatChange(0.5), '+0,5'); assert.equal(m.formatChange(0.01), '0');
});

test('kayıtlar tarihe göre sıralanır; silinen ve bozuk kayıtlar atılır', () => {
  const entries = m.weightEntries({ '2026-12-10': 79, '2026-12-01': 80, '2026-12-05': null, '2026-02-31': 70, x: 70, '2026-12-06': 900 });
  assert.deepEqual(entries.map(e => [e.day, e.kg]), [['2026-12-01', 80], ['2026-12-10', 79]]);
  assert.deepEqual(m.weightEntries(undefined), []);
  assert.equal(m.shiftDay('2026-03-01', -1), '2026-02-28'); assert.equal(m.shiftDay('2026-12-31', 1), '2027-01-01');
  assert.deepEqual(m.entriesInPeriod(entries, 7, '2026-12-12').map(e => e.day), ['2026-12-10']);
});

test('haftalık hız en az bir haftalık kayıt ister', () => {
  const near = (actual, expected) => assert.ok(Math.abs(actual - expected) < 1e-9, `${actual}`);
  assert.equal(m.weeklyTrend(m.weightEntries({ '2026-12-20': 80, '2026-12-23': 78 }), '2026-12-23'), null);
  near(m.weeklyTrend(m.weightEntries({ '2026-12-09': 80, '2026-12-16': 79.5, '2026-12-23': 79 }), '2026-12-23'), -0.5);
});

test('hedef ilerlemesi kilo vermede ve almada çalışır', () => {
  assert.deepEqual(m.targetProgress({ from: 90, current: 85, target: 80, trend: -0.5 }), { losing: true, remaining: 5, reached: false, percent: 50, weeks: 10 });
  assert.equal(m.targetProgress({ from: 60, current: 63, target: 66, trend: 0.5 }).percent, 50);
  assert.equal(m.targetProgress({ from: 90, current: 92, target: 80, trend: 0.5 }).percent, 0);
  assert.equal(m.targetProgress({ from: 90, current: 92, target: 80, trend: 0.5 }).weeks, null);
  const done = m.targetProgress({ from: 90, current: 79.5, target: 80 });
  assert.equal(done.reached, true); assert.equal(done.percent, 100);
});

test('hedef kilo sağlıklı aralığın altına indirilemez', () => {
  assert.match(m.targetError({ target: 50, current: 75, height: '175' }), /56,7 kg/);
  assert.equal(m.targetError({ target: 70, current: 75, height: '175' }), '');
  assert.equal(m.targetError({ target: 55, current: 50, height: '175' }), '', 'zayıf kişi kademeli kilo alma hedefi koyabilir');
  assert.notEqual(m.targetError({ target: null, current: 75, height: '175' }), '');
  assert.notEqual(m.targetError({ target: 75, current: 75, height: '175' }), '');
});

test('grafik ekseni bütün değerleri kapsar', () => {
  for (const [min, max] of [[80, 80], [79.4, 80.1], [70, 95], [40, 240]]) {
    const ticks = m.axisTicks(min, max);
    assert.ok(ticks[0] < min && ticks.at(-1) > max && ticks.length >= 3 && ticks.length <= 7, `${min}-${max}: ${ticks}`);
  }
});

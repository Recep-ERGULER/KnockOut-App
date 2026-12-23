// services/workoutLogic.js
// Antrenman kuralları (saf fonksiyonlar): tekrar/süre metinlerini çözme, sayaç durumları,
// taslaktan antrenman oluşturma, rekorları hesaplama ve program doğrulama. Testler doğrudan çağırır.
/** @typedef {import('./models').Draft} Draft */
/** @typedef {import('./models').Exercise} Exercise */
/** @typedef {import('./models').Profile} Profile */
/** @typedef {import('./models').SetRecord} SetRecord */
/** @typedef {import('./models').Workout} Workout */

/** "60 sn", "2 dk", "45" → saniye. Tanınmayan değer 0 döner. @param {string} value @returns {number} */
export function seconds(value) {
  const match = String(value ?? '').trim().match(/^(\d+)\s*(sn|saniye|dk|dakika)?$/i);
  return match ? Number(match[1]) * (/dk|dakika/i.test(match[2] || '') ? 60 : 1) : 0;
}
/**
 * Süreli hareketin bir setteki toplam süresi. "20 sn / taraf" iki taraf için 40 sn sayılır
 * (bir set iki tarafı da kapsar). Tanınmayan değer 0 döner.
 * @param {string} reps @returns {number}
 */
export function timedSeconds(reps) {
  const match = String(reps ?? '').trim().match(/^(\d+)\s*(sn|saniye|dk|dakika)(?:\s*\/\s*(taraf|bacak|kol))?$/i);
  if (!match) return 0;
  return Number(match[1]) * (/dk|dakika/i.test(match[2]) ? 60 : 1) * (match[3] ? 2 : 1);
}
/** Taraf başına süreli mi ("20 sn / taraf")? Yarısında taraf değiştirilir. @param {string} reps */
export function perSide(reps) {
  return /^\d+\s*(sn|saniye|dk|dakika)\s*\/\s*(taraf|bacak|kol)$/i.test(String(reps ?? '').trim());
}
/** Mesafeli hareket ("30 m"): tekrar sorulmaz, set tamamlanınca 1 sayılır. @param {string} reps @returns {number} metre */
export function distanceMeters(reps) {
  const match = String(reps ?? '').trim().match(/^(\d+)\s*m$/i);
  return match ? Number(match[1]) : 0;
}
/** @param {Exercise} exercise @returns {number} */
export function roundSeconds(exercise) {
  const value = exercise.workSeconds || timedSeconds(exercise.reps) || seconds(exercise.reps);
  return /sn|saniye|dk|dakika/i.test(exercise.reps) || exercise.trackingType === 'round' ? value : 0;
}
/** "8–12", "5", "6–8 / taraf" → ilk sayı; mesafede ("30 m") ve yoksa 0. @param {string} reps @returns {number} */
export function targetReps(reps) {
  if (distanceMeters(reps)) return 0;
  const match = String(reps ?? '').match(/\d+/);
  return match ? Number(match[0]) : 0;
}
/**
 * Özel programda kabul edilen tekrar yazımı: "10", "8–12", "6–8 / taraf", "8–10 / bacak", "30 m".
 * @param {string} reps @returns {boolean}
 */
export function validRepsText(reps) {
  const text = String(reps ?? '').trim();
  const distance = text.match(/^(\d+)\s*m$/i);
  if (distance) return Number(distance[1]) >= 1 && Number(distance[1]) <= 1000;
  const match = text.match(/^(\d+)(?:\s*[–-]\s*(\d+))?(?:\s*\/\s*(taraf|bacak|kol))?$/i);
  if (!match) return false;
  const low = Number(match[1]), high = match[2] ? Number(match[2]) : low;
  return low >= 1 && high <= 200 && low <= high;
}
/** @param {Draft} draft @param {number} now @returns {number} */
export function elapsed(draft, now) {
  return draft.elapsed + Math.max(0, ((draft.pausedAt ?? now) - draft.startedAt) / 1000);
}
/** @param {Draft} draft @param {number} now @returns {number} */
export function remaining(draft, now) {
  return Math.max(0, draft.phaseSeconds - Math.floor(((draft.pausedAt ?? now) - draft.phaseStartedAt) / 1000));
}
/** @param {Draft} draft @param {number} now @returns {Draft} */
export function pause(draft, now) {
  return draft.pausedAt === null ? { ...draft, pausedAt: now } : draft;
}
/** @param {Draft} draft @param {number} now @returns {Draft} */
export function resume(draft, now) {
  if (draft.pausedAt === null) return draft;
  const gap = now - draft.pausedAt;
  return { ...draft, pausedAt: null, startedAt: draft.startedAt + gap, phaseStartedAt: draft.phaseStartedAt + gap };
}
/** @param {Draft} draft @param {number} now @param {SetRecord} [record] @returns {Draft} */
export function advance(draft, now, record) {
  const next = { ...draft, phaseStartedAt: now, pausedAt: null, sets: record ? [...draft.sets, record] : draft.sets };
  const ex = draft.program.exercises[draft.index];
  if (draft.phase === 'prepare') return { ...next, phase: 'exercise', phaseSeconds: roundSeconds(ex) };
  if (draft.phase === 'exercise') {
    const last = draft.index === draft.program.exercises.length - 1 && draft.set >= ex.sets;
    if (last) return { ...next, phase: 'finished', elapsed: elapsed(draft, now), startedAt: now, pausedAt: now };
    return { ...next, phase: 'rest', phaseSeconds: seconds(ex.rest) };
  }
  if (draft.phase === 'rest') {
    const index = draft.set < ex.sets ? draft.index : draft.index + 1;
    return { ...next, index, set: index === draft.index ? draft.set + 1 : 1,
      phase: 'exercise', phaseSeconds: roundSeconds(draft.program.exercises[index]) };
  }
  return draft;
}
/** @param {Draft} draft @param {number} now @returns {Workout} */
export function workoutFromDraft(draft, now) {
  /** @type {Object<string, number>} */
  const weights = {};
  for (const set of draft.sets) if (set.weight > 0) weights[set.name] = Math.max(weights[set.name] || 0, set.weight);
  return { id: draft.id, date: new Date(now).toISOString(), categoryId: draft.program.id,
    categoryTitle: draft.program.title, duration: Math.floor(elapsed(draft, now)), weights, sets: draft.sets };
}
/**
 * Rekorları ve toplamları antrenmanlardan yeniden hesaplar.
 * Elle girilen rekor, o hareket için girildiği ana kadarki antrenmanların yerine geçer;
 * sonraki antrenmanlar yine rekoru yükseltebilir. 0 değeri rekoru kaldırır.
 * Kişisel rekor (prs) bitiş ekranındaki "Günün Rekorları" değerlerini de sayar. Liderlik
 * tablosunun kullandığı workoutPrs ise yalnızca tekrarıyla kaydedilen setlerin ağırlığından gelir.
 * @param {Profile} profile @param {Workout[]} workouts @returns {Profile}
 */
export function deriveProfile(profile, workouts) {
  /** @type {Object<string, number>} */
  const prs = { ...profile.manualPrs };
  // Yalnızca antrenmanlarda kaydedilen rekorlar: liderlik tablosu bunları kullanır.
  /** @type {Object<string, number>} */
  const workoutPrs = {};
  const resets = profile.prResetAt || {};
  let totalWorkouts = 0, totalWeight = 0;
  for (const workout of workouts) {
    if (workout.deleted) continue;
    totalWorkouts++;
    const time = Date.parse(workout.date);
    /** @param {string} name */
    const countsFor = name => {
      const reset = Date.parse(resets[name] || '');
      return !(Number.isFinite(reset) && !(time > reset));
    };
    for (const [name, value] of Object.entries(workout.weights || {})) {
      if (!countsFor(name)) continue;
      const kg = Number(value);
      if (Number.isFinite(kg) && kg > 0 && kg <= 600) prs[name] = Math.max(prs[name] || 0, kg);
    }
    for (const set of workout.sets || []) {
      const volume = Number(set?.weight) * Number(set?.reps);
      if (Number.isFinite(volume) && volume > 0) totalWeight += volume;
      // Tablo rekoru: tekrarıyla kaydedilmiş ağırlıklı set (raunt ve boş set sayılmaz).
      const kg = Number(set?.weight);
      if (set?.type === 'round' || typeof set?.name !== 'string' || !(Number(set?.reps) >= 1)) continue;
      if (!(Number.isFinite(kg) && kg > 0 && kg <= 600) || !countsFor(set.name)) continue;
      workoutPrs[set.name] = Math.max(workoutPrs[set.name] || 0, kg);
      prs[set.name] = Math.max(prs[set.name] || 0, kg);
    }
  }
  for (const name of Object.keys(prs)) if (!(prs[name] > 0)) delete prs[name];
  return { ...profile, prs, workoutPrs, stats: { totalWorkouts, totalWeight } };
}
/** Kullanıcının oluşturduğu programın sıkı doğrulaması. @param {{ title?: string, exercises?: Exercise[] }} program @returns {boolean} */
export function validProgram(program) {
  return !!program.title?.trim() && program.title.length <= 100 && !!program.exercises?.length && program.exercises.length <= 50 && program.exercises.every(ex =>
    !!ex.name.trim() && Number.isInteger(ex.sets) && ex.sets >= 1 && ex.sets <= 30 &&
    (roundSeconds(ex) > 0 ? roundSeconds(ex) <= 3600 : validRepsText(ex.reps)) &&
    seconds(ex.rest) >= 0 && /^\d+\s*(sn|dk|saniye|dakika)?$/i.test(ex.rest.trim()) && seconds(ex.rest) <= 1800);
}
/**
 * Başlatılacak bir programın (hazır veya kayıtlı) çalışma zamanı kontrolü.
 * Hazır programların "6–8 / taraf" gibi serbest tekrar metinlerine izin verir.
 * @param {unknown} program @returns {boolean}
 */
export function runnableProgram(program) {
  const p = /** @type {{ id?: unknown, title?: unknown, exercises?: unknown }} */ (program);
  return !!p && typeof p.id === 'string' && typeof p.title === 'string' && Array.isArray(p.exercises)
    && p.exercises.length >= 1 && p.exercises.length <= 50
    && p.exercises.every(ex => !!ex && typeof ex.name === 'string' && !!ex.name.trim()
      && Number.isInteger(Number(ex.sets)) && Number(ex.sets) >= 1 && Number(ex.sets) <= 30
      && typeof ex.reps === 'string' && typeof ex.rest === 'string');
}

// services/onboardingProfile.js
// Tanıtımda girilen isim, boy, kilo ve yaşı yeni açılan hesabın (misafir veya kayıt) profiline yazar.
// Cevaplar tek kullanımlıktır: uygulandıktan sonra silinir. Böylece aynı cihazda sonradan açılan
// başka bir hesaba eski cevaplar geçmez. Profilde dolu olan alanlara dokunulmaz.
// Günler, sakatlık bölgeleri ve önerilen programlar hesaba özel plan olarak yalnızca cihazda saklanır.
import AsyncStorage from '@react-native-async-storage/async-storage';
import { buildPlan, ONBOARDING_ANSWERS_TTL_MS, ONBOARDING_KEY } from '../utils/onboardingPlan';
import { getAccount, saveProfile } from './localStore';
import { loadPlan, savePlan } from './plan';

/**
 * Kaydedilen cevaplar hâlâ geçerliyse döndürür (24 saatten eski olanlar sayılmaz).
 * @param {string | null} raw @param {number} [now]
 */
export function freshAnswers(raw, now = Date.now()) {
  if (!raw) return null;
  try {
    const saved = JSON.parse(raw);
    const at = Date.parse(saved?.at);
    if (!Number.isFinite(at) || now - at > ONBOARDING_ANSWERS_TTL_MS || at - now > 60_000) return null;
    return saved?.answers && typeof saved.answers === 'object' ? saved.answers : null;
  } catch {
    return null;
  }
}

/** Bekleyen tanıtım cevaplarını atar (var olan hesaba girişte ve çıkışta). */
export function discardOnboardingAnswers() {
  return AsyncStorage.removeItem(ONBOARDING_KEY).catch(() => {});
}

/** @param {string} uid */
export async function applyOnboardingToProfile(uid) {
  try {
    const answers = freshAnswers(await AsyncStorage.getItem(ONBOARDING_KEY));
    if (!answers) return;
    const profile = (await getAccount(uid)).profile || {};
    /** @type {Record<string, string>} */
    const patch = {};
    const fill = (/** @type {string} */ key, /** @type {unknown} */ value) => {
      const text = typeof value === 'string' ? value.trim() : '';
      if (text && !profile[/** @type {keyof typeof profile} */ (key)]) patch[key] = text;
    };
    fill('displayName', answers.name);
    fill('height', answers.height);
    fill('weight', answers.weight);
    fill('age', answers.age);
    if (Object.keys(patch).length) await saveProfile(uid, patch);
    if (!(await loadPlan(uid))) {
      const plan = buildPlan(answers);
      await savePlan(uid, { weekDays: plan.weekDays, limits: plan.limits, programIds: plan.programIds, level: plan.level, goalLabel: plan.goalLabel });
    }
  } catch (error) {
    console.warn('Tanıtım bilgileri profile aktarılamadı:', error);
  } finally {
    // Başarılı da olsa başarısız da olsa cevaplar bir kez kullanılır.
    await discardOnboardingAnswers();
  }
}

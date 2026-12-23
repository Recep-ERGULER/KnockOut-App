// services/onboardingProfile.js
// Tanıtımda girilen isim, boy, kilo ve yaşı yeni açılan hesabın (misafir veya kayıt) profiline yazar.
// Yalnızca yeni hesaplarda çağrılır; var olan bir hesaba giriş yapıldığında profil ezilmez.
// Profilde dolu olan alanlara da dokunulmaz.
import AsyncStorage from '@react-native-async-storage/async-storage';
import { ONBOARDING_KEY } from '../utils/onboardingPlan';
import { getAccount, saveProfile } from './localStore';

/** @param {string} uid */
export async function applyOnboardingToProfile(uid) {
  try {
    const raw = await AsyncStorage.getItem(ONBOARDING_KEY);
    if (!raw) return;
    const saved = JSON.parse(raw);
    const answers = saved?.answers || {};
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
  } catch (error) {
    console.warn('Tanıtım bilgileri profile aktarılamadı:', error);
  }
}

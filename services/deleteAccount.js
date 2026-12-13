// services/deleteAccount.js
// Hesabı kalıcı olarak siler: buluttaki bütün kayıtlar, liderlik tablosu girişi, bu cihazdaki
// veriler ve Firebase hesabı. App Store ve Google Play, hesap açtıran uygulamalarda bunu ister.
import AsyncStorage from '@react-native-async-storage/async-storage';
import { deleteUser, EmailAuthProvider, reauthenticateWithCredential, signOut } from 'firebase/auth';
import { collection, doc, getDocs, writeBatch } from 'firebase/firestore';
import { auth, db } from '../firebaseConfig';
import { ONBOARDING_KEY, ONBOARDING_SEEN_KEY } from '../utils/onboardingPlan';
import { LEADERBOARD_KEYS } from '../utils/leaderboard';
import { deleteLocalAccount } from './persistence';
import { clearPlanCache, planKey } from './plan';

/** @param {string} uid */
async function deleteCloudData(uid) {
  const root = doc(db, 'users', uid);
  const [workouts, programs] = await Promise.all([getDocs(collection(root, 'workouts')), getDocs(collection(root, 'programs'))]);
  const refs = [...workouts.docs.map(d => d.ref), ...programs.docs.map(d => d.ref), doc(db, 'leaderboard', uid), root];
  // Bir toplu işlem en fazla 500 işlem alır.
  for (let i = 0; i < refs.length; i += 450) {
    const batch = writeBatch(db);
    refs.slice(i, i + 450).forEach(ref => batch.delete(ref));
    await batch.commit();
  }
}

/** @param {string} uid @param {boolean} keepOnboarding true: "Ringe dön" ekranı kalsın (misafir çıkışı) */
async function deleteDeviceData(uid, keepOnboarding) {
  await deleteLocalAccount(uid).catch(() => {});
  await AsyncStorage.multiRemove([
    ONBOARDING_KEY, ...(keepOnboarding ? [] : [ONBOARDING_SEEN_KEY]), `@custom_workouts_${uid}`, `@blocked_${uid}`, planKey(uid),
    ...LEADERBOARD_KEYS.map(key => `@leaderboard_${uid}_${key}`),
  ]).catch(() => {});
  await clearPlanCache(uid);
}

/**
 * @param {{ password?: string, keepOnboarding?: boolean }} options E-postalı hesapta güvenlik için şifre tekrar istenir.
 *   keepOnboarding: misafir çıkışında tanıtım tekrar gösterilmez.
 * @returns {Promise<void>} Hata kodu `code` alanında: auth/wrong-password, auth/invalid-credential,
 *   auth/network-request-failed, permission-denied ...
 */
export async function deleteAccountEverywhere({ password, keepOnboarding = false } = {}) {
  const user = auth.currentUser;
  if (!user) throw Object.assign(new Error('Oturum yok.'), { code: 'no-user' });
  const uid = user.uid;
  // 1) E-postalı hesapta önce şifreyi doğrula; Firebase silme için yakın zamanda giriş ister.
  if (!user.isAnonymous && user.email) {
    await reauthenticateWithCredential(user, EmailAuthProvider.credential(user.email, password || ''));
  }
  // 2) Buluttaki kayıtlar (kurallar izin vermezse burada durur, hiçbir şey silinmemiş olur).
  await deleteCloudData(uid);
  // 3) Firebase hesabı. Misafir hesap yeniden doğrulanamaz; silinemezse verisi zaten silindiği için oturum kapatılır.
  try { await deleteUser(user); }
  catch (error) {
    if (!user.isAnonymous) throw error;
    await signOut(auth).catch(() => {});
  }
  // 4) Bu cihazdaki kayıtlar ve tanıtım cevapları.
  await deleteDeviceData(uid, keepOnboarding);
}

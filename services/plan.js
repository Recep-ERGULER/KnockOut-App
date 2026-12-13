// services/plan.js
// Kişisel antrenman planı (günler, sakatlık bölgeleri, önerilen programlar).
// Sağlık bilgisine yakın olduğu için yalnızca bu cihazda, hesaba özel anahtarda tutulur;
// buluta gönderilmez. Hesap silinince deleteAccount.js bu anahtarı da siler.
import AsyncStorage from '@react-native-async-storage/async-storage';
import { useEffect, useState } from 'react';
import { normalizePlan } from '../utils/planLogic';

/** @typedef {import('../utils/planLogic').StoredPlan} StoredPlan */

/** @param {string} uid */
export const planKey = uid => `@plan_${uid}`;

/** @type {Map<string, StoredPlan | null>} */
const cache = new Map();
/** @type {Set<(uid: string) => void>} */
const listeners = new Set();

/** @param {string} uid @returns {Promise<StoredPlan | null>} */
export async function loadPlan(uid) {
  if (!uid) return null;
  if (cache.has(uid)) return cache.get(uid) ?? null;
  let plan = null;
  try { plan = normalizePlan(JSON.parse((await AsyncStorage.getItem(planKey(uid))) || 'null')); }
  catch { plan = null; }
  cache.set(uid, plan);
  return plan;
}

/** @param {string} uid @param {Partial<StoredPlan>} value */
export async function savePlan(uid, value) {
  const plan = normalizePlan({ ...value, updatedAt: new Date().toISOString() });
  if (!uid || !plan) throw new Error('Plan kaydedilemedi.');
  await AsyncStorage.setItem(planKey(uid), JSON.stringify(plan));
  cache.set(uid, plan);
  listeners.forEach(listener => listener(uid));
  return plan;
}

/** Hesap silinirken ve misafir çıkışında çağrılır. @param {string} uid */
export async function clearPlanCache(uid) {
  cache.delete(uid);
  listeners.forEach(listener => listener(uid));
}

/**
 * Ekranlar için: hesabın planı ve yüklenip yüklenmediği. Plan değişince bütün ekranlar güncellenir.
 * @param {string | undefined} uid
 */
export function usePlan(uid) {
  const [state, setState] = useState(/** @type {{ uid?: string, plan: StoredPlan | null, ready: boolean }} */ ({ plan: null, ready: false }));
  useEffect(() => {
    let alive = true;
    if (!uid) return undefined;
    const refresh = () => { loadPlan(uid).then(plan => { if (alive) setState({ uid, plan, ready: true }); }); };
    refresh();
    const listener = (/** @type {string} */ changed) => { if (changed === uid) refresh(); };
    listeners.add(listener);
    return () => { alive = false; listeners.delete(listener); };
  }, [uid]);
  return state.uid === uid ? state : { plan: null, ready: false };
}

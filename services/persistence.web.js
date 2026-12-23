// services/persistence.web.js
// Web sürümünde kalıcı kayıt: persistence.js ile aynı fonksiyonlar, SQLite yerine AsyncStorage (tarayıcı deposu).
import AsyncStorage from '@react-native-async-storage/async-storage';
/** @param {string} uid @returns {Promise<string | null>} */
export function readAccount(uid) { return AsyncStorage.getItem(`@knockout_v2_${uid}`); }
/** @param {string} uid @param {string} payload @returns {Promise<void>} */
export function writeAccount(uid, payload) { return AsyncStorage.setItem(`@knockout_v2_${uid}`, payload); }
/** @param {string} uid @returns {Promise<string | null>} */
export function readDraft(uid) { return AsyncStorage.getItem(`@knockout_v2_draft_${uid}`); }
/** @param {string} uid @param {string | null} payload null taslağı siler @returns {Promise<void>} */
export function writeDraft(uid, payload) {
  return payload === null ? AsyncStorage.removeItem(`@knockout_v2_draft_${uid}`) : AsyncStorage.setItem(`@knockout_v2_draft_${uid}`, payload);
}
/** @param {string} uid @returns {Promise<void>} */
export function deleteLocalAccount(uid) { return AsyncStorage.multiRemove([`@knockout_v2_${uid}`, `@knockout_v2_draft_${uid}`]); }

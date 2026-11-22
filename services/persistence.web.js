import AsyncStorage from '@react-native-async-storage/async-storage';
/** @param {string} uid @returns {Promise<string | null>} */
export function readAccount(uid) { return AsyncStorage.getItem(`@knockout_v2_${uid}`); }
/** @param {string} uid @param {string} payload @returns {Promise<void>} */
export function writeAccount(uid, payload) { return AsyncStorage.setItem(`@knockout_v2_${uid}`, payload); }

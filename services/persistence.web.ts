import AsyncStorage from '@react-native-async-storage/async-storage';
export function readAccount(uid: string) { return AsyncStorage.getItem(`@knockout_v2_${uid}`); }
export function writeAccount(uid: string, payload: string) { return AsyncStorage.setItem(`@knockout_v2_${uid}`, payload); }

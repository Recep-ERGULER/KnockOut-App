// firebaseConfig.js
// Firebase bağlantısı. Ayarları .env dosyasındaki EXPO_PUBLIC_ değişkenlerinden okur (anahtar koda yazılmaz),
// oturum (auth) ve Firestore veritabanı (db) nesnelerini dışa aktarır.
import AsyncStorage from '@react-native-async-storage/async-storage';
import { getApp, getApps, initializeApp } from 'firebase/app';
import { getAuth, getReactNativePersistence, initializeAuth } from 'firebase/auth';
import { getFirestore } from 'firebase/firestore';
import { Platform } from 'react-native';

// Firebase proje ayarları; değerler .env dosyasından gelir.
const firebaseConfig = {
  apiKey: process.env.EXPO_PUBLIC_FIREBASE_API_KEY,
  authDomain: process.env.EXPO_PUBLIC_FIREBASE_AUTH_DOMAIN,
  projectId: process.env.EXPO_PUBLIC_FIREBASE_PROJECT_ID,
  storageBucket: process.env.EXPO_PUBLIC_FIREBASE_STORAGE_BUCKET,
  messagingSenderId: process.env.EXPO_PUBLIC_FIREBASE_MESSAGING_SENDER_ID,
  appId: process.env.EXPO_PUBLIC_FIREBASE_APP_ID
};

// Eksik ayar varsa uygulama açılmadan anlaşılır bir hata verir.
const missing = Object.entries(firebaseConfig).filter(([, value]) => !value).map(([key]) => key);
if (missing.length) {
  throw new Error(`Firebase ayarları eksik (${missing.join(', ')}). .env.example dosyasını .env olarak kopyalayıp doldur.`);
}

// GÜVENLİK MEKANİZMASI: Eğer uygulama zaten başlatılmışsa onu kullan, yoksa yenisini başlat.
let app;
if (!getApps().length) {
  app = initializeApp(firebaseConfig);
} else {
  app = getApp();
}

// Oturumu başlatır: telefonda oturum AsyncStorage ile saklanır, uygulama kapanıp açılınca giriş korunur.
function initializeSession() {
  if (Platform.OS === 'web') return getAuth(app);
  try { return initializeAuth(app, { persistence: getReactNativePersistence(AsyncStorage) }); }
  catch (error) {
    if (error.code === 'auth/already-initialized') return getAuth(app);
    throw error;
  }
}
// Diğer dosyaların kullandığı oturum ve veritabanı nesneleri.
export const auth = initializeSession();
export const db = getFirestore(app);

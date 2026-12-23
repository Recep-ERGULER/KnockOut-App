// components/AccountProvider.js
// Oturum ve hesap bilgisini bütün uygulamaya dağıtan sağlayıcı (React Context).
// Firebase oturumunu dinler, cihazdaki hesap verisini yükler, internet gelince buluta eşitler.
// Ekranlar bu bilgilere useAccount() hook'u ile ulaşır.
import * as Network from 'expo-network';
import { onAuthStateChanged, onIdTokenChanged, signOut } from 'firebase/auth';
import { createContext, useCallback, useContext, useEffect, useState } from 'react';
import { AppState } from 'react-native';
import { auth } from '../firebaseConfig';
import { getAccount, initializeLocal, subscribeLocal } from '../services/localStore';
import { syncAccount } from '../services/sync';

/** @typedef {import('firebase/auth').User} User */
/** @typedef {import('../services/models').Account} Account */
/**
 * @typedef {Object} AccountContextValue
 * @property {User | null} user
 * @property {Account | null} account
 * @property {boolean} ready
 * @property {boolean} syncing
 * @property {string} syncError
 * @property {() => Promise<boolean>} retrySync true: aktarım başarılı
 * @property {string} localError
 * @property {boolean} isGuest Anonim (misafir) oturum
 * @property {() => void} refreshUser Misafir hesaba bağlandıktan sonra ekranları yeniler
 * @property {boolean} needsVerification E-postalı hesap ama e-posta henüz doğrulanmadı
 * @property {() => Promise<boolean>} checkVerification Kullanıcıyı yeniler; true: e-posta doğrulandı
 */

/** @type {import('react').Context<AccountContextValue | null>} */
const Context = createContext(null);
const FIRST_CHECK_MS = 15000;
const MAX_DELAY_MS = 300000;
// Bağlantı geri gelince biraz bekle: DNS ve giriş sayfalı ağlar (otel, okul Wi-Fi) buna ihtiyaç duyar.
const RECONNECT_DELAY_MS = 1500;

/** @param {{ isConnected?: boolean, isInternetReachable?: boolean } | null | undefined} state */

const isOnline = state => state?.isConnected !== false;

/** @param {{ children: import('react').ReactNode }} props */
export function AccountProvider({ children }) {
  const [user, setUser] = useState(/** @type {User | null} */ (null));
  const [ready, setReady] = useState(false);
  const [loaded, setLoaded] = useState(/** @type {{ uid: string, account: Account } | null} */ (null));
  const [localError, setLocalError] = useState('');
  const [syncError, setSyncError] = useState('');
  const [syncing, setSyncing] = useState(false);
  useEffect(() => onAuthStateChanged(auth, current => { setUser(current); setReady(true); }), []);
  // Misafir hesaba bağlandığında Firebase aynı User nesnesini değiştirir; onAuthStateChanged
  // tetiklenmez. Token değişince sayaç artırılır, isGuest ve e-posta yeniden okunur.
  const [, setAuthVersion] = useState(0);
  const refreshUser = useCallback(() => setAuthVersion(v => v + 1), []);
  useEffect(() => onIdTokenChanged(auth, () => refreshUser()), [refreshUser]);
  const isGuest = !!user?.isAnonymous;
  const needsVerification = !!user && !user.isAnonymous && !user.emailVerified;
  // Doğrulama bağlantısına tıklandıktan sonra: kullanıcıyı yenile ve token'ı zorla yenile ki
  // Firestore kuralları da email_verified=true görsün.
  const checkVerification = useCallback(async () => {
    const current = auth.currentUser;
    if (!current) return false;
    try { await current.reload(); if (current.emailVerified) await current.getIdToken(true); } catch { /* çevrimdışı olabilir */ }
    refreshUser();
    return !!auth.currentUser?.emailVerified;
  }, [refreshUser]);
  // Hesap Firebase Console'dan silinir ya da devre dışı bırakılırsa Firebase oturumu hemen kapatmaz;
  // eski token en fazla 1 saat geçerli kalır. Açılışta ve uygulama her öne geldiğinde hesabı
  // sunucuya sorarız; hesap yoksa oturum kapatılır ve kullanıcı karşılama ekranına döner.
  // İnternet yoksa hiçbir şey yapılmaz.
  const signedInUid = user?.uid;
  // Hesabın sunucuda hâlâ var olup olmadığını kontrol eder (yukarıdaki açıklama).
  useEffect(() => {
    if (!signedInUid) return;
    const verifyAccount = async () => {
      const current = auth.currentUser;
      if (!current || current.uid !== signedInUid) return;
      try { await current.reload(); }
      catch (error) {
        const code = /** @type {{ code?: string }} */ (error).code;
        if (code === 'auth/user-not-found' || code === 'auth/user-disabled' || code === 'auth/user-token-expired' || code === 'auth/invalid-user-token')
          await signOut(auth).catch(() => {});
      }
    };
    void verifyAccount();
    const sub = AppState.addEventListener('change', value => { if (value === 'active') void verifyAccount(); });
    return () => sub.remove();
  }, [signedInUid]);
  
  // E-posta doğrulaması bekleniyorsa, uygulama öne gelince doğrulanıp doğrulanmadığına bakılır.
  useEffect(() => {
    if (!needsVerification) return;
    const sub = AppState.addEventListener('change', value => { if (value === 'active') void checkVerification(); });
    return () => sub.remove();
  }, [needsVerification, checkVerification]);
  const uid = user?.uid;
  const account = loaded?.uid === uid ? loaded?.account ?? null : null;
  const retrySync = useCallback(async () => {
    if (!uid) return false;
    setSyncing(true);
    let ok = false;
    try {
      await syncAccount(uid);
      ok = true;
    } catch (error) {
      if (auth.currentUser?.uid === uid) {
        const code = /** @type {{ code?: string }} */ (error).code;
        setSyncError(code === 'permission-denied' ? 'Bulut erişimi reddedildi. Verilerin bu cihazda kayıtlı.' : 'Buluta aktarım bekliyor. Verilerin bu cihazda kayıtlı.');
      }
    }
    setSyncing(false);
    if (ok && auth.currentUser?.uid === uid) setSyncError('');
    return ok;
  }, [uid]);
  // Kullanıcı değişince cihazdaki hesap verisini yükler; yerel veri değişince yeniden okur.
  useEffect(() => {
    let alive = true;
    const refresh = async () => {
      if (!uid) { setLoaded(null); return; }
      try { const next = await getAccount(uid); if (alive) { setLoaded({ uid, account: next }); setLocalError(''); } }
      catch { if (alive) setLocalError('Cihazdaki kayıtlar açılamadı. Uygulamayı yeniden aç; uygulama verilerini silme.'); }
    };
    const unsubscribe = subscribeLocal(() => { void refresh(); });
    if (uid) initializeLocal(uid, user?.email).then(refresh).then(() => { if (alive) void retrySync(); }).catch(() => {
      if (alive) setLocalError('Eski veriler okunamadı. Orijinal kayıtlar korunuyor.');
    });
    else void refresh();
    return () => { alive = false; unsubscribe(); };
  }, [uid, user?.email, retrySync]);
  // Arka plan eşitlemesi: hata olursa giderek artan aralıklarla yeniden dener.
  useEffect(() => {
    if (!uid) return;
    let failures = 0;
    let online = true;
    /** @type {ReturnType<typeof setTimeout> | undefined} */
    let timeout;
    /** @type {ReturnType<typeof setTimeout> | undefined} */
    let reconnectTimer;
    let alive = true;
    const pendingWork = async () => {
      const state = await getAccount(uid).catch(() => null);
      return !!state && (state.pending.length > 0 || !state.cloudReady);
    };
    const attempt = async () => {
      if (!online || AppState.currentState !== 'active') return;
      if (await pendingWork()) failures = (await retrySync()) ? 0 : Math.min(failures + 1, 4);
      else failures = 0;
    };
    const loop = async () => {
      await attempt();
      if (alive) timeout = setTimeout(loop, Math.min(MAX_DELAY_MS, FIRST_CHECK_MS * 2 ** failures));
    };
    timeout = setTimeout(loop, FIRST_CHECK_MS);
    const appState = AppState.addEventListener('change', value => { if (value === 'active' && online) void retrySync(); });
    void Network.getNetworkStateAsync().then(state => { online = isOnline(state); }).catch(() => {});
    const network = Network.addNetworkStateListener(state => {
      const wasOnline = online;
      online = isOnline(state);
      if (!wasOnline && online) {
        // İnternet geri geldi: bekleme süresini sıfırla ve hemen gönder.
        failures = 0;
        clearTimeout(reconnectTimer);
        reconnectTimer = setTimeout(() => { if (alive) void attempt(); }, RECONNECT_DELAY_MS);
      }
    });
    return () => { alive = false; clearTimeout(timeout); clearTimeout(reconnectTimer); appState.remove(); network.remove(); };
  }, [uid, retrySync]);
  return <Context.Provider value={{ user, account, ready, syncing, syncError, retrySync, localError, isGuest, refreshUser, needsVerification, checkVerification }}>{children}</Context.Provider>;
}
/** @returns {AccountContextValue} */
export function useAccount() {
  const value = useContext(Context);
  if (!value) throw new Error('AccountProvider gerekli.');
  return value;
}

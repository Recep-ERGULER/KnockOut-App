import { onAuthStateChanged, onIdTokenChanged, signOut } from 'firebase/auth';
import { createContext, useCallback, useContext, useEffect, useState } from 'react';
import { AppState } from 'react-native';
import * as Network from 'expo-network';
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
// Wait a moment after the connection returns: DNS and captive portals often need it.
const RECONNECT_DELAY_MS = 1500;

/** @param {{ isConnected?: boolean, isInternetReachable?: boolean } | null | undefined} state */
// isInternetReachable kullanılmaz: Android'de internet varken de false dönebiliyor ve eşitlemeyi durduruyordu.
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
  // Uygulama öne geldiğinde (ör. e-postadaki bağlantıdan dönünce) kendiliğinden kontrol et.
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
    // No `finally`: React Compiler skips functions that use it, and this provider
    // re-renders every screen that reads the account.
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
  useEffect(() => {
    if (!uid) return;
    // Sync triggers: the connection coming back (immediately), the app returning to the
    // foreground, and a fallback loop while something is waiting. The loop backs off after
    // failures (15 s → 5 min) and sleeps while the phone is known to be offline.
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
        // Back online: forget the backoff and upload right away.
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

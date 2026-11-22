import { onAuthStateChanged } from 'firebase/auth';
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
 */

/** @type {import('react').Context<AccountContextValue | null>} */
const Context = createContext(null);
const FIRST_CHECK_MS = 15000;
const MAX_DELAY_MS = 300000;

/** @param {{ children: import('react').ReactNode }} props */
export function AccountProvider({ children }) {
  const [user, setUser] = useState(/** @type {User | null} */ (null));
  const [ready, setReady] = useState(false);
  const [loaded, setLoaded] = useState(/** @type {{ uid: string, account: Account } | null} */ (null));
  const [localError, setLocalError] = useState('');
  const [syncError, setSyncError] = useState('');
  const [syncing, setSyncing] = useState(false);
  useEffect(() => onAuthStateChanged(auth, current => { setUser(current); setReady(true); }), []);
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
    // Retry only while something is waiting for the cloud. Back off after failures
    // (15 s → 5 min) and return to the base interval after a success.
    let failures = 0;
    /** @type {ReturnType<typeof setTimeout> | undefined} */
    let timeout;
    let alive = true;
    const loop = async () => {
      if (AppState.currentState === 'active') {
        const state = await getAccount(uid).catch(() => null);
        if (state && (state.pending.length || !state.cloudReady)) {
          failures = (await retrySync()) ? 0 : Math.min(failures + 1, 4);
        } else failures = 0;
      }
      if (alive) timeout = setTimeout(loop, Math.min(MAX_DELAY_MS, FIRST_CHECK_MS * 2 ** failures));
    };
    timeout = setTimeout(loop, FIRST_CHECK_MS);
    const sub = AppState.addEventListener('change', value => { if (value === 'active') void retrySync(); });
    return () => { alive = false; clearTimeout(timeout); sub.remove(); };
  }, [uid, retrySync]);
  return <Context.Provider value={{ user, account, ready, syncing, syncError, retrySync, localError }}>{children}</Context.Provider>;
}
/** @returns {AccountContextValue} */
export function useAccount() {
  const value = useContext(Context);
  if (!value) throw new Error('AccountProvider gerekli.');
  return value;
}

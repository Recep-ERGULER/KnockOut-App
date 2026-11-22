import { onAuthStateChanged, type User } from 'firebase/auth';
import { createContext, useCallback, useContext, useEffect, useState, type ReactNode } from 'react';
import { AppState } from 'react-native';
import { auth } from '../firebaseConfig';
import { getAccount, initializeLocal, subscribeLocal } from '../services/localStore';
import { syncAccount } from '../services/sync';
import type { Account } from '../services/models';

type AccountContext = { user: User | null; account: Account | null; ready: boolean;
  syncing: boolean; syncError: string; retrySync: () => Promise<void>; localError: string };
const Context = createContext<AccountContext | null>(null);
export function AccountProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<User | null>(null);
  const [ready, setReady] = useState(false);
  const [loaded, setLoaded] = useState<{ uid: string; account: Account } | null>(null);
  const [localError, setLocalError] = useState('');
  const [syncError, setSyncError] = useState('');
  const [syncing, setSyncing] = useState(false);
  useEffect(() => onAuthStateChanged(auth, current => { setUser(current); setReady(true); }), []);
  const uid = user?.uid;
  const account = loaded?.uid === uid ? loaded?.account ?? null : null;
  const retrySync = useCallback(async () => {
    if (!uid) return;
    setSyncing(true);
    try { await syncAccount(uid); if (auth.currentUser?.uid === uid) setSyncError(''); }
    catch (error) {
      if (auth.currentUser?.uid === uid) {
        const code = (error as { code?: string }).code;
        setSyncError(code === 'permission-denied' ? 'Bulut erişimi reddedildi. Verilerin bu cihazda kayıtlı.' : 'Buluta aktarım bekliyor. Verilerin bu cihazda kayıtlı.');
      }
    } finally { setSyncing(false); }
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
    let failures = 0;
    let timeout: ReturnType<typeof setTimeout>;
    let alive = true;
    const loop = async () => {
      if (AppState.currentState === 'active') {
        const state = await getAccount(uid).catch(() => null);
        if (state && (state.pending.length || !state.cloudReady || failures > 0)) {
          await retrySync(); failures = Math.min(failures + 1, 4);
        } else failures = 0;
      }
      if (alive) timeout = setTimeout(loop, Math.min(300000, 15000 * 2 ** failures));
    };
    timeout = setTimeout(loop, 15000);
    const sub = AppState.addEventListener('change', value => { if (value === 'active') void retrySync(); });
    return () => { alive = false; clearTimeout(timeout); sub.remove(); };
  }, [uid, retrySync]);
  return <Context.Provider value={{ user, account, ready, syncing, syncError, retrySync, localError }}>{children}</Context.Provider>;
}
export function useAccount() {
  const value = useContext(Context);
  if (!value) throw new Error('AccountProvider gerekli.');
  return value;
}

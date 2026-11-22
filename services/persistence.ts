import * as SQLite from 'expo-sqlite';

let connection: Promise<SQLite.SQLiteDatabase> | undefined;
function database() {
  if (!connection) connection = (async () => {
    const db = await SQLite.openDatabaseAsync('knockout-v2.db');
    await db.execAsync('PRAGMA journal_mode = WAL; CREATE TABLE IF NOT EXISTS accounts (uid TEXT PRIMARY KEY NOT NULL, payload TEXT NOT NULL);');
    return db;
  })();
  return connection;
}
export async function readAccount(uid: string): Promise<string | null> {
  const row = await (await database()).getFirstAsync<{ payload: string }>('SELECT payload FROM accounts WHERE uid = ?', uid);
  return row?.payload ?? null;
}
export async function writeAccount(uid: string, payload: string): Promise<void> {
  // One SQLite statement atomically persists data and its pending sync operations.
  await (await database()).runAsync('INSERT INTO accounts (uid, payload) VALUES (?, ?) ON CONFLICT(uid) DO UPDATE SET payload = excluded.payload', uid, payload);
}

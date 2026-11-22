import * as SQLite from 'expo-sqlite';

/** @type {Promise<SQLite.SQLiteDatabase> | undefined} */
let connection;
function database() {
  if (!connection) connection = (async () => {
    const db = await SQLite.openDatabaseAsync('knockout-v2.db');
    await db.execAsync('PRAGMA journal_mode = WAL; CREATE TABLE IF NOT EXISTS accounts (uid TEXT PRIMARY KEY NOT NULL, payload TEXT NOT NULL);');
    return db;
  })();
  return connection;
}
/** @param {string} uid @returns {Promise<string | null>} */
export async function readAccount(uid) {
  const row = await (await database()).getFirstAsync('SELECT payload FROM accounts WHERE uid = ?', uid);
  return row?.payload ?? null;
}
/** @param {string} uid @param {string} payload @returns {Promise<void>} */
export async function writeAccount(uid, payload) {
  // One SQLite statement atomically persists data and its pending sync operations.
  await (await database()).runAsync('INSERT INTO accounts (uid, payload) VALUES (?, ?) ON CONFLICT(uid) DO UPDATE SET payload = excluded.payload', uid, payload);
}

// services/persistence.js
// Telefonda kalıcı kayıt: SQLite veritabanında her hesap için bir satır (hesap verisi) ve yarım antrenman taslağı.
// Web sürümünde bunun yerine persistence.web.js (AsyncStorage) kullanılır.
import * as SQLite from 'expo-sqlite';

/** @type {Promise<SQLite.SQLiteDatabase> | undefined} */
let connection;
// Veritabanını bir kez açar ve tabloları oluşturur; sonraki çağrılar aynı bağlantıyı kullanır.
function database() {
  if (!connection) connection = (async () => {
    const db = await SQLite.openDatabaseAsync('knockout-v2.db');
    await db.execAsync('PRAGMA journal_mode = WAL; CREATE TABLE IF NOT EXISTS accounts (uid TEXT PRIMARY KEY NOT NULL, payload TEXT NOT NULL); CREATE TABLE IF NOT EXISTS drafts (uid TEXT PRIMARY KEY NOT NULL, payload TEXT NOT NULL);');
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
  // Veri ve bekleyen eşitleme işlemleri tek SQLite komutuyla, bölünmeden (atomik) yazılır.
  await (await database()).runAsync('INSERT INTO accounts (uid, payload) VALUES (?, ?) ON CONFLICT(uid) DO UPDATE SET payload = excluded.payload', uid, payload);
}
// Devam eden antrenman ayrı küçük bir satırda durur; böylece sık ara kayıtlar
// bütün antrenman geçmişini yeniden yazmaz (ve yeniden okumaz).
/** @param {string} uid @returns {Promise<string | null>} */
export async function readDraft(uid) {
  const row = await (await database()).getFirstAsync('SELECT payload FROM drafts WHERE uid = ?', uid);
  return row?.payload ?? null;
}
/** @param {string} uid @param {string | null} payload null taslağı siler @returns {Promise<void>} */
export async function writeDraft(uid, payload) {
  const db = await database();
  if (payload === null) await db.runAsync('DELETE FROM drafts WHERE uid = ?', uid);
  else await db.runAsync('INSERT INTO drafts (uid, payload) VALUES (?, ?) ON CONFLICT(uid) DO UPDATE SET payload = excluded.payload', uid, payload);
}
/** Hesap silinince bu cihazdaki kaydı ve yarım antrenmanı kaldırır. @param {string} uid @returns {Promise<void>} */
export async function deleteLocalAccount(uid) {
  const db = await database();
  await db.runAsync('DELETE FROM accounts WHERE uid = ?', uid);
  await db.runAsync('DELETE FROM drafts WHERE uid = ?', uid);
}

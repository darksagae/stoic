import { DatabaseSync } from 'node:sqlite';
import { mkdirSync } from 'node:fs';
import { dirname, join } from 'node:path';
import publishedCatalogue from './published-catalogue.json' with { type: 'json' };
import { isStudentPreview } from './preview.js';

let database;
export function libraryRoot() { return process.env.LIBRARY_DATA_DIR || join(process.cwd(), '.local', 'library'); }
export function libraryDb() {
  if (isStudentPreview()) throw new Error('Storage changes are disabled in the student preview.');
  if (database) return database;
  const path = join(libraryRoot(), 'library.sqlite');
  mkdirSync(dirname(path), { recursive: true, mode: 0o700 });
  const db = new DatabaseSync(path);
  db.exec(`PRAGMA foreign_keys = ON; PRAGMA journal_mode = WAL; PRAGMA busy_timeout = 5000;
    CREATE TABLE IF NOT EXISTS documents (collection TEXT NOT NULL, id TEXT NOT NULL, data TEXT NOT NULL CHECK(json_valid(data)), PRIMARY KEY(collection,id));
    CREATE TABLE IF NOT EXISTS audit (id INTEGER PRIMARY KEY AUTOINCREMENT, action TEXT NOT NULL, entity_id TEXT NOT NULL, created_at TEXT NOT NULL);
    PRAGMA user_version = 1;`);
  database = db;
  return db;
}
export function all(collection) { if (isStudentPreview()) return structuredClone(publishedCatalogue[collection] || []); return libraryDb().prepare('SELECT data FROM documents WHERE collection = ? ORDER BY rowid DESC').all(collection).map((r) => JSON.parse(r.data)); }
export function get(collection, id) { if (isStudentPreview()) return structuredClone((publishedCatalogue[collection] || []).find(record => record.id === id) || null); const row = libraryDb().prepare('SELECT data FROM documents WHERE collection = ? AND id = ?').get(collection, id); return row ? JSON.parse(row.data) : null; }
export function put(collection, value) {
  libraryDb().prepare('INSERT INTO documents(collection,id,data) VALUES(?,?,?) ON CONFLICT(collection,id) DO UPDATE SET data=excluded.data').run(collection, value.id, JSON.stringify(value));
  return value;
}
export function transaction(fn) {
  const db = libraryDb(); db.exec('BEGIN IMMEDIATE');
  try { const result = fn(); db.exec('COMMIT'); return result; }
  catch (error) { db.exec('ROLLBACK'); throw error; }
}
export function audit(action, entityId) { libraryDb().prepare('INSERT INTO audit(action,entity_id,created_at) VALUES(?,?,?)').run(action, entityId, new Date().toISOString()); }

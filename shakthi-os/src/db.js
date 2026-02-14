import fs from 'node:fs';
import path from 'node:path';
import Database from 'better-sqlite3';

let db;

export function getDb() {
  if (db) return db;
  const dbPath = process.env.DB_PATH || './data/shakthi.sqlite';
  const dir = path.dirname(dbPath);
  fs.mkdirSync(dir, { recursive: true });
  db = new Database(dbPath);
  db.pragma('journal_mode = WAL');
  migrate(db);
  return db;
}

function migrate(db) {
  // Core collections (simple CRUD)
  db.exec(`
    CREATE TABLE IF NOT EXISTS inbox (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      title TEXT NOT NULL,
      body TEXT NOT NULL,
      status TEXT NOT NULL DEFAULT 'open',
      kind TEXT NOT NULL DEFAULT 'note',
      due_at TEXT NULL,
      created_at TEXT NOT NULL DEFAULT (datetime('now')),
      updated_at TEXT NOT NULL DEFAULT (datetime('now'))
    );

    CREATE TABLE IF NOT EXISTS people (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      name TEXT NOT NULL,
      handle TEXT NULL,
      notes TEXT NULL,
      created_at TEXT NOT NULL DEFAULT (datetime('now')),
      updated_at TEXT NOT NULL DEFAULT (datetime('now'))
    );

    CREATE TABLE IF NOT EXISTS pipeline (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      title TEXT NOT NULL,
      body TEXT NOT NULL,
      status TEXT NOT NULL DEFAULT 'open',
      kind TEXT NOT NULL DEFAULT 'note',
      created_at TEXT NOT NULL DEFAULT (datetime('now')),
      updated_at TEXT NOT NULL DEFAULT (datetime('now'))
    );

    CREATE TABLE IF NOT EXISTS review (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      title TEXT NOT NULL,
      body TEXT NOT NULL,
      status TEXT NOT NULL DEFAULT 'open',
      kind TEXT NOT NULL DEFAULT 'note',
      created_at TEXT NOT NULL DEFAULT (datetime('now')),
      updated_at TEXT NOT NULL DEFAULT (datetime('now'))
    );

    -- Ingestion log + dedupe for external messages (WhatsApp, etc)
    -- source_msg_id is preferred; if missing we fall back to content_hash.
    CREATE TABLE IF NOT EXISTS message_ingest (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      source TEXT NOT NULL,                -- e.g. 'whatsapp'
      source_chat_id TEXT NULL,            -- chat/thread id
      source_msg_id TEXT NULL,             -- provider message id if available
      from_name TEXT NULL,
      from_handle TEXT NULL,
      body TEXT NOT NULL,
      msg_ts TEXT NULL,                    -- message timestamp from source (ISO)
      received_at TEXT NOT NULL DEFAULT (datetime('now')),
      content_hash TEXT NOT NULL,
      dedupe_key TEXT NOT NULL,
      classification_kind TEXT NULL,
      classification_confidence REAL NULL,
      classification_signals TEXT NULL,    -- json string
      inbox_id INTEGER NULL,
      raw_json TEXT NULL,
      UNIQUE(dedupe_key)
    );

    CREATE INDEX IF NOT EXISTS idx_ingest_source_ts ON message_ingest(source, msg_ts);
    CREATE INDEX IF NOT EXISTS idx_ingest_inbox_id ON message_ingest(inbox_id);
  `);
}

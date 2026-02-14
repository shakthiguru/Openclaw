import express from 'express';
import { getDb } from '../db.js';
import { classifyText } from '../lib/classify.js';
import { normalizeText, sha256Hex } from '../lib/hash.js';

function safeJson(x) {
  try {
    return JSON.stringify(x ?? null);
  } catch {
    return null;
  }
}

function titleFrom(body) {
  const t = normalizeText(body);
  return t.length <= 80 ? t : t.slice(0, 77) + '...';
}

export function whatsappRouter() {
  const r = express.Router();

  // Manual capture endpoint for MVP
  // POST /capture
  // Body:
  // {
  //   "source": "whatsapp",              // optional; defaults to whatsapp
  //   "chatId": "...",                   // optional
  //   "messageId": "...",                // optional but best for dedupe
  //   "fromName": "...",                 // optional
  //   "fromHandle": "...",               // optional (phone/email/etc)
  //   "text": "message text",            // required
  //   "timestamp": "2026-02-14T...Z",    // optional
  //   "raw": { ... }                      // optional any metadata
  // }
  r.post('/capture', express.json({ limit: '2mb' }), (req, res) => {
    const db = getDb();
    const b = req.body || {};

    const source = (b.source || 'whatsapp').toLowerCase();
    const source_chat_id = b.chatId || null;
    const source_msg_id = b.messageId || null;
    const from_name = b.fromName || null;
    const from_handle = b.fromHandle || null;
    const body = String(b.text || '').trim();
    const msg_ts = b.timestamp || null;

    if (!body) {
      return res.status(400).json({ status: 'error', error: 'text_required' });
    }

    const normalized = normalizeText(body);
    const content_hash = sha256Hex(`${source}|${from_handle || from_name || ''}|${source_chat_id || ''}|${msg_ts || ''}|${normalized}`);

    // Dedupe key prefers provider message id; else falls back to hash
    const dedupe_key = source_msg_id ? `${source}:${source_msg_id}` : `${source}:hash:${content_hash}`;

    const cls = classifyText(normalized);

    // Insert into inbox (our MVP canonical queue)
    const insertInbox = db.prepare(
      `INSERT INTO inbox(title, body, status, kind, due_at, updated_at)
       VALUES (?, ?, 'open', ?, NULL, datetime('now'))`
    );

    const insertIngest = db.prepare(
      `INSERT INTO message_ingest(
        source, source_chat_id, source_msg_id, from_name, from_handle,
        body, msg_ts, content_hash, dedupe_key,
        classification_kind, classification_confidence, classification_signals,
        inbox_id, raw_json
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`
    );

    try {
      const tx = db.transaction(() => {
        const inboxInfo = insertInbox.run(titleFrom(normalized), normalized, cls.kind);
        const inbox_id = inboxInfo.lastInsertRowid;

        insertIngest.run(
          source,
          source_chat_id,
          source_msg_id,
          from_name,
          from_handle,
          normalized,
          msg_ts,
          content_hash,
          dedupe_key,
          cls.kind,
          cls.confidence,
          safeJson(cls.signals),
          inbox_id,
          safeJson(b.raw ?? null)
        );

        const inboxRow = db.prepare('SELECT * FROM inbox WHERE id=?').get(inbox_id);
        return inboxRow;
      });

      const inboxRow = tx();
      return res.status(201).json({
        status: 'ok',
        deduped: false,
        classification: cls,
        data: { inbox: inboxRow }
      });
    } catch (e) {
      // Unique constraint hit => dedupe
      if (String(e && e.message || '').includes('UNIQUE') || e.code === 'SQLITE_CONSTRAINT_UNIQUE') {
        const existing = db.prepare('SELECT * FROM message_ingest WHERE dedupe_key=?').get(dedupe_key);
        return res.status(200).json({ status: 'ok', deduped: true, data: existing });
      }
      return res.status(500).json({ status: 'error', error: 'capture_failed', detail: String(e?.message || e) });
    }
  });

  // Optional stub for future wiring to Clawdbot message fetch
  // GET /wa/poll -> currently no-op
  r.get('/wa/poll', (req, res) => {
    res.json({
      status: 'ok',
      mode: 'stub',
      message: 'Polling not implemented yet. Wire this to Clawdbot message fetch later.',
    });
  });

  return r;
}

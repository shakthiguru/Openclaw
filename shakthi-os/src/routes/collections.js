import express from 'express';
import { getDb } from '../db.js';

const allowed = new Set(['inbox', 'people', 'pipeline', 'review']);

function nowIso() {
  return new Date().toISOString();
}

export function collectionsRouter() {
  const r = express.Router();

  r.get('/today', (req, res) => {
    const db = getDb();
    const rows = db
      .prepare(
        `SELECT * FROM inbox
         WHERE status='open' AND (due_at IS NULL OR due_at <= datetime('now'))
         ORDER BY created_at DESC
         LIMIT 200`
      )
      .all();
    res.json({ status: 'ok', data: rows });
  });

  r.use('/:collection', (req, res, next) => {
    if (!allowed.has(req.params.collection)) {
      return res.status(404).json({ status: 'error', error: 'unknown_collection' });
    }
    next();
  });

  r.get('/:collection', (req, res) => {
    const { collection } = req.params;
    const db = getDb();
    const rows = db.prepare(`SELECT * FROM ${collection} ORDER BY id DESC LIMIT 200`).all();
    res.json({ status: 'ok', data: rows });
  });

  r.post('/:collection', express.json({ limit: '1mb' }), (req, res) => {
    const { collection } = req.params;
    const db = getDb();
    const body = req.body || {};

    if (collection === 'people') {
      if (!body.name) return res.status(400).json({ status: 'error', error: 'name_required' });
      const info = db
        .prepare(`INSERT INTO people(name, handle, notes, updated_at) VALUES (?, ?, ?, ?)`)
        .run(body.name, body.handle || null, body.notes || null, nowIso());
      const row = db.prepare(`SELECT * FROM people WHERE id=?`).get(info.lastInsertRowid);
      return res.status(201).json({ status: 'ok', data: row });
    }

    if (!body.title || !body.body) {
      return res.status(400).json({ status: 'error', error: 'title_and_body_required' });
    }

    const fields = ['title', 'body', 'status', 'kind'];
    const status = body.status || 'open';
    const kind = body.kind || 'note';
    const due_at = body.due_at || null;

    if (collection === 'inbox') {
      const info = db
        .prepare(
          `INSERT INTO inbox(title, body, status, kind, due_at, updated_at)
           VALUES (?, ?, ?, ?, ?, ?)`
        )
        .run(body.title, body.body, status, kind, due_at, nowIso());
      const row = db.prepare(`SELECT * FROM inbox WHERE id=?`).get(info.lastInsertRowid);
      return res.status(201).json({ status: 'ok', data: row });
    }

    const info = db
      .prepare(
        `INSERT INTO ${collection}(title, body, status, kind, updated_at)
         VALUES (?, ?, ?, ?, ?)`
      )
      .run(body.title, body.body, status, kind, nowIso());
    const row = db.prepare(`SELECT * FROM ${collection} WHERE id=?`).get(info.lastInsertRowid);
    return res.status(201).json({ status: 'ok', data: row });
  });

  r.get('/:collection/:id', (req, res) => {
    const { collection, id } = req.params;
    const db = getDb();
    const row = db.prepare(`SELECT * FROM ${collection} WHERE id=?`).get(id);
    if (!row) return res.status(404).json({ status: 'error', error: 'not_found' });
    res.json({ status: 'ok', data: row });
  });

  r.patch('/:collection/:id', express.json({ limit: '1mb' }), (req, res) => {
    const { collection, id } = req.params;
    const db = getDb();
    const existing = db.prepare(`SELECT * FROM ${collection} WHERE id=?`).get(id);
    if (!existing) return res.status(404).json({ status: 'error', error: 'not_found' });

    const body = req.body || {};
    const set = [];
    const vals = [];
    for (const [k, v] of Object.entries(body)) {
      if (k === 'id') continue;
      set.push(`${k}=?`);
      vals.push(v);
    }
    set.push('updated_at=?');
    vals.push(nowIso());
    vals.push(id);

    db.prepare(`UPDATE ${collection} SET ${set.join(', ')} WHERE id=?`).run(...vals);
    const row = db.prepare(`SELECT * FROM ${collection} WHERE id=?`).get(id);
    res.json({ status: 'ok', data: row });
  });

  r.delete('/:collection/:id', (req, res) => {
    const { collection, id } = req.params;
    const db = getDb();
    const info = db.prepare(`DELETE FROM ${collection} WHERE id=?`).run(id);
    if (info.changes === 0) return res.status(404).json({ status: 'error', error: 'not_found' });
    res.json({ status: 'ok' });
  });

  return r;
}

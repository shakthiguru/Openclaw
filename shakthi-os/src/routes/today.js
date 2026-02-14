import express from 'express';
import { db } from '../db.js';

export const todayRouter = express.Router();

// "Today" is derived from inbox items due today/overdue and open.
// Query params:
// - date=YYYY-MM-DD (defaults to today's UTC date)

todayRouter.get('/api/today', (req, res) => {
  const date = typeof req.query.date === 'string'
    ? req.query.date
    : new Date().toISOString().slice(0, 10);

  const rows = db.prepare(`
    SELECT *
    FROM items
    WHERE collection = 'inbox'
      AND status = 'open'
      AND due_date IS NOT NULL
      AND due_date <= ?
    ORDER BY due_date ASC, updated_at DESC
    LIMIT 500
  `).all(date);

  res.json({ date, data: rows });
});

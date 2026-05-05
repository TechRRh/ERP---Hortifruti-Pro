import { Router } from 'express';
import { db } from '../db.js';
import { auth, adminOnly } from '../middleware/auth.js';

const router = Router();
router.use(auth);
router.use(adminOnly);

router.get('/', (req, res) => {
  const limit = Math.min(Number(req.query.limit) || 100, 500);
  const offset = Math.min(Number(req.query.offset) || 0, 10000);
  const entity = req.query.entity;
  let sql = `SELECT * FROM audit_logs`;
  const params = [];
  if (entity) {
    sql += ` WHERE entity = ?`;
    params.push(entity);
  }
  sql += ` ORDER BY created_at DESC LIMIT ? OFFSET ?`;
  params.push(limit, offset);
  const rows = db.prepare(sql).all(...params);
  res.json(rows);
});

router.get('/entities', (req, res) => {
  const rows = db.prepare(`SELECT DISTINCT entity FROM audit_logs ORDER BY entity`).all();
  res.json(rows.map((r) => r.entity));
});

export default router;

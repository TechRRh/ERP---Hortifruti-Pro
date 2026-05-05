import { Router } from 'express';
import { db, lastInsertId } from '../db.js';
import { auth } from '../middleware/auth.js';
import { writeAudit } from '../audit.js';

const router = Router();
router.use(auth);

router.get('/transactions', (req, res) => {
  const from = req.query.from;
  const to = req.query.to;
  const limit = Math.min(Number(req.query.limit) || 200, 500);
  let sql = `SELECT f.*, u.username as user_name
             FROM financial_transactions f
             LEFT JOIN users u ON u.id = f.user_id`;
  const params = [];
  if (from && to) {
    sql += ` WHERE date(f.created_at) BETWEEN date(?) AND date(?)`;
    params.push(from, to);
  } else if (from) {
    sql += ` WHERE date(f.created_at) >= date(?)`;
    params.push(from);
  }
  sql += ` ORDER BY f.created_at DESC LIMIT ?`;
  params.push(limit);
  const rows = db.prepare(sql).all(...params);
  res.json(rows);
});

router.get('/summary', (req, res) => {
  const from = req.query.from || new Date().toISOString().slice(0, 10);
  const to = req.query.to || new Date().toISOString().slice(0, 10);
  const entradas = db
    .prepare(
      `SELECT COALESCE(SUM(amount), 0) as v FROM financial_transactions
       WHERE type = 'entrada' AND date(created_at) BETWEEN date(?) AND date(?)`
    )
    .get(from, to);
  const saidas = db
    .prepare(
      `SELECT COALESCE(SUM(amount), 0) as v FROM financial_transactions
       WHERE type = 'saida' AND date(created_at) BETWEEN date(?) AND date(?)`
    )
    .get(from, to);
  const entradaVal = entradas.v;
  const saidaVal = saidas.v;
  res.json({
    from,
    to,
    entradas: entradaVal,
    saidas: saidaVal,
    saldo: Math.round((entradaVal - saidaVal) * 100) / 100,
  });
});

router.post('/expense', (req, res) => {
  const { amount, description } = req.body || {};
  if (amount == null || !description) {
    return res.status(400).json({ error: 'Valor e descrição são obrigatórios' });
  }
  const val = Number(amount);
  if (val <= 0) return res.status(400).json({ error: 'Valor inválido' });
  const info = db
    .prepare(
      `INSERT INTO financial_transactions (type, amount, description, user_id)
       VALUES ('saida', ?, ?, ?)`
    )
    .run(val, description, req.user.id);
  const newId = lastInsertId(info);
  const row = db.prepare('SELECT * FROM financial_transactions WHERE id = ?').get(newId);
  writeAudit(req, 'finance.expense', 'financial_transaction', newId, {
    amount: val,
    description,
  });
  res.status(201).json(row);
});

export default router;

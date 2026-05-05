import { Router } from 'express';
import { db, lastInsertId } from '../db.js';
import { auth } from '../middleware/auth.js';

const router = Router();
router.use(auth);

router.get('/', (req, res) => {
  const rows = db.prepare('SELECT * FROM customers ORDER BY name COLLATE NOCASE').all();
  res.json(rows);
});

router.get('/:id/purchases', (req, res) => {
  const customerId = req.params.id;
  const exists = db.prepare('SELECT id FROM customers WHERE id = ?').get(customerId);
  if (!exists) return res.status(404).json({ error: 'Cliente não encontrado' });
  const sales = db
    .prepare(
      `SELECT s.*, u.username as user_name
       FROM sales s
       JOIN users u ON u.id = s.user_id
       WHERE s.customer_id = ?
       ORDER BY s.created_at DESC`
    )
    .all(customerId);
  const out = [];
  for (const s of sales) {
    const items = db
      .prepare(
        `SELECT si.*, p.name as product_name FROM sale_items si
         JOIN products p ON p.id = si.product_id WHERE si.sale_id = ?`
      )
      .all(s.id);
    out.push({ ...s, items });
  }
  res.json(out);
});

router.get('/:id', (req, res) => {
  const row = db.prepare('SELECT * FROM customers WHERE id = ?').get(req.params.id);
  if (!row) return res.status(404).json({ error: 'Cliente não encontrado' });
  res.json(row);
});

router.post('/', (req, res) => {
  const { name, phone, email } = req.body || {};
  if (!name) return res.status(400).json({ error: 'Nome é obrigatório' });
  const info = db
    .prepare('INSERT INTO customers (name, phone, email) VALUES (?, ?, ?)')
    .run(name, phone || null, email || null);
  const created = db.prepare('SELECT * FROM customers WHERE id = ?').get(lastInsertId(info));
  res.status(201).json(created);
});

router.put('/:id', (req, res) => {
  const { name, phone, email } = req.body || {};
  if (!name) return res.status(400).json({ error: 'Nome é obrigatório' });
  const r = db
    .prepare('UPDATE customers SET name = ?, phone = ?, email = ? WHERE id = ?')
    .run(name, phone || null, email || null, req.params.id);
  if (r.changes === 0) return res.status(404).json({ error: 'Cliente não encontrado' });
  const updated = db.prepare('SELECT * FROM customers WHERE id = ?').get(req.params.id);
  res.json(updated);
});

router.delete('/:id', (req, res) => {
  const hasSales = db
    .prepare('SELECT COUNT(*) as c FROM sales WHERE customer_id = ?')
    .get(req.params.id);
  if (hasSales.c > 0) {
    return res.status(400).json({ error: 'Cliente possui vendas vinculadas' });
  }
  const r = db.prepare('DELETE FROM customers WHERE id = ?').run(req.params.id);
  if (r.changes === 0) return res.status(404).json({ error: 'Cliente não encontrado' });
  res.status(204).send();
});

export default router;

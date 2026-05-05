import { Router } from 'express';
import { db } from '../db.js';
import { auth } from '../middleware/auth.js';
import { writeAudit } from '../audit.js';

const router = Router();
router.use(auth);

router.post('/entry', (req, res) => {
  const { product_id, quantity, note } = req.body || {};
  if (product_id == null || quantity == null || Number(quantity) <= 0) {
    return res.status(400).json({ error: 'Produto e quantidade válidos são obrigatórios' });
  }
  const product = db.prepare('SELECT * FROM products WHERE id = ?').get(product_id);
  if (!product) return res.status(404).json({ error: 'Produto não encontrado' });
  const qty = Number(quantity);
  db.prepare('UPDATE products SET stock = stock + ?, updated_at = datetime(\'now\') WHERE id = ?').run(
    qty,
    product_id
  );
  db.prepare(
    `INSERT INTO stock_movements (product_id, movement_type, quantity, note)
     VALUES (?, 'entrada', ?, ?)`
  ).run(product_id, qty, note || 'Entrada de estoque');
  const updated = db.prepare('SELECT * FROM products WHERE id = ?').get(product_id);
  writeAudit(req, 'stock.entry', 'stock', Number(product_id), {
    quantity: qty,
    product: product.name,
    note: note || null,
  });
  res.status(201).json(updated);
});

router.get('/movements', (req, res) => {
  const limit = Math.min(Number(req.query.limit) || 100, 500);
  const rows = db
    .prepare(
      `SELECT sm.*, p.name as product_name
       FROM stock_movements sm
       JOIN products p ON p.id = sm.product_id
       ORDER BY sm.created_at DESC
       LIMIT ?`
    )
    .all(limit);
  res.json(rows);
});

export default router;

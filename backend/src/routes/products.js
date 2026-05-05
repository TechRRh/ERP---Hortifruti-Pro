import { Router } from 'express';
import { db, lastInsertId } from '../db.js';
import { auth } from '../middleware/auth.js';
import { writeAudit } from '../audit.js';

const router = Router();
router.use(auth);

router.get('/', (req, res) => {
  const rows = db
    .prepare('SELECT * FROM products ORDER BY name COLLATE NOCASE')
    .all();
  res.json(rows);
});

router.get('/:id', (req, res) => {
  const row = db.prepare('SELECT * FROM products WHERE id = ?').get(req.params.id);
  if (!row) return res.status(404).json({ error: 'Produto não encontrado' });
  res.json(row);
});

router.post('/', (req, res) => {
  const { name, category, unit, cost_price, sale_price, stock } = req.body || {};
  if (!name || !category || !unit || cost_price == null || sale_price == null) {
    return res.status(400).json({ error: 'Campos obrigatórios ausentes' });
  }
  if (!['kg', 'unidade'].includes(unit)) {
    return res.status(400).json({ error: 'Unidade inválida' });
  }
  const initialStock = stock != null ? Number(stock) : 0;
  const info = db
    .prepare(
      `INSERT INTO products (name, category, unit, cost_price, sale_price, stock)
       VALUES (?, ?, ?, ?, ?, ?)`
    )
    .run(name, category, unit, Number(cost_price), Number(sale_price), initialStock);
  const newId = lastInsertId(info);
  const created = db.prepare('SELECT * FROM products WHERE id = ?').get(newId);
  if (initialStock > 0) {
    db.prepare(
      `INSERT INTO stock_movements (product_id, movement_type, quantity, note)
       VALUES (?, 'entrada', ?, ?)`
    ).run(newId, initialStock, 'Estoque inicial no cadastro');
  }
  writeAudit(req, 'product.create', 'product', newId, { name });
  res.status(201).json(created);
});

router.put('/:id', (req, res) => {
  const { name, category, unit, cost_price, sale_price, stock } = req.body || {};
  const existing = db.prepare('SELECT * FROM products WHERE id = ?').get(req.params.id);
  if (!existing) return res.status(404).json({ error: 'Produto não encontrado' });
  if (!name || !category || !unit || cost_price == null || sale_price == null) {
    return res.status(400).json({ error: 'Campos obrigatórios ausentes' });
  }
  if (!['kg', 'unidade'].includes(unit)) {
    return res.status(400).json({ error: 'Unidade inválida' });
  }
  const newStock = stock != null ? Number(stock) : existing.stock;
  const diff = newStock - existing.stock;
  db.prepare(
    `UPDATE products SET name = ?, category = ?, unit = ?, cost_price = ?, sale_price = ?,
     stock = ?, updated_at = datetime('now') WHERE id = ?`
  ).run(
    name,
    category,
    unit,
    Number(cost_price),
    Number(sale_price),
    newStock,
    req.params.id
  );
  if (diff !== 0) {
    db.prepare(
      `INSERT INTO stock_movements (product_id, movement_type, quantity, note)
       VALUES (?, 'ajuste', ?, ?)`
    ).run(
      req.params.id,
      Math.abs(diff),
      diff > 0 ? `Ajuste manual: +${diff}` : `Ajuste manual: ${diff}`
    );
  }
  const updated = db.prepare('SELECT * FROM products WHERE id = ?').get(req.params.id);
  writeAudit(req, 'product.update', 'product', Number(req.params.id), {
    name,
    cost_price: Number(cost_price),
    sale_price: Number(sale_price),
    stock: newStock,
  });
  res.json(updated);
});

router.delete('/:id', (req, res) => {
  const id = req.params.id;
  const existing = db.prepare('SELECT id, name FROM products WHERE id = ?').get(id);
  if (!existing) return res.status(404).json({ error: 'Produto não encontrado' });
  const used = db
    .prepare('SELECT COUNT(*) as c FROM sale_items WHERE product_id = ?')
    .get(id);
  if (used.c > 0) {
    return res.status(400).json({ error: 'Não é possível excluir produto com histórico de vendas' });
  }
  db.prepare('DELETE FROM stock_movements WHERE product_id = ?').run(id);
  const r = db.prepare('DELETE FROM products WHERE id = ?').run(id);
  if (r.changes === 0) return res.status(404).json({ error: 'Produto não encontrado' });
  writeAudit(req, 'product.delete', 'product', Number(id), { name: existing.name });
  res.status(204).send();
});

export default router;

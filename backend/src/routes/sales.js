import { Router } from 'express';
import { db, lastInsertId } from '../db.js';
import { auth } from '../middleware/auth.js';
import { writeAudit } from '../audit.js';

const router = Router();
router.use(auth);

router.get('/', (req, res) => {
  const limit = Math.min(Number(req.query.limit) || 50, 200);
  const rows = db
    .prepare(
      `SELECT s.*, c.name as customer_name, u.username as user_name
       FROM sales s
       LEFT JOIN customers c ON c.id = s.customer_id
       JOIN users u ON u.id = s.user_id
       ORDER BY s.created_at DESC
       LIMIT ?`
    )
    .all(limit);
  res.json(rows);
});

router.get('/:id', (req, res) => {
  const sale = db
    .prepare(
      `SELECT s.*, c.name as customer_name, u.username as user_name
       FROM sales s
       LEFT JOIN customers c ON c.id = s.customer_id
       JOIN users u ON u.id = s.user_id
       WHERE s.id = ?`
    )
    .get(req.params.id);
  if (!sale) return res.status(404).json({ error: 'Venda não encontrada' });
  const items = db
    .prepare(
      `SELECT si.*, p.name as product_name, p.unit
       FROM sale_items si
       JOIN products p ON p.id = si.product_id
       WHERE si.sale_id = ?`
    )
    .all(req.params.id);
  res.json({ ...sale, items });
});

router.post('/', (req, res) => {
  const { customer_id, items } = req.body || {};
  if (!Array.isArray(items) || items.length === 0) {
    return res.status(400).json({ error: 'Carrinho vazio' });
  }
  const userId = req.user.id;
  let saleId;
  let saleTotal = 0;
  try {
    db.exec('BEGIN IMMEDIATE');
    let running = 0;
    const lineData = [];
    for (const line of items) {
      const { product_id, quantity } = line;
      if (product_id == null || quantity == null || Number(quantity) <= 0) {
        throw new Error('ITEM_INVALID');
      }
      const product = db.prepare('SELECT * FROM products WHERE id = ?').get(product_id);
      if (!product) throw new Error('PRODUCT_NOT_FOUND');
      const qty = Number(quantity);
      if (product.stock < qty) throw new Error('STOCK');
      const unitPrice = product.sale_price;
      const subtotal = Math.round(qty * unitPrice * 100) / 100;
      running += subtotal;
      lineData.push({ product, qty, unitPrice, subtotal });
    }
    saleTotal = Math.round(running * 100) / 100;
    const saleInfo = db
      .prepare(`INSERT INTO sales (customer_id, user_id, total) VALUES (?, ?, ?)`)
      .run(customer_id || null, userId, saleTotal);
    saleId = lastInsertId(saleInfo);
    for (const line of lineData) {
      db.prepare(
        `INSERT INTO sale_items (sale_id, product_id, quantity, unit_price, subtotal)
         VALUES (?, ?, ?, ?, ?)`
      ).run(saleId, line.product.id, line.qty, line.unitPrice, line.subtotal);
      db.prepare(
        `UPDATE products SET stock = stock - ?, updated_at = datetime('now') WHERE id = ?`
      ).run(line.qty, line.product.id);
      db.prepare(
        `INSERT INTO stock_movements (product_id, movement_type, quantity, sale_id, note)
         VALUES (?, 'saida_venda', ?, ?, ?)`
      ).run(line.product.id, line.qty, saleId, `Venda #${saleId}`);
    }
    db.prepare(
      `INSERT INTO financial_transactions (type, amount, description, sale_id, user_id)
       VALUES ('entrada', ?, ?, ?, ?)`
    ).run(saleTotal, `Venda #${saleId}`, saleId, userId);
    db.exec('COMMIT');
  } catch (e) {
    try {
      db.exec('ROLLBACK');
    } catch {}
    if (e.message === 'STOCK') {
      return res.status(400).json({ error: 'Estoque insuficiente para um ou mais itens' });
    }
    if (e.message === 'PRODUCT_NOT_FOUND') {
      return res.status(400).json({ error: 'Produto não encontrado' });
    }
    if (e.message === 'ITEM_INVALID') {
      return res.status(400).json({ error: 'Itens inválidos' });
    }
    throw e;
  }
  writeAudit(req, 'sale.create', 'sale', saleId, {
    total: saleTotal,
    lines: items.length,
    customer_id: customer_id || null,
  });
  const sale = db
    .prepare(
      `SELECT s.*, c.name as customer_name FROM sales s
       LEFT JOIN customers c ON c.id = s.customer_id WHERE s.id = ?`
    )
    .get(saleId);
  const saleItems = db
    .prepare(
      `SELECT si.*, p.name as product_name, p.unit FROM sale_items si
       JOIN products p ON p.id = si.product_id WHERE si.sale_id = ?`
    )
    .all(saleId);
  res.status(201).json({ ...sale, items: saleItems });
});

export default router;

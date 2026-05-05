import { Router } from 'express';
import { db, lastInsertId } from '../db.js';
import { auth } from '../middleware/auth.js';
import { writeAudit } from '../audit.js';

const router = Router();
router.use(auth);

function weightedUnitCost(currentStock, currentCost, qty, purchaseUnitCost) {
  const s = Number(currentStock);
  const q = Number(qty);
  const c0 = Number(currentCost);
  const cp = Number(purchaseUnitCost);
  const newStock = s + q;
  if (newStock <= 0) return cp;
  if (s <= 0) return cp;
  const totalValue = s * c0 + q * cp;
  return Math.round((totalValue / newStock) * 10000) / 10000;
}

router.get('/', (req, res) => {
  const limit = Math.min(Number(req.query.limit) || 80, 300);
  const rows = db
    .prepare(
      `SELECT p.*, s.name as supplier_name, u.username as user_name
       FROM purchases p
       LEFT JOIN suppliers s ON s.id = p.supplier_id
       JOIN users u ON u.id = p.user_id
       ORDER BY p.created_at DESC
       LIMIT ?`
    )
    .all(limit);
  res.json(rows);
});

router.get('/:id', (req, res) => {
  const purchase = db
    .prepare(
      `SELECT p.*, s.name as supplier_name, u.username as user_name
       FROM purchases p
       LEFT JOIN suppliers s ON s.id = p.supplier_id
       JOIN users u ON u.id = p.user_id
       WHERE p.id = ?`
    )
    .get(req.params.id);
  if (!purchase) return res.status(404).json({ error: 'Compra não encontrada' });
  const items = db
    .prepare(
      `SELECT pi.*, pr.name as product_name, pr.unit
       FROM purchase_items pi
       JOIN products pr ON pr.id = pi.product_id
       WHERE pi.purchase_id = ?`
    )
    .all(req.params.id);
  res.json({ ...purchase, items });
});

router.post('/', (req, res) => {
  const { supplier_id, note, items } = req.body || {};
  if (!Array.isArray(items) || items.length === 0) {
    return res.status(400).json({ error: 'Informe ao menos um item' });
  }
  let purchaseId;
  let purchaseTotal = 0;
  try {
    db.exec('BEGIN IMMEDIATE');
    const lines = [];
    for (const line of items) {
      const { product_id, quantity, unit_cost } = line;
      if (product_id == null || quantity == null || unit_cost == null) {
        throw new Error('ITEM_INVALID');
      }
      const q = Number(quantity);
      const uc = Number(unit_cost);
      if (q <= 0 || uc < 0) throw new Error('ITEM_INVALID');
      const product = db.prepare('SELECT * FROM products WHERE id = ?').get(product_id);
      if (!product) throw new Error('PRODUCT_NOT_FOUND');
      const subtotal = Math.round(q * uc * 100) / 100;
      purchaseTotal += subtotal;
      lines.push({ product, q, uc, subtotal });
    }
    purchaseTotal = Math.round(purchaseTotal * 100) / 100;
    const pur = db
      .prepare(
        `INSERT INTO purchases (supplier_id, user_id, total, note) VALUES (?, ?, ?, ?)`
      )
      .run(supplier_id || null, req.user.id, purchaseTotal, note || null);
    purchaseId = lastInsertId(pur);
    for (const line of lines) {
      db.prepare(
        `INSERT INTO purchase_items (purchase_id, product_id, quantity, unit_cost, subtotal)
         VALUES (?, ?, ?, ?, ?)`
      ).run(purchaseId, line.product.id, line.q, line.uc, line.subtotal);
      const newStock = line.product.stock + line.q;
      const newCost = weightedUnitCost(line.product.stock, line.product.cost_price, line.q, line.uc);
      db.prepare(
        `UPDATE products SET stock = ?, cost_price = ?, updated_at = datetime('now') WHERE id = ?`
      ).run(newStock, newCost, line.product.id);
      db.prepare(
        `INSERT INTO stock_movements (product_id, movement_type, quantity, note, purchase_id)
         VALUES (?, 'entrada', ?, ?, ?)`
      ).run(line.product.id, line.q, `Compra #${purchaseId}`, purchaseId);
    }
    db.exec('COMMIT');
  } catch (e) {
    try {
      db.exec('ROLLBACK');
    } catch {}
    if (e.message === 'ITEM_INVALID') {
      return res.status(400).json({ error: 'Itens inválidos (quantidade e custo devem ser positivos)' });
    }
    if (e.message === 'PRODUCT_NOT_FOUND') {
      return res.status(400).json({ error: 'Produto não encontrado' });
    }
    throw e;
  }
  writeAudit(req, 'purchase.create', 'purchase', purchaseId, {
    total: purchaseTotal,
    lines: items.length,
    supplier_id: supplier_id || null,
  });
  const row = db
    .prepare(
      `SELECT p.*, s.name as supplier_name FROM purchases p
       LEFT JOIN suppliers s ON s.id = p.supplier_id WHERE p.id = ?`
    )
    .get(purchaseId);
  const itemRows = db
    .prepare(
      `SELECT pi.*, pr.name as product_name, pr.unit FROM purchase_items pi
       JOIN products pr ON pr.id = pi.product_id WHERE pi.purchase_id = ?`
    )
    .all(purchaseId);
  res.status(201).json({ ...row, items: itemRows });
});

export default router;

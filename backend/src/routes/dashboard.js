import { Router } from 'express';
import { db, LOW_STOCK_THRESHOLD } from '../db.js';
import { auth } from '../middleware/auth.js';

const router = Router();
router.use(auth);

router.get('/summary', (req, res) => {
  const today = new Date().toISOString().slice(0, 10);
  const salesToday = db
    .prepare(
      `SELECT COALESCE(SUM(total), 0) as v, COUNT(*) as c FROM sales WHERE date(created_at) = date(?)`
    )
    .get(today);
  const weekStart = new Date();
  weekStart.setDate(weekStart.getDate() - 6);
  const fromWeek = weekStart.toISOString().slice(0, 10);
  const salesWeek = db
    .prepare(
      `SELECT COALESCE(SUM(total), 0) as v FROM sales
       WHERE date(created_at) BETWEEN date(?) AND date(?)`
    )
    .get(fromWeek, today);
  const topProducts = db
    .prepare(
      `SELECT si.product_id, p.name, SUM(si.quantity) as qty, SUM(si.subtotal) as revenue
       FROM sale_items si
       JOIN sales s ON s.id = si.sale_id
       JOIN products p ON p.id = si.product_id
       WHERE date(s.created_at) = date(?)
       GROUP BY si.product_id
       ORDER BY qty DESC
       LIMIT 5`
    )
    .all(today);
  const lowStock = db
    .prepare(
      `SELECT * FROM products WHERE stock <= ? ORDER BY stock ASC LIMIT 20`
    )
    .all(LOW_STOCK_THRESHOLD);
  res.json({
    date: today,
    vendas_hoje: Math.round(salesToday.v * 100) / 100,
    quantidade_vendas_hoje: salesToday.c,
    vendas_7_dias: Math.round(salesWeek.v * 100) / 100,
    produtos_mais_vendidos_hoje: topProducts,
    estoque_baixo: lowStock,
    estoque_baixo_limite: LOW_STOCK_THRESHOLD,
  });
});

export default router;

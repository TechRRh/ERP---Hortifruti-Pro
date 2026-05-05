import { Router } from 'express';
import { db } from '../db.js';
import { auth } from '../middleware/auth.js';

function csvEscape(val) {
  if (val == null || val === '') return '';
  const s = String(val);
  if (/[";\n\r]/.test(s)) return `"${s.replace(/"/g, '""')}"`;
  return s;
}

function sendCsv(res, filename, headerRow, dataRows) {
  const bom = '\uFEFF';
  const lines = [headerRow.join(';'), ...dataRows.map((r) => r.map(csvEscape).join(';'))];
  res.setHeader('Content-Type', 'text/csv; charset=utf-8');
  res.setHeader('Content-Disposition', `attachment; filename="${filename}"`);
  res.send(bom + lines.join('\n'));
}

const router = Router();
router.use(auth);

router.get('/export/sales', (req, res) => {
  const from = req.query.from;
  const to = req.query.to;
  if (!from || !to) {
    return res.status(400).json({ error: 'Informe from e to (YYYY-MM-DD)' });
  }
  const rows = db
    .prepare(
      `SELECT s.id, s.created_at, s.total, s.customer_id, c.name as customer_name, u.username as user_name
       FROM sales s
       LEFT JOIN customers c ON c.id = s.customer_id
       JOIN users u ON u.id = s.user_id
       WHERE date(s.created_at) BETWEEN date(?) AND date(?)
       ORDER BY s.created_at DESC`
    )
    .all(from, to);
  const header = ['id', 'data', 'total', 'cliente_id', 'cliente', 'usuario'];
  const dataRows = rows.map((r) => [
    r.id,
    r.created_at,
    r.total,
    r.customer_id ?? '',
    r.customer_name ?? '',
    r.user_name ?? '',
  ]);
  sendCsv(res, `vendas_${from}_${to}.csv`, header, dataRows);
});

router.get('/export/top-products', (req, res) => {
  const from = req.query.from;
  const to = req.query.to;
  const limit = Math.min(Number(req.query.limit) || 100, 500);
  let sql = `
    SELECT si.product_id, p.name, p.category, SUM(si.quantity) as qty, SUM(si.subtotal) as revenue
    FROM sale_items si
    JOIN sales s ON s.id = si.sale_id
    JOIN products p ON p.id = si.product_id
  `;
  const params = [];
  if (from && to) {
    sql += ` WHERE date(s.created_at) BETWEEN date(?) AND date(?)`;
    params.push(from, to);
  }
  sql += ` GROUP BY si.product_id ORDER BY qty DESC LIMIT ?`;
  params.push(limit);
  const rows = db.prepare(sql).all(...params);
  const header = ['produto_id', 'nome', 'categoria', 'quantidade', 'receita'];
  const dataRows = rows.map((r) => [r.product_id, r.name, r.category, r.qty, r.revenue]);
  const suffix = from && to ? `${from}_${to}` : 'periodo';
  sendCsv(res, `produtos_mais_vendidos_${suffix}.csv`, header, dataRows);
});

router.get('/export/profit', (req, res) => {
  const from = req.query.from;
  const to = req.query.to;
  if (!from || !to) {
    return res.status(400).json({ error: 'Informe from e to (YYYY-MM-DD)' });
  }
  const lines = db
    .prepare(
      `SELECT si.product_id, p.name, si.quantity, p.cost_price, si.subtotal
       FROM sale_items si
       JOIN sales s ON s.id = si.sale_id
       JOIN products p ON p.id = si.product_id
       WHERE date(s.created_at) BETWEEN date(?) AND date(?)
       ORDER BY p.name`
    )
    .all(from, to);
  let revenue = 0;
  let cost = 0;
  for (const l of lines) {
    revenue += l.subtotal;
    cost += l.quantity * l.cost_price;
  }
  revenue = Math.round(revenue * 100) / 100;
  cost = Math.round(cost * 100) / 100;
  const profit = Math.round((revenue - cost) * 100) / 100;
  const summaryHeader = ['tipo', 'valor'];
  const summaryRows = [
    ['receita', revenue],
    ['custo_estimado', cost],
    ['lucro_estimado', profit],
  ];
  const detailHeader = ['produto_id', 'produto', 'quantidade', 'custo_unitario', 'subtotal_venda'];
  const detailRows = lines.map((l) => [
    l.product_id,
    l.name,
    l.quantity,
    l.cost_price,
    l.subtotal,
  ]);
  const bom = '\uFEFF';
  const parts = [
    summaryHeader.join(';'),
    ...summaryRows.map((r) => r.map(csvEscape).join(';')),
    '',
    detailHeader.join(';'),
    ...detailRows.map((r) => r.map(csvEscape).join(';')),
  ];
  res.setHeader('Content-Type', 'text/csv; charset=utf-8');
  res.setHeader('Content-Disposition', `attachment; filename="lucro_${from}_${to}.csv"`);
  res.send(bom + parts.join('\n'));
});

router.get('/sales-period', (req, res) => {
  const from = req.query.from;
  const to = req.query.to;
  if (!from || !to) {
    return res.status(400).json({ error: 'Informe from e to (YYYY-MM-DD)' });
  }
  const rows = db
    .prepare(
      `SELECT s.*, c.name as customer_name, u.username as user_name
       FROM sales s
       LEFT JOIN customers c ON c.id = s.customer_id
       JOIN users u ON u.id = s.user_id
       WHERE date(s.created_at) BETWEEN date(?) AND date(?)
       ORDER BY s.created_at DESC`
    )
    .all(from, to);
  const total = rows.reduce((acc, r) => acc + r.total, 0);
  res.json({ from, to, total: Math.round(total * 100) / 100, count: rows.length, sales: rows });
});

router.get('/top-products', (req, res) => {
  const from = req.query.from;
  const to = req.query.to;
  const limit = Math.min(Number(req.query.limit) || 10, 50);
  let sql = `
    SELECT si.product_id, p.name, p.category, SUM(si.quantity) as qty, SUM(si.subtotal) as revenue
    FROM sale_items si
    JOIN sales s ON s.id = si.sale_id
    JOIN products p ON p.id = si.product_id
  `;
  const params = [];
  if (from && to) {
    sql += ` WHERE date(s.created_at) BETWEEN date(?) AND date(?)`;
    params.push(from, to);
  }
  sql += ` GROUP BY si.product_id ORDER BY qty DESC LIMIT ?`;
  params.push(limit);
  const rows = db.prepare(sql).all(...params);
  res.json(rows);
});

router.get('/profit-estimate', (req, res) => {
  const from = req.query.from;
  const to = req.query.to;
  if (!from || !to) {
    return res.status(400).json({ error: 'Informe from e to (YYYY-MM-DD)' });
  }
  const lines = db
    .prepare(
      `SELECT si.product_id, si.quantity, p.cost_price, si.subtotal
       FROM sale_items si
       JOIN sales s ON s.id = si.sale_id
       JOIN products p ON p.id = si.product_id
       WHERE date(s.created_at) BETWEEN date(?) AND date(?)`
    )
    .all(from, to);
  let revenue = 0;
  let cost = 0;
  for (const l of lines) {
    revenue += l.subtotal;
    cost += l.quantity * l.cost_price;
  }
  revenue = Math.round(revenue * 100) / 100;
  cost = Math.round(cost * 100) / 100;
  const profit = Math.round((revenue - cost) * 100) / 100;
  res.json({ from, to, receita: revenue, custo_estimado: cost, lucro_estimado: profit });
});

export default router;

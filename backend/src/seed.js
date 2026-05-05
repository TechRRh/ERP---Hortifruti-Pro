import bcrypt from 'bcryptjs';
import { db, lastInsertId } from './db.js';
import { runMigrations } from './migrate.js';

export function seedIfEmpty() {
  runMigrations();
  const count = db.prepare('SELECT COUNT(*) as c FROM users').get().c;
  if (count > 0) return false;
  const adminHash = bcrypt.hashSync('admin123', 10);
  const opHash = bcrypt.hashSync('operador123', 10);
  db.prepare(
    `INSERT INTO users (username, password, role) VALUES (?, ?, 'admin'), (?, ?, 'operator')`
  ).run('admin', adminHash, 'operador', opHash);
  const adminId = db.prepare('SELECT id FROM users WHERE username = ?').get('admin').id;
  const products = [
    ['Banana Prata', 'Frutas', 'kg', 3.5, 6.9, 80],
    ['Tomate', 'Legumes', 'kg', 4.2, 8.5, 45],
    ['Alface Crespa', 'Verduras', 'unidade', 1.8, 3.5, 12],
    ['Maçã Fuji', 'Frutas', 'kg', 7.0, 13.9, 25],
    ['Cenoura', 'Legumes', 'kg', 2.5, 5.2, 10],
    ['Limão Tahiti', 'Frutas', 'kg', 3.0, 6.0, 30],
    ['Brócolis', 'Verduras', 'unidade', 4.0, 7.9, 8],
    ['Manga Palmer', 'Frutas', 'kg', 5.5, 11.0, 15],
  ];
  const productIds = [];
  for (const p of products) {
    const info = db
      .prepare(
        `INSERT INTO products (name, category, unit, cost_price, sale_price, stock)
         VALUES (?, ?, ?, ?, ?, ?)`
      )
      .run(p[0], p[1], p[2], p[3], p[4], p[5]);
    const pid = lastInsertId(info);
    productIds.push(pid);
    db.prepare(
      `INSERT INTO stock_movements (product_id, movement_type, quantity, note)
       VALUES (?, 'entrada', ?, ?)`
    ).run(pid, p[5], 'Carga inicial');
  }
  const cust1 = db
    .prepare('INSERT INTO customers (name, phone, email) VALUES (?, ?, ?)')
    .run('Mercado Central', '(11) 3333-1000', 'compras@central.test');
  db.prepare('INSERT INTO customers (name, phone, email) VALUES (?, ?, ?)').run(
    'Padaria do José',
    '(11) 4444-2000',
    null
  );
  db.prepare(
    `INSERT INTO suppliers (name, phone, email, notes) VALUES (?, ?, ?, ?)`
  ).run('Distribuidora Verde', '(11) 2222-0000', 'contato@verde.test', 'Entrega terça e sexta');
  db.prepare(
    `INSERT INTO suppliers (name, phone, email, notes) VALUES (?, ?, ?, ?)`
  ).run('Horti Sul', '(21) 5555-7777', 'pedidos@hortisul.test', null);
  const saleTotal =
    3 * 6.9 +
    2 * 8.5 +
    4 * 3.5;
  const saleInfo = db
    .prepare('INSERT INTO sales (customer_id, user_id, total) VALUES (?, ?, ?)')
    .run(lastInsertId(cust1), adminId, Math.round(saleTotal * 100) / 100);
  const saleId = lastInsertId(saleInfo);
  const lines = [
    { pid: productIds[0], qty: 3, price: 6.9 },
    { pid: productIds[1], qty: 2, price: 8.5 },
    { pid: productIds[2], qty: 4, price: 3.5 },
  ];
  for (const line of lines) {
    const sub = Math.round(line.qty * line.price * 100) / 100;
    db.prepare(
      `INSERT INTO sale_items (sale_id, product_id, quantity, unit_price, subtotal)
       VALUES (?, ?, ?, ?, ?)`
    ).run(saleId, line.pid, line.qty, line.price, sub);
    db.prepare('UPDATE products SET stock = stock - ?, updated_at = datetime(\'now\') WHERE id = ?').run(
      line.qty,
      line.pid
    );
    db.prepare(
      `INSERT INTO stock_movements (product_id, movement_type, quantity, sale_id, note)
       VALUES (?, 'saida_venda', ?, ?, ?)`
    ).run(line.pid, line.qty, saleId, `Venda #${saleId}`);
  }
  db.prepare(
    `INSERT INTO financial_transactions (type, amount, description, sale_id, user_id)
     VALUES ('entrada', ?, ?, ?, ?)`
  ).run(Math.round(saleTotal * 100) / 100, `Venda #${saleId}`, saleId, adminId);
  db.prepare(
    `INSERT INTO financial_transactions (type, amount, description, user_id)
     VALUES ('saida', 120, 'Compra de embalagens e sacolas', ?)`
  ).run(adminId);
  return true;
}

const isMain = process.argv[1]?.endsWith('seed.js');
if (isMain) {
  runMigrations();
  const hasUsers = db.prepare('SELECT COUNT(*) as c FROM users').get().c;
  if (hasUsers > 0) {
    console.log('Base já possui dados. Para recriar, apague database/erp.db');
    process.exit(0);
  }
  seedIfEmpty();
  console.log('Seed concluído. admin / admin123 | operador / operador123');
}

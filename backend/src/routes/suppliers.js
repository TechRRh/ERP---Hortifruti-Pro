import { Router } from 'express';
import { db, lastInsertId } from '../db.js';
import { auth } from '../middleware/auth.js';

const router = Router();
router.use(auth);

router.get('/', (req, res) => {
  const rows = db.prepare('SELECT * FROM suppliers ORDER BY name COLLATE NOCASE').all();
  res.json(rows);
});

router.get('/:id', (req, res) => {
  const row = db.prepare('SELECT * FROM suppliers WHERE id = ?').get(req.params.id);
  if (!row) return res.status(404).json({ error: 'Fornecedor não encontrado' });
  res.json(row);
});

router.post('/', (req, res) => {
  const { name, phone, email, notes } = req.body || {};
  if (!name) return res.status(400).json({ error: 'Nome é obrigatório' });
  const info = db
    .prepare('INSERT INTO suppliers (name, phone, email, notes) VALUES (?, ?, ?, ?)')
    .run(name, phone || null, email || null, notes || null);
  const created = db.prepare('SELECT * FROM suppliers WHERE id = ?').get(lastInsertId(info));
  res.status(201).json(created);
});

router.put('/:id', (req, res) => {
  const { name, phone, email, notes } = req.body || {};
  if (!name) return res.status(400).json({ error: 'Nome é obrigatório' });
  const r = db
    .prepare('UPDATE suppliers SET name = ?, phone = ?, email = ?, notes = ? WHERE id = ?')
    .run(name, phone || null, email || null, notes || null, req.params.id);
  if (r.changes === 0) return res.status(404).json({ error: 'Fornecedor não encontrado' });
  const updated = db.prepare('SELECT * FROM suppliers WHERE id = ?').get(req.params.id);
  res.json(updated);
});

router.delete('/:id', (req, res) => {
  const r = db.prepare('DELETE FROM suppliers WHERE id = ?').run(req.params.id);
  if (r.changes === 0) return res.status(404).json({ error: 'Fornecedor não encontrado' });
  res.status(204).send();
});

export default router;

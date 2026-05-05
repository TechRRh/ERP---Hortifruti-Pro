import { Router } from 'express';
import bcrypt from 'bcryptjs';
import { db, lastInsertId } from '../db.js';
import { auth, adminOnly } from '../middleware/auth.js';
import { writeAudit } from '../audit.js';

const router = Router();
router.use(auth);
router.use(adminOnly);

router.get('/', (req, res) => {
  const rows = db
    .prepare('SELECT id, username, role, created_at FROM users ORDER BY username')
    .all();
  res.json(rows);
});

router.post('/', (req, res) => {
  const { username, password, role } = req.body || {};
  if (!username || !password || !role) {
    return res.status(400).json({ error: 'Usuário, senha e perfil são obrigatórios' });
  }
  if (!['admin', 'operator'].includes(role)) {
    return res.status(400).json({ error: 'Perfil inválido' });
  }
  const hash = bcrypt.hashSync(password, 10);
  try {
    const info = db
      .prepare('INSERT INTO users (username, password, role) VALUES (?, ?, ?)')
      .run(username, hash, role);
    const newUserId = lastInsertId(info);
    const created = db
      .prepare('SELECT id, username, role, created_at FROM users WHERE id = ?')
      .get(newUserId);
    writeAudit(req, 'user.create', 'user', newUserId, { username, role });
    res.status(201).json(created);
  } catch {
    res.status(400).json({ error: 'Usuário já existe' });
  }
});

router.delete('/:id', (req, res) => {
  if (Number(req.params.id) === req.user.id) {
    return res.status(400).json({ error: 'Não é possível excluir o próprio usuário' });
  }
  const target = db.prepare('SELECT id, username FROM users WHERE id = ?').get(req.params.id);
  if (!target) return res.status(404).json({ error: 'Usuário não encontrado' });
  const r = db.prepare('DELETE FROM users WHERE id = ?').run(req.params.id);
  if (r.changes === 0) return res.status(404).json({ error: 'Usuário não encontrado' });
  writeAudit(req, 'user.delete', 'user', Number(req.params.id), { username: target.username });
  res.status(204).send();
});

export default router;

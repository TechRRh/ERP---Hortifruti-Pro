import jwt from 'jsonwebtoken';

const secret = () => process.env.JWT_SECRET || 'dev_local_secret';

export function auth(req, res, next) {
  const header = req.headers.authorization;
  if (!header || !header.startsWith('Bearer ')) {
    return res.status(401).json({ error: 'Não autorizado' });
  }
  try {
    const token = header.slice(7);
    req.user = jwt.verify(token, secret());
    next();
  } catch {
    res.status(401).json({ error: 'Token inválido ou expirado' });
  }
}

export function adminOnly(req, res, next) {
  if (req.user.role !== 'admin') {
    return res.status(403).json({ error: 'Apenas administradores' });
  }
  next();
}

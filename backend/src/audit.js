import { db } from './db.js';

export function writeAudit(req, action, entity, entityId, details) {
  const uid = req.user?.id ?? null;
  const uname = req.user?.username ?? null;
  let detailsStr = null;
  if (details != null) {
    try {
      detailsStr = typeof details === 'string' ? details : JSON.stringify(details);
    } catch {
      detailsStr = String(details);
    }
  }
  db.prepare(
    `INSERT INTO audit_logs (user_id, username, action, entity, entity_id, details)
     VALUES (?, ?, ?, ?, ?, ?)`
  ).run(uid, uname, action, entity, entityId ?? null, detailsStr);
}

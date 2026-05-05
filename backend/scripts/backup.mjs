import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const rootDir = path.join(__dirname, '..', '..');
const dbPath = path.join(rootDir, 'database', 'erp.db');
const backupDir = path.join(rootDir, 'database', 'backups');

if (!fs.existsSync(dbPath)) {
  console.error('Banco não encontrado:', dbPath);
  process.exit(1);
}

if (!fs.existsSync(backupDir)) {
  fs.mkdirSync(backupDir, { recursive: true });
}

const stamp = new Date().toISOString().replace(/[:.]/g, '-').slice(0, 19);
const dest = path.join(backupDir, `erp-${stamp}.db`);

fs.copyFileSync(dbPath, dest);
const stats = fs.statSync(dest);
console.log('Backup criado:', dest);
console.log('Tamanho:', Math.round(stats.size / 1024), 'KB');

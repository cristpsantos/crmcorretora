/*
 * Cria uma cópia de segurança consistente do banco SQLite em backups/.
 * Usa VACUUM INTO, então pode rodar com o sistema aberto.
 */
const fs = require('fs');
const path = require('path');
const { DatabaseSync } = require('node:sqlite');

const DB_PATH = process.env.DB_PATH || path.join(__dirname, 'data', 'crm.db');
const BACKUP_DIR = path.join(__dirname, 'backups');

if (!fs.existsSync(DB_PATH)) {
  console.log('Nenhum banco de dados encontrado ainda. Use o SeguroCRM antes de fazer backup.');
  process.exit(0);
}

function pad(n) {
  return String(n).padStart(2, '0');
}

const now = new Date();
const stamp =
  `${now.getFullYear()}${pad(now.getMonth() + 1)}${pad(now.getDate())}-` +
  `${pad(now.getHours())}${pad(now.getMinutes())}${pad(now.getSeconds())}`;

fs.mkdirSync(BACKUP_DIR, { recursive: true });
const out = path.join(BACKUP_DIR, `crm-${stamp}.db`);

const db = new DatabaseSync(DB_PATH);
try {
  db.exec(`VACUUM INTO '${out.replace(/'/g, "''")}'`);
} finally {
  db.close();
}

const sizeKb = (fs.statSync(out).size / 1024).toFixed(1);
console.log(`Backup criado: ${out} (${sizeKb} KB)`);
console.log('Para restaurar: feche o SeguroCRM, substitua data\\crm.db pelo arquivo de backup');
console.log('e apague data\\crm.db-wal e data\\crm.db-shm, se existirem.');

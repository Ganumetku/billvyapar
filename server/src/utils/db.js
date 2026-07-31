const fs = require('fs');
const path = require('path');

// On Vercel, serverless filesystem is read-only except /tmp
const isVercel = process.env.VERCEL || process.env.NOW_REGION;
const DB_FILE = isVercel 
  ? path.join('/tmp', 'db.json') 
  : path.resolve(__dirname, '../data/db.json');

const BACKUP_DIR = isVercel 
  ? path.join('/tmp', 'backups') 
  : path.resolve(__dirname, '../data/backups');

// Ensure data and backup folders exist
function ensureDb() {
  try {
    const dir = path.dirname(DB_FILE);
    if (!fs.existsSync(dir)) {
      fs.mkdirSync(dir, { recursive: true });
    }

    if (!fs.existsSync(BACKUP_DIR)) {
      fs.mkdirSync(BACKUP_DIR, { recursive: true });
    }

    if (!fs.existsSync(DB_FILE)) {
      const initialData = {
        profiles: {},
        items: {},
        customers: {},
        invoices: {},
        counters: {},
        subscriptions: {}
      };
      fs.writeFileSync(DB_FILE, JSON.stringify(initialData, null, 2), 'utf8');
    }
  } catch (err) {
    console.warn('Filesystem init warning:', err.message);
  }
}

function readDb() {
  try {
    ensureDb();
    if (!fs.existsSync(DB_FILE)) {
      return { profiles: {}, items: {}, customers: {}, invoices: {}, counters: {}, subscriptions: {} };
    }
    const raw = fs.readFileSync(DB_FILE, 'utf8');
    return JSON.parse(raw);
  } catch (err) {
    console.error('Error reading database file:', err);
    return { profiles: {}, items: {}, customers: {}, invoices: {}, counters: {}, subscriptions: {} };
  }
}

let lastBackupDate = '';

function backupDb(data) {
  try {
    ensureDb();
    const today = new Date().toISOString().split('T')[0]; // YYYY-MM-DD
    
    if (lastBackupDate !== today) {
      const backupPath = path.join(BACKUP_DIR, `db_backup_${today}.json`);
      fs.writeFileSync(backupPath, JSON.stringify(data, null, 2), 'utf8');
      lastBackupDate = today;
    }
  } catch (err) {
    // Ignore backup write errors on serverless
  }
}

function writeDb(data) {
  try {
    ensureDb();
    fs.writeFileSync(DB_FILE, JSON.stringify(data, null, 2), 'utf8');
    backupDb(data);
  } catch (err) {
    console.error('Error writing database file:', err);
  }
}

module.exports = {
  readDb,
  writeDb,
  backupDb
};

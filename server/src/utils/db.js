const fs = require('fs');
const path = require('path');

const DB_FILE = path.resolve(__dirname, '../data/db.json');
const BACKUP_DIR = path.resolve(__dirname, '../data/backups');

// Ensure data and backup folders exist
function ensureDb() {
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
}

function readDb() {
  try {
    ensureDb();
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
    
    // Perform automated daily rolling backup
    if (lastBackupDate !== today) {
      const backupPath = path.join(BACKUP_DIR, `db_backup_${today}.json`);
      fs.writeFileSync(backupPath, JSON.stringify(data, null, 2), 'utf8');
      lastBackupDate = today;
      console.log(`[Backup Engine] Automatic daily database backup saved to ${backupPath}`);
    }
  } catch (err) {
    console.error('[Backup Engine] Error creating automatic backup:', err);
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

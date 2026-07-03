const sqlite3 = require('sqlite3').verbose();
const path = require('path');

const db = new sqlite3.Database(path.join(__dirname, 'graphreader.db'));

// 启用外键约束，使 ON DELETE CASCADE 生效
db.run('PRAGMA foreign_keys = ON');

function run(sql, params = []) {
  return new Promise((resolve, reject) => {
    db.run(sql, params, function (err) {
      if (err) reject(err);
      else resolve({ lastID: this.lastID, changes: this.changes });
    });
  });
}

function get(sql, params = []) {
  return new Promise((resolve, reject) => {
    db.get(sql, params, (err, row) => {
      if (err) reject(err);
      else resolve(row);
    });
  });
}

function all(sql, params = []) {
  return new Promise((resolve, reject) => {
    db.all(sql, params, (err, rows) => {
      if (err) reject(err);
      else resolve(rows);
    });
  });
}

async function addColumnIfMissing(table, column, def) {
  const cols = await all(`PRAGMA table_info(${table})`);
  if (!cols.find(c => c.name === column)) {
    try {
      await run(`ALTER TABLE ${table} ADD COLUMN ${column} ${def}`);
    } catch (err) {
      console.warn(`Migration ${table}.${column} skipped:`, err.message);
    }
  }
}

async function init() {
  await run(`
    CREATE TABLE IF NOT EXISTS documents (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      filename TEXT NOT NULL,
      originalName TEXT NOT NULL,
      type TEXT NOT NULL,
      size INTEGER,
      textContent TEXT,
      summary TEXT,
      keywords TEXT,
      status TEXT DEFAULT 'pending',
      createdAt DATETIME DEFAULT CURRENT_TIMESTAMP
    )
  `);

  // 迁移：为旧数据库补充 keywords 列
  await addColumnIfMissing('documents', 'keywords', 'TEXT');

  await run(`
    CREATE TABLE IF NOT EXISTS entities (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      documentId INTEGER,
      name TEXT NOT NULL,
      type TEXT,
      occurrences INTEGER DEFAULT 1,
      positions TEXT,
      FOREIGN KEY (documentId) REFERENCES documents(id) ON DELETE CASCADE
    )
  `);

  await run(`
    CREATE TABLE IF NOT EXISTS relations (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      documentId INTEGER,
      source TEXT NOT NULL,
      target TEXT NOT NULL,
      type TEXT,
      strength REAL DEFAULT 1.0,
      sentence TEXT,
      FOREIGN KEY (documentId) REFERENCES documents(id) ON DELETE CASCADE
    )
  `);

  await run(`
    CREATE TABLE IF NOT EXISTS graph_cache (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      documentId INTEGER UNIQUE,
      graphData TEXT,
      updatedAt DATETIME DEFAULT CURRENT_TIMESTAMP,
      FOREIGN KEY (documentId) REFERENCES documents(id) ON DELETE CASCADE
    )
  `);
}

module.exports = { db, run, get, all, init };

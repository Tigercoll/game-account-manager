import Database from 'better-sqlite3';
import path from 'path';
import { fileURLToPath } from 'url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

// 数据库文件路径
const DB_PATH = path.join(__dirname, 'game-account-manager.db');

// 初始化数据库
function initDatabase() {
  const db = new Database(DB_PATH);
  
  // 创建表
  db.exec(`
    CREATE TABLE IF NOT EXISTS characters (
      id TEXT PRIMARY KEY,
      name TEXT NOT NULL,
      equip_score INTEGER DEFAULT 0,
      created_at INTEGER DEFAULT (strftime('%s', 'now'))
    );

    CREATE TABLE IF NOT EXISTS dungeons (
      id TEXT PRIMARY KEY,
      name TEXT NOT NULL,
      reset_mode TEXT DEFAULT 'weekly',
      last_reset_time INTEGER DEFAULT (strftime('%s', 'now') * 1000),
      created_at INTEGER DEFAULT (strftime('%s', 'now'))
    );

    CREATE TABLE IF NOT EXISTS character_dungeons (
      character_id TEXT NOT NULL,
      dungeon_id TEXT NOT NULL,
      week_id TEXT NOT NULL,
      done INTEGER DEFAULT 0,
      progress TEXT,
      updated_at INTEGER DEFAULT (strftime('%s', 'now')),
      PRIMARY KEY (character_id, dungeon_id),
      FOREIGN KEY (character_id) REFERENCES characters(id) ON DELETE CASCADE,
      FOREIGN KEY (dungeon_id) REFERENCES dungeons(id) ON DELETE CASCADE
    );

    CREATE TABLE IF NOT EXISTS settings (
      key TEXT PRIMARY KEY,
      value TEXT NOT NULL
    );
  `);

  // 插入默认数据
  const checkDungeons = db.prepare('SELECT COUNT(*) as count FROM dungeons').get();
  if (checkDungeons.count === 0) {
    const now = Date.now();
    db.prepare(`INSERT INTO dungeons (id, name, reset_mode, last_reset_time) VALUES (?, ?, ?, ?)`).run('d1', '副本1', 'weekly', now);
    db.prepare(`INSERT INTO dungeons (id, name, reset_mode, last_reset_time) VALUES (?, ?, ?, ?)`).run('d2', '副本2', 'weekly', now);
  }

  return db;
}

export { initDatabase, DB_PATH };

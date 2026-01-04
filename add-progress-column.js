import Database from 'better-sqlite3';
import path from 'path';
import { fileURLToPath } from 'url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const DB_PATH = path.join(__dirname, 'server', 'game-account-manager.db');

try {
  const db = new Database(DB_PATH);
  db.exec('ALTER TABLE character_dungeons ADD COLUMN progress TEXT');
  console.log('✅ 成功添加 progress 列');
  db.close();
} catch (error) {
  if (error.message.includes('duplicate column name')) {
    console.log('ℹ️  progress 列已存在');
  } else {
    console.error('❌ 错误:', error.message);
  }
}

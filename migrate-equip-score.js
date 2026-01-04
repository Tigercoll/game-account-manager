// 数据库迁移：添加装分字段
import Database from 'better-sqlite3';

const db = new Database('./server/game-account-manager.db');

console.log('========================================');
console.log('数据库迁移：添加装分字段');
console.log('========================================\n');

try {
  // 检查是否已经有equip_score字段
  const tableInfo = db.prepare("PRAGMA table_info(characters)").all();
  const hasEquipScore = tableInfo.some(col => col.name === 'equip_score');
  
  if (hasEquipScore) {
    console.log('✓ equip_score字段已存在，无需迁移');
  } else {
    console.log('添加equip_score字段到characters表...');
    db.prepare('ALTER TABLE characters ADD COLUMN equip_score INTEGER DEFAULT 0').run();
    console.log('✓ 迁移完成！');
  }
  
  // 显示表结构
  console.log('\n当前characters表结构：');
  const columns = db.prepare("PRAGMA table_info(characters)").all();
  columns.forEach(col => {
    console.log(`  ${col.name}: ${col.type} ${col.dflt_value ? `(默认: ${col.dflt_value})` : ''}`);
  });
  
} catch (error) {
  console.error('迁移失败:', error.message);
}

db.close();
console.log('\n完成！');

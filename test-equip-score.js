// 测试装分同步
import Database from 'better-sqlite3';
import { syncFromJX3 } from './server/jx3-sync.js';

const db = new Database('./server/game-account-manager.db');

console.log('========================================');
console.log('装分同步测试');
console.log('========================================\n');

// 1. 查看当前数据库中的装分
console.log('1. 当前数据库中的角色装分：');
const chars = db.prepare('SELECT id, name, equip_score FROM characters').all();
if (chars.length === 0) {
  console.log('  数据库中没有角色\n');
} else {
  chars.forEach(c => {
    console.log(`  ${c.name}: ${c.equip_score || 0}`);
  });
  console.log('');
}

// 2. 读取JX3数据
console.log('2. 从JX3读取装分数据：');
try {
  const jx3Data = syncFromJX3();
  console.log(`  读取到 ${jx3Data.length} 个角色\n`);
  
  // 显示前10个角色的装分
  jx3Data.slice(0, 10).forEach(char => {
    console.log(`  ${char.name}: ${char.equipScore || 0}`);
  });
  console.log('');
  
  // 3. 匹配并更新装分
  console.log('3. 匹配并更新装分：');
  let updateCount = 0;
  
  jx3Data.forEach(jx3Char => {
    // 清理角色名称
    const cleanName = jx3Char.name.replace(/[·@].*$/, '').trim();
    
    // 查找匹配的角色
    let dbChar = db.prepare('SELECT * FROM characters WHERE name = ?').get(jx3Char.name);
    if (!dbChar) {
      dbChar = db.prepare('SELECT * FROM characters WHERE name = ?').get(cleanName);
    }
    
    if (dbChar && jx3Char.equipScore) {
      db.prepare('UPDATE characters SET equip_score = ? WHERE id = ?')
        .run(jx3Char.equipScore, dbChar.id);
      console.log(`  更新 ${dbChar.name}: ${jx3Char.equipScore}`);
      updateCount++;
    }
  });
  
  console.log(`\n  共更新 ${updateCount} 个角色的装分`);
  
  // 4. 显示更新后的结果
  console.log('\n4. 更新后的装分：');
  const updatedChars = db.prepare('SELECT name, equip_score FROM characters ORDER BY equip_score DESC').all();
  updatedChars.forEach(c => {
    console.log(`  ${c.name}: ${c.equip_score || 0}`);
  });
  
} catch (error) {
  console.error('  错误:', error.message);
}

db.close();
console.log('\n测试完成！');

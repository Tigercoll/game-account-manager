// 检查角色同步情况
import Database from 'better-sqlite3';
import { syncFromJX3 } from './server/jx3-sync.js';

const db = new Database('./server/game-account-manager.db');

console.log('========================================');
console.log('角色同步检查');
console.log('========================================\n');

// 1. 数据库中的角色
console.log('数据库中的角色 (18个):');
const dbChars = db.prepare('SELECT name FROM characters ORDER BY name').all();
const dbNames = new Set(dbChars.map(c => c.name));
dbChars.forEach(c => console.log('  ✓ ' + c.name));

// 2. JX3数据中的角色
console.log('\n从JX3读取的角色:');
try {
  const jx3Data = syncFromJX3();
  console.log(`  共 ${jx3Data.length} 个角色\n`);
  
  // 显示所有JX3角色
  jx3Data.forEach(char => {
    const cleanName = char.name.replace(/[·@].*$/, '').trim();
    const inDB = dbNames.has(char.name) || dbNames.has(cleanName);
    const status = inDB ? '✓' : '✗';
    console.log(`  ${status} ${char.name} (清理后: ${cleanName}) 装分: ${char.equipScore || 0}`);
  });
  
  // 3. 找出未同步的角色
  console.log('\n未同步到数据库的角色:');
  const missing = jx3Data.filter(jx3Char => {
    const cleanName = jx3Char.name.replace(/[·@].*$/, '').trim();
    return !dbNames.has(jx3Char.name) && !dbNames.has(cleanName);
  });
  
  if (missing.length === 0) {
    console.log('  无，所有角色都已同步');
  } else {
    missing.forEach(char => {
      const cleanName = char.name.replace(/[·@].*$/, '').trim();
      console.log(`  - ${char.name} (清理后: ${cleanName})`);
    });
  }
  
} catch (error) {
  console.error('读取JX3数据失败:', error.message);
}

db.close();
console.log('\n========================================');

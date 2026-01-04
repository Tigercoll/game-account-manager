import { syncFromJX3 } from './server/jx3-sync.js';
import { initDatabase } from './server/database.js';

// 读取JX3数据
const jx3Data = syncFromJX3();
const db = initDatabase();

console.log('\n===== JX3数据中的副本名称 =====');
const jx3DungeonNames = new Set();
jx3Data.forEach(char => {
  if (Object.keys(char.dungeons).length > 0) {
    console.log(`\n角色: ${char.name}`);
    Object.keys(char.dungeons).forEach(name => {
      jx3DungeonNames.add(name);
      console.log(`  - ${name} (done: ${char.dungeons[name].done})`);
    });
  }
});

console.log('\n===== 数据库中的副本名称 =====');
const dungeons = db.prepare('SELECT name FROM dungeons').all();
dungeons.forEach(d => {
  console.log(`  - ${d.name}`);
});

console.log('\n===== 唯一的JX3副本名称 =====');
[...jx3DungeonNames].forEach(name => {
  console.log(`  - ${name}`);
});

db.close();

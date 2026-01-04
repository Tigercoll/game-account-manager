import Database from 'better-sqlite3';
import { syncFromJX3 } from './server/jx3-sync.js';

const db = new Database('server/game-account-manager.db', { readonly: true });

const jx3Data = syncFromJX3();

// 副本ID映射
const dungeonIdMapping = {
  '231': '10人花月',
  '230': '25人英雄花月',
  '220': '10人龙门',
  '221': '25人英雄龙门',
  '236': '25人挑战仙侣',
  '237': '10人仙侣'
};

// 数据库中的副本
const dungeons = db.prepare('SELECT * FROM dungeons').all();

console.log('==== 副本匹配测试 ====\n');

console.log('JX3中有数据的角色:');
jx3Data.forEach(jx3Char => {
  const hasDungeonData = Object.keys(jx3Char.dungeons).length > 0;
  const hasDone = Object.values(jx3Char.dungeons).some(d => d.done);
  
  if (hasDone) {
    console.log(`\n角色: ${jx3Char.name}`);
    Object.entries(jx3Char.dungeons).forEach(([id, progress]) => {
      if (progress.done) {
        const mappedName = dungeonIdMapping[id];
        console.log(`  副本ID ${id} → 映射: ${mappedName} → 进度: ${progress.progress}`);
        
        // 检查数据库中是否有匹配的副本
        const matched = dungeons.filter(d => d.name.includes(mappedName || ''));
        console.log(`    数据库匹配: ${matched.map(d => d.name).join(', ') || '无'}`);
      }
    });
  }
});

db.close();

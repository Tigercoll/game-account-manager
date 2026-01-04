import Database from 'better-sqlite3';

const db = new Database('jx3-temp/dungeon_stat.v3.db', { readonly: true });

// 查询包含副本236的数据
const rows = db.prepare("SELECT name, progress_info FROM DungeonInfo WHERE progress_info LIKE '%236%' LIMIT 3").all();

console.log('包含副本236的角色:');
rows.forEach(row => {
  console.log(`\n角色: ${row.name}`);
  console.log(`数据: ${row.progress_info.substring(0, 200)}...`);
});

// 查询所有不同的副本ID
const allProgress = db.prepare('SELECT DISTINCT progress_info FROM DungeonInfo').all();
const dungeonIds = new Set();

allProgress.forEach(row => {
  const regex = /\[(\d+)\]/g;
  let match;
  while ((match = regex.exec(row.progress_info)) !== null) {
    dungeonIds.add(match[1]);
  }
});

console.log('\n\n所有副本ID:');
console.log([...dungeonIds].sort((a, b) => a - b).join(', '));

db.close();

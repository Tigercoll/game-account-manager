import Database from 'better-sqlite3';

const db = new Database('jx3-temp/dungeon_stat.v3.db', { readonly: true });

// 查看表结构
console.log('=== DungeonInfo 表结构 ===');
const schema = db.prepare("PRAGMA table_info(DungeonInfo)").all();
schema.forEach(col => {
  console.log(`${col.name} (${col.type})`);
});

// 查看一个角色的完整数据
console.log('\n=== 月半爷的完整数据 ===');
const role = db.prepare("SELECT * FROM DungeonInfo WHERE name LIKE '%月半爷%'").get();
if (role) {
  Object.entries(role).forEach(([key, value]) => {
    console.log(`${key}: ${value}`);
  });
}

db.close();

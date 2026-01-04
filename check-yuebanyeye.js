import Database from 'better-sqlite3';

const db = new Database('jx3-temp/dungeon_stat.v3.db', { readonly: true });

// 查询月半爷的数据
const row = db.prepare("SELECT name, progress_info FROM DungeonInfo WHERE name LIKE '%月半爷%'").get();

if (row) {
  console.log(`角色: ${row.name}`);
  console.log(`\n原始数据: ${row.progress_info}\n`);
  
  // 解析副本进度
  const regex = /\[(\d+)\]=\{([^}]+)\}/g;
  let match;
  
  console.log('副本进度详情:');
  while ((match = regex.exec(row.progress_info)) !== null) {
    const dungeonId = match[1];
    const values = match[2].split(',').map(v => v.trim());
    const trueCount = values.filter(v => v === 'true').length;
    const totalCount = values.length;
    
    console.log(`  副本ID ${dungeonId}: ${values.join(', ')} (${trueCount}/${totalCount})`);
  }
} else {
  console.log('未找到月半爷的数据');
}

db.close();

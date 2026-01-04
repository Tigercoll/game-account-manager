import Database from 'better-sqlite3';

const db = new Database('jx3-temp/dungeon_stat.v3.db', { readonly: true });

const rows = db.prepare('SELECT name, progress_info FROM DungeonInfo').all();

console.log('所有角色的副本236进度:\n');

rows.forEach(row => {
  const match = row.progress_info.match(/\[236\]=\{([^}]+)\}/);
  if (match) {
    const values = match[1].split(',').map(v => v.trim());
    const trueCount = values.filter(v => v === 'true').length;
    const totalCount = values.length;
    
    if (trueCount > 0) {
      console.log(`${row.name}: ${trueCount}/${totalCount} ✓`);
    }
  }
});

console.log('\n所有角色的副本237进度:\n');

rows.forEach(row => {
  const match = row.progress_info.match(/\[237\]=\{([^}]+)\}/);
  if (match) {
    const values = match[1].split(',').map(v => v.trim());
    const trueCount = values.filter(v => v === 'true').length;
    const totalCount = values.length;
    
    if (trueCount > 0) {
      console.log(`${row.name}: ${trueCount}/${totalCount} ✓`);
    }
  }
});

db.close();

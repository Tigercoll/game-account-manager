import Database from 'better-sqlite3';
import path from 'path';

const dbPath = 'D:\\SeasunGame\\Game\\JX3_CLASSIC\\bin\\classic_yq\\interface\\my#data\\!all-users@classic_yq\\userdata\\userdata.db';

try {
  const db = new Database(dbPath, { readonly: true });
  
  // 查看所有表
  console.log('=== 数据库表列表 ===');
  const tables = db.prepare("SELECT name FROM sqlite_master WHERE type='table'").all();
  tables.forEach(t => console.log(t.name));
  
  console.log('\n=== data 表结构 ===');
  const dataSchema = db.prepare("PRAGMA table_info(data)").all();
  dataSchema.forEach(col => {
    console.log(`${col.name} (${col.type})`);
  });
  
  console.log('\n=== data 表示例数据 ===');
  const data = db.prepare("SELECT * FROM data LIMIT 5").all();
  data.forEach((row, i) => {
    console.log(`\n记录 ${i + 1}:`);
    console.log(`key: ${row.key}`);
    if (row.value) {
      const valueStr = row.value.toString('utf8', 0, Math.min(100, row.value.length));
      console.log(`value (前100字符): ${valueStr}...`);
    }
  });
  
  db.close();
} catch (err) {
  console.error('错误:', err.message);
}

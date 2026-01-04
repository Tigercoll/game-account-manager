import Database from 'better-sqlite3';

const db = new Database('server/game-account-manager.db', { readonly: true });

console.log('数据库中的角色:');
const chars = db.prepare('SELECT id, name FROM characters').all();
chars.forEach(c => console.log(`  ${c.id}: ${c.name}`));

console.log('\n数据库中的副本:');
const dungeons = db.prepare('SELECT id, name FROM dungeons').all();
dungeons.forEach(d => console.log(`  ${d.id}: ${d.name}`));

db.close();

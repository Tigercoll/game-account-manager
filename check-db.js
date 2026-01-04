import Database from 'better-sqlite3';

const db = new Database('./server/game-account-manager.db');

console.log('\n===== 角色列表 =====');
const characters = db.prepare('SELECT * FROM characters').all();
console.log(characters);

console.log('\n===== 副本列表 =====');
const dungeons = db.prepare('SELECT * FROM dungeons').all();
console.log(dungeons);

console.log('\n===== 角色-副本关系 =====');
const characterDungeons = db.prepare('SELECT * FROM character_dungeons').all();
console.log(characterDungeons);

console.log('\n===== 设置 =====');
const settings = db.prepare('SELECT * FROM settings').all();
console.log(settings);

db.close();

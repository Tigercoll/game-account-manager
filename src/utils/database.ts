import initSqlJs from 'sql.js';
import type { Database } from 'sql.js';
import type { DataModel, Character, Dungeon, ResetMode } from '../components/AccountManager';

let SQL: any = null;
let db: Database | null = null;

// 初始化 SQL.js
export async function initDatabase(): Promise<void> {
  if (SQL) return;
  
  SQL = await initSqlJs({
    locateFile: (file: string) => `https://sql.js.org/dist/${file}`
  });
}

// 创建数据库表结构
export async function createTables(database: Database): Promise<void> {
  database.run(`
    CREATE TABLE IF NOT EXISTS dungeons (
      id TEXT PRIMARY KEY,
      name TEXT NOT NULL,
      resetMode TEXT DEFAULT 'weekly',
      lastResetTime INTEGER DEFAULT 0
    );
  `);

  database.run(`
    CREATE TABLE IF NOT EXISTS characters (
      id TEXT PRIMARY KEY,
      name TEXT NOT NULL
    );
  `);

  database.run(`
    CREATE TABLE IF NOT EXISTS character_dungeons (
      characterId TEXT NOT NULL,
      dungeonId TEXT NOT NULL,
      weekId TEXT NOT NULL,
      done INTEGER DEFAULT 0,
      PRIMARY KEY (characterId, dungeonId),
      FOREIGN KEY (characterId) REFERENCES characters(id) ON DELETE CASCADE,
      FOREIGN KEY (dungeonId) REFERENCES dungeons(id) ON DELETE CASCADE
    );
  `);

  database.run(`
    CREATE TABLE IF NOT EXISTS settings (
      key TEXT PRIMARY KEY,
      value TEXT NOT NULL
    );
  `);
}

// 从 Uint8Array 加载数据库
export async function loadDatabase(data: Uint8Array): Promise<Database> {
  await initDatabase();
  const database = new SQL.Database(data);
  await createTables(database);
  return database;
}

// 创建新数据库
export async function createNewDatabase(): Promise<Database> {
  await initDatabase();
  const database = new SQL.Database();
  await createTables(database);
  return database;
}

// 设置当前数据库实例
export function setCurrentDatabase(database: Database): void {
  db = database;
}

// 导出数据库为 Uint8Array
export function exportDatabase(database: Database): Uint8Array {
  return database.export();
}

// 保存副本
export function saveDungeon(database: Database, dungeon: Dungeon): void {
  const stmt = database.prepare(`
    INSERT OR REPLACE INTO dungeons (id, name, resetMode, lastResetTime)
    VALUES (?, ?, ?, ?)
  `);
  stmt.run([
    dungeon.id,
    dungeon.name,
    dungeon.resetMode || 'weekly',
    dungeon.lastResetTime || Date.now()
  ]);
  stmt.free();
}

// 删除副本
export function deleteDungeon(database: Database, dungeonId: string): void {
  database.run('DELETE FROM dungeons WHERE id = ?', [dungeonId]);
  database.run('DELETE FROM character_dungeons WHERE dungeonId = ?', [dungeonId]);
}

// 获取所有副本
export function getAllDungeons(database: Database): Dungeon[] {
  const stmt = database.prepare('SELECT * FROM dungeons ORDER BY name');
  const dungeons: Dungeon[] = [];
  
  while (stmt.step()) {
    const row = stmt.getAsObject();
    dungeons.push({
      id: row.id as string,
      name: row.name as string,
      resetMode: (row.resetMode as ResetMode) || 'weekly',
      lastResetTime: (row.lastResetTime as number) || Date.now()
    });
  }
  
  stmt.free();
  return dungeons;
}

// 保存角色
export function saveCharacter(database: Database, character: Character): void {
  // 保存角色基本信息
  const stmt = database.prepare(`
    INSERT OR REPLACE INTO characters (id, name)
    VALUES (?, ?)
  `);
  stmt.run([character.id, character.name]);
  stmt.free();

  // 删除旧的副本记录
  database.run('DELETE FROM character_dungeons WHERE characterId = ?', [character.id]);

  // 保存副本记录
  const dungeonStmt = database.prepare(`
    INSERT INTO character_dungeons (characterId, dungeonId, weekId, done)
    VALUES (?, ?, ?, ?)
  `);

  for (const [dungeonId, state] of Object.entries(character.dungeons)) {
    dungeonStmt.run([
      character.id,
      dungeonId,
      state.weekId,
      state.done ? 1 : 0
    ]);
  }

  dungeonStmt.free();
}

// 删除角色
export function deleteCharacter(database: Database, characterId: string): void {
  database.run('DELETE FROM characters WHERE id = ?', [characterId]);
  database.run('DELETE FROM character_dungeons WHERE characterId = ?', [characterId]);
}

// 获取所有角色
export function getAllCharacters(database: Database): Character[] {
  const stmt = database.prepare('SELECT * FROM characters ORDER BY name');
  const characters: Character[] = [];

  while (stmt.step()) {
    const row = stmt.getAsObject();
    const characterId = row.id as string;

    // 获取该角色的所有副本记录
    const dungeonStmt = database.prepare(`
      SELECT dungeonId, weekId, done
      FROM character_dungeons
      WHERE characterId = ?
    `);
    dungeonStmt.bind([characterId]);

    const dungeons: Record<string, { weekId: string; done: boolean }> = {};
    while (dungeonStmt.step()) {
      const dungeonRow = dungeonStmt.getAsObject();
      dungeons[dungeonRow.dungeonId as string] = {
        weekId: dungeonRow.weekId as string,
        done: (dungeonRow.done as number) === 1
      };
    }
    dungeonStmt.free();

    characters.push({
      id: characterId,
      name: row.name as string,
      dungeons
    });
  }

  stmt.free();
  return characters;
}

// 保存设置
export function saveSetting(database: Database, key: string, value: string): void {
  const stmt = database.prepare(`
    INSERT OR REPLACE INTO settings (key, value)
    VALUES (?, ?)
  `);
  stmt.run([key, value]);
  stmt.free();
}

// 获取设置
export function getSetting(database: Database, key: string): string | null {
  const stmt = database.prepare('SELECT value FROM settings WHERE key = ?');
  stmt.bind([key]);
  
  if (stmt.step()) {
    const value = stmt.getAsObject().value as string;
    stmt.free();
    return value;
  }
  
  stmt.free();
  return null;
}

// 保存完整数据模型
export function saveDataModel(database: Database, data: DataModel): void {
  // 保存副本
  data.dungeons.forEach(dungeon => saveDungeon(database, dungeon));

  // 保存角色
  data.characters.forEach(character => saveCharacter(database, character));

  // 保存设置
  saveSetting(database, 'lastResetWeekId', data.lastResetWeekId);
  if (data.resetMode) {
    saveSetting(database, 'resetMode', data.resetMode);
  }
  if (data.lastResetTime) {
    saveSetting(database, 'lastResetTime', data.lastResetTime.toString());
  }
}

// 加载完整数据模型
export function loadDataModel(database: Database): DataModel {
  const dungeons = getAllDungeons(database);
  const characters = getAllCharacters(database);
  const lastResetWeekId = getSetting(database, 'lastResetWeekId') || '';
  const resetMode = getSetting(database, 'resetMode') as ResetMode | undefined;
  const lastResetTime = getSetting(database, 'lastResetTime');

  return {
    dungeons,
    characters,
    lastResetWeekId,
    resetMode,
    lastResetTime: lastResetTime ? parseInt(lastResetTime) : undefined
  };
}

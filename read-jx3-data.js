// 剑网三数据复制和解析工具
import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';
import Database from 'better-sqlite3';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const JX3_DATA_DIR = 'D:\\SeasunGame\\Game\\JX3_CLASSIC\\bin\\classic_yq\\interface\\my#data';
const TEMP_DIR = path.join(__dirname, 'jx3-temp');

// 确保临时目录存在
if (!fs.existsSync(TEMP_DIR)) {
  fs.mkdirSync(TEMP_DIR, { recursive: true });
}

// 读取Lua格式的jx3dat文件
function parseLuaTable(content) {
  try {
    // 简单的Lua table解析
    const matches = content.match(/(\w+)\s*=\s*"([^"]+)"/g);
    const result = {};
    
    if (matches) {
      matches.forEach(match => {
        const [, key, value] = match.match(/(\w+)\s*=\s*"([^"]+)"/);
        result[key] = value;
      });
    }
    
    return result;
  } catch (err) {
    console.error('解析Lua失败:', err);
    return null;
  }
}

// 扫描所有角色目录
function findRoleDirectories() {
  console.log('扫描角色目录...\n');
  
  if (!fs.existsSync(JX3_DATA_DIR)) {
    console.error('数据目录不存在:', JX3_DATA_DIR);
    return [];
  }
  
  const dirs = fs.readdirSync(JX3_DATA_DIR);
  const roleDirs = dirs.filter(dir => {
    return dir.match(/^\d+@classic_yq$/) && fs.statSync(path.join(JX3_DATA_DIR, dir)).isDirectory();
  });
  
  console.log(`找到 ${roleDirs.length} 个角色目录\n`);
  return roleDirs;
}

// 复制并读取角色信息
function copyAndReadRoleInfo(roleDir) {
  const infoFile = path.join(JX3_DATA_DIR, roleDir, 'info.jx3dat');
  
  if (!fs.existsSync(infoFile)) {
    return null;
  }
  
  try {
    // 复制文件
    const tempFile = path.join(TEMP_DIR, `${roleDir}_info.jx3dat`);
    fs.copyFileSync(infoFile, tempFile);
    
    // 读取内容
    const content = fs.readFileSync(tempFile, 'utf-8');
    const info = parseLuaTable(content);
    
    return {
      roleId: roleDir.split('@')[0],
      name: info.name || '未知',
      server: info.server || info.server_origin || '未知',
      force: info.force_name || '未知',
      level: info.level || 0,
      ...info
    };
  } catch (err) {
    console.error(`读取角色信息失败 ${roleDir}:`, err.message);
    return null;
  }
}

// 复制并读取副本统计数据库
function copyAndReadDungeonStats() {
  const dungeonDb = path.join(JX3_DATA_DIR, '!all-users@classic_yq', 'userdata', 'role_statistics', 'dungeon_stat.v3.db');
  
  if (!fs.existsSync(dungeonDb)) {
    console.error('副本统计数据库不存在');
    return null;
  }
  
  try {
    // 复制数据库
    const tempDb = path.join(TEMP_DIR, 'dungeon_stat.v3.db');
    console.log('正在复制副本数据库...');
    fs.copyFileSync(dungeonDb, tempDb);
    console.log('✓ 副本数据库复制成功\n');
    
    // 打开数据库
    const db = new Database(tempDb, { readonly: true });
    
    // 查看表结构
    const tables = db.prepare("SELECT name FROM sqlite_master WHERE type='table'").all();
    console.log('数据库表:', tables.map(t => t.name).join(', '));
    console.log('');
    
    // 尝试读取数据
    const tableName = tables[0]?.name;
    if (tableName) {
      const columns = db.prepare(`PRAGMA table_info(${tableName})`).all();
      console.log(`表 "${tableName}" 的列:`, columns.map(c => c.name).join(', '));
      console.log('');
      
      const rows = db.prepare(`SELECT * FROM ${tableName} LIMIT 10`).all();
      console.log(`前10条记录:`);
      rows.forEach(row => {
        console.log(row);
      });
    }
    
    db.close();
    return tempDb;
  } catch (err) {
    console.error('读取副本数据库失败:', err.message);
    return null;
  }
}

// 主函数
async function main() {
  console.log('========================================');
  console.log('剑网三数据读取工具');
  console.log('========================================\n');
  
  console.log(`数据目录: ${JX3_DATA_DIR}\n`);
  console.log(`临时目录: ${TEMP_DIR}\n`);
  
  // 1. 扫描角色
  const roleDirs = findRoleDirectories();
  
  if (roleDirs.length > 0) {
    console.log('读取角色信息...\n');
    
    const roles = [];
    for (const roleDir of roleDirs.slice(0, 10)) { // 只读前10个
      const info = copyAndReadRoleInfo(roleDir);
      if (info) {
        roles.push(info);
        console.log(`✓ ${info.name} (${info.server}) - ${info.force}`);
      }
    }
    
    if (roleDirs.length > 10) {
      console.log(`... 还有 ${roleDirs.length - 10} 个角色\n`);
    }
    
    // 保存角色列表
    const rolesFile = path.join(TEMP_DIR, 'roles.json');
    fs.writeFileSync(rolesFile, JSON.stringify(roles, null, 2));
    console.log(`\n角色列表已保存: ${rolesFile}\n`);
  }
  
  // 2. 读取副本统计
  console.log('========================================\n');
  copyAndReadDungeonStats();
  
  console.log('\n========================================');
  console.log('读取完成！');
  console.log('========================================');
}

main().catch(console.error);

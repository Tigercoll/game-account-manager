import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';
import Database from 'better-sqlite3';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const CONFIG_PATH = path.join(__dirname, '..', 'jx3-config.json');
const TEMP_DIR = path.join(__dirname, 'jx3-temp');

// 读取配置文件获取剑三数据路径
function getJX3DataPath() {
  try {
    if (fs.existsSync(CONFIG_PATH)) {
      const config = JSON.parse(fs.readFileSync(CONFIG_PATH, 'utf-8'));
      if (config.jx3DataPath) {
        return config.jx3DataPath;
      }
    }
  } catch (error) {
    console.error('读取配置文件失败:', error);
  }
  
  // 返回默认路径
  return 'D:\\SeasunGame\\Game\\JX3_CLASSIC\\bin\\classic_yq\\interface\\my#data\\!all-users@classic_yq\\userdata\\role_statistics\\dungeon_stat.v3.db';
}

// 副本ID映射
const DUNGEON_MAP = {
  '231': '花月',
  '230': '英雄花月',
  '220': '龙门',
  '221': '英雄龙门',
  '236': '25人挑战仙侣',
  '237': '10人挑战仙侣'
};

// 确保临时目录存在
if (!fs.existsSync(TEMP_DIR)) {
  fs.mkdirSync(TEMP_DIR, { recursive: true });
}

// 解析progress_info字段
function parseProgressInfo(progressStr) {
  if (!progressStr) return {};
  
  const result = {};
  const regex = /\[(\d+)\]=\{([^}]+)\}/g;
  let match;
  
  while ((match = regex.exec(progressStr)) !== null) {
    const dungeonId = match[1];
    const progress = match[2].split(',').map(v => v.trim() === 'true');
    const doneCount = progress.filter(v => v).length;
    const totalCount = progress.length;
    
    result[dungeonId] = {
      done: doneCount === totalCount,
      progress: `${doneCount}/${totalCount}`
    };
  }
  
  return result;
}

// 复制并读取副本数据
export function syncFromJX3() {
  const jx3DataPath = getJX3DataPath();
  
  if (!fs.existsSync(jx3DataPath)) {
    throw new Error(`剑网三数据文件不存在: ${jx3DataPath}`);
  }
  
  try {
    // 复制数据库
    const tempDb = path.join(TEMP_DIR, `dungeon_stat_${Date.now()}.db`);
    fs.copyFileSync(jx3DataPath, tempDb);
    
    // 读取数据
    const db = new Database(tempDb, { readonly: true });
    const rows = db.prepare('SELECT * FROM DungeonInfo').all();
    db.close();
    
    // 删除临时文件
    fs.unlinkSync(tempDb);
    
    // 解析数据
    const characters = rows.map(row => ({
      name: row.name,
      server: row.server,
      equipScore: row.equip_score || 0,
      dungeons: parseProgressInfo(row.progress_info)
    }));
    
    return characters;
  } catch (err) {
    throw new Error(`读取剑网三数据失败: ${err.message}`);
  }
}

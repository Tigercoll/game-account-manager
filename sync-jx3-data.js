// 同步剑网三副本数据到系统
import Database from 'better-sqlite3';
import path from 'path';
import { fileURLToPath } from 'url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const TEMP_DB = path.join(__dirname, 'jx3-temp', 'dungeon_stat.v3.db');

// 副本ID映射
const DUNGEON_MAP = {
  '231': '花月',
  '220': '龙门',
  '221': '英雄龙门',
  '230': '英雄花月',
  '236': '25人挑战仙侣',
  '237': '10人挑战仙侣'
};

// 解析progress_info字段 (Lua table格式)
function parseProgressInfo(progressStr) {
  if (!progressStr) return {};
  
  const result = {};
  // 匹配 [231]={true,false,true}
  const regex = /\[(\d+)\]=\{([^}]+)\}/g;
  let match;
  
  while ((match = regex.exec(progressStr)) !== null) {
    const dungeonId = match[1];
    const progress = match[2].split(',').map(v => v.trim() === 'true');
    
    // 计算完成数量
    const doneCount = progress.filter(v => v).length;
    const totalCount = progress.length;
    const isDone = doneCount === totalCount;
    
    result[dungeonId] = {
      progress,
      done: doneCount,
      total: totalCount,
      finished: isDone
    };
  }
  
  return result;
}

// 读取剑网三副本数据
function readJX3DungeonData() {
  try {
    const db = new Database(TEMP_DB, { readonly: true });
    const rows = db.prepare('SELECT * FROM DungeonInfo').all();
    db.close();
    
    return rows.map(row => {
      const dungeonData = parseProgressInfo(row.progress_info);
      
      return {
        name: row.name,
        server: row.server,
        guid: row.guid,
        level: row.level,
        equipScore: row.equip_score,
        dungeons: dungeonData,
        updateTime: row.time
      };
    });
  } catch (err) {
    console.error('读取数据失败:', err.message);
    return [];
  }
}

// 同步到系统数据库
async function syncToSystem() {
  console.log('========================================');
  console.log('同步剑网三副本数据');
  console.log('========================================\n');
  
  const jx3Data = readJX3DungeonData();
  console.log(`读取到 ${jx3Data.length} 个角色的副本数据\n`);
  
  // 显示数据
  jx3Data.forEach(char => {
    console.log(`\n角色: ${char.name} (${char.server})`);
    console.log(`装分: ${char.equipScore}`);
    console.log('副本进度:');
    
    Object.entries(char.dungeons).forEach(([dungeonId, data]) => {
      const dungeonName = DUNGEON_MAP[dungeonId] || `副本${dungeonId}`;
      const status = data.finished ? '✓ 已完成' : `${data.done}/${data.total}`;
      console.log(`  ${dungeonName}: ${status}`);
    });
  });
  
  // 筛选需要同步的角色
  const namesToSync = [
    '月半爷', '桂爷', '炮二爷', '秀二爷', '策二爷', '藏二爷',
    '喵二爷', '虾噗噗', '中意你', '桂花蜜糖', '鸽二爷', '炮二萝',
    '桂包包', '恭喜你', '祝福你', '虾菜菜', '桃阿包', '破壁长歌',
    '丐包包', '胖包包'
  ];
  
  const toSync = jx3Data.filter(char => namesToSync.includes(char.name));
  
  console.log(`\n========================================`);
  console.log(`匹配到 ${toSync.length} 个角色需要同步`);
  console.log(`========================================\n`);
  
  toSync.forEach(char => {
    console.log(`✓ ${char.name}`);
    // TODO: 调用API同步到系统
    // await syncCharacterDungeons(char);
  });
  
  console.log('\n提示: 需要实现API调用来更新系统数据库');
  console.log('建议: 创建 /api/sync-jx3 接口来处理同步');
}

syncToSystem().catch(console.error);

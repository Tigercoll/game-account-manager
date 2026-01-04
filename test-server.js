import express from 'express';
import cors from 'cors';
import Database from 'better-sqlite3';
import { syncFromJX3 } from './server/jx3-sync.js';

const app = express();
const PORT = 3002;

app.use(cors());
app.use(express.json());

// 简单的测试接口
app.get('/test', (req, res) => {
  res.json({ status: 'ok', message: 'Server is running!' });
});

// 同步接口
app.post('/api/sync-jx3', (req, res) => {
  try {
    console.log('开始同步...');
    const jx3Data = syncFromJX3();
    console.log(`获取到 ${jx3Data.length} 个角色`);
    
    const db = new Database('server/game-account-manager.db');
    
    // 副本ID映射
    const dungeonIdMapping = {
      '231': '10人花月',
      '230': '25人英雄花月',
      '220': '10人龙门',
      '221': '25人英雄龙门',
      '236': '25人挑战仙侣',
      '237': '10人仙侣'
    };
    
    const stats = {
      totalCharacters: jx3Data.length,
      synced: 0,
      updates: []
    };
    
    // 遍历角色
    jx3Data.forEach(jx3Char => {
      // 清理角色名称
      const cleanName = jx3Char.name.replace(/[·@].*$/, '').trim();
      
      // 查找角色
      let dbChar = db.prepare('SELECT * FROM characters WHERE name = ?').get(jx3Char.name);
      if (!dbChar) {
        dbChar = db.prepare('SELECT * FROM characters WHERE name = ?').get(cleanName);
      }
      
      if (dbChar) {
        stats.synced++;
        
        const dungeons = db.prepare('SELECT * FROM dungeons').all();
        const weekId = db.prepare('SELECT value FROM settings WHERE key = ?').get('lastResetWeekId')?.value || '2026-W01';
        
        dungeons.forEach(dungeon => {
          let isDone = false;
          
          Object.entries(jx3Char.dungeons).forEach(([jx3DungeonId, progress]) => {
            const mappedName = dungeonIdMapping[jx3DungeonId];
            
            if (mappedName && dungeon.name.includes(mappedName)) {
              isDone = progress.done;
              if (isDone) {
                stats.updates.push(`${cleanName} - ${dungeon.name} ✓`);
              }
            }
          });
          
          db.prepare(`
            INSERT INTO character_dungeons (character_id, dungeon_id, week_id, done)
            VALUES (?, ?, ?, ?)
            ON CONFLICT(character_id, dungeon_id) DO UPDATE SET
              done = excluded.done,
              week_id = excluded.week_id,
              updated_at = strftime('%s', 'now')
          `).run(dbChar.id, dungeon.id, weekId, isDone ? 1 : 0);
        });
      }
    });
    
    db.close();
    
    res.json({
      success: true,
      message: `成功同步 ${stats.synced}/${stats.totalCharacters} 个角色，更新了 ${stats.updates.length} 个副本状态`,
      stats
    });
  } catch (error) {
    console.error('同步失败:', error);
    res.status(500).json({ error: error.message });
  }
});

app.listen(PORT, () => {
  console.log(`✅ 测试服务器运行在 http://localhost:${PORT}`);
});

import express from 'express';
import cors from 'cors';
import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';
import { initDatabase, DB_PATH } from './database.js';
import { syncFromJX3 } from './jx3-sync.js';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const app = express();
const PORT = 3001;
const CONFIG_PATH = path.join(__dirname, '..', 'jx3-config.json');

// 中间件
app.use(cors());
app.use(express.json());

// 初始化数据库
const db = initDatabase();

// 获取所有数据
app.get('/api/data', (req, res) => {
  try {
    // 获取角色
    const characters = db.prepare('SELECT * FROM characters ORDER BY created_at').all();
    
    // 获取副本
    const dungeons = db.prepare('SELECT * FROM dungeons ORDER BY created_at').all();
    
    // 获取所有角色-副本关系
    const characterDungeons = db.prepare('SELECT * FROM character_dungeons').all();
    
    // 组装数据
    const data = {
      characters: characters.map(char => ({
        id: char.id,
        name: char.name,
        equipScore: char.equip_score || 0,
        dungeons: {}
      })),
      dungeons: dungeons.map(d => ({
        id: d.id,
        name: d.name,
        resetMode: d.reset_mode,
        lastResetTime: d.last_reset_time
      })),
      lastResetWeekId: db.prepare('SELECT value FROM settings WHERE key = ?').get('lastResetWeekId')?.value || '',
      resetMode: 'weekly',
      lastResetTime: Date.now()
    };

    // 填充角色的副本数据
    characterDungeons.forEach(cd => {
      const char = data.characters.find(c => c.id === cd.character_id);
      if (char) {
        char.dungeons[cd.dungeon_id] = {
          weekId: cd.week_id,
          done: Boolean(cd.done),
          progress: cd.progress || undefined
        };
      }
    });

    res.json(data);
  } catch (error) {
    console.error('获取数据失败:', error);
    res.status(500).json({ error: '获取数据失败' });
  }
});

// 保存所有数据
app.post('/api/data', (req, res) => {
  try {
    const { characters, dungeons, lastResetWeekId } = req.body;

    db.transaction(() => {
      // 更新设置
      db.prepare('INSERT OR REPLACE INTO settings (key, value) VALUES (?, ?)').run('lastResetWeekId', lastResetWeekId || '');

      // 清空并重新插入角色
      db.prepare('DELETE FROM characters').run();
      const insertChar = db.prepare('INSERT INTO characters (id, name, equip_score) VALUES (?, ?, ?)');
      characters.forEach(char => {
        insertChar.run(char.id, char.name, char.equipScore || 0);
      });

      // 清空并重新插入副本
      db.prepare('DELETE FROM dungeons').run();
      const insertDungeon = db.prepare('INSERT INTO dungeons (id, name, reset_mode, last_reset_time) VALUES (?, ?, ?, ?)');
      dungeons.forEach(d => {
        insertDungeon.run(d.id, d.name, d.resetMode || 'weekly', d.lastResetTime || Date.now());
      });

      // 清空并重新插入角色-副本关系
      db.prepare('DELETE FROM character_dungeons').run();
      const insertCD = db.prepare('INSERT INTO character_dungeons (character_id, dungeon_id, week_id, done, progress) VALUES (?, ?, ?, ?, ?)');
      characters.forEach(char => {
        Object.entries(char.dungeons || {}).forEach(([dungeonId, state]) => {
          insertCD.run(char.id, dungeonId, state.weekId, state.done ? 1 : 0, state.progress || null);
        });
      });
    })();

    res.json({ success: true });
  } catch (error) {
    console.error('保存数据失败:', error);
    res.status(500).json({ error: '保存数据失败' });
  }
});

// 从剑网三同步数据
app.post('/api/sync-jx3', (req, res) => {
  try {
    const { selectedCharacters, selectedDungeonIds } = req.body; // 接收选择的角色和副本列表
    const jx3Data = syncFromJX3();
    
    // 副本ID到名称的映射 (根据JX3数据文件)
    const dungeonIdMapping = {
      '231': '25人花月',
      '230': '25人英雄花月',
      '220': '25人龙门',
      '221': '25人英雄龙门',
      '236': '25人挑战仙侣',
      '237': '10人仙侣'
    };
    
    // 如果指定了副本ID列表，只处理这些副本
    const dungeonIdsToSync = selectedDungeonIds && selectedDungeonIds.length > 0
      ? selectedDungeonIds
      : Object.keys(dungeonIdMapping);
    
    // 如果指定了角色列表，则只同步这些角色
    const charactersToSync = selectedCharacters && selectedCharacters.length > 0
      ? jx3Data.filter(char => selectedCharacters.includes(char.name))
      : jx3Data;
    
    // 统计信息
    const stats = {
      totalCharacters: jx3Data.length,
      selectedCount: selectedCharacters ? selectedCharacters.length : jx3Data.length,
      synced: 0,
      dungeonsAdded: 0,
      updates: []
    };
    
    db.transaction(() => {
      // 1. 首先确保所有副本都存在于数据库中
      Object.entries(dungeonIdMapping).forEach(([jx3Id, dungeonName]) => {
        const existing = db.prepare('SELECT * FROM dungeons WHERE name = ?').get(dungeonName);
        if (!existing) {
          // 生成新的副本ID
          const newId = `d_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`;
          db.prepare('INSERT INTO dungeons (id, name, reset_mode, last_reset_time) VALUES (?, ?, ?, ?)')
            .run(newId, dungeonName, 'weekly', Date.now());
          stats.dungeonsAdded++;
          console.log(`自动添加副本: ${dungeonName} (JX3 ID: ${jx3Id})`);
        }
      });
      
      // 2. 遍历角色，更新数据库
      charactersToSync.forEach(jx3Char => {
        // 清理角色名称（移除服务器后缀）
        const cleanName = jx3Char.name.replace(/[·@].*$/, '').trim();
        
        // 查找匹配的角色（先尝试精确匹配，再尝试清理后的名称）
        let dbChar = db.prepare('SELECT * FROM characters WHERE name = ?').get(jx3Char.name);
        if (!dbChar) {
          dbChar = db.prepare('SELECT * FROM characters WHERE name = ?').get(cleanName);
        }
        
        // 如果角色不存在，自动创建
        if (!dbChar) {
          const newId = `char_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`;
          db.prepare('INSERT INTO characters (id, name, equip_score) VALUES (?, ?, ?)')
            .run(newId, cleanName, jx3Char.equipScore || 0);
          dbChar = { id: newId, name: cleanName, equip_score: jx3Char.equipScore || 0 };
          console.log(`自动添加角色: ${cleanName} (装分: ${jx3Char.equipScore || 0})`);
        }
        
        stats.synced++;
        
        // 更新角色装分
        if (jx3Char.equipScore) {
          db.prepare('UPDATE characters SET equip_score = ? WHERE id = ?')
            .run(jx3Char.equipScore, dbChar.id);
        }
        
        // 获取所有副本
        const dungeons = db.prepare('SELECT * FROM dungeons').all();
        const weekId = db.prepare('SELECT value FROM settings WHERE key = ?').get('lastResetWeekId')?.value || '2026-W01';
        
        dungeons.forEach(dungeon => {
          // 查找匹配的副本进度
          let isDone = false;
          let progressStr = '';
          
          // 遍历JX3数据中的副本ID（只处理选中的副本）
          Object.entries(jx3Char.dungeons).forEach(([jx3DungeonId, progress]) => {
            // 检查是否在选中的副本列表中
            if (!dungeonIdsToSync.includes(jx3DungeonId)) {
              return; // 跳过未选中的副本
            }
            
            // 通过ID映射找到副本名称
            const mappedName = dungeonIdMapping[jx3DungeonId];
            
            if (mappedName && dungeon.name.includes(mappedName)) {
              isDone = progress.done;
              progressStr = progress.progress;
              if (isDone || progressStr !== '0/0') {
                stats.updates.push(`${cleanName} - ${dungeon.name} ${isDone ? '✓' : progressStr}`);
              }
            }
          });
          
          // 更新或插入副本进度
          db.prepare(`
            INSERT INTO character_dungeons (character_id, dungeon_id, week_id, done, progress)
            VALUES (?, ?, ?, ?, ?)
            ON CONFLICT(character_id, dungeon_id) DO UPDATE SET
              done = excluded.done,
              week_id = excluded.week_id,
              progress = excluded.progress,
              updated_at = strftime('%s', 'now')
          `).run(dbChar.id, dungeon.id, weekId, isDone ? 1 : 0, progressStr || null);
        });
      });
    })();
    
    let message = selectedCharacters && selectedCharacters.length > 0
      ? `成功同步 ${stats.synced}/${stats.selectedCount} 个角色`
      : `成功同步 ${stats.synced}/${stats.totalCharacters} 个角色`;
    
    if (selectedDungeonIds && selectedDungeonIds.length > 0 && selectedDungeonIds.length < Object.keys(dungeonIdMapping).length) {
      message += `，${selectedDungeonIds.length} 个副本`;
    }
    
    if (stats.dungeonsAdded > 0) {
      message += `，自动添加了 ${stats.dungeonsAdded} 个副本`;
    }
    if (stats.updates.length > 0) {
      message += `，更新了 ${stats.updates.length} 个副本状态`;
    }
    
    res.json({ 
      success: true, 
      message,
      stats 
    });
  } catch (error) {
    console.error('同步失败:', error);
    res.status(500).json({ error: error.message });
  }
});

// 获取剑网三角色列表（不同步，仅查询）
app.get('/api/jx3-characters', (req, res) => {
  try {
    const jx3Data = syncFromJX3();
    
    // 转换为简单格式
    const characters = jx3Data.map(char => ({
      name: char.name,
      server: char.server,
      dungeonCount: Object.keys(char.dungeons).length
    }));
    
    res.json({ 
      success: true, 
      characters 
    });
  } catch (error) {
    console.error('获取角色列表失败:', error);
    res.status(500).json({ error: error.message });
  }
});

// 获取剑三配置
app.get('/api/jx3-config', (req, res) => {
  try {
    if (fs.existsSync(CONFIG_PATH)) {
      const config = JSON.parse(fs.readFileSync(CONFIG_PATH, 'utf-8'));
      res.json(config);
    } else {
      // 返回默认配置
      res.json({
        jx3DataPath: ''
      });
    }
  } catch (error) {
    console.error('读取配置失败:', error);
    res.status(500).json({ error: '读取配置失败' });
  }
});

// 保存剑三配置
app.post('/api/jx3-config', (req, res) => {
  try {
    const { jx3DataPath } = req.body;
    
    // 验证路径格式
    if (!jx3DataPath) {
      return res.status(400).json({ error: '路径不能为空' });
    }
    
    // 读取现有配置或创建新配置
    let config = {};
    if (fs.existsSync(CONFIG_PATH)) {
      config = JSON.parse(fs.readFileSync(CONFIG_PATH, 'utf-8'));
    }
    
    // 更新路径
    config.jx3DataPath = jx3DataPath;
    
    // 保存配置
    fs.writeFileSync(CONFIG_PATH, JSON.stringify(config, null, 2), 'utf-8');
    
    res.json({ success: true, message: '配置已保存' });
  } catch (error) {
    console.error('保存配置失败:', error);
    res.status(500).json({ error: '保存配置失败' });
  }
});

// 验证剑三路径是否有效
app.post('/api/jx3-config/validate', (req, res) => {
  try {
    const { jx3DataPath } = req.body;
    
    if (!jx3DataPath) {
      return res.json({ valid: false, message: '路径不能为空' });
    }
    
    // 检查路径是否存在
    if (!fs.existsSync(jx3DataPath)) {
      return res.json({ valid: false, message: '路径不存在' });
    }
    
    // 检查是否是文件
    const stats = fs.statSync(jx3DataPath);
    if (!stats.isFile()) {
      return res.json({ valid: false, message: '路径必须指向 dungeon_stat.v3.db 文件' });
    }
    
    // 检查文件名
    if (!jx3DataPath.endsWith('dungeon_stat.v3.db')) {
      return res.json({ valid: false, message: '必须选择 dungeon_stat.v3.db 文件' });
    }
    
    res.json({ valid: true, message: '路径有效' });
  } catch (error) {
    console.error('验证路径失败:', error);
    res.json({ valid: false, message: error.message });
  }
});


// 启动服务器
app.listen(PORT, () => {
  console.log(`✅ 后端服务器运行在 http://localhost:${PORT}`);
  console.log(`📁 数据库文件: ${DB_PATH}`);
});

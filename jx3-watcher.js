// 剑网三数据文件监听器
import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

// 配置文件路径
const CONFIG_FILE = path.join(__dirname, 'jx3-config.json');

// 读取配置
function loadConfig() {
  try {
    if (fs.existsSync(CONFIG_FILE)) {
      return JSON.parse(fs.readFileSync(CONFIG_FILE, 'utf-8'));
    }
  } catch (err) {
    console.error('读取配置失败:', err);
  }
  return {
    watchPath: '',
    characterMapping: {},
    dungeonMapping: {}
  };
}

// 保存配置
function saveConfig(config) {
  fs.writeFileSync(CONFIG_FILE, JSON.stringify(config, null, 2));
}

// 解析剑网三数据文件 (根据实际格式调整)
function parseJX3Data(filePath) {
  try {
    const content = fs.readFileSync(filePath, 'utf-8');
    
    // 示例：如果是 Lua 格式
    // 需要根据实际文件格式编写解析逻辑
    console.log('文件内容预览:');
    console.log(content.substring(0, 500));
    
    // TODO: 实现具体的解析逻辑
    return {
      characters: [],
      dungeonProgress: {}
    };
  } catch (err) {
    console.error('解析文件失败:', err);
    return null;
  }
}

// 更新数据库
async function updateDatabase(data) {
  try {
    const response = await fetch('http://localhost:3001/api/data', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(data)
    });
    
    if (response.ok) {
      console.log('✓ 数据已同步到数据库');
      return true;
    }
  } catch (err) {
    console.error('更新数据库失败:', err);
  }
  return false;
}

// 启动文件监听
function startWatch(watchPath) {
  if (!fs.existsSync(watchPath)) {
    console.error(`文件不存在: ${watchPath}`);
    return;
  }

  console.log(`\n开始监听文件: ${watchPath}`);
  console.log('等待文件变化...\n');

  let lastModified = fs.statSync(watchPath).mtime.getTime();

  fs.watch(watchPath, (eventType, filename) => {
    const currentModified = fs.statSync(watchPath).mtime.getTime();
    
    // 防止重复触发
    if (currentModified === lastModified) return;
    lastModified = currentModified;

    console.log(`[${new Date().toLocaleTimeString()}] 检测到文件变化`);
    
    // 延迟一下确保文件写入完成
    setTimeout(() => {
      const parsedData = parseJX3Data(watchPath);
      if (parsedData) {
        console.log('解析到的数据:', parsedData);
        // updateDatabase(parsedData);
      }
    }, 500);
  });

  // 初始读取
  console.log('初始读取文件...');
  parseJX3Data(watchPath);
}

// 主函数
function main() {
  const config = loadConfig();

  console.log('========================================');
  console.log('剑网三数据文件监听器');
  console.log('========================================\n');

  if (!config.watchPath) {
    console.log('首次运行，请配置监听文件路径。');
    console.log('\n常见的剑网三数据文件位置：');
    console.log('1. 游戏目录\\interface\\@data\\角色服务器_角色名\\userdata.jx3dat');
    console.log('2. 我的文档\\JX3\\userdata\\角色数据文件');
    console.log('3. 插件数据目录\n');
    console.log(`请编辑配置文件: ${CONFIG_FILE}`);
    console.log('设置 "watchPath" 为你要监听的文件路径\n');
    
    // 创建示例配置
    saveConfig({
      watchPath: 'D:\\JX3\\interface\\@data\\example.jx3dat',
      characterMapping: {
        '游戏内角色名1': '月半爷',
        '游戏内角色名2': '桂爷'
      },
      dungeonMapping: {
        '花月': '花月',
        '龙门飞剑': '龙门'
      }
    });
    
    return;
  }

  console.log(`配置的监听路径: ${config.watchPath}\n`);
  startWatch(config.watchPath);
}

main();

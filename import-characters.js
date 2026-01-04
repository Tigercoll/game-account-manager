const characters = [
  '月半爷',
  '桂爷',
  '炮二爷',
  '秀二爷',
  '策二爷',
  '藏二爷',
  '喵二爷',
  '虾噗噗',
  '中意你',
  '桂花蜜糖',
  '鸽二爷',
  '炮二萝',
  '桂包包',
  '恭喜你',
  '祝福你',
  '虾菜菜',
  '桃阿包',
  '破壁长歌',
  '丐包包',
  '胖包包'
];

async function importCharacters() {
  try {
    // 先获取当前数据
    const response = await fetch('http://localhost:3001/api/data');
    const data = await response.json();
    
    console.log('当前角色数:', data.characters.length);
    
    // 生成新角色
    const existingNames = new Set(data.characters.map(c => c.name));
    const newCharacters = [];
    
    characters.forEach(name => {
      if (!existingNames.has(name)) {
        const id = `char_${Math.random().toString(16).slice(2)}_${Date.now().toString(16)}`;
        const dungeons = {};
        
        // 为每个副本初始化状态
        data.dungeons.forEach(d => {
          dungeons[d.id] = {
            weekId: data.lastResetWeekId || '2026-W01',
            done: false
          };
        });
        
        newCharacters.push({ id, name, dungeons });
      } else {
        console.log(`跳过已存在的角色: ${name}`);
      }
    });
    
    if (newCharacters.length === 0) {
      console.log('没有新角色需要导入');
      return;
    }
    
    // 合并角色列表
    const updatedData = {
      ...data,
      characters: [...data.characters, ...newCharacters]
    };
    
    // 保存到服务器
    const saveResponse = await fetch('http://localhost:3001/api/data', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json'
      },
      body: JSON.stringify(updatedData)
    });
    
    if (saveResponse.ok) {
      console.log(`✅ 成功导入 ${newCharacters.length} 个新角色`);
      console.log('新导入的角色:', newCharacters.map(c => c.name).join(', '));
      console.log(`总角色数: ${updatedData.characters.length}`);
    } else {
      console.error('❌ 保存失败');
    }
  } catch (error) {
    console.error('导入失败:', error);
  }
}

importCharacters();

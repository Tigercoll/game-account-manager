// 触发JX3数据同步 (使用测试服务器)
async function triggerSync() {
  try {
    console.log('开始同步剑网三数据...\n');
    
    const response = await fetch('http://localhost:3002/api/sync-jx3', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json'
      }
    });
    
    const result = await response.json();
    
    if (result.success) {
      console.log('✅ 同步成功！');
      console.log(`\n${result.message}\n`);
      
      if (result.stats && result.stats.updates.length > 0) {
        console.log('更新的副本状态:');
        result.stats.updates.forEach(update => {
          console.log(`  ${update}`);
        });
      }
    } else {
      console.error('❌ 同步失败:', result.error);
    }
  } catch (error) {
    console.error('❌ 同步失败:', error.message);
  }
}

triggerSync();

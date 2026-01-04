import { syncFromJX3 } from './server/jx3-sync.js';

try {
  console.log('测试syncFromJX3函数...');
  const data = syncFromJX3();
  console.log(`成功获取 ${data.length} 个角色的数据`);
  console.log('前3个角色:', data.slice(0, 3).map(c => c.name));
} catch (error) {
  console.error('错误:', error.message);
  console.error('堆栈:', error.stack);
}

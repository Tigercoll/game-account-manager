import type { DataModel } from '../components/AccountManager';

const API_BASE_URL = 'http://localhost:3001/api';

export async function loadDataFromServer(): Promise<DataModel | null> {
  try {
    const response = await fetch(`${API_BASE_URL}/data`);
    if (!response.ok) {
      throw new Error('加载数据失败');
    }
    return await response.json();
  } catch (error) {
    console.error('从服务器加载数据失败:', error);
    return null;
  }
}

export async function saveDataToServer(data: DataModel): Promise<boolean> {
  try {
    const response = await fetch(`${API_BASE_URL}/data`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json'
      },
      body: JSON.stringify(data)
    });
    
    if (!response.ok) {
      throw new Error('保存数据失败');
    }
    
    return true;
  } catch (error) {
    console.error('保存数据到服务器失败:', error);
    return false;
  }
}

export function exportData(data: DataModel) {
  const blob = new Blob([JSON.stringify(data, null, 2)], { type: 'application/json' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = `game-account-manager-backup-${new Date().toISOString().slice(0, 10)}.json`;
  a.click();
  URL.revokeObjectURL(url);
}

export function importData(file: File, setData: (d: DataModel) => void) {
  const reader = new FileReader();
  reader.onload = () => {
    try {
      const parsed = JSON.parse(String(reader.result || '{}')) as any;

      if (parsed && Array.isArray(parsed.characters) && Array.isArray(parsed.dungeons)) {
        setData(parsed as DataModel);
        return;
      }

      alert('导入失败：文件格式不正确');
    } catch (e) {
      alert('导入失败：无法解析 JSON');
    }
  };
  reader.readAsText(file);
}

// 从剑网三同步数据
export async function syncFromJX3(selectedCharacters?: string[], selectedDungeonIds?: string[]): Promise<{ success: boolean; message: string }> {
  try {
    const response = await fetch(`${API_BASE_URL}/sync-jx3`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json'
      },
      body: JSON.stringify({ selectedCharacters, selectedDungeonIds })
    });
    
    if (!response.ok) {
      const error = await response.json();
      throw new Error(error.error || '同步失败');
    }
    
    const result = await response.json();
    return { success: true, message: result.message };
  } catch (error) {
    console.error('同步失败:', error);
    return { 
      success: false, 
      message: error instanceof Error ? error.message : '同步失败'
    };
  }
}

// 获取剑网三角色列表
export async function getJX3Characters(): Promise<{ name: string; server: string; dungeonCount: number }[]> {
  try {
    const response = await fetch(`${API_BASE_URL}/jx3-characters`);
    if (!response.ok) {
      throw new Error('获取角色列表失败');
    }
    const result = await response.json();
    return result.characters || [];
  } catch (error) {
    console.error('获取JX3角色列表失败:', error);
    return [];
  }
}

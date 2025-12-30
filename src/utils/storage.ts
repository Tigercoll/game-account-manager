import type { DataModel } from '../components/AccountManager';

const KEY = 'gam_account_manager_v1';

export function loadData(): DataModel | null {
  try {
    const raw = localStorage.getItem(KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as any;

    // 兼容旧版本：{ accounts: Account[], dungeons, lastResetWeekId }
    if (parsed && Array.isArray(parsed.accounts) && !Array.isArray(parsed.characters)) {
      const characters = (parsed.accounts as any[]).flatMap(a => (a?.characters ?? []));
      return {
        characters,
        dungeons: Array.isArray(parsed.dungeons) ? parsed.dungeons : [],
        lastResetWeekId: String(parsed.lastResetWeekId || '')
      };
    }

    return parsed as DataModel;
  } catch {
    return null;
  }
}

export function saveData(data: DataModel) {
  localStorage.setItem(KEY, JSON.stringify(data));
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

      // 新版
      if (parsed && Array.isArray(parsed.characters) && Array.isArray(parsed.dungeons)) {
        setData(parsed as DataModel);
        return;
      }

      // 旧版
      if (parsed && Array.isArray(parsed.accounts) && Array.isArray(parsed.dungeons)) {
        const characters = (parsed.accounts as any[]).flatMap(a => (a?.characters ?? []));
        setData({
          characters,
          dungeons: parsed.dungeons,
          lastResetWeekId: String(parsed.lastResetWeekId || '')
        });
        return;
      }

      alert('导入失败：文件格式不正确');
    } catch (e) {
      alert('导入失败：无法解析 JSON');
    }
  };
  reader.readAsText(file);
}

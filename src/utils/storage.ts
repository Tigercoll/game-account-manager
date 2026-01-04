import type { DataModel } from '../components/AccountManager';
import type { Database } from 'sql.js';
import {
  initDatabase,
  createNewDatabase,
  loadDatabase,
  exportDatabase,
  saveDataModel,
  loadDataModel,
  setCurrentDatabase
} from './database';

const KEY = 'gam_account_manager_v1';
const DB_KEY = 'gam_sqlite_db';
const FILE_HANDLE_DB_NAME = 'GameAccountManagerFileHandles';
const FILE_HANDLE_STORE_NAME = 'fileHandles';
let fileHandle: FileSystemFileHandle | null = null;
let db: Database | null = null;

// 检查浏览器是否支持 File System Access API
const supportsFileSystemAccess = 'showOpenFilePicker' in window;

// IndexedDB helpers for storing file handle
async function saveFileHandleToIDB(handle: FileSystemFileHandle): Promise<void> {
  return new Promise((resolve, reject) => {
    const request = indexedDB.open(FILE_HANDLE_DB_NAME, 1);
    
    request.onerror = () => reject(request.error);
    request.onsuccess = () => {
      const db = request.result;
      const transaction = db.transaction([FILE_HANDLE_STORE_NAME], 'readwrite');
      const store = transaction.objectStore(FILE_HANDLE_STORE_NAME);
      store.put(handle, 'currentFile');
      transaction.oncomplete = () => {
        db.close();
        resolve();
      };
      transaction.onerror = () => reject(transaction.error);
    };
    
    request.onupgradeneeded = (event) => {
      const db = (event.target as IDBOpenDBRequest).result;
      if (!db.objectStoreNames.contains(FILE_HANDLE_STORE_NAME)) {
        db.createObjectStore(FILE_HANDLE_STORE_NAME);
      }
    };
  });
}

async function getFileHandleFromIDB(): Promise<FileSystemFileHandle | null> {
  return new Promise((resolve, reject) => {
    const request = indexedDB.open(FILE_HANDLE_DB_NAME, 1);
    
    request.onerror = () => {
      resolve(null); // 如果打开失败，返回null而不是报错
    };
    
    request.onsuccess = () => {
      const db = request.result;
      if (!db.objectStoreNames.contains(FILE_HANDLE_STORE_NAME)) {
        db.close();
        resolve(null);
        return;
      }
      
      const transaction = db.transaction([FILE_HANDLE_STORE_NAME], 'readonly');
      const store = transaction.objectStore(FILE_HANDLE_STORE_NAME);
      const getRequest = store.get('currentFile');
      
      getRequest.onsuccess = () => {
        db.close();
        resolve(getRequest.result || null);
      };
      getRequest.onerror = () => {
        db.close();
        resolve(null);
      };
    };
    
    request.onupgradeneeded = (event) => {
      const db = (event.target as IDBOpenDBRequest).result;
      if (!db.objectStoreNames.contains(FILE_HANDLE_STORE_NAME)) {
        db.createObjectStore(FILE_HANDLE_STORE_NAME);
      }
    };
  });
}

async function clearFileHandleFromIDB(): Promise<void> {
  return new Promise((resolve) => {
    const request = indexedDB.open(FILE_HANDLE_DB_NAME, 1);
    request.onsuccess = () => {
      const db = request.result;
      if (!db.objectStoreNames.contains(FILE_HANDLE_STORE_NAME)) {
        db.close();
        resolve();
        return;
      }
      const transaction = db.transaction([FILE_HANDLE_STORE_NAME], 'readwrite');
      const store = transaction.objectStore(FILE_HANDLE_STORE_NAME);
      store.delete('currentFile');
      transaction.oncomplete = () => {
        db.close();
        resolve();
      };
    };
    request.onerror = () => resolve();
  });
}

// 尝试恢复上次使用的文件句柄
export async function tryRestoreFileHandle(): Promise<boolean> {
  if (!supportsFileSystemAccess) {
    return false;
  }

  try {
    const savedHandle = await getFileHandleFromIDB();
    if (!savedHandle) {
      return false;
    }

    // 验证文件句柄是否仍然有效（需要权限）
    const permission = await (savedHandle as any).queryPermission({ mode: 'readwrite' });
    if (permission === 'granted') {
      fileHandle = savedHandle;
      return true;
    }

    // 如果权限丢失，请求权限
    const requestPermission = await (savedHandle as any).requestPermission({ mode: 'readwrite' });
    if (requestPermission === 'granted') {
      fileHandle = savedHandle;
      return true;
    }

    // 权限被拒绝，清除保存的句柄
    await clearFileHandleFromIDB();
    return false;
  } catch (e) {
    console.warn('恢复文件句柄失败:', e);
    await clearFileHandleFromIDB();
    return false;
  }
}

export async function pickFileForStorage(): Promise<boolean> {
  if (!supportsFileSystemAccess) {
    alert('您的浏览器不支持本地文件存储功能，将使用浏览器存储');
    return false;
  }

  try {
    const [handle] = await (window as any).showOpenFilePicker({
      types: [{
        description: '游戏账号数据库',
        accept: { 'application/x-sqlite3': ['.db', '.sqlite', '.sqlite3'] }
      }],
      multiple: false
    });
    fileHandle = handle;
    await saveFileHandleToIDB(handle); // 保存文件句柄
    return true;
  } catch (e) {
    // 用户取消选择
    return false;
  }
}

export async function createNewFileForStorage(): Promise<boolean> {
  if (!supportsFileSystemAccess) {
    alert('您的浏览器不支持本地文件存储功能，将使用浏览器存储');
    return false;
  }

  try {
    const handle = await (window as any).showSaveFilePicker({
      suggestedName: `game-account-manager-${new Date().toISOString().slice(0, 10)}.db`,
      types: [{
        description: '游戏账号数据库',
        accept: { 'application/x-sqlite3': ['.db', '.sqlite', '.sqlite3'] }
      }]
    });
    fileHandle = handle;
    await saveFileHandleToIDB(handle); // 保存文件句柄
    
    // 创建新的 SQLite 数据库
    await initDatabase();
    db = await createNewDatabase();
    setCurrentDatabase(db);
    
    // 保存空数据库到文件
    const exported = exportDatabase(db);
    const writable = await fileHandle.createWritable();
    await writable.write(exported);
    await writable.close();
    
    return true;
  } catch (e) {
    // 用户取消
    return false;
  }
}

export function hasFileHandle(): boolean {
  return fileHandle !== null;
}

export function getFileName(): string | null {
  return fileHandle?.name || null;
}

export async function loadData(): Promise<DataModel | null> {
  // 初始化数据库
  await initDatabase();

  // 如果有文件句柄，从文件读取
  if (fileHandle) {
    try {
      const file = await fileHandle.getFile();
      const arrayBuffer = await file.arrayBuffer();
      const uint8Array = new Uint8Array(arrayBuffer);
      
      // 加载 SQLite 数据库
      db = await loadDatabase(uint8Array);
      setCurrentDatabase(db);
      
      return loadDataModel(db);
    } catch (e) {
      console.error('读取SQLite文件失败:', e);
      return null;
    }
  }

  // 尝试从 localStorage 加载 SQLite 数据库
  try {
    const dbData = localStorage.getItem(DB_KEY);
    if (dbData) {
      const uint8Array = new Uint8Array(JSON.parse(dbData));
      db = await loadDatabase(uint8Array);
      setCurrentDatabase(db);
      return loadDataModel(db);
    }
  } catch (e) {
    console.error('从localStorage加载SQLite失败:', e);
  }

  // 尝试迁移旧的 JSON 数据
  try {
    const raw = localStorage.getItem(KEY);
    if (raw) {
      const parsed = JSON.parse(raw) as any;

      // 兼容旧版本
      let data: DataModel;
      if (parsed && Array.isArray(parsed.accounts) && !Array.isArray(parsed.characters)) {
        const characters = (parsed.accounts as any[]).flatMap(a => (a?.characters ?? []));
        data = {
          characters,
          dungeons: Array.isArray(parsed.dungeons) ? parsed.dungeons : [],
          lastResetWeekId: String(parsed.lastResetWeekId || '')
        };
      } else {
        data = parsed as DataModel;
      }

      // 创建新的 SQLite 数据库并迁移数据
      db = await createNewDatabase();
      setCurrentDatabase(db);
      saveDataModel(db, data);
      
      // 保存到 localStorage
      const exported = exportDatabase(db);
      localStorage.setItem(DB_KEY, JSON.stringify(Array.from(exported)));
      
      // 删除旧的 JSON 数据
      localStorage.removeItem(KEY);
      
      return data;
    }
  } catch (e) {
    console.error('迁移旧数据失败:', e);
  }

  // 创建新数据库
  db = await createNewDatabase();
  setCurrentDatabase(db);
  return null;
}

export async function saveData(data: DataModel) {
  if (!db) {
    console.error('数据库未初始化');
    return;
  }

  // 保存到 SQLite 数据库
  saveDataModel(db, data);
  const exported = exportDatabase(db);

  // 如果有文件句柄，保存到文件
  if (fileHandle) {
    try {
      const writable = await fileHandle.createWritable();
      await writable.write(exported);
      await writable.close();
      return;
    } catch (e) {
      console.error('保存SQLite文件失败:', e);
      alert('保存到文件失败，请检查文件权限');
    }
  }

  // 否则保存到 localStorage
  try {
    localStorage.setItem(DB_KEY, JSON.stringify(Array.from(exported)));
  } catch (e) {
    console.error('保存到localStorage失败:', e);
    alert('保存失败：存储空间可能不足');
  }
}

export function exportData(data: DataModel) {
  if (!db) {
    // 降级为 JSON 导出
    const blob = new Blob([JSON.stringify(data, null, 2)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `game-account-manager-backup-${new Date().toISOString().slice(0, 10)}.json`;
    a.click();
    URL.revokeObjectURL(url);
    return;
  }

  // 导出 SQLite 数据库文件
  const exported = exportDatabase(db);
  const blob = new Blob([exported], { type: 'application/x-sqlite3' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = `game-account-manager-backup-${new Date().toISOString().slice(0, 10)}.db`;
  a.click();
  URL.revokeObjectURL(url);
}

export async function importData(file: File, setData: (d: DataModel) => void) {
  const reader = new FileReader();
  reader.onload = async () => {
    try {
      // 尝试作为 SQLite 数据库导入
      if (file.name.endsWith('.db') || file.name.endsWith('.sqlite') || file.name.endsWith('.sqlite3')) {
        const arrayBuffer = reader.result as ArrayBuffer;
        const uint8Array = new Uint8Array(arrayBuffer);
        
        await initDatabase();
        db = await loadDatabase(uint8Array);
        setCurrentDatabase(db);
        
        const data = loadDataModel(db);
        setData(data);
        
        // 保存到 localStorage
        const exported = exportDatabase(db);
        localStorage.setItem(DB_KEY, JSON.stringify(Array.from(exported)));
        return;
      }

      // 否则尝试作为 JSON 导入
      const parsed = JSON.parse(String(reader.result || '{}')) as any;

      // 新版
      if (parsed && Array.isArray(parsed.characters) && Array.isArray(parsed.dungeons)) {
        // 迁移到 SQLite
        await initDatabase();
        db = await createNewDatabase();
        setCurrentDatabase(db);
        saveDataModel(db, parsed as DataModel);
        
        const exported = exportDatabase(db);
        localStorage.setItem(DB_KEY, JSON.stringify(Array.from(exported)));
        
        setData(parsed as DataModel);
        return;
      }

      // 旧版
      if (parsed && Array.isArray(parsed.accounts) && Array.isArray(parsed.dungeons)) {
        const characters = (parsed.accounts as any[]).flatMap(a => (a?.characters ?? []));
        const data: DataModel = {
          characters,
          dungeons: parsed.dungeons,
          lastResetWeekId: String(parsed.lastResetWeekId || '')
        };
        
        // 迁移到 SQLite
        await initDatabase();
        db = await createNewDatabase();
        setCurrentDatabase(db);
        saveDataModel(db, data);
        
        const exported = exportDatabase(db);
        localStorage.setItem(DB_KEY, JSON.stringify(Array.from(exported)));
        
        setData(data);
        return;
      }

      alert('导入失败：文件格式不正确');
    } catch (e) {
      console.error('导入失败:', e);
      alert('导入失败：无法解析文件');
    }
  };
  
  if (file.name.endsWith('.db') || file.name.endsWith('.sqlite') || file.name.endsWith('.sqlite3')) {
    reader.readAsArrayBuffer(file);
  } else {
    reader.readAsText(file);
  }
}

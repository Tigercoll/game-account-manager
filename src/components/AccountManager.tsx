import React, { useEffect, useState } from 'react';
import { getWeekId, getNow, getMondayFridayId, get7DaysId, shouldReset7Days } from '../utils/week';
import { loadDataFromServer, saveDataToServer, exportData, importData, syncFromJX3, getJX3Characters } from '../utils/api';
import { AccountList } from './AccountList';
import { WeeklyPanel } from './WeeklyPanel';
import { DungeonManager } from './DungeonManager';
import { SyncDialog } from './SyncDialog';
import { useToast } from './Toast';

export type ResetMode = 'weekly' | 'monday-friday' | '7days';

export interface Dungeon {
  id: string;
  name: string;
  resetMode?: ResetMode; // 每个副本可以有自己的重置模式
  lastResetTime?: number; // 7天模式下记录上次重置时间戳
}

export interface Character {
  id: string;
  name: string;
  equipScore?: number;
  dungeons: Record<string, { weekId: string; done: boolean; progress?: string }>;
}

export interface DataModel {
  characters: Character[];
  dungeons: Dungeon[];
  lastResetWeekId: string;
  resetMode?: ResetMode; // 全局默认重置模式（已废弃，保留兼容性）
  lastResetTime?: number; // 全局重置时间（已废弃，保留兼容性）
}

const defaultData: DataModel = {
  characters: [],
  dungeons: [
    { id: 'd1', name: '副本1', resetMode: 'weekly', lastResetTime: Date.now() },
    { id: 'd2', name: '副本2', resetMode: 'weekly', lastResetTime: Date.now() }
  ],
  lastResetWeekId: getWeekId(getNow()),
  resetMode: 'weekly',
  lastResetTime: Date.now()
};

export function useGameData() {
  const [data, setData] = useState<DataModel>(defaultData);
  const [isLoaded, setIsLoaded] = useState(false);

  // 初始加载数据 - 自动从服务器加载
  useEffect(() => {
    const loadInitialData = async () => {
      const loaded = await loadDataFromServer();
      if (loaded) {
        // 兼容旧数据：为没有resetMode的副本添加默认值
        const dungeons = loaded.dungeons.map(d => ({
          ...d,
          resetMode: d.resetMode || loaded.resetMode || 'weekly',
          lastResetTime: d.lastResetTime || loaded.lastResetTime || Date.now()
        }));
        setData({ ...loaded, dungeons });
      }
      setIsLoaded(true);
    };
    
    loadInitialData();
  }, []);

  // 根据重置模式获取当前周期ID
  const getCurrentPeriodId = (mode: ResetMode, now: Date, lastTime: number): string => {
    switch (mode) {
      case 'weekly':
        return getWeekId(now);
      case 'monday-friday':
        return getMondayFridayId(now);
      case '7days':
        return get7DaysId(lastTime, now.getTime());
      default:
        return getWeekId(now);
    }
  };

  // 检查是否需要重置
  const needsReset = (mode: ResetMode, lastId: string, currentId: string, lastTime: number, nowTime: number): boolean => {
    if (mode === '7days') {
      return shouldReset7Days(lastTime, nowTime);
    }
    return lastId !== currentId;
  };

  // 自动检查每个副本的重置状态
  useEffect(() => {
    const now = getNow();
    const nowTime = now.getTime();
    let needsUpdate = false;
    const updatedDungeons = [...data.dungeons];
    const updatedCharacters = data.characters.map(char => ({ ...char, dungeons: { ...char.dungeons } }));

    // 检查每个副本是否需要重置
    data.dungeons.forEach((dungeon, index) => {
      const mode = dungeon.resetMode || 'weekly';
      const lastTime = dungeon.lastResetTime || nowTime;
      const currentPeriodId = getCurrentPeriodId(mode, now, lastTime);

      // 检查所有角色中这个副本的状态
      let dungeonNeedsReset = false;
      data.characters.forEach(char => {
        const dungeonState = char.dungeons[dungeon.id];
        if (dungeonState && needsReset(mode, dungeonState.weekId, currentPeriodId, lastTime, nowTime)) {
          dungeonNeedsReset = true;
        }
      });

      if (dungeonNeedsReset) {
        needsUpdate = true;
        // 更新副本的lastResetTime
        updatedDungeons[index] = { ...dungeon, lastResetTime: nowTime };
        
        // 重置所有角色中这个副本的状态
        updatedCharacters.forEach(char => {
          char.dungeons[dungeon.id] = { weekId: currentPeriodId, done: false };
        });
      }
    });

    if (needsUpdate) {
      setData({ 
        ...data, 
        dungeons: updatedDungeons,
        characters: updatedCharacters,
        lastResetWeekId: getWeekId(now), // 保持全局周ID更新
        lastResetTime: nowTime
      });
    }
  }, [data.dungeons, data.characters]);

  // 持久化（仅在数据加载完成后）
  useEffect(() => { 
    if (isLoaded) {
      saveDataToServer(data); 
    }
  }, [data, isLoaded]);

  const resetThisWeek = () => {
    const now = getNow();
    const nowTime = now.getTime();
    const mode = data.resetMode || 'weekly';
    const currentPeriodId = getCurrentPeriodId(mode, now, data.lastResetTime || nowTime);
    setData({ 
      ...data, 
      lastResetWeekId: currentPeriodId,
      lastResetTime: nowTime
    });
  };

  const clearAll = () => setData(defaultData);

  return { data, setData, resetThisWeek, clearAll };
}

export function HomePanel({ data, setData, showToast }: { data: DataModel; setData: (d: DataModel) => void; showToast: (message: string, type: 'success' | 'error' | 'info' | 'warning') => void }) {
  const [syncing, setSyncing] = useState(false);

  const handleSyncJX3 = async () => {
    if (!confirm('确定要从剑网三同步副本数据吗？\n这将更新所有角色的副本完成状态。')) {
      return;
    }
    
    setSyncing(true);
    showToast('正在从剑网三同步副本数据...', 'info');
    try {
      const result = await syncFromJX3();
      if (result.success) {
        showToast(result.message || '同步成功！', 'success');
        // 重新加载数据
        const newData = await loadDataFromServer();
        if (newData) {
          setData(newData);
        }
      } else {
        showToast('同步失败：' + (result.message || '未知错误'), 'error');
      }
    } catch (err) {
      showToast('同步出错：' + (err instanceof Error ? err.message : '未知错误'), 'error');
    } finally {
      setSyncing(false);
    }
  };

  return (
    <>
      {/* 快速操作栏 */}
      <div className="card" style={{ marginBottom: 14 }}>
        <div className="row" style={{ justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: 10 }}>
          <div>
            <h3 style={{ marginBottom: 4 }}>快速操作</h3>
            <div className="muted" style={{ fontSize: 13 }}>快速同步剑网三数据</div>
          </div>
          <button 
            onClick={handleSyncJX3} 
            disabled={syncing}
            style={{
              padding: '8px 16px',
              borderRadius: 6,
              border: 'none',
              background: syncing ? '#555' : '#4caf50',
              color: 'white',
              fontSize: 14,
              fontWeight: 500,
              cursor: syncing ? 'not-allowed' : 'pointer',
              transition: 'all 0.2s'
            }}
          >
            {syncing ? '同步中...' : '🔄 从JX3同步数据'}
          </button>
        </div>
      </div>
      
      <WeeklyPanel data={data} setData={setData} />
    </>
  );
}

export function ManagePanel(
  { data, setData, onResetThisWeek, onClearAll, showToast }:
  {
    data: DataModel;
    setData: (d: DataModel) => void;
    onResetThisWeek: () => void;
    onClearAll: () => void;
    showToast: (message: string, type: 'success' | 'error' | 'info' | 'warning') => void;
  }
) {
  const [syncing, setSyncing] = useState(false);
  const [showSyncDialog, setShowSyncDialog] = useState(false);
  const [jx3Characters, setJx3Characters] = useState<{ name: string; server: string; dungeonCount: number }[]>([]);

  const handleSyncJX3 = async () => {
    // 先获取角色列表
    showToast('正在获取角色列表...', 'info');
    const characters = await getJX3Characters();
    
    if (characters.length === 0) {
      showToast('未找到角色数据，请检查游戏路径配置', 'error');
      return;
    }
    
    setJx3Characters(characters);
    setShowSyncDialog(true);
  };

  const handleConfirmSync = async (selectedCharacters: string[], selectedDungeonIds: string[]) => {
    setShowSyncDialog(false);
    
    if (selectedCharacters.length === 0) {
      showToast('未选择任何角色', 'warning');
      return;
    }
    
    if (selectedDungeonIds.length === 0) {
      showToast('未选择任何副本', 'warning');
      return;
    }
    
    setSyncing(true);
    showToast(`正在同步 ${selectedCharacters.length} 个角色 × ${selectedDungeonIds.length} 个副本...`, 'info');
    try {
      const result = await syncFromJX3(selectedCharacters, selectedDungeonIds);
      if (result.success) {
        showToast(result.message || '同步成功！', 'success');
        // 重新加载数据
        const newData = await loadDataFromServer();
        if (newData) {
          setData(newData);
        }
      } else {
        showToast('同步失败：' + (result.message || '未知错误'), 'error');
      }
    } catch (err) {
      showToast('同步出错：' + (err instanceof Error ? err.message : '未知错误'), 'error');
    } finally {
      setSyncing(false);
    }
  };

  return (
    <div>
      <div className="card" style={{ marginTop: 14 }}>
        <div className="row" style={{ justifyContent: 'space-between', alignItems: 'flex-start', flexWrap: 'wrap' }}>
          <div>
            <h2 style={{ marginBottom: 6 }}>管理区</h2>
            <div className="muted" style={{ fontSize: 13 }}>
              这里用于维护角色/副本，以及数据导入导出。每个副本可以设置独立的重置模式。
            </div>
          </div>
          <span className="pill success">
            🌐 后端数据库 (自动连接)
          </span>
        </div>

        <div className="row" style={{ marginTop: 12, flexWrap: 'wrap' }}>
          <button 
            className="primary" 
            onClick={handleSyncJX3}
            disabled={syncing}
            style={{
              position: 'relative',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              gap: '8px',
              minWidth: '150px',
              opacity: syncing ? 0.7 : 1,
              cursor: syncing ? 'not-allowed' : 'pointer',
              transition: 'all 0.2s ease'
            }}
          >
            {syncing && (
              <span className="spinner" style={{ 
                display: 'inline-block', 
                width: '16px', 
                height: '16px', 
                border: '2px solid rgba(255,255,255,0.3)', 
                borderTopColor: 'white',
                borderRadius: '50%',
                animation: 'spin 0.6s linear infinite'
              }} />
            )}
            {syncing ? '同步中...' : '🎮 从剑网三同步'}
          </button>
          <button onClick={() => exportData(data)}>导出备份</button>
          <label className="pill" style={{ cursor: 'pointer' }}>
            导入备份
            <input
              type="file"
              accept=".json"
              style={{ display: 'none' }}
              onChange={e => {
                if (e.target.files?.[0]) {
                  importData(e.target.files[0], setData);
                }
              }}
            />
          </label>
          <button onClick={onResetThisWeek}>手动重置本周CD</button>
          <button className="danger" onClick={onClearAll}>清空所有数据</button>
        </div>
      </div>
      <SyncDialog
        isOpen={showSyncDialog}
        onClose={() => setShowSyncDialog(false)}
        onConfirm={handleConfirmSync}
        jx3Characters={jx3Characters}
      />
      <DungeonManager data={data} setData={setData} />
      <AccountList data={data} setData={setData} />
    </div>
  );
}

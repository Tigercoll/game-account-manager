import React, { useEffect, useState } from 'react';
import { getWeekId, getNow } from '../utils/week';
import { loadData, saveData, exportData, importData } from '../utils/storage';
import { AccountList } from './AccountList';
import { WeeklyPanel } from './WeeklyPanel';
import { DungeonManager } from './DungeonManager';

export interface Dungeon {
  id: string;
  name: string;
}
export interface Character {
  id: string;
  name: string;
  dungeons: Record<string, { weekId: string; done: boolean }>;
}

export interface DataModel {
  characters: Character[];
  dungeons: Dungeon[];
  lastResetWeekId: string;
}

const defaultData: DataModel = {
  characters: [],
  dungeons: [
    { id: 'd1', name: '副本1' },
    { id: 'd2', name: '副本2' }
  ],
  lastResetWeekId: getWeekId(getNow())
};

export function useGameData() {
  const [data, setData] = useState<DataModel>(() => loadData() || defaultData);
  // 自动跨周重置
  useEffect(() => {
    const nowWeek = getWeekId(getNow());
    if (data.lastResetWeekId !== nowWeek) {
      // 重置所有角色副本CD
      const newCharacters = data.characters.map(char => ({
        ...char,
        // 以当前副本列表为准：缺失的补齐，多余的移除
        dungeons: Object.fromEntries(
          data.dungeons.map(d => [d.id, { weekId: nowWeek, done: false }])
        )
      }));
      setData({ ...data, characters: newCharacters, lastResetWeekId: nowWeek });
    }
  }, [data.lastResetWeekId, data.characters, data.dungeons]);
  // 持久化
  useEffect(() => { saveData(data); }, [data]);

  const resetThisWeek = () => setData({ ...data, lastResetWeekId: getWeekId(getNow()) });
  const clearAll = () => setData(defaultData);

  return { data, setData, resetThisWeek, clearAll };
}

export function HomePanel({ data, setData }: { data: DataModel; setData: (d: DataModel) => void }) {
  return <WeeklyPanel data={data} setData={setData} />;
}

export function ManagePanel(
  { data, setData, onResetThisWeek, onClearAll }:
  {
    data: DataModel;
    setData: (d: DataModel) => void;
    onResetThisWeek: () => void;
    onClearAll: () => void;
  }
) {
  return (
    <div>
      <div className="card" style={{ marginTop: 14 }}>
        <div className="row" style={{ justifyContent: 'space-between', alignItems: 'flex-start', flexWrap: 'wrap' }}>
          <div>
            <h2 style={{ marginBottom: 6 }}>管理区</h2>
            <div className="muted" style={{ fontSize: 13 }}>
              这里用于维护角色/副本，以及数据导入导出。主页只负责查看与勾选本周 CD。
            </div>
          </div>
          <span className="pill info">数据保存在本机浏览器</span>
        </div>

        <div className="row" style={{ marginTop: 12, flexWrap: 'wrap' }}>
          <button onClick={() => exportData(data)}>导出备份</button>
          <label className="pill" style={{ cursor: 'pointer' }}>
            导入备份
            <input
              type="file"
              accept="application/json"
              style={{ display: 'none' }}
              onChange={e => {
                if (e.target.files?.[0]) {
                  importData(e.target.files[0], setData);
                }
              }}
            />
          </label>
          <button className="primary" onClick={onResetThisWeek}>手动重置本周CD</button>
          <button className="danger" onClick={onClearAll}>清空所有数据</button>
        </div>
      </div>

      <DungeonManager data={data} setData={setData} />
      <AccountList data={data} setData={setData} />
    </div>
  );
}

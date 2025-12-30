import React, { useMemo, useState } from 'react';
import type { DataModel, Dungeon } from './AccountManager';
import { getWeekId, getNow } from '../utils/week';

function uid(prefix: string) {
  return `${prefix}_${Math.random().toString(16).slice(2)}_${Date.now().toString(16)}`;
}

export function DungeonManager({ data, setData }: { data: DataModel; setData: (d: DataModel) => void }) {
  const [name, setName] = useState('');
  const weekId = useMemo(() => getWeekId(getNow()), [data.lastResetWeekId]);

  const addDungeon = () => {
    const n = name.trim();
    if (!n) return;
    const d: Dungeon = { id: uid('dg'), name: n };

    // 给所有现有角色补齐这个副本的状态
    const characters = data.characters.map(ch => ({
      ...ch,
      dungeons: {
        ...ch.dungeons,
        [d.id]: { weekId, done: false }
      }
    }));

    setData({ ...data, dungeons: [...data.dungeons, d], characters });
    setName('');
  };

  const renameDungeon = (id: string, newName: string) => {
    setData({
      ...data,
      dungeons: data.dungeons.map(d => (d.id === id ? { ...d, name: newName } : d))
    });
  };

  const deleteDungeon = (id: string) => {
    const target = data.dungeons.find(d => d.id === id);
    if (!target) return;
    if (!confirm(`确定删除副本「${target.name}」？（会从所有角色中移除该副本记录）`)) return;

    const dungeons = data.dungeons.filter(d => d.id !== id);
    const characters = data.characters.map(ch => {
      const { [id]: _removed, ...rest } = ch.dungeons;
      return { ...ch, dungeons: rest };
    });

    setData({ ...data, dungeons, characters });
  };

  return (
    <section style={{ marginTop: 14 }}>
      <div className="card">
        <div className="row" style={{ justifyContent: 'space-between', flexWrap: 'wrap' }}>
          <div>
            <h2 style={{ marginBottom: 6 }}>副本管理</h2>
            <div className="muted" style={{ fontSize: 13 }}>在这里增删改副本；新增副本会自动补齐到所有角色。</div>
          </div>
          <span className="pill">本周：{weekId}</span>
        </div>

        <div className="row" style={{ marginTop: 12, flexWrap: 'wrap' }}>
          <input value={name} onChange={e => setName(e.target.value)} placeholder="新增副本名" />
          <button className="primary" onClick={addDungeon}>添加副本</button>
        </div>

        {data.dungeons.length === 0 ? (
          <div className="muted" style={{ marginTop: 10 }}>暂无副本。</div>
        ) : (
          <div className="grid" style={{ marginTop: 12 }}>
            {data.dungeons.map(d => (
              <div key={d.id} className="row" style={{ justifyContent: 'space-between', gap: 12 }}>
                <input
                  value={d.name}
                  onChange={e => renameDungeon(d.id, e.target.value)}
                  style={{ flex: 1 }}
                />
                <button className="danger" onClick={() => deleteDungeon(d.id)}>删除</button>
              </div>
            ))}
          </div>
        )}
      </div>
    </section>
  );
}

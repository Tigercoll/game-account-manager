import React, { useMemo, useState } from 'react';
import type { DataModel, Character } from './AccountManager';
import { getWeekId, getNow } from '../utils/week';

function uid(prefix: string) {
  return `${prefix}_${Math.random().toString(16).slice(2)}_${Date.now().toString(16)}`;
}

export function AccountList({ data, setData }: { data: DataModel; setData: (d: DataModel) => void }) {
  const [newCharName, setNewCharName] = useState('');

  const weekId = useMemo(() => getWeekId(getNow()), []);

  const addCharacter = () => {
    const name = newCharName.trim();
    if (!name) return;

    const dungeonState: Character['dungeons'] = {};
    for (const d of data.dungeons) dungeonState[d.id] = { weekId, done: false };

    const char: Character = { id: uid('char'), name, dungeons: dungeonState };
    setData({ ...data, characters: [...data.characters, char] });
    setNewCharName('');
  };

  const renameCharacter = (charId: string, name: string) => {
    setData({
      ...data,
      characters: data.characters.map(c => (c.id === charId ? { ...c, name } : c))
    });
  };

  const deleteCharacter = (charId: string) => {
    if (!confirm('确定删除该角色？')) return;
    setData({ ...data, characters: data.characters.filter(c => c.id !== charId) });
  };

  return (
    <section style={{ marginTop: 14 }}>
      <div className="card">
        <div className="row" style={{ justifyContent: 'space-between', alignItems: 'flex-start', flexWrap: 'wrap' }}>
          <div>
            <h2 style={{ marginBottom: 6 }}>角色管理</h2>
            <div className="muted" style={{ fontSize: 13 }}>直接添加角色；每个角色每周有多个副本CD。</div>
          </div>
          <span className="pill">角色数：{data.characters.length}</span>
        </div>

        <div className="row" style={{ marginTop: 12, flexWrap: 'wrap' }}>
          <input value={newCharName} onChange={e => setNewCharName(e.target.value)} placeholder="新增角色名" />
          <button className="primary" onClick={addCharacter}>添加角色</button>
        </div>

        {data.characters.length === 0 ? (
          <div className="muted" style={{ marginTop: 12 }}>暂无角色，请先添加角色。</div>
        ) : (
          <div className="grid" style={{ marginTop: 12 }}>
            {data.characters.map(char => (
              <div key={char.id} className="card" style={{ boxShadow: 'none' }}>
                <div className="row" style={{ justifyContent: 'space-between', gap: 12, flexWrap: 'wrap' }}>
                  <div className="row" style={{ flex: 1, minWidth: 240 }}>
                    <span style={{ fontWeight: 650 }}>角色</span>
                    <input value={char.name} onChange={e => renameCharacter(char.id, e.target.value)} style={{ flex: 1 }} />
                  </div>
                  <button className="danger" onClick={() => deleteCharacter(char.id)}>删除角色</button>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </section>
  );
}

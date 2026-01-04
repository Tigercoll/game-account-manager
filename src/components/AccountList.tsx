import React, { useMemo, useState } from 'react';
import type { DataModel, Character } from './AccountManager';
import { getWeekId, getNow } from '../utils/week';

function uid(prefix: string) {
  return `${prefix}_${Math.random().toString(16).slice(2)}_${Date.now().toString(16)}`;
}

export function AccountList({ data, setData }: { data: DataModel; setData: (d: DataModel) => void }) {
  const [newCharName, setNewCharName] = useState('');
  const [searchText, setSearchText] = useState('');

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

  // 筛选角色
  const filteredCharacters = data.characters.filter(c =>
    c.name.toLowerCase().includes(searchText.toLowerCase())
  );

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

        {data.characters.length > 0 && (
          <div className="row" style={{ marginTop: 12 }}>
            <input 
              value={searchText} 
              onChange={e => setSearchText(e.target.value)} 
              placeholder="🔍 搜索角色名..."
              style={{ flex: 1 }}
            />
            {searchText && (
              <button onClick={() => setSearchText('')} className="secondary">
                清除
              </button>
            )}
          </div>
        )}

        {data.characters.length === 0 ? (
          <div className="muted" style={{ marginTop: 12 }}>暂无角色，请先添加角色。</div>
        ) : filteredCharacters.length === 0 ? (
          <div className="muted" style={{ marginTop: 12 }}>未找到匹配的角色。</div>
        ) : (
          <div style={{ marginTop: 12, display: 'flex', flexDirection: 'column', gap: 8 }}>
            {filteredCharacters.map(char => (
              <div key={char.id} className="character-row" style={{display: 'flex', gap: 8, alignItems: 'center'}}>
                <input 
                  value={char.name} 
                  onChange={e => renameCharacter(char.id, e.target.value)} 
                  style={{ flex: 1, minWidth: 180 }} 
                  placeholder="角色名称"
                />
                <input 
                  type="number"
                  value={char.equipScore || ''} 
                  onChange={e => {
                    const score = parseInt(e.target.value) || 0;
                    setData({
                      ...data,
                      characters: data.characters.map(c => 
                        c.id === char.id ? { ...c, equipScore: score } : c
                      )
                    });
                  }}
                  style={{ width: 100 }} 
                  placeholder="装分"
                  min="0"
                />
                <button className="danger" onClick={() => deleteCharacter(char.id)}>删除</button>
              </div>
            ))}
          </div>
        )}
      </div>
    </section>
  );
}

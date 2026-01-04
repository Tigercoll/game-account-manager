import React, { useMemo, useState } from 'react';
import type { DataModel, Dungeon, ResetMode } from './AccountManager';
import { getWeekId, getNow, getMondayFridayId, get7DaysId } from '../utils/week';

function uid(prefix: string) {
  return `${prefix}_${Math.random().toString(16).slice(2)}_${Date.now().toString(16)}`;
}

export function DungeonManager({ data, setData }: { data: DataModel; setData: (d: DataModel) => void }) {
  const [name, setName] = useState('');
  const [searchText, setSearchText] = useState('');
  const [draggedIndex, setDraggedIndex] = useState<number | null>(null);
  
  // 获取特定副本的当前周期ID
  const getDungeonPeriodId = (dungeon: Dungeon) => {
    const now = getNow();
    const mode = dungeon.resetMode || 'weekly';
    const lastTime = dungeon.lastResetTime || now.getTime();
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

  const addDungeon = () => {
    const n = name.trim();
    if (!n) return;
    const d: Dungeon = { 
      id: uid('dg'), 
      name: n,
      resetMode: 'weekly',
      lastResetTime: Date.now()
    };

    const weekId = getDungeonPeriodId(d);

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

  const updateDungeonResetMode = (id: string, resetMode: ResetMode) => {
    setData({
      ...data,
      dungeons: data.dungeons.map(d => 
        d.id === id ? { ...d, resetMode, lastResetTime: Date.now() } : d
      )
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

  // 筛选副本
  const filteredDungeons = data.dungeons.filter(d =>
    d.name.toLowerCase().includes(searchText.toLowerCase())
  );

  // 拖拽处理
  const handleDragStart = (e: React.DragEvent, index: number) => {
    setDraggedIndex(index);
    e.dataTransfer.effectAllowed = 'move';
  };

  const handleDragOver = (e: React.DragEvent) => {
    e.preventDefault();
    e.dataTransfer.dropEffect = 'move';
  };

  const handleDrop = (e: React.DragEvent, dropIndex: number) => {
    e.preventDefault();
    if (draggedIndex === null || draggedIndex === dropIndex) return;

    const newDungeons = [...data.dungeons];
    const [draggedItem] = newDungeons.splice(draggedIndex, 1);
    newDungeons.splice(dropIndex, 0, draggedItem);

    setData({ ...data, dungeons: newDungeons });
    setDraggedIndex(null);
  };

  const handleDragEnd = () => {
    setDraggedIndex(null);
  };

  return (
    <section style={{ marginTop: 14 }}>
      <div className="card">
        <div className="row" style={{ justifyContent: 'space-between', flexWrap: 'wrap' }}>
          <div>
            <h2 style={{ marginBottom: 6 }}>副本管理</h2>
            <div className="muted" style={{ fontSize: 13 }}>
              在这里增删改副本，为每个副本设置独立的重置模式。拖拽副本卡片可调整显示顺序。
            </div>
          </div>
          <span className="pill">副本数：{data.dungeons.length}</span>
        </div>

        <div className="row" style={{ marginTop: 12, flexWrap: 'wrap' }}>
          <input value={name} onChange={e => setName(e.target.value)} placeholder="新增副本名" />
          <button className="primary" onClick={addDungeon}>添加副本</button>
        </div>

        {data.dungeons.length > 0 && (
          <div className="row" style={{ marginTop: 12 }}>
            <input 
              value={searchText} 
              onChange={e => setSearchText(e.target.value)} 
              placeholder="🔍 搜索副本名..."
              style={{ flex: 1 }}
            />
            {searchText && (
              <button onClick={() => setSearchText('')} className="secondary">
                清除
              </button>
            )}
          </div>
        )}

        {searchText && (
          <div className="muted" style={{ fontSize: 12, marginTop: 8 }}>
            💡 搜索时无法拖拽排序，清除搜索后可拖拽调整顺序
          </div>
        )}

        {data.dungeons.length === 0 ? (
          <div className="muted" style={{ marginTop: 10 }}>暂无副本。</div>
        ) : filteredDungeons.length === 0 ? (
          <div className="muted" style={{ marginTop: 10 }}>未找到匹配的副本。</div>
        ) : (
          <div style={{ marginTop: 12, display: 'flex', flexDirection: 'column', gap: 12 }}>
            {(searchText ? filteredDungeons : data.dungeons).map((d, index) => {
              const periodId = getDungeonPeriodId(d);
              const mode = d.resetMode || 'weekly';
              const isDragging = draggedIndex === index;
              const isFiltered = searchText.length > 0;
              return (
                <div 
                  key={d.id}
                  draggable={!isFiltered}
                  onDragStart={(e) => !isFiltered && handleDragStart(e, index)}
                  onDragOver={!isFiltered ? handleDragOver : undefined}
                  onDrop={(e) => !isFiltered && handleDrop(e, index)}
                  onDragEnd={handleDragEnd}
                  style={{ 
                    padding: '14px',
                    background: 'var(--input)',
                    border: '1px solid var(--input-border)',
                    borderRadius: '8px',
                    cursor: isFiltered ? 'default' : 'move',
                    opacity: isDragging ? 0.5 : 1,
                    transition: 'opacity 0.2s'
                  }}
                >
                  <div className="row" style={{ justifyContent: 'space-between', gap: 12, marginBottom: 12 }}>
                    {!isFiltered && (
                      <span style={{ 
                        fontSize: '18px', 
                        cursor: 'move',
                        padding: '0 4px',
                        color: 'var(--muted)'
                      }} title="拖拽排序">
                        ⋮⋮
                      </span>
                    )}
                    <input
                      value={d.name}
                      onChange={e => renameDungeon(d.id, e.target.value)}
                      style={{ flex: 1, fontWeight: 600 }}
                      placeholder="副本名称"
                    />
                    <button className="danger" onClick={() => deleteDungeon(d.id)}>删除</button>
                  </div>
                  
                  <div style={{ marginBottom: 8 }}>
                    <div className="muted" style={{ fontSize: 12, marginBottom: 6 }}>重置模式：</div>
                    <div className="row" style={{ gap: 8, flexWrap: 'wrap' }}>
                      <label style={{ 
                        display: 'flex', 
                        alignItems: 'center', 
                        cursor: 'pointer',
                        padding: '4px 8px',
                        borderRadius: '4px',
                        background: mode === 'weekly' ? 'rgba(110, 168, 254, 0.15)' : 'transparent',
                        fontSize: 13
                      }}>
                        <input
                          type="radio"
                          name={`resetMode-${d.id}`}
                          checked={mode === 'weekly'}
                          onChange={() => updateDungeonResetMode(d.id, 'weekly')}
                          style={{ marginRight: 6, cursor: 'pointer' }}
                        />
                        每周一
                      </label>
                      <label style={{ 
                        display: 'flex', 
                        alignItems: 'center', 
                        cursor: 'pointer',
                        padding: '4px 8px',
                        borderRadius: '4px',
                        background: mode === 'monday-friday' ? 'rgba(110, 168, 254, 0.15)' : 'transparent',
                        fontSize: 13
                      }}>
                        <input
                          type="radio"
                          name={`resetMode-${d.id}`}
                          checked={mode === 'monday-friday'}
                          onChange={() => updateDungeonResetMode(d.id, 'monday-friday')}
                          style={{ marginRight: 6, cursor: 'pointer' }}
                        />
                        周一/周五
                      </label>
                      <label style={{ 
                        display: 'flex', 
                        alignItems: 'center', 
                        cursor: 'pointer',
                        padding: '4px 8px',
                        borderRadius: '4px',
                        background: mode === '7days' ? 'rgba(110, 168, 254, 0.15)' : 'transparent',
                        fontSize: 13
                      }}>
                        <input
                          type="radio"
                          name={`resetMode-${d.id}`}
                          checked={mode === '7days'}
                          onChange={() => updateDungeonResetMode(d.id, '7days')}
                          style={{ marginRight: 6, cursor: 'pointer' }}
                        />
                        7天循环
                      </label>
                    </div>
                  </div>

                  <div className="muted" style={{ fontSize: 12 }}>
                    当前周期：{periodId}
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>
    </section>
  );
}

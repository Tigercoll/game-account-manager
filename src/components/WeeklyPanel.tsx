import React, { useMemo, useState } from 'react';
import type { DataModel } from './AccountManager';
import { getWeekId, getNow } from '../utils/week';

export function WeeklyPanel({ data, setData }: { data: DataModel; setData: (d: DataModel) => void }) {
  const weekId = useMemo(() => getWeekId(getNow()), [data.lastResetWeekId]);
  const [draggedIndex, setDraggedIndex] = useState<number | null>(null);
  const [draggedDungeonIndex, setDraggedDungeonIndex] = useState<number | null>(null);
  const [sortedDungeon, setSortedDungeon] = useState<{ id: string; ascending: boolean } | null>(null);

  const toggleDone = (charId: string, dungeonId: string) => {
    setData({
      ...data,
      characters: data.characters.map(ch => {
        if (ch.id !== charId) return ch;
        const cur = ch.dungeons[dungeonId] || { weekId, done: false };
        // 如果周ID不同，先“归一化”到当前周
        const normalized = cur.weekId === weekId ? cur : { weekId, done: false, progress: cur.progress };
        return {
          ...ch,
          dungeons: {
            ...ch.dungeons,
            [dungeonId]: { weekId, done: !normalized.done, progress: normalized.progress }
          }
        };
      })
    });
  };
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

    const newCharacters = [...data.characters];
    const [draggedItem] = newCharacters.splice(draggedIndex, 1);
    newCharacters.splice(dropIndex, 0, draggedItem);

    setData({ ...data, characters: newCharacters });
    setDraggedIndex(null);
  };

  const handleDragEnd = () => {
    setDraggedIndex(null);
  };

  const handleDungeonDragStart = (e: React.DragEvent, index: number) => {
    setDraggedDungeonIndex(index);
    e.dataTransfer.effectAllowed = 'move';
  };

  const handleDungeonDragOver = (e: React.DragEvent) => {
    e.preventDefault();
    e.dataTransfer.dropEffect = 'move';
  };

  const handleDungeonDrop = (e: React.DragEvent, dropIndex: number) => {
    e.preventDefault();
    if (draggedDungeonIndex === null || draggedDungeonIndex === dropIndex) return;

    const newDungeons = [...data.dungeons];
    const [draggedItem] = newDungeons.splice(draggedDungeonIndex, 1);
    newDungeons.splice(dropIndex, 0, draggedItem);

    setData({ ...data, dungeons: newDungeons });
    setDraggedDungeonIndex(null);
  };

  const handleDungeonDragEnd = () => {
    setDraggedDungeonIndex(null);
  };

  const sortByEquipScore = (ascending: boolean) => {
    const sorted = [...data.characters].sort((a, b) => {
      const scoreA = a.equipScore || 0;
      const scoreB = b.equipScore || 0;
      return ascending ? scoreA - scoreB : scoreB - scoreA;
    });
    setData({ ...data, characters: sorted });
  };

  const sortByDungeonProgress = () => {
    const sorted = [...data.characters].sort((a, b) => {
      const doneA = data.dungeons.filter(
        d => a.dungeons[d.id]?.weekId === weekId && a.dungeons[d.id]?.done
      ).length;
      const doneB = data.dungeons.filter(
        d => b.dungeons[d.id]?.weekId === weekId && b.dungeons[d.id]?.done
      ).length;
      // 按完成数量从少到多排序（0个完成 -> 1个完成 -> 2个完成 -> ...）
      return doneA - doneB;
    });
    setData({ ...data, characters: sorted });
    setSortedDungeon(null);
  };

  const sortBySpecificDungeon = (dungeonId: string) => {
    // 如果当前已经按这个副本排序，则切换升降序
    const ascending = sortedDungeon?.id === dungeonId ? !sortedDungeon.ascending : false;
    
    const sorted = [...data.characters].sort((a, b) => {
      const doneA = a.dungeons[dungeonId]?.weekId === weekId && a.dungeons[dungeonId]?.done ? 1 : 0;
      const doneB = b.dungeons[dungeonId]?.weekId === weekId && b.dungeons[dungeonId]?.done ? 1 : 0;
      return ascending ? doneA - doneB : doneB - doneA; // false=已完成在前, true=未完成在前
    });
    
    setData({ ...data, characters: sorted });
    setSortedDungeon({ id: dungeonId, ascending });
  };

  const totalSlots = data.characters.length * data.dungeons.length;
  const totalDone = data.characters.reduce((acc, ch) => {
    const chDone = data.dungeons.filter(
      d => ch.dungeons[d.id]?.weekId === weekId && ch.dungeons[d.id]?.done
    ).length;
    return acc + chDone;
  }, 0);
  const overallPercent = totalSlots ? Math.round((totalDone / totalSlots) * 100) : 0;
  return (
    <section style={{ marginTop: 14 }}>
      <div className="card">
        <div className="row" style={{ justifyContent: 'space-between', alignItems: 'flex-start', flexWrap: 'wrap', gap: 10 }}>
          <div>
            <h2 style={{ marginBottom: 6 }}>本周CD面板</h2>
            <div className="muted" style={{ fontSize: 13 }}>北京时间：周一 07:00 重置 · 拖拽调整顺序 · 双击副本排序</div>
          </div>
          <div className="row" style={{ alignItems: 'center', flexWrap: 'wrap', gap: 8 }}>
            <span className="pill">当前周：{weekId}</span>
            <div style={{ borderLeft: '1px solid rgba(255,255,255,0.15)', height: '20px' }} />
            <button 
              onClick={() => sortByEquipScore(false)} 
              title="按装分从高到低排序" 
              className="sort-btn"
              style={{ fontSize: 13, padding: '6px 12px', display: 'flex', alignItems: 'center', gap: 4 }}
            >
              <span>装分</span>
              <span style={{ fontSize: 16, lineHeight: 1 }}>↓</span>
            </button>
            <button 
              onClick={() => sortByEquipScore(true)} 
              title="按装分从低到高排序" 
              className="sort-btn"
              style={{ fontSize: 13, padding: '6px 12px', display: 'flex', alignItems: 'center', gap: 4 }}
            >
              <span>装分</span>
              <span style={{ fontSize: 16, lineHeight: 1 }}>↑</span>
            </button>
            <div style={{ borderLeft: '1px solid rgba(255,255,255,0.15)', height: '20px' }} />
            <button 
              onClick={sortByDungeonProgress} 
              title="按副本完成数量排序（完成少的在前）" 
              className="sort-btn"
              style={{ fontSize: 13, padding: '6px 12px' }}
            >
              📊 副本进度
            </button>
          </div>
        </div>

        <div style={{ marginTop: 10, display: 'flex', flexDirection: 'column', gap: 6 }}>
          <div className="overall-progress-row">
            <div>
              <span style={{ fontSize: 12, color: 'var(--muted)' }}>副本总 progress</span>
              <div className="overall-progress">
                <div className="overall-progress__fill" style={{ width: `${overallPercent}%` }} />
              </div>
            </div>
            <div style={{ minWidth: '120px', textAlign: 'right', fontSize: 12, fontWeight: 600 }}>
              {totalDone}/{totalSlots} ({overallPercent}%)
            </div>
          </div>
        </div>

        <div style={{ marginTop: 12, overflowX: 'auto' }}>
          {data.characters.length === 0 ? (
            <div className="muted">暂无角色。</div>
          ) : (
            <div style={{ display: 'flex', flexDirection: 'column', gap: 6 }}>
              {/* 表头 */}
              <div className="cd-row cd-header">
                <div className="cd-char-name">角色</div>
                {data.dungeons.map((d, dIndex) => {
                  const isDraggingDungeon = draggedDungeonIndex === dIndex;
                  const isSorted = sortedDungeon?.id === d.id;
                  const sortIcon = isSorted ? (sortedDungeon.ascending ? ' ↑' : ' ↓') : '';
                  return (
                    <div 
                      key={d.id} 
                      className="cd-dungeon-cell"
                      draggable={true}
                      onDragStart={(e) => handleDungeonDragStart(e, dIndex)}
                      onDragOver={handleDungeonDragOver}
                      onDrop={(e) => handleDungeonDrop(e, dIndex)}
                      onDragEnd={handleDungeonDragEnd}
                      onDoubleClick={() => sortBySpecificDungeon(d.id)}
                      title={`${d.name}\n拖拽：调整副本顺序\n双击：按此副本排序`}
                      style={{
                        cursor: 'move',
                        opacity: isDraggingDungeon ? 0.5 : 1,
                        transition: 'all 0.2s ease',
                        background: isSorted ? 'rgba(110, 168, 254, 0.2)' : undefined,
                        fontWeight: isSorted ? 700 : 600,
                        boxShadow: isSorted ? '0 0 0 1px rgba(110, 168, 254, 0.4) inset' : undefined,
                        fontSize: 13
                      }}
                    >
                      {d.name}{sortIcon}
                    </div>
                  );
                })}
              </div>

              {/* 角色行 */}
              {data.characters.map((ch, index) => {
                const doneCount = data.dungeons.filter(
                  d => ch.dungeons[d.id]?.weekId === weekId && ch.dungeons[d.id]?.done
                ).length;
                const totalD = data.dungeons.length;
                const isDragging = draggedIndex === index;

                return (
                  <div 
                    key={ch.id} 
                    className="cd-row"
                    draggable={true}
                    onDragStart={(e) => handleDragStart(e, index)}
                    onDragOver={handleDragOver}
                    onDrop={(e) => handleDrop(e, index)}
                    onDragEnd={handleDragEnd}
                    style={{
                      cursor: 'move',
                      opacity: isDragging ? 0.5 : 1,
                      transition: 'opacity 0.2s'
                    }}
                  >
                    <div className="cd-char-name" title={ch.name}>
                      <div style={{display: 'flex', alignItems: 'center', gap: 10, flex: 1, minWidth: 0}}>
                        <span 
                          style={{ 
                            fontSize: '16px', 
                            color: 'rgba(255,255,255,0.4)', 
                            cursor: 'move',
                            transition: 'color 0.2s'
                          }} 
                          title="拖拽排序"
                          onMouseEnter={(e) => e.currentTarget.style.color = 'rgba(255,255,255,0.7)'}
                          onMouseLeave={(e) => e.currentTarget.style.color = 'rgba(255,255,255,0.4)'}
                        >
                          ☰
                        </span>
                        <div style={{display: 'flex', flexDirection: 'column', gap: 2, flex: 1, minWidth: 0}}>
                          <div style={{display: 'flex', alignItems: 'center', gap: 8}}>
                            <span className="cd-name-text" style={{fontSize: 14, fontWeight: 600}}>{ch.name}</span>
                            {ch.equipScore && ch.equipScore > 0 && (
                              <span style={{
                                fontSize: '11px', 
                                color: '#ffa500', 
                                fontWeight: 600,
                                padding: '1px 6px',
                                background: 'rgba(255, 165, 0, 0.15)',
                                borderRadius: '4px',
                                border: '1px solid rgba(255, 165, 0, 0.3)'
                              }}>
                                {ch.equipScore.toLocaleString()}
                              </span>
                            )}
                          </div>
                        </div>
                      </div>
                      <span 
                        className="cd-progress" 
                        style={{
                          fontSize: 12,
                          fontWeight: 600,
                          padding: '2px 8px',
                          borderRadius: '4px',
                          background: doneCount === totalD 
                            ? 'rgba(34, 197, 94, 0.2)' 
                            : doneCount === 0 
                            ? 'rgba(239, 68, 68, 0.15)'
                            : 'rgba(251, 146, 60, 0.2)',
                          color: doneCount === totalD 
                            ? '#6ee7b7' 
                            : doneCount === 0 
                            ? '#fca5a5'
                            : '#fdba74',
                          border: `1px solid ${doneCount === totalD 
                            ? 'rgba(34, 197, 94, 0.3)' 
                            : doneCount === 0 
                            ? 'rgba(239, 68, 68, 0.25)'
                            : 'rgba(251, 146, 60, 0.3)'}`
                        }}
                      >
                        {doneCount}/{totalD}
                      </span>
                    </div>
                    {data.dungeons.map(d => {
                      const st = ch.dungeons[d.id];
                      const done = st?.weekId === weekId ? st.done : false;
                      const progressStr = st?.weekId === weekId ? st.progress : '';

                      let cur = 0;
                      let total = 0;
                      let percent = 0;
                      if (progressStr) {
                        const m = progressStr.match(/(\d+)\/(\d+)/);
                        if (m) {
                          cur = parseInt(m[1]);
                          total = parseInt(m[2]);
                          percent = total > 0 ? Math.min(100, Math.max(0, Math.round((cur / total) * 100))) : 0;
                        }
                      }

                      const stateClass = done ? 'done' : progressStr ? 'progress' : 'pending';
                      const titleText = `${ch.name} - ${d.name}\n${done ? '✓ 已完成' : (progressStr ? `${progressStr} 已击杀` : '○ 未开始')}\n点击切换状态`;

                      return (
                        <button
                          key={d.id}
                          onClick={() => toggleDone(ch.id, d.id)}
                          className={`cd-dungeon-cell ${stateClass}`}
                          title={titleText}
                          style={{
                            fontSize: done ? 32 : 28,
                            fontWeight: 'bold',
                            padding: '12px 8px',
                            minHeight: '64px',
                            position: 'relative',
                            overflow: 'hidden'
                          }}
                        >
                          <span style={{
                            transition: 'all 0.2s ease',
                            display: 'inline-block'
                          }}>
                            {done ? '✓' : (progressStr ? '⟳' : '·')}
                          </span>
                          {progressStr && !done && total > 0 && (
                            <div style={{
                              position: 'absolute',
                              bottom: 6,
                              left: 8,
                              right: 8,
                              height: 6,
                              borderRadius: 999,
                              background: 'rgba(255,255,255,0.08)',
                              overflow: 'hidden',
                              border: '1px solid rgba(255,255,255,0.12)'
                            }}>
                              <div style={{
                                width: `${percent}%`,
                                height: '100%',
                                borderRadius: 999,
                                background: 'linear-gradient(90deg, #f59e0b, #fb923c)',
                                transition: 'width 0.25s ease'
                              }} />
                            </div>
                          )}
                          {progressStr && !done && total > 0 && (
                            <div style={{
                              position: 'absolute',
                              bottom: 16,
                              right: 8,
                              fontSize: 11,
                              fontWeight: 700,
                              color: 'rgba(255,255,255,0.8)'
                            }}>
                              {cur}/{total}
                            </div>
                          )}
                        </button>
                      );
                    })}
                  </div>
                );
              })}
            </div>
          )}
        </div>
      </div>
    </section>
  );
}

import React, { useMemo, useState } from 'react';
import type { DataModel } from './AccountManager';
import { getWeekId, getNow } from '../utils/week';

export function WeeklyPanel({ data, setData }: { data: DataModel; setData: (d: DataModel) => void }) {
  const weekId = useMemo(() => getWeekId(getNow()), [data.lastResetWeekId]);
  const [collapsedChars, setCollapsedChars] = useState<Record<string, boolean>>({});
  const [onlyUnfinished, setOnlyUnfinished] = useState(false);

  const toggleDone = (charId: string, dungeonId: string) => {
    setData({
      ...data,
      characters: data.characters.map(ch => {
        if (ch.id !== charId) return ch;
        const cur = ch.dungeons[dungeonId] || { weekId, done: false };
        // 如果周ID不同，先“归一化”到当前周
        const normalized = cur.weekId === weekId ? cur : { weekId, done: false };
        return {
          ...ch,
          dungeons: {
            ...ch.dungeons,
            [dungeonId]: { weekId, done: !normalized.done }
          }
        };
      })
    });
  };

  return (
    <section style={{ marginTop: 14 }}>
      <div className="card">
        <div className="row" style={{ justifyContent: 'space-between', alignItems: 'flex-start', flexWrap: 'wrap' }}>
          <div>
            <h2 style={{ marginBottom: 6 }}>本周CD面板</h2>
            <div className="muted" style={{ fontSize: 13 }}>北京时间：周一 07:00 重置</div>
          </div>
          <div className="row" style={{ alignItems: 'center', flexWrap: 'wrap' }}>
            <span className="pill">当前周：{weekId}</span>
            <label className="pill" style={{ cursor: 'pointer', userSelect: 'none' }} title="只显示未 100% 完成的角色">
              <input
                type="checkbox"
                checked={onlyUnfinished}
                onChange={e => setOnlyUnfinished(e.target.checked)}
                style={{ margin: 0 }}
              />
              只看未完成
            </label>
            <button
              onClick={() => {
                const next: Record<string, boolean> = {};
                for (const c of data.characters) next[c.id] = false;
                setCollapsedChars(next);
              }}
              title="展开所有角色"
            >
              全部展开
            </button>
            <button
              onClick={() => {
                const next: Record<string, boolean> = {};
                for (const c of data.characters) next[c.id] = true;
                setCollapsedChars(next);
              }}
              title="收起所有角色"
            >
              全部收起
            </button>
          </div>
        </div>

        <div style={{ marginTop: 12 }}>
          {data.characters.length === 0 ? (
            <div className="muted">暂无角色。</div>
          ) : (
            <div className="grid">
              {data.characters.map(ch => {
                const doneCount = data.dungeons.filter(
                  d => ch.dungeons[d.id]?.weekId === weekId && ch.dungeons[d.id]?.done
                ).length;
                const totalD = data.dungeons.length;
                const pctC = totalD === 0 ? 0 : Math.round((doneCount / totalD) * 100);
                const pctClass = pctC === 100 ? 'success' : pctC >= 50 ? 'info' : 'warn';
                const collapsed = !!collapsedChars[ch.id];
                const hasUnfinished = totalD === 0 ? true : doneCount < totalD;

                // 只看未完成：角色必须还有“未打”的副本
                if (onlyUnfinished && !hasUnfinished) return null;

                return (
                  <div key={ch.id} className="card subtle">
                    <div className="row" style={{ justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap' }}>
                      <div className="row" style={{ gap: 10, alignItems: 'center' }}>
                        <button
                          onClick={() => setCollapsedChars(prev => ({ ...prev, [ch.id]: !collapsed }))}
                          title={collapsed ? '展开该角色' : '收起该角色'}
                        >
                          {collapsed ? '▶' : '▼'}
                        </button>
                        <div style={{ fontWeight: 700 }}>角色：{ch.name}</div>
                      </div>
                      <span className={`pill ${pctClass}`}>完成：{doneCount}/{totalD}（{pctC}%）</span>
                    </div>

                    {collapsed ? null : (
                      <div
                        style={{
                          display: 'grid',
                          gridTemplateColumns: 'repeat(auto-fit, minmax(180px, 1fr))',
                          gap: 10,
                          marginTop: 10
                        }}
                      >
                        {data.dungeons
                          .filter(d => {
                            if (!onlyUnfinished) return true;
                            const st = ch.dungeons[d.id];
                            const done = st?.weekId === weekId ? st.done : false;
                            return !done;
                          })
                          .map(d => {
                          const st = ch.dungeons[d.id];
                          const done = st?.weekId === weekId ? st.done : false;

                          return (
                            <button
                              key={d.id}
                              onClick={() => toggleDone(ch.id, d.id)}
                              className={done ? 'primary' : ''}
                              style={{
                                textAlign: 'left',
                                display: 'grid',
                                gap: 4,
                                padding: '12px 12px'
                              }}
                              title="点击切换已打/未打"
                            >
                              <div style={{ fontWeight: 700 }}>{d.name}</div>
                              <div className="muted" style={{ color: done ? 'rgba(255,255,255,0.92)' : undefined }}>
                                {done ? '已打过' : '未打'}
                              </div>
                            </button>
                          );
                          })}
                      </div>
                    )}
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

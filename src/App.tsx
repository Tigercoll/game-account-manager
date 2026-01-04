import React, { useState } from 'react';
import { HomePanel, ManagePanel, useGameData } from './components/AccountManager';
import { SettingsPanel } from './components/SettingsPanel';
import { useToast } from './components/Toast';

export default function App() {
  const { data, setData, resetThisWeek, clearAll } = useGameData();
  const [page, setPage] = useState<'home' | 'manage' | 'settings'>('home');
  const { showToast, ToastContainer } = useToast();

  return (
    <>
      <div className="container">
        <div className="card" style={{ padding: 18, marginBottom: 14 }}>
          <div className="row" style={{ justifyContent: 'space-between', alignItems: 'flex-start', flexWrap: 'wrap' }}>
            <div>
              <h1 style={{ marginBottom: 8 }}>副本 CD 管理</h1>
              <div className="muted" style={{ fontSize: 13 }}>北京时间周一 07:00 自动重置；点击副本卡片即可切换「已打/未打」。</div>
            </div>

            <div className="tabs" role="tablist" aria-label="页面切换">
              <button
                className={`tab ${page === 'home' ? 'active' : ''}`}
                onClick={() => setPage('home')}
                role="tab"
                aria-selected={page === 'home'}
              >
                主页
              </button>
              <button
                className={`tab ${page === 'manage' ? 'active' : ''}`}
                onClick={() => setPage('manage')}
                role="tab"
                aria-selected={page === 'manage'}
              >
                管理
              </button>
              <button
                className={`tab ${page === 'settings' ? 'active' : ''}`}
                onClick={() => setPage('settings')}
                role="tab"
                aria-selected={page === 'settings'}
              >
                设置
              </button>
            </div>
          </div>
        </div>

        {page === 'home' ? (
          <HomePanel data={data} setData={setData} showToast={showToast} />
        ) : page === 'manage' ? (
          <ManagePanel
            data={data}
            setData={setData}
            onResetThisWeek={resetThisWeek}
            onClearAll={clearAll}
            showToast={showToast}
          />
        ) : (
          <SettingsPanel showToast={showToast} />
        )}
      </div>
      
      <ToastContainer />
    </>
  );
}

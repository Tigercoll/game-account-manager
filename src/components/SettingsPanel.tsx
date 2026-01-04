import React, { useState, useEffect } from 'react';

interface SettingsPanelProps {
  showToast: (message: string, type: 'success' | 'error' | 'info' | 'warning') => void;
}

export function SettingsPanel({ showToast }: SettingsPanelProps) {
  const [jx3DataPath, setJx3DataPath] = useState('');
  const [isValidating, setIsValidating] = useState(false);
  const [isSaving, setIsSaving] = useState(false);

  // 加载配置
  useEffect(() => {
    loadConfig();
  }, []);

  const loadConfig = async () => {
    try {
      const response = await fetch('http://localhost:3001/api/jx3-config');
      const config = await response.json();
      setJx3DataPath(config.jx3DataPath || '');
    } catch (error) {
      console.error('加载配置失败:', error);
    }
  };

  const handleValidate = async () => {
    if (!jx3DataPath.trim()) {
      showToast('请输入剑三数据路径', 'warning');
      return;
    }

    setIsValidating(true);
    try {
      const response = await fetch('http://localhost:3001/api/jx3-config/validate', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ jx3DataPath })
      });
      const result = await response.json();
      
      if (result.valid) {
        showToast('路径验证成功！', 'success');
      } else {
        showToast(result.message || '路径验证失败', 'error');
      }
    } catch (error) {
      console.error('验证失败:', error);
      showToast('验证请求失败', 'error');
    } finally {
      setIsValidating(false);
    }
  };

  const handleSave = async () => {
    if (!jx3DataPath.trim()) {
      showToast('请输入剑三数据路径', 'warning');
      return;
    }

    setIsSaving(true);
    try {
      const response = await fetch('http://localhost:3001/api/jx3-config', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ jx3DataPath })
      });
      const result = await response.json();
      
      if (result.success) {
        showToast('配置保存成功！', 'success');
      } else {
        showToast(result.error || '保存失败', 'error');
      }
    } catch (error) {
      console.error('保存失败:', error);
      showToast('保存请求失败', 'error');
    } finally {
      setIsSaving(false);
    }
  };

  return (
    <div className="settings-panel">
      <div className="settings-section">
        <h3>剑网三数据配置</h3>
        
        <div className="setting-item">
          <label htmlFor="jx3-data-path">游戏数据路径</label>
          <div className="path-input-group">
            <input
              id="jx3-data-path"
              type="text"
              value={jx3DataPath}
              onChange={(e) => setJx3DataPath(e.target.value)}
              placeholder="例如: D:\SeasunGame\Game\JX3_CLASSIC\bin\classic_yq\interface\my#data\!all-users@classic_yq\userdata\role_statistics\dungeon_stat.v3.db"
              className="path-input"
            />
          </div>
          <p className="setting-hint">
            请选择剑网三安装目录下的 <code>dungeon_stat.v3.db</code> 文件
          </p>
          <p className="setting-hint">
            默认路径：<code>游戏目录\bin\classic_yq\interface\my#data\!all-users@classic_yq\userdata\role_statistics\dungeon_stat.v3.db</code>
          </p>
        </div>

        <div className="setting-actions">
          <button
            onClick={handleValidate}
            disabled={isValidating || !jx3DataPath.trim()}
            className="btn-secondary"
          >
            {isValidating ? '验证中...' : '验证路径'}
          </button>
          <button
            onClick={handleSave}
            disabled={isSaving || !jx3DataPath.trim()}
            className="btn-primary"
          >
            {isSaving ? '保存中...' : '保存配置'}
          </button>
        </div>
      </div>

      <div className="settings-section">
        <h3>使用说明</h3>
        <ul className="settings-help">
          <li>1. 在输入框中填写剑网三数据文件的完整路径</li>
          <li>2. 点击「验证路径」确认路径是否正确</li>
          <li>3. 点击「保存配置」保存设置</li>
          <li>4. 配置保存后，点击「同步剑网三数据」即可自动读取游戏进度</li>
          <li>⚠️ 注意：需要在游戏内打开统计界面（F12）后数据才会更新</li>
        </ul>
      </div>

      <div className="settings-section">
        <h3>如何找到数据文件？</h3>
        <ol className="settings-help">
          <li>1. 找到剑网三安装目录（通常在 D:\SeasunGame\Game\JX3_CLASSIC）</li>
          <li>2. 依次进入：<code>bin\classic_yq\interface\my#data\!all-users@classic_yq\userdata\role_statistics\</code></li>
          <li>3. 找到 <code>dungeon_stat.v3.db</code> 文件</li>
          <li>4. 复制完整路径并粘贴到上方输入框</li>
        </ol>
      </div>
    </div>
  );
}

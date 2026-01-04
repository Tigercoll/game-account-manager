import React, { useState, useEffect } from 'react';

interface JX3Character {
  name: string;
  dungeonCount: number;
}

interface SyncDialogProps {
  isOpen: boolean;
  onClose: () => void;
  onConfirm: (selectedCharacters: string[], selectedDungeonIds: string[]) => void;
  jx3Characters: JX3Character[];
}

// 副本ID列表
const DUNGEON_LIST = [
  { id: '231', name: '25人花月' },
  { id: '230', name: '25人英雄花月' },
  { id: '220', name: '25人龙门' },
  { id: '221', name: '25人英雄龙门' },
  { id: '236', name: '25人挑战仙侣' },
  { id: '237', name: '10人仙侣' }
];

export function SyncDialog({ isOpen, onClose, onConfirm, jx3Characters }: SyncDialogProps) {
  const [selectedCharacters, setSelectedCharacters] = useState<Set<string>>(new Set());
  const [selectedDungeons, setSelectedDungeons] = useState<Set<string>>(new Set());
  const [searchText, setSearchText] = useState('');
  const [dungeonSearchText, setDungeonSearchText] = useState('');
  const [currentTab, setCurrentTab] = useState<'characters' | 'dungeons'>('characters');

  useEffect(() => {
    if (isOpen) {
      // 默认全选
      setSelectedCharacters(new Set(jx3Characters.map(c => c.name)));
      setSelectedDungeons(new Set(DUNGEON_LIST.map(d => d.id)));
      // 重置搜索
      setSearchText('');
      setDungeonSearchText('');
    }
  }, [isOpen, jx3Characters]);

  if (!isOpen) return null;

  const filteredCharacters = jx3Characters.filter(c => 
    c.name.toLowerCase().includes(searchText.toLowerCase())
  );

  const filteredDungeons = DUNGEON_LIST.filter(d =>
    d.name.toLowerCase().includes(dungeonSearchText.toLowerCase()) ||
    d.id.includes(dungeonSearchText)
  );

  const toggleCharacter = (name: string) => {
    const newSet = new Set(selectedCharacters);
    if (newSet.has(name)) {
      newSet.delete(name);
    } else {
      newSet.add(name);
    }
    setSelectedCharacters(newSet);
  };

  const toggleDungeon = (id: string) => {
    const newSet = new Set(selectedDungeons);
    if (newSet.has(id)) {
      newSet.delete(id);
    } else {
      newSet.add(id);
    }
    setSelectedDungeons(newSet);
  };

  const selectAllCharacters = () => {
    setSelectedCharacters(new Set(filteredCharacters.map(c => c.name)));
  };

  const selectNoneCharacters = () => {
    setSelectedCharacters(new Set());
  };

  const selectAllDungeons = () => {
    setSelectedDungeons(new Set(filteredDungeons.map(d => d.id)));
  };

  const selectNoneDungeons = () => {
    setSelectedDungeons(new Set());
  };

  const handleConfirm = () => {
    onConfirm(Array.from(selectedCharacters), Array.from(selectedDungeons));
  };

  return (
    <div className="dialog-overlay" onClick={onClose}>
      <div className="dialog-content" onClick={(e) => e.stopPropagation()}>
        <div className="dialog-header">
          <h3>选择同步内容</h3>
          <button className="dialog-close" onClick={onClose}>✕</button>
        </div>

        <div className="dialog-tabs">
          <button 
            className={`dialog-tab ${currentTab === 'characters' ? 'active' : ''}`}
            onClick={() => setCurrentTab('characters')}
          >
            角色 ({selectedCharacters.size}/{jx3Characters.length})
          </button>
          <button 
            className={`dialog-tab ${currentTab === 'dungeons' ? 'active' : ''}`}
            onClick={() => setCurrentTab('dungeons')}
          >
            副本 ({selectedDungeons.size}/{DUNGEON_LIST.length})
          </button>
        </div>

        <div className="dialog-body">
          {currentTab === 'characters' ? (
            <>
              <div className="dialog-search">
                <input
                  type="text"
                  placeholder="搜索角色名..."
                  value={searchText}
                  onChange={(e) => setSearchText(e.target.value)}
                  className="dialog-search-input"
                />
              </div>

              <div className="dialog-actions-bar">
                <button onClick={selectAllCharacters} className="btn-link">全选</button>
                <button onClick={selectNoneCharacters} className="btn-link">取消全选</button>
                <span className="dialog-count">
                  已选择 {selectedCharacters.size} / {jx3Characters.length}
                </span>
              </div>

              <div className="dialog-character-list">
                {filteredCharacters.map((char) => (
                  <label key={char.name} className="dialog-character-item">
                    <input
                      type="checkbox"
                      checked={selectedCharacters.has(char.name)}
                      onChange={() => toggleCharacter(char.name)}
                    />
                    <span className="character-name">{char.name}</span>
                    <span className="character-info">{char.dungeonCount} 个副本</span>
                  </label>
                ))}
              </div>

              {filteredCharacters.length === 0 && (
                <div className="dialog-empty">
                  没有找到匹配的角色
                </div>
              )}
            </>
          ) : (
            <>
              <div className="dialog-search">
                <input
                  type="text"
                  placeholder="搜索副本名或ID..."
                  value={dungeonSearchText}
                  onChange={(e) => setDungeonSearchText(e.target.value)}
                  className="dialog-search-input"
                />
              </div>

              <div className="dialog-actions-bar">
                <button onClick={selectAllDungeons} className="btn-link">全选</button>
                <button onClick={selectNoneDungeons} className="btn-link">取消全选</button>
                <span className="dialog-count">
                  已选择 {selectedDungeons.size} / {DUNGEON_LIST.length}
                </span>
              </div>

              <div className="dialog-character-list">
                {filteredDungeons.map((dungeon) => (
                  <label key={dungeon.id} className="dialog-character-item">
                    <input
                      type="checkbox"
                      checked={selectedDungeons.has(dungeon.id)}
                      onChange={() => toggleDungeon(dungeon.id)}
                    />
                    <span className="character-name">{dungeon.name}</span>
                    <span className="character-info">ID: {dungeon.id}</span>
                  </label>
                ))}
              </div>

              {filteredDungeons.length === 0 && (
                <div className="dialog-empty">
                  没有找到匹配的副本
                </div>
              )}
            </>
          )}
        </div>

        <div className="dialog-footer">
          <button onClick={onClose} className="btn-secondary">
            取消
          </button>
          <button 
            onClick={handleConfirm} 
            className="btn-primary"
            disabled={selectedCharacters.size === 0 || selectedDungeons.size === 0}
          >
            同步 ({selectedCharacters.size}角色 × {selectedDungeons.size}副本)
          </button>
        </div>
      </div>
    </div>
  );
}

# 剑网三副本 CD 管理器

一个现代化的剑网三（JX3）副本 CD 管理工具，支持自动同步游戏数据、实时进度追踪和美观的可视化界面。

![License](https://img.shields.io/badge/license-MIT-blue.svg)
![Node](https://img.shields.io/badge/node-%3E%3D18.0.0-brightgreen.svg)
![React](https://img.shields.io/badge/react-18.2.0-blue.svg)

## ✨ 功能特性

- 🎮 **自动同步**：直接读取剑网三游戏数据，自动同步副本进度
- 📊 **进度可视化**：环形进度条、状态图标、底部进度条多维度展示
- 🎨 **现代 UI**：玻璃拟态设计、渐变色彩、流畅动画
- 💾 **数据持久化**：SQLite 数据库自动保存，数据永不丢失
- 🔔 **智能通知**：Toast 通知系统提供即时反馈
- ⚡ **一键启动**：双击启动脚本自动开启前后端服务
- 📅 **周 CD 管理**：支持多角色、多副本的周常任务追踪

## 🎯 支持的副本

| 副本名称 | 难度 | Boss 数量 |
|---------|------|----------|
| 25人挑战仙侣 | 挑战 | 5 |
| 25人英雄仙侣 | 英雄 | - |
| 10人仙侣 | 普通 | 3 |
| 25人花月 | 普通 | 5 |
| 25人英雄花月 | 英雄 | 3 |
| 25人龙门 | 普通 | - |
| 25人英雄龙门 | 英雄 | - |

## 🛠️ 技术栈

### 前端
- **React 18.2.0** - UI 框架
- **TypeScript 5.9.3** - 类型安全
- **Vite 7.2.4** - 构建工具
- **CSS3** - 玻璃拟态、渐变、动画

### 后端
- **Node.js** - 运行环境
- **Express 5.2.1** - Web 框架
- **better-sqlite3 12.5.0** - 数据库

## 📦 安装步骤

### 前置要求

- Node.js >= 18.0.0
- npm >= 9.0.0
- 剑网三经典版（classic_yq）

### 安装依赖

```bash
# 克隆项目
git clone <repository-url>
cd game-account-manager

# 安装依赖
npm install
```

## 🚀 使用方法

### 方式一：一键启动（推荐）

双击运行 `启动.bat` 文件，脚本会自动：
1. 停止已有的 Node 进程
2. 启动后端服务器（端口 3001）
3. 启动前端开发服务器（端口 5173）
4. 自动打开浏览器访问应用

### 方式二：手动启动

```bash
# 启动后端服务器
npm run server

# 新开终端，启动前端
npm run dev
```

访问 http://localhost:5173

## 📖 功能说明

### 1. 角色管理

- **添加角色**：在「管理」标签页添加游戏角色
- **删除角色**：点击角色名旁的删除按钮
- **编辑角色名**：点击角色名即可编辑

### 2. 副本同步

点击「同步剑网三数据」按钮，系统会：
- 读取游戏本地数据库（`dungeon_stat.v3.db`）
- 自动匹配角色名（支持服务器后缀）
- 更新副本完成状态和 Boss 击杀进度
- 显示同步结果通知

**注意**：需要在游戏内打开过统计界面，数据才会更新到本地。

### 3. 进度显示

每个副本格子显示：
- **✓** - 本周已完成（绿色渐变 + 发光效果）
- **⟳** - 进行中（橙色渐变 + 环形进度）
- **·** - 未开始（灰色半透明）
- **进度数字**：显示「已击杀/总 Boss 数」（如 4/5）
- **底部进度条**：可视化击杀进度百分比

### 4. 手动标记

- 点击副本格子可手动切换完成状态
- 所有操作自动保存到数据库

### 5. 数据重置

每周一 07:00 自动重置所有副本状态（功能在开发中）

## 📁 项目结构

```
game-account-manager/
├── server/                 # 后端服务
│   ├── index.js           # Express 服务器
│   ├── database.js        # 数据库初始化
│   ├── jx3-sync.js        # JX3 数据同步逻辑
│   └── game-account-manager.db  # SQLite 数据库
├── src/                   # 前端源码
│   ├── App.tsx            # 主应用组件
│   ├── main.tsx           # 应用入口
│   ├── style.css          # 全局样式
│   ├── components/        # React 组件
│   │   ├── AccountManager.tsx  # 数据管理器
│   │   ├── AccountList.tsx     # 角色列表
│   │   ├── WeeklyPanel.tsx     # 副本 CD 面板
│   │   ├── DungeonManager.tsx  # 副本管理
│   │   └── Toast.tsx           # 通知组件
│   └── utils/             # 工具函数
│       ├── api.ts         # API 调用
│       ├── database.ts    # 类型定义
│       ├── storage.ts     # 数据导入导出
│       └── week.ts        # 周期计算
├── start.ps1              # PowerShell 启动脚本
├── 启动.bat               # Windows 启动脚本
├── package.json           # 项目配置
├── tsconfig.json          # TypeScript 配置
└── vite.config.ts         # Vite 配置
```

## ⚙️ 配置说明

### 游戏数据路径

默认游戏数据路径（可在 `server/jx3-sync.js` 中修改）：
```javascript
const JX3_DATA_PATH = 'D:/SeasunGame/Game/JX3_CLASSIC/bin/classic_yq/interface/my#data/!all-users@classic_yq/userdata/role_statistics/dungeon_stat.v3.db';
```

### 副本 ID 映射

副本 ID 映射配置在 `server/jx3-sync.js` 中：
```javascript
const DUNGEON_ID_MAP = {
  236: '25人挑战仙侣',
  237: '10人仙侣',
  231: '25人花月',
  230: '25人英雄花月',
  220: '25人龙门',
  221: '25人英雄龙门'
};
```

## 🔧 开发指南

### 启动开发环境

```bash
# 开发模式（支持热重载）
npm run dev        # 前端开发服务器
npm run server     # 后端服务器
```

### 构建生产版本

```bash
npm run build      # 构建前端
npm run preview    # 预览构建结果
```

### 数据库操作

```bash
# 查看数据库
node -e "import Database from 'better-sqlite3'; const db = new Database('./server/game-account-manager.db'); console.log(db.prepare('SELECT * FROM characters').all());"
```

## 📝 API 接口

### GET `/api/data`
获取所有角色和副本数据

### POST `/api/data`
保存角色和副本数据

### POST `/api/sync-jx3`
同步剑网三游戏数据

**返回示例：**
```json
{
  "success": true,
  "message": "成功同步 18/21 个角色，更新了 3 个副本状态",
  "stats": {
    "updates": [
      "丐包包·缘起稻香 - 25人挑战仙侣 ✓",
      "胖包包·缘起稻香 - 25人挑战仙侣 ✓",
      "藏二爷 - 25人挑战仙侣 ✓"
    ]
  }
}
```

## 🐛 常见问题

### Q: 同步失败怎么办？
A: 确保：
1. 游戏路径配置正确
2. 游戏内打开过统计界面（F12 → 统计）
3. 后端服务正常运行（端口 3001）

### Q: 角色名匹配不上？
A: 系统会自动清理服务器后缀（·/@ 后的内容），如果仍无法匹配，请检查角色名是否完全一致。

### Q: 数据会丢失吗？
A: 不会，所有数据自动保存到 SQLite 数据库（`server/game-account-manager.db`），建议定期备份该文件。

### Q: 如何添加新副本？
A: 在 `server/jx3-sync.js` 的 `DUNGEON_ID_MAP` 中添加副本 ID 映射即可。

## 📄 License

MIT License - 详见 [LICENSE](LICENSE) 文件

## 🤝 贡献

欢迎提交 Issue 和 Pull Request！

## 📮 联系方式

如有问题或建议，欢迎通过 Issue 联系。

---

**注意**：本项目仅供学习交流使用，请勿用于商业用途。

# Game Account Manager

本项目用于管理游戏账号、角色及每周副本 CD，支持本地存储和自动跨周重置。

## 主要功能

- 账号/角色/副本的增删改查
- 每周一 07:00 自动重置所有 CD 状态为未打
- 本地存储，无需服务器
- 一键重置与数据导出

## 快速开始

```shell
npm install
npm run dev
```

访问 http://localhost:5173 即可使用。

## 数据备份

可在页面内导出/导入数据，或直接备份浏览器 localStorage。

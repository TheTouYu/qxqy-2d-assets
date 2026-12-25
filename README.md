# 千星 2D 图片与界面动效资产库

收集千星编辑器的图片和界面动效，实测可见范围、偏移与时间变化，为后续游戏的图元拟合和 UI 布局提供可查询的原生资源。见[项目入口](docs/CURRENT.md)和[采集看板](.scratch/atlas/BOARD.md)。本仓库保留 2D 模板用于验证，原始录像和采集证据只保留在本机。

- 技能：`.agents/skills/`（目录链接到主仓库；见 `AGENTS.md`）
- 自检：`node E:\h\genshin-ts/scripts/bootstrap-game.mjs --check --dir .`
- 开工：先读 `docs/CURRENT.md`；新游戏加载 `game-from-scratch`，已有游戏按当前任务选技能

## 目录

```
lua/    玩法/客户端 Lua 或 TS 源码
docs/   设计、规格、复盘
tests/  无头用例
```

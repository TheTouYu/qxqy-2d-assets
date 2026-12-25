# 千星 2D 图片与界面动效资产库 · 工程规则

> 技能是**目录链接**，源在主仓库 `E:\h\genshin-ts/.agents/skills/`；本仓库不复制技能。
> 改技能 = 去主仓库改并在主仓库提交；本项目里的改动会**立刻**生效。

## 开工顺序
1. 本工程维护千星图片与界面动效资产库。先读 `docs/CURRENT.md` 和采集看板。模板游戏仅用作接入测试。
2. 每阶段按表加载资产 / 节点图 / 真机技能，不凭记忆猜命令；完整输出落文件，单次返回≤6000字符，未变化材料不重复全文读取。
3. 每条写回命令后跟 `list/inspect` 回读。模拟器、浏览器与真机按各自证据报告。需要真机交付时继续核对设备实跑。


## 地图所有权（硬规则，2026-12-01 事故）
- 本机试玩无需地图。要交付到地图而尚未登记时，取得用户当轮授权后用 `gsts maps:create --name "千星 2D 图片与界面动效资产库"` 建**自己的地图**，然后
  `node E:\h\genshin-ts/scripts/bootstrap-game.mjs --set-map <id> --dir .` 登记到 `.agents/project.json`。
- **禁止**对 `project.json` 里 `mapId` 以外的一切地图执行写操作（变量/信号/成就/挂载/脚本注册/注入）。
  别人的地图只能 `list/inspect` 只读；要复用素材先复制成自己的地图。
- 每次写地图前先跑：
  `node E:\h\genshin-ts/scripts/assert-map-owner.mjs --map-id <id> --dir .`

## 自检
```bash
node E:\h\genshin-ts/scripts/bootstrap-game.mjs --check --dir .
```
断链/主仓库搬家后：`--relink`。新增技能时重跑 bootstrap 更新锁文件。

## 红线
- **不要复制技能**（`cp -r`）：副本会随主仓库迭代过期，且同一技能出现两份实体
- **不要把 `.agents/skills/` 提交进本仓库**（`.gitignore` 已排除；只提交 lock）
- 技能只读：要改就改主仓库，改完在本项目重跑 `--check` 确认链接仍通

## 千星游戏工作室
项目私有记忆 4a04ee9364262e08，共享经验 game-studio@4201d00040b6db05。日常 memo_write 默认写本项目。需要补证时带本轮真实 cwd 与 sessionId，用 memo_recall(folder=共享桶哈希)；历史材料只用来取证。
1. 首次先看 docs/STUDIO.md。收到任务先 node game.mjs find "功能词"，按给出的真源、测试和记忆桶查证。技能路径按所属 SKILL.md 的真实路径解析；宿主由 .agents/skills.lock.json 的 mainRepo 定位。
2. 优先沿用现有图元拟合和 UI 控件工具。若会话技能列表尚未刷新，直接读 .agents/skills 下对应的链接文件。
3. 本地组件位于 kit/reuse，按需接线。所有旧项目、链接的共享工具链和历史地图只读。图、信号、玩家、存档在本项目重新定义。任何地图写入另核所有权和授权。
4. 做多人、元素或引导先查 node game.mjs find battle。node game.mjs icons 列图标。2D 已带这些模块，其他工程可用 node game.mjs take battle。原项目回归用 node game.mjs test battle。
5. 每次有效迭代执行 docs/STUDIO.md 的回灌步骤，记录失败用例、证据层和适用范围。收轮运行 node game.mjs doctor。

## 采集看板

[当前任务与验收顺序](.scratch/atlas/BOARD.md)

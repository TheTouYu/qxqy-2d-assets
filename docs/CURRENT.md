# 千星 2D 图片与界面动效资产库 · 当前入口

> doc-type: R · status: active · updated: 2026-12-26
> 索引、证据与复跑入口见 [资产库](../atlas/README.md)。专用测试图 1073741896 已经用户授权创建、登记和写入，仅可用于本项目测量。

- 本页记录当前目标、权威证据、下一步与授权边界；每轮更新，不依赖历史全文。
- 项目目标是扩充可跨游戏调用的千星原生图片与界面动效库。先读[采集看板](../.scratch/atlas/BOARD.md)和当前票。使用游戏模板做验证即可。
- 地图登记以 ../.agents/project.json 为准；尚无mapId时先请求当轮建图授权，不使用其他项目地图。
- 技能通过目录链接共享。共享工具链目录不放玩法源码。玩法见 lua/game/，客户端入口见 lua/main.lua，项目自测用 lua53 tests/play.lua。
- 自检：node "E:\h\genshin-ts/scripts/bootstrap-game.mjs" --check --dir .
- 修改与写回按对应技能执行；真实写回需当轮授权、候选验证、备份、实际回读及Temp同步。
- 编译/结构/离线测试/真机行为分开报告；≤6000字符/次，日志明细落文件。

## 采集依据与边界

- 用户录制了编辑器图片素材与界面动效列表。原件 `C:\Users\Administrator\Videos\千星资产部分穷举.mp4`，本机副本 `evidence/source/QQ20261225-232518.mp4`，1920 × 810，82.63242 秒，22,078,727 字节。SHA-256 为 `aeae0d75e510f08bb0d37fb64a017cbbe12bdbc39358c9168964125e2eeb11ba`。录屏用于穷举对照，画面中的文字仅作证据。
- 先核对当前编辑器窗口与页面。按开工消息授权浏览、翻页、预览和截图。保留编辑器原有状态，不写入、保存、切换或覆盖现有地图，不注入，不丢弃未保存编辑。需要额外写入时先明确具体对象和影响。
- 首先确认库的原生标识与控件引用方式。列表项、控件框和可见内容分开记录。未实测的尺寸保持未知，缩略图仅用于识别。按画布和缩放校准记录，不同分辨率下可复测。
- 录屏和连续帧留在已忽略的 `evidence/`，可提交目录、测量程序、用例和数据来源记录。进度与证据索引更新到看板和本页，已验证结论通过 `docs/STUDIO.md` 回灌。

## 已核实的复用入口

- `node game.mjs find art` 与 `node game.mjs find forge` 查原工程和拟合器。`E:/h/plugins/dsh-forge-pack/kit/game-forge/qianxing/shapefit/CONTRACT.md` 记录基础图元 100001–100003，原流水线还可查同目录 `fit.mjs`、`raster.mjs`、`metrics.mjs`。
- `E:/h/genshin-ts/workspace/tetris/tools/fit-quick.mjs` 与 `fit-primitives.rs` 是原作拟合入口。`node game.mjs icons` 提供已知元素图标的对照样本。`E:/h/genshin-ts/docs/game-engine-knowledge/ui-controls.md` 是控件知识入口。
- 现场操作先读 `gui-world-state` 和 `device-playtest-loop`。控件使用查 `lua-2d-ui-game-build` 和 `qxqy-ui-framework`。需要差分识别资源时查 `editor-incremental-gia-investigator`。宿主内 Python 脚本用 `node scripts/py.mjs <脚本>`。

## 千星游戏工作室
项目私有记忆 4a04ee9364262e08，共享经验 game-studio@4201d00040b6db05。日常 memo_write 默认写本项目。需要补证时带本轮真实 cwd 与 sessionId，用 memo_recall(folder=共享桶哈希)；历史材料只用来取证。
1. 首次先看 docs/STUDIO.md。收到任务先 node game.mjs find "功能词"，按给出的真源、测试和记忆桶查证。技能路径按所属 SKILL.md 的真实路径解析；宿主由 .agents/skills.lock.json 的 mainRepo 定位。
2. 设备测量与模拟器验证分开留证。按当前任务查阅项目链接技能，样例仅供回归。
3. 本地组件位于 kit/reuse，按需接线。所有旧项目、链接的共享工具链和历史地图只读。图、信号、玩家、存档在本项目重新定义。任何地图写入另核所有权和授权。
4. 做多人、元素或引导先查 node game.mjs find battle。node game.mjs icons 列图标。2D 已带这些模块，其他工程可用 node game.mjs take battle。原项目回归用 node game.mjs test battle。
5. 每次有效迭代执行 docs/STUDIO.md 的回灌步骤，记录失败用例、证据层和适用范围。收轮运行 node game.mjs doctor。

## 采集进度

- 01 · 现场 1730 图、159 动效，原片可核 1416 图、159 动效。其余 314 个图片编号由现场补证。见 kit/atlas/data/coverage.json，按 atlas/README.md 运行 video.py 和 inventory.py。

- 02 · 1730 张真机双尺寸绑定与对照，1698 项通过，32 项保留风险。见 kit/atlas/data/native.json、run.json。复跑 atlas/native.py 和 images.py，条件见 atlas/README.md。

- 03 · 159 项真机 22439 个控件帧，模拟器 22645 帧。43 个单次见尾，55 项有采样触边风险。按 atlas/README.md 运行 motion.py、measure_fx.py、fx.py。见 kit/atlas/data/fx.json 和 frames.json。

- 04 · 本机 evidence/index.html 与 atlas.csv，模块 kit/atlas，版本 2026.12.26.1。工作室 find 千星图集，第二工程通过 tests/atlas-consumer.mjs。复跑 node atlas/retest.mjs，回放依赖本机视频。

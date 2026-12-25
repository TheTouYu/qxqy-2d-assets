# 千星原生 UI 资产索引

## 01 · 可追溯清单

2026-12-25 的 1920 × 810 录屏共 2474 帧。约 3.5–20.2 秒为特效选择器，先循环、筛选、再次展开，12.6–13.2 秒过渡到非循环。23.776 秒进入图片，单色功能图标只出现前四行，随后按彩色装饰、两组底板、基础形状、手柄提示、分隔线、特殊字符、技能天赋、道具、造物、人物顺序浏览。逐段首尾帧和 PTS 见 [覆盖表](../kit/atlas/data/coverage.json)。视频中可定位图片 1416，动效 159。另有两张图露出一部分但编号被录制按钮挡住，未计入。

现场资源面板 16 类、1730 张，动效 62 循环和 97 非循环，共 1889 个不同编号。视频缺的 314 项为 100191–100214、101001–101080、102001–102052、103001–103148、104001–104010。自定义面板此时为空。107020 直接跳 107031，动效 10001123 未出现。只报告当前界面和版本可见的集合。旧字典的 1543 个图片 ID 全在，其中未收的 187 个新编号按原生标签保存。字典确认全部动效的名字和模式。

[记录](../kit/atlas/data/inventory.json) 中 image.name 为原标签，alias 是辅助名。variants 保持工作室图标语义和变体，不能凭不同名字增加 ID 数。editor 每项为现场文件、列中心 X、编号中心 Y（动效取行中心）。video 为视频帧号、秒、缩略图中心 X/Y、整行相关系数（动效为人工读数）。帧号从零开始，空值为无可核对编号。例 100101 见 live/fn0.jpg (291,513) 和原片帧 728 的 (328,555)。slot 为本地 thumbs.jpg 中从零开始的格号，每行 40 格，格长 48。仅供辨认。

[图片](pages.tsv) 按现场可读的逐行编号压缩，保留跨页重叠和断点，23 列、间距 60 px。切换窗口有 24 列的情况，复采须重新校准。视频逐帧裁取列表，通过整行对齐与相关系数 ≥0.70 找回位置，遮挡单独剔除。该分数用于定位，编号来源是现场标签。[动效](fx.tsv) 为原片帧、行中心、模式、逐条名称与索引尾码，前缀 10001，经现场 15 屏和字典核对。

从项目根目录运行，完整输出建议写入 evidence/logs。Python 3.12 环境需 numpy、opencv-python-headless、av。仅重建清单需要原始证据目录。普通查询直接读 data 即可。

```powershell
$env:PYTHONPATH=(Resolve-Path evidence/lib).Path
node E:/h/genshin-ts/scripts/py.mjs atlas/video.py "C:/Users/Administrator/Videos/千星资产部分穷举.mp4"
node E:/h/genshin-ts/scripts/py.mjs atlas/inventory.py
```

## 02 · 图片在真机上的边界

测试图 1073741896 经用户授权登记。模板 cell 1073742504、pulse 1073742505，原始面板 80×80、100×100，锚点 Min=Max=Pivot=(0.5,0.5)，缩放 1，未旋转。客户端脚本见 probe/lua/main.lua。历史故障为动效模板 f86 写成了 ASCII，完整的 400 格地形、87/88 根节点与 gil-guard 通过也不能排除。保持模板动效槽空白，运行时赋 ID。v1.0 的浮点颜色造成 OnStart 早退，改成 signed int32。v1.1 的 f23 在 2013.33×900 画布下连续 338 次换页，6 轮无拒绝或回读差异。仅修改外部脚本时保留模板 GUID，任何部署另按工程所有权规则执行。

[真机记录](../kit/atlas/data/native.json) 取 QQ20261226-003036.mp4 的两个连续完整轮次。1920×810 录屏四角标点实测原点 (960,404.4)，比例 (0.90133,0.9015) px/UI。八位小端页码，0–55，每四页为一组 128 个 ID 升序的 16×8 网格，每组依次是 80×80 深浅底、88×52 深浅底。每段第七帧取样，[运行清单](../kit/atlas/data/run.json) 保留两轮每页实际参数、散列与 PTS。像素贡献估算为 255 × (1 − medianRGB(浅图 − 深图) / 实测底色亮度差)，32 为含软边阈值，128 为核心。噪声、阴影与低透明度可能混合，softPixels 不作阴影语义判断。holes 为 ≥10 px² 内孔，centerClear 为中心透明。压缩或滤波会使留白略负、fill 略大于 1。

box 从控件左上起算 [左,上,右,下)，单位为 UI，pad 同序。offset 为可见中心相对控件中心的偏移，右、上为正。projectionError 为按两轴比例预测宽版四边的最大误差，repeatError 为两轮对应四边最大差。1692 项两档可见，跨尺寸和复测误差均 ≤2.5 UI 且无已知遮挡或采样边界接触。38 项被隔离，其中 26 项跨鼠标覆盖区。可用项跨尺寸误差中位 0.699，P95 约 1.22 UI。单个视频像素约 1.11 UI。只支持当前中心锚与两档间的估算，极端比例、旋转、遮罩、不同设备须复测。两档数值接近不足以判定切片、固定边距或等比行为。

[模拟器](../kit/atlas/data/images.json) 的 1097 张普通、440 张切片和 6 个几何代理按本机渲染策略测原图与三档输出，alpha ≥24。有 44 张按 80 方框外推至宽版或 160 方框误差超过 2 px。187 项无模拟器数据。模拟器切片标记只描述该渲染器。

```powershell
node atlas/simulator.mjs --prepare
node atlas/measure.mjs
node E:/h/genshin-ts/scripts/py.mjs atlas/device.py
node E:/h/genshin-ts/scripts/py.mjs atlas/native.py "C:/Users/Administrator/Downloads/QQ20261226-003036.mp4"
node E:/h/genshin-ts/scripts/py.mjs atlas/images.py
node atlas/probe/regression.mjs
lua53 atlas/probe/check.lua evidence/map/new.lua
```

模拟器根目录可设 QXQY_SIM_ROOT。新录屏用 device.py 加路径，输出带散列的候选，需检查遮挡与重测轮次。S 复位，空格暂停，A/D 切单页并暂停，W 切入自动动效。保留四角标记，指针停在采样区外。历史回归用例只读本机快照，临时 GIL 写在 evidence/map 子目录。

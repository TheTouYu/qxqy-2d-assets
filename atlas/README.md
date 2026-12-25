# 千星原生 UI 资产索引

直接打开 [本机可视化图集](../evidence/index.html)。点击卡片看定位、实测边界、限制和 Lua 引用。切到动效后可以选择真机片段或本地模拟器预览，拖动时间条看单帧与并集。深色图像用于辨认，数值以差分结果为准。播放依赖本机媒体，缺视频时仍可查逐帧边界。

可移植模块在 [kit/atlas](../kit/atlas/)，工作室关键词为 `千星图集`。保留该目录结构即可使用。原录屏、现场截图、缓存和生成的网页留在本机。复用时用自己的控件模板，禁止复制测量图的模板 GUID。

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

box 从控件左上起算 [左,上,右,下)，单位为 UI，pad 同序。offset 为可见中心相对控件中心的偏移，右、上为正。projectionError 为按两轴比例预测宽版四边的最大误差，repeatError 为两轮对应四边最大差。1698 项两档可见，跨尺寸和复测误差均 ≤2.5 UI 且无已知遮挡或采样边界接触。32 项被隔离，其中 20 项跨鼠标覆盖区。可用项跨尺寸误差中位 0.699，P95 约 1.22 UI。单个视频像素约 1.11 UI。只支持当前中心锚与两档间的估算，极端比例、旋转、遮罩、不同设备须复测。两档数值接近不足以判定切片、固定边距或等比行为。

[模拟器](../kit/atlas/data/images.json) 的 1097 张普通、440 张切片和 6 个几何代理按本机渲染策略测原图与三档输出，alpha ≥24。有 44 张按 80 方框外推至宽版或 160 方框误差超过 2 px。187 项无模拟器数据。模拟器切片标记只描述该渲染器。

```powershell
node atlas/simulator.mjs --prepare
node atlas/measure.mjs
node E:/h/genshin-ts/scripts/py.mjs atlas/device.py
node E:/h/genshin-ts/scripts/py.mjs atlas/native.py "C:/Users/Administrator/Downloads/QQ20261226-003036.mp4" "C:/Users/Administrator/Downloads/QQ20261226-003554.mp4"
node E:/h/genshin-ts/scripts/py.mjs atlas/images.py
node atlas/probe/regression.mjs
lua53 atlas/probe/check.lua evidence/map/new.lua
```

模拟器根目录可设 QXQY_SIM_ROOT。新录屏用 device.py 加路径，输出带散列的候选，需检查遮挡与重测轮次。S 复位，空格暂停，A/D 切单页并暂停，W 切入自动动效。保留四角标记，指针停在采样区外。历史回归用例只读本机快照，临时 GIL 写在 evidence/map 子目录。

## 03 · 动效

用户提供的 QQ20261226-003554.mp4 覆盖 20 页、80 个连续播放片段。f23 逐页可核 128–147。每页最多八个 100×100 的独立控件，中心锚、正向、静止，中心相距 390 UI。只测试本地静止中心，移动、挂接其他控件、旋转与速度变化尚未验证。W 重置会在相同页码下重播，不能把片段内每一次播放视为完整循环。

[真机与模拟器概要](../kit/atlas/data/fx.json) 按 ID 连接 [逐帧记录](../kit/atlas/data/frames.json)。native 第 k 组对应 takes[k]，每帧为 [相对毫秒,边界或 null,有效像素数]，绝对时间为 start 加相对毫秒。choice 优先取跨度最大的有像素片段，全部 22439 次控件采样参与 union。peak 是 [相对时间,该帧边界,面积,片段号]。模拟器的 peak 是下标，peakFrame 给出同结构的三元组。真机每轴 ±191 UI，RGB 任一通道比深底 16 增亮 ≥32 且连通域至少 8 px。暗化、低亮粒子或细拖尾可能漏掉。42.182–42.482 秒第一格移除鼠标移动污染帧，之后屏蔽左上格内指针区域，20 项标记 cursorMask。随机性只记录不同回合差异，不假设未来边界恒定。

159 项都有真机像素，143 项检测到越过控件，其中 55 项碰到采样窗边缘，有裁切或邻格干扰。97 个单次里 43 个最长片段达到标注时长且尾端没有可见像素，4 个仍有尾光，50 个不足标注时长。另 62 个循环按观察窗口记录。8 个最佳片段有超过 52 ms 的间隔。排除光标、碰边和间隔风险后，有 23 个单次可核尾端。真机并集仅是样本范围。例 10001001 实测 [−10.71,−15.01,115.77,115.88)，若以 100 方框中心放置，向左上右下至少另留 10.71、15.01、15.77、15.88 UI，再按软边与随机性放宽。

独立测量模拟器 ct-v1 视频，逐文件 SHA 校验，C + B × T 在黑白两底取最大通道差，24 阈值和 12 弱光阈值，159 项 22645 帧无 >1.6 倍周期的 PTS 间断。151 项弱光并集有变化。循环预览常为 10 秒，非原生循环周期。simulation 边界在模拟器素材自有宽高下，不能拿视频宽高替换控件尺寸。预留时对照两种证据，触边或缺尾的项禁作精确上限。

```powershell
node E:/h/genshin-ts/scripts/py.mjs atlas/measure_fx.py
node E:/h/genshin-ts/scripts/py.mjs atlas/motion.py "C:/Users/Administrator/Downloads/QQ20261226-003554.mp4"
node E:/h/genshin-ts/scripts/py.mjs atlas/fx.py
```

## 04 · 选材、拟合与接入

[表格](../evidence/atlas.csv) 可直接筛选，[图片复测清单](../evidence/review.csv) 列出尚未放行的 32 项。原有 38 个风险项中的 100181、100182、102015、102016、103091、103092 使用了 003554 开头两次无遮挡的画面，详见 recording 字段。第一次 2/3 号深浅对照横跨视频首段与切回，其余按页码和画布复核。其余 20 个鼠标区样本在图集中只显示现场缩略图。详情保留风险数值，换算入口关闭。

任何新工作室项目均可运行 `node game.mjs find "千星图集"`，以返回项的 source 为根目录使用下列入口。共享卡片 qxqy-atlas-20261226-v1 固定 12 个源文件散列，引用变化时需复核。E:/h/qxqy-atlas-check-20261226 的无地图验收通过 tests/atlas-consumer.mjs，已实调目录搜索、换算、逐帧与拟合，两个项目的 doctor 均成功。共享目录只登记本机源路径及摘要。

```powershell
node kit/atlas/index.mjs 雷能量满值
node kit/atlas/index.mjs get 10001001
node kit/atlas/index.mjs layout 100005 50 45
node kit/atlas/fit.mjs evidence/fit/composite.png evidence/fit/example 4
```

```js
import { search, layout, frames, simulation } from './kit/atlas/index.mjs'
const images = search('圆环', { kind:'image', eligible:true, minRatio:.8, maxRatio:1.2 })
const placement = layout(images[0].id, 80, 80, 0, 0)
const shots = search('', { kind:'fx', maxSeconds:1 })
const activeFrames = frames(shots[0].id).native
const reference = simulation(shots[0].id)
```

layout 输入目标可见宽高和可见中心。取最接近目标比例的一档，按目标与实测可见宽高之比分别缩放控件，把目标中心减去缩放后的偏移得到 anchoredPosition。extrapolated 提示超出两档范围，observedError 仅为校准样本最大误差。引用 100005 的可见目标 50×45 得控件约 49.39×47.73、中心 (−0.24,−0.78)，属于外推。

```lua
-- cell 和 pulse 是调用游戏自己的原生模板实例。
cell:SetAnchorMin(.5,.5)
cell:SetAnchorMax(.5,.5)
cell:SetPivot(.5,.5)
cell:SetSizeDelta(49.39,47.73)
cell:SetAnchoredPosition(-.24,-.78)
cell:SetImage(Enum.ImageSource.StaticReference,100005)
pulse.playSoundEffect=false
pulse.animationId=10001001
pulse:PlayAnimation()
```

### 图元拟合

[入口](../kit/atlas/fit.mjs) 可用 QXQY_SHAPEFIT 指向现有工具链。保留 legacyFit，另提供 fitAtlas。工具链负责图像、三种基础图元覆盖率和指标。扩充路径只接受从用户录屏标定且通过检测的 100004–6 和 100101–6，使用 40×40 的四位覆盖率，核心区白色检查允许着色。先比较不同形状首层，再逐层求最小残差着色。输出 PNG、JSON 和 Lua 表，行内依次为 ID、中心 X/Y、控件宽高、有符号 ARGB，按从底至顶顺序创建。默认不旋转，最长边 80 的网格搜索，面向小图标。原图背景先作不透明合成。旋转、连续几何、照片细节和极端比例继续按原引擎能力选择。

[实跑对照](../kit/atlas/data/bench.json) 以 80×80 相同目标、同一预算比较，计入一个底色控件。下表为 PSNR dB 与毫秒，越高越接近目标，耗时越短越快。原引擎为一次随机运行，另外两列共用候选搜索且取三次耗时中位。仅对这三张几何目标和本机性能有效。组合图仅贪心选第一层曾得到 16.88 dB，允许三个起始形状后恢复内圈，升至 20.83。

| 目标 | 控件总数 | 原 primitive + refine | 同搜索三图元 | 同搜索十二图元 |
|---|---:|---:|---:|---:|
| 环轮廓 | 2 | 13.67 / 102.2 | 14.39 / 21.7 | 23.61 / 23.6 |
| 星形图案 | 4 | 18.09 / 117.2 | 18.59 / 61.0 | 28.04 / 74.8 |
| 复合徽章 | 4 | 12.66 / 114.9 | 15.79 / 40.3 | 20.83 / 75.3 |

### 自动复测

```powershell
node tests/atlas.mjs
node tests/atlas-fit.mjs
node atlas/retest.mjs
node atlas/retest.mjs --recording "D:/your-test.mp4"
node atlas/retest.mjs --rebuild
```

前两项分别验证可移植数据与拟合器。第三项为采集机离线完整回归，含原故障样本、模板与 Lua、数值、CSV、图集重建和 jsdom 操作测试。新录像用 --recording 导入候选，不会直接覆盖共享索引。--rebuild 按上述三段录屏散列、现场 JPEG、模拟器缓存和两份 f23 解析结果重算。可依次传入三段 MP4 路径，原件身份不变。不接管窗口、不写地图。模拟器缓存首次缺失时使用 simulator.mjs --prepare。DOM 回归需本机 evidence/viewtest 下的 jsdom 26。它验证检索与播放控制逻辑，浏览器的 H.264 / VP9 硬件和本地文件策略仍需独立确认。图集依赖本机 gallery.jpg、source/motion.mp4、fit/sheet.png，模拟器预览按本机已校验视频路径读取，缺失媒体时请以逐帧数值为准。

原始文件均在本机。只共享 kit/atlas 和测试即可使用定量数据与拟合器。复测后若来源散列改变，检查差异并按 docs/STUDIO.md 用新版本重新登记。

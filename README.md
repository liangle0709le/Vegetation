# 数字农田 · 探索版

[进入农业课堂](https://liangle0709le.github.io/Vegetation/) · [四田模拟实验室](https://liangle0709le.github.io/Vegetation/#lab) · [自由沙盘](https://liangle0709le.github.io/Vegetation/classic.html)

四田可对照玉米气温、播种时间、出苗土温、每穴株数和油菜补光。40 种作物均可在四田观察图鉴生育阶段。模型推演与资料回放的适用范围见[农场探索课](农场探索课.md)。用 npm ci 安装，npm run build 构建，npm run classroom 制作离线课堂。发布使用仓库原有的 GitHub Pages 工作流。

## 四田实验与下载

[下载离线课堂、教学资料和部署包](https://github.com/liangle0709le/Vegetation/releases/tag/classroom-2026-12-17) · [查看观测记录](materials/classroom/四田观测记录.csv) · [补充研究](materials/classroom/四田补充研究.csv) · [新手教程](materials/classroom/新手教程.pdf)

进入「自主实验室 → 实测回放」，点「全部同 A」，再只改 B 田的一项条件。拖动时间轴，对照相同节点的四块田。试试[桃](https://liangle0709le.github.io/Vegetation/#lab-track-peach)、[李](https://liangle0709le.github.io/Vegetation/#lab-track-plum)、[朱槿](https://liangle0709le.github.io/Vegetation/#lab-track-hibiscus)、[柿子](https://liangle0709le.github.io/Vegetation/#lab-track-persimmon)和[笋瓜](https://liangle0709le.github.io/Vegetation/#lab-track-pumpkin)。

40 种作物共 588 条主观测记录，另有 163 条补充记录。图表估读标有“约”。模型只按各试验报告的指标变化。李和朱槿会在不同阶段更换指标，请先看单位。重复条件共用同一份数据。

[课堂资料目录](materials/classroom/)中的 HTML 文件下载后用浏览器打开。优先阅读《四田实验观测手册》和《同季五组四田实验》。七种作物资料和教师索引保留早期试验供对照。

在项目根目录安装依赖并构建离线课堂后，运行以下命令可重新生成观测表和五组图文实验页。浏览器测试默认使用 Playwright Chromium，也可设置环境变量 `BROWSER_CHANNEL=msedge`。

```sh
node scripts/field-index.mjs
npx playwright install chromium
node tests/season-live.mjs
node scripts/season-handout.mjs
```

## 早期版本说明

# 《二十四节气·数字农田》物候模拟与科普交互引擎

面向“数智新技艺”赛道的 Web 3D 农学物候模拟与科普交互实验台。融合程序化生成（Procedural Generation）低多边形田园沙盘、可插拔高标准农田板块与作物有效积温（GDD）物候模型，支持在线实时观察水稻、冬小麦、甘蓝型油菜、夏玉米在二十四节气与昼夜更迭下的生长演化与农艺响应。

- **在线体验地址（GitHub Pages）**：https://liangle0709le.github.io/Vegetation/
- **技术规范与协作契约**：详见 [SPEC.md](./SPEC.md)

## 核心特性

1. **模块化四区高标准农田**：`24m × 24m` 灌排分家标准农学试验小区，支持每个地块随时在 **水田（`paddy`）、旱地高畦（`dryland`）、银黑地膜滴灌（`mulch`）、半透明设施小拱棚（`greenhouse`）** 四种 `8.8m × 8.8m` 农田板块间零缝隙切换。
2. **四大代表作物全周期低模（Draco 离线压缩）**：涵盖水稻、冬小麦、油菜、玉米各 `stage_0 ~ stage_4` 及受灾倒伏 `withered` 态，通过 `InstancedMesh` 高性能批量渲染 `4 × 144 = 576` 株作物并注入 GPU **风吹稻浪/麦浪顶点着色器**。
3. **日月更迭与二十四节气动态环境**：支持 `00:00 ~ 24:00` 太阳与弯月对跖轨道运行、天色雾效渐变、入夜农舍灯火亮起，以及晴、阴、雨、雪、伏旱五种气象与粒子特效。
5. **完全离线可运行**：内置本地 `public/draco/` WASM 解码器与全套本地 `.glb` 资产，断网环境下依然可完整运行演示。

## 🔬 探究实验室（课堂教学模式）

点击右上角「🔬 探究实验室」进入**对照实验模式**——把沙盘变成可重复、可查证、可导出的探究式实验台：

- **七张探究任务卡**：积温法则 / 春化之谜 / 氮肥梯度 / 水土错配 / 寒露风防御 / 地膜大棚 / 干热风，覆盖物候学核心概念
- **探究闭环**：提出问题 → 作出假设 → 控制变量 → 运行对照实验 → 用证据得出结论，对齐《义务教育科学课程标准（2022年版）》探究实践素养
- **日尺度时间步进引擎**：有效积温驱动发育、FAO 水量平衡、冬小麦春化锁定、寒露风/干热风/渍害/赤霉病灾害事件，**固定随机种子保证全班结果可互相验证**
- **全部农学参数挂文献**：14 条核心期刊/行业标准/FAO 出处，UI 内 [n] 角标直达参考文献面板
- **课堂闭环**：实时五联图表、3D 田块联动扮演实验组、CSV 一键导出（Excel 可开）、探究结论区
- **备课手册**：见 [TEACHING.md](./TEACHING.md)（课时安排、常见误解、评价量规、实验报告模板）

## 本地开发与构建

```bash
# 安装依赖
npm install

# 启动本地开发服务器
npm run dev

# 构建静态生产包 (输出至 dist/)
npm run build
```

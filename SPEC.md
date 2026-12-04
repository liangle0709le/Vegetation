# 《二十四节气·数字农田》物候模拟与科普交互引擎 —— 技术与资产规范 (SPEC.md)

## 1. 项目概述与技术栈
- **项目定位**：面向“数智新技艺”赛道的 Web 3D 农学物候模拟与科普交互应用（结合南京农业大学农学、植保、农田水利学科知识）。
- **核心闭环**：选择节气 / 调节全局气象与单块农田水肥参数 → 积温与物候算法演算（支持四区异种作物同台对比或同种作物控制变量对照试验） → 3D 高标准试验农田实时渲染生长、水旱切换与气象变化 → 展示农谚与农学原理解析。
- **前端与渲染栈**：React + TypeScript + Vite + Three.js (`@react-three/fiber`, `@react-three/drei`) + Tailwind CSS。
- **四大示范作物**（长江中下游/南农代表熟制）：
  - `rice`：水稻（夏季水田主粮，喜温喜湿，需浅水层）
  - `wheat`：冬小麦（越冬旱地主粮，耐寒春化，忌渍水）
  - `rapeseed`：油菜（江南春景十字花科作物，春分盛花，高畦排水）
  - `maize`：玉米（夏季高秆 C4 高光效旱粮，株高可达 `1.8m+`，涉及“北高南矮”遮阴采光规律）

---

## 2. 高标准四分区试验农田空间规划（农学与水利规范）

### 2.1 总体尺寸与“田”字四区坐标契约（Three.js 坐标系）
农田总尺寸由单块升级为 **`24m × 24m` 标准农学小区对比试验站**（中心位于世界原点 `(0, 0, 0)`，种植土壤基准面严格对齐 **`Y = 0`**）：

- **方位约定**（右手系，`+Y` 向上）：`+X` 为东，`-X` 为西，`-Z` 为北（向阳背侧），`+Z` 为南（正面主入口）。
- **水利“灌排分家”格局**：
  - **北侧总灌渠 + 西侧支灌渠**：高水位进水明渠，配 4 座独立分田木制水闸，严禁肥水与病菌串灌。
  - **东侧支排沟 + 南侧总排水沟**：低水位沥水沟，配 4 个独立排水涵口，防止旱作烂根渍害。
- **中央“十”字巡检道与观测台**：宽 `1.6m` 的十字田埂步道；正中心 `(0, 0.22, 0)` 为 `2.8m × 2.8m` 石砌气象观测台，用于安放 `weather_station.glb`；4 块田靠近中心台的四个内角各安放一块 `wooden_sign.glb` 小区科普标牌。
- **4 个独立标准种植小区（Plot 0 ~ Plot 3）**：单块净田面 `8.8m × 8.8m`，留 `0.4m` 边距后，程序 `InstancedMesh` 矩阵有效种植域均为 **`8.0m × 8.0m`**：

| 小区编号 (`plotId`) | 方位名称 | 地块中心 `(X, Y, Z)` | 有效种植域 `X` 范围 | 有效种植域 `Z` 范围 | 科普牌推荐坐标 `(X, Y, Z)` | 农学推荐定位 |
| --- | --- | --- | --- | --- | --- | --- |
| `plot_0` | 西北 1 号田 (NW) | `(-5.2, 0, -5.2)` | `[-9.2, -1.2]` | `[-9.2, -1.2]` | `(-1.15, 0.18, -1.15)` | 北排：适合玉米/小麦（防遮挡南排） |
| `plot_1` | 东北 2 号田 (NE) | `( 5.2, 0, -5.2)` | `[ 1.2,  9.2]` | `[-9.2, -1.2]` | `( 1.15, 0.18, -1.15)` | 北排：适合玉米/油菜 |
| `plot_2` | 西南 3 号田 (SW) | `(-5.2, 0,  5.2)` | `[-9.2, -1.2]` | `[ 1.2,  9.2]` | `(-1.15, 0.18,  1.15)` | 南排向阳：适合水稻示范/矮秆作物 |
| `plot_3` | 东南 4 号田 (SE) | `( 5.2, 0,  5.2)` | `[ 1.2,  9.2]` | `[ 1.2,  9.2]` | `( 1.15, 0.18,  1.15)` | 南排向阳：适合水稻对照/小麦/油菜 |

### 2.2 模块化可替换农田板块机制（外框插槽 + 4 种独立农田板块）
农田采用**“公共外框基座 + 4 个 `8.8m × 8.8m` 标准可插拔农田板块”**架构，支持用户在网页端随时将任意小区切换为不同农业耕作/设施形态（未来也可零改动继续新增板块 `.glb`）：

1. **公共外框基座（`public/models/terrain/farmland_base.glb`）**：
   - 保留全部外围灌排渠系、水闸、排水口、南侧入园砂石路与跨沟小木桥、中央 `1.6m` 十字巡检道、中心石砌气象台 `(0, 0.22, 0)` 及 4 个内角标牌石墩。
   - 内部留出 **4 个 `8.8m × 8.8m` 标准凹槽插位**（底托深度 `Y = -0.30m`），对应四个小区中心坐标：`(-5.2, 0, -5.2)`、`(5.2, 0, -5.2)`、`(-5.2, 0, 5.2)`、`(5.2, 0, 5.2)`。
2. **四种可自由替换的 `8.8m × 8.8m` 独立农田板块（`public/models/terrain/plots/`）**：
   每个板块自身原点均为 `(0, 0, 0)`，种植基准面严格对齐 `Y = 0`，直接放置在任一槽位中心坐标即可严丝合缝嵌入：
   - `plot_paddy.glb`（`paddy` **水田板块**）：青黑水稻泥底座 + 可独立控制显隐/水位的半透明浅水层子网格 `Paddy_Water`（`Y = +0.045m`），适配水稻及水生作物。
   - `plot_dryland.glb`（`dryland` **旱地高畦板块**）：黄棕壤底土 + 12 道南北向标准排水高畦垄沟（对齐 `12 × 12` 种植矩阵列距），适配冬小麦、油菜、玉米、大豆等露地旱作。
   - `plot_mulch.glb`（`mulch` **地膜滴灌菜畦板块**）：腐殖黑土 + 6 道“一畦双行”银黑双色塑料地膜宽畦 + 北端黑色 PE 主水管与滴灌带/蓝色稳流阀（农学知识点：增温保墒抑草、水肥一体化节水滴灌）。
   - `plot_greenhouse.glb`（`greenhouse` **半透明小拱棚设施板块**）：室内 12 垄苗床 + 镀锌钢管拱架（棚顶净高 `2.15m`，兼容 `1.82m` 成熟玉米不穿模）+ 两侧卷膜通风口 + 可独立调节透明度的透光棚膜子网格 `Greenhouse_Film`（农学知识点：反季节保温积温补偿、棚内高湿通风控病）。

---

## 3. 3D 资产制作规范（建模端核心约束）

### 3.1 导出格式与坐标系
- **文件格式**：统一导出为 `.glb`（glTF 2.0 二进制格式），导出时开启 **Draco 网格压缩**。
- **坐标系**：遵循 Three.js 标准（右手坐标系，**Y 轴向上**；Blender 中建模时 Z 轴向上，`+Y` 对应北侧 `-Z`，`-Y` 对应南侧 `+Z`）。
- **比例尺**：`1 Blender 单位 = 1 米`。
- **变换归零**：导出前必须在 Blender 中执行 `Ctrl + A` 应用全部变换（Apply All Transforms），确保缩放为 `(1, 1, 1)`，旋转为 `(0, 0, 0)`。
- **轴心点（Origin/Pivot）规范**：
  - **作物与道具模型**：轴心点必须严格位于**植株/道具根部底面中心 `(0, 0, 0)`**。
  - **农田地块**：轴心点位于世界原点 `(0, 0, 0)`，4 块种植泥面的顶部高度严格对齐 **`Y = 0`** 平面。

### 3.2 性能与面数预算
- **美术风格**：风格化写实（Stylized-Realistic）：轮廓与配色保持清新可读，但地形起伏、作物形态、建筑细节向写实航拍观感靠拢；全部几何由程序化脚本生成（见 §3.4），顶点色着色。目标普通笔记本 40~60 FPS。
- **单株作物面数**：控制在 **300 ~ 800 三角面（Triangles）** 以内（每块田实例化 `12 × 12 = 144` 株，4 块田共约 `576` 株，仅需 4~8 个 `InstancedMesh` Draw Call）。
- **基础农田地形（`24m × 24m` 含全部水系与子网格）**：控制在 **10,000 三角面** 以内。
- **贴图规范**：优先使用纯色 PBR 材质或顶点色（Vertex Colors）；如需贴图，单张不超过 `1024x1024`，格式 `.webp` 或压缩 `.png`。

### 3.3 目录结构与文件命名规范
所有 3D 模型统一放置于 `public/models/` 目录下，**严格区分大小写，禁止使用中文或空格**：

```text
public/models/
├── terrain/
│   ├── sky_dome.glb                 # 半径340m大气渐变天空穹顶与低多边形流云（含 Sky_Dome 顶点色天幕与 Sky_Clouds 流云层，放置于 (0,0,0)）
│   ├── village_backdrop.glb         # 约 200m×200m 江南村落全景底座：噪声丘陵地形、86 块弧形/矩形梯田、22 栋带窗棂农舍、环形村道、北侧水库池塘、约 3200 株实例化远山森林（按 8 扇区分组便于视锥剔除）、晨雾层 Village_Mist、三户精修农舍/水车渡槽/古井（放置于 (0,0,0)）
│   ├── farmland_base.glb            # 24m×24m 农田公共外框基座（含外围水渠/排水沟/木桥/十字步道与 4 个 8.8m×8.8m 插槽）
│   └── plots/                       # 4 种可自由替换的 8.8m×8.8m 独立农田板块（原点均为 (0,0,0)）
│       ├── plot_paddy.glb           # 水田板块（含 Paddy_Soil 与 Paddy_Water）
│       ├── plot_dryland.glb         # 旱地高畦板块（12 道南北向排水垄沟）
│       ├── plot_mulch.glb           # 地膜滴灌菜畦板块（6 道银黑地膜宽畦 + PE 滴灌管网）
│       └── plot_greenhouse.glb      # 半透明小拱棚设施板块（含镀锌拱架 Greenhouse_Base 与透光膜 Greenhouse_Film）
├── crops/
│   ├── rice/                        # 水稻（rice_stage_0..4.glb, rice_withered.glb）
│   │   ├── rice_stage_0.glb         # 阶段0：育秧/刚播种（约 0.09m）
│   │   ├── rice_stage_1.glb         # 阶段1：出苗/返青期（约 0.31m）
│   │   ├── rice_stage_2.glb         # 阶段2：分蘖期（约 0.55m）
│   │   ├── rice_stage_3.glb         # 阶段3：抽穗扬花期（约 0.71m，抽出青穗）
│   │   ├── rice_stage_4.glb         # 阶段4：成熟期（约 0.78m，金黄低垂稻穗）
│   │   └── rice_withered.glb        # 异常状态：受灾/枯萎/倒伏状态
│   ├── wheat/                       # 冬小麦（wheat_stage_0..4.glb, wheat_withered.glb）
│   ├── rapeseed/                    # 油菜（rapeseed_stage_0..4.glb, rapeseed_withered.glb）
│   └── maize/                       # 玉米（maize_stage_0..4.glb, maize_withered.glb，成熟株高约 1.82m）
└── props/
    ├── sun.glb                      # 风格化光芒太阳模型（用于挂载在天球轨道实现日升日落）
    ├── moon.glb                     # 风格化立体弯月伴星模型（与太阳对跖挂载于天球轨道实现日月更迭）
    ├── weather_station.glb          # 中心台小型自动气象站（安放于 (0, 0.22, 0)）
    ├── wooden_sign.glb              # 小区木质科普标牌（实例化或克隆 4 份安放于四块田内角）
    └── stone_well.glb               # 八角青石辘轳古井独立摆件（已预置一份于 village_backdrop 西南村口）
```

---

### 3.4 程序化重建管线（blender_src/scripts/）
全部核心资产由 Blender headless 脚本程序化生成、可重复构建（Blender 5.2.x）：

```text
blender_src/
├── digital_farmland.blend           # 源工程（仅作脚本执行环境）
└── scripts/
    ├── df_lib.py                    # 共享几何库：MeshBuilder、ribbon、噪声地形、实例化导出
    ├── build_village_backdrop.py    # 村落全景（地形/梯田/农舍/森林/晨雾/水库）
    ├── build_farmland.py            # farmland_base + 4 种农田板块（契约坐标严格保留）
    ├── build_crops.py               # 4 作物 × 5 阶段 + 受灾态共 24 个模型
    ├── build_props.py               # 气象站、科普木牌等道具
    └── build_sky_props.py           # 天幕、太阳、月亮
```

- 构建示例：`blender.exe -b blender_src/digital_farmland.blend --python blender_src/scripts/build_farmland.py`
- 森林树木通过 glTF `EXT_mesh_gpu_instancing` 导出为 GPU 实例，Web 端 three.js 自动识别为 InstancedMesh。
- 导出均为 Draco 压缩 + 顶点色；节点命名契约（`Paddy_Water`、`Greenhouse_Film`、`Village_*` 等）保持不变，渲染层按节点名/材质名匹配，不受 mesh 内部数据名影响。

---

## 4. 前后端/渲染层数据契约（接口规范）

模拟引擎（同学B）负责计算并输出全局气象 + 4 个小区的独立演算状态；3D 渲染层（同学A）监听该状态并驱动农田板块切换、作物模型切换、着色器与环境变化。

```typescript
// src/types/simulation.ts

export type CropType = 'rice' | 'wheat' | 'rapeseed' | 'maize';

export type PlotTerrainType = 'paddy' | 'dryland' | 'mulch' | 'greenhouse';

export type WeatherType = 'sunny' | 'cloudy' | 'rainy' | 'snowy' | 'drought';

export type GrowthStage = 0 | 1 | 2 | 3 | 4; // 对应 stage_0 ~ stage_4

export type PlotId = 0 | 1 | 2 | 3; // 0:西北(NW), 1:东北(NE), 2:西南(SW), 3:东南(SE)

export type CameraPreset = 'overview' | 'plot_0' | 'plot_1' | 'plot_2' | 'plot_3';

export interface PlotState {
  plotId: PlotId;
  plotName: string;              // 如 "西北1号田"

  // 小区独立板块与管理参数（用户可随时更换农田板块与作物，做农艺对照试验）
  terrainType: PlotTerrainType;  // 当前装备的农田板块：水田 | 旱垄 | 地膜滴灌 | 设施拱棚
  cropType: CropType;            // 当前种植作物
  irrigated: boolean;            // 独立进水水闸/滴灌开关
  soilMoisture: number;          // 土壤含水率/田间持水量 (0 ~ 100%)
  fertilizer: number;            // 施肥水平 (0 ~ 100%)

  // 小区作物演算输出（驱动该地块的 InstancedMesh 与板块状态）
  growthStage: GrowthStage;      // 当前生长阶段 0 ~ 4
  stageProgress: number;         // 阶段内进度 (0.0 ~ 1.0)，用于平滑插值植株高度缩放
  accumulatedTemp: number;       // 累计有效积温 (°C·d；greenhouse/mulch 板块具有增温保墒补偿加成)
  shadingPenalty: boolean;       // 是否受南侧高秆作物或大棚遮挡采光折损提示
  terrainMismatchWarning: boolean; // 立地不匹配警示（如把水稻种在无水旱垄，或把小麦种在蓄水水田触发渍害）
  healthScore: number;           // 健康度 (0 ~ 100)，低于 30 时按比例混入 withered 模型或材质泛黄
  pestRisk: number;              // 病虫害风险 (0 ~ 100%)
  estimatedYield: number;        // 预估折合亩产 (kg/亩)
}

export interface SimulationState {
  // 1. 全局时间、昼夜与二十四节气
  solarTermIndex: number;        // 0 ~ 23（对应立春到大寒）
  solarTermName: string;         // 如 "芒种"、"秋分"
  dayOfYear: number;             // 1 ~ 365
  timeOfDay: number;             // 0.0 ~ 24.0（小时，驱动 sun.glb / moon.glb 日月更迭天球旋转与昼夜光影）

  // 2. 全局气象环境参数（全场共享，用户可调节）
  temperature: number;           // 当前气温 (°C)，范围 -10 ~ 45
  rainfall: number;              // 降水量 (mm/日)，范围 0 ~ 100
  sunlight: number;              // 日照强度 (0 ~ 100%)
  weather: WeatherType;          // 当前气象状态，驱动天空盒、雾效与雨雪粒子

  // 3. 四个标准农田小区状态（固定长度 4）
  plots: [PlotState, PlotState, PlotState, PlotState];
}
```

---

## 5. 3D 渲染与交互响应规则

1. **四槽位模块化农田板块切换与作物实例化渲染**：
   - 场景常驻加载 `farmland_base.glb` 公共外框；四个槽位分别根据 `plot.terrainType` 动态挂载并定位对应的 `plot_{terrainType}.glb`（坐标依次为 `(-5.2, 0, -5.2)`、`(5.2, 0, -5.2)`、`(-5.2, 0, 5.2)`、`(5.2, 0, 5.2)`）。
   - 每个小区在各自的 `8.0m × 8.0m` 种植域内使用 `InstancedMesh` 生成 `12 × 12 = 144` 株作物（叠加微量随机偏移与随机绕 Y 轴旋转）。
   - 当 `terrainType === 'paddy'` 时，可根据 `plot.soilMoisture` 微调 `Paddy_Water` 子网格高度或显隐（表现晒田/干旱）；当 `terrainType === 'greenhouse'` 时，近景特写机位可适当降低 `Greenhouse_Film` 不透明度以便清晰观察棚内植株。
   - 当 `healthScore < 30` 时，按受损比例将部分实例切换为 `{crop}_withered.glb` 或通过 `setColorAt` 叠加枯黄滤镜。
2. **动态环境效果**：
   - **风吹稻浪/麦浪**：在作物材质的顶点着色器（`onBeforeCompile`）中，根据局部 `Y` 轴高度（根部 `Y=0` 锁死不动、顶部随正弦波摆动）施加微风动画，高秆玉米与低矮秧苗按各自株高自适应摆幅。
   - **节气光照与天气**：根据 `solarTermIndex`（太阳高度角随冬夏变化，体现北半球偏南日照投影）与 `weather` 动态调整平行光色温、阴影及雾效；`rainy`/`snowy` 时激活全场雨雪粒子系统。
3. **五机位平滑运镜与 3D 锚点交互**：
   - 提供 **1 个全场鸟瞰视角（`overview`）** + **4 个小区近景特写视角（`plot_0` ~ `plot_3`）** 平滑切换。
   - 点击中心台 `weather_station.glb` 聚焦全局气象面板；点击任意小区的 `wooden_sign.glb` 平滑拉近至该小区并弹出对应作物的农谚与农学原理解析。

---

## 6. Antigravity 协作指令规范
- 任何涉及 3D 模型加载的代码，必须严格引用本文件第 3.3 节定义的路径与第 2.2 节定义的子网格名称，**禁止自行编造模型文件名**。
- 模拟算法模块（`src/engine/`）与 3D 渲染模块（`src/scene/`）必须解耦，仅通过 `src/types/simulation.ts` 中定义的 `SimulationState` 进行通信。
- **离线可运行硬性约束**：Draco 解码器必须放置于本地 `public/draco/` 目录（禁止运行时请求外部 `gstatic.com` CDN），所有模型、贴图与字体均须支持断网离线加载，满足线下答辩路演需求。

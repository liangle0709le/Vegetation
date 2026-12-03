# 《二十四节气·数字农田》物候模拟与科普交互引擎 —— 技术与资产规范 (SPEC.md)

## 1. 项目概述与技术栈
- **项目定位**：面向“数智新技艺”赛道的 Web 3D 农学物候模拟与科普交互应用。
- **核心闭环**：选择节气 / 调节环境参数 → 积温与物候算法演算 → 3D 农田实时渲染作物生长与气象变化 → 展示农谚与农学原理解析。
- **前端与渲染栈**：React + TypeScript + Vite + Three.js (`@react-three/fiber`, `@react-three/drei`) + Tailwind CSS。
- **默认示范作物**：水稻（`rice`），架构需支持后续扩展小麦（`wheat`）等作物。

---

## 2. 3D 资产制作规范（建模端核心约束）

### 2.1 导出格式与坐标系
- **文件格式**：统一导出为 `.glb`（glTF 2.0 二进制格式），导出时开启 **Draco 网格压缩**。
- **坐标系**：遵循 Three.js 标准（右手坐标系，**Y 轴向上**，Z 轴向前）。
- **比例尺**：`1 Blender 单位 = 1 米`。
- **变换归零**：导出前必须在 Blender 中执行 `Ctrl + A` 应用全部变换（Apply All Transforms），确保缩放为 `(1, 1, 1)`，旋转为 `(0, 0, 0)`。
- **轴心点（Origin/Pivot）规范**：
  - **作物模型**：轴心点必须严格位于**植株根部底面中心 `(0, 0, 0)`**，确保在程序中批量种植（`InstancedMesh`）时能精准贴合地面，不悬空、不穿模。
  - **农田地块**：轴心点位于地块几何中心，农田种植面的顶部高度严格对齐 **`Y = 0`** 平面。

### 2.2 性能与面数预算
- **美术风格**：清新风格化 / Low-Poly（低多边形），保证普通笔记本与移动端 60 FPS 流畅运行。
- **单株作物面数**：建议控制在 **300 ~ 800 三角面（Triangles）** 以内（用于 `InstancedMesh` 大规模实例化渲染，单块农田预计渲染 200 ~ 500 株）。
- **基础农田地形**：控制在 **10,000 三角面** 以内。
- **贴图规范**：
  - 优先使用 **顶点色（Vertex Colors）** 或纯色 PBR 材质，减少纹理加载开销。
  - 如需贴图，单张分辨率不超过 `1024x1024`（作物尽量用 `512x512` 合并图集），格式为 `.webp` 或压缩 `.png`。

### 2.3 目录结构与文件命名规范
所有 3D 模型统一放置于 `public/models/` 目录下，**严格区分大小写，禁止使用中文或空格**：

```text
public/models/
├── terrain/
│   └── farmland_base.glb        # 基础农田地块（含田埂、水渠、土壤基座，种植面 Y=0）
├── crops/
│   └── rice/
│       ├── rice_stage_0.glb     # 阶段0：育秧/刚播种（可选，或仅显示湿润土壤）
│       ├── rice_stage_1.glb     # 阶段1：出苗/返青期（嫩绿幼苗）
│       ├── rice_stage_2.glb     # 阶段2：分蘖期（枝叶茂盛、翠绿）
│       ├── rice_stage_3.glb     # 阶段3：抽穗扬花期（抽出青穗）
│       ├── rice_stage_4.glb     # 阶段4：成熟期（金黄低垂稻穗）
│       └── rice_withered.glb    # 异常状态：受灾/枯萎/倒伏状态
└── props/                       # 可选装饰物（后期丰富画面用）
    ├── weather_station.glb      # 农田小型气象站
    └── wooden_sign.glb          # 农田木质科普牌
```

---

## 3. 前后端/渲染层数据契约（接口规范）

模拟引擎（同学B）只负责计算并输出以下标准状态对象；3D 渲染层（同学A）监听该状态并驱动模型切换、着色器与环境变化。

```typescript
// src/types/simulation.ts

export type CropType = 'rice' | 'wheat';

export type WeatherType = 'sunny' | 'cloudy' | 'rainy' | 'snowy' | 'drought';

export type GrowthStage = 0 | 1 | 2 | 3 | 4; // 对应 stage_0 ~ stage_4

export interface SimulationState {
  // 1. 时间与节气
  solarTermIndex: number;        // 0 ~ 23（对应立春到大寒）
  solarTermName: string;         // 如 "芒种"、"秋分"
  dayOfYear: number;             // 1 ~ 365

  // 2. 环境输入参数（用户可调节）
  temperature: number;           // 当前气温 (°C)，范围 -10 ~ 45
  rainfall: number;              // 降水量 (mm/日)，范围 0 ~ 100
  sunlight: number;              // 日照强度 (0 ~ 100%)
  fertilizer: number;            // 施肥水平 (0 ~ 100%)
  weather: WeatherType;          // 当前气象状态，驱动天空盒与雨雪粒子

  // 3. 作物演算输出（驱动 3D 渲染）
  cropType: CropType;
  growthStage: GrowthStage;      // 当前生长阶段，驱动加载对应的 .glb 模型
  stageProgress: number;         // 当前阶段内部进度 (0.0 ~ 1.0)，可用于平滑微调植株缩放 scale
  accumulatedTemp: number;       // 累计有效积温 (°C·d)
  healthScore: number;           // 健康度 (0 ~ 100)，低于 30 时切换至 withered 模型或材质泛黄
  pestRisk: number;              // 病虫害风险 (0 ~ 100%)
  estimatedYield: number;        // 预估亩产 (kg/亩)
}
```

---

## 4. 3D 渲染与交互响应规则

1. **作物渲染机制**：
   - 必须使用 Three.js 的 `InstancedMesh` 在农田指定区域（如 `X: [-4, 4]`, `Z: [-4, 4]` 的网格矩阵，叠加微量随机偏移与随机 Y 轴旋转）批量生成植株。
   - 当 `healthScore < 30` 时，按比例将部分实例替换为 `rice_withered.glb` 或通过实例颜色（`setColorAt`）叠加枯黄滤镜。
2. **动态环境效果**：
   - **风吹麦浪/稻浪**：在作物材质的顶点着色器（`onBeforeCompile`）中，根据 `Y` 轴高度（根部固定、顶部摆动）施加正弦波微风动画。
   - **节气光照与天气**：根据 `solarTermIndex` 与 `weather` 动态调整平行光（DirectionalLight）色温、强度及雾效（Fog）；`rainy`/`snowy` 时激活粒子系统。
3. **相机视角**：
   - 默认提供 2 个预设视角平滑切换：**全景俯瞰**（观察整块农田与天气）、**近景特写**（观察稻穗细节与病虫害状态）。

---

## 5. Antigravity 协作指令规范
- 任何涉及 3D 模型加载的代码，必须严格引用本文件第 2.3 节定义的路径，**禁止自行编造模型文件名**。
- 模拟算法模块（`src/engine/`）与 3D 渲染模块（`src/scene/`）必须解耦，仅通过 `src/types/simulation.ts` 中定义的 `SimulationState` 进行通信。
- 编写组件时需保证**离线可运行**（不依赖外部 CDN 加载模型或贴图），以满足线下路演断网演示需求。

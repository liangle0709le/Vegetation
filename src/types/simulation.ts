// Strictly aligned with SPEC.md Section 4 Contract

export type CropType =
  | 'rice'
  | 'wheat'
  | 'rapeseed'
  | 'maize'
  | 'cotton'
  | 'soybean'
  | 'eggplant'
  | 'tomato'
  | 'strawberry'
  | 'cucumber';

export type PlotTerrainType =
  | 'paddy'
  | 'dryland'
  | 'mulch'
  | 'greenhouse'
  | 'solar_greenhouse'
  | 'glass_greenhouse'
  | 'multispan_film_greenhouse'
  | 'pc_sheet_greenhouse'
  | 'sawtooth_greenhouse'
  | 'photovoltaic_greenhouse'
  | 'geodesic_dome_greenhouse';

export type WeatherType = 'sunny' | 'cloudy' | 'rainy' | 'snowy' | 'drought';

export type GrowthStage = 0 | 1 | 2 | 3 | 4; // stage_0 ~ stage_4

export type PlotId = 0 | 1 | 2 | 3; // 0:西北(NW), 1:东北(NE), 2:西南(SW), 3:东南(SE)

export type CameraPreset = 'overview' | 'fields' | 'plot_0' | 'plot_1' | 'plot_2' | 'plot_3' | 'orchard';

export interface YieldComponents {
  paniclesPerMu: number;       // 单位面积有效穗数（万穗/亩；油菜为万角果/亩等效）
  grainsPerPanicle: number;    // 穗粒数（粒/穗；油菜为粒/角）
  thousandGrainWeight: number; // 千粒重（g）
}

export interface PlotState {
  plotId: PlotId;
  plotName: string;

  // 小区独立板块与管理参数
  terrainType: PlotTerrainType;
  cropType: CropType;
  irrigated: boolean;
  soilMoisture: number; // 0 ~ 100%
  fertilizer: number;   // 0 ~ 100%

  // 小区作物演算输出（驱动 InstancedMesh 与板块状态）
  atlasPhase?: number; // Manual atlas selection for this plot only.
  growthStage: GrowthStage;
  stageProgress: number;     // 0.0 ~ 1.0
  accumulatedTemp: number;   // °C·d (GDD)
  pvt: number;               // 0 ~ 100% 生理发育进度 (CropGrow PVT)
  lai: number;               // 叶面积指数 (LAI, m²/m²)
  shadingPenalty: boolean;
  terrainMismatchWarning: boolean;
  healthScore: number;       // 0 ~ 100
  pestRisk: number;          // 0 ~ 100%
  estimatedYield: number;    // kg/亩
  yieldComponents: YieldComponents;
}

export interface SimulationState {
  // 1. 全局时间、昼夜与二十四节气
  solarTermIndex: number;    // 0 ~ 23
  solarTermName: string;
  dayOfYear: number;         // 1 ~ 365
  timeOfDay: number;         // 0.0 ~ 24.0

  // 2. 全局气象环境参数
  temperature: number;       // -10 ~ 45 °C
  rainfall: number;          // 0 ~ 100 mm/日
  sunlight: number;          // 0 ~ 100%
  weather: WeatherType;

  // 3. 四个标准农田小区状态
  plots: [PlotState, PlotState, PlotState, PlotState];
}

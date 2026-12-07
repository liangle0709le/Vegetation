declare module 'n8ao' {
  import type { Pass } from 'postprocessing';
  import type { Scene, Camera } from 'three';
  export class N8AOPostPass extends Pass {
    constructor(scene: Scene, camera: Camera, width?: number, height?: number);
    configuration: {
      aoRadius: number;
      intensity: number;
      distanceFalloff: number;
      halfRes: boolean;
      [key: string]: unknown;
    };
    setSize(width: number, height: number): void;
  }
  export class N8AOPass {
    constructor(scene: Scene, camera: Camera, width?: number, height?: number);
    configuration: Record<string, unknown>;
  }
}

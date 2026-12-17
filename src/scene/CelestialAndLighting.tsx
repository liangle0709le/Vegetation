import React, { useMemo, useRef } from 'react';
import * as THREE from 'three';
import { useFrame, useThree } from '@react-three/fiber';
import { useGLTF } from '@react-three/drei';
import { assetUrl } from './dracoConfig';
import { atmosphere, mistUniforms, solarDirection } from './atmosphere';
import { WeatherType } from '../types/simulation';

interface Props {
  timeOfDay: number;       // 0 ~ 24
  solarTermIndex: number;  // 0 ~ 23
  weather: WeatherType;
  sunlight:number;
  disaster?: import('../engine/disasters').DisasterType | null;
}

// 灾害大气改写表：zenith/horizon 色调 + 雾密度 + 隐藏日盘
const DISASTER_ATMO: Record<string, { zenith: string; horizon: string; fog: number; dimSun: number }> = {
  sandstorm:  { zenith: '#b0702e', horizon: '#e0aa58', fog: 0.0155, dimSun: 0.5 },
  haze:       { zenith: '#8f948e', horizon: '#b8b4a4', fog: 0.0150, dimSun: 0.35 },
  typhoon:    { zenith: '#39434e', horizon: '#6a7680', fog: 0.0160, dimSun: 1.0 },
  stormSurge: { zenith: '#46525c', horizon: '#7d8a94', fog: 0.0120, dimSun: 1.0 },
  locust:     { zenith: '#8a8458', horizon: '#c8bd8a', fog: 0.0055, dimSun: 0.1 },
  earthquake: { zenith: '#00000000', horizon: '#00000000', fog: 0, dimSun: 0 },
};

// Sun & moon ride a 285 m celestial sphere inside the 340 m sky dome, beyond the far ranges.
const ORBIT_RADIUS = 285;

const ZENITH_DAY = new THREE.Color('#3d7fcc');
const HORIZON_DAY = new THREE.Color('#cadbe4');
const ZENITH_DUSK = new THREE.Color('#6a82b6');
const HORIZON_DUSK = new THREE.Color('#f3be8b');
const ZENITH_NIGHT = new THREE.Color('#040a1c');
const HORIZON_NIGHT = new THREE.Color('#111d3d');
const ZENITH_OVERCAST = new THREE.Color('#7c8894');
const HORIZON_OVERCAST = new THREE.Color('#adb6be');
const HAZE_DROUGHT = new THREE.Color('#d8c9a4');

const SUN_HIGH = new THREE.Color('#fff2dc');
const SUN_LOW = new THREE.Color('#ff9d5c');
const MOON_COOL = new THREE.Color('#8fb3ff');
const HEMI_SKY_DAY = new THREE.Color('#cfe3f4');
const HEMI_SKY_DUSK = new THREE.Color('#c9cfe2');
const HEMI_SKY_NIGHT = new THREE.Color('#26365f');
const HEMI_GROUND_DAY = new THREE.Color('#58693a');
const HEMI_GROUND_NIGHT = new THREE.Color('#121822');
const CLOUD_DAY = new THREE.Color('#ffffff');
const CLOUD_DUSK = new THREE.Color('#ffbf93');
const CLOUD_NIGHT = new THREE.Color('#3a4566');
const CLOUD_OVERCAST = new THREE.Color('#c6ccd3');
const WHITE = new THREE.Color('#ffffff');

function createSkyMaterial() {
  return new THREE.ShaderMaterial({
    uniforms: {
      uZenith: { value: ZENITH_DAY.clone() },
      uHorizon: { value: HORIZON_DAY.clone() },
      uSunDir: { value: atmosphere.sunDir },
      uSunColor: { value: SUN_HIGH.clone() },
      uGlow: { value: 1 },
    },
    vertexShader: /* glsl */ `
      varying vec3 vWorld;
      void main() {
        vec4 wp = modelMatrix * vec4(position, 1.0);
        vWorld = wp.xyz;
        gl_Position = projectionMatrix * viewMatrix * wp;
      }
    `,
    // Horizon colour equals the scene fog colour, so the far ranges melt into the sky.
    fragmentShader: /* glsl */ `
      uniform vec3 uZenith;
      uniform vec3 uHorizon;
      uniform vec3 uSunDir;
      uniform vec3 uSunColor;
      uniform float uGlow;
      varying vec3 vWorld;
      void main() {
        vec3 dir = normalize(vWorld - cameraPosition);
        float h = clamp(dir.y, 0.0, 1.0);
        vec3 col = mix(uHorizon, uZenith, pow(smoothstep(0.0, 1.0, h), 0.55));
        float sd = max(dot(dir, normalize(uSunDir)), 0.0);
        col += uSunColor * uGlow * (0.24 * pow(sd, 5.0) + 0.6 * pow(sd, 42.0)) * (1.0 - 0.55 * h);
        gl_FragColor = vec4(col, 1.0);
        #include <colorspace_fragment>
      }
    `,
    side: THREE.DoubleSide,
    depthWrite: false,
    fog: false,
    toneMapped: false,
  });
}

export const CelestialAndLighting: React.FC<Props> = ({ timeOfDay, solarTermIndex, weather, disaster, sunlight }) => {
  const { scene: threeScene, camera } = useThree();
  const [skyGltf, sunGltf, moonGltf] = useGLTF([
    assetUrl('models/terrain/sky_dome.glb'),
    assetUrl('models/props/sun.glb'),
    assetUrl('models/props/moon.glb'),
  ]);

  const sunGroupRef = useRef<THREE.Group>(null);
  const moonGroupRef = useRef<THREE.Group>(null);
  const cloudsRef = useRef<THREE.Object3D | null>(null);
  const dirLightRef = useRef<THREE.DirectionalLight>(null);
  const hemiLightRef = useRef<THREE.HemisphereLight>(null);
  const nightLightsRef = useRef<THREE.Group>(null);

  const { skyClone, skyMaterial, cloudMats } = useMemo(() => {
    const clone = skyGltf.scene.clone(true);
    const skyMat = createSkyMaterial();
    const cMats: THREE.MeshStandardMaterial[] = [];
    clone.traverse((child) => {
      if ((child as THREE.Mesh).isMesh) {
        const mesh = child as THREE.Mesh;
        mesh.castShadow = false;
        mesh.receiveShadow = false;
        if (mesh.name.includes('Cloud')) {
          const mat = (mesh.material as THREE.MeshStandardMaterial).clone();
          mat.fog = false;
          mat.roughness = 1;
          mat.metalness = 0;
          mesh.material = mat;
          cMats.push(mat);
          cloudsRef.current = mesh;
        } else {
          mesh.material = skyMat;
          mesh.renderOrder = -10;
          mesh.frustumCulled = false;
        }
      }
    });
    return { skyClone: clone, skyMaterial: skyMat, cloudMats: cMats };
  }, [skyGltf.scene]);

  const prepCelestial = (root: THREE.Object3D) => {
    const c = root.clone(true);
    c.traverse((o) => {
      o.castShadow = false;
      o.receiveShadow = false;
      const mesh = o as THREE.Mesh;
      if (mesh.isMesh) {
        const mat = (mesh.material as THREE.MeshStandardMaterial).clone();
        mat.fog = false;
        mesh.material = mat;
      }
    });
    return c;
  };
  const sunClone = useMemo(() => prepCelestial(sunGltf.scene), [sunGltf.scene]);
  const moonClone = useMemo(() => prepCelestial(moonGltf.scene), [moonGltf.scene]);

  const sunDir = useMemo(() => new THREE.Vector3(), []);
  const moonDir = useMemo(() => new THREE.Vector3(), []);
  const work = useMemo(
    () => ({
      zenith: new THREE.Color(),
      horizon: new THREE.Color(),
      light: new THREE.Color(),
      cloud: new THREE.Color(),
      moonTilt: new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(0, 0, 1), -0.35),
    }),
    []
  );

  useFrame((state, delta) => {
    // Drift clouds gently
    if (cloudsRef.current) {
      cloudsRef.current.rotation.y += delta * 0.006;
    }
    mistUniforms.uTime.value = state.clock.elapsedTime;

    solarDirection(timeOfDay, solarTermIndex, sunDir);
    moonDir.copy(sunDir).negate();
    moonDir.y = Math.max(moonDir.y, -0.2);
    moonDir.normalize();
    const sunY = sunDir.y;

    // Compute smooth day / twilight / night weights
    const isOvercast = weather === 'cloudy' || weather === 'rainy' || weather === 'snowy';
    const dayFactor = THREE.MathUtils.smoothstep(sunY, -0.1, 0.22);
    const duskFactor = isOvercast ? 0 : Math.max(0, 1 - Math.abs(sunY - 0.08) / 0.3);
    const nightFactor = 1 - THREE.MathUtils.smoothstep(sunY, -0.16, 0.04);

    atmosphere.sunDir.copy(sunY > -0.05 ? sunDir : moonDir);
    atmosphere.dayFactor = dayFactor;
    atmosphere.duskFactor = duskFactor;
    atmosphere.nightFactor = nightFactor;
    atmosphere.overcast = isOvercast;

    // Sky tint interpolation (horizon == fog colour)
    work.zenith.copy(ZENITH_NIGHT).lerp(ZENITH_DAY, dayFactor).lerp(ZENITH_DUSK, duskFactor * 0.55);
    work.horizon.copy(HORIZON_NIGHT).lerp(HORIZON_DAY, dayFactor).lerp(HORIZON_DUSK, duskFactor * 0.8);
    if (isOvercast) {
      const k = 0.35 + 0.5 * dayFactor;
      work.zenith.lerp(ZENITH_OVERCAST, k * dayFactor + 0.15);
      work.horizon.lerp(HORIZON_OVERCAST, k * dayFactor + 0.15);
    } else if (weather === 'drought') {
      work.horizon.lerp(HAZE_DROUGHT, 0.35 * dayFactor);
    }
    // ---- 灾害大气改写：沙尘暴橙黄/雾霾灰黄/台风 storm dark/蝗灾昏黄
    const datmo = disaster ? DISASTER_ATMO[disaster] : null;
    if (datmo && datmo.fog > 0) {
      const dk = Math.min(1, 0.55 + 0.45 * dayFactor);
      work.zenith.lerp(new THREE.Color(datmo.zenith), dk * 0.95);
      work.horizon.lerp(new THREE.Color(datmo.horizon), dk);
      atmosphere.overcast = true;
    }
    atmosphere.zenith.copy(work.zenith);
    atmosphere.horizon.copy(work.horizon);

    const u = skyMaterial.uniforms;
    (u.uZenith.value as THREE.Color).copy(work.zenith);
    (u.uHorizon.value as THREE.Color).copy(work.horizon);
    (u.uSunColor.value as THREE.Color).copy(SUN_HIGH).lerp(SUN_LOW, Math.min(1, duskFactor * 1.2));
    u.uGlow.value = sunY > -0.05 ? (isOvercast ? 0.15 : 0.55 + duskFactor * 0.9) : nightFactor * 0.08;

    // Exponential atmospheric fog matching horizon
    let density =
      weather === 'rainy' ? 0.0095 : weather === 'snowy' ? 0.0085 : weather === 'cloudy' ? 0.006 : weather === 'drought' ? 0.0052 : 0.0034;
    if (datmo && datmo.fog > 0) density = Math.max(density, datmo.fog);
    if (!(threeScene.fog instanceof THREE.FogExp2)) {
      threeScene.fog = new THREE.FogExp2(work.horizon.getHex(), density);
    }
    const fog = threeScene.fog as THREE.FogExp2;
    fog.color.copy(work.horizon);
    fog.density = THREE.MathUtils.lerp(fog.density, density, 0.08);

    // ---- valley mist: thick at dawn, thin at noon, bluish at night
    const dawn = Math.exp(-((timeOfDay - 6.6) ** 2) / 4.5);
    let mist = 0.28 + 0.72 * dawn + 0.28 * nightFactor;
    if (weather === 'rainy' || weather === 'cloudy') mist = 1.0;
    if (weather === 'drought') mist = 0.22;
    mistUniforms.uStrength.value = THREE.MathUtils.lerp(mistUniforms.uStrength.value, mist, 0.05);
    mistUniforms.uColor.value.copy(work.horizon).lerp(WHITE, 0.42 * dayFactor + 0.08);

    // ---- sun & moon discs (billboarded towards the camera)
    if (sunGroupRef.current) {
      sunGroupRef.current.position.copy(sunDir).multiplyScalar(ORBIT_RADIUS);
      sunGroupRef.current.quaternion.copy(camera.quaternion);
      sunGroupRef.current.visible = weather !== 'rainy' && weather !== 'snowy' && sunY > -0.06 && !(datmo && datmo.dimSun >= 1);
    }
    if (moonGroupRef.current) {
      moonGroupRef.current.position.copy(moonDir).multiplyScalar(ORBIT_RADIUS);
      moonGroupRef.current.quaternion.copy(camera.quaternion).multiply(work.moonTilt);
      moonGroupRef.current.visible = moonDir.y > -0.04 && nightFactor > 0.02;
    }

    // ---- clouds pick up the sky tint
    work.cloud.copy(CLOUD_NIGHT).lerp(CLOUD_DAY, dayFactor).lerp(CLOUD_DUSK, duskFactor * 0.7);
    if (isOvercast) work.cloud.lerp(CLOUD_OVERCAST, 0.6);
    cloudMats.forEach((m) => {
      m.color.copy(work.cloud);
      m.emissive.copy(work.cloud);
      m.emissiveIntensity = THREE.MathUtils.lerp(0.12, isOvercast ? 0.5 : 0.62, dayFactor);
    });

    // Main directional light (tracks Sun by day, Moon by night!)
    const light = dirLightRef.current;
    if (light) {
      let weatherMult = isOvercast ? 0.38 : weather === 'drought' ? 1.15 : 1.0;
      if (datmo && datmo.dimSun > 0) weatherMult *= (1 - datmo.dimSun * 0.75);
      if (sunY > -0.02) {
        light.position.copy(sunDir).multiplyScalar(90);
        work.light.copy(SUN_LOW).lerp(SUN_HIGH, THREE.MathUtils.smoothstep(sunY, 0.04, 0.45));
        light.color.copy(work.light);
        light.intensity = 3.1 * (sunlight / 85) * THREE.MathUtils.smoothstep(sunY, -0.02, 0.1) * weatherMult;
      } else {
        light.position.copy(moonDir).multiplyScalar(90);
        light.color.copy(MOON_COOL);
        light.intensity = (isOvercast ? 0.14 : 0.5) * THREE.MathUtils.smoothstep(moonDir.y, 0.0, 0.3);
      }
    }

    const hemi = hemiLightRef.current;
    if (hemi) {
      hemi.color.copy(HEMI_SKY_NIGHT).lerp(HEMI_SKY_DAY, dayFactor).lerp(HEMI_SKY_DUSK, duskFactor * 0.6);
      hemi.groundColor.copy(HEMI_GROUND_NIGHT).lerp(HEMI_GROUND_DAY, dayFactor);
      hemi.intensity = THREE.MathUtils.lerp(0.32, isOvercast ? 1.15 : 0.92, dayFactor);
    }

    // Warm village lanterns & farmhouse porch lights at night!
    if (nightLightsRef.current) {
      nightLightsRef.current.visible = nightFactor > 0.05;
      nightLightsRef.current.children.forEach((ch) => {
        if ((ch as THREE.PointLight).isPointLight) {
          const pl = ch as THREE.PointLight;
          pl.intensity = (pl.userData.baseIntensity || 8) * nightFactor;
        }
      });
    }
  });

  return (
    <group>
      <primitive object={skyClone} position={[0, 0, 0]} />

      <group ref={sunGroupRef} scale={1.5}>
        <primitive object={sunClone} />
      </group>

      <group ref={moonGroupRef} scale={2.3}>
        <primitive object={moonClone} />
      </group>

      <hemisphereLight ref={hemiLightRef} args={['#cfe3f4', '#58693a', 0.92]} />

      <directionalLight
        ref={dirLightRef}
        position={[40, 70, 40]}
        intensity={3}
        castShadow
        shadow-mapSize-width={2048}
        shadow-mapSize-height={2048}
        shadow-camera-near={1}
        shadow-camera-far={220}
        shadow-camera-left={-42}
        shadow-camera-right={42}
        shadow-camera-top={42}
        shadow-camera-bottom={-42}
        shadow-bias={-0.0004}
        shadow-normalBias={0.03}
      />

      {/* Warm Night Village Point Lights (matching Blender Look-Dev Benchmark!) */}
      <group ref={nightLightsRef}>
        <pointLight position={[-1.8, 2.5, 14.8]} color="#ffad47" distance={14} decay={1.6} userData={{ baseIntensity: 10 }} />
        <pointLight position={[1.8, 2.5, 14.8]} color="#ffad47" distance={14} decay={1.6} userData={{ baseIntensity: 10 }} />
        <pointLight position={[-15.6, 2.5, 12.4]} color="#ffad47" distance={15} decay={1.6} userData={{ baseIntensity: 12 }} />
        <pointLight position={[23.5, 3.0, -9.5]} color="#ffb85c" distance={18} decay={1.5} userData={{ baseIntensity: 18 }} />
        <pointLight position={[1.8, 2.8, -19.5]} color="#ffad47" distance={16} decay={1.6} userData={{ baseIntensity: 14 }} />
        <pointLight position={[-16.8, 2.6, -2.5]} color="#ffb85c" distance={16} decay={1.6} userData={{ baseIntensity: 15 }} />
      </group>
    </group>
  );
};

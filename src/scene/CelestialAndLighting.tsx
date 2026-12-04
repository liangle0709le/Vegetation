import React, { useMemo, useRef } from 'react';
import * as THREE from 'three';
import { useFrame, useThree } from '@react-three/fiber';
import { useGLTF } from '@react-three/drei';
import { assetUrl } from './dracoConfig';
import { WeatherType } from '../types/simulation';

interface Props {
  timeOfDay: number;       // 0 ~ 24
  solarTermIndex: number;  // 0 ~ 23
  weather: WeatherType;
}

const DAY_TINT = new THREE.Color('#ffffff');
const DUSK_TINT = new THREE.Color('#ffaa78');
const NIGHT_TINT = new THREE.Color('#132048');
const OVERCAST_TINT = new THREE.Color('#90a2b5');

const FOG_DAY = new THREE.Color('#b9dcf2');
const FOG_DUSK = new THREE.Color('#e69d78');
const FOG_NIGHT = new THREE.Color('#0d1736');
const FOG_RAIN = new THREE.Color('#8699ab');

const SUN_WARM = new THREE.Color('#fff0d4');
const SUN_DUSK = new THREE.Color('#ff8c52');
const MOON_COOL = new THREE.Color('#7aaeff');

export const CelestialAndLighting: React.FC<Props> = ({ timeOfDay, solarTermIndex, weather }) => {
  const { scene: threeScene } = useThree();
  const skyGltf = useGLTF(assetUrl('models/terrain/sky_dome.glb'));
  const sunGltf = useGLTF(assetUrl('models/props/sun.glb'));
  const moonGltf = useGLTF(assetUrl('models/props/moon.glb'));

  const sunGroupRef = useRef<THREE.Group>(null);
  const moonGroupRef = useRef<THREE.Group>(null);
  const cloudsRef = useRef<THREE.Object3D | null>(null);
  const dirLightRef = useRef<THREE.DirectionalLight>(null);
  const hemiLightRef = useRef<THREE.HemisphereLight>(null);
  const nightLightsRef = useRef<THREE.Group>(null);

  const { skyClone, skyMats, cloudMats } = useMemo(() => {
    const clone = skyGltf.scene.clone(true);
    const sMats: THREE.MeshStandardMaterial[] = [];
    const cMats: THREE.MeshStandardMaterial[] = [];
    clone.traverse((child) => {
      if ((child as THREE.Mesh).isMesh) {
        const mesh = child as THREE.Mesh;
        mesh.castShadow = false;
        mesh.receiveShadow = false;
        const mat = (mesh.material as THREE.MeshStandardMaterial).clone();
        mesh.material = mat;
        if (mesh.name.includes('Cloud')) {
          cMats.push(mat);
          cloudsRef.current = mesh;
        } else {
          mat.side = THREE.DoubleSide;
          sMats.push(mat);
        }
      }
    });
    return { skyClone: clone, skyMats: sMats, cloudMats: cMats };
  }, [skyGltf.scene]);

  const sunClone = useMemo(() => {
    const c = sunGltf.scene.clone(true);
    c.traverse((o) => {
      o.castShadow = false;
      o.receiveShadow = false;
    });
    return c;
  }, [sunGltf.scene]);

  const moonClone = useMemo(() => {
    const c = moonGltf.scene.clone(true);
    c.traverse((o) => {
      o.castShadow = false;
      o.receiveShadow = false;
    });
    return c;
  }, [moonGltf.scene]);

  const workColor = useMemo(() => new THREE.Color(), []);
  const fogColor = useMemo(() => new THREE.Color(), []);
  const lightColor = useMemo(() => new THREE.Color(), []);

  useFrame((_, delta) => {
    // Drift clouds gently
    if (cloudsRef.current) {
      cloudsRef.current.rotation.y += delta * 0.012;
    }

    // Seasonal solar elevation offset: Summer Solstice (index 9) higher, Winter Solstice (index 21) lower!
    const seasonPhase = ((solarTermIndex - 3) / 24) * Math.PI * 2;
    const seasonalElevBonus = Math.sin(seasonPhase) * 6.5;

    // Day angle: 6:00 sunrise (0 rad), 12:00 noon (pi/2), 18:00 sunset (pi), 24:00 midnight (3pi/2)
    const dayAngle = ((timeOfDay - 6.0) / 24.0) * Math.PI * 2;
    const sinElev = Math.sin(dayAngle);
    const cosAzim = Math.cos(dayAngle);

    // Place Sun & antipodal Moon along scenic northern-sky arc visible in overview & rotatable 360°
    const sunX = -cosAzim * 54;
    const sunY = sinElev * 32 + seasonalElevBonus * 0.45;
    const sunZ = -42 + Math.sin(dayAngle * 0.5) * 6;

    const moonX = cosAzim * 54;
    const moonY = -sinElev * 32;
    const moonZ = -42;

    if (sunGroupRef.current) {
      sunGroupRef.current.position.set(sunX, sunY, sunZ);
      sunGroupRef.current.visible = weather !== 'rainy' && weather !== 'snowy' && sunY > -8;
      sunGroupRef.current.rotation.z += delta * 0.12;
    }
    if (moonGroupRef.current) {
      moonGroupRef.current.position.set(moonX, moonY, moonZ);
      moonGroupRef.current.visible = moonY > -8;
    }

    // Compute smooth day / twilight / night weights
    const dayFactor = THREE.MathUtils.smoothstep(sinElev, -0.12, 0.25);
    const duskFactor = Math.max(0, 1.0 - Math.abs(sinElev - 0.04) / 0.24);
    const nightFactor = 1.0 - THREE.MathUtils.smoothstep(sinElev, -0.18, 0.08);
    const isOvercast = weather === 'cloudy' || weather === 'rainy' || weather === 'snowy';

    // Sky tint interpolation
    workColor.copy(NIGHT_TINT).lerp(DAY_TINT, dayFactor);
    if (duskFactor > 0.01 && !isOvercast) {
      workColor.lerp(DUSK_TINT, duskFactor * 0.65);
    }
    if (isOvercast) {
      workColor.lerp(OVERCAST_TINT, dayFactor * 0.65);
    }

    skyMats.forEach((m) => {
      m.color.copy(workColor);
      m.emissive.copy(workColor);
      m.emissiveIntensity = THREE.MathUtils.lerp(0.55, 0.92, dayFactor);
    });

    cloudMats.forEach((m) => {
      m.color.copy(workColor);
      m.emissive.copy(workColor);
      m.emissiveIntensity = THREE.MathUtils.lerp(0.22, isOvercast ? 0.65 : 0.95, dayFactor);
    });

    // Exponential atmospheric fog matching horizon
    fogColor.copy(FOG_NIGHT).lerp(isOvercast ? FOG_RAIN : FOG_DAY, dayFactor);
    if (duskFactor > 0.01 && !isOvercast) {
      fogColor.lerp(FOG_DUSK, duskFactor * 0.6);
    }
    if (!threeScene.fog) {
      threeScene.fog = new THREE.FogExp2(fogColor.getHex(), 0.0045);
    } else if (threeScene.fog instanceof THREE.FogExp2) {
      threeScene.fog.color.copy(fogColor);
      threeScene.fog.density = weather === 'rainy' || weather === 'snowy' ? 0.0085 : 0.0038;
    }

    // Main directional light (tracks Sun by day, Moon by night!)
    if (dirLightRef.current) {
      if (sinElev >= -0.05) {
        dirLightRef.current.position.set(sunX * 0.7, Math.max(8, sunY + 12), -sunZ * 0.65);
        lightColor.copy(SUN_WARM);
        if (duskFactor > 0.01) lightColor.lerp(SUN_DUSK, duskFactor * 0.75);
        dirLightRef.current.color.copy(lightColor);
        const weatherMult = isOvercast ? 0.48 : weather === 'drought' ? 1.25 : 1.0;
        dirLightRef.current.intensity = THREE.MathUtils.lerp(0.35, 2.85, dayFactor) * weatherMult;
      } else {
        dirLightRef.current.position.set(moonX * 0.6, Math.max(10, moonY + 10), 26);
        dirLightRef.current.color.copy(MOON_COOL);
        dirLightRef.current.intensity = isOvercast ? 0.25 : 0.62;
      }
    }

    if (hemiLightRef.current) {
      hemiLightRef.current.intensity = THREE.MathUtils.lerp(0.28, isOvercast ? 0.85 : 1.05, dayFactor);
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

      <group ref={sunGroupRef} scale={1.15}>
        <primitive object={sunClone} />
      </group>

      <group ref={moonGroupRef} scale={1.15} rotation={[0.1, -0.25, -0.2]}>
        <primitive object={moonClone} />
      </group>

      <hemisphereLight ref={hemiLightRef} args={['#9bd3ff', '#3d5e2a', 0.95]} />

      <directionalLight
        ref={dirLightRef}
        position={[-18, 32, 26]}
        intensity={2.6}
        castShadow
        shadow-mapSize-width={2048}
        shadow-mapSize-height={2048}
        shadow-camera-near={1}
        shadow-camera-far={130}
        shadow-camera-left={-36}
        shadow-camera-right={36}
        shadow-camera-top={36}
        shadow-camera-bottom={-36}
        shadow-bias={-0.0004}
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

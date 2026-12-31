// Shared 3D set: renderer, lights, environment, sizing and cleanup. Engines only add what they stage.
import * as THREE from 'three';
import { RoomEnvironment } from 'three/examples/jsm/environments/RoomEnvironment.js';
import { pixelRatioFor } from './scroll';

export type Mat = Partial<THREE.MeshPhysicalMaterialParameters> & { color?: string; emissive?: string };

export interface StudioConfig {
  exposure: number;
  envIntensity: number;
  hemi: number;
  key: number;
  rim: string;
}

export const clamp = (v: number, a = 0, b = 1) => Math.min(b, Math.max(a, v));
export const ss = (a: number, b: number, v: number) => {
  const t = clamp((v - a) / (b - a));
  return t * t * (3 - 2 * t);
};
export const lerp = (a: number, b: number, t: number) => a + (b - a) * t;
export const follow = (rate: number, dt: number) => 1 - Math.exp(-rate * dt);

export function mulberry(seed: number) {
  let a = seed;
  return () => {
    a |= 0; a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/** `surroundings` is what metal and glass reflect. */
export function createStudio(canvas: HTMLCanvasElement, cfg: StudioConfig, surroundings: THREE.Scene = new RoomEnvironment()) {
  const small = Math.min(innerWidth, innerHeight) < 760;
  const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, powerPreference: 'high-performance' });
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = cfg.exposure;

  const bg = new THREE.Color(getComputedStyle(document.documentElement).getPropertyValue('--bg').trim() || '#0A0C10');
  const scene = new THREE.Scene();
  scene.background = bg;
  scene.fog = new THREE.Fog(bg, 22, 60);
  const pm = new THREE.PMREMGenerator(renderer);
  scene.environment = pm.fromScene(surroundings, 0.04).texture;
  scene.environmentIntensity = cfg.envIntensity;

  const cam = new THREE.PerspectiveCamera(32, 1, 0.1, 120);
  scene.add(new THREE.HemisphereLight(0xffffff, 0x222222, cfg.hemi));
  const key = new THREE.DirectionalLight(0xffffff, cfg.key);
  key.position.set(5, 9, 7);
  scene.add(key);
  const rim = new THREE.PointLight(cfg.rim, 40, 20);
  rim.position.set(-5, 2, -4);
  scene.add(rim);

  const disposables: { dispose: () => void }[] = [];
  const keep = <D extends { dispose: () => void }>(d: D) => { disposables.push(d); return d; };
  const mat = (m: Mat) => keep(new THREE.MeshPhysicalMaterial({ roughness: 0.4, metalness: 0, ...m } as THREE.MeshPhysicalMaterialParameters));

  // Only a real mouse steers the camera: touch moves are scroll gestures.
  const mouse = { x: 0, y: 0, tx: 0, ty: 0 };
  const onMove = (e: PointerEvent) => {
    if (e.pointerType !== 'mouse') return;
    mouse.tx = e.clientX / innerWidth - 0.5;
    mouse.ty = e.clientY / innerHeight - 0.5;
  };

  /** Sizes from the canvas box (100lvh), not innerHeight: mobile toolbars change innerHeight on scroll. */
  let onSize: () => void = () => {};
  const watchSize = (apply: (width: number, height: number) => void) => {
    let w = 0, h = 0;
    onSize = () => {
      const cw = canvas.clientWidth || innerWidth, ch = canvas.clientHeight || innerHeight;
      if (cw === w && Math.abs(ch - h) < 2) return;
      w = cw; h = ch;
      renderer.setPixelRatio(pixelRatioFor(w, h, small));
      renderer.setSize(w, h, false);
      cam.aspect = w / h;
      cam.updateProjectionMatrix();
      apply(w, h);
    };
    addEventListener('resize', onSize);
    onSize();
  };
  addEventListener('pointermove', onMove, { passive: true });

  const dispose = () => {
    removeEventListener('pointermove', onMove);
    removeEventListener('resize', onSize);
    disposables.forEach((d) => d.dispose());
    pm.dispose();
    renderer.dispose();
  };

  return { small, renderer, scene, cam, rim, mouse, mat, keep, watchSize, dispose };
}

export type Studio = ReturnType<typeof createStudio>;

// Cromo engine: a liquid chrome drop that becomes a phone, ripples and splits in two,
// driven by scroll. Port of docs/design/cinematico/chrome.js with light/dark themes.
import * as THREE from 'three';
import { RoomEnvironment } from 'three/examples/jsm/environments/RoomEnvironment.js';
import { impulses, scrollState } from './scroll';

export interface ThemeConfig {
  bg: string;
  drop: { color: string; roughness: number; iridescence: number };
  twin: string;
  shadow: number;
  envIntensity: number;
  rimLights?: { color: string; position: number[]; intensity: number }[];
}

export interface EngineConfig {
  light: ThemeConfig;
  dark: ThemeConfig;
}

const clamp = (v: number, a = 0, b = 1) => Math.min(b, Math.max(a, v));
const ss = (a: number, b: number, v: number) => {
  const t = clamp((v - a) / (b - a));
  return t * t * (3 - 2 * t);
};
const bump = (s: number, c: number, w = 0.7) => ss(c - w, c, s) * (1 - ss(c, c + w, s));
const lerp = (a: number, b: number, t: number) => a + (b - a) * t;
const GOLD = new THREE.Color('#E7B54A');

export function startEngine(canvas: HTMLCanvasElement, cfg: EngineConfig): () => void {
  const small = Math.min(innerWidth, innerHeight) < 760;
  const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, powerPreference: 'high-performance' });
  renderer.setPixelRatio(Math.min(devicePixelRatio, small ? 1.5 : 2));
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = THREE.PCFSoftShadowMap;

  const scene = new THREE.Scene();
  scene.background = new THREE.Color(cfg.light.bg);
  const pm = new THREE.PMREMGenerator(renderer);
  const envScene = new RoomEnvironment();
  scene.environment = pm.fromScene(envScene, 0.02).texture;

  const cam = new THREE.PerspectiveCamera(30, 1, 0.1, 100);
  const key = new THREE.DirectionalLight(0xffffff, 2);
  key.position.set(3, 10, 4);
  key.castShadow = true;
  key.shadow.mapSize.set(small ? 1024 : 2048, small ? 1024 : 2048);
  Object.assign(key.shadow.camera, { left: -8, right: 8, top: 8, bottom: -8 });
  key.shadow.radius = 10;
  scene.add(key, new THREE.HemisphereLight(0xffffff, 0xd8cfc2, 0.6));

  const floor = new THREE.Mesh(new THREE.PlaneGeometry(60, 60), new THREE.ShadowMaterial({ opacity: cfg.light.shadow }));
  floor.rotation.x = -Math.PI / 2;
  floor.position.y = -3.9;
  floor.receiveShadow = true;
  scene.add(floor);

  // The drop is shaped on the GPU: the sphere stays static and the vertex shader bends it into
  // liquid or phone. The old per-frame CPU loop (thousands of vertices + normals) was what made
  // scrolling stutter on phones.
  const N = small ? 176 : 224;
  const geo = new THREE.SphereGeometry(1, N, N);
  const uni = {
    uTime: { value: 0 }, uLiquid: { value: 0.2 }, uM: { value: 0 }, uWave: { value: 0 },
  };
  const chrome = liquify(new THREE.MeshPhysicalMaterial({ color: cfg.light.drop.color, metalness: 1, roughness: cfg.light.drop.roughness, iridescence: cfg.light.drop.iridescence, iridescenceIOR: 1.6, clearcoat: 1 }), uni);
  const depth = liquify(new THREE.MeshDepthMaterial({ depthPacking: THREE.RGBADepthPacking }), uni);
  const blob = new THREE.Mesh(geo, chrome);
  blob.castShadow = true;
  blob.customDepthMaterial = depth;
  blob.frustumCulled = false;
  const twinMat = liquify(new THREE.MeshPhysicalMaterial({ color: cfg.light.twin, metalness: 0.9, roughness: 0.25, clearcoat: 1, transparent: true, opacity: 0 }), uni);
  const twin = new THREE.Mesh(geo, twinMat);
  twin.castShadow = true;
  twin.customDepthMaterial = depth;
  twin.frustumCulled = false;
  // Satellite droplets are plain spheres with the same look.
  const dropMat = new THREE.MeshPhysicalMaterial({ color: cfg.light.drop.color, metalness: 1, roughness: cfg.light.drop.roughness, iridescence: cfg.light.drop.iridescence, iridescenceIOR: 1.6, clearcoat: 1 });
  const world = new THREE.Group();
  world.add(blob, twin);
  scene.add(world);

  const rims = (cfg.dark.rimLights ?? []).map((r) => {
    const l = new THREE.PointLight(r.color, 0, 30);
    l.position.fromArray(r.position);
    l.userData.max = r.intensity;
    scene.add(l);
    return l;
  });

  const drops = Array.from({ length: 9 }, (_, i) => {
    const m = new THREE.Mesh(new THREE.SphereGeometry(0.12 + (i % 3) * 0.07, small ? 24 : 40, small ? 16 : 28), dropMat);
    m.castShadow = true;
    world.add(m);
    return { m, a: (i / 9) * Math.PI * 2, r: 2.6 + (i % 4) * 0.45, y: (((i * 37) % 10) / 10) * 4 - 2, sp: 0.15 + (i % 5) * 0.04 };
  });

  // Theme: interpolate scene and materials between light (0) and dark (1)
  const cA = new THREE.Color(), cB = new THREE.Color();
  const L = cfg.light, D = cfg.dark;
  let themeK = document.documentElement.dataset.theme === 'dark' ? 1 : 0;
  let goldK = 0;
  const applyTheme = (k: number, g: number) => {
    (scene.background as THREE.Color).copy(cA.set(L.bg).lerp(cB.set(D.bg), k));
    chrome.color.copy(cA.set(L.drop.color).lerp(cB.set(D.drop.color), k)).lerp(GOLD, g);
    chrome.roughness = lerp(L.drop.roughness, D.drop.roughness, k);
    chrome.iridescence = lerp(L.drop.iridescence, D.drop.iridescence, k) * (1 - g);
    dropMat.color.copy(chrome.color);
    dropMat.roughness = chrome.roughness;
    dropMat.iridescence = chrome.iridescence;
    twinMat.color.copy(cA.set(L.twin).lerp(cB.set(D.twin), k));
    (floor.material as THREE.ShadowMaterial).opacity = lerp(L.shadow, D.shadow, k);
    scene.environmentIntensity = lerp(L.envIntensity, D.envIntensity, k);
    rims.forEach((l) => (l.intensity = (l.userData.max as number) * k));
  };
  applyTheme(themeK, goldK);

  // Only a real mouse steers the camera: touch moves are scroll gestures and would jerk the view.
  const mouse = { x: 0, y: 0, tx: 0, ty: 0 };
  const onMove = (e: PointerEvent) => {
    if (e.pointerType !== 'mouse') return;
    mouse.tx = e.clientX / innerWidth - 0.5;
    mouse.ty = e.clientY / innerHeight - 0.5;
  };
  // Size from the canvas box (100lvh), not innerHeight: mobile toolbars change innerHeight on
  // every tap and scroll, which used to reallocate the buffer and squash the drop each time.
  let w = 0, h = 0, needsDraw = false;
  const resize = () => {
    const cw = canvas.clientWidth || innerWidth, ch = canvas.clientHeight || innerHeight;
    if (cw === w && Math.abs(ch - h) < 2) return;
    w = cw; h = ch;
    renderer.setSize(w, h, false);
    cam.aspect = w / h;
    cam.updateProjectionMatrix();
    needsDraw = true;
  };
  addEventListener('pointermove', onMove, { passive: true });
  addEventListener('resize', resize);
  resize();

  const clock = new THREE.Clock();
  let s = scrollState.s, raf = 0, splash = 0;
  // Frame-rate independent smoothing: the same feel at 30, 60 or 120 Hz.
  const follow = (rate: number, dt: number) => 1 - Math.exp(-rate * dt);

  function frame() {
    raf = requestAnimationFrame(frame);
    const dt = Math.min(clock.getDelta(), 0.1);
    const reduced = scrollState.reduced;
    // Keep following the scroll even while hidden, so the drop never jumps when it reappears.
    s = reduced ? scrollState.s : lerp(s, scrollState.s, follow(3.2, dt));
    mouse.x = lerp(mouse.x, mouse.tx, follow(2.5, dt));
    mouse.y = lerp(mouse.y, mouse.ty, follow(2.5, dt));
    // A tap sets the target; the wobble swells in and fades out instead of snapping.
    splash = lerp(splash, impulses.splash, follow(9, dt));
    impulses.splash *= Math.exp(-2.2 * dt);
    impulses.frenzy *= Math.exp(-0.9 * dt);

    const root = document.documentElement;
    const themeT = root.dataset.theme === 'dark' ? 1 : 0;
    const goldT = root.dataset.gold === '1' ? 1 : 0;
    const themeMoving = Math.abs(themeT - themeK) > 0.001 || Math.abs(goldT - goldK) > 0.001;
    if ((scrollState.covered || document.hidden) && !themeMoving && !needsDraw) return;
    needsDraw = false;

    const t = clock.elapsedTime;
    const tt = reduced ? 0 : t;
    const mobile = innerWidth < 760;
    const m = ss(0.15, 1, s) * (1 - ss(3.35, 4, s));
    const wave = bump(s, 2, 0.8), diff = bump(s, 3, 0.75);
    const liquid = (1 - m) * 0.22 + 0.015 + splash * 0.12 + impulses.frenzy * 0.5;

    uni.uTime.value = tt;
    uni.uLiquid.value = liquid;
    uni.uM.value = m;
    uni.uWave.value = wave + splash * 0.5;

    const side = Math.cos(Math.min(s, 3.4) * Math.PI);
    const end = ss(3.2, 3.8, s);
    world.position.x = mobile ? end * 2.3 : side * 3.0 * (1 - end) + end * 3.4 + diff * 0.2;
    // Mobile: the drop lives in the top of the screen; in the last chapter, whose title and links
    // fill most of the screen, it shrinks into the top-right corner.
    world.position.y = mobile ? 4.6 + m * 1.2 + end * 2.2 : 0;
    // Desktop: the pair of phones steps back a little so it clears the side index and the title.
    world.scale.setScalar(mobile ? 1 - m * 0.32 - end * 0.45 : 1 - diff * 0.12);
    blob.position.x = -diff * 1.75;
    twin.position.x = diff * 1.75;
    twinMat.opacity = diff;
    twin.visible = diff > 0.01;
    twin.scale.setScalar(Math.max(0.001, diff));
    const spin = impulses.frenzy * t * 3;
    const ry = lerp(t * 0.25, -0.45 + Math.sin(t * 0.4) * 0.25, m) + mouse.x * 0.5 + spin;
    blob.rotation.set(lerp(0, 0.12, m) + mouse.y * 0.2, ry, lerp(0, -0.08, m));
    twin.rotation.set(blob.rotation.x, ry + 0.5, blob.rotation.z + 0.06);
    drops.forEach((d) => {
      const a = d.a + t * d.sp * (1 + impulses.frenzy * 6), kk = 1 - m * 0.7;
      d.m.position.set(Math.cos(a) * d.r * kk, d.y * kk + Math.sin(t + d.a) * 0.2, Math.sin(a) * d.r * 0.7 * kk);
      // Droplets fully melt into the phone instead of hanging in front of it as stray dots.
      const ds = 1 - m + ss(3.4, 4, s) * 0.6;
      d.m.visible = ds > 0.02;
      d.m.scale.setScalar(Math.max(0.001, ds));
    });
    cam.position.set(-mouse.x * 0.8, 0.4 - mouse.y * 0.5, (mobile ? 29 : 16) + diff * 2);
    cam.lookAt(0, mobile ? 1.2 : 0, 0);

    if (themeMoving) {
      themeK = lerp(themeK, themeT, follow(5, dt));
      goldK = lerp(goldK, goldT, follow(2.4, dt));
      if (Math.abs(themeT - themeK) < 0.002) themeK = themeT;
      if (Math.abs(goldT - goldK) < 0.002) goldK = goldT;
      applyTheme(themeK, goldK);
    }
    renderer.render(scene, cam);
  }
  frame();

  return () => {
    cancelAnimationFrame(raf);
    removeEventListener('pointermove', onMove);
    removeEventListener('resize', resize);
    geo.dispose();
    chrome.dispose();
    depth.dispose();
    dropMat.dispose();
    twinMat.dispose();
    drops.forEach((d) => d.m.geometry.dispose());
    pm.dispose();
    renderer.dispose();
  };
}

/**
 * Shape of the drop for a unit direction: a noisy liquid sphere (m = 0) that morphs into a
 * rounded phone slab (m = 1, a superellipsoid), with a ripple running down it.
 * The normal comes from two nearby points on the same surface, so reflections stay smooth.
 */
const SHAPE_GLSL = /* glsl */ `
uniform float uTime, uLiquid, uM, uWave;
vec3 cromoShape(vec3 d) {
  float n = sin(d.x * 2.3 + uTime * 1.1) * sin(d.y * 2.9 - uTime * 0.9) + sin(d.z * 3.1 + d.y * 1.7 + uTime * 1.4) * 0.6;
  float rd = 1.75 * (1.0 + n * uLiquid);
  // Phone slab |x/a|^8 + |y/b|^8 + |z/c|^8 = 1, reached with p = abc * sign(d) * |d|^(1/4):
  // exact on the surface and it packs vertices into the rounded edges, so they stay smooth.
  vec3 phone = vec3(1.55, 3.05, 0.3) * sign(d) * pow(abs(d), vec3(0.25));
  vec3 p = mix(d * rd, phone, uM);
  p += d * uWave * 0.06 * sin(d.y * 9.0 - uTime * 4.0) * mix(0.3, 1.0, smoothstep(-0.08, 0.08, abs(d.z) - 0.5 * abs(d.x)));
  return p;
}
`;

function liquify<M extends THREE.Material>(mat: M, uni: Record<string, THREE.IUniform>): M {
  mat.onBeforeCompile = (shader) => {
    Object.assign(shader.uniforms, uni);
    shader.vertexShader = SHAPE_GLSL + shader.vertexShader
      .replace('#include <beginnormal_vertex>', `
        vec3 cDir = normalize(position);
        vec3 cPos = cromoShape(cDir);
        vec3 cT = normalize(cross(cDir, abs(cDir.y) < 0.99 ? vec3(0.0, 1.0, 0.0) : vec3(1.0, 0.0, 0.0)));
        vec3 cB = cross(cDir, cT);
        vec3 cFd = normalize(cross(cromoShape(normalize(cDir + cT * 0.02)) - cPos, cromoShape(normalize(cDir + cB * 0.02)) - cPos));
        if (dot(cFd, cDir) < 0.0) cFd = -cFd;
        // The phone slab is |x/a|^8 + |y/b|^8 + |z/c|^8 = 1: its exact normal is the gradient.
        // Finite differences on that steep surface flickered into ripples and jagged edges.
        vec3 cAn = normalize(sign(cDir) * pow(abs(cDir) + 1e-6, vec3(1.75)) / vec3(1.55, 3.05, 0.3));
        vec3 objectNormal = normalize(mix(cFd, cAn, uM * (1.0 - min(uWave, 1.0))));
        #ifdef USE_TANGENT
          vec3 objectTangent = vec3(tangent.xyz);
        #endif`)
      .replace('#include <begin_vertex>', `
        vec3 transformed = cromoShape(normalize(position));`);
  };
  mat.customProgramCacheKey = () => 'cromo-liquid';
  return mat;
}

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

  const N = small ? 112 : 192;
  const geo = new THREE.SphereGeometry(1, N, N);
  const base = (geo.attributes.position.array as Float32Array).slice();
  const pos = geo.attributes.position as THREE.BufferAttribute;
  const chrome = new THREE.MeshPhysicalMaterial({ color: cfg.light.drop.color, metalness: 1, roughness: cfg.light.drop.roughness, iridescence: cfg.light.drop.iridescence, iridescenceIOR: 1.6, clearcoat: 1 });
  const blob = new THREE.Mesh(geo, chrome);
  blob.castShadow = true;
  const twinMat = new THREE.MeshPhysicalMaterial({ color: cfg.light.twin, metalness: 0.9, roughness: 0.25, clearcoat: 1, transparent: true, opacity: 0 });
  const twin = new THREE.Mesh(geo, twinMat);
  twin.castShadow = true;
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
    const m = new THREE.Mesh(new THREE.SphereGeometry(0.12 + (i % 3) * 0.07, 40, 28), chrome);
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

  const A = 1.55, B = 3.05, C = 0.3, PW = 8;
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

    const arr = pos.array as Float32Array;
    for (let i = 0; i < pos.count; i++) {
      const x = base[i * 3], y = base[i * 3 + 1], z = base[i * 3 + 2];
      const n = Math.sin(x * 2.3 + tt * 1.1) * Math.sin(y * 2.9 - tt * 0.9) + Math.sin(z * 3.1 + y * 1.7 + tt * 1.4) * 0.6;
      const rd = 1.75 * (1 + n * liquid);
      const k = Math.pow(Math.pow(Math.abs(x / A), PW) + Math.pow(Math.abs(y / B), PW) + Math.pow(Math.abs(z / C), PW), -1 / PW);
      let rr = lerp(rd, k, m);
      rr += (wave + splash * 0.5) * 0.06 * Math.sin(y * 9 - tt * 4) * (Math.abs(z) > 0.5 * Math.abs(x) ? 1 : 0.3);
      arr[i * 3] = x * rr; arr[i * 3 + 1] = y * rr; arr[i * 3 + 2] = z * rr;
    }
    pos.needsUpdate = true;
    geo.computeVertexNormals();

    const side = Math.cos(Math.min(s, 3.4) * Math.PI);
    const end = ss(3.2, 3.8, s);
    world.position.x = mobile ? 0 : side * 3.0 * (1 - end) + end * 3.4 + diff * 0.2;
    // Mobile: the drop lives in the top of the screen and shrinks for the last chapter,
    // whose title and links fill more of the screen.
    world.position.y = mobile ? 4.6 + m * 1.2 + end * 1.1 : 0;
    // Desktop: the pair of phones steps back a little so it clears the side index and the title.
    world.scale.setScalar(mobile ? 1 - m * 0.32 - end * 0.3 : 1 - diff * 0.12);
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
      d.m.scale.setScalar(Math.max(0.001, 1 - m * 0.85 + ss(3.4, 4, s) * 0.6));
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
    twinMat.dispose();
    drops.forEach((d) => d.m.geometry.dispose());
    pm.dispose();
    renderer.dispose();
  };
}

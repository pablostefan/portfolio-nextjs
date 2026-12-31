// Morphix engine: two versions of one Flutter component (Base and Head) share a card, split by an
// orange curtain. Scroll turns the card into its stories, a pixel grid lights up the changed box,
// a review gate lets it through, and the two versions part ways. Same lighting and layout rules as
// components/nucleo/engine.ts (stacked below aspect 0.9, wide above).
import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/examples/jsm/geometries/RoundedBoxGeometry.js';
import { createFrameClock, createScrollSpring, pixelRatioFor, scrollState } from '../nucleo/scroll';
import { studioLight } from '../nucleo/light';
import { slab } from '../nucleo/phone';
import { contactShadows } from '../nucleo/shadows';
import type { SceneConfig } from '../nucleo/engine';

type Mat = Partial<THREE.MeshPhysicalMaterialParameters> & { color?: string; emissive?: string };

export interface MxConfig {
  scene: SceneConfig;
  label: string;
  baseTag: string;
  headTag: string;
  stories: string[];
  muted: string;
  ink: string;
  onaccent: string;
}

const clamp = (v: number, a = 0, b = 1) => Math.min(b, Math.max(a, v));
const ss = (a: number, b: number, v: number) => {
  const t = clamp((v - a) / (b - a));
  return t * t * (3 - 2 * t);
};
const lerp = (a: number, b: number, t: number) => a + (b - a) * t;
const follow = (rate: number, dt: number) => 1 - Math.exp(-rate * dt);
const backOut = (t: number) => { const c = 1.9; const x = clamp(t) - 1; return 1 + (c + 1) * x * x * x + c * x * x; };

const CW = 3.6, CH = 2.4, CD = 0.16; // card
const BLOCK_W = 4.4, BLOCK_H = 3.6; // what the layout has to fit
const COLS = 22, ROWS = 14, PITCH = 0.16;
// cells of the pixel grid that sit on the changed button
const isChanged = (c: number, r: number) => c >= 6 && c <= 15 && r >= 5 && r <= 8;

function layout(aspect: number) {
  const stacked = aspect < 0.9;
  const tan = Math.tan(THREE.MathUtils.degToRad(16));
  const camZ = 14;
  const visH = 2 * camZ * tan, visW = visH * aspect;
  const sc = stacked
    ? Math.min((visW * 0.92) / BLOCK_W, (visH * (aspect < 0.6 ? 0.33 : 0.4)) / BLOCK_H)
    : Math.min((visW * 0.34) / BLOCK_W, (visH * 0.7) / BLOCK_H);
  return {
    stacked, camZ, sc, visW, visH,
    y: stacked ? visH * (0.5 - (aspect < 0.6 ? 0.25 : 0.27)) : 0,
    x: stacked ? 0 : Math.min(visW * 0.315, visW / 2 - (BLOCK_W * sc) / 2 - 0.3),
    // loose parts stay on the right of the copy (wide) or in the top band (stacked)
    awayX: (u: number) => (stacked ? (u - 0.5) * visW * 0.9 : lerp(visW * 0.13 + 1.5, visW / 2 + 1, u)),
  };
}

export function startEngine(canvas: HTMLCanvasElement, cfg: MxConfig): () => void {
  const sc = cfg.scene;
  const small = Math.min(innerWidth, innerHeight) < 760;
  const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, powerPreference: 'high-performance' });
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = sc.exposure;
  renderer.localClippingEnabled = true;

  const bg = new THREE.Color(getComputedStyle(document.documentElement).getPropertyValue('--bg').trim() || '#0A0C10');
  const scene = new THREE.Scene();
  scene.background = bg;
  scene.fog = new THREE.Fog(bg, 24, 60);
  const pm = new THREE.PMREMGenerator(renderer);
  scene.environment = pm.fromScene(studioLight(sc.rim), 0.04).texture;
  scene.environmentIntensity = sc.envIntensity;
  const cam = new THREE.PerspectiveCamera(32, 1, 0.1, 120);
  scene.add(new THREE.HemisphereLight(0xffffff, 0x222222, sc.hemi));
  const key = new THREE.DirectionalLight(0xffffff, sc.key);
  key.position.set(5, 9, 7);
  scene.add(key);
  const rimLight = new THREE.PointLight(sc.rim, 40, 20);
  rimLight.position.set(-5, 2, -4);
  scene.add(rimLight);

  const disposables: { dispose: () => void }[] = [];
  const mat = (m: Mat, clip?: THREE.Plane) => {
    const x = new THREE.MeshPhysicalMaterial({
      roughness: 0.4, metalness: 0, ...m,
      ...(clip ? { clippingPlanes: [clip] } : {}),
    } as THREE.MeshPhysicalMaterialParameters);
    disposables.push(x);
    return x;
  };
  const geo = <G extends THREE.BufferGeometry>(g: G) => { disposables.push(g); return g; };
  const seg = small ? 4 : 6;
  const accent = new THREE.Color(sc.rim);

  // Planes cut the Base and the Head along the curtain: Base keeps the left, Head keeps the right.
  const headPlane = new THREE.Plane(new THREE.Vector3(1, 0, 0), 0);
  const basePlane = new THREE.Plane(new THREE.Vector3(-1, 0, 0), 0);

  // ── Labels drawn on canvas textures (fonts load after the first frame, so they redraw) ──
  const fam = getComputedStyle(document.documentElement).getPropertyValue('--font-sans').trim() || 'system-ui, sans-serif';
  const monoFam = getComputedStyle(document.documentElement).getPropertyValue('--font-mono').trim() || 'monospace';
  const redraws: (() => void)[] = [];
  const label = (text: string, w: number, h: number, font: (px: number) => string, color: string, align: CanvasTextAlign = 'center', clip?: THREE.Plane) => {
    const c = document.createElement('canvas');
    c.width = w; c.height = h;
    const ctx = c.getContext('2d')!;
    const tex = new THREE.CanvasTexture(c);
    tex.colorSpace = THREE.SRGBColorSpace;
    tex.anisotropy = 4;
    const draw = () => {
      ctx.clearRect(0, 0, w, h);
      ctx.fillStyle = color;
      ctx.font = font(h * 0.62);
      ctx.textBaseline = 'middle';
      ctx.textAlign = align;
      ctx.fillText(text, align === 'left' ? 4 : align === 'right' ? w - 4 : w / 2, h / 2 + h * 0.03);
      tex.needsUpdate = true;
    };
    draw();
    redraws.push(draw);
    const m = new THREE.MeshBasicMaterial({ map: tex, transparent: true, depthWrite: false, toneMapped: false, ...(clip ? { clippingPlanes: [clip] } : {}) });
    disposables.push(tex, m);
    return m;
  };

  // ── Rig: everything that follows the layout ─────────────
  const rig = new THREE.Group();
  scene.add(rig);

  // ── Base and Head cards ─────────────────────────────────
  const cardGeo = geo(slab(CW, CH, CD, 0.2));
  const barGeo = geo(new RoundedBoxGeometry(1, 0.08, 0.03, 2, 0.015));
  const baseBtnGeo = geo(slab(1.7, 0.62, 0.14, 0.14));
  const pillGeo = geo(new THREE.CapsuleGeometry(0.31, 1.08, 8, 28));
  const labelGeo = geo(new THREE.PlaneGeometry(1.9, 0.24));
  const btnTextGeo = geo(new THREE.PlaneGeometry(1.3, 0.3));

  /** Shadow a raised part casts on the face it sits on. */
  const shadowUnder = (w: number, h: number, y: number, z: number) => {
    const sh = contactShadows([[w, h]]);
    disposables.push(sh);
    sh.place(0, 0, 0, 0, 0.8);
    sh.mesh.position.set(0, y, z);
    return sh.mesh;
  };

  function makeCard(side: 'base' | 'head') {
    const clip = side === 'base' ? basePlane : headPlane;
    const g = new THREE.Group();
    const body = new THREE.Mesh(cardGeo, mat({ ...sc.tiles[2], color: '#14171d' }, clip));
    g.add(body);
    const dim = mat({ color: '#2a2f38', roughness: 0.5 }, clip);
    [[-0.95, 0.88, 1.3], [-0.95, 0.7, 0.8], [1.2, 0.88, 0.5]].forEach(([x, y, w], i) => {
      const b = new THREE.Mesh(barGeo, dim);
      b.scale.set(w, i === 2 ? 0.8 : 1, 1);
      b.position.set(x, y, CD / 2 + 0.01);
      g.add(b);
    });
    const foot = new THREE.Mesh(barGeo, dim);
    foot.scale.set(2.6, 0.6, 1);
    foot.position.set(0, -0.92, CD / 2 + 0.01);
    g.add(foot);
    let btn: THREE.Mesh;
    let btnZ: number;
    if (side === 'base') {
      btn = new THREE.Mesh(baseBtnGeo, mat(sc.tiles[3], clip));
      btnZ = CD / 2 + 0.07;
    } else {
      btn = new THREE.Mesh(pillGeo, mat({ color: sc.rim, roughness: 0.25, clearcoat: 1, emissive: sc.rim, emissiveIntensity: 0.18 }, clip));
      btn.rotation.z = Math.PI / 2;
      btn.scale.set(1, 1, 0.42);
      btnZ = CD / 2 + 0.07;
    }
    btn.position.set(0, -0.05, btnZ);
    g.add(btn);
    const shadow = shadowUnder(1.7, 0.62, -0.05, CD / 2 + 0.004);
    g.add(shadow);
    const txt = new THREE.Mesh(btnTextGeo, label(cfg.label, 512, 118, (px) => `500 ${px}px ${fam}`, cfg.onaccent, 'center', clip));
    txt.position.set(0, -0.05, btnZ + (side === 'base' ? 0.075 : 0.135));
    g.add(txt);
    const tag = new THREE.Mesh(labelGeo, label(side === 'base' ? cfg.baseTag : cfg.headTag, 640, 80, (px) => `400 ${px * 0.74}px ${monoFam}`, side === 'base' ? cfg.muted : sc.rim, side === 'base' ? 'left' : 'right', clip));
    tag.position.set(side === 'base' ? -CW / 2 + 1.0 : CW / 2 - 1.0, CH / 2 + 0.24, 0.02);
    g.add(tag);
    return { g, shadow };
  }
  const { g: baseCard, shadow: baseShadow } = makeCard('base');
  const { g: headCard, shadow: headShadow } = makeCard('head');
  rig.add(baseCard, headCard);

  // ── Curtain ─────────────────────────────────────────────
  const curtain = new THREE.Group();
  const lineM = new THREE.MeshBasicMaterial({ color: accent, toneMapped: false });
  disposables.push(lineM);
  const line = new THREE.Mesh(geo(new THREE.BoxGeometry(0.03, CH + 0.7, 0.03)), lineM);
  const handle = new THREE.Mesh(geo(new THREE.TorusGeometry(0.2, 0.035, 12, 40)), lineM);
  curtain.add(line, handle);
  curtain.position.z = 0.32;
  rig.add(curtain);

  // ── Stories: the card breaks into its variants ──────────
  const SLOTS: [number, number][] = [[-1.25, 0.52], [0, 0.52], [1.25, 0.52], [-1.25, -0.52], [0, -0.52], [1.25, -0.52]];
  const miniCard = geo(slab(1.08, 0.8, 0.08, 0.12));
  const miniPill = geo(new THREE.CapsuleGeometry(0.1, 0.38, 6, 16));
  const miniLabel = geo(new THREE.PlaneGeometry(0.98, 0.13));
  const miniMats = [
    mat({ color: sc.rim, roughness: 0.25, clearcoat: 1, emissive: sc.rim, emissiveIntensity: 0.15 }),
    mat(sc.tiles[3]),
    mat({ color: '#b83a16', roughness: 0.3, clearcoat: 1, emissive: '#b83a16', emissiveIntensity: 0.1 }),
    mat({ color: sc.rim, roughness: 0.25, clearcoat: 1, emissive: sc.rim, emissiveIntensity: 0.15 }),
    mat({ color: '#3a3f49', roughness: 0.5 }),
    mat(sc.tiles[3]),
  ];
  const railM = mat({ color: '#2a2f38' });
  const knobGeo = geo(new THREE.SphereGeometry(0.045, 14, 12));
  const miniFace = mat({ ...sc.tiles[2], color: '#171a21' });
  const minis = new THREE.Group();
  rig.add(minis);
  const miniItems = SLOTS.map(([x, y], i) => {
    const g = new THREE.Group();
    g.add(new THREE.Mesh(miniCard, miniFace));
    const p = new THREE.Mesh(miniPill, miniMats[i]);
    p.rotation.z = Math.PI / 2;
    p.scale.z = 0.5;
    p.position.set(0, 0.04, 0.07);
    if (i === 5) p.visible = false;
    else g.add(shadowUnder(0.58, 0.2, 0.04, 0.044));
    g.add(p);
    const l = new THREE.Mesh(miniLabel, label(cfg.stories[i] ?? '', 384, 52, (px) => `400 ${px}px ${monoFam}`, cfg.muted));
    l.position.set(0, -0.3, 0.05);
    g.add(l);
    let orbit: THREE.Mesh | undefined;
    if (i === 3) {
      orbit = new THREE.Mesh(geo(new THREE.SphereGeometry(0.035, 12, 12)), mat({ color: '#ffffff', emissive: '#ffffff', emissiveIntensity: 0.6 }));
      orbit.position.z = 0.1;
      g.add(orbit);
    }
    const knobs: THREE.Mesh[] = [];
    if (i === 5) {
      [-0.28, 0, 0.28].forEach((kx, j) => {
        const rail = new THREE.Mesh(barGeo, railM);
        rail.rotation.z = Math.PI / 2;
        rail.scale.set(0.5, 0.5, 1);
        rail.position.set(kx, 0.04, 0.05);
        g.add(rail);
        const k = new THREE.Mesh(knobGeo, miniMats[j === 1 ? 0 : 5]);
        k.position.set(kx, 0, 0.09);
        g.add(k);
        knobs.push(k);
      });
    }
    g.userData = { x, y, i, orbit, knobs };
    minis.add(g);
    return g;
  });

  // ── Pixel grid over the card: the changed box lights up ─
  const grid = new THREE.Group();
  rig.add(grid);
  const cellGeo = geo(new THREE.BoxGeometry(PITCH * 0.82, PITCH * 0.82, 0.035));
  const cellMat = new THREE.MeshStandardMaterial({ roughness: 0.4, metalness: 0.2 });
  disposables.push(cellMat);
  const cells = new THREE.InstancedMesh(cellGeo, cellMat, COLS * ROWS);
  const cellInfo: { x: number; y: number; d: number; ch: boolean }[] = [];
  const quiet = new THREE.Color(cfg.muted).multiplyScalar(0.2), hot = new THREE.Color(sc.rim), hotDim = new THREE.Color(sc.rim).multiplyScalar(0.35);
  for (let r = 0; r < ROWS; r++) {
    for (let c = 0; c < COLS; c++) {
      const i = r * COLS + c;
      cellInfo.push({ x: (c - (COLS - 1) / 2) * PITCH, y: ((ROWS - 1) / 2 - r) * PITCH, d: (c / COLS) * 0.5 + (r / ROWS) * 0.12, ch: isChanged(c, r) });
      cells.setColorAt(i, isChanged(c, r) ? hot : quiet);
    }
  }
  grid.add(cells);
  grid.position.z = CD / 2 + 0.24;
  const bbox = new THREE.LineSegments(
    geo(new THREE.EdgesGeometry(new THREE.BoxGeometry(1.95, 0.84, 0.05))),
    new THREE.LineBasicMaterial({ color: accent }),
  );
  disposables.push(bbox.material as THREE.Material);
  bbox.position.set(0.0, -0.05, CD / 2 + 0.3);
  rig.add(bbox);

  // ── Review gate and check mark ──────────────────────────
  const gate = new THREE.Group();
  const frameM = mat({ ...sc.frame });
  const gTop = new THREE.Mesh(geo(new RoundedBoxGeometry(4.4, 0.16, 0.26, 3, 0.06)), frameM);
  gTop.position.y = 1.55;
  const gBot = gTop.clone(); gBot.position.y = -1.55;
  const gSide = new THREE.Mesh(geo(new RoundedBoxGeometry(0.16, 3.26, 0.26, 3, 0.06)), frameM);
  gSide.position.x = -2.12;
  const gSide2 = gSide.clone(); gSide2.position.x = 2.12;
  const stripM = new THREE.MeshBasicMaterial({ color: accent, toneMapped: false });
  disposables.push(stripM);
  const strip = new THREE.Mesh(geo(new THREE.BoxGeometry(4.0, 0.03, 0.03)), stripM);
  strip.position.set(0, 1.45, 0.14);
  const strip2 = strip.clone(); strip2.position.y = -1.45;
  gate.add(gTop, gBot, gSide, gSide2, strip, strip2);
  rig.add(gate);

  const check = new THREE.Group();
  const checkM = mat({ color: sc.rim, roughness: 0.25, clearcoat: 1, emissive: sc.rim, emissiveIntensity: 0.6 });
  const shortArm = new THREE.Mesh(geo(new RoundedBoxGeometry(0.57, 0.2, 0.2, 3, 0.09)), checkM);
  shortArm.position.set(-0.35, -0.2, 0); shortArm.rotation.z = -Math.PI / 4;
  const longArm = new THREE.Mesh(geo(new RoundedBoxGeometry(1.13, 0.2, 0.2, 3, 0.09)), checkM);
  longArm.position.set(0.225, 0.025, 0); longArm.rotation.z = Math.atan2(0.85, 0.75);
  check.add(shortArm, longArm);
  check.position.z = 0.62;
  rig.add(check);

  // ── Loose parts, like the first scene of the portfolio ──
  const rnd = mulberry(11);
  const extraGeo = [
    geo(new THREE.CapsuleGeometry(0.2, 0.6, 6, 20)), geo(new THREE.SphereGeometry(0.28, 28, 20)),
    geo(new THREE.TorusGeometry(0.3, 0.1, 14, 40)), geo(new THREE.CylinderGeometry(0.3, 0.3, 0.12, 36)),
    geo(new RoundedBoxGeometry(0.8, 0.4, 0.4, seg - 1, 0.18)),
  ];
  const extraMats = sc.extras.map((m) => mat(m));
  const extras = Array.from({ length: small ? 8 : 12 }, (_, i) => {
    const m = new THREE.Mesh(extraGeo[i % extraGeo.length], extraMats[i % 6 === 0 ? 0 : i % 2 ? 1 : 2]);
    scene.add(m);
    return { m, a: rnd() * Math.PI * 2, rad: 3.4 + rnd() * 2.2, y: (rnd() - 0.5) * 5.5, sp: 0.08 + rnd() * 0.1, ph: rnd() * 6, away: new THREE.Vector3(rnd(), (rnd() - 0.5) * 9, (rnd() - 0.5) * 8 - 3) };
  });

  // ── Input and size ──────────────────────────────────────
  const mouse = { x: 0, y: 0, tx: 0, ty: 0 };
  const onMove = (e: PointerEvent) => {
    if (e.pointerType !== 'mouse') return;
    mouse.tx = e.clientX / innerWidth - 0.5;
    mouse.ty = e.clientY / innerHeight - 0.5;
  };
  let w = 0, h = 0, needsDraw = false, L = layout(1.6);
  const resize = () => {
    const cw = canvas.clientWidth || innerWidth, ch = canvas.clientHeight || innerHeight;
    if (cw === w && Math.abs(ch - h) < 2) return;
    w = cw; h = ch;
    renderer.setPixelRatio(pixelRatioFor(w, h, small));
    renderer.setSize(w, h, false);
    cam.aspect = w / h;
    cam.updateProjectionMatrix();
    L = layout(cam.aspect);
    needsDraw = true;
  };
  addEventListener('pointermove', onMove, { passive: true });
  addEventListener('resize', resize);
  resize();
  document.fonts?.ready.then(() => { redraws.forEach((f) => f()); needsDraw = true; });

  const dummy = new THREE.Object3D();
  const col = new THREE.Color();
  const wp = new THREE.Vector3(), nrm = new THREE.Vector3(), home = new THREE.Vector3(), away = new THREE.Vector3();
  const tick = createFrameClock(), follower = createScrollSpring();
  let s = scrollState.s, raf = 0, disposed = false;

  function frame(now: number) {
    raf = requestAnimationFrame(frame);
    const { dt, elapsed } = tick(now);
    const reduced = scrollState.reduced;
    s = follower(dt);
    mouse.x = lerp(mouse.x, mouse.tx, follow(2.5, dt));
    mouse.y = lerp(mouse.y, mouse.ty, follow(2.5, dt));
    if ((scrollState.covered || document.hidden) && !needsDraw) return;
    needsDraw = false;
    const t = reduced ? 0 : elapsed;

    // chapter windows: 1 at the chapter centre, 0 beyond ±0.8
    const win = (i: number) => 1 - ss(0.25, 0.8, Math.abs(s - i));
    const w0 = win(0), w1 = win(1), w2 = win(2), w3 = win(3);
    const sep = ss(3.55, 4, s);

    // layout
    rig.position.set(L.x, L.y + (L.stacked ? sep * L.camZ * 0.085 : 0), 0);
    rig.scale.setScalar(L.sc * (1 - sep * (L.stacked ? 0.22 : 0.12)));
    rig.rotation.y = -0.34 * w0 + 0.16 * w3 + 0.1 * (1 - w1) * Math.sin(t * 0.4) + mouse.x * 0.3;
    rig.rotation.x = 0.05 * w0 - 0.04 * w3 + mouse.y * 0.18;

    // cards
    const cs = Math.max(0.001, 1 - w1);
    baseCard.scale.setScalar(cs); headCard.scale.setScalar(cs);
    const baseZ = -0.5 * ss(3.2, 3.5, s);
    const dx = L.stacked ? 0.55 : 0.34;
    baseCard.position.set(-dx * sep, 0.42 * sep, baseZ);
    headCard.position.set(dx * sep, -0.42 * sep, 0);
    baseCard.rotation.set(0, 0.32 * sep, 0);
    headCard.rotation.set(0, -0.32 * sep, 0);
    headCard.position.z = 0.35 * sep;

    // Until the curtain is gone both buttons share one spot, so only one of them casts the shadow.
    baseShadow.visible = s < 3 || s > 3.5;
    headShadow.visible = s >= 3;

    // curtain: sweeps in the first chapter, parks while the pixels light up, wipes to Head at the gate
    const sweep = Math.sin(t * 0.75 + s * 2.0) * 1.35;
    const cx = lerp(sweep, -3.4, ss(2.55, 3.0, s));
    curtain.position.x = cx;
    const cv = (1 - ss(2.5, 2.9, s)) * cs;
    curtain.scale.set(1, Math.max(0.001, cv), 1);
    curtain.visible = cv > 0.01;
    handle.rotation.z = t * 0.6;
    rig.updateMatrixWorld(true);
    if (s > 3.5) {
      headPlane.constant = 1e5; basePlane.constant = 1e5; // both versions whole again
    } else {
      curtain.getWorldPosition(wp);
      nrm.set(1, 0, 0).applyQuaternion(rig.quaternion);
      headPlane.setFromNormalAndCoplanarPoint(nrm, wp);
      basePlane.setFromNormalAndCoplanarPoint(nrm.negate(), wp);
    }

    // stories
    minis.visible = w1 > 0.005;
    miniItems.forEach((m, i) => {
      const { x, y } = m.userData as { x: number; y: number };
      const k = ss(i * 0.04, 0.6 + i * 0.04, w1 * 1.25);
      m.position.set(x * k, y * k + Math.sin(t * 0.9 + i) * 0.05 * k, 0);
      m.scale.setScalar(Math.max(0.001, k));
      m.rotation.set((1 - k) * 1.2, (1 - k) * 2.4 + Math.sin(t * 0.5 + i) * 0.06, (1 - k) * 0.6);
      const ud = m.userData as { orbit?: THREE.Mesh; knobs: THREE.Mesh[] };
      if (ud.orbit) ud.orbit.position.set(Math.cos(t * 3) * 0.17 - 0.0, 0.04 + Math.sin(t * 3) * 0.17, 0.1);
      ud.knobs.forEach((kb, j) => { kb.position.y = Math.sin(t * 1.4 + j * 1.7) * 0.15; });
    });

    // pixel grid + changed box
    const gridOn = w2 > 0.005;
    cells.visible = gridOn;
    if (gridOn) {
      let colorsDirty = false;
      cellInfo.forEach((c, i) => {
        const p = ss(0, 1, w2 * 1.6 - c.d);
        const pulse = c.ch ? 0.5 + 0.5 * Math.sin(t * 5 - c.x * 3) : 0;
        dummy.position.set(c.x, c.y, 0);
        dummy.scale.set(p, p, 1 + (c.ch ? pulse * 2.4 * p : 0));
        dummy.updateMatrix();
        cells.setMatrixAt(i, dummy.matrix);
        if (c.ch) { col.copy(hotDim).lerp(hot, 0.4 + pulse * 0.6); cells.setColorAt(i, col); colorsDirty = true; }
      });
      cells.instanceMatrix.needsUpdate = true;
      if (colorsDirty && cells.instanceColor) cells.instanceColor.needsUpdate = true;
    }
    grid.position.z = CD / 2 + 0.2;
    const bb = ss(0.2, 0.9, w2);
    bbox.scale.setScalar(Math.max(0.001, bb));
    bbox.visible = bb > 0.01;

    // gate
    // It flies in from far behind, then shrinks away backwards at the end (never toward the camera).
    const gout = ss(3.4, 3.95, s);
    const gz = lerp(-9, 0.15, ss(2.4, 3.0, s)) - 6 * gout;
    gate.position.set(0, 0, gz);
    gate.scale.setScalar(Math.max(0.001, 1 - gout));
    gate.visible = s > 2.3 && gout < 0.99;
    gate.rotation.y = Math.sin(t * 0.5) * 0.04;
    strip.scale.x = strip2.scale.x = 0.6 + 0.4 * (0.5 + 0.5 * Math.sin(t * 2.2));
    const ck = backOut(ss(2.8, 3.2, s)) * (1 - ss(3.65, 3.92, s));
    check.scale.setScalar(Math.max(0.001, ck * 1.15));
    check.visible = ck > 0.01;
    check.position.set(0, 0, 0.62 + Math.sin(t * 1.4) * 0.03);

    // loose parts
    extras.forEach((o, i) => {
      const ang = o.a + t * o.sp;
      const c = Math.cos(ang);
      const px = L.x + o.rad * (L.stacked ? c * Math.min(1, L.visW / 8) : 0.4 + c * 0.6);
      const bandY = L.stacked ? L.y + 0.5 + (o.y / 5.5) * 1.1 : L.y + o.y * 0.9;
      home.set(px, bandY + Math.sin(t * 0.8 + o.ph) * 0.25, Math.sin(ang) * o.rad * 0.3 - 2.7);
      const k = (w0 * 0.9 + w3 * 0.3 + ss(3.4, 4, s)) * 0.9;
      away.set(L.awayX(o.away.x), L.stacked ? L.y + 0.5 + (o.away.y / 4.5) * 1.3 : o.away.y, o.away.z);
      o.m.position.copy(away).lerp(home, clamp(k));
      o.m.position.y += Math.sin(t * 0.9 + o.ph) * 0.4 * (1 - clamp(k));
      o.m.rotation.set(t * 0.4 + o.ph, t * 0.3 + i, o.ph);
      o.m.scale.setScalar(0.8);
    });

    cam.position.set(mouse.x * -1.0, mouse.y * 0.7 + 0.2, L.camZ * lerp(1.06, 1, ss(0, 0.8, s)));
    cam.lookAt(0, 0, 0);
    renderer.render(scene, cam);
  }
  // Compile shaders off the main thread where the browser supports it, then start drawing.
  const begin = () => { if (!disposed) raf = requestAnimationFrame(frame); };
  if (renderer.extensions.has('KHR_parallel_shader_compile')) renderer.compileAsync(scene, cam).then(begin, begin);
  else begin();

  return () => {
    disposed = true;
    cancelAnimationFrame(raf);
    removeEventListener('pointermove', onMove);
    removeEventListener('resize', resize);
    disposables.forEach((d) => d.dispose());
    cells.dispose();
    pm.dispose();
    renderer.dispose();
  };
}

function mulberry(seed: number) {
  let a = seed;
  return () => {
    a |= 0; a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

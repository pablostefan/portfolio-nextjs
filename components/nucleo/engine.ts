// Núcleo engine: loose UI pieces fly in and lock into a phone, the screen pulses, a ghost
// outline shows the Morphix diff, and the phone comes apart again for the contact chapter.
// Port of docs/design/cinematico/tiles.js + phone.js, laid out for every screen shape.
import * as THREE from 'three';
import { RoomEnvironment } from 'three/examples/jsm/environments/RoomEnvironment.js';
import { RoundedBoxGeometry } from 'three/examples/jsm/geometries/RoundedBoxGeometry.js';
import { createFrameClock, createScrollSpring, impulses, pixelRatioFor, scrollState } from './scroll';

type Mat = Partial<THREE.MeshPhysicalMaterialParameters> & { color?: string; emissive?: string };

export interface SceneConfig {
  exposure: number;
  envIntensity: number;
  hemi: number;
  key: number;
  rim: string;
  gold: string;
  tiles: Mat[];
  extras: Mat[];
  screen: Mat;
  frame: Mat;
  back: Mat;
}

const clamp = (v: number, a = 0, b = 1) => Math.min(b, Math.max(a, v));
const ss = (a: number, b: number, v: number) => {
  const t = clamp((v - a) / (b - a));
  return t * t * (3 - 2 * t);
};
const bump = (s: number, c: number, w = 0.7) => ss(c - w, c, s) * (1 - ss(c, c + w, s));
const lerp = (a: number, b: number, t: number) => a + (b - a) * t;
const follow = (rate: number, dt: number) => 1 - Math.exp(-rate * dt);

// Phone size (world units) and the 4x8 grid of interface pieces on its screen: [col, row, w, h].
const PW = 3.3, PH = 6.6, PD = 0.4;
const GRID = [[0, 0, 4, 2], [0, 2, 2, 2], [2, 2, 1, 1], [3, 2, 1, 1], [2, 3, 2, 1], [0, 4, 1, 1], [1, 4, 1, 1], [2, 4, 1, 1], [3, 4, 1, 1], [0, 5, 4, 1], [0, 6, 3, 1], [3, 6, 1, 1], [0, 7, 2, 1], [2, 7, 2, 1]];
const IDENTITY = new THREE.Quaternion();
const CHANGED = [1, 4, 9, 12]; // pieces that moved in the Morphix "new version"

/**
 * Layout by screen shape, not by device name:
 * - wide (landscape, aspect >= 0.9): text on the left, phone on the right third.
 * - stacked (portrait phones and tablets): phone in the top band, text below it.
 * The camera distance is solved so the phone keeps the same share of the screen everywhere.
 */
function layout(aspect: number, height: number) {
  const stacked = aspect < 0.9;
  const tan = Math.tan(THREE.MathUtils.degToRad(16));
  // Phone height as a share of the viewport height.
  // Short phones get a smaller, higher phone so long copy never climbs into it.
  const short = stacked && height < 700;
  const share = stacked ? (short ? 0.3 : aspect < 0.6 ? 0.34 : 0.4) : 0.62;
  const camZ = PH / (share * 2 * tan);
  const visH = 2 * camZ * tan, visW = visH * aspect;
  return {
    stacked,
    camZ,
    // stacked: phone centre at 27% from the top (24.5% on short phones); wide: phone centre at ~72% from the left
    y: stacked ? visH * (0.5 - (short ? 0.245 : 0.27)) : 0,
    x: stacked ? 0 : Math.min(visW * 0.22, visW / 2 - PW * 0.75),
    spread: stacked ? Math.min(1, visW / 11) : 1,
    // Loose pieces stay off the copy: in the wide layout they scatter from the middle of the
    // screen to the right edge (relative to the phone centre); stacked, across the top band.
    // The copy ends at 63% of the width (17vw + 46vw), i.e. 0.13·visW right of centre.
    awayX: (u: number) => {
      if (stacked) return (u - 0.5) * visW * 0.9;
      const x = Math.min(visW * 0.22, visW / 2 - PW * 0.75);
      return lerp(0.13 * visW + 1.7 - x, visW / 2 + 1 - x, u);
    },
  };
}

export function startEngine(canvas: HTMLCanvasElement, cfg: SceneConfig): () => void {
  const small = Math.min(innerWidth, innerHeight) < 760;
  const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, powerPreference: 'high-performance' });
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = cfg.exposure;

  const bg = new THREE.Color(getComputedStyle(document.documentElement).getPropertyValue('--bg').trim() || '#0A0C10');
  const scene = new THREE.Scene();
  scene.background = bg;
  scene.fog = new THREE.Fog(bg, 22, 60);
  const pm = new THREE.PMREMGenerator(renderer);
  scene.environment = pm.fromScene(new RoomEnvironment(), 0.04).texture;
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
  const mat = (m: Mat) => {
    const x = new THREE.MeshPhysicalMaterial({ roughness: 0.4, metalness: 0, ...m } as THREE.MeshPhysicalMaterialParameters);
    disposables.push(x);
    return x;
  };
  const geo = <G extends THREE.BufferGeometry>(g: G) => { disposables.push(g); return g; };
  const seg = small ? 4 : 6;

  // ── Phone ────────────────────────────────────────────────
  const world = new THREE.Group();
  scene.add(world);
  const phone = new THREE.Group();
  world.add(phone);
  const body = new THREE.Group();
  phone.add(body);
  const frameM = mat(cfg.frame);
  const rim3d = new THREE.Mesh(geo(new RoundedBoxGeometry(PW, PH, PD, seg + 4, 0.52)), frameM);
  const back = new THREE.Mesh(geo(new RoundedBoxGeometry(PW - 0.1, PH - 0.1, 0.04, seg, 0.46)), mat(cfg.back));
  back.position.z = -PD / 2 - 0.005;
  const glass = new THREE.Mesh(geo(new RoundedBoxGeometry(PW - 0.08, PH - 0.08, 0.03, seg, 0.47)), mat({ color: '#050506', roughness: 0.05, clearcoat: 1 }));
  glass.position.z = PD / 2;
  const island = new THREE.Mesh(geo(new THREE.CapsuleGeometry(0.11, 0.5, 6, 20)), mat({ color: '#000000', roughness: 0.2 }));
  island.rotation.z = Math.PI / 2;
  island.position.set(0, PH / 2 - 0.38, PD / 2 + 0.03);
  island.scale.z = 0.3;
  body.add(rim3d, back, glass, island);
  const btnGeo = geo(new RoundedBoxGeometry(0.08, 1, 0.14, 3, 0.035));
  ([[0.9, 1.3, 1], [0.55, 1.6, -1], [0.55, 0.9, -1], [0.28, 2.35, -1]] as const).forEach(([h, y, side]) => {
    const b = new THREE.Mesh(btnGeo, frameM);
    b.scale.y = h;
    b.position.set(side * (PW / 2 + 0.02), y, 0);
    body.add(b);
  });
  // camera module on the back
  const camMod = new THREE.Group();
  camMod.add(new THREE.Mesh(geo(new RoundedBoxGeometry(1.45, 1.45, 0.1, seg, 0.34)), mat({ color: cfg.back.color, roughness: 0.5, clearcoat: 1 })));
  const ringM = mat({ color: '#9aa0a8', metalness: 1, roughness: 0.2 });
  const lensM = mat({ color: '#050608', roughness: 0, clearcoat: 1, iridescence: 1, iridescenceIOR: 1.8 });
  const ringG = geo(new THREE.CylinderGeometry(0.27, 0.27, 0.14, 32));
  const lensG = geo(new THREE.CylinderGeometry(0.2, 0.2, 0.15, 32));
  [[-0.33, 0.33], [-0.33, -0.33], [0.33, 0]].forEach(([x, y]) => {
    const r = new THREE.Mesh(ringG, ringM); r.rotation.x = Math.PI / 2; r.position.set(x, y, 0.05);
    const l = new THREE.Mesh(lensG, lensM); l.rotation.x = Math.PI / 2; l.position.set(x, y, 0.06);
    camMod.add(r, l);
  });
  camMod.position.set(-PW / 2 + 0.95, PH / 2 - 0.95, -PD / 2 - 0.06);
  camMod.rotation.y = Math.PI;
  body.add(camMod);
  const screenM = mat(cfg.screen);
  const screen = new THREE.Mesh(geo(new THREE.PlaneGeometry(PW - 0.34, PH - 0.34)), screenM);
  screen.position.z = PD / 2 + 0.02;
  phone.add(screen);

  // ── Interface pieces ─────────────────────────────────────
  const P = 0.7, G = 0.1, D = 0.16;
  const x0 = -(4 * P - G) / 2, y0 = (8 * P - G) / 2;
  const rnd = mulberry(7);
  const tileMats = cfg.tiles.map(mat);
  const tiles = GRID.map(([c, r, w, h], i) => {
    const W = w * P - G, H = h * P - G;
    const tm = tileMats[i % 7 === 3 ? 1 : i % 5 === 1 ? 2 : i % 3 === 2 ? 1 : 0].clone();
    disposables.push(tm);
    const m = new THREE.Mesh(geo(new RoundedBoxGeometry(W, H, D, seg - 1, Math.min(W, H) * 0.22)), tm);
    const home = new THREE.Vector3(x0 + c * P + W / 2, y0 - r * P - H / 2, 0.3);
    const away = new THREE.Vector3(rnd(), (rnd() - 0.5) * 8, (rnd() - 0.5) * 6 - 1);
    const turn = new THREE.Quaternion().setFromEuler(new THREE.Euler(rnd() * 6, rnd() * 6, rnd() * 6));
    phone.add(m);
    return { m, home, away, turn, r, i, spin: (rnd() - 0.5) * 0.6, em: tm.emissiveIntensity };
  });

  // ── Loose parts orbiting (buttons, switches, rings) ──────
  const extraGeo = [
    geo(new THREE.CapsuleGeometry(0.22, 0.7, 6, 20)), geo(new THREE.SphereGeometry(0.32, 32, 24)),
    geo(new THREE.TorusGeometry(0.34, 0.11, 16, 48)), geo(new THREE.CylinderGeometry(0.36, 0.36, 0.14, 40)),
    geo(new RoundedBoxGeometry(0.9, 0.45, 0.45, seg - 1, 0.22)),
  ];
  const extraMats = cfg.extras.map(mat);
  const extras = Array.from({ length: small ? 12 : 18 }, (_, i) => {
    const m = new THREE.Mesh(extraGeo[i % extraGeo.length], extraMats[i % 6 === 0 ? 0 : i % 2 ? 1 : 2]);
    const a = rnd() * Math.PI * 2, rad = 3.4 + rnd() * 2.4;
    world.add(m);
    return { m, a, rad, y: (rnd() - 0.5) * 6, sp: 0.08 + rnd() * 0.12, away: new THREE.Vector3(rnd(), (rnd() - 0.5) * 9, (rnd() - 0.5) * 8 - 2), ph: rnd() * 6 };
  });

  // ── Morphix ghost: the new version as an outline ─────────
  const accent = new THREE.Color(cfg.rim);
  const ghost = new THREE.Group();
  world.add(ghost);
  const lineM = (o = 0) => { const x = new THREE.LineBasicMaterial({ color: accent, transparent: true, opacity: o }); disposables.push(x); return x; };
  const gEdges = new THREE.LineSegments(geo(new THREE.EdgesGeometry(new RoundedBoxGeometry(PW, PH, PD, 2, 0.5), 20)), lineM());
  ghost.add(gEdges);
  const gTiles = GRID.map(([c, r, w, h], i) => {
    const W = w * P - G, H = h * P - G;
    const e = new THREE.LineSegments(geo(new THREE.EdgesGeometry(new RoundedBoxGeometry(W, H, D, 2, Math.min(W, H) * 0.22), 30)), lineM());
    const changed = CHANGED.includes(i);
    e.position.set(x0 + c * P + W / 2 + (changed ? 0.18 : 0), y0 - r * P - H / 2 - (changed ? 0.12 : 0), 0.3);
    ghost.add(e);
    return { e, changed };
  });
  const scanM = new THREE.MeshBasicMaterial({ color: accent, transparent: true, opacity: 0, side: THREE.DoubleSide });
  disposables.push(scanM);
  const scan = new THREE.Mesh(geo(new THREE.PlaneGeometry(0.03, 8)), scanM);
  world.add(scan);

  // Golden hour: the orange accent turns gold.
  const gold = new THREE.Color(cfg.gold);
  const accentMats = [screenM, extraMats[0], ...tiles.map((t) => t.m.material as THREE.MeshPhysicalMaterial).filter((m) => m.emissiveIntensity !== undefined)];
  const baseEm = accentMats.map((m) => m.emissive.clone());
  const baseCol = extraMats[0].color.clone();
  let goldK = 0;

  // ── Input and size ───────────────────────────────────────
  // Only a real mouse steers the camera: touch moves are scroll gestures.
  const mouse = { x: 0, y: 0, tx: 0, ty: 0 };
  const onMove = (e: PointerEvent) => {
    if (e.pointerType !== 'mouse') return;
    mouse.tx = e.clientX / innerWidth - 0.5;
    mouse.ty = e.clientY / innerHeight - 0.5;
  };
  // Size from the canvas box (100lvh), not innerHeight: mobile toolbars change innerHeight on scroll.
  let w = 0, h = 0, needsDraw = false, L = layout(1.6, 900);
  const resize = () => {
    const cw = canvas.clientWidth || innerWidth, ch = canvas.clientHeight || innerHeight;
    if (cw === w && Math.abs(ch - h) < 2) return;
    w = cw; h = ch;
    renderer.setPixelRatio(pixelRatioFor(w, h, small));
    renderer.setSize(w, h, false);
    cam.aspect = w / h;
    cam.updateProjectionMatrix();
    L = layout(cam.aspect, h);
    needsDraw = true;
  };
  addEventListener('pointermove', onMove, { passive: true });
  addEventListener('resize', resize);
  resize();

  const v = new THREE.Vector3(), qInv = new THREE.Quaternion(), qa = new THREE.Quaternion(), eul = new THREE.Euler();
  const tick = createFrameClock(), follower = createScrollSpring();
  let s = scrollState.s, raf = 0, disposed = false, splash = 0, orbit = 0;

  function frame(now: number) {
    raf = requestAnimationFrame(frame);
    const { dt, elapsed } = tick(now);
    const reduced = scrollState.reduced;
    // Keep following the scroll even while hidden, so nothing jumps when the scene reappears.
    s = follower(dt);
    mouse.x = lerp(mouse.x, mouse.tx, follow(2.5, dt));
    mouse.y = lerp(mouse.y, mouse.ty, follow(2.5, dt));
    splash = lerp(splash, impulses.splash, follow(8, dt));
    impulses.splash *= Math.exp(-2.4 * dt);
    impulses.frenzy *= Math.exp(-0.9 * dt);
    orbit += dt * (1 + impulses.frenzy * 6);
    const goldT = document.documentElement.dataset.gold === '1' ? 1 : 0;
    const goldMoving = Math.abs(goldT - goldK) > 0.002;
    if ((scrollState.covered || document.hidden) && !needsDraw && !goldMoving) return;
    needsDraw = false;

    const t = reduced ? 0 : elapsed;
    // 0 → 1 assembles the phone; it comes apart again for the contact chapter.
    const a = ss(0.1, 1.05, s) * (1 - ss(3.4, 4, s) * 0.85);
    // Pieces ease once each, on linear progress: easing an already eased value made them bolt mid-scroll.
    const join = clamp((s - 0.02) / 1.03), part = clamp((s - 3.4) / 0.6);
    const pulse = bump(s, 2, 0.8), diff = bump(s, 3, 0.75), end = ss(3.4, 4, s);
    const out = 1 - ss(3.35, 3.9, s);

    // Position: in the stacked layout the phone steps left so the ghost fits beside it.
    world.position.x = L.stacked ? -diff * 1.9 : L.x + diff * 0.3 + end * 0.6;
    // Wide: the phone and its ghost step back together so both clear the copy.
    world.scale.setScalar(L.stacked ? 1 - end * 0.25 : 1 - diff * 0.22);
    // Stacked: in the contact chapter the parts lift and shrink to leave room for the links.
    world.position.y = L.y + (L.stacked ? end * L.camZ * 0.05 : 0);
    phone.rotation.y = lerp(-3.4, -0.32, ss(0.02, 1.15, s)) + pulse * 0.32 + Math.sin(t * 0.3) * 0.06 + mouse.x * 0.3 + diff * 0.05 + impulses.frenzy * Math.PI * 6;
    phone.rotation.x = lerp(0.3, 0.06, a) - pulse * 0.02 + mouse.y * 0.15;
    phone.rotation.z = lerp(0.2, 0.04, a) - pulse * 0.04;
    body.scale.setScalar(Math.max(0.001, ss(0.35, 1, s) * out));
    body.visible = body.scale.x > 0.01;
    screen.scale.setScalar(Math.max(0.001, ss(0.45, 1, s) * out));
    screen.visible = screen.scale.x > 0.01;
    screenM.emissiveIntensity = (cfg.screen.emissiveIntensity ?? 0) * (1 + pulse * 2);

    const sp = L.spread;
    // Tiles live inside the rotating phone; their scatter points are chosen in world space,
    // so undo the phone's turn (it starts half a turn around, which mirrored them onto the copy).
    qInv.copy(phone.quaternion).invert();
    tiles.forEach((o) => {
      const k = clamp(ss(o.i * 0.025, o.i * 0.025 + 0.67, join) * (1 - ss(o.i * 0.015, o.i * 0.015 + 0.8, part)) - splash * 0.25);
      v.set(L.awayX(o.away.x), o.away.y, o.away.z).applyQuaternion(qInv).lerp(o.home, k);
      v.z += Math.sin(t * 2.6 - o.r * 0.55) * 0.16 * pulse + (1 - k) * Math.sin(t + o.i) * 0.3;
      v.y += (1 - k) * Math.sin(t * 0.7 + o.i) * 0.25;
      o.m.position.copy(v);
      // The loose turn unwinds along one fixed arc and the idle sway is bounded: a piece that kept
      // spinning would have a different (and ever longer) way home each time the page is scrolled.
      const sway = Math.sin(t * o.spin * 2 + o.i) * 0.5 * (1 - k);
      o.m.quaternion.copy(o.turn).slerp(IDENTITY, k).multiply(qa.setFromEuler(eul.set(sway, sway, 0)));
      (o.m.material as THREE.MeshPhysicalMaterial).emissiveIntensity = o.em + pulse * Math.max(0, Math.sin(t * 2.6 - o.r * 0.55)) * 1.4;
    });

    extras.forEach((o, i) => {
      const ang = o.a + (reduced ? 0 : orbit) * o.sp;
      // Wide: the orbit is shifted off the copy side (reaching 1/4 as far) so parts never sweep over the text.
      // The whole orbit stays behind the phone: parts used to cut through its glass and hide the screen.
      const c = Math.cos(ang), ox = (L.stacked ? c : 0.375 + c * 0.625) * o.rad * sp;
      v.set(ox, o.y * (L.stacked ? 0.7 : 1) + Math.sin(t * 0.8 + o.ph) * 0.3, Math.sin(ang) * o.rad * 0.3 - 2.9);
      const k = ss(0.2, 1.2, s) * (1 - ss(3.3, 4, s));
      o.m.position.set(L.awayX(o.away.x), o.away.y, o.away.z).lerp(v, k);
      o.m.position.y += Math.sin(t * 0.9 + o.ph) * 0.4 * (1 - k);
      o.m.rotation.set(t * 0.4 + o.ph, t * 0.3 + i, o.ph);
      o.m.scale.setScalar(1 - diff * 0.6);
    });

    ghost.position.set((L.stacked ? 3.8 : 3.6) * diff, 0, -0.2);
    ghost.rotation.copy(phone.rotation);
    ghost.visible = diff > 0.01;
    (gEdges.material as THREE.LineBasicMaterial).opacity = diff * 0.9;
    gTiles.forEach((g) => { (g.e.material as THREE.LineBasicMaterial).opacity = diff * (g.changed ? 0.6 + 0.4 * Math.sin(t * 6) : 0.35); });
    scan.position.set(lerp(-1.8, 5.4, (Math.sin(t * 1.2) + 1) / 2), 0, 0.6);
    scan.visible = diff > 0.01;
    scanM.opacity = diff * 0.8;

    if (goldMoving) {
      goldK = lerp(goldK, goldT, follow(2.4, dt));
      if (Math.abs(goldT - goldK) < 0.002) goldK = goldT;
      accentMats.forEach((m, i) => m.emissive.copy(baseEm[i]).lerp(gold, goldK * (baseEm[i].getHex() ? 1 : 0)));
      extraMats[0].color.copy(baseCol).lerp(gold, goldK);
      rim.color.copy(accent).lerp(gold, goldK);
    }

    // Living light: reflections slide over the metal and glass, on their own and with the scroll.
    scene.environmentRotation.y = t * 0.16 + s * 0.9;
    // Opening shot: the camera settles in from further back.
    const intro = reduced ? 1 : 1 - Math.pow(1 - clamp(elapsed / 1.8), 3);
    const zoom = lerp(1.12, 1, a) + (1 - intro) * 0.45 + diff * (L.stacked ? 0.12 : 0.16) + end * 0.08;
    cam.position.set(mouse.x * -1.2, mouse.y * 0.8 + 0.3, L.camZ * zoom);
    cam.lookAt(L.stacked ? 0 : 0.4, 0, 0);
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

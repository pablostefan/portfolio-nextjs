// Engine das direções 1 (Núcleo) e 2 (Argila): peças de componente que viram um celular conforme o scroll.
import * as THREE from 'three';
import { RoundedBoxGeometry } from './RoundedBoxGeometry.js';
import { RoomEnvironment } from './RoomEnvironment.js';
import { scrollState } from './shell.js';
import { makePhone } from './phone.js';

const clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v));
const ss = (a, b, v) => { const t = clamp((v - a) / (b - a)); return t * t * (3 - 2 * t); };
const bump = (s, c, w = .7) => ss(c - w, c, s) * (1 - ss(c, c + w, s));
const lerp = (a, b, t) => a + (b - a) * t;

export function run(cfg) {
  const canvas = document.querySelector('canvas.stage');
  const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, preserveDrawingBuffer: true });
  renderer.setPixelRatio(Math.min(devicePixelRatio, 2));
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = cfg.exposure ?? 1;
  renderer.shadowMap.enabled = !!cfg.shadows;
  renderer.shadowMap.type = THREE.PCFSoftShadowMap;

  const scene = new THREE.Scene();
  scene.background = new THREE.Color(cfg.bg);
  scene.fog = new THREE.Fog(cfg.bg, 14, 30);
  const pm = new THREE.PMREMGenerator(renderer);
  scene.environment = pm.fromScene(new RoomEnvironment(), .04).texture;
  scene.environmentIntensity = cfg.envI ?? 1;

  const cam = new THREE.PerspectiveCamera(32, 1, .1, 100);
  scene.add(new THREE.HemisphereLight(cfg.sky ?? 0xffffff, cfg.ground ?? 0x222222, cfg.hemi ?? .4));
  const key = new THREE.DirectionalLight(0xffffff, cfg.key ?? 1.6);
  key.position.set(5, 9, 7);
  key.castShadow = true;
  key.shadow.mapSize.set(2048, 2048);
  Object.assign(key.shadow.camera, { left: -9, right: 9, top: 9, bottom: -9 });
  key.shadow.radius = 6;
  scene.add(key);
  if (cfg.rim) { const r = new THREE.PointLight(cfg.rim, 40, 20); r.position.set(-5, 2, -4); scene.add(r); }

  if (cfg.shadows) {
    const g = new THREE.Mesh(new THREE.PlaneGeometry(80, 80), new THREE.ShadowMaterial({ opacity: cfg.shadowOpacity ?? .16 }));
    g.rotation.x = -Math.PI / 2; g.position.y = -4.6; g.receiveShadow = true; scene.add(g);
  }

  const mat = (m) => new THREE.MeshPhysicalMaterial({ roughness: .4, metalness: 0, clearcoat: 0, ...m });

  // Celular
  const world = new THREE.Group(); scene.add(world);
  const phone = new THREE.Group(); world.add(phone);
  let body, screen;
  if (cfg.realPhone) {
    body = makePhone({ frame: cfg.frame, back: cfg.back, screen: mat(cfg.screen) });
    screen = body.userData.parts.screen; phone.add(body);
  } else {
    body = new THREE.Mesh(new RoundedBoxGeometry(3.3, 6.5, .42, 8, .5), mat(cfg.body));
    body.castShadow = body.receiveShadow = true; phone.add(body);
    screen = new THREE.Mesh(new RoundedBoxGeometry(3.04, 6.22, .04, 4, .02), mat(cfg.screen));
    screen.position.z = .21; phone.add(screen);
  }

  // Layout dos componentes na tela (col, row, w, h) numa grade 4x8
  const L = [[0,0,4,2],[0,2,2,2],[2,2,1,1],[3,2,1,1],[2,3,2,1],[0,4,1,1],[1,4,1,1],[2,4,1,1],[3,4,1,1],[0,5,4,1],[0,6,3,1],[3,6,1,1],[0,7,2,1],[2,7,2,1]];
  const P = .7, G = .1, D = .16;
  const x0 = -(4 * P - G) / 2, y0 = (8 * P - G) / 2;
  const rnd = mulberry(7);
  const tiles = L.map(([c, r, w, h], i) => {
    const W = w * P - G, H = h * P - G;
    const m = new THREE.Mesh(new RoundedBoxGeometry(W, H, D, 5, Math.min(W, H) * .22), mat(cfg.tile(i)));
    m.castShadow = m.receiveShadow = true;
    const home = new THREE.Vector3(x0 + c * P + W / 2, y0 - r * P - H / 2, .3);
    const away = new THREE.Vector3((rnd() - .42) * 13, (rnd() - .5) * 8, (rnd() - .5) * 6 - 1);
    const rot = new THREE.Euler(rnd() * 6, rnd() * 6, rnd() * 6);
    phone.add(m);
    return { m, home, away, rot, r, i, spin: (rnd() - .5) * .6 };
  });

  // Peças extras que flutuam em volta (botões, switches, anéis, esferas)
  const extraGeo = [
    new THREE.CapsuleGeometry(.22, .7, 8, 24), new THREE.SphereGeometry(.32, 48, 32),
    new THREE.TorusGeometry(.34, .11, 24, 64), new THREE.CylinderGeometry(.36, .36, .14, 48),
    new RoundedBoxGeometry(.9, .45, .45, 5, .22)
  ];
  const extras = Array.from({ length: cfg.extras ?? 18 }, (_, i) => {
    const m = new THREE.Mesh(extraGeo[i % extraGeo.length], mat(cfg.extra(i)));
    m.castShadow = true;
    const a = rnd() * Math.PI * 2, rad = 3.4 + rnd() * 2.4;
    const o = { m, a, rad, y: (rnd() - .5) * 6, sp: .08 + rnd() * .12, away: new THREE.Vector3((rnd() - .38) * 16, (rnd() - .5) * 10, (rnd() - .5) * 8 - 2), ph: rnd() * 6 };
    world.add(m); return o;
  });

  // Fantasma do Morphix: segunda versão do celular, só contorno
  const ghost = new THREE.Group(); world.add(ghost);
  const gMat = new THREE.MeshBasicMaterial({ color: cfg.accent, wireframe: false, transparent: true, opacity: 0 });
  const gEdges = new THREE.LineSegments(new THREE.EdgesGeometry(new RoundedBoxGeometry(3.3, 6.5, .42, 2, .5), 20), new THREE.LineBasicMaterial({ color: cfg.accent, transparent: true, opacity: 0 }));
  ghost.add(gEdges);
  const gTiles = L.map(([c, r, w, h], i) => {
    const W = w * P - G, H = h * P - G;
    const e = new THREE.LineSegments(new THREE.EdgesGeometry(new RoundedBoxGeometry(W, H, D, 2, Math.min(W, H) * .22), 30), new THREE.LineBasicMaterial({ color: cfg.accent, transparent: true, opacity: 0 }));
    const changed = [1, 4, 9, 12].includes(i);
    e.position.set(x0 + c * P + W / 2 + (changed ? .18 : 0), y0 - r * P - H / 2 - (changed ? .12 : 0), .3);
    ghost.add(e); return { e, changed };
  });
  const scanMat = new THREE.MeshBasicMaterial({ color: cfg.accent, transparent: true, opacity: 0, side: THREE.DoubleSide });
  const scan = new THREE.Mesh(new THREE.PlaneGeometry(.03, 8), scanMat); world.add(scan);

  const mouse = { x: 0, y: 0, tx: 0, ty: 0 };
  addEventListener('pointermove', e => { mouse.tx = e.clientX / innerWidth - .5; mouse.ty = e.clientY / innerHeight - .5; });

  function resize() {
    const w = innerWidth, h = innerHeight;
    renderer.setSize(w, h, false); cam.aspect = w / h; cam.updateProjectionMatrix();
  }
  addEventListener('resize', resize); resize();

  const v = new THREE.Vector3(), q = new THREE.Quaternion(), qa = new THREE.Quaternion(), qh = new THREE.Quaternion();
  const clock = new THREE.Clock();
  let s = 0;
  function frame() {
    const t = clock.getElapsedTime();
    const target = scrollState.s;
    s = scrollState.reduced ? target : lerp(s, target, .07);
    mouse.x = lerp(mouse.x, mouse.tx, .05); mouse.y = lerp(mouse.y, mouse.ty, .05);
    const mobile = innerWidth < 760;

    // montagem: 0 caos → 1 montado; desmonta no contato
    const a = ss(.1, 1.05, s) * (1 - ss(3.4, 4, s) * .85);
    const pulse = bump(s, 2, .8), diff = bump(s, 3, .75);

    world.position.x = mobile ? 0 : 3.3 - diff * 1.2 + ss(3.4, 4, s) * .6;
    world.position.y = mobile ? 3.2 : 0;
    phone.rotation.y = lerp(-3.4, -.32, ss(.25, 1.1, s)) + pulse * .32 + Math.sin(t * .3) * .06 + mouse.x * .3 + diff * .05;
    phone.rotation.x = lerp(.3, .06, a) - pulse * .02 + mouse.y * .15;
    phone.rotation.z = lerp(.2, .04, a) - pulse * .04;
    const out = 1 - ss(3.35, 3.9, s);
    body.scale.setScalar(Math.max(.001, ss(.35, 1, s) * out));
    screen.scale.setScalar(Math.max(.001, ss(.45, 1, s) * out));
    screen.material.emissiveIntensity = (cfg.screen.emissiveIntensity ?? 0) * (1 + pulse * 2);

    tiles.forEach(o => {
      const k = ss(o.i * .035, o.i * .035 + .55, a);
      v.copy(o.away).lerp(o.home, k);
      v.z += Math.sin(t * 2.6 - o.r * .55) * .16 * pulse + (1 - k) * Math.sin(t + o.i) * .3;
      v.y += (1 - k) * Math.sin(t * .7 + o.i) * .25;
      o.m.position.copy(v);
      qa.setFromEuler(new THREE.Euler(o.rot.x + t * o.spin, o.rot.y + t * o.spin, o.rot.z));
      qh.identity();
      o.m.quaternion.copy(qa).slerp(qh, k);
      const em = o.m.material.emissiveIntensity0 ??= o.m.material.emissiveIntensity;
      o.m.material.emissiveIntensity = em + pulse * Math.max(0, Math.sin(t * 2.6 - o.r * .55)) * (cfg.pulseGlow ?? .6);
    });

    extras.forEach((o, i) => {
      const ang = o.a + t * o.sp;
      v.set(Math.cos(ang) * o.rad, o.y + Math.sin(t * .8 + o.ph) * .3, Math.sin(ang) * o.rad * .6 - 1);
      const k = ss(.2, 1.2, s) * (1 - ss(3.3, 4, s));
      o.m.position.copy(o.away).lerp(v, k);
      o.m.position.y += Math.sin(t * .9 + o.ph) * .4 * (1 - k);
      o.m.rotation.set(t * .4 + o.ph, t * .3 + i, o.ph);
      o.m.scale.setScalar(1 - diff * .6);
    });

    ghost.position.set(3.6 * diff, 0, -.2);
    ghost.rotation.copy(phone.rotation);
    gEdges.material.opacity = diff * .9;
    gTiles.forEach(g => { g.e.material.opacity = diff * (g.changed ? (.6 + .4 * Math.sin(t * 6)) : .35); });
    scan.position.set(lerp(-1.8, 5.4, (Math.sin(t * 1.2) + 1) / 2), 0, .6);
    scanMat.opacity = diff * .8;

    const camZ = lerp(18.5, 16, a) + diff * 2.5 + ss(3.4, 4, s) * 1.5 + (mobile ? 9 : 0);
    cam.position.set(mouse.x * -1.2, mouse.y * .8 + .3, camZ);
    cam.lookAt(mobile ? 0 : 1.0, mobile ? 1.2 : 0, 0);
    renderer.render(scene, cam);
    requestAnimationFrame(frame);
  }
  frame();
}

function mulberry(a) { return () => { a |= 0; a = a + 0x6D2B79F5 | 0; let t = Math.imul(a ^ a >>> 15, 1 | a); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; }; }

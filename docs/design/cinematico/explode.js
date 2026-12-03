// Direção 4 (Explodido): o celular se desmonta em camadas como numa vista explodida de engenharia.
import * as THREE from 'three';
import { RoundedBoxGeometry } from './RoundedBoxGeometry.js';
import { RoomEnvironment } from './RoomEnvironment.js';
import { scrollState } from './shell.js';
import { makePhone, makeUI, PW, PH } from './phone.js';

const clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v));
const ss = (a, b, v) => { const t = clamp((v - a) / (b - a)); return t * t * (3 - 2 * t); };
const bump = (s, c, w = .7) => ss(c - w, c, s) * (1 - ss(c, c + w, s));
const lerp = (a, b, t) => a + (b - a) * t;

function labelTex(lines, { w = 512, h = 512, bg = '#16181c', fg = '#c9ccd2', size = 34 } = {}) {
  const c = document.createElement('canvas'); c.width = w; c.height = h; const g = c.getContext('2d');
  g.fillStyle = bg; g.fillRect(0, 0, w, h); g.fillStyle = fg; g.font = `500 ${size}px ui-monospace,monospace`;
  lines.forEach((l, i) => g.fillText(l, 40, 80 + i * size * 1.5));
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; return t;
}
function boardTex(accent) {
  const c = document.createElement('canvas'); c.width = 1024; c.height = 2048; const g = c.getContext('2d');
  g.fillStyle = '#0e1411'; g.fillRect(0, 0, 1024, 2048);
  let s = 11; const r = () => (s = s * 16807 % 2147483647) / 2147483647;
  g.lineWidth = 5; g.strokeStyle = '#b8864f'; g.globalAlpha = .55;
  for (let i = 0; i < 150; i++) {
    let x = 512 + (r() - .5) * 300, y = 700 + (r() - .5) * 300; g.beginPath(); g.moveTo(x, y);
    for (let k = 0; k < 4; k++) { if (k % 2) x += (r() - .5) * 700; else y += (r() - .5) * 1100; g.lineTo(x, y); }
    g.stroke(); g.beginPath(); g.arc(x, y, 7, 0, 7); g.fillStyle = '#d9a46a'; g.fill();
  }
  g.globalAlpha = 1; return new THREE.CanvasTexture(c);
}

export function run(cfg) {
  const canvas = document.querySelector('canvas.stage');
  const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, preserveDrawingBuffer: true });
  renderer.setPixelRatio(Math.min(devicePixelRatio, 2));
  renderer.toneMapping = THREE.ACESFilmicToneMapping; renderer.shadowMap.enabled = true; renderer.shadowMap.type = THREE.PCFSoftShadowMap;
  const scene = new THREE.Scene(); scene.background = new THREE.Color(cfg.bg);
  const pm = new THREE.PMREMGenerator(renderer); scene.environment = pm.fromScene(new RoomEnvironment(), .03).texture;
  const cam = new THREE.PerspectiveCamera(30, 1, .1, 100);
  const key = new THREE.DirectionalLight(0xffffff, 2.2); key.position.set(4, 10, 6); key.castShadow = true;
  key.shadow.mapSize.set(2048, 2048); Object.assign(key.shadow.camera, { left: -8, right: 8, top: 8, bottom: -8 }); key.shadow.radius = 8;
  scene.add(key, new THREE.HemisphereLight(0xffffff, 0x9a9ca2, .7));
  const floor = new THREE.Mesh(new THREE.PlaneGeometry(80, 80), new THREE.ShadowMaterial({ opacity: .12 }));
  floor.rotation.x = -Math.PI / 2; floor.position.y = -5; floor.receiveShadow = true; scene.add(floor);

  const ui = makeUI({ accent: cfg.accent });
  const screenMat = new THREE.MeshBasicMaterial({ map: ui.tex, toneMapped: false });
  const phone = makePhone({ screen: screenMat, frame: { color: '#c9cbd0', metalness: 1, roughness: .22 }, back: { color: '#d8d9dc', roughness: .35, clearcoat: 1 } });
  const P = phone.userData.parts;
  const world = new THREE.Group(); world.add(phone); scene.add(world);
  const M = o => new THREE.MeshPhysicalMaterial(o);

  // camadas internas
  const battery = new THREE.Mesh(new RoundedBoxGeometry(PW - .7, PH * .46, .16, 6, .12), M({ map: labelTex(['Li-ion', '4.422 mAh', '3,87 V', '', 'arquitetura', 'eficiente'], { bg: '#1b1d22', fg: '#9ea3ab' }), roughness: .5, clearcoat: .6 }));
  battery.position.set(0, -.95, 0);
  const board = new THREE.Group();
  const pcb = new THREE.Mesh(new RoundedBoxGeometry(PW - .5, PH - .6, .06, 6, .3), M({ map: boardTex(cfg.accent), roughness: .55 }));
  board.add(pcb);
  const chipMat = M({ color: '#1d1f24', roughness: .35, clearcoat: 1 });
  const glow = [];
  [[0, 1.35, 1.2, 1.2, 'SOMA'], [-.75, 2.55, .7, .45, 'MEM'], [.75, 2.55, .7, .45, 'NET'], [-.85, .1, .55, .55, 'UI'], [.85, .1, .55, .55, 'DATA'], [0, -2.4, 1.6, .5, 'IO']].forEach(([x, y, w, h, n]) => {
    const chip = new THREE.Mesh(new RoundedBoxGeometry(w, h, .14, 4, .05), [chipMat, chipMat, chipMat, chipMat, M({ map: labelTex([n], { w: 256, h: 256, bg: '#1d1f24', fg: '#e8e9ec', size: 60 }), roughness: .35, clearcoat: 1 }), chipMat]);
    chip.position.set(x, y, .1); board.add(chip);
    const halo = new THREE.Mesh(new THREE.PlaneGeometry(w + .25, h + .25), new THREE.MeshBasicMaterial({ color: cfg.accent, transparent: true, opacity: 0, toneMapped: false }));
    halo.position.set(x, y, .035); board.add(halo); glow.push(halo);
  });
  const display = new THREE.Mesh(new RoundedBoxGeometry(PW - .2, PH - .2, .05, 6, .42), M({ color: '#0b0c0e', roughness: .3 }));
  const layers = [
    { o: P.back, z: -3.1 }, { o: P.camera, z: -3.1 }, { o: battery, z: -1.9 }, { o: board, z: -.75 },
    { o: display, z: .55 }, { o: P.screen, z: .58 }, { o: P.glass, z: 1.6 }, { o: P.island, z: 1.62 }
  ];
  [battery, board, display].forEach(o => { phone.add(o); o.traverse(m => { if (m.isMesh) m.castShadow = true; }); });
  layers.forEach(l => l.base = l.o.position.z);
  P.glass.material = M({ color: '#ffffff', roughness: .02, transmission: 1, thickness: .1, ior: 1.5, transparent: true, opacity: .3 });

  const mouse = { x: 0, y: 0, tx: 0, ty: 0 };
  addEventListener('pointermove', e => { mouse.tx = e.clientX / innerWidth - .5; mouse.ty = e.clientY / innerHeight - .5; });
  const resize = () => { renderer.setSize(innerWidth, innerHeight, false); cam.aspect = innerWidth / innerHeight; cam.updateProjectionMatrix(); };
  addEventListener('resize', resize); resize();

  const clock = new THREE.Clock(); let s = 0, f = 0;
  function frame() {
    const t = clock.getElapsedTime();
    s = scrollState.reduced ? scrollState.s : lerp(s, scrollState.s, .06);
    mouse.x = lerp(mouse.x, mouse.tx, .05); mouse.y = lerp(mouse.y, mouse.ty, .05);
    if (++f % 2 === 0) ui.draw(t);
    const mobile = innerWidth < 760;
    const ex = ss(.4, 1.1, s) * (1 - ss(3.3, 3.95, s));
    const arch = bump(s, 2, .7), uiFocus = bump(s, 3, .7);
    layers.forEach(l => {
      let z = l.base + l.z * ex * 1.25;
      if (l.o === P.screen || l.o === display) z += uiFocus * 2.2;
      if (l.o === board) z += arch * .3;
      l.o.position.z = z;
    });
    glow.forEach((h, i) => h.material.opacity = arch * (.35 + .35 * Math.sin(t * 3 - i)));
    const fade = 1 - uiFocus * .8;
    [P.back, battery, P.frame].forEach(o => o.traverse(m => { if (m.isMesh) { m.material.transparent = true; m.material.opacity = fade; } }));
    const iso = ex;
    phone.rotation.set(lerp(.05, -.62, iso) + mouse.y * .15, lerp(-.35 + Math.sin(t * .4) * .15, .78, iso) - uiFocus * .55 + mouse.x * .35 + ss(3.4, 4, s) * 2.6, lerp(0, .32, iso) - uiFocus * .25);
    world.position.set(mobile ? 0 : 2.9 - (s > 1.5 && s < 2.5 ? 0 : 0), mobile ? 3 : 0, 0);
    if (!mobile && s > 2.5 && s < 3.5) world.position.x = lerp(2.9, -2.9, bump(s, 3, .7));
    cam.position.set(-mouse.x * .8, .6 - mouse.y * .5, (mobile ? 30 : 19) + ex * 3 - uiFocus * 2);
    cam.lookAt(0, mobile ? 1.5 : 0, 0);
    renderer.render(scene, cam);
    requestAnimationFrame(frame);
  }
  frame();
}

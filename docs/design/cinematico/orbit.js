// Direção 6 (Órbita): ícones de apps orbitam o celular, pousam na tela inicial e viram uma vitrine.
import * as THREE from 'three';
import { RoundedBoxGeometry } from './RoundedBoxGeometry.js';
import { RoomEnvironment } from './RoomEnvironment.js';
import { scrollState } from './shell.js';
import { makePhone, makeUI } from './phone.js';

const clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v));
const ss = (a, b, v) => { const t = clamp((v - a) / (b - a)); return t * t * (3 - 2 * t); };
const bump = (s, c, w = .7) => ss(c - w, c, s) * (1 - ss(c, c + w, s));
const lerp = (a, b, t) => a + (b - a) * t;

const PAL = [['#FF5A36', '#FF9A3C'], ['#1F6BFF', '#47B5FF'], ['#12B76A', '#7BE07F'], ['#111214', '#3B3F47'], ['#FFC21A', '#FFE36E'], ['#E8EAEE', '#FFFFFF'], ['#7A5CFF', '#B59CFF'], ['#00A3A3', '#4FE0C8']];
function iconTex(i) {
  const c = document.createElement('canvas'); c.width = c.height = 256; const g = c.getContext('2d');
  const [a, b] = PAL[i % PAL.length]; const gr = g.createLinearGradient(0, 0, 256, 256); gr.addColorStop(0, b); gr.addColorStop(1, a);
  g.fillStyle = gr; g.fillRect(0, 0, 256, 256);
  const fg = i % PAL.length === 5 ? '#111214' : '#ffffff'; g.fillStyle = fg; g.strokeStyle = fg; g.lineWidth = 18; g.lineCap = 'round';
  const k = i % 6;
  if (k === 0) { g.beginPath(); g.arc(128, 128, 56, 0, 7); g.stroke(); }
  else if (k === 1) { [60, 110, 160].forEach((x, j) => { g.fillRect(x, 170 - j * 40, 30, 40 + j * 40); }); }
  else if (k === 2) { g.beginPath(); g.moveTo(70, 150); g.lineTo(110, 110); g.lineTo(140, 140); g.lineTo(190, 80); g.stroke(); }
  else if (k === 3) { g.beginPath(); g.roundRect(72, 72, 112, 112, 26); g.stroke(); }
  else if (k === 4) { g.beginPath(); g.moveTo(128, 64); g.lineTo(192, 180); g.lineTo(64, 180); g.closePath(); g.fill(); }
  else { g.beginPath(); g.arc(100, 128, 26, 0, 7); g.arc(160, 128, 26, 0, 7); g.fill(); }
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; return t;
}

export function run(cfg) {
  const canvas = document.querySelector('canvas.stage');
  const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, preserveDrawingBuffer: true });
  renderer.setPixelRatio(Math.min(devicePixelRatio, 2));
  renderer.toneMapping = THREE.ACESFilmicToneMapping; renderer.shadowMap.enabled = true; renderer.shadowMap.type = THREE.PCFSoftShadowMap;
  const scene = new THREE.Scene(); scene.background = new THREE.Color(cfg.bg);
  const pm = new THREE.PMREMGenerator(renderer); scene.environment = pm.fromScene(new RoomEnvironment(), .03).texture; scene.environmentIntensity = .8;
  const cam = new THREE.PerspectiveCamera(30, 1, .1, 120);
  const key = new THREE.DirectionalLight(0xffffff, 2); key.position.set(3, 10, 8); key.castShadow = true;
  key.shadow.mapSize.set(2048, 2048); Object.assign(key.shadow.camera, { left: -12, right: 12, top: 12, bottom: -12 }); key.shadow.radius = 10;
  scene.add(key, new THREE.HemisphereLight(0xffffff, 0xcfcfcf, .8));
  const floor = new THREE.Mesh(new THREE.PlaneGeometry(100, 100), new THREE.ShadowMaterial({ opacity: .1 }));
  floor.rotation.x = -Math.PI / 2; floor.position.y = -5.2; floor.receiveShadow = true; scene.add(floor);

  const ui = makeUI({ accent: cfg.accent, bg: '#f7f7f5', ink: '#111214', muted: '#8b8f96', card: '#ebebe8' });
  const scrMat = new THREE.MeshBasicMaterial({ map: ui.tex, toneMapped: false });
  const phone = makePhone({ screen: scrMat, frame: { color: '#d4d5d8', metalness: 1, roughness: .2 }, back: { color: '#eeeeec', roughness: .3, clearcoat: 1 } });
  const world = new THREE.Group(); world.add(phone); scene.add(world);

  const geo = new RoundedBoxGeometry(.9, .9, .22, 6, .24);
  const icons = Array.from({ length: 24 }, (_, i) => {
    const m = new THREE.Mesh(geo, new THREE.MeshPhysicalMaterial({ map: iconTex(i), roughness: .25, clearcoat: 1, clearcoatRoughness: .1 }));
    m.castShadow = true; world.add(m);
    let sd = i * 97 + 13; const r = () => (sd = sd * 16807 % 2147483647) / 2147483647;
    return { m, i, ring: i % 3, a: i / 24 * Math.PI * 2 * 3, far: new THREE.Vector3((r() - .25) * 22, (r() - .5) * 14, -r() * 18 - 2), rot: new THREE.Euler(r() * 6, r() * 6, r() * 6),
      home: new THREE.Vector3(-1.05 + (i % 4) * .7, 2.25 - Math.floor(i / 4) * .82, .3), wall: new THREE.Vector3(((i % 8) - 3.5) * 1.05 + .6, (Math.floor(i / 8) - 1) * 1.35, -2.4) };
  });

  const mouse = { x: 0, y: 0, tx: 0, ty: 0 };
  addEventListener('pointermove', e => { mouse.tx = e.clientX / innerWidth - .5; mouse.ty = e.clientY / innerHeight - .5; });
  const resize = () => { renderer.setSize(innerWidth, innerHeight, false); cam.aspect = innerWidth / innerHeight; cam.updateProjectionMatrix(); };
  addEventListener('resize', resize); resize();

  const v = new THREE.Vector3(), o = new THREE.Vector3(), q0 = new THREE.Quaternion(), q1 = new THREE.Quaternion(), e = new THREE.Euler();
  const clock = new THREE.Clock(); let s = 0, f = 0;
  function frame() {
    const t = clock.getElapsedTime();
    s = scrollState.reduced ? scrollState.s : lerp(s, scrollState.s, .06);
    mouse.x = lerp(mouse.x, mouse.tx, .05); mouse.y = lerp(mouse.y, mouse.ty, .05);
    const mobile = innerWidth < 760;
    const orb = ss(.2, 1, s) * (1 - ss(1.3, 1.9, s)) + ss(3.3, 4, s);
    const home = ss(1.3, 2, s) * (1 - ss(2.4, 2.9, s));
    const wall = ss(2.4, 3, s) * (1 - ss(3.3, 3.9, s));
    if (++f % 2 === 0) ui.draw(t, home > .45);
    const farK = 1 - ss(0, .9, s);
    icons.forEach(c => {
      const rr = [3.2, 4.4, 5.6][c.ring] * (s > 3.2 ? 1.25 : 1), tilt = [.35, -.25, .12][c.ring];
      const a = c.a + t * (.35 - c.ring * .08);
      o.set(Math.cos(a) * rr, Math.sin(a) * rr * Math.sin(tilt) * 1.6, Math.sin(a) * rr * .7);
      v.copy(c.far).multiplyScalar(farK).add(o.clone().multiplyScalar(1 - farK));
      v.lerp(o, orb * (1 - farK));
      const h = ss(c.i * .015, c.i * .015 + .6, home);
      v.lerp(c.home, h);
      const w = wall;
      const wy = ((c.wall.y + t * .5 + 10) % 4.05) - 2;
      v.lerp(new THREE.Vector3(c.wall.x, wy * 1.6, c.wall.z), w);
      c.m.position.copy(v);
      e.set(c.rot.x + t * .3, c.rot.y + t * .25, c.rot.z); q0.setFromEuler(e);
      q1.identity(); c.m.quaternion.copy(q0).slerp(q1, Math.max(h, w, orb * .6));
      c.m.scale.setScalar(lerp(1, .62, h));
    });
    phone.rotation.set(.08 + mouse.y * .15, -.45 * (1 - home) + Math.sin(t * .4) * .12 * (1 - home) + mouse.x * .3 + ss(3.4, 4, s) * -.2, .05 * (1 - home));
    phone.position.y = Math.sin(t * .8) * .08;
    world.position.set(mobile ? 0 : 2.9, mobile ? 3 : 0, 0);
    cam.position.set(-mouse.x, .5 - mouse.y * .6, (mobile ? 34 : 21) - home * 4 + wall * 1);
    cam.lookAt(mobile ? 0 : .6, mobile ? 1.6 : 0, 0);
    renderer.render(scene, cam);
    requestAnimationFrame(frame);
  }
  frame();
}

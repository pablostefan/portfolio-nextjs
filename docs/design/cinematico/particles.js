// Direção 5 (Sinal): milhares de partículas que viram código, um celular, um fluxo de dados e um "oi".
import * as THREE from 'three';
import { scrollState } from './shell.js';

const clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v));
const ss = (a, b, v) => { const t = clamp((v - a) / (b - a)); return t * t * (3 - 2 * t); };
const lerp = (a, b, t) => a + (b - a) * t;

const N = 26000;
let seed = 3; const rnd = () => (seed = seed * 16807 % 2147483647) / 2147483647;
const gauss = () => { let u = 0; for (let i = 0; i < 4; i++) u += rnd(); return u / 2 - 1; };

function fromText(txt, w, font) {
  const c = document.createElement('canvas'); c.width = 1200; c.height = 500; const g = c.getContext('2d');
  g.fillStyle = '#fff'; g.font = font; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(txt, 600, 260);
  const d = g.getImageData(0, 0, 1200, 500).data, pts = [];
  for (let y = 0; y < 500; y += 3) for (let x = 0; x < 1200; x += 3) if (d[(y * 1200 + x) * 4] > 128) pts.push([x, y]);
  const out = new Float32Array(N * 3);
  for (let i = 0; i < N; i++) { const p = pts[Math.floor(rnd() * pts.length)]; out[i * 3] = (p[0] - 600) / 1200 * w + (rnd() - .5) * .03; out[i * 3 + 1] = -(p[1] - 260) / 1200 * w + (rnd() - .5) * .03; out[i * 3 + 2] = (rnd() - .5) * .5; }
  return out;
}
function galaxy() {
  const o = new Float32Array(N * 3);
  for (let i = 0; i < N; i++) { const arm = i % 3, r = Math.pow(rnd(), .6) * 7, a = arm * 2.094 + r * .55 + gauss() * .35;
    o[i * 3] = Math.cos(a) * r; o[i * 3 + 1] = gauss() * .35 * (1.2 - r / 7) + Math.sin(a) * r * .32; o[i * 3 + 2] = Math.sin(a) * r * .9; }
  return o;
}
function phone() {
  const o = new Float32Array(N * 3), W = 3.2, H = 6.4, R = .55;
  for (let i = 0; i < N; i++) {
    let x, y, z = 0;
    if (i % 3 === 0) { // contorno
      const per = rnd(); const t = per * 4;
      if (t < 1) { x = -W / 2 + W * t; y = H / 2; } else if (t < 2) { x = W / 2; y = H / 2 - H * (t - 1); } else if (t < 3) { x = W / 2 - W * (t - 2); y = -H / 2; } else { x = -W / 2; y = -H / 2 + H * (t - 3); }
      const cx = clamp(x, -W / 2 + R, W / 2 - R), cy = clamp(y, -H / 2 + R, H / 2 - R), dx = x - cx, dy = y - cy, l = Math.hypot(dx, dy);
      if (l > R) { x = cx + dx / l * R; y = cy + dy / l * R; } z = (rnd() - .5) * .3;
    } else { // pixels da tela em grade + cartões
      const gx = Math.floor(rnd() * 26), gy = Math.floor(rnd() * 54); x = -1.35 + gx * .108; y = 2.85 - gy * .108;
      const card = (gy > 8 && gy < 18) || (gy > 22 && gy < 28 && gx < 12) || (gy > 22 && gy < 28 && gx > 13) || (gy > 31 && gy < 36) || (gy > 39 && gy < 44);
      z = card ? .25 : -.05; if (!card && rnd() < .55) { x += (rnd() - .5) * 8; y += (rnd() - .5) * 8; z = -3 - rnd() * 4; }
    }
    o[i * 3] = x; o[i * 3 + 1] = y; o[i * 3 + 2] = z;
  }
  return o;
}
function wave() {
  const o = new Float32Array(N * 3); const cols = 220;
  for (let i = 0; i < N; i++) { o[i * 3] = ((i % cols) / cols - .5) * 16; o[i * 3 + 2] = (Math.floor(i / cols) / (N / cols) - .5) * 12; o[i * 3 + 1] = 0; }
  return o;
}

export function run(cfg) {
  const canvas = document.querySelector('canvas.stage');
  const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, preserveDrawingBuffer: true });
  renderer.setPixelRatio(Math.min(devicePixelRatio, 2));
  const scene = new THREE.Scene(); scene.background = new THREE.Color(cfg.bg);
  const cam = new THREE.PerspectiveCamera(40, 1, .1, 100);

  const T = [galaxy(), fromText('</>', 9, '700 400px ui-monospace,monospace'), phone(), wave(), fromText('oi.', 8, 'italic 400 380px Georgia,serif')];
  const geo = new THREE.BufferGeometry();
  const pos = new Float32Array(N * 3), col = new Float32Array(N * 3), del = new Float32Array(N);
  const c1 = new THREE.Color(cfg.c1), c2 = new THREE.Color(cfg.c2), tmp = new THREE.Color();
  for (let i = 0; i < N; i++) { del[i] = rnd(); tmp.copy(c1).lerp(c2, rnd() < .14 ? 1 : rnd() * .15); col.set([tmp.r, tmp.g, tmp.b], i * 3); }
  pos.set(T[0]);
  geo.setAttribute('position', new THREE.BufferAttribute(pos, 3)); geo.setAttribute('color', new THREE.BufferAttribute(col, 3));
  const dot = document.createElement('canvas'); dot.width = dot.height = 64; const dg = dot.getContext('2d');
  const rg = dg.createRadialGradient(32, 32, 0, 32, 32, 32); rg.addColorStop(0, 'rgba(255,255,255,1)'); rg.addColorStop(.35, 'rgba(255,255,255,.6)'); rg.addColorStop(1, 'rgba(255,255,255,0)');
  dg.fillStyle = rg; dg.fillRect(0, 0, 64, 64);
  const mat = new THREE.PointsMaterial({ size: .06, map: new THREE.CanvasTexture(dot), vertexColors: true, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, sizeAttenuation: true });
  const pts = new THREE.Points(geo, mat);
  const world = new THREE.Group(); world.add(pts); scene.add(world);

  const mouse = { x: 0, y: 0, tx: 0, ty: 0 };
  addEventListener('pointermove', e => { mouse.tx = e.clientX / innerWidth - .5; mouse.ty = e.clientY / innerHeight - .5; });
  const resize = () => { renderer.setSize(innerWidth, innerHeight, false); cam.aspect = innerWidth / innerHeight; cam.updateProjectionMatrix(); };
  addEventListener('resize', resize); resize();

  const clock = new THREE.Clock(); let s = 0;
  function frame() {
    const t = clock.getElapsedTime();
    s = scrollState.reduced ? scrollState.s : lerp(s, scrollState.s, .05);
    mouse.x = lerp(mouse.x, mouse.tx, .05); mouse.y = lerp(mouse.y, mouse.ty, .05);
    const mobile = innerWidth < 760;
    const a = Math.min(3, Math.floor(s)), fr = s - a;
    const A = T[a], B = T[Math.min(4, a + 1)];
    const wv = Math.max(0, 1 - Math.abs(s - 3) * 1.3);
    for (let i = 0; i < N; i++) {
      const k = ss(del[i] * .45, del[i] * .45 + .55, fr), j = i * 3;
      let ax = A[j], ay = A[j + 1], az = A[j + 2], bx = B[j], by = B[j + 1], bz = B[j + 2];
      if (a === 3) ay = Math.sin(ax * .7 + t * 1.6) * .6 + Math.cos(az * .9 + t) * .45;
      if (a + 1 === 3) by = Math.sin(bx * .7 + t * 1.6) * .6 + Math.cos(bz * .9 + t) * .45;
      const sw = Math.sin(t * .6 + del[i] * 30) * .04;
      pos[j] = lerp(ax, bx, k) + sw; pos[j + 1] = lerp(ay, by, k) + sw; pos[j + 2] = lerp(az, bz, k);
    }
    geo.attributes.position.needsUpdate = true;
    world.rotation.y = (s < .6 ? t * .06 : 0) * (1 - ss(.3, .9, s)) + mouse.x * .4 + bump2(s, 2) * Math.sin(t * .5) * .35;
    world.rotation.x = s < .6 ? .95 * (1 - ss(.3, .9, s)) : wv * .55 + mouse.y * .2;
    world.position.x = mobile ? 0 : 2.5 * (1 - wv);
    world.position.y = mobile ? 2.6 : 0;
    cam.position.set(-mouse.x * 1.2, .3 - mouse.y, (mobile ? 22 : 13) + wv * 2);
    cam.lookAt(0, mobile ? 1.5 : 0, 0);
    renderer.render(scene, cam);
    requestAnimationFrame(frame);
  }
  const bump2 = (s, c) => Math.max(0, 1 - Math.abs(s - c) * 1.4);
  frame();
}

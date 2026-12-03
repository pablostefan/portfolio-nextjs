// Direção 7 (Silício): voo sobre uma placa, sinais correndo nas trilhas e um chip que abre e mostra os núcleos.
import * as THREE from 'three';
import { RoundedBoxGeometry } from './RoundedBoxGeometry.js';
import { RoomEnvironment } from './RoomEnvironment.js';
import { scrollState } from './shell.js';

const clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v));
const ss = (a, b, v) => { const t = clamp((v - a) / (b - a)); return t * t * (3 - 2 * t); };
const bump = (s, c, w = .7) => ss(c - w, c, s) * (1 - ss(c, c + w, s));
const lerp = (a, b, t) => a + (b - a) * t;
let sd = 5; const rnd = () => (sd = sd * 16807 % 2147483647) / 2147483647;

function label(txt, sub, w = 512, h = 512) {
  const c = document.createElement('canvas'); c.width = w; c.height = h; const g = c.getContext('2d');
  g.fillStyle = '#121315'; g.fillRect(0, 0, w, h); g.fillStyle = '#d7d9dd'; g.font = `600 ${w * .16}px ui-monospace,monospace`; g.fillText(txt, w * .1, h * .42);
  g.fillStyle = '#6d727a'; g.font = `400 ${w * .06}px ui-monospace,monospace`; (sub || []).forEach((l, i) => g.fillText(l, w * .1, h * .6 + i * w * .08));
  g.beginPath(); g.arc(w * .86, h * .86, w * .03, 0, 7); g.fillStyle = '#6d727a'; g.fill();
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; return t;
}

export function run(cfg) {
  const canvas = document.querySelector('canvas.stage');
  const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, preserveDrawingBuffer: true });
  renderer.setPixelRatio(Math.min(devicePixelRatio, 2)); renderer.toneMapping = THREE.ACESFilmicToneMapping;
  const scene = new THREE.Scene(); scene.background = new THREE.Color(cfg.bg); scene.fog = new THREE.Fog(cfg.bg, 18, 48);
  const pm = new THREE.PMREMGenerator(renderer); scene.environment = pm.fromScene(new RoomEnvironment(), .04).texture; scene.environmentIntensity = .5;
  const cam = new THREE.PerspectiveCamera(36, 1, .1, 200);
  const key = new THREE.DirectionalLight(0xffffff, 1.4); key.position.set(-6, 12, 4); scene.add(key, new THREE.HemisphereLight(0xffffff, 0x111111, .3));

  const board = new THREE.Mesh(new THREE.PlaneGeometry(90, 90), new THREE.MeshStandardMaterial({ color: '#0b0f0c', roughness: .8, metalness: .2 }));
  board.rotation.x = -Math.PI / 2; scene.add(board);
  const M = o => new THREE.MeshPhysicalMaterial(o);

  // chips
  const chipBody = M({ color: '#151618', roughness: .35, clearcoat: 1 });
  const mk = (w, d, h, x, z, name, sub) => {
    const top = M({ map: label(name, sub), roughness: .4, clearcoat: 1 });
    const m = new THREE.Mesh(new RoundedBoxGeometry(w, h, d, 4, .06), [chipBody, chipBody, top, chipBody, chipBody, chipBody]);
    m.position.set(x, h / 2, z); scene.add(m);
    // pinos
    const pin = new THREE.Mesh(new THREE.BoxGeometry(.05, .04, .2), M({ color: '#c9a36b', metalness: 1, roughness: .3 }));
    const n = Math.floor(w / .18);
    const pins = new THREE.InstancedMesh(pin.geometry, pin.material, n * 2);
    const q = new THREE.Object3D();
    for (let i = 0; i < n; i++) for (const sgn of [-1, 1]) { q.position.set(x - w / 2 + .1 + i * .18, .02, z + sgn * (d / 2 + .08)); q.updateMatrix(); pins.setMatrixAt(i * 2 + (sgn > 0), q.matrix); }
    scene.add(pins); return m;
  };
  const soc = mk(3.2, 3.2, .38, 0, 0, 'SOMA', ['ARQ · MOBILE', '250+ COMP.', 'BR · 2026']);
  [[-6, -3.6, 'MEM', 2.6, 1.3], [6, -3.4, 'NET', 2.2, 1.4], [-6.4, 3.8, 'UI', 1.8, 1.8], [6.2, 4, 'DATA', 2.4, 1.6], [0, 7, 'IO', 4, 1.2], [0, -7.5, 'A11Y', 3, 1.2]].forEach(([x, z, n, w, d]) => mk(w, d, .26, x, z, n, []));
  // núcleos dentro do SoC (aparecem quando a tampa sobe)
  const coreMat = new THREE.MeshBasicMaterial({ color: cfg.signal, toneMapped: false, transparent: true, opacity: 0 });
  const cores = new THREE.InstancedMesh(new THREE.BoxGeometry(.28, .06, .28), coreMat, 64);
  const q = new THREE.Object3D();
  for (let i = 0; i < 64; i++) { q.position.set(-1.26 + (i % 8) * .36, .08, -1.26 + Math.floor(i / 8) * .36); q.updateMatrix(); cores.setMatrixAt(i, q.matrix); }
  scene.add(cores);
  const die = new THREE.Mesh(new THREE.BoxGeometry(3.0, .05, 3.0), M({ color: '#1a1e24', metalness: .8, roughness: .3, iridescence: .6 })); die.position.y = .03; scene.add(die);

  // trilhas em L/Z saindo do SoC
  const copper = new THREE.LineBasicMaterial({ color: '#7a5532', transparent: true, opacity: .9 });
  const paths = [];
  for (let i = 0; i < 90; i++) {
    const side = i % 4, off = (rnd() - .5) * 2.8; let p = [];
    let x = side === 0 ? 1.65 : side === 1 ? -1.65 : off, z = side === 2 ? 1.65 : side === 3 ? -1.65 : off;
    if (side < 2) x += 0; p.push(new THREE.Vector3(x, .012, z));
    const dir = side === 0 ? [1, 0] : side === 1 ? [-1, 0] : side === 2 ? [0, 1] : [0, -1];
    let len = 1 + rnd() * 3; x += dir[0] * len; z += dir[1] * len; p.push(new THREE.Vector3(x, .012, z));
    const turn = (rnd() - .5) * 8; if (dir[0]) z += turn; else x += turn; p.push(new THREE.Vector3(x, .012, z));
    len = 3 + rnd() * 14; x += dir[0] * len; z += dir[1] * len; p.push(new THREE.Vector3(x, .012, z));
    const curve = new THREE.CurvePath(); for (let k = 0; k < p.length - 1; k++) curve.add(new THREE.LineCurve3(p[k], p[k + 1]));
    scene.add(new THREE.Line(new THREE.BufferGeometry().setFromPoints(p), copper));
    const via = new THREE.Mesh(new THREE.CircleGeometry(.09, 16), new THREE.MeshBasicMaterial({ color: '#b98a57' })); via.rotation.x = -Math.PI / 2; via.position.copy(p.at(-1)).setY(.015); scene.add(via);
    paths.push({ curve, sp: .08 + rnd() * .12, ph: rnd() });
  }
  // pulsos
  const pulseGeo = new THREE.SphereGeometry(.07, 10, 8);
  const pulseMat = new THREE.MeshBasicMaterial({ color: cfg.signal, toneMapped: false, transparent: true });
  const pulses = new THREE.InstancedMesh(pulseGeo, pulseMat, paths.length * 3);
  scene.add(pulses);
  const glowTex = (() => { const c = document.createElement('canvas'); c.width = c.height = 64; const g = c.getContext('2d'); const r = g.createRadialGradient(32, 32, 0, 32, 32, 32); r.addColorStop(0, cfg.signal); r.addColorStop(1, 'rgba(0,0,0,0)'); g.fillStyle = r; g.fillRect(0, 0, 64, 64); return new THREE.CanvasTexture(c); })();
  const halo = new THREE.Points(new THREE.BufferGeometry().setAttribute('position', new THREE.BufferAttribute(new Float32Array(paths.length * 9), 3)), new THREE.PointsMaterial({ size: .7, map: glowTex, transparent: true, blending: THREE.AdditiveBlending, depthWrite: false }));
  scene.add(halo);

  const mouse = { x: 0, y: 0, tx: 0, ty: 0 };
  addEventListener('pointermove', e => { mouse.tx = e.clientX / innerWidth - .5; mouse.ty = e.clientY / innerHeight - .5; });
  const resize = () => { renderer.setSize(innerWidth, innerHeight, false); cam.aspect = innerWidth / innerHeight; cam.updateProjectionMatrix(); };
  addEventListener('resize', resize); resize();

  const clock = new THREE.Clock(); let s = 0; const tmp = new THREE.Vector3(), o = new THREE.Object3D();
  const camA = [[0, 26, 14], [3.5, 9, 9], [1.8, 5.2, 4.4], [-9, 3.2, 6], [0, 30, 18]];
  const lookA = [[-5, 0, 0], [-2.6, 0, 0], [-1.2, 0, 0], [-4, 0, -3], [-6, 0, 0]];
  function frame() {
    const t = clock.getElapsedTime();
    s = scrollState.reduced ? scrollState.s : lerp(s, scrollState.s, .05);
    mouse.x = lerp(mouse.x, mouse.tx, .05); mouse.y = lerp(mouse.y, mouse.ty, .05);
    const mobile = innerWidth < 760;
    const i0 = Math.min(3, Math.floor(s)), fr = ss(0, 1, s - i0);
    const A = camA[i0], B = camA[i0 + 1], LA = lookA[i0], LB = lookA[i0 + 1];
    const zoomOut = mobile ? 1.5 : 1;
    cam.position.set(lerp(A[0], B[0], fr) * zoomOut + mouse.x * 2, lerp(A[1], B[1], fr) * zoomOut - mouse.y, lerp(A[2], B[2], fr) * zoomOut);
    const lx = mobile ? 0 : lerp(LA[0], LB[0], fr) * .7, lz = lerp(LA[2], LB[2], fr) + (mobile ? 2.5 : 0);
    cam.lookAt(lx + (mobile ? 0 : 0), 0, lz);
    const open = bump(s, 2, .75);
    soc.position.y = .19 + open * 1.6; soc.rotation.x = -open * .25;
    coreMat.opacity = open;
    for (let i = 0; i < 64; i++) { const k = Math.max(0, Math.sin(t * 3 - (i % 8) * .5 - Math.floor(i / 8) * .3)); o.position.set(-1.26 + (i % 8) * .36, .08 + k * .12 * open, -1.26 + Math.floor(i / 8) * .36); o.scale.set(1, 1 + k * 2, 1); o.updateMatrix(); cores.setMatrixAt(i, o.matrix); }
    cores.instanceMatrix.needsUpdate = true;
    const energy = .25 + ss(.4, 1.2, s) * .75;
    const hp = halo.geometry.attributes.position.array;
    paths.forEach((p, i) => {
      for (let k = 0; k < 3; k++) {
        const u = (p.ph + k / 3 + t * p.sp * (1 + s * .4)) % 1;
        p.curve.getPointAt(u, tmp); o.position.copy(tmp).setY(.06); o.scale.setScalar(energy); o.updateMatrix(); pulses.setMatrixAt(i * 3 + k, o.matrix);
        hp[(i * 3 + k) * 3] = tmp.x; hp[(i * 3 + k) * 3 + 1] = .08; hp[(i * 3 + k) * 3 + 2] = tmp.z;
      }
    });
    pulses.instanceMatrix.needsUpdate = true; halo.geometry.attributes.position.needsUpdate = true;
    halo.material.opacity = energy;
    renderer.render(scene, cam);
    requestAnimationFrame(frame);
  }
  frame();
}

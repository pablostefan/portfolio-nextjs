// Direção 10 (Luz): escultura de madeira com luz por dentro numa sala escura. O relógio mostra a hora real.
import * as THREE from 'three';
import { RoomEnvironment } from './RoomEnvironment.js';
import { scrollState } from './shell.js';

const clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v));
const lerp = (a, b, t) => a + (b - a) * t;

function ribbon(turns, twist, H = 6.2, segU = 260, segV = 14) {
  const pos = [], idx = [], uv = [];
  for (let i = 0; i <= segU; i++) {
    const u = i / segU, th = u * Math.PI * 2 * turns, r = .55 + .45 * Math.sin(Math.PI * u) ** 1.4;
    const cx = Math.cos(th) * r, cz = Math.sin(th) * r, cy = u * H;
    const ph = th + u * Math.PI * twist, w = .42 + .28 * Math.sin(Math.PI * u);
    for (let j = 0; j <= segV; j++) {
      const v = j / segV * 2 - 1;
      pos.push(cx + Math.cos(ph) * v * w * .55, cy + v * w * .5, cz + Math.sin(ph) * v * w * .55); uv.push(u, j / segV);
    }
  }
  for (let i = 0; i < segU; i++) for (let j = 0; j < segV; j++) { const a = i * (segV + 1) + j, b = a + segV + 1; idx.push(a, b, a + 1, b, b + 1, a + 1); }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); g.setIndex(idx); g.computeVertexNormals(); return g;
}
function woodTex() {
  const c = document.createElement('canvas'); c.width = 1024; c.height = 256; const g = c.getContext('2d');
  g.fillStyle = '#6b3f22'; g.fillRect(0, 0, 1024, 256);
  for (let i = 0; i < 260; i++) { g.strokeStyle = `rgba(${40 + Math.random() * 60},${20 + Math.random() * 30},10,${.15 + Math.random() * .25})`; g.lineWidth = 1 + Math.random() * 3; const y = Math.random() * 256; g.beginPath(); g.moveTo(0, y); g.bezierCurveTo(300, y + (Math.random() - .5) * 40, 700, y + (Math.random() - .5) * 40, 1024, y); g.stroke(); }
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.wrapS = t.wrapT = THREE.RepeatWrapping; return t;
}
function wallTex() {
  const c = document.createElement('canvas'); c.width = c.height = 512; const g = c.getContext('2d');
  g.fillStyle = '#3a2a1f'; g.fillRect(0, 0, 512, 512);
  for (let i = 0; i < 5000; i++) { const v = Math.random(); g.fillStyle = `rgba(${v > .5 ? 120 : 10},${v > .5 ? 95 : 8},${v > .5 ? 70 : 5},${Math.random() * .12})`; const s = 2 + Math.random() * 22; g.fillRect(Math.random() * 512, Math.random() * 512, s, s * (.3 + Math.random())); }
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(4, 2); return t;
}

export function run(cfg) {
  const canvas = document.querySelector('canvas.stage');
  const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, preserveDrawingBuffer: true });
  renderer.setPixelRatio(Math.min(devicePixelRatio, 2)); renderer.toneMapping = THREE.ACESFilmicToneMapping; renderer.toneMappingExposure = 1.1;
  renderer.shadowMap.enabled = true; renderer.shadowMap.type = THREE.PCFSoftShadowMap;
  const scene = new THREE.Scene(); scene.background = new THREE.Color('#0f0a07'); scene.fog = new THREE.Fog('#0f0a07', 14, 34);
  const pm = new THREE.PMREMGenerator(renderer); scene.environment = pm.fromScene(new RoomEnvironment(), .04).texture; scene.environmentIntensity = .08;
  const cam = new THREE.PerspectiveCamera(32, 1, .1, 100);

  const wall = new THREE.Mesh(new THREE.PlaneGeometry(60, 24), new THREE.MeshStandardMaterial({ map: wallTex(), roughness: 1 }));
  wall.position.set(0, 9, -5); wall.receiveShadow = true; scene.add(wall);
  const floor = new THREE.Mesh(new THREE.PlaneGeometry(60, 30), new THREE.MeshStandardMaterial({ color: '#1d140e', roughness: .7, metalness: .1 }));
  floor.rotation.x = -Math.PI / 2; floor.receiveShadow = true; scene.add(floor);

  const sculpt = new THREE.Group(); scene.add(sculpt);
  const wood = new THREE.MeshStandardMaterial({ map: woodTex(), roughness: .55, side: THREE.DoubleSide });
  const glowMat = new THREE.MeshStandardMaterial({ color: '#2a1a0c', emissive: '#ffcf8f', emissiveIntensity: 2.2, side: THREE.DoubleSide, roughness: .9 });
  let outer = new THREE.Mesh(ribbon(1.15, 1.2), wood), inner = new THREE.Mesh(ribbon(1.15, 1.2), glowMat);
  inner.scale.set(.86, 1, .86); outer.castShadow = true;
  sculpt.add(outer, inner);
  const base = new THREE.Mesh(new THREE.CylinderGeometry(.9, 1, .22, 48), new THREE.MeshStandardMaterial({ color: '#4a2c18', roughness: .5 })); base.position.y = .11; base.castShadow = base.receiveShadow = true; sculpt.add(base);
  outer.position.y = inner.position.y = .2;
  const bulb = new THREE.PointLight('#ffb978', 40, 18, 1.6); bulb.position.y = 3.2; bulb.castShadow = true; bulb.shadow.mapSize.set(1024, 1024); bulb.shadow.radius = 6; sculpt.add(bulb);
  const sunL = new THREE.SpotLight('#ffe3c2', 60, 40, .35, .6, 1.2); sunL.position.set(-12, 14, 6); sunL.target.position.set(-2, 2, -5); sunL.castShadow = true; scene.add(sunL, sunL.target);
  // vaso e banco como silhuetas
  const vase = new THREE.Mesh(new THREE.LatheGeometry([[0, 0], [.5, .05], [.62, .7], [.35, 1.5], [.3, 2], [.4, 2.15]].map(p => new THREE.Vector2(...p)), 40), new THREE.MeshStandardMaterial({ color: '#2b211b', roughness: .6 }));
  vase.position.set(4.6, 0, -2.6); vase.castShadow = true; scene.add(vase);
  const bench = new THREE.Mesh(new THREE.BoxGeometry(4.5, .5, 1.4), new THREE.MeshStandardMaterial({ color: '#241912', roughness: .8 })); bench.position.set(-5.5, .9, -3.3); bench.castShadow = true; scene.add(bench);
  const legs = new THREE.Mesh(new THREE.BoxGeometry(4.2, .9, 1.2), new THREE.MeshStandardMaterial({ color: '#160f0a' })); legs.position.set(-5.5, .45, -3.3); scene.add(legs);

  const mouse = { x: 0, y: 0, tx: 0, ty: 0 };
  addEventListener('pointermove', e => { mouse.tx = e.clientX / innerWidth - .5; mouse.ty = e.clientY / innerHeight - .5; });
  const resize = () => { renderer.setSize(innerWidth, innerHeight, false); cam.aspect = innerWidth / innerHeight; cam.updateProjectionMatrix(); };
  addEventListener('resize', resize); resize();

  const clockEl = document.querySelector('[data-clock]');
  const clock = new THREE.Clock(); let s = 0, lastTw = 1.2;
  function frame() {
    const t = clock.getElapsedTime();
    s = scrollState.reduced ? scrollState.s : lerp(s, scrollState.s, .05);
    mouse.x = lerp(mouse.x, mouse.tx, .05); mouse.y = lerp(mouse.y, mouse.ty, .05);
    const mobile = innerWidth < 760;
    const night = clamp(s / 3);
    glowMat.emissiveIntensity = lerp(1.2, 3.2, night) * (1 + Math.sin(t * 1.3) * .03);
    bulb.intensity = lerp(18, 70, night); sunL.intensity = lerp(90, 0, clamp(s / 2.2)) + (s > 3.3 ? (s - 3.3) * 60 : 0);
    sculpt.rotation.y = t * .12 + s * 1.2 + mouse.x * .4;
    sculpt.position.x = mobile ? 0 : 3.2 - 6.6 * THREE.MathUtils.smoothstep(1 - Math.abs(s - 3) * 1.4, 0, 1);
    const r = lerp(15, 11, clamp(s / 2)) + (s > 3 ? (s - 3) * 3 : 0) + (mobile ? 8 : 0);
    cam.position.set(mouse.x * 1.5 + (mobile ? 0 : .5), 3.4 - mouse.y + (mobile ? 2 : 0), r);
    cam.lookAt(mobile ? 0 : 1.2 - 2.4 * THREE.MathUtils.smoothstep(1 - Math.abs(s - 3) * 1.4, 0, 1), mobile ? 4.6 : 3.1, 0);
    if (clockEl) { const d = new Date(); clockEl.textContent = String(d.getHours()).padStart(2, '0') + ':' + String(d.getMinutes()).padStart(2, '0'); }
    renderer.render(scene, cam);
    requestAnimationFrame(frame);
  }
  frame();
}

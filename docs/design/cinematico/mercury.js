// Cromo C (Mercúrio): várias gotas de metal iridescente que se juntam e se separam a cada capítulo.
import * as THREE from 'three';
import { MarchingCubes } from './MarchingCubes.js';
import { RoomEnvironment } from './RoomEnvironment.js';
import { scrollState } from './shell.js';

const clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v));
const lerp = (a, b, t) => a + (b - a) * t;
const ss = (a, b, v) => { const t = clamp((v - a) / (b - a)); return t * t * (3 - 2 * t); };
const NB = 10;

// posições-alvo (0..1) por capítulo
function layouts(t) {
  const L = [];
  // 0: uma gota grande com satélites orbitando
  L.push(Array.from({ length: NB }, (_, i) => i === 0 ? [.5, .5, .5, 1.6] : [.5 + Math.cos(t * .5 + i) * .27, .5 + Math.sin(t * .7 + i * 2) * .22, .5 + Math.sin(t * .4 + i) * .15, .35]));
  // 1: grade organizada (sistema)
  L.push(Array.from({ length: NB }, (_, i) => { const c = i % 3, r = Math.floor(i / 3); return i === 9 ? [.5, .5, .5, .1] : [.28 + c * .22, .72 - r * .22, .5, .62]; }));
  // 2: fila em onda
  L.push(Array.from({ length: NB }, (_, i) => [.14 + i * .08, .5 + Math.sin(t * 2.2 - i * .7) * .16, .5, .5]));
  // 3: dois grupos separados (duas versões)
  L.push(Array.from({ length: NB }, (_, i) => { const g = i < 5 ? -1 : 1, k = i % 5; return [.5 + g * .2 + Math.cos(k * 1.3 + t * .6) * .06, .5 + Math.sin(k * 1.7 + t * .5) * .08, .5 + Math.sin(k + t) * .05, .55]; }));
  // 4: tudo volta a ser uma gota
  L.push(Array.from({ length: NB }, (_, i) => [.5 + Math.cos(t * .8 + i) * .05, .5 + Math.sin(t * .9 + i * 1.3) * .05, .5, i === 0 ? 1.4 : .45]));
  return L;
}

export function run(cfg) {
  const canvas = document.querySelector('canvas.stage');
  const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, preserveDrawingBuffer: true });
  renderer.setPixelRatio(Math.min(devicePixelRatio, 2)); renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.shadowMap.enabled = true; renderer.shadowMap.type = THREE.PCFSoftShadowMap;
  const scene = new THREE.Scene(); scene.background = new THREE.Color(cfg.bg);
  const pm = new THREE.PMREMGenerator(renderer); scene.environment = pm.fromScene(new RoomEnvironment(), .02).texture;
  const cam = new THREE.PerspectiveCamera(30, 1, .1, 100);
  const key = new THREE.DirectionalLight(0xffffff, 2); key.position.set(3, 10, 4); key.castShadow = true;
  key.shadow.mapSize.set(2048, 2048); Object.assign(key.shadow.camera, { left: -8, right: 8, top: 8, bottom: -8 }); key.shadow.radius = 10;
  scene.add(key, new THREE.HemisphereLight(0xffffff, 0xd8cfc2, .5));
  const floor = new THREE.Mesh(new THREE.PlaneGeometry(60, 60), new THREE.ShadowMaterial({ opacity: .12 }));
  floor.rotation.x = -Math.PI / 2; floor.position.y = -3.6; floor.receiveShadow = true; scene.add(floor);

  const mat = new THREE.MeshPhysicalMaterial({ color: '#ffffff', metalness: 1, roughness: .07, iridescence: 1, iridescenceIOR: 1.35, iridescenceThicknessRange: [180, 620], clearcoat: 1 });
  const mc = new MarchingCubes(72, mat, false, false, 120000);
  mc.scale.setScalar(4.2); mc.castShadow = true; mc.isolation = 70;
  const world = new THREE.Group(); world.add(mc); scene.add(world);

  const mouse = { x: 0, y: 0, tx: 0, ty: 0 };
  addEventListener('pointermove', e => { mouse.tx = e.clientX / innerWidth - .5; mouse.ty = e.clientY / innerHeight - .5; });
  const resize = () => { renderer.setSize(innerWidth, innerHeight, false); cam.aspect = innerWidth / innerHeight; cam.updateProjectionMatrix(); };
  addEventListener('resize', resize); resize();

  const clock = new THREE.Clock(); let s = 0;
  function frame() {
    const t = scrollState.reduced ? 0 : clock.getElapsedTime();
    s = scrollState.reduced ? scrollState.s : lerp(s, scrollState.s, .06);
    mouse.x = lerp(mouse.x, mouse.tx, .05); mouse.y = lerp(mouse.y, mouse.ty, .05);
    const mobile = innerWidth < 760;
    const L = layouts(t), i = Math.min(3, Math.floor(s)), f = ss(.15, .85, s - i);
    mc.reset();
    for (let b = 0; b < NB; b++) {
      const A = L[i][b], B = L[i + 1][b];
      const x = lerp(A[0], B[0], f), y = lerp(A[1], B[1], f), z = lerp(A[2], B[2], f), st = lerp(A[3], B[3], f);
      if (st > .05) mc.addBall(clamp(x, .1, .9), clamp(y, .1, .9), clamp(z, .1, .9), st * .5, 12);
    }
    mc.update();
    const side = Math.cos(Math.min(s, 3.4) * Math.PI), end = ss(3.2, 3.8, s);
    world.position.set(mobile ? 0 : side * 3 * (1 - end) + end * 3.3, mobile ? 3 : 0, 0);
    world.rotation.set(mouse.y * .3, t * .15 + mouse.x * .6, 0);
    cam.position.set(-mouse.x * .8, .4 - mouse.y * .5, mobile ? 26 : 16);
    cam.lookAt(0, mobile ? 1.6 : 0, 0);
    renderer.render(scene, cam);
    requestAnimationFrame(frame);
  }
  frame();
}

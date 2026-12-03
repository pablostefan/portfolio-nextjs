// Direção 9 (Vidro): objetos de vidro com dispersão refratando uma palavra gigante que muda a cada capítulo.
import * as THREE from 'three';
import { RoundedBoxGeometry } from './RoundedBoxGeometry.js';
import { RoomEnvironment } from './RoomEnvironment.js';
import { scrollState } from './shell.js';

const clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v));
const ss = (a, b, v) => { const t = clamp((v - a) / (b - a)); return t * t * (3 - 2 * t); };
const lerp = (a, b, t) => a + (b - a) * t;

export function run(cfg) {
  const canvas = document.querySelector('canvas.stage');
  const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, preserveDrawingBuffer: true });
  renderer.setPixelRatio(Math.min(devicePixelRatio, 2)); renderer.toneMapping = THREE.ACESFilmicToneMapping; renderer.toneMappingExposure = 1.05;
  const scene = new THREE.Scene(); scene.background = new THREE.Color(cfg.bg);
  const pm = new THREE.PMREMGenerator(renderer); scene.environment = pm.fromScene(new RoomEnvironment(), .02).texture;
  const cam = new THREE.PerspectiveCamera(30, 1, .1, 100); cam.position.set(0, 0, 16);

  // palavra gigante atrás do vidro
  // uma textura só (o vidro só refrata objetos opacos), com as duas palavras misturadas no canvas
  const wc = document.createElement('canvas'); wc.width = 2048; wc.height = 1024; const wg = wc.getContext('2d');
  const wtex = new THREE.CanvasTexture(wc); wtex.colorSpace = THREE.SRGBColorSpace; wtex.anisotropy = 8;
  function word(w, a) {
    wg.globalAlpha = a; wg.fillStyle = cfg.ink; wg.textAlign = 'center'; wg.textBaseline = 'middle';
    let size = 620; wg.font = `400 ${size}px ${cfg.wordFont}`;
    while (wg.measureText(w).width > 1900) { size -= 20; wg.font = `400 ${size}px ${cfg.wordFont}`; }
    wg.fillText(w, 1024, 540); wg.globalAlpha = 1;
  }
  let lastKey = '';
  function paint(i, f) {
    const key = i + ':' + Math.round(f * 16); if (key === lastKey) return; lastKey = key;
    wg.fillStyle = cfg.bg; wg.fillRect(0, 0, 2048, 1024);
    word(cfg.words[i], 1 - Math.round(f * 16) / 16); if (f > 0) word(cfg.words[Math.min(cfg.words.length - 1, i + 1)], Math.round(f * 16) / 16);
    wg.fillStyle = cfg.accent; for (let x = 0; x < 2048; x += 28) wg.fillRect(x, 120, 3, 34);
    wtex.needsUpdate = true;
  }
  paint(0, 0);
  const pA = new THREE.Mesh(new THREE.PlaneGeometry(12, 6), new THREE.MeshBasicMaterial({ map: wtex, toneMapped: false }));
  pA.position.z = -3; scene.add(pA); const pB = pA;

  const glass = () => new THREE.MeshPhysicalMaterial({ color: '#ffffff', metalness: 0, roughness: 0, transmission: 1, thickness: 2.2, ior: 1.5, dispersion: 6, clearcoat: 1, attenuationColor: cfg.tint, attenuationDistance: 6 });
  const shapes = [
    new THREE.Mesh(new THREE.TorusKnotGeometry(1.25, .42, 300, 48, 2, 3), glass()),
    new THREE.Mesh(new RoundedBoxGeometry(2.4, 2.4, 2.4, 8, .55), glass()),
    new THREE.Mesh(new THREE.TorusGeometry(1.5, .6, 64, 160), glass()),
    new THREE.Mesh(new THREE.IcosahedronGeometry(1.9, 0), glass()),
    new THREE.Mesh(new THREE.SphereGeometry(1.8, 96, 64), glass()),
  ];
  const world = new THREE.Group(); shapes.forEach(m => world.add(m)); scene.add(world);

  const mouse = { x: 0, y: 0, tx: 0, ty: 0 };
  addEventListener('pointermove', e => { mouse.tx = e.clientX / innerWidth - .5; mouse.ty = e.clientY / innerHeight - .5; });
  const resize = () => { renderer.setSize(innerWidth, innerHeight, false); cam.aspect = innerWidth / innerHeight; cam.updateProjectionMatrix(); };
  addEventListener('resize', resize); resize();

  const clock = new THREE.Clock(); let s = 0, shownA = 0, shownB = 1;
  function frame() {
    const t = clock.getElapsedTime();
    s = scrollState.reduced ? scrollState.s : lerp(s, scrollState.s, .06);
    mouse.x = lerp(mouse.x, mouse.tx, .05); mouse.y = lerp(mouse.y, mouse.ty, .05);
    const mobile = innerWidth < 760;
    const i = Math.min(3, Math.floor(s)), f = ss(.25, .75, s - i);
    paint(i, f);
    const k = s;
    shapes.forEach((m, j) => {
      const w = Math.max(0, 1 - Math.abs(k - j) * 1.6);
      m.scale.setScalar(Math.max(.001, THREE.MathUtils.smoothstep(w, 0, 1)));
      m.visible = w > .01;
      m.rotation.set(t * .25 + j + mouse.y * .6, t * .35 + j * 2 + mouse.x * .8, (k - j) * 1.5);
      m.position.set(0, (k - j) * -2.2, 0);
    });
    world.position.set(mobile ? 0 : 3.7, mobile ? 2.2 : 0, 0);
    pA.position.x = mobile ? 0 : 3.9; pA.position.y = pB.position.y = mobile ? 2.2 : 0;
    const sc = mobile ? .62 : .66; pA.scale.setScalar(sc); pB.scale.setScalar(sc);
    cam.position.set(-mouse.x * .8, mouse.y * .5, mobile ? 22 : 16); cam.lookAt(mobile ? 0 : .9, mobile ? 1.2 : 0, 0);
    renderer.render(scene, cam);
    requestAnimationFrame(frame);
  }
  if (document.fonts) document.fonts.ready.then(() => { lastKey = ''; });
  frame();
}

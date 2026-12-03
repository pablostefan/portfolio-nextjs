// Engine da direção 3 (Cromo): uma gota de metal líquido que vira celular, ondula e se divide.
import * as THREE from 'three';
import { RoomEnvironment } from './RoomEnvironment.js';
import { scrollState } from './shell.js';

const clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v));
const ss = (a, b, v) => { const t = clamp((v - a) / (b - a)); return t * t * (3 - 2 * t); };
const bump = (s, c, w = .7) => ss(c - w, c, s) * (1 - ss(c, c + w, s));
const lerp = (a, b, t) => a + (b - a) * t;

export function run(cfg) {
  const canvas = document.querySelector('canvas.stage');
  const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, preserveDrawingBuffer: true });
  renderer.setPixelRatio(Math.min(devicePixelRatio, 2));
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.shadowMap.enabled = true; renderer.shadowMap.type = THREE.PCFSoftShadowMap;
  const scene = new THREE.Scene(); scene.background = new THREE.Color(cfg.bg);
  const pm = new THREE.PMREMGenerator(renderer);
  const env = new RoomEnvironment();
  scene.environment = pm.fromScene(env, .02).texture;

  const cam = new THREE.PerspectiveCamera(30, 1, .1, 100);
  const key = new THREE.DirectionalLight(0xffffff, 2); key.position.set(3, 10, 4); key.castShadow = true;
  key.shadow.mapSize.set(2048, 2048); Object.assign(key.shadow.camera, { left: -8, right: 8, top: 8, bottom: -8 }); key.shadow.radius = 10;
  scene.add(key, new THREE.HemisphereLight(0xffffff, 0xd8cfc2, .6));
  const floor = new THREE.Mesh(new THREE.PlaneGeometry(60, 60), new THREE.ShadowMaterial({ opacity: cfg.shadow ?? .14 }));
  floor.rotation.x = -Math.PI / 2; floor.position.y = -3.9; floor.receiveShadow = true; scene.add(floor);

  const N = 200;
  const geo = new THREE.SphereGeometry(1, N, N);
  const base = geo.attributes.position.array.slice();
  const pos = geo.attributes.position;
  const chrome = new THREE.MeshPhysicalMaterial(cfg.blob ?? { color: '#ffffff', metalness: 1, roughness: .06, iridescence: .35, iridescenceIOR: 1.6, clearcoat: 1 });
  const blob = new THREE.Mesh(geo, chrome); blob.castShadow = true;
  const twin = new THREE.Mesh(geo, new THREE.MeshPhysicalMaterial(cfg.twin ?? { color: '#161412', metalness: .9, roughness: .25, clearcoat: 1, transparent: true, opacity: 0 }));
  twin.castShadow = true;
  const world = new THREE.Group(); world.add(blob, twin); scene.add(world);
  if (cfg.rim) cfg.rim.forEach(([c, x, y, z, i]) => { const l = new THREE.PointLight(c, i, 30); l.position.set(x, y, z); scene.add(l); });
  if (cfg.envI != null) scene.environmentIntensity = cfg.envI;
  // temas claro/escuro: interpola cena e material quando o tema muda
  let themeK = 0, themeT = 0, setTheme = null;
  if (cfg.themes) {
    const L = cfg.themes.light, D = cfg.themes.dark;
    const rims = D.rim.map(([c, x, y, z, i]) => { const l = new THREE.PointLight(c, 0, 30); l.position.set(x, y, z); l.userData.max = i; scene.add(l); return l; });
    const cA = new THREE.Color(), cB = new THREE.Color();
    const root = document.documentElement;
    const pref = (() => { try { return localStorage.getItem('cromo-theme'); } catch { return null; } })();
    themeT = (pref ?? (matchMedia('(prefers-color-scheme: dark)').matches ? 'dark' : 'light')) === 'dark' ? 1 : 0; themeK = themeT;
    root.dataset.theme = themeT ? 'dark' : 'light';
    setTheme = (k) => {
      scene.background.copy(cA.set(L.bg).lerp(cB.set(D.bg), k));
      chrome.color.copy(cA.set(L.blob).lerp(cB.set(D.blob), k));
      chrome.roughness = lerp(.06, .1, k); chrome.iridescence = lerp(.35, .15, k);
      twin.material.color.copy(cA.set(L.twin).lerp(cB.set(D.twin), k));
      floor.material.opacity = lerp(L.shadow, D.shadow, k);
      scene.environmentIntensity = lerp(1, D.envI, k);
      rims.forEach(l => l.intensity = l.userData.max * k);
    };
    setTheme(themeK);
    document.querySelectorAll('[data-theme-toggle]').forEach(b => b.addEventListener('click', () => {
      themeT = themeT ? 0 : 1; root.dataset.theme = themeT ? 'dark' : 'light';
      try { localStorage.setItem('cromo-theme', root.dataset.theme); } catch {}
    }));
  }
  // palavra gigante atrás da gota (para a versão de água refratar)
  let paint = () => {}, wordPlane;
  if (cfg.words) {
    const wc = document.createElement('canvas'); wc.width = 2048; wc.height = 1024; const wg = wc.getContext('2d');
    const wt = new THREE.CanvasTexture(wc); wt.colorSpace = THREE.SRGBColorSpace; wt.anisotropy = 8;
    const word = (w, a) => { wg.globalAlpha = a; wg.fillStyle = cfg.wordInk; wg.textAlign = 'center'; wg.textBaseline = 'middle'; let sz = 700; wg.font = `italic 400 ${sz}px ${cfg.wordFont}`; while (wg.measureText(w).width > 1950) { sz -= 20; wg.font = `italic 400 ${sz}px ${cfg.wordFont}`; } wg.fillText(w, 1024, 500); wg.globalAlpha = 1; };
    let last = '';
    paint = (i, f) => { const q = Math.round(f * 16) / 16, k = i + ':' + q; if (k === last) return; last = k; wg.fillStyle = cfg.bg; wg.fillRect(0, 0, 2048, 1024); word(cfg.words[i], 1 - q); if (q > 0) word(cfg.words[Math.min(4, i + 1)], q); wt.needsUpdate = true; };
    if (document.fonts) document.fonts.ready.then(() => { last = ''; });
    wordPlane = new THREE.Mesh(new THREE.PlaneGeometry(7.4, 3.7), new THREE.MeshBasicMaterial({ map: wt, toneMapped: false }));
    wordPlane.position.z = -4.5; scene.add(wordPlane); paint(0, 0);
  }

  // pequenas gotas satélite
  const drops = Array.from({ length: 9 }, (_, i) => {
    const m = new THREE.Mesh(new THREE.SphereGeometry(.12 + (i % 3) * .07, 48, 32), chrome); m.castShadow = true;
    world.add(m); return { m, a: i / 9 * Math.PI * 2, r: 2.6 + (i % 4) * .45, y: ((i * 37) % 10) / 10 * 4 - 2, sp: .15 + (i % 5) * .04 };
  });

  const mouse = { x: 0, y: 0, tx: 0, ty: 0 };
  addEventListener('pointermove', e => { mouse.tx = e.clientX / innerWidth - .5; mouse.ty = e.clientY / innerHeight - .5; });
  const resize = () => { renderer.setSize(innerWidth, innerHeight, false); cam.aspect = innerWidth / innerHeight; cam.updateProjectionMatrix(); };
  addEventListener('resize', resize); resize();

  const A = 1.55, B = 3.05, C = .3, PW = 8;
  const clock = new THREE.Clock(); let s = 0;
  function frame() {
    const t = clock.getElapsedTime();
    s = scrollState.reduced ? scrollState.s : lerp(s, scrollState.s, .06);
    mouse.x = lerp(mouse.x, mouse.tx, .05); mouse.y = lerp(mouse.y, mouse.ty, .05);
    const mobile = innerWidth < 760;
    const m = ss(.15, 1, s) * (1 - ss(3.35, 4, s));
    const wave = bump(s, 2, .8), diff = bump(s, 3, .75);
    const liquid = (1 - m) * .22 + .015;
    const tt = scrollState.reduced ? 0 : t;

    for (let i = 0; i < pos.count; i++) {
      const x = base[i * 3], y = base[i * 3 + 1], z = base[i * 3 + 2];
      // gota líquida
      const n = Math.sin(x * 2.3 + tt * 1.1) * Math.sin(y * 2.9 - tt * .9) + Math.sin(z * 3.1 + y * 1.7 + tt * 1.4) * .6;
      const rd = 1.75 * (1 + n * liquid);
      // superelipsoide (celular)
      const k = Math.pow(Math.pow(Math.abs(x / A), PW) + Math.pow(Math.abs(y / B), PW) + Math.pow(Math.abs(z / C), PW), -1 / PW);
      let rr = lerp(rd, k, m);
      // ondas do capítulo de animação
      rr += wave * .06 * Math.sin(y * 9 - tt * 4) * (Math.abs(z) > .5 * Math.abs(x) ? 1 : .3);
      pos.array[i * 3] = x * rr; pos.array[i * 3 + 1] = y * rr; pos.array[i * 3 + 2] = z * rr;
    }
    pos.needsUpdate = true; geo.computeVertexNormals();

    const side = Math.cos(Math.min(s, 3.4) * Math.PI);
    const end = ss(3.2, 3.8, s);
    world.position.x = mobile ? 0 : side * 3.0 * (1 - end) + end * 3.4 - diff * 1.3;
    world.position.y = mobile ? 4.6 : 0;
    blob.position.x = -diff * 1.75; twin.position.x = diff * 1.75;
    if (twin.material.transparent) twin.material.opacity = diff; twin.visible = diff > .01;
    twin.scale.setScalar(Math.max(.001, diff));
    const ry = lerp(t * .25, -.45 + Math.sin(t * .4) * .25, m) + mouse.x * .5;
    blob.rotation.set(lerp(0, .12, m) + mouse.y * .2, ry, lerp(0, -.08, m));
    twin.rotation.set(blob.rotation.x, ry + .5, blob.rotation.z + .06);
    drops.forEach(d => {
      const a = d.a + t * d.sp, k = 1 - m * .7;
      d.m.position.set(Math.cos(a) * d.r * k, d.y * k + Math.sin(t + d.a) * .2, Math.sin(a) * d.r * .7 * k);
      d.m.scale.setScalar(Math.max(.001, 1 - m * .85 + ss(3.4, 4, s) * .6));
    });
    cam.position.set(-mouse.x * .8, .4 - mouse.y * .5, (mobile ? 29 : 16) + diff * 2);
    cam.lookAt(0, mobile ? 1.2 : 0, 0);
    if (wordPlane) { const wi = Math.min(3, Math.floor(s)); paint(wi, ss(.4, .6, s - wi)); wordPlane.position.x = world.position.x; wordPlane.scale.setScalar(1 - diff * .3); wordPlane.position.y = world.position.y + .2; }
    if (setTheme && Math.abs(themeT - themeK) > .001) { themeK = lerp(themeK, themeT, .08); setTheme(themeK); }
    renderer.render(scene, cam);
    requestAnimationFrame(frame);
  }
  frame();
}

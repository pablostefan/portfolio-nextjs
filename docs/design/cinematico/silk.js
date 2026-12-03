// Direção 11 (Seda): um tecido acetinado ondulando ao vento, mudando de cor a cada capítulo.
import * as THREE from 'three';
import { scrollState } from './shell.js';

const lerp = (a, b, t) => a + (b - a) * t;
const COLS = [['#e9d3b4', '#0c0a09'], ['#2b3fae', '#07081a'], ['#c8553d', '#120806'], ['#1b1b1d', '#d9d6cf'], ['#efe9e1', '#1a1714']];

export function run(cfg) {
  const canvas = document.querySelector('canvas.stage');
  const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, preserveDrawingBuffer: true });
  renderer.setPixelRatio(Math.min(devicePixelRatio, 2));
  const scene = new THREE.Scene();
  const cam = new THREE.PerspectiveCamera(35, 1, .1, 100); cam.position.set(0, 0, 14);
  const U = { uT: { value: 0 }, uWind: { value: 1 }, uCol: { value: new THREE.Color() }, uBg: { value: new THREE.Color() }, uMouse: { value: new THREE.Vector2() } };
  const geo = new THREE.PlaneGeometry(16, 11, 360, 250);
  const mat = new THREE.ShaderMaterial({ uniforms: U, side: THREE.DoubleSide,
    vertexShader: `uniform float uT, uWind; uniform vec2 uMouse; varying vec3 vN; varying vec3 vP; varying float vH;
      float h(vec2 p){ float t = uT * .55;
        float a = sin(p.x * .55 + t * 1.1 + sin(p.y * .4 + t * .6) * 1.4) * .9;
        a += sin(p.y * .9 - t * .9 + p.x * .3) * .45;
        a += sin((p.x + p.y) * 1.6 + t * 1.7) * .12 * uWind;
        a += sin(p.x * 2.6 - t * 2.3 + sin(p.y * 1.4)) * .06 * uWind;
        float d = length(p - uMouse * vec2(8., 5.)); a += exp(-d * d * .12) * .9;
        return a * (.7 + .3 * uWind); }
      void main(){ vec2 p = position.xy; float e = .04; float z = h(p);
        vec3 dx = vec3(e, 0., h(p + vec2(e, 0.)) - z), dy = vec3(0., e, h(p + vec2(0., e)) - z);
        vN = normalize(normalMatrix * normalize(cross(dx, dy))); vH = z;
        vec4 mv = modelViewMatrix * vec4(p, z, 1.); vP = mv.xyz; gl_Position = projectionMatrix * mv; }`,
    fragmentShader: `uniform vec3 uCol, uBg; varying vec3 vN; varying vec3 vP; varying float vH;
      void main(){ vec3 N = normalize(vN); if (!gl_FrontFacing) N = -N; vec3 V = normalize(-vP);
        vec3 L1 = normalize(vec3(-.4, .7, .6)), L2 = normalize(vec3(.7, -.2, .5));
        float d = max(dot(N, L1), 0.) * .75 + max(dot(N, L2), 0.) * .25;
        vec3 H = normalize(L1 + V); float sp = pow(max(dot(N, H), 0.), 28.) * .55 + pow(max(dot(N, H), 0.), 220.) * .6;
        float rim = pow(1. - max(dot(N, V), 0.), 3.);
        vec3 c = uCol * (.18 + d * .95) + vec3(1., .97, .92) * sp + uCol * rim * .35;
        c = mix(c, uCol * .35, smoothstep(.4, -1.2, vH) * .5);
        gl_FragColor = vec4(c, 1.); }` });
  const silk = new THREE.Mesh(geo, mat); silk.rotation.set(-.55, .25, -.35); scene.add(silk);

  const mouse = { x: 0, y: 0, tx: 0, ty: 0 };
  addEventListener('pointermove', e => { mouse.tx = e.clientX / innerWidth - .5; mouse.ty = .5 - e.clientY / innerHeight; });
  const resize = () => { renderer.setSize(innerWidth, innerHeight, false); cam.aspect = innerWidth / innerHeight; cam.updateProjectionMatrix(); };
  addEventListener('resize', resize); resize();
  const ca = new THREE.Color(), cb = new THREE.Color();
  const clock = new THREE.Clock(); let s = 0;
  function frame() {
    const t = clock.getElapsedTime();
    s = scrollState.reduced ? scrollState.s : lerp(s, scrollState.s, .05);
    mouse.x = lerp(mouse.x, mouse.tx, .04); mouse.y = lerp(mouse.y, mouse.ty, .04);
    const i = Math.min(3, Math.floor(s)), f = THREE.MathUtils.smoothstep(s - i, .2, .8);
    U.uCol.value.copy(ca.set(COLS[i][0]).lerp(cb.set(COLS[i + 1][0]), f));
    const bg = ca.set(COLS[i][1]).lerp(cb.set(COLS[i + 1][1]), f); renderer.setClearColor(bg);
    document.documentElement.style.setProperty('--bg', '#' + bg.getHexString());
    const ink = (bg.r + bg.g + bg.b) / 3 > .5 ? '#141210' : '#f3eee6';
    document.documentElement.style.setProperty('--ink', ink);
    document.documentElement.style.setProperty('--muted', ink === '#141210' ? '#5c5650' : '#b3aba0');
    U.uT.value = scrollState.reduced ? 0 : t + s * 3; U.uWind.value = 1 + Math.sin(s * 1.7) * .5; U.uMouse.value.set(mouse.x, mouse.y);
    const mobile = innerWidth < 760;
    silk.position.set(mobile ? 0 : 5.2, mobile ? 3.4 : 0, 0); silk.scale.setScalar(mobile ? .8 : .78);
    silk.rotation.z = -.35 + s * .18;
    cam.position.z = mobile ? 20 : 14;
    renderer.render(scene, cam);
    requestAnimationFrame(frame);
  }
  frame();
}

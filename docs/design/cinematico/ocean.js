// Direção 8 (Oceano): mar com ondas de Gerstner, do pôr do sol à noite. Um farol pisca "P S" em Morse.
import * as THREE from 'three';
import { scrollState } from './shell.js';

const clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v));
const lerp = (a, b, t) => a + (b - a) * t;
const C = h => new THREE.Color(h);

// paletas por capítulo: [elevação do sol°, horizonte, topo, água funda, cor do sol, noite]
const PAL = [
  [7, '#ffb36b', '#3b5b8f', '#0c2a40', '#ffd9a0', 0],
  [1.2, '#ff7442', '#2a2f5f', '#0a1d33', '#ff9a5a', 0],
  [-3, '#7181b8', '#151b36', '#07122a', '#b8c3ff', .45],
  [26, '#0e1630', '#02040b', '#020812', '#e8ecff', 1],
  [3, '#f6c3a2', '#7fa2c8', '#163a55', '#ffe2c4', 0],
];

const skyGLSL = `
uniform vec3 uSun, uHor, uTop, uSunCol; uniform float uNight, uTime;
float h21(vec2 p){ return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }
vec3 sky(vec3 d){
  float e = d.y;
  vec3 c = mix(uHor, uTop, pow(clamp(e, 0., 1.), .45));
  if (e < 0.) c = uHor * .55;
  float sd = max(dot(d, uSun), 0.);
  c += uSunCol * (pow(sd, 900. + uNight * 3000.) * 6. + pow(sd, 12.) * .35 * (1. - uNight * .7));
  return c;
}`;

export function run(cfg) {
  const canvas = document.querySelector('canvas.stage');
  const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, preserveDrawingBuffer: true });
  renderer.setPixelRatio(Math.min(devicePixelRatio, 1.75));
  const scene = new THREE.Scene();
  const cam = new THREE.PerspectiveCamera(50, 1, .1, 4000);
  const U = { uTime: { value: 0 }, uSun: { value: new THREE.Vector3() }, uHor: { value: C('#fff') }, uTop: { value: C('#fff') }, uSunCol: { value: C('#fff') }, uDeep: { value: C('#000') }, uNight: { value: 0 } };

  const skyMat = new THREE.ShaderMaterial({ uniforms: U, side: THREE.BackSide, depthWrite: false, vertexShader: `varying vec3 vD; void main(){ vD = normalize(position); vec4 p = modelViewMatrix * vec4(position,1.); gl_Position = projectionMatrix * p; }`,
    fragmentShader: skyGLSL + `varying vec3 vD; void main(){ vec3 d = normalize(vD); vec3 c = sky(d);
      vec2 g = floor(vec2(atan(d.z, d.x), asin(d.y)) * 260.); float st = step(.9965, h21(g)) * smoothstep(0., .25, d.y) * uNight * (.6 + .4 * sin(uTime * 2. + h21(g + 3.) * 40.));
      c += st; gl_FragColor = vec4(c, 1.); }` });
  const skyM = new THREE.Mesh(new THREE.SphereGeometry(2000, 48, 24), skyMat); scene.add(skyM);

  const geo = new THREE.PlaneGeometry(3000, 3000, 384, 384); geo.rotateX(-Math.PI / 2);
  const water = new THREE.Mesh(geo, new THREE.ShaderMaterial({ uniforms: U,
    vertexShader: `uniform float uTime; varying vec3 vP; varying vec3 vN;
      vec3 gw(vec4 w, vec3 p, inout vec3 t, inout vec3 b){ float k = 6.28318 / w.w; float c = sqrt(9.8 / k); vec2 d = normalize(w.xy); float f = k * (dot(d, p.xz) - c * uTime); float a = w.z / k;
        t += vec3(-d.x*d.x*w.z*sin(f), d.x*w.z*cos(f), -d.x*d.y*w.z*sin(f)); b += vec3(-d.x*d.y*w.z*sin(f), d.y*w.z*cos(f), -d.y*d.y*w.z*sin(f));
        return vec3(d.x*a*cos(f), a*sin(f), d.y*a*cos(f)); }
      void main(){ vec3 p = (modelMatrix * vec4(position,1.)).xyz; vec3 t = vec3(1.,0.,0.), b = vec3(0.,0.,1.); vec3 q = p;
        float fade = 1. - smoothstep(300., 1400., length(p.xz - cameraPosition.xz));
        q += gw(vec4(1., .3, .16 * fade, 38.), p, t, b); q += gw(vec4(.4, 1., .13 * fade, 22.), p, t, b); q += gw(vec4(-.7, .6, .1 * fade, 12.), p, t, b); q += gw(vec4(.2, -1., .07 * fade, 7.), p, t, b);
        vN = normalize(cross(b, t)); vP = q; gl_Position = projectionMatrix * viewMatrix * vec4(q, 1.); }`,
    fragmentShader: skyGLSL + `uniform vec3 uDeep; varying vec3 vP; varying vec3 vN;
      void main(){ vec3 V = normalize(cameraPosition - vP); vec3 N = normalize(vN);
        vec2 r = vP.xz * .9; N = normalize(N + vec3(sin(r.x + uTime * 1.7) * .03 + sin(r.y * 1.7 - uTime) * .02, 0., cos(r.y * 1.3 + uTime * 1.3) * .03 + sin(r.x * 2.1 + uTime) * .02));
        float fr = .03 + .97 * pow(1. - max(dot(N, V), 0.), 5.);
        vec3 R = reflect(-V, N); R.y = abs(R.y);
        vec3 c = mix(uDeep, sky(R), fr);
        float sp = max(dot(R, uSun), 0.); c += uSunCol * (pow(sp, 600.) * 5. + pow(sp, 40.) * .25) * (1. - uNight * .75);
        float dist = length(vP - cameraPosition); c = mix(c, sky(normalize(vec3(-V.x, .01, -V.z))), smoothstep(400., 1500., dist));
        gl_FragColor = vec4(c, 1.); }` }));
  scene.add(water);

  // farol
  const dark = new THREE.MeshBasicMaterial({ color: '#06080d' });
  const lh = new THREE.Group();
  const rock = new THREE.Mesh(new THREE.DodecahedronGeometry(14, 1), dark); rock.scale.set(2.2, .55, 1.4); lh.add(rock);
  const tower = new THREE.Mesh(new THREE.CylinderGeometry(1.6, 2.6, 22, 16), dark); tower.position.y = 15; lh.add(tower);
  const top = new THREE.Mesh(new THREE.CylinderGeometry(2.4, 2.4, 3, 16), dark); top.position.y = 28.5; lh.add(top);
  const glowTex = (() => { const c = document.createElement('canvas'); c.width = c.height = 128; const g = c.getContext('2d'); const r = g.createRadialGradient(64, 64, 0, 64, 64, 64); r.addColorStop(0, 'rgba(255,240,210,1)'); r.addColorStop(.2, 'rgba(255,220,170,.5)'); r.addColorStop(1, 'rgba(255,200,150,0)'); g.fillStyle = r; g.fillRect(0, 0, 128, 128); return new THREE.CanvasTexture(c); })();
  const lamp = new THREE.Sprite(new THREE.SpriteMaterial({ map: glowTex, blending: THREE.AdditiveBlending, transparent: true, depthWrite: false })); lamp.position.y = 26; lamp.scale.setScalar(26); lh.add(lamp);
  lh.position.set(170, 0, -520); scene.add(lh);
  // Morse "P S": .--.  ...
  const seq = []; const put = (on, n) => { for (let i = 0; i < n; i++) seq.push(on); };
  ['.--.', '...'].forEach((L, li) => { [...L].forEach((ch, i) => { put(1, ch === '.' ? 1 : 3); put(0, 1); }); put(0, li ? 9 : 3); });

  const mouse = { x: 0, y: 0, tx: 0, ty: 0 };
  addEventListener('pointermove', e => { mouse.tx = e.clientX / innerWidth - .5; mouse.ty = e.clientY / innerHeight - .5; });
  const resize = () => { renderer.setSize(innerWidth, innerHeight, false); cam.aspect = innerWidth / innerHeight; cam.updateProjectionMatrix(); };
  addEventListener('resize', resize); resize();

  const tmpA = new THREE.Color(), tmpB = new THREE.Color();
  const clock = new THREE.Clock(); let s = 0;
  function mixPal(i, f, k) { tmpA.set(PAL[i][k]); tmpB.set(PAL[Math.min(4, i + 1)][k]); return tmpA.lerp(tmpB, f); }
  function frame() {
    const t = clock.getElapsedTime();
    s = scrollState.reduced ? scrollState.s : lerp(s, scrollState.s, .05);
    mouse.x = lerp(mouse.x, mouse.tx, .04); mouse.y = lerp(mouse.y, mouse.ty, .04);
    const i = Math.min(3, Math.floor(s)), f = THREE.MathUtils.smoothstep(s - i, 0, 1);
    U.uTime.value = scrollState.reduced ? 0 : t;
    U.uHor.value.copy(mixPal(i, f, 1)); U.uTop.value.copy(mixPal(i, f, 2)); U.uDeep.value.copy(mixPal(i, f, 3)); U.uSunCol.value.copy(mixPal(i, f, 4));
    const el = THREE.MathUtils.degToRad(lerp(PAL[i][0], PAL[Math.min(4, i + 1)][0], f));
    const az = lerp(.2, .34, clamp(s / 4));
    U.uSun.value.set(Math.sin(az), Math.sin(el), -Math.cos(az)).normalize();
    U.uNight.value = lerp(PAL[i][5], PAL[Math.min(4, i + 1)][5], f);
    const on = seq[Math.floor(t * 4) % seq.length];
    lamp.material.opacity = (on ? 1 : .08) * clamp(U.uNight.value * 1.4 + .15);
    const h = lerp(16, 4.5, clamp(s / 2.2)) + (s > 3.2 ? (s - 3.2) * 6 : 0);
    cam.position.set(mouse.x * 6, h - mouse.y * 1.5, 30);
    cam.lookAt(mouse.x * 10, h * .55 + 2 + (s > 2.6 ? (s - 2.6) * 6 : 0), -200);
    renderer.render(scene, cam);
    requestAnimationFrame(frame);
  }
  frame();
}

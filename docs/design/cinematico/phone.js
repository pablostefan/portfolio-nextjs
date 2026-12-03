// Celular detalhado reutilizável: moldura de metal, vidro traseiro, ilha da câmera, botões e tela com interface viva.
import * as THREE from 'three';
import { RoundedBoxGeometry } from './RoundedBoxGeometry.js';

export const PW = 3.3, PH = 6.6, PD = .4;

// Interface do app desenhada num canvas (tela de investimentos fictícia)
export function makeUI({ accent = '#FF5A1F', bg = '#07080a', ink = '#f2f2ee', muted = '#7d8590', card = '#15181e' } = {}) {
  const c = document.createElement('canvas'); c.width = 600; c.height = 1200;
  const g = c.getContext('2d');
  const tex = new THREE.CanvasTexture(c); tex.colorSpace = THREE.SRGBColorSpace; tex.anisotropy = 8;
  const rr = (x, y, w, h, r) => { g.beginPath(); g.roundRect(x, y, w, h, r); };
  function draw(t, blank) {
    g.fillStyle = bg; g.fillRect(0, 0, 600, 1200);
    g.fillStyle = ink; g.font = '600 26px system-ui,sans-serif'; g.fillText('9:41', 52, 62);
    g.fillRect(500, 44, 46, 20);
    if (blank) { tex.needsUpdate = true; return; }
    g.fillStyle = muted; g.font = '400 24px system-ui,sans-serif'; g.fillText('Patrimônio', 44, 170);
    g.fillStyle = ink; g.font = '600 64px system-ui,sans-serif';
    const v = 128450 + Math.round(Math.sin(t * .8) * 1200);
    g.fillText('R$ ' + v.toLocaleString('pt-BR'), 44, 245);
    g.fillStyle = accent; g.font = '500 24px system-ui,sans-serif'; g.fillText('+2,4% hoje', 44, 290);
    // gráfico
    g.strokeStyle = accent; g.lineWidth = 5; g.lineJoin = 'round'; g.beginPath();
    const pts = [];
    for (let i = 0; i <= 60; i++) { const x = 44 + i * 8.5, y = 500 - (Math.sin(i * .21 + t * .9) * 40 + Math.sin(i * .07) * 50 + i * 2.2); pts.push([x, y]); i ? g.lineTo(x, y) : g.moveTo(x, y); }
    g.stroke();
    const grad = g.createLinearGradient(0, 330, 0, 560); grad.addColorStop(0, accent + '55'); grad.addColorStop(1, accent + '00');
    g.lineTo(pts.at(-1)[0], 560); g.lineTo(44, 560); g.closePath(); g.fillStyle = grad; g.fill();
    const last = pts.at(-1); g.fillStyle = accent; g.beginPath(); g.arc(last[0], last[1], 10 + Math.sin(t * 4) * 2, 0, 7); g.fill();
    // abas
    ['1D', '1S', '1M', '1A', 'Tudo'].forEach((l, i) => { const on = i === Math.floor(t / 1.5) % 5; g.fillStyle = on ? ink : 'transparent'; rr(44 + i * 102, 590, 90, 46, 23); g.fill(); g.fillStyle = on ? bg : muted; g.font = '500 22px system-ui'; g.fillText(l, 66 + i * 102 - (l.length > 2 ? 12 : 0), 621); });
    // cartões
    [['Renda fixa', '54%'], ['Ações', '28%'], ['Fundos', '18%']].forEach(([n, p], i) => {
      const y = 680 + i * 128; g.fillStyle = card; rr(44, y, 512, 108, 26); g.fill();
      g.fillStyle = ink; g.font = '500 28px system-ui'; g.fillText(n, 76, y + 50);
      g.fillStyle = muted; g.font = '400 22px system-ui'; g.fillText('Carteira', 76, y + 84);
      g.fillStyle = ink; g.font = '600 30px system-ui'; g.fillText(p, 470, y + 66);
      g.fillStyle = '#2a2f38'; rr(300, y + 52, 140, 8, 4); g.fill();
      g.fillStyle = accent; rr(300, y + 52, 140 * parseInt(p) / 60 * (.85 + .15 * Math.sin(t * 2 + i)), 8, 4); g.fill();
    });
    // barra de abas
    g.fillStyle = card; rr(44, 1080, 512, 84, 42); g.fill();
    [0, 1, 2, 3].forEach(i => { g.fillStyle = i === 0 ? accent : muted; g.beginPath(); g.arc(120 + i * 120, 1122, 14, 0, 7); g.fill(); });
    tex.needsUpdate = true;
  }
  draw(0);
  return { tex, draw };
}

export function makePhone({ frame = { color: '#3a3d44', metalness: 1, roughness: .32 }, back = { color: '#121317', roughness: .25, clearcoat: 1 }, screen, accent = '#FF5A1F' } = {}) {
  const M = (o) => new THREE.MeshPhysicalMaterial(o);
  const g = new THREE.Group();
  const parts = {};
  const frameM = M(frame);
  parts.frame = new THREE.Mesh(new RoundedBoxGeometry(PW, PH, PD, 10, .52), frameM);
  parts.back = new THREE.Mesh(new RoundedBoxGeometry(PW - .1, PH - .1, .04, 8, .46), M(back));
  parts.back.position.z = -PD / 2 - .005;
  parts.glass = new THREE.Mesh(new RoundedBoxGeometry(PW - .08, PH - .08, .03, 8, .47), M({ color: '#050506', roughness: .05, clearcoat: 1, metalness: 0 }));
  parts.glass.position.z = PD / 2;
  parts.screen = new THREE.Mesh(new THREE.PlaneGeometry(PW - .34, PH - .34), screen ?? new THREE.MeshBasicMaterial({ color: '#000' }));
  parts.screen.position.z = PD / 2 + .02;
  parts.island = new THREE.Mesh(new THREE.CapsuleGeometry(.11, .5, 6, 20), M({ color: '#000', roughness: .2 }));
  parts.island.rotation.z = Math.PI / 2; parts.island.position.set(0, PH / 2 - .38, PD / 2 + .03); parts.island.scale.z = .3;
  // botões laterais
  const btn = (h, y, side) => { const b = new THREE.Mesh(new RoundedBoxGeometry(.08, h, .14, 4, .035), frameM); b.position.set(side * (PW / 2 + .02), y, 0); g.add(b); };
  btn(.9, 1.3, 1); btn(.55, 1.6, -1); btn(.55, .9, -1); btn(.28, 2.35, -1);
  // módulo de câmera
  const cam = new THREE.Group();
  const plate = new THREE.Mesh(new RoundedBoxGeometry(1.45, 1.45, .1, 6, .34), M({ color: back.color, roughness: .5, clearcoat: 1 }));
  cam.add(plate);
  const lensRing = M({ color: '#9aa0a8', metalness: 1, roughness: .2 });
  const lensGlass = M({ color: '#050608', roughness: 0, clearcoat: 1, iridescence: 1, iridescenceIOR: 1.8 });
  [[-.33, .33], [-.33, -.33], [.33, 0]].forEach(([x, y]) => {
    const r = new THREE.Mesh(new THREE.CylinderGeometry(.27, .27, .14, 40), lensRing); r.rotation.x = Math.PI / 2; r.position.set(x, y, .05);
    const l = new THREE.Mesh(new THREE.CylinderGeometry(.2, .2, .15, 40), lensGlass); l.rotation.x = Math.PI / 2; l.position.set(x, y, .06);
    cam.add(r, l);
  });
  const flash = new THREE.Mesh(new THREE.SphereGeometry(.07, 16, 12), M({ color: '#fff6d8', emissive: '#fff1c0', emissiveIntensity: .4 })); flash.position.set(.33, .45, .05); cam.add(flash);
  cam.position.set(-PW / 2 + .95, PH / 2 - .95, -PD / 2 - .06); cam.rotation.y = Math.PI;
  parts.camera = cam;
  Object.values(parts).forEach(p => { g.add(p); p.traverse?.(o => { if (o.isMesh) { o.castShadow = true; o.receiveShadow = true; } }); });
  g.userData.parts = parts;
  return g;
}

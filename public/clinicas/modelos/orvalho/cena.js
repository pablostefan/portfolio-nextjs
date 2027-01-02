// Orvalho: a gota é a lente. Parada ou arrastada, mostra a área; na rolagem, cresce e vira a próxima foto.
const AREAS = [
  { nome: 'Lábios', x: 0.45, y: 0.5, texto: 'Hidratar vem antes de preencher. Volume, só se fizer falta para você.' },
  { nome: 'Contorno', x: 0.24, y: 0.72, texto: 'Bioestimulador, fios ou nada. Depende da sua pele e do que você quer manter.' },
  { nome: 'Pele', x: 0.64, y: 0.52, texto: 'Limpeza, peeling leve e uma rotina em casa. Quase todo mundo começa por aqui.' },
  { nome: 'Pescoço', x: 0.6, y: 0.8, texto: 'A área que o espelho esquece. Laser suave e protetor todo dia.' },
];
const FOTOS = [
  { nome: 'rosto', foco: [0.3, 0.5], focoDeitado: [0.5, 0.38] },
  { nome: 'colo', foco: [0.35, 0.3], focoDeitado: [0.5, 0.1] },
  { nome: 'folha', foco: [0.4, 0.5], focoDeitado: [0.5, 0.5] },
];
const calmo = matchMedia('(prefers-reduced-motion: reduce)').matches;
const percurso = document.querySelector('.percurso');
const palco = document.querySelector('.palco');
const tela = document.querySelector('canvas');
const alca = document.querySelector('.gota');
const texto = document.querySelector('.texto');
const grupo = document.querySelector('.areas');
const camadas = [...document.querySelectorAll('.camada')];
const agua = criarAgua(tela);
const pos = { x: 0, y: 0, vx: 0, vy: 0 };
const alvo = { x: 0, y: 0 };
const cauda = Array.from({ length: 4 }, () => ({ x: 0, y: 0 }));
let imagens = [];
let texturas = [];
let area = -1;
let arrasta = null;
let tam = { w: 1, h: 1, deitado: false };
let escala = 1;
let s = 0;
let visivel = true;
let pedido = 0;
let antes = 0;
let lentos = 0;

const limite = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v));
const suave = (v) => v * v * (3 - 2 * v);
const foco = (f) => (tam.deitado ? f.focoDeitado : f.foco);

// Onde a foto cai na tela, igual ao object-fit: cover do CSS.
function encaixe(i) {
  const razao = imagens[i] ? imagens[i].naturalWidth / imagens[i].naturalHeight : 1600 / 2262;
  const w = Math.max(tam.w, tam.h * razao);
  const h = w / razao;
  const [fx, fy] = foco(FOTOS[i]);
  return { w, h, x: (tam.w - w) * fx, y: (tam.h - h) * fy };
}
const naTela = (a) => { const e = encaixe(0); return { x: limite(e.x + a.x * e.w, 50, tam.w - 50), y: e.y + a.y * e.h }; };

function escolher(i, mover) {
  if (mover) Object.assign(alvo, naTela(AREAS[i]));
  if (i === area) return;
  area = i;
  texto.textContent = AREAS[i].texto;
  [...grupo.children].forEach((b, k) => b.setAttribute('aria-pressed', k === i));
  acordar();
}

function maisPerto() {
  let melhor = 0;
  let menor = Infinity;
  AREAS.forEach((a, i) => { const p = naTela(a); const d = Math.hypot(p.x - alvo.x, p.y - alvo.y); if (d < menor) { menor = d; melhor = i; } });
  return melhor;
}

function mola(dt) {
  const k = arrasta ? 260 : 90;
  const c = 2 * Math.sqrt(k) * 0.72;
  for (const e of ['x', 'y']) {
    pos[`v${e}`] += ((alvo[e] - pos[e]) * k - pos[`v${e}`] * c) * dt;
    pos[e] += pos[`v${e}`] * dt;
  }
  let guia = pos;
  cauda.forEach((g, i) => {
    const f = 1 - Math.exp(-dt * (11 - i * 1.8));
    g.x += (guia.x - g.x) * f;
    g.y += (guia.y - g.y) * f;
    guia = g;
  });
}

function pintar(tempo) {
  const { gl, u, usar, desenhar } = agua;
  const menor = Math.min(tam.w, tam.h);
  const fase = s < 1 ? 0 : 1;
  const abre = limite((s - fase - 0.04) / 0.92);
  const base = (tam.deitado ? 0.15 : 0.17) * (fase ? suave(limite((s - 1) / 0.12)) : 1);
  // Na segunda foto a gota nasce na que pende do queixo.
  const e = encaixe(1);
  const origem = fase ? { x: e.x + 0.37 * e.w, y: e.y + 0.38 * e.h } : pos;
  const respira = calmo ? 0 : Math.sin(tempo * 0.0017) * 0.004;
  const raio = base * (fase ? 0.35 : 1) + respira * (base > 0 ? 1 : 0) + abre ** 1.25 * (Math.hypot(tam.w, tam.h) / menor) * 1.1;
  const lista = [origem.x / menor, (tam.h - origem.y) / menor, raio];
  cauda.forEach((g, i) => lista.push(g.x / menor, (tam.h - g.y) / menor, fase ? 0 : base * (0.62 - i * 0.13)));
  gl.uniform3fv(u['gotas[0]'], new Float32Array(lista));
  gl.uniform1f(u.abre, abre);
  gl.uniform1f(u.contas, fase ? 0 : 1);
  const cobre = (i) => { const c = encaixe(i); return [menor / c.w, menor / c.h, -c.x / c.w, 1 - (tam.h - c.y) / c.h]; };
  usar(0, 'fotoA', texturas[fase]);
  usar(1, 'fotoB', texturas[fase + 1]);
  gl.uniform4fv(u.cobreA, cobre(fase));
  gl.uniform4fv(u.cobreB, cobre(fase + 1));
  desenhar();
}

function textos() {
  const opacidades = [1 - limite((s - 0.18) / 0.22), limite((s - 0.6) / 0.2) * (1 - limite((s - 1.18) / 0.18)), limite((s - 1.66) / 0.2)];
  camadas.forEach((c, i) => {
    c.style.visibility = opacidades[i] > 0 ? 'visible' : 'hidden';
    c.style.opacity = opacidades[i];
  });
  palco.classList.toggle('clara', s > 0.42);
  alca.style.transform = `translate3d(${pos.x}px,${pos.y}px,0)`;
}

// Aparelho que não acompanha desenha com menos pontos, em vez de engasgar.
function aliviar(dt) {
  lentos = dt > 0.022 ? lentos + 1 : Math.max(0, lentos - 0.5);
  if (lentos > 12 && escala > 0.5) { escala *= 0.82; lentos = 0; medir(); }
}

const progresso = () => limite(-percurso.getBoundingClientRect().top / (percurso.offsetHeight - palco.offsetHeight)) * 2;

function quadro(agora) {
  const dt = (agora - antes) / 1000;
  antes = agora;
  // Sem suavização: a água para junto com o dedo. A inércia já vem do sistema.
  s = progresso();
  if (calmo) { Object.assign(pos, alvo); cauda.forEach((g) => Object.assign(g, alvo)); } else mola(Math.min(dt, 0.032));
  textos();
  const pronto = texturas.length === 3;
  if (pronto) { pintar(agora); if (dt < 0.2) aliviar(dt); }
  // Foto cheia e parada não precisa ser redesenhada.
  const parada = s > 1.99;
  pedido = visivel && !document.hidden && pronto && !parada && !(calmo && !arrasta) ? requestAnimationFrame(quadro) : 0;
}
function acordar() {
  if (!pedido) { antes = performance.now(); pedido = requestAnimationFrame(quadro); }
}

function medir() {
  const w = palco.clientWidth;
  const h = palco.clientHeight;
  const mudou = w !== tam.w || h !== tam.h;
  tam = { w, h, deitado: w >= h };
  if (agua) {
    const densidade = Math.min(devicePixelRatio || 1, w < 800 ? 1.75 : 2, Math.sqrt(3.6e6 / (w * h))) * escala;
    tela.width = Math.round(w * densidade);
    tela.height = Math.round(h * densidade);
    agua.gl.viewport(0, 0, tela.width, tela.height);
    agua.gl.uniform2f(agua.u.tela, tela.width, tela.height);
  }
  if (mudou && area >= 0) { Object.assign(alvo, naTela(AREAS[area])); Object.assign(pos, alvo, { vx: 0, vy: 0 }); cauda.forEach((g) => Object.assign(g, alvo)); }
  acordar();
}

async function preparar() {
  const fim = tam.deitado ? '' : '-m';
  imagens = await Promise.all(FOTOS.map(async (f) => { const i = new Image(); i.src = `midia/${f.nome}${fim}.webp`; await i.decode(); return i; }));
  texturas = imagens.map(agua.textura);
  medir();
  tela.classList.add('pronto');
}

// Sem WebGL a foto troca por baixo do texto, sem gota.
function semAgua() {
  texturas = [];
  tela.hidden = true;
  alca.hidden = true;
  const foto = document.querySelector('.foto');
  const trocar = () => { const i = s > 1.6 ? 2 : s > 0.6 ? 1 : 0; foto.parentElement.querySelector('source')?.remove(); foto.src = `midia/${FOTOS[i].nome}-m.webp`; };
  addEventListener('scroll', () => requestAnimationFrame(trocar), { passive: true });
}

AREAS.forEach((a, i) => {
  const b = document.createElement('button');
  b.type = 'button';
  b.textContent = a.nome;
  b.addEventListener('click', () => escolher(i, true));
  grupo.append(b);
});
alca.addEventListener('pointerdown', (e) => {
  arrasta = { dx: pos.x - e.clientX, dy: pos.y - e.clientY };
  alca.setPointerCapture(e.pointerId);
  acordar();
});
alca.addEventListener('pointermove', (e) => {
  if (!arrasta) return;
  alvo.x = limite(e.clientX + arrasta.dx, 30, tam.w - 30);
  alvo.y = limite(e.clientY + arrasta.dy, 60, tam.h - 40);
  escolher(maisPerto(), false);
});
for (const fim of ['pointerup', 'pointercancel']) alca.addEventListener(fim, () => { arrasta = null; });

medir();
escolher(0, true);
Object.assign(pos, alvo);
cauda.forEach((g) => Object.assign(g, alvo));
if (agua) {
  preparar().catch(semAgua);
  tela.addEventListener('webglcontextlost', semAgua);
} else semAgua();
addEventListener('scroll', acordar, { passive: true });
document.addEventListener('visibilitychange', acordar);
new ResizeObserver(medir).observe(palco);
new IntersectionObserver(([e]) => { visivel = e.isIntersecting; acordar(); }).observe(palco);
document.querySelector('[data-demo]').addEventListener('click', (e) => {
  e.currentTarget.nextElementSibling.textContent = 'Modelo de demonstração: aqui abre o WhatsApp da clínica.';
});

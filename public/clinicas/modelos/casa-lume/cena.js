// Casa Lume: a rolagem é o relógio. Cada seção abre o próximo cômodo com uma lâmina de luz.
const calmo = matchMedia('(prefers-reduced-motion: reduce)').matches;
const deitado = matchMedia('(min-aspect-ratio: 1/1)');
const comodos = [...document.querySelectorAll('.comodo')].map((el) => ({ el, dentro: el.firstElementChild, t: -1 }));
const passos = [...document.querySelectorAll('.passo')];
const hora = document.querySelector('.hora');
const mostrador = hora.querySelector('span');
const solidas = [...document.querySelectorAll('.solida')];
const INCLINA = 12;
let inicios = [];
let faixas = [];
let altura = 0;
let largura = 0;
let pedido = 0;

const limite = (v) => Math.min(1, Math.max(0, v));
const suave = (v) => v * v * (3 - 2 * v);

function medir() {
  altura = innerHeight;
  const casa = document.querySelector('.casa').getBoundingClientRect();
  largura = casa.width + casa.height * 0.54;
  inicios = passos.map((p) => p.getBoundingClientRect().top + scrollY);
  faixas = solidas.map((s) => {
    const r = s.getBoundingClientRect();
    return { de: r.top + scrollY, ate: r.bottom + scrollY };
  });
  acordar();
}

function montar(comodo) {
  if (comodo.video || !comodo.el) return;
  const nome = `midia/${comodo.el.dataset.video}-${deitado.matches ? 'd' : 'm'}`;
  const video = document.createElement('video');
  Object.assign(video, { muted: true, loop: true, playsInline: true, preload: 'auto', poster: `${nome}.webp` });
  video.tabIndex = -1;
  if (!calmo) video.src = `${nome}.mp4`;
  comodo.video = video;
  comodo.dentro.replaceChildren(video);
}

function tocar(comodo, sim) {
  if (!comodo.video || calmo || comodo.tocando === sim) return;
  comodo.tocando = sim;
  if (sim) comodo.video.play().catch(() => { comodo.tocando = false; });
  else comodo.video.pause();
}

function desenhar(y) {
  // A noite já está pronta quando o último capítulo sólido sai da frente.
  const anoiteceu = y > faixas.at(-1).de;
  const t = comodos.map((_, i) => (i === 0 ? 1 : suave(limite((y + altura - inicios[i - 1]) / (altura * 0.75)))));
  if (anoiteceu) t[t.length - 1] = 1;
  // Atrás dos capítulos sólidos nenhum vídeo toca.
  const tapado = y > faixas[0].de + altura * 0.15 && y + altura < faixas.at(-1).ate - altura * 0.15;
  comodos.forEach((c, i) => {
    const coberto = t[i + 1] === 1;
    const visivel = t[i] > 0 && !coberto;
    // Quem está sendo coberto congela: o celular decodifica um vídeo por vez.
    const cobrindo = t[i + 1] > 0;
    tocar(c, visivel && !cobrindo && !tapado && !document.hidden);
    if (i === 0 || c.t === t[i]) return;
    c.t = t[i];
    const x = (1 - t[i]) * largura;
    c.el.style.visibility = visivel ? 'visible' : 'hidden';
    c.el.style.transform = t[i] === 1 ? 'none' : `translate3d(${x}px,0,0) skewX(-${INCLINA}deg)`;
    c.dentro.style.transform = t[i] === 1 ? 'none' : `skewX(${INCLINA}deg) translate3d(${-x}px,0,0)`;
  });
  relogio(y);
}

function relogio(y) {
  const fim = document.documentElement.scrollHeight - altura;
  const minutos = Math.round(1000 + 110 * limite(y / fim));
  const texto = `${Math.floor(minutos / 60)}h${String(minutos % 60).padStart(2, '0')}`;
  if (mostrador.textContent !== texto) mostrador.textContent = texto;
  hora.classList.toggle('solido', y > faixas[0].de - 20 && y < faixas.at(-1).ate - altura * 0.1);
  hora.classList.toggle('visivel', deitado.matches || y > altura * 0.35);
}

// Sem suavização: a tela para junto com o dedo. A inércia já vem do sistema.
function quadro() {
  pedido = 0;
  desenhar(scrollY);
}
function acordar() {
  pedido ||= requestAnimationFrame(quadro);
}

medir();
addEventListener('scroll', acordar, { passive: true });
addEventListener('resize', medir);
new ResizeObserver(medir).observe(document.querySelector('main'));
document.addEventListener('visibilitychange', acordar);
// O pôster pinta primeiro; os vídeos só entram depois que a página carregou.
addEventListener('load', () => {
  montar(comodos[0]);
  acordar();
  setTimeout(() => { comodos.slice(1).forEach(montar); acordar(); }, 1200);
});
document.querySelector('[data-demo]').addEventListener('click', (e) => {
  e.currentTarget.nextElementSibling.textContent = 'Modelo de demonstração: aqui abre o WhatsApp da clínica.';
});

const acende = new IntersectionObserver((vistos) => vistos.forEach(({ isIntersecting, target }) => {
  if (isIntersecting) { target.classList.add('aceso'); acende.unobserve(target); }
}), { threshold: 0.6 });
document.querySelectorAll('.feixes li').forEach((li) => acende.observe(li));

const frestas = [...document.querySelectorAll('.fresta')];
const abrir = (alvo) => frestas.forEach((f) => f.setAttribute('aria-expanded', f === alvo));
frestas.forEach((f) => {
  f.addEventListener('click', () => abrir(f));
  f.addEventListener('pointerenter', (e) => { if (e.pointerType === 'mouse') abrir(f); });
});

const planta = document.querySelector('.planta');
const salas = [...planta.querySelectorAll('a')].map((a) => ({ a, alvo: document.querySelector(a.hash) }));
function marcarSala() {
  const atual = salas.filter((s) => s.alvo.getBoundingClientRect().top < altura * 0.5)
    .sort((a, b) => b.alvo.offsetTop - a.alvo.offsetTop)[0];
  salas.forEach((s) => s.a.toggleAttribute('aria-current', s === atual));
  atual?.a.setAttribute('aria-current', 'location');
}
document.querySelectorAll('[data-planta]').forEach((b) => b.addEventListener('click', () => { marcarSala(); planta.showModal(); }));
planta.addEventListener('click', (e) => { if (e.target === planta || e.target.closest('a')) planta.close(); });

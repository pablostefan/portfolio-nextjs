// Aurora: a rolagem clareia o céu (48 quadros) e faz cada frase nascer no horizonte.
const QUADROS = 48;
const HORIZONTE = 0.535;
const calmo = matchMedia('(prefers-reduced-motion: reduce)').matches;
const pasta = matchMedia('(min-aspect-ratio: 1/1)').matches ? 'd' : 'm';
const noite = document.querySelector('.noite');
const palco = document.querySelector('.palco');
const sombra = document.querySelector('.sombra');
const marca = document.querySelector('.marca');
const tela = document.querySelector('canvas.ceu');
const pincel = tela.getContext('2d', { alpha: true });
const menu = document.querySelector('.horizonte');
const sol = menu.querySelector('i');
const rodape = document.querySelector('footer');
const letreiros = [...document.querySelectorAll('.poente p')];
const paradas = [...menu.querySelectorAll('a')].map((a) => ({ a, alvo: document.querySelector(a.hash), topo: 0, x: 0 }));
const fotos = [];
let pedido = 0;
let ultimoCeu = -1;
let carregados = 0;

const limite = (v) => Math.min(1, Math.max(0, v));
const suave = (v) => v * v * (3 - 2 * v);

const cenas = [...document.querySelectorAll('.cena')].map((el) => {
  const reflexo = el.querySelector('.acima').cloneNode(true);
  reflexo.className = 'reflexo';
  reflexo.setAttribute('aria-hidden', 'true');
  reflexo.querySelectorAll('img').forEach((i) => { i.alt = ''; });
  reflexo.querySelector('h1,h2').setAttribute('role', 'presentation');
  el.append(reflexo);
  return { el, sobem: [...el.querySelectorAll('.sobe')], legenda: el.querySelector('.legenda') };
});

function pintar(indice, alfa) {
  let foto = null;
  for (let d = 0; d < QUADROS && !foto; d++) foto = fotos[indice - d] || fotos[indice + d];
  if (!foto) return;
  const escala = Math.max(tela.width / foto.naturalWidth, tela.height / foto.naturalHeight);
  const w = foto.naturalWidth * escala;
  const h = foto.naturalHeight * escala;
  pincel.globalAlpha = alfa;
  pincel.drawImage(foto, (tela.width - w) / 2, (tela.height - h) * HORIZONTE, w, h);
}

function ceu(p) {
  // A noite cede aos poucos e o amanhecer acelera até o fim, sem trecho parado.
  const q = p ** 1.5 * (QUADROS - 1);
  if (Math.abs(q - ultimoCeu) < 0.01) return;
  ultimoCeu = q;
  const base = Math.floor(q);
  pintar(base, 1);
  if (q > base) pintar(base + 1, q - base);
}

function frases(p) {
  const s = p * cenas.length;
  cenas.forEach(({ el, sobem, legenda }, i) => {
    const entra = i === 0 ? 1 : suave(limite((s - i) / 0.42 + 0.2));
    const sai = i === cenas.length - 1 ? 0 : suave(limite((s - i - (i ? 0.56 : 0.28)) / (i ? 0.36 : 0.64)));
    const visivel = entra > 0 && sai < 1;
    el.style.visibility = visivel ? 'visible' : 'hidden';
    if (!visivel) return;
    sobem.forEach((n) => { n.style.transform = `translate3d(0,${(1 - entra + sai) * 104}%,0)`; });
    legenda.style.opacity = suave(limite(entra * 2 - 1)) * (1 - sai);
  });
}

function desenhar(p) {
  ceu(p);
  frases(p);
  sombra.style.opacity = 1 - suave(limite((p - 0.6) / 0.3));
  marca.style.color = p > 0.83 && innerWidth >= innerHeight ? '#14203a' : '';
}

const progresso = () => limite(-noite.getBoundingClientRect().top / (noite.offsetHeight - palco.offsetHeight));

// Sem suavização: a tela para junto com o dedo. A inércia já vem do sistema.
function quadro() {
  pedido = 0;
  const resto = noite.getBoundingClientRect().bottom;
  if (resto > 0) desenhar(progresso());
  navegar(resto);
}

// O sol anda pela linha do menu na mesma medida em que a página anda entre os capítulos.
function navegar(resto) {
  menu.classList.toggle('visivel', resto < innerHeight * 0.4);
  const y = scrollY + innerHeight * 0.4;
  const i = Math.max(0, paradas.findLastIndex((q) => q.topo <= y));
  const de = paradas[i];
  const ate = paradas[i + 1] || de;
  const f = ate === de ? 0 : limite((y - de.topo) / (ate.topo - de.topo));
  sol.style.transform = `translate3d(${de.x + (ate.x - de.x) * f}px,0,0)`;
  paradas.forEach((q) => { if (q === de) q.a.setAttribute('aria-current', 'true'); else q.a.removeAttribute('aria-current'); });
  const fim = limite((innerHeight - rodape.getBoundingClientRect().top) / rodape.offsetHeight);
  if (fim) letreiros.forEach((l) => { l.style.transform = `translate3d(0,${(1 - suave(limite(fim * 1.8 - 0.6))) * 90}%,0)`; });
}
function acordar() {
  pedido ||= requestAnimationFrame(quadro);
}

function medir() {
  const densidade = Math.min(devicePixelRatio || 1, 1.5);
  tela.width = Math.round(palco.clientWidth * densidade);
  tela.height = Math.round(palco.clientHeight * densidade);
  ultimoCeu = -1;
  paradas.forEach((q) => {
    q.topo = q.alvo.getBoundingClientRect().top + scrollY;
    q.x = q.a.offsetLeft + q.a.offsetWidth / 2;
  });
  acordar();
}

// Primeiro um quadro a cada oito, depois os que faltam: quem rola depressa sempre tem um céu próximo.
async function carregar() {
  const ordem = [...new Set([8, 4, 2, 1].flatMap((n) => Array.from({ length: Math.ceil(QUADROS / n) }, (_, i) => i * n)).concat(QUADROS - 1))];
  const buscar = async () => {
    while (ordem.length) {
      const i = ordem.shift();
      const img = new Image();
      img.src = `midia/${pasta}/${String(i + 1).padStart(2, '0')}.webp`;
      try { await img.decode(); fotos[i] = img; carregados++; } catch { continue; }
      if (carregados % 6 === 0 || carregados === 1) { ultimoCeu = -1; acordar(); }
    }
  };
  await Promise.all([buscar(), buscar(), buscar(), buscar()]);
  ultimoCeu = -1;
  acordar();
}

medir();
addEventListener('scroll', acordar, { passive: true });
const vigia = new ResizeObserver(medir);
vigia.observe(palco);
vigia.observe(document.querySelector('main'));
if (document.readyState === 'complete') carregar(); else addEventListener('load', carregar);
document.querySelector('[data-demo]').addEventListener('click', (e) => {
  e.currentTarget.nextElementSibling.textContent = 'Modelo de demonstração: aqui o combinado abre pronto no WhatsApp da clínica.';
});

const medos = [...document.querySelectorAll('.medos button')];
const subir = (alvo) => medos.forEach((m) => m.setAttribute('aria-expanded', m === alvo));
medos.forEach((m) => {
  m.addEventListener('click', () => subir(m));
  m.parentElement.addEventListener('pointerenter', (e) => {
    if (e.pointerType === 'mouse' && matchMedia('(min-aspect-ratio: 1/1)').matches) subir(m);
  });
});

document.querySelectorAll('[data-opcoes]').forEach((b) => b.addEventListener('click', () => {
  const opcoes = b.dataset.opcoes.split('|');
  b.textContent = opcoes[(opcoes.indexOf(b.textContent) + 1) % opcoes.length];
}));

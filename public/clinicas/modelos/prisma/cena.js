// Prisma: a rolagem gira o vidro. Cada terço de volta traz outra face, outro sorriso e outra palavra.
const calmo = matchMedia('(prefers-reduced-motion: reduce)').matches;
const giro = document.querySelector('.giro');
const palco = document.querySelector('.palco');
const tela = document.querySelector('canvas');
const faces = [...document.querySelectorAll('.face')];
const botoes = [...document.querySelectorAll('.faces button')];
const reserva = document.querySelector('.reserva');
const PALAVRAS = ['Prisma', 'Alinhar', 'Restaurar', 'Clarear'];
let vidro = criarVidro(tela);
let fotos = [];
let s = 0;
let escala = 1;
let visivel = true;
let pedido = 0;
let antes = 0;
let lentos = 0;

const limite = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v));
const suave = (v) => v * v * (3 - 2 * v);
// Desacelera em cada face, mas nunca para: todo passo da rolagem move alguma coisa.
const patamar = (v) => v - 0.6 * Math.sin(v * Math.PI * 2) / (Math.PI * 2);

function desenharPalavras() {
  const c = document.createElement('canvas');
  c.width = 2048; c.height = 2048;
  const x = c.getContext('2d');
  x.fillStyle = '#000'; x.fillRect(0, 0, 2048, 2048);
  x.fillStyle = '#fff'; x.textAlign = 'center'; x.textBaseline = 'middle';
  PALAVRAS.forEach((p, i) => {
    x.font = '500 300px Archivo';
    const corpo = Math.min(430, 300 * 1960 / x.measureText(p).width);
    x.font = `500 ${corpo}px Archivo`;
    x.fillText(p, 1024, 512 * i + 270);
  });
  return c;
}

const rotacao = (ax, ay, az) => {
  const [a, b, c, d, e, f] = [Math.cos(ax), Math.sin(ax), Math.cos(ay), Math.sin(ay), Math.cos(az), Math.sin(az)];
  return new Float32Array([c * e, a * f + b * d * e, b * f - a * d * e, -c * f, a * e - b * d * f, b * e + a * d * f, d, -b * c, a * c]);
};

function medir() {
  if (!vidro) return;
  const w = palco.clientWidth;
  const h = palco.clientHeight;
  const densidade = Math.min(devicePixelRatio || 1, w < 800 ? 1.5 : 2, Math.sqrt(3.2e6 / (w * h))) * escala;
  tela.width = Math.round(w * densidade);
  tela.height = Math.round(h * densidade);
  const { gl, u } = vidro;
  const deitado = w > h;
  const raio = (deitado ? Math.min(h * 0.29, w * 0.2) : Math.min(w * 0.42, h * 0.19)) * densidade;
  gl.viewport(0, 0, tela.width, tela.height);
  gl.uniform2f(u.tela, tela.width, tela.height);
  gl.uniform2f(u.centro, tela.width * (deitado ? 0.6 : 0.5), tela.height * (deitado ? 0.56 : 0.62));
  gl.uniform1f(u.raio, raio);
  gl.uniform1f(u.larguraPalavra, (deitado ? Math.min(tela.width * 0.72, raio * 4.2) : tela.width * 0.97) / raio);
  acordar();
}

function pintar(tempo) {
  const { gl, u, usar, desenhar } = vidro;
  const p = patamar(s);
  const mexe = calmo ? 0 : Math.sin(tempo * 0.0006);
  const angulo = (p * 0.8 + s * 0.2) * Math.PI * 2 / 3 + 0.34 + mexe * 0.07;
  gl.uniformMatrix3fv(u.pose, false, rotacao(0.16 + mexe * 0.03, angulo, -0.3 + Math.sin(s * 1.4) * 0.12));
  gl.uniform1f(u.giro, angulo);
  gl.uniform1f(u.passo, Math.min(p, 2.9999));
  // A abertura e a primeira face dividem o mesmo retrato; depois, um por face.
  const foto = Math.max(0, p - 1);
  const i = Math.min(1, Math.floor(foto));
  usar(0, 'fotoA', fotos[i]);
  usar(1, 'fotoB', fotos[i + 1]);
  gl.uniform1f(u.mistura, suave(limite((foto - i - 0.3) / 0.4)));
  desenhar();
}

function textos() {
  faces.forEach((f, i) => {
    const a = suave(limite(1 - (Math.abs(s - i - (i ? 0.05 : 0)) - 0.45) / 0.05));
    f.style.visibility = a > 0 ? 'visible' : 'hidden';
    f.style.opacity = a;
    f.style.transform = `translate3d(0,${(i - s) * 40}px,0)`;
  });
  botoes.forEach((b, i) => {
    b.style.setProperty('--cheio', limite(s - i));
    if (Math.round(s) === i + 1) b.setAttribute('aria-current', 'true'); else b.removeAttribute('aria-current');
  });
}

// Aparelho que não acompanha desenha com menos pontos, em vez de engasgar.
function aliviar(dt) {
  lentos = dt > 0.022 ? lentos + 1 : Math.max(0, lentos - 0.5);
  if (lentos > 12 && escala > 0.5) { escala *= 0.82; lentos = 0; medir(); }
}

const progresso = () => limite(-giro.getBoundingClientRect().top / (giro.offsetHeight - palco.offsetHeight)) * 3.05;

function quadro(agora) {
  const dt = (agora - antes) / 1000;
  antes = agora;
  // Sem suavização: o vidro para junto com o dedo. A inércia já vem do sistema.
  s = Math.min(3, progresso());
  textos();
  const comVidro = vidro && fotos.length === 3;
  if (comVidro) { pintar(agora); if (dt < 0.2) aliviar(dt); }
  const segue = visivel && !document.hidden && comVidro && !calmo;
  pedido = segue ? requestAnimationFrame(quadro) : 0;
}
function acordar() {
  if (!pedido) { antes = performance.now(); pedido = requestAnimationFrame(quadro); }
}

function semVidro() {
  vidro = null;
  tela.hidden = true;
  document.documentElement.classList.remove('com-vidro');
  reserva.src = 'midia/face-1.webp';
  reserva.hidden = false;
}

async function preparar() {
  const carregar = async (i) => { const img = new Image(); img.src = `midia/face-${i}.webp`; await img.decode(); return img; };
  const [imagens] = await Promise.all([Promise.all([1, 2, 3].map(carregar)), document.fonts.load('500 300px Archivo')]);
  fotos = imagens.map((i) => vidro.textura(i));
  vidro.usar(2, 'palavras', vidro.textura(desenharPalavras(), false));
  medir();
  tela.classList.add('pronto');
}

if (vidro) {
  document.documentElement.classList.add('com-vidro');
  preparar().catch(semVidro);
  tela.addEventListener('webglcontextlost', semVidro);
} else semVidro();

addEventListener('scroll', acordar, { passive: true });
document.addEventListener('visibilitychange', acordar);
new ResizeObserver(medir).observe(palco);
new IntersectionObserver(([e]) => { visivel = e.isIntersecting; acordar(); }).observe(palco);
botoes.forEach((b) => b.addEventListener('click', () => {
  const curso = giro.offsetHeight - palco.offsetHeight;
  scrollTo({ top: giro.offsetTop + curso * (Number(b.dataset.ir) + 0.02) / 3.05, behavior: calmo ? 'auto' : 'smooth' });
}));
document.querySelector('[data-demo]').addEventListener('click', (e) => {
  e.currentTarget.nextElementSibling.textContent = 'Modelo de demonstração: aqui abre o WhatsApp da clínica.';
});
acordar();

// Capítulos depois da abertura: rotina, menu e janela embaçada.
const $ = (s, em = document) => em.querySelector(s);
const todos = (s, em = document) => [...em.querySelectorAll(s)];

function rotina() {
  const caixa = $('.rotina');
  const botoes = todos('.horas button', caixa);
  const escolher = (hora) => {
    caixa.dataset.hora = hora;
    botoes.forEach((b) => b.setAttribute('aria-pressed', b.dataset.hora === hora));
    todos('.passos ol', caixa).forEach((ol) => { ol.hidden = !ol.classList.contains(hora); });
  };
  botoes.forEach((b) => b.addEventListener('click', () => escolher(b.dataset.hora)));
}

function menu() {
  const pingo = $('.pingo');
  const botao = $('button', pingo);
  const nav = $('nav', pingo);
  const abrir = (sim) => { nav.hidden = !sim; botao.setAttribute('aria-expanded', sim); };
  botao.addEventListener('click', () => abrir(nav.hidden));
  nav.addEventListener('click', () => abrir(false));
  document.addEventListener('pointerdown', (e) => { if (!pingo.contains(e.target)) abrir(false); });
  document.addEventListener('keydown', (e) => {
    if (e.key !== 'Escape' || nav.hidden) return;
    abrir(false);
    botao.focus();
  });
  acompanhar(pingo, nav, abrir);
}

// O pingo aparece depois da abertura e mostra o capítulo que cruza o meio da tela.
function acompanhar(pingo, nav, abrir) {
  const nome = $('.onde', pingo);
  const marcar = (alvo) => {
    nome.textContent = alvo.dataset.nome;
    todos('a', nav).forEach((a) => a.toggleAttribute('aria-current', a.hash === `#${alvo.id}`));
  };
  const meio = new IntersectionObserver((vistos) => {
    vistos.filter((v) => v.isIntersecting).forEach((v) => {
      const abertura = !v.target.dataset.nome;
      pingo.hidden = abertura;
      if (abertura) abrir(false); else marcar(v.target);
    });
  }, { rootMargin: '-50% 0px -50% 0px' });
  [$('.percurso'), ...todos('[data-nome]')].forEach((s) => meio.observe(s));
}

function contato() {
  const botao = $('[data-demo2]');
  botao.addEventListener('click', () => {
    botao.nextElementSibling.textContent = 'Modelo de demonstração: aqui abre o WhatsApp da clínica.';
  });
}

// O vapor é a própria foto reduzida a poucos pixels e clareada. Escrever e passar a mão apagam o vapor.
function embacar(tela, foto) {
  const c = tela.getContext('2d');
  const w = tela.clientWidth;
  const h = tela.clientHeight;
  const ratio = Math.min(devicePixelRatio, 1.5);
  tela.width = w * ratio;
  tela.height = h * ratio;
  c.setTransform(ratio, 0, 0, ratio, 0, 0);
  const mini = document.createElement('canvas');
  mini.width = 24;
  mini.height = Math.max(8, Math.round(24 * h / w));
  const escala = Math.max(w / foto.naturalWidth, h / foto.naturalHeight);
  const lado = w / escala;
  const alto = h / escala;
  mini.getContext('2d').drawImage(foto, (foto.naturalWidth - lado) / 2, foto.naturalHeight - alto, lado, alto, 0, 0, mini.width, mini.height);
  c.imageSmoothingQuality = 'high';
  c.drawImage(mini, 0, 0, w, h);
  c.fillStyle = 'rgb(222 229 228 / .8)';
  c.fillRect(0, 0, w, h);
  c.globalCompositeOperation = 'destination-out';
  escrever(c, w, h);
  return c;
}

function escrever(c, w, h) {
  const corpo = Math.min(w * 0.255, h * 0.5);
  const base = h * (w < h ? 0.4 : 0.36) + corpo * 0.2;
  c.textAlign = 'center';
  c.font = `400 ${corpo}px "Hedvig Letters Serif", Georgia, serif`;
  c.fillText('Orvalho', w / 2, base);
  const largura = c.measureText('Orvalho').width;
  // Água que escorre das letras: posição na palavra e comprimento.
  [[0.1, 0.5], [0.3, 0.24], [0.63, 0.66], [0.93, 0.34]].forEach(([x, longe]) => {
    const px = w / 2 + largura * (x - 0.5);
    const raio = Math.max(1.6, corpo * 0.011);
    c.fillRect(px - raio * 0.6, base - corpo * 0.03, raio * 1.2, corpo * longe);
    c.beginPath();
    c.ellipse(px, base + corpo * longe, raio * 1.5, raio * 2.3, 0, 0, 7);
    c.fill();
  });
}

function passarMao(c, de, para) {
  const passos = Math.ceil(Math.hypot(para.x - de.x, para.y - de.y) / 8) || 1;
  const raio = 34;
  for (let i = 1; i <= passos; i += 1) {
    const x = de.x + (para.x - de.x) * i / passos;
    const y = de.y + (para.y - de.y) * i / passos;
    const g = c.createRadialGradient(x, y, raio * 0.35, x, y, raio);
    g.addColorStop(0, 'rgb(0 0 0 / .6)');
    g.addColorStop(1, 'rgb(0 0 0 / 0)');
    c.fillStyle = g;
    c.fillRect(x - raio, y - raio, raio * 2, raio * 2);
  }
}

function janela() {
  const tela = $('.vidro canvas');
  const foto = $('.vidro img');
  let c = null;
  let largura = 0;
  let antes = null;
  const preparar = async () => {
    if (tela.clientWidth === largura) return;
    largura = tela.clientWidth;
    await Promise.all([foto.decode().catch(() => {}), document.fonts.load('40px "Hedvig Letters Serif"')]);
    if (foto.naturalWidth) c = embacar(tela, foto);
  };
  const perto = new IntersectionObserver(([v]) => {
    if (!v.isIntersecting) return;
    perto.disconnect();
    foto.loading = 'eager';
    preparar();
    addEventListener('resize', preparar);
  }, { rootMargin: '100% 0px' });
  perto.observe(tela);
  const ponto = (e) => ({ x: e.offsetX, y: e.offsetY });
  tela.addEventListener('pointerdown', (e) => { antes = ponto(e); });
  tela.addEventListener('pointerleave', () => { antes = null; });
  tela.addEventListener('pointermove', (e) => {
    const agora = ponto(e);
    if (c && antes) passarMao(c, antes, agora);
    antes = agora;
  });
}

rotina();
menu();
contato();
janela();

// Prisma, capítulos: a chapa acende com a rolagem, a queixa abre em raios e o nome volta a ser luz branca no fim.
(() => {
  const QUEIXAS = [
    ['Mordida, espaço e quanto cada dente precisa andar.', '', 'Gengiva firme antes de mover qualquer dente.'],
    ['', 'Resina ou coroa, conforme o que sobrou do dente.', 'Canal e raiz, se a dor continuar.'],
    ['Os vizinhos, que costumam tombar para o buraco.', 'Osso, implante e a coroa por cima.', 'A gengiva em volta do implante.'],
    ['', 'Mancha de dentro não sai com gel. Aí se fala em faceta.', 'Limpeza primeiro, depois o tom.'],
    ['Aparelho que dificulta a escova, se houver.', '', 'Limpeza profunda e retorno para conferir.'],
  ];
  const um = (s) => document.querySelector(s);
  const chapa = um('.chapa');
  const achados = [...document.querySelectorAll('.achados li')];
  const quem = um('.quem');
  const raios = um('.raios');
  const botoes = [...document.querySelectorAll('.queixas button')];
  const artigos = [...document.querySelectorAll('.olhares article')];
  const nome = um('.nome-luz');
  const leque = um('.leque');
  const abrir = leque.querySelector('button');
  const links = [...leque.querySelectorAll('a')];
  const LUGARES = [0.08, 0.27, 0.5, 0.74];
  const limite = (v) => Math.min(1, Math.max(0, v));
  let queixa = 0;
  let pedido = 0;

  function tracar() {
    const base = quem.getBoundingClientRect();
    const caixa = (el) => { const r = el.getBoundingClientRect(); return { e: r.left - base.left, d: r.right - base.left, t: r.top - base.top, b: r.bottom - base.top, m: (r.top + r.bottom) / 2 - base.top }; };
    const deitado = innerWidth >= innerHeight;
    const v = caixa(um('.cristal'));
    const meio = (v.e + v.d) / 2;
    const b = caixa(botoes[queixa]);
    const entrada = [meio - (v.d - v.e) * 0.25, v.m];
    const inicio = deitado ? `M${b.d + 14} ${b.m}H${Math.max(b.d + 24, caixa(um('.queixas')).d)}` : `M${b.e - 8} ${b.m}H${b.e - 18}`;
    const saida = [meio + (v.d - v.e) * 0.25, v.m];
    const leques = artigos.map((a, i) => {
      if (!QUEIXAS[queixa][i]) return '';
      const r = caixa(a);
      const y = saida[1] + (i - 1) * 7;
      return `<path d="M${saida[0]} ${y - 3.5}L${r.e} ${r.t}V${r.b}L${saida[0]} ${y + 3.5}Z" fill="url(#raio${i})"/>`;
    }).join('');
    const tons = artigos.map((a, i) => {
      const cor = a.style.getPropertyValue('--cor');
      return `<linearGradient id="raio${i}"><stop stop-color="${cor}"/><stop offset="1" stop-color="${cor}" stop-opacity=".28"/></linearGradient>`;
    }).join('');
    raios.innerHTML = `<defs>${tons}</defs><path class="entra" d="${inicio}L${entrada}"/>${leques}<path class="vidro" d="M${meio} ${v.t}L${v.d} ${v.b}H${v.e}Z"/><path d="M${entrada}L${saida[0]} ${saida[1] - 9}V${saida[1] + 9}Z" fill="#101213" opacity=".16"/>`;
  }

  function escolher(i) {
    queixa = i;
    botoes.forEach((b, k) => b.setAttribute('aria-pressed', k === i));
    artigos.forEach((a, k) => {
      const texto = QUEIXAS[i][k];
      a.classList.toggle('dentro', Boolean(texto));
      a.querySelector('.olha').textContent = texto || 'Desta vez, não precisa.';
    });
    tracar();
  }

  function rolar() {
    pedido = 0;
    const h = innerHeight;
    const c = chapa.getBoundingClientRect();
    const n = nome.getBoundingClientRect();
    const fim = um('.fim').getBoundingClientRect();
    if (c.bottom > 0 && c.top < h) {
      // Começa quando a chapa aparece por inteiro e termina antes de ela sair.
      const x = limite((h * 0.95 - c.bottom + c.height * 0.35) / (h * 0.95 - c.height * 0.3));
      chapa.style.setProperty('--x', x.toFixed(4));
      const perto = LUGARES.reduce((m, l, i) => (Math.abs(l - x) < Math.abs(LUGARES[m] - x) ? i : m), 0);
      achados.forEach((a, i) => a.classList.toggle('agora', i === perto));
    }
    const resta = document.documentElement.scrollHeight - h - scrollY;
    if (n.top < h) nome.style.setProperty('--d', limite(resta / (n.height * 1.1)).toFixed(4));
    leque.classList.toggle('fora', um('.exame').getBoundingClientRect().top < h * 0.4 && fim.top > h * 0.5);
    leque.style.setProperty('--gira', `${scrollY * 0.12}deg`);
    let atual = -1;
    links.forEach((l, i) => { if (um(l.hash).getBoundingClientRect().top < h * 0.5) atual = i; });
    links.forEach((l, i) => (i === atual ? l.setAttribute('aria-current', 'true') : l.removeAttribute('aria-current')));
  }

  function menu(aberto) {
    leque.classList.toggle('aberto', aberto);
    abrir.setAttribute('aria-expanded', aberto);
    abrir.setAttribute('aria-label', aberto ? 'Fechar capítulos' : 'Abrir capítulos');
  }

  botoes.forEach((b, i) => b.addEventListener('click', () => escolher(i)));
  abrir.addEventListener('click', () => menu(!leque.classList.contains('aberto')));
  links.forEach((l) => l.addEventListener('click', () => menu(false)));
  addEventListener('keydown', (e) => { if (e.key === 'Escape' && leque.classList.contains('aberto')) { menu(false); abrir.focus(); } });
  document.addEventListener('click', (e) => { if (!leque.contains(e.target)) menu(false); });
  addEventListener('scroll', () => { pedido ||= requestAnimationFrame(rolar); }, { passive: true });
  new ResizeObserver(() => { tracar(); rolar(); }).observe(quem);
  escolher(0);
  rolar();
})();

// Quintal: menu, botão do topo, comida que se morde e aviso do modelo. A rolagem é a do navegador.
document.documentElement.classList.add('js');
const menu = document.querySelector('#menu');
const abre = document.querySelector('.abre');
const curto = document.querySelector('.curto');

function alternar(aberto) {
  menu.classList.toggle('aberto', aberto);
  abre.setAttribute('aria-expanded', aberto);
  abre.textContent = aberto ? 'Fechar' : 'Menu';
}
abre.addEventListener('click', () => alternar(!menu.classList.contains('aberto')));
menu.addEventListener('click', (e) => { if (e.target.closest('a')) alternar(false); });
document.addEventListener('click', (e) => { if (!e.target.closest('.topo')) alternar(false); });
document.addEventListener('keydown', (e) => {
  if (e.key !== 'Escape' || !menu.classList.contains('aberto')) return;
  alternar(false);
  abre.focus();
});

// O botão do topo só aparece quando nenhum outro pedido de contato está na tela.
const naTela = new Set();
const pedidos = new IntersectionObserver((itens) => {
  itens.forEach((i) => (i.isIntersecting ? naTela.add(i.target) : naTela.delete(i.target)));
  curto.classList.toggle('mostra', naTela.size === 0);
});
document.querySelectorAll('.chamada .botao, .contato').forEach((el) => pedidos.observe(el));

// Cada toque tira um pedaço da comida; depois do terceiro ela volta inteira.
function morder(comida) {
  comida.dataset.mordidas = ((Number(comida.dataset.mordidas) || 0) + 1) % 4;
  comida.classList.remove('treme');
  void comida.offsetWidth;
  comida.classList.add('treme');
}
document.querySelectorAll('.comida').forEach((c) => c.addEventListener('click', () => morder(c)));

// O milho dá a primeira mordida sozinho, para mostrar que dá para morder.
const exemplo = new IntersectionObserver(([i]) => {
  if (!i.isIntersecting) return;
  exemplo.disconnect();
  if (!i.target.dataset.mordidas) morder(i.target);
}, { threshold: 0.8 });
exemplo.observe(document.querySelector('.milho .comida'));

document.querySelector('[data-demo]').addEventListener('click', () => {
  document.querySelector('.aviso').textContent = 'Este é um modelo. No site da clínica, aqui abre a conversa no WhatsApp.';
});

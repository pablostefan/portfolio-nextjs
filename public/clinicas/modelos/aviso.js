// Nos modelos, "falar com a clínica" abre este aviso: a clínica não existe, quem responde é o Pablo.
(() => {
  // O mesmo número de content/site.json (links.whatsapp); e2e/modelos.spec.ts confere.
  const WHATSAPP = 'https://wa.me/5516991373324';
  const model = document.title.split(',')[0];
  const message = `Oi, Pablo. Vi o modelo ${model} e quero conversar sobre um site para a minha clínica.`;

  const css = `
.pv-aviso { margin: auto; width: min(460px, calc(100vw - 32px)); max-height: calc(100dvh - 32px); overflow: auto; padding: 32px; border: 1px solid #2a2f38; border-radius: 0; background: #0a0c10; color: #ecebe6; font: 400 17px/1.5 system-ui, sans-serif; letter-spacing: 0; text-align: left; text-transform: none }
.pv-aviso::backdrop { background: rgb(0 0 0 / .62) }
.pv-aviso h2 { margin: 0 0 12px; font: 400 27px/1.15 system-ui, sans-serif; letter-spacing: -.02em; color: inherit; max-width: none; text-transform: none }
.pv-aviso p { margin: 0 0 24px; color: #a3abb8; font: inherit; max-width: none }
.pv-aviso a, .pv-aviso button { display: block; box-sizing: border-box; width: 100%; margin: 0 0 10px; padding: 14px 18px; border: 1px solid #2a2f38; border-radius: 0; background: none; color: inherit; font: 500 16px/1.25 system-ui, sans-serif; text-align: center; text-decoration: none; cursor: pointer }
.pv-aviso .pv-principal { background: #ff5a1f; border-color: #ff5a1f; color: #0a0c10 }
.pv-aviso button { margin: 0; border-color: transparent; color: #a3abb8 }
.pv-aviso :focus-visible { outline: 2px solid #ecebe6; outline-offset: 2px }`;

  const dialog = document.createElement('dialog');
  dialog.className = 'pv-aviso';
  dialog.setAttribute('aria-labelledby', 'pv-titulo');
  dialog.innerHTML = `
<h2 id="pv-titulo">Este site é um modelo</h2>
<p>A clínica não existe. Se você quer um site assim para a sua, fale comigo. Pablo Stefan, desenvolvedor.</p>
<a class="pv-principal" target="_blank" rel="noopener noreferrer">Falar com o Pablo no WhatsApp</a>
<a href="/clinicas/modelos">Ver os outros modelos</a>
<button type="button">Continuar neste modelo</button>`;
  dialog.querySelector('.pv-principal').href = `${WHATSAPP}?text=${encodeURIComponent(message)}`;
  dialog.addEventListener('click', (e) => {
    if (e.target === dialog || e.target.closest('button')) dialog.close();
  });

  const style = document.createElement('style');
  style.textContent = css;
  document.head.append(style);
  document.body.append(dialog);

  // Na captura, antes do aviso de teste que cada modelo escreve no próprio botão.
  addEventListener('click', (e) => {
    if (!e.target.closest?.('[data-demo], [data-demo2]')) return;
    e.preventDefault();
    e.stopImmediatePropagation();
    dialog.showModal();
  }, true);
})();

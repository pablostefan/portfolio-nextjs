// Copia os modelos de clínica para public/ e ajusta só o HTML: fora do Google, botões com aviso, volta ao catálogo.
// Uso: node scripts/importar-modelos.mjs ../aberturas-clinicas
import { cpSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';

const MODELS = ['casa-lume', 'aurora', 'prisma', 'orvalho', 'quintal'];
const origin = process.argv[2];
if (!origin) throw new Error('Informe a pasta dos modelos: node scripts/importar-modelos.mjs <pasta>');

/** Troca um trecho que precisa existir uma única vez, para uma mudança no modelo não passar em silêncio. */
function swap(html, pattern, to) {
  const found = html.match(new RegExp(pattern, 'g'))?.length ?? 0;
  if (found !== 1) throw new Error(`Esperava 1 trecho ${pattern}, achei ${found}`);
  return html.replace(pattern, to);
}

/** Ajusta a página antes de copiar: se um trecho faltar, nada em public/ muda. */
function adapt(id) {
  let html = readFileSync(join(origin, id, 'index.html'), 'utf8');
  html = swap(html, /<meta name="claude:search"[^>]*>/, '<meta name="robots" content="noindex">');
  html = swap(html, /<\/small>/, ' <a href="/clinicas/modelos">Ver os outros modelos</a></small>');
  return swap(html, /<\/body>/, '<script src="/clinicas/modelos/aviso.js" defer></script>\n</body>');
}

for (const [id, html] of MODELS.map((id) => [id, adapt(id)])) {
  const target = join('public/clinicas/modelos', id);
  rmSync(target, { recursive: true, force: true });
  cpSync(join(origin, id), target, { recursive: true, filter: (path) => !path.endsWith('.DS_Store') });
  writeFileSync(join(target, 'index.html'), html);
}

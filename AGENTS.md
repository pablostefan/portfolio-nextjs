# Portfólio pablostefan.com.br

Portfólio de Pablo Stefan, bilíngue PT/EN: Next.js 16 (App Router), React 19, TypeScript, Three.js, next-intl e CSS próprio em `app/globals.css`. Deploy na Vercel pelo GitHub Actions. Vale para Claude Code, Codex e Antigravity.

## O que ler (só o que a tarefa pede)
- `ESTADO.md`: onde paramos (local, fora do Git); leia para continuar um trabalho e atualize ao fim de cada etapa.
- `docs/parceria.md`: siga em mudança de várias etapas ou troca de ferramenta. Planos em `docs/planos/`.
- `docs/arquitetura.md`, pela seção: 3 pastas; 4 visual, layout e movimento (leia antes de mudar tela); 5 cache e ícones; 6 idiomas e SEO; 7 fontes de dados; 8 variáveis de ambiente.
- `docs/COMO-ATUALIZAR-PERFIL.md`: atualizar `data/profile.json`.

## Pode fazer
- Editar arquivos dentro da estrutura atual, seguindo a direção Núcleo
- Adicionar strings de UI em `messages/pt.json` **e** `messages/en.json` simultaneamente
- Manter textos de capítulos/seções em `content/site.json`

## Não pode fazer
- Usar `yarn` ou `pnpm` — apenas **npm**
- Criar Client Components (`"use client"`) sem necessidade real
- Expor tokens com prefixo `NEXT_PUBLIC_` (exceto `NEXT_PUBLIC_APP_URL` e `NEXT_PUBLIC_ASSET_VERSION`)
- Fazer requests ao LinkedIn no client-side
- Adicionar bibliotecas de UI externas (shadcn, MUI, Chakra)
- Alterar a paleta de cores (`content/site.json` → `theme`) sem aprovação explícita, nem fixar cor em componente
- Sobre o SOMA e o trabalho atual na XP, publicar só o que a própria XP já divulgou (soma.xpi.com.br, blog medium.com/xp-inc, imprensa da XP). Nada de números internos, ferramentas internas ou ligação do SOMA com uma tecnologia que a XP não citou, mesmo depois de reimportar o LinkedIn
- Commitar `.zip` ou PDFs pessoais

## Convenções de Código
- Todo plano ou especificação diz, antes do código, quais módulos muda, que decisão cada módulo novo esconde e que dependência nova cria.
- O plano também diz onde fica a regra de negócio, o que é detalhe externo (tela, rede, banco, arquivos) e por que cada interface nova existe.
- A regra de negócio não importa tela, rede, banco nem arquivos; eles é que dependem dela. Interface ou camada nova só para fronteira externa, segunda implementação real ou teste que precise dela.
- Antes de criar módulo ou funcionalidade, diga em uma linha que decisão ele esconde dos outros. Organize por funcionalidade: o que muda junto fica junto.
- Um módulo usa outro só pela entrada pública, sem ciclo. Entre partes distantes (pacote, serviço, sistema externo), use contrato. Não abstraia o que quase nunca muda.
- Se o projeto tem `modulos.json`, siga-o. Dependência nova entre módulos exige mudar o mapa com o motivo; me mostre antes de terminar.
- Componentes: **named export** (exceto rotas/layouts especiais do Next.js)
- Props: interface TypeScript explícita
- Animações: sempre respeitar `prefers-reduced-motion`
- Acessibilidade: único `<h1>`, `aria-label` em navegações/ícones, `alt` descritivo em imagens, `target="_blank" rel="noopener noreferrer"` em links externos

## Antes de terminar
- Rode `npx tsc --noEmit && npm run build && npm run test:e2e` (o CI do PR roda os três). Deploy é automático no push para `main`. Deploys e logs da Vercel: skill `vercel`.
- Mudou tela: valide em 375×667, 390×844, 844×390, 860×720, 1024×768, 1280×720, 1440×900 e 1920×1080, sem rolagem lateral, erro no console ou texto sobreposto.

## Comandos

```bash
npm install           # Instalar dependências
npm run dev           # Dev local (http://localhost:3000)
npm run build         # Build de produção
npx tsc --noEmit      # Type-check
npm run test:e2e      # Playwright + axe (depois do build; 1ª vez: npx playwright install chromium)
```

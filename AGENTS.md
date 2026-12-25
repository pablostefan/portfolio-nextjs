# AGENTS.md — Portfólio pablostefan.com.br

> Documento de contexto para agentes de IA.
> Leia este arquivo inteiro antes de qualquer alteração no projeto.

---

## 1. Visão Geral

Portfólio pessoal auto-atualizado de **Pablo Stefan** (Software Architect - Mobile/Flutter @ XP Inc).
Construído com **Next.js 16 (App Router)**, direção visual **Núcleo** (peças de interface em 3D que se encaixam num celular com Three.js; escuro, vidro preto e cromo, laranja `#FF5A1F` de acento), bilíngue **PT/EN**.

| Item | Valor |
|------|-------|
| URL produção | `https://pablostefan.com.br` |
| Repositório | `https://github.com/pablostefan/portfolio-nextjs` |
| Deploy | Vercel (região `gru1`) |
| GitHub username | `pablostefan` |
| LinkedIn | `in/pablosgpereira` |
| Email | `pablo.stefan.dev@gmail.com` |
| Medium | `https://medium.com/@pablo.stefan` |

---

## 2. Stack Técnica

| Camada | Tecnologia | Versão |
|--------|-----------|--------|
| Framework | Next.js (App Router, Turbopack) | 16.2 |
| UI | React | 19.2 |
| Linguagem | TypeScript | 5.x |
| Estilos | CSS customizado em `app/globals.css` (tokens vindos de `content/site.json`) | — |
| 3D | Three.js | 0.170 |
| i18n | next-intl | 4.x |
| Fontes | `next/font/google` (`Hanken Grotesk` 300/400/500 + `IBM Plex Mono` 400) | — |
| Package manager | **npm** (nunca yarn/pnpm) | 10.x |
| Deploy | Vercel (via GitHub Actions) | — |
| Node | 22.x | — |

---

## 3. Estrutura de Pastas

```
portfolio-nextjs/
├── app/
│   ├── [locale]/                    # pt | en
│   │   ├── [...rest]/page.tsx       # Fallback para not-found localizado
│   │   ├── layout.tsx               # Fontes, tokens CSS, metadata + ícones versionados
│   │   ├── not-found.tsx            # Página 404 Núcleo
│   │   ├── opengraph-image.tsx      # OG dinâmico (1200×630)
│   │   └── page.tsx                 # Página principal (ISR revalidate = 3600)
│   ├── api/
│   │   ├── github/route.ts          # GET /api/github — projetos do GitHub
│   │   └── linkedin/route.ts        # GET /api/linkedin — headline + foto
│   ├── apple-icon.tsx               # Apple touch icon (180×180 via BrandMark)
│   ├── globals.css                  # Todos os estilos Núcleo
│   ├── layout.tsx                   # Root layout minimal
│   ├── robots.ts                    # /robots.txt
│   └── sitemap.ts                   # /sitemap.xml bilíngue
├── components/
│   └── nucleo/
│       ├── BrandMark.tsx            # Marca Núcleo (apple-icon)
│       ├── EasterEggs.tsx           # Console note, click ripple, Konami, golden hour
│       ├── ScrollShell.tsx          # Scroll → cena 3D, reveal, índice lateral e barra
│       ├── Sections.tsx             # Header, índice, capítulos 3D, blocos sólidos e Footer
│       ├── Stage.tsx                # Canvas WebGL com recovery de contexto
│       ├── Text.tsx                 # Title, Rich e Inline
│       ├── engine.ts                # Cena Three.js e coreografia por capítulo
│       └── scroll.ts                # Estado compartilhado de scroll/impulsos
├── content/
│   └── site.json                    # Textos PT/EN, links, paleta, materiais 3D e fontes
├── data/
│   ├── profile.json                 # Carreira, apps, recomendações, destaques, formação
│   └── certifications.json          # Certificações (pipeline PDF)
├── lib/
│   ├── content.ts                   # getSiteContent(locale): agrega site + profile + GitHub + Medium
│   ├── github.ts                    # Fetch projetos GitHub (ISR)
│   ├── medium.ts                    # Fetch RSS do Medium (ISR)
│   ├── linkedin.ts                  # Fetch LinkedIn /v2/me (API route)
│   ├── credly.ts                    # Helper Credly (reservado para certificações)
│   └── utils.ts                     # Helpers gerais
├── messages/
│   ├── pt.json                      # Strings de UI em português
│   └── en.json                      # Strings de UI em inglês
├── public/
│   ├── icon.svg                     # Favicon vetorial Núcleo (versionado via ?v=...)
│   ├── favicon.ico                  # Favicon fallback (versionado via ?v=...)
│   ├── projects/                    # Capas 900×900 dos apps nas lojas
│   └── readme-banner.png            # Banner do README
├── scripts/                         # Parsers de LinkedIn/certificados e enriquecimento IA
├── .github/workflows/               # deploy.yml, update-profile*.yml, update-certifications.yml
├── proxy.ts                         # Redirect / → /pt ou /en (next-intl, Next 16)
├── i18n.ts                          # Configuração next-intl
├── next.config.ts                   # Headers de segurança, cache-control e assetVersion
├── vercel.json                      # Região gru1 e headers de API/robôs
└── AGENTS.md                        # Este arquivo
```

---

## 4. Design System — Núcleo

A referência da direção é o próprio site (`components/nucleo/` e `app/globals.css`).

- **Cores**: vêm de `content/site.json` → `theme` (`bg #0A0C10`, `ink #ECEBE6`, `muted #A3ABB8`, `line #2A2F38`, `accent #FF5A1F`, `onaccent #0A0C10`) e são injetadas como variáveis CSS no layout. Materiais 3D em `theme.scene`. Não hardcodar cores em componentes. Tema único (escuro).
- **Tipografia**: Hanken Grotesk 300 (display, palavra de destaque em laranja, sem itálico) e 400/500 (corpo), IBM Plex Mono (rótulos 11px, caixa alta).
- **Layout por formato de tela** (mesma regra no CSS e no `layout()` do engine): proporção `< 0.9` = empilhado (celular no topo, texto embaixo); senão = largo (texto à esquerda, celular no terço direito). Peças soltas nunca passam por cima do texto.
- **Índice lateral**: lista todos os capítulos 3D e blocos sólidos visíveis (Trabalho/Apps, Trajetória, Código aberto, Recomendações, Escritos e Contato), ocultando-se automaticamente em `max-width: 1080px` ou `max-aspect-ratio: 9/10` para nunca sobrepor o texto.
- **Movimento**: curva `cubic-bezier(.2, .7, .1, 1)`; suavização por tempo (igual em 30/60/120 Hz). Sempre respeitar `prefers-reduced-motion`.
- **Testes de tela**: validar em 375×667, 390×844, 844×390, 860×720, 1024×768, 1280×720, 1440×900 e 1920×1080 (sem rolagem lateral, sem erro no console, texto sem sobreposição).

---

## 5. Cache e Atualização Automática por Deploy

Para evitar ter que limpar o cache manualmente ao publicar uma nova versão:

1. **Ícones e favicons versionados por build**: `next.config.ts` gera `NEXT_PUBLIC_ASSET_VERSION` a partir de `VERCEL_GIT_COMMIT_SHA` (ou `VERCEL_DEPLOYMENT_ID` / timestamp) e `app/[locale]/layout.tsx` anexa `?v=${NEXT_PUBLIC_ASSET_VERSION}` em `/icon.svg` e `/favicon.ico`. Como a URL muda a cada deploy, o navegador baixa o ícone novo imediatamente.
2. **Revalidação obrigatória para arquivos sem hash**: `next.config.ts` envia `Cache-Control: public, max-age=0, must-revalidate` em `/favicon.ico`, `/icon.svg`, `/apple-icon` e `/projects/:path*`.
3. **Chunks estáticos e `next/image`**: `/_next/static/*` usa hash de conteúdo automático e `next/image` usa `?dpl=<deploymentId>` na Vercel.
4. **ISR na Vercel**: o cache de ISR (`export const revalidate = 3600`) tem escopo por deployment — todo novo deploy já começa com cache limpo automaticamente.

---

## 6. Internacionalização (i18n) e SEO

- **Biblioteca**: `next-intl` com `proxy.ts` (Next.js 16)
- **Locales**: `pt` (padrão), `en`
- **URLs**: `/pt`, `/en`, `/` (redireciona pelo idioma do browser)
- **SEO**: `generateMetadata` por locale com `canonical`, `alternates.languages` (`pt`, `en`, `x-default`), `app/sitemap.ts` e `app/robots.ts`.

---

## 7. Fontes de Dados

- **`content/site.json`**: textos PT/EN dos capítulos, links, paleta, materiais 3D e lista curada `sources.githubFeatured`. Nenhum texto de UI novo deve ficar hardcoded em componente.
- **`data/profile.json`**: carreira, apps entregues, formação, recomendações e destaques. Atualizado via export do LinkedIn (`docs/COMO-ATUALIZAR-PERFIL.md`). **Nunca commitar `.zip` ou PDFs pessoais.**
- **`lib/content.ts` → `getSiteContent(locale)`**: combina `site.json` + `profile.json` + GitHub (`lib/github.ts`) + Medium RSS (`lib/medium.ts`). Falhas remotas degradam para listas vazias.

---

## 8. Variáveis de Ambiente

```env
GITHUB_TOKEN=ghp_xxxxxxxxxxxxx
LINKEDIN_ACCESS_TOKEN=AQV...
NEXT_PUBLIC_APP_URL=https://pablostefan.com.br
```

> **Segurança**: `LINKEDIN_ACCESS_TOKEN` e `GITHUB_TOKEN` são apenas server-side. Nunca usar prefixo `NEXT_PUBLIC_` para segredos.

---

## 9. Regras para Agentes de IA

### Pode fazer
- Editar arquivos dentro da estrutura da seção 3 seguindo a direção Núcleo
- Adicionar strings de UI em `messages/pt.json` **e** `messages/en.json` simultaneamente
- Manter textos de capítulos/seções em `content/site.json`

### Não pode fazer
- Usar `yarn` ou `pnpm` — apenas **npm**
- Criar Client Components (`"use client"`) sem necessidade real
- Expor tokens com prefixo `NEXT_PUBLIC_` (exceto `NEXT_PUBLIC_APP_URL` e `NEXT_PUBLIC_ASSET_VERSION`)
- Fazer requests ao LinkedIn no client-side
- Adicionar bibliotecas de UI externas (shadcn, MUI, Chakra)
- Alterar a paleta de cores da seção 4 sem aprovação explícita
- Sobre o SOMA e o trabalho atual na XP, publicar só o que a própria XP já divulgou (soma.xpi.com.br, blog medium.com/xp-inc, imprensa da XP). Nada de números internos, ferramentas internas ou ligação do SOMA com uma tecnologia que a XP não citou, mesmo depois de reimportar o LinkedIn

### Convenções de Código
- Componentes: **named export** (exceto rotas/layouts especiais do Next.js)
- Props: interface TypeScript explícita
- Animações: sempre respeitar `prefers-reduced-motion`
- Acessibilidade: único `<h1>`, `aria-label` em navegações/ícones, `alt` descritivo em imagens, `target="_blank" rel="noopener noreferrer"` em links externos

---

## 10. Comandos Úteis

```bash
npm install           # Instalar dependências
npm run dev           # Dev local (http://localhost:3000)
npm run build         # Build de produção
npx tsc --noEmit      # Type-check
```

Antes de dizer que terminou: `npx tsc --noEmit && npm run build` (o CI do PR roda os dois).
Deploy é automático no push para `main`. Deploys e logs da Vercel: skill `vercel`.

---

*Última atualização: Dezembro 2026*
*Mantido por: Pablo Stefan — pablo.stefan.dev@gmail.com*

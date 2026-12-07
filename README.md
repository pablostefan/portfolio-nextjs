# pablostefan.com.br

Personal portfolio of **Pablo Stefan** (Mobile Software Architect · XP Inc.), built with Next.js 16 and a scroll-driven Three.js 3D scene (**Núcleo**).

[![Banner do projeto](./public/readme-banner.png)](https://pablostefan.com.br)

[![Live](https://img.shields.io/badge/live-pablostefan.com.br-FF5A1F?style=flat-square&logo=vercel&logoColor=white)](https://pablostefan.com.br)
![Next.js](https://img.shields.io/badge/Next.js-16.2-black?style=flat-square&logo=next.js)
![TypeScript](https://img.shields.io/badge/TypeScript-5-3178C6?style=flat-square&logo=typescript&logoColor=white)
[![License: MIT](https://img.shields.io/badge/license-MIT-blue?style=flat-square)](LICENSE)

---

## Overview

A bilingual (**PT/EN**) portfolio that combines a fixed 3D WebGL stage with static/ISR content blocks sourced from JSON files, the GitHub API, and the Medium RSS feed.

- **Núcleo visual system**: 3D interface pieces assemble into a phone frame as you scroll, rendered on a dark glass/chrome stage with a single `#FF5A1F` accent.
- **Bilingual routing**: `/pt` and `/en` via `next-intl` with locale detection in `proxy.ts`, localized `sitemap.xml`, `robots.txt`, and dynamic Open Graph images.
- **Resilient data layer**: remote GitHub and Medium fetches use ISR (`revalidate = 3600`) and degrade gracefully to empty lists if offline.

## Why Núcleo

Instead of a template built on heavy UI kits or runtime CSS-in-JS libraries, this codebase keeps the stack intentionally small:

- **Zero external UI libraries**: no shadcn, MUI, or Chakra — layout and motion are handled directly with `app/globals.css`, `IntersectionObserver`, and `requestAnimationFrame`.
- **Direct Three.js engine**: `components/nucleo/engine.ts` runs WebGL directly (without React reconciler overhead) and handles `webglcontextlost` / `webglcontextrestored` recovery on mobile browsers.
- **Single-file theme control**: colors, copy, and 3D physical material properties live in `content/site.json`, so visual tweaks do not require touching component code.

## Status

Actively maintained and live in production at **[pablostefan.com.br](https://pablostefan.com.br)** (Vercel `gru1`).

## Quick Start

Requires **Node.js 22.x** and **npm 10.x**.

```bash
git clone https://github.com/pablostefan/portfolio-nextjs.git
cd portfolio-nextjs
npm install
cp .env.example .env.local
npm run dev
```

Open [http://localhost:3000](http://localhost:3000).

### Environment Variables

```env
# GitHub — optional, increases API rate limit (github.com/settings/tokens)
GITHUB_TOKEN=<your-github-token>

# LinkedIn — server-side only for /api/linkedin, never expose to client
LINKEDIN_ACCESS_TOKEN=<your-linkedin-token>

# Public base URL for canonical metadata, sitemap, and Open Graph
NEXT_PUBLIC_APP_URL=https://pablostefan.com.br
```

### Scripts

| Command | Description |
|---|---|
| `npm run dev` | Start dev server with Turbopack |
| `npm run build` | Production build |
| `npm run start` | Start production server |
| `npx tsc --noEmit` | TypeScript type-check |
| `npm run update-profile` | Parse LinkedIn PDF and polish text with AI |
| `npm run update-certs` | Parse certification PDFs in `uploads/certs/` |

## Project Structure

```text
app/
├── [locale]/              # PT | EN routes, metadata, OG image, 404
├── api/
│   ├── github/            # GET /api/github (ISR)
│   └── linkedin/          # GET /api/linkedin (server-side)
├── apple-icon.tsx         # Apple touch icon (180×180 via BrandMark)
├── robots.ts              # /robots.txt
└── sitemap.ts             # /sitemap.xml (PT/EN alternates)

components/nucleo/         # Stage · engine.ts · ScrollShell · Sections · EasterEggs · BrandMark
content/site.json          # Chapter copy PT/EN, links, theme tokens, 3D materials
data/profile.json          # Career, apps, education, recommendations, highlights
public/
├── icon.svg               # Adaptive vector favicon (cache-busted per deploy)
├── favicon.ico            # Fallback favicon (cache-busted per deploy)
└── projects/              # App store cover images (900×900)
scripts/                   # LinkedIn/cert PDF parsers and AI enrichment
```

## Cache & Deployment

Every push to `main` deploys automatically to Vercel via GitHub Actions (`.github/workflows/deploy.yml`).

- `next.config.ts` generates `NEXT_PUBLIC_ASSET_VERSION` from the deploy commit SHA and appends `?v=<hash>` to favicon URLs so browsers fetch updated icons without manual cache clearing.
- Unhashed public assets (`/icon.svg`, `/favicon.ico`, `/apple-icon`, `/projects/:path*`) are served with `Cache-Control: public, max-age=0, must-revalidate`.

## Updating Profile Data

```bash
npm run update-profile            # LinkedIn PDF → data/profile.json + AI polish
npm run update-profile:pdf        # Parse LinkedIn PDF only
npm run update-profile:linkedin   # Parse LinkedIn CSV export (.zip)
npm run update-certs              # Parse PDFs in uploads/certs/ → data/certifications.json
```

See [docs/COMO-ATUALIZAR-PERFIL.md](docs/COMO-ATUALIZAR-PERFIL.md) for the full automated GitHub Actions workflow.

## License

[MIT](LICENSE) — made by [Pablo Stefan](https://pablostefan.com.br).

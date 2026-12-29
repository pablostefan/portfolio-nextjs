import site from '@/content/site.json';
import profile from '@/data/profile.json';

export const dynamic = 'force-static';

const BASE_URL = (process.env.NEXT_PUBLIC_APP_URL ?? 'https://pablostefan.com.br').trim().replace(/\/$/, '');

/** Resumo em Markdown do que o site já publica, no formato de llmstxt.org. */
export function GET(): Response {
  const { github, linkedin, medium, email } = site.links;
  const body = `# ${site.brand.name}

> ${site.meta.description.pt}
> ${site.meta.description.en}

## Sobre

${profile.about.pt}

## About

${profile.about.en}

## Páginas

- [Portfólio (PT)](${BASE_URL}/pt): carreira, projetos e artigos
- [Portfolio (EN)](${BASE_URL}/en): career, projects and articles
- [Morphix (PT)](${BASE_URL}/morphix/pt): catálogo Flutter, revisão visual e análise de impacto
- [Morphix (EN)](${BASE_URL}/morphix/en): Flutter catalog, visual review and impact analysis

## Contato / Contact

- [LinkedIn](${linkedin})
- [GitHub](${github})
- [Medium](${medium})
- [E-mail](${email})
`;
  return new Response(body, { headers: { 'content-type': 'text/plain; charset=utf-8' } });
}

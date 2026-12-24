import Image from 'next/image';
import { getTranslations } from 'next-intl/server';
import type { SiteContent } from '@/lib/content';
import { t as pick } from '@/lib/content';
import type { ProfileProject, Recommendation } from '@/types';
import { Certifications } from './Certifications';
import { Inline, Rich, Title } from './Text';

type Props = { content: SiteContent };
type L = { pt: string; en: string };

const ext = { target: '_blank', rel: 'noopener noreferrer' } as const;
const isExternal = (href: string) => href.startsWith('http');

// ─── Header, side index, progress ─────────────────────────────────────────────

/** Side index entries in page order: 3D chapters, the solid blocks that have content, then contact. */
function indexIds({ chapters, profile, projects, posts }: SiteContent): string[] {
  const hasOpenSource =
    projects.length > 0 ||
    (profile.projects ?? []).some((p) => p.kind === 'open-source' && p.links?.github);
  const last = chapters.length - 1;
  return [
    ...chapters.slice(0, last).map((c) => c.id),
    'trabalho',
    'ia',
    'trajetoria',
    'certificacoes',
    ...(hasOpenSource ? ['codigo'] : []),
    ...((profile.recommendations ?? []).length > 0 ? ['recomendacoes'] : []),
    ...(posts.length > 0 ? ['escritos'] : []),
    chapters[last].id,
  ];
}

export async function Header({ content }: Props) {
  const tr = await getTranslations();
  const { site, locale, chapters } = content;
  const other = locale === 'pt' ? 'en' : 'pt';
  const blockLabels: Record<string, string> = {
    trabalho: tr('index.work'),
    ia: tr('index.ai'),
    trajetoria: tr('index.career'),
    certificacoes: tr('index.certifications'),
    codigo: tr('index.open_source'),
    recomendacoes: tr('index.words'),
    escritos: tr('index.writing'),
  };
  const indexEntries = indexIds(content).map((id) => ({
    id,
    label: chapters.find((c) => c.id === id)?.index ?? blockLabels[id],
  }));

  return (
    <>
      <a className="skip mono" href="#content">{tr('nav.skip')}</a>
      <header className="top">
        <a className="logo" href={`/${locale}`}>{site.brand.name}</a>
        <nav className="mono" aria-label={tr('nav.label')}>
          <a href="#trabalho">{tr('nav.work')}</a>
          <a className="hide-sm" href="#recomendacoes">{tr('nav.words')}</a>
          <a href="#contato">{tr('nav.contact')}</a>
          <a href={`/${other}`} hrefLang={other} lang={other} aria-label={tr('nav.switch_lang_label')}>
            {other.toUpperCase()}
          </a>
        </nav>
      </header>
      <nav className="index" aria-label={tr('chapter.index_label')}>
        <ol>
          {indexEntries.map((entry, i) => (
            <li key={entry.id} className="mono" data-index-item={entry.id}>
              <a href={`#${entry.id}`}>
                {String(i + 1).padStart(2, '0')} {entry.label}
              </a>
            </li>
          ))}
        </ol>
      </nav>
      <div className="progress" aria-hidden="true"><i data-progress /></div>
    </>
  );
}

// ─── Chapters (transparent, over the 3D scene) ────────────────────────────────

export async function Chapter({ content, i }: Props & { i: number }) {
  const tr = await getTranslations();
  const c = content.chapters[i];
  const links = content.site.links as Record<string, string>;
  // The first chapter holds still on screen while the scroll assembles the phone beside it.
  const pinned = i === 0;
  const copy = (
    <div className="copy">
      <div className="lbl mono">
        <b>{String(indexIds(content).indexOf(c.id) + 1).padStart(2, '0')}</b>
        <span>{c.eyebrow === c.index ? c.index : `${c.index} · ${c.eyebrow}`}</span>
      </div>
      <Title lines={c.title} as={i === 0 ? 'h1' : 'h2'} id={`${c.id}-t`} />
      <div className="body"><Rich text={c.body} /></div>
      {c.stats && (
        <dl className="stats">
          {c.stats.map((s) => (
            <div key={s.value}>
              <dt className="mono">{s.label}</dt>
              <dd>{s.value}</dd>
            </div>
          ))}
        </dl>
      )}
      {c.project?.html_url && (
        <p className="links mono">
          <a href={c.project.html_url} {...ext}>{c.project.name} ↗</a>
          {c.id === 'diferenca' && <a className="p" href={`/morphix/${content.locale}`}>{tr('chapter.morphix_page')} →</a>}
        </p>
      )}
      {!c.project?.html_url && c.id === 'diferenca' && (
        <p className="links mono"><a className="p" href={`/morphix/${content.locale}`}>{tr('chapter.morphix_page')} →</a></p>
      )}
      {c.links && (
        <p className="links mono">
          {c.links.map((l, j) => (
            <a key={l.key} className={j === 0 ? 'p' : undefined} href={links[l.key]} {...(isExternal(l.href) ? ext : {})}>
              {tr(`contact.${l.key}`)}{isExternal(l.href) ? ' ↗' : ''}
            </a>
          ))}
        </p>
      )}
    </div>
  );
  return (
    <section className={pinned ? 'ch pin' : 'ch'} id={c.id} data-chapter data-pin={pinned || undefined} data-reveal aria-labelledby={`${c.id}-t`}>
      {pinned ? (
        <div className="hold">
          {copy}
          <div className="scrollhint mono" aria-hidden="true"><i />{tr('chapter.scroll_hint')}</div>
        </div>
      ) : copy}
    </section>
  );
}

// ─── Solid content block between the chapters ─────────────────────────────────

const storeLinks = (p: ProfileProject) => p.links ?? (p.url ? { web: p.url } : {});

export async function Work({ content }: Props) {
  const tr = await getTranslations();
  const { profile, locale, site } = content;
  const items = (profile.projects ?? [])
    .filter((p) => p.kind !== 'open-source')
    .sort((a, b) => Number(!!b.featured) - Number(!!a.featured));
  const facts = profile.facts ?? [];
  // Apps with store screenshots go in a gallery of whole square images; the rest are text cards.
  const apps = items.filter((p) => p.image);
  const others = items.filter((p) => !p.image);
  return (
    <section className="block" id="trabalho" aria-labelledby="trabalho-t" data-reveal>
      <div className="lbl mono"><b>✦</b><span>{tr('work.eyebrow')}</span></div>
      <h2 className="sec" id="trabalho-t"><Inline text={pick(site.sections.work.title, locale)} /></h2>
      <p className="lead">{tr('work.lead')}</p>
      {facts.length > 0 && (
        <dl className="facts">
          {facts.map((f) => (
            <div key={f.label.pt}>
              <dd>{locale === 'en' && f.valueEn ? f.valueEn : f.value}</dd>
              <dt className="mono">{pick(f.label, locale)}</dt>
            </div>
          ))}
        </dl>
      )}
      {apps.length > 0 && (
        <>
          <h3 className="sub mono">{tr('work.apps')}<span className="swipe">{tr('work.swipe')} →</span></h3>
          <ul className="apps">
            {apps.map((p) => {
              const l = storeLinks(p);
              return (
                <li key={p.slug ?? p.name}>
                  <div className="cover">
                    <Image src={p.image!} alt={`${p.name}: ${pick(p.description, locale)}`} fill sizes="(max-width: 760px) 78vw, 30vw" />
                  </div>
                  <div className="meta mono">
                    <span>{p.category ? pick(p.category, locale) : p.company ?? ''}</span>
                    <span>{pick(p.period, locale).split(' — ')[0]}</span>
                  </div>
                  <h4>{p.name}</h4>
                  <p>{pick(p.description, locale)}</p>
                  <p className="row mono">
                    {l.appStore && <a href={l.appStore} {...ext}>{tr('work.app_store')} ↗</a>}
                    {l.playStore && <a href={l.playStore} {...ext}>{tr('work.play_store')} ↗</a>}
                    {l.web && <a href={l.web} {...ext}>{tr('work.site')} ↗</a>}
                  </p>
                </li>
              );
            })}
          </ul>
        </>
      )}
      {others.length > 0 && (
        <>
          <h3 className="sub mono">{tr('work.projects')}</h3>
          <ul className="work">
            {others.map((p) => {
              const l = storeLinks(p);
              return (
                <li key={p.slug ?? p.name}>
                  <div className="meta mono">
                    <span>{p.category ? pick(p.category, locale) : p.company ?? ''}</span>
                    <span>{pick(p.period, locale).split(' — ')[0]}</span>
                  </div>
                  <h4>{p.name}</h4>
                  <p>{pick(p.description, locale)}</p>
                  <p className="row mono">
                    {l.appStore && <a href={l.appStore} {...ext}>{tr('work.app_store')} ↗</a>}
                    {l.playStore && <a href={l.playStore} {...ext}>{tr('work.play_store')} ↗</a>}
                    {l.web && <a href={l.web} {...ext}>{tr('work.site')} ↗</a>}
                    {l.github && <a href={l.github} {...ext}>{tr('work.github')} ↗</a>}
                  </p>
                </li>
              );
            })}
          </ul>
        </>
      )}
    </section>
  );
}

export async function Career({ content }: Props) {
  const tr = await getTranslations();
  const { profile, locale } = content;
  return (
    <>
      <section className="block" id="trajetoria" aria-labelledby="trajetoria-t" data-reveal>
        <div className="lbl mono"><b>✦</b><span>{tr('career.eyebrow')}</span></div>
        <h2 className="sec" id="trajetoria-t"><Inline text={tr('career.title')} /></h2>
        <ol className="career">
          {profile.experience.map((e, i) => (
            <li key={i}>
              <div className="when mono">{pick(e.period as L, locale)}</div>
              <div>
                <h3>{e.company} <span>· {pick(e.title, locale)}</span></h3>
                <details>
                  <summary className="mono">{tr('career.more')}</summary>
                  <p>{pick(e.description, locale)}</p>
                  {e.bullets && (
                    <ul>{(e.bullets[locale] ?? e.bullets.pt).map((b, j) => <li key={j}>{b}</li>)}</ul>
                  )}
                </details>
              </div>
            </li>
          ))}
          {/* Education sits quietly at the end; notes (e.g. unfinished) stay in profile.json, off the page. */}
          {(profile.education ?? []).map((ed) => (
            <li key={ed.school}>
              <div className="when mono">{tr('career.education')}</div>
              <div><h3>{ed.school} <span>· {pick(ed.degree, locale)}</span></h3></div>
            </li>
          ))}
        </ol>
      </section>
      <Certifications content={content} />
    </>
  );
}

export async function OpenSource({ content }: Props) {
  const tr = await getTranslations();
  const { projects, locale, site } = content;
  const notes: Record<string, L> = site.sources.githubNotes ?? {};
  // Live GitHub data first; the same curated list, without stars or language, when the API is down.
  const rows = projects.length > 0
    ? projects.map((p) => ({ key: String(p.id), name: p.name, desc: notes[p.name] ? pick(notes[p.name], locale) : p.description ?? '', meta: [p.language, p.stargazers_count ? `★ ${p.stargazers_count}` : null].filter(Boolean).join(' · '), href: p.html_url }))
    : site.sources.githubFeatured.map((name) => ({ key: name, name, desc: notes[name] ? pick(notes[name], locale) : '', meta: 'GitHub', href: `https://github.com/${site.sources.githubUser}/${name}` }));
  if (rows.length === 0) return null;
  return (
    <section className="block" id="codigo" aria-labelledby="codigo-t" data-reveal>
      <div className="lbl mono"><b>✦</b><span>{tr('open_source.eyebrow')}</span></div>
      <h2 className="sec" id="codigo-t"><Inline text={pick(site.sections.openSource.title, locale)} /></h2>
      <ul className="rows">
        {rows.map((r) => {
          // Morphix has its own product page on this site.
          const own = r.name.toLowerCase() === 'morphix';
          return (
            <li key={r.key}>
              <a href={own ? `/morphix/${locale}` : r.href} {...(own ? {} : ext)}>
                <span className="n">{r.name}</span>
                <span className="d">{r.desc}</span>
                <span className="m mono">{own ? `${tr('open_source.page')} →` : `${r.meta} ↗`}</span>
              </a>
            </li>
          );
        })}
      </ul>
      <p className="links mono"><a href={site.links.github} {...ext}>{tr('open_source.view_all')} ↗</a></p>
    </section>
  );
}

const QUOTE_COLLAPSE_CHARS = 280;

function Quote({
  r,
  locale,
  big,
  originalLabel,
  readMoreLabel,
}: {
  r: Recommendation;
  locale: 'pt' | 'en';
  big?: boolean;
  originalLabel?: string;
  readMoreLabel: string;
}) {
  const quoteLang = r.lang ?? 'pt';
  const showOriginal = quoteLang !== locale && originalLabel;
  const [first, ...rest] = r.text.split(/\n+/);
  const collapse = rest.length > 0 && r.text.length > QUOTE_COLLAPSE_CHARS;
  const firstClass = collapse ? 'q-lead' : undefined;
  return (
    <figure className={big ? 'q big-q' : 'q'}>
      <blockquote lang={quoteLang}>
        {collapse ? (
          <>
            <p className={firstClass}>{first}</p>
            <details className="qmore">
              <summary className="mono">{readMoreLabel}</summary>
              {rest.map((p, i) => <p key={i}>{p}</p>)}
            </details>
          </>
        ) : (
          r.text.split(/\n+/).map((p, i) => <p key={i}>{p}</p>)
        )}
      </blockquote>
      <figcaption>
        <b>
          {r.linkedin ? (
            <a href={r.linkedin} {...ext} aria-label={`${r.author} no LinkedIn`}>{r.author}</a>
          ) : (
            r.author
          )}
        </b>
        <span>{r.role}</span>
        {(r.relation || showOriginal) && (
          <span className="mono">
            {[r.relation ? pick(r.relation, locale) : null, showOriginal ? originalLabel : null]
              .filter(Boolean)
              .join(' · ')}
          </span>
        )}
      </figcaption>
    </figure>
  );
}

export async function Words({ content }: Props) {
  const tr = await getTranslations();
  const { profile, locale, site } = content;
  const recs = profile.recommendations ?? [];
  if (recs.length === 0) return null;
  const top = recs.filter((r) => r.highlight);
  const rest = recs.filter((r) => !r.highlight);
  // Só os dois primeiros aparecem; o resto fica em "Ver as outras"
  const lead = top.slice(0, 2);
  const folded = [...top.slice(2), ...rest];
  const highlights = profile.highlights ?? [];
  const originalLabel = (r: Recommendation) =>
    (r.lang ?? 'pt') === 'pt' ? tr('words.original_pt') : tr('words.original_en');
  return (
    <section className="block" id="recomendacoes" aria-labelledby="recomendacoes-t" data-reveal>
      <div className="lbl mono"><b>✦</b><span>{tr('words.eyebrow')}</span></div>
      <h2 className="sec" id="recomendacoes-t"><Inline text={pick(site.sections.words.title, locale)} /></h2>
      <div className="quotes">
        {lead.map((r) => <Quote key={r.author} r={r} locale={locale} big originalLabel={originalLabel(r)} readMoreLabel={tr('words.read_more')} />)}
      </div>
      {folded.length > 0 && (
        <details className="more">
          <summary className="mono">{tr('words.more', { count: folded.length })}</summary>
          <div className="quotes small">
            {folded.map((r) => <Quote key={r.author} r={r} locale={locale} originalLabel={originalLabel(r)} readMoreLabel={tr('words.read_more')} />)}
          </div>
        </details>
      )}
      {highlights.length > 0 && (
        <>
          <div className="lbl mono hl-lbl"><b>✦</b><span>{tr('highlights.eyebrow')}</span></div>
          <ul className="highlights">
            {highlights.map((h) => (
              <li key={h.title.pt}>
                <span className="mono">{tr(`highlights.${h.kind}`)}</span>
                <h3>{pick(h.title, locale)}</h3>
                <p>{pick(h.description, locale)}</p>
              </li>
            ))}
          </ul>
        </>
      )}
    </section>
  );
}

export async function Writing({ content }: Props) {
  const tr = await getTranslations();
  const { posts, locale, site } = content;
  if (posts.length === 0) return null;
  const fmt = new Intl.DateTimeFormat(locale === 'pt' ? 'pt-BR' : 'en-US', { month: 'short', year: 'numeric' });
  return (
    <section className="block" id="escritos" aria-labelledby="escritos-t" data-reveal>
      <div className="lbl mono"><b>✦</b><span>{tr('writing.eyebrow')}</span></div>
      <h2 className="sec" id="escritos-t"><Inline text={pick(site.sections.writing.title, locale)} /></h2>
      <ul className="rows">
        {posts.map((p) => (
          <li key={p.url}>
            <a href={p.url} {...ext}>
              <span className="n">{p.title}</span>
              <span className="d">{p.categories.slice(0, 3).join(' · ')}</span>
              <span className="m mono">{p.publishedAt ? fmt.format(new Date(p.publishedAt)) : ''} ↗</span>
            </a>
          </li>
        ))}
      </ul>
    </section>
  );
}

export async function Footer({ content }: Props) {
  const tr = await getTranslations();
  const { site, locale } = content;
  return (
    <footer className="foot mono">
      <span>{site.brand.name} · {pick(site.brand.edition, locale)}</span>
      <span>{tr('footer.built')}</span>
      <a href="#top">{tr('footer.top')} ↑</a>
    </footer>
  );
}

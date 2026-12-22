import Image from 'next/image';
import { Fragment } from 'react';
import { getTranslations } from 'next-intl/server';
import mx from '@/content/morphix.json';
import { t as pick } from '@/lib/content';
import type { Locale } from '@/i18n';
import { Inline, Rich, Title } from '../nucleo/Text';
import { CopyButton } from './CopyButton';
import { ShotViewer } from './ShotViewer';
import { StudioDemo, type StudioLabels } from './StudioDemo';

type L = { pt: string; en: string };
const ext = { target: '_blank', rel: 'noopener noreferrer' } as const;
const links = mx.links;

const KEYWORDS: Record<string, string> = {
  dart: 'class|extends|const|required|this|super|final|false|true|null|import|void|return|static|new',
  yaml: 'true|false|null',
  shell: 'dart|run|cd|flutter|git|uses',
};

/** Small highlighter for the Dart, YAML and shell snippets: comments, strings, annotations, keywords, types and keys. */
function tokenize(line: string, lang: string) {
  const kw = KEYWORDS[lang] ?? '';
  const re = new RegExp(
    [
      '(\\/\\/.*|#.*)', // 1 comment
      "('[^']*'|\"[^\"]*\"|https?:\\/\\/[^\\s,)']+)", // 2 string / url
      '(@\\w+)', // 3 annotation
      kw ? `\\b(${kw})\\b` : '(?!x)x', // 4 keyword
      lang === 'dart' ? '\\b([A-Z]\\w*)\\b' : '(?!x)x', // 5 type
      '\\b(\\d+(?:\\.\\d+)?)\\b', // 6 number
      lang === 'shell' ? '(--[\\w-]+)' : '\\b([A-Za-z_][\\w.-]*)(?=:)', // 7 flag / key
    ].join('|'),
    'g',
  );
  const out: { t: string; c?: string }[] = [];
  let last = 0;
  for (const m of line.matchAll(re)) {
    const i = m.index ?? 0;
    if (i > last) out.push({ t: line.slice(last, i) });
    const cls = m[1] ? 'c-c' : m[2] ? 'c-s' : m[3] ? 'c-a' : m[4] ? 'c-k' : m[5] ? 'c-t' : m[6] ? 'c-n' : 'c-p';
    out.push({ t: m[0], c: cls });
    last = i + m[0].length;
  }
  if (last < line.length) out.push({ t: line.slice(last) });
  return out;
}

async function Code({ text, file, lang = 'dart' }: { text: string; file?: string; lang?: string }) {
  const tr = await getTranslations('morphix.code');
  const lines = text.split('\n');
  return (
    <figure className="code">
      <figcaption className="code-bar mono">
        <span className="code-file">{file ?? ''}</span>
        <span className="code-meta">
          <span>{tr(`lang_${lang}`)}</span>
          <CopyButton text={text} label={tr('copy')} done={tr('copied')} />
        </span>
      </figcaption>
      <pre className="mono" tabIndex={0}>
        <code>
          {lines.map((ln, i) => (
            <span key={i} className="ln">
              {tokenize(ln, lang).map((tk, j) => (tk.c ? <span key={j} className={tk.c}>{tk.t}</span> : <Fragment key={j}>{tk.t}</Fragment>))}
              {'\n'}
            </span>
          ))}
        </code>
      </pre>
    </figure>
  );
}

const BLOCKS = 4;

export async function MxHeader({ locale }: { locale: Locale }) {
  const tr = await getTranslations('morphix');
  const other = locale === 'pt' ? 'en' : 'pt';
  // Studio, gallery, features and install sit between the last two chapters.
  const entries = [
    ...mx.chapters.slice(0, -1).map((c) => ({ id: c.id, label: pick(c.index, locale) })),
    { id: 'studio', label: tr('index.studio') },
    { id: 'galeria', label: tr('index.gallery') },
    { id: 'recursos', label: tr('index.features') },
    { id: 'instalar', label: tr('index.install') },
    { id: mx.chapters[mx.chapters.length - 1].id, label: pick(mx.chapters[mx.chapters.length - 1].index, locale) },
  ];
  return (
    <>
      <a className="skip mono" href="#content">{(await getTranslations('nav'))('skip')}</a>
      <header className="top">
        <a className="logo mx-logo" href={`/morphix/${locale}`} aria-label="Morphix">
          <img src="/morphix/logo.svg" alt="" width={22} height={22} />Morphix
        </a>
        <nav className="mono" aria-label={tr('nav.label')}>
          <a className="hide-sm" href="#studio">{tr('nav.studio')}</a>
          <a className="hide-sm" href="#recursos">{tr('nav.features')}</a>
          <a href={`/${locale}`}>{tr('nav.portfolio')}</a>
          <a href={`/morphix/${other}`} hrefLang={other} lang={other} aria-label={other === 'en' ? 'EN, view this page in English' : 'PT, ver esta página em português'}>{other.toUpperCase()}</a>
        </nav>
      </header>
      <nav className="index" aria-label={(await getTranslations('chapter'))('index_label')}>
        <ol>
          {entries.map((e, i) => (
            <li key={e.id} className="mono" data-index-item={e.id}>
              <a href={`#${e.id}`}>{String(i + 1).padStart(2, '0')} {e.label}</a>
            </li>
          ))}
        </ol>
      </nav>
      <div className="progress" aria-hidden="true"><i data-progress /></div>
    </>
  );
}

export async function MxChapter({ locale, i }: { locale: Locale; i: number }) {
  const tr = await getTranslations('morphix');
  const c = mx.chapters[i] as (typeof mx.chapters)[number] & { code?: string; codeFile?: string; codeLang?: string; outputs?: string[]; stats?: { value: string; valueEn?: string; label: L }[] };
  const lastIdx = mx.chapters.length - 1;
  // Same number as in the side index: the closing chapter comes after the four content blocks.
  const number = i === lastIdx ? i + 1 + BLOCKS : i + 1;
  return (
    <section className="ch" id={c.id} data-chapter data-reveal aria-labelledby={`${c.id}-t`}>
      <div className="copy">
        <div className="lbl mono"><b>{String(number).padStart(2, '0')}</b><span>{pick(c.eyebrow, locale)}</span></div>
        <Title lines={c.title[locale]} as={i === 0 ? 'h1' : 'h2'} id={`${c.id}-t`} />
        <div className="body"><Rich text={pick(c.body, locale)} /></div>
        {c.code && (
          <div className="code-wrap">
            <Code text={c.code} file={c.codeFile} lang={c.codeLang} />
            {c.outputs && (
              <div className="code-out" aria-label={tr('code.generates')}>
                <span className="mono">{tr('code.generates')}</span>
                <ul className="mono">{c.outputs.map((o) => <li key={o}>{o}</li>)}</ul>
              </div>
            )}
          </div>
        )}
        {c.stats && (
          <dl className="stats">
            {c.stats.map((s) => (
              <div key={s.label.en}>
                <dt className="mono">{pick(s.label, locale)}</dt>
                <dd>{locale === 'en' && s.valueEn ? s.valueEn : s.value}</dd>
              </div>
            ))}
          </dl>
        )}
        {c.showLinks && (
          <p className="links mono">
            <a className="p" href={`/morphix/${locale}/presentation`}>{tr('nav.presentation')} →</a>
            <a href={links.studio} {...ext}>{tr('links.studio')} ↗</a>
            {i === lastIdx && <a className="mx-back" href={`/${locale}`}>{tr('cta.portfolio')}</a>}
          </p>
        )}
      </div>
      {i === 0 && <div className="scrollhint mono" aria-hidden="true"><i />{tr('scroll_hint')}</div>}
    </section>
  );
}

export async function MxStudio({ locale }: { locale: Locale }) {
  const tr = await getTranslations('morphix');
  const labels: StudioLabels = {
    modes: { side: tr('studio.modes.side'), swipe: tr('studio.modes.swipe'), diff: tr('studio.modes.diff'), blink: tr('studio.modes.blink'), onion: tr('studio.modes.onion') },
    theme: { light: tr('studio.theme.light'), dark: tr('studio.theme.dark') },
    stories: { primary: tr('studio.stories.primary'), secondary: tr('studio.stories.secondary'), danger: tr('studio.stories.danger'), loading: tr('studio.stories.loading'), disabled: tr('studio.stories.disabled') },
    base: tr('studio.base'), head: tr('studio.head'), button: tr('studio.button'),
    modeLabel: tr('studio.mode_label'), themeLabel: tr('studio.theme_label'), storyLabel: tr('studio.story_label'),
    changedTpl: tr('studio.changed', { pct: '{pct}' }), unchanged: tr('studio.unchanged'),
    reviewed: tr('studio.reviewed'), approve: tr('studio.approve'), approved: tr('studio.approved'), opacity: tr('studio.opacity'),
    hint: tr('studio.hint'), note: tr('studio.note'), open: tr('studio.open'), openHref: links.studio, locale,
  };
  return (
    <section className="block" id="studio" aria-labelledby="studio-t" data-reveal>
      <div className="lbl mono"><b>✦</b><span>{tr('studio.eyebrow')}</span></div>
      <h2 className="sec" id="studio-t"><Inline text={pick(mx.studio.title, locale)} /></h2>
      <p className="lead">{pick(mx.studio.lead, locale)}</p>
      <StudioDemo labels={labels} />
    </section>
  );
}

export async function MxGallery({ locale }: { locale: Locale }) {
  const tr = await getTranslations('morphix');
  return (
    <section className="block" id="galeria" aria-labelledby="galeria-t" data-reveal>
      <div className="lbl mono"><b>✦</b><span>{tr('gallery.eyebrow')}</span></div>
      <h2 className="sec" id="galeria-t"><Inline text={pick(mx.gallery.title, locale)} /></h2>
      <p className="lead">{pick(mx.gallery.lead, locale)}</p>
      <ShotViewer
        ariaLabel={tr('code.viewer_label')}
        open={tr('code.open_shot')}
        openHref={links.studio}
        shots={mx.gallery.items.map((x) => ({ src: x.src, w: x.w, h: x.h, label: pick(x.label, locale), desc: pick(x.desc, locale), alt: pick(x.alt, locale) }))}
      />
    </section>
  );
}

export async function MxFeatures({ locale }: { locale: Locale }) {
  const tr = await getTranslations('morphix');
  return (
    <section className="block" id="recursos" aria-labelledby="recursos-t" data-reveal>
      <div className="lbl mono"><b>✦</b><span>{tr('features.eyebrow')}</span></div>
      <h2 className="sec" id="recursos-t"><Inline text={pick(mx.features.title, locale)} /></h2>
      <ul className="feats">
        {mx.features.items.map((f, i) => (
          <li key={f.k}>
            <span className="mono">{String(i + 1).padStart(2, '0')}</span>
            <h3>{pick(f.title, locale)}</h3>
            <p>{pick(f.body, locale)}</p>
          </li>
        ))}
      </ul>
    </section>
  );
}

export async function MxSetup({ locale }: { locale: Locale }) {
  const tr = await getTranslations('morphix');
  return (
    <section className="block" id="instalar" aria-labelledby="instalar-t" data-reveal>
      <div className="lbl mono"><b>✦</b><span>{tr('install.eyebrow')}</span></div>
      <h2 className="sec" id="instalar-t"><Inline text={pick(mx.setup.title, locale)} /></h2>
      <ol className="steps">
        {mx.setup.steps.map((s, i) => (
          <li key={i}>
            <span className="n">{String(i + 1).padStart(2, '0')}</span>
            <div>
              <h3>{pick(s.title, locale)}</h3>
              <p>{pick(s.body, locale)}</p>
              <Code text={s.code} file={(s as { file?: string }).file} lang={(s as { lang?: string }).lang} />
            </div>
          </li>
        ))}
      </ol>
      <p className="links mono">
        <a href={`/morphix/${locale}/presentation`}>{tr('nav.presentation')} →</a>
        <a href={links.studio} {...ext}>{tr('links.studio')} ↗</a>
      </p>
    </section>
  );
}

export async function MxFooter({ locale }: { locale: Locale }) {
  const tr = await getTranslations('morphix');
  return (
    <footer className="foot mono">
      <span>Morphix · {tr('footer.license')}</span>
      <a href={`/${locale}`}>{tr('footer.back')}</a>
      <a href="#top">↑</a>
    </footer>
  );
}

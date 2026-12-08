import Image from 'next/image';
import { Fragment } from 'react';
import { getTranslations } from 'next-intl/server';
import mx from '@/content/morphix.json';
import { t as pick } from '@/lib/content';
import type { Locale } from '@/i18n';
import { Inline, Rich, Title } from '../nucleo/Text';
import { StudioDemo, type StudioLabels } from './StudioDemo';

type L = { pt: string; en: string };
type Link = keyof typeof mx.links;
const ext = { target: '_blank', rel: 'noopener noreferrer' } as const;
const links = mx.links as Record<string, string>;

/** Tiny highlighter for the Dart/YAML/shell snippets: annotations, strings and comments. */
function Code({ text }: { text: string }) {
  const parts = text.split(/(\/\/\/.*|#.*|@\w+|'[^']*')/g);
  return (
    <pre className="code mono" tabIndex={0}>
      <code>
        {parts.map((p, i) =>
          /^(\/\/\/|#)/.test(p) ? <span key={i} className="c-c">{p}</span>
          : p.startsWith('@') ? <span key={i} className="c-a">{p}</span>
          : p.startsWith("'") ? <span key={i} className="c-s">{p}</span>
          : <Fragment key={i}>{p}</Fragment>,
        )}
      </code>
    </pre>
  );
}

export async function MxHeader({ locale }: { locale: Locale }) {
  const tr = await getTranslations('morphix');
  const other = locale === 'pt' ? 'en' : 'pt';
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
        <a className="logo mx-logo" href={`/${locale}/morphix`} aria-label="Morphix">
          <img src="/morphix/logo.svg" alt="" width={22} height={22} />Morphix
        </a>
        <nav className="mono" aria-label={tr('nav.label')}>
          <a className="hide-sm" href="#studio">{tr('nav.studio')}</a>
          <a className="hide-sm" href="#recursos">{tr('nav.features')}</a>
          <a href={`/${locale}`}>{tr('nav.portfolio')}</a>
          <a href={`/${other}/morphix`} hrefLang={other} lang={other} aria-label={other === 'en' ? 'View this page in English' : 'Ver esta página em português'}>{other.toUpperCase()}</a>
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
  const c = mx.chapters[i] as (typeof mx.chapters)[number] & { code?: string; stats?: { value: string; valueEn?: string; label: L }[]; links?: string[] };
  const lastIdx = mx.chapters.length - 1;
  return (
    <section className="ch" id={c.id} data-chapter data-reveal aria-labelledby={`${c.id}-t`}>
      <div className="copy">
        <div className="lbl mono"><b>{String(i + 1).padStart(2, '0')}</b><span>{pick(c.eyebrow, locale)}</span></div>
        <Title lines={c.title[locale]} as={i === 0 ? 'h1' : 'h2'} id={`${c.id}-t`} />
        <div className="body"><Rich text={pick(c.body, locale)} /></div>
        {c.code && <Code text={c.code} />}
        {c.stats && (
          <dl className="stats">
            {c.stats.map((s) => (
              <div key={s.value}>
                <dt className="mono">{pick(s.label, locale)}</dt>
                <dd>{locale === 'en' && s.valueEn ? s.valueEn : s.value}</dd>
              </div>
            ))}
          </dl>
        )}
        {c.links && (
          <p className="links mono">
            {c.links.map((k, j) => (
              <a key={k} className={j === 0 ? 'p' : undefined} href={links[k]} {...ext}>{tr(`links.${k}`)} ↗</a>
            ))}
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
    hint: tr('studio.hint'), note: tr('studio.note'), open: tr('studio.open'), openHref: links.demo, locale,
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
      <h3 className="sub mono"><span>{mx.version}</span><span className="swipe">{tr('gallery.swipe')} →</span></h3>
      <ul className="shots">
        {mx.gallery.items.map((s) => (
          <li key={s.src}>
            <div className="shot"><Image src={s.src} alt={pick(s.alt, locale)} width={s.w} height={s.h} sizes="(max-width: 760px) 86vw, 720px" /></div>
            <p className="mono">{pick(s.label, locale)}</p>
          </li>
        ))}
      </ul>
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
              <Code text={s.code} />
            </div>
          </li>
        ))}
      </ol>
      <p className="links mono">
        <a href={links.ci} {...ext}>{tr('links.docs')} ↗</a>
        <a href={links.release} {...ext}>{tr('links.release')} ↗</a>
      </p>
    </section>
  );
}

export async function MxFooter({ locale }: { locale: Locale }) {
  const tr = await getTranslations('morphix');
  return (
    <footer className="foot mono">
      <span>Morphix {mx.version} · {tr('footer.license')}</span>
      <a href={`/${locale}`}>{tr('footer.back')}</a>
      <a href="#top">↑</a>
    </footer>
  );
}

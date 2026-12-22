import type { Metadata } from 'next';
import './presentation.css';
import { notFound } from 'next/navigation';
import { setRequestLocale } from 'next-intl/server';
import content from '@/content/morphix-presentation.json';
import mx from '@/content/morphix.json';
import { locales, type Locale } from '@/i18n';

export function generateStaticParams() {
  return locales.map((locale) => ({ locale }));
}

export async function generateMetadata({ params }: { params: Promise<{ locale: string }> }): Promise<Metadata> {
  const { locale } = await params;
  const l = locale === 'en' ? 'en' : 'pt';
  return {
    metadataBase: new URL(process.env.NEXT_PUBLIC_APP_URL ?? 'https://pablostefan.com.br'), title: `${content[l].title} · Morphix`, description: content[l].intro,
    alternates: { canonical: `/morphix/${l}/presentation`, languages: { pt: '/morphix/pt/presentation', en: '/morphix/en/presentation' } } };
}

export default async function Presentation({ params }: { params: Promise<{ locale: string }> }) {
  const { locale } = await params;
  if (!locales.includes(locale as Locale)) notFound();
  setRequestLocale(locale);
  const l = locale as Locale;
  const c = content[l];
  const other = l === 'pt' ? 'en' : 'pt';
  return <div className="presentation">
    <a className="skip mono" href="#presentation-content">{l === 'pt' ? 'Ir para o conteúdo' : 'Skip to content'}</a>
    <header className="presentation-header">
      <a className="logo mx-logo" href={`/morphix/${l}`}><img src="/morphix/logo.svg" alt="" width="32" height="32" />Morphix</a>
      <nav aria-label={c.nav}><a href={`/morphix/${l}`}>{c.back}</a><a href={`/morphix/${other}/presentation`} lang={other} hrefLang={other}>{c.language}</a></nav>
    </header>
    <main id="presentation-content">
      <section className="presentation-hero">
        <p className="presentation-label">{c.eyebrow}</p>
        <h1>{c.title}</h1><p className="presentation-intro">{c.intro}</p>
        <div className="presentation-actions"><a href="#catalogo">{c.explore} ↓</a><a href={mx.links.studio} target="_blank" rel="noopener noreferrer">{c.demo} ↗</a></div>
        <div className="presentation-orbit" aria-hidden="true"><span>BASE</span><b>×</b><span>HEAD</span><i>morphix</i></div>
      </section>
      <nav className="presentation-index" aria-label={c.nav}>{c.sections.map(s => <a key={s.id} href={`#${s.id}`}><span>{s.number}</span>{s.tag}</a>)}</nav>
      {c.sections.map(s => <section className="presentation-section" id={s.id} key={s.id}>
        <div><p className="presentation-label"><span>{s.number}</span> / {s.tag}</p><h2>{s.title}</h2><p>{s.body}</p></div>
        {'image' in s ? (
          <a href={s.image}>
            <img src={s.image} alt={s.alt} width="1280" height="860" loading="lazy" />
          </a>
        ) : (
          <div className="presentation-visual">
            <span className="presentation-visual-label">{s.tag}</span>
            <strong>{s.detail}</strong>
          </div>
        )}
      </section>)}
      <section className="presentation-end"><p className="presentation-label">MORPHIX / FLUTTER</p><h2>{c.endTitle}</h2><p>{c.endBody}</p><div className="presentation-actions"><a href={mx.links.studio} target="_blank" rel="noopener noreferrer">{c.demo} ↗</a><a href={`/morphix/${l}`}>{c.back} →</a></div></section>
    </main>
    <footer className="presentation-footer"><span>Morphix · Flutter</span><a href={`/morphix/${l}`}>{c.back} ↑</a></footer>
  </div>;
}

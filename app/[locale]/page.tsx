import { setRequestLocale } from 'next-intl/server';
import { notFound } from 'next/navigation';
import { AiWork } from '@/components/nucleo/AiWork';
import { Career, Chapter, Footer, Header, OpenSource, Words, Work, Writing } from '@/components/nucleo/Sections';
import { Stage } from '@/components/nucleo/Stage';
import { ScrollShell } from '@/components/nucleo/ScrollShell';
import { EasterEggs } from '@/components/nucleo/EasterEggs';
import { getSiteContent, t } from '@/lib/content';
import { locales, type Locale } from '@/i18n';

interface HomePageProps {
  params: Promise<{ locale: string }>;
}

export const revalidate = 3600;

async function HomePage({ params }: HomePageProps) {
  const { locale } = await params;
  if (!locales.includes(locale as Locale)) notFound();
  setRequestLocale(locale);
  const content = await getSiteContent(locale as Locale);
  const { site } = content;
  const last = content.chapters.length - 1;

  const base = (process.env.NEXT_PUBLIC_APP_URL ?? 'https://pablostefan.com.br').trim().replace(/\/$/, '');
  const jsonLd = {
    '@context': 'https://schema.org',
    '@graph': [
      {
        '@type': 'Person',
        '@id': `${base}/#pablo`,
        name: site.brand.name,
        url: `${base}/${locale}`,
        jobTitle: locale === 'pt' ? 'Arquiteto de Software Mobile (Flutter)' : 'Mobile Software Architect (Flutter)',
        worksFor: { '@type': 'Organization', name: 'XP Inc.' },
        knowsAbout: locale === 'pt'
          ? ['Flutter', 'Dart', 'Design system', 'Arquitetura mobile', 'Animação']
          : ['Flutter', 'Dart', 'Design systems', 'Mobile architecture', 'Motion'],
        sameAs: Object.values(site.links).filter((href) => href.startsWith('https://') && !href.includes('wa.me')),
      },
      {
        '@type': 'WebSite',
        '@id': `${base}/#website`,
        url: base,
        name: site.brand.name,
        description: t(site.meta.description, locale as Locale),
        inLanguage: locale === 'pt' ? 'pt-BR' : 'en',
        author: { '@id': `${base}/#pablo` },
      },
    ],
  };

  return (
    <>
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd).replace(/</g, '\\u003c') }}
      />
      <Stage config={site.theme.scene} />
      <div className="grain" aria-hidden="true" />
      <ScrollShell />
      <EasterEggs
        consoleMessage={t(site.easterEggs.consoleMessage, locale as Locale)}
        konami={site.easterEggs.konami}
        splash={site.easterEggs.dropRipplesOnClick}
        goldenHour={site.easterEggs.goldenHour.enabled}
      />
      <Header content={content} />
      <main id="content">
        {content.chapters.slice(0, last).map((c, i) => <Chapter key={c.id} content={content} i={i} />)}
        <div className="solid" data-solid>
          <Work content={content} />
          <AiWork content={content} />
          <Career content={content} />
          <OpenSource content={content} />
          <Words content={content} />
          <Writing content={content} />
        </div>
        <Chapter content={content} i={last} />
      </main>
      <Footer content={content} />
    </>
  );
}

export { HomePage as default };

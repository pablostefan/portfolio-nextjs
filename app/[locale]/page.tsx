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

  return (
    <>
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

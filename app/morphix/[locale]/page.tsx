import type { Metadata } from 'next';
import { setRequestLocale } from 'next-intl/server';
import { notFound } from 'next/navigation';
import mx from '@/content/morphix.json';
import site from '@/content/site.json';
import { MxStage } from '@/components/morphix/MxStage';
import { MxChapter, MxFeatures, MxFooter, MxGallery, MxHeader, MxSetup, MxStudio } from '@/components/morphix/MxSections';
import { ScrollShell } from '@/components/nucleo/ScrollShell';
import { t } from '@/lib/content';
import { locales, type Locale } from '@/i18n';

export const revalidate = 3600;

export function generateStaticParams() {
  return locales.map((locale) => ({ locale }));
}

export async function generateMetadata({ params }: { params: Promise<{ locale: string }> }): Promise<Metadata> {
  const { locale } = await params;
  const l = (locale === 'en' ? 'en' : 'pt') as Locale;
  const title = t(mx.meta.title, l);
  const description = t(mx.meta.description, l);
  return {
    metadataBase: new URL(process.env.NEXT_PUBLIC_APP_URL ?? 'https://pablostefan.com.br'),
    title: { absolute: title },
    description,
    alternates: { canonical: `/morphix/${l}`, languages: { pt: '/morphix/pt', en: '/morphix/en', 'x-default': '/morphix/pt' } },
    openGraph: { type: 'website', url: `/morphix/${l}`, title, description, siteName: 'Morphix', locale: l === 'pt' ? 'pt_BR' : 'en_US', alternateLocale: l === 'pt' ? 'en_US' : 'pt_BR' },
    twitter: { card: 'summary_large_image', title, description },
  };
}

async function MorphixPage({ params }: { params: Promise<{ locale: string }> }) {
  const { locale } = await params;
  if (!locales.includes(locale as Locale)) notFound();
  setRequestLocale(locale);
  const l = locale as Locale;
  const last = mx.chapters.length - 1;

  return (
    <>
      <MxStage
        config={{
          scene: site.theme.scene as never,
          label: l === 'pt' ? 'Continuar' : 'Continue',
          baseTag: 'BASE · main',
          headTag: 'HEAD · feat/button-refresh',
          stories: ['primary', 'secondary', 'danger', 'loading', 'disabled', 'playground'],
          muted: site.theme.muted,
          ink: site.theme.ink,
          onaccent: site.theme.onaccent,
        }}
      />
      <div className="grain" aria-hidden="true" />
      <ScrollShell />
      <MxHeader locale={l} />
      <main id="content">
        {mx.chapters.slice(0, last).map((c, i) => <MxChapter key={c.id} locale={l} i={i} />)}
        <div className="solid" data-solid>
          <MxStudio locale={l} />
          <MxGallery locale={l} />
          <MxFeatures locale={l} />
          <MxSetup locale={l} />
        </div>
        <MxChapter locale={l} i={last} />
      </main>
      <MxFooter locale={l} />
    </>
  );
}

export { MorphixPage as default };

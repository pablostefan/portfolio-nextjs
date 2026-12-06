import type { Metadata, Viewport } from 'next';
import type { ReactNode } from 'react';
import { Hanken_Grotesk, IBM_Plex_Mono } from 'next/font/google';
import { NextIntlClientProvider } from 'next-intl';
import { getMessages, setRequestLocale } from 'next-intl/server';
import { notFound } from 'next/navigation';
import site from '@/content/site.json';
import { locales, type Locale } from '@/i18n';
import '../globals.css';

const sans = Hanken_Grotesk({ subsets: ['latin'], weight: ['300', '400', '500'], variable: '--font-sans' });
const mono = IBM_Plex_Mono({ subsets: ['latin'], weight: ['400'], variable: '--font-mono' });

const theme = site.theme;

/** Theme tokens come from content/site.json so colors live in one place. */
const themeCss = `:root{--bg:${theme.bg};--ink:${theme.ink};--muted:${theme.muted};--line:${theme.line};--accent:${theme.accent};--onaccent:${theme.onaccent}}`;

export async function generateMetadata({ params }: { params: Promise<{ locale: string }> }): Promise<Metadata> {
  const { locale } = await params;
  const l = (locale === 'en' ? 'en' : 'pt') as Locale;
  const title = site.meta.title[l];
  const description = site.meta.description[l];
  const v = process.env.NEXT_PUBLIC_ASSET_VERSION ?? '1';
  return {
    metadataBase: new URL(process.env.NEXT_PUBLIC_APP_URL ?? 'https://pablostefan.com.br'),
    title: { default: title, template: `%s | ${site.brand.name}` },
    description,
    icons: {
      icon: [
        { url: `/icon.svg?v=${v}`, type: 'image/svg+xml' },
        { url: `/favicon.ico?v=${v}`, sizes: '32x32', type: 'image/x-icon' },
      ],
      shortcut: [`/favicon.ico?v=${v}`],
      apple: [{ url: `/apple-icon?v=${v}`, sizes: '180x180', type: 'image/png' }],
    },
    alternates: {
      canonical: `/${l}`,
      languages: { pt: '/pt', en: '/en', 'x-default': '/pt' },
    },
    openGraph: {
      type: 'website',
      url: `/${l}`,
      title,
      description,
      siteName: site.brand.name,
      locale: l === 'pt' ? 'pt_BR' : 'en_US',
      alternateLocale: l === 'pt' ? 'en_US' : 'pt_BR',
    },
    twitter: { card: 'summary_large_image', title, description },
  };
}

export const viewport: Viewport = {
  themeColor: theme.bg,
  colorScheme: 'dark',
};

interface LocaleLayoutProps {
  children: ReactNode;
  params: Promise<{ locale: string }>;
}

export function generateStaticParams() {
  return locales.map((locale) => ({ locale }));
}

async function LocaleLayout({ children, params }: LocaleLayoutProps) {
  const { locale } = await params;
  if (!locales.includes(locale as Locale)) notFound();
  setRequestLocale(locale);
  const messages = await getMessages();

  return (
    <html lang={locale === 'pt' ? 'pt-BR' : 'en'} className={`${sans.variable} ${mono.variable}`}>
      <head>
        <style dangerouslySetInnerHTML={{ __html: themeCss }} />
      </head>
      <body id="top">
        <NextIntlClientProvider messages={messages}>{children}</NextIntlClientProvider>
      </body>
    </html>
  );
}

export { LocaleLayout as default };

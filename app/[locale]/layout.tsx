import type { Metadata, Viewport } from 'next';
import type { ReactNode } from 'react';
import { Instrument_Serif, Inter_Tight, JetBrains_Mono } from 'next/font/google';
import { NextIntlClientProvider } from 'next-intl';
import { getMessages, setRequestLocale } from 'next-intl/server';
import { notFound } from 'next/navigation';
import site from '@/content/site.json';
import { locales, type Locale } from '@/i18n';
import '../globals.css';

const display = Instrument_Serif({ subsets: ['latin'], weight: '400', style: ['normal', 'italic'], variable: '--font-display' });
const body = Inter_Tight({ subsets: ['latin'], weight: ['400', '500'], variable: '--font-body' });
const mono = JetBrains_Mono({ subsets: ['latin'], weight: ['400'], variable: '--font-mono' });

const { light, dark } = site.theme;

/** Theme tokens come from content/site.json so colors live in one place. */
const themeCss = `
:root{--bg:${light.bg};--ink:${light.ink};--muted:${light.muted};--line:${light.line};--accent:${light.ink};--onaccent:${light.bg}}
:root[data-theme=dark]{--bg:${dark.bg};--ink:${dark.ink};--muted:${dark.muted};--line:${dark.line};--accent:${dark.accent};--onaccent:${dark.bg}}`;

/** Runs before paint: saved choice, else the system preference. Avoids a light flash in dark mode. */
const themeScript = `(function(){try{var k=${JSON.stringify(site.theme.storageKey)};var s=localStorage.getItem(k);var d=s?s==='dark':matchMedia('(prefers-color-scheme: dark)').matches;document.documentElement.dataset.theme=d?'dark':'light'}catch(e){document.documentElement.dataset.theme='light'}})()`;

export async function generateMetadata({ params }: { params: Promise<{ locale: string }> }): Promise<Metadata> {
  const { locale } = await params;
  const l = (locale === 'en' ? 'en' : 'pt') as Locale;
  const title = site.meta.title[l];
  const description = site.meta.description[l];
  return {
    metadataBase: new URL(process.env.NEXT_PUBLIC_APP_URL ?? 'https://pablostefan.com.br'),
    title: { default: title, template: `%s | ${site.brand.name}` },
    description,
    alternates: { languages: { pt: '/pt', en: '/en' } },
    icons: {
      icon: [{ url: '/icon', type: 'image/png' }],
      apple: [{ url: '/apple-icon', type: 'image/png' }],
      shortcut: ['/favicon.ico'],
    },
    openGraph: {
      type: 'website',
      url: process.env.NEXT_PUBLIC_APP_URL,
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
  themeColor: [
    { media: '(prefers-color-scheme: light)', color: light.bg },
    { media: '(prefers-color-scheme: dark)', color: dark.bg },
  ],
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
    <html lang={locale === 'pt' ? 'pt-BR' : 'en'} className={`${display.variable} ${body.variable} ${mono.variable}`} suppressHydrationWarning>
      <head>
        <script dangerouslySetInnerHTML={{ __html: themeScript }} />
        <style dangerouslySetInnerHTML={{ __html: themeCss }} />
      </head>
      <body id="top">
        <NextIntlClientProvider messages={messages}>{children}</NextIntlClientProvider>
      </body>
    </html>
  );
}

export { LocaleLayout as default };

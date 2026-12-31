import type { Metadata } from 'next';
import type { ReactNode } from 'react';
import LocaleLayout, { generateMetadata as localeMetadata } from '../[locale]/layout';

export { viewport } from '../[locale]/layout';

/** /clinicas has no language segment: it is written for clinics in São Paulo, in Portuguese only. */
const params = Promise.resolve({ locale: 'pt' });

interface ClinicasLayoutProps {
  children: ReactNode;
}

export function generateMetadata(): Promise<Metadata> {
  return localeMetadata({ params });
}

function ClinicasLayout({ children }: ClinicasLayoutProps) {
  return <LocaleLayout params={params}>{children}</LocaleLayout>;
}

export { ClinicasLayout as default };

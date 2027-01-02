import type { MetadataRoute } from 'next';

const BASE_URL = (process.env.NEXT_PUBLIC_APP_URL ?? 'https://pablostefan.com.br').trim().replace(/\/$/, '');

export default function sitemap(): MetadataRoute.Sitemap {
  const lastModified = new Date();
  const alternates = {
    languages: {
      pt: `${BASE_URL}/pt`,
      en: `${BASE_URL}/en`,
    },
  };

  return [
    {
      url: `${BASE_URL}/pt`,
      lastModified,
      changeFrequency: 'monthly',
      priority: 1,
      alternates,
    },
    {
      url: `${BASE_URL}/en`,
      lastModified,
      changeFrequency: 'monthly',
      priority: 0.9,
      alternates,
    },
    {
      url: `${BASE_URL}/morphix/pt`,
      lastModified,
      changeFrequency: 'monthly',
      priority: 0.7,
      alternates: { languages: { pt: `${BASE_URL}/morphix/pt`, en: `${BASE_URL}/morphix/en` } },
    },
    {
      url: `${BASE_URL}/morphix/en`,
      lastModified,
      changeFrequency: 'monthly',
      priority: 0.6,
      alternates: { languages: { pt: `${BASE_URL}/morphix/pt`, en: `${BASE_URL}/morphix/en` } },
    },
    ...['/clinicas', '/clinicas/modelos'].map(path => ({
      url: `${BASE_URL}${path}`,
      lastModified,
      changeFrequency: 'monthly' as const,
      priority: 0.7,
    })),
    ...['pt', 'en'].map(locale => ({
      url: `${BASE_URL}/morphix/${locale}/presentation`,
      lastModified,
      alternates: { languages: {
        pt: `${BASE_URL}/morphix/pt/presentation`,
        en: `${BASE_URL}/morphix/en/presentation`,
      } },
    })),
  ];
}

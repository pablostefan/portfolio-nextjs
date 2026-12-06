import type { MetadataRoute } from 'next';

const BASE_URL = (process.env.NEXT_PUBLIC_APP_URL ?? 'https://pablostefan.com.br').replace(/\/$/, '');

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
  ];
}

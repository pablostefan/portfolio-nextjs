import type { MetadataRoute } from 'next';
import site from '@/content/site.json';

export default function manifest(): MetadataRoute.Manifest {
  return {
    name: site.meta.title.pt,
    short_name: site.brand.name,
    description: site.meta.description.pt,
    start_url: '/',
    display: 'standalone',
    background_color: site.theme.bg,
    theme_color: site.theme.bg,
    icons: [
      { src: '/icon', sizes: '32x32', type: 'image/png' },
      { src: '/apple-icon', sizes: '180x180', type: 'image/png' },
      { src: '/logo.png', sizes: '1024x1024', type: 'image/png', purpose: 'any' },
    ],
  };
}

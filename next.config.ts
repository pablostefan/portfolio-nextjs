import type { NextConfig } from 'next';
import createNextIntlPlugin from 'next-intl/plugin';

const withNextIntl = createNextIntlPlugin('./i18n.ts');

// Unique per deploy on Vercel (commit SHA or deployment ID) so browsers fetch fresh icons/assets automatically.
const assetVersion =
  process.env.VERCEL_GIT_COMMIT_SHA?.slice(0, 8) ||
  process.env.VERCEL_DEPLOYMENT_ID ||
  Date.now().toString(36);

const nextConfig: NextConfig = {
  env: {
    NEXT_PUBLIC_ASSET_VERSION: assetVersion,
  },
  images: {
    remotePatterns: [
      { protocol: 'https', hostname: 'media.licdn.com' },
      { protocol: 'https', hostname: 'avatars.githubusercontent.com' },
      { protocol: 'https', hostname: 'images.credly.com' },
      { protocol: 'https', hostname: 'cdn.credly.com' },
    ],
  },
  // Os modelos são HTML puro em public/. O "/site" no fim mantém os caminhos relativos deles funcionando.
  async rewrites() {
    return [{ source: '/clinicas/modelos/:modelo/site', destination: '/clinicas/modelos/:modelo/index.html' }];
  },
  async headers() {
    const noStaleCache = [
      { key: 'Cache-Control', value: 'public, max-age=0, must-revalidate' },
    ];
    return [
      {
        source: '/(.*)',
        headers: [
          { key: 'X-Frame-Options', value: 'DENY' },
          { key: 'X-Content-Type-Options', value: 'nosniff' },
          { key: 'Referrer-Policy', value: 'strict-origin-when-cross-origin' },
          {
            key: 'Permissions-Policy',
            value: 'camera=(), microphone=(), geolocation=()',
          },
        ],
      },
      { source: '/favicon.ico', headers: noStaleCache },
      { source: '/icon.svg', headers: noStaleCache },
      { source: '/apple-icon', headers: noStaleCache },
      { source: '/projects/:path*', headers: noStaleCache },
    ];
  },
};

export default withNextIntl(nextConfig);

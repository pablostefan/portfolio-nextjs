import createMiddleware from 'next-intl/middleware';

export default createMiddleware({
  locales: ['pt', 'en'],
  defaultLocale: 'pt',
  localeDetection: true,
});

export const config = {
  matcher: ['/((?!api|morphix|clinicas|_next|_vercel|icon|apple-icon|.*\\..*).*)'
  ],
};

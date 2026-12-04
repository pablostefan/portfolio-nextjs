import site from '@/content/site.json';
import { getLocale, getTranslations } from 'next-intl/server';

export default async function NotFound() {
  const locale = await getLocale();
  const t = await getTranslations('not_found');
  return (
    <>
      <header className='top'>
        <a className='logo' href={`/${locale}`}>
          {site.brand.name}
        </a>
      </header>
      <main className='lost'>
        <div className='lost-piece' aria-hidden='true' />
        <p className='mono lbl'>
          <b>404</b>
          <span>{t('label')}</span>
        </p>
        <h1 className='big'>
          {t('title_a')} <em>{t('title_b')}</em>.
        </h1>
        <p className='body'>{t('body')}</p>
        <nav className='links'>
          <a href={`/${locale}`}>{t('back')}</a>
        </nav>
      </main>
    </>
  );
}

import { getTranslations } from 'next-intl/server';
import certificationsData from '@/data/certifications.json';
import type { SiteContent } from '@/lib/content';
import { t as pick } from '@/lib/content';
import { Inline } from './Text';

type Row = { key: string; name: string; description: string; meta: string; href?: string };

/** Where AI shows up in the work. Texts live in content/site.json → sections.ai. */
export async function AiWork({ content }: { content: SiteContent }) {
  const tr = await getTranslations('ai');
  const { locale, site } = content;
  const { title, lead, items, certificates } = site.sections.ai;
  const count = certificationsData.certifications.filter((c) => certificates.issuers.includes(c.issuer)).length;

  const rows: Row[] = items.map((item) => ({
    key: item.name.pt,
    name: pick(item.name, locale),
    description: pick(item.description, locale),
    meta: pick(item.meta, locale),
    href: 'href' in item ? item.href?.replace('{locale}', locale) : undefined,
  }));
  rows.push({
    key: 'certificates',
    name: pick(certificates.name, locale).replace('{count}', String(count)),
    description: pick(certificates.description, locale),
    meta: pick(certificates.link, locale),
    href: '#certificacoes',
  });

  return (
    <section className="block" id="ia" aria-labelledby="ia-t" data-reveal>
      <div className="lbl mono"><b>✦</b><span>{tr('eyebrow')}</span></div>
      <h2 className="sec" id="ia-t"><Inline text={pick(title, locale)} /></h2>
      <p className="lead">{pick(lead, locale)}</p>
      <ul className="rows">
        {rows.map((r) => {
          const external = r.href?.startsWith('http');
          const cells = (
            <>
              <span className="n">{r.name}</span>
              <span className="d">{r.description}</span>
              <span className="m mono">{r.meta}{r.href ? (external ? ' ↗' : ' →') : ''}</span>
            </>
          );
          return (
            <li key={r.key}>
              {r.href ? (
                <a href={r.href} {...(external ? { target: '_blank', rel: 'noopener noreferrer' } : {})}>{cells}</a>
              ) : (
                <div className="still">{cells}</div>
              )}
            </li>
          );
        })}
      </ul>
    </section>
  );
}

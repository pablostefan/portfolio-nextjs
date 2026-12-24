import { getTranslations } from 'next-intl/server';
import certificationsData from '@/data/certifications.json';
import type { SiteContent } from '@/lib/content';
import { t as pick } from '@/lib/content';
import type { Certification } from '@/types';
import { Inline } from './Text';

/** One row per issuer, newest first (the order of data/certifications.json breaks ties). */
export async function Certifications({ content }: { content: SiteContent }) {
  const tr = await getTranslations('career');
  const { locale, site } = content;
  const list = certificationsData.certifications as Certification[];
  const newestFirst = [...list].sort((a, b) => b.issueDate.localeCompare(a.issueDate));
  const byIssuer = new Map<string, Certification[]>();
  for (const c of newestFirst) byIssuer.set(c.issuer, [...(byIssuer.get(c.issuer) ?? []), c]);

  return (
    <section className="block" id="certificacoes" aria-labelledby="certificacoes-t" data-reveal>
      <div className="lbl mono"><b>✦</b><span>{tr('certifications')}</span></div>
      <h2 className="sec" id="certificacoes-t"><Inline text={pick(site.sections.certifications.title, locale)} /></h2>
      <p className="lead">{tr('certifications_lead', { count: list.length })}</p>
      <ul className="issuers">
        {[...byIssuer].map(([issuer, certs]) => (
          <li key={issuer}>
            <div>
              <h3>{issuer}</h3>
              <p className="when mono">{certs[0].issueDate.slice(0, 4)} · {certs.length}</p>
            </div>
            <ul>
              {certs.map((c) => (
                <li key={c.id}>
                  {c.credentialUrl ? (
                    <a href={c.credentialUrl} target="_blank" rel="noopener noreferrer">{c.name} <i aria-hidden="true">↗</i></a>
                  ) : (
                    <span>{c.name}</span>
                  )}
                </li>
              ))}
            </ul>
          </li>
        ))}
      </ul>
    </section>
  );
}

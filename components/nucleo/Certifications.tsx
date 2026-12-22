import { getTranslations } from 'next-intl/server';
import certificationsData from '@/data/certifications.json';
import type { Certification } from '@/types';

/** One row per issuer, newest first (the order of data/certifications.json breaks ties). */
export async function Certifications() {
  const tr = await getTranslations('career');
  const list = certificationsData.certifications as Certification[];
  const newestFirst = [...list].sort((a, b) => b.issueDate.localeCompare(a.issueDate));
  const byIssuer = new Map<string, Certification[]>();
  for (const c of newestFirst) byIssuer.set(c.issuer, [...(byIssuer.get(c.issuer) ?? []), c]);

  return (
    <>
      <h3 className="sub mono">
        {tr('certifications')} <span>{list.length}</span>
      </h3>
      <ul className="certs">
        {[...byIssuer].map(([issuer, certs]) => (
          <li key={issuer}>
            <div className="when mono">{issuer} · {certs[0].issueDate.slice(0, 4)}</div>
            <ul>
              {certs.map((c) => (
                <li key={c.id}>
                  {c.credentialUrl ? (
                    <a href={c.credentialUrl} target="_blank" rel="noopener noreferrer">{c.name} ↗</a>
                  ) : (
                    c.name
                  )}
                </li>
              ))}
            </ul>
          </li>
        ))}
      </ul>
    </>
  );
}

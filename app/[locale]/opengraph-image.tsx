import { readFile } from 'node:fs/promises';
import { join } from 'node:path';
import { ImageResponse } from 'next/og';
import site from '@/content/site.json';
import { locales, type Locale } from '@/i18n';

export const size = { width: 1200, height: 630 };
export const contentType = 'image/png';
export const alt = site.og.alt.pt;

export function generateStaticParams() {
  return locales.map((locale) => ({ locale }));
}

const { bg, ink, muted, line, accent } = site.theme;
const font = (f: string) => readFile(join(process.cwd(), 'assets/og', f));

/** "viram *produto*." → plain and accent runs. */
function runs(text: string) {
  return text.split(/(\*[^*]+\*)/).filter(Boolean).map((t, i) =>
    t.startsWith('*') ? (
      <span key={i} style={{ color: accent }}>{t.slice(1, -1)}</span>
    ) : (
      <span key={i} style={{ whiteSpace: 'pre' }}>{t}</span>
    ),
  );
}

/** Loose pieces around the phone, like the first chapter of the site. */
const loose = [
  { x: 770, y: 92, s: 46, r: -14, c: accent },
  { x: 1088, y: 150, s: 34, r: 22, c: line },
  { x: 1062, y: 436, s: 52, r: 9, c: accent },
  { x: 748, y: 470, s: 30, r: 31, c: line },
];

export default async function OgImage({ params }: { params: Promise<{ locale: string }> }) {
  const { locale } = await params;
  const l = (locale === 'en' ? 'en' : 'pt') as Locale;
  const [light, medium, mono] = await Promise.all([
    font('HankenGrotesk-Light.ttf'),
    font('HankenGrotesk-Medium.ttf'),
    font('IBMPlexMono-Regular.ttf'),
  ]);
  const host = new URL(process.env.NEXT_PUBLIC_APP_URL ?? 'https://pablostefan.com.br').host;
  const label = { fontFamily: 'Plex', fontSize: 18, letterSpacing: 2.5, textTransform: 'uppercase' as const, color: muted };

  return new ImageResponse(
    (
      <div style={{ width: '100%', height: '100%', display: 'flex', position: 'relative', background: bg, color: ink, fontFamily: 'Hanken' }}>
        {/* copy */}
        <div style={{ display: 'flex', flexDirection: 'column', justifyContent: 'space-between', padding: '64px 0 60px 80px', width: 740 }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: 16 }}>
            <div style={{ width: 10, height: 10, background: accent, borderRadius: 2 }} />
            <span style={{ fontWeight: 500, fontSize: 30, letterSpacing: -0.6 }}>{site.brand.name}</span>
          </div>
          <div style={{ display: 'flex', flexDirection: 'column' }}>
            <span style={{ ...label, marginBottom: 26 }}>{site.og.role[l]}</span>
            {site.og.title[l].map((t) => (
              <div key={t} style={{ display: 'flex', fontWeight: 300, fontSize: 88, lineHeight: 1, letterSpacing: -4.2 }}>
                {runs(t)}
              </div>
            ))}
          </div>
          <span style={label}>{host}</span>
        </div>

        {/* phone being assembled */}
        <div
          style={{
            position: 'absolute',
            left: 820,
            top: 86,
            width: 236,
            height: 458,
            display: 'flex',
            flexWrap: 'wrap',
            alignContent: 'flex-start',
            gap: 12,
            padding: '58px 22px 22px',
            border: `3px solid ${ink}`,
            borderRadius: 44,
            background: '#11141A',
          }}
        >
          <div style={{ position: 'absolute', top: 16, left: 84, width: 62, height: 18, borderRadius: 9, background: bg }} />
          {[accent, line, line, line, accent, line, line, line, line, accent, line, line].map((c, i) => (
            <div key={i} style={{ width: 54, height: 54, borderRadius: 12, background: c, opacity: i === 11 ? 0.35 : 1 }} />
          ))}
        </div>
        {loose.map((p, i) => (
          <div
            key={i}
            style={{
              position: 'absolute',
              left: p.x,
              top: p.y,
              width: p.s,
              height: p.s,
              borderRadius: p.s * 0.22,
              background: p.c,
              transform: `rotate(${p.r}deg)`,
            }}
          />
        ))}
      </div>
    ),
    {
      ...size,
      fonts: [
        { name: 'Hanken', data: light, weight: 300, style: 'normal' },
        { name: 'Hanken', data: medium, weight: 500, style: 'normal' },
        { name: 'Plex', data: mono, weight: 400, style: 'normal' },
      ],
    },
  );
}

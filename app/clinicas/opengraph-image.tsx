import { readFile } from 'node:fs/promises';
import { join } from 'node:path';
import { ImageResponse } from 'next/og';
import content from '@/content/clinicas.json';
import site from '@/content/site.json';

export const size = { width: 1200, height: 630 };
export const contentType = 'image/png';
export const alt = content.meta.ogAlt;

const { bg, ink, muted, line, accent, onaccent } = site.theme;
const font = (f: string) => readFile(join(process.cwd(), 'assets/og', f));
const label = { fontFamily: 'Plex', fontSize: 18, letterSpacing: 2.5, textTransform: 'uppercase' as const, color: muted };
const title = content.chapters[0].title.map((line) => line.replaceAll('*', ''));
/** The first three messages of the page's conversation: reminder, request, new time. */
const bubbles = content.scene[1].cards.slice(0, 3);

function Bubble({ text, mine }: { text: string; mine: boolean }) {
  return (
    <div
      style={{
        display: 'flex',
        alignSelf: mine ? 'flex-end' : 'flex-start',
        maxWidth: 300,
        padding: '14px 18px',
        fontSize: 21,
        lineHeight: 1.35,
        border: `2px solid ${mine ? accent : line}`,
        background: mine ? accent : bg,
        color: mine ? onaccent : ink,
      }}
    >
      {text}
    </div>
  );
}

export default async function OgImage() {
  const [light, medium, mono] = await Promise.all([
    font('HankenGrotesk-Light.ttf'),
    font('HankenGrotesk-Medium.ttf'),
    font('IBMPlexMono-Regular.ttf'),
  ]);
  const host = new URL(process.env.NEXT_PUBLIC_APP_URL ?? 'https://pablostefan.com.br').host;

  return new ImageResponse(
    (
      <div style={{ width: '100%', height: '100%', display: 'flex', background: bg, color: ink, fontFamily: 'Hanken' }}>
        <div style={{ display: 'flex', flexDirection: 'column', justifyContent: 'space-between', padding: '64px 0 60px 80px', width: 740 }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: 16 }}>
            <div style={{ width: 10, height: 10, background: accent }} />
            <span style={{ fontWeight: 500, fontSize: 30, letterSpacing: -0.6 }}>{site.brand.name}</span>
          </div>
          <div style={{ display: 'flex', flexDirection: 'column' }}>
            <span style={{ ...label, marginBottom: 26 }}>Para clínicas · São Paulo</span>
            {title.map((t) => (
              <div key={t} style={{ display: 'flex', fontWeight: 300, fontSize: 72, lineHeight: 1.04, letterSpacing: -3 }}>{t}</div>
            ))}
          </div>
          <span style={label}>{host}/clinicas</span>
        </div>
        <div style={{ display: 'flex', flexDirection: 'column', justifyContent: 'center', gap: 16, width: 380, marginLeft: 20 }}>
          {bubbles.map((b) => <Bubble key={b.text} text={b.text} mine={b.tone === 'accent'} />)}
        </div>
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

import { readFile } from 'node:fs/promises';
import { join } from 'node:path';
import { ImageResponse } from 'next/og';
import content from '@/content/modelos.json';
import site from '@/content/site.json';

export const size = { width: 1200, height: 630 };
export const contentType = 'image/png';
export const alt = content.meta.ogAlt;

const { bg, ink, accent } = site.theme;
const asset = (f: string) => readFile(join(process.cwd(), 'assets/og', f));
const title = content.hero.title.join(' ').replaceAll('*', '');

export default async function OgImage() {
  const [light, medium, strip] = await Promise.all([
    asset('HankenGrotesk-Light.ttf'),
    asset('HankenGrotesk-Medium.ttf'),
    asset('modelos.jpg'),
  ]);

  return new ImageResponse(
    (
      <div style={{ width: '100%', height: '100%', display: 'flex', flexDirection: 'column', justifyContent: 'space-between', background: bg, color: ink, fontFamily: 'Hanken' }}>
        <div style={{ display: 'flex', flexDirection: 'column', padding: '48px 56px 0' }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: 16 }}>
            <div style={{ width: 10, height: 10, background: accent }} />
            <span style={{ fontWeight: 500, fontSize: 30, letterSpacing: -0.6 }}>{site.brand.name}</span>
          </div>
          <div style={{ display: 'flex', marginTop: 32, fontWeight: 300, fontSize: 78, lineHeight: 1.04, letterSpacing: -3 }}>{title}</div>
        </div>
        <img src={`data:image/jpeg;base64,${strip.toString('base64')}`} width={1200} height={356} alt="" />
      </div>
    ),
    {
      ...size,
      fonts: [
        { name: 'Hanken', data: light, weight: 300, style: 'normal' },
        { name: 'Hanken', data: medium, weight: 500, style: 'normal' },
      ],
    },
  );
}

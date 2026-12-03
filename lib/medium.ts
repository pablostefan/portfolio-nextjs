import type { MediumPost } from '@/types';
import site from '@/content/site.json';

const decode = (s: string) =>
  s
    .replace(/^<!\[CDATA\[([\s\S]*)\]\]>$/, '$1')
    .replace(/&amp;/g, '&')
    .replace(/&lt;/g, '<')
    .replace(/&gt;/g, '>')
    .replace(/&quot;/g, '"')
    .replace(/&#39;/g, "'")
    .trim();

function tag(xml: string, name: string): string | undefined {
  const m = xml.match(new RegExp(`<${name}[^>]*>([\\s\\S]*?)</${name}>`));
  return m ? decode(m[1]) : undefined;
}

/** Parses a Medium RSS feed (no dependencies). Exported for tests/scripts. */
export function parseMediumFeed(xml: string, limit = 3): MediumPost[] {
  const items = xml.match(/<item>[\s\S]*?<\/item>/g) ?? [];
  return items.slice(0, limit).flatMap((item) => {
    const title = tag(item, 'title');
    const url = tag(item, 'link')?.split('?')[0];
    if (!title || !url) return [];
    const categories = [...item.matchAll(/<category>([\s\S]*?)<\/category>/g)].map((m) => decode(m[1]));
    const content = tag(item, 'content:encoded') ?? '';
    const image = content.match(/<img[^>]+src="([^"]+)"/)?.[1];
    const pub = tag(item, 'pubDate');
    return [{
      title,
      url,
      publishedAt: pub ? new Date(pub).toISOString() : '',
      categories,
      ...(image ? { image } : {}),
    }];
  });
}

export async function fetchMediumPosts(): Promise<MediumPost[]> {
  const { mediumUser, mediumLimit, revalidateSeconds } = site.sources;
  const res = await fetch(`https://medium.com/feed/@${mediumUser}`, {
    next: { revalidate: revalidateSeconds },
  });
  if (!res.ok) throw new Error(`Medium RSS error: ${res.status}`);
  return parseMediumFeed(await res.text(), mediumLimit);
}

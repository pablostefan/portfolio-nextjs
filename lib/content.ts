import site from '@/content/site.json';
import profileData from '@/data/profile.json';
import { fetchPortfolioProjects } from '@/lib/github';
import { fetchEnrichedCertifications } from '@/lib/credly';
import { fetchMediumPosts } from '@/lib/medium';
import type { Locale } from '@/i18n';
import type { Certification, FullProfile, MediumPost, Project } from '@/types';

type Site = typeof site;
type L = { pt: string; en: string };

/** One localized string from a { pt, en } pair, falling back to PT. */
export const t = (value: L | undefined, locale: Locale): string => value?.[locale] || value?.pt || '';

/** A title line like "segue o *sistema*." split into plain and italic parts. */
export function parseEmphasis(line: string): { text: string; em: boolean }[] {
  return line.split(/(\*[^*]+\*)/).filter(Boolean).map((part) =>
    part.startsWith('*') && part.endsWith('*') ? { text: part.slice(1, -1), em: true } : { text: part, em: false },
  );
}

export interface SiteContent {
  locale: Locale;
  site: Site;
  profile: FullProfile;
  chapters: Array<{
    id: string;
    scene: string;
    index: string;
    eyebrow: string;
    title: string[];
    body: string;
    stats?: { value: string; label: string }[];
    project?: Project;
    links?: { key: string; href: string }[];
  }>;
  projects: Project[];
  certifications: Certification[];
  posts: MediumPost[];
  /** Which remote sources answered; the site renders without any of them. */
  live: { github: boolean; credly: boolean; medium: boolean };
}

const settle = async <T,>(p: Promise<T>, fallback: T): Promise<[T, boolean]> => {
  try { return [await p, true]; } catch { return [fallback, false]; }
};

/**
 * Everything a page needs, in one call: editable texts from content/site.json,
 * career data from data/profile.json (LinkedIn export), and live data from
 * GitHub, Credly and Medium. Remote failures degrade to empty lists.
 */
export async function getSiteContent(locale: Locale): Promise<SiteContent> {
  const [[projects, github], [certifications, credly], [posts, medium]] = await Promise.all([
    settle(fetchPortfolioProjects(), [] as Project[]),
    settle(fetchEnrichedCertifications(), [] as Certification[]),
    settle(fetchMediumPosts(), [] as MediumPost[]),
  ]);

  const profile = profileData as FullProfile;
  const links = site.links as Record<string, string>;

  const chapters = site.chapters.map((c) => {
    const ch = c as typeof c & { stats?: { value: string; label: L }[]; project?: string; links?: string[] };
    return {
      id: ch.id,
      scene: ch.scene,
      index: t(ch.index, locale),
      eyebrow: t(ch.eyebrow, locale),
      title: ch.title[locale] ?? ch.title.pt,
      body: t(ch.body, locale),
      ...(ch.stats ? { stats: ch.stats.map((s) => ({ value: s.value, label: t(s.label, locale) })) } : {}),
      ...(ch.project ? { project: projects.find((p) => p.name.toLowerCase() === ch.project) } : {}),
      ...(ch.links ? { links: ch.links.filter((k) => links[k]).map((k) => ({ key: k, href: links[k] })) } : {}),
    };
  });

  return {
    locale,
    site,
    profile: {
      ...profile,
      recommendations: (profile.recommendations ?? []).filter((r) => r.featured !== false),
    },
    chapters,
    projects,
    certifications,
    posts,
    live: { github, credly, medium },
  };
}

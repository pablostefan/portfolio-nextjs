import type { Project } from '@/types';
import site from '@/content/site.json';

const GITHUB_API = 'https://api.github.com';
const USERNAME   = site.sources.githubUser;
const TOPIC      = site.sources.githubTopic;
const FEATURED_REPOSITORIES = new Set(site.sources.githubFeatured);

/** Raw shape returned by the GitHub REST API */
interface GitHubRepo {
  id: number;
  name: string;
  description: string | null;
  html_url: string;
  homepage: string | null;
  topics: string[];
  stargazers_count: number;
  language: string | null;
  updated_at: string;
  fork: boolean;
  private: boolean;
  archived: boolean;
}

function buildHeaders(): HeadersInit {
  const headers: Record<string, string> = {
    Accept: 'application/vnd.github+json',
    'X-GitHub-Api-Version': '2022-11-28',
  };
  if (process.env.GITHUB_TOKEN) {
    headers.Authorization = `Bearer ${process.env.GITHUB_TOKEN}`;
  }
  return headers;
}

export async function fetchPortfolioProjects(): Promise<Project[]> {
  const url = `${GITHUB_API}/users/${USERNAME}/repos?per_page=100&sort=updated`;

  let res = await fetch(url, {
    headers: buildHeaders(),
    next: { revalidate: site.sources.revalidateSeconds },
  });

  // Fallback without token if credentials are invalid
  if (res.status === 401 && process.env.GITHUB_TOKEN) {
    res = await fetch(url, {
      headers: { Accept: 'application/vnd.github+json', 'X-GitHub-Api-Version': '2022-11-28' },
      next: { revalidate: site.sources.revalidateSeconds },
    });
  }

  if (!res.ok) {
    throw new Error(`GitHub API error: ${res.status} ${res.statusText}`);
  }

  const repos: GitHubRepo[] = await res.json();

  return repos
    .filter(
      (r) =>
        !r.fork &&
        !r.private &&
        !r.archived &&
        (r.topics.includes(TOPIC) || FEATURED_REPOSITORIES.has(r.name)),
    )
    .sort((a, b) => {
      const aFeatured = FEATURED_REPOSITORIES.has(a.name);
      const bFeatured = FEATURED_REPOSITORIES.has(b.name);
      if (aFeatured !== bFeatured) return aFeatured ? -1 : 1;
      return b.stargazers_count - a.stargazers_count;
    })
    .slice(0, 6)
    .map((r) => ({
      id:               r.id,
      name:             r.name,
      description:      r.description,
      html_url:         r.html_url,
      homepage:         r.homepage,
      topics:           r.topics,
      stargazers_count: r.stargazers_count,
      language:         r.language,
      updated_at:       r.updated_at,
    }));
}

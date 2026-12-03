export interface Project {
  id: number;
  name: string;
  description: string | null;
  html_url: string;
  homepage: string | null;
  topics: string[];
  stargazers_count: number;
  language: string | null;
  updated_at: string;
}

export interface ExperienceEntry {
  title: { pt: string; en: string };
  company: string;
  period: { pt: string; en: string };
  description: { pt: string; en: string };
  bullets?: { pt: string[]; en: string[] };
  current: boolean;
}

export interface Profile {
  about: { pt: string; en: string };
  experience: ExperienceEntry[];
  skills: string[];
  medium: string;
}

export interface LinkedInProfile {
  firstName: string;
  lastName: string;
  headline?: string;
  photoUrl?: string;
}

export interface Certification {
  id: string;
  name: string;
  issuer: string;
  issueDate: string;
  expiryDate?: string;
  credentialId?: string;
  credentialUrl?: string;
  /** Populated at runtime via Credly OBI v2 or fallback */
  badgeImageUrl?: string;
}

// ─── Content layer (content/site.json + data/profile.json + APIs) ─────────────

export type Localized<T = string> = { pt: T; en: T };

export interface ProfileProject {
  name: string;
  description: Localized;
  url: string | null;
  period: Localized;
  startedOn?: string;
  finishedOn?: string | null;
}

export interface EducationEntry {
  school: string;
  degree: Localized;
  notes?: Localized;
  period: Localized;
  startedOn?: string;
  finishedOn?: string | null;
}

export interface Recommendation {
  author: string;
  role: string;
  company: string;
  text: string;
  date: string;
  /** Set to false in profile.json to keep it off the site */
  featured?: boolean;
}

export interface LanguageEntry {
  name: string;
  proficiency: string;
}

/** Profile including the optional fields filled by the LinkedIn export import */
export interface FullProfile extends Profile {
  headline?: Localized;
  projects?: ProfileProject[];
  education?: EducationEntry[];
  recommendations?: Recommendation[];
  languages?: LanguageEntry[];
  skillsHidden?: string[];
  sources?: { linkedinExport?: { importedAt?: string; summaryHash?: string } };
}

export interface MediumPost {
  title: string;
  url: string;
  publishedAt: string;
  categories: string[];
  image?: string;
}

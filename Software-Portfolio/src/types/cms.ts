import { RadarAxis, SkillItem } from '@/types';

export type PublishStatus = 'draft' | 'published';

export type ManagedProjectStatus = 'Completed' | 'In Progress' | 'Concept' | 'Archived';

export interface CmsNavItem {
  id: string;
  label: string;
  href: string;
  enabled: boolean;
  order: number;
}

export interface CmsSectionOrderItem {
  id:
    | 'home'
    | 'about'
    | 'arsenal'
    | 'skills'
    | 'projects'
    | 'experience'
    | 'education'
    | 'certifications'
    | 'achievements'
    | 'contact';
  label: string;
  enabled: boolean;
  order: number;
}

export interface CmsProject {
  id: string;
  slug: string;
  name: string;
  tagline: string;
  description: string;
  category: string;
  tags: string[];
  coverImage: string;
  gallery?: string[];
  videoUrl?: string;
  githubUrl?: string;
  liveUrl?: string;
  docsUrl?: string;
  status: ManagedProjectStatus;
  startDate?: string;
  endDate?: string;
  updatedYear?: string;
  metrics?: { label: string; value: string }[];
  featured: boolean;
  published: boolean;
  order: number;
}

export interface CmsSkill extends SkillItem {
  id: string;
  description?: string;
  featured?: boolean;
  published: boolean;
  order: number;
}

export interface CmsExperience {
  id: string;
  organization: string;
  role: string;
  location?: string;
  startDate?: string;
  endDate?: string;
  current?: boolean;
  description?: string;
  linkUrl?: string;
  featured?: boolean;
  published: boolean;
  order: number;
}

export interface CmsEducation {
  id: string;
  degree: string;
  institution: string;
  university?: string;
  dates?: string;
  grade?: string;
  description?: string;
  achievements?: string;
  published: boolean;
  order: number;
}

export interface CmsCertification {
  id: string;
  title: string;
  issuer: string;
  issueDate?: string;
  expiryDate?: string;
  credentialId?: string;
  credentialUrl?: string;
  fileUrl?: string;
  description?: string;
  featured?: boolean;
  published: boolean;
  order: number;
}

export interface CmsAchievement {
  id: string;
  title: string;
  organization?: string;
  date?: string;
  description?: string;
  imageUrl?: string;
  linkUrl?: string;
  published: boolean;
  order: number;
}

export interface CmsSocialLink {
  id: string;
  platform: string;
  label: string;
  url: string;
  enabled: boolean;
  order: number;
}

export interface CmsSiteSettings {
  brandName: string;
  brandSubtitle: string;
  siteTitle: string;
  siteDescription: string;
  heroBadge: string;
  heroHeadingFirst: string;
  heroHeadingAccent: string;
  heroSubtitle: string;
  primaryCtaLabel: string;
  secondaryCtaLabel: string;
  footerText: string;
  accentColor: string;
  defaultTheme: 'dark' | 'light';
  projectDisplayLimit: number | 'all';
  moreProjectsLabel: string;
  moreProjectsMode: 'inline' | 'page';
  prioritizeFeaturedProjects: boolean;
  projectCategories: string[];
  navigation: CmsNavItem[];
  sections: CmsSectionOrderItem[];
}

export interface CmsAbout {
  eyebrow: string;
  heading: string;
  intro: string;
  bio: string;
  profileImageUrl?: string;
  highlights: string[];
}

export interface CmsContact {
  eyebrow: string;
  heading: string;
  description: string;
  email: string;
  phone?: string;
  location?: string;
  socialLinks: CmsSocialLink[];
}

export interface SoftwareCmsDocument {
  version: number;
  updatedAt: string;
  site: CmsSiteSettings;
  about: CmsAbout;
  radarAxes: RadarAxis[];
  skillCategories: string[];
  skills: CmsSkill[];
  projects: CmsProject[];
  experience: CmsExperience[];
  education: CmsEducation[];
  certifications: CmsCertification[];
  achievements: CmsAchievement[];
  contact: CmsContact;
}

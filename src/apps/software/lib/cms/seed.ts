import { SoftwareCmsDocument } from '@software/types/cms';
import { FALLBACK_PROJECTS } from '@software/lib/data';
import { getSkillsData } from '@software/lib/skills';

export function createSeedCms(): SoftwareCmsDocument {
  const skillsRaw = getSkillsData();
  const statusMap: Record<string, 'Completed' | 'In Progress' | 'Concept' | 'Archived'> = {
    PRODUCTION: 'Completed',
    RESEARCH: 'In Progress',
    PROTOTYPE: 'Concept',
    'OPEN-SOURCE': 'Completed',
  };

  return {
    version: 1,
    updatedAt: new Date().toISOString(),
    site: {
      brandName: 'MR TECHNIQUES',
      brandSubtitle: 'SOFTWARE & AI/ML',
      siteTitle: 'MR TECHNIQUES — Software Engineer & AI/ML Portfolio',
      siteDescription:
        'Engineering portfolio of Mohammed Shajith (MR TECHNIQUES) — BE AI & ML Student, Full-Stack Developer, and Computer Vision Builder.',
      heroBadge: 'BE AI & ML ENGINEERING STUDENT • SOFTWARE DEVELOPER',
      heroHeadingFirst: 'Mohammed',
      heroHeadingAccent: 'Shajith',
      heroSubtitle:
        'Interactive engineering portfolio of MR TECHNIQUES — building full-stack web applications, computer vision pipelines, and clean software systems.',
      primaryCtaLabel: 'Explore Projects',
      secondaryCtaLabel: 'Contact',
      footerText: 'Mohammed Shajith — MR TECHNIQUES Engineering.',
      accentColor: '#06b6d4',
      defaultTheme: 'dark',
      projectDisplayLimit: 3,
      moreProjectsLabel: 'Show More',
      moreProjectsMode: 'inline',
      prioritizeFeaturedProjects: true,
      projectCategories: ['AI/ML & Vision', 'Full Stack Web', 'Creative Automation', 'Developer Tools'],
      expoMode: {
        enabled: true,
        eyebrow: 'MR TECHNIQUES // PROJECT EXHIBITION',
        title: 'Engineering Edition',
        subtitle:
          'An editorial exhibition walking through shipped systems, architecture choices, applied AI/ML pipelines, and technical craft.',
        expoButtonLabel: 'Expo Mode',
        showMoreLabel: 'Show More',
        showNavigation: true,
        closingHeading: 'End of Exhibition',
        closingText:
          'Thank you for exploring the MR TECHNIQUES Engineering Edition. Return to the main portfolio to continue browsing.',
        comeBackLabel: 'Come Back',
      },
      navigation: [
        { id: 'nav-home', label: 'Home', href: '#home', enabled: true, order: 1 },
        { id: 'nav-about', label: 'About', href: '#about', enabled: true, order: 2 },
        { id: 'nav-arsenal', label: 'Arsenal', href: '#arsenal', enabled: true, order: 3 },
        { id: 'nav-skills', label: 'Skills', href: '#skills', enabled: true, order: 4 },
        { id: 'nav-projects', label: 'Projects', href: '#software', enabled: true, order: 5 },
        { id: 'nav-experience', label: 'Experience', href: '#experience', enabled: true, order: 6 },
        { id: 'nav-education', label: 'Education', href: '#education', enabled: true, order: 7 },
        { id: 'nav-certs', label: 'Certifications', href: '#certifications', enabled: true, order: 8 },
        { id: 'nav-contact', label: 'Contact', href: '#contact', enabled: true, order: 9 },
      ],
      sections: [
        { id: 'home', label: 'Hero & Terminal', enabled: true, order: 1 },
        { id: 'about', label: 'About Me', enabled: true, order: 2 },
        { id: 'arsenal', label: 'Technical Arsenal', enabled: true, order: 3 },
        { id: 'skills', label: 'Skills & Core Stack', enabled: true, order: 4 },
        { id: 'projects', label: 'Projects', enabled: true, order: 5 },
        { id: 'experience', label: 'Experience & Activities', enabled: true, order: 6 },
        { id: 'education', label: 'Education', enabled: true, order: 7 },
        { id: 'certifications', label: 'Certifications & Courses', enabled: true, order: 8 },
        { id: 'achievements', label: 'Achievements & Recognition', enabled: true, order: 9 },
        { id: 'contact', label: 'Contact', enabled: true, order: 10 },
      ],
    },
    about: {
      eyebrow: '02 // ABOUT ME',
      heading: 'Engineering Profile',
      intro:
        'I am Mohammed Shajith (MR TECHNIQUES), a Bachelor of Engineering student specializing in Artificial Intelligence & Machine Learning and a full-stack software developer.',
      bio: 'My focus sits at the intersection of modern web engineering (Next.js, TypeScript, React) and applied computer vision / machine learning pipelines (Python, PyTorch, OpenCV). Every system is designed for clarity, responsiveness, and long-term maintainability.',
      highlights: ['Full-Stack Web Engineering', 'Applied AI & Computer Vision', 'Clean Modular Systems'],
    },
    radarAxes: skillsRaw.radarAxes,
    skillCategories: skillsRaw.categories,
    skills: skillsRaw.skills.map((s, idx) => ({
      ...s,
      id: `skill-${idx + 1}`,
      featured: idx < 6,
      published: true,
      order: idx + 1,
    })),
    projects: FALLBACK_PROJECTS.map((p, idx) => ({
      id: p.id,
      slug: p.slug,
      name: p.name,
      tagline: p.pitch,
      description: p.description,
      category: p.category,
      tags: p.tags,
      coverImage: p.screenshots[0] || '',
      gallery: p.screenshots,
      githubUrl: p.githubUrl,
      liveUrl: p.liveUrl,
      status: statusMap[p.status] || 'Completed',
      updatedYear: p.updatedYear,
      metrics: p.metrics,
      featured: idx < 2,
      published: true,
      includeInExpo: true,
      order: idx + 1,
    })),
    experience: [
      {
        id: 'exp-1',
        organization: 'Matrix Fusion 4.0',
        role: 'PR and Marketing Head',
        published: true,
        featured: true,
        order: 1,
      },
      {
        id: 'exp-2',
        organization: 'Yenartificia',
        role: 'Joint Secretary',
        published: true,
        featured: true,
        order: 2,
      },
      {
        id: 'exp-3',
        organization: 'IEEE Mangalore Subsection',
        role: 'Member',
        published: true,
        order: 3,
      },
      {
        id: 'exp-4',
        organization: 'JCI Vengara',
        role: 'Member',
        published: true,
        order: 4,
      },
    ],
    education: [
      {
        id: 'edu-1',
        degree: 'Bachelor of Engineering — Artificial Intelligence & Machine Learning',
        institution: 'Yenepoya Institute of Technology',
        university: 'Visvesvaraya Technological University (VTU)',
        description: 'Undergraduate engineering program in AI & ML.',
        published: true,
        order: 1,
      },
    ],
    certifications: [],
    achievements: [],
    contact: {
      eyebrow: '09 // CONTACT',
      heading: "Let's Build Something Solid",
      description:
        'Available for software engineering collaborations, full-stack web builds, and AI/ML prototypes.',
      email: process.env.NEXT_PUBLIC_CONTACT_EMAIL || 'shajithtt786@gmail.com',
      socialLinks: [
        {
          id: 'soc-github',
          platform: 'github',
          label: 'GitHub',
          url: process.env.NEXT_PUBLIC_GITHUB_URL || 'https://github.com/mrtechniques',
          enabled: true,
          order: 1,
        },
      ],
    },
  };
}

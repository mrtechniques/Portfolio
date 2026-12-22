import fs from 'fs';
import path from 'path';
import { SoftwareCmsDocument } from '@software/types/cms';
import { createSeedCms } from './seed';

const DATA_DIR = path.join(process.cwd(), 'data');
const CMS_FILE = path.join(DATA_DIR, 'cms.json');
const BACKUP_DIR = path.join(DATA_DIR, 'backups');

function ensureDirs() {
  if (!fs.existsSync(DATA_DIR)) fs.mkdirSync(DATA_DIR, { recursive: true });
  if (!fs.existsSync(BACKUP_DIR)) fs.mkdirSync(BACKUP_DIR, { recursive: true });
}

export function readCms(): SoftwareCmsDocument {
  ensureDirs();
  if (!fs.existsSync(CMS_FILE)) {
    const seed = createSeedCms();
    fs.writeFileSync(CMS_FILE, JSON.stringify(seed, null, 2), 'utf-8');
    return seed;
  }
  try {
    const raw = fs.readFileSync(CMS_FILE, 'utf-8');
    const parsed = JSON.parse(raw) as SoftwareCmsDocument;
    if (!parsed || !parsed.site || !Array.isArray(parsed.projects)) {
      throw new Error('Invalid CMS schema');
    }
    return parsed;
  } catch (err) {
    console.error('[cmsStore] Failed to read cms.json, falling back to seed:', err);
    return createSeedCms();
  }
}

export function writeCms(doc: SoftwareCmsDocument, backup = true): SoftwareCmsDocument {
  ensureDirs();
  if (backup && fs.existsSync(CMS_FILE)) {
    try {
      const stamp = new Date().toISOString().replace(/[:.]/g, '-');
      fs.copyFileSync(CMS_FILE, path.join(BACKUP_DIR, `cms-${stamp}.json`));
      const files = fs
        .readdirSync(BACKUP_DIR)
        .filter((f) => f.endsWith('.json'))
        .sort();
      if (files.length > 15) {
        files.slice(0, files.length - 15).forEach((old) => {
          fs.unlinkSync(path.join(BACKUP_DIR, old));
        });
      }
    } catch {
      // non-fatal
    }
  }

  const next: SoftwareCmsDocument = {
    ...doc,
    updatedAt: new Date().toISOString(),
  };

  const tmp = `${CMS_FILE}.tmp`;
  fs.writeFileSync(tmp, JSON.stringify(next, null, 2), 'utf-8');
  fs.renameSync(tmp, CMS_FILE);
  return next;
}

export function resetCmsToSeed(): SoftwareCmsDocument {
  return writeCms(createSeedCms(), true);
}

export function getPublicCms(): SoftwareCmsDocument {
  const doc = readCms();
  return {
    ...doc,
    skills: doc.skills.filter((s) => s.published).sort((a, b) => a.order - b.order),
    projects: doc.projects
      .filter((p) => p.published)
      .sort((a, b) => {
        if (doc.site.prioritizeFeaturedProjects && a.featured !== b.featured) {
          return a.featured ? -1 : 1;
        }
        return a.order - b.order;
      }),
    experience: doc.experience.filter((e) => e.published).sort((a, b) => a.order - b.order),
    education: doc.education.filter((e) => e.published).sort((a, b) => a.order - b.order),
    certifications: doc.certifications.filter((c) => c.published).sort((a, b) => a.order - b.order),
    achievements: doc.achievements.filter((a) => a.published).sort((a, b) => a.order - b.order),
    site: {
      ...doc.site,
      navigation: doc.site.navigation.filter((n) => n.enabled).sort((a, b) => a.order - b.order),
      sections: doc.site.sections.filter((s) => s.enabled).sort((a, b) => a.order - b.order),
    },
    contact: {
      ...doc.contact,
      socialLinks: doc.contact.socialLinks.filter((s) => s.enabled).sort((a, b) => a.order - b.order),
    },
  };
}

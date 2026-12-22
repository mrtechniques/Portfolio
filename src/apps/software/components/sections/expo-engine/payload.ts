import { CmsProject } from '@software/types/cms';
import { EXPO_PALETTES, RgbTuple } from './journey';

export type ExpoMarkShape = 'circle' | 'square' | 'ring' | 'image';

export interface ExpoGraphNode {
  id: string;
  role: 'section' | 'update' | 'concept';
  label: string;
  shape: ExpoMarkShape;
  sectionIndex: number;
  projectId?: string;
  thumbnailUrl?: string;
  accent: RgbTuple;
  nx: number; // normalized layout coordinate (-1..1)
  ny: number; // normalized layout coordinate (-1..1)
  radius: number;
}

export interface ExpoGraphEdge {
  source: string;
  target: string;
  type: 'contains' | 'related_to';
}

export interface ExpoGraphPayload {
  nodes: ExpoGraphNode[];
  edges: ExpoGraphEdge[];
}

/**
 * Clean-room equivalent of getExponentialGraphPayload-SVHUn78w.js,
 * transforming live CMS projects directly into sections, updates, concepts,
 * contains edges, and derived related_to pairs.
 */
export function buildExpoGraphPayload(projects: CmsProject[]): ExpoGraphPayload {
  const nodes: ExpoGraphNode[] = [];
  const edges: ExpoGraphEdge[] = [];

  const categories = Array.from(new Set(projects.map((p) => p.category)));
  const categoryIndex = new Map<string, number>();

  // 1. Category "section" square anchors
  categories.forEach((cat, i) => {
    categoryIndex.set(cat, i);
    const angle = (i / Math.max(1, categories.length)) * Math.PI * 2 - Math.PI / 2;
    const palette = EXPO_PALETTES[i % EXPO_PALETTES.length];
    nodes.push({
      id: `section:${cat}`,
      role: 'section',
      label: cat,
      shape: 'square',
      sectionIndex: i,
      accent: palette.accent,
      nx: Math.cos(angle) * 0.28,
      ny: Math.sin(angle) * 0.28,
      radius: 11,
    });
  });

  // 2. Project "update" nodes (image thumbnail when available, circle otherwise)
  const tagOwners = new Map<string, string[]>();
  projects.forEach((proj, idx) => {
    const angle = (idx / Math.max(1, projects.length)) * Math.PI * 2 - Math.PI / 2 + 0.35;
    const palette = EXPO_PALETTES[idx % EXPO_PALETTES.length];
    const hasThumb = Boolean(proj.coverImage);
    const nodeId = `update:${proj.id}`;

    nodes.push({
      id: nodeId,
      role: 'update',
      label: proj.name,
      shape: hasThumb ? 'image' : 'circle',
      sectionIndex: idx,
      projectId: proj.id,
      thumbnailUrl: proj.coverImage || undefined,
      accent: palette.accent,
      nx: Math.cos(angle) * 0.56,
      ny: Math.sin(angle) * 0.54,
      radius: proj.featured ? 24 : 18,
    });

    edges.push({
      source: `section:${proj.category}`,
      target: nodeId,
      type: 'contains',
    });

    proj.tags.slice(0, 4).forEach((tag) => {
      const list = tagOwners.get(tag) || [];
      list.push(nodeId);
      tagOwners.set(tag, list);
    });
  });

  // 3. Shared technology "concept" ring nodes
  const concepts = Array.from(tagOwners.entries()).slice(0, 12);
  concepts.forEach(([tag, owners], i) => {
    const angle = (i / Math.max(1, concepts.length)) * Math.PI * 2 - Math.PI / 2;
    const nodeId = `concept:${tag}`;
    nodes.push({
      id: nodeId,
      role: 'concept',
      label: tag,
      shape: 'ring',
      sectionIndex: -1,
      accent: [148, 163, 184],
      nx: Math.cos(angle) * 0.84,
      ny: Math.sin(angle) * 0.82,
      radius: 7,
    });
    owners.forEach((ownerId) => {
      edges.push({
        source: ownerId,
        target: nodeId,
        type: 'related_to',
      });
    });
  });

  // 4. Pairwise related_to links between projects sharing >= 2 tags
  for (let i = 0; i < projects.length; i++) {
    for (let j = i + 1; j < projects.length; j++) {
      const setA = new Set(projects[i].tags);
      let shared = 0;
      for (const t of projects[j].tags) {
        if (setA.has(t)) shared++;
      }
      if (shared >= 2) {
        edges.push({
          source: `update:${projects[i].id}`,
          target: `update:${projects[j].id}`,
          type: 'related_to',
        });
      }
    }
  }

  return { nodes, edges };
}

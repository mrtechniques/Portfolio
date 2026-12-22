import { EdgeStyle, GraphEdge, GraphNode } from '@home/types/graph';

export type EdgeKind = 'direct' | 'derived' | 'contextual';

export interface ComputedEdge {
  id: string;
  sourceIdx: number;
  targetIdx: number;
  sourceId: string;
  targetId: string;
  color: string;
  style: EdgeStyle;
  strength: number;
  kind: EdgeKind;
  curved: boolean;
  curveSign: number;
  curveAmount: number;
  baseWeight: number;
  reason?: string;
}

export interface SimNode {
  data: GraphNode;
  x: number;
  y: number;
  homeX: number;
  homeY: number;
  vx: number;
  vy: number;
  phase: number;
  freqX: number;
  freqY: number;
  orbitAmp: number;
  orbitSpeed: number;
  mass: number;
  labelHalfW: number;
  labelHeight: number;
}

export interface GalaxyStar {
  /** Normalized world coords in [-1, 1] scaled by viewport + pan parallax */
  nx: number;
  ny: number;
  depth: number; // 0.08 (far) .. 0.92 (near)
  size: number;
  baseAlpha: number;
  twinkleSpeed: number;
  twinklePhase: number;
  driftVx: number;
  driftVy: number;
  colorIdx: number;
  hero: boolean;
}

export interface NebulaCloud {
  nx: number; // -0.6..0.6
  ny: number;
  radius: number; // fraction of min(width, height)
  depth: number;
  driftAngle: number;
  driftSpeed: number;
  r: number;
  g: number;
  b: number;
  alpha: number;
}

export interface WorldBounds {
  minX: number;
  maxX: number;
  minY: number;
  maxY: number;
  softMargin: number;
}

export const STAR_PALETTE = [
  [255, 255, 255], // pure white
  [203, 226, 255], // crisp ice blue
  [125, 211, 252], // soft cyan
  [147, 197, 253], // sky blue
  [196, 181, 253], // soft violet
  [165, 180, 252], // periwinkle
] as const;

const NOISE_WORDS = new Set([
  'and', 'the', 'for', 'with', 'from', 'into', 'over', 'via', 'all', 'new',
  'web', 'app', 'dev', 'info', 'node', 'core', 'tool', 'tools', 'work',
  'editable', 'placeholder', 'profile', 'about', 'notes', 'general',
]);

function normalizeKey(a: string, b: string): string {
  return a < b ? `${a}|${b}` : `${b}|${a}`;
}

function hashSeed(str: string): number {
  let h = 2166136261;
  for (let i = 0; i < str.length; i++) {
    h ^= str.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return (h >>> 0) / 4294967295;
}

function tokenizeLabel(text: string): string[] {
  return text
    .toLowerCase()
    .replace(/[^a-z0-9+#.\s-]/g, ' ')
    .split(/\s+/)
    .filter((t) => t.length >= 3 && !NOISE_WORDS.has(t));
}

function pickCrossColor(a: GraphNode, b: GraphNode, kind: EdgeKind): string {
  if (kind === 'derived') {
    if (a.type === 'project' || b.type === 'project') return '#67e8f9';
    if (a.color && b.color && a.color === b.color) return a.color;
    return '#818cf8';
  }
  return '#60a5fa';
}

/**
 * Builds the unified edge list combining:
 * - A. Direct edges from `data/network.json` (highest weight & priority)
 * - B. Derived cross-connections from real metadata (shared technologies, tags, organizations)
 * - C. Weak contextual connections (matching meaningful labels/tokens across distinct categories)
 *
 * Enforces no self-loops, no duplicates, and per-node degree caps to keep the constellation clean.
 */
export function buildNetworkEdges(
  nodes: GraphNode[],
  rawEdges: GraphEdge[],
  maxDerivedPerNode = 4,
  maxContextualPerNode = 2
): ComputedEdge[] {
  const idxMap = new Map<string, number>();
  nodes.forEach((n, i) => idxMap.set(n.id, i));

  const seen = new Set<string>();
  const edges: ComputedEdge[] = [];

  // A. Direct edges — preserved 100%
  for (let i = 0; i < rawEdges.length; i++) {
    const e = rawEdges[i];
    if (e.source === e.target) continue;
    const sIdx = idxMap.get(e.source);
    const tIdx = idxMap.get(e.target);
    if (sIdx === undefined || tIdx === undefined) continue;

    const key = normalizeKey(e.source, e.target);
    if (seen.has(key)) continue;
    seen.add(key);

    const a = nodes[sIdx];
    const b = nodes[tIdx];
    const isPrimary = a.type === 'identity' || b.type === 'identity' || a.type === 'destination' || b.type === 'destination';
    const seed = hashSeed(key);

    edges.push({
      id: e.id,
      sourceIdx: sIdx,
      targetIdx: tIdx,
      sourceId: e.source,
      targetId: e.target,
      color: e.color || a.color || '#38bdf8',
      style: e.style || 'solid',
      strength: e.strength ?? (isPrimary ? 1.3 : 0.9),
      kind: 'direct',
      curved: !isPrimary && seed > 0.62,
      curveSign: seed > 0.5 ? 1 : -1,
      curveAmount: 14 + seed * 18,
      baseWeight: isPrimary ? 1.5 : 1.05,
    });
  }

  // Build lookup index of lowercased node labels for metadata -> node matching
  const labelToNodeIdxs = new Map<string, number[]>();
  const tokenToNodeIdxs = new Map<string, number[]>();
  nodes.forEach((n, i) => {
    if (n.type === 'identity' || n.type === 'destination') return;
    const normLabel = n.label.trim().toLowerCase();
    if (normLabel.length >= 2) {
      const list = labelToNodeIdxs.get(normLabel) || [];
      list.push(i);
      labelToNodeIdxs.set(normLabel, list);
    }
    const tokens = tokenizeLabel(n.label);
    tokens.forEach((tok) => {
      const list = tokenToNodeIdxs.get(tok) || [];
      list.push(i);
      tokenToNodeIdxs.set(tok, list);
    });
  });

  interface Candidate {
    sIdx: number;
    tIdx: number;
    score: number;
    kind: 'derived' | 'contextual';
    reason: string;
  }

  const candidateMap = new Map<string, Candidate>();
  const addCandidate = (sIdx: number, tIdx: number, score: number, kind: 'derived' | 'contextual', reason: string) => {
    if (sIdx === tIdx) return;
    const a = nodes[sIdx];
    const b = nodes[tIdx];
    const key = normalizeKey(a.id, b.id);
    if (seen.has(key)) return;
    const existing = candidateMap.get(key);
    if (existing) {
      existing.score += score;
      if (kind === 'derived') existing.kind = 'derived';
      return;
    }
    candidateMap.set(key, { sIdx, tIdx, score, kind, reason });
  };

  // B1. Project/node `metadata.technologies` -> matching nodes AND shared-tech project pairs
  const techOwnerMap = new Map<string, number[]>();
  nodes.forEach((n, i) => {
    const techs = n.metadata?.technologies;
    if (!techs || techs.length === 0) return;
    techs.forEach((rawTech) => {
      const tech = rawTech.trim().toLowerCase();
      if (!tech) return;
      const owners = techOwnerMap.get(tech) || [];
      owners.push(i);
      techOwnerMap.set(tech, owners);

      const matches = labelToNodeIdxs.get(tech);
      if (matches) {
        matches.forEach((mIdx) => {
          if (mIdx !== i) {
            addCandidate(i, mIdx, 3.2, 'derived', `uses:${rawTech}`);
          }
        });
      }
    });
  });

  techOwnerMap.forEach((owners, tech) => {
    if (owners.length < 2 || owners.length > 8) return;
    for (let i = 0; i < owners.length; i++) {
      for (let j = i + 1; j < owners.length; j++) {
        addCandidate(owners[i], owners[j], 2.1, 'derived', `shared-tech:${tech}`);
      }
    }
  });

  // B2. Shared `tags`
  const tagMap = new Map<string, number[]>();
  nodes.forEach((n, i) => {
    if (!n.tags || n.tags.length === 0) return;
    n.tags.forEach((rawTag) => {
      const tag = rawTag.trim().toLowerCase();
      if (!tag) return;
      const list = tagMap.get(tag) || [];
      list.push(i);
      tagMap.set(tag, list);
    });
  });
  tagMap.forEach((owners, tag) => {
    if (owners.length < 2 || owners.length > 8) return;
    for (let i = 0; i < owners.length; i++) {
      for (let j = i + 1; j < owners.length; j++) {
        addCandidate(owners[i], owners[j], 2.0, 'derived', `tag:${tag}`);
      }
    }
  });

  // B3. Shared `metadata.organization`
  const orgMap = new Map<string, number[]>();
  nodes.forEach((n, i) => {
    const org = n.metadata?.organization?.trim().toLowerCase();
    if (!org || org.length < 3) return;
    const list = orgMap.get(org) || [];
    list.push(i);
    orgMap.set(org, list);
  });
  orgMap.forEach((owners, org) => {
    if (owners.length < 2 || owners.length > 6) return;
    for (let i = 0; i < owners.length; i++) {
      for (let j = i + 1; j < owners.length; j++) {
        addCandidate(owners[i], owners[j], 2.4, 'derived', `org:${org}`);
      }
    }
  });

  // B4. Exact duplicate label across different categories (e.g., Python in Languages & Programming)
  labelToNodeIdxs.forEach((idxs, label) => {
    if (idxs.length < 2 || idxs.length > 5) return;
    for (let i = 0; i < idxs.length; i++) {
      for (let j = i + 1; j < idxs.length; j++) {
        const a = nodes[idxs[i]];
        const b = nodes[idxs[j]];
        if (a.categoryId !== b.categoryId) {
          addCandidate(idxs[i], idxs[j], 2.8, 'derived', `same-concept:${label}`);
        }
      }
    }
  });

  // C. Weak contextual bridges — distinct categories sharing a rare specific token
  tokenToNodeIdxs.forEach((idxs, tok) => {
    if (tok.length < 5 || idxs.length < 2 || idxs.length > 4) return;
    for (let i = 0; i < idxs.length; i++) {
      for (let j = i + 1; j < idxs.length; j++) {
        const a = nodes[idxs[i]];
        const b = nodes[idxs[j]];
        if (a.categoryId && b.categoryId && a.categoryId !== b.categoryId) {
          addCandidate(idxs[i], idxs[j], 0.9, 'contextual', `token:${tok}`);
        }
      }
    }
  });

  // Rank candidates & enforce degree caps
  const sorted = Array.from(candidateMap.values()).sort((a, b) => b.score - a.score);
  const derivedDegree = new Int16Array(nodes.length);
  const contextualDegree = new Int16Array(nodes.length);

  for (let i = 0; i < sorted.length; i++) {
    const c = sorted[i];
    if (c.kind === 'derived') {
      if (derivedDegree[c.sIdx] >= maxDerivedPerNode || derivedDegree[c.tIdx] >= maxDerivedPerNode) {
        continue;
      }
      derivedDegree[c.sIdx]++;
      derivedDegree[c.tIdx]++;
    } else {
      if (contextualDegree[c.sIdx] >= maxContextualPerNode || contextualDegree[c.tIdx] >= maxContextualPerNode) {
        continue;
      }
      contextualDegree[c.sIdx]++;
      contextualDegree[c.tIdx]++;
    }

    const a = nodes[c.sIdx];
    const b = nodes[c.tIdx];
    const key = normalizeKey(a.id, b.id);
    if (seen.has(key)) continue;
    seen.add(key);

    const seed = hashSeed(key + c.reason);
    edges.push({
      id: `auto-${c.kind}-${c.sIdx}-${c.tIdx}`,
      sourceIdx: c.sIdx,
      targetIdx: c.tIdx,
      sourceId: a.id,
      targetId: b.id,
      color: pickCrossColor(a, b, c.kind),
      style: c.kind === 'derived' ? 'dashed' : 'dotted',
      strength: c.kind === 'derived' ? 0.45 : 0.18,
      kind: c.kind,
      curved: true,
      curveSign: seed > 0.5 ? 1 : -1,
      curveAmount: c.kind === 'derived' ? 28 + seed * 32 : 40 + seed * 36,
      baseWeight: c.kind === 'derived' ? 0.9 : 0.65,
      reason: c.reason,
    });
  }

  return edges;
}

/**
 * Initializes simulation nodes from persisted GraphNode coordinates with unique organic motion params.
 */
export function createSimNodes(nodes: GraphNode[]): SimNode[] {
  return nodes.map((n, i) => {
    const h1 = hashSeed(`${n.id}:a:${i}`);
    const h2 = hashSeed(`${n.id}:b:${i}`);
    const h3 = hashSeed(`${n.id}:c:${i}`);
    const isCore = n.type === 'identity';
    const isDest = n.type === 'destination';
    const isCat = n.type === 'category';
    const estCharW = isCore ? 8.2 : isDest ? 7.6 : isCat ? 6.4 : 5.4;
    const labelHalfW = Math.min(92, Math.max(20, (n.label.length * estCharW) * 0.5 + 8));

    return {
      data: n,
      x: n.x,
      y: n.y,
      homeX: n.x,
      homeY: n.y,
      vx: (h1 - 0.5) * (isCore ? 0 : 12),
      vy: (h2 - 0.5) * (isCore ? 0 : 12),
      phase: h1 * Math.PI * 2,
      freqX: 0.24 + h2 * 0.34,
      freqY: 0.21 + h3 * 0.31,
      orbitAmp: isCore ? 0 : isDest ? 10 : isCat ? 16 : 22 + h3 * 16,
      orbitSpeed: 0.22 + h1 * 0.35,
      mass: isCore ? 12 : isDest ? 5.5 : isCat ? 2.6 : n.type === 'project' ? 2.1 : 1.0,
      labelHalfW,
      labelHeight: isDest ? 32 : 20,
    };
  });
}

/**
 * Computes world bounds from the node distribution with padding for radii, labels, and breathing room.
 */
export function computeWorldBounds(nodes: SimNode[], viewportAspect = 1.6): WorldBounds {
  let minX = -680;
  let maxX = 680;
  let minY = -560;
  let maxY = 500;

  for (let i = 0; i < nodes.length; i++) {
    const n = nodes[i];
    if (n.homeX < minX) minX = n.homeX;
    if (n.homeX > maxX) maxX = n.homeX;
    if (n.homeY < minY) minY = n.homeY;
    if (n.homeY > maxY) maxY = n.homeY;
  }

  const padX = viewportAspect < 0.85 ? 95 : 135;
  const padY = viewportAspect < 0.85 ? 115 : 110;
  return {
    minX: minX - padX,
    maxX: maxX + padX,
    minY: minY - padY,
    maxY: maxY + padY,
    softMargin: 120,
  };
}

/**
 * Creates adaptive multi-depth galaxy stars and subtle nebula clouds.
 */
export function createGalaxyState(isMobile: boolean, particleDensitySetting = 90) {
  const scale = Math.max(0.45, Math.min(1.5, particleDensitySetting / 90));
  const hw = typeof navigator !== 'undefined' ? navigator.hardwareConcurrency || 4 : 4;
  const lowEnd = hw <= 2 || isMobile;
  const baseCount = lowEnd ? 560 : 1450;
  const starCount = Math.round(baseCount * scale);

  const stars: GalaxyStar[] = new Array(starCount);
  for (let i = 0; i < starCount; i++) {
    const r = Math.random();
    // 4 depth tiers: distant dust, mid field, closer stars, rare bright stars
    let depth: number;
    let size: number;
    let baseAlpha: number;
    let hero = false;

    if (r < 0.56) {
      depth = 0.08 + Math.random() * 0.16;
      size = 0.35 + Math.random() * 0.7;
      baseAlpha = 0.16 + Math.random() * 0.28;
    } else if (r < 0.84) {
      depth = 0.24 + Math.random() * 0.24;
      size = 0.65 + Math.random() * 0.95;
      baseAlpha = 0.28 + Math.random() * 0.38;
    } else if (r < 0.975) {
      depth = 0.48 + Math.random() * 0.28;
      size = 1.0 + Math.random() * 1.15;
      baseAlpha = 0.42 + Math.random() * 0.36;
    } else {
      depth = 0.72 + Math.random() * 0.22;
      size = 1.45 + Math.random() * 1.25;
      baseAlpha = 0.68 + Math.random() * 0.3;
      hero = true;
    }

    // Subtle galactic band clustering (gentle diagonal concentration)
    const band = Math.random() < 0.48;
    const u = Math.random() * 2 - 1;
    const v = band ? u * 0.32 + (Math.random() - 0.5) * 0.95 : Math.random() * 2 - 1;

    const colorPick = Math.random();
    const colorIdx =
      colorPick < 0.44 ? 0 : colorPick < 0.64 ? 1 : colorPick < 0.78 ? 2 : colorPick < 0.88 ? 3 : colorPick < 0.95 ? 4 : 5;

    stars[i] = {
      nx: u * 1.25,
      ny: v * 1.25,
      depth,
      size,
      baseAlpha,
      twinkleSpeed: 0.7 + Math.random() * 2.2,
      twinklePhase: Math.random() * Math.PI * 2,
      driftVx: (Math.random() - 0.5) * 0.008 * (0.4 + depth),
      driftVy: (Math.random() - 0.5) * 0.006 * (0.4 + depth),
      colorIdx,
      hero,
    };
  }

  const nebulas: NebulaCloud[] = [
    { nx: -0.32, ny: -0.18, radius: 0.58, depth: 0.08, driftAngle: 0.2, driftSpeed: 0.04, r: 29, g: 78, b: 216, alpha: 0.13 },
    { nx: 0.28, ny: 0.14, radius: 0.54, depth: 0.1, driftAngle: 2.1, driftSpeed: 0.035, r: 14, g: 116, b: 144, alpha: 0.11 },
    { nx: 0.06, ny: -0.3, radius: 0.48, depth: 0.07, driftAngle: 4.1, driftSpeed: 0.03, r: 109, g: 40, b: 217, alpha: 0.09 },
    { nx: -0.14, ny: 0.34, radius: 0.44, depth: 0.12, driftAngle: 5.2, driftSpeed: 0.045, r: 30, g: 64, b: 175, alpha: 0.1 },
    { nx: 0.42, ny: -0.26, radius: 0.36, depth: 0.14, driftAngle: 1.4, driftSpeed: 0.05, r: 56, g: 189, b: 248, alpha: 0.07 },
  ];

  return { stars, nebulas };
}

/**
 * Reusable spatial hash grid for O(N) neighbor queries without per-frame allocations.
 */
export class SpatialHash {
  private cellSize: number;
  private buckets = new Map<number, number[]>();
  private pool: number[][] = [];
  private used = 0;

  constructor(cellSize = 110) {
    this.cellSize = cellSize;
  }

  clear(): void {
    this.buckets.clear();
    this.used = 0;
  }

  private allocBucket(): number[] {
    let arr = this.pool[this.used];
    if (!arr) {
      arr = [];
      this.pool[this.used] = arr;
    } else {
      arr.length = 0;
    }
    this.used++;
    return arr;
  }

  private hash(cx: number, cy: number): number {
    // 16-bit packed signed coords (safe for world coords in [-32768..32767] cells)
    return ((cx + 32768) << 16) ^ (cy + 32768);
  }

  insert(index: number, x: number, y: number): void {
    const cx = Math.floor(x / this.cellSize);
    const cy = Math.floor(y / this.cellSize);
    const key = this.hash(cx, cy);
    let bucket = this.buckets.get(key);
    if (!bucket) {
      bucket = this.allocBucket();
      this.buckets.set(key, bucket);
    }
    bucket.push(index);
  }

  forEachNeighbor(x: number, y: number, cb: (idx: number) => void): void {
    const cx = Math.floor(x / this.cellSize);
    const cy = Math.floor(y / this.cellSize);
    for (let dy = -1; dy <= 1; dy++) {
      for (let dx = -1; dx <= 1; dx++) {
        const bucket = this.buckets.get(this.hash(cx + dx, cy + dy));
        if (!bucket) continue;
        for (let i = 0; i < bucket.length; i++) {
          cb(bucket[i]);
        }
      }
    }
  }
}

export interface PhysicsContext {
  dt: number;
  time: number;
  bounds: WorldBounds;
  pointerWorldX: number;
  pointerWorldY: number;
  pointerVelX: number;
  pointerVelY: number;
  pointerActive: boolean;
  isMobile: boolean;
  speed: number;
  selectedId: string | null;
  spatialHash: SpatialHash;
}

/**
 * Steps organic node physics with:
 * - Independent floating / drifting / subtle orbital motion
 * - Gentle home-anchor tether so the constellation remains readable
 * - Spatial-hash node-node repulsion (prevents overlap)
 * - Direct & derived edge spring attraction
 * - Mouse proximity reaction + directional momentum impulse
 * - Soft boundary inward force + damping/reflection + hard final position clamp
 */
export function stepNodePhysics(
  nodes: SimNode[],
  edges: ComputedEdge[],
  ctx: PhysicsContext
): void {
  const { dt, time, bounds, pointerWorldX, pointerWorldY, pointerVelX, pointerVelY, pointerActive, isMobile, speed, selectedId, spatialHash } = ctx;
  const n = nodes.length;
  if (n === 0 || speed <= 0) return;

  const clampedDt = Math.min(0.035, Math.max(0.004, dt));
  const simSpeed = clampedDt * 60 * speed;
  const damping = Math.pow(0.925, simSpeed);
  const pointerRadius = isMobile ? 95 : 155;
  const pointerRadiusSq = pointerRadius * pointerRadius;
  const pointerSpeed = Math.hypot(pointerVelX, pointerVelY);

  // 1. Rebuild spatial hash
  spatialHash.clear();
  for (let i = 0; i < n; i++) {
    spatialHash.insert(i, nodes[i].x, nodes[i].y);
  }

  // 2. Per-node organic drift, home tether, repulsion, pointer momentum
  for (let i = 0; i < n; i++) {
    const node = nodes[i];
    const isCore = node.data.type === 'identity';
    const isPinnedSelected = node.data.id === selectedId;

    let ax = 0;
    let ay = 0;

    if (isCore) {
      // Gentle living breathing around origin
      const tx = node.homeX + Math.sin(time * 0.42) * 3.5;
      const ty = node.homeY + Math.cos(time * 0.35) * 3.5;
      ax += (tx - node.x) * 0.08;
      ay += (ty - node.y) * 0.08;
    } else if (!isPinnedSelected) {
      // Independent organic floating + subtle orbital target around home position
      const orbitX = Math.cos(time * node.orbitSpeed + node.phase) * node.orbitAmp;
      const orbitY = Math.sin(time * node.orbitSpeed * 0.87 + node.phase * 1.3) * node.orbitAmp * 0.78;
      const driftX = Math.sin(time * node.freqX + node.phase * 2.1) * 9;
      const driftY = Math.cos(time * node.freqY + node.phase * 1.7) * 9;

      const targetX = node.homeX + orbitX + driftX;
      const targetY = node.homeY + orbitY + driftY;

      const tether = node.data.type === 'destination' ? 0.028 : node.data.type === 'category' ? 0.016 : 0.011;
      ax += (targetX - node.x) * tether;
      ay += (targetY - node.y) * tether;
    } else {
      // Selected node gently stabilizes while still feeling alive
      ax += -node.vx * 0.14;
      ay += -node.vy * 0.14;
    }

    // Spatial-hash gentle repulsion to avoid overlap
    if (!isCore) {
      spatialHash.forEachNeighbor(node.x, node.y, (j) => {
        if (j === i) return;
        const other = nodes[j];
        const dx = node.x - other.x;
        const dy = node.y - other.y;
        const distSq = dx * dx + dy * dy;
        const minDist = node.data.size + other.data.size + (isMobile ? 22 : 30);
        if (distSq > 0.01 && distSq < minDist * minDist) {
          const dist = Math.sqrt(distSq);
          const push = ((minDist - dist) / minDist) * (0.16 / node.mass);
          ax += (dx / dist) * push;
          ay += (dy / dist) * push;
        }
      });
    }

    // Mouse proximity force + directional momentum wake
    if (pointerActive && !isCore && !isPinnedSelected) {
      const dx = node.x - pointerWorldX;
      const dy = node.y - pointerWorldY;
      const distSq = dx * dx + dy * dy;
      if (distSq > 1 && distSq < pointerRadiusSq) {
        const dist = Math.sqrt(distSq);
        const falloff = 1 - dist / pointerRadius;
        const strength = falloff * falloff;

        // Soft radial repulsion right around cursor, subtle orbital attraction at outer edge
        const radial = dist < pointerRadius * 0.42 ? 0.42 : -0.07;
        ax += (dx / dist) * radial * strength / Math.sqrt(node.mass);
        ay += (dy / dist) * radial * strength / Math.sqrt(node.mass);

        // Directional mouse momentum transfer
        if (pointerSpeed > 0.5) {
          const wake = Math.min(1.4, pointerSpeed * 0.018) * strength / Math.sqrt(node.mass);
          ax += pointerVelX * wake * 0.035;
          ay += pointerVelY * wake * 0.035;
        }
      }
    }

    node.vx = (node.vx + ax * simSpeed) * damping;
    node.vy = (node.vy + ay * simSpeed) * damping;

    // Velocity safety clamp
    const vSq = node.vx * node.vx + node.vy * node.vy;
    const maxV = 6.5;
    if (vSq > maxV * maxV) {
      const inv = maxV / Math.sqrt(vSq);
      node.vx *= inv;
      node.vy *= inv;
    }
  }

  // 3. Subtle spring attraction along direct & derived relationships
  const edgeLimit = isMobile ? Math.min(edges.length, 180) : edges.length;
  for (let i = 0; i < edgeLimit; i++) {
    const e = edges[i];
    if (e.kind === 'contextual') continue;
    const a = nodes[e.sourceIdx];
    const b = nodes[e.targetIdx];
    const dx = b.x - a.x;
    const dy = b.y - a.y;
    const dist = Math.hypot(dx, dy);
    if (dist < 1) continue;

    const restDist = e.kind === 'direct' ? 120 : 210;
    const k = e.kind === 'direct' ? 0.00055 * simSpeed : 0.00018 * simSpeed;
    const force = (dist - restDist) * k;
    const fx = (dx / dist) * force;
    const fy = (dy / dist) * force;

    if (a.data.type !== 'identity') {
      a.vx += fx / a.mass;
      a.vy += fy / a.mass;
    }
    if (b.data.type !== 'identity') {
      b.vx -= fx / b.mass;
      b.vy -= fy / b.mass;
    }
  }

  // 4. Integrate positions & enforce strict simulation-level boundaries
  const soft = bounds.softMargin;
  for (let i = 0; i < n; i++) {
    const node = nodes[i];
    node.x += node.vx * simSpeed;
    node.y += node.vy * simSpeed;

    // Per-node inner bounds accounting for node radius + label dimensions
    const padX = node.data.size + node.labelHalfW;
    const padTop = node.data.size + 14;
    const padBottom = node.data.size + node.labelHeight + 14;

    const minX = bounds.minX + padX;
    const maxX = bounds.maxX - padX;
    const minY = bounds.minY + padTop;
    const maxY = bounds.maxY - padBottom;

    // Soft inward boundary force so nodes curve away before touching edges
    if (node.x < minX + soft) {
      const t = Math.max(0, (minX + soft - node.x) / soft);
      node.vx += t * t * 0.42 * simSpeed;
    } else if (node.x > maxX - soft) {
      const t = Math.max(0, (node.x - (maxX - soft)) / soft);
      node.vx -= t * t * 0.42 * simSpeed;
    }
    if (node.y < minY + soft) {
      const t = Math.max(0, (minY + soft - node.y) / soft);
      node.vy += t * t * 0.42 * simSpeed;
    } else if (node.y > maxY - soft) {
      const t = Math.max(0, (node.y - (maxY - soft)) / soft);
      node.vy -= t * t * 0.42 * simSpeed;
    }

    // Reflection + damping + final hard clamp safety constraint
    if (node.x < minX) {
      node.x = minX;
      if (node.vx < 0) node.vx = -node.vx * 0.45;
    } else if (node.x > maxX) {
      node.x = maxX;
      if (node.vx > 0) node.vx = -node.vx * 0.45;
    }
    if (node.y < minY) {
      node.y = minY;
      if (node.vy < 0) node.vy = -node.vy * 0.45;
    } else if (node.y > maxY) {
      node.y = maxY;
      if (node.vy > 0) node.vy = -node.vy * 0.45;
    }
  }
}

/**
 * Computes quadratic Bezier control point for curved edges.
 */
export function getEdgeControlPoint(
  ax: number,
  ay: number,
  bx: number,
  by: number,
  curveSign: number,
  curveAmount: number
): { cx: number; cy: number } {
  const dx = bx - ax;
  const dy = by - ay;
  const len = Math.hypot(dx, dy) || 1;
  const nx = -dy / len;
  const ny = dx / len;
  // Scale curvature gently with distance so very short edges stay neat
  const amount = Math.min(curveAmount, len * 0.22) * curveSign;
  return {
    cx: (ax + bx) * 0.5 + nx * amount,
    cy: (ay + by) * 0.5 + ny * amount,
  };
}

/**
 * Clamps camera target position so the graph is never lost outside the usable viewport.
 */
export function clampCameraTarget(
  targetX: number,
  targetY: number,
  targetZoom: number,
  bounds: WorldBounds,
  width: number,
  height: number
): { x: number; y: number } {
  const halfViewW = width / (2 * Math.max(0.2, targetZoom));
  const halfViewH = height / (2 * Math.max(0.2, targetZoom));
  const marginX = Math.max(220, halfViewW * 0.55);
  const marginY = Math.max(180, halfViewH * 0.55);

  const minCamX = bounds.minX + Math.min(0, marginX - halfViewW) * 0.5;
  const maxCamX = bounds.maxX - Math.min(0, marginX - halfViewW) * 0.5;
  const minCamY = bounds.minY + Math.min(0, marginY - halfViewH) * 0.5;
  const maxCamY = bounds.maxY - Math.min(0, marginY - halfViewH) * 0.5;

  // Keep camera target well inside the world envelope
  const limitX = Math.max(240, (bounds.maxX - bounds.minX) * 0.48);
  const limitY = Math.max(200, (bounds.maxY - bounds.minY) * 0.48);

  return {
    x: Math.max(-limitX, Math.min(limitX, Math.max(minCamX - 240, Math.min(maxCamX + 240, targetX)))),
    y: Math.max(-limitY, Math.min(limitY, Math.max(minCamY - 200, Math.min(maxCamY + 200, targetY)))),
  };
}

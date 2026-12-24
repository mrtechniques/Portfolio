import fs from 'fs';
import path from 'path';
import { GraphDocument } from '@home/types/graph';
import { createSeedGraph } from './seedData';

const IS_SERVERLESS = Boolean(process.env.VERCEL);
const DATA_DIR = path.join(process.cwd(), 'data');
const GRAPH_FILE = path.join(DATA_DIR, 'network.json');
const RUNTIME_DIR = IS_SERVERLESS ? '/tmp/mr-home' : DATA_DIR;
const RUNTIME_GRAPH_FILE = path.join(RUNTIME_DIR, 'network.json');
const BACKUP_DIR = path.join(RUNTIME_DIR, 'backups');

function ensureDirs() {
  if (!fs.existsSync(RUNTIME_DIR)) {
    fs.mkdirSync(RUNTIME_DIR, { recursive: true });
  }
  if (!fs.existsSync(BACKUP_DIR)) {
    fs.mkdirSync(BACKUP_DIR, { recursive: true });
  }
}

/**
 * Modular file-backed persistence layer.
 * Uses bundled `data/network.json` on read-only serverless hosts (Vercel),
 * writing runtime edits to `/tmp/mr-home`. Swap with Postgres/Prisma for persistent prod writes.
 */
export function readGraph(): GraphDocument {
  const sourceFile = fs.existsSync(RUNTIME_GRAPH_FILE) ? RUNTIME_GRAPH_FILE : GRAPH_FILE;
  if (!fs.existsSync(sourceFile)) {
    return createSeedGraph();
  }

  try {
    const raw = fs.readFileSync(sourceFile, 'utf-8');
    const parsed = JSON.parse(raw) as GraphDocument;
    if (!parsed || !Array.isArray(parsed.nodes) || !Array.isArray(parsed.edges)) {
      throw new Error('Malformed graph JSON');
    }
    return parsed;
  } catch (error) {
    console.error('[graphStore] Failed to read network.json, returning seed:', error);
    return createSeedGraph();
  }
}

export function writeGraph(doc: GraphDocument, createBackup = true): GraphDocument {
  ensureDirs();

  if (createBackup && fs.existsSync(RUNTIME_GRAPH_FILE)) {
    try {
      const stamp = new Date().toISOString().replace(/[:.]/g, '-');
      fs.copyFileSync(RUNTIME_GRAPH_FILE, path.join(BACKUP_DIR, `network-${stamp}.json`));
      // Keep last 15 backups
      const backups = fs
        .readdirSync(BACKUP_DIR)
        .filter((f) => f.endsWith('.json'))
        .sort();
      if (backups.length > 15) {
        backups.slice(0, backups.length - 15).forEach((old) => {
          fs.unlinkSync(path.join(BACKUP_DIR, old));
        });
      }
    } catch {
      // non-fatal backup error
    }
  }

  const nextDoc: GraphDocument = {
    ...doc,
    updatedAt: new Date().toISOString(),
  };

  // Atomic write via temp file rename
  const tempPath = `${RUNTIME_GRAPH_FILE}.tmp`;
  fs.writeFileSync(tempPath, JSON.stringify(nextDoc, null, 2), 'utf-8');
  fs.renameSync(tempPath, RUNTIME_GRAPH_FILE);
  return nextDoc;
}

export function resetGraphToSeed(): GraphDocument {
  const seed = createSeedGraph();
  return writeGraph(seed, true);
}

export function getPublicGraph(): GraphDocument {
  const doc = readGraph();
  const visibleNodes = doc.nodes.filter((n) => n.published);
  const visibleIds = new Set(visibleNodes.map((n) => n.id));
  const visibleEdges = doc.edges.filter(
    (e) => visibleIds.has(e.source) && visibleIds.has(e.target)
  );
  return {
    ...doc,
    nodes: visibleNodes,
    edges: visibleEdges,
  };
}

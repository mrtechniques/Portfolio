import fs from 'fs';
import path from 'path';
import { GraphDocument } from '@home/types/graph';
import { createSeedGraph } from './seedData';

const DATA_DIR = path.join(process.cwd(), 'data');
const GRAPH_FILE = path.join(DATA_DIR, 'network.json');
const BACKUP_DIR = path.join(DATA_DIR, 'backups');

function ensureDirs() {
  if (!fs.existsSync(DATA_DIR)) {
    fs.mkdirSync(DATA_DIR, { recursive: true });
  }
  if (!fs.existsSync(BACKUP_DIR)) {
    fs.mkdirSync(BACKUP_DIR, { recursive: true });
  }
}

/**
 * Modular file-backed persistence layer.
 * Can later be swapped with PostgreSQL/Prisma without changing UI or API contracts.
 */
export function readGraph(): GraphDocument {
  ensureDirs();
  if (!fs.existsSync(GRAPH_FILE)) {
    const seed = createSeedGraph();
    fs.writeFileSync(GRAPH_FILE, JSON.stringify(seed, null, 2), 'utf-8');
    return seed;
  }

  try {
    const raw = fs.readFileSync(GRAPH_FILE, 'utf-8');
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

  if (createBackup && fs.existsSync(GRAPH_FILE)) {
    try {
      const stamp = new Date().toISOString().replace(/[:.]/g, '-');
      fs.copyFileSync(GRAPH_FILE, path.join(BACKUP_DIR, `network-${stamp}.json`));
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
  const tempPath = `${GRAPH_FILE}.tmp`;
  fs.writeFileSync(tempPath, JSON.stringify(nextDoc, null, 2), 'utf-8');
  fs.renameSync(tempPath, GRAPH_FILE);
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

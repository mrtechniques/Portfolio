'use client';

import React, { useMemo, useState } from 'react';
import { CmsProject } from '@software/types/cms';

interface ExpoGraphViewProps {
  projects: CmsProject[];
  onJumpToProject: (projectId: string) => void;
}

interface GNode {
  id: string;
  type: 'section' | 'project' | 'tech';
  label: string;
  color: string;
  x: number;
  y: number;
  r: number;
  projectId?: string;
}

interface GEdge {
  source: string;
  target: string;
  color: string;
}

export default function ExpoGraphView({ projects, onJumpToProject }: ExpoGraphViewProps) {
  const [hoveredId, setHoveredId] = useState<string | null>(null);

  const { nodes, edges } = useMemo(() => {
    const outNodes: GNode[] = [];
    const outEdges: GEdge[] = [];
    const cx = 500;
    const cy = 320;

    // 1. Category / Section ring (inspired by graph-data.html "section" nodes)
    const categories = Array.from(new Set(projects.map((p) => p.category)));
    const catCoords = new Map<string, { x: number; y: number }>();

    categories.forEach((cat, i) => {
      const angle = (i / Math.max(1, categories.length)) * Math.PI * 2 - Math.PI / 2;
      const x = cx + Math.cos(angle) * 115;
      const y = cy + Math.sin(angle) * 95;
      catCoords.set(cat, { x, y });
      outNodes.push({
        id: `section:${cat}`,
        type: 'section',
        label: cat,
        color: '#38bdf8',
        x,
        y,
        r: 9,
      });
    });

    // 2. Project nodes ring ("update" nodes connected to their section)
    const techMap = new Map<string, string[]>();
    projects.forEach((proj, i) => {
      const angle = (i / Math.max(1, projects.length)) * Math.PI * 2 - Math.PI / 2 + 0.22;
      const x = cx + Math.cos(angle) * 215;
      const y = cy + Math.sin(angle) * 175;
      outNodes.push({
        id: `project:${proj.id}`,
        type: 'project',
        label: proj.name,
        color: proj.featured ? '#22d3ee' : '#60a5fa',
        x,
        y,
        r: proj.featured ? 11 : 8.5,
        projectId: proj.id,
      });
      outEdges.push({
        source: `section:${proj.category}`,
        target: `project:${proj.id}`,
        color: '#38bdf8',
      });

      proj.tags.slice(0, 4).forEach((tag) => {
        const list = techMap.get(tag) || [];
        list.push(proj.id);
        techMap.set(tag, list);
      });
    });

    // 3. Outer shared tech/outcome nodes (like graph-data.html "theme" / "outcome" nodes)
    const techEntries = Array.from(techMap.entries()).slice(0, 14);
    techEntries.forEach(([tag, projIds], i) => {
      const angle = (i / Math.max(1, techEntries.length)) * Math.PI * 2 - Math.PI / 2;
      const x = cx + Math.cos(angle) * 345;
      const y = cy + Math.sin(angle) * 255;
      const nodeId = `tech:${tag}`;
      outNodes.push({
        id: nodeId,
        type: 'tech',
        label: tag,
        color: '#94a3b8',
        x,
        y,
        r: 5.5,
      });
      projIds.forEach((pid) => {
        outEdges.push({
          source: `project:${pid}`,
          target: nodeId,
          color: '#64748b',
        });
      });
    });

    return { nodes: outNodes, edges: outEdges };
  }, [projects]);

  const nodeMap = useMemo(() => new Map(nodes.map((n) => [n.id, n])), [nodes]);

  const connected = useMemo(() => {
    const set = new Set<string>();
    if (!hoveredId) return set;
    set.add(hoveredId);
    edges.forEach((e) => {
      if (e.source === hoveredId) set.add(e.target);
      else if (e.target === hoveredId) set.add(e.source);
    });
    return set;
  }, [hoveredId, edges]);

  return (
    <div className="w-full h-full flex flex-col items-center justify-center px-4 sm:px-8 pt-14 pb-6 bg-[#04060b] tech-grid-bg">
      <div className="text-center mb-3 space-y-1">
        <p className="font-mono text-[10px] tracking-[0.24em] uppercase text-cyan-400">
          Exhibition Constellation Graph
        </p>
        <p className="text-xs text-zinc-400">
          Hover any node to trace connections. Click a project node to jump into its 3D chapter.
        </p>
      </div>

      <div className="w-full max-w-5xl flex-1 min-h-0 flex items-center justify-center">
        <svg viewBox="0 0 1000 640" className="w-full h-full max-h-[76svh] overflow-visible">
          {/* Edges */}
          {edges.map((e, i) => {
            const a = nodeMap.get(e.source);
            const b = nodeMap.get(e.target);
            if (!a || !b) return null;
            const active =
              !hoveredId || e.source === hoveredId || e.target === hoveredId;
            return (
              <line
                key={i}
                x1={a.x}
                y1={a.y}
                x2={b.x}
                y2={b.y}
                stroke={e.color}
                strokeWidth={hoveredId && active ? 1.8 : 0.9}
                strokeOpacity={active ? (hoveredId ? 0.85 : 0.28) : 0.06}
                className="transition-opacity duration-200"
              />
            );
          })}

          {/* Nodes */}
          {nodes.map((node) => {
            const active = !hoveredId || connected.has(node.id);
            const isHovered = hoveredId === node.id;
            return (
              <g
                key={node.id}
                onMouseEnter={() => setHoveredId(node.id)}
                onMouseLeave={() => setHoveredId(null)}
                onClick={() => {
                  if (node.projectId) onJumpToProject(node.projectId);
                }}
                className={node.projectId ? 'cursor-pointer' : 'cursor-default'}
                style={{ opacity: active ? 1 : 0.18, transition: 'opacity 200ms ease' }}
              >
                {node.type === 'section' ? (
                  <rect
                    x={node.x - node.r}
                    y={node.y - node.r}
                    width={node.r * 2}
                    height={node.r * 2}
                    fill="#071122"
                    stroke={node.color}
                    strokeWidth={isHovered ? 2.5 : 1.5}
                  />
                ) : (
                  <circle
                    cx={node.x}
                    cy={node.y}
                    r={isHovered ? node.r * 1.35 : node.r}
                    fill={node.type === 'project' ? '#0b1b30' : node.color}
                    stroke={node.color}
                    strokeWidth={node.type === 'project' ? 2 : 0}
                  />
                )}
                {node.type === 'project' && (
                  <circle cx={node.x} cy={node.y} r={3} fill={node.color} />
                )}

                <text
                  x={node.x}
                  y={node.y + node.r + 14}
                  textAnchor="middle"
                  className={`font-mono select-none ${
                    node.type === 'project'
                      ? 'fill-white text-[11px] font-semibold'
                      : node.type === 'section'
                      ? 'fill-cyan-300 text-[10px] uppercase tracking-wider'
                      : 'fill-zinc-400 text-[9.5px]'
                  }`}
                >
                  {node.label.length > 22 ? `${node.label.slice(0, 20)}…` : node.label}
                </text>
              </g>
            );
          })}
        </svg>
      </div>
    </div>
  );
}

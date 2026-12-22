'use client';

import React from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import {
  X,
  ArrowUpRight,
  GitBranch,
  ExternalLink,
  FileText,
  Mail,
  Layers,
  AlertCircle,
} from 'lucide-react';
import { DestinationConfig, GraphEdge, GraphNode } from '@home/types/graph';

interface NodeDetailPanelProps {
  node: GraphNode | null;
  allNodes: GraphNode[];
  edges: GraphEdge[];
  destinations: DestinationConfig[];
  onClose: () => void;
  onSelectNode: (nodeId: string) => void;
}

export default function NodeDetailPanel({
  node,
  allNodes,
  edges,
  destinations,
  onClose,
  onSelectNode,
}: NodeDetailPanelProps) {
  const connectedNodes = React.useMemo(() => {
    if (!node) return [];
    const ids = new Set<string>();
    for (const e of edges) {
      if (e.source === node.id) ids.add(e.target);
      else if (e.target === node.id) ids.add(e.source);
    }
    return allNodes.filter((n) => ids.has(n.id)).slice(0, 18);
  }, [node, edges, allNodes]);

  const destinationMatch = React.useMemo(() => {
    if (!node || node.type !== 'destination') return null;
    const key = node.metadata?.destinationKey;
    return destinations.find((d) => d.id === key) || null;
  }, [node, destinations]);

  const meta = node?.metadata;
  const targetUrl = destinationMatch?.url || meta?.destinationUrl || meta?.externalUrl;

  return (
    <AnimatePresence>
      {node && (
        <motion.aside
          key={node.id}
          initial={{ opacity: 0, x: 28 }}
          animate={{ opacity: 1, x: 0 }}
          exit={{ opacity: 0, x: 28 }}
          transition={{ duration: 0.24, ease: [0.22, 1, 0.36, 1] }}
          role="dialog"
          aria-label={`Details for ${node.label}`}
          className="fixed top-4 right-4 bottom-4 sm:top-5 sm:right-5 sm:bottom-5 z-40 w-[calc(100vw-2rem)] sm:w-[390px] network-glass rounded-xl shadow-2xl flex flex-col overflow-hidden"
        >
          {/* Top Accent Hairline */}
          <div
            className="h-[2px] w-full shrink-0"
            style={{ backgroundColor: node.color || '#22d3ee' }}
          />

          {/* Header */}
          <div className="px-5 pt-4 pb-3.5 border-b border-slate-700/35 flex items-start justify-between gap-3 shrink-0">
            <div className="min-w-0 space-y-1">
              <div className="flex items-center gap-2">
                <span
                  className="inline-block w-2 h-2 shrink-0"
                  style={{
                    backgroundColor: node.color,
                    borderRadius: node.shape === 'circle' ? '9999px' : '1px',
                  }}
                />
                <span className="font-mono-tech text-[10px] tracking-[0.2em] uppercase text-slate-400">
                  {node.type}
                </span>
                {meta?.isPlaceholder && (
                  <span className="inline-flex items-center gap-1 font-mono-tech text-[9px] tracking-wider uppercase text-amber-300/90 border border-amber-400/30 bg-amber-400/10 px-1.5 py-0.5 rounded">
                    <AlertCircle className="w-2.5 h-2.5" />
                    Editable
                  </span>
                )}
              </div>
              <h2 className="font-display-sans text-xl font-semibold text-white leading-tight truncate">
                {node.label}
              </h2>
              {meta?.subtitle && (
                <p className="font-mono-tech text-[11px] text-slate-400 leading-snug">
                  {meta.subtitle}
                </p>
              )}
            </div>

            <button
              type="button"
              onClick={onClose}
              aria-label="Close details panel"
              className="w-8 h-8 rounded-lg border border-slate-700/50 bg-slate-900/60 hover:bg-slate-800 hover:border-slate-500 text-slate-300 hover:text-white flex items-center justify-center shrink-0 transition-colors cursor-pointer"
            >
              <X className="w-4 h-4" />
            </button>
          </div>

          {/* Scrollable Body */}
          <div className="flex-1 overflow-y-auto subtle-scroll px-5 py-4 space-y-5">
            {/* Optional Thumbnail */}
            {node.thumbnailUrl && (
              <div className="relative w-full aspect-video rounded-lg overflow-hidden border border-slate-700/40 bg-slate-950">
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img
                  src={node.thumbnailUrl}
                  alt={node.label}
                  className="w-full h-full object-cover"
                />
              </div>
            )}

            {/* Destination Call-to-Action */}
            {node.type === 'destination' && targetUrl && (
              <div
                className="rounded-lg p-4 border space-y-3"
                style={{
                  borderColor: `${node.color}55`,
                  background: `linear-gradient(135deg, ${node.color}18 0%, rgba(5,8,20,0.4) 100%)`,
                }}
              >
                <p className="text-xs text-slate-300 leading-relaxed">
                  {destinationMatch?.description || node.description}
                </p>
                <a
                  href={targetUrl}
                  className="w-full inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-md text-xs font-mono-tech font-semibold tracking-[0.16em] uppercase text-[#050814] transition-transform hover:scale-[1.01] active:scale-[0.99]"
                  style={{ backgroundColor: node.color }}
                >
                  <span>Enter {node.label} Portfolio</span>
                  <ArrowUpRight className="w-4 h-4" />
                </a>
                <p className="font-mono-tech text-[10px] text-slate-400 break-all">
                  Destination: {targetUrl}
                </p>
              </div>
            )}

            {/* Description */}
            {node.description && node.type !== 'destination' && (
              <p className="text-sm text-slate-300 leading-relaxed">{node.description}</p>
            )}

            {/* Structured Metadata Grid */}
            {(meta?.organization ||
              meta?.role ||
              meta?.dateRange ||
              meta?.location ||
              meta?.proficiency ||
              meta?.status ||
              meta?.manufacturer ||
              meta?.model) && (
              <div className="grid grid-cols-1 gap-2.5 rounded-lg bg-slate-950/55 border border-slate-800/70 p-3.5 text-xs">
                {meta.role && (
                  <div className="flex justify-between gap-3">
                    <span className="font-mono-tech text-slate-500 uppercase text-[10px]">Role</span>
                    <span className="text-slate-200 text-right">{meta.role}</span>
                  </div>
                )}
                {meta.organization && (
                  <div className="flex justify-between gap-3">
                    <span className="font-mono-tech text-slate-500 uppercase text-[10px]">Org</span>
                    <span className="text-slate-200 text-right">{meta.organization}</span>
                  </div>
                )}
                {meta.dateRange && (
                  <div className="flex justify-between gap-3">
                    <span className="font-mono-tech text-slate-500 uppercase text-[10px]">Timeline</span>
                    <span className="text-slate-200 text-right">{meta.dateRange}</span>
                  </div>
                )}
                {meta.status && (
                  <div className="flex justify-between gap-3">
                    <span className="font-mono-tech text-slate-500 uppercase text-[10px]">Status</span>
                    <span className="text-cyan-300 text-right">{meta.status}</span>
                  </div>
                )}
                {meta.proficiency && (
                  <div className="flex justify-between gap-3">
                    <span className="font-mono-tech text-slate-500 uppercase text-[10px]">Level</span>
                    <span className="text-slate-200 text-right">{meta.proficiency}</span>
                  </div>
                )}
                {meta.manufacturer && (
                  <div className="flex justify-between gap-3">
                    <span className="font-mono-tech text-slate-500 uppercase text-[10px]">Make</span>
                    <span className="text-slate-200 text-right">{meta.manufacturer}</span>
                  </div>
                )}
                {meta.model && (
                  <div className="flex justify-between gap-3">
                    <span className="font-mono-tech text-slate-500 uppercase text-[10px]">Model</span>
                    <span className="text-slate-200 text-right">{meta.model}</span>
                  </div>
                )}
                {meta.location && (
                  <div className="flex justify-between gap-3">
                    <span className="font-mono-tech text-slate-500 uppercase text-[10px]">Location</span>
                    <span className="text-slate-200 text-right">{meta.location}</span>
                  </div>
                )}
              </div>
            )}

            {/* Specs / Architecture / Notes */}
            {meta?.problem && (
              <div className="space-y-1">
                <h3 className="font-mono-tech text-[10px] tracking-[0.18em] uppercase text-slate-500">
                  Problem Solved
                </h3>
                <p className="text-xs text-slate-300 leading-relaxed">{meta.problem}</p>
              </div>
            )}
            {meta?.architecture && (
              <div className="space-y-1">
                <h3 className="font-mono-tech text-[10px] tracking-[0.18em] uppercase text-slate-500">
                  Architecture
                </h3>
                <p className="text-xs text-slate-300 leading-relaxed">{meta.architecture}</p>
              </div>
            )}
            {meta?.specs && (
              <div className="space-y-1">
                <h3 className="font-mono-tech text-[10px] tracking-[0.18em] uppercase text-slate-500">
                  Specifications
                </h3>
                <p className="text-xs text-slate-300 leading-relaxed">{meta.specs}</p>
              </div>
            )}
            {meta?.personalNotes && (
              <div className="space-y-1">
                <h3 className="font-mono-tech text-[10px] tracking-[0.18em] uppercase text-slate-500">
                  Notes
                </h3>
                <p className="text-xs text-slate-300 leading-relaxed">{meta.personalNotes}</p>
              </div>
            )}

            {/* Technologies */}
            {meta?.technologies && meta.technologies.length > 0 && (
              <div className="space-y-2">
                <h3 className="font-mono-tech text-[10px] tracking-[0.18em] uppercase text-slate-500">
                  Technologies
                </h3>
                <div className="flex flex-wrap gap-1.5">
                  {meta.technologies.map((tech) => (
                    <span
                      key={tech}
                      className="font-mono-tech text-[10px] px-2 py-1 rounded bg-slate-900/90 border border-slate-700/60 text-cyan-300"
                    >
                      {tech}
                    </span>
                  ))}
                </div>
              </div>
            )}

            {/* External / Project / Contact Links */}
            {(meta?.githubUrl || meta?.demoUrl || meta?.credentialUrl || meta?.email) && (
              <div className="flex flex-wrap gap-2">
                {meta.demoUrl && (
                  <a
                    href={meta.demoUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-md border border-cyan-400/40 bg-cyan-400/10 text-cyan-200 hover:bg-cyan-400/20 text-xs font-mono-tech transition-colors"
                  >
                    <ExternalLink className="w-3.5 h-3.5" />
                    Demo
                  </a>
                )}
                {meta.githubUrl && (
                  <a
                    href={meta.githubUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-md border border-slate-600/60 bg-slate-800/50 text-slate-200 hover:bg-slate-700/60 text-xs font-mono-tech transition-colors"
                  >
                    <GitBranch className="w-3.5 h-3.5" />
                    GitHub
                  </a>
                )}
                {meta.credentialUrl && (
                  <a
                    href={meta.credentialUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-md border border-violet-400/40 bg-violet-400/10 text-violet-200 hover:bg-violet-400/20 text-xs font-mono-tech transition-colors"
                  >
                    <FileText className="w-3.5 h-3.5" />
                    Credential
                  </a>
                )}
                {meta.email && (
                  <a
                    href={`mailto:${meta.email}`}
                    className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-md border border-slate-600/60 bg-slate-800/50 text-slate-200 hover:bg-slate-700/60 text-xs font-mono-tech transition-colors"
                  >
                    <Mail className="w-3.5 h-3.5" />
                    {meta.email}
                  </a>
                )}
              </div>
            )}

            {/* Documents */}
            {meta?.documents && meta.documents.length > 0 && (
              <div className="space-y-2">
                <h3 className="font-mono-tech text-[10px] tracking-[0.18em] uppercase text-slate-500">
                  Documents
                </h3>
                <div className="space-y-1.5">
                  {meta.documents.map((doc) => (
                    <a
                      key={doc.url}
                      href={doc.url}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="flex items-center gap-2 px-3 py-2 rounded-md border border-slate-800 bg-slate-950/60 hover:border-slate-600 text-xs text-slate-300 hover:text-white transition-colors"
                    >
                      <FileText className="w-3.5 h-3.5 text-slate-400" />
                      <span className="truncate">{doc.label}</span>
                    </a>
                  ))}
                </div>
              </div>
            )}

            {/* Connected Nodes */}
            {connectedNodes.length > 0 && (
              <div className="space-y-2 pt-2 border-t border-slate-800/70">
                <h3 className="font-mono-tech text-[10px] tracking-[0.18em] uppercase text-slate-500 flex items-center gap-1.5">
                  <Layers className="w-3 h-3" />
                  Connected Nodes ({connectedNodes.length})
                </h3>
                <div className="flex flex-wrap gap-1.5">
                  {connectedNodes.map((cn) => (
                    <button
                      key={cn.id}
                      type="button"
                      onClick={() => onSelectNode(cn.id)}
                      className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded border border-slate-800 bg-slate-950/65 hover:border-slate-500 hover:bg-slate-900 text-[11px] font-mono-tech text-slate-300 hover:text-white transition-colors cursor-pointer"
                    >
                      <span
                        className="w-1.5 h-1.5 shrink-0"
                        style={{
                          backgroundColor: cn.color,
                          borderRadius: cn.shape === 'circle' ? '9999px' : '1px',
                        }}
                      />
                      <span className="truncate max-w-[160px]">{cn.label}</span>
                    </button>
                  ))}
                </div>
              </div>
            )}
          </div>
        </motion.aside>
      )}
    </AnimatePresence>
  );
}

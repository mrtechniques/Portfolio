'use client';

import { useState } from 'react';
import { motion } from 'framer-motion';
import {
  Activity,
  Cpu,
  Crosshair,
  Eye,
  EyeOff,
  GitBranch,
  Radar,
  ShieldCheck,
  Terminal,
} from 'lucide-react';

interface SystemNode {
  id: string;
  label: string;
  domain: string;
  status: 'ACTIVE' | 'READY';
  detail: string;
}

const SYSTEM_NODES: SystemNode[] = [
  {
    id: 'core',
    label: 'FULL-STACK CORE',
    domain: 'WEB ARCHITECTURE',
    status: 'ACTIVE',
    detail: 'Next.js App Router, React, TypeScript, REST APIs & Tailwind CSS.',
  },
  {
    id: 'ml',
    label: 'AI / ML PIPELINE',
    domain: 'MODELING',
    status: 'READY',
    detail: 'PyTorch, OpenCV, computer vision workflows & Python inference APIs.',
  },
  {
    id: 'ops',
    label: 'SYSTEMS & TOOLING',
    domain: 'ENGINEERING',
    status: 'ACTIVE',
    detail: 'Git workflows, Linux/CLI tooling, structured state & modular UI.',
  },
];

export default function EngineeringARHud() {
  const [hudEnabled, setHudEnabled] = useState(true);
  const [selectedNodeId, setSelectedNodeId] = useState<string>('core');
  const [scanPulse, setScanPulse] = useState(1);

  const selectedNode =
    SYSTEM_NODES.find((node) => node.id === selectedNodeId) || SYSTEM_NODES[0];

  return (
    <div className="relative rounded-2xl overflow-hidden border border-cyan-500/25 bg-[#070a0f] tech-grid-bg shadow-[0_0_50px_-15px_rgba(6,182,212,0.28)]">
      {/* Top HUD Bar */}
      <div className="relative z-20 flex flex-wrap items-center justify-between gap-3 px-4 sm:px-5 py-3 border-b border-cyan-500/15 bg-black/55 backdrop-blur-md text-[11px] font-mono">
        <div className="flex items-center gap-2.5 text-cyan-300">
          <span className="w-2 h-2 rounded-full bg-cyan-400 animate-pulse shadow-[0_0_8px_#06b6d4]" />
          <span className="tracking-widest uppercase">ENG // AR SYSTEM HUD</span>
        </div>

        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={() => setScanPulse((n) => n + 1)}
            className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-md border border-cyan-500/30 bg-cyan-500/10 text-cyan-200 hover:bg-cyan-500/20 transition-colors cursor-pointer"
          >
            <Radar className="w-3.5 h-3.5" />
            <span>SCAN</span>
          </button>

          <button
            type="button"
            onClick={() => setHudEnabled((prev) => !prev)}
            className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-md border border-white/10 bg-zinc-900/80 text-zinc-300 hover:text-white transition-colors cursor-pointer"
            aria-pressed={hudEnabled}
          >
            {hudEnabled ? (
              <>
                <EyeOff className="w-3.5 h-3.5" />
                <span>HIDE HUD</span>
              </>
            ) : (
              <>
                <Eye className="w-3.5 h-3.5" />
                <span>SHOW HUD</span>
              </>
            )}
          </button>
        </div>
      </div>

      {/* Main Viewport Stage */}
      <div className="relative p-5 sm:p-7 min-h-[260px] flex flex-col justify-between overflow-hidden">
        {/* Corner Reticles */}
        {hudEnabled && (
          <div className="pointer-events-none absolute inset-3">
            <span className="absolute top-0 left-0 w-4 h-4 border-t border-l border-cyan-400/60" />
            <span className="absolute top-0 right-0 w-4 h-4 border-t border-r border-cyan-400/60" />
            <span className="absolute bottom-0 left-0 w-4 h-4 border-b border-l border-cyan-400/60" />
            <span className="absolute bottom-0 right-0 w-4 h-4 border-b border-r border-cyan-400/60" />

            {/* Subtle Scanning Line */}
            <motion.div
              key={scanPulse}
              initial={{ top: '0%', opacity: 0.7 }}
              animate={{ top: '100%', opacity: 0 }}
              transition={{ duration: 1.6, ease: 'easeOut' }}
              className="absolute inset-x-0 h-[1px] bg-gradient-to-r from-transparent via-cyan-400 to-transparent"
            />
          </div>
        )}

        {/* Ambient radial core */}
        <div className="pointer-events-none absolute inset-0 bg-[radial-gradient(circle_at_center,rgba(6,182,212,0.12)_0%,transparent_65%)]" />

        {/* Node Selector */}
        <div className="relative z-10 grid grid-cols-1 sm:grid-cols-3 gap-3">
          {SYSTEM_NODES.map((node) => {
            const active = node.id === selectedNode.id;
            return (
              <button
                key={node.id}
                type="button"
                onClick={() => setSelectedNodeId(node.id)}
                className={`text-left p-3.5 rounded-xl border font-mono transition-all cursor-pointer ${
                  active
                    ? 'border-cyan-400/60 bg-cyan-500/12 text-white shadow-[0_0_20px_-8px_rgba(6,182,212,0.6)]'
                    : 'border-white/[0.08] bg-black/45 text-zinc-400 hover:border-cyan-500/30 hover:text-zinc-200'
                }`}
              >
                <div className="flex items-center justify-between text-[10px] mb-1.5">
                  <span className="text-cyan-400 tracking-wider">{node.domain}</span>
                  <span
                    className={`px-1.5 py-0.5 rounded text-[9px] ${
                      node.status === 'ACTIVE'
                        ? 'bg-emerald-500/15 text-emerald-300 border border-emerald-500/30'
                        : 'bg-cyan-500/15 text-cyan-300 border border-cyan-500/30'
                    }`}
                  >
                    {node.status}
                  </span>
                </div>
                <div className="text-xs font-semibold tracking-wide flex items-center gap-1.5">
                  <Crosshair className="w-3 h-3 text-cyan-400 shrink-0" />
                  <span className="truncate">{node.label}</span>
                </div>
              </button>
            );
          })}
        </div>

        {/* Floating Active Telemetry Readout */}
        {hudEnabled && (
          <motion.div
            key={selectedNode.id}
            initial={{ opacity: 0, y: 8 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.25 }}
            className="relative z-10 mt-6 p-4 rounded-xl border border-cyan-500/20 bg-black/60 backdrop-blur-md flex flex-col sm:flex-row sm:items-center justify-between gap-4"
          >
            <div className="space-y-1">
              <div className="flex items-center gap-2 text-[10px] font-mono text-cyan-400 uppercase tracking-widest">
                <Terminal className="w-3 h-3" />
                <span>{selectedNode.label} {'//'} DIAGNOSTIC</span>
              </div>
              <p className="text-xs sm:text-sm text-zinc-300 leading-relaxed">
                {selectedNode.detail}
              </p>
            </div>

            <div className="flex items-center gap-4 text-[10px] font-mono text-zinc-400 shrink-0">
              <span className="inline-flex items-center gap-1">
                <Cpu className="w-3.5 h-3.5 text-cyan-400" />
                AI/ML
              </span>
              <span className="inline-flex items-center gap-1">
                <GitBranch className="w-3.5 h-3.5 text-emerald-400" />
                MODULAR
              </span>
              <span className="inline-flex items-center gap-1">
                <Activity className="w-3.5 h-3.5 text-cyan-400" />
                LIVE
              </span>
            </div>
          </motion.div>
        )}

        {/* Footer Status Strip */}
        <div className="relative z-10 mt-4 flex items-center justify-between text-[10px] font-mono text-zinc-500">
          <span className="inline-flex items-center gap-1.5">
            <ShieldCheck className="w-3.5 h-3.5 text-emerald-400" />
            HUD_OVERLAY: {hudEnabled ? 'ENABLED' : 'MINIMAL'}
          </span>
          <span>STANDALONE // ENGINEERING</span>
        </div>
      </div>
    </div>
  );
}

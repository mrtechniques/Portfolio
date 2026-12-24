'use client';

import React, { useEffect, useMemo, useRef, useState, useCallback } from 'react';
import Link from 'next/link';
import { motion, AnimatePresence } from 'framer-motion';
import {
  ArrowUpRight,
  Camera,
  Code2,
  Compass,
  Globe,
  Maximize2,
  Minus,
  Plus,
  RotateCcw,
  Settings,
  Volume2,
  VolumeX,
  ChevronRight,
} from 'lucide-react';
import { GraphDocument, GraphNode } from '@home/types/graph';
import { MAIN_HOME_URL, MEDIA_PORTFOLIO_URL, SOFTWARE_PORTFOLIO_URL } from '@home/lib/portfolioLinks';
import NetworkCanvas from './network/NetworkCanvas';
import NodeDetailPanel from './network/NodeDetailPanel';
import { ambientAudio } from './network/ambientAudio';

interface HomeExperienceProps {
  initialGraph: GraphDocument;
}

const SESSION_KEY = 'mr_techniques_home_intro_done';

export default function HomeExperience({ initialGraph }: HomeExperienceProps) {
  const [graph] = useState<GraphDocument>(initialGraph);
  const [introDone, setIntroDone] = useState(false);
  const [introStage, setIntroStage] = useState<'forming' | 'reveal' | 'done'>('forming');
  const [reducedMotion, setReducedMotion] = useState(false);
  const [soundOn, setSoundOn] = useState(false);

  const [selectedNodeId, setSelectedNodeId] = useState<string | null>(null);
  const [hoveredNode, setHoveredNode] = useState<GraphNode | null>(null);
  const [hoverPos, setHoverPos] = useState<{ x: number; y: number } | null>(null);
  const [focusTarget, setFocusTarget] = useState<{ nodeId: string; seq: number } | null>(null);
  const [resetSeq, setResetSeq] = useState(0);
  const [zoomCommand, setZoomCommand] = useState<{ delta: number; seq: number } | null>(null);

  const introProgressRef = useRef(0);
  const introRafRef = useRef<number | null>(null);

  const selectedNode = useMemo(
    () => graph.nodes.find((n) => n.id === selectedNodeId) || null,
    [graph.nodes, selectedNodeId]
  );

  // Build hierarchy breadcrumb from identity -> category -> subcategory -> selected
  const breadcrumbs = useMemo(() => {
    if (!selectedNode) return [];
    const map = new Map(graph.nodes.map((n) => [n.id, n]));
    const chain: GraphNode[] = [];
    let curr: GraphNode | undefined = selectedNode;
    let guard = 0;
    while (curr && guard < 6) {
      chain.unshift(curr);
      curr = curr.parentId ? map.get(curr.parentId) : undefined;
      guard++;
    }
    return chain;
  }, [selectedNode, graph.nodes]);

  const stopIntroAnim = useCallback(() => {
    if (introRafRef.current !== null) {
      cancelAnimationFrame(introRafRef.current);
      introRafRef.current = null;
    }
  }, []);

  const finishIntro = useCallback(() => {
    stopIntroAnim();
    introProgressRef.current = 1;
    setIntroStage('done');
    setIntroDone(true);
    try {
      if (graph.intro.rememberSession) {
        sessionStorage.setItem(SESSION_KEY, '1');
      }
    } catch {
      // ignore storage errors
    }
  }, [stopIntroAnim, graph.intro.rememberSession]);

  const runIntro = useCallback(
    (force = false) => {
      stopIntroAnim();

      const prefersReduced =
        typeof window !== 'undefined' &&
        window.matchMedia('(prefers-reduced-motion: reduce)').matches;
      setReducedMotion(prefersReduced);

      if (prefersReduced) {
        finishIntro();
        return;
      }

      if (!force && graph.intro.rememberSession) {
        try {
          if (sessionStorage.getItem(SESSION_KEY) === '1') {
            finishIntro();
            return;
          }
        } catch {
          // ignore
        }
      }

      introProgressRef.current = 0;
      setIntroDone(false);
      setIntroStage('forming');
      setSelectedNodeId(null);

      const duration = Math.max(1800, graph.intro.durationMs || 4200);
      const start = performance.now();

      const tick = (now: number) => {
        const elapsed = now - start;
        const p = Math.min(1, elapsed / duration);
        introProgressRef.current = p;

        if (p >= 0.42 && p < 1) {
          setIntroStage('reveal');
        }

        if (p >= 1) {
          finishIntro();
          return;
        }
        introRafRef.current = requestAnimationFrame(tick);
      };

      introRafRef.current = requestAnimationFrame(tick);
    },
    [stopIntroAnim, finishIntro, graph.intro.durationMs, graph.intro.rememberSession]
  );

  useEffect(() => {
    const id = requestAnimationFrame(() => runIntro(false));
    const unlockAudio = () => {
      if (!ambientAudio.wasMutedByUser() && !ambientAudio.isRunning()) {
        const ok = ambientAudio.start(false);
        if (ok) setSoundOn(true);
      }
      window.removeEventListener('pointerdown', unlockAudio);
      window.removeEventListener('keydown', unlockAudio);
    };
    window.addEventListener('pointerdown', unlockAudio, { once: true });
    window.addEventListener('keydown', unlockAudio, { once: true });
    return () => {
      cancelAnimationFrame(id);
      stopIntroAnim();
      window.removeEventListener('pointerdown', unlockAudio);
      window.removeEventListener('keydown', unlockAudio);
      ambientAudio.stop(false);
    };
  }, [runIntro, stopIntroAnim]);

  // Escape resets view or closes inspector
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        if (selectedNodeId) {
          setSelectedNodeId(null);
        } else {
          setResetSeq((s) => s + 1);
        }
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [selectedNodeId]);

  const handleToggleSound = () => {
    if (soundOn) {
      ambientAudio.stop();
      setSoundOn(false);
    } else {
      const ok = ambientAudio.start();
      setSoundOn(ok);
    }
  };

  const handleSelectNode = useCallback((node: GraphNode | null) => {
    if (!node) {
      setSelectedNodeId(null);
      return;
    }
    setSelectedNodeId(node.id);
    setFocusTarget((prev) => ({ nodeId: node.id, seq: (prev?.seq ?? 0) + 1 }));
  }, []);

  const handleSelectNodeById = useCallback(
    (nodeId: string) => {
      const found = graph.nodes.find((n) => n.id === nodeId) || null;
      handleSelectNode(found);
    },
    [graph.nodes, handleSelectNode]
  );

  const handleResetView = () => {
    setSelectedNodeId(null);
    setResetSeq((s) => s + 1);
  };

  const mediaDest = graph.destinations.find((d) => d.id === 'media' && d.enabled);
  const softwareDest = graph.destinations.find((d) => d.id === 'software' && d.enabled);
  const mediaHref = mediaDest?.url && !mediaDest.url.includes('localhost:300') ? mediaDest.url : MEDIA_PORTFOLIO_URL;
  const softwareHref = softwareDest?.url && !softwareDest.url.includes('localhost:300') ? softwareDest.url : SOFTWARE_PORTFOLIO_URL;

  return (
    <main className="relative w-screen h-screen overflow-hidden bg-[#050814] text-slate-100 select-none">
      {/* Unified Living Canvas (serves as BOTH Cinematic Intro & Interactive Homepage) */}
      <NetworkCanvas
        graph={graph}
        introProgressRef={introProgressRef}
        selectedNodeId={selectedNodeId}
        hoveredNodeId={hoveredNode?.id || null}
        focusTarget={focusTarget}
        resetSeq={resetSeq}
        zoomCommand={zoomCommand}
        reducedMotion={reducedMotion}
        onSelectNode={handleSelectNode}
        onHoverNode={setHoveredNode}
        onHoverPos={setHoverPos}
      />

      {/* STAGE 01 — Cinematic Intro Typography Reveal */}
      <AnimatePresence>
        {!introDone && (
          <motion.div
            key="intro-overlay"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.7, ease: [0.22, 1, 0.36, 1] }}
            className="pointer-events-none fixed inset-0 z-30 flex flex-col items-center justify-center px-6 text-center"
          >
            <motion.div
              initial={{ opacity: 0, y: 12, scale: 0.97 }}
              animate={
                introStage === 'reveal'
                  ? { opacity: 1, y: 0, scale: 1 }
                  : { opacity: 0, y: 12, scale: 0.97 }
              }
              transition={{ duration: 0.65, ease: [0.22, 1, 0.36, 1] }}
              className="space-y-3"
            >
              <h1 className="font-display-sans text-4xl sm:text-6xl font-semibold tracking-[0.22em] text-white uppercase drop-shadow-[0_0_28px_rgba(96,165,250,0.45)]">
                {graph.intro.brandName}
              </h1>
              <p className="font-mono-tech text-[11px] sm:text-xs tracking-[0.3em] uppercase text-cyan-300/90">
                {graph.intro.tagline}
              </p>
            </motion.div>

            {/* Skip Intro Control */}
            <button
              type="button"
              onClick={finishIntro}
              className="pointer-events-auto fixed bottom-8 right-8 font-mono-tech text-[10px] tracking-[0.22em] uppercase px-4 py-2 rounded-full border border-slate-500/40 bg-[#050814]/75 text-slate-300 hover:text-white hover:border-cyan-400/60 backdrop-blur-md transition-colors cursor-pointer"
            >
              Skip Intro
            </button>
          </motion.div>
        )}
      </AnimatePresence>

      {/* STAGE 02 — Minimal Floating Identity & Breadcrumb Header */}
      {introDone && (
        <header className="pointer-events-none fixed top-4 left-4 right-4 sm:top-5 sm:left-6 sm:right-6 z-20 flex items-center justify-between gap-4">
          <div className="pointer-events-auto flex items-center gap-2 min-w-0">
            <button
              type="button"
              onClick={handleResetView}
              className="font-display-sans text-xs sm:text-sm font-semibold tracking-[0.22em] uppercase text-white/95 hover:text-cyan-300 transition-colors cursor-pointer whitespace-nowrap"
            >
              {graph.intro.brandName}
            </button>

            {breadcrumbs.length > 0 && (
              <nav aria-label="Network hierarchy" className="hidden md:flex items-center gap-1 min-w-0">
                {breadcrumbs.map((crumb) => (
                  <React.Fragment key={crumb.id}>
                    <ChevronRight className="w-3 h-3 text-slate-600 shrink-0" />
                    <button
                      type="button"
                      onClick={() => handleSelectNode(crumb)}
                      className="font-mono-tech text-[10px] tracking-[0.14em] uppercase text-slate-400 hover:text-white truncate max-w-[140px] cursor-pointer"
                    >
                      {crumb.label}
                    </button>
                  </React.Fragment>
                ))}
              </nav>
            )}
          </div>

          <div className="pointer-events-auto hidden sm:flex items-center gap-2 font-mono-tech text-[10px] tracking-[0.22em] uppercase text-slate-400">
            <span>{graph.intro.tagline}</span>
          </div>
        </header>
      )}

      {/* Compact Hover Preview Pill */}
      {introDone && hoveredNode && hoverPos && hoveredNode.id !== selectedNodeId && (
        <div
          style={{
            left: Math.min(hoverPos.x + 14, (typeof window !== 'undefined' ? window.innerWidth : 1200) - 240),
            top: Math.max(16, hoverPos.y - 44),
          }}
          className="pointer-events-none fixed z-30 max-w-[230px] network-glass rounded-md px-3 py-2 shadow-xl"
        >
          <div className="flex items-center gap-1.5">
            <span
              className="w-1.5 h-1.5 shrink-0"
              style={{
                backgroundColor: hoveredNode.color,
                borderRadius: hoveredNode.shape === 'circle' ? '9999px' : '1px',
              }}
            />
            <span className="font-mono-tech text-[11px] font-medium text-white truncate">
              {hoveredNode.label}
            </span>
          </div>
          {hoveredNode.metadata?.subtitle && (
            <div className="font-mono-tech text-[9px] text-slate-400 truncate mt-0.5">
              {hoveredNode.metadata.subtitle}
            </div>
          )}
        </div>
      )}

      {/* Bottom-Left Minimal Network Controls */}
      {introDone && (
        <div className="fixed bottom-4 left-4 sm:bottom-5 sm:left-6 z-20 flex items-center gap-1.5">
          <div className="network-glass rounded-full px-1.5 py-1 flex items-center gap-0.5">
            <button
              type="button"
              onClick={() => setZoomCommand((p) => ({ delta: 1.22, seq: (p?.seq ?? 0) + 1 }))}
              aria-label="Zoom in"
              title="Zoom in"
              className="w-7 h-7 rounded-full hover:bg-white/10 text-slate-300 hover:text-white flex items-center justify-center transition-colors cursor-pointer"
            >
              <Plus className="w-3.5 h-3.5" />
            </button>
            <button
              type="button"
              onClick={() => setZoomCommand((p) => ({ delta: 0.82, seq: (p?.seq ?? 0) + 1 }))}
              aria-label="Zoom out"
              title="Zoom out"
              className="w-7 h-7 rounded-full hover:bg-white/10 text-slate-300 hover:text-white flex items-center justify-center transition-colors cursor-pointer"
            >
              <Minus className="w-3.5 h-3.5" />
            </button>
            <button
              type="button"
              onClick={handleResetView}
              aria-label="Reset camera view"
              title="Fit full network (Esc)"
              className="w-7 h-7 rounded-full hover:bg-white/10 text-slate-300 hover:text-white flex items-center justify-center transition-colors cursor-pointer"
            >
              <Maximize2 className="w-3 h-3" />
            </button>
            <span className="w-px h-4 bg-slate-700/70 mx-0.5" />
            <button
              type="button"
              onClick={handleToggleSound}
              aria-label={soundOn ? 'Mute ambient sound' : 'Enable ambient sound'}
              title={soundOn ? 'Mute ambient sound' : 'Ambient sound'}
              className="w-7 h-7 rounded-full hover:bg-white/10 text-slate-300 hover:text-white flex items-center justify-center transition-colors cursor-pointer"
            >
              {soundOn ? <Volume2 className="w-3.5 h-3.5 text-cyan-300" /> : <VolumeX className="w-3.5 h-3.5" />}
            </button>
            <button
              type="button"
              onClick={() => runIntro(true)}
              aria-label="Replay intro animation"
              title="Replay intro"
              className="w-7 h-7 rounded-full hover:bg-white/10 text-slate-300 hover:text-white flex items-center justify-center transition-colors cursor-pointer"
            >
              <RotateCcw className="w-3 h-3" />
            </button>
            <Link
              href="/admin"
              aria-label="Open admin CMS"
              title="Admin CMS"
              className="w-7 h-7 rounded-full hover:bg-white/10 text-slate-400 hover:text-white flex items-center justify-center transition-colors"
            >
              <Settings className="w-3 h-3" />
            </Link>
          </div>
        </div>
      )}

      {/* Bottom-Center Cross-Portfolio Navigation (Home active + Media + Software) */}
      {introDone && (mediaDest || softwareDest) && (
        <nav
          aria-label="Cross-portfolio navigation"
          className="fixed bottom-4 right-4 sm:bottom-5 sm:left-1/2 sm:right-auto sm:-translate-x-1/2 z-20 flex items-center gap-1.5 network-glass rounded-full px-1.5 py-1.5"
        >
          <a
            href={MAIN_HOME_URL}
            aria-current="page"
            onClick={(e) => {
              e.preventDefault();
              handleResetView();
            }}
            className="inline-flex items-center gap-1.5 rounded-full px-2.5 sm:px-3 py-1 bg-white/12 border border-white/25 text-white font-mono-tech text-[10px] font-semibold tracking-[0.16em] uppercase transition-colors cursor-pointer"
          >
            <Globe className="w-3 h-3 text-blue-300" />
            <span className="hidden sm:inline">Home</span>
          </a>
          {mediaDest && (
            <a
              href={mediaHref}
              className="group inline-flex items-center gap-1.5 rounded-full px-3 sm:px-3.5 py-1 border border-transparent hover:border-amber-400/50 hover:bg-amber-400/10 transition-all"
            >
              <Camera className="w-3 h-3 text-amber-300/90" />
              <span className="font-mono-tech text-[10px] font-semibold tracking-[0.16em] uppercase text-amber-200 group-hover:text-white">
                {mediaDest.label}
              </span>
              <ArrowUpRight className="w-3 h-3 text-amber-300/75 group-hover:translate-x-0.5 group-hover:-translate-y-0.5 transition-transform" />
            </a>
          )}
          {softwareDest && (
            <a
              href={softwareHref}
              className="group inline-flex items-center gap-1.5 rounded-full px-3 sm:px-3.5 py-1 border border-transparent hover:border-cyan-400/50 hover:bg-cyan-400/10 transition-all"
            >
              <Code2 className="w-3 h-3 text-cyan-300/90" />
              <span className="font-mono-tech text-[10px] font-semibold tracking-[0.16em] uppercase text-cyan-200 group-hover:text-white">
                {softwareDest.label}
              </span>
              <ArrowUpRight className="w-3 h-3 text-cyan-300/75 group-hover:translate-x-0.5 group-hover:-translate-y-0.5 transition-transform" />
            </a>
          )}
        </nav>
      )}

      {/* Subtle Bottom-Right Exploration Hint (Desktop) */}
      {introDone && !selectedNode && (
        <div className="hidden lg:flex pointer-events-none fixed bottom-6 right-6 z-10 items-center gap-2 font-mono-tech text-[10px] tracking-[0.16em] uppercase text-slate-500">
          <Compass className="w-3 h-3" />
          <span>Drag · Scroll · Click Node</span>
        </div>
      )}

      {/* Node Detail Slide-In Inspector */}
      <NodeDetailPanel
        node={selectedNode}
        allNodes={graph.nodes}
        edges={graph.edges}
        destinations={graph.destinations}
        onClose={() => setSelectedNodeId(null)}
        onSelectNode={handleSelectNodeById}
      />
    </main>
  );
}

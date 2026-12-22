'use client';

import React, { useEffect, useMemo, useRef, useState, useCallback } from 'react';
import { motion, AnimatePresence, useReducedMotion } from 'framer-motion';
import {
  ArrowLeft,
  ArrowUpRight,
  Compass,
  FileText,
} from 'lucide-react';
import { GithubIcon } from '@software/components/common/Icons';
import { CmsProject, ExpoModeSettings } from '@software/types/cms';
import {
  EXPO_PALETTES,
  lerp,
  rgbCss,
  sampleJourney,
  sampleSectionPalette,
} from './expo-engine/journey';
import { buildExpoGraphPayload } from './expo-engine/payload';

interface ExpoModeExhibitionProps {
  open: boolean;
  projects: CmsProject[];
  settings: ExpoModeSettings;
  brandName?: string;
  onExit: () => void;
}

export default function ExpoModeExhibition({
  open,
  projects,
  settings,
  brandName = 'MR TECHNIQUES',
  onExit,
}: ExpoModeExhibitionProps) {
  const viewportRef = useRef<HTMLDivElement | null>(null);
  const rigRef = useRef<HTMLDivElement | null>(null);
  const planeRef = useRef<HTMLDivElement | null>(null);
  const horizonCanvasRef = useRef<HTMLCanvasElement | null>(null);
  const progressBarRef = useRef<HTMLDivElement | null>(null);

  const scrollRef = useRef({ target: 0, current: 0, velocity: 0, maxScroll: 1 });
  const chapterOffsetsRef = useRef<number[]>([]);
  const flatReadRef = useRef(false);

  const [activeIndex, setActiveIndex] = useState(0);
  const [sectionFloat, setSectionFloat] = useState(0);
  const [flatRead, setFlatRead] = useState(false);
  const prefersReducedMotion = useReducedMotion();

  useEffect(() => {
    flatReadRef.current = flatRead;
  }, [flatRead]);

  const expoProjects = useMemo(
    () => projects.filter((p) => p.includeInExpo !== false),
    [projects]
  );

  const payload = useMemo(() => buildExpoGraphPayload(expoProjects), [expoProjects]);
  const palette = useMemo(() => sampleSectionPalette(sectionFloat), [sectionFloat]);
  const accentCss = rgbCss(palette.accent);
  const bgCss = rgbCss(palette.bg);

  // Lock background page scroll cleanly without altering window.scrollY
  useEffect(() => {
    if (!open) return;
    const prevOverflow = document.body.style.overflow;
    const prevHtmlOverflow = document.documentElement.style.overflow;
    document.body.style.overflow = 'hidden';
    document.documentElement.style.overflow = 'hidden';

    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        onExit();
      } else if (e.key === 'ArrowDown' || e.key === 'KeyS') {
        scrollRef.current.target = Math.min(
          scrollRef.current.maxScroll,
          scrollRef.current.target + 260
        );
      } else if (e.key === 'ArrowUp' || e.key === 'KeyW') {
        scrollRef.current.target = Math.max(0, scrollRef.current.target - 260);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => {
      document.body.style.overflow = prevOverflow;
      document.documentElement.style.overflow = prevHtmlOverflow;
      window.removeEventListener('keydown', onKeyDown);
    };
  }, [open, onExit]);

  // Unified 3D tilted-page camera & journey loop
  useEffect(() => {
    if (!open) return;
    const viewport = viewportRef.current;
    const rig = rigRef.current;
    const plane = planeRef.current;
    const canvas = horizonCanvasRef.current;
    if (!viewport || !rig || !plane || !canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const measure = () => {
      const vw = viewport.clientWidth || window.innerWidth;
      const vh = viewport.clientHeight || window.innerHeight;
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      canvas.width = Math.round(vw * dpr);
      canvas.height = Math.round(vh * dpr);

      const sections = Array.from(plane.querySelectorAll<HTMLElement>('[data-3d-chapter]'));
      chapterOffsetsRef.current = sections.map((el) => el.offsetTop);
      scrollRef.current.maxScroll = Math.max(1, plane.scrollHeight - vh * 0.45);
      scrollRef.current.target = Math.min(scrollRef.current.target, scrollRef.current.maxScroll);
    };
    measure();

    const ro = new ResizeObserver(measure);
    ro.observe(viewport);
    ro.observe(plane);

    const onWheel = (e: WheelEvent) => {
      e.preventDefault();
      const s = scrollRef.current;
      const delta = e.deltaMode === 1 ? e.deltaY * 24 : e.deltaY;
      s.target = Math.max(0, Math.min(s.maxScroll, s.target + delta * 1.15));
    };

    let touchY = 0;
    const onTouchStart = (e: TouchEvent) => {
      if (e.touches[0]) touchY = e.touches[0].clientY;
    };
    const onTouchMove = (e: TouchEvent) => {
      if (!e.touches[0]) return;
      const dy = touchY - e.touches[0].clientY;
      touchY = e.touches[0].clientY;
      const s = scrollRef.current;
      s.target = Math.max(0, Math.min(s.maxScroll, s.target + dy * 1.65));
    };

    viewport.addEventListener('wheel', onWheel, { passive: false });
    viewport.addEventListener('touchstart', onTouchStart, { passive: true });
    viewport.addEventListener('touchmove', onTouchMove, { passive: true });

    let rafId = 0;
    let currentTilt = prefersReducedMotion ? 0 : 38;
    let currentZ = prefersReducedMotion ? 0 : -145;
    let currentYaw = 0;
    let lastFloat = -1;
    let lastIdx = -1;

    const tick = () => {
      rafId = requestAnimationFrame(tick);
      const s = scrollRef.current;
      const prev = s.current;
      const damp = prefersReducedMotion ? 1 : 0.08;
      s.current = lerp(s.current, s.target, damp);
      s.velocity = s.current - prev;

      const vw = viewport.clientWidth || window.innerWidth;
      const vh = viewport.clientHeight || window.innerHeight;
      const isMobile = vw < 700;

      // Normalized journey progress 0..1 across entire exhibition
      const journeyNorm = Math.max(0, Math.min(1, s.current / s.maxScroll));
      const floatPos =
        expoProjects.length > 1 ? journeyNorm * (expoProjects.length - 1) : 0;
      const chapterFrac = floatPos - Math.floor(floatPos);
      const jSample = sampleJourney(chapterFrac);

      // Compute visible page-level 3D tilt (continuous across the ENTIRE exhibition surface!)
      const isFlat = Boolean(prefersReducedMotion) || flatReadRef.current;
      const baseTilt = isFlat ? 0 : isMobile ? 24 : 38;
      const dynamicPitch = isFlat ? 0 : Math.min(9, Math.abs(s.velocity) * 0.24);
      const targetTilt = baseTilt + dynamicPitch;
      const targetZ = isFlat ? 0 : isMobile ? -80 : -145 - dynamicPitch * 11;
      const targetYaw = isFlat ? 0 : Math.sin(jSample.pan * Math.PI * 2) * 3.5;

      currentTilt = lerp(currentTilt, targetTilt, 0.09);
      currentZ = lerp(currentZ, targetZ, 0.09);
      currentYaw = lerp(currentYaw, targetYaw, 0.07);

      // Apply SINGLE unified 3D camera transform to the ENTIRE page (headings, text, media, graph, links)
      rig.style.transform = `translate3d(0, 0, ${currentZ.toFixed(1)}px) rotateX(${currentTilt.toFixed(2)}deg) rotateY(${currentYaw.toFixed(2)}deg)`;
      const travelY = vh * 0.16 - s.current;
      plane.style.transform = `translate3d(0, ${travelY.toFixed(1)}px, 0)`;

      // Update top hairline progress bar
      if (progressBarRef.current) {
        progressBarRef.current.style.width = `${(journeyNorm * 100).toFixed(2)}%`;
      }

      // Draw synchronized perspective horizon grid behind the tilted page
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      ctx.save();
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      ctx.clearRect(0, 0, vw, vh);

      const activePal = sampleSectionPalette(floatPos);
      const horizonY = vh * 0.16;

      // Ambient horizon radial glow
      const glow = ctx.createRadialGradient(vw / 2, horizonY, 20, vw / 2, horizonY, vw * 0.72);
      glow.addColorStop(0, rgbCss(activePal.accent, 0.22));
      glow.addColorStop(0.5, rgbCss(activePal.bg, 0.12));
      glow.addColorStop(1, 'rgba(0,0,0,0)');
      ctx.fillStyle = glow;
      ctx.fillRect(0, 0, vw, vh);

      if (!isFlat) {
        ctx.strokeStyle = rgbCss(activePal.accent, 0.18);
        ctx.lineWidth = 1;

        // Radiating perspective rays from vanishing point
        for (let i = -8; i <= 8; i++) {
          ctx.beginPath();
          ctx.moveTo(vw / 2, horizonY);
          ctx.lineTo(vw / 2 + i * (vw / 6), vh);
          ctx.stroke();
        }

        // Moving horizontal depth lines synchronized to exact scroll position
        const phase = ((s.current * 0.004) % 1 + 1) % 1;
        for (let r = 0; r < 14; r++) {
          const depth = (r + (1 - phase)) / 14;
          const yNorm = Math.pow(depth, 2.3);
          const y = horizonY + yNorm * (vh - horizonY);
          ctx.globalAlpha = 0.08 + yNorm * 0.5;
          ctx.beginPath();
          ctx.moveTo(0, y);
          ctx.lineTo(vw, y);
          ctx.stroke();
        }
        ctx.globalAlpha = 1;
      }

      ctx.restore();

      const nextIdx = Math.max(0, Math.min(Math.max(0, expoProjects.length - 1), Math.round(floatPos)));
      if (nextIdx !== lastIdx) {
        lastIdx = nextIdx;
        setActiveIndex(nextIdx);
      }
      if (Math.abs(floatPos - lastFloat) > 0.025) {
        lastFloat = floatPos;
        setSectionFloat(floatPos);
      }
    };

    rafId = requestAnimationFrame(tick);

    return () => {
      cancelAnimationFrame(rafId);
      ro.disconnect();
      viewport.removeEventListener('wheel', onWheel);
      viewport.removeEventListener('touchstart', onTouchStart);
      viewport.removeEventListener('touchmove', onTouchMove);
    };
  }, [open, expoProjects.length, prefersReducedMotion]);

  const jumpToChapter = useCallback((idx: number) => {
    const offset = chapterOffsetsRef.current[idx];
    if (offset !== undefined) {
      scrollRef.current.target = Math.max(0, Math.min(scrollRef.current.maxScroll, offset - 32));
    }
  }, []);

  return (
    <AnimatePresence>
      {open && (
        <motion.div
          key="expo-unified-3d-world"
          initial={prefersReducedMotion ? { opacity: 1 } : { opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          transition={{ duration: prefersReducedMotion ? 0 : 0.25 }}
          role="dialog"
          aria-modal="true"
          aria-label={`${brandName} 3D Exhibition World`}
          className="fixed inset-0 z-[9999] text-white overflow-hidden select-none transition-colors duration-300"
          style={{ backgroundColor: bgCss }}
        >
          {/* Synchronized Perspective Horizon Grid Canvas */}
          <canvas
            ref={horizonCanvasRef}
            aria-hidden="true"
            className="pointer-events-none fixed inset-0 w-full h-full z-0"
          />

          {/* Minimal Top Edge HUD */}
          <header className="fixed top-0 left-0 right-0 z-40 h-14 px-4 sm:px-6 bg-black/35 backdrop-blur-md border-b border-white/12 flex items-center justify-between gap-4">
            <div className="flex items-center gap-3 min-w-0">
              <button
                type="button"
                onClick={() => {
                  scrollRef.current.target = 0;
                }}
                className="font-display font-semibold text-xs sm:text-sm tracking-[0.2em] uppercase text-white cursor-pointer whitespace-nowrap"
              >
                {brandName}
              </button>
              <span className="text-white/25 hidden sm:inline">/</span>
              <span
                className="font-mono text-[10px] tracking-[0.18em] uppercase hidden sm:inline truncate"
                style={{ color: accentCss }}
              >
                {expoProjects[activeIndex]
                  ? `${String(activeIndex + 1).padStart(2, '0')} — ${expoProjects[activeIndex].name}`
                  : settings.title}
              </span>
            </div>

            <div className="flex items-center gap-2 shrink-0">
              {!prefersReducedMotion && (
                <button
                  type="button"
                  onClick={() => setFlatRead((f) => !f)}
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full border border-white/20 bg-white/10 hover:bg-white/20 font-mono text-[10px] uppercase tracking-wider text-white cursor-pointer"
                >
                  <Compass className="w-3.5 h-3.5" />
                  <span className="hidden sm:inline">{flatRead ? '3D Tilt' : 'Flat Read'}</span>
                </button>
              )}
              <button
                type="button"
                onClick={onExit}
                className="inline-flex items-center gap-1.5 px-4 py-1.5 rounded-full bg-white hover:bg-slate-100 text-[#071024] font-mono text-[11px] font-bold uppercase tracking-wider cursor-pointer shadow-lg"
              >
                <ArrowLeft className="w-3.5 h-3.5" />
                <span>{settings.comeBackLabel || 'Come Back'}</span>
              </button>
            </div>

            <div className="absolute bottom-0 left-0 right-0 h-[2px] bg-white/10">
              <div
                ref={progressBarRef}
                className="h-full"
                style={{ width: '0%', backgroundColor: accentCss }}
              />
            </div>
          </header>

          {/* FULL-VIEWPORT 3D PERSPECTIVE CONTAINER */}
          <div
            ref={viewportRef}
            className="relative z-10 w-full h-full overflow-hidden touch-none flex justify-center"
            style={{
              perspective: '980px',
              perspectiveOrigin: '50% 22%',
            }}
          >
            {/* SHARED 3D CAMERA RIG (tilts the ENTIRE page surface together!) */}
            <div
              ref={rigRef}
              className="relative w-full h-full flex justify-center will-change-transform"
              style={{
                transformStyle: 'preserve-3d',
                transformOrigin: '50% 24%',
              }}
            >
              {/* CONTINUOUS 3D EXHIBITION SURFACE */}
              <div
                ref={planeRef}
                className="relative w-full max-w-[1060px] px-5 sm:px-10 pt-10 pb-[60svh] will-change-transform"
                style={{
                  transformStyle: 'preserve-3d',
                  background: `linear-gradient(180deg, rgba(6,12,30,0.82) 0%, ${rgbCss(palette.bg, 0.9)} 50%, rgba(4,8,18,0.94) 100%)`,
                  borderLeft: `1px solid ${rgbCss(palette.accent, 0.45)}`,
                  borderRight: `1px solid ${rgbCss(palette.accent, 0.45)}`,
                  boxShadow: `0 0 140px ${rgbCss(palette.accent, 0.22)}, inset 0 0 90px ${rgbCss(palette.accent, 0.08)}`,
                }}
              >
                {/* Opening Masthead printed directly on the tilted 3D plane */}
                <section className="py-16 sm:py-24 border-b border-white/15 text-center space-y-5">
                  <div
                    className="font-mono text-[11px] tracking-[0.28em] uppercase"
                    style={{ color: accentCss }}
                  >
                    {settings.eyebrow}
                  </div>
                  <h1 className="font-display font-semibold text-5xl sm:text-7xl text-white tracking-wide leading-[1.02]">
                    {settings.title}
                  </h1>
                  <p className="text-slate-300 text-base sm:text-xl max-w-2xl mx-auto leading-relaxed">
                    {settings.subtitle}
                  </p>
                  <p className="font-mono text-[10px] uppercase tracking-[0.24em] text-white/60 pt-2">
                    Scroll · W/S · Click any graph node ↓
                  </p>
                </section>

                {/* SPATIAL GRAPH EMBEDDED DIRECTLY ON THE 3D EXHIBITION SURFACE */}
                <section className="py-12 border-b border-white/15">
                  <div className="flex items-center justify-between mb-4 font-mono text-[10px] uppercase tracking-[0.2em]">
                    <span style={{ color: accentCss }}>Connected Project Constellation</span>
                    <span className="text-white/50">{payload.nodes.length} Nodes · {payload.edges.length} Links</span>
                  </div>

                  <div className="relative w-full aspect-[16/7] rounded-2xl border border-white/15 bg-black/35 overflow-hidden">
                    <svg viewBox="0 0 1000 420" className="w-full h-full">
                      {payload.edges.map((e, i) => {
                        const a = payload.nodes.find((n) => n.id === e.source);
                        const b = payload.nodes.find((n) => n.id === e.target);
                        if (!a || !b) return null;
                        const ax = 500 + a.nx * 420;
                        const ay = 210 + a.ny * 165;
                        const bx = 500 + b.nx * 420;
                        const by = 210 + b.ny * 165;
                        const active =
                          (a.role === 'update' && a.sectionIndex === activeIndex) ||
                          (b.role === 'update' && b.sectionIndex === activeIndex);
                        return (
                          <line
                            key={i}
                            x1={ax}
                            y1={ay}
                            x2={bx}
                            y2={by}
                            stroke={active ? accentCss : 'rgba(148,163,184,0.28)'}
                            strokeWidth={active ? 2 : 1}
                          />
                        );
                      })}
                      {payload.nodes.map((node) => {
                        const x = 500 + node.nx * 420;
                        const y = 210 + node.ny * 165;
                        const isActive = node.role === 'update' && node.sectionIndex === activeIndex;
                        return (
                          <g
                            key={node.id}
                            onClick={() => {
                              if (node.role === 'update' && node.sectionIndex >= 0) {
                                jumpToChapter(node.sectionIndex);
                              }
                            }}
                            className={node.role === 'update' ? 'cursor-pointer' : ''}
                          >
                            {node.shape === 'square' ? (
                              <rect
                                x={x - 7}
                                y={y - 7}
                                width={14}
                                height={14}
                                fill="#071122"
                                stroke={rgbCss(node.accent)}
                                strokeWidth={1.6}
                              />
                            ) : node.shape === 'ring' ? (
                              <circle
                                cx={x}
                                cy={y}
                                r={5}
                                fill="none"
                                stroke="rgba(148,163,184,0.7)"
                                strokeWidth={1.4}
                              />
                            ) : (
                              <circle
                                cx={x}
                                cy={y}
                                r={isActive ? 13 : 9}
                                fill={isActive ? accentCss : rgbCss(node.accent)}
                                stroke="#ffffff"
                                strokeWidth={isActive ? 2.5 : 0}
                              />
                            )}
                            {node.role !== 'concept' && (
                              <text
                                x={x}
                                y={y + (isActive ? 25 : 21)}
                                textAnchor="middle"
                                className={`font-mono ${
                                  isActive
                                    ? 'fill-white text-[12px] font-bold'
                                    : 'fill-slate-300 text-[10px]'
                                }`}
                              >
                                {node.label.length > 20 ? `${node.label.slice(0, 18)}…` : node.label}
                              </text>
                            )}
                          </g>
                        );
                      })}
                    </svg>
                  </div>
                </section>

                {/* ALL PROJECT CHAPTERS PRINTED ON THE SAME TILTED 3D SURFACE */}
                {expoProjects.map((project, idx) => {
                  const num = String(idx + 1).padStart(2, '0');
                  const chapterPal = EXPO_PALETTES[idx % EXPO_PALETTES.length];
                  const chapterAccent = rgbCss(chapterPal.accent);
                  const isAlt = idx % 2 === 1;

                  return (
                    <article
                      key={project.id}
                      data-3d-chapter={project.id}
                      className="mt-28 pt-12 pb-16 border-b border-white/15 space-y-8 select-text"
                      style={{ transformStyle: 'preserve-3d' }}
                    >
                      <header className="space-y-3">
                        <div className="flex flex-wrap items-center gap-3 font-mono text-[11px] uppercase tracking-[0.22em]">
                          <span style={{ color: chapterAccent }} className="font-bold">
                            CHAPTER {num} {'//'} {project.category}
                          </span>
                          <span className="px-2 py-0.5 rounded border border-white/20 bg-white/5 text-[10px]">
                            {project.status}
                          </span>
                        </div>
                        <h2 className="font-display font-semibold text-4xl sm:text-6xl text-white leading-[1.04]">
                          {project.name}
                        </h2>
                        <p className="text-slate-200 text-lg sm:text-2xl max-w-3xl leading-relaxed">
                          {project.tagline}
                        </p>
                      </header>

                      <div className="grid grid-cols-1 md:grid-cols-12 gap-8 items-start">
                        <div
                          className={`md:col-span-7 relative rounded-2xl overflow-hidden border bg-black/50 aspect-[16/10] shadow-2xl ${
                            isAlt ? 'md:order-2' : ''
                          }`}
                          style={{ borderColor: rgbCss(chapterPal.accent, 0.45) }}
                        >
                          {project.videoUrl ? (
                            <video
                              src={project.videoUrl}
                              controls
                              playsInline
                              poster={project.coverImage}
                              className="w-full h-full object-cover bg-black"
                            />
                          ) : project.coverImage ? (
                            /* eslint-disable-next-line @next/next/no-img-element */
                            <img
                              src={project.coverImage}
                              alt={project.name}
                              className="w-full h-full object-cover"
                            />
                          ) : (
                            <div className="w-full h-full flex items-center justify-center font-mono text-xs text-white/40">
                              NO VISUAL ATTACHED
                            </div>
                          )}
                        </div>

                        <div className={`md:col-span-5 space-y-4 ${isAlt ? 'md:order-1' : ''}`}>
                          <p className="text-sm sm:text-base text-slate-300 leading-relaxed">
                            {project.description}
                          </p>
                          {project.problemStatement && (
                            <div className="pt-3 border-t border-white/10 space-y-1">
                              <span
                                className="font-mono text-[10px] uppercase tracking-[0.2em] block"
                                style={{ color: chapterAccent }}
                              >
                                Problem
                              </span>
                              <p className="text-xs sm:text-sm text-slate-300">{project.problemStatement}</p>
                            </div>
                          )}
                          {project.architecture && (
                            <div className="pt-3 border-t border-white/10 space-y-1">
                              <span
                                className="font-mono text-[10px] uppercase tracking-[0.2em] block"
                                style={{ color: chapterAccent }}
                              >
                                Architecture
                              </span>
                              <p className="text-xs sm:text-sm text-slate-300">{project.architecture}</p>
                            </div>
                          )}
                        </div>
                      </div>

                      <div className="flex flex-wrap items-center justify-between gap-4 pt-2">
                        <div className="flex flex-wrap gap-2">
                          {project.metrics?.slice(0, 3).map((m, mi) => (
                            <div
                              key={mi}
                              className="px-3 py-1.5 rounded-lg border bg-black/40 font-mono"
                              style={{ borderColor: rgbCss(chapterPal.accent, 0.35) }}
                            >
                              <span className="text-[9px] uppercase text-white/50 block">
                                {m.label}
                              </span>
                              <span className="text-sm font-bold tabular-nums" style={{ color: chapterAccent }}>
                                {m.value}
                              </span>
                            </div>
                          ))}
                          {project.tags.slice(0, 6).map((tag) => (
                            <span
                              key={tag}
                              className="self-center px-2.5 py-1 rounded-full border border-white/15 bg-white/5 font-mono text-[10px] text-slate-200"
                            >
                              {tag}
                            </span>
                          ))}
                        </div>

                        <div className="flex items-center gap-2 font-mono text-xs">
                          {project.githubUrl && (
                            <a
                              href={project.githubUrl}
                              target="_blank"
                              rel="noopener noreferrer"
                              className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg border border-white/20 bg-white/5 hover:bg-white/12 text-white"
                            >
                              <GithubIcon className="w-3.5 h-3.5" />
                              GitHub
                            </a>
                          )}
                          {project.docsUrl && (
                            <a
                              href={project.docsUrl}
                              target="_blank"
                              rel="noopener noreferrer"
                              className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg border border-white/20 bg-white/5 hover:bg-white/12 text-white"
                            >
                              <FileText className="w-3.5 h-3.5" />
                              Docs
                            </a>
                          )}
                          {project.liveUrl && (
                            <a
                              href={project.liveUrl}
                              target="_blank"
                              rel="noopener noreferrer"
                              className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg bg-white text-[#071024] font-bold hover:bg-slate-100"
                            >
                              Live Demo
                              <ArrowUpRight className="w-3.5 h-3.5" />
                            </a>
                          )}
                        </div>
                      </div>
                    </article>
                  );
                })}

                {/* Closing Stage on the same 3D surface */}
                <footer className="mt-32 py-24 text-center space-y-6">
                  <div
                    className="font-mono text-[10px] tracking-[0.26em] uppercase"
                    style={{ color: accentCss }}
                  >
                    {brandName} {'//'} END OF 3D EXHIBITION
                  </div>
                  <h2 className="font-display font-semibold text-4xl sm:text-6xl text-white">
                    {settings.closingHeading || 'End of Exhibition'}
                  </h2>
                  <p className="text-slate-300 text-sm sm:text-lg max-w-lg mx-auto">
                    {settings.closingText}
                  </p>
                  <button
                    type="button"
                    onClick={onExit}
                    className="inline-flex items-center gap-2 px-8 py-4 rounded-full bg-white hover:bg-slate-100 text-[#071024] font-mono text-xs font-bold uppercase tracking-[0.2em] cursor-pointer shadow-2xl"
                  >
                    <ArrowLeft className="w-4 h-4" />
                    <span>{settings.comeBackLabel || 'Come Back'}</span>
                  </button>
                </footer>
              </div>
            </div>
          </div>

          {/* Minimal Floating Bottom Chapter Dots */}
          {settings.showNavigation && expoProjects.length > 0 && (
            <nav
              aria-label="Jump to project chapter"
              className="fixed bottom-5 left-1/2 -translate-x-1/2 z-30 flex items-center gap-2 px-3 py-2 rounded-full border border-white/15 bg-black/45 backdrop-blur-md"
            >
              {expoProjects.map((p, idx) => (
                <button
                  key={p.id}
                  type="button"
                  onClick={() => jumpToChapter(idx)}
                  title={`${String(idx + 1).padStart(2, '0')} — ${p.name}`}
                  aria-label={`Jump to ${p.name}`}
                  className="h-2 rounded-full transition-all cursor-pointer"
                  style={{
                    width: activeIndex === idx ? 26 : 8,
                    backgroundColor: activeIndex === idx ? accentCss : 'rgba(255,255,255,0.35)',
                  }}
                />
              ))}
            </nav>
          )}
        </motion.div>
      )}
    </AnimatePresence>
  );
}

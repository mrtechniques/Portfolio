'use client';

import React, { useState, useRef, useMemo } from 'react';
import { motion, useReducedMotion } from 'framer-motion';
import { ArrowDownRight, RotateCcw, Minus, Plus } from 'lucide-react';

interface SonyCameraHeroProps {
  brandName: string;
  quote: string;
  heroBgUrl?: string;
  logoUrl?: string;
}

const ISO_STOPS = [50, 100, 200, 400, 800, 1600, 3200, 6400, 12800] as const;
const APERTURE_STOPS = [1.4, 1.8, 2.0, 2.8, 4.0, 5.6, 8.0, 11, 16, 22] as const;
const SHUTTER_STOPS = [
  { label: '1/8000s', sec: 1 / 8000 },
  { label: '1/4000s', sec: 1 / 4000 },
  { label: '1/2000s', sec: 1 / 2000 },
  { label: '1/1000s', sec: 1 / 1000 },
  { label: '1/500s', sec: 1 / 500 },
  { label: '1/250s', sec: 1 / 250 },
  { label: '1/125s', sec: 1 / 125 },
  { label: '1/60s', sec: 1 / 60 },
  { label: '1/30s', sec: 1 / 30 },
  { label: '1/15s', sec: 1 / 15 },
  { label: '1/8s', sec: 1 / 8 },
  { label: '1/4s', sec: 1 / 4 },
  { label: '1/2s', sec: 1 / 2 },
  { label: '1s', sec: 1 },
  { label: '2s', sec: 2 },
  { label: '4s', sec: 4 },
  { label: '8s', sec: 8 },
  { label: '15s', sec: 15 },
  { label: '30s', sec: 30 },
] as const;

const DEFAULT_ISO_IDX = 1; // ISO 100
const DEFAULT_APERTURE_IDX = 3; // f/2.8
const DEFAULT_SHUTTER_IDX = 5; // 1/250s

interface RotaryDialProps {
  label: string;
  valueLabel: string;
  index: number;
  maxIndex: number;
  onChange: (nextIndex: number) => void;
  subLabel?: string;
}

function RotaryDial({
  label,
  valueLabel,
  index,
  maxIndex,
  onChange,
  subLabel,
}: RotaryDialProps) {
  const dragStartRef = useRef<{ x: number; idx: number } | null>(null);
  const [isDragging, setIsDragging] = useState(false);
  const rotationDeg = (index / Math.max(1, maxIndex)) * 270 - 135;

  const clampIdx = (n: number) => Math.max(0, Math.min(maxIndex, n));

  const handlePointerDown = (e: React.PointerEvent<HTMLDivElement>) => {
    dragStartRef.current = { x: e.clientX, idx: index };
    setIsDragging(true);
    e.currentTarget.setPointerCapture(e.pointerId);
  };

  const handlePointerMove = (e: React.PointerEvent<HTMLDivElement>) => {
    if (!dragStartRef.current) return;
    const dx = e.clientX - dragStartRef.current.x;
    const stepDelta = Math.round(dx / 18);
    const next = clampIdx(dragStartRef.current.idx + stepDelta);
    if (next !== index) {
      onChange(next);
    }
  };

  const handlePointerUp = (e: React.PointerEvent<HTMLDivElement>) => {
    dragStartRef.current = null;
    setIsDragging(false);
    try {
      e.currentTarget.releasePointerCapture(e.pointerId);
    } catch {
      // ignore if already released
    }
  };

  const handleKeyDown = (e: React.KeyboardEvent<HTMLDivElement>) => {
    if (e.key === 'ArrowRight' || e.key === 'ArrowUp') {
      e.preventDefault();
      onChange(clampIdx(index + 1));
    } else if (e.key === 'ArrowLeft' || e.key === 'ArrowDown') {
      e.preventDefault();
      onChange(clampIdx(index - 1));
    } else if (e.key === 'Home') {
      e.preventDefault();
      onChange(0);
    } else if (e.key === 'End') {
      e.preventDefault();
      onChange(maxIndex);
    }
  };

  return (
    <div className="flex flex-col items-center gap-2 min-w-0">
      <span className="text-[10px] tracking-[0.22em] uppercase text-zinc-400">
        {label}
      </span>

      <div className="flex items-center gap-2">
        <button
          type="button"
          onClick={() => onChange(clampIdx(index - 1))}
          disabled={index <= 0}
          aria-label={`Decrease ${label}`}
          className="w-7 h-7 rounded-full border border-white/15 bg-black/45 hover:bg-white/12 disabled:opacity-30 flex items-center justify-center text-zinc-200 transition-colors cursor-pointer"
        >
          <Minus className="w-3 h-3" />
        </button>

        {/* Interactive Rotary Knurled Dial */}
        <div
          role="slider"
          tabIndex={0}
          aria-label={label}
          aria-valuemin={0}
          aria-valuemax={maxIndex}
          aria-valuenow={index}
          aria-valuetext={valueLabel}
          onPointerDown={handlePointerDown}
          onPointerMove={handlePointerMove}
          onPointerUp={handlePointerUp}
          onPointerCancel={handlePointerUp}
          onKeyDown={handleKeyDown}
          className="relative w-12 h-12 sm:w-14 sm:h-14 rounded-full border border-white/25 bg-gradient-to-b from-zinc-700/80 via-zinc-900 to-black shadow-[inset_0_2px_4px_rgba(255,255,255,0.14),0_6px_16px_rgba(0,0,0,0.6)] cursor-ew-resize touch-none select-none flex items-center justify-center focus:outline-none focus-visible:ring-1 focus-visible:ring-amber-400"
          style={{
            transform: `rotate(${rotationDeg}deg)`,
            transition: isDragging ? 'none' : 'transform 160ms ease-out',
          }}
        >
          {/* Knurled tick marks ring */}
          <span className="absolute inset-[3px] rounded-full border border-dashed border-white/25 pointer-events-none" />
          {/* Sony orange/amber indicator notch */}
          <span className="absolute top-1.5 left-1/2 -translate-x-1/2 w-[3px] h-2.5 rounded-full bg-amber-400 shadow-[0_0_6px_rgba(251,191,36,0.75)] pointer-events-none" />
        </div>

        <button
          type="button"
          onClick={() => onChange(clampIdx(index + 1))}
          disabled={index >= maxIndex}
          aria-label={`Increase ${label}`}
          className="w-7 h-7 rounded-full border border-white/15 bg-black/45 hover:bg-white/12 disabled:opacity-30 flex items-center justify-center text-zinc-200 transition-colors cursor-pointer"
        >
          <Plus className="w-3 h-3" />
        </button>
      </div>

      <div className="text-center leading-tight">
        <div className="text-xs sm:text-sm font-semibold text-white tabular-nums tracking-wider">
          {valueLabel}
        </div>
        {subLabel && (
          <div className="text-[9px] text-zinc-400 tracking-wider uppercase mt-0.5">
            {subLabel}
          </div>
        )}
      </div>
    </div>
  );
}

export default function SonyCameraHero({
  brandName,
  quote,
  heroBgUrl,
  logoUrl,
}: SonyCameraHeroProps) {
  const [isoIdx, setIsoIdx] = useState(DEFAULT_ISO_IDX);
  const [apertureIdx, setApertureIdx] = useState(DEFAULT_APERTURE_IDX);
  const [shutterIdx, setShutterIdx] = useState(DEFAULT_SHUTTER_IDX);
  const prefersReducedMotion = useReducedMotion();

  const iso = ISO_STOPS[isoIdx];
  const aperture = APERTURE_STOPS[apertureIdx];
  const shutter = SHUTTER_STOPS[shutterIdx];

  const isDefault =
    isoIdx === DEFAULT_ISO_IDX &&
    apertureIdx === DEFAULT_APERTURE_IDX &&
    shutterIdx === DEFAULT_SHUTTER_IDX;

  // Real-time exposure simulation math relative to ISO 100 | f/2.8 | 1/250s
  const sim = useMemo(() => {
    const isoEV = Math.log2(iso / 100);
    const apertureEV = Math.log2((2.8 * 2.8) / (aperture * aperture));
    const shutterEV = Math.log2(shutter.sec / (1 / 250));
    const totalEV = isoEV + apertureEV + shutterEV;

    // Smooth perceptual response so extreme stops remain readable
    const brightness = Math.max(0.22, Math.min(2.35, Math.pow(1.14, totalEV)));
    const contrast = Math.max(0.86, 1.04 - Math.max(0, isoIdx - 4) * 0.032);

    // Grain ramps gently at higher ISOs
    const grainOpacity = Math.max(0, (isoIdx / (ISO_STOPS.length - 1)) ** 1.65 * 0.56);

    // Aperture shallow DOF blur (strongest at f/1.4, razor sharp at f/8+)
    const dofFactor = Math.max(0, 1 - apertureIdx / 6.2);
    const dofBlurPx = dofFactor * 11;

    // Shutter motion blur simulation (visible starting around 1/30s and slower)
    const slowShutterFactor =
      shutter.sec <= 1 / 60
        ? 0
        : Math.min(1, (Math.log2(shutter.sec / (1 / 60))) / Math.log2(30 / (1 / 60)));
    const motionShiftPx = slowShutterFactor * 14;
    const motionOpacity = slowShutterFactor * 0.36;

    return {
      totalEV,
      brightness,
      contrast,
      grainOpacity,
      dofBlurPx,
      motionShiftPx,
      motionOpacity,
      evDisplay: `${totalEV >= 0 ? '+' : ''}${totalEV.toFixed(1)} EV`,
      apertureDisplay: `F${aperture % 1 === 0 ? aperture.toFixed(0) : aperture.toFixed(1)}`,
    };
  }, [iso, isoIdx, aperture, apertureIdx, shutter]);

  const handleReset = () => {
    setIsoIdx(DEFAULT_ISO_IDX);
    setApertureIdx(DEFAULT_APERTURE_IDX);
    setShutterIdx(DEFAULT_SHUTTER_IDX);
  };

  return (
    <section className="relative overflow-hidden pt-24 sm:pt-32 pb-10 sm:pb-14 bg-[#08080b]">
      {/* Interactive Camera Preview Background Layers */}
      {heroBgUrl && (
        <div className="absolute inset-0 pointer-events-none select-none overflow-hidden">
          {/* Base exposure-adjusted photograph */}
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img
            src={heroBgUrl}
            alt=""
            aria-hidden="true"
            className="absolute inset-0 w-full h-full object-cover object-center scale-[1.02] will-change-[filter]"
            style={{
              filter: `brightness(${sim.brightness.toFixed(3)}) contrast(${sim.contrast.toFixed(3)})`,
              transition: prefersReducedMotion ? 'none' : 'filter 180ms ease-out',
            }}
          />

          {/* Simulated Shallow Depth-of-Field Bokeh Layer (Aperture) */}
          {sim.dofBlurPx > 0.25 && (
            /* eslint-disable-next-line @next/next/no-img-element */
            <img
              src={heroBgUrl}
              alt=""
              aria-hidden="true"
              className="absolute inset-0 w-full h-full object-cover object-center scale-[1.04]"
              style={{
                filter: `brightness(${sim.brightness.toFixed(3)}) contrast(${sim.contrast.toFixed(3)}) blur(${sim.dofBlurPx.toFixed(1)}px)`,
                maskImage: 'radial-gradient(ellipse 46% 54% at 50% 42%, transparent 28%, black 80%)',
                WebkitMaskImage:
                  'radial-gradient(ellipse 46% 54% at 50% 42%, transparent 28%, black 80%)',
                transition: prefersReducedMotion ? 'none' : 'filter 200ms ease-out',
              }}
            />
          )}

          {/* Subtle Slow-Shutter Motion Blur Ghost Layer */}
          {!prefersReducedMotion && sim.motionOpacity > 0.01 && (
            <>
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img
                src={heroBgUrl}
                alt=""
                aria-hidden="true"
                className="absolute inset-0 w-full h-full object-cover object-center scale-[1.03]"
                style={{
                  opacity: sim.motionOpacity,
                  transform: `translate3d(${sim.motionShiftPx.toFixed(1)}px, 0, 0) scale(1.03)`,
                  filter: `brightness(${sim.brightness.toFixed(3)}) blur(${(sim.motionShiftPx * 0.22).toFixed(1)}px)`,
                  mixBlendMode: 'screen',
                  transition: 'opacity 200ms ease-out, transform 200ms ease-out',
                }}
              />
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img
                src={heroBgUrl}
                alt=""
                aria-hidden="true"
                className="absolute inset-0 w-full h-full object-cover object-center scale-[1.03]"
                style={{
                  opacity: sim.motionOpacity * 0.7,
                  transform: `translate3d(-${(sim.motionShiftPx * 0.85).toFixed(1)}px, 0, 0) scale(1.03)`,
                  filter: `brightness(${sim.brightness.toFixed(3)}) blur(${(sim.motionShiftPx * 0.2).toFixed(1)}px)`,
                  transition: 'opacity 200ms ease-out, transform 200ms ease-out',
                }}
              />
            </>
          )}

          {/* Digital ISO Sensor Grain Overlay */}
          {sim.grainOpacity > 0.01 && (
            <div
              aria-hidden="true"
              className="absolute inset-0 mix-blend-overlay"
              style={{
                opacity: sim.grainOpacity,
                backgroundImage:
                  "url(\"data:image/svg+xml,%3Csvg viewBox='0 0 180 180' xmlns='http://www.w3.org/2000/svg'%3E%3Cfilter id='n'%3E%3CfeTurbulence type='fractalNoise' baseFrequency='1.15' numOctaves='2' stitchTiles='stitch'/%3E%3C/filter%3E%3Crect width='100%25' height='100%25' filter='url(%23n)'/%3E%3C/svg%3E\")",
                backgroundSize: '180px 180px',
                transition: prefersReducedMotion ? 'none' : 'opacity 180ms ease-out',
              }}
            />
          )}

          <div className="hero-bg-overlay absolute inset-0" />
        </div>
      )}

      {/* Hero Content */}
      <div className="hero-bg-content relative z-10 max-w-5xl mx-auto px-5 sm:px-8 w-full text-center">
        <motion.div
          initial={prefersReducedMotion ? false : { opacity: 0, y: 20 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true }}
          transition={{ duration: 0.65, ease: [0.22, 1, 0.36, 1] }}
          className="space-y-6 sm:space-y-7"
        >
          {logoUrl && (
            /* eslint-disable-next-line @next/next/no-img-element */
            <img
              src={logoUrl}
              alt={`${brandName} logo`}
              className="brand-logo-mark h-14 w-14 sm:h-16 sm:w-16 mx-auto object-contain opacity-95"
            />
          )}

          <h1 className="font-display font-normal text-5xl sm:text-7xl lg:text-[5.75rem] tracking-[0.06em] text-[#f4f1ea] leading-[0.98] uppercase">
            {brandName}
          </h1>

          <p className="font-serif-editorial italic text-xl sm:text-2xl text-[#f4f1ea]/75 max-w-xl mx-auto leading-relaxed">
            {quote}
          </p>

          <div className="flex flex-wrap items-center justify-center gap-6 sm:gap-8 pt-1">
            <a href="#photography" className="btn-editorial-primary group">
              <span>Photography</span>
              <ArrowDownRight className="w-3.5 h-3.5 transition-transform duration-300 group-hover:translate-x-0.5 group-hover:translate-y-0.5" />
            </a>
            <a href="#videography" className="btn-editorial-link">
              <span>Videography</span>
            </a>
          </div>
        </motion.div>

        {/* Compact Sony Alpha-Inspired Interactive Exposure Panel */}
        <div
          aria-label="Interactive camera exposure controls"
          className="sony-camera-panel mt-12 sm:mt-16 max-w-2xl mx-auto rounded-2xl border border-white/14 bg-[#0a0a0e]/74 backdrop-blur-xl px-4 py-4 sm:px-6 sm:py-5 shadow-[0_18px_48px_rgba(0,0,0,0.45)]"
        >
          {/* Compact Top Readout Strip */}
          <div className="flex flex-wrap items-center justify-between gap-2 pb-4 mb-4 border-b border-white/[0.08] text-[11px] tracking-[0.16em] uppercase tabular-nums">
            <div className="flex items-center gap-2 text-zinc-200 font-medium">
              <span className="w-1.5 h-1.5 rounded-full bg-amber-400" />
              <span>
                ISO {iso} <span className="text-zinc-600 px-1">|</span> {sim.apertureDisplay}{' '}
                <span className="text-zinc-600 px-1">|</span> {shutter.label}
              </span>
            </div>

            <div className="flex items-center gap-3">
              <span
                className={`text-[10px] font-semibold ${
                  Math.abs(sim.totalEV) < 0.25 ? 'text-emerald-400' : 'text-amber-300'
                }`}
              >
                {sim.evDisplay}
              </span>
              <button
                type="button"
                onClick={handleReset}
                disabled={isDefault}
                className="inline-flex items-center gap-1 text-[10px] tracking-[0.14em] uppercase text-zinc-300 hover:text-white disabled:opacity-35 transition-colors cursor-pointer"
              >
                <RotateCcw className="w-3 h-3" />
                <span>Reset</span>
              </button>
            </div>
          </div>

          {/* Three Interactive Rotary Dials */}
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-5 sm:gap-4 items-center">
            <RotaryDial
              label="ISO"
              valueLabel={`ISO ${iso}`}
              subLabel={isoIdx >= 5 ? 'Higher grain' : 'Cleaner sensor'}
              index={isoIdx}
              maxIndex={ISO_STOPS.length - 1}
              onChange={setIsoIdx}
            />
            <RotaryDial
              label="Aperture"
              valueLabel={sim.apertureDisplay}
              subLabel={aperture <= 2.8 ? 'Shallow DOF' : aperture >= 8 ? 'Deep focus' : 'Balanced'}
              index={apertureIdx}
              maxIndex={APERTURE_STOPS.length - 1}
              onChange={setApertureIdx}
            />
            <RotaryDial
              label="Shutter"
              valueLabel={shutter.label}
              subLabel={shutter.sec >= 1 / 30 ? 'Motion trail' : 'Crisp stop'}
              index={shutterIdx}
              maxIndex={SHUTTER_STOPS.length - 1}
              onChange={setShutterIdx}
            />
          </div>

          <p className="mt-4 pt-3 border-t border-white/[0.06] text-[10px] tracking-[0.12em] text-zinc-400">
            Simulated exposure preview — drag dials, use arrows, or tap +/- (not RAW sensor processing)
          </p>
        </div>
      </div>
    </section>
  );
}

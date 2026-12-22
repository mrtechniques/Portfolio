'use client';

import React, { useEffect, useRef, useState } from 'react';
import { ExpoGraphNode, ExpoGraphPayload } from './payload';
import { lerp, rgbCss, RgbTuple, sampleJourney } from './journey';

interface CanvasGraphRendererProps {
  payload: ExpoGraphPayload;
  activeSectionFloat: number; // e.g. 0.0 -> 1.45 continuously tied to scrollY
  accentColor: RgbTuple;
  reducedMotion: boolean;
  onSelectProject: (projectId: string) => void;
  className?: string;
}

interface PositionedLabel {
  id: string;
  label: string;
  role: ExpoGraphNode['role'];
  projectId?: string;
  x: number;
  y: number;
  opacity: number;
  isActive: boolean;
  accent: RgbTuple;
}

/**
 * Clean-room Canvas2D implementation mirroring Shopify's BackendSlot fallback
 * and GraphLabels-ChZjhlUn.js pattern:
 * - High-DPI instanced-style marks (circle, square, ring, aspect-fitted image + 1.5px hover gap outline)
 * - Tapered linear-gradient edges
 * - Scroll-synchronized journey choreography (unfold -> reveal -> pan -> isolate -> context)
 * - Real accessible DOM label overlays positioned above the canvas
 */
export default function CanvasGraphRenderer({
  payload,
  activeSectionFloat,
  accentColor,
  reducedMotion,
  onSelectProject,
  className = '',
}: CanvasGraphRendererProps) {
  const containerRef = useRef<HTMLDivElement | null>(null);
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const hoveredIdRef = useRef<string | null>(null);
  const [hoveredId, setHoveredId] = useState<string | null>(null);
  const [domLabels, setDomLabels] = useState<PositionedLabel[]>([]);

  const sectionFloatRef = useRef(activeSectionFloat);
  const accentRef = useRef(accentColor);
  useEffect(() => {
    sectionFloatRef.current = activeSectionFloat;
    accentRef.current = accentColor;
  }, [activeSectionFloat, accentColor]);

  useEffect(() => {
    const container = containerRef.current;
    const canvas = canvasRef.current;
    if (!container || !canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    // Preload thumbnails safely
    const thumbCache = new Map<string, HTMLImageElement>();
    payload.nodes.forEach((node) => {
      if (node.thumbnailUrl && !thumbCache.has(node.thumbnailUrl)) {
        const img = new Image();
        img.crossOrigin = 'anonymous';
        img.src = node.thumbnailUrl;
        thumbCache.set(node.thumbnailUrl, img);
      }
    });

    const nodeMap = new Map(payload.nodes.map((n) => [n.id, n]));
    let width = container.clientWidth || 400;
    let height = container.clientHeight || 400;
    let dpr = Math.min(window.devicePixelRatio || 1, 2);

    const resize = () => {
      width = container.clientWidth || 400;
      height = container.clientHeight || 400;
      dpr = Math.min(window.devicePixelRatio || 1, 2);
      canvas.width = Math.round(width * dpr);
      canvas.height = Math.round(height * dpr);
    };
    resize();

    const ro = new ResizeObserver(resize);
    ro.observe(container);

    let rafId = 0;
    let lastLabelSync = 0;
    let smoothFloat = sectionFloatRef.current;

    const screenCoords = new Map<string, { x: number; y: number; r: number }>();

    const render = (now: number) => {
      rafId = requestAnimationFrame(render);
      const targetFloat = sectionFloatRef.current;
      smoothFloat = reducedMotion ? targetFloat : lerp(smoothFloat, targetFloat, 0.09);

      const activeIdx = Math.round(smoothFloat);
      const frac = Math.abs(smoothFloat - Math.floor(smoothFloat));
      const journey = sampleJourney(frac);
      const accent = accentRef.current;

      // Focus node to pan softly toward the active project
      const focusNode = payload.nodes.find(
        (n) => n.role === 'update' && n.sectionIndex === activeIdx
      );
      const panX = focusNode ? -focusNode.nx * width * 0.14 * journey.pan : 0;
      const panY = focusNode ? -focusNode.ny * height * 0.14 * journey.pan : 0;

      const cx = width / 2 + panX;
      const cy = height / 2 + panY;
      const spreadX = width * 0.43;
      const spreadY = height * 0.4;

      // Compute current positions
      screenCoords.clear();
      const breath = reducedMotion ? 0 : Math.sin(now * 0.0014) * 3.2;
      payload.nodes.forEach((node, idx) => {
        const isCurrent = node.role === 'update' && node.sectionIndex === activeIdx;
        const driftX = reducedMotion ? 0 : Math.cos(now * 0.0007 + idx) * 2.5;
        const driftY = reducedMotion ? 0 : Math.sin(now * 0.0009 + idx) * 2.5 + breath * 0.3;
        const x = cx + node.nx * spreadX + driftX;
        const y = cy + node.ny * spreadY + driftY;
        const r = node.radius * (isCurrent ? 1.28 : 1) * (hoveredIdRef.current === node.id ? 1.12 : 1);
        screenCoords.set(node.id, { x, y, r });
      });

      const activeHover = hoveredIdRef.current;
      const hoverNeighbors = new Set<string>();
      if (activeHover) {
        hoverNeighbors.add(activeHover);
        payload.edges.forEach((e) => {
          if (e.source === activeHover) hoverNeighbors.add(e.target);
          else if (e.target === activeHover) hoverNeighbors.add(e.source);
        });
      }

      ctx.save();
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      ctx.clearRect(0, 0, width, height);

      // 1. Edges (tapered RGBA gradient lines inspired by edges-D3622bAh.wgsl)
      payload.edges.forEach((edge) => {
        const a = nodeMap.get(edge.source);
        const b = nodeMap.get(edge.target);
        const pa = screenCoords.get(edge.source);
        const pb = screenCoords.get(edge.target);
        if (!a || !b || !pa || !pb) return;

        const isHoveredEdge =
          Boolean(activeHover) && (edge.source === activeHover || edge.target === activeHover);
        const isActiveEdge =
          (a.role === 'update' && a.sectionIndex === activeIdx) ||
          (b.role === 'update' && b.sectionIndex === activeIdx);

        let alpha = edge.type === 'contains' ? 0.32 : 0.16;
        if (activeHover) alpha = isHoveredEdge ? 0.92 : 0.05;
        else if (isActiveEdge) alpha = 0.72 * (0.65 + 0.35 * journey.reveal);

        const grad = ctx.createLinearGradient(pa.x, pa.y, pb.x, pb.y);
        grad.addColorStop(0, rgbCss(isActiveEdge || isHoveredEdge ? accent : a.accent, alpha));
        grad.addColorStop(1, rgbCss(isActiveEdge || isHoveredEdge ? accent : b.accent, alpha * 0.65));

        ctx.strokeStyle = grad;
        ctx.lineWidth = isHoveredEdge || isActiveEdge ? 1.65 : 0.9;
        ctx.beginPath();
        ctx.moveTo(pa.x, pa.y);
        ctx.lineTo(pb.x, pb.y);
        ctx.stroke();
      });

      // 2. Nodes (4 shapes mirroring nodes-Bn_GbK6F.wgsl)
      const nextLabels: PositionedLabel[] = [];
      payload.nodes.forEach((node) => {
        const pos = screenCoords.get(node.id);
        if (!pos) return;

        const isCurrent = node.role === 'update' && node.sectionIndex === activeIdx;
        const isHov = activeHover === node.id;
        const dim = Boolean(activeHover) && !hoverNeighbors.has(node.id);
        const alpha = dim ? 0.18 : isCurrent || isHov ? 1 : node.role === 'concept' ? 0.72 : 0.9;

        ctx.save();
        ctx.globalAlpha = alpha;

        if (node.shape === 'image' && node.thumbnailUrl) {
          const img = thumbCache.get(node.thumbnailUrl);
          const half = pos.r;
          let hw = half;
          let hh = half;
          if (img && img.complete && img.naturalWidth > 0) {
            const aspect = img.naturalWidth / img.naturalHeight;
            if (aspect >= 1) hh = half / aspect;
            else hw = half * aspect;
          }

          // 1.5px outline gap mirroring OUTLINE_GAP in nodes-Bn_GbK6F.wgsl
          const gap = 2.5;
          ctx.strokeStyle = isCurrent || isHov ? rgbCss(accent, 0.95) : rgbCss(node.accent, 0.45);
          ctx.lineWidth = isCurrent || isHov ? 1.8 : 1;
          ctx.strokeRect(pos.x - hw - gap, pos.y - hh - gap, (hw + gap) * 2, (hh + gap) * 2);

          if (img && img.complete && img.naturalWidth > 0) {
            ctx.drawImage(img, pos.x - hw, pos.y - hh, hw * 2, hh * 2);
          } else {
            ctx.fillStyle = '#0f172a';
            ctx.fillRect(pos.x - hw, pos.y - hh, hw * 2, hh * 2);
          }
        } else if (node.shape === 'square') {
          ctx.fillStyle = '#071122';
          ctx.strokeStyle = rgbCss(node.accent, 0.9);
          ctx.lineWidth = 1.6;
          ctx.fillRect(pos.x - pos.r, pos.y - pos.r, pos.r * 2, pos.r * 2);
          ctx.strokeRect(pos.x - pos.r, pos.y - pos.r, pos.r * 2, pos.r * 2);
          ctx.fillStyle = rgbCss(node.accent, 0.85);
          ctx.fillRect(pos.x - pos.r * 0.35, pos.y - pos.r * 0.35, pos.r * 0.7, pos.r * 0.7);
        } else if (node.shape === 'ring') {
          ctx.strokeStyle = rgbCss(isHov ? accent : node.accent, 0.9);
          ctx.lineWidth = 1.5;
          ctx.beginPath();
          ctx.arc(pos.x, pos.y, pos.r, 0, Math.PI * 2);
          ctx.stroke();
        } else {
          ctx.fillStyle = rgbCss(isCurrent ? accent : node.accent, 1);
          ctx.beginPath();
          ctx.arc(pos.x, pos.y, pos.r, 0, Math.PI * 2);
          ctx.fill();
        }

        ctx.restore();

        // Collect DOM overlay labels (updated periodically to avoid React churn)
        if (node.role !== 'concept' || isHov || (activeHover && hoverNeighbors.has(node.id))) {
          nextLabels.push({
            id: node.id,
            label: node.label,
            role: node.role,
            projectId: node.projectId,
            x: pos.x,
            y: pos.y + pos.r + (node.shape === 'image' ? 14 : 12),
            opacity: alpha,
            isActive: isCurrent || isHov,
            accent: isCurrent ? accent : node.accent,
          });
        }
      });

      ctx.restore();

      if (now - lastLabelSync > 55) {
        lastLabelSync = now;
        setDomLabels(nextLabels);
      }
    };

    rafId = requestAnimationFrame(render);

    const findHit = (clientX: number, clientY: number): ExpoGraphNode | null => {
      const rect = canvas.getBoundingClientRect();
      const x = clientX - rect.left;
      const y = clientY - rect.top;
      for (let i = payload.nodes.length - 1; i >= 0; i--) {
        const node = payload.nodes[i];
        const pos = screenCoords.get(node.id);
        if (!pos) continue;
        if (Math.hypot(x - pos.x, y - pos.y) <= Math.max(14, pos.r + 6)) {
          return node;
        }
      }
      return null;
    };

    const onPointerMove = (e: PointerEvent) => {
      const hit = findHit(e.clientX, e.clientY);
      const nextId = hit?.id ?? null;
      if (nextId !== hoveredIdRef.current) {
        hoveredIdRef.current = nextId;
        setHoveredId(nextId);
        canvas.style.cursor = hit?.projectId ? 'pointer' : 'default';
      }
    };

    const onClick = (e: MouseEvent) => {
      const hit = findHit(e.clientX, e.clientY);
      if (hit?.projectId) {
        onSelectProject(hit.projectId);
      }
    };

    canvas.addEventListener('pointermove', onPointerMove);
    canvas.addEventListener('click', onClick);

    return () => {
      cancelAnimationFrame(rafId);
      ro.disconnect();
      canvas.removeEventListener('pointermove', onPointerMove);
      canvas.removeEventListener('click', onClick);
    };
  }, [payload, reducedMotion, onSelectProject]);

  return (
    <div ref={containerRef} className={`relative w-full h-full overflow-hidden ${className}`}>
      <canvas ref={canvasRef} className="block w-full h-full" aria-hidden="true" />

      {/* Crisp Accessible DOM Label Overlay (mirroring GraphLabels-ChZjhlUn.js) */}
      <div className="pointer-events-none absolute inset-0 overflow-hidden">
        {domLabels.map((lbl) => {
          const clickable = Boolean(lbl.projectId);
          const style: React.CSSProperties = {
            left: `${lbl.x.toFixed(1)}px`,
            top: `${lbl.y.toFixed(1)}px`,
            transform: 'translate(-50%, 0)',
            opacity: lbl.opacity,
            color: lbl.isActive ? '#ffffff' : lbl.role === 'section' ? rgbCss(lbl.accent) : 'rgba(226,232,240,0.82)',
          };

          if (clickable) {
            return (
              <button
                key={lbl.id}
                type="button"
                onClick={() => lbl.projectId && onSelectProject(lbl.projectId)}
                style={style}
                className={`pointer-events-auto absolute font-mono whitespace-nowrap px-1.5 py-0.5 rounded text-[10px] transition-colors cursor-pointer ${
                  lbl.isActive ? 'bg-black/65 font-semibold ring-1 ring-white/25' : 'bg-black/35 hover:text-white'
                } ${hoveredId === lbl.id ? 'z-20' : 'z-10'}`}
              >
                {lbl.label.length > 20 ? `${lbl.label.slice(0, 18)}…` : lbl.label}
              </button>
            );
          }

          return (
            <span
              key={lbl.id}
              style={style}
              className="absolute font-mono whitespace-nowrap text-[9.5px] uppercase tracking-wider text-shadow"
            >
              {lbl.label}
            </span>
          );
        })}
      </div>
    </div>
  );
}

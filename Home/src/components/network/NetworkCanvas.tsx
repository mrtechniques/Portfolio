'use client';

import React, { useEffect, useRef } from 'react';
import { GraphDocument, GraphEdge, GraphNode } from '@/types/graph';

interface NetworkCanvasProps {
  graph: GraphDocument;
  introProgressRef: React.MutableRefObject<number>; // 0..1
  selectedNodeId: string | null;
  hoveredNodeId: string | null;
  focusTarget: { nodeId: string; seq: number } | null;
  resetSeq: number;
  zoomCommand: { delta: number; seq: number } | null;
  reducedMotion: boolean;
  onSelectNode: (node: GraphNode | null) => void;
  onHoverNode: (node: GraphNode | null) => void;
  onHoverPos?: (pos: { x: number; y: number } | null) => void;
}

interface Particle {
  x: number;
  y: number;
  vx: number;
  vy: number;
  size: number;
  alpha: number;
}

interface Pulse {
  edgeIdx: number;
  t: number;
  speed: number;
  reverse: boolean;
}

function hexToRgba(hex: string, alpha: number): string {
  const clean = hex.replace('#', '');
  if (clean.length !== 6) return `rgba(96, 165, 250, ${alpha})`;
  const r = parseInt(clean.slice(0, 2), 16);
  const g = parseInt(clean.slice(2, 4), 16);
  const b = parseInt(clean.slice(4, 6), 16);
  return `rgba(${r}, ${g}, ${b}, ${alpha})`;
}

export default function NetworkCanvas({
  graph,
  introProgressRef,
  selectedNodeId,
  hoveredNodeId,
  focusTarget,
  resetSeq,
  zoomCommand,
  reducedMotion,
  onSelectNode,
  onHoverNode,
  onHoverPos,
}: NetworkCanvasProps) {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);

  // Camera state (world coords at screen center)
  const camRef = useRef({
    x: 0,
    y: 0,
    zoom: 0.78,
    targetX: 0,
    targetY: 0,
    targetZoom: 0.78,
  });

  // Live prop refs to avoid restarting the RAF loop on hover/select
  const graphRef = useRef(graph);
  const selectedRef = useRef(selectedNodeId);
  const hoveredRef = useRef(hoveredNodeId);
  const reducedMotionRef = useRef(reducedMotion);
  const onSelectRef = useRef(onSelectNode);
  const onHoverRef = useRef(onHoverNode);
  const onHoverPosRef = useRef(onHoverPos);

  useEffect(() => {
    graphRef.current = graph;
  }, [graph]);
  useEffect(() => {
    selectedRef.current = selectedNodeId;
  }, [selectedNodeId]);
  useEffect(() => {
    hoveredRef.current = hoveredNodeId;
  }, [hoveredNodeId]);
  useEffect(() => {
    reducedMotionRef.current = reducedMotion;
  }, [reducedMotion]);
  useEffect(() => {
    onSelectRef.current = onSelectNode;
    onHoverRef.current = onHoverNode;
    onHoverPosRef.current = onHoverPos;
  }, [onSelectNode, onHoverNode, onHoverPos]);

  // Fit entire network into viewport on first load / reset
  const fitFullView = (width: number, height: number) => {
    const isMobile = width < 700;
    const targetZoom = isMobile
      ? Math.max(0.32, Math.min(0.56, width / 1280))
      : Math.max(0.55, Math.min(0.92, Math.min(width / 1420, height / 980)));
    camRef.current.targetX = 0;
    camRef.current.targetY = 0;
    camRef.current.targetZoom = targetZoom;
  };

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    fitFullView(canvas.clientWidth || window.innerWidth, canvas.clientHeight || window.innerHeight);
  }, [resetSeq]);

  // Focus camera on a specific node
  useEffect(() => {
    if (!focusTarget) return;
    const node = graphRef.current.nodes.find((n) => n.id === focusTarget.nodeId);
    if (!node) return;
    const isDesktop = window.innerWidth >= 640;
    // Slight left offset on desktop so the slide-in detail panel doesn't cover the node
    const offset = isDesktop ? 130 : 0;
    const desiredZoom =
      node.type === 'identity'
        ? 0.85
        : node.type === 'category' || node.type === 'destination'
        ? 1.15
        : 1.45;
    camRef.current.targetZoom = desiredZoom;
    camRef.current.targetX = node.x + offset / desiredZoom;
    camRef.current.targetY = node.y;
  }, [focusTarget]);

  // Manual zoom button commands
  useEffect(() => {
    if (!zoomCommand) return;
    const next = Math.max(0.28, Math.min(2.6, camRef.current.targetZoom * zoomCommand.delta));
    camRef.current.targetZoom = next;
  }, [zoomCommand]);

  // Main Canvas Engine (render + ambient particles + animated edge pulses + hit testing)
  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    let width = canvas.clientWidth || window.innerWidth;
    let height = canvas.clientHeight || window.innerHeight;
    let dpr = Math.min(window.devicePixelRatio || 1, 2);

    const resize = () => {
      width = canvas.clientWidth || window.innerWidth;
      height = canvas.clientHeight || window.innerHeight;
      dpr = Math.min(window.devicePixelRatio || 1, 2);
      canvas.width = Math.round(width * dpr);
      canvas.height = Math.round(height * dpr);
    };
    resize();
    fitFullView(width, height);
    camRef.current.x = camRef.current.targetX;
    camRef.current.y = camRef.current.targetY;
    camRef.current.zoom = camRef.current.targetZoom;

    const ro = new ResizeObserver(resize);
    ro.observe(canvas);

    // Preload thumbnails safely
    const thumbCache = new Map<string, HTMLImageElement>();
    const getThumb = (url: string) => {
      const existing = thumbCache.get(url);
      if (existing) return existing;
      const img = new Image();
      img.crossOrigin = 'anonymous';
      img.src = url;
      thumbCache.set(url, img);
      return img;
    };

    // Ambient background particles
    const maxParticles = 140;
    const particles: Particle[] = Array.from({ length: maxParticles }, () => ({
      x: (Math.random() - 0.5) * 2600,
      y: (Math.random() - 0.5) * 1900,
      vx: (Math.random() - 0.5) * 0.14,
      vy: (Math.random() - 0.5) * 0.14,
      size: Math.random() * 1.5 + 0.4,
      alpha: Math.random() * 0.45 + 0.12,
    }));

    // Edge light pulses
    const pulses: Pulse[] = Array.from({ length: 42 }, (_, i) => ({
      edgeIdx: i * 3,
      t: Math.random(),
      speed: 0.0022 + Math.random() * 0.0038,
      reverse: Math.random() > 0.5,
    }));

    // Pointer pan / pinch / click state
    let isDragging = false;
    let dragStartX = 0;
    let dragStartY = 0;
    let dragMoved = 0;
    let camStartX = 0;
    let camStartY = 0;
    const activePointers = new Map<number, { x: number; y: number }>();
    let lastPinchDist = 0;

    const screenToWorld = (sx: number, sy: number) => ({
      x: (sx - width / 2) / camRef.current.zoom + camRef.current.x,
      y: (sy - height / 2) / camRef.current.zoom + camRef.current.y,
    });

    const findNodeAt = (sx: number, sy: number): GraphNode | null => {
      const world = screenToWorld(sx, sy);
      const nodes = graphRef.current.nodes;
      let best: GraphNode | null = null;
      let bestDist = Infinity;
      const minHit = 16 / Math.max(0.45, camRef.current.zoom);

      for (let i = nodes.length - 1; i >= 0; i--) {
        const n = nodes[i];
        const dx = world.x - n.x;
        const dy = world.y - n.y;
        const d = Math.hypot(dx, dy);
        const radius = Math.max(n.size + 6, minHit);
        if (d <= radius && d < bestDist) {
          bestDist = d;
          best = n;
        }
      }
      return best;
    };

    const onPointerDown = (e: PointerEvent) => {
      if (introProgressRef.current < 0.72) return;
      canvas.setPointerCapture(e.pointerId);
      activePointers.set(e.pointerId, { x: e.clientX, y: e.clientY });

      if (activePointers.size === 1) {
        isDragging = true;
        dragStartX = e.clientX;
        dragStartY = e.clientY;
        dragMoved = 0;
        camStartX = camRef.current.targetX;
        camStartY = camRef.current.targetY;
      } else if (activePointers.size === 2) {
        const pts = Array.from(activePointers.values());
        lastPinchDist = Math.hypot(pts[1].x - pts[0].x, pts[1].y - pts[0].y);
      }
    };

    const onPointerMove = (e: PointerEvent) => {
      if (activePointers.has(e.pointerId)) {
        activePointers.set(e.pointerId, { x: e.clientX, y: e.clientY });
      }

      if (activePointers.size === 2) {
        const pts = Array.from(activePointers.values());
        const dist = Math.hypot(pts[1].x - pts[0].x, pts[1].y - pts[0].y);
        if (lastPinchDist > 0) {
          const factor = dist / lastPinchDist;
          camRef.current.targetZoom = Math.max(0.28, Math.min(2.6, camRef.current.targetZoom * factor));
        }
        lastPinchDist = dist;
        return;
      }

      const rect = canvas.getBoundingClientRect();
      const sx = e.clientX - rect.left;
      const sy = e.clientY - rect.top;

      if (isDragging) {
        const dx = e.clientX - dragStartX;
        const dy = e.clientY - dragStartY;
        dragMoved = Math.max(dragMoved, Math.hypot(dx, dy));
        camRef.current.targetX = camStartX - dx / camRef.current.zoom;
        camRef.current.targetY = camStartY - dy / camRef.current.zoom;
        canvas.style.cursor = 'grabbing';
        onHoverPosRef.current?.(null);
        return;
      }

      if (introProgressRef.current < 0.72) return;
      const hit = findNodeAt(sx, sy);
      canvas.style.cursor = hit ? 'pointer' : 'grab';
      if (hit?.id !== hoveredRef.current) {
        onHoverRef.current(hit);
      }
      if (hit) {
        onHoverPosRef.current?.({ x: sx, y: sy });
      } else {
        onHoverPosRef.current?.(null);
      }
    };

    const onPointerUp = (e: PointerEvent) => {
      activePointers.delete(e.pointerId);
      if (activePointers.size < 2) lastPinchDist = 0;

      if (isDragging && dragMoved < 6 && introProgressRef.current >= 0.72) {
        const rect = canvas.getBoundingClientRect();
        const hit = findNodeAt(e.clientX - rect.left, e.clientY - rect.top);
        onSelectRef.current(hit);
      }

      if (activePointers.size === 0) {
        isDragging = false;
        canvas.style.cursor = 'grab';
      }
    };

    const onDoubleClick = (e: MouseEvent) => {
      if (introProgressRef.current < 0.72) return;
      const rect = canvas.getBoundingClientRect();
      const hit = findNodeAt(e.clientX - rect.left, e.clientY - rect.top);
      if (hit) {
        onSelectRef.current(hit);
        camRef.current.targetX = hit.x;
        camRef.current.targetY = hit.y;
        camRef.current.targetZoom = Math.min(2.0, camRef.current.targetZoom * 1.45);
      } else {
        fitFullView(width, height);
      }
    };

    const onWheel = (e: WheelEvent) => {
      if (introProgressRef.current < 0.72) return;
      e.preventDefault();
      const rect = canvas.getBoundingClientRect();
      const sx = e.clientX - rect.left;
      const sy = e.clientY - rect.top;
      const before = screenToWorld(sx, sy);

      const zoomFactor = e.deltaY < 0 ? 1.12 : 0.89;
      const nextZoom = Math.max(0.28, Math.min(2.6, camRef.current.targetZoom * zoomFactor));
      camRef.current.targetZoom = nextZoom;

      // Zoom subtly toward cursor
      const afterX = (sx - width / 2) / nextZoom + camRef.current.targetX;
      const afterY = (sy - height / 2) / nextZoom + camRef.current.targetY;
      camRef.current.targetX += (before.x - afterX) * 0.55;
      camRef.current.targetY += (before.y - afterY) * 0.55;
    };

    canvas.addEventListener('pointerdown', onPointerDown);
    canvas.addEventListener('pointermove', onPointerMove);
    canvas.addEventListener('pointerup', onPointerUp);
    canvas.addEventListener('pointercancel', onPointerUp);
    canvas.addEventListener('dblclick', onDoubleClick);
    canvas.addEventListener('wheel', onWheel, { passive: false });

    let rafId = 0;
    let time = 0;

    const render = () => {
      const g = graphRef.current;
      const visuals = g.visuals;
      const speed = reducedMotionRef.current ? 0 : visuals.animationSpeed || 1;
      time += 0.016 * speed;

      const introP = introProgressRef.current;
      const cam = camRef.current;
      const damp = reducedMotionRef.current ? 1 : Math.max(0.05, Math.min(0.35, visuals.cameraDamping || 0.11));

      cam.x += (cam.targetX - cam.x) * damp;
      cam.y += (cam.targetY - cam.y) * damp;
      cam.zoom += (cam.targetZoom - cam.zoom) * damp;

      ctx.save();
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);

      // Deep navy space background
      ctx.fillStyle = visuals.backgroundColor || '#050814';
      ctx.fillRect(0, 0, width, height);

      const bgGrad = ctx.createRadialGradient(
        width / 2,
        height / 2,
        Math.min(width, height) * 0.04,
        width / 2,
        height / 2,
        Math.max(width, height) * 0.72
      );
      bgGrad.addColorStop(0, 'rgba(30, 58, 138, 0.22)');
      bgGrad.addColorStop(0.55, 'rgba(15, 23, 52, 0.08)');
      bgGrad.addColorStop(1, 'rgba(2, 4, 12, 0.72)');
      ctx.fillStyle = bgGrad;
      ctx.fillRect(0, 0, width, height);

      // Intro zoom expansion effect
      const introZoomScale = introP < 1 ? 0.8 + 0.2 * (1 - Math.pow(1 - introP, 3)) : 1;
      const activeZoom = cam.zoom * introZoomScale;

      ctx.translate(width / 2, height / 2);
      ctx.scale(activeZoom, activeZoom);
      ctx.translate(-cam.x, -cam.y);

      // Ultra-subtle architectural dot/line grid
      const gridAlpha = Math.max(0, (introP - 0.18) / 0.82);
      if (gridAlpha > 0.02) {
        const step = 120;
        const left = Math.floor((cam.x - width / (2 * activeZoom)) / step) * step;
        const right = cam.x + width / (2 * activeZoom) + step;
        const top = Math.floor((cam.y - height / (2 * activeZoom)) / step) * step;
        const bottom = cam.y + height / (2 * activeZoom) + step;

        ctx.strokeStyle = visuals.gridColor || 'rgba(96, 165, 250, 0.06)';
        ctx.globalAlpha = gridAlpha * 0.65;
        ctx.lineWidth = 1 / activeZoom;
        ctx.beginPath();
        for (let gx = left; gx <= right; gx += step) {
          ctx.moveTo(gx, top);
          ctx.lineTo(gx, bottom);
        }
        for (let gy = top; gy <= bottom; gy += step) {
          ctx.moveTo(left, gy);
          ctx.lineTo(right, gy);
        }
        ctx.stroke();
        ctx.globalAlpha = 1;
      }

      // Ambient drifting particles
      const pCount = Math.min(maxParticles, Math.max(0, Math.round(visuals.particleDensity || 90)));
      const particleReveal = Math.min(1, introP / 0.35);
      for (let i = 0; i < pCount; i++) {
        const p = particles[i];
        if (!reducedMotionRef.current) {
          p.x += p.vx * speed;
          p.y += p.vy * speed;
        }
        ctx.fillStyle = `rgba(148, 197, 255, ${p.alpha * particleReveal})`;
        ctx.beginPath();
        ctx.arc(p.x, p.y, p.size / Math.max(0.55, activeZoom * 0.9), 0, Math.PI * 2);
        ctx.fill();
      }

      // Lookup maps
      const nodeMap = new Map<string, GraphNode>();
      g.nodes.forEach((n) => nodeMap.set(n.id, n));

      const focusId = hoveredRef.current || selectedRef.current;
      const connectedSet = new Set<string>();
      if (focusId) {
        connectedSet.add(focusId);
        g.edges.forEach((e) => {
          if (e.source === focusId) connectedSet.add(e.target);
          else if (e.target === focusId) connectedSet.add(e.source);
        });
      }

      // Draw edges progressively during intro
      const edgeReveal = Math.max(0, Math.min(1, (introP - 0.16) / 0.56));
      const baseEdgeOpacity = visuals.edgeOpacity ?? 0.28;

      if (edgeReveal > 0.01) {
        g.edges.forEach((edge: GraphEdge) => {
          const a = nodeMap.get(edge.source);
          const b = nodeMap.get(edge.target);
          if (!a || !b) return;

          const isConnectedToFocus =
            Boolean(focusId) && (edge.source === focusId || edge.target === focusId);
          const dimEdge = Boolean(focusId) && !isConnectedToFocus;

          const lineAlpha = isConnectedToFocus
            ? 0.92
            : dimEdge
            ? 0.06
            : baseEdgeOpacity;

          const style = edge.style || visuals.connectionStyle || 'solid';
          ctx.setLineDash(
            style === 'dashed'
              ? [6 / activeZoom, 6 / activeZoom]
              : style === 'dotted'
              ? [2 / activeZoom, 5 / activeZoom]
              : []
          );

          ctx.strokeStyle = hexToRgba(edge.color || '#38bdf8', lineAlpha * edgeReveal);
          ctx.lineWidth = (isConnectedToFocus ? 1.85 : 0.95) / Math.max(0.65, activeZoom);

          const ex = a.x + (b.x - a.x) * edgeReveal;
          const ey = a.y + (b.y - a.y) * edgeReveal;
          ctx.beginPath();
          ctx.moveTo(a.x, a.y);
          ctx.lineTo(ex, ey);
          ctx.stroke();
        });
        ctx.setLineDash([]);
      }

      // Animated light pulses travelling along edges
      if (introP > 0.65 && g.edges.length > 0 && !reducedMotionRef.current) {
        pulses.forEach((pulse) => {
          const idx = pulse.edgeIdx % g.edges.length;
          const edge = g.edges[idx];
          const a = nodeMap.get(edge.source);
          const b = nodeMap.get(edge.target);
          if (!a || !b) return;

          pulse.t += pulse.speed * speed;
          if (pulse.t > 1) {
            pulse.t = 0;
            pulse.edgeIdx = Math.floor(Math.random() * g.edges.length);
          }

          const u = pulse.reverse ? 1 - pulse.t : pulse.t;
          const px = a.x + (b.x - a.x) * u;
          const py = a.y + (b.y - a.y) * u;
          const r = 2.4 / Math.max(0.55, activeZoom);

          const isDim = Boolean(focusId) && edge.source !== focusId && edge.target !== focusId;
          if (isDim) return;

          ctx.fillStyle = hexToRgba(edge.color || '#67e8f9', 0.9);
          ctx.beginPath();
          ctx.arc(px, py, r, 0, Math.PI * 2);
          ctx.fill();
        });
      }

      // Draw nodes
      const nodeReveal = Math.max(0, Math.min(1, (introP - 0.34) / 0.46));
      const glow = Math.max(0, Math.min(1.5, visuals.glowIntensity ?? 0.85));
      const labelMode = visuals.showLabelsMode || 'smart';

      if (nodeReveal > 0.01) {
        const orderedNodes = [...g.nodes].sort((a, b) => a.size - b.size);
        orderedNodes.forEach((node) => {
          const isFocus = node.id === focusId;
          const isNeighbor = connectedSet.has(node.id);
          const isDim = Boolean(focusId) && !isNeighbor;

          const baseAlpha = isDim ? 0.18 : 1;
          const alpha = baseAlpha * nodeReveal;

          // Subtle ambient breathing for primary nodes
          const breathe =
            !reducedMotionRef.current && (node.type === 'identity' || node.type === 'destination')
              ? 1 + Math.sin(time * 2.1 + node.order) * 0.045
              : 1;
          const size = node.size * breathe * (isFocus ? 1.2 : 1);

          // Soft halo glow
          if (glow > 0.05 && (isFocus || node.type === 'identity' || node.type === 'destination' || node.type === 'category' || node.type === 'project')) {
            const haloR = size * (node.type === 'identity' ? 3.2 : 2.6);
            const halo = ctx.createRadialGradient(node.x, node.y, size * 0.2, node.x, node.y, haloR);
            halo.addColorStop(0, hexToRgba(node.color, (isFocus ? 0.42 : 0.24) * glow * alpha));
            halo.addColorStop(1, 'rgba(0,0,0,0)');
            ctx.fillStyle = halo;
            ctx.beginPath();
            ctx.arc(node.x, node.y, haloR, 0, Math.PI * 2);
            ctx.fill();
          }

          ctx.save();
          ctx.globalAlpha = alpha;
          ctx.translate(node.x, node.y);

          // Node shape rendering
          if (node.thumbnailUrl && size >= 6) {
            const img = getThumb(node.thumbnailUrl);
            if (img.complete && img.naturalWidth > 0) {
              ctx.save();
              ctx.beginPath();
              ctx.rect(-size, -size, size * 2, size * 2);
              ctx.clip();
              ctx.drawImage(img, -size, -size, size * 2, size * 2);
              ctx.restore();
              ctx.strokeStyle = isFocus ? '#ffffff' : node.color;
              ctx.lineWidth = (isFocus ? 2 : 1.2) / activeZoom;
              ctx.strokeRect(-size, -size, size * 2, size * 2);
            }
          } else if (node.shape === 'square') {
            ctx.fillStyle =
              node.type === 'identity' || node.type === 'destination'
                ? hexToRgba(node.color, 0.22)
                : '#070d20';
            ctx.strokeStyle = isFocus ? '#ffffff' : node.color;
            ctx.lineWidth = (node.type === 'identity' ? 2.4 : isFocus ? 2 : 1.35) / Math.max(0.6, activeZoom);
            ctx.fillRect(-size, -size, size * 2, size * 2);
            ctx.strokeRect(-size, -size, size * 2, size * 2);

            // Inner crisp anchor dot
            ctx.fillStyle = isFocus ? '#ffffff' : node.color;
            ctx.fillRect(-size * 0.34, -size * 0.34, size * 0.68, size * 0.68);
          } else if (node.shape === 'diamond') {
            ctx.rotate(Math.PI / 4);
            ctx.fillStyle = hexToRgba(node.color, 0.24);
            ctx.strokeStyle = isFocus ? '#ffffff' : node.color;
            ctx.lineWidth = (isFocus ? 2 : 1.35) / Math.max(0.6, activeZoom);
            ctx.fillRect(-size * 0.85, -size * 0.85, size * 1.7, size * 1.7);
            ctx.strokeRect(-size * 0.85, -size * 0.85, size * 1.7, size * 1.7);
          } else {
            ctx.fillStyle = isFocus ? '#ffffff' : node.color;
            ctx.beginPath();
            ctx.arc(0, 0, size, 0, Math.PI * 2);
            ctx.fill();

            if (isFocus || isNeighbor) {
              ctx.strokeStyle = hexToRgba(node.color, 0.8);
              ctx.lineWidth = 1.2 / Math.max(0.6, activeZoom);
              ctx.beginPath();
              ctx.arc(0, 0, size + 3.5 / Math.max(0.6, activeZoom), 0, Math.PI * 2);
              ctx.stroke();
            }
          }

          ctx.restore();

          // Smart Monospace Labels
          const shouldShowLabel =
            labelMode === 'all' ||
            isFocus ||
            node.type === 'identity' ||
            node.type === 'destination' ||
            node.type === 'category' ||
            (node.type === 'project' && (activeZoom > 0.52 || isNeighbor)) ||
            (node.type === 'subcategory' && (activeZoom > 0.78 || isNeighbor)) ||
            (labelMode === 'smart' && activeZoom > 1.18) ||
            (labelMode !== 'minimal' && isNeighbor && Boolean(focusId));

          if (shouldShowLabel && introP > 0.55) {
            const labelAlpha = Math.min(1, (introP - 0.55) / 0.3) * (isDim ? 0.14 : isFocus ? 1 : 0.88);
            const fontFamily =
              visuals.fontFamily === 'sans'
                ? 'var(--font-sans), sans-serif'
                : 'var(--font-mono), ui-monospace, monospace';

            const worldFontSize =
              (node.type === 'identity'
                ? 13
                : node.type === 'destination'
                ? 12
                : node.type === 'category'
                ? 10.5
                : node.type === 'project'
                ? 9.5
                : 8.5) / Math.max(0.7, Math.min(1.15, activeZoom * 0.92));

            ctx.font = `${node.type === 'identity' || node.type === 'destination' ? '600' : '500'} ${worldFontSize}px ${fontFamily}`;
            ctx.textAlign = 'center';
            ctx.textBaseline = 'top';
            ctx.fillStyle = isFocus
              ? `rgba(255,255,255,${labelAlpha})`
              : node.type === 'destination'
              ? hexToRgba(node.color, labelAlpha)
              : `rgba(226, 232, 240, ${labelAlpha})`;

            ctx.fillText(node.label.toUpperCase(), node.x, node.y + size + 7 / Math.max(0.65, activeZoom));

            // Compact subtitle beneath destinations
            if (node.type === 'destination' && node.metadata?.subtitle && activeZoom > 0.48) {
              ctx.font = `400 ${worldFontSize * 0.72}px ${fontFamily}`;
              ctx.fillStyle = `rgba(148, 163, 184, ${labelAlpha * 0.85})`;
              ctx.fillText(
                node.metadata.subtitle,
                node.x,
                node.y + size + 7 / Math.max(0.65, activeZoom) + worldFontSize * 1.25
              );
            }
          }
        });
      }

      ctx.restore();
      rafId = requestAnimationFrame(render);
    };

    rafId = requestAnimationFrame(render);

    return () => {
      cancelAnimationFrame(rafId);
      ro.disconnect();
      canvas.removeEventListener('pointerdown', onPointerDown);
      canvas.removeEventListener('pointermove', onPointerMove);
      canvas.removeEventListener('pointerup', onPointerUp);
      canvas.removeEventListener('pointercancel', onPointerUp);
      canvas.removeEventListener('dblclick', onDoubleClick);
      canvas.removeEventListener('wheel', onWheel);
    };
  }, [introProgressRef]);

  return (
    <canvas
      ref={canvasRef}
      aria-label="MR TECHNIQUES interactive identity network canvas"
      className="block w-full h-full touch-none cursor-grab"
    />
  );
}

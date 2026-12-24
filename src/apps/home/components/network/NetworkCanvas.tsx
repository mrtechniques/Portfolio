'use client';

import React, { useEffect, useRef } from 'react';
import { GraphDocument, GraphNode } from '@home/types/graph';
import {
  ComputedEdge,
  SimNode,
  SpatialHash,
  STAR_PALETTE,
  WorldBounds,
  buildNetworkEdges,
  clampCameraTarget,
  computeWorldBounds,
  createGalaxyState,
  createSimNodes,
  getEdgeControlPoint,
  stepNodePhysics,
} from './galaxyEngine';
import { ambientAudio } from './ambientAudio';

interface Comet {
  x: number;
  y: number;
  vx: number;
  vy: number;
  length: number;
  size: number;
  alpha: number;
  color: string;
  cooldown: number;
}

interface Asteroid {
  x: number;
  y: number;
  vx: number;
  vy: number;
  radius: number;
  angle: number;
  rotSpeed: number;
  depth: number;
  verts: Array<{ a: number; r: number }>;
  alpha: number;
}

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

const MIN_ZOOM = 0.28;
const MAX_ZOOM = 2.6;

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
    panVelX: 0,
    panVelY: 0,
    parallaxX: 0,
    parallaxY: 0,
  });

  // Live simulation refs shared between React effects and RAF loop
  const simNodesRef = useRef<SimNode[]>([]);
  const simEdgesRef = useRef<ComputedEdge[]>([]);
  const boundsRef = useRef<WorldBounds>({
    minX: -780,
    maxX: 780,
    minY: -660,
    maxY: 560,
    softMargin: 120,
  });
  const graphSignatureRef = useRef('');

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
    // Rebuild simulation nodes & intelligent cross-connections only when graph structure/timestamp changes
    const sig = `${graph.updatedAt}:${graph.nodes.length}:${graph.edges.length}`;
    if (sig !== graphSignatureRef.current) {
      graphSignatureRef.current = sig;
      const nextSimNodes = createSimNodes(graph.nodes);
      simNodesRef.current = nextSimNodes;
      simEdgesRef.current = buildNetworkEdges(graph.nodes, graph.edges, 4, 2);
      const w = canvasRef.current?.clientWidth || (typeof window !== 'undefined' ? window.innerWidth : 1280);
      const h = canvasRef.current?.clientHeight || (typeof window !== 'undefined' ? window.innerHeight : 800);
      boundsRef.current = computeWorldBounds(nextSimNodes, w / Math.max(1, h));
    }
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
    const b = boundsRef.current;
    const worldW = Math.max(900, b.maxX - b.minX);
    const worldH = Math.max(700, b.maxY - b.minY);
    const isMobile = width < 700;
    const fitScale = Math.min(width / worldW, height / worldH) * (isMobile ? 0.96 : 0.92);
    const targetZoom = Math.max(MIN_ZOOM, Math.min(isMobile ? 0.62 : 0.94, fitScale));
    const cam = camRef.current;
    cam.targetX = (b.minX + b.maxX) * 0.5;
    cam.targetY = (b.minY + b.maxY) * 0.5;
    cam.targetZoom = targetZoom;
    cam.panVelX = 0;
    cam.panVelY = 0;
  };

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    fitFullView(canvas.clientWidth || window.innerWidth, canvas.clientHeight || window.innerHeight);
  }, [resetSeq]);

  // Focus camera on a specific node (uses live simulated position when available)
  useEffect(() => {
    if (!focusTarget) return;
    const simNode = simNodesRef.current.find((s) => s.data.id === focusTarget.nodeId);
    const rawNode = graphRef.current.nodes.find((n) => n.id === focusTarget.nodeId);
    const targetX = simNode ? simNode.x : rawNode?.x;
    const targetY = simNode ? simNode.y : rawNode?.y;
    const nodeType = simNode?.data.type || rawNode?.type;
    if (targetX === undefined || targetY === undefined || !nodeType) return;

    const isDesktop = window.innerWidth >= 640;
    const offset = isDesktop ? 130 : 0;
    const desiredZoom =
      nodeType === 'identity'
        ? 0.85
        : nodeType === 'category' || nodeType === 'destination'
        ? 1.15
        : 1.45;
    const cam = camRef.current;
    cam.panVelX = 0;
    cam.panVelY = 0;
    cam.targetZoom = desiredZoom;
    const clamped = clampCameraTarget(
      targetX + offset / desiredZoom,
      targetY,
      desiredZoom,
      boundsRef.current,
      canvasRef.current?.clientWidth || window.innerWidth,
      canvasRef.current?.clientHeight || window.innerHeight
    );
    cam.targetX = clamped.x;
    cam.targetY = clamped.y;
  }, [focusTarget]);

  // Manual zoom button commands
  useEffect(() => {
    if (!zoomCommand) return;
    const cam = camRef.current;
    const next = Math.max(MIN_ZOOM, Math.min(MAX_ZOOM, cam.targetZoom * zoomCommand.delta));
    cam.targetZoom = next;
    ambientAudio.playZoom(zoomCommand.delta >= 1 ? 'in' : 'out');
  }, [zoomCommand]);

  // Main Canvas Engine: Galaxy + Physics + Boundaries + Cross-Connections + Camera
  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    // Ensure initial simulation exists even before first effect tick
    if (simNodesRef.current.length === 0) {
      simNodesRef.current = createSimNodes(graphRef.current.nodes);
      simEdgesRef.current = buildNetworkEdges(graphRef.current.nodes, graphRef.current.edges, 4, 2);
      graphSignatureRef.current = `${graphRef.current.updatedAt}:${graphRef.current.nodes.length}:${graphRef.current.edges.length}`;
    }

    let width = canvas.clientWidth || window.innerWidth;
    let height = canvas.clientHeight || window.innerHeight;
    let isMobile = width < 768;
    let dpr = Math.min(window.devicePixelRatio || 1, 2);

    const resize = () => {
      width = canvas.clientWidth || window.innerWidth;
      height = canvas.clientHeight || window.innerHeight;
      isMobile = width < 768;
      dpr = Math.min(window.devicePixelRatio || 1, 2);
      canvas.width = Math.round(width * dpr);
      canvas.height = Math.round(height * dpr);
      boundsRef.current = computeWorldBounds(simNodesRef.current, width / Math.max(1, height));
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

    // Multi-layer Galaxy particle field & subtle nebula clouds
    const galaxy = createGalaxyState(isMobile, graphRef.current.visuals.particleDensity || 90);
    const spatialHash = new SpatialHash(110);

    // Cinematic comets gliding diagonally behind the graph
    const spawnComet = (staggerDelay = 0): Comet => {
      const fromTop = Math.random() > 0.35;
      const startX = fromTop ? width * (0.1 + Math.random() * 0.9) : width + 80;
      const startY = fromTop ? -80 : height * (0.05 + Math.random() * 0.45);
      const speed = 220 + Math.random() * 190;
      const angle = (Math.PI * 0.72) + (Math.random() - 0.5) * 0.24; // diagonal down-left
      const tints = ['186, 230, 253', '224, 242, 254', '196, 181, 253'];
      return {
        x: startX,
        y: startY,
        vx: Math.cos(angle) * speed,
        vy: Math.sin(angle) * speed,
        length: 110 + Math.random() * 110,
        size: 1.5 + Math.random() * 1.4,
        alpha: 0.45 + Math.random() * 0.38,
        color: tints[Math.floor(Math.random() * tints.length)],
        cooldown: staggerDelay,
      };
    };
    const comets: Comet[] = [spawnComet(0.8), spawnComet(4.5), spawnComet(8.5)];

    // Subtle drifting tumbling asteroids across background depth layers
    const asteroidCount = isMobile ? 8 : 14;
    const asteroids: Asteroid[] = Array.from({ length: asteroidCount }, () => {
      const depth = 0.22 + Math.random() * 0.55;
      const vertCount = 6 + Math.floor(Math.random() * 4);
      const verts = Array.from({ length: vertCount }, (_, vi) => ({
        a: (vi / vertCount) * Math.PI * 2,
        r: 0.68 + Math.random() * 0.36,
      }));
      return {
        x: Math.random() * width,
        y: Math.random() * height,
        vx: (Math.random() - 0.5) * (10 + depth * 18),
        vy: (Math.random() - 0.5) * (7 + depth * 12),
        radius: (3.2 + Math.random() * 5.8) * (0.65 + depth * 0.55),
        angle: Math.random() * Math.PI * 2,
        rotSpeed: (Math.random() - 0.5) * 0.55,
        depth,
        verts,
        alpha: 0.16 + depth * 0.26,
      };
    });

    // Reusable lookup maps/sets & smooth edge opacity buffer (zero per-frame allocations)
    const connectedSet = new Set<string>();
    const drawOrder: number[] = [];
    let edgeAlphas = new Float32Array(simEdgesRef.current.length);

    // Edge light pulses (follow straight or curved paths)
    const pulseCount = isMobile ? 28 : 48;
    const pulses: Pulse[] = Array.from({ length: pulseCount }, (_, i) => ({
      edgeIdx: i * 3,
      t: Math.random(),
      speed: 0.002 + Math.random() * 0.0034,
      reverse: Math.random() > 0.5,
    }));

    // Pointer pan / pinch / momentum / click state
    let isDragging = false;
    let dragStartX = 0;
    let dragStartY = 0;
    let lastDragX = 0;
    let lastDragY = 0;
    let lastDragTime = 0;
    let dragMoved = 0;
    let camStartX = 0;
    let camStartY = 0;
    const activePointers = new Map<number, { x: number; y: number }>();
    let lastPinchDist = 0;

    // Cursor tracking in screen & world space for physical momentum wake + parallax
    let pointerScreenX = width * 0.5;
    let pointerScreenY = height * 0.5;
    let prevPointerWorldX = 0;
    let prevPointerWorldY = 0;
    let pointerVelX = 0;
    let pointerVelY = 0;
    let pointerActive = false;

    const screenToWorld = (sx: number, sy: number) => ({
      x: (sx - width / 2) / camRef.current.zoom + camRef.current.x,
      y: (sy - height / 2) / camRef.current.zoom + camRef.current.y,
    });

    const findNodeAt = (sx: number, sy: number): GraphNode | null => {
      const world = screenToWorld(sx, sy);
      const simNodes = simNodesRef.current;
      let best: GraphNode | null = null;
      let bestDist = Infinity;
      const minHit = 17 / Math.max(0.45, camRef.current.zoom);

      for (let i = simNodes.length - 1; i >= 0; i--) {
        const s = simNodes[i];
        const dx = world.x - s.x;
        const dy = world.y - s.y;
        const d = Math.hypot(dx, dy);
        const radius = Math.max(s.data.size + 6, minHit);
        if (d <= radius && d < bestDist) {
          bestDist = d;
          best = s.data;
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
        lastDragX = e.clientX;
        lastDragY = e.clientY;
        lastDragTime = performance.now();
        dragMoved = 0;
        camStartX = camRef.current.targetX;
        camStartY = camRef.current.targetY;
        camRef.current.panVelX = 0;
        camRef.current.panVelY = 0;
      } else if (activePointers.size === 2) {
        isDragging = false;
        const pts = Array.from(activePointers.values());
        lastPinchDist = Math.hypot(pts[1].x - pts[0].x, pts[1].y - pts[0].y);
      }
    };

    const onPointerMove = (e: PointerEvent) => {
      const rect = canvas.getBoundingClientRect();
      const sx = e.clientX - rect.left;
      const sy = e.clientY - rect.top;
      pointerScreenX = sx;
      pointerScreenY = sy;
      pointerActive = true;

      const world = screenToWorld(sx, sy);
      const dxW = world.x - prevPointerWorldX;
      const dyW = world.y - prevPointerWorldY;
      pointerVelX = pointerVelX * 0.65 + dxW * 0.35;
      pointerVelY = pointerVelY * 0.65 + dyW * 0.35;
      prevPointerWorldX = world.x;
      prevPointerWorldY = world.y;

      if (activePointers.has(e.pointerId)) {
        activePointers.set(e.pointerId, { x: e.clientX, y: e.clientY });
      }

      // Two-finger pinch-to-zoom centered around midpoint
      if (activePointers.size === 2) {
        const pts = Array.from(activePointers.values());
        const dist = Math.hypot(pts[1].x - pts[0].x, pts[1].y - pts[0].y);
        const midX = (pts[0].x + pts[1].x) * 0.5 - rect.left;
        const midY = (pts[0].y + pts[1].y) * 0.5 - rect.top;

        if (lastPinchDist > 0) {
          const cam = camRef.current;
          const before = screenToWorld(midX, midY);
          const factor = dist / lastPinchDist;
          const nextZoom = Math.max(MIN_ZOOM, Math.min(MAX_ZOOM, cam.targetZoom * factor));
          cam.targetZoom = nextZoom;
          const afterX = (midX - width / 2) / nextZoom + cam.targetX;
          const afterY = (midY - height / 2) / nextZoom + cam.targetY;
          const clamped = clampCameraTarget(
            cam.targetX + (before.x - afterX),
            cam.targetY + (before.y - afterY),
            nextZoom,
            boundsRef.current,
            width,
            height
          );
          cam.targetX = clamped.x;
          cam.targetY = clamped.y;
        }
        lastPinchDist = dist;
        return;
      }

      if (isDragging) {
        const now = performance.now();
        const dtMs = Math.max(8, now - lastDragTime);
        const dx = e.clientX - dragStartX;
        const dy = e.clientY - dragStartY;
        const stepX = e.clientX - lastDragX;
        const stepY = e.clientY - lastDragY;
        dragMoved = Math.max(dragMoved, Math.hypot(dx, dy));

        const cam = camRef.current;
        const nextX = camStartX - dx / cam.zoom;
        const nextY = camStartY - dy / cam.zoom;
        const clamped = clampCameraTarget(nextX, nextY, cam.targetZoom, boundsRef.current, width, height);
        cam.targetX = clamped.x;
        cam.targetY = clamped.y;

        // Track pan velocity for smooth inertia release
        cam.panVelX = (-stepX / cam.zoom) * (16 / dtMs) * 0.85;
        cam.panVelY = (-stepY / cam.zoom) * (16 / dtMs) * 0.85;

        lastDragX = e.clientX;
        lastDragY = e.clientY;
        lastDragTime = now;

        canvas.style.cursor = 'grabbing';
        onHoverPosRef.current?.(null);
        return;
      }

      if (introProgressRef.current < 0.72) return;
      const hit = findNodeAt(sx, sy);
      canvas.style.cursor = hit ? 'pointer' : 'grab';
      if (hit?.id !== hoveredRef.current) {
        onHoverRef.current(hit);
        if (hit) ambientAudio.playHoverTick();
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
        if (hit) ambientAudio.playSelectChime();
        camRef.current.panVelX = 0;
        camRef.current.panVelY = 0;
      }

      if (activePointers.size === 0) {
        isDragging = false;
        canvas.style.cursor = 'grab';
      }
    };

    const onPointerLeave = () => {
      pointerActive = false;
      pointerVelX = 0;
      pointerVelY = 0;
      onHoverPosRef.current?.(null);
    };

    const onDoubleClick = (e: MouseEvent) => {
      if (introProgressRef.current < 0.72) return;
      const rect = canvas.getBoundingClientRect();
      const sx = e.clientX - rect.left;
      const sy = e.clientY - rect.top;
      const hit = findNodeAt(sx, sy);
      if (hit) {
        const simNode = simNodesRef.current.find((s) => s.data.id === hit.id);
        onSelectRef.current(hit);
        const cam = camRef.current;
        cam.panVelX = 0;
        cam.panVelY = 0;
        cam.targetZoom = Math.min(2.0, cam.targetZoom * 1.45);
        const clamped = clampCameraTarget(
          simNode ? simNode.x : hit.x,
          simNode ? simNode.y : hit.y,
          cam.targetZoom,
          boundsRef.current,
          width,
          height
        );
        cam.targetX = clamped.x;
        cam.targetY = clamped.y;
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
      const cam = camRef.current;

      // Exact world position under cursor BEFORE zoom
      const beforeX = (sx - width / 2) / cam.targetZoom + cam.targetX;
      const beforeY = (sy - height / 2) / cam.targetZoom + cam.targetY;

      const deltaNorm = Math.max(-120, Math.min(120, e.deltaY));
      const zoomFactor = Math.exp(-deltaNorm * 0.0022);
      const nextZoom = Math.max(MIN_ZOOM, Math.min(MAX_ZOOM, cam.targetZoom * zoomFactor));
      cam.targetZoom = nextZoom;
      ambientAudio.playZoom(zoomFactor >= 1 ? 'in' : 'out');

      // Keep world point locked directly beneath cursor
      const nextTargetX = beforeX - (sx - width / 2) / nextZoom;
      const nextTargetY = beforeY - (sy - height / 2) / nextZoom;
      const clamped = clampCameraTarget(nextTargetX, nextTargetY, nextZoom, boundsRef.current, width, height);
      cam.targetX = clamped.x;
      cam.targetY = clamped.y;
      cam.panVelX = 0;
      cam.panVelY = 0;
    };

    canvas.addEventListener('pointerdown', onPointerDown);
    canvas.addEventListener('pointermove', onPointerMove);
    canvas.addEventListener('pointerup', onPointerUp);
    canvas.addEventListener('pointercancel', onPointerUp);
    canvas.addEventListener('pointerleave', onPointerLeave);
    canvas.addEventListener('dblclick', onDoubleClick);
    canvas.addEventListener('wheel', onWheel, { passive: false });

    let rafId = 0;
    let time = 0;
    let lastFrameTime = performance.now();

    const render = (now: number) => {
      const dt = Math.min(0.05, Math.max(0.001, (now - lastFrameTime) / 1000));
      lastFrameTime = now;

      const g = graphRef.current;
      const visuals = g.visuals;
      const reduced = reducedMotionRef.current;
      const speed = reduced ? 0 : visuals.animationSpeed || 1;
      time += dt * speed;

      const introP = introProgressRef.current;
      const cam = camRef.current;
      const bounds = boundsRef.current;
      const simNodes = simNodesRef.current;
      const simEdges = simEdgesRef.current;

      // Smooth pan momentum after pointer release
      if (!isDragging && !reduced && (Math.abs(cam.panVelX) > 0.04 || Math.abs(cam.panVelY) > 0.04)) {
        const clamped = clampCameraTarget(
          cam.targetX + cam.panVelX,
          cam.targetY + cam.panVelY,
          cam.targetZoom,
          bounds,
          width,
          height
        );
        cam.targetX = clamped.x;
        cam.targetY = clamped.y;
        const decay = Math.pow(0.89, dt * 60);
        cam.panVelX *= decay;
        cam.panVelY *= decay;
      }

      // Subtle cursor-influenced parallax offset
      const normPtrX = width > 0 ? (pointerScreenX / width - 0.5) * 2 : 0;
      const normPtrY = height > 0 ? (pointerScreenY / height - 0.5) * 2 : 0;
      const targetParallaxX = reduced || !pointerActive ? 0 : normPtrX;
      const targetParallaxY = reduced || !pointerActive ? 0 : normPtrY;
      cam.parallaxX += (targetParallaxX - cam.parallaxX) * 0.06;
      cam.parallaxY += (targetParallaxY - cam.parallaxY) * 0.06;

      // Smooth camera damping + real-time side-to-side pan whoosh SFX
      const damp = reduced ? 1 : Math.max(0.05, Math.min(0.35, visuals.cameraDamping || 0.11));
      const prevCamX = cam.x;
      const prevCamY = cam.y;
      cam.x += (cam.targetX - cam.x) * damp;
      cam.y += (cam.targetY - cam.y) * damp;
      cam.zoom += (cam.targetZoom - cam.zoom) * damp;
      const camMoveScreenSpeed = Math.hypot(cam.x - prevCamX, cam.y - prevCamY) * cam.zoom;
      ambientAudio.updatePanWhoosh(camMoveScreenSpeed);

      // Decay cursor velocity each frame
      pointerVelX *= 0.84;
      pointerVelY *= 0.84;

      // Step organic node physics + strict boundary enforcement
      if (!reduced && simNodes.length > 0) {
        stepNodePhysics(simNodes, simEdges, {
          dt,
          time,
          bounds,
          pointerWorldX: prevPointerWorldX,
          pointerWorldY: prevPointerWorldY,
          pointerVelX,
          pointerVelY,
          pointerActive: pointerActive && introP > 0.72 && !isDragging,
          isMobile,
          speed,
          selectedId: selectedRef.current,
          spatialHash,
        });
      }

      ctx.save();
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);

      // ─── LAYER 0: Deep atmospheric space base ───
      ctx.fillStyle = visuals.backgroundColor || '#050814';
      ctx.fillRect(0, 0, width, height);

      const bgGrad = ctx.createRadialGradient(
        width * 0.5 + cam.parallaxX * 22,
        height * 0.5 + cam.parallaxY * 18,
        Math.min(width, height) * 0.04,
        width * 0.5,
        height * 0.5,
        Math.max(width, height) * 0.78
      );
      bgGrad.addColorStop(0, 'rgba(30, 58, 138, 0.24)');
      bgGrad.addColorStop(0.45, 'rgba(15, 23, 56, 0.14)');
      bgGrad.addColorStop(0.75, 'rgba(17, 14, 42, 0.12)');
      bgGrad.addColorStop(1, 'rgba(2, 4, 12, 0.86)');
      ctx.fillStyle = bgGrad;
      ctx.fillRect(0, 0, width, height);

      // ─── LAYER 1: Subtle drifting nebula atmospheric clouds ───
      const galaxyReveal = Math.min(1, introP / 0.32 + 0.18);
      const minDim = Math.min(width, height);
      for (let i = 0; i < galaxy.nebulas.length; i++) {
        const neb = galaxy.nebulas[i];
        const driftX = reduced ? 0 : Math.cos(time * neb.driftSpeed + neb.driftAngle) * 28;
        const driftY = reduced ? 0 : Math.sin(time * neb.driftSpeed * 0.85 + neb.driftAngle) * 22;
        const cx =
          width * (0.5 + neb.nx) -
          cam.x * neb.depth * 0.18 -
          cam.parallaxX * 26 * neb.depth +
          driftX;
        const cy =
          height * (0.5 + neb.ny) -
          cam.y * neb.depth * 0.18 -
          cam.parallaxY * 22 * neb.depth +
          driftY;
        const rad = neb.radius * minDim;
        const grad = ctx.createRadialGradient(cx, cy, 0, cx, cy, rad);
        grad.addColorStop(0, `rgba(${neb.r}, ${neb.g}, ${neb.b}, ${neb.alpha * galaxyReveal})`);
        grad.addColorStop(0.55, `rgba(${neb.r}, ${neb.g}, ${neb.b}, ${neb.alpha * 0.36 * galaxyReveal})`);
        grad.addColorStop(1, 'rgba(0, 0, 0, 0)');
        ctx.fillStyle = grad;
        ctx.beginPath();
        ctx.arc(cx, cy, rad, 0, Math.PI * 2);
        ctx.fill();
      }

      // ─── LAYER 2: Multi-depth parallax galaxy starfield ───
      const stars = galaxy.stars;
      const starZoomShift = (cam.zoom - 0.78) * 0.22;
      const starCursorR = isMobile ? 90 : 140;
      const starCursorRSq = starCursorR * starCursorR;
      for (let i = 0; i < stars.length; i++) {
        const st = stars[i];
        if (!reduced) {
          // Subtle orbital swirl around galactic center + individual drift
          const orbitRate = (0.008 + (1 - st.depth) * 0.006) * dt * speed;
          const ox = st.nx;
          const oy = st.ny;
          st.nx = ox - oy * orbitRate + st.driftVx * dt * speed;
          st.ny = oy + ox * orbitRate + st.driftVy * dt * speed;
          if (st.nx > 1.32) st.nx = -1.32;
          else if (st.nx < -1.32) st.nx = 1.32;
          if (st.ny > 1.32) st.ny = -1.32;
          else if (st.ny < -1.32) st.ny = 1.32;
        }

        const parallaxMul = 0.08 + st.depth * 0.34;
        const zoomScale = 1 + starZoomShift * st.depth;
        const sx =
          width * 0.5 +
          st.nx * width * 0.52 * zoomScale -
          cam.x * parallaxMul * 0.32 -
          cam.parallaxX * 38 * st.depth;
        const sy =
          height * 0.5 +
          st.ny * height * 0.52 * zoomScale -
          cam.y * parallaxMul * 0.32 -
          cam.parallaxY * 32 * st.depth;

        // Wrap seamlessly inside screen space
        let wx = ((sx % width) + width) % width;
        let wy = ((sy % height) + height) % height;

        // Subtle cursor radial push on closer galaxy dust/stars
        if (pointerActive && !reduced && st.depth > 0.28) {
          const pdx = wx - pointerScreenX;
          const pdy = wy - pointerScreenY;
          const pDistSq = pdx * pdx + pdy * pdy;
          if (pDistSq > 1 && pDistSq < starCursorRSq) {
            const pDist = Math.sqrt(pDistSq);
            const push = (1 - pDist / starCursorR) * 18 * st.depth;
            wx += (pdx / pDist) * push;
            wy += (pdy / pDist) * push;
          }
        }

        const twinkle = reduced
          ? 1
          : 0.72 + 0.28 * Math.sin(time * st.twinkleSpeed + st.twinklePhase);
        const alpha = st.baseAlpha * twinkle * galaxyReveal;
        if (alpha < 0.04) continue;

        const col = STAR_PALETTE[st.colorIdx];
        const r = st.size * (0.85 + Math.max(-0.2, starZoomShift * 0.5) * st.depth);

        ctx.fillStyle = `rgba(${col[0]}, ${col[1]}, ${col[2]}, ${alpha})`;
        if (r < 1.25) {
          ctx.fillRect(wx - r * 0.5, wy - r * 0.5, r, r);
        } else {
          ctx.beginPath();
          ctx.arc(wx, wy, r, 0, Math.PI * 2);
          ctx.fill();
        }

        // Occasional bright hero star soft halo + minimal cross glint
        if (st.hero && alpha > 0.38) {
          const glint = r * (2.6 + (reduced ? 0 : Math.sin(time * st.twinkleSpeed * 1.4 + st.twinklePhase) * 0.9));
          ctx.fillStyle = `rgba(${col[0]}, ${col[1]}, ${col[2]}, ${alpha * 0.22})`;
          ctx.beginPath();
          ctx.arc(wx, wy, glint, 0, Math.PI * 2);
          ctx.fill();

          ctx.strokeStyle = `rgba(${col[0]}, ${col[1]}, ${col[2]}, ${alpha * 0.36})`;
          ctx.lineWidth = 0.65;
          ctx.beginPath();
          ctx.moveTo(wx - glint * 1.4, wy);
          ctx.lineTo(wx + glint * 1.4, wy);
          ctx.moveTo(wx, wy - glint * 1.4);
          ctx.lineTo(wx, wy + glint * 1.4);
          ctx.stroke();
        }
      }

      // ─── LAYER 2B: Drifting tumbling asteroids ───
      for (let i = 0; i < asteroids.length; i++) {
        const ast = asteroids[i];
        if (!reduced) {
          ast.x += ast.vx * dt * speed;
          ast.y += ast.vy * dt * speed;
          ast.angle += ast.rotSpeed * dt * speed;
          const pad = ast.radius * 3;
          if (ast.x < -pad) ast.x = width + pad;
          else if (ast.x > width + pad) ast.x = -pad;
          if (ast.y < -pad) ast.y = height + pad;
          else if (ast.y > height + pad) ast.y = -pad;
        }
        const ax = ((ast.x - cam.x * ast.depth * 0.09 - cam.parallaxX * 18 * ast.depth) % (width + 40) + (width + 40)) % (width + 40) - 20;
        const ay = ((ast.y - cam.y * ast.depth * 0.09 - cam.parallaxY * 14 * ast.depth) % (height + 40) + (height + 40)) % (height + 40) - 20;

        ctx.save();
        ctx.translate(ax, ay);
        ctx.rotate(ast.angle);
        ctx.beginPath();
        for (let vi = 0; vi < ast.verts.length; vi++) {
          const v = ast.verts[vi];
          const px = Math.cos(v.a) * ast.radius * v.r;
          const py = Math.sin(v.a) * ast.radius * v.r;
          if (vi === 0) ctx.moveTo(px, py);
          else ctx.lineTo(px, py);
        }
        ctx.closePath();
        ctx.fillStyle = `rgba(30, 41, 66, ${ast.alpha * galaxyReveal})`;
        ctx.fill();
        ctx.strokeStyle = `rgba(148, 197, 255, ${ast.alpha * 0.45 * galaxyReveal})`;
        ctx.lineWidth = 0.7;
        ctx.stroke();
        ctx.restore();
      }

      // ─── LAYER 2C: Cinematic comets with glowing tapered tails ───
      if (!reduced) {
        for (let i = 0; i < comets.length; i++) {
          const c = comets[i];
          if (c.cooldown > 0) {
            c.cooldown -= dt * speed;
            continue;
          }
          c.x += c.vx * dt * speed;
          c.y += c.vy * dt * speed;

          const spd = Math.hypot(c.vx, c.vy) || 1;
          const tx = c.x - (c.vx / spd) * c.length;
          const ty = c.y - (c.vy / spd) * c.length;

          const tailGrad = ctx.createLinearGradient(c.x, c.y, tx, ty);
          tailGrad.addColorStop(0, `rgba(${c.color}, ${c.alpha * galaxyReveal})`);
          tailGrad.addColorStop(0.28, `rgba(${c.color}, ${c.alpha * 0.35 * galaxyReveal})`);
          tailGrad.addColorStop(1, `rgba(${c.color}, 0)`);

          ctx.strokeStyle = tailGrad;
          ctx.lineWidth = c.size * 1.4;
          ctx.lineCap = 'round';
          ctx.beginPath();
          ctx.moveTo(c.x, c.y);
          ctx.lineTo(tx, ty);
          ctx.stroke();

          // Bright icy head glow
          const headGrad = ctx.createRadialGradient(c.x, c.y, 0, c.x, c.y, c.size * 5.2);
          headGrad.addColorStop(0, `rgba(255, 255, 255, ${c.alpha * galaxyReveal})`);
          headGrad.addColorStop(0.4, `rgba(${c.color}, ${c.alpha * 0.45 * galaxyReveal})`);
          headGrad.addColorStop(1, 'rgba(0, 0, 0, 0)');
          ctx.fillStyle = headGrad;
          ctx.beginPath();
          ctx.arc(c.x, c.y, c.size * 5.2, 0, Math.PI * 2);
          ctx.fill();

          // Respawn off-screen with random stagger
          if (c.x < -c.length - 120 || c.y > height + c.length + 120) {
            comets[i] = spawnComet(2.5 + Math.random() * 6.5);
          }
        }
      }

      // ─── WORLD CAMERA TRANSFORM ───
      const introZoomScale = introP < 1 ? 0.8 + 0.2 * (1 - Math.pow(1 - introP, 3)) : 1;
      const activeZoom = cam.zoom * introZoomScale;
      const worldParallaxX = cam.parallaxX * (12 / Math.max(0.5, activeZoom));
      const worldParallaxY = cam.parallaxY * (10 / Math.max(0.5, activeZoom));

      ctx.translate(width / 2, height / 2);
      ctx.scale(activeZoom, activeZoom);
      ctx.translate(-(cam.x + worldParallaxX), -(cam.y + worldParallaxY));

      // Background grid removed for clean cinematic galaxy atmosphere

      // Soft cursor physical interaction aura inside world space
      if (pointerActive && introP > 0.72 && !isDragging && !reduced) {
        const auraR = isMobile ? 95 : 155;
        const aura = ctx.createRadialGradient(
          prevPointerWorldX,
          prevPointerWorldY,
          0,
          prevPointerWorldX,
          prevPointerWorldY,
          auraR
        );
        aura.addColorStop(0, 'rgba(103, 232, 249, 0.065)');
        aura.addColorStop(0.55, 'rgba(96, 165, 250, 0.02)');
        aura.addColorStop(1, 'rgba(0, 0, 0, 0)');
        ctx.fillStyle = aura;
        ctx.beginPath();
        ctx.arc(prevPointerWorldX, prevPointerWorldY, auraR, 0, Math.PI * 2);
        ctx.fill();
      }

      // Focus neighborhood lookup (zero allocation)
      const focusId = hoveredRef.current || selectedRef.current;
      connectedSet.clear();
      if (focusId) {
        connectedSet.add(focusId);
        for (let i = 0; i < simEdges.length; i++) {
          const e = simEdges[i];
          if (e.sourceId === focusId) connectedSet.add(e.targetId);
          else if (e.targetId === focusId) connectedSet.add(e.sourceId);
        }
      }

      // ─── LAYER 3: Dynamic Direct, Derived & Contextual Connections ───
      const edgeReveal = Math.max(0, Math.min(1, (introP - 0.16) / 0.56));
      const baseEdgeOpacity = visuals.edgeOpacity ?? 0.28;
      const glow = Math.max(0, Math.min(1.5, visuals.glowIntensity ?? 0.85));

      if (edgeReveal > 0.01 && simNodes.length > 0) {
        if (edgeAlphas.length !== simEdges.length) {
          edgeAlphas = new Float32Array(simEdges.length);
        }
        const alphaEase = reduced ? 1 : Math.min(1, dt * 8.5);
        for (let i = 0; i < simEdges.length; i++) {
          const edge = simEdges[i];
          const a = simNodes[edge.sourceIdx];
          const b = simNodes[edge.targetIdx];
          if (!a || !b) continue;

          const isConnectedToFocus =
            Boolean(focusId) && (edge.sourceId === focusId || edge.targetId === focusId);
          const dimEdge = Boolean(focusId) && !isConnectedToFocus;

          // Distance-based subtle fading so long cross-links stay refined
          const dist = Math.hypot(b.x - a.x, b.y - a.y);
          const distFade = Math.max(0.38, Math.min(1, 1 - Math.max(0, dist - 260) / 980));

          let targetAlpha: number;
          let lineW: number;
          if (isConnectedToFocus) {
            targetAlpha = edge.kind === 'direct' ? 0.94 : edge.kind === 'derived' ? 0.72 : 0.45;
            lineW = edge.kind === 'direct' ? 2.0 : edge.kind === 'derived' ? 1.45 : 1.0;
          } else if (dimEdge) {
            targetAlpha = edge.kind === 'direct' ? 0.06 : 0.025;
            lineW = 0.7;
          } else if (edge.kind === 'direct') {
            targetAlpha = baseEdgeOpacity * (edge.strength >= 1.2 ? 1.35 : 0.95) * distFade;
            lineW = edge.baseWeight;
          } else if (edge.kind === 'derived') {
            targetAlpha = baseEdgeOpacity * 0.62 * distFade;
            lineW = edge.baseWeight;
          } else {
            targetAlpha = baseEdgeOpacity * 0.28 * distFade;
            lineW = edge.baseWeight;
          }

          // Smooth opacity transition when connections brighten or dim
          const prevAlpha = edgeAlphas[i];
          const lineAlpha = prevAlpha === 0 && introP < 0.75
            ? targetAlpha
            : prevAlpha + (targetAlpha - prevAlpha) * alphaEase;
          edgeAlphas[i] = lineAlpha;

          if (lineAlpha < 0.015) continue;

          const ex = a.x + (b.x - a.x) * edgeReveal;
          const ey = a.y + (b.y - a.y) * edgeReveal;

          const style = edge.style || visuals.connectionStyle || 'solid';
          ctx.setLineDash(
            style === 'dashed'
              ? [6 / activeZoom, 6 / activeZoom]
              : style === 'dotted'
              ? [2 / activeZoom, 5 / activeZoom]
              : []
          );

          // Subtle glow stroke beneath important or focused connections
          if ((isConnectedToFocus && edge.kind !== 'contextual') || (edge.kind === 'direct' && edge.strength >= 1.3 && glow > 0.3)) {
            ctx.strokeStyle = hexToRgba(edge.color, lineAlpha * 0.24 * glow * edgeReveal);
            ctx.lineWidth = (lineW + 3.2) / Math.max(0.65, activeZoom);
            ctx.beginPath();
            ctx.moveTo(a.x, a.y);
            if (edge.curved) {
              const cp = getEdgeControlPoint(a.x, a.y, ex, ey, edge.curveSign, edge.curveAmount);
              ctx.quadraticCurveTo(cp.cx, cp.cy, ex, ey);
            } else {
              ctx.lineTo(ex, ey);
            }
            ctx.stroke();
          }

          ctx.strokeStyle = hexToRgba(edge.color, lineAlpha * edgeReveal);
          ctx.lineWidth = lineW / Math.max(0.65, activeZoom);
          ctx.beginPath();
          ctx.moveTo(a.x, a.y);
          if (edge.curved) {
            const cp = getEdgeControlPoint(a.x, a.y, ex, ey, edge.curveSign, edge.curveAmount);
            ctx.quadraticCurveTo(cp.cx, cp.cy, ex, ey);
          } else {
            ctx.lineTo(ex, ey);
          }
          ctx.stroke();
        }
        ctx.setLineDash([]);
      }

      // ─── Animated light pulses travelling along edges ───
      if (introP > 0.65 && simEdges.length > 0 && !reduced) {
        for (let i = 0; i < pulses.length; i++) {
          const pulse = pulses[i];
          const edge = simEdges[pulse.edgeIdx % simEdges.length];
          const a = simNodes[edge.sourceIdx];
          const b = simNodes[edge.targetIdx];
          if (!a || !b) continue;

          pulse.t += pulse.speed * speed * (edge.kind === 'direct' ? 1.05 : 0.72);
          if (pulse.t > 1) {
            pulse.t = 0;
            pulse.edgeIdx = Math.floor(Math.random() * simEdges.length);
          }

          const isDim = Boolean(focusId) && edge.sourceId !== focusId && edge.targetId !== focusId;
          if (isDim || edge.kind === 'contextual') continue;

          const u = pulse.reverse ? 1 - pulse.t : pulse.t;
          let px: number;
          let py: number;
          if (edge.curved) {
            const cp = getEdgeControlPoint(a.x, a.y, b.x, b.y, edge.curveSign, edge.curveAmount);
            const inv = 1 - u;
            px = inv * inv * a.x + 2 * inv * u * cp.cx + u * u * b.x;
            py = inv * inv * a.y + 2 * inv * u * cp.cy + u * u * b.y;
          } else {
            px = a.x + (b.x - a.x) * u;
            py = a.y + (b.y - a.y) * u;
          }

          const r = (edge.kind === 'direct' ? 2.4 : 1.7) / Math.max(0.55, activeZoom);
          ctx.fillStyle = hexToRgba(edge.color || '#67e8f9', edge.kind === 'direct' ? 0.9 : 0.58);
          ctx.beginPath();
          ctx.arc(px, py, r, 0, Math.PI * 2);
          ctx.fill();
        }
      }

      // ─── LAYER 4: Free-Moving Constellation Nodes & Smart Labels ───
      const nodeReveal = Math.max(0, Math.min(1, (introP - 0.34) / 0.46));
      const labelMode = visuals.showLabelsMode || 'smart';

      if (nodeReveal > 0.01 && simNodes.length > 0) {
        if (drawOrder.length !== simNodes.length) {
          drawOrder.length = simNodes.length;
          for (let i = 0; i < simNodes.length; i++) drawOrder[i] = i;
          drawOrder.sort((ia, ib) => simNodes[ia].data.size - simNodes[ib].data.size);
        }

        for (let oi = 0; oi < drawOrder.length; oi++) {
          const simNode = simNodes[drawOrder[oi]];
          const node = simNode.data;
          const isFocus = node.id === focusId;
          const isNeighbor = connectedSet.has(node.id);
          const isDim = Boolean(focusId) && !isNeighbor;

          const baseAlpha = isDim ? 0.18 : 1;
          const alpha = baseAlpha * nodeReveal;

          const breathe =
            !reduced && (node.type === 'identity' || node.type === 'destination')
              ? 1 + Math.sin(time * 2.1 + node.order) * 0.045
              : 1;
          const size = node.size * breathe * (isFocus ? 1.2 : 1);

          // Soft halo glow
          if (
            glow > 0.05 &&
            (isFocus ||
              node.type === 'identity' ||
              node.type === 'destination' ||
              node.type === 'category' ||
              node.type === 'project')
          ) {
            const haloR = size * (node.type === 'identity' ? 3.4 : 2.7);
            const halo = ctx.createRadialGradient(simNode.x, simNode.y, size * 0.2, simNode.x, simNode.y, haloR);
            halo.addColorStop(0, hexToRgba(node.color, (isFocus ? 0.45 : 0.24) * glow * alpha));
            halo.addColorStop(1, 'rgba(0,0,0,0)');
            ctx.fillStyle = halo;
            ctx.beginPath();
            ctx.arc(simNode.x, simNode.y, haloR, 0, Math.PI * 2);
            ctx.fill();
          }

          ctx.save();
          ctx.globalAlpha = alpha;
          ctx.translate(simNode.x, simNode.y);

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
              ctx.strokeStyle = hexToRgba(node.color, 0.82);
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

            ctx.fillText(node.label.toUpperCase(), simNode.x, simNode.y + size + 7 / Math.max(0.65, activeZoom));

            if (node.type === 'destination' && node.metadata?.subtitle && activeZoom > 0.48) {
              ctx.font = `400 ${worldFontSize * 0.72}px ${fontFamily}`;
              ctx.fillStyle = `rgba(148, 163, 184, ${labelAlpha * 0.85})`;
              ctx.fillText(
                node.metadata.subtitle,
                simNode.x,
                simNode.y + size + 7 / Math.max(0.65, activeZoom) + worldFontSize * 1.25
              );
            }
          }
        }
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
      canvas.removeEventListener('pointerleave', onPointerLeave);
      canvas.removeEventListener('dblclick', onDoubleClick);
      canvas.removeEventListener('wheel', onWheel);
    };
  }, [introProgressRef]);

  return (
    <canvas
      ref={canvasRef}
      aria-label="MR TECHNIQUES interactive galaxy identity network canvas"
      className="block w-full h-full touch-none cursor-grab"
    />
  );
}

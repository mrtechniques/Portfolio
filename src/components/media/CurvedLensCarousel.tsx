'use client';

import React, { useEffect, useRef, useState, useCallback } from 'react';
import Image from 'next/image';
import { motion, AnimatePresence, useReducedMotion } from 'framer-motion';
import { ChevronLeft, ChevronRight, X } from 'lucide-react';
import { MediaPhotoAsset } from '@/types/media';

interface CurvedLensCarouselProps {
  photos: MediaPhotoAsset[];
  initialPhotoId: string;
  onClose: (lastPhotoId: string) => void;
}

const VERTEX_SHADER = `
  attribute vec2 a_pos;
  attribute vec2 a_uv;

  uniform vec2 u_resolution;
  uniform vec2 u_planeSize;
  uniform float u_offsetX;
  uniform float u_offsetY;
  uniform float u_tilt;
  uniform float u_curveStrength;

  varying vec2 v_uv;
  varying float v_dist;

  void main() {
    v_uv = a_uv;

    // Gentle local micro-tilt for organic floating feel
    float c = cos(u_tilt);
    float s = sin(u_tilt);
    vec2 scaled = a_pos * u_planeSize;
    vec2 local = vec2(scaled.x * c - scaled.y * s, scaled.x * s + scaled.y * c);

    float worldX = local.x + u_offsetX;
    float halfW = max(u_resolution.x * 0.5, 1.0);
    float normX = worldX / halfW;

    v_dist = abs(normX);

    // Cylindrical curved lens bend into depth
    float zCurve = -u_curveStrength * normX * normX * 220.0;
    float perspective = 1.0 / (1.0 - zCurve / 1020.0);

    // Subtle vertical pinch on curved edges
    float pinchY = 1.0 - min(v_dist * 0.11, 0.24);
    float bowY = -normX * normX * local.y * 0.035;

    float screenX = worldX * perspective;
    float screenY = (local.y * pinchY + bowY + u_offsetY) * perspective;

    vec2 clip = vec2(screenX / halfW, screenY / max(u_resolution.y * 0.5, 1.0));
    gl_Position = vec4(clip, clamp(v_dist * 0.25, 0.0, 0.99), 1.0);
  }
`;

const FRAGMENT_SHADER = `
  precision mediump float;

  uniform sampler2D u_tex;
  uniform float u_opacity;
  uniform float u_blur;
  uniform float u_chroma;
  uniform vec2 u_texelSize;

  varying vec2 v_uv;
  varying float v_dist;

  void main() {
    vec2 uv = vec2(v_uv.x, 1.0 - v_uv.y);

    // Subtle chromatic fringe increasing toward curved outer edges
    float ca = u_chroma * smoothstep(0.24, 1.3, v_dist);
    vec2 caDir = vec2(ca, 0.0);

    float b = u_blur;
    vec3 col;
    if (b > 0.0005) {
      vec2 stepX = u_texelSize * b * 12.0;
      vec2 stepY = u_texelSize * b * 8.0;

      float r = (
        texture2D(u_tex, uv + caDir).r * 0.36 +
        texture2D(u_tex, uv + caDir + vec2(stepX.x, 0.0)).r * 0.16 +
        texture2D(u_tex, uv + caDir - vec2(stepX.x, 0.0)).r * 0.16 +
        texture2D(u_tex, uv + caDir + vec2(0.0, stepY.y)).r * 0.16 +
        texture2D(u_tex, uv + caDir - vec2(0.0, stepY.y)).r * 0.16
      );
      float g = (
        texture2D(u_tex, uv).g * 0.36 +
        texture2D(u_tex, uv + vec2(stepX.x, 0.0)).g * 0.16 +
        texture2D(u_tex, uv - vec2(stepX.x, 0.0)).g * 0.16 +
        texture2D(u_tex, uv + vec2(0.0, stepY.y)).g * 0.16 +
        texture2D(u_tex, uv - vec2(0.0, stepY.y)).g * 0.16
      );
      float bl = (
        texture2D(u_tex, uv - caDir).b * 0.36 +
        texture2D(u_tex, uv - caDir + vec2(stepX.x, 0.0)).b * 0.16 +
        texture2D(u_tex, uv - caDir - vec2(stepX.x, 0.0)).b * 0.16 +
        texture2D(u_tex, uv - caDir + vec2(0.0, stepY.y)).b * 0.16 +
        texture2D(u_tex, uv - caDir - vec2(0.0, stepY.y)).b * 0.16
      );
      col = vec3(r, g, bl);
    } else {
      col = vec3(
        texture2D(u_tex, uv + caDir).r,
        texture2D(u_tex, uv).g,
        texture2D(u_tex, uv - caDir).b
      );
    }

    float dim = 1.0 - clamp(v_dist * 0.24, 0.0, 0.5);
    gl_FragColor = vec4(col * dim, u_opacity);
  }
`;

function createShader(gl: WebGLRenderingContext, type: number, source: string) {
  const shader = gl.createShader(type);
  if (!shader) return null;
  gl.shaderSource(shader, source);
  gl.compileShader(shader);
  if (!gl.getShaderParameter(shader, gl.COMPILE_STATUS)) {
    gl.deleteShader(shader);
    return null;
  }
  return shader;
}

function createProgram(gl: WebGLRenderingContext, vsSrc: string, fsSrc: string) {
  const vs = createShader(gl, gl.VERTEX_SHADER, vsSrc);
  const fs = createShader(gl, gl.FRAGMENT_SHADER, fsSrc);
  if (!vs || !fs) return null;
  const program = gl.createProgram();
  if (!program) return null;
  gl.attachShader(program, vs);
  gl.attachShader(program, fs);
  gl.linkProgram(program);
  gl.deleteShader(vs);
  gl.deleteShader(fs);
  if (!gl.getProgramParameter(program, gl.LINK_STATUS)) {
    gl.deleteProgram(program);
    return null;
  }
  return program;
}

function createSubdividedPlane(segX: number, segY: number) {
  const positions: number[] = [];
  const uvs: number[] = [];
  const indices: number[] = [];

  for (let y = 0; y <= segY; y++) {
    const v = y / segY;
    for (let x = 0; x <= segX; x++) {
      const u = x / segX;
      positions.push(u - 0.5, v - 0.5);
      uvs.push(u, v);
    }
  }

  for (let y = 0; y < segY; y++) {
    for (let x = 0; x < segX; x++) {
      const a = y * (segX + 1) + x;
      const b = a + 1;
      const c = a + (segX + 1);
      const d = c + 1;
      indices.push(a, b, c, b, d, c);
    }
  }

  return {
    positions: new Float32Array(positions),
    uvs: new Float32Array(uvs),
    indices: new Uint16Array(indices),
  };
}

function wrapIndex(index: number, length: number): number {
  if (length <= 0) return 0;
  return ((index % length) + length) % length;
}

/** Fit natural aspect ratio cleanly inside maxW x maxH box */
function fitBox(aspect: number, maxW: number, maxH: number): { w: number; h: number } {
  let h = maxH;
  let w = h * aspect;
  if (w > maxW) {
    w = maxW;
    h = w / aspect;
  }
  return { w, h };
}

export default function CurvedLensCarousel({
  photos,
  initialPhotoId,
  onClose,
}: CurvedLensCarouselProps) {
  const total = photos.length;
  const initialIndex = Math.max(
    0,
    photos.findIndex((p) => p.id === initialPhotoId)
  );

  const [activeIndex, setActiveIndex] = useState(initialIndex);
  const [webglFailed, setWebglFailed] = useState(false);

  const stageRef = useRef<HTMLDivElement | null>(null);
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const closeButtonRef = useRef<HTMLButtonElement | null>(null);

  // Spring physics refs
  const positionRef = useRef<number>(initialIndex);
  const targetRef = useRef<number>(initialIndex);
  const velocityRef = useRef<number>(0);
  const activeIndexRef = useRef<number>(initialIndex);

  // Mouse-pointer follow + subtle shake impulse refs (zero re-renders)
  const pointerTargetRef = useRef({ x: 0, y: 0 });
  const pointerSmoothRef = useRef({ x: 0, y: 0 });
  const shakeImpulseRef = useRef(0);

  // Pointer drag / flick tracking
  const isDraggingRef = useRef(false);
  const dragStartXRef = useRef(0);
  const dragStartPosRef = useRef(0);
  const lastPointerXRef = useRef(0);
  const lastPointerTimeRef = useRef(0);
  const pointerVelocityRef = useRef(0);
  const movedDistanceRef = useRef(0);

  const prefersReducedMotion = useReducedMotion();
  const useFallback = webglFailed || Boolean(prefersReducedMotion);

  const activePhoto = photos[activeIndex] || photos[0];
  const activePhotoId = activePhoto?.id || initialPhotoId;

  const handleClose = useCallback(() => {
    onClose(activePhotoId);
  }, [activePhotoId, onClose]);

  const stepTo = useCallback(
    (delta: number) => {
      if (total <= 1) return;
      targetRef.current = Math.round(targetRef.current) + delta;
      // Add subtle tactile shake impulse on navigation
      shakeImpulseRef.current = Math.min(1, shakeImpulseRef.current + 0.55);
      if (useFallback) {
        const nextIdx = wrapIndex(activeIndexRef.current + delta, total);
        activeIndexRef.current = nextIdx;
        setActiveIndex(nextIdx);
      }
    },
    [total, useFallback]
  );

  // Lock background scroll & keyboard controls
  useEffect(() => {
    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    document.body.classList.add('media-fullscreen-open');

    const focusTimer = setTimeout(() => {
      closeButtonRef.current?.focus({ preventScroll: true });
    }, 60);

    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        e.preventDefault();
        handleClose();
      } else if (e.key === 'ArrowRight') {
        e.preventDefault();
        stepTo(1);
      } else if (e.key === 'ArrowLeft') {
        e.preventDefault();
        stepTo(-1);
      }
    };

    window.addEventListener('keydown', handleKeyDown);
    return () => {
      clearTimeout(focusTimer);
      document.body.style.overflow = previousOverflow;
      document.body.classList.remove('media-fullscreen-open');
      window.removeEventListener('keydown', handleKeyDown);
    };
  }, [handleClose, stepTo]);

  // Preload adjacent images
  useEffect(() => {
    if (total <= 1) return;
    [-2, -1, 1, 2].forEach((offset) => {
      const p = photos[wrapIndex(activeIndex + offset, total)];
      if (!p) return;
      const img = new window.Image();
      img.crossOrigin = 'anonymous';
      img.src = p.url;
    });
  }, [activeIndex, photos, total]);

  // Pure WebGL Curved Lens Engine with guaranteed non-overlapping spacing, shake & pointer follow
  useEffect(() => {
    if (useFallback) return;
    const canvas = canvasRef.current;
    const stage = stageRef.current;
    if (!canvas || !stage) return;

    const gl = canvas.getContext('webgl', {
      alpha: true,
      antialias: true,
      premultipliedAlpha: false,
    });

    if (!gl) {
      queueMicrotask(() => setWebglFailed(true));
      return;
    }

    const program = createProgram(gl, VERTEX_SHADER, FRAGMENT_SHADER);
    if (!program) {
      queueMicrotask(() => setWebglFailed(true));
      return;
    }

    const mesh = createSubdividedPlane(28, 12);
    const posBuf = gl.createBuffer();
    gl.bindBuffer(gl.ARRAY_BUFFER, posBuf);
    gl.bufferData(gl.ARRAY_BUFFER, mesh.positions, gl.STATIC_DRAW);

    const uvBuf = gl.createBuffer();
    gl.bindBuffer(gl.ARRAY_BUFFER, uvBuf);
    gl.bufferData(gl.ARRAY_BUFFER, mesh.uvs, gl.STATIC_DRAW);

    const idxBuf = gl.createBuffer();
    gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, idxBuf);
    gl.bufferData(gl.ELEMENT_ARRAY_BUFFER, mesh.indices, gl.STATIC_DRAW);

    const aPos = gl.getAttribLocation(program, 'a_pos');
    const aUv = gl.getAttribLocation(program, 'a_uv');
    const uResolution = gl.getUniformLocation(program, 'u_resolution');
    const uPlaneSize = gl.getUniformLocation(program, 'u_planeSize');
    const uOffsetX = gl.getUniformLocation(program, 'u_offsetX');
    const uOffsetY = gl.getUniformLocation(program, 'u_offsetY');
    const uTilt = gl.getUniformLocation(program, 'u_tilt');
    const uCurveStrength = gl.getUniformLocation(program, 'u_curveStrength');
    const uTex = gl.getUniformLocation(program, 'u_tex');
    const uOpacity = gl.getUniformLocation(program, 'u_opacity');
    const uBlur = gl.getUniformLocation(program, 'u_blur');
    const uChroma = gl.getUniformLocation(program, 'u_chroma');
    const uTexelSize = gl.getUniformLocation(program, 'u_texelSize');

    const textures = new Map<
      string,
      { tex: WebGLTexture; ready: boolean; aspect: number; img: HTMLImageElement; w: number; h: number }
    >();

    let disposed = false;

    const getTexture = (photo: MediaPhotoAsset) => {
      const existing = textures.get(photo.id);
      if (existing) return existing;

      const tex = gl.createTexture();
      if (!tex) return null;

      gl.bindTexture(gl.TEXTURE_2D, tex);
      gl.texImage2D(
        gl.TEXTURE_2D,
        0,
        gl.RGBA,
        1,
        1,
        0,
        gl.RGBA,
        gl.UNSIGNED_BYTE,
        new Uint8Array([16, 16, 20, 255])
      );
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);

      const entry = {
        tex,
        ready: false,
        aspect: Math.max(0.45, Math.min(2.2, photo.width / Math.max(1, photo.height))),
        img: new window.Image(),
        w: photo.width || 1200,
        h: photo.height || 800,
      };

      entry.img.crossOrigin = 'anonymous';
      entry.img.onload = () => {
        if (disposed) return;
        gl.bindTexture(gl.TEXTURE_2D, tex);
        try {
          gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, entry.img);
          entry.ready = true;
          entry.w = entry.img.naturalWidth || entry.w;
          entry.h = entry.img.naturalHeight || entry.h;
          entry.aspect = Math.max(0.45, Math.min(2.2, entry.w / Math.max(1, entry.h)));
        } catch {
          // Safe ignore on tainted canvas
        }
      };
      entry.img.src = photo.url;

      textures.set(photo.id, entry);
      return entry;
    };

    // Track pointer for smooth mouse-follow effect (fine pointers only)
    const isFinePointer = window.matchMedia('(pointer: fine)').matches;
    const handleWindowPointerMove = (e: PointerEvent) => {
      if (!isFinePointer) return;
      const nx = (e.clientX / window.innerWidth) * 2 - 1;
      const ny = (e.clientY / window.innerHeight) * 2 - 1;
      pointerTargetRef.current.x = Math.max(-1, Math.min(1, nx));
      pointerTargetRef.current.y = Math.max(-1, Math.min(1, ny));
    };
    const handleWindowPointerLeave = () => {
      pointerTargetRef.current.x = 0;
      pointerTargetRef.current.y = 0;
    };

    if (isFinePointer) {
      window.addEventListener('pointermove', handleWindowPointerMove, { passive: true });
      window.addEventListener('pointerleave', handleWindowPointerLeave);
    }

    let viewW = stage.clientWidth || window.innerWidth;
    let viewH = stage.clientHeight || window.innerHeight;

    const updateSize = () => {
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      viewW = stage.clientWidth || window.innerWidth;
      viewH = stage.clientHeight || window.innerHeight;
      canvas.width = Math.round(viewW * dpr);
      canvas.height = Math.round(viewH * dpr);
      gl.viewport(0, 0, canvas.width, canvas.height);
    };

    const resizeObserver = new ResizeObserver(updateSize);
    resizeObserver.observe(stage);
    updateSize();

    gl.enable(gl.BLEND);
    gl.blendFunc(gl.SRC_ALPHA, gl.ONE_MINUS_SRC_ALPHA);
    gl.enable(gl.DEPTH_TEST);

    let rafId = 0;
    const startTime = performance.now();

    const render = (now: number) => {
      if (disposed) return;

      const t = (now - startTime) * 0.001;

      // Damped spring carousel motion
      if (!isDraggingRef.current) {
        const diff = targetRef.current - positionRef.current;
        velocityRef.current += diff * 0.14;
        velocityRef.current *= 0.72;
        positionRef.current += velocityRef.current;
        if (Math.abs(diff) < 0.0008 && Math.abs(velocityRef.current) < 0.0008) {
          positionRef.current = targetRef.current;
          velocityRef.current = 0;
        }
      }

      // Smooth pointer follow interpolation
      pointerSmoothRef.current.x += (pointerTargetRef.current.x - pointerSmoothRef.current.x) * 0.07;
      pointerSmoothRef.current.y += (pointerTargetRef.current.y - pointerSmoothRef.current.y) * 0.07;

      // Decay tactile shake impulse smoothly
      shakeImpulseRef.current *= 0.9;
      if (shakeImpulseRef.current < 0.005) shakeImpulseRef.current = 0;

      const nearest = wrapIndex(Math.round(positionRef.current), total);
      if (nearest !== activeIndexRef.current) {
        activeIndexRef.current = nearest;
        setActiveIndex(nearest);
      }

      gl.clearColor(0, 0, 0, 0);
      gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT);

      gl.useProgram(program);
      gl.uniform2f(uResolution, viewW, viewH);
      gl.uniform1f(uCurveStrength, viewW < 768 ? 0.45 : 0.68);

      gl.bindBuffer(gl.ARRAY_BUFFER, posBuf);
      gl.enableVertexAttribArray(aPos);
      gl.vertexAttribPointer(aPos, 2, gl.FLOAT, false, 0, 0);

      gl.bindBuffer(gl.ARRAY_BUFFER, uvBuf);
      gl.enableVertexAttribArray(aUv);
      gl.vertexAttribPointer(aUv, 2, gl.FLOAT, false, 0, 0);

      gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, idxBuf);

      const isMobile = viewW < 768;
      // Reserve clear center slot width so sides NEVER overlap the center image
      const centerMaxH = Math.min(viewH * (isMobile ? 0.78 : 0.84), 640);
      const centerMaxW = viewW * (isMobile ? 0.78 : 0.44);
      const sideMaxH = centerMaxH * (isMobile ? 0.66 : 0.68);
      const sideMaxW = viewW * (isMobile ? 0.5 : 0.24);
      const gap = isMobile ? 28 : Math.max(40, viewW * 0.042);

      const centerSlot = Math.round(positionRef.current);
      const visibleRadius = total === 1 ? 0 : total === 2 ? 1 : 2;

      // Compute exact box sizes for every visible slot to guarantee zero overlap
      const slotData = new Map<
        number,
        { photo: MediaPhotoAsset; entry: NonNullable<ReturnType<typeof getTexture>>; w: number; h: number }
      >();

      for (let offset = -visibleRadius; offset <= visibleRadius; offset++) {
        if (total === 2 && offset === 1 && centerSlot % 2 === 1) continue;
        const slot = centerSlot + offset;
        const photo = photos[wrapIndex(slot, total)];
        if (!photo) continue;
        const entry = getTexture(photo);
        if (!entry) continue;

        const absDelta = Math.abs(slot - positionRef.current);
        const blend = Math.min(1, absDelta);
        const maxW = centerMaxW + (sideMaxW - centerMaxW) * blend;
        const maxH = centerMaxH + (sideMaxH - centerMaxH) * blend;
        const { w, h } = fitBox(entry.aspect, maxW, maxH);
        slotData.set(slot, { photo, entry, w, h });
      }

      // Compute cumulative non-overlapping X positions outward from the center slot
      const slotOffsetX = new Map<number, number>();
      const frac = positionRef.current - centerSlot;
      const centerItem = slotData.get(centerSlot);
      const baseCenterX = centerItem ? -frac * (centerItem.w + gap) : 0;
      slotOffsetX.set(centerSlot, baseCenterX);

      // Right side cumulative layout
      let rightEdge = baseCenterX + (centerItem ? centerItem.w / 2 : 0);
      for (let offset = 1; offset <= visibleRadius; offset++) {
        const s = centerSlot + offset;
        const item = slotData.get(s);
        if (!item) continue;
        const cx = rightEdge + gap + item.w / 2;
        slotOffsetX.set(s, cx);
        rightEdge = cx + item.w / 2;
      }

      // Left side cumulative layout
      let leftEdge = baseCenterX - (centerItem ? centerItem.w / 2 : 0);
      for (let offset = 1; offset <= visibleRadius; offset++) {
        const s = centerSlot - offset;
        const item = slotData.get(s);
        if (!item) continue;
        const cx = leftEdge - gap - item.w / 2;
        slotOffsetX.set(s, cx);
        leftEdge = cx - item.w / 2;
      }

      // Subtle organic floating shake (dual-frequency sine + drag/flick impulse)
      const impulse = shakeImpulseRef.current;
      const shakeX = Math.sin(t * 26.0) * impulse * 5.0 + Math.sin(t * 1.1) * 1.8;
      const shakeY = Math.cos(t * 21.0) * impulse * 3.5 + Math.sin(t * 1.45) * 3.2;

      // Render back-to-front (outer sides first, center last)
      const orderedSlots = Array.from(slotData.keys()).sort(
        (a, b) => Math.abs(b - positionRef.current) - Math.abs(a - positionRef.current)
      );

      for (const slot of orderedSlots) {
        const item = slotData.get(slot);
        if (!item) continue;

        const delta = slot - positionRef.current;
        const absDelta = Math.abs(delta);
        const sideSign = delta < 0 ? -1 : delta > 0 ? 1 : 0;

        // Pointer follow amplitude: restrained on center, slightly richer on side frames
        const followX =
          absDelta < 0.2
            ? -pointerSmoothRef.current.x * 10
            : -pointerSmoothRef.current.x * (sideSign < 0 ? 22 : 28);
        const followY =
          absDelta < 0.2
            ? -pointerSmoothRef.current.y * 8
            : pointerSmoothRef.current.y * (sideSign < 0 ? -14 : 12);

        const floatPhase = slot * 1.7;
        const offsetX = (slotOffsetX.get(slot) ?? 0) + followX + shakeX * (absDelta < 0.2 ? 0.5 : 1);
        const offsetY =
          followY +
          shakeY * (absDelta < 0.2 ? 0.45 : 1) +
          Math.sin(t * 1.25 + floatPhase) * (absDelta < 0.2 ? 1.5 : 5.0);

        // Micro-tilt responding to pointer + subtle shake
        const tilt =
          pointerSmoothRef.current.x * (absDelta < 0.2 ? 0.008 : 0.022 * sideSign) +
          Math.sin(t * 18.0 + floatPhase) * impulse * 0.012;

        const opacity = Math.max(0.28, 1.0 - absDelta * 0.36);
        const blur = Math.max(0, (absDelta - 0.14) * 0.45);
        const chroma = Math.max(0, Math.min(0.01, (absDelta - 0.2) * 0.007));

        gl.activeTexture(gl.TEXTURE0);
        gl.bindTexture(gl.TEXTURE_2D, item.entry.tex);
        gl.uniform1i(uTex, 0);
        gl.uniform2f(uPlaneSize, item.w, item.h);
        gl.uniform1f(uOffsetX, offsetX);
        gl.uniform1f(uOffsetY, offsetY);
        gl.uniform1f(uTilt, tilt);
        gl.uniform1f(uOpacity, opacity);
        gl.uniform1f(uBlur, blur);
        gl.uniform1f(uChroma, chroma);
        gl.uniform2f(uTexelSize, 1 / Math.max(1, item.entry.w), 1 / Math.max(1, item.entry.h));

        gl.drawElements(gl.TRIANGLES, mesh.indices.length, gl.UNSIGNED_SHORT, 0);
      }

      rafId = requestAnimationFrame(render);
    };

    rafId = requestAnimationFrame(render);

    return () => {
      disposed = true;
      cancelAnimationFrame(rafId);
      resizeObserver.disconnect();
      if (isFinePointer) {
        window.removeEventListener('pointermove', handleWindowPointerMove);
        window.removeEventListener('pointerleave', handleWindowPointerLeave);
      }
      textures.forEach((entry) => {
        entry.img.src = '';
        gl.deleteTexture(entry.tex);
      });
      textures.clear();
      gl.deleteBuffer(posBuf);
      gl.deleteBuffer(uvBuf);
      gl.deleteBuffer(idxBuf);
      gl.deleteProgram(program);
    };
  }, [photos, total, useFallback]);

  const handlePointerDown = (e: React.PointerEvent<HTMLDivElement>) => {
    if (total <= 1) return;
    isDraggingRef.current = true;
    dragStartXRef.current = e.clientX;
    dragStartPosRef.current = positionRef.current;
    lastPointerXRef.current = e.clientX;
    lastPointerTimeRef.current = performance.now();
    pointerVelocityRef.current = 0;
    movedDistanceRef.current = 0;
    velocityRef.current = 0;
    e.currentTarget.setPointerCapture(e.pointerId);
  };

  const handlePointerMove = (e: React.PointerEvent<HTMLDivElement>) => {
    if (!isDraggingRef.current) return;
    const stageWidth = stageRef.current?.clientWidth || window.innerWidth;
    const pxPerSlide = Math.max(220, stageWidth * (stageWidth < 768 ? 0.72 : 0.42));

    const dx = e.clientX - dragStartXRef.current;
    movedDistanceRef.current = Math.max(movedDistanceRef.current, Math.abs(dx));

    positionRef.current = dragStartPosRef.current - dx / pxPerSlide;
    targetRef.current = positionRef.current;

    const now = performance.now();
    const dt = Math.max(8, now - lastPointerTimeRef.current);
    pointerVelocityRef.current = (e.clientX - lastPointerXRef.current) / dt;
    lastPointerXRef.current = e.clientX;
    lastPointerTimeRef.current = now;
  };

  const handlePointerUp = (e: React.PointerEvent<HTMLDivElement>) => {
    if (!isDraggingRef.current) return;
    isDraggingRef.current = false;

    try {
      e.currentTarget.releasePointerCapture(e.pointerId);
    } catch {
      // Ignore if already released
    }

    if (movedDistanceRef.current < 8) {
      const rect = stageRef.current?.getBoundingClientRect();
      if (rect) {
        const relX = (e.clientX - rect.left) / rect.width;
        if (relX < 0.28) stepTo(-1);
        else if (relX > 0.72) stepTo(1);
      }
      return;
    }

    const flickBoost = -pointerVelocityRef.current * 0.42;
    targetRef.current = Math.round(positionRef.current + flickBoost);
    shakeImpulseRef.current = Math.min(1, Math.abs(pointerVelocityRef.current) * 0.45);
    if (useFallback && Math.abs(flickBoost) > 0.18) {
      stepTo(flickBoost > 0 ? 1 : -1);
    }
  };

  const fallbackPrev = total >= 3 ? photos[wrapIndex(activeIndex - 1, total)] : null;
  const fallbackNext = total >= 2 ? photos[wrapIndex(activeIndex + 1, total)] : null;

  return (
    <motion.div
      key="curved-lens-carousel"
      initial={prefersReducedMotion ? { opacity: 1 } : { opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0 }}
      transition={{ duration: 0.28 }}
      role="dialog"
      aria-modal="true"
      aria-label={`Fullscreen viewer: ${activePhoto.title}`}
      className="fixed inset-0 z-[9999] bg-[#050507]/98 backdrop-blur-md flex flex-col overflow-hidden select-none"
    >
      {/* Top Bar */}
      <div className="relative z-30 flex items-center justify-between px-5 sm:px-8 h-16 shrink-0">
        <div className="flex items-center gap-3 text-[11px] tracking-[0.2em] uppercase text-[#f4f1ea]/55 tabular-nums">
          <span className="text-[#f4f1ea]">
            {String(activeIndex + 1).padStart(2, '0')} / {String(total).padStart(2, '0')}
          </span>
          {activePhoto.eventName && (
            <span className="hidden sm:inline text-[#f4f1ea]/40">
              — {activePhoto.eventName}
            </span>
          )}
        </div>

        <button
          ref={closeButtonRef}
          type="button"
          onClick={handleClose}
          aria-label="Close fullscreen gallery"
          className="btn-editorial-glass"
        >
          <span className="hidden sm:inline">Close</span>
          <X className="w-3.5 h-3.5" />
        </button>
      </div>

      {/* Main Curved Lens Stage */}
      <div
        ref={stageRef}
        onPointerDown={handlePointerDown}
        onPointerMove={handlePointerMove}
        onPointerUp={handlePointerUp}
        onPointerCancel={handlePointerUp}
        className="relative flex-1 min-h-0 w-full cursor-grab active:cursor-grabbing touch-pan-y flex items-center justify-center"
      >
        {!useFallback ? (
          <canvas
            ref={canvasRef}
            className="w-full h-full block"
            aria-hidden="true"
          />
        ) : (
          <div className="relative w-full h-full flex items-center justify-center gap-8 lg:gap-12 px-6 sm:px-16">
            {fallbackPrev && (
              <button
                type="button"
                onClick={() => stepTo(-1)}
                aria-label={`Previous photograph: ${fallbackPrev.title}`}
                className="hidden md:block shrink-0 w-[20vw] max-w-[260px] opacity-40 blur-[4px] hover:opacity-70 transition-opacity cursor-pointer"
                style={{
                  aspectRatio: `${fallbackPrev.width} / ${fallbackPrev.height}`,
                  maxHeight: '46vh',
                }}
              >
                <Image
                  src={fallbackPrev.url}
                  alt={fallbackPrev.alt || fallbackPrev.title}
                  fill
                  sizes="22vw"
                  className="object-cover rounded-[2px]"
                />
              </button>
            )}

            <div className="relative flex-1 max-w-3xl h-full max-h-[68vh]">
              <AnimatePresence mode="wait">
                <motion.div
                  key={activePhoto.id}
                  initial={{ opacity: 0 }}
                  animate={{ opacity: 1 }}
                  exit={{ opacity: 0 }}
                  transition={{ duration: 0.2 }}
                  className="relative w-full h-full"
                >
                  <Image
                    src={activePhoto.url}
                    alt={activePhoto.alt || activePhoto.title}
                    fill
                    sizes="75vw"
                    priority
                    className="object-contain"
                  />
                </motion.div>
              </AnimatePresence>
            </div>

            {fallbackNext && (
              <button
                type="button"
                onClick={() => stepTo(1)}
                aria-label={`Next photograph: ${fallbackNext.title}`}
                className="hidden md:block shrink-0 w-[20vw] max-w-[260px] opacity-40 blur-[4px] hover:opacity-70 transition-opacity cursor-pointer"
                style={{
                  aspectRatio: `${fallbackNext.width} / ${fallbackNext.height}`,
                  maxHeight: '46vh',
                }}
              >
                <Image
                  src={fallbackNext.url}
                  alt={fallbackNext.alt || fallbackNext.title}
                  fill
                  sizes="22vw"
                  className="object-cover rounded-[2px]"
                />
              </button>
            )}
          </div>
        )}

        {total > 1 && (
          <>
            <button
              type="button"
              onClick={(e) => {
                e.stopPropagation();
                stepTo(-1);
              }}
              aria-label="Previous photograph"
              className="hidden sm:inline-flex btn-editorial-icon absolute left-4 lg:left-8 z-30"
            >
              <ChevronLeft className="w-4 h-4" />
            </button>
            <button
              type="button"
              onClick={(e) => {
                e.stopPropagation();
                stepTo(1);
              }}
              aria-label="Next photograph"
              className="hidden sm:inline-flex btn-editorial-icon absolute right-4 lg:right-8 z-30"
            >
              <ChevronRight className="w-4 h-4" />
            </button>
          </>
        )}
      </div>

      {/* Caption & Description Underneath */}
      <div className="relative z-30 shrink-0 px-5 sm:px-8 pt-4 pb-7 sm:pb-9">
        <div className="max-w-2xl mx-auto text-center space-y-1.5">
          <h3 className="font-display font-normal text-xl sm:text-2xl text-[#f4f1ea] tracking-wide">
            {activePhoto.title}
          </h3>
          {(activePhoto.description || activePhoto.caption) && (
            <p className="font-serif-editorial text-base sm:text-lg text-[#f4f1ea]/65 leading-relaxed">
              {activePhoto.description || activePhoto.caption}
            </p>
          )}

          {total > 1 && (
            <div className="flex sm:hidden items-center justify-center gap-6 pt-3">
              <button
                type="button"
                onClick={() => stepTo(-1)}
                aria-label="Previous photograph"
                className="btn-editorial-icon"
              >
                <ChevronLeft className="w-4 h-4" />
              </button>
              <button
                type="button"
                onClick={() => stepTo(1)}
                aria-label="Next photograph"
                className="btn-editorial-icon"
              >
                <ChevronRight className="w-4 h-4" />
              </button>
            </div>
          )}
        </div>
      </div>
    </motion.div>
  );
}

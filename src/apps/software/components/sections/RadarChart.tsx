'use client';

import React, { useState, useMemo } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { RadarAxis, SkillItem } from '@software/types';
import { TechIcon } from '@software/components/common/Icons';

const DEFAULT_ANGLES = [-90, -30, 30, 90, 150, 210];

interface RadarChartProps {
  domains: RadarAxis[];
  allSkills: SkillItem[];
  endSkills: SkillItem[]; // 6 skills (one for each web end)
  selectedSkill: SkillItem | null;
  onSelectSkill: (skill: SkillItem) => void;
  onDropSkillOnEnd?: (skill: SkillItem, targetIndex: number) => void;
  onDropSkillOnWeb?: (skill: SkillItem) => void;
  draggedSkill?: SkillItem | null;
  className?: string;
}

export const RadarChart: React.FC<RadarChartProps> = ({
  domains,
  allSkills,
  endSkills,
  selectedSkill,
  onSelectSkill,
  onDropSkillOnEnd,
  onDropSkillOnWeb,
  draggedSkill = null,
  className = '',
}) => {
  // SVG ViewBox dimensions: 700 x 580 for generous horizontal & vertical clearance
  const width = 700;
  const height = 580;
  const centerX = width / 2; // 350
  const centerY = height / 2; // 290
  const maxRadius = 140;
  const axisLength = 172;
  const chipGap = 16;
  const levels = [0.2, 0.4, 0.6, 0.8, 1.0];

  const [dragOverIndex, setDragOverIndex] = useState<number | null>(null);
  const [isDragOverWeb, setIsDragOverWeb] = useState(false);

  const domainAngles = useMemo(
    () =>
      domains.map((domain, i) => ({
        ...domain,
        angleDeg: DEFAULT_ANGLES[i] ?? (i * 360) / Math.max(1, domains.length) - 90,
      })),
    [domains]
  );

  // Selected vertex index (matches either the mounted skill name or its radarKey domain)
  const selectedDomainIndex = useMemo(() => {
    if (!selectedSkill) return -1;
    const byName = endSkills.findIndex((s) => s?.name === selectedSkill.name);
    if (byName !== -1) return byName;
    return domainAngles.findIndex((d) => d.key === selectedSkill.radarKey);
  }, [selectedSkill, endSkills, domainAngles]);

  const getHexagonPoints = (radius: number) =>
    domainAngles
      .map((domain) => {
        const angleRad = (domain.angleDeg * Math.PI) / 180;
        const x = centerX + radius * Math.cos(angleRad);
        const y = centerY + radius * Math.sin(angleRad);
        return `${x},${y}`;
      })
      .join(' ');

  // Directional outwards anchoring for the 6 web ends to prevent any overlap
  const endPositions = useMemo(() => {
    return domainAngles.map((domain, i) => {
      const angleRad = (domain.angleDeg * Math.PI) / 180;
      const axisEndX = centerX + axisLength * Math.cos(angleRad);
      const axisEndY = centerY + axisLength * Math.sin(angleRad);

      let x = axisEndX;
      let y = axisEndY;
      let transform = 'translate(-50%, -50%)';

      if (domain.angleDeg === -90) {
        y = axisEndY - chipGap;
        transform = 'translate(-50%, -100%)';
      } else if (domain.angleDeg === 90) {
        y = axisEndY + chipGap;
        transform = 'translate(-50%, 0%)';
      } else if (Math.cos(angleRad) > 0) {
        x = axisEndX + chipGap;
        y = axisEndY;
        transform = 'translate(0%, -50%)';
      } else {
        x = axisEndX - chipGap;
        y = axisEndY;
        transform = 'translate(-100%, -50%)';
      }

      return {
        domainIndex: i,
        domainName: domain.label,
        angleDeg: domain.angleDeg,
        x,
        y,
        transform,
        axisEndX,
        axisEndY,
        xPercent: (x / width) * 100,
        yPercent: (y / height) * 100,
      };
    });
  }, [domainAngles, centerX, centerY, axisLength, width, height, chipGap]);

  const polygonPoints = useMemo(() => {
    return domainAngles.map((domain, i) => {
      const currentSkill = endSkills[i];
      const level = currentSkill?.level ?? domain.value;
      const r = (level / 100) * maxRadius;
      const angleRad = (domain.angleDeg * Math.PI) / 180;
      const x = centerX + r * Math.cos(angleRad);
      const y = centerY + r * Math.sin(angleRad);
      return { x, y, r, angleRad, level, index: i, skill: currentSkill };
    });
  }, [domainAngles, endSkills, centerX, centerY, maxRadius]);

  const polygonSvgPoints = polygonPoints.map((p) => `${p.x},${p.y}`).join(' ');

  const resolveDroppedSkill = (e: React.DragEvent): SkillItem | null => {
    if (draggedSkill) return draggedSkill;
    try {
      const skillName = e.dataTransfer.getData('text/plain');
      if (skillName) {
        return allSkills.find((s) => s.name === skillName) || null;
      }
    } catch {
      // ignore invalid drag payload
    }
    return null;
  };

  return (
    <div
      onDragOver={(e) => {
        e.preventDefault();
        e.dataTransfer.dropEffect = 'copy';
        if (!isDragOverWeb) setIsDragOverWeb(true);
      }}
      onDragLeave={(e) => {
        if (!e.currentTarget.contains(e.relatedTarget as Node | null)) {
          setIsDragOverWeb(false);
        }
      }}
      onDrop={(e) => {
        e.preventDefault();
        const dropped = resolveDroppedSkill(e);
        if (dropped && onDropSkillOnWeb) {
          onDropSkillOnWeb(dropped);
        }
        setIsDragOverWeb(false);
        setDragOverIndex(null);
      }}
      className={`relative w-full max-w-[700px] aspect-[700/580] flex items-center justify-center select-none ${className}`}
    >
      {/* Background SVG Radar Web */}
      <svg
        viewBox={`0 0 ${width} ${height}`}
        className="w-full h-full overflow-visible filter drop-shadow-2xl"
      >
        <defs>
          <linearGradient id="radarFillDark" x1="0%" y1="0%" x2="100%" y2="100%">
            <stop offset="0%" stopColor="#00D1FF" stopOpacity="0.45" />
            <stop offset="45%" stopColor="#0284C7" stopOpacity="0.25" />
            <stop offset="100%" stopColor="#0369A1" stopOpacity="0.12" />
          </linearGradient>

          <filter id="radarSuperGlow" x="-30%" y="-30%" width="160%" height="160%">
            <feGaussianBlur stdDeviation="6" result="blur" />
            <feGaussianBlur stdDeviation="2" result="sharpBlur" />
            <feMerge>
              <feMergeNode in="blur" />
              <feMergeNode in="sharpBlur" />
              <feMergeNode in="SourceGraphic" />
            </feMerge>
          </filter>

          <marker
            id="axisArrowEnd"
            markerWidth="8"
            markerHeight="8"
            refX="6"
            refY="4"
            orient="auto"
            markerUnits="strokeWidth"
          >
            <path d="M 0 1 L 7 4 L 0 7 z" className="fill-zinc-400" />
          </marker>
        </defs>

        {/* Concentric Hexagonal Tiers */}
        {levels.map((level, idx) => {
          const r = maxRadius * level;
          const points = getHexagonPoints(r);
          const isOuter = idx === levels.length - 1;

          return (
            <polygon
              key={`level-${idx}`}
              points={points}
              className={`transition-colors duration-300 ${
                idx % 2 === 0 ? 'fill-white/[0.03]' : 'fill-white/[0.05]'
              } ${
                isOuter
                  ? 'stroke-[#00D1FF]/70 stroke-[1.75]'
                  : 'stroke-zinc-400/30 stroke-[1.2]'
              }`}
            />
          );
        })}

        {/* Radial Dotted Axes with Arrows & Leader Lines */}
        {endPositions.map((pos, i) => {
          const isHighlighted = selectedDomainIndex === i;
          const isTargetedByDrag = dragOverIndex === i;

          return (
            <g key={`axis-group-${i}`}>
              <line
                x1={pos.axisEndX}
                y1={pos.axisEndY}
                x2={pos.x}
                y2={pos.y}
                strokeDasharray="2 3"
                className={`transition-all duration-300 ${
                  isTargetedByDrag
                    ? 'stroke-[#00D1FF] stroke-[2.5] opacity-100'
                    : isHighlighted
                    ? 'stroke-[#00D1FF] stroke-[1.5] opacity-90'
                    : 'stroke-zinc-600/50 stroke-[1] opacity-60'
                }`}
              />

              <line
                x1={centerX}
                y1={centerY}
                x2={pos.axisEndX}
                y2={pos.axisEndY}
                strokeDasharray="3 4"
                className={`transition-all duration-300 ${
                  isTargetedByDrag
                    ? 'stroke-[#00D1FF] stroke-[3] opacity-100'
                    : isHighlighted
                    ? 'stroke-[#00D1FF] stroke-[2.5] opacity-100'
                    : 'stroke-zinc-400/50 stroke-[1.2] opacity-80'
                }`}
                markerEnd="url(#axisArrowEnd)"
              />
            </g>
          );
        })}

        {/* Stepped Inner Holographic Layers */}
        {[0.4, 0.72].map((step, sIdx) => {
          const innerSvgPoints = polygonPoints
            .map((p) => {
              const ix = centerX + (p.x - centerX) * step;
              const iy = centerY + (p.y - centerY) * step;
              return `${ix},${iy}`;
            })
            .join(' ');

          return (
            <polygon
              key={`inner-layer-${sIdx}`}
              points={innerSvgPoints}
              className="pointer-events-none transition-all duration-500 fill-[#00D1FF]/[0.08] stroke-[#00D1FF]/40 stroke-[1]"
              strokeDasharray="3 4"
            />
          );
        })}

        {/* Main Active Radar Data Polygon */}
        <motion.polygon
          points={polygonSvgPoints}
          fill="url(#radarFillDark)"
          stroke="#00D1FF"
          strokeWidth={isDragOverWeb ? '4' : '3'}
          strokeLinejoin="round"
          filter="url(#radarSuperGlow)"
          className="transition-all duration-500 cursor-pointer"
          initial={{ opacity: 0, scale: 0.88 }}
          animate={{ opacity: 1, scale: 1 }}
          transition={{ duration: 0.6, ease: [0.22, 1, 0.36, 1] }}
        />

        {/* Center High-Tech HUD Reticle */}
        <g className="pointer-events-none">
          <circle
            cx={centerX}
            cy={centerY}
            r={isDragOverWeb ? '22' : '16'}
            fill="none"
            className="stroke-[#00D1FF]/30 stroke-[1] transition-all duration-300"
            strokeDasharray="3 3"
          />
          <circle
            cx={centerX}
            cy={centerY}
            r={isDragOverWeb ? '10' : '7'}
            fill="none"
            className="stroke-[#00D1FF]/60 stroke-[1.2] transition-all duration-300"
          />
          <circle cx={centerX} cy={centerY} r="3" className="fill-[#00D1FF]" />
          <line x1={centerX - 11} y1={centerY} x2={centerX - 4} y2={centerY} className="stroke-[#00D1FF]/70 stroke-[1.2]" />
          <line x1={centerX + 4} y1={centerY} x2={centerX + 11} y2={centerY} className="stroke-[#00D1FF]/70 stroke-[1.2]" />
          <line x1={centerX} y1={centerY - 11} x2={centerX} y2={centerY - 4} className="stroke-[#00D1FF]/70 stroke-[1.2]" />
          <line x1={centerX} y1={centerY + 4} x2={centerX} y2={centerY + 11} className="stroke-[#00D1FF]/70 stroke-[1.2]" />
        </g>

        {/* Vertex Dots & Pulse Rings */}
        {polygonPoints.map((p, i) => {
          const isHighlighted = selectedDomainIndex === i;
          const isTargeted = dragOverIndex === i;

          return (
            <g
              key={`vertex-${i}`}
              onClick={() => {
                if (endSkills[i]) onSelectSkill(endSkills[i]);
              }}
              className="cursor-pointer group"
            >
              {(isHighlighted || isTargeted) && (
                <>
                  <motion.circle
                    cx={p.x}
                    cy={p.y}
                    r="8"
                    fill="none"
                    stroke="#00D1FF"
                    strokeWidth="2"
                    initial={{ scale: 0.8, opacity: 1 }}
                    animate={{ scale: 2.6, opacity: 0 }}
                    transition={{ duration: 1.6, repeat: Infinity, ease: 'easeOut' }}
                  />
                  <motion.circle
                    cx={p.x}
                    cy={p.y}
                    r="8"
                    fill="none"
                    stroke="#00D1FF"
                    strokeWidth="1.5"
                    initial={{ scale: 0.8, opacity: 1 }}
                    animate={{ scale: 2.2, opacity: 0 }}
                    transition={{ duration: 1.6, delay: 0.5, repeat: Infinity, ease: 'easeOut' }}
                  />
                </>
              )}

              <circle
                cx={p.x}
                cy={p.y}
                r={isHighlighted || isTargeted ? '8' : '5'}
                className={`transition-all duration-300 ${
                  isHighlighted || isTargeted
                    ? 'fill-white/20'
                    : 'fill-transparent group-hover:fill-[#00D1FF]/20'
                }`}
              />

              <circle
                cx={p.x}
                cy={p.y}
                r={isHighlighted || isTargeted ? '6' : '4'}
                className={`transition-all duration-300 ${
                  isHighlighted || isTargeted
                    ? 'fill-white stroke-[#00D1FF] stroke-[3]'
                    : 'fill-[#00D1FF] stroke-[#0B0B14] stroke-[2] group-hover:scale-125'
                }`}
              />

              {(isHighlighted || isTargeted) && (
                <circle cx={p.x} cy={p.y} r="2" className="fill-[#00D1FF]" />
              )}
            </g>
          );
        })}
      </svg>

      {/* HUD Guidance Pill while dragging */}
      <AnimatePresence>
        {(draggedSkill || isDragOverWeb) && (
          <motion.div
            initial={{ opacity: 0, y: 8 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -8 }}
            className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 pointer-events-none z-30"
          >
            <div
              className={`px-3.5 py-1.5 rounded-none text-[10.5px] font-mono font-bold tracking-widest uppercase transition-all duration-200 border whitespace-nowrap shadow-xl ${
                dragOverIndex !== null
                  ? 'bg-[#00D1FF] text-black border-[#00D1FF] shadow-[0_0_25px_#00D1FF] scale-105'
                  : isDragOverWeb
                  ? 'bg-[#0B0B14]/90 text-[#00D1FF] border-[#00D1FF] shadow-[0_0_20px_rgba(0,209,255,0.4)] backdrop-blur-md'
                  : 'bg-[#0B0B14]/90 text-zinc-200 border-zinc-700 backdrop-blur-md'
              }`}
            >
              {dragOverIndex !== null
                ? `Release to Mount on ${domainAngles[dragOverIndex].label}`
                : isDragOverWeb
                ? 'Drop to Equip on Web'
                : 'Drop on Any Web Vertex'}
            </div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* 6 Tech Stack Chips at the Web Ends */}
      {endPositions.map((pos) => {
        const currentSkill = endSkills[pos.domainIndex];
        if (!currentSkill) return null;

        const isSelected = selectedSkill?.name === currentSkill.name;
        const isTargeted = dragOverIndex === pos.domainIndex;

        return (
          <div
            key={`end-chip-pos-${pos.domainIndex}`}
            style={{
              position: 'absolute',
              left: `${pos.xPercent}%`,
              top: `${pos.yPercent}%`,
              transform: pos.transform,
            }}
            onDragOver={(e) => {
              e.preventDefault();
              e.stopPropagation();
              e.dataTransfer.dropEffect = 'copy';
              if (dragOverIndex !== pos.domainIndex) {
                setDragOverIndex(pos.domainIndex);
              }
            }}
            onDragLeave={(e) => {
              if (!e.currentTarget.contains(e.relatedTarget as Node | null)) {
                setDragOverIndex(null);
              }
            }}
            onDrop={(e) => {
              e.preventDefault();
              e.stopPropagation();
              const dropped = resolveDroppedSkill(e);
              if (dropped && onDropSkillOnEnd) {
                onDropSkillOnEnd(dropped, pos.domainIndex);
              }
              setDragOverIndex(null);
              setIsDragOverWeb(false);
            }}
            className="z-20 pointer-events-auto"
          >
            {draggedSkill && (
              <div
                className={`absolute inset-0 -m-2 pointer-events-none transition-all duration-200 ${
                  isTargeted
                    ? 'border-2 border-[#00D1FF] bg-[#00D1FF]/25 shadow-[0_0_25px_#00D1FF] scale-110'
                    : 'border-2 border-dashed border-[#00D1FF]/40 bg-[#00D1FF]/5 animate-pulse'
                }`}
              />
            )}

            <AnimatePresence mode="wait">
              <motion.button
                key={currentSkill.name}
                type="button"
                onClick={() => onSelectSkill(currentSkill)}
                draggable
                onDragStart={(e) => {
                  const dragEvent = e as unknown as React.DragEvent<HTMLButtonElement>;
                  dragEvent.dataTransfer?.setData('text/plain', currentSkill.name);
                  if (dragEvent.dataTransfer) {
                    dragEvent.dataTransfer.effectAllowed = 'copyMove';
                  }
                }}
                initial={{ opacity: 0, scale: 0.85, y: 6 }}
                animate={{
                  opacity: 1,
                  scale: isTargeted ? 1.1 : isSelected ? 1.05 : 1,
                  y: 0,
                }}
                exit={{ opacity: 0, scale: 0.85, y: -6 }}
                transition={{ duration: 0.25, ease: [0.22, 1, 0.36, 1] }}
                className={`group/end-chip relative flex items-center gap-2 px-3 py-1.5 sm:px-3.5 sm:py-2 rounded-none border transition-all duration-300 whitespace-nowrap shadow-xl cursor-grab active:cursor-grabbing ${
                  isTargeted
                    ? 'bg-[#00D1FF]/25 text-white border-[#00D1FF] shadow-[0_0_30px_#00D1FF] ring-2 ring-[#00D1FF]'
                    : isSelected
                    ? 'bg-[#00D1FF]/20 text-white border-[#00D1FF] shadow-[0_0_25px_rgba(0,209,255,0.35)] ring-1 ring-[#00D1FF]'
                    : 'bg-[#161B26]/90 text-zinc-100 border-white/20 hover:border-[#00D1FF]/70 hover:scale-105 shadow-[0_4px_20px_rgba(0,0,0,0.35)] backdrop-blur-xl'
                }`}
                title={`${currentSkill.name} — ${currentSkill.level}% proficiency (Drag to swap or drop onto another end)`}
              >
                <div className="w-4 h-4 sm:w-5 sm:h-5 shrink-0 flex items-center justify-center transition-transform duration-200 group-hover/end-chip:scale-110">
                  <TechIcon name={currentSkill.icon} className="w-full h-full object-contain" />
                </div>

                <span
                  className={`text-[11px] sm:text-xs font-sans tracking-wide ${
                    isSelected || isTargeted
                      ? 'font-bold text-[#00D1FF]'
                      : 'font-semibold text-zinc-100'
                  }`}
                >
                  {currentSkill.name}
                </span>

                <span
                  className={`text-[10px] font-mono font-bold px-1.5 py-0.5 rounded-none tabular-nums ${
                    isSelected || isTargeted
                      ? 'bg-[#00D1FF]/30 text-[#00D1FF] border border-[#00D1FF]/60'
                      : 'bg-[#00D1FF]/15 text-[#00D1FF] border border-[#00D1FF]/30'
                  }`}
                >
                  {currentSkill.level}%
                </span>
              </motion.button>
            </AnimatePresence>
          </div>
        );
      })}
    </div>
  );
};

export default RadarChart;

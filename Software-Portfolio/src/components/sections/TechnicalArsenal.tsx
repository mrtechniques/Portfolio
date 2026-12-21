'use client';

import { useMemo, useState } from 'react';
import { motion } from 'framer-motion';
import { Cpu, GripVertical, RotateCcw } from 'lucide-react';
import { SkillsData, SkillItem } from '@/types';
import { TechIcon } from '@/components/common/Icons';
import RadarChart from './RadarChart';

interface TechnicalArsenalProps {
  skillsData: SkillsData;
}

export default function TechnicalArsenal({ skillsData }: TechnicalArsenalProps) {
  const { radarAxes, categories, skills } = skillsData;

  const initialEndSkills = useMemo(() => {
    const used = new Set<string>();
    return radarAxes.map((axis) => {
      const match = skills.find((s) => s.radarKey === axis.key && !used.has(s.name));
      const fallback = match || skills.find((s) => !used.has(s.name));
      if (fallback) {
        used.add(fallback.name);
        return fallback;
      }
      return {
        name: axis.label,
        category: 'Core',
        icon: axis.key,
        level: axis.value,
        radarKey: axis.key,
        experience: 'Core',
        tags: [],
      };
    });
  }, [radarAxes, skills]);

  const [activeCategory, setActiveCategory] = useState<string>(categories[0] || 'AI/ML');
  const [endSkills, setEndSkills] = useState<SkillItem[]>(initialEndSkills);
  const [selectedSkill, setSelectedSkill] = useState<SkillItem | null>(
    initialEndSkills[0] || null
  );
  const [draggedSkill, setDraggedSkill] = useState<SkillItem | null>(null);

  const filteredSkills = skills.filter((s) => s.category === activeCategory);

  const handleMountSkill = (skill: SkillItem, targetIndex: number) => {
    setEndSkills((prev) => {
      const next = [...prev];
      const existingIndex = next.findIndex((s) => s.name === skill.name);
      if (existingIndex !== -1 && existingIndex !== targetIndex) {
        // Swap positions if dragged from another web vertex
        const temp = next[targetIndex];
        next[targetIndex] = skill;
        next[existingIndex] = temp;
      } else {
        next[targetIndex] = skill;
      }
      return next;
    });
    setSelectedSkill(skill);
    setDraggedSkill(null);
  };

  const handleDropOnWeb = (skill: SkillItem) => {
    const existingIndex = endSkills.findIndex((s) => s.name === skill.name);
    if (existingIndex !== -1) {
      setSelectedSkill(skill);
      setDraggedSkill(null);
      return;
    }
    const domainIdx = radarAxes.findIndex((a) => a.key === skill.radarKey);
    handleMountSkill(skill, domainIdx !== -1 ? domainIdx : 0);
  };

  const handleResetRadar = () => {
    setEndSkills(initialEndSkills);
    setSelectedSkill(initialEndSkills[0] || null);
  };

  return (
    <section
      id="arsenal"
      className="relative py-24 bg-[#08080b] border-t border-zinc-900 tech-crosshair-bg"
    >
      {/* Cyan glow flare */}
      <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-[550px] h-[550px] bg-cyan-500/10 rounded-full blur-[170px] pointer-events-none" />

      <div className="max-w-7xl mx-auto px-4 sm:px-6 relative z-10">
        {/* Section Header */}
        <div className="text-center max-w-3xl mx-auto mb-12 space-y-3">
          <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-cyan-500/10 border border-cyan-500/30 text-cyan-300 text-xs font-mono tracking-widest uppercase">
            <Cpu className="w-3.5 h-3.5 text-cyan-400" />
            04 // TECHNICAL ARSENAL
          </div>
          <h2 className="font-display font-black text-3xl sm:text-5xl text-white tracking-tight">
            Interactive <span className="text-cyan-400">Competency Radar</span>
          </h2>
          <p className="text-zinc-400 text-xs sm:text-sm">
            Drag any skill chip onto the 6-axis web to mount it, or drag mounted nodes to swap positions in real time.
          </p>
        </div>

        {/* Interactive 6-Axis Radar Chart Stage */}
        <div className="flex flex-col items-center justify-center mb-12">
          <div className="relative w-full max-w-4xl glass-panel rounded-3xl px-3 sm:px-8 pt-10 pb-8 border border-cyan-500/30 flex flex-col items-center justify-center shadow-[0_0_50px_rgba(6,182,212,0.14)] overflow-x-clip">
            {/* Corner HUD Readouts */}
            <div className="absolute top-3.5 left-4 text-[10px] font-mono text-cyan-500/60">
              + [RADAR.SYS]
            </div>
            <button
              type="button"
              onClick={handleResetRadar}
              className="absolute top-3 right-4 inline-flex items-center gap-1.5 text-[10px] font-mono text-zinc-400 hover:text-cyan-300 transition-colors cursor-pointer"
            >
              <RotateCcw className="w-3 h-3" />
              RESET WEB
            </button>

            <div className="w-full flex items-center justify-center py-4 sm:py-2 overflow-visible">
              <RadarChart
                domains={radarAxes}
                allSkills={skills}
                endSkills={endSkills}
                selectedSkill={selectedSkill}
                onSelectSkill={setSelectedSkill}
                onDropSkillOnEnd={handleMountSkill}
                onDropSkillOnWeb={handleDropOnWeb}
                draggedSkill={draggedSkill}
              />
            </div>

            {/* Active Skill Focus Strip */}
            {selectedSkill && (
              <div className="mt-4 w-full max-w-2xl flex flex-wrap items-center justify-between gap-3 px-4 py-3 rounded-xl bg-zinc-950/80 border border-cyan-500/25 text-xs">
                <div className="flex items-center gap-3 min-w-0">
                  <div className="w-8 h-8 rounded-lg bg-zinc-900 border border-white/10 flex items-center justify-center shrink-0">
                    <TechIcon name={selectedSkill.icon} className="w-4 h-4" />
                  </div>
                  <div className="min-w-0">
                    <div className="font-display font-bold text-white truncate">
                      {selectedSkill.name}
                    </div>
                    <div className="text-[10px] font-mono text-zinc-400">
                      {selectedSkill.experience} • {selectedSkill.category.toUpperCase()}
                    </div>
                  </div>
                </div>
                <div className="flex items-center gap-3">
                  <div className="flex flex-wrap gap-1.5">
                    {selectedSkill.tags.slice(0, 3).map((tag) => (
                      <span
                        key={tag}
                        className="px-2 py-0.5 rounded text-[10px] font-mono bg-zinc-900 text-zinc-300 border border-zinc-800"
                      >
                        {tag}
                      </span>
                    ))}
                  </div>
                  <span className="font-mono font-bold text-cyan-400 tabular-nums">
                    {selectedSkill.level}%
                  </span>
                </div>
              </div>
            )}
          </div>
        </div>

        {/* Category Tabs */}
        <div className="flex items-center justify-center mb-10 overflow-x-auto no-scrollbar pb-2">
          <div className="flex items-center gap-1.5 p-1.5 rounded-2xl bg-zinc-950 border border-white/[0.08] shadow-inner">
            {categories.map((cat) => {
              const isActive = activeCategory === cat;
              return (
                <button
                  key={cat}
                  type="button"
                  onClick={() => setActiveCategory(cat)}
                  className={`px-4 py-2 rounded-xl text-xs font-mono tracking-wider transition-all whitespace-nowrap cursor-pointer ${
                    isActive
                      ? 'bg-cyan-500 text-black font-bold shadow-[0_0_20px_rgba(6,182,212,0.4)]'
                      : 'text-zinc-400 hover:text-white hover:bg-white/[0.04]'
                  }`}
                >
                  [{cat.toUpperCase()}]
                </button>
              );
            })}
          </div>
        </div>

        {/* Draggable Two-Column Skill Cards */}
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {filteredSkills.map((skill, index) => {
            const isHighlighted = selectedSkill?.name === skill.name;
            const isMounted = endSkills.some((s) => s.name === skill.name);

            return (
              <motion.div
                key={skill.name}
                draggable
                onDragStart={(e) => {
                  setDraggedSkill(skill);
                  const dragEvent = e as unknown as React.DragEvent<HTMLDivElement>;
                  dragEvent.dataTransfer?.setData('text/plain', skill.name);
                  if (dragEvent.dataTransfer) {
                    dragEvent.dataTransfer.effectAllowed = 'copy';
                  }
                }}
                onDragEnd={() => setDraggedSkill(null)}
                initial={{ opacity: 0, y: 15 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.35, delay: index * 0.04 }}
                onClick={() => handleDropOnWeb(skill)}
                className={`group p-4 sm:p-5 rounded-2xl glass-panel border transition-all duration-300 cursor-grab active:cursor-grabbing select-none ${
                  isHighlighted
                    ? 'border-cyan-400 bg-cyan-950/20 shadow-[0_0_25px_rgba(6,182,212,0.25)]'
                    : 'border-white/[0.07] hover:border-cyan-500/40 hover:bg-white/[0.02]'
                }`}
              >
                <div className="flex items-start justify-between gap-4 mb-3">
                  <div className="flex items-center gap-3">
                    <div className="w-10 h-10 rounded-xl bg-zinc-950 border border-white/[0.1] flex items-center justify-center group-hover:border-cyan-500/50 group-hover:scale-105 transition-all">
                      <TechIcon name={skill.icon} className="w-5 h-5" />
                    </div>

                    <div>
                      <div className="flex items-center gap-2">
                        <h4 className="font-display font-bold text-base sm:text-lg text-white group-hover:text-cyan-300 transition-colors">
                          {skill.name}
                        </h4>
                        {isMounted && (
                          <span className="px-1.5 py-0.5 text-[9px] font-mono uppercase tracking-wider bg-cyan-500/15 text-cyan-300 border border-cyan-500/30 rounded">
                            Mounted
                          </span>
                        )}
                      </div>
                      <span className="text-[11px] font-mono text-zinc-500">
                        {skill.experience} • {skill.radarKey.toUpperCase()}
                      </span>
                    </div>
                  </div>

                  <div className="flex items-center gap-2">
                    <div className="text-right">
                      <span className="font-mono font-bold text-base sm:text-lg text-cyan-400 tabular-nums">
                        {skill.level}%
                      </span>
                      <span className="block text-[10px] font-mono text-zinc-500">MASTERY</span>
                    </div>
                    <GripVertical className="w-4 h-4 text-zinc-600 group-hover:text-cyan-400 transition-colors" />
                  </div>
                </div>

                {/* Progress bar */}
                <div className="w-full h-1.5 bg-zinc-900 rounded-full overflow-hidden mb-3">
                  <motion.div
                    initial={{ width: 0 }}
                    animate={{ width: `${skill.level}%` }}
                    transition={{ duration: 0.7, ease: 'easeOut' }}
                    className="h-full bg-gradient-to-r from-cyan-600 to-cyan-400 group-hover:from-cyan-400 group-hover:to-cyan-200 transition-colors"
                  />
                </div>

                {/* Sub-tags */}
                <div className="flex flex-wrap gap-1.5">
                  {skill.tags.map((tag) => (
                    <span
                      key={tag}
                      className="px-2 py-0.5 rounded text-[10px] font-mono bg-zinc-900/80 text-zinc-400 border border-zinc-800"
                    >
                      {tag}
                    </span>
                  ))}
                </div>
              </motion.div>
            );
          })}
        </div>
      </div>
    </section>
  );
}

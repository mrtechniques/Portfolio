'use client';

import { useMemo, useState } from 'react';
import { motion } from 'framer-motion';
import { Cpu, GripVertical, RotateCcw } from 'lucide-react';
import { SkillsData, SkillItem } from '@software/types';
import { TechIcon } from '@software/components/common/Icons';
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

  const [activeCategory, setActiveCategory] = useState<string>(categories[0] || 'Languages');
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
      <div className="absolute top-1/2 left-1/3 -translate-x-1/2 -translate-y-1/2 w-[520px] h-[520px] bg-cyan-500/10 rounded-full blur-[170px] pointer-events-none" />

      <div className="max-w-7xl mx-auto px-4 sm:px-6 relative z-10">
        {/* Section Header */}
        <div className="text-center max-w-3xl mx-auto mb-12 space-y-3">
          <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-cyan-500/10 border border-cyan-500/30 text-cyan-300 text-xs font-mono tracking-widest uppercase">
            <Cpu className="w-3.5 h-3.5 text-cyan-400" />
            03 // TECHNICAL ARSENAL
          </div>
          <h2 className="font-display font-semibold text-3xl sm:text-5xl text-white tracking-wide">
            Interactive <span className="text-cyan-400">Competency Radar</span>
          </h2>
          <p className="text-zinc-400 text-sm sm:text-base">
            Drag any skill card onto the 6-axis web to mount it, or drag mounted nodes to swap positions in real time.
          </p>
        </div>

        {/* SIDE-BY-SIDE LAYOUT: Radar on Left, Info & Skills on Right */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 xl:gap-8 items-start">
          {/* LEFT: Interactive 6-Axis Radar Stage */}
          <div className="lg:col-span-7 lg:sticky lg:top-24">
            <div className="relative w-full glass-panel rounded-3xl px-3 sm:px-6 pt-10 pb-6 border border-cyan-500/30 flex flex-col items-center justify-center shadow-[0_0_50px_rgba(6,182,212,0.14)] overflow-x-clip">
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

              <div className="w-full flex items-center justify-center py-2 overflow-visible">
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
            </div>
          </div>

          {/* RIGHT: Active Node Info + Category Tabs + Draggable Skill Cards */}
          <div className="lg:col-span-5 flex flex-col gap-5">
            {/* Active Skill Focus Card */}
            {selectedSkill && (
              <div className="rounded-2xl bg-zinc-950/90 border border-cyan-500/30 p-5 space-y-3 shadow-[0_0_30px_-10px_rgba(6,182,212,0.3)]">
                <div className="flex items-center justify-between gap-3">
                  <div className="flex items-center gap-3 min-w-0">
                    <div className="w-10 h-10 rounded-xl bg-zinc-900 border border-white/10 flex items-center justify-center shrink-0">
                      <TechIcon name={selectedSkill.icon} className="w-5 h-5" />
                    </div>
                    <div className="min-w-0">
                      <div className="font-display font-semibold text-lg text-white truncate">
                        {selectedSkill.name}
                      </div>
                      <div className="text-[10px] font-mono text-cyan-400/90 uppercase tracking-wider">
                        {selectedSkill.experience} • {selectedSkill.category}
                      </div>
                    </div>
                  </div>
                  <div className="text-right shrink-0">
                    <span className="font-mono font-bold text-xl text-cyan-300 tabular-nums">
                      {selectedSkill.level}%
                    </span>
                    <span className="block text-[9px] font-mono text-zinc-500 uppercase">
                      Focus
                    </span>
                  </div>
                </div>

                <div className="w-full h-1.5 bg-zinc-900 rounded-full overflow-hidden">
                  <motion.div
                    key={selectedSkill.name}
                    initial={{ width: 0 }}
                    animate={{ width: `${selectedSkill.level}%` }}
                    transition={{ duration: 0.5, ease: 'easeOut' }}
                    className="h-full bg-gradient-to-r from-cyan-500 to-cyan-300"
                  />
                </div>

                <div className="flex flex-wrap gap-1.5">
                  {selectedSkill.tags.map((tag) => (
                    <span
                      key={tag}
                      className="px-2 py-0.5 rounded text-[10px] font-mono bg-zinc-900 text-zinc-300 border border-zinc-800"
                    >
                      {tag}
                    </span>
                  ))}
                </div>
              </div>
            )}

            {/* Category Tabs */}
            <div className="flex items-center gap-1.5 overflow-x-auto no-scrollbar p-1.5 rounded-xl bg-zinc-950 border border-white/[0.08]">
              {categories.map((cat) => {
                const isActive = activeCategory === cat;
                return (
                  <button
                    key={cat}
                    type="button"
                    onClick={() => setActiveCategory(cat)}
                    className={`shrink-0 px-3 py-1.5 rounded-lg text-[10px] font-mono tracking-wider transition-all whitespace-nowrap cursor-pointer ${
                      isActive
                        ? 'bg-cyan-500 text-black font-bold shadow-[0_0_16px_rgba(6,182,212,0.35)]'
                        : 'text-zinc-400 hover:text-white hover:bg-white/[0.05]'
                    }`}
                  >
                    [{cat.toUpperCase()}]
                  </button>
                );
              })}
            </div>

            {/* Draggable Skill List */}
            <div className="space-y-3 max-h-[460px] overflow-y-auto pr-1">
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
                    initial={{ opacity: 0, x: 10 }}
                    animate={{ opacity: 1, x: 0 }}
                    transition={{ duration: 0.25, delay: index * 0.03 }}
                    onClick={() => handleDropOnWeb(skill)}
                    className={`group p-3.5 rounded-xl glass-panel border transition-all duration-200 cursor-grab active:cursor-grabbing select-none ${
                      isHighlighted
                        ? 'border-cyan-400 bg-cyan-950/20 shadow-[0_0_20px_rgba(6,182,212,0.2)]'
                        : 'border-white/[0.07] hover:border-cyan-500/40 hover:bg-white/[0.02]'
                    }`}
                  >
                    <div className="flex items-center justify-between gap-3">
                      <div className="flex items-center gap-3 min-w-0">
                        <div className="w-9 h-9 rounded-lg bg-zinc-950 border border-white/[0.1] flex items-center justify-center shrink-0">
                          <TechIcon name={skill.icon} className="w-4 h-4" />
                        </div>
                        <div className="min-w-0">
                          <div className="flex items-center gap-2">
                            <h4 className="font-display font-semibold text-sm text-white truncate group-hover:text-cyan-300 transition-colors">
                              {skill.name}
                            </h4>
                            {isMounted && (
                              <span className="px-1.5 py-0.5 text-[8px] font-mono uppercase tracking-wider bg-cyan-500/15 text-cyan-300 border border-cyan-500/30 rounded shrink-0">
                                Mounted
                              </span>
                            )}
                          </div>
                          <span className="text-[10px] font-mono text-zinc-500">
                            {skill.experience} • {skill.radarKey.toUpperCase()}
                          </span>
                        </div>
                      </div>

                      <div className="flex items-center gap-2 shrink-0">
                        <span className="font-mono font-bold text-sm text-cyan-400 tabular-nums">
                          {skill.level}%
                        </span>
                        <GripVertical className="w-3.5 h-3.5 text-zinc-600 group-hover:text-cyan-400 transition-colors" />
                      </div>
                    </div>
                  </motion.div>
                );
              })}
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}

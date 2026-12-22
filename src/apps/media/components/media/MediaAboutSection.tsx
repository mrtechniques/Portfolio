'use client';

import { useState } from 'react';
import Image from 'next/image';
import { motion, useReducedMotion } from 'framer-motion';
import { Camera, Film, Sparkles, Terminal, Info } from 'lucide-react';
import { AboutContentConfig } from '@media/types/media';

interface MediaAboutSectionProps {
  about: AboutContentConfig;
}

export default function MediaAboutSection({ about }: MediaAboutSectionProps) {
  const [activeGearTab, setActiveGearTab] = useState(0);
  const prefersReducedMotion = useReducedMotion();

  const activeGear = about.equipmentGroups[activeGearTab] || about.equipmentGroups[0];

  return (
    <section
      id="about"
      className="relative py-20 sm:py-24 bg-[#08080b] border-t border-zinc-900 scroll-mt-20"
    >
      <div className="max-w-7xl mx-auto px-4 sm:px-6 relative z-10">
        {/* Section Header */}
        <motion.div
          initial={prefersReducedMotion ? false : { opacity: 0, y: 18 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true, margin: '-60px' }}
          transition={{ duration: 0.5 }}
          className="flex flex-col md:flex-row md:items-end justify-between gap-4 mb-14"
        >
          <div>
            <div className="flex items-center gap-2 text-xs font-mono tracking-widest text-zinc-400 uppercase mb-2">
              <span className="w-2 h-2 rounded-full bg-zinc-400" />
              {about.eyebrow}
            </div>
            <h2 className="font-display font-black text-3xl sm:text-5xl text-white tracking-tight">
              {about.heading} <span className="text-zinc-500">{about.headingMuted}</span>
            </h2>
          </div>

          {about.isPlaceholderCopy && (
            <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-cyan-500/10 border border-cyan-500/30 text-cyan-300 text-[10px] font-mono w-fit">
              <Info className="w-3.5 h-3.5" />
              EDITABLE PLACEHOLDER COPY
            </span>
          )}
        </motion.div>

        {/* Two-column Portrait + Editable Story Blocks */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 lg:gap-12 items-start mb-16">
          {/* Portrait */}
          <div className="lg:col-span-5">
            <div className="relative aspect-[4/5] rounded-3xl overflow-hidden glass-panel border border-white/[0.1] shadow-2xl">
              <Image
                src={about.portraitUrl}
                alt={about.portraitAlt}
                fill
                sizes="(max-width: 1024px) 100vw, 40vw"
                className="object-cover brightness-95"
                loading="lazy"
              />
              <div className="absolute inset-0 bg-gradient-to-t from-[#08080b] via-transparent to-transparent opacity-90" />

              <div className="absolute top-4 left-4 flex flex-col gap-1.5 font-mono text-[10px]">
                <span className="px-2.5 py-1 rounded bg-black/80 text-amber-300 border border-amber-500/30 backdrop-blur-md">
                  {about.name}
                </span>
                <span className="px-2.5 py-1 rounded bg-black/80 text-cyan-300 border border-cyan-500/30 backdrop-blur-md">
                  {about.roleLabel}
                </span>
              </div>

              <div className="absolute bottom-6 left-6 right-6 space-y-2">
                <p className="font-display font-bold text-base sm:text-lg text-white leading-snug">
                  &ldquo;{about.quote}&rdquo;
                </p>
              </div>
            </div>
          </div>

          {/* Editable Experience & Approach Cards */}
          <div className="lg:col-span-7 space-y-5">
            <div className="p-5 sm:p-6 rounded-2xl glass-panel border border-white/[0.08] space-y-2">
              <div className="text-[11px] font-mono text-zinc-400 uppercase tracking-widest">
                Personal Introduction
              </div>
              <p className="text-sm sm:text-base text-zinc-200 leading-relaxed">
                {about.personalIntro}
              </p>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div className="p-5 rounded-2xl glass-panel border border-white/[0.08] space-y-2">
                <div className="flex items-center gap-2 text-xs font-mono text-amber-400 uppercase tracking-wider">
                  <Camera className="w-3.5 h-3.5" />
                  Photography Experience
                </div>
                <p className="text-xs sm:text-sm text-zinc-300 leading-relaxed">
                  {about.photographyExperience}
                </p>
              </div>

              <div className="p-5 rounded-2xl glass-panel border border-white/[0.08] space-y-2">
                <div className="flex items-center gap-2 text-xs font-mono text-rose-400 uppercase tracking-wider">
                  <Film className="w-3.5 h-3.5" />
                  Videography Experience
                </div>
                <p className="text-xs sm:text-sm text-zinc-300 leading-relaxed">
                  {about.videographyExperience}
                </p>
              </div>
            </div>

            <div className="p-5 rounded-2xl glass-panel border border-white/[0.08] space-y-2">
              <div className="flex items-center gap-2 text-xs font-mono text-cyan-400 uppercase tracking-wider">
                <Sparkles className="w-3.5 h-3.5" />
                Creative Approach
              </div>
              <p className="text-xs sm:text-sm text-zinc-300 leading-relaxed">
                {about.creativeApproach}
              </p>
            </div>

            {/* Editing & Creative Skills */}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              {about.skillGroups.map((group) => (
                <div
                  key={group.id}
                  className="p-5 rounded-2xl bg-zinc-950/70 border border-white/[0.06] space-y-3"
                >
                  <div className="text-xs font-mono text-zinc-300 uppercase tracking-wider">
                    {group.title}
                  </div>
                  <div className="flex flex-wrap gap-2">
                    {group.items.map((skill) => (
                      <span
                        key={skill}
                        className="px-2.5 py-1 rounded-lg bg-zinc-900 border border-white/[0.08] text-[11px] font-mono text-zinc-300"
                      >
                        {skill}
                      </span>
                    ))}
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>

        {/* Equipment & Gear Dossier (conditionally shown via admin toggle) */}
        {about.showEquipment !== false && activeGear && (
          <div className="rounded-3xl glass-panel border border-white/[0.08] p-6 sm:p-8 shadow-2xl">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-5 border-b border-white/[0.08] mb-6">
              <div>
                <div className="text-xs font-mono tracking-widest text-cyan-400 uppercase flex items-center gap-2">
                  <Terminal className="w-3.5 h-3.5" />
                  EQUIPMENT & APPROACH // GEAR DOSSIER
                </div>
                <h3 className="font-display font-bold text-xl sm:text-2xl text-white mt-1">
                  Production Kit
                </h3>
              </div>

              <div className="flex items-center gap-1 overflow-x-auto no-scrollbar pb-1">
                {about.equipmentGroups.map((group, idx) => (
                  <button
                    key={group.id}
                    type="button"
                    onClick={() => setActiveGearTab(idx)}
                    className={`px-3 py-1.5 rounded-lg text-xs font-mono whitespace-nowrap transition-all cursor-pointer ${
                      activeGearTab === idx
                        ? 'bg-white/10 text-white font-medium border border-white/20'
                        : 'text-zinc-500 hover:text-zinc-300 border border-transparent'
                    }`}
                  >
                    {group.category}
                  </button>
                ))}
              </div>
            </div>

            <div className="space-y-4">
              <p className="text-xs font-mono text-zinc-400">
                {activeGear.description}
              </p>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                {activeGear.items.map((item) => (
                  <div
                    key={item.name}
                    className="p-4 rounded-2xl bg-zinc-950/70 border border-white/[0.06] flex items-start justify-between gap-4 hover:border-zinc-700 transition-colors"
                  >
                    <div className="space-y-1">
                      <h4 className="font-display font-bold text-sm sm:text-base text-white">
                        {item.name}
                      </h4>
                      <p className="text-xs text-zinc-400">{item.details}</p>
                    </div>
                    <span className="px-2.5 py-1 rounded text-[10px] font-mono bg-zinc-900 text-zinc-300 border border-zinc-800 whitespace-nowrap">
                      {item.badge}
                    </span>
                  </div>
                ))}
              </div>
            </div>
          </div>
        )}
      </div>
    </section>
  );
}

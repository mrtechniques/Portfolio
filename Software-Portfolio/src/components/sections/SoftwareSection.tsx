'use client';

import { useState } from 'react';
import Link from 'next/link';
import { motion } from 'framer-motion';
import { ArrowUpRight, ChevronDown, ChevronUp, FileText, Layers, Star } from 'lucide-react';
import { GithubIcon } from '@/components/common/Icons';
import { CmsProject, ExpoModeSettings } from '@/types/cms';
import ExpoModeExhibition from './ExpoModeExhibition';

const DEFAULT_EXPO_SETTINGS: ExpoModeSettings = {
  enabled: true,
  eyebrow: 'MR TECHNIQUES // PROJECT EXHIBITION',
  title: 'Engineering Edition',
  subtitle:
    'An editorial exhibition walking through shipped systems, architecture choices, applied AI/ML pipelines, and technical craft.',
  expoButtonLabel: 'Expo Mode',
  showMoreLabel: 'Show More',
  showNavigation: true,
  closingHeading: 'End of Exhibition',
  closingText:
    'Thank you for exploring the MR TECHNIQUES Engineering Edition. Return to the main portfolio to continue browsing.',
  comeBackLabel: 'Come Back',
};

interface SoftwareSectionProps {
  projects: CmsProject[];
  displayLimit?: number | 'all';
  moreProjectsLabel?: string;
  moreProjectsMode?: 'inline' | 'page';
  showAllOverride?: boolean;
  expoSettings?: ExpoModeSettings;
  brandName?: string;
}

export default function SoftwareSection({
  projects,
  displayLimit = 3,
  moreProjectsLabel = 'Show More',
  moreProjectsMode = 'inline',
  showAllOverride = false,
  expoSettings = DEFAULT_EXPO_SETTINGS,
  brandName = 'MR TECHNIQUES',
}: SoftwareSectionProps) {
  const [expanded, setExpanded] = useState(showAllOverride);
  const [expoOpen, setExpoOpen] = useState(false);

  const hasLimit = !expanded && displayLimit !== 'all' && projects.length > displayLimit;
  const visibleProjects = hasLimit ? projects.slice(0, displayLimit) : projects;
  const remainingCount = projects.length - visibleProjects.length;

  return (
    <section
      id="software"
      className="relative py-24 bg-[#08080b] border-t border-zinc-900 tech-grid-bg"
    >
      <div className="pointer-events-none absolute top-1/4 left-1/3 w-96 h-96 bg-cyan-600/10 rounded-full blur-[150px]" />

      <div className="max-w-7xl mx-auto px-4 sm:px-6 relative z-10">
        {/* Section Header */}
        <div className="flex flex-col md:flex-row md:items-end justify-between gap-6 mb-16">
          <div>
            <div className="flex items-center gap-2 text-xs font-mono tracking-widest text-cyan-400 uppercase mb-2">
              <span className="w-2 h-2 rounded-full bg-cyan-400 shadow-[0_0_8px_#38bdf8]" />
              05 // CODE &amp; INTELLIGENCE
            </div>
            <h2 className="font-display font-semibold text-3xl sm:text-5xl text-white tracking-wide">
              Software <span className="text-zinc-500">Dossier</span>
            </h2>
            <p className="mt-2 text-zinc-400 text-sm sm:text-base max-w-xl">
              Selected engineering systems, AI/ML builds, and full-stack applications managed dynamically through the CMS.
            </p>
          </div>

          <div className="flex items-center gap-3">
            <span className="px-3 py-1.5 rounded-full bg-cyan-500/10 border border-cyan-500/30 text-cyan-300 text-xs font-mono">
              PUBLISHED: {projects.length}
            </span>
          </div>
        </div>

        {/* Empty State */}
        {projects.length === 0 ? (
          <div className="rounded-2xl border border-dashed border-white/15 p-12 text-center text-sm text-zinc-400">
            No published projects yet. Add or publish projects in <code>/admin</code>.
          </div>
        ) : (
          <div className="space-y-12">
            {visibleProjects.map((project, index) => {
              const projectNumber = String(index + 1).padStart(2, '0');
              const cover =
                project.coverImage ||
                project.gallery?.[0] ||
                'https://images.unsplash.com/photo-1550751827-4bd374c3f58b?auto=format&fit=crop&w=1200&q=80';

              return (
                <motion.div
                  key={project.id}
                  initial={{ opacity: 0, y: 24 }}
                  whileInView={{ opacity: 1, y: 0 }}
                  viewport={{ once: true, margin: '-40px' }}
                  transition={{ duration: 0.5, delay: Math.min(index * 0.06, 0.24) }}
                  className="group relative rounded-3xl overflow-hidden glass-panel border border-white/[0.08] hover:border-cyan-500/40 transition-all duration-500 p-6 sm:p-8 lg:p-10 shadow-2xl"
                >
                  <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-center">
                    {/* Left: Visual Mockup / Cover */}
                    <div className="lg:col-span-6 relative rounded-2xl overflow-hidden bg-zinc-950 border border-white/[0.08] aspect-[16/10]">
                      {/* eslint-disable-next-line @next/next/no-img-element */}
                      <img
                        src={cover}
                        alt={project.name}
                        className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-700"
                      />

                      <div className="absolute top-3 left-3 flex items-center gap-2">
                        <span className="px-2.5 py-0.5 rounded text-[10px] font-mono tracking-wider bg-black/80 text-cyan-300 border border-cyan-500/40 backdrop-blur-md">
                          {project.status}
                        </span>
                        {project.featured && (
                          <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded text-[10px] font-mono bg-amber-500/20 text-amber-200 border border-amber-400/40 backdrop-blur-md">
                            <Star className="w-2.5 h-2.5 fill-amber-300" />
                            FEATURED
                          </span>
                        )}
                      </div>

                      {project.liveUrl && (
                        <div className="absolute bottom-3 right-3 flex items-center gap-1.5 px-2.5 py-0.5 rounded-full bg-emerald-500/20 border border-emerald-500/40 text-emerald-300 text-[10px] font-mono backdrop-blur-md">
                          <span className="w-1.5 h-1.5 rounded-full bg-emerald-400 animate-pulse" />
                          LIVE
                        </div>
                      )}
                    </div>

                    {/* Right: Technical Dossier */}
                    <div className="lg:col-span-6 flex flex-col justify-between space-y-5">
                      <div className="space-y-3">
                        <div className="flex items-center justify-between text-xs font-mono">
                          <span className="text-cyan-400 font-bold tracking-widest">
                            SYS_{projectNumber} {'//'} {project.category.toUpperCase()}
                          </span>
                          {(project.updatedYear || project.endDate || project.startDate) && (
                            <span className="text-zinc-500">
                              {project.updatedYear || project.endDate || project.startDate}
                            </span>
                          )}
                        </div>

                        <h3 className="font-display font-semibold text-2xl sm:text-3xl text-white group-hover:text-cyan-300 transition-colors">
                          {project.name}
                        </h3>

                        <p className="font-medium text-sm sm:text-base text-zinc-200">
                          {project.tagline}
                        </p>

                        <p className="text-sm text-zinc-400 leading-relaxed">
                          {project.description}
                        </p>
                      </div>

                      {project.metrics && project.metrics.length > 0 && (
                        <div className="grid grid-cols-3 gap-2 py-3 px-4 rounded-xl bg-zinc-950/60 border border-white/[0.06] font-mono">
                          {project.metrics.map((metric, i) => (
                            <div key={i} className="text-center">
                              <span className="text-[10px] text-zinc-500 block uppercase">
                                {metric.label}
                              </span>
                              <span className="text-xs sm:text-sm font-bold text-cyan-300">
                                {metric.value}
                              </span>
                            </div>
                          ))}
                        </div>
                      )}

                      <div className="flex flex-wrap gap-1.5">
                        {project.tags.map((tag) => (
                          <span
                            key={tag}
                            className="px-2.5 py-1 rounded-md text-[11px] font-mono bg-cyan-950/30 text-cyan-200 border border-cyan-800/40"
                          >
                            #{tag}
                          </span>
                        ))}
                      </div>

                      <div className="pt-2 flex flex-wrap items-center gap-3">
                        {project.githubUrl && (
                          <a
                            href={project.githubUrl}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="px-4 py-2 rounded-xl text-xs font-mono font-medium bg-zinc-900 hover:bg-zinc-800 text-zinc-200 border border-white/[0.1] transition-all inline-flex items-center gap-2"
                          >
                            <GithubIcon className="w-4 h-4" />
                            <span>View Code</span>
                          </a>
                        )}
                        {project.docsUrl && (
                          <a
                            href={project.docsUrl}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="px-4 py-2 rounded-xl text-xs font-mono font-medium bg-zinc-900 hover:bg-zinc-800 text-zinc-200 border border-white/[0.1] transition-all inline-flex items-center gap-2"
                          >
                            <FileText className="w-3.5 h-3.5" />
                            <span>Docs</span>
                          </a>
                        )}
                        {project.liveUrl && (
                          <a
                            href={project.liveUrl}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="px-4 py-2 rounded-xl text-xs font-mono font-semibold bg-cyan-500 hover:bg-cyan-400 text-black transition-all inline-flex items-center gap-2 shadow-[0_0_20px_rgba(6,182,212,0.35)]"
                          >
                            <span>Live Demo</span>
                            <ArrowUpRight className="w-4 h-4" />
                          </a>
                        )}
                      </div>
                    </div>
                  </div>
                </motion.div>
              );
            })}
          </div>
        )}

        {/* Exactly Two Primary Actions: SHOW MORE + EXPO MODE */}
        {!showAllOverride && (
          <div className="mt-14 flex flex-wrap items-center justify-center gap-4">
            {displayLimit !== 'all' && projects.length > displayLimit && (
              moreProjectsMode === 'page' ? (
                <Link
                  href="/projects"
                  className="inline-flex items-center gap-2 px-7 py-3 rounded-xl border border-cyan-500/40 bg-cyan-500/10 hover:bg-cyan-500/20 text-cyan-300 font-mono text-xs font-semibold uppercase tracking-widest transition-all"
                >
                  <span>
                    {expoSettings.showMoreLabel || moreProjectsLabel} ({remainingCount})
                  </span>
                  <ArrowUpRight className="w-4 h-4" />
                </Link>
              ) : (
                <button
                  type="button"
                  onClick={() => setExpanded((prev) => !prev)}
                  className="inline-flex items-center gap-2 px-7 py-3 rounded-xl border border-cyan-500/40 bg-cyan-500/10 hover:bg-cyan-500/20 text-cyan-300 font-mono text-xs font-semibold uppercase tracking-widest transition-all cursor-pointer"
                >
                  <span>
                    {expanded
                      ? 'Show Less'
                      : `${expoSettings.showMoreLabel || moreProjectsLabel} (${remainingCount})`}
                  </span>
                  {expanded ? (
                    <ChevronUp className="w-4 h-4" />
                  ) : (
                    <ChevronDown className="w-4 h-4" />
                  )}
                </button>
              )
            )}

            {expoSettings.enabled && projects.length > 0 && (
              <button
                type="button"
                onClick={() => setExpoOpen(true)}
                className="inline-flex items-center gap-2.5 px-7 py-3 rounded-xl bg-cyan-500 hover:bg-cyan-400 text-black font-mono text-xs font-bold uppercase tracking-widest shadow-[0_0_28px_rgba(6,182,212,0.35)] transition-all cursor-pointer"
              >
                <Layers className="w-4 h-4" />
                <span>{expoSettings.expoButtonLabel || 'Expo Mode'}</span>
              </button>
            )}
          </div>
        )}
      </div>

      {/* Fullscreen Shopify-Editions-Inspired Project Exhibition */}
      <ExpoModeExhibition
        open={expoOpen}
        projects={projects}
        settings={expoSettings}
        brandName={brandName}
        onExit={() => setExpoOpen(false)}
      />
    </section>
  );
}

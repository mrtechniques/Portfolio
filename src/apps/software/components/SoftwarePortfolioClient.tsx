'use client';

import { useState } from 'react';
import Link from 'next/link';
import {
  Terminal,
  Cpu,
  GraduationCap,
  Award,
  Briefcase,
  Mail,
  ExternalLink,
  Code2,
  Camera,
  Globe,
  Layers,
  Menu,
  X,
  ArrowUp,
  Sun,
  Moon,
  Trophy,
  Settings,
} from 'lucide-react';
import SoftwareTerminal from '@software/components/engineering/SoftwareTerminal';
import SoftwareSection from '@software/components/sections/SoftwareSection';
import TechnicalArsenal from '@software/components/sections/TechnicalArsenal';
import { GithubIcon } from '@software/components/common/Icons';
import { useTheme } from '@software/context/ThemeContext';
import { MAIN_HOME_URL, MEDIA_PORTFOLIO_URL, SOFTWARE_PORTFOLIO_URL } from '@software/lib/portfolioLinks';
import { SoftwareCmsDocument } from '@software/types/cms';

interface SoftwarePortfolioClientProps {
  cms: SoftwareCmsDocument;
}

export default function SoftwarePortfolioClient({ cms }: SoftwarePortfolioClientProps) {
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const { theme, toggleTheme } = useTheme();

  const { site, about, radarAxes, skillCategories, skills, projects, experience, education, certifications, achievements, contact } = cms;

  const isSectionVisible = (id: string) =>
    site.sections.some((s) => s.id === id && s.enabled);

  const skillsData = {
    radarAxes,
    categories: skillCategories,
    skills,
  };

  const groupedSkills = skillCategories
    .map((cat) => ({
      cat,
      items: skills.filter((s) => s.category === cat),
    }))
    .filter((g) => g.items.length > 0);

  return (
    <div className="min-h-screen bg-[#08080b] text-[#f4f4f7] overflow-x-clip">
      {/* Standalone Engineering Navigation */}
      <header className="sticky top-0 z-50 border-b border-white/[0.08] bg-[#08080b]/90 backdrop-blur-md">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 h-16 flex items-center justify-between gap-4">
          <a href="#home" className="flex items-center gap-2.5 select-none">
            <div className="w-8 h-8 rounded-lg border border-cyan-400/50 bg-cyan-500/10 flex items-center justify-center font-mono text-xs font-bold text-cyan-300">
              MT
            </div>
            <div className="flex flex-col leading-tight">
              <span className="font-display font-bold text-sm tracking-wider text-white uppercase">
                {site.brandName}
              </span>
              <span className="font-mono text-[9px] tracking-widest text-cyan-400">
                {site.brandSubtitle}
              </span>
            </div>
          </a>

          <nav aria-label="Software portfolio navigation" className="hidden lg:flex items-center gap-1">
            {site.navigation.map((item) => (
              <a
                key={item.id}
                href={item.href}
                className="px-2.5 py-1.5 rounded-md font-mono text-[11px] tracking-wide text-zinc-400 hover:text-cyan-300 hover:bg-cyan-500/10 transition-colors"
              >
                {item.label}
              </a>
            ))}
          </nav>

          <div className="flex items-center gap-2">
            {/* Cross-Portfolio Navigation (Desktop) */}
            <nav
              aria-label="Cross-portfolio navigation"
              className="hidden md:flex items-center gap-0.5 rounded-full border border-white/10 bg-white/[0.03] p-0.5 font-mono text-[10px] uppercase tracking-wider"
            >
              <a
                href={MAIN_HOME_URL}
                className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-zinc-400 hover:text-white hover:bg-white/[0.06] transition-colors"
                title="Main MR TECHNIQUES Homepage"
              >
                <Globe className="w-3 h-3" />
                <span>Home</span>
              </a>
              <a
                href={SOFTWARE_PORTFOLIO_URL}
                aria-current="page"
                className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full bg-cyan-500/20 text-cyan-300 border border-cyan-400/40"
              >
                <Code2 className="w-3 h-3" />
                <span>Software</span>
              </a>
              <a
                href={MEDIA_PORTFOLIO_URL}
                className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-zinc-400 hover:text-amber-300 hover:bg-amber-400/10 transition-colors"
                title="Photography & Videography Portfolio"
              >
                <Camera className="w-3 h-3" />
                <span>Media</span>
              </a>
            </nav>

            {/* Light / Dark Mode Button */}
            <button
              type="button"
              onClick={toggleTheme}
              title={`Switch to ${theme === 'dark' ? 'light' : 'dark'} mode`}
              aria-label={`Switch to ${theme === 'dark' ? 'light' : 'dark'} mode`}
              className="p-2 rounded-lg border border-white/10 text-zinc-300 hover:text-cyan-300 hover:border-cyan-400/40 transition-colors cursor-pointer"
            >
              {theme === 'dark' ? <Sun className="w-4 h-4" /> : <Moon className="w-4 h-4" />}
            </button>

            <button
              type="button"
              onClick={() => setMobileMenuOpen((p) => !p)}
              aria-label={mobileMenuOpen ? 'Close menu' : 'Open menu'}
              aria-expanded={mobileMenuOpen}
              className="lg:hidden p-2 rounded-lg border border-white/10 text-zinc-300 hover:text-white cursor-pointer"
            >
              {mobileMenuOpen ? <X className="w-4 h-4" /> : <Menu className="w-4 h-4" />}
            </button>
          </div>
        </div>

        {mobileMenuOpen && (
          <nav
            aria-label="Mobile navigation"
            className="lg:hidden border-t border-white/[0.08] bg-[#0a0a0e] px-4 py-3 grid grid-cols-2 gap-1.5 font-mono text-xs"
          >
            {site.navigation.map((item) => (
              <a
                key={item.id}
                href={item.href}
                onClick={() => setMobileMenuOpen(false)}
                className="px-3 py-2 rounded-lg text-zinc-300 hover:text-cyan-300 hover:bg-white/[0.04]"
              >
                {item.label}
              </a>
            ))}
            <div className="col-span-2 mt-2 pt-2 border-t border-white/[0.08] flex items-center gap-1.5">
              <a
                href={MAIN_HOME_URL}
                className="flex-1 inline-flex items-center justify-center gap-1.5 px-2.5 py-2 rounded-lg border border-white/10 text-zinc-300 hover:text-white hover:bg-white/[0.05] text-[11px] uppercase tracking-wider"
              >
                <Globe className="w-3.5 h-3.5" />
                <span>Home</span>
              </a>
              <a
                href={SOFTWARE_PORTFOLIO_URL}
                aria-current="page"
                className="flex-1 inline-flex items-center justify-center gap-1.5 px-2.5 py-2 rounded-lg bg-cyan-500/15 border border-cyan-400/40 text-cyan-300 text-[11px] uppercase tracking-wider"
              >
                <Code2 className="w-3.5 h-3.5" />
                <span>Software</span>
              </a>
              <a
                href={MEDIA_PORTFOLIO_URL}
                className="flex-1 inline-flex items-center justify-center gap-1.5 px-2.5 py-2 rounded-lg border border-white/10 text-zinc-300 hover:text-amber-300 hover:border-amber-400/40 text-[11px] uppercase tracking-wider"
              >
                <Camera className="w-3.5 h-3.5" />
                <span>Media</span>
              </a>
            </div>
          </nav>
        )}
      </header>

      <main>
        {/* 1. HOME / TERMINAL HERO */}
        {isSectionVisible('home') && (
          <section id="home" className="relative py-16 sm:py-24 tech-grid-bg overflow-hidden">
            <div className="pointer-events-none absolute top-16 left-1/4 w-96 h-96 bg-cyan-500/10 rounded-full blur-[150px]" />

            <div className="max-w-7xl mx-auto px-4 sm:px-6 space-y-10 relative z-10">
              <div className="max-w-3xl space-y-5">
                <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-cyan-500/10 border border-cyan-500/30 text-cyan-300 font-mono text-xs tracking-wider">
                  <Cpu className="w-3.5 h-3.5" />
                  <span>{site.heroBadge}</span>
                </div>

                <h1 className="font-display font-semibold text-4xl sm:text-6xl text-white tracking-wide leading-[1.06]">
                  {site.heroHeadingFirst}{' '}
                  <span className="text-cyan-400">{site.heroHeadingAccent}</span>
                </h1>

                <p className="text-zinc-400 text-base sm:text-lg leading-relaxed max-w-2xl">
                  {site.heroSubtitle}
                </p>

                <div className="flex flex-wrap items-center gap-3 pt-1 font-mono text-xs">
                  <a
                    href="#software"
                    className="px-5 py-2.5 rounded-lg bg-cyan-500 hover:bg-cyan-400 text-black font-semibold inline-flex items-center gap-2 transition-colors"
                  >
                    <Code2 className="w-4 h-4" />
                    <span>{site.primaryCtaLabel}</span>
                  </a>
                  <a
                    href="#contact"
                    className="px-5 py-2.5 rounded-lg border border-white/15 hover:border-cyan-400/60 text-zinc-200 hover:text-white inline-flex items-center gap-2 transition-colors"
                  >
                    <Mail className="w-4 h-4" />
                    <span>{site.secondaryCtaLabel}</span>
                  </a>
                </div>
              </div>

              <div className="space-y-2">
                <div className="flex items-center gap-2 text-[11px] font-mono text-zinc-500 uppercase tracking-widest">
                  <Terminal className="w-3.5 h-3.5 text-cyan-400" />
                  <span>Interactive Engineering Terminal</span>
                </div>
                <SoftwareTerminal />
              </div>
            </div>
          </section>
        )}

        {/* 2. ABOUT ME */}
        {isSectionVisible('about') && (
          <section id="about" className="py-20 sm:py-24 border-t border-zinc-900">
            <div className="max-w-7xl mx-auto px-4 sm:px-6 grid grid-cols-1 lg:grid-cols-12 gap-10 items-start">
              <div className="lg:col-span-5 space-y-4">
                <div className="text-xs font-mono tracking-widest text-cyan-400 uppercase">
                  {about.eyebrow}
                </div>
                <h2 className="font-display font-semibold text-3xl sm:text-4xl text-white">
                  {about.heading}
                </h2>
                {about.profileImageUrl && (
                  <div className="relative w-48 h-48 rounded-2xl overflow-hidden border border-cyan-500/30">
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    <img
                      src={about.profileImageUrl}
                      alt={site.brandName}
                      className="w-full h-full object-cover"
                    />
                  </div>
                )}
              </div>

              <div className="lg:col-span-7 space-y-5 text-zinc-300 text-base sm:text-lg leading-relaxed">
                <p>{about.intro}</p>
                <p className="text-zinc-400 text-sm sm:text-base">{about.bio}</p>
                {about.highlights.length > 0 && (
                  <div className="flex flex-wrap gap-2 pt-1">
                    {about.highlights.map((h) => (
                      <span
                        key={h}
                        className="px-3 py-1 rounded-full font-mono text-[11px] bg-cyan-500/10 border border-cyan-500/30 text-cyan-300"
                      >
                        {h}
                      </span>
                    ))}
                  </div>
                )}
              </div>
            </div>
          </section>
        )}

        {/* 3. TECHNICAL ARSENAL (Side-by-Side Radar + Draggable Stack) */}
        {isSectionVisible('arsenal') && <TechnicalArsenal skillsData={skillsData} />}

        {/* 4. SKILLS & TECHNOLOGIES */}
        {isSectionVisible('skills') && groupedSkills.length > 0 && (
          <section id="skills" className="py-20 sm:py-24 border-t border-zinc-900 bg-[#09090d]">
            <div className="max-w-7xl mx-auto px-4 sm:px-6 space-y-10">
              <div className="space-y-2">
                <div className="text-xs font-mono tracking-widest text-cyan-400 uppercase flex items-center gap-2">
                  <Layers className="w-3.5 h-3.5" />
                  04 // SKILLS &amp; TECHNOLOGIES
                </div>
                <h2 className="font-display font-semibold text-3xl sm:text-4xl text-white">
                  Core Stack
                </h2>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6 font-mono text-xs">
                {groupedSkills.map((group) => (
                  <div
                    key={group.cat}
                    className="p-6 rounded-2xl border border-white/[0.08] bg-zinc-950/70 space-y-3"
                  >
                    <h3 className="text-cyan-300 font-semibold uppercase tracking-wider">
                      {group.cat}
                    </h3>
                    <div className="flex flex-wrap gap-2">
                      {group.items.map((s) => (
                        <span
                          key={s.id}
                          className="px-2.5 py-1 rounded bg-zinc-900 border border-white/[0.08] text-zinc-300"
                        >
                          {s.name}
                        </span>
                      ))}
                    </div>
                  </div>
                ))}
              </div>
            </div>
          </section>
        )}

        {/* 5. PROJECTS (Show More + Expo Mode Exhibition) */}
        {isSectionVisible('projects') && (
          <SoftwareSection
            projects={projects}
            displayLimit={site.projectDisplayLimit}
            moreProjectsLabel={site.moreProjectsLabel}
            moreProjectsMode={site.moreProjectsMode}
            expoSettings={site.expoMode}
            brandName={site.brandName}
          />
        )}

        {/* 6. EXPERIENCE & ACTIVITIES */}
        {isSectionVisible('experience') && (
          <section id="experience" className="py-20 sm:py-24 border-t border-zinc-900">
            <div className="max-w-7xl mx-auto px-4 sm:px-6 space-y-8">
              <div className="space-y-2">
                <div className="text-xs font-mono tracking-widest text-cyan-400 uppercase flex items-center gap-2">
                  <Briefcase className="w-3.5 h-3.5" />
                  06 // EXPERIENCE &amp; ACTIVITIES
                </div>
                <h2 className="font-display font-semibold text-3xl sm:text-4xl text-white">
                  Experience &amp; Roles
                </h2>
              </div>

              {experience.length === 0 ? (
                <div className="rounded-2xl border border-dashed border-white/15 p-8 text-sm text-zinc-400">
                  Add experience entries in <code>/admin</code>.
                </div>
              ) : (
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4 text-sm">
                  {experience.map((item) => (
                    <div
                      key={item.id}
                      className="rounded-2xl border border-white/[0.08] bg-zinc-950/70 p-6 space-y-1.5"
                    >
                      <div className="flex items-start justify-between gap-2">
                        <div className="font-display font-semibold text-lg text-white">
                          {item.organization}
                        </div>
                        {(item.startDate || item.current) && (
                          <span className="font-mono text-[10px] text-zinc-500 shrink-0">
                            {item.startDate}
                            {item.current ? ' — Present' : item.endDate ? ` — ${item.endDate}` : ''}
                          </span>
                        )}
                      </div>
                      <div className="font-mono text-xs text-cyan-300">{item.role}</div>
                      {item.description && (
                        <p className="text-xs text-zinc-400 pt-1 leading-relaxed">
                          {item.description}
                        </p>
                      )}
                    </div>
                  ))}
                </div>
              )}
            </div>
          </section>
        )}

        {/* 7. EDUCATION */}
        {isSectionVisible('education') && (
          <section id="education" className="py-20 sm:py-24 border-t border-zinc-900 bg-[#09090d]">
            <div className="max-w-7xl mx-auto px-4 sm:px-6 space-y-8">
              <div className="space-y-2">
                <div className="text-xs font-mono tracking-widest text-cyan-400 uppercase flex items-center gap-2">
                  <GraduationCap className="w-3.5 h-3.5" />
                  07 // EDUCATION
                </div>
                <h2 className="font-display font-semibold text-3xl sm:text-4xl text-white">
                  Academic Background
                </h2>
              </div>

              <div className="space-y-4">
                {education.map((edu) => (
                  <div
                    key={edu.id}
                    className="rounded-2xl border border-white/[0.08] bg-zinc-950/80 p-6 sm:p-8 flex flex-col sm:flex-row sm:items-center justify-between gap-4"
                  >
                    <div className="space-y-1">
                      <h3 className="font-display font-semibold text-xl text-white">
                        {edu.degree}
                      </h3>
                      <p className="text-sm text-zinc-400">
                        {edu.institution}
                        {edu.university ? ` · ${edu.university}` : ''}
                      </p>
                      {edu.description && (
                        <p className="text-xs text-zinc-500 pt-1">{edu.description}</p>
                      )}
                    </div>
                    <div className="flex flex-wrap gap-2 shrink-0">
                      {edu.dates && (
                        <span className="px-3 py-1 rounded-full border border-white/10 text-zinc-300 font-mono text-[11px]">
                          {edu.dates}
                        </span>
                      )}
                      {edu.grade && (
                        <span className="px-3 py-1 rounded-full bg-cyan-500/10 border border-cyan-500/30 text-cyan-300 font-mono text-[11px]">
                          {edu.grade}
                        </span>
                      )}
                    </div>
                  </div>
                ))}
              </div>
            </div>
          </section>
        )}

        {/* 8. CERTIFICATIONS & COURSES */}
        {isSectionVisible('certifications') && (
          <section id="certifications" className="py-20 sm:py-24 border-t border-zinc-900">
            <div className="max-w-7xl mx-auto px-4 sm:px-6 space-y-8">
              <div className="space-y-2">
                <div className="text-xs font-mono tracking-widest text-cyan-400 uppercase flex items-center gap-2">
                  <Award className="w-3.5 h-3.5" />
                  08 // CERTIFICATIONS &amp; COURSES
                </div>
                <h2 className="font-display font-semibold text-3xl sm:text-4xl text-white">
                  Credentials
                </h2>
              </div>

              {certifications.length === 0 ? (
                <div className="rounded-2xl border border-dashed border-white/15 bg-zinc-950/60 p-6 sm:p-8 text-sm text-zinc-400">
                  Add verified certifications and courses from <code>/admin</code>.
                </div>
              ) : (
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  {certifications.map((cert) => (
                    <div
                      key={cert.id}
                      className="rounded-2xl border border-white/[0.08] bg-zinc-950/70 p-6 space-y-2"
                    >
                      <div className="flex items-start justify-between gap-2">
                        <h3 className="font-display font-semibold text-lg text-white">
                          {cert.title}
                        </h3>
                        {cert.issueDate && (
                          <span className="font-mono text-[10px] text-zinc-500 shrink-0">
                            {cert.issueDate}
                          </span>
                        )}
                      </div>
                      <p className="font-mono text-xs text-cyan-300">{cert.issuer}</p>
                      {cert.description && (
                        <p className="text-xs text-zinc-400">{cert.description}</p>
                      )}
                      {cert.credentialUrl && (
                        <a
                          href={cert.credentialUrl}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="inline-flex items-center gap-1 font-mono text-[11px] text-cyan-300 hover:text-white pt-1"
                        >
                          <span>Verify Credential</span>
                          <ExternalLink className="w-3 h-3" />
                        </a>
                      )}
                    </div>
                  ))}
                </div>
              )}
            </div>
          </section>
        )}

        {/* 9. ACHIEVEMENTS */}
        {isSectionVisible('achievements') && achievements.length > 0 && (
          <section id="achievements" className="py-20 sm:py-24 border-t border-zinc-900 bg-[#09090d]">
            <div className="max-w-7xl mx-auto px-4 sm:px-6 space-y-8">
              <div className="space-y-2">
                <div className="text-xs font-mono tracking-widest text-cyan-400 uppercase flex items-center gap-2">
                  <Trophy className="w-3.5 h-3.5" />
                  09 // ACHIEVEMENTS &amp; RECOGNITION
                </div>
                <h2 className="font-display font-semibold text-3xl sm:text-4xl text-white">
                  Milestones
                </h2>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                {achievements.map((ach) => (
                  <div
                    key={ach.id}
                    className="rounded-2xl border border-white/[0.08] bg-zinc-950/70 p-6 space-y-1.5"
                  >
                    <div className="flex items-start justify-between gap-2">
                      <h3 className="font-display font-semibold text-lg text-white">{ach.title}</h3>
                      {ach.date && (
                        <span className="font-mono text-[10px] text-zinc-500">{ach.date}</span>
                      )}
                    </div>
                    {ach.organization && (
                      <p className="font-mono text-xs text-cyan-300">{ach.organization}</p>
                    )}
                    {ach.description && <p className="text-xs text-zinc-400">{ach.description}</p>}
                  </div>
                ))}
              </div>
            </div>
          </section>
        )}

        {/* 10. CONTACT */}
        {isSectionVisible('contact') && (
          <section id="contact" className="py-20 sm:py-24 border-t border-zinc-900 bg-[#09090d] tech-grid-bg">
            <div className="max-w-4xl mx-auto px-4 sm:px-6 text-center space-y-6">
              <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-cyan-500/10 border border-cyan-500/30 text-cyan-300 font-mono text-xs tracking-widest uppercase">
                {contact.eyebrow}
              </div>
              <h2 className="font-display font-semibold text-3xl sm:text-5xl text-white">
                {contact.heading}
              </h2>
              <p className="text-zinc-400 text-base sm:text-lg max-w-xl mx-auto">
                {contact.description}
              </p>

              <div className="flex flex-wrap items-center justify-center gap-4 pt-2 font-mono text-xs">
                <a
                  href={`mailto:${contact.email}`}
                  className="px-6 py-3 rounded-xl bg-cyan-500 hover:bg-cyan-400 text-black font-bold inline-flex items-center gap-2 transition-colors"
                >
                  <Mail className="w-4 h-4" />
                  <span>{contact.email}</span>
                </a>
                {contact.socialLinks.map((link) => (
                  <a
                    key={link.id}
                    href={link.url}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="px-6 py-3 rounded-xl border border-white/15 hover:border-cyan-400/50 text-zinc-200 hover:text-white inline-flex items-center gap-2 transition-colors"
                  >
                    {link.platform === 'github' && <GithubIcon className="w-4 h-4" />}
                    <span>{link.label}</span>
                    <ExternalLink className="w-3.5 h-3.5" />
                  </a>
                ))}
              </div>
            </div>
          </section>
        )}
      </main>

      {/* Footer */}
      <footer className="border-t border-white/[0.08] bg-[#050507] py-8 px-4 sm:px-6">
        <div className="max-w-7xl mx-auto flex flex-col sm:flex-row items-center justify-between gap-4 text-xs font-mono text-zinc-500">
          <span>
            &copy; {new Date().getFullYear()} {site.footerText}
          </span>
          <div className="flex items-center gap-5">
            <Link
              href="/admin"
              className="inline-flex items-center gap-1.5 text-zinc-500 hover:text-cyan-300 transition-colors"
            >
              <Settings className="w-3.5 h-3.5" />
              <span>Admin</span>
            </Link>
            <a
              href="#home"
              className="inline-flex items-center gap-1.5 text-zinc-400 hover:text-cyan-300 transition-colors"
            >
              <span>Back to top</span>
              <ArrowUp className="w-3.5 h-3.5" />
            </a>
          </div>
        </div>
      </footer>
    </div>
  );
}

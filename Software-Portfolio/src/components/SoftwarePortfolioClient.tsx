'use client';

import { useState } from 'react';
import {
  Terminal,
  Cpu,
  GraduationCap,
  Award,
  Briefcase,
  Mail,
  ExternalLink,
  Code2,
  Layers,
  Menu,
  X,
  ArrowUp,
} from 'lucide-react';
import SoftwareTerminal from '@/components/engineering/SoftwareTerminal';
import EngineeringARHud from '@/components/engineering/EngineeringARHud';
import SoftwareSection from '@/components/sections/SoftwareSection';
import TechnicalArsenal from '@/components/sections/TechnicalArsenal';
import { GithubIcon } from '@/components/common/Icons';
import { ProjectItem, SkillsData } from '@/types';

interface SoftwarePortfolioClientProps {
  projects: ProjectItem[];
  skillsData: SkillsData;
}

const NAV_LINKS = [
  { label: 'Home', href: '#home' },
  { label: 'About', href: '#about' },
  { label: 'Arsenal', href: '#arsenal' },
  { label: 'Skills', href: '#skills' },
  { label: 'Projects', href: '#software' },
  { label: 'Experience', href: '#experience' },
  { label: 'Education', href: '#education' },
  { label: 'Certifications', href: '#certifications' },
  { label: 'Contact', href: '#contact' },
];

export default function SoftwarePortfolioClient({
  projects,
  skillsData,
}: SoftwarePortfolioClientProps) {
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  const email = process.env.NEXT_PUBLIC_CONTACT_EMAIL || 'shajithtt786@gmail.com';
  const githubUrl = process.env.NEXT_PUBLIC_GITHUB_URL || 'https://github.com/mrtechniques';

  return (
    <div className="min-h-screen bg-[#08080b] text-[#f4f4f7] overflow-x-clip">
      {/* Standalone Engineering Navigation (Zero Software/Media Switcher) */}
      <header className="sticky top-0 z-50 border-b border-white/[0.08] bg-[#08080b]/90 backdrop-blur-md">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 h-16 flex items-center justify-between gap-4">
          <a href="#home" className="flex items-center gap-2.5 select-none">
            <div className="w-8 h-8 rounded-lg border border-cyan-400/50 bg-cyan-500/10 flex items-center justify-center font-mono text-xs font-bold text-cyan-300">
              MT
            </div>
            <div className="flex flex-col leading-tight">
              <span className="font-display font-bold text-sm tracking-wider text-white uppercase">
                MR TECHNIQUES
              </span>
              <span className="font-mono text-[9px] tracking-widest text-cyan-400">
                SOFTWARE &amp; AI/ML
              </span>
            </div>
          </a>

          <nav aria-label="Software portfolio navigation" className="hidden lg:flex items-center gap-1">
            {NAV_LINKS.map((item) => (
              <a
                key={item.href}
                href={item.href}
                className="px-2.5 py-1.5 rounded-md font-mono text-[11px] tracking-wide text-zinc-400 hover:text-cyan-300 hover:bg-cyan-500/10 transition-colors"
              >
                {item.label}
              </a>
            ))}
          </nav>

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

        {mobileMenuOpen && (
          <nav
            aria-label="Mobile navigation"
            className="lg:hidden border-t border-white/[0.08] bg-[#0a0a0e] px-4 py-3 grid grid-cols-2 gap-1.5 font-mono text-xs"
          >
            {NAV_LINKS.map((item) => (
              <a
                key={item.href}
                href={item.href}
                onClick={() => setMobileMenuOpen(false)}
                className="px-3 py-2 rounded-lg text-zinc-300 hover:text-cyan-300 hover:bg-white/[0.04]"
              >
                {item.label}
              </a>
            ))}
          </nav>
        )}
      </header>

      <main>
        {/* 1. HOME / TERMINAL HERO + ENGINEERING AR HUD */}
        <section id="home" className="relative py-16 sm:py-24 tech-grid-bg overflow-hidden">
          <div className="pointer-events-none absolute top-16 left-1/4 w-96 h-96 bg-cyan-500/10 rounded-full blur-[150px]" />

          <div className="max-w-7xl mx-auto px-4 sm:px-6 space-y-10 relative z-10">
            <div className="max-w-3xl space-y-5">
              <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-cyan-500/10 border border-cyan-500/30 text-cyan-300 font-mono text-xs tracking-wider">
                <Cpu className="w-3.5 h-3.5" />
                <span>BE AI &amp; ML ENGINEERING STUDENT • SOFTWARE DEVELOPER</span>
              </div>

              <h1 className="font-display font-black text-4xl sm:text-6xl text-white tracking-tight leading-[1.06]">
                Mohammed <span className="text-cyan-400">Shajith</span>
              </h1>

              <p className="text-zinc-400 text-sm sm:text-base leading-relaxed max-w-2xl">
                Interactive engineering portfolio of MR TECHNIQUES — building full-stack web applications, computer vision pipelines, and clean software systems.
              </p>

              <div className="flex flex-wrap items-center gap-3 pt-1 font-mono text-xs">
                <a
                  href="#software"
                  className="px-5 py-2.5 rounded-lg bg-cyan-500 hover:bg-cyan-400 text-black font-semibold inline-flex items-center gap-2 transition-colors"
                >
                  <Code2 className="w-4 h-4" />
                  <span>Explore Projects</span>
                </a>
                <a
                  href="#contact"
                  className="px-5 py-2.5 rounded-lg border border-white/15 hover:border-cyan-400/60 text-zinc-200 hover:text-white inline-flex items-center gap-2 transition-colors"
                >
                  <Mail className="w-4 h-4" />
                  <span>Contact</span>
                </a>
              </div>
            </div>

            {/* Interactive Software Terminal (Preserved Exact Implementation) */}
            <div className="space-y-2">
              <div className="flex items-center gap-2 text-[11px] font-mono text-zinc-500 uppercase tracking-widest">
                <Terminal className="w-3.5 h-3.5 text-cyan-400" />
                <span>Interactive Engineering Terminal</span>
              </div>
              <SoftwareTerminal />
            </div>

            {/* Engineering-Adapted AR HUD */}
            <EngineeringARHud />
          </div>
        </section>

        {/* 2. ABOUT ME */}
        <section id="about" className="py-20 sm:py-24 border-t border-zinc-900">
          <div className="max-w-7xl mx-auto px-4 sm:px-6 grid grid-cols-1 lg:grid-cols-12 gap-10 items-start">
            <div className="lg:col-span-5 space-y-3">
              <div className="text-xs font-mono tracking-widest text-cyan-400 uppercase">
                02 // ABOUT ME
              </div>
              <h2 className="font-display font-black text-3xl sm:text-4xl text-white">
                Engineering Profile
              </h2>
            </div>

            <div className="lg:col-span-7 space-y-4 text-zinc-300 text-sm sm:text-base leading-relaxed">
              <p>
                I am <strong className="text-white">Mohammed Shajith (MR TECHNIQUES)</strong>, a Bachelor of Engineering student specializing in <strong className="text-cyan-300">Artificial Intelligence &amp; Machine Learning</strong> and a full-stack software developer.
              </p>
              <p className="text-zinc-400 text-sm">
                My focus sits at the intersection of modern web engineering (Next.js, TypeScript, React) and applied computer vision / machine learning pipelines (Python, PyTorch, OpenCV). Every system is designed for clarity, responsiveness, and long-term maintainability.
              </p>
            </div>
          </div>
        </section>

        {/* 3. TECHNICAL ARSENAL (Preserved Radar + Matrix) */}
        <TechnicalArsenal skillsData={skillsData} />

        {/* 4. SKILLS & TECHNOLOGIES */}
        <section id="skills" className="py-20 sm:py-24 border-t border-zinc-900 bg-[#09090d]">
          <div className="max-w-7xl mx-auto px-4 sm:px-6 space-y-10">
            <div className="space-y-2">
              <div className="text-xs font-mono tracking-widest text-cyan-400 uppercase flex items-center gap-2">
                <Layers className="w-3.5 h-3.5" />
                04 // SKILLS &amp; TECHNOLOGIES
              </div>
              <h2 className="font-display font-black text-3xl sm:text-4xl text-white">
                Core Stack
              </h2>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-3 gap-6 font-mono text-xs">
              <div className="p-6 rounded-2xl border border-white/[0.08] bg-zinc-950/70 space-y-3">
                <h3 className="text-cyan-300 font-semibold uppercase tracking-wider">Frontend &amp; Web</h3>
                <div className="flex flex-wrap gap-2">
                  {['Next.js', 'React', 'TypeScript', 'Tailwind CSS', 'Framer Motion', 'HTML / CSS'].map((s) => (
                    <span key={s} className="px-2.5 py-1 rounded bg-zinc-900 border border-white/[0.08] text-zinc-300">
                      {s}
                    </span>
                  ))}
                </div>
              </div>

              <div className="p-6 rounded-2xl border border-white/[0.08] bg-zinc-950/70 space-y-3">
                <h3 className="text-cyan-300 font-semibold uppercase tracking-wider">AI / ML &amp; Vision</h3>
                <div className="flex flex-wrap gap-2">
                  {['Python', 'PyTorch', 'OpenCV', 'YOLOv8', 'FastAPI', 'NumPy'].map((s) => (
                    <span key={s} className="px-2.5 py-1 rounded bg-zinc-900 border border-white/[0.08] text-zinc-300">
                      {s}
                    </span>
                  ))}
                </div>
              </div>

              <div className="p-6 rounded-2xl border border-white/[0.08] bg-zinc-950/70 space-y-3">
                <h3 className="text-cyan-300 font-semibold uppercase tracking-wider">Tools &amp; Workflow</h3>
                <div className="flex flex-wrap gap-2">
                  {['Git & GitHub', 'Node.js', 'REST APIs', 'Docker', 'Vercel', 'Linux CLI'].map((s) => (
                    <span key={s} className="px-2.5 py-1 rounded bg-zinc-900 border border-white/[0.08] text-zinc-300">
                      {s}
                    </span>
                  ))}
                </div>
              </div>
            </div>
          </div>
        </section>

        {/* 5. PROJECTS (Preserved SoftwareSection) */}
        <SoftwareSection initialProjects={projects} />

        {/* 6. EXPERIENCE & ACTIVITIES */}
        <section id="experience" className="py-20 sm:py-24 border-t border-zinc-900">
          <div className="max-w-7xl mx-auto px-4 sm:px-6 space-y-8">
            <div className="space-y-2">
              <div className="text-xs font-mono tracking-widest text-cyan-400 uppercase flex items-center gap-2">
                <Briefcase className="w-3.5 h-3.5" />
                06 // EXPERIENCE &amp; ACTIVITIES
              </div>
              <h2 className="font-display font-black text-3xl sm:text-4xl text-white">
                Experience &amp; Roles
              </h2>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-4 text-sm">
              {[
                { role: 'PR and Marketing Head', org: 'Matrix Fusion 4.0' },
                { role: 'Joint Secretary', org: 'Yenartificia' },
                { role: 'Member', org: 'IEEE Mangalore Subsection' },
                { role: 'Member', org: 'JCI Vengara' },
              ].map((item) => (
                <div
                  key={`${item.org}-${item.role}`}
                  className="rounded-2xl border border-white/[0.08] bg-zinc-950/70 p-6 space-y-1"
                >
                  <div className="font-display font-bold text-lg text-white">{item.org}</div>
                  <div className="font-mono text-xs text-cyan-300">{item.role}</div>
                </div>
              ))}
            </div>
          </div>
        </section>

        {/* 7. EDUCATION */}
        <section id="education" className="py-20 sm:py-24 border-t border-zinc-900 bg-[#09090d]">
          <div className="max-w-7xl mx-auto px-4 sm:px-6 space-y-8">
            <div className="space-y-2">
              <div className="text-xs font-mono tracking-widest text-cyan-400 uppercase flex items-center gap-2">
                <GraduationCap className="w-3.5 h-3.5" />
                07 // EDUCATION
              </div>
              <h2 className="font-display font-black text-3xl sm:text-4xl text-white">
                Academic Background
              </h2>
            </div>

            <div className="rounded-2xl border border-white/[0.08] bg-zinc-950/80 p-6 sm:p-8 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
              <div className="space-y-1">
                <h3 className="font-display font-bold text-xl text-white">
                  Bachelor of Engineering — Artificial Intelligence &amp; Machine Learning
                </h3>
                <p className="text-sm text-zinc-400">
                  Yenepoya Institute of Technology · Visvesvaraya Technological University (VTU)
                </p>
              </div>
              <span className="px-3 py-1 rounded-full bg-cyan-500/10 border border-cyan-500/30 text-cyan-300 font-mono text-[11px] w-fit shrink-0">
                BE (AI &amp; ML)
              </span>
            </div>
          </div>
        </section>

        {/* 8. CERTIFICATIONS & ACHIEVEMENTS */}
        <section id="certifications" className="py-20 sm:py-24 border-t border-zinc-900">
          <div className="max-w-7xl mx-auto px-4 sm:px-6 space-y-8">
            <div className="space-y-2">
              <div className="text-xs font-mono tracking-widest text-cyan-400 uppercase flex items-center gap-2">
                <Award className="w-3.5 h-3.5" />
                08 // CERTIFICATIONS &amp; ACHIEVEMENTS
              </div>
              <h2 className="font-display font-black text-3xl sm:text-4xl text-white">
                Credentials &amp; Milestones
              </h2>
            </div>

            <div className="rounded-2xl border border-dashed border-white/15 bg-zinc-950/60 p-6 sm:p-8 text-sm text-zinc-400 space-y-2">
              <p className="text-zinc-200 font-medium">Editable Certifications Slot</p>
              <p>
                Add verified course certificates, awards, competition rankings, or publications when ready. No fabricated credentials are listed.
              </p>
            </div>
          </div>
        </section>

        {/* 9. CONTACT */}
        <section id="contact" className="py-20 sm:py-24 border-t border-zinc-900 bg-[#09090d] tech-grid-bg">
          <div className="max-w-4xl mx-auto px-4 sm:px-6 text-center space-y-6">
            <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-cyan-500/10 border border-cyan-500/30 text-cyan-300 font-mono text-xs tracking-widest uppercase">
              09 // CONTACT
            </div>
            <h2 className="font-display font-black text-3xl sm:text-5xl text-white">
              Let&apos;s Build Something Solid
            </h2>
            <p className="text-zinc-400 text-sm sm:text-base max-w-xl mx-auto">
              Available for software engineering collaborations, full-stack web builds, and AI/ML prototypes.
            </p>

            <div className="flex flex-wrap items-center justify-center gap-4 pt-2 font-mono text-xs">
              <a
                href={`mailto:${email}`}
                className="px-6 py-3 rounded-xl bg-cyan-500 hover:bg-cyan-400 text-black font-bold inline-flex items-center gap-2 transition-colors"
              >
                <Mail className="w-4 h-4" />
                <span>{email}</span>
              </a>
              <a
                href={githubUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="px-6 py-3 rounded-xl border border-white/15 hover:border-cyan-400/50 text-zinc-200 hover:text-white inline-flex items-center gap-2 transition-colors"
              >
                <GithubIcon className="w-4 h-4" />
                <span>GitHub</span>
                <ExternalLink className="w-3.5 h-3.5" />
              </a>
            </div>
          </div>
        </section>
      </main>

      {/* Footer */}
      <footer className="border-t border-white/[0.08] bg-[#050507] py-8 px-4 sm:px-6">
        <div className="max-w-7xl mx-auto flex flex-col sm:flex-row items-center justify-between gap-4 text-xs font-mono text-zinc-500">
          <span>&copy; {new Date().getFullYear()} Mohammed Shajith — MR TECHNIQUES Engineering.</span>
          <a
            href="#home"
            className="inline-flex items-center gap-1.5 text-zinc-400 hover:text-cyan-300 transition-colors"
          >
            <span>Back to top</span>
            <ArrowUp className="w-3.5 h-3.5" />
          </a>
        </div>
      </footer>
    </div>
  );
}

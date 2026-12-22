import { getPublicCms } from '@software/lib/cms/store';
import Link from 'next/link';
import { ArrowLeft, Briefcase } from 'lucide-react';

export const dynamic = 'force-dynamic';

export default function SoftwareExperiencePage() {
  const cms = getPublicCms();
  return (
    <main className="min-h-screen bg-[#08080b] text-[#f4f4f7] py-12 px-4 sm:px-6">
      <div className="max-w-5xl mx-auto space-y-10">
        <Link
          href="/software"
          className="inline-flex items-center gap-2 font-mono text-xs text-cyan-300 hover:text-white transition-colors"
        >
          <ArrowLeft className="w-3.5 h-3.5" />
          <span>Back to Software Portfolio</span>
        </Link>
        <div>
          <div className="text-xs font-mono tracking-widest text-cyan-400 uppercase flex items-center gap-2">
            <Briefcase className="w-3.5 h-3.5" /> Experience &amp; Roles
          </div>
          <h1 className="font-display text-3xl sm:text-5xl text-white mt-2">Experience</h1>
        </div>
        <div className="space-y-4">
          {cms.experience.map((exp) => (
            <article
              key={exp.id}
              className="rounded-2xl border border-white/10 bg-white/[0.02] p-6 space-y-2"
            >
              <div className="flex flex-wrap items-baseline justify-between gap-2">
                <h2 className="text-xl font-semibold text-white">{exp.role}</h2>
                <span className="font-mono text-xs text-cyan-300">
                  {[exp.startDate, exp.current ? 'Present' : exp.endDate].filter(Boolean).join(' – ')}
                </span>
              </div>
              <div className="text-sm text-zinc-400">{exp.organization}</div>
              {exp.description && (
                <p className="text-sm text-zinc-300 leading-relaxed pt-1">{exp.description}</p>
              )}
            </article>
          ))}
        </div>
      </div>
    </main>
  );
}

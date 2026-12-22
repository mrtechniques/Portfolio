import { getPublicCms } from '@software/lib/cms/store';
import SoftwareSection from '@software/components/sections/SoftwareSection';
import Link from 'next/link';
import { ArrowLeft } from 'lucide-react';

export const dynamic = 'force-dynamic';

export default function SoftwareProjectsPage() {
  const cms = getPublicCms();
  return (
    <main className="min-h-screen bg-[#08080b] text-[#f4f4f7]">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 pt-8">
        <Link
          href="/software"
          className="inline-flex items-center gap-2 font-mono text-xs text-cyan-300 hover:text-white transition-colors"
        >
          <ArrowLeft className="w-3.5 h-3.5" />
          <span>Back to Software Portfolio</span>
        </Link>
      </div>
      <SoftwareSection projects={cms.projects} displayLimit="all" showAllOverride />
    </main>
  );
}

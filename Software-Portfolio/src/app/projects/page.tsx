import Link from 'next/link';
import { ArrowLeft } from 'lucide-react';
import { getPublicCms } from '@/lib/cms/store';
import SoftwareSection from '@/components/sections/SoftwareSection';

export const dynamic = 'force-dynamic';

export default function AllProjectsPage() {
  const cms = getPublicCms();
  return (
    <div className="min-h-screen bg-[#08080b] text-[#f4f4f7]">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 pt-8">
        <Link
          href="/"
          className="inline-flex items-center gap-2 font-mono text-xs text-cyan-300 hover:text-white transition-colors"
        >
          <ArrowLeft className="w-4 h-4" />
          <span>Back to Portfolio</span>
        </Link>
      </div>
      <SoftwareSection projects={cms.projects} displayLimit="all" showAllOverride />
    </div>
  );
}

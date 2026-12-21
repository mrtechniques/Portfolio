import HomeExperience from '@/components/HomeExperience';
import { getPublicGraph } from '@/lib/graphStore';

export const dynamic = 'force-dynamic';

export default function HomePage() {
  const initialGraph = getPublicGraph();
  return <HomeExperience initialGraph={initialGraph} />;
}

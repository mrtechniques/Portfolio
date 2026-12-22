import HomeExperience from '@home/components/HomeExperience';
import { getPublicGraph } from '@home/lib/graphStore';

export const dynamic = 'force-dynamic';

export default function HomePage() {
  const initialGraph = getPublicGraph();
  return <HomeExperience initialGraph={initialGraph} />;
}

import { getMediaPortfolioData } from '@/lib/media/provider';
import MediaPortfolioClient from '@/components/media/MediaPortfolioClient';

// Always serve fresh published CMS records without needing a rebuild
export const dynamic = 'force-dynamic';

export default async function Home() {
  const data = await getMediaPortfolioData();
  return <MediaPortfolioClient data={data} />;
}

import { getMediaPortfolioData } from '@/lib/media/provider';
import MediaPortfolioClient from '@/components/media/MediaPortfolioClient';

// 1 Hour ISR (Incremental Static Regeneration)
export const revalidate = 3600;

export default async function Home() {
  const data = await getMediaPortfolioData();
  return <MediaPortfolioClient data={data} />;
}

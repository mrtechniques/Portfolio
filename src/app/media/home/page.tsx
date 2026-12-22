import { getMediaPortfolioData } from '@media/lib/media/provider';
import MediaPortfolioClient from '@media/components/media/MediaPortfolioClient';

export const dynamic = 'force-dynamic';

export default async function MediaHomePage() {
  const data = await getMediaPortfolioData();
  return <MediaPortfolioClient data={data} />;
}

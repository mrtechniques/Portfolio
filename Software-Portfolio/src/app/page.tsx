import { getPublicCms } from '@/lib/cms/store';
import SoftwarePortfolioClient from '@/components/SoftwarePortfolioClient';

export const dynamic = 'force-dynamic';

export default function Home() {
  const cms = getPublicCms();
  return <SoftwarePortfolioClient cms={cms} />;
}

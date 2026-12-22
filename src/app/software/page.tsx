import { getPublicCms } from '@software/lib/cms/store';
import SoftwarePortfolioClient from '@software/components/SoftwarePortfolioClient';

export const dynamic = 'force-dynamic';

export default function SoftwarePage() {
  const cms = getPublicCms();
  return <SoftwarePortfolioClient cms={cms} />;
}

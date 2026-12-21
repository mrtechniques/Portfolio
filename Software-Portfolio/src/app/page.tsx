import { FALLBACK_PROJECTS } from '@/lib/data';
import { getSkillsData } from '@/lib/skills';
import SoftwarePortfolioClient from '@/components/SoftwarePortfolioClient';

export default function Home() {
  const skillsData = getSkillsData();
  return (
    <SoftwarePortfolioClient
      projects={FALLBACK_PROJECTS}
      skillsData={skillsData}
    />
  );
}

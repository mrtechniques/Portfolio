import { SkillsData } from '@software/types';
import fs from 'fs';
import path from 'path';

export function getSkillsData(): SkillsData {
  try {
    const filePath = path.join(process.cwd(), 'data', 'skills.json');
    const raw = fs.readFileSync(filePath, 'utf-8');
    return JSON.parse(raw);
  } catch (error) {
    console.error('Error reading skills.json:', error);
    return {
      radarAxes: [
        { label: 'Frontend / UX', value: 92, fullMark: 100, key: 'frontend' },
        { label: 'Backend Systems', value: 88, fullMark: 100, key: 'backend' },
        { label: 'AI & Machine Learning', value: 90, fullMark: 100, key: 'aiml' },
        { label: 'Computer Vision', value: 89, fullMark: 100, key: 'vision' },
        { label: 'Cloud & DevOps', value: 84, fullMark: 100, key: 'devops' },
        { label: 'Data & Databases', value: 86, fullMark: 100, key: 'data' },
      ],
      categories: ['Languages', 'Frameworks', 'AI/ML', 'Data & Cloud', 'Tools'],
      skills: [],
    };
  }
}

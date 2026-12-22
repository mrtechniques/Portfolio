import { GraphCategory, GraphDocument, GraphEdge, GraphNode } from '@home/types/graph';

interface ClusterInput {
  id: string;
  name: string;
  shortLabel: string;
  color: string;
  angleDeg: number;
  distance: number;
  description: string;
  visibleOnStart?: boolean;
}

function polar(angleDeg: number, radius: number, cx = 0, cy = 0): { x: number; y: number } {
  const rad = (angleDeg * Math.PI) / 180;
  return {
    x: Math.round(cx + Math.cos(rad) * radius),
    y: Math.round(cy + Math.sin(rad) * radius),
  };
}

export function createSeedGraph(): GraphDocument {
  const mediaUrl = process.env.NEXT_PUBLIC_MEDIA_PORTFOLIO_URL || 'http://localhost:3000';
  const softwareUrl = process.env.NEXT_PUBLIC_SOFTWARE_PORTFOLIO_URL || 'http://localhost:3001';

  const nodes: GraphNode[] = [];
  const edges: GraphEdge[] = [];
  let edgeSeq = 1;
  let orderSeq = 1;

  const addNode = (node: Omit<GraphNode, 'order' | 'published'> & { published?: boolean }) => {
    nodes.push({
      ...node,
      published: node.published ?? true,
      order: orderSeq++,
    });
  };

  const addEdge = (
    source: string,
    target: string,
    opts?: Pick<GraphEdge, 'label' | 'color' | 'style' | 'strength'>
  ) => {
    const id = `e-${edgeSeq++}`;
    edges.push({ id, source, target, ...opts });
  };

  // =========================================================================
  // CENTRAL IDENTITY NODE
  // =========================================================================
  addNode({
    id: 'core-identity',
    label: 'MR TECHNIQUES',
    type: 'identity',
    shape: 'square',
    color: '#60a5fa',
    size: 28,
    x: 0,
    y: 0,
    pinned: true,
    featured: true,
    description:
      'Central digital identity connecting Software Engineering, Artificial Intelligence & Machine Learning, Photography, Videography, and Filmmaking.',
    metadata: {
      subtitle: 'ENGINEERING × AI × CREATIVITY',
      email: 'shajithtt786@gmail.com',
      socialHandle: '@mr_techniques',
    },
  });

  // =========================================================================
  // TWO PRIMARY INDEPENDENT WEBSITE DESTINATIONS
  // =========================================================================
  addNode({
    id: 'dest-media',
    label: 'MEDIA',
    type: 'destination',
    shape: 'square',
    color: '#f59e0b',
    size: 22,
    x: -360,
    y: -15,
    pinned: true,
    featured: true,
    description:
      'Enter the independent MR TECHNIQUES Media Portfolio featuring Photography, Videography, Filmmaking, Reels, and Editorial Work.',
    metadata: {
      subtitle: 'Photography · Videography · Filmmaking · Reels',
      destinationKey: 'media',
      destinationUrl: mediaUrl,
    },
  });
  addEdge('core-identity', 'dest-media', { color: '#f59e0b', style: 'solid', strength: 1.5 });

  addNode({
    id: 'dest-software',
    label: 'SOFTWARE',
    type: 'destination',
    shape: 'square',
    color: '#22d3ee',
    size: 22,
    x: 360,
    y: -15,
    pinned: true,
    featured: true,
    description:
      'Enter the independent MR TECHNIQUES Software Portfolio featuring the Engineering Terminal, AR HUD, Interactive Radar Arsenal, and Technical Projects.',
    metadata: {
      subtitle: 'Engineering · AI · Machine Learning · Development',
      destinationKey: 'software',
      destinationUrl: softwareUrl,
    },
  });
  addEdge('core-identity', 'dest-software', { color: '#22d3ee', style: 'solid', strength: 1.5 });

  // =========================================================================
  // 12 MAJOR KNOWLEDGE & PROFILE CLUSTERS (A–L)
  // =========================================================================
  const clusterDefs: ClusterInput[] = [
    {
      id: 'cat-identity',
      name: 'Personal Identity',
      shortLabel: 'IDENTITY',
      color: '#93c5fd',
      angleDeg: -90,
      distance: 270,
      description: 'Core profile, roles, goals, philosophy, contact details, and social profiles.',
    },
    {
      id: 'cat-education',
      name: 'Education & Academics',
      shortLabel: 'EDUCATION',
      color: '#818cf8',
      angleDeg: -56,
      distance: 310,
      description: 'Academic foundation in BE Artificial Intelligence & Machine Learning.',
    },
    {
      id: 'cat-engineering',
      name: 'Engineering & Software',
      shortLabel: 'ENGINEERING',
      color: '#22d3ee',
      angleDeg: -22,
      distance: 495,
      description: 'Frontend, backend, databases, cloud, developer tools, and analytics.',
    },
    {
      id: 'cat-aiml',
      name: 'AI & Machine Learning',
      shortLabel: 'AI / ML',
      color: '#38bdf8',
      angleDeg: 18,
      distance: 515,
      description: 'AI, deep learning, computer vision, face recognition, and intelligent applications.',
    },
    {
      id: 'cat-projects',
      name: 'Projects',
      shortLabel: 'PROJECTS',
      color: '#67e8f9',
      angleDeg: 52,
      distance: 365,
      description: 'Flagship engineering projects linked directly to their technologies.',
    },
    {
      id: 'cat-languages',
      name: 'Languages',
      shortLabel: 'LANGUAGES',
      color: '#a5b4fc',
      angleDeg: 80,
      distance: 300,
      description: 'Separate programming languages and spoken languages.',
    },
    {
      id: 'cat-courses',
      name: 'Courses & Certifications',
      shortLabel: 'COURSES',
      color: '#c084fc',
      angleDeg: 108,
      distance: 310,
      description: 'Editable courses, workshops, and certifications across tech and media.',
    },
    {
      id: 'cat-experience',
      name: 'Experience & Activities',
      shortLabel: 'EXPERIENCE',
      color: '#34d399',
      angleDeg: 136,
      distance: 375,
      description: 'Verified leadership roles, community involvement, and media activities.',
    },
    {
      id: 'cat-achievements',
      name: 'Achievements & Recognition',
      shortLabel: 'ACHIEVEMENTS',
      color: '#fbbf24',
      angleDeg: 162,
      distance: 490,
      description: 'Verified milestones, competitions, awards, and recognitions (editable).',
    },
    {
      id: 'cat-videography',
      name: 'Videography & Filmmaking',
      shortLabel: 'VIDEOGRAPHY',
      color: '#fb923c',
      angleDeg: -160,
      distance: 515,
      description: 'Cinematography, editing, color grading, storytelling, and short-form films.',
    },
    {
      id: 'cat-photography',
      name: 'Photography & Camera Knowledge',
      shortLabel: 'PHOTOGRAPHY',
      color: '#f59e0b',
      angleDeg: -130,
      distance: 485,
      description: 'Photography genres, exposure triangle, camera science, and equipment collection.',
    },
    {
      id: 'cat-tools',
      name: 'Software & Creative Tools',
      shortLabel: 'TOOLS',
      color: '#a78bfa',
      angleDeg: -108,
      distance: 345,
      description: 'Separated software engineering utilities and creative production tools.',
    },
  ];

  const categories: GraphCategory[] = clusterDefs.map((c, idx) => {
    const pos = polar(c.angleDeg, c.distance);
    const anchorId = `node-${c.id}`;
    addNode({
      id: anchorId,
      label: c.shortLabel,
      type: 'category',
      shape: 'square',
      categoryId: c.id,
      parentId: 'core-identity',
      color: c.color,
      size: 13,
      x: pos.x,
      y: pos.y,
      featured: true,
      description: c.description,
      metadata: { subtitle: c.name },
    });
    addEdge('core-identity', anchorId, { color: c.color, style: 'solid', strength: 1 });

    // Subtle bridge edges to destinations
    if (['cat-photography', 'cat-videography'].includes(c.id)) {
      addEdge('dest-media', anchorId, { color: '#f59e0b', style: 'dashed', strength: 0.5 });
    }
    if (['cat-engineering', 'cat-aiml', 'cat-projects'].includes(c.id)) {
      addEdge('dest-software', anchorId, { color: '#22d3ee', style: 'dashed', strength: 0.5 });
    }

    return {
      id: c.id,
      name: c.name,
      shortLabel: c.shortLabel,
      color: c.color,
      description: c.description,
      order: idx + 1,
      visibleOnStart: c.visibleOnStart ?? true,
      anchorNodeId: anchorId,
    };
  });

  // Helper to spawn child nodes around a parent
  const spawnRing = (
    parentId: string,
    categoryId: string,
    color: string,
    items: Array<{
      id: string;
      label: string;
      type?: GraphNode['type'];
      shape?: GraphNode['shape'];
      size?: number;
      description?: string;
      featured?: boolean;
      tags?: string[];
      metadata?: GraphNode['metadata'];
    }>,
    radius: number,
    startAngleDeg: number,
    sweepDeg = 360
  ) => {
    const parent = nodes.find((n) => n.id === parentId);
    if (!parent) return;
    const step = items.length > 1 ? sweepDeg / items.length : 0;
    items.forEach((item, i) => {
      const p = polar(startAngleDeg + i * step, radius, parent.x, parent.y);
      addNode({
        id: item.id,
        label: item.label,
        type: item.type ?? 'info',
        shape: item.shape ?? 'circle',
        categoryId,
        parentId,
        color,
        size: item.size ?? 6,
        x: p.x,
        y: p.y,
        description: item.description,
        featured: item.featured,
        tags: item.tags,
        metadata: item.metadata,
      });
      addEdge(parentId, item.id, { color, style: 'solid', strength: 0.6 });
    });
  };

  // A. PERSONAL IDENTITY
  spawnRing(
    'node-cat-identity',
    'cat-identity',
    '#93c5fd',
    [
      {
        id: 'id-profile',
        label: 'About & Roles',
        description:
          'Engineering student focused on AI & Machine Learning, software developer, photographer, videographer, cameraman, video editor, and creative writer.',
        metadata: {
          subtitle: 'Multidisciplinary Creator & Engineer',
          role: 'AI/ML Engineering Student · Developer · Photographer · Filmmaker',
        },
      },
      {
        id: 'id-goals',
        label: 'Goals & Philosophy',
        description:
          'Editable personal philosophy and long-term engineering and creative goals. Update via /admin.',
        metadata: { isPlaceholder: true, subtitle: 'Editable Placeholder' },
      },
      {
        id: 'id-contact',
        label: 'Contact & Social',
        description: 'Direct email and official MR TECHNIQUES social profile.',
        metadata: {
          email: 'shajithtt786@gmail.com',
          socialHandle: '@mr_techniques',
          externalUrl: 'https://instagram.com/mr_techniques',
        },
      },
    ],
    108,
    -135,
    130
  );

  // B. EDUCATION & ACADEMICS
  spawnRing(
    'node-cat-education',
    'cat-education',
    '#818cf8',
    [
      {
        id: 'edu-be',
        label: 'BE AI & ML',
        featured: true,
        size: 8,
        description: 'Bachelor of Engineering in Artificial Intelligence and Machine Learning.',
        metadata: {
          organization: 'Yenepoya Institute of Technology',
          subtitle: 'Visvesvaraya Technological University (VTU)',
          dateRange: 'Editable via /admin',
        },
      },
      {
        id: 'edu-yit',
        label: 'Yenepoya Institute of Technology',
        description: 'Undergraduate engineering institution affiliated with VTU.',
        metadata: { subtitle: 'VTU Affiliated Institution' },
      },
      {
        id: 'edu-vtu',
        label: 'VTU Curriculum',
        description: 'Visvesvaraya Technological University — editable subjects, semester, and coursework.',
        metadata: { isPlaceholder: true, subtitle: 'Semester / Coursework editable in /admin' },
      },
      {
        id: 'edu-school',
        label: 'School & Higher Secondary',
        description: 'Editable placeholder for verified school and higher secondary details and dates.',
        metadata: { isPlaceholder: true, subtitle: 'No unverified records shown' },
      },
    ],
    118,
    -110,
    140
  );

  // C. ENGINEERING & SOFTWARE DEVELOPMENT (Subclusters)
  const engSubs = [
    {
      id: 'sub-eng-lang',
      label: 'Programming',
      children: [
        { id: 'tech-python', label: 'Python' },
        { id: 'tech-javascript', label: 'JavaScript' },
        { id: 'tech-typescript', label: 'TypeScript' },
      ],
    },
    {
      id: 'sub-eng-front',
      label: 'Frontend',
      children: [
        { id: 'tech-nextjs', label: 'Next.js' },
        { id: 'tech-react', label: 'React' },
        { id: 'tech-flutter', label: 'Flutter' },
        { id: 'tech-html', label: 'HTML' },
        { id: 'tech-css', label: 'CSS' },
      ],
    },
    {
      id: 'sub-eng-back',
      label: 'Backend',
      children: [
        { id: 'tech-nodejs', label: 'Node.js' },
        { id: 'tech-nestjs', label: 'NestJS' },
        { id: 'tech-express', label: 'Express' },
        { id: 'tech-rest', label: 'REST APIs' },
      ],
    },
    {
      id: 'sub-eng-db',
      label: 'Data & ORM',
      children: [
        { id: 'tech-postgresql', label: 'PostgreSQL' },
        { id: 'tech-redis', label: 'Redis' },
        { id: 'tech-sqlite', label: 'SQLite' },
        { id: 'tech-prisma', label: 'Prisma ORM' },
      ],
    },
    {
      id: 'sub-eng-cloud',
      label: 'Cloud & Infra',
      children: [
        { id: 'tech-oracle', label: 'Oracle Cloud' },
        { id: 'tech-instabox', label: 'Instabox.sh' },
        { id: 'tech-vercel', label: 'Vercel' },
        { id: 'tech-supabase', label: 'Supabase' },
        { id: 'tech-linux', label: 'Linux' },
      ],
    },
    {
      id: 'sub-eng-devtools',
      label: 'Dev Tools',
      children: [
        { id: 'tech-git', label: 'Git' },
        { id: 'tech-github', label: 'GitHub' },
        { id: 'tech-pnpm', label: 'pnpm' },
        { id: 'tech-docker', label: 'Docker' },
        { id: 'tech-vscode', label: 'VS Code' },
        { id: 'tech-android-studio', label: 'Android Studio' },
      ],
    },
    {
      id: 'sub-eng-analytics',
      label: 'Analytics',
      children: [
        { id: 'tech-powerbi', label: 'Power BI' },
        { id: 'tech-tableau', label: 'Tableau' },
      ],
    },
  ];

  const engParent = nodes.find((n) => n.id === 'node-cat-engineering')!;
  engSubs.forEach((sub, idx) => {
    const angle = -95 + idx * 32;
    const sp = polar(angle, 145, engParent.x, engParent.y);
    addNode({
      id: sub.id,
      label: sub.label,
      type: 'subcategory',
      shape: 'square',
      categoryId: 'cat-engineering',
      parentId: engParent.id,
      color: '#22d3ee',
      size: 8.5,
      x: sp.x,
      y: sp.y,
      description: `${sub.label} technologies connected to projects and capabilities.`,
    });
    addEdge(engParent.id, sub.id, { color: '#22d3ee', style: 'solid', strength: 0.8 });

    spawnRing(
      sub.id,
      'cat-engineering',
      '#67e8f9',
      sub.children.map((ch) => ({
        id: ch.id,
        label: ch.label,
        type: 'info' as const,
        size: 5,
        description: `${ch.label} — proficiency, experience, and links configurable in /admin.`,
      })),
      78,
      angle - 45,
      Math.min(130, Math.max(40, sub.children.length * 26))
    );
  });

  // D. ARTIFICIAL INTELLIGENCE & MACHINE LEARNING
  spawnRing(
    'node-cat-aiml',
    'cat-aiml',
    '#38bdf8',
    [
      { id: 'ai-core', label: 'Artificial Intelligence' },
      { id: 'ai-ml', label: 'Machine Learning' },
      { id: 'ai-dl', label: 'Deep Learning' },
      { id: 'ai-cv', label: 'Computer Vision' },
      { id: 'ai-face', label: 'Face Recognition' },
      { id: 'ai-imgproc', label: 'Image Processing' },
      { id: 'ai-ds', label: 'Data Science' },
      { id: 'ai-integration', label: 'AI Integration' },
      { id: 'ai-models', label: 'Model Development' },
      { id: 'ai-apps', label: 'Intelligent Applications' },
      { id: 'ai-workflows', label: 'AI-Assisted Workflows' },
    ],
    158,
    -65,
    185
  );

  // E. PHOTOGRAPHY & CAMERA KNOWLEDGE
  const photoParent = nodes.find((n) => n.id === 'node-cat-photography')!;
  const photoSubDefs = [
    {
      id: 'sub-photo-genres',
      label: 'Genres',
      angle: -175,
      items: [
        'Wedding Photography',
        'Automotive Photography',
        'Portrait Photography',
        'Event Photography',
        'Editorial Photography',
        'Product Photography',
      ],
    },
    {
      id: 'sub-photo-camera',
      label: 'Camera Knowledge',
      angle: -120,
      items: [
        'Exposure Triangle',
        'ISO',
        'Aperture',
        'Shutter Speed',
        'Autofocus & Manual Focus',
        'Lens Selection',
        'Composition',
        'Lighting',
        'Color Science',
        'Exposure Metering',
        'White Balance',
        'Depth of Field',
        'Motion Blur',
      ],
    },
    {
      id: 'sub-photo-gear',
      label: 'Equipment Collection',
      angle: -75,
      items: [
        'Camera Bodies (Editable)',
        'Lenses (Editable)',
        'Filters (Editable)',
        'Lighting Gear (Editable)',
        'Stabilization (Editable)',
        'Accessories (Editable)',
      ],
    },
  ];

  photoSubDefs.forEach((sub) => {
    const sp = polar(sub.angle, 145, photoParent.x, photoParent.y);
    addNode({
      id: sub.id,
      label: sub.label,
      type: 'subcategory',
      shape: 'square',
      categoryId: 'cat-photography',
      parentId: photoParent.id,
      color: '#f59e0b',
      size: 8.5,
      x: sp.x,
      y: sp.y,
      description:
        sub.id === 'sub-photo-gear'
          ? 'Editable equipment registry. Add verified owned gear, specs, and notes via /admin.'
          : `${sub.label} connected to MR TECHNIQUES photography work.`,
    });
    addEdge(photoParent.id, sub.id, { color: '#f59e0b', style: 'solid', strength: 0.8 });

    spawnRing(
      sub.id,
      'cat-photography',
      '#fbbf24',
      sub.items.map((label, i) => ({
        id: `${sub.id}-${i + 1}`,
        label,
        type: sub.id === 'sub-photo-gear' ? ('equipment' as const) : ('info' as const),
        size: 5,
        description:
          sub.id === 'sub-photo-gear'
            ? 'Editable placeholder — add manufacturer, model, specs, image, and notes in /admin.'
            : `${label} — photography knowledge & technique node.`,
        metadata:
          sub.id === 'sub-photo-gear'
            ? { isPlaceholder: true, subtitle: 'Configure in /admin' }
            : undefined,
      })),
      sub.items.length > 8 ? 112 : 84,
      sub.angle - 55,
      Math.min(140, sub.items.length * 16)
    );
  });

  // F. VIDEOGRAPHY & FILMMAKING
  spawnRing(
    'node-cat-videography',
    'cat-videography',
    '#fb923c',
    [
      'Cinematography',
      'Camera Operation',
      'Video Production',
      'Storytelling',
      'Shot Composition',
      'Camera Movement',
      'Audio Recording',
      'Color Grading',
      'Video Editing',
      'Motion Graphics',
      'Post-production',
      'Commercial Videos',
      'Event Films',
      'Wedding Films',
      'Reels & Short-form',
    ].map((label, i) => ({
      id: `vid-node-${i + 1}`,
      label,
      size: 5,
      description: `${label} — filmmaking discipline connected to the Media Portfolio.`,
    })),
    158,
    120,
    190
  );

  // G. SOFTWARE & CREATIVE TOOLS
  spawnRing(
    'node-cat-tools',
    'cat-tools',
    '#a78bfa',
    [
      'Code Editors',
      'IDEs',
      'AI Dev Tools',
      'Video Editing Software',
      'Photo Editing Software',
      'Motion Graphics Tools',
      'Design Tools',
      'Camera Utilities',
      'Productivity Tools',
    ].map((label, i) => ({
      id: `tool-node-${i + 1}`,
      label,
      size: 5.5,
      description: `${label} — customizable tool category editable in /admin.`,
    })),
    118,
    -150,
    140
  );

  // H. PROJECTS (Connected to real tech nodes!)
  const projectList = [
    {
      id: 'proj-optica',
      label: 'OPTICA',
      description: 'Full-stack platform built with NestJS, Prisma ORM, PostgreSQL, Next.js, and Flutter.',
      status: 'Active / Editable in /admin',
      technologies: ['NestJS', 'Prisma ORM', 'PostgreSQL', 'Next.js', 'Flutter'],
      links: ['tech-nestjs', 'tech-prisma', 'tech-postgresql', 'tech-nextjs', 'tech-flutter'],
    },
    {
      id: 'proj-turbofetch',
      label: 'TurboFetch',
      description: 'Download engineering application connecting Python, TypeScript, and React.',
      status: 'Active / Editable in /admin',
      technologies: ['Python', 'TypeScript', 'React'],
      links: ['tech-python', 'tech-typescript', 'tech-react'],
    },
    {
      id: 'proj-memorai',
      label: 'MemorAI',
      description: 'Intelligent AI application — add architecture, features, demo, and repository links via /admin.',
      status: 'Editable in /admin',
      technologies: ['Python', 'AI Integration'],
      links: ['tech-python', 'ai-integration', 'ai-apps'],
    },
    {
      id: 'proj-facesort',
      label: 'FaceSort-AI',
      description: 'Computer vision and face recognition project for intelligent photo organization.',
      status: 'Editable in /admin',
      technologies: ['Python', 'Computer Vision', 'Face Recognition', 'Image Processing'],
      links: ['tech-python', 'ai-cv', 'ai-face', 'ai-imgproc'],
    },
    {
      id: 'proj-dinova',
      label: 'Dinova POS',
      description: 'Point-of-sale software system — configure full details, screenshots, and links via /admin.',
      status: 'Editable in /admin',
      technologies: ['TypeScript', 'React', 'PostgreSQL'],
      links: ['tech-typescript', 'tech-react', 'tech-postgresql'],
    },
  ];

  spawnRing(
    'node-cat-projects',
    'cat-projects',
    '#67e8f9',
    projectList.map((p) => ({
      id: p.id,
      label: p.label,
      type: 'project' as const,
      shape: 'diamond' as const,
      size: 9.5,
      featured: true,
      description: p.description,
      metadata: {
        status: p.status,
        technologies: p.technologies,
      },
    })),
    126,
    10,
    125
  );

  // Real graph relationships from projects to technology & AI nodes
  projectList.forEach((p) => {
    p.links.forEach((targetId) => {
      if (nodes.some((n) => n.id === targetId)) {
        addEdge(p.id, targetId, { color: '#38bdf8', style: 'dotted', strength: 0.4 });
      }
    });
  });

  // I. EXPERIENCE & ACTIVITIES (Verified)
  spawnRing(
    'node-cat-experience',
    'cat-experience',
    '#34d399',
    [
      {
        id: 'exp-matrix',
        label: 'Matrix Fusion 4.0',
        description: 'PR and Marketing Head — Matrix Fusion 4.0.',
        metadata: { role: 'PR and Marketing Head', organization: 'Matrix Fusion 4.0' },
      },
      {
        id: 'exp-yenartificia',
        label: 'Yenartificia',
        description: 'Joint Secretary — Yenartificia.',
        metadata: { role: 'Joint Secretary', organization: 'Yenartificia' },
      },
      {
        id: 'exp-mediateam',
        label: 'Media Team',
        description: 'Media Team activities covering photography, videography, and event production.',
        metadata: { role: 'Media Team Member' },
      },
      {
        id: 'exp-jci',
        label: 'JCI Vengara',
        description: 'Member of JCI Vengara.',
        metadata: { role: 'Member', organization: 'JCI Vengara' },
      },
      {
        id: 'exp-ieee',
        label: 'IEEE Mangalore',
        description: 'Member of IEEE Mangalore Subsection.',
        metadata: { role: 'Member', organization: 'IEEE Mangalore Subsection' },
      },
    ],
    122,
    95,
    140
  );

  // J. COURSES & CERTIFICATIONS (Editable placeholders)
  spawnRing(
    'node-cat-courses',
    'cat-courses',
    '#c084fc',
    [
      'Online & Technical Courses',
      'AI / ML Courses',
      'Engineering Workshops',
      'Photography & Video Courses',
      'Certifications',
    ].map((label, i) => ({
      id: `course-cat-${i + 1}`,
      label,
      size: 5.5,
      description: 'Editable placeholder — add verified course name, provider, date, and certificate URL via /admin.',
      metadata: { isPlaceholder: true, subtitle: 'Editable Placeholder' },
    })),
    108,
    70,
    115
  );

  // K. LANGUAGES (Programming vs Spoken kept strictly separate)
  spawnRing(
    'node-cat-languages',
    'cat-languages',
    '#a5b4fc',
    [
      {
        id: 'lang-programming',
        label: 'Programming Languages',
        type: 'subcategory',
        shape: 'square',
        size: 7.5,
        description: 'Python, JavaScript, TypeScript, and other configurable programming languages.',
      },
      {
        id: 'lang-spoken',
        label: 'Spoken Languages',
        type: 'subcategory',
        shape: 'square',
        size: 7.5,
        description:
          'Editable spoken languages list. Proficiency is never assumed — add entries in /admin.',
        metadata: { isPlaceholder: true, subtitle: 'Add proficiency in /admin' },
      },
    ],
    96,
    55,
    60
  );
  addEdge('lang-programming', 'tech-python', { color: '#a5b4fc', style: 'dotted', strength: 0.35 });
  addEdge('lang-programming', 'tech-javascript', { color: '#a5b4fc', style: 'dotted', strength: 0.35 });
  addEdge('lang-programming', 'tech-typescript', { color: '#a5b4fc', style: 'dotted', strength: 0.35 });

  // L. ACHIEVEMENTS & RECOGNITION (Only verified / editable placeholders)
  spawnRing(
    'node-cat-achievements',
    'cat-achievements',
    '#fbbf24',
    [
      'Academic Milestones',
      'Hackathons & Events',
      'Media Recognitions',
      'Awards & Publications',
    ].map((label, i) => ({
      id: `ach-cat-${i + 1}`,
      label,
      type: 'achievement' as const,
      size: 6,
      description: 'Add verified achievements, dates, evidence, and images via /admin.',
      metadata: { isPlaceholder: true, subtitle: 'Verified entries only' },
    })),
    108,
    120,
    120
  );

  return {
    version: 1,
    updatedAt: new Date().toISOString(),
    intro: {
      brandName: 'MR TECHNIQUES',
      tagline: 'ENGINEERING × AI × CREATIVITY',
      subline: 'Interactive Identity Network',
      durationMs: 4200,
      soundEnabledDefault: false,
      rememberSession: true,
    },
    visuals: {
      backgroundColor: '#050814',
      gridColor: 'rgba(96, 165, 250, 0.06)',
      edgeOpacity: 0.28,
      particleDensity: 90,
      animationSpeed: 1,
      glowIntensity: 0.85,
      showLabelsMode: 'smart',
      connectionStyle: 'solid',
      cameraDamping: 0.11,
      fontFamily: 'mono',
    },
    destinations: [
      {
        id: 'media',
        label: 'MEDIA',
        subtitle: 'Photography · Videography · Filmmaking · Reels',
        description:
          'Standalone creative portfolio showcasing photography masonry galleries, 3D curved lens viewing, videography, and reels.',
        url: mediaUrl,
        accentColor: '#f59e0b',
        enabled: true,
      },
      {
        id: 'software',
        label: 'SOFTWARE',
        subtitle: 'Engineering · AI · Machine Learning · Development',
        description:
          'Standalone engineering portfolio featuring the interactive Software Terminal, AR HUD, and 6-axis Radar Arsenal.',
        url: softwareUrl,
        accentColor: '#22d3ee',
        enabled: true,
      },
    ],
    categories,
    nodes,
    edges,
  };
}

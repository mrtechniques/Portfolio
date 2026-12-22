export type NodeType =
  | 'identity'
  | 'category'
  | 'subcategory'
  | 'info'
  | 'project'
  | 'image'
  | 'equipment'
  | 'achievement'
  | 'destination';

export type NodeShape = 'circle' | 'square' | 'diamond' | 'hexagon';

export type EdgeStyle = 'solid' | 'dashed' | 'dotted';

export interface NodeDocument {
  label: string;
  url: string;
}

export interface NodeMetadata {
  subtitle?: string;
  organization?: string;
  role?: string;
  dateRange?: string;
  location?: string;
  proficiency?: string; // Never assumed; only shown when set
  status?: string;
  problem?: string;
  architecture?: string;
  features?: string[];
  technologies?: string[];
  manufacturer?: string;
  model?: string;
  specs?: string;
  personalNotes?: string;
  githubUrl?: string;
  demoUrl?: string;
  externalUrl?: string;
  credentialUrl?: string;
  email?: string;
  socialHandle?: string;
  destinationKey?: 'media' | 'software';
  destinationUrl?: string;
  documents?: NodeDocument[];
  gallery?: string[];
  isPlaceholder?: boolean;
}

export interface GraphNode {
  id: string;
  label: string;
  type: NodeType;
  shape: NodeShape;
  categoryId?: string;
  parentId?: string;
  description?: string;
  color: string;
  size: number; // Base radius/half-size in world units
  x: number;
  y: number;
  pinned?: boolean;
  thumbnailUrl?: string;
  featured?: boolean;
  published: boolean;
  order: number;
  tags?: string[];
  metadata?: NodeMetadata;
}

export interface GraphEdge {
  id: string;
  source: string;
  target: string;
  label?: string;
  color?: string;
  style?: EdgeStyle;
  strength?: number;
}

export interface GraphCategory {
  id: string;
  name: string;
  shortLabel: string;
  color: string;
  description: string;
  order: number;
  visibleOnStart: boolean;
  anchorNodeId: string;
}

export interface IntroSettings {
  brandName: string;
  tagline: string;
  subline: string;
  durationMs: number;
  soundEnabledDefault: boolean;
  rememberSession: boolean;
}

export interface VisualSettings {
  backgroundColor: string;
  gridColor: string;
  edgeOpacity: number;
  particleDensity: number;
  animationSpeed: number;
  glowIntensity: number;
  showLabelsMode: 'smart' | 'all' | 'minimal';
  connectionStyle: EdgeStyle;
  cameraDamping: number;
  fontFamily: 'mono' | 'sans';
}

export interface DestinationConfig {
  id: 'media' | 'software';
  label: string;
  subtitle: string;
  description: string;
  url: string;
  accentColor: string;
  enabled: boolean;
}

export interface GraphDocument {
  version: number;
  updatedAt: string;
  intro: IntroSettings;
  visuals: VisualSettings;
  destinations: DestinationConfig[];
  categories: GraphCategory[];
  nodes: GraphNode[];
  edges: GraphEdge[];
}

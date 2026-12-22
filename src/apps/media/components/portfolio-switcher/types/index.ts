export type PortfolioMode = 'software' | 'media';

export interface SwitchControlsProps {
  activeMode: PortfolioMode;
  onSelectMode: (mode: PortfolioMode) => void;
}

export interface MediaARViewfinderProps {
  customPhotoUrl?: string;
  customVideoUrl?: string;
}

export interface PortfolioSwitcherProps {
  defaultMode?: PortfolioMode;
  storageKey?: string;
  onModeChange?: (mode: PortfolioMode) => void;
  customPhotoUrl?: string;
  customVideoUrl?: string;
}

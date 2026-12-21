'use client';

import React, { useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import SwitchControls from './components/SwitchControls';
import SoftwareTerminal from './components/SoftwareTerminal';
import MediaARViewfinder from './components/MediaARViewfinder';
import type { PortfolioMode, PortfolioSwitcherProps } from './types';

const DEFAULT_STORAGE_KEY = 'mr_techniques_hero_mode';

export default function PortfolioSwitcher({
  defaultMode = 'software',
  storageKey = DEFAULT_STORAGE_KEY,
  onModeChange,
  customPhotoUrl,
  customVideoUrl,
}: PortfolioSwitcherProps) {
  const [activeMode, setActiveMode] = useState<PortfolioMode>(defaultMode);

  useEffect(() => {
    try {
      const saved = localStorage.getItem(storageKey);
      if (saved === 'media' || saved === 'software') {
        queueMicrotask(() => {
          setActiveMode(saved);
          onModeChange?.(saved);
        });
      }
    } catch {
      // Ignore storage access errors in restricted environments
    }
  }, [storageKey, onModeChange]);

  const handleSelectMode = (mode: PortfolioMode) => {
    setActiveMode(mode);
    onModeChange?.(mode);
    try {
      localStorage.setItem(storageKey, mode);
    } catch {
      // Ignore storage access errors in restricted environments
    }
  };

  return (
    <div className="space-y-4">
      <SwitchControls
        activeMode={activeMode}
        onSelectMode={handleSelectMode}
      />

      <div className="relative">
        <AnimatePresence mode="wait">
          {activeMode === 'software' ? (
            <motion.div
              key="software-terminal"
              initial={{ opacity: 0, y: 15 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -15 }}
              transition={{ duration: 0.35, ease: 'easeOut' }}
            >
              <SoftwareTerminal />
            </motion.div>
          ) : (
            <motion.div
              key="media-ar-viewfinder"
              initial={{ opacity: 0, y: 15 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -15 }}
              transition={{ duration: 0.35, ease: 'easeOut' }}
            >
              <MediaARViewfinder
                customPhotoUrl={customPhotoUrl}
                customVideoUrl={customVideoUrl}
              />
            </motion.div>
          )}
        </AnimatePresence>
      </div>
    </div>
  );
}

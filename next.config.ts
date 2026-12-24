import path from 'path';
import type { NextConfig } from 'next';

const nextConfig: NextConfig = {
  images: {
    unoptimized: true,
  },
  turbopack: {
    resolveAlias: {
      '@': './src',
      '@home': './src/apps/home',
      '@software': './src/apps/software',
      '@media': './src/apps/media',
    },
  },
  webpack: (config) => {
    config.resolve.alias = {
      ...config.resolve.alias,
      '@': path.resolve(process.cwd(), 'src'),
      '@home': path.resolve(process.cwd(), 'src/apps/home'),
      '@software': path.resolve(process.cwd(), 'src/apps/software'),
      '@media': path.resolve(process.cwd(), 'src/apps/media'),
    };
    return config;
  },
  async redirects() {
    return [];
  },
};

export default nextConfig;

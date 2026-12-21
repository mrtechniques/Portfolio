import React from 'react';
import {
  Brain,
  Camera,
  Cloud,
  Code2,
  Cpu,
  Database,
  Eye,
  Film,
  Layers,
  Palette,
  Server,
  Sparkles,
  Terminal,
  Wind,
  Zap,
} from 'lucide-react';

export function TechIcon({
  name,
  className = 'w-4 h-4',
}: {
  name: string;
  className?: string;
}) {
  const key = name.toLowerCase();
  if (key.includes('github') || key === 'git') return <GithubIcon className={className} />;
  if (key.includes('python')) return <Code2 className={`${className} text-sky-400`} />;
  if (key.includes('typescript')) return <Code2 className={`${className} text-blue-400`} />;
  if (key.includes('javascript')) return <Zap className={`${className} text-yellow-400`} />;
  if (key.includes('cpp')) return <Cpu className={`${className} text-indigo-300`} />;
  if (key.includes('database') || key.includes('sql')) return <Database className={`${className} text-emerald-400`} />;
  if (key.includes('nextjs') || key.includes('next')) return <Layers className={`${className} text-white`} />;
  if (key.includes('react')) return <Sparkles className={`${className} text-cyan-400`} />;
  if (key.includes('tailwind')) return <Wind className={`${className} text-sky-300`} />;
  if (key.includes('motion')) return <Zap className={`${className} text-fuchsia-400`} />;
  if (key.includes('server') || key.includes('api')) return <Server className={`${className} text-teal-400`} />;
  if (key.includes('pytorch') || key.includes('tensorflow') || key.includes('brain')) {
    return <Brain className={`${className} text-orange-400`} />;
  }
  if (key.includes('opencv') || key.includes('yolo')) return <Eye className={`${className} text-cyan-300`} />;
  if (key.includes('docker') || key.includes('cloud')) return <Cloud className={`${className} text-sky-400`} />;
  if (key.includes('terminal') || key.includes('bash')) return <Terminal className={`${className} text-emerald-300`} />;
  if (key.includes('resolve') || key.includes('lightroom')) return <Palette className={`${className} text-amber-400`} />;
  if (key.includes('premiere') || key.includes('aftereffects')) return <Film className={`${className} text-violet-400`} />;
  if (key.includes('camera') || key.includes('drone')) return <Camera className={`${className} text-zinc-200`} />;
  return <Cpu className={`${className} text-cyan-400`} />;
}

export function GithubIcon({ className = 'w-4 h-4' }: { className?: string }) {
  return (
    <svg
      role="img"
      viewBox="0 0 24 24"
      fill="currentColor"
      className={className}
      aria-hidden="true"
    >
      <path d="M12 0C5.37 0 0 5.37 0 12c0 5.31 3.435 9.795 8.205 11.385.6.105.825-.255.825-.57 0-.285-.015-1.23-.015-2.235-3.015.555-3.795-.735-4.035-1.41-.135-.345-.72-1.41-1.23-1.695-.42-.225-1.02-.78-.015-.795.945-.015 1.62.87 1.845 1.23 1.08 1.815 2.805 1.305 3.495.99.105-.78.42-1.305.765-1.605-2.67-.3-5.46-1.335-5.46-5.925 0-1.305.465-2.385 1.23-3.225-.12-.3-.54-1.53.12-3.18 0 0 1.005-.315 3.3 1.23.96-.27 1.98-.405 3-.405s2.04.135 3 .405c2.295-1.56 3.3-1.23 3.3-1.23.66 1.65.24 2.88.12 3.18.765.84 1.23 1.905 1.23 3.225 0 4.605-2.805 5.625-5.475 5.925.435.375.81 1.095.81 2.22 0 1.605-.015 2.895-.015 3.3 0 .315.225.69.825.57A12.02 12.02 0 0024 12c0-6.63-5.37-12-12-12z" />
    </svg>
  );
}

export function InstagramIcon({ className = 'w-4 h-4' }: { className?: string }) {
  return (
    <svg
      role="img"
      viewBox="0 0 24 24"
      fill="currentColor"
      className={className}
      aria-hidden="true"
    >
      <path d="M12 2.163c3.204 0 3.584.012 4.85.07 3.252.148 4.771 1.691 4.919 4.919.058 1.265.069 1.645.069 4.849 0 3.205-.012 3.584-.069 4.849-.149 3.225-1.664 4.771-4.919 4.919-1.266.058-1.644.07-4.85.07-3.204 0-3.584-.012-4.849-.07-3.26-.149-4.771-1.699-4.919-4.92-.058-1.265-.07-1.644-.07-4.849 0-3.204.013-3.583.07-4.849.149-3.227 1.664-4.771 4.919-4.919 1.266-.057 1.645-.069 4.849-.069zm0-2.163c-3.259 0-3.667.014-4.947.072-4.358.2-6.78 2.618-6.98 6.98-.059 1.281-.073 1.689-.073 4.948 0 3.259.014 3.668.072 4.948.2 4.358 2.618 6.78 6.98 6.98 1.281.058 1.689.072 4.948.072 3.259 0 3.668-.014 4.948-.072 4.354-.2 6.782-2.618 6.979-6.98.059-1.28.073-1.689.073-4.948 0-3.259-.014-3.667-.072-4.947-.196-4.354-2.617-6.78-6.979-6.98-1.281-.059-1.69-.073-4.949-.073zm0 5.838c-3.403 0-6.162 2.759-6.162 6.162s2.759 6.163 6.162 6.163 6.162-2.759 6.162-6.163c0-3.403-2.759-6.162-6.162-6.162zm0 10.162c-2.209 0-4-1.79-4-4 0-2.209 1.791-4 4-4s4 1.791 4 4c0 2.21-1.791 4-4 4zm6.406-11.845c-.796 0-1.441.645-1.441 1.44s.645 1.44 1.441 1.44c.795 0 1.439-.645 1.439-1.44s-.644-1.44-1.439-1.44z" />
    </svg>
  );
}

export function WhatsAppIcon({ className = 'w-4 h-4' }: { className?: string }) {
  return (
    <svg
      role="img"
      viewBox="0 0 24 24"
      fill="currentColor"
      className={className}
      aria-hidden="true"
    >
      <path d="M17.472 14.382c-.301-.15-1.78-.878-2.056-.978-.276-.1-.476-.15-.676.15-.2.301-.776.979-.952 1.18-.175.2-.35.225-.65.075-.301-.15-1.27-.468-2.42-1.493-.895-.798-1.5-1.783-1.675-2.083-.176-.301-.019-.464.131-.613.136-.135.301-.35.451-.525.15-.176.2-.301.301-.502.1-.2.05-.376-.025-.526-.075-.15-.676-1.63-.926-2.232-.244-.588-.492-.508-.676-.518-.175-.009-.375-.011-.576-.011s-.526.075-.801.376c-.276.301-1.053 1.028-1.053 2.508s1.078 2.908 1.228 3.109c.15.201 2.122 3.24 5.14 4.544.718.31 1.278.496 1.716.634.721.23 1.377.197 1.896.12.577-.087 1.78-.727 2.03-1.43.25-.703.25-1.304.175-1.43-.075-.125-.275-.2-.576-.35zM12.04 21.78a9.71 9.71 0 01-4.96-1.353l-.356-.211-3.69.967.985-3.597-.231-.368A9.704 9.704 0 012.33 12.04c0-5.375 4.372-9.746 9.75-9.746 2.603 0 5.05 1.015 6.892 2.856a9.697 9.697 0 012.856 6.89c0 5.378-4.373 9.74-9.788 9.74zm0-18.04c-4.57 0-8.29 3.719-8.29 8.29 0 1.458.381 2.88 1.104 4.127l.172.296-.582 2.126 2.176-.57.287.17a8.272 8.272 0 004.133 1.107c4.57 0 8.29-3.718 8.29-8.29 0-2.215-.862-4.298-2.428-5.864A8.252 8.252 0 0012.04 3.74z" />
    </svg>
  );
}

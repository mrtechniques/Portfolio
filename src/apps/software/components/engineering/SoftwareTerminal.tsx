'use client';

import React, { useState, useEffect, useRef } from 'react';
import {
  Terminal as TerminalIcon,
  RotateCcw,
  Volume2,
  VolumeX,
  CheckCircle2,
  User,
  Code2,
  GraduationCap,
  FolderGit2,
  Briefcase,
  Mail,
  Sun,
  Moon,
} from 'lucide-react';
import { useTheme } from '@software/context/ThemeContext';

// Pure 7-bit ASCII banner — renders evenly in every monospace font without box-drawing misalignment.
const ASCII_BANNER = [
  ' __  __ ____    _____ _____ ____ _   _ _   _ ___ ___  _   _ _____ ____  ',
  '|  \\/  |  _ \\  |_   _| ____/ ___| | | | \\ | |_ _/ _ \\| | | | ____/ ___| ',
  '| |\\/| | |_) |   | | |  _|| |   | |_| |  \\| || | | | | | | |  _| \\___ \\ ',
  '| |  | |  _ <    | | | |__| |___|  _  | |\\  || | |_| | |_| | |___ ___) |',
  '|_|  |_|_| \\_\\   |_| |_____\\____|_| |_|_| \\_|___\\__\\_\\\\___/|_____|____/ ',
].join('\n');

const QUICK_COMMANDS: { cmd: string; label: string; icon: React.ComponentType<{ className?: string }> }[] = [
  { cmd: 'whoami', label: 'whoami', icon: User },
  { cmd: 'skills', label: 'skills', icon: Code2 },
  { cmd: 'education', label: 'education', icon: GraduationCap },
  { cmd: 'projects', label: 'projects', icon: FolderGit2 },
  { cmd: 'roles', label: 'roles', icon: Briefcase },
  { cmd: 'contact', label: 'contact', icon: Mail },
];

export default function SoftwareTerminal() {
  const [history, setHistory] = useState<string[]>([
    'mohammed@mr-techniques:~$ whoami',
    'Mohammed Shajith — BE AI & ML Student | Software Developer',
    'Type "help" to list commands for my profile, skills, education, and projects.',
  ]);
  const [inputVal, setInputVal] = useState('');
  const [soundEnabled, setSoundEnabled] = useState(false);
  const [cursorBlink, setCursorBlink] = useState(true);
  const [cmdHistory, setCmdHistory] = useState<string[]>([]);
  const [cmdIndex, setCmdIndex] = useState(-1);
  const { theme, toggleTheme } = useTheme();

  const terminalBodyRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLInputElement>(null);
  const audioCtxRef = useRef<AudioContext | null>(null);

  const playClickSound = (frequency = 620, duration = 0.02) => {
    if (!soundEnabled) return;
    try {
      if (!audioCtxRef.current) {
        const AudioContextClass =
          window.AudioContext ||
          (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
        audioCtxRef.current = new AudioContextClass();
      }
      const ctx = audioCtxRef.current;
      if (ctx.state === 'suspended') {
        void ctx.resume();
      }
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(frequency + Math.random() * 120, ctx.currentTime);
      gain.gain.setValueAtTime(0.035, ctx.currentTime);
      gain.gain.exponentialRampToValueAtTime(0.0001, ctx.currentTime + duration);
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start();
      osc.stop(ctx.currentTime + duration);
    } catch {
      // Ignore if audio is blocked
    }
  };

  useEffect(() => {
    const interval = setInterval(() => setCursorBlink((b) => !b), 530);
    return () => clearInterval(interval);
  }, []);

  useEffect(() => {
    if (terminalBodyRef.current) {
      terminalBodyRef.current.scrollTop = terminalBodyRef.current.scrollHeight;
    }
  }, [history]);

  const executeCommand = (rawCmd: string) => {
    const trimmed = rawCmd.trim();
    if (!trimmed) return;

    playClickSound(820, 0.035);
    setCmdHistory((prev) => [trimmed, ...prev.slice(0, 29)]);
    setCmdIndex(-1);

    const lower = trimmed.toLowerCase();

    if (lower === 'clear' || lower === 'cls') {
      setHistory(['[OK] Terminal cleared. Type "help" for available commands.']);
      return;
    }

    const lines: string[] = [`mohammed@mr-techniques:~$ ${trimmed}`];

    switch (lower) {
      case 'help':
        lines.push(
          'Available Commands (Profile & Skills Only):',
          '  whoami      - Short introduction about me',
          '  about       - Detailed engineering profile & focus areas',
          '  skills      - Programming, frontend, backend, AI/ML & tools',
          '  stack       - Core daily engineering stack summary',
          '  education   - Academic background (BE AI & ML, VTU)',
          '  projects    - Key software & AI/ML projects',
          '  roles       - Leadership roles & memberships',
          '  contact     - Direct email and GitHub details',
          '  theme       - Toggle light / dark mode',
          '  clear       - Clear terminal screen'
        );
        break;

      case 'theme':
        toggleTheme();
        lines.push(`[OK] Switched interface to ${theme === 'dark' ? 'LIGHT' : 'DARK'} mode.`);
        break;

      case 'whoami':
        lines.push(
          'NAME: Mohammed Shajith (MR TECHNIQUES)',
          'ROLE: BE AI & ML Engineering Student & Software Developer',
          'FOCUS: Full-Stack Web Applications, Computer Vision & AI Integration'
        );
        break;

      case 'about':
        lines.push(
          '------------------------------------------------------------',
          'Mohammed Shajith // MR TECHNIQUES',
          'Bachelor of Engineering student in Artificial Intelligence',
          'and Machine Learning at Yenepoya Institute of Technology (VTU).',
          'I build full-stack web apps, REST APIs, and applied AI/ML',
          'and computer vision applications with clean, modular code.',
          '------------------------------------------------------------'
        );
        break;

      case 'skills':
        lines.push(
          '[LANGUAGES]   Python | JavaScript | TypeScript | SQL',
          '[FRONTEND]    Next.js | React | Flutter | HTML | CSS | Tailwind',
          '[BACKEND]     Node.js | NestJS | Express | REST APIs',
          '[DATA & ORM]  PostgreSQL | Redis | SQLite | Prisma ORM',
          '[AI / ML]     Deep Learning | Computer Vision | Face Recognition | PyTorch | OpenCV',
          '[CLOUD/INFRA] Oracle Cloud | Instabox.sh | Vercel | Supabase | Linux',
          '[DEV TOOLS]   Git | GitHub | pnpm | Docker | VS Code | Android Studio',
          '[ANALYTICS]   Power BI | Tableau | Data Visualization'
        );
        break;

      case 'stack':
        lines.push(
          'PRIMARY STACK:',
          '  Web:   Next.js + React + TypeScript + Tailwind CSS',
          '  API:   Node.js / NestJS / Express + Prisma + PostgreSQL',
          '  AI/ML: Python + PyTorch + OpenCV',
          '  Ops:   Git + Docker + Linux + Vercel / Oracle Cloud'
        );
        break;

      case 'education':
        lines.push(
          'DEGREE:      BE — Artificial Intelligence & Machine Learning',
          'INSTITUTION: Yenepoya Institute of Technology',
          'UNIVERSITY:  Visvesvaraya Technological University (VTU)'
        );
        break;

      case 'projects':
        lines.push(
          '  1. OPTICA       — Full-stack platform (NestJS, Prisma, PostgreSQL, Next.js, Flutter)',
          '  2. TurboFetch   — Download engineering tool (Python, TypeScript, React)',
          '  3. MemorAI      — Intelligent AI application',
          '  4. FaceSort-AI  — Computer vision & face recognition photo sorter',
          '  5. Dinova POS   — Point-of-sale software system'
        );
        break;

      case 'roles':
      case 'experience':
        lines.push(
          '  - PR and Marketing Head — Matrix Fusion 4.0',
          '  - Joint Secretary       — Yenartificia',
          '  - Member                — IEEE Mangalore Subsection',
          '  - Member                — JCI Vengara'
        );
        break;

      case 'contact':
        lines.push(
          'EMAIL:  shajithtt786@gmail.com',
          'GITHUB: https://github.com/mrtechniques'
        );
        break;

      default:
        lines.push(`Command not found: "${trimmed}". Type "help" for available commands.`);
        break;
    }

    setHistory((prev) => [...prev, ...lines]);
  };

  const handleKeyDown = (e: React.KeyboardEvent<HTMLInputElement>) => {
    if (e.key === 'Enter') {
      executeCommand(inputVal);
      setInputVal('');
    } else if (e.key === 'ArrowUp') {
      e.preventDefault();
      if (cmdHistory.length === 0) return;
      const next = Math.min(cmdHistory.length - 1, cmdIndex + 1);
      setCmdIndex(next);
      setInputVal(cmdHistory[next]);
    } else if (e.key === 'ArrowDown') {
      e.preventDefault();
      if (cmdIndex <= 0) {
        setCmdIndex(-1);
        setInputVal('');
        return;
      }
      const next = cmdIndex - 1;
      setCmdIndex(next);
      setInputVal(cmdHistory[next]);
    } else {
      playClickSound();
    }
  };

  return (
    <div
      onClick={() => inputRef.current?.focus()}
      className="sw-terminal-shell relative rounded-2xl overflow-hidden border border-cyan-500/30 bg-[#080d16]/95 backdrop-blur-xl shadow-[0_0_50px_rgba(6,182,212,0.14)] flex flex-col h-[500px] sm:h-[540px] font-mono outline-none focus-within:border-cyan-400/70 transition-colors"
    >
      {/* Subtle CRT scanlines */}
      <div className="absolute inset-0 pointer-events-none bg-[linear-gradient(rgba(18,16,16,0)_50%,rgba(0,0,0,0.22)_50%)] bg-[length:100%_4px] opacity-35 z-20" />

      {/* Title Bar */}
      <div className="sw-terminal-bar relative z-10 flex items-center justify-between px-4 py-3 border-b border-cyan-500/20 bg-[#060a11]">
        <div className="flex items-center gap-2">
          <span className="w-2.5 h-2.5 rounded-full bg-red-500/80 inline-block" />
          <span className="w-2.5 h-2.5 rounded-full bg-yellow-500/80 inline-block" />
          <span className="w-2.5 h-2.5 rounded-full bg-emerald-500/80 inline-block" />
          <div className="ml-2.5 hidden sm:flex items-center gap-2 text-xs text-zinc-400">
            <TerminalIcon className="w-3.5 h-3.5 text-cyan-400" />
            <span className="text-cyan-300 font-semibold">mohammed@mr-techniques</span>
            <span className="text-zinc-600">:</span>
            <span className="text-zinc-400">~/portfolio</span>
          </div>
        </div>

        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={(e) => {
              e.stopPropagation();
              toggleTheme();
            }}
            className="inline-flex items-center gap-1 px-2 py-1 rounded border border-zinc-700/60 bg-zinc-900 text-[10px] text-zinc-300 hover:text-cyan-300 transition-colors cursor-pointer"
            title={`Switch to ${theme === 'dark' ? 'light' : 'dark'} mode`}
            aria-label={`Switch to ${theme === 'dark' ? 'light' : 'dark'} mode`}
          >
            {theme === 'dark' ? <Sun className="w-3 h-3" /> : <Moon className="w-3 h-3" />}
            <span className="hidden sm:inline">{theme === 'dark' ? 'LIGHT' : 'DARK'}</span>
          </button>
          <button
            type="button"
            onClick={(e) => {
              e.stopPropagation();
              setSoundEnabled((s) => !s);
            }}
            className={`p-1.5 rounded text-xs transition-colors border cursor-pointer ${
              soundEnabled
                ? 'bg-cyan-500/20 border-cyan-400/50 text-cyan-300'
                : 'bg-zinc-900 border-zinc-700/60 text-zinc-400 hover:text-white'
            }`}
            title={soundEnabled ? 'Mute keystroke audio' : 'Enable keystroke audio'}
          >
            {soundEnabled ? <Volume2 className="w-3.5 h-3.5" /> : <VolumeX className="w-3.5 h-3.5" />}
          </button>
          <button
            type="button"
            onClick={(e) => {
              e.stopPropagation();
              executeCommand('clear');
            }}
            className="inline-flex items-center gap-1 px-2 py-1 rounded border border-zinc-700/60 bg-zinc-900 text-[10px] text-zinc-400 hover:text-white cursor-pointer"
          >
            <RotateCcw className="w-3 h-3" />
            <span>CLEAR</span>
          </button>
        </div>
      </div>

      {/* Quick Profile & Skills Command Bar */}
      <div className="sw-terminal-bar relative z-10 flex items-center gap-1.5 overflow-x-auto no-scrollbar px-4 py-2 border-b border-cyan-500/15 bg-[#05080f]">
        {QUICK_COMMANDS.map(({ cmd, label, icon: Icon }) => (
          <button
            key={cmd}
            type="button"
            onClick={(e) => {
              e.stopPropagation();
              executeCommand(cmd);
              inputRef.current?.focus();
            }}
            className="shrink-0 inline-flex items-center gap-1.5 px-2.5 py-1 rounded bg-zinc-900/90 border border-white/10 text-[11px] text-zinc-300 hover:text-cyan-300 hover:border-cyan-500/40 transition-colors cursor-pointer"
          >
            <Icon className="w-3 h-3 text-cyan-400" />
            <span>{label}</span>
          </button>
        ))}
      </div>

      {/* Scrollable Output Body */}
      <div
        ref={terminalBodyRef}
        className="relative z-10 flex-1 p-4 sm:p-5 overflow-y-auto space-y-1.5 text-xs sm:text-[13px] font-mono leading-relaxed select-text cursor-text"
      >
        {/* Crisp Pure ASCII MR TECHNIQUES Banner */}
        <div className="pb-3 mb-2 border-b border-cyan-500/20 overflow-x-auto no-scrollbar">
          <pre
            aria-label="MR TECHNIQUES ASCII banner"
            className="sw-terminal-banner text-[7px] xs:text-[8.5px] sm:text-[10.5px] md:text-[11.5px] leading-[1.18] font-mono font-bold whitespace-pre text-cyan-300 drop-shadow-[0_0_10px_rgba(6,182,212,0.3)]"
          >
            {ASCII_BANNER}
          </pre>
          <div className="mt-2 flex flex-wrap items-center justify-between gap-2 text-[10px] sm:text-[11px] text-zinc-400">
            <span>MOHAMMED SHAJITH // SOFTWARE &amp; AI/ML</span>
            <span className="text-cyan-400">TYPE &apos;help&apos; FOR COMMANDS</span>
          </div>
        </div>

        {/* History lines */}
        {history.map((line, idx) => {
          const isPrompt = line.startsWith('mohammed@mr-techniques:~$');
          const isError = line.startsWith('Command not found');
          const isOk = line.startsWith('[OK]');
          const isSection = line.startsWith('[');

          return (
            <div
              key={idx}
              className={`whitespace-pre-wrap break-words ${
                isPrompt
                  ? 'text-cyan-300 font-semibold flex items-start gap-1.5 pt-1'
                  : isError
                  ? 'text-rose-400'
                  : isOk
                  ? 'text-emerald-400'
                  : isSection
                  ? 'text-cyan-200'
                  : 'text-zinc-300'
              }`}
            >
              {isPrompt ? (
                <>
                  <span className="text-cyan-400 select-none shrink-0">$</span>
                  <span>{line.replace('mohammed@mr-techniques:~$ ', '')}</span>
                </>
              ) : (
                <span>{line}</span>
              )}
            </div>
          );
        })}

        {/* Active Prompt Input */}
        <div className="flex items-center gap-2 pt-2 text-cyan-300">
          <span className="text-cyan-400 font-semibold select-none shrink-0">
            mohammed@mr-techniques:~$
          </span>
          <input
            ref={inputRef}
            type="text"
            value={inputVal}
            onChange={(e) => setInputVal(e.target.value)}
            onKeyDown={handleKeyDown}
            placeholder="whoami | skills | education | projects | roles | contact | theme"
            className="sw-terminal-input flex-1 min-w-0 bg-transparent border-none outline-none text-white font-mono placeholder:text-zinc-600 focus:ring-0 text-xs sm:text-[13px]"
            aria-label="Terminal command input"
          />
          <span
            aria-hidden="true"
            className={`inline-block w-2 h-4 bg-cyan-400 shrink-0 transition-opacity ${
              cursorBlink ? 'opacity-100' : 'opacity-0'
            }`}
          />
        </div>
      </div>

      {/* Footer Status Bar */}
      <div className="sw-terminal-bar relative z-10 flex items-center justify-between px-4 py-2 border-t border-cyan-500/20 bg-[#05090f] text-[10px] sm:text-[11px] text-zinc-400 font-mono">
        <span>SHELL: bash // PROFILE_MODE</span>
        <span className="text-emerald-400 flex items-center gap-1">
          <CheckCircle2 className="w-3 h-3" />
          READY
        </span>
      </div>
    </div>
  );
}

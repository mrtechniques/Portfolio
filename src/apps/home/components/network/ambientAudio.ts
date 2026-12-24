/**
 * Procedural light cosmic theme music & velocity-synced movement SFX using Web Audio API.
 * Zero external audio assets required — works offline and on Vercel.
 */

const MELODY_NOTES = [
  220.0,  // A3
  261.63, // C4
  329.63, // E4
  392.0,  // G4
  493.88, // B4
  523.25, // C5
  659.25, // E5
  587.33, // D5
];

class AmbientAudioEngine {
  private ctx: AudioContext | null = null;
  private masterGain: GainNode | null = null;
  private whooshGain: GainNode | null = null;
  private whooshFilter: BiquadFilterNode | null = null;
  private noiseBuffer: AudioBuffer | null = null;
  private melodyTimer: number | null = null;
  private melodyStep = 0;
  private running = false;
  private mutedByUser = false;
  private lastZoomSfx = 0;
  private lastHoverSfx = 0;

  private ensureContext(): AudioContext | null {
    if (typeof window === 'undefined') return null;
    if (this.ctx) return this.ctx;

    const AudioCtx =
      window.AudioContext ||
      (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
    if (!AudioCtx) return null;

    const ctx = new AudioCtx();
    this.ctx = ctx;

    // Master bus
    const master = ctx.createGain();
    master.gain.setValueAtTime(0.0001, ctx.currentTime);
    master.connect(ctx.destination);
    this.masterGain = master;

    // Soft warm cosmic pad (A1 + E2 + B2)
    const padFilter = ctx.createBiquadFilter();
    padFilter.type = 'lowpass';
    padFilter.frequency.setValueAtTime(340, ctx.currentTime);
    padFilter.connect(master);

    const padFreqs: Array<[number, OscillatorType, number]> = [
      [55.0, 'sine', 0.24],     // A1
      [82.41, 'triangle', 0.14], // E2
      [123.47, 'sine', 0.08],   // B2
    ];
    for (const [freq, type, vol] of padFreqs) {
      const osc = ctx.createOscillator();
      const g = ctx.createGain();
      osc.type = type;
      osc.frequency.setValueAtTime(freq, ctx.currentTime);
      g.gain.setValueAtTime(vol, ctx.currentTime);
      osc.connect(g);
      g.connect(padFilter);
      osc.start();
    }

    // Gentle LFO breathing on the pad filter
    const lfo = ctx.createOscillator();
    const lfoGain = ctx.createGain();
    lfo.type = 'sine';
    lfo.frequency.setValueAtTime(0.09, ctx.currentTime);
    lfoGain.gain.setValueAtTime(110, ctx.currentTime);
    lfo.connect(lfoGain);
    lfoGain.connect(padFilter.frequency);
    lfo.start();

    // Shared soft noise buffer for pan whoosh
    const sampleRate = ctx.sampleRate;
    const len = sampleRate * 2;
    const buf = ctx.createBuffer(1, len, sampleRate);
    const data = buf.getChannelData(0);
    let lastOut = 0;
    for (let i = 0; i < len; i++) {
      const white = Math.random() * 2 - 1;
      // Pink-ish smoothing for silky wind/space whoosh
      data[i] = (lastOut + 0.08 * white) / 1.08;
      lastOut = data[i];
      data[i] *= 2.8;
    }
    this.noiseBuffer = buf;

    // Continuous velocity-modulated pan whoosh node
    const noiseSrc = ctx.createBufferSource();
    noiseSrc.buffer = buf;
    noiseSrc.loop = true;

    const filter = ctx.createBiquadFilter();
    filter.type = 'bandpass';
    filter.frequency.setValueAtTime(240, ctx.currentTime);
    filter.Q.setValueAtTime(1.1, ctx.currentTime);

    const whooshG = ctx.createGain();
    whooshG.gain.setValueAtTime(0.0001, ctx.currentTime);

    noiseSrc.connect(filter);
    filter.connect(whooshG);
    whooshG.connect(ctx.destination);
    noiseSrc.start();

    this.whooshFilter = filter;
    this.whooshGain = whooshG;

    return ctx;
  }

  private playChimeNote(freq: number, volume = 0.045, duration = 2.8) {
    if (!this.ctx || !this.masterGain || !this.running) return;
    const now = this.ctx.currentTime;
    const osc = this.ctx.createOscillator();
    const g = this.ctx.createGain();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(freq, now);

    g.gain.setValueAtTime(0.0001, now);
    g.gain.linearRampToValueAtTime(volume, now + 0.12);
    g.gain.exponentialRampToValueAtTime(0.0001, now + duration);

    osc.connect(g);
    g.connect(this.masterGain);
    osc.start(now);
    osc.stop(now + duration + 0.05);
  }

  private startMelodyLoop() {
    if (this.melodyTimer !== null) return;
    const scheduleNext = () => {
      if (!this.running) {
        this.melodyTimer = null;
        return;
      }
      const note = MELODY_NOTES[this.melodyStep % MELODY_NOTES.length];
      this.melodyStep += Math.random() > 0.35 ? 1 : 2;
      this.playChimeNote(note, 0.22, 3.2);
      const delay = 2100 + Math.random() * 1700;
      this.melodyTimer = window.setTimeout(scheduleNext, delay);
    };
    this.melodyTimer = window.setTimeout(scheduleNext, 450);
  }

  private stopMelodyLoop() {
    if (this.melodyTimer !== null) {
      window.clearTimeout(this.melodyTimer);
      this.melodyTimer = null;
    }
  }

  start(explicit = true): boolean {
    if (explicit) this.mutedByUser = false;
    if (!explicit && this.mutedByUser) return false;
    try {
      const ctx = this.ensureContext();
      if (!ctx || !this.masterGain) return false;
      if (ctx.state === 'suspended') {
        void ctx.resume();
      }
      this.masterGain.gain.cancelScheduledValues(ctx.currentTime);
      this.masterGain.gain.exponentialRampToValueAtTime(0.075, ctx.currentTime + 0.9);
      this.running = true;
      this.startMelodyLoop();
      return true;
    } catch {
      return false;
    }
  }

  stop(explicit = true): void {
    if (explicit) this.mutedByUser = true;
    this.running = false;
    this.stopMelodyLoop();
    if (!this.ctx || !this.masterGain) return;
    try {
      const now = this.ctx.currentTime;
      this.masterGain.gain.cancelScheduledValues(now);
      this.masterGain.gain.exponentialRampToValueAtTime(0.0001, now + 0.45);
      if (this.whooshGain) {
        this.whooshGain.gain.cancelScheduledValues(now);
        this.whooshGain.gain.setTargetAtTime(0.0001, now, 0.08);
      }
    } catch {
      // ignore
    }
  }

  /**
   * Modulates the side-to-side panning whoosh in real time based on camera velocity.
   * Smoothly rises when dragging/panning and decays right as momentum settles.
   */
  updatePanWhoosh(speedPxPerFrame: number): void {
    if (!this.ctx || !this.whooshGain || !this.whooshFilter || !this.running) return;
    if (this.ctx.state !== 'running') return;
    try {
      const now = this.ctx.currentTime;
      const norm = Math.max(0, Math.min(1, (speedPxPerFrame - 1.2) / 28));
      const targetGain = norm > 0.01 ? 0.0001 + norm * 0.085 : 0.0001;
      const targetFreq = 190 + norm * 920;
      this.whooshGain.gain.setTargetAtTime(targetGain, now, 0.06);
      this.whooshFilter.frequency.setTargetAtTime(targetFreq, now, 0.07);
    } catch {
      // ignore
    }
  }

  /**
   * Smooth crystalline zoom sweep synced to mouse-wheel / pinch / zoom buttons.
   */
  playZoom(direction: 'in' | 'out'): void {
    if (!this.ctx || !this.running || this.ctx.state !== 'running') return;
    const nowMs = performance.now();
    if (nowMs - this.lastZoomSfx < 130) return;
    this.lastZoomSfx = nowMs;

    try {
      const now = this.ctx.currentTime;
      const osc = this.ctx.createOscillator();
      const gain = this.ctx.createGain();
      osc.type = 'sine';

      const startFreq = direction === 'in' ? 280 : 540;
      const endFreq = direction === 'in' ? 560 : 250;

      osc.frequency.setValueAtTime(startFreq, now);
      osc.frequency.exponentialRampToValueAtTime(endFreq, now + 0.16);

      gain.gain.setValueAtTime(0.0001, now);
      gain.gain.linearRampToValueAtTime(0.032, now + 0.025);
      gain.gain.exponentialRampToValueAtTime(0.0001, now + 0.22);

      osc.connect(gain);
      gain.connect(this.ctx.destination);
      osc.start(now);
      osc.stop(now + 0.24);
    } catch {
      // ignore
    }
  }

  /**
   * Ultra-soft tactile hover ping when moving onto a graph node.
   */
  playHoverTick(): void {
    if (!this.ctx || !this.running || this.ctx.state !== 'running') return;
    const nowMs = performance.now();
    if (nowMs - this.lastHoverSfx < 90) return;
    this.lastHoverSfx = nowMs;

    try {
      const now = this.ctx.currentTime;
      const osc = this.ctx.createOscillator();
      const gain = this.ctx.createGain();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(880, now);
      osc.frequency.exponentialRampToValueAtTime(660, now + 0.055);
      gain.gain.setValueAtTime(0.0001, now);
      gain.gain.linearRampToValueAtTime(0.015, now + 0.008);
      gain.gain.exponentialRampToValueAtTime(0.0001, now + 0.07);
      osc.connect(gain);
      gain.connect(this.ctx.destination);
      osc.start(now);
      osc.stop(now + 0.08);
    } catch {
      // ignore
    }
  }

  /**
   * Warm harmonic chime when clicking a node.
   */
  playSelectChime(): void {
    if (!this.ctx || !this.running || this.ctx.state !== 'running') return;
    try {
      const now = this.ctx.currentTime;
      const freqs = [440, 659.25];
      freqs.forEach((f, i) => {
        if (!this.ctx) return;
        const osc = this.ctx.createOscillator();
        const gain = this.ctx.createGain();
        osc.type = 'triangle';
        osc.frequency.setValueAtTime(f, now + i * 0.04);
        gain.gain.setValueAtTime(0.0001, now + i * 0.04);
        gain.gain.linearRampToValueAtTime(0.025, now + i * 0.04 + 0.02);
        gain.gain.exponentialRampToValueAtTime(0.0001, now + i * 0.04 + 0.42);
        osc.connect(gain);
        gain.connect(this.ctx.destination);
        osc.start(now + i * 0.04);
        osc.stop(now + i * 0.04 + 0.45);
      });
    } catch {
      // ignore
    }
  }

  isRunning(): boolean {
    return this.running;
  }

  wasMutedByUser(): boolean {
    return this.mutedByUser;
  }
}

export const ambientAudio = new AmbientAudioEngine();

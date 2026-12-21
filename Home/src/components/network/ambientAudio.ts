/**
 * Subtle procedural ambient audio using Web Audio API.
 * Always muted by default and only started after explicit user interaction.
 */
class AmbientAudioEngine {
  private ctx: AudioContext | null = null;
  private masterGain: GainNode | null = null;
  private osc1: OscillatorNode | null = null;
  private osc2: OscillatorNode | null = null;
  private running = false;

  start(): boolean {
    if (typeof window === 'undefined') return false;
    try {
      if (!this.ctx) {
        const AudioCtx =
          window.AudioContext ||
          (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
        if (!AudioCtx) return false;
        this.ctx = new AudioCtx();

        this.masterGain = this.ctx.createGain();
        this.masterGain.gain.setValueAtTime(0.0001, this.ctx.currentTime);

        const filter = this.ctx.createBiquadFilter();
        filter.type = 'lowpass';
        filter.frequency.setValueAtTime(220, this.ctx.currentTime);

        this.osc1 = this.ctx.createOscillator();
        this.osc1.type = 'sine';
        this.osc1.frequency.setValueAtTime(55, this.ctx.currentTime); // A1

        this.osc2 = this.ctx.createOscillator();
        this.osc2.type = 'triangle';
        this.osc2.frequency.setValueAtTime(82.41, this.ctx.currentTime); // E2

        const g2 = this.ctx.createGain();
        g2.gain.setValueAtTime(0.35, this.ctx.currentTime);

        this.osc1.connect(filter);
        this.osc2.connect(g2);
        g2.connect(filter);
        filter.connect(this.masterGain);
        this.masterGain.connect(this.ctx.destination);

        this.osc1.start();
        this.osc2.start();
      }

      if (this.ctx.state === 'suspended') {
        void this.ctx.resume();
      }

      if (this.masterGain && this.ctx) {
        this.masterGain.gain.cancelScheduledValues(this.ctx.currentTime);
        this.masterGain.gain.exponentialRampToValueAtTime(0.035, this.ctx.currentTime + 0.8);
      }

      this.running = true;
      return true;
    } catch {
      return false;
    }
  }

  stop(): void {
    if (!this.ctx || !this.masterGain) {
      this.running = false;
      return;
    }
    try {
      this.masterGain.gain.cancelScheduledValues(this.ctx.currentTime);
      this.masterGain.gain.exponentialRampToValueAtTime(0.0001, this.ctx.currentTime + 0.4);
      this.running = false;
    } catch {
      this.running = false;
    }
  }

  isRunning(): boolean {
    return this.running;
  }
}

export const ambientAudio = new AmbientAudioEngine();

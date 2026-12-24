type SoundType = 'throw' | 'flight' | 'hit' | 'bull' | 'ui' | 'combo';

export class AudioManager {
  private context: AudioContext | null = null;

  private ensureContext(): AudioContext | null {
    if (typeof window === 'undefined') {
      return null;
    }

    if (!this.context && typeof AudioContext !== 'undefined') {
      this.context = new AudioContext();
    }

    return this.context;
  }

  /** Browser geben Ton erst nach einer Geste frei, bei Touch oft erst beim Abheben. */
  unlock(): void {
    const ctx = this.ensureContext();
    if (ctx?.state === 'suspended') void ctx.resume();
  }

  play(sound: SoundType, enabled: boolean): void {
    if (!enabled) {
      return;
    }

    const ctx = this.ensureContext();
    if (!ctx) {
      return;
    }

    const now = ctx.currentTime;
    const oscillator = ctx.createOscillator();
    const gain = ctx.createGain();

    oscillator.connect(gain);
    gain.connect(ctx.destination);

    const presets: Record<SoundType, { frequency: number; duration: number; type: OscillatorType; peak: number }> = {
      throw: { frequency: 180, duration: 0.06, type: 'triangle', peak: 0.03 },
      flight: { frequency: 440, duration: 0.08, type: 'sine', peak: 0.015 },
      hit: { frequency: 110, duration: 0.12, type: 'square', peak: 0.04 },
      bull: { frequency: 740, duration: 0.2, type: 'triangle', peak: 0.05 },
      ui: { frequency: 520, duration: 0.04, type: 'sine', peak: 0.02 },
      combo: { frequency: 640, duration: 0.12, type: 'sawtooth', peak: 0.04 }
    };

    const preset = presets[sound];
    oscillator.type = preset.type;
    oscillator.frequency.setValueAtTime(preset.frequency, now);
    gain.gain.setValueAtTime(0.0001, now);
    gain.gain.exponentialRampToValueAtTime(preset.peak, now + 0.01);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + preset.duration);
    oscillator.start(now);
    oscillator.stop(now + preset.duration + 0.02);
  }
}

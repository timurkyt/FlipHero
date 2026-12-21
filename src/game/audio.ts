const MUTE_KEY = 'fh-muted';

// Pentatonic C major arcade bell frequencies
const SCORE_SCALE = [523.25, 587.33, 659.25, 783.99, 880.0, 1046.5, 1174.66, 1318.51];

export class ArcadeAudio {
  private ctx: AudioContext | null = null;
  private masterGain: GainNode | null = null;
  private muted: boolean;
  private lastWallTime = 0;

  constructor() {
    let saved = false;
    try {
      saved = localStorage.getItem(MUTE_KEY) === '1';
    } catch {
      saved = false;
    }
    this.muted = saved;
  }

  public isMuted(): boolean {
    return this.muted;
  }

  public setMuted(muted: boolean): void {
    this.muted = muted;
    try {
      localStorage.setItem(MUTE_KEY, muted ? '1' : '0');
    } catch {
      // ignore storage failure
    }
    if (this.masterGain && this.ctx) {
      this.masterGain.gain.setTargetAtTime(muted ? 0 : 0.42, this.ctx.currentTime, 0.02);
    }
  }

  public toggleMute(): boolean {
    this.setMuted(!this.muted);
    return this.muted;
  }

  public unlock(): void {
    if (typeof window === 'undefined') return;
    if (!this.ctx) {
      const AudioCtx = window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
      if (!AudioCtx) return;
      this.ctx = new AudioCtx();
      this.masterGain = this.ctx.createGain();
      this.masterGain.gain.value = this.muted ? 0 : 0.42;
      this.masterGain.connect(this.ctx.destination);
    }
    if (this.ctx.state === 'suspended') {
      this.ctx.resume().catch(() => {});
    }
  }

  private ready(): { ctx: AudioContext; out: GainNode } | null {
    if (this.muted || !this.ctx || !this.masterGain || this.ctx.state !== 'running') {
      return null;
    }
    return { ctx: this.ctx, out: this.masterGain };
  }

  public playFlipper(up: boolean): void {
    const a = this.ready();
    if (!a) return;
    const now = a.ctx.currentTime;

    const osc = a.ctx.createOscillator();
    const gain = a.ctx.createGain();
    osc.type = up ? 'triangle' : 'sine';
    osc.frequency.setValueAtTime(up ? 190 : 120, now);
    osc.frequency.exponentialRampToValueAtTime(up ? 72 : 54, now + (up ? 0.065 : 0.045));

    gain.gain.setValueAtTime(up ? 0.34 : 0.14, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + (up ? 0.075 : 0.05));

    osc.connect(gain);
    gain.connect(a.out);
    osc.start(now);
    osc.stop(now + 0.085);

    if (up) {
      const click = a.ctx.createOscillator();
      const cg = a.ctx.createGain();
      click.type = 'square';
      click.frequency.setValueAtTime(920, now);
      click.frequency.exponentialRampToValueAtTime(240, now + 0.02);
      cg.gain.setValueAtTime(0.08, now);
      cg.gain.exponentialRampToValueAtTime(0.001, now + 0.024);
      click.connect(cg);
      cg.connect(a.out);
      click.start(now);
      click.stop(now + 0.03);
    }
  }

  public playLaunch(power: number): void {
    const a = this.ready();
    if (!a) return;
    const now = a.ctx.currentTime;

    const osc = a.ctx.createOscillator();
    const gain = a.ctx.createGain();
    osc.type = 'sawtooth';
    osc.frequency.setValueAtTime(110 + power * 60, now);
    osc.frequency.exponentialRampToValueAtTime(520 + power * 260, now + 0.16);

    const filter = a.ctx.createBiquadFilter();
    filter.type = 'lowpass';
    filter.frequency.setValueAtTime(1200, now);
    filter.frequency.exponentialRampToValueAtTime(300, now + 0.22);

    gain.gain.setValueAtTime(0.28, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.24);

    osc.connect(filter);
    filter.connect(gain);
    gain.connect(a.out);
    osc.start(now);
    osc.stop(now + 0.25);
  }

  public playWallHit(intensity: number): void {
    const a = this.ready();
    if (!a) return;
    const now = a.ctx.currentTime;
    if (now - this.lastWallTime < 0.045) return;
    this.lastWallTime = now;

    const vol = Math.min(0.22, Math.max(0.04, intensity * 0.22));
    const osc = a.ctx.createOscillator();
    const gain = a.ctx.createGain();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(160 + intensity * 120, now);
    osc.frequency.exponentialRampToValueAtTime(65, now + 0.05);

    gain.gain.setValueAtTime(vol, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.055);

    osc.connect(gain);
    gain.connect(a.out);
    osc.start(now);
    osc.stop(now + 0.06);
  }

  public playGateLatch(): void {
    const a = this.ready();
    if (!a) return;
    const now = a.ctx.currentTime;

    const osc = a.ctx.createOscillator();
    const gain = a.ctx.createGain();
    osc.type = 'triangle';
    osc.frequency.setValueAtTime(640, now);
    osc.frequency.exponentialRampToValueAtTime(360, now + 0.05);
    gain.gain.setValueAtTime(0.14, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.06);

    osc.connect(gain);
    gain.connect(a.out);
    osc.start(now);
    osc.stop(now + 0.07);
  }

  public playBumper(type: 's' | 'm' | 'c' | 'b' | 't', combo: number, isCrit: boolean): void {
    const a = this.ready();
    if (!a) return;
    const now = a.ctx.currentTime;

    const idx = Math.min(SCORE_SCALE.length - 1, Math.floor((combo - 1) * 2));
    const baseFreq = SCORE_SCALE[idx] * (type === 'm' ? 0.75 : type === 'c' ? 1.25 : type === 't' ? 1.12 : 1);

    // Pop solenoid thump
    const thump = a.ctx.createOscillator();
    const tg = a.ctx.createGain();
    thump.type = 'sine';
    thump.frequency.setValueAtTime(220, now);
    thump.frequency.exponentialRampToValueAtTime(58, now + 0.08);
    tg.gain.setValueAtTime(0.32, now);
    tg.gain.exponentialRampToValueAtTime(0.001, now + 0.09);
    thump.connect(tg);
    tg.connect(a.out);
    thump.start(now);
    thump.stop(now + 0.095);

    // Harmonic chime
    const osc = a.ctx.createOscillator();
    const gain = a.ctx.createGain();
    osc.type = type === 'm' ? 'sawtooth' : 'triangle';
    osc.frequency.setValueAtTime(baseFreq, now);
    osc.frequency.exponentialRampToValueAtTime(baseFreq * (isCrit ? 1.5 : 1.04), now + 0.14);

    const filter = a.ctx.createBiquadFilter();
    filter.type = 'lowpass';
    filter.frequency.setValueAtTime(isCrit ? 4800 : 2800, now);

    gain.gain.setValueAtTime(type === 'm' ? 0.2 : 0.24, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + (isCrit ? 0.28 : 0.18));

    osc.connect(filter);
    filter.connect(gain);
    gain.connect(a.out);
    osc.start(now);
    osc.stop(now + (isCrit ? 0.3 : 0.2));

    // Mult fifth or Crit sparkle
    if (type === 'm' || isCrit) {
      const hi = a.ctx.createOscillator();
      const hg = a.ctx.createGain();
      hi.type = 'sine';
      hi.frequency.setValueAtTime(baseFreq * (isCrit ? 2.0 : 1.5), now + 0.02);
      hg.gain.setValueAtTime(0.16, now + 0.02);
      hg.gain.exponentialRampToValueAtTime(0.001, now + 0.26);
      hi.connect(hg);
      hg.connect(a.out);
      hi.start(now + 0.02);
      hi.stop(now + 0.27);
    }
  }

  public playBoost(): void {
    const a = this.ready();
    if (!a) return;
    const now = a.ctx.currentTime;

    const osc = a.ctx.createOscillator();
    const gain = a.ctx.createGain();
    osc.type = 'sawtooth';
    osc.frequency.setValueAtTime(240, now);
    osc.frequency.exponentialRampToValueAtTime(1180, now + 0.16);

    const filter = a.ctx.createBiquadFilter();
    filter.type = 'bandpass';
    filter.frequency.setValueAtTime(900, now);
    filter.frequency.exponentialRampToValueAtTime(2800, now + 0.16);
    filter.Q.value = 1.8;

    gain.gain.setValueAtTime(0.26, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.22);

    osc.connect(filter);
    filter.connect(gain);
    gain.connect(a.out);
    osc.start(now);
    osc.stop(now + 0.24);
  }

  public playWarpEnter(): void {
    const a = this.ready();
    if (!a) return;
    const now = a.ctx.currentTime;
    [520, 390, 680].forEach((freq, i) => {
      const t = now + i * 0.045;
      const osc = a.ctx.createOscillator();
      const gain = a.ctx.createGain();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(freq, t);
      osc.frequency.exponentialRampToValueAtTime(freq * 1.65, t + 0.12);
      gain.gain.setValueAtTime(0.2, t);
      gain.gain.exponentialRampToValueAtTime(0.001, t + 0.16);
      osc.connect(gain);
      gain.connect(a.out);
      osc.start(t);
      osc.stop(t + 0.18);
    });
  }

  public playWarpExit(): void {
    const a = this.ready();
    if (!a) return;
    const now = a.ctx.currentTime;
    const osc = a.ctx.createOscillator();
    const gain = a.ctx.createGain();
    osc.type = 'triangle';
    osc.frequency.setValueAtTime(190, now);
    osc.frequency.exponentialRampToValueAtTime(960, now + 0.2);
    gain.gain.setValueAtTime(0.3, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.25);
    osc.connect(gain);
    gain.connect(a.out);
    osc.start(now);
    osc.stop(now + 0.26);
  }

  public playNudge(): void {
    const a = this.ready();
    if (!a) return;
    const now = a.ctx.currentTime;

    const osc = a.ctx.createOscillator();
    const gain = a.ctx.createGain();
    osc.type = 'triangle';
    osc.frequency.setValueAtTime(140, now);
    osc.frequency.exponentialRampToValueAtTime(280, now + 0.08);
    gain.gain.setValueAtTime(0.24, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.12);
    osc.connect(gain);
    gain.connect(a.out);
    osc.start(now);
    osc.stop(now + 0.13);
  }

  public playBallSave(): void {
    const a = this.ready();
    if (!a) return;
    const now = a.ctx.currentTime;
    const notes = [440, 554.37, 659.25, 880];
    notes.forEach((freq, i) => {
      const t = now + i * 0.045;
      const osc = a.ctx.createOscillator();
      const gain = a.ctx.createGain();
      osc.type = 'triangle';
      osc.frequency.setValueAtTime(freq, t);
      gain.gain.setValueAtTime(0.18, t);
      gain.gain.exponentialRampToValueAtTime(0.001, t + 0.2);
      osc.connect(gain);
      gain.connect(a.out);
      osc.start(t);
      osc.stop(t + 0.22);
    });
  }

  public playDrain(): void {
    const a = this.ready();
    if (!a) return;
    const now = a.ctx.currentTime;

    const osc = a.ctx.createOscillator();
    const gain = a.ctx.createGain();
    osc.type = 'sawtooth';
    osc.frequency.setValueAtTime(300, now);
    osc.frequency.exponentialRampToValueAtTime(70, now + 0.36);

    const filter = a.ctx.createBiquadFilter();
    filter.type = 'lowpass';
    filter.frequency.setValueAtTime(900, now);
    filter.frequency.exponentialRampToValueAtTime(180, now + 0.36);

    gain.gain.setValueAtTime(0.24, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.4);

    osc.connect(filter);
    filter.connect(gain);
    gain.connect(a.out);
    osc.start(now);
    osc.stop(now + 0.42);
  }

  public playStageClear(): void {
    const a = this.ready();
    if (!a) return;
    const now = a.ctx.currentTime;
    const fanfare = [523.25, 659.25, 783.99, 1046.5, 1318.51];
    fanfare.forEach((freq, i) => {
      const t = now + i * 0.085;
      const osc = a.ctx.createOscillator();
      const gain = a.ctx.createGain();
      osc.type = 'triangle';
      osc.frequency.setValueAtTime(freq, t);
      gain.gain.setValueAtTime(0.25, t);
      gain.gain.exponentialRampToValueAtTime(0.001, t + 0.42);
      osc.connect(gain);
      gain.connect(a.out);
      osc.start(t);
      osc.stop(t + 0.44);
    });
  }

  public playUpgradePick(): void {
    const a = this.ready();
    if (!a) return;
    const now = a.ctx.currentTime;
    [587.33, 880].forEach((freq, i) => {
      const t = now + i * 0.06;
      const osc = a.ctx.createOscillator();
      const gain = a.ctx.createGain();
      osc.type = 'triangle';
      osc.frequency.setValueAtTime(freq, t);
      gain.gain.setValueAtTime(0.2, t);
      gain.gain.exponentialRampToValueAtTime(0.001, t + 0.18);
      osc.connect(gain);
      gain.connect(a.out);
      osc.start(t);
      osc.stop(t + 0.2);
    });
  }

  public playCoinSpend(): void {
    const a = this.ready();
    if (!a) return;
    const now = a.ctx.currentTime;
    [987.77, 1318.51].forEach((freq, i) => {
      const t = now + i * 0.05;
      const osc = a.ctx.createOscillator();
      const gain = a.ctx.createGain();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(freq, t);
      gain.gain.setValueAtTime(0.16, t);
      gain.gain.exponentialRampToValueAtTime(0.001, t + 0.16);
      osc.connect(gain);
      gain.connect(a.out);
      osc.start(t);
      osc.stop(t + 0.18);
    });
  }

  public playCoinRefund(): void {
    const a = this.ready();
    if (!a) return;
    const now = a.ctx.currentTime;
    [880, 659.25].forEach((freq, i) => {
      const t = now + i * 0.045;
      const osc = a.ctx.createOscillator();
      const gain = a.ctx.createGain();
      osc.type = 'triangle';
      osc.frequency.setValueAtTime(freq, t);
      gain.gain.setValueAtTime(0.12, t);
      gain.gain.exponentialRampToValueAtTime(0.001, t + 0.12);
      osc.connect(gain);
      gain.connect(a.out);
      osc.start(t);
      osc.stop(t + 0.14);
    });
  }

  public playGameOver(): void {
    const a = this.ready();
    if (!a) return;
    const now = a.ctx.currentTime;
    const notes = [392.0, 349.23, 311.13, 261.63];
    notes.forEach((freq, i) => {
      const t = now + i * 0.14;
      const osc = a.ctx.createOscillator();
      const gain = a.ctx.createGain();
      osc.type = 'sawtooth';
      osc.frequency.setValueAtTime(freq, t);
      const filter = a.ctx.createBiquadFilter();
      filter.type = 'lowpass';
      filter.frequency.value = 650;
      gain.gain.setValueAtTime(0.2, t);
      gain.gain.exponentialRampToValueAtTime(0.001, t + 0.34);
      osc.connect(filter);
      filter.connect(gain);
      gain.connect(a.out);
      osc.start(t);
      osc.stop(t + 0.36);
    });
  }
}

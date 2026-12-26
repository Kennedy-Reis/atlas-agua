class AmazonAudioEngine {
  private ctx: AudioContext | null = null;
  private muted = false;
  private ambientGain: GainNode | null = null;
  private ambientStarted = false;

  private ensureContext(): AudioContext | null {
    if (this.muted) return null;
    if (typeof window === 'undefined') return null;
    if (!this.ctx) {
      const AudioCtx =
        window.AudioContext ||
        (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
      if (!AudioCtx) return null;
      this.ctx = new AudioCtx();
    }
    if (this.ctx.state === 'suspended') {
      void this.ctx.resume();
    }
    return this.ctx;
  }

  public isMuted(): boolean {
    return this.muted;
  }

  public setMuted(mute: boolean): void {
    this.muted = mute;
    if (this.ambientGain && this.ctx) {
      this.ambientGain.gain.setTargetAtTime(mute ? 0 : 0.035, this.ctx.currentTime, 0.15);
    }
  }

  public toggleMute(): boolean {
    this.setMuted(!this.muted);
    return this.muted;
  }

  public startAmbience(): void {
    const ctx = this.ensureContext();
    if (!ctx || this.ambientStarted) return;
    this.ambientStarted = true;

    // Gentle filtered river breeze noise
    const bufferSize = ctx.sampleRate * 2;
    const buffer = ctx.createBuffer(1, bufferSize, ctx.sampleRate);
    const data = buffer.getChannelData(0);
    let lastOut = 0;
    for (let i = 0; i < bufferSize; i++) {
      const white = Math.random() * 2 - 1;
      data[i] = (lastOut + 0.02 * white) / 1.02;
      lastOut = data[i];
      data[i] *= 2.4;
    }

    const noise = ctx.createBufferSource();
    noise.buffer = buffer;
    noise.loop = true;

    const filter = ctx.createBiquadFilter();
    filter.type = 'lowpass';
    filter.frequency.value = 340;

    const gain = ctx.createGain();
    gain.gain.value = this.muted ? 0 : 0.035;
    this.ambientGain = gain;

    noise.connect(filter);
    filter.connect(gain);
    gain.connect(ctx.destination);
    noise.start();
  }

  private playTone(
    freq: number,
    duration: number,
    type: OscillatorType = 'triangle',
    volume = 0.12,
    delay = 0,
    slideToFreq?: number,
  ): void {
    const ctx = this.ensureContext();
    if (!ctx) return;

    const now = ctx.currentTime + delay;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();

    osc.type = type;
    osc.frequency.setValueAtTime(freq, now);
    if (slideToFreq !== undefined) {
      osc.frequency.exponentialRampToValueAtTime(slideToFreq, now + duration);
    }

    gain.gain.setValueAtTime(0.0001, now);
    gain.gain.linearRampToValueAtTime(volume, now + 0.015);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + duration);

    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start(now);
    osc.stop(now + duration + 0.02);
  }

  public playClick(): void {
    this.playTone(520, 0.08, 'triangle', 0.07, 0, 620);
  }

  public playUirapuruMotif(): void {
    // Stylized Amazonian flute/bird call motif
    const notes = [659.25, 783.99, 987.77, 880, 1046.5];
    notes.forEach((n, idx) => {
      this.playTone(n, 0.24, 'sine', 0.08, idx * 0.12);
    });
  }

  public playPageCollect(): void {
    this.playTone(523.25, 0.16, 'triangle', 0.11, 0);
    this.playTone(659.25, 0.18, 'triangle', 0.11, 0.08);
    this.playTone(783.99, 0.28, 'sine', 0.12, 0.16);
  }

  public playSplash(): void {
    this.playTone(220, 0.22, 'sine', 0.09, 0, 120);
    this.playTone(340, 0.14, 'triangle', 0.06, 0.05, 190);
  }

  public playStep(): void {
    this.playTone(150 + Math.random() * 35, 0.05, 'triangle', 0.035);
  }

  public playJump(): void {
    this.playTone(240, 0.14, 'sine', 0.07, 0, 440);
  }

  public playWrong(): void {
    this.playTone(220, 0.16, 'triangle', 0.09, 0, 175);
    this.playTone(170, 0.18, 'triangle', 0.08, 0.1, 145);
  }

  public playCorrect(): void {
    this.playTone(440, 0.15, 'triangle', 0.1, 0);
    this.playTone(554.37, 0.16, 'triangle', 0.1, 0.08);
    this.playTone(659.25, 0.26, 'sine', 0.12, 0.16);
  }

  public playCrystalTone(baseFreq: number, ratio: number): void {
    const freq = baseFreq * (0.75 + ratio * 0.5);
    this.playTone(freq, 0.36, 'sine', 0.11);
    this.playTone(freq * 1.5, 0.24, 'triangle', 0.04, 0.02);
  }

  public playGuardianAwaken(): void {
    const chord = [261.63, 329.63, 392.0, 523.25, 659.25, 783.99];
    chord.forEach((f, i) => {
      this.playTone(f, 0.55, 'triangle', 0.09, i * 0.08);
      this.playTone(f * 2, 0.45, 'sine', 0.04, i * 0.08 + 0.04);
    });
  }

  public playHeartAwaken(): void {
    const notes = [261.63, 329.63, 392.0, 493.88, 523.25, 659.25, 783.99, 1046.5];
    notes.forEach((f, i) => {
      this.playTone(f, 0.8, 'sine', 0.1, i * 0.1);
      this.playTone(f * 0.5, 0.7, 'triangle', 0.05, i * 0.1);
    });
  }

  public playSonicPulse(): void {
    // Punchy sci-fi/sonar shockwave blast
    this.playTone(190, 0.28, 'sawtooth', 0.12, 0, 520);
    this.playTone(95, 0.36, 'sine', 0.16, 0.02, 42);
    this.playTone(880, 0.22, 'triangle', 0.07, 0.04, 320);
  }

  public playTargetDisable(): void {
    // Crisp explosion + metallic powerdown
    this.playTone(140, 0.32, 'sawtooth', 0.14, 0, 45);
    this.playTone(440, 0.16, 'triangle', 0.1, 0.06, 660);
    this.playTone(660, 0.24, 'sine', 0.11, 0.14, 880);
  }

  public playCheckpoint(): void {
    const pitch = 1 + (Math.random() - 0.5) * 0.08;
    this.playTone(587.33 * pitch, 0.12, 'triangle', 0.11, 0);
    this.playTone(880 * pitch, 0.22, 'sine', 0.12, 0.07);
  }

  public playTurboBoost(): void {
    this.playTone(110, 0.22, 'sawtooth', 0.08, 0, 210);
    this.playTone(220, 0.18, 'triangle', 0.05, 0.02, 330);
  }

  public playHullHit(): void {
    this.playTone(135, 0.24, 'sawtooth', 0.16, 0, 52);
    this.playTone(85, 0.3, 'square', 0.11, 0.02, 38);
  }

  public playEnemyTelegraph(): void {
    this.playTone(340, 0.16, 'sawtooth', 0.06, 0, 520);
    this.playTone(460, 0.16, 'sawtooth', 0.07, 0.18, 680);
  }

  public playMissionPassed(): void {
    // Iconic triumphant GTA-inspired brass/chord cadence
    const chord = [261.63, 329.63, 392.0, 523.25];
    chord.forEach((f, i) => {
      this.playTone(f, 0.45, 'triangle', 0.1, i * 0.06);
    });
    this.playTone(587.33, 0.3, 'triangle', 0.11, 0.32);
    this.playTone(659.25, 0.75, 'sine', 0.13, 0.48);
    this.playTone(329.63, 0.75, 'triangle', 0.08, 0.48);
  }

  public playUpgrade(): void {
    this.playTone(392, 0.12, 'triangle', 0.1, 0);
    this.playTone(523.25, 0.14, 'triangle', 0.1, 0.08);
    this.playTone(783.99, 0.26, 'sine', 0.12, 0.16);
  }

  public playWildlifeWarn(kind: 'jacare' | 'sucuri' | 'jararaca'): void {
    if (kind === 'jacare') {
      // Deep low guttural caiman growl
      this.playTone(92, 0.34, 'sawtooth', 0.09, 0, 68);
      this.playTone(62, 0.36, 'triangle', 0.08, 0.04, 52);
    } else if (kind === 'sucuri') {
      // Low slithering rustle & coil warning
      this.playTone(170, 0.22, 'sawtooth', 0.07, 0, 125);
      this.playTone(310, 0.16, 'triangle', 0.05, 0.14, 210);
    } else {
      // Sharp pit-viper hiss/rattle
      this.playTone(1380, 0.06, 'sawtooth', 0.055, 0, 960);
      this.playTone(1520, 0.06, 'sawtooth', 0.055, 0.07, 1020);
      this.playTone(1340, 0.08, 'sawtooth', 0.05, 0.14, 880);
    }
  }

  public playAnimalStrike(): void {
    this.playTone(165, 0.22, 'sawtooth', 0.15, 0, 58);
    this.playTone(98, 0.26, 'square', 0.1, 0.02, 42);
  }

  public playGrappleTap(): void {
    this.playTone(310, 0.06, 'triangle', 0.09, 0, 440);
  }

  public playGrappleBreak(): void {
    this.playTone(440, 0.12, 'triangle', 0.11, 0, 660);
    this.playTone(660, 0.2, 'sine', 0.12, 0.07, 880);
  }

  public playFlashlightToggle(on: boolean): void {
    this.playTone(on ? 680 : 460, 0.055, 'triangle', 0.07, 0, on ? 880 : 320);
  }

  public playEat(): void {
    this.playTone(390, 0.09, 'sine', 0.08, 0, 510);
    this.playTone(510, 0.12, 'triangle', 0.08, 0.08, 620);
  }

  public playAntidote(): void {
    this.playTone(523.25, 0.14, 'sine', 0.09, 0, 659.25);
    this.playTone(783.99, 0.22, 'sine', 0.1, 0.1, 1046.5);
  }

  public playChestOpen(): void {
    const notes = [392, 523.25, 659.25, 783.99];
    notes.forEach((f, idx) => {
      this.playTone(f, 0.2, 'triangle', 0.1, idx * 0.06);
    });
  }

  public playFishCast(): void {
    // Crisp rod whip swoosh
    this.playTone(320, 0.12, 'triangle', 0.08, 0, 720);
    this.playTone(680, 0.16, 'sine', 0.07, 0.07, 260);
  }

  public playWaterPlop(heavy = false): void {
    const ctx = this.ensureContext();
    if (!ctx) return;
    // Hollow water droplet plop + filtered noise splash burst
    this.playTone(heavy ? 185 : 310, heavy ? 0.22 : 0.14, 'sine', heavy ? 0.14 : 0.09, 0, heavy ? 78 : 165);
    this.playTone(heavy ? 360 : 540, heavy ? 0.16 : 0.11, 'sine', heavy ? 0.1 : 0.07, 0.04, heavy ? 220 : 410);

    const dur = heavy ? 0.34 : 0.18;
    const bufferSize = Math.floor(ctx.sampleRate * dur);
    const buffer = ctx.createBuffer(1, bufferSize, ctx.sampleRate);
    const data = buffer.getChannelData(0);
    for (let i = 0; i < bufferSize; i++) {
      const env = 1 - i / bufferSize;
      data[i] = (Math.random() * 2 - 1) * env * env;
    }
    const src = ctx.createBufferSource();
    src.buffer = buffer;
    const filter = ctx.createBiquadFilter();
    filter.type = 'bandpass';
    filter.frequency.value = heavy ? 680 : 1050;
    filter.Q.value = 1.2;
    const gain = ctx.createGain();
    gain.gain.value = heavy ? 0.16 : 0.09;
    src.connect(filter);
    filter.connect(gain);
    gain.connect(ctx.destination);
    src.start();
  }

  public playReelTick(tension01: number): void {
    const pitch = 740 + Math.min(1, Math.max(0, tension01)) * 520;
    this.playTone(pitch, 0.032, 'square', 0.035, 0, pitch * 0.85);
  }

  public playLineCreak(tension01: number): void {
    const pitch = 290 + Math.min(1, Math.max(0, tension01)) * 310;
    this.playTone(pitch, 0.09, 'sawtooth', 0.055, 0, pitch * 1.12);
  }

  public playLineSnap(): void {
    this.playTone(980, 0.08, 'sawtooth', 0.14, 0, 140);
    this.playTone(210, 0.24, 'triangle', 0.11, 0.08, 120);
  }

  public playFishBite(): void {
    this.playWaterPlop(true);
    this.playTone(580, 0.09, 'triangle', 0.12, 0, 860);
    this.playTone(760, 0.12, 'sine', 0.12, 0.08, 980);
  }

  public playFishCatch(): void {
    const notes = [523.25, 659.25, 783.99, 1046.5];
    notes.forEach((f, idx) => {
      this.playTone(f, 0.18, 'triangle', 0.11, idx * 0.065);
    });
  }

  public playMacheteSlash(): void {
    this.playTone(520, 0.09, 'sawtooth', 0.11, 0, 140);
    this.playTone(260, 0.12, 'triangle', 0.09, 0.05, 95);
  }

  public playCoins(): void {
    this.playTone(987.77, 0.1, 'sine', 0.09, 0);
    this.playTone(1318.51, 0.18, 'sine', 0.1, 0.07);
  }

  public playForage(): void {
    this.playTone(440, 0.1, 'triangle', 0.08, 0, 560);
    this.playTone(620, 0.14, 'sine', 0.09, 0.07);
  }
}

export const amazonAudio = new AmazonAudioEngine();

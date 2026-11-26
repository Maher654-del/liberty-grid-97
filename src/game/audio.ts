export type RadioStationId = 'OFF' | 'HEAD_FM' | 'SYNDICATE' | 'HARBOR_WAVE';

export const RADIO_STATIONS: Array<{ id: RadioStationId; name: string; freq: string; genre: string }> = [
  { id: 'HEAD_FM', name: 'Head Radio', freq: '98.4 FM', genre: 'Retro Synth-Pop' },
  { id: 'SYNDICATE', name: 'Syndicate Beats', freq: '104.2 FM', genre: '90s Boom-Bap' },
  { id: 'HARBOR_WAVE', name: 'Harbor Wave', freq: '89.7 FM', genre: 'Night Drive' },
  { id: 'OFF', name: 'Radio Off', freq: '--', genre: 'City Ambience' },
];

class SoundEngine {
  private ctx: AudioContext | null = null;
  private muted = false;
  private engineOsc: OscillatorNode | null = null;
  private engineGain: GainNode | null = null;
  private sirenOsc: OscillatorNode | null = null;
  private sirenGain: GainNode | null = null;
  private radioTimer: number | null = null;
  private radioBeat = 0;
  public currentStation: RadioStationId = 'HEAD_FM';

  public init() {
    if (!this.ctx && typeof window !== 'undefined') {
      const AudioCtx = window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
      if (AudioCtx) {
        this.ctx = new AudioCtx();
      }
    }
    if (this.ctx && this.ctx.state === 'suspended') {
      this.ctx.resume().catch(() => {});
    }
  }

  public isMuted() {
    return this.muted;
  }

  public setMuted(val: boolean) {
    this.muted = val;
    if (val) {
      this.stopEngine();
      this.stopSiren();
      this.stopRadio();
    }
  }

  public cycleRadio(inVehicle: boolean): RadioStationId {
    const idx = RADIO_STATIONS.findIndex((s) => s.id === this.currentStation);
    const next = RADIO_STATIONS[(idx + 1) % RADIO_STATIONS.length];
    this.currentStation = next.id;
    this.stopRadio();
    if (inVehicle && !this.muted && this.currentStation !== 'OFF') {
      this.startRadio();
    }
    return this.currentStation;
  }

  public startRadio() {
    if (this.muted || this.currentStation === 'OFF' || this.radioTimer !== null) return;
    this.init();
    this.radioBeat = 0;
    const tempoMs = this.currentStation === 'SYNDICATE' ? 250 : this.currentStation === 'HEAD_FM' ? 210 : 280;
    this.radioTimer = window.setInterval(() => {
      if (this.muted || this.currentStation === 'OFF' || !this.ctx) return;
      this.playRadioStep(this.radioBeat++);
    }, tempoMs);
  }

  public stopRadio() {
    if (this.radioTimer !== null) {
      clearInterval(this.radioTimer);
      this.radioTimer = null;
    }
  }

  private playRadioStep(step: number) {
    if (!this.ctx || this.muted) return;
    const t = this.ctx.currentTime;

    // Bassline & chords per station
    const bassNotes =
      this.currentStation === 'HEAD_FM'
        ? [110, 110, 146.8, 130.8, 98, 98, 130.8, 146.8]
        : this.currentStation === 'SYNDICATE'
          ? [82.4, 0, 82.4, 98, 73.4, 0, 110, 98]
          : [98, 123.5, 146.8, 164.8, 130.8, 146.8, 123.5, 98];

    const note = bassNotes[step % bassNotes.length];
    if (note > 0) {
      const osc = this.ctx.createOscillator();
      const gain = this.ctx.createGain();
      osc.type = this.currentStation === 'SYNDICATE' ? 'triangle' : 'sawtooth';
      osc.frequency.setValueAtTime(note, t);
      gain.gain.setValueAtTime(0.032, t);
      gain.gain.exponentialRampToValueAtTime(0.001, t + 0.19);
      osc.connect(gain);
      gain.connect(this.ctx.destination);
      osc.start(t);
      osc.stop(t + 0.2);
    }

    // Crisp hi-hat / kick percussion
    if (step % 4 === 0) {
      const kick = this.ctx.createOscillator();
      const kg = this.ctx.createGain();
      kick.frequency.setValueAtTime(120, t);
      kick.frequency.exponentialRampToValueAtTime(38, t + 0.09);
      kg.gain.setValueAtTime(0.06, t);
      kg.gain.exponentialRampToValueAtTime(0.001, t + 0.1);
      kick.connect(kg);
      kg.connect(this.ctx.destination);
      kick.start(t);
      kick.stop(t + 0.11);
    } else if (step % 2 === 1 && this.currentStation !== 'HARBOR_WAVE') {
      const lead = this.ctx.createOscillator();
      const lg = this.ctx.createGain();
      lead.type = 'square';
      const melody = [440, 523.25, 587.3, 659.25, 523.25, 493.88];
      lead.frequency.setValueAtTime(melody[(step >> 1) % melody.length], t);
      lg.gain.setValueAtTime(0.015, t);
      lg.gain.exponentialRampToValueAtTime(0.001, t + 0.14);
      lead.connect(lg);
      lg.connect(this.ctx.destination);
      lead.start(t);
      lead.stop(t + 0.15);
    }
  }

  private engineSubOsc: OscillatorNode | null = null;
  private engineSubGain: GainNode | null = null;
  private lastPedalTickAt = 0;

  public updateEngine(active: boolean, speedRatio: number, profile: 'NORMAL' | 'SUPERCAR' | 'MUSCLE' | 'HEAVY' | 'BIKE_SPORT' | 'BIKE_CRUISER' | 'SCOOTER' | 'BICYCLE' | 'PLANE' = 'NORMAL') {
    if (this.muted || !active || !this.ctx) {
      this.stopEngine();
      return;
    }

    const r = Math.min(1, Math.abs(speedRatio));

    if (profile === 'BICYCLE') {
      this.stopEngine();
      // Only rhythmic soft mechanical pedal/chain ticks while pedaling
      const now = this.ctx.currentTime;
      if (r > 0.06) {
        const interval = Math.max(0.16, 0.44 - r * 0.28);
        if (now - this.lastPedalTickAt >= interval) {
          this.lastPedalTickAt = now;
          this.playPedalTick(r);
        }
      }
      return;
    }

    if (!this.engineOsc || !this.engineGain) {
      this.engineOsc = this.ctx.createOscillator();
      this.engineGain = this.ctx.createGain();
      this.engineOsc.type = 'sawtooth';
      this.engineGain.gain.value = 0.02;
      this.engineOsc.connect(this.engineGain);
      this.engineGain.connect(this.ctx.destination);
      this.engineOsc.start();
    }

    if (!this.engineSubOsc || !this.engineSubGain) {
      this.engineSubOsc = this.ctx.createOscillator();
      this.engineSubGain = this.ctx.createGain();
      this.engineSubOsc.type = 'triangle';
      this.engineSubGain.gain.value = 0;
      this.engineSubOsc.connect(this.engineSubGain);
      this.engineSubGain.connect(this.ctx.destination);
      this.engineSubOsc.start();
    }

    let baseFreq = 48;
    let spanFreq = 95;
    let baseGain = 0.016;
    let spanGain = 0.025;
    let subMult = 0.5;
    let subGain = 0.008;

    if (profile === 'SUPERCAR') {
      this.engineOsc.type = 'sawtooth';
      baseFreq = 92;
      spanFreq = 215;
      baseGain = 0.028;
      spanGain = 0.044;
      subMult = 1.5;
      subGain = 0.018;
    } else if (profile === 'MUSCLE') {
      this.engineOsc.type = 'sawtooth';
      baseFreq = 35;
      spanFreq = 78;
      baseGain = 0.026;
      spanGain = 0.036;
      subMult = 0.5;
      subGain = 0.026;
    } else if (profile === 'HEAVY') {
      this.engineOsc.type = 'triangle';
      baseFreq = 32;
      spanFreq = 56;
      baseGain = 0.022;
      spanGain = 0.024;
      subMult = 0.5;
      subGain = 0.02;
    } else if (profile === 'BIKE_SPORT') {
      this.engineOsc.type = 'sawtooth';
      baseFreq = 82;
      spanFreq = 185;
      baseGain = 0.02;
      spanGain = 0.032;
      subMult = 2.0;
      subGain = 0.01;
    } else if (profile === 'BIKE_CRUISER') {
      this.engineOsc.type = 'sawtooth';
      baseFreq = 38;
      spanFreq = 68;
      baseGain = 0.024;
      spanGain = 0.028;
      subMult = 0.5;
      subGain = 0.022;
    } else if (profile === 'SCOOTER') {
      this.engineOsc.type = 'triangle';
      baseFreq = 68;
      spanFreq = 95;
      baseGain = 0.012;
      spanGain = 0.018;
      subMult = 1.0;
      subGain = 0.004;
    } else if (profile === 'PLANE') {
      this.engineOsc.type = 'sawtooth';
      baseFreq = 64;
      spanFreq = 110;
      baseGain = 0.025;
      spanGain = 0.035;
      subMult = 0.5;
      subGain = 0.024;
    } else {
      this.engineOsc.type = 'sawtooth';
    }

    const freq = baseFreq + r * spanFreq;
    this.engineOsc.frequency.setTargetAtTime(freq, this.ctx.currentTime, 0.05);
    this.engineGain.gain.setTargetAtTime(baseGain + r * spanGain, this.ctx.currentTime, 0.05);
    this.engineSubOsc.frequency.setTargetAtTime(freq * subMult, this.ctx.currentTime, 0.05);
    this.engineSubGain.gain.setTargetAtTime(subGain * (0.6 + r * 0.6), this.ctx.currentTime, 0.05);
  }

  public playPedalTick(speedRatio = 0.5) {
    if (this.muted || !this.ctx) return;
    const t = this.ctx.currentTime;
    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();
    osc.type = 'triangle';
    osc.frequency.setValueAtTime(190 + speedRatio * 70, t);
    osc.frequency.exponentialRampToValueAtTime(95, t + 0.032);
    gain.gain.setValueAtTime(0.022, t);
    gain.gain.exponentialRampToValueAtTime(0.001, t + 0.035);
    osc.connect(gain);
    gain.connect(this.ctx.destination);
    osc.start(t);
    osc.stop(t + 0.04);
  }

  public playBicycleBell() {
    if (this.muted) return;
    this.init();
    if (!this.ctx) return;
    const t = this.ctx.currentTime;
    [1380, 1720].forEach((f, idx) => {
      if (!this.ctx) return;
      const osc = this.ctx.createOscillator();
      const gain = this.ctx.createGain();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(f, t + idx * 0.055);
      gain.gain.setValueAtTime(0.055, t + idx * 0.055);
      gain.gain.exponentialRampToValueAtTime(0.001, t + idx * 0.055 + 0.22);
      osc.connect(gain);
      gain.connect(this.ctx.destination);
      osc.start(t + idx * 0.055);
      osc.stop(t + idx * 0.055 + 0.23);
    });
  }

  public stopEngine() {
    if (this.engineOsc) {
      try {
        this.engineOsc.stop();
        this.engineOsc.disconnect();
      } catch {
        // ignore
      }
      this.engineOsc = null;
      this.engineGain = null;
    }
    if (this.engineSubOsc) {
      try {
        this.engineSubOsc.stop();
        this.engineSubOsc.disconnect();
      } catch {
        // ignore
      }
      this.engineSubOsc = null;
      this.engineSubGain = null;
    }
  }

  public updateSiren(active: boolean, timeSec: number) {
    if (this.muted || !active || !this.ctx) {
      this.stopSiren();
      return;
    }
    if (!this.sirenOsc || !this.sirenGain) {
      this.sirenOsc = this.ctx.createOscillator();
      this.sirenGain = this.ctx.createGain();
      this.sirenOsc.type = 'triangle';
      this.sirenGain.gain.value = 0.025;
      this.sirenOsc.connect(this.sirenGain);
      this.sirenGain.connect(this.ctx.destination);
      this.sirenOsc.start();
    }
    const freq = 620 + Math.sin(timeSec * 6.5) * 210;
    this.sirenOsc.frequency.setTargetAtTime(freq, this.ctx.currentTime, 0.03);
  }

  public stopSiren() {
    if (this.sirenOsc) {
      try {
        this.sirenOsc.stop();
        this.sirenOsc.disconnect();
      } catch {
        // ignore
      }
      this.sirenOsc = null;
      this.sirenGain = null;
    }
  }

  public playShot(kind: 'FISTS' | 'PISTOL' | 'UZI' | 'SHOTGUN') {
    if (this.muted) return;
    this.init();
    if (!this.ctx) return;
    const t = this.ctx.currentTime;
    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();
    if (kind === 'FISTS') {
      osc.type = 'triangle';
      osc.frequency.setValueAtTime(160, t);
      osc.frequency.exponentialRampToValueAtTime(55, t + 0.08);
      gain.gain.setValueAtTime(0.08, t);
      gain.gain.exponentialRampToValueAtTime(0.001, t + 0.09);
      osc.connect(gain);
      gain.connect(this.ctx.destination);
      osc.start(t);
      osc.stop(t + 0.1);
      return;
    }
    osc.type = kind === 'SHOTGUN' ? 'sawtooth' : 'square';
    const startF = kind === 'UZI' ? 520 : kind === 'SHOTGUN' ? 240 : 410;
    const dur = kind === 'SHOTGUN' ? 0.18 : 0.09;
    osc.frequency.setValueAtTime(startF, t);
    osc.frequency.exponentialRampToValueAtTime(65, t + dur);
    gain.gain.setValueAtTime(kind === 'SHOTGUN' ? 0.12 : 0.075, t);
    gain.gain.exponentialRampToValueAtTime(0.001, t + dur);
    osc.connect(gain);
    gain.connect(this.ctx.destination);
    osc.start(t);
    osc.stop(t + dur + 0.01);
  }

  public playHorn(pitch = 320) {
    if (this.muted) return;
    this.init();
    if (!this.ctx) return;
    const t = this.ctx.currentTime;
    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();
    osc.type = 'sawtooth';
    osc.frequency.setValueAtTime(pitch, t);
    gain.gain.setValueAtTime(0.045, t);
    gain.gain.exponentialRampToValueAtTime(0.001, t + 0.22);
    osc.connect(gain);
    gain.connect(this.ctx.destination);
    osc.start(t);
    osc.stop(t + 0.24);
  }

  public playCrash() {
    if (this.muted) return;
    this.init();
    if (!this.ctx) return;
    const t = this.ctx.currentTime;
    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();
    osc.type = 'sawtooth';
    osc.frequency.setValueAtTime(140, t);
    osc.frequency.exponentialRampToValueAtTime(34, t + 0.18);
    gain.gain.setValueAtTime(0.11, t);
    gain.gain.exponentialRampToValueAtTime(0.001, t + 0.19);
    osc.connect(gain);
    gain.connect(this.ctx.destination);
    osc.start(t);
    osc.stop(t + 0.2);
  }

  public playExplosion() {
    if (this.muted) return;
    this.init();
    if (!this.ctx) return;
    const t = this.ctx.currentTime;
    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();
    osc.type = 'sawtooth';
    osc.frequency.setValueAtTime(95, t);
    osc.frequency.exponentialRampToValueAtTime(22, t + 0.55);
    gain.gain.setValueAtTime(0.18, t);
    gain.gain.exponentialRampToValueAtTime(0.001, t + 0.58);
    osc.connect(gain);
    gain.connect(this.ctx.destination);
    osc.start(t);
    osc.stop(t + 0.6);
  }

  public playCash() {
    if (this.muted) return;
    this.init();
    if (!this.ctx) return;
    const t = this.ctx.currentTime;
    [587.3, 880].forEach((f, i) => {
      if (!this.ctx) return;
      const osc = this.ctx.createOscillator();
      const gain = this.ctx.createGain();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(f, t + i * 0.07);
      gain.gain.setValueAtTime(0.07, t + i * 0.07);
      gain.gain.exponentialRampToValueAtTime(0.001, t + i * 0.07 + 0.14);
      osc.connect(gain);
      gain.connect(this.ctx.destination);
      osc.start(t + i * 0.07);
      osc.stop(t + i * 0.07 + 0.15);
    });
  }

  public playPhoneRing() {
    if (this.muted) return;
    this.init();
    if (!this.ctx) return;
    const t = this.ctx.currentTime;
    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();
    osc.type = 'square';
    osc.frequency.setValueAtTime(780, t);
    osc.frequency.setValueAtTime(960, t + 0.06);
    gain.gain.setValueAtTime(0.035, t);
    gain.gain.exponentialRampToValueAtTime(0.001, t + 0.18);
    osc.connect(gain);
    gain.connect(this.ctx.destination);
    osc.start(t);
    osc.stop(t + 0.2);
  }

  public playMissionComplete() {
    if (this.muted) return;
    this.init();
    if (!this.ctx) return;
    const t = this.ctx.currentTime;
    [523.25, 659.25, 783.99, 1046.5].forEach((f, idx) => {
      if (!this.ctx) return;
      const osc = this.ctx.createOscillator();
      const gain = this.ctx.createGain();
      osc.type = 'triangle';
      osc.frequency.setValueAtTime(f, t + idx * 0.11);
      gain.gain.setValueAtTime(0.09, t + idx * 0.11);
      gain.gain.exponentialRampToValueAtTime(0.001, t + idx * 0.11 + 0.25);
      osc.connect(gain);
      gain.connect(this.ctx.destination);
      osc.start(t + idx * 0.11);
      osc.stop(t + idx * 0.11 + 0.26);
    });
  }

  public playSplash() {
    if (this.muted) return;
    this.init();
    if (!this.ctx) return;
    const t = this.ctx.currentTime;
    const bufSize = Math.floor(this.ctx.sampleRate * 0.22);
    const buf = this.ctx.createBuffer(1, bufSize, this.ctx.sampleRate);
    const data = buf.getChannelData(0);
    for (let i = 0; i < bufSize; i++) {
      data[i] = (Math.random() * 2 - 1) * Math.exp(-i / (bufSize * 0.4));
    }
    const src = this.ctx.createBufferSource();
    src.buffer = buf;
    const filter = this.ctx.createBiquadFilter();
    filter.type = 'bandpass';
    filter.frequency.setValueAtTime(620, t);
    filter.Q.setValueAtTime(1.2, t);
    const gain = this.ctx.createGain();
    gain.gain.setValueAtTime(0.14, t);
    gain.gain.exponentialRampToValueAtTime(0.001, t + 0.22);
    src.connect(filter);
    filter.connect(gain);
    gain.connect(this.ctx.destination);
    src.start(t);
  }

  public playDoorChime() {
    if (this.muted) return;
    this.init();
    if (!this.ctx) return;
    const t = this.ctx.currentTime;
    [659.25, 987.77].forEach((f, idx) => {
      if (!this.ctx) return;
      const osc = this.ctx.createOscillator();
      const gain = this.ctx.createGain();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(f, t + idx * 0.08);
      gain.gain.setValueAtTime(0.06, t + idx * 0.08);
      gain.gain.exponentialRampToValueAtTime(0.001, t + idx * 0.08 + 0.2);
      osc.connect(gain);
      gain.connect(this.ctx.destination);
      osc.start(t + idx * 0.08);
      osc.stop(t + idx * 0.08 + 0.21);
    });
  }

  public playHeal() {
    if (this.muted) return;
    this.init();
    if (!this.ctx) return;
    const t = this.ctx.currentTime;
    [440, 554.37, 659.25].forEach((f, idx) => {
      if (!this.ctx) return;
      const osc = this.ctx.createOscillator();
      const gain = this.ctx.createGain();
      osc.type = 'triangle';
      osc.frequency.setValueAtTime(f, t + idx * 0.07);
      gain.gain.setValueAtTime(0.065, t + idx * 0.07);
      gain.gain.exponentialRampToValueAtTime(0.001, t + idx * 0.07 + 0.18);
      osc.connect(gain);
      gain.connect(this.ctx.destination);
      osc.start(t + idx * 0.07);
      osc.stop(t + idx * 0.07 + 0.19);
    });
  }

  public playSuperImpact() {
    if (this.muted) return;
    this.init();
    if (!this.ctx) return;
    const t = this.ctx.currentTime;
    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();
    osc.type = 'sawtooth';
    osc.frequency.setValueAtTime(165, t);
    osc.frequency.exponentialRampToValueAtTime(32, t + 0.28);
    gain.gain.setValueAtTime(0.16, t);
    gain.gain.exponentialRampToValueAtTime(0.001, t + 0.3);
    osc.connect(gain);
    gain.connect(this.ctx.destination);
    osc.start(t);
    osc.stop(t + 0.32);
  }

  public playRepulsorBeam() {
    if (this.muted) return;
    this.init();
    if (!this.ctx) return;
    const t = this.ctx.currentTime;
    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();
    osc.type = 'sawtooth';
    osc.frequency.setValueAtTime(880, t);
    osc.frequency.exponentialRampToValueAtTime(210, t + 0.25);
    gain.gain.setValueAtTime(0.11, t);
    gain.gain.exponentialRampToValueAtTime(0.001, t + 0.26);
    osc.connect(gain);
    gain.connect(this.ctx.destination);
    osc.start(t);
    osc.stop(t + 0.28);
  }

  public playLightningThunder() {
    if (this.muted) return;
    this.init();
    if (!this.ctx) return;
    const t = this.ctx.currentTime;
    const bufSize = Math.floor(this.ctx.sampleRate * 0.42);
    const buf = this.ctx.createBuffer(1, bufSize, this.ctx.sampleRate);
    const data = buf.getChannelData(0);
    for (let i = 0; i < bufSize; i++) {
      data[i] = (Math.random() * 2 - 1) * Math.exp(-i / (bufSize * 0.32));
    }
    const src = this.ctx.createBufferSource();
    src.buffer = buf;
    const filter = this.ctx.createBiquadFilter();
    filter.type = 'lowpass';
    filter.frequency.setValueAtTime(980, t);
    const gain = this.ctx.createGain();
    gain.gain.setValueAtTime(0.22, t);
    gain.gain.exponentialRampToValueAtTime(0.001, t + 0.42);
    src.connect(filter);
    filter.connect(gain);
    gain.connect(this.ctx.destination);
    src.start(t);
  }

  public playCricketBatHit() {
    if (this.muted) return;
    this.init();
    if (!this.ctx) return;
    const t = this.ctx.currentTime;
    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();
    osc.type = 'triangle';
    osc.frequency.setValueAtTime(620, t);
    osc.frequency.exponentialRampToValueAtTime(160, t + 0.09);
    gain.gain.setValueAtTime(0.16, t);
    gain.gain.exponentialRampToValueAtTime(0.001, t + 0.1);
    osc.connect(gain);
    gain.connect(this.ctx.destination);
    osc.start(t);
    osc.stop(t + 0.11);
  }

  public playGolfSwing() {
    if (this.muted) return;
    this.init();
    if (!this.ctx) return;
    const t = this.ctx.currentTime;
    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(920, t);
    osc.frequency.exponentialRampToValueAtTime(240, t + 0.075);
    gain.gain.setValueAtTime(0.14, t);
    gain.gain.exponentialRampToValueAtTime(0.001, t + 0.085);
    osc.connect(gain);
    gain.connect(this.ctx.destination);
    osc.start(t);
    osc.stop(t + 0.09);
  }
  public playBirdChirp(species: 'PIGEON' | 'SEAGULL' | 'EAGLE' = 'PIGEON') {
    if (this.muted || !this.ctx) return;
    const t = this.ctx.currentTime;
    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();
    if (species === 'EAGLE') {
      osc.type = 'sawtooth';
      osc.frequency.setValueAtTime(1900, t);
      osc.frequency.exponentialRampToValueAtTime(1150, t + 0.34);
      gain.gain.setValueAtTime(0.035, t);
      gain.gain.exponentialRampToValueAtTime(0.001, t + 0.35);
      osc.connect(gain);
      gain.connect(this.ctx.destination);
      osc.start(t);
      osc.stop(t + 0.36);
    } else if (species === 'SEAGULL') {
      osc.type = 'triangle';
      osc.frequency.setValueAtTime(1450, t);
      osc.frequency.linearRampToValueAtTime(1750, t + 0.08);
      osc.frequency.exponentialRampToValueAtTime(980, t + 0.24);
      gain.gain.setValueAtTime(0.032, t);
      gain.gain.exponentialRampToValueAtTime(0.001, t + 0.25);
      osc.connect(gain);
      gain.connect(this.ctx.destination);
      osc.start(t);
      osc.stop(t + 0.26);
    } else {
      osc.type = 'sine';
      osc.frequency.setValueAtTime(2200, t);
      osc.frequency.exponentialRampToValueAtTime(2800, t + 0.06);
      osc.frequency.exponentialRampToValueAtTime(1850, t + 0.13);
      gain.gain.setValueAtTime(0.028, t);
      gain.gain.exponentialRampToValueAtTime(0.001, t + 0.14);
      osc.connect(gain);
      gain.connect(this.ctx.destination);
      osc.start(t);
      osc.stop(t + 0.15);
    }
  }

  public playAnimalSound(
    kind: 'LION' | 'ELEPHANT' | 'MONKEY' | 'ZEBRA' | 'GIRAFFE' | 'TIGER' | 'BEAR' | 'SNAKE' | 'DOG' | 'CAT' | 'HORSE' | 'COW' | 'GOAT'
  ) {
    if (this.muted || !this.ctx) return;
    const t = this.ctx.currentTime;

    if (kind === 'LION' || kind === 'TIGER' || kind === 'BEAR') {
      const osc = this.ctx.createOscillator();
      const gain = this.ctx.createGain();
      osc.type = 'sawtooth';
      const f0 = kind === 'LION' ? 115 : kind === 'TIGER' ? 130 : 95;
      osc.frequency.setValueAtTime(f0, t);
      osc.frequency.linearRampToValueAtTime(f0 * 1.25, t + 0.14);
      osc.frequency.exponentialRampToValueAtTime(f0 * 0.55, t + 0.52);
      gain.gain.setValueAtTime(0.08, t);
      gain.gain.exponentialRampToValueAtTime(0.001, t + 0.55);
      osc.connect(gain);
      gain.connect(this.ctx.destination);
      osc.start(t);
      osc.stop(t + 0.56);
    } else if (kind === 'ELEPHANT') {
      const osc = this.ctx.createOscillator();
      const gain = this.ctx.createGain();
      osc.type = 'sawtooth';
      osc.frequency.setValueAtTime(280, t);
      osc.frequency.exponentialRampToValueAtTime(620, t + 0.18);
      osc.frequency.exponentialRampToValueAtTime(340, t + 0.52);
      gain.gain.setValueAtTime(0.075, t);
      gain.gain.exponentialRampToValueAtTime(0.001, t + 0.54);
      osc.connect(gain);
      gain.connect(this.ctx.destination);
      osc.start(t);
      osc.stop(t + 0.55);
    } else if (kind === 'MONKEY') {
      [0, 0.1, 0.2].forEach((off) => {
        if (!this.ctx) return;
        const osc = this.ctx.createOscillator();
        const gain = this.ctx.createGain();
        osc.type = 'sine';
        osc.frequency.setValueAtTime(750, t + off);
        osc.frequency.exponentialRampToValueAtTime(1250, t + off + 0.06);
        gain.gain.setValueAtTime(0.04, t + off);
        gain.gain.exponentialRampToValueAtTime(0.001, t + off + 0.08);
        osc.connect(gain);
        gain.connect(this.ctx.destination);
        osc.start(t + off);
        osc.stop(t + off + 0.09);
      });
    } else if (kind === 'DOG') {
      [0, 0.15].forEach((off) => {
        if (!this.ctx) return;
        const osc = this.ctx.createOscillator();
        const gain = this.ctx.createGain();
        osc.type = 'triangle';
        osc.frequency.setValueAtTime(360, t + off);
        osc.frequency.exponentialRampToValueAtTime(175, t + off + 0.09);
        gain.gain.setValueAtTime(0.075, t + off);
        gain.gain.exponentialRampToValueAtTime(0.001, t + off + 0.1);
        osc.connect(gain);
        gain.connect(this.ctx.destination);
        osc.start(t + off);
        osc.stop(t + off + 0.11);
      });
    } else if (kind === 'CAT') {
      const osc = this.ctx.createOscillator();
      const gain = this.ctx.createGain();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(640, t);
      osc.frequency.linearRampToValueAtTime(860, t + 0.1);
      osc.frequency.exponentialRampToValueAtTime(520, t + 0.26);
      gain.gain.setValueAtTime(0.055, t);
      gain.gain.exponentialRampToValueAtTime(0.001, t + 0.28);
      osc.connect(gain);
      gain.connect(this.ctx.destination);
      osc.start(t);
      osc.stop(t + 0.29);
    } else if (kind === 'HORSE' || kind === 'ZEBRA') {
      const osc = this.ctx.createOscillator();
      const gain = this.ctx.createGain();
      osc.type = 'sawtooth';
      osc.frequency.setValueAtTime(520, t);
      osc.frequency.exponentialRampToValueAtTime(240, t + 0.34);
      gain.gain.setValueAtTime(0.055, t);
      gain.gain.exponentialRampToValueAtTime(0.001, t + 0.35);
      osc.connect(gain);
      gain.connect(this.ctx.destination);
      osc.start(t);
      osc.stop(t + 0.36);
    } else if (kind === 'COW' || kind === 'GOAT') {
      const osc = this.ctx.createOscillator();
      const gain = this.ctx.createGain();
      osc.type = 'sawtooth';
      const base = kind === 'COW' ? 145 : 320;
      osc.frequency.setValueAtTime(base, t);
      osc.frequency.linearRampToValueAtTime(base * 0.85, t + 0.38);
      gain.gain.setValueAtTime(0.05, t);
      gain.gain.exponentialRampToValueAtTime(0.001, t + 0.4);
      osc.connect(gain);
      gain.connect(this.ctx.destination);
      osc.start(t);
      osc.stop(t + 0.42);
    } else if (kind === 'SNAKE') {
      const bufSize = Math.floor(this.ctx.sampleRate * 0.25);
      const buf = this.ctx.createBuffer(1, bufSize, this.ctx.sampleRate);
      const data = buf.getChannelData(0);
      for (let i = 0; i < bufSize; i++) data[i] = (Math.random() * 2 - 1) * (1 - i / bufSize);
      const src = this.ctx.createBufferSource();
      src.buffer = buf;
      const filter = this.ctx.createBiquadFilter();
      filter.type = 'highpass';
      filter.frequency.setValueAtTime(3200, t);
      const gain = this.ctx.createGain();
      gain.gain.setValueAtTime(0.045, t);
      gain.gain.exponentialRampToValueAtTime(0.001, t + 0.25);
      src.connect(filter);
      filter.connect(gain);
      gain.connect(this.ctx.destination);
      src.start(t);
    }
  }

  public playJetFlyby() {
    if (this.muted || !this.ctx) return;
    const t = this.ctx.currentTime;
    const bufSize = Math.floor(this.ctx.sampleRate * 0.55);
    const buf = this.ctx.createBuffer(1, bufSize, this.ctx.sampleRate);
    const data = buf.getChannelData(0);
    for (let i = 0; i < bufSize; i++) {
      const env = Math.sin((i / bufSize) * Math.PI);
      data[i] = (Math.random() * 2 - 1) * env;
    }
    const src = this.ctx.createBufferSource();
    src.buffer = buf;
    const filter = this.ctx.createBiquadFilter();
    filter.type = 'bandpass';
    filter.frequency.setValueAtTime(360, t);
    filter.frequency.exponentialRampToValueAtTime(180, t + 0.55);
    const gain = this.ctx.createGain();
    gain.gain.setValueAtTime(0.035, t);
    src.connect(filter);
    filter.connect(gain);
    gain.connect(this.ctx.destination);
    src.start(t);
  }
}

export const soundEngine = new SoundEngine();

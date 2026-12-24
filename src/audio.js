// Procedural Web Audio API cartoon sound synthesizer — zero external assets required

class SoundEngine {
  constructor() {
    this.ctx = null;
    this.muted = false;
    this.noiseBuffer = null;
  }

  init() {
    if (!this.ctx) {
      const AudioCtx = window.AudioContext || window.webkitAudioContext;
      if (!AudioCtx) return;
      this.ctx = new AudioCtx();
      this._createNoiseBuffer();
    }
    if (this.ctx && this.ctx.state === 'suspended') {
      this.ctx.resume().catch(() => {});
    }
  }

  _createNoiseBuffer() {
    const sampleRate = this.ctx.sampleRate;
    const length = sampleRate * 1.5;
    const buffer = this.ctx.createBuffer(1, length, sampleRate);
    const data = buffer.getChannelData(0);
    for (let i = 0; i < length; i++) {
      data[i] = Math.random() * 2 - 1;
    }
    this.noiseBuffer = buffer;
  }

  toggleMute() {
    this.muted = !this.muted;
    return this.muted;
  }

  _canPlay() {
    if (this.muted) return false;
    this.init();
    return Boolean(this.ctx);
  }

  footstep(sprint = false) {
    if (!this._canPlay()) return;
    const t = this.ctx.currentTime;
    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();
    osc.type = 'triangle';
    const base = sprint ? 140 : 115;
    osc.frequency.setValueAtTime(base + Math.random() * 30, t);
    osc.frequency.exponentialRampToValueAtTime(48, t + 0.045);
    gain.gain.setValueAtTime(0.06, t);
    gain.gain.exponentialRampToValueAtTime(0.001, t + 0.05);
    osc.connect(gain).connect(this.ctx.destination);
    osc.start(t);
    osc.stop(t + 0.055);
  }

  jump() {
    if (!this._canPlay()) return;
    const t = this.ctx.currentTime;
    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(240, t);
    osc.frequency.exponentialRampToValueAtTime(560, t + 0.13);
    gain.gain.setValueAtTime(0.14, t);
    gain.gain.exponentialRampToValueAtTime(0.001, t + 0.15);
    osc.connect(gain).connect(this.ctx.destination);
    osc.start(t);
    osc.stop(t + 0.16);
  }

  bonk() {
    if (!this._canPlay()) return;
    const t = this.ctx.currentTime;
    // Hollow cartoon bonk + metallic ring
    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();
    osc.type = 'triangle';
    osc.frequency.setValueAtTime(520, t);
    osc.frequency.exponentialRampToValueAtTime(110, t + 0.18);
    gain.gain.setValueAtTime(0.28, t);
    gain.gain.exponentialRampToValueAtTime(0.001, t + 0.22);
    osc.connect(gain).connect(this.ctx.destination);
    osc.start(t);
    osc.stop(t + 0.24);

    const ring = this.ctx.createOscillator();
    const rGain = this.ctx.createGain();
    ring.type = 'sine';
    ring.frequency.setValueAtTime(920, t);
    ring.frequency.exponentialRampToValueAtTime(640, t + 0.16);
    rGain.gain.setValueAtTime(0.12, t);
    rGain.gain.exponentialRampToValueAtTime(0.001, t + 0.18);
    ring.connect(rGain).connect(this.ctx.destination);
    ring.start(t);
    ring.stop(t + 0.19);
  }

  launch() {
    if (!this._canPlay()) return;
    const t = this.ctx.currentTime;
    // Cartoon spring + slide whistle up
    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(220, t);
    osc.frequency.exponentialRampToValueAtTime(1180, t + 0.34);
    gain.gain.setValueAtTime(0.18, t);
    gain.gain.exponentialRampToValueAtTime(0.001, t + 0.38);
    osc.connect(gain).connect(this.ctx.destination);
    osc.start(t);
    osc.stop(t + 0.4);
  }

  fallWhistle() {
    if (!this._canPlay()) return;
    const t = this.ctx.currentTime;
    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(840, t);
    osc.frequency.exponentialRampToValueAtTime(180, t + 0.45);
    gain.gain.setValueAtTime(0.15, t);
    gain.gain.exponentialRampToValueAtTime(0.001, t + 0.48);
    osc.connect(gain).connect(this.ctx.destination);
    osc.start(t);
    osc.stop(t + 0.5);
  }

  waterJet() {
    if (!this._canPlay() || !this.noiseBuffer) return;
    const t = this.ctx.currentTime;
    const src = this.ctx.createBufferSource();
    src.buffer = this.noiseBuffer;
    const filter = this.ctx.createBiquadFilter();
    filter.type = 'bandpass';
    filter.frequency.setValueAtTime(1500, t);
    filter.Q.value = 1.2;
    const gain = this.ctx.createGain();
    gain.gain.setValueAtTime(0.01, t);
    gain.gain.linearRampToValueAtTime(0.22, t + 0.05);
    gain.gain.exponentialRampToValueAtTime(0.001, t + 0.65);
    src.connect(filter).connect(gain).connect(this.ctx.destination);
    src.start(t);
    src.stop(t + 0.7);
  }

  steamPop() {
    if (!this._canPlay()) return;
    this.bonk();
    this.waterJet();
  }

  honk() {
    if (!this._canPlay()) return;
    const t = this.ctx.currentTime;
    [340, 425].forEach((freq) => {
      const osc = this.ctx.createOscillator();
      const gain = this.ctx.createGain();
      osc.type = 'sawtooth';
      osc.frequency.setValueAtTime(freq, t);
      const filter = this.ctx.createBiquadFilter();
      filter.type = 'lowpass';
      filter.frequency.value = 1200;
      gain.gain.setValueAtTime(0.1, t);
      gain.gain.setValueAtTime(0.1, t + 0.14);
      gain.gain.linearRampToValueAtTime(0.001, t + 0.17);
      gain.gain.setValueAtTime(0.11, t + 0.21);
      gain.gain.setValueAtTime(0.11, t + 0.42);
      gain.gain.exponentialRampToValueAtTime(0.001, t + 0.48);
      osc.connect(filter).connect(gain).connect(this.ctx.destination);
      osc.start(t);
      osc.stop(t + 0.5);
    });
  }

  treeCrack() {
    if (!this._canPlay()) return;
    const t = this.ctx.currentTime;
    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();
    osc.type = 'sawtooth';
    osc.frequency.setValueAtTime(190, t);
    osc.frequency.exponentialRampToValueAtTime(60, t + 0.22);
    gain.gain.setValueAtTime(0.2, t);
    gain.gain.exponentialRampToValueAtTime(0.001, t + 0.25);
    osc.connect(gain).connect(this.ctx.destination);
    osc.start(t);
    osc.stop(t + 0.26);
  }

  trollBuzz() {
    if (!this._canPlay()) return;
    const t = this.ctx.currentTime;
    const notes = [330, 311, 293, 240];
    notes.forEach((freq, i) => {
      const osc = this.ctx.createOscillator();
      const gain = this.ctx.createGain();
      osc.type = 'sawtooth';
      osc.frequency.setValueAtTime(freq, t + i * 0.11);
      const filter = this.ctx.createBiquadFilter();
      filter.type = 'lowpass';
      filter.frequency.value = 900;
      gain.gain.setValueAtTime(0.09, t + i * 0.11);
      gain.gain.exponentialRampToValueAtTime(0.001, t + i * 0.11 + 0.12);
      osc.connect(filter).connect(gain).connect(this.ctx.destination);
      osc.start(t + i * 0.11);
      osc.stop(t + i * 0.11 + 0.13);
    });
  }

  checkpoint() {
    if (!this._canPlay()) return;
    const t = this.ctx.currentTime;
    const notes = [523.25, 659.25, 783.99, 1046.5];
    notes.forEach((freq, i) => {
      const osc = this.ctx.createOscillator();
      const gain = this.ctx.createGain();
      osc.type = 'triangle';
      osc.frequency.setValueAtTime(freq, t + i * 0.065);
      gain.gain.setValueAtTime(0.14, t + i * 0.065);
      gain.gain.exponentialRampToValueAtTime(0.001, t + i * 0.065 + 0.22);
      osc.connect(gain).connect(this.ctx.destination);
      osc.start(t + i * 0.065);
      osc.stop(t + i * 0.065 + 0.24);
    });
  }

  pigeonSquawk() {
    if (!this._canPlay()) return;
    const t = this.ctx.currentTime;
    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();
    osc.type = 'triangle';
    osc.frequency.setValueAtTime(920, t);
    osc.frequency.linearRampToValueAtTime(1320, t + 0.06);
    osc.frequency.linearRampToValueAtTime(760, t + 0.14);
    gain.gain.setValueAtTime(0.1, t);
    gain.gain.exponentialRampToValueAtTime(0.001, t + 0.16);
    osc.connect(gain).connect(this.ctx.destination);
    osc.start(t);
    osc.stop(t + 0.17);
  }

  victory() {
    if (!this._canPlay()) return;
    const t = this.ctx.currentTime;
    const melody = [
      { f: 523.25, d: 0.0 },
      { f: 659.25, d: 0.09 },
      { f: 783.99, d: 0.18 },
      { f: 1046.5, d: 0.28 },
      { f: 783.99, d: 0.42 },
      { f: 1046.5, d: 0.52 },
    ];
    melody.forEach(({ f, d }) => {
      const osc = this.ctx.createOscillator();
      const gain = this.ctx.createGain();
      osc.type = 'triangle';
      osc.frequency.setValueAtTime(f, t + d);
      gain.gain.setValueAtTime(0.16, t + d);
      gain.gain.exponentialRampToValueAtTime(0.001, t + d + 0.28);
      osc.connect(gain).connect(this.ctx.destination);
      osc.start(t + d);
      osc.stop(t + d + 0.3);
    });
  }
}

export const sfx = new SoundEngine();


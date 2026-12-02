// audio.js — all sound is WebAudio oscillators and filtered noise: no audio
// files, no network. Plant, water, harvest and coin blips plus a soft
// night-market hum. Audio starts only after the first user gesture.

const SoundBox = {
  ctx: null,
  muted: false,
  ambientNodes: null,

  ensure() {
    if (!this.ctx) {
      try {
        const AC = window.AudioContext || window.webkitAudioContext;
        this.ctx = new AC();
      } catch (e) { this.ctx = null; }
    }
    if (this.ctx && this.ctx.state === 'suspended') this.ctx.resume();
    return this.ctx;
  },

  tone(freq, dur, type, vol, slideTo) {
    if (this.muted) return;
    const ctx = this.ensure();
    if (!ctx) return;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = type || 'sine';
    osc.frequency.setValueAtTime(freq, ctx.currentTime);
    if (slideTo) osc.frequency.exponentialRampToValueAtTime(slideTo, ctx.currentTime + dur);
    gain.gain.setValueAtTime(vol || 0.12, ctx.currentTime);
    gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + dur);
    osc.connect(gain); gain.connect(ctx.destination);
    osc.start(); osc.stop(ctx.currentTime + dur);
  },

  plant() { this.tone(320, 0.12, 'triangle', 0.14, 520); },
  water() {
    if (this.muted) return;
    const ctx = this.ensure(); if (!ctx) return;
    const len = ctx.sampleRate * 0.35;
    const buf = ctx.createBuffer(1, len, ctx.sampleRate);
    const data = buf.getChannelData(0);
    for (let i = 0; i < len; i++) data[i] = (Math.random() * 2 - 1) * (1 - i / len) * 0.25;
    const src = ctx.createBufferSource(); src.buffer = buf;
    const filt = ctx.createBiquadFilter(); filt.type = 'lowpass'; filt.frequency.value = 1200;
    src.connect(filt); filt.connect(ctx.destination); src.start();
  },
  harvest() { this.tone(660, 0.1, 'triangle', 0.14); this.tone(880, 0.16, 'triangle', 0.12); },
  coin() { this.tone(988, 0.09, 'sine', 0.12); setTimeout(() => this.tone(1319, 0.14, 'sine', 0.1), 70); },
  error() { this.tone(180, 0.15, 'square', 0.06, 120); },
  crow() { this.tone(700, 0.1, 'sawtooth', 0.05, 300); },
  click() { this.tone(500, 0.05, 'triangle', 0.08); },

  startAmbient() {
    if (this.muted || this.ambientNodes) return;
    const ctx = this.ensure(); if (!ctx) return;
    const osc = ctx.createOscillator(); osc.type = 'sine'; osc.frequency.value = 110;
    const osc2 = ctx.createOscillator(); osc2.type = 'sine'; osc2.frequency.value = 165;
    const gain = ctx.createGain(); gain.gain.value = 0.02;
    const lfo = ctx.createOscillator(); lfo.frequency.value = 0.15;
    const lfoGain = ctx.createGain(); lfoGain.gain.value = 0.008;
    lfo.connect(lfoGain); lfoGain.connect(gain.gain);
    osc.connect(gain); osc2.connect(gain); gain.connect(ctx.destination);
    osc.start(); osc2.start(); lfo.start();
    this.ambientNodes = { osc, osc2, lfo, gain };
  },

  toggleMute() {
    this.muted = !this.muted;
    if (this.ambientNodes) this.ambientNodes.gain.gain.value = this.muted ? 0 : 0.02;
    return this.muted;
  },
};

export class AmbientAudioEngine {
  constructor() {
    this.ctx = null;
    this.masterGain = null;
    this.activeNodes = [];
    this.volume = 0.4;
    this.preset = "rain";
    this.isPlaying = false;
  }

  ensureContext() {
    if (!this.ctx) {
      const AudioCtx = window.AudioContext || window.webkitAudioContext;
      if (!AudioCtx) {
        return null;
      }
      this.ctx = new AudioCtx();
      this.masterGain = this.ctx.createGain();
      this.masterGain.gain.value = this.volume;
      this.masterGain.connect(this.ctx.destination);
    }
    if (this.ctx.state === "suspended") {
      this.ctx.resume();
    }
    return this.ctx;
  }

  createPinkNoiseBuffer(ctx, seconds = 4) {
    const length = ctx.sampleRate * seconds;
    const buffer = ctx.createBuffer(1, length, ctx.sampleRate);
    const output = buffer.getChannelData(0);
    let b0 = 0;
    let b1 = 0;
    let b2 = 0;
    let b3 = 0;
    let b4 = 0;
    let b5 = 0;
    let b6 = 0;

    for (let i = 0; i < length; i++) {
      const white = Math.random() * 2 - 1;
      b0 = 0.99886 * b0 + white * 0.0555179;
      b1 = 0.99332 * b1 + white * 0.0750759;
      b2 = 0.96900 * b2 + white * 0.1538520;
      b3 = 0.86650 * b3 + white * 0.3104856;
      b4 = 0.55000 * b4 + white * 0.5329522;
      b5 = -0.7616 * b5 - white * 0.0168980;
      output[i] = (b0 + b1 + b2 + b3 + b4 + b5 + b6 + white * 0.5362) * 0.04;
      b6 = white * 0.115926;
    }
    return buffer;
  }

  stopSound() {
    this.activeNodes.forEach((node) => {
      try {
        if (typeof node.stop === "function") {
          node.stop();
        }
        node.disconnect();
      } catch {
        // Ignore already stopped audio nodes.
      }
    });
    this.activeNodes = [];
    this.isPlaying = false;
  }

  startSound(preset = this.preset) {
    this.preset = preset;
    this.stopSound();
    if (preset === "none") {
      return;
    }

    const ctx = this.ensureContext();
    if (!ctx) {
      return;
    }

    if (preset === "bowl") {
      const freqs = [174, 261.63, 348];
      freqs.forEach((freq, idx) => {
        const osc = ctx.createOscillator();
        const gain = ctx.createGain();
        osc.type = "sine";
        osc.frequency.value = freq;
        gain.gain.value = 0.12 / (idx + 1);
        osc.connect(gain);
        gain.connect(this.masterGain);
        osc.start();
        this.activeNodes.push(osc, gain);
      });
    } else {
      const source = ctx.createBufferSource();
      source.buffer = this.createPinkNoiseBuffer(ctx, 4);
      source.loop = true;

      const filter = ctx.createBiquadFilter();
      if (preset === "rain") {
        filter.type = "bandpass";
        filter.frequency.value = 950;
        filter.Q.value = 0.65;
      } else if (preset === "forest") {
        filter.type = "lowpass";
        filter.frequency.value = 620;
      } else {
        filter.type = "lowpass";
        filter.frequency.value = 420;
      }

      const layerGain = ctx.createGain();
      layerGain.gain.value = preset === "waves" ? 0.55 : 0.45;
      source.connect(filter);
      filter.connect(layerGain);
      layerGain.connect(this.masterGain);

      if (preset === "waves") {
        const lfo = ctx.createOscillator();
        const lfoGain = ctx.createGain();
        lfo.frequency.value = 0.12;
        lfoGain.gain.value = 0.25;
        lfo.connect(lfoGain);
        lfoGain.connect(layerGain.gain);
        lfo.start();
        this.activeNodes.push(lfo, lfoGain);
      }

      source.start();
      this.activeNodes.push(source, filter, layerGain);
    }

    this.isPlaying = true;
  }

  setVolume(value) {
    this.volume = Math.max(0, Math.min(1, Number(value)));
    if (this.masterGain && this.ctx) {
      this.masterGain.gain.setTargetAtTime(this.volume, this.ctx.currentTime, 0.05);
    }
  }

  playBell() {
    const ctx = this.ensureContext();
    if (!ctx) {
      return;
    }
    const now = ctx.currentTime;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = "sine";
    osc.frequency.setValueAtTime(528, now);
    gain.gain.setValueAtTime(0.001, now);
    gain.gain.exponentialRampToValueAtTime(Math.max(0.08, this.volume * 0.35), now + 0.04);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + 2.4);
    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start(now);
    osc.stop(now + 2.5);
  }
}

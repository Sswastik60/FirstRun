// Procedural Web Audio API synthesizer for optional tactile studio ambience & UI micro-ticks.
// Remains dormant until explicitly triggered by user click to respect browser autoplay rules.

class AmbientStudioAudio {
  constructor() {
    this.ctx = null;
    this.master = null;
    this.oscs = [];
    this.enabled = false;
  }

  enable() {
    if (typeof window === 'undefined') return false;
    const AudioCtx = window.AudioContext || window.webkitAudioContext;
    if (!AudioCtx) return false;

    if (!this.ctx) {
      this.ctx = new AudioCtx();
      this.master = this.ctx.createGain();
      this.master.gain.value = 0;

      const filter = this.ctx.createBiquadFilter();
      filter.type = 'lowpass';
      filter.frequency.value = 420;
      filter.Q.value = 1.4;

      filter.connect(this.master);
      this.master.connect(this.ctx.destination);

      // Subtle crystalline Cmin9 drone chord at very low amplitude
      const freqs = [130.81, 196.0, 233.08, 293.66];
      this.oscs = freqs.map((freq, idx) => {
        const osc = this.ctx.createOscillator();
        const gain = this.ctx.createGain();
        osc.type = idx % 2 === 0 ? 'sine' : 'triangle';
        osc.frequency.value = freq;
        osc.detune.value = (idx - 1.5) * 4.5;
        gain.gain.value = idx === 0 ? 0.045 : 0.02;
        osc.connect(gain);
        gain.connect(filter);
        osc.start();
        return { osc, gain };
      });
    }

    if (this.ctx.state === 'suspended') {
      this.ctx.resume().catch(() => {});
    }

    this.master.gain.cancelScheduledValues(this.ctx.currentTime);
    this.master.gain.linearRampToValueAtTime(0.32, this.ctx.currentTime + 0.8);
    this.enabled = true;
    this.playTick(540);
    return true;
  }

  disable() {
    this.enabled = false;
    if (!this.ctx || !this.master) return;
    this.master.gain.cancelScheduledValues(this.ctx.currentTime);
    this.master.gain.linearRampToValueAtTime(0, this.ctx.currentTime + 0.35);
  }

  toggle() {
    if (this.enabled) {
      this.disable();
      return false;
    }
    return this.enable();
  }

  playTick(freq = 680) {
    if (!this.enabled || !this.ctx || this.ctx.state !== 'running') return;
    const now = this.ctx.currentTime;
    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(freq, now);
    osc.frequency.exponentialRampToValueAtTime(freq * 1.35, now + 0.06);
    gain.gain.setValueAtTime(0.035, now);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + 0.08);
    osc.connect(gain);
    gain.connect(this.ctx.destination);
    osc.start(now);
    osc.stop(now + 0.085);
  }

  dispose() {
    this.disable();
    if (this.ctx) {
      this.ctx.close().catch(() => {});
      this.ctx = null;
    }
  }
}

export const studioAudio = new AmbientStudioAudio();

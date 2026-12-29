/**
 * Lightweight Web Audio synthesizer for feedback cues.
 */
window.App = window.App || {};

window.App.AudioEngine = class AudioEngine {
  constructor() {
    this.ctx = null;
    this.enabled = true;
  }

  _ensureContext() {
    if (!this.enabled) return null;
    if (!this.ctx) {
      const AudioCtx = window.AudioContext || window.webkitAudioContext;
      if (AudioCtx) {
        this.ctx = new AudioCtx();
      }
    }
    if (this.ctx && this.ctx.state === 'suspended') {
      this.ctx.resume().catch(() => {});
    }
    return this.ctx;
  }

  playTone(freq, duration = 0.12, type = 'sine', volume = 0.08) {
    const ctx = this._ensureContext();
    if (!ctx) return;

    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = type;
    osc.frequency.value = freq;
    gain.gain.setValueAtTime(volume, ctx.currentTime);
    gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + duration);

    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start();
    osc.stop(ctx.currentTime + duration);
  }

  playLockSuccess() {
    this.playTone(523.25, 0.14, 'triangle', 0.1);
    setTimeout(() => this.playTone(659.25, 0.14, 'triangle', 0.1), 90);
    setTimeout(() => this.playTone(783.99, 0.28, 'triangle', 0.12), 180);
  }

  playGameOver() {
    this.playTone(220, 0.25, 'sawtooth', 0.06);
    setTimeout(() => this.playTone(165, 0.35, 'sawtooth', 0.06), 160);
  }
};

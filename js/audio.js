/**
 * Web Audio API synthesizer for nautical ambient music, sound effects,
 * volume controls, mute toggle, and localStorage persistence.
 */
window.App = window.App || {};

window.App.AudioEngine = class AudioEngine {
  constructor() {
    this.storageKey = 'azimuth_audio_settings';
    this.ctx = null;
    this.musicGain = null;
    this.musicStarted = false;
    this.musicTimer = null;
    this.noteStep = 0;

    // Default settings
    this.enabled = true;
    this.musicVolume = 0.35;
    this.sfxVolume = 0.65;

    this.loadSettings();
  }

  loadSettings() {
    try {
      const raw = localStorage.getItem(this.storageKey);
      if (!raw) return;
      const saved = JSON.parse(raw);
      if (typeof saved.enabled === 'boolean') this.enabled = saved.enabled;
      if (typeof saved.musicVolume === 'number') this.musicVolume = Math.max(0, Math.min(1, saved.musicVolume));
      if (typeof saved.sfxVolume === 'number') this.sfxVolume = Math.max(0, Math.min(1, saved.sfxVolume));
    } catch {
      // Ignore storage errors in restricted contexts
    }
  }

  saveSettings() {
    try {
      localStorage.setItem(
        this.storageKey,
        JSON.stringify({
          enabled: this.enabled,
          musicVolume: this.musicVolume,
          sfxVolume: this.sfxVolume,
        })
      );
    } catch {
      // Ignore storage errors
    }
  }

  _ensureContext() {
    if (!this.ctx) {
      const AudioCtx = window.AudioContext || window.webkitAudioContext;
      if (AudioCtx) {
        this.ctx = new AudioCtx();
      }
    }
    if (this.ctx && this.ctx.state === 'suspended' && this.enabled) {
      this.ctx.resume().catch(() => {});
    }
    return this.ctx;
  }

  setEnabled(flag) {
    this.enabled = Boolean(flag);
    this._updateMusicGain();
    this.saveSettings();
  }

  setMusicVolume(v) {
    this.musicVolume = Math.max(0, Math.min(1, v));
    this._updateMusicGain();
    this.saveSettings();
  }

  setSfxVolume(v) {
    this.sfxVolume = Math.max(0, Math.min(1, v));
    this.saveSettings();
  }

  _updateMusicGain() {
    if (this.musicGain && this.ctx) {
      const target = this.enabled ? this.musicVolume * 0.14 : 0;
      this.musicGain.gain.setTargetAtTime(target, this.ctx.currentTime, 0.08);
    }
  }

  /**
   * Starts the gentle procedural nautical background music loop on first user gesture.
   */
  startMusic() {
    if (this.musicStarted) {
      this._updateMusicGain();
      return;
    }
    const ctx = this._ensureContext();
    if (!ctx) return;

    this.musicStarted = true;
    this.musicGain = ctx.createGain();
    this.musicGain.gain.value = this.enabled ? this.musicVolume * 0.14 : 0;
    this.musicGain.connect(ctx.destination);

    // Subtle deep-ocean bass drone
    const drone = ctx.createOscillator();
    drone.type = 'sine';
    drone.frequency.value = 65.41; // C2
    const droneGain = ctx.createGain();
    droneGain.gain.value = 0.25;
    drone.connect(droneGain);
    droneGain.connect(this.musicGain);
    drone.start();

    // Gentle nautical arpeggio notes (D Dorian mariner feel)
    const melody = [146.83, 174.61, 220.0, 261.63, 220.0, 174.61, 164.81, 130.81];
    this.musicTimer = setInterval(() => {
      if (!this.enabled || !this.ctx || !this.musicGain || this.musicVolume <= 0) return;
      const freq = melody[this.noteStep % melody.length];
      this.noteStep += 1;

      const osc = this.ctx.createOscillator();
      const env = this.ctx.createGain();
      osc.type = 'triangle';
      osc.frequency.value = freq;
      env.gain.setValueAtTime(0.001, this.ctx.currentTime);
      env.gain.linearRampToValueAtTime(0.22, this.ctx.currentTime + 0.18);
      env.gain.exponentialRampToValueAtTime(0.001, this.ctx.currentTime + 1.15);

      osc.connect(env);
      env.connect(this.musicGain);
      osc.start();
      osc.stop(this.ctx.currentTime + 1.2);
    }, 1250);
  }

  playTone(freq, duration = 0.12, type = 'sine', volume = 0.08) {
    if (!this.enabled || this.sfxVolume <= 0) return;
    const ctx = this._ensureContext();
    if (!ctx) return;

    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = type;
    osc.frequency.value = freq;
    const scaled = Math.max(0.001, volume * this.sfxVolume * 1.4);
    gain.gain.setValueAtTime(scaled, ctx.currentTime);
    gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + duration);

    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start();
    osc.stop(ctx.currentTime + duration);
  }

  playCollision() {
    this.playTone(110, 0.22, 'sawtooth', 0.12);
    setTimeout(() => this.playTone(75, 0.18, 'triangle', 0.1), 50);
  }

  playLockSuccess() {
    this.playTone(523.25, 0.14, 'triangle', 0.1);
    setTimeout(() => this.playTone(659.25, 0.14, 'triangle', 0.1), 90);
    setTimeout(() => this.playTone(783.99, 0.28, 'triangle', 0.12), 180);
  }

  playGameOver() {
    this.playTone(220, 0.25, 'sawtooth', 0.08);
    setTimeout(() => this.playTone(165, 0.35, 'sawtooth', 0.08), 160);
  }
};

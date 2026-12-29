import { GameMode, headingToCardinal } from './state.js';

/**
 * DOM UI controller for HUD readouts and overlay screens.
 */
export class UIController {
  constructor() {
    this.elLevel = document.getElementById('hud-level');
    this.elScore = document.getElementById('hud-score');
    this.elTargetHeading = document.getElementById('hud-target-heading');
    this.elTargetTilt = document.getElementById('hud-target-tilt');
    this.elTime = document.getElementById('hud-time');

    this.elReadoutHeading = document.getElementById('readout-heading');
    this.elReadoutTilt = document.getElementById('readout-tilt');
    this.elReadoutLock = document.getElementById('readout-lock');

    this.elOverlay = document.getElementById('overlay');
    this.elOverlayTitle = document.getElementById('overlay-title');
    this.elOverlaySubtitle = document.getElementById('overlay-subtitle');
    this.elBtnPrimary = document.getElementById('btn-primary');
    this.elBtnAudio = document.getElementById('btn-audio');
    this.elBtnPause = document.getElementById('btn-pause');
  }

  updateHUD(state) {
    this.elLevel.textContent = String(state.levelIndex + 1);
    this.elScore.textContent = String(state.score);
    this.elTargetHeading.textContent = `${String(Math.round(state.targetHeading)).padStart(3, '0')}°`;
    const tiltPrefix = state.targetTilt > 0 ? '+' : '';
    this.elTargetTilt.textContent = `${tiltPrefix}${state.targetTilt.toFixed(0)}°`;
    this.elTime.textContent = `${Math.max(0, state.timeRemaining).toFixed(1)}s`;

    const hdg = Math.round(state.heading) % 360;
    this.elReadoutHeading.textContent = `${String(hdg).padStart(3, '0')}° ${headingToCardinal(hdg)}`;
    const curPrefix = state.tilt > 0 ? '+' : '';
    this.elReadoutTilt.textContent = `${curPrefix}${state.tilt.toFixed(1)}°`;
    this.elReadoutLock.style.width = `${Math.round(state.lockProgress * 100)}%`;

    this.elBtnAudio.textContent = state.audioEnabled ? '🔊' : '🔇';
  }

  updateOverlay(state, levelName = '') {
    if (state.mode === GameMode.PLAYING) {
      this.elOverlay.classList.add('hidden');
      return;
    }

    this.elOverlay.classList.remove('hidden');

    switch (state.mode) {
      case GameMode.MENU:
        this.elOverlayTitle.textContent = 'Compass & Inclinometer';
        this.elOverlaySubtitle.textContent =
          'Align both the compass heading and inclinometer tilt with the target markers and hold steady to lock in.';
        this.elBtnPrimary.textContent = 'Start Mission';
        break;
      case GameMode.PAUSED:
        this.elOverlayTitle.textContent = 'Paused';
        this.elOverlaySubtitle.textContent = 'Mission on hold. Ready to resume?';
        this.elBtnPrimary.textContent = 'Resume';
        break;
      case GameMode.LEVEL_COMPLETE:
        this.elOverlayTitle.textContent = `Lock Confirmed!`;
        this.elOverlaySubtitle.textContent = `${levelName} complete. Current score: ${state.score}.`;
        this.elBtnPrimary.textContent = 'Next Level';
        break;
      case GameMode.GAME_OVER:
        this.elOverlayTitle.textContent = 'Time Expired';
        this.elOverlaySubtitle.textContent = `Final score: ${state.score}. Try again to improve your accuracy.`;
        this.elBtnPrimary.textContent = 'Restart';
        break;
    }
  }
}

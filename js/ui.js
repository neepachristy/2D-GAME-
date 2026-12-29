/**
 * DOM UI controller for HUD readouts, title screen, level select, and overlays.
 */
window.App = window.App || {};

window.App.UIController = class UIController {
  constructor() {
    this.elLevel = document.getElementById('hud-level');
    this.elScore = document.getElementById('hud-score');
    this.elTargetHeading = document.getElementById('hud-target-heading');
    this.elTargetTilt = document.getElementById('hud-target-tilt');
    this.elTargets = document.getElementById('hud-targets');
    this.elCombo = document.getElementById('hud-combo');
    this.elTime = document.getElementById('hud-time');

    this.elReadoutHeading = document.getElementById('readout-heading');
    this.elReadoutTilt = document.getElementById('readout-tilt');
    this.elReadoutLock = document.getElementById('readout-lock');
    this.elReadoutBalance = document.getElementById('readout-balance');
    this.elReadoutStability = document.getElementById('readout-stability');

    this.elOverlay = document.getElementById('overlay');
    this.elOverlayMain = document.getElementById('overlay-main');
    this.elOverlayTitle = document.getElementById('overlay-title');
    this.elOverlaySubtitle = document.getElementById('overlay-subtitle');
    this.elControlsHint = document.getElementById('controls-hint');
    this.elBtnPrimary = document.getElementById('btn-primary');
    this.elBtnRoutes = document.getElementById('btn-routes');

    this.elLevelSelect = document.getElementById('level-select-screen');
    this.elLevelGrid = document.getElementById('level-grid');
    this.elBtnBackTitle = document.getElementById('btn-back-title');

    this.elBtnAudio = document.getElementById('btn-audio');
    this.elBtnPause = document.getElementById('btn-pause');

    this.onSelectLevel = null;
  }

  updateHUD(state) {
    this.elLevel.textContent = String(state.levelIndex + 1);
    this.elScore.textContent = String(state.score);
    this.elTargetHeading.textContent = `${String(Math.round(state.targetHeading)).padStart(3, '0')}°`;
    const tiltPrefix = state.targetTilt > 0 ? '+' : '';
    this.elTargetTilt.textContent = `${tiltPrefix}${state.targetTilt.toFixed(0)}°`;
    this.elTargets.textContent = `${state.collectedCount}/${state.totalCollectibles}`;
    this.elCombo.textContent = `x${state.combo}`;
    this.elTime.textContent = `${Math.max(0, state.timeRemaining).toFixed(1)}s`;

    const hdg = Math.round(state.heading) % 360;
    this.elReadoutHeading.textContent = `${String(hdg).padStart(3, '0')}° ${window.App.headingToCardinal(hdg)}`;
    const curPrefix = state.tilt > 0 ? '+' : '';
    this.elReadoutTilt.textContent = `${curPrefix}${state.tilt.toFixed(1)}°`;
    this.elReadoutLock.style.width = `${Math.round(state.lockProgress * 100)}%`;

    const bal = Math.round(state.balancePercent);
    this.elReadoutBalance.style.width = `${bal}%`;
    this.elReadoutStability.textContent = `${state.stabilityState} (${bal}%)`;

    const stateColor =
      state.stabilityState === 'STABLE'
        ? '#22c55e'
        : state.stabilityState === 'CAUTION'
          ? '#f59e0b'
          : '#ef4444';
    this.elReadoutStability.style.color = stateColor;
    this.elReadoutBalance.style.background = stateColor;

    this.elBtnAudio.textContent = state.audioEnabled ? '🔊' : '🔇';
  }

  renderLevelSelect(unlockedLevel, bestStars = [], bestScores = []) {
    this.elLevelGrid.innerHTML = '';
    window.App.LEVELS.forEach((lvl, idx) => {
      const unlocked = idx <= unlockedLevel;
      const stars = bestStars[idx] || 0;
      const bestScore = bestScores[idx] || 0;
      const starDisplay = stars > 0 ? '★'.repeat(stars) + '☆'.repeat(3 - stars) : '';
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = `level-tile${unlocked ? '' : ' locked'}`;
      btn.disabled = !unlocked;
      btn.innerHTML = `
        <span class="level-num">${idx + 1}</span>
        <span class="level-name">${lvl.name}</span>
        <span class="level-status">${unlocked ? (starDisplay || 'Unlocked') : 'Locked'}</span>
        ${unlocked && bestScore > 0 ? `<span class="level-name" style="color:#f3d26c;">Best: ${bestScore}</span>` : ''}
      `;
      if (unlocked) {
        btn.addEventListener('click', () => {
          if (typeof this.onSelectLevel === 'function') {
            this.onSelectLevel(idx);
          }
        });
      }
      this.elLevelGrid.appendChild(btn);
    });
  }

  updateOverlay(state, levelName = '') {
    const { GameMode } = window.App;
    if (state.mode === GameMode.PLAYING) {
      this.elOverlay.classList.add('hidden');
      return;
    }

    this.elOverlay.classList.remove('hidden');

    if (state.mode === GameMode.LEVEL_SELECT) {
      this.elOverlayMain.classList.add('hidden');
      this.elLevelSelect.classList.remove('hidden');
      this.renderLevelSelect(state.unlockedLevel, state.bestStars, state.bestScores);
      return;
    }

    this.elLevelSelect.classList.add('hidden');
    this.elOverlayMain.classList.remove('hidden');

    switch (state.mode) {
      case GameMode.MENU:
        this.elOverlayTitle.textContent = 'AZIMUTH COMPASS NEEDLE INCLINOMETER';
        this.elOverlaySubtitle.textContent = 'Navigate the Waters. Master the Balance.';
        this.elControlsHint.classList.remove('hidden');
        this.elBtnPrimary.textContent = 'ENTER ROUTE';
        this.elBtnRoutes.classList.add('hidden');
        break;
      case GameMode.PAUSED:
        this.elOverlayTitle.textContent = 'Paused';
        this.elOverlaySubtitle.textContent = 'Mission on hold. Ready to resume?';
        this.elControlsHint.classList.add('hidden');
        this.elBtnPrimary.textContent = 'Resume';
        this.elBtnRoutes.classList.remove('hidden');
        break;
      case GameMode.LEVEL_COMPLETE: {
        const starStr = '★'.repeat(state.starsEarned) + '☆'.repeat(3 - state.starsEarned);
        const isFinal = state.levelIndex >= window.App.LEVELS.length - 1;
        this.elOverlayTitle.textContent = isFinal
          ? `Voyage Complete! ${starStr}`
          : `Lock Confirmed! ${starStr}`;
        this.elOverlaySubtitle.textContent = isFinal
          ? `You conquered ${levelName} and mastered all 5 voyages! Targets: ${state.collectedCount}/${state.totalCollectibles} | Score: ${state.score}.`
          : `${levelName} complete — Targets: ${state.collectedCount}/${state.totalCollectibles} | Score: ${state.score}.`;
        this.elControlsHint.classList.add('hidden');
        this.elBtnPrimary.textContent = isFinal ? 'Replay Tempest Crown' : 'Next Level';
        this.elBtnRoutes.classList.remove('hidden');
        break;
      }
      case GameMode.GAME_OVER:
        if (state.failReason === 'COLLISION') {
          this.elOverlayTitle.textContent = 'Obstacle Collision!';
          this.elOverlaySubtitle.textContent =
            'Your vessel struck a hazard and the cargo tipped. Switch lanes with Q/E to avoid rocks and buoys.';
        } else if (state.stabilityState === 'TIPPED' || state.failReason === 'TIPPED') {
          this.elOverlayTitle.textContent = 'Cargo Tipped!';
          this.elOverlaySubtitle.textContent =
            `Balance lost at ${Math.round(state.balancePercent)}%. Keep the plumb-bob steady!`;
        } else {
          this.elOverlayTitle.textContent = 'Time Expired';
          this.elOverlaySubtitle.textContent =
            `Final score: ${state.score}. Try again to improve your accuracy.`;
        }
        this.elControlsHint.classList.add('hidden');
        this.elBtnPrimary.textContent = 'Restart Level';
        this.elBtnRoutes.classList.remove('hidden');
        break;
    }
  }
};

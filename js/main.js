(function () {
  const {
    AudioEngine,
    InputController,
    getLevel,
    LEVELS,
    updatePhysics,
    Renderer,
    createInitialState,
    GameMode,
    StabilityState,
    UIController,
  } = window.App;

  const STORAGE_KEY = 'azimuth_unlocked_level';
  const STARS_KEY = 'azimuth_best_stars';
  const SCORES_KEY = 'azimuth_best_scores';

  function loadJsonArray(key) {
    try {
      const raw = localStorage.getItem(key);
      const parsed = raw ? JSON.parse(raw) : [];
      return Array.isArray(parsed) ? parsed : [];
    } catch {
      return [];
    }
  }

  function saveJsonArray(key, arr) {
    try {
      localStorage.setItem(key, JSON.stringify(arr));
    } catch {
      // Ignore storage errors
    }
  }

  const canvas = document.getElementById('game-canvas');
  const renderer = new Renderer(canvas);
  const input = new InputController();
  const ui = new UIController();
  const audio = new AudioEngine();

  let state = createInitialState();
  let lastTime = 0;

  function loadUnlockedLevel() {
    try {
      const saved = parseInt(localStorage.getItem(STORAGE_KEY) || '0', 10);
      return Number.isFinite(saved) ? Math.max(0, Math.min(LEVELS.length - 1, saved)) : 0;
    } catch {
      return 0;
    }
  }

  function saveUnlockedLevel(index) {
    try {
      localStorage.setItem(STORAGE_KEY, String(index));
    } catch {
      // Ignore storage errors in restricted file:// contexts
    }
  }

  function loadLevel(index) {
    const level = getLevel(index);
    state.levelIndex = index;
    state.targetHeading = level.targetHeading;
    state.targetTilt = level.targetTilt;
    state.headingTolerance = level.headingTolerance;
    state.tiltTolerance = level.tiltTolerance;
    state.timeRemaining = level.timeLimit;
    state.driftHeading = level.driftHeading;
    state.driftTilt = level.driftTilt;
    state.lockProgress = 0;
    state.inZone = false;
    state.balancePercent = 100;
    state.stabilityState = StabilityState.STABLE;
    state.cargoProgress = 0;
    state.cargoSpeed = 0;
    state.failReason = '';
    state.shakeTime = 0;
    state.hitFlash = 0;
    state.collisionCooldown = 0;
    state.combo = 0;
    state.collectedCount = 0;
    state.collectibles = (level.collectibles || []).map((c) => ({
      t: c.t,
      lane: c.lane,
      collected: false,
    }));
    state.totalCollectibles = state.collectibles.length;
    state.starsEarned = 0;
    state.weatherState = 'CLEAR';
    state.stormName = '';
    state.stormIntensity = 0;
    state.gustStrength = 0;
    state.weatherTimer = 6;
    state.highFriction = true;
    state.frictionZoneActive = false;
    state.lane = 1;
    state.pathMode = 'DIRECT';
    state.headingVelocity = 0;
    state.tiltVelocity = 0;
    state.elapsed = 0;
    state.warningBanner = '';
    state.waveSurgeActive = false;
    state.waveSurgeIntensity = 0;
    state.waveSurgeTimer = 8;
    state.fogOpacity = level.fogLevel || 0;
    state.gateBonusGiven = {};
    state.justCollected = false;
    state.justCollided = false;
  }

  function handlePrimaryAction() {
    audio.startMusic();
    if (state.mode === GameMode.MENU) {
      state.mode = GameMode.LEVEL_SELECT;
    } else if (state.mode === GameMode.GAME_OVER) {
      loadLevel(state.levelIndex);
      state.mode = GameMode.PLAYING;
    } else if (state.mode === GameMode.PAUSED) {
      state.mode = GameMode.PLAYING;
    } else if (state.mode === GameMode.LEVEL_COMPLETE) {
      const isFinal = state.levelIndex >= LEVELS.length - 1;
      const nextIdx = isFinal ? state.levelIndex : state.levelIndex + 1;
      loadLevel(nextIdx);
      state.mode = GameMode.PLAYING;
    }
    ui.updateOverlay(state, getLevel(state.levelIndex).name);
  }

  ui.elBtnPrimary.addEventListener('click', handlePrimaryAction);
  ui.elBtnRoutes.addEventListener('click', () => {
    state.mode = GameMode.LEVEL_SELECT;
    ui.updateOverlay(state, getLevel(state.levelIndex).name);
  });
  ui.elBtnBackTitle.addEventListener('click', () => {
    state.mode = GameMode.MENU;
    ui.updateOverlay(state, getLevel(state.levelIndex).name);
  });
  ui.onSelectLevel = (idx) => {
    loadLevel(idx);
    state.mode = GameMode.PLAYING;
    ui.updateOverlay(state, getLevel(idx).name);
  };

  input.onAction = () => {
    if (state.mode !== GameMode.PLAYING && state.mode !== GameMode.LEVEL_SELECT) {
      handlePrimaryAction();
    }
  };
  input.onLaneChange = (delta) => {
    if (state.mode !== GameMode.PLAYING) return;
    state.lane = Math.max(0, Math.min(2, state.lane + delta));
    audio.playTone(440 + state.lane * 80, 0.08, 'triangle', 0.06);
  };
  input.onPathToggle = () => {
    if (state.mode !== GameMode.PLAYING) return;
    state.pathMode = state.pathMode === 'DIRECT' ? 'ALT' : 'DIRECT';
    audio.playTone(state.pathMode === 'DIRECT' ? 520 : 390, 0.09, 'sine', 0.06);
  };
  input.onFrictionToggle = () => {
    if (state.mode !== GameMode.PLAYING) return;
    state.highFriction = !state.highFriction;
    audio.playTone(state.highFriction ? 320 : 620, 0.08, 'square', 0.04);
  };

  ui.elBtnPause.addEventListener('click', () => {
    if (state.mode === GameMode.PLAYING) {
      state.mode = GameMode.PAUSED;
    } else if (state.mode === GameMode.PAUSED) {
      state.mode = GameMode.PLAYING;
    }
    ui.updateOverlay(state, getLevel(state.levelIndex).name);
  });

  ui.elBtnAudio.addEventListener('click', () => {
    audio.setEnabled(!audio.enabled);
    state.audioEnabled = audio.enabled;
    if (audio.enabled) audio.startMusic();
    ui.updateHUD(state);
  });

  // Audio volume sliders & settings popover
  const elBtnAudioSettings = document.getElementById('btn-audio-settings');
  const elAudioPopover = document.getElementById('audio-popover');
  const elSliderMusic = document.getElementById('slider-music');
  const elSliderSfx = document.getElementById('slider-sfx');

  if (elSliderMusic) {
    elSliderMusic.value = String(Math.round(audio.musicVolume * 100));
    elSliderMusic.addEventListener('input', (e) => {
      audio.setMusicVolume(Number(e.target.value) / 100);
      audio.startMusic();
    });
  }
  if (elSliderSfx) {
    elSliderSfx.value = String(Math.round(audio.sfxVolume * 100));
    elSliderSfx.addEventListener('input', (e) => {
      audio.setSfxVolume(Number(e.target.value) / 100);
      audio.playTone(520, 0.06, 'triangle', 0.07);
    });
  }
  if (elBtnAudioSettings && elAudioPopover) {
    elBtnAudioSettings.addEventListener('click', () => {
      const open = elAudioPopover.style.display === 'flex';
      elAudioPopover.style.display = open ? 'none' : 'flex';
    });
  }

  function resize() {
    renderer.resize();
    render();
  }

  function update(dt) {
    if (state.mode === GameMode.PLAYING) {
      state.elapsed += dt;
      state.timeRemaining -= dt;
      updatePhysics(state, input, dt);

      if (state.justCollected) {
        state.justCollected = false;
        audio.playTone(660 + Math.min(state.combo, 6) * 55, 0.1, 'triangle', 0.08);
      }
      if (state.justCollided) {
        state.justCollided = false;
        audio.playCollision();
      }

      if (state.lockProgress >= 1) {
        const timeBonus = Math.round(state.timeRemaining * 10);
        state.score += 100 + Math.max(0, timeBonus);

        // Compute 1..3 star rating based on targets collected & remaining time
        const allCollected = state.totalCollectibles > 0 && state.collectedCount === state.totalCollectibles;
        state.starsEarned = 1;
        if (state.collectedCount >= Math.ceil(state.totalCollectibles * 0.5) || state.timeRemaining > 10) {
          state.starsEarned = 2;
        }
        if (allCollected && state.balancePercent >= 50) {
          state.starsEarned = 3;
        }

        const nextUnlock = Math.min(LEVELS.length - 1, state.levelIndex + 1);
        if (nextUnlock > state.unlockedLevel) {
          state.unlockedLevel = nextUnlock;
          saveUnlockedLevel(state.unlockedLevel);
        }

        // Save best stars and best score for this level
        if (!state.bestStars) state.bestStars = [];
        if (!state.bestScores) state.bestScores = [];
        if (state.starsEarned > (state.bestStars[state.levelIndex] || 0)) {
          state.bestStars[state.levelIndex] = state.starsEarned;
          saveJsonArray(STARS_KEY, state.bestStars);
        }
        if (state.score > (state.bestScores[state.levelIndex] || 0)) {
          state.bestScores[state.levelIndex] = state.score;
          saveJsonArray(SCORES_KEY, state.bestScores);
        }

        state.mode = GameMode.LEVEL_COMPLETE;
        audio.playLockSuccess();
        ui.updateOverlay(state, getLevel(state.levelIndex).name);
      } else if (state.stabilityState === StabilityState.TIPPED) {
        state.mode = GameMode.GAME_OVER;
        audio.playGameOver();
        ui.updateOverlay(state, getLevel(state.levelIndex).name);
      } else if (state.timeRemaining <= 0) {
        state.timeRemaining = 0;
        state.mode = GameMode.GAME_OVER;
        audio.playGameOver();
        ui.updateOverlay(state, getLevel(state.levelIndex).name);
      }
    }

    renderer.stepAnimation(state, dt);
  }

  function render() {
    renderer.render(state);
    ui.updateHUD(state);
  }

  function gameLoop(now) {
    if (!lastTime) lastTime = now;
    const dt = Math.min(0.05, (now - lastTime) / 1000);
    lastTime = now;

    update(dt);
    render();

    requestAnimationFrame(gameLoop);
  }

  window.addEventListener('resize', resize);
  state.audioEnabled = audio.enabled;
  state.unlockedLevel = loadUnlockedLevel();
  state.bestStars = loadJsonArray(STARS_KEY);
  state.bestScores = loadJsonArray(SCORES_KEY);
  loadLevel(0);
  resize();
  ui.updateOverlay(state, getLevel(0).name);
  requestAnimationFrame(gameLoop);
})();

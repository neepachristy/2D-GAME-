import { AudioEngine } from './audio.js';
import { InputController } from './input.js';
import { getLevel, LEVELS } from './levels.js';
import { updatePhysics } from './physics.js';
import { Renderer } from './renderer.js';
import { createInitialState, GameMode, StabilityState } from './state.js';
import { UIController } from './ui.js';

const STORAGE_KEY = 'azimuth_unlocked_level';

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
    // Ignore storage errors in restricted contexts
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
}

function handlePrimaryAction() {
  if (state.mode === GameMode.MENU) {
    state.mode = GameMode.LEVEL_SELECT;
  } else if (state.mode === GameMode.GAME_OVER) {
    loadLevel(state.levelIndex);
    state.mode = GameMode.PLAYING;
  } else if (state.mode === GameMode.PAUSED) {
    state.mode = GameMode.PLAYING;
  } else if (state.mode === GameMode.LEVEL_COMPLETE) {
    const nextIdx = (state.levelIndex + 1) % LEVELS.length;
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
  audio.enabled = !audio.enabled;
  state.audioEnabled = audio.enabled;
  ui.updateHUD(state);
});

/**
 * Resizes the full-screen canvas cleanly on viewport changes.
 */
function resize() {
  renderer.resize();
  render();
}

/**
 * Advances simulation and smooth animations by dt seconds.
 */
function update(dt) {
  if (state.mode === GameMode.PLAYING) {
    state.elapsed += dt;
    state.timeRemaining -= dt;
    updatePhysics(state, input, dt);

    if (state.lockProgress >= 1) {
      const timeBonus = Math.round(state.timeRemaining * 10);
      state.score += 100 + Math.max(0, timeBonus);

      // Unlock next level
      const nextUnlock = Math.min(LEVELS.length - 1, state.levelIndex + 1);
      if (nextUnlock > state.unlockedLevel) {
        state.unlockedLevel = nextUnlock;
        saveUnlockedLevel(state.unlockedLevel);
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

/**
 * Renders the current frame to the canvas and updates HUD readouts.
 */
function render() {
  renderer.render(state);
  ui.updateHUD(state);
}

/**
 * Main animation loop powered by requestAnimationFrame.
 */
function gameLoop(now) {
  if (!lastTime) lastTime = now;
  const dt = Math.min(0.05, (now - lastTime) / 1000);
  lastTime = now;

  update(dt);
  render();

  requestAnimationFrame(gameLoop);
}

// Initialize
window.addEventListener('resize', resize);
state.unlockedLevel = loadUnlockedLevel();
loadLevel(0);
resize();
ui.updateOverlay(state, getLevel(0).name);
requestAnimationFrame(gameLoop);

import { AudioEngine } from './audio.js';
import { InputController } from './input.js';
import { getLevel } from './levels.js';
import { updatePhysics } from './physics.js';
import { Renderer } from './renderer.js';
import { createInitialState, GameMode } from './state.js';
import { UIController } from './ui.js';

const canvas = document.getElementById('game-canvas');
const renderer = new Renderer(canvas);
const input = new InputController();
const ui = new UIController();
const audio = new AudioEngine();

let state = createInitialState();
let lastTime = 0;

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
}

function handlePrimaryAction() {
  if (state.mode === GameMode.MENU || state.mode === GameMode.GAME_OVER) {
    state = createInitialState();
    state.audioEnabled = audio.enabled;
    loadLevel(0);
    state.mode = GameMode.PLAYING;
  } else if (state.mode === GameMode.PAUSED) {
    state.mode = GameMode.PLAYING;
  } else if (state.mode === GameMode.LEVEL_COMPLETE) {
    loadLevel(state.levelIndex + 1);
    state.mode = GameMode.PLAYING;
  }
  ui.updateOverlay(state, getLevel(state.levelIndex).name);
}

ui.elBtnPrimary.addEventListener('click', handlePrimaryAction);
input.onAction = () => {
  if (state.mode !== GameMode.PLAYING) {
    handlePrimaryAction();
  }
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
      state.mode = GameMode.LEVEL_COMPLETE;
      audio.playLockSuccess();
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
loadLevel(0);
resize();
ui.updateOverlay(state, getLevel(0).name);
requestAnimationFrame(gameLoop);

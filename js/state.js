/**
 * Game state factory, enums, and angle helpers.
 */
window.App = window.App || {};

window.App.GameMode = {
  MENU: 'menu',
  LEVEL_SELECT: 'level_select',
  PLAYING: 'playing',
  PAUSED: 'paused',
  LEVEL_COMPLETE: 'level_complete',
  GAME_OVER: 'game_over',
};

window.App.StabilityState = {
  STABLE: 'STABLE',
  CAUTION: 'CAUTION',
  UNSTABLE: 'UNSTABLE',
  TIPPED: 'TIPPED',
};

window.App.createInitialState = function createInitialState() {
  return {
    mode: window.App.GameMode.MENU,
    levelIndex: 0,
    unlockedLevel: 0,     // highest unlocked level index (0-based)
    score: 0,
    timeRemaining: 30,
    heading: 0,           // 0..359.99 deg
    tilt: 0,              // -45..+45 deg
    headingVelocity: 0,
    tiltVelocity: 0,
    balancePercent: 100,  // 0..100 cargo stability
    stabilityState: window.App.StabilityState.STABLE,
    lane: 1,              // 0 = PORT, 1 = CENTER, 2 = STARBOARD
    pathMode: 'DIRECT',   // 'DIRECT' | 'ALT'
    highFriction: true,   // F toggles HIGH / LOW friction
    cargoProgress: 0,     // 0..1 position along switchback route
    cargoSpeed: 0,        // current normalized speed along route
    failReason: '',       // 'TIPPED' | 'COLLISION' | 'BOUNDARY' | 'TIMEOUT'
    shakeTime: 0,         // screen shake timer on impact
    hitFlash: 0,          // red impact flash alpha (0..1)
    collisionCooldown: 0, // seconds before another hit registers
    weatherState: 'CLEAR', // 'CLEAR' | 'WARNING' | 'ACTIVE' | 'CLEARING'
    windDirection: 90,     // degrees (0..359)
    stormIntensity: 0,     // 0..1
    gustStrength: 0,       // 0..1
    weatherTimer: 6,       // seconds until next weather transition
    combo: 0,              // collectible combo streak
    collectedCount: 0,     // collected targets this level
    totalCollectibles: 0,  // total targets in this level
    collectibles: [],      // runtime array of { t, lane, collected }
    starsEarned: 0,        // 1..3 stars on level complete
    warningBanner: '',     // short advance warning text for active/incoming hazards
    waveSurgeActive: false,
    waveSurgeIntensity: 0,
    waveSurgeTimer: 8,
    fogOpacity: 0,
    gateBonusGiven: {},    // tracks which timed gates awarded clean passage bonus
    targetHeading: 90,
    targetTilt: 15,
    headingTolerance: 8,
    tiltTolerance: 4,
    driftHeading: 0,
    driftTilt: 0,
    lockProgress: 0,      // 0..1
    inZone: false,
    audioEnabled: true,
    elapsed: 0,
  };
};

window.App.normalizeHeading = function normalizeHeading(deg) {
  let result = deg % 360;
  if (result < 0) result += 360;
  return result;
};

window.App.shortestAngleDiff = function shortestAngleDiff(a, b) {
  let diff = ((b - a + 540) % 360) - 180;
  if (diff < -180) diff += 360;
  return diff;
};

window.App.headingToCardinal = function headingToCardinal(deg) {
  const dirs = ['N', 'NE', 'E', 'SE', 'S', 'SW', 'W', 'NW'];
  const idx = Math.round(window.App.normalizeHeading(deg) / 45) % 8;
  return dirs[idx];
};

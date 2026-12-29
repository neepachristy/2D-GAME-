/**
 * Game state factory and helpers.
 */
export const GameMode = {
  MENU: 'menu',
  LEVEL_SELECT: 'level_select',
  PLAYING: 'playing',
  PAUSED: 'paused',
  LEVEL_COMPLETE: 'level_complete',
  GAME_OVER: 'game_over',
};

export const StabilityState = {
  STABLE: 'STABLE',
  CAUTION: 'CAUTION',
  UNSTABLE: 'UNSTABLE',
  TIPPED: 'TIPPED',
};

export function createInitialState() {
  return {
    mode: GameMode.MENU,
    levelIndex: 0,
    unlockedLevel: 0,     // highest unlocked level index (0-based)
    score: 0,
    timeRemaining: 30,
    heading: 0,           // 0..359.99 deg
    tilt: 0,              // -45..+45 deg
    headingVelocity: 0,
    tiltVelocity: 0,
    balancePercent: 100,  // 0..100 cargo stability
    stabilityState: StabilityState.STABLE,
    lane: 1,              // 0 = PORT, 1 = CENTER, 2 = STARBOARD
    pathMode: 'DIRECT',   // 'DIRECT' | 'ALT'
    highFriction: true,   // F toggles HIGH / LOW friction
    cargoProgress: 0,     // 0..1 position along switchback route
    cargoSpeed: 0,        // current normalized speed along route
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
}

export function normalizeHeading(deg) {
  let result = deg % 360;
  if (result < 0) result += 360;
  return result;
}

export function shortestAngleDiff(a, b) {
  let diff = ((b - a + 540) % 360) - 180;
  if (diff < -180) diff += 360;
  return diff;
}

export function headingToCardinal(deg) {
  const dirs = ['N', 'NE', 'E', 'SE', 'S', 'SW', 'W', 'NW'];
  const idx = Math.round(normalizeHeading(deg) / 45) % 8;
  return dirs[idx];
}

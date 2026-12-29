/**
 * Mission / level definitions.
 * Each level specifies target heading, target inclination, tolerances, time limit, and subtle drift.
 */
window.App = window.App || {};

window.App.LEVELS = [
  {
    name: 'Calibration',
    targetHeading: 90,
    targetTilt: 12,
    headingTolerance: 10,
    tiltTolerance: 5,
    timeLimit: 35,
    driftHeading: 0,
    driftTilt: 0,
    obstacles: [
      { t: 0.36, lane: 0, type: 'buoy' },
      { t: 0.68, lane: 2, type: 'rock' },
    ],
    collectibles: [
      { t: 0.22, lane: 1 },
      { t: 0.52, lane: 2 },
      { t: 0.82, lane: 0 },
    ],
  },
  {
    name: 'Ridge Survey',
    targetHeading: 215,
    targetTilt: -18,
    headingTolerance: 8,
    tiltTolerance: 4,
    timeLimit: 32,
    driftHeading: 4,
    driftTilt: 2,
    obstacles: [
      { t: 0.28, lane: 1, type: 'rock' },
      { t: 0.56, lane: 0, type: 'buoy' },
      { t: 0.78, lane: 2, type: 'rock' },
    ],
    collectibles: [
      { t: 0.18, lane: 0 },
      { t: 0.44, lane: 2 },
      { t: 0.68, lane: 1 },
    ],
  },
  {
    name: 'Crosswind Bearing',
    targetHeading: 320,
    targetTilt: 26,
    headingTolerance: 7,
    tiltTolerance: 3.5,
    timeLimit: 30,
    driftHeading: -8,
    driftTilt: 3.5,
    obstacles: [
      { t: 0.24, lane: 2, type: 'rock' },
      { t: 0.48, lane: 1, type: 'buoy' },
      { t: 0.72, lane: 0, type: 'rock' },
    ],
    collectibles: [
      { t: 0.16, lane: 1 },
      { t: 0.38, lane: 0 },
      { t: 0.62, lane: 2 },
      { t: 0.85, lane: 1 },
    ],
  },
  {
    name: 'Steep Ascent',
    targetHeading: 45,
    targetTilt: -32,
    headingTolerance: 6,
    tiltTolerance: 3,
    timeLimit: 28,
    driftHeading: 12,
    driftTilt: -5,
    obstacles: [
      { t: 0.22, lane: 0, type: 'rock' },
      { t: 0.44, lane: 2, type: 'rock' },
      { t: 0.66, lane: 1, type: 'buoy' },
      { t: 0.84, lane: 0, type: 'rock' },
    ],
    collectibles: [
      { t: 0.15, lane: 2 },
      { t: 0.35, lane: 1 },
      { t: 0.56, lane: 0 },
      { t: 0.78, lane: 2 },
    ],
  },
  {
    name: 'Summit Lock',
    targetHeading: 168,
    targetTilt: 35,
    headingTolerance: 5,
    tiltTolerance: 2.5,
    timeLimit: 26,
    driftHeading: -14,
    driftTilt: 6,
    obstacles: [
      { t: 0.2, lane: 1, type: 'rock' },
      { t: 0.38, lane: 0, type: 'buoy' },
      { t: 0.58, lane: 2, type: 'rock' },
      { t: 0.76, lane: 1, type: 'rock' },
    ],
    collectibles: [
      { t: 0.14, lane: 0 },
      { t: 0.32, lane: 2 },
      { t: 0.5, lane: 1 },
      { t: 0.68, lane: 0 },
      { t: 0.86, lane: 2 },
    ],
  },
];

window.App.getLevel = function getLevel(index) {
  return window.App.LEVELS[index % window.App.LEVELS.length];
};

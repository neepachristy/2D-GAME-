/**
 * Mission / level definitions.
 * Each level specifies target heading, target inclination, tolerances, time limit, and subtle drift.
 */
window.App = window.App || {};

window.App.LEVELS = [
  {
    name: 'First Voyage',
    targetHeading: 90,
    targetTilt: 10,
    headingTolerance: 14,
    tiltTolerance: 7,
    timeLimit: 45,
    driftHeading: 0,
    driftTilt: 0,
    disableStorms: true,
    lockHighFriction: true,
    obstacles: [],
    collectibles: [
      { t: 0.5, lane: 1 },
    ],
  },
  {
    name: 'Divided Currents',
    targetHeading: 215,
    targetTilt: -18,
    headingTolerance: 9,
    tiltTolerance: 4.5,
    timeLimit: 34,
    driftHeading: 6,
    driftTilt: 3,
    disableStorms: false,
    lockHighFriction: false,
    obstacles: [
      { t: 0.34, lane: 1, type: 'buoy' },
      { t: 0.66, lane: 0, type: 'rock' },
    ],
    collectibles: [
      { t: 0.36, lane: 0 },
      { t: 0.72, lane: 2 },
    ],
  },
  {
    name: 'Narrow Passages',
    targetHeading: 320,
    targetTilt: 26,
    headingTolerance: 7,
    tiltTolerance: 3.5,
    timeLimit: 32,
    driftHeading: -10,
    driftTilt: 4.5,
    disableStorms: false,
    lockHighFriction: false,
    frictionZones: [
      { start: 0.25, end: 0.48, highFriction: false },
      { start: 0.6, end: 0.82, highFriction: false },
    ],
    obstacles: [
      { t: 0.22, lane: 0, type: 'rock' },
      { t: 0.42, lane: 1, type: 'rock' },
      { t: 0.58, lane: 2, type: 'buoy' },
      { t: 0.76, lane: 1, type: 'rock' },
    ],
    collectibles: [
      { t: 0.3, lane: 2 },
      { t: 0.74, lane: 0 },
    ],
  },
  {
    name: 'Forked Tides',
    targetHeading: 45,
    targetTilt: -32,
    headingTolerance: 6,
    tiltTolerance: 3,
    timeLimit: 32,
    driftHeading: 10,
    driftTilt: -4.5,
    disableStorms: false,
    lockHighFriction: false,
    dualGales: true,
    frictionZones: [
      { start: 0.22, end: 0.44, highFriction: false },
      { start: 0.62, end: 0.82, highFriction: false },
    ],
    obstacles: [
      { t: 0.22, lane: 0, type: 'rock' },
      { t: 0.44, lane: 2, type: 'rock' },
      { t: 0.66, lane: 1, type: 'buoy' },
      { t: 0.84, lane: 0, type: 'rock' },
    ],
    collectibles: [
      { t: 0.2, lane: 2 },
      { t: 0.52, lane: 0 },
      { t: 0.8, lane: 1 },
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

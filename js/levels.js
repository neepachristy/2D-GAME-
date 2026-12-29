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
    headingTolerance: 8.5,
    tiltTolerance: 4.2,
    timeLimit: 32,
    driftHeading: 8,
    driftTilt: 3.8,
    disableStorms: false,
    lockHighFriction: false,
    obstacles: [
      { t: 0.34, lane: 1, type: 'buoy' },
      { t: 0.58, lane: 2, type: 'buoy' },
      { t: 0.72, lane: 0, type: 'rock' },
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
    headingTolerance: 6.5,
    tiltTolerance: 3.2,
    timeLimit: 30,
    driftHeading: -13,
    driftTilt: 5.5,
    disableStorms: false,
    lockHighFriction: false,
    frictionZones: [
      { start: 0.22, end: 0.48, highFriction: false },
      { start: 0.58, end: 0.84, highFriction: false },
    ],
    obstacles: [
      { t: 0.22, lane: 0, type: 'rock' },
      { t: 0.42, lane: 1, type: 'rock', moving: true, speed: 1.2, range: 0.05 },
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
    headingTolerance: 5.8,
    tiltTolerance: 2.9,
    timeLimit: 30,
    driftHeading: 13,
    driftTilt: -5.5,
    disableStorms: false,
    lockHighFriction: false,
    dualGales: true,
    frictionZones: [
      { start: 0.2, end: 0.45, highFriction: false },
      { start: 0.6, end: 0.84, highFriction: false },
    ],
    obstacles: [
      { t: 0.22, lane: 0, type: 'rock' },
      { t: 0.44, lane: 2, type: 'rock', moving: true, speed: 1.35, range: 0.05 },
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
    name: 'Tempest Crown',
    targetHeading: 168,
    targetTilt: 35,
    headingTolerance: 5.2,
    tiltTolerance: 2.6,
    timeLimit: 28,
    driftHeading: -17,
    driftTilt: 7,
    disableStorms: false,
    lockHighFriction: false,
    tempestEye: true,
    frictionZones: [
      { start: 0.16, end: 0.38, highFriction: false },
      { start: 0.5, end: 0.76, highFriction: false },
    ],
    obstacles: [
      { t: 0.22, lane: 1, type: 'rock', moving: true, speed: 1.55, range: 0.08 },
      { t: 0.44, lane: 0, type: 'buoy', moving: true, speed: 1.9, range: 0.06 },
      { t: 0.64, lane: 2, type: 'rock', moving: true, speed: 1.75, range: 0.07 },
      { t: 0.82, lane: 1, type: 'rock', moving: false },
    ],
    collectibles: [
      { t: 0.24, lane: 0 },
      { t: 0.52, lane: 2 },
      { t: 0.78, lane: 1 },
    ],
  },
];

window.App.getLevel = function getLevel(index) {
  return window.App.LEVELS[index % window.App.LEVELS.length];
};

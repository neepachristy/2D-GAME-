/**
 * Mission / level definitions for all 5 nautical voyages.
 * Each level has unique objectives, progressive hazards, and fair completable routes.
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
    fogLevel: 0,
    waveSurges: false,
    obstacles: [],
    timedGates: [],
    collapsingBridges: [],
    tidalZones: [],
    whirlpools: [],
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
    timeLimit: 34,
    driftHeading: 8,
    driftTilt: 3.8,
    disableStorms: false,
    lockHighFriction: false,
    fogLevel: 0.12,
    waveSurges: true,
    obstacles: [
      { t: 0.34, lane: 1, type: 'buoy' },
      { t: 0.58, lane: 2, type: 'buoy' },
      { t: 0.72, lane: 0, type: 'rock' },
    ],
    timedGates: [
      { t: 0.48, lane: 1, period: 6.0, openRatio: 0.55 },
    ],
    collapsingBridges: [],
    tidalZones: [
      { start: 0.22, end: 0.38, lane: 2, pressure: 6 },
    ],
    whirlpools: [],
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
    timeLimit: 32,
    driftHeading: -13,
    driftTilt: 5.5,
    disableStorms: false,
    lockHighFriction: false,
    fogLevel: 0.24,
    waveSurges: true,
    frictionZones: [
      { start: 0.22, end: 0.48, highFriction: false },
      { start: 0.58, end: 0.84, highFriction: false },
    ],
    obstacles: [
      { t: 0.22, lane: 0, type: 'rock' },
      { t: 0.42, lane: 1, type: 'mine', moving: true, speed: 1.35, range: 0.06 },
      { t: 0.58, lane: 2, type: 'buoy' },
      { t: 0.76, lane: 1, type: 'rock' },
    ],
    timedGates: [
      { t: 0.34, lane: 2, period: 5.5, openRatio: 0.52 },
    ],
    collapsingBridges: [
      { start: 0.50, end: 0.60, lane: 0, period: 7.0 },
    ],
    tidalZones: [
      { start: 0.28, end: 0.46, lane: 0, pressure: 9 },
    ],
    whirlpools: [
      { t: 0.68, lane: 2, strength: 14 },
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
    timeLimit: 32,
    driftHeading: 13,
    driftTilt: -5.5,
    disableStorms: false,
    lockHighFriction: false,
    dualGales: true,
    fogLevel: 0.32,
    waveSurges: true,
    frictionZones: [
      { start: 0.2, end: 0.45, highFriction: false },
      { start: 0.6, end: 0.84, highFriction: false },
    ],
    obstacles: [
      { t: 0.22, lane: 0, type: 'rock' },
      { t: 0.44, lane: 2, type: 'mine', moving: true, speed: 1.45, range: 0.06 },
      { t: 0.66, lane: 1, type: 'buoy' },
      { t: 0.84, lane: 0, type: 'mine', moving: true, speed: 1.2, range: 0.04 },
    ],
    timedGates: [
      { t: 0.32, lane: 1, period: 5.2, openRatio: 0.5 },
      { t: 0.72, lane: 2, period: 5.6, openRatio: 0.5 },
    ],
    collapsingBridges: [
      { start: 0.48, end: 0.58, lane: 1, period: 6.5 },
    ],
    tidalZones: [
      { start: 0.24, end: 0.42, lane: 0, pressure: 11 },
      { start: 0.62, end: 0.78, lane: 2, pressure: -11 },
    ],
    whirlpools: [
      { t: 0.38, lane: 2, strength: 18 },
      { t: 0.74, lane: 0, strength: -18 },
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
    timeLimit: 32,
    driftHeading: -17,
    driftTilt: 7,
    disableStorms: false,
    lockHighFriction: false,
    tempestEye: true,
    fogLevel: 0.38,
    waveSurges: true,
    frictionZones: [
      { start: 0.16, end: 0.38, highFriction: false },
      { start: 0.5, end: 0.76, highFriction: false },
    ],
    obstacles: [
      { t: 0.22, lane: 1, type: 'mine', moving: true, speed: 1.55, range: 0.08 },
      { t: 0.44, lane: 0, type: 'buoy', moving: true, speed: 1.9, range: 0.06 },
      { t: 0.64, lane: 2, type: 'mine', moving: true, speed: 1.75, range: 0.07 },
      { t: 0.82, lane: 1, type: 'rock', moving: false },
    ],
    timedGates: [
      { t: 0.3, lane: 0, period: 5.0, openRatio: 0.52 },
      { t: 0.7, lane: 2, period: 5.4, openRatio: 0.52 },
    ],
    collapsingBridges: [
      { start: 0.52, end: 0.62, lane: 2, period: 6.2 },
    ],
    tidalZones: [
      { start: 0.18, end: 0.36, lane: 0, pressure: 12 },
      { start: 0.64, end: 0.8, lane: 2, pressure: -12 },
    ],
    whirlpools: [
      { t: 0.5, lane: 0, strength: 22 },
      { t: 0.5, lane: 2, strength: -22 },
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

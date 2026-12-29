/**
 * Mission / level definitions.
 * Each level specifies target heading, target inclination, tolerances, time limit, and subtle drift.
 */
export const LEVELS = [
  {
    name: 'Calibration',
    targetHeading: 90,
    targetTilt: 12,
    headingTolerance: 10,
    tiltTolerance: 5,
    timeLimit: 35,
    driftHeading: 0,
    driftTilt: 0,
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
  },
];

export function getLevel(index) {
  return LEVELS[index % LEVELS.length];
}

/**
 * Central configuration constants for the 2D Compass Inclinometer game.
 */
export const CONFIG = {
  canvas: {
    width: 960,
    height: 540,
  },
  physics: {
    compassSpeed: 95,       // degrees per second
    tiltSpeed: 55,          // degrees per second
    tiltMin: -45,           // minimum inclination angle (deg)
    tiltMax: 45,            // maximum inclination angle (deg)
    headingDamping: 0.9,
    tiltDamping: 0.9,
    lockDuration: 1.5,      // seconds to hold steady inside tolerance
    lockDecayRate: 1.2,     // how fast lock drains when out of zone
  },
  colors: {
    bg: '#0d151e',
    bezel: '#2a394a',
    bezelHighlight: '#475c74',
    face: '#101a25',
    tick: '#647991',
    tickMajor: '#cbd5e1',
    compassAccent: '#38bdf8',
    inclinometerAccent: '#f59e0b',
    target: '#22c55e',
    targetWarn: '#f97316',
    danger: '#ef4444',
    text: '#e6edf3',
    muted: '#8ea0b5',
  },
};

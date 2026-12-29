/**
 * Central configuration constants for the 2D Compass Inclinometer game.
 */
window.App = window.App || {};
window.App.CONFIG = {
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
    bg: '#061224',
    navyDeep: '#040d1a',
    navyMid: '#0a1f38',
    navyLight: '#102e4d',
    bezel: '#1b2c40',
    bezelHighlight: '#d4af37',
    gold: '#d4af37',
    goldSoft: 'rgba(212, 175, 55, 0.35)',
    turquoise: '#2dd4bf',
    turquoiseSoft: 'rgba(45, 212, 191, 0.25)',
    face: '#091a2e',
    tick: '#527394',
    tickMajor: '#e2e8f0',
    compassAccent: '#2dd4bf',
    inclinometerAccent: '#d4af37',
    target: '#22c55e',
    targetWarn: '#f97316',
    danger: '#ef4444',
    text: '#e6edf3',
    muted: '#8ea0b5',
  },
};

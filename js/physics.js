import { CONFIG } from './config.js';
import { normalizeHeading, shortestAngleDiff } from './state.js';

/**
 * Updates compass heading, inclinometer tilt, environmental drift, and lock-on progress.
 */
export function updatePhysics(state, input, dt) {
  const { physics } = CONFIG;

  const headingDir = input.getHeadingInput();
  const tiltDir = input.getTiltInput();

  // Apply player control + subtle sinusoidal drift
  const headingDrift = state.driftHeading * Math.sin(state.elapsed * 0.9);
  const tiltDrift = state.driftTilt * Math.cos(state.elapsed * 0.7);

  state.headingVelocity = headingDir * physics.compassSpeed + headingDrift;
  state.tiltVelocity = tiltDir * physics.tiltSpeed + tiltDrift;

  state.heading = normalizeHeading(state.heading + state.headingVelocity * dt);
  state.tilt = Math.max(
    physics.tiltMin,
    Math.min(physics.tiltMax, state.tilt + state.tiltVelocity * dt)
  );

  // Check tolerance zone
  const headingError = Math.abs(shortestAngleDiff(state.heading, state.targetHeading));
  const tiltError = Math.abs(state.tilt - state.targetTilt);

  state.inZone =
    headingError <= state.headingTolerance && tiltError <= state.tiltTolerance;

  if (state.inZone) {
    state.lockProgress = Math.min(1, state.lockProgress + dt / physics.lockDuration);
  } else {
    state.lockProgress = Math.max(0, state.lockProgress - (dt * physics.lockDecayRate) / physics.lockDuration);
  }
}

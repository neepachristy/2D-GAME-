import { CONFIG } from './config.js';
import { normalizeHeading, shortestAngleDiff, StabilityState } from './state.js';

/**
 * Updates compass heading, inclinometer tilt, cargo stability/balance,
 * environmental drift, and lock-on progress.
 */
export function updatePhysics(state, input, dt) {
  const { physics } = CONFIG;

  const headingDir = input.getHeadingInput();
  const tiltDir = input.getTiltInput();

  // Friction multiplier: HIGH friction gives tighter control, LOW feels slick/drifty
  const frictionMul = state.highFriction ? 1.0 : 1.38;

  // Apply player control + subtle sinusoidal drift
  const headingDrift = state.driftHeading * Math.sin(state.elapsed * 0.9);
  const tiltDrift = state.driftTilt * Math.cos(state.elapsed * 0.7);

  state.headingVelocity = headingDir * physics.compassSpeed * frictionMul + headingDrift;
  state.tiltVelocity = tiltDir * physics.tiltSpeed * frictionMul + tiltDrift;

  state.heading = normalizeHeading(state.heading + state.headingVelocity * dt);
  state.tilt = Math.max(
    physics.tiltMin,
    Math.min(physics.tiltMax, state.tilt + state.tiltVelocity * dt)
  );

  // Connect inclinometer angle & plumb-bob swing speed to cargo stability
  const absTilt = Math.abs(state.tilt);
  const swingSpeed = Math.abs(state.tiltVelocity);
  const tiltStress = Math.max(0, absTilt - 18) * 1.15;     // drains above 18°
  const swingStress = Math.max(0, swingSpeed - 20) * 0.35; // drains on rapid swings
  const totalStress = tiltStress + swingStress;

  if (totalStress > 0) {
    state.balancePercent = Math.max(0, state.balancePercent - totalStress * dt);
  } else {
    state.balancePercent = Math.min(100, state.balancePercent + 18 * dt);
  }

  // Classify cargo stability state
  if (state.balancePercent <= 0 || absTilt >= 44) {
    state.balancePercent = 0;
    state.stabilityState = StabilityState.TIPPED;
  } else if (state.balancePercent < 45) {
    state.stabilityState = StabilityState.UNSTABLE;
  } else if (state.balancePercent < 75) {
    state.stabilityState = StabilityState.CAUTION;
  } else {
    state.stabilityState = StabilityState.STABLE;
  }

  // Check tolerance zone
  const headingError = Math.abs(shortestAngleDiff(state.heading, state.targetHeading));
  const tiltError = Math.abs(state.tilt - state.targetTilt);

  state.inZone =
    headingError <= state.headingTolerance && tiltError <= state.tiltTolerance;

  // Cargo movement along the switchback navigation route:
  // Driven by W/S input, friction, and scaled by cargo balance stability.
  const stabilitySpeedFactor =
    state.stabilityState === StabilityState.TIPPED
      ? 0
      : state.stabilityState === StabilityState.UNSTABLE
        ? 0.45
        : state.stabilityState === StabilityState.CAUTION
          ? 0.78
          : 1.0;

  const baseRouteSpeed = 0.14; // normalized route progress per second
  const targetCargoSpeed =
    headingDir !== 0
      ? headingDir * baseRouteSpeed * frictionMul * stabilitySpeedFactor
      : 0.03 * stabilitySpeedFactor; // gentle forward drift along route

  const speedSmooth = 1 - Math.exp(-6 * dt);
  state.cargoSpeed += (targetCargoSpeed - state.cargoSpeed) * speedSmooth;
  state.cargoProgress = Math.max(0, Math.min(1, state.cargoProgress + state.cargoSpeed * dt));

  if (state.inZone && state.stabilityState !== StabilityState.TIPPED) {
    state.lockProgress = Math.min(1, state.lockProgress + dt / physics.lockDuration);
  } else {
    state.lockProgress = Math.max(0, state.lockProgress - (dt * physics.lockDecayRate) / physics.lockDuration);
  }
}

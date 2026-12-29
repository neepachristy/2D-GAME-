/**
 * Physics simulation: compass heading, inclinometer tilt, cargo stability/balance,
 * environmental drift, switchback cargo movement, and lock-on progress.
 */
window.App = window.App || {};

window.App.updatePhysics = function updatePhysics(state, input, dt) {
  const { CONFIG, normalizeHeading, shortestAngleDiff, StabilityState } = window.App;
  const { physics } = CONFIG;

  const headingDir = input.getHeadingInput();
  const tiltDir = input.getTiltInput();

  // Friction mode: HIGH FRICTION (controlled) vs ZERO FRICTION (slippery momentum)
  const isHighFriction = state.highFriction;
  const frictionMul = isHighFriction ? 1.0 : 1.45;
  const driftMul = isHighFriction ? 1.0 : 1.6;
  const velDamping = isHighFriction ? 1 - Math.exp(-12 * dt) : 1 - Math.exp(-1.4 * dt);

  // Apply player control + drift with friction-dependent momentum carry-over
  const headingDrift = state.driftHeading * driftMul * Math.sin(state.elapsed * 0.9);
  const tiltDrift = state.driftTilt * driftMul * Math.cos(state.elapsed * 0.7);

  const targetHeadingVel = headingDir * physics.compassSpeed * frictionMul + headingDrift;
  const targetTiltVel = tiltDir * physics.tiltSpeed * frictionMul + tiltDrift;

  state.headingVelocity += (targetHeadingVel - state.headingVelocity) * velDamping;
  state.tiltVelocity += (targetTiltVel - state.tiltVelocity) * velDamping;

  state.heading = normalizeHeading(state.heading + state.headingVelocity * dt);
  state.tilt = Math.max(
    physics.tiltMin,
    Math.min(physics.tiltMax, state.tilt + state.tiltVelocity * dt)
  );

  // Connect inclinometer angle, plumb-bob swing speed & friction mode to cargo stability
  const absTilt = Math.abs(state.tilt);
  const swingSpeed = Math.abs(state.tiltVelocity);
  const stressMul = isHighFriction ? 1.0 : 1.4;
  const recoveryRate = isHighFriction ? 18 : 6;
  const tiltStress = Math.max(0, absTilt - 18) * 1.15 * stressMul;
  const swingStress = Math.max(0, swingSpeed - 20) * 0.35 * stressMul;
  const totalStress = tiltStress + swingStress;

  if (totalStress > 0) {
    state.balancePercent = Math.max(0, state.balancePercent - totalStress * dt);
  } else {
    state.balancePercent = Math.min(100, state.balancePercent + recoveryRate * dt);
  }

  if (state.collisionCooldown > 0) {
    state.collisionCooldown = Math.max(0, state.collisionCooldown - dt);
  }
  if (state.shakeTime > 0) {
    state.shakeTime = Math.max(0, state.shakeTime - dt);
  }
  if (state.hitFlash > 0) {
    state.hitFlash = Math.max(0, state.hitFlash - dt * 2.4);
  }

  // Classify cargo stability state
  if (state.balancePercent <= 0 || absTilt >= 44) {
    state.balancePercent = 0;
    state.stabilityState = StabilityState.TIPPED;
    state.failReason = state.failReason || 'TIPPED';
  } else if (state.balancePercent < 45) {
    state.stabilityState = StabilityState.UNSTABLE;
  } else if (state.balancePercent < 75) {
    state.stabilityState = StabilityState.CAUTION;
  } else {
    state.stabilityState = StabilityState.STABLE;
  }

  // Obstacle collision detection along the switchback route
  const level = window.App.getLevel(state.levelIndex);
  if (level.obstacles && state.collisionCooldown <= 0 && state.stabilityState !== StabilityState.TIPPED) {
    for (const obs of level.obstacles) {
      if (obs.lane === state.lane && Math.abs(state.cargoProgress - obs.t) < 0.045) {
        // Impact: jolt tilt, drain cargo balance, trigger shake & flash
        const joltDir = state.tilt >= 0 ? 1 : -1;
        state.tilt = Math.max(physics.tiltMin, Math.min(physics.tiltMax, state.tilt + joltDir * 14));
        state.balancePercent = Math.max(0, state.balancePercent - 38);
        state.shakeTime = 0.42;
        state.hitFlash = 0.7;
        state.collisionCooldown = 1.0;

        if (state.balancePercent <= 0) {
          state.stabilityState = StabilityState.TIPPED;
          state.failReason = 'COLLISION';
        }
        break;
      }
    }
  }

  // Check tolerance zone
  const headingError = Math.abs(shortestAngleDiff(state.heading, state.targetHeading));
  const tiltError = Math.abs(state.tilt - state.targetTilt);

  state.inZone =
    headingError <= state.headingTolerance && tiltError <= state.tiltTolerance;

  // Cargo movement along the switchback navigation route
  const stabilitySpeedFactor =
    state.stabilityState === StabilityState.TIPPED
      ? 0
      : state.stabilityState === StabilityState.UNSTABLE
        ? 0.45
        : state.stabilityState === StabilityState.CAUTION
          ? 0.78
          : 1.0;

  const baseRouteSpeed = 0.14;
  const targetCargoSpeed =
    headingDir !== 0
      ? headingDir * baseRouteSpeed * frictionMul * stabilitySpeedFactor
      : 0.03 * stabilitySpeedFactor;

  const speedSmooth = 1 - Math.exp(-6 * dt);
  state.cargoSpeed += (targetCargoSpeed - state.cargoSpeed) * speedSmooth;
  state.cargoProgress = Math.max(0, Math.min(1, state.cargoProgress + state.cargoSpeed * dt));

  if (state.inZone && state.stabilityState !== StabilityState.TIPPED) {
    state.lockProgress = Math.min(1, state.lockProgress + dt / physics.lockDuration);
  } else {
    state.lockProgress = Math.max(0, state.lockProgress - (dt * physics.lockDecayRate) / physics.lockDuration);
  }
};

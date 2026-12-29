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

  const level = window.App.getLevel(state.levelIndex);

  // Respect level-specific tutorial locks (First Voyage: no storms, high friction)
  // and alternating friction zones (Narrow Passages)
  if (level.lockHighFriction) {
    state.highFriction = true;
  } else if (level.frictionZones) {
    let inZoneOverride = false;
    for (const z of level.frictionZones) {
      if (state.cargoProgress >= z.start && state.cargoProgress <= z.end) {
        state.highFriction = z.highFriction;
        inZoneOverride = true;
        break;
      }
    }
    if (!inZoneOverride && state.frictionZoneActive) {
      state.highFriction = true;
    }
    state.frictionZoneActive = inZoneOverride;
  }

  // Weather cycle: CLEAR -> WARNING -> ACTIVE -> CLEARING -> CLEAR
  if (level.disableStorms) {
    state.weatherState = 'CLEAR';
    state.stormIntensity = 0;
    state.gustStrength = 0;
  } else {
    state.weatherTimer -= dt;
    if (state.weatherTimer <= 0) {
      if (state.weatherState === 'CLEAR') {
        state.weatherState = 'WARNING';
        state.weatherTimer = 4.0;
        if (level.dualGales) {
          // Alternate between Western Squall (270°) and Eastern Gale (90°)
          state.windDirection = Math.abs(state.windDirection - 270) < 40 ? 90 : 270;
          state.stormName = state.windDirection === 270 ? 'WESTERN SQUALL' : 'EASTERN GALE';
        } else {
          state.windDirection = normalizeHeading(state.windDirection + 55 + Math.random() * 90);
          state.stormName = '';
        }
      } else if (state.weatherState === 'WARNING') {
        state.weatherState = 'ACTIVE';
        state.weatherTimer = 7.5;
      } else if (state.weatherState === 'ACTIVE') {
        state.weatherState = 'CLEARING';
        state.weatherTimer = 4.0;
      } else {
        state.weatherState = 'CLEAR';
        state.weatherTimer = 6.5;
      }
    }

    // Smooth storm intensity & periodic gusts
    const targetIntensity =
      state.weatherState === 'ACTIVE'
        ? 1.0
        : state.weatherState === 'WARNING'
          ? 0.35
          : state.weatherState === 'CLEARING'
            ? 0.25
            : 0.0;
    state.stormIntensity += (targetIntensity - state.stormIntensity) * (1 - Math.exp(-1.5 * dt));

    const gustWave = Math.max(0, Math.sin(state.elapsed * 3.1) * Math.cos(state.elapsed * 1.7));
    state.gustStrength = state.weatherState === 'ACTIVE' ? gustWave * state.stormIntensity : 0;
  }

  // Wind push vector projected onto tilt & heading
  const windRad = (state.windDirection * Math.PI) / 180;
  let windForce = (state.stormIntensity * 12 + state.gustStrength * 22);
  // Safe corridor through the Tempest Eye: cap peak pull & calm center lane
  const inTempestEyeCorridor =
    level.tempestEye && state.cargoProgress >= 0.36 && state.cargoProgress <= 0.64;
  if (level.tempestEye) {
    windForce = Math.min(windForce, 18);
    if (inTempestEyeCorridor && state.lane === 1) {
      windForce *= 0.45;
    }
  }
  const windTiltPush = Math.sin(windRad) * windForce;
  const windHeadingPush = Math.cos(windRad) * windForce * 0.6;

  // Friction mode: HIGH FRICTION (controlled) vs ZERO FRICTION (slippery momentum)
  const isHighFriction = state.highFriction;
  const frictionMul = isHighFriction ? 1.0 : 1.45;
  const driftMul = isHighFriction ? 1.0 : 1.6;
  const velDamping = isHighFriction ? 1 - Math.exp(-12 * dt) : 1 - Math.exp(-1.4 * dt);

  // Apply player control + drift + weather forces
  const headingDrift = state.driftHeading * driftMul * Math.sin(state.elapsed * 0.9) + windHeadingPush;
  const tiltDrift = state.driftTilt * driftMul * Math.cos(state.elapsed * 0.7) + windTiltPush;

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
  const gustStress = state.gustStrength * 9.5 * (isHighFriction ? 0.75 : 1.25);
  const totalStress = tiltStress + swingStress + gustStress;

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

  // Rotating currents inside Tempest Crown
  if (level.tempestEye) {
    state.windDirection = normalizeHeading(state.windDirection + 28 * dt);
    state.stormName = 'TEMPEST EYE';
  }

  // Obstacle collision detection along the switchback route (supports moving hazards)
  if (level.obstacles && state.collisionCooldown <= 0 && state.stabilityState !== StabilityState.TIPPED) {
    for (const obs of level.obstacles) {
      const obsT = obs.moving
        ? obs.t + Math.sin(state.elapsed * obs.speed) * obs.range
        : obs.t;
      if (obs.lane === state.lane && Math.abs(state.cargoProgress - obsT) < 0.045) {
        // Impact: jolt tilt, drain cargo balance, trigger shake & flash
        const joltDir = state.tilt >= 0 ? 1 : -1;
        state.tilt = Math.max(physics.tiltMin, Math.min(physics.tiltMax, state.tilt + joltDir * 14));
        state.balancePercent = Math.max(0, state.balancePercent - 38);
        state.shakeTime = 0.42;
        state.hitFlash = 0.7;
        state.collisionCooldown = 1.0;
        state.combo = 0;
        state.justCollided = true;

        if (state.balancePercent <= 0) {
          state.stabilityState = StabilityState.TIPPED;
          state.failReason = 'COLLISION';
        }
        break;
      }
    }
  }

  // Collectible target pickup & combo rewards
  if (state.collectibles && state.stabilityState !== StabilityState.TIPPED) {
    for (const item of state.collectibles) {
      if (!item.collected && item.lane === state.lane && Math.abs(state.cargoProgress - item.t) < 0.05) {
        item.collected = true;
        state.collectedCount += 1;
        state.combo += 1;
        state.score += 50 * state.combo;
        state.justCollected = true;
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
  // Connect storm wind & gusts directly to cargo movement speed (fair drag/boost)
  const windCargoFactor = 1 - state.stormIntensity * 0.18 - state.gustStrength * 0.14;
  const targetCargoSpeed =
    headingDir !== 0
      ? headingDir * baseRouteSpeed * frictionMul * stabilitySpeedFactor * windCargoFactor
      : 0.03 * stabilitySpeedFactor * windCargoFactor;

  const speedSmooth = 1 - Math.exp(-6 * dt);
  state.cargoSpeed += (targetCargoSpeed - state.cargoSpeed) * speedSmooth;
  state.cargoProgress = Math.max(0, Math.min(1, state.cargoProgress + state.cargoSpeed * dt));

  if (state.inZone && state.stabilityState !== StabilityState.TIPPED) {
    state.lockProgress = Math.min(1, state.lockProgress + dt / physics.lockDuration);
  } else {
    state.lockProgress = Math.max(0, state.lockProgress - (dt * physics.lockDecayRate) / physics.lockDuration);
  }
};

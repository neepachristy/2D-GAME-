/**
 * Physics simulation: compass heading, inclinometer tilt, cargo stability/balance,
 * environmental drift, storms, wave surges, fog, tidal pressure zones,
 * magnetic whirlpools, timed gates, collapsing bridges, moving sea mines,
 * switchback cargo movement, collectibles, and lock-on progress.
 */
window.App = window.App || {};

window.App.getGateState = function getGateState(gate, elapsed) {
  const phase = (elapsed % gate.period) / gate.period;
  if (phase < gate.openRatio) return 'OPEN';
  if (phase < gate.openRatio + 0.2) return 'WARNING';
  return 'CLOSED';
};

window.App.getBridgeState = function getBridgeState(bridge, elapsed) {
  const phase = (elapsed % bridge.period) / bridge.period;
  if (phase < 0.55) return 'SOLID';
  if (phase < 0.78) return 'CRACKING';
  return 'COLLAPSED';
};

window.App.updatePhysics = function updatePhysics(state, input, dt) {
  const { CONFIG, normalizeHeading, shortestAngleDiff, StabilityState, getGateState, getBridgeState } = window.App;
  const { physics } = CONFIG;
  const level = window.App.getLevel(state.levelIndex);

  const headingDir = input.getHeadingInput();
  const tiltDir = input.getTiltInput();

  // Clear per-frame advance warning banner
  state.warningBanner = '';

  // Respect level-specific tutorial locks and alternating friction zones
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

  // Smooth fog visibility level per stage
  const targetFog = level.fogLevel || 0;
  state.fogOpacity += (targetFog - state.fogOpacity) * (1 - Math.exp(-1.5 * dt));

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

    if (state.weatherState === 'WARNING') {
      state.warningBanner = `⚠ ${state.stormName || 'STORM'} APPROACHING`;
    }
  }

  // Wave surge cycle (periodic sweeping surge with advance warning)
  if (level.waveSurges) {
    state.waveSurgeTimer -= dt;
    if (state.waveSurgeTimer <= 0) {
      state.waveSurgeActive = !state.waveSurgeActive;
      state.waveSurgeTimer = state.waveSurgeActive ? 2.6 : 7.5;
    }
    const targetSurge = state.waveSurgeActive ? 1.0 : 0.0;
    state.waveSurgeIntensity += (targetSurge - state.waveSurgeIntensity) * (1 - Math.exp(-3.0 * dt));
    if (!state.waveSurgeActive && state.waveSurgeTimer < 2.2) {
      state.warningBanner = state.warningBanner || '⚠ WAVE SURGE INCOMING';
    } else if (state.waveSurgeActive) {
      state.warningBanner = state.warningBanner || '🌊 WAVE SURGE — STEADY TILT!';
    }
  } else {
    state.waveSurgeActive = false;
    state.waveSurgeIntensity = 0;
  }

  // Rotating currents inside Tempest Crown
  if (level.tempestEye) {
    state.windDirection = normalizeHeading(state.windDirection + 28 * dt);
    state.stormName = 'TEMPEST EYE';
  }

  // Wind push vector projected onto tilt & heading (capped fairly inside Tempest Eye)
  const windRad = (state.windDirection * Math.PI) / 180;
  let windForce = state.stormIntensity * 12 + state.gustStrength * 22;
  const inTempestEyeCorridor =
    level.tempestEye && state.cargoProgress >= 0.36 && state.cargoProgress <= 0.64;
  if (level.tempestEye) {
    windForce = Math.min(windForce, 18);
    if (inTempestEyeCorridor && state.lane === 1) {
      windForce *= 0.45;
    }
  }
  const windTiltPush = Math.sin(windRad) * windForce + state.waveSurgeIntensity * 12 * Math.sin(state.elapsed * 4.5);
  const windHeadingPush = Math.cos(windRad) * windForce * 0.6;

  // Tidal pressure zones (lateral tilt pressure + mild drain)
  let tidalTiltPush = 0;
  let tidalStress = 0;
  if (level.tidalZones) {
    for (const tz of level.tidalZones) {
      if (tz.lane === state.lane && state.cargoProgress >= tz.start && state.cargoProgress <= tz.end) {
        tidalTiltPush = tz.pressure;
        tidalStress = 4.5;
        state.warningBanner = state.warningBanner || '⚠ TIDAL PRESSURE ZONE';
        break;
      }
    }
  }

  // Magnetic whirlpools (perturb azimuth compass needle when near)
  let whirlpoolHeadingPush = 0;
  if (level.whirlpools) {
    for (const wp of level.whirlpools) {
      if (wp.lane === state.lane && Math.abs(state.cargoProgress - wp.t) < 0.09) {
        whirlpoolHeadingPush = wp.strength;
        state.warningBanner = state.warningBanner || '🌀 MAGNETIC WHIRLPOOL';
        break;
      }
    }
  }

  // Friction mode: HIGH FRICTION (controlled) vs ZERO FRICTION (slippery momentum)
  const isHighFriction = state.highFriction;
  const frictionMul = isHighFriction ? 1.0 : 1.45;
  const driftMul = isHighFriction ? 1.0 : 1.6;
  const velDamping = isHighFriction ? 1 - Math.exp(-12 * dt) : 1 - Math.exp(-1.4 * dt);

  const headingDrift =
    state.driftHeading * driftMul * Math.sin(state.elapsed * 0.9) +
    windHeadingPush +
    whirlpoolHeadingPush;
  const tiltDrift =
    state.driftTilt * driftMul * Math.cos(state.elapsed * 0.7) +
    windTiltPush +
    tidalTiltPush;

  const targetHeadingVel = headingDir * physics.compassSpeed * frictionMul + headingDrift;
  const targetTiltVel = tiltDir * physics.tiltSpeed * frictionMul + tiltDrift;

  state.headingVelocity += (targetHeadingVel - state.headingVelocity) * velDamping;
  state.tiltVelocity += (targetTiltVel - state.tiltVelocity) * velDamping;

  state.heading = normalizeHeading(state.heading + state.headingVelocity * dt);
  state.tilt = Math.max(
    physics.tiltMin,
    Math.min(physics.tiltMax, state.tilt + state.tiltVelocity * dt)
  );

  // Connect inclinometer angle, plumb-bob swing, gusts, surges & tides to cargo stability
  const absTilt = Math.abs(state.tilt);
  const swingSpeed = Math.abs(state.tiltVelocity);
  const stressMul = isHighFriction ? 1.0 : 1.4;
  const recoveryRate = isHighFriction ? 18 : 6;
  const tiltStress = Math.max(0, absTilt - 18) * 1.15 * stressMul;
  const swingStress = Math.max(0, swingSpeed - 20) * 0.35 * stressMul;
  const gustStress = state.gustStrength * 9.5 * (isHighFriction ? 0.75 : 1.25);
  const surgeStress = state.waveSurgeIntensity * 4.0;
  const totalStress = tiltStress + swingStress + gustStress + surgeStress + tidalStress;

  if (totalStress > 0) {
    state.balancePercent = Math.max(0, state.balancePercent - totalStress * dt);
  } else {
    state.balancePercent = Math.min(100, state.balancePercent + recoveryRate * dt);
  }

  if (state.collisionCooldown > 0) state.collisionCooldown = Math.max(0, state.collisionCooldown - dt);
  if (state.shakeTime > 0) state.shakeTime = Math.max(0, state.shakeTime - dt);
  if (state.hitFlash > 0) state.hitFlash = Math.max(0, state.hitFlash - dt * 2.4);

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

  // Helper to apply a fair collision impact
  const applyImpact = (balanceLoss, joltDeg, reason) => {
    const joltDir = state.tilt >= 0 ? 1 : -1;
    state.tilt = Math.max(physics.tiltMin, Math.min(physics.tiltMax, state.tilt + joltDir * joltDeg));
    state.balancePercent = Math.max(0, state.balancePercent - balanceLoss);
    state.shakeTime = 0.42;
    state.hitFlash = 0.7;
    state.collisionCooldown = 1.05;
    state.combo = 0;
    state.justCollided = true;
    if (state.balancePercent <= 0) {
      state.stabilityState = StabilityState.TIPPED;
      state.failReason = reason;
    }
  };

  // Obstacle & moving sea mine collisions
  if (level.obstacles && state.collisionCooldown <= 0 && state.stabilityState !== StabilityState.TIPPED) {
    for (const obs of level.obstacles) {
      const obsT = obs.moving
        ? obs.t + Math.sin(state.elapsed * obs.speed) * obs.range
        : obs.t;
      if (obs.lane === state.lane && Math.abs(state.cargoProgress - obsT) < 0.045) {
        applyImpact(obs.type === 'mine' ? 42 : 34, obs.type === 'mine' ? 16 : 12, 'COLLISION');
        break;
      }
    }
  }

  // Timed gate collision / clean passage bonus / advance warning
  if (level.timedGates && state.stabilityState !== StabilityState.TIPPED) {
    level.timedGates.forEach((gate, idx) => {
      const gs = getGateState(gate, state.elapsed);
      const dist = Math.abs(state.cargoProgress - gate.t);
      if (gate.lane === state.lane && dist < 0.09 && gs === 'WARNING') {
        state.warningBanner = state.warningBanner || '⚠ TIMED GATE CLOSING!';
      }
      if (gate.lane === state.lane && dist < 0.032) {
        if (gs === 'CLOSED' && state.collisionCooldown <= 0) {
          applyImpact(30, 12, 'COLLISION');
        } else if (gs === 'OPEN' && !state.gateBonusGiven[idx]) {
          state.gateBonusGiven[idx] = true;
          state.score += 25;
          state.justCollected = true;
        }
      }
    });
  }

  // Collapsing bridge warning & hazard
  if (level.collapsingBridges && state.stabilityState !== StabilityState.TIPPED) {
    for (const br of level.collapsingBridges) {
      const bs = getBridgeState(br, state.elapsed);
      const onBridge = br.lane === state.lane && state.cargoProgress >= br.start && state.cargoProgress <= br.end;
      if (onBridge && bs === 'CRACKING') {
        state.warningBanner = state.warningBanner || '⚠ BRIDGE COLLAPSING!';
      } else if (onBridge && bs === 'COLLAPSED' && state.collisionCooldown <= 0) {
        applyImpact(32, 13, 'COLLISION');
      }
    }
  }

  // Collectible target pickup & combo rewards (generous 0.06 window)
  if (state.collectibles && state.stabilityState !== StabilityState.TIPPED) {
    for (const item of state.collectibles) {
      if (!item.collected && item.lane === state.lane && Math.abs(state.cargoProgress - item.t) < 0.06) {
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
  state.inZone = headingError <= state.headingTolerance && tiltError <= state.tiltTolerance;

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
  const windCargoFactor = 1 - state.stormIntensity * 0.18 - state.gustStrength * 0.12 - state.waveSurgeIntensity * 0.1;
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

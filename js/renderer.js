/**
 * Full-screen responsive Canvas 2D renderer with:
 * - Dark navy nautical chart background
 * - Central rotating azimuth compass needle & degree angle indicators
 * - Responsive plumb-bob inclinometer positioned clear of the navigation route
 */
window.App = window.App || {};

window.App.Renderer = class Renderer {
  constructor(canvas) {
    this.canvas = canvas;
    this.ctx = canvas.getContext('2d');
    this.width = 0;
    this.height = 0;
    this.dpr = 1;

    // Smoothed visual values for fluid needle & plumb-bob motion
    this.visualHeading = 0;
    this.visualTilt = 0;
    this.bobVelocity = 0;
    this.animTime = 0;
  }

  resize() {
    this.dpr = Math.min(window.devicePixelRatio || 1, 2);
    this.width = window.innerWidth;
    this.height = window.innerHeight;

    this.canvas.width = Math.round(this.width * this.dpr);
    this.canvas.height = Math.round(this.height * this.dpr);
    this.ctx.setTransform(this.dpr, 0, 0, this.dpr, 0, 0);
  }

  stepAnimation(state, dt) {
    this.animTime += dt;

    // Smooth compass needle
    const smooth = 1 - Math.exp(-14 * dt);
    const headingDelta = window.App.shortestAngleDiff(this.visualHeading, state.heading);
    this.visualHeading = (this.visualHeading + headingDelta * smooth + 360) % 360;

    // Spring-damped plumb-bob physics for responsive swing
    const stiffness = 65;
    const damping = 9;
    const accel = (state.tilt - this.visualTilt) * stiffness - this.bobVelocity * damping;
    this.bobVelocity += accel * dt;
    this.visualTilt += this.bobVelocity * dt;
  }

  render(state) {
    const { ctx, width, height } = this;

    ctx.clearRect(0, 0, width, height);

    ctx.save();
    // Screen shake on obstacle collision / tipping
    if (state.shakeTime > 0) {
      const mag = state.shakeTime * 16;
      ctx.translate((Math.random() - 0.5) * mag, (Math.random() - 0.5) * mag);
    }

    // 1. Nautical chart background
    window.App.drawNauticalChart(ctx, width, height, this.animTime);

    // Darker stormy ocean vignette during Tempest Crown
    const activeLevel = window.App.getLevel(state.levelIndex);
    if (activeLevel.tempestEye) {
      const stormGrad = ctx.createRadialGradient(
        width * 0.5, height * 0.24, 30,
        width * 0.5, height * 0.5, Math.max(width, height) * 0.72
      );
      stormGrad.addColorStop(0, 'rgba(6, 20, 38, 0.22)');
      stormGrad.addColorStop(1, 'rgba(1, 5, 14, 0.52)');
      ctx.fillStyle = stormGrad;
      ctx.fillRect(0, 0, width, height);

      // Periodic subtle lightning bolt & flash
      const boltCycle = this.animTime % 5.5;
      if (boltCycle > 5.22 && boltCycle < 5.42) {
        const bx = width * (0.28 + Math.floor(this.animTime / 5.5) % 3 * 0.22);
        ctx.save();
        ctx.fillStyle = 'rgba(224, 242, 254, 0.14)';
        ctx.fillRect(0, 0, width, height);

        ctx.strokeStyle = 'rgba(224, 242, 254, 0.85)';
        ctx.lineWidth = 2.5;
        ctx.beginPath();
        ctx.moveTo(bx, 0);
        ctx.lineTo(bx - 18, height * 0.14);
        ctx.lineTo(bx + 12, height * 0.26);
        ctx.lineTo(bx - 22, height * 0.42);
        ctx.stroke();
        ctx.restore();
      }
    }

    // 2. Layout: central azimuth compass with unobstructed route,
    //    and plumb-bob inclinometer tucked cleanly to the right side
    const topSafe = 86;
    const bottomSafe = 90;
    const usableH = Math.max(220, height - topSafe - bottomSafe);
    const centerY = topSafe + usableH * 0.5;
    const compassRadius = Math.max(96, Math.min(196, usableH * 0.43, width * 0.24));
    const compassX = width * 0.5;

    // Plumb-bob inclinometer placed off-center to keep the main navigation route clear
    const inclinoRadius = Math.max(66, Math.min(118, compassRadius * 0.62));
    const inclinoX = Math.min(width - inclinoRadius - 32, compassX + compassRadius + inclinoRadius + 58);
    const inclinoY = centerY;

    // 3. Draw switchback navigation route & animated cargo vessel
    this._drawSwitchbackRoute(ctx, width, height, state);

    // 4. Draw navigation route line & active lane indicator
    this._drawRouteLine(ctx, compassX, centerY, compassRadius, state);

    // 4. Draw central rotating azimuth compass & angle indicators
    this._drawCentralAzimuthCompass(ctx, compassX, centerY, compassRadius, state);

    // 5. Draw responsive plumb-bob inclinometer (clearly visible, never covers the route)
    this._drawPlumbBobInclinometer(ctx, inclinoX, inclinoY, inclinoRadius, state);

    // 6. Compact on-canvas keyboard controls & active mode pill (bottom-left above footer)
    this._drawControlsBar(ctx, state);

    // 7. Weather & wind indicator + storm streaks
    this._drawWeatherEffects(ctx, width, height, state);

    // 8. Soft drifting fog overlay (scaled by level fogLevel)
    if (state.fogOpacity > 0.01) {
      ctx.save();
      const fogGrad = ctx.createRadialGradient(
        width * 0.5, height * 0.5, Math.min(width, height) * 0.12,
        width * 0.5, height * 0.5, Math.max(width, height) * 0.72
      );
      fogGrad.addColorStop(0, `rgba(148, 179, 204, ${state.fogOpacity * 0.12})`);
      fogGrad.addColorStop(1, `rgba(18, 36, 54, ${state.fogOpacity * 0.55})`);
      ctx.fillStyle = fogGrad;
      ctx.fillRect(0, 0, width, height);
      ctx.restore();
    }

    // 9. Sweeping wave surge crest band
    if (state.waveSurgeIntensity > 0.05) {
      const waveX = ((this.animTime * 280) % (width + 200)) - 100;
      ctx.save();
      const wg = ctx.createLinearGradient(waveX - 60, 0, waveX + 60, 0);
      wg.addColorStop(0, 'rgba(45, 212, 191, 0)');
      wg.addColorStop(0.5, `rgba(186, 230, 253, ${0.22 * state.waveSurgeIntensity})`);
      wg.addColorStop(1, 'rgba(45, 212, 191, 0)');
      ctx.fillStyle = wg;
      ctx.fillRect(waveX - 60, 0, 120, height);
      ctx.restore();
    }

    // 10. Advance warning banner (top-center below HUD)
    if (state.warningBanner) {
      ctx.save();
      ctx.font = 'bold 12px ui-monospace, monospace';
      const tw = ctx.measureText(state.warningBanner).width + 30;
      const bx = width * 0.5 - tw * 0.5;
      const by = 92;
      ctx.fillStyle = 'rgba(120, 30, 20, 0.85)';
      ctx.strokeStyle = '#f59e0b';
      ctx.lineWidth = 1.5;
      ctx.fillRect(bx, by, tw, 28);
      ctx.strokeRect(bx, by, tw, 28);
      ctx.fillStyle = '#fde68a';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText(state.warningBanner, width * 0.5, by + 14);
      ctx.restore();
    }

    // Red impact flash overlay on collision
    if (state.hitFlash > 0) {
      ctx.fillStyle = `rgba(239, 68, 68, ${state.hitFlash * 0.35})`;
      ctx.fillRect(0, 0, width, height);
    }

    ctx.restore();
  }

  /**
   * Computes a smooth switchback waypoint polyline across the chart
   * and returns the cargo vessel's current position and tangent angle.
   */
  _getSwitchbackPoints(width, height, state) {
    const laneOffsetY = (state.lane - 1) * 14;
    const altShift = state.pathMode === 'ALT' ? 1 : 0;

    const raw = [
      { x: 0.08, y: 0.72 },
      { x: 0.24, y: altShift ? 0.56 : 0.62 },
      { x: 0.16, y: altShift ? 0.42 : 0.46 },
      { x: 0.34, y: altShift ? 0.28 : 0.33 },
      { x: 0.5, y: 0.24 },
      { x: 0.66, y: altShift ? 0.32 : 0.28 },
      { x: 0.78, y: altShift ? 0.52 : 0.46 },
      { x: 0.88, y: altShift ? 0.66 : 0.58 },
    ];

    return raw.map((p) => ({
      x: p.x * width,
      y: p.y * height + laneOffsetY,
    }));
  }

  _samplePolyline(pts, t) {
    const segs = pts.length - 1;
    const clamped = Math.max(0, Math.min(1, t));
    const scaled = clamped * segs;
    const idx = Math.min(segs - 1, Math.floor(scaled));
    const localT = scaled - idx;
    const a = pts[idx];
    const b = pts[idx + 1];
    return {
      x: a.x + (b.x - a.x) * localT,
      y: a.y + (b.y - a.y) * localT,
      angle: Math.atan2(b.y - a.y, b.x - a.x),
    };
  }

  _drawSwitchbackRoute(ctx, width, height, state) {
    const pts = this._getSwitchbackPoints(width, height, state);

    // Subtle track bed
    ctx.save();
    ctx.beginPath();
    pts.forEach((p, i) => (i === 0 ? ctx.moveTo(p.x, p.y) : ctx.lineTo(p.x, p.y)));
    ctx.strokeStyle = 'rgba(11, 24, 41, 0.55)';
    ctx.lineWidth = 10;
    ctx.lineJoin = 'round';
    ctx.lineCap = 'round';
    ctx.stroke();

    // Dashed active route line
    ctx.setLineDash(state.pathMode === 'DIRECT' ? [10, 8] : [5, 9]);
    ctx.lineDashOffset = -this.animTime * 20;
    ctx.strokeStyle =
      state.pathMode === 'DIRECT'
        ? 'rgba(45, 212, 191, 0.55)'
        : 'rgba(212, 175, 55, 0.6)';
    ctx.lineWidth = 2.5;
    ctx.stroke();
    ctx.restore();

    // Start & end markers
    const start = pts[0];
    const end = pts[pts.length - 1];
    ctx.save();
    ctx.beginPath();
    ctx.arc(start.x, start.y, 5, 0, Math.PI * 2);
    ctx.fillStyle = '#2dd4bf';
    ctx.fill();

    ctx.beginPath();
    ctx.arc(end.x, end.y, 7, 0, Math.PI * 2);
    ctx.fillStyle = '#22c55e';
    ctx.fill();
    ctx.strokeStyle = '#d4af37';
    ctx.lineWidth = 2;
    ctx.stroke();
    ctx.restore();

    // Draw nautical obstacles (rocks & buoys) along the switchback lanes
    const level = window.App.getLevel(state.levelIndex);
    if (level.tempestEye) {
      // Safe corridor highlight along the center lane through the Tempest Eye
      const safePts = this._getSwitchbackPoints(width, height, { ...state, lane: 1 });
      ctx.save();
      ctx.beginPath();
      for (let i = 0; i <= 20; i++) {
        const t = 0.36 + (i / 20) * (0.64 - 0.36);
        const sp = this._samplePolyline(safePts, t);
        if (i === 0) ctx.moveTo(sp.x, sp.y);
        else ctx.lineTo(sp.x, sp.y);
      }
      ctx.strokeStyle = 'rgba(45, 212, 191, 0.28)';
      ctx.lineWidth = 20;
      ctx.lineCap = 'round';
      ctx.stroke();
      ctx.restore();

      ctx.save();
      ctx.translate(width * 0.5, height * 0.24);
      for (let i = 0; i < 3; i++) {
        ctx.beginPath();
        ctx.arc(0, 0, 26 + i * 18, this.animTime * (1.2 - i * 0.25), this.animTime * (1.2 - i * 0.25) + Math.PI * 1.4);
        ctx.strokeStyle = i === 0 ? 'rgba(239, 68, 68, 0.5)' : 'rgba(45, 212, 191, 0.35)';
        ctx.lineWidth = 2;
        ctx.stroke();
      }
      ctx.restore();
    }

    if (level.tidalZones) {
      for (const tz of level.tidalZones) {
        const tzPts = this._getSwitchbackPoints(width, height, { ...state, lane: tz.lane });
        ctx.save();
        ctx.beginPath();
        for (let i = 0; i <= 14; i++) {
          const t = tz.start + (i / 14) * (tz.end - tz.start);
          const p = this._samplePolyline(tzPts, t);
          if (i === 0) ctx.moveTo(p.x, p.y);
          else ctx.lineTo(p.x, p.y);
        }
        ctx.strokeStyle = 'rgba(56, 189, 248, 0.28)';
        ctx.lineWidth = 14;
        ctx.lineCap = 'round';
        ctx.stroke();
        ctx.restore();
      }
    }

    if (level.collapsingBridges) {
      for (const br of level.collapsingBridges) {
        const bs = window.App.getBridgeState(br, state.elapsed || this.animTime);
        const brPts = this._getSwitchbackPoints(width, height, { ...state, lane: br.lane });
        ctx.save();
        ctx.beginPath();
        for (let i = 0; i <= 10; i++) {
          const t = br.start + (i / 10) * (br.end - br.start);
          const p = this._samplePolyline(brPts, t);
          if (i === 0) ctx.moveTo(p.x, p.y);
          else ctx.lineTo(p.x, p.y);
        }
        ctx.strokeStyle = bs === 'COLLAPSED'
          ? 'rgba(239, 68, 68, 0.55)'
          : bs === 'CRACKING'
            ? 'rgba(245, 158, 11, 0.75)'
            : 'rgba(212, 175, 55, 0.7)';
        ctx.lineWidth = bs === 'COLLAPSED' ? 4 : 9;
        ctx.setLineDash(bs === 'COLLAPSED' ? [4, 8] : []);
        ctx.stroke();
        ctx.restore();
      }
    }

    if (level.whirlpools) {
      for (const wp of level.whirlpools) {
        const wpPts = this._getSwitchbackPoints(width, height, { ...state, lane: wp.lane });
        const pos = this._samplePolyline(wpPts, wp.t);
        ctx.save();
        ctx.translate(pos.x, pos.y);
        for (let i = 0; i < 2; i++) {
          ctx.beginPath();
          ctx.arc(0, 0, 12 + i * 7, this.animTime * 2.4 + i, this.animTime * 2.4 + i + Math.PI * 1.4);
          ctx.strokeStyle = i === 0 ? 'rgba(167, 139, 250, 0.8)' : 'rgba(45, 212, 191, 0.5)';
          ctx.lineWidth = 2;
          ctx.stroke();
        }
        ctx.restore();
      }
    }

    if (level.timedGates) {
      for (const gate of level.timedGates) {
        const gs = window.App.getGateState(gate, state.elapsed || this.animTime);
        const gPts = this._getSwitchbackPoints(width, height, { ...state, lane: gate.lane });
        const pos = this._samplePolyline(gPts, gate.t);
        ctx.save();
        ctx.translate(pos.x, pos.y);
        ctx.rotate(pos.angle + Math.PI * 0.5);
        ctx.strokeStyle = gs === 'OPEN' ? '#22c55e' : gs === 'WARNING' ? '#f59e0b' : '#ef4444';
        ctx.lineWidth = gs === 'OPEN' ? 2.5 : 5;
        ctx.beginPath();
        ctx.moveTo(-12, 0);
        ctx.lineTo(12, 0);
        ctx.stroke();
        ctx.restore();
      }
    }

    if (level.obstacles) {
      for (const obs of level.obstacles) {
        const obsState = { ...state, lane: obs.lane };
        const obsPts = this._getSwitchbackPoints(width, height, obsState);
        const obsT = obs.moving
          ? obs.t + Math.sin((state.elapsed || 0) * obs.speed) * obs.range
          : obs.t;
        const pos = this._samplePolyline(obsPts, obsT);

        ctx.save();
        ctx.translate(pos.x, pos.y);
        // Warning halo
        ctx.beginPath();
        ctx.arc(0, 0, obs.type === 'mine' ? 14 : 12, 0, Math.PI * 2);
        ctx.fillStyle = obs.type === 'buoy'
          ? 'rgba(245, 158, 11, 0.24)'
          : 'rgba(239, 68, 68, 0.26)';
        ctx.fill();

        // Spikes for moving sea mines
        if (obs.type === 'mine') {
          ctx.strokeStyle = '#fca5a5';
          ctx.lineWidth = 1.6;
          for (let s = 0; s < 6; s++) {
            const a = (s / 6) * Math.PI * 2 + this.animTime * 1.2;
            ctx.beginPath();
            ctx.moveTo(Math.cos(a) * 5, Math.sin(a) * 5);
            ctx.lineTo(Math.cos(a) * 10, Math.sin(a) * 10);
            ctx.stroke();
          }
        }

        // Obstacle core icon
        ctx.beginPath();
        ctx.arc(0, 0, 6, 0, Math.PI * 2);
        ctx.fillStyle = obs.type === 'buoy' ? '#f59e0b' : obs.type === 'mine' ? '#b91c1c' : '#ef4444';
        ctx.fill();
        ctx.strokeStyle = '#071220';
        ctx.lineWidth = 1.5;
        ctx.stroke();
        ctx.restore();
      }
    }

    // Draw collectible targets (golden glowing stars) along the switchback lanes
    if (state.collectibles) {
      for (const item of state.collectibles) {
        if (item.collected) continue;
        const itemState = { ...state, lane: item.lane };
        const itemPts = this._getSwitchbackPoints(width, height, itemState);
        const pos = this._samplePolyline(itemPts, item.t);
        const pulse = 1 + 0.16 * Math.sin(this.animTime * 5 + item.t * 10);

        ctx.save();
        ctx.translate(pos.x, pos.y);
        ctx.scale(pulse, pulse);
        ctx.beginPath();
        ctx.arc(0, 0, 11, 0, Math.PI * 2);
        ctx.fillStyle = 'rgba(212, 175, 55, 0.25)';
        ctx.fill();

        ctx.fillStyle = '#f3d26c';
        ctx.font = 'bold 14px system-ui, sans-serif';
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.fillText('★', 0, 1);
        ctx.restore();
      }
    }

    // Cargo vessel positioned along the switchback route
    const cargo = this._samplePolyline(pts, state.cargoProgress);
    const stabilityColor =
      state.stabilityState === 'STABLE'
        ? '#22c55e'
        : state.stabilityState === 'CAUTION'
          ? '#f59e0b'
          : '#ef4444';

    ctx.save();
    ctx.translate(cargo.x, cargo.y);
    ctx.rotate(cargo.angle + (this.visualTilt * Math.PI) / 180 * 0.25);

    // Stability halo
    ctx.beginPath();
    ctx.arc(0, 0, 16, 0, Math.PI * 2);
    ctx.fillStyle =
      state.stabilityState === 'STABLE'
        ? 'rgba(34, 197, 94, 0.16)'
        : state.stabilityState === 'CAUTION'
          ? 'rgba(245, 158, 11, 0.22)'
          : 'rgba(239, 68, 68, 0.28)';
    ctx.fill();

    // Hull shape
    ctx.beginPath();
    ctx.moveTo(14, 0);
    ctx.lineTo(4, -7);
    ctx.lineTo(-12, -6);
    ctx.lineTo(-10, 0);
    ctx.lineTo(-12, 6);
    ctx.lineTo(4, 7);
    ctx.closePath();
    ctx.fillStyle = '#d4af37';
    ctx.fill();
    ctx.strokeStyle = stabilityColor;
    ctx.lineWidth = 1.6;
    ctx.stroke();

    // Cargo deck crate
    ctx.fillStyle = '#2dd4bf';
    ctx.fillRect(-5, -3.5, 8, 7);
    ctx.restore();
  }

  _drawWeatherEffects(ctx, width, height, state) {
    // Diagonal wind/storm streaks across the chart when stormIntensity > 0.05
    if (state.stormIntensity > 0.05) {
      const windRad = (state.windDirection * Math.PI) / 180;
      const count = Math.round(14 + state.stormIntensity * 34);
      const len = 18 + state.stormIntensity * 32 + state.gustStrength * 20;

      ctx.save();
      ctx.strokeStyle =
        state.weatherState === 'ACTIVE'
          ? `rgba(226, 232, 240, ${0.18 + state.gustStrength * 0.22})`
          : `rgba(45, 212, 191, ${0.12 * state.stormIntensity})`;
      ctx.lineWidth = 1.2;

      for (let i = 0; i < count; i++) {
        const px = ((i * 197 + this.animTime * (160 + state.stormIntensity * 260) * Math.cos(windRad)) % width + width) % width;
        const py = ((i * 131 + this.animTime * (160 + state.stormIntensity * 260) * Math.sin(windRad)) % height + height) % height;
        ctx.beginPath();
        ctx.moveTo(px, py);
        ctx.lineTo(px + Math.cos(windRad) * len, py + Math.sin(windRad) * len);
        ctx.stroke();
      }
      ctx.restore();
    }

    // Weather status badge (top-left below HUD)
    const badgeX = 18;
    const badgeY = 92;
    const weatherColor =
      state.weatherState === 'ACTIVE'
        ? '#ef4444'
        : state.weatherState === 'WARNING'
          ? '#f59e0b'
          : state.weatherState === 'CLEARING'
            ? '#22c55e'
            : '#2dd4bf';

    ctx.save();
    ctx.fillStyle = 'rgba(7, 18, 32, 0.78)';
    ctx.strokeStyle = weatherColor;
    ctx.lineWidth = 1.2;
    ctx.fillRect(badgeX, badgeY, 174, 48);
    ctx.strokeRect(badgeX, badgeY, 174, 48);

    // Wind compass arrow
    const ax = badgeX + 26;
    const ay = badgeY + 24;
    ctx.save();
    ctx.translate(ax, ay);
    ctx.rotate((state.windDirection * Math.PI) / 180);
    ctx.beginPath();
    ctx.moveTo(11, 0);
    ctx.lineTo(-7, -5);
    ctx.lineTo(-4, 0);
    ctx.lineTo(-7, 5);
    ctx.closePath();
    ctx.fillStyle = weatherColor;
    ctx.fill();
    ctx.restore();

    ctx.fillStyle = weatherColor;
    ctx.font = 'bold 11px ui-monospace, monospace';
    ctx.textAlign = 'left';
    ctx.textBaseline = 'middle';
    const stormTitle = state.stormName && state.weatherState !== 'CLEAR'
      ? state.stormName
      : `STORM: ${state.weatherState}`;
    ctx.fillText(stormTitle, badgeX + 48, badgeY + 15);

    ctx.fillStyle = 'rgba(226, 232, 240, 0.8)';
    ctx.font = '10px ui-monospace, monospace';
    const pct = Math.round(state.stormIntensity * 100);
    ctx.fillText(`WIND ${Math.round(state.windDirection)}°  ${pct}%`, badgeX + 48, badgeY + 30);

    // Mini storm intensity bar
    ctx.fillStyle = 'rgba(30, 41, 59, 0.9)';
    ctx.fillRect(badgeX + 48, badgeY + 39, 114, 4);
    ctx.fillStyle = weatherColor;
    ctx.fillRect(badgeX + 48, badgeY + 39, 114 * state.stormIntensity, 4);
    ctx.restore();
  }

  _drawControlsBar(ctx, state) {
    const laneNames = ['PORT', 'CENTER', 'STARBOARD'];
    const frictionLabel = state.highFriction ? 'HIGH FRICTION' : 'ZERO FRICTION';
    const x = 18;
    const y = this.height - 114;

    ctx.save();
    ctx.textAlign = 'left';
    ctx.textBaseline = 'middle';

    ctx.font = '700 11px ui-monospace, monospace';
    const statusText = `LANE [Q/E]: ${laneNames[state.lane]}   •   PATH [C]: ${state.pathMode}   •   [F]: ${frictionLabel}`;
    ctx.font = '600 10.5px system-ui, -apple-system, sans-serif';
    const keysText = `GUIDE:  W/S Movement   |   A/D or Arrows Inclination   |   Q/E Lane   |   C Path   |   F Friction`;

    ctx.font = '700 11px ui-monospace, monospace';
    const w1 = ctx.measureText(statusText).width;
    ctx.font = '600 10.5px system-ui, -apple-system, sans-serif';
    const w2 = ctx.measureText(keysText).width;
    const boxW = Math.min(this.width - 36, Math.max(w1, w2) + 28);
    const boxH = 44;

    ctx.fillStyle = 'rgba(7, 18, 32, 0.84)';
    ctx.strokeStyle = state.highFriction
      ? 'rgba(45, 212, 191, 0.4)'
      : 'rgba(245, 158, 11, 0.6)';
    ctx.lineWidth = 1.2;
    ctx.fillRect(x, y - 24, boxW, boxH);
    ctx.strokeRect(x, y - 24, boxW, boxH);

    ctx.font = '700 11px ui-monospace, monospace';
    ctx.fillStyle = state.highFriction ? '#2dd4bf' : '#f59e0b';
    ctx.fillText(statusText, x + 14, y - 10);

    ctx.font = '600 10.5px system-ui, -apple-system, sans-serif';
    ctx.fillStyle = 'rgba(226, 232, 240, 0.88)';
    ctx.fillText(keysText, x + 14, y + 8);
    ctx.restore();
  }

  _drawRouteLine(ctx, cx, cy, r, state) {
    const { colors } = window.App.CONFIG;
    const targetRad = ((state.targetHeading - 90) * Math.PI) / 180;
    const outerLen = Math.max(this.width, this.height) * 0.55;

    ctx.save();
    const perpRad = targetRad + Math.PI * 0.5;
    const laneOffset = (state.lane - 1) * 18;
    const ox = Math.cos(perpRad) * laneOffset;
    const oy = Math.sin(perpRad) * laneOffset;

    ctx.setLineDash(state.pathMode === 'DIRECT' ? [8, 8] : [4, 10]);
    ctx.lineDashOffset = -this.animTime * (state.pathMode === 'DIRECT' ? 22 : 14);
    ctx.strokeStyle = state.inZone
      ? 'rgba(34, 197, 94, 0.55)'
      : state.pathMode === 'DIRECT'
        ? 'rgba(45, 212, 191, 0.35)'
        : 'rgba(212, 175, 55, 0.45)';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(cx + ox + Math.cos(targetRad) * (r + 18), cy + oy + Math.sin(targetRad) * (r + 18));
    ctx.lineTo(cx + ox + Math.cos(targetRad) * outerLen, cy + oy + Math.sin(targetRad) * outerLen);
    ctx.stroke();
    ctx.restore();

    // Target bearing beacon marker on outer edge of compass ring
    const bx = cx + Math.cos(targetRad) * (r + 22);
    const by = cy + Math.sin(targetRad) * (r + 22);
    ctx.save();
    ctx.beginPath();
    ctx.arc(bx, by, 5, 0, Math.PI * 2);
    ctx.fillStyle = state.inZone ? colors.target : colors.turquoise;
    ctx.fill();
    ctx.restore();
  }

  _drawCentralAzimuthCompass(ctx, cx, cy, r, state) {
    const { colors } = window.App.CONFIG;
    ctx.save();
    ctx.translate(cx, cy);

    // Subtle lock-on glow
    if (state.inZone) {
      const pulse = 0.22 + 0.14 * Math.sin(this.animTime * 8);
      ctx.beginPath();
      ctx.arc(0, 0, r + 24, 0, Math.PI * 2);
      ctx.fillStyle = `rgba(34, 197, 94, ${pulse})`;
      ctx.fill();
    }

    // Outer brass/gold bezel ring (translucent inner face so chart stays visible)
    ctx.beginPath();
    ctx.arc(0, 0, r + 14, 0, Math.PI * 2);
    ctx.fillStyle = 'rgba(11, 24, 41, 0.65)';
    ctx.fill();
    ctx.lineWidth = 2.5;
    ctx.strokeStyle = state.inZone ? colors.target : colors.gold;
    ctx.stroke();

    // Inner turquoise decorative ring
    ctx.beginPath();
    ctx.arc(0, 0, r, 0, Math.PI * 2);
    ctx.strokeStyle = 'rgba(45, 212, 191, 0.45)';
    ctx.lineWidth = 1.5;
    ctx.stroke();

    // Target heading tolerance arc
    const targetRad = ((state.targetHeading - 90) * Math.PI) / 180;
    const tolRad = (state.headingTolerance * Math.PI) / 180;
    ctx.beginPath();
    ctx.arc(0, 0, r - 9, targetRad - tolRad, targetRad + tolRad);
    ctx.strokeStyle = state.inZone ? colors.target : 'rgba(34, 197, 94, 0.55)';
    ctx.lineWidth = Math.max(8, r * 0.065);
    ctx.stroke();

    // Fine angle indicator ticks (every 5°, medium every 15°, major every 45°)
    for (let deg = 0; deg < 360; deg += 5) {
      const rad = ((deg - 90) * Math.PI) / 180;
      const isCardinal = deg % 90 === 0;
      const isMajor = deg % 45 === 0;
      const isMed = deg % 15 === 0;
      const inner = isCardinal
        ? r * 0.8
        : isMajor
          ? r * 0.84
          : isMed
            ? r * 0.89
            : r * 0.94;

      ctx.beginPath();
      ctx.moveTo(Math.cos(rad) * inner, Math.sin(rad) * inner);
      ctx.lineTo(Math.cos(rad) * (r - 2), Math.sin(rad) * (r - 2));
      ctx.strokeStyle = isCardinal
        ? colors.gold
        : isMajor
          ? colors.tickMajor
          : isMed
            ? 'rgba(45, 212, 191, 0.7)'
            : 'rgba(142, 160, 181, 0.35)';
      ctx.lineWidth = isCardinal ? 2.8 : isMajor ? 2 : isMed ? 1.4 : 0.8;
      ctx.stroke();

      // Numeric angle indicators every 30° (skip cardinals which get N/E/S/W)
      if (isCardinal) {
        const label = deg === 0 ? 'N' : deg === 90 ? 'E' : deg === 180 ? 'S' : 'W';
        ctx.fillStyle = deg === 0 ? colors.danger : colors.gold;
        ctx.font = `bold ${Math.max(13, Math.round(r * 0.105))}px system-ui, sans-serif`;
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.fillText(label, Math.cos(rad) * (r * 0.69), Math.sin(rad) * (r * 0.69));
      } else if (deg % 30 === 0) {
        ctx.fillStyle = 'rgba(226, 232, 240, 0.75)';
        ctx.font = `${Math.max(9, Math.round(r * 0.058))}px ui-monospace, monospace`;
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.fillText(`${deg}°`, Math.cos(rad) * (r * 0.74), Math.sin(rad) * (r * 0.74));
      }
    }

    // Lock progress arc around inner hub
    const hubR = Math.max(22, r * 0.15);
    ctx.beginPath();
    ctx.arc(0, 0, hubR, 0, Math.PI * 2);
    ctx.fillStyle = 'rgba(7, 18, 32, 0.9)';
    ctx.fill();
    ctx.lineWidth = 3;
    ctx.strokeStyle = 'rgba(212, 175, 55, 0.25)';
    ctx.stroke();

    if (state.lockProgress > 0) {
      ctx.beginPath();
      ctx.arc(0, 0, hubR, -Math.PI / 2, -Math.PI / 2 + state.lockProgress * Math.PI * 2);
      ctx.strokeStyle = colors.target;
      ctx.lineWidth = 3.5;
      ctx.stroke();
    }

    // Central rotating azimuth needle
    const headingRad = ((this.visualHeading - 90) * Math.PI) / 180;
    ctx.save();
    ctx.rotate(headingRad);

    // North-pointing turquoise/gold needle
    ctx.beginPath();
    ctx.moveTo(r * 0.84, 0);
    ctx.lineTo(0, -r * 0.062);
    ctx.lineTo(hubR * 0.55, 0);
    ctx.lineTo(0, r * 0.062);
    ctx.closePath();
    ctx.fillStyle = colors.turquoise;
    ctx.fill();
    ctx.lineWidth = 1.2;
    ctx.strokeStyle = colors.gold;
    ctx.stroke();

    // South counterweight tail
    ctx.beginPath();
    ctx.moveTo(-r * 0.66, 0);
    ctx.lineTo(0, -r * 0.048);
    ctx.lineTo(-hubR * 0.45, 0);
    ctx.lineTo(0, r * 0.048);
    ctx.closePath();
    ctx.fillStyle = 'rgba(212, 175, 55, 0.55)';
    ctx.fill();
    ctx.restore();

    // Center pivot readout
    ctx.fillStyle = state.inZone ? colors.target : colors.gold;
    ctx.font = `bold ${Math.max(10, Math.round(hubR * 0.42))}px ui-monospace, monospace`;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(state.inZone ? 'LOCK' : `${String(Math.round(this.visualHeading) % 360).padStart(3, '0')}°`, 0, 0);

    // Subtle label below compass
    ctx.fillStyle = colors.gold;
    ctx.font = '700 11px system-ui, sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText('AZIMUTH COMPASS', 0, r + 32);

    ctx.restore();
  }

  _drawPlumbBobInclinometer(ctx, cx, cy, r, state) {
    const { colors } = window.App.CONFIG;
    ctx.save();
    ctx.translate(cx, cy);

    // Semi-transparent instrument housing so the chart remains visible behind it
    ctx.beginPath();
    ctx.arc(0, 0, r + 10, 0, Math.PI * 2);
    ctx.fillStyle = 'rgba(9, 22, 38, 0.78)';
    ctx.fill();
    ctx.lineWidth = 2;
    ctx.strokeStyle = state.inZone ? colors.target : colors.gold;
    ctx.stroke();

    // Bottom protractor arc (-45° to +45°)
    const arcR = r * 0.86;
    const minRad = Math.PI * 0.5 - (window.App.CONFIG.physics.tiltMax * Math.PI) / 180;
    const maxRad = Math.PI * 0.5 - (window.App.CONFIG.physics.tiltMin * Math.PI) / 180;

    ctx.beginPath();
    ctx.arc(0, -r * 0.12, arcR, minRad, maxRad);
    ctx.strokeStyle = 'rgba(45, 212, 191, 0.45)';
    ctx.lineWidth = 2;
    ctx.stroke();

    // Target inclination tolerance arc on the protractor
    const pivotY = -r * 0.12;
    const targetRad = Math.PI * 0.5 - (state.targetTilt * Math.PI) / 180;
    const tolRad = (state.tiltTolerance * Math.PI) / 180;
    ctx.beginPath();
    ctx.arc(0, pivotY, arcR, targetRad - tolRad, targetRad + tolRad);
    ctx.strokeStyle = state.inZone ? colors.target : 'rgba(34, 197, 94, 0.65)';
    ctx.lineWidth = 9;
    ctx.stroke();

    // Angle tick marks along the protractor arc
    for (let deg = -45; deg <= 45; deg += 15) {
      const a = Math.PI * 0.5 - (deg * Math.PI) / 180;
      const isZero = deg === 0;
      const inner = isZero ? arcR - 14 : arcR - 9;
      ctx.beginPath();
      ctx.moveTo(Math.cos(a) * inner, pivotY + Math.sin(a) * inner);
      ctx.lineTo(Math.cos(a) * (arcR + 3), pivotY + Math.sin(a) * (arcR + 3));
      ctx.strokeStyle = isZero ? colors.gold : 'rgba(226, 232, 240, 0.6)';
      ctx.lineWidth = isZero ? 2 : 1.2;
      ctx.stroke();

      if (deg % 30 === 0 || isZero) {
        ctx.fillStyle = isZero ? colors.gold : colors.muted;
        ctx.font = `${Math.max(9, Math.round(r * 0.085))}px ui-monospace, monospace`;
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.fillText(
          `${deg > 0 ? '+' : ''}${deg}°`,
          Math.cos(a) * (arcR - 22),
          pivotY + Math.sin(a) * (arcR - 22)
        );
      }
    }

    // Swinging plumb-bob cord & brass bob weight
    const bobRad = Math.PI * 0.5 - (this.visualTilt * Math.PI) / 180;
    const cordLen = arcR * 0.88;
    const bobX = Math.cos(bobRad) * cordLen;
    const bobY = pivotY + Math.sin(bobRad) * cordLen;

    // Cord line
    ctx.beginPath();
    ctx.moveTo(0, pivotY);
    ctx.lineTo(bobX, bobY);
    ctx.strokeStyle = state.inZone ? colors.target : colors.turquoise;
    ctx.lineWidth = 2;
    ctx.stroke();

    // Pivot pin
    ctx.beginPath();
    ctx.arc(0, pivotY, 4.5, 0, Math.PI * 2);
    ctx.fillStyle = colors.gold;
    ctx.fill();

    // Plumb-bob teardrop weight
    ctx.save();
    ctx.translate(bobX, bobY);
    ctx.rotate(bobRad - Math.PI * 0.5);
    ctx.beginPath();
    ctx.moveTo(0, 12);
    ctx.lineTo(-7, -3);
    ctx.arc(0, -3, 7, Math.PI, 0, false);
    ctx.closePath();
    ctx.fillStyle = state.inZone ? colors.target : colors.gold;
    ctx.fill();
    ctx.lineWidth = 1.2;
    ctx.strokeStyle = '#071220';
    ctx.stroke();
    ctx.restore();

    // Digital inclination readout inside top half
    const prefix = this.visualTilt >= 0 ? '+' : '';
    ctx.fillStyle = state.inZone ? colors.target : colors.text;
    ctx.font = `bold ${Math.max(11, Math.round(r * 0.14))}px ui-monospace, monospace`;
    ctx.textAlign = 'center';
    ctx.fillText(`${prefix}${this.visualTilt.toFixed(1)}°`, 0, -r * 0.45);

    // Label below
    ctx.fillStyle = colors.gold;
    ctx.font = '700 11px system-ui, sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText('PLUMB-BOB INC', 0, r + 26);

    ctx.restore();
  }
};

import { CONFIG } from './config.js';
import { shortestAngleDiff } from './state.js';

/**
 * Full-screen responsive Canvas 2D renderer with DPR scaling and smooth animations.
 */
export class Renderer {
  constructor(canvas) {
    this.canvas = canvas;
    this.ctx = canvas.getContext('2d');
    this.width = 0;
    this.height = 0;
    this.dpr = 1;

    // Smoothed visual values for fluid needle & horizon motion
    this.visualHeading = 0;
    this.visualTilt = 0;
    this.animTime = 0;
  }

  /**
   * Resizes the canvas to fill the viewport at crisp device pixel ratio.
   */
  resize() {
    this.dpr = Math.min(window.devicePixelRatio || 1, 2);
    this.width = window.innerWidth;
    this.height = window.innerHeight;

    this.canvas.width = Math.round(this.width * this.dpr);
    this.canvas.height = Math.round(this.height * this.dpr);
    this.ctx.setTransform(this.dpr, 0, 0, this.dpr, 0, 0);
  }

  /**
   * Smoothly interpolates visual instrument angles toward the physics state.
   */
  stepAnimation(state, dt) {
    this.animTime += dt;
    const smooth = 1 - Math.exp(-14 * dt);
    const headingDelta = shortestAngleDiff(this.visualHeading, state.heading);
    this.visualHeading = (this.visualHeading + headingDelta * smooth + 360) % 360;
    this.visualTilt += (state.tilt - this.visualTilt) * smooth;
  }

  render(state) {
    const { ctx, width, height } = this;
    const { colors } = CONFIG;

    ctx.clearRect(0, 0, width, height);

    // Full-screen ambient radial background
    const bgGrad = ctx.createRadialGradient(
      width * 0.5,
      height * 0.45,
      Math.min(width, height) * 0.1,
      width * 0.5,
      height * 0.5,
      Math.max(width, height) * 0.75
    );
    bgGrad.addColorStop(0, '#132234');
    bgGrad.addColorStop(1, '#070d14');
    ctx.fillStyle = bgGrad;
    ctx.fillRect(0, 0, width, height);

    this._drawGrid(ctx, width, height);

    // Responsive landscape layout calculation
    const topSafe = 86;
    const bottomSafe = 90;
    const usableH = Math.max(200, height - topSafe - bottomSafe);
    const centerY = topSafe + usableH * 0.5;
    const maxRadiusByH = usableH * 0.41;
    const maxRadiusByW = width * 0.19;
    const radius = Math.max(85, Math.min(200, maxRadiusByH, maxRadiusByW));

    const gap = Math.min(width * 0.44, radius * 2.55);
    const compassX = width * 0.5 - gap * 0.5;
    const inclinoX = width * 0.5 + gap * 0.5;

    this._drawCompass(ctx, compassX, centerY, radius, state);
    this._drawInclinometer(ctx, inclinoX, centerY, radius, state);
    this._drawCenterStatus(ctx, width * 0.5, centerY, Math.max(28, radius * 0.2), state);

    // Subtle connecting horizon line between instruments
    ctx.save();
    ctx.strokeStyle = state.inZone
      ? 'rgba(34, 197, 94, 0.35)'
      : 'rgba(142, 160, 181, 0.12)';
    ctx.lineWidth = 2;
    ctx.setLineDash([6, 6]);
    ctx.beginPath();
    ctx.moveTo(compassX + radius + 16, centerY);
    ctx.lineTo(width * 0.5 - Math.max(28, radius * 0.2) - 8, centerY);
    ctx.moveTo(width * 0.5 + Math.max(28, radius * 0.2) + 8, centerY);
    ctx.lineTo(inclinoX - radius - 16, centerY);
    ctx.stroke();
    ctx.restore();

    // Subtle bottom color legend text fallback
    void colors;
  }

  _drawGrid(ctx, width, height) {
    ctx.save();
    ctx.strokeStyle = 'rgba(56, 189, 248, 0.045)';
    ctx.lineWidth = 1;
    const step = 48;
    for (let x = 0; x <= width; x += step) {
      ctx.beginPath();
      ctx.moveTo(x, 0);
      ctx.lineTo(x, height);
      ctx.stroke();
    }
    for (let y = 0; y <= height; y += step) {
      ctx.beginPath();
      ctx.moveTo(0, y);
      ctx.lineTo(width, y);
      ctx.stroke();
    }
    ctx.restore();
  }

  _drawCompass(ctx, cx, cy, r, state) {
    const { colors } = CONFIG;
    ctx.save();
    ctx.translate(cx, cy);

    // Ambient lock glow pulse
    if (state.inZone) {
      const pulse = 0.25 + 0.15 * Math.sin(this.animTime * 8);
      ctx.beginPath();
      ctx.arc(0, 0, r + 24, 0, Math.PI * 2);
      ctx.fillStyle = `rgba(34, 197, 94, ${pulse})`;
      ctx.fill();
    }

    // Outer bezel
    ctx.beginPath();
    ctx.arc(0, 0, r + 14, 0, Math.PI * 2);
    ctx.fillStyle = colors.bezel;
    ctx.fill();
    ctx.lineWidth = 2;
    ctx.strokeStyle = state.inZone ? colors.target : colors.bezelHighlight;
    ctx.stroke();

    // Face
    ctx.beginPath();
    ctx.arc(0, 0, r, 0, Math.PI * 2);
    ctx.fillStyle = colors.face;
    ctx.fill();

    // Target tolerance arc
    const targetRad = ((state.targetHeading - 90) * Math.PI) / 180;
    const tolRad = (state.headingTolerance * Math.PI) / 180;
    ctx.beginPath();
    ctx.arc(0, 0, r - 10, targetRad - tolRad, targetRad + tolRad);
    ctx.strokeStyle = state.inZone ? colors.target : 'rgba(34, 197, 94, 0.55)';
    ctx.lineWidth = Math.max(8, r * 0.08);
    ctx.stroke();

    // Tick marks & cardinal labels
    for (let deg = 0; deg < 360; deg += 15) {
      const rad = ((deg - 90) * Math.PI) / 180;
      const isCardinal = deg % 90 === 0;
      const isMajor = deg % 45 === 0;
      const inner = isCardinal ? r * 0.82 : isMajor ? r * 0.86 : r * 0.91;

      ctx.beginPath();
      ctx.moveTo(Math.cos(rad) * inner, Math.sin(rad) * inner);
      ctx.lineTo(Math.cos(rad) * (r - 6), Math.sin(rad) * (r - 6));
      ctx.strokeStyle = isMajor ? colors.tickMajor : colors.tick;
      ctx.lineWidth = isCardinal ? 3 : isMajor ? 2 : 1;
      ctx.stroke();

      if (isCardinal) {
        const label = deg === 0 ? 'N' : deg === 90 ? 'E' : deg === 180 ? 'S' : 'W';
        ctx.fillStyle = deg === 0 ? colors.danger : colors.text;
        ctx.font = `bold ${Math.max(12, Math.round(r * 0.11))}px system-ui, sans-serif`;
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.fillText(label, Math.cos(rad) * (r * 0.72), Math.sin(rad) * (r * 0.72));
      }
    }

    // Current heading needle (smoothed)
    const headingRad = ((this.visualHeading - 90) * Math.PI) / 180;
    ctx.save();
    ctx.rotate(headingRad);

    // North tip
    ctx.beginPath();
    ctx.moveTo(r * 0.8, 0);
    ctx.lineTo(-14, -r * 0.055);
    ctx.lineTo(-7, 0);
    ctx.lineTo(-14, r * 0.055);
    ctx.closePath();
    ctx.fillStyle = colors.compassAccent;
    ctx.fill();

    // South tail
    ctx.beginPath();
    ctx.moveTo(-r * 0.65, 0);
    ctx.lineTo(-14, -r * 0.04);
    ctx.lineTo(-7, 0);
    ctx.lineTo(-14, r * 0.04);
    ctx.closePath();
    ctx.fillStyle = '#475569';
    ctx.fill();
    ctx.restore();

    // Center cap
    ctx.beginPath();
    ctx.arc(0, 0, Math.max(5, r * 0.045), 0, Math.PI * 2);
    ctx.fillStyle = colors.text;
    ctx.fill();

    // Label below
    ctx.fillStyle = colors.muted;
    ctx.font = '600 12px system-ui, sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText('COMPASS (HDG)', 0, r + 32);

    ctx.restore();
  }

  _drawInclinometer(ctx, cx, cy, r, state) {
    const { colors } = CONFIG;
    ctx.save();
    ctx.translate(cx, cy);

    // Ambient lock glow pulse
    if (state.inZone) {
      const pulse = 0.25 + 0.15 * Math.sin(this.animTime * 8);
      ctx.beginPath();
      ctx.arc(0, 0, r + 24, 0, Math.PI * 2);
      ctx.fillStyle = `rgba(34, 197, 94, ${pulse})`;
      ctx.fill();
    }

    // Outer bezel
    ctx.beginPath();
    ctx.arc(0, 0, r + 14, 0, Math.PI * 2);
    ctx.fillStyle = colors.bezel;
    ctx.fill();
    ctx.lineWidth = 2;
    ctx.strokeStyle = state.inZone ? colors.target : colors.bezelHighlight;
    ctx.stroke();

    // Clip face
    ctx.save();
    ctx.beginPath();
    ctx.arc(0, 0, r, 0, Math.PI * 2);
    ctx.fillStyle = colors.face;
    ctx.fill();
    ctx.clip();

    // Pitch scale background (smoothed visual tilt)
    const pxPerDeg = r * 0.02;
    const offsetY = this.visualTilt * pxPerDeg;
    ctx.strokeStyle = 'rgba(245, 158, 11, 0.28)';
    ctx.fillStyle = colors.muted;
    ctx.font = `${Math.max(10, Math.round(r * 0.068))}px ui-monospace, monospace`;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';

    for (let deg = -45; deg <= 45; deg += 10) {
      const y = offsetY - deg * pxPerDeg;
      ctx.beginPath();
      ctx.moveTo(-r * 0.34, y);
      ctx.lineTo(r * 0.34, y);
      ctx.lineWidth = deg === 0 ? 2 : 1;
      ctx.stroke();
      ctx.fillText(`${deg}°`, -r * 0.48, y);
      ctx.fillText(`${deg}°`, r * 0.48, y);
    }

    // Target inclination zone band
    const targetY = offsetY - state.targetTilt * pxPerDeg;
    const tolH = state.tiltTolerance * pxPerDeg;
    ctx.fillStyle = state.inZone
      ? 'rgba(34, 197, 94, 0.35)'
      : 'rgba(34, 197, 94, 0.18)';
    ctx.fillRect(-r, targetY - tolH, r * 2, tolH * 2);
    ctx.strokeStyle = colors.target;
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(-r, targetY);
    ctx.lineTo(r, targetY);
    ctx.stroke();

    ctx.restore();

    // Fixed horizon reference reticle
    ctx.strokeStyle = colors.inclinometerAccent;
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.moveTo(-r * 0.42, 0);
    ctx.lineTo(-r * 0.12, 0);
    ctx.moveTo(r * 0.12, 0);
    ctx.lineTo(r * 0.42, 0);
    ctx.stroke();

    ctx.beginPath();
    ctx.arc(0, 0, Math.max(4, r * 0.03), 0, Math.PI * 2);
    ctx.fillStyle = colors.inclinometerAccent;
    ctx.fill();

    // Label below
    ctx.fillStyle = colors.muted;
    ctx.font = '600 12px system-ui, sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText('INCLINOMETER (INC)', 0, r + 32);

    ctx.restore();
  }

  _drawCenterStatus(ctx, cx, cy, ringRadius, state) {
    const { colors } = CONFIG;
    ctx.save();
    ctx.translate(cx, cy);

    ctx.beginPath();
    ctx.arc(0, 0, ringRadius, 0, Math.PI * 2);
    ctx.fillStyle = '#0f1721';
    ctx.fill();
    ctx.lineWidth = 4;
    ctx.strokeStyle = '#1f2e3e';
    ctx.stroke();

    if (state.lockProgress > 0) {
      ctx.beginPath();
      ctx.arc(
        0,
        0,
        ringRadius,
        -Math.PI / 2,
        -Math.PI / 2 + state.lockProgress * Math.PI * 2
      );
      ctx.strokeStyle = colors.target;
      ctx.lineWidth = 4;
      ctx.stroke();
    }

    ctx.fillStyle = state.inZone ? colors.target : colors.muted;
    ctx.font = `bold ${Math.max(10, Math.round(ringRadius * 0.34))}px ui-monospace, monospace`;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(state.inZone ? 'LOCK' : 'SEEK', 0, 0);

    ctx.restore();
  }
}

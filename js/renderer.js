import { CONFIG } from './config.js';

/**
 * Canvas 2D renderer for the Compass Rose and Inclinometer Horizon gauges.
 */
export class Renderer {
  constructor(canvas) {
    this.canvas = canvas;
    this.ctx = canvas.getContext('2d');
  }

  render(state) {
    const { ctx } = this;
    const { width, height } = this.canvas;
    const { colors } = CONFIG;

    ctx.clearRect(0, 0, width, height);

    // Subtle background grid
    ctx.fillStyle = colors.bg;
    ctx.fillRect(0, 0, width, height);
    this._drawGrid(ctx, width, height);

    // Two primary instruments side by side
    this._drawCompass(ctx, width * 0.29, height * 0.5, 175, state);
    this._drawInclinometer(ctx, width * 0.71, height * 0.5, 175, state);

    // Center lock-on status badge
    this._drawCenterStatus(ctx, width * 0.5, height * 0.5, state);
  }

  _drawGrid(ctx, width, height) {
    ctx.save();
    ctx.strokeStyle = 'rgba(56, 189, 248, 0.04)';
    ctx.lineWidth = 1;
    const step = 40;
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

    // Outer bezel
    ctx.beginPath();
    ctx.arc(0, 0, r + 14, 0, Math.PI * 2);
    ctx.fillStyle = colors.bezel;
    ctx.fill();
    ctx.lineWidth = 2;
    ctx.strokeStyle = colors.bezelHighlight;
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
    ctx.lineWidth = 14;
    ctx.stroke();

    // Tick marks & cardinal labels
    for (let deg = 0; deg < 360; deg += 15) {
      const rad = ((deg - 90) * Math.PI) / 180;
      const isCardinal = deg % 90 === 0;
      const isMajor = deg % 45 === 0;
      const inner = isCardinal ? r - 28 : isMajor ? r - 22 : r - 15;

      ctx.beginPath();
      ctx.moveTo(Math.cos(rad) * inner, Math.sin(rad) * inner);
      ctx.lineTo(Math.cos(rad) * (r - 6), Math.sin(rad) * (r - 6));
      ctx.strokeStyle = isMajor ? colors.tickMajor : colors.tick;
      ctx.lineWidth = isCardinal ? 3 : isMajor ? 2 : 1;
      ctx.stroke();

      if (isCardinal) {
        const label = deg === 0 ? 'N' : deg === 90 ? 'E' : deg === 180 ? 'S' : 'W';
        ctx.fillStyle = deg === 0 ? colors.danger : colors.text;
        ctx.font = 'bold 18px system-ui, sans-serif';
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.fillText(label, Math.cos(rad) * (r - 44), Math.sin(rad) * (r - 44));
      }
    }

    // Current heading needle
    const headingRad = ((state.heading - 90) * Math.PI) / 180;
    ctx.save();
    ctx.rotate(headingRad);

    // North tip
    ctx.beginPath();
    ctx.moveTo(r - 36, 0);
    ctx.lineTo(-16, -9);
    ctx.lineTo(-8, 0);
    ctx.lineTo(-16, 9);
    ctx.closePath();
    ctx.fillStyle = colors.compassAccent;
    ctx.fill();

    // South tail
    ctx.beginPath();
    ctx.moveTo(-r + 58, 0);
    ctx.lineTo(-16, -7);
    ctx.lineTo(-8, 0);
    ctx.lineTo(-16, 7);
    ctx.closePath();
    ctx.fillStyle = '#475569';
    ctx.fill();
    ctx.restore();

    // Center cap
    ctx.beginPath();
    ctx.arc(0, 0, 8, 0, Math.PI * 2);
    ctx.fillStyle = colors.text;
    ctx.fill();

    // Label below
    ctx.fillStyle = colors.muted;
    ctx.font = '600 13px system-ui, sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText('COMPASS (HDG)', 0, r + 38);

    ctx.restore();
  }

  _drawInclinometer(ctx, cx, cy, r, state) {
    const { colors } = CONFIG;
    ctx.save();
    ctx.translate(cx, cy);

    // Outer bezel
    ctx.beginPath();
    ctx.arc(0, 0, r + 14, 0, Math.PI * 2);
    ctx.fillStyle = colors.bezel;
    ctx.fill();
    ctx.lineWidth = 2;
    ctx.strokeStyle = colors.bezelHighlight;
    ctx.stroke();

    // Clip face
    ctx.save();
    ctx.beginPath();
    ctx.arc(0, 0, r, 0, Math.PI * 2);
    ctx.fillStyle = colors.face;
    ctx.fill();
    ctx.clip();

    // Pitch scale background (moves with current tilt)
    const pxPerDeg = 3.2;
    const offsetY = state.tilt * pxPerDeg;
    ctx.strokeStyle = 'rgba(245, 158, 11, 0.25)';
    ctx.fillStyle = colors.muted;
    ctx.font = '12px ui-monospace, monospace';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';

    for (let deg = -45; deg <= 45; deg += 10) {
      const y = offsetY - deg * pxPerDeg;
      ctx.beginPath();
      ctx.moveTo(-60, y);
      ctx.lineTo(60, y);
      ctx.lineWidth = deg === 0 ? 2 : 1;
      ctx.stroke();
      ctx.fillText(`${deg}°`, -84, y);
      ctx.fillText(`${deg}°`, 84, y);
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
    ctx.moveTo(-75, 0);
    ctx.lineTo(-22, 0);
    ctx.moveTo(22, 0);
    ctx.lineTo(75, 0);
    ctx.stroke();

    ctx.beginPath();
    ctx.arc(0, 0, 5, 0, Math.PI * 2);
    ctx.fillStyle = colors.inclinometerAccent;
    ctx.fill();

    // Label below
    ctx.fillStyle = colors.muted;
    ctx.font = '600 13px system-ui, sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText('INCLINOMETER (INC)', 0, r + 38);

    ctx.restore();
  }

  _drawCenterStatus(ctx, cx, cy, state) {
    const { colors } = CONFIG;
    ctx.save();
    ctx.translate(cx, cy);

    const ringRadius = 32;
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
    ctx.font = 'bold 11px ui-monospace, monospace';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(state.inZone ? 'LOCK' : 'SEEK', 0, 0);

    ctx.restore();
  }
}

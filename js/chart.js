/**
 * Dark navy nautical chart background renderer:
 * ocean gradients, bathymetric underwater contours, islands, coastlines,
 * lat/long grids, rhumb lines, and gold/turquoise compass decorations.
 */
window.App = window.App || {};

// Normalized island definitions (0..1 viewport coordinates)
const ISLANDS = [
  {
    cx: 0.14, cy: 0.24, rx: 0.085, ry: 0.06, rot: -0.35,
    seed: [1.0, 0.85, 1.12, 0.9, 1.08, 0.78, 1.05, 0.92, 1.15, 0.82],
  },
  {
    cx: 0.86, cy: 0.76, rx: 0.095, ry: 0.065, rot: 0.4,
    seed: [0.92, 1.1, 0.84, 1.16, 0.95, 1.05, 0.8, 1.08, 0.9, 1.12],
  },
  {
    cx: 0.82, cy: 0.2, rx: 0.05, ry: 0.038, rot: -0.6,
    seed: [1.08, 0.82, 1.05, 0.9, 1.15, 0.86, 0.95, 1.1],
  },
  {
    cx: 0.18, cy: 0.79, rx: 0.055, ry: 0.035, rot: 0.25,
    seed: [0.88, 1.12, 0.94, 1.06, 0.82, 1.14, 0.96, 1.02],
  },
];

function traceOrganicShape(ctx, cx, cy, rx, ry, rot, seed, scale = 1) {
  const n = seed.length;
  const pts = [];
  for (let i = 0; i < n; i++) {
    const angle = (i / n) * Math.PI * 2;
    const rad = seed[i] * scale;
    const lx = Math.cos(angle) * rx * rad;
    const ly = Math.sin(angle) * ry * rad;
    const x = cx + lx * Math.cos(rot) - ly * Math.sin(rot);
    const y = cy + lx * Math.sin(rot) + ly * Math.cos(rot);
    pts.push({ x, y });
  }

  ctx.beginPath();
  for (let i = 0; i < n; i++) {
    const p0 = pts[i];
    const p1 = pts[(i + 1) % n];
    const mx = (p0.x + p1.x) * 0.5;
    const my = (p0.y + p1.y) * 0.5;
    if (i === 0) {
      const prev = pts[n - 1];
      ctx.moveTo((prev.x + p0.x) * 0.5, (prev.y + p0.y) * 0.5);
    }
    ctx.quadraticCurveTo(p0.x, p0.y, mx, my);
  }
  ctx.closePath();
}

window.App.drawNauticalChart = function drawNauticalChart(ctx, width, height, animTime = 0) {
  const { colors } = window.App.CONFIG;

  // 1. Deep navy ocean gradient
  const oceanGrad = ctx.createRadialGradient(
    width * 0.5,
    height * 0.45,
    Math.min(width, height) * 0.08,
    width * 0.5,
    height * 0.5,
    Math.max(width, height) * 0.78
  );
  oceanGrad.addColorStop(0, colors.navyLight);
  oceanGrad.addColorStop(0.5, colors.navyMid);
  oceanGrad.addColorStop(1, colors.navyDeep);
  ctx.fillStyle = oceanGrad;
  ctx.fillRect(0, 0, width, height);

  // 2. Subtle turquoise current wave bands
  ctx.save();
  ctx.strokeStyle = 'rgba(45, 212, 191, 0.045)';
  ctx.lineWidth = 1.5;
  for (let i = 0; i < 6; i++) {
    const yBase = (height / 6) * i + 25;
    ctx.beginPath();
    for (let x = 0; x <= width; x += 24) {
      const y = yBase + Math.sin(x * 0.008 + i * 1.4 + animTime * 0.35) * 14;
      if (x === 0) ctx.moveTo(x, y);
      else ctx.lineTo(x, y);
    }
    ctx.stroke();
  }
  ctx.restore();

  // 3. Rhumb lines radiating from center
  ctx.save();
  ctx.strokeStyle = 'rgba(212, 175, 55, 0.065)';
  ctx.lineWidth = 1;
  const cx = width * 0.5;
  const cy = height * 0.5;
  const maxDim = Math.hypot(width, height);
  for (let i = 0; i < 16; i++) {
    const angle = (i / 16) * Math.PI * 2;
    ctx.beginPath();
    ctx.moveTo(cx, cy);
    ctx.lineTo(cx + Math.cos(angle) * maxDim, cy + Math.sin(angle) * maxDim);
    ctx.stroke();
  }
  ctx.restore();

  // 4. Lat/Long nautical coordinate grid
  ctx.save();
  const step = Math.max(56, Math.min(84, Math.round(Math.min(width, height) / 8)));
  ctx.strokeStyle = 'rgba(148, 184, 218, 0.08)';
  ctx.lineWidth = 1;
  for (let x = step; x < width; x += step) {
    ctx.beginPath();
    ctx.moveTo(x, 0);
    ctx.lineTo(x, height);
    ctx.stroke();
  }
  for (let y = step; y < height; y += step) {
    ctx.beginPath();
    ctx.moveTo(0, y);
    ctx.lineTo(width, y);
    ctx.stroke();
  }
  // Gold tick intersections
  ctx.strokeStyle = 'rgba(212, 175, 55, 0.16)';
  for (let x = step; x < width; x += step * 2) {
    for (let y = step; y < height; y += step * 2) {
      ctx.beginPath();
      ctx.moveTo(x - 4, y);
      ctx.lineTo(x + 4, y);
      ctx.moveTo(x, y - 4);
      ctx.lineTo(x, y + 4);
      ctx.stroke();
    }
  }
  ctx.restore();

  // 5. Underwater bathymetric contours & islands
  for (const isl of ISLANDS) {
    const ix = isl.cx * width;
    const iy = isl.cy * height;
    const rx = isl.rx * width;
    const ry = isl.ry * height;

    // Outer underwater depth contours (turquoise)
    const contourScales = [2.1, 1.72, 1.4, 1.18];
    const contourAlphas = [0.06, 0.09, 0.14, 0.22];
    contourScales.forEach((s, idx) => {
      traceOrganicShape(ctx, ix, iy, rx, ry, isl.rot, isl.seed, s);
      ctx.fillStyle = `rgba(45, 212, 191, ${contourAlphas[idx] * 0.28})`;
      ctx.fill();
      ctx.strokeStyle = `rgba(45, 212, 191, ${contourAlphas[idx]})`;
      ctx.lineWidth = idx === 3 ? 1.4 : 1;
      ctx.stroke();
    });

    // Coastline rim (gold-sand)
    traceOrganicShape(ctx, ix, iy, rx, ry, isl.rot, isl.seed, 1.0);
    ctx.fillStyle = '#1b3545';
    ctx.fill();
    ctx.strokeStyle = 'rgba(212, 175, 55, 0.55)';
    ctx.lineWidth = 1.6;
    ctx.stroke();

    // Inner island terrain highlight
    traceOrganicShape(ctx, ix, iy, rx, ry, isl.rot, isl.seed, 0.7);
    ctx.fillStyle = '#132836';
    ctx.fill();
    ctx.strokeStyle = 'rgba(212, 175, 55, 0.22)';
    ctx.lineWidth = 1;
    ctx.stroke();

    // Elevation peak ring
    traceOrganicShape(ctx, ix, iy, rx, ry, isl.rot, isl.seed, 0.36);
    ctx.fillStyle = 'rgba(45, 212, 191, 0.08)';
    ctx.fill();
  }

  // 6. Decorative corner compass rose watermarks (gold & turquoise)
  _drawCompassWatermark(ctx, width * 0.06, height * 0.5, 42, animTime * 0.08);
  _drawCompassWatermark(ctx, width * 0.94, height * 0.5, 42, -animTime * 0.08);

  // 7. Outer chart frame border with gold corner accents
  ctx.save();
  const pad = 10;
  ctx.strokeStyle = 'rgba(212, 175, 55, 0.18)';
  ctx.lineWidth = 1;
  ctx.strokeRect(pad, pad, width - pad * 2, height - pad * 2);
  ctx.restore();
}

function _drawCompassWatermark(ctx, x, y, r, rot) {
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(rot);
  ctx.globalAlpha = 0.22;

  ctx.beginPath();
  ctx.arc(0, 0, r, 0, Math.PI * 2);
  ctx.strokeStyle = '#d4af37';
  ctx.lineWidth = 1.2;
  ctx.stroke();

  ctx.beginPath();
  ctx.arc(0, 0, r * 0.72, 0, Math.PI * 2);
  ctx.strokeStyle = '#2dd4bf';
  ctx.lineWidth = 1;
  ctx.stroke();

  for (let i = 0; i < 8; i++) {
    const a = (i / 8) * Math.PI * 2;
    const isCard = i % 2 === 0;
    const len = isCard ? r * 0.95 : r * 0.62;
    ctx.beginPath();
    ctx.moveTo(0, 0);
    ctx.lineTo(Math.cos(a) * len, Math.sin(a) * len);
    ctx.strokeStyle = isCard ? '#d4af37' : '#2dd4bf';
    ctx.lineWidth = isCard ? 1.5 : 1;
    ctx.stroke();
  }

  ctx.restore();
}

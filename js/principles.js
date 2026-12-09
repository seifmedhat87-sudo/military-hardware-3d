const ACC = '#2f7bff', CY = '#67e8f9', WARM = '#ffd166', HOT = '#fb923c', GRID = 'rgba(148,163,184,.12)';

function setup(container) {
  let canvas = container;
  if (container.tagName !== 'CANVAS') {
    canvas = container.querySelector('canvas');
    if (!canvas) { canvas = document.createElement('canvas'); container.appendChild(canvas); }
    canvas.style.width = '100%'; canvas.style.height = '100%'; canvas.style.display = 'block';
  }
  const dpr = Math.min(window.devicePixelRatio || 1, 2);
  const w = canvas.clientWidth || 320, h = canvas.clientHeight || 230;
  canvas.width = w * dpr; canvas.height = h * dpr;
  const ctx = canvas.getContext('2d');
  ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  return { ctx, w, h };
}

function arrow(ctx, x1, y1, x2, y2, color, width = 2) {
  const a = Math.atan2(y2 - y1, x2 - x1);
  ctx.strokeStyle = color; ctx.fillStyle = color; ctx.lineWidth = width;
  ctx.beginPath(); ctx.moveTo(x1, y1); ctx.lineTo(x2, y2); ctx.stroke();
  ctx.beginPath(); ctx.moveTo(x2, y2);
  ctx.lineTo(x2 - 9 * Math.cos(a - 0.4), y2 - 9 * Math.sin(a - 0.4));
  ctx.lineTo(x2 - 9 * Math.cos(a + 0.4), y2 - 9 * Math.sin(a + 0.4));
  ctx.closePath(); ctx.fill();
}

/* ---------- thrust ---------- */
function drawThrust(ctx, w, h, v, t) {
  ctx.clearRect(0, 0, w, h);
  const cy = h * 0.52, x0 = w * 0.16, x1 = w * 0.8;
  ctx.strokeStyle = GRID; ctx.lineWidth = 1;
  for (let i = 1; i < 6; i++) { ctx.beginPath(); ctx.moveTo(0, (h / 6) * i); ctx.lineTo(w, (h / 6) * i); ctx.stroke(); }
  // engine shell
  ctx.beginPath();
  ctx.moveTo(x0, cy - h * 0.19); ctx.lineTo(x1, cy - h * 0.13);
  ctx.lineTo(x1, cy + h * 0.13); ctx.lineTo(x0, cy + h * 0.19); ctx.closePath();
  const g = ctx.createLinearGradient(x0, 0, x1, 0);
  g.addColorStop(0, 'rgba(47,123,255,.18)'); g.addColorStop(1, 'rgba(20,26,38,.9)');
  ctx.fillStyle = g; ctx.fill(); ctx.strokeStyle = 'rgba(148,163,184,.45)'; ctx.stroke();
  // fan
  const fanX = x0 + (x1 - x0) * 0.12;
  ctx.strokeStyle = 'rgba(200,215,235,.7)'; ctx.lineWidth = 2;
  for (let i = 0; i < 9; i++) {
    const a = t * 3 + (i / 9) * Math.PI * 2;
    ctx.beginPath(); ctx.moveTo(fanX, cy);
    ctx.lineTo(fanX + Math.cos(a) * 7, cy + Math.sin(a) * h * 0.14); ctx.stroke();
  }
  // combustor glow
  const cX = x0 + (x1 - x0) * 0.55;
  const glow = ctx.createRadialGradient(cX, cy, 2, cX, cy, w * 0.13);
  glow.addColorStop(0, 'rgba(255,140,60,.85)'); glow.addColorStop(1, 'rgba(255,140,60,0)');
  ctx.fillStyle = glow; ctx.beginPath(); ctx.arc(cX, cy, w * 0.13, 0, 7); ctx.fill();
  // particles
  const n = 26, speed = 0.06 + (v - 300) / 600 * 0.14;
  for (let i = 0; i < n; i++) {
    const p = ((t * speed + i / n) % 1);
    const px = x0 + p * (x1 - x0) * 1.16;
    const spread = (1 - p) * h * 0.14 + 2;
    const py = cy + Math.sin(i * 2.3 + t) * spread * 0.5;
    const alpha = p > 0.55 ? 1 : 0.5;
    ctx.fillStyle = p > 0.55 ? `rgba(255,150,80,${alpha})` : `rgba(103,232,249,${alpha})`;
    ctx.beginPath(); ctx.arc(px, py, p > 0.55 ? 2.6 : 2, 0, 7); ctx.fill();
  }
  // thrust arrow
  const fx = x1 + 12, len = 26 + (v - 300) / 600 * 46;
  arrow(ctx, fx, cy, fx + len, cy, HOT, 3);
  ctx.fillStyle = HOT; ctx.font = '600 11px "IBM Plex Mono", monospace';
  ctx.textAlign = 'left'; ctx.fillText('الدفع', fx + len * 0.35, cy - 10);
  // air intake arrow
  arrow(ctx, x0 - 30, cy - h * 0.22, x0 - 4, cy - h * 0.17, CY, 2);
  ctx.fillStyle = CY; ctx.fillText('هواء', x0 - 44, cy - h * 0.25);
}

/* ---------- lift ---------- */
function drawLift(ctx, w, h, aoa, t) {
  ctx.clearRect(0, 0, w, h);
  const cx = w * 0.5, cy = h * 0.55, chord = w * 0.5;
  const stall = aoa > 17;
  // streamlines
  for (let i = 0; i < 9; i++) {
    const y0 = cy - h * 0.32 + i * h * 0.075;
    ctx.beginPath();
    for (let x = 0; x <= w; x += 6) {
      const rel = (x - cx) / chord;
      let dy = 0;
      if (!stall) dy = Math.exp(-Math.pow(rel * 2.2, 2)) * (aoa > 0 ? -14 - aoa : -6);
      else dy = Math.exp(-Math.pow(rel * 1.5, 2)) * (i < 4 ? -22 : 6);
      const wave = Math.sin(x * 0.05 - t * 2 + i) * 0.8;
      const y = y0 + dy + wave;
      if (x === 0) ctx.moveTo(x, y); else ctx.lineTo(x, y);
    }
    ctx.strokeStyle = stall && i > 3 ? 'rgba(251,146,60,.5)' : 'rgba(103,232,249,.35)';
    ctx.lineWidth = 1.2; ctx.stroke();
  }
  // airfoil
  ctx.save(); ctx.translate(cx, cy); ctx.rotate(-aoa * Math.PI / 180);
  ctx.beginPath();
  ctx.moveTo(-chord / 2, 0);
  ctx.bezierCurveTo(-chord / 4, -h * 0.075, chord / 4, -h * 0.055, chord / 2, 0);
  ctx.bezierCurveTo(chord / 4, h * 0.03, -chord / 4, h * 0.035, -chord / 2, 0);
  ctx.closePath();
  const g = ctx.createLinearGradient(0, -h * 0.08, 0, h * 0.04);
  g.addColorStop(0, 'rgba(232,236,244,.92)'); g.addColorStop(1, 'rgba(120,140,170,.85)');
  ctx.fillStyle = g; ctx.fill(); ctx.strokeStyle = 'rgba(255,255,255,.5)'; ctx.lineWidth = 1; ctx.stroke();
  ctx.restore();
  // vectors
  const L = stall ? 0.35 : Math.min(1, Math.sin(aoa * Math.PI / 180) * 1.9 + 0.18);
  const D = stall ? 0.9 : 0.12 + Math.pow(aoa / 20, 2) * 0.6;
  arrow(ctx, cx, cy, cx, cy - 20 - L * 62, stall ? WARM : ACC, 3);
  ctx.fillStyle = stall ? WARM : ACC; ctx.font = '600 11px "IBM Plex Mono", monospace'; ctx.textAlign = 'center';
  ctx.fillText('الرفع', cx, cy - 26 - L * 62);
  arrow(ctx, cx, cy, cx + 18 + D * 55, cy, HOT, 2);
  ctx.fillStyle = HOT; ctx.textAlign = 'left'; ctx.fillText('السحب', cx + 24 + D * 55, cy + 4);
  if (stall) {
    ctx.fillStyle = WARM; ctx.font = '700 12px Cairo, sans-serif'; ctx.textAlign = 'center';
    ctx.fillText('انهيار التدفق (Stall)', cx, h - 12);
  }
}

/* ---------- radar ---------- */
function drawRadar(ctx, w, h, rcs, t) {
  ctx.clearRect(0, 0, w, h);
  const ox = w * 0.18, oy = h * 0.72;
  const rangeKm = Math.max(8, Math.min(220, 120 * Math.pow(rcs, 0.25)));
  const maxKm = 220, R = (rangeKm / maxKm) * (w * 0.74);
  // sweep
  const ang = (t * 0.9) % (Math.PI * 2);
  const grad = ctx.createRadialGradient(ox, oy, 6, ox, oy, R + 10);
  grad.addColorStop(0, 'rgba(47,123,255,.35)'); grad.addColorStop(1, 'rgba(47,123,255,0)');
  ctx.fillStyle = grad; ctx.beginPath(); ctx.moveTo(ox, oy);
  ctx.arc(ox, oy, R + 10, ang - 0.5, ang + 0.5); ctx.closePath(); ctx.fill();
  // rings
  for (let i = 1; i <= 4; i++) {
    ctx.beginPath(); ctx.arc(ox, oy, (R + 10) * i / 4, 0, 7);
    ctx.strokeStyle = 'rgba(103,232,249,.16)'; ctx.lineWidth = 1; ctx.stroke();
  }
  // beam
  ctx.beginPath(); ctx.moveTo(ox, oy); ctx.lineTo(ox + Math.cos(ang) * (R + 10), oy + Math.sin(ang) * (R + 10));
  ctx.strokeStyle = 'rgba(103,232,249,.75)'; ctx.lineWidth = 1.6; ctx.stroke();
  // target
  const ta = -0.55, tr = R * 0.92;
  const tx = ox + Math.cos(ta) * tr, ty = oy + Math.sin(ta) * tr;
  const near = Math.abs(((ang - ta + Math.PI * 2) % (Math.PI * 2)) - 0) < 0.4;
  ctx.fillStyle = near ? '#fff' : CY;
  ctx.beginPath(); ctx.arc(tx, ty, near ? 6 : 4.5, 0, 7); ctx.fill();
  ctx.fillStyle = 'rgba(232,236,244,.85)'; ctx.font = '600 11px "IBM Plex Mono", monospace'; ctx.textAlign = 'center';
  ctx.fillText('هدف', tx, ty - 12);
  // radar site
  ctx.fillStyle = ACC; ctx.beginPath(); ctx.arc(ox, oy, 6, 0, 7); ctx.fill();
  ctx.fillStyle = 'rgba(232,236,244,.75)'; ctx.textAlign = 'center'; ctx.fillText('رادار', ox, oy + 22);
  // range label
  ctx.fillStyle = CY; ctx.font = '600 12px "IBM Plex Mono", monospace'; ctx.textAlign = 'right';
  ctx.fillText('مدى الكشف ≈ ' + Math.round(rangeKm) + ' كم', w - 12, 22);
}

/* ---------- heat ---------- */
function drawHeat(ctx, w, h, temp, t) {
  ctx.clearRect(0, 0, w, h);
  const ox = w * 0.2, oy = h * 0.6;
  const intensity = (temp - 300) / 700;
  const R = 40 + intensity * (w * 0.55);
  const g = ctx.createRadialGradient(ox, oy, 4, ox, oy, R);
  g.addColorStop(0, `rgba(255,${180 - intensity * 90},60,${0.55 + intensity * 0.4})`);
  g.addColorStop(0.45, `rgba(255,110,40,${0.22 + intensity * 0.25})`);
  g.addColorStop(1, 'rgba(255,80,20,0)');
  ctx.fillStyle = g; ctx.beginPath(); ctx.arc(ox, oy, R, 0, 7); ctx.fill();
  // plume flicker
  for (let i = 0; i < 12; i++) {
    const p = (i / 12);
    const rr = 10 + p * R * 0.9;
    const a = Math.sin(t * 2 + i) * 0.5 + 0.5;
    ctx.strokeStyle = `rgba(255,${150 - p * 80},70,${(1 - p) * a * 0.5})`;
    ctx.lineWidth = 2; ctx.beginPath();
    ctx.arc(ox, oy, rr, -0.5 + Math.sin(t + i) * 0.1, 0.5); ctx.stroke();
  }
  // nozzle
  ctx.fillStyle = '#1b2330'; ctx.strokeStyle = 'rgba(148,163,184,.5)';
  ctx.beginPath(); ctx.moveTo(0, oy - 26); ctx.lineTo(ox, oy - 16); ctx.lineTo(ox, oy + 16); ctx.lineTo(0, oy + 26); ctx.closePath();
  ctx.fill(); ctx.stroke();
  // sensor
  const sx = w - 40, sy = h * 0.28;
  ctx.strokeStyle = CY; ctx.lineWidth = 1.5;
  ctx.beginPath(); ctx.arc(sx, sy, 9, 0, 7); ctx.stroke();
  ctx.beginPath(); ctx.moveTo(sx - 4, sy); ctx.lineTo(sx + 4, sy); ctx.moveTo(sx, sy - 4); ctx.lineTo(sx, sy + 4); ctx.stroke();
  const dist = 60 + intensity * (w * 0.5);
  ctx.setLineDash([4, 5]);
  ctx.strokeStyle = 'rgba(103,232,249,.35)';
  ctx.beginPath(); ctx.moveTo(ox, oy); ctx.lineTo(sx - 12, sy + 6); ctx.stroke();
  ctx.setLineDash([]);
  ctx.fillStyle = CY; ctx.font = '600 11px "IBM Plex Mono", monospace'; ctx.textAlign = 'center';
  ctx.fillText('حساس حراري', sx, sy - 18);
  ctx.fillStyle = WARM; ctx.textAlign = 'right';
  ctx.fillText('مسافة الكشف ≈ ' + Math.round(dist) + ' وحدة', w - 12, h - 12);
}

/* ---------- signature ---------- */
function drawSignature(ctx, w, h, tilt, t) {
  ctx.clearRect(0, 0, w, h);
  const px = w * 0.62, py = h * 0.62;
  const rad = tilt * Math.PI / 180;
  // plate
  const half = w * 0.22;
  const dx = Math.cos(rad) * half, dy = -Math.sin(rad) * half;
  ctx.beginPath(); ctx.moveTo(px - dx, py - dy); ctx.lineTo(px + dx, py + dy);
  ctx.strokeStyle = 'rgba(232,236,244,.9)'; ctx.lineWidth = 4; ctx.stroke();
  // incoming wave from radar (right side)
  const rx = w - 24, ry = h * 0.3;
  ctx.setLineDash([7, 6]);
  ctx.strokeStyle = 'rgba(103,232,249,.85)'; ctx.lineWidth = 1.8;
  ctx.beginPath(); ctx.moveTo(rx, ry); ctx.lineTo(px, py - 4); ctx.stroke();
  ctx.setLineDash([]);
  // reflected direction: reflect incoming dir about plate normal
  const n = { x: Math.sin(rad), y: Math.cos(rad) };
  const inDir = { x: px - rx, y: (py - 4) - ry };
  const len = Math.hypot(inDir.x, inDir.y);
  const d = { x: inDir.x / len, y: inDir.y / len };
  const dot = d.x * n.x + d.y * n.y;
  const r = { x: d.x - 2 * dot * n.x, y: d.y - 2 * dot * n.y };
  const back = Math.max(0, -(r.x * -1) * 0.0 + (d.x * -1) * 0 + (dot < 0 ? 1 : 1));
  // how much of the reflection heads back toward radar (up-right)
  const toRadar = { x: (rx - px) / Math.hypot(rx - px, ry - py), y: (ry - py) / Math.hypot(rx - px, ry - py) };
  const align = Math.max(0, r.x * toRadar.x + r.y * toRadar.y);
  const rx2 = px + r.x * w * 0.42, ry2 = py + r.y * h * 0.5;
  arrow(ctx, px, py, rx2, ry2, align > 0.75 ? HOT : WARM, 2.5);
  // radar station
  ctx.fillStyle = ACC; ctx.beginPath(); ctx.arc(rx, ry, 6, 0, 7); ctx.fill();
  ctx.fillStyle = 'rgba(232,236,244,.8)'; ctx.font = '600 11px "IBM Plex Mono", monospace'; ctx.textAlign = 'center';
  ctx.fillText('رادار', rx, ry - 14);
  // normal
  ctx.setLineDash([3, 4]); ctx.strokeStyle = 'rgba(148,163,184,.5)'; ctx.lineWidth = 1;
  ctx.beginPath(); ctx.moveTo(px, py); ctx.lineTo(px + n.x * 46, py - n.y * 46); ctx.stroke(); ctx.setLineDash([]);
  // echo indicator
  const echo = Math.round(align * 100);
  ctx.fillStyle = align > 0.75 ? HOT : (align > 0.35 ? WARM : '#34d399');
  ctx.font = '700 12px "IBM Plex Mono", monospace'; ctx.textAlign = 'left';
  ctx.fillText('الصدى العائد: ' + echo + '%', 14, 24);
  ctx.fillStyle = 'rgba(148,163,184,.85)'; ctx.font = '11px Cairo, sans-serif';
  ctx.fillText(align > 0.75 ? 'السطح يعيد الموجة إلى الرادار' : (align > 0.35 ? 'انعكاس جزئي' : 'الموجة تشتّت بعيدًا عن الرادار'), 14, 44);
}

const DRAW = { thrust: drawThrust, lift: drawLift, radar: drawRadar, heat: drawHeat, signature: drawSignature };

export function startPrinciple(container, id, getValue) {
  let raf = 0, t0 = performance.now();
  let { ctx, w, h } = setup(container);
  const onResize = () => { ({ ctx, w, h } = setup(container)); };
  window.addEventListener('resize', onResize);
  const loop = now => {
    raf = requestAnimationFrame(loop);
    DRAW[id](ctx, w, h, getValue(), (now - t0) / 1000);
  };
  raf = requestAnimationFrame(loop);
  return () => { cancelAnimationFrame(raf); window.removeEventListener('resize', onResize); };
}

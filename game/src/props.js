// Prop painters for The Lantern Archive.
// Every object on the shelves is drawn here in code: a prop is
// { kind, cx, baseY, w, h, hue, variant, detail, flip } and its painter
// draws it standing on baseY, centred on cx, inside a w-by-h box.
// `detail` is the small switchable feature a difference can flip
// (a candle lit or dark, a clock's hour, a cat's eyes...).

export function hsl(h, s, l, a = 1) {
  return `hsla(${((h % 360) + 360) % 360}, ${s}%, ${l}%, ${a})`;
}

function rr(ctx, x, y, w, h, r) {
  const rad = Math.min(r, w / 2, h / 2);
  ctx.beginPath();
  ctx.moveTo(x + rad, y);
  ctx.arcTo(x + w, y, x + w, y + h, rad);
  ctx.arcTo(x + w, y + h, x, y + h, rad);
  ctx.arcTo(x, y + h, x, y, rad);
  ctx.arcTo(x, y, x + w, y, rad);
  ctx.closePath();
}

function ellipse(ctx, x, y, rx, ry) {
  ctx.beginPath();
  ctx.ellipse(x, y, rx, ry, 0, 0, Math.PI * 2);
}

function outline(ctx, width = 1.6) {
  ctx.strokeStyle = 'rgba(24, 14, 8, 0.45)';
  ctx.lineWidth = width;
  ctx.stroke();
}

/** Soft warm halo behind a lit flame or lantern. */
export function paintGlow(ctx, x, y, radius, strength = 0.5) {
  const g = ctx.createRadialGradient(x, y, 2, x, y, radius);
  g.addColorStop(0, `rgba(255, 196, 96, ${strength})`);
  g.addColorStop(0.55, `rgba(255, 160, 64, ${strength * 0.35})`);
  g.addColorStop(1, 'rgba(255, 150, 60, 0)');
  ctx.fillStyle = g;
  ctx.fillRect(x - radius, y - radius, radius * 2, radius * 2);
}

function paintFlame(ctx, x, y, size) {
  paintGlow(ctx, x, y - size * 0.4, size * 3.4, 0.55);
  ctx.fillStyle = '#ffb347';
  ctx.beginPath();
  ctx.moveTo(x, y - size * 1.7);
  ctx.quadraticCurveTo(x + size * 0.62, y - size * 0.5, x + size * 0.34, y);
  ctx.quadraticCurveTo(x, y + size * 0.28, x - size * 0.34, y);
  ctx.quadraticCurveTo(x - size * 0.62, y - size * 0.5, x, y - size * 1.7);
  ctx.fill();
  ctx.fillStyle = '#ffe9b0';
  ellipse(ctx, x, y - size * 0.42, size * 0.2, size * 0.42);
  ctx.fill();
}

function paintBook(ctx, p) {
  const x = p.cx - p.w / 2;
  const y = p.baseY - p.h;
  ctx.save();
  if (p.variant === 2) { // leaning book
    ctx.translate(p.cx, p.baseY);
    ctx.rotate(0.13 * (p.flip ? -1 : 1));
    ctx.translate(-p.cx, -p.baseY);
  }
  ctx.fillStyle = hsl(p.hue, 52, 34);
  rr(ctx, x, y, p.w, p.h, 3);
  ctx.fill();
  outline(ctx);
  ctx.fillStyle = hsl(p.hue, 55, 44);
  ctx.fillRect(x + 2, y + 2, Math.max(3, p.w * 0.24), p.h - 4);
  ctx.fillStyle = 'rgba(255, 224, 150, 0.9)';
  const bands = 2 + (p.variant % 2);
  for (let i = 0; i < bands; i++) {
    ctx.fillRect(x + 3, y + 8 + i * (p.h - 18) / Math.max(1, bands - 1 || 1), p.w - 6, 2.4);
  }
  ctx.fillStyle = 'rgba(255, 240, 205, 0.85)';
  rr(ctx, x + p.w * 0.3, y + p.h * 0.34, p.w * 0.42, p.h * 0.2, 2);
  ctx.fill();
  ctx.restore();
}

function paintStackBooks(ctx, p) {
  const rows = 3;
  const rh = p.h / rows;
  for (let i = 0; i < rows; i++) {
    const w = p.w * (1 - i * 0.13);
    const x = p.cx - w / 2 + (i % 2 ? 3 : -3);
    const y = p.baseY - rh * (i + 1);
    ctx.fillStyle = hsl(p.hue + i * 47, 50, 33 + i * 4);
    rr(ctx, x, y, w, rh - 2, 3);
    ctx.fill();
    outline(ctx);
    ctx.fillStyle = 'rgba(255, 240, 205, 0.8)';
    ctx.fillRect(x + 5, y + 3, w - 16, rh - 9);
    ctx.fillStyle = hsl(p.hue + i * 47, 55, 26);
    ctx.fillRect(x + w - 11, y + 2, 8, rh - 6);
  }
}

function paintLantern(ctx, p) {
  const top = p.baseY - p.h;
  const lit = p.detail !== 0;
  if (lit) paintGlow(ctx, p.cx, top + p.h * 0.55, p.w * 1.55, 0.5);
  ctx.strokeStyle = '#4a3820';
  ctx.lineWidth = 2.4;
  ctx.beginPath();
  ctx.arc(p.cx, top + 7, p.w * 0.2, Math.PI, 0);
  ctx.stroke();
  ctx.fillStyle = '#6b4e26';
  rr(ctx, p.cx - p.w * 0.34, top + 8, p.w * 0.68, 8, 3);
  ctx.fill();
  outline(ctx);
  const glassY = top + 16;
  const glassH = p.h - 30;
  ctx.fillStyle = lit ? 'rgba(255, 205, 110, 0.92)' : 'rgba(140, 150, 165, 0.55)';
  rr(ctx, p.cx - p.w * 0.36, glassY, p.w * 0.72, glassH, 7);
  ctx.fill();
  outline(ctx);
  if (lit) paintFlame(ctx, p.cx, glassY + glassH * 0.72, p.w * 0.17);
  ctx.strokeStyle = '#5a4020';
  ctx.lineWidth = 3;
  for (const sx of [-0.36, 0, 0.36]) {
    ctx.beginPath();
    ctx.moveTo(p.cx + p.w * sx, glassY);
    ctx.lineTo(p.cx + p.w * sx, glassY + glassH);
    ctx.stroke();
  }
  ctx.fillStyle = '#6b4e26';
  rr(ctx, p.cx - p.w * 0.42, p.baseY - 12, p.w * 0.84, 12, 3);
  ctx.fill();
  outline(ctx);
}

function paintCandle(ctx, p) {
  const lit = p.detail !== 0;
  ctx.fillStyle = '#7a5a30';
  ellipse(ctx, p.cx, p.baseY - 3, p.w * 0.62, 5);
  ctx.fill();
  outline(ctx, 1.2);
  const bodyH = p.h * 0.72;
  ctx.fillStyle = hsl(p.hue, 42, 82);
  rr(ctx, p.cx - p.w * 0.3, p.baseY - 6 - bodyH, p.w * 0.6, bodyH, 4);
  ctx.fill();
  outline(ctx, 1.2);
  ctx.fillStyle = hsl(p.hue, 45, 70);
  ellipse(ctx, p.cx - p.w * 0.18, p.baseY - 6 - bodyH + 7, 3.4, 8);
  ctx.fill();
  const wickY = p.baseY - 6 - bodyH;
  ctx.strokeStyle = '#33241a';
  ctx.lineWidth = 1.8;
  ctx.beginPath();
  ctx.moveTo(p.cx, wickY);
  ctx.lineTo(p.cx, wickY - 5);
  ctx.stroke();
  if (lit) paintFlame(ctx, p.cx, wickY - 5, Math.max(6, p.w * 0.2));
}

function paintGlobe(ctx, p) {
  const r = Math.min(p.w, p.h * 0.72) / 2;
  const cy = p.baseY - p.h + r + 4;
  ctx.fillStyle = '#5a4020';
  ctx.beginPath();
  ctx.moveTo(p.cx - p.w * 0.34, p.baseY);
  ctx.lineTo(p.cx + p.w * 0.34, p.baseY);
  ctx.lineTo(p.cx + 5, cy + r * 0.72);
  ctx.lineTo(p.cx - 5, cy + r * 0.72);
  ctx.closePath();
  ctx.fill();
  outline(ctx, 1.2);
  ctx.save();
  ellipse(ctx, p.cx, cy, r, r);
  ctx.clip();
  ctx.fillStyle = hsl(205, 55, 42);
  ctx.fillRect(p.cx - r, cy - r, r * 2, r * 2);
  ctx.fillStyle = hsl(96, 38, 40);
  const shift = (p.detail || 0) * r * 0.55;
  const blobs = [[-0.45, -0.35, 0.42], [0.25, -0.1, 0.34], [-0.15, 0.42, 0.3], [0.55, 0.45, 0.24]];
  for (const [bx, by, br] of blobs) {
    ellipse(ctx, p.cx + ((bx * r + shift + r * 2) % (r * 2)) - r, cy + by * r, br * r, br * r * 0.78);
    ctx.fill();
  }
  ctx.strokeStyle = 'rgba(255,255,255,0.28)';
  ctx.lineWidth = 1.2;
  for (const f of [-0.5, 0, 0.5]) {
    ctx.beginPath();
    ctx.ellipse(p.cx, cy, r * Math.abs(Math.cos(f * 1.4)) * 0.98 + 2, r, 0, 0, Math.PI * 2);
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(p.cx - r, cy + f * r);
    ctx.lineTo(p.cx + r, cy + f * r);
    ctx.stroke();
  }
  ctx.restore();
  ellipse(ctx, p.cx, cy, r, r);
  outline(ctx, 2);
  ctx.strokeStyle = '#c9a24d';
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.ellipse(p.cx, cy, r + 4, r + 4, 0.42, Math.PI * 0.9, Math.PI * 1.95);
  ctx.stroke();
}

function paintScrollJar(ctx, p) {
  const jarH = p.h * 0.52;
  for (let i = 0; i < 3; i++) {
    const sx = p.cx + (i - 1) * p.w * 0.24;
    const lean = (i - 1) * 0.16;
    ctx.save();
    ctx.translate(sx, p.baseY - jarH * 0.8);
    ctx.rotate(lean);
    ctx.fillStyle = hsl(42, 52, 80 - i * 5);
    rr(ctx, -6, -p.h * 0.52, 12, p.h * 0.56, 5);
    ctx.fill();
    outline(ctx, 1.2);
    ctx.fillStyle = hsl(p.hue + i * 60, 60, 45);
    ctx.fillRect(-6, -p.h * 0.3, 12, 5);
    ctx.restore();
  }
  ctx.fillStyle = hsl(p.hue, 38, 36);
  ctx.beginPath();
  ctx.moveTo(p.cx - p.w * 0.34, p.baseY - jarH);
  ctx.quadraticCurveTo(p.cx - p.w * 0.52, p.baseY - jarH * 0.4, p.cx - p.w * 0.4, p.baseY);
  ctx.lineTo(p.cx + p.w * 0.4, p.baseY);
  ctx.quadraticCurveTo(p.cx + p.w * 0.52, p.baseY - jarH * 0.4, p.cx + p.w * 0.34, p.baseY - jarH);
  ctx.closePath();
  ctx.fill();
  outline(ctx);
  ctx.fillStyle = hsl(p.hue, 42, 46);
  ellipse(ctx, p.cx, p.baseY - jarH, p.w * 0.34, 5);
  ctx.fill();
  outline(ctx, 1.2);
}

function paintSpecimenJar(ctx, p) {
  const top = p.baseY - p.h;
  ctx.fillStyle = 'rgba(190, 225, 220, 0.32)';
  rr(ctx, p.cx - p.w / 2, top + 10, p.w, p.h - 10, 9);
  ctx.fill();
  ctx.save();
  rr(ctx, p.cx - p.w / 2, top + 10, p.w, p.h - 10, 9);
  ctx.clip();
  ctx.fillStyle = hsl(p.hue, 45, 55, 0.5);
  ctx.fillRect(p.cx - p.w / 2, top + p.h * 0.3, p.w, p.h);
  // the preserved specimen: a curled sprout, moth or tiny fish by variant
  ctx.strokeStyle = hsl(p.hue, 55, 30);
  ctx.fillStyle = hsl(p.hue, 55, 34);
  ctx.lineWidth = 3;
  if (p.variant === 0) {
    ctx.beginPath();
    ctx.moveTo(p.cx, p.baseY - 8);
    ctx.quadraticCurveTo(p.cx - p.w * 0.3, p.baseY - p.h * 0.45, p.cx + 2, top + p.h * 0.34);
    ctx.stroke();
    for (const [lx, ly, a] of [[-0.22, 0.62, -0.7], [0.2, 0.5, 0.7], [-0.16, 0.4, -0.6]]) {
      ctx.save();
      ctx.translate(p.cx + lx * p.w, p.baseY - p.h * ly);
      ctx.rotate(a);
      ellipse(ctx, 0, 0, p.w * 0.2, p.w * 0.09);
      ctx.fill();
      ctx.restore();
    }
  } else if (p.variant === 1) {
    for (const s of [-1, 1]) {
      ctx.save();
      ctx.translate(p.cx, top + p.h * 0.52);
      ctx.rotate(s * 0.55);
      ellipse(ctx, s * p.w * 0.2, 0, p.w * 0.24, p.w * 0.13);
      ctx.fill();
      ctx.restore();
    }
    ellipse(ctx, p.cx, top + p.h * 0.52, 4, p.h * 0.16);
    ctx.fill();
  } else {
    ellipse(ctx, p.cx, top + p.h * 0.58, p.w * 0.3, p.h * 0.13);
    ctx.fill();
    ctx.beginPath();
    ctx.moveTo(p.cx + p.w * 0.26, top + p.h * 0.58);
    ctx.lineTo(p.cx + p.w * 0.46, top + p.h * 0.46);
    ctx.lineTo(p.cx + p.w * 0.46, top + p.h * 0.7);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = '#fff8e6';
    ellipse(ctx, p.cx - p.w * 0.16, top + p.h * 0.55, 3, 3);
    ctx.fill();
  }
  ctx.restore();
  rr(ctx, p.cx - p.w / 2, top + 10, p.w, p.h - 10, 9);
  outline(ctx, 1.6);
  ctx.fillStyle = '#8a6a38';
  rr(ctx, p.cx - p.w * 0.42, top, p.w * 0.84, 12, 4);
  ctx.fill();
  outline(ctx, 1.2);
  ctx.fillStyle = 'rgba(255,255,255,0.35)';
  rr(ctx, p.cx - p.w * 0.36, top + 18, 5, p.h * 0.5, 3);
  ctx.fill();
}

function paintPlant(ctx, p) {
  const potH = p.h * 0.38;
  ctx.strokeStyle = hsl(110, 40, 34);
  ctx.lineWidth = 3;
  const leaves = 5 + p.variant;
  for (let i = 0; i < leaves; i++) {
    const a = -Math.PI / 2 + (i - (leaves - 1) / 2) * 0.42;
    const len = p.h * (0.5 + (i % 3) * 0.09);
    const tipX = p.cx + Math.cos(a) * len * 0.72;
    const tipY = p.baseY - potH + Math.sin(a) * len;
    ctx.beginPath();
    ctx.moveTo(p.cx, p.baseY - potH + 4);
    ctx.quadraticCurveTo(p.cx + Math.cos(a) * len * 0.3, p.baseY - potH + Math.sin(a) * len * 0.6, tipX, tipY);
    ctx.stroke();
    ctx.save();
    ctx.translate(tipX, tipY);
    ctx.rotate(a + Math.PI / 2);
    ctx.fillStyle = hsl(105 + (i % 3) * 14, 45, 38);
    ellipse(ctx, 0, -8, 6.5, 13);
    ctx.fill();
    ctx.restore();
  }
  if (p.detail === 1) { // one bright bloom
    const bx = p.cx + p.w * 0.2;
    const by = p.baseY - p.h * 0.94;
    ctx.fillStyle = hsl(p.hue, 78, 62);
    for (let i = 0; i < 5; i++) {
      const a = (i / 5) * Math.PI * 2;
      ellipse(ctx, bx + Math.cos(a) * 7, by + Math.sin(a) * 7, 6, 6);
      ctx.fill();
    }
    ctx.fillStyle = '#ffd95e';
    ellipse(ctx, bx, by, 4.6, 4.6);
    ctx.fill();
  }
  ctx.fillStyle = hsl(p.hue, 48, 42);
  ctx.beginPath();
  ctx.moveTo(p.cx - p.w * 0.42, p.baseY - potH);
  ctx.lineTo(p.cx + p.w * 0.42, p.baseY - potH);
  ctx.lineTo(p.cx + p.w * 0.3, p.baseY);
  ctx.lineTo(p.cx - p.w * 0.3, p.baseY);
  ctx.closePath();
  ctx.fill();
  outline(ctx);
  ctx.fillStyle = hsl(p.hue, 50, 52);
  rr(ctx, p.cx - p.w * 0.46, p.baseY - potH - 7, p.w * 0.92, 10, 3);
  ctx.fill();
  outline(ctx, 1.2);
}

function paintClock(ctx, p) {
  const r = Math.min(p.w, p.h) / 2;
  const cy = p.baseY - r - 2;
  ctx.fillStyle = hsl(p.hue, 42, 30);
  ellipse(ctx, p.cx, cy, r, r);
  ctx.fill();
  outline(ctx, 2);
  ctx.fillStyle = '#f4e8c8';
  ellipse(ctx, p.cx, cy, r * 0.84, r * 0.84);
  ctx.fill();
  outline(ctx, 1.2);
  ctx.fillStyle = '#4a3820';
  for (let i = 0; i < 12; i++) {
    const a = (i / 12) * Math.PI * 2;
    ellipse(ctx, p.cx + Math.sin(a) * r * 0.7, cy - Math.cos(a) * r * 0.7, i % 3 === 0 ? 3 : 1.8, i % 3 === 0 ? 3 : 1.8);
    ctx.fill();
  }
  const hour = ((p.detail || 0) % 12) / 12 * Math.PI * 2;
  const minute = ((p.variant * 3 + 2) % 12) / 12 * Math.PI * 2;
  ctx.strokeStyle = '#33241a';
  ctx.lineCap = 'round';
  ctx.lineWidth = 4.4;
  ctx.beginPath();
  ctx.moveTo(p.cx, cy);
  ctx.lineTo(p.cx + Math.sin(hour) * r * 0.46, cy - Math.cos(hour) * r * 0.46);
  ctx.stroke();
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.moveTo(p.cx, cy);
  ctx.lineTo(p.cx + Math.sin(minute) * r * 0.68, cy - Math.cos(minute) * r * 0.68);
  ctx.stroke();
  ctx.fillStyle = '#b08a3e';
  ellipse(ctx, p.cx, cy, 4, 4);
  ctx.fill();
}

function paintHourglass(ctx, p) {
  const top = p.baseY - p.h;
  ctx.fillStyle = '#6b4e26';
  rr(ctx, p.cx - p.w / 2, top, p.w, 7, 3);
  ctx.fill();
  rr(ctx, p.cx - p.w / 2, p.baseY - 7, p.w, 7, 3);
  ctx.fill();
  outline(ctx, 1.2);
  ctx.fillStyle = 'rgba(200, 228, 235, 0.4)';
  ctx.beginPath();
  ctx.moveTo(p.cx - p.w * 0.36, top + 7);
  ctx.quadraticCurveTo(p.cx - p.w * 0.36, p.baseY - p.h / 2, p.cx - 3, p.baseY - p.h / 2);
  ctx.quadraticCurveTo(p.cx - p.w * 0.36, p.baseY - p.h / 2, p.cx - p.w * 0.36, p.baseY - 7);
  ctx.lineTo(p.cx + p.w * 0.36, p.baseY - 7);
  ctx.quadraticCurveTo(p.cx + p.w * 0.36, p.baseY - p.h / 2, p.cx + 3, p.baseY - p.h / 2);
  ctx.quadraticCurveTo(p.cx + p.w * 0.36, p.baseY - p.h / 2, p.cx + p.w * 0.36, top + 7);
  ctx.closePath();
  ctx.fill();
  outline(ctx, 1.4);
  ctx.fillStyle = hsl(p.hue, 80, 58);
  if (p.detail === 0) { // sand still up top
    ctx.beginPath();
    ctx.moveTo(p.cx - p.w * 0.3, top + 12);
    ctx.lineTo(p.cx + p.w * 0.3, top + 12);
    ctx.lineTo(p.cx, p.baseY - p.h / 2 - 2);
    ctx.closePath();
    ctx.fill();
  } else { // sand has run through
    ctx.beginPath();
    ctx.moveTo(p.cx - p.w * 0.3, p.baseY - 9);
    ctx.lineTo(p.cx + p.w * 0.3, p.baseY - 9);
    ctx.lineTo(p.cx, p.baseY - p.h * 0.3);
    ctx.closePath();
    ctx.fill();
    ctx.fillRect(p.cx - 1, p.baseY - p.h / 2, 2, p.h * 0.2);
  }
}

function paintTeapot(ctx, p) {
  const bodyY = p.baseY - p.h * 0.42;
  if (p.detail === 1) { // curl of steam
    ctx.strokeStyle = 'rgba(240, 240, 255, 0.75)';
    ctx.lineWidth = 3;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(p.cx - 4, p.baseY - p.h * 0.92);
    ctx.quadraticCurveTo(p.cx + 8, p.baseY - p.h * 1.04, p.cx - 2, p.baseY - p.h * 1.14);
    ctx.stroke();
  }
  ctx.fillStyle = hsl(p.hue, 55, 46);
  ctx.beginPath(); // spout
  ctx.moveTo(p.cx - p.w * 0.3, bodyY - 4);
  ctx.quadraticCurveTo(p.cx - p.w * 0.62, bodyY - p.h * 0.3, p.cx - p.w * 0.56, bodyY - p.h * 0.44);
  ctx.quadraticCurveTo(p.cx - p.w * 0.4, bodyY - p.h * 0.2, p.cx - p.w * 0.24, bodyY + 6);
  ctx.closePath();
  ctx.fill();
  outline(ctx, 1.4);
  ellipse(ctx, p.cx, bodyY, p.w * 0.36, p.h * 0.4);
  ctx.fill();
  outline(ctx);
  ctx.strokeStyle = hsl(p.hue, 55, 36);
  ctx.lineWidth = 5;
  ctx.beginPath();
  ctx.arc(p.cx + p.w * 0.42, bodyY - 2, p.h * 0.24, -1.2, 1.2);
  ctx.stroke();
  ctx.fillStyle = hsl(p.hue, 58, 56);
  ellipse(ctx, p.cx, bodyY - p.h * 0.38, p.w * 0.2, 6);
  ctx.fill();
  outline(ctx, 1.2);
  ctx.fillStyle = '#ffd95e';
  ellipse(ctx, p.cx, bodyY - p.h * 0.48, 5, 5);
  ctx.fill();
  ctx.fillStyle = 'rgba(255,255,255,0.5)';
  ellipse(ctx, p.cx - p.w * 0.14, bodyY - p.h * 0.14, 5, 10);
  ctx.fill();
}

function paintMug(ctx, p) {
  const top = p.baseY - p.h;
  ctx.strokeStyle = hsl(p.hue, 55, 40);
  ctx.lineWidth = 5;
  ctx.beginPath();
  ctx.arc(p.cx + p.w * 0.42, top + p.h * 0.5, p.h * 0.26, -1.25, 1.25);
  ctx.stroke();
  ctx.fillStyle = hsl(p.hue, 58, 50);
  rr(ctx, p.cx - p.w * 0.38, top, p.w * 0.76, p.h, 6);
  ctx.fill();
  outline(ctx);
  ctx.fillStyle = '#4a2c18';
  ellipse(ctx, p.cx, top + 4, p.w * 0.32, 5);
  ctx.fill();
  ctx.fillStyle = 'rgba(255, 240, 205, 0.9)';
  // a little star or moon stamped on the mug
  if (p.variant % 2 === 0) {
    drawStar(ctx, p.cx, top + p.h * 0.55, 9, 4);
    ctx.fill();
  } else {
    ellipse(ctx, p.cx, top + p.h * 0.55, 8, 8);
    ctx.fill();
    ctx.fillStyle = hsl(p.hue, 58, 50);
    ellipse(ctx, p.cx + 4, top + p.h * 0.5, 7, 7);
    ctx.fill();
  }
}

export function drawStar(ctx, x, y, outer, inner) {
  ctx.beginPath();
  for (let i = 0; i < 10; i++) {
    const r = i % 2 === 0 ? outer : inner;
    const a = -Math.PI / 2 + (i / 10) * Math.PI * 2;
    const px = x + Math.cos(a) * r;
    const py = y + Math.sin(a) * r;
    if (i === 0) ctx.moveTo(px, py); else ctx.lineTo(px, py);
  }
  ctx.closePath();
}

function paintKey(ctx, p) {
  ctx.save();
  ctx.translate(p.cx, p.baseY - p.h / 2);
  ctx.rotate(p.flip ? 0.5 : -0.5);
  ctx.strokeStyle = '#c9a24d';
  ctx.fillStyle = '#c9a24d';
  ctx.lineWidth = 5;
  ctx.beginPath();
  ctx.arc(0, -p.h * 0.32, p.w * 0.3, 0, Math.PI * 2);
  ctx.stroke();
  ctx.fillRect(-2.6, -p.h * 0.14, 5.2, p.h * 0.56);
  ctx.fillRect(2, p.h * 0.22, p.w * 0.3, 5);
  ctx.fillRect(2, p.h * 0.36, p.w * 0.24, 5);
  ctx.restore();
}

function paintSpectacles(ctx, p) {
  const cy = p.baseY - p.h / 2;
  ctx.strokeStyle = '#8a6a38';
  ctx.lineWidth = 3;
  for (const s of [-1, 1]) {
    ellipse(ctx, p.cx + s * p.w * 0.26, cy, p.w * 0.24, p.h * 0.42);
    ctx.stroke();
    ctx.fillStyle = 'rgba(200, 228, 255, 0.22)';
    ctx.fill();
  }
  ctx.beginPath();
  ctx.moveTo(p.cx - p.w * 0.05, cy - 3);
  ctx.quadraticCurveTo(p.cx, cy - 9, p.cx + p.w * 0.05, cy - 3);
  ctx.stroke();
  ctx.beginPath();
  ctx.moveTo(p.cx - p.w * 0.5, cy - 4);
  ctx.lineTo(p.cx - p.w * 0.62, cy - p.h * 0.4);
  ctx.moveTo(p.cx + p.w * 0.5, cy - 4);
  ctx.lineTo(p.cx + p.w * 0.62, cy - p.h * 0.4);
  ctx.stroke();
}

function paintQuill(ctx, p) {
  ctx.fillStyle = '#2c2c3e';
  rr(ctx, p.cx - p.w * 0.3, p.baseY - p.h * 0.34, p.w * 0.6, p.h * 0.34, 5);
  ctx.fill();
  outline(ctx, 1.2);
  ctx.fillStyle = '#c9a24d';
  rr(ctx, p.cx - p.w * 0.34, p.baseY - p.h * 0.4, p.w * 0.68, 7, 3);
  ctx.fill();
  ctx.save();
  ctx.translate(p.cx + 2, p.baseY - p.h * 0.36);
  ctx.rotate(0.5);
  ctx.fillStyle = hsl(p.hue, 30, 92);
  ctx.beginPath();
  ctx.moveTo(0, 0);
  ctx.quadraticCurveTo(p.w * 0.5, -p.h * 0.34, p.w * 0.34, -p.h * 0.78);
  ctx.quadraticCurveTo(p.w * 0.02, -p.h * 0.5, 0, 0);
  ctx.fill();
  outline(ctx, 1);
  ctx.strokeStyle = hsl(p.hue, 30, 66);
  ctx.lineWidth = 1.6;
  ctx.beginPath();
  ctx.moveTo(0, 0);
  ctx.quadraticCurveTo(p.w * 0.2, -p.h * 0.4, p.w * 0.34, -p.h * 0.78);
  ctx.stroke();
  ctx.restore();
}

function paintCompass(ctx, p) {
  const r = Math.min(p.w, p.h) / 2;
  const cy = p.baseY - r;
  ctx.fillStyle = '#8a6a38';
  ellipse(ctx, p.cx, cy, r, r);
  ctx.fill();
  outline(ctx, 1.6);
  ctx.fillStyle = '#f4e8c8';
  ellipse(ctx, p.cx, cy, r * 0.82, r * 0.82);
  ctx.fill();
  const a = ((p.detail || 0) % 8) / 8 * Math.PI * 2;
  ctx.fillStyle = '#c0392b';
  ctx.beginPath();
  ctx.moveTo(p.cx + Math.sin(a) * r * 0.72, cy - Math.cos(a) * r * 0.72);
  ctx.lineTo(p.cx + Math.cos(a) * r * 0.16, cy + Math.sin(a) * r * 0.16);
  ctx.lineTo(p.cx - Math.cos(a) * r * 0.16, cy - Math.sin(a) * r * 0.16);
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = '#33506e';
  ctx.beginPath();
  ctx.moveTo(p.cx - Math.sin(a) * r * 0.72, cy + Math.cos(a) * r * 0.72);
  ctx.lineTo(p.cx + Math.cos(a) * r * 0.16, cy + Math.sin(a) * r * 0.16);
  ctx.lineTo(p.cx - Math.cos(a) * r * 0.16, cy - Math.sin(a) * r * 0.16);
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = '#4a3820';
  ellipse(ctx, p.cx, cy, 3.4, 3.4);
  ctx.fill();
}

function paintBell(ctx, p) {
  const top = p.baseY - p.h;
  ctx.fillStyle = '#8a6a38';
  rr(ctx, p.cx - 3, top, 6, 10, 3);
  ctx.fill();
  const grad = ctx.createLinearGradient(p.cx - p.w / 2, 0, p.cx + p.w / 2, 0);
  grad.addColorStop(0, '#a87f34');
  grad.addColorStop(0.45, '#f0cd78');
  grad.addColorStop(1, '#96702c');
  ctx.fillStyle = grad;
  ctx.beginPath();
  ctx.moveTo(p.cx - p.w * 0.2, top + 10);
  ctx.quadraticCurveTo(p.cx - p.w * 0.46, top + p.h * 0.55, p.cx - p.w * 0.5, p.baseY - 8);
  ctx.lineTo(p.cx + p.w * 0.5, p.baseY - 8);
  ctx.quadraticCurveTo(p.cx + p.w * 0.46, top + p.h * 0.55, p.cx + p.w * 0.2, top + 10);
  ctx.closePath();
  ctx.fill();
  outline(ctx, 1.4);
  ctx.fillStyle = '#6b4e26';
  ellipse(ctx, p.cx, p.baseY - 4, 6, 5);
  ctx.fill();
}

function paintFramedChart(ctx, p) {
  const x = p.cx - p.w / 2;
  const y = p.baseY - p.h;
  ctx.fillStyle = '#5a4020';
  rr(ctx, x, y, p.w, p.h, 4);
  ctx.fill();
  outline(ctx, 1.6);
  ctx.fillStyle = hsl(232, 42, 20);
  rr(ctx, x + 6, y + 6, p.w - 12, p.h - 12, 3);
  ctx.fill();
  // constellation, three shapes by detail
  const shapes = [
    [[0.2, 0.7], [0.38, 0.45], [0.55, 0.58], [0.72, 0.3], [0.84, 0.48]],
    [[0.18, 0.3], [0.4, 0.3], [0.5, 0.55], [0.66, 0.42], [0.82, 0.66]],
    [[0.24, 0.62], [0.42, 0.34], [0.6, 0.62], [0.78, 0.34]],
  ];
  const pts = shapes[(p.detail || 0) % shapes.length];
  ctx.strokeStyle = 'rgba(190, 210, 255, 0.55)';
  ctx.lineWidth = 1.4;
  ctx.beginPath();
  pts.forEach(([fx, fy], i) => {
    const px = x + 8 + fx * (p.w - 16);
    const py = y + 8 + fy * (p.h - 16);
    if (i === 0) ctx.moveTo(px, py); else ctx.lineTo(px, py);
  });
  ctx.stroke();
  ctx.fillStyle = '#ffeeb8';
  for (const [fx, fy] of pts) {
    drawStar(ctx, x + 8 + fx * (p.w - 16), y + 8 + fy * (p.h - 16), 4.6, 2);
    ctx.fill();
  }
  ctx.fillStyle = 'rgba(255,255,255,0.65)';
  for (let i = 0; i < 9; i++) {
    const sx = x + 12 + ((i * 37 + p.variant * 13) % Math.max(10, p.w - 24));
    const sy = y + 12 + ((i * 23 + 7) % Math.max(10, p.h - 24));
    ellipse(ctx, sx, sy, 1.4, 1.4);
    ctx.fill();
  }
}

function paintPortrait(ctx, p) {
  const x = p.cx - p.w / 2;
  const y = p.baseY - p.h;
  ctx.fillStyle = '#6b4e26';
  rr(ctx, x, y, p.w, p.h, 5);
  ctx.fill();
  outline(ctx, 1.6);
  ctx.fillStyle = hsl(p.hue, 36, 30);
  rr(ctx, x + 6, y + 6, p.w - 12, p.h - 12, 4);
  ctx.fill();
  ctx.save();
  rr(ctx, x + 6, y + 6, p.w - 12, p.h - 12, 4);
  ctx.clip();
  ctx.fillStyle = hsl(p.hue, 30, 18);
  ellipse(ctx, p.cx, y + p.h * 0.46, p.w * 0.2, p.h * 0.2);
  ctx.fill();
  ctx.beginPath();
  ctx.ellipse(p.cx, y + p.h * 1.02, p.w * 0.36, p.h * 0.34, 0, Math.PI, 0);
  ctx.fill();
  // A pale ruff collar and a glinting brooch, so the sitter reads as a person.
  ctx.fillStyle = 'rgba(244, 232, 200, 0.85)';
  for (let i = 0; i < 7; i++) {
    const a = Math.PI * (0.18 + i * 0.107);
    ellipse(ctx, p.cx + Math.cos(a) * p.w * 0.2, y + p.h * 0.62 + Math.sin(a) * p.h * 0.07, 5.4, 4.4);
    ctx.fill();
  }
  ctx.fillStyle = '#ffd95e';
  drawStar(ctx, p.cx, y + p.h * 0.8, 6, 2.8);
  ctx.fill();
  if (p.detail === 1) { // the sitter wears a tall hat in one picture
    ctx.fillRect(p.cx - p.w * 0.17, y + p.h * 0.1, p.w * 0.34, p.h * 0.24);
    ctx.fillRect(p.cx - p.w * 0.27, y + p.h * 0.31, p.w * 0.54, 5);
  }
  ctx.restore();
}

function paintCat(ctx, p) {
  const dir = p.flip ? -1 : 1;
  ctx.save();
  ctx.translate(p.cx, p.baseY);
  ctx.scale(dir, 1);
  // tail curled around the body
  ctx.strokeStyle = hsl(p.hue, 42, 40);
  ctx.lineWidth = 9;
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(-p.w * 0.4, -8);
  ctx.quadraticCurveTo(-p.w * 0.58, -p.h * 0.5, -p.w * 0.3, -p.h * 0.72);
  ctx.stroke();
  ctx.fillStyle = hsl(p.hue, 42, 46);
  ellipse(ctx, 0, -p.h * 0.34, p.w * 0.46, p.h * 0.36);
  ctx.fill();
  outline(ctx, 1.4);
  ctx.strokeStyle = hsl(p.hue, 45, 34);
  ctx.lineWidth = 4;
  for (const fx of [-0.24, -0.05, 0.14]) {
    ctx.beginPath();
    ctx.moveTo(p.w * fx, -p.h * 0.66);
    ctx.quadraticCurveTo(p.w * (fx + 0.05), -p.h * 0.4, p.w * fx, -p.h * 0.16);
    ctx.stroke();
  }
  // head resting on paws
  const hx = p.w * 0.34;
  const hy = -p.h * 0.42;
  ctx.fillStyle = hsl(p.hue, 42, 50);
  for (const s of [-1, 1]) {
    ctx.beginPath();
    ctx.moveTo(hx + s * p.w * 0.05, hy - p.h * 0.2);
    ctx.lineTo(hx + s * p.w * 0.16, hy - p.h * 0.46);
    ctx.lineTo(hx + s * p.w * 0.24, hy - p.h * 0.14);
    ctx.closePath();
    ctx.fill();
    outline(ctx, 1.2);
  }
  ellipse(ctx, hx, hy, p.w * 0.24, p.h * 0.3);
  ctx.fill();
  outline(ctx, 1.4);
  ctx.strokeStyle = '#2c1c10';
  ctx.lineWidth = 2.2;
  if (p.detail === 1) { // eyes open, watching you
    ctx.fillStyle = '#20301c';
    for (const s of [-1, 1]) {
      ellipse(ctx, hx + s * p.w * 0.1, hy - 2, 3.2, 4.6);
      ctx.fill();
    }
  } else {
    for (const s of [-1, 1]) {
      ctx.beginPath();
      ctx.arc(hx + s * p.w * 0.1, hy - 4, 4.4, 0.25, Math.PI - 0.25);
      ctx.stroke();
    }
  }
  ctx.fillStyle = '#c46a7a';
  ctx.beginPath();
  ctx.moveTo(hx - 3.4, hy + p.h * 0.1);
  ctx.lineTo(hx + 3.4, hy + p.h * 0.1);
  ctx.lineTo(hx, hy + p.h * 0.17);
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = hsl(p.hue, 42, 54);
  ellipse(ctx, p.w * 0.3, -6, p.w * 0.2, 7);
  ctx.fill();
  outline(ctx, 1.1);
  ctx.restore();
}

function paintOwl(ctx, p) {
  const top = p.baseY - p.h;
  ctx.fillStyle = '#5a4020';
  rr(ctx, p.cx - p.w * 0.55, p.baseY - 6, p.w * 1.1, 7, 3);
  ctx.fill();
  ctx.fillStyle = hsl(p.hue, 40, 38);
  ellipse(ctx, p.cx, top + p.h * 0.52, p.w * 0.42, p.h * 0.46);
  ctx.fill();
  outline(ctx);
  ctx.fillStyle = hsl(p.hue, 42, 58);
  ellipse(ctx, p.cx, top + p.h * 0.66, p.w * 0.27, p.h * 0.3);
  ctx.fill();
  ctx.strokeStyle = hsl(p.hue, 40, 44);
  ctx.lineWidth = 2;
  for (let i = 0; i < 3; i++) {
    ctx.beginPath();
    ctx.arc(p.cx, top + p.h * (0.52 + i * 0.13), p.w * 0.18, 0.3, Math.PI - 0.3);
    ctx.stroke();
  }
  for (const s of [-1, 1]) { // ear tufts
    ctx.fillStyle = hsl(p.hue, 40, 34);
    ctx.beginPath();
    ctx.moveTo(p.cx + s * p.w * 0.14, top + p.h * 0.16);
    ctx.lineTo(p.cx + s * p.w * 0.4, top - 2);
    ctx.lineTo(p.cx + s * p.w * 0.38, top + p.h * 0.24);
    ctx.closePath();
    ctx.fill();
  }
  ctx.fillStyle = '#f4e8c8';
  for (const s of [-1, 1]) {
    ellipse(ctx, p.cx + s * p.w * 0.18, top + p.h * 0.32, p.w * 0.17, p.h * 0.15);
    ctx.fill();
  }
  if (p.detail === 1) {
    ctx.fillStyle = '#241a10';
    for (const s of [-1, 1]) {
      ellipse(ctx, p.cx + s * p.w * 0.18, top + p.h * 0.32, 4.4, 5.4);
      ctx.fill();
      ctx.fillStyle = '#fff';
      ellipse(ctx, p.cx + s * p.w * 0.18 + 1.6, top + p.h * 0.3, 1.5, 1.5);
      ctx.fill();
      ctx.fillStyle = '#241a10';
    }
  } else {
    ctx.strokeStyle = '#241a10';
    ctx.lineWidth = 2.4;
    for (const s of [-1, 1]) {
      ctx.beginPath();
      ctx.arc(p.cx + s * p.w * 0.18, top + p.h * 0.28, 5, 0.3, Math.PI - 0.3);
      ctx.stroke();
    }
  }
  ctx.fillStyle = '#e0a83c';
  ctx.beginPath();
  ctx.moveTo(p.cx - 4.6, top + p.h * 0.42);
  ctx.lineTo(p.cx + 4.6, top + p.h * 0.42);
  ctx.lineTo(p.cx, top + p.h * 0.52);
  ctx.closePath();
  ctx.fill();
}

function paintMushrooms(ctx, p) {
  const caps = [[-0.26, 0.62, 0.34], [0.16, 0.92, 0.42], [0.38, 0.5, 0.26]];
  for (const [fx, fh, fw] of caps) {
    const x = p.cx + fx * p.w;
    const capY = p.baseY - p.h * fh;
    ctx.fillStyle = '#efe3c2';
    rr(ctx, x - 4.5, capY, 9, p.h * fh, 4);
    ctx.fill();
    outline(ctx, 1);
    ctx.fillStyle = hsl(p.hue, 62, 46);
    ctx.beginPath();
    ctx.ellipse(x, capY + 2, p.w * fw, p.h * 0.24, 0, Math.PI, 0);
    ctx.closePath();
    ctx.fill();
    outline(ctx, 1.2);
    ctx.fillStyle = 'rgba(255, 248, 230, 0.9)';
    for (const [dx, dy] of [[-0.4, -0.5], [0.15, -0.75], [0.5, -0.35]]) {
      ellipse(ctx, x + dx * p.w * fw, capY + dy * p.h * 0.2, 3.2, 2.4);
      ctx.fill();
    }
  }
}

function paintCrystalBall(ctx, p) {
  const r = Math.min(p.w, p.h * 0.74) / 2;
  const cy = p.baseY - p.h + r + 2;
  if (p.detail === 1) paintGlow(ctx, p.cx, cy, r * 2.1, 0.4);
  ctx.fillStyle = '#4a3820';
  ctx.beginPath();
  ctx.moveTo(p.cx - p.w * 0.36, p.baseY);
  ctx.lineTo(p.cx + p.w * 0.36, p.baseY);
  ctx.lineTo(p.cx + r * 0.55, cy + r * 0.78);
  ctx.lineTo(p.cx - r * 0.55, cy + r * 0.78);
  ctx.closePath();
  ctx.fill();
  outline(ctx, 1.2);
  const grad = ctx.createRadialGradient(p.cx - r * 0.35, cy - r * 0.4, r * 0.15, p.cx, cy, r);
  grad.addColorStop(0, hsl(p.hue, 70, 82, 0.95));
  grad.addColorStop(0.6, hsl(p.hue, 62, 52, 0.9));
  grad.addColorStop(1, hsl(p.hue, 58, 30, 0.95));
  ctx.fillStyle = grad;
  ellipse(ctx, p.cx, cy, r, r);
  ctx.fill();
  outline(ctx, 1.6);
  ctx.fillStyle = 'rgba(255,255,255,0.85)';
  for (const [fx, fy, s] of [[-0.3, -0.1, 4.6], [0.28, 0.22, 3.6], [0.05, -0.45, 3]]) {
    drawStar(ctx, p.cx + fx * r, cy + fy * r, s, s * 0.45);
    ctx.fill();
  }
  ctx.fillStyle = 'rgba(255,255,255,0.5)';
  ellipse(ctx, p.cx - r * 0.42, cy - r * 0.48, r * 0.16, r * 0.26);
  ctx.fill();
}

function paintPotion(ctx, p) {
  const top = p.baseY - p.h;
  ctx.fillStyle = '#a87f4d';
  rr(ctx, p.cx - 5, top, 10, 12, 3);
  ctx.fill();
  outline(ctx, 1);
  ctx.fillStyle = hsl(p.hue, 62, 48, 0.92);
  if (p.variant === 0) { // round flask
    ellipse(ctx, p.cx, p.baseY - p.h * 0.34, p.w * 0.46, p.h * 0.36);
    ctx.fill();
    ctx.fillRect(p.cx - 6, top + 8, 12, p.h * 0.34);
  } else if (p.variant === 1) { // tall bottle
    rr(ctx, p.cx - p.w * 0.3, top + p.h * 0.3, p.w * 0.6, p.h * 0.7, 7);
    ctx.fill();
    ctx.fillRect(p.cx - 5.5, top + 8, 11, p.h * 0.3);
  } else { // diamond vial
    ctx.beginPath();
    ctx.moveTo(p.cx, top + p.h * 0.26);
    ctx.lineTo(p.cx + p.w * 0.44, p.baseY - p.h * 0.42);
    ctx.lineTo(p.cx, p.baseY);
    ctx.lineTo(p.cx - p.w * 0.44, p.baseY - p.h * 0.42);
    ctx.closePath();
    ctx.fill();
  }
  outline(ctx, 1.4);
  ctx.fillStyle = 'rgba(255,255,255,0.55)';
  for (const [fx, fy, r] of [[-0.16, 0.3, 3.4], [0.14, 0.48, 2.6], [0.02, 0.66, 2]]) {
    ellipse(ctx, p.cx + fx * p.w, p.baseY - p.h * fy, r, r);
    ctx.fill();
  }
  ctx.fillStyle = 'rgba(255, 244, 214, 0.92)';
  rr(ctx, p.cx - p.w * 0.2, p.baseY - p.h * 0.42, p.w * 0.4, p.h * 0.2, 2);
  ctx.fill();
}

function paintTelescope(ctx, p) {
  ctx.save();
  ctx.translate(p.cx, p.baseY - p.h * 0.52);
  ctx.rotate(-0.62 + (p.detail || 0) * 0.24);
  const grad = ctx.createLinearGradient(0, -10, 0, 10);
  grad.addColorStop(0, '#e8c87a');
  grad.addColorStop(0.5, '#b08a3e');
  grad.addColorStop(1, '#7a5a26');
  ctx.fillStyle = grad;
  rr(ctx, -p.w * 0.52, -9, p.w * 1.04, 18, 8);
  ctx.fill();
  outline(ctx, 1.4);
  ctx.fillStyle = '#5a4020';
  rr(ctx, p.w * 0.34, -11, 9, 22, 3);
  ctx.fill();
  rr(ctx, -p.w * 0.58, -6, 10, 12, 3);
  ctx.fill();
  ctx.fillStyle = 'rgba(170, 220, 255, 0.85)';
  ellipse(ctx, p.w * 0.52, 0, 3.4, 7.5);
  ctx.fill();
  ctx.restore();
  ctx.strokeStyle = '#4a3820';
  ctx.lineWidth = 4.4;
  ctx.lineCap = 'round';
  for (const dx of [-0.34, 0, 0.34]) {
    ctx.beginPath();
    ctx.moveTo(p.cx, p.baseY - p.h * 0.5);
    ctx.lineTo(p.cx + dx * p.w, p.baseY);
    ctx.stroke();
  }
}

function paintMetronome(ctx, p) {
  const top = p.baseY - p.h;
  ctx.fillStyle = hsl(p.hue, 45, 32);
  ctx.beginPath();
  ctx.moveTo(p.cx - p.w * 0.2, top);
  ctx.lineTo(p.cx + p.w * 0.2, top);
  ctx.lineTo(p.cx + p.w * 0.48, p.baseY);
  ctx.lineTo(p.cx - p.w * 0.48, p.baseY);
  ctx.closePath();
  ctx.fill();
  outline(ctx);
  ctx.fillStyle = '#f4e8c8';
  ctx.beginPath();
  ctx.moveTo(p.cx - p.w * 0.13, top + 8);
  ctx.lineTo(p.cx + p.w * 0.13, top + 8);
  ctx.lineTo(p.cx + p.w * 0.3, p.baseY - 8);
  ctx.lineTo(p.cx - p.w * 0.3, p.baseY - 8);
  ctx.closePath();
  ctx.fill();
  ctx.save();
  ctx.translate(p.cx, p.baseY - 12);
  ctx.rotate(p.detail === 1 ? 0.42 : -0.42);
  ctx.strokeStyle = '#8a6a38';
  ctx.lineWidth = 3.4;
  ctx.beginPath();
  ctx.moveTo(0, 0);
  ctx.lineTo(0, -p.h * 0.72);
  ctx.stroke();
  ctx.fillStyle = '#c9a24d';
  rr(ctx, -7, -p.h * 0.62, 14, 10, 2);
  ctx.fill();
  outline(ctx, 1);
  ctx.restore();
}

function paintMask(ctx, p) {
  const cy = p.baseY - p.h / 2;
  ctx.fillStyle = hsl(p.hue, 55, 52);
  ctx.beginPath();
  ctx.moveTo(p.cx - p.w / 2, cy - p.h * 0.28);
  ctx.quadraticCurveTo(p.cx, cy - p.h * 0.62, p.cx + p.w / 2, cy - p.h * 0.28);
  ctx.quadraticCurveTo(p.cx + p.w * 0.3, cy + p.h * 0.42, p.cx, cy + p.h * 0.3);
  ctx.quadraticCurveTo(p.cx - p.w * 0.3, cy + p.h * 0.42, p.cx - p.w / 2, cy - p.h * 0.28);
  ctx.closePath();
  ctx.fill();
  outline(ctx);
  ctx.fillStyle = '#241a2e';
  for (const s of [-1, 1]) {
    ellipse(ctx, p.cx + s * p.w * 0.22, cy - p.h * 0.08, p.w * 0.13, p.h * 0.13);
    ctx.fill();
  }
  ctx.fillStyle = '#ffd95e';
  drawStar(ctx, p.cx, cy - p.h * 0.34, 6, 2.8);
  ctx.fill();
  ctx.strokeStyle = 'rgba(255, 240, 205, 0.8)';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.arc(p.cx, cy + p.h * 0.05, p.w * 0.2, 0.4, Math.PI - 0.4);
  ctx.stroke();
}

function paintStarOrnament(ctx, p) {
  const cy = p.baseY - p.h / 2;
  paintGlow(ctx, p.cx, cy, p.w * 0.95, 0.4);
  ctx.strokeStyle = 'rgba(230, 210, 170, 0.7)';
  ctx.lineWidth = 1.6;
  ctx.beginPath();
  ctx.moveTo(p.cx, cy - p.h / 2);
  ctx.lineTo(p.cx, cy - p.h * 0.3);
  ctx.stroke();
  ctx.fillStyle = hsl(p.hue, 85, 62);
  drawStar(ctx, p.cx, cy, p.w / 2, p.w * 0.22);
  ctx.fill();
  outline(ctx, 1.2);
  ctx.fillStyle = 'rgba(255,255,255,0.75)';
  ellipse(ctx, p.cx - p.w * 0.12, cy - p.h * 0.12, 3, 3);
  ctx.fill();
}

function paintBulb(ctx, p) {
  const cy = p.baseY - p.h / 2;
  const lit = p.detail !== 0;
  if (lit) paintGlow(ctx, p.cx, cy, p.w * 1.5, 0.5);
  ctx.fillStyle = '#4a3820';
  rr(ctx, p.cx - 3.4, cy - p.h / 2, 6.8, 7, 2);
  ctx.fill();
  ctx.fillStyle = lit ? hsl(p.hue, 88, 64) : hsl(p.hue, 22, 42);
  ellipse(ctx, p.cx, cy + 3, p.w / 2, p.h * 0.36);
  ctx.fill();
  outline(ctx, 1.1);
  if (lit) {
    ctx.fillStyle = 'rgba(255,255,255,0.8)';
    ellipse(ctx, p.cx - p.w * 0.16, cy - 1, 2.6, 3.6);
    ctx.fill();
  }
}

function paintArmillary(ctx, p) {
  const r = Math.min(p.w, p.h * 0.76) / 2;
  const cy = p.baseY - p.h + r + 2;
  ctx.fillStyle = '#4a3820';
  ctx.beginPath();
  ctx.moveTo(p.cx - p.w * 0.32, p.baseY);
  ctx.lineTo(p.cx + p.w * 0.32, p.baseY);
  ctx.lineTo(p.cx + 4, cy + r * 0.8);
  ctx.lineTo(p.cx - 4, cy + r * 0.8);
  ctx.closePath();
  ctx.fill();
  outline(ctx, 1.1);
  ctx.strokeStyle = '#c9a24d';
  ctx.lineWidth = 3;
  ellipse(ctx, p.cx, cy, r, r);
  ctx.stroke();
  ctx.lineWidth = 2.2;
  ctx.beginPath();
  ctx.ellipse(p.cx, cy, r, r * 0.36, 0.5, 0, Math.PI * 2);
  ctx.stroke();
  ctx.beginPath();
  ctx.ellipse(p.cx, cy, r * 0.36, r, 0.5, 0, Math.PI * 2);
  ctx.stroke();
  ctx.beginPath();
  ctx.ellipse(p.cx, cy, r * 0.92, r * 0.3, -0.35, 0, Math.PI * 2);
  ctx.stroke();
  ctx.fillStyle = hsl(p.hue, 70, 55);
  ellipse(ctx, p.cx, cy, r * 0.22, r * 0.22);
  ctx.fill();
  outline(ctx, 1);
}

const PAINTERS = {
  book: paintBook,
  stackBooks: paintStackBooks,
  lantern: paintLantern,
  candle: paintCandle,
  globe: paintGlobe,
  scrollJar: paintScrollJar,
  specimenJar: paintSpecimenJar,
  plant: paintPlant,
  clock: paintClock,
  hourglass: paintHourglass,
  teapot: paintTeapot,
  mug: paintMug,
  key: paintKey,
  spectacles: paintSpectacles,
  quill: paintQuill,
  compass: paintCompass,
  bell: paintBell,
  chart: paintFramedChart,
  portrait: paintPortrait,
  cat: paintCat,
  owl: paintOwl,
  mushrooms: paintMushrooms,
  crystal: paintCrystalBall,
  potion: paintPotion,
  telescope: paintTelescope,
  metronome: paintMetronome,
  mask: paintMask,
  starOrnament: paintStarOrnament,
  bulb: paintBulb,
  armillary: paintArmillary,
};

/** Draw one prop. Unknown kinds are skipped rather than crashing a panel. */
export function paintProp(ctx, prop) {
  const painter = PAINTERS[prop.kind];
  if (painter) painter(ctx, prop);
}

/** Kinds whose `detail` switch makes a fair, readable difference. */
export const DETAIL_KINDS = new Set([
  'candle', 'lantern', 'clock', 'cat', 'owl', 'chart', 'globe', 'hourglass',
  'metronome', 'teapot', 'plant', 'portrait', 'crystal', 'compass', 'telescope', 'bulb',
]);

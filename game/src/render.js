// Rendering for The Lantern Archive: the room backdrop, the two panels,
// found markers, hint rings, mistake crosses and the brass cursor.
// Each panel is painted once onto an offscreen canvas when a level
// starts; the frame loop then blits panels and draws the live marks.

import { PANEL_W, PANEL_H } from './scenes.js';
import { paintProp, paintGlow, hsl, drawStar } from './props.js';
import { clamp } from './rng.js';

export const VIEW_W = 1280;
export const VIEW_H = 720;
export const LAYOUT = {
  hudH: 96,
  panelY: 112,
  panelH: PANEL_H,
  leftX: 26,
  rightX: VIEW_W - 26 - PANEL_W,
  panelW: PANEL_W,
};

/** Which panel a view point falls in, and where inside it. Null outside. */
export function panelAt(x, y) {
  if (y < LAYOUT.panelY || y > LAYOUT.panelY + LAYOUT.panelH) return null;
  if (x >= LAYOUT.leftX && x <= LAYOUT.leftX + PANEL_W) {
    return { panel: 0, x: x - LAYOUT.leftX, y: y - LAYOUT.panelY };
  }
  if (x >= LAYOUT.rightX && x <= LAYOUT.rightX + PANEL_W) {
    return { panel: 1, x: x - LAYOUT.rightX, y: y - LAYOUT.panelY };
  }
  return null;
}

export function panelOriginX(panel) {
  return panel === 0 ? LAYOUT.leftX : LAYOUT.rightX;
}

function paintBackdrop(ctx, room) {
  const { level } = room;
  // Wall with a soft pool of lamplight in the middle.
  const wall = ctx.createLinearGradient(0, 0, 0, PANEL_H);
  wall.addColorStop(0, hsl(level.wallHue, 38, level.wallLight + 9));
  wall.addColorStop(0.62, hsl(level.wallHue, 36, level.wallLight));
  wall.addColorStop(1, hsl(level.wallHue, 34, level.wallLight - 6));
  ctx.fillStyle = wall;
  ctx.fillRect(0, 0, PANEL_W, PANEL_H);
  const pool = ctx.createRadialGradient(PANEL_W / 2, 250, 60, PANEL_W / 2, 250, 470);
  pool.addColorStop(0, 'rgba(255, 196, 110, 0.20)');
  pool.addColorStop(1, 'rgba(255, 196, 110, 0)');
  ctx.fillStyle = pool;
  ctx.fillRect(0, 0, PANEL_W, PANEL_H);
  // Faint damask diamonds.
  ctx.fillStyle = 'rgba(255, 240, 210, 0.05)';
  for (let gy = 24; gy < PANEL_H - 70; gy += 44) {
    for (let gx = 24 + ((gy / 44) % 2) * 22; gx < PANEL_W; gx += 44) {
      ctx.save();
      ctx.translate(gx, gy);
      ctx.rotate(Math.PI / 4);
      ctx.fillRect(-4, -4, 8, 8);
      ctx.restore();
    }
  }
  paintMoonWindow(ctx, room);
  // Fairy-light wire (the bulbs themselves are props).
  ctx.strokeStyle = 'rgba(30, 20, 14, 0.75)';
  ctx.lineWidth = 2;
  ctx.beginPath();
  room.fairyWire.forEach((pt, i) => {
    if (i === 0) ctx.moveTo(pt.x, pt.y - 12);
    else {
      const prev = room.fairyWire[i - 1];
      ctx.quadraticCurveTo((prev.x + pt.x) / 2, Math.max(prev.y, pt.y) + 7, pt.x, pt.y - 12);
    }
  });
  ctx.stroke();
  // Lantern chains.
  ctx.strokeStyle = 'rgba(46, 32, 18, 0.9)';
  ctx.lineWidth = 2.6;
  for (const hanger of room.hangers) {
    ctx.beginPath();
    ctx.moveTo(hanger.x, 0);
    ctx.lineTo(hanger.x, hanger.topY + 8);
    ctx.stroke();
    ctx.fillStyle = '#4a3820';
    ctx.beginPath();
    ctx.arc(hanger.x, 5, 5, 0, Math.PI * 2);
    ctx.fill();
  }
  // Shelves with brackets and a soft shadow under each board.
  for (const shelfY of room.shelfYs) {
    ctx.fillStyle = 'rgba(0, 0, 0, 0.28)';
    ctx.fillRect(26, shelfY + 14, PANEL_W - 44, 12);
    const wood = ctx.createLinearGradient(0, shelfY, 0, shelfY + 13);
    wood.addColorStop(0, hsl(level.trimHue, 46, 34));
    wood.addColorStop(0.35, hsl(level.trimHue, 44, 26));
    wood.addColorStop(1, hsl(level.trimHue, 42, 18));
    ctx.fillStyle = wood;
    ctx.fillRect(22, shelfY, PANEL_W - 44, 13);
    ctx.fillStyle = 'rgba(255, 220, 160, 0.35)';
    ctx.fillRect(22, shelfY, PANEL_W - 44, 2.4);
    ctx.fillStyle = hsl(level.trimHue, 40, 16);
    for (const bx of [52, PANEL_W / 2, PANEL_W - 52]) {
      ctx.beginPath();
      ctx.moveTo(bx - 9, shelfY + 13);
      ctx.lineTo(bx + 9, shelfY + 13);
      ctx.lineTo(bx, shelfY + 30);
      ctx.closePath();
      ctx.fill();
    }
  }
  // Floorboards and the rug.
  ctx.fillStyle = hsl(level.trimHue, 36, 15);
  ctx.fillRect(0, PANEL_H - 34, PANEL_W, 34);
  ctx.strokeStyle = 'rgba(0,0,0,0.35)';
  ctx.lineWidth = 1.6;
  for (let fx = 40; fx < PANEL_W; fx += 74) {
    ctx.beginPath();
    ctx.moveTo(fx, PANEL_H - 34);
    ctx.lineTo(fx - 12, PANEL_H);
    ctx.stroke();
  }
  ctx.fillStyle = hsl(level.rugHue, 44, 30);
  ctx.beginPath();
  ctx.ellipse(PANEL_W / 2, PANEL_H - 16, 236, 25, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = hsl(level.rugHue, 50, 48);
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.ellipse(PANEL_W / 2, PANEL_H - 16, 214, 19, 0, 0, Math.PI * 2);
  ctx.stroke();
  ctx.strokeStyle = 'rgba(255, 224, 150, 0.5)';
  ctx.lineWidth = 1.6;
  ctx.beginPath();
  ctx.ellipse(PANEL_W / 2, PANEL_H - 16, 168, 13, 0, 0, Math.PI * 2);
  ctx.stroke();
}

function paintMoonWindow(ctx, room) {
  const { cx, cy, r } = room.window;
  paintGlow(ctx, cx, cy, r * 2.5, 0.32);
  ctx.fillStyle = '#3a2a16';
  ctx.beginPath();
  ctx.arc(cx, cy, r + 9, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = '#b08a3e';
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.arc(cx, cy, r + 9, 0, Math.PI * 2);
  ctx.stroke();
  ctx.save();
  ctx.beginPath();
  ctx.arc(cx, cy, r, 0, Math.PI * 2);
  ctx.clip();
  const sky = ctx.createLinearGradient(0, cy - r, 0, cy + r);
  sky.addColorStop(0, '#101c3e');
  sky.addColorStop(1, '#2a3a6e');
  ctx.fillStyle = sky;
  ctx.fillRect(cx - r, cy - r, r * 2, r * 2);
  ctx.fillStyle = 'rgba(255, 248, 220, 0.9)';
  for (const star of room.stars) {
    if (Math.hypot(star.x, star.y) > r - 4) continue;
    ctx.beginPath();
    ctx.arc(cx + star.x, cy + star.y, star.r, 0, Math.PI * 2);
    ctx.fill();
  }
  // Crescent moon.
  ctx.fillStyle = '#f7e7b4';
  ctx.beginPath();
  ctx.arc(cx + r * 0.34, cy - r * 0.36, r * 0.3, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#1a2a55';
  ctx.beginPath();
  ctx.arc(cx + r * 0.34 + r * room.moonPhase * 0.55, cy - r * 0.44, r * 0.26, 0, Math.PI * 2);
  ctx.fill();
  // Distant rooftops.
  ctx.fillStyle = '#0c142e';
  ctx.beginPath();
  ctx.moveTo(cx - r, cy + r);
  ctx.lineTo(cx - r, cy + r * 0.55);
  ctx.lineTo(cx - r * 0.55, cy + r * 0.3);
  ctx.lineTo(cx - r * 0.2, cy + r * 0.58);
  ctx.lineTo(cx + r * 0.25, cy + r * 0.38);
  ctx.lineTo(cx + r * 0.6, cy + r * 0.62);
  ctx.lineTo(cx + r, cy + r * 0.45);
  ctx.lineTo(cx + r, cy + r);
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = 'rgba(255, 205, 110, 0.95)';
  for (const [wx, wy] of [[-0.62, 0.72], [-0.1, 0.8], [0.42, 0.74], [0.78, 0.66]]) {
    ctx.fillRect(cx + wx * r, cy + wy * r, 5, 7);
  }
  ctx.restore();
  // Mullions.
  ctx.strokeStyle = '#3a2a16';
  ctx.lineWidth = 5;
  ctx.beginPath();
  ctx.moveTo(cx, cy - r);
  ctx.lineTo(cx, cy + r);
  ctx.moveTo(cx - r, cy);
  ctx.lineTo(cx + r, cy);
  ctx.stroke();
}

/** Paint one whole panel (backdrop + props) onto a fresh offscreen canvas. */
export function makePanelCanvas(room, props) {
  const canvas = document.createElement('canvas');
  canvas.width = PANEL_W;
  canvas.height = PANEL_H;
  const ctx = canvas.getContext('2d');
  paintBackdrop(ctx, room);
  const sorted = props.slice().sort((a, b) => a.baseY - b.baseY);
  for (const prop of sorted) paintProp(ctx, prop);
  // Gentle vignette so the corners fall into shadow.
  const vig = ctx.createRadialGradient(PANEL_W / 2, PANEL_H / 2, PANEL_H * 0.42, PANEL_W / 2, PANEL_H / 2, PANEL_H * 0.86);
  vig.addColorStop(0, 'rgba(10, 6, 16, 0)');
  vig.addColorStop(1, 'rgba(10, 6, 16, 0.34)');
  ctx.fillStyle = vig;
  ctx.fillRect(0, 0, PANEL_W, PANEL_H);
  return canvas;
}

function drawPanelFrame(ctx, x, label) {
  ctx.strokeStyle = '#b08a3e';
  ctx.lineWidth = 3.4;
  ctx.strokeRect(x - 2, LAYOUT.panelY - 2, PANEL_W + 4, PANEL_H + 4);
  ctx.strokeStyle = 'rgba(58, 42, 20, 0.9)';
  ctx.lineWidth = 1.4;
  ctx.strokeRect(x + 3, LAYOUT.panelY + 3, PANEL_W - 6, PANEL_H - 6);
  // Brass name plate.
  const plateW = 168;
  const plateX = x + PANEL_W / 2 - plateW / 2;
  const plateY = LAYOUT.panelY + PANEL_H - 15;
  const grad = ctx.createLinearGradient(0, plateY, 0, plateY + 26);
  grad.addColorStop(0, '#d9b264');
  grad.addColorStop(0.5, '#b08a3e');
  grad.addColorStop(1, '#8a6a30');
  ctx.fillStyle = grad;
  ctx.beginPath();
  ctx.roundRect(plateX, plateY, plateW, 26, 7);
  ctx.fill();
  ctx.strokeStyle = '#4a3410';
  ctx.lineWidth = 1.4;
  ctx.stroke();
  ctx.fillStyle = '#2e2008';
  ctx.font = '700 14px Georgia, serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(label, x + PANEL_W / 2, plateY + 14);
}

/** One found marker: a gold ring with a star badge, popping in on find. */
function drawFoundMarker(ctx, x, y, radius, ageMs, now) {
  const pop = clamp(ageMs / 320, 0, 1);
  const ease = 1 - Math.pow(1 - pop, 3);
  const scale = 1.55 - 0.55 * ease + Math.sin(now / 620) * 0.015;
  const r = radius * scale;
  ctx.save();
  ctx.globalAlpha = 0.25 + 0.75 * ease;
  ctx.strokeStyle = 'rgba(30, 18, 4, 0.85)';
  ctx.lineWidth = 8;
  ctx.beginPath();
  ctx.arc(x, y, r, 0, Math.PI * 2);
  ctx.stroke();
  ctx.strokeStyle = '#ffc94d';
  ctx.lineWidth = 4.6;
  ctx.beginPath();
  ctx.arc(x, y, r, 0, Math.PI * 2);
  ctx.stroke();
  ctx.strokeStyle = 'rgba(255, 248, 224, 0.9)';
  ctx.lineWidth = 1.6;
  ctx.beginPath();
  ctx.arc(x, y, r - 4.4, 0, Math.PI * 2);
  ctx.stroke();
  // Star badge at the top of the ring.
  ctx.fillStyle = '#ffc94d';
  drawStar(ctx, x, y - r, 11, 5);
  ctx.fill();
  ctx.strokeStyle = 'rgba(74, 52, 16, 0.9)';
  ctx.lineWidth = 1.3;
  ctx.stroke();
  ctx.restore();
}

/**
 * Draw both panels with frames, markers, hint ring, mistake crosses
 * and the keyboard cursor. `view` carries the live game state.
 */
export function drawPanels(ctx, view) {
  const shake = view.shakeUntil > view.now
    ? Math.sin(view.now / 16) * 4 * ((view.shakeUntil - view.now) / 320)
    : 0;
  for (let panel = 0; panel < 2; panel++) {
    const x = panelOriginX(panel) + (panel === view.shakePanel ? shake : 0);
    ctx.drawImage(view.panelCanvases[panel], x, LAYOUT.panelY);
    drawPanelFrame(ctx, x, panel === 0 ? 'THE ORIGINAL' : 'THE COPY');
    // Found markers appear on both pictures.
    for (const diff of view.differences) {
      if (!diff.found) continue;
      const age = view.now - (view.foundAt.get(diff.id) ?? view.now);
      drawFoundMarker(ctx, x + diff.cx, LAYOUT.panelY + diff.cy, diff.r * 0.86, age, view.now);
    }
    // Hint ring: a dashed circle around the region to search.
    if (view.hint && view.hint.until > view.now) {
      const diff = view.differences[view.hint.diffId];
      if (diff && !diff.found) {
        const pulse = 74 + Math.sin(view.now / 180) * 7;
        ctx.save();
        ctx.strokeStyle = 'rgba(140, 230, 255, 0.95)';
        ctx.lineWidth = 3.4;
        ctx.setLineDash([11, 8]);
        ctx.lineDashOffset = -view.now / 26;
        ctx.beginPath();
        ctx.arc(x + diff.cx, LAYOUT.panelY + diff.cy, pulse, 0, Math.PI * 2);
        ctx.stroke();
        ctx.restore();
      }
    }
    // When the lamp dies, the unfound differences reveal themselves.
    if (view.reveal) {
      for (const diff of view.differences) {
        if (diff.found) continue;
        const pulse = diff.r * 0.86 + Math.sin(view.now / 240) * 4;
        ctx.save();
        ctx.strokeStyle = 'rgba(140, 230, 255, 0.95)';
        ctx.lineWidth = 3.6;
        ctx.setLineDash([9, 7]);
        ctx.lineDashOffset = -view.now / 30;
        ctx.beginPath();
        ctx.arc(x + diff.cx, LAYOUT.panelY + diff.cy, pulse, 0, Math.PI * 2);
        ctx.stroke();
        ctx.restore();
      }
    }
    // Mistake crosses fade where the player clicked wrong.
    for (const miss of view.mistakes) {
      if (miss.panel !== panel) continue;
      const age = view.now - miss.at;
      if (age > 750) continue;
      const a = 1 - age / 750;
      const mx = x + miss.x;
      const my = LAYOUT.panelY + miss.y;
      ctx.save();
      ctx.globalAlpha = a;
      ctx.strokeStyle = '#ff5a4d';
      ctx.lineWidth = 5;
      ctx.lineCap = 'round';
      const s = 15 + age / 60;
      ctx.beginPath();
      ctx.moveTo(mx - s, my - s);
      ctx.lineTo(mx + s, my + s);
      ctx.moveTo(mx + s, my - s);
      ctx.lineTo(mx - s, my + s);
      ctx.stroke();
      ctx.restore();
    }
  }
  // Brass keyboard cursor.
  if (view.cursor.visible && view.screen === 'playing') {
    const x = panelOriginX(view.cursor.panel) + view.cursor.x;
    const y = LAYOUT.panelY + view.cursor.y;
    ctx.save();
    ctx.strokeStyle = 'rgba(30, 18, 4, 0.8)';
    ctx.lineWidth = 5;
    ctx.beginPath();
    ctx.arc(x, y, 17, 0, Math.PI * 2);
    ctx.stroke();
    ctx.strokeStyle = '#ffe2a0';
    ctx.lineWidth = 2.6;
    ctx.beginPath();
    ctx.arc(x, y, 17, 0, Math.PI * 2);
    ctx.stroke();
    ctx.beginPath();
    for (const [dx, dy] of [[0, -24], [0, 24], [-24, 0], [24, 0]]) {
      ctx.moveTo(x + dx * 0.72, y + dy * 0.72);
      ctx.lineTo(x + dx, y + dy);
    }
    ctx.stroke();
    ctx.fillStyle = '#ffe2a0';
    ctx.beginPath();
    ctx.arc(x, y, 2.6, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }
}

/**
 * The brass magnifier: a lens that follows the mouse over either panel
 * and shows that patch of the picture enlarged, markers and all.
 */
export function drawMagnifier(ctx, view) {
  if (view.screen !== 'playing' || !view.mouse.inside) return;
  const hit = panelAt(view.mouse.x, view.mouse.y);
  if (!hit) return;
  const lensR = 86;
  const zoom = 1.9;
  const mx = view.mouse.x;
  const my = view.mouse.y;
  ctx.save();
  // Handle first, so the rim overlaps its top.
  ctx.strokeStyle = '#6b4e26';
  ctx.lineWidth = 15;
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(mx + lensR * 0.68, my + lensR * 0.68);
  ctx.lineTo(mx + lensR * 1.28, my + lensR * 1.28);
  ctx.stroke();
  ctx.strokeStyle = '#8a6a38';
  ctx.lineWidth = 8;
  ctx.beginPath();
  ctx.moveTo(mx + lensR * 0.68, my + lensR * 0.68);
  ctx.lineTo(mx + lensR * 1.24, my + lensR * 1.24);
  ctx.stroke();
  // The enlarged patch of panel.
  ctx.beginPath();
  ctx.arc(mx, my, lensR, 0, Math.PI * 2);
  ctx.clip();
  const srcW = (lensR * 2) / zoom;
  ctx.drawImage(
    view.panelCanvases[hit.panel],
    hit.x - srcW / 2, hit.y - srcW / 2, srcW, srcW,
    mx - lensR, my - lensR, lensR * 2, lensR * 2,
  );
  for (const diff of view.differences) {
    if (!diff.found) continue;
    const lx = mx + (diff.cx - hit.x) * zoom;
    const ly = my + (diff.cy - hit.y) * zoom;
    if (Math.hypot(lx - mx, ly - my) > lensR + diff.r) continue;
    const age = view.now - (view.foundAt.get(diff.id) ?? view.now);
    drawFoundMarker(ctx, lx, ly, diff.r * 0.86 * zoom, age, view.now);
  }
  // Glass sheen.
  const sheen = ctx.createLinearGradient(mx - lensR, my - lensR, mx + lensR * 0.4, my + lensR * 0.4);
  sheen.addColorStop(0, 'rgba(255, 255, 255, 0.20)');
  sheen.addColorStop(0.45, 'rgba(255, 255, 255, 0)');
  ctx.fillStyle = sheen;
  ctx.fillRect(mx - lensR, my - lensR, lensR * 2, lensR * 2);
  ctx.restore();
  // Brass rim and centre dot.
  ctx.strokeStyle = '#4a3410';
  ctx.lineWidth = 9;
  ctx.beginPath();
  ctx.arc(mx, my, lensR + 2, 0, Math.PI * 2);
  ctx.stroke();
  ctx.strokeStyle = '#d9b264';
  ctx.lineWidth = 5;
  ctx.beginPath();
  ctx.arc(mx, my, lensR + 2, 0, Math.PI * 2);
  ctx.stroke();
  ctx.fillStyle = 'rgba(255, 226, 160, 0.95)';
  ctx.beginPath();
  ctx.arc(mx, my, 2.6, 0, Math.PI * 2);
  ctx.fill();
}

/** Gold sparkles bursting from a fresh find, on both panels. */
export function drawParticles(ctx, view) {
  for (const p of view.particles) {
    const age = (view.now - p.at) / 1000;
    if (age > p.life) continue;
    const t = age / p.life;
    const x = p.x + p.vx * age;
    const y = p.y + p.vy * age + 130 * age * age;
    ctx.save();
    ctx.globalAlpha = 1 - t;
    ctx.fillStyle = p.color;
    drawStar(ctx, x, y, p.size * (1 - t * 0.5), p.size * 0.45);
    ctx.fill();
    ctx.restore();
  }
}

/** Dust motes drifting in the lamplight above both panels. */
export function drawDustMotes(ctx, view) {
  ctx.save();
  for (let i = 0; i < 46; i++) {
    const seedX = (i * 173) % VIEW_W;
    const seedY = (i * 97) % (LAYOUT.panelH - 30);
    const drift = view.now / 1000;
    const x = seedX + Math.sin(drift * 0.24 + i * 1.7) * 16;
    const y = LAYOUT.panelY + 16 + ((seedY + drift * (4 + (i % 5))) % (LAYOUT.panelH - 30));
    const twinkle = 0.1 + 0.14 * (0.5 + 0.5 * Math.sin(drift * 0.9 + i * 2.3));
    ctx.fillStyle = `rgba(255, 224, 160, ${twinkle})`;
    ctx.beginPath();
    ctx.arc(x, y, 1.7, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.restore();
}

// Heads-up display and overlay screens for The Lantern Archive:
// the big differences-left counter, timer bar, score, combo flame,
// hint lamps, message line, and the title / complete / paused cards.

import { VIEW_W, VIEW_H } from './render.js';
import { drawStar } from './props.js';
import { clamp } from './rng.js';

export const PRIMARY_BTN = { x: VIEW_W / 2 - 160, y: 528, w: 320, h: 58 };
export const HINT_BTN = { x: VIEW_W - 318, y: 680, w: 150, h: 34 };
export const PAUSE_BTN = { x: VIEW_W - 156, y: 680, w: 130, h: 34 };

const PARCHMENT = '#f4e8c8';
const INK = '#2e2008';
const GOLD = '#ffc94d';
const DIM = '#b7a67f';

function roundRect(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.roundRect(x, y, w, h, r);
}

function formatClock(seconds) {
  const s = Math.max(0, Math.ceil(seconds));
  return `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`;
}

function drawCounterPill(ctx, state) {
  const w = 452;
  const x = VIEW_W / 2 - w / 2;
  const y = 8;
  const grad = ctx.createLinearGradient(0, y, 0, y + 80);
  grad.addColorStop(0, '#3d2c14');
  grad.addColorStop(1, '#241806');
  ctx.fillStyle = grad;
  roundRect(ctx, x, y, w, 80, 16);
  ctx.fill();
  ctx.strokeStyle = '#b08a3e';
  ctx.lineWidth = 2.4;
  ctx.stroke();
  const left = state.remaining;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillStyle = GOLD;
  ctx.font = '700 35px Georgia, serif';
  const label = left === 1 ? '1 DIFFERENCE LEFT' : `${left} DIFFERENCES LEFT`;
  ctx.fillText(label, VIEW_W / 2, y + 30);
  // Found stars: one per difference, lit as they are found.
  const total = state.totalDiffs;
  const spacing = 30;
  const startX = VIEW_W / 2 - ((total - 1) * spacing) / 2;
  for (let i = 0; i < total; i++) {
    const lit = i < state.foundCount;
    ctx.fillStyle = lit ? GOLD : 'rgba(244, 232, 200, 0.22)';
    drawStar(ctx, startX + i * spacing, y + 62, 10, 4.6);
    ctx.fill();
    if (lit) {
      ctx.strokeStyle = 'rgba(74, 52, 16, 0.8)';
      ctx.lineWidth = 1;
      ctx.stroke();
    }
  }
}

function drawRoomBlock(ctx, state) {
  ctx.textAlign = 'left';
  ctx.textBaseline = 'middle';
  ctx.fillStyle = DIM;
  ctx.font = '700 15px Georgia, serif';
  ctx.fillText(`ROOM ${state.levelIndex + 1} OF 5`, 28, 26);
  ctx.fillStyle = PARCHMENT;
  ctx.font = '700 29px Georgia, serif';
  ctx.fillText(state.levelName, 28, 56);
  for (let i = 0; i < 5; i++) {
    ctx.fillStyle = i < state.levelIndex ? GOLD
      : i === state.levelIndex ? '#ffe2a0' : 'rgba(244,232,200,0.25)';
    ctx.beginPath();
    ctx.arc(36 + i * 24, 82, i === state.levelIndex ? 6 : 4.6, 0, Math.PI * 2);
    ctx.fill();
  }
}

function drawTimerBlock(ctx, state) {
  const x = VIEW_W - 396;
  const w = 368;
  const frac = clamp(state.secondsLeft / state.secondsTotal, 0, 1);
  const urgent = state.secondsLeft <= 15 && state.screen === 'playing';
  ctx.textAlign = 'right';
  ctx.textBaseline = 'middle';
  ctx.fillStyle = urgent && Math.floor(state.now / 400) % 2 === 0 ? '#ff7a5c' : PARCHMENT;
  ctx.font = '700 34px Georgia, serif';
  ctx.fillText(formatClock(state.secondsLeft), VIEW_W - 28, 30);
  ctx.textAlign = 'left';
  ctx.fillStyle = DIM;
  ctx.font = '700 14px Georgia, serif';
  ctx.fillText('TIME', x, 30);
  // Timer bar.
  ctx.fillStyle = 'rgba(244, 232, 200, 0.16)';
  roundRect(ctx, x, 48, w, 13, 6);
  ctx.fill();
  const barColor = frac > 0.45 ? '#8fd97a' : frac > 0.22 ? '#ffc94d' : '#ff5a4d';
  ctx.fillStyle = barColor;
  if (frac > 0.01) {
    roundRect(ctx, x, 48, Math.max(13, w * frac), 13, 6);
    ctx.fill();
  }
  ctx.strokeStyle = 'rgba(176, 138, 62, 0.7)';
  ctx.lineWidth = 1.4;
  roundRect(ctx, x, 48, w, 13, 6);
  ctx.stroke();
  // Score, hints and combo on the second row.
  ctx.fillStyle = DIM;
  ctx.font = '700 14px Georgia, serif';
  ctx.fillText('SCORE', x, 80);
  ctx.fillStyle = PARCHMENT;
  ctx.font = '700 23px Georgia, serif';
  ctx.fillText(state.score.toLocaleString('en-GB'), x + 62, 80);
  ctx.textAlign = 'right';
  ctx.fillStyle = DIM;
  ctx.font = '700 14px Georgia, serif';
  ctx.fillText('HINTS', VIEW_W - 128, 80);
  for (let i = 0; i < 3; i++) {
    ctx.fillStyle = i < state.hintsLeft ? '#8ce6ff' : 'rgba(244,232,200,0.2)';
    ctx.beginPath();
    ctx.arc(VIEW_W - 104 + i * 26, 80, 8, 0, Math.PI * 2);
    ctx.fill();
    if (i < state.hintsLeft) {
      ctx.strokeStyle = 'rgba(30, 60, 80, 0.8)';
      ctx.lineWidth = 1.2;
      ctx.stroke();
    }
  }
  if (state.combo >= 2 && state.screen === 'playing') {
    ctx.textAlign = 'center';
    ctx.fillStyle = '#ffab4d';
    ctx.font = '700 18px Georgia, serif';
    const mult = (1 + 0.5 * (state.combo - 1)).toFixed(1);
    ctx.fillText(`COMBO x${mult}`, VIEW_W / 2, 100);
  }
}

function drawBottomBar(ctx, state) {
  ctx.textAlign = 'left';
  ctx.textBaseline = 'middle';
  ctx.fillStyle = PARCHMENT;
  ctx.font = 'italic 600 19px Georgia, serif';
  ctx.fillText(state.message || '', 28, 697);
  drawHintCompass(ctx, state);
  drawSmallButton(ctx, HINT_BTN, `HINT (H)  ·  ${state.hintsLeft} left`, state.hintsLeft > 0);
  drawSmallButton(ctx, PAUSE_BTN, state.muted ? 'PAUSED (P) · MUTED' : 'PAUSE (P)', true);
}

/** The hint compass: its needle swings toward the ringed region. */
function drawHintCompass(ctx, state) {
  const cx = HINT_BTN.x - 36;
  const cy = 697;
  const active = state.hint && state.hint.until > state.now;
  ctx.fillStyle = '#f4e8c8';
  ctx.beginPath();
  ctx.arc(cx, cy, 17, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = active ? '#8ce6ff' : '#b08a3e';
  ctx.lineWidth = active ? 3.2 : 2.2;
  ctx.stroke();
  ctx.fillStyle = '#8a6a38';
  ctx.font = '700 10px Georgia, serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText('N', cx, cy - 10.5);
  const angle = active ? state.hintAngle : Math.sin(state.now / 1600) * 0.7;
  ctx.save();
  ctx.translate(cx, cy);
  ctx.rotate(angle);
  ctx.fillStyle = active ? '#1f7ea8' : '#a08a5e';
  ctx.beginPath();
  ctx.moveTo(0, -13);
  ctx.lineTo(4.4, 3);
  ctx.lineTo(-4.4, 3);
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = active ? '#c0392b' : '#7a6a4a';
  ctx.beginPath();
  ctx.moveTo(0, 13);
  ctx.lineTo(4.4, -3);
  ctx.lineTo(-4.4, -3);
  ctx.closePath();
  ctx.fill();
  ctx.restore();
  ctx.fillStyle = '#4a3410';
  ctx.beginPath();
  ctx.arc(cx, cy, 2.8, 0, Math.PI * 2);
  ctx.fill();
}

function drawSmallButton(ctx, rect, label, enabled) {
  ctx.fillStyle = enabled ? 'rgba(61, 44, 20, 0.92)' : 'rgba(40, 32, 24, 0.7)';
  roundRect(ctx, rect.x, rect.y, rect.w, rect.h, 9);
  ctx.fill();
  ctx.strokeStyle = enabled ? '#b08a3e' : 'rgba(176,138,62,0.4)';
  ctx.lineWidth = 1.8;
  ctx.stroke();
  ctx.fillStyle = enabled ? PARCHMENT : DIM;
  ctx.font = '700 15px Georgia, serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(label, rect.x + rect.w / 2, rect.y + rect.h / 2 + 1);
}

function drawFloaters(ctx, state) {
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  for (const floater of state.floaters) {
    const age = state.now - floater.at;
    if (age > 1300) continue;
    const t = age / 1300;
    ctx.save();
    ctx.globalAlpha = 1 - t * t;
    ctx.fillStyle = floater.color;
    ctx.font = '700 24px Georgia, serif';
    ctx.strokeStyle = 'rgba(24, 14, 4, 0.85)';
    ctx.lineWidth = 4;
    const y = floater.y - t * 52;
    ctx.strokeText(floater.text, floater.x, y);
    ctx.fillText(floater.text, floater.x, y);
    ctx.restore();
  }
}

/** The full in-game HUD: counter, room, timer, score, message, floaters. */
export function drawHud(ctx, state) {
  drawRoomBlock(ctx, state);
  drawCounterPill(ctx, state);
  drawTimerBlock(ctx, state);
  drawBottomBar(ctx, state);
  drawFloaters(ctx, state);
  // Low-time ember vignette creeping in from the edges.
  if (state.screen === 'playing' && state.secondsLeft <= 15) {
    const pulse = 0.1 + 0.07 * Math.sin(state.now / 220);
    const grad = ctx.createRadialGradient(VIEW_W / 2, VIEW_H / 2, VIEW_H * 0.42, VIEW_W / 2, VIEW_H / 2, VIEW_H * 0.85);
    grad.addColorStop(0, 'rgba(200, 40, 20, 0)');
    grad.addColorStop(1, `rgba(200, 40, 20, ${pulse})`);
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, VIEW_W, VIEW_H);
  }
}

function drawCard(ctx, w, h) {
  const x = VIEW_W / 2 - w / 2;
  const y = VIEW_H / 2 - h / 2 - 6;
  ctx.fillStyle = 'rgba(16, 10, 26, 0.62)';
  ctx.fillRect(0, 0, VIEW_W, VIEW_H);
  const grad = ctx.createLinearGradient(0, y, 0, y + h);
  grad.addColorStop(0, '#f8eed2');
  grad.addColorStop(1, '#ecd9ac');
  ctx.fillStyle = grad;
  roundRect(ctx, x, y, w, h, 20);
  ctx.fill();
  ctx.strokeStyle = '#b08a3e';
  ctx.lineWidth = 3.4;
  ctx.stroke();
  ctx.strokeStyle = 'rgba(122, 90, 38, 0.55)';
  ctx.lineWidth = 1.4;
  roundRect(ctx, x + 9, y + 9, w - 18, h - 18, 14);
  ctx.stroke();
  return { x, y, w, h };
}

function drawPrimaryButton(ctx, label, hover) {
  const r = PRIMARY_BTN;
  const grad = ctx.createLinearGradient(0, r.y, 0, r.y + r.h);
  grad.addColorStop(0, hover ? '#e8c87a' : '#d9b264');
  grad.addColorStop(1, hover ? '#b08a3e' : '#96702c');
  ctx.fillStyle = grad;
  roundRect(ctx, r.x, r.y, r.w, r.h, 14);
  ctx.fill();
  ctx.strokeStyle = '#4a3410';
  ctx.lineWidth = 2.2;
  ctx.stroke();
  ctx.fillStyle = INK;
  ctx.font = '700 25px Georgia, serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(label, r.x + r.w / 2, r.y + r.h / 2 + 1);
}

function cardTitle(ctx, text, y, size = 46) {
  ctx.fillStyle = '#3a2a10';
  ctx.font = `700 ${size}px Georgia, serif`;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(text, VIEW_W / 2, y);
}

function cardLine(ctx, text, y, size = 20, italic = false) {
  ctx.fillStyle = '#5a4620';
  ctx.font = `${italic ? 'italic ' : ''}600 ${size}px Georgia, serif`;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(text, VIEW_W / 2, y);
}

export function drawTitleScreen(ctx, state) {
  const card = drawCard(ctx, 780, 560);
  ctx.fillStyle = GOLD;
  drawStar(ctx, VIEW_W / 2, card.y + 62, 22, 10);
  ctx.fill();
  ctx.strokeStyle = '#8a6a30';
  ctx.lineWidth = 1.6;
  ctx.stroke();
  cardTitle(ctx, 'THE LANTERN ARCHIVE', card.y + 118, 52);
  cardLine(ctx, 'A spot-the-difference hunt through five lamplit rooms', card.y + 160, 21, true);
  const lines = [
    'Two pictures hang side by side: the original and its copy.',
    'Things have vanished, appeared, changed colour, grown,',
    'shifted, or quietly flipped a detail. Find them all.',
    '',
    'Click either picture to mark a find. Quick finds build a',
    'combo and stoke the lamp with bonus seconds. Wrong clicks',
    'cost 5 seconds. The hint compass shows where to search.',
    'Move the brass cursor with arrow keys, Enter to mark.',
  ];
  lines.forEach((line, i) => cardLine(ctx, line, card.y + 208 + i * 27, 19.5));
  drawPrimaryButton(ctx, 'BEGIN THE HUNT', state.hoverPrimary);
  cardLine(ctx, 'Five rooms · 35 differences · one very patient cat', PRIMARY_BTN.y + 82, 16, true);
}

export function drawLevelComplete(ctx, state) {
  const card = drawCard(ctx, 720, 540);
  cardTitle(ctx, 'ROOM CLEARED', card.y + 66, 44);
  cardLine(ctx, state.levelName, card.y + 108, 22, true);
  for (let i = 0; i < 3; i++) {
    ctx.fillStyle = i < state.starsEarned ? '#e8a83c' : 'rgba(122, 90, 38, 0.25)';
    drawStar(ctx, VIEW_W / 2 + (i - 1) * 74, card.y + 158, 30, 14);
    ctx.fill();
    ctx.strokeStyle = '#8a6a30';
    ctx.lineWidth = 1.6;
    ctx.stroke();
  }
  cardLine(ctx, `Time to spare ${formatClock(state.secondsLeft)}   ·   Time bonus +${state.timeBonus}`, card.y + 208, 20);
  cardLine(ctx, `Score ${state.score.toLocaleString('en-GB')}`, card.y + 240, 24);
  ctx.textAlign = 'left';
  ctx.font = '600 16.5px Georgia, serif';
  ctx.fillStyle = '#5a4620';
  const labels = state.differences.map((d) => d.label);
  const colW = 320;
  labels.forEach((label, i) => {
    const col = i % 2;
    const row = Math.floor(i / 2);
    ctx.fillText(`· ${label}`, card.x + 52 + col * colW, card.y + 282 + row * 25);
  });
  drawPrimaryButton(ctx, state.levelIndex >= 4 ? 'FINISH THE ARCHIVE' : 'NEXT ROOM', state.hoverPrimary);
}

export function drawTimeUp(ctx, state) {
  const card = drawCard(ctx, 680, 440);
  cardTitle(ctx, 'THE LAMP WENT OUT', card.y + 84, 42);
  cardLine(ctx, `${state.remaining} difference${state.remaining === 1 ? '' : 's'} still hide in ${state.levelName}.`, card.y + 140, 21);
  cardLine(ctx, 'The archive is patient. Light the lamp and look again.', card.y + 176, 19, true);
  cardLine(ctx, `Score so far ${state.score.toLocaleString('en-GB')}`, card.y + 228, 22);
  drawPrimaryButton(ctx, 'TRY THIS ROOM AGAIN', state.hoverPrimary);
}

export function drawGameComplete(ctx, state) {
  const card = drawCard(ctx, 760, 540);
  ctx.fillStyle = GOLD;
  drawStar(ctx, VIEW_W / 2, card.y + 66, 26, 12);
  ctx.fill();
  ctx.strokeStyle = '#8a6a30';
  ctx.lineWidth = 1.6;
  ctx.stroke();
  cardTitle(ctx, 'THE ARCHIVE RESTORED', card.y + 128, 44);
  cardLine(ctx, 'All five rooms match their originals again.', card.y + 172, 21, true);
  cardLine(ctx, `Final score ${state.score.toLocaleString('en-GB')}`, card.y + 228, 30);
  cardLine(ctx, `Mistakes ${state.totalMistakes}   ·   Best combo x${(1 + 0.5 * Math.max(0, state.bestCombo - 1)).toFixed(1)}`, card.y + 272, 20);
  cardLine(ctx, state.rankTitle, card.y + 322, 24, true);
  cardLine(ctx, 'The cat approves. The cat always approved.', card.y + 362, 18, true);
  drawPrimaryButton(ctx, 'HUNT AGAIN', state.hoverPrimary);
}

export function drawPaused(ctx, state) {
  const card = drawCard(ctx, 560, 380);
  cardTitle(ctx, 'PAUSED', card.y + 96, 44);
  cardLine(ctx, 'The lanterns wait. So does the cat.', card.y + 148, 20, true);
  drawPrimaryButton(ctx, 'KEEP LOOKING', state.hoverPrimary);
}

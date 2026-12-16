// The Lantern Archive: game state, level flow and the frame loop.
// Five lamplit rooms, each dealt twice — the original and a copy with
// a handful of quiet changes. Mark every difference before the lamp
// burns down; quick finds chain into combos and stoke bonus seconds.

import { LEVELS, PANEL_W, PANEL_H, buildRoom } from './scenes.js';
import { planDifferences } from './differences.js';
import {
  VIEW_W, VIEW_H, LAYOUT, panelAt, panelOriginX, makePanelCanvas,
  drawPanels, drawMagnifier, drawParticles, drawDustMotes,
} from './render.js';
import {
  drawHud, drawTitleScreen, drawLevelComplete, drawTimeUp,
  drawGameComplete, drawPaused, PRIMARY_BTN, HINT_BTN, PAUSE_BTN,
} from './hud.js';
import { attachInput } from './input.js';
import {
  unlockAudio, setMuted, isMuted, playFind, playMistake, playHint,
  playTick, playFanfare, playTimeUp, playClick,
} from './audio.js';
import { clamp } from './rng.js';

const canvas = document.getElementById('game-canvas');
const ctx = canvas.getContext('2d');
const params = new URLSearchParams(location.search);
const pageErrors = [];
window.addEventListener('error', (event) => pageErrors.push(String(event.message)));

const COMBO_WINDOW_MS = 6000;
const MISTAKE_SECONDS = 5;
const FIND_BONUS_SECONDS = 2;
const HINT_COST = 50;

const state = {
  screen: 'title',
  now: performance.now(),
  runSeed: params.get('seed') || `run-${Math.floor(Math.random() * 1e9)}`,
  levelIndex: 0,
  levelName: LEVELS[0].name,
  room: null,
  panelCanvases: [null, null],
  differences: [],
  foundAt: new Map(),
  mistakes: [],
  floaters: [],
  particles: [],
  hint: null,
  hintAngle: 0,
  reveal: false,
  revealUntil: 0,
  cursor: { panel: 0, x: PANEL_W / 2, y: PANEL_H / 2, visible: false },
  mouse: { x: -100, y: -100, inside: false },
  shakeUntil: 0,
  shakePanel: 0,
  secondsLeft: LEVELS[0].seconds,
  secondsTotal: LEVELS[0].seconds,
  score: 0,
  levelScoreStart: 0,
  combo: 0,
  comboDeadline: 0,
  bestCombo: 0,
  hintsLeft: 3,
  hintsUsedThisLevel: 0,
  mistakesThisLevel: 0,
  totalMistakes: 0,
  message: '',
  hoverPrimary: false,
  muted: false,
  starsEarned: 0,
  timeBonus: 0,
  rankTitle: '',
  frozen: false,
  lastTickSecond: -1,
};

Object.defineProperty(state, 'remaining', {
  get() { return state.differences.filter((d) => !d.found).length; },
});
Object.defineProperty(state, 'totalDiffs', {
  get() { return state.differences.length; },
});
Object.defineProperty(state, 'foundCount', {
  get() { return state.differences.filter((d) => d.found).length; },
});

const MISS_QUIPS = [
  'Nothing there but dust and good intentions.',
  'That corner is innocent. The lamp loses 5 seconds.',
  'No — the copy is sneakier than that.',
  'A false alarm. Somewhere, the cat is smirking.',
];

/** Deal a room: build it, hide the differences, paint both panels. */
function setupLevel(levelIndex) {
  const room = buildRoom(levelIndex, state.runSeed);
  const { rightProps, differences } = planDifferences(room, room.level.diffCount, state.runSeed);
  state.room = room;
  state.levelIndex = levelIndex;
  state.levelName = room.level.name;
  state.differences = differences;
  state.panelCanvases = [makePanelCanvas(room, room.props), makePanelCanvas(room, rightProps)];
  state.foundAt = new Map();
  state.mistakes = [];
  state.floaters = [];
  state.particles = [];
  state.hint = null;
  state.reveal = false;
  state.secondsTotal = room.level.seconds;
  state.secondsLeft = room.level.seconds;
  state.hintsLeft = 3;
  state.hintsUsedThisLevel = 0;
  state.mistakesThisLevel = 0;
  state.combo = 0;
  state.comboDeadline = 0;
  state.lastTickSecond = -1;
  state.cursor = { panel: 0, x: PANEL_W / 2, y: PANEL_H / 2, visible: false };
}

function startLevel(levelIndex) {
  setupLevel(levelIndex);
  state.levelScoreStart = state.score;
  state.screen = 'playing';
  state.message = state.room.level.blurb;
}

function startGame() {
  state.score = 0;
  state.totalMistakes = 0;
  state.bestCombo = 0;
  if (!params.get('seed')) state.runSeed = `run-${Math.floor(Math.random() * 1e9)}`;
  startLevel(0);
}

function comboMultiplier() {
  return 1 + 0.5 * Math.max(0, state.combo - 1);
}

/** Burst of gold sparkles from a fresh find, mirrored on both panels. */
function spawnSparkles(diff) {
  for (let panel = 0; panel < 2; panel++) {
    for (let i = 0; i < 16; i++) {
      const angle = (i / 16) * Math.PI * 2 + Math.random() * 0.4;
      const speed = 55 + Math.random() * 130;
      state.particles.push({
        x: panelOriginX(panel) + diff.cx,
        y: LAYOUT.panelY + diff.cy,
        vx: Math.cos(angle) * speed,
        vy: Math.sin(angle) * speed - 60,
        size: 5 + Math.random() * 6,
        life: 0.55 + Math.random() * 0.45,
        color: ['#ffd95e', '#ffc94d', '#fff3c4', '#ffab4d'][i % 4],
        at: state.now,
      });
    }
  }
}

function addFloater(panel, x, y, text, color) {
  state.floaters.push({
    x: panelOriginX(panel) + x,
    y: LAYOUT.panelY + y - 18,
    text, color, at: state.now,
  });
}

/** The player marked a point inside a panel. Judge it. */
function markAt(panel, x, y) {
  if (state.screen !== 'playing') return 'ignored';
  let nearest = null;
  let nearestDist = Infinity;
  for (const diff of state.differences) {
    const dist = Math.hypot(diff.cx - x, diff.cy - y);
    if (dist <= diff.r && dist < nearestDist) {
      nearest = diff;
      nearestDist = dist;
    }
  }
  if (nearest && nearest.found) {
    state.message = `Already found: ${nearest.label.toLowerCase()}.`;
    return 'already';
  }
  if (nearest) {
    nearest.found = true;
    state.foundAt.set(nearest.id, state.now);
    state.combo = state.now <= state.comboDeadline ? state.combo + 1 : 1;
    state.comboDeadline = state.now + COMBO_WINDOW_MS;
    state.bestCombo = Math.max(state.bestCombo, state.combo);
    const points = Math.round(100 * comboMultiplier());
    state.score += points;
    state.secondsLeft = Math.min(state.secondsTotal, state.secondsLeft + FIND_BONUS_SECONDS);
    if (state.hint && state.hint.diffId === nearest.id) state.hint = null;
    addFloater(panel, nearest.cx, nearest.cy, `+${points}  +${FIND_BONUS_SECONDS}s`, '#ffd95e');
    spawnSparkles(nearest);
    playFind(state.combo);
    state.message = state.remaining > 0
      ? `${nearest.label}! ${state.remaining} to go.`
      : `${nearest.label}! That was the last one.`;
    if (state.remaining === 0) completeLevel();
    return 'found';
  }
  // A miss: time and points slip away, the combo dies.
  state.mistakes.push({ panel, x, y, at: state.now });
  state.mistakesThisLevel++;
  state.totalMistakes++;
  state.combo = 0;
  state.secondsLeft = Math.max(0, state.secondsLeft - MISTAKE_SECONDS);
  state.score = Math.max(0, state.score - 25);
  state.shakePanel = panel;
  state.shakeUntil = state.now + 320;
  addFloater(panel, x, y, `-${MISTAKE_SECONDS}s`, '#ff7a5c');
  playMistake();
  state.message = MISS_QUIPS[state.totalMistakes % MISS_QUIPS.length];
  if (state.secondsLeft <= 0) timeUp();
  return 'miss';
}

function completeLevel() {
  state.timeBonus = Math.floor(state.secondsLeft) * 10;
  state.score += state.timeBonus;
  const timeFrac = state.secondsLeft / state.secondsTotal;
  state.starsEarned = 1 + (timeFrac > 0.32 ? 1 : 0) + (state.mistakesThisLevel <= 1 ? 1 : 0);
  state.screen = 'levelComplete';
  playFanfare();
}

function timeUp() {
  // The lamp dies, but first the room confesses: unfound differences
  // ring themselves in blue for a few seconds before the card appears.
  state.screen = 'revealing';
  state.reveal = true;
  state.revealUntil = state.now + 2800;
  state.combo = 0;
  state.message = 'The lamp went out — here is what hid from you.';
  playTimeUp();
}

function useHint() {
  if (state.screen !== 'playing' || state.hintsLeft <= 0 || state.remaining === 0) return;
  const unfound = state.differences.filter((d) => !d.found);
  const target = unfound[Math.floor(Math.random() * unfound.length)];
  state.hint = { diffId: target.id, until: state.now + 2800 };
  state.hintAngle = Math.atan2(target.cx - PANEL_W / 2, -(target.cy - PANEL_H / 2));
  state.hintsLeft--;
  state.hintsUsedThisLevel++;
  state.score = Math.max(0, state.score - HINT_COST);
  playHint();
  state.message = 'The hint compass glimmers — search inside the ring.';
}

function rankForScore(score) {
  if (score >= 7500) return 'Keeper of the Lantern Archive';
  if (score >= 6000) return 'Master of the Shelves';
  if (score >= 4500) return 'Sharp-Eyed Archivist';
  if (score >= 3000) return 'Lantern Bearer';
  return 'Apprentice of the Archive';
}

/** The one big button on every overlay screen. */
function primaryAction() {
  playClick();
  if (state.screen === 'title') startGame();
  else if (state.screen === 'levelComplete') {
    if (state.levelIndex >= LEVELS.length - 1) {
      state.rankTitle = rankForScore(state.score);
      state.screen = 'gameComplete';
    } else {
      startLevel(state.levelIndex + 1);
    }
  } else if (state.screen === 'timeUp') {
    state.score = state.levelScoreStart;
    startLevel(state.levelIndex);
  } else if (state.screen === 'gameComplete') {
    startGame();
  } else if (state.screen === 'paused') {
    state.screen = 'playing';
  }
}

function insideRect(x, y, rect) {
  return x >= rect.x && x <= rect.x + rect.w && y >= rect.y && y <= rect.y + rect.h;
}

function onPress(x, y) {
  unlockAudio();
  if (state.screen === 'revealing') {
    state.screen = 'timeUp';
    return;
  }
  if (state.screen === 'title') {
    primaryAction();
    return;
  }
  if (state.screen !== 'playing') {
    if (insideRect(x, y, PRIMARY_BTN)) primaryAction();
    return;
  }
  if (insideRect(x, y, HINT_BTN)) { useHint(); return; }
  if (insideRect(x, y, PAUSE_BTN)) { state.screen = 'paused'; playClick(); return; }
  const hit = panelAt(x, y);
  if (hit) {
    state.cursor.visible = false;
    markAt(hit.panel, hit.x, hit.y);
  }
}

function onMove(x, y) {
  state.mouse = { x, y, inside: true };
  state.hoverPrimary = insideRect(x, y, PRIMARY_BTN);
}

function moveCursor(dx, dy) {
  const cursor = state.cursor;
  cursor.visible = true;
  cursor.x += dx;
  cursor.y = clamp(cursor.y + dy, 8, PANEL_H - 8);
  if (cursor.x < 8 && cursor.panel === 1) {
    cursor.panel = 0;
    cursor.x = PANEL_W - 12;
  } else if (cursor.x > PANEL_W - 8 && cursor.panel === 0) {
    cursor.panel = 1;
    cursor.x = 12;
  }
  cursor.x = clamp(cursor.x, 8, PANEL_W - 8);
}

function onKey(key, shift) {
  unlockAudio();
  const step = shift ? 5 : 17;
  if (key === 'm') {
    setMuted(!isMuted());
    state.muted = isMuted();
    state.message = state.muted ? 'Sound off. The archive holds its breath.' : 'Sound on.';
    return;
  }
  if (state.screen === 'revealing') {
    state.screen = 'timeUp';
    return;
  }
  if (state.screen === 'playing') {
    if (key === 'arrowleft' || key === 'a') moveCursor(-step, 0);
    else if (key === 'arrowright' || key === 'd') moveCursor(step, 0);
    else if (key === 'arrowup' || key === 'w') moveCursor(0, -step);
    else if (key === 'arrowdown' || key === 's') moveCursor(0, step);
    else if (key === 'enter' || key === ' ') {
      if (state.cursor.visible) markAt(state.cursor.panel, state.cursor.x, state.cursor.y);
    } else if (key === 'h') useHint();
    else if (key === 'p' || key === 'escape') state.screen = 'paused';
    else if (key === 'r') {
      state.score = state.levelScoreStart;
      startLevel(state.levelIndex);
    }
    return;
  }
  if (key === 'enter' || key === ' ') primaryAction();
  else if (key === 'p' && state.screen === 'paused') state.screen = 'playing';
  else if (key === 'escape' && state.screen !== 'title') {
    setupLevel(0);
    state.screen = 'title';
  }
}

function update(dtMs) {
  if (state.screen === 'revealing' && state.now > state.revealUntil) {
    state.screen = 'timeUp';
    return;
  }
  if (state.screen !== 'playing' || state.frozen) return;
  state.secondsLeft -= dtMs / 1000;
  if (state.combo > 0 && state.now > state.comboDeadline) state.combo = 0;
  const whole = Math.ceil(state.secondsLeft);
  if (whole <= 10 && whole >= 1 && whole !== state.lastTickSecond) {
    state.lastTickSecond = whole;
    playTick();
  }
  if (state.secondsLeft <= 0) {
    state.secondsLeft = 0;
    timeUp();
  }
}

function draw() {
  const bg = ctx.createLinearGradient(0, 0, 0, VIEW_H);
  bg.addColorStop(0, '#241a36');
  bg.addColorStop(1, '#171221');
  ctx.fillStyle = bg;
  ctx.fillRect(0, 0, VIEW_W, VIEW_H);
  drawPanels(ctx, state);
  drawDustMotes(ctx, state);
  drawParticles(ctx, state);
  drawHud(ctx, state);
  drawMagnifier(ctx, state);
  if (state.screen === 'title') drawTitleScreen(ctx, state);
  else if (state.screen === 'levelComplete') drawLevelComplete(ctx, state);
  else if (state.screen === 'timeUp') drawTimeUp(ctx, state);
  else if (state.screen === 'gameComplete') drawGameComplete(ctx, state);
  else if (state.screen === 'paused') drawPaused(ctx, state);
}

let lastFrame = performance.now();
function frame(now) {
  const dt = Math.min(100, now - lastFrame);
  lastFrame = now;
  state.now = now;
  update(dt);
  state.floaters = state.floaters.filter((f) => now - f.at < 1400);
  state.mistakes = state.mistakes.filter((m) => now - m.at < 900);
  state.particles = state.particles.filter((p) => now - p.at < p.life * 1000);
  draw();
  requestAnimationFrame(frame);
}

/** Pre-mark some differences for staged screenshots and the title backdrop. */
function preFind(count) {
  let done = 0;
  for (const diff of state.differences) {
    if (done >= count) break;
    diff.found = true;
    state.foundAt.set(diff.id, state.now - 4000);
    done++;
  }
}

/** Deterministic staged scenes for screenshots: ?shot=cover|map|title|win */
function stageShot(name) {
  state.runSeed = 'lantern-archive-shot';
  state.frozen = true;
  if (name === 'title') {
    setupLevel(0);
    preFind(2);
    state.screen = 'title';
    state.message = '';
  } else if (name === 'map') {
    setupLevel(1);
    preFind(3);
    state.screen = 'playing';
    state.score = 1280;
    state.secondsLeft = 87;
    state.hintsLeft = 2;
    state.combo = 3;
    state.comboDeadline = state.now + 60000;
    const target = state.differences.find((d) => !d.found);
    state.hint = { diffId: target.id, until: state.now + 60000 };
    state.hintAngle = Math.atan2(target.cx - PANEL_W / 2, -(target.cy - PANEL_H / 2));
    state.message = 'The compass glimmers — search inside the ring.';
    state.mouse = { x: panelOriginX(0) + 428, y: LAYOUT.panelY + 322, inside: true };
  } else if (name === 'win') {
    setupLevel(4);
    preFind(state.differences.length);
    state.screen = 'gameComplete';
    state.score = 6840;
    state.totalMistakes = 4;
    state.bestCombo = 5;
    state.rankTitle = rankForScore(state.score);
    state.secondsLeft = 41;
    state.message = '';
  } else { // cover: first room, mid-hunt
    setupLevel(0);
    preFind(2);
    state.screen = 'playing';
    state.score = 350;
    state.secondsLeft = 104;
    state.hintsLeft = 3;
    state.combo = 2;
    state.comboDeadline = state.now + 60000;
    const found = state.differences.filter((d) => d.found).sort((a, b) => b.cy - a.cy)[0];
    state.mouse = { x: panelOriginX(1) + found.cx - 30, y: LAYOUT.panelY + found.cy - 12, inside: true };
    state.message = `${found.label}! ${state.remaining} to go.`;
  }
}

/** Scripted end-to-end check, run with ?selftest=1 and read from the DOM. */
function runSelfTest() {
  const lines = [];
  const check = (name, ok) => lines.push(`${ok ? 'PASS' : 'FAIL'} ${name}`);
  state.runSeed = 'selftest-seed';
  startGame();
  check('level 1 deals 5 differences', state.totalDiffs === 5 && state.remaining === 5);
  const first = state.differences[0];
  check('marking a difference finds it', markAt(0, first.cx, first.cy) === 'found');
  check('counter decrements', state.remaining === 4 && state.foundCount === 1);
  check('re-marking is not punished', markAt(1, first.cx, first.cy) === 'already');
  // A point far from every difference must count as a mistake.
  let missPoint = null;
  outer: for (let y = 20; y < PANEL_H; y += 24) {
    for (let x = 20; x < PANEL_W; x += 24) {
      if (state.differences.every((d) => Math.hypot(d.cx - x, d.cy - y) > d.r + 14)) {
        missPoint = { x, y };
        break outer;
      }
    }
  }
  const before = state.secondsLeft;
  check('wrong click is a mistake', markAt(0, missPoint.x, missPoint.y) === 'miss');
  check('mistake costs 5 seconds', Math.abs(before - state.secondsLeft - MISTAKE_SECONDS) < 0.01);
  const hintsBefore = state.hintsLeft;
  useHint();
  check('hint consumes a lamp and shows a ring', state.hintsLeft === hintsBefore - 1 && state.hint !== null);
  // Keyboard cursor can find one too.
  const target = state.differences.find((d) => !d.found);
  state.cursor = { panel: 1, x: target.cx, y: target.cy, visible: true };
  onKey('enter', false);
  check('keyboard Enter marks at the cursor', target.found === true);
  for (const diff of state.differences.filter((d) => !d.found)) markAt(0, diff.cx, diff.cy);
  check('finding all completes the room', state.remaining === 0 && state.screen === 'levelComplete');
  primaryAction();
  check('next room deals 6 differences', state.levelIndex === 1 && state.totalDiffs === 6 && state.screen === 'playing');
  check('no page errors', pageErrors.length === 0);
  const ok = lines.every((line) => line.startsWith('PASS'));
  const output = document.getElementById('selftest-output');
  output.hidden = false;
  output.textContent = `SELFTEST ${ok ? 'OK' : 'FAIL'}\n${lines.join('\n')}`;
  document.title = ok ? 'SELFTEST OK' : 'SELFTEST FAIL';
}

// Boot: title backdrop, a staged shot, or the self-test.
attachInput(canvas, {
  onMove,
  onPress,
  onKey,
  onLeave: () => { state.mouse.inside = false; },
});
if (params.get('selftest')) {
  runSelfTest();
} else if (params.get('shot')) {
  stageShot(params.get('shot'));
} else {
  setupLevel(0);
  preFind(2);
  state.screen = 'title';
}
canvas.focus();
requestAnimationFrame(frame);

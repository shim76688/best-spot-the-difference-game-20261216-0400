// Mouse and keyboard input for The Lantern Archive.
// Pointer positions are converted into the canvas's 1280x720 logical
// space, so the game logic never cares how large the window is.

import { VIEW_W, VIEW_H } from './render.js';

function toLogical(canvas, event) {
  const rect = canvas.getBoundingClientRect();
  return {
    x: ((event.clientX - rect.left) / rect.width) * VIEW_W,
    y: ((event.clientY - rect.top) / rect.height) * VIEW_H,
  };
}

/**
 * Wire up input. Handlers: onMove(x, y), onPress(x, y),
 * onKey(key, shiftKey) with key normalised to lower case names
 * ('arrowleft', 'enter', ' ', 'h', 'p', 'm', 'r', 'escape', ...).
 */
export function attachInput(canvas, handlers) {
  canvas.addEventListener('pointermove', (event) => {
    const { x, y } = toLogical(canvas, event);
    handlers.onMove(x, y);
  });
  canvas.addEventListener('pointerdown', (event) => {
    canvas.focus();
    const { x, y } = toLogical(canvas, event);
    handlers.onPress(x, y);
  });
  canvas.addEventListener('pointerleave', () => handlers.onLeave());
  window.addEventListener('keydown', (event) => {
    const key = event.key.toLowerCase();
    const gameKeys = ['arrowleft', 'arrowright', 'arrowup', 'arrowdown', ' ', 'enter'];
    if (gameKeys.includes(key)) event.preventDefault();
    handlers.onKey(key, event.shiftKey);
  });
}

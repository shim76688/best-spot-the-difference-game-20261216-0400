// Synthesised sound for The Lantern Archive: no audio files, just
// WebAudio oscillators shaped into chimes, thuds and a small fanfare.
// The context is created on the first user gesture, as browsers require.

let ctx = null;
let master = null;
let muted = false;

/** Create (or resume) the audio context. Call from a user gesture. */
export function unlockAudio() {
  if (!ctx) {
    const AC = window.AudioContext || window.webkitAudioContext;
    if (!AC) return;
    ctx = new AC();
    master = ctx.createGain();
    master.gain.value = muted ? 0 : 0.5;
    master.connect(ctx.destination);
  }
  if (ctx.state === 'suspended') ctx.resume();
}

export function setMuted(value) {
  muted = value;
  if (master) master.gain.value = muted ? 0 : 0.5;
}

export function isMuted() {
  return muted;
}

function tone({ freq, at = 0, dur = 0.3, type = 'sine', gain = 0.3, slideTo = null }) {
  if (!ctx || muted) return;
  const t0 = ctx.currentTime + at;
  const osc = ctx.createOscillator();
  const env = ctx.createGain();
  osc.type = type;
  osc.frequency.setValueAtTime(freq, t0);
  if (slideTo) osc.frequency.exponentialRampToValueAtTime(slideTo, t0 + dur);
  env.gain.setValueAtTime(0, t0);
  env.gain.linearRampToValueAtTime(gain, t0 + 0.012);
  env.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
  osc.connect(env).connect(master);
  osc.start(t0);
  osc.stop(t0 + dur + 0.05);
}

/** A bright two-note chime; the pitch climbs with the combo streak. */
export function playFind(combo) {
  const step = Math.min(combo - 1, 8);
  const base = 659.25 * Math.pow(2, step / 12); // E5 climbing by semitones
  tone({ freq: base, dur: 0.34, type: 'triangle', gain: 0.34 });
  tone({ freq: base * 1.5, at: 0.07, dur: 0.42, type: 'triangle', gain: 0.3 });
  tone({ freq: base * 2, at: 0.14, dur: 0.5, type: 'sine', gain: 0.18 });
}

/** A low wooden thud for a wrong click. */
export function playMistake() {
  tone({ freq: 150, dur: 0.22, type: 'sine', gain: 0.42, slideTo: 72 });
  tone({ freq: 96, dur: 0.26, type: 'triangle', gain: 0.3, slideTo: 58 });
}

/** A soft sparkle arpeggio when the hint compass is consulted. */
export function playHint() {
  [880, 1108.7, 1318.5].forEach((freq, i) => {
    tone({ freq, at: i * 0.08, dur: 0.4, type: 'sine', gain: 0.16 });
  });
}

/** One dry tick of the clock in the final seconds. */
export function playTick() {
  tone({ freq: 1244, dur: 0.05, type: 'square', gain: 0.05 });
}

/** A small brass fanfare for a cleared room. */
export function playFanfare() {
  const notes = [523.25, 659.25, 783.99, 1046.5];
  notes.forEach((freq, i) => {
    tone({ freq, at: i * 0.13, dur: 0.55, type: 'triangle', gain: 0.3 });
    tone({ freq: freq / 2, at: i * 0.13, dur: 0.55, type: 'sine', gain: 0.14 });
  });
  tone({ freq: 1318.5, at: 0.56, dur: 0.8, type: 'triangle', gain: 0.26 });
}

/** The lamp sputters out. */
export function playTimeUp() {
  tone({ freq: 392, dur: 0.5, type: 'triangle', gain: 0.28, slideTo: 370 });
  tone({ freq: 329.6, at: 0.32, dur: 0.7, type: 'triangle', gain: 0.28, slideTo: 311 });
  tone({ freq: 261.6, at: 0.68, dur: 1.1, type: 'triangle', gain: 0.3, slideTo: 233 });
}

/** A gentle paper-and-brass click for buttons. */
export function playClick() {
  tone({ freq: 740, dur: 0.08, type: 'triangle', gain: 0.16 });
  tone({ freq: 1108, at: 0.03, dur: 0.1, type: 'sine', gain: 0.1 });
}

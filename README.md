# The Lantern Archive

[![make.fun · best-spot-the-difference-game-20261216-0400](https://make.fun/badge/best-spot-the-difference-game-20261216-0400.svg)](https://make.fun/bounty/best-spot-the-difference-game-20261216-0400?utm_source=github&utm_medium=readme&utm_campaign=best-spot-the-difference-game-20261216-0400)
[![rank](https://make.fun/badge/best-spot-the-difference-game-20261216-0400/shim76688/best-spot-the-difference-game-20261216-0400/rank.svg)](https://make.fun/bounty/best-spot-the-difference-game-20261216-0400/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=best-spot-the-difference-game-20261216-0400)
[![reward](https://make.fun/badge/best-spot-the-difference-game-20261216-0400/shim76688/best-spot-the-difference-game-20261216-0400/reward.svg)](https://make.fun/bounty/best-spot-the-difference-game-20261216-0400?utm_source=github&utm_medium=readme&utm_campaign=best-spot-the-difference-game-20261216-0400)

A spot-the-difference hunt through five lamplit rooms of a night archive.
Each room hangs twice on the wall — **the original** and **the copy** — and
the copy has been quietly tampered with. Things vanish, appear, change
colour, grow, shrink, shift sideways, or flip a small detail: a candle goes
out, a clock shows a different hour, the cat opens its eyes.

## The rooms

1. **The Reading Nook** — warm lamplight and a sleeping cat. 5 differences.
2. **The Map Room** — charts, compasses and a wandering globe. 6 differences.
3. **The Clock Shelf** — every clock agrees, except the ones that do not. 7.
4. **The Herbarium Cabinet** — specimen jars, mushrooms, a pretending owl. 8.
5. **The Astronomer's Desk** — crystal light and star charts. 9 differences.

Rooms are grown from a seed in code — shelves, fairy lights, a round moon
window and some thirty hand-drawn prop kinds (books, lanterns, globes,
hourglasses, potion bottles, telescopes…) — so every run deals a fresh
arrangement, and the changes get slyer as the rooms deepen.

## How to play

- **Click either picture** to mark a difference. Found differences get a
  gold star ring on both panels, a burst of sparkles and a chime that
  climbs in pitch as your streak grows.
- **Quick finds chain into a combo** (up to x3 points) and stoke the lamp
  with +2 bonus seconds. Wrong clicks cost 5 seconds and break the combo.
- **The hint compass** (3 per room, `H`) rings the region to search and
  swings its needle toward it.
- A **brass magnifier** follows your mouse over either panel, enlarging the
  patch beneath it, markers and all.
- Keyboard: arrow keys / WASD move the brass cursor, `Enter` marks,
  `H` hint, `P` pause, `M` mute, `R` restart the room.
- Clear a room for a time bonus and up to three stars; clear all five to
  restore the archive and earn your rank, from Apprentice to Keeper.

If the lamp burns down first, the room confesses — the differences you
missed ring themselves in blue before you try again.

## Running it

Static files, no build step, no network requests, no libraries. Serve the
`game/` folder with any static server (or `node serve.ts`) and open it in a
desktop browser. Sound is synthesised with WebAudio; all art is drawn in
code on a canvas.

Source layout, one job per file:

- `game/src/scenes.js` — the five rooms and the seeded room builder
- `game/src/props.js` — painters for every object on the shelves
- `game/src/differences.js` — the mutation planner that hides the changes
- `game/src/render.js` — backdrop, panels, markers, magnifier, sparkles
- `game/src/hud.js` — counter, timer, score, and the overlay cards
- `game/src/audio.js` — WebAudio chimes, thuds and fanfare
- `game/src/input.js` — mouse and keyboard
- `game/src/main.js` — game state, level flow, the frame loop
- `game/src/rng.js` — seeded randomness

`main.ts` at the repository root is the hand-in program: it copies `game/`
and `screenshots/` to the output directory and writes `dossier.json` with
the kit's `buildDossier`.

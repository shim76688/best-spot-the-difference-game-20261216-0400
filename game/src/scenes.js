// Room definitions and the seeded room builder for The Lantern Archive.
// A room is a back wall with a round moon window, three crowded shelves,
// a string of fairy lights, two hanging lanterns and a rug with floor
// props. The same seed always grows the same room, prop for prop.

import { makeRng } from './rng.js';

export const PANEL_W = 596;
export const PANEL_H = 560;
export const SHELF_YS = [268, 376, 484];

/** Natural footprint of each prop kind, [width, height] in panel pixels. */
export const KIND_SIZE = {
  book: [25, 72], stackBooks: [78, 54], lantern: [52, 88], candle: [30, 60],
  globe: [76, 94], scrollJar: [58, 90], specimenJar: [44, 80], plant: [58, 86],
  clock: [74, 74], hourglass: [40, 74], teapot: [74, 58], mug: [42, 46],
  key: [30, 60], spectacles: [64, 32], quill: [50, 74], compass: [48, 48],
  bell: [46, 58], chart: [106, 94], portrait: [86, 106], cat: [108, 60],
  owl: [56, 80], mushrooms: [64, 54], crystal: [60, 80], potion: [44, 74],
  telescope: [108, 90], metronome: [54, 86], mask: [68, 54],
  starOrnament: [46, 66], bulb: [20, 30], armillary: [74, 94],
};

const BOOK_HUES = [8, 28, 46, 96, 150, 196, 222, 262, 322, 348];

/** The five rooms, easiest first. subtlety 0 = bold changes, 1 = sly ones. */
export const LEVELS = [
  {
    name: 'The Reading Nook',
    blurb: 'Warm lamplight, a sleeping cat, and five things quietly wrong.',
    wallHue: 32, wallLight: 26, rugHue: 352, trimHue: 24,
    diffCount: 5, seconds: 150, subtlety: 0.1,
    shelfPool: [['book', 34], ['candle', 12], ['mug', 8], ['teapot', 7], ['stackBooks', 8],
      ['plant', 7], ['lantern', 6], ['spectacles', 5], ['quill', 6], ['bell', 4], ['key', 3]],
    floorPool: ['cat', 'stackBooks', 'plant'],
    wallLeft: 'portrait', wallRight: 'chart',
  },
  {
    name: 'The Map Room',
    blurb: 'Charts, compasses and one globe that has rolled somewhere new.',
    wallHue: 188, wallLight: 22, rugHue: 210, trimHue: 36,
    diffCount: 6, seconds: 140, subtlety: 0.3,
    shelfPool: [['book', 26], ['scrollJar', 12], ['compass', 9], ['globe', 8], ['candle', 9],
      ['armillary', 7], ['stackBooks', 7], ['lantern', 6], ['key', 5], ['spectacles', 5], ['mug', 6]],
    floorPool: ['globe', 'telescope', 'stackBooks'],
    wallLeft: 'chart', wallRight: 'chart',
  },
  {
    name: 'The Clock Shelf',
    blurb: 'Every clock agrees, except the ones that do not.',
    wallHue: 278, wallLight: 21, rugHue: 318, trimHue: 40,
    diffCount: 7, seconds: 130, subtlety: 0.5,
    shelfPool: [['clock', 20], ['hourglass', 14], ['book', 22], ['metronome', 10], ['bell', 9],
      ['candle', 8], ['key', 7], ['lantern', 6], ['stackBooks', 6], ['mask', 5]],
    floorPool: ['cat', 'stackBooks', 'plant'],
    wallLeft: 'clock', wallRight: 'portrait',
  },
  {
    name: 'The Herbarium Cabinet',
    blurb: 'Pressed ferns, bottled moths, and an owl pretending to sleep.',
    wallHue: 128, wallLight: 20, rugHue: 96, trimHue: 30,
    diffCount: 8, seconds: 120, subtlety: 0.7,
    shelfPool: [['specimenJar', 24], ['plant', 13], ['potion', 12], ['mushrooms', 10], ['book', 18],
      ['owl', 7], ['candle', 7], ['lantern', 5], ['scrollJar', 6], ['bell', 4]],
    floorPool: ['plant', 'cat', 'mushrooms'],
    wallLeft: 'portrait', wallRight: 'chart',
  },
  {
    name: "The Astronomer's Desk",
    blurb: 'Star charts and crystal light. The archive keeps its best secrets last.',
    wallHue: 238, wallLight: 18, rugHue: 262, trimHue: 44,
    diffCount: 9, seconds: 110, subtlety: 0.9,
    shelfPool: [['book', 24], ['crystal', 11], ['armillary', 10], ['scrollJar', 9], ['candle', 9],
      ['potion', 8], ['compass', 7], ['lantern', 7], ['starOrnament', 6], ['globe', 7], ['quill', 6]],
    floorPool: ['telescope', 'cat', 'globe'],
    wallLeft: 'chart', wallRight: 'chart',
  },
];

let nextPropId = 1;

function makeProp(rng, kind, cx, baseY, scale = 1) {
  const [w0, h0] = KIND_SIZE[kind];
  const prop = {
    id: nextPropId++,
    kind,
    cx: Math.round(cx),
    baseY: Math.round(baseY),
    w: Math.round(w0 * scale * rng.range(0.92, 1.1)),
    h: Math.round(h0 * scale * rng.range(0.92, 1.08)),
    hue: kind === 'book' ? rng.pick(BOOK_HUES) + rng.range(-8, 8) : rng.range(0, 360),
    variant: rng.int(0, 2),
    detail: 0,
    flip: rng.chance(0.5),
  };
  if (kind === 'candle' || kind === 'lantern' || kind === 'bulb') prop.detail = 1;
  if (kind === 'clock') prop.detail = rng.int(0, 11);
  if (kind === 'compass') prop.detail = rng.int(0, 7);
  if (kind === 'chart') prop.detail = rng.int(0, 2);
  if (kind === 'hourglass' || kind === 'metronome') prop.detail = rng.int(0, 1);
  if (kind === 'teapot' || kind === 'crystal' || kind === 'owl') prop.detail = 1;
  if (kind === 'plant') prop.detail = rng.chance(0.45) ? 1 : 0;
  if (kind === 'telescope') prop.detail = 1;
  if (kind === 'cat') prop.detail = 0;
  return prop;
}

/** Fill one shelf left to right; returns props and any spare gap spots. */
function fillShelf(rng, level, shelfY, props, spareSpots) {
  let x = 34;
  const rightEdge = PANEL_W - 34;
  let deliberateGapUsed = false;
  while (x < rightEdge - 30) {
    if (!deliberateGapUsed && x > 150 && x < 380 && rng.chance(0.55)) {
      const gapW = rng.range(62, 84);
      spareSpots.push({ cx: Math.round(x + gapW / 2), baseY: shelfY });
      x += gapW;
      deliberateGapUsed = true;
      continue;
    }
    const kind = rng.weighted(level.shelfPool);
    if (kind === 'book') {
      const run = rng.int(3, 7);
      for (let i = 0; i < run && x < rightEdge - 22; i++) {
        const book = makeProp(rng, 'book', x + 13, shelfY);
        book.h = Math.round(rng.range(60, 86));
        if (i === run - 1 && rng.chance(0.3)) book.variant = 2; // leaning end book
        props.push(book);
        x += book.w + rng.range(1.5, 4);
      }
      x += rng.range(6, 14);
      continue;
    }
    const [w0] = KIND_SIZE[kind];
    if (x + w0 > rightEdge) break;
    const prop = makeProp(rng, kind, x + w0 / 2, shelfY);
    props.push(prop);
    x += prop.w + rng.range(7, 16);
  }
  if (rightEdge - x >= 66) {
    spareSpots.push({ cx: Math.round((x + rightEdge) / 2), baseY: shelfY });
  }
}

/**
 * Grow a complete room for a level from a seed.
 * Returns everything the renderer needs plus the base prop list;
 * the right-hand panel is derived from this by the difference planner.
 */
export function buildRoom(levelIndex, seed) {
  const level = LEVELS[levelIndex];
  const rng = makeRng(`${seed}:room:${levelIndex}`);
  nextPropId = 1;
  const props = [];
  const spareSpots = [];

  // Fairy-light string across the top, bulbs as individual props.
  const fairyWire = [];
  const bulbCount = 11;
  for (let i = 0; i < bulbCount; i++) {
    const t = i / (bulbCount - 1);
    const x = 36 + t * (PANEL_W - 72);
    const y = 26 + Math.sin(t * Math.PI) * 26;
    fairyWire.push({ x, y });
    const bulb = makeProp(rng, 'bulb', x, y + 26, 0.95);
    bulb.hue = [8, 42, 96, 190, 262, 322][i % 6];
    props.push(bulb);
  }

  // Two hanging lanterns flanking the moon window.
  const hangers = [];
  for (const hx of [74, PANEL_W - 74]) {
    const lantern = makeProp(rng, 'lantern', hx, 176, 1.02);
    lantern.hue = 38;
    props.push(lantern);
    hangers.push({ x: hx, topY: lantern.baseY - lantern.h });
  }

  // Framed pieces on the wall either side of the window.
  const left = makeProp(rng, level.wallLeft, 196, 222, level.wallLeft === 'clock' ? 1.15 : 1);
  const right = makeProp(rng, level.wallRight, PANEL_W - 196, 222, level.wallRight === 'clock' ? 1.15 : 1);
  if (level.wallLeft === 'portrait') left.hue = rng.range(200, 280);
  if (level.wallRight === 'portrait') right.hue = rng.range(330, 380);
  props.push(left, right);

  // The three crowded shelves.
  for (const shelfY of SHELF_YS) fillShelf(rng, level, shelfY, props, spareSpots);

  // Floor props on and around the rug.
  const floorKinds = rng.shuffled(level.floorPool);
  const floorSlots = [118, PANEL_W / 2, PANEL_W - 118];
  floorKinds.forEach((kind, i) => {
    const scale = kind === 'cat' ? 1.05 : kind === 'telescope' ? 0.92 : 0.98;
    const prop = makeProp(rng, kind, floorSlots[i] + rng.range(-14, 14), PANEL_H - 8, scale);
    if (kind === 'cat') prop.hue = rng.pick([28, 36, 210, 330]);
    props.push(prop);
  });
  spareSpots.push({ cx: 52, baseY: PANEL_H - 8 }, { cx: PANEL_W - 52, baseY: PANEL_H - 8 });

  // Stars outside the round window, fixed for both panels.
  const stars = [];
  for (let i = 0; i < 42; i++) {
    stars.push({ x: rng.range(-52, 52), y: rng.range(-52, 52), r: rng.range(0.8, 2.1), tw: rng.range(0, 6.28) });
  }

  return {
    levelIndex,
    level,
    props,
    spareSpots,
    fairyWire,
    hangers,
    shelfYs: SHELF_YS,
    window: { cx: PANEL_W / 2, cy: 118, r: 56 },
    stars,
    moonPhase: rng.range(0.25, 0.75),
  };
}

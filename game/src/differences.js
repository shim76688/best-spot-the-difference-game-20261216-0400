// The difference planner: takes a room's prop list and produces the
// right-hand panel's prop list plus the list of hidden differences.
// Six kinds of mischief: a prop vanishes, appears, changes colour,
// grows or shrinks, shifts sideways, or flips a small detail
// (a flame dies, a clock's hour jumps, the cat opens its eyes).

import { makeRng, clamp, lerp } from './rng.js';
import { PANEL_W, KIND_SIZE } from './scenes.js';
import { DETAIL_KINDS } from './props.js';

const NOUNS = {
  book: 'a book', stackBooks: 'a stack of books', lantern: 'a lantern',
  candle: 'a candle', globe: 'the globe', scrollJar: 'a jar of scrolls',
  specimenJar: 'a specimen jar', plant: 'a potted plant', clock: 'a clock',
  hourglass: 'an hourglass', teapot: 'the teapot', mug: 'a mug', key: 'a key',
  spectacles: 'the spectacles', quill: 'the quill and inkwell',
  compass: 'a compass', bell: 'a bell', chart: 'a star chart',
  portrait: 'the portrait', cat: 'the cat', owl: 'the owl',
  mushrooms: 'the mushrooms', crystal: 'the crystal ball', potion: 'a potion',
  telescope: 'the telescope', metronome: 'the metronome', mask: 'the mask',
  starOrnament: 'a star ornament', bulb: 'a fairy light', armillary: 'the armillary sphere',
};

const DETAIL_LABELS = {
  candle: 'a candle went out', lantern: 'a lantern went dark',
  bulb: 'a fairy light went out', clock: 'a clock shows a different hour',
  cat: 'the cat opened its eyes', owl: 'the owl closed its eyes',
  chart: 'a constellation changed its shape', globe: 'the globe turned',
  hourglass: 'an hourglass ran through', metronome: 'the metronome swung over',
  teapot: 'the teapot stopped steaming', plant: 'a flower bloomed or vanished',
  portrait: 'the portrait gained a hat', crystal: 'the crystal ball dimmed',
  compass: 'a compass needle swung', telescope: 'the telescope tilted',
};

const ADDABLE_KINDS = ['candle', 'mug', 'potion', 'bell', 'mushrooms', 'compass', 'key', 'plant'];

function capitalise(text) {
  return text.charAt(0).toUpperCase() + text.slice(1);
}

function hitRadius(prop) {
  return clamp(Math.max(prop.w, prop.h) * 0.62, 31, 57);
}

/** Flip the small switchable detail of a prop, in place. */
function flipDetail(prop, rng) {
  switch (prop.kind) {
    case 'candle': case 'lantern': case 'bulb': case 'teapot':
    case 'crystal': case 'owl': case 'hourglass': case 'metronome':
    case 'plant': case 'portrait':
      prop.detail = prop.detail === 1 ? 0 : 1;
      break;
    case 'cat':
      prop.detail = 1;
      break;
    case 'clock':
      prop.detail = (prop.detail + rng.int(3, 5)) % 12;
      break;
    case 'chart': case 'globe':
      prop.detail = ((prop.detail || 0) + 1) % 3;
      break;
    case 'compass':
      prop.detail = ((prop.detail || 0) + rng.int(2, 3)) % 8;
      break;
    case 'telescope':
      prop.detail = prop.detail === 1 ? (rng.chance(0.5) ? 0 : 2) : 1;
      break;
    default:
      prop.detail = prop.detail === 1 ? 0 : 1;
  }
}

/**
 * Plan `count` differences for a room.
 * Returns { rightProps, differences } where each difference is
 * { id, cx, cy, r, mutation, label, found } in panel coordinates.
 */
export function planDifferences(room, count, seed) {
  const rng = makeRng(`${seed}:diffs:${room.levelIndex}`);
  const subtlety = room.level.subtlety;
  const rightProps = room.props.map((p) => ({ ...p }));
  const byId = new Map(rightProps.map((p) => [p.id, p]));
  const differences = [];
  const usedPropIds = new Set();
  const usedSpots = new Set();

  // A varied hand of mutation types, never more than two vanishings.
  const deck = ['detail', 'recolor', 'remove', 'resize', 'move', 'add',
    'detail', 'recolor', 'resize', 'detail', 'move', 'remove'];
  const mutations = rng.shuffled(deck).slice(0, count);
  if (count >= 5 && !mutations.includes('add')) mutations[count - 1] = 'add';
  if (count >= 5 && !mutations.includes('detail')) mutations[0] = 'detail';

  // Candidate props, shuffled, then greedily spread across the panel.
  const candidates = rng.shuffled(room.props.filter((p) => p.kind !== 'bulb' || rng.chance(0.8)));
  function farFromOthers(cx, cy, minDist) {
    return differences.every((d) => Math.hypot(d.cx - cx, d.cy - cy) >= minDist);
  }
  function claimProp(wantDetail, minDist) {
    for (const cand of candidates) {
      if (usedPropIds.has(cand.id)) continue;
      if (wantDetail && !DETAIL_KINDS.has(cand.kind)) continue;
      const cy = cand.baseY - cand.h / 2;
      if (!farFromOthers(cand.cx, cy, minDist)) continue;
      usedPropIds.add(cand.id);
      return cand;
    }
    return null;
  }

  for (const mutation of mutations) {
    let placed = null;
    for (const minDist of [118, 92, 64, 0]) {
      placed = tryMutation(mutation, minDist);
      if (placed) break;
    }
    if (!placed && mutation !== 'recolor') {
      for (const minDist of [92, 0]) {
        placed = tryMutation('recolor', minDist);
        if (placed) break;
      }
    }
    if (placed) differences.push(placed);
  }

  function tryMutation(mutation, minDist) {
    if (mutation === 'add') {
      const spots = rng.shuffled(room.spareSpots);
      for (const spot of spots) {
        const key = `${spot.cx}:${spot.baseY}`;
        if (usedSpots.has(key)) continue;
        if (!farFromOthers(spot.cx, spot.baseY - 30, minDist)) continue;
        usedSpots.add(key);
        const kind = rng.pick(ADDABLE_KINDS);
        const [w, h] = KIND_SIZE[kind];
        const prop = {
          id: 10000 + differences.length, kind, cx: spot.cx, baseY: spot.baseY,
          w: Math.round(w * 0.94), h: Math.round(h * 0.94),
          hue: rng.range(0, 360), variant: rng.int(0, 2),
          detail: kind === 'candle' ? 1 : 0, flip: rng.chance(0.5),
        };
        rightProps.push(prop);
        return {
          id: differences.length, cx: prop.cx, cy: prop.baseY - prop.h / 2,
          r: hitRadius(prop), mutation, propKind: kind,
          label: capitalise(`${NOUNS[kind]} appeared`), found: false,
        };
      }
      return null;
    }

    const source = claimProp(mutation === 'detail', minDist);
    if (!source) return null;
    const target = byId.get(source.id);
    const cy = source.baseY - source.h / 2;
    const base = {
      id: differences.length, cx: source.cx, cy, r: hitRadius(source),
      mutation, propKind: source.kind, found: false,
    };

    if (mutation === 'remove') {
      const index = rightProps.indexOf(target);
      if (index >= 0) rightProps.splice(index, 1);
      return { ...base, label: capitalise(`${NOUNS[source.kind]} vanished`) };
    }
    if (mutation === 'recolor') {
      const shift = lerp(155, 82, subtlety) * (rng.chance(0.5) ? -1 : 1);
      target.hue = (target.hue + shift + 360) % 360;
      return { ...base, label: capitalise(`${NOUNS[source.kind]} changed colour`) };
    }
    if (mutation === 'resize') {
      const grow = rng.chance(0.55);
      const factor = grow ? lerp(1.44, 1.27, subtlety) : lerp(0.64, 0.78, subtlety);
      target.w = Math.round(target.w * factor);
      target.h = Math.round(target.h * factor);
      return {
        ...base, r: Math.max(base.r, hitRadius(target)),
        label: capitalise(`${NOUNS[source.kind]} ${grow ? 'grew' : 'shrank'}`),
      };
    }
    if (mutation === 'move') {
      const dist = lerp(48, 32, subtlety);
      const dir = source.cx > PANEL_W / 2 ? -1 : 1;
      target.cx = Math.round(clamp(source.cx + dir * dist, 40, PANEL_W - 40));
      return {
        ...base, cx: Math.round((source.cx + target.cx) / 2),
        r: Math.max(base.r, dist * 0.72),
        label: capitalise(`${NOUNS[source.kind]} shifted sideways`),
      };
    }
    // detail
    flipDetail(target, rng);
    return { ...base, label: capitalise(DETAIL_LABELS[source.kind] || `${NOUNS[source.kind]} changed`) };
  }

  differences.forEach((d, i) => { d.id = i; });
  return { rightProps, differences };
}

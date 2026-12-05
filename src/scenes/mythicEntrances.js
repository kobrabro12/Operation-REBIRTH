// The mythical MIRACLE costumes' arrivals - PHOENIX (LUMEN), KITSUNE (KAMI), JADE WYRM (VITRAIL). Drawn by FighterIntros like
// encoreEntrances.js: SKIN_INTROS names the kind, drawMythicEntrance(g, e, p, t) draws one frame (p = 0..1 through the
// arrival) and returns { vis, dy, sc } for the fighter's sprite, or null when the kind isn't one of these.
//   phoenix-rise  a heap of grey ash on the spot glows from inside, cracks, a pillar of fire bursts up, a firebird spreads
//                 its wings in it and folds them round - she steps out as the flames fall away
//   foxfire       the light dims, nine blue foxfires race in and circle the spot faster and faster, nine paper tails flash
//                 out behind it in a fan, and he is folded out of the fire
//   wyrm-coil     a glass dragon pours down out of the sky in a spiral of jade panes, coils round the spot, bites its own
//                 tail and shatters into a ring of shards - he stands in the middle
import { sfx } from '../audio/sfx.js';
const clamp = (v) => Math.max(0, Math.min(1, v));
const ease = (v) => { v = clamp(v); return v * v * (3 - 2 * v); };
const KINDS = ['phoenix-rise', 'foxfire', 'wyrm-coil'];

/** One frame of a mythical costume's arrival (see the top of the file). */
export function drawMythicEntrance(g, e, p, t) {
  const { x, y, I } = e;
  if (!KINDS.includes(I.kind)) return null;
  if (p <= 0) return { vis: 0, dy: 0, sc: 1 };
  if (p > 1.06) return { vis: 1, dy: 0, sc: 1 };
  if (I.kind === 'phoenix-rise') return phoenixRise(g, x, y, p, t, e);
  if (I.kind === 'foxfire') return foxfire(g, x, y, p, t, e);
  return wyrmCoil(g, x, y, p, t, e);
}

/** Plays a sound once per arrival (`key` names the moment). */
function once(e, key, ...s) { e.myth = e.myth || {}; if (!e.myth[key]) { e.myth[key] = true; sfx(...s); } }

/** PHOENIX: ash glowing and cracking, a pillar of fire, a firebird folding its wings round her. */
function phoenixRise(g, x, y, p, t, e) {
  const BURST = 0.3, OUT = 0.62, fade = 1 - ease((p - 0.85) / 0.15);
  const glow = ease(p / BURST);
  g.fillStyle(0x5a5050, fade); g.fillEllipse(x, y - 2, 36, 10); g.fillStyle(0x8a8080, fade); g.fillEllipse(x - 3, y - 4, 22, 6);   // the ash heap
  g.fillStyle(0xff7a1a, glow * fade); for (let i = 0; i < 5; i++) g.fillRect(x - 14 + i * 7, y - 4 + (i % 2), 3 + (i % 3), 1);   // glowing cracks
  if (p < BURST) { if (t % 6 === 0) once(e, 'c' + (t % 30), 'hit', 0.2, 0.5); return { vis: 0, dy: 0, sc: 1 }; }
  once(e, 'burst', 'bighit', 0.7, 0.5); once(e, 'roar', 'flame', 0.8, 0.7); once(e, 'cry', 'roar', 0.35, 1.8);
  const q = clamp((p - BURST) / 0.4), h = 150 * ease(q * 2) * fade;
  for (const [w, c, a] of [[30, 0xe0401a, 0.4], [20, 0xff8a2a, 0.55], [10, 0xffd060, 0.7], [4, 0xffffff, 0.8]]) { g.fillStyle(c, a * fade); g.fillRect(x - w / 2, y - h, w, h); }
  for (let i = 0; i < 10; i++) {                                                     // licks of flame up the pillar
    const k = ((t * 3 + i * 17) % 60) / 60, fx = x + Math.sin(i * 2.3 + t * 0.2) * 12;
    g.fillStyle(i % 2 ? 0xffd060 : 0xff7a1a, (1 - k) * fade); g.fillTriangle(fx - 3, y - k * h, fx + 3, y - k * h, fx, y - k * h - 10);
  }
  const by = y - 40, span = 46 * Math.sin(Math.min(1, q * 1.6) * Math.PI) * fade;   // the firebird: wings open wide, then fold round her
  if (span > 2) for (const s of [-1, 1]) {
    for (let k = 0; k < 6; k++) { const u = k / 5; g.fillStyle([0xe0401a, 0xff8a2a, 0xffd060][k % 3], 0.85); g.fillTriangle(x, by, x + s * span * (0.4 + u * 0.6), by - 24 + u * 34, x + s * span * (0.3 + u * 0.5), by - 14 + u * 34); }
  }
  if (p < OUT) return { vis: 0, dy: 0, sc: 1 };
  const r = ease((p - OUT) / 0.25);
  return { vis: r, dy: 0, sc: 0.6 + 0.4 * r };
}

/** KITSUNE: blue foxfires racing in and circling, nine paper tails flashing out, him folded out of the fire. */
function foxfire(g, x, y, p, t, e) {
  const RING = 0.25, TAILS = 0.55, fade = 1 - ease((p - 0.85) / 0.15);
  g.fillStyle(0x0a1430, 0.35 * ease(p / 0.15) * fade); g.fillRect(x - 1600, y - 1200, 3200, 1600);
  for (let i = 0; i < 9; i++) {                                                     // nine foxfires: in from far away, then circling, faster and tighter
    const inK = ease(p / RING), spin = p * 18 + i * Math.PI * 2 / 9, r = 260 * (1 - inK) + 34 - 14 * ease((p - RING) / 0.35);
    const fx = x + Math.cos(spin) * r, fy = y - 26 + Math.sin(spin) * r * 0.35, fl = Math.sin(t * 0.5 + i);
    g.fillStyle(0x3a8aff, 0.3 * fade); g.fillCircle(fx, fy, 7);
    g.fillStyle(0x3a8aff, 0.9 * fade); g.fillTriangle(fx - 4, fy + 2, fx + 4, fy + 2, fx + fl, fy - 11);
    g.fillStyle(0x8ad8ff, fade); g.fillCircle(fx, fy + 1, 3); g.fillStyle(0xffffff, fade); g.fillCircle(fx, fy + 1, 1.3);
  }
  if (p > RING) once(e, 'ring', 'whoosh', 0.5, 1.4);
  if (p > TAILS - 0.1) {                                                            // the nine tails flash out in a fan behind the spot
    once(e, 'tails', 'shing', 0.5, 1.5); once(e, 'paper', 'swing', 0.6, 0.8);
    const k = ease((p - TAILS + 0.1) / 0.15);
    for (let i = 0; i < 9; i++) {
      const a = -Math.PI / 2 + (i - 4) * 0.28, L = 40 * k, ex = x + Math.cos(a) * L, ey = y - 24 + Math.sin(a) * L;
      g.fillStyle(0xfffaf2, 0.9 * fade); g.fillTriangle(x - 4, y - 24, x + 4, y - 24, ex, ey);
      g.fillStyle(0xff4a2a, fade); g.fillTriangle(ex, ey, ex + (x - ex) * 0.25 - 2, ey + (y - 24 - ey) * 0.25, ex + (x - ex) * 0.25 + 2, ey + (y - 24 - ey) * 0.25);
    }
  }
  if (p < TAILS) return { vis: 0, dy: 0, sc: 1 };
  const r = ease((p - TAILS) / 0.2);
  return { vis: r, dy: 0, sc: 0.4 + 0.6 * r };
}

/** JADE WYRM: a glass dragon pouring down in a spiral, coiling round the spot, shattering into a ring of shards. */
function wyrmCoil(g, x, y, p, t, e) {
  const COIL = 0.45, BREAK = 0.6, fade = 1 - ease((p - 0.88) / 0.12), JADE = [0x1a9a64, 0x3ad890, 0x8affc0], GOLD = 0xf2c84a;
  if (p < BREAK) {
    const head = ease(p / COIL);                                                       // how far down the head has come
    for (let i = 0; i < 30; i++) {
      const k = head - i * 0.03; if (k < 0) break;
      const ang = k * 14 + p * 4, r = 30 + (1 - k) * 60, sx = x + Math.cos(ang) * r, sy = y - 30 - (1 - k) * 220 + Math.sin(ang) * 8, s = i === 0 ? 6 : 4.5 - i * 0.1;
      g.fillStyle(GOLD, 1); g.fillPoints([{ x: sx, y: sy - s - 1 }, { x: sx + s + 1, y: sy }, { x: sx, y: sy + s + 1 }, { x: sx - s - 1, y: sy }], true);
      g.fillStyle(JADE[i % 3], 1); g.fillPoints([{ x: sx, y: sy - s }, { x: sx + s, y: sy }, { x: sx, y: sy + s }, { x: sx - s, y: sy }], true);
      if (i === 0) { g.fillStyle(0xfff07a, 1); g.fillRect(sx + 1, sy - 2, 2, 2); g.fillStyle(GOLD, 1); g.fillTriangle(sx - 2, sy - 5, sx - 6, sy - 13, sx, sy - 5); }
    }
    if (p > 0.1) once(e, 'pour', 'chrome', 0.4, 0.7);
    if (p > COIL) once(e, 'coil', 'glass', 0.4, 0.9);
    return { vis: 0, dy: 0, sc: 1 };
  }
  once(e, 'break', 'glass', 0.8, 0.6); once(e, 'boom', 'bighit', 0.6, 0.8);
  const q = clamp((p - BREAK) / 0.3);
  for (let i = 0; i < 24; i++) {                                                     // the shards fly out in a ring, spinning, falling
    const a = (i / 24) * Math.PI * 2, d = 30 + q * 70, sx = x + Math.cos(a) * d, sy = y - 30 + Math.sin(a) * d * 0.45 + q * q * 40, s = 3;
    g.fillStyle(i % 4 ? JADE[i % 3] : GOLD, (1 - q) * fade);
    g.fillTriangle(sx + Math.cos(a + q * 9) * s, sy + Math.sin(a + q * 9) * s, sx + Math.cos(a + q * 9 + 2.2) * s, sy + Math.sin(a + q * 9 + 2.2) * s, sx + Math.cos(a + q * 9 + 4.1) * s, sy + Math.sin(a + q * 9 + 4.1) * s);
  }
  if (q < 0.3) { g.lineStyle(3, 0x8affc0, 1 - q / 0.3); g.strokeEllipse(x, y - 30, 60 + q * 200, 26 + q * 80); g.lineStyle(0); }
  const r = ease(q * 2);
  return { vis: r, dy: 0, sc: 1 };
}

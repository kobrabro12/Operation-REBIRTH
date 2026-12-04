// LOST's costumes' arrivals - the things HANZ / $@L sells in the shop's LOST tab come in out of his dream. Drawn by
// FighterIntros (fighterIntros.js) like costumeEntrances.js: SKIN_INTROS names the kind, drawLostEntrance(g, e, p, t)
// draws one frame (p = 0..1 through the arrival, t = the countdown's frame) and returns { vis, dy, sc } for the
// fighter's sprite, or null when the kind isn't one of these.
//   sleepwalk  SLEEPWALKER: the light dims to a peach dusk; a ring of candles lights round the spot one by one, the
//              floating door from HANZ's room rises out of the floor, swings open on warm light and he drifts out of it,
//              eyes shut, Z's rising off him - then the door melts down into wax
//   clockmelt  MELTED HOUR: a great gold pocket watch swings down on its chain over the spot, its hands spinning
//              backwards and ticking; the dial sags, drips and pours itself into a pool of gold, and she rises out of it
//   twoface    TWO-FACED: the spot is split - red light on the left, grey on the right; the two halves of a mask (red with
//              one devil horn, grey and hornless) spin in from either side and SLAM together over the spot, a crack runs
//              down the middle and it bursts into red and grey shards - he's standing where it was
import { sfx } from '../audio/sfx.js';
const clamp = (v) => Math.max(0, Math.min(1, v));
const ease = (v) => { v = clamp(v); return v * v * (3 - 2 * v); };
const KINDS = ['sleepwalk', 'clockmelt', 'twoface'];
// colours: HANZ's dusk, wax, candle flame, his gold, his two halves
const LC = { dusk: 0xf4b48a, dusk2: 0x8a4a6a, wax: 0xf0e6cc, waxD: 0xc8b48c, flame: 0xffc060, flame2: 0xfff2b0,
  door: 0x6a1a22, doorP: 0x9a9aa4, gold: 0xe8b030, goldL: 0xfff0a0, goldD: 0x8a5a10, red: 0xc0121e, redL: 0xff4a4a, grey: 0x9a9aa4, greyL: 0xe0e0e8 };

/** One frame of a LOST costume's arrival (see the top of the file). */
export function drawLostEntrance(g, e, p, t) {
  const { x, y, I } = e;
  if (!KINDS.includes(I.kind)) return null;
  if (p <= 0) return { vis: 0, dy: 0, sc: 1 };
  if (p > 1.06) return { vis: 1, dy: 0, sc: 1 };
  if (I.kind === 'sleepwalk') return sleepwalk(g, x, y, p, t, e);
  if (I.kind === 'clockmelt') return clockmelt(g, x, y, p, t, e);
  return twoface(g, x, y, p, t, e);
}

/** A dim wash over the whole stage (`a` = how dark), with a soft glow of `col` round the spot. */
function dim(g, x, y, a, col, r = 90) {
  if (a <= 0) return;
  g.fillStyle(0x07040e, 0.5 * a); g.fillRect(x - 1600, y - 1200, 3200, 1600);
  for (let i = 1; i <= 5; i++) { g.fillStyle(col, 0.06 * a); g.fillEllipse(x, y - 30, r * 2 * (1.2 - i * 0.18), r * 1.4 * (1.2 - i * 0.18)); }
}

/** A little "Z" drawn in lines at (x, y), `s` px across. */
function zee(g, x, y, s, col, a) {
  g.lineStyle(2, col, a); g.lineBetween(x - s / 2, y - s / 2, x + s / 2, y - s / 2); g.lineBetween(x + s / 2, y - s / 2, x - s / 2, y + s / 2); g.lineBetween(x - s / 2, y + s / 2, x + s / 2, y + s / 2); g.lineStyle(0);
}

/** SLEEPWALKER: candles, the floating door rising and opening, him drifting out asleep, the door melting into wax. */
function sleepwalk(g, x, y, p, t, e) {
  const OPEN = 0.52, fade = 1 - ease((p - 0.9) / 0.12);
  dim(g, x, y, ease(p / 0.14) * fade, LC.dusk, 110);
  const N = 8;                                                                     // the ring of candles, lit one by one
  for (let i = 0; i < N; i++) {
    const a = i / N * Math.PI * 2, cx = x + Math.cos(a) * 58, cy = y + Math.sin(a) * 9 - 1, lit = clamp((p - 0.08 - i * 0.025) / 0.04);
    const melt = clamp((p - 0.7) / 0.3), hgt = 12 - 7 * melt;
    if (lit <= 0 && p < 0.08 + i * 0.025) continue;
    g.fillStyle(LC.waxD, fade); g.fillRect(cx - 3, cy - hgt, 6, hgt); g.fillStyle(LC.wax, fade); g.fillRect(cx - 3, cy - hgt, 4, hgt);
    g.fillStyle(LC.wax, fade); g.fillEllipse(cx, cy, 10 + melt * 6, 3);            // the puddle of wax round its foot
    if (lit > 0 && melt < 1) {
      const fl = 1 + 0.25 * Math.sin(t * 0.5 + i * 1.7), fy = cy - hgt - 4;
      g.fillStyle(LC.flame, 0.25 * lit * fade); g.fillCircle(cx, fy, 7 * fl);
      g.fillStyle(LC.flame, lit * fade); g.fillEllipse(cx, fy, 4, 8 * fl); g.fillStyle(LC.flame2, lit * fade); g.fillEllipse(cx, fy + 1, 2, 4 * fl);
    }
  }
  const rise = ease((p - 0.16) / 0.26), melt = clamp((p - 0.64) / 0.32);         // the floating door
  if (rise > 0 && melt < 1) {
    const DW = 40, DH = 74 * (1 - melt * 0.92), top = y - DH * rise, bob = Math.sin(t * 0.12) * 2 * (1 - melt);
    const open = ease((p - OPEN + 0.08) / 0.12), out = ease((p - OPEN) / 0.1), da = fade * (1 - 0.75 * out);   // (the door fades as he steps through it - it's drawn over him)
    g.fillStyle(0x1a0a10, da); g.fillRect(x - DW / 2 - 4, top - 4 + bob, DW + 8, DH * rise + 4);             // the frame
    g.fillStyle(LC.door, da); g.fillRect(x - DW / 2 - 3, top - 3 + bob, DW + 6, DH * rise + 3);
    if (open > 0) {                                                                // warm light through the doorway
      g.fillStyle(LC.flame2, 0.9 * da); g.fillRect(x - DW / 2, top + bob, DW, DH * rise);
      g.fillStyle(LC.flame, 0.22 * open * fade); g.fillTriangle(x - DW / 2, top + bob, x + DW / 2, top + bob, x + 70, y + 8); g.fillTriangle(x - DW / 2, top + bob, x - 70, y + 8, x + 70, y + 8);
    }
    const pw = DW * (1 - open * 0.85);                                             // the door itself, swinging open
    g.fillStyle(LC.doorP, da); g.fillRect(x - DW / 2, top + bob, pw, DH * rise);
    g.fillStyle(0x6a6a74, da); g.fillRect(x - DW / 2 + pw * 0.15, top + bob + 6, pw * 0.7, DH * rise * 0.35); g.fillRect(x - DW / 2 + pw * 0.15, top + bob + DH * rise * 0.5, pw * 0.7, DH * rise * 0.38);
    g.fillStyle(LC.gold, da); g.fillCircle(x - DW / 2 + pw - 6, top + bob + DH * rise * 0.5, 2);
    if (melt > 0) for (let i = 0; i < 6; i++) {                                    // melting into wax
      const dx = x - DW / 2 + 4 + i * 7, len = 6 + ((i * 7) % 5) * 4 * melt + melt * 30;
      g.fillStyle(LC.wax, fade); g.fillRect(dx, top + bob + DH * rise - 2, 4, len); g.fillCircle(dx + 2, top + bob + DH * rise + len, 3);
    }
    if (melt > 0) { g.fillStyle(LC.wax, fade); g.fillEllipse(x, y, 60 + 40 * melt, 6 + 4 * melt); }
  }
  if (p >= OPEN && !e.opened) { e.opened = true; sfx('ding', 0.35, 0.6); }
  if (p > OPEN) for (let i = 0; i < 3; i++) {                                      // the Z's rising off him
    const z = ((p - OPEN) * 2.2 + i * 0.33) % 1, a = Math.sin(z * Math.PI) * fade;
    zee(g, x + 14 + z * 26 + Math.sin(z * 8 + i) * 4, y - 60 - z * 50, 6 + z * 6, LC.greyL, a);
  }
  const vis = clamp((p - OPEN) / 0.14), dy = p < 0.9 ? -6 * vis * (0.6 + 0.4 * Math.sin(t * 0.1)) * (1 - clamp((p - 0.8) / 0.1)) : 0;
  return { vis, dy, sc: 1 };
}

/** MELTED HOUR: the gold pocket watch swings in, its hands spin backwards, it melts into a pool and she rises from it. */
function clockmelt(g, x, y, p, t, e) {
  const SAG = 0.38, POUR = 0.58, fade = 1 - ease((p - 0.9) / 0.12);
  dim(g, x, y, ease(p / 0.14) * fade, LC.gold, 100);
  const swing = Math.sin(t * 0.09) * 0.35 * (1 - clamp((p - SAG) / 0.2));         // the chain swings, then hangs still
  const drop = ease(p / 0.25), wy = y - 92 + 30 * clamp((p - SAG) / (POUR - SAG)), wx = x + Math.sin(swing) * 40;
  if (p < POUR + 0.1) {
    const k = 1 - clamp((p - POUR) / 0.1), top = wy - 400 * (1 - drop);
    g.lineStyle(2, LC.goldD, k * fade); for (let s = 0; s < 14; s++) { const yy = top - 22 - s * 14; g.strokeEllipse(x + (wx - x) * (1 - s / 14), yy, 6, 10); } g.lineStyle(0);   // the chain
    const sag = clamp((p - SAG) / (POUR - SAG)), R = 26, rw = R * (1 - 0.25 * sag), rh = R * (1 + 0.9 * sag);
    const cy = top + rh * 0.5 * sag;
    g.fillStyle(LC.goldD, k * fade); g.fillEllipse(wx, cy, rw * 2 + 6, rh * 2 + 6);  // the case, sagging like the melting clock
    g.fillStyle(LC.gold, k * fade); g.fillEllipse(wx, cy, rw * 2 + 2, rh * 2 + 2);
    g.fillStyle(0xfff6e0, k * fade); g.fillEllipse(wx, cy + 2 * sag, rw * 1.7, rh * 1.7);
    g.fillStyle(LC.gold, k * fade); g.fillRect(wx - 3, cy - rh - 10, 6, 8); g.fillCircle(wx, cy - rh - 12, 4);   // the crown
    for (let i = 0; i < 12; i++) { const a = i / 12 * Math.PI * 2; g.fillStyle(0x3a2a10, k * fade); g.fillRect(wx + Math.sin(a) * rw * 0.72 - 1, cy - Math.cos(a) * rh * 0.72 - 1 + sag * 6 * Math.max(0, Math.cos(a - Math.PI)), 2, 2); }
    const back = -t * (0.5 + 2 * clamp(p / 0.4)), hrs = back / 12;                 // its hands, spinning backwards
    g.lineStyle(2, 0x1a1208, k * fade); g.lineBetween(wx, cy, wx + Math.sin(back) * rw * 0.6, cy - Math.cos(back) * rh * 0.6);
    g.lineStyle(3, 0x1a1208, k * fade); g.lineBetween(wx, cy, wx + Math.sin(hrs) * rw * 0.4, cy - Math.cos(hrs) * rh * 0.4); g.lineStyle(0);
    if (sag > 0) for (let i = 0; i < 4; i++) {                                     // drips running off the bottom of the dial
      const dx = wx - rw * 0.6 + i * rw * 0.4, len = (6 + i * 5) * sag + 20 * clamp((p - POUR + 0.08) / 0.1);
      g.fillStyle(LC.gold, k * fade); g.fillRect(dx - 2, cy + rh - 4, 4, len); g.fillCircle(dx, cy + rh - 4 + len, 3);
    }
    if (Math.floor(t) % 15 === 0 && p < POUR) sfx('clocktick', 0.35, 1.2 - clamp(p / POUR) * 0.5);
  }
  const pour = clamp((p - SAG) / (POUR - SAG));                                    // the stream of gold, then the pool
  if (pour > 0 && p < POUR + 0.12) { g.fillStyle(LC.gold, fade); g.fillRect(wx - 3, wy + 30, 6, (y - wy - 30) * pour); g.fillStyle(LC.goldL, fade); g.fillRect(wx - 1, wy + 30, 2, (y - wy - 30) * pour); }
  const pool = clamp((p - SAG - 0.06) / 0.2) * (1 - clamp((p - 0.82) / 0.18));
  if (pool > 0) {
    g.fillStyle(LC.goldD, fade); g.fillEllipse(x, y + 1, 90 * pool, 12 * pool);
    g.fillStyle(LC.gold, fade); g.fillEllipse(x, y, 82 * pool, 9 * pool); g.fillStyle(LC.goldL, 0.7 * fade); g.fillEllipse(x - 10, y - 1, 30 * pool, 3 * pool);
    for (let i = 0; i < 3; i++) { const r = ((t * 0.8 + i * 14) % 40) / 40; g.lineStyle(1, LC.goldL, (1 - r) * pool * fade); g.strokeEllipse(x, y, 30 + r * 60 * pool, 4 + r * 8 * pool); } g.lineStyle(0);
  }
  if (p >= POUR && !e.poured) { e.poured = true; sfx('ding', 0.6, 0.5); sfx('geyser', 0.3, 1.4); }
  const up = ease((p - POUR) / 0.22), vis = p < POUR ? 0 : 1;
  return { vis, dy: 54 * (1 - up), sc: 1 };
}

/** One half of HANZ's mask, its flat side at `x` facing `side` (-1 = the red left half, 1 = the grey right half). */
function maskHalf(g, x, y, side, rot, a, K = 1.7) {
  const c = side < 0 ? LC.red : LC.grey, l = side < 0 ? LC.redL : LC.greyL, s = Math.sin(rot) * 0.6;
  const P = (dx, dy) => { dx *= K; dy *= K; return [x + side * (dx * Math.cos(rot)) - dy * s * side, y + dy + dx * s]; };
  const pts = [[0, -26], [12, -24], [20, -12], [22, 4], [16, 18], [6, 26], [0, 28]].map(([dx, dy]) => P(dx, dy));
  g.fillStyle(0x0a0608, a); g.fillPoints(pts.map(([px, py]) => ({ x: px + side * 2, y: py + 2 })), true);
  g.fillStyle(c, a); g.fillPoints(pts.map(([px, py]) => ({ x: px, y: py })), true);
  const eye = P(9, -4); g.fillStyle(0x0a0608, a); g.fillEllipse(eye[0], eye[1], 8 * K, 4 * K);
  g.fillStyle(l, a); const sh = P(14, -16); g.fillRect(sh[0] - 2, sh[1], 4, 2);
  if (side < 0) { const h0 = P(10, -22), h1 = P(20, -40), h2 = P(16, -20); g.fillStyle(LC.red, a); g.fillTriangle(h0[0], h0[1], h1[0], h1[1], h2[0], h2[1]); }   // $@L's one horn
  const m0 = P(3, 14), m1 = P(10, 12); g.lineStyle(2, 0x0a0608, a); g.lineBetween(m0[0], m0[1], m1[0], m1[1] + (side < 0 ? -3 : 3)); g.lineStyle(0);   // a grin / a frown
}

/** TWO-FACED: a split light, the two mask halves spin in and slam together, crack, and burst into red and grey shards. */
function twoface(g, x, y, p, t, e) {
  const SLAM = 0.5, fade = 1 - ease((p - 0.88) / 0.14), dark = ease(p / 0.12) * fade;
  if (dark > 0) { g.fillStyle(0x060406, 0.6 * dark); g.fillRect(x - 1600, y - 1200, 3200, 1600); }
  const beams = ease((p - 0.06) / 0.1) * fade;                                     // red from the left, grey from the right
  if (beams > 0) {
    g.fillStyle(LC.red, 0.22 * beams); g.fillTriangle(x - 200, y - 260, x - 150, y - 260, x, y + 4); g.fillTriangle(x - 200, y - 260, x - 70, y + 4, x, y + 4);
    g.fillStyle(LC.grey, 0.2 * beams); g.fillTriangle(x + 200, y - 260, x + 150, y - 260, x, y + 4); g.fillTriangle(x + 200, y - 260, x + 70, y + 4, x, y + 4);
    g.fillStyle(LC.red, 0.3 * beams); g.fillEllipse(x - 24, y, 54, 8); g.fillStyle(LC.grey, 0.3 * beams); g.fillEllipse(x + 24, y, 54, 8);
  }
  const hy = y - 50;
  if (p < SLAM) {                                                                  // the halves spin in from either side
    const q = ease((p - 0.12) / (SLAM - 0.12)), off = 260 * (1 - q) + 2;
    if (p > 0.12) for (const side of [-1, 1]) maskHalf(g, x + side * off, hy - 60 * (1 - q) * Math.sin(q * Math.PI), side, (1 - q) * 9 * side, 1);
  } else {
    const f = (p - SLAM) / (1 - SLAM);
    if (f < 0.18) {                                                                // together, cracking
      for (const side of [-1, 1]) maskHalf(g, x + side * (1 + f * 6), hy + Math.sin(t * 2) * 1.5, side, 0, 1);
      g.lineStyle(2, 0xffffff, 1); let cy = hy - 46; for (let i = 0; i < 7; i++) { const ny = cy + 13; g.lineBetween(x + (i % 2 ? 2 : -2), cy, x + (i % 2 ? -2 : 2), ny); cy = ny; } g.lineStyle(0);
    }
    if (f < 0.12) { g.fillStyle(LC.redL, 0.7 * (1 - f / 0.12)); g.fillRect(x - 400, y - 300, 400, 320); g.fillStyle(0xffffff, 0.7 * (1 - f / 0.12)); g.fillRect(x, y - 300, 400, 320); }   // the split flash
    if (f >= 0.15) {                                                               // the shards
      const k = (f - 0.15) / 0.85;
      for (let i = 0; i < 18; i++) {
        const side = i % 2 ? 1 : -1, a = -Math.PI / 2 + side * (0.3 + (i * 0.37) % 1.4), v = 3 + (i * 7) % 5;
        const sx = x + side * 4 + Math.cos(a) * v * k * 40, sy = hy + Math.sin(a) * v * k * 40 + k * k * 120, sz = 3 + (i % 3);
        g.fillStyle(side < 0 ? LC.red : LC.grey, Math.max(0, 1 - k) * fade); g.fillTriangle(sx, sy - sz, sx + sz, sy + sz, sx - sz, sy + sz * 0.6);
      }
    }
  }
  if (p >= SLAM && !e.slammed) { e.slammed = true; sfx('clang', 0.8, 0.6); sfx('glass', 0.6, 0.8); sfx('laugh', 0.4, 0.8); if (e.f && e.f.match) e.f.match.shake(8, 10); }
  const vis = p < SLAM + 0.06 ? 0 : 1, sc = vis ? 1 + 0.1 * (1 - clamp((p - SLAM - 0.06) / 0.08)) : 1;
  return { vis, dy: 0, sc };
}

// Lacy's DE LOS MUERTOS arrival (kind 'catrina' in SKIN_INTROS, fighterIntros.js): drawn like lostEntrances.js -
// drawMuertosEntrance(g, e, p, t) draws one frame (p = 0..1 through the arrival, t = the countdown's frame) and returns
// { vis, dy, sc } for her sprite, or null when the kind isn't this one.
//   the light falls to a violet dusk round her spot; a ring of candles lights one by one at her feet; marigold petals
//   start to whirl in from all round and rise into a column; an arch of marigolds blooms flower by flower over the spot;
//   a giant sugar-skull face looks out of the whirlwind, its eyes catch fire - and it BURSTS into a ring of petals with
//   her standing where it was; strings of papel picado swing in overhead and petals drift down.
import { sfx } from '../audio/sfx.js';

const clamp = (v) => Math.max(0, Math.min(1, v));
const ease = (v) => { v = clamp(v); return v * v * (3 - 2 * v); };
// colours: dusk, marigold, gold, magenta, teal, violet, bone, ink, candle wax and flame
const MC = { dusk: 0x1a0a2a, mari: 0xff9a1a, gold: 0xffc23a, pink: 0xff3ab8, teal: 0x16d0c0, violet: 0x9a4aff, bone: 0xfff4e8, ink: 0x140a18, wax: 0xfff0d0, flame: 0xffc060 };
// the beats (share of the arrival): candles, the whirl, the arch, the skull, the burst
const BEAT = { candles: [0.04, 0.34], whirl: [0.12, 0.66], arch: [0.22, 0.5], skull: [0.42, 0.66], burst: 0.66 };
const CANDLES = 7, PETALS = 46;

/** One frame of DE LOS MUERTOS' arrival (see the top of the file). */
export function drawMuertosEntrance(g, e, p, t) {
  const { x, y, I } = e;
  if (I.kind !== 'catrina') return null;
  if (p <= 0) return { vis: 0, dy: 0, sc: 1 };
  if (p > 1.06) return { vis: 1, dy: 0, sc: 1 };
  const fade = 1 - ease((p - 0.9) / 0.12), burst = p >= BEAT.burst;
  // the dusk falling round her spot
  const d = ease(p / 0.14) * fade;
  for (let i = 0; i < 6; i++) { g.fillStyle(MC.dusk, 0.09 * d); g.fillEllipse(x, y - 50, 320 - i * 40, 230 - i * 28); }
  g.fillStyle(MC.violet, 0.08 * d); g.fillEllipse(x, y - 50, 160, 120);
  // the ring of candles at her feet, lighting one by one (front ones drawn after the column)
  const candle = (i, front) => {
    const q = i / CANDLES * Math.PI * 2, cx = x + Math.cos(q) * 58, cy = y + Math.sin(q) * 11;
    if ((Math.sin(q) > 0) !== front) return;
    g.fillStyle(MC.ink, fade); g.fillRect(cx - 3, cy - 13, 6, 13); g.fillStyle(MC.wax, fade); g.fillRect(cx - 2, cy - 12, 4, 12);
    const lit = clamp((p - BEAT.candles[0] - i / CANDLES * (BEAT.candles[1] - BEAT.candles[0])) / 0.03);
    if (lit > 0) {
      const f = Math.sin(t * 0.5 + i * 2) * 1.5;
      g.fillStyle(MC.mari, 0.18 * lit * fade); g.fillCircle(cx, cy - 16, 10);
      g.fillStyle(MC.flame, lit * fade); g.fillTriangle(cx - 2.5, cy - 13, cx + 2.5, cy - 13, cx + f * 0.5, cy - 21 - f);
      g.fillStyle(0xffffff, lit * fade); g.fillRect(cx - 0.5, cy - 16, 1, 3);
      if (!e['c' + i]) { e['c' + i] = 1; sfx('ding', 0.2, 1.3 + i * 0.08); }
    }
  };
  for (let i = 0; i < CANDLES; i++) candle(i, false);
  // the arch of marigolds blooming over the spot, flower by flower
  const ak = clamp((p - BEAT.arch[0]) / (BEAT.arch[1] - BEAT.arch[0]));
  if (ak > 0) for (let i = 0; i <= 16; i++) {
    if (i / 16 > ak) break;
    const q = Math.PI + i / 16 * Math.PI, fx = x + Math.cos(q) * 50, fy = y - 54 + Math.sin(q) * 56;
    flower(g, fx, fy, i % 4 === 0 ? 4.5 : 3.5, t * 0.02 + i, i % 3 ? MC.mari : (i % 2 ? MC.pink : MC.gold), fade);
    if (i % 4 === 2) { g.fillStyle(0x3a9a3a, fade); g.fillTriangle(fx, fy, fx + 6, fy - 2, fx + 2, fy + 3); }
  }
  for (const s of [-1, 1]) if (ak > 0.1) for (let j = 0; j < 4; j++) flower(g, x + s * 50, y - 52 + j * 13, 3.5, t * 0.02 + j, j % 2 ? MC.gold : MC.mari, fade * clamp((ak - 0.1) * 3));
  // the whirlwind of petals, spiralling in and rising into a column - then flung out in the burst
  const wk = clamp((p - BEAT.whirl[0]) / (BEAT.whirl[1] - BEAT.whirl[0]));
  if (wk > 0 && !burst) for (let i = 0; i < PETALS; i++) {
    const s = i / PETALS, ang = s * Math.PI * 14 + t * (0.12 + wk * 0.18), r = (95 - 70 * wk) * (0.6 + 0.4 * ((i * 7) % 5) / 5), h = ((s + t * 0.012) % 1) * (40 + 80 * wk);
    const px = x + Math.cos(ang) * r, py = y - 6 - h + Math.sin(ang) * r * 0.18, a = clamp(wk * 3 - s * 0.5) * fade;
    g.fillStyle(i % 4 === 0 ? MC.pink : i % 3 === 0 ? MC.gold : MC.mari, a); g.fillRect(px - 1.5, py - 1, 3, 2);
  }
  if (wk > 0.2 && !burst && Math.floor(t) % 18 === 0) sfx('wind', 0.25, 1.2);
  // the sugar-skull face looking out of the whirlwind; its eyes catch fire
  const sk = clamp((p - BEAT.skull[0]) / (BEAT.skull[1] - BEAT.skull[0]));
  if (sk > 0 && !burst) {
    const r = 18 + 10 * ease(sk), wob = Math.sin(t * 0.3) * 1.5;
    calavera(g, x + wob, y - 50, r, ease(sk / 0.4) * fade, clamp((sk - 0.45) / 0.3), t);
    if (sk > 0.45 && !e.eyes) { e.eyes = 1; sfx('flame', 0.5, 0.9); }
  }
  // THE BURST: a flash, a ring of petals flung out, and she's there
  if (burst) {
    const bk = clamp((p - BEAT.burst) / 0.22);
    if (!e.burst) { e.burst = 1; sfx('bighit', 0.6, 0.9); sfx('petal', 0.8, 1); sfx('xylo', 0.5, 1.2); }
    if (bk < 0.35) { g.fillStyle(0xffffff, 0.8 * (1 - bk / 0.35)); g.fillCircle(x, y - 50, 40 + bk * 60); }
    g.lineStyle(3, MC.mari, (1 - bk) * fade); g.strokeCircle(x, y - 50, 20 + bk * 90); g.lineStyle(2, MC.pink, (1 - bk) * fade); g.strokeCircle(x, y - 50, 10 + bk * 120); g.lineStyle(0);
    for (let i = 0; i < 28; i++) {
      const q = i / 28 * Math.PI * 2, rr = 16 + ease(bk) * (70 + (i % 3) * 18), fy = y - 50 + Math.sin(q) * rr + bk * bk * 30;
      flower(g, x + Math.cos(q) * rr, fy, 2.5 + (i % 3 === 0), q + t * 0.2, i % 4 === 0 ? MC.pink : i % 3 === 0 ? MC.gold : MC.mari, (1 - bk) * fade);
    }
    // strings of papel picado swinging in overhead, and petals drifting down
    const sw = ease((p - BEAT.burst) / 0.16);
    for (const [row, cols] of [[0, [MC.pink, MC.teal, MC.gold, MC.violet, MC.mari]], [1, [MC.teal, MC.mari, MC.pink, MC.gold, MC.violet]]]) {
      const yy = y - 120 - row * 14 + (1 - sw) * -40, x0 = x - 70, x1 = x + 70;
      g.lineStyle(1, 0xd8c8b0, 0.8 * fade); g.lineBetween(x0, yy, x1, yy); g.lineStyle(0);
      for (let i = 0; i < 7; i++) {
        const fx = x0 + 10 + i * 20, sag = Math.sin(i / 6 * Math.PI) * 5, swing = Math.sin(t * 0.12 + i + row) * 2;
        g.fillStyle(cols[i % 5], fade); g.fillTriangle(fx - 7 + swing, yy + sag, fx + 7 + swing, yy + sag, fx + swing, yy + sag + 14);
        g.fillRect(fx - 7 + swing, yy + sag, 14, 7);
        g.fillStyle(MC.ink, 0.5 * fade); g.fillRect(fx - 1 + swing, yy + sag + 2, 2, 2); g.fillRect(fx - 4 + swing, yy + sag + 4, 1, 1); g.fillRect(fx + 3 + swing, yy + sag + 4, 1, 1);
      }
    }
    for (let i = 0; i < 14; i++) { const fx = x - 80 + ((i * 37 + t * 0.6) % 160), fy = y - 110 + ((i * 53 + t * 1.2) % 110); g.fillStyle(i % 3 ? MC.mari : MC.pink, 0.8 * fade); g.fillRect(fx, fy, 2, 2); }
  }
  for (let i = 0; i < CANDLES; i++) candle(i, true);
  const vis = burst ? clamp((p - BEAT.burst) / 0.03) : 0;
  return { vis, dy: 0, sc: burst ? 1 + 0.12 * (1 - clamp((p - BEAT.burst) / 0.1)) : 1 };
}

/** A little marigold at (x, y), radius r, turned `rot`: a ring of petals round a dark heart. */
function flower(g, x, y, r, rot, col, a) {
  if (a <= 0) return;
  for (let i = 0; i < 8; i++) { const q = rot + i / 8 * Math.PI * 2; g.fillStyle(i % 2 ? MC.gold : col, a); g.fillCircle(x + Math.cos(q) * r * 0.7, y + Math.sin(q) * r * 0.7, r * 0.55); }
  g.fillStyle(0x8a3a08, a); g.fillCircle(x, y, r * 0.35);
}

/** A big sugar-skull face at (x, y), radius r: bone white, petal-ringed sockets, a marigold on the brow, stitched teeth; `fire` lights its eyes. */
function calavera(g, x, y, r, a, fire, t) {
  if (a <= 0) return;
  g.fillStyle(MC.mari, 0.2 * a); g.fillCircle(x, y, r * 1.8);
  g.fillStyle(MC.ink, a); g.fillCircle(x, y, r + 2); g.fillRect(x - r * 0.55 - 2, y + r * 0.3, r * 1.1 + 4, r * 0.75 + 2);
  g.fillStyle(MC.bone, a); g.fillCircle(x, y, r); g.fillRect(x - r * 0.55, y + r * 0.3, r * 1.1, r * 0.75);
  for (const [sx, c] of [[-0.42, MC.pink], [0.42, MC.teal]]) for (let i = 0; i < 8; i++) { const q = i / 8 * Math.PI * 2; g.fillStyle(c, a); g.fillCircle(x + sx * r + Math.cos(q) * r * 0.33, y + 0.05 * r + Math.sin(q) * r * 0.33, r * 0.11); }
  g.fillStyle(MC.ink, a); g.fillCircle(x - 0.42 * r, y + 0.05 * r, r * 0.25); g.fillCircle(x + 0.42 * r, y + 0.05 * r, r * 0.25);
  if (fire > 0) for (const sx of [-0.42, 0.42]) {                                   // eyes of marigold fire
    const fl = Math.sin(t * 0.6 + sx * 9) * 2;
    g.fillStyle(MC.mari, fire * a); g.fillCircle(x + sx * r, y + 0.05 * r, r * 0.15);
    g.fillTriangle(x + sx * r - r * 0.13, y, x + sx * r + r * 0.13, y, x + sx * r + fl * 0.4, y - r * 0.45 - fl);
    g.fillStyle(0xfff4c0, fire * a); g.fillCircle(x + sx * r, y + 0.05 * r, r * 0.07);
  }
  g.fillStyle(MC.ink, a); g.fillTriangle(x, y + 0.3 * r, x - 0.13 * r, y + 0.52 * r, x + 0.13 * r, y + 0.52 * r);
  for (let i = -3; i <= 3; i++) g.fillRect(x + i * r * 0.15 - 0.5, y + r * 0.7, 1, r * 0.32);
  g.fillRect(x - r * 0.5, y + r * 0.86, r, 1);
  for (let i = 0; i < 8; i++) { const q = i / 8 * Math.PI * 2; g.fillStyle(i % 2 ? MC.gold : MC.mari, a); g.fillCircle(x + Math.cos(q) * r * 0.17, y - r * 0.55 + Math.sin(q) * r * 0.17, r * 0.1); }
  for (const s of [-1, 1]) { g.fillStyle(MC.violet, a); g.fillCircle(x + s * r * 0.72, y + r * 0.28, r * 0.08); g.fillStyle(MC.pink, a); g.fillCircle(x + s * r * 0.82, y - r * 0.12, r * 0.06); }   // painted dots on the cheeks
}

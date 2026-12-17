// THE POP-UP HEART's BODY (copied onto WiperwareBossStage at the bottom of wiperwareBossStage.js; a name used twice
// throws). The pop-up windows are scales on a real, corrupted heart: drawn every frame as pixel art by a PixelPen
// (`tvPen`, its own canvas `ww_tvheart`) with red / cyan ghost copies of it (`tvGhost`) for the glitches.
// - THE BEAT (`beatK`): a lub-dub, faster as it gets angry; the body squashes, the arteries swell, a pulse of light
//   runs down every vein (`VEINS`), the windows breathe out in a wave from the middle.
// - THE FLESH: wet muscle in three reds with shine that slides with the beat, striations, a groove with a vessel,
//   arteries out of the top (`ARTS`) - one torn off and plugged into a cable - and the CORRUPTION: dead-pixel holes
//   (`ROT`) with red / cyan edges that creep about, circuit traces burnt into the meat (`TRACES`) with a spark running
//   along them, wires sticking out, and black ichor dripping off it.
// - EVERY WINDOW IS AN EYE (`drawHeartWin`): a black screen with an eye in it that follows you and blinks; some are
//   mouths full of teeth, some static. THE LAST STAND: the body goes necrotic, every eye bloodshot and staring.
// - THE CORE: when it's exposed the flesh in the middle splits open like lips round ONE HUGE EYE that watches you.
// - GLITCHES: now and then (always in THE LAST STAND) bands of the picture slide sideways and the ghosts split off.
import { PixelPen } from './pixelPen.js';

// the pen: canvas size; the body's size and tilt
const PEN = { w: 340, h: 320 };
const BODY = { k: 7.4, tilt: -0.14 };
// its colours
const H = { ink: 0x0a0006, dark: 0x4a0818, flesh: 0x8e1428, mid: 0xbc2a3a, hi: 0xe8605a, shine: 0xffb0a8, vein: 0x26040e, glow: 0xff6a7a, rot: 0x050102, red: 0xff2a4a, cyan: 0x2ad8ff, trace: 0xd8c8a8, necro: 0x2e1622, sclera: 0xe8dccb, iris: 0xb0141e };
// the arteries out of the top (control points, heart-local), how thick; `cut` = torn off and plugged into a cable
const ARTS = [
  { pts: [[12, -78], [16, -128], [52, -150], [86, -124], [92, -82]], r: 11 },
  { pts: [[-26, -74], [-40, -116], [-76, -136], [-104, -118]], r: 9 },
  { pts: [[-6, -84], [-8, -130], [-14, -162]], r: 7, cut: true },
];
// seeded tables (made once): veins, rot holes, circuit traces
let VEINS = null, ROT = null, TRACES = null;

/** A seeded random-number maker (the body's tables are the same every fight). */
function seeded(n) { let s = n; return () => { s = (s * 16807) % 2147483647; return s / 2147483647; }; }
/** Makes the body's veins, rot holes and circuit traces (heart-local), once. */
function makeTables() {
  if (VEINS) return;
  const r = seeded(1997);
  VEINS = [];
  for (let i = 0; i < 9; i++) {                                                            // veins wander down from the top, branching
    let x = -70 + r() * 140, y = -60 + r() * 30, a = Math.PI / 2 + (r() - 0.5) * 0.8; const pts = [{ x, y }];
    for (let k = 0; k < 9; k++) { a += (r() - 0.5) * 0.7; x += Math.cos(a) * 11; y += Math.sin(a) * 11; pts.push({ x, y }); }
    VEINS.push({ pts, w: 1 + (i % 3 === 0 ? 1 : 0), d: r() * 0.3 });
  }
  ROT = [];
  for (let i = 0; i < 11; i++) ROT.push({ x: -80 + r() * 160, y: -50 + r() * 110, w: 4 + Math.floor(r() * 4) * 4, h: 4 + Math.floor(r() * 3) * 4, sp: 0.3 + r() });
  TRACES = [];
  for (let i = 0; i < 5; i++) {                                                            // circuit traces: right angles, a pad at each end
    let x = -60 + r() * 120, y = -30 + r() * 80; const pts = [{ x, y }];
    for (let k = 0; k < 4; k++) { if (k % 2) y += (r() - 0.5) * 50; else x += (r() - 0.5) * 60; pts.push({ x, y }); }
    TRACES.push(pts);
  }
}
/** The heart's outline (heart-local), squashed by the beat `b`, wobbling with `t`. */
function heartPts(b, t, grow = 1) {
  const pts = [];
  for (let k = 0; k < 72; k++) {
    const a = k / 72 * Math.PI * 2, wob = 1 + Math.sin(a * 5 + t * 0.06) * 0.025 + Math.sin(a * 3 - t * 0.04) * 0.02;
    let x = 16 * Math.pow(Math.sin(a), 3), y = -(13 * Math.cos(a) - 5 * Math.cos(2 * a) - 2 * Math.cos(3 * a) - Math.cos(4 * a)) * 0.9 - 2;
    x *= x < 0 ? 1.07 : 0.95;                                                              // (the left ventricle bulges)
    const sx = BODY.k * grow * wob * (1 + b * 0.06), sy = BODY.k * grow * wob * (1 - b * 0.03);
    const px = x * sx, py = y * sy, c = Math.cos(BODY.tilt), s = Math.sin(BODY.tilt);
    pts.push({ x: px * c - py * s, y: px * s + py * c });
  }
  return pts;
}
/** A point along a polyline (0..1). */
function along(pts, k) { const n = pts.length - 1, f = Math.max(0, Math.min(n - 0.001, k * n)), i = Math.floor(f), u = f - i; return { x: pts[i].x + (pts[i + 1].x - pts[i].x) * u, y: pts[i].y + (pts[i + 1].y - pts[i].y) * u }; }

/** THE POP-UP HEART's body, eyes and corruption. */
export class WiperTVHeart {
  /** Makes the heart's pen, its two glitch ghosts and the windows' layer (world, over the backdrop) - from draw(). */
  tvMakeHeart(s, world) {
    makeTables();
    if (!s.textures.exists('ww_tvheart')) s.textures.createCanvas('ww_tvheart', PEN.w, PEN.h);   // (made first so the ghosts can be drawn under the pen's own image)
    this.tvGhost = [0xff2a4a, 0x2ad8ff].map((c) => { const im = s.add.image(0, 0, 'ww_tvheart').setOrigin(0, 0).setTint(c).setBlendMode(Phaser.BlendModes.ADD).setVisible(false); world.push(im); return im; });
    this.tvPen = new PixelPen(s, 'ww_tvheart', PEN.w, PEN.h); this.tvPen.img.setVisible(false);
    world.push(this.tvPen.img);
    this.tvWinG = s.add.graphics().setVisible(false); world.push(this.tvWinG);
  }
  /** The beat now: 0..1, a lub then a smaller dub, quicker with anger (and the attacks' own thumps on top). */
  beatK(T, ang) {
    const P = Math.round(56 - ang * 22), f = T.t % P, lub = Math.exp(-f / 4), dub = f >= 9 ? Math.exp(-(f - 9) / 4) * 0.6 : 0;
    return Math.min(1, lub + dub + T.beat * 0.8);
  }
  /** Draws the body this frame (into the pen), lays the ghosts on it, and the cables it hangs from (on `g`, behind). */
  drawHeartBody(g, T, ang, U, hide) {
    const pen = this.tvPen; if (!pen) return;
    const on = !T.gone && hide < 0.98, t = T.t;
    pen.img.setVisible(on); this.tvWinG.setVisible(!!this.tv); this.tvGhost.forEach((im) => im.setVisible(on));
    if (!on) return;
    const b = this.beatK(T, ang), x0 = T.hx, y0 = T.hy + 28, P = (x, y) => ({ x: x0 + x, y: y0 + y }), live = this.match ? this.match.fighters.filter((f) => f.alive) : [];
    const tg = live.length ? live.reduce((a, f) => (Math.abs(f.x - x0) < Math.abs(a.x - x0) ? f : a)) : { x: 0, y: 0 };
    T.look = { x: tg.x, y: tg.y - 30 }; T.bk = b;
    // a pool of dark behind it so it stands out of the dream, and a red rim that throbs with the beat
    for (let i = 6; i >= 0; i--) { g.fillStyle(0x000000, 0.13); g.fillEllipse(x0, y0 - 28, 250 + i * 26, 220 + i * 22); }
    g.lineStyle(2 + b * 3, U ? 0xffffff : 0xff2a4a, 0.25 + b * 0.5); g.strokeEllipse(x0, y0 - 28, 270 + b * 18, 236 + b * 14);
    // the cables it hangs from (behind it, on the backdrop's graphics): up out of sight, swaying
    for (let i = 0; i < 5; i++) {
      const sx = x0 + (i - 2) * 46, sy = y0 - 70 + Math.abs(i - 2) * 18, ex = x0 + (i - 2) * 190, ey = y0 - 520, mx = (sx + ex) / 2 + Math.sin(t * 0.02 + i) * 30, my = (sy + ey) / 2;
      let px = sx, py = sy;
      for (let k = 1; k <= 16; k++) { const u = k / 16, qx = (1 - u) * (1 - u) * sx + 2 * u * (1 - u) * mx + u * u * ex, qy = (1 - u) * (1 - u) * sy + 2 * u * (1 - u) * my + u * u * ey; g.lineStyle(7, H.ink, 1); g.lineBetween(px, py, qx, qy); g.lineStyle(5, k % 2 ? 0x2a2a2e : 0xb89020, 1); g.lineBetween(px, py, qx, qy); px = qx; py = qy; }
      if ((t + i * 23) % 70 < 3) { g.fillStyle(0xffffff, 1); g.fillRect(sx + (Math.random() - 0.5) * 8, sy - 10 - Math.random() * 30, 2, 2); }   // (sparks where it goes in)
    }
    pen.begin(x0 - PEN.w / 2, y0 - PEN.h * 0.62);
    // the arteries, swelling on the beat
    for (const A of ARTS) {
      const pts = A.pts.map(([x, y]) => P(x + Math.sin(t * 0.03 + y * 0.05) * 2, y)), r = A.r * (1 + b * 0.18);
      pen.lineStyle(r * 2 + 2, H.dark); pen.strokePoints(pts); pen.lineStyle(r * 2 - 2, H.flesh); pen.strokePoints(pts); pen.lineStyle(Math.max(2, r * 0.6), H.mid); pen.strokePoints(pts.map((p) => ({ x: p.x - r * 0.3, y: p.y - r * 0.3 })));
      const end = pts[pts.length - 1];
      if (A.cut) { pen.fillStyle(H.rot); pen.fillEllipse(end.x, end.y, r * 2, r); pen.fillStyle(0x8a8a90); pen.fillRect(end.x - 4, end.y - 12, 8, 10); pen.fillStyle(0xb89020); pen.fillRect(end.x - 3, end.y - 22, 6, 10); }   // (torn off, plugged into a cable)
      else { pen.fillStyle(H.dark); pen.fillEllipse(end.x, end.y, r * 2.1, r * 1.2); pen.fillStyle(H.rot); pen.fillEllipse(end.x, end.y, r * 1.3, r * 0.6); }
    }
    // the body: dark under, flesh, the lit lobe, wet shine that slides with the beat
    const necro = U ? 1 : 0;
    pen.fillStyle(H.ink); pen.fillPoints(heartPts(b, t, 1.04).map((p) => P(p.x, p.y + 2)));   // (a thick dark edge)
    pen.fillStyle(necro ? H.necro : H.dark); pen.fillPoints(heartPts(b, t).map((p) => P(p.x, p.y)));
    pen.fillStyle(necro ? 0x46222e : H.flesh); pen.fillPoints(heartPts(b, t, 0.9).map((p) => P(p.x - 6, p.y - 7)));
    pen.fillStyle(necro ? 0x5a2a38 : H.mid); pen.fillEllipse(x0 - 48, y0 - 40, 70 * (1 + b * 0.05), 50); pen.fillEllipse(x0 + 30, y0 - 44, 52, 38);
    if (!necro) { pen.fillStyle(H.hi); pen.fillEllipse(x0 - 56 + b * 4, y0 - 52, 26, 14); pen.fillStyle(H.shine); pen.fillEllipse(x0 - 60 + b * 5, y0 - 56, 9, 4); pen.fillEllipse(x0 + 24 + b * 3, y0 - 54, 6, 3); }
    // striations and the groove with its vessel
    pen.lineStyle(1, necro ? H.rot : H.dark);
    for (let i = 0; i < 6; i++) pen.arc(x0 - 20 + i * 14, y0 + 60, 70 + i * 4, -2.1 + i * 0.05, -1.3);
    const groove = [P(4, -66), P(-2, -30), P(6, 10), P(0, 50), P(-8, 86)];
    pen.lineStyle(5, H.vein); pen.strokePoints(groove); pen.lineStyle(2, necro ? 0x5a1020 : H.mid); pen.strokePoints(groove.map((p) => ({ x: p.x - 1, y: p.y - 1 })));
    // veins, a pulse of light running down each after the beat
    const ph = (t % Math.round(56 - ang * 22)) / Math.round(56 - ang * 22);
    for (const V of VEINS) {
      const pts = V.pts.map((p) => P(p.x, p.y));
      pen.lineStyle(V.w + 1, H.vein); pen.strokePoints(pts);
      const k = ph - V.d; if (k > 0 && k < 1) { const a = along(pts, k), c = along(pts, Math.max(0, k - 0.12)); pen.lineStyle(V.w + 1, necro ? H.red : H.glow); pen.lineBetween(c.x, c.y, a.x, a.y); }
    }
    // THE CORRUPTION: circuit traces burnt into it (a spark running along), dead-pixel holes creeping about, wires
    TRACES.forEach((tr, i) => {
      const pts = tr.map((p) => P(p.x, p.y)); pen.lineStyle(1, H.trace); pen.strokePoints(pts);
      pen.fillStyle(H.trace); pen.fillRect(pts[0].x - 2, pts[0].y - 2, 4, 4); pen.fillRect(pts[pts.length - 1].x - 2, pts[pts.length - 1].y - 2, 4, 4);
      const s = along(pts, ((t * 0.012 + i * 0.23) % 1)); pen.fillStyle(0xffffff); pen.fillRect(s.x - 1, s.y - 1, 3, 3);
    });
    const spread = 1 + ang * 0.8 + necro * 0.8;
    for (const R of ROT) {
      const x = x0 + R.x + Math.round(Math.sin(t * 0.01 * R.sp + R.x) * 6), y = y0 + R.y + Math.round(Math.cos(t * 0.008 * R.sp + R.y) * 4), w = R.w * spread, h = R.h * spread;
      pen.fillStyle(H.red); pen.fillRect(x - 1, y, w, h); pen.fillStyle(H.cyan); pen.fillRect(x + 1, y, w, h); pen.fillStyle(H.rot); pen.fillRect(x, y, w, h);
    }
    for (let i = 0; i < 4; i++) { const a = -0.6 + i * 0.55 + Math.sin(t * 0.05 + i) * 0.1, x = x0 + Math.cos(a) * 92, y = y0 + Math.sin(a) * 70; pen.lineStyle(2, i % 2 ? 0xb89020 : 0x2a2a2e); pen.lineBetween(x, y, x + Math.cos(a) * 16, y + Math.sin(a) * 16 + Math.sin(t * 0.2 + i) * 3); }
    if (necro) { pen.lineStyle(3, (t >> 3) % 2 ? H.red : 0xff8a6a); for (let i = 0; i < 7; i++) { const a = i * 0.9 + 0.3; pen.lineBetween(x0, y0, x0 + Math.cos(a) * (50 + (t * 0.5 + i * 13) % 40), y0 + Math.sin(a) * 50); } }
    // THE CORE: the flesh splits open round ONE HUGE EYE
    const open = T.core > 0 ? Math.max(0.05, Math.min(1, ((T.coreN || T.core) - T.core) / 18, T.core / 18)) : 0;   // (it opens, and shuts again at the end)
    T.coreOpen = open;
    if (open > 0) {
      const y0 = T.hy + 2, ew = 74 * open, eh = 40 * open, lx = Math.max(-1, Math.min(1, (T.look.x - x0) / 160)), ly = Math.max(-1, Math.min(1, (T.look.y - y0) / 120));
      pen.fillStyle(H.rot); pen.fillEllipse(x0, y0, ew + 10, eh + 8);
      pen.fillStyle(H.sclera); pen.fillEllipse(x0, y0, ew, eh);
      pen.lineStyle(1, H.red); for (let i = 0; i < 6; i++) { const a = i * 1.05; pen.lineBetween(x0 + Math.cos(a) * ew * 0.5, y0 + Math.sin(a) * eh * 0.5, x0 + Math.cos(a) * ew * 0.25, y0 + Math.sin(a) * eh * 0.3); }
      const ix = x0 + lx * ew * 0.22, iy = y0 + ly * eh * 0.18, pr = T.beat > 0.5 ? 2 : 5;
      pen.fillStyle(H.iris); pen.fillCircle(ix, iy, 15 * open); pen.fillStyle(0x500810); pen.fillCircle(ix, iy, 11 * open); pen.fillStyle(H.rot); pen.fillEllipse(ix, iy, pr * 1.6 * open, 20 * open); pen.fillStyle(0xffffff); pen.fillRect(ix - 6, iy - 6, 3, 3);
      pen.fillStyle(H.flesh); pen.fillEllipse(x0, y0 - eh * 0.55, ew + 12, 8); pen.fillEllipse(x0, y0 + eh * 0.55, ew + 12, 8);   // (the lips of flesh round it)
    }
    if (T.crack > 0) { pen.lineStyle(2, 0xffffff); for (let i = 0; i < 7; i++) { const a = i * 0.9; pen.lineBetween(x0, y0, x0 + Math.cos(a) * 80 * T.crack, y0 + Math.sin(a) * 66 * T.crack); } }
    pen.finish(H.ink, this.boss && this.boss.flash > 0 && this.boss.flash % 4 < 2);
    // glitches: bands of the picture slide sideways; the ghosts split off
    const gl = U || t % 150 < 7 || (ang > 0.5 && t % 61 < 3);
    if (gl) {
      const c = pen.tex.getContext();
      for (let i = 0; i < 4; i++) { const y = Math.floor(Math.random() * (PEN.h - 12)), h = 2 + Math.floor(Math.random() * 10), dx = Math.round((Math.random() - 0.5) * 24); const band = c.getImageData(0, y, PEN.w, h); c.clearRect(0, y, PEN.w, h); c.putImageData(band, dx, y); }
      pen.tex.refresh();
    }
    const gk = gl ? 3 + Math.random() * 4 : 1 + b * 2;
    this.tvGhost.forEach((im, i) => im.setPosition(pen.img.x + (i ? gk : -gk), pen.img.y + (gl ? (Math.random() - 0.5) * 3 : 0)).setAlpha((gl ? 0.5 : 0.12 + b * 0.2) * (1 - hide)));
    pen.img.setAlpha(1 - hide);
    // black ichor drips off it, bits of data flake off the top
    if (t % 5 === 0) this.pix.push({ x: x0 + (Math.random() - 0.5) * 60, y: y0 + 70 + Math.random() * 14, vx: 0, vy: 0.5, g: 0.18, life: 70, s: 2 + Math.random() * 2, c: Math.random() < 0.7 ? 0x14040a : 0x6e0c1e });
    if (t % 7 === 0) this.pix.push({ x: x0 + (Math.random() - 0.5) * 170, y: y0 - 60 + Math.random() * 40, vx: (Math.random() - 0.5) * 0.6, vy: -0.6 - Math.random(), life: 50, s: 2, c: [H.red, H.cyan, 0xffffff][Math.floor(Math.random() * 3)] });
  }
  /** One window on the heart (on `g`): a black screen with an eye that follows you and blinks - or a mouth, or static. */
  drawHeartWin(g, w, x, y, ww, hh, T, U, flash) {
    const t = T.t, p = w.pop;
    g.fillStyle(H.ink, 1); g.fillRect(x - ww / 2 - 1, y - hh / 2 - 1, ww + 2, hh + 2);
    if ((t + w.i * 7) % 97 < 4 || U) { g.fillStyle(0xff2a2a, 0.35); g.fillRect(x - ww / 2 - 3, y - hh / 2, ww, hh); g.fillStyle(0x2ad8ff, 0.35); g.fillRect(x - ww / 2 + 3, y - hh / 2, ww, hh); }   // (a red / cyan split now and then)
    g.fillStyle(flash ? 0xffffff : 0x0a0206, 1); g.fillRect(x - ww / 2, y - hh / 2, ww, hh);
    g.fillStyle(T.core > 0 ? 0x6a6a70 : 0xd6161e, 1); g.fillRect(x - ww / 2, y - hh / 2, ww, 3 * p); if (p >= 1) { g.fillStyle(0xffffff, 0.8); g.fillRect(x + ww / 2 - 3, y - hh / 2, 2, 2); }
    if (p < 1 || flash) return;
    const cy = y + 1.5, kind = w.i % 9 === 4 ? 'mouth' : w.i % 13 === 7 ? 'static' : 'eye';
    if (kind === 'static') { for (let i = 0; i < 10; i++) { g.fillStyle(Math.random() < 0.5 ? 0xffffff : 0x6a6a70, 1); g.fillRect(x - ww / 2 + Math.random() * (ww - 2), cy - 4 + Math.random() * 8, 2, 1); } return; }
    if (kind === 'mouth') {                                                                // a mouth, teeth chattering
      const o = 2 + Math.abs(Math.sin(t * 0.3 + w.wob)) * 3;
      g.fillStyle(0x3a0610, 1); g.fillEllipse(x, cy, 14, o + 3); g.fillStyle(0xe8dccb, 1); for (let i = -5; i <= 4; i += 2) { g.fillRect(x + i, cy - o / 2 - 1, 1, 2); g.fillRect(x + i + 1, cy + o / 2 - 1, 1, 2); }
      return;
    }
    const L = T.look || { x: 0, y: 0 }, dx = Math.max(-1, Math.min(1, (L.x - x) / 90)), dy = Math.max(-1, Math.min(1, (L.y - y) / 90)), shake = U ? (Math.random() - 0.5) : 0;
    const bl = (t + Math.floor(w.wob * 41)) % 230, lid = U ? 0 : bl < 4 ? bl / 4 : bl < 8 ? (8 - bl) / 4 : 0;   // (a blink now and then; none in THE LAST STAND - they stare)
    g.fillStyle(U ? 0xff8a8a : H.sclera, 1); g.fillEllipse(x, cy, 13, 7);
    if (U || w.hp < 2) { g.lineStyle(1, 0xd6161e, 1); g.lineBetween(x - 6, cy, x - 3, cy - 1); g.lineBetween(x + 6, cy + 1, x + 3, cy); }   // (bloodshot)
    const ix = x + dx * 3 + shake, iy = cy + dy * 1.4;
    g.fillStyle(H.iris, 1); g.fillCircle(ix, iy, 2.6); g.fillStyle(0x000000, 1); g.fillRect(ix - (U ? 0.5 : 1), iy - 1, U ? 1 : 2, 2);
    if (lid > 0) { g.fillStyle(0x3a0610, 1); g.fillRect(x - 7, cy - 4, 14, 4 * lid); g.fillRect(x - 7, cy + 4 - 4 * lid, 14, 4 * lid); }
    if (w.hp < 2) { g.lineStyle(1, 0xffffff, 0.8); g.lineBetween(x - ww / 2, y - 2, x + 2, y + hh / 2); }   // (cracked: one more hit)
  }
}

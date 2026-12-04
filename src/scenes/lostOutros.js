// LOST's costumes' win cutscenes - the things HANZ / $@L sells in the shop's LOST tab (mixed into WinScene like
// gnashOutros.js; the entries are spread into SKIN_CUTS in winSkins.js). All three happen in his dream.
//   SLEEPWALKER   DON'T WAKE UP - a dark bedroom at night, the beaten asleep in a four-poster bed; he drifts in, eyes
//                 shut, his candle crown lighting the room; the walls fall away into HANZ's peach dusk (the split moon,
//                 the upside-down stairs, the floating door) with the bed adrift in it; the beaten stand in a row and
//                 turn to wax candles, a flame lit on each head; the clock strikes THIRTEEN and he blows them out
//                 (music: shop_thirteen - THIRTEEN O'CLOCK, the waltz HANZ sells)
//   MELTED HOUR   OUT OF TIME - a clock tower at golden dusk, she stands on its minute hand over the beaten; the face
//                 sags and melts, the beaten sliding down it into a pool of gold; a dream desert where they lie draped
//                 over branches and ledges like melted watches; then a pocket watch fills the screen with the beaten
//                 inside its dial and she snaps the lid shut (music: shop_dream)
//   TWO-FACED     HEADS OR TAILS - a room split down the middle, red and grey, the beaten waiting at the counter; he
//                 flips a red-and-grey coin; HEADS - the red half wins, the room goes red, the axe comes round; then
//                 the screen splits, red $@L laughing with the axe up on the left, grey HANZ hanging his head on the
//                 right; the coin lands on its edge and stays there (music: boss_hanz - CLOSING HOUR)
import { VIEW_W, VIEW_H } from '../config.js';
import { sfx } from '../audio/sfx.js';

const W = VIEW_W, H = VIEW_H;
const ease = (k) => { k = Math.max(0, Math.min(1, k)); return k * k * (3 - 2 * k); };
const clamp = (v) => Math.max(0, Math.min(1, v));
// HANZ's dream: the peach dusk, the walls, wax and flame, gold, his red and grey
const LP = { dusk: [0x3a1a3a, 0x8a4a6a, 0xd87a7a, 0xf4b48a, 0xffd8a8], wallR: 0x8a1a22, wallR2: 0x6a1018, wallG: 0x8a8a94, wallG2: 0x6a6a74,
  wax: 0xf0e6cc, waxD: 0xc8b48c, flame: 0xffc060, flame2: 0xfff2b0, gold: 0xe8b030, goldL: 0xfff0a0, goldD: 0x8a5a10,
  red: 0xc0121e, redL: 0xff4a4a, grey: 0x9a9aa4, greyL: 0xe0e0e8, night: 0x0a0a1e };

export const LOST_CUTS = {
  'soul-summoner:SLEEPWALKER': { fn: 'lo_sleep', len: 720, card: 600, name: 'SOUL SUMMONER', sub: 'SLEEPWALKER', line: "DON'T WAKE UP.", music: 'bgm_shop_thirteen',
    color: '#f0e6cc', stroke: '#6a1a22', shots: [[0, 'bed'], [180, 'dream'], [380, 'wax'], [540, 'thirteen']] },
  'hero-knight:MELTED HOUR': { fn: 'lo_melt', len: 720, card: 600, name: 'LACY', sub: 'MELTED HOUR', line: "YOU'RE OUT OF TIME.", music: 'bgm_shop_dream',
    color: '#ffd678', stroke: '#5a3a08', shots: [[0, 'tower'], [200, 'melt'], [380, 'desert'], [540, 'watch']] },
  'gnash:TWO-FACED': { fn: 'lo_two', len: 720, card: 600, name: 'GNASH', sub: 'TWO-FACED', line: 'HEADS, I WIN. TAILS, YOU LOSE.', music: 'bgm_boss_hanz',
    color: '#ff4a4a', stroke: '#2a2a34', shots: [[0, 'toss'], [180, 'heads'], [340, 'split'], [520, 'edge']] },
};

/** The shots (WinScene methods shot_<fn>_<name>(t, k, s)) and the dream they happen in. */
export class LostShots {
  // ---------------------------------------------------------------- the dream's pieces
  /** HANZ's peach dusk: hard bands, a split moon (red half, grey half) and the odd star. */
  loDusk(g, t, top = 0) {
    const n = LP.dusk.length, bh = (H - top) / n;
    LP.dusk.forEach((c, i) => { g.fillStyle(c, 1); g.fillRect(0, top + Math.floor(i * bh), W, Math.ceil(bh) + 1); });
    for (let i = 0; i < 16; i++) { const sp = this.spots[i]; g.fillStyle(0xffffff, 0.3 + 0.4 * ((t + i * 9) % 60 < 40)); g.fillRect(sp[0] * W, top + sp[1] * 90, 1, 1); }
    const mx = 470, my = top + 70;
    g.fillStyle(0xffe8d0, 0.12); g.fillCircle(mx, my, 46);
    g.fillStyle(LP.redL, 1); g.slice(mx - 2, my, 30, Math.PI / 2, Math.PI * 1.5, false); g.fillPath();
    g.fillStyle(LP.greyL, 1); g.slice(mx + 2, my, 30, -Math.PI / 2, Math.PI / 2, false); g.fillPath();
  }
  /** A leaning wall striped red / grey from (x, y) to the floor `fy`, `lean` px across at the top. */
  loWall(g, x, w, y, fy, lean, cols) {
    for (let i = 0; i < 6; i++) {
      const x0 = x + i * w / 6, x1 = x0 + w / 6;
      g.fillStyle(cols[i % 2], 1); g.fillPoints([{ x: x0 + lean, y }, { x: x1 + lean, y }, { x: x1, y: fy }, { x: x0, y: fy }], true);
    }
  }
  /** Stairs hanging upside down from the sky at (x, y), `n` steps going right. */
  loStairs(g, x, y, n, col) {
    for (let i = 0; i < n; i++) { g.fillStyle(col, 1); g.fillRect(x + i * 14, y, 14, 10 + i * 8); g.fillStyle(0x000000, 0.2); g.fillRect(x + i * 14, y + 6 + i * 8, 14, 4); }
  }
  /** The floating door from his room at (x, y) (its bottom), `open` 0..1, bobbing with t. */
  loDoor(g, x, y, open, t, a = 1) {
    const b = Math.sin(t * 0.05) * 3;
    g.fillStyle(0x1a0a10, a); g.fillRect(x - 18, y - 66 + b, 36, 66);
    g.fillStyle(LP.wallR, a); g.fillRect(x - 17, y - 65 + b, 34, 64);
    if (open > 0) { g.fillStyle(LP.flame2, a); g.fillRect(x - 14, y - 62 + b, 28, 60); }
    const pw = 28 * (1 - open * 0.8);
    g.fillStyle(LP.grey, a); g.fillRect(x - 14, y - 62 + b, pw, 60);
    g.fillStyle(LP.gold, a); g.fillCircle(x - 14 + pw - 4, y - 32 + b, 2);
    g.fillStyle(0x000000, 0.2 * a); g.fillEllipse(x, y + 14, 40, 6);
  }
  /** A clock face at (x, y), radius r: hour hand at `h` and minute hand at `m` (radians, 0 = up); `sag` 0..1 melts it
   *  downward (stretching, drips); `thirteen` adds a 13th numeral squeezed in at the top. */
  loClock(g, x, y, r, h, m, sag = 0, thirteen = false, a = 1) {
    const rw = r * (1 - 0.2 * sag), rh = r * (1 + 0.8 * sag), cy = y + r * 0.8 * sag;
    g.fillStyle(LP.goldD, a); g.fillEllipse(x, cy, rw * 2 + 10, rh * 2 + 10);
    g.fillStyle(LP.gold, a); g.fillEllipse(x, cy, rw * 2 + 4, rh * 2 + 4);
    g.fillStyle(0xfff4e0, a); g.fillEllipse(x, cy, rw * 2 - 4, rh * 2 - 4);
    const n = thirteen ? 13 : 12;
    for (let i = 0; i < n; i++) {
      const an = i / n * Math.PI * 2, sx = x + Math.sin(an) * rw * 0.8, sy = cy - Math.cos(an) * rh * 0.8 + sag * r * 0.4 * Math.max(0, -Math.cos(an));
      g.fillStyle(thirteen && i === 0 ? LP.red : 0x3a2a10, a); g.fillRect(sx - 2, sy - 3, 4, 6);
    }
    g.lineStyle(4, 0x1a1208, a); g.lineBetween(x, cy, x + Math.sin(h) * rw * 0.45, cy - Math.cos(h) * rh * 0.45);
    g.lineStyle(2, 0x1a1208, a); g.lineBetween(x, cy, x + Math.sin(m) * rw * 0.7, cy - Math.cos(m) * rh * 0.7); g.lineStyle(0);
    g.fillStyle(LP.goldD, a); g.fillCircle(x, cy, 4);
    if (sag > 0) for (let i = 0; i < 6; i++) {                                         // drips off its bottom edge
      const dx = x - rw * 0.7 + i * rw * 0.28, len = (8 + (i * 13) % 20) * sag * 2;
      g.fillStyle(LP.gold, a); g.fillRect(dx - 3, cy + rh - 6, 6, len); g.fillCircle(dx, cy + rh - 6 + len, 4);
    }
  }
  /** A wax candle at (x, y) (its foot), h tall, with a flame if `lit` (0..1). */
  loCandle(g, x, y, h, lit, t, i = 0) {
    g.fillStyle(LP.waxD, 1); g.fillRect(x - 4, y - h, 8, h); g.fillStyle(LP.wax, 1); g.fillRect(x - 4, y - h, 5, h);
    g.fillStyle(LP.wax, 1); g.fillEllipse(x, y, 14, 4);
    if (lit > 0) { const f = 1 + 0.2 * Math.sin(t * 0.5 + i * 2), fy = y - h - 5; g.fillStyle(LP.flame, 0.22 * lit); g.fillCircle(x, fy, 10 * f); g.fillStyle(LP.flame, lit); g.fillEllipse(x, fy, 5, 10 * f); g.fillStyle(LP.flame2, lit); g.fillEllipse(x, fy + 1, 2, 5 * f); }
  }
  /** A flame (with its glow) at (x, y), size sc, alpha a. */
  loFlame(g, x, y, sc, a, t, i = 0) {
    if (a <= 0) return;
    const f = 1 + 0.2 * Math.sin(t * 0.5 + i * 2);
    g.fillStyle(LP.flame, 0.2 * a); g.fillCircle(x, y, 12 * sc * f); g.fillStyle(LP.flame, a); g.fillEllipse(x, y, 6 * sc, 12 * sc * f); g.fillStyle(LP.flame2, a); g.fillEllipse(x, y + sc, 3 * sc, 6 * sc * f);
  }
  /** Rising Z's off something asleep at (x, y). */
  loZs(g, x, y, s, col = LP.greyL) {
    for (let i = 0; i < 3; i++) {
      const z = ((s * 0.012) + i / 3) % 1, a = Math.sin(z * Math.PI), zx = x + z * 24 + Math.sin(z * 9 + i) * 3, zy = y - z * 44, w = 5 + z * 6;
      g.lineStyle(2, col, a); g.lineBetween(zx - w / 2, zy - w / 2, zx + w / 2, zy - w / 2); g.lineBetween(zx + w / 2, zy - w / 2, zx - w / 2, zy + w / 2); g.lineBetween(zx - w / 2, zy + w / 2, zx + w / 2, zy + w / 2); g.lineStyle(0);
    }
  }
  /** The four-poster bed at (x, y) (the floor under its middle), the blanket drawn on `front` over whoever's in it. */
  loBed(back, front, x, y, w = 300) {
    back.fillStyle(0x3a1a1a, 1); back.fillRect(x - w / 2 - 8, y - 150, 10, 150); back.fillRect(x + w / 2 - 2, y - 150, 10, 150);   // the posts
    back.fillStyle(LP.wallR2, 1); back.fillRect(x - w / 2 - 8, y - 158, w + 16, 12);                                       // the canopy
    for (let i = 0; i < 8; i++) { back.fillStyle(LP.wallR, 1); back.fillTriangle(x - w / 2 + i * w / 8, y - 146, x - w / 2 + (i + 1) * w / 8, y - 146, x - w / 2 + (i + 0.5) * w / 8, y - 132); }
    back.fillStyle(0x4a2a20, 1); back.fillRect(x - w / 2 - 6, y - 96, 20, 70);                                            // headboard
    back.fillStyle(0xe8e0d8, 1); back.fillRect(x - w / 2, y - 44, w, 18);                                                   // mattress + pillow
    back.fillStyle(0xffffff, 1); back.fillEllipse(x - w / 2 + 30, y - 46, 40, 14);
    front.fillStyle(LP.wallR, 1); front.fillRect(x - w / 2 + 50, y - 46, w - 50, 22);                                     // the blanket, quilted
    for (let i = 0; i < 6; i++) { front.fillStyle(i % 2 ? LP.wallG : LP.wallR2, 1); front.fillRect(x - w / 2 + 56 + i * (w - 60) / 6, y - 42, (w - 60) / 6 - 4, 6); }
    front.fillStyle(0x2a1010, 1); front.fillRect(x - w / 2 + 50, y - 26, w - 50, 26);
  }

  // ================================================================= SOUL SUMMONER - SLEEPWALKER
  /** [0] THE BEDROOM: night, moonlight through the window, the beaten asleep in the big bed; he drifts in, eyes shut,
   *  the candle crown lighting his way. */
  shot_lo_sleep_bed(t, k, s) {
    const g = this.bg, fy = 300;
    g.fillStyle(0x140a1a, 1); g.fillRect(0, 0, W, H);
    for (let i = 0; i < 10; i++) { g.fillStyle(i % 2 ? 0x1e1024 : 0x1a0c20, 1); g.fillRect(i * 64, 0, 64, fy); }        // striped wallpaper
    g.fillStyle(0x0a0610, 1); g.fillRect(0, fy, W, H - fy);
    g.fillStyle(0x2a3a6a, 1); g.fillRect(70, 60, 90, 110); g.fillStyle(0xd8e0ff, 1); g.fillCircle(130, 92, 14); g.fillStyle(0x2a3a6a, 1); g.fillCircle(124, 88, 12);   // the window, a crescent moon
    g.fillStyle(0x0a0610, 1); g.fillRect(113, 60, 4, 110); g.fillRect(70, 113, 90, 4);
    g.fillStyle(0xd8e0ff, 0.06); g.fillPoints([{ x: 70, y: 170 }, { x: 160, y: 170 }, { x: 330, y: fy }, { x: 180, y: fy }], true);   // the moonlight on the floor
    this.loClock(g, 540, 90, 24, Math.PI * 2 * (11.8 / 12), Math.PI * 2 * (s / 180) * 0.4 - 0.4);
    this.loBed(this.mid, this.front, 340, fy, 300);
    this.posLosers([[280, fy - 40, 1.0, -Math.PI / 2, 1], [340, fy - 40, 1.0, -Math.PI / 2, 1], [400, fy - 40, 1.0, -Math.PI / 2, 1]], 0x5a4a6a);
    for (let i = 0; i < Math.min(3, this.losers.length); i++) this.loZs(this.fx, 250 + i * 60, fy - 70, s + i * 30);
    const x = W + 40 - ease(s / 140) * 210, y = fy - 4 + Math.sin(s * 0.07) * 4 - 8;   // he drifts in from the right, asleep
    this.idle(x, y, 2.4, s, true);
    this.glow(this.fx, x, y - 120, 70, LP.flame, 0.35);
    this.fx.fillStyle(LP.flame, 0.08); this.fx.fillCircle(x, y - 40, 130);
    if (s === 20) sfx('clocktick', 0.4, 0.7);
    this.vignette(this.over, 0.55);
  }
  /** [180] THE DREAM: the walls fall away - HANZ's dusk, the split moon, his leaning walls, stairs hanging upside down,
   *  the floating door - and the bed drifts in it with the beaten still asleep; candles circle him. */
  shot_lo_sleep_dream(t, k, s) {
    const g = this.bg, fall = ease(s / 50);
    this.loDusk(g, t);
    this.loWall(g, -20, 150, 30, 330, 30, [LP.wallR, LP.wallR2]);
    this.loWall(g, 510, 150, 40, 330, -26, [LP.wallG, LP.wallG2]);
    this.loStairs(g, 200, 0, 6, 0x6a3a4a);
    this.loDoor(g, 520, 210, 0.4 + 0.2 * Math.sin(s * 0.03), t);
    this.loClock(g, 150, 150, 22, s * 0.02, s * 0.05, 0.6);
    if (fall < 1) { g.fillStyle(0x140a1a, 1 - fall); g.fillRect(0, 0, W, H); }        // the bedroom falling away
    const by = 280 + Math.sin(s * 0.04) * 8, bx = 300 + Math.sin(s * 0.02) * 20;
    this.loBed(this.mid, this.front, bx, by, 240);
    this.posLosers([[bx - 50, by - 40, 0.9, -Math.PI / 2, 1], [bx, by - 40, 0.9, -Math.PI / 2, 1], [bx + 50, by - 40, 0.9, -Math.PI / 2, 1]], 0x3a1a3a);
    for (let i = 0; i < Math.min(3, this.losers.length); i++) this.loZs(this.fx, bx - 70 + i * 50, by - 64, s + i * 30, 0xffffff);
    const hx = 470, hy = 250 + Math.sin(s * 0.06) * 6;
    this.idle(hx, hy, 2.2, s, true);
    for (let i = 0; i < 6; i++) {                                                       // candles orbiting him
      const an = s * 0.03 + i / 6 * Math.PI * 2, cx = hx + Math.cos(an) * 70, cy = hy - 50 + Math.sin(an) * 20;
      this.loCandle(Math.sin(an) > 0 ? this.front : this.mid, cx, cy, 16, 1, t, i);
    }
    if (s === 0) sfx('whoosh', 0.5, 0.5);
    this.vignette(this.over, 0.4);
  }
  /** [380] THE WAX: the beaten stand in a row and turn to candles - ivory, wax running down them - and a flame is lit on
   *  each head as he raises his hands. */
  shot_lo_sleep_wax(t, k, s) {
    const g = this.bg, fy = 300;
    this.loDusk(g, t);
    g.fillStyle(0x4a2a3a, 1); g.fillRect(0, fy, W, H - fy);
    for (let i = 0; i < 12; i++) { g.fillStyle(i % 2 ? 0x5a3044 : 0x4a2a3a, 1); g.fillRect(i * 56 - ((s * 0.5) % 56), fy, 28, H - fy); }   // a checkered dream floor
    const xs = [150, 250, 350], waxen = ease(s / 70);
    const tint = waxen < 1 ? 0x3a1a3a : LP.wax;
    this.posLosers(xs.map((x) => [x, fy, 1.5, 0, 1]), tint);
    if (waxen > 0 && waxen < 1) for (const l of this.losers) if (l.s.visible) l.s.setTint(Phaser.Display.Color.GetColor(0x3a + (0xf0 - 0x3a) * waxen, 0x1a + (0xe6 - 0x1a) * waxen, 0x3a + (0xcc - 0x3a) * waxen));
    xs.slice(0, this.losers.length).forEach((x, i) => {
      if (!this.losers[i].def) return;
      const top = fy - 92;
      for (let d = 0; d < 4; d++) { const len = (10 + ((d * 17 + i * 5) % 30)) * waxen; this.front.fillStyle(LP.wax, 1); this.front.fillRect(x - 18 + d * 11, top + 10, 4, len); this.front.fillCircle(x - 16 + d * 11, top + 10 + len, 3); }
      this.front.fillStyle(LP.wax, waxen); this.front.fillEllipse(x, fy, 70, 8);
      this.front.fillStyle(0x2a1a1a, waxen); this.front.fillRect(x - 1, top - 8, 2, 8);   // a wick
      const lit = clamp((s - 80 - i * 18) / 8);
      if (s === 80 + i * 18) sfx('flame', 0.4, 1.3);
      this.loFlame(this.fx, x, top - 14, 1.3, lit, t, i);
    });
    const A = this.def.moveAnims.summon;
    if (A && s > 60) this.move('summon', Math.min(A[1] - 1, (s - 60) / 4), 520, fy, 2.4, this.def, true);
    else this.idle(520, fy, 2.4, s, true);
    this.vignette(this.over, 0.45);
  }
  /** [540] THIRTEEN: a great clock behind him with a thirteenth hour; it strikes thirteen, and he blows the candles out
   *  one by one until only his crown is lit. */
  shot_lo_sleep_thirteen(t, k, s) {
    const g = this.bg, fy = 300;
    g.fillStyle(0x140a1a, 1); g.fillRect(0, 0, W, H);
    this.loDusk(g, t, 0); g.fillStyle(0x140a1a, 0.5); g.fillRect(0, 0, W, H);
    const spin = Math.min(1, s / 50), hand = -Math.PI * 4 * (1 - spin);                  // the hands race round and land on 13
    this.loClock(g, W / 2, 140, 90, hand, hand * 3, 0, true);
    const strikes = Math.min(13, Math.max(0, Math.floor((s - 50) / 6) + 1));
    if (s >= 50 && (s - 50) % 6 === 0 && strikes <= 13) sfx('ding', 0.5, 0.5);
    if (s >= 50) this.label(0, String(strikes), 452, 150, 26, strikes === 13 ? '#ff4a4a' : '#fff4e0').setStroke('#140a1a', 6);
    g.fillStyle(0x2a1424, 1); g.fillRect(0, fy, W, H - fy);
    const out = (i) => s > 150 + i * 6, puff = (i, x, y) => { if (s === 151 + i * 6) sfx('smoke', 0.3, 1.4); if (out(i) && s < 210 + i * 6) { this.fx.fillStyle(0xd8d0e0, 0.4); this.fx.fillCircle(x + (s - 150 - i * 6) * 0.3, y - (s - 150 - i * 6), 3); } };
    const fig = [110, 200, 450, 540];                                                   // the beaten, wax figures now, their flames going out
    this.posLosers(fig.map((x) => [x, fy, 1.3, 0, 1]), LP.wax);
    fig.forEach((x, i) => {
      if (i < this.losers.length && this.losers[i].def) { this.loFlame(this.fx, x, fy - 92, 1.2, out(i) ? 0 : 1, t, i); puff(i, x, fy - 92); }
      else { this.loCandle(this.mid, x, fy, 34, out(i) ? 0 : 1, t, i); puff(i, x, fy - 40); }
    });
    const dark = clamp((s - 150) / 30);
    this.idle(W / 2, fy, 2.6, s);
    if (dark > 0) { this.over.fillStyle(0x000000, 0.75 * dark); this.over.fillRect(0, 0, W, H); this.glow(this.over, W / 2, fy - 136, 60, LP.flame, 0.5 * dark); }
    this.vignette(this.over, 0.5);
  }

  // ================================================================= LACY - MELTED HOUR
  /** A golden dusk over flat dream sands, the horizon at `hz`. */
  loGold(g, t, hz) {
    const cols = [0x4a1a3a, 0x8a3a4a, 0xd8704a, 0xf4a84a, 0xffd88a];
    cols.forEach((c, i) => { g.fillStyle(c, 1); g.fillRect(0, Math.floor(i * hz / cols.length), W, Math.ceil(hz / cols.length) + 1); });
    this.glow(g, 140, hz - 20, 90, 0xfff0a0, 0.5);
    g.fillStyle(0xfff0c0, 1); g.fillCircle(140, hz - 20, 22);
  }
  /** [0] THE TOWER: a clock tower against the golden dusk; she stands on the minute hand, the beaten sitting on the ledges
   *  below, the hands creeping. */
  shot_lo_melt_tower(t, k, s) {
    const g = this.bg, cx = 360, cy = 150, R = 90;
    this.loGold(g, t, 290);
    g.fillStyle(0x5a3a3a, 1); g.fillRect(cx - 120, cy - 130, 240, H);                    // the tower
    g.fillStyle(0x4a2a2a, 1); for (let y = cy - 120; y < H; y += 16) g.fillRect(cx - 120, y, 240, 2);
    g.fillStyle(0x3a2020, 1); g.fillTriangle(cx - 130, cy - 130, cx + 130, cy - 130, cx, cy - 220);
    const m = -Math.PI / 2 + s * 0.004;                                                  // the minute hand, almost flat - her perch
    this.loClock(g, cx, cy, R, Math.PI * 1.6, m);
    g.fillStyle(0x3a2a10, 1); g.fillRect(cx - 124, 286, 248, 8); g.fillRect(cx - 124, 236, 40, 6); g.fillRect(cx + 84, 236, 40, 6);   // the ledges
    this.posLosers([[cx - 104, 236, 0.9, 0, 1, true], [cx + 104, 236, 0.9, 0, 1, true], [cx, 286, 0.9, 0, 1, true]], 0x2a1018);
    const hx = cx + Math.sin(m) * R * 0.55, hy = cy - Math.cos(m) * R * 0.55;
    this.idle(hx, hy - 2, 1.6, s);
    if (s % 30 === 0) sfx('clocktick', 0.35, 0.9);
    this.vignette(this.over, 0.45);
  }
  /** [200] THE MELT: the clock face sags and runs, and the beaten slide down it into a pool of gold at the bottom. */
  shot_lo_melt_melt(t, k, s) {
    const g = this.bg, cx = 320, cy = 120, sag = ease(s / 140);
    this.loGold(g, t, 300);
    this.loClock(g, cx, cy, 100, Math.PI * 1.6 + s * 0.01, -Math.PI / 2 - s * 0.05, sag);
    g.fillStyle(LP.goldD, 1); g.fillEllipse(cx, 330, 360, 50); g.fillStyle(LP.gold, 1); g.fillEllipse(cx, 326, 340, 40);   // the pool
    g.fillStyle(LP.goldL, 0.6); g.fillEllipse(cx - 60, 320, 120, 8);
    for (let i = 0; i < 3; i++) { const r = ((s * 0.9 + i * 22) % 60) / 60; this.fx.lineStyle(1, LP.goldL, 1 - r); this.fx.strokeEllipse(cx, 326, 40 + r * 300, 6 + r * 32); } this.fx.lineStyle(0);
    const slide = (i) => ease((s - 20 - i * 18) / 110);
    this.posLosers([0, 1, 2].map((i) => [cx - 70 + i * 70, 120 + slide(i) * 200, 1.1, slide(i) * (i - 1) * 0.6 + Math.sin(s * 0.1 + i) * 0.1, 1 - clamp((slide(i) - 0.9) * 10) * 0.6]), 0x3a1a10);
    this.idle(530, 300, 2.2, s, true);
    if (s === 40) sfx('geyser', 0.4, 0.6);
    if (s === 150) sfx('ding', 0.4, 0.5);
    this.vignette(this.over, 0.45);
  }
  /** [380] THE DESERT: a dream plain at dusk, a dead tree and a stone ledge with melted watches draped over them - and the
   *  beaten draped beside them, limp as melted clocks. She walks among them. */
  shot_lo_melt_desert(t, k, s) {
    const g = this.bg, hz = 220;
    this.loGold(g, t, hz);
    g.fillStyle(0xc89058, 1); g.fillRect(0, hz, W, H - hz); g.fillStyle(0xa87040, 1); for (let i = 0; i < 6; i++) g.fillRect(0, hz + 10 + i * i * 4, W, 1);
    g.fillStyle(0x7a4a3a, 1); g.fillTriangle(420, hz, 520, hz - 50, 640, hz); g.fillTriangle(560, hz, 620, hz - 70, 660, hz);   // far cliffs
    g.fillStyle(0x3a2418, 1); g.fillRect(96, 140, 8, 160); g.lineStyle(5, 0x3a2418, 1); g.lineBetween(100, 160, 170, 130); g.lineBetween(100, 190, 50, 170); g.lineStyle(0);   // the dead tree
    g.fillStyle(0x8a6a50, 1); g.fillRect(400, 262, 150, 40); g.fillStyle(0x6a4a38, 1); g.fillRect(400, 296, 150, 6);          // the stone ledge
    const drape = (x, y, w) => { g.fillStyle(LP.goldD, 1); g.fillEllipse(x, y, w, 20); g.fillStyle(LP.gold, 1); g.fillEllipse(x, y - 2, w - 6, 16); g.fillStyle(0xfff4e0, 1); g.fillEllipse(x, y - 2, w - 14, 10); g.fillStyle(LP.gold, 1); g.fillRect(x + w / 2 - 10, y, 10, 26); g.fillEllipse(x + w / 2 - 5, y + 26, 12, 10); };
    drape(160, 132, 50); drape(530, 262, 46);
    this.posLosers([[150, 150, 1.0, Math.PI / 2.4, 1], [460, 262, 1.0, Math.PI / 2, 1], [300, 304, 1.0, Math.PI / 2, 1]], 0x4a2414);
    for (const l of this.losers) if (l.s.visible) l.s.setScale(l.s.scaleX, l.s.scaleX * 0.6);   // limp, sagging
    const x = -40 + ease(s / 120) * 300;
    if (s < 120) this.bchStrip('run', s / 6, x, 312, 2.0); else this.idle(x, 312, 2.0, s);
    for (let i = 0; i < 12; i++) { const sp = this.spots[i + 20]; this.fx.fillStyle(0xfff0c0, 0.4); this.fx.fillRect((sp[0] * W + s * 0.4) % W, hz + sp[1] * 120, 2, 1); }   // drifting dust
    this.vignette(this.over, 0.45);
  }
  /** [540] THE WATCH: a gold pocket watch fills the screen; in its dial the beaten stand tiny as the hands stop - and its
   *  lid swings shut with a click. She stands in front of it. */
  shot_lo_melt_watch(t, k, s) {
    const g = this.bg, cx = W / 2, cy = 150, R = 130;
    g.fillStyle(0x1a0a10, 1); g.fillRect(0, 0, W, H); this.glow(g, cx, cy, 220, LP.gold, 0.3);
    const stop = clamp(s / 60), m = -Math.PI / 2 + (1 - stop) * s * 0.2;
    this.loClock(g, cx, cy, R, Math.PI * 1.6, m);
    this.posLosers([[cx - 50, cy + 60, 0.7, 0, 1], [cx, cy + 66, 0.7, 0, 1], [cx + 50, cy + 60, 0.7, 0, 1]], 0x3a2010);
    const shut = ease((s - 80) / 30);                                                    // the lid
    if (shut > 0) {
      const w = (R + 6) * 2 * shut;
      this.front.fillStyle(LP.goldD, 1); this.front.fillEllipse(cx - R - 6 + w / 2, cy, w, (R + 6) * 2);
      this.front.fillStyle(LP.gold, 1); this.front.fillEllipse(cx - R - 6 + w / 2, cy, Math.max(0, w - 10), R * 2 - 4);
      if (shut > 0.6) for (let i = 0; i < 3; i++) { this.front.lineStyle(2, LP.goldL, 0.6); this.front.strokeEllipse(cx, cy, (R - 20 - i * 26) * 2, (R - 20 - i * 26) * 2); } this.front.lineStyle(0);
    }
    if (s === 110) { sfx('clang', 0.6, 1.6); this.cameras.main.shake(100, 0.006); }
    if (s % 20 === 0 && s < 60) sfx('clocktick', 0.4, 1);
    this.idle(cx + 190, 340, 2.4, s, true);
    this.vignette(this.over, 0.5);
  }

  // ================================================================= GNASH - TWO-FACED
  /** The room split down the middle - red on the left, grey on the right, a counter along the bottom. */
  loSplitRoom(g, t, fy = 280) {
    g.fillStyle(LP.wallR2, 1); g.fillRect(0, 0, W / 2, fy); g.fillStyle(LP.wallG2, 1); g.fillRect(W / 2, 0, W / 2, fy);
    for (let i = 0; i < 5; i++) { g.fillStyle(LP.wallR, 1); g.fillRect(i * 64 + 16, 0, 24, fy); g.fillStyle(LP.wallG, 1); g.fillRect(W / 2 + i * 64 + 16, 0, 24, fy); }
    g.fillStyle(0x000000, 1); g.fillRect(W / 2 - 1, 0, 2, fy);
    g.fillStyle(0x1a0a0c, 1); g.fillRect(0, fy, W, H - fy);
    this.glow(g, 140, 50, 80, LP.redL, 0.2); this.glow(g, 500, 50, 80, LP.greyL, 0.2);
  }
  /** The coin at (x, y): red on one face, grey on the other; `spin` turns it (cos of it = how wide it looks). */
  loCoin(g, x, y, r, spin, a = 1) {
    const c = Math.cos(spin), face = c >= 0 ? LP.red : LP.grey, rim = c >= 0 ? LP.redL : LP.greyL, w = Math.max(2, Math.abs(c) * r * 2);
    g.fillStyle(0x0a0608, a); g.fillEllipse(x + 2, y + 2, w + 2, r * 2 + 2);
    g.fillStyle(rim, a); g.fillEllipse(x, y, w + 2, r * 2 + 2); g.fillStyle(face, a); g.fillEllipse(x, y, w - 4, r * 2 - 4);
    if (Math.abs(c) > 0.4) { g.fillStyle(0x0a0608, a); g.fillRect(x - w * 0.15, y - r * 0.3, w * 0.12, r * 0.2); g.fillRect(x + w * 0.05, y - r * 0.3, w * 0.12, r * 0.2); }   // a face's eyes
  }
  /** [0] THE TOSS: the split room, the beaten in a row behind the counter, and he flips the coin high. */
  shot_lo_two_toss(t, k, s) {
    const g = this.bg, fy = 280;
    this.loSplitRoom(g, t, fy);
    this.posLosers([[300, fy, 1.1, 0, 1], [380, fy, 1.1, 0, 1], [460, fy, 1.1, 0, 1]], 0x1a1014);
    this.mid.fillStyle(0x3a1a1a, 1); this.mid.fillRect(260, fy - 30, 260, 34); this.mid.fillStyle(0x5a2a2a, 1); this.mid.fillRect(260, fy - 34, 260, 6);   // the counter
    this.idle(150, 330, 2.4, s);
    const up = s - 40;
    if (up < 0) this.loCoin(this.fx, 196, 236, 8, 0);
    else { const q = Math.min(1, up / 120), y = 236 - Math.sin(q * Math.PI) * 150; this.loCoin(this.fx, 196 + q * 124, y, 10, up * 0.5); }
    if (s === 40) sfx('shing', 0.6, 1.4);
    this.vignette(this.over, 0.5);
  }
  /** [180] HEADS: the coin lands red side up in close-up - HEADS. - the room goes red and the axe comes round on the
   *  beaten. */
  shot_lo_two_heads(t, k, s) {
    const g = this.bg, fy = 280;
    if (s < 60) {                                                                        // the coin, close, wobbling to a stop
      g.fillStyle(0x140a0c, 1); g.fillRect(0, 0, W, H);
      this.glow(g, W / 2, 170, 140, LP.redL, 0.2 * clamp(s / 30));
      const wob = Math.max(0, 1 - s / 40), sp = Math.sin(s * (0.6 - wob * 0.3)) * wob * 1.4;
      this.loCoin(this.fx, W / 2, 170, 70, sp);
      if (s === 2) sfx('clang', 0.4, 1.8);
      if (s >= 40) this.label(0, 'HEADS.', W / 2 - 70, 270, 24, '#ff4a4a').setStroke('#140a0c', 6);
      this.hideLosers(); this.hero.setVisible(false);
      return;
    }
    const f = s - 60;
    this.loSplitRoom(g, t, fy);
    g.fillStyle(LP.red, 0.45 * clamp(f / 10)); g.fillRect(0, 0, W, H);                   // the whole room goes red
    const fling = (i) => clamp((f - 34 - i * 4) / 30);
    this.posLosers([0, 1, 2].map((i) => [360 + i * 80 + fling(i) * (120 + i * 40), fy - fling(i) * 160 * Math.sin(fling(i) * 2.4), 1.1, fling(i) * 8 * (i % 2 ? 1 : -1), 1]), 0x2a0608);
    const A = this.def.moveAnims.fsmash;
    if (A && f > 10) this.move('fsmash', Math.min(A[1] - 1, (f - 10) / 3), 240, 330, 2.4); else this.idle(240, 330, 2.4, f);
    if (f === 34) { sfx('bighit', 0.9, 0.7); sfx('laugh', 0.5, 0.7); this.cameras.main.shake(160, 0.01); }
    this.vignette(this.over, 0.55);
  }
  /** [340] THE SPLIT: the screen is cut down the middle - on the left, red $@L laughing with the axe raised; on the
   *  right, the same frame in grey, HANZ hanging his head. HEADS / TAILS over each. */
  shot_lo_two_split(t, k, s) {
    const g = this.bg, open = ease(s / 24), half = W / 2;
    g.fillStyle(0x2a0608, 1); g.fillRect(0, 0, half, H); g.fillStyle(0x1a1a20, 1); g.fillRect(half, 0, half, H);
    for (let i = 0; i < 8; i++) { g.fillStyle(LP.red, 0.18); g.fillRect(0, i * 48 + ((s * 1.5) % 48), half, 20); g.fillStyle(LP.grey, 0.1); g.fillRect(half, i * 48 - ((s * 0.5) % 48), half, 20); }   // rising red, sinking grey
    const A = this.def.moveAnims.usmash, i = A ? Math.min(A[1] - 1, 6 + Math.sin(s * 0.1) * 2) : 0;
    if (A) this.move('usmash', i, half / 2 + 20, 340, 2.2); else this.idle(half / 2, 340, 2.2, s);
    this.hero.setTint(0xff9a9a);
    const h = this.hero;                                                                 // his other half: the same frame, grey, bowed
    this.hero2.setTexture(h.texture.key, h.frame.name).setOrigin(h.originX, h.originY).setPosition(half + half / 2 - 20, 346).setScale(2.2, 2.2 * 0.94)
      .setFlipX(!h.flipX).setRotation(0.12).setAlpha(1).setTint(0x8a8a9a).setTintMode(Phaser.TintModes.MULTIPLY).setVisible(true);
    this.posLosers([[half - 8, 330, 0.7, -0.4, 1, true], [half + 8, 330, 0.7, 0.4, 1, true], [half, 300, 0.6, 0, 1, true]], 0x000000);
    this.front.fillStyle(0x000000, 1); this.front.fillRect(half - 2 * open, 0, 4 * open, H);   // the cut
    for (let y = 0; y < H; y += 24) { this.front.fillStyle(0xffffff, 0.6 * open); this.front.fillRect(half - 1, y + ((s * 3) % 24), 2, 8); }
    this.label(0, 'HEADS', 60, 30, 18, '#ff4a4a').setStroke('#140a0c', 5);
    this.label(1, 'TAILS', half + 160, 30, 18, '#c8c8d4').setStroke('#140a0c', 5);
    if (s % 40 === 10) sfx('laugh', 0.35, 0.8 + (s % 80 ? 0 : 0.1));
    if (s === 0) sfx('glass', 0.5, 0.7);
    this.vignette(this.over, 0.5);
  }
  /** [520] ON ITS EDGE: back in the split room, the coin lands on the counter on its edge and stays there; the halves
   *  of the room flicker; the beaten lie dazed; he leans on the axe. */
  shot_lo_two_edge(t, k, s) {
    const g = this.bg, fy = 280;
    this.loSplitRoom(g, t, fy);
    if ((s >> 3) % 5 === 0) { g.fillStyle((s >> 4) % 2 ? LP.red : LP.grey, 0.25); g.fillRect(0, 0, W, fy); }   // the halves flicker
    this.mid.fillStyle(0x3a1a1a, 1); this.mid.fillRect(260, fy - 30, 260, 34); this.mid.fillStyle(0x5a2a2a, 1); this.mid.fillRect(260, fy - 34, 260, 6);
    const land = clamp(s / 40), cy = fy - 34 - 10 - (1 - land) * 200, spin = land < 1 ? s * 0.6 : Math.PI / 2;
    this.loCoin(this.fx, 390, cy, 10, spin);
    if (s === 40) { sfx('clang', 0.5, 2.0); sfx('ding', 0.3, 1.6); }
    if (s > 46) this.label(0, '...EDGE.', 336, 196, 10, '#ffffff').setStroke('#140a0c', 4);
    this.posLosers([[290, fy + 46, 1.0, Math.PI / 2, 1], [420, fy + 46, 1.0, -Math.PI / 2, 1], [540, fy + 46, 1.0, Math.PI / 2, 1]], 0x3a2a34);
    for (const l of this.losers) {                                                       // little red X eyes over the dazed
      if (!l.s.visible) continue;
      const x = l.s.x, y = l.s.y - 14 + Math.sin(s * 0.2 + x) * 2;
      this.fx.lineStyle(2, LP.redL, 0.8); this.fx.lineBetween(x - 4, y - 4, x + 4, y + 4); this.fx.lineBetween(x + 4, y - 4, x - 4, y + 4); this.fx.lineStyle(0);
    }
    this.idle(140, 330, 2.4, s);
    this.vignette(this.over, 0.5);
  }
}

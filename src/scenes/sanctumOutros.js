// The win cutscenes of LUMEN and VITRAIL - each fighter's own (mixed into WinScene like encoreOutros.js; the entries are
// keyed by fighter id and spread into SKIN_CUTS in winSkins.js, so every costume without its own outro plays them too).
// Both are children of the Starfall and the Sky Sanctum, so both are about the star coming back together.
//   lumen    THE LAST STAR - a violet night over two hills, her floating on one, the beaten on the other; she lifts her
//            staff and the stars come down and join up into a constellation round each of the beaten, their names
//            written under them; close on her as starlight fills her eyes; she brings the staff down and the stars fall
//            on them in a STARFALL; on the hill only stars are left, and a new purple star opens over her (music:
//            outro_lumen)
//   vitrail  THE ROSE WINDOW - the ruined chapel of the Sky Sanctum, its great rose window empty but for the lead; he
//            kneels at VESPERS while the beaten stand in the doorway; he rises and shards of glass lift off the floor and
//            fly up into the window, a quarter at a time - fire, ice, lightning, void; close on his mask in the
//            coloured light; the window blazes and four beams fall on the beaten, who turn to stained glass and
//            shatter (music: outro_vitrail)
import { VIEW_W, VIEW_H } from '../config.js';
import { sfx } from '../audio/sfx.js';

const W = VIEW_W, H = VIEW_H;
const ease = (k) => { k = Math.max(0, Math.min(1, k)); return k * k * (3 - 2 * k); };
const clamp = (v) => Math.max(0, Math.min(1, v));
// LUMEN's night (violet, star white, her heart-shard's purple) and VITRAIL's chapel (stone, lead, and his four elements)
const SP = { night: 0x05021a, dusk: 0x2a1050, hill: 0x0c0822, rim: 0x6a4ab0, star: 0xfff6ff, violet: 0xb48aff, purple: 0x9a4aff,
  stone: 0x2a2632, stoneL: 0x4a4458, stoneD: 0x141018, lead: 0x0a080c, gold: 0xe8c060,
  fire: 0xff6a2a, ice: 0x6ad8ff, bolt: 0xffe04a, void: 0x9a4aff };
const ELS = [SP.fire, SP.ice, SP.bolt, SP.void];

export const SANCTUM_CUTS = {
  lumen: { fn: 'sc_lm', len: 600, card: 470, name: 'LUMEN', sub: 'THE LAST STAR', line: 'MAKE A WISH.', music: 'bgm_outro_lumen',
    color: '#d8c0ff', stroke: '#14062a', shots: [[0, 'night'], [140, 'chart'], [290, 'eyes'], [360, 'fall']] },
  vitrail: { fn: 'sc_vr', len: 600, card: 470, name: 'VITRAIL', sub: 'THE ROSE WINDOW', line: 'LET THE LIGHT IN.', music: 'bgm_outro_vitrail',
    color: '#ffe8a0', stroke: '#1a0a14', shots: [[0, 'vespers'], [130, 'panes'], [300, 'light'], [380, 'judgment']] },
};

// each beaten fighter's constellation: star points round their silhouette (as fractions of a 64-px body: x left-right,
// y feet = 0 up to head = 1) and the lines between them
const CONST = { pts: [[0, 1], [-0.28, 0.72], [0.28, 0.72], [0, 0.55], [-0.36, 0.42], [0.36, 0.46], [-0.18, 0.02], [0.2, 0.02]],
  links: [[0, 3], [1, 3], [2, 3], [1, 4], [2, 5], [3, 6], [3, 7]] };

/** The shots (WinScene methods shot_sc_<who>_<name>(t, k, s)) and the sets they happen on. */
export class SanctumShots {
  // ================================================================ LUMEN - THE LAST STAR
  /** A four-pointed sparkle at (x, y), `r` px, in `col`. */
  scStar(g, x, y, r, col, a = 1) {
    g.fillStyle(col, a);
    g.fillTriangle(x - r, y, x + r, y, x, y - r * 0.22); g.fillTriangle(x - r, y, x + r, y, x, y + r * 0.22);
    g.fillTriangle(x, y - r, x, y + r, x - r * 0.22, y); g.fillTriangle(x, y - r, x, y + r, x + r * 0.22, y);
    g.fillStyle(0xffffff, a); g.fillCircle(x, y, Math.max(1, r * 0.22));
  }
  /** The violet night: banded sky, a band of nebula, twinkling stars (`dim` 0..1 dims them - they're coming down), her hill
   *  on the left and the beaten's hill on the right, both rimmed in starlight. */
  scNight(t, dim = 0) {
    const g = this.bg;
    this.sky(g, SP.night, SP.dusk, 12);
    for (let i = 0; i < 9; i++) this.glow(g, 60 + i * 70, 90 + Math.sin(i * 1.7) * 30, 70, i % 2 ? 0x5a2a9a : 0x3a1a7a, 0.18);   // the nebula band
    for (let i = 0; i < 90; i++) {
      const x = (i * 97.3) % W, y = (i * 53.7) % 250, tw = 0.5 + 0.5 * Math.sin(t * 0.08 + i * 1.3);
      g.fillStyle(i % 7 ? SP.star : SP.violet, (0.35 + 0.55 * tw) * (1 - dim)); g.fillRect(x, y, i % 9 ? 1 : 2, i % 9 ? 1 : 2);
    }
    const hill = (x0, x1, top) => {                                                       // a rounded hill, rimmed
      const pts = []; for (let i = 0; i <= 20; i++) { const u = i / 20; pts.push({ x: x0 + (x1 - x0) * u, y: top + (1 - Math.sin(u * Math.PI)) * 60 }); }
      pts.push({ x: x1, y: H }, { x: x0, y: H }); g.fillStyle(SP.hill, 1); g.fillPoints(pts, true);
      g.lineStyle(2, SP.rim, 0.7); for (let i = 0; i < 20; i++) g.lineBetween(pts[i].x, pts[i].y, pts[i + 1].x, pts[i + 1].y); g.lineStyle(0);
    };
    hill(330, 720, 292); hill(-80, 340, 290);
  }
  /** One beaten fighter's constellation, standing at (x, feet y) `h` px tall: `p` 0..1 how many stars are lit, `l` 0..1
   *  how far the lines have drawn; their name under it once lit. */
  scConstellation(g, x, y, h, p, l, a = 1, name, i) {
    const pts = CONST.pts.map(([fx, fy]) => [x + fx * h * 0.6, y - fy * h]);
    CONST.links.forEach(([u, v], j) => {
      const q = clamp(l * CONST.links.length - j); if (q <= 0) return;
      const [ax, ay] = pts[u], [bx, by] = pts[v];
      g.lineStyle(1, SP.violet, 0.7 * a); g.lineBetween(ax, ay, ax + (bx - ax) * q, ay + (by - ay) * q);
    });
    g.lineStyle(0);
    pts.forEach(([px, py], j) => { if (p * pts.length > j) this.scStar(g, px, py, 3 + (j === 0 ? 2 : 0), SP.star, a); });
    if (name && l >= 1) this.label(4 + i, name, x, y + 12, 8, '#d8c0ff').setOrigin(0.5, 0).setAlpha(a).setStroke('#14062a', 3);
  }
  /** [0] THE NIGHT: her on her hill, floating, the beaten on theirs; a shooting star or two. */
  shot_sc_lm_night(t, k, s) {
    this.scNight(t);
    this.idle(170, 292 + Math.sin(t * 0.06) * 3, 2.6, s);
    this.posLosers([[450, 300, 2.0, 0, 1], [520, 296, 2.0, 0, 1], [590, 302, 2.0, 0, 1]], 0x04020c);
    for (const [at, y] of [[30, 60], [95, 110]]) {                                       // shooting stars
      const q = clamp((s - at) / 22); if (q <= 0 || q >= 1) continue;
      const x = 640 - q * 500; this.fx.lineStyle(2, SP.star, 1 - q); this.fx.lineBetween(x, y + q * 80, x + 40, y + q * 80 - 10); this.fx.lineStyle(0);
      if (s === at) sfx('ding', 0.25, 2.2);
    }
    if (s === 0) sfx('rumble', 0.25, 1.4);
    this.vignette(this.over, 0.5);
  }
  /** [140] THE CHART: she lifts her staff (her up special's frames) and the stars come down in streaks and join up round
   *  each of the beaten - a constellation of them with their name under it. */
  shot_sc_lm_chart(t, k, s) {
    this.scNight(t, clamp(s / 60) * 0.6);
    const U = this.def.moveAnims.upb;
    if (s < 20) this.idle(170, 292, 2.6, s); else this.move('upb', Math.min(U[1] - 1, 4 + (s - 20) / 6), 170, 292, 2.6);
    this.glow(this.fx, 200, 150, 30 + Math.sin(t * 0.2) * 4, SP.purple, clamp((s - 20) / 20) * 0.5);
    const xs = [450, 520, 590];
    this.posLosers(xs.map((x, i) => [x, [300, 296, 302][i], 2.0, 0, 1 - clamp((s - 40 - i * 30) / 40) * 0.75]), 0x04020c);
    this.losers.forEach((L, i) => {
      if (!L.def) return;
      const at = 30 + i * 30, p = clamp((s - at) / 30), l = clamp((s - at - 30) / 30);
      for (let j = 0; j < 5; j++) {                                                     // the stars streaking down to them
        const q = clamp((s - at - j * 5) / 14); if (q <= 0 || q >= 1) continue;
        const sx = xs[i] - 120 + j * 60, sy = -10, ex = xs[i] + (j - 2) * 10, ey = 220;
        this.fx.lineStyle(1, SP.star, 0.9); this.fx.lineBetween(sx + (ex - sx) * q, sy + (ey - sy) * q, sx + (ex - sx) * (q - 0.2), sy + (ey - sy) * (q - 0.2)); this.fx.lineStyle(0);
      }
      this.scConstellation(this.fx, xs[i], [300, 296, 302][i], 140, p, l, 1, L.name, i);
      if (s === at) sfx('ding', 0.35, 1.4 + i * 0.25);
      if (s === at + 60) sfx('shing', 0.3, 1.6 + i * 0.2);
    });
    this.vignette(this.over, 0.45);
  }
  /** [290] HER EYES: close on her face; the night is in her eyes, stars wheeling round her. */
  shot_sc_lm_eyes(t, k, s) {
    const g = this.bg;
    this.sky(g, 0x05021a, 0x1a0838, 8);
    this.glow(g, 320, 170, 200, SP.purple, 0.3);
    for (let i = 0; i < 24; i++) { const a = s * 0.015 + i * 0.26, r = 110 + (i % 4) * 22; this.scStar(this.fx, 320 + Math.cos(a) * r, 170 + Math.sin(a) * r * 0.6, 2 + (i % 3), i % 3 ? SP.star : SP.violet, 0.8); }
    this.closeUp(320, 170, 6, s);
    if (s === 10) sfx('limitready', 0.5, 1.1);
    this.hideLosers();
    this.vignette(this.over, 0.5);
  }
  /** [360] STARFALL: she brings the staff down and the constellations fall on the beaten as a rain of stars - a flash -
   *  and only stars are left on their hill; a new purple star opens over her as she rises. */
  shot_sc_lm_fall(t, k, s) {
    const HIT = 34;
    this.scNight(t, s < HIT ? 0.6 : 0.6 * (1 - clamp((s - HIT) / 60)));
    const L = this.def.moveAnims.limit;
    if (s < 60) this.move('limit', Math.min(L[1] - 1, 20 + s / 2), 170, 292, 2.6);
    else this.idle(170, 292 - ease((s - 60) / 80) * 30, 2.6, s);
    const xs = [450, 520, 590];
    for (let i = 0; i < 40; i++) {                                                         // the stars falling on them
      const q = clamp((s - (i % 10) * 2) / 26); if (q <= 0 || q >= 1) continue;
      const tx = xs[i % 3] + ((i * 13) % 40) - 20, sx = tx - 80 + (i % 5) * 10, y = -20 + q * 320;
      this.fx.lineStyle(2, i % 4 ? SP.star : SP.violet, 1); this.fx.lineBetween(sx + (tx - sx) * q, y, sx + (tx - sx) * q - 12, y - 30); this.fx.lineStyle(0);
      this.scStar(this.fx, sx + (tx - sx) * q, y, 4, SP.star, 1);
    }
    if (s < HIT) {
      this.posLosers(xs.map((x, i) => [x, [300, 296, 302][i], 2.0, 0, 0.25]), 0x04020c);
      this.losers.forEach((Lr, i) => { if (Lr.def) this.scConstellation(this.fx, xs[i], [300, 296, 302][i], 140, 1, 1, 1, Lr.name, i); });
    } else {
      this.hideLosers();
      this.losers.forEach((Lr, i) => {                                                      // a heap of fallen stars where each stood
        if (!Lr.def) return;
        for (let j = 0; j < 7; j++) this.scStar(this.fx, xs[i] - 18 + j * 6, [300, 296, 302][i] - 2 - (j % 3) * 3, 2 + (j % 2), j % 3 ? SP.star : SP.violet, 0.6 + 0.4 * Math.sin(t * 0.2 + j));
      });
    }
    if (s === HIT) { sfx('bighit', 0.8, 0.7); sfx('limit', 0.5, 1.2); this.flash = 6; this.cameras.main.shake(180, 0.01); }
    const ns = clamp((s - 70) / 40);                                                        // the new star, opening over her
    if (ns > 0) { this.glow(this.fx, 200, 70, 50 * ns, SP.purple, 0.5); this.scStar(this.fx, 200, 70, 16 * ease(ns) + Math.sin(t * 0.15) * 2, 0xe8d8ff, 1); }
    if (s === 70) sfx('shing', 0.5, 0.9);
    this.vignette(this.over, 0.45);
  }

  // ================================================================ VITRAIL - THE ROSE WINDOW
  /** The ruined chapel: stone walls and columns, the doorway on the right, the floor at `floor`; the great rose window
   *  centred at (320, 110) with each quarter filled `fill[q]` 0..1 (and `blaze` 0..1 lighting the whole of it up). */
  scChapel(t, floor, fill = [0, 0, 0, 0], blaze = 0) {
    const g = this.bg, cx = 320, cy = 126, R = 80;
    g.fillStyle(SP.stoneD, 1); g.fillRect(0, 0, W, H);
    for (let y = 0; y < floor; y += 14) for (let x = (y / 14) % 2 * 18; x < W; x += 36) { g.fillStyle(((x + y) / 18) % 3 ? SP.stone : 0x221e2a, 1); g.fillRect(x + 1, y + 1, 34, 12); }
    for (const x of [96, 544]) { g.fillStyle(SP.stoneL, 1); g.fillRect(x - 16, 0, 32, floor); g.fillStyle(SP.stone, 1); g.fillRect(x + 6, 0, 10, floor); }   // columns
    g.fillStyle(0x020104, 1); g.fillRect(588, floor - 150, 52, 150);                        // the doorway, dark
    g.fillStyle(SP.stoneL, 1); g.fillRect(584, floor - 156, 6, 156);
    g.fillStyle(0x0c0a10, 1); g.fillCircle(cx, cy, R + 10); g.fillStyle(SP.stoneL, 1); g.fillCircle(cx, cy, R + 6); g.fillStyle(0x08060c, 1); g.fillCircle(cx, cy, R);
    for (let q = 0; q < 4; q++) {                                                           // the four quarters' panes, filled in rings
      const a0 = -Math.PI / 2 + q * Math.PI / 2, f = Math.max(fill[q], blaze);
      for (let ring = 0; ring < 4; ring++) for (let j = 0; j < 5; j++) {
        if ((ring * 5 + j) / 20 >= f) continue;
        const r0 = 16 + ring * 17, r1 = r0 + 16, b0 = a0 + j * Math.PI / 10, b1 = b0 + Math.PI / 10;
        const c = ELS[q], light = 0.55 + 0.35 * ((ring + j) % 2) + 0.1 * Math.sin(t * 0.1 + ring + j);
        g.fillStyle(c, Math.min(1, light + blaze * 0.4));
        g.fillPoints([{ x: cx + Math.cos(b0) * r0, y: cy + Math.sin(b0) * r0 }, { x: cx + Math.cos(b0) * r1, y: cy + Math.sin(b0) * r1 },
          { x: cx + Math.cos(b1) * r1, y: cy + Math.sin(b1) * r1 }, { x: cx + Math.cos(b1) * r0, y: cy + Math.sin(b1) * r0 }], true);
      }
    }
    g.lineStyle(3, SP.lead, 1);                                                             // the lead
    for (let ring = 1; ring <= 5; ring++) g.strokeCircle(cx, cy, Math.min(R, ring * 17 - 1));
    for (let j = 0; j < 20; j++) { const a = j * Math.PI / 10; g.lineBetween(cx + Math.cos(a) * 16, cy + Math.sin(a) * 16, cx + Math.cos(a) * R, cy + Math.sin(a) * R); }
    g.lineStyle(0); g.fillStyle(SP.gold, 1); g.fillCircle(cx, cy, 12); g.fillStyle(0xfff6d0, 0.6 + 0.4 * blaze); g.fillCircle(cx, cy, 7);
    g.fillStyle(0x1a1620, 1); g.fillRect(0, floor, W, H - floor); g.fillStyle(SP.stoneL, 1); g.fillRect(0, floor, W, 2);
    for (let x = 0; x < W; x += 48) { g.fillStyle(0x0e0c12, 1); g.fillRect(x, floor + 2, 1, H - floor); }
    const lit = fill.reduce((a, b) => a + b, 0) / 4 + blaze;                               // the window's coloured light on the floor
    for (let q = 0; q < 4; q++) if (fill[q] > 0 || blaze > 0) {
      const x = cx - 90 + q * 60, a = 0.06 * Math.max(fill[q], blaze) + 0.08 * blaze;
      this.mid.fillStyle(ELS[q], a); this.mid.fillTriangle(cx + (q - 1.5) * 30, cy + 40, x - 20, floor + 30, x + 40, floor + 30);
    }
    if (lit > 0) this.glow(this.mid, cx, floor + 10, 160, 0xfff0c8, 0.06 * Math.min(1, lit));
  }
  /** A shard of coloured glass at (x, y), size `r`, turned `a`. */
  scShard(g, x, y, r, a, col, alpha = 1) {
    g.fillStyle(col, alpha);
    g.fillTriangle(x + Math.cos(a) * r, y + Math.sin(a) * r, x + Math.cos(a + 2.3) * r * 0.7, y + Math.sin(a + 2.3) * r * 0.7, x + Math.cos(a + 4.1) * r * 0.8, y + Math.sin(a + 4.1) * r * 0.8);
    g.fillStyle(0xffffff, alpha * 0.6); g.fillRect(x - 1, y - 1, 2, 1);
  }
  /** [0] VESPERS: the dark chapel, the window empty; he kneels at the centre (his taunt's frames); the beaten in the doorway. */
  shot_sc_vr_vespers(t, k, s) {
    this.scChapel(t, 300);
    const T = this.def.moveAnims.taunt;
    this.move('taunt', Math.min(T[1] - 1, 20 + (s / 4) % 10), 320, 300, 2.4);
    this.posLosers([[600, 300, 1.9, 0, 1], [622, 300, 1.9, 0, 0.9], [578, 300, 1.9, 0, 0.9]], 0x050308);
    for (let i = 0; i < 18; i++) { const sp = this.spots[i]; this.fx.fillStyle(0xd8d0e8, 0.25); this.fx.fillRect(sp[0] * W, (sp[1] * H + t * 0.3) % 300, 1, 1); }   // dust in the dark
    if (s === 0) sfx('toll', 0.4, 0.8);
    this.vignette(this.over, 0.6);
  }
  /** [130] THE PANES: he rises and lifts his hands; shards of glass lift off the floor and fly up into the window, one
   *  quarter after another - fire, ice, lightning, void. */
  shot_sc_vr_panes(t, k, s) {
    const fill = [0, 1, 2, 3].map((q) => clamp((s - 20 - q * 34) / 34));
    this.scChapel(t, 300, fill);
    const Lm = this.def.moveAnims.limit;
    this.move('limit', Math.min(Lm[1] - 1, 6 + (s / 6) % 8), 320, 300, 2.4);
    this.posLosers([[600, 300, 1.9, 0, 1], [622, 300, 1.9, 0, 0.9], [578, 300, 1.9, 0, 0.9]], 0x050308);
    for (let q = 0; q < 4; q++) for (let i = 0; i < 9; i++) {                               // shards rising from the floor to their quarter
      const p = clamp((s - 14 - q * 34 - i * 3) / 26); if (p <= 0 || p >= 1) continue;
      const sx = 120 + ((q * 9 + i) * 47) % 400, sy = 304, a = -Math.PI / 2 + q * Math.PI / 2 + Math.PI / 4;
      const tx = 320 + Math.cos(a) * (30 + (i % 4) * 14), ty = 126 + Math.sin(a) * (30 + (i % 4) * 14), e = ease(p);
      this.scShard(this.fx, sx + (tx - sx) * e, sy + (ty - sy) * e - Math.sin(p * Math.PI) * 40, 4, t * 0.3 + i, ELS[q]);
    }
    for (let q = 0; q < 4; q++) if (s === 20 + q * 34) sfx('glass', 0.5, 0.8 + q * 0.2);
    if (s === 18) sfx('summon', 0.4, 1.1);
    this.vignette(this.over, 0.55);
  }
  /** [300] THE LIGHT: close on his mask, the window's four colours sweeping across it. */
  shot_sc_vr_light(t, k, s) {
    const g = this.bg;
    g.fillStyle(0x0a0810, 1); g.fillRect(0, 0, W, H);
    this.closeUp(320, 170, 6, s);
    for (let q = 0; q < 4; q++) {                                                           // shafts of coloured light sliding over him
      const x = ((s * 2 + q * 160) % 800) - 80;
      this.front.fillStyle(ELS[q], 0.18); this.front.fillTriangle(x, -20, x + 60, -20, x - 80, H + 20); this.front.fillTriangle(x + 60, -20, x - 20, H + 20, x - 80, H + 20);
    }
    for (let i = 0; i < 16; i++) { const sp = this.spots[i]; this.fx.fillStyle(ELS[i % 4], 0.6); this.fx.fillRect(sp[0] * W, (sp[1] * H - s * 0.6 + 400) % H, 2, 2); }
    if (s === 6) sfx('limitready', 0.45, 0.9);
    this.hideLosers();
    this.vignette(this.over, 0.55);
  }
  /** [380] JUDGMENT: the window blazes; four beams fall on the beaten, who turn to stained glass in its colours, crack
   *  and shatter; he stands under the window in its light. */
  shot_sc_vr_judgment(t, k, s) {
    const BEAM = 20, BREAK = 64;
    this.scChapel(t, 300, [1, 1, 1, 1], clamp(s / BEAM));
    this.idle(320, 300, 2.4, s);
    const xs = [440, 520, 600];
    if (s < BREAK) {
      this.posLosers(xs.map((x) => [x, 300, 1.9, 0, 1]), 0x050308);
      this.losers.forEach((L, i) => { if (L.def && s >= BEAM) L.s.setTint(ELS[i % 4]).setAlpha(0.65 + 0.3 * Math.sin(t * 0.4 + i)); });   // turned to glass
      if (s >= BEAM) for (let i = 0; i < 3; i++) {                                         // the beams
        this.front.fillStyle(ELS[i], 0.35); this.front.fillTriangle(320 + (i - 1) * 24, 126, xs[i] - 26, 304, xs[i] + 26, 304);
        this.front.fillStyle(0xffffff, 0.2); this.front.fillTriangle(320 + (i - 1) * 24, 126, xs[i] - 8, 304, xs[i] + 8, 304);
      }
      if (s > BREAK - 18) this.losers.forEach((L, i) => {                                  // cracks running through them
        if (!L.def) return; const q = (s - BREAK + 18) / 18;
        this.front.lineStyle(1, 0xffffff, 0.9); this.front.lineBetween(xs[i] - 10, 300 - 100 * q, xs[i] + 6, 300 - 60 * q); this.front.lineBetween(xs[i] + 6, 300 - 60 * q, xs[i] - 4, 300 - 20 * q); this.front.lineStyle(0);
      });
    } else {
      this.hideLosers();
      this.losers.forEach((L, i) => {                                                      // the shards flying, falling, tinkling to the floor
        if (!L.def) return;
        for (let j = 0; j < 22; j++) {
          const f = s - BREAK, a = -Math.PI / 2 + (j - 11) * 0.22, v = 2 + (j % 5);
          const x = xs[i] + Math.cos(a) * v * f * 0.8, y = Math.min(304, 250 + Math.sin(a) * v * f + f * f * 0.08);
          this.scShard(this.fx, x, y, 3 + (j % 3), t * 0.2 + j, ELS[(i + j) % 4], y >= 304 ? 0.7 : 1);
        }
      });
    }
    if (s === BEAM) { sfx('limit', 0.5, 1.4); sfx('shing', 0.5, 0.8); }
    if (s === BREAK) { sfx('glass', 1, 0.7); sfx('glass', 0.8, 1.3); sfx('bighit', 0.6, 0.9); this.flash = 5; this.cameras.main.shake(160, 0.01); }
    this.vignette(this.over, 0.5);
  }
}

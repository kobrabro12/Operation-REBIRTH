// STORY MODE's atmosphere (StoryAtmos's methods are copied onto StoryScene at the bottom of StoryScene.js; a name clash
// throws): stepping into one of the wardens' lands changes the whole screen - a colour wash over the map, a vignette,
// its own weather drifting across the screen, its own music and its name across the middle the first moment you
// arrive. THE SOFT HOURS (BONUS, behind NO MAN'S LAND): a pastel dream - pink wash, white edges, bubbles, a huge calm eye
// that opens in the sky now and then and the colours going soft and slow. VIDEO GAME LAND (BONUS): a sunny wash, coins and pixel stars, the 8-bit kingdom's tune. NO MAN'S LAND (the BONUS land): a sickly yellow, and the screen glitches and now and then CRACKS. THE NIGHT PARADE: a blood-red night, cherry petals and embers, taiko. THE ROAD OF MARIGOLDS: a marigold dusk, petals and candle sparks, papel picado swaying across the top, DON ELMUENO's guitar. SECTOR ZERO: a sick red wash, falling code, scanlines and error windows popping up, WIPERWARE's theme. THE BLANK CANVAS: warm paper, paint
// flecks dripping, a waltz. THE BRASS FOUNDRY: amber smoke, steam rising and sparks, clockwork. Everywhere else the
// map's own theme plays and the wash fades away. Drawn on the screen camera under the card and the dock (depth 15).
import { REGIONS, nodeById } from '../data/story.js';
import { playMusic } from '../audio/music.js';
import { sfx } from '../audio/sfx.js';
import { VIEW_W, VIEW_H } from '../config.js';

// each land's look: the wash (colour, strength), the vignette's colour, its music, and what drifts across the screen
// (colours, how many at once, fall speed px/frame - negative rises, sideways drift, kind: petal / steam / drip / ember)
export const ATMOS = {
  parade: { wash: 0x5a0014, a: 0.2, edge: 0x1a0008, music: 'bgm_story_demon', bits: [{ c: [0xffb0c8, 0xff8aa8, 0xffd8e4], n: 26, vy: 0.55, vx: 0.45, kind: 'petal' }, { c: [0xff5a3a, 0xffb03a], n: 10, vy: -0.5, vx: 0.1, kind: 'ember' }] },
  canvas: { wash: 0xf0d8a8, a: 0.12, edge: 0x2a2010, music: 'bgm_story_paint', bits: [{ c: [0xff6a8a, 0x5ab8ff, 0xffd060, 0x5ad86a, 0x9a5af0], n: 18, vy: 0.4, vx: 0, kind: 'drip' }] },
  nomans: { wash: 0x7a6a18, a: 0.2, edge: 0x0c0a02, music: 'bgm_backrooms', glitch: true, bits: [{ c: [0xfff4b0, 0xe8d870], n: 16, vy: -0.15, vx: 0.05, kind: 'ember' }] },
  softhours: { wash: 0xffb0e0, a: 0.14, edge: 0xffffff, edgeA: 0.06, music: 'bgm_shop_dream', dream: true, bits: [{ c: [0xffffff, 0xffc8e6, 0x9af0e8], n: 14, vy: -0.3, vx: 0.15, kind: 'bubble' }] },
  gameland: { wash: 0x7ae0ff, a: 0.08, edge: 0x1a3a6a, music: 'bgm_kingdom', pixel: true, bits: [{ c: [0xffd23f], n: 10, vy: -0.4, vx: 0, kind: 'coin' }, { c: [0xff6a8a, 0x5ae06a, 0x5ab8ff, 0xffe85a], n: 12, vy: -0.25, vx: 0.2, kind: 'pixstar' }] },
  mictlan: { wash: 0x7a3a08, a: 0.16, edge: 0x1a0804, music: 'bgm_boss_elmueno', picado: true, bits: [{ c: [0xffa020, 0xffc040, 0xff7a1a], n: 24, vy: 0.5, vx: 0.35, kind: 'petal' }, { c: [0xffd060, 0xfff0a0], n: 10, vy: -0.4, vx: 0.05, kind: 'ember' }] },
  sector: { wash: 0x2a0606, a: 0.2, edge: 0x020802, music: 'bgm_boss_wiperware', toxic: true, bits: [{ c: [0x3aff6a, 0x8affa0], n: 22, vy: 1.6, vx: 0, kind: 'code' }, { c: [0xff2a2a], n: 8, vy: -0.3, vx: 0.1, kind: 'ember' }] },
  foundry: { wash: 0x6a3a08, a: 0.2, edge: 0x140a02, music: 'bgm_story_steam', bits: [{ c: [0xd8d8e0, 0xb8b8c4], n: 14, vy: -0.45, vx: 0.15, kind: 'steam' }, { c: [0xffd060, 0xff8a1a], n: 12, vy: -1.1, vx: 0.4, kind: 'ember' }] },
};
// how fast the wash fades in and out (share of the way per frame), how long a land's name stays on screen (frames)
const EASE = 0.035, TITLE = 150;
// NO MAN'S LAND's glitching: how often the picture tears (chance a frame), how long a crack stays on the screen and the
// gap between cracks (frames, + a random part), how many lines a crack splits into
// THE SOFT HOURS: the sky's eye - gap between its visits (frames, + a random part), how long it stays open
const EYE = { every: 360, jitter: 300, open: 200 };
const GLITCH = { tear: 0.06, crack: 110, every: 420, jitter: 420, arms: 9 };

/** The wardens' lands' atmosphere (see the top of the file). */
export class StoryAtmos {
  /** Makes the wash layer and its name card (once, in build: they belong to the screen camera). */
  makeAtmos(addText) {
    this.mood = this.add.graphics().setDepth(15);
    this.moodName = addText();
    this.moodK = 0; this.moodKey = null; this.moodBits = []; this.moodTitle = null; this.moodRegion = undefined; this.crack = null; this.crackIn = GLITCH.every; this.warpT = 0; this.skyEye = null; this.eyeIn = EYE.every;
  }

  /** Every frame: which land you're standing in, its music, the wash fading toward it, its weather, its name card. */
  atmosphere() {
    if (!this.mood) return;
    const g = this.mood, t = this.t; g.clear();
    this.drawWarp(g, t);
    const r = this.step === 'map' ? nodeById(this.sel).region : this.moodKey, A = ATMOS[r];
    if (this.step === 'map' && r !== this.moodRegion) {                      // walked over a border: change the music
      const was = this.moodRegion; this.moodRegion = r;
      playMusic(this, A ? A.music : 'bgm_story_map');
      if (A && was !== undefined) this.moodTitle = { name: REGIONS[r].name, col: REGIONS[r].glow, t: TITLE };
    }
    if (A) this.moodKey = r;
    const want = A && !this.zoomed ? 1 : 0; this.moodK += (want - this.moodK) * EASE;
    const k = this.moodK, M = ATMOS[this.moodKey]; if (!M || k < 0.01) { this.moodBits.length = 0; this.moodName.setVisible(false); return; }
    g.fillStyle(M.wash, M.a * k); g.fillRect(0, 0, VIEW_W, VIEW_H);
    for (let i = 0; i < 6; i++) {                                           // the vignette: bands darkening the edges
      const w = 6 + i * 6, a = (M.edgeA || 0.11) * k;
      g.fillStyle(M.edge, a); g.fillRect(0, 0, VIEW_W, w); g.fillRect(0, VIEW_H - w, VIEW_W, w); g.fillRect(0, 0, w * 1.6, VIEW_H); g.fillRect(VIEW_W - w * 1.6, 0, w * 1.6, VIEW_H);
    }
    for (const B of M.bits) {                                               // new bits drift in from the edge they come from
      if (this.moodBits.filter((p) => p.B === B).length < B.n && Math.random() < 0.25) {
        const up = B.vy < 0, x = Math.random() * VIEW_W, y = up ? VIEW_H + 4 : -4;
        this.moodBits.push({ B, x: B.kind === 'drip' ? Math.random() * VIEW_W : x, y: B.kind === 'drip' ? Math.random() * VIEW_H * 0.6 : y, life: 0, max: 260 + Math.random() * 200, c: B.c[Math.floor(Math.random() * B.c.length)], ph: Math.random() * 9, s: 0.6 + Math.random() * 0.8 });
      }
    }
    for (const p of this.moodBits) {
      const B = p.B; p.life++;
      const a = Math.min(1, p.life / 30, (p.max - p.life) / 30) * k;
      if (B.kind === 'petal') {                                             // a cherry petal, tumbling
        p.x += B.vx * p.s + Math.sin(t * 0.05 + p.ph) * 0.5; p.y += B.vy * p.s;
        const f = Math.sin(t * 0.12 + p.ph); g.fillStyle(p.c, 0.85 * a); g.fillEllipse(p.x, p.y, 4 + f * 2, 3); g.fillStyle(0xffffff, 0.5 * a); g.fillRect(p.x - 1, p.y - 1, 1, 1);
      } else if (B.kind === 'ember') {                                      // a spark rising, flickering
        p.x += B.vx * p.s + Math.sin(t * 0.09 + p.ph) * 0.3; p.y += B.vy * p.s;
        g.fillStyle(p.c, a * (0.5 + 0.5 * Math.sin(t * 0.3 + p.ph))); g.fillRect(p.x, p.y, 2, 2);
      } else if (B.kind === 'bubble') {                                     // a pastel bubble drifting up, wobbling
        p.x += B.vx * Math.sin(t * 0.04 + p.ph); p.y += B.vy * p.s; const r = 3 + p.s * 3;
        g.lineStyle(1, p.c, 0.7 * a); g.strokeCircle(p.x, p.y, r); g.lineStyle(0); g.fillStyle(0xffffff, 0.6 * a); g.fillRect(p.x - r * 0.5, p.y - r * 0.5, 2, 2);
      } else if (B.kind === 'coin') {                                       // a spinning coin floating up
        p.y += B.vy * p.s; const w = Math.abs(Math.cos(t * 0.12 + p.ph)) * 5 + 1;
        g.fillStyle(0x07060e, 0.6 * a); g.fillEllipse(p.x + 1, p.y + 1, w + 2, 10); g.fillStyle(p.c, a); g.fillEllipse(p.x, p.y, w, 9); g.fillStyle(0xfff0a0, a); g.fillRect(p.x - 0.5, p.y - 3, 1, 5);
      } else if (B.kind === 'pixstar') {                                    // a little pixel sparkle-star drifting up
        p.x += B.vx * Math.sin(t * 0.03 + p.ph); p.y += B.vy * p.s; const s = 2 + Math.round((Math.sin(t * 0.15 + p.ph) + 1));
        g.fillStyle(p.c, a); g.fillRect(p.x - s, p.y - 1, s * 2 + 1, 2); g.fillRect(p.x - 1, p.y - s, 2, s * 2 + 1);
      } else if (B.kind === 'code') {                                       // SECTOR ZERO: a falling streak of code, its head bright
        p.y += B.vy * p.s; for (let q = 0; q < 6; q++) { g.fillStyle(p.c, a * (q ? 0.5 - q * 0.07 : 1)); g.fillRect(p.x, p.y - q * 5, 2, 3); }
      } else if (B.kind === 'steam') {                                      // a puff of steam, swelling as it rises
        p.x += B.vx * p.s; p.y += B.vy * p.s; const r = 6 + p.life * 0.06;
        g.fillStyle(p.c, 0.1 * a); g.fillCircle(p.x, p.y, r); g.fillCircle(p.x + r * 0.6, p.y + 2, r * 0.7);
      } else {                                                              // a fleck of paint running down, leaving a streak
        p.y += B.vy * p.s * (p.life < 40 ? 0.2 : 1);
        g.fillStyle(p.c, 0.35 * a); g.fillRect(p.x, p.y - 8 * p.s, 2, 8 * p.s); g.fillStyle(p.c, 0.8 * a); g.fillCircle(p.x + 1, p.y, 2);
      }
    }
    if (M.glitch) this.drawGlitch(g, t, k);
    if (M.dream) this.drawSoft(g, t, k);
    if (M.picado) this.drawPicado(g, t, k);
    if (M.toxic) this.drawToxic(g, t, k);
    if (M.pixel) { for (let y = 0; y < VIEW_H; y += 4) { g.fillStyle(0xffffff, 0.025 * k); g.fillRect(0, y, VIEW_W, 1); } }   // VIDEO GAME LAND: a soft cartridge shine
    this.moodBits = this.moodBits.filter((p) => p.life < p.max && p.y > -20 && p.y < VIEW_H + 20);
    const T = this.moodTitle;                                               // the land's name across the middle
    if (T && T.t > 0 && this.step === 'map') {
      T.t--; const a = Math.min(1, T.t / 25, (TITLE - T.t) / 15) * k;
      g.fillStyle(0x07060e, 0.6 * a); g.fillRect(0, 78, VIEW_W, 34); g.fillStyle(T.col, a); g.fillRect(0, 78, VIEW_W, 1); g.fillRect(0, 111, VIEW_W, 1);
      this.moodName.setText(T.name).setColor('#' + T.col.toString(16).padStart(6, '0')).setAlpha(a).setScale(1 + Math.max(0, T.t - TITLE + 15) * 0.02).setVisible(true);
    } else this.moodName.setVisible(false);
  }

  /** Going through a BONUS portal (`warpT` counts down, set by StoryScene.stepRoute): the screen is sucked into a
   *  spinning yellow-violet tear, goes black, and the other side flashes in with a burst of static. */
  drawWarp(g, t) {
    if (!(this.warpT > 0)) return;
    const T = this.warpT--, cx = 222, cy = 170, inK = Math.max(0, Math.min(1, (70 - T) / 30)), outK = Math.max(0, Math.min(1, T / 30));
    if (T > 30) {                                                           // in: rings close on the middle, the dark swallows the edges
      for (let r = 0; r < 8; r++) { const rad = (1 - inK) * 320 + r * 24 - (t * 3) % 24; if (rad < 4) continue; g.lineStyle(3, r % 2 ? 0xe8d870 : 0x9a5af0, 0.7); g.strokeEllipse(cx, cy, rad * 2, rad * 1.3); }
      g.lineStyle(0); g.fillStyle(0x000000, inK * 0.9); g.fillRect(0, 0, VIEW_W, VIEW_H);
    } else {                                                                // out: black, static, then the new place
      g.fillStyle(0x000000, outK); g.fillRect(0, 0, VIEW_W, VIEW_H);
      for (let i = 0; i < 260 * outK; i++) { g.fillStyle(Math.random() < 0.5 ? 0xffffff : 0xe8d870, 0.5 * outK); g.fillRect(Math.random() * VIEW_W, Math.random() * VIEW_H, 2, 1); }
    }
  }

  /** THE ROAD OF MARIGOLDS: two strings of papel picado sway along the top of the screen, cut-paper flags in five colours. */
  drawPicado(g, t, k) {
    const C = [0xff4a8a, 0xffd040, 0x3ad8c8, 0xff7a1a, 0xb05aff];
    for (let r = 0; r < 2; r++) for (let i = 0; i < 18; i++) {
      const x = i * 38 - 10 + r * 19, y = 40 + r * 16 + Math.sin(i / 17 * Math.PI) * 10, sw = Math.sin(t * 0.05 + i * 0.7 + r) * 2;
      g.fillStyle(0x2a1a10, 0.7 * k); g.fillRect(x, y, 38, 1);
      g.fillStyle(C[(i + r * 2) % 5], 0.8 * k); g.fillRect(x + 6 + sw, y + 1, 24, 16); g.fillTriangle(x + 6 + sw, y + 17, x + 18 + sw, y + 22, x + 30 + sw, y + 17);
      g.fillStyle(0x07060e, 0.35 * k); g.fillRect(x + 11 + sw, y + 5, 4, 4); g.fillRect(x + 21 + sw, y + 5, 4, 4); g.fillRect(x + 14 + sw, y + 11, 8, 2);   // the cut-out skull
    }
  }

  /** SECTOR ZERO: the screen is infected - scanlines, a red tear now and then, and every so often an error window
   *  pops up somewhere on the screen with a buzz, shakes and is gone. */
  drawToxic(g, t, k) {
    for (let y = 0; y < VIEW_H; y += 3) { g.fillStyle(0x000000, 0.08 * k); g.fillRect(0, y, VIEW_W, 1); }
    if (Math.random() < 0.04) { const y = Math.random() * VIEW_H; g.fillStyle(0xff2a2a, 0.25 * k); g.fillRect(0, y, VIEW_W, 3 + Math.random() * 6); g.fillStyle(0x3aff6a, 0.2 * k); g.fillRect(4, y + 2, VIEW_W, 2); }
    if (!this.toxErr || this.toxErr.t <= 0) { if (Math.random() < 0.006) { this.toxErr = { x: 40 + Math.random() * 300, y: 60 + Math.random() * 180, t: 70 }; sfx('buzz', 0.12, 0.6); } }
    const E = this.toxErr; if (!E || E.t <= 0) return;
    E.t--; const a = Math.min(1, E.t / 10, (70 - E.t) / 4) * k, j = E.t > 55 ? (Math.random() - 0.5) * 4 : 0;
    g.fillStyle(0x07060e, 0.7 * a); g.fillRect(E.x - 1 + j, E.y - 1, 102, 46); g.fillStyle(0xd8d8d8, 0.9 * a); g.fillRect(E.x + j, E.y, 100, 44); g.fillStyle(0xc81e1e, a); g.fillRect(E.x + j, E.y, 100, 10);
    g.fillStyle(0xffffff, a); g.fillRect(E.x + 90 + j, E.y + 2, 6, 6); g.fillStyle(0xc81e1e, a); g.fillCircle(E.x + 14 + j, E.y + 26, 7); g.fillStyle(0xffffff, a); g.fillRect(E.x + 13 + j, E.y + 21, 2, 6); g.fillRect(E.x + 13 + j, E.y + 29, 2, 2);
    g.fillStyle(0x07060e, 0.8 * a); g.fillRect(E.x + 28 + j, E.y + 20, 60, 2); g.fillRect(E.x + 28 + j, E.y + 27, 44, 2); g.fillRect(E.x + 28 + j, E.y + 34, 52, 2);
  }

  /** NO MAN'S LAND: the whole screen glitches - torn slices jumping sideways in split colours, blocks of dead pixels,
   *  scanlines, a flicker - and every so often THE SCREEN CRACKS: a crack bursts out from a point with a crunch and a
   *  jolt, splits into jagged lines with shards, and fades. Drawn over the map on the mood layer. */
  drawGlitch(g, t, k) {
    for (let y = 0; y < VIEW_H; y += 3) { g.fillStyle(0x000000, 0.08 * k); g.fillRect(0, y, VIEW_W, 1); }   // scanlines
    if (Math.random() < 0.04) { g.fillStyle(0xfff4b0, 0.06 * k); g.fillRect(0, 0, VIEW_W, VIEW_H); }       // the lights stutter
    if (Math.random() < GLITCH.tear * k) {                                   // torn slices
      for (let i = 0; i < 1 + Math.floor(Math.random() * 4); i++) {
        const y = Math.random() * VIEW_H, h = 2 + Math.random() * 14, dx = (Math.random() - 0.5) * 30;
        g.fillStyle(0xff2a6a, 0.35 * k); g.fillRect(dx - 3, y, VIEW_W, h); g.fillStyle(0x2affe8, 0.35 * k); g.fillRect(dx + 3, y + 1, VIEW_W, h);
        g.fillStyle(0x000000, 0.4 * k); g.fillRect(Math.random() * VIEW_W, y, 20 + Math.random() * 80, h);
      }
      for (let i = 0; i < 6; i++) { g.fillStyle([0x000000, 0xffffff, 0xe8d870][i % 3], 0.6 * k); g.fillRect(Math.random() * VIEW_W, Math.random() * VIEW_H, 4 + Math.random() * 12, 2 + Math.random() * 6); }
    }
    if (k > 0.6 && !this.zoomed && --this.crackIn <= 0) {                   // THE SCREEN CRACKS
      this.crackIn = GLITCH.every + Math.floor(Math.random() * GLITCH.jitter);
      const x = 60 + Math.random() * 320, y = 70 + Math.random() * 180, arms = [];
      for (let a = 0; a < GLITCH.arms; a++) {
        const pts = [{ x, y }], ang0 = (a / GLITCH.arms) * Math.PI * 2 + Math.random() * 0.5; let px = x, py = y, ang = ang0;
        for (let s = 0; s < 5 + Math.floor(Math.random() * 4); s++) { ang += (Math.random() - 0.5) * 0.8; const len = 12 + Math.random() * 26; px += Math.cos(ang) * len; py += Math.sin(ang) * len; pts.push({ x: px, y: py }); }
        arms.push(pts);
      }
      const shards = Array.from({ length: 5 }, () => { const a = Math.random() * Math.PI * 2, d = 8 + Math.random() * 30; return [x + Math.cos(a) * d, y + Math.sin(a) * d, a]; });
      this.crack = { x, y, arms, shards, t: GLITCH.crack };
      sfx('glass', 0.9); sfx('crit', 0.35); this.cameras.main.shake(180, 0.006);
    }
    const C = this.crack; if (!C) return;
    const a = Math.min(1, C.t / 30) * k; C.t--; if (C.t <= 0) { this.crack = null; return; }
    g.fillStyle(0xffffff, 0.25 * Math.max(0, (C.t - GLITCH.crack + 8) / 8)); g.fillRect(0, 0, VIEW_W, VIEW_H);   // the flash of the hit
    for (const pts of C.arms) {
      g.lineStyle(3, 0x000000, 0.55 * a); g.strokePoints(pts, false);
      g.lineStyle(1, 0xffffff, 0.9 * a); g.strokePoints(pts, false);
      const m = pts[Math.floor(pts.length / 2)]; g.lineStyle(1, 0xffffff, 0.6 * a); g.lineBetween(m.x, m.y, m.x + (Math.random() < 0.5 ? 9 : -9), m.y + 7);   // a little branch
    }
    g.lineStyle(0);
    for (const [sx, sy, ang] of C.shards) { g.fillStyle(0xffffff, 0.35 * a); g.fillTriangle(sx, sy, sx + Math.cos(ang) * 10, sy + Math.sin(ang) * 10, sx + Math.cos(ang + 1.2) * 7, sy + Math.sin(ang + 1.2) * 7); }
    g.fillStyle(0xffffff, 0.8 * a); g.fillCircle(C.x, C.y, 3);
  }

  /** THE SOFT HOURS: soft light breathing in from the edges, slow pastel bands drifting down the screen, and now and
   *  then a huge calm eye opens in the sky over the map (`skyEye`), looks toward where you stand, blinks and closes. */
  drawSoft(g, t, k) {
    const br = 0.05 + 0.04 * Math.sin(t * 0.02);
    g.fillStyle(0xffffff, br * k); g.fillRect(0, 0, VIEW_W, VIEW_H);
    for (let i = 0; i < 3; i++) { const y = ((t * 0.3 + i * 140) % (VIEW_H + 60)) - 30; g.fillStyle([0xffc8e6, 0x9af0e8, 0xfff4c8][i], 0.07 * k); g.fillRect(0, y, VIEW_W, 26); }
    if (k > 0.6 && !this.zoomed && !this.skyEye && --this.eyeIn <= 0) { this.eyeIn = EYE.every + Math.floor(Math.random() * EYE.jitter); this.skyEye = { x: 90 + Math.random() * 260, y: 80 + Math.random() * 60, t: EYE.open }; sfx('ding', 0.4, 0.5); }
    const E = this.skyEye; if (!E) return;
    E.t--; if (E.t <= 0) { this.skyEye = null; return; }
    const life = EYE.open - E.t, lid = Math.min(1, life / 30, E.t / 30) * (E.t % 90 < 6 ? 0.1 : 1), a = Math.min(1, life / 20, E.t / 20) * k;
    const W = 120, H = 54 * lid, cam = this.cameras.main, px = (this.pos.x - cam.worldView.x) * cam.zoom, py = (this.pos.y - cam.worldView.y) * cam.zoom;
    const dx = Math.max(-1, Math.min(1, (px - E.x) / 200)) * 22, dy = Math.max(-1, Math.min(1, (py - E.y) / 200)) * 8 * lid;
    g.fillStyle(0xffffff, 0.35 * a); g.fillEllipse(E.x, E.y, W * 1.3, 70);                       // the soft cloud it opens in
    g.fillStyle(0xfdfcff, 0.85 * a); g.fillEllipse(E.x, E.y, W, H);
    if (H > 6) { g.fillStyle(0x3ab8b0, 0.85 * a); g.fillCircle(E.x + dx, E.y + dy, Math.min(H * 0.45, 20)); g.fillStyle(0x0a2a3a, 0.9 * a); g.fillCircle(E.x + dx, E.y + dy, Math.min(H * 0.22, 9)); g.fillStyle(0xffffff, a); g.fillCircle(E.x + dx - 5, E.y + dy - 5, 3); }
    g.lineStyle(2, 0xd8a0c8, 0.7 * a); g.strokeEllipse(E.x, E.y, W, Math.max(2, H)); g.lineStyle(0);
    for (let q = -3; q <= 3; q++) { g.fillStyle(0xd8a0c8, 0.6 * a); g.fillRect(E.x + q * 14, E.y - H / 2 - 6 - Math.abs(q) * -1, 2, 5); }   // lashes
  }
}

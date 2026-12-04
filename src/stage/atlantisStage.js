// SUNKEN ATLANTIS: the marble plaza of the drowned city, out on the open sea at dusk, the ruined towers and the
// sea god's colossus behind. THE TIDE comes and goes (always, while hazards are on): at high tide the plaza is
// under water - everyone in it drifts, slows and floats back up - and the broken column tops either side float
// up with the water as rafts. Hazards: THE LEVIATHAN (a sea serpent bursts out and lunges across the stage at a
// marked height), THE MAELSTROM (a whirlpool just off one edge drags fighters toward it, then spouts) and THE
// TRIDENT (the colossus raises its trident; three marked spots are struck one after another).
import { sfx } from '../audio/sfx.js';
import { HazardCycle } from './hazardCycle.js';
import { bands, dither, carry, swim, hz, targetX, Notice } from './mythKit.js';

const PAL = {
  sky: [0x1a1f4a, 0x262a60, 0x3a3274, 0x5a3c80, 0x8a4a86, 0xc06478, 0xe8906a, 0xf6c07a],
  sea: 0x1c5a7a, seaDeep: 0x0e3352, seaLight: 0x3a8ab0, foam: 0xdff6ff, waterTint: 0x2a90b8,
  marble: 0xe6e2da, marbleMid: 0xbdb6ac, marbleDark: 0x8a8278, outline: 0x1a1426, gold: 0xf0c24a, goldDark: 0xa8781e,
  tile: 0x2a6ea0, tileLight: 0x58a8d0, coral: 0xe86a6a, weed: 0x2f8a6a, ruin: 0x3a3a6a, ruinLight: 0x5a5a8e, glow: 0x8ef0ff,
};
// the tide: water surface at `low` (plaza dry) and `high` (plaza under), frames held low / rising / held high / falling
const TIDE = { low: 30, high: -100, holdLow: 900, rise: 420, holdHigh: 720, fall: 420, wave: 3 };
// the two column-top rafts: where they rest (y) and how wide; they float up with the water when it's higher
const RAFT = { xs: [-176, 176], rest: -66, w: 96 };
// THE LEVIATHAN: wind-up (shadow + marks), how long the lunge takes, its head's hitbox, the hit
const LEV = { warn: 100, lunge: 54, back: 40, head: [64, 44], hit: [15, 38, 5, 6.2] };
// THE MAELSTROM: wind-up, how long it pulls, pull reach and strength, the spinning tick, the spout at the end
const MAEL = { warn: 80, pull: 420, reach: 260, force: 0.32, tick: [3, 24], spout: 40, spoutHit: [11, 88, 6, 5.5] };
// THE TRIDENT: wind-up while it glows, then a strike on each of three marks every `every` frames
const TRI = { warn: 90, every: 34, strike: 14, half: 22, hit: [13, 80, 4.6, 5.4] };

/** SUNKEN ATLANTIS: the plaza, the tide, the rafts and three hazards (see the top of the file). */
export class AtlantisStage {
  constructor(scene) {
    this.scene = scene;
    this.floor = { x1: -262, x2: 262, y: 0, solid: true, bottom: 70 };
    this.rafts = RAFT.xs.map((x) => ({ x1: x - RAFT.w / 2, x2: x + RAFT.w / 2, y: RAFT.rest, solid: false, raft: true }));
    this.arch = { x1: -56, x2: 56, y: -186, solid: false };
    this.platforms = [this.floor, ...this.rafts, this.arch];
    this.spawns = [{ x: -150, y: 0 }, { x: 150, y: 0 }, { x: -50, y: 0 }, { x: 50, y: 0 }];
    this.hazardsOn = true;
    this.music = 'bgm_atlantis';
    this.t = 0; this.tideT = 0; this.tideY = TIDE.low;
    this.cycle = new HazardCycle(this, ['leviathan', 'maelstrom', 'trident'], { gap: 720, jitter: 360, first: 600, color: '#8ef0ff', stroke: '#06203a' });
  }

  // ---------------------------------------------------------------- drawing (once)
  /** Draws what never changes: the drowned city, the colossus, the plaza; makes the layers that are redrawn every frame (water in front of the fighters, rafts, hazards). */
  draw(world, bg) {
    const s = this.scene;
    const sky = s.add.graphics().setScrollFactor(0);
    bands(sky, -400, -40, 1440, 300, PAL.sky);
    dither(sky, -400, 222, 1440, 18, PAL.sky[7]);
    sky.fillStyle(0xfff0b0, 1); sky.fillCircle(330, 214, 30); sky.fillStyle(0xffd890, 1); sky.fillRect(286, 224, 88, 4); sky.fillRect(270, 234, 120, 3);
    sky.fillStyle(PAL.seaDeep, 1); sky.fillRect(-400, 260, 1440, 300);                                     // the open sea to the horizon
    for (let i = 0; i < 40; i++) { sky.fillStyle(i % 3 ? PAL.sea : PAL.seaLight, 1); sky.fillRect(-400 + (i * 97) % 1440, 266 + (i * 37) % 80, 30 + (i % 4) * 12, 2); }
    sky.fillStyle(0xffe0a0, 0.5); for (let k = 0; k < 8; k++) sky.fillRect(300 - k * 4, 268 + k * 9, 60 + k * 8, 2);   // the sun on the water
    bg.push(sky);
    // the drowned city behind: towers, domes and broken arches, in two depths
    const at = (g, f) => { g.setScrollFactor(f); g.x = -320 * f; g.y = -260 * f; return g; };   // (drawn in screen coordinates)
    const far = at(s.add.graphics(), 0.25);
    this.city(far, 0.6); bg.push(far);
    // the sea god's colossus: shoulders out of the sea, trident raised (its glow is drawn live on `this.godG`)
    const god = at(s.add.graphics(), 0.45);
    this.colossus(god); bg.push(god);
    this.godG = at(s.add.graphics(), 0.45); bg.push(this.godG);
    const near = at(s.add.graphics(), 0.6);
    this.city(near, 1); bg.push(near);

    // the plaza
    const g = s.add.graphics();
    this.plaza(g); world.push(g);
    // the back of the water (behind fighters) and everything that moves
    this.backG = s.add.graphics(); world.push(this.backG);
    this.raftG = s.add.graphics(); world.push(this.raftG);
    this.hzG = s.add.graphics(); world.push(this.hzG);
    // the water's surface and body in FRONT of the fighters (see-through), and spray over it
    this.waterG = s.add.graphics().setDepth(3); world.push(this.waterG);
    this.cycle.makeBanner(s);
    this.notice = new Notice(s);
  }

  /** The drowned city skyline (k = scale/brightness of this depth). */
  city(g, k) {
    const c = k < 1 ? 0x2a2a58 : PAL.ruin, l = k < 1 ? 0x3c3c72 : PAL.ruinLight, base = k < 1 ? 266 : 300;
    const towers = k < 1 ? [[-80, 60, 22], [10, 110, 30], [150, 80, 26], [300, 140, 34], [460, 90, 24], [560, 70, 20], [700, 120, 30]]
      : [[-160, 80, 34], [60, 150, 40], [220, 60, 28], [420, 120, 36], [640, 100, 32], [820, 70, 26]];
    for (const [x, h, w] of towers) {
      g.fillStyle(c, 1); g.fillRect(x, base - h, w, h);
      g.fillStyle(l, 1); g.fillRect(x, base - h, 3, h);
      g.fillStyle(c, 1); g.fillCircle(x + w / 2, base - h, w / 2);                                       // a dome
      g.fillStyle(k < 1 ? 0x6a5a40 : PAL.goldDark, 1); g.fillRect(x + w / 2 - 1, base - h - w / 2 - 8, 2, 8);
      for (let wy = base - h + 10; wy < base - 8; wy += 14) { g.fillStyle(PAL.glow, k < 1 ? 0.25 : 0.4); g.fillRect(x + w / 2 - 2, wy, 4, 6); }   // lit windows
      g.fillStyle(c, 1); g.fillRect(x + w - 4, base - h + 6, 6, 3);                                       // a broken edge
    }
    g.fillStyle(PAL.seaDeep, 1); g.fillRect(-400, base, 1440, 200);
    for (let i = 0; i < 24; i++) { g.fillStyle(PAL.sea, 1); g.fillRect(-300 + i * 60 + (i % 3) * 7, base + 2 + (i % 4) * 5, 22, 2); }
  }

  /** The colossus of the sea god: a bearded head and shoulders out of the waves, the trident raised in its right hand. */
  colossus(g) {
    const x = 300, y = 282, S = PAL;
    g.fillStyle(0x3c4c74, 1); g.fillRect(x - 110, y - 40, 220, 60);                                       // shoulders
    g.fillStyle(0x4c5c86, 1); g.fillRect(x - 110, y - 40, 220, 6);
    g.fillStyle(0x3c4c74, 1); g.fillRect(x - 34, y - 120, 68, 84);                                        // head
    g.fillStyle(0x4c5c86, 1); g.fillRect(x - 34, y - 120, 68, 8); g.fillRect(x - 34, y - 120, 6, 84);
    g.fillStyle(0x34406a, 1); g.fillRect(x - 40, y - 74, 80, 46); for (let i = 0; i < 8; i++) g.fillRect(x - 38 + i * 10, y - 30, 6, 10 + (i % 3) * 5);   // beard
    g.fillStyle(0x2a3458, 1); g.fillRect(x - 22, y - 92, 14, 4); g.fillRect(x + 8, y - 92, 14, 4);         // brows, eyes
    g.fillStyle(PAL.glow, 0.8); g.fillRect(x - 18, y - 86, 6, 3); g.fillRect(x + 12, y - 86, 6, 3);
    g.fillStyle(0x4c5c86, 1); for (let i = 0; i < 5; i++) g.fillRect(x - 30 + i * 15, y - 136, 6, 18);   // a crown of points
    g.fillStyle(0x3c4c74, 1); g.fillRect(x + 104, y - 120, 24, 90);                                        // the raised arm
    g.fillStyle(0x4c5c86, 1); g.fillRect(x + 104, y - 120, 5, 90);
    g.fillStyle(0x6a5a40, 1); g.fillRect(x + 114, y - 230, 4, 130);                                         // the trident
    g.fillRect(x + 96, y - 230, 40, 4); g.fillRect(x + 96, y - 250, 4, 20); g.fillRect(x + 114, y - 256, 4, 26); g.fillRect(x + 132, y - 250, 4, 20);
    g.fillStyle(S.seaDeep, 1); g.fillRect(x - 160, y + 18, 320, 60);
    for (let i = 0; i < 10; i++) { g.fillStyle(S.foam, 0.6); g.fillRect(x - 150 + i * 30, y + 18 + (i % 2) * 2, 16, 2); }
  }

  /** The marble plaza: a mosaic floor (a meander of blue and gold), stepped marble under it with barnacles and weed,
   *  broken columns at both ends, and the arch the top platform sits on. */
  plaza(g) {
    const P = this.floor, w = P.x2 - P.x1;
    for (let r = 0; r < 9; r++) {                                                                         // stepped marble foundation
      const inset = r * 10 + r * r * 1.5, y = 10 + r * 9, x1 = P.x1 + inset, x2 = P.x2 - inset;
      g.fillStyle(r % 2 ? PAL.marbleMid : PAL.marble, 1); g.fillRect(x1, y, x2 - x1, 9);
      g.fillStyle(PAL.marbleDark, 1); g.fillRect(x1, y + 7, x2 - x1, 2);
      g.fillStyle(PAL.outline, 1); g.fillRect(x1 - 2, y, 2, 9); g.fillRect(x2, y, 2, 9);
      if (r > 3) for (let k = x1 + 8 + r * 7 % 13; k < x2 - 8; k += 19 + r) { g.fillStyle(r > 6 ? PAL.weed : 0x6a7a8a, 1); g.fillRect(k, y + 2, 3, 3); }   // barnacles / weed lower down
    }
    for (let k = P.x1 + 30; k < P.x2 - 30; k += 41) { g.fillStyle(PAL.weed, 1); g.fillRect(k, 50 + (k % 3) * 6, 2, 16 + (k % 5) * 4); g.fillStyle(PAL.coral, 1); g.fillRect(k + 6, 40 + (k % 4) * 5, 4, 4); }
    g.fillStyle(PAL.outline, 1); g.fillRect(P.x1 - 2, -2, w + 4, 14);                                     // the floor's edge
    g.fillStyle(PAL.marble, 1); g.fillRect(P.x1, 0, w, 10);
    g.fillStyle(0xffffff, 1); g.fillRect(P.x1, 0, w, 2);
    for (let k = P.x1 + 4; k < P.x2 - 8; k += 12) {                                                       // the meander mosaic on the floor's face
      g.fillStyle((k / 12) % 2 < 1 ? PAL.tile : PAL.gold, 1); g.fillRect(k, 4, 8, 2); g.fillRect(k + 6, 4, 2, 5);
      g.fillStyle(PAL.tileLight, 1); g.fillRect(k, 8, 4, 1);
    }
    for (const [x, h] of [[P.x1 + 14, 54], [P.x1 + 50, 30], [P.x2 - 30, 62], [P.x2 - 66, 22]]) this.column(g, x, 0, h);
    // the arch over the middle (its lintel is the top platform)
    const A = this.arch;
    for (const x of [A.x1 - 6, A.x2 - 10]) this.column(g, x, 0, -A.y - 8, true);
    g.fillStyle(PAL.outline, 1); g.fillRect(A.x1 - 10, A.y - 4, A.x2 - A.x1 + 20, 16);
    g.fillStyle(PAL.marble, 1); g.fillRect(A.x1 - 8, A.y - 2, A.x2 - A.x1 + 16, 12);
    g.fillStyle(PAL.gold, 1); g.fillRect(A.x1 - 8, A.y + 6, A.x2 - A.x1 + 16, 2);
    g.fillStyle(PAL.tile, 1); g.fillRect(-6, A.y + 1, 12, 4); g.fillStyle(PAL.glow, 1); g.fillRect(-2, A.y + 2, 4, 2);   // a keystone gem
  }

  /** A fluted marble column `h` tall standing at (x, y); `whole` = with its capital (else snapped off). */
  column(g, x, y, h, whole = false) {
    g.fillStyle(PAL.outline, 1); g.fillRect(x - 1, y - h, 18, h);
    g.fillStyle(PAL.marble, 1); g.fillRect(x, y - h, 16, h);
    g.fillStyle(PAL.marbleMid, 1); g.fillRect(x + 4, y - h, 2, h); g.fillRect(x + 10, y - h, 2, h);
    g.fillStyle(PAL.marbleDark, 1); g.fillRect(x + 13, y - h, 3, h);
    g.fillStyle(PAL.marble, 1); g.fillRect(x - 3, y - 4, 22, 4);
    if (whole) { g.fillStyle(PAL.marble, 1); g.fillRect(x - 4, y - h - 4, 24, 6); g.fillStyle(PAL.gold, 1); g.fillRect(x - 4, y - h + 1, 24, 2); }
    else { g.fillStyle(PAL.marbleMid, 1); g.fillRect(x, y - h - 3, 6, 3); g.fillRect(x + 9, y - h - 5, 5, 5); }
    g.fillStyle(PAL.weed, 1); g.fillRect(x + 2, y - Math.min(h, 14), 2, Math.min(h, 14)); g.fillRect(x + 12, y - Math.min(h, 9), 2, Math.min(h, 9));
  }

  // ---------------------------------------------------------------- every frame
  /** Where the water's surface is at x this frame (a slow swell on top of the tide). */
  surface(x) { return this.tideY + Math.sin(x * 0.03 + this.t * 0.06) * TIDE.wave; }

  /** Runs the tide (its height, the rafts, swimming), the hazards and the drawing. */
  step(match) {
    this.t++;
    this.stepTide(match);
    swim(match, (x) => this.surface(x));
    const out = this.cycle.run(match, []);
    this.notice.step();
    this.drawAll(match);
    return out;
  }

  /** The tide's cycle: low (held), rising, high (held), falling; with hazards off it stays low. */
  stepTide(match) {
    const T = TIDE, len = T.holdLow + T.rise + T.holdHigh + T.fall;
    let k = 0;
    if (this.hazardsOn) {
      this.tideT = (this.tideT + 1) % len; const u = this.tideT;
      if (u < T.holdLow) k = 0;
      else if (u < T.holdLow + T.rise) k = (u - T.holdLow) / T.rise;
      else if (u < T.holdLow + T.rise + T.holdHigh) k = 1;
      else k = 1 - (u - T.holdLow - T.rise - T.holdHigh) / T.fall;
      if (u === T.holdLow) { this.notice.show('THE TIDE IS RISING!', '#8ef0ff'); sfx('geyser', 0.6, 0.6); }
      if (u === T.holdLow + T.rise + T.holdHigh) this.notice.show('THE TIDE IS GOING OUT', '#dff6ff', 120);
    }
    k = k * k * (3 - 2 * k);
    this.tideY = T.low + (T.high - T.low) * k;
    for (const r of this.rafts) {                                                                         // the column tops float on it
      const bob = Math.round(Math.sin(this.t * 0.05 + r.x1) * 2);
      const want = this.tideY - 4 < RAFT.rest ? Math.round(this.tideY - 4) + bob : RAFT.rest;
      carry(match, r, 0, want - r.y);
    }
  }

  // ---------------------------------------------------------------- hazards
  /** THE LEVIATHAN: from one side, at the height of someone on the stage. */
  start_leviathan(match, h) {
    h.title = 'THE LEVIATHAN!'; h.dir = Math.random() < 0.5 ? 1 : -1;
    const a = match.fighters.filter((f) => f.alive && f.state !== 'respawn'), f = a[Math.floor(Math.random() * a.length)];
    h.y = Math.max(-150, Math.min(-24, Math.round((f ? f.y : 0) - 26)));
  }
  /** Shadow and marks, the lunge across (its head is the hit), back under. */
  step_leviathan(match, h, out) {
    const L = LEV, d = h.dir;
    if (h.t === L.warn) { sfx('roar', 0.9, 0.7); sfx('geyser', 0.8, 0.8); match.shake(6, 10); }
    if (h.t > L.warn && h.t <= L.warn + L.lunge) {
      const u = (h.t - L.warn) / L.lunge;
      h.hx = -d * 640 + d * 1280 * u;
      out.push(hz(h.hx - L.head[0] / 2, h.hx + L.head[0] / 2, h.y - L.head[1] / 2, h.y + L.head[1] / 2, L.hit[0], L.hit[1], L.hit[2], L.hit[3], 'lev' + h.id, { dirX: d }));
      if (h.t % 3 === 0) match.particles.push({ x: h.hx - d * 30, y: h.y + 10, vx: -d * 2, vy: 1, life: 20, color: PAL.foam, size: 3, grav: 0.15 });
    }
    return h.t > L.warn + L.lunge + L.back;
  }
  /** THE MAELSTROM: just off one edge of the plaza, in the water. */
  start_maelstrom(match, h) {
    h.title = 'THE MAELSTROM!'; h.side = Math.random() < 0.5 ? -1 : 1;
    h.x = h.side * (this.floor.x2 + 70);
  }
  /** Pulls everyone near toward it, spins and nicks whoever's in it, then spouts straight up. */
  step_maelstrom(match, h, out) {
    const M = MAEL, y = this.surface(h.x), end = M.warn + M.pull;
    if (h.t === M.warn) sfx('geyser', 0.7, 0.5);
    if (h.t > M.warn && h.t < end) {
      for (const f of match.fighters) {
        if (!f.alive || f.state === 'respawn') continue;
        const dx = h.x - f.x, dy = y - f.y, dist = Math.hypot(dx, dy);
        if (dist < M.reach) { const k = M.force * (1 - dist / M.reach); f.vx += Math.sign(dx) * k; if (!f.grounded && dy > 0) f.vy += k * 0.4; }
      }
      if (h.t % M.tick[1] === 0) out.push(hz(h.x - 40, h.x + 40, y - 40, y + 30, M.tick[0], 60, 2, 0.5, 'mael' + h.id + '_' + h.t, { radial: true }));
      if (h.t % 6 === 0) sfx('whoosh', 0.15, 0.6);
    }
    if (h.t === end) { sfx('geyser', 1, 1); match.shake(5, 10); }
    if (h.t >= end && h.t < end + M.spout) out.push(hz(h.x - 34, h.x + 34, y - 260, y + 20, M.spoutHit[0], M.spoutHit[1], M.spoutHit[2], M.spoutHit[3], 'spout' + h.id));
    return h.t >= end + M.spout;
  }
  /** THE TRIDENT: three marks across the plaza (one near someone). */
  start_trident(match, h) {
    h.title = 'THE TRIDENT!';
    const a = targetX(match, -230, 230), xs = [a];
    while (xs.length < 3) { const x = Math.round(-230 + Math.random() * 460); if (xs.every((o) => Math.abs(o - x) > 70)) xs.push(x); }
    h.xs = xs;
  }
  /** Glow, then strike each mark in turn. */
  step_trident(match, h, out) {
    const T = TRI;
    for (let i = 0; i < 3; i++) {
      const at = T.warn + i * T.every;
      if (h.t === at) { sfx('thunder', 0.9, 1.1); match.shake(7, 6); for (let k = 0; k < 10; k++) match.particles.push({ x: h.xs[i], y: -4, vx: (Math.random() - 0.5) * 6, vy: -Math.random() * 5, life: 22, color: k % 2 ? PAL.glow : PAL.foam, size: 3, grav: 0.25 }); }
      if (h.t >= at && h.t < at + T.strike - 4) out.push(hz(h.xs[i] - T.half, h.xs[i] + T.half, -420, 6, T.hit[0], T.hit[1], T.hit[2], T.hit[3], 'tri' + h.id + '_' + i));
    }
    return h.t > T.warn + 3 * T.every + T.strike;
  }

  // ---------------------------------------------------------------- drawing (every frame)
  /** Water, rafts, the colossus's glow and the hazards. */
  drawAll(match) {
    const b = this.backG, w = this.waterG, t = this.t; b.clear(); w.clear();
    const y0 = this.tideY;
    // behind the fighters: the far side of the water
    b.fillStyle(PAL.sea, 0.55); b.fillRect(-700, y0 - 4, 1400, 6);
    // in front: the water's body, see-through, with bands, light, foam on the crest
    for (let x = -700; x < 700; x += 8) {
      const s = Math.round(this.surface(x));
      w.fillStyle(PAL.waterTint, 0.38); w.fillRect(x, s, 8, 520);
      w.fillStyle(PAL.seaDeep, 0.25); w.fillRect(x, s + 60, 8, 460);
      w.fillStyle(PAL.foam, 0.85); w.fillRect(x, s - 1, 8, 2);
      if ((x / 8 + Math.floor(t / 6)) % 7 === 0) { w.fillStyle(0xffffff, 0.9); w.fillRect(x + 2, s - 2, 4, 1); }
    }
    for (let i = 0; i < 14; i++) {                                                                       // light shafts and bubbles underwater
      const x = -400 + i * 61 + Math.sin(t * 0.01 + i) * 20, s = this.surface(x);
      w.fillStyle(0xbff4ff, 0.08); w.fillRect(x, s + 4, 10, 140);
      const by = s + 160 - ((t * 0.8 + i * 37) % 150); if (by > s + 4) { w.fillStyle(0xdff6ff, 0.6); w.fillRect(x + 4, by, 2, 2); }
    }
    // the rafts: column drums with a gold band and a tuft of weed
    const r = this.raftG; r.clear();
    for (const p of this.rafts) {
      const x = p.x1, ww = p.x2 - p.x1, y = p.y;
      r.fillStyle(PAL.outline, 1); r.fillRect(x - 2, y - 2, ww + 4, 18);
      r.fillStyle(PAL.marble, 1); r.fillRect(x, y, ww, 14);
      r.fillStyle(0xffffff, 1); r.fillRect(x, y, ww, 2);
      r.fillStyle(PAL.gold, 1); r.fillRect(x, y + 7, ww, 2);
      r.fillStyle(PAL.marbleMid, 1); for (let k = x + 6; k < x + ww - 4; k += 10) r.fillRect(k, y + 10, 2, 4);
      if (y === RAFT.rest) { r.fillStyle(PAL.marbleDark, 1); r.fillRect(x + ww / 2 - 10, y + 14, 20, -y - 14); r.fillStyle(PAL.marbleMid, 1); r.fillRect(x + ww / 2 - 10, y + 14, 4, -y - 14); }   // its stump (only at rest)
      r.fillStyle(PAL.weed, 1); r.fillRect(x + 8, y + 14, 2, 6); r.fillRect(x + ww - 14, y + 14, 2, 9);
    }
    // the colossus's trident glows while THE TRIDENT is called
    const G = this.godG; G.clear();
    const h = this.cycle.hz, z = this.hzG; z.clear();
    if (!h) return;
    if (h.kind === 'trident') {
      const on = h.t < TRI.warn + 3 * TRI.every;
      if (on) { G.fillStyle(PAL.glow, 0.25 + 0.2 * Math.sin(t * 0.4)); G.fillCircle(416, 26, 26); G.fillStyle(0xffffff, 0.6); G.fillCircle(416, 26, 8); }
      for (let i = 0; i < 3; i++) {
        const at = TRI.warn + i * TRI.every, x = h.xs[i];
        if (h.t < at) { if (h.t % 14 < 9) { z.fillStyle(PAL.glow, 1); z.fillRect(x - 14, -6, 28, 4); z.fillRect(x - 2, -32, 4, 16); z.fillRect(x - 2, -12, 4, 4); } z.fillStyle(PAL.glow, 0.15); z.fillRect(x - TRI.half, -420, TRI.half * 2, 420); }
        else if (h.t < at + TRI.strike) {                                                                 // the bolt: three prongs coming together
          const f = (h.t - at) % 4 < 2 ? 0xffffff : PAL.glow;
          for (const o of [-14, 0, 14]) { z.fillStyle(f, 1); let xx = x + o; for (let y = -420; y < -40; y += 24) { const nx = x + o * (1 + y / 420) + ((y / 24) % 2 ? -5 : 5); z.fillRect(Math.min(xx, nx) - 2, y, Math.abs(nx - xx) + 5, 26); xx = nx; } }
          z.fillStyle(f, 1); z.fillRect(x - 5, -60, 10, 62);
          z.fillStyle(PAL.glow, 0.3); z.fillRect(x - TRI.half - 6, -420, TRI.half * 2 + 12, 424);
        }
      }
    } else if (h.kind === 'leviathan') {
      const d = h.dir, L = LEV;
      if (h.t < L.warn) {                                                                                  // its shadow under the water, the marks at both edges
        const sx = -d * 420 + d * 300 * (h.t / L.warn), s = this.surface(sx);
        z.fillStyle(0x06203a, 0.5); z.fillEllipse(sx, Math.max(s + 30, 60), 220, 30);
        if (h.t % 16 < 10) for (const ex of [-300, 300]) { z.fillStyle(0xff6a6a, 1); z.fillRect(ex - 10, h.y - 2, 20, 4); z.fillRect(ex - 2, h.y - 12, 4, 6); }
        z.fillStyle(0xff6a6a, 0.12); z.fillRect(-640, h.y - L.head[1] / 2, 1280, L.head[1]);
      } else if (h.t <= L.warn + L.lunge + L.back) {
        const back = Math.max(0, (h.t - L.warn - L.lunge) / L.back), x0 = -d * 700 + d * 1400 * back;   // (then its tail follows it off)
        this.serpent(z, x0, this.surface(x0) + 40, h.hx + d * 400 * back, h.y, d, t);
      }
    } else if (h.kind === 'maelstrom') {
      const y = this.surface(h.x), M = MAEL, end = M.warn + M.pull;
      const k = h.t < M.warn ? h.t / M.warn : h.t < end ? 1 : Math.max(0, 1 - (h.t - end) / M.spout);
      for (let ring = 0; ring < 6; ring++) {                                                               // the swirl
        const rr = (14 + ring * 18) * k, a0 = t * (0.25 - ring * 0.03) + ring;
        for (let i = 0; i < 10; i++) { const a = a0 + i * 0.63; z.fillStyle(ring % 2 ? PAL.foam : PAL.seaLight, 0.8); z.fillRect(h.x + Math.cos(a) * rr - 3, y + Math.sin(a) * rr * 0.3 - 1, 6, 2); }
      }
      z.fillStyle(PAL.seaDeep, 0.7 * k); z.fillEllipse(h.x, y + 2, 34 * k, 10 * k);
      if (h.t >= end) { const u = (h.t - end) / M.spout, top = y - 260 * Math.sin(Math.min(1, u * 2) * Math.PI / 2); z.fillStyle(PAL.foam, 0.85); z.fillRect(h.x - 30, top, 60, y - top); z.fillStyle(0xffffff, 0.9); z.fillRect(h.x - 12, top, 24, y - top); z.fillStyle(PAL.foam, 1); z.fillCircle(h.x, top, 36); }
    }
  }

  /** THE LEVIATHAN's body: scaled coils from (x0, y0) in the sea to its head at (hx, hy), facing `d`. */
  serpent(g, x0, y0, hx, hy, d, t) {
    const n = 56;
    const pt = (u) => ({ x: x0 + (hx - x0) * u, y: y0 + (hy - y0) * Math.pow(u, 0.6) + Math.sin(u * 9 - t * 0.3) * 18 * (1 - u) });
    for (const pass of [0, 1]) for (let i = n; i >= 0; i--) {                                        // an outline pass, then the scales over it
      const u = i / n, { x, y } = pt(u), r = 15 - 6 * (1 - u);
      if (!pass) { g.fillStyle(PAL.outline, 1); g.fillCircle(x, y, r + 2); continue; }
      g.fillStyle(i % 4 < 2 ? 0x1f6a6a : 0x237a72, 1); g.fillCircle(x, y, r);
      g.fillStyle(0x7ae0c0, 1); g.fillRect(x - 3, y + r - 5, 6, 3);                                       // belly scales
      g.fillStyle(0x2f9a88, 1); g.fillRect(x - 2, y - r + 2, 4, 2);
      if (i % 5 === 0) { g.fillStyle(0x3ab0a0, 1); g.fillTriangle(x - 5, y - r + 1, x + 5, y - r + 1, x - d * 7, y - r - 10); }   // the fin along its back
    }
    // the head: a long snout, a glowing eye, jaws open
    g.fillStyle(PAL.outline, 1); g.fillRect(hx - (d > 0 ? 34 : -6) - 2, hy - 20, 44, 34);
    g.fillStyle(0x2a8a7a, 1); g.fillRect(hx - (d > 0 ? 34 : -6), hy - 18, 40, 14);
    g.fillStyle(0x1f6a6a, 1); g.fillRect(hx - (d > 0 ? 30 : -2), hy + 2, 34, 10);
    g.fillStyle(0xffffff, 1); for (let k = 0; k < 5; k++) g.fillRect(hx - (d > 0 ? 28 : -4) + k * 7, hy - 4, 3, 5);
    g.fillStyle(0xffe14a, 1); g.fillRect(hx - (d > 0 ? 8 : 4), hy - 16, 6, 4);
    g.fillStyle(0x3ab0a0, 1); g.fillTriangle(hx - d * 20, hy - 18, hx - d * 4, hy - 18, hx - d * 30, hy - 34);   // a horn
  }
}

/** The stage-select miniature: dusk sky, the plaza half under the tide, a raft, the colossus. */
export function drawAtlantisPreview(g, x, y, w, h) {
  const bh = h / PAL.sky.length;
  PAL.sky.forEach((c, i) => { g.fillStyle(c, 1); g.fillRect(x, y + i * bh * 0.7, w, bh * 0.7 + 1); });
  g.fillStyle(PAL.seaDeep, 1); g.fillRect(x, y + h * 0.7, w, h * 0.3);
  const u = w / 100;
  g.fillStyle(0x3c4c74, 1); g.fillRect(x + 58 * u, y + h * 0.42, 22 * u, h * 0.3); g.fillRect(x + 63 * u, y + h * 0.28, 12 * u, h * 0.15);   // the colossus
  g.fillStyle(0x6a5a40, 1); g.fillRect(x + 82 * u, y + h * 0.1, u, h * 0.4); g.fillRect(x + 78 * u, y + h * 0.1, 9 * u, u);
  const top = y + h * 0.6;
  g.fillStyle(PAL.marble, 1); g.fillRect(x + 18 * u, top, 64 * u, 3 * u);
  g.fillStyle(PAL.marbleMid, 1); for (let r = 1; r < 5; r++) g.fillRect(x + (18 + r * 3) * u, top + r * 2.5 * u, (64 - r * 6) * u, 2.5 * u);
  g.fillStyle(PAL.marble, 1); g.fillRect(x + 44 * u, top - h * 0.3, 2 * u, h * 0.3); g.fillRect(x + 54 * u, top - h * 0.3, 2 * u, h * 0.3); g.fillRect(x + 42 * u, top - h * 0.32, 16 * u, 2 * u);
  g.fillRect(x + 22 * u, top - h * 0.13, 12 * u, 2 * u); g.fillRect(x + 66 * u, top - h * 0.13, 12 * u, 2 * u);
  g.fillStyle(PAL.waterTint, 0.5); g.fillRect(x, top - 1.5 * u, w, h - (top - y) + 1.5 * u);
  g.fillStyle(PAL.foam, 1); g.fillRect(x, top - 1.5 * u, w, 0.6 * u);
}

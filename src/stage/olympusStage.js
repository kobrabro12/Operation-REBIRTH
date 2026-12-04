// MOUNT OLYMPUS: the floor of a ruined temple of the gods on a cloud above the summit, at golden hour. THE
// CLOUDS: three cloud ledges circle the temple all match long (always moving, carrying whoever's on them), out
// past both edges and back over the middle. Hazards: THUNDERBOLTS (the king of the gods looks down through the
// clouds and strikes three times, each bolt following someone), THE SUN CHARIOT (it crosses the sky over the
// temple: its horses burn whoever they run into, its car is a ledge you can ride) and THE FALLING COLUMN (a
// temple column cracks and topples across the floor; it's rebuilt in golden light later).
import { sfx } from '../audio/sfx.js';
import { HazardCycle } from './hazardCycle.js';
import { bands, dither, moveTo, setPlatforms, hz, targetX, Notice, screenLayer } from './mythKit.js';

const PAL = {
  sky: [0x3a4aa0, 0x5468b8, 0x7a88c8, 0xa6a0cc, 0xd4b0c0, 0xf0c0a0, 0xffd890, 0xffe8b0],
  cloud: 0xfff6ec, cloudShade: 0xf0d0c0, cloudDeep: 0xc8a8b8, marble: 0xf2eee6, marbleMid: 0xd2cabe, marbleDark: 0xa49a8c,
  outline: 0x2a1a24, gold: 0xf6c84a, goldDark: 0xb08420, bolt: 0xfff27a, sun: 0xfff0a0, fire: 0xff8a2a, laurel: 0x6a9a3a,
};
// THE CLOUDS: the orbit's centre and radii, frames for a full lap, how wide each cloud is
const ORBIT = { cx: 0, cy: -118, rx: 256, ry: 62, period: 1500, w: 92 };
// THUNDERBOLTS: wind-up before the first, frames between bolts, each bolt's wind-up (it follows someone), strike, hit
const BOLT = { first: 70, every: 54, aim: 40, strike: 12, half: 20, hit: [14, 82, 4.8, 5.6] };
// THE SUN CHARIOT: wind-up, its height, speed, the car (a ledge) and the horses' burning hitbox
const CHARIOT = { warn: 80, y: -150, speed: 2.7, car: 104, horses: [76, 40], hit: [12, 38, 5, 5.2] };
// THE FALLING COLUMN: the columns' x, height, wind-up (wobble), fall frames, the hit, frames until it's rebuilt
const COLS = { xs: [-200, -124, 124, 200], h: 116, warn: 80, fall: 26, hit: [13, 50, 4.6, 5.6], rebuild: 1500 };

/** MOUNT OLYMPUS: the temple floor, three orbiting cloud ledges and three hazards. */
export class OlympusStage {
  constructor(scene) {
    this.scene = scene;
    this.floor = { x1: -236, x2: 236, y: 0, solid: true, bottom: 58 };
    this.clouds = [0, 1, 2].map((i) => ({ x1: 0, x2: ORBIT.w, y: 0, solid: false, ph: i * Math.PI * 2 / 3 }));
    this.car = { x1: 0, x2: CHARIOT.car, y: CHARIOT.y, solid: false };
    this.platforms = [this.floor, ...this.clouds];
    this.spawns = [{ x: -150, y: 0 }, { x: 150, y: 0 }, { x: -50, y: 0 }, { x: 50, y: 0 }];
    this.hazardsOn = true;
    this.music = 'bgm_olympus';
    this.t = 0;
    this.cols = COLS.xs.map((x) => ({ x, down: 0 }));                   // down = frames since it fell (0 = standing)
    this.placeClouds(null);
    this.cycle = new HazardCycle(this, ['thunder', 'chariot', 'column'], { gap: 700, jitter: 360, first: 600, color: '#fff27a', stroke: '#3a1a10' });
  }

  // ---------------------------------------------------------------- drawing (once)
  /** Draws what never changes: the golden sky, the peak, the temple on its cloud; makes the layers redrawn every frame (sea of clouds, columns, cloud ledges, hazards). */
  draw(world, bg) {
    const s = this.scene;
    const sky = s.add.graphics().setScrollFactor(0);
    bands(sky, -400, -40, 1440, 330, PAL.sky);
    dither(sky, -400, 284, 1440, 10, PAL.sky[7]);
    sky.fillStyle(PAL.cloudDeep, 1); sky.fillRect(-400, 300, 1440, 400);                                  // (under the sea of clouds, if the camera looks down)
    sky.fillStyle(PAL.sun, 1); sky.fillCircle(470, 250, 46); sky.fillStyle(0xffffff, 0.9); sky.fillCircle(470, 250, 30);
    for (let r = 0; r < 4; r++) { sky.fillStyle(0xfff0c0, 0.12); sky.fillCircle(470, 250, 70 + r * 26); }
    bg.push(sky);
    const peaks = screenLayer(s, 0.15); this.mountain(peaks); bg.push(peaks);
    this.zeusG = screenLayer(s, 0.15); bg.push(this.zeusG);
    this.seaG = screenLayer(s, 0.35); bg.push(this.seaG);                                                 // the sea of clouds below (drifts)
    const g = s.add.graphics(); this.temple(g); world.push(g);
    this.colG = s.add.graphics(); world.push(this.colG);
    this.cloudG = s.add.graphics(); world.push(this.cloudG);
    this.hzG = s.add.graphics(); world.push(this.hzG);
    this.cycle.makeBanner(s);
    this.notice = new Notice(s);
  }

  /** Olympus far behind: snowy peaks with gold temples on them, and the summit's palace. */
  mountain(g) {
    const ridge = (pts, c) => { g.fillStyle(c, 1); for (let i = 0; i < pts.length - 1; i++) { const [x1, y1] = pts[i], [x2, y2] = pts[i + 1]; g.fillTriangle(x1, y1, x2, y2, x1, 360); g.fillTriangle(x2, y2, x2, 360, x1, 360); } };
    ridge([[-100, 260], [40, 190], [120, 220], [220, 120], [300, 70], [380, 130], [470, 170], [560, 150], [700, 230], [760, 260]], 0x8a7aa8);
    ridge([[-100, 280], [0, 240], [120, 250], [200, 210], [330, 236], [440, 200], [560, 240], [740, 270]], 0xa894b4);
    g.fillStyle(0xffffff, 1); g.fillTriangle(280, 84, 320, 84, 300, 70); g.fillTriangle(212, 128, 230, 128, 220, 120);   // snow caps
    g.fillStyle(PAL.gold, 1); g.fillRect(286, 56, 28, 14); g.fillTriangle(282, 56, 318, 56, 300, 46);    // the palace on the summit
    g.fillStyle(0xfff0a0, 0.3); g.fillCircle(300, 60, 26);
    g.fillStyle(PAL.gold, 0.8); g.fillRect(540, 140, 14, 8); g.fillRect(110, 212, 12, 6);
  }

  /** The temple floor: three marble steps with a gold key pattern, set on a great cloud. */
  temple(g) {
    const P = this.floor, w = P.x2 - P.x1;
    for (let i = 0; i < 16; i++) {                                                                        // the cloud underneath
      const x = P.x1 - 40 + i * 34, y = 40 + Math.sin(i * 1.7) * 10, r = 30 + (i % 3) * 10;
      g.fillStyle(PAL.cloudDeep, 1); g.fillCircle(x, y + 10, r); g.fillStyle(PAL.cloudShade, 1); g.fillCircle(x, y, r); g.fillStyle(PAL.cloud, 1); g.fillCircle(x - 6, y - 8, r * 0.7);
    }
    for (let st = 2; st >= 0; st--) {                                                                     // the steps
      const y = 2 + st * 9, x1 = P.x1 - st * 8, x2 = P.x2 + st * 8;
      g.fillStyle(PAL.outline, 1); g.fillRect(x1 - 2, y - 2, x2 - x1 + 4, 13);
      g.fillStyle(st ? PAL.marbleMid : PAL.marble, 1); g.fillRect(x1, y, x2 - x1, 9);
      g.fillStyle(0xffffff, 1); g.fillRect(x1, y, x2 - x1, 2);
      g.fillStyle(PAL.marbleDark, 1); g.fillRect(x1, y + 7, x2 - x1, 2);
    }
    g.fillStyle(PAL.outline, 1); g.fillRect(P.x1 - 2, -3, w + 4, 6);
    g.fillStyle(PAL.marble, 1); g.fillRect(P.x1, -2, w, 4);
    for (let k = P.x1 + 2; k < P.x2 - 10; k += 10) { g.fillStyle(PAL.gold, 1); g.fillRect(k, 4, 8, 2); g.fillRect(k + 6, 4, 2, 4); g.fillRect(k + 2, 8, 6, 1); }   // a gold key pattern
    for (const x of [-60, 60]) { g.fillStyle(PAL.gold, 1); g.fillRect(x - 10, -14, 20, 12); g.fillStyle(PAL.fire, 1); g.fillRect(x - 6, -22, 12, 8); g.fillStyle(PAL.sun, 1); g.fillRect(x - 3, -26, 6, 6); }   // braziers
  }

  // ---------------------------------------------------------------- moving things
  /** Puts the three clouds on their orbit (carrying whoever's on them). */
  placeClouds(match) {
    for (const c of this.clouds) {
      const a = this.t * Math.PI * 2 / ORBIT.period + c.ph;
      const x = ORBIT.cx + Math.cos(a) * ORBIT.rx - ORBIT.w / 2, y = ORBIT.cy + Math.sin(a) * ORBIT.ry;
      if (match) moveTo(match, c, x, y); else { c.x1 = Math.round(x); c.x2 = c.x1 + ORBIT.w; c.y = Math.round(y); }
    }
  }

  /** Moves the clouds, ticks the columns' rebuild, runs the hazards and draws. */
  step(match) {
    this.t++;
    this.placeClouds(match);
    for (const c of this.cols) if (c.down && ++c.down > COLS.rebuild) { c.down = 0; sfx('ding', 0.5, 0.8); match.puff(c.x, -COLS.h / 2, PAL.gold, 12); }
    const out = this.cycle.run(match, []);
    const list = [this.floor, ...this.clouds];
    if (this.cycle.hz && this.cycle.hz.kind === 'chariot' && this.cycle.hz.live) list.push(this.car);
    if (list.length !== this.platforms.length) setPlatforms(this, match, list);
    this.notice.step();
    this.drawAll();
    return out;
  }

  // ---------------------------------------------------------------- hazards
  /** THUNDERBOLTS: three, one after another. */
  start_thunder(match, h) { h.title = 'THUNDERBOLTS!'; h.xs = []; }
  /** Each bolt's mark follows someone for a while, holds, then the bolt falls. */
  step_thunder(match, h, out) {
    const B = BOLT;
    for (let i = 0; i < 3; i++) {
      const at = B.first + i * B.every;
      if (h.t === at - B.aim) h.xs[i] = targetX(match, -230, 230);
      if (h.t > at - B.aim && h.t < at - 12) h.xs[i] += Math.sign(targetX(match, -230, 230, h.xs[i]) - h.xs[i]) * 1.2;   // (creeps after them)
      if (h.t === at) { sfx('thunder', 1, 0.9 + i * 0.1); match.shake(9, 6); match.puff(h.xs[i], 0, PAL.bolt, 10); }
      if (h.t >= at && h.t < at + B.strike - 4) out.push(hz(h.xs[i] - B.half, h.xs[i] + B.half, -440, 6, B.hit[0], B.hit[1], B.hit[2], B.hit[3], 'zeus' + h.id + '_' + i));
    }
    return h.t > B.first + 2 * B.every + B.strike + 20;
  }
  /** THE SUN CHARIOT: from one side. */
  start_chariot(match, h) { h.title = 'THE SUN CHARIOT!'; h.dir = Math.random() < 0.5 ? 1 : -1; h.x = -h.dir * 720; h.live = false; }
  /** Wind-up glow at its side, then it crosses: the car is a ledge (moving), the horses burn. */
  step_chariot(match, h, out) {
    const C = CHARIOT;
    if (h.t < C.warn) { if (h.t === 1) sfx('flame', 0.5, 0.6); return false; }
    if (!h.live) { h.live = true; sfx('whoosh', 0.7, 0.6); sfx('flame', 0.7, 0.8); moveTo(match, this.car, h.x - C.car / 2, C.y); }
    h.x += h.dir * C.speed;
    moveTo(match, this.car, h.x - C.car / 2, C.y);
    const hx = h.x + h.dir * (C.car / 2 + C.horses[0] / 2 + 6);
    out.push(hz(hx - C.horses[0] / 2, hx + C.horses[0] / 2, C.y - C.horses[1], C.y + 8, C.hit[0], C.hit[1], C.hit[2], C.hit[3], 'sun' + h.id, { dirX: h.dir }));
    if (h.t % 4 === 0) match.particles.push({ x: h.x - h.dir * 50, y: C.y + 6, vx: -h.dir * 1.5, vy: Math.random() - 0.5, life: 26, color: h.t % 8 ? PAL.fire : PAL.sun, size: 3, grav: -0.02 });
    if (Math.abs(h.x) > 760) { h.live = false; return true; }
    return false;
  }
  /** THE FALLING COLUMN: a standing column (the one nearest someone), falling toward the middle. */
  start_column(match, h) {
    const up = this.cols.filter((c) => !c.down);
    h.title = 'A COLUMN IS FALLING!';
    if (!up.length) { h.col = null; return; }
    const tx = targetX(match, -230, 230); h.col = up.reduce((a, b) => (Math.abs(b.x - tx) < Math.abs(a.x - tx) ? b : a));
    h.dir = h.col.x > 0 ? -1 : 1;
  }
  /** Wobble and crack, then it swings down across the floor (the hit runs along it), then it shatters. */
  step_column(match, h, out) {
    const C = COLS, c = h.col;
    if (!c) return true;
    if (h.t < C.warn) { if (h.t % 20 === 0) sfx('rumble', 0.4, 1.5); return false; }
    const u = Math.min(1, (h.t - C.warn) / C.fall), a = u * u * Math.PI / 2;
    h.a = a;
    if (u < 1) {
      const tx = c.x + h.dir * Math.sin(a) * C.h, ty = -Math.cos(a) * C.h;
      out.push(hz(Math.min(c.x, tx) - 10, Math.max(c.x, tx) + 10, Math.min(0, ty) - 10, 4, C.hit[0], C.hit[1], C.hit[2], C.hit[3], 'col' + h.id, { dirX: h.dir }));
      if (h.t === C.warn) sfx('clang', 0.6, 0.5);
      return false;
    }
    if (!c.down) {
      c.down = 1; sfx('bighit', 0.9, 0.5); sfx('glass', 0.4, 0.5); match.shake(10, 10);
      for (let i = 0; i < 18; i++) match.particles.push({ x: c.x + h.dir * (i / 18) * C.h, y: -6, vx: (Math.random() - 0.5) * 4, vy: -1 - Math.random() * 3, life: 30, color: i % 3 ? PAL.marble : PAL.marbleDark, size: 3, grav: 0.25 });
    }
    return true;
  }

  // ---------------------------------------------------------------- drawing (every frame)
  /** The sea of clouds, the columns, the orbiting clouds, the hazards. */
  drawAll() {
    const t = this.t, sea = this.seaG; sea.clear();
    for (let row = 0; row < 3; row++) {                                                                   // three rows of cloud tops, drifting
      for (let i = 0; i < 12; i++) {
        const x = ((i * 120 + t * (0.15 + row * 0.12)) % 1440) - 400, y = 290 + row * 24 + Math.sin(i * 1.3) * 6, r = 34 + row * 8;
        sea.fillStyle(row === 2 ? PAL.cloud : row ? PAL.cloudShade : PAL.cloudDeep, 1); sea.fillCircle(x, y, r); sea.fillCircle(x + r * 0.9, y + 6, r * 0.8);
        sea.fillRect(x - r, y, r * 2.8, 300);
      }
    }
    // the columns (one being knocked down is drawn by the hazard)
    const cg = this.colG; cg.clear();
    const h = this.cycle.hz;
    for (const c of this.cols) {
      if (c.down) { cg.fillStyle(PAL.marbleDark, 1); cg.fillRect(c.x - 12, -6, 24, 6); continue; }       // just its base, until it's rebuilt
      const falling = h && h.kind === 'column' && h.col === c;
      const a = falling ? (h.a || 0) : 0, wob = falling && h.t < COLS.warn ? Math.sin(t * 0.9) * 0.04 * (h.t / COLS.warn) : 0;
      this.columnAt(cg, c.x, 0, COLS.h, (a + wob) * (falling ? h.dir : 1), falling && h.t < COLS.warn);
    }
    // the orbiting clouds
    const g = this.cloudG; g.clear();
    for (const c of this.clouds) this.ledgeCloud(g, c.x1, c.y, c.x2 - c.x1);
    this.drawHazard();
  }

  /** A fluted column standing at (x, y) `h` tall, tipped `a` radians (+ = to the right); `cracked` = glowing cracks. */
  columnAt(g, x, y, h, a, cracked) {
    const sin = Math.sin(a), cos = Math.cos(a), seg = 10;
    for (let i = 0; i < h; i += seg) {
      const cx = x + sin * (i + seg / 2), cy = y - cos * (i + seg / 2);
      g.fillStyle(PAL.outline, 1); g.fillRect(cx - 10, cy - 6, 20, 12);
      g.fillStyle(PAL.marble, 1); g.fillRect(cx - 9, cy - 5, 18, 10);
      g.fillStyle(PAL.marbleMid, 1); g.fillRect(cx - 4, cy - 5, 2, 10); g.fillRect(cx + 3, cy - 5, 2, 10);
      g.fillStyle(PAL.marbleDark, 1); g.fillRect(cx + 6, cy - 5, 3, 10);
    }
    const tx = x + sin * h, ty = y - cos * h;
    g.fillStyle(PAL.outline, 1); g.fillRect(tx - 15, ty - 8, 30, 10); g.fillStyle(PAL.marble, 1); g.fillRect(tx - 14, ty - 7, 28, 8);
    g.fillStyle(PAL.gold, 1); g.fillRect(tx - 14, ty - 2, 28, 2);
    g.fillStyle(PAL.laurel, 1); g.fillRect(tx - 10, ty - 10, 6, 3); g.fillRect(tx + 4, ty - 10, 6, 3);
    if (cracked) { g.fillStyle(0xffe08a, 1); g.fillRect(x - 3, y - 40, 2, 14); g.fillRect(x - 1, y - 28, 6, 2); g.fillRect(x + 3, y - 26, 2, 10); }
  }

  /** A puffy cloud ledge with a flat top at (x, y), w wide. */
  ledgeCloud(g, x, y, w) {
    for (let i = 0; i < 5; i++) {                                                                         // a puffy belly under it
      const cx = x + 10 + i * (w - 20) / 4, r = 9 + (i % 2) * 3;
      g.fillStyle(PAL.cloudDeep, 1); g.fillCircle(cx, y + 12, r); g.fillStyle(PAL.cloudShade, 1); g.fillCircle(cx, y + 9, r - 1);
    }
    g.fillStyle(PAL.outline, 0.35); g.fillRect(x - 1, y - 2, w + 2, 2);
    g.fillStyle(PAL.cloud, 1); g.fillRect(x, y, w, 9);
    g.fillStyle(0xffffff, 1); g.fillRect(x + 2, y, w - 4, 2);
    g.fillStyle(PAL.gold, 0.8); g.fillRect(x + 4, y + 8, w - 8, 1);                                       // a gilded rim: a ledge, not a background cloud
  }

  /** The king of the gods in the clouds, the bolts and their marks, the chariot, the falling column's dust. */
  drawHazard() {
    const z = this.hzG, Z = this.zeusG, h = this.cycle.hz, t = this.t; z.clear(); Z.clear();
    if (!h) return;
    if (h.kind === 'thunder') {
      const k = Math.min(1, h.t / 30) * Math.min(1, (BOLT.first + 2 * BOLT.every + BOLT.strike + 20 - h.t) / 20);
      Z.fillStyle(0x5a5a8a, 0.45 * k); Z.fillCircle(320, 110, 110);                                       // a storm face in the clouds: brow, glowing eyes, beard
      Z.fillStyle(0x3a3a6a, 0.6 * k); Z.fillRect(250, 80, 140, 14);
      Z.fillStyle(PAL.bolt, k); Z.fillRect(270, 100, 26, 6); Z.fillRect(344, 100, 26, 6);
      Z.fillStyle(0x6a6a9a, 0.5 * k); for (let i = 0; i < 7; i++) Z.fillRect(258 + i * 18, 150, 12, 40 + (i % 3) * 14);
      for (let i = 0; i < 3; i++) {
        const at = BOLT.first + i * BOLT.every, x = h.xs[i];
        if (x === undefined) continue;
        if (h.t < at) { if (h.t % 12 < 8) { z.fillStyle(PAL.bolt, 1); z.fillRect(x - 12, -5, 24, 4); z.fillRect(x - 2, -30, 4, 16); z.fillRect(x - 2, -12, 4, 4); } z.fillStyle(PAL.bolt, 0.12); z.fillRect(x - BOLT.half, -440, BOLT.half * 2, 440); }
        else if (h.t < at + BOLT.strike) {
          const c = (h.t - at) % 4 < 2 ? 0xffffff : PAL.bolt;
          z.fillStyle(c, 1); let xx = x;
          for (let y = -440; y < 0; y += 22) { const nx = x + ((y / 22) % 2 ? -8 : 8); z.fillRect(Math.min(xx, nx) - 3, y, Math.abs(nx - xx) + 8, 24); xx = nx; }
          z.fillStyle(PAL.bolt, 0.3); z.fillRect(x - BOLT.half - 8, -440, BOLT.half * 2 + 16, 444);
        }
      }
    } else if (h.kind === 'chariot') {
      const C = CHARIOT, d = h.dir;
      if (!h.live) { if (h.t % 14 < 9) { const ex = -d * 300; z.fillStyle(PAL.fire, 1); z.fillRect(ex - 10, C.y - 30, 20, 4); z.fillRect(ex - 2, C.y - 50, 4, 14); z.fillRect(ex - 2, C.y - 32, 4, 2); } z.fillStyle(PAL.sun, 0.15); z.fillRect(-700, C.y - 50, 1400, 60); return; }
      const x = h.x, y = C.y;
      for (let i = 0; i < 8; i++) { z.fillStyle(i % 2 ? PAL.fire : PAL.sun, 0.5 - i * 0.05); z.fillRect(x - d * (60 + i * 26), y - 8 + Math.sin(t * 0.3 + i) * 4, 26, 10); }   // the fire trail
      z.fillStyle(PAL.sun, 0.25); z.fillCircle(x, y - 20, 70);
      // the car: a gold chariot with a sun disc, wheels turning
      z.fillStyle(PAL.outline, 1); z.fillRect(x - C.car / 2 - 2, y - 2, C.car + 4, 22);
      z.fillStyle(PAL.gold, 1); z.fillRect(x - C.car / 2, y, C.car, 18); z.fillStyle(PAL.goldDark, 1); z.fillRect(x - C.car / 2, y + 12, C.car, 6);
      z.fillStyle(PAL.sun, 1); z.fillCircle(x - d * 30, y - 16, 16); z.fillStyle(0xffffff, 1); z.fillCircle(x - d * 30, y - 16, 8);
      for (const wx of [x - 30, x + 30]) { z.fillStyle(PAL.outline, 1); z.fillCircle(wx, y + 20, 11); z.fillStyle(PAL.goldDark, 1); z.fillCircle(wx, y + 20, 9); z.fillStyle(PAL.gold, 1); const a = t * 0.3 * d; z.fillRect(wx + Math.cos(a) * 7 - 1, y + 20 + Math.sin(a) * 7 - 1, 3, 3); z.fillRect(wx - Math.cos(a) * 7 - 1, y + 20 - Math.sin(a) * 7 - 1, 3, 3); }
      // two horses of fire galloping ahead
      for (const k of [0, 1]) {
        const hx = x + d * (C.car / 2 + 26 + k * 34), hy = y - 6 - k * 4 + Math.sin(t * 0.5 + k) * 3;
        z.fillStyle(PAL.fire, 1); z.fillRect(hx - 18, hy - 8, 36, 16); z.fillRect(hx + d * 14, hy - 22, 10, 18);
        z.fillStyle(PAL.sun, 1); z.fillRect(hx + d * 18 - 4, hy - 28, 10, 8); z.fillRect(hx - 14, hy - 12, 6, 6);
        for (let l = 0; l < 4; l++) { z.fillStyle(PAL.fire, 1); z.fillRect(hx - 14 + l * 9, hy + 8, 4, 8 + Math.abs(Math.sin(t * 0.5 + l)) * 6); }
        z.fillStyle(0xffffff, 1); z.fillRect(hx + d * 20, hy - 25, 2, 2);
      }
    }
  }
}

/** The stage-select miniature: golden sky, the peak, the temple on its cloud, three cloud ledges. */
export function drawOlympusPreview(g, x, y, w, h) {
  const bh = h / PAL.sky.length;
  PAL.sky.forEach((c, i) => { g.fillStyle(c, 1); g.fillRect(x, y + i * bh, w, bh + 1); });
  const u = w / 100;
  g.fillStyle(0x8a7aa8, 1); g.fillTriangle(x + 20 * u, y + h * 0.7, x + 50 * u, y + h * 0.18, x + 80 * u, y + h * 0.7);
  g.fillStyle(0xffffff, 1); g.fillTriangle(x + 45 * u, y + h * 0.27, x + 55 * u, y + h * 0.27, x + 50 * u, y + h * 0.18);
  g.fillStyle(PAL.sun, 1); g.fillCircle(x + 78 * u, y + h * 0.62, 7 * u);
  g.fillStyle(PAL.cloud, 1); g.fillRect(x, y + h * 0.82, w, h * 0.18);
  const top = y + h * 0.68;
  g.fillStyle(PAL.cloudShade, 1); g.fillCircle(x + 30 * u, top + 6 * u, 8 * u); g.fillCircle(x + 70 * u, top + 6 * u, 8 * u);
  g.fillStyle(PAL.marble, 1); g.fillRect(x + 20 * u, top, 60 * u, 3 * u);
  g.fillStyle(PAL.gold, 1); g.fillRect(x + 20 * u, top + 3 * u, 60 * u, u);
  for (const cx of [24, 34, 64, 74]) { g.fillStyle(PAL.marble, 1); g.fillRect(x + cx * u, top - h * 0.22, 2.5 * u, h * 0.22); }
  for (const [cx, cy] of [[6, 0.5], [46, 0.36], [84, 0.48]]) { g.fillStyle(PAL.cloud, 1); g.fillRect(x + cx * u, y + h * cy, 12 * u, 2.5 * u); }
}

// LA ERUPCIÓN - one of THE LORD OF MICTLAN's attacks (act IV), in two halves:
//   CALAVERAS BOMBA  he blinks out and in, again and again, all over the arena (a neon puff where he leaves, another
//                    where he lands, an afterimage), and every time he lands he drops a sugar-skull BOMB with a lit fuse;
//                    each one falls to the floor (or a ledge), ticks and flashes faster, then blows up.
//   EL VOLCÁN        after the last blink he floats up high, throws his arms in the air and LAUGHS (¡JAJAJAJA!) - and
//                    the volcano behind Mictlan's temples boils over: lava fountains out of the crater and it lobs flaming
//                    METEORS one at a time in slow, high arcs at wherever you are, each with a warning ring on the ground
//                    where it'll land; they burst in lava when they hit.
// The volcano itself is painted into Mictlan's back layer (paintBack - `VOLC` is where its crater is), so the meteors
// leave exactly where you see it; its glow and smoke move every frame (drawVolcano), and it erupts with `eruptK`.
// Mixed in to ElmuenoBossStage (elmuenoBossStage.js) like his other topic files.
import { sfx } from '../audio/sfx.js';
import { P, INK } from './elmuenoBossStage.js';

const lerp = (a, b, k) => a + (b - a) * k;
const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
// the volcano (world space, behind the temples): its middle, its crater's height and half-width, its foot's half-width
export const VOLC = { x: -176, top: -206, crater: 30, foot: 158 };
// the blinks: how many by tier (NORMAL / HARD / NIGHTMARE), frames between them, frames he's gone for, how far from you he lands
const BLINK = { n: [6, 7, 8], gap: 30, gone: 9, near: [50, 170] };
// a skull bomb: its fuse (frames from landing to the blast), blast radius, hit [dmg, [angle, base, growth]], gravity
const BOMB = { fuse: 78, r: 44, hit: [9, [80, 4.6, 0.55]], grav: 0.32 };
// the volcano half: frames he laughs before it erupts, meteors by tier, frames between them, how long one flies, its
// arc's top (world y), blast radius and hit, how far ahead of you it leads
const ERUPT = { laugh: 46, n: [6, 8, 10], every: 30, fly: 104, peak: -300, r: 38, hit: [11, [75, 5.2, 0.65]], lead: 18 };

/** LA ERUPCIÓN: blink-teleports dropping skull bombs, then his laugh and the volcano's meteors. */
export class ElmuenoErupt {
  /** He starts blinking: sets up the attack's state (bombs and meteors live on in `this.ex` until they're done). */
  start_erupt(match, a) {
    this.countUp('erupt');
    const T = Math.min(2, (this.boss && this.boss.cfg.tier) || 0);
    a.st = 'blink'; a.i = 0; a.n = BLINK.n[T]; a.next = 6; a.m = 0; a.mn = ERUPT.n[T];
    this.ex = this.ex || { bombs: [], rocks: [] };
    this.word('¡CALAVERAS!', '#ff3ab8');
  }
  /** One frame of LA ERUPCIÓN: the blinks (each lands with a bomb), then the last blink, the laugh, the meteors. */
  atk_erupt(match, a) {
    const K = this.k, X = this.ex;
    if (a.st === 'blink') {
      if (a.t === a.next) { this.blinkOut(match); a.back = a.t + BLINK.gone; }
      if (a.t === a.back) {
        const tg = this.victim(match), last = a.i === a.n - 1;
        const side = Math.random() < 0.5 ? -1 : 1, d = BLINK.near[0] + Math.random() * (BLINK.near[1] - BLINK.near[0]);
        const x = last ? (tg && tg.x > 0 ? -140 : 140) : clamp((tg ? tg.x : 0) + side * d, -240, 240);
        this.blinkIn(match, x, tg);
        if (!last) { const j = this.joints(); X.bombs.push({ x: j.h1.x, y: j.h1.y, vx: (Math.random() - 0.5) * 1.6, vy: -2.4, t: 0, land: -1, id: 'xb' + this.t + a.i }); sfx('pop', 0.6, 1.4); }
        a.i++;
        if (last) { a.st = 'rise'; a.t0 = a.t; } else a.next = a.t + this.sp(BLINK.gap) - BLINK.gone;
      }
      if (!K.hidden) this.aim('xopen', 0.2);
      return false;
    }
    const f = a.t - a.t0;
    if (a.st === 'rise') {                                                                       // up high, arms to the sky, laughing
      this.aim('raise', 0.12); this.liftBoost = Math.min(60, (this.liftBoost || 0) + 2);
      K.jaw = 0.5 + 0.5 * Math.abs(Math.sin(f * 0.5));
      if (f === 4) { this.word('¡JAJAJAJA!', '#ffb84a'); sfx('laugh', 1, 0.55); sfx('rumble', 0.9, 0.6); match.shake(4, 30); }
      if (f === 24) sfx('laugh', 0.8, 0.5);
      this.eruptK = Math.min(1, (this.eruptK || 0) + 0.025);
      if (f >= ERUPT.laugh) { a.st = 'erupt'; a.t0 = a.t; a.next = a.t; sfx('geyser', 1, 0.5); sfx('bighit', 0.9, 0.5); match.shake(10, 20); this.word('¡EL VOLCÁN!', '#ff5a2a'); }
      return false;
    }
    if (a.st === 'erupt') {
      this.aim('raise', 0.1); K.jaw = 0.4 + 0.4 * Math.abs(Math.sin(f * 0.45)); this.eruptK = 1;
      if (a.m < a.mn && a.t >= a.next) {
        const tg = this.victim(match), tx = clamp((tg ? tg.x + (tg.vx || 0) * ERUPT.lead : 0), -255, 255);
        X.rocks.push({ x0: VOLC.x + (Math.random() - 0.5) * VOLC.crater, y0: VOLC.top, tx, ty: this.groundAt(tx, tg ? tg.y : 0), t: 0, fly: Math.round(this.sp(ERUPT.fly) * 1.35), spin: Math.random() * 6, id: 'xm' + this.t + a.m });
        sfx('flame', 0.8, 0.6 + Math.random() * 0.2); sfx('rumble', 0.5, 0.8); match.shake(3, 6);
        a.m++; a.next = a.t + this.sp(ERUPT.every);
        if (a.m % 3 === 1) sfx('laugh', 0.6, 0.5 + Math.random() * 0.1);
      }
      if (a.m >= a.mn && !X.rocks.length) { this.liftBoost = 0; return true; }
      return false;
    }
    return true;
  }
  /** He vanishes: a neon puff and an afterimage where he was. */
  blinkOut(match) {
    const j = this.joints(); this.ghost(); this.k.hidden = true;
    this.puffAt(match, j.chest.x, j.chest.y, 18); sfx('whoosh', 0.6, 1.6); sfx('glitch', 0.4, 1.2);
  }
  /** He appears at x (floating), facing you, in a neon puff. */
  blinkIn(match, x, tg) {
    const K = this.k; K.x = x; K.hidden = false; K.alpha = 1; this.faceTo(tg); this.vx = 0;
    const j = this.joints(); this.puffAt(match, j.chest.x, j.chest.y, 24); sfx('whoosh', 0.7, 0.8);
  }
  /** A burst of neon motes (pink / cyan by world) and bone dust. */
  puffAt(match, x, y, n) {
    const cols = this.world === 'dead' ? [P.neonC, 0x9a5aff, 0xffffff] : [P.neonP, 0xffb84a, 0xffffff];
    for (let i = 0; i < n; i++) { const q = Math.random() * Math.PI * 2, s = 1 + Math.random() * 3.5; match.particles.push({ x: x + Math.cos(q) * 6, y: y + Math.sin(q) * 10, vx: Math.cos(q) * s, vy: Math.sin(q) * s, life: 20 + Math.random() * 12, color: cols[i % 3], size: 2 + (i % 2), drag: 0.9 }); }
  }
  /** The top of the floor or ledge under x at or below y (where a bomb or a meteor comes to rest). */
  groundAt(x, y = -999) {
    let best = null;
    for (const p of this.platforms || []) if (x >= p.x1 && x <= p.x2 && p.y >= y - 4 && (best === null || p.y < best)) best = p.y;
    return best ?? 0;
  }

  /** Moves the bombs (falling, then ticking down to their blast) and the meteors (their arcs and impacts); pushes their hits. */
  stepErupt(match, out) {
    const X = this.ex;
    this.eruptK = lerp(this.eruptK || 0, this.boss && this.boss.atk && this.boss.atk.name === 'erupt' && this.boss.atk.st !== 'blink' ? 1 : 0, 0.04);
    if (!X) return;
    for (const b of X.bombs) {
      b.t++;
      if (b.land < 0) {
        b.vy += BOMB.grav; b.x += b.vx; b.y += b.vy;
        const gy = this.groundAt(b.x, b.y - b.vy - 8);
        if (b.y >= gy - 7) { b.y = gy - 7; b.land = b.t; sfx('clack', 0.6, 1.3); }
        continue;
      }
      const f = b.t - b.land;
      if (f === BOMB.fuse) {
        out.push(this.bhit(b.id, b.x - BOMB.r, b.y - BOMB.r, b.x + BOMB.r, b.y + BOMB.r * 0.6, ...BOMB.hit, { radial: true }));
        this.boom(match, b.x, b.y, BOMB.r, false); b.done = true;
      }
    }
    X.bombs = X.bombs.filter((b) => !b.done);
    for (const r of X.rocks) {
      r.t++;
      const p = this.rockAt(r, r.t / r.fly);
      r.x = p.x; r.y = p.y;
      if (r.t > r.fly * 0.55) out.push(this.bhit(r.id + 'f', r.x - 18, r.y - 18, r.x + 18, r.y + 18, ...ERUPT.hit));      // (it hurts on the way down too)
      if (r.t >= r.fly) {
        out.push(this.bhit(r.id, r.tx - ERUPT.r, r.ty - ERUPT.r * 1.4, r.tx + ERUPT.r, r.ty + 8, ...ERUPT.hit, { radial: true }));
        this.boom(match, r.tx, r.ty - 6, ERUPT.r, true); r.done = true;
      }
    }
    X.rocks = X.rocks.filter((r) => !r.done);
  }
  /** A meteor's place at k (0..1) of its flight: a slow, high parabola from the crater to its mark. */
  rockAt(r, k) {
    const x = lerp(r.x0, r.tx, k), base = lerp(r.y0, r.ty, k), top = ERUPT.peak - Math.min(r.y0, r.ty);
    return { x, y: base + top * 4 * k * (1 - k) };
  }
  /** A blast: a white flash, a ring, sparks (lava for a meteor, neon and bone for a bomb), a shake. */
  boom(match, x, y, r, lava) {
    const cols = lava ? [0xff5a1a, 0xffb84a, 0xffe07a, 0x2a0e10] : [P.neonP, P.neonC, 0xf4ecd8, 0xffb84a];
    match.particles.push({ shape: 'ring', x, y, vx: 0, vy: 0, life: 14, maxLife: 14, color: 0xffffff, grav: 0, r: 6, dr: r / 6 });
    for (let i = 0; i < 26; i++) { const q = Math.random() * Math.PI * 2, s = 1.5 + Math.random() * 4.5; match.particles.push({ x, y, vx: Math.cos(q) * s, vy: Math.sin(q) * s - (lava ? 2.5 : 1), life: 24 + Math.random() * 16, color: cols[i % 4], size: 2 + (i % 3), grav: lava ? 0.18 : 0.08, drag: 0.96 }); }
    sfx('bighit', lava ? 1 : 0.8, lava ? 0.55 : 0.8); match.shake(lava ? 8 : 5, 10);
  }
  /** Drops the attack's leftovers (an act change or a cutscene). */
  clearErupt() { this.ex = null; this.eruptK = 0; this.liftBoost = 0; }

  // ---------------------------------------------------------------- drawing
  /**
   * Every frame in Mictlan: the volcano's crater glowing and smoking, lava pulsing down its runnels - and while it
   * erupts (`eruptK`) a fountain of lava, a column of fire-lit smoke, lava blobs arcing out.
   */
  drawVolcano(g, gl, t) {
    const k = this.eruptK || 0, cx = VOLC.x, cy = VOLC.top, dead = this.world === 'dead';
    const hot = dead ? 0x9a5aff : 0xff5a1a, hot2 = dead ? P.neonC : 0xffb84a;
    for (let i = 0; i < 5; i++) { const q = ((t * 0.004 + i / 5) % 1); g.fillStyle(0x1a0a10, 0.35 * (1 - q)); g.fillCircle(cx + Math.sin(t * 0.01 + i) * 12 + q * 30, cy - 10 - q * (110 + k * 120), 14 + q * (26 + k * 30)); }
    gl.fillStyle(hot, 0.25 + 0.15 * Math.sin(t * 0.06) + k * 0.35); gl.fillEllipse(cx, cy + 4, VOLC.crater * 2.6 + k * 40, 18 + k * 16);
    for (const [ox, len] of [[-14, 70], [6, 110], [20, 60]]) {                                     // lava runnels pulsing down the slope
      const q = (t * 0.01 + ox) % 1; gl.fillStyle(hot2, 0.35 + k * 0.4); gl.fillCircle(cx + ox + q * ox * 1.8, cy + 8 + q * len, 2.5 + k * 1.5);
    }
    if (k < 0.02) return;
    for (let i = 0; i < 7; i++) {                                                                  // the fountain
      const q = ((t * 0.05 + i / 7) % 1), w = (i % 2 ? 1 : -1) * (6 + (i * 7) % 18);
      gl.fillStyle(i % 2 ? hot : hot2, k * (1 - q)); gl.fillCircle(cx + w * q * 2, cy - 4 - Math.sin(q * Math.PI) * (90 * k), 7 - q * 4);
    }
    this.flame(gl, cx, cy + 2, 18 * k, 70 * k + Math.sin(t * 0.3) * 8, t, hot);
    this.flame(gl, cx, cy + 2, 10 * k, 46 * k, t + 7, hot2);
    gl.fillStyle(hot, 0.12 * k); gl.fillCircle(cx, cy - 30, 110 * k);
  }
  /** The bombs (sugar skulls with a fizzing fuse, flashing faster as it burns down) and the meteors (flaming rocks, warning rings). */
  drawErupt(g, gl, b, t) {
    const X = this.ex; if (!X) return;
    for (const bm of X.bombs) {
      const f = bm.land < 0 ? 0 : bm.t - bm.land, left = BOMB.fuse - f, flash = bm.land >= 0 && (left < 24 ? t % 4 < 2 : left < 50 ? t % 10 < 4 : false);
      if (bm.land >= 0) { b.fillStyle(P.neonP, 0.12 + 0.2 * (f / BOMB.fuse)); b.fillEllipse(bm.x, bm.y + 7, BOMB.r * 2 * (f / BOMB.fuse), 10); }
      this.drawSugarSkull(g, bm.x, bm.y, 0.9, bm.land < 0 ? bm.t * 0.3 : 0);
      if (flash) { g.fillStyle(0xff3a3a, 0.55); g.fillCircle(bm.x, bm.y, 11); }
      const fx = bm.x + 4, fy = bm.y - 11, fl = Math.max(2, 10 * left / BOMB.fuse);           // the fuse, burning down
      g.lineStyle(2, INK, 1); g.lineBetween(bm.x + 1, bm.y - 8, fx + 2, fy - fl); g.lineStyle(0);
      gl.fillStyle(0xffe07a, 0.9); gl.fillCircle(fx + 2, fy - fl, 2.5 + (t % 3)); gl.fillStyle(0xff7a1a, 0.5); gl.fillCircle(fx + 2, fy - fl, 6);
    }
    for (const r of X.rocks) {
      const k = r.t / r.fly;
      b.lineStyle(3, 0xff5a1a, 0.4 + 0.6 * k); b.strokeEllipse(r.tx, r.ty - 2, ERUPT.r * 2 * (0.5 + 0.5 * k), 12); b.lineStyle(0);
      b.fillStyle(0xff3a1a, 0.15 + 0.25 * k * (t % 8 < 4 ? 1 : 0.5)); b.fillEllipse(r.tx, r.ty - 2, ERUPT.r * 1.6 * k, 9);
      const p = this.rockAt(r, Math.max(0, k - 0.04)), ang = Math.atan2(r.y - p.y, r.x - p.x);
      for (let i = 1; i <= 7; i++) { gl.fillStyle(i % 2 ? 0xff7a1a : 0xffd27a, 0.7 - i * 0.08); gl.fillCircle(r.x - Math.cos(ang) * i * 10, r.y - Math.sin(ang) * i * 10, 17 - i * 2); }
      this.flame(gl, r.x, r.y - 4, 12, 26 + Math.sin(t * 0.5) * 4, t, 0xff7a1a);   // its fire tail
      g.fillStyle(INK, 1); g.fillCircle(r.x, r.y, 17); g.fillStyle(0x3a1a14, 1); g.fillCircle(r.x, r.y, 15); g.fillStyle(0x5a2a1a, 1); g.fillCircle(r.x - 4, r.y - 4, 8);
      g.lineStyle(3, 0xff7a1a, 1); for (let i = 0; i < 4; i++) { const q = r.spin + r.t * 0.12 + i * 1.6; g.lineBetween(r.x + Math.cos(q) * 3, r.y + Math.sin(q) * 3, r.x + Math.cos(q) * 13, r.y + Math.sin(q) * 13); } g.lineStyle(0);
      gl.fillStyle(0xff5a1a, 0.45); gl.fillCircle(r.x, r.y, 26);
    }
  }
}

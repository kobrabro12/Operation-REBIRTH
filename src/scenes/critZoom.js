// CRITICAL ZOOM (like Smash's): when a hit is going to KO - or is simply huge - the match freezes for a moment and the
// camera slams in on whoever got hit: a white flash, the world goes dark round them, speed lines rush in, an impact
// star cracks out behind them in the attacker's colour, a deep boom; then time snaps back in a short slow-motion as they
// fly. MatchScene calls `check()` from applyHit, `step()` at the top of tick (true = the match is held), `cam()` from
// updateCamera, `draw()` every frame, `timeScale()` for the slow-motion.
// The KO guess (`willKO`) runs the hit's launch forward with the same physics the fighter will use (launch decay,
// hitstun gravity, fall cap) and asks whether it leaves a blast zone before stopping or landing on a solid platform.
import { VIEW_W, VIEW_H, PHYS, BLAST } from '../config.js';
import { sfx } from '../audio/sfx.js';

const W = VIEW_W, H = VIEW_H;
// when it fires: knockback at least `bigKb` even if it won't KO; a predicted KO needs knockback of at least `koKb` (so a
// weak poke off the ledge doesn't trigger it); `cooldown` ticks before it can fire again; how far ahead the KO guess looks
const CRIT = { bigKb: 15, koKb: 6, cooldown: 120, look: 200 };
// how it plays: frozen ticks, the zoom (it pushes from `zoom` to `zoom2` while frozen), the dark ring's radius (px on
// screen), flash length, then slow motion (match speed, ticks)
const SHOW = { hold: 42, zoom: 2.5, zoom2: 2.9, ring: 150, ring2: 104, flash: 5, slow: 0.35, slowTicks: 26, lines: 46 };

/** The CRITICAL ZOOM for one match (see the top of the file): MatchScene makes one and calls it every tick / frame. */
export class CritZoom {
  constructor(m) {
    this.m = m; this.on = null; this.cool = 0; this.slow = 0;
    this.g = m.add.graphics().setDepth(42); m.addUI(this.g);
  }

  /** Does a launch of (lx, ly) from (x, y) carry the fighter out of a blast zone? Returns true if the run-forward crosses
   *  one before the launch dies out and they come to rest on something solid. */
  willKO(t, lx, ly, stun) {
    let x = t.x, y = t.y, vy = 0;
    const solids = (this.m.stage.platforms || []).filter((p) => p.solid);
    for (let i = 0; i < CRIT.look; i++) {
      const g = i < stun ? PHYS.gravity * PHYS.hitstunGravity : PHYS.gravity;
      vy = Math.min(PHYS.maxFall, vy + g);
      const lm = Math.hypot(lx, ly);
      if (lm > 0) { const nm = Math.max(0, lm - PHYS.launchDecay); lx *= nm / lm; ly *= nm / lm; }
      const py = y; x += lx; y += vy + ly;
      if (x < BLAST.left || x > BLAST.right || y > BLAST.bottom || (y < BLAST.top && i < stun + 10)) return true;
      if (y > py && solids.some((p) => x >= p.x1 && x <= p.x2 && py <= p.y && y >= p.y)) return false;   // landed on the stage
      if (i > stun && Math.abs(lx) + Math.abs(ly) < 0.3 && Math.abs(x) < 360) return false;               // the launch is spent and they're over the stage
    }
    return false;
  }

  /** A hit just landed: fire the critical zoom if it's a huge one or it's going to KO. */
  check(t, kb, owner) {
    const m = this.m;
    if (m.demo || this.on || this.cool > 0 || !owner || owner === t || !t.alive || m.over) return;
    const ko = kb >= CRIT.koKb && (m.mode === 'stamina' ? t.hp <= 0 : this.willKO(t, t.lx, t.ly, t.hitstun));
    if (!ko && kb < CRIT.bigKb) return;
    this.start(t, owner, ko);
  }

  /** Freeze, flash and slam the camera in on `t`. */
  start(t, owner, ko) {
    const m = this.m, c = t.center();
    const col = owner.pal ? owner.pal.light : 0xffd040, col2 = owner.pal ? owner.pal.core : 0xffffff;
    this.on = { t: 0, f: t, x: c.x, y: c.y, col, col2, ko, ang: Math.atan2(t.ly, t.lx), seed: Math.random() * 100,
      sparks: Array.from({ length: 18 }, (_, i) => ({ a: (i / 18) * Math.PI * 2 + Math.random() * 0.3, d: 14 + Math.random() * 10, v: 3 + Math.random() * 4 })) };
    this.cool = CRIT.cooldown;
    if (!(owner.webByte && owner.webByte('crit'))) sfx('crit', 1, ko ? 0.9 : 1.05);   // (WEB WARRIOR plays his own `crit` sound byte when he has one)
    sfx('bighit', 0.8, 0.6);
    m.shake(10, 6);
  }

  /** One tick. True while the match is frozen for the zoom (MatchScene then only runs effects). */
  step() {
    if (this.cool > 0) this.cool--;
    if (this.slow > 0) this.slow--;
    const C = this.on; if (!C) return false;
    C.t++;
    if (C.t === SHOW.hold - 8) sfx('critwhoosh', 0.7, 1);
    if (C.t >= SHOW.hold) { this.on = null; this.slow = SHOW.slowTicks; this.g.clear(); return false; }
    return true;
  }

  /** How fast the match runs (the slow motion right after the zoom). */
  timeScale() { return this.slow > 0 ? SHOW.slow + (1 - SHOW.slow) * (1 - this.slow / SHOW.slowTicks) ** 2 : 1; }

  /** The camera while it's on: { zoom, x, y } (snapped, no easing), or null. */
  cam() {
    const C = this.on; if (!C) return null;
    const k = C.t / SHOW.hold, z = SHOW.zoom + (SHOW.zoom2 - SHOW.zoom) * (1 - (1 - k) ** 2);
    const j = C.t < 6 ? (6 - C.t) * 1.2 : 0;                                                     // (a jolt as it slams in)
    return { zoom: z, x: C.x + (Math.random() - 0.5) * j, y: C.y + (Math.random() - 0.5) * j };
  }

  /** Draw the overlay: the dark ring round them, speed lines, the impact star, the flash, the bars. */
  draw() {
    const C = this.on, g = this.g; g.clear(); if (!C) return;
    const m = this.m, v = m.worldCam.worldView, z = m.worldCam.zoom;
    const sx = (C.x - v.x) * z, sy = (C.y - v.y) * z, t = C.t;
    const fadeOut = Math.min(1, (SHOW.hold - t) / 6);
    const R = SHOW.ring + (SHOW.ring2 - SHOW.ring) * Math.min(1, t / 10);
    // the dark: everything but a circle round them, as a fan of quads out to past the corners
    const N = 40, far = 900;
    g.fillStyle(0x05030c, 0.78 * fadeOut);
    for (let i = 0; i < N; i++) {
      const a0 = (i / N) * Math.PI * 2, a1 = ((i + 1) / N) * Math.PI * 2;
      g.fillPoints([{ x: sx + Math.cos(a0) * R, y: sy + Math.sin(a0) * R }, { x: sx + Math.cos(a0) * far, y: sy + Math.sin(a0) * far },
        { x: sx + Math.cos(a1) * far, y: sy + Math.sin(a1) * far }, { x: sx + Math.cos(a1) * R, y: sy + Math.sin(a1) * R }], true);
    }
    // speed lines rushing in toward them (thin wedges, the attacker's colour and white)
    for (let i = 0; i < SHOW.lines; i++) {
      const a = (i / SHOW.lines) * Math.PI * 2 + Math.sin(C.seed + i * 7.1) * 0.08, ph = ((t * 0.09 + Math.sin(C.seed + i) * 0.5) % 1 + 1) % 1;
      const r0 = R + 10 + ph * 40 + (i % 3) * 16, r1 = r0 + 90 + (i % 5) * 50, w = 0.012 + (i % 4) * 0.006;
      g.fillStyle(i % 3 ? 0xffffff : C.col, (0.25 + 0.4 * (1 - ph)) * fadeOut);
      g.fillTriangle(sx + Math.cos(a) * r0, sy + Math.sin(a) * r0, sx + Math.cos(a - w) * r1, sy + Math.sin(a - w) * r1, sx + Math.cos(a + w) * r1, sy + Math.sin(a + w) * r1);
    }
    // the ring's rim: a hot edge in their colour that pulses
    g.lineStyle(3, C.col, 0.9 * fadeOut); g.strokeCircle(sx, sy, R + Math.sin(t * 0.6) * 1.5);
    g.lineStyle(1, 0xffffff, 0.8 * fadeOut); g.strokeCircle(sx, sy, R - 3);
    // the impact star: jagged spikes cracking out from just behind them, longest along the launch
    const grow = Math.min(1, t / 4), spikes = 12;
    for (let i = 0; i < spikes; i++) {
      const a = C.ang + (i / spikes) * Math.PI * 2 + (i % 2 ? 0.12 : 0);
      const along = Math.abs(Math.cos(a - C.ang)), L = (34 + along * 50 + (i % 3) * 8) * grow, w = 0.16;
      const p = [{ x: sx + Math.cos(a - w) * 14, y: sy + Math.sin(a - w) * 14 }, { x: sx + Math.cos(a) * L, y: sy + Math.sin(a) * L }, { x: sx + Math.cos(a + w) * 14, y: sy + Math.sin(a + w) * 14 }];
      g.fillStyle(C.col, 0.55 * fadeOut); g.fillPoints(p, true);
      g.fillStyle(0xffffff, 0.7 * fadeOut); g.fillTriangle(p[0].x * 0.5 + sx * 0.5, p[0].y * 0.5 + sy * 0.5, sx + Math.cos(a) * L * 0.7, sy + Math.sin(a) * L * 0.7, p[2].x * 0.5 + sx * 0.5, p[2].y * 0.5 + sy * 0.5);
    }
    // sparks flying out of the hit (slowed right down - time is nearly stopped)
    for (const s of C.sparks) {
      const d = s.d + s.v * t * 1.6;
      if (d > R + 40) continue;
      g.fillStyle(s.v > 5 ? 0xffffff : C.col2, fadeOut); g.fillRect(sx + Math.cos(s.a) * d - 1, sy + Math.sin(s.a) * d - 1, 3, 3);
    }
    // a shockwave ring on the first frames
    if (t < 14) { g.lineStyle(4 - t * 0.25, 0xffffff, 1 - t / 14); g.strokeCircle(sx, sy, 20 + t * 9); }
    // cinema bars slide in
    const bar = 34 * Math.min(1, t / 6) * fadeOut;
    g.fillStyle(0x000000, 1); g.fillRect(0, 0, W, bar); g.fillRect(0, H - bar, W, bar);
    if (C.ko) { g.fillStyle(C.col, fadeOut); g.fillRect(0, bar - 2, W * Math.min(1, t / 8), 2); g.fillRect(W * (1 - Math.min(1, t / 8)), H - bar, W, 2); }
    // the flash: white, then a frame of their colour
    if (t <= SHOW.flash) { g.fillStyle(t < 3 ? 0xffffff : C.col, (1 - t / (SHOW.flash + 1)) * 0.9); g.fillRect(0, 0, W, H); }
  }

  /** Clears everything (a restart or the match ending). */
  cleanup() { this.on = null; this.slow = 0; this.g.clear(); }
}

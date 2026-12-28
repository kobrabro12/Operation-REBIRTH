// EL PUÑO VOLADOR - THE FLYING FIST: DON ELMUENO's charged super-punch in act II, EL LUCHADOR (mixed in to
// ElmuenoBossStage like his other topic files; state `this.pf`, drawn by `drawFist` from render, cleared by `clearFist`).
//   THE CHARGE: ¡AGÁRRATE, AMIGO! He drops into a deep stance and cocks his fist back while a ball of marigold fire grows
//   in it. Petals and sparks spiral in, rings of light close on his fist, cracks spread under his feet and chunks of the
//   cemetery floor lift off and float. Three levels, each with a flash and a call: ¡UNO! ¡DOS! ¡TRES! A dashed line from his
//   fist tracks you - and LOCKS red.
//   THE FLIGHT: a sonic boom and he rockets fist-first along the line - wherever you were, ledges and air included -
//   trailing flames, afterimages and speed lines. Everything in his path is hit hard.
//   THE IMPACT: where he stops (the floor, the arena's end) - ¡KABOOM!: a crater of fire, a ring, two shockwaves along the
//   floor (jump them) and rubble flying. Then he stands there, his fist smoking. On NIGHTMARE he turns and does it again.
import { sfx } from '../audio/sfx.js';
import { P, DM } from './elmuenoBossStage.js';

const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
const lerp = (a, b, k) => a + (b - a) * k;
// the charge (frames, by tier), the last share of it with the aim locked, flight speed (px a frame) and longest flight,
// how far up/down he'll aim (the y of the aim's unit vector), the hit, the impact's blast and shockwaves, the cool-down,
// flights by tier
const FIST = { charge: [96, 84, 72], lock: 0.3, v: 13, maxF: 60, upMax: 0.62, downMax: 0.35, hit: [17, [38, 7, 0.95]],
  blast: { r: 56, hit: [11, [70, 6, 0.7]] }, wave: { v: 6, life: 50, h: 26, hit: [8, [55, 4.8, 0.55]] }, after: 46, shots: [1, 1, 2] };

/** EL PUÑO VOLADOR: the charge, the flight, the impact. */
export class ElmuenoFist {
  /** The fist's effects (made on first use): the fireball, spiral, rings, cracks, rubble, flight trail, impact. */
  fistFx() { return this.pf || (this.pf = { ball: 0, spiral: [], rings: [], cracks: [], rocks: [], trail: [], booms: [], aim: null, lines: 0 }); }

  /** ¡AGÁRRATE, AMIGO! He plants his feet and starts the charge. */
  start_fist(match, a) {
    this.countUp('fist');
    const tier = Math.min(2, (this.boss && this.boss.cfg && this.boss.cfg.tier) || 0);
    a.st = 'charge'; a.len = this.sp(FIST.charge[tier]); a.lvl = 0; a.shots = FIST.shots[tier]; a.n = 0;
    const F = this.fistFx(); F.ball = 0; F.cracks = []; F.rocks = [];
    this.faceTo(this.victim(match) || { x: 0 });
    for (let i = 0; i < 7; i++) { const ang = -Math.PI + (i / 6) * Math.PI; F.cracks.push({ ang: ang * 0.5 + (this.k.dir > 0 ? 0 : Math.PI), len: 0, max: 30 + Math.random() * 40, kinks: [Math.random() - 0.5, Math.random() - 0.5] }); }
    this.say('¡AGÁRRATE, AMIGO!', 'DON ELMUENO', 50); this.word('¡PUÑO VOLADOR!', '#ff9a1a'); sfx('roar', 0.5, 1.2); sfx('limitready', 0.6, 0.6);
  }
  /** One frame of EL PUÑO VOLADOR. */
  atk_fist(match, a, out) {
    const K = this.k, F = this.fistFx(), tg = this.victim(match), j = this.joints();
    if (a.st === 'charge') {
      this.aim('cocked', 0.12); this.faceTo(tg || { x: 0 });
      const q = a.t / a.len; F.ball = q;
      const lvl = Math.floor(q * 3 + 0.001);
      if (lvl > a.lvl && lvl <= 3) { a.lvl = lvl; this.flashW = 4; sfx('limitready', 0.7, 0.8 + lvl * 0.25); sfx('bighit', 0.4, 1.6 - lvl * 0.2); match.shake(2 + lvl * 2, 8); this.word(['', '¡UNO!', '¡DOS!', '¡TRES!'][lvl], ['', '#ffc23a', '#ff9a1a', '#ff3a2a'][lvl]); F.rings.push({ r: 70, life: 20, big: true }); }
      if (a.t % Math.max(4, 14 - a.lvl * 4) === 0) F.rings.push({ r: 60 + a.lvl * 10, life: 18 });
      for (let i = 0; i < 2 + a.lvl; i++) { const ang = Math.random() * Math.PI * 2; F.spiral.push({ ang, r: 70 + Math.random() * 40, c: [P.mari, P.mari2, 0xff5a2a, 0xffffff, P.pink][Math.floor(Math.random() * 5)], petal: Math.random() < 0.4 }); }
      if (a.t % 5 === 0 && F.rocks.length < 18) F.rocks.push({ x: K.x + (Math.random() - 0.5) * 140, y: -2, vy: -0.4 - Math.random() * 0.8, rot: Math.random() * 6, s: 2 + Math.random() * 4, life: 0 });
      for (const c of F.cracks) c.len = Math.min(c.max, c.len + 0.9);
      if (a.t % 8 === 0) sfx('rumble', 0.25 + q * 0.3, 1.4 - q * 0.6);
      if (a.t % 3 === 0) match.shake(1 + q * 2, 3);
      const fx = j.h1.x, fy = j.h1.y;                                                                 // the aim: tracks you, then locks
      if (q >= 1 - FIST.lock && !a.lock) { a.lock = true; sfx('warn', 0.7, 1.2); }
      if (!a.lock && tg) a.aim = { x: tg.x, y: tg.y - 26 };
      if (a.aim) F.aim = { x1: fx, y1: fy, x2: a.aim.x, y2: a.aim.y, lock: !!a.lock, t: a.t };
      if (a.t >= a.len) this.fistLaunch(match, a);
      return false;
    }
    if (a.st === 'fly') {
      const f = a.t - a.t0;
      this.aim('fly', 0.4);
      K.x = clamp(K.x + a.vx, -DM.range - 20, DM.range + 20); K.y = Math.min(0, K.y + a.vy);
      if (f % 2 === 0) this.ghost(f % 4 ? P.mari : 0xff3a2a);
      const fx = j.h1.x, fy = j.h1.y;
      for (let i = 0; i < 3; i++) F.trail.push({ x: fx - a.vx * (0.3 * i) + (Math.random() - 0.5) * 8, y: fy - a.vy * 0.3 * i + (Math.random() - 0.5) * 8, life: 18 + Math.random() * 10, r: 6 + Math.random() * 6, c: [0xffffff, P.mari, 0xff5a2a, P.mari2][Math.floor(Math.random() * 4)] });
      F.lines = 1;
      out.push(this.bhit('pf' + a.id + '_' + a.n, Math.min(fx, j.hip.x) - 24, Math.min(fy, j.head.y) - 20, Math.max(fx, j.hip.x) + 24, Math.max(fy, j.hip.y) + 24, ...FIST.hit, { dirX: Math.sign(a.vx) || K.dir }));
      if (f % 6 === 0) sfx('flame', 0.3, 1.4);
      const wall = Math.abs(K.x) >= DM.range + 20, floor = a.vy > 0 && K.y >= 0 && f > 2;
      if (wall || floor || f >= FIST.maxF) this.fistImpact(match, a, out, fx, fy, floor);
      return false;
    }
    if (a.st === 'impact') {
      const f = a.t - a.t0;
      F.lines = Math.max(0, F.lines - 0.1);
      if (K.y < 0) { a.fall = (a.fall || 0) + 0.6; K.y = Math.min(0, K.y + a.fall); this.aim('air', 0.2); if (K.y >= 0) { sfx('land', 0.8, 0.7); this.dirt(match, K.x); } }
      else this.aim(f < 20 ? 'punch' : 'stance', 0.15);
      if (f % 6 === 0 && f < FIST.after) F.trail.push({ x: j.h1.x, y: j.h1.y - 4, life: 30, r: 4, c: 0x8a8090, smoke: true });   // his fist smoking
      K.x = clamp(K.x, -DM.range, DM.range);
      if (f >= this.sp(FIST.after) && K.y >= 0) {
        if (a.n < a.shots) { a.st = 'charge'; a.t = 0; a.len = this.sp(36); a.lvl = 2; a.lock = false; a.aim = null; this.word('¡OTRA!', '#ff3a2a'); sfx('roar', 0.5, 1.4); return false; }
        F.lines = 0; F.ball = 0; F.aim = null; return true;
      }
      return false;
    }
    return true;
  }
  /** The sonic boom: he leaves the ground along the locked line. */
  fistLaunch(match, a) {
    const K = this.k, F = this.fistFx(), j = this.joints(), tgt = a.aim || { x: K.x + K.dir * 200, y: -30 };
    let ux = tgt.x - j.h1.x, uy = tgt.y - j.h1.y; const L = Math.hypot(ux, uy) || 1; ux /= L; uy /= L;
    uy = clamp(uy, -FIST.upMax, FIST.downMax); if (K.y >= -2 && uy > -0.12) uy = 0;   // (from the ground, a low aim is a dash along the floor)
    if (Math.abs(ux) < 0.5) ux = Math.sign(ux || K.dir) * 0.5;
    const M = Math.hypot(ux, uy); ux /= M; uy /= M;
    a.vx = ux * FIST.v; a.vy = uy * FIST.v; K.dir = Math.sign(ux) || K.dir;
    a.st = 'fly'; a.t0 = a.t; a.n++;
    F.ball = 1; F.aim = null; F.spiral = []; F.booms.push({ x: j.h1.x, y: j.h1.y, r: 10, life: 22, ux, uy });
    this.flashW = 6; match.shake(10, 12); sfx('critwhoosh', 1, 0.9); sfx('bighit', 0.8, 0.7); sfx('roar', 0.6, 1.3);
    this.word('¡VUELA, PUÑO!', '#ffc23a');
  }
  /** ¡KABOOM!: the crater of fire where the flight ends, a ring, two shockwaves along the floor, rubble. */
  fistImpact(match, a, out, fx, fy, floor) {
    const F = this.fistFx(), K = this.k, gy = K.y >= -4 || floor ? 0 : null;
    a.st = 'impact'; a.t0 = a.t; a.fall = 0;
    out.push(this.bhit('pfb' + a.id + '_' + a.n, fx - FIST.blast.r, fy - FIST.blast.r, fx + FIST.blast.r, fy + FIST.blast.r, ...FIST.blast.hit, { radial: true }));
    F.booms.push({ x: fx, y: fy, r: 14, life: 30, big: true });
    for (let i = 0; i < 26; i++) { const ang = Math.random() * Math.PI * 2, s = 2 + Math.random() * 5; F.trail.push({ x: fx, y: fy, vx: Math.cos(ang) * s, vy: Math.sin(ang) * s - 1, life: 26 + Math.random() * 14, r: 5 + Math.random() * 7, c: [0xffffff, P.mari, 0xff5a2a, P.mari2, P.pink][i % 5] }); }
    for (let i = 0; i < 12; i++) F.rocks.push({ x: fx, y: Math.min(fy, -4), vx: (Math.random() - 0.5) * 7, vy: -3 - Math.random() * 5, rot: Math.random() * 6, s: 3 + Math.random() * 4, life: 0, fly: true });
    if (gy !== null) { this.slamWaves(match, fx, FIST.wave, null); this.dirt(match, fx - 30); this.dirt(match, fx + 30); }
    this.flashW = 8; match.shake(18, 22); sfx('bighit', 1, 0.45); sfx('geyser', 0.8, 0.8); sfx('rumble', 0.8, 0.6);
    this.word('¡KABOOM!', '#ff3a2a'); this.petalBurst(match, fx, Math.min(fy, -20));
    F.cracks = F.cracks.map((c) => ({ ...c, len: 0 })); F.crater = { x: fx, life: 140 };
  }
  /** Clears the fist's effects (a cutscene, an act change). Its effects age as they're drawn (`drawFist`). */
  clearFist() { this.pf = null; }

  /** Draws the fist: the cracks and rubble, the closing rings and spiral, the fireball in his fist, the locked aim line,
   * the flight's flame cone, speed lines and trail, the sonic booms, the crater. `g` = in front, `b` = behind, `gl` = glows. */
  drawFist(g, b, gl, t) {
    const F = this.pf; if (!F) return;
    const K = this.k, A = this.boss && this.boss.atk, flying = A && A.name === 'fist' && A.st === 'fly', charging = A && A.name === 'fist' && A.st === 'charge';
    const j = (charging || flying || F.ball > 0) ? this.joints() : null;
    if (F.crater) { const c = F.crater, k = c.life / 140; b.fillStyle(0x1a0c08, 0.7 * k); b.fillEllipse(c.x, 2, 70, 9); gl.fillStyle(P.mari, 0.35 * k); gl.fillEllipse(c.x, 0, 80, 14); for (let i = 0; i < 5; i++) this.flame(g, c.x - 28 + i * 14, 0, 4, (10 + Math.sin(t * 0.3 + i) * 4) * k, t + i * 9, P.mari); if (--c.life <= 0) F.crater = null; }
    if (charging) {
      for (const c of F.cracks) {                                                                     // cracks spreading under his feet, glowing
        let x = K.x, y = 0; const ux = Math.cos(c.ang), seg = c.len / 3;
        b.lineStyle(2, 0x1a0c08, 1); gl.lineStyle(3, P.mari, 0.5 * F.ball);
        for (let s = 0; s < 3; s++) { const nx = x + ux * seg + (c.kinks[s % 2] || 0) * 6, ny = 1 + (s % 2) * 1.5; b.lineBetween(x, y + 1, nx, ny); gl.lineBetween(x, y + 1, nx, ny); x = nx; y = ny - 1; }
        b.lineStyle(0); gl.lineStyle(0);
      }
    }
    for (const r of F.rocks) {                                                                       // rubble: floating up during the charge, flying at the impact
      r.life++; r.rot += 0.05;
      if (r.fly) { r.vy += 0.3; r.x += r.vx; r.y += r.vy; if (r.y > 0) { r.y = 0; r.dead = true; } }
      else { r.y += r.vy; r.vy *= 0.985; if (!charging) { r.vy += 0.5; if (r.y > 0) r.dead = true; } }
      if (r.life > 200) r.dead = true;
      const c = Math.cos(r.rot), s = Math.sin(r.rot), pts = [[-1, -0.7], [0.8, -1], [1, 0.6], [-0.5, 1]].map(([x, y]) => ({ x: r.x + (x * c - y * s) * r.s, y: r.y + (x * s + y * c) * r.s }));
      this.poly(g, pts, 0x8a7a8a, 1, 1);
    }
    F.rocks = F.rocks.filter((r) => !r.dead);
    if (j && F.aim) {                                                                                 // the aim line: dashed, tracking; red and solid once locked
      const A2 = F.aim, L = Math.hypot(A2.x2 - A2.x1, A2.y2 - A2.y1) || 1, n = Math.floor(L / 12);
      for (let i = 0; i < n; i++) { if (!A2.lock && (i + Math.floor(t / 3)) % 2) continue; const k0 = i / n, k1 = (i + 0.6) / n; g.lineStyle(A2.lock ? 3 : 2, A2.lock ? 0xff2a2a : 0xffc23a, A2.lock ? 0.9 : 0.6); g.lineBetween(lerp(A2.x1, A2.x2, k0), lerp(A2.y1, A2.y2, k0), lerp(A2.x1, A2.x2, k1), lerp(A2.y1, A2.y2, k1)); }
      g.lineStyle(0);
      if (A2.lock) { g.lineStyle(2, 0xff2a2a, 0.9); g.strokeCircle(A2.x2, A2.y2, 12 + Math.sin(t * 0.6) * 3); g.lineBetween(A2.x2 - 18, A2.y2, A2.x2 - 8, A2.y2); g.lineBetween(A2.x2 + 8, A2.y2, A2.x2 + 18, A2.y2); g.lineStyle(0); }
    }
    for (const R of F.rings) {                                                                       // rings of light closing on his fist
      if (!j) break; R.life--; const k = R.life / 20, r = R.r * k + 6;
      gl.lineStyle(R.big ? 4 : 2, R.big ? 0xffffff : P.mari, 0.8 * (1 - k * 0.5)); gl.strokeCircle(j.h1.x, j.h1.y, r); gl.lineStyle(0);
    }
    F.rings = F.rings.filter((R) => R.life > 0);
    if (j) for (const p of F.spiral) {                                                               // petals and sparks spiralling into his fist
      p.ang += 0.18; p.r *= 0.9;
      const x = j.h1.x + Math.cos(p.ang) * p.r, y = j.h1.y + Math.sin(p.ang) * p.r * 0.8;
      if (p.petal) { g.fillStyle(p.c, 1); g.fillEllipse(x, y, 5, 3); } else { gl.fillStyle(p.c, 0.9); gl.fillRect(x - 1, y - 1, 2, 2); }
    }
    F.spiral = F.spiral.filter((p) => p.r > 4);
    if (j && F.ball > 0) {                                                                           // the fireball in his fist (a flame cone streaming back while he flies)
      const r = 5 + F.ball * 13 + Math.sin(t * 0.7) * 1.5, x = j.h1.x, y = j.h1.y;
      gl.fillStyle(P.mari, 0.35); gl.fillCircle(x, y, r * 2.4); gl.fillStyle(0xff5a2a, 0.4); gl.fillCircle(x, y, r * 1.5);
      if (flying) { const d = this.k.dir, vy = (A.vy || 0) / FIST.v; for (let i = 0; i < 6; i++) { const back = 14 + i * 12, w = r * (1 - i / 7); g.fillStyle([0xffffff, 0xffe08a, P.mari, P.mari, 0xff5a2a, P.mari2][i], 0.9 - i * 0.1); g.fillEllipse(x - d * back * 0.8 - vy * 0, y - vy * back * 0.8 + Math.sin(t * 0.8 + i) * 2, w * 1.6, w * 1.2); } }
      g.fillStyle(0xff5a2a, 1); g.fillCircle(x, y, r); g.fillStyle(P.mari, 1); g.fillCircle(x, y, r * 0.75); g.fillStyle(0xffe08a, 1); g.fillCircle(x, y, r * 0.48); g.fillStyle(0xffffff, 1); g.fillCircle(x, y, r * 0.25);
      for (let i = 0; i < 6; i++) { const ang = t * 0.2 + i * 1.05; this.flame(g, x + Math.cos(ang) * r * 0.7, y + Math.sin(ang) * r * 0.7, 2 + F.ball * 2, 6 + F.ball * 10, t + i * 5, P.mari); }
    }
    if (flying && F.lines > 0) {                                                                     // speed lines streaming past him
      const vx = A.vx / FIST.v, vy = A.vy / FIST.v;
      for (let i = 0; i < 14; i++) { const off = ((i * 37 + t * 9) % 160) - 80, side = ((i * 53) % 120) - 60, cx = K.x - vx * off - vy * side, cy = -60 + K.y - vy * off + vx * side; g.lineStyle(1.5, 0xffffff, 0.55); g.lineBetween(cx, cy, cx - vx * 34, cy - vy * 34); }
      g.lineStyle(0);
    }
    for (const p of F.trail) {                                                                       // the flame trail / blast embers / his smoking fist
      p.life--; if (p.vx !== undefined) { p.x += p.vx; p.y += p.vy; p.vx *= 0.94; p.vy = p.vy * 0.94 - 0.04; } else if (p.smoke) { p.y -= 0.6; p.r += 0.2; }
      const k = Math.max(0, p.life / 30);
      (p.smoke ? b : gl).fillStyle(p.c, (p.smoke ? 0.35 : 0.8) * k); (p.smoke ? b : gl).fillCircle(p.x, p.y, p.r * (p.smoke ? 1 : 0.6 + k * 0.6));
    }
    F.trail = F.trail.filter((p) => p.life > 0);
    for (const B of F.booms) {                                                                       // sonic booms and the impact's ring
      B.life--; const k = 1 - B.life / (B.big ? 30 : 22), r = B.r + k * (B.big ? 110 : 60);
      gl.lineStyle(B.big ? 8 : 5, 0xffffff, 0.8 * (1 - k)); gl.strokeEllipse(B.x, B.y, r * 2, r * (B.big ? 1.2 : 1.8)); gl.lineStyle(0);
      g.lineStyle(2, P.mari, 0.9 * (1 - k)); g.strokeEllipse(B.x, B.y, r * 1.6, r * (B.big ? 0.9 : 1.4)); g.lineStyle(0);
      if (B.big && B.life > 22) { gl.fillStyle(0xffffff, 0.5 * (B.life - 22) / 8); gl.fillCircle(B.x, B.y, 60); }
    }
    F.booms = F.booms.filter((B) => B.life > 0);
  }
}

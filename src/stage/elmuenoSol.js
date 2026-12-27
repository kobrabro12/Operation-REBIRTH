// EL SOL NEGRO - THE LORD OF MICTLAN's most insane attack (act IV, `sol`): he floats up over the middle of Mictlan,
// throws his arms to the sky and calls down a BLACK SUN of his own (¡EL SOL NEGRO!) - the world darkens round it, its
// neon corona burning, skulls of fire raining off it. Then:
//   LOS RAYOS   six neon rays burst out of it like spokes and the sun TURNS - the rays sweep the whole arena, floor and
//               ledges alike (dashed lines warn you first); halfway it stops dead and spins back the other way, faster.
//               Run with the gap between two rays, jump the ones that cross the floor.
//   EL ECLIPSE  the rays draw back in, the sun shrinks and pulses while a red mark hunts you on the floor, then it
//               plummets onto the mark: a huge blast, two shockwaves racing along the floor (jump them) and the sun
//               shatters into a ring of burning sugar skulls that fly out every way.
// Mixed in to ElmuenoBossStage (elmuenoBossStage.js) like his other topic files; state in `this.sol`, stepped by
// `stepSol` / drawn by `drawSol` (from the stage's step / render), cleared by `clearSol` (clearFx).
import { sfx } from '../audio/sfx.js';
import { P, INK } from './elmuenoBossStage.js';

const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
const lerp = (a, b, k) => a + (b - a) * k;
// the summoning: where the sun hangs, its radius, how high he floats, frames to rise / for the sun to form
const SOL = { x: 0, y: -205, r: 58, lift: 80, rise: 50, form: 70, dark: 0.4 };
// the rays: how many, frames of warning, frames turning (each way), turn speed by tier (radians a frame; the second
// spin x`back`), how far they reach, ray width, the boxes along a ray (spacing), their hit
const RAYS = { n: 6, warn: 55, spin: 150, w: [0.0075, 0.009, 0.0105], back: 1.35, reach: 560, width: 16, step: 22, hit: [10, [70, 4.6, 0.5]] };
// the eclipse: frames the mark hunts you, frames to fall, the blast's radius and hit, the shockwaves (speed, reach, hit),
// the skull shards (how many by tier, speed, their hit)
const ECL = { hunt: 70, lock: 16, fall: 22, r: 92, hit: [16, [80, 6.2, 0.8]], wave: { v: 6, reach: 330, hit: [8, [45, 4.2, 0.45]] }, shards: [10, 12, 16], sv: 4.2, shit: [6, [60, 3.6, 0.4]] };

/** EL SOL NEGRO: the black sun, its turning rays, and the eclipse that crashes down. */
export class ElmuenoSol {
  /** He calls the black sun: floats toward the middle, the sun's state is set up (it lives in `this.sol` until it's done). */
  start_sol(match, a) {
    this.countUp('sol');
    const T = Math.min(2, (this.boss && this.boss.cfg.tier) || 0);
    a.st = 'rise'; a.t0 = 0; a.T = T;
    this.sol = { x: SOL.x, y: SOL.y, r: 0, rot: Math.random() * Math.PI, spin: 0, rays: 0, warn: 0, mark: null, waves: [], shards: [], embers: [], boom: 0, gone: false };
    sfx('rumble', 1, 0.45); this.word('¡SOMBRA!', '#b44aff');
  }
  /** One frame of EL SOL NEGRO: rise, the sun forms, the rays warn / spin / spin back, the eclipse hunts, falls and bursts. */
  atk_sol(match, a, out) {
    const K = this.k, S = this.sol, f = a.t - a.t0, T = a.T;
    const go = (st) => { a.st = st; a.t0 = a.t; };
    if (!S) return true;
    if (a.st === 'rise') {                                                                       // up over the middle, arms to the sky
      this.glide(clamp(SOL.x + (K.x > 0 ? 40 : -40), -200, 200), 3); this.aim('raise', 0.1);
      this.liftBoost = Math.min(SOL.lift, (this.liftBoost || 0) + 3); this.nightK = Math.min(SOL.dark, f / SOL.rise * SOL.dark);
      if (f >= SOL.rise) go('form');
      return false;
    }
    if (a.st === 'form') {                                                                       // the black sun forms
      this.aim('raise', 0.12); K.jaw = 0.3 + 0.3 * Math.abs(Math.sin(f * 0.3));
      S.r = SOL.r * Math.min(1, f / SOL.form) ** 0.7;
      if (f === 10) { sfx('roar', 0.9, 0.6); match.shake(5, 50); }
      if (f === Math.round(SOL.form * 0.6)) { this.word('¡EL SOL NEGRO!', '#ff3ab8'); sfx('bighit', 1, 0.45); this.flashW = 6; }
      if (f >= SOL.form) { go('warn'); sfx('limitready', 0.8, 0.7); }
      return false;
    }
    if (a.st === 'warn') {                                                                       // dashed lines: where the rays will be
      this.aim('raise', 0.1); S.warn = Math.min(1, f / 12);
      if (f >= this.sp(RAYS.warn)) { go('spin'); S.warn = 0; S.rays = 1; sfx('laser', 1, 0.55); this.word('¡LOS RAYOS!', '#ffd24a'); match.shake(8, 16); }
      return false;
    }
    if (a.st === 'spin' || a.st === 'back') {                                                    // the rays turn - then stop dead and turn back, faster
      this.aim('raise', 0.08); K.jaw = 0.5 + 0.5 * Math.abs(Math.sin(f * 0.5));
      const dir = a.st === 'spin' ? 1 : -RAYS.back, ease = Math.min(1, f / 20);
      S.spin = RAYS.w[T] * dir * ease; S.rot += S.spin;
      if (f % 24 === 0) sfx('laugh', 0.5, 0.45 + Math.random() * 0.1);
      this.solRays(out, a.st + (f >> 5));
      if (a.st === 'spin' && f >= RAYS.spin) { go('stop'); sfx('glass', 0.8, 0.5); }
      if (a.st === 'back' && f >= RAYS.spin) { go('gather'); S.rays = 0.99; sfx('whoosh', 0.9, 0.5); }
      return false;
    }
    if (a.st === 'stop') {                                                                       // a beat with the rays frozen (still hot)
      this.solRays(out, 'stop'); S.spin = 0;
      if (f === 4) this.word('¡OTRA VEZ!', '#ff5a2a');
      if (f >= 26) go('back');
      return false;
    }
    if (a.st === 'gather') {                                                                     // rays draw in, the mark hunts you
      S.rays = Math.max(0, S.rays - 0.08); S.r = SOL.r * (0.8 + 0.08 * Math.sin(f * 0.6)); this.aim('punch', 0.08);
      const tg = this.victim(match);
      if (!S.mark) S.mark = { x: tg ? tg.x : 0, lock: false };
      if (f < this.sp(ECL.hunt)) S.mark.x = lerp(S.mark.x, clamp(tg ? tg.x : 0, -250, 250), 0.08); else S.mark.lock = true;
      if (f % 10 === 0) sfx('clocktick', 0.5, 1 + f / 80);
      if (f >= this.sp(ECL.hunt) + ECL.lock) { go('fall'); S.y0 = S.y; S.x0 = S.x; this.word('¡ECLIPSE!', '#ff3ab8'); sfx('whoosh', 1, 0.4); }
      return false;
    }
    if (a.st === 'fall') {                                                                       // it plummets onto the mark
      const k = Math.min(1, f / ECL.fall), kk = k * k;
      S.x = lerp(S.x0, S.mark.x, kk); S.y = lerp(S.y0, -S.r * 0.6, kk); this.aim('pound', 0.15);
      if (k >= 1) { this.solBoom(match, out); go('after'); }
      return false;
    }
    if (a.st === 'after') {                                                                      // he laughs over the wreck
      this.aim('raise', 0.1); K.jaw = 0.5 + 0.5 * Math.abs(Math.sin(f * 0.5));
      if (f === 8) { sfx('laugh', 1, 0.5); this.word('¡JAJAJAJA!', '#ffb84a'); }
      this.nightK = Math.max(0, SOL.dark * (1 - f / 40)); this.liftBoost = Math.max(0, (this.liftBoost || 0) - 3);
      if (f >= 50 && !S.shards.length && !S.waves.length) { this.liftBoost = 0; this.nightK = 0; return true; }
    }
    return false;
  }
  /** This frame's hit boxes along every live ray (a chain of small boxes from the sun's rim outward); `tag` = the hit id's sweep (a fresh id every half second, so a ray can hit you again). */
  solRays(out, tag) {
    const S = this.sol;
    for (let i = 0; i < RAYS.n; i++) {
      const q = S.rot + i / RAYS.n * Math.PI * 2, cx = Math.cos(q), cy = Math.sin(q), h = RAYS.width / 2;
      for (let r = S.r + 8; r < RAYS.reach; r += RAYS.step) {
        const x = S.x + cx * r, y = S.y + cy * r; if (y > 20 || Math.abs(x) > 340) break;
        out.push(this.bhit('sol' + tag + i, x - h, y - h, x + h, y + h, ...RAYS.hit, { dirX: Math.sign(cx) || 1 }));
      }
    }
  }
  /** The sun lands: the blast, two floor shockwaves, the ring of burning skull shards, a white flash and a huge shake. */
  solBoom(match, out) {
    const S = this.sol, T = Math.min(2, (this.boss && this.boss.cfg.tier) || 0), x = S.x;
    out.push(this.bhit('solboom' + this.t, x - ECL.r, -ECL.r * 1.5, x + ECL.r, 8, ...ECL.hit, { radial: true }));
    S.waves = [-1, 1].map((s) => ({ x: x + s * 40, v: s * ECL.wave.v, d: 0, id: 'solw' + s + this.t }));
    for (let i = 0; i < ECL.shards[T]; i++) { const q = Math.PI + (i + 0.5) / ECL.shards[T] * Math.PI; S.shards.push({ x, y: -30, vx: Math.cos(q) * ECL.sv, vy: Math.sin(q) * ECL.sv * 1.3, t: 0, spin: Math.random() * 6, id: 'sols' + i + this.t }); }
    S.gone = true; S.boom = 1; S.mark = null; S.r = 0;
    this.flashW = 12; match.shake(18, 30); sfx('bighit', 1, 0.35); sfx('rumble', 1, 0.4); sfx('glass', 1, 0.4);
    this.dirt(match, x); this.petalBurst(match, x, -40, true);
    for (let i = 0; i < 30; i++) match.particles.push({ x, y: -20, vx: (Math.random() - 0.5) * 12, vy: -Math.random() * 9, life: 50, color: [P.neonP, P.neonC, P.mari, 0xffffff][i % 4], size: 4, grav: 0.25 });
  }
  /** The sun's leftovers every frame (also after the attack ends): shockwaves along the floor, the skull shards, embers off the sun. */
  stepSol(match, out) {
    const S = this.sol; if (!S) return;
    for (const w of S.waves) { w.x += w.v; w.d += Math.abs(w.v); out.push(this.bhit(w.id, w.x - 16, -34, w.x + 16, 0, ...ECL.wave.hit, { dirX: Math.sign(w.v) })); }
    S.waves = S.waves.filter((w) => w.d < ECL.wave.reach && Math.abs(w.x) < 320);
    for (const s of S.shards) {
      s.t++; s.vy += 0.16; s.x += s.vx; s.y += s.vy; s.spin += 0.3;
      if (s.t > 4) out.push(this.bhit(s.id, s.x - 9, s.y - 9, s.x + 9, s.y + 9, ...ECL.shit, { dirX: Math.sign(s.vx) || 1 }));
      if (s.y >= 0 && s.vy > 0) { s.dead = true; this.petalBurst(match, s.x, -4, true); sfx('pop', 0.3, 1.2); }
    }
    S.shards = S.shards.filter((s) => !s.dead && s.t < 200);
    if (!S.gone && S.r > 10 && this.t % 3 === 0) S.embers.push({ x: S.x + (Math.random() - 0.5) * S.r * 1.6, y: S.y + S.r * 0.5, vy: 1 + Math.random(), t: 0 });
    for (const e of S.embers) { e.t++; e.y += e.vy; e.vy += 0.05; }
    S.embers = S.embers.filter((e) => e.t < 70 && e.y < 0);
    if (S.boom > 0) S.boom = Math.max(0, S.boom - 0.04);
    const B = this.boss; if (S.gone && !S.waves.length && !S.shards.length && !S.boom && !(B && B.atk && B.atk.name === 'sol')) this.sol = null;
  }
  /** Ends it all at once (a cutscene, an act change): the sun goes, the dark lifts, he comes back down. */
  clearSol() { this.sol = null; this.liftBoost = 0; if (this.nightK && !this.cut) this.nightK = 0; }

  /** The black sun and its rays (or their dashed warnings), the falling embers, the red mark, the shockwaves, the skull shards and the blast's ring. */
  drawSol(g, gl, t) {
    const S = this.sol; if (!S) return;
    if (!S.gone && S.r > 1) {
      const { x, y, r } = S;
      // the rays: dashed warnings, then neon beams with a white-hot core
      for (let i = 0; i < RAYS.n; i++) {
        const q = S.rot + i / RAYS.n * Math.PI * 2, cx = Math.cos(q), cy = Math.sin(q), x0 = x + cx * r, y0 = y + cy * r, x1 = x + cx * RAYS.reach, y1 = y + cy * RAYS.reach;
        const col = i % 2 ? P.neonC : P.neonP;
        if (S.warn > 0) { g.lineStyle(2, col, 0.5 * S.warn * (0.6 + 0.4 * Math.sin(t * 0.6))); for (let d = 0; d < RAYS.reach - r; d += 26) g.lineBetween(x0 + cx * d, y0 + cy * d, x0 + cx * (d + 13), y0 + cy * (d + 13)); g.lineStyle(0); }
        if (S.rays > 0) {
          const k = S.rays, w = RAYS.width * k;
          gl.lineStyle(w * 2.4, col, 0.25 * k); gl.lineBetween(x0, y0, x1, y1);
          gl.lineStyle(w, col, 0.85 * k); gl.lineBetween(x0, y0, x1, y1);
          gl.lineStyle(w * 0.35, 0xffffff, k); gl.lineBetween(x0, y0, x1, y1); gl.lineStyle(0);
          const fx = cy > 0.05 ? x + cx * (-y / cy) : null;                                     // where it scorches the floor
          if (fx !== null && Math.abs(fx) < 300) { gl.fillStyle(col, 0.5 * k); gl.fillEllipse(fx, 0, 40, 10); for (let s2 = 0; s2 < 2; s2++) g.fillStyle(0xffffff, 0.8).fillRect(fx + (Math.random() - 0.5) * 30, -Math.random() * 18, 2, 2); }
        }
      }
      // the corona: flickering tongues of neon fire round the disc, then the disc - black, with a violet rim and skull-face cracks of light
      gl.fillStyle(P.neonP, 0.25); gl.fillCircle(x, y, r * 1.9); gl.fillStyle(P.mari, 0.18); gl.fillCircle(x, y, r * 1.45);
      for (let i = 0; i < 18; i++) {
        const q = i / 18 * Math.PI * 2 + t * 0.02, L = r * (1.18 + 0.22 * Math.abs(Math.sin(t * 0.21 + i * 1.7)));
        const a0 = { x: x + Math.cos(q - 0.12) * r * 0.96, y: y + Math.sin(q - 0.12) * r * 0.96 }, a1 = { x: x + Math.cos(q + 0.12) * r * 0.96, y: y + Math.sin(q + 0.12) * r * 0.96 };
        gl.fillStyle(i % 3 ? P.neonP : P.mari, 0.85); gl.fillTriangle(a0.x, a0.y, a1.x, a1.y, x + Math.cos(q) * L, y + Math.sin(q) * L);
      }
      g.fillStyle(INK, 1); g.fillCircle(x, y, r + 3); g.fillStyle(0x07040c, 1); g.fillCircle(x, y, r);
      g.lineStyle(3, P.neonP, 1); g.strokeCircle(x, y, r - 2); g.lineStyle(1.5, P.neonC, 0.8); g.strokeCircle(x, y, r - 7); g.lineStyle(0);
      const e = 0.6 + 0.4 * Math.sin(t * 0.3), s = r / 58;                                     // a calavera of light in the dark disc
      gl.fillStyle(P.neonP, 0.35 * e); gl.fillEllipse(x - 16 * s, y - 6 * s, 22 * s, 18 * s); gl.fillEllipse(x + 16 * s, y - 6 * s, 22 * s, 18 * s);
      g.fillStyle(P.neonP, e); g.fillEllipse(x - 16 * s, y - 6 * s, 14 * s, 11 * s); g.fillEllipse(x + 16 * s, y - 6 * s, 14 * s, 11 * s); g.fillStyle(0xffffff, e); g.fillCircle(x - 16 * s, y - 6 * s, 3 * s); g.fillCircle(x + 16 * s, y - 6 * s, 3 * s);
      g.fillStyle(P.neonC, 0.8 * e); g.fillTriangle(x, y + 2 * s, x - 4 * s, y + 10 * s, x + 4 * s, y + 10 * s);
      for (let i = -3; i <= 3; i++) g.fillRect(x + i * 6 * s - 2 * s, y + 18 * s, 4 * s, 7 * s);
    }
    for (const em of S.embers) { const a = 1 - em.t / 70; this.drawSugarSkull(g, em.x, em.y, 0.35, em.t * 0.1, a); gl.fillStyle(P.mari, 0.3 * a); gl.fillCircle(em.x, em.y, 6); }
    if (S.mark) {                                                                                // the mark it will fall on
      const m = S.mark, k = m.lock ? 1 : 0.6 + 0.4 * Math.sin(t * 0.4);
      g.lineStyle(3, P.red, k); g.strokeEllipse(m.x, -2, ECL.r * 2, 18); g.strokeEllipse(m.x, -2, ECL.r * 1.2, 11); g.lineStyle(0);
      gl.fillStyle(P.red, 0.25 * k); gl.fillEllipse(m.x, -2, ECL.r * 2, 18);
      if (m.lock) { g.lineStyle(2, P.red, 0.6); g.lineBetween(m.x, -2, S.x, S.y); g.lineStyle(0); }
    }
    for (const w of S.waves) { const a = 1 - w.d / ECL.wave.reach; gl.fillStyle(P.neonP, 0.6 * a); gl.fillTriangle(w.x - 18, 0, w.x + 18, 0, w.x, -34 * a - 6); g.fillStyle(0xffffff, 0.7 * a); g.fillTriangle(w.x - 6, 0, w.x + 6, 0, w.x, -20 * a - 4); }
    for (const s of S.shards) { this.drawSugarSkull(g, s.x, s.y, 0.7, s.spin, 1); this.flame(gl, s.x, s.y - 4, 5, 12, t + s.t, P.mari); }
    if (S.boom > 0) { const k = 1 - S.boom, R = ECL.r * (0.6 + k * 2.4); g.lineStyle(10 * S.boom, P.neonP, S.boom); g.strokeCircle(S.x, -20, R); g.lineStyle(4 * S.boom, 0xffffff, S.boom); g.strokeCircle(S.x, -20, R * 0.8); g.lineStyle(0); gl.fillStyle(P.mari, 0.4 * S.boom); gl.fillCircle(S.x, -20, R); }
  }
}

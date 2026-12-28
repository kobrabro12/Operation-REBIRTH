// ¡SALSA DEL DIABLO! - EL LUCHADOR's hot sauce barrage (act II; mixed in to ElmuenoBossStage like his other topic
// files; state `this.hs`, moved by `stepSalsa`, drawn by `drawSalsa`, cleared by `clearSalsa`):
//   he throws his head back LAUGHING (¡JAJAJAJA!), grabs a bottle of his own fiery salsa in each fist - fat red glass,
//   a green cap, a little calavera chili on the label (our own, no real brand), the neck already on fire - and hurls
//   them TWO AT A TIME, 20 in all: one at you (leading you a little), one at a spot near you. Each spins through the
//   air trailing fire, and where it lands it SHATTERS - glass, a splash of salsa, a burst of flame - and leaves a burning
//   puddle on the floor or ledge for a few seconds that scorches anyone standing in it.
import { sfx } from '../audio/sfx.js';
import { P, INK } from './elmuenoBossStage.js';

const lerp = (a, b, k) => a + (b - a) * k;
// the barrage: volleys of two (20 bottles), frames between volleys (shorter on harder tiers), the wind-up of each
// throw, the opening laugh; each bottle's flight (frames, gravity), how far the second one strays from you, how far
// ahead of a running target the first one leads
const SALSA = { volleys: 10, gap: [24, 20, 16], wind: 9, laugh: 46, flight: [40, 46], g: 0.3, stray: [40, 100], lead: 14 };
// a bottle in the air (its hit), its shatter (radius, hit), the burning puddle it leaves (width, life, how often it
// scorches, the scorch)
const BOTTLE = { r: 10, hit: [6, [55, 4.2, 0.45]], burst: { r: 30, hit: [7, [75, 4.6, 0.5]] },
  puddle: { w: 54, life: 160, every: 28, hit: [3, [80, 3.2, 0.2]] } };
// the bottle's colours: red glass, its highlight, the green cap, the label
const COL = { glass: 0xc8201a, dark: 0x7a0e0c, shine: 0xff8a6a, cap: 0x2e9a3a, label: 0xf4ecd8, chili: 0xe83a1a, sauce: 0xd8341a };

/** ¡SALSA DEL DIABLO!: the laugh, the bottles, their fire. */
export class ElmuenoSalsa {
  /** The barrage's state (made on first use): bottles in the air, burning puddles, splashes. */
  salsaFx() { return this.hs || (this.hs = { bottles: [], puddles: [], held: 0, id: 0 }); }

  /** He throws his head back laughing. */
  start_salsa(match, a) {
    this.countUp('salsa'); const H = this.salsaFx();
    this.faceTo(this.victim(match) || { x: 0 });
    a.st = 'laugh'; a.n = 0; a.wp = this.k.wp; this.k.wp = null; H.held = 0;
    this.word('¡JAJAJAJA!', '#ff5a2a'); sfx('laugh', 1, 0.6); this.say('¿TIENES HAMBRE, AMIGO? ¡PRUEBA MI SALSA!', 'EL LUCHADOR', 70);
  }
  /** One frame of ¡SALSA DEL DIABLO!: the laugh, then ten volleys of two. */
  atk_salsa(match, a, out) {
    const K = this.k, H = this.salsaFx(), j = this.joints(), tier = this.tierN();
    K.jaw = 0.35 + 0.45 * Math.abs(Math.sin(a.t * 0.45));                                                // laughing the whole time
    if (a.st === 'laugh') {
      this.aim('roar', 0.15); K.p.head = -0.55 + Math.sin(a.t * 0.5) * 0.08;
      if (a.t >= this.sp(SALSA.laugh)) { a.st = 'wind'; a.t0 = a.t; H.held = 2; sfx('pop', 0.6, 0.8); }
      return false;
    }
    const f = a.t - a.t0;
    if (a.st === 'wind') {                                                                               // both bottles up behind his head, the necks catching fire
      this.aim('raise', 0.3); this.faceTo(this.victim(match) || { x: 0 });
      if (f === 2) sfx('flame', 0.5, 1.3);
      if (f >= SALSA.wind) {
        a.st = 'throw'; a.t0 = a.t; H.held = 0; a.n++;
        const v = this.victim(match);
        this.hurlBottle(j.h1, v, 0, a.n); this.hurlBottle(j.h2, v, 1, a.n);
        sfx('whoosh', 0.8, 1.1); sfx('fireball_throw', 0.5, 1.2);
        if (a.n % 4 === 0) { this.word('¡JAJAJA!', '#ffb84a'); sfx('laugh', 0.7, 0.7 + Math.random() * 0.1); }
      }
      return false;
    }
    if (a.st === 'throw') {
      this.aim('throw', 0.4);
      if (f >= this.sp(SALSA.gap[tier])) {
        if (a.n >= SALSA.volleys) { a.st = 'done'; a.t0 = a.t; this.word('¡QUÉ PICANTE!', '#ff5a2a'); return false; }
        a.st = 'wind'; a.t0 = a.t; H.held = 2;
      }
      return false;
    }
    this.aim('stance', 0.15);
    if (f > 30) { K.wp = a.wp; K.jaw = 0; return true; }
    return false;
  }
  /** Difficulty tier 0-2 (NORMAL / HARD / NIGHTMARE). */
  tierN() { return Math.min(2, (this.boss && this.boss.cfg && this.boss.cfg.tier) || 0); }
  /** Lobs one flaming bottle from a hand: `which` 0 = at you (leading a runner), 1 = somewhere near you. */
  hurlBottle(hand, v, which, n) {
    const H = this.salsaFx(), tx0 = v ? v.x : this.k.x + this.k.dir * 120;
    const off = which === 0 ? (v ? Math.sign(v.vx || 0) * SALSA.lead : 0) : (Math.random() < 0.5 ? -1 : 1) * lerp(SALSA.stray[0], SALSA.stray[1], Math.random());
    const tx = tx0 + off, ty = this.groundAt(tx, v ? v.y - 20 : -10) - 2;
    const T = SALSA.flight[0] + Math.random() * (SALSA.flight[1] - SALSA.flight[0]);
    H.bottles.push({ id: ++H.id, x: hand.x, y: hand.y, px: hand.x, py: hand.y, vx: (tx - hand.x) / T, vy: (ty - hand.y - 0.5 * SALSA.g * T * T) / T,
      rot: Math.random() * 6, spin: (0.25 + Math.random() * 0.15) * (Math.random() < 0.5 ? -1 : 1), life: 0, n });
  }
  /** Moves the bottles (their arcs, their hits, the shatter where they land) and the burning puddles (their scorch). */
  stepSalsa(match, out) {
    const H = this.hs; if (!H) return;
    for (const b of H.bottles) {
      b.px = b.x; b.py = b.y; b.x += b.vx; b.y += b.vy; b.vy += SALSA.g; b.rot += b.spin; b.life++;
      if (b.life % 2 === 0) match.particles.push({ x: b.x - b.vx, y: b.y - b.vy, vx: (Math.random() - 0.5) * 0.6, vy: -0.6 - Math.random(), life: 16, color: [0xffc23a, 0xff5a2a, 0xffffff][b.life % 3], size: 2, grav: -0.02 });
      out.push(this.bhit('hsb' + b.id, b.x - BOTTLE.r, b.y - BOTTLE.r, b.x + BOTTLE.r, b.y + BOTTLE.r, ...BOTTLE.hit));
      const gy = this.groundAt(b.x, b.py);
      if (b.vy > 0 && b.y >= gy && b.py <= gy + 2) this.shatterBottle(match, b, gy, out);
      else if (b.y > 320) b.dead = true;
    }
    H.bottles = H.bottles.filter((b) => !b.dead);
    for (const p of H.puddles) {
      p.t++;
      if (p.on) { if (!(this.platforms || []).includes(p.on)) p.t = BOTTLE.puddle.life; else { p.x = p.on.x1 + p.dx; p.y = p.on.y; } }
      if (p.t % BOTTLE.puddle.every === 1) out.push(this.bhit('hsp' + p.id + '_' + p.t, p.x - BOTTLE.puddle.w / 2, p.y - 22, p.x + BOTTLE.puddle.w / 2, p.y + 2, ...BOTTLE.puddle.hit));
      if (p.t % 6 === 0) match.particles.push({ x: p.x + (Math.random() - 0.5) * BOTTLE.puddle.w, y: p.y - 4, vx: (Math.random() - 0.5) * 0.4, vy: -1 - Math.random() * 1.2, life: 22, color: [0xff5a2a, 0xffc23a][p.t % 2], size: 2, grav: -0.03 });
    }
    H.puddles = H.puddles.filter((p) => p.t < BOTTLE.puddle.life);
  }
  /** A bottle hits the ground: glass and salsa everywhere, a burst of fire, a burning puddle left behind. */
  shatterBottle(match, b, gy, out) {
    const H = this.hs, x = b.x; b.dead = true;
    out.push(this.bhit('hss' + b.id, x - BOTTLE.burst.r, gy - BOTTLE.burst.r, x + BOTTLE.burst.r, gy + 2, ...BOTTLE.burst.hit, { radial: true }));
    const on = (this.platforms || []).find((p) => x >= p.x1 && x <= p.x2 && Math.abs(p.y - gy) < 1);      // (it rides whatever it landed on - the parade float too)
    H.puddles.push({ id: b.id, x, y: gy, t: 0, on, dx: on ? x - on.x1 : 0 });
    for (let i = 0; i < 14; i++) { const q = -Math.PI * Math.random(); match.particles.push({ x, y: gy - 4, vx: Math.cos(q) * (1 + Math.random() * 3.5), vy: Math.sin(q) * (2 + Math.random() * 3), life: 24 + Math.random() * 14, color: i % 3 === 0 ? 0xdff4ff : i % 3 === 1 ? COL.sauce : COL.glass, size: 2, grav: 0.22 }); }
    for (let i = 0; i < 8; i++) match.particles.push({ x: x + (Math.random() - 0.5) * 30, y: gy - 6, vx: (Math.random() - 0.5) * 2, vy: -2 - Math.random() * 3, life: 26, color: [0xffffff, 0xffc23a, 0xff5a2a][i % 3], size: 3, grav: -0.05 });
    sfx('glass', 0.55, 0.9 + Math.random() * 0.3); sfx('flame', 0.45, 0.9); match.shake(2, 4);
  }
  /** Clears the bottles and puddles (a cutscene, an act change). */
  clearSalsa() { this.hs = null; }

  /** Draws one hot sauce bottle, turned `rot`, its neck on fire: red glass, a highlight, a green cap, a label with a
   *  little calavera chili. On `g` (the glass) and `gl` (the fire). */
  drawBottle(g, gl, x, y, rot, s, t) {
    const c = Math.cos(rot), sn = Math.sin(rot), P2 = (u, v) => ({ x: x + (u * c - v * sn) * s, y: y + (u * sn + v * c) * s });
    const poly = (pts, col, al = 1) => { g.fillStyle(col, al); g.fillPoints(pts.map(([u, v]) => P2(u, v)), true); };
    poly([[-6, 9], [6, 9], [7, 4], [7, -5], [3, -9], [3, -15], [-3, -15], [-3, -9], [-7, -5], [-7, 4]].map(([u, v]) => [u * 1.25, v * 1.15]), INK);   // outline
    poly([[-6, 9], [6, 9], [6.5, 4], [6.5, -5], [2.5, -9], [2.5, -14], [-2.5, -14], [-2.5, -9], [-6.5, -5], [-6.5, 4]], COL.glass);
    poly([[2, 8], [6, 8], [6.5, 4], [6.5, -5], [4, -7], [4, 4]], COL.dark);                              // the shaded side
    poly([[-5, 6], [-3.5, 6], [-3.5, -5], [-5, -4]], COL.shine, 0.9);                                    // the shine
    poly([[-6.4, 4], [6.4, 4], [6.4, -3], [-6.4, -3]], COL.label);                                       // the label
    poly([[-3, 2], [2.5, -1], [3.5, -2.5], [1.5, -1.6], [-3, 0.6]], COL.chili);                          // a little chili on it
    g.fillStyle(INK, 1); const e = P2(1.4, -1.2); g.fillCircle(e.x, e.y, 0.9 * s);                       //   with a calavera's eye
    poly([[-3, -14], [3, -14], [3, -18], [-3, -18]], COL.cap);
    const n = P2(0, -19), fl = 9 + Math.sin(t * 0.8 + x) * 2;
    gl.fillStyle(0xff5a2a, 0.8); gl.fillCircle(n.x, n.y, 5 * s); gl.fillStyle(0xffc23a, 0.9); gl.fillCircle(n.x, n.y, 3 * s);
    this.flame(gl, n.x, n.y + 2, 7 * s, fl * s, t, 0xff7a2a);
  }
  /** Draws the bottles in his hands while he winds up, the bottles in the air, and the burning puddles. */
  drawSalsa(g, gl, t) {
    const H = this.hs; if (!H) return;
    for (const p of H.puddles) {                                                                          // the burning puddles
      const k = Math.min(1, p.t / 6) * (p.t > BOTTLE.puddle.life - 30 ? (BOTTLE.puddle.life - p.t) / 30 : 1), w = BOTTLE.puddle.w;
      g.fillStyle(COL.dark, 0.85 * k); g.fillEllipse(p.x, p.y - 1, w, 8); g.fillStyle(COL.sauce, 0.9 * k); g.fillEllipse(p.x - 3, p.y - 2, w * 0.75, 5);
      for (let i = 0; i < 4; i++) { const sx = p.x + (i - 1.5) * w * 0.24; g.fillStyle(0xdff4ff, 0.7 * k); g.fillTriangle(sx, p.y - 1, sx + 3, p.y - 1, sx + 1, p.y - 5); }   // glass in it
      gl.fillStyle(0xff5a2a, 0.3 * k); gl.fillEllipse(p.x, p.y - 6, w * 1.3, 20);
      for (let i = 0; i < 5; i++) this.flame(gl, p.x + (i - 2) * w * 0.2, p.y - 1, 6, (12 + Math.sin(t * 0.3 + i * 1.7) * 4) * k, t + i * 9, i % 2 ? 0xff5a2a : 0xffa82a);
    }
    if (H.held && this.boss && this.boss.atk && this.boss.atk.name === 'salsa') {                         // in his fists, ready to throw
      const j = this.joints();
      this.drawBottle(g, gl, j.h1.x, j.h1.y - 6, 0.5 * this.k.dir, 1, t); this.drawBottle(g, gl, j.h2.x, j.h2.y - 6, -0.4 * this.k.dir, 1, t);
    }
    for (const b of H.bottles) this.drawBottle(g, gl, b.x, b.y, b.rot, 1, t);
    gl.lineStyle(0);
    void P;
  }
}

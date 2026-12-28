// LA PUERTA DEL MICTLAN - THE GATE OF MICTLAN: THE LORD's command grab in act IV (mixed in to ElmuenoBossStage like his
// other topic files; state `this.pg`, drawn by `drawGate`, cleared by `clearGate`). In the spirit of a fighting-game
// devil's winged grab-and-slam, all our own:
//   THE WINGS: his cape tears open into a pair of wings of neon bone - spars like finger bones with a membrane of light -
//   and they beat once, twice. He drops low.
//   THE LUNGE: he shoots forward just off the floor, wings swept back, hand out. It's a grab - shields don't stop it.
//   A MISS: he overshoots, rises, looks round (¿...?) and drifts down DIZZY - a free opening.
//   A CATCH: ¡TE TENGO! - he beats his wings and climbs straight up with you dangling from his fist, a spiral of neon round
//   you both, high over the arena; below, on the floor, THE GATE opens - a ring of skulls round a pit of violet light.
//   At the top he turns over (¡AL MICTLAN!), a flash - and dives head-first, driving you down into the gate:
//   ¡BIENVENIDO! a pillar of light, the gate flares, two shockwaves, and you bounce off the floor high into the air.
import { sfx } from '../audio/sfx.js';
import { P, INK, DM } from './elmuenoBossStage.js';

const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
const lerp = (a, b, k) => a + (b - a) * k;
// frames: wings out, the lunge (its speed and how far it reaches), the climb (how high), the turn at the top, the dive's
// speed; the slam's hit (the floor bounce sends you up), the blast and shockwaves around it, the miss's dizzy, the gate's size
const GATE = { spread: 40, lunge: 24, v: 9.5, reach: 34, rise: 44, top: -215, turn: 18, dive: 15,
  slam: [24, [82, 8, 1.05]], blast: { r: 62, hit: [9, [70, 5.5, 0.6]] }, wave: { v: 6.5, life: 52, h: 28, hit: [8, [55, 4.8, 0.55]] },
  dizzy: 70, ring: 74 };

/** LA PUERTA DEL MICTLAN: the wings, the lunge, the climb, the dive through the gate. */
export class ElmuenoGate {
  /** The gate's effects (made on first use): the wings, the gate on the floor, the spiral, the pillar. */
  gateFx() { return this.pg || (this.pg = { wing: 0, flap: 0, gate: 0, gx: 0, spiral: [], pillar: 0, px: 0, trail: [] }); }

  /** The wings tear out of his cape. */
  start_gate(match, a) {
    this.countUp('gate');
    this.holder = this.holder || { holdsSeized: (f) => this.held === f };
    this.faceTo(this.victim(match) || { x: 0 });
    a.st = 'spread'; const G = this.gateFx(); G.wing = 0; G.gate = 0; G.pillar = 0;
    sfx('whoosh', 0.8, 0.5); sfx('bats', 0.6, 0.9); this.word('¡ALAS DEL MICTLAN!', '#b05aff');
  }
  /** One frame of LA PUERTA DEL MICTLAN. */
  atk_gate(match, a, out) {
    const K = this.k, G = this.gateFx(), j = this.joints();
    G.flap += a.st === 'rise' ? 0.45 : a.st === 'lunge' ? 0.1 : 0.22;
    if (a.st === 'spread') {
      G.wing = Math.min(1, a.t / (this.sp(GATE.spread) * 0.6));
      this.aim(a.t < this.sp(GATE.spread) * 0.6 ? 'raise' : 'crouch', 0.15); this.faceTo(this.victim(match) || { x: 0 });
      if (a.t % 14 === 6) { sfx('wind', 0.5, 1.2); for (let i = 0; i < 8; i++) match.particles.push({ x: j.chest.x - K.dir * 10, y: j.chest.y, vx: (Math.random() - 0.5) * 5, vy: Math.random() * 2, life: 24, color: [P.neonP, P.neonC][i % 2], size: 2, grav: 0.05 }); }
      if (a.t >= this.sp(GATE.spread)) { a.st = 'lunge'; a.t0 = a.t; sfx('critwhoosh', 0.9, 1.1); this.flashW = 3; }
      return false;
    }
    const f = a.t - a.t0;
    if (a.st === 'lunge') {
      this.aim('fly', 0.35); K.x = clamp(K.x + K.dir * GATE.v, -DM.range, DM.range); K.y = Math.max(K.y - 1, -8); if (f % 2 === 0) this.ghost(P.neonP);
      for (const v of match.fighters) {
        if (!this.fair(v)) continue;
        if (Math.abs(v.x - (j.h1.x + K.dir * 6)) < GATE.reach && v.y - 56 < j.h1.y + 34 && v.y > j.h1.y - 34) {   // (his hand anywhere from your feet to your head)
          this.seize(v); a.st = 'rise'; a.t0 = a.t; G.gx = clamp(v.x, -DM.range + 20, DM.range - 20);
          sfx('grab', 1, 0.9); sfx('bighit', 0.6, 1.2); match.shake(6, 8); this.word('¡TE TENGO!', '#ff3a9a'); this.flashW = 4;
          return false;
        }
      }
      if (f >= GATE.lunge || Math.abs(K.x) >= DM.range) { a.st = 'miss'; a.t0 = a.t; sfx('whoosh', 0.5, 0.7); }
      return false;
    }
    if (a.st === 'miss') {                                                                               // overshoots, rises, looks round, drifts down dizzy
      if (f < 24) { K.y -= 2.2; this.aim('air', 0.2); }
      else { K.y = Math.min(0, K.y + 1.5); this.aim('kneel', 0.1); if (f === 24) this.word('¿...?', '#b05aff'); this.dizzy = Math.max(this.dizzy || 0, 2); }
      G.wing = Math.max(0, G.wing - 0.02);
      if (f >= 24 + GATE.dizzy && K.y >= 0) { G.wing = 0; return true; }
      return false;
    }
    const v = this.held;
    if (!v && a.st !== 'slam') { G.wing = 0; return true; }
    if (a.st === 'rise') {                                                                               // climbing with you dangling from his fist
      const k = Math.min(1, f / GATE.rise);
      K.y = lerp(K.y, GATE.top, 0.09); K.x = lerp(K.x, G.gx, 0.05); this.aim('raise', 0.15);
      G.gate = k;
      if (f % 8 === 0) { sfx('wind', 0.7, 0.8 + k * 0.4); }
      for (let i = 0; i < 2; i++) G.spiral.push({ a: Math.random() * 6, r: 40, y: j.hip.y + 30, life: 30 });
      if (v) { v.x = j.h1.x; v.y = j.h1.y + 40; v.vx = v.vy = 0; }
      if (f === 6) this.say('¡AL MICTLAN, AMIGO!', 'EL SEÑOR', 50);
      if (f >= GATE.rise) { a.st = 'turn'; a.t0 = a.t; sfx('limitready', 0.8, 0.6); this.flashW = 5; }
      return false;
    }
    if (a.st === 'turn') {                                                                               // at the top: turns over, you above the gate
      this.aim('drive', 0.3); K.y = lerp(K.y, GATE.top - 10, 0.2);
      if (v) { v.x = j.h1.x; v.y = j.h1.y + 26; v.vx = v.vy = 0; }
      if (f >= GATE.turn) { a.st = 'dive'; a.t0 = a.t; sfx('critwhoosh', 1, 0.6); sfx('roar', 0.7, 1.1); }
      return false;
    }
    if (a.st === 'dive') {                                                                               // driving you head-first into the gate
      this.aim('drive', 0.4); K.y = Math.min(0, K.y + GATE.dive); K.x = lerp(K.x, G.gx, 0.2);
      if (f % 2 === 0) this.ghost(P.neonC);
      for (let i = 0; i < 3; i++) G.trail.push({ x: j.h1.x + (Math.random() - 0.5) * 20, y: j.h1.y - 10, life: 14, c: [P.neonP, P.neonC, 0xffffff][i] });
      if (v) { v.x = j.h1.x; v.y = Math.min(0, j.h1.y + 26); v.vx = v.vy = 0; }
      if ((v && v.y >= 0) || K.y >= 0) {
        const x = v ? v.x : K.x; this.release();
        out.push(this.bhit('pgs' + a.id, x - 26, -80, x + 26, 4, ...GATE.slam));
        out.push(this.bhit('pgb' + a.id, x - GATE.blast.r, -GATE.blast.r, x + GATE.blast.r, 4, ...GATE.blast.hit, { radial: true }));
        this.slamWaves(match, x, GATE.wave, null); this.dirt(match, x); this.petalBurst(match, x, -30, true);
        G.pillar = 1; G.px = x; this.flashW = 10; match.shake(20, 24);
        sfx('bighit', 1, 0.4); sfx('geyser', 0.9, 0.6); sfx('crit', 0.8, 0.8); this.word('¡BIENVENIDO!', '#b05aff');
        a.st = 'slam'; a.t0 = a.t;
      }
      return false;
    }
    if (a.st === 'slam') { this.aim('kneel', 0.15); G.wing = Math.max(0, G.wing - 0.03); G.gate = Math.max(0, G.gate - 0.02); return f > 50; }
    return true;
  }
  /** Clears the grab's effects and lets go of anyone held (a cutscene, an act change). */
  clearGate() { this.pg = null; }

  /** Draws the wings (behind him, on `b`), the gate on the floor, the spiral and the pillar of light (`g`, glows on `gl`). */
  drawGate(g, b, gl, t) {
    const G = this.pg; if (!G) return;
    const K = this.k;
    if (G.gate > 0) {                                                                                    // THE GATE: a ring of skulls round a pit of violet light
      const r = GATE.ring * G.gate, x = G.gx, sp = t * 0.02;
      gl.fillStyle(0x6a2aff, 0.35 * G.gate); gl.fillEllipse(x, 0, r * 2.4, r * 0.5);
      b.fillStyle(0x0a0614, 0.9 * G.gate); b.fillEllipse(x, 1, r * 2, r * 0.4); b.fillStyle(0x3a1a6a, 0.8 * G.gate); b.fillEllipse(x, 1, r * 1.5, r * 0.28);
      gl.lineStyle(3, P.neonP, 0.8 * G.gate); gl.strokeEllipse(x, 0, r * 2, r * 0.4); gl.lineStyle(0);
      for (let i = 0; i < 12; i++) { const q = sp + i / 12 * Math.PI * 2, sx = x + Math.cos(q) * r, sy = Math.sin(q) * r * 0.2; if (Math.sin(q) < 0) this.drawSugarSkull(b, sx, sy - 3, 0.5 * G.gate, 0); }
      for (let i = 0; i < 6; i++) { const q = (t * 0.05 + i / 6) % 1; gl.fillStyle(P.neonC, 0.5 * (1 - q) * G.gate); gl.fillRect(x + (i - 2.5) * r * 0.3, -q * 60, 2, 8); }
      for (let i = 0; i < 12; i++) { const q = sp + i / 12 * Math.PI * 2, sx = x + Math.cos(q) * r, sy = Math.sin(q) * r * 0.2; if (Math.sin(q) >= 0) this.drawSugarSkull(g, sx, sy - 3, 0.55 * G.gate, 0); }
    }
    if (G.wing > 0 && this.boss && !this.boss.dying) {                                                   // THE WINGS: neon bone spars with a membrane of light
      const j = this.joints(), d = K.dir, w = G.wing, beat = Math.sin(G.flap) * 0.35, ox = j.chest.x - d * 6, oy = j.chest.y + 4;
      for (const side of [0.75, 1]) {
        const S = [0, 1, 2, 3].map((i) => { const th = 0.3 + i * 0.42 - beat * (1 - i * 0.2) + (side < 1 ? 0.15 : 0), len = (74 - i * 10) * w * side; return { x: ox - d * Math.sin(th) * len, y: oy - Math.cos(th) * len }; });
        for (let i = 0; i < 3; i++) { const m1 = S[i], m2 = S[i + 1]; b.fillStyle(0x1a0a2a, 0.8 * w * side); b.fillTriangle(ox, oy, m1.x, m1.y, lerp(m1.x, m2.x, 0.5), lerp(m1.y, m2.y, 0.5) + 10); b.fillTriangle(ox, oy, lerp(m1.x, m2.x, 0.5), lerp(m1.y, m2.y, 0.5) + 10, m2.x, m2.y); gl.fillStyle(i % 2 ? P.neonC : P.neonP, 0.3 * w * side); gl.fillTriangle(ox, oy, m1.x, m1.y, m2.x, m2.y); }
        for (const p of S) { this.limb(b, { x: ox, y: oy }, p, 3, P.bone, w); gl.lineStyle(1.5, P.neonP, 0.8 * w); gl.lineBetween(ox, oy, p.x, p.y); gl.lineStyle(0); b.fillStyle(INK, w); b.fillCircle(p.x, p.y, 3); b.fillStyle(P.bone, w); b.fillCircle(p.x, p.y, 2); gl.fillStyle(P.neonC, 0.8 * w); gl.fillCircle(p.x, p.y, 3); }
      }
    }
    for (const s of G.spiral) {                                                                          // the climb's spiral of neon
      s.life--; s.a += 0.3; s.y -= 4;
      const j = this.joints(), x = j.chest.x + Math.cos(s.a) * s.r, y = s.y;
      gl.fillStyle(Math.sin(s.a) > 0 ? P.neonP : P.neonC, 0.8 * s.life / 30); gl.fillCircle(x, y, 3);
    }
    G.spiral = G.spiral.filter((s) => s.life > 0);
    for (const p of G.trail) { p.life--; p.y -= 3; gl.fillStyle(p.c, 0.8 * p.life / 14); gl.fillCircle(p.x, p.y, 5 * p.life / 14 + 1); }
    G.trail = G.trail.filter((p) => p.life > 0);
    if (G.pillar > 0) {                                                                                  // the pillar of light from the gate
      const k = G.pillar, x = G.px;
      gl.fillStyle(P.neonP, 0.5 * k); gl.fillRect(x - 40 * k, -420, 80 * k, 420); gl.fillStyle(0xffffff, 0.7 * k); gl.fillRect(x - 12 * k, -420, 24 * k, 420);
      gl.lineStyle(6, P.neonC, k); gl.strokeEllipse(x, 0, 200 * (1.6 - k), 50 * (1.6 - k)); gl.lineStyle(0);
      G.pillar = Math.max(0, G.pillar - 0.03);
    }
  }
}

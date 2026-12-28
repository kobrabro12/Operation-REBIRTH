// ¡MALABARES DE CALAVERAS! - his skull-juggling act (every act; mixed in to ElmuenoBossStage like his other topic
// files; state `this.jg`, moved by `stepJuggle`, drawn by `drawJuggle`, cleared by `clearJuggle`):
//   he twists his own skull off (CLICK) and starts juggling it, hand to hand. Then another skull pops out of thin air
//   in a puff of marigolds and joins the cascade... and another... faster and higher as there are more. From the third
//   on they CATCH FIRE one by one, and once he's juggling TEN flaming skulls (¡DIEZ!) he flings them all up out of
//   sight - ¡ARRIBA! - and stands there headless, arms up, while they come back down SLOWLY, drifting and swaying,
//   each over a warning ring that grows on the ground: across the whole arena, a few on you. Each bursts into fire
//   where it lands. The last one down is his own skull, which drops right back onto his neck - CLICK.
import { sfx } from '../audio/sfx.js';
import { P } from './elmuenoBossStage.js';

const lerp = (a, b, k) => a + (b - a) * k;
// the act: frames to twist his head off, how many skulls in the end, frames between new skulls, one throw's flight
// (frames, then a little faster with more skulls), how high a throw arcs (+ more per skull), when they start catching
// fire, the hold at ten, the fling, the wait before they come down, frames between drops, how slowly they fall (and
// sway), how many come down on you, the arena's width for the rest
const JUG = { twist: 34, n: 10, every: [26, 22, 18], throw: 26, faster: 0.92, arc: 40, arcPer: 11, fireAt: 3, hold: 26,
  fling: 34, wait: 46, drop: [12, 10, 8], fall: [2.2, 2.5, 2.8], sway: 0.6, onYou: [3, 4, 5], span: 250 };
// a juggled skull on fire (a hit), the burst where a falling skull lands (radius, hit)
const SKH = { r: 12, hit: [5, [70, 4, 0.4]], burst: { r: 34, hit: [10, [80, 5.4, 0.62]] } };

/** ¡MALABARES DE CALAVERAS!: the juggle, the fling, the slow flaming rain. */
export class ElmuenoJuggle {
  /** The act's state (made on first use): the skulls and the rings on the ground. */
  juggleFx() { return this.jg || (this.jg = { skulls: [], id: 0, phase: 0 }); }

  /** He reaches up and takes his head off. */
  start_juggle(match, a) {
    this.countUp('juggle'); const J = this.juggleFx();
    J.skulls = []; J.phase = 0; a.st = 'twist'; a.wp = this.k.wp; this.k.wp = null;
    this.faceTo(this.victim(match) || { x: 0 });
  }
  /** One frame of ¡MALABARES DE CALAVERAS!. */
  atk_juggle(match, a, out) {
    const K = this.k, J = this.juggleFx(), tier = Math.min(2, (this.boss && this.boss.cfg && this.boss.cfg.tier) || 0);
    const f = a.t - (a.t0 || 0);
    if (a.st === 'twist') {                                                                              // hands to his head, a twist, CLICK
      this.aim('raise', 0.2);
      if (a.t === Math.round(JUG.twist * 0.6)) {
        K.noHead = true; this.addSkull(match, true); sfx('clack', 0.9, 0.8); sfx('clack', 0.7, 1.1);
        this.word('¡MALABARES!', '#ffc23a'); this.say('¡DAMAS Y CABALLEROS... MIREN ESTO!', undefined, 70);
      }
      if (a.t >= JUG.twist) { a.st = 'juggle'; a.t0 = a.t; a.next = this.sp(JUG.every[tier]); }
      return false;
    }
    if (a.st === 'juggle') {                                                                             // the cascade grows, the skulls catch fire
      this.jugglePose(f);
      this.stepCascade(match, out, f);
      if (J.skulls.length < JUG.n && f >= a.next) {
        a.next = f + this.sp(JUG.every[tier]); this.addSkull(match, false);
        const n = J.skulls.length;
        if (n === JUG.fireAt) { this.word('¡FUEGO!', '#ff5a2a'); sfx('flame', 0.8, 0.8); }
        else if (n === JUG.n) { this.word('¡DIEZ!', '#ffb84a'); sfx('laugh', 0.8, 0.7); a.st = 'hold'; a.t0 = a.t; }
        else this.word(['', '¡UNA!', '¡DOS!', '¡TRES!', '¡CUATRO!', '¡CINCO!', '¡SEIS!', '¡SIETE!', '¡OCHO!', '¡NUEVE!'][n] || '', '#ffe060');
      }
      return false;
    }
    if (a.st === 'hold') {                                                                               // ten flaming skulls - a moment to admire it
      this.jugglePose(f + 1000); this.stepCascade(match, out, f + 1000);
      if (f >= JUG.hold) { a.st = 'fling'; a.t0 = a.t; this.flingSkulls(match); this.word('¡ARRIBA!', '#ff5a2a'); sfx('whoosh', 1, 0.6); sfx('critwhoosh', 0.8, 0.8); match.shake(4, 8); }
      return false;
    }
    if (a.st === 'fling' || a.st === 'rain') {                                                          // arms up, headless, waiting for the rain
      this.aim('raise', 0.2);
      if (a.st === 'fling' && f >= JUG.fling + JUG.wait) { a.st = 'rain'; a.t0 = a.t; this.planRain(match, tier); this.say('...AHÍ VIENEN.', undefined, 50); }
      if (J.skulls.every((s) => s.done)) { if (a.st === 'rain') { K.wp = a.wp; return true; } }
      return false;
    }
    return true;
  }
  /** His juggling pose: both forearms out in front, each hand bobbing as it throws and catches. */
  jugglePose(f) {
    const K = this.k; this.aim('juggle', 0.3);
    const b = Math.sin(f * 0.55);
    K.p.f1 += b * 0.25; K.p.f2 -= b * 0.25; K.p.u1 += b * 0.08; K.p.u2 -= b * 0.08;
  }
  /** The two points the skulls fly between, just in front of his chest. */
  jugglePts() {
    const j = this.joints(), d = this.k.dir, cx = j.chest.x + d * 34, y = j.chest.y + 18;               // (between his two hands, spread out in front)
    const a = { x: lerp(j.h2.x, cx - d * 26, 0.5), y: lerp(j.h2.y - 6, y, 0.5) }, b = { x: lerp(j.h1.x, cx + d * 26, 0.5), y: lerp(j.h1.y - 6, y, 0.5) };
    return [a, b];
  }
  /** Pops a skull into the cascade (his own the first time; the rest out of a puff of marigolds). */
  addSkull(match, own) {
    const J = this.juggleFx(), [A] = this.jugglePts();
    J.skulls.push({ id: ++J.id, own, x: A.x, y: A.y, rot: 0, age: 0, fire: 0, st: 'juggle', jaw: Math.random() });
    if (!own) { this.petalBurst(match, A.x, A.y - 30, false); sfx('pop', 0.7, 1.2); }
  }
  /** Moves the juggled skulls round the cascade: each flies from one hand to the other on an arc that gets higher (and a
   *  little quicker) the more skulls there are; from the third skull on they catch fire and burn whoever they touch. */
  stepCascade(match, out, f) {
    const J = this.jg, n = J.skulls.length, [A, B] = this.jugglePts();
    const D = JUG.throw * Math.pow(JUG.faster, Math.max(0, n - 3) / 3), H = JUG.arc + JUG.arcPer * n;
    J.skulls.forEach((s, i) => {
      s.age++;
      const p = ((f / D) + (i * 2) / Math.max(1, n)) % 2, k = p % 1, from = p < 1 ? A : B, to = p < 1 ? B : A;
      const h = p < 1 ? H : H * 0.55;                                                                    // (a high throw one way, a low pass back: a cascade)
      const tx = lerp(from.x, to.x, k), ty = lerp(from.y, to.y, k) - Math.sin(k * Math.PI) * h;
      const grow = Math.min(1, s.age / 10);
      s.x = lerp(s.x, tx, 0.5 + grow * 0.5); s.y = lerp(s.y, ty, 0.5 + grow * 0.5); s.rot += 0.18 * (p < 1 ? 1 : -1);
      if (n >= JUG.fireAt && s.age > 20) s.fire = Math.min(1, s.fire + 0.04);
      if (s.fire > 0.5) {
        out.push(this.bhit('jgc' + s.id + '_' + Math.floor(f / 30), s.x - SKH.r, s.y - SKH.r, s.x + SKH.r, s.y + SKH.r, ...SKH.hit));
        if (f % 3 === i % 3) match.particles.push({ x: s.x, y: s.y - 6, vx: (Math.random() - 0.5) * 0.8, vy: -1 - Math.random(), life: 16, color: [0xffc23a, 0xff5a2a][i % 2], size: 2, grav: -0.03 });
      }
    });
  }
  /** Flings every skull straight up out of sight (they all catch fire if they haven't). */
  flingSkulls(match) {
    for (const s of this.jg.skulls) { s.st = 'up'; s.vx = (Math.random() - 0.5) * 3; s.vy = -12 - Math.random() * 4; s.fire = 1; }
    this.flashW = 4; void match;
  }
  /** Chooses where each skull comes down: a few on you, the rest spread across the arena, his own last - onto his neck. */
  planRain(match, tier) {
    const J = this.jg, others = J.skulls.filter((s) => !s.own), mine = J.skulls.find((s) => s.own), v = this.victim(match);
    const spots = [];
    for (let i = 0; i < others.length; i++) spots.push(i < JUG.onYou[tier] && v ? v.x + (Math.random() - 0.5) * 50 : (Math.random() * 2 - 1) * JUG.span);
    spots.sort(() => Math.random() - 0.5);
    others.forEach((s, i) => { Object.assign(s, { st: 'wait', delay: i * this.sp(JUG.drop[tier]), tx: spots[i], x: spots[i], y: -430, vy: JUG.fall[tier], sw: Math.random() * 6 }); });
    if (mine) Object.assign(mine, { st: 'wait', delay: others.length * this.sp(JUG.drop[tier]) + Math.round(430 / JUG.fall[tier] * 0.45), tx: this.k.x, x: this.k.x, y: -430, vy: JUG.fall[tier] + 0.4, sw: 0, home: true });
  }
  /** Moves the skulls once they've been flung: up and away, then each in turn drifting slowly down over its ring, bursting
   *  into fire where it lands - his own drops back onto his neck. */
  stepJuggle(match, out) {
    const J = this.jg; if (!J) return;
    for (const s of J.skulls) {
      if (s.st === 'up') { s.x += s.vx; s.y += s.vy; s.vy *= 0.985; s.rot += 0.3; if (s.y < -520) s.st = 'gone'; continue; }
      if (s.st === 'wait') { if (--s.delay <= 0) { s.st = 'fall'; sfx('flame', 0.35, 0.6 + Math.random() * 0.2); } continue; }
      if (s.st !== 'fall') continue;
      s.y += s.vy; s.rot += 0.05; s.sw += 0.05;
      if (s.home) {                                                                                       // his own skull: it homes onto his neck
        const j = this.joints(); s.x = lerp(s.x, j.head.x, 0.08);
        if (s.y >= j.head.y) { s.st = 'out'; s.done = true; this.k.noHead = false; sfx('clack', 1, 0.7); this.word('CLICK', '#f4ecd8'); this.petalBurst(match, j.head.x, j.head.y, false); }
        continue;
      }
      s.x = s.tx + Math.sin(s.sw) * 14 * JUG.sway;
      out.push(this.bhit('jgf' + s.id, s.x - SKH.r, s.y - SKH.r, s.x + SKH.r, s.y + SKH.r, ...SKH.hit));
      const gy = this.groundAt(s.x, s.y - s.vy);
      if (s.y >= gy - 8) {
        s.st = 'out'; s.done = true;
        out.push(this.bhit('jgb' + s.id, s.x - SKH.burst.r, gy - SKH.burst.r, s.x + SKH.burst.r, gy + 2, ...SKH.burst.hit, { radial: true }));
        for (let i = 0; i < 12; i++) { const q = -Math.PI * Math.random(); match.particles.push({ x: s.x, y: gy - 6, vx: Math.cos(q) * (1 + Math.random() * 3), vy: Math.sin(q) * (2 + Math.random() * 3), life: 26, color: [0xffffff, 0xffc23a, 0xff5a2a, P.mari][i % 4], size: 2 + (i % 2), grav: 0.12 }); }
        this.petalBurst(match, s.x, gy - 10, false); sfx('bighit', 0.5, 1.2); sfx('clack', 0.6, 0.6); match.shake(3, 6);
      }
    }
    for (const s of J.skulls) if (s.st === 'gone') { s.st = 'wait'; s.delay = 99999; }                    // (out of sight until planRain gives it a spot)
  }
  /** Clears the act (a cutscene, an act change): his head goes back on. */
  clearJuggle() { if (this.jg && this.k) this.k.noHead = false; this.jg = null; }

  /** Draws the skulls (3D like his own head - the cel-shaded model - with fire on the ones burning) and, while they
   *  fall, a warning ring on the ground under each that tightens as it gets close. */
  drawJuggle(g, gl, t) {
    const J = this.jg; if (!J || !J.skulls.length) return;
    const M = this.m3, K = this.k;
    for (const s of J.skulls) {
      if (s.st === 'wait' || s.st === 'out' || s.st === 'gone') {
        if (s.st === 'wait' && s.delay < 60 && !s.home) { const k = 1 - s.delay / 60; g.lineStyle(2, 0xff5a2a, 0.3 * k); g.strokeEllipse(s.tx, this.groundAt(s.tx, -200), 60, 12); g.lineStyle(0); }
        continue;
      }
      if (s.st === 'fall' && !s.home) {                                                                   // the ring on the ground
        const gy = this.groundAt(s.x, s.y), k = Math.max(0, 1 - (gy - s.y) / 430), w = lerp(60, 28, k);
        g.fillStyle(0x000000, 0.25 * k); g.fillEllipse(s.x, gy, w, w * 0.22);
        g.lineStyle(2, 0xff3a2a, 0.4 + 0.5 * k); g.strokeEllipse(s.x, gy, w, w * 0.22); g.lineStyle(0);
      }
      const grow = s.st === 'juggle' ? Math.min(1, s.age / 10) : 1, sc = K.size * 0.75 * grow;
      if (s.fire > 0) {
        gl.fillStyle(0xff5a2a, 0.18 * s.fire); gl.fillCircle(s.x, s.y - 4, 13 * grow);
        this.flame(gl, s.x, s.y - 12, 8 * s.fire * grow, (12 + Math.sin(t * 0.5 + s.id) * 3) * s.fire * grow, t + s.id * 7, s.fire > 0.6 ? 0xff7a2a : 0xffa82a);
        if (s.st === 'fall') { gl.fillStyle(0xff5a2a, 0.35); gl.fillTriangle(s.x - 8, s.y - 16, s.x + 8, s.y - 16, s.x, s.y - 50); }   // its flame trail streams up as it falls
      }
      if (M) { M.org = [s.x, s.y]; this.skull3d(gl, { x: s.x, y: s.y }, s.rot, K.dir, sc, K.form, 0.2 + 0.3 * Math.abs(Math.sin(t * 0.2 + s.jaw * 6)), s.x, s.own ? 0.8 : 0.5, t); }
      else this.drawSugarSkull(g, s.x, s.y, 0.8 * grow, s.rot);                                         // (no model: the sim)
    }
  }
}

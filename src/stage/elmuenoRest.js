// DON ELMUENO's whole fight turns on this: HE CAN'T BE HURT UNTIL HE RESTS. While he's up and fighting every hit just
// clacks off his bones (¡NO ME DUELE!); after a run of attacks the old man is worn out and stops for a breather in one
// of three rests, and that is the only time he takes damage (a little extra, even). Being dizzy (a missed headbutt /
// suplex, his skull knocked home, the dance broken) counts as a short rest too.
//   LA SIESTA        he lies down on his back, hands behind his skull, one knee up, and snores (Zzz, his jaw flapping)
//   ¡AY, MI ESPALDA! bent double, hands on his knees, panting - then he arches back and cracks his spine (¡CRACK!)
//   UN CAFECITO      he sits down with a clay cup of hot chocolate and sips it... and it pours straight out through his ribs
// A Limit that lands while he's up knocks the wind out of him: no damage, but he rests right after what he's doing.
// The three are mixed in to ElmuenoArena (elmuenoBossStage.js) like his other topic files.
import { sfx } from '../audio/sfx.js';
import { P } from './elmuenoBossStage.js';
import { BossArena } from './bossBase.js';

const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
// attacks between rests, by act (I-IV)
const EVERY = [3, 3, 3, 4];
// how long a rest lasts (frames) by tier (NORMAL / HARD / NIGHTMARE); the first and last `EDGE` frames he's lying down / getting up
const LEN = [330, 270, 220], EDGE = 34;
// damage while resting (x his usual hurt boxes)
const BONUS = 1.25;
// LA SIESTA: frames between his Zs; ¡AY, MI ESPALDA!: when (frames before the end) he arches and cracks his back;
// UN CAFECITO: frames between sips, how long a sip lasts
const SIESTA = { z: 38 }, BACK = { crack: 70 }, CAFE = { every: 80, sip: 34 };
// the rests in the order he picks from (never the same one twice running)
const KINDS = ['siesta', 'espalda', 'cafe'];
// what he says as he stops (Spanish, then English) and as he gets up
const LINES = {
  siesta: ['¡AY, QUÉ SUEÑO!', 'OH, I\'M SO SLEEPY... JUST FIVE MINUTES...'],
  espalda: ['¡AY, MI ESPALDA!', 'OH, MY BACK! I\'M NOT AS YOUNG AS I WAS... OR AS ALIVE.'],
  cafe: ['UN CAFECITO...', 'A LITTLE BREAK. CHAMPURRADO, LIKE MI ABUELA MADE.'],
  up: ['¡YA DESCANSÉ!', '¡ÁNDALE!', '¡OTRA VEZ!'],
};

/** DON ELMUENO's armour-and-rest rhythm: armoured while he fights, hurtable only while he rests (or is dizzy). Mixed in to ElmuenoBossStage. */
export class ElmuenoRest {
  /** Can he be hurt right now? Only while resting or dizzy. */
  vulnerable() { return !!this.rest || this.dizzy > 0; }
  /** What his hurt boxes are worth now: 0 while he's up (armour), x`BONUS` resting, x1.5 dizzy. */
  hurtMult() { return this.dizzy > 0 ? 1.5 : this.rest ? BONUS : 0; }
  /** Every attack he starts tires him a little (the world flip doesn't). */
  tireUp(name) { if (name !== 'cambio') this.tired = (this.tired || 0) + 1; }

  /**
   * Called from idle() between attacks: starts a rest once he's done his act's run of attacks (or a Limit winded him),
   * and runs the rest while it lasts. Returns true while resting (idle() does nothing else then).
   */
  restIdle(match) {
    const B = this.boss; if (!B || B.dying) return false;
    if (!this.rest && ((this.tired || 0) >= EVERY[this.act] || this.winded) && this.k.y >= 0) this.startRest(match);
    if (!this.rest) return false;
    B.wait = 999;
    this.stepRest(match);
    return true;
  }
  /** He stops for a breather: picks a rest he didn't just do (or `pick`), puts his tools down, says so. */
  startRest(match, pick) {
    const B = this.boss, list = KINDS.filter((k) => k !== this.lastRest), kind = pick || list[Math.floor(Math.random() * list.length)];
    const len = Math.round(LEN[Math.min(2, B.cfg.tier || 0)]);
    this.rest = { kind, t: 0, len, wp: this.k.wp, wp2: this.k.wp2 };
    this.lastRest = kind; this.tired = 0; this.winded = false;
    this.k.wp = kind === 'cafe' ? 'cup' : null; this.k.wp2 = null; this.k.jaw = 0;
    this.word(LINES[kind][0], '#ffd27a'); this.say(LINES[kind][1], 'DON ELMUENO', 120);
    match.popText({ x: this.k.x, y: -110 }, 'HE\'S RESTING - HIT HIM NOW!', '#ffe060');
    sfx('clack', 0.7, 0.7);
  }
  /** He's rested: tools back in his hands, a shout, and straight back to it. `quiet` = no shout (an act change cut it short). */
  endRest(match, quiet) {
    const R = this.rest; if (!R) return;
    this.rest = null; this.k.wp = R.wp; this.k.wp2 = R.wp2; this.k.sink = 0; this.k.jaw = 0;
    if (quiet || !this.boss) return;
    this.boss.wait = 14;
    this.word(LINES.up[Math.floor(Math.random() * LINES.up.length)], '#ff9a1a');
    sfx('clack', 0.9, 1.1); match.shake(3, 8);
  }
  /** One frame of a rest: settling into it, the rest itself (each its own life), getting back up. */
  stepRest(match) {
    const R = this.rest, K = this.k, t = ++R.t, end = R.len - t, k = t < EDGE ? 0.12 : 0.2, hd = this.joints().head;
    if (end <= 0) { this.endRest(match); return; }
    if (end < EDGE) { this.aim(K.form === 'farmer' ? 'idle' : 'stance', 0.16); K.sink *= 0.8; K.jaw *= 0.8; return; }
    if (R.kind === 'siesta') {
      this.aim('siesta', k); K.sink = -4; K.p.t1 += Math.sin(t * 0.03) * 0.01;              // (his raised knee sways)
      K.jaw = t > EDGE ? 0.25 + 0.25 * Math.sin(t * 0.08) : 0;                                 // (snoring)
      if (t > EDGE && t % SIESTA.z === 0) { const n = (t / SIESTA.z) % 3; match.popText({ x: hd.x - K.dir * 6, y: hd.y + 50 }, ['z', 'Z', 'Zz'][n], '#bfe8ff'); if (n === 2) sfx('whoosh', 0.25, 0.5); }
    } else if (R.kind === 'espalda') {
      if (end < BACK.crack) {
        const q = 1 - (end - EDGE) / (BACK.crack - EDGE);
        this.aim(q < 0.5 ? 'espalda' : 'crack', q < 0.5 ? 0.1 : 0.25); K.jaw = 0.5;
        if (end === BACK.crack - 20) { this.word('¡CRACK!', '#f4ecd8'); sfx('clack', 1, 0.6); match.shake(4, 8); }
        if (end === BACK.crack - 26 || end === BACK.crack - 32) { sfx('clack', 0.8, 0.9 + Math.random() * 0.4); this.dust(match, hd.x - K.dir * 14, hd.y + 30); }
      } else {
        this.aim('espalda', k); K.jaw = 0.3 + 0.3 * Math.abs(Math.sin(t * 0.22));             // (panting)
        K.p.lean += Math.sin(t * 0.22) * 0.02;
        if (t % 60 === 30) match.popText({ x: hd.x, y: hd.y + 50 }, ['*JADEO*', '¡UF!', '¡AY, AY!'][(t / 60 | 0) % 3], '#ffd27a');
      }
    } else {
      K.sink = 12;
      const c = (t - EDGE) % CAFE.every, sip = t > EDGE && c < CAFE.sip;
      this.aim(sip ? 'sip' : 'sitcup', sip ? 0.2 : 0.12);
      K.jaw = sip ? 0.45 : 0.05;
      if (sip && c === 12) sfx('whoosh', 0.3, 1.6);
      if (sip && c > 10 && c < CAFE.sip + 16) this.drip(match);                                // (it goes straight through him)
      if (t > EDGE && c === CAFE.sip + 30) match.popText({ x: hd.x, y: hd.y + 50 }, ['¡AH, QUÉ RICO!', '...¿OTRA VEZ SE ME SALIÓ?', 'MMM...'][((t / CAFE.every) | 0) % 3], '#ffd27a');
    }
  }
  /** UN CAFECITO's joke: the chocolate he sips runs out between his ribs and his pelvis and drips on the ground. */
  drip(match) {
    const j = this.joints();
    if (Math.random() < 0.5) return;
    const u = Math.random(), x = j.chest.x + (j.hip.x - j.chest.x) * u + (Math.random() - 0.5) * 10, y = j.chest.y + (j.hip.y - j.chest.y) * u;
    match.particles.push({ x, y, vx: (Math.random() - 0.5) * 0.4, vy: 0.4, life: 26, color: Math.random() < 0.7 ? 0x6a3418 : 0x8a4a22, size: 2, grav: 0.22 });
  }
  /** A puff of bone dust (his back cracking). */
  dust(match, x, y) { for (let i = 0; i < 6; i++) { const q = Math.random() * Math.PI * 2; match.particles.push({ x, y, vx: Math.cos(q) * 1.5, vy: Math.sin(q) * 1.5 - 0.6, life: 18, color: 0xf4ecd8, size: 2, drag: 0.92 }); } }

  /**
   * A hit that clacked off him (he isn't resting): it still breaks his dance (the real one's been found) - and now
   * and then he gloats about it; the first time, a tip says when he CAN be hurt.
   */
  onArmor(match, x, y) {
    this.danzaHurt(match);
    if (!this.armorTipped) { this.armorTipped = true; this.say('HE CAN\'T BE HURT WHILE HE FIGHTS - WAIT FOR HIM TO REST!', 'TIP', 150, '#ffe060'); }
    if ((this.t - (this.armorT || -99)) > 50) { this.armorT = this.t; match.popText({ x, y: y + 40 }, ['¡NO ME DUELE!', 'TINK!', '¡JA! ¡PURO HUESO!'][(this.t / 50 | 0) % 3], '#d8e0e8'); }
  }
  /** A Limit on him: full damage while he rests; while he's up it just knocks the wind out of him (he rests next). */
  superHit(match, f, dmg) {
    if (this.vulnerable()) return BossArena.prototype.superHit.call(this, match, f, dmg);
    if (!this.boss || this.boss.dying || match.over) return 0;
    this.winded = true;
    const c = this.core(); match.popText({ x: c.x, y: c.y - 60 }, '¡UF! KNOCKED THE WIND OUT OF HIM!', '#ffe060');
    sfx('bighit', 0.8, 0.9); match.shake(8, 14);
    return 0;
  }

  /** Over his head while he rests: a bar of how much rest he has left (marigold, draining). */
  drawRest(x) {
    const R = this.rest; if (!R) return;
    const hd = this.joints().head, k = clamp(1 - R.t / R.len, 0, 1), w = 44, y = hd.y - 34;
    x.fillStyle(0x140a18, 0.8); x.fillRoundedRect(hd.x - w / 2 - 2, y - 2, w + 4, 7, 3);
    x.fillStyle(k < 0.25 ? 0xff5a3a : P.mari, 1); x.fillRoundedRect(hd.x - w / 2, y, Math.max(2, w * k), 3, 1.5);
  }
  /** UN CAFECITO's steam curling up off his cup. */
  drawSteam(gl, t) {
    const R = this.rest; if (!R || R.kind !== 'cafe') return;
    const j = this.joints(), c = { x: j.h1.x + j.sv.x * 10, y: j.h1.y + j.sv.y * 10 };
    for (let i = 0; i < 3; i++) { const q = ((t * 0.02 + i / 3) % 1); gl.fillStyle(0xfff0e0, 0.35 * (1 - q)); gl.fillCircle(c.x + Math.sin(t * 0.08 + i * 2) * 3, c.y - 4 - q * 22, 2 + q * 3); }
  }
}

// Fighter methods: MELODIE (def melodie.js) - the song at the end. THE SCORE fills as she lands hits (and takes them);
// full, her down special MODULATEs her into the next MOVEMENT (I -> II -> III: faster, harder, more eyes watching round
// her; III shoots, and after its time DA CAPO - back to I). GAZE (neutral: homing eyes), REPERTOIRE (side: a door opens
// and the next weapon of her set comes out - gun, dagger, sword, cross), VEIL (up: down through one door, up out of
// another), FERMATA (down: a crescent guard - whoever strikes it is stunned, projectiles come back as eyes) and her Limit
// FINALE (an eye opens in the sky, pillars of light, the explosion). Her voice: Japanese call-outs, the English small in
// their corner (JpVoice); every hit she lands sings a note of the scale (ド レ ミ ...). Reached through the `def.show`
// hooks (fighterShow.js): melodieSpecial / melodieStep / melodieTick / melodieBonus / melodieLanded / melodieHurt /
// melodieCounter / melodieKO / drawMelodie / drawMelodieHud / finaleLimit. Mixed into the Fighter class - `this` is she.
import { sfx } from '../audio/sfx.js';
import { FONT } from '../config.js';
import { playMusic, nowPlaying, musicExists } from '../audio/music.js';
import { burstHit, skyLayer, foesOf, spawnShot, nearestFoe } from './showShot.js';
import { hex } from '../fx/sfMovement.js';
import { neonSlash, neonImpact, neonRise, neonRamp } from '../fx/sfSlash.js';
import { sfSpawn } from '../fx/sfRunner.js';
import { JpVoice, JP_FONT } from './jpVoice.js';

const RAD = Math.PI / 180;
// what she says (Japanese, then the English shown small in the corner)
const ML_LINES = {
  gaze: ['見てるよ。', 'I SEE YOU.'], gaze3: ['目を開けて。', 'OPEN YOUR EYES.'],
  gun: ['バン。', 'BANG.'], dagger: ['刺さるよ。', 'THESE STICK.'], sword: ['落ちろ。', 'FALL.'], cross: ['祈って。', 'PRAY.'], all: ['全部あげる。', 'TAKE IT ALL.'],
  veil: ['また後で。', 'SEE YOU LATER.'], fermata: ['止まれ。', 'HOLD.'], stunned: ['静かに。', 'QUIET.'],
  mov: [null, ['第二楽章。', 'SECOND MOVEMENT.'], ['第三楽章。', 'THIRD MOVEMENT.']], dacapo: ['ダ・カーポ。', 'FROM THE TOP.'],
  combo: { 3: ['きれいな音。', 'WHAT A PRETTY SOUND.'], 5: ['もっと聞かせて。', 'LET ME HEAR MORE.'], 8: ['アンコール！', 'ENCORE!'], 12: ['フィナーレ。', 'FINALE.'] },
  big: ['響け！', 'RING OUT!'], ko: ['おやすみ。', 'GOOD NIGHT.'],
  curtain: ['幕を上げて。', 'RAISE THE CURTAIN.'], end: ['これは終わりじゃない。', 'THIS IS NOT THE END.'],
};
// the scale her hits sing, one note a hit in a combo (solfege in katakana; the English is the note)
const SCALE = [['ド', 'DO'], ['レ', 'RE'], ['ミ', 'MI'], ['ファ', 'FA'], ['ソ', 'SOL'], ['ラ', 'LA'], ['シ', 'TI']];
// how long two hits can be apart and still be one combo (frames)
const COMBO_GAP = 48;
// what's drawn for each weapon on the HUD and in the door
const WEAPON_NAME = { gun: 'GUN', dagger: 'DAGGER', sword: 'SWORD', cross: 'CROSS' };

/** MELODIE's own methods (attached to Fighter.prototype). */
export class FighterMelodie {
  // ------------------------------------------------------------------ basics
  /** Her blade's light and her pale light as effect ramps (matched to her costume). */
  mlRamps() {
    const P = this.pal, key = P.mid + ':' + (P.accent ?? 0);
    if (!this._mlR || this._mlRK !== key) { this._mlRK = key; this._mlR = { main: neonRamp(P.mid, hex), pale: neonRamp(P.accent ?? 0xc8b4ff, hex) }; }
    return this._mlR;
  }
  /** Her voice (made the first time she speaks). */
  mlVoice() { return this.mlV || (this.mlV = new JpVoice(this)); }
  /** Says a line. */
  mlSay(line, quiet) { if (line) this.mlVoice().say(line[0], line[1], quiet); }
  /** Something to happen `wait` frames from now (her own little queue, stepped by melodieTick). */
  mlLater(wait, fn) { (this.mlQ = this.mlQ || []).push({ at: this.age + wait, fn }); }
  /** A pixel effect in the world round a box. */
  mlFx(fx, x0, y0, x1, y1, pad = 40) {
    return sfSpawn(this.match, fx, { x: Math.min(x0, x1) - pad, y: Math.min(y0, y1) - pad, w: Math.abs(x1 - x0) + pad * 2, h: Math.abs(y1 - y0) + pad * 2 });
  }
  /** A flash of light at (x, y). */
  mlFlash(x, y, ramp, size = 1) { this.mlFx(neonImpact({ x, y, colors: ramp, size, seed: (this.age * 13 + x) | 0 }), x, y, x, y, 34 * size); }
  /** Her movement now (0 = I, 1 = II, 2 = III). */
  mlMovNow() { return this.mlMov || 0; }
  /** The current movement's numbers. */
  mlMovDef() { return this.def.show.movements[this.mlMovNow()]; }
  /** Adds notes to her SCORE (capped; a chime when it fills). */
  mlAddScore(n) {
    const S = this.def.show.score, was = this.mlScore || 0;
    if (this.mlMovNow() >= 2) return;                                                           // (III: the score waits for DA CAPO)
    this.mlScore = Math.min(S.max, was + n);
    if (this.mlScore >= S.max && was < S.max && !this.match.demo) { sfx('limitready', 0.4, 1.3); this.match.popText(this, 'MODULATE READY', '#' + (this.pal.accent ?? 0xc8b4ff).toString(16).padStart(6, '0')); }
  }

  // ------------------------------------------------------------------ specials
  /** Her specials: GAZE / REPERTOIRE / VEIL / FERMATA (MODULATE with the SCORE full). */
  melodieSpecial(c) {
    if (c.up) {
      if (this.usedUpB) return false;
      this.usedUpB = true; this.startAttack('upb'); this.mlSay(ML_LINES.veil, true); return true;
    }
    if (c.down) {
      if ((this.mlScore || 0) >= this.def.show.score.max && this.mlMovNow() < 2) { this.startAttack('modulate'); this.invincible = Math.max(this.invincible, this.def.moves.modulate.armor); sfx('limit', 0.5, 1.4); return true; }
      this.startAttack('downB'); sfx('shield', 0.4, 1.6); this.mlSay(ML_LINES.fermata, true); return true;
    }
    if (Math.abs(c.x) > 0.5) {
      if (!this.grounded && this.mlDoorUsed) return false;
      if (!this.grounded) this.mlDoorUsed = true;
      this.facing = Math.sign(c.x); this.startAttack('sideB'); return true;
    }
    this.startAttack('neutralB'); return true;
  }

  /** Every frame of one of her specials (false = st_attack goes on with the usual hits and the end). */
  melodieStep(m, c) {
    const t = this.t, n = this.moveName, F = this.facing, R = this.mlRamps();
    if (n === 'neutralB') {
      if (!this.grounded) this.vy = Math.min(this.vy, 1.2);
      if (t === m.castAt) this.mlGaze(m);
      return false;
    }
    if (n === 'sideB') {
      if (!this.grounded) this.vy = Math.min(this.vy, 1.0);
      if (t === 7) this.mlSlashAt(this.x + F * 10, this.y - 50, 22, F > 0 ? 200 : -20, F > 0 ? 280 : -100, R.pale, 4);
      if (t === m.openAt) this.mlRepertoire(m);
      return false;
    }
    if (n === 'upb') {
      if (t < m.outAt && t > 2) { this.vy = Math.min(this.vy, 0.3); this.vx *= 0.8; }
      if (t === m.sinkAt) {                                                                  // the door under her feet; she's gone
        this.mlDoor(this.x, this.y, 'floor', 26); sfx('glitch', 0.4, 0.8); sfx('whoosh', 0.4, 0.6);
        this.mlVeil = { x0: this.x, y0: this.y };
      }
      if (t >= m.sinkAt && t < m.outAt) { this.invincible = Math.max(this.invincible, 2); this.vx = 0; this.vy = 0; }
      if (t === m.outAt) {                                                                   // out of another, `dist` the way the stick points
        let dx = c ? c.x : 0, dy = c ? c.y : 0; const len = Math.hypot(dx, dy);
        if (len < 0.3) { dx = 0; dy = -1; } else { dx /= len; dy /= len; }
        if (dy > 0.2) dy = 0.2;                                                              // (never straight down)
        this.x += dx * m.dist; this.y += dy * m.dist; this.grounded = false; this.platform = null;
        if (Math.abs(dx) > 0.3) this.facing = Math.sign(dx);
        this.vy = -3.2; this.vx = dx * 2;
        this.mlDoor(this.x, this.y - 30, 'stand', 24);
        burstHit(this, this.x, this.y - 30, m.burst.r, m.burst, 'mlveil' + this.attackId, 'VEIL');
        this.mlFlash(this.x, this.y - 30, R.pale, 1.1); sfx('slash', 0.5, 1.1); sfx('ding', 0.3, 1.8);
      }
      if (t >= m.frames) { this.setState(this.grounded ? 'idle' : 'helpless'); return true; }
      return false;
    }
    if (n === 'downB') {                                                                     // FERMATA: the guard
      if (!this.grounded) this.vy = Math.min(this.vy, 0.6);
      return false;
    }
    if (n === 'modulate') {
      if (!this.grounded) this.vy = Math.min(this.vy, 0.2);
      if (t === m.at) this.mlModulate(m);
      return false;
    }
    return false;
  }

  /** A blade arc round (x, y), angles in degrees. */
  mlSlashAt(x, y, r, a0, a1, ramp, thick = 5, dur = 0.3) {
    this.mlFx(neonSlash({ x, y, r, a0: a0 * RAD, a1: a1 * RAD, colors: ramp, thick, dur, seed: (this.age * 31 + r) | 0 }), x - r, y - r, x + r, y + r, 30);
  }

  /** GAZE: one, two or three eyes (by movement) open in front of her palm and go after the nearest foe. */
  mlGaze(m) {
    const mv = this.mlMovNow(), k = mv + 1, E = m.eye, F = this.facing;
    this.mlSay(mv >= 2 ? ML_LINES.gaze3 : ML_LINES.gaze);
    sfx('ding', 0.35, 1.1); sfx('whoosh', 0.3, 1.6);
    for (let i = 0; i < k; i++) {
      const a = (i - (k - 1) / 2) * E.spread * RAD;
      const s = spawnShot(this.match, this, { x: this.x + F * 18, y: this.y - 36, vx: Math.cos(a) * F * E.speed, vy: Math.sin(a) * E.speed, life: E.life, solid: false, name: 'GAZE',
        w: E.r * 2, h: E.r * 2, hit: { dmg: E.dmg, angle: E.angle, base: E.base, growth: E.growth },
        step: (q) => this.mlEyeStep(q, E), draw: (g, q) => this.mlDrawEye(g, q.x, q.y, E.r, Math.atan2(q.vy, q.vx), q.t, Math.min(1, q.life / 10)) });
      s.hitId = 'mleye' + this.age + ':' + i; s.mlEye = mv >= 2;
    }
  }
  /** An eye in flight: it turns toward the nearest foe for `home` frames, a trail of light behind it. */
  mlEyeStep(q, E) {
    if (q.t < E.home) {
      const o = nearestFoe(this, q);
      if (o) {
        const c = o.center(), want = Math.atan2(c.y - q.y, c.x - q.x), cur = Math.atan2(q.vy, q.vx);
        let d = want - cur; while (d > Math.PI) d -= 2 * Math.PI; while (d < -Math.PI) d += 2 * Math.PI;
        const nd = cur + Math.max(-E.turn, Math.min(E.turn, d)), sp = Math.hypot(q.vx, q.vy);
        q.vx = Math.cos(nd) * sp; q.vy = Math.sin(nd) * sp;
      }
    }
    if (q.t % 3 === 0) this.match.particles.push({ x: q.x - q.vx * 2, y: q.y - q.vy * 2, vx: -q.vx * 0.1, vy: -q.vy * 0.1, life: 14, color: q.t % 6 ? this.pal.mid : (this.pal.accent ?? 0xc8b4ff), size: 2 });
  }
  /** An eye: a white almond with a violet iris and a dark slit, its lashes of light; it blinks now and then. */
  mlDrawEye(g, x, y, r, a, t, al = 1) {
    const P = this.pal, acc = P.accent ?? 0xc8b4ff, blink = t % 46 > 42, ca = Math.cos(a), sa = Math.sin(a);
    const pt = (u, v) => ({ x: x + u * ca - v * sa, y: y + u * sa + v * ca });
    g.fillStyle(P.mid, 0.25 * al); g.fillCircle(x, y, r + 4);
    const top = [], bot = [];
    for (let i = 0; i <= 8; i++) { const u = -r + (2 * r * i) / 8, h = Math.sqrt(Math.max(0, 1 - (u / r) ** 2)) * r * (blink ? 0.12 : 0.62); top.push(pt(u, -h)); bot.push(pt(u, h)); }
    g.fillStyle(0xffffff, al); g.fillPoints(top.concat(bot.reverse()), true);
    if (!blink) {
      const c = pt(r * 0.15, 0);
      g.fillStyle(P.mid, al); g.fillCircle(c.x, c.y, r * 0.45); g.fillStyle(0x0c0820, al); g.fillRect(c.x - 0.75, c.y - r * 0.35, 1.5, r * 0.7);
      g.fillStyle(0xffffff, al); g.fillRect(c.x - r * 0.25, c.y - r * 0.25, 1.2, 1.2);
    }
    g.lineStyle(1, acc, 0.9 * al); g.strokePoints(top, false); g.lineStyle(0);
    for (const s of [-1, 1]) { const p = pt(-r * 0.2, s * r * 0.7), q2 = pt(-r * 0.5, s * r * 1.15); g.lineStyle(1, acc, 0.7 * al); g.lineBetween(p.x, p.y, q2.x, q2.y); }
    g.lineStyle(0);
  }

  /** REPERTOIRE: a door opens ahead of her and the next weapon of her set comes out of it (all four in III). */
  mlRepertoire(m) {
    const F = this.facing, dx = this.x + F * m.at, dy = this.y, all = this.mlMovNow() >= 2;
    const list = all ? m.set.slice() : [m.set[(this.mlNext || 0) % m.set.length]];
    if (!all) this.mlNext = ((this.mlNext || 0) + 1) % m.set.length;
    this.mlDoor(dx, dy - 28, 'stand', 46, list[0]);
    this.mlSay(all ? ML_LINES.all : ML_LINES[list[0]]);
    sfx('glitch', 0.35, 1.2); sfx('ding', 0.3, 0.9);
    list.forEach((w, i) => this.mlLater(i * 8 + 4, () => { if (this.alive && this.state !== 'respawn') this['mlW_' + w](m[w], dx, dy, F, i); }));
  }
  /** GUN: a pistol at the door's mouth fires three shots straight ahead. */
  mlW_gun(G, dx, dy, F) {
    for (let i = 0; i < G.shots; i++) this.mlLater(i * G.every, () => {
      const s = spawnShot(this.match, this, { x: dx + F * 10, y: dy - 34, vx: F * G.speed, vy: 0, life: G.life, solid: false, name: 'REPERTOIRE: GUN', w: 10, h: 6,
        hit: { dmg: G.dmg, angle: G.angle, base: G.base, growth: G.growth },
        draw: (g, q) => { g.fillStyle(this.pal.mid, 0.4); g.fillRect(q.x - F * 10, q.y - 2, 10, 4); g.fillStyle(0xffffff, 1); g.fillRect(q.x - 2, q.y - 1, 5, 2); } });
      s.hitId = 'mlgun' + this.age + ':' + i; sfx('bighit', 0.3, 2.4); this.mlFlash(dx + F * 12, dy - 34, this.mlRamps().pale, 0.5);
    });
    this.mlGunShow = { x: dx, y: dy - 34, F, at: this.age, len: G.shots * G.every + 10 };
  }
  /** DAGGER: three daggers thrown in a fan, falling a little. */
  mlW_dagger(D, dx, dy, F) {
    for (let i = 0; i < D.n; i++) {
      const a = (i - (D.n - 1) / 2) * D.spread * RAD - 6 * RAD;
      const s = spawnShot(this.match, this, { x: dx + F * 8, y: dy - 30, vx: Math.cos(a) * F * D.speed, vy: Math.sin(a) * D.speed, gravity: D.gravity, life: D.life, solid: true, name: 'REPERTOIRE: DAGGER', w: 10, h: 8,
        hit: { dmg: D.dmg, angle: D.angle, base: D.base, growth: D.growth },
        draw: (g, q) => this.mlDrawDagger(g, q.x, q.y, Math.atan2(q.vy, q.vx)) });
      s.hitId = 'mldag' + this.age + ':' + i;
    }
    sfx('whoosh', 0.45, 1.5);
  }
  /** A thrown dagger, pointing the way it flies. */
  mlDrawDagger(g, x, y, a) {
    const ca = Math.cos(a), sa = Math.sin(a), P = this.pal;
    g.lineStyle(3, P.mid, 0.4); g.lineBetween(x - ca * 8, y - sa * 8, x + ca * 6, y + sa * 6);
    g.lineStyle(1.5, 0xffffff, 1); g.lineBetween(x - ca * 1, y - sa * 1, x + ca * 6, y + sa * 6);
    g.lineStyle(2, 0x2c2450, 1); g.lineBetween(x - ca * 5, y - sa * 5, x - ca * 1, y - sa * 1); g.lineStyle(0);
    g.fillStyle(P.accent ?? 0xc8b4ff, 1); g.fillRect(x - ca * 1 - sa * 2 - 0.5, y - sa * 1 + ca * 2 - 0.5, 1.5, 1.5); g.fillRect(x - ca * 1 + sa * 2 - 0.5, y - sa * 1 - ca * 2 - 0.5, 1.5, 1.5);
  }
  /** SWORD: a great sword falls point-first out of the sky in front of the door and sticks in the floor. */
  mlW_sword(S, dx, dy, F) {
    const x = dx + F * 6, floor = dy;
    const s = spawnShot(this.match, this, { x, y: dy - S.from, vx: 0, vy: S.speed, life: 60, solid: false, name: 'REPERTOIRE: SWORD', w: S.w, h: 40,
      hit: { dmg: S.dmg, angle: S.angle, base: S.base, growth: S.growth },
      step: (q) => {
        if (!q.stuck && q.y + 20 >= floor) { q.stuck = true; q.y = floor - 20; q.vy = 0; q.spec.harmless = true; q.life = 26; this.match.shake(3, 4); sfx('clang', 0.5, 1.2); this.mlFlash(q.x, floor - 4, this.mlRamps().pale, 0.8); }
      },
      draw: (g, q) => this.mlDrawSword(g, q.x, q.y, Math.min(1, q.life / 10)) });
    s.hitId = 'mlsword' + this.age; sfx('whoosh', 0.5, 0.6);
  }
  /** The great sword, point down: a long white blade with a violet edge, a cross-guard with an eye, a dark grip. */
  mlDrawSword(g, x, y, al) {
    const P = this.pal, acc = P.accent ?? 0xc8b4ff;
    g.fillStyle(P.mid, 0.25 * al); g.fillRect(x - 6, y - 26, 12, 48);
    g.fillStyle(0xffffff, al); g.fillTriangle(x - 3, y - 12, x + 3, y - 12, x, y + 22); g.fillRect(x - 3, y - 18, 6, 6);
    g.fillStyle(acc, al); g.fillRect(x + 1, y - 16, 1, 30);
    g.fillStyle(0x2c2450, al); g.fillRect(x - 9, y - 21, 18, 3); g.fillRect(x - 1.5, y - 32, 3, 11);
    g.fillStyle(P.mid, al); g.fillCircle(x, y - 20, 2); g.fillStyle(0xffffff, al); g.fillRect(x - 0.5, y - 20.5, 1, 1);
  }
  /** CROSS: a moment later a pillar of light shaped like a cross rises out of the floor at the door. */
  mlW_cross(C, dx, dy, F) {
    this.mlLater(C.delay, () => {
      const x = dx + F * 4, M = this.match;
      M.limitHits.push({ t: 0, hb: { x1: x - C.w / 2, x2: x + C.w / 2, y1: dy - C.h, y2: dy, h: { dmg: C.dmg, angle: C.angle, base: C.base, growth: C.growth }, owner: this, facing: F, id: 'mlcross' + this.age, pillar: true, label: 'REPERTOIRE: CROSS' } });
      (this.mlCrosses = this.mlCrosses || []).push({ x, y: dy, h: C.h, at: this.age });
      this.mlFx(neonRise({ x, y: dy, h: C.h, w: 12, colors: this.mlRamps().pale, colors2: this.mlRamps().main, seed: (this.age * 3) | 0 }), x, dy - C.h, x, dy, 30);
      sfx('ding', 0.45, 0.8); sfx('bighit', 0.4, 1.2); M.shake(3, 5);
    });
  }
  /** Opens one of her doors at (x, y): 'stand' = a tall door standing up, 'floor' = one lying under her feet. */
  mlDoor(x, y, kind, life, weapon) { (this.mlDoors = this.mlDoors || []).push({ x, y, kind, life, t: 0, F: this.facing, weapon }); }

  /** MODULATE: the next movement - a ring of eyes bursts out, everyone near is knocked back, her look and her music
   *  change. */
  mlModulate(m) {
    const M = this.match, next = Math.min(2, this.mlMovNow() + 1), R = this.mlRamps();
    this.mlMov = next; this.mlScore = 0;
    if (next === 2) this.mlMovT = this.def.show.movements[2].time;
    burstHit(this, this.x, this.y - 30, m.burst.r, m.burst, 'mlmod' + this.attackId, 'MODULATE');
    this.mlFlash(this.x, this.y - 30, R.pale, 2.2); this.mlRing = { at: this.age, x: this.x, y: this.y - 30 };
    M.shake(8, 12); sfx('bighit', 0.8, 0.7); sfx('limitready', 0.6, 0.9);
    this.mlSay(ML_LINES.mov[next]);
    this.mlMusic();
  }
  /** Her theme follows her movement: III's layer while she's in III (only if her theme is what's playing). */
  mlMusic() {
    const d = this.def, now = nowPlaying(), want = this.mlMovNow() >= 2 ? d.musicIII : d.music;
    if (this.match.demo || !want || !musicExists(want) || (now !== d.music && now !== d.musicIII) || now === want) return;
    playMusic(this.match, want);
  }

  // ------------------------------------------------------------------ hooks
  /** Every frame: the score's slow trickle, III's time and its eyes' rays, her queue, her doors, her voice. */
  melodieTick() {
    const S = this.def.show, M = this.match;
    if (this.grounded || this.state === 'ledge' || this.state === 'respawn') this.mlDoorUsed = false;
    if (this.state !== 'respawn' && !M.demo) this.mlAddScore(S.score.tick);
    const D = this.mlMovDef(); this.demonSpeed = D.speed;
    if (this.mlMovNow() >= 2) {                                                                // III: it ends; its eyes shoot
      this.mlMovT = (this.mlMovT || 0) - 1;
      if (this.mlMovT <= 0) { this.mlMov = 0; this.mlScore = 0; this.mlSay(ML_LINES.dacapo); sfx('ding', 0.4, 0.7); this.mlMusic(); }
      else if (this.age % D.rayEvery === 0 && this.state !== 'respawn' && this.alive) this.mlRay(D);
    }
    if (this.state === 'respawn' && this.mlMovNow()) { this.mlMov = 0; this.mlScore = 0; this.mlMusic(); }   // (a KO ends the movement)
    if (this.mlQ && this.mlQ.length) { for (const q of this.mlQ) if (this.age >= q.at) { q.done = true; q.fn(); } this.mlQ = this.mlQ.filter((q) => !q.done); }
    if (this.mlDoors) { for (const d of this.mlDoors) d.t++; this.mlDoors = this.mlDoors.filter((d) => d.t < d.life); }
    if (this.mlCrosses) this.mlCrosses = this.mlCrosses.filter((c) => this.age - c.at < 30);
    if (this.state !== 'limit' && this.mlFin) this.mlFinaleEnd();
    this.mlVoice().step();
  }
  /** III: one of the eyes round her shoots a little ray at the nearest foe. */
  mlRay(D) {
    const o = nearestFoe(this); if (!o) return;
    const c = o.center(), i = Math.floor(this.age / D.rayEvery) % D.eyes, e = this.mlOrbit(i, D.eyes);
    if (Math.hypot(c.x - e.x, c.y - e.y) > 300) return;
    const a = Math.atan2(c.y - e.y, c.x - e.x);
    const s = spawnShot(this.match, this, { x: e.x, y: e.y, vx: Math.cos(a) * 8, vy: Math.sin(a) * 8, life: 40, solid: false, name: 'CRESCENDO', w: 8, h: 8, hit: D.ray,
      draw: (g, q) => { g.lineStyle(3, this.pal.mid, 0.5); g.lineBetween(q.x - q.vx, q.y - q.vy, q.x, q.y); g.lineStyle(1, 0xffffff, 1); g.lineBetween(q.x - q.vx * 0.6, q.y - q.vy * 0.6, q.x, q.y); g.lineStyle(0); } });
    s.hitId = 'mlray' + this.age; sfx('ding', 0.15, 2.2);
  }
  /** Where watching eye `i` of `n` is round her now. */
  mlOrbit(i, n) {
    const a = this.age * 0.04 + (i / n) * Math.PI * 2;
    return { x: this.x + Math.cos(a) * 30, y: this.y - 40 + Math.sin(a) * 14, a };
  }
  /** Her hits land harder in the later movements. */
  melodieBonus() { const d = this.mlMovDef().dmg; return d !== 1 ? { dmg: d, kb: 1 } : null; }
  /** A hit landed: notes into the SCORE, a note of the scale sung, her combo counted (and III's eyes burst into stars). */
  melodieLanded(t, hb) {
    const S = this.def.show.score, M = this.match;
    this.mlAddScore(S.hit);
    const C = t.mlCombo && t.mlCombo.by === this.slot && this.age - t.mlCombo.at <= COMBO_GAP ? t.mlCombo : (t.mlCombo = { by: this.slot, n: 0, at: 0 });
    C.n++; C.at = this.age;
    const c = t.center(), note = SCALE[(C.n - 1) % SCALE.length];
    if (this.state === 'limit') return;                                                         // (FINALE says its own lines)
    this.mlVoice().pop(note[0], note[1], c.x + 14, c.y - 18);
    if (!M.demo) sfx('ding', 0.18, 1 + ((C.n - 1) % 7) * 0.12);                                // (the note, climbing the scale)
    if (ML_LINES.combo[C.n]) this.mlSay(ML_LINES.combo[C.n]);
    else if (hb.h && hb.h.dmg >= 12) this.mlSay(ML_LINES.big);
    if (hb.projectile && hb.projectile.mlEye) {                                               // III's eyes burst into stars
      const St = this.def.moves.neutralB.stars;
      this.mlLater(2, () => burstHit(this, c.x, c.y, St.r, St, 'mlstar' + hb.projectile.hitId, 'GAZE'));
      this.mlFlash(c.x, c.y, this.mlRamps().pale, 0.9);
    }
  }
  /** She was hit: a few notes into the SCORE. */
  melodieHurt() { this.mlAddScore(this.def.show.score.hurt); }
  /** FERMATA caught a hit (from counterHit): no damage. A projectile comes back at its owner as an eye; whoever struck
   *  her is STUNNED and pushed back. Notes into the SCORE. */
  melodieCounter(hb) {
    const M = this.match, m = this.def.moves.downB, src = hb.owner, R = this.mlRamps();
    this.mlAddScore(m.score); this.invincible = Math.max(this.invincible, 12);
    if (hb.projectile) {
      const p = hb.projectile; p.kill();
      const a = src ? Math.atan2(src.y - 30 - p.y, src.x - p.x) : (this.facing > 0 ? 0 : Math.PI), E = this.def.moves.neutralB.eye;
      const s = spawnShot(M, this, { x: p.x, y: p.y, vx: Math.cos(a) * 6, vy: Math.sin(a) * 6, life: 60, solid: false, name: 'FERMATA', w: E.r * 2, h: E.r * 2,
        hit: { dmg: E.dmg + 2, angle: E.angle, base: E.base, growth: E.growth }, draw: (g, q) => this.mlDrawEye(g, q.x, q.y, E.r, Math.atan2(q.vy, q.vx), q.t, 1) });
      s.hitId = 'mlback' + this.age;
    } else if (src && src !== this && src.alive) {
      src.setState('dizzy'); src.t = Math.max(0, 150 - m.stun); src.vx = Math.sign(src.x - this.x || 1) * m.push; src.silhouette = 10;
      this.mlStunned = { o: src, until: this.age + m.stun };
    }
    this.mlFlash(this.x + this.facing * 14, this.y - 32, R.pale, 1.2); M.shake(4, 4);
    sfx('shield', 0.9, 2.0); sfx('ding', 0.5, 1.5);
    this.mlSay(ML_LINES.stunned);
  }
  /** She KO'd someone: GOOD NIGHT. */
  melodieKO(victim) { if (victim !== this) this.mlSay(ML_LINES.ko); }

  // ------------------------------------------------------------------ drawing
  /** A world layer over the fighters (her doors' light, the FINALE's pillars). */
  mlTopLayer() {
    const M = this.match;
    if (!this.mlTopG || !this.mlTopG.scene) { this.mlTopG = M.add.graphics().setDepth(5.6); M.addWorld(this.mlTopG); }
    return this.mlTopG;
  }
  /** What's drawn round her: her movement's glow and watching eyes, her doors (and the gun in one), the crosses, the
   *  FERMATA crescent, the MODULATE ring, stars over whoever she stunned, her vanishing in VEIL; and the FINALE. */
  drawMelodie(g, spr) {
    const P = this.pal, acc = P.accent ?? 0xc8b4ff, f = this.anim || 0, mv = this.mlMovNow(), D = this.mlMovDef();
    const T = this.mlTopLayer(); T.clear();
    if (mv > 0 && this.state !== 'respawn') {                                                  // II / III: a glow under her halo, eyes watching round her
      g.fillStyle(P.mid, 0.08 + 0.04 * mv + 0.03 * Math.sin(f * 0.2)); g.fillCircle(this.x, this.y - 58, 14 + 4 * mv);
      for (let i = 0; i < D.eyes; i++) { const e = this.mlOrbit(i, D.eyes); this.mlDrawEye(g, e.x, e.y, 4, this.facing > 0 ? 0 : Math.PI, f + i * 11, 0.9); }
      if (mv >= 2) { const left = this.mlMovT / D.time; g.lineStyle(2, acc, 0.8); g.beginPath(); g.arc(this.x, this.y - 58, 22, -Math.PI / 2, -Math.PI / 2 + Math.PI * 2 * left); g.strokePath(); g.lineStyle(0); }
    }
    for (const d of this.mlDoors || []) this.mlDrawDoor(T, d);
    if (this.mlGunShow && this.age - this.mlGunShow.at < this.mlGunShow.len) {               // the pistol at the door's mouth
      const Gs = this.mlGunShow, x = Gs.x + Gs.F * 4, y = Gs.y, F2 = Gs.F;
      T.fillStyle(0x1a1432, 1); T.fillRect(x - (F2 > 0 ? 0 : 12), y - 2, 12, 4); T.fillRect(x - F2 * 2 - 1.5, y, 3, 6);
      T.fillStyle(acc, 1); T.fillRect(x - (F2 > 0 ? 0 : 12), y - 2, 12, 1);
    }
    for (const c of this.mlCrosses || []) {                                                    // the crosses of light
      const k = (this.age - c.at) / 30, a = 1 - k, top = c.y - c.h * Math.min(1, k * 4);
      T.fillStyle(P.mid, 0.3 * a); T.fillRect(c.x - 12, top, 24, c.y - top);
      T.fillStyle(0xffffff, 0.9 * a); T.fillRect(c.x - 3, top, 6, c.y - top); T.fillRect(c.x - 14, top + 18, 28, 5);
    }
    const st = this.state === 'attack' && this.def.moves[this.moveName];
    if (st && this.moveName === 'downB' && this.t <= st.counterWin[1] + 4) {                    // FERMATA: the crescent of light round her
      const k = Math.min(1, this.t / 4), a0 = this.facing > 0 ? -70 : 110, a1 = this.facing > 0 ? 70 : 250, cx = this.x + this.facing * 4, cy = this.y - 30;
      g.lineStyle(6, P.mid, 0.3 * k); g.beginPath(); g.arc(cx, cy, 30, a0 * RAD, a1 * RAD); g.strokePath();
      g.lineStyle(2, 0xffffff, 0.9 * k); g.beginPath(); g.arc(cx, cy, 30, a0 * RAD, a1 * RAD); g.strokePath(); g.lineStyle(0);
    }
    if (this.mlRing && this.age - this.mlRing.at < 40) {                                       // MODULATE: a ring of eyes bursting out
      const k = (this.age - this.mlRing.at) / 40;
      for (let i = 0; i < 10; i++) { const a = (i / 10) * Math.PI * 2 + k; this.mlDrawEye(T, this.mlRing.x + Math.cos(a) * (20 + 90 * k), this.mlRing.y + Math.sin(a) * (14 + 60 * k), 6, a, f + i * 5, 1 - k); }
      T.lineStyle(2, 0xffffff, 1 - k); T.strokeCircle(this.mlRing.x, this.mlRing.y, 10 + 110 * k); T.lineStyle(0);
    }
    if (this.mlStunned && this.age < this.mlStunned.until && this.mlStunned.o.state === 'dizzy') {   // stars round whoever FERMATA stunned
      const o = this.mlStunned.o, hy = o.y - (o.def.headTop || 56) - 4;
      for (let i = 0; i < 3; i++) { const a = f * 0.15 + i * 2.1; const sx = o.x + Math.cos(a) * 12, sy = hy + Math.sin(a) * 4; g.fillStyle(i % 2 ? 0xffffff : acc, 1); g.fillRect(sx - 1, sy - 3, 2, 6); g.fillRect(sx - 3, sy - 1, 6, 2); }
    }
    const hid = st && this.moveName === 'upb' && this.t >= st.sinkAt && this.t < st.outAt;   // VEIL: gone through the door
    if (hid || this.mlHid) { spr.setAlpha(hid ? 0 : 1); this.mlHid = hid; }
    if (this.state === 'limit' && this.mlFin) this.drawFinale(g, spr, T, this.def.limit, this.mlFin);
    else if (this.showSky) this.showSky.clear();
  }
  /** One of her doors: it opens (grows from a line), glows, and closes. 'stand' = an arched door standing up with an eye
   *  over it; 'floor' = an oval lying flat. */
  mlDrawDoor(g, d) {
    const P = this.pal, acc = P.accent ?? 0xc8b4ff, k = Math.min(1, d.t / 6) * Math.min(1, (d.life - d.t) / 6);
    if (d.kind === 'floor') {
      g.fillStyle(0x0c0820, 0.9 * k); g.fillEllipse(d.x, d.y, 40 * k, 8 * k);
      g.lineStyle(2, P.mid, k); g.strokeEllipse(d.x, d.y, 40 * k, 8 * k); g.lineStyle(1, 0xffffff, k); g.strokeEllipse(d.x, d.y, 34 * k, 6 * k); g.lineStyle(0);
      return;
    }
    const w = 20 * k, h = 48;
    g.fillStyle(P.mid, 0.18 * k); g.fillRect(d.x - w / 2 - 6, d.y - h / 2 - 6, w + 12, h + 12);
    g.fillStyle(0x0c0820, 0.95 * k); g.fillRect(d.x - w / 2, d.y - h / 2, w, h);
    g.lineStyle(2, P.mid, k); g.strokeRect(d.x - w / 2, d.y - h / 2, w, h);
    g.lineStyle(1, 0xffffff, k); g.strokeRect(d.x - w / 2 + 2, d.y - h / 2 + 2, Math.max(0, w - 4), h - 4); g.lineStyle(0);
    for (let i = 0; i < 4; i++) { g.fillStyle(acc, 0.6 * k); g.fillRect(d.x - 1, d.y - h / 2 + 8 + i * 10 + ((this.age + i * 3) % 10), 2, 3); }   // light drifting inside
    this.mlDrawEye(g, d.x, d.y - h / 2 - 7, 5, 0, d.t, k);
  }
  /** On her player plate: THE SCORE - a little stave with note heads filling it, her movement's numeral, and the next
   *  weapon of her REPERTOIRE. */
  drawMelodieHud(g, x, y, frame) {
    const S = this.def.show.score, P = this.pal, acc = P.accent ?? 0xc8b4ff, n = Math.floor(((this.mlScore || 0) / S.max) * 8), full = n >= 8, mv = this.mlMovNow();
    const bx = x + 62, by = y + 1;
    g.fillStyle(0x000000, 0.7); g.fillRect(bx - 3, by - 1, 58, 11);
    for (let i = 0; i < 5; i++) { g.fillStyle(0x4a4068, 1); g.fillRect(bx, by + i * 2, 40, 1); }
    for (let i = 0; i < 8; i++) {
      const on = i < n || mv >= 2, nx = bx + 2 + i * 5, ny = by + 7 - (i % 4) * 2;
      g.fillStyle(on ? (full && frame % 10 < 5 ? 0xffffff : acc) : 0x2a2440, 1); g.fillRect(nx, ny, 3, 2);
      if (on) g.fillRect(nx + 2, ny - 4, 1, 4);
    }
    if (!this.mlHudT || !this.mlHudT.scene) { this.mlHudT = this.match.add.text(0, 0, '', { fontFamily: FONT, fontSize: '5px', color: '#ffffff', stroke: '#06040c', strokeThickness: 2 }).setOrigin(0, 0.5).setDepth(12); this.match.addUI(this.mlHudT); }
    const nextW = this.def.moves.sideB.set[(this.mlNext || 0) % 4];
    this.mlHudT.setText(full && mv < 2 ? (frame % 20 < 10 ? 'MOD!' : ['I', 'II', 'III'][mv]) : ['I', 'II', 'III'][mv] + ' ' + (mv >= 2 ? 'ALL' : WEAPON_NAME[nextW][0])).setPosition(bx + 42, by + 4).setVisible(!this.eliminated);
  }

  // ------------------------------------------------------------------ Limit: FINALE
  /** FINALE (Limit, `type: 'finale'`): the sky goes dark and a giant eye opens over the stage; everyone near her is held
   *  where they stand while pillars of light come down on them one after another; the eye opens all the way, little eyes
   *  swarm round them, and it all goes white. */
  finaleLimit(L) {
    const t = this.t, M = this.match, R = this.mlRamps();
    if (t === 1 || !this.mlFin) {
      this.mlFin = { foes: foesOf(this).filter((o) => Math.abs(o.x - this.x) < L.range.x && Math.abs(o.y - this.y) < L.range.y), white: 0 };
      sfx('limit', 0.8, 0.8); this.mlSay(ML_LINES.curtain);
    }
    const Z = this.mlFin; this.invincible = Math.max(this.invincible, 2); this.vx = 0; this.vy = Math.min(this.vy, 0);
    if (t >= L.holdAt && t < L.boomAt) for (const o of Z.foes) if (o.alive && o.state !== 'respawn') { o.hitstop = Math.max(o.hitstop || 0, 2); o.lx = o.ly = o.vx = o.vy = 0; }
    if (t === L.eyeAt) { sfx('rumble', 0.6, 0.6); sfx('glitch', 0.4, 0.5); M.shake(3, 12); }
    const i = (t - L.pillarsAt) / L.every;
    if (t >= L.pillarsAt && Number.isInteger(i) && i < L.pillars) {                              // the pillars of light, one after another
      for (const o of Z.foes) if (o.alive && o.state !== 'respawn') {
        M.applyHit(o, { h: L.pillar, owner: this, facing: this.facing, id: 'mlfin' + this.slot + ':' + t + ':' + o.slot, pillar: true, label: 'FINALE' }, this.x);
        o.lx = o.ly = 0; const c = o.center();
        (Z.pillars = Z.pillars || []).push({ x: c.x + ((i * 37) % 21 - 10), y: o.y, at: t });
        this.mlFlash(c.x, c.y, i % 2 ? R.main : R.pale, 0.9);
      }
      sfx('bighit', 0.5, 1.4 + 0.08 * i); sfx('ding', 0.4, 0.7 + 0.15 * i); M.shake(4, 5);
    }
    if (t === L.swarmAt) { sfx('glitch', 0.5, 1.2); }
    if (t === L.boomAt) {                                                                       // it all goes white
      for (const o of Z.foes) if (o.alive && o.state !== 'respawn') {
        M.applyHit(o, { h: L.final, owner: this, facing: Math.sign(o.x - this.x) || this.facing, id: 'mlfinF' + this.slot + ':' + o.slot, pillar: true, label: 'FINALE' }, this.x);
        const c = o.center(); this.mlFlash(c.x, c.y, R.pale, 2.2);
      }
      Z.white = 18; sfx('bighit', 1, 0.5); sfx('glass', 0.8, 0.7); M.shake(16, 24);
      this.mlSay(ML_LINES.end);
    }
    if (Z.white > 0) Z.white--;
    if (t >= L.frames) { this.mlFinaleEnd(); this.invincible = 24; this.setState(this.grounded ? 'idle' : 'air'); }
  }
  /** FINALE is over: its layers away. */
  mlFinaleEnd() {
    this.mlFin = null; const T = this.mlFinT;
    if (T && T.g.scene) { T.g.clear(); T.jp.setVisible(false); }
    if (this.showSky) this.showSky.clear();
  }
  /** FINALE's look: the dark sky, the giant eye opening over the stage (screen space), the pillars, the swarm of little
   *  eyes round each foe, the white. */
  drawFinale(g, spr, T, L, Z) {
    const t = this.t, M = this.match, P = this.pal, acc = P.accent ?? 0xc8b4ff, f = this.anim || 0;
    const k = Math.min(1, Math.max(0, (t - 4) / 12)) * (t > L.frames - 14 ? (L.frames - t) / 14 : 1);
    const sky = skyLayer(this); sky.clear(); sky.fillStyle(0x0a0618, 0.9 * k); sky.fillRect(0, 0, 640, 360);
    if (!this.mlFinT || !this.mlFinT.g.scene) {
      const gg = M.add.graphics().setDepth(43); M.addUI(gg);
      const jp = M.add.text(320, 300, 'これは終わりじゃない。', { fontFamily: JP_FONT, fontSize: '22px', fontStyle: 'bold', color: '#ffffff', stroke: '#' + (P.mid >>> 0).toString(16).padStart(6, '0'), strokeThickness: 6 }).setOrigin(0.5).setDepth(44).setVisible(false);
      M.addUI(jp); this.mlFinT = { g: gg, jp };
    }
    const U = this.mlFinT.g; U.clear();
    if (t >= L.eyeAt && t < L.boomAt + 10) {                                                    // the eye in the sky
      const open = Math.min(1, (t - L.eyeAt) / 30) * (t >= L.swarmAt ? 1 : 0.55), ex = 320, ey = 70, W = 150, H = 46 * open;
      for (let r = 0; r < 14; r++) { const a = (r / 14) * Math.PI * 2 + f * 0.01; U.lineStyle(1, acc, 0.35 * open); U.lineBetween(ex + Math.cos(a) * (W * 0.6), ey + Math.sin(a) * 40, ex + Math.cos(a) * (W * 0.95), ey + Math.sin(a) * 70); }
      const top = [], bot = [];
      for (let q = 0; q <= 16; q++) { const u = -W + (2 * W * q) / 16, h = Math.sqrt(Math.max(0, 1 - (u / W) ** 2)) * H; top.push({ x: ex + u, y: ey - h }); bot.push({ x: ex + u, y: ey + h }); }
      U.fillStyle(0xffffff, 0.95); U.fillPoints(top.concat(bot.slice().reverse()), true);
      if (open > 0.15) {
        const look = Z.foes[0] ? Math.max(-40, Math.min(40, (Z.foes[0].x - this.x) * 0.15)) : 0;
        U.fillStyle(P.mid, 1); U.fillCircle(ex + look, ey, Math.min(30, H * 0.9)); U.fillStyle(0x0c0820, 1); U.fillRect(ex + look - 3, ey - Math.min(26, H * 0.8), 6, Math.min(52, H * 1.6));
        U.fillStyle(0xffffff, 1); U.fillCircle(ex + look - 9, ey - 8, 3);
      }
      U.lineStyle(3, acc, 1); U.strokePoints(top, false); U.strokePoints(bot, false); U.lineStyle(0);
    }
    for (const p of Z.pillars || []) {                                                          // the pillars of light
      const a = 1 - (t - p.at) / 24; if (a <= 0) continue;
      T.fillStyle(P.mid, 0.35 * a); T.fillRect(p.x - 16, p.y - 400, 32, 400);
      T.fillStyle(0xffffff, 0.9 * a); T.fillRect(p.x - 5, p.y - 400, 10, 400);
      T.lineStyle(2, acc, a); T.strokeEllipse(p.x, p.y, 50 * (1.4 - a), 10 * (1.4 - a)); T.lineStyle(0);
    }
    if (t >= L.swarmAt && t < L.boomAt) for (const o of Z.foes) {                               // little eyes swarm round them
      const c = o.center();
      for (let i = 0; i < 8; i++) { const a = f * 0.12 + (i / 8) * Math.PI * 2, r = 34 - ((t - L.swarmAt) / (L.boomAt - L.swarmAt)) * 16; this.mlDrawEye(T, c.x + Math.cos(a) * r, c.y + Math.sin(a) * r * 0.7, 4, a + Math.PI, f + i * 7, 1); }
    }
    if (Z.white > 0) { U.fillStyle(0xffffff, Z.white / 18); U.fillRect(0, 0, 640, 360); }
    this.mlFinT.jp.setVisible(t >= L.boomAt && t < L.frames - 4).setAlpha(Math.min(1, (t - L.boomAt) / 8));
  }
}

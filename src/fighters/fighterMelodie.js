// Fighter methods: MELODIE (def melodie.js) - the song at the end. THE SCORE fills as she lands hits (and takes them);
// full, her down special MODULATEs her into the next MOVEMENT (I -> II -> III: faster, harder, more eyes watching round
// her; III shoots, and after its time DA CAPO - back to I). GAZE (neutral: homing eyes), REFLECTION (side: her
// reflection steps out of a mirror behind the nearest foe and does every attack she does, mirrored; side again = they
// change places), VEIL (up: charged and aimed - down through one door, up out of another), FERMATA (down: a crescent guard - whoever strikes it is stunned, projectiles come back as eyes) and her Limit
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
  mirror: ['鏡よ。', 'MIRROR.'], swap: ['入れ替わり。', 'SWITCH.'], reflect: ['映して。', 'REFLECT.'],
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
// the runes in her glyph aura (5x5, a row of bits each)
const GLYPHS = [[4, 14, 21, 4, 4], [17, 10, 4, 10, 17], [14, 17, 21, 17, 14], [4, 10, 31, 10, 4], [31, 4, 14, 4, 31], [8, 12, 14, 12, 8]];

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
  /** Her specials: GAZE / REFLECTION (or SWITCH) / VEIL / FERMATA (MODULATE with the SCORE full). */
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
      if (this.mlMir && !this.mlMir.swapped) { this.startAttack('swap'); return true; }          // her reflection is out: change places with it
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
      if (t === 6) this.mlSlashAt(this.x + F * 14, this.y - 40, 20, F > 0 ? -60 : 240, F > 0 ? 60 : 120, R.pale, 3);
      if (t === m.openAt) this.mlReflect(m);
      return false;
    }
    if (n === 'swap') {
      if (!this.grounded) this.vy = Math.min(this.vy, 0.6);
      if (t === m.at) this.mlSwap(m);
      return false;
    }
    if (n === 'upb') {
      if (t < m.outAt && t > 2) { this.vy = Math.min(this.vy, 0.3); this.vx *= 0.8; }
      if (t === 1) { this.mlCh = 0; this.mlAim = { x: 0, y: -1 }; this.mlCpuCh = this.isCpu ? Math.floor(Math.random() * (m.maxCharge + 1)) : 0; }
      if (t === m.chargeAt) {                                                                // VEIL's charge: held as long as special is (up to maxCharge)
        this.mlVeilAim(c);
        const held = this.isCpu ? this.mlCh < this.mlCpuCh : !!(c && c.held('special'));
        if (held && this.mlCh < m.maxCharge) {
          this.mlCh++; this.t--; this.vy = Math.min(this.vy, 0.2);
          if (this.mlCh % 10 === 0) sfx('ding', 0.2, 1.2 + this.mlCh / m.maxCharge);
          if (this.mlCh === m.maxCharge) { this.mlFlash(this.x, this.y - 30, R.pale, 0.8); sfx('limitready', 0.3, 1.8); }
          return false;
        }
      }
      if (t === m.sinkAt) {                                                                  // the door under her feet; she's gone
        this.mlDoor(this.x, this.y, 'floor', 26); sfx('glitch', 0.4, 0.8); sfx('whoosh', 0.4, 0.6);
        this.mlVeil = { x0: this.x, y0: this.y };
      }
      if (t >= m.sinkAt && t < m.outAt) { this.invincible = Math.max(this.invincible, 2); this.vx = 0; this.vy = 0; }
      if (t === m.outAt) {                                                                   // out of another, the charged distance the way she aimed
        const k = this.mlVeilK(m), A = this.mlAim || { x: 0, y: -1 }, dist = m.dist[0] + (m.dist[1] - m.dist[0]) * k;
        this.x += A.x * dist; this.y += A.y * dist; this.grounded = false; this.platform = null;
        if (Math.abs(A.x) > 0.3) this.facing = Math.sign(A.x);
        this.vy = -3.2; this.vx = A.x * 2;
        this.mlDoor(this.x, this.y - 30, 'stand', 24);
        const B = m.burst, lerp = (v) => v[0] + (v[1] - v[0]) * k;
        burstHit(this, this.x, this.y - 30, lerp(B.r), { dmg: Math.round(lerp(B.dmg)), angle: B.angle, base: B.base + k, growth: B.growth }, 'mlveil' + this.attackId, 'VEIL');
        this.mlFlash(this.x, this.y - 30, R.pale, 1.1 + k); sfx('slash', 0.5, 1.1); sfx('ding', 0.3, 1.8 - k * 0.6);
        if (k >= 1) this.match.shake(4, 6);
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

  /** GAZE: one, two or three eyes (by movement) open in front of her palm and go after the nearest foe (and one from her
   *  reflection, if it's out). */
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
    const W = this.mlMir;                                                                       // her reflection opens one too, the other way
    if (W) {
      const s = spawnShot(this.match, this, { x: W.x - F * 18, y: W.y - 36, vx: -F * E.speed, vy: 0, life: E.life, solid: false, name: 'GAZE (REFLECTION)',
        w: E.r * 2, h: E.r * 2, hit: { dmg: Math.max(1, Math.round(E.dmg * this.def.moves.sideB.mirror)), angle: E.angle, base: E.base, growth: E.growth },
        step: (q) => this.mlEyeStep(q, E), draw: (g, q) => this.mlDrawEye(g, q.x, q.y, E.r, Math.atan2(q.vy, q.vx), q.t, 0.7 * Math.min(1, q.life / 10)) });
      s.hitId = 'mleyem' + this.age;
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

  // ------------------------------------------------------------------ REFLECTION / VEIL
  /** REFLECTION: a mirror opens in the air and her reflection steps out of it on the far side of the nearest foe (or a
   *  little ahead of her), arriving with a cut. While it lasts it does every attack she does, mirrored. */
  mlReflect(m) {
    const o = nearestFoe(this), F = this.facing, R = this.mlRamps();
    let x = this.x + F * m.ahead, y = this.y;
    if (o && Math.abs(o.x - this.x) < m.range && Math.abs(o.y - this.y) < m.range * 0.7) {
      const side = Math.sign(o.x - this.x) || F;
      x = o.x + side * m.behind; y = o.y;
    }
    if (this.mlMir) this.mlShatter(false);
    this.mlMir = { x, y, at: this.age, life: m.life, swapped: false };
    this.mlDoor(this.x + F * 16, this.y - 30, 'mirror', 22);
    this.mlDoor(x, y - 30, 'mirror', 26);
    burstHit(this, x, y - 30, m.arrive.r, m.arrive, 'mlmirin' + this.attackId, 'REFLECTION');
    this.mlSlashAt(x, y - 30, 24, 210, 330, R.pale, 4);
    this.mlFlash(x, y - 30, R.pale, 1); sfx('glitch', 0.4, 1.6); sfx('ding', 0.45, 2.0); sfx('slash', 0.4, 1.3);
    this.mlSay(ML_LINES.mirror);
  }
  /** Side special again with her reflection out: she and it change places (once per reflection), a cut where each lands. */
  mlSwap(m) {
    const W = this.mlMir; if (!W) return;
    const R = this.mlRamps(), ox = this.x, oy = this.y;
    this.mlDoor(ox, oy - 30, 'mirror', 18); this.mlDoor(W.x, W.y - 30, 'mirror', 18);
    this.x = W.x; this.y = W.y - 2; this.grounded = false; this.platform = null; this.vx = 0; this.vy = Math.min(this.vy, -1);
    W.x = ox; W.y = oy; W.swapped = true; this.facing = -this.facing;
    this.invincible = Math.max(this.invincible, 6);
    burstHit(this, this.x, this.y - 30, m.cut.r, m.cut, 'mlswap' + this.attackId, 'REFLECTION: SWITCH');
    this.mlFlash(this.x, this.y - 30, R.pale, 0.9); this.mlFlash(ox, oy - 30, R.pale, 0.7);
    sfx('glitch', 0.45, 2.0); sfx('whoosh', 0.4, 1.4);
    this.mlSay(ML_LINES.swap, true);
  }
  /** Every frame with her reflection out: its time runs down, and her live hitboxes land again from it, mirrored round
   *  it (`mirror` of the damage). */
  mlMirrorStep() {
    const W = this.mlMir, m = this.def.moves.sideB;
    if (!W) return;
    if (!this.alive || this.state === 'respawn' || this.age - W.at >= W.life) { this.mlShatter(true); return; }
    if (this.state !== 'attack' || !this.move || this.moveName === 'sideB' || this.moveName === 'swap' || this.moveName === 'modulate') return;
    const hbs = this.activeHitboxes(); if (!hbs.length) return;
    this.mlMirH = this.mlMirH || new WeakMap();
    for (const hb of hbs) {
      let h = this.mlMirH.get(hb.h);
      if (!h) { h = { ...hb.h, dmg: Math.max(1, Math.round(hb.h.dmg * m.mirror)), base: (hb.h.base || 0) * 0.85 }; this.mlMirH.set(hb.h, h); }
      const dx = W.x - this.x, dy = W.y - this.y;
      this.match.limitHits.push({ t: 0, hb: { x1: 2 * W.x - (hb.x2 + dx), x2: 2 * W.x - (hb.x1 + dx), y1: hb.y1 + dy, y2: hb.y2 + dy, h, owner: this, facing: -this.facing, id: 'mlmir' + this.attackId, label: 'REFLECTION' } });
    }
  }
  /** Her reflection breaks (its time ran out, or a new one replaced it): glass shards. */
  mlShatter(loud) {
    const W = this.mlMir; if (!W) return;
    this.mlMir = null;
    this.mlGlass = { x: W.x, y: W.y, at: this.age };
    if (loud && !this.match.demo) sfx('glitch', 0.25, 2.4);
    for (let i = 0; i < 10; i++) this.match.particles.push({ x: W.x + (Math.random() - 0.5) * 16, y: W.y - 10 - Math.random() * 44, vx: (Math.random() - 0.5) * 3, vy: -Math.random() * 2, life: 22, color: i % 2 ? 0xffffff : (this.pal.accent ?? 0xc8b4ff), size: 2, grav: 0.15 });
  }
  /** VEIL's aim while she charges: the stick's way (kept while it's let go; never more than a little downward); the CPU
   *  aims up and back toward the middle of the stage. */
  mlVeilAim(c) {
    let dx, dy;
    if (this.isCpu) { dx = Math.abs(this.x) > 60 ? -Math.sign(this.x) * 0.6 : 0; dy = -1; }
    else { dx = c ? c.x : 0; dy = c ? c.y : 0; if (Math.hypot(dx, dy) < 0.3) return; }
    if (dy > 0.25) dy = 0.25;
    const len = Math.hypot(dx, dy) || 1;
    this.mlAim = { x: dx / len, y: dy / len };
  }
  /** How charged VEIL is (0..1). */
  mlVeilK(m) { return Math.min(1, (this.mlCh || 0) / m.maxCharge); }

  /** Opens one of her doors at (x, y): 'stand' = a tall door standing up, 'floor' = one lying under her feet, 'mirror' =
   *  an oval hand mirror of light. */
  mlDoor(x, y, kind, life) { (this.mlDoors = this.mlDoors || []).push({ x, y, kind, life, t: 0, F: this.facing }); }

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
    this.mlMirrorStep();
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
  /** What's drawn round her: her movement's glow and watching eyes, her reflection, her glyph aura, her doors, the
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
    this.mlDrawMirror(g, spr);
    this.mlDrawAura(g);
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
    if (st && this.moveName === 'upb' && this.t <= st.chargeAt && this.mlAim) this.mlDrawVeilAim(T, st);
    if (this.state === 'limit' && this.mlFin) this.drawFinale(g, spr, T, this.def.limit, this.mlFin);
    else if (this.showSky) this.showSky.clear();
  }
  /** One of her doors: it opens (grows from a line), glows, and closes. 'stand' = an arched door standing up with an eye
   *  over it; 'floor' = an oval lying flat. */
  mlDrawDoor(g, d) {
    const P = this.pal, acc = P.accent ?? 0xc8b4ff, k = Math.min(1, d.t / 6) * Math.min(1, (d.life - d.t) / 6);
    if (d.kind === 'mirror') {                                                                  // an oval mirror of light, its glass shining
      const w = 22 * k, h = 34 * k;
      g.fillStyle(P.mid, 0.2 * k); g.fillEllipse(d.x, d.y, w + 10, h + 10);
      g.fillStyle(0xdcd6f0, 0.55 * k); g.fillEllipse(d.x, d.y, w, h);
      g.lineStyle(2, acc, k); g.strokeEllipse(d.x, d.y, w, h); g.lineStyle(1, 0xffffff, k); g.strokeEllipse(d.x, d.y, w - 4, h - 4);
      const sh = ((d.t * 3) % 40) - 20;                                                         // a glint sweeping across the glass
      g.lineStyle(2, 0xffffff, 0.8 * k * Math.max(0, 1 - Math.abs(sh) / 20)); g.lineBetween(d.x + sh * 0.4 - 4, d.y - h * 0.3, d.x + sh * 0.4 + 4, d.y + h * 0.3); g.lineStyle(0);
      for (const s of [-1, 1]) { g.fillStyle(acc, k); g.fillRect(d.x - 1, d.y + s * (h / 2 + 3) - 1, 2, 2); }
      return;
    }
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
  /** Her reflection: a copy of her sprite this frame, flipped round it, washed silver-lilac and see-through, a glint
   *  running down it; it flickers before it breaks. */
  mlDrawMirror(g, spr) {
    const W = this.mlMir, M = this.match;
    if (!W) { if (this.mlMirS && this.mlMirS.scene) this.mlMirS.setVisible(false); return; }
    if (!this.mlMirS || !this.mlMirS.scene) { this.mlMirS = M.add.image(0, 0, spr.texture.key); M.addWorld(this.mlMirS); }
    const age = this.age - W.at, left = W.life - age, a = Math.min(1, age / 6) * (left < 40 ? (left % 6 < 3 ? 0.35 : 0.7) : 0.7);
    this.mlMirS.setTexture(spr.texture.key, spr.frame.name).setOrigin(spr.originX, spr.originY).setFlipX(!spr.flipX).setScale(spr.scaleX, spr.scaleY)
      .setDepth(spr.depth - 0.1).setPosition(W.x - (spr.x - this.x), W.y + (spr.y - this.y)).setTint(0xd8d0ff).setAlpha(a).setVisible(true);
    const P = this.pal, acc = P.accent ?? 0xc8b4ff, gy = W.y - 70 + ((this.age * 2) % 80);
    g.fillStyle(acc, 0.12 * a); g.fillEllipse(W.x, W.y - 1, 26, 5);
    g.fillStyle(0xffffff, 0.5 * a); g.fillRect(W.x - 9, gy, 18, 1);
    if (this.age % 5 === 0 && !M.demo) M.particles.push({ x: W.x + (Math.random() - 0.5) * 18, y: W.y - Math.random() * 56, vx: 0, vy: -0.4, life: 18, color: this.age % 10 ? acc : 0xffffff, size: 1, grav: 0 });
  }
  /** Her aura, by costume (skins.js `vfx.mlAura`): runes of light drifting up round her and a slow circle of runes on the
   *  floor under her (her own look), feathers of light falling round her (SERAPH), stars twinkling on and off round her
   *  (ASTRAL). More of them in the later movements. */
  mlDrawAura(g) {
    if (this.state === 'respawn' || this.mlHid || !this.alive) return;
    const P = this.pal, acc = P.accent ?? 0xc8b4ff, mv = this.mlMovNow(), kind = (this.vfx && this.vfx.mlAura) || 'glyph', n = 4 + 2 * mv;
    for (let i = 0; i < n; i++) {
      const per = kind === 'feather' ? 110 : 90, ph = (this.age + i * Math.floor(per / n)) % per, k = ph / per, a = Math.sin(k * Math.PI) * 0.75;
      if (kind === 'feather') {                                                                // a feather of light, falling and rocking
        const x = this.x - this.facing * 6 + Math.sin(i * 2.1) * 20 + Math.sin(k * 9 + i) * 4, y = this.y - 74 + k * 76, tilt = Math.sin(k * 9 + i);
        g.fillStyle(i % 2 ? 0xffffff : acc, a); g.fillRect(Math.round(x), Math.round(y), 1, 4); g.fillRect(Math.round(x + tilt), Math.round(y) + 1, 1, 2);
        g.fillStyle(P.mid, a * 0.6); g.fillRect(Math.round(x - tilt), Math.round(y) + 2, 1, 2);
        continue;
      }
      if (kind === 'star') {                                                                   // stars blinking on round her
        const ang = i * 2.4 + Math.floor((this.age + i * 30) / per) * 1.7, r = 18 + (i * 7) % 16;
        const x = Math.round(this.x + Math.cos(ang) * r), y = Math.round(this.y - 32 + Math.sin(ang) * r * 0.9), s = a > 0.5 ? 2 : 1;
        g.fillStyle(i % 3 ? 0xffffff : acc, a); g.fillRect(x, y - s, 1, 2 * s + 1); g.fillRect(x - s, y, 2 * s + 1, 1);
        continue;
      }
      const x = this.x + Math.sin(i * 2.4 + this.age * 0.02) * 16, y = this.y - 6 - k * 70;
      const glyph = GLYPHS[(i + Math.floor((this.age + i * 17) / per)) % GLYPHS.length];
      g.fillStyle(i % 3 ? acc : 0xffffff, a);
      for (let r = 0; r < 5; r++) for (let c2 = 0; c2 < 5; c2++) if (glyph[r] >> (4 - c2) & 1) g.fillRect(Math.round(x) - 2 + c2, Math.round(y) - 2 + r, 1, 1);
    }
    if (kind === 'glyph' && this.grounded) {                                                    // her circle of runes on the floor
      const B = this.fxBack || g, rx = 22 + 3 * mv, ry = 5, a0 = this.age * 0.015;                     // (behind her)
      B.lineStyle(1, acc, 0.35); B.strokeEllipse(this.x, this.y, rx * 2, ry * 2); B.lineStyle(1, P.mid, 0.25); B.strokeEllipse(this.x, this.y, rx * 1.5, ry * 1.5); B.lineStyle(0);
      for (let i = 0; i < 8; i++) { const t = a0 + i * Math.PI / 4; B.fillStyle(i % 2 ? acc : 0xffffff, 0.5); B.fillRect(Math.round(this.x + Math.cos(t) * rx) - 1, Math.round(this.y + Math.sin(t) * ry), 2, 1); }
    }
  }
  /** VEIL charging: a dotted line the way she aims, as long as the jump will be, a ghost of the door at its end, and a
   *  ring round her filling with the charge. */
  mlDrawVeilAim(g, m) {
    const P = this.pal, acc = P.accent ?? 0xc8b4ff, k = this.mlVeilK(m), A = this.mlAim, d = m.dist[0] + (m.dist[1] - m.dist[0]) * k;
    const x0 = this.x, y0 = this.y - 30, x1 = x0 + A.x * d, y1 = y0 + A.y * d;
    for (let s = 10; s < d; s += 8) { const x = Math.round(x0 + A.x * (s + this.age % 8)), y = Math.round(y0 + A.y * (s + this.age % 8)); g.fillStyle(P.mid, 0.6); g.fillRect(x - 2, y - 2, 4, 4); g.fillStyle(0xffffff, 0.95); g.fillRect(x - 1, y - 1, 2, 2); }
    g.lineStyle(1, 0xffffff, 0.5 + 0.3 * Math.sin(this.age * 0.4)); g.strokeEllipse(x1, y1, 18, 30); g.lineStyle(0);
    g.fillStyle(P.mid, 0.15); g.fillEllipse(x1, y1, 18, 30);
    g.lineStyle(2, acc, 0.9); g.beginPath(); g.arc(x0, y0, 20, -Math.PI / 2, -Math.PI / 2 + Math.PI * 2 * k); g.strokePath(); g.lineStyle(0);
  }
  /** On her player plate: THE SCORE - a little stave with note heads filling it, her movement's numeral, and the next
   *  her reflection's time under it while one is out. */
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
    const W = this.mlMir, mir = W ? Math.max(0, W.life - (this.age - W.at)) / W.life : 0;
    if (W) { g.fillStyle(0x2a2440, 1); g.fillRect(bx, by + 11, 40, 2); g.fillStyle(acc, 1); g.fillRect(bx, by + 11, 40 * mir, 2); }   // her reflection's time
    this.mlHudT.setText(full && mv < 2 ? (frame % 20 < 10 ? 'MOD!' : ['I', 'II', 'III'][mv]) : ['I', 'II', 'III'][mv] + (W ? ' M' : '')).setPosition(bx + 42, by + 4).setVisible(!this.eliminated);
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

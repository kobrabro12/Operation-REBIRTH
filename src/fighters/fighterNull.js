// Fighter methods: NULL (def null.js) - the swordsman with no shadow. SEVER: every attack of his that lands leaves a
// glowing cut on the foe (`o.nlCuts[his slot]`, up to `sever.max`, fading `sever.fade` frames after the last; each
// makes his hits on them land harder). TSUKIGIRI (neutral: crescent moons, hold to charge), UTSUSEMI (side: a gliding
// counter - a hit strikes a hollow shell and he appears behind them), KAGEROU (up: the blade hurled up, he vanishes into the haze and catches it), NULL (down:
// he sheathes - CLICK - and every cut opens at once; five = ERASED) and his Limit ZERO (the world stops, a void opens, a
// storm of cuts, the screen cracks and shatters). HIS VOICE: Japanese call-outs pop up big with his combos, specials
// and big hits, the English small in their corner (`nlSay`; `NL_LINES`), and every cut he lands flashes 斬 and the count.
// Every slash, cut and flash is a pixel effect from src/fx/sfSlash.js in his blade's colour. Reached through the
// `def.show` hooks (fighterShow.js): nullSpecial / nullStep / nullTick / nullBonus / nullLanded / drawNull /
// drawNullHud / zeroLimit. Mixed into the Fighter class (Fighter.js) - `this` is he.
import { sfx } from '../audio/sfx.js';
import { FONT } from '../config.js';
import { burstHit, skyLayer, foesOf, spawnShot } from './showShot.js';
import { hex } from '../fx/sfMovement.js';
import { neonSlash, neonCut, neonImpact, neonRise, neonRamp } from '../fx/sfSlash.js';
import { sfSpawn } from '../fx/sfRunner.js';
import { magic } from '../fx/sfMagic.js';
import { skinInfo } from './skins.js';

const RAD = Math.PI / 180;
// which way each normal's slash sweeps (degrees, facing right: 0 = ahead, -90 = up, 90 = down)
const NL_ARCS = { fwd: [-110, 55], up: [160, 380], down: [-20, 200], back: [300, 130], spin: [0, 360] };
const NL_ARC_OF = { jab: 'fwd', ftilt: 'fwd', fsmash: 'fwd', fair: 'fwd', dashAttack: 'fwd', utilt: 'up', usmash: 'up', uair: 'up', dtilt: 'down', dsmash: 'down', dair: 'down', bair: 'back', nair: 'spin' };
// where each cut sits on a foe (from their middle, px) and which way it runs (degrees)
const CUT_SPOTS = [[-6, -10, 35], [7, 4, -40], [-4, 12, 60], [8, -16, 15], [0, 0, -70]];
// HIS VOICE: what he says (Japanese, then the English shown small in the corner). Combos: said at that many hits in a row.
const NL_LINES = {
  combo: { 3: ['遅い。', 'TOO SLOW.'], 5: ['見えたか？', 'DID YOU SEE THAT?'], 8: ['もう斬った。', 'ALREADY CUT.'], 12: ['終わりだ。', "IT'S OVER."] },
  moon: ['月斬り！', 'MOON CUT!'], moon3: ['満月斬り！', 'FULL MOON CUT!'], shell: ['空蝉。', 'EMPTY SHELL.'], behind: ['後ろだ。', 'BEHIND YOU.'], haze: ['陽炎。', 'HEAT HAZE.'],
  sheathe: ['納刀。', 'SHEATHE.'], click: ['カチッ。', '*CLICK*'], severed: ['断ち切る。', 'SEVERED.'], erased: ['無に還れ。', 'RETURN TO NOTHING.'],
  big: ['一閃。', 'ONE FLASH.'], ko: ['消えろ。', 'VANISH.'],
};
// SLUGGER's voice (his baseball costume): the same moments, called like a ballgame - laid over NL_LINES by nlL()
const NL_SLUG = {
  combo: { 3: ['ストライク！', 'STRIKE ONE!'], 5: ['ツーストライク！', 'STRIKE TWO!'], 8: ['三振！', 'STRIKE THREE!'], 12: ['ゲームセット。', 'GAME SET.'] },
  moon: ['ライナー！', 'LINE DRIVE!'], moon3: ['特大ライナー！', 'SCREAMING LINER!'], shell: ['見送り。', 'TAKING THE PITCH.'], behind: ['盗塁成功。', 'STOLEN BASE.'],
  haze: ['ポップフライ！', 'POP FLY!'], sheathe: ['タイム。', 'TIME OUT.'], click: ['プレイボール！', 'PLAY BALL!'], severed: ['フルカウント。', 'FULL COUNT.'],
  erased: ['アウト！', "YOU'RE OUT!"], big: ['クリーンヒット！', 'CLEAN HIT!'], ko: ['ホームラン！', 'HOME RUN!'],
};
// REAPER's voice (the hooded harvester): laid over NL_LINES by nlL() like SLUGGER's
const NL_REAP = {
  combo: { 3: ['一つ。', 'ONE SOUL.'], 5: ['二つ、三つ…', 'TWO... THREE...'], 8: ['収穫の時。', 'HARVEST TIME.'], 12: ['墓は掘った。', 'YOUR GRAVE IS DUG.'] },
  moon: ['魂狩り！', 'SOUL HARVEST!'], moon3: ['百鬼夜行！', 'NIGHT PARADE!'], shell: ['影だけだ。', 'ONLY A SHADOW.'], behind: ['後ろに死神。', 'DEATH IS BEHIND YOU.'],
  haze: ['冥府の風。', 'UNDERWORLD WIND.'], sheathe: ['弔鐘。', 'THE TOLL.'], click: ['ゴーン…', '*BONG*'], severed: ['命の糸。', 'THE THREAD OF LIFE.'],
  erased: ['刈り取った。', 'REAPED.'], big: ['一薙ぎ。', 'ONE SWEEP.'], ko: ['安らかに。', 'REST IN PEACE.'],
};
// REAPER's touches: how many souls a hit pulls out of a foe and how long they drift (frames), the gravestone's show
// on a KO (frames, how far it rises, its size on screen), the soul colours
const NL_SOUL = { perHit: 2, big: 4, life: 70, max: 30 };
const NL_GRAVE = { len: 170, rise: 26, w: 84, h: 110, colors: [0x7affc8, 0xd8fff0, 0x2ad89a] };
// SLUGGER's HOME RUN (a KO): how long the show runs, how many fireworks, their colours, the rocket's climb (frames)
const NL_HR = { len: 150, bursts: 7, every: 15, rise: 14, colors: [0xe8323a, 0xffffff, 0x5a7aff, 0xffd23f, 0xff8ad0] };
// the cut counts, in kanji (the flash on every cut: 斬 and how many)
const NL_NUM = ['', '一', '二', '三', '四', '五'];
// how long a call-out stays (frames), how long two hits can be apart and still be one combo
const NL_SAY = { life: 62, pop: 7, fade: 14, max: 4, combo: 48 };
// the Japanese (the Limit's card, his call-outs): the pixel font has no CJK
const JP_FONT = '"Hiragino Sans","Yu Gothic","Meiryo","Noto Sans CJK JP","Noto Sans JP","MS Gothic",sans-serif';

/** NULL's own methods (attached to Fighter.prototype). */
export class FighterNull {
  // ------------------------------------------------------------------ colours and effects
  /** His blade colour and its pale light as 8-colour effect ramps - matched to his costume. */
  nlRamps() {
    const P = this.pal, key = P.mid + ':' + (P.accent ?? 0);
    if (!this._nlR || this._nlRK !== key) { this._nlRK = key; this._nlR = { blade: neonRamp(P.mid, hex), pale: neonRamp(P.accent ?? 0xc89aff, hex) }; }
    return this._nlR;
  }
  /** Puts one of the pixel effects in the world round a box, `pad` px of room each way. */
  nlFx(fx, x0, y0, x1, y1, pad = 40) {
    return sfSpawn(this.match, fx, { x: Math.min(x0, x1) - pad, y: Math.min(y0, y1) - pad, w: Math.abs(x1 - x0) + pad * 2, h: Math.abs(y1 - y0) + pad * 2 });
  }
  /** A blade arc round (x, y), angles in degrees. */
  nlSlash(x, y, r, a0, a1, ramp, thick = 5, dur = 0.3) {
    this.nlFx(neonSlash({ x, y, r, a0: a0 * RAD, a1: a1 * RAD, colors: ramp, thick, dur, seed: (this.age * 37 + r) | 0 }), x - r, y - r, x + r, y + r, 30);
  }
  /** A straight cut from (x0, y0) to (x1, y1), opening `delay` s from now. */
  nlCut(x0, y0, x1, y1, ramp, delay = 0) {
    this.nlFx(neonCut({ x0, y0, x1, y1, delay, colors: ramp, seed: (this.age * 19 + x0 + y1) | 0 }), x0, y0, x1, y1, 30);
  }
  /** A hit flash. */
  nlImpact(x, y, ramp, size = 1) { this.nlFx(neonImpact({ x, y, colors: ramp, size, seed: (this.age * 11 + x) | 0 }), x, y, x, y, 34 * size); }
  /** Something to happen `wait` frames from now (his own little queue, stepped by nullTick). */
  nlLater(wait, fn) { (this.nlQ = this.nlQ || []).push({ at: this.age + wait, fn }); }

  // ------------------------------------------------------------------ SEVER: the cuts on his foes
  /** The cuts he has on foe `o` (0-5). */
  nlCutsOn(o) { const c = o.nlCuts && o.nlCuts[this.slot]; return c ? c.n : 0; }
  /** Adds `n` cuts on `o` from the move instance `key` (each move counts once, however many beats it has). */
  nlAddCut(o, n, key) {
    const S = this.def.show.sever; o.nlCuts = o.nlCuts || {};
    const c = o.nlCuts[this.slot] || (o.nlCuts[this.slot] = { n: 0, at: 0, key: '' });
    if (c.key === key) return;
    const was = c.n; c.key = key; c.at = this.age; c.n = Math.min(S.max, c.n + n);
    if (c.n >= S.max && was < S.max && !this.match.demo) { this.match.popText(o, 'SEVERED', '#' + (this.pal.accent ?? 0xc89aff).toString(16).padStart(6, '0')); sfx('limitready', 0.4, 1.6); this.nlSay(...this.nlL().severed); }
    if (c.n > was) this.nlCutPop(o, c.n);
  }
  /** Wipes his cuts off `o` (opened, faded or KO'd). */
  nlClear(o) { if (o.nlCuts) delete o.nlCuts[this.slot]; }

  // ------------------------------------------------------------------ specials
  /** His specials: TSUKIGIRI / UTSUSEMI / KAGEROU / NULL. */
  nullSpecial(c) {
    if (c.up) {
      if (this.usedUpB) return false;
      this.usedUpB = true; this.nlBlade = null; this.startAttack('upb'); this.nlSay(...this.nlL().haze); return true;
    }
    if (c.down) { this.startAttack('downB'); sfx('shing', 0.3, 0.6); this.nlSay(...this.nlL().sheathe, true); return true; }
    if (Math.abs(c.x) > 0.5) {
      if (!this.grounded && this.nlDashed) return false;
      if (!this.grounded) this.nlDashed = true;
      this.facing = Math.sign(c.x); this.startAttack('sideB'); this.nlSay(...this.nlL().shell, true); sfx('shing', 0.35, 1.8); return true;
    }
    this.nlCh = 0; this.nlCpuCh = this.isCpu ? [0, 0, 24, 48][1 + Math.floor(Math.random() * 3)] : 0;
    this.startAttack('neutralB'); sfx('shing', 0.25, 0.8); return true;
  }

  /** Every frame of one of his specials (false = st_attack goes on with the usual hits and the end). */
  nullStep(m, c) {
    const t = this.t, R = this.nlRamps(), M = this.match, F = this.facing;
    if (this.moveName === 'neutralB') {                                                      // TSUKIGIRI: charge, then the moons
      if (t === m.chargeAt) {
        const held = this.isCpu ? this.nlCh < this.nlCpuCh : !!(c && c.held('special'));
        if (held && this.nlCh < m.maxCharge) {
          this.nlCh++; this.t--; if (!this.grounded) this.vy = Math.min(this.vy, 1);
          if (m.levels.includes(this.nlCh) && this.nlCh) { sfx('ding', 0.35, 1.4 + 0.3 * m.levels.indexOf(this.nlCh)); this.nlImpact(this.x - F * 14, this.y - 20, R.pale, 0.5 + 0.2 * m.levels.indexOf(this.nlCh)); }
          return true;
        }
      }
      if (t === m.releaseAt) this.nlMoons(m);
      if (!this.grounded && t < m.releaseAt + 6) this.vy = Math.min(this.vy, 1.2);
      return false;
    }
    if (this.moveName === 'sideB') {                                                         // UTSUSEMI: the guard glide, or the whiff's slash
      const W = m.counterWin;
      if (t >= W[0] && t <= W[1]) { this.vx = F * m.glide; if (!this.grounded) this.vy = Math.min(this.vy, 0.8); }
      if (t === 25) { this.nlSlash(this.x + F * 22, this.y - 28, 26, F > 0 ? -90 : 270, F > 0 ? 60 : 120, R.blade, 5, 0.26); sfx('slash', 0.45, 1.3); }
      return false;
    }
    if (this.moveName === 'utsusemi') {                                                      // the cut from behind
      if (t === 5) {
        this.nlSlash(this.x + F * 20, this.y - 32, 36, F > 0 ? -140 : 320, F > 0 ? 80 : 100, R.pale, 8, 0.36);
        this.nlCut(this.x - F * 10, this.y - 66, this.x + F * 50, this.y - 6, R.blade, 0.03); sfx('slash', 0.7, 0.9); sfx('shing', 0.5, 1.6); M.shake(4, 6);
      }
      return false;
    }
    if (this.moveName === 'upb') {                                                           // KAGEROU: the blade up, him after it
      const B = m.blade;
      if (t < m.zipAt && t > 2) this.vy = Math.min(this.vy, t < m.throwAt ? 2 : 0.4);
      if (t === m.throwAt) {
        const lean = c ? (c.x > 0.4 ? 1 : c.x < -0.4 ? -1 : 0) : 0;
        this.nlBlade = { x: this.x + F * 4, y: this.y - 62, vx: lean * B.lean, vy: B.vy, a: 0, id: 'nlblade' + this.attackId, hit: false };
        sfx('whoosh', 0.6, 0.7); sfx('shing', 0.4, 1.3); this.vx *= 0.3;
      }
      const K = this.nlBlade;
      if (K && t > m.throwAt && t < m.catchAt) {                                             // the blade flies, spinning, and cuts
        if (t < m.zipAt + m.zipFor) { K.vy = Math.min(0, K.vy + B.drag); K.x += K.vx; K.y += K.vy; }
        K.a += 0.55; if (t % 4 === 0) sfx('swing', 0.2, 2.0);
        burstHit(this, K.x, K.y, B.r, { dmg: B.dmg, angle: B.angle, base: B.base, growth: B.growth }, K.id, 'KAGEROU');
      }
      if (K && t >= m.zipAt && t < m.zipAt + m.zipFor) {                                     // into the haze and out where the blade is
        if (t === m.zipAt) { this.nlZip = { x0: this.x, y0: this.y, at: this.age }; sfx('glitch', 0.4, 1.4); this.nlFx(neonImpact({ x: this.x, y: this.y - 30, colors: R.blade, size: 0.8, seed: this.age | 0 }), this.x, this.y - 30, this.x, this.y - 30, 30); }
        const q = (t - m.zipAt + 1) / m.zipFor, Z = this.nlZip;
        this.x = Z.x0 + (K.x - Z.x0) * q; this.y = Z.y0 + (K.y + 52 - Z.y0) * q; this.vx = this.vy = 0;
        this.grounded = false; this.platform = null; this.invincible = Math.max(this.invincible, 3);
      }
      if (t === m.catchAt && K) {                                                            // the catch, and the cut down
        this.nlBlade = null; this.vy = -2.4; this.vx = (K.vx || 0) * 0.6;
        this.nlSlash(this.x + F * 18, this.y - 40, 32, F > 0 ? -100 : 280, F > 0 ? 90 : 90, R.blade, 7, 0.34);
        this.nlFx(neonRise({ x: this.x, y: this.y, h: 90, w: 8, colors: R.pale, colors2: R.blade, seed: (this.age * 5) | 0 }), this.x, this.y - 90, this.x, this.y, 30);
        sfx('slash', 0.6, 0.9); sfx('shing', 0.5, 1.6); M.shake(2, 5);
      }
      if (t >= m.frames) { this.nlBlade = null; this.setState(this.grounded ? 'idle' : 'helpless'); return true; }
      return false;
    }
    if (this.moveName === 'downB') {                                                         // NULL: the sheathe and the CLICK
      if (t === m.clickAt) this.nullClick(m);
      return false;
    }
    return false;
  }

  /** TSUKIGIRI's moons: one, two or three crescents (by how long he charged), one after another; the third is big. */
  nlMoons(m) {
    const lvl = this.nlCh >= m.levels[2] ? 3 : this.nlCh >= m.levels[1] ? 2 : 1, R = this.nlRamps();
    this.nlSay(...(lvl === 3 ? this.nlL().moon3 : this.nlL().moon));
    for (let i = 0; i < lvl; i++) {
      const big = lvl === 3 && i === 2, H = big ? { ...m.moon, ...m.big } : m.moon, dy = [0, -12, 6][i];
      this.nlLater(i * m.moon.gap, () => {
        if (!this.alive || this.state === 'respawn') return;
        const F = this.facing, x = this.x + F * 22, y = this.y - 34 + dy;
        const s = spawnShot(this.match, this, { x, y, vx: F * m.moon.speed * (big ? 0.85 : 1), vy: 0, life: m.moon.life, solid: false, name: 'TSUKIGIRI',
          w: H.r * 1.3, h: H.r * 2.2, hit: { dmg: H.dmg, angle: H.angle, base: H.base, growth: H.growth },
          step: (q) => { if (q.t % 3 === 0) this.match.particles.push({ x: q.x - F * 8, y: q.y + (Math.random() - 0.5) * H.r * 1.6, vx: -F * 0.6, vy: (Math.random() - 0.5) * 0.4, life: 16, color: Math.random() < 0.5 ? this.pal.mid : (this.pal.accent ?? 0xc89aff), size: 2 }); },
          draw: (g, q) => this.nlDrawMoon(g, q.x, q.y, H.r, F, Math.min(1, q.life / 10)) });
        s.hitId = 'nlmoon' + this.age + ':' + i;
        this.nlSlash(x - F * 4, y, H.r + 6, F > 0 ? 120 : 60, F > 0 ? -60 : 240, i % 2 ? R.pale : R.blade, big ? 7 : 5, 0.24);
        sfx('slash', 0.45, big ? 0.8 : 1.2 + 0.1 * i);
      });
    }
  }
  /** A crescent moon of violet light facing `F`, radius `r`: a thick outer arc, a pale inner edge, a white core. */
  nlDrawMoon(g, x, y, r, F, a = 1) {
    if (this.nlSlug()) {                                                                    // SLUGGER: a line drive - a baseball, red stitches, speed lines
      const b = Math.max(3, r * 0.42), sp = (this.age * 0.5) % 6;
      for (let i = 0; i < 4; i++) { g.fillStyle(0xffffff, 0.35 * a); g.fillRect(x - F * (b + 6 + i * 7 + sp), y - b * 0.7 + i * b * 0.45, 8, 1); }
      g.fillStyle(0x2a2840, a); g.fillCircle(x, y, b + 1); g.fillStyle(0xffffff, a); g.fillCircle(x, y, b); g.fillStyle(0xdcd8cc, a); g.fillCircle(x + F * b * 0.25, y + b * 0.25, b * 0.6);
      g.lineStyle(1, 0xe8323a, a); g.beginPath(); g.arc(x - b * 0.9, y, b * 0.8, -0.9, 0.9); g.strokePath(); g.beginPath(); g.arc(x + b * 0.9, y, b * 0.8, Math.PI - 0.9, Math.PI + 0.9); g.strokePath(); g.lineStyle(0);
      return;
    }
    if (this.nlReap()) {                                                                    // REAPER: a soul flame with a skull for a face, its tail streaming back
      const b = Math.max(4, r * 0.5), fl = Math.sin(this.age * 0.6) * 1.5;
      g.fillStyle(0x7affc8, 0.16 * a); g.fillCircle(x, y, b * 2.2);
      for (let i = 0; i < 4; i++) { g.fillStyle([0x0e7a54, 0x2ad89a, 0x7affc8, 0xd8fff0][i], 0.85 * a); g.fillTriangle(x - F * (b * (2.6 - i * 0.45)) , y + fl * (i % 2 ? 1 : -1), x, y - b * (1 - i * 0.18), x, y + b * (1 - i * 0.18)); }
      g.fillStyle(0xd8fff0, a); g.fillCircle(x, y, b * 0.9);
      g.fillStyle(0x062a1c, a); g.fillCircle(x - b * 0.32, y - b * 0.1, b * 0.24); g.fillCircle(x + b * 0.32, y - b * 0.1, b * 0.24); g.fillRect(x - b * 0.3, y + b * 0.35, b * 0.6, 1);
      return;
    }
    const P = this.pal, acc = P.accent ?? 0xc89aff, a0 = F > 0 ? -Math.PI * 0.5 : Math.PI * 0.5, a1 = F > 0 ? Math.PI * 0.5 : Math.PI * 1.5;
    g.lineStyle(r * 0.7, P.mid, 0.25 * a); g.beginPath(); g.arc(x, y, r, a0, a1); g.strokePath();
    g.lineStyle(r * 0.38, P.mid, 0.9 * a); g.beginPath(); g.arc(x, y, r, a0 + 0.12, a1 - 0.12); g.strokePath();
    g.lineStyle(r * 0.16, acc, a); g.beginPath(); g.arc(x - F * 1, y, r, a0 + 0.3, a1 - 0.3); g.strokePath();
    g.lineStyle(1.5, 0xffffff, a); g.beginPath(); g.arc(x + F * 1, y, r + 1, a0 + 0.55, a1 - 0.55); g.strokePath();
    g.lineStyle(0);
  }

  /** NULL's CLICK: every foe with his cuts on them - each cut opens (a line across them, one after another), then the
   *  hit: `per` x the count (and ERASED at five). Nobody cut: a small burst round him. */
  nullClick(m) {
    const M = this.match, R = this.nlRamps(), S = this.def.show.sever;
    if (this.nlReap()) sfx('toll', 0.7, 1.3); else sfx('clang', 0.7, 2.2); this.nlSay(...this.nlL().click, true);
    const cut = foesOf(this).filter((o) => this.nlCutsOn(o) > 0);
    if (!cut.length) {
      burstHit(this, this.x + this.facing * 14, this.y - 26, m.empty.r, m.empty, 'nlempty' + this.attackId, 'NULL');
      this.nlImpact(this.x + this.facing * 14, this.y - 26, R.pale, 0.8); return;
    }
    for (const o of cut) {
      const n = this.nlCutsOn(o), c = o.center(), erase = n >= S.max;
      for (let i = 0; i < n; i++) {
        const [dx, dy, a] = CUT_SPOTS[i % CUT_SPOTS.length], L = 26;
        this.nlCut(c.x + dx - Math.cos(a * RAD) * L, c.y + dy - Math.sin(a * RAD) * L, c.x + dx + Math.cos(a * RAD) * L, c.y + dy + Math.sin(a * RAD) * L, i % 2 ? R.pale : R.blade, i * 0.05);
      }
      const P = m.per, h = erase
        ? { dmg: P.dmg * n + m.erase.dmg, angle: m.erase.angle, base: m.erase.base, growth: m.erase.growth, noCut: true }
        : { dmg: P.dmg * n, angle: P.angle, base: P.base + 0.9 * n, growth: P.growth * n, noCut: true };
      this.nlClear(o);
      this.nlLater(3 * n + 2, () => {
        if (!o.alive || o.state === 'respawn') return;
        M.applyHit(o, { h, owner: this, facing: Math.sign(o.x - this.x) || this.facing, id: 'nlclick' + this.age + ':' + o.slot, pillar: true, label: erase ? 'ERASED' : 'NULL' }, this.x);
        const cc = o.center(); this.nlImpact(cc.x, cc.y, erase ? R.pale : R.blade, erase ? 2 : 1 + n * 0.15);
        if (erase) {
          this.nlCut(cc.x - 70, cc.y + 24, cc.x + 70, cc.y - 24, R.blade); this.nlCut(cc.x - 70, cc.y - 24, cc.x + 70, cc.y + 24, R.pale, 0.04);
          M.popText(o, 'ERASED', '#ffffff'); this.nlSay(...this.nlL().erased); sfx('bighit', 0.9, 0.6); M.shake(10, 16); this.nlFlash = 10;
        } else sfx('slash', 0.5, 1.2);
      });
    }
  }

  // ------------------------------------------------------------------ hooks
  /** Every frame: the normals' slashes, his queue, the cuts fading, the dash refreshed on landing. */
  nullTick() {
    const M = this.match, S = this.def.show.sever;
    if (this.grounded || this.state === 'ledge' || this.state === 'respawn') this.nlDashed = false;
    if (this.state === 'attack' && this.move && this.move.hits && !this.move.show && NL_ARC_OF[this.moveName]) {
      for (const h of this.move.hits) if (h.from === this.t + 1) this.nlNormalSlash(h);
    }
    if (this.nlQ && this.nlQ.length) { for (const q of this.nlQ) if (this.age >= q.at) { q.done = true; q.fn(); } this.nlQ = this.nlQ.filter((q) => !q.done); }
    for (const o of M.fighters) {                                                             // his cuts fade, or go with a KO
      const c = o.nlCuts && o.nlCuts[this.slot]; if (!c) continue;
      if (o.state === 'respawn' || !o.alive || this.age - c.at > S.fade) this.nlClear(o);
    }
    if (this.nlFlash > 0) this.nlFlash--;
    if (this.state !== 'limit' && this.nlZero) this.nlZeroEnd();
    if (this.state !== 'attack' || this.moveName !== 'upb') this.nlBlade = null;
    this.nlSayStep();
    this.nlHomeRunStep();
    this.nlGraveStep();
    this.nlSoulStep();
  }
  /** The slash a normal draws when its hit comes out (the katana: a violet arc the way the move swings). */
  nlNormalSlash(h) {
    const [bx, by, bw, bh] = h.box, x1 = this.facing > 0 ? this.x + bx : this.x - bx - bw;
    const cx = x1 + bw / 2, cy = this.y + by + bh / 2, r = Math.max(bw, bh) * 0.55 + 4;
    let [a0, a1] = NL_ARCS[NL_ARC_OF[this.moveName]];
    if (this.facing < 0) { a0 = 180 - a0; a1 = 180 - a1; }
    const big = h.dmg >= 12;
    this.nlSlash(cx - this.facing * 3, cy, r, a0, a1, this.nlRamps().blade, big ? 7 : 5, big ? 0.36 : 0.28);
  }
  /** His hits land harder on a cut-up foe (`sever.bonus` a cut). */
  nullBonus(t) { const n = this.nlCutsOn(t); return n ? { dmg: 1 + n * this.def.show.sever.bonus, kb: 1 } : null; }
  /** A hit landed: a cut on them (one per move - RAPID SLASHES and DASH STRIKE give `cuts`), a little flash. */
  nullLanded(t, hb) {
    if (hb.h && hb.h.noCut) return;
    const key = hb.id && String(hb.id).startsWith('nl') ? String(hb.id) : (this.moveName || 'x') + ':' + (this.move && this.move.cutEach ? this.attackId : this.age - this.t);
    this.nlAddCut(t, (this.move && this.move.cuts) || 1, key);
    const c = t.center(); if (!this.match.demo) this.nlImpact(c.x, c.y, this.nlRamps().pale, 0.6);
    if (this.nlReap() && !this.match.demo) this.nlReapSouls(t, hb.h && hb.h.dmg >= 12 ? NL_SOUL.big : NL_SOUL.perHit);
    const C = t.nlCombo && t.nlCombo.by === this.slot && this.age - t.nlCombo.at <= NL_SAY.combo ? t.nlCombo : (t.nlCombo = { by: this.slot, n: 0, at: 0 });   // his combo on them
    C.n++; C.at = this.age;
    if (this.nlL().combo[C.n]) this.nlSay(...this.nlL().combo[C.n]);
    else if (hb.h && hb.h.dmg >= 12 && !hb.h.noCut) this.nlSay(...this.nlL().big);
  }

  /** UTSUSEMI caught a hit (from counterHit): no damage - the hit struck a hollow shell he leaves standing where he
   *  was; he appears behind whoever hit him (a projectile: he steps through it) and cuts. */
  nullCounter(hb) {
    const M = this.match, src = hb.owner, R = this.nlRamps();
    this.nlShellAt = { x: this.x, y: this.y, facing: this.facing, at: this.age, made: false };          // (drawn by drawNull from his sprite)
    if (hb.projectile) hb.projectile.kill();
    const near = src && src !== this && src.alive && !hb.projectile && Math.abs(src.x - this.x) < 220;
    if (near) {
      const side = -(src.facing || 1);                                                         // behind them: the side they aren't facing
      this.x = src.x + side * 34; this.y = src.y; this.facing = -side;
      src.hitstop = Math.max(src.hitstop || 0, 20); src.silhouette = 20;
    } else this.x += this.facing * 40;
    this.vx = this.vy = 0; this.lx = this.ly = 0; this.invincible = Math.max(this.invincible, 14);
    this.startAttack('utsusemi'); this.hitstop = 6;
    this.nlFx(neonImpact({ x: this.nlShellAt.x, y: this.nlShellAt.y - 30, colors: R.pale, size: 1, seed: this.age | 0 }), this.nlShellAt.x, this.nlShellAt.y - 30, this.nlShellAt.x, this.nlShellAt.y - 30, 34);
    sfx('glitch', 0.5, 1.6); sfx('shield', 0.6, 2.4); M.shake(5, 4);
    this.nlSay(...this.nlL().behind);
  }

  /** He KO'd someone: VANISH. */
  /** A KO: his line - and in SLUGGER, THE HOME RUN: the big call and fireworks over the ballpark (nlHomeRun). */
  nullKO(victim) {
    if (victim === this) return;
    this.nlSay(...this.nlL().ko);
    if (this.nlSlug() && !this.match.demo) this.nlHomeRun(victim);
    if (this.nlReap() && !this.match.demo) this.nlGrave(victim);
  }
  /** Is he wearing REAPER (the hooded harvester)? */
  nlReap() { return skinInfo(this.def.id, this.skin || 0).name === 'REAPER'; }
  /** Is he wearing SLUGGER (the baseball costume)? */
  nlSlug() { return skinInfo(this.def.id, this.skin || 0).name === 'SLUGGER'; }
  /** His lines: NL_LINES, with SLUGGER's ballgame calls over them when he's wearing it. */
  nlL() { const O = this.nlSlug() ? NL_SLUG : this.nlReap() ? NL_REAP : null; return O ? { ...NL_LINES, ...O, combo: O.combo } : NL_LINES; }
  /** REAPER: souls pulled out of a foe he hits - little green flames with faces that drift up, then home in on him
   *  and are drawn into his scythe (nlSoulStep moves them, nlDrawSouls draws them). */
  nlReapSouls(o, n) {
    const L = this.nlSouls || (this.nlSouls = []), c = o.center();
    for (let i = 0; i < n && L.length < NL_SOUL.max; i++) {
      const a = -Math.PI / 2 + (((this.age * 7 + i * 13) % 20) - 10) / 10;
      L.push({ x: c.x, y: c.y, vx: Math.cos(a) * 1.6, vy: Math.sin(a) * 1.8, t: 0, ph: (this.age + i * 17) % 60 });
    }
    if (n) sfx('soul', 0.35, 0.9 + (this.age % 5) * 0.06);
  }
  /** One frame of the harvested souls: up and out, slowing, then pulled to his scythe; gone when they reach it. */
  nlSoulStep() {
    const L = this.nlSouls; if (!L || !L.length) return;
    const hx = this.x + this.facing * 18, hy = this.y - 44;
    for (const q of L) {
      q.t++;
      if (q.t < 22) { q.x += q.vx; q.y += q.vy; q.vx *= 0.94; q.vy *= 0.94; }
      else { const dx = hx - q.x, dy = hy - q.y, d = Math.hypot(dx, dy) || 1, sp = Math.min(9, 1 + (q.t - 22) * 0.35); q.x += dx / d * sp; q.y += dy / d * sp; if (d < 8) q.dead = true; }
      if (q.t > NL_SOUL.life) q.dead = true;
    }
    this.nlSouls = L.filter((q) => !q.dead);
  }
  /** The harvested souls: a soft glow, a teardrop flame with a wavering tail, two hollow eyes. */
  nlDrawSouls(g) {
    for (const q of this.nlSouls || []) {
      const w = Math.sin((q.t + q.ph) * 0.3) * 1.5, a = Math.min(1, (NL_SOUL.life - q.t) / 12);
      g.fillStyle(0x7affc8, 0.18 * a); g.fillCircle(q.x, q.y, 9);
      g.fillStyle(0x2ad89a, 0.8 * a); g.fillTriangle(q.x - 4, q.y, q.x + 4, q.y, q.x + w, q.y - 11);
      g.fillStyle(0x7affc8, a); g.fillCircle(q.x, q.y, 4); g.fillStyle(0xd8fff0, a); g.fillCircle(q.x, q.y - 1, 2.4);
      g.fillStyle(0x062a1c, a); g.fillRect(q.x - 2, q.y - 1, 1, 2); g.fillRect(q.x + 1, q.y - 1, 1, 2);
    }
  }
  /** REAPER's KO: a gravestone heaves up out of the ground at the bottom of the screen under where they flew out, R.I.P.
   *  carved in it, a ghost rising off it, green fire guttering on its top, and the bell tolls (nlGraveStep). */
  nlGrave(victim) {
    const M = this.match, v = M.worldCam.worldView;
    const sx = Math.max(60, Math.min(580, (victim.x - v.x) * (640 / v.width)));
    if (!this.nlGv || !this.nlGv.g.scene) {
      const g = M.add.graphics().setDepth(43); M.addUI(g);
      const txt = M.add.text(0, 0, 'R.I.P.', { fontFamily: FONT, fontSize: '14px', color: '#1a1a24' }).setOrigin(0.5).setDepth(44).setVisible(false);
      const name = M.add.text(0, 0, '', { fontFamily: FONT, fontSize: '7px', color: '#2a2a34' }).setOrigin(0.5).setDepth(44).setVisible(false);
      M.addUI(txt, name); this.nlGv = { g, txt, name };
    }
    const G = this.nlGv; G.t = 0; G.x = sx; G.name.setText((victim.def.name || '').toUpperCase().slice(0, 12));
    sfx('toll', 0.8, 1); sfx('rumble', 0.4, 1.4); M.shake(6, 10);
  }
  /** One frame of the gravestone: it rises with dirt flying, stands, the ghost drifts up waving, then it all sinks. */
  nlGraveStep() {
    const G = this.nlGv; if (!G || G.t === undefined || G.t > NL_GRAVE.len) return;
    const g = G.g, t = ++G.t, { w, h, rise } = NL_GRAVE; g.clear();
    if (t > NL_GRAVE.len) { G.txt.setVisible(false); G.name.setVisible(false); return; }
    const up = Math.min(1, t / rise), down = Math.max(0, (t - NL_GRAVE.len + 30) / 30), k = (1 - Math.pow(1 - up, 3)) * (1 - down);
    const x = G.x, base = 360, top = base - h * k + (t < rise ? Math.sin(t * 2) * 2 : 0);
    g.fillStyle(0x000000, 0.35 * (1 - down)); g.fillEllipse(x, base - 2, w + 30, 14);                      // the dug earth
    g.fillStyle(0x3a2a20, 1 - down); g.fillEllipse(x, base, w + 20, 18);
    if (t < rise + 8) for (let i = 0; i < 8; i++) { const a = -Math.PI * (0.15 + 0.7 * i / 7), d = (t % 18) * 3; g.fillStyle(0x5a4030, 1); g.fillRect(x + Math.cos(a) * d * 1.4, base - 8 + Math.sin(a) * d + d * d * 0.02, 3, 3); }   // clods flying
    g.fillStyle(0x4a4e5a, 1); g.fillRoundedRect(x - w / 2, top, w, h + 8, { tl: w / 2, tr: w / 2, bl: 0, br: 0 });   // the stone
    g.fillStyle(0x6a707e, 1); g.fillRoundedRect(x - w / 2 + 3, top + 3, w - 10, h, { tl: w / 2 - 4, tr: w / 2 - 4, bl: 0, br: 0 });
    g.fillStyle(0x8a90a0, 0.6); g.fillRect(x - w / 2 + 8, top + 12, 3, h - 16);
    g.lineStyle(1, 0x2a2e38, 1); g.lineBetween(x + 8, top + 10, x + 14, top + 24); g.lineBetween(x + 14, top + 24, x + 10, top + 32); g.lineStyle(0);   // a crack
    g.fillStyle(0x3a6a3a, 1); for (let i = 0; i < 5; i++) g.fillCircle(x - w / 2 + 4 + i * 4, top + h * 0.75 + (i % 2) * 3, 3);   // moss
    G.txt.setPosition(x - 1, top + 32).setVisible(true).setAlpha(1 - down); G.name.setPosition(x - 1, top + 50).setVisible(true).setAlpha(1 - down);
    for (let i = 0; i < 3; i++) { const f = Math.sin(t * 0.5 + i * 2) * 2; g.fillStyle(NL_GRAVE.colors[i % 3], 0.9 * k); g.fillEllipse(x - 12 + i * 12, top - 4 - f, 5, 9 + f); }   // green fire on its top
    if (t > rise) {                                                                                           // the ghost, rising and waving
      const q = (t - rise) / (NL_GRAVE.len - rise), gy = top - 20 - q * 140, gx = x + Math.sin(q * 9) * 10, a = Math.max(0, 1 - q * 1.2);
      g.fillStyle(0xd8fff0, 0.2 * a); g.fillCircle(gx, gy, 18);
      g.fillStyle(0xd8fff0, 0.85 * a); g.fillCircle(gx, gy, 9); g.fillRect(gx - 9, gy, 18, 10);
      for (let i = 0; i < 3; i++) g.fillTriangle(gx - 9 + i * 6, gy + 10, gx - 3 + i * 6, gy + 10, gx - 6 + i * 6 + Math.sin(t * 0.4 + i) * 2, gy + 16);
      g.fillStyle(0x062a1c, a); g.fillCircle(gx - 3, gy - 1, 1.6); g.fillCircle(gx + 3, gy - 1, 1.6); g.fillEllipse(gx, gy + 4, 3, 4);
    }
  }
  /** THE HOME RUN: HOME RUN! slams onto the screen and fireworks go up all over the sky (drawn on the HUD layer by
   *  nlHomeRunStep, a burst every NL_HR.every frames). */
  nlHomeRun(victim) {
    const M = this.match, v = M.worldCam.worldView;
    const sx = Math.max(40, Math.min(600, (victim.x - v.x) * (640 / v.width))), sy = Math.max(40, Math.min(300, (victim.y - 30 - v.y) * (360 / v.height)));
    if (!this.nlHR || !this.nlHR.g.scene) {
      const g = M.add.graphics().setDepth(43); M.addUI(g);
      const txt = M.add.text(320, 120, 'HOME RUN!', { fontFamily: FONT, fontSize: '30px', color: '#ffd23f', stroke: '#8a0a14', strokeThickness: 8 }).setOrigin(0.5).setDepth(44).setVisible(false);
      M.addUI(txt); this.nlHR = { g, txt };
    }
    const H = this.nlHR; H.t = 0; H.from = [sx, sy]; H.bursts = [];
    for (let i = 0; i < NL_HR.bursts; i++) H.bursts.push({ at: 6 + i * NL_HR.every, x: 80 + ((i * 197 + this.age * 13) % 480), y: 50 + ((i * 89 + this.age * 7) % 120), c: NL_HR.colors[(i + this.age) % NL_HR.colors.length], c2: NL_HR.colors[(i + 2) % NL_HR.colors.length] });
    sfx('airhorn', 0.7, 1); sfx('bighit', 0.8, 0.6); M.shake(10, 14);
  }
  /** One frame of THE HOME RUN: the ball streaking off from where they flew out, the call popping in and shaking,
   *  rockets climbing and bursting into rings of sparks that fall and fade. */
  nlHomeRunStep() {
    const H = this.nlHR; if (!H || H.t === undefined || H.t > NL_HR.len) return;
    const g = H.g, t = ++H.t; g.clear();
    if (t > NL_HR.len) { H.txt.setVisible(false); return; }
    const [fx, fy] = H.from, u = Math.min(1, t / 40);                                                     // the ball, off into the sky
    const bx = fx + (320 - fx) * u, by = fy + (20 - fy) * u - Math.sin(u * Math.PI) * 60;
    if (u < 1) { g.fillStyle(0xffffff, 0.4); g.fillCircle(bx, by, 8 * (1 - u) + 3); g.fillStyle(0xffffff, 1); g.fillCircle(bx, by, 4 * (1 - u) + 2); g.fillStyle(0xe8323a, 1); g.fillRect(bx - 1, by - 1, 2, 2); }
    const pop = t < 8 ? 1.6 - t * 0.075 : 1 + 0.05 * Math.sin(t * 0.5);                                   // the call
    H.txt.setVisible(true).setScale(pop).setAngle(t < 30 ? Math.sin(t * 1.3) * 4 : 0).setAlpha(Math.min(1, (NL_HR.len - t) / 20));
    for (const b of H.bursts) {
      const e = t - b.at; if (e < 0) continue;
      if (e === 0) sfx('whoosh', 0.25, 1.8);
      if (e < NL_HR.rise) { const q = e / NL_HR.rise, ry = 360 - (360 - b.y) * q; g.fillStyle(0xfff0c0, 1); g.fillRect(b.x - 1, ry, 2, 6); g.fillStyle(0xffd23f, 0.5); g.fillRect(b.x - 1, ry + 6, 2, 10); continue; }
      const f = e - NL_HR.rise; if (f === 0) sfx('bighit', 0.35, 1.6 + (b.at % 3) * 0.2);
      if (f > 50) continue;
      const r = 6 + 44 * (1 - Math.pow(1 - Math.min(1, f / 26), 2)), a = 1 - f / 50, drop = f * f * 0.012;
      for (let i = 0; i < 20; i++) {
        const ang = i / 20 * Math.PI * 2, x = b.x + Math.cos(ang) * r, y = b.y + Math.sin(ang) * r + drop;
        g.fillStyle(i % 2 ? b.c : b.c2, a); g.fillRect(x - 1, y - 1, 3, 3);
        g.fillStyle(b.c, a * 0.4); g.fillRect(b.x + Math.cos(ang) * r * 0.7, b.y + Math.sin(ang) * r * 0.7 + drop, 2, 2);
      }
      if (f < 4) { g.fillStyle(0xffffff, 0.8 - f * 0.2); g.fillCircle(b.x, b.y, 10 + f * 4); }
    }
  }

  // ------------------------------------------------------------------ HIS VOICE: Japanese call-outs, English in the corner
  /** Says a line: the Japanese pops up big beside his head, the English small in its bottom corner; it hangs a moment,
   *  drifts up and fades. `quiet` = smaller (the sheathe, the click). Up to NL_SAY.max at once (the oldest goes). */
  nlSay(jp, en, quiet = false) {
    const M = this.match; if (M.demo || !M.add) return;
    const L = this.nlLines || (this.nlLines = []);
    for (const o of L) o.y -= 13;                                                             // older lines step up out of the way
    this.nlTextAt(jp, en, this.x + this.facing * 26, this.y - (this.def.headTop || 60) - 14, quiet ? 13 : 17, L);
  }
  /** A cut landed: 斬 and the count in kanji flash on the foe (English: n CUT(S)), small. */
  nlCutPop(o, n) {
    const M = this.match; if (M.demo || !M.add) return;
    const c = o.center();
    this.nlTextAt('斬' + NL_NUM[n], n + (n > 1 ? ' CUTS' : ' CUT'), c.x + 14, c.y - 18, 10, this.nlPops || (this.nlPops = []));
  }
  /** Makes (or reuses) one call-out in list `L` at world (x, y), the Japanese `size` px tall. */
  nlTextAt(jp, en, x, y, size, L) {
    const M = this.match, P = this.pal, hx = (v) => '#' + (v >>> 0).toString(16).padStart(6, '0');
    let o = L.length >= NL_SAY.max ? L.shift() : null;
    if (!o || !o.jp.scene) {
      const j = M.add.text(0, 0, '', { fontFamily: JP_FONT, fontSize: '32px', fontStyle: 'bold', color: '#ffffff', stroke: hx(P.mid), strokeThickness: 6 }).setOrigin(0.5).setDepth(9);
      const e = M.add.text(0, 0, '', { fontFamily: FONT, fontSize: '8px', color: hx(P.accent ?? 0xc89aff), stroke: '#06040c', strokeThickness: 3 }).setOrigin(1, 0).setDepth(9);
      M.addWorld(j, e); o = { jp: j, en: e };
    }
    o.jp.setText(jp).setStroke(hx(P.mid), 6); o.en.setText(en).setColor(hx(P.accent ?? 0xc89aff));
    Object.assign(o, { x, y, size, t: 0, tilt: ((this.age * 7) % 9 - 4) * 0.012 });
    L.push(o); this.nlSayPlace(o);
  }
  /** Places one call-out for its age: it pops in big, settles, drifts up and fades; the English sits at the Japanese's
   *  bottom-right corner. */
  nlSayPlace(o) {
    const k = o.t < NL_SAY.pop ? 1.5 - 0.5 * o.t / NL_SAY.pop : 1, s = (o.size / 32) * k;
    const a = o.t > NL_SAY.life - NL_SAY.fade ? (NL_SAY.life - o.t) / NL_SAY.fade : Math.min(1, o.t / 3 + 0.4);
    const y = o.y - o.t * 0.25, shake = o.t < 5 ? (o.t % 2 ? 1 : -1) : 0;
    o.jp.setPosition(o.x + shake, y).setScale(s).setRotation(o.tilt).setAlpha(a).setVisible(true);
    o.en.setPosition(o.x + o.jp.width * s / 2 + 2, y + o.jp.height * s / 2 - 3).setScale(o.size >= 13 ? 1 : 0.75).setAlpha(a).setVisible(true);
  }
  /** Every frame: ages his call-outs and cut flashes, hides the finished ones. */
  nlSayStep() {
    for (const L of [this.nlLines, this.nlPops]) {
      if (!L) continue;
      for (const o of L) { if (!o.jp.scene) continue; o.t++; if (o.t >= NL_SAY.life) { o.jp.setVisible(false); o.en.setVisible(false); } else this.nlSayPlace(o); }
      for (let i = L.length - 1; i >= 0; i--) if (L[i].t >= NL_SAY.life && L.length > NL_SAY.max - 1) L.splice(i, 1);
    }
  }

  // ------------------------------------------------------------------ drawing
  /** His world layer over the fighters (ZERO's stopped world, ERASED's flash). */
  nlDarkLayer() {
    const M = this.match;
    if (!this.nlDarkG || !this.nlDarkG.scene) { this.nlDarkG = M.add.graphics().setDepth(5.5); M.addWorld(this.nlDarkG); }
    return this.nlDarkG;
  }
  /** What's drawn round him: his cuts glowing on every foe (five: ERASE ready), his blade's glow while he sheathes, ZERO. */
  drawNull(g, spr) {
    const P = this.pal, acc = P.accent ?? 0xc89aff, f = this.anim || 0, S = this.def.show.sever;
    const D = this.nlDarkLayer(); D.clear();
    for (const o of this.match.fighters) {
      const n = this.nlCutsOn(o); if (!n || o.state === 'respawn') continue;
      const c = o.center(), full = n >= S.max, fade = Math.max(0.35, 1 - (this.age - o.nlCuts[this.slot].at) / S.fade);
      for (let i = 0; i < n; i++) {
        const [dx, dy, a] = CUT_SPOTS[i], L = 7, fl = (f + i * 7) % 40 < 34 ? 1 : 0.5;
        const ux = Math.cos(a * RAD) * L, uy = Math.sin(a * RAD) * L, x = c.x + dx, y = c.y + dy;
        g.lineStyle(4, P.mid, 0.25 * fade * fl); g.lineBetween(x - ux, y - uy, x + ux, y + uy);
        g.lineStyle(2, full ? 0xffffff : acc, 0.9 * fade * fl); g.lineBetween(x - ux, y - uy, x + ux, y + uy);
      }
      g.lineStyle(0);
      if (full) { const r = 26 + Math.sin(f * 0.2) * 3; g.lineStyle(1, 0xffffff, 0.6); g.strokeCircle(c.x, c.y, r); g.lineStyle(1, P.mid, 0.5); g.strokeCircle(c.x, c.y, r + 3); g.lineStyle(0); }
      for (let i = 0; i < S.max; i++) { g.fillStyle(i < n ? (full ? 0xffffff : acc) : 0x1a1426, i < n ? 1 : 0.6); g.fillRect(c.x - 12 + i * 5, o.y - (o.def.headTop || 56) - 10, 4, 2); }   // the count, over their head
    }
    if (this.state === 'attack' && this.moveName === 'downB' && this.t < this.def.moves.downB.clickAt) {   // the sheathe: the blade's light drawn back into the scabbard
      const k = this.t / this.def.moves.downB.clickAt; g.fillStyle(P.mid, 0.25 + 0.4 * k); g.fillCircle(this.x - this.facing * 4, this.y - 22, 4 + 6 * k); g.fillStyle(0xffffff, 0.5 * k); g.fillCircle(this.x - this.facing * 4, this.y - 22, 2 + 2 * k);
    }
    const mv = this.state === 'attack' && this.def.moves[this.moveName];
    if (mv && this.moveName === 'neutralB' && this.t <= mv.releaseAt) {                        // TSUKIGIRI's charge: the moon gathering behind him
      const lvl = this.nlCh >= mv.levels[2] ? 3 : this.nlCh >= mv.levels[1] ? 2 : 1, r = 8 + 4 * lvl + Math.sin(f * 0.5) * 1.5;
      this.nlDrawMoon(g, this.x - this.facing * 16, this.y - 22, r, -this.facing, 0.5 + 0.15 * lvl);
      for (let i = 0; i < lvl; i++) { g.fillStyle(i < lvl ? acc : 0x2a2236, 1); g.fillRect(this.x - 7 + i * 5, this.y - (this.def.headTop || 60) - 6, 3, 3); }
    }
    if (this.nlBlade) {                                                                        // KAGEROU: the blade, spinning
      const K = this.nlBlade, L = 20, ux = Math.cos(K.a) * L, uy = Math.sin(K.a) * L;
      g.fillStyle(P.mid, 0.25); g.fillCircle(K.x, K.y, 16);
      g.lineStyle(5, P.mid, 0.4); g.lineBetween(K.x - ux, K.y - uy, K.x + ux, K.y + uy);
      g.lineStyle(2, 0xffffff, 0.95); g.lineBetween(K.x, K.y, K.x + ux, K.y + uy);
      g.lineStyle(3, 0x1a1426, 1); g.lineBetween(K.x, K.y, K.x - ux * 0.45, K.y - uy * 0.45);
      g.lineStyle(1, acc, 0.6); g.strokeCircle(K.x, K.y, 18 + (f % 6)); g.lineStyle(0);
    }
    if (this.nlReap()) this.nlDrawSouls(g);
    if (this.nlZip && this.age - this.nlZip.at < 14) {                                         // the haze he went through: a violet streak, fading
      const Z = this.nlZip, k = 1 - (this.age - Z.at) / 14;
      g.lineStyle(10, P.mid, 0.25 * k); g.lineBetween(Z.x0, Z.y0 - 30, this.x, this.y - 30);
      g.lineStyle(2, acc, 0.8 * k); g.lineBetween(Z.x0, Z.y0 - 30, this.x, this.y - 30); g.lineStyle(0);
      for (let i = 1; i <= 3; i++) { const q = i / 4; g.fillStyle(P.mid, 0.3 * k); g.fillEllipse(Z.x0 + (this.x - Z.x0) * q, Z.y0 - 30 + (this.y - Z.y0) * q, 14, 30); }
    }
    if (this.nlShellAt) {                                                                      // UTSUSEMI's shell: a hollow grey copy of him, cracking and crumbling
      const H = this.nlShellAt, k = (this.age - H.at) / 50;
      if (!this.nlShell || !this.nlShell.scene) { this.nlShell = this.match.add.image(0, 0, spr.texture.key).setDepth(spr.depth - 0.1); this.match.addWorld(this.nlShell); }
      if (!H.made) { H.made = true; this.nlShell.setTexture(spr.texture.key, spr.frame.name).setOrigin(spr.originX, spr.originY).setFlipX(spr.flipX).setScale(spr.scaleX, spr.scaleY); H.sx = spr.x - this.x; H.sy = spr.y - this.y; }
      if (k >= 1) { this.nlShell.setVisible(false); this.nlShellAt = null; }
      else {
        this.nlShell.setVisible(true).setPosition(H.x + H.sx + (k > 0.6 ? Math.sin(this.age) * 1 : 0), H.y + H.sy + Math.max(0, k - 0.6) * 20).setTint(k < 0.08 ? 0xffffff : 0x8a82a0).setTintMode(Phaser.TintModes.FILL).setAlpha(0.75 * (1 - Math.max(0, k - 0.5) * 2));
        const cx = H.x, cy = H.y - 30;                                                            // the crack down its back
        g.lineStyle(1, acc, 0.9 * (1 - k)); g.lineBetween(cx, cy - 22, cx + 3, cy - 8); g.lineBetween(cx + 3, cy - 8, cx - 2, cy + 6); g.lineBetween(cx - 2, cy + 6, cx + 2, cy + 22); g.lineStyle(0);
        if (k > 0.55) for (let i = 0; i < 4; i++) { g.fillStyle(0x8a82a0, 1 - k); g.fillRect(cx - 8 + i * 5, cy + 8 + (k - 0.55) * 60 * (1 + i % 2), 2, 2); }
      }
    }
    if (this.nlFlash > 0) { D.fillStyle(0xffffff, 0.05 * this.nlFlash); D.fillRect(-1200, -900, 2400, 1800); }
    const hid = mv && this.moveName === 'upb' && this.t >= mv.zipAt && this.t < mv.zipAt + mv.zipFor;   // KAGEROU: gone into the haze
    if (hid || this.nlHid) { spr.setAlpha(hid ? 0.15 : 1); this.nlHid = hid; }
    if (this.state === 'limit' && this.nlZero) this.drawZero(g, spr, D, this.def.limit, this.nlZero);
    else if (this.showSky) this.showSky.clear();
  }
  /** On his player plate: SEVER - five slanted cut marks for the most cuts he has on anyone (white when someone is at five). */
  drawNullHud(g, x, y, frame) {
    const S = this.def.show.sever, P = this.pal, acc = P.accent ?? 0xc89aff;
    let n = 0; for (const o of this.match.fighters) if (o !== this) n = Math.max(n, this.nlCutsOn(o));
    const bx = x + 64, by = y + 2, full = n >= S.max;
    g.fillStyle(0x000000, 0.7); g.fillRect(bx - 3, by - 1, 52, 10);
    for (let i = 0; i < S.max; i++) {
      const on = i < n, cx = bx + 3 + i * 10;
      g.lineStyle(3, on ? (full && frame % 10 < 5 ? 0xffffff : acc) : 0x2a2236, 1); g.lineBetween(cx - 3, by + 7, cx + 3, by);
      if (on) { g.lineStyle(1, 0xffffff, 0.6); g.lineBetween(cx - 2, by + 6, cx + 2, by + 1); }
    }
    g.lineStyle(0);
    if (!this.nlHudText || !this.nlHudText.scene) { this.nlHudText = this.match.add.text(0, 0, '', { fontFamily: FONT, fontSize: '5px', color: '#ffffff', stroke: '#06040c', strokeThickness: 2 }).setOrigin(0, 0.5).setDepth(12); this.match.addUI(this.nlHudText); }
    this.nlHudText.setText(full ? (frame % 20 < 10 ? 'ERASE' : 'READY') : 'SEVER').setPosition(bx + 51, by + 4).setVisible(!this.eliminated);
  }

  // ------------------------------------------------------------------ Limit: ZERO
  /** ZERO (Limit, `type: 'zero'`): the world stops; everyone near is frozen and drawn into the void in front of him; a
   *  storm of cuts (each holds them); he's back where he started, sheathing; the screen cracks - CLICK - shatters. */
  zeroLimit(L) {
    const t = this.t, M = this.match, R = this.nlRamps(), F = this.facing;
    if (t === 1 || !this.nlZero) {
      const px = this.x + F * 96, py = this.y - 40;
      this.nlZero = { x: this.x, y: this.y, px, py, foes: foesOf(this).filter((o) => Math.abs(o.x - this.x) < L.range.x && Math.abs(o.y - this.y) < L.range.y), show: 999, shards: null };
      sfx('limit', 0.8, 0.7); sfx('shing', 0.7, 0.5);
    }
    const Z = this.nlZero; this.invincible = Math.max(this.invincible, 2); this.vx = this.vy = 0;
    if (t >= L.stopAt && t < L.clickAt) for (const o of Z.foes) if (o.alive && o.state !== 'respawn') {   // the world stopped: they hang where they are, drawn to the void
      o.hitstop = Math.max(o.hitstop || 0, 2); o.lx = o.ly = o.vx = o.vy = 0;
      if (t >= L.voidAt) { o.x += (Z.px - o.x) * L.pull; o.y += (Z.py + 26 - o.y) * L.pull * 0.6; }
    }
    if (t === L.stopAt) { sfx('glitch', 0.6, 0.4); sfx('bighit', 0.5, 0.4); M.shake(4, 10); }
    if (t === L.voidAt) {
      magic(M, 'hole', { x: Z.px, y: Z.py, radius: 26, life: (L.backAt - L.voidAt) / 60 + 0.4, seed: this.age | 0, maxLife: 4 }, { x: Z.px - 110, y: Z.py - 100, w: 220, h: 200 }, 4);
      sfx('rumble', 0.6, 0.6);
    }
    const i = (t - L.cutsAt) / L.every;
    if (t >= L.cutsAt && Number.isInteger(i) && i < L.cuts) {                                     // the storm of cuts: he's everywhere round the void
      const a = (i * 137) % 360, side = i % 2 ? 1 : -1;
      this.x = Z.px + side * 30; this.y = Z.py + 40; this.facing = -side; Z.show = t;
      this.nlSlash(Z.px, Z.py, 36 + (i % 3) * 8, a, a + 200 * side, i % 2 ? R.pale : R.blade, 6, 0.32);
      this.nlCut(Z.px - Math.cos(a * RAD) * 60, Z.py - Math.sin(a * RAD) * 60, Z.px + Math.cos(a * RAD) * 60, Z.py + Math.sin(a * RAD) * 60, R.blade);
      for (const o of Z.foes) if (o.alive && o.state !== 'respawn') { M.applyHit(o, { h: { ...L.cut, noCut: true }, owner: this, facing: this.facing, id: 'nlzero' + this.slot + ':' + t + ':' + o.slot, pillar: true, label: 'ZERO' }, this.x); o.lx = o.ly = 0; }
      sfx('slash', 0.5, 1.2 + 0.06 * i);
    }
    if (t === L.backAt) { this.x = Z.x; this.y = Z.y; this.facing = F; Z.show = 999; sfx('shing', 0.5, 0.5); }
    if (t === L.clickAt) {                                                                          // CLICK: the world shatters
      for (const o of Z.foes) if (o.alive && o.state !== 'respawn') {
        this.nlClear(o);
        M.applyHit(o, { h: { ...L.final, noCut: true }, owner: this, facing: Math.sign(o.x - this.x) || this.facing, id: 'nlzeroF' + this.slot + ':' + o.slot, pillar: true, label: 'ZERO' }, this.x);
        const c = o.center(); this.nlImpact(c.x, c.y, R.pale, 2);
      }
      Z.shards = this.nlShards(Z); this.nlFlash = 14; sfx('glass', 1, 0.6); sfx('clang', 0.9, 2.4); sfx('bighit', 1, 0.5); M.shake(16, 24);
      M.popText(this, 'ERASED.', '#ffffff');
    }
    if (t >= L.frames) { this.nlZeroEnd(); this.invincible = 24; this.setState(this.grounded ? 'idle' : 'air'); }
  }
  /** ZERO is over: its layers and lettering away. */
  nlZeroEnd() {
    this.nlZero = null;
    const T = this.nlZeroT; if (T && T.g.scene) { T.g.clear(); T.jp.setVisible(false); T.word.setVisible(false); }
    if (this.showSky) this.showSky.clear();
  }
  /** The screen's shards for the shatter: wedges between the cracks round the void's place on the screen, falling. */
  nlShards(Z) {
    const cam = this.match.worldCam, sx = (Z.px - cam.worldView.x) * cam.zoom, sy = (Z.py - cam.worldView.y) * cam.zoom, out = [];
    const angs = [0, 34, 71, 103, 140, 178, 212, 251, 288, 325].map((a) => a * RAD), rings = [0, 60, 150, 320, 760];
    for (let r = 0; r < rings.length - 1; r++) for (let k = 0; k < angs.length; k++) {
      const a0 = angs[k], a1 = angs[(k + 1) % angs.length] + (k === angs.length - 1 ? Math.PI * 2 : 0), r0 = rings[r], r1 = rings[r + 1];
      const pts = [[a0, r0], [a1, r0], [a1, r1], [a0, r1]].map(([a, rr]) => [sx + Math.cos(a) * rr, sy + Math.sin(a) * rr]);
      const mid = (a0 + a1) / 2, rr = (r0 + r1) / 2;
      out.push({ pts, cx: sx + Math.cos(mid) * rr, cy: sy + Math.sin(mid) * rr, vx: Math.cos(mid) * (1 + r), vy: Math.sin(mid) * (1 + r) - 1, spin: ((k * 7 + r * 3) % 9 - 4) * 0.01, a: 0 });
    }
    return out;
  }
  /** ZERO's look: the stopped world (a violet-black wash, him seen only in flashes during the storm), 零 and ZERO, the
   *  cracks spreading from the void's place on the screen, then the shatter. */
  drawZero(g, spr, D, L, Z) {
    const t = this.t, M = this.match, P = this.pal, k = Math.min(1, Math.max(0, (t - L.stopAt + 8) / 10)) * (t > L.frames - 14 ? (L.frames - t) / 14 : 1);
    const sky = skyLayer(this); sky.clear(); sky.fillStyle(0x0a0614, 0.88 * k); sky.fillRect(0, 0, 640, 360);
    if (t < L.clickAt) { D.fillStyle(0x140a24, 0.55 * k); D.fillRect(-1200, -900, 2400, 1800); }
    const away = t >= L.cutsAt && t < L.backAt;
    spr.setAlpha(away ? (t - Z.show < 3 ? 1 : 0.15) : 1);
    if (!this.nlZeroT || !this.nlZeroT.g.scene) {
      const gg = M.add.graphics().setDepth(43); M.addUI(gg);
      const jp = M.add.text(0, 0, '零', { fontFamily: JP_FONT, fontSize: '64px', color: '#ffffff', stroke: '#' + (P.mid >>> 0).toString(16).padStart(6, '0'), strokeThickness: 8 }).setOrigin(0.5).setDepth(44).setVisible(false);
      const word = M.add.text(0, 0, 'ZERO', { fontFamily: FONT, fontSize: '18px', color: '#ffffff', stroke: '#06040c', strokeThickness: 5 }).setOrigin(0.5).setDepth(44).setVisible(false);
      M.addUI(jp, word); this.nlZeroT = { g: gg, jp, word };
    }
    const T = this.nlZeroT, o = T.g; o.clear();
    const cam = M.worldCam, sx = (Z.px - cam.worldView.x) * cam.zoom, sy = (Z.py - cam.worldView.y) * cam.zoom;
    const showJp = t >= L.stopAt && t < L.cutsAt + 10;
    T.jp.setVisible(showJp).setPosition(320 + (t % 4 < 2 ? 1 : -1), 150).setAlpha(Math.min(1, (t - L.stopAt) / 6) * (t > L.cutsAt ? 1 - (t - L.cutsAt) / 10 : 1));
    T.word.setVisible(showJp).setPosition(320, 196).setAlpha(T.jp.alpha);
    if (showJp) { o.fillStyle(0x000000, 0.6 * T.jp.alpha); o.fillRect(0, 118, 640, 96); o.fillStyle(P.mid, 0.8 * T.jp.alpha); o.fillRect(0, 118, 640, 2); o.fillRect(0, 212, 640, 2); }
    if (t >= L.crackAt && t < L.clickAt) {                                                          // the cracks: out from the void, longer every frame
      const kk = (t - L.crackAt) / (L.clickAt - L.crackAt), angs = [0, 34, 71, 103, 140, 178, 212, 251, 288, 325];
      for (let i = 0; i < angs.length; i++) {
        const a = angs[i] * RAD, len = 760 * kk * (0.6 + 0.4 * ((i * 37) % 10) / 10);
        let px = sx, py = sy; const n = 6;
        for (let j = 1; j <= n; j++) {
          const q = j / n, jig = ((i * 13 + j * 7) % 9 - 4) * 3, qx = sx + Math.cos(a) * len * q - Math.sin(a) * jig, qy = sy + Math.sin(a) * len * q + Math.cos(a) * jig;
          o.lineStyle(3, P.mid, 0.5); o.lineBetween(px, py, qx, qy); o.lineStyle(1, 0xffffff, 0.95); o.lineBetween(px, py, qx, qy); px = qx; py = qy;
        }
        for (const rr of [60, 150, 320]) if (rr < 760 * kk) { o.lineStyle(1, 0xffffff, 0.6); o.beginPath(); o.arc(sx, sy, rr, a, a + 34 * RAD); o.strokePath(); }
      }
      o.lineStyle(0);
    }
    if (Z.shards) {                                                                                  // the shatter: the pieces fall away
      const kk = (t - L.clickAt) / (L.frames - L.clickAt);
      if (t - L.clickAt < 4) { o.fillStyle(0xffffff, 1 - (t - L.clickAt) / 4); o.fillRect(0, 0, 640, 360); }
      for (const s of Z.shards) {
        s.vy += 0.35; s.cx += s.vx; s.cy += s.vy; s.a += s.spin;
        const c = Math.cos(s.a), sn = Math.sin(s.a), ox = s.pts.reduce((q, p) => q + p[0], 0) / 4, oy = s.pts.reduce((q, p) => q + p[1], 0) / 4;
        const pts = s.pts.map(([x, y]) => ({ x: s.cx + (x - ox) * c - (y - oy) * sn, y: s.cy + (x - ox) * sn + (y - oy) * c }));
        o.fillStyle(0x1a1030, 0.55 * (1 - kk)); o.fillPoints(pts, true);
        o.lineStyle(1, 0xffffff, 0.8 * (1 - kk)); o.strokePoints(pts, true); o.lineStyle(0);
      }
    }
  }
}

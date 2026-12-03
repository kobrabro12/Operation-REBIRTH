// Fighter methods: NULL (def null.js) - the swordsman with no shadow. SEVER: every attack of his that lands leaves a
// glowing cut on the foe (`o.nlCuts[his slot]`, up to `sever.max`, fading `sever.fade` frames after the last; each
// makes his hits on them land harder). RAPID SLASHES (neutral), DASH STRIKE (side: a Sprite Fusion dash straight
// through them), VOID ASCENT (up: a rising crescent), NULL (down: he sheathes - CLICK - and every cut opens at once;
// five = ERASED) and his Limit ZERO (the world stops, a void opens, a storm of cuts, the screen cracks and shatters).
// Every slash, cut and flash is a pixel effect from src/fx/sfSlash.js in his blade's colour. Reached through the
// `def.show` hooks (fighterShow.js): nullSpecial / nullStep / nullTick / nullBonus / nullLanded / drawNull /
// drawNullHud / zeroLimit. Mixed into the Fighter class (Fighter.js) - `this` is he.
import { sfx } from '../audio/sfx.js';
import { FONT } from '../config.js';
import { burstHit, skyLayer, foesOf } from './showShot.js';
import movement, { hex } from '../fx/sfMovement.js';
import { neonSlash, neonCut, neonImpact, neonRise, neonRamp } from '../fx/sfSlash.js';
import { sfSpawn, sfActor } from '../fx/sfRunner.js';
import { magic } from '../fx/sfMagic.js';

const RAD = Math.PI / 180;
// which way each normal's slash sweeps (degrees, facing right: 0 = ahead, -90 = up, 90 = down)
const NL_ARCS = { fwd: [-110, 55], up: [160, 380], down: [-20, 200], back: [300, 130], spin: [0, 360] };
const NL_ARC_OF = { jab: 'fwd', ftilt: 'fwd', fsmash: 'fwd', fair: 'fwd', dashAttack: 'fwd', utilt: 'up', usmash: 'up', uair: 'up', dtilt: 'down', dsmash: 'down', dair: 'down', bair: 'back', nair: 'spin' };
// where each cut sits on a foe (from their middle, px) and which way it runs (degrees)
const CUT_SPOTS = [[-6, -10, 35], [7, 4, -40], [-4, 12, 60], [8, -16, 15], [0, 0, -70]];
// the Japanese for zero (the Limit's card): the pixel font has no CJK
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
    if (c.n >= S.max && was < S.max && !this.match.demo) { this.match.popText(o, 'SEVERED', '#' + (this.pal.accent ?? 0xc89aff).toString(16).padStart(6, '0')); sfx('limitready', 0.4, 1.6); }
  }
  /** Wipes his cuts off `o` (opened, faded or KO'd). */
  nlClear(o) { if (o.nlCuts) delete o.nlCuts[this.slot]; }

  // ------------------------------------------------------------------ specials
  /** His specials: RAPID SLASHES / DASH STRIKE / VOID ASCENT / NULL. */
  nullSpecial(c) {
    if (c.up) {
      if (this.usedUpB) return false;
      this.usedUpB = true; this.startAttack('upb'); return true;
    }
    if (c.down) { this.startAttack('downB'); sfx('shing', 0.3, 0.6); return true; }
    if (Math.abs(c.x) > 0.5) {
      if (!this.grounded && this.nlDashed) return false;
      if (!this.grounded) this.nlDashed = true;
      this.facing = Math.sign(c.x); this.startAttack('sideB'); return true;
    }
    this.startAttack('neutralB'); return true;
  }

  /** Every frame of one of his specials (false = st_attack goes on with the usual hits and the end). */
  nullStep(m) {
    const t = this.t, R = this.nlRamps(), M = this.match, F = this.facing;
    if (this.moveName === 'neutralB') {                                                      // RAPID SLASHES: an arc per beat, the last one big
      for (const h of m.hits) if (h.from === t + 1) {
        const big = h.dmg >= 6, cx = this.x + F * (big ? 26 : 24), cy = this.y - (big ? 34 : 28) - (t % 8 < 4 ? 6 : -4);
        const up = (t / 4) % 2 < 1;
        this.nlSlash(cx, cy, big ? 30 : 22, (F > 0 ? (up ? -120 : 120) : (up ? 300 : 60)), (F > 0 ? (up ? 40 : -40) : (up ? 140 : 220)), big ? R.blade : (up ? R.blade : R.pale), big ? 7 : 4, big ? 0.34 : 0.22);
        sfx('swing', 0.3, 1.5 + 0.06 * t / 4);
      }
      return false;
    }
    if (this.moveName === 'sideB') {                                                         // DASH STRIKE: the Sprite Fusion dash, intangible through it
      if (t === 1) {
        this.nlDash = { x0: this.x, y0: this.y };
        sfSpawn(M, movement({ kind: 'dash', actor: sfActor(this), facing: F, distance: m.dist, delay: m.dashAt / 60, time: m.dashFor / 60,
          grounded: () => this.grounded, colors: R.blade, seed: (this.age * 7) | 0 }), { x: this.x - 140, y: this.y - 90, w: 280, h: 110 });
        sfx('whoosh', 0.5, 0.7);
      }
      if (t >= m.dashAt && t < m.dashAt + m.dashFor) {
        this.vx = F * m.dist / m.dashFor; this.invincible = Math.max(this.invincible, 2);
        if (!this.grounded) this.vy = 0;
      }
      if (t === m.dashAt + m.dashFor) {
        this.vx = F * 2; const D = this.nlDash;
        if (D) { this.nlCut(D.x0, this.y - 26, this.x, this.y - 26, R.blade, 0.03); this.nlCut(D.x0, this.y - 34, this.x, this.y - 18, R.pale, 0.08); }
        sfx('shing', 0.6, 1.1);
      }
      return false;
    }
    if (this.moveName === 'upb') {                                                           // VOID ASCENT: up with the blade, then helpless
      if (t === m.riseAt) {
        this.vy = m.riseV; this.vx = F * m.drift; this.grounded = false; this.platform = null;
        const cx = this.x + F * 4, cy = this.y - 54;
        this.nlFx(neonRise({ x: this.x + F * 6, y: this.y, h: 110, w: 10, colors: R.blade, colors2: R.pale, seed: (this.age * 5) | 0 }), this.x, this.y - 110, this.x, this.y, 40);
        this.nlSlash(cx, cy, 34, F > 0 ? 40 : 140, F > 0 ? -210 : 390, R.blade, 7, 0.42);
        sfx('slash', 0.6, 0.9); M.shake(2, 5);
      }
      if (t >= m.frames) { this.setState(this.grounded ? 'idle' : 'helpless'); return true; }
      return false;
    }
    if (this.moveName === 'downB') {                                                         // NULL: the sheathe and the CLICK
      if (t === m.clickAt) this.nullClick(m);
      return false;
    }
    return false;
  }

  /** NULL's CLICK: every foe with his cuts on them - each cut opens (a line across them, one after another), then the
   *  hit: `per` x the count (and ERASED at five). Nobody cut: a small burst round him. */
  nullClick(m) {
    const M = this.match, R = this.nlRamps(), S = this.def.show.sever;
    sfx('clang', 0.7, 2.2);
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
          M.popText(o, 'ERASED', '#ffffff'); sfx('bighit', 0.9, 0.6); M.shake(10, 16); this.nlFlash = 10;
        } else sfx('slash', 0.5, 1.2);
      });
    }
  }

  // ------------------------------------------------------------------ hooks
  /** Every frame: the normals' slashes, his queue, the cuts fading, the dash refreshed on landing. */
  nullTick() {
    const M = this.match, S = this.def.show.sever, R = this.nlRamps();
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
    const key = hb.id && String(hb.id).startsWith('nl') ? String(hb.id) : (this.moveName || 'x') + ':' + (this.age - this.t);
    this.nlAddCut(t, (this.move && this.move.cuts) || 1, key);
    const c = t.center(); if (!this.match.demo) this.nlImpact(c.x, c.y, this.nlRamps().pale, 0.6);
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
    if (this.nlFlash > 0) { D.fillStyle(0xffffff, 0.05 * this.nlFlash); D.fillRect(-1200, -900, 2400, 1800); }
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

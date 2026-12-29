// Fighter methods for fighters made in Mason's character creator ("Marvin's workshop"): SIZZLE so far. Their defs come
// from workshopDef.js (`show: { kind: 'workshop' }`, every move `show: true`), so fighterShow.js hands this file the
// specials (workshopSpecial), every frame of their moves (workshopStep), every frame (workshopTick), hits
// (workshopBonus / workshopLanded), the drawing (drawWorkshop) and the Limit (`type: 'workshop'` -> workshopLimit).
// A workshop move is a timeline of BLOCKS (the data module's `moves[key].blocks`): `hit` blocks are the def's native
// hitboxes; this file plays the rest the way the workshop does - motions (dash, rise, dive, teleport, backstep, heal,
// guard) and effects that live on as objects in `this.wsFx` (charge, aura, trail, burst, shock, lightning, vortex, beam,
// projectile), drawn in the FLAME pack's fire (workshop/workshopFire.js), hurting through applyHit. Statuses (burn),
// the comeback trait and the `impact` stat are here too, and the taunts: each press plays the next of its taunts with
// its props (amps and a burning guitar, a dance floor, a throne, spotlights and judges, a disco and two backup dancers).
// Mixed into the Fighter class (Fighter.js) - `this` is the fighter.
import { sfx } from '../audio/sfx.js';
import { FONT } from '../config.js';
import { foesOf, skyLayer } from './showShot.js';
import { keypoints, LUNGE } from './workshop/workshopDef.js';
import { PX, Fire, embers, RR, OO, YY, VV, EM } from './workshop/workshopFire.js';

const MOTIONS = new Set(['dash', 'rise', 'teleport', 'dive', 'backstep', 'heal', 'guard']);
// Statuses: burn / poison tick `dmg`% every `every` frames for `time` frames; stun / freeze add hitstun; `cool` frames before the same foe can get another
const STATUS = { every: 20, time: 120, dmg: 1, stun: 30, cool: 200 };
// The taunts in the order each press plays them ('taunt' = its own main taunt), and how long each lasts comes from the data
const TAUNT_ORDER = ['taunt', 'shred', 'spin', 'throne', 'flex', 'crew'];
// Party colours for the taunt props (dance floor, cards, confetti)
const PARTY = [0xff3a8a, 0xffd24a, 0x7ff0c8, 0x6f8cff];
const INK = 0x120a26;

/** The workshop fighters' methods (attached to Fighter.prototype). */
export class FighterWorkshop {
  /** The workshop data module behind this fighter. */
  wsD() { return this.def.workshop; }

  /** The keypoints the body has right now (the current move's or Limit's frame; a standing pose otherwise). */
  wsKp() {
    const D = this.wsD(), key = this.state === 'attack' ? this.moveName : this.state === 'limit' ? 'limit' : null;
    const m = key && D.moves[key];
    if (m) { const A = D.moveAnims[key]; return keypoints(D, m, Math.floor(this.t / (A ? A[2] : 3))); }
    return this.wsRest || (this.wsRest = keypoints(D, D.moves.jab, 0));
  }

  /** A body spot in the world (the workshop's `spot`): 'front hand', 'back hand', 'hands', 'feet', 'head', 'chest', 'prop'. */
  wsSpot(from) {
    const k = this.wsKp(), av = (p, q) => [(p[0] + q[0]) / 2, (p[1] + q[1]) / 2], fr = k.lh[0] > k.rh[0];
    const p = from === 'prop' ? k.tip : from === 'feet' ? av(k.lf, k.rf) : from === 'head' ? k.hd : from === 'chest' ? k.ch
      : from === 'front hand' ? (fr ? k.lh : k.rh) : from === 'back hand' ? (fr ? k.rh : k.lh) : av(k.lh, k.rh);
    return [this.x + p[0] * this.facing, this.y + p[1]];
  }

  /** The limb doing the hitting right now as [joint, end] in the world (the workshop's Fire.limb). */
  wsLimb(from, dir) {
    const k = this.wsKp(), S = from === 'feet' ? [['k1', 'lf'], ['k2', 'rf']] : [['e1', 'lh'], ['e2', 'rh']];
    const v = (z) => (dir === 'u' ? -z[1] : dir === 'b' ? -z[0] : dir === 'd' ? z[1] * 0.5 + Math.abs(z[0]) : z[0]);
    const b = S.reduce((a, q) => (v(k[q[1]]) > v(k[a[1]]) ? q : a)), W = (p) => [this.x + p[0] * this.facing, this.y + p[1]];
    return [W(k[b[0]] || k.ch), W(k[b[1]])];
  }

  // ------------------------------------------------------------------ specials
  /** Which special a press starts: up / down / side (once per airtime) / neutral - all its own moves. */
  workshopSpecial(c) {
    if (c.up) { if (this.usedUpB) return false; this.usedUpB = true; this.startAttack('upb'); return true; }
    if (c.down) { this.startAttack('downB'); return true; }
    if (Math.abs(c.x) > 0.5) {
      if (this.wsSideUsed && !this.grounded) return false;
      this.facing = Math.sign(c.x); this.wsSideUsed = !this.grounded; this.startAttack('sideB'); return true;
    }
    this.startAttack('neutralB'); return true;
  }

  /** Every frame of one of its moves: fires the blocks due now; the up special ends helpless. */
  workshopStep(m) {
    const key = m.ws, D = this.wsD(), mv = key && D.moves[key];
    if (!mv) return false;
    for (const b of mv.blocks) if (b.t === this.t) this.wsFire(b, key, mv);
    if (key === 'downB' && this.grounded && this.t > 10 && !this.wsSlammed) {           // COMET KICK lands: a splash of fire
      this.wsSlammed = true; embers(this.match, this.x, this.y, 14, 3); this.match.shake(6, 8); sfx('bighit', 0.5, 0.9);
    }
    if (this.t <= 1) this.wsSlammed = false;
    if (key === 'upb' && this.t >= m.frames - 1) { this.setState(this.grounded ? 'idle' : 'helpless'); return true; }
    return false;
  }

  /** One block goes off: a hit's lunge and lick of fire, a motion, or an effect object. */
  wsFire(b, key, mv) {
    const M = this.match, F = this.facing, k = b.kind, up = key === 'upb', dir = this.wsDir(key);
    const dmg = (b.dmg || 0) * this.wsD().stats.power;
    if (k === 'hit') {
      if (LUNGE[key] && this.grounded) this.vx = LUNGE[key] * F;
      if (mv.blocks.filter((q) => q.kind === 'hit').length <= 2) {                         // (a flurry doesn't lick on every hit)
        this.wsFx.push({ T: 'lick', e: { size: 1 }, t: 0, life: 12, face: F, x: this.x + (dir === 'u' ? 0 : F * 30), y: this.y - (dir === 'u' ? 58 : dir === 'd' ? 8 : 30), dx: dir === 'u' || dir === 'd' ? 0 : F * 24 });
      }
      sfx('flame', 0.35, 1.1 + Math.random() * 0.3);
      return;
    }
    if (k === 'dash') {
      this.vx = 7.5 * F; if (!this.grounded) this.vy = Math.min(this.vy, -1);
      if (key === 'downB' && !this.grounded) this.vy = 6.5;
      embers(M, this.x, this.y - 6, 10, 2.4); sfx('whoosh', 0.5, 0.9);
    } else if (k === 'rise') {
      this.vy = -9.6 * Math.sqrt(this.wsD().stats.fall || 1); this.grounded = false; this.platform = null; sfx('flame', 0.6, 0.8);
    } else if (k === 'dive') { this.vy = 8; this.vx = 4 * F; }
    else if (k === 'backstep') { this.vx = -5 * F; this.vy = -3; this.grounded = false; this.platform = null; }
    else if (k === 'teleport') {
      M.puff(this.x, this.y - 26, OO, 14);
      if (up) { this.y -= 120; this.vy = -2; this.grounded = false; this.platform = null; } else this.x += 80 * F;
      M.puff(this.x, this.y - 26, OO, 14);
    } else if (k === 'heal') { this.percent = Math.max(0, this.percent - (b.amount || 0)); M.puff(this.x, this.y - 30, 0x8effa0, 12); }
    else if (k === 'guard') { this.wsGuard = b.len || 16; M.puff(this.x, this.y - 28, 0xffffff, 6); }
    if (MOTIONS.has(k)) return;
    const p = this.wsSpot(b.from), base = { e: b, t: 0, x: p[0], y: p[1], dmg, face: F, key, dir, st: mv.status, hit: new Set(), id: 'ws' + this.slot + ':' + this.attackId + ':' + b.t, pts: [] };
    if (k === 'charge' || k === 'aura' || k === 'trail') this.wsFx.push({ ...base, T: k, life: b.len || 16 });
    else if (k === 'beam') this.wsFx.push({ ...base, T: 'beam', life: 28 });
    else if (k === 'projectile') {
      const a = { forward: [5, 0], back: [-5, 0], up: [1, -5.2], down: [3, 4], around: [5, 0] }[b.dir] || [5, 0], ring = b.dir === 'around';
      for (const q of ring ? [0, 1, 2, 3, 4, 5] : [0]) { const r = q * Math.PI / 3; this.wsFx.push({ ...base, id: base.id + ':' + q, hit: new Set(), T: 'shot', life: 90, vx: ring ? Math.cos(r) * 4 : a[0] * F, vy: ring ? Math.sin(r) * 4 : a[1], dmg: ring ? dmg * 0.5 : dmg }); }
    } else if (k === 'burst') {
      const o = { ...base, T: 'burst', life: b.v === 'roar' ? 30 : b.v === 'flash' ? 14 : 20, x: p[0] + (b.dir === 'forward' ? 22 * F : 0) };
      if (b.v === 'roar') { o.x += 14 * F; this.wsFlash = 16; sfx('roar', 0.6, 1.3); } else if (b.v === 'flash') this.wsFlash = Math.max(this.wsFlash || 0, 6);
      embers(M, o.x, o.y, Math.round(14 * b.size), 4 * Math.sqrt(b.size)); M.shake(Math.min(12, 6 * b.size), 6); sfx('bighit', 0.45, 1.2);
      this.wsFx.push(o);
    } else if (k === 'shock') {
      M.shake(6, 6); sfx('rumble', 0.5, 1.2);
      const plat = this.platform, sides = b.dir === 'around' ? [-1, 1] : [b.dir === 'back' ? -F : F];
      for (const s of sides) this.wsFx.push({ ...base, id: base.id + ':' + s, hit: new Set(), T: 'shock', life: 34, x: this.x + 14 * s, y: this.grounded ? this.y : p[1], vx: 4.4 * s, plat });
    } else if (k === 'vortex') this.wsFx.push({ ...base, T: 'vortex', life: b.len || 44, x: this.x + (b.dir === 'around' ? 0 : 58 * F), y: this.y - 34 });
    else if (k === 'lightning') {
      this.wsFlash = Math.max(this.wsFlash || 0, 6); M.shake(6, 6); sfx('thunder', 0.5, 1.1);
      const fist = b.v === 'fist', floor = this.grounded ? this.y : (this.match.stage.platforms[0] || { y: 0 }).y;
      this.wsFx.push({ ...base, T: 'bolt', life: fist ? 34 : 24, x: this.x + (b.dir === 'down' || b.dir === 'around' ? 0 : 58 * F), y: fist ? floor : this.y, fist, fy: -330, floor });
    }
  }

  /** Which way a move reaches (f / b / u / d / a). */
  wsDir(key) { return { utilt: 'u', usmash: 'u', uair: 'u', upb: 'u', dsmash: 'd', dair: 'd', downB: 'd', nair: 'a', bair: 'b' }[key] || 'f'; }

  /** Hits every foe whose body overlaps the box once per effect object (`o.hit`); `d` overrides the angle / knockback. */
  wsArea(o, x, y, w, h, d = {}) {
    const M = this.match, kn = o.e.knock || 1;
    let any = false;
    for (const v of foesOf(this)) {
      if (o.hit.has(v) || v.isIntangible() || v.state === 'ledge') continue;
      const bw = (v.body ? v.body.w : 24) / 2, bh = v.body ? v.body.h : 52;
      if (!(x < v.x + bw && x + w > v.x - bw && y < v.y && y + h > v.y - bh)) continue;
      o.hit.add(v); any = true;
      const hit = { dmg: +o.dmg.toFixed(1), angle: d.ang ?? 40, base: d.base ?? 3 * kn, growth: d.gro ?? 4.6 * kn, wsSt: o.st };
      M.applyHit(v, { h: hit, owner: this, facing: d.face || Math.sign(v.x - o.x) || o.face, id: o.id, pillar: true, label: this.wsD().moves[o.key]?.name?.toUpperCase() }, o.x);
    }
    return any;
  }

  // ------------------------------------------------------------------ every frame
  /** Every frame: steps the effects and burns, picks the air and taunt clips, sheds embers. */
  workshopTick() {
    const M = this.match;
    if (!this.wsFx) this.wsFx = [];
    if (this.grounded) this.wsSideUsed = false;
    if (this.wsGuard > 0) { this.wsGuard--; if (this.state === 'attack') this.invincible = Math.max(this.invincible, 1); }
    if (this.wsFlash > 0) this.wsFlash--;
    const Q = this.wsImpactQ;                                              // the `impact` stat: heavier hit-stop on what it just hit
    if (Q) { this.wsImpactQ = null; if (Q.t.hitstop > 0) { Q.t.hitstop = Math.min(18, Math.max(2, Math.round(Q.t.hitstop * Q.imp))); if (Q.self && this.hitstop > 0) this.hitstop = Q.t.hitstop; } }
    // the flame pack never stands still: embers off him, fire kicked up running
    if (M.frame % 6 === 0) embers(M, this.x + (Math.random() - 0.5) * 28, this.y - 4 - Math.random() * 46, 1, 1);
    if (this.state === 'run' && Math.abs(this.vx) > 2.2 && this.grounded && M.frame % 3 === 0) {
      M.particles.push({ x: this.x - this.facing * (4 + Math.random() * 12), y: this.y - 1, vx: -this.vx * 0.1, vy: -0.6 - Math.random() * 1.6, life: 26, color: [YY, OO, RR, VV][Math.floor(Math.random() * 4)], grav: -0.02, size: 3 });
    }
    // in the air: his jump clip once from the take-off, then the falling loop
    const air = this.state === 'air' || this.state === 'helpless';
    if (air) {
      if (this.vy < 0 && !(this.wsJumpT >= 0 && this.wsUp)) this.wsJumpT = 0;
      this.wsUp = this.vy < 0;
      const key = this.vy < 0 || this.wsJumpT < 16 ? 'jump' : 'fall';
      this.animOverride = { state: this.state, key, t: key === 'jump' ? this.wsJumpT : M.frame };
      this.wsJumpT++;
    } else { this.wsJumpT = -1; this.wsUp = false; if (this.animOverride && (this.animOverride.key === 'jump' || this.animOverride.key === 'fall')) this.animOverride = null; }
    this.wsTauntTick();
    // the effects
    for (const o of this.wsFx) { o.t++; this.wsStepFx(o); }
    this.wsFx = this.wsFx.filter((o) => o.t < o.life && !o.gone);
    if (!this.alive || this.state === 'hitstun' || this.state === 'grabbed') this.wsFx = this.wsFx.filter((o) => !['charge', 'aura', 'trail'].includes(o.T));
    // burns on whoever it set alight
    for (const v of M.fighters) {
      const B = v.wsBurn; if (!B || B.by !== this) continue;
      if (!v.alive || v.state === 'respawn') { v.wsBurn = null; continue; }
      B.left--;
      if (B.left % STATUS.every === 0) { if (M.mode === 'stamina') v.hp -= STATUS.dmg; else v.percent = Math.min(999, v.percent + STATUS.dmg); }
      if (M.frame % 4 === 0) embers(M, v.x + (Math.random() - 0.5) * 16, v.y - 26, 1, 1.4);
      if (B.left <= 0) v.wsBurn = null;
    }
  }

  /** One effect object's frame (the workshop's game.js step + flame.js step). */
  wsStepFx(o) {
    const M = this.match, e = o.e, z = e.size || 1, F = o.face, R = Math.random;
    if (o.T === 'lick' || o.T === 'spark') return;
    if (o.T === 'charge') {
      [o.x, o.y] = this.wsSpot(e.from);
      const a = R() * 6.28, r = (24 + R() * 24) * z;
      M.particles.push({ x: o.x + Math.cos(a) * r, y: o.y + Math.sin(a) * r, vx: -Math.cos(a) * r / 12 - Math.sin(a) * 2, vy: -Math.sin(a) * r / 12 + Math.cos(a) * 2, life: 12, color: [VV, YY, OO][Math.floor(R() * 3)], size: 3 });
      if (z > 1.2) M.shake(3 * o.t / o.life, 2);
      if (o.t % 8 === 1) sfx('flame', 0.25, 0.7 + o.t / o.life);
      return;
    }
    if (o.T === 'aura') { embers(M, this.x + (R() - 0.5) * 40, this.y - R() * 40, 1, 1.2); return; }
    if (o.T === 'trail') {
      if (e.v === 'comet') {
        [o.x, o.y] = this.wsSpot(e.from);
        if (o.key === 'downB') { this.vx = 6.4 * this.facing; if (!this.grounded) this.vy = Math.max(this.vy, 4); }
        o.pts.push([o.x, o.y]); if (o.pts.length > 9) o.pts.shift();
        embers(M, o.x - F * 8, o.y, 2, 1.4);
        if (this.grounded && o.t % 2) this.wsFx.push({ T: 'lick', e: { size: 0.6 }, t: 0, life: 16, face: F, x: this.x - F * 10, y: this.y, dx: 0 });
        return;
      }
      const [j, h] = this.wsLimb(e.from, o.dir), L = Math.hypot(h[0] - j[0], h[1] - j[1]) || 1, x = 9 * z;
      o.a = Math.atan2(h[1] - j[1], h[0] - j[0]); o.j = j; o.h = [h[0] + (h[0] - j[0]) / L * x, h[1] + (h[1] - j[1]) / L * x];
      const l = o.pts[o.pts.length - 1];
      if (!l || Math.hypot(l[0] - o.h[0], l[1] - o.h[1]) > 1) o.pts.push([o.h[0], o.h[1], j[0], j[1], o.t]);
      o.pts = o.pts.filter((p) => o.t - p[4] < 8);
      if (o.t % 2) embers(M, o.h[0], o.h[1], 1, 1);
      return;
    }
    if (o.T === 'beam') {
      [o.x, o.y] = this.wsSpot(e.from);
      const len = Math.min(260, o.t * 26), w = 9 * z; o.len = len; o.w = w * (o.t > 22 ? (28 - o.t) / 6 : 1);
      const B = e.dir === 'up' ? [o.x - w, o.y - len, w * 2, len] : e.dir === 'down' ? [o.x - w, o.y, w * 2, len] : [F * (e.dir === 'back' ? -1 : 1) > 0 ? o.x : o.x - len, o.y - w, len, w * 2];
      M.shake(1.6 * z, 2);
      if (o.t % 6 === 0) { const fin = o.t >= 24, dm = o.dmg; o.hit.clear(); o.id += 'b'; o.dmg = fin ? dm * 0.55 : dm * 0.16; this.wsArea(o, ...B, fin ? { face: F, ang: e.dir === 'up' ? 88 : 38 } : { face: F, base: 1.1, gro: 0, ang: 15 }); o.dmg = dm; }
      return;
    }
    if (o.T === 'shot') {
      o.x += o.vx; o.y += o.vy; embers(M, o.x, o.y, 1, 0.5);
      const r = 7 * z, P = M.stage.platforms[0];
      if (this.wsArea(o, o.x - r, o.y - r, r * 2, r * 2) || (P && o.y > P.y && o.x > P.x1 && o.x < P.x2)) { o.gone = true; embers(M, o.x, o.y, 16, 3); }
      return;
    }
    if (o.T === 'burst') {
      if (e.v === 'roar') {
        if (o.t < 12) this.wsArea(o, F > 0 ? o.x - 24 : o.x - 74, o.y - 44, 98, 80, { face: F, ang: 36 });
        if (o.t % 2) embers(M, o.x + F * R() * 90, o.y + (R() - 0.5) * 60, 3, 3);
        return;
      }
      const r = 34 * z; if (o.t < 9) this.wsArea(o, o.x - r, o.y - r, r * 2, r * 2, { ang: 55 });
      return;
    }
    if (o.T === 'shock') {
      o.x += o.vx;
      const P = o.plat; if (P && (o.x < P.x1 - 6 || o.x > P.x2 + 6)) { o.gone = true; return; }
      const h = 22 * z; if (o.t % 2) embers(M, o.x + (R() - 0.5) * 12, o.y - R() * h, 1, 0.8);
      this.wsArea(o, o.x - 9 * z, o.y - h, 18 * z, h, { ang: 74 });
      return;
    }
    if (o.T === 'bolt') {
      if (o.fist) {                                                     // WILDFIRE's giant burning fist from the sky
        o.fy = o.t < 10 ? -330 + (o.t / 9) ** 2 * 296 : -34;
        embers(M, o.x + (R() - 0.5) * 40, o.floor + o.fy - 40, 3, 2);
        if (o.t === 9) { M.shake(22, 18); this.wsFlash = 18; embers(M, o.x, o.floor - 10, 50, 7); o.hit.clear(); sfx('bighit', 1, 0.6); sfx('roar', 0.8, 0.8); }
        if (o.t >= 9 && o.t < 15) this.wsArea(o, o.x - 62, o.floor - 120, 124, 126, { ang: 62 });
        return;
      }
      if (o.t < 9) this.wsArea(o, o.x - 18, o.y - 150, 36, 150, { ang: 86 });
      embers(M, o.x + (R() - 0.5) * 16, o.y - R() * 110, 2, 1.6);
      return;
    }
    if (o.T === 'vortex') {                                           // pulls them in, then blows up
      const last = o.t >= o.life - 1, r = 26 * z;
      for (const v of foesOf(this)) {
        const dx = o.x - v.x, dy = o.y + 26 - v.y, d = Math.hypot(dx, dy);
        if (d < 170 && !v.isIntangible() && v.state !== 'shield' && v.state !== 'ledge') {
          v.x += dx / (d + 1) * Math.min(3.4, d * 0.1);
          if (d > 10) { v.vy = Math.max(-2.4, Math.min(2.4, dy * 0.05)); if (dy < -4) { v.grounded = false; v.platform = null; v.y -= 1; } }
        }
      }
      if (o.t % 4 === 0) { embers(M, o.x + (R() - 0.5) * 60, o.y + (R() - 0.5) * 40, 3, 2.6); M.shake(4, 4); }
      if (o.t % 6 === 0) sfx('flame', 0.35, 0.8 + R() * 0.4);
      if (last) {
        o.hit.clear(); o.id += 'x'; o.dmg *= 0.7; this.wsArea(o, o.x - r * 1.8, o.y - r * 1.8, r * 3.6, r * 3.6, { ang: 60 });
        M.shake(14, 10); this.wsFlash = 6; embers(M, o.x, o.y, 40, 6); sfx('bighit', 0.8, 0.8);
      }
    }
  }

  // ------------------------------------------------------------------ hits
  /** The comeback trait: hits land harder the more hurt it is (up to x1.5 at 130%). */
  workshopBonus() {
    if (!this.wsD().traits.includes('comeback')) return null;
    const pct = this.match.mode === 'stamina' ? 100 * (1 - Math.max(0, this.hp) / this.maxHp) : this.percent;
    return { dmg: 1 + Math.min(0.5, pct / 260), kb: 1 };
  }

  /** A hit landed: its status (burn...), the `impact` stat's heavier hit-stop and shake, a burst of fire on them. */
  workshopLanded(t, hb) {
    const M = this.match, h = hb.h || {}, D = this.wsD(), imp = D.stats.impact || 1;
    const st = h.wsSt || (hb.id === this.attackId && this.move && this.move.status);
    if (st && st !== 'none' && !(t.wsBurnCool > M.frame)) {
      t.wsBurnCool = M.frame + STATUS.cool;
      if (st === 'burn' || st === 'poison') { t.wsBurn = { by: this, left: STATUS.time }; M.popText(t, st === 'burn' ? 'BURNING!' : 'POISONED!', '#ff9a3a'); }
      else t.hitstun += STATUS.stun;
    }
    if (imp !== 1) { this.wsImpactQ = { t, imp, self: !hb.pillar && !hb.projectile }; M.shake(Math.min(14, (h.dmg || 4) * 0.4 * imp), 6); }   // (hit-stop is set after this: scaled next frame)
    const c = t.center ? t.center() : { x: t.x, y: t.y - 28 }, dmg = h.dmg || 4;
    this.wsFx.push({ T: 'spark', e: { size: Math.max(0.5, Math.min(1.8, dmg / 9)) }, t: 0, life: 14, face: this.facing, x: (this.x + c.x) / 2 + Math.sign(c.x - this.x) * 8, y: c.y });
    embers(M, c.x, c.y, Math.min(14, 4 + Math.floor(dmg)), 3);
    if (dmg > 13) this.wsFlash = Math.max(this.wsFlash || 0, 7);
  }

  // ------------------------------------------------------------------ the Limit
  /** Its Limit: the workshop timeline of the `limit` move (WILDFIRE for SIZZLE), invincible while it plays. */
  workshopLimit(L) {
    const D = this.wsD(), mv = D.moves.limit;
    if (this.t === 1) { this.wsFx = (this.wsFx || []).filter((o) => o.T === 'lick' || o.T === 'spark'); this.attackId = 'wsl' + this.slot + ':' + this.match.frame; sfx('limit', 0.8, 0.9); }
    this.invincible = Math.max(this.invincible, 2); this.vx *= 0.8; if (!this.grounded) this.vy = 0;
    for (const b of mv.blocks) if (b.t === this.t) this.wsFire(b, 'limit', mv);
    if (this.t >= L.frames) { this.wsFx = this.wsFx.filter((o) => o.T !== 'aura'); if (this.showSky) this.showSky.clear(); this.invincible = 20; this.setState(this.grounded ? 'idle' : 'air'); }
  }

  // ------------------------------------------------------------------ taunts
  /** The taunt: each press plays the next of its taunts (its clip, props and sounds) and ends when that clip does. */
  wsTauntTick() {
    const D = this.wsD();
    if (this.state !== 'taunt') { if (this.wsTaunt) { this.wsTaunt = null; if (this.animOverride && this.animOverride.state === 'taunt') this.animOverride = null; } return; }
    if (!this.wsTaunt) {
      const have = TAUNT_ORDER.filter((k) => k === 'taunt' || D.taunts[k]);
      this.wsTauntN = ((this.wsTauntN ?? -1) + 1) % have.length;
      const id = have[this.wsTauntN], key = id === 'taunt' ? 'taunt' : 't_' + id, A = D.moveAnims[key];
      this.wsTaunt = { id, key, len: id === 'taunt' ? A[1] * A[2] : D.taunts[id].frames };
      this.match.popText(this, (id === 'taunt' ? 'BRING THE HEAT' : D.taunts[id].name).toUpperCase(), '#ffc832');
    }
    const T = this.wsTaunt, t = this.t;
    this.animOverride = { state: 'taunt', key: T.key, t };
    this.wsTauntSound(T.id, t);
    if (t >= T.len) { this.wsTaunt = null; this.animOverride = null; this.setState('idle'); }
  }

  /** The sounds (and bursts) each taunt makes on its beats. */
  wsTauntSound(id, t) {
    const M = this.match, R = Math.random;
    if (id === 'taunt') { if (t === 40) { sfx('flame', 0.7, 0.8); M.shake(4, 6); } return; }
    if (id === 'shred') {
      if (t === 14) { sfx('bighit', 0.5, 0.6); M.shake(5, 6); }
      if (t > 24 && t < 186 && t % (t < 82 ? 7 : 5) === 0) {
        const N = [0, 3, 5, 7, 10, 12, 10, 7, 15, 12, 17, 15][Math.floor(t * 7 / 5) % 12] + (t > 124 ? 12 : 0);
        sfx('buzz', 0.18, 0.9 * 2 ** (N / 12));
        M.particles.push({ shape: 'note', x: this.x + this.facing * (-10 + R() * 36), y: this.y - 30 - R() * 14, vx: R() * 2 - 1, vy: -1 - R() * 1.2, life: 34, color: [OO, YY, 0xffffff][Math.floor(R() * 3)], grav: -0.01, drag: 0.97, size: 2 });
      }
      if (t === 197) { sfx('airhorn', 0.4, 0.7); sfx('bighit', 0.8, 0.7); M.shake(11, 10); this.wsFlash = 8; embers(M, this.x, this.y - 30, 30, 5); }
      if (t > 142 && t < 186 && t % 3 === 0) for (const s of [-1, 1]) M.particles.push({ x: this.x + s * 52, y: this.y, vx: 0, vy: -3 - R() * 2, life: 22, color: R() < 0.5 ? OO : 0xffffff, grav: 0.1, size: 3 });
    } else if (id === 'spin') {
      if (t > 20 && t < 146 && t % 12 === 0) sfx('taiko', 0.35, t % 24 ? 1.4 : 1);
      if (t > 20 && t < 146 && t % 24 === 12) sfx('clap', 0.3, 1.2);
      if (t > 20 && t < 146 && t % 3 === 0) M.particles.push({ x: this.x + (R() - 0.5) * 48, y: this.y - 2, vx: R() * 4 - 2, vy: -0.2 - R() * 0.8, life: 18, color: [0xcbbfe0, 0xffffff, OO][Math.floor(R() * 3)], size: 3 });
      if (t === 150) { M.shake(8, 8); sfx('ding', 0.5, 1.6); for (let i = 0; i < 20; i++) { const a = i / 20 * 6.28; M.particles.push({ x: this.x, y: this.y - 20, vx: Math.cos(a) * 3.4, vy: Math.sin(a) * 3.4, life: 22, color: i % 2 ? 0xffffff : OO, size: 3 }); } }
    } else if (id === 'throne') {
      if (t === 8) { sfx('bighit', 0.5, 0.6); M.shake(6, 6); }
      if (t === 22) sfx('ding', 0.4, 1.0);
      if (t === 44) { sfx('ding', 0.4, 1.5); for (let i = 0; i < 16; i++) M.particles.push({ x: this.x + (R() - 0.5) * 28, y: this.y - 62, vx: (R() - 0.5) * 2.8, vy: -1.6 + R() * 2.2, life: 26, color: 0xffd24a, grav: 0.04, size: 2 }); }
      if (t > 92 && t < 128 && t % 12 === 0) sfx('steam', 0.2, 1.4);
    } else if (id === 'flex') {
      if ([26, 74, 126].includes(t)) { M.shake(7, 6); this.wsFlash = 5; sfx('bighit', 0.5, 0.8); const [x, y] = this.wsSpot('chest'); for (let i = 0; i < 18; i++) { const a = i / 18 * 6.28; M.particles.push({ x, y, vx: Math.cos(a) * 3.6, vy: Math.sin(a) * 3.6, life: 20, color: i % 2 ? 0xffffff : 0xffd24a, size: 3 }); } }
      if ([140, 148, 156].includes(t)) sfx('ding', 0.45, 1.3 + (t - 140) / 16);
      if (t === 156) sfx('roar', 0.4, 1.4);
    } else if (id === 'crew') {
      if (t > 10 && t < 200) { const b = (t - 12) % 14; if (b === 0) sfx('taiko', 0.35, [1, 1, 1.33, 1.5][((t - 12) / 14) % 4]); if (b === 7) sfx('clap', 0.25, 1.4); }
      if (t === 180) { sfx('airhorn', 0.35, 1); for (let i = 0; i < 44; i++) M.particles.push({ x: this.x + (R() - 0.5) * 180, y: this.y - 80 - R() * 70, vx: (R() - 0.5) * 1.2, vy: 0.4 + R() * 1.2, life: 50, color: PARTY[Math.floor(R() * 4)], grav: 0.01, size: 3 }); }
    }
  }

  // ------------------------------------------------------------------ drawing
  /** Everything round the fighter: the effects (behind and in front), the taunt props, the white flashes. */
  drawWorkshop(g, spr) {
    const T = this.match.frame, back = this.fxBack, M = this.match;
    if (this.state === 'limit') spr.y = Math.round(this.y);                   // (the game lifts a Limit's sprite: his clip stands on its own)
    if (this.wsCopies) for (const c of this.wsCopies) c.setVisible(false);
    if (!this.wsFx) return;
    // the floor burns under him
    if (this.grounded && this.alive) {
      PX.a = 0.8;
      for (let i = 0; i < 9; i++) { const x = this.x + (i - 4) * 5 + Math.sin(T * 0.3 + i * 2) * 2, h = 3 + 4 * Math.abs(Math.sin(T * 0.37 + i * 1.3)); PX.rect(back, x, this.y + 1 - h, 3, h, i % 2 ? OO : RR); PX.rect(back, x + 1, this.y + 1 - h * 0.5, 1, h * 0.5, YY); }
      PX.a = 1;
    }
    let sky = null;
    for (const o of this.wsFx) {
      if (o.T === 'aura') { if (o.e.v === 'inferno') sky = o; this.wsDrawAura(back, o, T); }
      else this.wsDrawFx(g, o, T);
    }
    if (sky) this.wsDrawInferno(sky, T); else if (this.showSky && this.wsSkyOn) { this.showSky.clear(); this.wsSkyOn = false; }
    if (!(this.state === 'taunt' && this.wsTaunt && this.wsTaunt.id === 'spin')) this.wsWord(null);
    if (this.state === 'taunt' && this.wsTaunt) this.wsDrawTaunt(g, back, this.wsTaunt.id, this.t, T);
    if (this.wsFlash > 0) {                                                   // a white flash over the world
      const cam = M.worldCam || M.cameras.main, v = cam.worldView;
      g.fillStyle(0xfff6cf, Math.min(0.5, this.wsFlash / 30)); g.fillRect(v.x - 20, v.y - 20, v.width + 40, v.height + 40);
    }
  }

  /** An aura behind him: five tongues at his feet (rage) - or the ring of fire round him while the screen burns (inferno). */
  wsDrawAura(g, o, T) {
    const k = Math.min(1, o.t / 10, (o.life - o.t) / 10), z = o.e.size || 1;
    if (o.e.v === 'inferno') {
      PX.a = k;
      for (let i = 0; i < 12; i++) { const a = i / 12 * 6.283 + T * 0.02, r = 74 + 8 * Math.sin(T * 0.2 + i * 2); Fire.tongue(g, this.x + Math.cos(a) * r, this.y - 30 + Math.sin(a) * r * 0.8, 6, 20, 0, i, T); }
      PX.a = 1; return;
    }
    for (let i = 0; i < 5; i++) Fire.tongue(g, this.x + (i - 2) * 9 * z, this.y + 2, 9 * z, (70 - Math.abs(i - 2) * 16) * z * k, 0, i * 1.3, T);
  }

  /** WILDFIRE's burning sky: the screen goes dark red and a wall of fire licks up from the bottom (screen space). */
  wsDrawInferno(o, T) {
    const s = skyLayer(this), k = Math.min(1, o.t / 10, (o.life - o.t) / 10); this.wsSkyOn = true;
    s.clear(); s.fillStyle(0x1c0406, 0.74 * k); s.fillRect(0, 0, 640, 360);
    for (const [y, h, w, a, n] of [[370, 150, 26, 0.35, 17], [374, 96, 20, 0.6, 21]]) {
      PX.a = a * k;
      for (let i = 0; i < n; i++) Fire.tongue(s, i * 640 / (n - 1), y, w, h * (0.7 + 0.3 * Math.sin(i * 2.7)), Math.sin(T * 0.05 + i) * 20, i * 1.7, T * 0.7);
    }
    PX.a = 1;
  }

  /** One effect object, in front of him (flame.js draw). */
  wsDrawFx(g, o, T) {
    const e = o.e, z = e.size || 1, u = o.t / o.life, F = o.face;
    if (o.T === 'lick') { const k = 1 - u; Fire.tongue(g, o.x + (o.dx || 0) * u, o.y, 7 * z * k + 1, 24 * z * k, o.dx || 0, o.x, T); return; }
    if (o.T === 'spark') {
      const r = 24 * z * (u < 0.3 ? 0.5 + u * 2 : 1.1 - u * 0.6); if (u > 0.7 && T % 2) return;
      PX.star(g, o.x, o.y, r + 2, 10, o.x, EM, 0.5, 0.3); PX.star(g, o.x, o.y, r, 10, o.x, u < 0.2 ? VV : RR, 0.5, 0.3);
      PX.star(g, o.x, o.y, r * 0.74, 10, o.x, OO, 0.5, 0.3); PX.star(g, o.x, o.y, r * 0.46, 8, o.x, YY, 0.5); PX.disc(g, o.x, o.y, r * 0.16, VV); return;
    }
    if (o.T === 'charge') {
      const r = (4 + 10 * u) * z;
      PX.star(g, o.x, o.y, r * 1.7, 9, T * 0.3, RR, 0.62); PX.star(g, o.x, o.y, r * 1.35, 9, -T * 0.35, OO, 0.62); PX.star(g, o.x, o.y, r * 0.95, 8, T * 0.4, YY, 0.65);
      PX.disc(g, o.x, o.y, r * 0.5, VV); PX.ring(g, o.x, o.y, r * 2 + (1 - (o.t % 9) / 9) * 26 * z, 16, OO, 3, T * 0.1); return;
    }
    if (o.T === 'trail') {
      if (e.v === 'comet') {
        const n = o.pts.length; if (n < 2) return;
        const a = o.pts[0], b = o.pts[n - 1], bx = b[0] + F * 6, L = Math.max(34 * z, Math.hypot(a[0] - b[0], a[1] - b[1])), dx = a[0] - b[0] || -F, dy = a[1] - b[1], q = Math.hypot(dx, dy) || 1;
        Fire.jet(g, bx + dx / q * L * 1.15, b[1] + dy / q * L * 1.15, bx + F * 8, b[1], 15 * z, 1, T);
        if (e.from === 'chest') PX.disc(g, bx + F * 6, b[1], 5 * z, VV);
        return;
      }
      if (!o.h) return;
      const P = o.pts;
      for (let i = 1; i < P.length; i++) {                                   // the swept arc of fire behind the limb
        const a = P[i - 1], b = P[i], age = (o.t - b[4]) / 8, a0 = Math.atan2(a[1] - a[3], a[0] - a[2]);
        let d = Math.atan2(b[1] - b[3], b[0] - b[2]) - a0; d = Math.atan2(Math.sin(d), Math.cos(d));
        const r0 = Math.hypot(a[0] - a[2], a[1] - a[3]), r1 = Math.hypot(b[0] - b[2], b[1] - b[3]), n = Math.max(1, Math.ceil(Math.abs(d) / 0.3));
        const at = (s, m) => { const w = a0 + d * s, r = (r0 + (r1 - r0) * s) * m; return [a[2] + (b[2] - a[2]) * s + Math.cos(w) * r, a[3] + (b[3] - a[3]) * s + Math.sin(w) * r - age * 5]; };
        PX.a = 0.9 * (1 - age * 0.8);
        for (let s = 0; s < n; s++) for (const [m0, m1, c] of [[0.1 + age * 0.4, 1.22 + 0.14 * Math.sin(T + s * 2 + i), RR], [0.35 + age * 0.35, 1.1, OO], [0.62 + age * 0.3, 1.02, YY]]) {
          if (m0 >= m1) continue;
          PX.poly(g, [at(s / n, m0), at(s / n, m1), at((s + 1) / n, m1), at((s + 1) / n, m0)], c);
        }
      }
      PX.a = 1;
      Fire.jet(g, o.j[0], o.j[1], o.h[0], o.h[1], 6 * Math.sqrt(z) + 2 * z, 3, T);
      const r = 6.5 * z;
      for (let i = 0; i < 3; i++) Fire.tongue(g, o.h[0] - Math.cos(o.a) * r * 0.6 + (i - 1) * r * 0.7, o.h[1] - r * 0.4, r * 0.5, r * 2.2, -Math.cos(o.a) * r * 1.4, i, T);
      (e.from === 'feet' ? Fire.foot : Fire.fist)(g, o.h[0], o.h[1], r, o.a);
      return;
    }
    if (o.T === 'burst') {
      if (e.v === 'roar') {                                                   // SUPERNOVA FIST: a fan of jets and a giant fist
        const L = 110 * Math.min(1, 0.35 + o.t * 0.11), k = u > 0.5 ? 1 - (u - 0.5) * 2 : 1;
        for (let i = 0; i < 7; i++) { const a = (i - 3) * 0.24, q = L * (1 - Math.abs(i - 3) * 0.1) * (0.9 + 0.15 * Math.sin(T * 0.7 + i * 2)); Fire.jet(g, o.x + F * Math.cos(a) * q, o.y + Math.sin(a) * q, o.x - F * 6, o.y, 17 * k + 1, i, T); }
        if (k > 0.3) Fire.fist(g, o.x + F * L * 0.62, o.y, 24 * k, F > 0 ? 0 : Math.PI);
        if (o.t < 5) PX.disc(g, o.x + F * 24, o.y, 54, VV);
        PX.ring(g, o.x, o.y, o.t * 6, 36, YY, 4); PX.lines(g, o.x, o.y, 50 + o.t * 3, 96 + o.t * 4, 18, VV, T * 0.05, 3); return;
      }
      if (e.v === 'flash') {
        const r = 40 * z * (1 - u * 0.5);
        PX.star(g, o.x, o.y, r * 1.5, 4, 0.785, VV, 0.12); PX.star(g, o.x, o.y, r * 1.8, 4, 0, YY, 0.1); PX.star(g, o.x, o.y, r * 0.8, 9, T * 0.2, OO, 0.55);
        PX.disc(g, o.x, o.y, r * 0.36, VV); PX.ring(g, o.x, o.y, r * (1 + u), 24, VV, 3); return;
      }
      const r = 36 * z * Math.min(1, Math.sqrt(u) * 1.6), k = 1 - Math.max(0, u - 0.4) * 1.5;
      for (const [m, c, n] of [[1.08, RR, 11], [0.88, OO, 10], [0.6, YY, 9], [0.32, VV, 8]]) PX.star(g, o.x, o.y - o.t * 0.8, Math.max(1, r * m * k), n, T * 0.09 * (n % 2 ? 1 : -1), c, 0.7);
      for (let i = 0; i < 6; i++) { const a = i * 1.047 + u; Fire.tongue(g, o.x + Math.cos(a) * r * 0.8, o.y + Math.sin(a) * r * 0.7, 5 * z * k, 18 * z * k, Math.cos(a) * 8, i, T); }
      PX.ring(g, o.x, o.y, r * (1 + u * 0.8), 24, u < 0.5 ? VV : OO, 3); return;
    }
    if (o.T === 'shock') {
      const d = Math.sign(o.vx), k = Math.min(1, o.t / 4, (o.life - o.t) / 7);
      for (let i = 4; i >= 0; i--) Fire.tongue(g, o.x - d * i * 12 * z, o.y + 1, (9 - i) * z * k + 1, (46 - i * 8) * z * k, d * 12, i * 1.4, T); return;
    }
    if (o.T === 'bolt') {
      if (o.fist) {
        const y = o.floor + o.fy, k = o.t > 20 ? Math.max(0, 1 - (o.t - 20) / 14) : 1;
        if (o.t < 10) { PX.a = 0.35; PX.rect(g, o.x - 60, o.floor - 3, 120, 5, RR); }
        PX.a = k;
        Fire.jet(g, o.x - F * 30, y - 230, o.x, y - 10, 50, 2, T);
        for (let i = 0; i < 5; i++) Fire.tongue(g, o.x + (i - 2) * 24, y - 20, 16, 80, 0, i, T);
        Fire.fist(g, o.x, y, 42, Math.PI / 2);
        PX.a = 1;
        if (o.t >= 9) {
          const q = (o.t - 9) * 9;
          PX.ring(g, o.x, o.floor - 4, q, 44, VV, 5, 0, 0.22); PX.ring(g, o.x, o.floor - 30, q * 1.2, 40, OO, 4, T * 0.02);
          if (o.t < 14) PX.star(g, o.x, o.floor - 20, 110 - (o.t - 9) * 8, 12, T, VV, 0.5, 0.3);
        }
        return;
      }
      const w = 13 * z * Math.min(1, o.t / 3) * (1 - u * u);
      for (let i = 0; i < 3; i++) Fire.tongue(g, o.x + (i - 1) * 7, o.y + 2, w * (i === 1 ? 1.2 : 0.8), (i === 1 ? 170 : 110) * (1 - u * 0.6), 0, i * 2, T); return;
    }
    if (o.T === 'beam') { if (!o.len) return; const up = e.dir === 'up', dn = e.dir === 'down', dx = (e.dir === 'back' ? -1 : 1) * F; Fire.jet(g, up || dn ? o.x : o.x + dx * o.len, up ? o.y - o.len : dn ? o.y + o.len : o.y, o.x, o.y, Math.max(1, o.w), 2, T); return; }
    if (o.T === 'shot') { Fire.jet(g, o.x - o.vx * 4, o.y - o.vy * 4, o.x, o.y, 7 * z, 1, T); PX.disc(g, o.x, o.y, 4 * z, VV); return; }
    if (o.T === 'vortex') {                                                   // five burning copies of him, all swinging at once
      const C = this.wsCopyPool(5);
      for (let i = 0; i < 5; i++) {
        const ph = T * 0.06 + i * 1.257, x = o.x + Math.cos(ph) * 46, y = this.y - 6 + Math.sin(ph * 1.7) * 26 - 8, fc = x < o.x ? 1 : -1;
        this.wsShowCopy(C[i], x, y, fc, OO, 0.5);
        Fire.jet(g, x, y - 32, x + fc * 32, y - 32 + Math.sin(T * 0.9 + i * 2) * 12, 6, i, T);
        Fire.fist(g, x + fc * (28 + 8 * Math.sin(T * 1.1 + i * 2)), y - 32 + Math.sin(T * 0.9 + i * 2) * 12, 7, fc > 0 ? 0 : Math.PI);
      }
      if (T % 4 < 2) PX.star(g, o.x + (Math.random() - 0.5) * 48, o.y + (Math.random() - 0.5) * 44, 12 + Math.random() * 12, 8, Math.random() * 3, [VV, YY, OO][T % 3], 0.45);
    }
  }

  /** n flat-coloured copies of his sprite (vortex clones, backup dancers), made on first use. */
  wsCopyPool(n) {
    if (!this.wsCopies) this.wsCopies = [];
    while (this.wsCopies.length < n) { const s = this.match.add.sprite(0, 0, this.sprite.texture.key).setVisible(false); this.match.addWorld(s); this.wsCopies.push(s); }
    return this.wsCopies;
  }

  /** Shows one copy of his current frame at (x, y), facing `face`, filled with colour c. */
  wsShowCopy(s, x, y, face, c, a) {
    const spr = this.sprite;
    s.setTexture(spr.texture.key, spr.frame.name).setOrigin(spr.originX, spr.originY).setPosition(Math.round(x), Math.round(y));
    s.setFlipX(face < 0).setTint(c).setTintMode(Phaser.TintModes.FILL); s.setAlpha(a).setDepth(spr.depth).setVisible(true);
  }

  /** The props of each taunt (taunts.js under / over): amps and a burning guitar, a dance floor, a throne... */
  wsDrawTaunt(g, back, id, t, T) {
    const F = this.facing, x0 = this.x, y0 = this.y;
    if (id === 'taunt') {                                                      // BRING THE HEAT: a ring of fire bursts off him
      const u = t / 96; if (u > 0.4 && u < 0.8) { const r = (u - 0.4) * 300; PX.ring(g, x0, y0 - 30, r, 30, u < 0.56 ? VV : OO, 3, T * 0.05); for (let i = 0; i < 8; i++) { const a = i / 8 * 6.283; Fire.tongue(g, x0 + Math.cos(a) * r * 0.7, y0 - 30 + Math.sin(a) * r * 0.5, 4, 14, 0, i, T); } }
      return;
    }
    if (id === 'shred') {                                                      // SHRED SOLO: two amp stacks rise, a burning guitar
      const k = Math.min(1, t / 14) * Math.min(1, (230 - t) / 12), b = t > 24 && t < 212 && T % 6 < 3 ? 1 : 0;
      if (k > 0.1) for (const s of [-1, 1]) for (let i = 0; i < 2; i++) {
        const x = x0 + s * 56 - 14, h = 26, y = y0 - h * (i + 1) * k;
        PX.rect(back, x - 1, y - 1, 30, h + 2, INK); PX.rect(back, x, y, 28, h, 0x2a2140); PX.rect(back, x, y, 28, 3, OO);
        PX.disc(back, x + 14, y + 14, 9 + b, INK); PX.disc(back, x + 14, y + 14, 6 + b, 0x5a4f7d); PX.disc(back, x + 14, y + 14, 2 + b, b ? 0xffffff : INK);
      }
      if (t > 18 && t < 214) {
        const kp = this.wsSpot('chest'), hx = kp[0] + 7 * F, hy = kp[1] + 13, nx = hx + F * 30, ny = hy - 14, L = Math.hypot(nx - hx, ny - hy), ux = (nx - hx) / L, uy = (ny - hy) / L;
        const P = (a, v) => [hx + ux * a - uy * v, hy + uy * a + ux * v];
        PX.poly(g, [P(-9, -7), P(2, -5), P(7, -7), P(6, 0), P(7, 7), P(1, 4), P(-10, 8), P(-6, 0)], INK);
        PX.poly(g, [P(-8, -5.4), P(1, -3.6), P(5.6, -5.4), P(4.6, 0), P(5.6, 5.4), P(1, 2.8), P(-8.6, 6.2), P(-5, 0)], OO);
        g.lineStyle(3, INK, 1); g.lineBetween(...P(4, 0), ...P(27, 0)); g.lineStyle(1, YY, 1); g.lineBetween(...P(4, 0), ...P(27, 0));
        PX.rect(g, P(28, 0)[0] - 2, P(28, 0)[1] - 2, 4, 4, VV);
        Fire.tongue(g, ...P(-2, -6), 3, 10, -F * 4, 1, T); Fire.tongue(g, ...P(14, -2), 2.5, 8, -F * 3, 2, T);
      }
      return;
    }
    if (id === 'spin') {                                                       // HEADSPIN: a cardboard floor, rings of wind, FREEZE!
      const k = Math.min(1, t / 10, (200 - t) / 10), w = 44;
      PX.a = Math.max(0, k); PX.rect(back, x0 - w - 1, y0 - 1, w * 2 + 2, 6, INK); PX.rect(back, x0 - w, y0, w * 2, 4, 0xc99a63);
      for (let i = 0; i < 6; i++) PX.rect(back, x0 - w + 6 + i * 14, y0 + 1, 8, 1, 0xa87b48);
      PX.a = 1;
      if (t > 46 && t < 142) for (let j = 0; j < 3; j++) PX.ring(g, x0, y0 - 20 - j * 16, 20 + j * 7, 12, j % 2 ? 0xffffff : OO, 2, T * (0.3 + j * 0.06), 0.26);
      if (t > 152 && t < 176) { const q = Math.min(1, (t - 152) / 5); PX.star(g, x0 + 34 * F, y0 - 62, 13 * q, 4, 0, 0xffffff, 0.22); this.wsWord('FREEZE!', x0, y0 - 84, T % 8 < 4 ? '#ffd24a' : '#ffffff'); } else this.wsWord(null);
      return;
    }
    if (id === 'throne') {                                                     // ROYAL BREAK: a throne rises under him, a crown, a cup
      const k = Math.min(1, t / 18) * Math.min(1, Math.max(0, (226 - t) / 14));
      if (k > 0.05) {
        const x = x0 - 8 * F, y = y0 + 58 * (1 - k), B = (a, b, w, h, c) => PX.rect(back, x + (F > 0 ? a : -a - w), y - b, w, h, c);
        B(-19, 78, 18, 78, INK); B(-17, 76, 14, 74, 0x6a2bd9); B(-17, 76, 4, 74, 0x3c1a7a);
        for (let q = 0; q < 3; q++) B(-10, 66 - q * 16, 3, 3, 0xffd24a);
        B(-21, 82, 22, 6, INK); B(-20, 81, 20, 4, 0xffd24a);
        const gx = x + (F > 0 ? -11 : 11); PX.disc(back, gx, y - 86, 5, INK); PX.disc(back, gx, y - 86, 4, 0xffd24a); PX.disc(back, gx, y - 86, 2, 0xff3a8a);
        B(-16, 15, 38, 15, INK); B(-14, 13, 34, 5, 0xffd24a); B(-14, 8, 34, 8, 0xc97a2b); B(-6, 28, 26, 4, INK); B(-6, 27, 25, 2, 0xffd24a);
      }
      if (t > 30 && t < 206) {
        const [hx, hy0] = this.wsSpot('head'), hy = hy0 - 20 - Math.max(0, 44 - t) * 6;
        PX.poly(g, [[hx - 9, hy + 4], [hx - 9, hy - 5], [hx - 5, hy - 1], [hx, hy - 8], [hx + 5, hy - 1], [hx + 9, hy - 5], [hx + 9, hy + 4]], INK);
        PX.poly(g, [[hx - 8, hy + 3], [hx - 8, hy - 3], [hx - 5, hy], [hx, hy - 6], [hx + 5, hy], [hx + 8, hy - 3], [hx + 8, hy + 3]], 0xffd24a);
        PX.rect(g, hx - 1, hy - 1, 2, 2, 0xff3a8a);
      }
      if (t > 60 && t < 200) { const [cx, cy] = this.wsSpot('front hand'); PX.rect(g, cx - 4, cy - 9, 9, 9, INK); PX.rect(g, cx - 3, cy - 8, 7, 7, 0xffffff); PX.rect(g, cx - 3, cy - 8, 7, 2, 0x7a4a2a); }
      return;
    }
    if (id === 'flex') {                                                       // FLEX SHOW: spotlights, then three judges hold up 10s
      const k = Math.min(1, t / 10, (210 - t) / 10), sw = Math.sin(T * 0.05) * 46;
      for (const [s, c] of [[-1, 0xff3a8a], [1, 0x6f8cff], [0, 0xfff7d6]]) {
        PX.a = (s ? 0.2 : 0.26) * Math.max(0, k); const tx = x0 + s * 86 + sw * 0.4 * (s ? 1 : 0);
        PX.poly(back, [[tx - 6, y0 - 230], [tx + 6, y0 - 230], [x0 + 34 - s * 8, y0 + 2], [x0 - 34 - s * 8, y0 + 2]], c);
      }
      PX.a = 1;
      [140, 148, 156].forEach((q, i) => {
        if (t < q || t > 200) return;
        const p = Math.min(1, (t - q) / 5), x = x0 + (i - 1) * 32, y = y0 - 84 - (i === 1 ? 6 : 0) - 8 * Math.sin(p * 3.14);
        PX.rect(g, x - 1, y + 9, 2, 12, 0xc99a63); PX.rect(g, x - 13 * p, y - 10, 26 * p, 20, INK); PX.rect(g, x - 12 * p, y - 9, 24 * p, 18, PARTY[[0, 1, 2][i]]);
        if (p === 1) this.wsDigits(g, x, y);
      });
      return;
    }
    if (id === 'crew') {                                                       // DANCE CREW: a light-up floor, a disco ball, two backup dancers
      const k = Math.max(0, Math.min(1, t / 10, (220 - t) / 12)), b = Math.floor(t / 14);
      for (let i = -4; i < 4; i++) {
        const c = PARTY[(i + b + 8) % 4], lit = (i + b) % 2 !== 0;
        PX.a = 0.9 * k; PX.rect(back, x0 + i * 24 + 1, y0 - 1, 22, 5, lit ? c : 0x2a1c3a);
        if (lit) { PX.a = 0.1 * k; PX.rect(back, x0 + i * 24 + 1, y0 - 90, 22, 90, c); }
      }
      PX.a = 1;
      if (t > 10) {
        const kk = Math.max(0, Math.min(1, (t - 10) / 14) * Math.min(1, (214 - t) / 12)), C = this.wsCopyPool(2);
        [-1, 1].forEach((s, i) => this.wsShowCopy(C[i], x0 + s * 46 * kk, y0, F * (s > 0 ? -1 : 1), 0x8a2a14, 0.92 * kk));
      }
      const by = y0 - 150 + 46 * Math.min(1, t / 16, (220 - t) / 12);
      PX.rect(g, x0, by - 90, 1, 80, 0x8f7fc0); PX.disc(g, x0, by, 12, INK); PX.disc(g, x0, by, 11, 0xb9c3d6);
      for (let i = -2; i <= 2; i++) for (let j = -2; j <= 2; j++) { if (i * i + j * j > 6) continue; PX.rect(g, x0 + i * 4 - 1, by + j * 4 - 1, 3, 3, (i * 3 + j * 5 + (T >> 2)) % 4 === 0 ? 0xffffff : (i + j + (T >> 3)) % 2 ? 0x8fa0c8 : 0xdfe8ff); }
    }
  }

  /** "10" drawn in blocky pixels at (x, y) (the judges' cards). */
  wsDigits(g, x, y) {
    const one = [[1, 0], [1, 1], [1, 2], [1, 3], [1, 4], [0, 1]], zero = [[0, 0], [1, 0], [2, 0], [0, 1], [2, 1], [0, 2], [2, 2], [0, 3], [2, 3], [0, 4], [1, 4], [2, 4]];
    for (const [a, b] of one) PX.rect(g, x - 6 + a * 2, y - 5 + b * 2, 2, 2, 0xffffff);
    for (const [a, b] of zero) PX.rect(g, x + 1 + a * 2, y - 5 + b * 2, 2, 2, 0xffffff);
  }

  /** A word over him in the game's pixel font (null hides it). */
  wsWord(text, x, y, color) {
    if (!text) { if (this.wsWordT) this.wsWordT.setVisible(false); return; }
    if (!this.wsWordT || !this.wsWordT.scene) { this.wsWordT = this.match.add.text(0, 0, '', { fontFamily: FONT, fontSize: '9px', color: '#ffffff', stroke: '#120a26', strokeThickness: 3 }).setOrigin(0.5); this.match.addWorld(this.wsWordT); }
    this.wsWordT.setText(text).setColor(color).setPosition(Math.round(x), Math.round(y)).setVisible(true).setDepth(this.sprite.depth + 1);
  }
}

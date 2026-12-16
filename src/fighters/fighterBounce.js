// BOUNCE's own code (def bounce.js, `show.kind: 'bounce'` - fighterShow.js forwards bounceSpecial / bounceStep /
// bounceTick / drawBounce here). Everything he makes is springy, and everything he makes is his to bounce off:
//   BOUNCY BALL (neutral) - an overarm throw of a rubber ball that keeps bouncing: off the floor, off his walls and
//              trampolines (each of those makes it hit harder), off whoever it hits. It pops after a few floor bounces.
//   SPRING WALL (side) - a springy wall pops up in front of him (shoving anyone in the way). In the air he WALL-JUMPS
//              off it (touch it moving toward it: a big rebound and a somersault, his jumps back); foes who touch it
//              are sprung away. One wall at a time; once per trip through the air.
//   LEDGE HOP (up) - a spring straight up (a headbutt on the way) and a LEDGE pops out beside him: a little block that
//              only he can grab, climb onto and stand on. Two ledges a trip through the air; they fade.
//   TRAMPOLINE (down) - stamps a trampoline under his feet (on the ground or in mid-air) and BOINGS off it at once.
//              Anyone who lands on one of his pads is bounced; he's bounced much higher, with a somersault, his jumps
//              and his up special back. Two pads at a time; one placed in the air per trip.
//   SEE YA! (Limit, `seeyaLimit`) - a side swipe with his fist on fire. If it catches someone he carries them up into
//              the sky, a giant box of spring walls goes up round them, the camera closes in on him - "SEE YA!" - and he
//              flings himself round the box, through them, 30 times (2% a hit), the last one launching them.
// He's light and floaty (def `float`) with two jumps in the air.
import { sfx } from '../audio/sfx.js';
import { spawnShot, foesOf } from './showShot.js';

// his colours: the template's - cyan head, green top, salmon / magenta arms, blue legs - and the springs' steel
const C = { cyan: 0x66becb, cyanD: 0x3f8e9c, green: 0x78a66c, salmon: 0xd77e7e, magenta: 0xa94277, blue: 0x5489b1, navy: 0x283584, ink: 0x000000,
  steel: 0xced4e2, steelD: 0x788096, white: 0xffffff, wood: 0xdea862, woodL: 0xf6ce8c, woodD: 0xa0683a, red: 0xe84848, redD: 0xa02634 };
// his things are drawn the way the template draws him: flat colours, a black outline, on his 2 px pixels
const R2 = (v) => Math.round(v / 2) * 2;
/** A box the template's way: a 2 px black outline round a flat fill, snapped to his 2 px pixels. */
function box(g, x, y, w, h, col, a) {
  x = R2(x); y = R2(y); w = Math.max(2, R2(w)); h = Math.max(2, R2(h));
  g.fillStyle(C.ink, a); g.fillRect(x - 2, y - 2, w + 4, h + 4);
  g.fillStyle(col, a); g.fillRect(x, y, w, h);
}
/** A steel coil spring between two points: a black zig-zag with steel over it, every other coil darker. */
function coil(g, x1, y1, x2, y2, r, a) {
  const L = Math.hypot(x2 - x1, y2 - y1); if (L < 2) return;
  const ux = (x2 - x1) / L, uy = (y2 - y1) / L, n = Math.max(2, Math.round(L / 5)), pts = [{ x: x1, y: y1 }];
  for (let i = 1; i <= n; i++) { const t = (i - 0.5) / n, sg = i % 2 ? 1 : -1; pts.push({ x: x1 + ux * L * t - uy * r * sg, y: y1 + uy * L * t + ux * r * sg }); }
  pts.push({ x: x2, y: y2 });
  g.lineStyle(5, C.ink, a); g.strokePoints(pts, false);
  for (let i = 0; i < pts.length - 1; i++) { g.lineStyle(2, i % 2 ? C.steelD : C.steel, a); g.lineBetween(pts[i].x, pts[i].y, pts[i + 1].x, pts[i + 1].y); }
  g.lineStyle(0);
}

/** BOUNCE's mechanics (methods attached to Fighter). */
export class FighterBounce {
  /** His things (made on first use): pads, the wall, ledges, and this trip through the air's counts. */
  bnS() { return this.bn || (this.bn = { pads: [], wall: null, ledges: [], airPad: false, airWall: false, airLedges: 0, flash: [] }); }
  /** His LEDGES, as platforms only he can grab (fighterLedge.js asks every fighter; everyone else has none). */
  bnLedges() { return this.bn ? this.bn.ledges : []; }

  // ------------------------------------------------------------------ specials
  /** His four specials. */
  bounceSpecial(c) {
    const S = this.bnS();
    if (c.up) {
      if (this.usedUpB) return false;
      this.usedUpB = true; this.startAttack('upb'); sfx('djump', 0.7, 0.8); return true;
    }
    if (c.down) {
      if (!this.grounded && S.airPad) return false;
      if (!this.grounded) S.airPad = true;
      this.startAttack('downB'); return true;
    }
    if (Math.abs(c.x) > 0.5) {
      if (!this.grounded && S.airWall) return false;
      if (!this.grounded) S.airWall = true;
      this.facing = Math.sign(c.x); this.startAttack('sideB'); return true;
    }
    this.startAttack('neutralB'); return true;
  }

  /** Every frame of one of his own moves (false = st_attack goes on with its hits and end). */
  bounceStep(m, c) {
    const t = this.t, n = this.moveName, S = this.bnS();
    if (n === 'neutralB') { if (!this.grounded) this.vy = Math.min(this.vy, 1); if (t === m.throwAt) this.bnBall(m); return false; }
    if (n === 'sideB') { if (!this.grounded) this.vy = Math.min(this.vy, 0.8); if (t === m.wallAt) this.bnWall(m); return false; }
    if (n === 'downB') {
      if (!this.grounded) this.vy = Math.min(this.vy, 0.5);
      if (t === m.padAt) {
        this.bnArea(this.x - m.stompW / 2, this.y - 40, this.x + m.stompW / 2, this.y + 6, m.stomp, 'bnstomp' + this.slot + ':' + this.attackId, 'TRAMPOLINE', this.facing);
        this.bnPad(m, this.x, this.y + (this.grounded ? -2 : 4), !this.grounded); this.bnBoing(this.def.moves.pad.selfV * m.launch); return true;
      }
      return false;
    }
    if (n === 'upb') {
      if (t === m.springAt) { this.vy = -m.riseV; this.vx = (c ? c.x : 0) * 2.4; this.grounded = false; this.platform = null; this.match.puff(this.x, this.y, C.white, 6); }
      if (t === m.ledgeAt && S.airLedges < m.ledges) this.bnLedge(m);
      if (t >= m.frames - 1) { this.setState('air'); return true; }                         // (not helpless: he can still grab his ledge)
      return false;
    }
    if (n === 'flip') {                                                                      // a rebound somersault: cancel it into anything once it's going
      if (c && t >= m.free && (c.pressed('attack') || c.pressed('special') || c.pressed('jump') || c.pressed('shield'))) { this.setState('air'); return true; }
      if (c) { const max = this.def.airSpeed; this.vx += Math.sign(c.x * max - this.vx) * Math.min(Math.abs(c.x * max - this.vx), this.def.airAccel); }
      return false;
    }
    return false;
  }

  // ------------------------------------------------------------------ the things he makes
  /** BOUNCY BALL: thrown forward (in the air, down and forward). It bounces off floors (losing a little each time),
   *  off his SPRING WALL and TRAMPOLINES (both send it off faster and add `boost` to its damage, up to `maxBoost`) and
   *  off whoever it hits (up and back - it can hit them again after its next bounce). Pops after `bounces` floor bounces. */
  bnBall(m) {
    const F = this.facing, M = this.match, me = this, B = m.ball, air = !this.grounded, S = this.bnS();
    const q = spawnShot(M, this, { name: 'BOUNCY BALL', x: this.x + F * 22, y: this.y - 50, vx: F * B.vx, vy: air ? B.airVy : B.vy, gravity: B.gravity, life: B.life,
      w: B.r * 2 + 4, h: B.r * 2 + 4, hit: { ...B.hit }, persist: true, solid: false,
      step: (q) => {
        const r = B.r, again = () => { q.hitId = 'bnball' + q.id + ':' + (++q.n); q.hitFoe = false; };
        const power = () => { q.boost = Math.min(B.maxBoost, (q.boost || 0) + B.boost); q.spec.hit = { ...B.hit, dmg: B.hit.dmg + q.boost, base: B.hit.base + q.boost * 0.15 }; q.glow = 12; };
        if (!q.hitFoe) for (const o of foesOf(me)) if (M.hits.has(q.hitId + ':' + o.slot)) {            // it hit someone: it bounces off them, up and back
          q.hitFoe = true; q.vy = -B.offFoe; q.vx = -q.vx * 0.55; sfx('djump', 0.5, 1.5); break;
        }
        for (const pad of S.pads) {                                                                   // off a trampoline: high and harder
          if (q.vy > 0 && Math.abs(q.x - pad.x) < pad.w / 2 + 2 && q.y + r <= pad.top + 2 && q.y + r + q.vy >= pad.top) {
            q.y = pad.top - r; q.vy = -B.padV; pad.squish = 1; power(); again(); sfx('djump', 0.7, 1.3); M.puff(q.x, pad.top, C.cyan, 4); return;
          }
        }
        const W = S.wall;
        if (W && q.y > W.y1 && q.y < W.y2 && Math.abs(q.x + q.vx - W.x) < r + 6 && Math.sign(W.x - q.x) === Math.sign(q.vx)) {   // off the spring wall: back, faster
          q.vx = -q.vx * B.wallBoost; W.wob = 1; power(); again(); sfx('djump', 0.7, 1.1); return;
        }
        const top = me.bnFloorAt(q.x, q.y + r - 1, q.y + r + q.vy + q.spec.gravity);
        if (top !== null && q.vy > 0) {                                                               // off the floor
          q.y = top - r; q.vy = -Math.max(B.minUp, Math.abs(q.vy) * B.floor); q.vx *= 0.94; q.bounces = (q.bounces || 0) + 1; again();
          sfx('land', 0.4, 1.6 + Math.random() * 0.2); q.squash = 6;
          if (q.bounces > B.bounces) { M.puff(q.x, q.y, 0xf4d04a, 8); sfx('menu', 0.5, 1.6); q.kill(); return false; }
        }
        if (q.glow > 0) q.glow--; if (q.squash > 0) q.squash--;
      },
      draw: (g, q) => me.bnDrawBall(g, q, B.r) });
    q.n = 0; q.hitId = 'bnball' + q.id + ':0';
    sfx('swing', 0.8, 1.1); sfx('whoosh', 0.5, 1.3);
  }
  /** The top of a stage floor / platform under x between y0 and y1 (or null). */
  bnFloorAt(x, y0, y1) {
    for (const p of this.match.stage.platforms) if (x > p.x1 + 6 && x < p.x2 - 6 && p.y >= y0 - 1 && p.y <= y1) return p.y;
    return null;
  }
  /** A TRAMPOLINE at (x, top): `hover` = in mid-air. Two at a time (the oldest goes). */
  bnPad(m, x, top, hover) {
    const S = this.bnS(), P = this.def.moves.pad;
    S.pads.push({ x, top, w: P.w, t: 0, life: P.life, squish: 0, hover, id: this.slot + ':' + this.match.frame });
    while (S.pads.length > P.max) S.pads.shift();
    sfx('menu', 0.5, 0.7); this.match.puff(x, top, C.cyan, 5);
  }
  /** SPRING WALL: pops up in front of him (one at a time), shoving whoever's where it comes up. */
  bnWall(m) {
    const S = this.bnS(), F = this.facing, x = this.x + F * m.dist;
    const y2 = this.grounded ? this.y + 6 : this.y + m.below;                              // (in the air it reaches down below him, so he can fall into it)
    S.wall = { x, y1: this.y - m.h, y2, t: 0, life: m.life, wob: 0, dir: F, hits: {} };
    this.bnArea(x - 10, this.y - m.h, x + 10, y2, { ...m.pop, angle: m.pop.angle }, 'bnwallpop' + this.slot + ':' + this.attackId, 'SPRING WALL', F);
    sfx('clang', 0.5, 1.4); sfx('djump', 0.6, 0.7); this.match.shake(3, 4);
  }
  /** LEDGE HOP's ledge: a small block beside him at hand height - only he can grab it or stand on it. */
  bnLedge(m) {
    const S = this.bnS(), F = this.facing, cx = this.x + F * m.ledgeOut, w = m.ledgeW, y = this.y - m.ledgeUp;
    S.ledges.push({ x1: cx - w / 2, x2: cx + w / 2, y, bottom: y + 10, solid: true, bn: true, t: 0, life: m.ledgeLife });
    S.airLedges++;
    while (S.ledges.length > m.maxLedges) this.bnDropLedge(S.ledges[0]);
    sfx('menu', 0.6, 1.3); this.match.puff(cx, y, C.green, 5);
  }
  /** Takes a ledge away (it faded or a newer one replaced it): if he hangs on it or stands on it, he falls. */
  bnDropLedge(L) {
    const S = this.bnS(); S.ledges = S.ledges.filter((q) => q !== L);
    if (this.ledge && this.ledge.p === L) this.letGoLedge(20);
    if (this.platform === L) { this.grounded = false; this.platform = null; if (['idle', 'run', 'land', 'taunt'].includes(this.state)) this.setState('air'); }
    this.match.puff((L.x1 + L.x2) / 2, L.y, C.green, 4);
  }
  /** BOING: he springs up off something at `v` - a somersault, his jumps and up special back. */
  bnBoing(v, vx = null) {
    this.vy = -v; if (vx !== null) this.vx = vx;
    this.grounded = false; this.platform = null; this.fastFalling = false;
    this.jumpsLeft = Math.max(this.jumpsLeft, this.def.airJumps || 1); this.usedUpB = false;
    if (this.state !== 'attack' || ['flip', 'downB'].includes(this.moveName)) this.startAttack('flip');   // (an aerial he's in the middle of carries on)
    sfx('djump', 0.8, 0.6 + Math.random() * 0.15); sfx('menu', 0.3, 0.6);
    this.match.popText(this, 'BOING!', '#66becb');
  }
  /** Hits every foe in the box (world coordinates) once per `id`, knocked `dir` (1 / -1). Returns how many it hit. */
  bnArea(x1, y1, x2, y2, h, id, label, dir) {
    const M = this.match; let n = 0;
    for (const o of foesOf(this)) {
      if (o.isIntangible()) continue;
      const b = o.hurtbox(); if (b.x2 < x1 || b.x1 > x2 || b.y2 < y1 || b.y1 > y2) continue;
      const key = id + ':' + o.slot; if (M.hits.has(key)) continue; M.hits.add(key);
      M.applyHit(o, { h, owner: this, facing: dir, id, pillar: true, label }, this.x); n++;
    }
    return n;
  }

  // ------------------------------------------------------------------ every frame
  /** His things' lives, and everyone bouncing off them; his two air jumps; this trip's counts reset when he lands. */
  bounceTick() {
    const S = this.bnS(), M = this.match, P = this.def.moves.pad;
    if (this.grounded || (this.state && this.state.startsWith('ledge'))) {
      if (this.grounded) this.jumpsLeft = Math.max(this.jumpsLeft, this.def.airJumps || 1);
      S.airPad = false; S.airWall = false; if (this.grounded && !this.platform?.bn) S.airLedges = 0;
    }
    // TRAMPOLINES: anyone dropping onto one is bounced
    for (const pad of S.pads) {
      pad.t++; if (pad.squish > 0) pad.squish -= 0.08;
      for (const f of M.fighters) {
        if (!f.alive || f.state === 'respawn' || f.grounded || f.vy <= 0.4 || ['limit', 'grabbed', 'seized'].includes(f.state) || f.state.startsWith('ledge')) continue;
        if (Math.abs(f.x - pad.x) > pad.w / 2 + 4 || f.y - f.vy > pad.top + 1 || f.y < pad.top) continue;
        f.y = pad.top; pad.squish = 1;
        if (f === this) { this.bnBoing(P.selfV * (f.fastFalling ? P.fastFall : 1)); M.puff(pad.x, pad.top, C.cyan, 6); }
        else { f.vy = -P.foeV; f.grounded = false; f.platform = null; f.fastFalling = false; M.puff(pad.x, pad.top, C.white, 4); sfx('djump', 0.5, 1.1); M.popText(f, 'BOING!', '#ffffff'); }
      }
    }
    S.pads = S.pads.filter((p) => p.t < p.life);
    // SPRING WALL: his wall-jump, foes sprung away
    const W = S.wall;
    if (W) {
      W.t++; if (W.wob > 0) W.wob -= 0.06;
      const D = this.def.moves.sideB;
      if (!this.grounded && ['air', 'helpless', 'attack'].includes(this.state) && (this.state !== 'attack' || this.moveName === 'flip' || (this.moveName === 'sideB' && this.t > D.wallAt + 6)) && this.age - (S.wallJump || -99) > D.again) {
        const side = Math.sign(this.x - W.x) || -W.dir, near = Math.abs(this.x - W.x) < this.body.w / 2 + 8, inY = this.y > W.y1 && this.y - this.body.h < W.y2;
        if (near && inY && (Math.sign(this.vx) === -side || Math.abs(this.vx) < 0.5)) {
          S.wallJump = this.age; W.wob = 1; this.facing = side; this.bnBoing(D.jumpV, side * D.jumpVx);
        }
      }
      for (const o of foesOf(this)) {
        if (o.isIntangible() || this.age - (W.hits[o.slot] || -99) < D.again * 2) continue;
        const b = o.hurtbox(); if (b.x2 < W.x - 6 || b.x1 > W.x + 6 || b.y2 < W.y1 || b.y1 > W.y2) continue;
        W.hits[o.slot] = this.age; W.wob = 1;
        const dir = Math.sign(o.x - W.x) || W.dir;
        M.applyHit(o, { h: D.spring, owner: this, facing: dir, id: 'bnwall' + this.slot + ':' + this.age + ':' + o.slot, pillar: true, label: 'SPRING WALL' }, W.x - dir * 10);
        sfx('djump', 0.6, 0.9);
      }
      if (W.t >= W.life) { S.wall = null; M.puff(W.x, (W.y1 + W.y2) / 2, C.green, 5); }
    }
    // LEDGES: they fade; he can land on them from above too
    for (const L of [...S.ledges]) { L.t++; if (L.t >= L.life) this.bnDropLedge(L); }
    if (!this.grounded && this.vy >= 0 && !(this.state && this.state.startsWith('ledge'))) for (const L of S.ledges) {
      if (this.x < L.x1 || this.x > L.x2 || this.y - this.vy > L.y + 0.5 || this.y < L.y) continue;
      this.y = L.y; this.vy = 0; this.grounded = true; this.platform = L; this.jumpsLeft = this.def.airJumps || 1; this.usedUpB = false; this.fastFalling = false;
      if (this.onLand) this.onLand(); break;
    }
  }

  // ------------------------------------------------------------------ the Limit
  /** Where the camera looks during SEE YA! (MatchScene.updateCamera asks every fighter in a Limit); null = as usual. */
  limitCam() { const U = this.bnUlt || this.emUlt; return this.state === 'limit' && U ? U.cam || null : null; }
  /** Plays one of his Limit clips (bnMoves.js `lim_*`) from tick `t` - fighterRender reads `animOverride`. */
  bnClip(key, t) { this.animOverride = { key, t, state: 'limit' }; }
  /** SEE YA! (`type: 'seeya'`): a flaming side swipe. A catch -> RISE (carried up into the sky, `rise` frames, `riseH` up) ->
   *  WALLS (a box `box` [half-width, half-height] of spring walls goes up round them, `walls` frames) -> SEE YA (the camera
   *  closes in on him, `seeya` frames) -> FLING (`hits` passes through them round the box, one every `every` frames, `hit`
   *  each; the last is `final`) -> he drops back. A whiff just ends it. */
  seeyaLimit(L) {
    const t = this.t, M = this.match, F = this.facing, me = this;
    if (t === 1 || !this.bnUlt) {
      this.bnUlt = { ph: 'swipe', t0: 1, trail: [], bumps: [], n: 0 };
      this.bnHold = { holdsSeized: (v) => me.state === 'limit' && me.bnUlt && me.bnUlt.v === v };
      sfx('flame', 0.7, 1.2);
    }
    const U = this.bnUlt, u = t - U.t0, go = (ph) => { U.ph = ph; U.t0 = t; };
    this.invincible = Math.max(this.invincible, 2); this.vx = 0; this.vy = 0; this.lx = this.ly = 0;
    const hold = (x, y) => { const v = U.v; if (!v) return; v.x = x; v.y = y; v.vx = v.vy = v.lx = v.ly = 0; v.grounded = false; v.platform = null; if (v.state !== 'seized') { v.setState('seized'); v.seizedBy = this.bnHold; } };
    const fist = () => ({ x: this.x + F * 22, y: this.y - 40 });
    if (U.ph === 'swipe') {
      this.bnClip('lim_swipe', u);
      if (u % 3 === 0) { const p = fist(); M.particles.push({ x: p.x, y: p.y, vx: -F * Math.random(), vy: -0.6 - Math.random(), life: 14, color: [0xf68c30, 0xfcd65a, 0xe24028][u % 3], size: 3, grav: -0.02 }); }
      if (u >= L.swipeAt && u <= L.swipeAt + 5) {                                     // the swipe: the first foe in front of him is caught
        const x1 = Math.min(this.x + F * 4, this.x + F * L.reach), x2 = Math.max(this.x + F * 4, this.x + F * L.reach);
        for (const o of foesOf(this)) {
          if (o.isIntangible() || ['grabbed', 'seized'].includes(o.state)) continue;
          const b = o.hurtbox(); if (b.x2 < x1 || b.x1 > x2 || b.y2 < this.y - 70 || b.y1 > this.y + 4) continue;
          U.v = o; o.stopChargeSound(); hold(o.x, o.y);
          o.flash = 8; o.hitstop = 6; this.hitstop = 6; o.lastHitBy = this; o.lastHitTimer = 600;   // (caught: no damage - the 30 hits are all of it)
          U.sx = this.x; U.sy = this.y; U.cx = Math.max(-300, Math.min(300, this.x + F * 30)); U.cy = Math.max(L.skyMin, Math.min(L.skyMax, this.y - L.riseH));
          sfx('bighit', 1, 0.8); sfx('flame', 1, 0.8); M.shake(8, 10); M.puff(o.x, o.y - 30, 0xf68c30, 10);
          go('rise'); break;
        }
      }
      if (U.ph === 'swipe' && u > L.swipeAt + 5) go('whiff');
    } else if (U.ph === 'whiff') {
      this.bnClip('lim_whiff', u);
      if (u >= 14) return this.bnLimitEnd();
    } else if (U.ph === 'rise') {                                                       // carried up into the sky on a flaming uppercut
      this.bnClip('lim_carry', u);
      const k = 1 - (1 - Math.min(1, u / L.rise)) ** 3;
      this.grounded = false; this.platform = null;
      this.x = U.sx + (U.cx - F * L.box[0] * 0.55 - U.sx) * k; this.y = U.sy + (U.cy + 40 - U.sy) * k;
      hold(this.x + F * 4, this.y - 62);
      if (u % 2 === 0) M.particles.push({ x: this.x + (Math.random() - 0.5) * 30, y: this.y + 10, vx: 0, vy: 3 + Math.random() * 2, life: 12, color: 0xffffff, size: 2, grav: 0 });
      if (u % 3 === 0) M.particles.push({ x: this.x + F * 4, y: this.y - 62, vx: (Math.random() - 0.5), vy: 1.5, life: 14, color: [0xf68c30, 0xfcd65a, 0xe24028][u % 3], size: 3, grav: 0 });
      U.cam = { zoom: 1.25, x: (this.x + U.cx) / 2, y: this.y - 50 };
      if (u === 1) sfx('whoosh', 1, 0.6);
      if (u >= L.rise) { go('walls'); sfx('clang', 0.8, 0.9); }
    } else if (U.ph === 'walls') {                                                      // the box of spring walls goes up round them
      this.bnClip('lim_summon', u);
      U.wallK = Math.min(1, u / 24);
      const v = U.v; if (v) hold(v.x + (U.cx - v.x) * 0.2, v.y + (U.cy + 30 - v.y) * 0.2);
      if (u === 6 || u === 12 || u === 18 || u === 24) { sfx('clang', 0.6, 1 + u / 40); sfx('djump', 0.5, 0.8); M.shake(3, 4); }
      U.cam = { zoom: 1.15, x: U.cx, y: U.cy };
      if (u >= L.walls) { go('seeya'); this.facing = Math.sign(U.cx - this.x) || F; }
    } else if (U.ph === 'seeya') {                                                      // close in on him: SEE YA!
      this.bnClip('lim_seeya', u);
      hold(U.cx + Math.sin(u * 0.3) * 1.5, U.cy + 30);
      const z = Math.min(1, u / 10);
      U.cam = { zoom: 1.15 + 1.35 * z, x: U.cx + (this.x - U.cx) * z, y: U.cy + (this.y - 34 - U.cy) * z, ease: 0.3 };
      if (u === 8) { this.say('SEE YA!', 44); sfx('ding', 0.8, 1.4); sfx('djump', 0.7, 0.7); }
      if (u >= L.seeya) { go('fling'); U.n = 0; U.pts = this.bnRoute(L, U); }
    } else if (U.ph === 'fling') {                                                      // round the box and through them, again and again
      const i = Math.floor(u / L.every), f = (u % L.every) / L.every, P = U.pts;
      this.bnClip('lim_ball', u);
      if (i < L.hits) {
        const a = P[i], b = P[i + 1];
        this.x = a.x + (b.x - a.x) * f; this.y = a.y + (b.y - a.y) * f + 30;
        this.facing = Math.sign(b.x - a.x) || this.facing;
        if (u % L.every === 0) { U.bumps.push({ x: a.x, y: a.y, t: 0, side: a.side }); sfx('djump', 0.45, 1.1 + Math.random() * 0.4); }
        if (u % L.every === Math.floor(L.every / 2) && U.v) this.bnFlingHit(L, U, i);
        U.trail.unshift({ x: this.x, y: this.y - 30 }); if (U.trail.length > 10) U.trail.pop();
        if (U.v && U.v.state === 'seized') hold(U.cx + (Math.random() - 0.5) * 3, U.cy + 30 + (Math.random() - 0.5) * 3);
        U.cam = { zoom: 1.2, x: U.cx, y: U.cy, ease: 0.25 };
      } else { go('drop'); }
    } else if (U.ph === 'drop') {
      this.bnClip('lim_ball', u); U.wallK = Math.max(0, 1 - u / 12); U.cam = null;
      if (u >= 12) return this.bnLimitEnd();
    }
    for (const b of U.bumps) b.t++;
    U.bumps = U.bumps.filter((b) => b.t < 12);
  }
  /** SEE YA!'s route round the box: `hits` + 1 points on its walls, each about opposite the last (so every pass goes
   *  through the middle, where they hang), with a little random turn each time. */
  bnRoute(L, U) {
    const [bw, bh] = L.box, pts = [];
    let a = Math.atan2(this.y - 30 - U.cy, this.x - U.cx);
    for (let i = 0; i <= L.hits; i++) {
      const c = Math.cos(a), s = Math.sin(a), k = Math.min(bw / Math.max(1e-3, Math.abs(c)), bh / Math.max(1e-3, Math.abs(s))) - 14;
      pts.push({ x: U.cx + c * k, y: U.cy + s * k, side: Math.abs(c) * bh > Math.abs(s) * bw ? 'x' : 'y' });
      a += Math.PI + (Math.random() - 0.5) * 1.1;
    }
    return pts;
  }
  /** One of SEE YA!'s passes through them: `hit` (they stay held), or the `final` one, which launches them. */
  bnFlingHit(L, U, i) {
    const v = U.v, M = this.match, last = i === L.hits - 1;
    if (!v || !v.alive) return;
    v.seizedBy = null; v.setState('air');
    M.applyHit(v, { h: last ? L.final : L.hit, owner: this, facing: Math.sign(v.x - this.x) || this.facing, id: 'bnfling' + this.slot + ':' + M.frame, pillar: true, label: 'SEE YA!' }, this.x);
    U.n = i + 1;
    if (last) { U.v = null; sfx('bighit', 1, 0.7); sfx('djump', 1, 0.5); M.shake(14, 18); M.popText(v, '30 HITS!', '#fcd65a'); return; }
    v.hitstun = 0; v.hitstop = 0; v.setState('seized'); v.seizedBy = this.bnHold; v.lx = v.ly = 0;
    sfx('hit', 0.5, 0.9 + (i % 5) * 0.08); M.puff(v.x, v.y - 30, i % 2 ? C.cyan : 0xffffff, 3);
    if ((i + 1) % 10 === 0) M.popText(v, (i + 1) + ' HITS', '#ffffff');
  }
  /** SEE YA! is over: lets go of anyone still held, back to falling (floaty) - or standing, if he never left the floor. */
  bnLimitEnd() {
    const U = this.bnUlt;
    if (U && U.v && U.v.state === 'seized') { U.v.seizedBy = null; U.v.setState('air'); }
    this.bnUlt = null; this.animOverride = null; this.invincible = 30;
    this.setState(this.grounded ? 'idle' : 'air');
  }

  // ------------------------------------------------------------------ drawing
  /** A TRAMPOLINE: a steel frame on two legs (none when it hangs in the air - coils under it instead), padded ends, and
   *  a cyan mat on little springs that sags in the middle when someone lands. */
  bnDrawPad(g, pad) {
    const k = pad.squish > 0 ? pad.squish : 0, x = pad.x, y = pad.top, w = R2(pad.w), a = pad.life - pad.t < 60 && (pad.t >> 2) % 2 ? 0.45 : 1;
    const x1 = R2(x - w / 2), dip = 8 * k;
    if (!pad.hover) { box(g, x1 + 4, y + 6, 4, 10, C.steelD, a); box(g, x1 + w - 8, y + 6, 4, 10, C.steelD, a); }
    else { coil(g, x1 + 8, y + 6, x1 + 4, y + 16, 3, a); coil(g, x1 + w - 8, y + 6, x1 + w - 4, y + 16, 3, a); }
    box(g, x1, y + 4, w, 4, C.steel, a);                                                            // the frame
    for (let i = 6; i < w - 6; i += 6) { const u = i / w, yy = R2(y + dip * Math.sin(Math.PI * u)); g.fillStyle(C.steelD, a); g.fillRect(x1 + i, Math.min(yy + 2, y + 4), 2, Math.max(0, y + 4 - yy - 2)); }
    g.fillStyle(C.ink, a);                                                                          // the mat: an outlined strip that sags
    for (let i = 4; i < w - 4; i += 2) { const yy = R2(y + dip * Math.sin(Math.PI * i / w)); g.fillRect(x1 + i, yy - 4, 2, 8); }
    for (let i = 4; i < w - 4; i += 2) { const yy = R2(y + dip * Math.sin(Math.PI * i / w)); g.fillStyle(C.cyan, a); g.fillRect(x1 + i, yy - 2, 2, 4); g.fillStyle(C.cyanD, a); g.fillRect(x1 + i, yy, 2, 2); }
    for (let i = 8; i < w / 2; i += 2) { const yy = R2(y + dip * Math.sin(Math.PI * i / w)); g.fillStyle(C.white, 0.85 * a); g.fillRect(x1 + i, yy - 2, 2, 2); }
    box(g, x1, y - 4, 6, 10, C.salmon, a); box(g, x1 + w - 6, y - 4, 6, 10, C.salmon, a);             // padded ends
    g.fillStyle(C.white, 0.7 * a); g.fillRect(x1, y - 4, 2, 2); g.fillRect(x1 + w - 6, y - 4, 2, 2);
  }
  /** SPRING WALL: a tall wooden board with bolts and a red bumper band, on a coil at its foot; it wobbles (top most). */
  bnDrawWall(g, W) {
    const a = W.life - W.t < 50 && (W.t >> 2) % 2 ? 0.45 : 1, rise = Math.min(1, W.t / 6), y2 = R2(W.y2), y1 = R2(W.y2 - (W.y2 - W.y1) * rise), H = y2 - y1;
    const wob = Math.sin(W.t * 1.3) * 6 * W.wob, seg = [];
    for (let y = y1; y < y2; y += 6) seg.push({ y, h: Math.min(6, y2 - y), dx: R2(wob * (1 - (y - y1) / Math.max(1, H))) });
    g.fillStyle(C.ink, a); for (const q of seg) g.fillRect(R2(W.x) - 8 + q.dx, q.y - 2, 16, q.h + 4);
    for (const q of seg) {
      const x = R2(W.x) - 6 + q.dx;
      g.fillStyle(C.wood, a); g.fillRect(x, q.y, 12, q.h);
      g.fillStyle(C.woodL, a); g.fillRect(x, q.y, 2, q.h); g.fillStyle(C.woodD, a); g.fillRect(x + 10, q.y, 2, q.h);
      if (((q.y - y1) / 6) % 4 === 1) { g.fillStyle(C.ink, a); g.fillRect(x + 4, q.y + 2, 2, 2); }
    }
    const mid = seg[Math.floor(seg.length / 2)];
    if (mid) { box(g, R2(W.x) - 10 + mid.dx, mid.y - 4, 20, 10, C.red, a); g.fillStyle(C.white, a); g.fillRect(R2(W.x) - 10 + mid.dx, mid.y, 20, 2); }
    if (H > 20) coil(g, W.x - W.dir * 12, y2 - 2, W.x - W.dir * 12 + seg[0].dx * 0.3, y1 + 16, 4, a);   // the spring that holds it up
  }
  /** A LEDGE: a short wooden shelf with a cyan grip strip, held up by two steel brackets. */
  bnDrawLedge(g, L) {
    const a = L.life - L.t < 60 && (L.t >> 2) % 2 ? 0.4 : 1, pop = Math.min(1, L.t / 5), w = L.x2 - L.x1, cx = (L.x1 + L.x2) / 2, ww = R2(w * pop), x = R2(cx - ww / 2), y = R2(L.y);
    if (ww >= 12) { box(g, x + 4, y + 6, 4, 6, C.steel, a); box(g, x + ww - 8, y + 6, 4, 6, C.steel, a); }
    box(g, x, y, ww, 6, C.wood, a);
    g.fillStyle(C.woodL, a); g.fillRect(x, y, ww, 2); g.fillStyle(C.woodD, a); g.fillRect(x, y + 4, ww, 2);
    g.fillStyle(C.cyan, a); if (ww >= 12) { g.fillRect(x, y, 4, 2); g.fillRect(x + ww - 4, y, 4, 2); }
  }
  /** His pads, wall and ledges, and SEE YA!'s box and trail (from fighterRender). */
  drawBounce(g) {
    const S = this.bn; if (!S) return;
    for (const pad of S.pads) this.bnDrawPad(g, pad);
    if (S.wall) this.bnDrawWall(g, S.wall);
    for (const L of S.ledges) this.bnDrawLedge(g, L);
    const U = this.bnUlt;
    if (U && this.state === 'limit') this.bnDrawSeeya(g, U);
  }
  /** SEE YA!'s box of spring walls (built out from the corners as `wallK` goes to 1, each wall wobbling where he hits
   *  it), his trail, and the speed lines. */
  bnDrawSeeya(g, U) {
    const L = this.def.limit, k = U.wallK || 0;
    if (k > 0 && U.cx !== undefined) {
      const [bw, bh] = L.box, x1 = R2(U.cx - bw), x2 = R2(U.cx + bw), y1 = R2(U.cy - bh), y2 = R2(U.cy + bh);
      const wob = (x, y) => { let d = 0; for (const b of U.bumps) { const q = Math.max(0, 1 - Math.hypot(b.x - x, b.y - y) / 50); d += q * Math.sin(b.t * 1.4) * 5 * (1 - b.t / 12); } return R2(d); };
      const board = (x, y, w, h, horiz) => {                                          // one board: wood, light / dark edges, a bolt
        g.fillStyle(C.ink, 1); g.fillRect(x - 2, y - 2, w + 4, h + 4);
        g.fillStyle(C.wood, 1); g.fillRect(x, y, w, h);
        g.fillStyle(C.woodL, 1); if (horiz) g.fillRect(x, y, w, 2); else g.fillRect(x, y, 2, h);
        g.fillStyle(C.woodD, 1); if (horiz) g.fillRect(x, y + h - 2, w, 2); else g.fillRect(x + w - 2, y, 2, h);
      };
      const n = Math.round(k * 12);
      for (let i = 0; i < 12; i++) {                                                   // top and bottom: boards along, built from both ends
        if (Math.min(i, 11 - i) * 2 >= n) continue;
        const x = x1 + (x2 - x1) * i / 12, w = R2((x2 - x1) / 12) - 2;
        board(R2(x), y1 - 12 + wob(x, y1), w, 10, true); board(R2(x), y2 + 2 + wob(x, y2), w, 10, true);
        if (i % 3 === 1) { box(g, R2(x) + w / 2 - 6, y1 - 14 + wob(x, y1), 12, 4, C.red, 1); box(g, R2(x) + w / 2 - 6, y2 + 10 + wob(x, y2), 12, 4, C.red, 1); }
      }
      for (let i = 0; i < 7; i++) {                                                    // the sides: boards up, from both ends
        if (Math.min(i, 6 - i) * 2 >= n * 7 / 12) continue;
        const y = y1 + (y2 - y1) * i / 7, h = R2((y2 - y1) / 7) - 2;
        board(x1 - 12 + wob(x1, y), R2(y), 10, h, false); board(x2 + 2 + wob(x2, y), R2(y), 10, h, false);
        if (i % 2 === 1) { box(g, x1 - 14 + wob(x1, y), R2(y) + h / 2 - 6, 4, 12, C.red, 1); box(g, x2 + 10 + wob(x2, y), R2(y) + h / 2 - 6, 4, 12, C.red, 1); }
      }
      for (const [cx, cy] of [[x1, y1], [x2, y1], [x1, y2], [x2, y2]]) if (k > 0.1) { coil(g, cx, cy, cx + (cx < U.cx ? 10 : -10), cy + (cy < U.cy ? 10 : -10), 3, 1); box(g, cx - 6, cy - 6, 12, 12, C.steel, 1); }
    }
    if (U.ph === 'fling') {
      U.trail.forEach((p, i) => { g.fillStyle(i % 2 ? C.cyan : C.white, 0.5 * (1 - i / 10)); g.fillCircle(p.x, p.y, 13 - i); });
    }
    if (U.ph === 'rise') for (let i = 0; i < 6; i++) { const x = this.x - 30 + ((i * 37 + this.t * 7) % 60); g.fillStyle(C.white, 0.5); g.fillRect(R2(x), R2(this.y + 10 + ((i * 23 + this.t * 11) % 50)), 2, 14); }
  }
  /** His BOUNCY BALL: a yellow rubber ball with a 2 px black outline, a darker underside, a cyan stripe that spins, a
   *  shine; squashed for a moment on every bounce; a cyan ring while it's powered up. */
  bnDrawBall(g, q, r) {
    const x = Math.round(q.x), y = Math.round(q.y), sq = (q.squash || 0) / 6, rx = r * (1 + 0.3 * sq), ry = r * (1 - 0.3 * sq);
    if (q.boost) { g.lineStyle(2, C.cyan, 0.4 + 0.3 * Math.sin(q.t * 0.5)); g.strokeCircle(x, y, r + 5 + (q.glow || 0) * 0.5); g.lineStyle(0); }
    g.fillStyle(C.ink, 1); g.fillEllipse(x, y + 2 * sq, rx * 2 + 4, ry * 2 + 4);
    g.fillStyle(0xc8962a, 1); g.fillEllipse(x, y + 2 * sq, rx * 2, ry * 2);
    g.fillStyle(0xf4d04a, 1); g.fillEllipse(x - 1, y - 1 + 2 * sq, rx * 2 - 3, ry * 2 - 3);
    const a = q.t * 0.3 * (Math.sign(q.vx) || 1), c = Math.cos(a), s = Math.sin(a);
    g.lineStyle(3, C.cyan, 1); g.lineBetween(x - c * (rx - 1), y + 2 * sq - s * (ry - 1), x + c * (rx - 1), y + 2 * sq + s * (ry - 1)); g.lineStyle(0);
    g.fillStyle(C.white, 1); g.fillRect(x - Math.round(rx / 2) - 1, y - Math.round(ry / 2) - 1 + 2 * sq, 3, 2);
  }

  /** POGO STOMP: a down air that connects bounces him back up off them (his jumps back). */
  bounceLanded(t, hb) {
    if (hb.projectile || this.state !== 'attack' || this.moveName !== 'dair') return;
    const m = this.move; this.vy = -m.pogo; this.fastFalling = false;
    this.jumpsLeft = Math.max(this.jumpsLeft, this.def.airJumps || 1); this.usedUpB = false;
    sfx('djump', 0.8, 1.3); this.match.popText(this, 'POGO!', '#ced4e2');
  }
}

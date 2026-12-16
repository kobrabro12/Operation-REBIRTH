// BOUNCE's own code (def bounce.js, `show.kind: 'bounce'` - fighterShow.js forwards bounceSpecial / bounceStep /
// bounceTick / drawBounce here). Everything he makes is springy, and everything he makes is his to bounce off:
//   PLATFORM FLING (neutral) - pulls a platform out of the air and flings it; on the ground it skims forward, in the
//              air it's slammed down at an angle. Where it lands on the stage it turns into a TRAMPOLINE.
//   SPRING WALL (side) - a springy wall pops up in front of him (shoving anyone in the way). In the air he WALL-JUMPS
//              off it (touch it moving toward it: a big rebound and a somersault, his jumps back); foes who touch it
//              are sprung away. One wall at a time; once per trip through the air.
//   LEDGE HOP (up) - a spring straight up (a headbutt on the way) and a LEDGE pops out beside him: a little block that
//              only he can grab, climb onto and stand on. Two ledges a trip through the air; they fade.
//   TRAMPOLINE (down) - stamps a trampoline under his feet (on the ground or in mid-air) and BOINGS off it at once.
//              Anyone who lands on one of his pads is bounced; he's bounced much higher, with a somersault, his jumps
//              and his up special back. Two pads at a time; one placed in the air per trip.
//   BOUNCE HOUSE (Limit, `bouncehouseLimit`) - he balls up and becomes a pinball, ricocheting round a box over the
//              stage and through everyone in it, faster every rebound, then stamps down with a shockwave.
// He's light and floaty (def `float`) with two jumps in the air.
import { sfx } from '../audio/sfx.js';
import { spawnShot, foesOf, nearestFoe } from './showShot.js';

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
    if (n === 'neutralB') { if (!this.grounded) this.vy = Math.min(this.vy, 1); if (t === m.flingAt) this.bnFling(m); return false; }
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
  /** PLATFORM FLING: a spinning plank - skimming forward from the ground, slammed down at an angle from the air. Where
   *  it comes to rest on the stage it becomes a TRAMPOLINE. */
  bnFling(m) {
    const F = this.facing, M = this.match, me = this, air = !this.grounded, P = air ? m.air : m.ground;
    const s = spawnShot(M, this, { name: 'PLATFORM FLING', x: this.x + F * 20, y: this.y - 40, vx: F * P.vx, vy: P.vy, gravity: P.gravity, life: 90, w: 40, h: 12, hit: P.hit, solid: false,
      step: (q) => {                                                                         // landing on the stage: it becomes a pad
        const top = me.bnFloorAt(q.x, q.y, q.y + q.vy + 6);
        if (top !== null && q.vy > 0) { me.bnPad(me.def.moves.downB, q.x, top - 2, false); sfx('land', 0.6, 1.4); q.kill(); return false; }
      },
      draw: (g, q) => { me.bnPlank(g, q.x, q.y, q.t * 0.35 * Math.sign(q.vx || 1), 1); } });
    s.hitId = 'bnfling' + this.slot + ':' + this.attackId;
    sfx('swing', 0.8, 0.7); sfx('whoosh', 0.6, 1.2);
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
  /** BOUNCE HOUSE (`type: 'bouncehouse'`): he balls up, then ricochets round a box over the stage (`box` from where he
   *  started) like a pinball - through every foe in his way (`hit`, again every `every` frames), faster each rebound and
   *  bending toward the nearest foe - then stamps down at `slamAt` with a shockwave (`slam`). */
  bouncehouseLimit(L) {
    const t = this.t, M = this.match;
    if (t === 1 || !this.bnUlt) {
      this.bnUlt = { cx: this.x, floor: this.y, trail: [], v: L.speed, pads: [] };
      sfx('djump', 0.9, 0.5);
    }
    const U = this.bnUlt, B = L.box, x1 = U.cx - B[0], x2 = U.cx + B[0], top = U.floor - B[1], bot = U.floor - 20;
    this.invincible = Math.max(this.invincible, 2); this.vx = 0; this.vy = 0;
    if (t === L.launchAt) { const o = nearestFoe(this), a = o ? Math.atan2(o.y - 30 - this.y, o.x - this.x) : -Math.PI / 3; U.dx = Math.cos(a) * U.v; U.dy = Math.sin(a) * U.v; sfx('whoosh', 0.8, 0.8); }
    if (t > L.launchAt && t < L.slamAt) {
      this.x += U.dx; this.y += U.dy; let hit = false;
      if (this.x < x1 || this.x > x2) { U.dx = -U.dx; this.x = Math.max(x1, Math.min(x2, this.x)); hit = true; }
      if (this.y < top || this.y > bot) { U.dy = -U.dy; this.y = Math.max(top, Math.min(bot, this.y)); hit = true; if (this.y >= bot) U.pads.push({ x: this.x, t: 0 }); }
      if (hit) {                                                                              // a rebound: faster, and bent a little toward the nearest foe
        U.v = Math.min(L.maxSpeed, U.v * L.speedUp); const o = nearestFoe(this);
        let a = Math.atan2(U.dy, U.dx);
        if (o) { const want = Math.atan2(o.y - 30 - this.y, o.x - this.x); let d = want - a; d = Math.atan2(Math.sin(d), Math.cos(d)); a += Math.max(-L.bend, Math.min(L.bend, d)); }
        U.dx = Math.cos(a) * U.v; U.dy = Math.sin(a) * U.v;
        sfx('djump', 0.6, 0.8 + Math.random() * 0.4); M.puff(this.x, this.y - 20, C.cyan, 4); M.shake(2, 3);
      }
      const id = 'bnhouse' + this.slot + ':' + Math.floor(t / L.every);
      this.bnArea(this.x - L.r, this.y - 30 - L.r, this.x + L.r, this.y - 30 + L.r, L.hit, id, 'BOUNCE HOUSE', Math.sign(U.dx) || 1);
      U.trail.unshift({ x: this.x, y: this.y }); if (U.trail.length > 8) U.trail.pop();
    }
    if (t === L.slamAt) { this.x = Math.max(x1, Math.min(x2, this.x)); U.slamFrom = this.y; }
    if (t > L.slamAt && t <= L.slamAt + 8) this.y = U.slamFrom + (U.floor - U.slamFrom) * ((t - L.slamAt) / 8);
    if (t === L.slamAt + 8) {
      this.y = U.floor; U.wave = 0;
      this.bnArea(this.x - L.slamR, U.floor - 70, this.x + L.slamR, U.floor + 6, L.slam, 'bnslam' + this.slot + ':' + M.frame, 'BOUNCE HOUSE', 1);
      sfx('bighit', 1, 0.8); sfx('djump', 1, 0.4); M.shake(12, 16);
    }
    if (U.wave !== undefined) U.wave++;
    for (const p of U.pads) p.t++;
    if (t >= L.frames) { this.bnUlt = null; this.invincible = 20; this.setState(this.grounded ? 'idle' : 'air'); }
  }

  // ------------------------------------------------------------------ drawing
  /** His PLANK at (x, y) turned `a`: wood with a black outline, a light top edge and two bolts (the thing he swings in
   *  his jab, flung by PLATFORM FLING). */
  bnPlank(g, x, y, a, al) {
    const c = Math.cos(a), s = Math.sin(a), P = (px, py) => ({ x: x + px * c - py * s, y: y + px * s + py * c });
    const quad = (hw, hh) => [P(-hw, -hh), P(hw, -hh), P(hw, hh), P(-hw, hh)];
    g.fillStyle(C.ink, al); g.fillPoints(quad(23, 7), true);
    g.fillStyle(C.wood, al); g.fillPoints(quad(21, 5), true);
    g.fillStyle(C.woodD, al); g.fillPoints([P(-21, 2), P(21, 2), P(21, 5), P(-21, 5)], true);
    g.fillStyle(C.woodL, al); g.fillPoints([P(-21, -5), P(21, -5), P(21, -3), P(-21, -3)], true);
    for (const bx of [-13, 13]) { const b = P(bx, 0); g.fillStyle(C.ink, al); g.fillRect(Math.round(b.x) - 1, Math.round(b.y) - 1, 3, 3); }
  }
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
  /** His pads, wall and ledges, and BOUNCE HOUSE's trail, rebounds and shockwave (from fighterRender). */
  drawBounce(g) {
    const S = this.bn; if (!S) return;
    for (const pad of S.pads) this.bnDrawPad(g, pad);
    if (S.wall) this.bnDrawWall(g, S.wall);
    for (const L of S.ledges) this.bnDrawLedge(g, L);
    const U = this.bnUlt;
    if (U && this.state === 'limit') {                                                        // BOUNCE HOUSE: his trail, the pads he hits, the stamp
      const B = this.def.limit.box, x1 = R2(U.cx - B[0]), x2 = R2(U.cx + B[0]), top = R2(U.floor - B[1]) - 30, k = Math.min(1, this.t / 14);
      g.fillStyle(C.ink, 0.5 * k);                                                           // the bouncy castle round it: striped padded walls
      g.fillRect(x1 - 14, top, 14, U.floor - top); g.fillRect(x2, top, 14, U.floor - top); g.fillRect(x1 - 14, top - 14, x2 - x1 + 28, 14);
      for (let y = top; y < U.floor; y += 16) { g.fillStyle((y / 16) % 2 ? C.red : C.white, 0.55 * k); g.fillRect(x1 - 12, y, 10, 14); g.fillRect(x2 + 2, y, 10, 14); }
      for (let x = x1 - 12; x < x2 + 12; x += 16) { g.fillStyle((x / 16) % 2 ? C.cyan : C.white, 0.55 * k); g.fillRect(x, top - 12, 14, 10); }
      U.trail.forEach((p, i) => { g.fillStyle(C.cyan, 0.4 * (1 - i / 8)); g.fillCircle(p.x, p.y - 30, 14 - i); });
      for (const p of U.pads) if (p.t < 20) box(g, p.x - 22, U.floor - 24, 44, 4, C.cyan, 1 - p.t / 20);
      if (U.wave !== undefined && U.wave < 24) { const q = U.wave / 24; g.lineStyle(4 * (1 - q) + 1, C.cyan, 1 - q); g.strokeEllipse(this.x, U.floor, 40 + 220 * q, 14 + 30 * q); g.lineStyle(0); }
    }
  }

  /** POGO STOMP: a down air that connects bounces him back up off them (his jumps back). */
  bounceLanded(t, hb) {
    if (hb.projectile || this.state !== 'attack' || this.moveName !== 'dair') return;
    const m = this.move; this.vy = -m.pogo; this.fastFalling = false;
    this.jumpsLeft = Math.max(this.jumpsLeft, this.def.airJumps || 1); this.usedUpB = false;
    sfx('djump', 0.8, 1.3); this.match.popText(this, 'POGO!', '#ced4e2');
  }
}

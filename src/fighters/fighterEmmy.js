// EMMY's own code (def emmy.js, `show.kind: 'emmy'` - fighterShow.js forwards emmySpecial / emmyStep / emmyTick /
// emmyLanded / drawEmmy here; her Limit is `cathedralLimit`). She fights WITH her crystal:
//   THE CRYSTAL (`this.emC`) floats at her shoulder. While it's with her, a normal that lands sends it darting in for an
//     extra hit (ASSIST - combo glue). Sent off with SHARD TOSS it stays POSTED where it stops, and every normal she
//     starts it ECHOES from there a moment later (two angles at once). Foes can hit it: at 0 HP it SHATTERS and grows
//     back at her side after a while.
//   PRISM BEAM (neutral) - charged; the CRYSTAL fires it from wherever it is, the way the stick points (none: at the
//     nearest foe). No crystal: a little bolt off her wand.
//   SHARD TOSS (side) - sends the crystal out the way the stick points, hitting on the way; again = RECALL, hitting on
//     the way back.
//   SHARD STEP (up) - she breaks into light and steps to the crystal (not helpless after); else a short blink.
//   CRYSTAL WARD (down) - the crystal snaps back and spins round her, hitting and turning projectiles back.
//   CRYSTAL CATHEDRAL (Limit) - the sky goes dark, the crystal splits into eight that fire beams at her foes, then they
//     gather into one giant crystal that crashes down on the most hurt of them.
// Her normals are magic: every move's `vfx` list is played by `emVfx` (crystal spikes out of the floor, a lance, a
// pillar of light, Sprite Fusion slashes and impacts in her magenta).
import { sfx } from '../audio/sfx.js';
import { spawnShot, foesOf, nearestFoe, skyLayer, segDist } from './showShot.js';
import movement, { hex, SF_PALETTES } from '../fx/sfMovement.js';
import { neonSlash, neonImpact, neonRamp } from '../fx/sfSlash.js';
import { sfSpawn, sfActor } from '../fx/sfRunner.js';

// her magic's colours: the crystal's magenta and violet, a hot pink, white
const C = { ink: 0x1a0a2a, deep: 0x5a1070, violet: 0x8a3ad8, mag: 0xc02a8a, pink: 0xff6ad0, rose: 0xff9ae0, white: 0xffffff, gold: 0xffa303 };
const RAD = Math.PI / 180;
// her normals (the moves the crystal echoes / assists)
const NORMALS = new Set(['jab', 'ftilt', 'utilt', 'dtilt', 'dashAttack', 'fsmash', 'usmash', 'dsmash', 'nair', 'fair', 'bair', 'uair', 'dair']);
let RAMP = null, RAMP2 = null;
/** Her Sprite Fusion colour ramps (made on first use): magenta, and violet for the crystal's echoes. */
function ramps() { if (!RAMP) { RAMP = neonRamp(0xe03aa8, hex); RAMP2 = neonRamp(0x9a5cff, hex); } return [RAMP, RAMP2]; }

/** EMMY's mechanics (methods attached to Fighter). */
export class FighterEmmy {
  /** Her crystal's state (made on first use). */
  emS() {
    if (!this.emC) this.emC = { x: this.x - this.facing * 20, y: this.y - 58, vx: 0, vy: 0, mode: 'follow', hp: this.def.crystal.hp, t: 0, cd: 0, hitIds: new Set(), flash: 0, gone: 0, spin: 0 };
    return this.emC;
  }
  /** Is the crystal out on its own (posted / flying / coming back)? */
  emOut() { const m = this.emS().mode; return m === 'post' || m === 'fly' || m === 'return'; }

  // ------------------------------------------------------------------ specials
  /** Her four specials. */
  emmySpecial(c) {
    const S = this.emS(), up = c.y < -0.5, down = c.y > 0.5, side = Math.abs(c.x) > 0.5;
    if (up) {
      if (this.usedUpB) return false;
      this.usedUpB = true; this.emAimStep(c); this.startAttack('upb'); return true;
    }
    if (down) { this.startAttack('downB'); return true; }
    if (side) {
      this.facing = Math.sign(c.x) || this.facing;
      this.emTossDir = this.emStickDir(c);
      this.emRecall = S.mode === 'post' || S.mode === 'fly';
      this.startAttack('sideB'); return true;
    }
    this.emCharge = 0; this.startAttack('neutralB'); return true;
  }
  /** The stick as a unit direction (8 ways), or straight ahead. */
  emStickDir(c) {
    let dx = c ? c.x : 0, dy = c ? c.y : 0; const L = Math.hypot(dx, dy);
    if (L < 0.35) return { x: this.facing, y: 0 };
    dx /= L; dy /= L;
    const a = Math.round(Math.atan2(dy, dx) / (Math.PI / 4)) * (Math.PI / 4);
    return { x: Math.cos(a), y: Math.sin(a) };
  }

  /** Every frame of one of her moves (false = st_attack goes on with its hits and end). */
  emmyStep(m, c) {
    const t = this.t, n = this.moveName, M = this.match;
    for (const v of m.vfx || []) if (v[0] === t) this.emVfx(v[1], v[2], this.x, this.y, this.facing, false);
    if (n === 'neutralB') {                                                       // PRISM BEAM: held at chargeAt while special is held
      if (!this.grounded) this.vy = Math.min(this.vy, 1);
      const held = this.isCpu ? this.emCharge < (this.emCpuCh ?? (this.emCpuCh = 10 + Math.floor(Math.random() * 30))) : !!(c && c.held('special'));
      if (t === m.chargeAt && held && this.emCharge < m.max) {
        this.emCharge++; this.t--;
        if (this.emCharge % 6 === 0) sfx('summon', 0.15, 1.6 + this.emCharge / 40);
        const o = this.emBeamFrom(); if (this.emCharge % 3 === 0) M.particles.push({ x: o.x + (Math.random() - 0.5) * 40, y: o.y + (Math.random() - 0.5) * 40, vx: 0, vy: 0, life: 10, color: C.pink, size: 2, grav: 0, toX: o.x, toY: o.y });
        this.emAim = this.emStickDir(c);
        return true;
      }
      if (t === m.chargeAt) { this.emAim = this.emStickDir(c); this.emCpuCh = null; }
      if (t === m.fireAt) this.emFireBeam(m, c);
      return false;
    }
    if (n === 'sideB') {
      if (!this.grounded) this.vy = Math.min(this.vy, 0.8);
      if (t === m.tossAt) this.emToss(m);
      return false;
    }
    if (n === 'upb') return this.emStepStep(m);
    if (n === 'downB') {
      if (!this.grounded) this.vy = Math.min(this.vy, 1.2);
      if (t === 2) this.emWard(m);
      return false;
    }
    return false;
  }

  // ------------------------------------------------------------------ the crystal
  /** Where her PRISM BEAM comes from: the crystal (if she has it) or her wand. */
  emBeamFrom() {
    const S = this.emS();
    if (S.mode !== 'gone') return { x: S.x, y: S.y, crystal: true };
    return { x: this.x + this.facing * this.def.handOffset.x, y: this.y + this.def.handOffset.y, crystal: false };
  }
  /** PRISM BEAM: the crystal fires a beam the way she aims (neutral: at the nearest foe it can see, else ahead). */
  emFireBeam(m) {
    const M = this.match, o = this.emBeamFrom(), k = Math.min(1, this.emCharge / m.max);
    if (!o.crystal) {                                                             // no crystal: a little bolt off her wand
      const B = m.bolt, me = this;
      const q = spawnShot(M, this, { name: 'WAND BOLT', x: o.x, y: o.y, vx: this.facing * B.vx, vy: 0, life: B.life, w: 14, h: 10, hit: B.hit,
        draw: (g, s) => { g.fillStyle(C.ink, 1); g.fillCircle(s.x, s.y, 6); g.fillStyle(C.pink, 1); g.fillCircle(s.x, s.y, 4); g.fillStyle(C.white, 1); g.fillCircle(s.x, s.y, 2); if (s.t % 2 === 0) me.match.particles.push({ x: s.x, y: s.y, vx: -s.vx * 0.2, vy: 0, life: 8, color: C.mag, size: 2, grav: 0 }); } });
      q.hitId = 'embolt' + q.id; sfx('summon', 0.4, 1.8); return;
    }
    let d = this.emAim || { x: this.facing, y: 0 };
    if (Math.abs(d.y) < 0.01 && Math.sign(d.x) === this.facing) {                // straight ahead: lock on to the nearest foe in front of the crystal
      const f = nearestFoe(this, o);
      if (f) { const dx = f.x - o.x, dy = f.y - 28 - o.y, L = Math.hypot(dx, dy); if (L < m.len && Math.sign(dx) === this.facing) d = { x: dx / L, y: dy / L }; }
    }
    const lerp = (a, b) => a + (b - a) * k;
    const hit = {}; for (const key of ['dmg', 'base', 'growth']) hit[key] = lerp(m.hit0[key], m.hit1[key]);
    hit.dmg = Math.round(hit.dmg);
    const F = Math.sign(d.x) || this.facing;
    hit.angle = Math.max(-60, Math.min(80, -Math.atan2(d.y, Math.abs(d.x)) / RAD + 14));
    const B = { x0: o.x, y0: o.y, x1: o.x + d.x * m.len, y1: o.y + d.y * m.len, w: lerp(m.w0, m.w1), t: 0, life: 14, k, hit, F, id: 'embeam' + this.slot + ':' + M.frame };
    (this.emBeams || (this.emBeams = [])).push(B);
    sfx('summon', 0.7, 1.1 - k * 0.3); sfx('glass', 0.4, 1.4); M.shake(2 + 6 * k, 6);
    const [R] = ramps();
    sfSpawn(M, neonImpact({ x: o.x, y: o.y, colors: R, size: 0.6 + k, seed: (this.age * 13) | 0 }), { x: o.x - 50, y: o.y - 50, w: 100, h: 100 }, 7);
    this.emS().flash = 8;
  }
  /** A beam's frames: it hits every foe along it once, while it's thick enough. */
  emBeamStep(B) {
    B.t++;
    if (B.t > 4) return;
    for (const o of foesOf(this)) {
      if (o.isIntangible()) continue;
      const c = o.center ? o.center() : { x: o.x, y: o.y - 25 };
      if (segDist(c.x, c.y, B.x0, B.y0, B.x1, B.y1) > B.w / 2 + 14) continue;
      const key = B.id + ':' + o.slot; if (this.match.hits.has(key)) continue; this.match.hits.add(key);
      this.match.applyHit(o, { h: B.hit, owner: this, facing: B.F, id: B.id, pillar: true, label: 'PRISM BEAM' }, B.x0);
      sfSpawn(this.match, neonImpact({ x: c.x, y: c.y, colors: ramps()[0], size: 0.8 + B.k, seed: (this.age * 7 + o.slot) | 0 }), { x: c.x - 50, y: c.y - 50, w: 100, h: 100 }, 7);
    }
  }
  /** SHARD TOSS: the crystal sent flying (or, if it's out, called back - RECALL). */
  emToss(m) {
    const S = this.emS();
    if (S.mode === 'gone') { this.emVfx('spark', { dx: 24, dy: -22, s: 0.8 }, this.x, this.y, this.facing); sfx('menu', 0.4, 0.6); return; }
    if (this.emRecall) { S.mode = 'return'; S.t = 0; S.hitId = 'emrecall' + this.slot + ':' + this.attackId; sfx('whoosh', 0.6, 1.4); return; }
    const d = this.emTossDir || { x: this.facing, y: 0 };
    S.mode = 'fly'; S.t = 0; S.vx = d.x * m.speed; S.vy = d.y * m.speed; S.x = this.x + this.facing * 14; S.y = this.y - 34;
    S.hitId = 'emtoss' + this.slot + ':' + this.attackId;
    sfx('whoosh', 0.7, 1.2); sfx('glass', 0.4, 1.7);
  }
  /** SHARD STEP's aim: the crystal (if it's out and in range) or a short blink the way the stick points. */
  emAimStep(c) {
    const S = this.emS(), m = this.def.moves.upb, cx = this.x, cy = this.y - 26;
    let tx, ty, to = false;
    if (this.emOut() && Math.hypot(S.x - cx, S.y - cy) <= m.range) { tx = S.x; ty = S.y + 26; to = true; }
    else { const d = this.emStickDir(c && Math.hypot(c.x, c.y) > 0.35 ? c : { x: 0, y: -1 }); tx = cx + d.x * m.short; ty = cy + d.y * m.short + 26; }
    for (const p of this.match.stage.platforms) if (p.solid && tx > p.x1 - 8 && tx < p.x2 + 8 && ty > p.y && ty < (p.bottom || 60) + p.y) ty = p.y;   // never inside the stage
    if (Math.abs(tx - this.x) > 4) this.facing = Math.sign(tx - this.x);
    this.emWarp = { fx: this.x, fy: this.y, tx, ty, to };
    const x0 = Math.min(this.x, tx) - 70, x1 = Math.max(this.x, tx) + 70, y0 = Math.min(this.y, ty) - 110, y1 = Math.max(this.y, ty) + 40;
    sfSpawn(this.match, movement({ kind: 'blink', actor: sfActor(this), to: tx, toY: ty, out: m.out / 60, in: m.in / 60,
      colors: [hex(0xffffff), hex(0xffd0f0), hex(0xff9ae0), hex(0xff6ad0), hex(0xc02a8a), hex(0x8a1a70), hex(0x5a1070), hex(0x2a0838)], colors2: SF_PALETTES.ARCANE, seed: (this.age * 7 + this.slot) | 0 }), { x: x0, y: y0, w: x1 - x0, h: y1 - y0 });
    sfx('summon', 0.5, 1.9); sfx('glass', 0.3, 2.2);
  }
  /** SHARD STEP's frames: gone at `out` (intangible, hidden), there at `in`; at the crystal she isn't helpless after. */
  emStepStep(m) {
    const K = this.emWarp, t = this.t;
    if (!K) { this.setState('helpless'); return true; }
    if (t < m.out) { this.vx *= 0.6; this.vy = Math.min(this.vy, 0) * 0.5; return false; }
    this.invincible = Math.max(this.invincible, 2); this.vx = this.vy = this.lx = this.ly = 0; this.fastFalling = false;
    if (t < m.in) { this.x = K.fx; this.y = K.fy; this.emHidden = true; return false; }
    this.emHidden = false;
    if (t === m.in) {
      this.x = K.tx; this.y = K.ty; this.grounded = false; this.platform = null; this.vy = -m.rise;
      if (K.to) { const S = this.emS(); S.mode = 'follow'; S.flash = 10; this.jumpsLeft = Math.max(this.jumpsLeft, 1); }
      sfSpawn(this.match, neonImpact({ x: this.x, y: this.y - 26, colors: ramps()[0], size: 1, seed: this.age | 0 }), { x: this.x - 50, y: this.y - 76, w: 100, h: 100 }, 7);
    }
    if (t >= m.frames - 1) { this.emWarp = null; this.setState(K.to ? 'air' : 'helpless'); return true; }
    return false;
  }
  /** CRYSTAL WARD: the crystal snaps back to her and spins round her. */
  emWard(m) {
    const S = this.emS();
    if (S.mode === 'gone') { this.emVfx('spark', { dx: 0, dy: -30, s: 0.8 }, this.x, this.y, this.facing); sfx('menu', 0.4, 0.6); return; }
    S.mode = 'ward'; S.t = 0; S.ang = Math.atan2(S.y - (this.y - 30), S.x - this.x); S.wardT = m.ward;
    sfx('glass', 0.6, 1.2); sfx('summon', 0.4, 1.4);
  }

  /** Hits every foe within `r` of (x, y) once per `id`. */
  emHitAt(x, y, r, h, id, label, dir) {
    const M = this.match; let n = 0;
    for (const o of foesOf(this)) {
      if (o.isIntangible() || ['seized', 'grabbed'].includes(o.state)) continue;
      const c = o.center ? o.center() : { x: o.x, y: o.y - 25 };
      if (Math.abs(c.x - x) > r + 10 || Math.abs(c.y - y) > r + 22) continue;
      const key = id + ':' + o.slot; if (M.hits.has(key)) continue; M.hits.add(key);
      M.applyHit(o, { h, owner: this, facing: dir || Math.sign(c.x - x) || this.facing, id, pillar: true, label }, x); n++;
    }
    return n;
  }

  // ------------------------------------------------------------------ every frame
  /** The crystal's life (follow / fly / post / return / ward / gone, assists, echoes, being hit), her beams, her effects. */
  emmyTick() {
    const S = this.emS(), M = this.match, D = this.def.crystal, F = this.facing;
    S.t++; S.spin++; if (S.cd > 0) S.cd--; if (S.flash > 0) S.flash--;
    if (!this.alive || this.state === 'respawn') { S.mode = 'follow'; S.hp = D.hp; S.x = this.x - F * D.back; S.y = this.y - D.up; S.echo = null; S.assist = null; }
    const homeX = this.x - F * D.back, homeY = this.y - D.up + Math.sin(this.age * 0.06) * 3;
    if (S.mode === 'follow') {
      if (S.assist) {                                                              // ASSIST: darting in at whoever she just hit
        const A = S.assist, T = A.t; A.n++;
        const tc = T.center ? T.center() : { x: T.x, y: T.y - 25 };
        S.x += (tc.x - S.x) * 0.35; S.y += (tc.y - S.y) * 0.35;
        if (A.n === 7) {
          if (T.alive && !T.isIntangible()) M.applyHit(T, { h: D.assist, owner: this, facing: Math.sign(T.x - this.x) || F, id: 'emassist' + this.slot + ':' + M.frame, pillar: true, label: 'CRYSTAL ASSIST' }, S.x);
          sfSpawn(M, neonImpact({ x: tc.x, y: tc.y, colors: ramps()[1], size: 0.6, seed: (this.age * 3) | 0 }), { x: tc.x - 40, y: tc.y - 40, w: 80, h: 80 }, 7);
          sfx('glass', 0.5, 1.5);
        }
        if (A.n > 12) S.assist = null;
      } else { S.x += (homeX - S.x) * D.ease; S.y += (homeY - S.y) * D.ease; }
    } else if (S.mode === 'fly') {                                                 // SHARD TOSS: slowing to a stop, hitting on the way
      const m = this.def.moves.sideB, sp = Math.hypot(S.vx, S.vy), ns = Math.max(0, sp - m.slow);
      if (sp > 0) { S.vx *= ns / sp; S.vy *= ns / sp; }
      S.x += S.vx; S.y += S.vy;
      this.emHitAt(S.x, S.y, 14, m.hit, S.hitId, 'SHARD TOSS', Math.sign(S.vx) || F);
      if (S.t % 2 === 0) M.particles.push({ x: S.x, y: S.y, vx: -S.vx * 0.2, vy: -S.vy * 0.2, life: 12, color: S.t % 4 ? C.pink : C.violet, size: 2, grav: 0 });
      if (S.t >= m.flyT || ns <= 0.2) { S.mode = 'post'; S.t = 0; S.px = S.x; S.py = S.y; sfx('glass', 0.4, 1.2); }
    } else if (S.mode === 'post') {                                                // posted: bobbing where it stopped
      S.x = S.px; S.y = S.py + Math.sin(S.t * 0.07) * 3;
      if (S.t >= D.postLife) { S.mode = 'return'; S.t = 0; S.hitId = null; }
    } else if (S.mode === 'return') {                                              // RECALL: back to her, hitting on the way
      const m = this.def.moves.sideB, tx = this.x, ty = this.y - 34, dx = tx - S.x, dy = ty - S.y, L = Math.hypot(dx, dy);
      const sp = Math.min(L, m.recallSpeed); S.x += dx / (L || 1) * sp; S.y += dy / (L || 1) * sp;
      if (S.hitId) this.emHitAt(S.x, S.y, 14, m.back, S.hitId, 'RECALL', Math.sign(dx) || F);
      if (S.t % 2 === 0) M.particles.push({ x: S.x, y: S.y, vx: 0, vy: 0, life: 10, color: C.violet, size: 2, grav: 0 });
      if (L < 16) { S.mode = 'follow'; S.flash = 6; }
    } else if (S.mode === 'ward') {                                                // CRYSTAL WARD: spinning round her
      const m = this.def.moves.downB; S.ang += 0.32;
      const k = Math.min(1, S.t / 6);
      S.x += (this.x + Math.cos(S.ang) * m.r - S.x) * (0.3 + 0.7 * k); S.y += (this.y - 30 + Math.sin(S.ang) * m.r * 0.8 - S.y) * (0.3 + 0.7 * k);
      this.emHitAt(S.x, S.y, 14, m.hit, 'emward' + this.slot + ':' + Math.floor(S.t / m.every), 'CRYSTAL WARD', 0);
      for (const p of M.projectiles) {                                             // projectiles turned back
        if (!p.alive || p.owner === this || p.emTurned) continue;
        if (Math.hypot(p.x - S.x, p.y - S.y) > 22 && Math.hypot(p.x - this.x, p.y - this.y + 30) > m.r + 6) continue;
        p.vx = -(p.vx || 0) * 1.1; if (p.vy) p.vy = -p.vy; p.owner = this; p.dir = -(p.dir || 1); p.emTurned = true; if (p.team !== undefined) p.team = this.team;
        sfx('glass', 0.7, 1.8); M.puff(p.x, p.y, C.pink, 6);
      }
      if (S.t % 3 === 0) M.particles.push({ x: S.x, y: S.y, vx: 0, vy: 0, life: 10, color: C.rose, size: 2, grav: 0 });
      if (S.t >= S.wardT) { S.mode = 'follow'; }
    } else if (S.mode === 'gone') {                                                // shattered: growing back
      S.gone++; S.x = homeX; S.y = homeY;
      if (S.gone >= D.respawn) { S.mode = 'follow'; S.hp = D.hp; S.flash = 14; sfx('glass', 0.6, 1.6); M.puff(S.x, S.y, C.pink, 8); }
    }
    // ECHO: a normal she starts while it's posted, repeated from where it is
    if (this.state === 'attack' && this.t === 1 && NORMALS.has(this.moveName) && S.mode === 'post' && this.move && this.move.hits) {
      const dir = Math.sign((nearestFoe(this, S)?.x ?? (S.x + F)) - S.x) || F;
      S.echo = { m: this.move, t: -D.echoDelay, F: dir, id: 'emecho' + this.slot + ':' + this.attackId, hits: this.move.hits.map((h) => ({ ...h, dmg: Math.max(1, Math.round(h.dmg * D.echoDmg)), base: h.base * D.echoKb, growth: h.growth * D.echoKb })) };
    }
    if (S.echo) {
      const E = S.echo; E.t++;
      const fx = S.x, fy = S.y + 30;
      if (E.t >= 0) {
        for (const v of E.m.vfx || []) if (v[0] === E.t) this.emVfx(v[1], v[2], fx, fy, E.F, true);
        E.hits.forEach((h, i) => {
          if (E.t < h.from || E.t > h.to || S.mode !== 'post') return;
          const [bx, by, bw, bh] = h.box, x1 = E.F > 0 ? fx + bx : fx - bx - bw;
          M.limitHits.push({ t: 0, hb: { x1, x2: x1 + bw, y1: fy + by, y2: fy + by + bh, h, owner: this, facing: E.F, id: E.id + ':' + i, pillar: true, label: 'CRYSTAL ECHO' } });
        });
      }
      if (E.t > E.m.frames || S.mode !== 'post') S.echo = null;
    }
    // being hit: foes' attacks and shots chip it, 0 HP = it shatters
    if (S.mode !== 'gone' && S.mode !== 'ward' && this.state !== 'limit') {
      const [bw, bh] = D.box, cx1 = S.x - bw / 2, cx2 = S.x + bw / 2, cy1 = S.y - bh / 2, cy2 = S.y + bh / 2;
      const boxes = [];
      for (const o of foesOf(this)) for (const hb of o.activeHitboxes()) boxes.push(hb);
      for (const p of M.projectiles) if (p.alive && p.owner !== this && p.hitbox) { const h = p.hitbox(); if (h && h.owner !== this) boxes.push(h); }
      for (const hb of boxes) {
        if (!hb.h || hb.grab || S.hitIds.has(hb.id) || hb.x2 < cx1 || hb.x1 > cx2 || hb.y2 < cy1 || hb.y1 > cy2) continue;
        S.hitIds.add(hb.id); if (S.hitIds.size > 200) S.hitIds.clear();
        S.hp -= hb.h.dmg || 5; S.flash = 6; S.hurtAt = this.age;
        const dir = Math.sign(S.x - (hb.x1 + hb.x2) / 2) || 1;
        if (S.mode === 'post') { S.px += dir * 10; } else { S.x += dir * 10; }
        sfx('glass', 0.6, 1 + Math.random() * 0.3); M.puff(S.x, S.y, C.pink, 4);
        if (S.hp <= 0) { this.emShatter(); break; }
      }
    }
    // her beams, her effects
    if (this.emBeams) { for (const B of this.emBeams) this.emBeamStep(B); this.emBeams = this.emBeams.filter((B) => B.t < B.life); }
    if (this.emFx) { for (const e of this.emFx) e.t++; this.emFx = this.emFx.filter((e) => e.t < e.life); }
    this.emSprite();
  }
  /** The crystal breaks: a burst of shards, gone until it grows back. */
  emShatter() {
    const S = this.emS(), M = this.match;
    S.mode = 'gone'; S.gone = 0; S.echo = null; S.assist = null;
    for (let i = 0; i < 18; i++) { const a = Math.random() * Math.PI * 2, v = 1.5 + Math.random() * 3; M.particles.push({ x: S.x, y: S.y, vx: Math.cos(a) * v, vy: Math.sin(a) * v - 1, life: 24 + Math.random() * 16, color: [C.pink, C.mag, C.violet, C.white][i % 4], size: 3, grav: 0.15 }); }
    sfx('glass', 1, 0.7); sfx('bighit', 0.5, 1.6); M.shake(4, 6);
    M.popText(this, 'CRYSTAL BROKEN!', '#ff6ad0');
  }
  /** A normal of hers landed: the crystal darts in for an ASSIST (if it's with her and ready). */
  emmyLanded(t, hb) {
    const S = this.emS();
    if (hb.projectile || hb.pillar || this.state !== 'attack' || !NORMALS.has(this.moveName)) return;
    if (S.mode !== 'follow' || S.assist || S.cd > 0 || !t.alive) return;
    S.assist = { t, n: 0 }; S.cd = this.def.crystal.assistCd;
  }

  /** The crystal's sprite (FrakAssets' turning crystal): made on first use, placed, faded, hidden when it's gone. */
  emSprite() {
    const S = this.emS(), M = this.match;
    if (!this.emSpr || !this.emSpr.scene) {
      if (!M.textures.exists('em_crystal')) return;
      this.emSpr = M.add.sprite(S.x, S.y, 'em_crystal', 0).setOrigin(0.5, 0.5);
      if (M.addWorld) M.addWorld(this.emSpr);
    }
    const spr = this.emSpr, show = this.alive && S.mode !== 'gone' && this.state !== 'limit' && !this.emHidden;
    spr.setVisible(show);
    if (!show) return;
    spr.setPosition(Math.round(S.x), Math.round(S.y)).setFrame(Math.floor(S.spin / (S.mode === 'ward' || S.mode === 'fly' ? 1 : 3)) % 24);
    spr.setDepth(this.sprite.depth + (S.mode === 'follow' && !S.assist ? -0.5 : 0.5));
    if (S.flash > 0 && S.flash % 2) spr.setTint(0xffffff).setTintMode(Phaser.TintModes.FILL); else spr.clearTint();
    spr.setAlpha(S.mode === 'post' && S.t > this.def.crystal.postLife - 60 && (S.t >> 2) % 2 ? 0.5 : 1);
  }

  // ------------------------------------------------------------------ her magic
  /** Plays one of her move effects (`vfx` entries) from feet (x, y) facing F; `echo` = the crystal's copy (violet). */
  emVfx(kind, o, x, y, F, echo) {
    const M = this.match, [R1, R2] = ramps(), R = echo ? R2 : R1, seed = (this.age * 17 + (echo ? 5 : 0)) | 0;
    const px = x + F * (o.dx || 0), py = y + (o.dy || 0);
    const fx = (e) => { e.F = F; e.x = x; e.y = y; e.echo = echo; e.t = 0; (this.emFx || (this.emFx = [])).push(e); };
    if (kind === 'slash') {
      const a0 = F > 0 ? o.a0 : 180 - o.a0, a1 = F > 0 ? o.a1 : 180 - o.a1;
      sfSpawn(M, neonSlash({ x: px, y: py, r: o.r, a0: a0 * RAD, a1: a1 * RAD, colors: R, thick: o.thick || 4, dur: o.big ? 0.36 : 0.26, seed }), { x: px - o.r - 30, y: py - o.r - 30, w: o.r * 2 + 60, h: o.r * 2 + 60 }, 7);
      sfx('swing', 0.4, 1.4);
    } else if (kind === 'spark' || kind === 'burst') {
      sfSpawn(M, neonImpact({ x: px, y: py, colors: R, size: o.s || 1, seed }), { x: px - 50, y: py - 50, w: 100, h: 100 }, 7);
      if (kind === 'burst') { for (let i = 0; i < 8; i++) { const a = i / 8 * Math.PI * 2; M.particles.push({ x: px, y: py, vx: Math.cos(a) * 2.6, vy: Math.sin(a) * 2.6, life: 16, color: i % 2 ? C.pink : C.white, size: 2, grav: 0 }); } sfx('glass', 0.5, 1.3); }
      else sfx('glass', 0.25, 2);
    } else if (kind === 'spikes') {
      const floor = this.emFloor(x, y);
      if (floor === null) {                                                        // in the air: a burst of shards instead
        for (const sx of o.xs) this.emVfx('burst', { dx: sx, dy: -24, s: o.big ? 1 : 0.6 }, x, y, F, echo);
        return;
      }
      fx({ kind, life: 26, xs: o.xs, h: o.h, w: o.w, gap: o.gap || 2, floor, big: o.big });
      sfx('glass', o.big ? 0.8 : 0.5, o.big ? 0.9 : 1.4); if (o.big) sfx('land', 0.6, 0.7);
    } else if (kind === 'lance') { fx({ kind, life: o.life + 6, dx: o.dx, dy: o.dy, len: o.len }); sfx('glass', 0.5, 1.6); sfx('swing', 0.4, 1.8); }
    else if (kind === 'pillar') { fx({ kind, life: o.life + 8, dx: o.dx, h: o.h, w: o.w, floor: this.emFloor(x, y) ?? y }); sfx('summon', 0.6, 1.2); sfx('glass', 0.5, 1); }
    else if (kind === 'fountain') {
      for (let i = 0; i < o.n; i++) { const a = -Math.PI / 2 + (i - (o.n - 1) / 2) * 0.32; M.particles.push({ shape: 'star', x: px, y: py, vx: Math.cos(a) * 3.4, vy: Math.sin(a) * 3.4, life: 18, color: [C.pink, C.white, C.rose][i % 3], grav: 0.05 }); }
      sfSpawn(M, neonImpact({ x: px, y: py, colors: R, size: 0.8, seed }), { x: px - 50, y: py - 50, w: 100, h: 100 }, 7); sfx('glass', 0.4, 1.8);
    } else if (kind === 'ring') { fx({ kind, life: o.life, r: o.r }); sfx('swing', 0.4, 1.3); }
    else if (kind === 'charge') { fx({ kind, life: o.life, dx: o.dx, dy: o.dy }); sfx('summon', 0.3, 1.8); }
    else if (kind === 'trail') fx({ kind, life: o.life });
    else if (kind === 'drill') { fx({ kind, life: o.life }); sfx('glass', 0.5, 1.2); }
    else if (kind === 'tether') fx({ kind, life: o.life, len: o.len });
    else if (kind === 'shake') M.shake(o.k, 8);
  }
  /** The top of the floor under her (within a few px of her feet), or null in the air. */
  emFloor(x, y) {
    for (const p of this.match.stage.platforms) if (x > p.x1 - 2 && x < p.x2 + 2 && Math.abs(p.y - y) < 6) return p.y;
    return null;
  }

  // ------------------------------------------------------------------ the Limit
  /** CRYSTAL CATHEDRAL (`type: 'cathedral'`): the crystal splits into `shards` round her, each fires a beam at a foe in
   *  turn, then they gather over the most hurt foe into one giant crystal that crashes down on them. */
  cathedralLimit(L) {
    const t = this.t, M = this.match;
    if (t === 1 || !this.emUlt) { this.emUlt = { beams: [], target: null, cx: this.x, cy: this.y - 50 }; sfx('summon', 0.8, 0.7); sfx('glass', 0.6, 0.8); }
    const U = this.emUlt;
    this.invincible = Math.max(this.invincible, 2); this.vx = this.vy = 0;
    const foes = foesOf(this).filter((o) => o.alive && o.state !== 'respawn');
    if (t === L.fireAt - 6) { sfx('glass', 0.8, 1.2); M.shake(3, 8); }
    if (t >= L.fireAt && t < L.fireAt + L.shards * L.every && (t - L.fireAt) % L.every === 0 && foes.length) {   // a shard fires
      const i = (t - L.fireAt) / L.every, o = foes[i % foes.length], s = this.emShardPos(L, i, t);
      const c = o.center ? o.center() : { x: o.x, y: o.y - 25 };
      U.beams.push({ x0: s.x, y0: s.y, x1: c.x, y1: c.y, t: 0, i });
      M.applyHit(o, { h: L.beam, owner: this, facing: Math.sign(c.x - s.x) || this.facing, id: 'emcath' + this.slot + ':' + t, pillar: true, label: 'CRYSTAL CATHEDRAL' }, s.x);
      sfSpawn(M, neonImpact({ x: c.x, y: c.y, colors: ramps()[0], size: 1, seed: (t * 7) | 0 }), { x: c.x - 50, y: c.y - 50, w: 100, h: 100 }, 7);
      sfx('summon', 0.5, 1.4 + i * 0.05); sfx('glass', 0.3, 1.6);
    }
    for (const B of U.beams) B.t++;
    U.beams = U.beams.filter((B) => B.t < 10);
    if (t === L.gatherAt) {                                                          // the most hurt foe
      U.target = foes.slice().sort((a, b) => (b.percent || 0) - (a.percent || 0))[0] || null;
      sfx('glass', 0.9, 0.6); sfx('summon', 0.7, 0.6);
    }
    if (U.target && t >= L.gatherAt) { U.gx = U.target.x; if (t < L.crashAt) U.gy = U.target.y - 150; }
    if (t > L.crashAt && t <= L.crashAt + 8 && U.target) U.gy = U.target.y - 150 + 150 * ((t - L.crashAt) / 8);
    if (t === L.crashAt + 8 && U.target) {                                           // the crash
      for (const o of foes) if (Math.abs(o.x - U.gx) < 70 && Math.abs(o.y - U.target.y) < 90) M.applyHit(o, { h: L.crash, owner: this, facing: Math.sign(o.x - this.x) || this.facing, id: 'emcrash' + this.slot + ':' + M.frame, pillar: true, label: 'CRYSTAL CATHEDRAL' }, U.gx);
      for (let i = 0; i < 30; i++) { const a = Math.random() * Math.PI * 2, v = 2 + Math.random() * 5; M.particles.push({ x: U.gx, y: U.target.y - 30, vx: Math.cos(a) * v, vy: Math.sin(a) * v - 2, life: 30 + Math.random() * 20, color: [C.pink, C.mag, C.violet, C.white][i % 4], size: 3, grav: 0.2 }); }
      sfSpawn(M, neonImpact({ x: U.gx, y: U.target.y - 30, colors: ramps()[0], size: 2.4, seed: t | 0 }), { x: U.gx - 120, y: U.target.y - 150, w: 240, h: 240 }, 7);
      sfx('bighit', 1, 0.7); sfx('glass', 1, 0.5); M.shake(14, 18); U.crashed = t;
    }
    if (t >= L.frames) {
      for (const s of this.emShards || []) if (s.scene) s.setVisible(false);
      if (this.emBig && this.emBig.scene) this.emBig.setVisible(false); if (this.emSky) this.emSky.clear();
      this.emUlt = null; this.invincible = 20; this.emS().mode = 'follow'; this.emS().flash = 12; this.setState(this.grounded ? 'idle' : 'air'); }
  }
  /** Where shard i is at frame t of CRYSTAL CATHEDRAL (round her, spreading out, turning). */
  emShardPos(L, i, t) {
    const k = Math.min(1, t / 26), a = (i / L.shards) * Math.PI * 2 + t * 0.025 - Math.PI / 2;
    return { x: this.x + Math.cos(a) * L.r * k, y: this.y - 54 + Math.sin(a) * L.r * 0.7 * k };
  }

  // ------------------------------------------------------------------ drawing
  /** A crystal shard drawn in code: a long diamond from (x, y) along `a` (radians), `len` long, `w` wide - dark edge,
   *  magenta body, a light facet, a white glint. */
  emGem(g, x, y, a, len, w, al = 1, col = C.mag, lit = C.pink) {
    const c = Math.cos(a), s = Math.sin(a), P = (u, v) => ({ x: x + c * u - s * v, y: y + s * u + c * v });
    const back = len * 0.18;
    g.fillStyle(C.ink, al); g.fillPoints([P(-back - 2, 0), P(len * 0.3, -w / 2 - 2), P(len + 3, 0), P(len * 0.3, w / 2 + 2)], true);
    g.fillStyle(col, al); g.fillPoints([P(-back, 0), P(len * 0.3, -w / 2), P(len, 0), P(len * 0.3, w / 2)], true);
    g.fillStyle(lit, al); g.fillPoints([P(-back * 0.5, 0), P(len * 0.3, -w / 2), P(len * 0.85, 0)], true);
    g.fillStyle(C.white, al * 0.9); g.fillPoints([P(len * 0.1, -w * 0.12), P(len * 0.3, -w / 2 + 1), P(len * 0.5, -w * 0.1)], true);
  }
  /** Her crystal's aura and tether, beams, posted line, the shattered timer, every move effect, the Limit. */
  drawEmmy(g, spr) {
    const S = this.emS();
    if (spr) spr.setAlpha(this.emHidden ? 0 : spr.alpha);
    if (this.emSpr && this.emSpr.visible) {                                         // the crystal's glow
      const r = 12 + Math.sin(this.age * 0.12) * 2 + (S.flash > 0 ? 6 : 0) + (this.state === 'attack' && this.moveName === 'neutralB' ? this.emCharge * 0.3 : 0);
      g.fillStyle(C.pink, 0.14); g.fillCircle(S.x, S.y, r + 6); g.fillStyle(C.rose, 0.16); g.fillCircle(S.x, S.y, r);
      if (S.mode === 'post') {                                                      // the posted crystal's link back to her (dotted)
        const dx = S.x - this.x, dy = S.y - (this.y - 34), L = Math.hypot(dx, dy), n = Math.floor(L / 12);
        for (let i = 1; i < n; i++) if ((i + (this.age >> 2)) % 3 === 0) { g.fillStyle(C.pink, 0.35); g.fillRect(Math.round(this.x + dx * i / n) - 1, Math.round(this.y - 34 + dy * i / n) - 1, 2, 2); }
        g.lineStyle(1, C.pink, 0.4); g.strokeCircle(S.x, S.y, 18 + (S.t % 30) * 0.4); g.lineStyle(0);
      }
      if (S.hurtAt && this.age - S.hurtAt < 90) {                                   // its HP, for a moment after it's hit
        const k = Math.max(0, S.hp / this.def.crystal.hp);
        g.fillStyle(C.ink, 0.8); g.fillRect(S.x - 11, S.y + 18, 22, 4); g.fillStyle(k > 0.35 ? C.pink : 0xff3040, 1); g.fillRect(S.x - 10, S.y + 19, Math.round(20 * k), 2);
      }
    }
    if (S.mode === 'gone' && this.alive) {                                          // growing back: a ring filling at her shoulder
      const k = S.gone / this.def.crystal.respawn;
      g.lineStyle(2, C.pink, 0.5); g.beginPath(); g.arc(S.x, S.y, 8, -Math.PI / 2, -Math.PI / 2 + k * Math.PI * 2); g.strokePath(); g.lineStyle(0);
    }
    for (const B of this.emBeams || []) {                                           // PRISM BEAM
      const q = B.t / B.life, w = B.w * (q < 0.2 ? q / 0.2 : 1 - (q - 0.2) / 0.8 * 0.85), fl = B.t % 2 ? 1 : 0.85;
      g.lineStyle(w + 10, C.violet, 0.25 * fl); g.lineBetween(B.x0, B.y0, B.x1, B.y1);
      g.lineStyle(w + 4, C.mag, 0.8 * fl); g.lineBetween(B.x0, B.y0, B.x1, B.y1);
      g.lineStyle(w, C.pink, fl); g.lineBetween(B.x0, B.y0, B.x1, B.y1);
      g.lineStyle(Math.max(1, w * 0.35), C.white, 1); g.lineBetween(B.x0, B.y0, B.x1, B.y1); g.lineStyle(0);
      const L = Math.hypot(B.x1 - B.x0, B.y1 - B.y0), a = Math.atan2(B.y1 - B.y0, B.x1 - B.x0);
      for (let d = 30 + (B.t * 9) % 40; d < L; d += 40) this.emGem(g, B.x0 + Math.cos(a) * d, B.y0 + Math.sin(a) * d, a, 10, 5, 1 - q);
    }
    for (const e of this.emFx || []) this.emDrawFx(g, e);
    const U = this.emUlt;
    if (U && this.state === 'limit') this.emDrawCathedral(g, U);
    else if (this.emSky) { this.emSky.clear(); }
  }
  /** One move effect (from emVfx). */
  emDrawFx(g, e) {
    const q = e.t / e.life, F = e.F, al = e.echo ? 0.7 : 1, col = e.echo ? C.violet : C.mag, lit = e.echo ? 0xc8a0ff : C.pink;
    if (e.kind === 'spikes') {                                                      // crystal spikes out of the floor
      e.xs.forEach((dx, i) => {
        const grow = Math.min(1, Math.max(0, (e.t - i * e.gap) / 4)), fade = e.t > e.life - 8 ? (e.life - e.t) / 8 : 1;
        if (grow <= 0) return;
        const x = e.x + F * dx, h = e.h * grow * (0.85 + 0.3 * ((i * 37) % 10) / 10), tilt = (dx > 0 ? 1 : -1) * F * 0.18;
        this.emGem(g, x, e.floor + 4, -Math.PI / 2 + tilt, h, e.w, al * fade, col, lit);
        if (e.t === i * e.gap + 1) for (let k = 0; k < (e.big ? 5 : 2); k++) this.match.particles.push({ x, y: e.floor, vx: (Math.random() - 0.5) * 3, vy: -1 - Math.random() * 2, life: 14, color: k % 2 ? C.pink : 0xc8b8d8, size: 2, grav: 0.2 });
        if (e.t === e.life - 8) for (let k = 0; k < 3; k++) this.match.particles.push({ x, y: e.floor - h * Math.random(), vx: (Math.random() - 0.5) * 3, vy: -1 - Math.random(), life: 16, color: [C.pink, C.white, col][k], size: 2, grav: 0.2 });
      });
    } else if (e.kind === 'lance') {                                                // a crystal lance out of the wand
      const grow = e.t < 3 ? e.t / 3 : e.t > e.life - 5 ? (e.life - e.t) / 5 : 1;
      this.emGem(g, e.x + F * e.dx, e.y + e.dy, F > 0 ? 0 : Math.PI, e.len * grow, 10, al, col, lit);
    } else if (e.kind === 'pillar') {                                               // a pillar of crystal light
      const k = e.t < 3 ? e.t / 3 : 1 - Math.max(0, (e.t - (e.life - 8)) / 8), x = e.x + F * e.dx, w = e.w * k, top = e.floor - e.h;
      g.fillStyle(C.violet, 0.3 * al * k); g.fillRect(x - w / 2 - 6, top, w + 12, e.h);
      g.fillStyle(C.mag, 0.6 * al * k); g.fillRect(x - w / 2, top, w, e.h);
      g.fillStyle(C.pink, 0.8 * al * k); g.fillRect(x - w / 4, top, w / 2, e.h);
      g.fillStyle(C.white, 0.9 * al * k); g.fillRect(x - w / 10, top, w / 5, e.h);
      for (let i = 0; i < 4; i++) { const yy = e.floor - ((e.t * 9 + i * 40) % e.h); this.emGem(g, x + (i - 1.5) * 6, yy, -Math.PI / 2, 9, 5, al * k); }
    } else if (e.kind === 'ring') {                                                 // ORBIT: sparkles round her
      for (let i = 0; i < 8; i++) { const a = e.t * 0.5 * F + i * Math.PI / 4, x = this.x + Math.cos(a) * e.r, y = this.y - 28 + Math.sin(a) * e.r * 0.85; g.fillStyle(i % 2 ? C.pink : C.white, al * (1 - q)); g.fillRect(Math.round(x) - 2, Math.round(y) - 2, 4, 4); g.fillStyle(col, 0.4 * al * (1 - q)); g.fillCircle(x, y, 5); }
    } else if (e.kind === 'charge') {                                               // light gathering to a point
      const x = e.x + F * e.dx, y = e.y + e.dy, r = 26 * (1 - q);
      g.lineStyle(2, C.pink, al * q); g.strokeCircle(x, y, r + 2); g.lineStyle(0);
      for (let i = 0; i < 6; i++) { const a = i * Math.PI / 3 + e.t * 0.3; g.fillStyle(C.rose, al); g.fillRect(Math.round(x + Math.cos(a) * r) - 1, Math.round(y + Math.sin(a) * r) - 1, 2, 2); }
    } else if (e.kind === 'trail') {                                                // PRISM GLIDE: a streak of light behind her
      if (e.t % 2 === 0) this.match.particles.push({ x: this.x - this.facing * 10, y: this.y - 4 - Math.random() * 30, vx: -this.facing * 0.5, vy: 0, life: 14, color: [C.pink, C.rose, C.violet][e.t % 3], size: 3, grav: 0 });
      g.fillStyle(C.pink, 0.25 * (1 - q)); g.fillRect(this.x - this.facing * 40 - 20, this.y - 2, 40, 3);
    } else if (e.kind === 'drill') {                                                // SHARD DIVE: a shard under her feet
      const k = e.t < 2 ? e.t / 2 : e.t > e.life - 3 ? (e.life - e.t) / 3 : 1;
      this.emGem(g, this.x, this.y - 6, Math.PI / 2, 34 * k, 12, al, col, lit);
    } else if (e.kind === 'tether') {                                               // TETHER: a string of crystal beads
      const grow = e.t < 3 ? e.t / 3 : e.t > e.life - 3 ? (e.life - e.t) / 3 : 1, x0 = this.x + this.facing * 14, y0 = this.y - 22;
      for (let d = 0; d < e.len * grow; d += 7) this.emGem(g, x0 + this.facing * d, y0, this.facing > 0 ? 0 : Math.PI, 6, 4, al, col, lit);
    }
  }
  /** CRYSTAL CATHEDRAL: the dark sky, the eight shards round her (FrakAssets' crystal, small), their beams, the giant
   *  crystal gathering and crashing. */
  emDrawCathedral(g, U) {
    const L = this.def.limit, t = this.t, M = this.match;
    const sky = skyLayer(this); this.emSky = sky; sky.clear();
    const dk = Math.min(1, t / 20) * Math.min(1, (L.frames - t) / 16);
    sky.fillStyle(0x12041e, 0.65 * dk); sky.fillRect(0, 0, 640, 360);
    for (let i = 0; i < 40; i++) { const x = (i * 97) % 640, y = (i * 53) % 300; sky.fillStyle(i % 3 ? C.pink : C.white, 0.6 * dk * (0.5 + 0.5 * Math.sin(t * 0.1 + i))); sky.fillRect(x, y, 2, 2); }
    if (!this.emShards) this.emShards = [];
    const n = t < L.gatherAt ? L.shards : t < L.crashAt ? L.shards : 0;
    for (let i = 0; i < L.shards; i++) {
      let s = this.emShards[i];
      if (!s || !s.scene) { s = this.emShards[i] = M.add.sprite(0, 0, 'em_crystal', 0).setOrigin(0.5); if (M.addWorld) M.addWorld(s); }
      s.setVisible(i < n);
      if (i >= n) continue;
      let p = this.emShardPos(L, i, t);
      if (t >= L.gatherAt && U.target) { const k = Math.min(1, (t - L.gatherAt) / 24); p = { x: p.x + (U.gx - p.x) * k, y: p.y + (U.gy - p.y) * k }; }
      s.setPosition(Math.round(p.x), Math.round(p.y)).setFrame((Math.floor(t / 2) + i * 3) % 24).setScale(0.8).setDepth(this.sprite.depth + 1);
      g.fillStyle(C.pink, 0.15); g.fillCircle(p.x, p.y, 12);
    }
    for (const B of U.beams) {
      const q = B.t / 10, w = 8 * (1 - q);
      g.lineStyle(w + 6, C.mag, 0.6 * (1 - q)); g.lineBetween(B.x0, B.y0, B.x1, B.y1);
      g.lineStyle(w, C.pink, 1 - q); g.lineBetween(B.x0, B.y0, B.x1, B.y1);
      g.lineStyle(Math.max(1, w * 0.3), C.white, 1 - q); g.lineBetween(B.x0, B.y0, B.x1, B.y1); g.lineStyle(0);
    }
    // the giant crystal: FrakAssets' crystal at 4x
    if (!this.emBig || !this.emBig.scene) { this.emBig = M.add.sprite(0, 0, 'em_crystal', 0).setOrigin(0.5, 0.95); if (M.addWorld) M.addWorld(this.emBig); }
    const big = t >= L.crashAt - 10 && U.target && !(U.crashed && t > U.crashed + 2);
    this.emBig.setVisible(!!big);
    if (big) {
      const grow = Math.min(1, (t - (L.crashAt - 10)) / 10);
      this.emBig.setPosition(Math.round(U.gx), Math.round(U.gy)).setScale(4 * grow).setFrame(Math.floor(t / 2) % 24).setDepth(this.sprite.depth + 2);
      g.fillStyle(C.pink, 0.2 * grow); g.fillCircle(U.gx, U.gy + 20, 60 * grow);
    }
    if (U.crashed && t - U.crashed < 20) { const q = (t - U.crashed) / 20; g.lineStyle(6 * (1 - q) + 1, C.pink, 1 - q); g.strokeEllipse(U.gx, U.target ? U.target.y : this.y, 60 + 260 * q, 16 + 40 * q); g.lineStyle(0); }
    if (t >= L.frames - 1) { for (const s of this.emShards) s.setVisible(false); this.emBig.setVisible(false); sky.clear(); }
  }
}

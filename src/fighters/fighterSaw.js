// Fighter methods: LIMIT (def sawLimit.js) - the scrapyard kid with two chainsaws. His ENGINE: REV (`this.ltRev`)
// climbs with every saw hit he lands and while he holds REV & RIP, through three GEARS (`ltGear`) - every saw special
// GRINDS (bites over and over, holding them on the chain: `ltBite`) faster and harder the higher the gear. At full REV
// his down special is IGNITION: the engine takes him (`ltTransform`: `this.def` becomes THE CHAINSAW DEMON, its own
// sheets and moves, a cut-in - `ltDrawCut`), running on FUEL (`this.ltFuel`) that burns away every frame and comes
// back with every hit; light hits don't make it flinch (`ltArmoured`). Out of fuel the engine STALLS (`ltRevert`):
// back to himself, smoking and slow. Specials: REV & RIP / SAW SKID / EXHAUST ROCKET / GROUND SAW (+ IGNITION), and as
// the demon SAW STORM (a ring of chain flung out and back - `ltRing`) / DEMON RUSH / HELL ENGINE / HELL DIVE. Limit
// REDLINE (`redlineLimit`). Reached through the `def.show` hooks (fighterShow.js, kind 'saw'): sawSpecial / sawStep /
// sawTick / sawBonus / sawLanded / sawHurt / drawSaw / drawSawHud. Mixed into the Fighter class - `this` is he.
import { sfx } from '../audio/sfx.js';
import { FONT } from '../config.js';
import { burstHit, skyLayer, foesOf, spawnShot } from './showShot.js';
import { skinSheets } from './skins.js';

// spark / smoke / fire colours
const SPARK = [0xfff0a0, 0xffc83a, 0xff8a2a, 0xffffff];
const FIRE = [0xfff0a0, 0xffa82a, 0xff4a0a, 0x8a1404];
const SMOKE = [0x3a3640, 0x5a5660, 0x2a2630];
// the IGNITION cut-in: how its band grows and its lettering
const CUT = { band: 200, title: 'LIMIT', sub: 'CHAINSAW DEMON' };

/** LIMIT's own methods (attached to Fighter.prototype). */
export class FighterSaw {
  // ------------------------------------------------------------------ the engine
  /** His own numbers (`def.show`; the same in both forms). */
  ltS() { return this.def.show; }
  /** Which gear the engine is in (1-3), from REV. */
  ltGear() { const G = this.ltS().rev.gears, r = this.ltRev || 0; return 1 + (r >= G[0] ? 1 : 0) + (r >= G[1] ? 1 : 0); }
  /** Revs the engine up by n (not as the demon): a gear change pops up, full REV says so. */
  ltAddRev(n) {
    if (this.ltDemon) return;
    const S = this.ltS().rev, was = this.ltRev || 0, g0 = this.ltGear();
    this.ltRev = Math.min(S.max, was + n); this.ltRevAt = this.age;
    const g1 = this.ltGear(), M = this.match;
    if (M.demo) return;
    if (this.ltRev >= S.max && was < S.max) { M.popText(this, 'REDLINE! DOWN+K', '#ff4a0a'); sfx('saw', 0.6, 1.5); sfx('limitready', 0.4, 1.3); }
    else if (g1 > g0) { M.popText(this, 'GEAR ' + g1, '#ffa83a'); sfx('saw', 0.45, 1 + 0.15 * g1); }
  }
  /** Something to happen `wait` frames from now (his own little queue, stepped by sawTick). */
  ltLater(wait, fn) { (this.ltQ = this.ltQ || []).push({ at: this.age + wait, fn }); }
  /** A burst of particles at x, y in `cols` (sparks fly, smoke drifts up, fire rises). */
  ltBurst(x, y, n, cols, sp = 2.4, up = 0, life = 18, size = 2, grav = 0.12) {
    const R = Math.random;
    for (let i = 0; i < n; i++) {
      const a = R() * Math.PI * 2, v = sp * (0.4 + R() * 0.8);
      this.match.particles.push({ x, y, vx: Math.cos(a) * v, vy: Math.sin(a) * v - up, life: life * (0.6 + R() * 0.6), color: cols[(R() * cols.length) | 0], size, grav, drag: 0.94 });
    }
  }
  /** Where his saws are (the front fist, a little ahead). */
  ltSawAt() { return { x: this.x + this.facing * 26, y: this.y - 30 }; }

  // ------------------------------------------------------------------ the grind
  /** One bite of the chain: hits every foe whose body is in the box (x1..x2, y1..y2) with h - each once per `id` -
   *  and holds them on the saw (most of the knockback cancelled, drawn toward its middle). Returns how many it bit. */
  ltGrind(x1, y1, x2, y2, h, id, label, hold = true) {
    const M = this.match, cx = (x1 + x2) / 2, cy = (y1 + y2) / 2; let n = 0;
    for (const o of foesOf(this)) {
      if (o.isIntangible()) continue;
      const b = o.hurtbox();
      if (b.x2 < x1 || b.x1 > x2 || b.y2 < y1 || b.y1 > y2) continue;
      const key = id + ':' + o.slot; if (M.hits.has(key)) continue; M.hits.add(key);
      M.applyHit(o, { h, owner: this, facing: this.facing, id, pillar: true, label }, this.x);
      if (hold && o.alive) { o.lx *= 0.25; o.ly *= 0.25; o.x += (cx - o.x) * 0.25; o.y += (cy + 20 - o.y) * 0.15; }
      const c = o.center(); this.ltBurst(c.x, c.y, 5, SPARK, 2.8); n++;
    }
    return n;
  }
  /** A bite in a box given like a hitbox ([x, y, w, h] from his feet, facing his way). */
  ltBite(box, h, id, label, hold) {
    const [bx, by, bw, bh] = box, x1 = this.facing > 0 ? this.x + bx : this.x - bx - bw;
    return this.ltGrind(x1, this.y + by, x1 + bw, this.y + by + bh, h, id, label, hold);
  }
  /** A move's grind for this frame: a bite every `every[gear]` frames from `grindFrom` to `grindTo` (in `box`, or round
   *  him in `r` - EXHAUST ROCKET), the last one `final` (thrown, not held). Sparks fly off the saws while it runs. */
  ltGrindStep(m, label, every) {
    const t = this.t; if (t < m.grindFrom || t > m.grindTo) return;
    const ev = every || this.ltS().rev.every[this.ltGear() - 1], id = 'lt' + this.slot + ':' + this.attackId + ':';
    const last = t === m.grindTo && m.final;
    const h = last ? { ...m.final, noCut: true } : m.tick;
    if (!last && (t - m.grindFrom) % ev !== 0) return;
    let n;
    if (m.r) { const c = this.center(); n = 0; burstHit(this, c.x, c.y, m.r, h, id + t, label); }
    else n = this.ltBite(m.box, h, id + t, label, !last);
    const s = this.ltSawAt(); this.ltBurst(s.x, s.y, 3, SPARK, 2.2, 0.6, 12, 1);
    if (n || t % 8 === 0) sfx('saw', 0.22, 1.3 + 0.1 * this.ltGear() + (last ? -0.4 : 0));
    if (last) sfx('slash', 0.5, 0.9);
  }

  // ------------------------------------------------------------------ specials
  /** His specials. Base: REV & RIP / SAW SKID / EXHAUST ROCKET / GROUND SAW, or IGNITION (down at full REV). As the
   *  demon: SAW STORM / DEMON RUSH / HELL ENGINE / HELL DIVE. */
  sawSpecial(c) {
    const D = this.ltDemon;
    if (c.up) {
      if (this.usedUpB) return false;
      this.usedUpB = true; this.startAttack('upb'); sfx('backfire', 0.7, D ? 0.7 : 1); return true;
    }
    if (c.down) {
      if (!D && (this.ltRev || 0) >= this.ltS().rev.max) { this.startAttack('ignite'); sfx('putt', 0.6, 0.8); return true; }
      this.startAttack('downB'); sfx('saw', 0.4, D ? 0.7 : 0.9); return true;
    }
    if (Math.abs(c.x) > 0.5) {
      if (!this.grounded && this.ltSkidUsed) return false;
      if (!this.grounded) this.ltSkidUsed = true;
      this.facing = Math.sign(c.x); this.ltRushN = 0; this.startAttack('sideB'); sfx('saw', 0.45, D ? 0.8 : 1.1); return true;
    }
    this.ltCh = 0; this.ltHeat = 0; this.ltCpuCh = this.isCpu ? 10 + Math.floor(Math.random() * 60) : 0;
    this.startAttack('neutralB'); sfx('saw', 0.4, D ? 0.7 : 0.9); return true;
  }

  /** Every frame of one of his specials (false = st_attack goes on with the usual hits and the end). */
  sawStep(m, c) {
    const t = this.t, n = this.moveName, F = this.facing, M = this.match, D = this.ltDemon;
    if (n === 'ignite') {                                                                    // IGNITION: choke, catch, take him
      this.vx *= 0.8; if (!this.grounded) this.vy = Math.min(this.vy, 0.6);
      if (t >= 10 && t < m.swapAt && t % 6 === 0) { sfx('putt', 0.5, 0.7 + t / 60); this.ltBurst(this.x - F * 10, this.y - 50, 4, SMOKE, 0.8, 0.6, 30, 3, -0.04); }
      if (t >= 26 && t < m.swapAt && t % 2 === 0) this.ltBurst(this.x, this.y - 30, 2, FIRE, 1.6, 1, 16, 2, -0.05);
      if (t === m.swapAt) { this.ltTransform(true); this.setState(this.grounded ? 'idle' : 'air'); return true; }
      return false;
    }
    if (n === 'upb') {                                                                       // EXHAUST ROCKET / HELL ENGINE
      if (t >= m.riseFrom && t <= m.riseTo) {
        this.vy = -m.rise * (1 - (t - m.riseFrom) / (m.riseTo - m.riseFrom + 8));
        const x = c ? c.x : 0; this.vx = Math.abs(x) > 0.3 ? Math.sign(x) * m.drift : this.vx * 0.85;
        this.ltBurst(this.x - F * 6, this.y - 8, D ? 4 : 2, FIRE, 1.2, -2.4, D ? 20 : 14, D ? 3 : 2, -0.02);
        if (t % 3 === 0) this.ltBurst(this.x - F * 6, this.y, 1, SMOKE, 0.6, -1, 30, 3, -0.03);
      }
      if (t === m.riseFrom) { M.shake(3, 6); sfx('backfire', 0.6, D ? 0.6 : 0.9); }
      this.ltGrindStep(m, D ? 'HELL ENGINE' : 'EXHAUST ROCKET', m.every);
      if (t >= m.frames) { this.setState(this.grounded ? 'idle' : 'helpless'); return true; }
      return false;
    }
    if (!D) {
      if (n === 'neutralB') {                                                                // REV & RIP
        if (t === m.chargeAt) {
          const held = this.isCpu ? this.ltCh < this.ltCpuCh : !!(c && c.held('special'));
          if (held && this.ltCh < m.maxCharge) {
            this.ltCh++; this.t--; this.ltAddRev(m.rev); if (!this.grounded) this.vy = Math.min(this.vy, 0.8);
            const s = this.ltSawAt(); if (this.ltCh % 3 === 0) this.ltBurst(s.x - F * 8, s.y - 20, 2, SPARK, 1.8, 1, 10, 1);
            if (this.ltCh % 12 === 0) sfx('saw', 0.35, 1 + 0.12 * this.ltGear());
            if ((this.ltRev || 0) >= this.ltS().rev.max) {                                    // at the limiter: it starts to cook
              this.ltHeat = (this.ltHeat || 0) + 1;
              if (this.ltHeat % 4 === 0) this.ltBurst(this.x - F * 10, this.y - 52, 2, SMOKE, 0.6, 0.8, 26, 3, -0.04);
              if (this.ltHeat >= m.overheat.after) { this.ltOverheat(m.overheat); return true; }
            }
            return true;
          }
        }
        this.ltGrindStep(m, 'REV & RIP');
        if (t >= m.grindFrom && t <= m.grindTo) this.vx = F * 0.6;
        return false;
      }
      if (n === 'sideB') {                                                                   // SAW SKID
        if (t >= m.grindFrom && t <= m.grindTo) {
          this.vx = F * m.skid * (1 - (t - m.grindFrom) / 34); if (!this.grounded) this.vy = Math.min(this.vy, 1);
          if (this.grounded && t % 2 === 0) this.ltBurst(this.x + F * 34, this.y - 2, 3, SPARK, 2.6, 1.6, 14, 1, 0.16);
        }
        this.ltGrindStep(m, 'SAW SKID');
        if (t === 29) { this.vy = this.grounded ? -3.2 : Math.min(this.vy, -2); sfx('slash', 0.5, 1.2); }
        return false;
      }
      if (n === 'downB') {                                                                   // GROUND SAW (or a plunge from the air)
        if (t === m.plungeAt && !this.grounded) {
          this.ltSinkN = (this.ltSinkN || 0) + 1;
          if (this.ltSinkN < 70) {
            this.t--; this.vy = m.sink; this.vx *= 0.8;
            if (this.ltSinkN % 3 === 0) this.ltBite([-14, -10, 44, 24], { ...m.tick, angle: -60 }, 'ltsink' + this.attackId + ':' + this.ltSinkN, 'GROUND SAW', true);
            this.ltBurst(this.x, this.y + 4, 1, SPARK, 1, -2, 10, 1);
            return true;
          }
        }
        if (t === m.plungeAt) { this.ltSinkN = 0; M.shake(3, 6); sfx('clang', 0.5, 0.6); }
        if (t >= m.plungeAt && t <= m.grindTo && this.grounded) {
          this.ltBurst(this.x + F * 10, this.y - 2, 3, SPARK, 3, 2.6, 16, 1, 0.18);
          if (t % 4 === 0) this.ltBurst(this.x + F * 10, this.y - 2, 2, [0x8a5a3a, 0x6a4228, 0xd8ccb4], 2.4, 2.8, 22, 2, 0.2);   // splinters
        }
        this.ltGrindStep(m, 'GROUND SAW');
        return false;
      }
      return false;
    }
    // ---- THE DEMON
    if (n === 'neutralB') {                                                                  // SAW STORM
      if (t === m.throwAt) this.ltRing(m.ring);
      if (!this.grounded) this.vy = Math.min(this.vy, 1.2);
      return false;
    }
    if (n === 'sideB') {                                                                     // DEMON RUSH
      if (t >= m.rushFrom && t <= m.rushTo) {
        this.vx = F * m.speed; if (!this.grounded) this.vy = 0;
        this.ltBurst(this.x - F * 14, this.y - 40, 2, FIRE, 1, 0, 14, 2, -0.03);
        const last = t === m.rushTo, h = last ? { ...m.final, noCut: true } : m.tick;
        if (last || (t - m.rushFrom) % m.every === 0) {
          if (this.ltBite(m.box, h, 'ltrush' + this.slot + ':' + this.attackId + ':' + t, 'DEMON RUSH', !last)) sfx('saw', 0.3, 0.9);
        }
      }
      if (t > m.rushTo) this.vx *= 0.8;
      if (t >= m.chainFrom && t <= m.chainBy && (this.ltRushN || 0) < 1) {
        const again = this.isCpu ? t === m.chainFrom && Math.random() < 0.5 : !!(c && c.pressed('special'));
        if (again) { this.ltRushN = 1; this.startAttack('sideB'); sfx('saw', 0.5, 0.9); return true; }
      }
      return false;
    }
    if (n === 'downB') {                                                                     // HELL DIVE
      if (t === m.slamAt - 1 && !this.grounded) {
        this.ltSinkN = (this.ltSinkN || 0) + 1;
        if (this.ltSinkN < 80) { this.t--; this.vy = m.sink; this.vx *= 0.8; this.ltBurst(this.x, this.y - 30, 2, FIRE, 1, 2, 12, 2, -0.02); return true; }
      }
      if (t === m.slamAt) {
        this.ltSinkN = 0; burstHit(this, this.x, this.y - 10, m.r, { ...m.slam, noCut: true }, 'ltslam' + this.slot + ':' + this.attackId, 'HELL DIVE');
        M.shake(10, 14); sfx('bighit', 0.8, 0.6); sfx('backfire', 0.7, 0.5);
        this.ltBurst(this.x, this.y - 4, 24, FIRE, 4, 2.4, 24, 3, 0.05); this.ltBurst(this.x, this.y - 4, 10, SMOKE, 2, 1.4, 40, 4, -0.04);
        const P = m.pillars, gy = this.y;
        P.at.forEach((w, i) => this.ltLater(w, () => {
          for (const s of [-1, 1]) {
            const x = this.x + s * P.gap * (i + 1);
            burstHit(this, x, gy - 20, P.r, { ...P.hit, noCut: true }, 'ltpil' + this.slot + ':' + this.attackId + ':' + i, 'HELL DIVE');
            this.ltBurst(x, gy - 4, 14, FIRE, 2, 4.6, 26, 3, -0.04);
          }
          sfx('backfire', 0.4, 0.8 + 0.2 * i);
        }));
      }
      return false;
    }
    return false;
  }

  /** REV & RIP held too long at the limiter: the engine OVERHEATS and blows - it hurts him (`self`%) and throws
   *  everyone round him; REV drops to nothing. */
  ltOverheat(O) {
    const M = this.match, c = this.center();
    burstHit(this, c.x, c.y, O.r, { ...O.hit, noCut: true }, 'ltheat' + this.slot + ':' + this.age, 'OVERHEAT');
    if (M.mode === 'stamina') this.hp -= O.self; else this.percent = Math.min(999, this.percent + O.self);
    this.ltRev = 0; this.ltHeat = 0; this.ltBurst(c.x, c.y, 22, FIRE, 3.6, 1, 26, 3, 0.02); this.ltBurst(c.x, c.y - 10, 12, SMOKE, 1.6, 1, 50, 4, -0.03);
    M.shake(8, 12); sfx('backfire', 0.9, 0.6); sfx('bighit', 0.6, 0.7);
    if (!M.demo) M.popText(this, 'OVERHEAT!', '#ff4a0a');
    this.vy = -4; this.setState(this.grounded ? 'idle' : 'air');
  }

  /** SAW STORM: the chain flung out as a spinning ring of red-hot teeth - out ahead, slowing, hanging there grinding
   *  (`bites` every `every`), then whipping back to his hand, where it's gone. */
  ltRing(R) {
    const F = this.facing, M = this.match; let bites = 0, phase = 0;
    sfx('saw', 0.6, 1.3); sfx('whoosh', 0.4, 0.8);
    spawnShot(M, this, { name: 'SAW STORM', x: this.x + F * 28, y: this.y - 34, vx: F * R.speed, vy: 0, life: 200, solid: false, harmless: true,
      step: (q) => {
        if (!this.alive || this.state === 'respawn') { q.kill(); return false; }
        if (phase === 0) { q.vx *= R.slow; if (Math.abs(q.vx) < 0.6) { phase = 1; q.vx = 0; q.hang = 0; } }
        else if (phase === 1) { q.hang++; if (q.hang >= R.hang) phase = 2; }
        else {
          const tx = this.x, ty = this.y - 34, dx = tx - q.x, dy = ty - q.y, d = Math.hypot(dx, dy) || 1;
          q.vx = dx / d * R.back; q.vy = dy / d * R.back;
          if (d < 14) { q.kill(); return false; }
        }
        if (q.t % R.every === 0 && bites < R.bites + 1) {
          const last = bites === R.bites, h = last ? { ...R.final, noCut: true } : R.tick;
          if (this.ltGrind(q.x - R.r, q.y - R.r, q.x + R.r, q.y + R.r, h, 'ltring' + q.id + ':' + bites, 'SAW STORM', !last)) sfx('saw', 0.25, 1.5);
          if (phase > 0 || bites < R.bites - 1) bites++;
        }
        if (q.t % 2 === 0) this.ltBurst(q.x, q.y + R.r * 0.6, 1, SPARK, 1.4, 0.4, 10, 1);
        return true;
      },
      draw: (g, q) => this.ltDrawRing(g, q.x, q.y, R.r, q.t) });
  }
  /** The ring of chain: a dark band of links, red-hot teeth standing out round it, spinning, a molten core. */
  ltDrawRing(g, x, y, r, t) {
    g.fillStyle(0xff4a0a, 0.18); g.fillCircle(x, y, r + 6);
    g.lineStyle(4, 0x16161c, 1); g.strokeCircle(x, y, r); g.lineStyle(2, 0x4a4e5a, 1); g.strokeCircle(x, y, r);
    for (let i = 0; i < 12; i++) {
      const a = t * 0.5 + i * Math.PI / 6, ca = Math.cos(a), sa = Math.sin(a);
      g.fillStyle(i % 2 ? 0xffa82a : 0xff4a0a, 1);
      g.fillTriangle(x + ca * (r - 1), y + sa * (r - 1), x + ca * (r + 5) - sa * 2, y + sa * (r + 5) + ca * 2, x + Math.cos(a + 0.3) * (r + 1), y + Math.sin(a + 0.3) * (r + 1));
    }
    g.lineStyle(0); g.fillStyle(0xfff0a0, 0.8); g.fillCircle(x, y, 3);
  }

  // ------------------------------------------------------------------ the demon
  /** IGNITION / REDLINE: the engine takes him - THE CHAINSAW DEMON (its def, sheets and moves), fuel full, a blast of
   *  fire round him, and (`cut`) the cut-in while the world holds. */
  ltTransform(cut) {
    const base = this.def.base || this.def, M = this.match, S = this.ltS();
    this.def = base.demon; this.ltDemon = true; this.ltFuel = S.fuel.max; this.ltRev = 0; this.ltHeat = 0;
    this.sheets = skinSheets(this.scene, this.def, this.skin);
    if (this.state === 'attack' && this.def.moves[this.moveName]) this.move = this.def.moves[this.moveName];
    const B = base.moves.ignite.blast, c = this.center();
    burstHit(this, c.x, c.y, B.r, { ...B, noCut: true }, 'ltign' + this.slot + ':' + this.age, 'IGNITION');
    this.ltBurst(c.x, c.y, 30, FIRE, 4.4, 1, 30, 3, -0.02); this.ltBurst(c.x, c.y, 12, SMOKE, 2, 1, 50, 4, -0.03);
    M.shake(8, 12); sfx('backfire', 0.9, 0.5); sfx('roar', 0.6, 1.2); sfx('saw', 0.7, 0.7);
    if (cut && !M.demo && !M.frozen) { M.frozen = base.moves.ignite.cutLen; M.psychoCut = { f: this, t: 0, len: base.moves.ignite.cutLen, draw: this.ltDrawCut, end: this.ltEndCut }; }
    else if (!M.demo) M.popText(this, 'CHAINSAW DEMON!', '#ff4a0a');
  }
  /** Out of fuel (or KO'd): back to himself. `stall` = the engine died - he's slowed and smoking for a moment. */
  ltRevert(stall) {
    const base = this.def.base || this.def, M = this.match, S = this.ltS();
    this.def = base; this.ltDemon = false; this.ltFuel = 0;
    this.sheets = skinSheets(this.scene, this.def, this.skin);
    if (this.state === 'attack') this.setState(this.grounded ? 'idle' : 'air');
    if (!stall) return;
    this.ltStallUntil = this.age + S.fuel.stall; this.demonSpeed = S.fuel.stallSpeed;
    const c = this.center(); this.ltBurst(c.x, c.y - 10, 16, SMOKE, 1.6, 1, 50, 4, -0.03);
    sfx('putt', 0.7, 0.5); sfx('backfire', 0.5, 0.4);
    if (!M.demo) M.popText(this, 'STALLED...', '#9a94a8');
  }
  /** THE DEMON shrugs off light hits: anything under `armour`% lands but doesn't make it flinch (asked by
   *  fighterLastSeen's armoured() with the hit). */
  ltArmoured(hb) {
    return !!(this.ltDemon && hb && hb.h && !hb.h.grab && (hb.h.dmg || 0) < this.ltS().armour && this.state !== 'limit');
  }

  // ------------------------------------------------------------------ hooks
  /** Every frame: his queue, the stall, fuel burning down (and out), REV idling down, the engine's smoke and fire. */
  sawTick() {
    const S = this.ltS(), M = this.match, F = this.facing;
    if (this.ltQ && this.ltQ.length) { const due = this.ltQ.filter((q) => q.at <= this.age); this.ltQ = this.ltQ.filter((q) => q.at > this.age); due.forEach((q) => q.fn()); }
    if (this.grounded) this.ltSkidUsed = false;
    if (this.state === 'respawn') { if (this.ltDemon) this.ltRevert(false); this.ltRev = 0; }
    if (this.ltStallUntil) {
      if (this.age >= this.ltStallUntil) { this.ltStallUntil = 0; this.demonSpeed = 1; }
      else if (this.age % 5 === 0) this.ltBurst(this.x - F * 10, this.y - 52, 1, SMOKE, 0.4, 0.8, 34, 3, -0.03);
    }
    if (this.ltDemon) {
      if (this.state !== 'limit' && !M.frozen) this.ltFuel -= S.fuel.drain;
      if (this.ltFuel <= 0 && this.state !== 'limit') this.ltRevert(true);
      else if (this.age % 3 === 0) this.ltBurst(this.x - F * 8 + (Math.random() - 0.5) * 8, this.y - 60, 1, FIRE, 0.5, 1.4, 14, 2, -0.04);   // fire off the stacks
    } else {
      if ((this.ltRev || 0) > 0 && this.state !== 'attack' && this.age - (this.ltRevAt || 0) > S.rev.idleAfter) this.ltRev = Math.max(0, this.ltRev - S.rev.idleDecay);
      if (this.age % 40 === 0 && this.state !== 'respawn') this.ltBurst(this.x - F * 9, this.y - 52, 1, SMOKE, 0.3, 0.7, 30, 2, -0.03);   // the engine ticking over
      if ((this.ltRev || 0) >= S.rev.max && this.age % 4 === 0) { const s = this.ltSawAt(); this.ltBurst(s.x, s.y, 1, SPARK, 1, 0.8, 10, 1); }
    }
  }
  /** His hits land harder in a higher gear. */
  sawBonus() { if (this.ltDemon) return null; const g = this.ltGear(); return g > 1 ? { dmg: this.ltS().rev.bonus[g - 1], kb: 1 } : null; }
  /** A hit landed: REV up (a grind tick less), or - as the demon - FUEL back. A normal that lands brings the other
   *  chainsaw hand in after it (`ltTwin`). */
  sawLanded(t, hb) {
    const S = this.ltS();
    if (hb && hb.id === this.attackId && this.state === 'attack' && this.move && !this.move.show && !hb.grab && hb.h && hb.h.dmg) this.ltTwin(t, hb.h);
    if (this.ltDemon) { this.ltFuel = Math.min(S.fuel.max, this.ltFuel + S.fuel.perHit); return; }
    const tick = hb && typeof hb.id === 'string' && hb.id.startsWith('lt') && hb.h && hb.h.base < 2;
    this.ltAddRev(tick ? S.rev.perTick : S.rev.perHit);
  }
  /** TWIN SAW: his other chainsaw hand bites `twin.delay` frames after a normal lands - once per move and foe -
   *  `twin.dmg` of its damage, the same angle, `twin.kb` of its knockback, sparks and the chain's scream. */
  ltTwin(o, h) {
    const T = this.ltS().twin, key = this.attackId + ':' + o.slot; if (this.ltTwinKey === key) return; this.ltTwinKey = key;
    const id = 'lttwin' + this.slot + ':' + key;
    this.ltLater(T.delay, () => {
      if (!o.alive || o.state === 'respawn' || !this.alive) return;
      const hit = { dmg: Math.max(1, Math.round(h.dmg * T.dmg)), angle: h.angle, base: (h.base || 0) * T.kb, growth: (h.growth || 0) * T.kb, noCut: true };
      this.match.applyHit(o, { h: hit, owner: this, facing: this.facing, id, pillar: true, label: 'TWIN SAW' }, this.x);
      const c = o.center(); this.ltBurst(c.x, c.y, 6, SPARK, 3, 0.4, 14, 1); sfx('saw', 0.22, 1.7);
    });
  }
  /** He was hurt: the engine loses a little REV. */
  sawHurt(dmg) { if (!this.ltDemon && this.ltRev) this.ltRev = Math.max(0, this.ltRev - dmg * this.ltS().rev.hurt); }

  // ------------------------------------------------------------------ drawing
  /** Round him: the demon's furnace glow and the heat off it; at full REV the saws throw a hot shimmer. */
  drawSaw(g) {
    if (this.state === 'respawn' || this.eliminated) return;
    const f = this.age, c = this.center ? this.center() : { x: this.x, y: this.y - 26 };
    if (this.ltDemon) {
      const k = 0.5 + 0.5 * Math.sin(f * 0.3);
      g.fillStyle(0xff4a0a, 0.08 + 0.06 * k); g.fillCircle(c.x + this.facing * 2, c.y - 2, 26 + 4 * k);
      g.fillStyle(0xffa82a, 0.12 + 0.08 * k); g.fillCircle(c.x + this.facing * 2, c.y - 2, 9);
    } else if ((this.ltRev || 0) >= this.ltS().rev.max) {
      const s = this.ltSawAt(), k = f % 6 < 3 ? 1 : 0.6;
      g.fillStyle(0xff8a2a, 0.16 * k); g.fillCircle(s.x, s.y, 16);
    }
  }
  /** His meter on the player plate: REV in three gears (base), or the demon's FUEL burning down. */
  drawSawHud(g, x, y, frame) {
    const S = this.ltS(), bx = x + 64, by = y + 2, W = 46, D = this.ltDemon;
    g.fillStyle(0x000000, 0.7); g.fillRect(bx - 2, by - 1, W + 4, 10);
    if (D) {
      const k = Math.max(0, this.ltFuel / S.fuel.max);
      g.fillStyle(0x2a0a04, 1); g.fillRect(bx, by + 1, W, 6);
      g.fillStyle(k < 0.25 && frame % 10 < 5 ? 0xffffff : 0xff4a0a, 1); g.fillRect(bx, by + 1, Math.round(W * k), 6);
      g.fillStyle(0xffa82a, 1); g.fillRect(bx, by + 1, Math.round(W * k), 2);
    } else {
      const r = (this.ltRev || 0) / S.rev.max, full = r >= 1, G = S.rev.gears.map((v) => v / S.rev.max);
      const cols = [0xa03a0a, 0xf06a14, 0xffc83a];
      g.fillStyle(0x16141a, 1); g.fillRect(bx, by + 1, W, 6);
      [0, G[0], G[1]].forEach((s, i) => {
        const e = i < 2 ? G[i] : 1, a = Math.max(0, Math.min(r, e) - s);
        g.fillStyle(full ? (frame % 8 < 4 ? 0xffffff : 0xff4a0a) : cols[i], 1); g.fillRect(bx + Math.round(W * s), by + 1, Math.round(W * a), 6);
      });
      g.fillStyle(0x000000, 1); for (const s of G) g.fillRect(bx + Math.round(W * s), by, 1, 8);
    }
    if (!this.ltHudText || !this.ltHudText.scene) { this.ltHudText = this.match.add.text(0, 0, '', { fontFamily: FONT, fontSize: '5px', color: '#ffffff', stroke: '#060508', strokeThickness: 2 }).setOrigin(0, 0.5).setDepth(12); this.match.addUI(this.ltHudText); }
    const full = !D && (this.ltRev || 0) >= S.rev.max;
    this.ltHudText.setText(D ? 'FUEL' : full ? (frame % 20 < 10 ? 'DOWN K' : 'IGNITE') : 'GEAR ' + this.ltGear()).setPosition(bx + W + 4, by + 4).setVisible(!this.eliminated);
  }

  /** The IGNITION cut-in (MatchScene calls it in the freeze with the overlay): a black band slams in, saw teeth run
   *  along its edges, fire licks up from below, and his name burns in over CHAINSAW DEMON. */
  ltDrawCut(o, C) {
    const m = this.match;
    if (!m.ltCutSet || !m.ltCutSet.g.scene) {
      const mk = (size, col) => { const t = m.add.text(0, 0, '', { fontFamily: FONT, fontSize: size + 'px', color: col, stroke: '#060508', strokeThickness: 4 }).setOrigin(0.5).setDepth(46).setVisible(false); m.addUI(t); return t; };
      const g = m.add.graphics().setDepth(44); m.addUI(g);
      m.ltCutSet = { g, a: mk(34, '#ffffff'), b: mk(12, '#ffa83a') };
    }
    const T = m.ltCutSet, q = T.g, t = C.t, L = C.len, W = 640, H = 360, cy = H / 2;
    const inK = Math.min(1, t / 6), out = t > L - 8 ? (t - (L - 8)) / 8 : 0, band = CUT.band * inK * (1 - out);
    q.clear();
    q.fillStyle(0x060404, 0.95); q.fillRect(0, cy - band / 2, W, band);
    for (let i = 0; i < 18; i++) {                                                         // fire licking up from below
      const x = ((i * 53 + t * 7) % (W + 60)) - 30, h = 30 + ((i * 37 + t * 5) % 50);
      q.fillStyle(FIRE[i % 3], 0.5); q.fillTriangle(x - 16, cy + band / 2, x + 16, cy + band / 2, x + ((t + i) % 2 ? 4 : -4), cy + band / 2 - h * inK * (1 - out));
    }
    for (let i = 0; i < W / 10 + 2; i++) {                                                 // saw teeth running along both edges
      const x = ((i * 10 + t * 6) % (W + 20)) - 10;
      q.fillStyle(0xd8dce6, 1); q.fillTriangle(x, cy - band / 2, x + 8, cy - band / 2, x + 8, cy - band / 2 - 6);
      q.fillTriangle(W - x, cy + band / 2, W - x - 8, cy + band / 2, W - x - 8, cy + band / 2 + 6);
    }
    for (let i = 0; i < 10; i++) { const y = cy - band / 2 + 14 + i * (band - 28) / 9; q.fillStyle(0xff4a0a, 0.18); q.fillRect(0, y, W, 1); }   // speed lines
    const show = band > 60, shake = t < 20 ? (t % 2 ? 2 : -2) : 0;
    T.a.setText(CUT.title).setPosition(W / 2 + shake, cy - 12).setVisible(show).setAlpha(Math.min(1, (t - 4) / 6));
    T.b.setText(CUT.sub).setPosition(W / 2 - shake, cy + 22).setVisible(show && t > 12);
  }
  /** The cut-in is over: its band and lettering away. */
  ltEndCut() { const T = this.match.ltCutSet; if (!T || !T.g.scene) return; T.g.clear(); T.a.setVisible(false); T.b.setVisible(false); }

  // ------------------------------------------------------------------ Limit: REDLINE
  /** REDLINE (Limit, `type: 'redline'`): the sky burns red, he becomes the demon if he isn't one (fuel topped up), revs
   *  at the limiter, then lunges from foe to foe in `range` (`bites` held bites a lunge), and brings both saws down on
   *  all of them at once (`final`). */
  redlineLimit(L) {
    const t = this.t, M = this.match;
    if (t === 1 || !this.ltRed) {
      if (!this.ltDemon) this.ltTransform(false);
      this.ltRed = { x: this.x, y: this.y, foes: foesOf(this).filter((o) => Math.abs(o.x - this.x) < L.range.x && Math.abs(o.y - this.y) < L.range.y) };
      sfx('limit', 0.8, 0.8); sfx('saw', 0.8, 0.7);
    }
    const R = this.ltRed, sk = skyLayer(this); this.invincible = Math.max(this.invincible, 2); this.vx = this.vy = 0; this.ltFuel = this.ltS().fuel.max;
    const a = Math.min(1, t / 12) * (t > L.frames - 12 ? (L.frames - t) / 12 : 1);
    sk.clear(); sk.fillStyle(0x6a0804, 0.6 * a); sk.fillRect(0, 0, 640, 360);
    for (let i = 0; i < 8; i++) { sk.fillStyle(0xff4a0a, 0.18 * a); sk.fillRect(0, ((i * 47 + t * 9) % 380) - 10, 640, 2); }
    for (const o of R.foes) if (o.alive && o.state !== 'respawn' && t < L.chopAt) { o.hitstop = Math.max(o.hitstop || 0, 2); o.lx = o.ly = o.vx = o.vy = 0; }
    if (t < L.goAt) {                                                                        // the rev at the limiter
      if (t % 3 === 0) { const s = this.ltSawAt(); this.ltBurst(s.x, s.y - 20, 3, SPARK, 2.4, 1, 12, 1); }
      if (t % 10 === 0) sfx('saw', 0.5, 0.8 + t / 50);
    }
    const live = R.foes.filter((o) => o.alive && o.state !== 'respawn'), i = (t - L.goAt) / L.every;
    if (t >= L.goAt && Number.isInteger(i) && i < L.lunges) {
      const o = live[i % Math.max(1, live.length)];
      if (o) {
        const s = i % 2 ? 1 : -1; this.x = o.x - s * 26; this.y = o.y; this.facing = s;
        for (let b = 0; b < L.bites; b++) this.ltLater(b * 3, () => {
          if (!o.alive || o.state === 'respawn') return;
          M.applyHit(o, { h: L.bite, owner: this, facing: this.facing, id: 'ltred' + this.slot + ':' + t + ':' + b + ':' + o.slot, pillar: true, label: 'REDLINE' }, this.x);
          o.lx = o.ly = 0; const c = o.center(); this.ltBurst(c.x, c.y, 6, SPARK, 3, 0.4, 14, 1);
        });
      } else this.x += this.facing * 18;
      this.ltBurst(this.x, this.y - 30, 8, FIRE, 2.6, 0.6, 16, 2, -0.02); sfx('saw', 0.5, 1 + 0.06 * i); M.shake(3, 4);
    }
    if (t === L.chopAt - 8) { this.x = R.x; this.y = R.y; }
    if (t === L.chopAt) {                                                                    // the chop
      for (const o of live) {
        M.applyHit(o, { h: { ...L.final, noCut: true }, owner: this, facing: Math.sign(o.x - this.x) || this.facing, id: 'ltredF' + this.slot + ':' + o.slot, pillar: true, label: 'REDLINE' }, this.x);
        const c = o.center(); this.ltBurst(c.x, c.y, 18, FIRE, 4, 1, 26, 3, 0.02);
      }
      this.ltBurst(this.x, this.y - 4, 30, FIRE, 5, 2, 30, 3, 0.04); M.shake(16, 22); sfx('bighit', 1, 0.5); sfx('backfire', 1, 0.5);
      if (!M.demo) M.popText(this, 'REDLINE!', '#ff4a0a');
    }
    if (t >= L.frames) { sk.clear(); this.ltRed = null; this.invincible = 30; this.setState(this.grounded ? 'idle' : 'air'); }
  }
}

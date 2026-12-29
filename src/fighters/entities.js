import { n64, n64For } from './n64Draw.js';
import { drawThemeFireball,drawThemeBolt,drawThemeSword,drawThemePool } from './skinThemeFx.js';
import { drawMasterSwordHilt } from './masterSword.js';
// Things fighters create: fireballs and summoned souls.
import { sfx } from '../audio/sfx.js';
import { skinInfo, minionTexture } from './skins.js';

let nextId = 100000;

// Soul Summoner's summoned soul: the designer's burning skull flame, animated by
// tools/sprites/soul_minion.py into a 12-frame wildly flickering loop (60x68 frames). Drawn a bit smaller than a fighter.
const SOUL_SCALE = 0.7;
const SOUL_ORIGIN = { x: 23 / 60, y: 45 / 68 };   // the skull's centre sits on the soul's position

// --- costume shapes (skins.js `style`) -------------------------------------------------------
// A rose seen from above: rings of petals around a curled centre, turning as it flies.
function drawRose(g, x, y, r, spin, P, open = 1) {
  g.fillStyle(P.shade, 1);                                              // two leaves behind it
  for (const s of [-1, 1]) g.fillEllipse(x + Math.cos(spin + s * 2.4) * r * 0.95, y + Math.sin(spin + s * 2.4) * r * 0.95, r * 0.9, r * 0.5);
  g.fillStyle(P.outline, 1); g.fillCircle(x, y, r * (0.75 + 0.3 * open) + 1);
  const rings = [[r * open, 6, P.deep], [r * 0.7 * (0.5 + open / 2), 5, P.mid], [r * 0.42, 4, P.light]];
  rings.forEach(([rr, n, c], k) => {
    for (let i = 0; i < n; i++) { const a = spin * (k % 2 ? -1 : 1) + (i / n) * Math.PI * 2 + k * 0.4; g.fillStyle(c, 1); g.fillCircle(x + Math.cos(a) * rr * 0.55, y + Math.sin(a) * rr * 0.55, rr * 0.5); }
  });
  g.fillStyle(P.core, 1); g.fillCircle(x, y, Math.max(1, r * 0.18));
  g.lineStyle(1, P.deep, 1); g.beginPath(); g.arc(x, y, r * 0.28, spin, spin + 3.6); g.strokePath();   // the spiral at its heart
}
// 1-BIT: a possessed skull - black with a hard white outline, hollow eyes with pinprick pupils.
// Every few frames it inverts, like a glitching screen.
function drawSkull(g, x, y, r, dir, t) {
  const inv = (t >> 2) % 6 === 0, B = inv ? 0xf4f4f0 : 0x0e0e10, W = inv ? 0x0e0e10 : 0xf4f4f0;
  const j = (t % 9 === 0) ? (dir > 0 ? 1 : -1) : 0;                    // a twitch now and then
  g.fillStyle(W, 1); g.fillRect(x - r - 1 + j, y - r - 1, r * 2 + 2, r * 1.5 + 2); g.fillRect(x - r * 0.6 - 1 + j, y + r * 0.5 - 1, r * 1.2 + 2, r * 0.6 + 2);
  g.fillStyle(B, 1); g.fillRect(x - r + j, y - r, r * 2, r * 1.5); g.fillRect(x - r * 0.6 + j, y + r * 0.5, r * 1.2, r * 0.6);
  const ex = Math.max(2, Math.round(r * 0.45));
  for (const s of [-1, 1]) {                                           // hollow eyes, pupils glaring forward
    g.fillStyle(W, 1); g.fillRect(x + s * r * 0.45 - ex / 2 + j, y - r * 0.35, ex, ex);
    g.fillStyle(B, 1); g.fillRect(x + s * r * 0.45 - ex / 2 + 1 + j, y - r * 0.35 + 1, ex - 2, ex - 2);
    g.fillStyle(W, 1); g.fillRect(x + s * r * 0.45 + dir + j, y - r * 0.35 + ex / 2 - 1, 1, 1);
  }
  g.fillStyle(W, 1); for (let k = -1; k <= 1; k++) g.fillRect(x + k * r * 0.35 + j, y + r * 0.6, 1, r * 0.4);   // teeth
  for (let i = 1; i <= 3; i++) {                                       // a torn, dithered trail of static
    const tx = x - dir * (r + i * 4);
    for (let yy = -r + 1; yy < r; yy += 2) if (((yy + i + t) & 1) === 0) { g.fillStyle(i % 2 ? W : B, 1 - i * 0.25); g.fillRect(tx + ((yy * 7 + t) % 3), y + yy, 2, 1); }
  }
}

export class Fireball {
  constructor(match, owner, k) {
    const fb = owner.def.moves.fireball;
    this.match = match; this.owner = owner; this.k = k;
    this.x = owner.x + owner.facing * (owner.def.handOffset.x + 6);
    this.y = owner.y + owner.def.handOffset.y + 4;
    this.dir = owner.facing;
    this.vx = this.dir * (fb.speed + 1.6 * k);
    this.r = 5 + 8 * k;
    this.dmg = Math.round(fb.minDmg + (fb.maxDmg - fb.minDmg) * k);
    this.life = fb.life + Math.round(30 * k);
    this.id = nextId++;
    this.alive = true; this.t = 0;
    this.g = match.add.graphics();
    match.addWorld(this.g);
  }
  hitbox() {
    return {
      x1: this.x - this.r, x2: this.x + this.r, y1: this.y - this.r, y2: this.y + this.r,
      h: { dmg: this.dmg, angle: 32, base: 2.2 + 2.6 * this.k, growth: 2.0 + 4.0 * this.k },
      owner: this.owner, id: this.id, facing: this.dir, projectile: this,
    };
  }
  step() {
    this.t++;
    this.x += this.vx;
    this.y += Math.sin(this.t * 0.25) * 0.4;
    if (this.t % 3 === 0) this.match.puff(this.x - this.dir * this.r, this.y, this.t % 6 ? this.owner.pal.light : this.owner.pal.deep, 1);
    // fizzles against the island's sides
    const P = this.match.stage.platforms[0];
    if (this.x > P.x1 && this.x < P.x2 && this.y > P.y + 2 && this.y < P.bottom) this.kill();
    if (--this.life <= 0) this.kill();
  }
  kill() { if (!this.alive) return; this.alive = false; this.match.puff(this.x, this.y, this.owner.pal.light, 8); this.g.destroy(); }
  render() {
    if (!this.alive) return;
    const g = this.g, r = this.r, x = Math.round(this.x), y = Math.round(this.y);
    const pulse = this.t % 4 < 2 ? 1 : 0;
    g.clear();
    const P = this.owner.pal;
    if(drawThemeFireball(this,g,x,y,r))return;
    if (this.owner.style === 'onebit') { drawSkull(g, x, y, r + 1, this.dir, this.t); return; }
    g.fillStyle(P.deep, 1); g.fillRect(x - r - pulse, y - r + 1, r * 2 + pulse * 2, r * 2 - 2); g.fillRect(x - r + 1, y - r - pulse, r * 2 - 2, r * 2 + pulse * 2);
    g.fillStyle(P.light, 1); g.fillRect(x - r * 0.65, y - r * 0.65, r * 1.3, r * 1.3);
    g.fillStyle(P.core, 1); g.fillRect(x - r * 0.3 + this.dir * 2, y - r * 0.3, r * 0.6, r * 0.6);
    // trailing tail
    g.fillStyle(P.deep, 0.8); g.fillRect(x - this.dir * (r + 6), y - r * 0.4, 6 * this.dir > 0 ? 6 : 6, r * 0.8);
  }
}

// An energy bolt fired from a staff gem (Mr Wake's Drifting Soul).
// `spec` comes from the move data: speed, life, w, h, homing, hit { dmg, angle, base, growth }.
export class EnergyBolt {
  constructor(match, owner, spec) {
    this.match = match; this.owner = owner; this.spec = spec;
    this.dir = owner.facing;
    this.x = owner.x + owner.facing * (owner.def.handOffset.x + 4);
    this.y = owner.y + owner.def.handOffset.y;
    this.vx = this.dir * spec.speed; this.vy = 0;
    this.life = spec.life; this.t = 0; this.alive = true; this.id = nextId++;
    this.color = owner.fxColor;
    this.g = match.add.graphics();
    match.addWorld(this.g);
    sfx('djump', 0.4, spec.homing ? 0.6 : 1.4);
  }
  hitbox() {
    const w = this.spec.w, h = this.spec.h;
    return { x1: this.x - w / 2, x2: this.x + w / 2, y1: this.y - h / 2, y2: this.y + h / 2, h: this.spec.hit, owner: this.owner, id: this.id, facing: this.dir, projectile: this };
  }
  step() {
    this.t++;
    if (this.spec.homing) {
      // curve toward the nearest opponent's height
      let best = null, bd = 1e9;
      for (const f of this.match.fighters) {
        if (!f.alive || f.team === this.owner.team) continue;
        const d = Math.abs(f.x - this.x); if (d < bd) { bd = d; best = f; }
      }
      if (best) this.vy = Phaser.Math.Clamp(this.vy + Math.sign(best.y - 28 - this.y) * this.spec.homing, -2.5, 2.5);
    }
    this.x += this.vx; this.y += this.vy;
    if (this.t % 3 === 0) this.match.puff(this.x - this.dir * this.spec.w / 2, this.y, this.t % 6 ? this.owner.pal.light : this.owner.pal.deep, 1);
    const P = this.match.stage.platforms[0];
    if (this.x > P.x1 && this.x < P.x2 && this.y > P.y + 2 && this.y < P.bottom) this.kill();
    if (--this.life <= 0) this.kill();
  }
  kill() { if (!this.alive) return; this.alive = false; this.match.puff(this.x, this.y, this.owner.pal.light, 8); this.g.destroy(); }
  render() {
    if (!this.alive) return;
    const g = this.g, w = this.spec.w, h = this.spec.h, x = Math.round(this.x), y = Math.round(this.y);
    const p = this.t % 4 < 2 ? 1 : 0;
    g.clear();
    const P = this.owner.pal;
    if(drawThemeBolt(this,g,x,y,w,h))return;
    if (this.owner.style === 'rose') {                    // Rosebud: a thrown rose, spinning as it flies
      g.lineStyle(2, P.shade, 1); g.lineBetween(x - this.dir * 4, y, x - this.dir * (w / 2 + 8), y + 2);   // its stem
      drawRose(g, x, y, Math.max(w, h) * 0.55, this.t * 0.3 * this.dir, P);
      return;
    }
    g.fillStyle(P.outline, 1); g.fillRect(x - w / 2 - 1, y - h / 2 - 1 + p, w + 2, h + 2 - p * 2);
    g.fillStyle(P.mid, 1); g.fillRect(x - w / 2, y - h / 2 + p, w, h - p * 2);
    g.fillStyle(P.light, 1); g.fillRect(x - w / 3, y - h / 3, (w * 2) / 3, (h * 2) / 3);
    g.fillStyle(P.core, 1); g.fillRect(x - w / 8 + this.dir * w / 6, y - h / 6, w / 4, h / 3);
    g.fillStyle(P.mid, 0.7); g.fillRect(this.dir > 0 ? x - w / 2 - 8 : x + w / 2, y - h / 4, 8, h / 2);   // trail
  }
}

// Mr Wake's Shadow Pool: a puddle of his blob body left on the ground. Opponents who step in are slowed
// (the slow keeps refreshing while they stand in it, then lasts `slow` frames after they leave).
export class ShadowPool {
  constructor(match, owner, spec) {
    this.match = match; this.owner = owner; this.spec = spec;
    this.x = owner.x; this.w = spec.width; this.life = spec.life; this.t = 0; this.alive = true;
    // settle on the platform under him (a pool cast in the air drips down)
    let best = null;
    for (const p of match.stage.platforms) if (this.x >= p.x1 && this.x <= p.x2 && p.y >= owner.y - 2 && (!best || p.y < best.y)) best = p;
    if (!best) { this.alive = false; return; }
    this.y = best.y;
    const pf = best; this.x1 = Math.max(pf.x1, this.x - this.w / 2); this.x2 = Math.min(pf.x2, this.x + this.w / 2);
    this.g = match.add.graphics();
    match.addWorld(this.g);
    sfx('curse', 0.5, 0.7);
  }
  step() {
    if (!this.alive) return;
    this.t++;
    for (const f of this.match.fighters) {
      if (!f.alive || f.team === this.owner.team) continue;
      if (f.x >= this.x1 && f.x <= this.x2 && Math.abs(f.y - this.y) < 6) {
        if (f.slow <= 0) this.match.puff(f.x, f.y - 4, this.owner.pal.shade, 4);
        f.slow = Math.max(f.slow, this.spec.slow);
      }
    }
    if (this.t % 7 === 0) this.match.puff(this.x1 + Math.random() * (this.x2 - this.x1), this.y - 2, this.t % 14 ? this.owner.pal.mid : this.owner.pal.shade, 1);
    if (this.t >= this.life) this.kill();
  }
  kill() { if (!this.alive) return; this.alive = false; if (this.g) this.g.destroy(); }
  render() {
    if (!this.alive) return;
    const g = this.g, grow = Math.min(1, this.t / 10), fade = this.life - this.t < 30 ? (this.life - this.t) / 30 : 1;
    const cx = (this.x1 + this.x2) / 2, half = ((this.x2 - this.x1) / 2) * grow;
    g.clear();
    if(drawThemePool(this,g,cx,half,fade))return;
    // stepped blob shape: wider at the base, wobbling edge
    const wob = Math.round(Math.sin(this.t * 0.15) * 2);
    const P = this.owner.pal;
    g.fillStyle(P.void, 0.95 * fade); g.fillRect(cx - half, this.y - 4, half * 2, 6);
    g.fillStyle(P.void, 0.95 * fade); g.fillRect(cx - half + 5 + wob, this.y - 7, half * 2 - 10, 3);
    g.fillStyle(P.void, 0.95 * fade); g.fillRect(cx - half + 14 - wob, this.y - 9, half * 2 - 28, 2);
    g.fillStyle(P.shade, fade); g.fillRect(cx - half + 4, this.y - 5, half * 2 - 8, 4);
    // purple sheen and bubbles
    g.fillStyle(P.mid, 0.9 * fade); g.fillRect(cx - half * 0.6 - wob, this.y - 6, half * 0.5, 1);
    g.fillStyle(P.mid, 0.9 * fade); g.fillRect(cx + half * 0.2 + wob, this.y - 4, half * 0.4, 1);
    for (let k = 0; k < 4; k++) {
      const bx = cx - half + ((k * 37 + this.t * 2) % Math.max(1, half * 2));
      const by = this.y - 9 - ((this.t + k * 11) % 16) / 2;
      g.fillStyle(P.light, fade); g.fillRect(bx, by, 2, 2);
    }
    if (this.owner.style === 'rose') for (let k = 0; k < 5; k++) {     // Rosebud: rose petals floating on the pool
      const px = cx - half + 6 + ((k * 53 + Math.floor(this.t / 3)) % Math.max(1, half * 2 - 12)), py = this.y - 6 + Math.round(Math.sin(this.t * 0.1 + k) * 1.5);
      g.fillStyle(k % 2 ? P.mid : P.light, fade); g.fillEllipse(px, py, 4, 2);
    }
  }
}

// A soul raised from the grave by Soul Summoner. Floats toward the nearest opponent and bites.
export class Soul {
  constructor(match, owner) {
    this.match = match; this.owner = owner; this.team = owner.team;
    this.x = owner.x + owner.facing * 30; this.y = owner.y; this.rise = 24;
    this.vx = 0; this.vy = 0; this.hp = 18; this.life = 660; this.cool = 30;
    this.alive = true; this.t = 0; this.id = nextId++; this.attackId = nextId++; this.flash = 0;
    const minionKey = skinInfo(owner.def.id, owner.skin).minion || minionTexture(match, owner.def.id, owner.skin);   // some costumes raise their own kind of soul
    this.sprite = match.add.sprite(this.x, this.y, minionKey && match.textures.exists(minionKey) ? minionKey : 'soul_minion', 0).setScale(SOUL_SCALE).setOrigin(SOUL_ORIGIN.x, SOUL_ORIGIN.y);
    this.sprite.setTint(owner.slot === 0 ? 0xffffff : 0xddeeff);
    match.addWorld(this.sprite);
    match.puff(this.x, this.y, 0x6b5b73, 10);
  }
  hurtbox() { return { x1: this.x - 12, x2: this.x + 12, y1: this.y - 14, y2: this.y + 10 }; }
  target() {
    let best = null, bd = 1e9;
    for (const f of this.match.fighters) {
      if (!f.alive || f.team === this.team || f.state === 'respawn') continue;
      const d = Math.hypot(f.x - this.x, f.y - 26 - this.y);
      if (d < bd) { bd = d; best = f; }
    }
    return best;
  }
  step() {
    this.t++;
    if (this.flash > 0) this.flash--;
    if (this.rise > 0) { this.rise--; this.y -= 1.2; return; }     // climbing out of the grave
    if (this.cool > 0) this.cool--;
    const tgt = this.target();
    let tx = this.owner.x - this.owner.facing * 30, ty = this.owner.y - 50;   // idle: hover near the summoner
    if (tgt) { tx = tgt.x; ty = tgt.y - 26; }
    const dx = tx - this.x, dy = ty - this.y, d = Math.hypot(dx, dy) || 1;
    const spd = this.cool > 0 ? 0.9 : 1.75;
    this.vx += (dx / d * spd - this.vx) * 0.08;
    this.vy += (dy / d * spd - this.vy) * 0.08 + Math.sin(this.t * 0.1) * 0.03;
    this.x += this.vx; this.y += this.vy;
    if (--this.life <= 0 || this.y > 400) this.kill(false);
  }
  // the soul's bite, active when it is touching an enemy and not cooling down
  hitbox() {
    if (this.rise > 0 || this.cool > 0) return null;
    return {
      x1: this.x - 11, x2: this.x + 11, y1: this.y - 12, y2: this.y + 9,
      h: { dmg: 3, angle: 50, base: 2.6, growth: 2.2 },
      owner: this.owner, id: this.attackId, facing: Math.sign(this.vx) || 1, soul: this,
    };
  }
  onBite() { this.cool = 65; this.attackId = nextId++; this.vx *= -1.5; this.vy = -1.5; sfx('soulhit', 0.4); }
  damage(dmg, dirX) {
    this.hp -= dmg; this.flash = 6; this.vx = dirX * 3; this.vy = -2;
    if (this.hp <= 0) this.kill(true);
  }
  kill(popped) {
    if (!this.alive) return;
    this.alive = false;
    this.match.puff(this.x, this.y, popped ? 0xf0f2f3 : this.owner.pal.light, popped ? 12 : 6);
    if (popped) sfx('soulhit', 0.5, 0.6);
    this.sprite.destroy();
  }
  render() {
    if (!this.alive) return;
    const s = this.sprite;
    s.setPosition(Math.round(this.x), Math.round(this.y + Math.sin(this.t * 0.12) * 2));
    s.setFrame(Math.floor(this.t / 3) % 12);                      // burning loop, 20 fps
    // the art flies down-left (skull first, tail trailing up-right); mirror it when moving right
    const right = this.vx > 0.05;
    s.setFlipX(right).setOrigin(right ? 1 - SOUL_ORIGIN.x : SOUL_ORIGIN.x, SOUL_ORIGIN.y);
    s.setAlpha(this.life < 120 && this.life % 10 < 5 ? 0.4 : this.rise > 0 ? 0.6 : 0.95);
    if (this.flash > 0) s.setTint(0xffffff).setTintMode(Phaser.TintModes.FILL);
    else s.setTint(0xffffff).setTintMode(Phaser.TintModes.MULTIPLY);
  }
}

// Lacy's side special, Blade Toss: her sword flies out, spins in place in front of her for a couple of
// seconds (holding the button keeps it spinning longer), then flies back to her hand.
//   out    - thrown forward, slowing to a stop (one hit)
//   spin   - whirls in place, hitting again every few frames and holding opponents in it
//   return - homes back to her hand, striking anything on the way
// She can't attack while it's gone. Blocked or countered, it bounces straight back to her.
export class ThrownSword {
  constructor(match, owner, spec) {
    this.match = match; this.owner = owner; this.spec = spec;
    this.dir = owner.facing;
    this.x = owner.x + owner.facing * 18; this.y = owner.y - 34;
    this.vx = this.dir * spec.speed; this.vy = 0;
    this.phase = 'out'; this.t = 0; this.pt = 0; this.ang = 0; this.alive = true;
    this.id = nextId++; this.persist = true; this.kind = 'BLADE TOSS'; this.soulDamageType='sword';
    this.g = match.add.graphics();
    match.addWorld(this.g);
    sfx('swing', 0.8, 0.7);
  }
  hitbox() {
    const S = this.spec, r = this.phase === 'spin' ? S.spinR : 14;
    const h = this.phase === 'out' ? S.out : this.phase === 'spin' ? S.spin : S.ret;
    const id = this.phase === 'spin' ? this.id + ':' + Math.floor(this.pt / S.spinEvery) : this.id + this.phase;   // a fresh hit every few frames while spinning
    return { x1: this.x - r, x2: this.x + r, y1: this.y - r, y2: this.y + r, h, owner: this.owner, id, facing: Math.sign(this.vx) || this.dir, projectile: this, persist: true };
  }
  step() {
    const S = this.spec, o = this.owner;
    this.t++; this.pt++;
    if (!o.alive) { this.kill(); return; }
    if (this.phase === 'out') {
      this.vx -= this.dir * S.decel;
      this.ang += 0.6;
      if (Math.sign(this.vx) !== this.dir || this.pt > 20) { this.vx = 0; this.phase = 'spin'; this.pt = 0; sfx('dodge', 0.5, 0.7); }
    } else if (this.phase === 'spin') {
      this.ang += 0.75;
      this.vx = 0; this.vy = Math.sin(this.pt * 0.12) * 0.25;
      const held = o.ctrl && o.ctrl.held && o.ctrl.held('special');
      if (this.pt % 9 === 0) sfx(this.owner.style === 'samurai' ? 'shuriken' : this.owner.def.swingSfx || 'swing', 0.35, 1.3);
      if (this.pt >= S.spinTime + (held ? S.holdExtra : 0) || this.pt >= S.spinTime + S.holdExtra) this.recall();
    } else {
      this.ang += 0.5;
      const tx = o.x + o.facing * 14, ty = o.y - 34, dx = tx - this.x, dy = ty - this.y, d = Math.hypot(dx, dy) || 1;
      const sp = Math.min(S.returnSpeed + this.pt * 0.15, 14);
      this.vx = dx / d * sp; this.vy = dy / d * sp;
      if (d < 16) { this.caught(); return; }
    }
    this.x += this.vx; this.y += this.vy;
    if (this.t % 3 === 0) this.match.puff(this.x, this.y, this.owner.fxColor, 1);
  }
  recall() { if (this.phase !== 'return') { this.phase = 'return'; this.pt = 0; sfx('djump', 0.5, 1.2); } }
  // projectiles get killed when they're blocked or countered: the sword bounces back to her instead
  kill() {
    if (!this.alive) return;
    if (this.owner.alive && this.phase !== 'return' && this.t > 0) { this.recall(); return; }
    this.remove();
  }
  caught() { this.match.puff(this.x, this.y, 0xffffff, 6); sfx('shield', 0.6, 1.4); this.remove(); if (this.owner.swordOut === this) this.owner.catchSword(); }
  remove() { this.alive = false; this.g.destroy(); if (this.owner.swordOut === this) this.owner.swordOut = null; }
  render() {
    if (!this.alive) return;
    const g = this.g, x = this.x, y = this.y, L = 18, c = Math.cos(this.ang), s = Math.sin(this.ang), col = this.owner.fxColor;
    g.clear();
    if(drawThemeSword(this,g,x,y,L,c,s))return;
    if (this.owner.style === 'onebit') return this.renderOneBit(g, x, y, L, c, s);
    if (this.phase === 'spin') {                    // the blur of the spinning blade and a ring of light
      g.fillStyle(col, 0.16); g.fillCircle(x, y, this.spec.spinR);
      g.lineStyle(2, 0xffffff, 0.5); g.strokeCircle(x, y, this.spec.spinR - 2);
      for (let k = 1; k <= 5; k++) {
        const a = this.ang - k * 0.32;
        g.lineStyle(3, col, 0.55 - k * 0.1);
        g.lineBetween(x - Math.cos(a) * L, y - Math.sin(a) * L, x + Math.cos(a) * L, y + Math.sin(a) * L);
      }
    } else {
      for (let k = 1; k <= 3; k++) { g.fillStyle(col, 0.35 - k * 0.1); g.fillCircle(x - this.vx * k * 1.2, y - this.vy * k * 1.2, 6 - k); }
    }
    // the sword: dark outline, steel blade with a bright edge, crossguard and grip
    const tipX = x + c * L, tipY = y + s * L, butX = x - c * L * 0.55, butY = y - s * L * 0.55;
    g.lineStyle(4, 0x14181c, 1); g.lineBetween(butX, butY, tipX, tipY);
    g.lineStyle(2, 0xc9c9c9, 1); g.lineBetween(x - c * 3, y - s * 3, tipX, tipY);
    g.lineStyle(1, 0xffffff, 1); g.lineBetween(x, y, tipX - c, tipY - s);
    g.lineStyle(3, this.owner.dragonSpin ? 0xf3c358 : 0x6a7880, 1); g.lineBetween(x - c * 3 - s * 5, y - s * 3 + c * 5, x - c * 3 + s * 5, y - s * 3 - c * 5);   // crossguard
    g.lineStyle(2, 0x2a2430, 1); g.lineBetween(x - c * 4, y - s * 4, butX, butY);
    if (skinInfo(this.owner.def.id,this.owner.skin).masterSword) drawMasterSwordHilt(g,x-c*3,y-s*3,c,s);                                                                         // grip
  }
  // 1-BIT Lacy: a white pixel blade with a black edge; spinning, it leaves a ring of black and white
  // blocks and stuttering afterimages, like a frame dropping on an old LCD
  renderOneBit(g, x, y, L, c, s) {
    const W = 0xf4f4f0, B = 0x0e0e10, t = this.match.frame || 0;
    if (this.phase === 'spin') {
      const R = this.spec.spinR - 2;
      for (let k = 0; k < 12; k++) { const a = k * 0.5236 + t * 0.12; g.fillStyle(k % 2 ? W : B, 1); g.fillRect(Math.round(x + Math.cos(a) * R) - 2, Math.round(y + Math.sin(a) * R) - 2, 4, 4); }
      for (let k = 1; k <= 3; k++) {                // stepped afterimages of the blade
        const a = this.ang - k * 0.45, cc = Math.cos(a), ss = Math.sin(a);
        for (let d = -L * 0.5; d <= L; d += 3) if ((k + Math.round(d / 3)) % 2) { g.fillStyle(W, 1); g.fillRect(Math.round(x + cc * d) - 1, Math.round(y + ss * d) - 1, 2, 2); }
      }
    } else for (let k = 1; k <= 3; k++) { g.fillStyle(k % 2 ? W : B, 1); g.fillRect(Math.round(x - this.vx * k * 1.4) - 2, Math.round(y - this.vy * k * 1.4) - 2, 4, 4); }
    const jit = t % 11 === 0 ? 2 : 0;               // a glitch twitch now and then
    for (let d = -L * 0.55; d <= L; d += 1.5) {
      const px = Math.round(x + c * d) + jit, py = Math.round(y + s * d);
      g.fillStyle(B, 1); g.fillRect(px - 2, py - 2, 4, 4);
    }
    for (let d = -2; d <= L - 1; d += 1.5) { g.fillStyle(W, 1); g.fillRect(Math.round(x + c * d) - 1 + jit, Math.round(y + s * d) - 1, 2, 2); }
    g.fillStyle(W, 1); g.fillRect(Math.round(x - c * 3 - s * 5) - 1 + jit, Math.round(y - s * 3 + c * 5) - 1, 2, 2); g.fillRect(Math.round(x - c * 3 + s * 5) - 1 + jit, Math.round(y - s * 3 - c * 5) - 1, 2, 2);   // crossguard tips
  }
}

// Mr Wake's neutral special, Void Orb: a slow orb of void energy swells as it drifts forward. Press
// special again to detonate it wherever it is (touching an opponent sets it off too, and it bursts on its
// own at the end of its flight). The detonation first IMPLODES - sucking nearby opponents into the middle
// with two small hits - then EXPLODES, launching them.
export class VoidOrb {
  constructor(match, owner, spec) {
    this.match = match; this.owner = owner; this.spec = spec;
    this.dir = owner.facing;
    this.x = owner.x + owner.facing * (owner.def.handOffset.x + 6); this.y = owner.y + owner.def.handOffset.y;
    this.vx = this.dir * spec.speed; this.phase = 'fly'; this.t = 0; this.pt = 0; this.alive = true;
    this.id = nextId++; this.persist = true; this.r = spec.r0; this.kind = 'VOID ORB';
    this.g = match.add.graphics(); match.addWorld(this.g);
    sfx('summon', 0.45, 1.6);
  }
  hitbox() {
    const S = this.spec, base = { owner: this.owner, facing: this.dir, projectile: this, persist: true };
    if (this.phase === 'fly') return { ...base, x1: this.x - this.r, x2: this.x + this.r, y1: this.y - this.r, y2: this.y + this.r, h: S.touch, id: this.id + 'touch' };
    if (this.phase === 'implode' && this.pt % S.pullEvery === 1 && this.pt < S.pullEvery * 2) return { ...base, x1: this.x - S.pullR, x2: this.x + S.pullR, y1: this.y - S.pullR, y2: this.y + S.pullR, h: S.pull, id: this.id + 'pull' + this.pt };
    if (this.phase === 'explode' && this.pt <= 3) return { ...base, x1: this.x - S.blastR, x2: this.x + S.blastR, y1: this.y - S.blastR, y2: this.y + S.blastR, h: S.blast, id: this.id + 'blast', facing: 0 };
    return null;
  }
  detonate() { if (this.phase === 'fly') { this.phase = 'implode'; this.pt = 0; this.vx = 0; sfx('curse', 0.8, 0.5); } }
  kill() { if (this.phase === 'fly') this.detonate(); else if (!this.owner.alive) this.remove(); }   // touching someone sets it off
  remove() { if (!this.alive) return; this.alive = false; this.g.destroy(); if (this.owner.voidOrb === this) this.owner.voidOrb = null; }
  step() {
    const S = this.spec; this.t++; this.pt++;
    if (!this.owner.alive && this.phase === 'fly') { this.remove(); return; }
    if (this.phase === 'fly') {
      this.vx *= 0.985; this.x += this.vx; this.y += Math.sin(this.t * 0.15) * 0.4;
      this.r = S.r0 + (S.r1 - S.r0) * Math.min(1, this.t / S.life);
      if (this.t >= S.life) this.detonate();
      if (this.t % 3 === 0) this.match.puff(this.x - this.dir * this.r, this.y, this.owner.fxColor, 1);
    } else if (this.phase === 'implode') {
      for (const f of this.match.fighters) {                      // suck opponents toward the middle
        if (!f.alive || f.team === this.owner.team || f.isIntangible() || f.state === 'grabbed') continue;
        const dx = this.x - f.x, dy = this.y - (f.y - f.body.h / 2), d = Math.hypot(dx, dy);
        if (d > S.pullR * 1.4) continue;
        f.x += dx * 0.14; if (!f.grounded) f.y += dy * 0.14;
        f.lx *= 0.5; f.ly *= 0.5;
      }
      if (this.pt >= S.implode) { this.phase = 'explode'; this.pt = 0; sfx('bighit', 0.9, 0.7); this.match.shake(7, 6);
        this.match.puff(this.x, this.y, 0xffffff, 10); this.match.puff(this.x, this.y, this.owner.fxColor, 14);
        if (this.owner.style === 'rose') sfx('petal', 1, 0.8); }
    } else if (this.pt >= 16) this.remove();
  }
  render() {
    if (!this.alive) return;
    const g = this.g, x = Math.round(this.x), y = Math.round(this.y), S = this.spec, col = this.owner.fxColor, t = this.t;
    g.clear();
    if (this.owner.style === 'rose') { this.renderRose(g, x, y, S, t); return; }
    if (this.phase === 'fly') {
      const r = this.r;
      g.fillStyle(col, 0.18); g.fillCircle(x, y, r + 5 + (t % 6 < 3 ? 1 : 0));
      const P = this.owner.pal;
      g.fillStyle(P.outline, 1); g.fillCircle(x, y, r);
      g.fillStyle(P.deep, 1); g.fillCircle(x, y, r * 0.8);
      g.fillStyle(0x0b0518, 1); g.fillCircle(x, y, r * 0.45);                       // dark core
      for (let k = 0; k < 4; k++) {                                                  // swirling streaks on the surface
        const a = t * 0.18 + k * Math.PI / 2;
        g.lineStyle(2, k % 2 ? col : P.core, 0.9); g.beginPath(); g.arc(x, y, r * 0.7, a, a + 0.9); g.strokePath();
      }
      for (let k = 0; k < 5; k++) { const a = -t * 0.12 + k * 1.26; g.fillStyle(P.core, 1); g.fillRect(Math.round(x + Math.cos(a) * (r + 4)) - 1, Math.round(y + Math.sin(a) * (r + 4)) - 1, 2, 2); }
      g.fillStyle(0xffffff, 0.9); g.fillRect(x - Math.round(r * 0.4), y - Math.round(r * 0.5), 2, 2);
    } else if (this.phase === 'implode') {
      const k = this.pt / S.implode, R = S.pullR * (1 - k * 0.7);
      g.fillStyle(0x0b0518, 0.25 + 0.3 * k); g.fillCircle(x, y, R);
      g.lineStyle(2, col, 0.9); g.strokeCircle(x, y, R);
      for (let i = 0; i < 16; i++) {                                                // streaks rushing inward
        const a = i * 0.39 + this.pt * 0.25, d = R * (1 - ((this.pt * 3 + i * 7) % 20) / 20);
        g.lineStyle(1, i % 2 ? this.owner.pal.core : col, 0.9); g.lineBetween(x + Math.cos(a) * d, y + Math.sin(a) * d, x + Math.cos(a) * (d + 6), y + Math.sin(a) * (d + 6));
      }
      g.fillStyle(0x0b0518, 1); g.fillCircle(x, y, 5 + 6 * k);
      g.fillStyle(0xffffff, k); g.fillCircle(x, y, 2 + 2 * k);
    } else {
      const k = this.pt / 16;
      g.fillStyle(0xffffff, 0.7 * (1 - k)); g.fillCircle(x, y, S.blastR * (0.4 + k * 0.5));
      g.lineStyle(4, col, 1 - k); g.strokeCircle(x, y, S.blastR * (0.5 + k * 0.8));
      g.lineStyle(2, this.owner.pal.core, 1 - k); g.strokeCircle(x, y, S.blastR * (0.3 + k * 1.1));
    }
  }
  // Rosebud: the orb is a closed rosebud on a short stem; it draws petals in as it implodes, then
  // bursts into full bloom - a ring of petals flung outward.
  renderRose(g, x, y, S, t) {
    const P = this.owner.pal;
    if (this.phase === 'fly') {
      const r = this.r, sway = Math.sin(t * 0.2) * 0.25;
      g.lineStyle(2, P.shade, 1); g.lineBetween(x, y + r * 0.6, x - this.dir * 3, y + r + 6);
      g.fillStyle(P.shade, 1); g.fillEllipse(x - r * 0.5, y + r * 0.6, r * 0.8, r * 0.4); g.fillEllipse(x + r * 0.5, y + r * 0.6, r * 0.8, r * 0.4);   // sepals
      g.fillStyle(P.outline, 1); g.fillEllipse(x, y, r * 1.5 + 2, r * 2 + 2);
      g.fillStyle(P.deep, 1); g.fillEllipse(x, y, r * 1.5, r * 2);
      g.fillStyle(P.mid, 1); g.fillEllipse(x + sway * r, y - r * 0.2, r * 0.9, r * 1.5);
      g.fillStyle(P.light, 1); g.fillEllipse(x + sway * r - r * 0.15, y - r * 0.5, r * 0.35, r * 0.7);
      return;
    }
    if (this.phase === 'implode') {
      const k = this.pt / S.implode, R = S.pullR * (1 - k * 0.7);
      g.fillStyle(P.void, 0.15 + 0.2 * k); g.fillCircle(x, y, R);
      for (let i = 0; i < 14; i++) {                                // petals swirling in
        const a = i * 0.45 + this.pt * 0.2, d = R * (1 - ((this.pt * 3 + i * 7) % 20) / 20);
        g.fillStyle(i % 3 ? P.mid : P.light, 0.95); g.fillEllipse(x + Math.cos(a) * d, y + Math.sin(a) * d, 5, 3);
      }
      drawRose(g, x, y, 6 + 4 * k, this.pt * 0.25, P, 0.3 + 0.5 * k);
      return;
    }
    const k = this.pt / 16, R = S.blastR * (0.4 + k * 0.9);                   // full bloom
    g.fillStyle(P.light, 0.5 * (1 - k)); g.fillCircle(x, y, S.blastR * (0.5 + k * 0.4));
    for (let i = 0; i < 10; i++) {
      const a = i * 0.628 + k * 0.8;
      g.fillStyle(i % 2 ? P.deep : P.mid, 1 - k); g.fillEllipse(x + Math.cos(a) * R * 0.7, y + Math.sin(a) * R * 0.7, 16 * (1 - k * 0.4), 10 * (1 - k * 0.4));
    }
    drawRose(g, x, y, 14 * (1 - k * 0.5), k * 2, P, 1);
  }
}

// NU's POWER CHORD: a wall of sound rolling forward from the mic - three bright arcs that widen as they go.
// A held chord makes a bigger, faster one; passing through his AMP turns it into an AMPED wave.
export class SoundWave {
  constructor(match, owner, spec) {
    this.match = match; this.owner = owner; this.spec = spec;
    this.dir = owner.facing;
    this.x = owner.x + owner.facing * (owner.def.handOffset.x + 4);
    this.y = owner.y + owner.def.handOffset.y + 6;
    this.life = spec.life; this.t = 0; this.alive = true; this.id = nextId++; this.kind = 'POWER CHORD';
    this.beat = !!owner.onBeatMove; this.amped = false; this.chord = spec.chord || 0;
    this.g = match.add.graphics(); match.addWorld(this.g);
    sfx('summon', 0.5, 1.6 - this.chord * 0.5); sfx('bighit', 0.25 + this.chord * 0.4, 1.8 - this.chord * 0.7);
  }
  get h() { return (this.spec.h0 + (this.spec.h1 - this.spec.h0) * Math.min(1, this.t / 30)) * (this.amped ? 1.4 : 1); }
  hitbox() {
    const h = this.h;
    return { x1: this.x - 10, x2: this.x + 10, y1: this.y - h / 2, y2: this.y + h / 2, h: this.spec.hit, owner: this.owner, id: this.id, facing: this.dir, projectile: this };
  }
  // NU's AMP: a wave fired through it comes out bigger, faster and stronger
  amp(boost) {
    if (this.amped) return;
    this.amped = true;
    const H = this.spec.hit;
    this.spec = { ...this.spec, speed: this.spec.speed * 1.3, hit: { ...H, dmg: Math.round(H.dmg * boost), base: H.base * 1.2, growth: H.growth * 1.25 } };
    this.life = Math.max(this.life, 40); this.id = nextId++;
    sfx('bighit', 0.6, 1.1); this.match.puff(this.x, this.y, 0xffffff, 10);
  }
  step() {
    this.t++;
    this.x += this.dir * this.spec.speed * (this.t < 10 ? 1.3 : 1);
    const P = this.match.stage.platforms[0];
    if (this.x > P.x1 && this.x < P.x2 && this.y > P.y + 2 && this.y < P.bottom) this.kill();
    if (--this.life <= 0) this.kill();
  }
  kill() { if (!this.alive) return; this.alive = false; this.match.puff(this.x, this.y, this.owner.pal.light, 6); this.g.destroy(); }
  render() {
    if (!this.alive) return;
    const g = this.g, P = this.owner.pal, fade = Math.min(1, this.life / 10), h = this.h;
    g.clear();
    const cols = this.amped ? [0xffffff, P.core, P.light, P.mid] : [P.core, P.light, P.mid, P.deep];
    const n = 3 + (this.chord > 0.5 || this.amped ? 1 : 0), big = this.chord >= 1 || this.amped;
    if (big) { g.fillStyle(P.light, 0.18 * fade); g.fillEllipse(this.x - this.dir * 8, this.y, 30, h); }
    for (let i = 0; i < n; i++) {                                     // the arcs, the leading one brightest
      const ax = this.x - this.dir * i * 7, r = h / 2 - i * 3;
      for (let a = -0.9; a <= 0.9; a += 0.1) {
        const px = ax + this.dir * Math.cos(a) * 6 - this.dir * 6, py = this.y + Math.sin(a) * r, sz = (i ? 2 : 3) + (big ? 1 : 0);
        g.fillStyle(cols[i], fade * (1 - i * 0.2)); g.fillRect(Math.round(px) - 1, Math.round(py) - 1, sz, sz);
      }
    }
    if (this.beat && this.t % 4 < 2) { g.fillStyle(0xffffff, 0.5 * fade); g.fillRect(this.x - 1, this.y - h / 2, 2, h); }   // on beat: it strobes
    if (this.t % (big ? 2 : 3) === 0) this.match.particles.push({ shape: 'note', x: this.x, y: this.y + (Math.random() - 0.5) * h * 0.6, vx: -this.dir * 0.4, vy: -0.6, life: 26, color: this.amped ? 0xffffff : P.light, grav: 0 });
  }
}

// NU's MIC TOSS: his mic flung out on its cord. It flies out until it slows or runs out of cord, then swings
// back to his hand. Hits once on the way out and once on the way back (pulling them in toward him).
export class MicToss {
  constructor(match, owner, spec) {
    this.match = match; this.owner = owner; this.spec = spec; this.dir = owner.facing;
    const h = this.hand(); this.x = h.x + this.dir * 4; this.y = h.y;
    this.vx = this.dir * spec.speed; this.vy = -0.4;
    this.phase = 'out'; this.t = 0; this.pt = 0; this.alive = true; this.id = nextId++; this.persist = true; this.kind = 'MIC TOSS';
    this.beat = !!owner.onBeatMove;
    this.g = match.add.graphics(); match.addWorld(this.g);
    sfx('swing', 0.6, 1.2); sfx('whoosh', 0.3, 1.6);
  }
  hand() { const o = this.owner; return { x: o.x + o.facing * o.def.handOffset.x, y: o.y + o.def.handOffset.y + 6 }; }
  hitbox() {
    const r = 9, out = this.phase === 'out', o = this.owner;
    return { x1: this.x - r, x2: this.x + r, y1: this.y - r, y2: this.y + r, h: out ? this.spec.out : this.spec.back, owner: o, id: this.id + this.phase,
      facing: out ? this.dir : (Math.sign(o.x - this.x) || -this.dir), projectile: this, persist: true };
  }
  step() {
    const S = this.spec, o = this.owner;
    this.t++; this.pt++;
    if (!o.alive) { this.remove(); return; }
    const h = this.hand();
    if (this.phase === 'out') {
      this.vx -= this.dir * S.decel; this.vy += 0.05;
      if (Math.sign(this.vx) !== this.dir || this.pt >= S.outTime || Math.hypot(this.x - h.x, this.y - h.y) >= S.cord) this.turn();
    } else {                                                          // reeled back in, faster and faster
      const dx = h.x - this.x, dy = h.y - this.y, d = Math.hypot(dx, dy) || 1, sp = Math.min(S.returnSpeed + this.pt * 0.5, 13);
      this.vx += (dx / d * sp - this.vx) * 0.45; this.vy += (dy / d * sp - this.vy) * 0.45;
      if (d < 10 || this.pt > 120) { this.home(); return; }
    }
    this.x += this.vx; this.y += this.vy;
    if (this.t % 3 === 0) this.match.particles.push({ shape: 'note', x: this.x, y: this.y, vx: -this.vx * 0.1, vy: -0.6, life: 20, color: o.pal.light, grav: 0 });
  }
  turn() { if (this.phase === 'out') { this.phase = 'back'; this.pt = 0; sfx('swing', 0.4, 1.6); } }
  kill() { if (!this.alive) return; if (this.phase === 'out') { this.turn(); return; } }   // blocked: it just swings back
  home() { sfx('land', 0.3, 1.8); this.remove(); }
  remove() { if (!this.alive) return; this.alive = false; this.g.destroy(); if (this.owner.micOut === this) this.owner.micOut = null; }
  render() {
    if (!this.alive) return;
    const g = this.g, o = this.owner, P = o.pal, h = this.hand(), x = this.x, y = this.y;
    g.clear();
    // the cord: a sagging curve from his hand to the mic, tighter the further out it is
    const d = Math.hypot(x - h.x, y - h.y), sag = Math.max(2, 18 - d * 0.12), mx = (x + h.x) / 2, my = (y + h.y) / 2 + sag;
    let px = h.x, py = h.y;
    for (let i = 1; i <= 12; i++) {
      const u = i / 12, qx = (1 - u) * (1 - u) * h.x + 2 * (1 - u) * u * mx + u * u * x, qy = (1 - u) * (1 - u) * h.y + 2 * (1 - u) * u * my + u * u * y;
      g.lineStyle(2, 0x14101c, 1); g.lineBetween(px, py, qx, qy); px = qx; py = qy;
    }
    // the mic flies straight, lined up with its cord: handle toward his hand, grille leading
    const a = Math.atan2(y - h.y, x - h.x), cx = Math.cos(a), sy = Math.sin(a);
    g.lineStyle(4, 0x14101c, 1); g.lineBetween(x - cx * 5, y - sy * 5, x + cx * 3, y + sy * 3);
    g.lineStyle(2, 0xb8c0ca, 1); g.lineBetween(x - cx * 5, y - sy * 5, x + cx * 3, y + sy * 3);
    g.fillStyle(0x14101c, 1); g.fillCircle(x + cx * 5, y + sy * 5, 4);
    g.fillStyle(0xd8dee6, 1); g.fillCircle(x + cx * 5, y + sy * 5, 3);
    g.fillStyle(P.light, 1); g.fillRect(Math.round(x + cx * 5) - 1, Math.round(y + sy * 5) - 1, 2, 2);
    if (this.beat && this.t % 4 < 2) { g.lineStyle(1, 0xffffff, 0.8); g.strokeCircle(x, y, 9); }   // on beat: it flashes
  }
}

// NU's AMP DROP: a speaker cabinet dropped from above, in front of him. While it falls it crushes anyone it
// lands on (a hard spike - drop it off the ledge onto someone recovering). Once it lands it thumps a big
// shockwave on every beat that pushes people away, and any Power Chord fired through it comes out AMPED.
// One amp at a time; if it falls off the stage it's gone.
const AMP_SONGS = 5;                          // how many songs the amp rotates through (amp_song1..N, loaded in BootScene)
const AMP_LONG = 'amp_song5';                  // Mason's own track: loaded only when an amp first wants it (playSong)
export class SpeakerAmp {
  constructor(match, owner, spec) {
    this.match = match; this.owner = owner; this.spec = spec; this.t = 0; this.life = spec.life; this.alive = true;
    this.x = owner.x + owner.facing * spec.ahead; this.y = owner.y - spec.dropFrom;
    this.vy = 1; this.falling = true; this.pulse = 0; this.crushed = new Set(); this.id = nextId++;
    this.g = match.add.graphics(); match.addWorld(this.g);
    // costumes with their own amp drawing (HOMEROOM: a locker with a boombox on top)
    const key = { nuSchool: 'nu_school_amp' }[owner.style];
    if (key && match.textures.exists(key)) { this.img = match.add.sprite(this.x, this.y, key, 0).setOrigin(0.5, 1); match.addWorld(this.img); }
    sfx('swing', 0.5, 0.6);
  }
  step() {
    if (!this.alive) return;
    const o = this.owner, m = this.match;
    if (this.falling) {
      this.vy = Math.min(this.spec.maxFall, this.vy + this.spec.gravity);
      const ny = this.y + this.vy;
      for (const p of m.stage.platforms) {                             // lands on the first floor it crosses
        if (this.x >= p.x1 && this.x <= p.x2 && this.y <= p.y && ny >= p.y) { this.y = p.y; this.land(); return; }
      }
      this.y = ny;
      for (const f of m.fighters) {                                    // crushes whoever it falls on
        if (f === o || !f.alive || f.team === o.team || f.isIntangible() || f.state === 'respawn' || this.crushed.has(f)) continue;
        const hw = f.body.w / 2 + 14;
        if (Math.abs(f.x - this.x) < hw && this.y > f.y - f.body.h && this.y - 60 < f.y) {   // two cabinets tall
          this.crushed.add(f); sfx('bighit', 0.9, 0.55); m.shake(10, 8);
          m.applyHit(f, { h: this.spec.drop, owner: o, facing: o.facing, id: 'ampdrop' + this.id + ':' + f.slot, projectile: this }, this.x);
        }
      }
      if (this.y > 340) this.kill();
      return;
    }
    this.t++;
    if (this.pulse > 0) this.pulse--;
    if (o.def.beat && o.age % o.def.beat.every === 0 && this.t > 10) {   // thump on the beat
      if (!this.song && this.t < 60) this.playSong();                  // the song kicks in on its first beat
      this.pulse = 16; sfx('taiko', 0.3, 1.0); m.shake(3, 4);
      for (const f of m.fighters) {
        if (f === o || !f.alive || f.team === o.team || f.isIntangible() || f.state === 'respawn') continue;
        if (Math.hypot(f.x - this.x, (f.y - 24 - (this.y - 28)) * 1.4) <= this.spec.radius)
          m.applyHit(f, { h: { ...this.spec.pulse, dirX: Math.sign(f.x - this.x) || 1 }, owner: o, facing: Math.sign(f.x - this.x) || 1, id: 'amp' + o.slot + ':' + f.slot + ':' + o.age, projectile: this }, this.x);
      }
    }
    for (const p of m.projectiles) {                                  // Power Chords passing through get AMPED
      if (p instanceof SoundWave && p.owner === o && !p.amped && Math.abs(p.x - this.x) < 14 && p.y > this.y - 70 && p.y < this.y + 4) p.amp(this.spec.boost);
    }
    if (this.song && this.t % 9 === 0) m.particles.push({ shape: 'note', x: this.x + (Math.random() - 0.5) * 20, y: this.y - 56, vx: (Math.random() - 0.5) * 1.6, vy: -1.2 - Math.random(), life: 34, color: Math.random() < 0.5 ? o.pal.light : 0xffffff, grav: -0.01, sway: Math.random() * 6 });   // notes blasting out
    if (this.song && this.life - this.t < 40) this.song.setVolume(this.songVol * Math.max(0, (this.life - this.t) / 40));   // fades out as it dies
    if (this.t >= this.life || !o.alive) this.kill();
  }
  // NU's amp songs, played in turn - each amp he drops plays the next: four 8-bit rock loops at 90 BPM (amp_song1-4,
  // so the thumps land on the kick) and Mason's own track (amp_song5). A long song picks up where it left off last time.
  playSong() {
    const m = this.match, o = this.owner;
    o.ampSong = (o.ampSong || 0) % AMP_SONGS + 1;
    const key = 'amp_song' + o.ampSong;
    this.songVol = Math.min(1, 0.6 * m.sfxVol());
    if (this.songVol <= 0) return;
    if (!m.cache.audio.exists(key)) {                   // Mason's long track isn't loaded at boot (decoded it's ~64 MB - too much for phones): fetch it now, start it when it's in
      if (key !== AMP_LONG) return;
      m.load.audio(key, ['assets/audio/sfx/' + key + '.ogg', 'assets/audio/sfx/' + key + '.mp3']);
      m.load.once('filecomplete-audio-' + key, () => { if (this.alive !== false && !this.dead && !this.song && m.sys.isActive() && m.cache.audio.exists(key)) this.startSong(key); });
      m.load.start();
      return;
    }
    this.startSong(key);
  }
  /** Starts amp song `key` looping (a long one picks up where it left off). */
  startSong(key) {
    const m = this.match, o = this.owner;
    this.song = m.sound.add(key, { volume: this.songVol, loop: true });
    o.ampSeek = o.ampSeek || {};
    const at = this.song.duration > 30 ? (o.ampSeek[key] || 0) % this.song.duration : 0;
    this.song.play({ seek: at });
    this.stopHook = () => this.stopSong(); m.events.once('shutdown', this.stopHook);   // leaving the match mid-song
  }
  stopSong() {
    if (!this.song) return;
    if (this.song.duration > 30) this.owner.ampSeek['amp_song' + this.owner.ampSong] = this.song.seek;   // remember where the long song got to
    this.song.stop(); this.song.destroy(); this.song = null;
    if (this.stopHook) { this.match.events.off('shutdown', this.stopHook); this.stopHook = null; }
  }
  land() {
    this.falling = false; this.t = 0;
    // its top is a platform anyone can stand on (and drop through, like a cloud)
    this.plat = { x1: this.x - 15, x2: this.x + 15, y: this.y - 60, solid: false, amp: true };
    this.match.stage.platforms.push(this.plat);
    sfx('bighit', 0.7, 0.6); this.match.shake(6, 6);
    if (this.img) { sfx('ding', 0.5, 1.2); sfx('ding', 0.35, 1.5); }               // HOMEROOM: the school bell rings
    this.match.puff(this.x - 14, this.y - 2, 0xd8d4e8, 6); this.match.puff(this.x + 14, this.y - 2, 0xd8d4e8, 6);
  }
  removePlat() {
    if (!this.plat) return;
    const P = this.match.stage.platforms, i = P.indexOf(this.plat);
    if (i >= 0) P.splice(i, 1);
    for (const f of this.match.fighters) if (f.platform === this.plat) { f.grounded = false; f.platform = null; if (['idle', 'run', 'crouch', 'land', 'taunt'].includes(f.state)) f.setState('air'); }
    this.plat = null;
  }
  kill() { if (!this.alive) return; this.alive = false; this.stopSong(); this.removePlat(); if (this.img) this.img.destroy(); if (this.g) { this.match.puff(this.x, this.y - 12, 0x4a4656, 8); this.g.destroy(); } }
  render() {
    if (!this.alive) return;
    const g = this.g, P = this.owner.pal, fade = this.life - this.t < 40 ? (this.life - this.t) / 40 : 1;
    const squash = this.falling ? 1 : Math.min(1, 0.7 + this.t / 20), w = 30 / squash, h = 30 * squash, x = this.x - w / 2, y = this.y - h, k = this.pulse / 16;
    g.clear();
    if (this.falling) {                                               // speed lines above it, and a warning shadow below
      g.fillStyle(0xffffff, 0.5); for (const dx of [-10, 0, 10]) g.fillRect(this.x + dx, y - h - 6 - this.vy * 2, 1, this.vy * 2);
    }
    if (k > 0) {                                                      // the beat: a big shockwave rolling out
      const r = (1 - k) * this.spec.radius;
      g.lineStyle(3, P.light, 0.8 * k * fade); g.strokeEllipse(this.x, this.y - 28, r * 2 + 20, (r * 2 + 20) / 1.4);
      g.lineStyle(1, 0xffffff, k * fade); g.strokeEllipse(this.x, this.y - 28, r * 1.7 + 14, (r * 1.7 + 14) / 1.4);
    }
    if (this.img) {                                                   // a costume's own drawing: two frames, cones pumped on the beat
      this.img.setPosition(Math.round(this.x), Math.round(this.y)).setScale(1 / squash, squash).setAlpha(fade).setFrame(k > 0.35 ? 1 : 0).setDepth(this.g.depth);
      return;
    }
    // two cabinets stacked: a big single cone on the bottom, two smaller cones on top
    for (let c = 0; c < 2; c++) {
      const cy0 = y - c * h, top = c === 1;
      g.fillStyle(0x0b0a14, fade); g.fillRect(x - 1, cy0 - 1, w + 2, h + 2);
      g.fillStyle(0x2e2a36, fade); g.fillRect(x, cy0, w, h);
      g.fillStyle(0x4a4656, fade); g.fillRect(x, cy0, w, 2); g.fillRect(x, cy0, 2, h);
      const cones = top ? [[-7, 6], [7, 6]] : [[0, 9]];
      for (const [dx, r0] of cones) {                                 // the cones, pumping on the beat
        const pr = r0 + k * (top ? 2 : 3), cx = this.x + dx, cy = cy0 + h * (top ? 0.6 : 0.57);
        g.fillStyle(0x0b0a14, fade); g.fillCircle(cx, cy, pr + 1);
        g.fillStyle(0x4a4656, fade); g.fillCircle(cx, cy, pr);
        g.fillStyle(0x24212c, fade); g.fillCircle(cx, cy, pr * 0.55);
        g.fillStyle(P.light, (0.5 + 0.5 * k) * fade); g.fillCircle(cx, cy, top ? 1.5 : 2);
      }
      if (!top) { g.fillStyle(0x6c7480, fade); g.fillCircle(this.x - 8, cy0 + 6, 2); g.fillCircle(this.x + 8, cy0 + 6, 2); }   // knobs
      else { g.fillStyle(P.light, fade * (this.t % 20 < 10 ? 1 : 0.4)); g.fillRect(this.x + 11, cy0 + 3, 2, 2); }             // the power light
      g.fillStyle(P.mid, fade); g.fillRect(this.x - 4, cy0 + (top ? h - 5 : 3), 6, 2);   // brand plates
    }
  }
}

// NU's GRAFFITI TAG: a dripping spray-painted tag on the floor. While NU stands on his own tag he's in
// RAGE MODE (his hits deal 20% more). One tag at a time; it fades after a while.
export class GraffitiTag {
  constructor(match, owner, spec) {
    this.match = match; this.owner = owner; this.spec = spec; this.t = 0; this.life = spec.life; this.alive = true;
    this.x = owner.x + owner.facing * spec.ahead;
    let best = null;
    for (const p of match.stage.platforms) if (this.x >= p.x1 && this.x <= p.x2 && p.y >= owner.y - 2 && (!best || p.y < best.y)) best = p;
    if (!best) { this.alive = false; return; }
    this.y = best.y;
    this.x1 = Math.max(best.x1, this.x - spec.width / 2); this.x2 = Math.min(best.x2, this.x + spec.width / 2);
    this.g = match.add.graphics(); match.addWorld(this.g);
    this.seed = Math.floor(Math.random() * 1000);
  }
  step() {
    if (!this.alive) return;
    this.t++;
    const o = this.owner;
    if (o.alive && o.grounded && o.x >= this.x1 - 4 && o.x <= this.x2 + 4 && Math.abs(o.y - this.y) < 4) {
      if (!(o.rage > 0)) { this.match.popText(o, 'RAGE MODE!', '#ff4a3a'); sfx('bighit', 0.4, 0.7); }
      o.rage = 30;                                                    // lingers half a second after stepping off
    }
    if (this.t >= this.life) this.kill();
  }
  kill() { if (!this.alive) return; this.alive = false; if (this.g) this.g.destroy(); }
  render() {
    if (!this.alive) return;
    const g = this.g, P = this.owner.pal, paint = Math.min(1, this.t / 14), fade = this.life - this.t < 40 ? (this.life - this.t) / 40 : 1;
    const cx = (this.x1 + this.x2) / 2, y = this.y - 1, w = (this.x2 - this.x1) * paint;
    g.clear();
    // the tag: a jagged zig-zag scrawl with drips, outlined dark, glowing a little while he stands on it
    const glow = this.owner.rage > 0 ? 0.35 + 0.15 * Math.sin(this.t * 0.4) : 0;
    if (glow) { g.fillStyle(0xff4a3a, glow * fade); g.fillRect(cx - w / 2 - 2, y - 7, w + 4, 9); }
    let rnd = this.seed;
    const r = () => { rnd = (rnd * 9301 + 49297) % 233280; return rnd / 233280; };
    for (let x = cx - w / 2; x < cx + w / 2; x += 3) {
      const yy = y - 3 - Math.round(Math.abs(Math.sin((x - cx) * 0.22)) * 3);
      g.fillStyle(P.outline, fade); g.fillRect(x - 1, yy - 1, 5, 4);
      g.fillStyle(r() < 0.25 ? P.core : P.light, fade); g.fillRect(x, yy, 3, 2);
      if (r() < 0.18) { g.fillStyle(P.light, fade); g.fillRect(x + 1, yy + 2, 1, 2 + Math.floor(r() * 3)); }   // drips
    }
    // a crown scrawled over the middle
    if (paint >= 1) { g.fillStyle(P.core, fade); for (const [dx, dy] of [[-4, -8], [0, -10], [4, -8]]) g.fillRect(cx + dx, y + dy, 2, 3); g.fillRect(cx - 4, y - 6, 10, 2); }
  }
}

// AERO's BUBBLE TRAP: a big glossy bubble drifting forward. Whoever it touches is sealed inside and
// floats helplessly upward for a moment before it pops.
export class AeroBubble {
  constructor(match, owner, spec) {
    this.match = match; this.owner = owner; this.spec = spec;
    this.dir = owner.facing;
    this.x = owner.x + owner.facing * (owner.def.handOffset.x + 8); this.y = owner.y + owner.def.handOffset.y + 4;
    this.vx = this.dir * spec.speed; this.life = spec.life; this.t = 0; this.alive = true; this.id = nextId++;
    this.r = spec.r; this.kind = 'BUBBLE TRAP';
    this.g = match.add.graphics(); match.addWorld(this.g);
    sfx('item', 0.5, 1.6);
  }
  hitbox() { return { x1: this.x - this.r, x2: this.x + this.r, y1: this.y - this.r, y2: this.y + this.r, h: this.spec.hit, owner: this.owner, id: this.id, facing: this.dir, projectile: this }; }
  step() {
    this.t++;
    this.vx *= 0.99; this.x += this.vx; this.y += -0.25 + Math.sin(this.t * 0.12) * 0.35;
    if (--this.life <= 0) this.kill();
  }
  kill() { if (!this.alive) return; this.alive = false; popBubble(this.match, this.x, this.y, this.r, this.owner.pal); this.g.destroy(); }
  render() { if (!this.alive) return; this.g.clear(); drawBubble(n64For(this.owner, this.g), this.x, this.y, this.r + Math.sin(this.t * 0.3) * 0.6, this.owner.pal, Math.min(1, this.life / 12)); }   // (AERO64: N64-style)
}
// a glossy bubble: a thin bright rim, a faint tinted body, a hard white shine and a little rainbow sheen
export function drawBubble(g, x, y, r, P, a = 1) {
  g.fillStyle(P.light, 0.16 * a); g.fillCircle(x, y, r);
  g.lineStyle(2, P.core, 0.85 * a); g.strokeCircle(x, y, r);
  g.lineStyle(1, P.mid, 0.6 * a); g.beginPath(); g.arc(x, y, r - 2, 0.2, 1.6); g.strokePath();
  g.lineStyle(1, 0xffb0e8, 0.45 * a); g.beginPath(); g.arc(x, y, r - 1, 3.6, 4.4); g.strokePath();   // rainbow sheen
  g.fillStyle(0xffffff, 0.95 * a); g.fillRect(x - r * 0.55, y - r * 0.55, Math.max(2, r * 0.3), 2); g.fillRect(x - r * 0.55, y - r * 0.55, 2, Math.max(2, r * 0.3));
  g.fillRect(x + r * 0.35, y + r * 0.35, 2, 2);
}
export function popBubble(m, x, y, r, P) {
  for (let i = 0; i < 10; i++) { const a = (i / 10) * Math.PI * 2; m.particles.push({ x: x + Math.cos(a) * r, y: y + Math.sin(a) * r, vx: Math.cos(a) * 1.6, vy: Math.sin(a) * 1.6, life: 12, color: i % 2 ? 0xffffff : P.light, size: 2, grav: 0.02 }); }
  sfx('item', 0.35, 2.2);
}

// AERO's GOLDFISH FLING (side special): the goldfish leaps out of his bowl and arcs forward on a ribbon of
// water, hitting whoever it meets, then swims back through the air to the bowl - hitting again on the way
// home and tugging them toward AERO. Shielded or countered, it just turns round and swims home early.
export class GoldfishFling {
  constructor(match, owner, spec) {
    this.match = match; this.owner = owner; this.spec = spec; this.dir = owner.facing;
    this.x = owner.x + this.dir * 10; this.y = owner.y - 44;              // straight out of the bowl
    this.vx = this.dir * spec.speed; this.vy = -(spec.liftOverride ?? spec.lift);
    this.phase = 'out'; this.t = 0; this.pt = 0; this.alive = true; this.id = nextId++; this.persist = true; this.kind = 'GOLDFISH';
    this.trail = [];
    this.g = match.add.graphics(); match.addWorld(this.g);
    owner.fishOut = (owner.fishOut || 0) + 1;                            // how many fish are out of the bowl
    sfx('item', 0.6, 1.3); this.splash(4);
  }
  hitbox() {
    const r = 10, h = this.phase === 'out' ? this.spec.out : this.spec.back;
    return { x1: this.x - r, x2: this.x + r, y1: this.y - r, y2: this.y + r, h, owner: this.owner, id: this.id + this.phase, facing: Math.sign(this.vx) || this.dir, projectile: this, persist: true };
  }
  step() {
    const S = this.spec, o = this.owner;
    this.t++; this.pt++;
    if (!o.alive) { this.remove(); return; }
    if (this.phase === 'out') {
      this.vx -= this.dir * S.decel; this.vy += S.grav;
      if (Math.sign(this.vx) !== this.dir || this.pt >= S.outTime) this.turn();
    } else {                                                                // swims home to the bowl, faster and faster
      const tx = o.x + o.facing * 2, ty = o.y - 50, dx = tx - this.x, dy = ty - this.y, d = Math.hypot(dx, dy) || 1;
      const sp = Math.min(S.returnSpeed + this.pt * 0.14, 11);
      this.vx += (dx / d * sp - this.vx) * 0.3; this.vy += (dy / d * sp - this.vy) * 0.3;
      if (d < 12 || this.pt > 160) { this.home(); return; }
    }
    this.x += this.vx; this.y += this.vy;
    this.trail.push([this.x, this.y]); if (this.trail.length > 9) this.trail.shift();
    if (this.t % 4 === 0) this.splash(1);
  }
  splash(n) {
    const R = Math.random;
    for (let i = 0; i < n; i++) this.match.particles.push({ x: this.x, y: this.y, vx: (R() - 0.5) * 1.6, vy: -R() * 1.4, life: 16 + R() * 10, color: i % 2 ? 0xffffff : this.owner.pal.light, size: 2, grav: 0.12 });
  }
  turn() { if (this.phase === 'out') { this.phase = 'back'; this.pt = 0; sfx('djump', 0.4, 1.7); } }
  kill() { if (!this.alive) return; if (this.phase === 'out') { this.turn(); return; } this.remove(); }   // blocked: swims home
  home() { this.splash(6); sfx('item', 0.5, 2.2); this.remove(); }
  remove() { if (!this.alive) return; this.alive = false; this.g.destroy(); this.owner.fishOut = Math.max(0, (this.owner.fishOut || 0) - 1); }
  render() {
    if (!this.alive) return;
    const g = n64For(this.owner, this.g), P = this.owner.pal, fx = Math.sign(this.vx) || this.dir, x = Math.round(this.x), y = Math.round(this.y);
    g.clear();
    this.trail.forEach(([tx, ty], i) => { const k = (i + 1) / this.trail.length; g.fillStyle(P.light, 0.12 + 0.25 * k); g.fillCircle(tx, ty, 2 + 4 * k); });   // the ribbon of water
    const wig = Math.sin(this.t * 0.8) * 2;
    g.fillStyle(0x5a1e08, 1); g.fillEllipse(x, y, 16, 10);                               // outline
    g.fillStyle(0xff8a2a, 1); g.fillEllipse(x, y, 14, 8);                                // body
    g.fillStyle(0xffc070, 1); g.fillEllipse(x + fx * 1, y - 2, 9, 3);                    // glossy back
    g.fillStyle(0xff8a2a, 1); g.fillTriangle(x - fx * 6, y, x - fx * 13, y - 5 + wig, x - fx * 13, y + 5 + wig);   // tail
    g.fillStyle(0xc0501a, 1); g.fillTriangle(x - fx * 1, y - 3, x - fx * 5, y - 7, x + fx * 2, y - 4);           // dorsal fin
    g.fillStyle(0xffffff, 1); g.fillRect(x + fx * 4 - 1, y - 2, 2, 2);                   // eye
    g.fillStyle(0x0b0a14, 1); g.fillRect(x + fx * 4 + (fx > 0 ? 0 : -1), y - 2, 1, 1);
    g.fillStyle(0xffffff, 0.9); g.fillRect(x - 2, y - 3, 3, 1);                          // shine
  }
}

// AERO's DESKTOP (down special): a glossy little computer set down on the floor ahead of him. While AERO
// stays near one he is POWERED UP - stronger, faster, higher jumps, and he takes less knockback (Fighter
// .aeroLevel). Opponents can smash it: it has 30 HP. At most two; a third replaces the oldest. Two out at
// once when he uses his Limit turns it into FULL AERO (Fighter.fullAeroLimit).
export class AeroPC {
  constructor(match, owner, spec) {
    this.match = match; this.owner = owner; this.spec = spec; this.t = 0; this.alive = true; this.id = nextId++;
    this.x = owner.x + owner.facing * spec.ahead; this.y = owner.y - 10; this.vy = 0; this.landed = false;
    this.hp = spec.hp; this.hitIds = new Set(); this.flash = 0; this.shake = 0; this.facing = owner.facing;
    this.g = match.add.graphics(); match.addWorld(this.g);
    sfx('item', 0.5, 0.9); sfx('select', 0.4, 1.6);
  }
  box() { return { x1: this.x - 15, x2: this.x + 15, y1: this.y - 26, y2: this.y }; }
  floorBelow() {
    let best = null;
    for (const p of this.match.stage.platforms) if (this.x >= p.x1 && this.x <= p.x2 && p.y >= this.y - 1 && (best === null || p.y < best)) best = p.y;
    return best;
  }
  inRange(f) { return f.alive && Math.hypot(f.x - this.x, (f.y - 24) - (this.y - 14)) < this.spec.radius; }
  step() {
    this.t++;
    if (this.flash > 0) this.flash--; if (this.shake > 0) this.shake--;
    if (!this.landed) {                                            // set down: drops to the floor below
      this.vy = Math.min(this.vy + 0.5, 9); this.y += this.vy;
      const fl = this.floorBelow();
      if (fl !== null && this.y >= fl) { this.y = fl; this.landed = true; sfx('land', 0.5, 1.4); this.match.puff(this.x, this.y, 0xffffff, 5); }
      if (this.y > 400) { this.destroy(); return; }                // dropped off the stage
    }
    const o = this.owner;
    if (!o.alive) { this.kill(); return; }
    if (this.landed && this.inRange(o)) o.pcBuff = 3;               // AERO is powered up while he's in range
  }
  // attacks that overlap it chip its HP (MatchScene.resolveHits)
  strike(hbs) {
    if (!this.alive) return;
    const b = this.box();
    for (const hb of hbs) {
      if (!hb.owner || hb.owner.team === this.owner.team || hb.grab || this.hitIds.has(hb.id)) continue;
      if (!(hb.x1 < b.x2 && hb.x2 > b.x1 && hb.y1 < b.y2 && hb.y2 > b.y1)) continue;
      this.hitIds.add(hb.id);
      this.hp -= hb.h.dmg || 5; this.flash = 6; this.shake = 8;
      sfx('clang', 0.4, 1.6);
      if (hb.projectile && !hb.persist) hb.projectile.kill();
      if (this.hp <= 0) { this.destroy(); return; }
    }
  }
  destroy() {
    const R = Math.random;
    for (let i = 0; i < 16; i++) { const a = R() * Math.PI * 2, sp = 1.5 + R() * 3.5; this.match.particles.push({ shape: 'shard', x: this.x, y: this.y - 14, vx: Math.cos(a) * sp, vy: Math.sin(a) * sp - 1.5, life: 26 + R() * 14, color: [0xffffff, 0x9ff0ff, 0x3fc8ea][i % 3], drag: 0.94, grav: 0.12, ang: a, size: 2 }); }
    sfx('glitch', 0.7, 0.9); sfx('bighit', 0.5, 1.5);
    this.match.popText({ x: this.x, y: this.y + 40 }, 'PC DOWN!', '#9ff0ff');
    this.kill();
  }
  absorb() { this.absorbed = true; this.kill(); }          // FULL AERO: its power flows into him
  kill() { if (!this.alive) return; this.alive = false; if (!this.absorbed) this.match.puff(this.x, this.y - 12, 0xffffff, 6); this.g.destroy(); }
  render() {
    if (!this.alive) return;
    const g = n64For(this.owner, this.g), P = this.owner.pal, x = Math.round(this.x + (this.shake ? (this.shake % 2 ? 1 : -1) : 0)), y = Math.round(this.y), t = this.t;
    g.clear();
    const o = this.owner, on = this.landed && this.inRange(o) && o.state !== 'respawn';
    if (on) {                                                     // the power link: a glossy beam from the screen to AERO
      const tx = o.x, ty = o.y - 30;
      g.lineStyle(4, P.light, 0.25); g.lineBetween(x, y - 18, tx, ty);
      g.lineStyle(1, 0xffffff, 0.8); g.lineBetween(x, y - 18, tx, ty);
      const k = (t % 20) / 20; g.fillStyle(0xffffff, 1); g.fillCircle(x + (tx - x) * k, y - 18 + (ty - y + 18) * k, 2);
    }
    if (this.landed) { g.lineStyle(1, P.light, 0.18 + 0.08 * Math.sin(t * 0.1)); g.strokeCircle(x, y - 14, this.spec.radius); }   // its range
    const W = this.flash ? 0xffffff : 0xf4fbff;
    // tower
    g.fillStyle(0x0d3550, 1); g.fillRect(x + 8, y - 22, 9, 22);
    g.fillStyle(W, 1); g.fillRect(x + 9, y - 21, 7, 20);
    g.fillStyle(0x9ad8ee, 1); g.fillRect(x + 15, y - 21, 1, 20);
    g.fillStyle(0x3fc8ea, 1); g.fillRect(x + 10, y - 17, 5, 1); g.fillRect(x + 10, y - 15, 5, 1);
    g.fillStyle(t % 30 < 15 ? 0x8be04a : 0x4a9a1e, 1); g.fillRect(x + 12, y - 5, 2, 2);          // power light
    // monitor: rounded glossy white bezel, a wallpaper screen (sky over a green hill), a stand
    g.fillStyle(0x0d3550, 1); g.fillRoundedRect(x - 17, y - 28, 26, 21, 4);
    g.fillStyle(W, 1); g.fillRoundedRect(x - 16, y - 27, 24, 19, 3);
    g.fillStyle(0x3fc8ea, 1); g.fillRect(x - 14, y - 25, 20, 14);
    g.fillStyle(0x9ff0ff, 1); g.fillRect(x - 14, y - 25, 20, 5);
    g.fillStyle(0x8be04a, 1); g.fillEllipse(x - 4, y - 11, 26, 9);
    g.fillStyle(0xd6ff9a, 1); g.fillRect(x - 10, y - 15, 6, 1);
    g.fillStyle(0x3fc8ea, 1); g.fillRect(x - 14, y - 10, 20, 1);
    const sx = x - 14 + ((t * 0.3) % 20); g.fillStyle(0xffffff, 0.5); g.fillRect(Math.round(sx), y - 25, 2, 14);   // the screen's moving shine
    g.fillStyle(0xffffff, 1); g.fillRect(x - 13, y - 24, 4, 1); g.fillRect(x - 13, y - 24, 1, 3);
    g.fillStyle(0x0d3550, 1); g.fillRect(x - 6, y - 8, 4, 4); g.fillRect(x - 11, y - 4, 14, 3);
    g.fillStyle(0xa8cfe0, 1); g.fillRect(x - 5, y - 8, 2, 4); g.fillRect(x - 10, y - 4, 12, 2);
    // keyboard
    g.fillStyle(0x0d3550, 1); g.fillRect(x - 16, y - 2, 14, 2);
    g.fillStyle(0xe6f4fb, 1); g.fillRect(x - 15, y - 2, 12, 1);
    if (this.hp < this.spec.hp) {                                       // health bar once it's been hit
      g.fillStyle(0x0b0a14, 0.8); g.fillRect(x - 14, y - 34, 28, 3);
      g.fillStyle(this.hp > this.spec.hp * 0.4 ? 0x8be04a : 0xff5a5a, 1); g.fillRect(x - 13, y - 33, 26 * Math.max(0, this.hp) / this.spec.hp, 1);
    }
  }
}

// FULL AERO's down special: a glossy cloud overhead that sprays CDs at the nearest opponent, fast - 5% each.
export class CdCloud {
  constructor(match, owner, spec) {
    this.match = match; this.owner = owner; this.spec = spec; this.t = 0; this.life = spec.life; this.alive = true; this.id = nextId++;
    this.x = owner.x + owner.facing * spec.ahead; this.y = owner.y - spec.height; this.y0 = this.y;
    this.g = match.add.graphics(); match.addWorld(this.g);
    owner.cdCloud = this;
    sfx('item', 0.5, 0.8); match.puff(this.x, this.y, 0xffffff, 10);
  }
  target() {
    let best = null, bd = 1e9;
    for (const f of this.match.fighters) if (f.alive && f.team !== this.owner.team && f.state !== 'respawn') { const d = Math.hypot(f.x - this.x, f.y - this.y); if (d < bd) { bd = d; best = f; } }
    return best;
  }
  step() {
    const S = this.spec;
    this.t++;
    const o = this.owner;
    if (!o.alive) { this.kill(); return; }
    this.x += ((o.x + o.facing * S.ahead) - this.x) * 0.04;                 // follows him around, loosely
    this.y0 += ((o.y - S.height) - this.y0) * 0.04; this.y = this.y0 + Math.sin(this.t * 0.08) * 3;
    if (this.t > 10 && this.t % S.every === 0) {
      const tg = this.target();
      if (tg) {
        const ang = Math.atan2(tg.y - 26 - this.y, tg.x - this.x) + (Math.random() - 0.5) * S.spread;
        // CDs fired in the same short window share one hit id, so each opponent takes at most one CD per window
        this.match.projectiles.push(new FlyingCD(this.match, o, S.cd, this.x, this.y + 6, ang, 'cd' + this.id + ':' + Math.floor(this.t / S.window)));
        sfx('swing', 0.25, 2 + Math.random() * 0.3);
      }
    }
    if (this.t >= this.life) this.kill();
  }
  kill() { if (!this.alive) return; this.alive = false; this.match.puff(this.x, this.y, 0xffffff, 8); this.g.destroy(); if (this.owner.cdCloud === this) this.owner.cdCloud = null; }
  render() {
    if (!this.alive) return;
    const g = n64For(this.owner, this.g), P = this.owner.pal, x = this.x, y = this.y, w = 56;
    const fade = Math.min(1, this.t / 8, (this.life - this.t) / 16);
    g.clear();
    const puffs = [[-0.36, 0, 0.26], [-0.12, -0.12, 0.32], [0.16, -0.08, 0.3], [0.38, 0.02, 0.22], [0, 0.06, 0.3]];
    g.fillStyle(P.deep, 0.9 * fade); for (const [px, py, r] of puffs) g.fillCircle(x + px * w, y + py * w + 2, r * w + 1);
    g.fillStyle(0xe8f8ff, fade); for (const [px, py, r] of puffs) g.fillCircle(x + px * w, y + py * w, r * w);
    g.fillStyle(0xf3c358, 0.8 * fade); g.fillRect(x - w * 0.45, y + w * 0.12, w * 0.9, 2);                 // a gold lining
    g.fillStyle(0xffffff, fade); g.fillRect(x - w * 0.2, y - w * 0.3, w * 0.18, 2); g.fillRect(x - w * 0.2, y - w * 0.3, 2, 4);
  }
}

// a spinning compact disc: rainbow sheen, silver face, a hole in the middle
export class FlyingCD {
  constructor(match, owner, hit, x, y, ang, group) {
    this.match = match; this.owner = owner; this.hit = hit; this.x = x; this.y = y; this.group = group;
    this.vx = Math.cos(ang) * hit.speed; this.vy = Math.sin(ang) * hit.speed; this.dir = Math.sign(this.vx) || 1;
    this.t = 0; this.alive = true; this.id = nextId++; this.kind = 'CD';
    this.g = match.add.graphics(); match.addWorld(this.g);
  }
  hitbox() { return { x1: this.x - 6, x2: this.x + 6, y1: this.y - 6, y2: this.y + 6, h: this.hit, owner: this.owner, id: this.group || this.id, facing: this.dir, projectile: this }; }
  step() {
    this.t++; this.x += this.vx; this.y += this.vy;
    const P = this.match.stage.platforms[0];
    if ((this.x > P.x1 && this.x < P.x2 && this.y > P.y + 2 && this.y < P.bottom) || this.t > 45) this.kill();
  }
  kill() { if (!this.alive) return; this.alive = false; this.match.puff(this.x, this.y, 0xe6f4fb, 3); this.g.destroy(); }
  render() {
    if (!this.alive) return;
    const g = n64For(this.owner, this.g), x = Math.round(this.x), y = Math.round(this.y), sq = Math.abs(Math.cos(this.t * 0.6));
    g.clear();
    g.fillStyle(0x0d3550, 1); g.fillEllipse(x, y, 13, 13 * Math.max(0.25, sq) + 1);
    g.fillStyle(0xdfe8ee, 1); g.fillEllipse(x, y, 11, 11 * Math.max(0.2, sq));
    const cols = [0xff9ad8, 0x9ff0ff, 0xd6ff9a, 0xfff2a8];
    g.fillStyle(cols[Math.floor(this.t / 2) % 4], 0.8); g.fillEllipse(x - 2, y - 1, 5, 4 * Math.max(0.2, sq));   // rainbow sheen
    g.fillStyle(0x0d3550, 1); g.fillRect(x - 1, y - 1, 2, 2);
  }
}

// ---------------------------------------------------------------- WHAT ONCE WAS (test fighter)
// MISSING POSTER: a paper poster flung from its claw. It flutters forward, rising and dipping; whoever it
// hits is MARKED - posted MISSING - for a moment (they take more damage, see Fighter.dmgTakenMult).
// Costumes change what a "poster" is: FRUTIGER sends it inside a glossy bubble, ROOT ACCESS throws an
// ERROR popup window, RONIN a paper talisman (ofuda) with a red seal.
// an old desktop's arrow mouse pointer, tip at (x, y) (DIAL-UP); `down` = mid-click (it darkens)
export function drawCursor(g, x, y, down = 0, a = 1) {
  const rows = [1, 2, 3, 4, 5, 6, 7, 4, 2];
  g.fillStyle(0x000000, a); for (let r = 0; r < rows.length; r++) g.fillRect(x - 1, y + r - 1, rows[r] + 2, 3);
  g.fillStyle(down ? 0xc0c0c0 : 0xffffff, a); for (let r = 0; r < 7; r++) g.fillRect(x, y + r, Math.max(1, rows[r] - 1), 1);
  g.fillRect(x + 2, y + 7, 1, 2);
}
// a little grey dialog window with a blue title bar and its [x] (DIAL-UP)
export function drawMiniWindow(g, x, y, w, h, a = 1, title = 0x0a2484) {
  g.fillStyle(0x000000, a); g.fillRect(x - 1, y - 1, w + 2, h + 2);
  g.fillStyle(0xffffff, a); g.fillRect(x, y, w, h);
  g.fillStyle(0xc0c0c0, a); g.fillRect(x + 1, y + 1, w - 1, h - 1);
  g.fillStyle(title, a); g.fillRect(x + 1, y + 1, w - 2, Math.max(2, Math.round(h * 0.22)));
  g.fillStyle(0xc0c0c0, a); g.fillRect(x + w - 4, y + 1, 3, Math.max(2, Math.round(h * 0.22)));
  g.fillStyle(0x000000, a); g.fillRect(x + w - 3, y + 2, 1, 1);
}
export function drawPoster(g, x, y, tilt = 0, a = 1, s = 1, style = null) {
  x = Math.round(x); y = Math.round(y);
  if (style === 'wowDial') {                                       // DIAL-UP: a dialog box - MISSING.TXT, a face, an OK button
    const w = 16 * s, h = 13 * s;
    drawMiniWindow(g, x - w / 2, y - h / 2, w, h, a);
    g.fillStyle(0xffffff, a); g.fillRect(x - w / 2 + 2, y - h / 2 + 4 * s, w - 4, 6 * s);
    g.fillStyle(0xc8281e, a); g.fillRect(x - w / 2 + 3, y - h / 2 + 5 * s, 4 * s, 1);
    g.fillStyle(0x3a342a, a); g.fillRect(x + 1 + Math.round(tilt), y - h / 2 + 5 * s, 3 * s, 2 * s); g.fillRect(x + Math.round(tilt), y - h / 2 + 7 * s, 5 * s, 2 * s);
    g.fillStyle(0x000000, a); g.fillRect(x - 3 * s, y + h / 2 - 3 * s, 6 * s, 2 * s); g.fillStyle(0xc0c0c0, a); g.fillRect(x - 3 * s + 1, y + h / 2 - 3 * s + 1, 6 * s - 2, 2 * s - 2);   // [ OK ]
    return;
  }
  if (style === 'wowHack') {
    const w = 15 * s, h = 11 * s;
    g.fillStyle(0x3ae060, a); g.fillRect(x - w / 2 - 1, y - h / 2 - 1, w + 2, h + 2);
    g.fillStyle(0x020a04, a); g.fillRect(x - w / 2, y - h / 2, w, h);
    g.fillStyle(0x3ae060, a); g.fillRect(x - w / 2, y - h / 2, w, 2 * s);                         // title bar
    g.fillStyle(0xff2a2a, a); g.fillRect(x + w / 2 - 3 * s, y - h / 2, 2 * s, 2 * s);             // [x]
    g.fillStyle(0xff2a2a, a); g.fillRect(x - w / 2 + 2, y - h / 2 + 4 * s, 5 * s, 2 * s);         // ERROR
    g.fillStyle(0x3ae060, a); g.fillRect(x - w / 2 + 2, y - h / 2 + 7 * s, w - 4, 1); g.fillRect(x - w / 2 + 2, y - h / 2 + 9 * s, w - 7, 1);
    return;
  }
  if (style === 'wowRonin') {
    const w = 7 * s, h = 16 * s;
    g.fillStyle(0x1a0606, a); g.fillRect(x - w / 2 - 1, y - h / 2 - 1, w + 2, h + 2);
    g.fillStyle(0xf4ecd8, a); g.fillRect(x - w / 2, y - h / 2, w, h);
    g.fillStyle(0x1a1614, a); for (let i = 0; i < 4; i++) g.fillRect(x - 1 + ((i * 3) % 3) - 1 + Math.round(tilt), y - h / 2 + 2 + i * 3 * s, 3, 2);   // ink strokes
    g.fillStyle(0xc8281e, a); g.fillCircle(x, y + h / 2 - 3 * s, 2 * s);                          // the red seal
    return;
  }
  if (style === 'wowAero') {
    g.fillStyle(0x9ff0ff, 0.2 * a); g.fillCircle(x, y, 11 * s);
    g.lineStyle(1, 0xffffff, 0.9 * a); g.strokeCircle(x, y, 11 * s);
    g.fillStyle(0xffffff, a); g.fillRect(x - 7 * s, y - 7 * s, 3, 1); g.fillRect(x - 7 * s, y - 7 * s, 1, 3);   // gloss
  }
  const w = 10 * s, h = 13 * s, sk = Math.round(tilt * 2);
  g.fillStyle(0x16120a, a); g.fillRect(x - w / 2 - 1, y - h / 2 - 1, w + 2, h + 2);
  g.fillStyle(0xe8e2cc, a); g.fillRect(x - w / 2, y - h / 2, w, h);
  g.fillStyle(0xc8281e, a); g.fillRect(x - w / 2 + 1, y - h / 2 + 1, w - 2, 2 * s);             // MISSING
  g.fillStyle(0x3a342a, a); g.fillRect(x - 2 * s + sk, y - h / 2 + 4 * s, 4 * s, 3 * s);         // a face
  g.fillRect(x - 3 * s + sk, y - h / 2 + 7 * s, 6 * s, 2 * s);
  g.fillStyle(0x8a8478, a); g.fillRect(x - w / 2 + 1, y + h / 2 - 3 * s, w - 2, 1); g.fillRect(x - w / 2 + 1, y + h / 2 - 2, w - 4, 1);   // text lines
}
export class MissingPoster {
  constructor(match, owner, spec) {
    this.match = match; this.owner = owner; this.spec = spec; this.t = 0; this.alive = true; this.id = nextId++;
    this.dir = owner.facing;
    this.x = owner.x + owner.facing * 30; this.y = owner.y - 34; this.y0 = this.y;
    this.vx = this.dir * spec.speed; this.life = spec.life;
    this.g = match.add.graphics(); match.addWorld(this.g);
    sfx('swing', 0.4, 1.7); sfx('petal', 0.5, 0.6);
  }
  hitbox() { return { x1: this.x - 7, x2: this.x + 7, y1: this.y - 9, y2: this.y + 9, h: this.spec.hit, owner: this.owner, id: this.id, facing: this.dir, projectile: this }; }
  step() {
    this.t++;
    this.vx *= 0.985;
    this.x += this.vx; this.y = this.y0 + Math.sin(this.t * 0.18) * this.spec.flutter - this.t * 0.05;
    if (this.t % 4 === 0) this.match.particles.push({ x: this.x - this.dir * 6, y: this.y + 4, vx: -this.dir * 0.3, vy: 0.2, life: 12, color: 0xe8e2cc, size: 1, grav: 0 });
    if (--this.life <= 0) this.remove(true);
  }
  // it hit someone: they're posted MISSING
  kill() {
    if (!this.alive) return;
    let best = null, bd = 1e9;
    for (const f of this.match.fighters) { if (!f.alive || f.team === this.owner.team) continue; const d = Math.hypot(f.x - this.x, f.y - 26 - this.y); if (d < bd) { bd = d; best = f; } }
    if (best && bd < 40 && best.state === 'hitstun') best.markMissing(this.spec.mark, this.owner.style);
    sfx('petal', 0.6, 1.2); this.remove(false);
  }
  remove(fade) {
    if (!this.alive) return; this.alive = false; this.g.destroy();
    if (fade) this.match.puff(this.x, this.y, 0xe8e2cc, 4);
    if (this.owner.posterOut === this) this.owner.posterOut = null;
  }
  render() {
    if (!this.alive) return;
    const g = this.g; g.clear();
    drawPoster(g, this.x, this.y, Math.sin(this.t * 0.3), Math.min(1, this.life / 10), 1, this.owner.style);
  }
}

// WRONG DOOR: a plain office door in a scrap of yellow wallpaper, standing on the floor. Using the down
// special again steps WHAT ONCE WAS out of it. Attacks chip its HP (like AERO's computers).
// Sized for a fighter: the opening is a bit taller and wider than a fighter's body (50 px tall), so
// it (or anyone) visibly fits through it.
export const DOOR = { w: 30, h: 64 };          // the doorway opening
// Costume doors: FRUTIGER a glass door onto a blue sky, ROOT ACCESS a wireframe portal, RONIN a sliding shoji screen.
export function drawDoor(g, x, y, open = 0, a = 1, flash = false, style = null) {
  x = Math.round(x); y = Math.round(y);
  const W = DOOR.w, H = DOOR.h, hw = W / 2, fr = 3, pw = hw + fr + 6, ph = H + fr + 8;
  if (style === 'wowAero' || style === 'wowHack' || style === 'wowRonin' || style === 'wowDial') return drawStyledDoor(g, x, y, open, a, flash, style, W, H, hw, fr);
  g.fillStyle(0x16120a, a); g.fillRect(x - pw - 1, y - ph - 1, pw * 2 + 2, ph + 1);
  g.fillStyle(0xcbb662, a); g.fillRect(x - pw, y - ph, pw * 2, ph);          // the wallpaper patch
  g.fillStyle(0xb09a48, a * 0.7); for (let sx = x - pw + 2; sx < x + pw; sx += 5) g.fillRect(sx, y - ph, 1, ph);
  g.fillStyle(0xa08c40, a); g.fillRect(x - pw, y - 4, pw * 2, 4);            // skirting board
  g.fillStyle(0x3a2e14, a); g.fillRect(x - hw - fr, y - H - fr, W + fr * 2, H + fr);   // frame
  g.fillStyle(0x5a4a24, a); g.fillRect(x - hw - fr, y - H - fr, W + fr * 2, 1);
  g.fillStyle(0x050403, a); g.fillRect(x - hw, y - H, W, H);                 // the dark beyond
  g.fillStyle(0x1a1608, a); g.fillRect(x - hw, y - 3, W, 3);                 // a sliver of floor through the gap
  const w = Math.max(0, Math.round(W * (1 - open)));
  if (w > 0) {                                                                // the door, swinging open on its left hinge
    const L = x - hw, top = y - H;
    g.fillStyle(flash ? 0xffffff : 0xe2d6a0, a); g.fillRect(L, top, w, H);
    g.fillStyle(0xbfb07a, a); g.fillRect(L + w - 1, top, 1, H);
    if (w > 12) {                                                             // two recessed panels
      g.fillStyle(0xbfb07a, a); g.fillRect(L + 4, top + 5, w - 8, 22); g.fillRect(L + 4, top + 32, w - 8, 26);
      g.fillStyle(0xe2d6a0, a); g.fillRect(L + 5, top + 6, w - 10, 20); g.fillRect(L + 5, top + 33, w - 10, 24);
    }
    if (w > W - 6) { g.fillStyle(0x8a7a4a, a); g.fillRect(L + w - 6, y - 32, 3, 3); g.fillStyle(0xf0e6b8, a); g.fillRect(L + w - 6, y - 32, 1, 1); }   // knob, at hand height
    g.fillStyle(0x3a2e14, a * 0.6); g.fillRect(L + 1, top + 8, 1, 3); g.fillRect(L + 1, y - 14, 1, 3);   // hinges
  }
}
function drawStyledDoor(g, x, y, open, a, flash, style, W, H, hw, fr) {
  const L = x - hw, top = y - H, w = Math.max(0, Math.round(W * (1 - open)));
  if (style === 'wowAero') {
    g.fillStyle(0x0d3550, a); g.fillRect(L - fr - 1, top - fr - 1, W + fr * 2 + 2, H + fr + 1);
    g.fillStyle(0xf4fbff, a); g.fillRect(L - fr, top - fr, W + fr * 2, H + fr);              // glossy white frame
    for (let i = 0; i < 6; i++) { g.fillStyle([0x3fc8ea, 0x5ad2ee, 0x7adcf2, 0x9ae6f6, 0xb8eef8, 0xd6f6fb][i], a); g.fillRect(L, top + i * H / 6, W, H / 6 + 1); }   // the sky beyond
    g.fillStyle(0xffffff, 0.9 * a); g.fillEllipse(x - 4, top + 14, 14, 5); g.fillEllipse(x + 6, top + 26, 10, 4);   // clouds
    g.fillStyle(0x8be04a, a); g.fillEllipse(x, y + 2, W + 8, 14);                            // a green hill
    if (w > 0) {                                                                             // the glass door, swinging open
      g.fillStyle(flash ? 0xffffff : 0x9ff0ff, 0.45 * a); g.fillRect(L, top, w, H);
      g.lineStyle(1, 0xffffff, a); g.strokeRect(L + 0.5, top + 0.5, w - 1, H - 1);
      g.fillStyle(0xffffff, 0.8 * a); for (let i = 0; i < 3; i++) g.fillRect(L + 3 + i * 2, top + 4 + i * 6, 2, Math.min(18, H / 3));   // shine
      if (w > W - 6) { g.fillStyle(0x3fc8ea, a); g.fillRect(L + w - 5, y - 32, 2, 6); }
    }
    return;
  }
  if (style === 'wowDial') {                                       // DIAL-UP: a window standing on the floor - the dark inside it
    drawMiniWindow(g, L - fr - 2, top - fr - 10, W + fr * 2 + 4, H + fr + 10, a);
    g.fillStyle(0xffffff, a); for (let i = 0; i < 3; i++) g.fillRect(L + 1 + i * 4, top - 8, 2, 1);   // the title, too small to read
    g.fillStyle(0x000000, a); g.fillRect(L, top, W, H);                                       // the dark beyond
    g.fillStyle(0x2a5ad8, 0.4 * a); for (let yy = top + 2; yy < y; yy += 3) g.fillRect(L, yy, W, 1);   // CRT scanlines
    if (w > 0) {                                                                              // a teal desktop "door", folding away
      g.fillStyle(flash ? 0xffffff : 0x108484, a); g.fillRect(L, top, w, H);
      if (w > 14) {                                                                           // a folder icon on it
        g.fillStyle(0xffd23a, a); g.fillRect(L + w / 2 - 6, top + 22, 12, 9); g.fillRect(L + w / 2 - 6, top + 20, 5, 2);
        g.fillStyle(0xb8901a, a); g.fillRect(L + w / 2 - 6, top + 30, 12, 1);
        g.fillStyle(0xffffff, a); g.fillRect(L + w / 2 - 5, top + 34, 10, 2);
      }
    }
    return;
  }
  if (style === 'wowHack') {
    g.fillStyle(0x000000, 0.9 * a); g.fillRect(L, top, W, H);
    const fl = flash ? 0xffffff : 0x3ae060;
    g.lineStyle(1, fl, a); g.strokeRect(L - 0.5, top - 0.5, W + 1, H + 1); g.strokeRect(L - 3.5, top - 3.5, W + 7, H + 4);
    g.fillStyle(0x3ae060, 0.5 * a); for (let i = 1; i < 8; i++) g.fillRect(x - Math.round(hw * (1 - i / 8)), top + H - i * 8, Math.round(W * (1 - i / 8)), 1);   // a tunnel of wireframe
    g.fillStyle(0x3ae060, a); g.fillRect(L, top - 8, W, 4); g.fillStyle(0x020a04, a); g.fillRect(L + 2, top - 7, 3, 2); g.fillRect(L + 7, top - 7, 9, 2);   // "> door"
    if (w > 0) { g.fillStyle(0x0e3a1a, 0.85 * a); g.fillRect(L, top, w, H); g.fillStyle(0x3ae060, a); for (let yy = top + 4; yy < y - 2; yy += 6) g.fillRect(L + 2, yy, Math.max(0, w - 4 - ((yy * 7) % 9)), 1); }   // scrolling code
    return;
  }
  // RONIN: a shoji screen in a dark wood frame; it slides open sideways
  g.fillStyle(0x1a0606, a); g.fillRect(L - fr - 1, top - fr - 4, W + fr * 2 + 2, H + fr + 4);
  g.fillStyle(0x3a2a1a, a); g.fillRect(L - fr, top - fr - 3, W + fr * 2, H + fr + 3);
  g.fillStyle(0x1a0606, a); g.fillRect(L, top, W, H);                                        // the dark room beyond
  g.fillStyle(0xff8a5a, 0.25 * a); g.fillCircle(x, top + 20, 8);                            // a lantern glowing far inside
  if (w > 0) {
    const sx = L + (W - w);                                                                  // slides to the right
    g.fillStyle(flash ? 0xffffff : 0xf0e4c8, a); g.fillRect(sx, top, w, H);
    g.fillStyle(0x3a2a1a, a); for (let yy = top + 10; yy < y; yy += 12) g.fillRect(sx, yy, w, 1);
    for (let xx = sx + 7; xx < sx + w; xx += 8) g.fillRect(xx, top, 1, H);
    g.fillRect(sx, top, 2, H);
  }
}
export class WrongDoor {
  constructor(match, owner, spec) {
    this.match = match; this.owner = owner; this.spec = spec; this.t = 0; this.life = spec.life; this.alive = true; this.id = nextId++;
    this.hp = spec.hp; this.hitIds = new Set(); this.flash = 0; this.shake = 0;
    const floor = (x) => { let best = null; for (const p of match.stage.platforms) if (x >= p.x1 + 26 && x <= p.x2 - 26 && p.y >= owner.y - 2 && (!best || p.y < best.y)) best = p; return best; };
    let x = owner.x - owner.facing * spec.behind, p = floor(x);   // (26 px margin keeps the whole door on the floor)
    if (!p) { x = owner.x; p = floor(x); }                                  // no floor behind him: right where he stands
    if (!p) { this.alive = false; return; }                                 // nothing below at all
    this.x = x; this.y = p.y; this.platform = p;
    this.g = match.add.graphics(); match.addWorld(this.g);
    sfx('land', 0.6, 0.6); sfx('shield', 0.35, 0.5);
    match.puff(this.x, this.y - 4, 0xcbb662, 6);
  }
  box() { return { x1: this.x - DOOR.w / 2 - 3, x2: this.x + DOOR.w / 2 + 3, y1: this.y - DOOR.h - 3, y2: this.y }; }
  step() {
    this.t++;
    if (this.flash > 0) this.flash--; if (this.shake > 0) this.shake--;
    if (!this.owner.alive || this.t >= this.life) { this.match.puff(this.x, this.y - 32, 0xcbb662, 10); this.kill(); }
  }
  strike(hbs) {
    if (!this.alive) return;
    const b = this.box();
    for (const hb of hbs) {
      if (!hb.owner || hb.owner.team === this.owner.team || hb.grab || this.hitIds.has(hb.id)) continue;
      if (!(hb.x1 < b.x2 && hb.x2 > b.x1 && hb.y1 < b.y2 && hb.y2 > b.y1)) continue;
      this.hitIds.add(hb.id);
      this.hp -= hb.h.dmg || 5; this.flash = 6; this.shake = 8;
      sfx('land', 0.6, 0.8);
      if (hb.projectile && !hb.persist) hb.projectile.kill();
      if (this.hp <= 0) { this.destroy(); return; }
    }
  }
  destroy() {
    const R = Math.random;
    for (let i = 0; i < 14; i++) { const a = R() * Math.PI * 2, sp = 1.5 + R() * 3; this.match.particles.push({ shape: 'shard', x: this.x, y: this.y - 32, vx: Math.cos(a) * sp, vy: Math.sin(a) * sp - 1.5, life: 26 + R() * 14, color: [0xe2d6a0, 0xcbb662, 0x3a2e14][i % 3], drag: 0.94, grav: 0.14, ang: a }); }
    sfx('bighit', 0.5, 1.3);
    this.match.popText({ x: this.x, y: this.y + 40 }, 'DOOR BROKEN!', '#e2d6a0');
    this.kill();
  }
  use() { this.kill(); }                                                    // he came out of it: it's gone
  kill() { if (!this.alive) return; this.alive = false; if (this.g) this.g.destroy(); if (this.owner.doorOut === this) this.owner.doorOut = null; }
  render() {
    if (!this.alive) return;
    const g = this.g, fade = Math.min(1, this.t / 6) * (this.life - this.t < 60 && (this.t >> 2) % 2 ? 0.5 : 1);
    g.clear();
    drawDoor(g, this.x + (this.shake ? (this.shake % 2 ? 1 : -1) : 0), this.y, 0, fade, this.flash > 0, this.owner.style);
    if (this.hp < this.spec.hp) {
      const by = this.y - DOOR.h - 22;
      g.fillStyle(0x0b0a14, 0.8); g.fillRect(this.x - 14, by, 28, 3);
      g.fillStyle(this.hp > this.spec.hp * 0.4 ? 0xe2d6a0 : 0xff5a5a, 1); g.fillRect(this.x - 13, by + 1, 26 * Math.max(0, this.hp) / this.spec.hp, 1);
    }
  }
}

// THE TANK's CANNON (ROSEMARY in RED ARMY, lastSeen.js TANK neutralB.shell): a shell fired from the gun's muzzle in a long,
// falling arc, a trail of smoke behind it. It blows up on the first fighter it hits or when it reaches the ground: a
// fireball, smoke, and a blast that throws everyone near it outward.
export class TankShell {
  constructor(match, owner, spec) {
    this.match = match; this.owner = owner; this.spec = spec;
    this.dir = owner.facing;
    this.x = owner.x + owner.facing * owner.def.handOffset.x; this.y = owner.y + owner.def.handOffset.y;
    this.vx = this.dir * spec.speed; this.vy = spec.lift;
    this.life = spec.life; this.t = 0; this.alive = true; this.id = nextId++;
    this.g = match.add.graphics(); match.addWorld(this.g);
    sfx('bighit', 0.7, 0.6); sfx('thunder', 0.35, 1.5); match.shake(4, 4);
  }
  hitbox() { return { x1: this.x - 5, x2: this.x + 5, y1: this.y - 4, y2: this.y + 4, h: this.spec.hit, owner: this.owner, id: this.id, facing: this.dir, projectile: this }; }
  step() {
    this.t++;
    this.vy += this.spec.grav; this.x += this.vx; this.y += this.vy;
    if (this.t % 2 === 0) this.match.particles.push({ x: this.x - this.dir * 6, y: this.y, vx: -this.dir * 0.3, vy: -0.3, life: 22, color: this.t % 4 ? 0x8a8478 : 0x5a5852, size: 3, grav: -0.01, drag: 0.95 });
    const P = this.match.stage.platforms.find((p) => this.x >= p.x1 && this.x <= p.x2 && this.y >= p.y && this.y - this.vy < p.y + 2 && (p.solid || this.vy > 0));
    if (P) { this.y = P.y; this.kill(); return; }
    if (--this.life <= 0 || this.y > 330) this.kill();
  }
  // it blows up: everyone in the blast is thrown outward (the one it hit directly isn't hit twice - same id)
  kill() {
    if (!this.alive) return; this.alive = false; this.g.destroy();
    const m = this.match, S = this.spec, x = this.x, y = this.y;
    sfx('bighit', 0.9, 0.5); m.shake(8, 8);
    for (let i = 0; i < 18; i++) { const a = Math.random() * Math.PI * 2, sp = 1 + Math.random() * 4; m.particles.push({ x, y, vx: Math.cos(a) * sp, vy: Math.sin(a) * sp - 1, life: 20 + Math.random() * 16, color: [0xff8a2a, 0xffe08a, 0xffffff, 0x5a5852][i % 4], size: 2 + (i % 3), grav: 0.08, drag: 0.94 }); }
    m.particles.push({ shape: 'ring', x, y, vx: 0, vy: 0, life: 14, maxLife: 14, r: 8, dr: 4, color: 0xffd040, grav: 0 });
    for (let i = 0; i < 5; i++) m.particles.push({ x: x + (Math.random() - 0.5) * 20, y: y - Math.random() * 16, vx: 0, vy: -0.6, life: 40, color: 0x3a3832, size: 5, grav: -0.02, drag: 0.97 });
    for (const o of m.fighters) {
      if (o === this.owner || !o.alive || o.team === this.owner.team || o.isIntangible()) continue;
      const c = o.center();
      if (Math.hypot(c.x - x, c.y - y) <= S.radius + 10) {
        const key = this.id + ':' + o.slot; if (m.hits.has(key)) continue; m.hits.add(key);
        if (o.state === 'shield') m.shieldHit(o, { h: S.hit, owner: this.owner, x1: x, x2: x }); else m.applyHit(o, { h: S.hit, owner: this.owner, facing: Math.sign(c.x - x) || this.dir, id: this.id, projectile: this }, x);
      }
    }
  }
  render() {
    if (!this.alive) return;
    const g = this.g, x = Math.round(this.x), y = Math.round(this.y), a = Math.atan2(this.vy, this.vx);
    g.clear();
    g.lineStyle(4, 0x2a2a20, 1); g.lineBetween(x - Math.cos(a) * 5, y - Math.sin(a) * 5, x + Math.cos(a) * 4, y + Math.sin(a) * 4);
    g.lineStyle(2, 0x8a8a6a, 1); g.lineBetween(x - Math.cos(a) * 4, y - Math.sin(a) * 4, x + Math.cos(a) * 3, y + Math.sin(a) * 3);
    g.fillStyle(0xffd040, 1); g.fillCircle(x + Math.cos(a) * 5, y + Math.sin(a) * 5, 1.5);
    g.fillStyle(0xff8a2a, 0.8); g.fillCircle(x - Math.cos(a) * 7, y - Math.sin(a) * 7, 2);
  }
}

/**
 * THE DEVOTED's OFFERING (neutral special): a glob of black sludge flung in an arc. It hits the first fighter it
 * touches; wherever it lands it splats and stains the floor (his `stain()`).
 * spec: { speed, lift, grav, life, hit, r }; the throw passes `vx`/`vy` so several can fan out.
 */
export class SludgeGlob {
  constructor(match, owner, spec, vx, vy) {
    this.match = match; this.owner = owner; this.spec = spec; this.dir = owner.facing;
    this.x = owner.x + owner.facing * 10; this.y = owner.y - 40;
    this.vx = vx; this.vy = vy; this.life = spec.life; this.t = 0; this.alive = true; this.id = nextId++;
    this.g = match.add.graphics(); match.addWorld(this.g);
  }
  hitbox() { const r = this.spec.r; return { x1: this.x - r, x2: this.x + r, y1: this.y - r, y2: this.y + r, h: this.spec.hit, owner: this.owner, id: this.id, facing: this.dir, projectile: this }; }
  /** Flies on its arc; lands on (or falls off) the stage. */
  step() {
    this.t++; this.vy += this.spec.grav; this.x += this.vx; this.y += this.vy;
    if (this.t % 3 === 0) this.match.particles.push({ x: this.x, y: this.y, vx: 0, vy: 0.4, life: 14, color: 0x0e0c12, size: 2, grav: 0.1 });
    const P = this.match.stage.platforms.find((p) => this.x >= p.x1 && this.x <= p.x2 && this.y >= p.y && this.y - this.vy < p.y + 2 && (p.solid || this.vy > 0));
    if (P) { this.y = P.y; this.splat(P); return; }
    if (--this.life <= 0 || this.y > 330) this.kill();
  }
  /** Lands: a splash and a stain where it hit the floor. */
  splat(plat) {
    const m = this.match, R = Math.random;
    sfx('hit', 0.3, 0.5);
    for (let i = 0; i < 8; i++) m.particles.push({ x: this.x, y: this.y - 2, vx: (R() - 0.5) * 3, vy: -0.8 - R() * 1.8, life: 18, color: [0x060508, 0x1a1720, 0x6a3a7a][i % 3], size: 2, grav: 0.18 });
    if (this.owner.stain) this.owner.stain(this.x, plat, 6 + (this.owner.sludge || 0) * 2);
    this.kill();
  }
  kill() { if (!this.alive) return; this.alive = false; this.g.destroy(); }
  /** Draws the glob: a black blob of sludge with a purple glint. */
  render() {
    if (!this.alive) return;
    const g = this.g, x = Math.round(this.x), y = Math.round(this.y), r = this.spec.r;
    g.clear();
    g.fillStyle(0x060508, 1); g.fillCircle(x, y, r); g.fillStyle(0x2e2a38, 1); g.fillCircle(x - 1, y - 1, r * 0.45);
    g.fillStyle(0x6a3a7a, 0.9); g.fillRect(x - 1, y - r, 2, 1);                        // a purple glint
    g.fillStyle(0x060508, 1); g.fillRect(x - this.dir * (r + 1), y - 1, 2, 2);          // a trailing drip
  }
}

/**
 * THE DEVOTED's THE MAW (neutral special): a puddle of sludge that bubbles on the floor for a moment, then a jaw of
 * sludge snaps up out of it - the bite pops anyone over it into the air - and sinks back, leaving a stain.
 * spec: { warn, bite, sink, r, hit } (from devoted.js neutralB.maw, r and hit already for his stage).
 */
export class SludgeMaw {
  constructor(match, owner, plat, x, spec) {
    this.match = match; this.owner = owner; this.plat = plat; this.dx = x - plat.x1; this.spec = spec; this.dir = owner.facing;
    this.x = x; this.y = plat.y; this.t = 0; this.alive = true; this.id = nextId++;
    this.g = match.add.graphics(); match.addWorld(this.g);
  }
  /** The bite, only while its jaws are up. */
  hitbox() {
    const S = this.spec, r = S.r;
    if (this.t < S.warn || this.t >= S.warn + S.bite) return null;
    return { x1: this.x - r, x2: this.x + r, y1: this.y - r * 2.6, y2: this.y + 2, h: S.hit, owner: this.owner, id: this.id, facing: this.dir, projectile: this, persist: true };
  }
  /** Bubbles, bites, sinks; rides a moving platform. */
  step() {
    const S = this.spec, m = this.match, R = Math.random;
    this.t++; this.x = this.plat.x1 + this.dx; this.y = this.plat.y;
    if (this.t < S.warn && this.t % 4 === 0) m.particles.push({ x: this.x + (R() - 0.5) * S.r * 1.4, y: this.y - 1, vx: 0, vy: -0.5 - R(), life: 10, color: 0x2e2a38, size: 2, grav: 0.05 });
    if (this.t === S.warn) {
      sfx('bighit', 0.5, 0.6); sfx('curse', 0.4, 0.8); m.shake(3, 5);
      for (let i = 0; i < 12; i++) m.particles.push({ x: this.x + (R() - 0.5) * S.r * 2, y: this.y - 4, vx: (R() - 0.5) * 3, vy: -2 - R() * 4, life: 20, color: [0x060508, 0x1a1720, 0x6a3a7a][i % 3], size: 3, grav: 0.25 });
      if (this.owner.stain) this.owner.stain(this.x, this.plat, S.r);
    }
    if (this.t >= S.warn + S.bite + S.sink) this.kill();
  }
  kill() { if (!this.alive) return; this.alive = false; this.g.destroy(); }
  /** Draws it: the bubbling puddle, then the jaws of black sludge with white teeth snapping up and shut, then sinking. */
  render() {
    if (!this.alive) return;
    const S = this.spec, g = this.g, x = Math.round(this.x), y = Math.round(this.y), r = S.r, t = this.t;
    g.clear();
    const pw = Math.min(1, t / 6) * r * 2.4;
    g.fillStyle(0x060508, 0.95); g.fillEllipse(x, y + 1, pw, 5);                       // the puddle
    if (t < S.warn) { g.fillStyle(0x4a3248, 0.8); g.fillCircle(x + Math.sin(t) * r * 0.5, y - 1, 1.5); return; }
    const bt = t - S.warn, rise = bt < S.bite ? Math.min(1, bt / 3) : Math.max(0, 1 - (bt - S.bite) / S.sink), h = r * 2.6 * rise;
    const shut = bt < S.bite ? Math.min(1, Math.max(0, (bt - 3) / (S.bite - 3))) : 1, gap = (1 - shut) * r * 0.9;
    for (const s of [-1, 1]) {                                                            // the two jaws, closing
      const jx = x + s * (gap + r * 0.55);
      g.fillStyle(0x060508, 1);
      g.fillTriangle(jx - r * 0.55, y, jx + r * 0.55, y, jx - s * r * 0.3, y - h);
      g.fillStyle(0x2e2a38, 1); g.fillRect(jx - s * r * 0.2, y - h * 0.6, 1, h * 0.4);                 // a sheen
      g.fillStyle(0xf4eefc, 1);
      for (let i = 1; i <= 3; i++) { const ty = y - h * i / 4.2, tx = jx - s * r * 0.55 * (1 - i / 4.2); g.fillTriangle(tx, ty - 2, tx, ty + 2, tx - s * 4, ty); }   // teeth along its inner edge
    }
    if (rise > 0.5) { g.fillStyle(0xd8b0ff, 0.9); g.fillRect(x - 1 - gap - r * 0.4, y - h * 0.8, 2, 2); g.fillRect(x - 1 + gap + r * 0.4, y - h * 0.8, 2, 2); }   // eyes
  }
}

/**
 * A demon's face, small (THE DEVOTED's demon wheel, and the demons themselves): THE GLUTTON's maw, THE WRAITH's white
 * mask, THE BRUTE's horned brow, THE WEEPER's crying eyes, THE HOLLOW's empty hood.
 * @param {string} kind - which demon; s - size (1 = wheel size); age - for the animation
 */
export function drawDemonFace(g, kind, x, y, s, age) {
  const W = 0xf4eefc, B = 0x060508;
  if (kind === 'glutton') {
    g.fillStyle(B, 1); g.fillEllipse(x, y + 2 * s, 18 * s, 10 * s);
    g.fillStyle(W, 1); for (let i = -3; i <= 3; i++) g.fillTriangle(x + i * 2.4 * s - 1.2 * s, y - 2 * s, x + i * 2.4 * s + 1.2 * s, y - 2 * s, x + i * 2.4 * s, y + 2 * s);
    g.fillStyle(0xff7aa0, 1); g.fillRect(x - 4 * s, y - 6 * s, 2 * s, 2 * s); g.fillRect(x + 2 * s, y - 6 * s, 2 * s, 2 * s);
  } else if (kind === 'wraith') {
    g.fillStyle(W, 1); g.fillEllipse(x, y, 11 * s, 15 * s);
    g.fillStyle(B, 1); g.fillEllipse(x - 2.5 * s, y - 2 * s, 3 * s, 5 * s); g.fillEllipse(x + 2.5 * s, y - 2 * s, 3 * s, 5 * s); g.fillRect(x - 2 * s, y + 4 * s, 4 * s, 1 * s);
  } else if (kind === 'brute') {
    g.fillStyle(B, 1); g.fillTriangle(x - 7 * s, y - 3 * s, x - 3 * s, y - 4 * s, x - 10 * s, y - 11 * s); g.fillTriangle(x + 7 * s, y - 3 * s, x + 3 * s, y - 4 * s, x + 10 * s, y - 11 * s);
    g.fillRect(x - 6 * s, y - 4 * s, 12 * s, 9 * s);
    g.fillStyle(0xff4a3a, 1); g.fillRect(x - 4 * s, y - 1 * s, 3 * s, 1.5 * s); g.fillRect(x + 1 * s, y - 1 * s, 3 * s, 1.5 * s);
    g.fillStyle(W, 1); g.fillRect(x - 3 * s, y + 3 * s, 6 * s, 1 * s);
  } else if (kind === 'weeper') {
    for (const [ex, ey] of [[-4, -3], [4, -3], [0, 2], [-5, 4], [5, 4]]) {
      g.fillStyle(W, 1); g.fillEllipse(x + ex * s, y + ey * s, 4 * s, 3 * s); g.fillStyle(0x4a8ad8, 1); g.fillRect(x + ex * s - 0.5 * s, y + ey * s - 0.5 * s, 1 * s, 1 * s);
      g.fillStyle(B, 1); g.fillRect(x + ex * s - 0.5 * s, y + ey * s + 1.5 * s, 1 * s, (2 + ((age >> 3) + ex) % 3) * s);
    }
  } else if (kind === 'crawler') {                       // a cluster of red eyes over pincers
    for (const [ex, ey, r] of [[-3, -2, 1.6], [3, -2, 1.6], [0, -4, 1.2], [-5, 1, 1], [5, 1, 1], [0, 0, 1]]) { g.fillStyle(0xd8302a, 1); g.fillCircle(x + ex * s, y + ey * s, r * s); }
    g.lineStyle(1.5 * s, W, 1); g.lineBetween(x - 2 * s, y + 3 * s, x - 4 * s, y + 7 * s); g.lineBetween(x + 2 * s, y + 3 * s, x + 4 * s, y + 7 * s);
  } else if (kind === 'swarm') {                          // a buzz of flies
    for (let i = 0; i < 9; i++) { const a = i * 2.4 + age * 0.3, r = (3 + (i % 3) * 2.5) * s; g.fillStyle(i % 3 ? B : 0x8ad83a, 1); g.fillRect(x + Math.cos(a) * r - 1, y + Math.sin(a) * r - 1, 2 * s, 2 * s); }
  } else if (kind === 'toller') {                         // a cracked bell with one eye in its mouth
    g.fillStyle(0x8a6428, 1); g.fillTriangle(x - 8 * s, y + 6 * s, x + 8 * s, y + 6 * s, x, y - 8 * s); g.fillEllipse(x, y - 2 * s, 10 * s, 12 * s);
    g.fillStyle(B, 1); g.fillEllipse(x, y + 6 * s, 14 * s, 4 * s);
    g.fillStyle(0xf4eefc, 1); g.fillCircle(x, y + 5 * s, 1.6 * s); g.fillStyle(0xd8302a, 1); g.fillRect(x - 0.5 * s, y + 4.5 * s, 1 * s, 1 * s);
    g.lineStyle(1, B, 1); g.lineBetween(x + 2 * s, y - 6 * s, x - 1 * s, y + 1 * s);
  } else {
    g.fillStyle(B, 1); g.fillTriangle(x - 9 * s, y + 7 * s, x + 9 * s, y + 7 * s, x, y - 9 * s);
    g.fillStyle(0x000000, 1); g.fillEllipse(x, y + 1 * s, 8 * s, 9 * s);
    g.fillStyle(0xffd27a, 0.9); g.fillRect(x - 2.5 * s, y, 1.5 * s, 1.5 * s); g.fillRect(x + 1 * s, y, 1.5 * s, 1.5 * s);
  }
}

/**
 * One of THE DEVOTED's DEMONS (her neutral special). Each moves its own way and fights its own way:
 * THE GLUTTON walks the floor after her and swallows people; THE WRAITH stands where it was called and swaps places
 * with her; THE BRUTE lurks under the floor and punches up out of it under them; THE WEEPER floats high over the
 * nearest opponent and rains on them; THE HOLLOW swings round her on a chain. It gives her its power while it's out
 * (owner.demonSpeed / demonKb / demonDmg; the glutton's heal and the weeper's devotion via owner.addDevotion -> ownerHit)
 * and attacks when she uses neutral special (`attack()`). Its hits are done here with `strike()` (hitbox() is null).
 * spec: one entry of def.demons.list.
 */
export class DemonPet {
  constructor(match, owner, spec, life) {
    this.match = match; this.owner = owner; this.spec = spec; this.kind = spec.kind; this.life = life; this.max = life;
    this.t = 0; this.cd = 0; this.atk = null; this.alive = true; this.id = nextId++; this.hitSet = new Set(); this.atkId = nextId++;
    this.dir = owner.facing; this.vy = 0; this.plat = owner.platform || null; this.ang = 0;
    this.x = owner.x - owner.facing * 30; this.y = owner.y;
    if (this.kind === 'wraith') { this.x = owner.x + owner.facing * 24; this.y = owner.y; this.plat = owner.platform; }   // (it stands where she called it)
    if (this.kind === 'weeper') this.y = owner.y - spec.height;
    if (this.kind === 'hollow') this.y = owner.y - 40;
    if (this.kind === 'toller') this.plant(owner.x + owner.facing * 36);
    if (this.kind === 'swarm') { this.guardCd = 0; this.flies = Array.from({ length: spec.flies }, (_, i) => ({ a: i * 0.7, r: 14 + (i % 4) * 6, x: this.x, y: this.y - 30 })); }
    this.g = match.add.graphics().setDepth(4); match.addWorld(this.g);
    owner.demonSpeed = spec.speed || 1; owner.demonKb = spec.kb || 1; owner.demonDmg = spec.dmg || 1;
    this.puff(16);
  }
  hitbox() { return null; }
  /** A burst of sludge where it is (arriving, leaving, jumping back to her). */
  puff(n) { const R = Math.random; for (let i = 0; i < n; i++) this.match.particles.push({ x: this.x, y: this.y - 14, vx: (R() - 0.5) * 4, vy: (R() - 0.5) * 4, life: 24, color: [0x060508, this.spec.color, 0x2e2a38][i % 3], size: 3, grav: 0 }); }
  /** Its power when she lands a hit: THE GLUTTON heals her, THE CRAWLER charges her Limit. */
  ownerHit() {
    if (this.kind === 'glutton') this.owner.percent = Math.max(0, this.owner.percent - this.spec.heal);
    if (this.kind === 'crawler') this.owner.limit = Math.min(100, (this.owner.limit || 0) + this.spec.limit);
  }
  /**
   * THE SWARM's power: a hit about to land on her - if the swarm is gathered round her, it takes it instead.
   * @returns {boolean} true when the hit is blocked
   */
  guard(hb) {
    if (this.kind !== 'swarm' || this.atk || this.guardCd > 0 || hb.owner === this.owner) return false;
    this.guardCd = this.spec.guardEvery; this.burstAt = this.t;
    sfx('clang', 0.5, 1.6); sfx('whoosh', 0.4, 1.8); this.puff(10);
    return true;
  }
  /** THE TOLLER: drives itself into the floor at x (on the floor under that spot, or under her). */
  plant(x) {
    const o = this.owner, P = this.floorUnder(x, o.y - 10) || o.platform || this.floorUnder(o.x, o.y - 10);
    if (P) { this.plat = P; this.px = Math.max(P.x1 + 8, Math.min(P.x2 - 8, x)) - P.x1; this.x = P.x1 + this.px; this.y = P.y; }
    else { this.plat = null; this.x = x; this.y = o.y; }
    this.plantedAt = this.t; this.match.shake(4, 6); sfx('bighit', 0.5, 0.6); this.puff(10);
  }
  /** Whether it's still holding someone it seized (THE GLUTTON's swallow) - the victim's st_seized asks. */
  holdsSeized(v) { return this.alive && this.swallowed === v; }
  /** The nearest opponent who can be hit, or null. */
  nearestFoe(range = 9999) {
    let best = null, bd = range;
    for (const f of this.match.fighters) { if (f === this.owner || !f.alive || f.team === this.owner.team || f.state === 'respawn') continue; const d = Math.hypot(f.x - this.owner.x, f.y - this.owner.y); if (d < bd) { bd = d; best = f; } }
    return best;
  }
  /** The floor right under a point (the highest platform at or below it), or null. */
  floorUnder(x, y) { let P = null; for (const p of this.match.stage.platforms) if (x >= p.x1 && x <= p.x2 && p.y >= y - 4 && (!P || p.y < P.y)) P = p; return P; }
  /** Neutral special with it out: starts its attack, if it's ready. */
  attack() {
    if (this.cd > 0 || this.atk) { sfx('menu', 0.2, 0.6); return; }
    const o = this.owner;
    this.cd = this.spec.cd; this.atkId = nextId++;
    this.atk = { t: 0, dir: o.facing };
    if (this.kind === 'wraith') this.atk.pending = true;      // (tap: swap places when special is let go; hold: move it to her - move_wraith)
    if (this.kind === 'crawler') {
      if (this.clung) { this.crawlBurst(); this.atk = null; return; }   // already on someone: bursts off them
      const f = this.nearestFoe(320); this.atk.target = f; this.plat = null; this.vy = -7;
      if (!f) this.atk.target = null;
    }
    if (this.kind === 'swarm') { const f = this.nearestFoe(this.spec.range); if (!f) { this.atk = null; this.cd = 20; return; } this.atk.target = f; }
    if (this.kind === 'toller' && Math.abs(o.x - this.x) + Math.abs(o.y - this.y) > this.spec.far) { this.puff(10); this.plant(o.x + o.facing * 36); this.atk = null; this.cd = 40; return; }
    if (this.kind === 'brute') { const f = this.nearestFoe(500); this.atk.target = f; this.atk.tx = f ? f.x : o.x + o.facing * 70; this.atk.tplat = f ? (f.platform || this.floorUnder(f.x, f.y)) : this.plat; }
    sfx({ glutton: 'roar', wraith: 'whoosh', brute: 'rumble', weeper: 'curse', hollow: 'clang', crawler: 'swing', swarm: 'whoosh', toller: 'clang' }[this.kind], 0.5, this.kind === 'glutton' ? 1.3 : this.kind === 'toller' ? 0.4 : 0.8);
  }
  /**
   * Hits whoever overlaps a box with this attack (once each per `key`); shields block it.
   * @returns {object[]} who it hit
   */
  strike(box, h, key = '') {
    const m = this.match, o = this.owner, out = [];
    for (const f of m.fighters) {
      if (f === o || !f.alive || f.team === o.team || f.isIntangible() || f.state === 'seized') continue;
      const hb = f.hurtbox(); if (!(box.x1 < hb.x2 && box.x2 > hb.x1 && box.y1 < hb.y2 && box.y2 > hb.y1)) continue;
      const k = this.atkId + key + ':' + f.slot; if (this.hitSet.has(k)) continue; this.hitSet.add(k);
      if (this.hitSet.size > 400) this.hitSet.clear();
      const hit = { ...box, h, owner: o, id: 'demon' + k, facing: Math.sign(f.x - (box.x1 + box.x2) / 2) || this.dir, projectile: this, persist: true };
      if (f.state === 'shield') m.shieldHit(f, hit); else { m.applyHit(f, hit, (box.x1 + box.x2) / 2); out.push(f); }
    }
    return out;
  }
  /** THE WRAITH's SHADOW STEP: she and it swap places, and everyone on the line between them is cut. */
  shadowStep() {
    const o = this.owner, m = this.match, ax = o.x, ay = o.y, bx = this.x, by = this.y;
    const n = Math.max(1, Math.ceil(Math.hypot(bx - ax, by - ay) / 14));
    for (let i = 0; i <= n; i++) { const x = ax + (bx - ax) * i / n, y = ay + (by - ay) * i / n; this.strike({ x1: x - 14, x2: x + 14, y1: y - 50, y2: y }, this.spec.cut, 's'); }
    o.x = bx; o.y = by; o.vx = o.vy = o.lx = o.ly = 0; o.grounded = false; o.platform = null; o.fastFalling = false;
    o.setState('air');                                       // (she can act straight away - for a PERFECT STEP)
    this.x = ax; this.y = ay; this.plat = this.floorUnder(ax, ay - 2);
    this.atk.line = [ax, ay - 30, bx, by - 30];
    o.perfectUntil = o.age + this.spec.perfect;               // PERFECT STEP: an attack started right away hits harder
    sfx('slash', 0.7, 0.8); m.shake(3, 5);
  }
  /** THE WRAITH (special held): it moves to where she's standing - set it up as a recovery point, no swap. */
  relocate() {
    const o = this.owner; this.puff(6); this.x = o.x; this.y = o.y; this.plat = o.grounded ? o.platform : null; this.wx = undefined; this.atk = null;
    this.puff(10); sfx('whoosh', 0.4, 1.4);
  }
  /**
   * THE WRAITH's SHADOW BREAK: special while she's being comboed (hitstun) - she swaps out of it, but it costs the
   * wraith `breakCost` frames of its time. Called from her devotedTick.
   * @returns {boolean} whether it worked
   */
  breakOut() {
    if (this.kind !== 'wraith' || this.cd > 0 || this.life <= this.spec.breakCost) return false;
    this.atk = { t: 0, dir: this.owner.facing }; this.atkId = nextId++; this.cd = this.spec.cd;
    this.shadowStep(); this.life -= this.spec.breakCost;
    const o = this.owner; o.hitstun = 0; o.setState('air'); o.invincible = Math.max(o.invincible, 20);
    this.match.popText(o, 'SHADOW BREAK', '#d8dce4');
    return true;
  }
  /** Moves it its own way, counts down its 20 s, and plays out its attack. */
  step() {
    const o = this.owner, m = this.match, S = this.spec, R = Math.random;
    this.t++; if (this.cd > 0) this.cd--;
    if (!o.alive || --this.life <= 0) return this.kill();
    if (this.atk) this.atk.t++;
    this['move_' + this.kind](o, m, S, R);
  }
  /** THE GLUTTON: waddles after her along the floor (gravity, falls off edges, hops back to her if left behind); its attack charges and swallows. */
  move_glutton(o, m, S, R) {
    const A = this.atk;
    if (this.swallowed) {                                    // chewing: they're stuck inside, then spat out
      const v = this.swallowed; this.hold++;
      if (!v.alive) { this.swallowed = null; }
      else {
        v.x = this.x; v.y = this.y; v.vx = v.vy = 0;
        if (this.hold % 10 === 0) { v.percent += S.chew; sfx('hit', 0.25, 0.5 + R() * 0.2); }
        if (this.hold >= S.holdFor) {
          this.swallowed = null; v.seizedBy = null; v.sprite.setVisible(true); v.setState('air');
          v.x = this.x + this.dir * 20; v.y = this.y - 4;
          this.atkId = nextId++; this.strike({ x1: v.x - 30, x2: v.x + 30, y1: v.y - 60, y2: v.y + 10 }, S.spit, 'spit');
          sfx('bighit', 0.6, 0.7); for (let i = 0; i < 12; i++) m.particles.push({ x: v.x, y: v.y - 20, vx: this.dir * (2 + R() * 4), vy: -1 - R() * 3, life: 22, color: [0x060508, 0x9a3a5a][i % 2], size: 2, grav: 0.2 });
        }
      }
      if (this.swallowed) return;
    }
    let vx = 0;
    if (A && A.t <= S.chargeFor) {                           // the charge, mouth open
      this.dir = A.dir; vx = this.dir * S.charge;
      if (A.t % 3 === 0) m.particles.push({ x: this.x - this.dir * 10, y: this.y - 2, vx: -this.dir, vy: -0.5, life: 12, color: 0x2e2a38, size: 2, grav: 0.05 });
      const got = this.strike({ x1: this.x - 16 + this.dir * 10, x2: this.x + 16 + this.dir * 10, y1: this.y - 36, y2: this.y }, { dmg: 3, angle: 0, base: 0, growth: 0 }, 'bite');
      const v = got[0];
      if (v && v.alive) {                                    // swallowed whole
        this.swallowed = v; this.hold = 0; v.setState('seized'); v.seizedBy = this; v.sprite.setVisible(false); v.stopChargeSound();
        sfx('bighit', 0.7, 0.5); sfx('laugh', 0.4, 0.6); m.shake(4, 6); this.atk = null; return;
      }
    } else {
      if (A) this.atk = null;
      const tx = o.x - o.facing * 34, dx = tx - this.x;
      if (Math.abs(dx) > 10) { vx = Math.sign(dx) * S.walk * (Math.abs(dx) > 120 ? 1.6 : 1); this.dir = Math.sign(dx); }
    }
    this.x += vx;
    if (this.plat && (this.x < this.plat.x1 || this.x > this.plat.x2)) this.plat = null;   // walked off the edge
    if (!this.plat) {
      this.vy = Math.min(7, this.vy + 0.4); const py = this.y; this.y += this.vy;
      const P = m.stage.platforms.find((p) => this.x >= p.x1 && this.x <= p.x2 && py <= p.y && this.y >= p.y);
      if (P) { this.plat = P; this.y = P.y; this.vy = 0; }
    } else this.y = this.plat.y;
    if (this.y > 330 || Math.hypot(o.x - this.x, o.y - this.y) > 300) {   // left behind: it oozes back up next to her
      this.puff(8); this.x = o.x - o.facing * 30; this.y = o.y; this.vy = 0; this.plat = o.platform || null; this.puff(10);
    }
    this.moving = Math.abs(vx) > 0.5;
  }
  /** THE WRAITH: stands where it was left (rides a moving platform; it waits in the air if there's none). */
  move_wraith(o) {
    const A = this.atk;
    if (A && A.pending) {                                     // tapped: SHADOW STEP; held past `holdFor`: it comes to her instead
      if (o.ctrl && o.ctrl.held('special') && A.t < this.spec.holdFor) return;
      A.pending = false;
      if (A.t >= this.spec.holdFor) { this.relocate(); this.cd = 24; return; }
      this.shadowStep();
    }
    if (this.plat) { if (this.wx === undefined) this.wx = this.x - this.plat.x1; this.x = this.plat.x1 + this.wx; this.y = this.plat.y; }
    if (this.atk && this.atk.t === 1) this.wx = undefined;
    if (this.atk && this.atk.t > 14) this.atk = null;
  }
  /** THE BRUTE: lurks under the floor beneath her; its attack tunnels to the nearest opponent and punches up under them. */
  move_brute(o, m, S, R) {
    const A = this.atk;
    if (!A) {
      const P = o.platform || this.plat || this.floorUnder(o.x, o.y);
      if (P) { this.plat = P; const tx = Math.max(P.x1 + 6, Math.min(P.x2 - 6, o.x - o.facing * 20)); this.x += (tx - this.x) * 0.12; this.y = P.y; }
      return;
    }
    if (!A.arrived) {                                         // tunnelling: a ripple racing along under the floor
      const c = o.ctrl, held = c && c.held('special'), steer = c && Math.abs(c.x) > 0.3;
      if (held) A.power = Math.min(S.chargeMax, (A.power || 0) + 1);              // holding special charges the punch...
      if (steer) { A.steered = true; const P = A.tplat || this.plat; A.tx = this.x + Math.sign(c.x) * S.steer; if (P) A.tx = Math.max(P.x1 + 10, Math.min(P.x2 - 10, A.tx)); }   // ...the stick steers it (along its floor)
      else if (!A.steered) { const T = A.target; if (T && T.alive && T.state !== 'seized') { A.tx = T.x; A.tplat = T.platform || this.floorUnder(T.x, T.y) || A.tplat; } }
      const ty = A.tplat ? A.tplat.y : this.y, dx = A.tx - this.x, dy = ty - this.y, d = Math.hypot(dx, dy);
      if (d > 1) { const sp = Math.min(d, A.steered ? S.steer : S.tunnel); this.x += dx / d * sp; this.y += dy / d * sp; }
      if (A.t % 2 === 0) m.particles.push({ x: this.x, y: this.y - 1, vx: (R() - 0.5), vy: -1 - R(), life: 12, color: A.power > S.chargeMax * 0.6 ? 0xd83a3a : 0x2e2a38, size: 2, grav: 0.1 });
      const ready = A.t > 6 && !held && (A.steered || d <= S.tunnel);         // ...and letting go of special (once it's there) makes it burst up
      if (ready || A.t > S.tunnelMax) { this.plat = A.tplat || this.plat; A.arrived = A.t; sfx('rumble', 0.6, 0.9); }
      return;
    }
    const k = A.t - A.arrived;
    if (k < S.warn) { if (k % 3 === 0) m.particles.push({ x: this.x + (R() - 0.5) * 30, y: this.y - 1, vx: 0, vy: -1 - R() * 2, life: 12, color: 0x6a1a1a, size: 2, grav: 0.15 }); return; }   // the floor cracks
    if (k === S.warn) { sfx('bighit', 0.9, 0.45); m.shake(7, 8); if (this.plat && o.stain) o.stain(this.x, this.plat, 16); }
    if (k >= S.warn && k <= S.warn + 6) {
      const q = (A.power || 0) / S.chargeMax, h = { ...S.punch, dmg: Math.round(S.punch.dmg + q * S.chargeDmg), base: S.punch.base + q * S.chargeBase };   // (a full charge hits much harder)
      this.strike({ x1: this.x - 22 - q * 10, x2: this.x + 22 + q * 10, y1: this.y - 90 - q * 30, y2: this.y + 4 }, h);
    }
    if (k > S.warn + 24) this.atk = null;
  }
  /** THE WEEPER: floats high over the nearest opponent, weeping a tear on them now and then; its attack is a downpour. */
  move_weeper(o, m, S, R) {
    const f = this.nearestFoe(600), tx = f ? f.x : o.x, ty = Math.max(-320, (f ? f.y : o.y) - S.height), A = this.atk;
    const ease = A ? 0.035 : 0.06;                          // (it keeps drifting after them while it pours, slower...)
    if (A && o.ctrl && Math.abs(o.ctrl.x) > 0.3) this.x += Math.sign(o.ctrl.x) * S.steer;   // (...unless she steers the rain with the stick)
    else this.x += (tx - this.x) * ease;
    this.y += (ty - this.y) * 0.05;
    this.drops = this.drops || [];
    if (!A && this.t % S.dripEvery === 0) { this.drops.push({ x: this.x, y: this.y + 12, vy: 1, key: 'auto' + this.t, h: S.drip }); sfx('swing', 0.2, 1.8); }
    if (A) {                                                 // DOWNPOUR: a torrent straight down under it
      if (A.t <= S.pourFor) {
        if (A.t % 2 === 0) this.drops.push({ x: this.x + (R() - 0.5) * 22, y: this.y + 12, vy: 3, pour: true });
        const P = this.floorUnder(this.x, this.y + 12), bot = P ? P.y : this.y + 400;
        if (A.t % 8 === 0) { this.atkId = nextId++; this.strike({ x1: this.x - 16, x2: this.x + 16, y1: this.y + 10, y2: bot }, A.t >= S.pourFor - 8 ? S.pourLast : S.pour); }
        if (P && A.t % 6 === 0 && o.stain) o.stain(this.x + (R() - 0.5) * 20, P, 6);
      } else this.atk = null;
    }
    for (const d of this.drops) {
      if (d.dead) continue;
      d.vy += 0.45; d.y += d.vy;
      if (d.h) { if (this.strike({ x1: d.x - 6, x2: d.x + 6, y1: d.y - 8, y2: d.y + 6 }, d.h, d.key).length) d.dead = true; }
      const P = m.stage.platforms.find((p) => d.x >= p.x1 && d.x <= p.x2 && d.y >= p.y && d.y - d.vy <= p.y + 2);
      if (P) { d.dead = true; if (!d.pour && o.stain) o.stain(d.x, P, 5); }
      if (d.y > 330) d.dead = true;
    }
    this.drops = this.drops.filter((d) => !d.dead);
  }
  /** THE HOLLOW: swings round her on its chain, hitting anyone it swings into; its attack throws the hooked chain. */
  move_hollow(o, m, S) {
    const A = this.atk;
    if (!A) {
      this.ang += S.spin;
      this.x = o.x + Math.cos(this.ang) * S.orbit; this.y = o.y - 34 + Math.sin(this.ang) * S.orbit * 0.8;
      const bucket = Math.floor(this.t / 40);                 // (each opponent at most once every 40 frames)
      this.strike({ x1: this.x - 12, x2: this.x + 12, y1: this.y - 14, y2: this.y + 14 }, S.bump, 'b' + bucket);
      return;
    }
    const d = A.dir;
    if (!A.chain) {                                          // aimed with the stick when it's thrown: 8 ways
      const c = o.ctrl, ax = c && Math.abs(c.x) > 0.3 ? Math.sign(c.x) : (c && Math.abs(c.y) > 0.3 ? 0 : d), ay = c && Math.abs(c.y) > 0.3 ? Math.sign(c.y) : 0, l = Math.hypot(ax, ay) || 1;
      A.chain = { len: 0, back: false, held: null, ux: ax / l, uy: ay / l, grip: null };
    }
    const C = A.chain;
    if (C.grip) {                                            // GRAPPLE: the hook caught a platform - she's pulled along the chain to it
      const gx = C.grip.x, gy = C.grip.y, dx = gx - o.x, dy = gy - o.y, dist = Math.hypot(dx, dy);
      o.vx = o.vy = o.lx = o.ly = 0; o.fastFalling = false;
      if (dist < S.zip + 2 || A.t > 50) { o.x = gx; o.y = gy - 1; o.vy = S.grappleHop; o.grounded = false; o.platform = null; o.usedUpB = false; sfx('land', 0.5, 1.2); this.atk = null; return; }
      o.x += dx / dist * S.zip; o.y += dy / dist * S.zip;
      this.x = o.x; this.y = o.y - 50; A.hx = gx; A.hy = gy; return;
    }
    this.x += ((o.x - d * 10) - this.x) * 0.4; this.y += ((o.y - 56) - this.y) * 0.4;
    if (!C.back) { C.len += 14; if (C.len >= S.reach) C.back = true; } else C.len -= 12;
    const hx = o.x + C.ux * C.len, hy = o.y - 30 + C.uy * C.len;   // (the chain flies from her chest)
    if (!C.back && !C.held) {
      const got = this.strike({ x1: hx - 10, x2: hx + 10, y1: hy - 14, y2: hy + 14 }, S.hook, 'h');
      if (got[0]) { C.held = got[0]; C.back = true; sfx('clang', 0.7, 0.7); }
      else {                                                 // it hit a platform's top or edge: grapple onto it
        const P = m.stage.platforms.find((p) => hx >= p.x1 - 6 && hx <= p.x2 + 6 && hy >= p.y - 16 && hy <= (p.solid ? (p.bottom ?? p.y + 30) : p.y + 8));
        if (P) { C.grip = { x: Math.max(P.x1 + 8, Math.min(P.x2 - 8, hx)), y: P.y }; sfx('clang', 0.6, 1.3); A.hx = hx; A.hy = hy; return; }
      }
    }
    if (C.held && C.held.alive) { C.held.x = hx; C.held.y = Math.max(C.held.y, hy - 10); C.held.vx = C.held.vy = 0; }
    A.hx = hx; A.hy = hy;
    if (C.back && C.len <= 20) { if (C.held && C.held.alive) { C.held.x = o.x + d * 26; C.held.y = o.y; } this.atk = null; }
  }
  /** THE CRAWLER bursts off whoever it's clinging to: a hit, and it drops to the floor. */
  crawlBurst() {
    const v = this.clung; this.clung = null; if (!v) return;
    this.atkId = nextId++; this.strike({ x1: v.x - 20, x2: v.x + 20, y1: v.y - 60, y2: v.y }, this.spec.burst, 'burst');
    sfx('bighit', 0.6, 0.8); this.puff(12); this.vy = -5; this.plat = null;
  }
  /**
   * THE CRAWLER: hunts on its own - runs along the floor after the nearest opponent and latches onto their back
   * (they're slowed and bitten while it clings); its attack is a pounce from anywhere onto them.
   */
  move_crawler(o, m, S, R) {
    const A = this.atk;
    if (this.clung) {                                         // on someone's back
      const v = this.clung;
      if (!v.alive || v.state === 'respawn' || --this.clingLeft <= 0 || v.isIntangible()) { this.clung = null; this.vy = -4; this.plat = null; this.puff(6); }
      else {
        this.x = v.x - (v.facing || 1) * 6; this.y = v.y - v.body.h * 0.6; v.demonSlowUntil = v.age + 2;
        if (this.clingLeft % 20 === 0) { v.percent += S.chew; sfx('hit', 0.2, 1.4); m.particles.push({ x: this.x, y: this.y, vx: (R() - 0.5) * 2, vy: -1, life: 10, color: 0x6a0c10, size: 2, grav: 0.2 }); }
        return;
      }
    }
    let vx = 0;
    if (A && A.target) {                                      // the pounce: an arc onto them
      const T = A.target, dx = T.x - this.x;
      vx = Math.sign(dx) * Math.min(Math.abs(dx), 8); this.dir = Math.sign(dx) || this.dir;
      this.vy = Math.min(9, this.vy + 0.45);
      const got = this.strike({ x1: this.x - 14, x2: this.x + 14, y1: this.y - 20, y2: this.y + 4 }, S.pounce, 'p');
      if (got[0]) { this.clung = got[0]; this.clingLeft = S.clingFor; this.atk = null; sfx('hit', 0.6, 1.2); return; }
      if (A.t > 50) this.atk = null;
    } else {                                                  // hunting along the floor
      if (A) this.atk = null;
      const f = this.nearestFoe(420), tx = f && Math.abs(f.y - this.y) < 60 ? f.x : o.x - o.facing * 30, dx = tx - this.x;
      if (Math.abs(dx) > 6) { vx = Math.sign(dx) * S.run; this.dir = Math.sign(dx); }
      if (f && this.plat && Math.abs(dx) < 14 && Math.abs(f.y - this.y) < 30 && !f.isIntangible() && f.state !== 'seized' && this.t % 4 === 0) {   // reached them: up their back
        this.clung = f; this.clingLeft = S.clingFor; sfx('hit', 0.4, 1.4);
        return;
      }
    }
    this.x += vx;
    if (this.plat && (this.x < this.plat.x1 || this.x > this.plat.x2)) this.plat = null;
    if (!this.plat) {
      this.vy = Math.min(8, this.vy + 0.45); const py = this.y; this.y += this.vy;
      const P = m.stage.platforms.find((p) => this.x >= p.x1 && this.x <= p.x2 && py <= p.y && this.y >= p.y);
      if (P && this.vy >= 0) { this.plat = P; this.y = P.y; this.vy = 0; }
    } else this.y = this.plat.y;
    if (this.y > 330 || Math.hypot(o.x - this.x, o.y - this.y) > 420) { this.puff(6); this.x = o.x - o.facing * 24; this.y = o.y; this.vy = 0; this.plat = o.platform || null; this.puff(8); }
    this.moving = Math.abs(vx) > 0.5;
  }
  /** THE SWARM: a cloud of flies buzzing round her (gathering again after it blocks a hit); its attack stings the nearest opponent. */
  move_swarm(o, m, S) {
    const A = this.atk; if (this.guardCd > 0) this.guardCd--;
    let cx = o.x, cy = o.y - 30, spread = 1;
    if (A) {
      const T = A.target;
      if (!T || !T.alive || A.t > S.stingFor + 30) { this.atk = null; }
      else if (A.t <= S.stingFor) {
        const k = Math.min(1, A.t / 12); cx = o.x + (T.x - o.x) * k; cy = o.y - 30 + (T.y - 30 - (o.y - 30)) * k; spread = 0.7;
        if (A.t > 10 && A.t % 6 === 0) { this.atkId = nextId++; this.strike({ x1: T.x - 22, x2: T.x + 22, y1: T.y - 60, y2: T.y + 4 }, A.t >= S.stingFor - 6 ? S.stingLast : S.sting); }
        if (A.t % 5 === 0) sfx('swing', 0.12, 2.2);
      }
    } else if (this.guardCd > 0) spread = 2.2 - 1.2 * (1 - this.guardCd / S.guardEvery);   // (scattered, gathering back in)
    this.x = cx; this.y = cy;
    for (const f of this.flies) {
      f.a += 0.18 + (f.r % 5) * 0.02;
      const tx = cx + Math.cos(f.a) * f.r * spread, ty = cy + Math.sin(f.a * 1.3) * f.r * 0.7 * spread;
      f.x += (tx - f.x) * 0.3; f.y += (ty - f.y) * 0.3;
    }
  }
  /** THE TOLLER: stays planted where it was driven in (riding its platform); inside its ring she heals and opponents slow; its attack tolls. */
  move_toller(o, m, S) {
    if (this.plat) { this.x = this.plat.x1 + this.px; this.y = this.plat.y; }
    const inRing = (f) => Math.abs(f.x - this.x) < S.ring && Math.abs(f.y - this.y) < S.ring * 0.6;
    if (inRing(o) && this.t % 60 === 0 && o.percent > 0) { o.percent = Math.max(0, o.percent - S.regen); m.particles.push({ x: o.x, y: o.y - 40, vx: 0, vy: -0.8, life: 20, color: 0xc8963a, size: 2, grav: 0 }); }
    for (const f of m.fighters) if (f !== o && f.alive && f.team !== o.team && inRing(f)) f.demonSlowUntil = f.age + 2;
    const A = this.atk;
    if (A) {
      if (A.t === 8) { sfx('clang', 0.9, 0.35); sfx('bighit', 0.5, 0.4); m.shake(5, 10); }
      if (A.t >= 8 && A.t <= 22) { const r = (A.t - 8) / 14 * S.tollRadius; this.strike({ x1: this.x - r, x2: this.x + r, y1: this.y - 50 - r * 0.4, y2: this.y + 6 }, S.toll); }
      if (A.t > 34) this.atk = null;
    }
  }
  /** It leaves (its 20 s are up, she was KO'd, or it was countered): her powers go with it, and it lets go of anyone it swallowed. */
  kill() {
    if (!this.alive) return; this.alive = false; this.g.destroy();
    const o = this.owner, v = this.swallowed;
    if (v) { this.swallowed = null; v.seizedBy = null; v.sprite.setVisible(true); if (v.state === 'seized') v.setState('air'); }
    this.clung = null;
    if (o.demon === this) { o.demon = null; o.demonSpeed = o.demonKb = o.demonDmg = 1; }
    this.puff(14); sfx('curse', 0.3, 1.3);
  }
  /** Draws it (each its own body and movement), its 20 s ring, and what its attack leaves in the air. */
  render() {
    if (!this.alive) return;
    const g = this.owner.n64 ? n64(this.g) : this.g, x = Math.round(this.x), y = Math.round(this.y), t = this.t, c = this.spec.color, B = 0x060508, A = this.atk, W = 0xf4eefc;   // (CARTRIDGE's demons: N64-style, n64Draw.js)
    g.clear();
    g.setAlpha(this.life < 90 && (t >> 2) % 2 ? 0.5 : 1);    // (flickering when it's about to leave)
    let ringY = y - 20;
    if (this.kind === 'glutton') {                            // a fat thing on two stubby legs, all mouth
      const d = this.dir, step = this.moving ? Math.sin(t * 0.5) * 3 : 0, full = this.swallowed ? 1 + Math.sin(t * 0.9) * 0.08 : 1, open = A ? 1 : 0.25;
      g.fillStyle(B, 1); g.fillRect(x - 9, y - 8 + step, 5, 8 - step); g.fillRect(x + 4, y - 8 - step, 5, 8 + step);   // legs
      g.fillEllipse(x, y - 20, 36 * full, 28 * full); g.fillStyle(c, 0.45); g.fillEllipse(x - d * 6, y - 27, 12, 7);
      if (this.swallowed) { g.fillStyle(0x200814, 1); g.fillCircle(x + Math.sin(t * 1.3) * 5, y - 18 + Math.cos(t) * 3, 5); }   // something kicking inside
      g.fillStyle(0x200814, 1); g.fillEllipse(x + d * 8, y - 16, 20, 4 + open * 14);
      g.fillStyle(W, 1); for (let i = -3; i <= 3; i++) { const tx = x + d * 8 + i * 2.6; g.fillTriangle(tx - 1.2, y - 16 - open * 7, tx + 1.2, y - 16 - open * 7, tx, y - 12 - open * 5); g.fillTriangle(tx - 1.2, y - 16 + open * 7, tx + 1.2, y - 16 + open * 7, tx, y - 19 + open * 5); }
      g.fillStyle(0xff7aa0, 1); g.fillRect(x + d * 6 - 4, y - 30, 2, 2); g.fillRect(x + d * 6 + 2, y - 30, 2, 2);
      ringY = y - 20;
    } else if (this.kind === 'wraith') {                      // a tall, thin shadow standing still, its cloak streaming
      const o = this.owner, f = o.x > x ? 1 : -1;
      g.lineStyle(1, 0xd8dce4, 0.18); for (let i = 0; i < 8; i++) { const k = i / 8, k2 = (i + 0.5) / 8; g.lineBetween(x + (o.x - x) * k, y - 40 + (o.y - y) * k, x + (o.x - x) * k2, y - 40 + (o.y - y) * k2); }   // a faint thread to her
      g.fillStyle(B, 0.95);
      g.fillTriangle(x - 10, y, x + 10, y, x, y - 64);
      for (let i = 0; i < 4; i++) { const sway = Math.sin(t * 0.15 + i) * 5; g.fillTriangle(x - 6, y - 50 + i * 12, x + 6, y - 50 + i * 12, x - f * (14 + i * 4) + sway, y - 40 + i * 12); }
      g.fillRect(x - 3, y - 62, 6, 14);
      drawDemonFace(g, 'wraith', x, y - 64, 0.9, t);
      if (A && A.line && A.t < 12) { const k = 1 - A.t / 12, [ax, ay, bx, by] = A.line; g.lineStyle(10 * k, B, 0.8 * k); g.lineBetween(ax, ay, bx, by); g.lineStyle(2 * k, W, k); g.lineBetween(ax, ay, bx, by); }
      ringY = y - 64;
    } else if (this.kind === 'brute') {                       // under the floor: a shadow with red eyes; then a giant fist bursting up
      const k = A && A.arrived !== undefined ? A.t - A.arrived : -1, S = this.spec;
      g.fillStyle(B, 0.85); g.fillEllipse(x, y + 1, A && A.arrived === undefined ? 30 : 46, 6);
      g.fillStyle(0xff3a2a, 1); g.fillRect(x - 6, y - 1, 3, 1); g.fillRect(x + 3, y - 1, 3, 1);
      if (!A && (t % 90) < 20) { g.fillStyle(B, 1); for (let i = 0; i < 3; i++) g.fillCircle(x - 6 + i * 6, y - 2, 2.5); }      // knuckles breaking the surface now and then
      if (k >= 0 && k < S.warn) { g.lineStyle(1, 0xff6a4a, 0.8); for (let i = 0; i < 5; i++) g.lineBetween(x, y, x + (i - 2) * 10, y + 2 - (i % 2) * 3); }
      if (k >= S.warn) {
        const up = Math.min(1, (k - S.warn + 1) / 3) * (k > S.warn + 14 ? Math.max(0, 1 - (k - S.warn - 14) / 10) : 1), h = 84 * up;
        g.fillStyle(B, 1); g.fillRect(x - 10, y - h + 20, 20, h - 20);                                        // the forearm
        g.fillRoundedRect ? g.fillRoundedRect(x - 18, y - h, 36, 28, 8) : g.fillRect(x - 18, y - h, 36, 28);   // the fist
        g.fillStyle(c, 0.7); for (let i = 0; i < 4; i++) g.fillRect(x - 14 + i * 8, y - h + 2, 5, 3);         // knuckles
        g.fillStyle(B, 1); for (let i = 0; i < 6; i++) g.fillCircle(x + (i - 2.5) * 9, y - 2, 4);                // the broken floor round it
      }
      ringY = y - 14;
    } else if (this.kind === 'weeper') {                      // a floating head of eyes in a thorn ring, high in the air
      g.fillStyle(B, 1); g.fillCircle(x, y, 13);
      g.lineStyle(1, c, 0.8); g.strokeCircle(x, y, 17 + Math.sin(t * 0.1)); for (let i = 0; i < 8; i++) { const a = i * 0.785 + t * 0.02; g.lineBetween(x + Math.cos(a) * 15, y + Math.sin(a) * 15, x + Math.cos(a) * 20, y + Math.sin(a) * 20); }
      drawDemonFace(g, 'weeper', x, y, 1.3, t);
      for (const d of this.drops || []) { g.fillStyle(B, 1); g.fillEllipse(d.x, d.y, d.pour ? 5 : 7, d.pour ? 9 : 11); if (!d.pour) { g.fillTriangle(d.x - 3, d.y - 3, d.x + 3, d.y - 3, d.x, d.y - 10); g.fillStyle(c, 0.8); g.fillRect(d.x - 1, d.y - 2, 1, 3); } }
      if (A && A.t <= this.spec.pourFor) { g.fillStyle(B, 0.35); const P = this.floorUnder(x, y + 12); g.fillRect(x - 12, y + 10, 24, (P ? P.y : y + 300) - y - 10); }
      ringY = y;
    } else if (this.kind === 'crawler') {                     // a low black body on six skittering legs, a cluster of red eyes
      const d = this.dir, run = this.moving || this.clung ? t * 0.7 : 0;
      g.lineStyle(2, B, 1);
      for (let i = 0; i < 3; i++) for (const s of [-1, 1]) {
        const lx = x + (i - 1) * 6, ph = Math.sin(run + i * 2 + (s > 0 ? Math.PI : 0)) * 3;
        g.lineBetween(lx, y - 8, lx + s * 7 + ph, y - 13); g.lineBetween(lx + s * 7 + ph, y - 13, lx + s * 11 + ph, y);
      }
      g.fillStyle(B, 1); g.fillEllipse(x, y - 8, 22, 12); g.fillEllipse(x - d * 9, y - 9, 12, 10);
      drawDemonFace(g, 'crawler', x + d * 8, y - 9, 0.8, t);
      ringY = y - 8;
    } else if (this.kind === 'swarm') {                       // a cloud of flies (scattered for a moment after it blocks a hit)
      for (const f of this.flies) { const wing = (t + f.r) % 4 < 2; g.fillStyle(B, 1); g.fillRect(f.x - 1, f.y - 1, 3, 2); if (wing) { g.fillStyle(0x8ad83a, 0.6); g.fillRect(f.x - 2, f.y - 2, 1, 1); g.fillRect(f.x + 2, f.y - 2, 1, 1); } }
      if (this.burstAt !== undefined && t - this.burstAt < 8) { g.lineStyle(2, 0x8ad83a, 1 - (t - this.burstAt) / 8); g.strokeCircle(this.owner.x, this.owner.y - 30, 20 + (t - this.burstAt) * 4); }
      ringY = y;
    } else if (this.kind === 'toller') {                      // a sludge pillar with a cracked bronze bell for a head, and its ring on the floor
      const S = this.spec, A = this.atk, swing = A && A.t < 20 ? Math.sin(A.t * 0.9) * 0.3 * (1 - A.t / 20) : Math.sin(t * 0.03) * 0.04;
      g.lineStyle(1, c, 0.35 + 0.1 * Math.sin(t * 0.08)); g.strokeEllipse(x, y, S.ring * 2, 14);
      g.fillStyle(c, 0.06); g.fillEllipse(x, y, S.ring * 2, 14);
      g.fillStyle(B, 1); g.fillRect(x - 6, y - 50, 12, 50); g.fillTriangle(x - 12, y, x + 12, y, x, y - 22);   // the pillar, spreading at its foot
      for (let i = 0; i < 3; i++) { g.fillStyle(B, 1); g.fillRect(x - 6 + i * 5, y - 10 + ((t + i * 9) % 12), 2, 3); }   // sludge running down it
      const bx = x + Math.sin(swing) * 14, by = y - 58;
      g.fillStyle(0x6a4a1e, 1); g.fillTriangle(bx - 14, by + 12, bx + 14, by + 12, bx, by - 14); g.fillEllipse(bx, by - 4, 18, 22);
      g.fillStyle(0xc8963a, 0.7); g.fillRect(bx - 6, by - 10, 2, 14);
      g.fillStyle(B, 1); g.fillEllipse(bx, by + 12, 28, 7);
      g.fillStyle(0xf4eefc, 1); g.fillCircle(bx, by + 11, 2.2); g.fillStyle(0xd8302a, 1); g.fillRect(bx - 0.5, by + 10.5, 1.5, 1.5);   // the eye in its mouth
      g.lineStyle(1, B, 1); g.lineBetween(bx + 3, by - 14, bx - 2, by - 2); g.lineBetween(bx - 2, by - 2, bx + 1, by + 6);              // the crack
      if (A && A.t >= 8 && A.t <= 22) { const r = (A.t - 8) / 14 * S.tollRadius; g.lineStyle(3, c, 1 - (A.t - 8) / 14); g.strokeEllipse(x, y - 20, r * 2, r * 0.9); }
      ringY = by - 4;
    } else {                                                  // THE HOLLOW: an empty hood on a chain from her chest
      const o = this.owner;
      if (!A) { g.lineStyle(2, 0x8a7a5a, 1); const n = 6; for (let i = 0; i < n; i++) { const k = i / n, k2 = (i + 0.6) / n; g.lineBetween(o.x + (x - o.x) * k, o.y - 34 + (y - o.y + 34) * k, o.x + (x - o.x) * k2, o.y - 34 + (y - o.y + 34) * k2); } }
      g.fillStyle(B, 1); g.fillTriangle(x - 13, y + 14, x + 13, y + 14, x, y - 16);
      drawDemonFace(g, 'hollow', x, y + 2, 1.2, t);
      if (A && A.chain) {
        const d = A.dir; g.lineStyle(2, 0x8a7a5a, 1); g.lineBetween(A.chain && A.chain.ux !== undefined ? this.owner.x : x, A.chain && A.chain.ux !== undefined ? this.owner.y - 30 : y + 4, A.hx, A.hy);
        g.lineStyle(2, 0xd8dce4, 1); g.beginPath(); g.arc(A.hx, A.hy, 5, -Math.PI / 2, Math.PI / 2, d < 0); g.strokePath();
      }
    }
    g.setAlpha(1);
    g.lineStyle(2, c, 0.7); g.beginPath(); g.arc(x, ringY, 22, -Math.PI / 2, -Math.PI / 2 + Math.PI * 2 * (this.life / this.max)); g.strokePath();   // its 20 s, running out
  }
}

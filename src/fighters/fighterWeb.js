// WEB WARRIOR's own code (def webWarrior.js, `show.kind: 'web'` - fighterShow.js forwards webSpecial / webStep /
// webTick / webLanded / webHurt / webKO / webCounter / drawWeb / drawWebHud here). Simple on purpose:
//   SIGNAL     `this.wwSig` - his hits fill it (the Wi-Fi bars on his player plate); full = BROADBAND (`wwBroad`): the
//              next special comes out upgraded (`show.broad`) and the bars start again.
//   INTERNET BLAST (neutral) - frame `chargeAt` is held while special is held (LOADING: `wwCh`), then a globe ShowShot.
//   COPY / PASTE (side) - a selection box sent ahead COPIES the first foe it touches (`o.wwCopied`); side again
//              PASTES them in front of him into a slap (move `paste`).
//   PIXEL SWARM (up) - he glitches, breaks into a swarm of pixels you steer (hidden, can't be hit: `wwSwarm`), then
//              reforms.
//   FIREWALL (down) - a pixelated fire shield he pulls out and carries while special is held (move `wall`, looping; `wwWall`); hits from the
//              front are BLOCKED (`webCounter`): projectiles come back as his fireballs, punches get move `swat`; from
//              behind they land. The flames burn whoever touches them. Pressed while moving (or with the stick to a side): FIREWALL
//              CHARGE (`bash`); pushing the stick to a side while carrying it charges too, and he's back behind it after if special's still held.
//   GO VIRAL (Limit, `viralLimit`) - pop-ups rain on every foe, then a giant globe on each.
//   SOUND BYTES - `def.soundBytes` (Mason's clips, `webByte(event)`), falling back to the built-in sounds.
import { sfx } from '../audio/sfx.js';
import { PHYS } from '../config.js';
import { settings } from '../settings.js';
import { spawnShot, burstHit, foesOf, skyLayer } from './showShot.js';
import { skinInfo } from './skins.js';

// colours (DEFAULT): purple ramp (deep, mid, light, white), the status-light green, and his FIREWALL's flames (hot to
// cool); each costume's `wwFx` in skins.js swaps any of them (`wwC()`); `rgb: true` = flames that cycle the rainbow
const C = { deep: 0x5a2ad0, mid: 0x9a6aff, light: 0xd8c6ff, white: 0xffffff, dark: 0x160a38, green: 0x7aff9a, ink: 0x1a1030,
  fire: [0xffffff, 0xe0c8ff, 0xa06aff, 0x6a2ad0] };
// the rainbow LIVE STREAMER's flames cycle through
const RGB = [0xff3a7a, 0xffb83a, 0xfff03a, 0x3aff7a, 0x3ad8ff, 0x8a5aff];
// the pop-up windows he throws about: title-bar colours, and their little texts
const POP_TEXT = ['ERROR', 'LOL', '404', 'OK', 'LAG', 'GG', 'BRB', 'WIN', 'FAIL', '!!!'];

/** Draws a little pop-up window at (x, y), `w` x `h`, its title bar in `bar`, alpha `a`. */
function popWindow(g, x, y, w, h, bar, a = 1, P = C) {
  x = Math.round(x - w / 2); y = Math.round(y - h / 2);
  g.fillStyle(P.ink, a); g.fillRect(x - 1, y - 1, w + 2, h + 2);
  g.fillStyle(0xf4f0ff, a); g.fillRect(x, y, w, h);
  g.fillStyle(bar, a); g.fillRect(x, y, w, 4);
  g.fillStyle(0xffffff, a); g.fillRect(x + w - 4, y + 1, 2, 2);                          // its close box
  g.fillStyle(P.deep, a * 0.7); g.fillRect(x + 3, y + 7, w - 8, 1); if (h > 12) g.fillRect(x + 3, y + 10, w - 12, 1);
}

/** Draws the web's globe at (x, y), radius r: a glow, the disc, its grid lines, a shine. */
function globeAt(g, x, y, r, t, a = 1, P = C) {
  g.fillStyle(P.mid, 0.25 * a); g.fillCircle(x, y, r * 1.6);
  g.fillStyle(P.deep, a); g.fillCircle(x, y, r);
  g.lineStyle(1, P.light, a); g.strokeCircle(x, y, r); g.lineBetween(x - r, y, x + r, y); g.lineBetween(x, y - r, x, y + r);
  const k = Math.cos(t * 0.15) * r * 0.55; g.strokeEllipse(x, y, Math.abs(k) * 2 + 1, r * 2);
  g.lineBetween(x - r * 0.85, y - r * 0.5, x + r * 0.85, y - r * 0.5); g.lineBetween(x - r * 0.85, y + r * 0.5, x + r * 0.85, y + r * 0.5); g.lineStyle(0);
  g.fillStyle(P.white, a); g.fillRect(Math.round(x - r * 0.5), Math.round(y - r * 0.6), 2, 2);
}

/** Draws a web of links centred at (x, y), `s` across: rings and spokes with bright nodes where they cross. */
function webNet(g, x, y, s, a = 1, spin = 0, P = C) {
  const R = s / 2;
  g.lineStyle(1, P.light, a);
  for (let i = 0; i < 8; i++) { const q = spin + (i / 8) * Math.PI * 2; g.lineBetween(x, y, x + Math.cos(q) * R, y + Math.sin(q) * R); }
  for (const f of [0.35, 0.7, 1]) {
    const pts = []; for (let i = 0; i <= 8; i++) { const q = spin + (i / 8) * Math.PI * 2; pts.push({ x: x + Math.cos(q) * R * f, y: y + Math.sin(q) * R * f }); }
    for (let i = 0; i < 8; i++) g.lineBetween(pts[i].x, pts[i].y, pts[i + 1].x, pts[i + 1].y);
    g.fillStyle(P.white, a); for (let i = 0; i < 8; i += 2) g.fillRect(Math.round(pts[i].x) - 1, Math.round(pts[i].y) - 1, 2, 2);
  }
  g.lineStyle(0);
}


/** Draws the PIXELATED FIRE SHIELD standing on (x, y) - a tall shield of 4 px blocks of fire, `w` x `h`, flickering
 *  with time `t` (each block its own colour from the `fire` ramp - hot in the middle, cool at the rim - or the rainbow
 *  with `rgb`), pixel flames licking up off its top edge. `k` 0..1 = how far it's been pulled out (blocks appear from
 *  the bottom up), `a` alpha. */
function pixelShield(g, x, y, w, h, t, fire, k = 1, a = 1, rgb = false) {
  const S = 4, cols = Math.round(w / S), rows = Math.round(h / S), x0 = Math.round(x - (cols * S) / 2), top = y - rows * S;
  const shown = Math.ceil(rows * k);
  for (let r = rows - shown; r < rows; r++) {
    const inset = r >= rows - 3                                                              // (straight sides, the bottom rows cut to a point)
       ? rows - 1 - r === 0 ? Math.floor(cols / 2) - 1 : rows - 1 - r === 1 ? Math.floor(cols / 3) : 1 : 0;
    for (let cI = inset; cI < cols - inset; cI++) {
      const edge = cI === inset || cI === cols - inset - 1 || r === rows - shown, n = Math.sin(cI * 12.9 + r * 78.2 + Math.floor(t / 3) * 3.1) * 43758.5;
      const f = n - Math.floor(n), lvl = edge ? 3 : Math.min(3, Math.floor(f * 2.2 + Math.abs(cI - cols / 2) / (cols / 2) * 1.6));
      const col = rgb && lvl >= 2 ? RGB[(cI + r + Math.floor(t / 4)) % RGB.length] : fire[lvl];
      g.fillStyle(col, (edge ? 0.95 : 0.85) * a); g.fillRect(x0 + cI * S, top + r * S, S, S);
    }
  }
  if (k >= 1) for (let cI = 1; cI < cols - 1; cI++) {                                       // the flames off its top: columns of blocks rising and falling
    const n = Math.sin(cI * 4.7 + Math.floor(t / 4) * 1.9) * 9999, hgt = Math.floor((n - Math.floor(n)) * 4);
    for (let j = 1; j <= hgt; j++) { g.fillStyle(j === hgt ? fire[0] : fire[1 + (j % 2)], 0.8 * a); g.fillRect(x0 + cI * S, top - j * S, S, S); }
  }
}

/** Draws a dashed selection marquee (x, y, w, h), its dashes marching with time `t`, in his colours `P`, alpha `a`. */
function marquee(g, x, y, w, h, t, P, a = 1) {
  const d = 4, off = Math.floor(t / 2) % (d * 2);
  g.fillStyle(P.light, 0.12 * a); g.fillRect(x, y, w, h);
  const dash = (x1, y1, dx, dy, L) => { for (let s = -off; s < L; s += d * 2) { const s0 = Math.max(0, s), s1 = Math.min(L, s + d); if (s1 > s0) g.fillRect(Math.round(x1 + dx * s0), Math.round(y1 + dy * s0), Math.max(1, Math.round(dx * (s1 - s0)) || 1), Math.max(1, Math.round(dy * (s1 - s0)) || 1)); } };
  g.fillStyle(P.white, a); dash(x, y, 1, 0, w); dash(x, y + h, 1, 0, w); dash(x, y, 0, 1, h); dash(x + w, y, 0, 1, h);
  g.fillStyle(P.green, a); g.fillRect(Math.round(x + w) - 1, Math.round(y + h) - 1, 3, 3);
}

/** WEB WARRIOR's mixin: his specials, SIGNAL / BROADBAND, the FIREWALL, his drawing, HUD bars and GO VIRAL. */
export class FighterWeb {
  /** His colours in the costume he's wearing (C with its `wwFx` over it; cached per costume). */
  wwC() { const k = 'ww' + (this.skin || 0); if (this.wwCKey !== k) { this.wwCKey = k; this.wwCv = { ...C, ...(skinInfo('webw', this.skin || 0).wwFx || {}) }; } return this.wwCv; }

  /** His tunables (`def.show`). */
  wwS() { return this.def.show; }

  /** Adds `n` to SIGNAL; full -> BROADBAND (a chime, a pop). */
  wwAddSig(n) {
    if (this.wwBroad) return;
    const S = this.wwS().signal; this.wwSig = Math.min(S.max, (this.wwSig || 0) + n); this.wwSigAt = this.age;
    if (this.wwSig >= S.max) {
      this.wwBroad = true; this.wwSig = 0; sfx('mail', 0.6, 1.2); sfx('ding', 0.4, 1.6);
      if (!this.match.demo) this.match.popText(this, 'BROADBAND!', '#7aff9a');
    }
  }
  /** All the damage his foes have taken so far (GO VIRAL checks it didn't change = it hit nobody - a MISTAKE). */
  wwFoeDamage() { return this.match.fighters.reduce((n, f) => n + (f !== this && f.team !== this.team ? f.stats.damageTaken : 0), 0); }
  /** Uses BROADBAND up if he has it: true = this special is the upgraded one. */
  wwUseBroad() { if (!this.wwBroad) return false; this.wwBroad = false; this.wwBoosted = this.moveName; return true; }

  /** Plays one of Mason's SOUND BYTES for `event` (def.soundBytes) if he's added any. Returns true when one played. */
  webByte(event) {
    const L = (this.def.soundBytes || {})[event], M = this.match;
    if (!L || !L.length || M.demo || settings.sfxVolume <= 0) return false;
    const ok = L.filter((n) => M.cache.audio.exists('wwb_' + n)); if (!ok.length) return false;
    const gap = (this.def.byteGap || {})[event] || 0; this.wwByteLast = this.wwByteLast || {};
    if (gap && this.age - (this.wwByteLast[event] ?? -1e9) < gap) return false;
    if (this.wwByteAt && this.age - this.wwByteAt < 50 && event !== 'koed' && event !== 'falloff') return false;   // (dying always gets its sound)
    this.wwByteAt = this.age; this.wwByteLast[event] = this.age;
    if (this.wwByteSnd) { this.wwByteSnd.stop(); this.wwByteSnd.destroy(); }              // (a new byte cuts off the one still playing)
    const snd = this.wwByteSnd = M.sound.add('wwb_' + ok[Math.floor(Math.random() * ok.length)], { volume: Math.min(1, settings.sfxVolume) });
    snd.once('complete', () => { if (this.wwByteSnd === snd) this.wwByteSnd = null; snd.destroy(); }); snd.play();
    return true;
  }

  // ------------------------------------------------------------------ specials
  /** His four specials (every one is `startAttack`); BROADBAND is spent by whichever comes next. */
  webSpecial(c) {
    if (c.up) {
      if (this.usedUpB) return false;
      this.usedUpB = true; this.startAttack('upb'); this.wwBoosted = null; if (this.wwBroad) this.wwUseBroad();
      this.wwSwarm = null; sfx('glitch', 0.6, 1.2); return true;
    }
    this.wwBoosted = null;
    if (c.down) {
      const D = this.def.moves.downB, moving = Math.abs(this.vx) >= D.moving || this.state === 'run' || this.state === 'dash' || Math.abs(c.x) > 0.8;   // (0.8: a diagonal down+side press still raises the wall)
      if (moving && Math.abs(c.x) > 0.8) this.facing = Math.sign(c.x);                       // (charges the way the stick points)
      this.wwFromWall = false; this.startAttack(moving ? 'bash' : 'downB'); if (this.wwBroad) this.wwUseBroad(); this.wwWallT = 0; this.wwBurnAt = 0;
      sfx('flame', 0.6, moving ? 0.8 : 1.1); return true;
    }
    if (Math.abs(c.x) > 0.5) {
      const copied = this.wwCopiedFoe();
      if (copied) { this.wwPasteOf = copied; this.startAttack('paste'); if (this.wwBroad) this.wwUseBroad(); sfx('select', 0.6, 1.5); return true; }
      if (!this.grounded && this.wwCopyUsed) return false;
      if (!this.grounded) this.wwCopyUsed = true;
      this.facing = Math.sign(c.x); this.startAttack('sideB'); if (this.wwBroad) this.wwUseBroad(); sfx('menu', 0.5, 1.6); return true;
    }
    this.wwCh = 0; this.wwCpuCh = this.isCpu ? Math.floor(Math.random() * 70) : 0;
    this.startAttack('neutralB'); if (this.wwBroad) this.wwUseBroad(); sfx('dialup', 0.25, 1.6); return true;
  }

  /** Every frame of one of his own moves (false = st_attack goes on with its usual hits and end). */
  webStep(m, c) {
    const t = this.t, n = this.moveName, F = this.facing, M = this.match, B = this.wwBoosted === n;
    if (n === 'neutralB') {                                                                  // INTERNET BLAST
      if (t === m.chargeAt && !B) {
        const held = this.isCpu ? this.wwCh < this.wwCpuCh : !!(c && c.held('special'));
        if (held && this.wwCh < m.maxCharge) {
          this.wwCh++; this.t--; if (!this.grounded) this.vy = Math.min(this.vy, 0.8);
          if (this.wwCh % 10 === 0) sfx('menu', 0.25, 1 + this.wwCh / 40);
          if (this.wwCh === m.maxCharge) sfx('ding', 0.5, 1.8);
          return true;
        }
      }
      if (t === m.fireAt) this.wwBlast(m, B ? 1 : this.wwCh / m.maxCharge, B);
      return false;
    }
    if (n === 'sideB') {                                                                     // COPY
      if (t === m.sendAt) this.wwMarquee(m);
      return false;
    }
    if (n === 'paste') {                                                                     // PASTE
      if (t === m.at) this.wwPaste(m, B);
      return false;
    }
    if (n === 'upb') return this.wwSwarmStep(m, c, B);                                       // PIXEL SWARM
    if (n === 'downB' || n === 'wall') {                                                      // FIREWALL: up, then carried
      const D = this.def.moves.downB, held = this.wwWallHeld(c);
      this.wwWallT = (this.wwWallT || 0) + 1;
      if (!this.grounded) this.vy = Math.min(this.vy, 1.2);
      const x = c ? c.x : 0;
      if (Math.abs(x) > 0.5 && (n === 'wall' || t >= D.chargeFrom) && this.age - (this.wwChargeAt || -999) > D.again && held) {   // MOVING with it up = CHARGE with it
        this.facing = Math.sign(x); this.wwFromWall = true; this.startAttack('bash'); sfx('flame', 0.6, 0.8); return true;
      }
      this.vx = Math.abs(x) > 0.3 && this.grounded ? Math.sign(x) * D.walk : this.vx * 0.6;
      if (n === 'wall') { if (Math.abs(this.vx) < 0.2) this.t = 0; else if (t >= m.frames - 1) this.t = 0; }
      this.wwBurn(D, B);
      if (n === 'downB' && t >= m.frames - 1) { if (held) { this.startAttack('wall'); this.wwWallT = m.frames; } return held; }
      if (n === 'wall' && (!held || this.wwWallT >= D.hold)) { sfx('smoke', 0.4, 1.2); this.setState(this.grounded ? 'idle' : 'air'); return true; }
      if (this.wwWallT % 20 === 0) sfx('flame', 0.25, 1 + Math.random() * 0.2);
      return n === 'wall';
    }
    if (n === 'swat') { this.facing = this.wwSwatF || F; return false; }                    // (the swat goes back at whoever hit the wall)
    if (n === 'bash') {                                                                      // FIREWALL CHARGE
      if (t >= m.rushFrom && t <= m.rushTo && !this.wwRammed) {
        this.vx = F * m.speed * (1 - (t - m.rushFrom) / 50); if (!this.grounded) this.vy = Math.min(this.vy, 0.6);
        const P = this.grounded && this.platform; if (P && (this.x + this.vx < P.x1 + 6 || this.x + this.vx > P.x2 - 6)) this.vx = 0;   // (a charge stops at the edge - it doesn't carry him off)
        const mult = B ? this.wwS().broad.mult : 1, h = { ...m.hit, dmg: Math.round(m.hit.dmg * mult), base: m.hit.base * (B ? 1.15 : 1) };
        if (this.wwBox(m.box, h, 'wwram' + this.slot + ':' + this.attackId, 'FIREWALL CHARGE')) { this.wwRammed = true; this.t = m.rushTo + 1; this.vx = -F * 1.5; M.shake(8, 10); sfx('bighit', 0.7, 0.9); sfx('flame', 0.7, 0.7); }
        if (t % 4 === 0) sfx('flame', 0.3, 0.9);
      } else this.vx *= 0.82;
      if (t === 1) this.wwRammed = false;
      if (this.wwFromWall) {                                                                 // a charge out of the carried wall: back behind it after, if special's still held
        this.wwWallT = (this.wwWallT || 0) + 1;
        if (t >= m.frames - 1) { this.wwChargeAt = this.age; this.wwFromWall = false; if (this.wwWallHeld(c) && this.wwWallT < this.def.moves.downB.hold) { this.startAttack('wall'); return true; } }
      }
      return false;
    }
    return false;
  }

  /** INTERNET BLAST: throws the globe - `k` 0..1 between the quick little one and the fully loaded one; BROADBAND
   *  (`B`) throws it fully loaded with `broad.extra` little ones either side. */
  wwBlast(m, k, B) {
    const F = this.facing, M = this.match, S = m.shot, L = m.full, me = this;
    const lerp = (a, b) => a + (b - a) * k;
    const r = lerp(S.r, L.r), hit = { dmg: Math.round(lerp(S.hit.dmg, L.hit.dmg)), angle: lerp(S.hit.angle, L.hit.angle), base: lerp(S.hit.base, L.hit.base), growth: lerp(S.hit.growth, L.hit.growth) };
    const fire = (vy, rr, h, persist) => spawnShot(M, this, { name: 'INTERNET BLAST', x: this.x + F * 22, y: this.y - 30, vx: F * lerp(S.speed, L.speed), vy, life: Math.round(lerp(S.life, L.life)),
      w: rr * 2, h: rr * 2, hit: h, persist,
      draw: (g, q) => { globeAt(g, q.x, q.y, rr, q.t, 1, me.wwC()); g.fillStyle(me.wwC().mid, 0.3); g.fillCircle(q.x - q.vx * 2, q.y, rr * 0.7); },
      onKill: (q) => me.wwSparks(q.x, q.y, Math.round(rr)) });
    const big = fire(0, r, hit, k >= 0.99);
    big.hitId = 'wwblast' + this.slot + ':' + this.attackId;
    if (B) for (let i = 1; i <= this.wwS().broad.extra; i++) for (const s of [-1, 1]) {
      const q = fire(s * i * 0.9, S.r, S.hit, false); q.hitId = 'wwbx' + this.slot + ':' + this.attackId + ':' + i + s;
    }
    sfx('laser', 0.4 + 0.3 * k, 1.4 - 0.5 * k); if (k > 0.8) M.shake(3, 5);
  }

  /** Hits every foe whose body is in `box` ([x, y, w, h] from his feet, facing his way) with `h`, each once per `id`.
   *  Returns how many it hit. */
  wwBox(box, h, id, label) {
    const M = this.match, [bx, by, bw, bh] = box, x1 = this.facing > 0 ? this.x + bx : this.x - bx - bw, x2 = x1 + bw, y1 = this.y + by, y2 = y1 + bh; let n = 0;
    for (const o of foesOf(this)) {
      if (o.isIntangible()) continue;
      const b = o.hurtbox(); if (b.x2 < x1 || b.x1 > x2 || b.y2 < y1 || b.y1 > y2) continue;
      const key = id + ':' + o.slot; if (M.hits.has(key)) continue; M.hits.add(key);
      M.applyHit(o, { h, owner: this, facing: this.facing, id, pillar: true, label }, this.x); n++;
      const c = o.center(); this.wwSparks(c.x, c.y, 6);
    }
    return n;
  }
  /** The foe he has COPIED right now (still alive and in the match), or null. */
  wwCopiedFoe() {
    for (const o of this.match.fighters) { const K = o.wwCopied; if (K && K.by === this && this.age < K.until && o.alive && o.state !== 'respawn') return o; }
    return null;
  }
  /** COPY: sends the selection marquee ahead - a harmless shot that COPIES the first foe it touches and is gone. */
  wwMarquee(m) {
    const M = this.match, F = this.facing, me = this;
    spawnShot(M, this, { name: 'COPY', x: this.x + F * 26, y: this.y - 28, vx: F * m.speed, vy: 0, life: m.life, w: m.w, h: m.h, harmless: true, solid: false,
      step: (q) => {
        q.vx *= 0.96;
        for (const o of foesOf(me)) {
          const b = o.hurtbox(); if (b.x2 < q.x - m.w / 2 || b.x1 > q.x + m.w / 2 || b.y2 < q.y - m.h / 2 || b.y1 > q.y + m.h / 2) continue;
          for (const p of M.fighters) if (p.wwCopied && p.wwCopied.by === me) p.wwCopied = null;
          o.wwCopied = { by: me, until: me.age + m.copyFor, at: me.age };
          if (!M.demo) M.popText(o, 'COPIED!', '#7aff9a');
          sfx('select', 0.6, 2); me.wwSparks(o.x, o.y - 26, 8); q.kill(); return false;
        }
        return true;
      },
      draw: (g, q) => { const P = me.wwC(), w = m.w * Math.min(1, 0.3 + q.t / 6), h = m.h * Math.min(1, 0.3 + q.t / 6); marquee(g, q.x - w / 2, q.y - h / 2, w, h, q.t, P); } });
  }
  /** PASTE: the COPIED foe is cut from where they are and pasted `gap` in front of him, into the slap. */
  wwPaste(m, B) {
    const M = this.match, o = this.wwPasteOf, F = this.facing;
    if (!o || !o.alive || o.state === 'respawn') return;
    const from = { x: o.x, y: o.y - 26 };
    o.x = this.x + F * m.gap; o.y = this.y; o.vx = o.vy = 0; o.lx = o.ly = 0;
    if (this.grounded) { o.grounded = true; o.platform = this.platform; }
    o.wwCopied = null;
    this.wwPasteFx = { from, to: { x: o.x, y: o.y - 26 }, at: this.age };
    this.wwSparks(from.x, from.y, 12); this.wwSparks(o.x, o.y - 26, 12);
    const W = this.wwS().broad, h = B ? { ...m.hit, dmg: Math.round(m.hit.dmg * W.mult), base: m.hit.base * 1.2 } : m.hit;
    M.applyHit(o, { h, owner: this, facing: F, id: 'wwpaste' + this.slot + ':' + this.attackId, pillar: true, label: 'PASTE' }, this.x);
    if (B && !(o.wwImmune && this.age < o.wwImmune)) { o.wwStuck = { at: M.frame, len: W.stuck }; o.wwImmune = this.age + W.immune; o.hitstun = Math.max(o.hitstun || 0, W.stuck); if (!M.demo) M.popText(o, 'STUCK!', '#d8c6ff'); }
    sfx('popup', 0.7, 1.2); sfx('hit', 0.6, 1.4); M.shake(4, 5);
  }
  /** PIXEL SWARM, a frame: glitching, then a swarm of pixels steered by the stick (always drifting up), nibbling
   *  whoever it passes through, then pulling back together into him; helpless after. */
  wwSwarmStep(m, c, B) {
    const t = this.t, P = this.wwC();
    if (t === 1 || !this.wwSwarm) {                                                          // the pixels he breaks into: his body's box
      this.wwSwarm = { px: Array.from({ length: 46 }, (_, i) => ({ dx: (Math.random() - 0.5) * 20, dy: -Math.random() * 54, vx: 0, vy: 0, ph: i * 0.7, c: [P.light, P.mid, P.deep, P.white, P.green][i % 5] })) };
    }
    const S = this.wwSwarm;
    if (t < m.glitchTo) { this.vx *= 0.7; this.vy = Math.min(this.vy, 0.3); if (t % 3 === 0) sfx('glitch', 0.3, 1 + t / 10); return false; }
    if (t === m.glitchTo) { sfx('glitch', 0.7, 0.7); this.y -= 3; this.vy = -m.rise * 2; sfx('whoosh', 0.5, 1.8); for (const p of S.px) { p.vx = (Math.random() - 0.5) * 4; p.vy = -Math.random() * 3; } }
    if (t >= m.glitchTo && t < m.swarmTo) {
      this.wwHid = 2; this.invincible = Math.max(this.invincible, 2); this.grounded = false; this.platform = null;
      const k = B ? this.wwS().broad.swarm : 1, x = c ? c.x : 0, y = c ? c.y : 0;
      const V = S.v || (S.v = { x: this.vx, y: -m.rise * 2 });                               // the swarm's own velocity, eased toward the stick
      V.x += (x * m.speed * k - V.x) * 0.25; V.y += (y * m.speed * k - m.rise * k - V.y) * 0.25;
      if (this.grounded && V.y > -0.3) V.y = -0.3;                                             // (skims the floor rather than landing on it)
      this.vx = V.x; this.vy = V.y - PHYS.gravity * (this.gravK || 1);                         // (gravity is added after this: cancel it)
      if (this.grounded) { this.y -= 2; this.grounded = false; }
      if ((t - m.glitchTo) % m.every === 0) burstHit(this, this.x, this.y - 26, m.r, B ? { ...m.nibble, dmg: m.nibble.dmg * 2 } : m.nibble, 'wwswarm' + this.slot + ':' + this.age, 'PIXEL SWARM');
      if (t % 6 === 0) sfx('menu', 0.15, 2 + Math.random());
    }
    if (t === m.swarmTo) { sfx('select', 0.6, 1.1); this.vy = -1.5; this.vx *= 0.4; }
    if (t > m.swarmTo) { this.vx *= 0.9; this.vy = Math.min(this.vy, 0.8); }
    for (const p of S.px) {                                                                  // the pixels: flocking round him, out and back
      const swarm = t >= m.glitchTo && t < m.swarmTo, back = t >= m.swarmTo;
      const tx = swarm ? Math.cos(t * 0.21 + p.ph) * 16 : p.dx0 ?? p.dx, ty = swarm ? -26 + Math.sin(t * 0.17 + p.ph * 1.3) * 16 : p.dy0 ?? p.dy;
      if (p.dx0 === undefined) { p.dx0 = p.dx; p.dy0 = p.dy; }
      const pull = back ? 0.3 : 0.12;
      p.vx = p.vx * 0.82 + (tx - p.dx) * pull; p.vy = p.vy * 0.82 + (ty - p.dy) * pull; p.dx += p.vx; p.dy += p.vy;
    }
    if (t >= m.frames) { this.wwSwarm = null; this.setState(this.grounded ? 'idle' : 'helpless'); return true; }
    return false;
  }
  /** FIREWALL's flames this frame: whoever touches them is burned every `burnEvery` frames (harder with BROADBAND). */
  wwBurn(D, B) {
    if (this.age - (this.wwBurnAt || 0) < D.burnEvery) return;
    const mult = B ? this.wwS().broad.mult : 1;
    if (this.wwBox(D.burnBox, { ...D.burn, dmg: Math.round(D.burn.dmg * mult * 10) / 10 }, 'wwburn' + this.slot + ':' + this.age, 'FIREWALL')) { this.wwBurnAt = this.age; sfx('flame', 0.4, 1.3); }
  }

  /** A little burst of pixels in his colours at (x, y). */
  wwSparks(x, y, n) {
    const P = this.match.particles; if (!P) return;
    for (let i = 0; i < n; i++) P.push({ x, y, vx: (Math.random() - 0.5) * 4, vy: (Math.random() - 0.5) * 4 - 0.6, life: 14 + Math.random() * 10, color: [this.wwC().mid, this.wwC().light, C.white, this.wwC().green][i % 4], grav: 0.06, size: 2 });
  }

  // ------------------------------------------------------------------ hooks
  /** Every frame: SIGNAL fading when idle, air limits reset, his swarm cleared when he leaves it, a sound byte on a
   *  taunt. */
  webTick() {
    const S = this.wwS().signal;
    if (this.grounded) this.wwCopyUsed = false;
    if (this.wwHid > 0) this.wwHid--;
    if (this.state === 'respawn' || !(this.state === 'attack' && this.moveName === 'upb')) this.wwSwarm = null;
    if (!this.wwBroad && (this.wwSig || 0) > 0 && this.age - (this.wwSigAt || 0) > S.idleAfter) this.wwSig = Math.max(0, this.wwSig - S.decay);
    if (this.state === 'taunt' && this.t === 2) this.webByte('taunt');
    if (this.state === 'idle' && this.grounded) {                                           // standing around: his idle sound byte
      this.wwIdleT = (this.wwIdleT || 0) + 1;
      const D = this.def; if (this.wwIdleT === D.idleAfter || (this.wwIdleT > D.idleAfter && (this.wwIdleT - D.idleAfter) % D.idleEvery === 0)) this.webByte('idle');
    } else this.wwIdleT = 0;
  }
  /** A hit landed: SIGNAL up. */
  webLanded(o, hb) { const S = this.wwS().signal; this.wwAddSig(hb && hb.projectile ? S.perShot : S.perHit); }
  /** FIREWALL's swat hits as hard as `webCounter` worked out (null: everything else as normal). */
  webBonus() {
    if (this.state !== 'attack' || this.moveName !== 'swat' || !this.wwSwat) return null;
    return { dmg: this.wwSwat.dmg / this.def.moves.swat.hits[0].dmg, kb: 1 };
  }
  /** He was hurt: a big one plays his `hurt` sound byte. */
  webHurt(dmg) { if (dmg >= (this.def.bigHit || 12)) this.webByte('hurt'); }
  /** He KO'd someone (or was KO'd). */
  webKO(victim) { if (victim !== this) this.webByte('ko'); }

  /** Whether he's still holding the FIREWALL up: special held (a CPU holds it `wwCpuWall` frames). */
  wwWallHeld(c) { return this.isCpu ? this.wwWallT < (this.wwCpuWall || 60) : !!(c && c.held('special')); }
  /** The FIREWALL (or its CHARGE) caught a hit (from counterHit). From BEHIND it lands as usual (the wall only
   *  covers his front). From the front it's BLOCKED - no damage: a projectile comes back as his own fireball; a punch
   *  gets the wall swatted into them (move `swat`; during the CHARGE he just keeps going). */
  webCounter(hb) {
    const M = this.match, D = this.def.moves.downB, src = hb.owner, P = this.wwC(), B = this.wwBoosted === this.moveName;
    const tx = hb.projectile ? hb.projectile.x : src ? src.x : (hb.x1 + hb.x2) / 2;
    if ((tx - this.x) * this.facing < -4) { M.applyHit(this, hb, tx); return; }
    if (!M.demo) M.popText(this, 'BLOCKED!', '#7aff9a');
    sfx('shield', 0.8, 1.6); sfx('flame', 0.6, 0.8); M.shake(4, 4);
    this.wwBlocked = { at: this.age };
    if (hb.projectile) {                                                                     // sent back: a fireball of his own, the way it came
      const p = hb.projectile, h = hb.h || { dmg: 6, angle: 30, base: 3, growth: 3 }, sp = Math.max(5, Math.abs(p.vx || 0) * D.sendBack), F = this.facing;
      const back = spawnShot(M, this, { name: 'FIREWALL', x: this.x + F * 22, y: this.y - 32, vx: F * sp, vy: 0, life: 70, w: 18, h: 18,
        hit: { ...h, dmg: Math.round((h.dmg || 6) * D.sendBack), stun: 0 },
        draw: (g, q) => { pixelShield(g, q.x, q.y + 8, 12, 16, q.t, P.fire, 1, 1, P.rgb); globeAt(g, q.x, q.y, 6, q.t, 1, P); } });
      back.hitId = 'wwrefl' + this.slot + ':' + M.frame;
      return;
    }
    if (this.moveName === 'bash') return;
    const inDmg = (hb.h && hb.h.dmg) || 6, mult = B ? this.wwS().broad.mult : 1;
    const base = this.def.moves.swat.hits[0];
    this.wwSwat = { ...base, dmg: Math.round(Math.max(D.minDmg, inDmg * D.mult) * mult) };
    if (src && src !== this) { src.hitstop = Math.max(src.hitstop || 0, 16); }
    this.wwSwatF = Math.sign(tx - this.x) || this.facing;
    this.invincible = Math.max(this.invincible, 10); this.startAttack('swat'); this.facing = this.wwSwatF; this.hitstop = 6;
  }

  // ------------------------------------------------------------------ drawing
  /** Everything round him: the BLAST loading over his hands, the cursor and the link line, the FIREWALL window,
   *  BROADBAND's glow, and the webs on whoever he's stuck. */
  drawWeb(g, spr) {
    const t = this.age, M = this.match, F = this.facing, n = this.state === 'attack' ? this.moveName : null, m = this.move, P = this.wwC();
    for (const o of M.fighters) {                                                            // the web on anyone stuck
      if (!o.wwStuck) continue;
      const k = (M.frame - o.wwStuck.at) / o.wwStuck.len;
      if (k >= 1 || !o.alive || o.state === 'respawn') { o.wwStuck = null; continue; }
      const c = o.center ? o.center() : { x: o.x, y: o.y - 26 };
      webNet(g, c.x, c.y, 46, 0.9 * (1 - k * k), 0, P);
    }
    for (const o of M.fighters) {                                                            // a marquee round whoever he's COPIED
      const K = o.wwCopied; if (!K || K.by !== this || this.age >= K.until || !o.alive) continue;
      const b = o.hurtbox(), blink = K.until - this.age < 40 && t % 8 < 4;
      if (!blink) marquee(g, b.x1 - 4, b.y1 - 4, b.x2 - b.x1 + 8, b.y2 - b.y1 + 8, t, P);
    }
    if (this.wwPasteFx && this.age - this.wwPasteFx.at < 16) {                               // PASTE: a ghost box left where they were, a flash where they land
      const k = (this.age - this.wwPasteFx.at) / 16, A = this.wwPasteFx.from, Z = this.wwPasteFx.to;
      marquee(g, A.x - 14, A.y - 26, 28, 52, t, P, 1 - k);
      g.fillStyle(P.white, 0.6 * (1 - k)); g.fillRect(Z.x - 16, Z.y - 28, 32, 56);
    }
    if (n === 'upb' && this.wwSwarm) {                                                       // PIXEL SWARM: the glitch, the pixels
      if (this.t < m.glitchTo || (this.t >= m.swarmTo && this.t < m.swarmTo + 6)) {
        for (let i = 0; i < 4; i++) { const y = this.y - 56 + ((t * 13 + i * 17) % 54); g.fillStyle(i % 2 ? 0xff2a5a : 0x2ad8ff, 0.45); g.fillRect(this.x - 14 + ((t + i * 5) % 7) - 3, y, 28, 2 + (i % 2) * 2); }
        if (spr && this.t < m.glitchTo) spr.x += (t % 4 < 2 ? 2 : -2);
      }
      if (this.t >= m.glitchTo) for (const p of this.wwSwarm.px) { g.fillStyle(p.c, 1); g.fillRect(Math.round(this.x + p.dx) - 1, Math.round(this.y + p.dy) - 1, 3, 3); }
    }
    if (spr && this.wwHid > 0) spr.setAlpha(0);
    if (this.state === 'respawn' || !this.alive) return;
    const c = this.center ? this.center() : { x: this.x, y: this.y - 26 };
    if (this.wwBroad) {                                                                      // BROADBAND: a soft green pulse and three rising arcs
      const p = 0.5 + 0.5 * Math.sin(t * 0.25);
      g.fillStyle(P.green, 0.08 + 0.06 * p); g.fillCircle(c.x, c.y, 28 + 3 * p);
      g.lineStyle(1, P.green, 0.6); for (let i = 0; i < 3; i++) g.beginPath(), g.arc(c.x, this.y - 62, 4 + i * 4, Math.PI * 1.2, Math.PI * 1.8), g.strokePath(); g.lineStyle(0);
    }
    if (n === 'neutralB' && this.t <= m.fireAt) {                                            // INTERNET BLAST gathering / LOADING
      const k = this.wwBoosted === 'neutralB' ? 1 : (this.wwCh || 0) / m.maxCharge, x = this.x + F * 18, y = this.y - 30;
      globeAt(g, x, y, 4 + 9 * k, t, Math.min(1, this.t / 6), P);
      if (this.t >= m.chargeAt - 1) {
        g.fillStyle(P.ink, 0.9); g.fillRect(x - 14, y - 26, 28, 6); g.fillStyle(P.dark, 1); g.fillRect(x - 13, y - 25, 26, 4);
        g.fillStyle(k >= 1 ? P.green : P.mid, 1); g.fillRect(x - 13, y - 25, Math.round(26 * k), 4);
      }
    }
    const fw = n === 'downB' || n === 'wall' || n === 'bash' || (n === 'swat' && this.t < 8);
    if (fw || (this.wwBlocked && this.age - this.wwBlocked.at < 10)) {                        // FIREWALL: the wall of fire in front of him
      const a = fw ? 1 : 1 - (this.age - this.wwBlocked.at) / 10;
      const hot = this.wwBlocked && this.age - this.wwBlocked.at < 8, B = this.wwBoosted === n;
      const x = this.x + F * (n === 'bash' ? 26 : 22), h = (n === 'bash' ? 58 : 62) * (hot ? 1.15 : 1) * (B ? 1.1 : 1);
      const pull = n === 'downB' ? Math.min(1, this.t / 8) : 1;                              // (pulled out: blocks appear from the bottom up)
      g.fillStyle(P.fire[2], 0.1 * a); g.fillEllipse(x, this.y - 28, 40, 76);
      pixelShield(g, x, this.y - 2, B ? 28 : 24, h - 6, t, P.fire, pull, a, P.rgb);
      if (t % 3 === 0 && M.particles) M.particles.push({ x: x + (Math.random() - 0.5) * 16, y: this.y - Math.random() * 50, vx: (Math.random() - 0.5) * 0.8, vy: -1 - Math.random(), life: 18, color: P.rgb ? RGB[t % 6] : P.fire[1], grav: -0.02, size: 2 });
    }
  }

  /** His meter on the player plate: four Wi-Fi bars (SIGNAL), all lit green and blinking BROADBAND when full. */
  drawWebHud(g, x, y, frame) {
    const P = this.wwC();
    const S = this.wwS().signal, bx = x + 66, by = y + 10, k = this.wwBroad ? 1 : (this.wwSig || 0) / S.max, lit = this.wwBroad ? 4 : Math.floor(k * 4 + 0.001);
    g.fillStyle(0x000000, 0.7); g.fillRect(bx - 2, by - 12, 30, 14);
    for (let i = 0; i < 4; i++) {
      const h = 3 + i * 3, on = i < lit;
      g.fillStyle(on ? (this.wwBroad ? (frame % 20 < 10 ? P.green : P.white) : P.light) : 0x3a2e5a, 1); g.fillRect(bx + i * 7, by - h, 5, h);
    }
    if (!this.wwBroad && lit < 4) { const part = k * 4 - lit; g.fillStyle(P.mid, 1); g.fillRect(bx + lit * 7, by - Math.round((3 + lit * 3) * part), 5, Math.round((3 + lit * 3) * part)); }
  }

  // ------------------------------------------------------------------ the Limit
  /** GO VIRAL (`type: 'viral'`): the sky turns to a web of links, pop-up windows rain on every foe, then a giant globe
   *  comes down on each. Ends after `frames`. */
  viralLimit(L) {
    const P = this.wwC();
    const t = this.t, M = this.match, me = this;
    if (t === 1 || !this.wwUlt) { this.wwUlt = { globes: [], dealt: this.wwFoeDamage() }; this.webByte('limit'); sfx('dialup', 0.6, 1); }
    const U = this.wwUlt; this.invincible = Math.max(this.invincible, 2); this.vx = 0; this.vy = this.grounded ? 0 : Math.max(-1, this.vy - 0.2);
    this.wwDrawViral(L, U);
    if (t >= L.rainFrom && t <= L.rainTo && (t - L.rainFrom) % L.rainEvery === 0) {
      for (const o of foesOf(this)) {
        const tx = o.x + (Math.random() - 0.5) * L.spread * 2, word = POP_TEXT[Math.floor(Math.random() * POP_TEXT.length)];
        const s = spawnShot(M, this, { name: 'POP-UP', x: tx, y: o.y - 260, vx: 0, vy: 7.5, life: 60, w: 22, h: 16, hit: L.popup, solid: true,
          draw: (g, q) => { popWindow(g, q.x, q.y, 22, 16, [P.deep, 0xff4a8a, 0x3a8aff, P.green][Math.floor(q.x) & 3], 1, P); },
          onKill: (q) => me.wwSparks(q.x, q.y, 5) });
        s.hitId = 'wwpop' + this.slot + ':' + t + ':' + o.slot; s.word = word;
      }
      sfx('popup', 0.3, 0.9 + Math.random() * 0.6);
    }
    if (t === L.globeAt - 20) U.globes = foesOf(this).map((o) => ({ x: o.x, y: o.y }));
    if (t === L.globeAt) {
      for (const p of U.globes) burstHit(this, p.x, p.y - 26, 54, L.globe, 'wwglobe' + this.slot + ':' + M.frame + ':' + Math.round(p.x), 'GO VIRAL');
      sfx('bighit', 0.8, 0.7); sfx('laser', 0.6, 0.6); M.shake(12, 18);
    }
    if (t >= L.frames) { if (this.wwFoeDamage() === this.wwUlt.dealt) this.webByte('mistake'); this.wwUlt = null; if (this.showSky) this.showSky.clear(); if (this.wwUltG) this.wwUltG.clear(); this.invincible = 20; this.setState(this.grounded ? 'idle' : 'air'); }
  }

  /** GO VIRAL's look: the sky darkens to purple with a grid of links and loading text, the falling globes. */
  wwDrawViral(L, U) {
    const P = this.wwC();
    const t = this.t, sky = skyLayer(this), M = this.match;
    const dark = Math.min(1, t / 20) * (t > L.frames - 14 ? (L.frames - t) / 14 : 1);
    sky.clear(); sky.fillStyle(0x0e0428, 0.75 * dark); sky.fillRect(0, 0, 640, 360);
    sky.lineStyle(1, P.deep, 0.5 * dark);
    for (let x = (t * 2) % 40; x < 640; x += 40) sky.lineBetween(x, 0, x, 360);
    for (let y = (t) % 40; y < 360; y += 40) sky.lineBetween(0, y, 640, y);
    sky.lineStyle(0);
    for (let i = 0; i < 16; i++) { const x = (i * 131 + t * (1 + (i % 3))) % 680 - 20, y = (i * 71) % 300 + 20; sky.fillStyle(P.light, 0.25 * dark); sky.fillRect(x, y, 2, 2); }
    if (!this.wwUltG || !this.wwUltG.scene) { this.wwUltG = M.add.graphics().setDepth(30); if (M.addWorld) M.addWorld(this.wwUltG); }
    const g = this.wwUltG; g.clear();
    for (const p of U.globes) {                                                              // the giant globe coming down
      const k = Math.min(1, (t - (L.globeAt - 20)) / 20);
      if (t < L.globeAt) { g.fillStyle(P.mid, 0.15 + 0.2 * k); g.fillRect(p.x - 30, p.y - 400, 60, 400); globeAt(g, p.x, p.y - 26 - 320 * (1 - k * k), 26, t, 1, P); }
      else if (t < L.globeAt + 18) { const q = (t - L.globeAt) / 18; g.lineStyle(4 * (1 - q) + 1, P.light, 1 - q); g.strokeCircle(p.x, p.y - 26, 20 + 80 * q); g.lineStyle(0); g.fillStyle(P.white, 0.5 * (1 - q)); g.fillCircle(p.x, p.y - 26, 40 * (1 - q)); }
    }
  }
}

// WEB WARRIOR's own code (def webWarrior.js, `show.kind: 'web'` - fighterShow.js forwards webSpecial / webStep /
// webTick / webLanded / webHurt / webKO / webCounter / drawWeb / drawWebHud here). Simple on purpose:
//   SIGNAL     `this.wwSig` - his hits fill it (the Wi-Fi bars on his player plate); full = BROADBAND (`wwBroad`): the
//              next special comes out upgraded (`show.broad`) and the bars start again.
//   INTERNET BLAST (neutral) - frame `chargeAt` is held while special is held (LOADING: `wwCh`), then a globe ShowShot.
//   WEB SHOT (side) - a net ShowShot; whoever it catches is STUCK (the hit's `stun`, a web drawn over them `o.wwStuck`).
//   HYPERLINK (up) - a cursor `wwLink`, he's hidden and intangible from `goAt` and comes out at it at `outAt`.
//   FIREWALL (down) - a pop-up window; a hit in `counterWin` is BLOCKED (`webCounter`): projectiles come back as his,
//              punches get move `swat`.
//   GO VIRAL (Limit, `viralLimit`) - pop-ups rain on every foe, then a giant globe on each.
//   SOUND BYTES - `def.soundBytes` (Mason's clips, `webByte(event)`), falling back to the built-in sounds.
import { sfx } from '../audio/sfx.js';
import { settings } from '../settings.js';
import { spawnShot, burstHit, foesOf, skyLayer } from './showShot.js';

// colours: purple ramp (deep, mid, light, white) and the status-light green
const C = { deep: 0x5a2ad0, mid: 0x9a6aff, light: 0xd8c6ff, white: 0xffffff, dark: 0x160a38, green: 0x7aff9a, ink: 0x1a1030 };
// the pop-up windows he throws about: title-bar colours, and their little texts
const POP_TEXT = ['ERROR', 'LOL', '404', 'OK', 'LAG', 'GG', 'BRB', 'WIN', 'FAIL', '!!!'];

/** Draws a little pop-up window at (x, y), `w` x `h`, its title bar in `bar`, alpha `a`. */
function popWindow(g, x, y, w, h, bar, a = 1) {
  x = Math.round(x - w / 2); y = Math.round(y - h / 2);
  g.fillStyle(C.ink, a); g.fillRect(x - 1, y - 1, w + 2, h + 2);
  g.fillStyle(0xf4f0ff, a); g.fillRect(x, y, w, h);
  g.fillStyle(bar, a); g.fillRect(x, y, w, 4);
  g.fillStyle(0xffffff, a); g.fillRect(x + w - 4, y + 1, 2, 2);                          // its close box
  g.fillStyle(C.deep, a * 0.7); g.fillRect(x + 3, y + 7, w - 8, 1); if (h > 12) g.fillRect(x + 3, y + 10, w - 12, 1);
}

/** Draws the web's globe at (x, y), radius r: a glow, the disc, its grid lines, a shine. */
function globeAt(g, x, y, r, t, a = 1) {
  g.fillStyle(C.mid, 0.25 * a); g.fillCircle(x, y, r * 1.6);
  g.fillStyle(C.deep, a); g.fillCircle(x, y, r);
  g.lineStyle(1, C.light, a); g.strokeCircle(x, y, r); g.lineBetween(x - r, y, x + r, y); g.lineBetween(x, y - r, x, y + r);
  const k = Math.cos(t * 0.15) * r * 0.55; g.strokeEllipse(x, y, Math.abs(k) * 2 + 1, r * 2);
  g.lineBetween(x - r * 0.85, y - r * 0.5, x + r * 0.85, y - r * 0.5); g.lineBetween(x - r * 0.85, y + r * 0.5, x + r * 0.85, y + r * 0.5); g.lineStyle(0);
  g.fillStyle(C.white, a); g.fillRect(Math.round(x - r * 0.5), Math.round(y - r * 0.6), 2, 2);
}

/** Draws a web of links centred at (x, y), `s` across: rings and spokes with bright nodes where they cross. */
function webNet(g, x, y, s, a = 1, spin = 0) {
  const R = s / 2;
  g.lineStyle(1, C.light, a);
  for (let i = 0; i < 8; i++) { const q = spin + (i / 8) * Math.PI * 2; g.lineBetween(x, y, x + Math.cos(q) * R, y + Math.sin(q) * R); }
  for (const f of [0.35, 0.7, 1]) {
    const pts = []; for (let i = 0; i <= 8; i++) { const q = spin + (i / 8) * Math.PI * 2; pts.push({ x: x + Math.cos(q) * R * f, y: y + Math.sin(q) * R * f }); }
    for (let i = 0; i < 8; i++) g.lineBetween(pts[i].x, pts[i].y, pts[i + 1].x, pts[i + 1].y);
    g.fillStyle(C.white, a); for (let i = 0; i < 8; i += 2) g.fillRect(Math.round(pts[i].x) - 1, Math.round(pts[i].y) - 1, 2, 2);
  }
  g.lineStyle(0);
}

/** Draws the mouse cursor (an arrow) with its tip at (x, y), `k` = 1 normal, more = bigger; `click` flashes it. */
function cursorAt(g, x, y, k, click, a = 1) {
  const p = (dx, dy) => ({ x: x + dx * k, y: y + dy * k });
  const pts = [p(0, 0), p(0, 12), p(3, 9), p(6, 14), p(8, 13), p(5, 8), p(9, 8)];
  g.fillStyle(C.ink, a); g.fillPoints(pts.map((q) => ({ x: q.x + 1, y: q.y + 1 })), true);
  g.fillStyle(click ? C.green : C.white, a); g.fillPoints(pts, true);
  if (click) { g.lineStyle(1, C.green, a); g.strokeCircle(x, y, 10 * k); g.lineStyle(0); }
}

/** WEB WARRIOR's mixin: his specials, SIGNAL / BROADBAND, FIREWALL's block, his drawing, HUD bars and GO VIRAL. */
export class FighterWeb {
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
  /** Uses BROADBAND up if he has it: true = this special is the upgraded one. */
  wwUseBroad() { if (!this.wwBroad) return false; this.wwBroad = false; this.wwBoosted = this.moveName; return true; }

  /** Plays one of Mason's SOUND BYTES for `event` (def.soundBytes) if he's added any. Returns true when one played. */
  webByte(event) {
    const L = (this.def.soundBytes || {})[event], M = this.match;
    if (!L || !L.length || M.demo || settings.sfxVolume <= 0) return false;
    const ok = L.filter((n) => M.cache.audio.exists('wwb_' + n)); if (!ok.length) return false;
    if (this.wwByteAt && this.age - this.wwByteAt < 50) return false;
    this.wwByteAt = this.age;
    M.sound.play('wwb_' + ok[Math.floor(Math.random() * ok.length)], { volume: Math.min(1, settings.sfxVolume) });
    return true;
  }

  // ------------------------------------------------------------------ specials
  /** His four specials (every one is `startAttack`); BROADBAND is spent by whichever comes next. */
  webSpecial(c) {
    if (c.up) {
      if (this.usedUpB) return false;
      this.usedUpB = true; this.startAttack('upb'); this.wwBoosted = null; if (this.wwBroad) this.wwUseBroad();
      const x = Math.abs(c.x) > 0.3 ? Math.sign(c.x) : 0, y = c.y < -0.3 || !x ? -1 : c.y > 0.3 ? 1 : 0, d = Math.hypot(x, y) || 1;
      const dist = this.move.dist * (this.wwBoosted ? this.wwS().broad.dist : 1);
      this.wwLink = { x: this.x + (x / d) * dist, y: this.y + (y / d) * dist, from: { x: this.x, y: this.y }, t: 0 };
      if (x) this.facing = x;
      sfx('menu', 0.5, 1.4); return true;
    }
    this.wwBoosted = null;
    if (c.down) { this.startAttack('downB'); if (this.wwBroad) this.wwUseBroad(); sfx('popup', 0.5, 1); return true; }
    if (Math.abs(c.x) > 0.5) {
      if (!this.grounded && this.wwWebUsed) return false;
      if (!this.grounded) this.wwWebUsed = true;
      this.facing = Math.sign(c.x); this.startAttack('sideB'); if (this.wwBroad) this.wwUseBroad(); sfx('whoosh', 0.4, 1.4); return true;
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
    if (n === 'sideB') {                                                                     // WEB SHOT
      if (t === m.fireAt) {
        const W = this.wwS().broad, angles = B ? Array.from({ length: W.fan }, (_, i) => (i - (W.fan - 1) / 2) * W.spread) : [0];
        angles.forEach((deg, i) => this.wwWeb(m, deg, i));
        sfx('whoosh', 0.5, 1.8); if (B) sfx('mail', 0.4, 1.5);
      }
      return false;
    }
    if (n === 'upb') {                                                                       // HYPERLINK
      const L = this.wwLink; if (!L) return false;
      L.t = t;
      if (t < m.goAt) { this.vx *= 0.8; this.vy = Math.min(this.vy, 0.5); }
      if (t >= m.goAt && t < m.outAt) {
        this.wwHid = 2; this.invincible = Math.max(this.invincible, 2); this.vx = this.vy = 0; this.grounded = false; this.platform = null;
        if (t === m.goAt) { sfx('select', 0.6, 1.8); this.wwSparks(this.x, this.y - 30, 10); }
      }
      if (t === m.outAt) {
        this.x = L.x; this.y = L.y; this.vx = 0; this.vy = -1; this.grounded = false; this.platform = null;
        const P = B ? this.wwS().broad.pop : m.pop, c2 = this.center();
        burstHit(this, c2.x, c2.y, P.r, P.hit, 'wwpop' + this.slot + ':' + this.attackId, 'HYPERLINK');
        this.wwSparks(c2.x, c2.y, B ? 18 : 10); sfx('popup', 0.6, 1.4); if (B) M.shake(4, 6);
        this.wwLink = null;
      }
      if (t >= m.frames) { this.setState(this.grounded ? 'idle' : 'helpless'); return true; }
      return false;
    }
    if (n === 'downB') { this.vx *= 0.7; if (!this.grounded) this.vy = Math.min(this.vy, 1); return false; }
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
      draw: (g, q) => { globeAt(g, q.x, q.y, rr, q.t); g.fillStyle(C.mid, 0.3); g.fillCircle(q.x - q.vx * 2, q.y, rr * 0.7); },
      onKill: (q) => me.wwSparks(q.x, q.y, Math.round(rr)) });
    const big = fire(0, r, hit, k >= 0.99);
    big.hitId = 'wwblast' + this.slot + ':' + this.attackId;
    if (B) for (let i = 1; i <= this.wwS().broad.extra; i++) for (const s of [-1, 1]) {
      const q = fire(s * i * 0.9, S.r, S.hit, false); q.hitId = 'wwbx' + this.slot + ':' + this.attackId + ':' + i + s;
    }
    sfx('laser', 0.4 + 0.3 * k, 1.4 - 0.5 * k); if (k > 0.8) M.shake(3, 5);
  }

  /** WEB SHOT: one net, `deg` up/down off straight ahead (`i` = its number, for its own hit id). Catches the first foe
   *  it touches (not one stuck in the last `immune` frames). */
  wwWeb(m, deg, i) {
    const F = this.facing, M = this.match, q0 = (deg * Math.PI) / 180, me = this;
    const s = spawnShot(M, this, { name: 'WEB SHOT', x: this.x + F * 20, y: this.y - 32, vx: F * m.speed * Math.cos(q0), vy: m.speed * Math.sin(q0), life: m.life, w: m.size, h: m.size, hit: m.hit,
      step: (q) => { q.vx *= 0.985; q.vy *= 0.985; return true; },
      draw: (g, q) => webNet(g, q.x, q.y, m.size * Math.min(1, 0.4 + q.t / 8), 0.95, q.t * 0.05 * F) });
    s.hitId = 'wwweb' + this.slot + ':' + this.attackId + ':' + i;
    s.wwWeb = m;
  }

  /** A little burst of pixels in his colours at (x, y). */
  wwSparks(x, y, n) {
    const P = this.match.particles; if (!P) return;
    for (let i = 0; i < n; i++) P.push({ x, y, vx: (Math.random() - 0.5) * 4, vy: (Math.random() - 0.5) * 4 - 0.6, life: 14 + Math.random() * 10, color: [C.mid, C.light, C.white, C.green][i % 4], grav: 0.06, size: 2 });
  }

  // ------------------------------------------------------------------ hooks
  /** Every frame: SIGNAL fading when idle, the stuck foes' webs ageing, air limits reset, sound bytes on a taunt. */
  webTick() {
    const S = this.wwS().signal;
    if (this.grounded) this.wwWebUsed = false;
    if (this.wwHid > 0) this.wwHid--;
    if (this.state === 'respawn') { this.wwLink = null; this.wwHid = 0; }
    if (!this.wwBroad && (this.wwSig || 0) > 0 && this.age - (this.wwSigAt || 0) > S.idleAfter) this.wwSig = Math.max(0, this.wwSig - S.decay);
    if (this.state === 'taunt' && this.t === 2) this.webByte('taunt');
    if (this.state === 'attack' && this.moveName !== 'upb') this.wwLink = null;
  }
  /** A hit landed: SIGNAL up; a WEB SHOT sticks them (and marks them so they can't be stuck again straight away). */
  webLanded(o, hb) {
    const S = this.wwS().signal;
    this.wwAddSig(hb && hb.projectile ? S.perShot : S.perHit);
    const W = hb && hb.projectile && hb.projectile.wwWeb;
    if (W && o) {
      if (o.wwImmune && this.age < o.wwImmune) { o.hitstun = Math.min(o.hitstun || 0, 6); return; }
      o.wwStuck = { at: this.match.frame, len: W.hit.stun }; o.wwImmune = this.age + W.immune;
      if (!this.match.demo) this.match.popText(o, 'STUCK!', '#d8c6ff');
    }
  }
  /** FIREWALL's swat hits as hard as `webCounter` worked out (null: everything else as normal). */
  webBonus() {
    if (this.state !== 'attack' || this.moveName !== 'swat' || !this.wwSwat) return null;
    return { dmg: this.wwSwat.dmg / this.def.moves.swat.hits[0].dmg, kb: 1 };
  }
  /** He was hurt: a big one plays his `hurt` sound byte. */
  webHurt(dmg) { if (dmg >= (this.def.bigHit || 12)) this.webByte('hurt'); }
  /** He KO'd someone (or was KO'd). */
  webKO(victim) { if (victim !== this) this.webByte('ko'); }

  /** FIREWALL caught a hit (from counterHit): BLOCKED - no damage. A projectile is sent back as his own (faster);
   *  someone up close gets the window swatted into them (move `swat`, harder with BROADBAND). */
  webCounter(hb) {
    const M = this.match, D = this.def.moves.downB, src = hb.owner, B = this.wwBoosted === 'downB';
    const tx = hb.projectile ? hb.projectile.x : src ? src.x : this.x;
    this.facing = Math.sign(tx - this.x) || this.facing;
    if (!M.demo) M.popText(this, 'BLOCKED!', '#7aff9a');
    sfx('shield', 0.8, 1.6); sfx('popup', 0.6, 0.8); M.shake(4, 4);
    this.wwBlocked = { at: this.age }; this.invincible = Math.max(this.invincible, 10);
    if (hb.projectile) {                                                                     // sent back: a globe of his own, the way it came
      const p = hb.projectile, h = hb.h || { dmg: 6, angle: 30, base: 3, growth: 3 }, sp = Math.max(5, Math.abs(p.vx || 0) * D.sendBack), F = this.facing;
      const back = spawnShot(M, this, { name: 'FIREWALL', x: this.x + F * 22, y: this.y - 32, vx: F * sp, vy: 0, life: 70, w: 18, h: 18,
        hit: { ...h, dmg: Math.round((h.dmg || 6) * D.sendBack), stun: 0 }, draw: (g, q) => globeAt(g, q.x, q.y, 8, q.t) });
      back.hitId = 'wwrefl' + this.slot + ':' + M.frame;
      return;
    }
    const inDmg = (hb.h && hb.h.dmg) || 6, mult = B ? this.wwS().broad.mult : 1;
    const base = this.def.moves.swat.hits[0];
    this.wwSwat = { ...base, dmg: Math.round(Math.max(D.minDmg, inDmg * D.mult) * mult) };
    if (src && src !== this && !hb.projectile) { src.hitstop = Math.max(src.hitstop || 0, 16); }
    this.startAttack('swat'); this.hitstop = 6;
  }

  // ------------------------------------------------------------------ drawing
  /** Everything round him: the BLAST loading over his hands, the cursor and the link line, the FIREWALL window,
   *  BROADBAND's glow, and the webs on whoever he's stuck. */
  drawWeb(g, spr) {
    const t = this.age, M = this.match, F = this.facing, n = this.state === 'attack' ? this.moveName : null, m = this.move;
    for (const o of M.fighters) {                                                            // the web on anyone stuck
      if (!o.wwStuck) continue;
      const k = (M.frame - o.wwStuck.at) / o.wwStuck.len;
      if (k >= 1 || !o.alive || o.state === 'respawn') { o.wwStuck = null; continue; }
      const c = o.center ? o.center() : { x: o.x, y: o.y - 26 };
      webNet(g, c.x, c.y, 46, 0.9 * (1 - k * k), 0);
    }
    if (spr && this.wwHid > 0) spr.setAlpha(0);
    if (this.state === 'respawn' || !this.alive) return;
    const c = this.center ? this.center() : { x: this.x, y: this.y - 26 };
    if (this.wwBroad) {                                                                      // BROADBAND: a soft green pulse and three rising arcs
      const p = 0.5 + 0.5 * Math.sin(t * 0.25);
      g.fillStyle(C.green, 0.08 + 0.06 * p); g.fillCircle(c.x, c.y, 28 + 3 * p);
      g.lineStyle(1, C.green, 0.6); for (let i = 0; i < 3; i++) g.beginPath(), g.arc(c.x, this.y - 62, 4 + i * 4, Math.PI * 1.2, Math.PI * 1.8), g.strokePath(); g.lineStyle(0);
    }
    if (n === 'neutralB' && this.t <= m.fireAt) {                                            // INTERNET BLAST gathering / LOADING
      const k = this.wwBoosted === 'neutralB' ? 1 : (this.wwCh || 0) / m.maxCharge, x = this.x + F * 18, y = this.y - 30;
      globeAt(g, x, y, 4 + 9 * k, t, Math.min(1, this.t / 6));
      if (this.t >= m.chargeAt - 1) {
        g.fillStyle(C.ink, 0.9); g.fillRect(x - 14, y - 26, 28, 6); g.fillStyle(C.dark, 1); g.fillRect(x - 13, y - 25, 26, 4);
        g.fillStyle(k >= 1 ? C.green : C.mid, 1); g.fillRect(x - 13, y - 25, Math.round(26 * k), 4);
      }
    }
    if (n === 'upb' && this.wwLink) {                                                        // HYPERLINK: the cursor and the link
      const L = this.wwLink, click = this.t >= m.goAt - 2 && this.t <= m.goAt + 2;
      g.lineStyle(1, C.light, 0.5); for (let i = 0; i < 10; i++) { const a = i / 10, b = (i + 0.5) / 10; g.lineBetween(L.from.x + (L.x - L.from.x) * a, L.from.y - 30 + (L.y - L.from.y) * a, L.from.x + (L.x - L.from.x) * b, L.from.y - 30 + (L.y - L.from.y) * b); } g.lineStyle(0);
      cursorAt(g, L.x, L.y - 30, 1.2, click);
    }
    if ((n === 'downB' && this.t <= (m.counterWin || [0, 30])[1] + 6) || (this.wwBlocked && this.age - this.wwBlocked.at < 10)) {   // FIREWALL: the window
      const a = n === 'downB' ? Math.min(1, this.t / 4) : 1 - (this.age - this.wwBlocked.at) / 10;
      const x = this.x + F * 22, y = this.y - 34;
      popWindow(g, x, y, 22, 40, this.wwBlocked && this.age - this.wwBlocked.at < 10 ? C.green : C.deep, a);
      g.lineStyle(1, C.mid, a * 0.8); g.strokeRect(x - 9, y - 4, 18, 18); g.lineStyle(0);
    }
  }

  /** His meter on the player plate: four Wi-Fi bars (SIGNAL), all lit green and blinking BROADBAND when full. */
  drawWebHud(g, x, y, frame) {
    const S = this.wwS().signal, bx = x + 66, by = y + 10, k = this.wwBroad ? 1 : (this.wwSig || 0) / S.max, lit = this.wwBroad ? 4 : Math.floor(k * 4 + 0.001);
    g.fillStyle(0x000000, 0.7); g.fillRect(bx - 2, by - 12, 30, 14);
    for (let i = 0; i < 4; i++) {
      const h = 3 + i * 3, on = i < lit;
      g.fillStyle(on ? (this.wwBroad ? (frame % 20 < 10 ? C.green : C.white) : C.light) : 0x3a2e5a, 1); g.fillRect(bx + i * 7, by - h, 5, h);
    }
    if (!this.wwBroad && lit < 4) { const part = k * 4 - lit; g.fillStyle(C.mid, 1); g.fillRect(bx + lit * 7, by - Math.round((3 + lit * 3) * part), 5, Math.round((3 + lit * 3) * part)); }
  }

  // ------------------------------------------------------------------ the Limit
  /** GO VIRAL (`type: 'viral'`): the sky turns to a web of links, pop-up windows rain on every foe, then a giant globe
   *  comes down on each. Ends after `frames`. */
  viralLimit(L) {
    const t = this.t, M = this.match, me = this;
    if (t === 1 || !this.wwUlt) { this.wwUlt = { globes: [] }; this.webByte('limit'); sfx('dialup', 0.6, 1); }
    const U = this.wwUlt; this.invincible = Math.max(this.invincible, 2); this.vx = 0; this.vy = this.grounded ? 0 : Math.max(-1, this.vy - 0.2);
    this.wwDrawViral(L, U);
    if (t >= L.rainFrom && t <= L.rainTo && (t - L.rainFrom) % L.rainEvery === 0) {
      for (const o of foesOf(this)) {
        const tx = o.x + (Math.random() - 0.5) * L.spread * 2, word = POP_TEXT[Math.floor(Math.random() * POP_TEXT.length)];
        const s = spawnShot(M, this, { name: 'POP-UP', x: tx, y: o.y - 260, vx: 0, vy: 7.5, life: 60, w: 22, h: 16, hit: L.popup, solid: true,
          draw: (g, q) => { popWindow(g, q.x, q.y, 22, 16, [C.deep, 0xff4a8a, 0x3a8aff, C.green][Math.floor(q.x) & 3]); },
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
    if (t >= L.frames) { this.wwUlt = null; if (this.showSky) this.showSky.clear(); if (this.wwUltG) this.wwUltG.clear(); this.invincible = 20; this.setState(this.grounded ? 'idle' : 'air'); }
  }

  /** GO VIRAL's look: the sky darkens to purple with a grid of links and loading text, the falling globes. */
  wwDrawViral(L, U) {
    const t = this.t, sky = skyLayer(this), M = this.match;
    const dark = Math.min(1, t / 20) * (t > L.frames - 14 ? (L.frames - t) / 14 : 1);
    sky.clear(); sky.fillStyle(0x0e0428, 0.75 * dark); sky.fillRect(0, 0, 640, 360);
    sky.lineStyle(1, C.deep, 0.5 * dark);
    for (let x = (t * 2) % 40; x < 640; x += 40) sky.lineBetween(x, 0, x, 360);
    for (let y = (t) % 40; y < 360; y += 40) sky.lineBetween(0, y, 640, y);
    sky.lineStyle(0);
    for (let i = 0; i < 16; i++) { const x = (i * 131 + t * (1 + (i % 3))) % 680 - 20, y = (i * 71) % 300 + 20; sky.fillStyle(C.light, 0.25 * dark); sky.fillRect(x, y, 2, 2); }
    if (!this.wwUltG || !this.wwUltG.scene) { this.wwUltG = M.add.graphics().setDepth(30); if (M.addWorld) M.addWorld(this.wwUltG); }
    const g = this.wwUltG; g.clear();
    for (const p of U.globes) {                                                              // the giant globe coming down
      const k = Math.min(1, (t - (L.globeAt - 20)) / 20);
      if (t < L.globeAt) { g.fillStyle(C.mid, 0.15 + 0.2 * k); g.fillRect(p.x - 30, p.y - 400, 60, 400); globeAt(g, p.x, p.y - 26 - 320 * (1 - k * k), 26, t); }
      else if (t < L.globeAt + 18) { const q = (t - L.globeAt) / 18; g.lineStyle(4 * (1 - q) + 1, C.light, 1 - q); g.strokeCircle(p.x, p.y - 26, 20 + 80 * q); g.lineStyle(0); g.fillStyle(C.white, 0.5 * (1 - q)); g.fillCircle(p.x, p.y - 26, 40 * (1 - q)); }
    }
  }
}

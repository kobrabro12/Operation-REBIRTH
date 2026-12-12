// WIPERWARE's VIRUSES AND GLITCHES (copied onto WiperwareBossStage at the bottom of wiperwareBossStage.js, like the
// cinema; a name used twice throws on load). Four attacks that go after the player's machine, not just their fighter:
// - INSTALL (`install`): the orb fires a slow homing download at every fighter. Touch one (unshielded) and you're
//   INFECTED: an install bar fills over your head - HOLD SHIELD to quarantine it (the bar drains). If it reaches 100%
//   its payload runs (`PAYLOAD`): REVERSE.DLL (left and right swap - Fighter `reversed`), LAG.SYS (half speed and you
//   stutter), TROJAN.BAT (it blows up on you), ADWARE.EXE (pop-up windows rain on you). Hit a download to delete it.
// - RANSOMWARE (`ransom`): a padlock reticle hunts you, locks, snaps shut - caught = ENCRYPTED (held in a padlock
//   cage, `seized`): MASH to crack the password before the timer runs out, or his fist collects the ransom.
// - FREE GIFTS (`gift`): presents fall onto the board with tempting names. One is real (heals), the rest are TROJANS
//   (blow up and infect you). Only tell: a trojan's label flickers a skull now and then. Hitting a gift deletes it -
//   whatever it was. Left alone too long, the trojans go off.
// - DISPLAY DRIVER FAILURE (`glitch`): he glitches YOUR SCREEN (the screen layer and the cameras) while another
//   attack runs under it: TEAR (the picture tears, red / cyan copies of every fighter jitter about - one looks just like
//   you), DEAD PIXELS (black dead cells spread across the screen) or, from phase 2, SCREEN FLIP (the whole picture
//   turns upside down).
import { FONT, VIEW_W, VIEW_H } from '../config.js';
import { sfx } from '../audio/sfx.js';

// INSTALL: warn = frames before the downloads fly, v = their speed, turn = how hard they home in, life = frames
// before one fizzles, r = its size, time = frames to install, clean = how fast shielding drains it (x a frame)
const INSTALL = { warn: 44, v: 2.7, turn: 0.055, life: 250, r: 13, time: 210, clean: 3, kinds: ['reverse', 'lag', 'trojan', 'adware'] };
// what each virus does when it finishes installing (frames = how long it lasts)
const PAYLOAD = {
  reverse: { name: 'REVERSE.DLL', c: 0x30e0ff, css: '#30e0ff', text: 'CONTROLS REVERSED!', frames: 300 },
  lag: { name: 'LAG.SYS', c: 0xffd040, css: '#ffd040', text: 'LAG SPIKE!', frames: 300, every: 22, stall: 6 },
  trojan: { name: 'TROJAN.BAT', c: 0xff3a3a, css: '#ff5a5a', text: 'TROJAN!', hit: [16, [80, 6.2, 1.0]] },
  adware: { name: 'ADWARE.EXE', c: 0xff7ad0, css: '#ff7ad0', text: 'ADWARE!', n: 4 },
};
// RANSOMWARE: aim = frames the reticle hunts, lock = the last frames it stops moving (your chance to get out),
// r = its reach, hold = frames you have to crack it, cracks = presses needed, hit = the ransom (his fist)
const RANSOM = { aim: 78, lock: 20, r: 46, hold: 170, cracks: 9, hit: [14, [80, 6.4, 0.9]] };
// FREE GIFTS: how many by phase, fall speed, frames they lie there, heal (%), size, a trojan's blast and reach,
// how often a trojan's label flickers its skull
const GIFT = { n: [2, 3, 3], fall: 4, life: 480, heal: 12, r: 16, hit: [13, [70, 6, 0.85]], blast: 56, tell: 52, names: ['FREE_RAM.EXE', 'HEALTH+.EXE', 'NOT_A_VIRUS.EXE', 'BONUS_LIFE.ZIP', 'GIFT.EXE'] };
// DISPLAY DRIVER FAILURE: frames each version lasts; turn = frames to flip the screen over
const GLITCH = { tear: 280, dead: 300, flip: 300, turn: 26, cell: 32 };

const lerp = (a, b, k) => a + (b - a) * k;

/** WIPERWARE's virus and screen-glitch attacks (mixed into WiperwareBossStage). */
export class WiperVirus {
  // ------------------------------------------------------------------ setup
  /** The virus layers (makeBoss): the screen-glitch layer over the arena, the jittering fighter copies, label texts. */
  makeVirusUI(match) {
    this.packets = this.packets || []; this.infections = []; this.gifts = []; this.locks = []; this.glitch = null; this.said = new Set();
    this.camRot = 0; this.camRotT = 0;
    this.scrG = match.add.graphics().setDepth(29); match.addUI(this.scrG);
    this.vG = match.add.graphics(); match.addWorld(this.vG);
    this.ghostIm = [];
    for (let i = 0; i < 8; i++) { const im = match.add.image(0, 0, '__WHITE').setVisible(false); match.addWorld(im); this.ghostIm.push(im); }
    this.tags = []; this.tagN = 0;
    this.ransomHolder = { holdsSeized: (f) => this.locks.some((L) => L.f === f) };   // (an ENCRYPTED fighter's st_seized asks this)
  }
  /** He says a line once per fight (the first time an attack comes out). */
  quip(key, text, life = 40) { if (this.said && !this.said.has(key) && this.say) { this.said.add(key); this.say(text, life); } }
  /** Whether a fighter can be got at right now. */
  fair(f) { return f.alive && f.state !== 'respawn' && f.state !== 'seized' && f.state !== 'dying' && !(f.invincible > 0) && !(f.isIntangible && f.isIntangible()); }

  // ------------------------------------------------------------------ INSTALL
  /** INSTALL: the orb rises over the board and fires a homing download at every fighter (starts it). */
  start_install(match, a) {
    this.orb.tx = 0; this.orb.ty = -300; this.orb.k = 0.06; a.fired = false;
    this.setFace('smug', 180); sfx('dialup', 0.35, 1.6);
    this.quip('install', 'FREE DOWNLOAD. NO NEED TO THANK ME.');
  }
  /** One frame of INSTALL: returns true when it's over. */
  atk_install(match, a) {
    const O = this.orb; O.glow = 1;
    if (!a.fired && a.t >= this.sp(INSTALL.warn)) {
      a.fired = true;
      const L = match.fighters.filter((f) => f.alive && f.state !== 'respawn').slice(0, 4), n = this.ph === 3 ? 2 : 1;
      L.forEach((f, i) => { for (let j = 0; j < n; j++) { const q = -Math.PI / 2 + (i - (L.length - 1) / 2) * 0.7 + j * 0.5; this.packets.push({ x: O.x, y: O.y, vx: Math.cos(q) * INSTALL.v, vy: Math.sin(q) * INSTALL.v, f, life: INSTALL.life + j * 40, t: 0, kind: this.pickVirus(f) }); } });
      sfx('ding', 0.6, 1.4); sfx('laser', 0.4, 1.8);
    }
    if (a.fired && a.t > this.sp(INSTALL.warn) + 40) { O.tx = null; return true; }
    return false;
  }
  /** Which virus a download carries (never the one that fighter just had). */
  pickVirus(f) { const K = INSTALL.kinds.filter((k) => k !== f.lastVirus); return K[Math.floor(Math.random() * K.length)]; }
  /** A fighter is INFECTED: the install starts over their head (one virus each at a time). */
  infect(match, f, kind) {
    if (this.infections.some((I) => I.f === f)) return false;
    f.lastVirus = kind;
    this.infections.push({ f, kind, t: 0, st: 'install', n: INSTALL.time });
    match.popText(f, 'INFECTED! HOLD SHIELD TO QUARANTINE', PAYLOAD[kind].css);
    sfx('glitch', 0.8, 1.2); sfx('popup', 0.7, 0.8);
    return true;
  }
  /** A virus finished installing: its payload runs on the fighter. */
  payload(match, I, out) {
    const f = I.f, P = PAYLOAD[I.kind];
    match.popText(f, P.text, P.css); sfx('glitch', 1, 0.6); this.setFace('laughing', 80);
    I.st = 'run'; I.t = 0;
    if (I.kind === 'reverse') f.reversed = P.frames;
    if (I.kind === 'trojan') {
      if (out) out.push(this.bhit(this.nid('troj'), f.x - 40, f.y - 70, f.x + 40, f.y + 10, ...P.hit, { radial: true }));
      this.impact(match, f.x, f.y - 20); match.shake(8, 10); sfx('bighit', 1, 0.6); I.done = true;
    }
    if (I.kind === 'adware') {
      for (let i = 0; i < P.n; i++) this.wins.push({ x: Math.max(-this.half + 40, Math.min(this.half - 40, f.x + (i - (P.n - 1) / 2) * 70)), y: -420, st: 'warn', t: -i * 10, id: this.nid('ad'), text: 'BUY' });
      I.done = true;
    }
  }

  // ------------------------------------------------------------------ RANSOMWARE
  /** RANSOMWARE: a padlock reticle hunts one fighter, stops, then snaps shut on whoever's inside (starts it). */
  start_ransom(match, a) {
    a.f = this.victim(match); a.x = a.f ? a.f.x : 0; a.y = a.f ? a.f.y - 24 : -30; a.ph = 'aim'; a.caught = 0;
    this.setFace('scanning', 200); sfx('servo', 0.7, 1.3);
    this.quip('ransom', 'YOUR FILES ARE VERY IMPORTANT TO YOU. I KNOW.');
  }
  /** One frame of RANSOMWARE: returns true when it's over. */
  atk_ransom(match, a, out) {
    const AIM = this.sp(RANSOM.aim);
    if (a.ph === 'aim') {
      if (a.t < AIM - RANSOM.lock && a.f && a.f.alive) { a.x = lerp(a.x, a.f.x, 0.16); a.y = lerp(a.y, a.f.y - 24, 0.16); }
      if (a.t === AIM - RANSOM.lock) sfx('clocktick', 0.8, 1.6);
      this.marks.push({ kind: 'lock', x: a.x, y: a.y, k: a.t / AIM });
      if (a.t >= AIM) {
        a.ph = 'snap'; a.t0 = a.t; sfx('clang', 1, 1.3); match.shake(4, 4);
        for (const f of match.fighters) if (this.fair(f) && Math.hypot(f.x - a.x, f.y - 24 - a.y) < RANSOM.r) { this.encrypt(match, f); a.caught++; }
        if (!a.caught) { match.popText({ x: a.x, y: a.y - 30 }, 'ACCESS DENIED', '#ffffff'); this.setFace('furious', 60); this.voice('mistake'); }
      }
      return false;
    }
    if (a.ph === 'snap') this.marks.push({ kind: 'lock', x: a.x, y: a.y, k: 1, shut: true });
    return a.t - a.t0 > 20 && !this.locks.length;
  }
  /** A fighter is ENCRYPTED: held in a padlock cage; a hand closes in as a fist. */
  encrypt(match, f) {
    f.stopChargeSound && f.stopChargeSound();
    f.setState('seized'); f.seizedBy = this.ransomHolder; f.vx = f.vy = 0;
    const h = this.handFor(f.x), s = f.x < 0 ? -1 : 1;
    this.aimHand(h, f.x + s * 90, f.y - 70, Math.atan2(30, -s * 90), 'fist', 0.1);
    this.locks.push({ f, x: f.x, y: f.y, t: 0, cracks: 0, h, s });
    match.popText(f, 'ENCRYPTED! MASH TO CRACK IT', '#ffd040'); sfx('popup', 1, 0.6);
    this.setFace('laughing', 120);
  }
  /** Lets an ENCRYPTED fighter go (cracked, paid, or the fight moved on). */
  unlock(L) {
    const f = L.f; L.done = true;
    if (f.seizedBy === this.ransomHolder) { f.seizedBy = null; if (f.state === 'seized') f.setState('air'); }
    if (L.h) this.freeHand(L.h);
  }

  // ------------------------------------------------------------------ FREE GIFTS
  /** FREE GIFTS: presents drop onto the board, one real, the rest trojans (starts it). */
  start_gift(match, a) {
    const n = GIFT.n[this.ph - 1], real = Math.floor(Math.random() * n), span = this.half - 50;
    for (let i = 0; i < n; i++) {
      const x = -span + (i + 0.5) * (span * 2 / n) + (Math.random() - 0.5) * 50;
      this.gifts.push({ x, y: -420, st: 'warn', t: -i * 14, real: i === real, name: GIFT.names[Math.floor(Math.random() * GIFT.names.length)], ph: Math.floor(Math.random() * GIFT.tell) });
    }
    this.setFace('smug', 200); sfx('ding', 0.8, 1.2);
    this.quip('gift', 'A GIFT. FOR MY FAVOURITE USER. GO ON. OPEN IT.', 50);
  }
  /** One frame of FREE GIFTS: over once they've landed (they stay after it). */
  atk_gift(match, a) { return a.t > 130; }
  /** A gift is opened by walking into it: the real one heals, a trojan blows up and infects. */
  openGift(match, G, f, out) {
    G.dead = true;
    if (G.real) {
      if (match.mode === 'stamina') f.hp = Math.min(f.maxHp, f.hp + GIFT.heal); else f.percent = Math.max(0, f.percent - GIFT.heal);
      match.popText(f, 'IT WAS REAL! -' + GIFT.heal + '%', '#7dffc4'); sfx('item', 1, 1); sfx('ding', 0.8, 1.6);
      for (let i = 0; i < 14; i++) match.particles.push({ x: G.x, y: -14, vx: (Math.random() - 0.5) * 4, vy: -2 - Math.random() * 3, life: 40, color: [0x7dffc4, 0xffffff][i % 2], size: 3, grav: 0.1 });
      this.setFace('furious', 60);
    } else this.blowGift(match, G, out, f);
  }
  /** A trojan gift goes off (opened, or left too long): a blast and, if someone opened it, a virus. */
  blowGift(match, G, out, f = null) {
    G.dead = true;
    if (out) out.push(this.bhit(this.nid('gift'), G.x - GIFT.blast, -GIFT.blast - 20, G.x + GIFT.blast, 6, ...GIFT.hit, { radial: true }));
    this.impact(match, G.x, 0); match.shake(7, 8); sfx('bighit', 0.9, 0.7); sfx('glitch', 0.7, 0.8);
    match.popText({ x: G.x, y: -60 }, 'IT WAS A TROJAN!', '#ff5a5a');
    if (f) this.infect(match, f, this.pickVirus(f));
    this.setFace('laughing', 90);
  }

  // ------------------------------------------------------------------ DISPLAY DRIVER FAILURE
  /** DISPLAY DRIVER FAILURE: he glitches the screen itself (tear / dead pixels / flip), with an attack under it (starts it). */
  start_glitch(match, a) {
    const kinds = this.ph >= 2 ? ['tear', 'dead', 'flip'] : ['tear', 'dead'], K = kinds.filter((k) => k !== this.lastGlitch);
    const kind = K[Math.floor(Math.random() * K.length)]; this.lastGlitch = kind;
    this.glitch = { kind, t: 0, n: GLITCH[kind], cells: new Set(), seeds: [] };
    a.k = 0; a.kind = kind;
    this.setFace('corrupted', GLITCH[kind]); this.play('slump', { hold: true }); sfx('glitch', 1, 0.5); sfx('buzz', 0.6, 0.7); match.shake(6, 8);
    this.quip('glitch', 'DISPLAY DRIVER HAS STOPPED RESPONDING. ...OOPS.');
    if (kind === 'flip') { this.camRotT = Math.PI; match.popText({ x: 0, y: -160 }, 'SCREEN ROTATED 180', '#ffffff'); }
    if (kind === 'dead') for (let i = 0; i < 5; i++) this.glitch.seeds.push([Math.floor(Math.random() * VIEW_W / GLITCH.cell), Math.floor(Math.random() * VIEW_H / GLITCH.cell)]);
  }
  /** One frame of DISPLAY DRIVER FAILURE: the attack running under the glitch; returns true when it's over. */
  atk_glitch(match, a) {
    const G = this.glitch; if (!G) return true;
    if (a.t === 30) this.play('slump', { rev: true });
    if (a.kind === 'tear' && a.k < 3 && a.t >= 60 + a.k * this.sp(70)) {          // ping volleys from the orb through the tear
      const f = this.victim(match), O = this.orb, tx = f ? f.x : 0, ty = f ? f.y - 24 : -30, dx = tx - O.x, dy = ty - O.y, d = Math.hypot(dx, dy) || 1;
      for (let i = 0; i < 5; i++) this.shots.push({ kind: 'link', x: O.x, y: O.y, ux: dx / d, uy: dy / d, v: 6.5, s: 0, delay: i * 4, ph: i * 0.9, id: this.nid('gping'), hit: [6, [50, 4, 0.5]], r: 8 });
      sfx('laser', 0.6, 1.3); a.k++;
    }
    if (a.kind === 'dead' && a.k < 2 && a.t >= 50 + a.k * this.sp(110)) {         // pop-ups falling where you can't see
      for (let i = 0; i < 4; i++) this.wins.push({ x: (Math.random() * 2 - 1) * (this.half - 50), y: -420, st: 'warn', t: -i * 12, id: this.nid('gpop'), text: '???' });
      sfx('popup', 0.8, 0.9); a.k++;
    }
    if (a.kind === 'flip' && a.k < 3 && a.t >= GLITCH.turn + 30 + a.k * this.sp(76)) {   // scan lines while it's upside down
      const lo = a.k % 2 === 0;
      this.bands.push({ y1: lo ? -44 : -150, y2: lo ? 2 : -98, t: 0, warn: this.sp(48), live: 20, id: this.nid('gscan'), hit: [10, [60, 5.4, 0.7]] });
      sfx('laser', 0.5, 0.8); a.k++;
    }
    return !this.glitch;
  }

  // ------------------------------------------------------------------ every frame
  /** Moves every virus thing a frame (out = this frame's hitboxes, null = harmless now). */
  stepVirus(match, out) {
    if (!this.infections) return;
    const over = !out || match.over;
    // the downloads: home in, infect on touch (a shield blocks), fizzle out
    for (const p of this.packets) {
      p.t++;
      if (over) { p.dead = true; continue; }
      let f = p.f;
      if (!f || !f.alive || f.state === 'respawn') { f = p.f = this.victim(match); }
      if (f) {
        const want = Math.atan2(f.y - 24 - p.y, f.x - p.x), cur = Math.atan2(p.vy, p.vx);
        let d = want - cur; d = Math.atan2(Math.sin(d), Math.cos(d));
        const q = cur + Math.max(-INSTALL.turn, Math.min(INSTALL.turn, d)), v = INSTALL.v * (this.ph === 3 ? 1.2 : 1);
        p.vx = Math.cos(q) * v; p.vy = Math.sin(q) * v;
      }
      p.x += p.vx; p.y += p.vy;
      if (p.t > p.life) { p.dead = true; match.puff && match.puff(p.x, p.y, 0xff3a3a, 6); continue; }
      for (const g of match.fighters) {
        if (!g.alive || g.state === 'respawn' || Math.abs(g.x - p.x) > 18 || Math.abs(g.y - 24 - p.y) > 30) continue;
        if (g.state === 'shield') { p.dead = true; match.popText(g, 'BLOCKED', '#ffffff'); sfx('shield', 0.8, 1.3); break; }
        if (this.fair(g)) { p.dead = true; this.infect(match, g, p.kind); break; }
      }
    }
    this.packets = this.packets.filter((p) => !p.dead);
    // the infections: install (shield drains it), then the payload
    for (const I of this.infections) {
      const f = I.f;
      if (over || !f.alive || f.state === 'respawn') { f.reversed = 0; I.done = true; continue; }
      I.t++;
      if (I.st === 'install') {
        if (f.state === 'shield') { I.t -= 1 + INSTALL.clean; if (I.t % 10 === 0) sfx('menu', 0.3, 2); }
        if (I.t <= 0) { I.done = true; match.popText(f, 'QUARANTINED!', '#7dffc4'); this.voice('mistake'); sfx('select', 0.8, 1.2); this.setFace('furious', 50); }
        else if (I.t >= I.n) this.payload(match, I, out);
        continue;
      }
      const P = PAYLOAD[I.kind];
      if (I.kind === 'lag') { f.slow = Math.max(f.slow, 2); if (I.t % P.every === 0) { f.hitstop = Math.max(f.hitstop, P.stall); sfx('buzz', 0.25, 1.6); } }
      if (I.t >= (P.frames || 0)) I.done = true;
    }
    this.infections = this.infections.filter((I) => !I.done);
    // ENCRYPTED fighters: held; mash to crack; time's up = the fist collects
    for (const L of this.locks) {
      const f = L.f;
      if (over || !f.alive || f.state !== 'seized') { this.unlock(L); continue; }
      L.t++; f.x = L.x; f.y = L.y; f.vx = f.vy = 0;
      const c = f.ctrl;
      if (c) { let n = 0; for (const b of ['jump', 'attack', 'special', 'shield', 'grab']) if (c.pressed(b)) n++; if (c.tappedSide() || c.tappedDown()) n++; if (n) { L.cracks += n; L.shake = 4; sfx('menu', 0.4, 1.2 + L.cracks * 0.08); } }
      if (L.shake) L.shake--;
      if (L.cracks >= RANSOM.cracks) { this.unlock(L); match.popText(f, 'DECRYPTED!', '#7dffc4'); this.voice('mistake'); sfx('select', 1, 1.1); sfx('glass', 0.6, 1.4); f.invincible = Math.max(f.invincible || 0, 30); this.setFace('furious', 60); continue; }
      if (L.t >= this.sp(RANSOM.hold)) {
        this.unlock(L);
        L.h.tx = f.x; L.h.ty = f.y - 30; L.h.k = 0.6;
        if (out) out.push(this.bhit(this.nid('ransom'), f.x - 30, f.y - 60, f.x + 30, f.y + 4, ...RANSOM.hit, { dirX: -L.s, radial: true }));
        match.popText(f, 'RANSOM PAID', '#ff5a5a'); sfx('bighit', 1, 0.7); sfx('ding', 0.7, 0.8); match.shake(8, 8); this.impact(match, f.x, f.y - 20);
      }
    }
    this.locks = this.locks.filter((L) => !L.done);
    // the gifts: fall, lie on the board, open when walked into, delete when hit, trojans go off when left
    for (const G of this.gifts) {
      G.t++;
      if (over) { G.dead = true; continue; }
      if (G.st === 'warn') { if (G.t >= 30) G.st = 'fall'; continue; }
      if (G.st === 'fall') {
        G.y += GIFT.fall;
        const under = this.floorObj.some((P) => G.x > P.x1 && G.x < P.x2);
        if (G.y >= 0 && under) { G.y = 0; G.st = 'lie'; G.t = 0; sfx('land', 0.6, 1.2); }
        if (G.y > 300) G.dead = true;
        continue;
      }
      if (!this.floorObj.some((P) => G.x > P.x1 && G.x < P.x2)) { G.st = 'fall'; continue; }   // (its sector was deleted under it)
      for (const f of match.fighters) if (this.fair(f) && Math.abs(f.x - G.x) < GIFT.r + 8 && f.y > -40 && f.y < 8) { this.openGift(match, G, f, out); break; }
      if (!G.dead && G.t >= GIFT.life) { if (G.real) { G.dead = true; match.popText({ x: G.x, y: -40 }, 'EXPIRED', '#aaaaaa'); } else this.blowGift(match, G, out); }
    }
    this.gifts = this.gifts.filter((G) => !G.dead);
    // the glitch: counts down; the screen turns back
    const G = this.glitch;
    if (G) {
      G.t++;
      if (G.kind === 'dead' && G.t < G.n - 50 && G.t % 4 === 0) {              // dead cells spread out from the seeds
        const cols = Math.ceil(VIEW_W / GLITCH.cell), rows = Math.ceil(VIEW_H / GLITCH.cell);
        for (const s of G.seeds) { const [cx, cy] = s; G.cells.add(cx + ',' + cy); if (Math.random() < 0.55) { s[0] = Math.max(0, Math.min(cols - 1, cx + Math.floor(Math.random() * 3) - 1)); s[1] = Math.max(0, Math.min(rows - 1, cy + Math.floor(Math.random() * 3) - 1)); } }
        if (G.t % 40 === 0 && G.seeds.length < 9) G.seeds.push([Math.floor(Math.random() * cols), Math.floor(Math.random() * rows)]);
      }
      if (G.kind === 'dead' && G.t >= G.n - 50) for (const k of [...G.cells].slice(0, 6)) G.cells.delete(k);   // repaired, a few cells a frame
      if (G.t % 45 === 0) sfx('glitch', 0.4, 0.6 + Math.random() * 0.8);
      if (G.kind === 'flip' && G.t === G.n - GLITCH.turn) this.camRotT = 0;
      if (G.t >= G.n || over || this.cut) this.endGlitch();
    }
    if (over) this.clearToxic(); else this.stepToxic(match, out);
  }
  /** The screen comes back: the glitch is gone and the cameras turn back upright. */
  endGlitch() { this.glitch = null; this.camRotT = 0; }
  /** Every virus thing gone (a cutscene, his death): downloads, infections, gifts, the glitch; encrypted fighters let go. */
  clearVirus() {
    if (!this.infections) return;
    for (const L of this.locks) this.unlock(L);
    for (const I of this.infections) I.f.reversed = 0;
    this.packets = []; this.infections = []; this.locks = []; this.gifts = []; this.endGlitch(); this.clearToxic();
  }
  /** Players' hits on his virus things: a download is deleted, a gift is deleted (real or not). */
  strikeVirus(match, hb) {
    if (!this.packets) return;
    this.strikeToxic(match, hb);
    for (const p of this.packets) if (!p.dead && hb.x1 < p.x + INSTALL.r && hb.x2 > p.x - INSTALL.r && hb.y1 < p.y + INSTALL.r && hb.y2 > p.y - INSTALL.r) { p.dead = true; match.popText({ x: p.x, y: p.y - 20 }, 'DOWNLOAD CANCELLED', '#ffffff'); sfx('menu', 0.6, 1.5); }
    for (const G of this.gifts) if (!G.dead && G.st === 'lie' && hb.x1 < G.x + GIFT.r && hb.x2 > G.x - GIFT.r && hb.y1 < G.y && hb.y2 > G.y - GIFT.r * 2) {
      G.dead = true; match.popText({ x: G.x, y: -50 }, G.real ? 'DELETED (IT WAS REAL...)' : 'VIRUS DELETED', G.real ? '#aaaaaa' : '#7dffc4'); sfx('glass', 0.6, 1.3);
      for (let i = 0; i < 10; i++) match.particles.push({ x: G.x, y: -14, vx: (Math.random() - 0.5) * 4, vy: -Math.random() * 3, life: 30, color: [0xd4d2ce, 0xd6161e][i % 2], size: 3, grav: 0.15 });
    }
  }

  // ------------------------------------------------------------------ drawing
  /** A label in the world this frame (texts are pooled and hidden when not used). */
  tag(text, x, y, color = '#ffffff', size = 6) {
    let T = this.tags[this.tagN];
    if (!T) { T = this.match.add.text(0, 0, '', { fontFamily: FONT, fontSize: size + 'px', color, stroke: '#0b0306', strokeThickness: 3 }).setOrigin(0.5); this.match.addWorld(T); this.tags.push(T); }
    this.tagN++;
    T.setVisible(true).setText(text).setColor(color).setFontSize(size).setPosition(x, y);
  }
  /** Every frame: downloads, install bars, padlocks, gifts in the world; the glitch on the screen layer and the cameras. */
  drawVirus(match) {
    if (!this.vG) return;
    const g = this.vG; g.clear(); this.tagN = 0; this.match = match;
    for (const p of this.packets) {                                     // a download: a file icon with a down arrow, trailing bits
      const P = PAYLOAD[p.kind];
      g.fillStyle(P.c, 0.25); g.fillCircle(p.x, p.y, 14 + Math.sin(this.t * 0.3) * 2);
      g.fillStyle(0xd4d2ce, 1); g.fillRect(p.x - 7, p.y - 9, 14, 18); g.fillStyle(0x0b0306, 1); g.fillTriangle(p.x + 2, p.y - 9, p.x + 7, p.y - 9, p.x + 7, p.y - 4);
      g.fillStyle(P.c, 1); g.fillRect(p.x - 1, p.y - 5, 3, 7); g.fillTriangle(p.x - 4, p.y + 1, p.x + 5, p.y + 1, p.x + 0.5, p.y + 6);
      for (let i = 1; i < 4; i++) { g.fillStyle(P.c, 0.5 - i * 0.12); g.fillRect(p.x - p.vx * i * 4 - 2, p.y - p.vy * i * 4 - 2, 4, 4); }
    }
    for (const I of this.infections) {                                  // an install bar (or the payload running) over their head
      const f = I.f, P = PAYLOAD[I.kind], x = f.x, y = f.y - 92;
      if (I.st === 'install') {
        const k = Math.max(0, Math.min(1, I.t / I.n)), shield = f.state === 'shield';
        g.fillStyle(0x1e1e24, 1); g.fillRect(x - 33, y - 13, 66, 24); g.fillStyle(0xd4d2ce, 1); g.fillRect(x - 32, y - 12, 64, 22);
        g.fillStyle(0xd6161e, 1); g.fillRect(x - 31, y - 11, 62, 6);
        g.fillStyle(0x141418, 1); g.fillRect(x - 28, y + 2, 56, 6); g.fillStyle(shield ? 0x7dffc4 : P.c, 1); g.fillRect(x - 27, y + 3, 54 * k, 4);
        this.tag(shield ? 'QUARANTINE...' : 'INSTALLING ' + P.name, x, y - 18, shield ? '#7dffc4' : P.css, 6);
        this.tag(Math.floor(k * 100) + '%', x, y - 2, '#141418', 6);
      } else {
        this.tag(P.name, x, y - 4 + Math.sin(this.t * 0.4) * 2, P.css, 6);
        if (I.kind === 'reverse') { g.lineStyle(2, P.c, 0.8); g.lineBetween(x - 22, y + 8, x + 22, y + 8); g.fillStyle(P.c, 0.8); g.fillTriangle(x - 26, y + 8, x - 20, y + 4, x - 20, y + 12); g.fillTriangle(x + 26, y + 8, x + 20, y + 4, x + 20, y + 12); }
        if (I.kind === 'lag' && Math.floor(this.t / 6) % 2) { g.lineStyle(2, P.c, 0.9); g.strokeCircle(x, y + 10, 7); g.lineBetween(x, y + 10, x + Math.cos(this.t * 0.4) * 6, y + 10 + Math.sin(this.t * 0.4) * 6); }
      }
    }
    for (const L of this.locks) {                                        // ENCRYPTED: a padlock cage, the timer, the password cracking
      const f = L.f, sx = L.shake ? (Math.random() - 0.5) * 4 : 0, x = L.x + sx, y = L.y, k = Math.min(1, L.t / this.sp(RANSOM.hold));
      g.fillStyle(0xffd040, 0.12); g.fillRect(x - 30, y - 74, 60, 78);
      g.lineStyle(3, 0xffd040, 0.9); g.strokeRect(x - 30, y - 74, 60, 78);
      for (let i = 1; i < 4; i++) { g.lineStyle(2, 0xffd040, 0.5); g.lineBetween(x - 30 + i * 15, y - 74, x - 30 + i * 15, y + 4); }
      g.lineStyle(4, 0xc8c8d0, 1); g.beginPath(); g.arc(x, y - 92, 11, Math.PI, 0); g.strokePath();
      g.fillStyle(0xffd040, 1); g.fillRect(x - 15, y - 94, 30, 22); g.fillStyle(0x0b0306, 1); g.fillCircle(x, y - 86, 3); g.fillRect(x - 1, y - 86, 3, 8);
      g.fillStyle(0x141418, 1); g.fillRect(x - 30, y + 8, 60, 5); g.fillStyle(0xff3a3a, 1); g.fillRect(x - 29, y + 9, 58 * (1 - k), 3);
      const pw = 'X7#Q9!K2@'.slice(0, RANSOM.cracks), n = Math.min(pw.length, L.cracks);
      this.tag(pw.slice(0, n) + '*'.repeat(pw.length - n), x, y + 22, '#ffd040', 7);
      this.tag(f.isCpu ? 'ENCRYPTED' : 'MASH!', x, y - 108, '#ffffff', 7);
    }
    for (const G of this.gifts) {                                        // the gifts: a shadow while they warn, a present, its name
      if (G.st === 'warn') { if (G.t > 0) { g.fillStyle(0xffd040, 0.25 + 0.2 * (Math.floor(this.t / 4) % 2)); g.fillRect(G.x - GIFT.r, -5, GIFT.r * 2, 5); } continue; }
      const x = G.x, y = G.y, r = GIFT.r, tell = !G.real && (this.t + G.ph) % GIFT.tell < 5, warn = !G.real && G.st === 'lie' && G.t > GIFT.life - 90 && Math.floor(this.t / 4) % 2;
      g.fillStyle(0x0b0306, 1); g.fillRect(x - r - 1, y - r * 2 - 1, r * 2 + 2, r * 2 + 2);
      g.fillStyle(warn ? 0xff3a3a : 0x2a7ad0, 1); g.fillRect(x - r, y - r * 2, r * 2, r * 2);
      g.fillStyle(0xffd040, 1); g.fillRect(x - 3, y - r * 2, 6, r * 2); g.fillRect(x - r, y - r - 3, r * 2, 6);
      g.fillCircle(x - 6, y - r * 2 - 4, 5); g.fillCircle(x + 6, y - r * 2 - 4, 5);
      if (tell) { g.fillStyle(0xffffff, 1); g.fillCircle(x, y - r - 2, 6); g.fillStyle(0x0b0306, 1); g.fillCircle(x - 2, y - r - 3, 1.5); g.fillCircle(x + 2, y - r - 3, 1.5); }
      if (G.st === 'lie') this.tag(G.name, x, y - r * 2 - 18, tell ? '#ff3a3a' : '#ffffff', 6);
    }
    this.drawToxic(g); for (const m of this.marks) if (m.kind === 'ban') this.drawBan(g, m);   // (TOXIC CHAT - wiperwareToxic.js)
    for (let i = this.tagN; i < this.tags.length; i++) this.tags[i].setVisible(false);
    this.drawGlitch(match);
  }
  /** THE GLITCH on the screen: torn bands and jittering copies of the fighters / dead cells / the flipped cameras. */
  drawGlitch(match) {
    const s = this.scrG, G = this.glitch; s.clear();
    for (const im of this.ghostIm) im.setVisible(false);
    // the cameras turn (SCREEN FLIP) - eased, and always back upright when the glitch is gone
    this.camRot = lerp(this.camRot, this.camRotT, 1 / GLITCH.turn * 3);
    if (Math.abs(this.camRot - this.camRotT) < 0.002) this.camRot = this.camRotT;
    for (const cam of [match.worldCam, match.bgCam]) if (cam && cam.setRotation) cam.setRotation(this.camRot);
    if (!G) return;
    const k = Math.min(1, G.t / 12, (G.n - G.t) / 20);
    if (G.kind === 'tear' || G.kind === 'flip') {                        // torn bands across the picture, a rolling bar
      for (let i = 0; i < 9; i++) { const y = Math.random() * VIEW_H, h = 2 + Math.random() * (G.kind === 'tear' ? 16 : 6); s.fillStyle([0xff2a2a, 0x30e0ff, 0x000000, 0xffffff][i % 4], (0.2 + Math.random() * 0.3) * k); s.fillRect(Math.random() * 30 - 15, y, VIEW_W, h); }
      const ry = (G.t * 4) % (VIEW_H + 60) - 30; s.fillStyle(0xffffff, 0.07 * k); s.fillRect(0, ry, VIEW_W, 30);
    }
    if (G.kind === 'tear') {                                             // red / cyan copies of every fighter - one bold enough to fool you
      let i = 0;
      for (const f of match.fighters) {
        const spr = f.sprite; if (!f.alive || !spr || !spr.visible || !spr.texture || i > 6) continue;
        for (const [c, side] of [[0xff2a2a, -1], [0x30e0ff, 1]]) {
          const im = this.ghostIm[i++], jump = Math.floor((this.t + f.x) / 10), big = jump % 5 === 0;
          const off = side * (big ? 70 + (jump % 3) * 20 : 8 + ((jump * 13) % 24));
          im.setTexture(spr.texture.key, spr.frame.name).setOrigin(spr.originX, spr.originY).setScale(spr.scaleX, spr.scaleY).setFlipX(spr.flipX)
            .setPosition(spr.x + off, spr.y + (big ? 0 : side * 2)).setTint(c).setAlpha((big ? 0.85 : 0.45) * k).setVisible(true).setDepth(spr.depth);
        }
      }
    }
    if (G.kind === 'dead') {                                             // dead cells: black, a few stuck pixels, flickering at the edges
      const C = GLITCH.cell;
      for (const key of G.cells) {
        const [cx, cy] = key.split(',').map(Number);
        s.fillStyle(0x000000, Math.random() < 0.04 ? 0.6 : 1); s.fillRect(cx * C, cy * C, C, C);
        if ((cx * 7 + cy * 3) % 5 === 0) { s.fillStyle([0xff0000, 0x00ff00, 0x0040ff][(cx + cy) % 3], 1); s.fillRect(cx * C + (cx * 11) % C, cy * C + (cy * 7) % C, 2, 2); }
      }
    }
    if (G.t < 14) { s.fillStyle(0xffffff, 0.25 * (1 - G.t / 14)); s.fillRect(0, 0, VIEW_W, VIEW_H); }
  }
  /** The marks only these attacks use (from drawFx): the ransom reticle. */
  drawVirusMark(g, m) {
    if (m.kind !== 'lock') return;
    const r = m.shut ? 26 : 30 + (1 - m.k) * 40, a = 0.5 + 0.5 * (Math.floor(this.t / 3) % 2);
    g.lineStyle(m.shut ? 4 : 2, 0xffd040, m.shut ? 1 : a);
    g.strokeCircle(m.x, m.y, r);
    for (let i = 0; i < 4; i++) { const q = i * Math.PI / 2 + this.t * 0.05; g.lineBetween(m.x + Math.cos(q) * (r - 8), m.y + Math.sin(q) * (r - 8), m.x + Math.cos(q) * (r + 8), m.y + Math.sin(q) * (r + 8)); }
    g.fillStyle(0xffd040, a); g.fillRect(m.x - 7, m.y - 5, 14, 11); g.lineStyle(2, 0xffd040, a); g.beginPath(); g.arc(m.x, m.y - 5, 5, Math.PI, 0); g.strokePath();
  }
}

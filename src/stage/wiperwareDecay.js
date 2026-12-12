// WIPERWARE - DECAY MODE, his true final form (copied onto WiperwareBossStage at the bottom of
// wiperwareBossStage.js; a name used twice throws on load).
// In FULL SYSTEM WIPE, at `DECAY.at` health (or if he's "killed" before it), he doesn't die: THE TOPPLE - his screen
// falls over onto its side and goes dark, the music dies, and out of the sky come THE LOST FILES (every file anyone
// ever deleted, come back wrong: little ghosts with melting faces - spirits.png) - they swirl down and pour into his
// screen one after another (RECEIVING LOST FILES...), black, a heartbeat - then he REBOOTS: DECAY.SYS on the screen,
// the screen rights itself, a flash, and he's DECAY MODE (body_decay: rotted bone-grey case, violet armour, the lost
// files' teal / violet light in his cracks, fans and spikes, a crown of broken antennas, spirit tendrils, a torn cape,
// his screen still hanging crooked), the void rots (bg_decay.png), his health partly back, the wipe gone. Phase 4.
// His faces in DECAY MODE are the dk_* faces (`DK` maps his usual moods onto them). Lost files orbit his head.
// His new attack THE HOLLOW CHOIR (`choir`): the files burst out of his screen, close round you in a shrinking ring
// with one gap, loosen, dive at you one by one on aim lines, then he SCREAMS and pillars of lost files tear up out of
// half the board, then the other half.
// Without a player watching (the sim) the cutscene is skipped to its end state (`decayNow`).
import { sfx } from '../audio/sfx.js';
import { duckMusic } from '../audio/music.js';
import { BossArena } from './bossBase.js';

// DECAY MODE: it starts at this much health (or when he'd die before it); his health after the reboot; his board's
// tint; the lost files orbiting him (how many, how far out)
export const DECAY = { at: 0.1, hp: 0.4, tint: 0xb8a8e0, orbit: 5, orbitR: [92, 40] };
// THE CUTSCENE (frames): the fatal error, the topple (12 render frames x 5), the thud, dark, the camera to the sky, the
// files coming in (from / to), the last one in, the reboot, the screen righting, the flash into DECAY MODE, his lines
const DCUT = { n: 930, topple: 50, thud: 112, dark: 140, sky: 170, come: [200, 530], files: 28, black: 560, boot: 600, right: 650, flash: 690, l1: 720, l2: 800, l3: 870 };
// THE HOLLOW CHOIR: files by difficulty; bursting out (frames); the ring (start / end radius, frames to close, the gap
// (radians), how fast it turns); the loose orbit; the dives (aim frames, speed, gap between them); the scream (warning
// and live frames of each of the two waves); the hits
const CHOIR = {
  n: [12, 14, 16], out: 56, ring: { r0: 260, r1: 38, t: 190, gap: 1.05, spin: 0.011 }, loose: 150,
  dive: { aim: 30, v: 13, every: 16 }, scream: { warn: 64, live: 28 },
  hit: [9, [50, 5, 0.6]], diveHit: [11, [60, 5.5, 0.7]], pillar: [15, [88, 6.6, 0.9]],
};
// his usual moods -> DECAY MODE's faces
const DK = { skull: 'dk_idle', smug: 'dk_idle', scanning: 'dk_idle', blank: 'dk_idle', furious: 'dk_rage', laughing: 'dk_laugh', corrupted: 'dk_hurt', fear: 'dk_fear',
  talk0: 'dk_talk0', talk1: 'dk_talk1', talk2: 'dk_talk2', bored1: 'dk_talk1', bored2: 'dk_talk2', snob: 'dk_idle', snob1: 'dk_talk1', snob2: 'dk_talk2' };

const lerp = (a, b, k) => a + (b - a) * k;
const ease = (q) => 1 - Math.pow(1 - Math.max(0, Math.min(1, q)), 3);

/** DECAY MODE: its cutscene, the phase, THE HOLLOW CHOIR, the lost files and their drawing. */
export class WiperDecay {
  // ------------------------------------------------------------------ getting there
  /** He can't die before DECAY MODE: health that would kill him stops at 1 and DECAY MODE begins instead. */
  startDeath(match) {
    const B = this.boss;
    if (!this.decayed && !this.decaying) { B.hp = 1; B.dying = 0; this.startDecay(match); return; }
    BossArena.prototype.startDeath.call(this, match);
  }
  /** DECAY MODE begins: the cutscene (watched) or straight to its end state. */
  startDecay(match) {
    this.decaying = true;
    this.startCut(match, 'decay', DCUT.n, () => this.decayNow(match));
  }
  /** His face in DECAY MODE: his usual moods mapped onto the dk_* faces (once he's rebooted). */
  dkFace(f) { return this.decayed ? (DK[f] || f) : f; }
  /** The body sheet showing: 'topple' (his screen falling), 'decay', else 'open' / 'ribs'. */
  bodyKey() { return this.set || (this.open ? 'open' : 'ribs'); }

  /** DECAY MODE's end state: phase 4, the new body and void, his health partly back, the wipe and its damage gone. */
  decayNow(match) {
    const B = this.boss;
    this.ph = 4; this.decayed = true; this.decaying = false; this.open = true; this.set = 'decay'; this.decayK = 1;
    this.wipe = null; this.dels = []; this.half = 280; if (this.boardIm) this.boardIm.setCrop().setTint(DECAY.tint);
    this.rebuildFloor(match || this.match);
    if (B) { B.hp = Math.max(B.hp, Math.round(B.max * DECAY.hp)); B.shown = B.hp; B.chip = B.hp; }
    if (this.barName) this.barName.setText('WIPERWARE // DECAY');
    this.heartTint = 0xc0a0ff; this.orbGone = false; this.orb.tx = null; this.souls = [];
    for (const h of this.hands) { h.busy = false; h.gone = false; }
    this.face = this.restFace(); this.faceLock = null; this.glitchK = 0; this.blackout = 0;
    this.play('idle'); duckMusic(1);
  }

  // ------------------------------------------------------------------ the cutscene
  /**
   * DECAY MODE's cutscene (from cutStep): FATAL EXCEPTION. - his screen topples onto its side and goes dark, his hands
   * and orb drop, the music dies; the camera looks up into the sky and THE LOST FILES come down out of it, swirling,
   * into his screen one by one (RECEIVING LOST FILES...); black, a heartbeat; DECAY.SYS boots on his screen, it rights
   * itself, a flash - DECAY MODE - and the void rots around him; EVERY FILE YOU EVER DELETED... ENDED UP HERE. /
   * THEY REMEMBER YOU. / DECAY MODE: ONLINE.
   */
  decayCut(match, C, t, once) {
    const s = this.screenAt();
    C.shot = t < DCUT.dark ? { x: s.x, y: s.y + 20, zoom: 1.9 }
      : t < DCUT.come[0] ? { x: 0, y: -330, zoom: 0.72 }
        : t < DCUT.black ? { x: lerp(0, s.x, ease((t - DCUT.come[0]) / (DCUT.black - DCUT.come[0]))), y: lerp(-330, s.y + 10, ease((t - DCUT.come[0]) / (DCUT.black - DCUT.come[0]))), zoom: lerp(0.72, 1.7, ease((t - DCUT.come[0]) / (DCUT.black - DCUT.come[0]))) }
          : t < DCUT.l1 ? { x: s.x, y: s.y + 30, zoom: 1.7 } : { x: 0, y: -150, zoom: 1.05 };
    once('fatal', 1, () => { this.face = 'corrupted'; this.glitchK = 1; this.say('FATAL EXCEPTION.', 30); sfx('glitch', 1, 0.35); sfx('bighit', 0.8, 0.4); match.shake(10, 14); duckMusic(0.12); });
    once('topple', DCUT.topple, () => { this.glitchK = 0; this.face = 'blank'; this.set = 'topple'; this.play('topple', { hold: true }); sfx('servo', 1, 0.4); sfx('buzz', 0.5, 0.4); for (const h of this.hands) this.aimHand(h, h.s * 210, -34, Math.PI / 2 + h.s * 0.4, 'open', 0.05); this.orb.tx = 130; this.orb.ty = -16; this.orb.k = 0.05; });
    once('thud', DCUT.thud, () => { this.face = 'flatline'; sfx('bighit', 1, 0.35); sfx('clang', 0.7, 0.4); match.shake(14, 16); this.impact(match, s.x, s.y + 30); this.beatV = 0.2; });
    once('dark', DCUT.dark, () => { this.face = 'blank'; sfx('buzz', 0.3, 0.3); });
    once('come', DCUT.come[0], () => { this.bigBar = { text: 'RECEIVING LOST FILES...', t: 0, n: DCUT.black - DCUT.come[0] }; sfx('dialup', 0.5, 0.5); });
    if (t >= DCUT.come[0] && t < DCUT.come[1]) {                            // the lost files come down out of the sky
      const every = (DCUT.come[1] - DCUT.come[0]) / DCUT.files, i = Math.floor((t - DCUT.come[0]) / every);
      if ((t - DCUT.come[0]) % Math.round(every) === 0 && i < DCUT.files) {
        const x = (Math.random() - 0.5) * 900;
        this.souls.push({ x, y: -640 - Math.random() * 80, vx: -Math.sign(x) * (1 + Math.random() * 2), vy: 3, kind: i % 4, t: 0, st: 'fall', spin: Math.random() < 0.5 ? -1 : 1, trail: [] });
        if (i % 3 === 0) sfx('whoosh', 0.4, 1.4 + Math.random() * 0.5);
      }
    }
    for (const q of this.souls) if (q.st === 'fall') {                     // ...swirling in toward his screen
      q.t++; const dx = s.x - q.x, dy = s.y - q.y, d = Math.hypot(dx, dy) || 1, v = Math.min(9, 3 + q.t * 0.04);
      const ux = dx / d, uy = dy / d, sw = Math.min(1, d / 260) * 0.9;
      q.vx = lerp(q.vx, (ux - uy * sw * q.spin) * v, 0.08); q.vy = lerp(q.vy, (uy + ux * sw * q.spin) * v, 0.08);
      q.x += q.vx; q.y += q.vy;
      if (d < 16) { q.st = 'in'; this.glitchK = 0.6; this.inT = 6; this.face = ['corrupted', 'blank', 'flatline'][Math.floor(Math.random() * 3)]; sfx('glitch', 0.5, 1.2 + Math.random() * 0.6); match.shake(3, 3); }
    }
    this.souls = this.souls.filter((q) => q.st !== 'in');
    if (this.inT > 0 && --this.inT === 0) { this.glitchK = 0; this.face = 'blank'; }
    once('black', DCUT.black, () => { this.souls = []; this.bigBar = null; this.blackout = DCUT.boot - DCUT.black; sfx('bighit', 0.6, 0.3); });
    if (t > DCUT.black && t < DCUT.boot && (t - DCUT.black) % 24 === 0) sfx('bighit', 0.5, 0.35);   // (a heartbeat in the dark)
    once('boot', DCUT.boot, () => { this.decayed = true; this.face = 'dk_boot'; sfx('ding', 0.8, 0.45); });
    once('right', DCUT.right, () => { this.play('topple', { rev: true }); sfx('servo', 1, 0.6); });
    once('flash', DCUT.flash, () => {
      this.decayNow(match); this.ph = 4; this.flash(0xffffff, 1); this.play('roar', { hold: true }); this.face = 'dk_scream';
      sfx('roar', 1, 0.45); sfx('bighit', 1, 0.4); sfx('glitch', 1, 0.6); match.shake(18, 30); duckMusic(0.5);
      for (let i = 0; i < 18; i++) { const q = i / 18 * Math.PI * 2; this.souls.push({ x: s.x, y: s.y, vx: Math.cos(q) * 6, vy: Math.sin(q) * 6, kind: i % 4, t: 0, st: 'burst', trail: [] }); }
    });
    for (const q of this.souls) if (q.st === 'burst') { q.t++; q.x += q.vx; q.y += q.vy; q.vx *= 0.97; q.vy *= 0.97; if (q.t > 70) q.st = 'in'; }
    once('l1', DCUT.l1, () => { this.face = 'dk_talk1'; this.say('EVERY FILE YOU EVER DELETED... ENDED UP HERE.', 30); });
    once('l2', DCUT.l2, () => { this.face = 'dk_idle'; this.play('idle'); this.say('THEY REMEMBER YOU.', 30); });
    once('l3', DCUT.l3, () => { this.face = 'dk_laugh'; this.play('roar', { hold: true }); this.say('DECAY MODE: ONLINE.', 40); sfx('laugh', 0.8, 0.45); match.shake(10, 20); duckMusic(1); });
  }

  // ------------------------------------------------------------------ THE HOLLOW CHOIR
  /** THE HOLLOW CHOIR: the lost files burst out of his screen and take their places in a ring round you (starts it) */
  start_choir(match, a) {
    const f = this.victim(match), T = this.boss ? this.boss.cfg.tier : 0, n = CHOIR.n[Math.max(0, Math.min(2, T))], s = this.screenAt();
    a.cx = f ? f.x : 0; a.cy = (f ? f.y : 0) - 30; a.ph = 'out'; a.t0 = 0; a.gapA = Math.random() * Math.PI * 2;
    a.souls = Array.from({ length: n }, (_, i) => { const q = Math.random() * Math.PI * 2; return { i, x: s.x, y: s.y, vx: Math.cos(q) * 7, vy: Math.sin(q) * 7 - 2, kind: i % 4, st: 'ring', trail: [], id: this.nid('choir') }; });
    this.choir = a; this.play('roar', { hold: true }); this.setFace('dk_scream', 99999); this.glitchK = 0.5;
    sfx('roar', 1, 0.5); sfx('glitch', 1, 0.5); match.shake(10, 14); this.flash(0x60f0e0, 0.25);
    if (this.say && !this.choirSaid) { this.choirSaid = true; this.say('SING FOR THEM.', 40); }
  }
  /** Where soul `i` of `n` sits on the ring (the gap left empty). */
  ringAt(a, i, n, r) { const q = a.gapA + CHOIR.ring.gap / 2 + i * (Math.PI * 2 - CHOIR.ring.gap) / Math.max(1, n - 1); return { x: a.cx + Math.cos(q) * r, y: a.cy + Math.sin(q) * r }; }
  /** One frame of THE HOLLOW CHOIR: returns true when it's over. */
  atk_choir(match, a, out) {
    const t = a.t - a.t0, n = a.souls.length;
    if (a.ph === 'out') {                                                   // flying out to their places on the ring
      const k = Math.min(1, t / CHOIR.out);
      for (const q of a.souls) { const p = this.ringAt(a, q.i, n, CHOIR.ring.r0); q.x = lerp(q.x + q.vx, p.x, 0.05 + k * 0.25); q.y = lerp(q.y + q.vy, p.y, 0.05 + k * 0.25); q.vx *= 0.92; q.vy *= 0.92; }
      if (t >= this.sp(CHOIR.out)) { a.ph = 'ring'; a.t0 = a.t; this.glitchK = 0; sfx('rumble', 0.8, 0.6); }
      return false;
    }
    if (a.ph === 'ring') {                                                  // closing in, turning, one gap
      const k = t / this.sp(CHOIR.ring.t), r = lerp(CHOIR.ring.r0, CHOIR.ring.r1, Math.pow(Math.min(1, k), 1.4));
      a.gapA += CHOIR.ring.spin; a.r = r;
      for (const q of a.souls) { const p = this.ringAt(a, q.i, n, r); q.x = p.x; q.y = p.y; out.push(this.bhit(q.id, q.x - 13, q.y - 14, q.x + 13, q.y + 14, ...CHOIR.hit)); }
      if (t % 20 === 0) sfx('whoosh', 0.3, 0.6 + k);
      if (k >= 1) { a.ph = 'loose'; a.t0 = a.t; a.next = 0; sfx('laugh', 0.6, 0.5); this.setFace('dk_laugh', 99999); }
      return false;
    }
    if (a.ph === 'loose') {                                                 // loosening into an orbit, then diving one by one
      const dv = CHOIR.dive;
      a.gapA += 0.02;
      for (const q of a.souls) {
        if (q.st === 'ring') { const p = this.ringAt(a, q.i, n, lerp(a.r, CHOIR.loose, Math.min(1, t / 40))); q.x = lerp(q.x, p.x, 0.15); q.y = lerp(q.y, p.y, 0.15); continue; }
        if (q.st === 'aim') {
          if (q.f && q.f.alive) { q.tx = q.f.x; q.ty = q.f.y - 26; }
          q.k = (a.t - q.t0) / this.sp(dv.aim);
          if (q.k >= 1) { const dx = q.tx - q.x, dy = q.ty - q.y, d = Math.hypot(dx, dy) || 1; q.vx = dx / d * dv.v; q.vy = dy / d * dv.v; q.st = 'dive'; q.id = this.nid('cdive'); sfx('whoosh', 0.7, 1.3); sfx('glitch', 0.4, 1.6); }
          continue;
        }
        if (q.st === 'dive') {
          q.x += q.vx; q.y += q.vy;
          out.push(this.bhit(q.id, q.x - 14, q.y - 15, q.x + 14, q.y + 15, ...CHOIR.diveHit));
          if (Math.abs(q.x) > 720 || q.y > 240 || q.y < -760) q.st = 'gone';
        }
      }
      if (t > 40 && t >= (a.next || 0)) {
        const q = a.souls.find((o) => o.st === 'ring');
        if (q) { q.st = 'aim'; q.t0 = a.t; q.f = this.victim(match); q.tx = q.f ? q.f.x : 0; q.ty = q.f ? q.f.y - 26 : -30; a.next = t + this.sp(dv.every); }
      }
      if (a.souls.every((o) => o.st === 'gone')) { a.ph = 'scream'; a.t0 = a.t; a.wave = 0; a.first = Math.random() < 0.5 ? 0 : 1; this.startScream(match, a); }
      return false;
    }
    if (a.ph === 'scream') {                                                // pillars out of half the board, then the other half
      const S = CHOIR.scream, warn = this.sp(S.warn), live = S.live, w = a.t - a.w0;
      if (w === warn) { sfx('roar', 1, 0.4); sfx('bighit', 1, 0.5); sfx('glitch', 1, 0.4); match.shake(14, 20); this.flash(0x60f0e0, 0.35); this.glitchK = 1; a.id = this.nid('pillar'); }
      if (w >= warn && w < warn + live) for (const [x1, x2] of a.lanes) out.push(this.bhit(a.id, x1, -430, x2, 6, ...CHOIR.pillar));
      if (w === warn + live) { this.glitchK = 0; if (++a.wave < 2) this.startScream(match, a); else { a.ph = 'end'; a.t0 = a.t; this.setFace('dk_laugh', 60); this.play('roar', { rev: true }); } }
      return false;
    }
    if (t > 40) { this.choir = null; this.setFace(this.restFace(), 1); return true; }
    return false;
  }
  /** A wave of THE SCREAM: two of the board's quarters marked (they'll burst), the other two safe. */
  startScream(match, a) {
    const q = (this.half * 2) / 4, which = (a.first + a.wave) % 2;
    a.lanes = [0, 1, 2, 3].filter((i) => i % 2 === which).map((i) => [-this.half + i * q, -this.half + (i + 1) * q]);
    a.w0 = a.t; this.setFace('dk_scream', 99999); this.play('roar', { hold: true }); sfx('buzz', 0.6, 0.5);
  }

  // ------------------------------------------------------------------ drawing
  /** The rotted void fading in, the board tinted, and every lost file (the cutscene's, the choir's, those orbiting
   *  him, the pillars' streams) as glowing ghosts with trails; the choir's ring, aim lines and the scream's quarters. */
  drawDecay(match) {
    const sc = this.scene;
    if (this.bg2) this.bg2.setAlpha(this.decayK || 0);
    if (this.cut && this.cut.kind === 'decay') this.decayK = Math.max(this.decayK || 0, Math.min(1, (this.cut.t - DCUT.flash) / 20));
    const list = [], t = this.t, B = this.boss;
    const add = (q, alpha = 1, scale = 1.2) => {
      list.push({ x: q.x, y: q.y, fr: q.kind * 4 + Math.floor((t + (q.i || 0) * 3) / 6) % 4, alpha, scale });
      if (t % 2 === 0) { q.trail.unshift({ x: q.x, y: q.y }); if (q.trail.length > 4) q.trail.pop(); }
      q.trail.forEach((p, k) => list.push({ x: p.x, y: p.y, fr: q.kind * 4 + Math.floor(t / 6) % 4, alpha: alpha * (0.4 - k * 0.09), scale: scale * (1 - k * 0.08) }));
    };
    for (const q of this.souls || []) add(q, q.st === 'burst' ? Math.max(0, 1 - q.t / 70) : 1);
    const C = this.choir && B && B.atk === this.choir ? this.choir : null;
    if (C) for (const q of C.souls) if (q.st !== 'gone') add(q, q.st === 'ring' && C.ph === 'loose' ? 0.7 : 1, q.st === 'dive' ? 1.4 : 1.25);
    if (this.decayed && this.shown > 0 && !(C && C.ph !== 'end')) {        // the lost files orbiting his head (they fly free when he dies)
      const s = this.screenAt(), up = B && B.dying ? B.dying * 1.6 : 0, fade = B && B.dying ? Math.max(0, 1 - B.dying / 200) : 0.8;
      this.orbitQ = this.orbitQ || Array.from({ length: DECAY.orbit }, (_, i) => ({ i, kind: i % 4, trail: [] }));
      for (const q of this.orbitQ) { const a = t * 0.02 + q.i / DECAY.orbit * Math.PI * 2; q.x = s.x + Math.cos(a) * DECAY.orbitR[0]; q.y = s.y - 10 + Math.sin(a) * DECAY.orbitR[1] - up; add(q, fade, 0.9); }
    }
    if (C && C.ph === 'scream') {                                           // streams of files rising in the pillars
      const w = C.t - C.w0, warn = this.sp(CHOIR.scream.warn);
      if (w >= warn) for (const [x1, x2] of C.lanes) for (let k = 0; k < 4; k++) list.push({ x: x1 + (x2 - x1) * ((k + 0.5) / 4) + Math.sin(t * 0.3 + k) * 8, y: -((t * 14 + k * 90) % 420), fr: (k % 4) * 4 + Math.floor(t / 4) % 4, alpha: 0.9, scale: 1.4 });
    }
    this.soulPool = this.soulPool || [];
    while (this.soulPool.length < list.length) { const im = sc.add.image(0, 0, 'ww_spirits', 0).setBlendMode(Phaser.BlendModes.ADD); if (sc.addWorld) sc.addWorld(im); this.soulPool.push(im); }
    this.soulPool.forEach((im, i) => { const L = list[i]; if (!L) { im.setVisible(false); return; } im.setVisible(L.alpha > 0.02).setPosition(L.x, L.y).setFrame(L.fr).setAlpha(Math.max(0, L.alpha)).setScale(L.scale); });
    if (!C || !this.topG) return;
    const T = this.topG, GL = this.glowG;
    if (C.ph === 'ring') {                                                  // the ring's path, the gap's edges bright
      T.lineStyle(1, 0x60f0e0, 0.35); T.strokeCircle(C.cx, C.cy, C.r || CHOIR.ring.r0);
      for (const e of [C.gapA + CHOIR.ring.gap / 2, C.gapA - CHOIR.ring.gap / 2]) { GL.lineStyle(3, 0xffffff, 0.5 + 0.4 * Math.sin(t * 0.4)); GL.lineBetween(C.cx + Math.cos(e) * (C.r - 18), C.cy + Math.sin(e) * (C.r - 18), C.cx + Math.cos(e) * (C.r + 18), C.cy + Math.sin(e) * (C.r + 18)); }
      const g = C.gapA; GL.fillStyle(0x60f0e0, 0.12); GL.slice(C.cx, C.cy, C.r + 20, g - CHOIR.ring.gap / 2, g + CHOIR.ring.gap / 2, false); GL.fillPath();
    }
    for (const q of C.souls) if (q.st === 'aim') { T.lineStyle(1 + q.k * 2, 0x60f0e0, 0.4 + 0.5 * q.k); T.lineBetween(q.x, q.y, q.tx, q.ty); T.strokeCircle(q.tx, q.ty, 16 - q.k * 8); }
    if (C.ph === 'scream') {
      const w = C.t - C.w0, warn = this.sp(CHOIR.scream.warn);
      for (const [x1, x2] of C.lanes) {
        if (w < warn) { const k = w / warn; T.fillStyle(0xb070ff, 0.12 + 0.18 * k + 0.08 * (Math.floor(t / 4) % 2)); T.fillRect(x1, -8, x2 - x1, 12); T.fillStyle(0xb070ff, 0.06 + 0.1 * k); T.fillRect(x1, -430, x2 - x1, 422); for (let i = 0; i < 5; i++) { GL.fillStyle(0x60f0e0, 0.6); GL.fillRect(x1 + ((i * 37 + t * 2) % (x2 - x1)), -8 - ((t * 3 + i * 40) % 120), 3, 3); } }
        else { const k = 1 - (w - warn) / (CHOIR.scream.live + 10); GL.fillStyle(0x60f0e0, 0.55 * k); GL.fillRect(x1, -430, x2 - x1, 436); GL.fillStyle(0xffffff, 0.5 * k); GL.fillRect((x1 + x2) / 2 - 6, -430, 12, 436); }
      }
    }
  }
  /** Drops the choir's files (a cutscene, his death). */
  clearDecay() { this.choir = null; if (!this.cut || this.cut.kind !== 'decay') this.souls = []; }
}

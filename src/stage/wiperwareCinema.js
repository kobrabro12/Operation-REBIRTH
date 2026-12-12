// WIPERWARE's CINEMA (copied onto WiperwareBossStage at the bottom of wiperwareBossStage.js; a name used twice throws):
// his boot-up entrance, the two mid-fight cutscenes (FORMAT C: at PHASE.format - he deletes the RAM sticks and tears
// his ribs away; FULL SYSTEM WIPE at PHASE.wipe - he "crashes", then laughs and starts the wipe), his death (DELETE
// WIPERWARE? [YES] [YES] - he's deleted from the top down, his heart falls onto the board and stops), his gloat, and
// his dialogue: every line he says is an error pop-up (`say`) typed out at the bottom of the screen.
// Cutscenes only play with a player watching (`watched`, set by startIntro); the sim jumps to their end states.
import { FONT, VIEW_W, VIEW_H } from '../config.js';
import { sfx } from '../audio/sfx.js';
import { duckMusic } from '../audio/music.js';
import { BossArena } from './bossBase.js';
import { WIPE } from './wiperwareBossStage.js';

// the entrance (frames into ENTER): the terminal types, the pop-up flood, he rises, his screen boots, his hands and
// orb arrive, his three lines
const INTRO = { n: 560, type: 90, spam: 140, close: 220, rise: [226, 300], boot: [300, 346], hands: 352, orb: 396, l1: 410, l2: 466, l3: 520 };
// FORMAT C: (frames)
const FMT = { n: 450, angry: 70, reach: 150, grab: 190, crush: 256, rip: 300, see: 350 };
// FULL SYSTEM WIPE (frames)
const WIPECUT = { n: 470, freeze: 50, quiet: 150, joke: 196, start: 270, last: 360 };
// his death (frames): the question, the click, the deleting, his heart's last beats, the last lines
// (n is long enough for Mason's 12.4 s death clip to play out whole before the results - it starts at frame 2)
const DEATH = { n: 760, ask: 90, click: 178, del: [190, 430], heart: 330, gone: 560, clean: 690 };
// the dialogue pop-up: typing speed (frames a letter), where it sits, its size
const BOX = { per: 1.3, y: VIEW_H - 74, w: 380, h: 50 };

const lerp = (a, b, k) => a + (b - a) * k;
const ease = (q) => 1 - Math.pow(1 - Math.max(0, Math.min(1, q)), 3);

/** WIPERWARE's cinema: entrance, cutscenes, death, gloat, dialogue. */
export class WiperCinema {
  // ------------------------------------------------------------------ the entrance
  /** Starts the intro: a longer entrance, his own tag, the dialogue layer; he waits under the board. */
  startIntro(match) {
    this.introEnter = INTRO.n; this.watched = true; this.match = match;
    BossArena.prototype.startIntro.call(this, match);
    this.introTag.setText('-  FINAL BOSS  -');
    this.ensureUI(match);
    this.by = 430; this.face = 'blank'; this.orbGone = true; this.spam = [];
    for (const h of this.hands) { h.busy = true; h.x = h.tx = h.s * 640; h.y = h.ty = -320; }
  }
  /** The freeze card's words. */
  introCard() { return { name: 'WIPERWARE', title: 'THE LAST PROCESS' }; }
  /** One frame of the intro (the arena's step doesn't run during it): he moves too. */
  introStep(match) { this.ambient(); this.stepSay(); this.stepSpam(); return BossArena.prototype.introStep.call(this, match); }
  /**
   * The entrance (k 0..1, t frames): C:\> RUN WIPERWARE.EXE typed in the dark, LOADING; error pop-ups flood the
   * screen, then all close at once - and he rises from behind the board, his screen boots (a loading bar, then the
   * skull), his hands fly in on their cables, the orb drops into place; OH. A USER. / YOUR SYSTEM LOOKED A LITTLE FULL. /
   * LET ME FREE UP SOME SPACE. - and he roars.
   */
  introPose(match, k, t) {
    const once = (key, at, fn) => { this.introOnce = this.introOnce || new Set(); if (t >= at && !this.introOnce.has(key)) { this.introOnce.add(key); fn(); } };
    this.introT = t;
    if (t < INTRO.type && t % 3 === 0) sfx('menu', 0.25, 1.8);
    if (t >= INTRO.spam && t < INTRO.close && t % 4 === 0) { this.spam.push({ x: 40 + Math.random() * (VIEW_W - 80), y: 40 + Math.random() * (VIEW_H - 100), t: 0, w: ['ERROR', 'DELETE?', 'NO ESCAPE', 'FOUND YOU', ':)', '404', 'WARNING'][Math.floor(Math.random() * 7)] }); sfx('popup', 0.4, 0.8 + Math.random() * 0.6); match.shake(2, 3); }
    once('close', INTRO.close, () => { this.spam = []; sfx('glitch', 1, 0.5); sfx('bighit', 0.8, 0.5); this.flash(0xffffff, 0.8); match.shake(10, 14); });
    if (t >= INTRO.rise[0] && t < INTRO.rise[1]) { this.by = lerp(430, -66, ease((t - INTRO.rise[0]) / (INTRO.rise[1] - INTRO.rise[0]))); if (t % 10 === 0) sfx('rumble', 0.6, 0.7); match.shake(4, 3); }
    if (t >= INTRO.rise[1]) this.by = -66;
    once('boot', INTRO.boot[0], () => { this.face = 'blank'; sfx('ding', 0.7, 0.6); });
    once('skull', INTRO.boot[1], () => { this.face = 'skull'; this.flash(0xff2020, 0.5); sfx('bighit', 1, 0.6); sfx('glitch', 0.8, 0.8); match.shake(8, 10); });
    once('hands', INTRO.hands, () => { for (const h of this.hands) { h.busy = false; h.k = 0.08; } sfx('servo', 1, 0.7); sfx('whoosh', 0.8, 0.6); });
    once('orb', INTRO.orb, () => { this.orbGone = false; this.orb.x = 150; this.orb.y = -520; this.orb.glow = 1; sfx('ding', 0.8, 1.4); });
    once('l1', INTRO.l1, () => { this.face = 'smug'; this.say('OH. A USER.', 40); });
    once('l2', INTRO.l2, () => this.say('YOUR SYSTEM LOOKED A LITTLE FULL.', 40));
    once('l3', INTRO.l3, () => { this.face = 'laughing'; this.play('roar', { hold: true }); this.say('LET ME FREE UP SOME SPACE.', 60); sfx('roar', 1, 0.6); sfx('laugh', 0.6, 0.6); match.shake(12, 30); });
  }
  /** The entrance's camera shots: wide on the dark board, low on him rising, close on his screen booting, back. */
  introShot() {
    const t = this.introT || 0, s = this.screenAt();
    if (t < INTRO.close) return { x: 0, y: -110, zoom: 1.0 };
    if (t < INTRO.boot[0]) return { x: 0, y: -170, zoom: 0.82 };
    if (t < INTRO.hands + 20) return { x: s.x, y: s.y + 10, zoom: 2.3 };
    if (t < INTRO.l2) return { x: 0, y: -150, zoom: 0.92 };
    return { x: s.x, y: s.y + 40, zoom: 1.55 };
  }
  /** The freeze frame: close on his face. */
  introAt() { const s = this.screenAt(); return { x: s.x, y: s.y + 50, zoom: 1.7 }; }
  /** The intro's over: everything in place. */
  endIntro() {
    BossArena.prototype.endIntro.call(this);
    this.by = -66; this.face = 'skull'; this.orbGone = false; this.spam = []; this.sayD = null; this.play('idle');
    for (const h of this.hands) h.busy = false;
  }
  /** The flood of pop-ups in the entrance: each one grows open. */
  stepSpam() { for (const p of this.spam || []) p.t++; }

  /** The camera: the intro's, or a cutscene's (eased toward its shot, or cut to it). */
  introCam() {
    if (!this.cut) return BossArena.prototype.introCam.call(this);
    const w = this.cut.shot || { x: 0, y: -130, zoom: 1 }, k = this.cut.snap ? 1 : 0.07; this.cut.snap = false;
    this.ccam = { x: lerp(this.ccam.x, w.x, k), y: lerp(this.ccam.y, w.y, k), zoom: lerp(this.ccam.zoom, w.zoom, k) };
    return { ...this.ccam, exact: true };
  }
  /** The banner when FORMAT C: begins (only seen when nobody watches the cutscene). */
  rageLine() { return 'FORMAT C:'; }

  // ------------------------------------------------------------------ the cutscenes
  /** Starts a cutscene (watched) - else runs `now` at once (the sim). */
  startCut(match, kind, n, now) {
    if (this.hush) this.hush();
    const B = this.boss; B.atk = null; B.wait = 70; this.clearFx(match);
    for (const h of this.hands) h.busy = false; this.orb.tx = null;
    if (!this.watched || !this.introParts) { now(); return; }
    const cam = match.worldCam || match.cameras.main;
    this.cut = { kind, t: 0, n, once: new Set(), armed: false, now };
    this.ccam = { x: cam.midPoint.x, y: cam.midPoint.y, zoom: cam.zoom };
    this.rageText.setVisible(false); B.rage = 0;
  }
  /** Every attack effect gone (a cutscene, his death); deleted sectors come back. */
  clearFx(match) {
    this.wins = []; this.temps = []; this.waves = []; this.shots = []; this.bands = []; this.webs = []; this.rings = []; this.marks = [];
    if (this.dels.length) { this.dels = []; this.rebuildFloor(match || this.match); }
    if (this.clearVirus) this.clearVirus();
  }
  /** PHASE II at PHASE.format (bossBase's rage): FORMAT C:. */
  onRage(match) { this.startCut(match, 'format', FMT.n, () => this.formatNow(match)); }
  /** FORMAT C:'s end state: no RAM sticks, his ribs gone, his heart open - phase 2. */
  formatNow(match) {
    this.ph = 2; this.open = true; this.ramOn = false; this.ramIm.forEach((im) => im.setVisible(false)); this.face = this.restFace(); this.layout(match);
  }
  /** PHASE III at PHASE.wipe: FULL SYSTEM WIPE. */
  startWipe(match) { this.startCut(match, 'wipe', WIPECUT.n, () => this.wipeNow(match)); this.ph = 3; }
  /** FULL SYSTEM WIPE's end state: phase 3, the wipe counting. */
  wipeNow() {
    this.ph = 3; this.face = this.restFace(); this.play('idle');
    const T = this.boss ? this.boss.cfg.tier : 0;
    this.wipe = { t: 0, n: WIPE.secs[Math.max(0, Math.min(2, T))] * 60 };
  }

  /** One frame of a cutscene (MatchScene, while `cut` is set). */
  cutStep(match) {
    const C = this.cut, t = ++C.t, once = (k, at, fn) => { if (t >= at && !C.once.has(k)) { C.once.add(k); fn(); } };
    this.ambient(); this.stepSay(); this.stepFx(match, null);
    const s = this.screenAt(), hp = this.heartAt();
    if (C.kind === 'format') {
      C.shot = t < FMT.reach ? { x: s.x, y: s.y + 20, zoom: 2.2 } : t < FMT.rip - 10 ? { x: 0, y: -130, zoom: 0.95 } : t < FMT.see + 40 ? { x: hp.x, y: hp.y, zoom: 2.4 } : { x: 0, y: -160, zoom: 1.3 };
      once('err', 1, () => { this.play('slump', { hold: true }); this.face = 'corrupted'; this.say('ERROR. ERROR. ERR-', 30); sfx('glitch', 1, 0.6); this.glitchK = 1; });
      if (t < FMT.angry && t % 9 === 0) { sfx('glitch', 0.4, 0.5 + Math.random()); match.shake(3, 4); }
      once('angry', FMT.angry, () => { this.glitchK = 0; this.play('roar', { hold: true }); this.face = 'furious'; this.say('YOU ARE TAKING UP TOO MUCH SPACE.', 40); sfx('roar', 1, 0.7); match.shake(10, 20); });
      once('reach', FMT.reach, () => { this.play('idle'); this.hands.forEach((h) => this.aimHand(h, h.s * 165, -150, Math.PI / 2, 'open', 0.08)); sfx('servo', 1, 0.6); });
      once('grab', FMT.grab, () => { this.hands.forEach((h) => { h.kind = 'fist'; h.ty = -112; }); sfx('clang', 0.9, 0.8); this.ramGrab = true; this.bigBar = { text: 'DELETING RAM...', t: 0, n: FMT.crush - FMT.grab }; });
      if (this.ramGrab) this.ramIm.forEach((im, i) => { const h = this.hands[i]; im.setPosition(h.x - 72 + Math.sin(t) * 2, h.y + 30); });
      once('crush', FMT.crush, () => {
        this.ramGrab = false; this.ramIm.forEach((im) => im.setVisible(false)); this.ramOn = false; this.layout(match); this.bigBar = null;
        for (const h of this.hands) for (let i = 0; i < 24; i++) match.particles.push({ x: h.x + (Math.random() - 0.5) * 60, y: h.y + 40, vx: (Math.random() - 0.5) * 5, vy: -Math.random() * 4, life: 50 + Math.random() * 30, color: [0x1e5a34, 0xd0a03c, 0x1d1c22][i % 3], size: 3, grav: 0.2 });
        sfx('glass', 1, 0.6); sfx('bighit', 1, 0.6); match.shake(10, 12); this.hands.forEach((h) => this.aimHand(h, h.s * 40, -60, -Math.PI / 2, 'claw', 0.07));
      });
      once('rip', FMT.rip, () => {
        this.open = true; this.beatV = 3; this.flash(0xffffff, 0.7); sfx('clang', 1, 0.5); sfx('bighit', 1, 0.45); sfx('roar', 0.9, 0.5); match.shake(16, 24);
        for (let i = 0; i < 16; i++) match.particles.push({ x: hp.x + (Math.random() - 0.5) * 50, y: hp.y + (Math.random() - 0.5) * 60, vx: (Math.random() - 0.5) * 9, vy: -2 - Math.random() * 5, life: 70, color: 0x8a8a96, size: 4, grav: 0.3 });
        this.hands.forEach((h) => this.aimHand(h, h.s * 230, -150, h.s > 0 ? -0.4 : Math.PI + 0.4, 'claw', 0.1));
      });
      once('see', FMT.see, () => { this.hands.forEach((h) => { h.busy = false; }); this.face = 'laughing'; this.say('THERE. NOW YOU CAN SEE IT. GO ON. TRY.', 50); sfx('laugh', 0.7, 0.6); });
    } else if (C.kind === 'wipe') {
      C.shot = t < WIPECUT.joke ? { x: s.x, y: s.y + 30, zoom: 2.0 } : t < WIPECUT.start + 40 ? { x: 0, y: -140, zoom: 0.9 } : { x: s.x, y: s.y + 60, zoom: 1.5 };
      once('crash', 1, () => { this.play('slump', { hold: true }); this.face = 'corrupted'; this.glitchK = 1; this.say('CRITICAL ERROR.', 30); sfx('glitch', 1, 0.4); sfx('bighit', 0.8, 0.4); match.shake(10, 12); });
      once('nr', WIPECUT.freeze, () => this.say('WIPERWARE IS NOT RESPONDING.', 40));
      if (t > WIPECUT.freeze && t < WIPECUT.quiet && t % 11 === 0) sfx('buzz', 0.3, 0.5 + Math.random() * 0.3);
      once('quiet', WIPECUT.quiet, () => { this.face = 'blank'; this.glitchK = 0; this.beatV = 0.3; });
      once('joke', WIPECUT.joke, () => { this.face = 'laughing'; this.play('roar', { hold: true }); this.beatV = 3; this.say('...JUST KIDDING.', 40); sfx('laugh', 1, 0.55); sfx('roar', 0.9, 0.6); match.shake(14, 24); });
      once('start', WIPECUT.start, () => {
        this.bigBar = { text: 'INITIATING FULL SYSTEM WIPE', t: 0, n: 80 }; sfx('dialup', 0.6, 0.8); this.flash(0xff2020, 0.5);
        for (let i = 0; i < 140; i++) { const q = Math.random() * Math.PI * 2, v = 2 + Math.random() * 7; this.pix.push({ x: (Math.random() - 0.5) * 120, y: this.by + 40 + Math.random() * 120, vx: Math.cos(q) * v, vy: Math.sin(q) * v - 2, life: 60 + Math.random() * 50, s: 4 + Math.random() * 6, c: [0x9e1018, 0xff3a3a, 0x4a060a, 0x141416][i % 4] }); }
      });
      once('last', WIPECUT.last, () => { this.bigBar = null; this.play('roar', { rev: true }); this.say('IF I GO, EVERYTHING GOES WITH ME.', 60); });
    }
    if (this.bigBar) this.bigBar.t++;
    if (t >= C.n) this.endCut(match);
  }
  /** A fresh press skips the rest of a cutscene. */
  skipCut(match) { this.endCut(match); }
  /** The cutscene's over: its end state, and the phase's name card. */
  endCut(match) {
    const C = this.cut; if (!C) return;
    this.cut = null; this.glitchK = 0; this.bigBar = null; this.ramGrab = false; this.sayD = null; C.now();
    for (const h of this.hands) h.busy = false;
    this.play('idle');
    this.startCard(match, C.kind === 'format' ? { name: 'WIPERWARE', title: 'FORMAT C:', tag: '-  PHASE II  -' } : { name: 'WIPERWARE', title: 'FULL SYSTEM WIPE', tag: '-  FINAL PHASE  -' });
  }

  // ------------------------------------------------------------------ his death
  /** How long his death lasts. */
  deathLen() { return DEATH.n; }
  /**
   * NO. NO NO NO- / a pop-up: ARE YOU SURE YOU WANT TO DELETE WIPERWARE? [YES] [YES] - a cursor clicks YES - DELETING
   * WIPERWARE... he's erased from the top down in a spray of red pixels, his hands drop, the orb shatters, his heart
   * falls onto the board, beats three more times and stops. WIPERWARE HAS BEEN REMOVED. / YOUR SYSTEM IS CLEAN.
   */
  stepDeath(match) {
    const d = this.boss.dying; this.ambient(); this.stepSay();
    if (d === 2) { this.voice('death'); duckMusic(0.25); this.clearFx(match); this.wipe = null; this.cut = null; this.face = 'corrupted'; this.glitchK = 1; this.play('slump', { hold: true }); this.beatV = 2.5; this.say('NO. NO NO NO-', 30); sfx('glitch', 1, 0.5); for (const h of this.hands) h.busy = false; this.orb.tx = null; }
    if (d === DEATH.ask) { this.ask = { t: 0 }; this.glitchK = 0; sfx('popup', 1, 0.7); }
    if (this.ask) this.ask.t++;
    if (d === DEATH.click) { this.ask.click = true; sfx('menu', 1, 1.2); sfx('ding', 0.8, 1.0); }
    if (d === DEATH.del[0]) { this.ask = null; this.bigBar = { text: 'DELETING WIPERWARE...', t: 0, n: DEATH.del[1] - DEATH.del[0] }; this.beatV = 1.4; }
    if (this.bigBar) this.bigBar.t++;
    if (d > DEATH.del[0] && d <= DEATH.del[1]) {
      this.shown = 1 - (d - DEATH.del[0]) / (DEATH.del[1] - DEATH.del[0]);
      const top = this.by - 165, y = lerp(top, this.by + 200, 1 - this.shown);
      for (let i = 0; i < 4; i++) this.pix.push({ x: (Math.random() - 0.5) * 220, y, vx: (Math.random() - 0.5) * 2, vy: -1 - Math.random() * 2.5, life: 50 + Math.random() * 40, s: 3 + Math.random() * 5, c: [0x9e1018, 0xff3a3a, 0xd9ccaa, 0x141416][i % 4] });
      if (d % 6 === 0) sfx('glitch', 0.35, 0.6 + Math.random() * 0.8);
      if (this.shown < 0.8 && !this.handsDropped) { this.handsDropped = true; for (const h of this.hands) { h.busy = true; h.k = 0.05; h.ty = 30; h.trot = Math.PI / 2; h.kind = 'open'; } sfx('clang', 0.8, 0.7); }
      if (this.shown < 0.7 && !this.orbGone) { this.orbGone = true; const O = this.orb; for (let i = 0; i < 30; i++) { const q = Math.random() * Math.PI * 2; match.particles.push({ x: O.x, y: O.y, vx: Math.cos(q) * 4, vy: Math.sin(q) * 4, life: 40, color: [0xff4a50, 0x5a1020, 0xffffff][i % 3], size: 3, grav: 0.1 }); } sfx('glass', 1, 0.8); }
      if (this.shown < 0.55 && !this.heartFall) { const h = this.heartAt(); this.heartFall = { x: h.x, y: h.y, vy: 0, beats: 0, t: 0 }; match.children.bringToTop(this.heartIm); }   // (in front of the board it lands on)
      if (this.shown < 0.3) for (const h of this.hands) h.gone = true;
    }
    const F = this.heartFall;
    if (F) {
      F.t++;
      if (F.y < -14) { F.vy += 0.35; F.y = Math.min(-14, F.y + F.vy); if (F.y === -14) { sfx('bighit', 0.6, 0.9); match.shake(4, 4); this.impact(match, F.x, 0); } }
      else if (F.beats < 3 && F.t % 50 === 0) { F.beats++; F.pump = 1; sfx('bighit', 0.5 - F.beats * 0.1, 0.45); }
      if (F.pump) F.pump = Math.max(0, F.pump - 0.06);
      if (F.beats >= 3 && F.t % 50 === 30) F.dead = true;
    }
    if (d === DEATH.del[1] + 1) { this.bigBar = null; this.shown = 0; }
    if (d === DEATH.gone) this.say('WIPERWARE HAS BEEN REMOVED.', 50);
    if (d >= DEATH.n - 4) duckMusic(1);                                    // (the music back up as the results come)
    if (d === DEATH.clean) { this.say('YOUR SYSTEM IS CLEAN.', 60); this.flash(0xffffff, 0.8); sfx('ding', 1, 0.8); }
  }

  /** You lost: he laughs, his screen laughing, arms up; his taunt is up on the screen (bossBase). */
  onGloat(match, t) {
    if (t === 1) { this.hush(); this.face = 'laughing'; this.faceT = 0; this.play('roar', { hold: true }); for (const h of this.hands) h.busy = false; }
    if (t % 120 === 1) sfx('laugh', 0.6, 0.55);
    this.ambient(); this.stepSay();
  }

  // ------------------------------------------------------------------ the dialogue pop-up and the screen layer
  /** Builds the dialogue pop-up and the cinema's screen layer (once). */
  ensureUI(match) {
    if (this.cinG) return;
    const s = match;
    this.cinG = s.add.graphics().setDepth(42);
    const T = (size, color = '#141418') => s.add.text(0, 0, '', { fontFamily: FONT, fontSize: size + 'px', color, wordWrap: { width: BOX.w - 60 }, lineSpacing: 4 }).setDepth(43).setVisible(false);
    this.sayTitle = T(7, '#ffffff'); this.sayText = T(8); this.bigT = T(8); this.termT = T(9, '#ff4a4a'); this.yesT = T(8);
    this.spamT = [];
    s.addUI(this.cinG, this.sayTitle, this.sayText, this.bigT, this.termT, this.yesT);
  }
  /** He says something: an error pop-up typed out (`life` frames after it's all out). */
  say(text, life = 60) { this.sayD = { text, t: 0, life: life + text.length * BOX.per }; if (this.match) this.ensureUI(this.match); }
  /** Moves the dialogue on a frame. */
  stepSay() { if (this.sayD && ++this.sayD.t > this.sayD.life) this.sayD = null; }

  /** A pop-up window on the screen layer: border, grey body, red title bar with ? and X, a skull icon. */
  uiWin(g, x, y, w, h, a = 1) {
    g.fillStyle(0x1e1e24, a); g.fillRect(x - 1, y - 1, w + 2, h + 2);
    g.fillStyle(0xd4d2ce, a); g.fillRect(x, y, w, h);
    g.fillStyle(0xffffff, a); g.fillRect(x + 1, y + 1, w - 2, 1);
    g.fillStyle(0xd6161e, a); g.fillRect(x + 3, y + 3, w - 6, 11);
    for (const bx of [w - 26, w - 14]) { g.fillStyle(0xd4d2ce, a); g.fillRect(x + bx, y + 4, 10, 9); }
    g.fillStyle(0x141418, a); g.fillCircle(x + 16, y + 28, 6); g.fillRect(x + 12, y + 32, 8, 4);
    g.lineStyle(2, 0x141418, a); g.lineBetween(x + 8, y + 38, x + 24, y + 44); g.lineBetween(x + 24, y + 38, x + 8, y + 44);
  }

  /** The cinema's drawing (every frame): the entrance's terminal and pop-up flood, the letterbox, the big bars, the
   *  delete question, his screen booting, and his dialogue pop-up. */
  drawCinema() {
    if (!this.cinG) return;
    const g = this.cinG; g.clear();
    for (const o of [this.sayTitle, this.sayText, this.bigT, this.termT, this.yesT]) o.setVisible(false);
    const it = this.intro && this.introPhase && this.introPhase().ph === 'enter' ? this.introT || 0 : -1;
    if (it >= 0 && it < INTRO.close) {                                 // the dark, the terminal, the flood
      const fade = it < INTRO.spam ? 1 : Math.max(0, 1 - (it - INTRO.spam) / 60);
      g.fillStyle(0x000000, fade); g.fillRect(0, 0, VIEW_W, VIEW_H);
      const cmd = 'C:\\> RUN WIPERWARE.EXE', n = Math.min(cmd.length, Math.floor(it / 3));
      let txt = cmd.slice(0, n) + (Math.floor(it / 15) % 2 ? '_' : '');
      if (it > INTRO.type) txt = cmd + '\nLOADING... ' + Math.min(100, Math.floor((it - INTRO.type) / (INTRO.spam - INTRO.type) * 100)) + '%';
      this.termT.setVisible(fade > 0.1).setText(txt).setPosition(40, 150).setAlpha(fade);
      for (const p of this.spam || []) { const k = Math.min(1, p.t / 6); this.uiWin(g, p.x - 50 * k, p.y - 24 * k, 100 * k, 48 * k); }
    }
    if (it >= INTRO.boot[0] && it < INTRO.boot[1] && this.topG) {        // his screen booting: a loading bar on it
      const s = this.screenAt(), k = (it - INTRO.boot[0]) / (INTRO.boot[1] - INTRO.boot[0]);
      this.topG.fillStyle(0x07020a, 0.9); this.topG.fillRect(s.x - 30, s.y + 4, 60, 8); this.topG.fillStyle(0xff3030, 1); this.topG.fillRect(s.x - 28, s.y + 6, 56 * k, 4);
    }
    if (this.cut) { const b = Math.min(28, this.cut.t * 2); g.fillStyle(0x000000, 1); g.fillRect(0, 0, VIEW_W, b); g.fillRect(0, VIEW_H - b, VIEW_W, b); }
    if (this.glitchK > 0) for (let i = 0; i < 6; i++) { g.fillStyle([0xff2a2a, 0x000000, 0x30e0ff][i % 3], 0.35); g.fillRect(Math.random() * 40 - 20, Math.random() * VIEW_H, VIEW_W, 2 + Math.random() * 8); }
    const BB = this.bigBar;
    if (BB) {                                                            // a big progress pop-up in the middle
      const w = 300, h = 66, x = (VIEW_W - w) / 2, y = 96, k = Math.min(1, BB.t / BB.n);
      this.uiWin(g, x, y, w, h);
      g.fillStyle(0x141418, 1); g.fillRect(x + 40, y + 42, w - 56, 12); g.fillStyle(0xd6161e, 1); g.fillRect(x + 42, y + 44, (w - 60) * k, 8);
      this.bigT.setVisible(true).setText(BB.text + '  ' + Math.floor(k * 100) + '%').setPosition(x + 40, y + 22).setWordWrapWidth(w - 50);
    }
    if (this.ask) {                                                      // DELETE WIPERWARE? [YES] [YES] - and the cursor that clicks
      const w = 320, h = 84, x = (VIEW_W - w) / 2, y = 90, k = Math.min(1, this.ask.t / 8);
      this.uiWin(g, x, y, w, h, k);
      this.bigT.setVisible(true).setText('ARE YOU SURE YOU WANT TO DELETE WIPERWARE?').setPosition(x + 40, y + 22).setWordWrapWidth(w - 50).setAlpha(k);
      for (const bx of [x + 90, x + 190]) { g.fillStyle(this.ask.click && bx > x + 100 ? 0xd6161e : 0xbcbab6, k); g.fillRect(bx, y + 58, 60, 18); g.lineStyle(1, 0x141418, k); g.strokeRect(bx, y + 58, 60, 18); }
      this.yesT.setVisible(true).setText('YES          YES').setPosition(x + 106, y + 63).setAlpha(k);
      const q = ease((this.ask.t - 20) / 60), cx = lerp(40, x + 226, q), cy = lerp(VIEW_H - 40, y + 70, q);
      const pts = [[0, 0], [0, 15], [4, 11], [7, 18], [9, 17], [6, 10], [11, 10]].map(([px, py]) => ({ x: cx + px, y: cy + py }));
      g.fillStyle(0xffffff, 1); g.fillPoints(pts, true); g.lineStyle(1, 0x000000, 1); g.strokePoints(pts, true);
    }
    const D = this.sayD;                                                 // his dialogue: an error pop-up typing
    if (D) {
      const x = (VIEW_W - BOX.w) / 2, y = BOX.y - (this.cut ? 6 : 0), a = Math.min(1, D.t / 5, (D.life - D.t) / 10);
      this.uiWin(g, x, y, BOX.w, BOX.h, a);
      this.sayTitle.setVisible(true).setText('WIPERWARE.EXE').setPosition(x + 7, y + 5).setAlpha(a);
      const n = Math.floor(D.t / BOX.per);
      this.sayText.setVisible(true).setText(D.text.slice(0, n)).setPosition(x + 36, y + 22).setAlpha(a);
      if (n < D.text.length && D.t % 2 === 0 && D.text[n] !== ' ') sfx('menu', 0.12, 1.4 + Math.random() * 0.8);
    }
    if (this.heartFall && this.topG) {                                    // his heart on the board after he's gone
      const F = this.heartFall; this.heartIm.setVisible(true).setPosition(F.x, F.y).setScale(1.25 * (1 + (F.pump || 0) * 0.2)).setTint(F.dead ? 0x6a5a5a : 0xffffff);
    }
  }
}


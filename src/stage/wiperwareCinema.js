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
import { WIPER_FRAMES as WF } from './wiperwareFrames.js';
import { VOICE_MOUTH, VOICE_RATE } from './wiperwareVoice.js';

// the entrance (frames into ENTER): the terminal types, the pop-up flood, he rises, his screen boots, his hands and
// orb arrive, his three lines
const INTRO = { n: 560, type: 90, spam: 140, close: 220, rise: [226, 300], boot: [300, 346], hands: 352, orb: 396, l1: 410, l2: 466, l3: 520 };
// FORMAT C: (frames)
const FMT = { n: 620, angry: 70, reach: 150, grab: 190, apart: 226, crush: 250, glare: 300, laugh: 392, rip: 450, see: 500 };   // (crush = the RAM sticks bashed together; glare = THE GLARE infects the board - wiperwareInfect.js)
// FULL SYSTEM WIPE (frames)
// FULL SYSTEM WIPE's cutscene: the crash, NOT RESPONDING, the quiet, ...JUST KIDDING, the wipe starts (`start`), then
// Mason's clip (assets/audio/wiperware/wipe.ogg, from `voice`, 8.1 s) with the camera cutting in its pauses (`shots`:
// frames after `voice` - his screen pushing in, the world deleting, his heart, his screen up close), then a 3-2-1
// countdown (`count`, `beat` frames a number) and WIPE. at `go`
const WIPECUT = { n: 900, freeze: 50, quiet: 150, joke: 196, start: 270, voice: 282, shots: [126, 228, 348], count: 782, beat: 32, go: 878 };
// his death (frames): the question, the click, the deleting, his heart's last beats, the last lines
// his death, cut to Mason's 12.4 s death clip (it starts on frame 2: clip second t = frame (t * 60 + 2)): `drop` = the
// picture drops out in its first silence, `ask` / `click` = the pop-up and the click on the hit after the next
// silence, `del` = erased from the feet up to `head` (the fraction left: his head), `hands` / `orb` / `heart` on its
// hits, `beats` = the heart's last three beats, `stop` = it stops, `headCam` / `fear` / `flat` = only his head, `headGo`
// + `headLen` = the head deleted (the clip ends ~746), `gone` / `clean` = the last lines; `n` = all of it
const DEATH = { n: 870, drop: 132, ask: 150, click: 224, del: [226, 520], head: 0.34, hands: 278, orb: 356, heart: 407, beats: [440, 473, 527],
  stop: 544, headCam: 560, fear: 658, flat: 700, headGo: 722, headLen: 14, gone: 760, clean: 812 };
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
    this.startOrigin(match);   // (first: how he came to be - wiperwareOrigin.js)
  }
  /** The freeze card's words. */
  introCard() { return { name: 'WIPERWARE', title: 'THE LAST PROCESS' }; }
  /** One frame of the intro (the arena's step doesn't run during it): he moves too. */
  introStep(match) {
    if (this.origin) { if (this.originStep(match)) this.endOrigin(match); return false; }   // (the prologue first; his entrance waits)
    this.ambient(); this.stepSay(); this.stepSpam(); return BossArena.prototype.introStep.call(this, match);
  }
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
    const B = this.boss;
    if (!this.cut && B && B.dying && this.dshot && this.ccam) {                                // his death: its own shots (a snap = a hard cut)
      const w = this.dshot, k = this.dsnap ? 1 : 0.06; this.dsnap = false;
      this.ccam = { x: lerp(this.ccam.x, w.x, k), y: lerp(this.ccam.y, w.y, k), zoom: lerp(this.ccam.zoom, w.zoom, k) };
      return { ...this.ccam, exact: true };
    }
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
    if (this.stareT > 0) { this.stareT = 0; duckMusic(1); }   // (THE CREEP's stare ends)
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
    if (this.clearDecay) this.clearDecay();
    if (this.clearOrb) this.clearOrb();          // (the orb's attacks cut short: satellites back on its ring)
    if (this.clearWare) this.clearWare(match);   // (WIPERWARE.EXE cut short: everyone back out on the board)
  }
  /** PHASE II at PHASE.format (bossBase's rage): FORMAT C:. */
  onRage(match) { if (this.wantsTV(match)) { this.startAbsorb(match); return; } this.startCut(match, 'format', FMT.n, () => this.formatNow(match)); }   // (a computer / video-game costume: THE POP-UP HEART instead - wiperwareTV.js)
  /** FORMAT C:'s end state: no RAM sticks, his ribs gone, his heart open - phase 2. */
  formatNow(match) {
    this.ph = 2; this.open = true; this.ramOn = false; this.fmtK = 1; this.ramIm.forEach((im) => im.setVisible(false)); this.infectNow(); this.face = this.restFace(); this.layout(match);
  }
  /** PHASE III at PHASE.wipe: FULL SYSTEM WIPE. */
  startWipe(match) { this.startCut(match, 'wipe', WIPECUT.n, () => this.wipeNow(match)); this.ph = 3; }
  /** FULL SYSTEM WIPE's end state: phase 3, the wipe counting. */
  wipeNow() {
    this.ph = 3; this.set = 'wipe'; this.wipeK0 = 0.35; this.fmtK = 1; this.face = this.restFace(); this.play('idle');   // (his WIPE look: the cape gone)
    const T = this.boss ? this.boss.cfg.tier : 0;
    this.wipe = { t: 0, n: WIPE.secs[Math.max(0, Math.min(2, T))] * 60 };
  }

  /** One frame of a cutscene (MatchScene, while `cut` is set). */
  cutStep(match) {
    const C = this.cut, t = ++C.t, once = (k, at, fn) => { if (t >= at && !C.once.has(k)) { C.once.add(k); fn(); } };
    this.ambient(); this.stepSay(); this.stepFx(match, null);
    const s = this.screenAt(), hp = this.heartAt();
    if (C.kind === 'format') {
      C.shot = t < FMT.reach ? { x: s.x, y: s.y + 20, zoom: 2.2 } : t < FMT.glare ? { x: 0, y: -130, zoom: 0.95 } : t < FMT.laugh ? { x: 0, y: -80, zoom: 0.85 } : t < FMT.rip - 6 ? { x: s.x, y: s.y + 20, zoom: 2.0 } : t < FMT.see + 40 ? { x: hp.x, y: hp.y, zoom: 2.4 } : { x: 0, y: -160, zoom: 1.3 };
      if (this.glare) this.stepGlare(match);
      once('err', 1, () => { this.play('slump', { hold: true }); this.face = 'corrupted'; this.say('ERROR. ERROR. ERR-', 30); sfx('glitch', 1, 0.6); this.glitchK = 1; });
      if (t < FMT.angry && t % 9 === 0) { sfx('glitch', 0.4, 0.5 + Math.random()); match.shake(3, 4); }
      once('angry', FMT.angry, () => { this.glitchK = 0; this.play('roar', { hold: true }); this.face = 'furious'; this.say('YOU ARE TAKING UP TOO MUCH SPACE.', 40); sfx('roar', 1, 0.7); match.shake(10, 20); });
      once('reach', FMT.reach, () => { this.play('idle'); this.hands.forEach((h) => this.aimHand(h, h.s * 165, -150, Math.PI / 2, 'open', 0.08)); sfx('servo', 1, 0.6); });
      once('grab', FMT.grab, () => { this.hands.forEach((h) => { h.kind = 'fist'; this.aimHand(h, h.s * 235, -150, Math.PI / 2, 'fist', 0.1); }); sfx('clang', 0.9, 0.8); this.ramGrab = true; this.bigBar = { text: 'DELETING RAM...', t: 0, n: FMT.crush - FMT.grab }; });   // (he grabs the sticks and pulls them wide...)
      once('apart', FMT.apart, () => { this.hands.forEach((h) => this.aimHand(h, h.s * 24, -128, Math.PI / 2, 'fist', 0.3)); sfx('servo', 1, 1.4); });   // (...then BASHES them together)
      if (this.ramGrab) this.ramIm.forEach((im, i) => { const h = this.hands[i]; im.setPosition(h.x - 72 + Math.sin(t) * 2, h.y + 30); });
      once('sweep', FMT.crush + 8, () => { this.sweep = { t: 0, n: FMT.glare - FMT.crush - 12, dir: 'v', col: 0xff2020, text: 'FORMATTING SECTOR ZERO', set: (k) => { this.fmtK = k; } }; sfx('dialup', 0.5, 0.7); sfx('rumble', 0.8, 0.5); });   // THE STAGE FORMATS: a red line sweeps down the screen, the void turns on alert behind it
      once('crush', FMT.crush, () => {
        this.ramGrab = false; this.ramIm.forEach((im) => im.setVisible(false)); this.ramOn = false; this.layout(match); this.bigBar = null;
        this.flash(0xffffff, 0.6);
        for (let n = 0; n < 2; n++) for (let i = 0; i < 30; i++) match.particles.push({ x: (Math.random() - 0.5) * 70, y: -128 + 30 + (Math.random() - 0.5) * 30, vx: (Math.random() - 0.5) * 5, vy: -Math.random() * 4, life: 50 + Math.random() * 30, color: [0x1e5a34, 0xd0a03c, 0x1d1c22][i % 3], size: 3, grav: 0.2 });
        sfx('glass', 1, 0.6); sfx('bighit', 1, 0.5); sfx('clang', 1, 0.6); match.shake(16, 14); this.hands.forEach((h) => this.aimHand(h, h.s * 150, -90, -Math.PI / 2, 'claw', 0.07));
      });
      once('glare', FMT.glare, () => { this.play('lean', { hold: true }); this.face = 'scanning'; this.startGlare(); this.flash(0xff2020, 0.4); sfx('buzz', 1, 0.7); sfx('rumble', 0.9, 0.5); this.say('INFECTING SECTOR ZERO...', 30); });   // THE GLARE: a beam from his screen sweeps the board
      once('laugh', FMT.laugh, () => { this.play('roar', { hold: true }); this.face = 'laughing'; this.say('ENJOY THE FLOOR. HAHAHAHA.', 40); sfx('laugh', 1, 0.55); sfx('laugh', 0.6, 0.8); match.shake(8, 16); });
      once('rip', FMT.rip, () => {
        this.open = true; this.beatV = 3; this.flash(0xffffff, 0.7); sfx('clang', 1, 0.5); sfx('bighit', 1, 0.45); sfx('roar', 0.9, 0.5); match.shake(16, 24);
        for (let i = 0; i < 16; i++) match.particles.push({ x: hp.x + (Math.random() - 0.5) * 50, y: hp.y + (Math.random() - 0.5) * 60, vx: (Math.random() - 0.5) * 9, vy: -2 - Math.random() * 5, life: 70, color: 0x8a8a96, size: 4, grav: 0.3 });
        this.hands.forEach((h) => this.aimHand(h, h.s * 230, -150, h.s > 0 ? -0.4 : Math.PI + 0.4, 'claw', 0.1));
      });
      once('see', FMT.see, () => { this.hands.forEach((h) => { h.busy = false; }); this.face = 'laughing'; this.say('THERE. NOW YOU CAN SEE IT. GO ON. TRY.', 50); sfx('laugh', 0.7, 0.6); });
    } else if (C.kind === 'decay') {
      this.decayCut(match, C, t, once);
    } else if (C.kind === 'wipe') {
      this.wipeCut(match, C, t, once, s);
    } else if (C.kind === 'absorb') {
      this.absorbCut(match, C, t, once);   // THE POP-UP HEART's way in (wiperwareTV.js)
    } else if (C.kind === 'eject') {
      this.ejectCut(match, C, t, once);    // ...and out
    } else if (C.kind === 'kill') {
      this.killCut(match, C, t, once);   // THE FINAL KILL (wiperwareKill.js)
    }
    if (this.bigBar) this.bigBar.t++;
    if (this.sweep) { const W = this.sweep; W.t++; W.set(Math.min(1, W.t / W.n)); if (W.t >= W.n + 10) this.sweep = null; }
    if (t >= C.n) this.endCut(match);
  }
  /**
   * FULL SYSTEM WIPE (the cutscene before the bar starts counting): CRITICAL ERROR, NOT RESPONDING, the quiet, ...JUST
   * KIDDING, INITIATING FULL SYSTEM WIPE (the world starts deleting) - then Mason's clip, his talking face mouthing it,
   * the camera CUTTING in the clip's pauses (WIPECUT.shots): a slow push in on his screen, a wide drifting shot of the
   * world deleting, his heart pounding with his voice, his screen up close; the loud parts shake the picture, flash it
   * red and tear it. Then the music drops out: 3 - 2 - 1 in huge red numbers over the arena, a tick on each, and WIPE.
   */
  wipeCut(match, C, t, once, s) {
    const W = WIPECUT, hp = this.heartAt(), u = t - W.voice;
    const shot = (x, y, zoom, snap = false) => { C.shot = { x, y, zoom }; if (snap) C.snap = true; };
    if (t < W.joke) shot(s.x, s.y + 30, 2.0); else if (t < W.voice) shot(0, -140, 0.9);
    once('crash', 1, () => { this.play('slump', { hold: true }); this.face = 'corrupted'; this.glitchK = 1; this.say('CRITICAL ERROR.', 30); sfx('glitch', 1, 0.4); sfx('bighit', 0.8, 0.4); match.shake(10, 12); });
    once('nr', W.freeze, () => this.say('WIPERWARE IS NOT RESPONDING.', 40));
    if (t > W.freeze && t < W.quiet && t % 11 === 0) sfx('buzz', 0.3, 0.5 + Math.random() * 0.3);
    once('quiet', W.quiet, () => { this.face = 'blank'; this.glitchK = 0; this.beatV = 0.3; });
    once('joke', W.joke, () => { this.face = 'laughing'; this.play('roar', { hold: true }); this.beatV = 3; this.say('...JUST KIDDING.', 40); sfx('laugh', 1, 0.55); sfx('roar', 0.9, 0.6); match.shake(14, 24); });
    once('start', W.start, () => {
      this.bigBar = { text: 'INITIATING FULL SYSTEM WIPE', t: 0, n: 80 }; sfx('dialup', 0.6, 0.8); this.flash(0xff2020, 0.5);
      this.set = 'wipe'; this.play('roar', { hold: true });                                       // his cape bursts: the WIPE look (no cape, chunks of him deleting)
      this.sweep = { t: 0, n: 70, dir: 'h', col: 0xffffff, text: 'DELETING WORLD...', set: (k) => { this.wipeK0 = 0.35 * k; } };   // and the world starts deleting: a white line sweeps across, wireframe behind it
      for (let i = 0; i < 140; i++) { const q = Math.random() * Math.PI * 2, v = 2 + Math.random() * 7; this.pix.push({ x: (Math.random() - 0.5) * 120, y: this.by + 40 + Math.random() * 120, vx: Math.cos(q) * v, vy: Math.sin(q) * v - 2, life: 60 + Math.random() * 50, s: 4 + Math.random() * 6, c: [0x9e1018, 0xff3a3a, 0x4a060a, 0x141416][i % 4] }); }
    });
    once('voice', W.voice, () => { this.sayD = null; this.bigBar = null; this.play('idle'); this.voice('wipe'); duckMusic(0.2); shot(s.x, s.y + 24, 1.5, true); this.flash(0xff2020, 0.4); sfx('glitch', 0.8, 0.5); });
    if (u >= 0 && t < W.count) {                                                      // HIS SPEECH: the camera cuts in its pauses
      const lvl = +(VOICE_MOUTH.wipe[Math.floor(u / (60 / VOICE_RATE))] || 0), [a, b, c] = W.shots;
      const cut = (k) => once('shot' + k, W.voice + W.shots[k], () => { this.flash(k === 1 ? 0xffffff : 0xff2020, 0.45); sfx('glitch', 0.7, 0.4 + k * 0.2); sfx('bighit', 0.5, 0.5); match.shake(6, 6); C.snap = true; });
      cut(0); cut(1); cut(2);
      if (u < a) shot(s.x, s.y + 24, 1.5 + 1.1 * (u / a));                                                          // 1: pushing in on his screen
      else if (u < b) shot(-70 + 140 * ((u - a) / (b - a)), -120, 0.82);                                           // 2: wide, drifting - the world deleting
      else if (u < c) { shot(hp.x, hp.y, 2.2 + 0.2 * ((u - b) / (c - b))); this.beatV = 1 + lvl * 1.2; }            // 3: his heart, pounding with his voice
      else shot(s.x + (lvl >= 2 ? (Math.random() - 0.5) * 4 : 0), s.y + 16, 3.0);                                   // 4: his screen, right up close
      this.vignK = 0.25 + lvl * 0.2;
      this.glitchK = lvl >= 2 && u % 14 < 3 ? 1 : 0;
      if (lvl >= 2 && u % 8 === 0) { match.shake(3, 4); this.flash(0xff2020, 0.1); }
      if (u >= a && u < b && u % 3 === 0) this.pix.push({ x: (Math.random() - 0.5) * 600, y: -40 - Math.random() * 200, vx: (Math.random() - 0.5) * 2, vy: -1 - Math.random() * 2, life: 60, s: 3 + Math.random() * 4, c: [0x9e1018, 0xff3a3a, 0xd9ccaa][u % 3] });
      if (u === b - a + 20) this.play('roar', { hold: true });
      if (u === c) this.play('idle');
    }
    once('count', W.count, () => { this.glitchK = 0; this.vignK = 0.5; duckMusic(0.05); shot(0, -130, 1.0, true); this.play('roar', { hold: true }); });
    if (t >= W.count && t < W.go) {                                                   // 3 - 2 - 1
      const i = Math.floor((t - W.count) / W.beat), k = (t - W.count) % W.beat;
      this.cdown = { text: String(3 - i), k: k / W.beat };
      if (k === 0) { sfx('clocktick', 1, 0.8 - i * 0.1); sfx('bighit', 0.7, 0.4); match.shake(8 + i * 3, 8); this.flash(0xff2020, 0.35); C.shot = { x: 0, y: -130, zoom: 1.0 + i * 0.12 }; C.snap = true; }
    }
    once('go', W.go, () => { this.cdown = { text: 'WIPE.', k: 0, go: true }; sfx('bighit', 1, 0.35); sfx('glitch', 1, 0.4); sfx('dialup', 0.6, 0.6); this.flash(0xffffff, 0.8); match.shake(20, 24); this.face = 'laughing'; });
    if (this.cdown && this.cdown.go) this.cdown.k = (t - W.go) / (W.n - W.go);
  }
  /** A fresh press skips the rest of a cutscene. */
  skipCut(match) { this.endCut(match); }
  /** The cutscene's over: its end state, and the phase's name card. */
  endCut(match) {
    const C = this.cut; if (!C) return;
    this.cut = null; this.glitchK = 0; this.bigBar = null; this.ramGrab = false; this.sayD = null; this.sweep = null; this.cdown = null; this.vignK = 0; C.now();
    if (C.kind === 'kill') { for (const h of this.hands) h.busy = false; this.play('idle'); return; }
    if (C.kind === 'eject') { for (const h of this.hands) h.busy = false; this.play('idle'); this.absorbK = 0; this.blackK = 0; this.tvBlueScreen(0); duckMusic(1); return; }   // (spat out: FULL SYSTEM WIPE starts next frame)
    if (C.kind === 'absorb') { this.stClear(); this.showFighters(match, true); this.absorbK = 0; this.blackK = 0; duckMusic(1); this.startCard(match, { name: 'THE POP-UP HEART', title: 'INSIDE THE MACHINE', tag: '-  SECRET PHASE  -' }); this.play('idle'); return; }   // (THE FINAL KILL: `now` was the KO - no card)
    if (C.kind === 'wipe') { duckMusic(1); if (this.voiceSnd && this.voiceSnd.key === 'wwv_wipe') this.hush(); }   // (skipped: his clip stops with it)
    for (const h of this.hands) h.busy = false;
    this.play('idle');
    this.startCard(match, C.kind === 'format' ? { name: 'WIPERWARE', title: 'FORMAT C:', tag: '-  PHASE II  -' } : C.kind === 'decay' ? { name: 'WIPERWARE', title: 'DECAY MODE', tag: '-  TRUE FINAL FORM  -' } : { name: 'WIPERWARE', title: 'FULL SYSTEM WIPE', tag: '-  FINAL PHASE  -' });
  }

  // ------------------------------------------------------------------ his death
  /** How long his death lasts. */
  deathLen() { return DEATH.n; }
  /**
   * HIS DELETION, cut to Mason's death clip (it starts on frame 2; DEATH's frames sit on its loud hits and silences):
   * CRASH - letterboxed, close on his screen, his angry TALKING face mouthing the clip, the picture tearing on every
   * loud beat, his claws clutching his head; the picture DROPS OUT in the clip's first silence; ARE YOU SURE YOU WANT
   * TO DELETE WIPERWARE? [YES] [YES] - the cursor crawls over in the next silence and CLICKS on the hit after it;
   * DELETING WIPERWARE... wide - he's erased FROM THE FEET UP in a spray of pixels, his hands burst apart, the orb
   * shatters, his heart is torn out and falls onto the board (the camera follows it), beats on three hits and STOPS
   * (FLATLINE on his screen); then only his head is left, still talking, close up - FEAR - FLATLINE - and the head is
   * deleted in a white flash. WIPERWARE HAS BEEN REMOVED. / YOUR SYSTEM IS CLEAN.
   */
  stepDeath(match) {
    const d = this.boss.dying, D = DEATH; this.ambient(); this.stepSay();
    const lvl = +(VOICE_MOUTH.death[Math.floor(Math.max(0, d - 2) / (60 / VOICE_RATE))] || 0);   // (how loud the clip is right now)
    const s = this.screenAt(), shot = (x, y, zoom, snap = false) => { this.dshot = { x, y, zoom }; if (snap) this.dsnap = true; };
    if (d === 2) {
      this.voice('death'); duckMusic(0.25); this.clearFx(match); this.wipe = null; this.cut = null; this.ensureUI(match);
      this.dyingBars = true; this.glitchK = 1; this.play('slump', { hold: true }); this.beatV = 2.5; sfx('glitch', 1, 0.5);
      this.orb.tx = null; this.ccam = this.ccam || { x: s.x, y: s.y, zoom: 1 }; shot(s.x, s.y + 24, 2.0, true);
    }
    if (d < D.drop) {                                                       // CRASH: tearing on the beat, claws at his head
      this.glitchK = lvl >= 2 ? 1 : 0;
      if (lvl >= 2 && d % 4 === 0) { match.shake(lvl * 3, 4); this.flash(0xff2020, 0.12); }
      if (d % 30 === 2) this.play(d % 60 === 2 ? 'roar' : 'slump', { hold: true });
      for (const h of this.hands) this.aimHand(h, s.x + h.s * (66 + Math.sin(d * 0.4 + h.s) * 8), s.y + 14 + Math.cos(d * 0.3) * 8, Math.atan2(-8, -h.s), 'claw', 0.18);
      shot(s.x + (lvl >= 2 ? (Math.random() - 0.5) * 6 : 0), s.y + 24, 2.0 + d / D.drop * 0.3);
    }
    if (d === D.drop) { this.blackout = D.ask - D.drop; this.glitchK = 0; sfx('buzz', 0.4, 0.5); }   // the picture drops out in the silence
    if (this.blackout > 0) this.blackout--;
    if (d === D.ask) { this.ask = { t: 0 }; for (const h of this.hands) this.aimHand(h, h.s * 150, -170, -Math.PI / 2 + h.s * 0.6, 'open', 0.08); this.play('idle'); sfx('popup', 1, 0.7); shot(s.x, s.y - 70, 1.3, true); }   // (his face below the pop-up)
    if (this.ask) this.ask.t++;
    if (d === D.click) { this.ask.click = true; sfx('menu', 1, 1.2); sfx('ding', 0.8, 1.0); this.flash(0xffffff, 0.5); match.shake(6, 6); }
    if (d === D.del[0]) { this.ask = null; this.bigBar = { text: 'DELETING WIPERWARE...', t: 0, n: D.headGo - D.del[0] }; this.beatV = 1.4; this.play('roar', { hold: true }); shot(0, -110, 0.95, true); }   // (screaming, head thrown back: the head stays above the line he's erased to)
    if (this.bigBar) this.bigBar.t++;
    if (d > D.del[0] && d <= D.headGo + D.headLen) {                        // erased from the feet up
      const k = d <= D.del[1] ? (d - D.del[0]) / (D.del[1] - D.del[0]) : 1;
      this.shown = d < D.headGo ? lerp(1, D.head, k) : lerp(D.head, 0, (d - D.headGo) / D.headLen);
      const B = WF['body_' + this.bodyKey()], row = B.cell[1] * this.shown, y = this.by + (row - (B.origin[1] - B.off[1])) * 2;
      for (let i = 0; i < (d >= D.headGo ? 10 : 4); i++) this.pix.push({ x: (Math.random() - 0.5) * (d >= D.headGo ? 130 : 230), y, vx: (Math.random() - 0.5) * 2.5, vy: -1 - Math.random() * 2.5, life: 50 + Math.random() * 40, s: 3 + Math.random() * 5, c: [0x9e1018, 0xff3a3a, 0xd9ccaa, 0x141416][i % 4] });
      if (d % 6 === 0) sfx('glitch', 0.3 + lvl * 0.1, 0.6 + Math.random() * 0.8);
      if (d < D.heart) shot(0, -110 - k * 30, 0.95 + k * 0.2);
    }
    if (d === D.hands) for (const h of this.hands) {                       // his hands burst apart
      const c = this.handC(h); h.gone = true; h.busy = true; sfx('glass', 0.8, 1.2); match.shake(6, 6);
      for (let i = 0; i < 26; i++) { const q = Math.random() * Math.PI * 2, v = 1 + Math.random() * 4; this.pix.push({ x: c.x, y: c.y, vx: Math.cos(q) * v, vy: Math.sin(q) * v - 1, g: 0.12, life: 50 + Math.random() * 30, s: 3 + Math.random() * 4, c: [0x2a2a30, 0xff3a3a, 0x8a8a96][i % 3] }); }
    }
    if (d === D.orb && !this.orbGone) { this.orbGone = true; const O = this.orb; for (let i = 0; i < 30; i++) { const q = Math.random() * Math.PI * 2; match.particles.push({ x: O.x, y: O.y, vx: Math.cos(q) * 4, vy: Math.sin(q) * 4, life: 40, color: [0xff4a50, 0x5a1020, 0xffffff][i % 3], size: 3, grav: 0.1 }); } sfx('glass', 1, 0.8); this.flash(0xff4040, 0.2); }
    if (d === D.heart) { const h = this.heartAt(); this.heartFall = { x: h.x, y: h.y, vy: -4, beats: 0, t: 0 }; match.children.bringToTop(this.heartIm); sfx('bighit', 0.9, 0.6); match.shake(10, 10); this.flash(0xff2020, 0.35); shot(h.x, -60, 1.6, true); }   // torn out - in front of the board it lands on
    const F = this.heartFall;
    if (F) {
      F.t++;
      if (F.y < -14) { F.vy += 0.35; F.y = Math.min(-14, F.y + F.vy); if (F.y === -14) { sfx('bighit', 0.6, 0.9); match.shake(4, 4); this.impact(match, F.x, 0); } }
      if (D.beats.includes(d)) { F.beats++; F.pump = 1; sfx('bighit', 0.6 - F.beats * 0.12, 0.45); match.shake(5 - F.beats, 4); }
      if (F.pump) F.pump = Math.max(0, F.pump - 0.05);
      if (d === D.stop) { F.dead = true; this.faceLock = 'flatline'; sfx('buzz', 0.5, 0.4); }
      if (d === D.stop + 14) this.faceLock = null;
      if (d > D.heart && d < D.headCam) shot(F.x, -50, 1.6 + (d - D.heart) / 400);
    }
    if (d === D.headCam) shot(s.x, s.y + 10, 2.1, true);                     // only his head left, still talking
    if (d > D.headCam && d < D.headGo) shot(s.x, s.y + 10, 2.1 + (d - D.headCam) / 300);
    if (d === D.fear) { this.faceLock = 'fear'; this.glitchK = 0; }
    if (d === D.flat) { this.faceLock = 'flatline'; sfx('buzz', 0.6, 0.35); }
    if (d === D.headGo) { this.faceLock = null; this.glitchK = 1; sfx('glitch', 1, 0.4); }
    if (d === D.headGo + D.headLen) { this.shown = 0; this.bigBar = null; this.glitchK = 0; this.flash(0xffffff, 1); sfx('bighit', 1, 0.5); match.shake(14, 14); shot(0, -70, 1.1, true); }
    if (d === D.gone) this.say('WIPERWARE HAS BEEN REMOVED.', 50);
    if (d === D.clean) { this.say('YOUR SYSTEM IS CLEAN.', 60); this.flash(0xffffff, 0.8); sfx('ding', 1, 0.8); this.dyingBars = false; }
    if (d >= D.n - 4) duckMusic(1);                                        // (the music back up as the results come)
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
    this.cdT = s.add.text(0, 0, '', { fontFamily: FONT, fontSize: '88px', color: '#ff2a2a', stroke: '#14040a', strokeThickness: 10 }).setOrigin(0.5).setDepth(44).setVisible(false);   // (FULL SYSTEM WIPE's countdown)
    this.cdLabel = s.add.text(0, 0, 'FULL SYSTEM WIPE IN', { fontFamily: FONT, fontSize: '8px', color: '#ffffff', stroke: '#14040a', strokeThickness: 3 }).setOrigin(0.5).setDepth(44).setVisible(false);
    s.addUI(this.cinG, this.sayTitle, this.sayText, this.bigT, this.termT, this.yesT, this.cdT, this.cdLabel);
  }
  /** He says something: an error pop-up typed out (`life` frames after it's all out). */
  say(text, life = 60) { this.sayD = { text, t: 0, life: life + text.length * BOX.per }; if (this.match) this.ensureUI(this.match); }
  /** Moves the dialogue on a frame. */
  stepSay() {
    const D = this.sayD; if (!D) return;
    const n = Math.floor(D.t / BOX.per);
    if (n < D.text.length && D.t % 2 === 0 && D.text[n] !== ' ') sfx('menu', 0.12, 1.4 + Math.random() * 0.8);   // (the typing blips - here, once per frame of the game, not in the drawing)
    if (++D.t > D.life) this.sayD = null;
  }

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
    for (const o of [this.sayTitle, this.sayText, this.bigT, this.termT, this.yesT, this.cdT, this.cdLabel]) if (o) o.setVisible(false);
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
    if (this.cut || this.dyingBars) { const b = this.cut ? Math.min(28, this.cut.t * 2) : 28; g.fillStyle(0x000000, 1); g.fillRect(0, 0, VIEW_W, b); g.fillRect(0, VIEW_H - b, VIEW_W, b); }
    if (this.vignK > 0 && this.cut) {                                    // FULL SYSTEM WIPE: a red vignette breathing with his voice
      const v = this.vignK * (0.85 + 0.15 * Math.sin(this.t * 0.2));
      for (let i = 0; i < 6; i++) { const b = 10 + i * 10, a = v * (0.16 - i * 0.025); g.fillStyle(0xd0101a, a); g.fillRect(0, 28, b, VIEW_H - 56); g.fillRect(VIEW_W - b, 28, b, VIEW_H - 56); g.fillRect(0, 28, VIEW_W, b * 0.6); g.fillRect(0, VIEW_H - 28 - b * 0.6, VIEW_W, b * 0.6); }
      for (let y = 30; y < VIEW_H - 28; y += 3) { g.fillStyle(0x000000, 0.08); g.fillRect(0, y, VIEW_W, 1); }   // (scanlines)
    }
    if (this.cdown && this.cdT) {                                        // the countdown: huge red numbers punching in
      const D = this.cdown, sc = (D.sc || 1) * (D.go ? 1 + D.k * 0.3 : 1.9 - Math.min(1, D.k * 4) * 0.9), a = D.go ? Math.max(0, Math.min(1, (1 - D.k) / 0.4)) : Math.min(1, 1.4 - D.k);
      this.cdT.setVisible(true).setText(D.text).setScale(sc).setAlpha(a).setPosition(VIEW_W / 2 + (D.k < 0.15 ? (Math.random() - 0.5) * 6 : 0), VIEW_H / 2 - 10);
      g.fillStyle(0x000000, 0.55 * a); g.fillRect(0, VIEW_H / 2 - 62, VIEW_W, 104);
      g.fillStyle(0xff2020, 0.8 * a); g.fillRect(0, VIEW_H / 2 - 62, VIEW_W, 2); g.fillRect(0, VIEW_H / 2 + 40, VIEW_W, 2);
      if (!D.go) { this.cdLabel.setVisible(true).setAlpha(a).setPosition(VIEW_W / 2, VIEW_H / 2 - 52); }
    }
    if (this.blackout > 0) { g.fillStyle(0x000000, 1); g.fillRect(0, 0, VIEW_W, VIEW_H); if (this.blackout % 6 < 3) { g.fillStyle(0xff2020, 0.6); g.fillRect(0, VIEW_H / 2 - 1, VIEW_W, 2); } }   // (the picture dropped out)
    if (this.glitchK > 0) for (let i = 0; i < 6; i++) { g.fillStyle([0xff2a2a, 0x000000, this.decayed ? 0x6a0008 : 0x30e0ff][i % 3], 0.35); g.fillRect(Math.random() * 40 - 20, Math.random() * VIEW_H, VIEW_W, 2 + Math.random() * 8); }
    const BB = this.bigBar;
    if (BB) {                                                            // a big progress pop-up in the middle
      const w = 300, h = 66, x = (VIEW_W - w) / 2, y = this.boss && this.boss.dying ? 30 : 96, k = Math.min(1, BB.t / BB.n);   // (at the top during his death: the camera's on his head)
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
      const q = ease((this.ask.t - 8) / 62), cx = lerp(40, x + 226, q), cy = lerp(VIEW_H - 40, y + 70, q);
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
    }
    if (this.drawAnalog) this.drawAnalog(g);                            // (the stage-change sweeps and DECAY's test card - wiperwareDecay.js)
    if (this.heartFall && this.topG) {                                    // his heart on the board after he's gone
      const F = this.heartFall; this.heartIm.setVisible(true).setPosition(F.x, F.y).setScale(1.25 * (1 + (F.pump || 0) * 0.2)).setTint(F.dead ? 0x6a5a5a : 0xffffff);
    }
  }
}


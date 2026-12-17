// WIPERWARE's SECRET PHASE - THE POP-UP HEART (copied onto WiperwareBossStage at the bottom of wiperwareBossStage.js;
// a name used twice throws). If anyone in the fight wears a computer or video-game costume (src/data/computerSkins.js),
// FORMAT C: never happens: at PHASE.format he scans you - OH? YOU'RE ONE OF US. - THEN COME HOME. - and his screen
// becomes a vortex that sucks every fighter in (ABSORB). Phase 2 is fought INSIDE HIS SCREEN: his own desktop, the
// taskbar for a floor and two window title bars for ledges, against THE POP-UP HEART - a beating heart built out of
// pop-up windows (+ a pixel heart, its CORE, inside). Its health is his phase-2 health (the bar reads WIPERWARE // POP-UP
// HEART): each window takes TV.win.hp hits to close (and only does x TV.win.mult), and once TV.core.need of them are
// closed THE CORE IS EXPOSED (x TV.core.mult) for TV.core.open frames - then SYSTEM RESTORE reopens every window. Its
// attacks come out of the windows that are still open: ERROR CASCADE, HEARTBEAT, CLICK CLICK, ARE YOU SURE?,
// DRAG & DROP and BLUE SCREEN. At PHASE.wipe it dies (EJECT: every window closes, the core cracks and bursts, a blue
// screen, and you're spat back out of his cracked screen) and FULL SYSTEM WIPE starts as usual. All drawn in code.
import { VIEW_W, VIEW_H, FONT } from '../config.js';
import { sfx } from '../audio/sfx.js';
import { duckMusic } from '../audio/music.js';
import { isComputerSkin } from '../data/computerSkins.js';

// inside his screen: the floor (his taskbar), two window title bars as ledges, the heart (where it floats, how far it
// drifts, its grid of windows), the windows (hits to close one, damage they let through), THE CORE (damage while
// exposed, how long it stays exposed, the share of windows that must be closed, frames between windows reopening)
export const TV = {
  floor: [-300, 300], ledges: [[-245, -135, -96], [135, 245, -96]],
  heart: { y: -196, drift: 72, cell: [20, 15], cols: 11, rows: 10 },
  win: { hp: 2, mult: 0.6, heavy: 13 }, core: { mult: 1.9, open: 330, need: 0.6, restore: 3 },
};
// his attacks in there (two of the common ones twice, so BLUE SCREEN is rarer)
export const TV_PATTERN = ['hwave', 'hcascade', 'hpulse', 'hunseen', 'hcursor', 'hdialog', 'hwave', 'hdrag', 'hbsod', 'hcascade', 'hpulse', 'hunseen', 'hcursor'];
// ABSORB (frames): scanning, ONE OF US, COME HOME, the pull, gone, CONNECTING..., inside, the heart building, its first beat
const ABS = { n: 560, oneOfUs: 50, come: 128, pull: [150, 250], gone: 252, connect: 270, inside: 340, build: [372, 480], beat: 492 };
// EJECT (frames): the windows closing, the core cracking, bursting, the blue screen, spat out, landing
const EJ = { n: 290, close: [0, 96], crack: 100, burst: 134, bsod: [134, 180], out: 182, land: 240 };
// its colours
const COL = { desk: 0x2a0a10, deskHi: 0x3a1018, grid: 0x46141c, bar: 0xb8b4ac, barD: 0x6a665e, win: 0xd4d2ce, title: 0xd6161e, titleOff: 0x6a6a70, ink: 0x141418, core: 0xff2a4a, coreHi: 0xff9aaa, blue: 0x1a2aa8 };

/** WIPERWARE's secret phase: THE POP-UP HEART inside his screen. */
export class WiperTV {
  // ------------------------------------------------------------------ getting in and out
  /** Is anyone in the fight wearing a computer / video-game costume (the secret phase)? */
  wantsTV(match) { return match.fighters.some((f) => f.def && isComputerSkin(f.def.id, f.skin)); }
  /** ABSORB: his scan, the vortex, every fighter pulled into his screen, then the heart (watched) - or straight in (the sim). */
  startAbsorb(match) { this.startCut(match, 'absorb', ABS.n, () => this.absorbNow(match)); }
  /** Inside his screen at once (ABSORB's end state): the desktop, its floor and ledges, the heart built and beating. */
  absorbNow(match) {
    this.tvOn(match);
    for (const w of this.tv.wins) { w.open = true; w.pop = 1; }
    this.tv.ready = true;
    this.showFighters(match, true);
  }
  /** Switches the arena to the inside of his screen and builds THE POP-UP HEART (its windows not yet open). */
  tvOn(match) {
    const { cell: [cw, ch], cols, rows } = TV.heart, wins = [];
    for (let r = 0; r < rows; r++) for (let c = 0; c < cols; c++) {
      const nx = (c - (cols - 1) / 2) / ((cols - 1) / 2) * 1.3, ny = -((r - (rows - 1) / 2) / ((rows - 1) / 2)) * 1.3 + 0.2;
      if (Math.pow(nx * nx + ny * ny - 1, 3) - nx * nx * ny * ny * ny <= 0) wins.push({ lx: (c - (cols - 1) / 2) * cw, ly: (r - (rows - 1) / 2) * ch, hp: TV.win.hp, open: false, pop: 0, shut: 0, i: wins.length, wob: Math.random() * 6 });
    }
    for (let i = wins.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [wins[i], wins[j]] = [wins[j], wins[i]]; }   // (they pop open in a random order, like pop-ups)
    this.ph = 2;                                                                                      // (it IS his phase 2)
    this.tv = { t: 0, wins, hx: 0, hy: TV.heart.y, sc: 1, beat: 0, core: 0, restoring: -1, ready: false, shots: [], cursors: [], dialog: null, drag: null, blue: 0, flashSrc: null, dead: 0 };
    this.tvPlats = [{ x1: TV.floor[0], x2: TV.floor[1], y: 0, solid: true, bottom: 40 }, ...TV.ledges.map(([x1, x2, y]) => ({ x1, x2, y, solid: false }))];
    this.temps = []; this.clearFx(match); this.layout(match);
    for (const [i, f] of match.fighters.entries()) { if (!f.alive) continue; const sp = this.spawns[i % this.spawns.length]; f.x = sp.x; f.y = sp.y - 2; f.vx = 0; f.vy = 0; }
    if (this.barName) this.barName.setText('WIPERWARE // POP-UP HEART');
    this.tvShow(true);
  }
  /** Back out of his screen (EJECT's end state): his board, no RAM (phase 2's), his ribs gone so his heart is open for phase 3. */
  tvOff(match) {
    this.tv = null; this.ramOn = false; this.open = true; this.fmtK = 1; this.ramIm.forEach((im) => im.setVisible(false));
    this.temps = []; this.layout(match); this.face = this.restFace();
    if (this.barName) this.barName.setText('WIPERWARE');
    this.tvShow(false);
  }
  /** Shows or hides the inside-his-screen layers and texts. */
  tvShow(on) {
    if (this.tvG) this.tvG.setVisible(on);
    if (this.tvTx) for (const k in this.tvTx) this.tvTx[k].setVisible(false);
    if (on && this.tvTx) this.tvTx.clock.setVisible(true);
  }
  /** Makes the texts the secret phase needs (once): the taskbar clock, the dialog's question and buttons, the blue screen. */
  tvMake(match) {
    if (this.tvTx) return;
    const T = (size, color, o = {}) => match.add.text(0, 0, '', { fontFamily: FONT, fontSize: size + 'px', color, ...o }).setOrigin(0.5).setVisible(false);
    this.tvTx = { clock: T(7, '#141418'), q: T(8, '#141418'), yes: T(8, '#141418'), no: T(8, '#141418'), drop: T(7, '#ffffff', { stroke: '#14040a', strokeThickness: 3 }) };
    match.addWorld(...Object.values(this.tvTx));
    this.tvBlue = match.add.text(VIEW_W / 2, VIEW_H / 2, '', { fontFamily: FONT, fontSize: '9px', color: '#ffffff', align: 'center', lineSpacing: 8 }).setOrigin(0.5).setDepth(41).setVisible(false);
    this.tvBlueG = match.add.graphics().setDepth(40);
    match.addUI(this.tvBlue, this.tvBlueG);
  }
  /** Hides (`false`) or shows every fighter's sprite and name tag (sucked into his screen / spat back out). */
  showFighters(match, on) { for (const f of match.fighters) { if (!f.alive) continue; f.sprite.setVisible(on); if (f.tag) f.tag.setVisible(on); if (!on) { f.fx.clear(); f.fxBack.clear(); } } }
  /** EJECT: THE POP-UP HEART dies and you're spat out of his screen (watched) - or straight out (the sim). */
  startEject(match) { this.startCut(match, 'eject', EJ.n, () => this.ejectNow(match)); }
  /** Out of his screen at once (EJECT's end state): back on his board, everyone visible at the spawns. */
  ejectNow(match) {
    this.tvOff(match);
    for (const [i, f] of match.fighters.entries()) { if (!f.alive) continue; const sp = this.spawns[i % this.spawns.length]; f.x = sp.x; f.y = sp.y - 2; f.vx = 0; f.vy = 0; }
    this.showFighters(match, true);
  }

  // ------------------------------------------------------------------ the cutscenes
  /** One frame of ABSORB (cutStep, kind 'absorb'). */
  absorbCut(match, C, t, once) {
    const s = this.screenAt(), A = ABS, live = match.fighters.filter((f) => f.alive);
    this.tvMake(match);
    if (t < A.connect) C.shot = t < A.pull[0] ? { x: s.x, y: s.y + 20, zoom: 2.1 } : t < A.gone - 30 ? { x: s.x * 0.5, y: -110, zoom: 1.0 } : { x: s.x, y: s.y, zoom: 1.6 + (t - (A.gone - 30)) / 40 };
    else C.shot = { x: 0, y: -120, zoom: 1.0 };
    once('scan', 1, () => { this.play('lean', { hold: true }); this.face = 'scanning'; this.say('SCANNING USER...', 30); sfx('dialup', 0.4, 1.3); this.glitchK = 0.5; });
    once('one', A.oneOfUs, () => { this.glitchK = 0; this.face = 'smug'; this.say('OH? YOU\'RE ONE OF US.', 40); sfx('ding', 0.8, 0.8); sfx('laugh', 0.4, 0.8); });
    once('come', A.come, () => { this.face = 'corrupted'; this.say('THEN COME HOME.', 40); sfx('roar', 0.7, 0.8); match.shake(6, 20); this.absorbK = 0.01; duckMusic(0.25); });
    if (t > A.come && t < A.gone) this.absorbK = Math.min(1, (t - A.come) / 30);
    if (t >= A.pull[0] && t < A.gone) {                                                       // THE PULL: everyone dragged into his screen, leaving pixels behind
      const k = (t - A.pull[0]) / (A.pull[1] - A.pull[0]), e = k * k;
      for (const f of live) {
        if (f.absorbFrom === undefined) f.absorbFrom = { x: f.x, y: f.y };
        f.x = f.absorbFrom.x + (s.x - f.absorbFrom.x) * e + (Math.random() - 0.5) * 3 * k; f.y = f.absorbFrom.y + (s.y + 20 - f.absorbFrom.y) * e + (Math.random() - 0.5) * 3 * k - Math.sin(k * Math.PI) * 30;
        if (t % 2 === 0) this.pix.push({ x: f.x + (Math.random() - 0.5) * 20, y: f.y - Math.random() * 40, vx: (s.x - f.x) * 0.04, vy: (s.y - f.y) * 0.04, life: 24, s: 2 + Math.random() * 3, c: [f.color || 0xffffff, 0xffffff, 0xff3a3a][t % 3] });
      }
      if (t % 10 === 0) { sfx('rumble', 0.4, 0.6 + k); match.shake(2 + k * 4, 6); }
    }
    once('gone', A.gone, () => { this.showFighters(match, false); for (const f of live) delete f.absorbFrom; this.flash(0xffffff, 1); sfx('glass', 1, 0.5); sfx('bighit', 1, 0.5); match.shake(14, 14); this.absorbK = 0; });
    once('connect', A.connect, () => { this.blackK = 1; this.bigBar = { text: 'CONNECTING TO WIPERWARE.EXE...', t: 0, n: A.inside - A.connect }; sfx('dialup', 0.7, 0.9); });
    once('inside', A.inside, () => { this.blackK = 0; this.bigBar = null; this.tvOn(match); this.flash(0xffffff, 0.7); this.showFighters(match, true); sfx('glitch', 0.8, 0.6); this.say('WELCOME HOME, USER.', 40); for (const f of live) for (let i = 0; i < 16; i++) this.pix.push({ x: f.x + (Math.random() - 0.5) * 30, y: f.y - Math.random() * 50, vx: (Math.random() - 0.5) * 3, vy: (Math.random() - 0.5) * 3, life: 30, s: 3, c: f.color || 0xffffff }); });
    const T = this.tv; if (!T) return;
    this.stepTVLook();
    if (t >= A.build[0] && t < A.build[1]) {                                                  // the heart builds itself, one pop-up at a time, from the middle out
      const n = Math.floor((t - A.build[0]) / (A.build[1] - A.build[0]) * T.wins.length);
      T.wins.slice(0, n + 1).forEach((w) => { if (!w.open) { w.open = true; w.pop = 0; if (Math.random() < 0.5) sfx('popup', 0.25, 0.8 + Math.random() * 0.6); } });
    }
    once('beat', A.beat, () => { for (const w of T.wins) w.open = true; T.ready = true; T.beat = 1; sfx('bighit', 1, 0.35); sfx('bighit', 0.7, 0.4); match.shake(10, 10); this.flash(0xff2a4a, 0.4); duckMusic(1); });
    if (t > A.beat && (t - A.beat) % 54 === 12) { T.beat = 0.7; sfx('bighit', 0.5, 0.4); }
  }
  /** One frame of EJECT (cutStep, kind 'eject'): the heart dies, the blue screen, spat out of his screen, his cracked face. */
  ejectCut(match, C, t, once) {
    const E = EJ, T = this.tv;
    this.tvMake(match);
    if (T) {
      C.shot = { x: T.hx, y: T.hy + 30, zoom: t < E.burst ? 1.3 + t / 400 : 1.0 };
      this.stepTVLook(); T.dead = 1;
      if (t < E.close[1]) {                                                                  // every window closes, faster and faster, X - X - X
        const want = Math.floor(Math.pow(t / E.close[1], 1.6) * T.wins.length), open = T.wins.filter((w) => w.open);
        while (T.wins.length - open.length < want && open.length) { const w = open.splice(Math.floor(Math.random() * open.length), 1)[0]; this.shutWin(match, w, true); }
      }
      if (t >= E.close[1] && t < E.burst) { T.core = 1; T.crack = (t - E.close[1]) / (E.burst - E.close[1]); if (t % 6 === 0) { sfx('bighit', 0.6, 0.6 + T.crack); match.shake(3 + T.crack * 6, 5); } }
      once('crack', E.crack, () => { sfx('glass', 0.8, 0.8); this.say('NO NO NO NO', 30); });
      once('burst', E.burst, () => {
        T.gone = true; this.flash(0xffffff, 1); sfx('glass', 1, 0.4); sfx('bighit', 1, 0.3); sfx('glitch', 1, 0.4); match.shake(20, 20);
        for (let i = 0; i < 160; i++) { const a = Math.random() * Math.PI * 2, v = 1 + Math.random() * 8; this.pix.push({ x: T.hx, y: T.hy, vx: Math.cos(a) * v, vy: Math.sin(a) * v - 1, g: 0.12, life: 60 + Math.random() * 50, s: 2 + Math.random() * 4, c: [COL.core, COL.coreHi, 0xffffff, COL.win][i % 4] }); }
        T.blue = 1;
      });
    }
    if (t >= E.bsod[0] && t < E.bsod[1]) this.tvBlueScreen(1, 'WIPERWARE.EXE\n\nA FATAL EXCEPTION HAS OCCURRED IN HEART.SYS.\nTHE HEART HAS STOPPED RESPONDING.\n\nEJECTING USER...');
    once('out', E.out, () => {
      this.tvBlueScreen(0); this.tvOff(match); this.glitchK = 1; this.face = 'fear'; this.play('slump', { hold: true });
      const s = this.screenAt();
      for (const [i, f] of match.fighters.entries()) { if (!f.alive) continue; f.ejectTo = this.spawns[i % this.spawns.length]; f.x = s.x; f.y = s.y; }
      this.showFighters(match, true); sfx('glass', 1, 0.6); sfx('roar', 0.8, 0.6); match.shake(12, 16); this.flash(0xffffff, 0.6);
    });
    if (t >= E.out) {
      const s = this.screenAt(), k = Math.min(1, (t - E.out) / (E.land - E.out));
      C.shot = { x: 0, y: -120, zoom: 0.95 };
      for (const f of match.fighters) {
        if (!f.alive || !f.ejectTo) continue;
        f.x = s.x + (f.ejectTo.x - s.x) * k; f.y = s.y + (f.ejectTo.y - 2 - s.y) * k - Math.sin(k * Math.PI) * 90; f.vx = 0; f.vy = 0;
        if (t % 3 === 0 && k < 1) this.pix.push({ x: f.x, y: f.y - 20, vx: 0, vy: 0, life: 20, s: 3, c: f.color || 0xffffff });
        if (k >= 1) delete f.ejectTo;
      }
      if (t === E.land) { this.glitchK = 0; this.face = 'furious'; this.play('roar', { hold: true }); this.say('GET. OUT. OF. MY. HEAD.', 40); sfx('roar', 1, 0.6); match.shake(10, 20); }
    }
  }
  /** The blue screen on the UI layer: `k` 0..1 how blue, with its text (0 hides it). */
  tvBlueScreen(k, text = '') {
    if (!this.tvBlueG) return;
    this.tvBlueG.clear(); this.tvBlue.setVisible(k > 0);
    if (k <= 0) return;
    this.tvBlueG.fillStyle(COL.blue, Math.min(1, k)); this.tvBlueG.fillRect(0, 0, VIEW_W, VIEW_H);
    for (let y = 0; y < VIEW_H; y += 3) { this.tvBlueG.fillStyle(0x000000, 0.12 * k); this.tvBlueG.fillRect(0, y, VIEW_W, 1); }
    this.tvBlue.setText(text).setAlpha(Math.min(1, k * 1.4));
  }

  // ------------------------------------------------------------------ the fight in there
  /** The heart's look every frame: drifting, beating, windows popping open / shut, the core's timer and SYSTEM RESTORE. */
  stepTVLook() {
    const T = this.tv; if (!T) return;
    T.t++;
    if (!T.dead) { T.hx = Math.sin(T.t * 0.011) * TV.heart.drift; T.hy = TV.heart.y + Math.sin(T.t * 0.031) * 8; }
    T.beat = Math.max(0, T.beat - 0.06); T.sc = 1 + T.beat * 0.08 + (T.dead ? 0 : Math.max(0, Math.sin(T.t * 0.115)) * 0.025);
    for (const w of T.wins) { if (w.open && w.pop < 1) w.pop = Math.min(1, w.pop + 0.2); if (!w.open && w.shut > 0) w.shut--; }
    if (T.flashSrc && --T.flashSrc.f <= 0) T.flashSrc = null;
  }
  /** Inside his screen, every frame of the fight: the heart, THE CORE (exposed / SYSTEM RESTORE), the shots and their hitboxes. */
  stepTV(match, out) {
    const T = this.tv; if (!T) return;
    this.stepTVLook();
    const A = this.boss.atk; if (A && A.id !== T.lastAtk) { T.lastAtk = A.id; this.tvAtkSay(A.name); }   // (the battle box says what it's doing)
    const closed = T.wins.filter((w) => !w.open).length;
    if (T.core > 0) {                                                                         // THE CORE IS EXPOSED - until it closes up
      if (--T.core <= 0) { T.restoring = 0; this.say('SYSTEM RESTORE...', 30); sfx('dialup', 0.4, 1.4); }
    } else if (T.restoring >= 0) {                                                            // SYSTEM RESTORE: every window reopens, one by one
      if (T.t % TV.core.restore === 0) {
        const w = T.wins.find((q) => !q.open);
        if (w) { w.open = true; w.pop = 0; w.hp = TV.win.hp; sfx('popup', 0.2, 1 + Math.random() * 0.4); } else T.restoring = -1;
      }
    } else if (T.ready && !T.unreach && closed >= T.wins.length * TV.core.need) {
      T.core = this.sp(TV.core.open); T.beat = 1; sfx('bighit', 1, 0.5); sfx('ding', 0.8, 1.4); match.popText({ x: T.hx, y: T.hy - 80 }, 'CORE EXPOSED', '#ff9aaa'); match.shake(6, 10);
    }
    if (T.blueWarn) { T.blueWarn.t++; this.tvBlueScreen(Math.min(0.55, T.blueWarn.t / T.blueWarn.n * 0.55), 'A FATAL EXCEPTION 0E HAS OCCURRED.\n\nEVERYTHING ON THE FLOOR WILL BE DELETED.\n\nPRESS ANY KEY TO... NO.'); }
    // the shots: error windows, the heartbeat's mini windows, the clicks, the zaps
    for (const s of T.shots) {
      s.t++;
      if (s.kind === 'mini') { s.x += s.vx; s.y += s.vy; }
      if (s.kind === 'click') s.r = Math.min(s.R, s.r + s.R / 8);
      const live = s.t >= (s.from || 0) && s.t < (s.from || 0) + (s.on || s.life);
      if (out && live && s.hit) out.push(this.bhit(s.id, s.x - s.w / 2, s.y - s.h / 2, s.x + s.w / 2, s.y + s.h / 2, s.dmg, s.kb, { dirX: s.dir || (s.vx > 0 ? 1 : -1) }));
    }
    T.shots = T.shots.filter((s) => s.t < s.life && Math.abs(s.x) < 900 && s.y < 260 && s.y > -700);
  }
  /** A hit (or EJECT) closes window `w`: an X flash, a pop and pixels. */
  shutWin(match, w, quiet) {
    const T = this.tv; w.open = false; w.shut = 12;
    const x = T.hx + w.lx * T.sc, y = T.hy + w.ly * T.sc;
    if (!quiet || Math.random() < 0.4) sfx('popup', quiet ? 0.25 : 0.5, 0.5 + Math.random() * 0.3);
    for (let i = 0; i < 6; i++) this.pix.push({ x: x + (Math.random() - 0.5) * 18, y: y + (Math.random() - 0.5) * 12, vx: (Math.random() - 0.5) * 3, vy: -Math.random() * 2.5, g: 0.15, life: 26, s: 2 + Math.random() * 2, c: [COL.win, COL.title, COL.ink][i % 3] });
  }
  /** Where the heart can be hit: every open window (and THE CORE while it's exposed). Nothing until it's built. */
  tvHurt() {
    const T = this.tv; if (!T || !T.ready || this.cut || (T.hideK || 0) > 0.5) return [];           // (nothing while it's out of sight - YOU CANNOT SEE IT)
    const [cw, ch] = TV.heart.cell, out = [];
    if (T.unreach) return [{ x1: T.hx - 110, x2: T.hx + 110, y1: T.hy - 80, y2: T.hy + 80, mult: 0 }];   // (THE LAST STAND: attacks can't reach it - wiperwareTVFx.js)
    if (T.core > 0) out.push({ x1: T.hx - 24, x2: T.hx + 24, y1: T.hy - 22, y2: T.hy + 22, mult: TV.core.mult, core: true });
    for (const w of T.wins) if (w.open) { const x = T.hx + w.lx * T.sc, y = T.hy + w.ly * T.sc; out.push({ x1: x - cw / 2, x2: x + cw / 2, y1: y - ch / 2, y2: y + ch / 2, mult: TV.win.mult, win: w }); }
    return out;
  }
  /** A real hit on the heart: a window loses a hit point (a heavy hit closes it outright); THE CORE thumps. */
  tvOnHurt(match, r, d) {
    const T = this.tv; if (!T) return;
    if (r.win && r.win.open) { r.win.hp -= d >= TV.win.heavy ? 2 : 1; if (r.win.hp <= 0) this.shutWin(match, r.win); }
    if (r.core) { T.beat = 1; sfx('bighit', 0.5, 0.8); }
  }
  /** A random open window (where an attack comes out of), or the heart's middle. */
  tvSrc() { const T = this.tv, open = T.wins.filter((w) => w.open), w = open[Math.floor(Math.random() * open.length)]; return w ? { x: T.hx + w.lx * T.sc, y: T.hy + w.ly * T.sc, w } : { x: T.hx, y: T.hy }; }
  /** A new shot inside his screen. */
  tvShot(o) { this.tv.shots.push({ t: 0, hit: true, id: this.nid('tv'), ...o }); }

  // ERROR CASCADE: a window flashes, then a trail of error windows tumbles out of it toward you, stair by stair, and runs along the floor
  /** ERROR CASCADE starts: picks the window it comes out of (and a second, the other way, on HARD+). */
  start_hcascade(match, a) {
    const tg = this.nearest(match, this.tv.hx) || { x: 0 }, src = this.tvSrc();
    a.trails = [{ x: src.x, y: src.y, dir: Math.sign(tg.x - src.x) || 1 }];
    if (this.boss.cfg.tier >= 1) { const s2 = this.tvSrc(); a.trails.push({ x: s2.x, y: s2.y, dir: -a.trails[0].dir }); }
    this.tv.flashSrc = { w: src.w, f: this.sp(34) }; a.n = 0; a.go = this.sp(34); a.every = Math.max(2, this.sp(4));
    sfx('ding', 0.6, 0.6);
  }
  /** ERROR CASCADE, a frame. */
  atk_hcascade(match, a) {
    if (a.t >= a.go && a.n < 28 && (a.t - a.go) % a.every === 0) {
      for (const tr of a.trails) {
        const x = tr.x + tr.dir * a.n * 15, y = Math.min(-11, tr.y + a.n * 13);
        this.tvShot({ kind: 'err', x, y, w: 30, h: 20, life: 52, dmg: 7, kb: [40, 4, 0.5], dir: tr.dir });
      }
      if (a.n % 2 === 0) sfx('popup', 0.3, 0.9 + a.n * 0.03);
      a.n++;
    }
    return a.n >= 28 && a.t > a.go + 28 * a.every + 30;
  }
  // HEARTBEAT: it squeezes three times; each beat throws a ring of tiny windows out of its open windows, one gap in the ring
  start_hpulse(match, a) { a.beats = 0; a.next = this.sp(30); }
  /** HEARTBEAT, a frame. */
  atk_hpulse(match, a) {
    const T = this.tv;
    if (a.beats < 3 && a.t >= a.next) {
      a.beats++; a.next = a.t + this.sp(56); T.beat = 1; sfx('bighit', 0.8, 0.4); match.shake(4, 6);
      const open = T.wins.filter((w) => w.open).length / T.wins.length, n = Math.max(6, Math.round(18 * open)), gap = Math.floor(Math.random() * n), v = 2.6 + 0.3 * a.beats;
      for (let i = 0; i < n; i++) { if (i === gap || i === (gap + 1) % n) continue; const q = i / n * Math.PI * 2 + a.beats * 0.3; this.tvShot({ kind: 'mini', x: T.hx, y: T.hy, vx: Math.cos(q) * v, vy: Math.sin(q) * v, w: 16, h: 12, life: 150, dmg: 8, kb: [45, 4.5, 0.5] }); }
    }
    return a.beats >= 3 && a.t > a.next;
  }
  // CLICK CLICK: big mouse cursors fly out at everyone, lock on (red) and click - a shockwave where each one clicks; twice
  start_hcursor(match, a) { a.round = 0; a.t0 = 0; this.tvCursors(match, a); }
  /** New cursors for CLICK CLICK's next round. */
  tvCursors(match, a) {
    const T = this.tv, live = match.fighters.filter((f) => f.alive && f.state !== 'respawn');
    T.cursors = (live.length ? live : [{ x: 0, y: 0 }]).slice(0, 3).map((f) => ({ x: T.hx, y: T.hy, tg: f, lock: false }));
    if (T.cursors.length === 1 && this.boss.cfg.tier >= 1) T.cursors.push({ x: T.hx, y: T.hy, tg: T.cursors[0].tg, lead: 60, lock: false });
    a.t0 = a.t; a.track = this.sp(64); a.hold = this.sp(22);
  }
  /** CLICK CLICK, a frame. */
  atk_hcursor(match, a) {
    const T = this.tv, u = a.t - a.t0;
    for (const c of T.cursors) {
      if (u < a.track) { const tx = c.tg.x + (c.lead ? Math.sign(c.tg.vx || 1) * c.lead : 0), ty = (c.tg.y || 0) - 24; c.x += (tx - c.x) * 0.09; c.y += (ty - c.y) * 0.09; }
      else c.lock = true;
    }
    if (u === a.track) sfx('ding', 0.5, 1.6);
    if (u === a.track + a.hold) {
      for (const c of T.cursors) this.tvShot({ kind: 'click', x: c.x, y: c.y, r: 0, R: 44, w: 70, h: 70, life: 18, on: 8, dmg: 10, kb: [80, 5, 0.5], dir: 1 });
      sfx('menu', 1, 0.6); sfx('bighit', 0.6, 0.9); match.shake(5, 6);
      T.cursors = [];
      if (++a.round < 2) this.tvCursors(match, a); else return false;
    }
    return a.round >= 2 && u > 30;
  }
  // ARE YOU SURE?: a dialog over the floor - DELETE USER? [YES] [NO] - his cursor crawls to YES and clicks it: the half of the floor under YES is wiped. Harder: the buttons swap halfway (JUST KIDDING)
  /** ARE YOU SURE? starts: the dialog opens, YES on a random side (and on HARD+ maybe a swap later). */
  start_hdialog(match, a) {
    a.yesLeft = Math.random() < 0.5; a.swap = this.boss.cfg.tier >= 1 && Math.random() < 0.55; a.swapAt = this.sp(70); a.click = this.sp(124); a.q = 'DELETE USER?';
    this.tv.dialog = { k: 0, yesLeft: a.yesLeft, cx: this.tv.hx, cy: this.tv.hy, hot: false, q: a.q, kid: 0 };
    sfx('popup', 0.9, 0.6);
  }
  /** ARE YOU SURE?, a frame. */
  atk_hdialog(match, a) {
    const D = this.tv.dialog; if (!D) return true;
    D.k = Math.min(1, a.t / 14);
    if (a.swap && a.t === a.swapAt) { D.yesLeft = !D.yesLeft; D.kid = 40; sfx('glitch', 0.7, 1.2); sfx('laugh', 0.4, 1.2); }
    if (D.kid > 0) D.kid--;
    const tx = (D.yesLeft ? -110 : 110), ty = -132;
    if (a.t < a.click) { const q = a.t < 30 ? 0 : 0.035; D.cx += (tx - D.cx) * q; D.cy += (ty - D.cy) * q; }
    D.hot = a.t > a.click - this.sp(24);
    if (a.t === a.click) {
      const x1 = D.yesLeft ? -320 : 0, x2 = D.yesLeft ? 0 : 320;
      this.tvShot({ kind: 'zap', x: (x1 + x2) / 2, y: -70, w: x2 - x1, h: 150, life: 26, on: 8, dmg: 14, kb: [90, 7, 0.6], dir: 1 });
      sfx('menu', 1, 0.5); sfx('bighit', 1, 0.5); sfx('glass', 0.5, 0.8); match.shake(10, 10);
    }
    if (a.t > a.click + 30) { this.tv.dialog = null; return true; }
    return false;
  }
  // DRAG & DROP: a selection box grows round whoever's nearest, following them; when it closes it grabs what's inside and throws it at the RECYCLE BIN
  /** DRAG & DROP starts: the selection box appears on whoever is nearest. */
  start_hdrag(match, a) {
    const f = this.nearest(match, this.tv.hx) || { x: 0, y: 0 };
    this.tv.drag = { x: f.x, y: f.y - 30, w: 0, h: 0, tg: f, done: 0 }; a.close = this.sp(84);
    sfx('ding', 0.5, 1.1);
  }
  /** DRAG & DROP, a frame. */
  atk_hdrag(match, a) {
    const G = this.tv.drag; if (!G) return true;
    if (a.t < a.close) { const k = a.t / a.close; G.w = 40 + 50 * k; G.h = 60 + 40 * k; G.x += (G.tg.x - G.x) * 0.05; G.y += ((G.tg.y || 0) - 30 - G.y) * 0.05; }
    if (a.t === a.close) {
      G.done = 1; const dir = G.x < 0 ? -1 : 1;
      this.tvShot({ kind: 'grab', x: G.x, y: G.y, w: G.w, h: G.h, life: 6, dmg: 11, kb: [35, 7, 0.65], dir });
      sfx('menu', 1, 0.8); sfx('servo', 0.8, 1.5); this.tvTx && this.tvTx.drop.setText('MOVED TO RECYCLE BIN').setPosition(G.x, G.y - G.h / 2 - 10).setVisible(true);
    }
    if (a.t > a.close) G.done++;
    if (a.t > a.close + 36) { this.tv.drag = null; if (this.tvTx) this.tvTx.drop.setVisible(false); return true; }
    return false;
  }
  // BLUE SCREEN: everything fades to blue with a fatal error - then everything on the floor is deleted. Only the ledges are safe
  start_hbsod(match, a) { a.n = this.sp(96); this.tv.blueWarn = { t: 0, n: a.n }; sfx('buzz', 0.9, 0.5); sfx('dialup', 0.5, 0.6); duckMusic(0.4); }
  /** BLUE SCREEN, a frame. */
  atk_hbsod(match, a) {
    const T = this.tv;
    if (a.t === a.n) {
      T.blueWarn = null; this.tvBlueScreen(0); this.flash(COL.blue, 1); duckMusic(1);
      this.tvShot({ kind: 'zap', x: 0, y: -36, w: 640, h: 80, life: 20, on: 6, dmg: 16, kb: [90, 6.5, 0.6], dir: 1, blue: true });
      sfx('bighit', 1, 0.4); sfx('glitch', 1, 0.5); match.shake(14, 12);
    }
    return a.t > a.n + 30;
  }

  // ------------------------------------------------------------------ drawing
  /** Inside his screen (world, behind the fighters): his desktop, the taskbar floor, the window-ledges, THE POP-UP HEART. */
  drawTV(g, top) {
    const T = this.tv; g.clear(); if (!T) return;
    const t = T.t;
    const ang = this.anger ? this.anger() : 0, wob = (y, k) => Math.round(Math.sin(y * 0.35 + t * 0.09 * (1 + ang)) * k * (1 + ang * 2));   // (the floor and ledges ripple like the dream, more as it gets angry)
    const bx = 262, by = -40; g.fillStyle(0x9a9a9e, 1); g.fillRect(bx + wob(by, 1), by, 28, 34); g.fillStyle(0x6a6a70, 1); g.fillRect(bx - 3 + wob(by - 4, 1), by - 4, 34, 5);   // the RECYCLE BIN (DRAG & DROP throws you at it)
    // the taskbar: the floor - drawn in strips, each slid by the dream's wave
    const F0 = TV.floor[0], FW = TV.floor[1] - TV.floor[0];
    for (let y = 0; y < 66; y += 3) { const o = wob(y, 1.5); g.fillStyle(y < 2 ? 0xffffff : y < 26 ? COL.bar : COL.barD, y < 26 ? 1 : 1 - (y - 26) / 50); g.fillRect(F0 + o, y, FW, 3); }
    g.fillStyle(COL.title, 1); g.fillRect(F0 + 6 + wob(5, 1.5), 5, 52, 16);
    g.fillStyle(COL.barD, 1); g.fillRect(TV.floor[1] - 70 + wob(5, 1.5), 5, 64, 16);
    g.fillStyle(0x000000, 0.25); for (let x = F0; x < TV.floor[1]; x += 6) g.fillRect(x + ((t >> 2) % 6), 26, 2, 40);
    if (this.tvTx) this.tvTx.clock.setText(t % 120 < 60 ? '11:59 PM' : '??:?? ??').setPosition(TV.floor[1] - 38, 13);
    // the ledges: two windows' title bars
    for (const [x1, x2, y] of TV.ledges) for (let r = 0; r < 48; r += 3) { const o = wob(y + r, 1.2); g.fillStyle(r < 9 ? COL.title : COL.win, r < 9 ? 1 : 0.85 - r / 120); g.fillRect(x1 + o, y + r, x2 - x1, 3); if (r === 0) { g.fillStyle(0xffffff, 1); g.fillRect(x2 - 9 + o, y + 2, 6, 6); } }
    // THE POP-UP HEART: its CORE (a pixel heart) under the windows
    const hide = T.hideK || 0, U = T.unreach;
    if (!T.gone && hide < 0.98) {
      g.setAlpha(1 - hide);
      if (U) for (let i = 0; i < 5; i++) { const r = 70 + i * 22 + Math.sin(t * 0.08 + i) * 8; g.lineStyle(3, [0xff2a2a, 0x2a0410, 0xffffff][i % 3], 0.35); g.strokeEllipse(T.hx, T.hy, r * 2.2, r * 1.6); }   // (THE LAST STAND: rings of black and red throb round it)
      const cb = 1 + T.beat * 0.25, open = T.core > 0, cr = T.crack || 0;
      this.pixHeart(g, T.hx, T.hy, 3.2 * cb * T.sc, open ? (t % 10 < 5 ? COL.coreHi : COL.core) : 0x6a1020, open ? 0xffffff : 0x3a0810);
      if (open) for (let i = 0; i < 3; i++) { g.lineStyle(2, COL.coreHi, 0.5 - i * 0.15); g.strokeCircle(T.hx, T.hy, 26 + i * 8 + (t % 20)); }
      if (cr > 0) { g.lineStyle(2, 0xffffff, 1); for (let i = 0; i < 6; i++) { const q = i * 1.05; g.lineBetween(T.hx, T.hy, T.hx + Math.cos(q) * 30 * cr, T.hy + Math.sin(q) * 26 * cr); } }
      const [cw, ch] = TV.heart.cell;
      for (const w of T.wins) {
        const swim = 2 + ang * 7 + (U ? 6 : 0), x = T.hx + w.lx * T.sc + Math.sin(w.ly * 0.12 + t * 0.09) * swim, y = T.hy + w.ly * T.sc + Math.sin(t * 0.1 + w.wob) * 0.8 + Math.cos(w.lx * 0.1 + t * 0.07) * swim * 0.4;   // (its windows swim in waves, like the dream)
        if (!w.open) { if (w.shut > 0) { const k = w.shut / 12; g.lineStyle(2, 0xffffff, k); g.lineBetween(x - 6, y - 5, x + 6, y + 5); g.lineBetween(x + 6, y - 5, x - 6, y + 5); } continue; }
        const p = w.pop, ww = (cw - 2) * p, hh = (ch - 2) * p, flash = T.flashSrc && T.flashSrc.w === w && T.flashSrc.f % 6 < 3;
        g.fillStyle(COL.ink, 1); g.fillRect(x - ww / 2 - 1, y - hh / 2 - 1, ww + 2, hh + 2);
        if ((t + w.i * 7) % 97 < 4 || U) { g.fillStyle(0xff2a2a, 0.35); g.fillRect(x - ww / 2 - 3, y - hh / 2, ww, hh); g.fillStyle(0x2ad8ff, 0.35); g.fillRect(x - ww / 2 + 3, y - hh / 2, ww, hh); }   // (a red / cyan split now and then)
        g.fillStyle(flash ? 0xffffff : U ? (((t >> 2) + w.i) % 5 ? 0x14040a : 0xff2a2a) : COL.win, 1); g.fillRect(x - ww / 2, y - hh / 2, ww, hh);
        g.fillStyle(T.core > 0 ? COL.titleOff : COL.title, 1); g.fillRect(x - ww / 2, y - hh / 2, ww, 4 * p);
        if (p >= 1) { g.fillStyle(COL.core, 1); g.fillRect(x - 3, y - 1, 2, 2); g.fillRect(x + 1, y - 1, 2, 2); g.fillRect(x - 2, y + 1, 4, 2); g.fillRect(x - 1, y + 3, 2, 1); }   // (a tiny heart icon in each)
        if (w.hp < TV.win.hp) { g.lineStyle(1, COL.ink, 1); g.lineBetween(x - ww / 2, y - 2, x + 2, y + hh / 2); }   // (cracked: one more hit)
      }
    }
    g.setAlpha(1);
    // the dialog (ARE YOU SURE?) - behind the fighters, over the floor
    const D = T.dialog;
    if (D) {
      const w = 420 * D.k, h = 110 * D.k, x = -w / 2, y = -196;
      g.fillStyle(COL.ink, 1); g.fillRect(x - 2, y - 2, w + 4, h + 4); g.fillStyle(COL.win, 0.95); g.fillRect(x, y, w, h); g.fillStyle(COL.title, 1); g.fillRect(x, y, w, 12);
      for (const left of [true, false]) {
        const isYes = left === D.yesLeft, bx = (left ? -110 : 110) - 50, byy = -150;
        g.fillStyle(isYes && D.hot ? 0xff3a3a : COL.bar, 1); g.fillRect(bx, byy, 100 * D.k, 30 * D.k); g.lineStyle(2, COL.ink, 1); g.strokeRect(bx, byy, 100 * D.k, 30 * D.k);
        if (isYes && D.hot) { g.fillStyle(0xff2a2a, 0.12 + 0.08 * Math.sin(t * 0.6)); g.fillRect(left ? -320 : 0, -150, 320, 150); }   // (the half that's about to go)
      }
      if (this.tvTx && D.k >= 1) {
        this.tvTx.q.setText(D.kid > 0 ? 'JUST KIDDING.' : D.q).setPosition(0, -170).setVisible(true);
        this.tvTx.yes.setText('YES').setPosition(D.yesLeft ? -110 : 110, -135).setVisible(true); this.tvTx.no.setText('NO').setPosition(D.yesLeft ? 110 : -110, -135).setVisible(true);
      }
    } else if (this.tvTx) { this.tvTx.q.setVisible(false); this.tvTx.yes.setVisible(false); this.tvTx.no.setVisible(false); }
    if (top) this.drawTVTop(top);
  }
  /** The heart's attacks, in front of the fighters (topG): error windows, mini windows, cursors, clicks, zaps, the selection box. */
  drawTVTop(g) {
    const T = this.tv, t = T.t;
    for (const s of T.shots) {
      const live = s.t >= (s.from || 0);
      if (!live) continue;
      if (s.kind === 'err' || s.kind === 'mini') {
        const w = s.w, h = s.h, x = s.x - w / 2, y = s.y - h / 2, a = Math.min(1, (s.life - s.t) / 10);
        g.fillStyle(COL.ink, a); g.fillRect(x - 1, y - 1, w + 2, h + 2); g.fillStyle(COL.win, a); g.fillRect(x, y, w, h); g.fillStyle(COL.title, a); g.fillRect(x, y, w, s.kind === 'err' ? 5 : 3);
        if (s.kind === 'err') { g.fillStyle(0xff2a2a, a); g.fillCircle(x + 7, y + 12, 4); g.fillStyle(0xffffff, a); g.fillRect(x + 6, y + 10, 2, 3); g.fillStyle(COL.ink, a); g.fillRect(x + 14, y + 10, 12, 2); g.fillRect(x + 14, y + 14, 8, 2); }
        else { g.fillStyle(COL.core, a); g.fillRect(s.x - 2, s.y, 4, 3); }
      } else if (s.kind === 'click') {
        const a = Math.max(0, 1 - s.t / s.life); g.lineStyle(3, 0xffffff, a); g.strokeCircle(s.x, s.y, s.r); g.lineStyle(2, 0xff3a3a, a); g.strokeCircle(s.x, s.y, s.r * 0.7);
      } else if (s.kind === 'zap') {
        const a = Math.max(0, 1 - s.t / s.life), x1 = s.x - s.w / 2, y1 = s.y - s.h / 2;
        g.fillStyle(s.blue ? COL.blue : 0xffffff, 0.5 * a); g.fillRect(x1, y1, s.w, s.h);
        for (let i = 0; i < 26; i++) { g.fillStyle([0xff2a2a, 0xffffff, s.blue ? 0x6a8aff : COL.ink][i % 3], a); g.fillRect(x1 + Math.random() * s.w, y1 + Math.random() * s.h, 4 + Math.random() * 40, 2 + Math.random() * 4); }
      }
    }
    for (const c of T.cursors) {                                                              // CLICK CLICK's cursors
      const pts = [[0, 0], [0, 22], [6, 16], [10, 26], [14, 24], [10, 15], [17, 15]].map(([px, py]) => ({ x: c.x + px, y: c.y + py }));
      g.fillStyle(c.lock ? 0xff2a2a : 0xffffff, 1); g.fillPoints(pts, true); g.lineStyle(2, COL.ink, 1); g.strokePoints(pts, true);
      if (c.lock) { g.lineStyle(1, 0xff2a2a, 0.6 + 0.4 * Math.sin(t)); g.strokeCircle(c.x, c.y, 44); }
    }
    const D = T.dialog; if (D && D.k >= 1) { const pts = [[0, 0], [0, 22], [6, 16], [10, 26], [14, 24], [10, 15], [17, 15]].map(([px, py]) => ({ x: D.cx + px, y: D.cy + py })); g.fillStyle(D.hot ? 0xff2a2a : 0xffffff, 1); g.fillPoints(pts, true); g.lineStyle(2, COL.ink, 1); g.strokePoints(pts, true); }
    const G = T.drag;
    if (G) {                                                                                 // DRAG & DROP's selection box (marching ants), then flying off to the bin
      const k = G.done ? Math.min(1, G.done / 30) : 0, x = G.x + (276 - G.x) * k * k, y = G.y + (-24 - G.y) * k * k, w = G.w * (1 - k * 0.8), h = G.h * (1 - k * 0.8), on = Math.floor(t / 4) % 2;
      g.fillStyle(0xff2020, 0.12); g.fillRect(x - w / 2, y - h / 2, w, h); g.lineStyle(1, 0xff3a3a, 1);
      for (let i = 0; i < w; i += 6) { if ((i / 6 + on) % 2) continue; g.lineBetween(x - w / 2 + i, y - h / 2, x - w / 2 + Math.min(w, i + 3), y - h / 2); g.lineBetween(x - w / 2 + i, y + h / 2, x - w / 2 + Math.min(w, i + 3), y + h / 2); }
      for (let i = 0; i < h; i += 6) { if ((i / 6 + on) % 2) continue; g.lineBetween(x - w / 2, y - h / 2 + i, x - w / 2, y - h / 2 + Math.min(h, i + 3)); g.lineBetween(x + w / 2, y - h / 2 + i, x + w / 2, y - h / 2 + Math.min(h, i + 3)); }
    }
  }
  /** A pixel heart of `s`-sized blocks round (x, y) - THE CORE. */
  pixHeart(g, x, y, s, c, edge) {
    const M = ['.XX.XX.', 'XXXXXXX', 'XXXXXXX', '.XXXXX.', '..XXX..', '...X...'];
    M.forEach((row, r) => [...row].forEach((ch, i) => { if (ch !== 'X') return; const px = x + (i - 3.5) * s, py = y + (r - 3) * s; g.fillStyle(edge, 1); g.fillRect(px - 1, py - 1, s + 2, s + 2); }));
    M.forEach((row, r) => [...row].forEach((ch, i) => { if (ch !== 'X') return; g.fillStyle(c, 1); g.fillRect(x + (i - 3.5) * s, y + (r - 3) * s, s, s); }));
  }
  /** ABSORB's vortex on his screen (topG): a spiral of pixels and light being drunk into the glass. */
  drawAbsorb(g) {
    const k = this.absorbK || 0; if (k <= 0) return;
    const s = this.screenAt(), t = this.t;
    for (let i = 0; i < 4; i++) { g.fillStyle(0xbfe8ff, 0.12 * k * (1 - i * 0.2)); g.fillCircle(s.x, s.y, (30 + i * 22) * k); }
    for (let i = 0; i < 36; i++) { const a = i * 0.7 + t * 0.15, r = ((i * 13 + t * 2) % 90) * k; g.fillStyle([0xffffff, 0xff3a3a, 0x6ad8ff][i % 3], 0.9); g.fillRect(s.x + Math.cos(a) * r, s.y + Math.sin(a) * r * 0.8, 3, 3); }
    g.fillStyle(0x000000, 0.8 * k); g.fillCircle(s.x, s.y, 10 * k);
    if (this.blackK) { g.fillStyle(0x000000, 1); g.fillRect(-2000, -1500, 4000, 3000); }
  }
}

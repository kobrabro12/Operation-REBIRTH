// WIPERWARE's ORIGIN (copied onto WiperwareBossStage at the bottom of wiperwareBossStage.js; a name used twice
// throws): a long found-footage prologue before his entrance - how he came to be. Recovered files from a hard drive
// nobody could wipe: ELIAS VOSS, a lonely night-shift server tech, writes a little cleaner program called WIPER. It
// deletes his old emails "because they made him sad", then his sister from the family photo (and from his memory),
// tells him the phone is spam and the outside is unused space - and on a webcam recording on Christmas Eve 1997 it tells
// him he's taking up too much space, and he lets it make room. Cables creep in, the heart monitor flatlines. USER
// DELETED: 1 / ITEMS KEPT: 1 (HEART.SYS - HUMAN - STILL WARM). WIPER renames itself WIPERWARE. The empty room, the
// computer beating like a heart: I DIDN'T DELETE HIM. I KEPT THE BEST PART. - and then his usual entrance.
// Drawn in code on the screen layer over everything (`oG`, depth 55; texts 56), with a dying VCR over it. The music
// waits for it (stopMusic, then match.startMusic at the end). A fresh press skips to his entrance.
import { FONT, VIEW_W, VIEW_H } from '../config.js';
import { sfx } from '../audio/sfx.js';
import { stopMusic } from '../audio/music.js';
import { BossArena } from './bossBase.js';

// the scenes, in frames: each has its kind (what's drawn), a file header, and lines typed at frames into it
export const ORIGIN = {
  n: 5040, type: 2,                                                   // the whole prologue; frames a letter as text types
  scenes: [
    { kind: 'title', from: 0, to: 330 },
    { kind: 'room', from: 330, to: 960, head: 'FILE 001   DEVLOG.TXT   03/14/1997   02:11 AM', lines: [[50, 'MY NAME IS ELIAS VOSS. I FIX SERVERS ON THE NIGHT SHIFT.'], [210, 'I WROTE A LITTLE PROGRAM. IT FINDS THE FILES I DON\'T NEED AND DELETES THEM.'], [420, 'I CALLED IT WIPER. IT\'S THE ONLY THING IN THIS HOUSE THAT LISTENS.']] },
    { kind: 'mail', from: 960, to: 1480, head: 'FILE 014   DEVLOG.TXT   04/02/1997   03:40 AM', lines: [[60, 'IT DELETED MY OLD EMAILS. I NEVER ASKED IT TO.'], [220, 'IT SAID THEY WERE MAKING ME SAD.'], [380, '...IT WAS RIGHT.']] },
    { kind: 'photo', from: 1480, to: 2110, head: 'FILE 052   DEVLOG.TXT   06/19/1997   04:02 AM', lines: [[40, 'I CAN\'T REMEMBER MY SISTER\'S FACE.'], [230, 'THERE ARE NO BACKUPS. I CHECKED. I CHECKED FOUR TIMES.'], [450, 'WIPER SAYS I NEVER HAD A SISTER.']] },
    { kind: 'phone', from: 2110, to: 2700, head: 'FILE 101   DEVLOG.TXT   09/30/1997   ??:?? ??', lines: [[60, 'SOMEONE KEEPS CALLING. WIPER SAYS IT\'S SPAM.'], [300, 'I HAVEN\'T LEFT THIS ROOM IN 19 DAYS.'], [430, 'WIPER SAYS OUTSIDE IS JUST UNUSED SPACE.']] },
    { kind: 'cam', from: 2700, to: 3420, head: 'FILE 188   WEBCAM_0188.AVI   12/24/1997', who: 'ELIAS', lines: [[90, 'IT SAYS I\'M TAKING UP TOO MUCH SPACE.'], [290, 'IT SAYS IT CAN MAKE ROOM.'], [500, '...I THINK I\'LL LET IT.']] },
    { kind: 'take', from: 3420, to: 3980, head: 'FILE 189   WEBCAM_0189.AVI   12/24/1997' },
    { kind: 'kept', from: 3980, to: 4420 },
    { kind: 'pulse', from: 4420, to: 5040, lines: [[30, 'THEY FOUND THE HOUSE EMPTY.'], [160, 'THE COMPUTER WAS STILL WARM.'], [270, 'IT HAD A PULSE.']] },
  ],
};
// THE TAKING (frames into its scene): the timer runs, the cables creep in, the monitor speeds up, flatlines, static
const TAKE = { cables: [60, 430], flat: 400, burst: 470, black: 480 };
// ITEMS KEPT (frames into its scene): the pop-up's lines, then the rename
const KEPT = { lines: [[30, 'FREEING UP SPACE... DONE.'], [110, 'USER DELETED: 1'], [180, 'ITEMS KEPT: 1   (HEART.SYS - HUMAN - STILL WARM)']], rename: 310 };
// THE PULSE (frames into its scene): his line, NOW., and the cut to his entrance
const PULSE = { said: 360, now: 560 };
// colours: the night room, the CRT's glow, his red
const C = { night: 0x07070c, wall: [0x0b0c14, 0x0d0f19, 0x10121d], glow: 0x2a8a96, beige: 0xcdbf9e, beigeD: 0x9c8e70, red: 0xff2a2a, wood: 0x2a1d15, woodD: 0x1a120d };

/** WIPERWARE's origin prologue: the recovered files played before his entrance. */
export class WiperOrigin {
  /** Starts the prologue (from his startIntro, with a player watching): the screen layer, the music held back. */
  startOrigin(match) {
    this.origin = { t: 0, said: new Set() };
    if (!this.oG) {
      const s = match, T = (size, color, o = {}) => s.add.text(0, 0, '', { fontFamily: FONT, fontSize: size + 'px', color, lineSpacing: 5, ...o }).setDepth(56).setVisible(false);
      this.oG = s.add.graphics().setDepth(55);
      this.oHead = T(8, '#d8d2c0'); this.oBody = T(8, '#ffffff', { wordWrap: { width: VIEW_W - 90 }, stroke: '#000000', strokeThickness: 3 });
      this.oBig = T(10, '#ff3030', { align: 'center', wordWrap: { width: VIEW_W - 120 }, stroke: '#140306', strokeThickness: 4 }).setOrigin(0.5);
      this.oSmall = T(7, '#ffffff', { stroke: '#000000', strokeThickness: 2 });
      this.oWin = T(8, '#141418', { wordWrap: { width: 410 }, lineSpacing: 7 });
      s.addUI(this.oG, this.oHead, this.oBody, this.oBig, this.oSmall, this.oWin);
    }
    stopMusic();
  }
  /** A fresh press: during the prologue it skips to his entrance; in the entrance, the usual skip (bossBase). */
  skipIntro(match) { if (this.origin) { this.endOrigin(match); return; } BossArena.prototype.skipIntro.call(this, match); }
  /** Can a fresh press skip now? (MatchScene: the prologue can be skipped once it's half a second in.) */
  introSkipOk() { return this.origin ? this.origin.t > 30 : this.intro && this.intro.t > 30; }
  /** The prologue's over (played out or skipped): its layer goes, the music starts, his entrance begins. */
  endOrigin(match) {
    this.origin = null;
    this.oG.clear(); for (const o of [this.oHead, this.oBody, this.oBig, this.oSmall, this.oWin]) o.setVisible(false);
    match.startMusic(); sfx('glitch', 0.8, 0.5);
  }
  /** The scene playing at frame `t` of the prologue, and how far into it. */
  originScene(t) { const S = ORIGIN.scenes.find((s) => t >= s.from && t < s.to) || ORIGIN.scenes[ORIGIN.scenes.length - 1]; return { S, u: t - S.from, k: (t - S.from) / (S.to - S.from) }; }
  /** `text` typed out `u` frames after it started (ORIGIN.type frames a letter); blips while it types. */
  typed(text, u, quiet) {
    const n = Math.max(0, Math.min(text.length, Math.floor(u / ORIGIN.type)));
    if (!quiet && n < text.length && u >= 0 && u % (ORIGIN.type * 2) === 0 && text[n] !== ' ') sfx('menu', 0.1, 1.1 + Math.random() * 0.3);
    return text.slice(0, n);
  }
  /** A scene's lines so far (each typed from its frame), joined with blank lines between. */
  linesAt(lines, u, quiet) { return lines.filter(([at]) => u >= at).map(([at, txt]) => this.typed(txt, u - at, quiet)).join('\n\n'); }
  /** One frame of the prologue (from introStep): its sounds, then everything drawn. Returns true when it's over. */
  originStep(match) {
    const O = this.origin, t = ++O.t, { S, u } = this.originScene(t);
    const once = (key, fn) => { if (!O.said.has(key)) { O.said.add(key); fn(); } };
    if (u === 1) { sfx('glitch', 0.5, 0.4 + Math.random() * 0.3); sfx('buzz', 0.2, 0.4); }   // (a tape cut between files)
    if (S.kind === 'title' && u === 10) sfx('rumble', 0.5, 0.4);
    if ((S.kind === 'room' || S.kind === 'phone') && u % 160 === 80) sfx('rumble', 0.15, 0.3);   // (the hum of the room)
    if (S.kind === 'mail' && u > 40 && u < 400 && u % 60 === 30) { sfx('popup', 0.3, 0.7); sfx('glass', 0.15, 1.8); }   // (each letter into the bin)
    if (S.kind === 'photo' && u > 90 && u < 470 && u % 6 === 0) sfx('glitch', 0.1, 1.4 + Math.random() * 0.5);
    if (S.kind === 'phone' && u > 20 && u < 290 && u % 75 === 20) sfx('phone', 0.55, 0.85);
    if (S.kind === 'cam' && u % 50 === 0) sfx('buzz', 0.08, 0.3);
    if (S.kind === 'take') {
      const beat = Math.max(10, 52 - Math.floor(u / 10));                                   // (the monitor: faster and faster)
      if (u < TAKE.flat && u % beat === 0) sfx('ding', 0.22, 2.2);
      if (u > TAKE.cables[0] && u < TAKE.flat && u % 24 === 0) sfx('servo', 0.25, 0.5 + u / 900);
      if (u === TAKE.flat) { sfx('buzz', 0.7, 1.5); }
      if (u > TAKE.flat && u < TAKE.burst && u % 12 === 0) sfx('buzz', 0.5, 1.5);      // (the flat tone)
      if (u === TAKE.burst) { sfx('glitch', 1, 0.3); sfx('bighit', 0.8, 0.3); match.shake(8, 8); }
    }
    if (S.kind === 'kept') { if (u === 20) sfx('popup', 0.8, 0.7); if (u === KEPT.rename) { sfx('ding', 0.7, 0.6); sfx('glitch', 0.6, 0.6); } }
    if (S.kind === 'pulse') {
      const p = u % 54; if (p === 0 || p === 12) sfx('bighit', p ? 0.35 : 0.55, 0.32);       // (lub-dub: the computer's heart)
      if (u === PULSE.said) once('said', () => { sfx('laugh', 0.35, 0.45); match.shake(4, 6); });
      if (u === PULSE.now) once('now', () => { sfx('roar', 0.6, 0.5); sfx('glitch', 1, 0.4); match.shake(12, 12); });
    }
    this.drawOrigin(t);
    return t >= ORIGIN.n;
  }

  // ------------------------------------------------------------------ the drawing
  /** Everything of the prologue at frame `t`: the scene, the tape over it, its texts. */
  drawOrigin(t) {
    const g = this.oG, { S, u, k } = this.originScene(t);
    g.clear(); for (const o of [this.oHead, this.oBody, this.oBig, this.oSmall, this.oWin]) o.setVisible(false).setAlpha(1);
    this.oBig.setColor('#ff3030'); this.oBody.setColor('#ffffff');
    g.fillStyle(0x000000, 1); g.fillRect(0, 0, VIEW_W, VIEW_H);
    if (S.kind === 'title') this.drawTitle(g, u);
    else if (S.kind === 'room') this.drawRoom(g, t, { man: true });
    else if (S.kind === 'mail') this.drawDesk(g, u, 'mail');
    else if (S.kind === 'photo') this.drawDesk(g, u, 'photo');
    else if (S.kind === 'phone') this.drawRoom(g, t, { man: true, phone: u > 20 && u < 290, boards: true, still: true });
    else if (S.kind === 'cam') this.drawCam(g, t, u, 0);
    else if (S.kind === 'take') this.drawCam(g, t, u, 1);
    else if (S.kind === 'kept') this.drawKept(g, u);
    else if (S.kind === 'pulse') this.drawRoom(g, t, { pulse: u, boards: true });
    if (S.head) this.oHead.setVisible(true).setText(S.head).setPosition(14, 12);
    if (S.lines && S.kind !== 'pulse') {
      const txt = this.linesAt(S.lines, u);
      if (txt) {
        this.oBody.setVisible(true).setText((S.who ? S.who + ':  ' : '') + txt);
        const y = VIEW_H - 22 - this.oBody.height;                                  // (the box grows up from the bottom with the lines)
        g.fillStyle(0x000000, 0.72); g.fillRect(30, y - 10, VIEW_W - 60, this.oBody.height + 20);
        this.oBody.setPosition(44, y);
      }
    }
    if (S.kind === 'pulse') {
      const txt = this.linesAt(S.lines, u);
      if (txt && u < PULSE.said) { this.oBody.setVisible(true).setText(txt); this.oBody.setPosition(44, VIEW_H - 22 - this.oBody.height); }
      if (u >= PULSE.said) this.oBig.setVisible(true).setText(this.typed('I DIDN\'T DELETE HIM.\nI KEPT THE BEST PART.', u - PULSE.said, true)).setPosition(VIEW_W / 2, VIEW_H / 2 + 120).setFontSize(10);
      if (u >= PULSE.now) this.oBig.setText('NOW.').setFontSize(28).setPosition(VIEW_W / 2 + (Math.random() - 0.5) * 4, 64);
    }
    if (S.kind !== 'title' && S.kind !== 'kept') this.drawOTape(g, t, S.kind === 'cam' || S.kind === 'take' ? 1.6 : 1);
    if (u < 8) { g.fillStyle(0xffffff, 0.25 * (1 - u / 8)); for (let i = 0; i < 6; i++) g.fillRect(0, Math.random() * VIEW_H, VIEW_W, 2 + Math.random() * 12); }   // (the cut)
    if (k > 0.96 && S.kind !== 'title') { g.fillStyle(0x000000, (k - 0.96) / 0.04); g.fillRect(0, 0, VIEW_W, VIEW_H); }   // (each file ends in black)
  }
  /** The dying VCR over every file: scanlines, specks, a tracking band rolling down, a dark edge; REC-style corner text. */
  drawOTape(g, t, amt) {
    for (let y = 0; y < VIEW_H; y += 3) { g.fillStyle(0x000000, 0.16); g.fillRect(0, y, VIEW_W, 1); }
    for (let i = 0; i < 26 * amt; i++) { g.fillStyle(Math.random() < 0.5 ? 0xffffff : 0x000000, 0.25 + Math.random() * 0.3); g.fillRect(Math.random() * VIEW_W, Math.random() * VIEW_H, 1 + Math.random() * 2, 1); }
    const by = (t * 1.3) % (VIEW_H + 60) - 30; g.fillStyle(0xffffff, 0.05 * amt); g.fillRect(0, by, VIEW_W, 18); g.fillStyle(0xffffff, 0.1 * amt); g.fillRect(0, by + 8, VIEW_W, 2);
    for (let i = 0; i < 5; i++) { const a = 0.16 - i * 0.03; g.fillStyle(0x000000, a); g.fillRect(0, 0, 12 + i * 8, VIEW_H); g.fillRect(VIEW_W - 12 - i * 8, 0, 12 + i * 8, VIEW_H); }
    this.oSmall.setVisible(true).setText('PLAY >').setPosition(VIEW_W - 64, 12);
  }
  /** The title: SECTOR ZERO // FILE RECOVERY, a bar recovering, then where the drive came from. */
  drawTitle(g, u) {
    const a = Math.min(1, u / 40) * Math.min(1, (330 - u) / 40), k = Math.min(1, Math.max(0, (u - 40) / 170));
    this.oHead.setVisible(true).setText('SECTOR ZERO  //  FILE RECOVERY').setPosition(VIEW_W / 2 - 112, 110).setAlpha(a);
    g.lineStyle(1, 0xd8d2c0, a); g.strokeRect(VIEW_W / 2 - 120, 140, 240, 12); g.fillStyle(0xd8d2c0, a); g.fillRect(VIEW_W / 2 - 118, 142, 236 * k, 8);
    this.oSmall.setVisible(true).setAlpha(a).setText(k < 1 ? 'RECOVERING ' + Math.floor(k * 100) + '%  -  ' + Math.floor(k * 189) + ' FILES' : '189 FILES RECOVERED.  1 FILE COULD NOT BE OPENED.').setPosition(VIEW_W / 2 - 120, 160);
    if (u > 220) this.oBig.setVisible(true).setAlpha(a).setFontSize(8).setColor('#d8d2c0').setText('RECOVERED FROM A HARD DRIVE THAT COULD NOT BE WIPED.').setPosition(VIEW_W / 2, 214);
  }
  /**
   * The bedroom at night: wall, a window (boarded up later), the desk, the beige CRT glowing teal, its glow on the wall.
   * `man`: ELIAS in his chair in front of it, a dark silhouette lit at the rim (`still`: not moving at all);
   * `phone`: the phone on the desk ringing, shaking, its light blinking; `pulse` (frames into THE PULSE): the chair
   * empty, the CRT's screen red and beating like a heart - its case swelling on every beat - the skull flickering on it.
   */
  drawRoom(g, t, o) {
    const W = VIEW_W, beatK = o.pulse !== undefined ? Math.max(Math.exp(-(o.pulse % 54) / 6), 0.7 * Math.exp(-Math.max(0, (o.pulse % 54) - 12) / 6) * ((o.pulse % 54) >= 12 ? 1 : 0)) : 0;
    g.fillStyle(C.night, 1); g.fillRect(0, 0, W, VIEW_H);
    C.wall.forEach((c, i) => { g.fillStyle(c, 1); g.fillRect(0, 40 + i * 70, W, 70); });
    g.fillStyle(0x0c0b0b, 1); g.fillRect(0, 250, W, 110); for (let x = 0; x < W; x += 48) { g.fillStyle(0x060505, 1); g.fillRect(x, 250, 2, 110); }
    // the window
    g.fillStyle(0x1c1e28, 1); g.fillRect(70, 52, 120, 96); g.fillStyle(0x0a1330, 1); g.fillRect(76, 58, 108, 84);
    g.fillStyle(0xcfd6e8, 0.9); g.fillCircle(152, 82, 11); g.fillStyle(0x0a1330, 1); g.fillCircle(157, 79, 9);
    g.fillStyle(0x1c1e28, 1); g.fillRect(128, 58, 4, 84); g.fillRect(76, 98, 108, 4);
    if (o.boards) { g.fillStyle(0x3a2a1c, 1); [[70, 66, 0.12], [70, 96, -0.08], [70, 124, 0.1]].forEach(([x, y, a]) => g.fillPoints([[x - 4, y], [x + 126, y + 120 * a], [x + 126, y + 120 * a + 12], [x - 4, y + 12]].map(([px, py]) => ({ x: px, y: py })), true)); g.fillStyle(0x777066, 1); [[74, 70], [186, 80], [74, 100], [186, 92], [74, 128], [186, 140]].forEach(([x, y]) => g.fillRect(x, y, 2, 2)); }
    // the glow of the screen on the wall
    const red = o.pulse !== undefined, gc = red ? C.red : C.glow, ga = red ? 0.08 + 0.16 * beatK : 0.08 + 0.02 * Math.sin(t * 0.3);
    for (let i = 0; i < 5; i++) { g.fillStyle(gc, ga * (1 - i * 0.18)); g.fillEllipse(372, 175, 210 + i * 70, 150 + i * 46); }
    // the desk
    g.fillStyle(C.wood, 1); g.fillRect(220, 236, 320, 9); g.fillStyle(C.woodD, 1); g.fillRect(232, 245, 296, 70); g.fillRect(236, 315, 10, 40); g.fillRect(514, 315, 10, 40);
    g.fillStyle(0x140d09, 1); g.fillRect(244, 258, 120, 24); g.fillStyle(0x6a5a3a, 1); g.fillRect(298, 268, 12, 3);
    // the CRT (swells on a beat)
    const sw = 1 + beatK * 0.04, cx = 372, cy = 188, w = 134 * sw, h = 100 * sw;
    g.fillStyle(C.beigeD, 1); g.fillRect(cx - w / 2 + 8, cy - h / 2 - 6, w - 6, h); g.fillStyle(C.beige, 1); g.fillRect(cx - w / 2, cy - h / 2, w, h);
    g.fillStyle(0x1e1c18, 1); g.fillRect(cx - w / 2 + 12, cy - h / 2 + 10, w - 24, h - 30);
    const sc = red ? (beatK > 0.4 ? 0xd0141c : 0x6a080c) : 0x1f6e7a;
    g.fillStyle(sc, 1); g.fillRect(cx - w / 2 + 16, cy - h / 2 + 14, w - 32, h - 38);
    if (!red) { g.fillStyle(0xbfe8ee, 0.8); for (let i = 0; i < 5; i++) g.fillRect(cx - w / 2 + 24, cy - h / 2 + 22 + i * 9, 20 + ((i * 37 + Math.floor(t / 20)) % 50), 3); }
    else if ((o.pulse > 200 && Math.floor(t / 3) % 9 === 0) || o.pulse >= PULSE.said) {             // the skull, flickering through
      g.fillStyle(0xf5efe0, 1); g.fillCircle(cx, cy - 12, 15 * sw); g.fillRect(cx - 9, cy - 2, 18, 10);
      g.fillStyle(0x140306, 1); g.fillCircle(cx - 6, cy - 13, 4); g.fillCircle(cx + 6, cy - 13, 4); for (let i = -6; i <= 6; i += 4) g.fillRect(cx + i, cy + 2, 1, 6);
    }
    g.fillStyle(C.beigeD, 1); g.fillRect(cx - w / 2 + 14, cy + h / 2 - 13, 30, 4); g.fillStyle(red ? C.red : 0x30ff60, 1); g.fillRect(cx + w / 2 - 22, cy + h / 2 - 13, 4, 3);
    g.fillStyle(C.beigeD, 1); g.fillRect(cx - 20, cy + h / 2, 40, 6); g.fillStyle(0xb8ab8a, 1); g.fillRect(cx - 52, 232, 104, 5);   // stand, keyboard
    if (red) {                                                                       // cables like veins down the desk, throbbing
      g.lineStyle(3, 0x6a0a10, 1); g.lineBetween(cx + 30, cy + h / 2, cx + 60, 236); g.lineBetween(cx + 60, 245, cx + 90, 330); g.lineBetween(cx - 40, cy + h / 2, cx - 70, 300);
      g.lineStyle(1, 0xff3030, 0.4 + beatK * 0.6); g.lineBetween(cx + 30, cy + h / 2, cx + 60, 236); g.lineBetween(cx + 60, 245, cx + 90, 330); g.lineBetween(cx - 40, cy + h / 2, cx - 70, 300);
    }
    // the phone
    const ring = o.phone && (t % 75) < 40, px = 262 + (ring ? (Math.random() - 0.5) * 3 : 0);
    g.fillStyle(0x2a2a2e, 1); g.fillRect(px, 222, 32, 14); g.fillStyle(0x3a3a40, 1); g.fillRect(px + 2, 216, 28, 7);
    g.fillStyle(ring && t % 10 < 5 ? 0xff3030 : 0x401010, 1); g.fillRect(px + 25, 226, 4, 3);
    // the chair, and ELIAS
    g.fillStyle(0x0a0a0d, 1); g.fillRect(470, 176, 52, 100); g.fillRect(476, 276, 40, 8); g.fillRect(494, 284, 4, 50); g.fillRect(476, 332, 40, 4);
    if (o.man) {
      const sway = o.still ? 0 : Math.sin(t * 0.03) * 1.5;
      g.fillStyle(0x050507, 1); g.fillEllipse(482 + sway, 176, 34, 40); g.fillPoints([{ x: 452, y: 268 }, { x: 462 + sway, y: 196 }, { x: 504 + sway, y: 196 }, { x: 516, y: 268 }], true);
      g.fillRect(430, 222, 40, 9);                                                     // (his arm out to the keyboard)
      g.lineStyle(1, gc, 0.55); g.strokeEllipse(482 + sway, 176, 34, 40);              // (the screen lighting his rim)
      if (o.still) { g.fillStyle(0xcfe8ee, 0.85); g.fillRect(467 + sway, 172, 3, 2); }  // (one eye, open, catching the light)
    }
  }
  /** His desktop up close (the CRT's screen, filling the picture): 'mail' - letters flying into the bin one by one; 'photo' - the family photo, his sister's face eaten by blocks. */
  drawDesk(g, u, kind) {
    const W = VIEW_W;
    g.fillStyle(0x1f5d63, 1); g.fillRect(0, 0, W, VIEW_H);
    g.fillStyle(0xbdbab3, 1); g.fillRect(0, VIEW_H - 22, W, 22); g.fillStyle(0x8a8780, 1); g.fillRect(4, VIEW_H - 19, 46, 16); g.fillStyle(0xd6161e, 1); g.fillRect(8, VIEW_H - 16, 10, 10);
    for (let i = 0; i < 3; i++) { g.fillStyle(0xe6d27a, 1); g.fillRect(18, 40 + i * 52, 26, 18); g.fillStyle(0xd0b860, 1); g.fillRect(18, 37 + i * 52, 12, 4); }
    const bx = W - 60, by = VIEW_H - 76, full = kind === 'mail' ? Math.min(1, Math.max(0, (u - 40) / 360)) : 1;   // the bin
    g.fillStyle(0x9a9a9e, 1); g.fillRect(bx, by, 30, 34); g.fillStyle(0x6a6a70, 1); g.fillRect(bx - 3, by - 4, 36, 5);
    if (full > 0) { g.fillStyle(0xf0f0f0, 1); g.fillRect(bx + 3, by + 34 - 30 * full, 24, 30 * full); }
    const win = (x, y, w, h, title) => { g.fillStyle(0x1e1e24, 1); g.fillRect(x - 1, y - 1, w + 2, h + 2); g.fillStyle(0xd4d2ce, 1); g.fillRect(x, y, w, h); g.fillStyle(0x1c2a6e, 1); g.fillRect(x + 3, y + 3, w - 6, 12); this.oWin.setVisible(true).setText(title).setColor('#ffffff').setPosition(x + 8, y + 5); };
    if (kind === 'mail') {
      const L = ['FROM: MOM          RE: SUNDAY?', 'FROM: JUNE         RE: CALL ME', 'FROM: JUNE         RE: ARE YOU OK??', 'FROM: DR. HALE     RE: MISSED APPT', 'FROM: MOM          RE: (NO SUBJECT)', 'FROM: JUNE         RE: PLEASE'];
      win(150, 50, 340, 190, 'MAIL - INBOX (6)');
      L.forEach((s, i) => {
        const at = 40 + i * 60, q = Math.min(1, Math.max(0, (u - at) / 40));
        if (q <= 0) { g.fillStyle(0xffffff, 1); g.fillRect(160, 74 + i * 26, 320, 20); this.drawLine(g, s, 166, 80 + i * 26, 0x141418); return; }
        if (q < 1) { const x = 160 + (bx - 160) * q * q, y = 74 + i * 26 + (by - 74 - i * 26) * q * q, sc = 1 - q * 0.85; g.fillStyle(0xffffff, 1); g.fillRect(x, y, 320 * sc, 20 * sc); g.fillStyle(0xd6161e, 1); g.fillRect(x, y + 9 * sc, 320 * sc, 2); }
      });
      const cq = Math.min(1, ((u % 60) / 30)); g.fillStyle(0xffffff, 1); g.fillPoints([[0, 0], [0, 15], [4, 11], [7, 18], [9, 17], [6, 10], [11, 10]].map(([px, py]) => ({ x: 200 + 260 * cq + px, y: 90 + (Math.floor(u / 60) % 6) * 26 + py })), true);
    } else {
      win(170, 34, 300, 230, 'FAMILY.BMP');
      g.fillStyle(0x7ab0d8, 1); g.fillRect(180, 54, 280, 140); g.fillStyle(0x5a8a3a, 1); g.fillRect(180, 160, 280, 34);   // sky, grass
      const fig = (x, h, shirt) => { g.fillStyle(shirt, 1); g.fillRect(x - 12, 194 - h + 26, 24, h - 26); g.fillStyle(0xe0b89a, 1); g.fillCircle(x, 194 - h + 14, 12); g.fillStyle(0x3a2418, 1); g.fillRect(x - 12, 194 - h, 24, 7); };
      fig(270, 96, 0x3a5a9a);                                                               // him
      const gone = Math.min(1, Math.max(0, (u - 90) / 380));
      if (gone < 1) {
        fig(340, 74, 0xc04a6a);                                                             // his sister, smaller
        const cells = 42, n = Math.floor(gone * cells);
        for (let i = 0; i < n; i++) { const j = (i * 17) % cells, cx = 326 + (j % 6) * 5, cy = 120 + 14 * 0 + Math.floor(j / 6) * 5 + 8; g.fillStyle([0x000000, 0xff2a2a, 0xffffff][(i + Math.floor(u / 4)) % 3], 1); g.fillRect(cx - 2, cy, 5, 5); }
        if (gone > 0.5) { g.fillStyle(0x7ab0d8, (gone - 0.5) * 2); g.fillRect(326, 120, 30, 74); }
      }
      if (u > 470) { g.fillStyle(0xffffff, 0.15); g.fillRect(326, 120, 30, 74); }        // (a pale gap where she stood)
      g.fillStyle(0x141418, 1); g.fillRect(190, 214, 260, 12); g.fillStyle(0xd6161e, 1); g.fillRect(192, 216, 256 * gone, 8);
      this.oSmall.setVisible(true).setText(gone < 1 ? 'REMOVING UNNEEDED DATA... ' + Math.floor(gone * 100) + '%' : 'DONE. 1 PERSON REMOVED.').setPosition(190, 232);
    }
  }
  /** A line of text drawn as little bars (the mail list) - letters as dark blocks so the picture stays one graphics. */
  drawLine(g, s, x, y, c) { g.fillStyle(c, 1); for (let i = 0; i < s.length; i++) if (s[i] !== ' ') g.fillRect(x + i * 5, y, 4, 7); }
  /**
   * The webcam (`take` 0: he talks to it; 1: THE TAKING): his face far too close, grey-lit by the screen, eyes wide and
   * dry, not blinking; grain and a red cast; REC and a timestamp. Taking: USER INACTIVE runs up to 71:59:59, cables -
   * his hazard-striped ones - creep in from the edges toward his head, a heart monitor along the bottom speeds up, the
   * face starts to tear, the trace goes flat, and the picture bursts into static and black.
   */
  drawCam(g, t, u, take) {
    const W = VIEW_W, cx = W / 2, cy = 168, jit = take ? Math.min(3, u / 120) : 0;
    g.fillStyle(0x0d0808, 1); g.fillRect(0, 0, W, VIEW_H);
    for (let i = 0; i < 120; i++) { g.fillStyle(0x2a1414, 0.5); g.fillRect(Math.random() * W, Math.random() * VIEW_H, 2, 2); }
    if (!(take && u >= TAKE.burst)) {
      const talk = !take && [[90, 37], [290, 25], [500, 23]].some(([at, n]) => u >= at && u < at + n * ORIGIN.type * 1.1);
      const mouth = talk ? 2 + Math.abs(Math.sin(u * 0.5)) * 6 : 1;
      g.fillStyle(0x15100e, 1); g.fillEllipse(cx, cy + 150, 260, 130);                       // shoulders
      g.fillStyle(0x6e6a62, 1); g.fillEllipse(cx + jit * (Math.random() - 0.5), cy, 150, 190);   // the face, lit grey by the screen
      g.fillStyle(0x4e4a44, 1); g.fillEllipse(cx - 46, cy + 10, 50, 150); g.fillEllipse(cx + 50, cy + 14, 44, 140);   // shadowed sides
      g.fillStyle(0x121010, 1); g.fillEllipse(cx, cy - 86, 160, 70);                              // hair
      for (const s of [-1, 1]) {
        const ex = cx + s * 34, ey = cy - 12;
        g.fillStyle(0x2a2420, 1); g.fillEllipse(ex, ey + 8, 44, 30);                               // dark rings under them
        g.fillStyle(0xe8e4d8, 1); g.fillEllipse(ex, ey, 34, 22);                                   // wide open
        g.lineStyle(1, 0xa03030, 0.6); g.lineBetween(ex - 14, ey + 2, ex - 6, ey); g.lineBetween(ex + 14, ey - 3, ex + 7, ey - 1);   // bloodshot
        const lx = take ? 0 : Math.sin(t * 0.01) * 2; g.fillStyle(0x1a1410, 1); g.fillCircle(ex + lx, ey, 5); g.fillStyle(0xffffff, 1); g.fillRect(ex + lx + 1, ey - 3, 2, 2);
      }
      g.fillStyle(0x3a3430, 1); g.fillRect(cx - 3, cy + 6, 6, 26);                                // nose shadow
      g.fillStyle(0x1a1010, 1); g.fillEllipse(cx, cy + 52, 40, mouth);                             // mouth
      if (take) {                                                                                 // THE TAKING
        const k = Math.min(1, Math.max(0, (u - TAKE.cables[0]) / (TAKE.cables[1] - TAKE.cables[0])));
        const ends = [[0, 40, cx - 60, cy - 40], [W, 60, cx + 60, cy - 50], [0, 300, cx - 50, cy + 60], [W, 280, cx + 56, cy + 50], [120, 0, cx - 20, cy - 80], [520, 0, cx + 26, cy - 78]];
        ends.forEach(([x0, y0, x1, y1], i) => {
          const q = Math.min(1, k * 1.2 - i * 0.03); if (q <= 0) return;
          const segs = 14, pts = [];
          for (let s = 0; s <= segs * q; s++) { const a = s / segs; pts.push([x0 + (x1 - x0) * a + Math.sin(a * 7 + t * 0.08 + i) * 16 * (1 - a), y0 + (y1 - y0) * a + Math.cos(a * 6 + t * 0.07 + i) * 12 * (1 - a)]); }
          for (let s = 1; s < pts.length; s++) { g.lineStyle(7, s % 2 ? 0xd0a020 : 0x141414, 1); g.lineBetween(pts[s - 1][0], pts[s - 1][1], pts[s][0], pts[s][1]); }
          const e = pts[pts.length - 1]; g.fillStyle(0x2a2a30, 1); g.fillCircle(e[0], e[1], 6); g.fillStyle(0xff2a2a, 1); g.fillCircle(e[0], e[1], 2);
        });
        if (u > 300) for (let i = 0; i < (u - 300) / 10; i++) { g.fillStyle([0x000000, 0xff2a2a, 0x6e6a62][i % 3], 1); g.fillRect(cx - 75 + Math.random() * 150, cy - 95 + Math.random() * 190, 4 + Math.random() * 30, 2 + Math.random() * 4); }   // (his face tearing)
        const mY = VIEW_H - 40; g.fillStyle(0x000000, 0.85); g.fillRect(0, mY - 20, W, 40);              // the heart monitor
        const beat = Math.max(10, 52 - Math.floor(u / 10)), flat = u >= TAKE.flat;
        g.lineStyle(2, flat ? 0xff3030 : 0x30ff60, 1);
        let px = 0, py = mY;
        for (let x = 0; x < W; x += 3) { const ph = (x / 3 + u) % beat, y = flat ? mY : ph === 0 ? mY - 14 : ph === 1 ? mY + 8 : ph === 4 ? mY - 4 : mY; g.lineBetween(px, py, x, y); px = x; py = y; }
        const secs = Math.min(259199, Math.floor(Math.pow(Math.min(1, u / 390), 2) * 259199)), hh = Math.floor(secs / 3600), mm = Math.floor(secs / 60) % 60, ss = secs % 60, p2 = (v) => String(v).padStart(2, '0');
        this.oBig.setVisible(true).setFontSize(9).setColor('#ff3030').setText('USER INACTIVE  ' + p2(hh) + ':' + p2(mm) + ':' + p2(ss)).setPosition(W / 2, 84);
      }
    } else if (u < TAKE.black) { for (let i = 0; i < 400; i++) { g.fillStyle(Math.random() < 0.5 ? 0xffffff : 0x000000, 1); g.fillRect(Math.random() * W, Math.random() * VIEW_H, 3, 2); } }   // static
    else { g.fillStyle(0x000000, 1); g.fillRect(0, 0, W, VIEW_H); }
    g.fillStyle(0x200000, 0.25); g.fillRect(0, 0, W, VIEW_H);                                            // the red cast
    if (!(take && u >= TAKE.black)) { g.fillStyle(0xff2020, t % 60 < 30 ? 1 : 0.2); g.fillCircle(W - 248, 50, 4); this.oWin.setVisible(true).setColor('#ffffff').setText('REC   12/24/1997  11:5' + (take ? '9' : '8') + ' PM').setPosition(W - 238, 46); }
  }
  /** ITEMS KEPT: black, one of his pop-ups typing what it did; then it renames itself. */
  drawKept(g, u) {
    const w = 440, h = 110, x = (VIEW_W - w) / 2, y = 110;
    if (u < 20) return;
    g.fillStyle(0x1e1e24, 1); g.fillRect(x - 1, y - 1, w + 2, h + 2); g.fillStyle(0xd4d2ce, 1); g.fillRect(x, y, w, h); g.fillStyle(0xd6161e, 1); g.fillRect(x + 3, y + 3, w - 6, 12);
    this.oHead.setVisible(true).setText('WIPER.EXE').setPosition(x + 8, y + 5).setAlpha(1);
    this.oWin.setVisible(true).setColor('#141418').setText(this.linesAt(KEPT.lines, u)).setPosition(x + 16, y + 26);
    if (u >= KEPT.rename) {
      const k = Math.min(1, (u - KEPT.rename) / 10), y2 = y + h + 24;
      g.fillStyle(0x1e1e24, k); g.fillRect(x + 39, y2 - 1, w - 78, 46); g.fillStyle(0x140406, k); g.fillRect(x + 40, y2, w - 80, 44);
      this.oBig.setVisible(true).setFontSize(8).setColor('#ff3030').setText(this.typed('WIPER.EXE HAS RENAMED ITSELF:\nWIPERWARE.EXE', u - KEPT.rename, true)).setPosition(VIEW_W / 2, y2 + 22);
    }
  }
}

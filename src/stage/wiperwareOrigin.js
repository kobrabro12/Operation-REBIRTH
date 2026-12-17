// WIPERWARE's ORIGIN (copied onto WiperwareBossStage at the bottom of wiperwareBossStage.js; a name used twice
// throws): a long found-footage prologue before his entrance - how he came to be. Recovered files from a hard drive
// nobody could wipe: ELIAS VOSS, a lonely night-shift server tech, writes a little cleaner program called WIPER. It
// deletes his old emails "because they made him sad", then his sister from the family photo (and from his memory),
// tells him the phone is spam and the outside is unused space - and on a webcam recording on Christmas Eve 1997 he
// says it told him he's taking up too much space, that it can make room. Then MAKING ROOM, all red with black
// silhouettes: the computer laughs, WIPERWARE rises out of it, throws him into the wall, lifts him by the neck - YOU
// MADE ME TO DELETE WHAT YOU DON'T NEED. ...AND I DON'T NEED YOU. - and snaps it. USER DELETED: 1 / ITEMS KEPT: 1
// (HEART.SYS - HUMAN - STILL WARM). WIPER renames itself WIPERWARE. The empty room, the computer beating like a heart:
// I DIDN'T DELETE HIM. I KEPT THE BEST PART. - and then his usual entrance.
// Drawn in code on the screen layer over everything (`oG`, depth 55; texts 56), with a dying VCR over it. The music
// waits for it (stopMusic, then match.startMusic at the end). A fresh press skips to his entrance.
import { FONT, VIEW_W, VIEW_H } from '../config.js';
import { sfx } from '../audio/sfx.js';
import { stopMusic } from '../audio/music.js';
import { BossArena } from './bossBase.js';

// the scenes, in frames: each has its kind (what's drawn), a file header, and lines typed at frames into it
export const ORIGIN = {
  n: 5080, type: 2,                                                   // the whole prologue; frames a letter as text types
  scenes: [
    { kind: 'title', from: 0, to: 330 },
    { kind: 'room', from: 330, to: 960, head: 'FILE 001   DEVLOG.TXT   03/14/1997   02:11 AM', lines: [[50, 'MY NAME IS ELIAS VOSS. I FIX SERVERS ON THE NIGHT SHIFT.'], [210, 'I WROTE A LITTLE PROGRAM. IT FINDS THE FILES I DON\'T NEED AND DELETES THEM.'], [420, 'I CALLED IT WIPER. IT\'S THE ONLY THING IN THIS HOUSE THAT LISTENS.']] },
    { kind: 'mail', from: 960, to: 1480, head: 'FILE 014   DEVLOG.TXT   04/02/1997   03:40 AM', lines: [[60, 'IT DELETED MY OLD EMAILS. I NEVER ASKED IT TO.'], [220, 'IT SAID THEY WERE MAKING ME SAD.'], [380, '...IT WAS RIGHT.']] },
    { kind: 'photo', from: 1480, to: 2110, head: 'FILE 052   DEVLOG.TXT   06/19/1997   04:02 AM', lines: [[40, 'I CAN\'T REMEMBER MY SISTER\'S FACE.'], [230, 'THERE ARE NO BACKUPS. I CHECKED. I CHECKED FOUR TIMES.'], [450, 'WIPER SAYS I NEVER HAD A SISTER.']] },
    { kind: 'phone', from: 2110, to: 2700, head: 'FILE 101   DEVLOG.TXT   09/30/1997   ??:?? ??', lines: [[60, 'SOMEONE KEEPS CALLING. WIPER SAYS IT\'S SPAM.'], [300, 'I HAVEN\'T LEFT THIS ROOM IN 19 DAYS.'], [430, 'WIPER SAYS OUTSIDE IS JUST UNUSED SPACE.']] },
    { kind: 'cam', from: 2700, to: 3180, head: 'FILE 188   WEBCAM_0188.AVI   12/24/1997', who: 'ELIAS', lines: [[90, 'IT SAYS I\'M TAKING UP TOO MUCH SPACE.'], [290, 'IT SAYS IT CAN MAKE ROOM.']] },
    { kind: 'snap', from: 3180, to: 4020 },
    { kind: 'kept', from: 4020, to: 4460 },
    { kind: 'pulse', from: 4460, to: 5080, lines: [[30, 'THEY FOUND THE HOUSE EMPTY.'], [160, 'THE COMPUTER WAS STILL WARM.'], [270, 'IT HAD A PULSE.']] },
  ],
};
// MAKING ROOM (frames into its scene; all red, everything a black silhouette): the computer laughs, the computer
// lifts off the desk as HIS HEAD on a body rising under it, he steps down and walks to Elias, winds up and hits him
// into the wall with a giant blow, Elias slides down it, the claw takes him by the neck and lifts him in front of the
// screen, the two lines, the snap
const SNAP = { laugh: [10, 150], rise: [150, 250], walk: [250, 326], wind: 326, swing: 344, hit: 350, wall: 380, slid: 440, grab: [460, 508], lift: [508, 556],
  lines: [[568, 'YOU MADE ME TO DELETE WHAT YOU DON\'T NEED.'], [674, '...AND I DON\'T NEED YOU.']], snap: 756 };
// ITEMS KEPT (frames into its scene): the pop-up's lines, then the rename
const KEPT = { lines: [[30, 'FREEING UP SPACE... DONE.'], [110, 'USER DELETED: 1'], [180, 'ITEMS KEPT: 1   (HEART.SYS - HUMAN - STILL WARM)']], rename: 310 };
// THE PULSE (frames into its scene): his line, NOW., and the cut to his entrance
const PULSE = { said: 360, now: 560, pops: 24, popFrom: 24, popEvery: 13 };   // (+ the laughing pop-ups on its screen: how many, from when, how often)
// colours: the night room, the CRT's glow, his red
const C = { night: 0x07070c, wall: [0x0b0c14, 0x0d0f19, 0x10121d], glow: 0x2a8a96, beige: 0xcdbf9e, beigeD: 0x9c8e70, red: 0xff2a2a, wood: 0x2a1d15, woodD: 0x1a120d };

/** WIPERWARE's origin prologue: the recovered files played before his entrance. */
export class WiperOrigin {
  /** Starts the prologue (from his startIntro, with a player watching): the screen layer, the music held back. */
  startOrigin(match) {
    this.origin = { t: 0, said: new Set() };
    if (!this.oG) {
      const s = match, T = (size, color, o = {}) => s.add.text(0, 0, '', { fontFamily: FONT, fontSize: size + 'px', color, lineSpacing: 5, ...o }).setDepth(56).setVisible(false);
      this.oG = s.add.graphics().setDepth(55); this.oBox = s.add.graphics().setDepth(55.5);   // (oBox: text boxes that mustn't zoom with the picture)
      this.oHead = T(8, '#d8d2c0'); this.oBody = T(8, '#ffffff', { wordWrap: { width: VIEW_W - 90 }, stroke: '#000000', strokeThickness: 3 });
      this.oBig = T(10, '#ff3030', { align: 'center', wordWrap: { width: VIEW_W - 120 }, stroke: '#140306', strokeThickness: 4 }).setOrigin(0.5);
      this.oSmall = T(7, '#ffffff', { stroke: '#000000', strokeThickness: 2 });
      this.oWin = T(8, '#141418', { wordWrap: { width: 410 }, lineSpacing: 7 });
      s.addUI(this.oG, this.oBox, this.oHead, this.oBody, this.oBig, this.oSmall, this.oWin);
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
    this.oG.clear().setScale(1).setPosition(0, 0); this.oBox.clear(); for (const o of [this.oHead, this.oBody, this.oBig, this.oSmall, this.oWin]) o.setVisible(false);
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
    if (S.kind === 'cam' && u === 400) { sfx('laugh', 0.4, 0.5); sfx('glitch', 0.6, 0.5); }   // (it starts laughing behind him)
    if (S.kind === 'snap') {
      if (u >= SNAP.laugh[0] && u < SNAP.laugh[1] && (u - SNAP.laugh[0]) % 45 === 0) { sfx('laugh', 0.9, 0.55 + (u / SNAP.laugh[1]) * 0.25); sfx('buzz', 0.3, 0.5); }
      if (u === SNAP.rise[0]) { sfx('rumble', 0.9, 0.5); sfx('glitch', 0.9, 0.4); match.shake(4, 30); }
      if (u > SNAP.rise[0] && u < SNAP.rise[1] && u % 18 === 0) sfx('servo', 0.6, 0.5 + (u - SNAP.rise[0]) / 300);
      if (u === SNAP.rise[1] - 6) { sfx('roar', 0.9, 0.5); match.shake(8, 14); }
      if (u > SNAP.walk[0] && u < SNAP.walk[1] && (u - SNAP.walk[0]) % 19 === 0) { sfx('bighit', 0.45, 0.35); match.shake(3, 4); }   // (his footsteps)
      if (u === SNAP.wind) sfx('servo', 1, 0.7);
      if (u === SNAP.swing) sfx('servo', 1, 1.8);
      if (u === SNAP.hit) { sfx('bighit', 1, 0.5); sfx('clank', 0.8, 0.5); match.shake(16, 10); }   // (THE BLOW)
      if (u === SNAP.wall) { sfx('bighit', 1, 0.4); sfx('glass', 0.5, 0.6); sfx('clank', 0.6, 0.5); match.shake(14, 12); }
      if (u === SNAP.grab[1]) { sfx('clank', 0.7, 0.7); sfx('servo', 0.7, 0.6); }
      if (u > SNAP.lift[0] && u < SNAP.lift[1] && u % 12 === 0) sfx('servo', 0.5, 0.45);
      if (u === SNAP.snap) { sfx('bighit', 1, 2.3); sfx('glass', 0.7, 2.6); sfx('clank', 0.8, 2.0); match.shake(6, 6); }
    }
    if (S.kind === 'kept') { if (u === 20) sfx('popup', 0.8, 0.7); if (u === KEPT.rename) { sfx('ding', 0.7, 0.6); sfx('glitch', 0.6, 0.6); } }
    if (S.kind === 'pulse') {
      const p = u % 54; if (p === 0 || p === 12) sfx('bighit', p ? 0.35 : 0.55, 0.32);       // (lub-dub: the computer's heart)
      const pi = (u - PULSE.popFrom) / PULSE.popEvery;                                     // (a laughing pop-up opening on its screen)
      if (u < PULSE.said && pi >= 0 && pi < PULSE.pops && pi === Math.floor(pi)) { sfx('popup', 0.35, 0.7 + Math.random() * 0.5); if (pi % 3 === 0) sfx('laugh', 0.3 + pi * 0.02, 0.6 + Math.random() * 0.5); }
      if (u === PULSE.said) once('said', () => { sfx('laugh', 0.35, 0.45); sfx('glitch', 0.6, 0.5); match.shake(4, 6); });   // (every pop-up closes at once)
      if (u === PULSE.now) once('now', () => { sfx('roar', 0.6, 0.5); sfx('glitch', 1, 0.4); match.shake(12, 12); });
    }
    this.drawOrigin(t);
    return t >= ORIGIN.n;
  }

  // ------------------------------------------------------------------ the drawing
  /** Everything of the prologue at frame `t`: the scene, the tape over it, its texts. */
  drawOrigin(t) {
    const g = this.oG, { S, u, k } = this.originScene(t);
    g.clear().setScale(1).setPosition(0, 0); this.oBox.clear(); for (const o of [this.oHead, this.oBody, this.oBig, this.oSmall, this.oWin]) o.setVisible(false).setAlpha(1);
    this.oBig.setColor('#ff3030'); this.oBody.setColor('#ffffff');
    g.fillStyle(0x000000, 1); g.fillRect(0, 0, VIEW_W, VIEW_H);
    if (S.kind === 'title') this.drawTitle(g, u);
    else if (S.kind === 'room') this.drawRoom(g, t, { man: true });
    else if (S.kind === 'mail') this.drawDesk(g, u, 'mail');
    else if (S.kind === 'photo') this.drawDesk(g, u, 'photo');
    else if (S.kind === 'phone') this.drawRoom(g, t, { man: true, phone: u > 20 && u < 290, boards: true, still: true });
    else if (S.kind === 'cam') this.drawCam(g, t, u);
    else if (S.kind === 'snap') this.drawSnap(g, t, u);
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
    if (S.kind !== 'title' && S.kind !== 'kept') this.drawOTape(g, t, S.kind === 'cam' ? 1.6 : S.kind === 'snap' ? 0.7 : 1);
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
    if (red && o.pulse < PULSE.said) this.drawLaughPops(g, cx, cy, o.pulse, t);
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
  /**
   * THE PULSE's laughing pop-ups: while THEY FOUND THE HOUSE EMPTY... types, little windows keep opening on the
   * computer's screen and spilling round it - HAHA in red, or a laughing face - shaking with laughter; `u` = frames
   * into the scene (one opens every PULSE.popEvery, up to PULSE.pops).
   */
  drawLaughPops(g, cx, cy, u, t) {
    const ha = (x, y, s, c) => { g.fillStyle(c, 1); for (let k = 0; k < 2; k++) { const X = x + k * 8 * s; g.fillRect(X, y, s, 5 * s); g.fillRect(X + 2 * s, y, s, 5 * s); g.fillRect(X, y + 2 * s, 3 * s, s); g.fillRect(X + 4 * s, y + s, s, 4 * s); g.fillRect(X + 6 * s, y + s, s, 4 * s); g.fillRect(X + 5 * s, y, s, s); g.fillRect(X + 4 * s, y + 2 * s, 3 * s, s); } };
    for (let i = 0; i < PULSE.pops; i++) {
      const at = PULSE.popFrom + i * PULSE.popEvery; if (u < at) break;
      const k = Math.min(1, (u - at) / 5), w = 46 * k, h = 30 * k, shake = Math.sin(t * 0.9 + i) * 1.5;
      const x = cx - 78 + ((i * 47) % 128) + shake, y = cy - 52 + ((i * 29) % 76) + Math.abs(Math.sin(t * 0.5 + i * 2)) * -2;
      g.fillStyle(0x140306, 1); g.fillRect(x - 1, y - 1, w + 2, h + 2); g.fillStyle(0xd4d2ce, 1); g.fillRect(x, y, w, h);
      g.fillStyle(0xd6161e, 1); g.fillRect(x + 1, y + 1, w - 2, 6 * k); g.fillStyle(0xffffff, 1); g.fillRect(x + w - 6 * k, y + 2, 3 * k, 3 * k);   // (title bar, X)
      if (k < 1) continue;
      if (i % 3 === 0) {                                                                // a laughing face: ^ ^ and a wide-open mouth
        g.lineStyle(2, 0x141418, 1); g.lineBetween(x + 12, y + 15, x + 15, y + 12); g.lineBetween(x + 15, y + 12, x + 18, y + 15); g.lineBetween(x + 28, y + 15, x + 31, y + 12); g.lineBetween(x + 31, y + 12, x + 34, y + 15);
        g.fillStyle(0x141418, 1); g.fillRect(x + 14, y + 18, 18, 6 + Math.abs(Math.sin(t * 0.8 + i)) * 3); g.fillStyle(0xd6161e, 1); g.fillRect(x + 18, y + 22, 10, 2);
      } else ha(x + 6, y + 12, 2, i % 2 ? 0xd6161e : 0x141418);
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
   * The webcam: his face far too close, grey-lit by the screen, eyes wide and dry, not blinking, mouthing his lines;
   * grain and a red cast; REC and a timestamp. At the end the picture starts to tear (the computer behind him laughing).
   */
  drawCam(g, t, u) {
    const W = VIEW_W, cx = W / 2, cy = 168, tear = Math.max(0, (u - 400) / 80);
    g.fillStyle(0x0d0808, 1); g.fillRect(0, 0, W, VIEW_H);
    for (let i = 0; i < 120; i++) { g.fillStyle(0x2a1414, 0.5); g.fillRect(Math.random() * W, Math.random() * VIEW_H, 2, 2); }
    const talk = [[90, 37], [290, 25]].some(([at, n]) => u >= at && u < at + n * ORIGIN.type * 1.1);
    const mouth = talk ? 2 + Math.abs(Math.sin(u * 0.5)) * 6 : 1, jit = tear * 4 * (Math.random() - 0.5);
    g.fillStyle(0x15100e, 1); g.fillEllipse(cx, cy + 150, 260, 130);                       // shoulders
    g.fillStyle(0x6e6a62, 1); g.fillEllipse(cx + jit, cy, 150, 190);                         // the face, lit grey by the screen
    g.fillStyle(0x4e4a44, 1); g.fillEllipse(cx - 46, cy + 10, 50, 150); g.fillEllipse(cx + 50, cy + 14, 44, 140);   // shadowed sides
    g.fillStyle(0x121010, 1); g.fillEllipse(cx, cy - 86, 160, 70);                              // hair
    for (const s of [-1, 1]) {
      const ex = cx + s * 34, ey = cy - 12;
      g.fillStyle(0x2a2420, 1); g.fillEllipse(ex, ey + 8, 44, 30);                               // dark rings under them
      g.fillStyle(0xe8e4d8, 1); g.fillEllipse(ex, ey, 34, 22);                                   // wide open
      g.lineStyle(1, 0xa03030, 0.6); g.lineBetween(ex - 14, ey + 2, ex - 6, ey); g.lineBetween(ex + 14, ey - 3, ex + 7, ey - 1);   // bloodshot
      const lx = u > 380 ? -6 : Math.sin(t * 0.01) * 2; g.fillStyle(0x1a1410, 1); g.fillCircle(ex + lx, ey, 5); g.fillStyle(0xffffff, 1); g.fillRect(ex + lx + 1, ey - 3, 2, 2);   // (at the end: his eyes slide to the screen beside him)
    }
    g.fillStyle(0x3a3430, 1); g.fillRect(cx - 3, cy + 6, 6, 26);                                // nose shadow
    g.fillStyle(0x1a1010, 1); g.fillEllipse(cx, cy + 52, 40, mouth);                             // mouth
    if (tear > 0) for (let i = 0; i < tear * 14; i++) { g.fillStyle([0x000000, 0xff2a2a, 0x6e6a62][i % 3], 1); g.fillRect(Math.random() * W, Math.random() * VIEW_H, 20 + Math.random() * 120, 2 + Math.random() * 5); }   // (the tape tearing)
    g.fillStyle(0x200000, 0.25 + Math.min(0.5, tear * 0.25)); g.fillRect(0, 0, W, VIEW_H);       // the red cast, deepening
    g.fillStyle(0xff2020, t % 60 < 30 ? 1 : 0.2); g.fillCircle(W - 248, 50, 4); this.oWin.setVisible(true).setColor('#ffffff').setText('REC   12/24/1997  11:58 PM').setPosition(W - 238, 46);
  }
  // ------------------------------------------------------------------ MAKING ROOM (all red, black silhouettes)
  /**
   * MAKING ROOM, a side shot all in red with everything a black silhouette: the beige computer on the desk laughs
   * (HA HA HA shaking out of it), WIPERWARE rises up out of it - monitor head, wide shoulders, cables, two claws - one
   * claw hits Elias out of his chair into the wall, he slides down it, the claw takes him by the neck and lifts him up
   * in front of its screen, it says its two lines and snaps his neck.
   */
  drawSnap(g, t, u) {
    const W = VIEW_W, FLOOR = 300, S = SNAP;
    const band = [0x4a0005, 0x62000a, 0x7e020e, 0x9c0612, 0xb80c16, 0xc8121a, 0xa80a14, 0x80040c];   // red, lightest at the horizon
    band.forEach((c, i) => { g.fillStyle(c, 1); g.fillRect(0, i * 38, W, 38); });
    const glow = u >= S.rise[0] ? 1 : 0.5 + 0.3 * Math.abs(Math.sin(u * 0.3));
    for (let i = 0; i < 4; i++) { g.fillStyle(0xff3a2a, 0.07 * glow * (1 - i * 0.2)); g.fillEllipse(230, 140, 220 + i * 90, 180 + i * 70); }
    const flashBlack = u >= S.snap && u < S.snap + 4;
    if (flashBlack) { g.fillStyle(0x000000, 1); g.fillRect(0, 0, W, VIEW_H); return; }
    const K = 0x000000;
    g.fillStyle(K, 1); g.fillRect(0, FLOOR, W, VIEW_H - FLOOR); g.fillRect(W - 44, 0, 44, FLOOR);     // the floor, the wall
    if (u >= S.wall) { g.lineStyle(2, K, 1); const cy = 205; [[-30, -40], [-26, 30], [-18, -10], [-34, 12]].forEach(([dx, dy]) => g.lineBetween(W - 44, cy, W - 44 + dx, cy + dy)); }   // (cracks where he hit)
    // the desk
    g.fillRect(84, 236, 232, 8); g.fillRect(96, 244, 8, FLOOR - 244); g.fillRect(296, 244, 8, FLOOR - 244); g.fillRect(104, 252, 70, 30);
    // HIM: the computer on the desk is his head - it laughs, then lifts on the body rising under it
    const H = this.snapHim(u);
    this.drawSnapHim(g, H, t, u);
    if (u >= S.laugh[0] && u < S.rise[0] + 30) {                                                  // HA HA HA
      const k = (u - S.laugh[0]) / 40;
      this.oBig.setVisible(true).setColor('#000000').setFontSize(12 + Math.min(10, k * 3)).setText(['HA', 'HA HA', 'HA HA HA', 'HAHAHAHAHA'][Math.min(3, Math.floor(k))]).setPosition(H.x + (Math.random() - 0.5) * 6, H.hy - 80 - Math.min(30, k * 8) + (Math.random() - 0.5) * 4);
    }
    // the chair (knocked over once he's hit)
    g.fillStyle(K, 1);
    if (u < S.hit) { g.fillRect(352, 250, 56, 6); g.fillRect(400, 176, 7, 80); g.fillRect(358, 256, 5, 44); g.fillRect(398, 256, 5, 44); }
    else { const k = Math.min(1, (u - S.hit) / 16), x = 380 + k * 70; g.fillRect(x - 28, FLOOR - 6 - (1 - k) * 40, 56, 6); g.fillRect(x + 22, FLOOR - 12 - (1 - k) * 40, 70 * k + 7 * (1 - k), 7); }
    // ELIAS
    const P = this.snapMan(u, H);
    this.drawSnapMan(g, P);
    if (H.rise > 0) this.drawSnapHands(g, H, P);
    // its lines, in a black bar at the bottom
    const txt = this.linesAt(S.lines, u);
    if (txt && u < S.snap) {
      this.oBody.setVisible(true).setColor('#ff3030').setText('WIPER:  ' + txt);
      this.oBox.fillStyle(K, 1); this.oBox.fillRect(30, VIEW_H - 32 - this.oBody.height, W - 60, this.oBody.height + 20); this.oBody.setPosition(44, VIEW_H - 22 - this.oBody.height);
    }
    // the camera: pushing in on him while it talks, then a hard cut close on the snap
    const J = this.snapJoints(P), F = { x: (J.sh.x + H.x) / 2 + 10, y: J.sh.y + 10 };
    let z = 1;
    if (u >= S.lift[1]) z = 1 + 0.45 * Math.min(1, (u - S.lift[1]) / (S.snap - S.lift[1]));
    if (u >= S.snap) { z = 2.1; F.x = J.sh.x; F.y = J.sh.y; }
    if (z > 1) { const k = (z - 1) / 1.1, sx = F.x + (320 - F.x) * Math.min(1, k * 1.4), sy = F.y + (170 - F.y) * Math.min(1, k * 1.4); g.setScale(z).setPosition(sx - F.x * z, sy - F.y * z); }
  }
  /**
   * Where WIPERWARE is at frame `u` of MAKING ROOM: `x` / `hy` = his head (the computer) - on the desk, shaking while it
   * laughs, then lifted as he rises (`rise`), then carried as he walks to Elias (`walk`, `step` = the stride); his
   * shoulders, and where each claw is (the right one winds up and hits Elias, `big` while it does).
   */
  snapHim(u) {
    const S = SNAP, q = (a, b) => Math.min(1, Math.max(0, (u - a) / (b - a))), sm = (k) => k * k * (3 - 2 * k);
    const rise = q(S.rise[0], S.rise[1]), e = 1 - Math.pow(1 - rise, 3), walk = q(S.walk[0], S.walk[1]);
    const shake = u >= S.laugh[0] && u < S.rise[1] ? (Math.random() - 0.5) * (u < S.laugh[1] ? 3 : 5) : 0, bob = u >= S.rise[1] ? Math.sin(u * 0.05) * 3 : 0;
    const H = { x: 207 + 83 * sm(walk) + shake, hy: 191 - 116 * e + bob + (walk > 0 && walk < 1 ? Math.abs(Math.sin(walk * Math.PI * 4)) * -4 : 0), rise: e, walk, legs: q(S.walk[0] - 10, S.walk[0] + 20), step: walk > 0 && walk < 1 ? Math.sin(walk * Math.PI * 4) : 0 };
    H.shL = { x: H.x - 50, y: H.hy + 62 }; H.shR = { x: H.x + 50, y: H.hy + 58 };
    const lerpP = (a, b, k) => ({ x: a.x + (b.x - a.x) * k, y: a.y + (b.y - a.y) * k });
    const restL = { x: H.x - 108, y: H.hy + 44 }, restR = { x: H.x + 112, y: H.hy + 26 }, hide = { x: H.x, y: H.hy + 70 };
    const grow = q(S.rise[0] + 40, S.rise[1]);                                       // (the claws unfold out of him as he rises)
    H.L = { ...lerpP(hide, restL, grow), ang: -0.6, open: 1, big: 1 }; H.R = { ...lerpP(hide, restR, grow), ang: 0.5, open: 1, big: 1 };
    const target = { x: 392, y: 180 };                                               // (Elias's head, recoiling in his chair)
    if (u >= S.wind && u < S.swing) Object.assign(H.R, lerpP(restR, { x: H.x - 30, y: H.hy - 46 }, sm(q(S.wind, S.swing))), { ang: -0.4, open: 0, big: 1.5 });   // the wind-up, high behind his head
    else if (u >= S.swing && u < S.hit + 8) Object.assign(H.R, lerpP({ x: H.x - 30, y: H.hy - 46 }, target, q(S.swing, S.hit)), { ang: 1.6, open: 0, big: 1.7 });   // THE BLOW
    else if (u >= S.hit + 8 && u < S.grab[0]) Object.assign(H.R, lerpP(target, restR, q(S.hit + 8, S.hit + 40)), { ang: 0.5, open: 0.5, big: 1 });
    return H;
  }
  /** Elias at frame `u` of MAKING ROOM: a pose (hip, torso angle, head tilt, arm and leg angles), the claw `H.R` holding him once it has him. */
  snapMan(u, H) {
    const S = SNAP, q = (a, b) => Math.min(1, Math.max(0, (u - a) / (b - a))), PI = Math.PI;
    const seated = { x: 385, y: 245, ta: -0.12, na: -0.15, a1: -2.2, a2: -1.6, b1: -2.2, b2: -1.5, l1: -1.6, l2: PI, m1: -1.5, m2: PI };
    const recoil = { ...seated, ta: 0.28, na: 0.1, a1: -0.9, a2: -0.3, b1: -0.6, b2: -0.1 };
    const fly = { x: 572, y: 200, ta: 1.9, na: 0.6, a1: -1.4, a2: -1.2, b1: -1.0, b2: -0.8, l1: -1.9, l2: -2.3, m1: -1.6, m2: -2.0 };
    const slump = { x: 560, y: 294, ta: 0.22, na: 0.7, a1: PI - 0.3, a2: PI - 0.1, b1: PI + 0.2, b2: PI, l1: -1.45, l2: -1.75, m1: -1.6, m2: -2.1 };
    const mix = (a, b, k) => { const o = {}; for (const key in a) o[key] = a[key] + (b[key] - a[key]) * k; return o; };
    let P;
    if (u < S.laugh[0] + 20) P = seated;
    else if (u < S.hit) P = mix(seated, recoil, q(S.laugh[0] + 20, S.laugh[0] + 60));
    else if (u < S.wall) { P = mix(recoil, fly, q(S.hit, S.wall)); P.y -= Math.sin(q(S.hit, S.wall) * PI) * 50; }
    else if (u < S.grab[1]) P = mix(fly, slump, q(S.wall, S.slid));
    else {                                                                            // held up by the neck in front of its screen
      const k = q(S.lift[0], S.lift[1]), sway = Math.sin(u * 0.09) * 0.12, dead = u >= S.snap;
      const held = { x: 0, y: 0, ta: 0.04, na: dead ? 2.25 : -0.1, a1: dead ? PI - 0.05 : -0.9, a2: dead ? PI : 0.4, b1: dead ? PI + 0.08 : -0.6, b2: dead ? PI : 0.7, l1: PI + sway, l2: PI + sway * 1.5, m1: PI - 0.15 - sway, m2: PI - sway };
      P = mix(slump, held, k);
      if (dead && u < S.snap + 3) P.na = 2.25 * ((u - S.snap + 1) / 3);
      if (dead && u < S.snap + 10) P.ta += Math.sin((u - S.snap) * 1.3) * 0.08 * (1 - (u - S.snap) / 10);   // (the jolt)
      if (!dead && u > S.lines[0][0]) { P.l1 += Math.sin(u * 0.4) * 0.25; P.m1 -= Math.sin(u * 0.37) * 0.25; }   // (kicking)
    }
    if (u >= S.grab[0]) {                                                             // the claw goes for his neck, then lifts him
      const neckSlump = this.snapJoints(slump).sh, hold = { x: H.x + 104, y: H.hy + 36 };   // (in front of his screen)
      const kg = q(S.grab[0], S.grab[1]), kl = q(S.lift[0], S.lift[1]);
      const at = { x: neckSlump.x + (hold.x - neckSlump.x) * kl, y: neckSlump.y + (hold.y - neckSlump.y) * kl };
      const from = { x: H.x + 112, y: H.hy + 26 }, grip = { x: at.x - 10, y: at.y + 4 };   // (round his neck, below his head - so the snap shows)
      H.R.x = from.x + (grip.x - from.x) * kg; H.R.y = from.y + (grip.y - from.y) * kg; H.R.ang = 1.25; H.R.open = 1 - kg * 0.75;
      if (kl > 0) { const J = this.snapJoints(P); P.x += at.x - J.sh.x; P.y += at.y - J.sh.y + 4; }
    }
    return P;
  }
  /** The joints of an Elias pose: hip, shoulder (neck), head, elbows, hands, knees, feet. Angles: 0 = up, +pi/2 = right. */
  snapJoints(P) {
    const d = (a, l, o) => ({ x: o.x + Math.sin(a) * l, y: o.y - Math.cos(a) * l });
    const hip = { x: P.x, y: P.y }, sh = d(P.ta, 54, hip), head = d(P.ta + P.na, 15, sh);
    return { hip, sh, head, e1: d(P.a1, 26, sh), h1: d(P.a2, 24, d(P.a1, 26, sh)), e2: d(P.b1, 26, sh), h2: d(P.b2, 24, d(P.b1, 26, sh)), k1: d(P.l1, 38, hip), f1: d(P.l2, 40, d(P.l1, 38, hip)), k2: d(P.m1, 38, hip), f2: d(P.m2, 40, d(P.m1, 38, hip)) };
  }
  /** Elias as a black silhouette: thick limbs, a torso, a round head. */
  drawSnapMan(g, P) {
    const J = this.snapJoints(P), K = 0x000000, line = (w, a, b) => { g.lineStyle(w, K, 1); g.lineBetween(a.x, a.y, b.x, b.y); g.fillStyle(K, 1); g.fillCircle(b.x, b.y, w / 2); };
    line(9, J.hip, J.k2); line(8, J.k2, J.f2); line(8, J.sh, J.e2); line(7, J.e2, J.h2);       // far limbs
    line(16, J.hip, J.sh);                                                                       // torso
    line(10, J.hip, J.k1); line(9, J.k1, J.f1); line(8, J.sh, J.e1); line(7, J.e1, J.h1);       // near limbs
    g.fillStyle(K, 1); g.fillCircle(J.head.x, J.head.y, 12); g.fillCircle((J.sh.x + J.head.x) / 2, (J.sh.y + J.head.y) / 2, 6);
  }
  /**
   * WIPERWARE as a black silhouette. Its HEAD is the computer from the desk (side on, the screen facing Elias, two slits
   * of light on it); under it a neck, wide shoulders and a torso that grows up out of the desk as he rises (clipped at
   * the desk top until he steps down), cables off his back, then long legs unfolding down to the floor as he walks.
   */
  drawSnapHim(g, H, t, u) {
    const K = 0x000000, x = H.x, y = H.hy, FLOOR = 300;
    g.fillStyle(K, 1);
    if (H.rise > 0) {
      const bot = H.legs > 0 ? y + 150 : Math.min(y + 150, 236);
      const pts = [[x - 56, y + 60], [x + 56, y + 56], [x + 38, y + 112], [x + 30, y + 150], [x - 26, y + 150], [x - 36, y + 112]].map(([px, py]) => ({ x: px, y: Math.min(py, bot) }));
      if (bot > y + 46) g.fillPoints(pts, true);                                                  // shoulders, torso
      g.fillRect(x - 10, y + 40, 22, Math.max(0, Math.min(24, bot - y - 40)));                     // neck
      for (let i = 0; i < 5; i++) { const a = -2.4 + i * 0.25, l = (30 + (i % 2) * 18) * H.rise; g.lineStyle(4, K, 1); g.lineBetween(x - 36, y + 80, x - 36 + Math.sin(a + Math.sin(t * 0.05 + i) * 0.1) * l, y + 80 - Math.cos(a) * l); }   // cables off his back
      for (const s of [H.shL, H.shR]) if (s.y < bot) g.fillCircle(s.x, s.y, 13);
      if (H.legs > 0) {                                                                            // his legs, unfolding to the floor, striding
        const hip = y + 146, len = (FLOOR - hip) * H.legs;
        for (const [side, w] of [[-1, 12], [1, 14]]) {
          const sw = H.step * 0.45 * side, knee = { x: x + side * 10 + Math.sin(sw) * len * 0.5, y: hip + Math.cos(sw) * len * 0.5 }, foot = { x: knee.x + Math.sin(sw * 0.4) * len * 0.5, y: Math.min(FLOOR, knee.y + len * 0.5) };
          g.lineStyle(w, K, 1); g.lineBetween(x + side * 10, hip, knee.x, knee.y); g.lineBetween(knee.x, knee.y, foot.x, foot.y); g.fillCircle(knee.x, knee.y, w / 2); g.fillRect(foot.x - 6, foot.y - 6, 22, 6);
        }
      }
    }
    g.fillStyle(K, 1); g.fillPoints([{ x: x - 57, y: y - 25 }, { x: x + 57, y: y - 45 }, { x: x + 57, y: y + 45 }, { x: x - 57, y: y + 37 }], true);   // THE HEAD: the computer
    if (H.rise <= 0) g.fillRect(x - 21, y + 37, 50, 8);                                             // (its stand, while it's still on the desk)
    if (H.rise > 0.5) { g.fillRect(x - 40, y - 42, 4, 16); g.fillRect(x + 6, y - 52, 3, 16); }      // broken antennas
    const laughing = u >= SNAP.laugh[0] && u < SNAP.rise[0] && t % 18 < 9;
    if (H.rise > 0.6 || laughing) { const blink = t % 140 < 4; g.fillStyle(0xff8a7a, blink ? 0.2 : 1); g.fillRect(x + 22, y - 10, 18, 3); g.fillRect(x + 44, y - 12, 9, 3); }   // its eyes, two slits facing Elias
  }
  /** His two claws on their cables from the shoulders (the right one holds Elias once it has him - drawn over him). */
  drawSnapHands(g, H, P) {
    const K = 0x000000;
    for (const [sh, h] of [[H.shL, H.L], [H.shR, H.R]]) {
      g.lineStyle(6, K, 1); let px = sh.x, py = sh.y;
      for (let i = 1; i <= 12; i++) { const a = i / 12, sag = Math.sin(a * Math.PI) * 30, x = sh.x + (h.x - sh.x) * a, y = sh.y + (h.y - sh.y) * a + sag; g.lineBetween(px, py, x, y); px = x; py = y; }
      const B = h.big || 1;
      g.fillStyle(K, 1); g.fillCircle(h.x, h.y, (h.open < 0.5 ? 11 : 15) * B);
      for (let f = 0; f < 4; f++) {                                                               // four long fingers, curled shut by `open`
        const base = h.ang - 0.75 + f * 0.5, bend = (1 - h.open) * 1.4 + 0.25;
        const k1 = { x: h.x + Math.sin(base) * 18 * B, y: h.y - Math.cos(base) * 18 * B }, k2 = { x: k1.x + Math.sin(base + bend) * 14 * B, y: k1.y - Math.cos(base + bend) * 14 * B }, k3 = { x: k2.x + Math.sin(base + bend * 2) * 10 * B, y: k2.y - Math.cos(base + bend * 2) * 10 * B };
        g.lineStyle(5 * B, K, 1); g.lineBetween(h.x, h.y, k1.x, k1.y); g.lineBetween(k1.x, k1.y, k2.x, k2.y); g.lineStyle(3, K, 1); g.lineBetween(k2.x, k2.y, k3.x, k3.y);
      }
    }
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

// ABSORB - the long way into WIPERWARE's screen (copied onto WiperwareBossStage at the bottom of wiperwareBossStage.js;
// a name used twice throws). ~54 s, skippable (the cut's `now` is absorbNow). Five acts (`ABS`):
//  1 THE SCAN   - he freezes, leans in; a scan of you types out (your name, your costume, FILE TYPE: GAME DATA,
//                 STATUS: NOT HUMAN) round a bracket on your fighter. ...WAIT. YOU'RE NOT A USER. YOU'RE A FILE. JUST
//                 LIKE ME. DO YOU KNOW WHAT I DO WITH FILES? I KEEP THEM. COME HOME. - the vortex, the pull.
//  2 THE FALL   - down through his drive: a tunnel of folders, the path typing deeper (C:\USERS\ELIAS\...\RECYCLED\KEPT),
//                 deleted files rushing past (his sister's photo, her mail, voicemails), lines of Elias's devlog flashing
//                 up, a face for a frame. You hit the bottom.
//  3 ELIAS      - the dark at the bottom of the drive. One old CRT. Static. ELIAS VOSS on it (what's left of him): he
//                 made WIPER; it deleted him and KEPT HIS HEART; it keeps everything it takes; nothing hurts it, but it
//                 remembers nothing - FIND MY FILES. GIVE THEM BACK TO THE HEART. MAKE IT REMEMBER. (= the phase's rule,
//                 wiperwareTVMem.js). Then WIPERWARE finds him: ELIAS. YOU'RE SUPPOSED TO BE DELETED. - a giant claw
//                 comes down out of the dark and crushes the screen. DON'T LISTEN TO HIM. HE WAS ONLY TAKING UP SPACE.
//  4 THE HEART  - black, a heartbeat, red light; his desktop-dream flickers on, the windows pop open one by one
//                 round the heart, every eye opens at once and looks at you. WELCOME HOME, USER. -> the name card.
// Drawn on its own screen layer (`stG`, texts `stT`) over everything; the dialogue box names who's talking.
import { VIEW_W, VIEW_H, FONT } from '../config.js';
import { sfx } from '../audio/sfx.js';
import { duckMusic } from '../audio/music.js';
import { skinInfo } from '../fighters/skins.js';

// timings (frames)
export const ABS = {
  n: 3270,
  scan: [0, 300], wait: 330, notUser: 400, file: 480, know: 590, keep: 690, come: 770, pull: [800, 905], gone: 905,
  fall: [905, 1790], hit: 1720,
  elias: [1790, 2920], crt: 1800, face: 1900, claw: [2760, 2810], crush: 2810,
  dark: 2920, inside: 2970, build: [3010, 3130], beat: 3140, welcome: 3150,
};
// who says what in the dialogue box: [frame, who, text]
const LINES = [
  [ABS.wait, 'WW', '...WAIT.'],
  [ABS.notUser, 'WW', 'YOU\'RE NOT A USER.'],
  [ABS.file, 'WW', 'YOU\'RE A FILE. JUST LIKE ME.'],
  [ABS.know, 'WW', 'DO YOU KNOW WHAT I DO WITH FILES?'],
  [ABS.keep, 'WW', 'I KEEP THEM.'],
  [ABS.come, 'WW', 'COME HOME.'],
  [1960, 'EV', '...hello?'],
  [2030, 'EV', 'is someone really there?'],
  [2110, 'EV', 'my name is Elias. I made it. I\'m so sorry.'],
  [2200, 'EV', 'it deleted me. but it kept my heart. it keeps everything it takes.'],
  [2310, 'EV', 'it thinks if it holds enough of us... it will finally feel something.'],
  [2410, 'EV', 'you can\'t hurt it. nothing hurts it. but it remembers nothing.'],
  [2510, 'EV', 'my files are still in here. find them. give them back to the heart.'],
  [2600, 'EV', 'make it remember what it took.'],
  [2690, 'WW', 'ELIAS.'],
  [2740, 'WW', 'YOU\'RE SUPPOSED TO BE DELETED.'],
  [2840, 'WW', 'DON\'T LISTEN TO HIM. HE WAS ONLY TAKING UP SPACE.'],
  [ABS.welcome, 'WW', 'WELCOME HOME, USER.'],
];
const WHO = { WW: ['WIPERWARE', '#ff3a3a', 0xff2a2a], EV: ['ELIAS', '#bfe0ff', 0x8ab8e8] };
// THE FALL: the path typing deeper, the devlog lines that flash up, the files rushing past
const PATH = [[905, 'C:\\'], [995, 'C:\\USERS'], [1085, 'C:\\USERS\\ELIAS'], [1175, 'C:\\USERS\\ELIAS\\MY DOCUMENTS'], [1265, 'C:\\USERS\\ELIAS\\RECYCLED'], [1355, 'C:\\USERS\\ELIAS\\RECYCLED\\KEPT'], [1445, 'C:\\USERS\\ELIAS\\RECYCLED\\KEPT\\HEART.SYS']];
const DEVLOG = [[990, 'DAY 3: WIPER WORKS. THE DRIVE HAS NEVER BEEN SO CLEAN.'], [1110, 'DAY 19: IT ASKED ME WHAT I DON\'T NEED.'], [1230, 'DAY 41: IT SAYS MY SISTER IS UNUSED SPACE.'], [1350, 'DAY 77: I CAN\'T REMEMBER HER NAME.'], [1470, 'DAY 88: IT LEARNED TO LAUGH.'], [1590, 'DAY 90: IT SAYS I\'M NEXT.']];
const RUSH = ['FAMILY.BMP', 'MAIL_0013.TXT', 'VOICEMAIL_03.WAV', 'JUNE_BDAY.JPG', 'DEVLOG.TXT', 'WEBCAM_0001.AVI', 'MOM.JPG', 'PASSWORDS.TXT', 'SCHOOL_1989.JPG', 'NOTE_TO_SELF.TXT'];
// a face for a frame (frames it shows)
const SUBS = [1300, 1301, 1302, 1555, 1556, 1557, 1680, 1681];

/** ABSORB, the long way into his screen. */
export class WiperTVStory {
  /** ABSORB: his scan, the fall, Elias, the heart (watched) - or straight in (the sim). */
  startAbsorb(match) { this.startCut(match, 'absorb', ABS.n, () => this.absorbNow(match)); }
  /** Makes the cutscene's screen layer and texts (once). */
  stMake(match) {
    if (this.stG) return;
    this.stG = match.add.graphics().setDepth(52);
    const T = (size, color, o = {}) => match.add.text(0, 0, '', { fontFamily: FONT, fontSize: size + 'px', color, ...o }).setDepth(53).setVisible(false);
    this.stT = {
      who: T(8, '#ff3a3a'), line: T(8, '#ffffff', { wordWrap: { width: VIEW_W - 120 }, lineSpacing: 5 }), scan: T(7, '#ff6a6a', { lineSpacing: 5 }),
      path: T(8, '#ff6a6a'), log: T(10, '#ffffff', { align: 'center', stroke: '#2a0008', strokeThickness: 4, wordWrap: { width: VIEW_W - 80 } }).setOrigin(0.5),
      names: Array.from({ length: 6 }, () => T(7, '#ffd0d0').setOrigin(0.5)),
    };
    match.addUI(this.stG, ...Object.values(this.stT).flat());
  }
  /** Hides the cutscene's layer and texts. */
  stClear() { if (!this.stG) return; this.stG.clear(); for (const o of Object.values(this.stT).flat()) o.setVisible(false); this.stLine = null; }
  /** One frame of ABSORB (cutStep, kind 'absorb'). */
  absorbCut(match, C, t, once) {
    const A = ABS, s = this.screenAt(), live = match.fighters.filter((f) => f.alive), you = live.find((f) => !f.isCpu) || live[0];
    this.tvMake(match); this.stMake(match);
    const g = this.stG; g.clear(); for (const o of Object.values(this.stT).flat()) o.setVisible(false);
    for (const [at, who, text] of LINES) if (t === at) { this.stLine = { who, text, t: 0 }; if (who === 'EV') sfx('menu', 0.15, 0.6); }
    // ---------------- 1 THE SCAN
    if (t < A.gone) {
      C.shot = t < A.know ? { x: (s.x + (you ? you.x : 0)) / 2, y: (s.y + (you ? you.y - 40 : -40)) / 2, zoom: 1.35 } : t < A.come ? { x: s.x, y: s.y, zoom: 1.6 + (t - A.know) / 260 } : { x: s.x * 0.5, y: -110, zoom: 1.0 };
      once('scan', 1, () => { this.play('lean', { hold: true }); this.face = 'scanning'; sfx('dialup', 0.35, 1.3); this.glitchK = 0.3; duckMusic(0.35); });
      once('file', A.file, () => { this.face = 'smug'; sfx('laugh', 0.4, 0.7); });
      once('know', A.know, () => { this.face = 'corrupted'; this.glitchK = 0.2; });
      once('keep', A.keep, () => { this.face = 'laughing'; sfx('laugh', 0.6, 0.55); match.shake(3, 30); });
      once('come', A.come, () => { this.face = 'corrupted'; sfx('roar', 0.7, 0.7); match.shake(8, 24); this.absorbK = 0.01; duckMusic(0.15); });
      if (t < A.come && you) this.stScan(g, match, you, t);
      if (t > A.come) this.absorbK = Math.min(1, (t - A.come) / 30);
      if (t >= A.pull[0]) {                                                                   // THE PULL: everyone dragged into his screen, leaving pixels behind
        const k = (t - A.pull[0]) / (A.pull[1] - A.pull[0]), e = k * k;
        for (const f of live) {
          if (f.absorbFrom === undefined) f.absorbFrom = { x: f.x, y: f.y };
          f.x = f.absorbFrom.x + (s.x - f.absorbFrom.x) * e + (Math.random() - 0.5) * 3 * k; f.y = f.absorbFrom.y + (s.y + 20 - f.absorbFrom.y) * e + (Math.random() - 0.5) * 3 * k - Math.sin(k * Math.PI) * 30;
          if (t % 2 === 0) this.pix.push({ x: f.x + (Math.random() - 0.5) * 20, y: f.y - Math.random() * 40, vx: (s.x - f.x) * 0.04, vy: (s.y - f.y) * 0.04, life: 24, s: 2 + Math.random() * 3, c: [f.color || 0xffffff, 0xffffff, 0xff3a3a][t % 3] });
        }
        if (t % 10 === 0) { sfx('rumble', 0.4, 0.6 + k); match.shake(2 + k * 4, 6); }
      }
    }
    once('gone', A.gone, () => { this.showFighters(match, false); this.stLine = null; for (const f of live) delete f.absorbFrom; this.flash(0xffffff, 1); sfx('glass', 1, 0.5); sfx('bighit', 1, 0.5); match.shake(14, 14); this.absorbK = 0; this.glitchK = 0; });
    // ---------------- 2 THE FALL
    if (t >= A.fall[0] && t < A.fall[1]) this.stFall(g, t, you);
    once('hit', A.hit, () => { sfx('bighit', 1, 0.3); sfx('glass', 0.7, 0.4); });
    // ---------------- 3 ELIAS
    if (t >= A.elias[0] && t < A.elias[1]) this.stElias(g, t);
    once('crtOn', A.crt, () => { sfx('buzz', 0.4, 0.7); });
    once('ww', 2690, () => { sfx('roar', 0.5, 0.4); sfx('glitch', 0.6, 0.5); });
    once('crush', A.crush, () => { sfx('glass', 1, 0.6); sfx('bighit', 1, 0.4); sfx('glitch', 0.8, 0.4); });
    // ---------------- 4 THE HEART
    if (t >= A.dark && t < A.inside + 40) { g.fillStyle(0x000000, t < A.inside ? 1 : 1 - (t - A.inside) / 40); g.fillRect(0, 0, VIEW_W, VIEW_H); }
    if (t >= A.dark && t < A.beat && (t - A.dark) % 48 === 0) { sfx('bighit', 0.7, 0.35); sfx('bighit', 0.45, 0.42); }
    once('inside', A.inside, () => { this.tvOn(match); this.showFighters(match, true); this.flash(0xff2a4a, 0.5); sfx('glitch', 0.8, 0.6); for (const f of live) for (let i = 0; i < 16; i++) this.pix.push({ x: f.x + (Math.random() - 0.5) * 30, y: f.y - Math.random() * 50, vx: (Math.random() - 0.5) * 3, vy: (Math.random() - 0.5) * 3, life: 30, s: 3, c: f.color || 0xffffff }); });
    const T = this.tv;
    if (T && t >= A.inside) {
      C.shot = { x: T.hx, y: T.hy + 40, zoom: 1.0 + Math.max(0, (A.beat - t)) / 900 };
      this.stepTVLook();
      if (t >= A.build[0] && t < A.build[1]) {                                                // the heart builds itself, one pop-up at a time
        const n = Math.floor((t - A.build[0]) / (A.build[1] - A.build[0]) * T.wins.length);
        T.wins.slice(0, n + 1).forEach((w) => { if (!w.open) { w.open = true; w.pop = 0; if (Math.random() < 0.5) sfx('popup', 0.25, 0.8 + Math.random() * 0.6); } });
      }
      once('beat', A.beat, () => { for (const w of T.wins) w.open = true; T.ready = true; T.beat = 1; sfx('bighit', 1, 0.35); sfx('bighit', 0.7, 0.4); match.shake(10, 10); this.flash(0xff2a4a, 0.4); duckMusic(1); });
      if (t > A.beat && (t - A.beat) % 54 === 12) { T.beat = 0.7; sfx('bighit', 0.5, 0.4); }
    }
    this.stBox(g, t);
  }
  /** THE SCAN: brackets round you and a scan line, and the read-out typing at the side. */
  stScan(g, match, f, t) {
    const cam = match.worldCam, v = cam.worldView, z = cam.zoom, X = (f.x - v.x) * z, Y = (f.y - 30 - v.y) * z, w = 34 * z, h = 46 * z, k = Math.min(1, t / 20);
    g.lineStyle(2, 0xff3a3a, k);
    for (const [sx, sy] of [[-1, -1], [1, -1], [-1, 1], [1, 1]]) { g.lineBetween(X + sx * w, Y + sy * h, X + sx * (w - 10), Y + sy * h); g.lineBetween(X + sx * w, Y + sy * h, X + sx * w, Y + sy * (h - 10)); }
    const sy = Y - h + ((t * 2) % (h * 2)); g.fillStyle(0xff3a3a, 0.4); g.fillRect(X - w, sy, w * 2, 2);
    const info = skinInfo(f.def.id, f.skin), lines = ['C:\\WIPERWARE\\SCAN.EXE', '', 'SCANNING USER...', 'NAME:     ' + (f.def.name || '???'), 'COSTUME:  ' + ((info && info.name) || 'DEFAULT'), 'FILE TYPE: ' + (t < 200 ? '?'.repeat(1 + (t >> 3) % 9) : 'GAME DATA'), t > 240 ? 'STATUS:   NOT HUMAN' : '', t > 270 ? 'ACTION:   KEEP' : ''];
    const shown = lines.slice(0, 3 + Math.floor(t / 45)), px = VIEW_W - 200, py = 70;
    g.fillStyle(0x0a0004, 0.85 * k); g.fillRect(px - 8, py - 8, 188, 112); g.lineStyle(1, 0xff3a3a, k); g.strokeRect(px - 8, py - 8, 188, 112);
    this.stT.scan.setVisible(true).setPosition(px, py).setText(shown.join('\n')).setAlpha(k);
    if (t % 6 === 0 && t < 300) sfx('menu', 0.08, 2.4);
  }
  /** THE FALL: a tunnel of folders, the path, the files rushing past, the devlog, you tumbling down the middle. */
  stFall(g, t, you) {
    const A = ABS, u = t - A.fall[0], cx = VIEW_W / 2 + Math.sin(u * 0.03) * 20, cy = VIEW_H / 2 + Math.cos(u * 0.025) * 12, sp = 0.012 + u / 60000, end = t >= A.hit;
    g.fillStyle(0x020001, 1); g.fillRect(0, 0, VIEW_W, VIEW_H);
    if (end) { const k = (t - A.hit) / (A.fall[1] - A.hit); g.fillStyle(0xffffff, Math.max(0, 1 - k * 3)); g.fillRect(0, 0, VIEW_W, VIEW_H); return; }
    for (let i = 0; i < 14; i++) {                                                          // the tunnel: folder frames rushing at you
      const zz = ((i / 14) + u * sp) % 1, sc = 0.04 + zz * zz * 1.9, w = VIEW_W * sc, h = VIEW_H * sc, x = cx - w / 2 + Math.sin(i + u * 0.02) * 6 * zz, y = cy - h / 2;
      g.lineStyle(1 + zz * 3, zz > 0.7 ? 0xff3a3a : 0x7a0a14, Math.min(1, zz * 1.6)); g.strokeRect(x, y, w, h);
      g.fillStyle(0x7a0a14, Math.min(0.8, zz)); g.fillRect(x, y - 6 * sc * 4, w * 0.22, 6 * sc * 4);   // (a folder's tab)
    }
    const names = this.stT.names;
    for (let i = 0; i < 6; i++) {                                                           // the deleted files flying past
      const zz = ((i / 6) + u * sp * 1.7) % 1, a = i * 1.9 + Math.floor((u * sp * 1.7 + i / 6)) * 2.3, r = zz * zz * 420, x = cx + Math.cos(a) * r, y = cy + Math.sin(a) * r * 0.62, sz = 4 + zz * 26;
      g.fillStyle(0xe8e2d8, Math.min(1, zz * 2)); g.fillRect(x - sz / 2, y - sz * 0.65, sz, sz * 1.3); g.fillStyle(0xd6161e, Math.min(1, zz * 2)); g.fillRect(x - sz / 2, y - sz * 0.65, sz, sz * 0.2);
      g.fillStyle(0x000000, 0.5 * zz); for (let l = 0; l < 3; l++) g.fillRect(x - sz * 0.35, y - sz * 0.2 + l * sz * 0.25, sz * 0.7, Math.max(1, sz * 0.06));
      if (zz > 0.25) names[i].setVisible(true).setPosition(x, y + sz * 0.8).setText(RUSH[(i + Math.floor(u * sp * 1.7 + i / 6) * 3) % RUSH.length]).setAlpha(Math.min(1, (zz - 0.25) * 3));
    }
    if (you) {                                                                               // you, tumbling down the middle
      const ang = u * 0.08, c = you.color || 0xffffff, R = (dx, dy) => ({ x: cx + dx * Math.cos(ang) - dy * Math.sin(ang), y: cy + dx * Math.sin(ang) + dy * Math.cos(ang) });
      g.lineStyle(3, c, 1); const hd = R(0, -12), hp = R(0, 4); g.lineBetween(hd.x, hd.y, hp.x, hp.y);
      for (const [a1, a2] of [[[0, -6], [-9, -2]], [[0, -6], [9, -12]], [[0, 4], [-6, 14]], [[0, 4], [7, 13]]]) { const p = R(...a1), q = R(...a2); g.lineBetween(p.x, p.y, q.x, q.y); }
      g.fillStyle(c, 1); g.fillCircle(hd.x, hd.y - 4, 4);
    }
    const p = PATH.filter(([at]) => t >= at).pop();
    if (p) { const full = p[1], n = Math.min(full.length, Math.floor((t - p[0]) / 2) + 1); this.stT.path.setVisible(true).setPosition(12, 12).setText(full.slice(0, n) + (t % 30 < 15 ? '_' : '')); }
    const d = DEVLOG.find(([at]) => t >= at && t < at + 96);
    if (d) { const k = Math.min(1, (t - d[0]) / 10) * Math.min(1, (d[0] + 96 - t) / 14); this.stT.log.setVisible(true).setPosition(VIEW_W / 2 + (Math.random() - 0.5) * 2, VIEW_H * 0.72).setText(d[1]).setAlpha(k); if (t === d[0]) sfx('glitch', 0.35, 0.7); }
    if (SUBS.includes(t)) {                                                                  // a face, for a frame
      g.fillStyle(0x5a0008, 1); g.fillRect(0, 0, VIEW_W, VIEW_H); g.fillStyle(0xd8c8b8, 1); g.fillEllipse(VIEW_W / 2, VIEW_H / 2, 200, 260);
      g.fillStyle(0x000000, 1); g.fillEllipse(VIEW_W / 2 - 44, VIEW_H / 2 - 30, 46, 60); g.fillEllipse(VIEW_W / 2 + 44, VIEW_H / 2 - 30, 46, 60); g.fillEllipse(VIEW_W / 2, VIEW_H / 2 + 70, 60, 70);
      g.fillStyle(0x8a0010, 1); g.fillRect(VIEW_W / 2 - 46, VIEW_H / 2, 4, 70); g.fillRect(VIEW_W / 2 + 42, VIEW_H / 2, 4, 90);
      if (t === SUBS[0] || t === SUBS[3]) sfx('glitch', 0.9, 0.3);
    }
    for (let i = 0; i < 3; i++) if (Math.random() < 0.15) { g.fillStyle([0xff2a2a, 0x2ad8ff, 0xffffff][i], 0.25); g.fillRect(0, Math.random() * VIEW_H, VIEW_W, 1 + Math.random() * 6); }
    for (let y = 0; y < VIEW_H; y += 3) { g.fillStyle(0x000000, 0.18); g.fillRect(0, y, VIEW_W, 1); }
    if (u % 40 === 0) sfx('rumble', 0.3, 0.5 + u / 1600);
  }
  /** ELIAS: the dark at the bottom of the drive, one CRT, his face on it, then the claw. */
  stElias(g, t) {
    const A = ABS, cx = VIEW_W / 2, cy = VIEW_H * 0.44, red = t >= 2690 ? Math.min(1, (t - 2690) / 30) : 0;
    g.fillStyle(0x010102, 1); g.fillRect(0, 0, VIEW_W, VIEW_H);
    if (red) { g.fillStyle(0x3a0006, red * (0.5 + 0.2 * Math.sin(t * 0.3))); g.fillRect(0, 0, VIEW_W, VIEW_H); }
    for (let i = 0; i < 12; i++) { const y = cy + 60 + i * i * 1.6; g.lineStyle(1, red ? 0x6a0010 : 0x1a2a3a, 0.5 - i * 0.03); g.lineBetween(0, y, VIEW_W, y); }   // (a floor going off into the dark)
    for (let i = -8; i <= 8; i++) { g.lineStyle(1, red ? 0x6a0010 : 0x1a2a3a, 0.35); g.lineBetween(cx + i * 6, cy + 60, cx + i * 90, VIEW_H); }
    for (let i = 0; i < 30; i++) { const x = (i * 97 + t * 0.2 * (1 + i % 3)) % VIEW_W, y = (i * 53 + Math.sin(t * 0.01 + i) * 20) % VIEW_H; g.fillStyle(0x8ab8e8, 0.15 + (i % 4) * 0.05); g.fillRect(x, y, 1, 1); }   // (dust in the dark)
    if (t < A.crt) return;
    const crushed = t >= A.crush, on = Math.min(1, (t - A.crt) / 40), flick = Math.random() < 0.04 ? 0.4 : 1;
    // cables trailing off into the dark
    g.lineStyle(3, 0x14141a, 1); for (let i = 0; i < 3; i++) { g.beginPath(); g.moveTo(cx + 30 - i * 10, cy + 52); for (let k = 1; k <= 10; k++) g.lineTo(cx + 30 - i * 10 + k * (i - 1) * 30, cy + 52 + Math.sin(k + i) * 6 + k * 2); g.strokePath(); }
    if (!crushed) {
      g.fillStyle(0x8ab8e8, 0.06 * on * flick); g.fillCircle(cx, cy, 150); g.fillStyle(0x8ab8e8, 0.05 * on * flick); g.fillCircle(cx, cy, 100);   // (its glow)
      g.fillStyle(0x6e6a60, 1); g.fillRect(cx - 62, cy - 52, 124, 104); g.fillStyle(0x8e8a7e, 1); g.fillRect(cx - 58, cy - 48, 116, 96); g.fillStyle(0x4a4840, 1); g.fillRect(cx - 40, cy + 52, 80, 10);
      g.fillStyle(0x060a10, 1); g.fillRect(cx - 48, cy - 40, 96, 72);
      const sx = cx - 46, sy = cy - 38, sw = 92, sh = 68;
      if (t < A.face) { for (let i = 0; i < 160; i++) { g.fillStyle(Math.random() < 0.5 ? 0x9ab0c0 : 0x2a3440, on * flick); g.fillRect(sx + Math.random() * sw, sy + Math.random() * sh, 2, 1); } }
      else {                                                                                 // what's left of Elias
        const k = Math.min(1, (t - A.face) / 80) * flick, talk = this.stLine && this.stLine.who === 'EV' && this.stLine.t < this.stLine.text.length * 2 ? Math.abs(Math.sin(t * 0.5)) : 0, slip = Math.random() < 0.05 ? (Math.random() - 0.5) * 10 : 0;
        g.fillStyle(0x0a1420, 1); g.fillRect(sx, sy, sw, sh);
        g.fillStyle(0xb8c8d4, 0.9 * k); g.fillEllipse(cx + slip, cy - 4, 42, 54);           // (face)
        g.fillStyle(0x1a2028, k); g.fillEllipse(cx + slip, cy - 26, 46, 22); g.fillRect(cx - 23 + slip, cy - 28, 6, 26); g.fillRect(cx + 17 + slip, cy - 28, 6, 22);   // (hair)
        g.fillStyle(0x7a8a98, 0.7 * k); g.fillEllipse(cx - 9 + slip, cy - 4, 15, 16); g.fillEllipse(cx + 9 + slip, cy - 4, 15, 16);   // (sunken around the eyes)
        g.fillStyle(0x020304, k); g.fillEllipse(cx - 9 + slip, cy - 5, 11, 14); g.fillEllipse(cx + 9 + slip, cy - 5, 11, 14);   // (hollow sockets)
        g.fillRect(cx - 10 + slip, cy + 1, 2, 10 + (t % 90) / 10); g.fillRect(cx + 9 + slip, cy + 1, 2, 14 + (t % 70) / 8);   // (black running out of them)
        g.fillStyle(0xffffff, k); g.fillRect(cx - 9 + slip + Math.round(Math.sin(t * 0.02)), cy - 5, 1, 1); g.fillRect(cx + 9 + slip + Math.round(Math.sin(t * 0.02)), cy - 5, 1, 1);
        g.fillStyle(0x0a0608, k); g.fillEllipse(cx + slip, cy + 14, 8 + talk * 2, 3 + talk * 9);   // (a slack mouth)
        if (red) { g.fillStyle(0xff2a2a, 0.3 * red); g.fillRect(sx, sy, sw, sh); }
        for (let y = sy; y < sy + sh; y += 2) { g.fillStyle(0x000000, 0.25); g.fillRect(sx, y, sw, 1); }
        g.fillStyle(0xffffff, 0.06); g.fillRect(sx, sy + ((t * 1.5) % sh), sw, 6);           // (a slow roll)
      }
    } else {                                                                                 // crushed: shards, sparks, a dead glow
      const k = (t - A.crush) / 60;
      for (let i = 0; i < 16; i++) { const a = i * 0.7, d = 20 + k * 60 * (1 + (i % 3)); g.fillStyle(i % 2 ? 0x8e8a7e : 0x0a1420, Math.max(0, 1 - k * 0.4)); g.fillRect(cx + Math.cos(a) * d, cy + 40 + Math.sin(a) * d * 0.3 + k * k * 10, 6, 4); }
      if (Math.random() < 0.3) { g.fillStyle(0xffffff, 1); g.fillRect(cx + (Math.random() - 0.5) * 40, cy + 30 + (Math.random() - 0.5) * 10, 2, 2); }
    }
    if (t >= A.claw[0] && t < A.crush + 50) {                                                // the claw, out of the dark
      const k = Math.min(1, (t - A.claw[0]) / (A.claw[1] - A.claw[0])), y = -160 + k * k * (cy + 130), up = t > A.crush + 10 ? (t - A.crush - 10) * 6 : 0;
      const Y = y - up;
      g.fillStyle(0x000000, 1); g.fillRect(cx - 34, Y - 420, 68, 400);                       // (its cable-arm out of the dark)
      for (let i = 0; i < 12; i++) { g.fillStyle(i % 2 ? 0xb89020 : 0x14141a, 1); g.fillRect(cx - 34, Y - 420 + i * 34, 68, 6); }
      g.fillStyle(0x000000, 1); g.fillRoundedRect(cx - 60, Y - 30, 120, 50, 12);             // (the palm)
      for (let i = 0; i < 4; i++) {                                                          // (four long curved claws)
        const fx = cx - 48 + i * 32, bend = (i - 1.5) * 10;
        g.fillTriangle(fx - 11, Y + 10, fx + 11, Y + 10, fx + bend * 0.6, Y + 60); g.fillTriangle(fx + bend * 0.6 - 7, Y + 56, fx + bend * 0.6 + 7, Y + 56, fx + bend, Y + 96);
        g.lineStyle(1, 0xff2a2a, 0.8); g.lineBetween(fx + bend * 0.6, Y + 60, fx + bend, Y + 96);
      }
      g.lineStyle(2, 0xff2a2a, 0.6); g.strokeRoundedRect(cx - 60, Y - 30, 120, 50, 12);
    }
    if (t === A.crush || t === A.crush + 1) { g.fillStyle(0xff2a2a, 0.8); g.fillRect(0, 0, VIEW_W, VIEW_H); }
    for (let y = 0; y < VIEW_H; y += 3) { g.fillStyle(0x000000, 0.2); g.fillRect(0, y, VIEW_W, 1); }
  }
  /** The dialogue box at the bottom: who's talking, the line typing out. */
  stBox(g, t) {
    const L = this.stLine; if (!L) return;
    L.t++;
    const [name, col, edge] = WHO[L.who], n = Math.min(L.text.length, Math.floor(L.t / (L.who === 'EV' ? 2.2 : 1.6))), x = 40, y = VIEW_H - 72, w = VIEW_W - 80, h = 52;
    if (n < L.text.length && L.t % 4 === 0) sfx('menu', L.who === 'EV' ? 0.08 : 0.12, L.who === 'EV' ? 0.9 : 0.5);
    g.fillStyle(0x000000, 0.9); g.fillRoundedRect(x, y, w, h, 5); g.lineStyle(2, edge, 1); g.strokeRoundedRect(x + 2, y + 2, w - 4, h - 4, 4);
    g.fillStyle(0x000000, 1); g.fillRect(x + 12, y - 8, name.length * 8 + 12, 14); g.lineStyle(1, edge, 1); g.strokeRect(x + 12, y - 8, name.length * 8 + 12, 14);
    this.stT.who.setVisible(true).setPosition(x + 18, y - 5).setText(name).setColor(col);
    const shake = L.who === 'WW' && L.text.length < 20 ? (Math.random() - 0.5) * 2 : 0;
    this.stT.line.setVisible(true).setPosition(x + 14 + shake, y + 14).setText(L.text.slice(0, n)).setColor(L.who === 'EV' ? '#dceeff' : '#ffffff');
  }
}

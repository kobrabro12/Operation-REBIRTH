// THE POP-UP HEART's ONLY WEAKNESS - ELIAS'S FILES (copied onto WiperwareBossStage at the bottom of
// wiperwareBossStage.js; a name used twice throws). Inside his screen no attack hurts it - not a hit, not a Limit
// (`tvHurt` gives nothing to hit). What Elias said in ABSORB is the rule: give it back what it took.
// - A FILE (`FILES`, one at a time, in order) appears somewhere in the room (`SPOTS`: the ledges, up high, the floor's
//   ends): a pale-blue document - the only cold colour in there - with its name over it. Touch it to PICK IT UP; it
//   rides over your head. Get hit (hitstun, dizzy, KO) and you DROP it; it falls to the floor or a ledge. Left alone
//   it starts DELETING (a red bar) and after `MEM.life` frames it's gone - it comes back somewhere else.
// - The heart won't take it while it's looking away: CLOSE ITS WINDOWS (any hit closes one - no damage) until
//   `MEM.need` of them are shut, and THE CORE (its huge eye) opens for `MEM.open` frames. Carry the file into it:
//   RESTORED - the heart convulses, a memory flashes up (`drawMemFlash`), the battle box tells it, the heart answers
//   (`FILES[].cry`) - and it loses 1/`MEM.n` of the phase. The windows all reopen. The last file = EJECT.
// - The CPU goes for the file, then the heart (`memCore`, through core() / bossProxy); the sim (nobody watching)
//   restores one every `MEM.sim` frames so it can't get stuck.
import { VIEW_W, VIEW_H, FONT } from '../config.js';
import { sfx } from '../audio/sfx.js';
import { PHASE } from './wiperwareBossStage.js';

// files to give back, frames a loose file lasts (and when it starts flashing), frames before the next one appears,
// the share of windows to close, how long the eye stays open, how close to grab, the sim's pace
export const MEM = { n: 6, life: 1080, warn: 360, gap: 100, need: 0.45, open: 480, grab: 22, sim: 1500 };
// Elias's files, in order: what it is, what it shows when it's restored, what the heart says back
export const FILES = [
  { name: 'FAMILY.BMP', kind: 'img', what: '* Two kids on a porch in summer. One of them is laughing.', cry: 'STOP.' },
  { name: 'MAIL_0013.TXT', kind: 'txt', what: '* "Call me back when you can. Love, June."', cry: 'I DELETED THAT.' },
  { name: 'VOICEMAIL_03.WAV', kind: 'snd', what: '* "Eli, it\'s me again. Please pick up. Please."', cry: 'THAT ISN\'T MINE.' },
  { name: 'DEVLOG_001.TXT', kind: 'txt', what: '* "Day 1: made a little cleaner. Called it WIPER. It\'s kind of cute."', cry: 'I DON\'T WANT IT.' },
  { name: 'WEBCAM_0001.AVI', kind: 'vid', what: '* Elias, smiling, waving at a camera for the very first time.', cry: 'WHY DOES IT HURT.' },
  { name: 'BIRTHDAY.JPG', kind: 'img', what: '* A cake with too many candles. Everyone is there.', cry: '...ELIAS?' },
];
// where a file can appear (high, on a ledge, at the floor's ends, under the heart)
const SPOTS = [[-190, -128], [190, -128], [-262, -34], [262, -34], [0, -46], [-120, -250], [120, -250], [-70, -150], [70, -150]];
// who can't hold a file (hit / dizzy / KO'd)
const DROP = ['hitstun', 'dizzy', 'dying', 'respawn'];

/** Elias's files: the only way to beat THE POP-UP HEART. */
export class WiperTVMem {
  /** Starts the files (from tvOn). */
  memOn() { this.tv.mem = { file: null, done: 0, next: 150, flash: null, hint: 0, sim: MEM.sim }; }
  /** Every frame of the fight: a file appears, is grabbed, carried, dropped, deletes itself, or is given back. */
  stepMem(match) {
    const T = this.tv, M = T && T.mem; if (!M || !T.ready || this.cut) return;
    if (M.flash) { M.flash.t++; if (M.flash.t > 170) M.flash = null; }
    if (M.done >= MEM.n) return;
    if (!this.watched && --M.sim <= 0) { M.sim = MEM.sim; this.memRestore(match, null); return; }   // (the sim: no one to carry them)
    let F = M.file;
    if (!F) {
      if (--M.next > 0) return;
      const live = match.fighters.filter((f) => f.alive), far = SPOTS.filter(([x, y]) => !live.some((f) => Math.hypot(f.x - x, f.y - y) < 80));
      const [x, y] = (far.length ? far : SPOTS)[Math.floor(Math.random() * (far.length || SPOTS.length))];
      F = M.file = { i: M.done, x, y, vy: 0, carrier: null, life: MEM.life, t: 0, rest: true };
      sfx('ding', 0.6, 1.5); sfx('popup', 0.4, 1.2);
      for (let i = 0; i < 14; i++) this.pix.push({ x, y, vx: (Math.random() - 0.5) * 3, vy: (Math.random() - 0.5) * 3, life: 30, s: 2, c: 0xbfe0ff });
      if (M.done === 0) this.tvSay(['* Your attacks pass straight through it.', '* ...something fell out of it. A file.', '* (Pick it up. Close its windows. Give it back.)'], 260);
      else this.tvSay(['* Another of Elias\'s files has surfaced.', '* ' + FILES[F.i].name], 150);
    }
    F.t++;
    const f = F.carrier;
    if (f) {
      if (!f.alive || DROP.includes(f.state)) { F.carrier = null; F.rest = false; F.vy = -2; sfx('glass', 0.4, 1.6); match.popText({ x: F.x, y: F.y - 10 }, 'DROPPED!', '#bfe0ff'); }
      else {
        F.x = f.x; F.y = f.y - 62 + Math.sin(F.t * 0.1) * 2;
        const near = Math.abs(f.x - T.hx) < 70 && Math.abs(f.y - 34 - T.hy) < 64;
        if (near && T.core > 0) { this.memRestore(match, f); return; }
        if (near && M.hint <= 0) { M.hint = 120; this.tvSay(['* It won\'t look at it.', '* (Close its windows first.)'], 100); f.vx += (f.x < T.hx ? -1 : 1) * 3; }
      }
    } else {
      if (!F.rest) {                                                                         // falling to the floor or a ledge
        F.vy = Math.min(5, F.vy + 0.25); const ny = F.y + F.vy;
        const land = this.platforms.find((p) => F.x > p.x1 && F.x < p.x2 && F.y - 10 <= p.y && ny - 10 >= p.y);
        if (land) { F.y = land.y - 12; F.rest = true; } else F.y = ny;
        if (F.y > 300) { F.life = 0; }
      }
      F.life--;
      if (F.life <= 0) {                                                                     // DELETED - it'll come back
        for (let i = 0; i < 18; i++) this.pix.push({ x: F.x, y: F.y, vx: (Math.random() - 0.5) * 4, vy: (Math.random() - 0.5) * 4, life: 28, s: 2, c: [0xbfe0ff, 0xff2a2a][i % 2] });
        sfx('glitch', 0.6, 1.2); this.tvSay(['* ' + FILES[F.i].name + ' was deleted.', '* It will come back... somewhere.'], 110);
        M.file = null; M.next = MEM.gap; return;
      }
      for (const g of match.fighters) {
        if (!g.alive || DROP.includes(g.state) || Math.abs(g.x - F.x) > MEM.grab || Math.abs(g.y - 26 - F.y) > 36) continue;
        F.carrier = g; F.life = MEM.life; sfx('ding', 0.8, 1.2); match.popText({ x: F.x, y: F.y - 16 }, FILES[F.i].name, '#bfe0ff'); break;
      }
    }
    if (M.hint > 0) M.hint--;
  }
  /** A file is given back (`f` carried it in; null = the sim): RESTORED, the memory, the heart's answer, a chunk of the phase. */
  memRestore(match, f) {
    const T = this.tv, M = T.mem, B = this.boss, i = M.done, F = FILES[i];
    M.done++; M.file = null; M.next = MEM.gap; M.flash = { i, t: 0 };
    const seg = B.max * (PHASE.format - PHASE.wipe), floor = B.max * PHASE.wipe;
    B.hp = M.done >= MEM.n ? floor : Math.max(floor + 1, B.max * PHASE.format - seg * M.done / MEM.n);
    B.flash = 12; if (f) f.stats.damageDealt += seg / MEM.n;
    T.core = 0; T.restoring = 0; T.beat = 1; T.prayK = 1;
    if (M.done === MEM.n - 1) T.unreach = true;                                              // (the last one: it panics - necrotic, every eye staring)
    this.flash(0xbfe0ff, 0.8); match.shake(12, 18); sfx('ding', 1, 0.8); sfx('ding', 0.8, 1.2); sfx('bighit', 1, 0.4); sfx('glitch', 0.7, 0.6);
    for (let k = 0; k < 40; k++) { const a = Math.random() * Math.PI * 2, v = 1 + Math.random() * 5; this.pix.push({ x: T.hx, y: T.hy, vx: Math.cos(a) * v, vy: Math.sin(a) * v, life: 50, s: 2 + Math.random() * 2, c: [0xbfe0ff, 0xffffff, 0xff2a4a][k % 3] }); }
    this.tvSay(['* ' + F.name + ' was restored.', F.what, '* THE POP-UP HEART: "' + F.cry + '"'], 220);
  }
  /** Where the CPU (and the camera's middle) should go: the loose file, or the heart while someone carries it. */
  memCore() {
    const M = this.tv && this.tv.mem; if (!M || !M.file || M.file.carrier) return null;
    return { x: M.file.x, y: M.file.y + 20 };
  }
  /** Players' hits on its windows: each closes one (no damage - nothing hurts it in here). */
  strikeWins(match, hbs) {
    const T = this.tv; if (!T || !T.ready || T.core > 0 || (T.hideK || 0) > 0.5) return;
    T.winSeen = T.winSeen || new Set();
    const [cw, ch] = [20, 15];
    for (const hb of hbs) {
      if (!hb.owner) continue;
      for (const w of T.wins) {
        if (!w.open || T.winSeen.has(hb.id + ':' + w.i)) continue;
        const x = T.hx + w.lx * T.sc, y = T.hy + w.ly * T.sc;
        if (hb.x1 < x + cw / 2 && hb.x2 > x - cw / 2 && hb.y1 < y + ch / 2 && hb.y2 > y - ch / 2) { T.winSeen.add(hb.id + ':' + w.i); this.shutWin(match, w); if (!hb.projectile && hb.owner.hitstop < 2) hb.owner.hitstop = 2; }
      }
    }
    if (T.winSeen.size > 4000) T.winSeen.clear();
  }

  /** The file in the room (topG): a pale-blue document with its name, glowing, flashing red as it deletes itself. */
  drawMem(g) {
    const M = this.tv && this.tv.mem; if (!M) return;
    const F = M.file, t = this.tv.t;
    if (this.memTag) this.memTag.setVisible(!!F);
    if (!F) return;
    const dying = !F.carrier && F.life < MEM.warn, blink = dying && (t >> 2) % 2, x = F.x, y = F.y + (F.carrier ? 0 : Math.sin(t * 0.08) * 3);
    for (let i = 3; i > 0; i--) { g.fillStyle(0xbfe0ff, 0.08 * i); g.fillCircle(x, y, 10 + i * 6 + Math.sin(t * 0.1) * 2); }
    g.fillStyle(0x0a1420, 1); g.fillRect(x - 9, y - 12, 18, 24);
    g.fillStyle(blink ? 0xff8a8a : 0xdcefff, 1); g.fillRect(x - 8, y - 11, 16, 22); g.fillStyle(0x8ab8e8, 1); g.fillTriangle(x + 3, y - 11, x + 8, y - 11, x + 8, y - 6);
    const k = FILES[F.i].kind;
    g.fillStyle(0x3a5a7a, 1);
    if (k === 'img') { g.fillTriangle(x - 6, y + 7, x - 1, y, x + 4, y + 7); g.fillCircle(x + 3, y - 4, 2); }
    else if (k === 'snd') { g.fillRect(x - 5, y - 2, 3, 5); g.fillTriangle(x - 2, y - 2, x + 2, y - 6, x + 2, y + 7); g.lineStyle(1, 0x3a5a7a, 1); g.strokeCircle(x + 2, y + 1, 5); }
    else if (k === 'vid') { g.fillTriangle(x - 3, y - 5, x - 3, y + 6, x + 5, y); }
    else for (let l = 0; l < 4; l++) g.fillRect(x - 6, y - 5 + l * 4, l % 2 ? 9 : 12, 1);
    if (dying) { const p = F.life / MEM.warn; g.fillStyle(0x000000, 0.8); g.fillRect(x - 14, y + 16, 28, 4); g.fillStyle(0xff2a2a, 1); g.fillRect(x - 13, y + 17, 26 * p, 2); }
    if (F.carrier) {                                                                         // a line of light toward the heart, pointing the way
      const T = this.tv, dx = T.hx - x, dy = T.hy - y, d = Math.hypot(dx, dy) || 1;
      for (let i = 1; i < 6; i++) { const u = ((t * 0.02 + i / 6) % 1) * Math.min(80, d); g.fillStyle(0xbfe0ff, 0.6 - i * 0.08); g.fillCircle(x + dx / d * (16 + u), y + dy / d * (16 + u), 2); }
    }
    if (this.memTag) this.memTag.setText(FILES[F.i].name).setPosition(x, y - 22).setAlpha(blink ? 0.5 : 1);
  }
  /** On the UI layer: the count of files given back, and the memory that flashes up when one is restored. */
  drawMemFlash(g) {
    const M = this.tv && this.tv.mem; if (!M || !this.tvMemT) return;
    this.tvMemT.setVisible(true).setText('FILES RESTORED  ' + M.done + ' / ' + MEM.n);
    const L = M.flash; this.tvMemName.setVisible(!!L); if (!L) return;
    const F = FILES[L.i], k = Math.min(1, L.t / 12) * Math.min(1, (170 - L.t) / 20), w = 200, h = 120, x = VIEW_W / 2 - w / 2, y = VIEW_H / 2 - h / 2 - 30 - (1 - k) * 20;
    g.fillStyle(0xf4efe4, k); g.fillRect(x, y, w, h); g.fillStyle(0x0a1420, k); g.fillRect(x + 8, y + 8, w - 16, h - 32);   // (a photo / a window with the memory in it)
    const cx = x + w / 2, cy = y + 8 + (h - 32) / 2, sep = 0xc8b89a;
    g.fillStyle(sep, k);
    if (F.kind === 'img' && L.i === 0) { g.fillRect(x + 8, cy + 14, w - 16, 26); g.fillStyle(0x3a2a1a, k); g.fillRect(cx - 30, cy - 4, 8, 18); g.fillRect(cx + 8, cy - 2, 7, 16); g.fillCircle(cx - 26, cy - 8, 5); g.fillCircle(cx + 11, cy - 6, 4); g.fillStyle(0xffe8a0, k); g.fillCircle(cx + 60, cy - 24, 10); }
    else if (F.kind === 'img') { g.fillRect(cx - 34, cy + 6, 68, 18); g.fillStyle(0xffe8a0, k); for (let i = 0; i < 9; i++) { g.fillRect(cx - 28 + i * 7, cy - 6, 2, 10); g.fillCircle(cx - 27 + i * 7, cy - 9, 2); } }
    else if (F.kind === 'txt') { for (let l = 0; l < 5; l++) g.fillRect(x + 22, cy - 28 + l * 12, (l === 4 ? 60 : 140) - l * 6, 3); }
    else if (F.kind === 'snd') { for (let i = 0; i < 40; i++) { const a = Math.abs(Math.sin(i * 0.7 + L.t * 0.3)) * 28 * Math.sin(i / 40 * Math.PI); g.fillRect(x + 20 + i * 4, cy - a / 2, 2, a); } }
    else { g.fillEllipse(cx, cy, 38, 46); g.fillStyle(0x1a2028, k); g.fillEllipse(cx, cy - 16, 40, 16); g.fillStyle(0x0a0c10, k); g.fillCircle(cx - 8, cy - 2, 3); g.fillCircle(cx + 8, cy - 2, 3); g.fillStyle(0x3a2a1a, k); g.fillEllipse(cx, cy + 12, 14, 4); }
    for (let yy = y + 8; yy < y + h - 24; yy += 2) { g.fillStyle(0x000000, 0.15 * k); g.fillRect(x + 8, yy, w - 16, 1); }
    this.tvMemName.setPosition(cx, y + h - 12).setText('RESTORED: ' + F.name).setAlpha(k);
  }
  /** Makes the file's name tag (world) and the count / memory texts (UI) - from makeBoss. */
  memMake(match) {
    if (this.tvMemT) return;
    this.memTag = match.add.text(0, 0, '', { fontFamily: FONT, fontSize: '6px', color: '#dcefff', stroke: '#0a1420', strokeThickness: 3 }).setOrigin(0.5).setVisible(false);
    match.addWorld(this.memTag);
    this.tvMemT = match.add.text(VIEW_W - 12, 40, '', { fontFamily: FONT, fontSize: '7px', color: '#bfe0ff', stroke: '#0a1420', strokeThickness: 3 }).setOrigin(1, 0).setDepth(39).setVisible(false);
    this.tvMemName = match.add.text(0, 0, '', { fontFamily: FONT, fontSize: '7px', color: '#3a2a1a' }).setOrigin(0.5).setDepth(39).setVisible(false);
    this.tvMemG = match.add.graphics().setDepth(38);
    match.addUI(this.tvMemT, this.tvMemName, this.tvMemG);
  }
  /** Hides the files' texts (leaving his screen). */
  memHide() { for (const o of [this.memTag, this.tvMemT, this.tvMemName]) if (o) o.setVisible(false); if (this.tvMemG) this.tvMemG.clear(); }
}

// WIPERWARE's WIN SCREEN (you lost to the final boss - MatchScene.toBossReward sends a BOSS FIGHTS / BOSS RUSH loss
// against him here instead of BossReward). It's meant to feel TOXIC: the arena drowned in a sick green-and-red wash,
// YOU GOT DELETED. glitching across the top, a chat window spamming you, your sad numbers in an error box - and HIM,
// small, sitting on a toppled server tower in the bottom-left corner (tools/sprites/wiperware_boss.py `sit`: THE
// THINKER), fist under his screen, looking down his nose at you (the SNOB face). Every so often he says one of Mason's
// clips (`WIN_LINES`, assets/audio/wiperware/win_*.ogg; his mouth follows the clip - wiperwareVoice.js); between them
// he THINKS (a thought cloud). Then a pop-up: STAY (fight him again) or LEAVE - and he has something to say about
// whichever you point at.
import { VIEW_W, VIEW_H, FONT } from '../config.js';
import { stopMusic } from '../audio/music.js';
import { sfx } from '../audio/sfx.js';
import { settings, saveOptions } from '../settings.js';
import { infectMenus } from '../ui/arcade.js';
import { MenuInput } from './menuInput.js';
import { BOSSES, TIERS, bossById } from '../data/bosses.js';
import { RUSH } from './BossFightsScene.js';
import { WIPER_FRAMES as WF } from '../stage/wiperwareFrames.js';
import { VOICE_MOUTH, VOICE_RATE } from '../stage/wiperwareVoice.js';
import { FACE, WIN_LINES, queueWiper } from '../stage/wiperwareBossStage.js';

// him in the corner: his sitting render's scale, where its top-left goes, how far his clips are apart (frames) and
// when the first one comes
const HIM = { sc: 0.78, x: 12, y: 127, gap: 130, first: 50 };
// frames buttons are ignored when the screen opens (the attack you were mashing as you lost)
const LOCK = 70;
// TOXIC colours: acid green, his reds, the pop-up greys
const TOX = { acid: 0x9dff2a, acidS: '#9dff2a', red: 0xd6161e, redS: '#ff4a4a', dark: 0x0b0306, grey: 0xd4d2ce };
// the chat: who says what (WIPERWARE's own lines and the "viewers"), a new message every `every` frames
const CHAT = {
  every: 46, max: 11,
  lines: [['WIPERWARE', 'gg ez'], ['xX_ViewerXx', 'LMAOOO'], ['WIPERWARE', 'skill issue detected.'], ['SYSTEM', 'USER HAS BEEN DELETED.'],
    ['l33tbot', 'did they even read the tutorial'], ['WIPERWARE', 'your system was a little full.'], ['WIPERWARE', 'i freed up some space :)'],
    ['clip_farmer', 'CLIPPED IT'], ['WIPERWARE', 'have you tried... being better?'], ['SYSTEM', 'TIP: DON\'T LOSE.'], ['WIPERWARE', 'uninstall? (y/y)'],
    ['xX_ViewerXx', 'he is SO mad rn'], ['WIPERWARE', 'that was my warm-up.'], ['l33tbot', 'L + ratio + deleted'], ['WIPERWARE', 'lol.']],
  stay: ['WIPERWARE', 'oh you\'re STAYING? cute.'], leave: ['WIPERWARE', 'rage quit? lmao'],
};
// THE THRONE: what its screens show (switching every `every`+ frames), the words floating up off it, how often the
// whole thing glitches (frames) and for how long
const THRONE = {
  every: 40, glitch: [150, 10],
  words: ['www', '404', 'LOL', '@', '#', '<3', 'LIKE', 'SUBSCRIBE', '://', 'http', 'XD', '+1', 'gg', 'ERROR', '.exe', 'ping 999', 'LAG', 'L'],
  tv: ['404', 'LOL', 'GG', 'ERR', 'www', 'NO SIGNAL', 'L', ':)'],
};
// the toxic remarks under the title, in turn
const REMARKS = ['WIPERWARE WINS. AS EXPECTED.', 'SKILL ISSUE DETECTED.', 'YOUR FILES HAVE BEEN... ADJUSTED.', 'HAVE YOU CONSIDERED A DIFFERENT HOBBY?'];

/** The toxic screen you get when WIPERWARE beats you (see the top of the file). */
export class WiperLossScene extends Phaser.Scene {
  constructor() { super('WiperLoss'); }
  /** His pictures and clips (already loaded by the fight, unless the cache was cleared). */
  preload() { queueWiper(this); }

  /** data = what MatchScene.toBossReward would hand BossReward: { boss: { id, tier, hp, dealt, taken, time, setup, rush, from, skin, ... } }. */
  create(data) {
    this.R = data.boss; this.t = 0; this.choice = 0; this.menu = new MenuInput(this); this.said = -1; this.nextLine = HIM.first; this.chat = []; this.chatAt = 10;
    stopMusic();
    const bg = this.add.image(VIEW_W / 2, VIEW_H / 2, 'ww_bg'); bg.setScale(Math.max(VIEW_W / bg.width, VIEW_H / bg.height) * 1.05).setTint(0x6a5a4a);
    this.bgIm = bg; this.fx = this.add.graphics(); this.ui = this.add.graphics();
    // him: sitting, his face on his screen, a fist under it, the other hand draped, the orb idling
    const S = WF.body_sit, TH = WF.throne, tx0 = HIM.x + (TH.off[0] - S.off[0]) * HIM.sc, ty0 = HIM.y + (TH.off[1] - S.off[1]) * HIM.sc;
    // THE THRONE behind him (its own render), red / cyan copies of it for its glitch, then what's on its screens
    this.ghosts = [0xff2a2a, 0x30e0ff].map((c) => this.add.image(tx0, ty0, 'ww_throne').setOrigin(0).setScale(HIM.sc).setTint(c).setAlpha(0).setBlendMode(Phaser.BlendModes.ADD));
    this.throneIm = this.add.image(tx0, ty0, 'ww_throne').setOrigin(0).setScale(HIM.sc); this.throneAt = { x: tx0, y: ty0 };
    this.tvs = S.frames[0].tv.map(() => ({ mode: 'face', at: 0, face: 'skull', txt: '' }));
    this.tvIm = this.tvs.map(() => this.add.image(0, 0, 'ww_faces', FACE.skull).setVisible(false));
    this.tvG = this.add.graphics();
    this.tvT = this.tvs.map(() => this.add.text(0, 0, '', { fontFamily: FONT, fontSize: '6px', color: '#ffffff' }).setOrigin(0.5));
    // the internet drifting up off the throne (behind him, so it never covers his face)
    this.net = []; this.netG = this.add.graphics();
    this.netT = Array.from({ length: 16 }, () => this.add.text(0, 0, '', { fontFamily: FONT, fontSize: '7px', color: '#9dff2a', stroke: '#0b0306', strokeThickness: 2 }).setOrigin(0.5));
    this.body = this.add.image(HIM.x, HIM.y, 'ww_body_sit', 0).setOrigin(0).setScale(HIM.sc);
    this.face = this.add.image(0, 0, 'ww_faces', FACE.snob);
    this.fist = this.add.image(0, 0, 'ww_hand_fist').setScale(0.725 * HIM.sc);
    this.drape = this.add.image(0, 0, 'ww_hand_open').setScale(0.725 * HIM.sc).setFlipX(true);
    this.orb = this.add.image(0, 0, 'ww_orb', 0).setScale(0.8);

    this.hip = { x: S.origin[0] - S.off[0], y: S.origin[1] - S.off[1] };
    this.top = this.add.graphics();
    // words
    const T = (x, y, size, color, o = {}) => this.add.text(x, y, '', { fontFamily: FONT, fontSize: size + 'px', color, stroke: '#0b0306', strokeThickness: 3, ...o });
    this.title = T(VIEW_W / 2 + 60, 20, 22, TOX.redS).setOrigin(0.5, 0).setText('YOU GOT DELETED.');
    this.titleG = T(VIEW_W / 2 + 62, 20, 22, TOX.acidS).setOrigin(0.5, 0).setText('YOU GOT DELETED.').setAlpha(0.5);
    this.remark = T(VIEW_W / 2 + 60, 52, 8, '#ffffff').setOrigin(0.5, 0);
    const B = bossById(this.R.id), clock = (f) => { const s = Math.floor((f || 0) / 60); return Math.floor(s / 60) + ':' + String(s % 60).padStart(2, '0'); };
    this.stats = T(232, 104, 7, '#141418', { stroke: '#d4d2ce', strokeThickness: 0, lineSpacing: 6 }).setText(
      'YOU DID: ' + (this.R.dealt || 0) + ' DAMAGE (lol)\nHIS HEALTH LEFT: ' + Math.round((this.R.hp || 0) * 100) + '%\nYOU LASTED: ' + clock(this.R.time) + '\nTIMES YOU FELL: ' + (this.R.falls || 0));
    this.chatT = Array.from({ length: CHAT.max }, (_, i) => T(412, 98 + i * 15, 6, '#ffffff', { strokeThickness: 2 }));
    this.thinkT = T(0, 0, 8, '#141418', { strokeThickness: 0 }).setOrigin(0.5);
    this.ask = T(244, 286, 8, '#141418', { strokeThickness: 0 }).setText('STAY AND GET DELETED AGAIN... OR LEAVE?');
    this.hint = T(244, 336, 6, '#5a5a62', { strokeThickness: 0 });
    this.buttons = [
      T(330, 306, 10, '#ffffff').setText('STAY').setOrigin(0.5, 0),
      T(500, 306, 10, '#ffffff').setText('LEAVE').setOrigin(0.5, 0),
    ];
    this.buttons.forEach((b, i) => b.setDepth(2).setPadding(10, 4).setInteractive({ useHandCursor: true }).on('pointerdown', () => this.pick(i)));
    this.buttons.forEach((b, i) => b.on('pointerover', () => this.point(i)));
    this.bubbles = Array.from({ length: 22 }, (_, i) => ({ x: (i * 97) % VIEW_W, y: VIEW_H + (i * 53) % 200, v: 0.3 + (i % 5) * 0.12, r: 2 + (i % 4) }));
    this.events.once('shutdown', () => this.hush());
    sfx('glitch', 1, 0.5);
  }

  /** Plays the next of his win lines (in a shuffled order, never the same twice running). */
  speak() {
    const L = WIN_LINES.filter((n) => this.cache.audio.exists('wwv_' + n)); if (!L.length || settings.sfxVolume <= 0) return;
    let i = Math.floor(Math.random() * L.length); if (L.length > 1 && i === this.said) i = (i + 1) % L.length; this.said = i;
    this.hush();
    const snd = this.snd = this.sound.add('wwv_' + L[i], { volume: Math.min(1, settings.sfxVolume) });
    snd.once('complete', () => { if (this.snd === snd) this.snd = null; snd.destroy(); this.nextLine = this.t + HIM.gap; });
    snd.play(); this.nextLine = Infinity;
  }
  /** Stops his line if one's playing. */
  hush() { if (this.snd) { this.snd.stop(); this.snd.destroy(); this.snd = null; } }
  /** His face now: SNOB, its mouth open with the clip while he talks. */
  faceNow() {
    const v = this.snd;
    if (v && v.isPlaying) { const m = VOICE_MOUTH[v.key.slice(4)], k = m ? +(m[Math.floor(v.seek * VOICE_RATE)] || 0) : 0; return k ? 'snob' + k : 'snob'; }
    return 'snob';
  }
  /** Points at STAY (0) or LEAVE (1): he comments in the chat. */
  point(i) {
    if (i === this.choice) return;
    this.choice = i; sfx('menu', 0.5, i ? 0.9 : 1.2);
    this.say(i ? CHAT.leave : CHAT.stay);
  }
  /** A line in the chat (scrolls the old ones up). */
  say(line) { this.chat.push(line); if (this.chat.length > CHAT.max) this.chat.shift(); }

  /** LEAVE: WIPERWARE installs himself on your way out - INSTALLING WIPERWARE THEME..., then every menu is his
   *  MALWARE (arcade.js infectMenus) until you beat him. */
  infectAndGo(to) {
    infectMenus(); saveOptions();
    const g = this.add.graphics().setDepth(90), txt = this.add.text(VIEW_W / 2, VIEW_H / 2 - 10, '', { fontFamily: FONT, fontSize: '9px', color: '#ff4a4a', stroke: '#000000', strokeThickness: 4 }).setOrigin(0.5).setDepth(91);
    const o = { k: 0 }; sfx('dialup', 0.6, 0.9);
    this.tweens.add({ targets: o, k: 1, duration: 1100, onUpdate: () => { g.clear(); g.fillStyle(0x000000, 0.85); g.fillRect(0, 0, VIEW_W, VIEW_H); g.fillStyle(0x3a0006, 1); g.fillRect(VIEW_W / 2 - 120, VIEW_H / 2 + 6, 240, 10); g.fillStyle(0xff2020, 1); g.fillRect(VIEW_W / 2 - 118, VIEW_H / 2 + 8, 236 * o.k, 6); txt.setText('INSTALLING WIPERWARE THEME... ' + Math.floor(o.k * 100) + '%'); },
      onComplete: () => { sfx('glitch', 1, 0.5); this.scene.start(to); } });
  }
  /** STAY = the same fight again (or, in BOSS RUSH, a fresh run - like BossReward's RETRY); LEAVE = back to BOSS FIGHTS. */
  pick(i) {
    if (this.t < LOCK || this.leaving) return;
    this.choice = i; this.leaving = true; this.hush(); sfx(i ? 'menu' : 'go', 0.8, i ? 0.7 : 1); sfx('glitch', 1, 0.6);
    this.cameras.main.flash(200, 157, 255, 42);
    const R = this.R;
    this.time.delayedCall(260, () => {
      if (i === 0 && R.rush && R.setup) {
        const nx = BOSSES[0], setup = { ...R.setup, stage: nx.stage, stocks: TIERS[R.tier].stocks + RUSH.extraLives, skins: [R.skin] };
        this.scene.start('Match', { boss: { id: nx.id, tier: R.tier, setup, rush: { i: 0, time: 0 } } }); return;
      }
      if (i === 0 && R.setup) this.scene.start('Match', { boss: { id: R.id, tier: R.tier, setup: { ...R.setup, skins: [R.skin] }, from: R.from || undefined } });
      else this.infectAndGo(R.from || 'BossFights');
    });
  }

  /** Every frame: the toxic wash and bubbles, the glitching title, the chat, him (thinking or talking), the pop-up. */
  update() {
    const t = ++this.t, f = this.fx, u = this.ui, top = this.top; f.clear(); u.clear(); top.clear();
    // the wash: sick green rising from the bottom, red bleeding from the top, scanlines, toxic bubbles
    for (let i = 0; i < 12; i++) { f.fillStyle(TOX.acid, 0.028 * (12 - i)); f.fillRect(0, VIEW_H - (i + 1) * 14, VIEW_W, 14); }
    for (let i = 0; i < 8; i++) { f.fillStyle(TOX.red, 0.035 * (8 - i)); f.fillRect(0, i * 10, VIEW_W, 10); }
    for (let y = 0; y < VIEW_H; y += 3) { f.fillStyle(0x000000, 0.18); f.fillRect(0, y, VIEW_W, 1); }
    for (const b of this.bubbles) { b.y -= b.v; if (b.y < -10) { b.y = VIEW_H + 10; b.x = (b.x + 211) % VIEW_W; } f.lineStyle(1, TOX.acid, 0.55); f.strokeCircle(b.x + Math.sin((t + b.x) * 0.03) * 4, b.y, b.r); }
    if (t % 90 < 4) for (let i = 0; i < 5; i++) { f.fillStyle([TOX.acid, TOX.red, 0xffffff][i % 3], 0.35); f.fillRect(0, Math.random() * VIEW_H, VIEW_W, 2 + Math.random() * 10); }
    // the title glitching, the remark turning over
    const j = t % 60 < 6 ? (Math.random() - 0.5) * 8 : 0;
    this.title.setX(VIEW_W / 2 + 60 + j).setScale(1 + Math.max(0, 0.4 - t * 0.03)); this.titleG.setX(VIEW_W / 2 + 63 - j * 1.5).setAlpha(t % 60 < 6 ? 0.8 : 0.35);
    this.remark.setText(REMARKS[Math.floor(t / 150) % REMARKS.length]).setColor(Math.floor(t / 150) % 2 ? TOX.acidS : '#ffffff');
    // the error box with your numbers
    this.win(u, 222, 82, 172, 84, 'YOUR_RESULTS.LOG');
    // the chat window
    if (t >= this.chatAt) { this.say(CHAT.lines[Math.floor(t / CHAT.every) % CHAT.lines.length]); this.chatAt = t + CHAT.every; }   // (silent: no beep under his clips)
    this.win(u, 404, 74, 226, 196, 'LIVE CHAT - 1,337 WATCHING');
    this.chatT.forEach((tx, i) => { const m = this.chat[i]; tx.setText(m ? (m[0] + ': ' + m[1]).slice(0, 36) : '').setColor(m ? (m[0] === 'WIPERWARE' ? TOX.redS : m[0] === 'SYSTEM' ? '#b8b8c0' : TOX.acidS) : '#fff'); });
    // THE THRONE: its screens, the glitch, the internet floating off it
    this.drawThrone(t);
    // him: the sitting loop, his face, hands and orb
    const S = WF.body_sit, fi = Math.floor(t / 5) % S.frames.length, F = S.frames[fi], sc = HIM.sc;
    this.body.setFrame(fi);
    const P = (p) => ({ x: HIM.x + (this.hip.x + p[0]) * sc, y: HIM.y + (this.hip.y + p[1]) * sc });
    const C = F.screen.map(P), [a, b, , d] = C;
    this.face.setFrame(FACE[this.faceNow()]).setPosition((C[0].x + C[2].x) / 2, (C[0].y + C[2].y) / 2).setRotation(Math.atan2(b.y - a.y, b.x - a.x))
      .setDisplaySize(Math.hypot(b.x - a.x, b.y - a.y), Math.hypot(d.x - a.x, d.y - a.y));
    const wl = P(F.wl), dl = P(F.dl), wr = P(F.wr), dr = P(F.dr);
    this.fist.setPosition(wl.x, wl.y).setRotation(Math.atan2(dl.y - wl.y, dl.x - wl.x) + Math.PI / 2);
    this.drape.setPosition(wr.x, wr.y).setRotation(Math.atan2(dr.y - wr.y, dr.x - wr.x) + Math.PI / 2);
    const hd = P(F.head);
    this.orb.setFrame(Math.floor(t / 6) % WF.orb.n).setPosition(hd.x + 92 + Math.sin(t * 0.03) * 6, hd.y - 30 + Math.sin(t * 0.05) * 5);
    // his lines; between them, he THINKS (a thought cloud with dots)
    if (t >= this.nextLine) this.speak();
    const talking = this.snd && this.snd.isPlaying;
    this.thinkT.setVisible(!talking);
    if (!talking) {
      const cx = hd.x + 70, cy = hd.y - 62;
      top.fillStyle(0xffffff, 0.92); top.fillCircle(hd.x + 30, hd.y - 26, 3); top.fillCircle(hd.x + 42, hd.y - 38, 5);
      for (const [ox, oy, r] of [[-18, 0, 13], [0, -6, 16], [18, 0, 13], [0, 6, 12]]) top.fillCircle(cx + ox, cy + oy, r);
      this.thinkT.setPosition(cx, cy).setText(['hmm.', '...', 'lol.', '.  .  .'][Math.floor(t / 70) % 4]);
    }
    // the pop-up: STAY or LEAVE
    this.win(u, 232, 268, 398, 82, 'WIPERWARE.EXE');
    this.buttons.forEach((bt, i) => {                                       // the buttons' plates: acid green STAY, red LEAVE; the picked one pulses
      const on = i === this.choice, b = bt.getBounds(), pad = on ? 4 + Math.sin(t * 0.25) * 2 : 2;
      u.fillStyle(0x000000, 0.5); u.fillRect(b.x - pad + 3, b.y - pad + 3, b.width + pad * 2, b.height + pad * 2);
      u.fillStyle(i ? (on ? 0xd8342a : 0x6a1410) : (on ? 0x7ac81a : 0x2e5a0c), 1); u.fillRect(b.x - pad, b.y - pad, b.width + pad * 2, b.height + pad * 2);
      u.lineStyle(2, on ? 0xffffff : 0x1e1e24, 1); u.strokeRect(b.x - pad, b.y - pad, b.width + pad * 2, b.height + pad * 2);
      bt.setColor(on ? '#ffffff' : '#c8c8c8');
    });
    this.hint.setText(this.choice === 0 ? 'STAY: FIGHT HIM AGAIN' + (this.R.rush ? ' (A NEW BOSS RUSH)' : '') + ' (YOU WILL LOSE)' : 'LEAVE: BACK TO BOSS FIGHTS (COWARD)');
    if (t < LOCK) return;
    const m = this.menu.poll();
    if (m.left) this.point(0); if (m.right) this.point(1);
    if (m.ok || m.pads.some((p) => p.button === 'a')) this.pick(this.choice);
    else if (m.back || m.pads.some((p) => p.button === 'b')) this.pick(1);
  }

  /** THE THRONE every frame: what's on its screens, its glitch (him and it split into red / cyan copies, jittering),
   *  and the internet drifting up off it (words, Wi-Fi bars, cursors, little pop-ups, hearts). */
  drawThrone(t) {
    const S = WF.body_sit, F = S.frames[Math.floor(t / 5) % S.frames.length], sc = HIM.sc, g = this.tvG; g.clear();
    const P = (p) => ({ x: HIM.x + (this.hip.x + p[0]) * sc, y: HIM.y + (this.hip.y + p[1]) * sc });
    const FACES = ['skull', 'laughing', 'smug', 'snob', 'corrupted', 'scanning', 'furious'];
    F.tv.forEach((q, i) => {
      const V = this.tvs[i], C = q.map(P), x = C[0].x, y = C[0].y, w = C[1].x - C[0].x, h = C[3].y - C[0].y, im = this.tvIm[i], tx = this.tvT[i];
      if (t >= V.at) { V.at = t + THRONE.every + Math.floor(Math.random() * 70); V.mode = ['face', 'face', 'static', 'text', 'bar'][Math.floor(Math.random() * 5)]; V.face = FACES[Math.floor(Math.random() * FACES.length)]; V.txt = THRONE.tv[Math.floor(Math.random() * THRONE.tv.length)]; }
      im.setVisible(V.mode === 'face'); tx.setVisible(V.mode === 'text');
      if (V.mode === 'face') im.setFrame(FACE[V.face]).setPosition(x + w / 2, y + h / 2).setDisplaySize(w, h);
      if (V.mode === 'static') for (let k = 0; k < 26; k++) { g.fillStyle([0xffffff, 0x888888, 0x222222, 0xff3a3a][k % 4], 1); g.fillRect(x + Math.random() * (w - 2), y + Math.random() * (h - 2), 2, 2); }
      if (V.mode === 'text') { g.fillStyle(0x0b0306, 1); g.fillRect(x, y, w, h); tx.setText(V.txt).setPosition(x + w / 2, y + h / 2).setColor(t % 30 < 15 ? '#ff4a4a' : '#9dff2a').setFontSize(Math.max(5, Math.round(h / 2.2))); }
      if (V.mode === 'bar') { g.fillStyle(0x0b0306, 1); g.fillRect(x, y, w, h); g.lineStyle(1, 0xffffff, 1); g.strokeRect(x + 3, y + h / 2 - 3, w - 6, 6); g.fillStyle(0xd6161e, 1); g.fillRect(x + 4, y + h / 2 - 2, (w - 8) * ((t % 90) / 90), 4); }
      if (Math.random() < 0.04) { g.fillStyle(0xffffff, 0.5); g.fillRect(x, y + Math.random() * h, w, 1); }   // (a scanline rolling)
    });
    // the glitch: every so often the throne tears into red / cyan copies
    const gl = (t % THRONE.glitch[0]) < THRONE.glitch[1] || Math.random() < 0.01;
    const A = this.throneAt, TW = WF.throne.cell[0] * sc, TH = WF.throne.cell[1] * sc;
    this.ghosts.forEach((gh, i) => gh.setPosition(A.x + (gl ? (i ? 5 : -5) + (Math.random() - 0.5) * 6 : 0), A.y + (gl ? (Math.random() - 0.5) * 3 : 0)).setAlpha(gl ? 0.5 : 0));
    this.throneIm.setX(A.x + (gl ? (Math.random() - 0.5) * 4 : 0));
    if (gl) for (let k = 0; k < 5; k++) { g.fillStyle([0xff2a2a, 0x30e0ff, 0x000000][k % 3], 0.5); g.fillRect(A.x + (Math.random() - 0.5) * 10, A.y + Math.random() * TH, TW, 2 + Math.random() * 6); }
    // the internet drifting up off it
    if (t % 9 === 0 && this.net.length < 16) {
      const kinds = ['word', 'word', 'word', 'wifi', 'cursor', 'popup', 'heart'];
      this.net.push({ k: kinds[Math.floor(Math.random() * kinds.length)], x: this.throneAt.x + 10 + Math.random() * WF.throne.cell[0] * sc, y: this.throneAt.y + WF.throne.cell[1] * sc * (0.15 + Math.random() * 0.7), vx: (Math.random() - 0.5) * 0.4, vy: -0.35 - Math.random() * 0.5, life: 160 + Math.random() * 80, t: 0,
        w: THRONE.words[Math.floor(Math.random() * THRONE.words.length)], c: ['#9dff2a', '#ffffff', '#ff4a4a'][Math.floor(Math.random() * 3)] });
    }
    const n = this.netG; n.clear(); this.netT.forEach((tx) => tx.setVisible(false));
    this.net = this.net.filter((o) => ++o.t < o.life);
    this.net.forEach((o, i) => {
      o.x += o.vx + Math.sin((o.t + i * 20) * 0.05) * 0.3; o.y += o.vy;
      const a = Math.min(1, o.t / 15, (o.life - o.t) / 30), x = o.x, y = o.y;
      if (o.k === 'word') { const tx = this.netT[i]; if (tx) tx.setVisible(true).setText(o.w).setPosition(x, y).setColor(o.c).setAlpha(a); }
      if (o.k === 'wifi') { n.lineStyle(2, 0x9dff2a, a); for (let r = 1; r <= 3; r++) { n.beginPath(); n.arc(x, y, r * 4, -2.4, -0.74); n.strokePath(); } n.fillStyle(0x9dff2a, a); n.fillCircle(x, y, 1.5); }
      if (o.k === 'cursor') { const pts = [[0, 0], [0, 11], [3, 8], [5, 13], [7, 12], [5, 7], [9, 7]].map(([px, py]) => ({ x: x + px, y: y + py })); n.fillStyle(0xffffff, a); n.fillPoints(pts, true); n.lineStyle(1, 0x000000, a); n.strokePoints(pts, true); }
      if (o.k === 'popup') { n.fillStyle(0xd4d2ce, a); n.fillRect(x - 12, y - 8, 24, 16); n.fillStyle(0xd6161e, a); n.fillRect(x - 11, y - 7, 22, 4); n.fillStyle(0x141418, a); n.fillRect(x - 8, y - 1, 16, 2); n.fillRect(x - 8, y + 3, 10, 2); }
      if (o.k === 'heart') { n.fillStyle(0xff4a6a, a); n.fillCircle(x - 2.5, y, 3); n.fillCircle(x + 2.5, y, 3); n.fillTriangle(x - 5.5, y + 1, x + 5.5, y + 1, x, y + 7); }
    });
  }

  /** A pop-up window in his style: border, grey body, red title bar with ? and X, its title. */
  win(g, x, y, w, h, title) {
    g.fillStyle(0x000000, 0.45); g.fillRect(x + 4, y + 4, w, h);
    g.fillStyle(0x1e1e24, 1); g.fillRect(x - 1, y - 1, w + 2, h + 2);
    g.fillStyle(title.startsWith('LIVE') ? 0x14101a : TOX.grey, 1); g.fillRect(x, y, w, h);
    g.fillStyle(TOX.red, 1); g.fillRect(x + 2, y + 2, w - 4, 11);
    for (const bx of [w - 24, w - 13]) { g.fillStyle(TOX.grey, 1); g.fillRect(x + bx, y + 3, 9, 9); }
    if (!this.winT) this.winT = {};
    const T = this.winT[title] || (this.winT[title] = this.add.text(0, 0, title, { fontFamily: FONT, fontSize: '6px', color: '#ffffff' }));
    T.setPosition(x + 6, y + 4).setDepth(1);
  }
}

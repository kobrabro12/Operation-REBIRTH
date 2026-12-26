// WIPERWARE - DECAY MODE, his true final form (copied onto WiperwareBossStage at the bottom of
// wiperwareBossStage.js; a name used twice throws on load).
// In FULL SYSTEM WIPE, at `DECAY.at` health (or if he's "killed" before it), he doesn't die: THE TOPPLE - his screen
// falls over onto its side and goes dark, the music dies, and out of the sky come THE LOST FILES (every file anyone
// ever deleted, come back wrong: little ghosts with melting faces - spirits.png) - they swirl down and pour into his
// screen one after another (RECEIVING LOST FILES...), black, a heartbeat - then he REBOOTS: DECAY.SYS on the screen,
// the screen rights itself, a flash, and he's DECAY MODE (body_decay, SOLID RED AND BLACK: charred black case, blood-red
// armour, red light in his cracks, fans and spikes, a crown of broken antennas, spirit tendrils, a torn cape,
// his screen still hanging crooked), the void rots (bg_decay.png), his health partly back, the wipe gone. Phase 4.
// His faces in DECAY MODE are the dk_* faces (`DK` maps his usual moods onto them). Lost files orbit his head.
// His new attack THE HOLLOW CHOIR (`choir`): the files burst out of his screen, close round you in a shrinking ring
// with one gap, loosen, dive at you one by one on aim lines, then he SCREAMS and pillars of lost files tear up out of
// half the board, then the other half.
// Without a player watching (the sim) the cutscene is skipped to its end state (`decayNow`).
import { VIEW_W, VIEW_H } from '../config.js';
import { sfx } from '../audio/sfx.js';
import { duckMusic, playMusic, stopMusic } from '../audio/music.js';
import { BossArena } from './bossBase.js';
import { WIPER_FRAMES as WF } from './wiperwareFrames.js';
import { JP_FONT } from '../fighters/jpVoice.js';

// DECAY MODE: it starts at this much health (or when he'd die before it); his health after the reboot; his board's
// tint; the lost files orbiting him (how many, how far out); his theme ("Hollow Choir"); blood dripping off the
// bottom of his screen under each eye (every `drip` frames)
export const DECAY = { at: 0.1, hp: 0.4, tint: 0xff8080, orbit: 5, orbitR: [92, 40], music: 'bgm_boss_wiperware_decay', drip: 7,
  odd: [300, 150, 90], sub: [420, 77, 4] };   // (odd: every n frames at m, THE SMILE / THE WATCHER for k frames; sub: a SUBLIMINAL frame every n at m, k frames long)
// THE CUTSCENE (frames): the fatal error, the topple (12 render frames x 5), the thud, dark, the camera to the sky, the
// files coming in (from / to), the last one in, the reboot, the screen righting, the flash into DECAY MODE, his lines
// (`files` lost files in all; `wide` = the camera pulls out wide over the sky to see them all pour in, from come[0] +
// wide[0] to come[1] - wide[1], its zoom `wideZoom`)
const DCUT = { n: 1000, topple: 50, thud: 112, dark: 140, sky: 170, come: [200, 600], files: 340, wide: [70, 70], wideZoom: 0.42, black: 630, boot: 670, right: 720, flash: 760, l1: 790, l2: 870, l3: 940 };
// THE HOLLOW CHOIR: files by difficulty; bursting out (frames); the ring (start / end radius, frames to close, the gap
// (radians), how fast it turns); the loose orbit; the dives (aim frames, speed, gap between them); the scream (warning
// and live frames of each of the two waves); the hits
// THE HEAD SMASH: smashes (wind-up / slam / pause frames), the shockwaves off each smash, the ghosts that burst out of
// his broken screen by difficulty, hovering (frames), their aim, speed, how many charge at a time and how often
const SMASH = { n: 3, wind: 20, slam: 8, rest: 14, wave: [7, [60, 4.6, 0.5]], waveV: 6.5, ghosts: [8, 10, 12], hover: 54, aim: 26, v: 12.5, pair: 2, every: 20, hit: [10, [55, 5.4, 0.7]] };
// THE DRAGON NEST: his screen empties and his loose eye bounces round it (its speed, how much it speeds up per bounce);
// every bounce off an edge summons a malware dragon out of that edge (how many by difficulty); a dragon: segments and
// their spacing (frames of the head's path), coming out (frames), hunting you (frames, speed, how hard it can turn),
// then it locks on (aim frames) and strikes (speed); the eye's size on the screen; the labels the dragons carry
const DRAGON = { eye: 0.017, eyeUp: 0.0012, n: [4, 5, 6], segs: 12, gap: 4, out: 34, hunt: 90, v: 6.2, turn: 0.07, aim: 18, strike: 11.5, eyeK: 0.42,
  hit: [11, [55, 5.6, 0.75]], names: ['龍.EXE', 'ウイルス', 'マルウェア', '削除', '呪.EXE', '竜.SYS'] };
const CHOIR = {
  n: [12, 14, 16], out: 56, ring: { r0: 260, r1: 38, t: 190, gap: 1.05, spin: 0.011 }, loose: 150,
  dive: { aim: 30, v: 13, every: 16 }, scream: { warn: 64, live: 28 },
  hit: [9, [50, 5, 0.6]], diveHit: [11, [60, 5.5, 0.7]], pillar: [15, [88, 6.6, 0.9]],
};
// THE CREEP (phases 1-3, between his attacks): every `every` frames (a range) one of - a SUBLIMINAL frame of what's
// inside him (DECAY's faces, `sub` frames), a WHISPER (one of `lines`, typed quietly, a low laugh), THE STARE (the music
// sinks, a heartbeat, his screen goes blank and then watches you, `stare` frames) or a TWITCH (his face jerks, `twitch`)
const CREEP = { every: [480, 780], sub: 4, stare: 150, twitch: 8,
  lines: ['I CAN SEE YOU.', 'YOU CAN\'T CLOSE ME.', 'I WAS HERE BEFORE YOU.', 'DON\'T LOOK AT THE CORNERS.', 'SOMETHING ELSE IS IN HERE WITH US.', 'YOUR HANDS ARE SHAKING.', 'STAY. STAY. STAY.', 'THEY\'RE LISTENING.'] };
// his usual moods -> DECAY MODE's faces
const DK = { skull: 'dk_idle', smug: 'dk_idle', scanning: 'dk_idle', blank: 'dk_idle', furious: 'dk_rage', laughing: 'dk_laugh', corrupted: 'dk_hurt', fear: 'dk_fear',
  talk0: 'dk_talk0', talk1: 'dk_talk1', talk2: 'dk_talk2', bored1: 'dk_talk1', bored2: 'dk_talk2', snob: 'dk_idle', snob1: 'dk_talk1', snob2: 'dk_talk2',
  ...Object.fromEntries([0, 1, 2, 3, 4, 5].flatMap((k) => [['buf' + k, 'dk_watch'], ['lol' + k, 'dk_smile'], ['heat' + k, 'dk_rage']])) };   // (the animated faces in DECAY MODE)

const lerp = (a, b, k) => a + (b - a) * k;
// how many frames an animation has on the body sheet showing now
const WF_LEN = (st, name) => { const A = WF['body_' + st.bodyKey()].anims; return (A[name] || A[Object.keys(A)[0]]).length; };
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
    this.heartTint = 0xff5050; this.orbGone = false; this.orb.tx = null; this.souls = [];
    for (const h of this.hands) { h.busy = false; h.gone = false; }
    this.face = this.restFace(); this.faceLock = null; this.glitchK = 0; this.blackout = 0;
    this.play('idle');
    if (this.watched && match) playMusic(match, DECAY.music, 0.55);   // ("Hollow Choir" - playMusic leaves it alone if it's already on)
    duckMusic(1);
  }
  /** DECAY MODE's every frame (from ambient): blood running off the bottom of his screen; now and then his resting face
   *  becomes THE SMILE (no eyes) or THE WATCHER (one eye, far too close); and every few seconds a SUBLIMINAL frame. */
  bleedDrip() {
    if (this.subT > 0 && --this.subT === 0) this.subFace = null;
    if (!this.decayed || !this.boss || this.boss.dying || this.cut) return;
    if (this.t % DECAY.odd[0] === DECAY.odd[1] && this.faceT === 0) this.setFace(Math.random() < 0.5 ? 'dk_smile' : 'dk_watch', DECAY.odd[2]);
    if (this.t % DECAY.sub[0] === DECAY.sub[1]) { this.subT = DECAY.sub[2]; this.subFace = null; sfx('glitch', 0.35, 0.4); }
    if (this.shown < 0.5 || !this.body || this.t % DECAY.drip) return;
    const S = this.screenAt(), [, , c, d] = S.pts, u = Math.random() < 0.5 ? 0.31 : 0.69;
    this.pix.push({ x: lerp(d.x, c.x, u) + (Math.random() - 0.5) * 6, y: lerp(d.y, c.y, u) + 2, vx: (Math.random() - 0.5) * 0.3, vy: 0.4, g: 0.16, life: 70, s: 2 + Math.random() * 2, c: Math.random() < 0.6 ? 0x9a0612 : 0xdc1824 });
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
    const w0 = DCUT.come[0] + DCUT.wide[0], w1 = DCUT.come[1] - DCUT.wide[1], W = { x: 0, y: -250, zoom: DCUT.wideZoom };
    C.shot = t < DCUT.dark ? { x: s.x, y: s.y + 20, zoom: 1.9 }
      : t < DCUT.come[0] ? { x: 0, y: -330, zoom: 0.72 }
        : t < w0 ? { x: 0, y: lerp(-330, W.y, ease((t - DCUT.come[0]) / DCUT.wide[0])), zoom: lerp(0.72, W.zoom, ease((t - DCUT.come[0]) / DCUT.wide[0])) }   // pulling out over the sky...
          : t < w1 ? { x: Math.sin(t * 0.01) * 30, y: W.y + Math.sin(t * 0.013) * 12, zoom: W.zoom + (t - w0) * 0.0002 }                                         // ...hundreds of them pouring in
            : t < DCUT.black ? { x: lerp(0, s.x, ease((t - w1) / (DCUT.black - w1))), y: lerp(W.y, s.y + 10, ease((t - w1) / (DCUT.black - w1))), zoom: lerp(W.zoom, 1.7, ease((t - w1) / (DCUT.black - w1))) }
              : t < DCUT.l1 ? { x: s.x, y: s.y + 30, zoom: 1.7 } : { x: 0, y: -150, zoom: 1.05 };
    once('fatal', 1, () => { this.face = 'corrupted'; this.glitchK = 1; this.say('FATAL EXCEPTION.', 30); sfx('glitch', 1, 0.35); sfx('bighit', 0.8, 0.4); match.shake(10, 14); duckMusic(0.12); });
    once('topple', DCUT.topple, () => { this.glitchK = 0; this.face = 'blank'; this.set = 'topple'; this.play('topple', { hold: true }); sfx('servo', 1, 0.4); sfx('buzz', 0.5, 0.4); for (const h of this.hands) this.aimHand(h, h.s * 210, -34, Math.PI / 2 + h.s * 0.4, 'open', 0.05); this.orb.tx = 130; this.orb.ty = -16; this.orb.k = 0.05; });
    once('thud', DCUT.thud, () => { this.face = 'flatline'; sfx('bighit', 1, 0.35); sfx('clang', 0.7, 0.4); match.shake(14, 16); this.impact(match, s.x, s.y + 30); this.beatV = 0.2; });
    once('dark', DCUT.dark, () => { this.face = 'blank'; sfx('buzz', 0.3, 0.3); stopMusic(); });
    once('come', DCUT.come[0], () => { this.bigBar = { text: 'RECEIVING LOST FILES...', t: 0, n: DCUT.black - DCUT.come[0] }; this.soulsIn = 0; this.soulsOut = 0; sfx('dialup', 0.5, 0.5); });
    if (t >= DCUT.come[0] && t < DCUT.come[1]) {                            // HUNDREDS of lost files come down out of the sky
      const want = Math.floor(DCUT.files * Math.min(1, Math.pow((t - DCUT.come[0]) / (DCUT.come[1] - DCUT.come[0] - 110), 0.6)));   // (the last ones leave the sky 110 frames before the end, so they all get in)
      while (this.soulsOut < want) {
        const i = this.soulsOut++, x = (Math.random() - 0.5) * 2200;
        this.souls.push({ i, x, y: -760 - Math.random() * 380, vx: -Math.sign(x) * (1 + Math.random() * 3), vy: 2 + Math.random() * 2, kind: Math.floor(Math.random() * 4), t: 0, st: 'fall', spin: Math.random() < 0.5 ? -1 : 1, trail: [], lite: i % 4 !== 0, sc: 0.8 + Math.random() * 0.6 });
      }
      if (t % 9 === 0) sfx('whoosh', 0.35, 1.2 + Math.random() * 0.7);
      if (t % 30 === 0) sfx('laugh', 0.12, 1.8 + Math.random() * 0.6);        // (whispers in the crowd)
    }
    if (this.bigBar && t < DCUT.black) this.bigBar.text = 'RECEIVING LOST FILES... ' + (this.soulsIn || 0);
    for (const q of this.souls) if (q.st === 'fall') {                     // ...swirling in toward his screen
      q.t++; const dx = s.x - q.x, dy = s.y - q.y, d = Math.hypot(dx, dy) || 1, v = Math.min(17, 4 + q.t * 0.09); q.d = d;
      const ux = dx / d, uy = dy / d, sw = Math.min(1, d / 260) * 0.9;
      q.vx = lerp(q.vx, (ux - uy * sw * q.spin) * v, 0.08); q.vy = lerp(q.vy, (uy + ux * sw * q.spin) * v, 0.08);
      q.x += q.vx; q.y += q.vy;
      if (d < 16 + v) { q.st = 'in'; this.soulsIn = (this.soulsIn || 0) + 1; this.glitchK = 0.6; this.inT = 6; this.face = ['corrupted', 'blank', 'flatline'][Math.floor(Math.random() * 3)]; if (this.soulsIn % 3 === 0) sfx('glitch', 0.4, 1.2 + Math.random() * 0.6); if (this.soulsIn % 5 === 0) match.shake(3, 3); }
    }
    this.souls = this.souls.filter((q) => q.st !== 'in');
    if (this.inT > 0 && --this.inT === 0) { this.glitchK = 0; this.face = 'blank'; }
    once('black', DCUT.black, () => { this.souls = []; this.bigBar = null; this.soulsIn = 0; this.blackout = DCUT.boot - DCUT.black; sfx('bighit', 0.6, 0.3); });
    if (t > DCUT.black && t < DCUT.boot && (t - DCUT.black) % 24 === 0) sfx('bighit', 0.5, 0.35);   // (a heartbeat in the dark)
    once('boot', DCUT.boot, () => { this.decayed = true; this.face = 'dk_boot'; sfx('ding', 0.8, 0.45); });
    once('right', DCUT.right, () => { this.play('topple', { rev: true }); sfx('servo', 1, 0.6); });
    once('flash', DCUT.flash, () => {
      this.decayNow(match); this.ph = 4; this.flash(0xffffff, 1); this.play('roar', { hold: true }); this.face = 'dk_scream';
      sfx('roar', 1, 0.45); sfx('bighit', 1, 0.4); sfx('glitch', 1, 0.6); match.shake(18, 30); playMusic(match, DECAY.music, 0.55); duckMusic(0.5);
      for (let i = 0; i < 18; i++) { const q = i / 18 * Math.PI * 2; this.souls.push({ x: s.x, y: s.y, vx: Math.cos(q) * 6, vy: Math.sin(q) * 6, kind: i % 4, t: 0, st: 'burst', trail: [] }); }
    });
    for (const q of this.souls) if (q.st === 'burst') { q.t++; q.x += q.vx; q.y += q.vy; q.vx *= 0.97; q.vy *= 0.97; if (q.t > 70) q.st = 'in'; }
    once('l1', DCUT.l1, () => { this.face = 'dk_talk1'; this.say('EVERY FILE YOU EVER DELETED... ENDED UP HERE.', 30); });
    once('l2', DCUT.l2, () => { this.face = 'dk_idle'; this.play('idle'); this.say('THEY REMEMBER YOU.', 30); });
    once('l3', DCUT.l3, () => { this.face = 'dk_laugh'; this.play('roar', { hold: true }); this.say('DECAY MODE: ONLINE.', 40); sfx('laugh', 0.8, 0.45); match.shake(10, 20); duckMusic(1); });
  }

  // ------------------------------------------------------------------ THE CREEP
  /** THE CREEP (from step, phases 1-3): now and then between his attacks something wrong happens - a subliminal frame
   *  of his DECAY faces, a whispered line and a low laugh, THE STARE (the music sinks, a heartbeat, a blank screen that
   *  then watches you) or a twitch. Plays nothing in a cutscene, his death, DECAY MODE (it has its own) or the sim. */
  creep(match) {
    const B = this.boss;
    if (this.stareT > 0) {
      this.stareT--;
      if (this.stareT % 32 === 0) sfx('bighit', 0.35, 0.4);
      if (this.stareT === Math.floor(CREEP.stare / 2)) this.setFace('scanning', this.stareT);
      if (this.stareT === 0 && !(B && B.dying)) duckMusic(1);
    }
    if (this.twitchT > 0 && --this.twitchT === 0) this.glitchK = 0;
    if (!B || !this.watched || B.dying || match.over || this.cut || this.ph >= 4 || this.decaying) return;
    if (this.creepAt === undefined) this.creepAt = this.t + CREEP.every[0];
    if (this.t < this.creepAt || B.atk) return;
    this.creepAt = this.t + CREEP.every[0] + Math.floor(Math.random() * (CREEP.every[1] - CREEP.every[0]));
    const kind = ['sub', 'sub', 'whisper', 'whisper', 'stare', 'twitch'][Math.floor(Math.random() * 6)];
    if (kind === 'sub') { this.subT = CREEP.sub; this.subFace = ['dk_sub', 'dk_watch', 'dk_smile', 'dk_scream'][Math.floor(Math.random() * 4)]; sfx('glitch', 0.3, 0.35); }
    if (kind === 'whisper' && this.say) { this.say(CREEP.lines[Math.floor(Math.random() * CREEP.lines.length)], 50); sfx('laugh', 0.22, 0.42); }
    if (kind === 'stare') { this.stareT = CREEP.stare; duckMusic(0.2); this.setFace('blank', CREEP.stare); sfx('buzz', 0.25, 0.3); }
    if (kind === 'twitch') { this.twitchT = CREEP.twitch; this.glitchK = 1; this.setFace('corrupted', CREEP.twitch); sfx('glitch', 0.4, 0.8); }
  }

  // ------------------------------------------------------------------ the tape and the stage changes
  /** The analog layer on the screen layer (from drawCinema): the stage-change SWEEPS (FORMAT C:'s red line down the
   *  screen, FULL SYSTEM WIPE's white line across), and in DECAY MODE's cutscene the TEST CARD - PLEASE STAND BY /
   *  SIGNAL LOST - when his screen goes dark. */
  drawAnalog(g) {
    const W = this.sweep;
    if (W) {
      const k = Math.min(1, W.t / W.n), p = W.dir === 'v' ? k * VIEW_H : k * VIEW_W;
      if (W.dir === 'v') { g.fillStyle(W.col, 0.12); g.fillRect(0, 0, VIEW_W, p); g.fillStyle(W.col, 0.9); g.fillRect(0, p - 2, VIEW_W, 3); g.fillStyle(0xffffff, 0.6); g.fillRect(0, p - 1, VIEW_W, 1); }
      else { g.fillStyle(W.col, 0.1); g.fillRect(0, 0, p, VIEW_H); g.fillStyle(W.col, 0.9); g.fillRect(p - 2, 0, 3, VIEW_H); }
      if (this.termT) this.termT.setVisible(true).setText(W.text + ' ' + Math.floor(k * 100) + '%').setPosition(W.dir === 'v' ? 20 : Math.min(VIEW_W - 220, p + 8), W.dir === 'v' ? Math.max(30, p - 16) : 40).setAlpha(1).setColor(W.col === 0xffffff ? '#ffffff' : '#ff4a4a');
    }
    const C = this.cut;
    if (C && C.kind === 'decay' && C.t >= DCUT.dark && C.t < DCUT.come[0] - 6) {   // the TEST CARD, then the signal goes
      const t = C.t - DCUT.dark, card = t < 40;
      g.fillStyle(0x000000, 1); g.fillRect(0, 0, VIEW_W, VIEW_H);
      if (card) {
        for (let i = 0; i < 8; i++) { g.fillStyle([0xffc0b0, 0xff8070, 0xe03030, 0xb01020, 0x800810, 0x500408, 0x280204, 0x000000][i], 1); g.fillRect(i * VIEW_W / 8, 0, VIEW_W / 8 + 1, VIEW_H * 0.62); }
        g.fillStyle(0x3a0006, 1); g.fillRect(0, VIEW_H * 0.62, VIEW_W, VIEW_H * 0.12);
        g.lineStyle(3, 0xffd0c0, 1); g.strokeCircle(VIEW_W / 2, VIEW_H * 0.36, 70); g.lineBetween(VIEW_W / 2 - 70, VIEW_H * 0.36, VIEW_W / 2 + 70, VIEW_H * 0.36); g.lineBetween(VIEW_W / 2, VIEW_H * 0.36 - 70, VIEW_W / 2, VIEW_H * 0.36 + 70);
      }
      for (let y = 0; y < VIEW_H; y += 3) { const n = Math.random(); g.fillStyle(n < 0.5 ? 0x000000 : 0xff3030, card ? 0.12 : 0.15 + n * 0.25); g.fillRect(0, y, VIEW_W, 2); }
      const by = ((t * 4) % (VIEW_H + 40)) - 20; g.fillStyle(0xffffff, 0.18); g.fillRect(0, by, VIEW_W, 10);   // (the tracking band rolling)
      if (this.termT) this.termT.setVisible(true).setText(card ? 'PLEASE STAND BY' : 'SIGNAL LOST').setPosition(VIEW_W / 2 - (card ? 70 : 52), VIEW_H * 0.8).setAlpha(t % 30 < 22 ? 1 : 0.3).setColor('#ff4a4a');
      if (t === 0) sfx('buzz', 0.7, 0.45); if (t === 40) sfx('glitch', 0.8, 0.4);
    }
  }
  /** The tape over his screen in DECAY MODE (topG): a tracking band rolling down it, noise lines, a blinking REC dot. */
  drawTape() {
    if (!this.decayed || !this.topG || this.shown < 0.3 || !this.body) return;
    const T = this.topG, t = this.t, v = ((t * 0.011) % 1.3) - 0.15;
    for (let i = 0; i < 4; i++) { const q = v + i * 0.018; if (q < 0 || q > 1) continue; const a = this.onScreen(0, q), b = this.onScreen(1, q); T.lineStyle(2, 0xff8a80, 0.18); T.lineBetween(a.x, a.y, b.x, b.y); }
    for (let i = 0; i < 2; i++) { const q = Math.random(), a = this.onScreen(0, q), b = this.onScreen(0.3 + Math.random() * 0.7, q); T.lineStyle(1, Math.random() < 0.5 ? 0x000000 : 0xff3030, 0.35); T.lineBetween(a.x, a.y, b.x, b.y); }
    if ((t >> 5) % 2) { const r = this.onScreen(0.9, 0.12); T.fillStyle(0xff2020, 0.9); T.fillCircle(r.x, r.y, 2.5); }
  }

  // ------------------------------------------------------------------ THE HOLLOW CHOIR
  /** THE HOLLOW CHOIR: the lost files burst out of his screen and take their places in a ring round you (starts it) */
  start_choir(match, a) {
    const f = this.victim(match), T = this.boss ? this.boss.cfg.tier : 0, n = CHOIR.n[Math.max(0, Math.min(2, T))], s = this.screenAt();
    a.cx = f ? f.x : 0; a.cy = (f ? f.y : 0) - 30; a.ph = 'out'; a.t0 = 0; a.gapA = Math.random() * Math.PI * 2;
    a.souls = Array.from({ length: n }, (_, i) => { const q = Math.random() * Math.PI * 2; return { i, x: s.x, y: s.y, vx: Math.cos(q) * 7, vy: Math.sin(q) * 7 - 2, kind: i % 4, st: 'ring', trail: [], id: this.nid('choir') }; });
    this.choir = a; this.play('roar', { hold: true }); this.setFace('dk_scream', 99999); this.glitchK = 0.5;
    sfx('roar', 1, 0.5); sfx('glitch', 1, 0.5); match.shake(10, 14); this.flash(0xff2020, 0.25);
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
      if (w === warn) { sfx('roar', 1, 0.4); sfx('bighit', 1, 0.5); sfx('glitch', 1, 0.4); match.shake(14, 20); this.flash(0xff2020, 0.35); this.glitchK = 1; a.id = this.nid('pillar'); }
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
    if (this.bgF) this.bgF.setAlpha(this.ph >= 4 ? 0 : this.fmtK || 0);                                       // FORMAT C:'s void (on alert)
    if (this.bgW) this.bgW.setAlpha(this.ph >= 4 && (this.decayK || 0) >= 1 ? 0 : Math.min(1, (this.wipeK0 || 0) + (this.wipe ? 0.6 * this.wipe.t / this.wipe.n : 0)));   // THE WIPE: the world deleting into wireframe as the bar counts up
    if (this.cut && this.cut.kind === 'decay') this.decayK = Math.max(this.decayK || 0, Math.min(1, (this.cut.t - DCUT.flash) / 20));
    const list = [], t = this.t, B = this.boss;
    const add = (q, alpha = 1, scale = 1.2) => {
      if (q.sc) scale *= q.sc;
      if (q.st === 'fall' && q.d < 90) { scale *= Math.max(0.25, q.d / 90); alpha *= Math.max(0.3, q.d / 90); }   // (shrinking into the screen)
      list.push({ x: q.x, y: q.y, fr: q.kind * 4 + Math.floor((t + (q.i || 0) * 3) / 6) % 4, alpha, scale });
      if (q.lite) return;                                                   // (the crowd in the cutscene: no trails, there are hundreds)
      if (t % 2 === 0) { q.trail.unshift({ x: q.x, y: q.y }); if (q.trail.length > 4) q.trail.pop(); }
      q.trail.forEach((p, k) => list.push({ x: p.x, y: p.y, fr: q.kind * 4 + Math.floor(t / 6) % 4, alpha: alpha * (0.4 - k * 0.09), scale: scale * (1 - k * 0.08) }));
    };
    for (const q of this.souls || []) add(q, q.st === 'burst' ? Math.max(0, 1 - q.t / 70) : 1);
    const C = this.choir && B && B.atk === this.choir ? this.choir : null;
    if (C) for (const q of C.souls) if (q.st !== 'gone') add(q, q.st === 'ring' && C.ph === 'loose' ? 0.7 : 1, q.st === 'dive' ? 1.4 : 1.25);
    const H = this.smash && B && B.atk === this.smash ? this.smash : null;
    if (H && H.ghosts) for (const q of H.ghosts) if (q.st !== 'gone') add(q, 1, q.st === 'charge' ? 1.6 : 1.4);
    if (this.decayed && this.shown > 0 && !(C && C.ph !== 'end') && !(H && H.ghosts)) {        // the lost files orbiting his head (they fly free when he dies)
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
    if (this.topG) this.drawSmash(H);
    this.drawTape();
    this.drawNest();
    if (!C || !this.topG) return;
    const T = this.topG, GL = this.glowG;
    if (C.ph === 'ring') {                                                  // the ring's path, the gap's edges bright
      T.lineStyle(1, 0xff2020, 0.35); T.strokeCircle(C.cx, C.cy, C.r || CHOIR.ring.r0);
      for (const e of [C.gapA + CHOIR.ring.gap / 2, C.gapA - CHOIR.ring.gap / 2]) { GL.lineStyle(3, 0xffffff, 0.5 + 0.4 * Math.sin(t * 0.4)); GL.lineBetween(C.cx + Math.cos(e) * (C.r - 18), C.cy + Math.sin(e) * (C.r - 18), C.cx + Math.cos(e) * (C.r + 18), C.cy + Math.sin(e) * (C.r + 18)); }
      const g = C.gapA; GL.fillStyle(0xff2020, 0.12); GL.slice(C.cx, C.cy, C.r + 20, g - CHOIR.ring.gap / 2, g + CHOIR.ring.gap / 2, false); GL.fillPath();
    }
    for (const q of C.souls) if (q.st === 'aim') { T.lineStyle(1 + q.k * 2, 0xff2020, 0.4 + 0.5 * q.k); T.lineBetween(q.x, q.y, q.tx, q.ty); T.strokeCircle(q.tx, q.ty, 16 - q.k * 8); }
    if (C.ph === 'scream') {
      const w = C.t - C.w0, warn = this.sp(CHOIR.scream.warn);
      for (const [x1, x2] of C.lanes) {
        if (w < warn) { const k = w / warn; T.fillStyle(0x8a0010, 0.12 + 0.18 * k + 0.08 * (Math.floor(t / 4) % 2)); T.fillRect(x1, -8, x2 - x1, 12); T.fillStyle(0x8a0010, 0.06 + 0.1 * k); T.fillRect(x1, -430, x2 - x1, 422); for (let i = 0; i < 5; i++) { GL.fillStyle(0xff2020, 0.6); GL.fillRect(x1 + ((i * 37 + t * 2) % (x2 - x1)), -8 - ((t * 3 + i * 40) % 120), 3, 3); } }
        else { const k = 1 - (w - warn) / (CHOIR.scream.live + 10); GL.fillStyle(0xff2020, 0.55 * k); GL.fillRect(x1, -430, x2 - x1, 436); GL.fillStyle(0xffffff, 0.5 * k); GL.fillRect((x1 + x2) / 2 - 6, -430, 12, 436); }
      }
    }
  }
  // ------------------------------------------------------------------ THE HEAD SMASH
  /** THE HEAD SMASH: he throws his head back, then smashes his own screen - fists into its sides, face first - three
   *  times, shockwaves off the board every time; the glass cracks wider and bleeds; then ghosts burst out of the cracks,
   *  hang in the air shrieking, and charge at you two at a time (starts it) */
  start_smash(match, a) {
    a.ph = 'wind'; a.k = 0; a.t0 = 0; this.smash = a; this.crackK = 0; this.setFace('dk_rage', 99999);
    if (this.say && !this.smashSaid) { this.smashSaid = true; this.say('GET. OUT. OF. MY. HEAD.', 30); }
  }
  /** Poses him on a frame of one of his animations by hand (the smash is faster than the renders' own timing). */
  poseAt(name, k) { const n = WF_LEN(this, name); this.an = { name, f: Math.max(0, Math.min(n - 1, Math.round(k * (n - 1)))), tick: 0, hold: true, rev: false }; }
  /** One frame of THE HEAD SMASH: returns true when it's over. */
  atk_smash(match, a, out) {
    const t = a.t - a.t0, s = this.screenAt();
    if (a.ph === 'wind') {                                                  // head thrown back, fists drawn back by his screen
      this.poseAt('roar', t / this.sp(SMASH.wind));
      for (const h of this.hands) this.aimHand(h, s.x + h.s * 120, s.y - 30, Math.atan2(0, -h.s), 'fist', 0.25);
      if (t === 1) sfx('servo', 0.8, 0.5);
      if (t >= this.sp(SMASH.wind)) { a.ph = 'slam'; a.t0 = a.t; sfx('whoosh', 0.9, 0.6); }
      return false;
    }
    if (a.ph === 'slam') {                                                  // face first, fists into the sides of the screen
      this.poseAt('lean', t / SMASH.slam);
      for (const h of this.hands) this.aimHand(h, s.x + h.s * 54, s.y, Math.atan2(0, -h.s), 'fist', 0.6);
      if (t >= SMASH.slam) {
        a.k++; this.crackK = a.k; a.ph = 'rest'; a.t0 = a.t;
        sfx('bighit', 1, 0.5); sfx('glass', 1, 0.7 - a.k * 0.08); sfx('clang', 0.7, 0.5); match.shake(12 + a.k * 3, 14); this.flash(0xffffff, 0.25 + a.k * 0.1);
        this.setFace('dk_hurt', SMASH.rest + 6); this.glitchK = 1;
        for (let i = 0; i < 26; i++) { const q = Math.random() * Math.PI * 2, v = 1 + Math.random() * 5; this.pix.push({ x: s.x, y: s.y, vx: Math.cos(q) * v, vy: Math.sin(q) * v - 1.5, g: 0.2, life: 50 + Math.random() * 30, s: 2 + Math.random() * 3, c: [0x9a0612, 0xdc1824, 0xff7a6a, 0xff2a2a][i % 4] }); }
        const x = Math.max(-this.half + 20, Math.min(this.half - 20, s.x));
        this.impact(match, x, 0);
        for (const d of [-1, 1]) this.waves.push({ x, dir: d, id: this.nid('sw'), v: SMASH.waveV });
      }
      return false;
    }
    if (a.ph === 'rest') {
      if (t === 6) this.glitchK = 0;
      if (t >= this.sp(SMASH.rest)) {
        if (a.k < SMASH.n) { a.ph = 'wind'; a.t0 = a.t; this.setFace('dk_rage', 99999); }
        else {                                                              // the ghosts burst out of the cracks
          const T = this.boss ? this.boss.cfg.tier : 0, n = SMASH.ghosts[Math.max(0, Math.min(2, T))];
          a.ghosts = Array.from({ length: n }, (_, i) => { const q = -Math.PI * (0.1 + 0.8 * i / Math.max(1, n - 1)); return { i, kind: i % 4, x: s.x, y: s.y, vx: Math.cos(q) * 9, vy: Math.sin(q) * 9, hx: -250 + 500 * i / Math.max(1, n - 1), hy: -250 - 40 * Math.sin(i / Math.max(1, n - 1) * Math.PI), st: 'hover', trail: [] }; });
          a.ph = 'hover'; a.t0 = a.t; this.play('roar', { hold: true }); this.setFace('dk_scream', 99999); this.flash(0xff2020, 0.4);
          sfx('roar', 1, 0.4); sfx('glitch', 1, 0.5); sfx('bighit', 0.8, 0.4); match.shake(16, 22);
          for (const h of this.hands) this.freeHand(h);
        }
      }
      return false;
    }
    if (a.ph === 'hover' || a.ph === 'charge') {
      for (const q of a.ghosts) {
        if (q.st === 'hover') { q.x = lerp(q.x + q.vx, q.hx + Math.sin(this.t * 0.07 + q.i) * 8, 0.08); q.y = lerp(q.y + q.vy, q.hy + Math.cos(this.t * 0.09 + q.i) * 8, 0.08); q.vx *= 0.9; q.vy *= 0.9; continue; }
        if (q.st === 'aim') {
          if (q.f && q.f.alive) { q.tx = q.f.x; q.ty = q.f.y - 26; }
          q.k = (a.t - q.t0) / this.sp(SMASH.aim); q.x += Math.sin(this.t * 0.9 + q.i) * 1.5;   // (shaking with rage before it goes)
          if (q.k >= 1) { const dx = q.tx - q.x, dy = q.ty - q.y, d = Math.hypot(dx, dy) || 1; q.vx = dx / d * SMASH.v; q.vy = dy / d * SMASH.v; q.st = 'charge'; q.id = this.nid('sg'); sfx('whoosh', 0.8, 1.1); }
          continue;
        }
        if (q.st === 'charge') {
          q.x += q.vx; q.y += q.vy;
          out.push(this.bhit(q.id, q.x - 15, q.y - 16, q.x + 15, q.y + 16, ...SMASH.hit, { dirX: Math.sign(q.vx) || 1 }));
          if (Math.abs(q.x) > 720 || q.y > 240 || q.y < -760) q.st = 'gone';
        }
      }
      if (a.ph === 'hover' && t >= this.sp(SMASH.hover)) { a.ph = 'charge'; a.t0 = a.t; a.next = 0; this.setFace('dk_laugh', 99999); sfx('laugh', 0.8, 0.45); }
      if (a.ph === 'charge' && t >= a.next) {
        for (let k = 0; k < SMASH.pair; k++) { const q = a.ghosts.find((o) => o.st === 'hover'); if (q) { q.st = 'aim'; q.t0 = a.t; q.f = this.victim(match); q.tx = q.f ? q.f.x : 0; q.ty = q.f ? q.f.y - 26 : -30; sfx('buzz', 0.3, 1.6); } }
        a.next = t + this.sp(SMASH.every);
      }
      if (a.ph === 'charge' && a.ghosts.every((o) => o.st === 'gone')) { a.ph = 'end'; a.t0 = a.t; this.play('roar', { rev: true }); }
      return false;
    }
    if (t > 40) { this.smash = null; this.crackK = 0; this.setFace(this.restFace(), 1); return true; }
    return false;
  }
  /** THE HEAD SMASH's pictures: the cracks spreading over his screen (more each smash, bleeding), the ghosts' aim lines. */
  drawSmash(H) {
    const T = this.topG, GL = this.glowG;
    if (this.crackK > 0 && this.shown > 0.3) {
      const [p0, p1, p2, p3] = this.screenAt().pts, P = (u, v) => ({ x: lerp(lerp(p0.x, p1.x, u), lerp(p3.x, p2.x, u), v), y: lerp(lerp(p0.y, p1.y, u), lerp(p3.y, p2.y, u), v) });
      let seed = 7; const rnd = () => { seed = (seed * 16807) % 2147483647; return seed / 2147483647; };
      for (let c = 0; c < this.crackK * 5; c++) {
        let u = 0.5 + (rnd() - 0.5) * 0.2, v = 0.45 + (rnd() - 0.5) * 0.2; const ang = rnd() * Math.PI * 2, pts = [P(u, v)];
        for (let k = 0; k < 5; k++) { u = Math.max(0, Math.min(1, u + Math.cos(ang + (rnd() - 0.5)) * 0.12)); v = Math.max(0, Math.min(1, v + Math.sin(ang + (rnd() - 0.5)) * 0.12)); pts.push(P(u, v)); }
        T.lineStyle(2, 0x0b0306, 0.9); T.strokePoints(pts); T.lineStyle(1, c % 3 ? 0xff7a6a : 0xdc1824, 0.95); T.strokePoints(pts);
      }
    }
    if (!H || !H.ghosts) return;
    for (const q of H.ghosts) if (q.st === 'aim') { T.lineStyle(1 + q.k * 2, 0xdc1824, 0.4 + 0.5 * q.k); T.lineBetween(q.x, q.y, q.tx, q.ty); GL.lineStyle(2, 0xff2020, 0.6 * q.k); GL.strokeCircle(q.tx, q.ty, 18 - q.k * 9); }
  }

  // ------------------------------------------------------------------ THE DRAGON NEST
  /** THE DRAGON NEST: his screen empties, his loose bleeding eye bounces round inside it (faster every bounce), and
   *  every time it hits an edge a malware dragon tears out of the screen there - a long red and black serpent with a
   *  label in Japanese - coils out, hunts you, locks on and strikes straight through (starts it) */
  start_dragons(match, a) {
    const T = this.boss ? this.boss.cfg.tier : 0;
    a.ph = 'bounce'; a.t0 = 0; a.want = DRAGON.n[Math.max(0, Math.min(2, T))]; a.made = 0; a.list = [];
    a.u = 0.5; a.v = 0.5; const q = Math.random() * Math.PI * 2; a.du = Math.cos(q) * DRAGON.eye; a.dv = Math.sin(q) * DRAGON.eye * 0.8 || 0.015;
    this.nest = a; this.setFace('dk_void', 99999); this.glitchK = 0.6; sfx('glitch', 1, 0.5); sfx('buzz', 0.6, 0.6); this.flash(0xff2020, 0.2);
    if (this.say && !this.nestSaid) { this.nestSaid = true; this.say('C:\\NEST\\ - RELEASING ALL.', 30); }
  }
  /** A point on his screen (u, v 0..1 from its top-left), in the world. */
  onScreen(u, v) { const [p0, p1, p2, p3] = this.screenAt().pts; return { x: lerp(lerp(p0.x, p1.x, u), lerp(p3.x, p2.x, u), v), y: lerp(lerp(p0.y, p1.y, u), lerp(p3.y, p2.y, u), v) }; }
  /** One frame of THE DRAGON NEST: returns true when it's over. */
  atk_dragons(match, a, out) {
    const t = a.t - a.t0, M = 0.16;
    if (t === 8) this.glitchK = 0;
    if (a.ph === 'bounce') {                                                // the eye bounces round the empty screen
      a.u += a.du; a.v += a.dv; let hit = null;
      if (a.u < M || a.u > 1 - M) { a.du = -a.du; a.u = Math.max(M, Math.min(1 - M, a.u)); hit = { u: a.u < 0.5 ? 0 : 1, v: a.v }; }
      if (a.v < M || a.v > 1 - M) { a.dv = -a.dv; a.v = Math.max(M, Math.min(1 - M, a.v)); hit = { u: a.u, v: a.v < 0.5 ? 0 : 1 }; }
      if (hit && t > 10) {
        sfx('clang', 0.4, 1.6); sfx('glitch', 0.5, 1.4);
        const k = 1 + DRAGON.eyeUp / DRAGON.eye * 8; a.du *= k; a.dv *= k;
        if (a.made < a.want) this.summonDragon(match, a, this.onScreen(hit.u, hit.v), this.screenAt());
      }
      if (a.made >= a.want) { a.ph = 'fly'; a.t0 = a.t; }
    } else if (a.ph === 'fly') { a.u = lerp(a.u, 0.5, 0.05); a.v = lerp(a.v, 0.5, 0.05); }
    for (const D of a.list) this.stepDragon(match, D, out);
    a.list = a.list.filter((D) => D.st !== 'gone');
    if (a.ph === 'fly' && !a.list.length) { a.ph = 'end'; a.t0 = a.t; this.setFace('dk_laugh', 50); sfx('laugh', 0.7, 0.5); }
    if (a.ph === 'end' && t > 30) { this.nest = null; this.setFace(this.restFace(), 1); return true; }
    return false;
  }
  /** A malware dragon tears out of his screen at `p` (heading out from its middle `c`), with a label and a red burst. */
  summonDragon(match, a, p, c) {
    const h = Math.atan2(p.y - c.y, p.x - c.x), D = { x: p.x, y: p.y, h, st: 'out', t: 0, path: [], id: this.nid('drg'), name: DRAGON.names[Math.floor(Math.random() * DRAGON.names.length)], wig: Math.random() * 6, f: this.victim(match) };
    for (let i = 0; i < DRAGON.segs * DRAGON.gap + 2; i++) D.path.push({ x: p.x, y: p.y });
    a.list.push(D); a.made++;
    this.flash(0xff2020, 0.12);
    for (let i = 0; i < 14; i++) { const q = Math.random() * Math.PI * 2; this.pix.push({ x: p.x, y: p.y, vx: Math.cos(q) * 3, vy: Math.sin(q) * 3, life: 30, s: 3, c: i % 2 ? 0xff2020 : 0x0a0000 }); }
    sfx('roar', 0.6, 1.3 + Math.random() * 0.3); sfx('whoosh', 0.8, 0.9); match.shake(5, 6);
  }
  /** One frame of a dragon: out of the screen weaving, hunting you (it can only turn so fast), locking on, striking
   *  straight through; its body follows the head's path; the head and every other segment hurt. */
  stepDragon(match, D, out) {
    D.t++;
    if (D.st === 'out') { D.h += Math.sin(D.t * 0.18 + D.wig) * 0.08; D.v = 4.5; if (D.t >= DRAGON.out) { D.st = 'hunt'; D.t = 0; } }
    else if (D.st === 'hunt' || D.st === 'aim') {
      if (!D.f || !D.f.alive) D.f = this.victim(match);
      const tx = D.f ? D.f.x : 0, ty = D.f ? D.f.y - 24 : -40, want = Math.atan2(ty - D.y, tx - D.x);
      let dh = want - D.h; dh = Math.atan2(Math.sin(dh), Math.cos(dh));
      D.h += Math.max(-DRAGON.turn, Math.min(DRAGON.turn, dh)) + (D.st === 'hunt' ? Math.sin(D.t * 0.15 + D.wig) * 0.05 : 0);
      D.v = D.st === 'aim' ? 2 : DRAGON.v;
      if (D.st === 'hunt' && D.t >= this.sp(DRAGON.hunt)) { D.st = 'aim'; D.t = 0; D.tx = tx; D.ty = ty; sfx('buzz', 0.5, 1.3); }
      if (D.st === 'aim') { D.tx = tx; D.ty = ty; if (D.t >= this.sp(DRAGON.aim)) { D.st = 'strike'; D.h = want; D.t = 0; sfx('roar', 0.8, 1.1); sfx('whoosh', 1, 0.7); } }
    } else if (D.st === 'strike') D.v = DRAGON.strike;
    else if (D.st === 'leave') D.v = DRAGON.strike;
    D.x += Math.cos(D.h) * D.v; D.y += Math.sin(D.h) * D.v;
    D.path.unshift({ x: D.x, y: D.y }); D.path.length = DRAGON.segs * DRAGON.gap + 2;
    if (D.st === 'strike' && (Math.abs(D.x) > 760 || D.y > 300 || D.y < -820)) D.st = 'leave';
    if (D.st === 'leave') { const tail = D.path[D.path.length - 1]; if (Math.abs(tail.x) > 760 || tail.y > 300 || tail.y < -820) { D.st = 'gone'; return; } }
    if (out) {
      out.push(this.bhit(D.id, D.x - 18, D.y - 14, D.x + 18, D.y + 14, ...DRAGON.hit, { dirX: Math.sign(Math.cos(D.h)) || 1 }));
      for (let k = 2; k <= DRAGON.segs; k += 2) { const P = D.path[k * DRAGON.gap]; out.push(this.bhit(D.id, P.x - 10, P.y - 10, P.x + 10, P.y + 10, ...DRAGON.hit)); }
    }
  }
  /** THE DRAGON NEST's pictures: the loose eye on his emptied screen (and the red smear it leaves), every dragon (tail,
   *  segments, head - jaw snapping), their labels in Japanese, and the red aim line when one locks on. */
  drawNest() {
    const sc = this.scene, a = this.nest && this.boss && this.boss.atk === this.nest ? this.nest : null;
    if (!this.eyeIm) { this.eyeIm = sc.add.image(0, 0, 'ww_eye').setVisible(false); if (sc.addWorld) sc.addWorld(this.eyeIm); }
    const imgs = [], labels = [];
    if (a && this.shown > 0.3) {
      const S = this.screenAt(), [p0, p1] = S.pts, w = Math.hypot(p1.x - p0.x, p1.y - p0.y), e = this.onScreen(a.u, a.v);
      this.eyeIm.setVisible(true).setPosition(e.x, e.y).setRotation(Math.atan2(p1.y - p0.y, p1.x - p0.x)).setScale(w * DRAGON.eyeK / 28);
      a.trail = a.trail || []; a.trail.unshift(e); if (a.trail.length > 10) a.trail.pop();
      if (this.topG) for (let i = 1; i < a.trail.length; i++) { this.topG.lineStyle(4 - i * 0.3, 0x9a0612, 0.6 - i * 0.05); this.topG.lineBetween(a.trail[i - 1].x, a.trail[i - 1].y, a.trail[i].x, a.trail[i].y); }
    } else this.eyeIm.setVisible(false);
    for (const D of a ? a.list : []) {
      for (let k = DRAGON.segs; k >= 1; k--) {
        const P = D.path[k * DRAGON.gap], Q = D.path[k * DRAGON.gap - 2] || P, sz = 1.7 - k / DRAGON.segs * 0.8;
        imgs.push({ x: P.x, y: P.y, r: Math.atan2(Q.y - P.y, Q.x - P.x), fr: k === DRAGON.segs ? 3 : 2, s: sz });
      }
      imgs.push({ x: D.x, y: D.y, r: D.h, fr: D.st === 'strike' || (D.t >> 3) % 2 ? 1 : 0, s: 1.8, flip: Math.cos(D.h) < 0 });
      labels.push({ x: D.x, y: D.y - 34, text: D.name });
      if (D.st === 'aim' && this.topG) { this.topG.lineStyle(2, 0xff2020, 0.5 + 0.4 * (Math.floor(this.t / 3) % 2)); this.topG.lineBetween(D.x, D.y, D.tx, D.ty); this.topG.strokeCircle(D.tx, D.ty, 14); }
    }
    this.dragonPool = this.dragonPool || [];
    while (this.dragonPool.length < imgs.length) { const im = sc.add.image(0, 0, 'ww_dragon', 0); if (sc.addWorld) sc.addWorld(im); this.dragonPool.push(im); }
    this.dragonPool.forEach((im, i) => { const I = imgs[i]; if (!I) { im.setVisible(false); return; } im.setVisible(true).setPosition(I.x, I.y).setFrame(I.fr).setRotation(I.r).setScale(I.s, I.flip ? -I.s : I.s); });
    this.dragonTags = this.dragonTags || [];
    while (this.dragonTags.length < labels.length) { const tx = sc.add.text(0, 0, '', { fontFamily: JP_FONT, fontSize: '11px', color: '#ff3030', stroke: '#000000', strokeThickness: 3 }).setOrigin(0.5); if (sc.addWorld) sc.addWorld(tx); this.dragonTags.push(tx); }
    this.dragonTags.forEach((tx, i) => { const L = labels[i]; if (!L) { tx.setVisible(false); return; } tx.setVisible(true).setText(L.text).setPosition(L.x + (Math.random() < 0.08 ? (Math.random() - 0.5) * 8 : 0), L.y); });
  }

  /** Drops the choir's files (a cutscene, his death). */
  clearDecay() { this.nest = null; this.smash = null; this.crackK = 0; this.choir = null; if (!this.cut || this.cut.kind !== 'decay') this.souls = []; }
}

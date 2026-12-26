// SECTOR ZERO - WIPERWARE, THE LAST PROCESS: the final boss (boss XI, src/data/bosses.js). The inside of a dying
// computer hanging in a red void: a giant motherboard for a floor (its front edge a row of gold card contacts), two
// RAM sticks for ledges; server towers, thorny red cables and error pop-ups behind.
// HIM: a PS1 render (tools/sprites/wiperware_boss.py; frames in wiperwareFrames.js) standing behind the board - a
// beige all-in-one computer for a head with two red spikes and a cracked screen that shows his FACE (seven pictures,
// laid over the render where the frame says the screen is), a PC-tower chest with red fans and ribs, a human heart
// beating inside it, a long pixel cape, and NO HANDS: his clawed robot hands fly on cables out of his wrist sockets
// (`hands`, drawn here, the cables too), and the WEB ORB floats by his shoulder.
// THREE PHASES (`ph`): THREAT (the ribs shield his heart - hit his SCREEN; DOUBLE CLICK leaves him leaning in), then at
// `PHASE.format` the cutscene FORMAT C: (wiperwareCinema.js) - he deletes the RAM sticks and tears his ribs away: his
// HEART is open; then at `PHASE.wipe` FULL SYSTEM WIPE - a bar counts to 100% (`wipe`), the board crumbles from the
// edges, and if it gets there everything is deleted: the fight is lost.
// Cinema, his death and the dialogue pop-ups are in wiperwareCinema.js (copied onto the class at the bottom).
import { FONT, VIEW_W } from '../config.js';
import { settings } from '../settings.js';
import { sfx } from '../audio/sfx.js';
import { BossArena } from './bossBase.js';
import { HazardCycle } from './hazardCycle.js';
import { setPlatforms } from './mythKit.js';
import { WIPER_FRAMES as WF } from './wiperwareFrames.js';
import { WiperCinema } from './wiperwareCinema.js';
import { VOICE_MOUTH, VOICE_RATE } from './wiperwareVoice.js';
import { WiperVirus } from './wiperwareVirus.js';
import { WiperToxic } from './wiperwareToxic.js';
import { WiperDecay, DECAY } from './wiperwareDecay.js';
import { WiperKill, KILL_LINES } from './wiperwareKill.js';
import { WiperOrigin } from './wiperwareOrigin.js';
import { WiperInfect } from './wiperwareInfect.js';
import { WiperTV, TV_PATTERN } from './wiperwareTV.js';
import { WiperTVFx } from './wiperwareTVFx.js';
import { WiperTVHeart } from './wiperwareTVHeart.js';
import { WiperTVStory } from './wiperwareTVStory.js';
import { WiperTVMem } from './wiperwareTVMem.js';
import { WiperWare } from './wiperwareWare.js';
import { WiperOrb } from './wiperwareOrb.js';

const DIR = 'assets/stages/wiperware/';
// every render is shown at 2x (one render pixel = 2 world px)
const SC = 2;
// where his centre (the render's middle) stands - his hips end up just behind the board; game frames per animation frame
const BODY = { y: -66, tick: 5 };
// his hands: size, how quickly they ease to where they're sent, where they hover at rest (x either side, y)
const HANDS = { sc: 1.45, ease: 0.16, rest: [262, -100] };
// his arms: how long each segment is before it telescopes (px), how quickly the elbow eases to where it should be, how far
// up his body's arm stub (from the hidden wrist socket) the shoulder joint sits
const ARM = { len: 108, ease: 0.35, root: 64 };
// the web orb: where it floats, its size
const ORB = { home: [150, -262], sc: 1.6 };
// damage multipliers: his screen (more while he leans in or is dazed), his heart by phase (0 = the ribs: a clang), his hands
const HURT = { screen: 1.2, lean: 1.6, heart: [0, 1.6, 2.1, 2.0], hand: 0.5, dazed: 1.5 };
// the phases: FORMAT C: at this much health, FULL SYSTEM WIPE at this
export const PHASE = { format: 0.65, wipe: 0.3 };
// FULL SYSTEM WIPE: seconds on each difficulty; when the board's ends break off ([progress, half-width left])
export const WIPE = { secs: [95, 85, 75], crumble: [[0.4, 222], [0.7, 168]] };
// his faces (the order of faces.png)
export const FACE = { blank: 0, skull: 1, smug: 2, furious: 3, laughing: 4, scanning: 5, corrupted: 6, talk0: 7, talk1: 8, talk2: 9, fear: 10, flatline: 11, snob: 12, snob1: 13, snob2: 14, roll0: 15, roll1: 16, roll2: 17, roll3: 18, bored1: 19, bored2: 20,
  dk_idle: 21, dk_rage: 22, dk_laugh: 23, dk_talk0: 24, dk_talk1: 25, dk_talk2: 26, dk_scream: 27, dk_hurt: 28, dk_boot: 29, dk_fear: 30, dk_void: 31, dk_smile: 32, dk_watch: 33, dk_sub: 34,
  kl_lock: 35, kl_talk0: 36, kl_talk1: 37, kl_talk2: 38, kl_grin: 39, kl_smash: 40,
  buf0: 41, buf1: 42, buf2: 43, buf3: 44, buf4: 45, buf5: 46, lol0: 47, lol1: 48, lol2: 49, lol3: 50, heat0: 51, heat1: 52, heat2: 53, heat3: 54, heat4: 55, heat5: 56 };   // (the animated faces BUFFERING / LOL / OVERHEAT - their frames cycled by faceRaw: FACE_ANIM)
// his animated faces: setFace(name) with one of these plays [frame name prefix, frames, game frames per frame] on a loop
const FACE_ANIM = { buffer: ['buf', 6, 5], lol: ['lol', 4, 6], heat: ['heat', 6, 4] };
// OVERHEAT: this many hits on him within `win` frames makes him boil for `hold` frames
const HEAT = { hits: 4, win: 150, hold: 120 };   // (THE FINAL KILL - wiperwareKill.js)
// the attacks' tunables ([dmg, [angle, base, growth]] = a hit)
const SWIPE = { warn: 52, v: 15, hit: [12, [40, 6, 0.9]] };
const CLICK = { track: 64, drop: 16, stuck: 70, hit: [14, [80, 6.4, 0.9]], wave: [7, [60, 4.5, 0.5]], waveV: 6 };
const PING = { volleys: 3, aim: 34, links: 6, v: 7, every: 40, hit: [6, [50, 4, 0.5]] };
const POPS = { n: 6, warn: 44, v: 8.5, life: 260, w: 76, h: 34, hit: [9, [80, 5, 0.6]] };
const SCAN = { warn: 50, live: 22, hit: [11, [60, 5.5, 0.7]] };
const DEL = { fill: 110, gone: 260, w: 150, hit: [10, [270, 4, 0.4]] };
const WEB = { n: 3, r: 56, life: 330, tick: 30, hit: [3, [90, 2, 0]], zap: [9, [70, 5, 0.6]] };
const PULSE = { beats: 3, every: 46, v: 4.6, gap: 1.0, hit: [8, [50, 5, 0.6]] };
const DIVE = { aim: 40, v: 17, stick: 34, hit: [15, [60, 6.4, 1.0]] };
const STORM = { waves: 3, warn: 46, v: 9, gap: 74, hit: [7, [40, 4.5, 0.5]] };
const FORMAT = { warn: 74, live: 44, hit: [22, [80, 7.2, 1.1]] };
// the attacks by phase
const PATTERN = {
  1: ['swipe', 'click', 'ping', 'popups', 'scan', 'install', 'glitch', 'nf', 'trace'],   // (404 NOT FOUND / TRACEROUTE / MESH NETWORK: the orb's own - wiperwareOrb.js)
  2: ['swipe', 'click', 'ping', 'popups', 'delete', 'web', 'pulse', 'dive', 'install', 'ransom', 'gift', 'glitch', 'toxic', 'ware', 'trace', 'mesh'],   // (WIPERWARE.EXE: his microgames - wiperwareWare.js)
  3: ['click', 'ping', 'delete', 'web', 'pulse', 'dive', 'storm', 'format', 'swipe', 'install', 'ransom', 'gift', 'glitch', 'toxic', 'toxic', 'ware', 'nf', 'mesh'],   // (TOXIC CHAT twice: his signature)
  4: ['choir', 'choir', 'smash', 'smash', 'dragons', 'dragons', 'dive', 'pulse', 'storm', 'format', 'ping', 'click', 'swipe', 'delete', 'glitch', 'toxic', 'install', 'nf', 'mesh'],   // DECAY MODE (wiperwareDecay.js): THE HOLLOW CHOIR is his signature now
};
// the longest pause between attacks by phase (x110 frames), divided by the difficulty's speed
const WAIT = { 1: 1, 2: 0.8, 3: 0.6, 4: 0.5 };
// his WIN SCREEN's lines (WiperLossScene), Mason's clips assets/audio/wiperware/<name>.ogg - add new ones here (and rerun
// tools/audio/wiperware_voice.py for his mouth)
export const WIN_LINES = ['win_1338', 'win_1339', 'win_ultra'];
// Mason's clips for him (assets/audio/wiperware/): `gap` = the least frames between two of a kind (MISTAKE 5.4 s, BORED 2.9 s)
const VOICE = { gap: { mistake: 600, bored: 1200 } };
// BORED (his eye roll): how many of your hits in a row from the SAME attack set it off; the eye roll's length (s) at the
// start of the clip, and how long his face distorts back after (frames)
const BORED = { hits: 3, roll: 0.8, distort: 28 };

const lerp = (a, b, k) => a + (b - a) * k;

/** Queues every picture of the fight (MatchScene.preload, for his boss fight or his arena in VS). */
export function queueWiper(scene) {
  const L = (key, file) => { if (!scene.textures.exists(key)) scene.load.image(key, DIR + file); };
  const S = (key, file, w, h) => { if (!scene.textures.exists(key)) scene.load.spritesheet(key, DIR + file, { frameWidth: w, frameHeight: h }); };
  for (const k of ['ribs', 'open', 'sit', 'topple', 'decay', 'wipe']) S('ww_body_' + k, 'body_' + k + '.png', WF['body_' + k].cell[0], WF['body_' + k].cell[1]);   // (sit: his win screen, WiperLossScene)
  for (const k of ['open', 'fist', 'claw']) L('ww_hand_' + k, 'hand_' + k + '.png');
  S('ww_orb', 'orb.png', WF.orb.size[0], WF.orb.size[1]);
  S('ww_faces', 'faces.png', 64, 64);
  for (const k of ['heart', 'board', 'ram', 'bg', 'throne', 'bg_decay', 'bg_format', 'bg_wipe']) L('ww_' + k, k + '.png');   // (throne: his win screen; bg_decay: DECAY MODE)
  S('ww_spirits', 'spirits.png', WF.spirits.size, WF.spirits.size);                                   // (DECAY MODE's lost files)
  S('ww_dragon', 'dragon.png', WF.dragons.frame[0], WF.dragons.frame[1]); L('ww_eye', 'eye.png');      // (THE DRAGON NEST)
  for (const k of ['mistake', 'death', 'bored', 'wipe', ...WIN_LINES, ...KILL_LINES]) if (!scene.cache.audio.exists('wwv_' + k)) scene.load.audio('wwv_' + k, ['assets/audio/wiperware/' + k + '.ogg', 'assets/audio/wiperware/' + k + '.mp3']);   // (Mason's clips for him)
}

/** SECTOR ZERO and WIPERWARE (the fight; the cinema is in wiperwareCinema.js). */
export class WiperwareBossStage extends BossArena {
  constructor(scene) {
    super();
    this.scene = scene;
    this.half = 280;                                                     // the board's half-width (it crumbles in THE WIPE)
    this.floorObj = [{ x1: -280, x2: 280, y: 0, solid: true, bottom: 40 }];
    this.ram = [{ x1: -225, x2: -105, y: -95, solid: false }, { x1: 105, x2: 225, y: -95, solid: false }];
    this.ramOn = true; this.temps = [];
    this.platforms = [...this.floorObj, ...this.ram];
    this.spawns = [{ x: -150, y: 0 }, { x: 150, y: 0 }, { x: -60, y: 0 }, { x: 60, y: 0 }];
    this.hazardsOn = true;
    this.music = 'bgm_boss_wiperware';
    this.rageAt = PHASE.format; this.bodyW = 260; this.bodyH = 300; this.sparkColor = 0xff3a3a;
    this.cycle = new HazardCycle(this, ['hzpop', 'hzscan'], { color: '#ff4a4a', stroke: '#14040a' });
    this.t = 0; this.ph = 1; this.open = false; this.face = 'skull'; this.faceT = 0; this.faceHold = null;
    this.an = { name: 'idle', f: 0, tick: 0, hold: false, rev: false };
    this.by = BODY.y; this.shown = 1;                                    // (his height - the intro raises him; how much of him is left - his deletion)
    this.beat = 0; this.beatV = 1;                                       // (his heart: its pulse and how fast it beats)
    this.souls = []; this.wins = []; this.waves = []; this.shots = []; this.bands = []; this.dels = []; this.webs = []; this.rings = []; this.pix = []; this.marks = [];
    this.flashK = 0; this.flashC = 0xffffff; this.lean = 0;
    this.hands = [-1, 1].map((s) => ({ s, x: s * 210, y: -30, rot: s < 0 ? 1.9 : 1.2, kind: 'open', tx: null, ty: null, trot: null, k: HANDS.ease, busy: false }));
    this.orb = { x: ORB.home[0], y: ORB.home[1], tx: null, ty: null, k: 0.08, glow: 0 };
  }

  // ------------------------------------------------------------------ building
  /** The void behind (background camera), then in the world: him, his heart and face, the board and ledges, effects, his hands. */
  draw(world, bg) {
    const s = this.scene;
    this.bgIm = s.add.image(0, -120, 'ww_bg').setScale(3.2).setScrollFactor(0.18); bg.push(this.bgIm);
    for (const [k, key] of [['bgF', 'ww_bg_format'], ['bgW', 'ww_bg_wipe']]) if (s.textures.exists(key)) { this[k] = s.add.image(0, -120, key).setScale(3.2).setScrollFactor(0.18).setAlpha(0); bg.push(this[k]); }   // (the void changing with his forms: FORMAT C:, FULL SYSTEM WIPE)
    if (s.textures.exists('ww_bg_decay')) { this.bg2 = s.add.image(0, -120, 'ww_bg_decay').setScale(3.2).setScrollFactor(0.18).setAlpha(0); bg.push(this.bg2); }   // (DECAY MODE's rotted void, faded in)
    this.voidG = s.add.graphics().setScrollFactor(0.18); bg.push(this.voidG);          // (drifting red voxels, the wipe's glow)
    this.backG = s.add.graphics(); world.push(this.backG);                              // (behind him: the format beam's charge, the wipe's sky)
    const B = WF.body_ribs;
    this.body = s.add.image(0, this.by, 'ww_body_ribs', 0).setScale(SC).setOrigin((B.origin[0] - B.off[0]) / B.cell[0], (B.origin[1] - B.off[1]) / B.cell[1]); world.push(this.body);
    this.heartIm = s.add.image(0, 0, 'ww_heart').setScale(1.25); world.push(this.heartIm);
    this.ribG = s.add.graphics(); world.push(this.ribG);                                // (the ribs over his heart while they're there)
    this.faceIm = s.add.image(0, 0, 'ww_faces', FACE.skull); world.push(this.faceIm);
    this.boardIm = s.add.image(0, 0, 'ww_board').setOrigin(0).setScale(SC); world.push(this.boardIm);
    const st = WF.stage, place = (im, P, x, y) => im.setPosition(x - P.ax * SC, y - P.ay * SC).setOrigin(0).setScale(SC);
    place(this.boardIm, st.board, 0, 0);
    this.ramIm = [-1, 1].map((sd) => { const im = s.add.image(0, 0, 'ww_ram').setFlipX(sd < 0); place(im, st.ram, sd * 165, -95); world.push(im); return im; });
    this.cableG = s.add.graphics(); world.push(this.cableG);                          // (his arms: in front of the board like his hands, so they read as arms reaching out, not poles out of the floor)
    this.midG = s.add.graphics(); world.push(this.midG);                                // (on the board: marks, deleted sectors, webs, windows)
    this.handIm = this.hands.map((h) => { const im = s.add.image(h.x, h.y, 'ww_hand_open').setOrigin(0.5, 0.9).setScale(HANDS.sc).setFlipX(h.s < 0); world.push(im); return im; });
    this.orbIm = s.add.image(this.orb.x, this.orb.y, 'ww_orb', 0).setScale(ORB.sc).setVisible(false); world.push(this.orbIm);   // (the old 8-frame orb, kept for nothing but safety)
    this.orbMakeWorld(s, world);                                                       // (THE BUFFERING EYE, drawn every frame - wiperwareOrb.js)
    this.tvMakeBg(s, world);                                                           // (THE POP-UP HEART's dream background - wiperwareTVFx.js)
    this.tvG = s.add.graphics().setVisible(false); world.push(this.tvG);
    this.tvMakeHeart(s, world);
    this.wareMakeWorld(s, world);                                                      // (WIPERWARE.EXE's arena inside his screen - wiperwareWare.js)                                                        // (the heart's body, its glitch ghosts, its windows' layer - wiperwareTVHeart.js)                 // (THE POP-UP HEART's world inside his screen, over all of him - wiperwareTV.js)
    this.cycle.makeBanner(s);
    this.renderHim();
  }

  /** The layers in front of the fighters (made after them): beams, pop-ups, the pixel storm, glow. */
  makeTop(match) {
    if (this.topG) return;
    this.topG = match.add.graphics(); this.glowG = match.add.graphics().setBlendMode(Phaser.BlendModes.ADD);
    match.addWorld(this.topG, this.glowG);
    this.labels = [];
  }

  /** The fight starts (bossBase.startBoss): the top layers and the wipe's bar on the UI layer. */
  makeBoss(match) {
    this.makeTop(match); this.match = match; this.tvMakeBox(match); this.memMake(match);
    this.wipeG = match.add.graphics().setDepth(30);
    this.wipeT = match.add.text(VIEW_W / 2, 56, '', { fontFamily: FONT, fontSize: '7px', color: '#ffffff', stroke: '#14040a', strokeThickness: 3 }).setOrigin(0.5).setDepth(31);
    match.addUI(this.wipeG, this.wipeT);
    this.makeVirusUI(match);
  }

  // ------------------------------------------------------------------ his body
  /** The frame data of the frame showing now. */
  fr() { const B = WF['body_' + this.bodyKey()], L = B.anims[this.an.name]; return B.frames[L[Math.min(this.an.f, L.length - 1)]]; }
  /** A render point (px from his centre) in the world. */
  W(p) { return { x: p[0] * SC, y: this.by + p[1] * SC }; }
  /** Plays one of his animations: idle (a loop), lean / roar / slump (held on their last frame with `hold`; `rev` plays one backwards, back to idle). */
  play(name, { hold = false, rev = false } = {}) {
    const A = WF['body_' + this.bodyKey()].anims; if (!A[name]) name = Object.keys(A)[0];   // (THE TOPPLE's sheet has only its one)
    this.an = { name, f: rev ? A[name].length - 1 : 0, tick: 0, hold, rev };
  }
  /** Moves his animation on a frame. */
  stepAnim() {
    const A = this.an, n = WF['body_' + this.bodyKey()].anims[A.name].length;
    if (++A.tick < BODY.tick) return;
    A.tick = 0;
    if (A.rev) { if (--A.f < 0) this.play('idle'); return; }
    if (A.f < n - 1) A.f++;
    else if (A.name === 'idle') A.f = 0;
    else if (!A.hold) this.play(A.name, { rev: true });
  }
  /** Shows a face for a while (`hold` frames), then his resting face for the phase. */
  setFace(f, hold = 60) { this.face = f; this.faceT = hold; }
  /** The face on his screen this frame: a locked one (his death), the angry TALKING face while one of Mason's clips
   *  plays (its mouth following the clip - wiperwareVoice.js), else his face. */
  faceNow() { return this.dkFace(this.faceRaw()); }
  /** His face before DECAY MODE's mapping (faceNow). */
  faceRaw() {
    if (this.faceLock) return this.faceLock;
    if (this.subT > 0) return this.subFace || 'dk_sub';                   // (a subliminal frame - DECAY MODE's, or THE CREEP's before it)
    if (this.distortT > 0) return 'corrupted';                              // (after the eye roll his face distorts back)
    const v = this.voiceSnd;
    if (v && v.isPlaying) {
      const m = VOICE_MOUTH[v.key.slice(4)], lv = m ? +(m[Math.floor(v.seek * VOICE_RATE)] || 0) : 0;
      if (v.key === 'wwv_bored') return v.seek < BORED.roll ? 'roll' + Math.min(3, Math.floor(v.seek / BORED.roll * 4)) : lv ? 'bored' + lv : 'roll2';   // THE EYE ROLL, then bored talking
      if (m && v.key.startsWith('wwv_kill_')) return 'kl_talk' + lv;   // (THE FINAL KILL's taunts: the grinning mouth)
      if (m) return 'talk' + lv;
    }
    const A = FACE_ANIM[this.face];                                        // (BUFFERING / LOL / OVERHEAT: cycle their frames)
    return A ? A[0] + Math.floor(this.t / A[2]) % A[1] : this.face;
  }
  /** His resting face: the skull; FURIOUS once his chest is open; LAUGHING while the wipe runs; FEAR under 10% health. */
  restFace() { return this.boss && !this.boss.dying && this.boss.hp < this.boss.max * 0.1 ? 'fear' : this.ph === 4 ? 'dk_idle' : this.ph === 3 ? 'laughing' : this.ph === 2 ? 'furious' : 'skull'; }   // (FEAR when he's nearly deleted)
  /** Where his heart is, his screen's centre, his wrist sockets and which way each forearm points. */
  heartAt() { return this.W(this.fr().heart); }
  screenAt() { const S = this.fr().screen.map((p) => this.W(p)); return { x: (S[0].x + S[2].x) / 2, y: (S[0].y + S[2].y) / 2, pts: S }; }
  wrist(s) { const F = this.fr(), w = this.W(s < 0 ? F.wl : F.wr), d = this.W(s < 0 ? F.dl : F.dr); return { x: w.x, y: w.y, a: Math.atan2(d.y - w.y, d.x - w.x) }; }

  /** Everything about him that moves each frame: his animation, heart, face timer, hands and orb easing home. */
  ambient() {
    this.t++; this.stepAnim();
    this.beat += 0.05 * this.beatV * (this.ph >= 3 ? 1.6 : this.ph === 2 ? 1.25 : 1);
    if (this.faceT > 0 && --this.faceT === 0) this.face = this.restFace();
    if (this.distortT > 0 && --this.distortT === 0) this.glitchK = 0;
    this.bleedDrip();
    if (this.flashK > 0) this.flashK = Math.max(0, this.flashK - 0.05);
    for (const h of this.hands) {
      if (!h.busy) {                                                    // resting: hovering over the board's ends, claws up, bobbing
        const bob = Math.sin(this.t * 0.05 + h.s) * 8;
        h.tx = h.s * HANDS.rest[0]; h.ty = HANDS.rest[1] + bob; h.trot = -Math.PI / 2 + h.s * 0.35 + Math.sin(this.t * 0.03 + h.s) * 0.08; h.kind = 'open'; h.k = HANDS.ease * 0.7;
      }
      h.x = lerp(h.x, h.tx, h.k); h.y = lerp(h.y, h.ty, h.k);
      let d = (h.trot ?? h.rot) - h.rot; d = Math.atan2(Math.sin(d), Math.cos(d)); h.rot += d * 0.2;
    }
    const O = this.orb;
    if (O.tx === null) { O.x = lerp(O.x, ORB.home[0] + Math.sin(this.t * 0.03) * 10, 0.06); O.y = lerp(O.y, ORB.home[1] + Math.sin(this.t * 0.05) * 8, 0.06); }
    else { O.x = lerp(O.x, O.tx, O.k); O.y = lerp(O.y, O.ty, O.k); }
    if (O.glow > 0) O.glow -= 0.04;
    for (const p of this.pix) { p.x += p.vx; p.y += p.vy; p.vy += p.g || 0; p.life--; }
    this.pix = this.pix.filter((p) => p.life > 0);
    if (this.t % 7 === 0 && this.shown > 0.5) {                          // pixels blowing off his cape's hem
      const side = Math.random() < 0.5 ? -1 : 1;
      this.pix.push({ x: side * (40 + Math.random() * 60), y: this.by + 110 + Math.random() * 40, vx: side * (0.4 + Math.random()) - 0.3, vy: -0.4 - Math.random() * 0.6, life: 90, s: 3 + Math.random() * 4, c: [0x9e1018, 0x7a0a10, 0x4a060a][this.t % 3] });
    }
  }

  // ------------------------------------------------------------------ the fight's rules
  /** The board, the RAM sticks (until FORMAT C:), and any pop-up windows lying on the board. */
  layout(match) {
    const want = this.warePlats ? this.warePlats : this.tv ? [...this.tvPlats, ...this.temps] :   // (WIPERWARE.EXE: the microgames' own floor and ledges)
       [...this.floorObj, ...(this.ramOn ? this.ram : []), ...this.temps];   // (inside his screen: its own floor and ledges)
    if (want.length !== this.platforms.length || want.some((p, i) => p !== this.platforms[i])) setPlatforms(this, match, want);
  }
  /** Rebuilds the floor out of the board's live width minus deleted sectors. */
  rebuildFloor(match) {
    let segs = [[-this.half, this.half]];
    for (const d of this.dels) if (d.st === 'gone') segs = segs.flatMap(([a, b]) => (d.x2 <= a || d.x1 >= b) ? [[a, b]] : [[a, d.x1], [d.x2, b]].filter(([p, q]) => q - p > 12));
    this.floorObj = segs.map(([a, b]) => { const old = this.floorObj.find((o) => o.x1 === a && o.x2 === b); return old || { x1: a, x2: b, y: 0, solid: true, bottom: 40 }; });
    this.layout(match);
  }
  /** His core (the camera, the CPU's target): his screen, or his heart once it's open. */
  core() { const wc = this.wareCore && this.wareCore(); if (wc) return wc; if (this.tv) return this.memCore() || { x: this.tv.hx, y: this.tv.hy }; if (!this.body) return { x: 0, y: -150 }; return this.ph === 1 || !this.open ? this.screenAt() : this.heartAt(); }
  /** Keep his head and the board in shot. */
  camPoints() { if (this.ware && this.ware.inside) return [{ x: -250, y: 24 }, { x: 250, y: 24 }, { x: 0, y: -210 }]; if (this.tv) return [{ x: this.tv.hx, y: this.tv.hy - 175 }, { x: -280, y: 10 }, { x: 280, y: 10 }]; /* (the whole heart, its arteries and the battle box's room) */ const s = this.screenAt(); return [{ x: s.x, y: s.y - 60 }, { x: -this.half, y: 10 }, { x: this.half, y: 10 }]; }
  /** What can be hit: his screen, his heart (a clang while the ribs cover it), his hands. Nothing in a cutscene. */
  hurt() {
    if (this.tv) return this.tvHurt();                                     // (THE POP-UP HEART's windows and core)
    if (this.ware) return [];                                              // (WIPERWARE.EXE: he's the game now - wiperwareWare.js)
    if (!this.boss || this.cut || this.boss.dying || this.shown < 1) return [];
    const s = this.screenAt(), h = this.heartAt(), xs = s.pts.map((p) => p.x), ys = s.pts.map((p) => p.y);
    const leanK = this.an.name === 'lean' && this.an.f > 4 ? HURT.lean : HURT.screen, dz = this.dazed > 0 ? HURT.dazed : 1;
    const out = [{ x1: Math.min(...xs) - 4, x2: Math.max(...xs) + 4, y1: Math.min(...ys) - 6, y2: Math.max(...ys) + 4, mult: leanK * dz, screen: true },
      { x1: h.x - 26, x2: h.x + 26, y1: h.y - 30, y2: h.y + 28, mult: HURT.heart[this.ph - 1] * dz, heart: true }];
    for (const H of this.hands) { const c = this.handC(H); out.push({ x1: c.x - 28, x2: c.x + 28, y1: c.y - 28, y2: c.y + 28, mult: HURT.hand, hand: true }); }
    return out;
  }
  /** Wind-ups: the difficulty's speed, quicker as the phases go on. */
  sp(n) { return Math.max(1, Math.round(n / ((this.boss ? this.boss.cfg.T.speed : 1) * (this.ph === 4 ? 1.35 : this.ph === 3 ? 1.25 : this.ph === 2 ? 1.1 : 1)))); }
  /** The attacks for the phase. */
  pattern() { return this.tv ? TV_PATTERN : PATTERN[this.ph]; }
  /** The death card's form: the phase that beat you. */
  cardForm() { return this.ph === 4 ? 'decay' : this.ph === 3 ? 'wipe' : this.ph === 2 ? 'format' : 'base'; }
  /** The death card's portrait: him. */
  cardObjs() { return [this.body, this.heartIm, this.faceIm]; }
  /** A new strike id. */
  nid(tag) { this.idN = (this.idN || 0) + 1; return 'ww-' + tag + '-' + this.idN; }
  /** A random living fighter (or null). */
  victim(match) { const L = match.fighters.filter((f) => f.alive && f.state !== 'respawn'); return L.length ? L[Math.floor(Math.random() * L.length)] : null; }
  /** A hit he takes: his face glitches when it's big, his heart flinches; caught leaning in (DOUBLE CLICK stuck) is a MISTAKE. */
  onHurt(match, r, d) { if (this.tv) return; if (d >= 8 || r.heart || r.super) this.setFace('corrupted', 18); this.heatCheck(match); if (r.heart) this.beatV = 2.4; if (r.screen && this.an.name === 'lean' && this.an.f > 4) this.voice('mistake'); }
  /** OVERHEAT: counts the hits he's taking; `HEAT.hits` inside `HEAT.win` frames and he boils (steam, a hiss). */
  heatCheck(match) {
    this.heatHits = (this.heatHits || []).filter((t) => this.t - t < HEAT.win); this.heatHits.push(this.t);
    if (this.heatHits.length >= HEAT.hits && !this.cut && !(this.boss && this.boss.dying)) { this.heatHits = []; this.setFace('heat', HEAT.hold); sfx('buzz', 0.5, 0.5); sfx('glitch', 0.4, 0.6); }
  }
  /** His face's own life between attacks: now and then he BUFFERS (thinking up the next one); OVERHEAT vents steam off his screen. */
  faceLife() {
    const B = this.boss;
    if (B && !B.atk && !this.cut && !B.dying && this.face === this.restFace() && this.t % 540 === 270) this.setFace('buffer', 80);
    if (this.face === 'heat' && this.t % 3 === 0 && this.shown > 0.5) {
      const S = this.screenAt(), [a, b] = S.pts, x = a.x + Math.random() * (b.x - a.x);
      this.pix.push({ x, y: Math.min(a.y, b.y) - 2, vx: (Math.random() - 0.5) * 1.2, vy: -1.2 - Math.random(), life: 34, s: 4 + Math.random() * 4, c: [0xd8d0d0, 0xa89898, 0xffffff][this.t % 3] });
    }
  }
  /**
   * Plays one of Mason's clips for him: 'mistake' (one of his tricks backfires - at most every VOICE.gap frames, never
   * in a cutscene or his death) or 'death' (his deletion). A new clip cuts off the one playing.
   */
  voice(kind) {
    const M = this.match, key = 'wwv_' + kind, B = this.boss;
    if (!M || !B || !M.cache.audio.exists(key) || settings.sfxVolume <= 0) return;
    if (VOICE.gap[kind]) { this.gapAt = this.gapAt || {}; if (this.cut || B.dying || M.over || this.t - (this.gapAt[kind] ?? -1e9) < VOICE.gap[kind]) return; this.gapAt[kind] = this.t; }
    this.hush();
    const snd = this.voiceSnd = M.sound.add(key, { volume: Math.min(1, settings.sfxVolume) });
    snd.once('complete', () => { if (this.voiceSnd === snd) this.voiceSnd = null; snd.destroy(); if (kind === 'bored') { this.distortT = BORED.distort; this.glitchK = 1; sfx('glitch', 0.7, 0.8); } }); snd.play();
  }
  /** BORED: watches for your hits from his current attack; the same attack landing on you `BORED.hits` times running
   *  (one count per use of it) sets off his eye roll and Mason's clip. */
  watchSame(match, a) {
    let hit = false;
    for (const f of match.fighters) { const d = f.stats.damageTaken; if (f.wwSeen !== undefined && d > f.wwSeen) hit = true; f.wwSeen = d; }
    if (!hit || this.landId === a.id) return;
    this.landId = a.id;
    if (!this.cut) this.setFace('lol', 72);   // LOL: his attack just landed - he mocks you
    if (a.name === this.sameName) this.same++; else { this.sameName = a.name; this.same = 1; }
    if (this.same >= BORED.hits) { this.same = 0; this.voice('bored'); }
  }
  /** Stops his clip if one's playing (a cutscene starts, he dies, the match ends). */
  hush() { if (this.voiceSnd) { this.voiceSnd.stop(); this.voiceSnd.destroy(); this.voiceSnd = null; } }

  /** Every frame: him, the fight (the phases changing, the wipe), every effect; out of a boss fight his hazards. */
  step(match) {
    this.ambient();
    if (this.orbPen) this.stepOrb(match);
    this.faceLife();                                                         // (BUFFERING between attacks, OVERHEAT's steam)                                    // (the orb's own life: blinks, glitches, afterimages - wiperwareOrb.js)
    if (!this.boss || !(this.boss.dying || this.boss.gloat)) this.stepSay();   // (his pop-up lines in the fight - without this one stuck at its first frame, invisible, blipping every frame forever; his death and gloat step it themselves)
    this.marks = this.marks.filter((m) => m.keep && --m.keep > 0);   // (last frame's marks go here, BEFORE the attacks push this frame's - clearing them after, in stepFx, wiped every warning before it was drawn)
    const out = [];
    if (this.beatV > 1) this.beatV = Math.max(1, this.beatV - 0.02);
    if (!this.boss) { this.cycle.run(match, out); this.stepFx(match, out); this.layout(match); return out; }
    const B = this.boss;
    this.bossStep(match, out);
    if (B.atk && !B.dying && !match.over) this.watchSame(match, B.atk);
    if (!this.tv) this.creep(match);
    if (!B.atk && B.wait > this.sp(110 * WAIT[this.ph])) B.wait = this.sp(110 * WAIT[this.ph]);   // (shorter pauses in the later phases)
    if (!B.dying && !match.over) {
      if (this.tv && B.hp <= B.max * PHASE.wipe && !this.cut) this.startEject(match);                           // THE POP-UP HEART dies: spat back out (wiperwareTV.js)
      if (this.ph === 2 && !this.tv && B.hp <= B.max * PHASE.wipe && !B.atk && !this.cut) this.startWipe(match);
      if (this.tv) { this.stepTV(match, out); this.stepMem(match); this.stepTVText(); }
      if (this.ph === 3 && B.hp <= B.max * DECAY.at && !B.atk && !this.cut && !this.decaying) this.startDecay(match);   // DECAY MODE (wiperwareDecay.js)
      if (this.wipe) this.stepWipe(match);
      this.stepInfect(match);   // (the INFECTED BOARD from FORMAT C: on - wiperwareInfect.js)
      if (this.dazed > 0) this.dazed--;
    }
    this.stepFx(match, B.dying || match.over ? null : out);
    this.stepVirus(match, B.dying || match.over || this.cut ? null : out);
    this.layout(match);
    return out;
  }

  /** FULL SYSTEM WIPE: the bar counts up; the board's ends break off at `WIPE.crumble`; at 100% everything goes. */
  stepWipe(match) {
    const W = this.wipe; if (!W || this.cut) return;
    W.t++;
    const k = W.t / W.n;
    for (const [at, half] of WIPE.crumble) if (k >= at && this.half > half) this.crumble(match, half);
    if (W.t % 60 === 0) sfx('clocktick', 0.5, k > 0.85 ? 1.6 : 1.1);
    if (k >= 1 && !W.done) { W.done = true; this.wipeOut(match); }
  }
  /** The board's ends break off down to `half` (the pieces fall as particles; the image is cropped). */
  crumble(match, half) {
    const old = this.half; this.half = half;
    for (const sd of [-1, 1]) for (let i = 0; i < 26; i++) match.particles.push({ x: sd * (half + Math.random() * (old - half)), y: -4 + Math.random() * 30, vx: sd * Math.random() * 2, vy: -Math.random() * 3, life: 60 + Math.random() * 40, color: [0x174a2a, 0xd0a03c, 0x1d1c22, 0xff3a3a][i % 4], size: 3 + (i % 3), grav: 0.25, drag: 0.98 });
    const P = WF.stage.board; this.boardIm.setCrop(P.ax - half / SC, 0, half * 2 / SC, P.h);   // (the board's picture loses its ends too)
    sfx('bighit', 0.9, 0.6); sfx('glitch', 0.8, 0.5); match.shake(12, 20); this.flash(0xff2a2a, 0.3);
    match.popText({ x: 0, y: -120 }, 'SECTORS DELETED', '#ff5a5a');
    this.rebuildFloor(match);
  }
  /** The wipe reached 100%: everything is deleted - every fighter, for good (the fight is lost). */
  wipeOut(match) {
    this.flash(0xffffff, 1); sfx('bighit', 1, 0.4); sfx('glitch', 1, 0.4); match.shake(24, 40);
    if (this.say) this.say('WIPE COMPLETE. GOODBYE, USER.', 200);
    this.wiping = true;   // (no FINAL KILL for the wipe's KOs)
    for (const f of match.fighters) { if (f.eliminated) continue; f.stocks = 1; f.alive = true; match.onKO(f); }
  }

  // ------------------------------------------------------------------ the attacks
  /** Sends a hand somewhere (busy), as a kind of hand, pointing at an angle. */
  aimHand(h, x, y, rot, kind, k = HANDS.ease) { h.busy = true; h.tx = x; h.ty = y; h.trot = rot; h.kind = kind; h.k = k; }
  /** The middle of a hand (its sprite hangs from the cable port, fingers along `rot`). */
  handC(h) { return { x: h.x + Math.cos(h.rot) * 46, y: h.y + Math.sin(h.rot) * 46 }; }
  /** Lets a hand go home. */
  freeHand(h) { h.busy = false; }
  /** The hand on the side of a fighter (or the given side). */
  handFor(x) { return this.hands[x < 0 ? 0 : 1]; }

  /** CLAW RAKE: a hand flies out past one edge at your height, a red line warns, then it rakes the whole length of the board (starts it) */
  start_swipe(match, a) {
    const f = this.victim(match); a.s = f ? (f.x < 0 ? -1 : 1) : 1; a.h = this.handFor(a.s);
    a.y = f && f.y < -60 ? f.y - 24 : -26; a.ph = 'out';
    this.aimHand(a.h, a.s * 380, a.y, a.s > 0 ? Math.PI : 0, 'claw', 0.1); this.setFace('smug', 90); sfx('servo', 0.8, 0.8);
  }
  /** One frame of SWIPE: returns true when it's over. */
  atk_swipe(match, a, out) {
    const h = a.h;
    if (a.ph === 'out') { this.marks.push({ kind: 'line', y: a.y, k: a.t / this.sp(SWIPE.warn) }); if (a.t >= this.sp(SWIPE.warn)) { a.ph = 'rake'; a.id = this.nid('rake'); h.k = 1; sfx('slash', 1, 0.6); sfx('whoosh', 0.9, 0.7); } return false; }
    if (a.ph === 'rake') {
      h.tx = h.x - a.s * SWIPE.v; h.ty = a.y - Math.sin(h.rot) * 46;
      const c = this.handC(h); out.push(this.bhit(a.id, c.x - 44, a.y - 34, c.x + 44, a.y + 30, ...SWIPE.hit, { dirX: -a.s }));
      if (Math.abs(h.x) > 380 && Math.sign(h.x) === -a.s) { a.ph = 'home'; this.freeHand(h); a.t0 = a.t; }
      return false;
    }
    return a.t - a.t0 > 30;
  }

  /** DOUBLE CLICK: a mouse cursor locks on to you, his fist hangs over it and slams down - twice; then the fist is stuck in the board and he LEANS IN to pull it free (his screen comes down within reach) (starts it) */
  start_click(match, a) {
    a.f = this.victim(match); a.n = 0; a.x = a.f ? a.f.x : 0; a.h = this.handFor(a.x); a.ph = 'track'; a.t0 = 0;
    this.setFace('scanning', 200); sfx('popup', 0.7, 0.8);
  }
  /** One frame of CLICK: returns true when it's over. */
  atk_click(match, a, out) {
    const h = a.h, t = a.t - a.t0;
    if (a.ph === 'track') {
      if (a.f && a.f.alive) a.x = lerp(a.x, Math.max(-this.half + 20, Math.min(this.half - 20, a.f.x)), 0.12);
      this.aimHand(h, a.x, -230, Math.PI / 2, 'fist', 0.14);
      this.marks.push({ kind: 'cursor', x: a.x, k: t / this.sp(CLICK.track) });
      if (t >= this.sp(CLICK.track)) { a.ph = 'drop'; a.t0 = a.t; a.id = this.nid('click'); sfx('whoosh', 0.8, 0.6); }
      return false;
    }
    if (a.ph === 'drop') {
      h.ty = -40; h.k = 0.35;
      const c = this.handC(h); out.push(this.bhit(a.id, c.x - 36, c.y - 30, c.x + 36, c.y + 24, ...CLICK.hit, { radial: true }));
      if (h.y > -54) {
        a.n++; this.impact(match, h.x, 0); sfx('bighit', 1, 0.7); sfx('menu', 1, 0.5); match.shake(10, 10);
        for (const d of [-1, 1]) this.waves.push({ x: h.x, dir: d, id: this.nid('cw'), v: CLICK.waveV });
        match.popText({ x: h.x, y: -60 }, 'CLICK!', '#ff5a5a');
        if (a.n < 2) { a.ph = 'track'; a.t0 = a.t; a.x = h.x; } else { a.ph = 'stuck'; a.t0 = a.t; this.play('lean', { hold: true }); this.setFace('furious', CLICK.stuck + 20); }
      }
      return false;
    }
    if (a.ph === 'stuck') {
      h.ty = -44 + Math.sin(a.t * 0.8) * 2;
      if (t === 20) sfx('servo', 0.9, 0.5);
      if (t >= this.sp(CLICK.stuck)) { this.play('lean', { rev: true }); this.freeHand(h); a.ph = 'end'; a.t0 = a.t; }
      return false;
    }
    return t > 40;
  }

  /** PING SHOT: the web orb floats out over the board and fires zig-zag chains of links at you (starts it) */
  start_ping(match, a) { a.k = 0; const f = this.victim(match); this.orb.tx = f ? Math.sign(f.x || 1) * -80 : 0; this.orb.ty = -230; this.orb.k = 0.07; this.setFace('smug', 120); }
  /** One frame of PING: returns true when it's over. */
  atk_ping(match, a) {
    const O = this.orb, at = 40 + a.k * this.sp(PING.every + PING.aim);
    if (a.k < PING.volleys && a.t >= at) {
      if (a.t === at) { a.f = this.victim(match); sfx('laser', 0.4, 1.6); }
      const f = a.f, tx = f ? f.x : 0, ty = f ? f.y - 24 : -30;
      this.marks.push({ kind: 'aim', x1: O.x, y1: O.y, x2: tx, y2: ty, k: (a.t - at) / this.sp(PING.aim) });
      O.glow = 1;
      if (a.t >= at + this.sp(PING.aim)) {
        const dx = tx - O.x, dy = ty - O.y, d = Math.hypot(dx, dy) || 1;
        for (let i = 0; i < PING.links; i++) this.shots.push({ kind: 'link', x: O.x, y: O.y, ux: dx / d, uy: dy / d, v: PING.v, s: 0, delay: i * 4, ph: i * 0.9, id: this.nid('ping'), hit: PING.hit, r: 8 });
        sfx('ding', 0.6, 1.8); sfx('laser', 0.6, 1.2); a.k++; this.orbKick(dx, dy);
      }
    }
    if (a.k >= PING.volleys && a.t > at + 50) { this.orb.tx = null; return true; }
    return false;
  }

  /** POP-UP STORM: error windows rain down (one over you); the ones that land lie on the board as ledges, then close. Hit one to close it early. (starts it) */
  start_popups(match, a) {
    const f = this.victim(match), n = POPS.n + (this.ph - 1);
    for (let i = 0; i < n; i++) {
      const x = i === 0 && f ? f.x : (Math.random() * 2 - 1) * (this.half - 50);
      this.wins.push({ x, y: -420, st: 'warn', t: -i * 12, id: this.nid('pop'), text: ['ERROR', 'DELETE?', 'NO', '404', ':)', 'BYE', 'OK'][Math.floor(Math.random() * 7)] });
    }
    this.setFace('laughing', 140); sfx('popup', 1, 1);
  }
  /** One frame of POPUPS: returns true when it's over. */
  atk_popups(match, a) { return a.t > POPS.warn + POPS.n * 12 + 80; }

  /** SCANNING: his eye on the screen; a red scan line warns at floor height, then at ledge height - each fires across the arena (starts it) */
  start_scan(match, a) {
    a.k = 0; this.setFace('scanning', 220);
    const lanes = this.ph === 3 ? ['lo', 'hi', 'lo'] : ['lo', 'hi']; a.lanes = lanes;
  }
  /** One frame of SCAN: returns true when it's over. */
  atk_scan(match, a) {
    const every = this.sp(SCAN.warn + 26);
    if (a.k < a.lanes.length && a.t >= a.k * every + 10) {
      const lo = a.lanes[a.k] === 'lo';
      this.bands.push({ y1: lo ? -44 : -150, y2: lo ? 2 : -98, t: 0, warn: this.sp(SCAN.warn), live: SCAN.live, id: this.nid('scan'), hit: SCAN.hit });
      sfx('laser', 0.5, 0.8); a.k++;
    }
    return a.k >= a.lanes.length && a.t > a.lanes.length * every + SCAN.warn + SCAN.live + 30;
  }

  /** DELETE: a progress bar fills over a stretch of the board under you - when it's full that stretch is DELETED (a hole) (starts it) */
  start_delete(match, a) {
    const f = this.victim(match), x = Math.max(-this.half + DEL.w / 2, Math.min(this.half - DEL.w / 2, f ? f.x : 0));
    this.dels.push({ x1: x - DEL.w / 2, x2: x + DEL.w / 2, st: 'fill', t: 0, fill: this.sp(DEL.fill), id: this.nid('del') });
    if (this.ph === 3 && f) { const x2 = x > 0 ? x - 220 : x + 220; if (Math.abs(x2) < this.half - DEL.w / 2) this.dels.push({ x1: x2 - DEL.w / 2, x2: x2 + DEL.w / 2, st: 'fill', t: -30, fill: this.sp(DEL.fill), id: this.nid('del') }); }
    this.setFace('furious', 120); sfx('dialup', 0.4, 1.4);
  }
  /** One frame of DELETE: returns true when it's over. */
  atk_delete(match, a) { return a.t > this.sp(DEL.fill) + 60; }

  /** WORLD WIDE WEB: the orb rises over you and spins webs onto the board - sticky patches that slow you and sting (starts it) */
  start_web(match, a) {
    const f = this.victim(match); a.x = f ? f.x : 0; a.k = 0;
    this.orb.tx = a.x; this.orb.ty = -250; this.orb.k = 0.06; this.setFace('smug', 160);
  }
  /** One frame of WEB: returns true when it's over. */
  atk_web(match, a) {
    const n = WEB.n + (this.ph === 3 ? 1 : 0);
    if (a.k < n && a.t >= 50 + a.k * 22) {
      const x = Math.max(-this.half + 40, Math.min(this.half - 40, a.x + (a.k - (n - 1) / 2) * 120));
      this.webs.push({ x, t: 0, life: WEB.life, id: this.nid('web'), sx: this.orb.x, sy: this.orb.y });
      this.orb.glow = 1; sfx('shuriken', 0.6, 0.7); a.k++;
    }
    if (a.k >= n && a.t > 50 + n * 22 + 30) { this.orb.tx = null; return true; }
    return false;
  }

  /** HEARTBEAT: his heart pounds - every beat throws a ring out of his chest with one gap in it (starts it) */
  start_pulse(match, a) { a.k = 0; this.beatV = 3; this.setFace('furious', 200); this.play('roar', { hold: true }); }
  /** One frame of PULSE: returns true when it's over. */
  atk_pulse(match, a) {
    const every = this.sp(PULSE.every);
    if (a.k < PULSE.beats + (this.ph === 3 ? 1 : 0) && a.t >= 26 + a.k * every) {
      const h = this.heartAt();
      this.rings.push({ x: h.x, y: h.y, r: 20, v: PULSE.v, gap: Math.random() * Math.PI * 2, gw: PULSE.gap, id: this.nid('pulse'), hit: PULSE.hit });
      sfx('bighit', 0.9, 0.45); sfx('thunder', 0.3, 1.8); match.shake(6, 6); this.beat = 0; this.flash(0xff2a2a, 0.12); a.k++;
    }
    if (a.k >= PULSE.beats && a.t > 26 + a.k * every + 40) { this.play('roar', { rev: true }); return true; }
    return false;
  }

  /** CLAW DIVE: a hand draws back, a line locks on to you, and it dives straight through where you were (starts it) */
  start_dive(match, a) { a.n = this.ph === 3 ? 3 : 2; a.k = 0; a.ph = 'aim'; a.t0 = 0; a.h = this.hands[Math.random() < 0.5 ? 0 : 1]; this.setFace('furious', 240); }
  /** One frame of DIVE: returns true when it's over. */
  atk_dive(match, a, out) {
    const h = a.h, t = a.t - a.t0;
    if (a.ph === 'aim') {
      if (t === 1) { a.f = this.victim(match); this.aimHand(h, h.s * 230, -260, 0, 'claw', 0.1); sfx('servo', 0.7, 1); }
      const tx = a.f && a.f.alive ? a.f.x : 0, ty = a.f && a.f.alive ? a.f.y - 20 : -20;
      if (t < this.sp(DIVE.aim) - 10) { a.tx = tx; a.ty = ty; }
      h.trot = Math.atan2(a.ty - h.y, a.tx - h.x);
      this.marks.push({ kind: 'aim', x1: h.x, y1: h.y, x2: a.tx, y2: a.ty, k: t / this.sp(DIVE.aim) });
      if (t >= this.sp(DIVE.aim)) { a.ph = 'go'; a.t0 = a.t; a.id = this.nid('dive'); const d = Math.hypot(a.tx - h.x, a.ty - h.y) || 1; a.vx = (a.tx - h.x) / d * DIVE.v; a.vy = (a.ty - h.y) / d * DIVE.v; h.k = 1; sfx('whoosh', 1, 0.6); }
      return false;
    }
    if (a.ph === 'go') {
      h.tx = h.x + a.vx; h.ty = h.y + a.vy;
      const c = this.handC(h); out.push(this.bhit(a.id, c.x - 30, c.y - 30, c.x + 30, c.y + 30, ...DIVE.hit, { dirX: Math.sign(a.vx) || 1 }));
      if (c.y >= -4 || Math.abs(c.x) > 340 || c.y < -420) { h.ty = h.y; h.tx = h.x; a.ph = 'stick'; a.t0 = a.t; this.impact(match, c.x, Math.min(0, c.y)); sfx('bighit', 0.8, 0.8); match.shake(7, 8); }
      return false;
    }
    if (a.ph === 'stick') { if (t >= DIVE.stick) { if (++a.k >= a.n) { this.freeHand(h); a.ph = 'end'; a.t0 = a.t; } else { a.ph = 'aim'; a.t0 = a.t; } } return false; }
    return t > 30;
  }

  /** PIXEL STORM: his cape tears loose into walls of red pixels that sweep the arena - each wall has one gap (starts it) */
  start_storm(match, a) { a.k = 0; this.setFace('laughing', 260); this.play('roar', { hold: true }); sfx('glitch', 1, 0.5); }
  /** One frame of STORM: returns true when it's over. */
  atk_storm(match, a) {
    const every = this.sp(STORM.warn + 40);
    if (a.k < STORM.waves && a.t >= 20 + a.k * every) {
      const dir = a.k % 2 ? -1 : 1, gy = -30 - Math.random() * 170;
      this.bands.push({ storm: true, dir, x: -dir * 380, gy, t: 0, warn: this.sp(STORM.warn), id: this.nid('storm'), hit: STORM.hit });
      sfx('glitch', 0.8, 0.7 + a.k * 0.2); a.k++;
    }
    if (a.k >= STORM.waves && a.t > 20 + a.k * every + 110) { this.play('roar', { rev: true }); return true; }
    return false;
  }

  /** FORMAT: his screen charges, a third of the board is marked - then a beam from his screen formats it (starts it) */
  start_format(match, a) {
    const f = this.victim(match), third = Math.max(-1, Math.min(1, Math.round((f ? f.x : 0) / (this.half * 0.66))));
    const w = this.half * 2 / 3; a.x1 = -this.half + (third + 1) * w; a.x2 = a.x1 + w; a.ph = 'warn';
    this.setFace('furious', 200); this.play('lean', { hold: true }); sfx('limitready', 0.8, 0.6);
  }
  /** One frame of FORMAT: returns true when it's over. */
  atk_format(match, a, out) {
    const W = this.sp(FORMAT.warn);
    if (a.t < W) { this.marks.push({ kind: 'format', x1: a.x1, x2: a.x2, k: a.t / W }); return false; }
    if (a.t === W) { a.id = this.nid('fmt'); sfx('laser', 1, 0.4); sfx('bighit', 1, 0.5); match.shake(14, 30); this.flash(0xff4040, 0.35); }
    if (a.t < W + FORMAT.live) { this.marks.push({ kind: 'beam', x1: a.x1, x2: a.x2, k: (a.t - W) / FORMAT.live }); out.push(this.bhit(a.id, a.x1, -420, a.x2, 4, ...FORMAT.hit, { radial: true })); return false; }
    if (a.t === W + FORMAT.live) this.play('lean', { rev: true });
    return a.t > W + FORMAT.live + 40;
  }

  /** ------------------------------------------------------------------ hazards in VS (no boss): pop-ups and the scan line (starts it) */
  start_hzpop(match, h) { h.title = 'POP-UP STORM'; }
  step_hzpop(match, h) { if (h.t === 90) for (let i = 0; i < 4; i++) this.wins.push({ x: (Math.random() * 2 - 1) * 230, y: -420, st: 'warn', t: -i * 14, id: this.nid('pop'), text: 'ERROR' }); return h.t > 300; }
  /** Starts HZSCAN. */
  start_hzscan(match, h) { h.title = 'SCANNING'; }
  step_hzscan(match, h) { if (h.t === 90) this.bands.push({ y1: -44, y2: 2, t: 0, warn: 50, live: 20, id: this.nid('scan'), hit: SCAN.hit }); return h.t > 200; }

  // ------------------------------------------------------------------ effects
  /** A burst where something lands. */
  impact(match, x, y) {
    match.particles.push({ shape: 'ring', x, y: y - 4, vx: 0, vy: 0, life: 18, maxLife: 18, color: 0xff4040, grav: 0, r: 8, dr: 5 });
    for (let i = 0; i < 16; i++) { const q = -Math.PI * Math.random(), s = 2 + Math.random() * 5; match.particles.push({ x, y: y - 4, vx: Math.cos(q) * s, vy: Math.sin(q) * s, life: 26 + Math.random() * 18, color: [0xff3a3a, 0xd0a03c, 0x1d1c22, 0xffffff][i % 4], size: 3, grav: 0.25, drag: 0.97 }); }
  }
  /** Flashes the screen a colour (strength 0..1), fading. */
  flash(c, k) { if (k > this.flashK) { this.flashK = k; this.flashC = c; } }

  /** Moves every live effect a frame and (out = this frame's hitboxes, null = harmless now) pushes their hits. */
  stepFx(match, out) {
    const push = (h) => { if (out) out.push(h); };
    for (const w of this.waves) { w.x += w.dir * w.v; push(this.bhit(w.id, w.x - 14, -28, w.x + 14, 2, ...CLICK.wave, { dirX: w.dir })); }
    this.waves = this.waves.filter((w) => Math.abs(w.x) < this.half + 10);
    for (const s of this.shots) {
      if (s.delay > 0) { s.delay--; continue; }
      s.s += s.v; const zig = s.straight ? 0 : Math.sin(s.s * 0.06 + s.ph) * 22;
      s.x += s.ux * s.v - s.uy * (zig - (s.zig || 0)); s.y += s.uy * s.v + s.ux * (zig - (s.zig || 0)); s.zig = zig;
      push(this.bhit(s.id, s.x - s.r, s.y - s.r, s.x + s.r, s.y + s.r, ...s.hit, { dirX: Math.sign(s.ux) || 1 }));
      if (Math.abs(s.x) > 420 || s.y > 60 || s.y < -480) s.dead = true;
    }
    this.shots = this.shots.filter((s) => !s.dead);
    for (const w of this.wins) {
      w.t++;
      if (w.st === 'warn') { if (w.t >= POPS.warn) { w.st = 'fall'; sfx('popup', 0.5, 1.2 + Math.random() * 0.4); } continue; }
      if (w.st === 'fall') {
        w.y += POPS.v; push(this.bhit(w.id, w.x - POPS.w / 2, w.y - POPS.h, w.x + POPS.w / 2, w.y, ...POPS.hit, { dirX: 1 }));
        const under = this.floorObj.some((p) => w.x > p.x1 && w.x < p.x2);
        if (w.y >= 0 && under) { w.y = 0; w.st = 'lie'; w.t = 0; sfx('bighit', 0.4, 1.4); match.shake(3, 4); w.plat = { x1: w.x - POPS.w / 2 + 4, x2: w.x + POPS.w / 2 - 4, y: -POPS.h, solid: false, temp: true }; this.temps.push(w.plat); }
        if (w.y > 300) w.dead = true;
        continue;
      }
      if (w.st === 'lie' && w.t >= POPS.life) this.closeWin(w);
    }
    this.wins = this.wins.filter((w) => !w.dead);
    for (const b of this.bands) {
      b.t++;
      if (b.storm) {
        if (b.t <= b.warn) continue;
        b.x += b.dir * STORM.v;
        if (b.t === b.warn + 1) sfx('glitch', 0.9, 0.6);
        for (let y = -360; y < 10; y += 30) { if (Math.abs(y + 15 - b.gy) < STORM.gap / 2) continue; push(this.bhit(b.id, b.x - 16, y, b.x + 16, y + 30, ...b.hit, { dirX: b.dir })); }
        if (b.t % 2 === 0) for (let i = 0; i < 3; i++) { const y = -360 + Math.random() * 370; if (Math.abs(y - b.gy) > STORM.gap / 2) this.pix.push({ x: b.x, y, vx: b.dir * (2 + Math.random() * 3), vy: (Math.random() - 0.5), life: 30, s: 4 + Math.random() * 5, c: [0x9e1018, 0xff3a3a, 0x4a060a, 0x141416][i % 4] }); }
        if (Math.abs(b.x) > 420 && Math.sign(b.x) === b.dir) b.done = true;
        continue;
      }
      if (b.t === b.warn + 1) { sfx('laser', 1, 0.6); match.shake(7, 8); this.flash(0xff2a2a, 0.15); }
      if (b.t > b.warn && b.t <= b.warn + b.live) push(this.bhit(b.id, -700, b.y1, 700, b.y2, ...b.hit, { dirX: 1 }));
      if (b.t > b.warn + b.live + 12) b.done = true;
    }
    this.bands = this.bands.filter((b) => !b.done);
    let changed = false;
    for (const d of this.dels) {
      d.t++;
      if (d.st === 'fill' && d.t >= d.fill) { d.st = 'gone'; d.t = 0; changed = true; push(this.bhit(d.id, d.x1, -60, d.x2, 4, ...DEL.hit, { dirX: 1 })); sfx('glitch', 1, 0.5); sfx('bighit', 0.7, 0.6); match.shake(8, 10); match.popText({ x: (d.x1 + d.x2) / 2, y: -50 }, 'DELETED', '#ff5a5a'); for (let i = 0; i < 20; i++) match.particles.push({ x: d.x1 + Math.random() * (d.x2 - d.x1), y: -4, vx: (Math.random() - 0.5) * 2, vy: 1 + Math.random() * 2, life: 50, color: [0x174a2a, 0xd0a03c, 0xff3a3a][i % 3], size: 3, grav: 0.2 }); }
      else if (d.st === 'gone' && d.t === 1) push(this.bhit(d.id, d.x1, -60, d.x2, 4, ...DEL.hit, { dirX: 1 }));
      else if (d.st === 'gone' && d.t >= DEL.gone) { d.st = 'back'; changed = true; sfx('ding', 0.6, 0.8); }
    }
    this.dels = this.dels.filter((d) => d.st !== 'back');
    if (changed) this.rebuildFloor(match);
    for (const w of this.webs) {
      w.t++;
      if (w.t === 14) { sfx('slash', 0.5, 1.4); push(this.bhit(w.id + 'z', w.x - WEB.r, -50, w.x + WEB.r, 4, ...WEB.zap, { radial: true })); }
      if (w.t > 14) for (const f of match.fighters) if (f.alive && Math.abs(f.x - w.x) < WEB.r && f.y > -40 && f.y < 6) { f.slow = Math.max(f.slow, 4); if (w.t % WEB.tick === 0) push(this.bhit(w.id + '-' + w.t, f.x - 6, f.y - 30, f.x + 6, f.y, ...WEB.hit, { dirX: 1 })); }
    }
    this.webs = this.webs.filter((w) => w.t < w.life);
    for (const R of this.rings) {
      R.r += R.v;
      for (let q = 0; q < Math.PI * 2; q += 0.18) {
        const d = Math.abs(((q - R.gap) % (Math.PI * 2) + Math.PI * 3) % (Math.PI * 2) - Math.PI); if (d < R.gw / 2) continue;
        const x = R.x + Math.cos(q) * R.r, y = R.y + Math.sin(q) * R.r; if (y > 20 || y < -420 || Math.abs(x) > 340) continue;
        push(this.bhit(R.id, x - 8, y - 8, x + 8, y + 8, ...R.hit, { radial: true }));
      }
    }
    this.rings = this.rings.filter((R) => R.r < 640);
  }
  /** A window closes (its time is up, or it was hit): its X flashes, it's gone and its ledge with it. */
  closeWin(w) {
    w.dead = true; if (w.plat) this.temps = this.temps.filter((p) => p !== w.plat);
    if (this.match) for (let i = 0; i < 8; i++) this.match.particles.push({ x: w.x + (Math.random() - 0.5) * POPS.w, y: w.y - Math.random() * POPS.h, vx: (Math.random() - 0.5) * 3, vy: -Math.random() * 2, life: 24, color: [0xd4d2ce, 0xd6161e][i % 2], size: 3, grav: 0.1 });
    sfx('menu', 0.4, 1.6);
  }
  /** Players' hits: pop-up windows close when hit; then his own hurt regions (bossBase). Nothing during a cutscene. */
  strikeTargets(match, hbs) {
    if (this.cut) return;
    for (const hb of hbs) {
      if (!hb.owner) continue;
      if (this.boss && !this.tv) this.strikeVirus(match, hb);
      for (const w of this.wins) if (!w.dead && w.st !== 'warn' && hb.x1 < w.x + POPS.w / 2 && hb.x2 > w.x - POPS.w / 2 && hb.y1 < w.y && hb.y2 > w.y - POPS.h) { this.closeWin(w); match.popText({ x: w.x, y: w.y - 50 }, 'CLOSED', '#ffffff'); }
    }
    if (this.tv) this.strikeWins(match, hbs);                              // (inside his screen: hits only close the heart's windows)
    if (this.ware) { this.strikeWare(match, hbs); return; }                // (WIPERWARE.EXE: hits only close its pop-ups)
    if (this.boss) BossArena.prototype.strikeTargets.call(this, match, hbs);
  }

  // ------------------------------------------------------------------ drawing
  /** Every frame: him (body, heart, face, hands, cables, orb), the void, every effect, the wipe's bar, the boss bar. */
  render(match) {
    this.renderHim();
    this.drawVoid();
    this.drawFx();
    if (this.boss) this.drawVirus(match);
    this.drawDecay(match);
    this.drawWare();                                                       // (WIPERWARE.EXE - wiperwareWare.js)
    if (this.drawCinema) this.drawCinema(match);
    if (this.boss) { this.drawBar(); this.drawWipe(match); }
  }

  /** His body frame, his heart (beating) and ribs over it, his face on his screen, the cables and his hands, the orb. */
  renderHim() {
    if (!this.body) return;
    const key = 'ww_body_' + this.bodyKey(), B = WF['body_' + this.bodyKey()];
    const idx = B.anims[this.an.name][Math.min(this.an.f, B.anims[this.an.name].length - 1)];
    const gone = 1 - this.shown, vis = this.shown > 0;
    this.body.setTexture(key, idx).setPosition(0, this.by).setVisible(vis).setOrigin((B.origin[0] - B.off[0]) / B.cell[0], (B.origin[1] - B.off[1]) / B.cell[1]);
    if (gone > 0) { const ch = B.cell[1]; this.body.setCrop(0, 0, B.cell[0], ch * this.shown); } else if (this.body.isCropped) this.body.setCrop();   // (deleted from the feet up)
    const tint = this.boss && this.boss.flash ? 0xffb0b0 : 0xffffff; this.body.setTint(tint);
    const h = this.heartAt(), pump = Math.max(0, Math.sin(this.beat * 2)) ** 6 * 0.18 + Math.max(0, Math.sin(this.beat * 2 - 0.9)) ** 6 * 0.1;
    this.heartIm.setPosition(h.x, h.y).setScale(1.25 * (1 + pump) * (this.heartGone ? 0 : 1)).setVisible(vis && !this.heartFall).setTint(this.heartTint || 0xffffff);
    const g = this.ribG; g.clear();
    if (!this.open && vis) for (let i = -2; i <= 2; i++) { g.lineStyle(3, 0x5a5a66, 1); g.lineBetween(h.x - 30, h.y + i * 12 - 4, h.x + 30, h.y + i * 12 + 2); g.lineStyle(1, 0x8a8a96, 1); g.lineBetween(h.x - 30, h.y + i * 12 - 5, h.x + 30, h.y + i * 12 + 1); }
    const S = this.screenAt(), [a, b, , d] = S.pts;
    this.faceIm.setFrame(FACE[this.faceNow()] ?? FACE.skull).setPosition(S.x, S.y).setRotation(Math.atan2(b.y - a.y, b.x - a.x))
      .setDisplaySize(Math.hypot(b.x - a.x, b.y - a.y), Math.hypot(d.x - a.x, d.y - a.y)).setVisible(vis && this.shown > 0.3);
    if (this.face === 'corrupted' || this.glitchK > 0) this.faceIm.setPosition(S.x + (Math.random() - 0.5) * 6, S.y);
    // his arms from his shoulder sockets to his hands: jointed, with an elbow (drawArm)
    const c = this.cableG; c.clear();
    for (let i = 0; i < 2; i++) {
      const H = this.hands[i], im = this.handIm[i], w = this.wrist(H.s);
      im.setTexture('ww_hand_' + H.kind).setPosition(H.x, H.y).setRotation(H.rot + Math.PI / 2).setVisible(vis && !H.gone).setTint(this.decayed ? 0xff5a5a : 0xffffff);   // (red in DECAY MODE)
      if (!vis || H.gone) continue;
      const root = { x: w.x - Math.cos(w.a) * ARM.root, y: w.y - Math.sin(w.a) * ARM.root };   // (up his body's own arm stub to where it shows above the board)
      this.drawArm(c, root, H.x - Math.cos(H.rot) * 6, H.y - Math.sin(H.rot) * 6, H);
    }
    this.drawOrb(vis);                                                       // (THE BUFFERING EYE - wiperwareOrb.js)
  }

  /** One of his ARMS, shoulder socket `w` to the hand's port (ex, ey): two armoured segments solved like a real arm (the
   * elbow bends out and down, eased so it swings rather than snaps), a ball shoulder, a bolted elbow, a hydraulic piston
   * along the upper arm, red bands on the forearm; when the hand flies further than the arm reaches, each segment
   * TELESCOPES - a chrome rod slides out of its sleeve - instead of stretching like a wire. */
  drawArm(c, w, ex, ey, H) {
    const dk = this.decayed, ink = 0x0e0e12, metal = dk ? 0x2a0808 : 0x34343c, hi = dk ? 0x5a1010 : 0x62626e, band = dk ? 0xff2020 : 0xc81820, rod = dk ? 0x8a3a3a : 0xb8bcc8;
    const d = Math.max(1, Math.hypot(ex - w.x, ey - w.y)), L = Math.max(ARM.len, d / 2 * 1.04), ux = (ex - w.x) / d, uy = (ey - w.y) / d;
    const along = d / 2, side = Math.sqrt(Math.max(0, L * L - along * along)), mx = w.x + ux * along, my = w.y + uy * along;
    const e1 = { x: mx - uy * side, y: my + ux * side }, e2 = { x: mx + uy * side, y: my - ux * side };
    const score = (e) => (e.y - my) + H.s * (e.x - mx) * 0.7;                        // (the elbow goes out from his body and down)
    const want = score(e1) >= score(e2) ? e1 : e2;
    if (H.elx === undefined || Math.hypot(H.elx - want.x, H.ely - want.y) > 220) { H.elx = want.x; H.ely = want.y; }
    H.elx = lerp(H.elx, want.x, ARM.ease); H.ely = lerp(H.ely, want.y, ARM.ease);
    const el = { x: H.elx, y: H.ely };
    /** One segment from a to b: a tapered armoured sleeve (`w0` -> `w1` wide), a chrome rod showing past `sleeve` px when it's telescoped. */
    const seg = (a, b, w0, w1, bands) => {
      const len = Math.max(1, Math.hypot(b.x - a.x, b.y - a.y)), vx = (b.x - a.x) / len, vy = (b.y - a.y) / len, nx = -vy, ny = vx;
      const sleeve = Math.min(len, ARM.len * 0.92), s2 = { x: a.x + vx * sleeve, y: a.y + vy * sleeve };
      if (len > sleeve + 2) { c.lineStyle(9, ink, 1); c.lineBetween(s2.x, s2.y, b.x, b.y); c.lineStyle(5, rod, 1); c.lineBetween(s2.x, s2.y, b.x, b.y); c.lineStyle(1, 0xffffff, 0.7); c.lineBetween(s2.x + nx, s2.y + ny, b.x + nx, b.y + ny); }
      const q = (k, wd) => ({ x: a.x + vx * sleeve * k + nx * wd / 2, y: a.y + vy * sleeve * k + ny * wd / 2 }), r = (k, wd) => ({ x: a.x + vx * sleeve * k - nx * wd / 2, y: a.y + vy * sleeve * k - ny * wd / 2 });
      c.fillStyle(ink, 1); c.fillPoints([q(0, w0 + 4), q(1, w1 + 4), r(1, w1 + 4), r(0, w0 + 4)], true);
      c.fillStyle(metal, 1); c.fillPoints([q(0, w0), q(1, w1), r(1, w1), r(0, w0)], true);
      c.fillStyle(hi, 1); c.fillPoints([q(0.05, w0 * 0.8), q(0.95, w1 * 0.8), q(0.95, w1 * 0.25), q(0.05, w0 * 0.25)], true);   // (the lit edge)
      for (const k of bands) { const wd = lerp(w0, w1, k) + 1; c.lineStyle(3, band, 1); c.lineBetween(q(k, wd).x, q(k, wd).y, r(k, wd).x, r(k, wd).y); }
      c.lineStyle(2, ink, 1); c.lineBetween(q(0.97, w1 + 2).x, q(0.97, w1 + 2).y, r(0.97, w1 + 2).x, r(0.97, w1 + 2).y);   // (the sleeve's lip)
    };
    // the hydraulic piston along the upper arm (shoulder top to the forearm's first third), behind the arm
    const pa = { x: w.x, y: w.y - 6 }, pb = { x: lerp(el.x, ex, 0.3), y: lerp(el.y, ey, 0.3) - 4 }, pm = { x: lerp(pa.x, pb.x, 0.55), y: lerp(pa.y, pb.y, 0.55) };
    c.lineStyle(5, ink, 1); c.lineBetween(pa.x, pa.y, pb.x, pb.y); c.lineStyle(3, hi, 1); c.lineBetween(pa.x, pa.y, pm.x, pm.y); c.lineStyle(2, rod, 1); c.lineBetween(pm.x, pm.y, pb.x, pb.y);
    seg(w, el, 26, 19, [0.55]);                                                        // the upper arm
    seg(el, { x: ex, y: ey }, 19, 14, [0.35, 0.7]);                                    // the forearm
    // the shoulder ball and the elbow joint (bolted, with a red light that pulses)
    c.fillStyle(ink, 1); c.fillCircle(w.x, w.y, 16); c.fillStyle(metal, 1); c.fillCircle(w.x, w.y, 13); c.fillStyle(hi, 1); c.fillCircle(w.x - 3, w.y - 3, 4);
    c.fillStyle(ink, 1); c.fillCircle(el.x, el.y, 14); c.fillStyle(metal, 1); c.fillCircle(el.x, el.y, 11); c.fillStyle(hi, 1); c.fillCircle(el.x - 2, el.y - 3, 3);
    c.fillStyle(band, 0.6 + 0.4 * Math.sin(this.t * 0.15 + H.s)); c.fillCircle(el.x, el.y, 3);
    c.fillStyle(ink, 1); c.fillCircle(ex, ey, 6); c.fillStyle(hi, 1); c.fillCircle(ex, ey, 4);   // (the wrist)
  }

  /** The void: drifting red voxels, the wipe's red glow pulsing; behind him the format charge. */
  drawVoid() {
    const g = this.voidG; g.clear();
    for (let i = 0; i < 24; i++) { const x = ((i * 137 + this.t * (0.2 + (i % 3) * 0.1)) % 900) - 450, y = -360 + ((i * 71 + this.t * 0.3 * (1 + i % 2)) % 420); g.fillStyle((this.decayK > 0.5 ? [0x6a0008, 0x140002, 0xc01020] : [0x7a0a10, 0x4a060a, 0x9e1018])[i % 3], 0.6); g.fillRect(x, y, 3 + i % 4, 3 + i % 4); }
    if (this.wipe) { const k = this.wipe.t / this.wipe.n; g.fillStyle(0xff1010, 0.06 + 0.06 * k + 0.04 * Math.sin(this.t * 0.1)); g.fillRect(-700, -600, 1400, 900); }
    if (this.fmtK > 0 && this.ph < 4) for (const sd of [-1, 1]) {           // FORMAT C: on: red alarm beams sweeping the void
      const a = Math.PI / 2 + sd * (0.5 + 0.45 * Math.sin(this.t * 0.03 + sd)), x = sd * 420, y = -420;
      g.fillStyle(0xff1010, 0.07 * this.fmtK); g.fillTriangle(x, y, x + Math.cos(a - 0.12) * 900, y + Math.sin(a - 0.12) * 900, x + Math.cos(a + 0.12) * 900, y + Math.sin(a + 0.12) * 900);
    }
    const bg = this.backG; bg.clear();
  }

  /** Every effect's picture: marks, windows, scan lines, the storm, deleted sectors, webs, rings, links, pixels, the flash. */
  drawFx() {
    if (!this.midG) return;
    const g = this.midG, t = this.topG, gl = this.glowG; g.clear(); if (t) { t.clear(); gl.clear(); }
    const T = t || g, GL = gl || g;
    this.drawInfect(g, T);
    if (this.match) this.tvPaintBg(this.match); this.drawTVText();
    if (this.tvG && this.tv) { this.drawTV(this.tvG, T); if (t) { this.drawTVFx(t); this.drawMem(t); } }
    if (this.tvMemG) { this.tvMemG.clear(); if (this.tv) this.drawMemFlash(this.tvMemG); else this.memHide(); }                   // (THE POP-UP HEART's world, its attacks)
    if (T && this.absorbK) this.drawAbsorb(T);                                              // (the INFECTED BOARD and THE GLARE - wiperwareInfect.js)
    for (const d of this.dels) {                                       // DELETE: the bar filling, then the hole
      if (d.st === 'fill') {
        const k = Math.max(0, d.t / d.fill), w = d.x2 - d.x1;
        g.fillStyle(0xff2020, 0.12 + 0.1 * Math.sin(this.t * 0.4)); g.fillRect(d.x1, -6, w, 10);
        T.fillStyle(0x0b0306, 0.85); T.fillRect(d.x1, -74, w, 16); T.fillStyle(0xd6161e, 1); T.fillRect(d.x1 + 2, -72, (w - 4) * k, 12);
        T.lineStyle(1, 0xffffff, 0.8); T.strokeRect(d.x1, -74, w, 16);
      } else {
        g.fillStyle(0x07020a, 1); g.fillRect(d.x1, -44, d.x2 - d.x1, 150);
        for (let i = 0; i < 18; i++) { g.fillStyle([0xff2a2a, 0x3a0a10, 0xffffff][i % 3], 0.6); g.fillRect(d.x1 + Math.random() * (d.x2 - d.x1 - 6), -44 + Math.random() * 140, 2 + Math.random() * 8, 2); }
        g.lineStyle(2, 0xff3a3a, 0.8); g.strokeRect(d.x1, -44, d.x2 - d.x1, 150);
      }
    }
    if (this.half < 280) for (const sd of [-1, 1]) { g.lineStyle(2, 0xff3a3a, 0.5 + 0.4 * Math.sin(this.t * 0.3)); g.lineBetween(sd * this.half, -40, sd * this.half, 60); }   // (the broken ends glow)
    for (const w of this.webs) {
      const k = Math.min(1, w.t / 14), a = Math.min(1, (w.life - w.t) / 30);
      if (w.t < 20) { g.lineStyle(2, 0xff8a8a, a); g.lineBetween(w.sx, w.sy, lerp(w.sx, w.x, k), lerp(w.sy, -10, k)); }
      for (let i = 0; i < 8; i++) { const q = Math.PI + i / 7 * Math.PI; g.lineStyle(1, 0xff6a6a, 0.7 * a); g.lineBetween(w.x, -2, w.x + Math.cos(q) * WEB.r * k, -2 + Math.sin(q) * 30 * k); }
      for (const r of [0.35, 0.7, 1]) { g.lineStyle(1, 0xffa0a0, 0.6 * a); g.strokeEllipse(w.x, -2, WEB.r * 2 * r * k, 60 * r * k); }
    }
    for (const m of this.marks) {
      if (m.kind === 'lock') { this.drawVirusMark(T, m); continue; }
      if (m.kind === 'ban') continue;   // (THE BAN HAMMER: drawn with the viruses, over the fighters - drawVirus)
      if (m.kind === 'line') { T.lineStyle(2, 0xff3030, 0.4 + 0.5 * (Math.floor(this.t / 4) % 2)); for (let x = -340; x < 340; x += 24) T.lineBetween(x, m.y, x + 12, m.y); }
      if (m.kind === 'aim') { T.lineStyle(1 + m.k * 2, 0xff3030, 0.5 + 0.4 * m.k); T.lineBetween(m.x1, m.y1, m.x2, m.y2); T.strokeCircle(m.x2, m.y2, 14 - m.k * 6); }
      if (m.kind === 'cursor') this.drawCursor(T, m.x, -60 + Math.sin(this.t * 0.2) * 3, m.k);
      if (m.kind === 'format') { const a = 0.2 + 0.25 * Math.sin(this.t * 0.5); g.fillStyle(0xff2020, a); g.fillRect(m.x1, -420, m.x2 - m.x1, 424); for (let x = m.x1; x < m.x2; x += 20) { g.fillStyle(0xff2020, 0.6); g.fillTriangle(x, -2, x + 10, -2, x + 5, -12); } }
      if (m.kind === 'beam') { const s = this.screenAt(), w = (m.x2 - m.x1) * (0.8 + 0.2 * Math.sin(this.t)); GL.fillStyle(0xff3030, 0.5); GL.fillTriangle(s.x - 20, s.y, s.x + 20, s.y, (m.x1 + m.x2) / 2, -60); GL.fillStyle(0xffffff, 0.5 * (1 - m.k)); GL.fillRect((m.x1 + m.x2) / 2 - w / 2, -420, w, 424); GL.fillStyle(0xff4040, 0.5); GL.fillRect(m.x1, -420, m.x2 - m.x1, 424); }
    }
    for (const w of this.wins) this.drawWin(T, w);
    for (const b of this.bands) {
      if (b.storm) {
        if (b.t <= b.warn) { T.fillStyle(0xff2020, 0.15 + 0.15 * (Math.floor(this.t / 4) % 2)); T.fillRect(b.dir > 0 ? -340 : 300, -360, 40, 370); T.fillStyle(0xffffff, 0.5); T.fillRect(b.dir > 0 ? -340 : 300, b.gy - STORM.gap / 2, 40, 2); T.fillRect(b.dir > 0 ? -340 : 300, b.gy + STORM.gap / 2, 40, 2); continue; }
        for (let y = -360; y < 10; y += 10) { if (Math.abs(y + 5 - b.gy) < STORM.gap / 2) continue; T.fillStyle([0x9e1018, 0xff3a3a, 0x4a060a][(y / 10 + this.t) & 1 ? 0 : 1], 0.9); T.fillRect(b.x - 14 + ((y * 7) % 9), y, 12, 9); }
        continue;
      }
      const live = b.t > b.warn;
      if (!live) { T.fillStyle(0xff2020, 0.1 + 0.1 * (Math.floor(this.t / 4) % 2)); T.fillRect(-700, b.y1, 1400, b.y2 - b.y1); T.lineStyle(1, 0xff3030, 0.7); T.lineBetween(-700, (b.y1 + b.y2) / 2, 700, (b.y1 + b.y2) / 2); }
      else { const k = 1 - (b.t - b.warn) / (b.live + 12); GL.fillStyle(0xff3030, 0.7 * k); GL.fillRect(-700, b.y1, 1400, b.y2 - b.y1); GL.fillStyle(0xffffff, 0.6 * k); GL.fillRect(-700, (b.y1 + b.y2) / 2 - 3, 1400, 6); }
    }
    for (const R of this.rings) {
      for (let q = 0; q < Math.PI * 2; q += 0.09) {
        const d = Math.abs(((q - R.gap) % (Math.PI * 2) + Math.PI * 3) % (Math.PI * 2) - Math.PI); if (d < R.gw / 2) continue;
        GL.fillStyle(0xff3030, 0.75); GL.fillRect(R.x + Math.cos(q) * R.r - 3, R.y + Math.sin(q) * R.r - 3, 6, 6);
      }
    }
    for (const s of this.shots) { if (s.delay > 0) continue; GL.fillStyle(0xff4a50, 1); GL.fillCircle(s.x, s.y, 5); T.lineStyle(2, 0xff8a8a, 0.8); T.lineBetween(s.x, s.y, s.x - s.ux * 18, s.y - s.uy * 18); }
    for (const p of this.pix) { T.fillStyle(p.c, Math.min(1, p.life / 20)); T.fillRect(p.x, p.y, p.s, p.s); }
    if (t && this.drawKill) this.drawKill(t);                         // (THE FINAL KILL's selection box and cursor)
    if (this.flashK > 0 && t) { t.fillStyle(this.flashC, this.flashK); t.fillRect(-1400, -1200, 2800, 2000); }
  }

  /** A pop-up window: grey with a red title bar, ? and X, a skull icon and a word (a red shadow on the board while it warns). */
  drawWin(g, w) {
    const W = POPS.w, H = POPS.h;
    if (w.st === 'warn') { if (w.t > 0) { g.fillStyle(0xff2020, 0.25 + 0.2 * (Math.floor(this.t / 4) % 2)); g.fillRect(w.x - W / 2, -6, W, 6); } return; }
    const x = w.x - W / 2, y = w.y - H, a = w.st === 'lie' && w.t > POPS.life - 40 ? (Math.floor(this.t / 3) % 2 ? 0.4 : 1) : 1;
    g.fillStyle(0x1e1e24, a); g.fillRect(x - 1, y - 1, W + 2, H + 2);
    g.fillStyle(0xd4d2ce, a); g.fillRect(x, y, W, H);
    g.fillStyle(0xd6161e, a); g.fillRect(x + 2, y + 2, W - 4, 7);
    g.fillStyle(0xd4d2ce, a); g.fillRect(x + W - 11, y + 3, 6, 5); g.fillRect(x + W - 19, y + 3, 6, 5);
    g.fillStyle(0x141418, a); g.fillCircle(x + 9, y + 18, 4); g.fillRect(x + 6, y + 21, 6, 3);
    for (let i = 0; i < Math.min(5, w.text.length); i++) g.fillRect(x + 20 + i * 9, y + 15, 6, 8);
    g.lineStyle(1, 0x7a7876, a); g.lineBetween(x + 20, y + 28, x + W - 8, y + 28);
  }

  /** The giant mouse cursor of DOUBLE CLICK (an arrow), filling red as it locks on. */
  drawCursor(g, x, y, k) {
    const pts = [[0, 0], [0, 30], [8, 23], [14, 36], [19, 34], [13, 21], [23, 21]].map(([px, py]) => ({ x: x + px, y: y - 36 + py }));
    g.fillStyle(0x0b0306, 1); g.fillPoints(pts.map((p) => ({ x: p.x + 2, y: p.y + 2 })), true);
    g.fillStyle(k >= 1 ? 0xff2020 : 0xffffff, 1); g.fillPoints(pts, true);
    g.lineStyle(1, 0x0b0306, 1); g.strokePoints(pts, true);
    g.lineStyle(2, 0xff3030, 0.4 + 0.6 * Math.min(1, k)); g.strokeCircle(x, -2, 30 * (1 - Math.min(1, k)) + 8);
  }

  /** The FULL SYSTEM WIPE bar under the health bar (UI layer). */
  drawWipe(match) {
    const g = this.wipeG; if (!g) return; g.clear();
    const W = this.wipe, on = !!W && !this.intro && !(match && match.over && !W.done) && this.barG.visible !== false && !(this.boss && this.boss.gloat);
    this.wipeT.setVisible(on); if (!on) return;
    const k = Math.min(1, W.t / W.n), x = VIEW_W / 2 - 120, y = 46, w = 240, h = 6, hot = k > 0.8 && Math.floor(this.t / 6) % 2;
    g.fillStyle(0x07020a, 0.9); g.fillRect(x - 3, y - 3, w + 6, h + 6);
    g.fillStyle(0x2a0a10, 1); g.fillRect(x, y, w, h);
    g.fillStyle(hot ? 0xffffff : 0xff2a2a, 1); g.fillRect(x, y, Math.round(w * k), h);
    for (let i = 1; i < 10; i++) { g.fillStyle(0x07020a, 1); g.fillRect(x + i * w / 10, y, 1, h); }
    for (const [at] of WIPE.crumble) { g.fillStyle(0xffd040, 1); g.fillRect(x + w * at - 1, y - 2, 2, h + 4); }
    this.wipeT.setText('FULL SYSTEM WIPE ' + Math.floor(k * 100) + '%').setPosition(VIEW_W / 2, y + 14).setColor(hot ? '#ffffff' : '#ff5a5a');
  }
}

// THE VIRUSES (INSTALL, RANSOMWARE, FREE GIFTS, DISPLAY DRIVER FAILURE) and THE CINEMA (the intro, FORMAT C:, FULL SYSTEM WIPE, his death, his gloat, the pop-up dialogue) - a name used twice throws on load
for (const [file, M] of [['wiperwareVirus.js', WiperVirus], ['wiperwareToxic.js', WiperToxic], ['wiperwareCinema.js', WiperCinema], ['wiperwareDecay.js', WiperDecay], ['wiperwareKill.js', WiperKill], ['wiperwareOrigin.js', WiperOrigin], ['wiperwareInfect.js', WiperInfect], ['wiperwareTV.js', WiperTV], ['wiperwareTVFx.js', WiperTVFx], ['wiperwareTVHeart.js', WiperTVHeart], ['wiperwareTVStory.js', WiperTVStory], ['wiperwareTVMem.js', WiperTVMem], ['wiperwareWare.js', WiperWare], ['wiperwareOrb.js', WiperOrb]]) for (const n of Object.getOwnPropertyNames(M.prototype)) {
  if (n === 'constructor') continue;
  if (Object.prototype.hasOwnProperty.call(WiperwareBossStage.prototype, n)) throw new Error(file + ' redefines ' + n);
  WiperwareBossStage.prototype[n] = M.prototype[n];
}

/** The stage select miniature: the red void, two towers, his beige head with the red skull screen and spikes, the green board. */
export function drawWiperPreview(g, x, y, w, h) {
  g.fillStyle(0x1a0306, 1); g.fillRect(x, y, w, h);
  g.fillStyle(0x5a0a10, 1); g.fillCircle(x + w / 2, y + h * 0.45, h * 0.42);
  g.fillStyle(0x2c2b33, 1); g.fillRect(x + w * 0.05, y + h * 0.1, w * 0.14, h * 0.8); g.fillRect(x + w * 0.81, y + h * 0.1, w * 0.14, h * 0.8);
  for (let i = 0; i < 10; i++) { g.fillStyle(0xff3a3a, 1); g.fillRect(x + w * 0.08 + (i % 2) * w * 0.05, y + h * (0.15 + i * 0.07), 2, 1); g.fillRect(x + w * 0.84 + (i % 2) * w * 0.05, y + h * (0.17 + i * 0.07), 2, 1); }
  g.fillStyle(0xa5121b, 1); g.fillTriangle(x + w * 0.36, y + h * 0.3, x + w * 0.3, y + h * 0.04, x + w * 0.42, y + h * 0.28); g.fillTriangle(x + w * 0.64, y + h * 0.3, x + w * 0.7, y + h * 0.04, x + w * 0.58, y + h * 0.28);
  g.fillStyle(0xd9ccaa, 1); g.fillRect(x + w * 0.34, y + h * 0.26, w * 0.32, h * 0.3);
  g.fillStyle(0xc4141c, 1); g.fillRect(x + w * 0.37, y + h * 0.29, w * 0.26, h * 0.2);
  g.fillStyle(0xfaf6ee, 1); g.fillCircle(x + w * 0.5, y + h * 0.37, h * 0.06);
  g.fillStyle(0x1d1c22, 1); g.fillRect(x + w * 0.4, y + h * 0.56, w * 0.2, h * 0.2);
  g.fillStyle(0x174a2a, 1); g.fillRect(x + w * 0.08, y + h * 0.74, w * 0.84, h * 0.08); g.fillStyle(0xd0a03c, 1); g.fillRect(x + w * 0.08, y + h * 0.82, w * 0.84, h * 0.04);
}

// THE ROAD TO MICTLAN - the arena of DON ELMUENO (boss XI of BOSS FIGHTS, src/data/bosses.js; one of "the big 3" with
// KAGARI and WIPERWARE). A Day of the Dead boss, drawn like Mexican folk art: flat bright colours, thick black outlines,
// papel picado, cempasuchil (marigold) orange, sugar-skull patterns - all original. He's a poor skeleton campesino who
// came home on the Day of the Dead to the milpa he worked all his life, and the fight is a JOURNEY in FOUR ACTS: each
// quarter of his health he grows stronger, changes his look and the world changes under you.
//   I   THE LAST HARVEST (`milpa`): his cornfield at dusk, his adobe house and its little ofrenda. A humble farmer in a
//       straw sombrero, sarape and huaraches with farm tools: MACHETE combo, HOE SLAM (corn stalks burst up along the
//       ground), CORN SPRAY, SICKLE THROW, and his little XOLO alebrije.
//   II  EL LUCHADOR (`fiesta`): he lights the ofrenda, night falls on the cemetery fiesta (papel picado, candles, marigold
//       arches) and he pulls on a luchador mask: UPPERCUT + elbow drop, FLYING HEADBUTT, GRAB & SUPLEX, BIG SPLASH,
//       MARIGOLD STORM. From here on THE TWO WORLDS: he flips the arena between the living and the dead (CAMBIO); the
//       ledges differ in each world and every effect belongs to one world (`w`) - the other world's effects are faint
//       ghosts that can't hurt you, until he flips it.
//   III THE MARIGOLD BRIDGE (`bridge`): the fiesta falls away and you fight on the glowing petal bridge the souls walk
//       to Mictlan. A spirit charro (embroidered jacket, wide sombrero, bones burning with marigold fire) with a LASSO of
//       fire (whip, spin, catch-and-slam) and his spirit-animal guides - a giant XOLO, a JAGUAR, an EAGLE - while
//       stretches of the bridge CRUMBLE away for a while.
//   IV  LORD OF MICTLAN (`mictlan`): the land of the dead as a hellscape. A black skeleton with glowing rave-neon bones,
//       a cape, a wild crown, overlord armour and FLAMING SPIRIT DAGGERS: RAISE THE DEAD (skeleton minions - smash
//       them), SUPERCHARGED FISTS, ROCKET PUNCH, DAGGER STORM, DAGGER DASH, ALEBRIJE STAMPEDE.
// He's energized as the fight goes on (`energy()`): quicker, his eye-lights and aura burning brighter.
// Files: this one (the arena, its four acts and two worlds, his rig and his four looks, the frame loop), elmuenoMoves.js
// (`ElmuenoMoves`: every attack) and elmuenoCinema.js (`ElmuenoCinema`: the intro, the three changes, his death, his
// gloat, the letterbox and subtitles) - both copied onto the class at the bottom (a name used twice throws on load).
// Music: `bgm_boss_elmueno` ("La Ultima Cosecha", acts I-III) and `bgm_boss_elmueno_mictlan` ("Corona de Huesos", act
// IV) from tools/audio/elmueno_music.py.
import { HazardCycle } from './hazardCycle.js';
import { BossArena } from './bossBase.js';
import { setPlatforms } from './mythKit.js';
import { sfx } from '../audio/sfx.js';
import { FONT } from '../config.js';
import { ElmuenoMoves } from './elmuenoMoves.js';
import { ElmuenoCinema } from './elmuenoCinema.js';
import { ElmuenoBones } from './elmuenoBones.js';

const lerp = (a, b, k) => a + (b - a) * k;
const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
export const INK = 0x0c0610;
// the folk palette
export const P = {
  bone: 0xf6eedb, bone2: 0xd8ccae, mari: 0xff9a1a, mari2: 0xffc63a, pink: 0xff3a9a, teal: 0x16d0c0, purple: 0x8a3ad8,
  red: 0xe0342a, green: 0x3aa84a, yellow: 0xffd83a, blue: 0x2a6ad8, straw: 0xe8c060, straw2: 0xb88a34, manta: 0xf2ead8,
  neonP: 0xff3ab8, neonC: 0x3af0ff, neonL: 0xb8ff3a, gold: 0xffc23a, obs: 0x161020,
};
// the four acts: where each starts (his health left), its name card, the bar's name, his look
export const ACTS = [
  { id: 'milpa', at: 1.0, form: 'farmer', name: 'DON ELMUENO', title: 'THE LAST HARVEST', bar: 'DON ELMUENO, THE LAST HARVEST' },
  { id: 'fiesta', at: 0.75, form: 'luchador', name: 'EL LUCHADOR', title: 'THE CEMETERY FIESTA', bar: 'DON ELMUENO - EL LUCHADOR', tag: '-  ACT II  -' },
  { id: 'bridge', at: 0.5, form: 'charro', name: 'EL CHARRO', title: 'DE LAS ALMAS - THE MARIGOLD BRIDGE', bar: 'DON ELMUENO - THE SPIRIT CHARRO', tag: '-  ACT III  -' },
  { id: 'mictlan', at: 0.25, form: 'lord', name: 'LORD OF MICTLAN', title: 'KING OF THE LAND OF THE DEAD', bar: 'DON ELMUENO - LORD OF MICTLAN', tag: '-  FINAL ACT  -' },
];
// his size and bones (px at size 1): thigh, shin, torso, neck, head, upper / fore arm; walk speed; how far he roams
export const DM = { thigh: 26, shin: 28, torso: 40, neck: 6, head: 13, upper: 22, fore: 22, walk: 2.4, range: 252, size: 1.12 };
// his standing legs (angles: 0 = straight down, PI/2 = forward)
const LEGS = { t1: 0.22, s1: 0.02, t2: -0.2, s2: -0.3 };
// keyframe poses: lean, head, front arm (u1 / f1), back arm (u2 / f2), front tool's angle (sw: 0 up, PI/2 forward), back hand's (sw2), legs
export const POSES = {
  idle: { lean: 0.06, head: 0.02, u1: 0.3, f1: 0.55, u2: -0.2, f2: 0.15, sw: 2.6, sw2: 2.8 },
  stance: { lean: 0.18, head: -0.05, u1: 0.9, f1: 1.6, u2: 0.5, f2: 1.4, sw: 1.0, sw2: 1.2, t1: 0.5, s1: -0.1, t2: -0.45, s2: -0.7 },
  wind: { lean: -0.12, head: -0.22, u1: 2.8, f1: 3.05, u2: 2.4, f2: 2.8, sw: 0.15, sw2: 0.4, t1: 0.3, s1: 0, t2: -0.35, s2: -0.5 },
  chop: { lean: 0.55, head: 0.12, u1: 1.3, f1: 1.25, u2: 1.0, f2: 1.1, sw: 2.45, sw2: 2.4, t1: 0.9, s1: 0.1, t2: -0.7, s2: -1.0 },
  slash1: { lean: 0.3, head: 0, u1: 1.8, f1: 1.6, u2: -0.4, f2: -0.1, sw: 1.95, sw2: 2.6, t1: 0.6, s1: 0, t2: -0.5, s2: -0.6 },
  slash2: { lean: -0.06, head: -0.2, u1: 2.5, f1: 2.7, u2: -0.5, f2: -0.2, sw: 0.45, sw2: 2.6 },
  throw: { lean: 0.4, head: 0, u1: 2.0, f1: 1.8, u2: -0.7, f2: -0.4, sw: 1.5, sw2: 2.6, t1: 0.7, s1: 0, t2: -0.6, s2: -0.8 },
  crouch: { lean: 0.3, head: 0.1, u1: 0.6, f1: 1.3, u2: 0.2, f2: 0.6, sw: 2.4, sw2: 2.6, t1: 1.2, s1: -0.3, t2: -0.9, s2: -1.6 },
  air: { lean: 0.1, head: 0, u1: 1.2, f1: 1.6, u2: 0.4, f2: 1.0, sw: 1.4, sw2: 1.6, t1: 0.9, s1: -0.6, t2: 0.2, s2: -1.1 },
  kneel: { lean: 0.55, head: 0.45, u1: 0.9, f1: 0.9, u2: 0.4, f2: 0.6, sw: 2.9, sw2: 2.9, t1: 1.5, s1: 0, t2: -0.1, s2: -1.65 },
  roar: { lean: -0.25, head: -0.55, u1: 1.3, f1: 0.6, u2: 1.3, f2: 0.6, sw: 2.2, sw2: 2.2, t1: 0.5, s1: 0, t2: -0.5, s2: -0.6 },
  uppercut: { lean: -0.2, head: -0.4, u1: 3.0, f1: 3.1, u2: 0.6, f2: 1.0, sw: 0.1, sw2: 2.6, t1: 0.4, s1: -0.2, t2: -0.9, s2: -1.4 },
  headbutt: { lean: 1.45, head: 0.15, u1: -0.6, f1: -0.4, u2: -0.7, f2: -0.5, sw: 3, sw2: 3, t1: -0.5, s1: -0.9, t2: -0.7, s2: -1.1 },
  grab: { lean: 0.35, head: 0, u1: 1.65, f1: 1.6, u2: 1.5, f2: 1.5, sw: 1.6, sw2: 1.6, t1: 0.6, s1: 0, t2: -0.5, s2: -0.7 },
  suplex: { lean: -1.35, head: -0.6, u1: 2.6, f1: 2.9, u2: 2.6, f2: 2.9, sw: 0.4, sw2: 0.4, t1: 0.25, s1: 0, t2: -0.2, s2: -0.4 },
  splash: { lean: 1.55, head: 0.25, u1: 2.0, f1: 2.1, u2: 1.0, f2: 1.0, sw: 1.6, sw2: 1.6, t1: -0.3, s1: -0.5, t2: -0.6, s2: -0.8 },
  raise: { lean: -0.15, head: -0.3, u1: 2.9, f1: 3.2, u2: 2.9, f2: 3.2, sw: 0.1, sw2: 0.1 },
  punch: { lean: 0.42, head: 0, u1: 1.6, f1: 1.6, u2: 0.2, f2: 1.0, sw: 1.6, sw2: 2.4, t1: 0.75, s1: 0, t2: -0.6, s2: -0.9 },
  pound: { lean: 0.15, head: -0.2, u1: 2.8, f1: 3.0, u2: 2.8, f2: 3.0, sw: 0.2, sw2: 0.2, t1: 0.9, s1: -0.9, t2: -0.2, s2: -1.2 },
  cross: { lean: 0.42, head: 0.05, u1: 1.95, f1: 1.4, u2: 1.85, f2: 1.5, sw: 1.35, sw2: 1.7, t1: 0.75, s1: 0, t2: -0.6, s2: -0.9 },
  xopen: { lean: 0.2, head: -0.05, u1: 0.9, f1: 0.55, u2: 0.9, f2: 0.6, sw: 2.2, sw2: 2.3 },
  spin: { lean: -0.05, head: -0.1, u1: 2.75, f1: 2.9, u2: 0.5, f2: 0.9, sw: 0, sw2: 2.6 },
  pray: { lean: 0.15, head: 0.35, u1: 0.95, f1: 2.1, u2: 0.95, f2: 2.1, sw: 2.8, sw2: 2.8 },
};
// the layouts: the floor, and each act's ledges in each world (living / dead) - [x1, x2, y]
export const FLOOR = { x1: -280, x2: 280 };
const LEDGES = {
  milpa: { living: [[-252, -150, -108], [150, 252, -108]] },
  fiesta: { living: [[-250, -160, -100], [160, 250, -100]], dead: [[-70, 70, -150], [-262, -192, -62], [192, 262, -62]] },
  bridge: { living: [[-245, -150, -110], [150, 245, -110]], dead: [[-60, 60, -140]] },
  mictlan: { living: [[-240, -140, -110], [140, 240, -110]], dead: [[-70, 70, -132], [-262, -200, -58], [200, 262, -58]] },
};
// THE TWO WORLDS: how long a flip takes (frames); his energy at full: wind-ups this much quicker by act IV
export const WORLD = { flip: 22 };
const ENERGY = { max: 0.42, act: [1, 1.08, 1.14, 1.22] };
// hurt boxes: head, body, legs
const HURT = { head: 1.3, body: 0.9, legs: 0.7 };
// pauses between attacks are cut down to this (he's relentless; lower with his energy)
const AGGRO = { wait: 34, waitLow: 18, near: 120, chase: 1.25 };
// the hazards (VS too): CALAVERA RAIN (sugar skulls drop on marks), CANDLE FLARE (a candle's flame bursts into a column)
const SKULLS = { n: 4, warn: 46, every: 10, fall: 12, r: 16, hit: [9, [80, 5.4, 0.6]] };
const CANDLE = { warn: 50, on: 50, w: 20, hit: [7, [88, 5.2, 0.5]] };
// the sky's offset on the background camera (as THE NEON ROOFTOP)
const SKY = { x: 320, y: 250 };

/** THE ROAD TO MICTLAN and DON ELMUENO. */
export class ElmuenoBossStage extends BossArena {
  constructor(scene) {
    super();
    this.scene = scene; this.t = 0; this.hazardsOn = true; this.music = 'bgm_boss_elmueno';
    this.rageAt = 0.0001;                                                   // (bossBase's ENRAGED never comes - the acts change him instead)
    this.act = 0; this.world = 'living'; this.worldK = 0; this.flipT = 0;
    this.floor = { x1: FLOOR.x1, x2: FLOOR.x2, y: 0, solid: true, bottom: 70 };
    this.platforms = [this.floor, ...this.ledgesFor('milpa', 'living')];
    this.spawns = [{ x: -150, y: 0 }, { x: -60, y: 0 }, { x: -100, y: 0 }, { x: 150, y: 0 }];
    this.cycle = new HazardCycle(this, ['skulls', 'candle'], { color: '#ff9a1a', stroke: '#2a0a14', gap: 760 });
    this.k = { x: 120, y: 0, dir: -1, p: { ...LEGS, ...POSES.idle }, alpha: 1, size: DM.size, form: 'farmer', walk: 0, sink: 0, hidden: false, wp: 'machete', wp2: null, spin: 0 };
    this.fx = { shots: [], waves: [], stalks: [], beasts: [], minions: [], bands: [], pillars: [], marks: [], arcs: [], ghosts: [], petals: [], lasso: null, fists: null, holes: [] };
    this.clearBones();
    this.since = 0; this.count = 0;
    this.sparkColor = 0xff9a1a; this.bodyW = 90; this.bodyH = 150;
  }

  // ================================================================ the arena
  /** The ledges of an act in a world, as platforms. */
  ledgesFor(act, world) { const L = LEDGES[act][world] || LEDGES[act].living; return L.map(([x1, x2, y]) => ({ x1, x2, y, solid: false })); }
  /** Builds every act's scenery in both worlds (painted once; shown by act, faded by world), his layers and the effect layers. */
  draw(world, bg) {
    const s = this.scene; this.sets = {};
    const make = (scroll, list, off = { x: SKY.x, y: SKY.y }) => { const g = s.add.graphics().setScrollFactor(scroll).setPosition(off.x, off.y).setVisible(false); list.push(g); return g; };
    // the background camera: every act's sky and far layer, both worlds
    for (const A of ACTS) for (const w of ['living', 'dead']) {
      if (A.id === 'milpa' && w === 'dead') continue;
      const set = this.sets[A.id + ':' + w] = {};
      set.sky = make(0.12, bg); this.paintSky(set.sky, A.id, w);
      set.mid = make(0.3, bg, { x: SKY.x, y: SKY.y + 20 }); this.paintMid(set.mid, A.id, w);
    }
    this.animBg = make(0.3, bg, { x: SKY.x, y: SKY.y + 20 }).setVisible(true);       // (moving far things: the soul river, string lights, the sun)
    for (const A of ACTS) for (const w of ['living', 'dead']) {
      const set = this.sets[A.id + ':' + w]; if (!set) continue;
      set.back = s.add.graphics().setVisible(false); world.push(set.back); this.paintBack(set.back, A.id, w);
    }
    this.animG = s.add.graphics(); world.push(this.animG);                                    // (moving near things behind him: candles, papel picado, ghosts)
    this.backFx = s.add.graphics(); world.push(this.backFx);                                  // (marks on the ground, shadows)
    this.bodyG = s.add.graphics(); world.push(this.bodyG);
    for (const A of ACTS) for (const w of ['living', 'dead']) {
      const set = this.sets[A.id + ':' + w]; if (!set) continue;
      set.front = s.add.graphics().setVisible(false); world.push(set.front); this.paintFront(set.front, A.id, w);
    }
    this.bridgeG = s.add.graphics(); world.push(this.bridgeG);                               // (THE MARIGOLD BRIDGE's floor, every frame: it crumbles)
    this.fxG = s.add.graphics(); world.push(this.fxG);
    this.glowG = s.add.graphics().setBlendMode(1); world.push(this.glowG);                  // (additive: neon, fire, spirits)
    this.cycle.makeBanner(s);
    this.showAct();
  }
  /** Shows the current act's scenery; the dead world's layers fade in by `worldK`. */
  showAct() {
    if (!this.sets) return;
    const id = ACTS[this.act].id;
    for (const [key, set] of Object.entries(this.sets)) {
      const [a, w] = key.split(':'), on = a === id, k = w === 'dead' ? this.worldK : 1;
      for (const L of [set.sky, set.mid, set.back, set.front]) if (L) L.setVisible(on && k > 0.01).setAlpha(k);
    }
  }

  // ---------------------------------------------------------------- painting (once per act and world)
  /** An ink-outlined polygon. */
  poly(g, pts, col, alpha = 1, w = 2) { g.fillStyle(col, alpha); g.fillPoints(pts, true); g.lineStyle(w, INK, alpha); g.strokePoints(pts, true); g.lineStyle(0); }
  /** An ink-outlined rectangle. */
  box(g, x, y, w, h, col, a = 1) { g.fillStyle(INK, a); g.fillRect(x - 2, y - 2, w + 4, h + 4); g.fillStyle(col, a); g.fillRect(x, y, w, h); }
  /** An ink-outlined circle. */
  dot(g, x, y, r, col, a = 1) { g.fillStyle(INK, a); g.fillCircle(x, y, r + 2); g.fillStyle(col, a); g.fillCircle(x, y, r); }
  /** A marigold (cempasuchil) bloom: rings of orange petals round a darker heart. */
  marigold(g, x, y, r, a = 1) { g.fillStyle(INK, a); g.fillCircle(x, y, r + 1.5); for (let i = 0; i < 8; i++) { const q = i / 8 * Math.PI * 2; g.fillStyle(i % 2 ? P.mari : P.mari2, a); g.fillCircle(x + Math.cos(q) * r * 0.55, y + Math.sin(q) * r * 0.55, r * 0.5); } g.fillStyle(0xc85a0a, a); g.fillCircle(x, y, r * 0.35); }
  /** The sky of an act in a world: flat bands, its sun / moon / void, its clouds and stars. */
  paintSky(g, act, w) {
    const band = (cols) => { const top = -340, bot = 60, h = (bot - top) / cols.length; cols.forEach((c, i) => { g.fillStyle(c, 1); g.fillRect(-440, top + i * h, 880, h + 1); }); };
    const stars = (col, n = 70) => { for (let i = 0; i < n; i++) { const x = ((i * 137) % 860) - 430, y = -330 + ((i * 71) % 220); g.fillStyle(col, i % 3 ? 0.5 : 0.95); g.fillRect(x, y, i % 5 ? 1 : 2, i % 5 ? 1 : 2); if (i % 9 === 0) { g.fillRect(x - 2, y, 5, 1); g.fillRect(x, y - 2, 1, 5); } } };
    if (act === 'milpa') {
      band([0x4a2a7a, 0x7a3a8a, 0xb8467e, 0xe8607a, 0xff8a4a, 0xffb347]);
      const sx = -110, sy = 18;                                                              // the setting sun with folk rays
      for (let i = 0; i < 20; i++) { const q = Math.PI + i / 20 * Math.PI, q2 = q + Math.PI / 40, r = 150; g.fillStyle(i % 2 ? 0xffd36a : 0xff9a4a, 0.55); g.fillTriangle(sx, sy, sx + Math.cos(q) * r, sy + Math.sin(q) * r, sx + Math.cos(q2) * r, sy + Math.sin(q2) * r); }
      this.dot(g, sx, sy, 62, 0xffe07a); g.fillStyle(0xffc23a, 1); g.fillCircle(sx, sy, 50);
      for (const [cx, cy, cw] of [[140, -190, 140], [-260, -150, 120], [40, -120, 90], [250, -80, 110]]) {      // flat pink clouds, outlined
        this.poly(g, [{ x: cx - cw / 2, y: cy }, { x: cx - cw / 3, y: cy - 14 }, { x: cx - 6, y: cy - 20 }, { x: cx + cw / 4, y: cy - 14 }, { x: cx + cw / 2, y: cy }], 0xffb0c0);
        g.fillStyle(0xffd8e0, 1); g.fillRect(cx - cw / 4, cy - 12, cw / 3, 3);
      }
      for (let i = 0; i < 5; i++) { const bx = -40 + i * 26, by = -210 + (i % 2) * 10; g.lineStyle(2, INK, 1); g.lineBetween(bx - 6, by, bx, by + 4); g.lineBetween(bx, by + 4, bx + 6, by); g.lineStyle(0); }   // birds going home
    } else if (act === 'fiesta') {
      band(w === 'dead' ? [0x041a24, 0x062a34, 0x0a3a44, 0x0e4a50, 0x125a5a] : [0x120c34, 0x1a1444, 0x241a56, 0x32206a, 0x42287a]);
      stars(w === 'dead' ? 0x9afff0 : 0xfff0d0);
      const mx = 160, my = -200;                                                             // the moon (a folk face in the dead world)
      for (let i = 5; i > 0; i--) { g.fillStyle(w === 'dead' ? 0x6affe8 : 0xfff0c0, 0.04 * i); g.fillCircle(mx, my, 50 + i * 12); }
      this.dot(g, mx, my, 46, w === 'dead' ? 0xc8fff4 : 0xfff6dc);
      if (w === 'dead') { g.fillStyle(INK, 1); g.fillEllipse(mx - 14, my - 6, 16, 20); g.fillEllipse(mx + 14, my - 6, 16, 20); g.fillTriangle(mx - 3, my + 10, mx + 3, my + 10, mx, my + 4); for (let i = -3; i <= 3; i++) g.fillRect(mx + i * 5 - 1, my + 22, 3, 6); }
      else { g.fillStyle(0xeadcb4, 1); g.fillCircle(mx + 14, my + 10, 9); g.fillCircle(mx - 18, my - 12, 6); }
    } else if (act === 'bridge') {
      band(w === 'dead' ? [0x0a0420, 0x14083a, 0x200c50, 0x2c1066, 0x3a147a] : [0x1a0608, 0x2e0a10, 0x4a1214, 0x6a1a14, 0x8a2a14]);
      stars(w === 'dead' ? 0xe0c8ff : 0xffd0a0, 90);
      for (let i = 0; i < 14; i++) {                                                         // marigold lanterns drifting up the far sky
        const x = ((i * 173) % 820) - 410, y = -300 + ((i * 97) % 300);
        g.fillStyle(w === 'dead' ? P.teal : P.mari, 0.18); g.fillCircle(x, y, 10); g.fillStyle(w === 'dead' ? 0xb8fff4 : P.mari2, 0.9); g.fillCircle(x, y, 3);
      }
      g.fillStyle(w === 'dead' ? 0x9a6aff : 0xff7a2a, 0.12); g.fillEllipse(0, 40, 900, 160);   // the glow of the land below
    } else {
      band(w === 'dead' ? [0x08020e, 0x12041e, 0x1c062e, 0x28083e, 0x36104e] : [0x0e0204, 0x1e0406, 0x34060a, 0x4e0a0a, 0x6a120a]);
      stars(w === 'dead' ? P.neonC : 0xff8a4a, 50);
      const c1 = w === 'dead' ? P.neonP : 0xff5a1a, c2 = w === 'dead' ? P.neonC : 0xffc23a;  // neon cracks across the sky
      for (const [x0, y0] of [[-320, -300], [60, -330], [250, -260]]) {
        let x = x0, y = y0; g.lineStyle(3, c1, 0.7);
        for (let i = 0; i < 6; i++) { const nx = x + 20 + ((i * 37 + x0) % 30), ny = y + 30 + (i % 3) * 8; g.lineBetween(x, y, nx, ny); x = nx; y = ny; }
        g.lineStyle(1, c2, 1); x = x0; y = y0;
        for (let i = 0; i < 6; i++) { const nx = x + 20 + ((i * 37 + x0) % 30), ny = y + 30 + (i % 3) * 8; g.lineBetween(x, y, nx, ny); x = nx; y = ny; }
        g.lineStyle(0);
      }
      const ex = -30, ey = -230;                                                             // a huge black eclipse with a corona
      for (let i = 6; i > 0; i--) { g.fillStyle(c1, 0.05 * i); g.fillCircle(ex, ey, 54 + i * 10); }
      g.fillStyle(0x000000, 1); g.fillCircle(ex, ey, 52); g.lineStyle(2, c2, 1); g.strokeCircle(ex, ey, 53); g.lineStyle(0);
    }
  }
  /** The far layer (a little parallax): mountains, the village, the cemetery hill, the abyss, the skull mountains. */
  paintMid(g, act, w) {
    const range = (cols, base, peaks) => cols.forEach((c, i) => {
      const pts = [{ x: -460, y: 80 }]; for (let x = -460; x <= 460; x += 46) pts.push({ x, y: base + i * 26 - Math.abs(Math.sin(x * 0.011 * (i + 1) + i * 2)) * peaks });
      pts.push({ x: 460, y: 80 }); this.poly(g, pts, c);
    });
    if (act === 'milpa') {
      range([0x7a3a7a, 0x5a2a62, 0x3e1e4a], -40, 90);
      for (const [x, y] of [[-300, -20], [-200, 0], [210, -6], [330, 4]]) {                    // agaves
        for (let i = -3; i <= 3; i++) this.poly(g, [{ x, y }, { x: x + i * 9 - 3, y: y - 26 + Math.abs(i) * 5 }, { x: x + i * 9 + 3, y: y - 24 + Math.abs(i) * 5 }], 0x3a8a6a, 1, 1);
      }
      const cx = 60, cy = -18;                                                               // the village church on the hill
      this.box(g, cx - 18, cy - 28, 36, 28, 0xf0d8b8); this.box(g, cx - 8, cy - 52, 16, 24, 0xf0d8b8);
      this.poly(g, [{ x: cx - 10, y: cy - 52 }, { x: cx, y: cy - 64 }, { x: cx + 10, y: cy - 52 }], 0xd8603a);
      g.fillStyle(INK, 1); g.fillRect(cx - 3, cy - 46, 6, 8); g.fillRect(cx - 4, cy - 14, 8, 14);
    } else if (act === 'fiesta') {
      const dead = w === 'dead';
      range(dead ? [0x0e3a40, 0x0a2a30] : [0x2a1a4a, 0x1a1036], -10, 70);
      for (let i = 0; i < 9; i++) {                                                          // the village on the hill, windows lit
        const x = -330 + i * 80, h = 20 + (i % 3) * 8, y = -8 - (i % 2) * 6;
        this.box(g, x, y - h, 40, h, dead ? 0x1a5a5a : 0x3a2a5a); g.fillStyle(dead ? 0x8affe8 : 0xffd06a, 1); g.fillRect(x + 8, y - h + 6, 6, 6); g.fillRect(x + 24, y - h + 6, 6, 6);
      }
    } else if (act === 'bridge') {
      const dead = w === 'dead';
      for (let i = 0; i < 7; i++) {                                                          // cliffs of the abyss, falling away
        const x = -400 + i * 135, top = -80 + (i % 3) * 30;
        this.poly(g, [{ x: x - 50, y: 90 }, { x: x - 30, y: top }, { x: x + 10, y: top - 20 }, { x: x + 40, y: top + 10 }, { x: x + 60, y: 90 }], dead ? 0x24104a : 0x3a1012);
        g.fillStyle(dead ? 0x6a3ad8 : 0xff6a2a, 0.5); g.fillRect(x - 20, top + 30, 3, 40); g.fillRect(x + 22, top + 40, 2, 30);
      }
    } else {
      const dead = w === 'dead';
      for (const [x, s] of [[-280, 1.3], [-30, 1.8], [250, 1.2]]) {                           // skull mountains with glowing eyes
        const y = 40, r = 60 * s;
        this.poly(g, [{ x: x - r * 1.1, y }, { x: x - r * 0.9, y: y - r * 1.2 }, { x: x - r * 0.3, y: y - r * 1.7 }, { x: x + r * 0.3, y: y - r * 1.7 }, { x: x + r * 0.9, y: y - r * 1.2 }, { x: x + r * 1.1, y }], dead ? 0x1e0c30 : 0x2a0a0c);
        g.fillStyle(0x000000, 1); g.fillEllipse(x - r * 0.4, y - r, r * 0.5, r * 0.55); g.fillEllipse(x + r * 0.4, y - r, r * 0.5, r * 0.55); g.fillTriangle(x - r * 0.12, y - r * 0.6, x + r * 0.12, y - r * 0.6, x, y - r * 0.8);
        g.fillStyle(dead ? P.neonP : 0xff6a1a, 1); g.fillCircle(x - r * 0.4, y - r, r * 0.07); g.fillCircle(x + r * 0.4, y - r, r * 0.07);
        for (let i = -2; i <= 2; i++) { g.fillStyle(0x000000, 1); g.fillRect(x + i * r * 0.18 - 3, y - r * 0.45, 6, r * 0.3); }
      }
      const px = 120;                                                                         // an obsidian temple, its stairs traced in neon
      for (let i = 0; i < 5; i++) this.box(g, px - 70 + i * 12, -20 - i * 18, 140 - i * 24, 18, dead ? 0x1a0a2a : 0x220608);
      g.lineStyle(1, dead ? P.neonC : 0xffa03a, 0.9); for (let i = 0; i < 5; i++) g.lineBetween(px - 70 + i * 12, -20 - i * 18, px + 70 - i * 12, -20 - i * 18); g.lineStyle(0);
    }
  }
  /** The near scenery behind him: the corn, the house and its ofrenda, the graves, the bridge's ropes, the temple ruins - and the ledges. */
  paintBack(g, act, w) {
    const dead = w === 'dead', L = LEDGES[act][w] || LEDGES[act].living;
    if (act === 'milpa') {
      for (let i = 0; i < 46; i++) {                                                          // the corn, row on row
        const x = -330 + i * 14.5 + (i % 3) * 3, h = 74 + ((i * 37) % 46);
        g.lineStyle(5, INK, 1); g.lineBetween(x, 0, x + 2, -h); g.lineStyle(3, 0x4a9a3a, 1); g.lineBetween(x, 0, x + 2, -h); g.lineStyle(0);
        for (let k = 0; k < 4; k++) { const y = -18 - k * (h / 5), s = k % 2 ? 1 : -1; this.poly(g, [{ x, y }, { x: x + s * 18, y: y - 14 }, { x: x + s * 4, y: y - 4 }], k % 2 ? 0x5ab84a : 0x3e8a32, 1, 1); }
        g.fillStyle(P.yellow, 1); g.fillRect(x - 1, -h - 8, 3, 9);
        if (i % 3 === 0) { g.fillStyle(INK, 1); g.fillEllipse(x + 6, -h * 0.5, 9, 20); g.fillStyle(P.mari2, 1); g.fillEllipse(x + 6, -h * 0.5, 6, 17); }
      }
      const [r1, r2, ry] = L[1];                                                              // his adobe house: the roof is the right ledge
      this.box(g, r1 + 4, ry + 8, r2 - r1 - 8, -ry - 8, 0xe8a86a);
      g.fillStyle(0xd8905a, 1); for (let y = ry + 20; y < 0; y += 16) g.fillRect(r1 + 8, y, r2 - r1 - 16, 2);
      this.box(g, r1 + 30, -46, 26, 46, 0x6a3a20); g.fillStyle(0x8a5a30, 1); g.fillRect(r1 + 34, -42, 18, 38);
      this.box(g, r1 + 66, -70, 22, 20, 0x2a1a3a); g.fillStyle(0xffc26a, 0.8); g.fillRect(r1 + 68, -68, 18, 16);
      g.fillStyle(INK, 1); g.fillRect(r1 - 6, ry - 4, r2 - r1 + 12, 14);
      for (let x = r1 - 4; x < r2 + 6; x += 12) { g.fillStyle(0xc8402a, 1); g.fillRoundedRect(x, ry - 2, 11, 10, 4); g.fillStyle(0xe8603a, 1); g.fillRect(x + 2, ry - 1, 4, 3); }
      this.box(g, r2 - 30, ry - 30, 12, 28, 0xc8805a);                                        // the chimney
      const ox = 108;                                                                         // THE OFRENDA by the door: a table, photos, candles, marigolds, sugar skulls, pan de muerto
      this.box(g, ox - 26, -22, 52, 6, 0x8a4a2a); g.fillStyle(INK, 1); g.fillRect(ox - 22, -16, 4, 16); g.fillRect(ox + 18, -16, 4, 16);
      this.box(g, ox - 20, -40, 16, 18, 0xf0e0c0); g.fillStyle(0x3a5a8a, 1); g.fillRect(ox - 17, -37, 10, 12);
      this.box(g, ox + 2, -36, 14, 14, 0xf0e0c0); g.fillStyle(0x8a3a5a, 1); g.fillRect(ox + 5, -33, 8, 8);
      for (const x of [ox - 24, ox + 20]) this.box(g, x, -34, 5, 12, 0xfff0d0);
      this.marigold(g, ox - 28, -24, 5); this.marigold(g, ox + 26, -24, 5); this.marigold(g, ox, -24, 4);
      this.dot(g, ox - 10, -25, 3, P.bone); this.dot(g, ox + 10, -25, 3, 0xffd06a);
      for (let x = -280; x < 290; x += 22) this.box(g, x, -26, 4, 26, 0x8a5a34);              // the fence along the field
      g.fillStyle(INK, 1); g.fillRect(-282, -20, 564, 4); g.fillStyle(0xa8703e, 1); g.fillRect(-280, -19, 560, 2);
      const [l1, l2, ly] = L[0];                                                              // the hay loft: the left ledge on posts
      for (const x of [l1 + 8, l2 - 8, (l1 + l2) / 2]) this.box(g, x - 3, ly, 6, -ly, 0x7a4a24);
      g.lineStyle(3, INK, 1); g.lineBetween(l1 + 8, ly + 20, l2 - 8, -10); g.lineBetween(l2 - 8, ly + 20, l1 + 8, -10); g.lineStyle(2, 0x9a6a34, 1); g.lineBetween(l1 + 8, ly + 20, l2 - 8, -10); g.lineBetween(l2 - 8, ly + 20, l1 + 8, -10); g.lineStyle(0);
      this.box(g, l1 - 2, ly, l2 - l1 + 4, 8, 0x8a5a2a);
      for (let i = 0; i < 3; i++) { this.box(g, l1 + 6 + i * 31, ly - 18, 28, 18, P.straw); g.fillStyle(P.straw2, 1); for (let k = 0; k < 4; k++) g.fillRect(l1 + 9 + i * 31 + k * 7, ly - 16, 2, 14); }
      const cx = -60;                                                                         // a scarecrow in a sombrero
      this.box(g, cx - 2, -86, 4, 86, 0x7a4a24); this.box(g, cx - 28, -70, 56, 4, 0x7a4a24);
      this.poly(g, [{ x: cx - 18, y: -72 }, { x: cx + 18, y: -72 }, { x: cx + 12, y: -40 }, { x: cx - 12, y: -40 }], 0xd84a3a);
      this.dot(g, cx, -84, 9, 0xe8d0a0); this.poly(g, [{ x: cx - 22, y: -90 }, { x: cx + 22, y: -90 }, { x: cx + 8, y: -96 }, { x: cx, y: -108 }, { x: cx - 8, y: -96 }], P.straw);
    } else if (act === 'fiesta') {
      const stone = dead ? 0x2a7a7a : 0x8a86a0, stone2 = dead ? 0x1a5a5e : 0x6a6680, glow = dead ? P.teal : P.mari;
      for (let i = 0; i < 9; i++) {                                                           // graves: headstones and crosses, marigolds, candles
        const x = -300 + i * 72 + (i % 2) * 12, h = 30 + (i % 3) * 10;
        if (i % 3 === 1) { this.box(g, x - 3, -h - 10, 6, h + 10, stone); this.box(g, x - 13, -h + 2, 26, 6, stone); }
        else { this.poly(g, [{ x: x - 14, y: 0 }, { x: x - 14, y: -h + 8 }, { x: x - 8, y: -h }, { x: x + 8, y: -h }, { x: x + 14, y: -h + 8 }, { x: x + 14, y: 0 }], stone); g.fillStyle(stone2, 1); g.fillRect(x - 8, -h + 10, 16, 2); g.fillRect(x - 6, -h + 16, 12, 2); }
        for (let k = -1; k <= 1; k++) this.marigold(g, x + k * 9, -4, 4);
        this.box(g, x + 16, -12, 4, 10, 0xfff0d0); g.fillStyle(glow, 0.25); g.fillCircle(x + 18, -16, 9);
      }
      for (const [x1, x2, y] of L) {                                                           // the ledges: tombs (living) / glowing arch and low tombs (dead)
        if (dead && x1 === -70) {
          for (const x of [x1 + 6, x2 - 6]) this.box(g, x - 5, y, 10, -y, 0x2a7a7a);
          for (let k = 0; k <= 12; k++) { const q = Math.PI + k / 12 * Math.PI; this.marigold(g, (x1 + x2) / 2 + Math.cos(q) * (x2 - x1) / 2, y + Math.sin(q) * 34 + 2, 6); }
          this.box(g, x1, y, x2 - x1, 7, 0x3a9a9a);
          continue;
        }
        this.box(g, x1 + 4, y, x2 - x1 - 8, -y, stone); g.fillStyle(stone2, 1); g.fillRect(x1 + 10, y + 12, x2 - x1 - 20, 3); g.fillRect(x1 + 10, y + 30, x2 - x1 - 20, 3);
        this.box(g, x1 - 2, y - 6, x2 - x1 + 4, 8, dead ? 0x3a9a9a : 0xa8a4be);
        for (let x = x1 + 4; x < x2; x += 10) this.marigold(g, x, y - 8, 4);                  // a garland along its top
        g.fillStyle(INK, 1); g.fillRect((x1 + x2) / 2 - 2, y + 4, 4, 18); g.fillRect((x1 + x2) / 2 - 8, y + 9, 16, 4);
      }
      if (!dead) {                                                                            // a marigold arch over the path at the back
        for (let k = 0; k <= 16; k++) { const q = Math.PI + k / 16 * Math.PI; this.marigold(g, Math.cos(q) * 70, -40 + Math.sin(q) * 90, 7); }
        for (const x of [-70, 70]) this.box(g, x - 4, -40, 8, 40, 0x6a3a2a);
      }
    } else if (act === 'bridge') {
      const rope = dead ? 0x8a6aff : 0xd8a03a;
      for (const x of [-268, 268]) {                                                          // the bridge's posts and ropes (the floor itself is drawn every frame)
        this.box(g, x - 6, -70, 12, 70, dead ? 0x3a2a6a : 0x6a3a1a); this.marigold(g, x, -74, 8);
      }
      g.lineStyle(4, INK, 1); g.beginPath(); for (let x = -268; x <= 268; x += 8) { const y = -66 + Math.sin((x + 268) / 536 * Math.PI) * 26; if (x === -268) g.moveTo(x, y); else g.lineTo(x, y); } g.strokePath();
      g.lineStyle(2, rope, 1); g.beginPath(); for (let x = -268; x <= 268; x += 8) { const y = -66 + Math.sin((x + 268) / 536 * Math.PI) * 26; if (x === -268) g.moveTo(x, y); else g.lineTo(x, y); } g.strokePath(); g.lineStyle(0);
      for (let x = -250; x < 260; x += 24) { const y = -66 + Math.sin((x + 268) / 536 * Math.PI) * 26; g.lineStyle(1, rope, 0.8); g.lineBetween(x, y, x, -4); g.lineStyle(0); this.marigold(g, x, y + 4, 3); }
      for (const [x1, x2, y] of L) {                                                           // floating rafts of petals (living) / a great lantern (dead)
        if (dead) { this.box(g, x1, y, x2 - x1, 8, 0x4a2a8a); for (let x = x1 + 6; x < x2; x += 12) { g.fillStyle(P.teal, 0.3); g.fillCircle(x, y + 16, 7); this.dot(g, x, y + 16, 3, 0xb8fff4); } continue; }
        this.poly(g, [{ x: x1, y }, { x: x2, y }, { x: x2 - 10, y: y + 14 }, { x: x1 + 10, y: y + 14 }], 0xc86a1a);
        for (let x = x1 + 4; x < x2; x += 9) this.marigold(g, x, y - 1, 5);
      }
    } else {
      const dead = w === 'dead', stone = dead ? 0x24123a : 0x2a0e10, line = dead ? P.neonC : 0xff7a2a;
      for (let i = 0; i < 6; i++) {                                                           // broken obsidian pillars, neon glyphs, skull racks
        const x = -300 + i * 120, h = 60 + (i % 3) * 30;
        this.box(g, x - 12, -h, 24, h, stone); g.lineStyle(1, line, 0.9); g.strokeRect(x - 8, -h + 8, 16, 16); g.lineBetween(x - 8, -h + 30, x + 8, -h + 40); g.lineStyle(0);
        this.dot(g, x, -h - 8, 8, P.bone2); g.fillStyle(INK, 1); g.fillCircle(x - 3, -h - 9, 2.5); g.fillCircle(x + 3, -h - 9, 2.5);
      }
      for (const [x1, x2, y] of L) {                                                           // floating obsidian slabs with a carved skull
        this.poly(g, [{ x: x1, y }, { x: x2, y }, { x: x2 - 8, y: y + 12 }, { x: (x1 + x2) / 2, y: y + 24 }, { x: x1 + 8, y: y + 12 }], 0x1a0a20);
        g.fillStyle(line, 1); g.fillRect(x1 + 4, y, x2 - x1 - 8, 2);
        this.dot(g, (x1 + x2) / 2, y + 10, 4, P.bone2);
      }
    }
  }
  /** The floor's front (in front of him): tilled earth, the cobbled path, nothing for the bridge (drawn live), the obsidian slab. */
  paintFront(g, act, w) {
    const dead = w === 'dead', x1 = FLOOR.x1, wid = FLOOR.x2 - FLOOR.x1;
    if (act === 'bridge') return;
    if (act === 'milpa') {
      g.fillStyle(INK, 1); g.fillRect(x1 - 6, -2, wid + 12, 76);
      g.fillStyle(0x9a6a42, 1); g.fillRect(x1 - 2, 0, wid + 4, 10); g.fillStyle(0xb8844e, 1); g.fillRect(x1 - 2, 0, wid + 4, 3);
      g.fillStyle(0x6a4028, 1); g.fillRect(x1 - 2, 10, wid + 4, 60);
      for (let i = 0; i < 9; i++) { g.fillStyle(0x553220, 1); g.fillRect(x1 + 4, 16 + i * 6, wid - 8, 2); }                // furrows
      for (let i = 0; i < 26; i++) { const x = x1 + 10 + i * 21.5; this.dot(g, x, 22 + (i * 13) % 40, 2 + (i % 2), 0x8a6a52); }
      for (let x = x1 + 8; x < FLOOR.x2; x += 34) this.marigold(g, x, 4, 4);                   // marigolds along the edge of the field
      return;
    }
    if (act === 'fiesta') {
      g.fillStyle(INK, 1); g.fillRect(x1 - 6, -2, wid + 12, 76);
      g.fillStyle(dead ? 0x2a6a6e : 0x7a7088, 1); g.fillRect(x1 - 2, 0, wid + 4, 72);
      for (let r = 0; r < 6; r++) for (let c = 0; c < 20; c++) { const x = x1 + c * 29 + (r % 2) * 14, y = 4 + r * 11; g.fillStyle(INK, 1); g.fillRoundedRect(x, y, 26, 9, 3); g.fillStyle(dead ? 0x3a8a8e : 0x9a90aa, 1); g.fillRoundedRect(x + 1, y + 1, 24, 7, 3); }
      for (let i = 0; i < 40; i++) { const x = x1 + 6 + (i * 53) % wid, y = 2 + (i * 7) % 8; g.fillStyle(dead ? P.teal : P.mari, 1); g.fillEllipse(x, y, 5, 3); }   // petals scattered on the path
      return;
    }
    g.fillStyle(INK, 1); g.fillRect(x1 - 6, -2, wid + 12, 76);                                // Mictlan's obsidian slab
    g.fillStyle(dead ? 0x1a0a2a : 0x1e0808, 1); g.fillRect(x1 - 2, 0, wid + 4, 72);
    const line = dead ? P.neonC : 0xff7a2a, line2 = dead ? P.neonP : 0xffc23a;
    g.fillStyle(line, 1); g.fillRect(x1 - 2, 0, wid + 4, 2);
    for (let i = 0; i < 10; i++) {                                                            // a row of carved skulls with glyph steps between
      const x = x1 + 28 + i * 56; this.dot(g, x, 34, 11, dead ? 0x3a2a5a : 0x4a2a24);
      g.fillStyle(INK, 1); g.fillCircle(x - 4, 32, 3); g.fillCircle(x + 4, 32, 3); g.fillRect(x - 4, 40, 8, 3);
      g.lineStyle(1, i % 2 ? line : line2, 0.9); g.lineBetween(x + 16, 20, x + 22, 20); g.lineBetween(x + 22, 20, x + 22, 28); g.lineBetween(x + 22, 28, x + 30, 28); g.lineBetween(x + 30, 28, x + 30, 48); g.lineStyle(0);
    }
  }

  // ================================================================ the boss
  /** In a boss fight: hazards come less often; the screen layer (letterbox, subtitles, the act cards' words). */
  makeBoss(match) {
    this.cycle.gap = 1500; this.cycle.next = 1700;
    const s = match;
    this.uiG = s.add.graphics().setDepth(29);
    const T = (size, col) => s.add.text(0, 0, '', { fontFamily: FONT, fontSize: size + 'px', color: col, stroke: '#0c0610', strokeThickness: Math.max(3, size / 3) }).setDepth(29).setVisible(false);
    this.whoT = T(7, '#ff9a1a').setOrigin(0.5, 0); this.subT = T(9, '#ffffff').setOrigin(0.5, 0).setAlign('center').setWordWrapWidth(560);
    this.sfxT = T(16, '#ffffff').setOrigin(0.5); this.worldT = T(7, '#ffffff').setOrigin(0.5);
    this.capT = T(20, '#ffc23a').setOrigin(0.5).setLetterSpacing(4); this.cap2T = T(7, '#f4ecd8').setOrigin(0.5).setLetterSpacing(2);   // (the opening's caption)
    s.addUI(this.uiG, this.whoT, this.subT, this.sfxT, this.worldT, this.capT, this.cap2T);
  }
  /** His chest: what the camera, the death and the CPU aim at. */
  core() { const j = this.joints(); return { x: j.chest.x, y: j.chest.y }; }
  /** The camera keeps the arena and him in view (up in the air too). */
  camPoints() {
    if (!this.boss) return [];
    const p = [{ x: -260, y: -200 }, { x: 260, y: 0 }];
    if (this.boss.dying) return p;
    if (this.k.y < -40 && !this.k.hidden) p.push({ x: this.k.x, y: this.k.y - 150 * this.k.size });
    return p;
  }
  /** Where he can be hit: the skull x`HURT.head`, the body, the legs. Nothing while hidden. (hurt() in elmuenoCinema.js adds the dizzy bonus.) */
  baseHurt() {
    const K = this.k; if (K.hidden || K.alpha < 0.5 || this.cut) return [];
    const j = this.joints(), hd = 14 * K.size;
    return [{ x1: j.head.x - hd, y1: j.head.y - hd - 4, x2: j.head.x + hd, y2: j.head.y + hd, mult: HURT.head, head: true },
      { x1: Math.min(j.hip.x, j.chest.x) - 17, y1: j.chest.y - 8, x2: Math.max(j.hip.x, j.chest.x) + 17, y2: j.hip.y + 8, mult: HURT.body },
      { x1: Math.min(j.ft1.x, j.ft2.x, j.hip.x) - 10, y1: j.hip.y, x2: Math.max(j.ft1.x, j.ft2.x, j.hip.x) + 10, y2: Math.max(j.ft1.y, j.ft2.y), mult: HURT.legs }];
  }
  /**
   * His skeleton in world space from his position, facing, pose and size: hips (set so his lower foot is on the
   * floor), chest, head, shoulders / elbows / hands, knees / feet, and the ends of what each hand holds (tip / tip2).
   */
  joints() {
    const K = this.k, p = K.p, d = K.dir, sc = K.size, down = (a, l) => ({ x: Math.sin(a) * d * l * sc, y: Math.cos(a) * l * sc });
    const k1 = down(p.t1, DM.thigh), f1 = down(p.s1, DM.shin), k2 = down(p.t2, DM.thigh), f2 = down(p.s2, DM.shin);
    const drop = Math.max(k1.y + f1.y, k2.y + f2.y);
    const hip = { x: K.x, y: K.y + K.sink - drop };
    const chest = { x: hip.x + Math.sin(p.lean) * d * DM.torso * sc, y: hip.y - Math.cos(p.lean) * DM.torso * sc };
    const nl = (DM.neck + DM.head) * sc, head = { x: chest.x + Math.sin(p.lean + p.head) * d * nl, y: chest.y - Math.cos(p.lean + p.head) * nl };
    const add = (a, v) => ({ x: a.x + v.x, y: a.y + v.y });
    const s1 = { x: chest.x + d * 8 * sc, y: chest.y + 4 * sc }, s2 = { x: chest.x - d * 8 * sc, y: chest.y + 3 * sc };
    const e1 = add(s1, down(p.u1, DM.upper)), h1 = add(e1, down(p.f1, DM.fore)), e2 = add(s2, down(p.u2, DM.upper)), h2 = add(e2, down(p.f2, DM.fore));
    const sv = { x: Math.sin(p.sw) * d, y: -Math.cos(p.sw) }, sv2 = { x: Math.sin(p.sw2 ?? 2.6) * d, y: -Math.cos(p.sw2 ?? 2.6) };
    const L1 = this.toolLen(K.wp) * sc, L2 = this.toolLen(K.wp2) * sc;
    const kn1 = add(hip, k1), ft1 = add(kn1, f1), kn2 = add(hip, k2), ft2 = add(kn2, f2);
    return { hip, chest, head, s1, e1, h1, s2, e2, h2, kn1, ft1, kn2, ft2, sv, sv2, tip: { x: h1.x + sv.x * L1, y: h1.y + sv.y * L1 }, tip2: { x: h2.x + sv2.x * L2, y: h2.y + sv2.y * L2 } };
  }
  /** How long a held thing is (px): the machete, the hoe, the sickle, a corn cob, a dagger, a bare hand. */
  toolLen(wp) { return { machete: 46, hoe: 78, sickle: 30, cob: 18, dagger: 40 }[wp] || 4; }
  /** Moves his pose part of the way (k) toward a named pose (plus his standing legs where it gives none). */
  aim(name, k) { const Q = { ...LEGS, ...POSES[name] }, p = this.k.p; for (const key of Object.keys(Q)) p[key] = lerp(p[key] ?? Q[key], Q[key], k); }
  /** His walk toward x at sp: legs swinging, his sarape / jacket / cape flapping. Returns true once he's there. */
  walkTo(x, sp) {
    const K = this.k, dx = clamp(x, -DM.range, DM.range) - K.x;
    if (Math.abs(dx) < 6) return true;
    K.dir = Math.sign(dx); K.x += Math.sign(dx) * Math.min(Math.abs(dx), sp); K.walk += sp * 0.08;
    const w = Math.sin(K.walk);
    this.aim('idle', 0.15); K.p.lean = 0.16;
    K.p.t1 = 0.1 + w * 0.6; K.p.s1 = K.p.t1 - 0.3 - Math.max(0, -w) * 0.6; K.p.t2 = 0.1 - w * 0.6; K.p.s2 = K.p.t2 - 0.3 - Math.max(0, w) * 0.6;
    return false;
  }
  /** How energized he is (0..1): the health he's lost, by act. */
  energy() { const B = this.boss; return B ? clamp(1 - B.hp / B.max, 0, 1) : 0; }
  /** How fast he walks (quicker as he's energized). */
  speed() { return DM.walk * (1 + this.energy() * 0.5) * (this.k.form === 'lord' ? 1.15 : 1); }
  /** Wind-ups and pauses: the difficulty's speed, then quicker with his energy and his act. */
  sp(n) { return Math.max(1, Math.round(BossArena.prototype.sp.call(this, n) / ((1 + this.energy() * ENERGY.max) * ENERGY.act[this.act]))); }
  /** Faces a target (or keeps his way). */
  faceTo(tg) { if (tg) this.k.dir = Math.sign(tg.x - this.k.x) || this.k.dir; }
  /** Steps him n px the way he faces (kept on the floor). */
  nudge(n) { this.k.x = clamp(this.k.x + this.k.dir * n, -DM.range, DM.range); }
  /** Hitboxes along what a hand holds (hand to tip) for one swing (`back` = the back hand's). */
  toolHits(out, id, [dmg, kb], more = {}, back = false) {
    const j = this.joints(), r = 15 * this.k.size, h = back ? j.h2 : j.h1, tp = back ? j.tip2 : j.tip;
    for (let i = 1; i <= 4; i++) { const q = i / 4, x = lerp(h.x, tp.x, q), y = lerp(h.y, tp.y, q); out.push(this.bhit(id + i, x - r, y - r, x + r, y + r, dmg, kb, { dirX: this.k.dir, ...more })); }
  }
  /** A hit of one of his effects - only if it belongs to the world showing now (or to both). */
  hitIf(out, w, hb) { if (!w || w === this.world) out.push(hb); }
  /** Whether a thing of world `w` is real (can hurt) right now. */
  real(w) { return !w || w === this.world; }
  /** How solid a thing of world `w` is drawn: full when real, a faint ghost when it's the other world's. */
  wa(w) { return this.real(w) ? 1 : 0.26; }
  /** The nearest living player to him. */
  victim(match) { return this.nearest(match, this.k.x); }

  // ---------------------------------------------------------------- the acts and the worlds
  /** Puts the arena and him into an act (0-3): its look, its ledges, his form, the bar's name, his music. */
  setAct(match, i) {
    this.act = i; const A = ACTS[i];
    this.k.form = A.form; this.k.wp = { farmer: 'machete', luchador: null, charro: null, lord: 'dagger' }[A.form]; this.k.wp2 = A.form === 'lord' ? 'dagger' : null;
    if (i === 0) this.world = 'living';
    this.worldK = this.world === 'dead' ? 1 : 0; this.flipT = 0;
    this.fx.holes = [];
    this.layout(match);
    if (this.barName) this.barName.setText(A.bar);
    this.showAct();
  }
  /** The platforms of the act and world showing now; THE MARIGOLD BRIDGE's floor is split round its crumbled holes. */
  layout(match) {
    const id = ACTS[this.act].id, list = [];
    if (id === 'bridge' && this.fx.holes.length) {
      let x = FLOOR.x1; const hs = this.fx.holes.filter((h) => h.gone > 0).sort((a, b) => a.x1 - b.x1);
      for (const h of hs) { if (h.x1 > x + 8) list.push(this.seg(x, h.x1)); x = Math.max(x, h.x2); }
      if (FLOOR.x2 > x + 8) list.push(this.seg(x, FLOOR.x2));
    } else list.push(this.floor);
    list.push(...this.ledgeCache(id, this.world));
    setPlatforms(this, match, list);
  }
  /** A stretch of the bridge as a platform (kept, so standing on it survives re-layouts). */
  seg(x1, x2) { this.segs = this.segs || {}; const k = x1 + ':' + x2; return this.segs[k] || (this.segs[k] = { x1, x2, y: 0, solid: x1 === FLOOR.x1 && x2 === FLOOR.x2, bottom: 70 }); }
  /** The ledges of an act in a world, made once (the same objects every time, so fighters standing on them stay put). */
  ledgeCache(id, w) { this.lc = this.lc || {}; const k = id + ':' + w; return this.lc[k] || (this.lc[k] = this.ledgesFor(id, w)); }
  /**
   * CAMBIO: flips the arena to the other world (acts II-IV). The screen washes white-orange, petals burst, the scenery
   * cross-fades, the ledges change and from now on only this world's effects can hurt.
   */
  flipWorld(match, to) {
    if (this.act === 0) return;
    const next = to || (this.world === 'living' ? 'dead' : 'living'); if (next === this.world) return;
    this.world = next; this.flipT = WORLD.flip; this.flashW = 10;
    this.layout(match);
    sfx('whoosh', 0.9, next === 'dead' ? 0.6 : 1.1); sfx('glass', 0.5, next === 'dead' ? 0.6 : 1.4); match.shake(5, 10);
    const c = this.core();
    for (let i = 0; i < 40; i++) { const q = i / 40 * Math.PI * 2, s = 3 + Math.random() * 5; match.particles.push({ x: c.x, y: c.y, vx: Math.cos(q) * s, vy: Math.sin(q) * s, life: 34, color: next === 'dead' ? [P.teal, 0xffffff, P.purple][i % 3] : [P.mari, P.mari2, P.pink][i % 3], size: 4, drag: 0.94 }); }
    this.worldLabel = { text: next === 'dead' ? 'EL MUNDO DE LOS MUERTOS' : 'EL MUNDO DE LOS VIVOS', sub: next === 'dead' ? 'THE WORLD OF THE DEAD' : 'THE WORLD OF THE LIVING', t: 0 };
  }

  /** What he'll do next: a world flip now and then (acts II-IV), then his act's moves (elmuenoMoves.js `actMoves`). */
  pattern() {
    if (this.next) { const n = this.next; this.next = null; return [n]; }
    if (this.act > 0 && this.since >= (this.act === 3 ? 2 : 3)) { this.since = 0; return ['cambio']; }
    return this.actMoves();
  }
  /** Every attack but the flip counts toward the next flip. */
  countUp(name) { if (name !== 'cambio') this.since++; this.count++; }
  /** The drawing layers that make up the boss itself, for its death card's portrait (MatchScene.paintBossCard). */
  cardObjs() { return [this.bodyG]; }
  /** Which act he's in, for the death card's quote. */
  cardForm() { return ACTS[this.act].id; }

  /** At rest: he faces you, breathes, and stalks in close if you keep away. */
  idle(match) {
    const K = this.k, tg = this.victim(match);
    if (K.y < 0) { K.y = Math.min(0, K.y + 8); return; }
    if (tg && Math.abs(tg.x - K.x) > AGGRO.near + 30) this.walkTo(tg.x - Math.sign(tg.x - K.x) * AGGRO.near, this.speed() * AGGRO.chase);
    else { this.faceTo(tg); this.aim(K.form === 'farmer' ? 'idle' : 'stance', 0.1); K.p.lean += Math.sin(this.t * 0.07) * 0.004; }
  }
  /** After every bossStep: pauses never longer than `AGGRO.wait` (shorter as he's energized). */
  aggro() { const B = this.boss; if (!B || B.atk || B.dying) return; const cap = Math.round(lerp(AGGRO.wait, AGGRO.waitLow, this.energy())); if (B.wait > cap) B.wait = cap; }

  // ---------------------------------------------------------------- the hazards (VS too)
  /** CALAVERA RAIN: sugar skulls tumble out of the sky onto marks round a player. */
  start_skulls(match, h) {
    h.title = 'CALAVERA RAIN!'; const tg = this.nearest(match);
    h.drops = Array.from({ length: SKULLS.n }, (_, i) => ({ x: clamp((tg ? tg.x : 0) + (i - 1.5) * 60 + (Math.random() - 0.5) * 30, -260, 260), y: -420, t: -i * SKULLS.every, done: false }));
  }
  /** One frame of CALAVERA RAIN: each mark glows, then its skull drops and smashes. */
  step_skulls(match, h, out) {
    let left = 0;
    for (const d of h.drops) {
      if (d.done) continue; left++; d.t++;
      if (d.t > SKULLS.warn) {
        d.y += SKULLS.fall; const r = SKULLS.r;
        out.push(this.bhit('sk' + h.id + d.x, d.x - r, d.y - r, d.x + r, d.y + r, ...SKULLS.hit));
        if (d.y >= -r) { d.done = true; sfx('glass', 0.5, 1.3); match.shake(3, 4); for (let i = 0; i < 12; i++) match.particles.push({ x: d.x, y: -6, vx: (Math.random() - 0.5) * 5, vy: -Math.random() * 4, life: 24, color: [P.bone, P.pink, P.teal, P.yellow][i % 4], size: 3, grav: 0.3 }); }
      }
    }
    this.skullDrops = h.drops;
    return left === 0;
  }
  /** CANDLE FLARE: a candle on the ground flickers higher and higher, then bursts into a column of fire. */
  start_candle(match, h) { h.title = 'CANDLE FLARE!'; const tg = this.nearest(match); h.x = clamp(tg ? tg.x : 0, -250, 250); this.candle = { x: h.x, k: 0, on: false }; }
  /** One frame of CANDLE FLARE. */
  step_candle(match, h, out) {
    const C2 = this.candle; if (!C2) return true;
    if (h.t < CANDLE.warn) { C2.k = h.t / CANDLE.warn; return false; }
    if (h.t < CANDLE.warn + CANDLE.on) { C2.on = true; if (h.t === CANDLE.warn) sfx('geyser', 0.8, 1.2); out.push(this.bhit('cf' + h.id + Math.floor(h.t / 18), C2.x - CANDLE.w, -210, C2.x + CANDLE.w, -4, ...CANDLE.hit)); return false; }
    this.candle = null; return true;
  }

  // ---------------------------------------------------------------- the frame
  /** Moves the arena and DON ELMUENO one frame; returns hazard + boss hitboxes. */
  step(match) {
    this.t++;
    const out = [];
    this.cycle.run(match, out);
    if (this.flipT > 0) this.flipT--;
    this.worldK = lerp(this.worldK, this.world === 'dead' ? 1 : 0, 0.18); if (Math.abs(this.worldK - (this.world === 'dead' ? 1 : 0)) < 0.01) this.worldK = this.world === 'dead' ? 1 : 0;
    this.showAct();
    if (this.boss) {
      this.actCheck(match); if (this.cut) return out;
      this.bossStep(match, out); this.aggro();
      if (!this.boss.dying) { this.stepFx(match, out); this.stepBones(match, out); }
      if (!this.boss.atk && !this.boss.dying) { this.k.hidden = false; this.k.alpha = 1; }
    }
    this.stepHoles(match);
    this.tickFx();
    return out;
  }
  /** Ages the short-lived pictures (slash arcs, afterimages, flashes, the world label, subtitles, sound words). */
  tickFx() {
    const F = this.fx;
    for (const a of F.arcs) a.life--; F.arcs = F.arcs.filter((a) => a.life > 0);
    for (const g of F.ghosts) g.life--; F.ghosts = F.ghosts.filter((g) => g.life > 0);
    if (this.flashW > 0) this.flashW--;
    if (this.worldLabel) { this.worldLabel.t++; if (this.worldLabel.t > 80) this.worldLabel = null; }
    if (this.wordT) { this.wordT.t++; if (this.wordT.t > 40) this.wordT = null; }
    this.barK = lerp(this.barK || 0, this.barsOn ? 1 : 0, 0.12);
    if (this.sub) { this.sub.t++; if (this.sub.t > this.sub.life) this.sub = null; }
    if (this.caption) { this.caption.t++; if (this.caption.t > this.caption.life) this.caption = null; }
  }
  /** A slash arc left in the air. */
  arc(x, y, r, a0, a1, col) { this.fx.arcs.push({ x, y, r, a0, a1, col, life: 12 }); }
  /** An afterimage of him in his aura's colour. */
  ghost(col) { this.fx.ghosts.push({ j: this.joints(), life: 12, col: col ?? this.aura(), size: this.k.size }); }
  /** A big sound word in screen space (THWACK!, CRACK!, OLE!). */
  word(text, col = '#ffffff') { this.wordT = { text, col, t: 0 }; }
  /** His aura's colour by form (and world). */
  aura() { const f = this.k.form; return f === 'lord' ? (this.world === 'dead' ? P.neonC : P.neonP) : f === 'charro' ? P.mari : f === 'luchador' ? (this.world === 'dead' ? P.teal : P.pink) : P.mari2; }

  // ================================================================ drawing
  /** Draws the act's moving scenery, his marks, him, every effect, the hazards, the screen layer; the bar. */
  render() {
    const t = this.t, B = this.boss, K = this.k, g = this.bodyG, x = this.fxG, b = this.backFx, gl = this.glowG;
    g.clear(); x.clear(); b.clear(); gl.clear(); this.animG.clear(); this.animBg.clear(); this.bridgeG.clear();
    this.drawAnim(t);
    if (ACTS[this.act].id === 'bridge') this.drawBridge(this.bridgeG, t);
    this.drawMarks(b, t);
    if (this.props) this.drawProps(b, x, gl, t);
    this.drawDancers(g, gl, t);
    for (const gh of this.fx.ghosts) this.drawGhost(g, gh);
    if (!K.hidden && K.alpha > 0.02) this.drawHim(g, gl, B && B.flash > 0, t);
    else if (!B) this.drawHim(g, gl, false, t);
    this.drawFx(x, gl, t);
    this.drawBones(x, gl, t);
    if (this.skullDrops) for (const d of this.skullDrops) { if (d.done) continue; if (d.t < SKULLS.warn) { const k = Math.max(0, d.t) / SKULLS.warn; b.fillStyle(P.pink, 0.2 + 0.4 * k); b.fillEllipse(d.x, 0, 30 * k, 6); } else this.drawSugarSkull(x, d.x, d.y, 1.1, t * 0.2); }
    if (this.candle) { const C2 = this.candle; this.box(x, C2.x - 4, -16, 8, 16, 0xfff0d0); this.flame(x, C2.x, -16, 6 + C2.k * 10, 10 + C2.k * 30, t, P.mari); if (C2.on) { this.flame(x, C2.x, 0, CANDLE.w * 1.3, 210, t, P.mari); gl.fillStyle(P.mari, 0.25); gl.fillRect(C2.x - CANDLE.w * 1.5, -220, CANDLE.w * 3, 220); } }
    this.drawScreen(t);
    if (B) this.drawBar();
  }
  /** The act's moving things: the sun's glow, chimney smoke, fireflies, candles, papel picado, ghosts, lanterns, embers, the soul river. */
  drawAnim(t) {
    const g = this.animG, f = this.animBg, id = ACTS[this.act].id, dead = this.world === 'dead', wk = this.worldK;
    if (id === 'milpa') {
      for (let i = 0; i < 4; i++) { const k = ((t * 0.4 + i * 30) % 120) / 120; g.fillStyle(0xd8c8c0, 0.45 * (1 - k)); g.fillCircle(232 + Math.sin(t * 0.03 + i) * 6 + k * 18, -150 - k * 90, 6 + k * 12); }   // chimney smoke
      for (let i = 0; i < 10; i++) { const x = -260 + ((i * 97 + t * 0.3) % 520), y = -60 - ((i * 53) % 80) + Math.sin(t * 0.05 + i) * 10; g.fillStyle(0xfff0a0, 0.5 + 0.5 * Math.sin(t * 0.1 + i * 2)); g.fillCircle(x, y, 1.5); }   // fireflies
      for (const cx of [84, 128]) this.flame(g, cx, -34, 3, 7 + Math.sin(t * 0.3 + cx) * 2, t, P.mari);
      return;
    }
    if (id === 'fiesta') {
      for (let i = 0; i < 9; i++) { const cx = -300 + i * 72 + (i % 2) * 12 + 18; this.flame(g, cx, -12, 3, 7 + Math.sin(t * 0.25 + i) * 2, t + i * 5, dead ? P.teal : P.mari); }
      for (const [y0, sag, ph] of [[-236, 30, 0], [-196, 22, 2]]) {                          // two strings of papel picado over the cemetery
        g.lineStyle(1, INK, 1); g.beginPath();
        for (let x = -330; x <= 330; x += 10) { const y = y0 + Math.sin((x + 330) / 660 * Math.PI) * sag; if (x === -330) g.moveTo(x, y); else g.lineTo(x, y); }
        g.strokePath(); g.lineStyle(0);
        for (let i = 0; i < 20; i++) {
          const x = -315 + i * 33, y = y0 + Math.sin((x + 330) / 660 * Math.PI) * sag, sw = Math.sin(t * 0.06 + i + ph) * 4;
          const col = dead ? [P.teal, 0x8affe8, P.purple, 0xc8fff4][i % 4] : [P.pink, P.mari, P.teal, P.yellow, P.purple][i % 5];
          this.poly(g, [{ x: x - 12, y }, { x: x + 12, y }, { x: x + 12 + sw, y: y + 22 }, { x: x + 6 + sw, y: y + 26 }, { x: x + sw, y: y + 22 }, { x: x - 6 + sw, y: y + 26 }, { x: x - 12 + sw, y: y + 22 }], col, 1, 1);
          g.fillStyle(INK, 0.85); g.fillCircle(x + sw * 0.5, y + 10, 3); g.fillRect(x - 7 + sw * 0.4, y + 5, 3, 3); g.fillRect(x + 4 + sw * 0.4, y + 5, 3, 3); g.fillRect(x - 2 + sw * 0.6, y + 17, 4, 2);   // cut-out holes
        }
      }
      if (wk > 0.05) for (let i = 0; i < 6; i++) {                                           // the dead world: the families dancing among the graves
        const x = -260 + i * 104, y = -4, bob = Math.abs(Math.sin(t * 0.12 + i)) * 6, a = wk * 0.6;
        g.fillStyle(0xc8fff4, a); g.fillCircle(x, y - 46 - bob, 7); g.fillRect(x - 5, y - 38 - bob, 10, 20); g.fillRect(x - 9, y - 54 - bob, 18, 3);
        g.lineStyle(2, 0xc8fff4, a); g.lineBetween(x - 5, y - 34 - bob, x - 14, y - 46 - bob + Math.sin(t * 0.2 + i) * 6); g.lineBetween(x + 5, y - 34 - bob, x + 14, y - 46 - bob - Math.sin(t * 0.2 + i) * 6); g.lineBetween(x - 3, y - 18 - bob, x - 6, y); g.lineBetween(x + 3, y - 18 - bob, x + 6, y); g.lineStyle(0);
      }
      for (let i = 0; i < 26; i++) { const x = -330 + i * 26, y = -16 - Math.abs(Math.sin(i * 0.7)) * 10; f.fillStyle(i % 2 ? (dead ? P.teal : P.yellow) : (dead ? 0xc8fff4 : P.pink), 0.5 + 0.5 * Math.sin(t * 0.1 + i)); f.fillCircle(x, y, 2); }   // string lights on the hill
      return;
    }
    if (id === 'bridge') {
      for (let i = 0; i < 16; i++) { const x = -330 + ((i * 89 + t * 0.4) % 660), y = 60 - ((t * (0.5 + (i % 3) * 0.2) + i * 40) % 380); g.fillStyle(dead ? P.teal : P.mari, 0.3); g.fillCircle(x, y, 7); g.fillStyle(dead ? 0xc8fff4 : P.mari2, 0.9); g.fillCircle(x, y, 2.5); }   // souls rising as lights
      for (let i = 0; i < 24; i++) { const x = -330 + ((i * 53 + t * 1.2) % 660), y = 40 + (i % 4) * 14 + Math.sin(t * 0.05 + i) * 3; f.fillStyle(dead ? 0x9a6aff : 0xff7a2a, 0.35); f.fillEllipse(x, y, 20, 5); }   // the abyss's glow flowing far below
      return;
    }
    for (let i = 0; i < 30; i++) { const x = -330 + ((i * 71) % 660) + Math.sin(t * 0.02 + i) * 10, y = 40 - ((t * (0.8 + (i % 4) * 0.3) + i * 23) % 400); g.fillStyle(dead ? [P.neonC, P.neonP][i % 2] : [0xff6a1a, 0xffc23a][i % 2], 0.85); g.fillRect(x, y, 2, 2); }   // embers / sparks rising
    for (let i = 0; i < 4; i++) { const x = ((i * 190 + t * 0.6) % 900) - 450, y = -120 - (i % 2) * 60 + Math.sin(t * 0.03 + i) * 8; g.fillStyle(P.bone2, 0.35); g.fillCircle(x, y, 6); g.fillRect(x - 10, y + 6, 20, 3); }   // bones drifting past
    for (let i = 0; i < 40; i++) { const x = -460 + ((i * 47 + t * 1.5) % 920), y = 60 + (i % 3) * 8 + Math.sin(t * 0.04 + i) * 2; f.fillStyle(dead ? P.neonC : 0xff5a1a, 0.4); f.fillEllipse(x, y, 26, 5); }   // the river below: souls / lava
  }
  /** THE MARIGOLD BRIDGE's floor, drawn live: planks of packed marigolds; crumbling holes shake, then gape (their petals falling). */
  drawBridge(g, t) {
    const dead = this.world === 'dead', holes = this.fx.holes;
    for (let x = FLOOR.x1; x < FLOOR.x2; x += 20) {
      const h = holes.find((q) => x + 10 > q.x1 && x + 10 < q.x2), gone = h && h.gone > 0, shake = h && !gone ? (Math.random() - 0.5) * 3 : 0;
      if (gone) continue;
      const crk = h && !gone;
      this.poly(g, [{ x: x + shake, y: 0 }, { x: x + 20 + shake, y: 0 }, { x: x + 18 + shake, y: 12 }, { x: x + 2 + shake, y: 12 }], crk ? 0xff3a2a : dead ? 0x5a3aa8 : 0xc8601a, 1, 2);
      for (let k = 0; k < 2; k++) this.marigold(g, x + 5 + k * 10 + shake, 1, 4.5);
      if (crk && t % 8 < 4) { g.lineStyle(1, 0xffffff, 0.9); g.lineBetween(x + 4, 2, x + 14, 10); g.lineStyle(0); }
    }
    for (const h of holes) if (h.gone > 0) for (let i = 0; i < 3; i++) { const yy = ((t * 3 + i * 40 + h.x1) % 160); g.fillStyle(dead ? P.teal : P.mari, 1 - yy / 160); g.fillCircle(h.x1 + 10 + ((i * 23 + h.x1) % Math.max(10, h.x2 - h.x1 - 20)), 10 + yy, 3); }
    g.lineStyle(2, dead ? P.teal : P.mari, 0.5); g.lineBetween(FLOOR.x1, 14, FLOOR.x2, 14); g.lineStyle(0);
  }
  /** Ink-outlined limb (a bone or a sleeve): a thick ink line with the colour on it, round ends. */
  limb(g, a, b, w, col, alpha = 1) {
    g.lineStyle(w + 3, INK, alpha); g.lineBetween(a.x, a.y, b.x, b.y); g.fillStyle(INK, alpha); g.fillCircle(a.x, a.y, (w + 3) / 2); g.fillCircle(b.x, b.y, (w + 3) / 2);
    g.lineStyle(w, col, alpha); g.lineBetween(a.x, a.y, b.x, b.y); g.fillStyle(col, alpha); g.fillCircle(a.x, a.y, w / 2); g.fillCircle(b.x, b.y, w / 2); g.lineStyle(0);
  }
  /**
   * A bone: an ink-outlined shaft with a knobbed, two-lobed joint at each end; `pair` = two thin bones side by side
   * (his forearms and shins); black with a neon line along it for the LORD.
   */
  bone(g, a, b, w, gl, neon, pair = false) {
    const col = neon ? P.obs : P.bone, dx = b.x - a.x, dy = b.y - a.y, L = Math.hypot(dx, dy) || 1, ux = dx / L, uy = dy / L, nx = -uy, ny = ux;
    const offs = pair ? [-0.48, 0.48] : [0], sw = pair ? w * 0.44 : w * 0.62, kr = w * 0.5;
    const shaft = (o, sh = 0) => [a.x + nx * (o * w + sh), a.y + ny * (o * w + sh), b.x + nx * (o * w + sh), b.y + ny * (o * w + sh)];
    const knobs = [];
    for (const [q, s] of [[a, 1], [b, -1]]) for (const o of [-0.4, 0.4]) knobs.push([q.x + nx * o * w + ux * s * w * 0.2, q.y + ny * o * w + uy * s * w * 0.2]);
    g.lineStyle(sw + 3, INK, 1); for (const o of offs) g.lineBetween(...shaft(o)); g.lineStyle(0);
    g.fillStyle(INK, 1); for (const [x, y] of knobs) g.fillCircle(x, y, kr + 1.5);
    g.lineStyle(sw, col, 1); for (const o of offs) g.lineBetween(...shaft(o)); g.lineStyle(0);
    g.fillStyle(col, 1); for (const [x, y] of knobs) g.fillCircle(x, y, kr);
    if (neon) { g.lineStyle(1.5, neon, 1); for (const o of offs) g.lineBetween(...shaft(o)); g.lineStyle(0); gl.lineStyle(5, neon, 0.35); gl.lineBetween(a.x, a.y, b.x, b.y); gl.lineStyle(0); }
    else { g.lineStyle(1, P.bone2, 1); for (const o of offs) g.lineBetween(...shaft(o, sw * 0.28)); g.lineStyle(0); }
  }
  /** A flame (a teardrop of `col` with a yellow and white core), its base at (x, y). */
  flame(g, x, y, w, h, t, col) {
    const s = Math.sin(t * 0.4 + x) * w * 0.25;
    g.fillStyle(col, 0.9); g.fillTriangle(x - w, y, x + w, y, x + s, y - h); g.fillCircle(x, y - w * 0.4, w);
    g.fillStyle(P.mari2, 0.95); g.fillTriangle(x - w * 0.55, y, x + w * 0.55, y, x + s * 0.7, y - h * 0.62); g.fillCircle(x, y - w * 0.3, w * 0.55);
    g.fillStyle(0xffffff, 0.9); g.fillCircle(x, y - w * 0.25, w * 0.25);
  }
  /** A sugar skull (calavera de azucar): white, flowered eye sockets, a heart nose, stitched smile; turning by `rot`. */
  drawSugarSkull(g, x, y, s, rot = 0, a = 1) {
    const r = 10 * s, c = Math.cos(rot) * 0.3;
    g.fillStyle(INK, a); g.fillCircle(x, y, r + 2); g.fillRect(x - r * 0.6 - 2, y + r * 0.4, r * 1.2 + 4, r * 0.7 + 2);
    g.fillStyle(P.bone, a); g.fillCircle(x, y, r); g.fillRect(x - r * 0.6, y + r * 0.4, r * 1.2, r * 0.7);
    for (const sx of [-0.4, 0.4]) { const ex = x + (sx + c * 0.3) * r, ey = y - r * 0.05; for (let i = 0; i < 6; i++) { const q = i / 6 * Math.PI * 2; g.fillStyle([P.pink, P.teal, P.yellow][i % 3], a); g.fillCircle(ex + Math.cos(q) * r * 0.36, ey + Math.sin(q) * r * 0.36, r * 0.14); } g.fillStyle(INK, a); g.fillCircle(ex, ey, r * 0.26); }
    g.fillStyle(P.pink, a); g.fillCircle(x - r * 0.07, y + r * 0.28, r * 0.08); g.fillCircle(x + r * 0.07, y + r * 0.28, r * 0.08); g.fillTriangle(x - r * 0.15, y + r * 0.3, x + r * 0.15, y + r * 0.3, x, y + r * 0.45);
    g.lineStyle(1, INK, a); g.lineBetween(x - r * 0.5, y + r * 0.72, x + r * 0.5, y + r * 0.72); for (let i = -2; i <= 2; i++) g.lineBetween(x + i * r * 0.2, y + r * 0.62, x + i * r * 0.2, y + r * 0.82); g.lineStyle(0);
    g.fillStyle(P.mari, a); g.fillCircle(x, y - r * 0.62, r * 0.16);
  }
  /**
   * Draws DON ELMUENO in his form (and his glow on the additive layer): a real skeleton - paired forearm and shin
   * bones, knobbed joints, a ribcage, spine, pelvis and collarbones, finger bones and toes - with only a little of his
   * clothes over it. `k.noHead` (his skull is off: CABEZA LOCA, the intro), `k.noHat`, `k.noArms` (his forearms are
   * flying: BRAZOS VOLADORES) leave those parts out.
   */
  drawHim(g, gl, flash, t) {
    const K = this.k, j = this.joints(), f = K.form, en = this.energy(), d = K.dir, sc = K.size;
    g.setAlpha(K.alpha); gl.setAlpha(K.alpha);
    const nk = this.neonK ?? 1, neon = f === 'lord' ? [P.neonP, P.neonC, P.neonL] : null, ni = (i) => neon && (nk >= 1 || Math.random() < nk) && neon[i % 3];   // (neonK < 1: the neon flickering on, bone by bone)
    // his aura: warm and soft as a farmer, then brighter and wilder each act
    const auraR = 30 + en * 40 + this.act * 10;
    for (let i = 3; i > 0; i--) { gl.fillStyle(this.aura(), (0.03 + en * 0.05) * i * K.alpha); gl.fillCircle(j.chest.x, j.chest.y + 6, auraR + i * 10 + Math.sin(t * 0.15) * 4); }
    if (f === 'lord' && (this.capeK ?? 1) > 0) this.drawCape(g, gl, j, t);
    // the back leg and arm
    this.bone(g, j.hip, j.kn2, 5.4 * sc, gl, ni(1)); this.bone(g, j.kn2, j.ft2, 5.2 * sc, gl, ni(2), true);
    this.legCloth(g, j.hip, j.kn2, j.ft2, f, d, sc, false);
    this.foot(g, j.ft2, d, f);
    this.bone(g, j.s2, j.e2, 4.8 * sc, gl, ni(0));
    if (!K.noArms) { this.bone(g, j.e2, j.h2, 4.6 * sc, gl, ni(1), true); this.hand(g, j.h2, f, t, gl, false, j.e2, !!K.wp2); this.drawTool(g, gl, K.wp2, j.h2, j.tip2, j.sv2, t, true); }
    else this.stump(g, j.e2, f);
    this.armCloth(g, j.s2, j.e2, f, sc);
    this.drawTorso(g, gl, j, t, flash);
    // the front leg
    this.bone(g, j.hip, j.kn1, 5.4 * sc, gl, ni(2)); this.bone(g, j.kn1, j.ft1, 5.2 * sc, gl, ni(0), true);
    this.legCloth(g, j.hip, j.kn1, j.ft1, f, d, sc, true);
    this.foot(g, j.ft1, d, f);
    if (!K.noHead) this.drawHead(g, gl, j, t, flash);
    else this.neckStump(g, j, f, t);
    // the front arm
    this.bone(g, j.s1, j.e1, 4.8 * sc, gl, ni(1));
    this.armCloth(g, j.s1, j.e1, f, sc);
    if (f === 'lord') { this.poly(g, [{ x: j.s1.x - 12 * d, y: j.s1.y - 6 }, { x: j.s1.x + 14 * d, y: j.s1.y - 10 }, { x: j.s1.x + 12 * d, y: j.s1.y + 8 }, { x: j.s1.x - 8 * d, y: j.s1.y + 10 }], P.gold); this.poly(g, [{ x: j.s1.x, y: j.s1.y - 9 }, { x: j.s1.x + 4 * d, y: j.s1.y - 22 }, { x: j.s1.x + 8 * d, y: j.s1.y - 9 }], P.obs); }
    if (!K.noArms) { this.bone(g, j.e1, j.h1, 4.6 * sc, gl, ni(2), true); this.hand(g, j.h1, f, t, gl, true, j.e1, !!K.wp); this.drawTool(g, gl, K.wp, j.h1, j.tip, j.sv, t, false); }
    else this.stump(g, j.e1, f);
    if (this.fx.fists) this.drawFists(g, gl, j, t);
    if (flash) { g.fillStyle(0xffffff, 0.45); g.fillCircle(j.chest.x, j.chest.y, 30 * sc); g.fillCircle(j.head.x, j.head.y, 16 * sc); }
  }
  /** Where a forearm came off (BRAZOS VOLADORES): a jagged knob of bone with a wisp of marigold light. */
  stump(g, e, f) { const sc = this.k.size; this.dot(g, e.x, e.y, 3.4 * sc, f === 'lord' ? P.obs : P.bone); g.fillStyle(f === 'lord' ? P.neonP : P.mari, 0.8); g.fillCircle(e.x, e.y + 3, 2.2 * sc); }
  /** His neck with no skull on it: the top vertebra and a wisp of soul-light where his head should be. */
  neckStump(g, j, f, t) {
    const sc = this.k.size, ch = j.chest, h = j.head;
    for (let i = 1; i <= 2; i++) { const q = { x: lerp(ch.x, h.x, 0.2 + i * 0.18), y: lerp(ch.y, h.y, 0.2 + i * 0.18) }; this.dot(g, q.x, q.y, 2.6 * sc, f === 'lord' ? P.obs : P.bone); }
    const q = { x: lerp(ch.x, h.x, 0.6), y: lerp(ch.y, h.y, 0.6) }; this.flame(g, q.x, q.y - 2, 3 * sc, 10 * sc + Math.sin(t * 0.5) * 2, t, f === 'lord' ? P.neonP : P.mari);
  }
  /** The clothes on a leg by form: the farmer's rolled-up trousers (his shins bare), the luchador's tights and boots, the charro's trousers, the LORD's greave. */
  legCloth(g, hip, kn, ft, f, d, sc, front) {
    const at = (p, q, k) => ({ x: lerp(p.x, q.x, k), y: lerp(p.y, q.y, k) });
    if (f === 'farmer') { this.limb(g, at(hip, kn, 0.05), at(hip, kn, 0.72), 10 * sc, P.manta); this.limb(g, at(hip, kn, 0.7), at(hip, kn, 0.8), 10.5 * sc, 0xe0d6c0); if (front) { g.fillStyle(0xd8cdb4, 1); g.fillCircle(at(hip, kn, 0.45).x + d * 2, at(hip, kn, 0.45).y, 3 * sc); } }
    if (f === 'luchador') { this.limb(g, hip, at(hip, kn, 0.9), 10 * sc, 0x1a1020); this.limb(g, at(kn, ft, 0.5), ft, 8.5 * sc, 0xd8202a); if (front) { g.lineStyle(2, P.gold, 1); g.lineBetween(hip.x, hip.y + 3, kn.x, kn.y); g.lineStyle(0); } }
    if (f === 'charro') { this.limb(g, hip, kn, 10 * sc, 0x1a1418); this.limb(g, kn, at(kn, ft, 0.55), 8.5 * sc, 0x1a1418); if (front) for (let q = 0.15; q < 1; q += 0.25) { g.fillStyle(0xd8d8e0, 1); g.fillCircle(lerp(hip.x, kn.x, q) + d * 4, lerp(hip.y, kn.y, q), 1.6); } }
    if (f === 'lord') { this.limb(g, at(kn, ft, 0.35), at(kn, ft, 0.8), 7 * sc, 0x2a1a10); if (front) { g.fillStyle(P.gold, 1); g.fillCircle(kn.x, kn.y, 4.5 * sc); } }
  }
  /** The clothes on an upper arm: the farmer's short torn sleeve, the charro's jacket sleeve to the elbow. */
  armCloth(g, s, e, f, sc) {
    const at = (k) => ({ x: lerp(s.x, e.x, k), y: lerp(s.y, e.y, k) });
    if (f === 'farmer') { this.limb(g, s, at(0.5), 10.5 * sc, P.manta); for (let i = 0; i < 3; i++) { const q = at(0.5); g.fillStyle(P.manta, 1); g.fillTriangle(q.x - 5 + i * 4, q.y, q.x - 2 + i * 4, q.y, q.x - 3.5 + i * 4, q.y + 4); } }
    if (f === 'charro') { this.limb(g, s, at(0.85), 10 * sc, 0x1a1418); g.lineStyle(1.5, 0xd8d8e0, 1); g.lineBetween(s.x, s.y + 2, at(0.85).x, at(0.85).y + 2); g.lineStyle(0); }
  }
  /**
   * His torso: the clothes behind his bones, then the bones - the far ribs, a spine of vertebrae, a pelvis with its
   * holes, the near ribs curving round to the sternum, collarbones to his shoulders, his heart-flame inside - then the
   * clothes in front (the farmer's open shirt and sarape, the luchador's belt, the charro's open jacket, the LORD's gorget).
   */
  drawTorso(g, gl, j, t, flash) {
    const K = this.k, f = K.form, d = K.dir, sc = K.size, hip = j.hip, ch = j.chest;
    const ax = (ch.x - hip.x), ay = (ch.y - hip.y), L = Math.hypot(ax, ay) || 1, ux = ax / L, uy = ay / L, nx = -uy * d, ny = ux * d;
    const at = (k, s) => ({ x: hip.x + ax * k + nx * s * sc, y: hip.y + ay * k + ny * s * sc });
    const bc = f === 'lord' ? P.obs : P.bone, lord = f === 'lord', ncol = (i) => [P.neonP, P.neonC, P.neonL][i % 3];
    const stroke = (pts, w, col) => { g.lineStyle(w + 3, INK, 1); g.strokePoints(pts, false); g.lineStyle(w, col, 1); g.strokePoints(pts, false); g.lineStyle(0); };
    const rib = (k0, len, sh, col) => [at(k0, -7 + sh), at(k0 + 0.02, -1 + sh), at(k0 - 0.04 * len, 6 * len + sh), at(k0 - 0.1 * len, 9.5 * len + sh)];
    // behind the bones
    if (f === 'farmer') this.poly(g, [at(0.05, -15), at(0.05, -6), at(1.0, -7), at(1.0, -14)], P.manta);
    if (f === 'charro') this.poly(g, [at(0.5, -16), at(0.5, -7), at(1.03, -8), at(1.04, -15)], 0x1a1418);
    // the far ribs, darker
    for (let i = 0; i < 5; i++) stroke(rib(0.9 - i * 0.09 + 0.02, 1 - i * 0.08, -2), 2.2 * sc, lord ? 0x1a1020 : P.bone2);
    // the pelvis: a wing with its hole, the sacrum
    this.poly(g, [at(0.16, -13), at(0.17, 5), at(0.04, 12), at(-0.1, 7), at(-0.09, -10)], bc);
    g.fillStyle(INK, 1); g.fillEllipse(at(0.02, 2).x, at(0.02, 2).y, 6 * sc, 5 * sc); g.fillCircle(at(0.1, -6).x, at(0.1, -6).y, 1.6 * sc);
    // the spine: vertebrae with their spurs out the back
    for (let i = 0; i < 9; i++) { const q = at(0.08 + i * 0.11, -7), sp = at(0.06 + i * 0.11, -11.5); g.fillStyle(INK, 1); g.fillTriangle(q.x, q.y - 2, q.x, q.y + 2, sp.x, sp.y); g.fillCircle(q.x, q.y, 3.3 * sc + 1.5); g.fillStyle(bc, 1); g.fillCircle(q.x, q.y, 3.3 * sc); if (lord) { gl.fillStyle(ncol(i), 0.35); gl.fillCircle(q.x, q.y, 4 * sc); } }
    // his heart: a marigold flame inside the ribs (bigger as he's energized; neon for the LORD)
    const en = this.energy(), hk = lord ? 1.3 : 0.4 + en * 0.8, hc = at(0.68, 2);
    if (!K.noHeart) {
      this.flame(g, hc.x, hc.y + 5, 4.5 * sc * hk, 11 * sc * hk, t, lord ? P.neonP : P.mari); gl.fillStyle(lord ? P.neonP : P.mari, 0.25 + en * 0.3); gl.fillCircle(hc.x, hc.y, 11 * sc * hk);
      if (this.bx.dance) { this.flame(g, hc.x, hc.y + 6, 7 * sc, 22 * sc, t, P.mari); gl.fillStyle(P.mari, 0.55); gl.fillCircle(hc.x, hc.y, 22 * sc); }   // (DANZA MACABRA: the real one's heart blazes)
    } else { g.fillStyle(INK, 1); g.fillCircle(hc.x, hc.y, 4 * sc); }                                  // (a false dancer: a cold, empty heart)
    // the near ribs, curving round from the spine to the sternum
    for (let i = 0; i < 5; i++) { const pts = rib(0.9 - i * 0.09, 1 - i * 0.08, 0); stroke(pts, 2.6 * sc, bc); if (lord) { gl.lineStyle(3, ncol(i), 0.45); gl.strokePoints(pts, false); gl.lineStyle(0); g.lineStyle(1, ncol(i), 1); g.strokePoints(pts, false); g.lineStyle(0); } }
    this.limb(g, at(0.95, 9), at(0.6, 9.5), 3.4 * sc, bc); g.fillStyle(bc, 1); g.fillTriangle(at(0.62, 7.5).x, at(0.62, 7.5).y, at(0.62, 11).x, at(0.62, 11).y, at(0.52, 9.5).x, at(0.52, 9.5).y);   // the sternum
    // collarbones out to the shoulders, and the shoulder balls
    const cb = at(0.98, 7); this.limb(g, cb, j.s2, 2.6 * sc, bc); this.limb(g, cb, j.s1, 2.6 * sc, bc);
    this.dot(g, j.s2.x, j.s2.y, 3.4 * sc, bc); this.dot(g, j.s1.x, j.s1.y, 3.6 * sc, bc);
    // in front of the bones
    if (lord) {
      this.poly(g, [at(0.9, -14), at(0.9, 14), at(1.04, 12), at(1.04, -12)], P.obs);                    // the obsidian gorget and its gold sun-skull
      this.dot(g, at(0.97, 3).x, at(0.97, 3).y, 4.5 * sc, P.gold); g.fillStyle(INK, 1); g.fillCircle(at(0.98, 1).x, at(0.98, 1).y, 1.2); g.fillCircle(at(0.98, 5).x, at(0.98, 5).y, 1.2);
      this.poly(g, [at(0.02, -14), at(0.02, 14), at(-0.25, 10), at(-0.3, -6)], 0x5a1a8a);                  // a purple waist sash
      g.lineStyle(2, P.gold, 1); g.lineBetween(at(0.02, -14).x, at(0.02, -14).y, at(0.02, 14).x, at(0.02, 14).y); g.lineStyle(0);
      return;
    }
    if (f === 'farmer') {
      const wv = Math.sin(t * 0.12) * 1.5;                                                                     // his old manta shirt hangs open over his ribs
      this.poly(g, [at(1.0, 9), at(0.99, 14), at(0.4, 16 + wv), at(0.44, 12 + wv)], P.manta, 0.97);
      this.poly(g, [at(1.03, -9), at(1.03, 11), at(0.93, 6), at(0.92, -5)], 0xd8302a);                       // the red bandana
      const sar = [P.red, P.mari, P.teal, P.yellow, P.pink, P.green];                                          // the sarape over his far shoulder, stripes and fringe
      for (let i = 0; i < 6; i++) { const k0 = 1.0 - i * 0.08; this.poly(g, [at(k0, -15 + i * 0.6), at(k0, -9 + i * 0.6), at(k0 - 0.09, -5 + i), at(k0 - 0.09, -11 + i)], sar[i], 1, 1); }
      for (let i = 0; i < 6; i++) { const p0 = at(0.5, -9 + i * 1.2); g.lineStyle(1, sar[i], 1); g.lineBetween(p0.x, p0.y, p0.x - ux * 6, p0.y - uy * 6 + 4); g.lineStyle(0); }
      this.poly(g, [at(0.07, -15), at(0.07, 15), at(-0.12, 14), at(-0.12, -14)], P.manta);                    // the waist of his trousers and a rope belt
      g.fillStyle(0x8a5a2a, 1); g.fillPoints([at(0.06, -15), at(0.06, 15), at(0.0, 15), at(0.0, -15)], true);
      return;
    }
    if (f === 'luchador') {
      this.poly(g, [at(0.04, -15), at(0.04, 15), at(-0.12, 13), at(-0.12, -13)], P.gold);                     // the champion's belt (just his, no titles), a marigold buckle
      this.marigold(g, at(-0.04, 0).x, at(-0.04, 0).y, 6 * sc);
      g.fillStyle(this.world === 'dead' ? P.teal : P.pink, 1); for (const s of [-10, 10]) { const q = at(-0.04, s); g.fillCircle(q.x, q.y, 2.5); }
      return;
    }
    // the CHARRO: the front of his open black jacket with silver embroidery and buttons; a sash; the bow tie
    this.poly(g, [at(0.55, 10), at(0.58, 15), at(1.04, 14), at(1.02, 9)], 0x1a1418);
    g.lineStyle(1.5, 0xd8d8e8, 1); { const a0 = at(0.6, 11), a1 = at(1.0, 12), a2 = at(0.7, 14.5); g.lineBetween(a0.x, a0.y, a1.x, a1.y); g.lineBetween(a0.x, a0.y, a2.x, a2.y); } g.lineStyle(0);
    for (let i = 0; i < 3; i++) { const q = at(0.66 + i * 0.12, 12.5); g.fillStyle(0xe8e8f0, 1); g.fillCircle(q.x, q.y, 1.8); }
    this.poly(g, [at(0.04, -15), at(0.04, 15), at(-0.1, 13), at(-0.1, -13)], P.red);
    this.poly(g, [at(1.05, 4), at(1.05, 14), at(0.95, 9)], P.red);
  }
  /** His jaw while one of his lines is being typed out (it clacks open and shut as he talks), else 0. */
  talkJaw() { const S = this.sub; return S && S.who === 'DON ELMUENO' && S.t < S.text.length / 1.6 + 4 ? Math.abs(Math.sin(this.t * 0.55)) : 0; }
  /** His neck (three vertebrae up from his chest) and his skull, from the rig. */
  drawHead(g, gl, j, t, flash) {
    const K = this.k, f = K.form, sc = K.size, ch = j.chest, h = j.head;
    for (let i = 1; i <= 3; i++) { const q = { x: lerp(ch.x, h.x, 0.18 + i * 0.16), y: lerp(ch.y, h.y, 0.18 + i * 0.16) }; this.dot(g, q.x, q.y, 2.5 * sc, f === 'lord' ? P.obs : P.bone); }
    if ((f === 'farmer' || f === 'charro') && !K.noHat) this.drawSombrero(g, j, f, true);
    if (f === 'lord' && (this.crownK ?? 1) > 0) this.drawCrown(g, gl, j, t, true);
    this.skull(g, gl, h, K.p.lean + K.p.head, K.dir, sc, f, t, K.jaw || this.talkJaw());
    if ((f === 'farmer' || f === 'charro') && !K.noHat) this.drawSombrero(g, j, f, false);
    if (f === 'lord' && (this.crownK ?? 1) > 0) this.drawCrown(g, gl, j, t, false);
  }
  /**
   * A skull at h, turned by `tilt` (0 = upright), facing `d`: a cranium with a seam, a cheekbone, a deep eye socket
   * with its burning eye-light, an upside-down-heart nose, a row of upper teeth and a lower jaw on its hinge that opens
   * by `jaw` (0..1) with its own teeth; painted by form - sugar-skull flowers (farmer, charro), the luchador mask over
   * the top (his jaw bare under it), neon war paint on black bone (the LORD). Also his thrown skull (CABEZA LOCA).
   */
  skull(g, gl, h, tilt, d, sc, f, t, jaw) {
    const ux = Math.sin(tilt) * d, uy = -Math.cos(tilt), rx = Math.cos(tilt) * d, ry = Math.sin(tilt);
    const P2 = (fw, up) => ({ x: h.x + rx * fw * sc + ux * up * sc, y: h.y + ry * fw * sc + uy * up * sc });
    const bc = f === 'lord' ? P.obs : P.bone, en = this.energy(), lord = f === 'lord';
    // the lower jaw first (behind), on its hinge, with its teeth
    const ja = clamp(jaw, 0, 1) * 0.55, ca = Math.cos(ja), sa = Math.sin(ja), hx = -2, hy = -4;
    const J = (fw, up) => { const x = fw - hx, y = up - hy; return P2(hx + x * ca + y * sa, hy - x * sa + y * ca); };
    this.poly(g, [J(-4, -2), J(-2, -11), J(7, -13), J(12, -10), J(12, -7), J(3, -7)], bc);
    g.fillStyle(lord ? P.neonC : 0xfff8e8, 1); for (let i = 0; i < 4; i++) { const q = J(4.5 + i * 2.1, -7.6); g.fillRect(q.x - 0.9, q.y - 1.2, 1.8, 2.2); }
    if (jaw > 0.2) { const m = J(8, -9); g.fillStyle(INK, 1); g.fillCircle(m.x, m.y, 1.5 * sc); }
    // the cranium and the face plate
    const c0 = P2(-1, 3), r = 13 * sc;
    g.fillStyle(INK, 1); g.fillCircle(c0.x, c0.y, r + 2);
    this.poly(g, [P2(3, 9), P2(13, 5), P2(14, -2), P2(12, -6.5), P2(1, -6.5)], bc);
    g.fillStyle(bc, 1); g.fillCircle(c0.x, c0.y, r);
    g.lineStyle(1, lord ? 0x2a1a3a : P.bone2, 1); g.beginPath(); { const a0 = P2(-12, 6), a1 = P2(-6, 12), a2 = P2(-2, 10), a3 = P2(3, 15); g.moveTo(a0.x, a0.y); g.lineTo(a1.x, a1.y); g.lineTo(a2.x, a2.y); g.lineTo(a3.x, a3.y); } g.strokePath(); g.lineStyle(0);   // the seam
    // paint by form
    if (f === 'luchador') {
      const m1 = this.world === 'dead' ? P.teal : P.pink, m2 = this.world === 'dead' ? P.purple : P.teal;
      g.fillStyle(m1, 1); g.fillCircle(c0.x, c0.y, r); this.poly(g, [P2(3, 9), P2(13, 5), P2(14, -1), P2(2, -1)], m1, 1, 1);
      this.poly(g, [P2(1, 7), P2(10, 9), P2(13, 3), P2(10, -1), P2(2, 0)], m2, 1, 1);
      g.lineStyle(2, P.gold, 1); g.beginPath(); g.arc(P2(6, 3).x, P2(6, 3).y, 7 * sc, 0, Math.PI * 2); g.strokePath(); g.lineStyle(0);
      for (let i = 0; i < 3; i++) { const b = P2(-11, 7 - i * 5); g.lineStyle(1, INK, 1); g.lineBetween(b.x - 3, b.y, b.x + 3, b.y + 2); g.lineStyle(0); }
      this.poly(g, [P2(-4, 15), P2(3, 15), P2(0, 21)], P.gold, 1, 1);
    } else if (lord) {
      for (let i = 0; i < 6; i++) { const q0 = P2(-7 + i * 3, 12), q1 = P2(-7 + i * 3, 6); g.lineStyle(1.5, [P.neonP, P.neonC, P.neonL][i % 3], 1); g.lineBetween(q0.x, q0.y, q1.x, q1.y); g.lineStyle(0); }
    } else for (let i = 0; i < 5; i++) { const q = P2(-3 + i * 2.2, 13); g.fillStyle([P.pink, P.teal, P.mari, P.yellow, P.purple][i], 1); g.fillCircle(q.x, q.y, 1.6 * sc); }
    // the cheekbone
    { const a0 = P2(1, -2.5), a1 = P2(6, -3.5), a2 = P2(10, -2); g.lineStyle(1.2, INK, 0.8); g.beginPath(); g.moveTo(a0.x, a0.y); g.lineTo(a1.x, a1.y); g.lineTo(a2.x, a2.y); g.strokePath(); g.lineStyle(0); }
    // the eye sockets (the far one half turned away), flowered on a sugar skull, and the eye-light
    const e = P2(6, 3), eyeCol = lord ? (this.world === 'dead' ? P.neonC : P.neonP) : P.mari2;
    if (f !== 'luchador') for (let i = 0; i < 7; i++) { const q = i / 7 * Math.PI * 2; g.fillStyle(lord ? [P.neonP, P.neonC][i % 2] : [P.pink, P.teal, P.yellow][i % 3], 1); g.fillCircle(e.x + Math.cos(q) * 6.4 * sc, e.y + Math.sin(q) * 6.4 * sc, 1.7 * sc); }
    g.fillStyle(INK, 1); g.fillEllipse(e.x, e.y, 10 * sc, 11 * sc);
    const eb = P2(-2, 3); g.fillStyle(INK, 1); g.fillEllipse(eb.x, eb.y, 5 * sc, 9 * sc);
    const glowR = (1.8 + en * 2 + this.act * 0.5 + (this.eyeFlare || 0) * 0.15) * sc;
    gl.fillStyle(eyeCol, 0.45 + en * 0.3); gl.fillCircle(e.x, e.y, glowR * 2.8);
    g.fillStyle(eyeCol, 1); g.fillCircle(e.x, e.y, glowR); g.fillStyle(0xffffff, 1); g.fillCircle(e.x + d, e.y - 1, glowR * 0.45);
    if (lord || this.act >= 2) { const fl = P2(6, 9); this.flame(g, fl.x, fl.y + 4, 2.5 * sc, 9 * sc + Math.sin(t * 0.4) * 2, t, eyeCol); }
    // the nose: an upside-down heart of dark
    const n = P2(11.5, -1); g.fillStyle(INK, 1); g.fillCircle(n.x - 1.1 * sc, n.y - 0.5, 1.4 * sc); g.fillCircle(n.x + 1.1 * sc, n.y - 0.5, 1.4 * sc); g.fillTriangle(n.x - 2.4 * sc, n.y - 0.2, n.x + 2.4 * sc, n.y - 0.2, n.x, n.y + 2.6 * sc);
    // the upper teeth along the bottom of the face
    for (let i = 0; i < 5; i++) { const q = P2(3 + i * 2.2, -6.6); g.fillStyle(INK, 1); g.fillRect(q.x - 1.3, q.y - 1.6, 2.6, 3.4); g.fillStyle(lord ? P.neonC : 0xfff8e8, 1); g.fillRect(q.x - 0.8, q.y - 1.1, 1.6, 2.4); }
  }
  /** His sombrero (`back` = the brim behind his head first): the farmer's wide straw hat with a red band, or the charro's black felt with silver. */
  drawSombrero(g, j, f, back) {
    const K = this.k, sc = K.size, h = j.head, tilt = (K.p.lean + K.p.head) * 0.7, ux = Math.sin(tilt) * K.dir, uy = -Math.cos(tilt), rx = -uy, ry = ux;
    const at = (w, up) => ({ x: h.x + rx * w * sc + ux * up * sc, y: h.y + ry * w * sc + uy * up * sc });
    const char = f === 'charro', brim = char ? 0x1a1418 : P.straw, brim2 = char ? 0x2a2228 : P.straw2, W = char ? 40 : 34;
    if (back) { this.poly(g, [at(-W, 9), at(W, 9), at(W - 6, 13), at(0, 15), at(-W + 6, 13)], brim2); return; }
    this.poly(g, [at(-W, 9), at(-W + 4, 5), at(0, 7), at(W - 4, 5), at(W, 9), at(W - 6, 12), at(-W + 6, 12)], brim);   // the brim's front
    this.poly(g, [at(-12, 9), at(-10, 24), at(-4, 30), at(4, 30), at(10, 24), at(12, 9)], brim);                // the crown of the hat
    if (char) { g.lineStyle(1.5, 0xd8d8e8, 1); for (let k = -1; k <= 1; k += 2) { const a = at(k * 24, 8), b = at(k * 34, 9); g.lineBetween(a.x, a.y, b.x, b.y); } g.lineStyle(0); const bd = at(0, 12); g.fillStyle(0xd8d8e8, 1); g.fillRect(bd.x - 11, bd.y - 1.5, 22, 3); }
    else { const bd = at(0, 12); g.fillStyle(INK, 1); g.fillRect(bd.x - 12, bd.y - 3, 24, 6); g.fillStyle(P.red, 1); g.fillRect(bd.x - 11, bd.y - 2, 22, 4); g.fillStyle(brim2, 1); for (let k = -8; k <= 8; k += 4) { const q = at(k, 20); g.fillRect(q.x - 1, q.y - 3, 2, 6); } }
  }
  /** The LORD's crown (`back`: the spikes behind first): a wild ring of obsidian spikes, gold, neon gems, marigold-fire tips; flames trailing. */
  drawCrown(g, gl, j, t, back) {
    const K = this.k, sc = K.size, h = j.head, tilt = K.p.lean + K.p.head, ux = Math.sin(tilt) * K.dir, uy = -Math.cos(tilt), rx = -uy, ry = ux;
    const at = (w, up) => ({ x: h.x + rx * w * sc + ux * up * sc, y: h.y + ry * w * sc + uy * up * sc });
    const spikes = [[-15, 30, 0.9], [-9, 40, 1], [-3, 30, 0.8], [3, 46, 1.2], [9, 32, 0.9], [15, 42, 1.1]];
    if (back) { for (const [w, hgt] of [[-18, 24], [0, 34], [18, 26]]) this.poly(g, [at(w - 4, 10), at(w + 1, hgt + 6 + Math.sin(t * 0.1 + w) * 2), at(w + 5, 10)], 0x2a1a3a); return; }
    this.poly(g, [at(-16, 9), at(16, 9), at(15, 15), at(-15, 15)], P.gold);
    spikes.forEach(([w, hgt, s], i) => {
      const tip = at(w * s, hgt + Math.sin(t * 0.12 + i) * 2);
      this.poly(g, [at(w - 3, 14), tip, at(w + 3, 14)], P.obs, 1, 1.5);
      const col = [P.neonP, P.neonC, P.neonL][i % 3];
      g.lineStyle(1, col, 1); g.lineBetween(at(w, 15).x, at(w, 15).y, tip.x, tip.y); g.lineStyle(0);
      this.flame(g, tip.x, tip.y + 3, 2.5 * sc, 9 * sc, t + i * 7, P.mari); gl.fillStyle(P.mari, 0.3); gl.fillCircle(tip.x, tip.y, 6 * sc);
    });
    const gem = at(0, 12); this.dot(g, gem.x, gem.y, 3.5 * sc, this.world === 'dead' ? P.neonC : P.neonP); gl.fillStyle(this.world === 'dead' ? P.neonC : P.neonP, 0.5); gl.fillCircle(gem.x, gem.y, 9 * sc);
  }
  /** The LORD's cape: a long tattered black-violet cape from his shoulders, streaming back with his speed, its edge traced in neon. */
  drawCape(g, gl, j, t) {
    const K = this.k, d = K.dir, sc = K.size, s1 = j.s1, s2 = j.s2, flow = Math.sin(t * 0.08) * 6, back = -d;
    const bottom = Math.max(j.ft1.y, j.ft2.y) - 6, mid = (s1.x + s2.x) / 2;
    const pts = [{ x: s2.x - d * 4, y: s2.y - 4 }, { x: s1.x + d * 2, y: s1.y - 6 }];
    for (let i = 0; i <= 6; i++) { const k = i / 6; pts.push({ x: mid + back * (20 + k * 34) * sc + Math.sin(t * 0.15 + i) * 5 + flow, y: lerp(s1.y + 10, bottom, 0.6 + k * 0.4) + (i % 2 ? -10 : 4) }); }
    pts.push({ x: mid + back * 4, y: bottom });
    this.poly(g, pts, 0x24102e);
    g.lineStyle(2, this.world === 'dead' ? P.neonC : P.neonP, 1); g.strokePoints(pts.slice(2), false); g.lineStyle(0);
    gl.lineStyle(6, this.world === 'dead' ? P.neonC : P.neonP, 0.25); gl.strokePoints(pts.slice(2), false); gl.lineStyle(0);
  }
  /**
   * A foot: bone - a heel knob, the long bones of the foot and three toes - in huaraches for the farmer (a woven sole
   * and a strap), red boots for the luchador, black boots with a silver spur for the charro, gold-banded black bone for the LORD.
   */
  foot(g, ft, d, f) {
    const sc = this.k.size;
    if (f === 'luchador' || f === 'charro') {
      const col = f === 'luchador' ? 0xd8202a : 0x1a1418;
      this.poly(g, [{ x: ft.x - 5 * d * sc, y: ft.y - 6 * sc }, { x: ft.x + 11 * d * sc, y: ft.y - 3 * sc }, { x: ft.x + 12 * d * sc, y: ft.y }, { x: ft.x - 6 * d * sc, y: ft.y }], col);
      if (f === 'charro') { g.fillStyle(0xd8d8e8, 1); g.fillCircle(ft.x - 7 * d * sc, ft.y - 3 * sc, 2.5 * sc); }
      return;
    }
    const col = f === 'lord' ? P.obs : P.bone;
    if (f === 'farmer') { g.fillStyle(INK, 1); g.fillRect(Math.min(ft.x - 7 * d * sc, ft.x + 13 * d * sc), ft.y - 2.5, 20 * sc, 3); g.fillStyle(0x8a5a2a, 1); g.fillRect(Math.min(ft.x - 6 * d * sc, ft.x + 12 * d * sc), ft.y - 2, 18 * sc, 2); }
    this.limb(g, { x: ft.x - 3 * d * sc, y: ft.y - 4 * sc }, { x: ft.x + 7 * d * sc, y: ft.y - 2.5 * sc }, 3.4 * sc, col);
    this.dot(g, ft.x - 4 * d * sc, ft.y - 3.4 * sc, 2.6 * sc, col);
    for (let i = 0; i < 3; i++) this.dot(g, ft.x + (8.5 + i * 1.6) * d * sc, ft.y - (3.4 - i * 0.9) * sc, 1.3 * sc, col);
    if (f === 'farmer') { g.lineStyle(1.5, 0x8a5a2a, 1); g.lineBetween(ft.x - 3 * d * sc, ft.y - 5 * sc, ft.x + 5 * d * sc, ft.y - 1); g.lineStyle(0); }
    if (f === 'lord') { g.fillStyle(P.gold, 1); g.fillRect(ft.x - 1 * sc, ft.y - 5 * sc, 4 * sc, 2); }
  }
  /**
   * A hand of bones at the end of the forearm (from the elbow e): a little palm and four two-jointed fingers, curled
   * round whatever he holds (`holding`), and a thumb; the luchador's wrist tape; the LORD's glow.
   */
  hand(g, h, f, t, gl, front, e, holding) {
    const sc = this.k.size, col = f === 'lord' ? P.obs : P.bone, a0 = Math.atan2(h.y - e.y, h.x - e.x), d = this.k.dir;
    if (f === 'luchador') { const q = { x: h.x - Math.cos(a0) * 4 * sc, y: h.y - Math.sin(a0) * 4 * sc }; this.limb(g, q, { x: q.x - Math.cos(a0) * 4, y: q.y - Math.sin(a0) * 4 }, 6.5 * sc, 0xffffff); }
    const segs = [];
    for (let i = 0; i < 4; i++) {
      const sp = (i - 1.5) * 0.22, c = holding ? 1.35 : 0.3 + i * 0.1, b0 = { x: h.x + Math.cos(a0 + sp) * 3 * sc, y: h.y + Math.sin(a0 + sp) * 3 * sc };
      const b1 = { x: b0.x + Math.cos(a0 + sp) * 4 * sc, y: b0.y + Math.sin(a0 + sp) * 4 * sc }, b2 = { x: b1.x + Math.cos(a0 + sp + c * d) * 3.4 * sc, y: b1.y + Math.sin(a0 + sp + c * d) * 3.4 * sc };
      segs.push([b0, b1], [b1, b2]);
    }
    const th = { x: h.x + Math.cos(a0 - 0.9 * d) * 5 * sc, y: h.y + Math.sin(a0 - 0.9 * d) * 5 * sc }; segs.push([h, th]);
    g.lineStyle(3.6 * sc, INK, 1); for (const [p, q] of segs) g.lineBetween(p.x, p.y, q.x, q.y);
    g.lineStyle(0); this.dot(g, h.x, h.y, 3 * sc, col);
    g.lineStyle(1.8 * sc, col, 1); for (const [p, q] of segs) g.lineBetween(p.x, p.y, q.x, q.y); g.lineStyle(0);
    if (f === 'lord' && !this.fx.fists) { gl.fillStyle(front ? P.neonP : P.neonC, 0.3); gl.fillCircle(h.x, h.y, 8 * sc); }
  }
  /** What a hand holds: the machete, the hoe, the sickle, a corn cob, a flaming spirit dagger. */
  drawTool(g, gl, wp, h, tip, sv, t, back) {
    if (!wp) return;
    const sc = this.k.size, nx = -sv.y, ny = sv.x;
    if (wp === 'machete') {
      this.limb(g, h, { x: h.x + sv.x * 10 * sc, y: h.y + sv.y * 10 * sc }, 5 * sc, 0x5a2a1a);
      const b0 = { x: h.x + sv.x * 10 * sc, y: h.y + sv.y * 10 * sc };
      this.poly(g, [{ x: b0.x + nx * 3, y: b0.y + ny * 3 }, { x: tip.x + nx * 5, y: tip.y + ny * 5 }, { x: tip.x - nx * 1, y: tip.y - ny * 1 }, { x: b0.x - nx * 3, y: b0.y - ny * 3 }], 0xd8dce8);
      g.lineStyle(1, 0xffffff, 1); g.lineBetween(b0.x + nx * 2, b0.y + ny * 2, tip.x + nx * 3, tip.y + ny * 3); g.lineStyle(0);
    } else if (wp === 'hoe') {
      this.limb(g, { x: h.x - sv.x * 18 * sc, y: h.y - sv.y * 18 * sc }, tip, 4 * sc, 0x9a6a34);
      this.poly(g, [{ x: tip.x - nx * 2, y: tip.y - ny * 2 }, { x: tip.x + nx * 18 * sc, y: tip.y + ny * 18 * sc }, { x: tip.x + nx * 16 * sc + sv.x * 8, y: tip.y + ny * 16 * sc + sv.y * 8 }, { x: tip.x + sv.x * 6, y: tip.y + sv.y * 6 }], 0x8a8a98);
    } else if (wp === 'sickle') {
      this.limb(g, h, { x: h.x + sv.x * 10, y: h.y + sv.y * 10 }, 4 * sc, 0x5a2a1a);
      g.lineStyle(6, INK, 1); g.beginPath(); g.arc(tip.x + nx * 8, tip.y + ny * 8, 12 * sc, Math.atan2(sv.y, sv.x) - 2.6, Math.atan2(sv.y, sv.x) + 0.4); g.strokePath();
      g.lineStyle(3, 0xd8dce8, 1); g.beginPath(); g.arc(tip.x + nx * 8, tip.y + ny * 8, 12 * sc, Math.atan2(sv.y, sv.x) - 2.6, Math.atan2(sv.y, sv.x) + 0.4); g.strokePath(); g.lineStyle(0);
    } else if (wp === 'cob') {
      g.fillStyle(INK, 1); g.fillEllipse(tip.x, tip.y, 12 * sc, 22 * sc); g.fillStyle(P.yellow, 1); g.fillEllipse(tip.x, tip.y, 9 * sc, 19 * sc);
      g.fillStyle(0xe8a820, 1); for (let i = -2; i <= 2; i++) g.fillRect(tip.x - 3, tip.y + i * 4, 6, 1);
      this.poly(g, [{ x: h.x, y: h.y }, { x: h.x - 8, y: h.y + 6 }, { x: tip.x - 5, y: tip.y + 6 }], 0x6aba4a, 1, 1);
    } else if (wp === 'dagger') {
      const col = back ? P.neonC : P.neonP;                                                    // a bone hilt and a blade of spirit flame
      this.limb(g, { x: h.x - sv.x * 6, y: h.y - sv.y * 6 }, { x: h.x + sv.x * 6, y: h.y + sv.y * 6 }, 4 * sc, P.bone);
      this.limb(g, { x: h.x + sv.x * 6 - nx * 7, y: h.y + sv.y * 6 - ny * 7 }, { x: h.x + sv.x * 6 + nx * 7, y: h.y + sv.y * 6 + ny * 7 }, 3 * sc, P.gold);
      const b0 = { x: h.x + sv.x * 8, y: h.y + sv.y * 8 };
      g.fillStyle(col, 0.95); g.fillTriangle(b0.x + nx * 5, b0.y + ny * 5, b0.x - nx * 5, b0.y - ny * 5, tip.x, tip.y);
      g.fillStyle(0xffffff, 0.95); g.fillTriangle(b0.x + nx * 2, b0.y + ny * 2, b0.x - nx * 2, b0.y - ny * 2, tip.x - sv.x * 8, tip.y - sv.y * 8);
      for (let i = 0; i < 3; i++) { const q = 0.3 + i * 0.25, fx = lerp(b0.x, tip.x, q) + nx * Math.sin(t * 0.5 + i) * 4, fy = lerp(b0.y, tip.y, q) + ny * Math.sin(t * 0.5 + i) * 4; g.fillStyle(col, 0.7); g.fillCircle(fx, fy, 2.5); }
      gl.lineStyle(10, col, 0.3); gl.lineBetween(b0.x, b0.y, tip.x, tip.y); gl.lineStyle(0);
    }
  }
  /** SUPERCHARGED FISTS: his hands burn as huge spirit fists (pink and cyan neon flame) while `fx.fists` is set. */
  drawFists(g, gl, j, t) {
    const F = this.fx.fists, s = (F.k || 1) * this.k.size;
    for (const [h, col] of [[j.h1, P.neonP], [j.h2, P.neonC]]) {
      for (let i = 0; i < 5; i++) this.flame(g, h.x + (i - 2) * 4 * s, h.y + 6 * s, 5 * s, (18 + (i % 2) * 8) * s, t + i * 5, col);
      this.dot(g, h.x, h.y, 11 * s, P.obs); g.fillStyle(col, 1); for (let i = -1; i <= 1; i++) g.fillRect(h.x - 9 * s, h.y + i * 4 * s - 1, 18 * s, 2);
      gl.fillStyle(col, 0.45); gl.fillCircle(h.x, h.y, 24 * s);
    }
  }
  /** An afterimage: his bones as a flat silhouette in a colour, fading. */
  drawGhost(g, gh) {
    const a = gh.life / 12 * 0.5, J = gh.j, w = 6 * gh.size;
    for (const [p, q] of [[J.hip, J.chest], [J.chest, J.head], [J.s1, J.e1], [J.e1, J.h1], [J.s2, J.e2], [J.e2, J.h2], [J.hip, J.kn1], [J.kn1, J.ft1], [J.hip, J.kn2], [J.kn2, J.ft2]]) { g.lineStyle(w, gh.col, a); g.lineBetween(p.x, p.y, q.x, q.y); }
    g.lineStyle(0); g.fillStyle(gh.col, a); g.fillCircle(J.head.x, J.head.y, 13 * gh.size);
  }
}

/** The select / boss-card picture of THE ROAD TO MICTLAN: a dusk sky, the milpa, a marigold path, his sombrero'd skull. */
export function drawMictlanPreview(g, x, y, w, h) {
  [0x4a2a7a, 0x9a3a8a, 0xe8607a, 0xff9a4a].forEach((c, i, A) => { g.fillStyle(c, 1); g.fillRect(x, y + i * h * 0.6 / A.length, w, h * 0.6 / A.length + 1); });
  g.fillStyle(0xffc23a, 1); g.fillCircle(x + w * 0.3, y + h * 0.6, h * 0.16);
  g.fillStyle(0x3e1e4a, 1); g.fillRect(x, y + h * 0.56, w, h * 0.12);
  for (let i = 0; i < 12; i++) { g.fillStyle(0x3e8a32, 1); g.fillRect(x + i * w / 12, y + h * 0.5 - (i % 3) * 3, 2, h * 0.2); }
  g.fillStyle(0x6a4028, 1); g.fillRect(x, y + h * 0.68, w, h * 0.32);
  for (let i = 0; i < 8; i++) { g.fillStyle(P.mari, 1); g.fillCircle(x + 4 + i * w / 8, y + h * 0.7, 2); }
  const cx = x + w * 0.66, cy = y + h * 0.4;
  g.fillStyle(INK, 1); g.fillCircle(cx, cy, h * 0.13 + 1); g.fillStyle(P.bone, 1); g.fillCircle(cx, cy, h * 0.13);
  g.fillStyle(INK, 1); g.fillCircle(cx - h * 0.05, cy, h * 0.04); g.fillCircle(cx + h * 0.05, cy, h * 0.04);
  g.fillStyle(P.mari2, 1); g.fillCircle(cx - h * 0.05, cy, h * 0.015); g.fillCircle(cx + h * 0.05, cy, h * 0.015);
  g.fillStyle(P.straw, 1); g.fillEllipse(cx, cy - h * 0.1, h * 0.5, h * 0.08); g.fillRect(cx - h * 0.08, cy - h * 0.22, h * 0.16, h * 0.12);
  g.fillStyle(P.red, 1); g.fillRect(cx - h * 0.08, cy - h * 0.13, h * 0.16, 2);
}

for (const [file, Mix] of [['elmuenoMoves.js', ElmuenoMoves], ['elmuenoCinema.js', ElmuenoCinema], ['elmuenoBones.js', ElmuenoBones]]) {
  for (const key of Object.getOwnPropertyNames(Mix.prototype)) {
    if (key === 'constructor') continue;
    if (Object.prototype.hasOwnProperty.call(ElmuenoBossStage.prototype, key)) throw new Error('elmuenoBossStage: ' + file + ' redefines ' + key);
    ElmuenoBossStage.prototype[key] = Mix.prototype[key];
  }
}

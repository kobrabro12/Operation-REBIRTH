// LIMIT: the scrapyard kid with two chainsaws and an engine for a heart (an original anime-style fighter; a TEST
// FIGHTER for now). Built round his engine: REV - every saw hit he lands (and holding neutral special) revs it up
// through three GEARS, and every saw special GRINDS (hits over and over) faster the higher the gear. At full REV his
// down special is IGNITION: he becomes THE CHAINSAW DEMON (`LIMIT_DEMON`, below) - heavier, harder hitting, shrugging
// off light hits, with a moveset of its own - running on FUEL that burns away every second and comes back with every
// hit it lands. When the fuel runs dry the engine STALLS: he's thrown back to himself, smoking, slow for a moment.
// Data only - stats, sheets, every move's numbers. Boxes are [x, y, w, h] from his feet facing right (negative y = up).
// Art: tools/sprites/limit_draw.py + tools/sprites/trio_moves.py ('limit' / 'limit_demon'); code: fighterSaw.js.
import { DEFAULT_GRAB } from './common.js';
import { NU } from './nu.js';
import { tuned } from './moveTune.js';
import { LT_MOVES } from './ltMoves.js';
import { LT_DEMON_MOVES } from './ltDemonMoves.js';

// his drawn costumes (tools/sprites/limit_draw.py LOOKS; each has its own CHAINSAW DEMON too) - BootScene loads them per match
export const SETS = ['hazmat', 'oni', 'frost', 'rider', 'gold'];
/** A costume -> its sheet keys, for `costumeSheets` (`pre` = 'lt' or 'lt_demon'). */
const costumes = (pre) => Object.fromEntries(SETS.map((s) => [s, Object.fromEntries(['idle', 'run', 'jump', 'fall', 'moves'].map((k) => [k, pre + '_' + s + '_' + k]))]));

// his colours: engine orange on black, a hot core
export const PAL_SAW = { outline: 0x2a0c02, deep: 0xa03a0a, mid: 0xf06a14, light: 0xffa83a, core: 0xfff0a0, shade: 0x26242c, void: 0x060508, accent: 0xff4a0a };

// a grind tick (one bite of the chain): small, low, holds them on the saw
const TICK = { dmg: 1.4, angle: 20, base: 1.1, growth: 0, noCut: true };

export const LIMIT = {
  id: 'limit',
  name: 'LIMIT',
  sheets: { idle: 'lt_idle', run: 'lt_run', jump: 'lt_jump', fall: 'lt_fall', moves: 'lt_moves' },
  costumeSheets: costumes('lt'),
  runCycle: [0, 8],
  moveAnims: LT_MOVES, movesOrigin: [56 / 112, 95 / 104],
  originY: 59 / 64,
  handOffset: { x: 18, y: -30 },
  portrait: [16, 0, 36, 32],
  fxColor: 0xf06a14,
  swingSfx: 'swing',
  pal: PAL_SAW,
  body: { w: 20, h: 52 },
  headTop: 60,
  tagY: 70,
  weight: 1.0,                      // a wiry kid with a heavy engine on his back: middleweight
  walkSpeed: 3.7, runAccel: 0.8, groundFriction: 0.6,
  airSpeed: 2.9, airAccel: 0.27, airFriction: 0.04,
  jumpV: -9.2, shortHopV: -6.0, doubleJumpV: -8.6,

  // TAUNT (1): both saws raised overhead and revved twice, then one pointed at them
  taunt: { name: 'FULL THROTTLE', frames: 70, lines: ['WANNA HEAR IT SCREAM?', 'VROOOM!', 'COME GET CUT.', 'TOP GEAR!'],
    sounds: [[18, 'saw', 0.5, 1.0], [30, 'saw', 0.5, 1.2], [48, 'putt', 0.4, 1]] },

  moves: {
    ...DEFAULT_GRAB,
    ...tuned(NU.moves, { dmg: 0.82, kb: 0.96, reach: 10 }),   // (NU's normals with saws for hands: more reach; a little lighter, since the TWIN SAW bite follows every one that lands)
    // ---- specials (fighterSaw.js: `show: true`)
    // REV & RIP (neutral): both saws raised and REVVED - HOLD special to keep revving (REV climbs `rev` a frame; hold
    // too long at full REV and the engine OVERHEATS in his face: `overheat`) - then thrust ahead together: they bite
    // and GRIND (a tick every `every[gear]` frames from `grindFrom` to `grindTo`, holding them on the chain) and the
    // last bite throws them (`final`).
    neutralB: { frames: 44, show: true, landLag: 8, chargeAt: 10, maxCharge: 150, rev: 0.9, grindFrom: 14, grindTo: 30,
      box: [8, -46, 50, 32], tick: TICK, final: { dmg: 5, angle: 36, base: 4.4, growth: 4.8 },
      overheat: { after: 50, self: 8, r: 56, hit: { dmg: 10, angle: 60, base: 5.0, growth: 4.0, radial: true } } },
    // SAW SKID (side): he dives low and skids along the floor, both saws dragged ahead throwing sparks (grinding from
    // `grindFrom` to `grindTo`), then springs into a rising X-cut that launches (the hit at 29). Once in the air.
    sideB: { frames: 44, show: true, landLag: 10, skid: 5.6, grindFrom: 8, grindTo: 26, box: [4, -24, 48, 24], tick: TICK,
      hits: [{ from: 29, to: 32, box: [-4, -70, 50, 66], dmg: 7, angle: 72, base: 4.6, growth: 4.6 }] },
    // EXHAUST ROCKET (up): the engine BACKFIRES and blasts him up spinning heels over head, saws out like a buzz
    // blade (grinding all round him, `r`); helpless after
    upb: { frames: 46, show: true, landLag: 12, riseFrom: 8, riseTo: 32, rise: 9.6, drift: 2.2, r: 40, tick: { ...TICK, angle: 80 },
      grindFrom: 8, grindTo: 32, final: { dmg: 5, angle: 70, base: 4.2, growth: 4.0 } },
    // GROUND SAW (down): both saws driven into the floor at his feet - the floor throws up sparks and splinters while
    // they grind through (12-28), then a last kick up of debris that pops them up. In the air: a plunging dive.
    downB: { frames: 40, show: true, landLag: 8, plungeAt: 12, grindFrom: 12, grindTo: 28, sink: 9, box: [-30, -22, 82, 24], tick: { ...TICK, angle: 70 },
      final: { dmg: 4, angle: 80, base: 4.6, growth: 3.6 } },
    // FATAL BLOW's opening (fighterSaw.js ltFatalStep): the wind-up (armoured) and the lunge - if a foe is in `box`
    // between `from` and `to`, the cinematic plays
    fatal: { frames: 40, show: true, landLag: 14, from: 14, to: 26, speed: 9, box: [-6, -56, 60, 56], armor: { from: 0, to: 26, taken: 0.5 } },
    // IGNITION (down at full REV): the transformation - the engine chokes, catches, and takes him (`swapAt`): a
    // blast of fire round him (`blast`) and the DEMON cut-in (the world holds `cutLen` frames)
    ignite: { frames: 56, show: true, swapAt: 40, cutLen: 50, armor: { from: 0, to: 56, taken: 0.5 }, blast: { dmg: 6, angle: 50, base: 5.4, growth: 3.0, r: 70 } },
  },

  // REV: `max`; landed saw hits add `perHit` (a grind tick `perTick`), being hit takes `hurt` x the damage;
  // `gears` = where 2nd and 3rd gear start; each gear's grind interval `every` (frames between bites) and bonus
  // damage `bonus` (x). `idleDecay` a frame once `idleAfter` frames pass without revving.
  // FUEL (the demon): `max`, burns `drain` a frame, every hit landed refuels `perHit`; `stall` = frames he's slowed
  // (x `stallSpeed`) after the engine dies. ARMOUR: as the demon, hits under `armour`% don't make him flinch.
  // TWIN SAW: both his hands are chainsaws - every normal that lands is followed `delay` frames later by a bite from the
  // other saw: `dmg` x the hit's damage, `kb` x its knockback.
  show: { kind: 'saw',
    rev: { max: 100, perHit: 7, perTick: 2.2, hurt: 0.6, gears: [34, 67], every: [6, 4, 3], bonus: [1, 1.06, 1.12], idleAfter: 240, idleDecay: 0.12 },
    fuel: { max: 100, drain: 0.16, perHit: 3.2, stall: 100, stallSpeed: 0.7 }, armour: 7,
    twin: { delay: 4, dmg: 0.45, kb: 1.0 } },

  // FATAL BLOW: LAST GEAR (like a fighting game's desperation move). Ready once he's at `at`% (in stamina: `hpFrac` of
  // his health left); O fires it instead of his Limit (the Limit gauge keeps its charge). The lunge (move `fatal`)
  // connects -> the cinematic (`len` frames, shots starting at `shots`; the three slow cuts at `cuts`, each `cut`; the
  // uppercut `final` when it's over) and he comes out of it as the demon with `fuel` of a tank. Lands once a match; a
  // miss can be tried again after `retry` frames.
  fatal: {
    at: 100, hpFrac: 0.3, retry: 480, len: 252, shots: { rev: 34, cuts: 70, ignite: 150, finish: 196 }, cuts: [84, 104, 124], impact: 6,
    cut: { dmg: 6, angle: 40, base: 0, growth: 0, noCut: true }, final: { dmg: 14, angle: 80, base: 9.5, growth: 6.4 }, fuel: 60,
  },

  // Limit: REDLINE. He hits the rev limiter - the sky burns red - becomes the demon if he isn't one (and tops its
  // fuel up), and tears through every foe near him, lunge after lunge from one to the next (each bite holds them),
  // then brings both saws down in one huge chop. One foe: 8 x 2 x 1.5 + 16 = 40% and a huge launch.
  limit: {
    name: 'REDLINE', type: 'redline', frames: 150,
    goAt: 46, every: 10, lunges: 8, bites: 2, chopAt: 136,
    range: { x: 320, y: 220 },
    bite: { dmg: 1.5, angle: 70, base: 0.6, growth: 0, stun: 60, noCut: true },
    final: { dmg: 16, angle: 50, base: 8.0, growth: 7.2 },
    colors: PAL_SAW,
  },
};

// ---- THE CHAINSAW DEMON. IGNITION turns him into this (fighterSaw.js swaps `this.def`), REDLINE does too; the fuel
// running out turns him back. Heavier and slower to throw around, longer, harder saws, and its own specials.
// Art: trio_moves.py 'limit_demon' -> public/assets/fighters/limit/demon/.
export const LIMIT_DEMON = {
  ...LIMIT,
  name: 'LIMIT (DEMON)',
  sheets: { idle: 'lt_demon_idle', run: 'lt_demon_run', jump: 'lt_demon_jump', fall: 'lt_demon_fall', moves: 'lt_demon_moves' },
  costumeSheets: costumes('lt_demon'),
  moveAnims: LT_DEMON_MOVES,
  fxColor: 0xff4a0a,
  weight: 1.28,
  walkSpeed: 3.9, runAccel: 0.9,
  jumpV: -9.0, shortHopV: -5.8, doubleJumpV: -8.4,
  // TAUNT: it beats its chest - the furnace flares - and ROARS
  taunt: { name: 'ROAR', frames: 70, lines: ['RRRAAAGH!', 'MORE!', 'FEED IT!'], sounds: [[16, 'clang', 0.4, 0.6], [28, 'clang', 0.4, 0.6], [38, 'roar', 0.6, 1.3]] },
  moves: {
    ...DEFAULT_GRAB,
    ...tuned(NU.moves, { dmg: 1.05, kb: 1.08, reach: 16 }),   // (the demon's saw hands: longer and much harder, TWIN SAW on top)
    // SAW STORM (neutral): the front saw's chain flung off as a spinning ring of red-hot teeth: it flies out, hangs
    // there grinding (`bites` every `every`), then whips back to its hand
    neutralB: { frames: 34, show: true, landLag: 8, throwAt: 12,
      ring: { speed: 7.5, slow: 0.86, hang: 26, back: 7, r: 16, every: 6, bites: 5, tick: { dmg: 1.8, angle: 30, base: 1.4, growth: 0, noCut: true }, final: { dmg: 4, angle: 40, base: 4.2, growth: 4.0 } } },
    // DEMON RUSH (side): it throws itself forward flat out, both saws first, goring through everything in the way
    // (6-24); press special again before `chainBy` and it rushes once more
    sideB: { frames: 36, show: true, landLag: 10, rushFrom: 6, rushTo: 24, speed: 9.2, chainFrom: 18, chainBy: 32, box: [0, -44, 56, 34],
      every: 4, tick: { dmg: 2, angle: 24, base: 1.4, growth: 0, noCut: true }, final: { dmg: 6, angle: 38, base: 5.4, growth: 5.2 } },
    // HELL ENGINE (up): the stacks roar and it rises on a column of fire, spinning, saws out; helpless after
    upb: { frames: 46, show: true, landLag: 12, riseFrom: 6, riseTo: 34, rise: 10.4, drift: 2.6, r: 48, tick: { dmg: 1.8, angle: 82, base: 1.4, growth: 0, noCut: true },
      grindFrom: 6, grindTo: 34, every: 4, final: { dmg: 6, angle: 70, base: 5.0, growth: 4.6 } },
    // FATAL BLOW's opening (fighterSaw.js ltFatalStep): the wind-up (armoured) and the lunge - if a foe is in `box`
    // between `from` and `to`, the cinematic plays
    fatal: { frames: 40, show: true, landLag: 14, from: 14, to: 26, speed: 9, box: [-6, -56, 60, 56], armor: { from: 0, to: 26, taken: 0.5 } },
    // HELL DIVE (down): both saws overhead, then down with its whole body - a slam that splits the floor (`slamAt`),
    // fire bursting up out of the crack either side (`pillars`); in the air it drops like a stone first
    downB: { frames: 42, show: true, landLag: 10, slamAt: 16, sink: 11, r: 64, slam: { dmg: 12, angle: 70, base: 6.0, growth: 5.4 },
      pillars: { at: [6, 12], gap: 46, r: 26, hit: { dmg: 6, angle: 85, base: 4.6, growth: 3.4 } } },
  },
};
LIMIT.demon = LIMIT_DEMON;
LIMIT_DEMON.base = LIMIT;
LIMIT_DEMON.demon = null;

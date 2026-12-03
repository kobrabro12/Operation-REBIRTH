// NULL: the swordsman with no shadow (Mason's character sheet "Project: Null"). A katana fighter built round CUTS:
// every attack of his that lands leaves a glowing cut on the foe (up to five - SEVER, `show.sever`), his hits land
// harder on a cut-up foe, and his down special NULL sheathes the blade - CLICK - and every cut on every foe opens at
// once. Five cuts = ERASED. His Limit ZERO stops the world.
// Data only - stats, sheets, every move's numbers. Boxes are [x, y, w, h] from his feet facing right (negative y = up).
// Art: tools/sprites/null_draw.py + tools/sprites/trio_moves.py; code: fighterNull.js; effects: src/fx/sfSlash.js (the
// violet blade arcs and cuts), src/fx/sfMovement.js (the Sprite Fusion dash) and src/fx/sfMagic.js (the black hole).
import { DEFAULT_GRAB } from './common.js';
import { NU } from './nu.js';
import { tuned } from './moveTune.js';
import { NL_MOVES } from './nlMoves.js';

// his colours: black and violet
export const PAL_VOID = { outline: 0x06040c, deep: 0x3e2080, mid: 0xa060ff, light: 0xd8b8ff, core: 0xffffff, shade: 0x1e1832, void: 0x06040c, accent: 0xc89aff };

// his five costumes (null_draw.py LOOKS): DOT MATRIX, NIGHT CARTRIDGE, WORLD WARRIOR, CRYSTAL HERO, ASHEN
export const SETS = ['dotmatrix', 'cartridge', 'warrior', 'crystal', 'ashen'];

export const NULL = {
  id: 'null',
  name: 'NULL',
  sheets: { idle: 'nl_idle', run: 'nl_run', jump: 'nl_jump', fall: 'nl_fall', moves: 'nl_moves' },
  costumeSheets: Object.fromEntries(SETS.map((s) => [s, Object.fromEntries(['idle', 'run', 'jump', 'fall', 'moves'].map((k) => [k, 'nl_' + s + '_' + k]))])),
  runCycle: [0, 8],
  moveAnims: NL_MOVES, movesOrigin: [56 / 112, 95 / 104],
  originY: 59 / 64,
  handOffset: { x: 14, y: -34 },
  portrait: [16, 0, 36, 32],
  fxColor: 0xa060ff,
  swingSfx: 'swing',
  pal: PAL_VOID,
  body: { w: 20, h: 52 },
  headTop: 60,
  tagY: 70,
  weight: 0.94,                     // a swordsman: quick, not heavy
  walkSpeed: 3.2, runAccel: 0.65, groundFriction: 0.6,
  airSpeed: 3.0, airAccel: 0.28, airFriction: 0.04,
  jumpV: -9.4, shortHopV: -6.2, doubleJumpV: -8.8,

  // TAUNT (1): a flourish - the blade spun round his hand twice, then pointed at them
  taunt: { name: 'FLOURISH', frames: 72, lines: ['...', 'YOU WERE NEVER HERE.', 'NOTHING TO SEE.', 'ZERO.', 'ALREADY CUT.'],
    sounds: [[14, 'whoosh', 0.3, 1.6], [24, 'whoosh', 0.3, 1.9], [34, 'whoosh', 0.3, 2.1], [56, 'shing', 0.4, 1.4]] },

  moves: {
    ...DEFAULT_GRAB,
    ...tuned(NU.moves, { dmg: 1.02, kb: 1, reach: 8 }),   // (the katana: a little more reach)
    // ---- specials (fighterNull.js: `show: true`)
    // RAPID SLASHES (neutral): five quick cuts that hold them, then a last cut that sends them. Counts as TWO cuts.
    neutralB: { frames: 40, show: true, multi: true, cuts: 2, landLag: 8, hits: [
      ...[4, 8, 12, 16, 20].map((f) => ({ from: f, to: f + 1, box: [4, -50, 46, 44], dmg: 2, angle: 30, base: 1.1, growth: 0, stun: 12 })),
      { from: 26, to: 28, box: [2, -58, 54, 52], dmg: 6, angle: 38, base: 3.4, growth: 4.4 },
    ] },
    // DASH STRIKE (side): sinks low, then a flat lunge `dist` px straight through them (he can't be hit mid-dash) -
    // a straight cut opens along the path behind him. Counts as TWO cuts. Once per airtime.
    sideB: { frames: 32, show: true, cuts: 2, landLag: 10, dashAt: 4, dashFor: 9, dist: 112,
      hits: [{ from: 4, to: 13, box: [-12, -46, 40, 42], dmg: 7, angle: 35, base: 3.0, growth: 4.2 }] },
    // VOID ASCENT (up): a rising cut - he goes up with the blade, a crescent of violet over his head. Helpless after.
    upb: { frames: 36, show: true, riseAt: 5, riseV: -11.2, drift: 1.6,
      hits: [{ from: 5, to: 14, box: [-16, -76, 44, 70], dmg: 9, angle: 82, base: 4.2, growth: 4.6 }] },
    // NULL (down): he sheathes his blade - slowly - and at the CLICK every cut on every foe opens at once: `per` damage
    // a cut, knockback growing with the count. FIVE cuts = ERASED: a huge launch. No cuts out: a small burst round him.
    downB: { frames: 36, show: true, clickAt: 26, landLag: 6,
      per: { dmg: 3, angle: 50, base: 2.2, growth: 1.1 },          // (base + growth grow with the cut count: x n)
      erase: { dmg: 8, angle: 45, base: 6.8, growth: 7.6 },         // five cuts: added on top of the cuts' own damage
      empty: { dmg: 4, angle: 70, base: 3.0, growth: 2.0, r: 46 } },
  },

  // SEVER: the cuts he leaves. `max` a foe; they fade `fade` frames after the last one; every cut on a foe makes his
  // hits on them land `bonus` harder.
  show: { kind: 'null', sever: { max: 5, fade: 480, bonus: 0.05 } },

  // Limit: ZERO. He raises the blade and the world stops - grey-violet, everyone near him frozen where they stand and
  // drawn into the void that opens in front of him (零). A storm of cuts (each holds them). He's back where he started,
  // sheathing; the cuts freeze white; the screen cracks... CLICK - it shatters like glass. ERASED.
  // One foe: 10 x 2 + 22 = 42% and a huge launch.
  limit: {
    name: 'ZERO', type: 'zero', frames: 170,
    stopAt: 16, voidAt: 30, cutsAt: 48, every: 6, cuts: 10, backAt: 112, crackAt: 116, clickAt: 150,
    range: { x: 300, y: 220 }, pull: 0.06,
    cut: { dmg: 2, angle: 80, base: 0.6, growth: 0, stun: 90 },
    final: { dmg: 22, angle: 42, base: 7.8, growth: 7.4 },
    colors: PAL_VOID,
  },
};

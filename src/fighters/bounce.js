// BOUNCE: a springy mannequin who makes his own stage - ledges to grab, trampolines, springy walls, platforms to fling.
// A TEST FIGHTER for now. Light and floaty (`float`) with two jumps in the air, made to be fun: everything he makes is
// something to bounce off, and every bounce gives him his jumps and up special back.
// Art: Ozzbit Games' free "male hero template" (credit: Ozzbit Games - personal / non-commercial use, modifications
// allowed), redrawn at fighter size by tools/sprites/bounce_draw.py and animated by tools/sprites/trio_moves.py
// ('bounce'). Code: fighterBounce.js. Data only - stats, sheets, every move's numbers (boxes [x, y, w, h] from his feet
// facing right, negative y = up).
import { DEFAULT_GRAB } from './common.js';
import { NU } from './nu.js';
import { tuned } from './moveTune.js';
import { BN_MOVES } from './bnMoves.js';

// his colours: the template's own (cyan head, green top, salmon / magenta arms, blue legs)
export const PAL_BOUNCE = { outline: 0x000000, deep: 0x283584, mid: 0x66becb, light: 0xb8eef4, core: 0xffffff, shade: 0x5489b1, void: 0x0c1028, accent: 0x78a66c };

export const BOUNCE = {
  id: 'bounce',
  name: 'BOUNCE',
  sheets: { idle: 'bn_idle', run: 'bn_run', jump: 'bn_jump', fall: 'bn_fall', moves: 'bn_moves' },
  runCycle: [0, 8],
  moveAnims: BN_MOVES, movesOrigin: [56 / 112, 95 / 104],
  originY: 59 / 64,
  handOffset: { x: 16, y: -30 },
  portrait: [22, 2, 30, 30],
  fxColor: 0x66becb,
  swingSfx: 'swing',
  pal: PAL_BOUNCE,
  body: { w: 20, h: 52 },
  headTop: 60,
  tagY: 70,
  weight: 0.84,                     // light: he flies far - but he always has a way back
  walkSpeed: 3.5, runAccel: 0.85, groundFriction: 0.5,
  airSpeed: 3.4, airAccel: 0.34, airFriction: 0.03,
  jumpV: -9.2, shortHopV: -5.8, doubleJumpV: -8.6,
  // floaty: gentler gravity and a slower fall (Fighter.physics' `float`)
  float: { gravity: 0.78, maxFall: 5.4 },
  // jumps in the air (given back every landing and every bounce)
  airJumps: 2,

  // TAUNT (1): BOING BOING BOING - three hops in place, then TA-DA
  taunt: { name: 'BOING!', frames: 64, lines: ['BOING!', 'BOING BOING!', 'TA-DA!', 'SPRINGY!'],
    sounds: [[6, 'djump', 0.4, 1.2], [20, 'djump', 0.4, 1.3], [34, 'djump', 0.4, 1.4], [54, 'ding', 0.5, 1.4]] },

  moves: {
    ...DEFAULT_GRAB,
    ...tuned(NU.moves, { dmg: 0.9, kb: 0.95, reach: 0 }),
    // ---- specials (fighterBounce.js: `show: true`)
    // PLATFORM FLING (neutral): at `flingAt` a spinning plank flies - from the ground it skims forward (`ground`), from
    // the air it's slammed down at an angle (`air`, a spike). Where it lands on the stage it becomes a TRAMPOLINE.
    neutralB: { frames: 34, show: true, landLag: 6, flingAt: 14,
      ground: { vx: 7.2, vy: -2.4, gravity: 0.22, hit: { dmg: 9, angle: 40, base: 5.4, growth: 4.0 } },
      air: { vx: 4.6, vy: 5.2, gravity: 0.12, hit: { dmg: 10, angle: -40, base: 4.6, growth: 3.6 } } },
    // SPRING WALL (side): at `wallAt` a wall `h` tall (and in the air reaching `below` px under his feet) springs up `dist` in front of him for `life` frames, shoving
    // whoever is where it comes up (`pop`). In the air he WALL-JUMPS off it (`jumpV` up, `jumpVx` away; not again for
    // `again` frames); foes who touch it are sprung away (`spring`). Once per trip through the air.
    sideB: { frames: 30, show: true, landLag: 8, wallAt: 8, dist: 34, h: 74, below: 70, life: 300, again: 18, jumpV: 10.4, jumpVx: 6.2,
      pop: { dmg: 8, angle: 40, base: 6.0, growth: 4.2 }, spring: { dmg: 5, angle: 32, base: 6.4, growth: 2.4 } },
    // LEDGE HOP (up): a squash, then at `springAt` he springs up at `riseV` (the stick steers a little), headbutting
    // on the way (`hits`); at `ledgeAt` a LEDGE pops out `ledgeOut` px beside him, `ledgeUp` above his feet, `ledgeW`
    // wide - only he can grab it, climb it or stand on it, for `ledgeLife` frames. `ledges` per trip through the air,
    // `maxLedges` at once. Not helpless after.
    upb: { frames: 40, show: true, landLag: 8, springAt: 6, riseV: 10.6, ledgeAt: 14, ledgeOut: 34, ledgeUp: 18, ledgeW: 36, ledgeLife: 420, ledges: 2, maxLedges: 2,
      hits: [{ from: 6, to: 12, box: [-12, -72, 24, 26], dmg: 7, angle: 85, base: 5.6, growth: 3.4 }] },
    // TRAMPOLINE (down): at `padAt` he stamps a pad under his feet (on the ground, or hanging in mid-air - once per trip
    // through the air) and BOINGS off it at once (`launch` x the pad's `selfV`).
    downB: { frames: 26, show: true, landLag: 6, padAt: 10, launch: 0.85, hits: [{ from: 10, to: 13, box: [-24, -14, 48, 16], dmg: 6, angle: 75, base: 5.0, growth: 2.6 }] },
    // the TRAMPOLINES (PLATFORM FLING's landing makes them too): `w` wide, `life` frames, `max` at once; dropping onto
    // one bounces him up at `selfV` (x `fastFall` if he was fast-falling) and anyone else at `foeV`
    pad: { w: 46, life: 540, max: 2, selfV: 12.4, fastFall: 1.15, foeV: 8.6 },
    // a rebound somersault (off a pad or a wall): no hits; cancel it into anything from `free` frames in
    flip: { frames: 24, show: true, landLag: 2, free: 8 },
  },

  show: { kind: 'bounce' },

  // Limit: BOUNCE HOUSE. He balls up; at `launchAt` he shoots off at `speed` toward the nearest foe and ricochets round
  // a box `box` [half-width, height] over where he started - every rebound `speedUp` faster (up to `maxSpeed`) and bent
  // up to `bend` toward the nearest foe - hitting everyone within `r` (`hit`, again every `every` frames); at `slamAt`
  // he stamps straight down with a shockwave `slamR` wide (`slam`).
  limit: {
    name: 'BOUNCE HOUSE', type: 'bouncehouse', frames: 160,
    launchAt: 20, slamAt: 138, box: [300, 300], speed: 7, speedUp: 1.08, maxSpeed: 14, bend: 0.6, r: 26, every: 10,
    hit: { dmg: 4, angle: 70, base: 2.2, growth: 0, stun: 10 },
    slamR: 110, slam: { dmg: 16, angle: 80, base: 7.6, growth: 6.2 },
    colors: PAL_BOUNCE,
  },
};

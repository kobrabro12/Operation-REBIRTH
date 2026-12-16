// BOUNCE: a springy mannequin who makes his own stage - ledges to grab, trampolines, springy walls, platforms to fling.
// A TEST FIGHTER for now. Light and floaty (`float`) with two jumps in the air, made to be fun: everything he makes is
// something to bounce off, and every bounce gives him his jumps and up special back.
// Art: his ORIGINAL sprite sheet - Ozzbit Games' free "male hero template" (credit: Ozzbit Games - personal /
// non-commercial use, modifications allowed): its own frames, and new poses cut from them, by
// tools/sprites/bounce_sheet.py (pixels doubled). Code: fighterBounce.js. Data only - stats, sheets, every move's numbers (boxes [x, y, w, h] from his feet
// facing right, negative y = up).
import { BN_MOVES } from './bnMoves.js';

// his colours: the template's own (cyan head, green top, salmon / magenta arms, blue legs)
export const PAL_BOUNCE = { outline: 0x000000, deep: 0x283584, mid: 0x66becb, light: 0xb8eef4, core: 0xffffff, shade: 0x5489b1, void: 0x0c1028, accent: 0x78a66c };

export const BOUNCE = {
  id: 'bounce',
  name: 'BOUNCE',
  sheets: { idle: 'bn_idle', run: 'bn_run', jump: 'bn_jump', fall: 'bn_fall', moves: 'bn_moves' },
  // the template's own strips: idle 10, run 10 (all of it is the stride), jump / fall 4 (BN_SIZES: 112x104 strips, 184x192 moves)
  frameCounts: { idle: 10, run: 10, jump: 4, fall: 4 },
  runCycle: [0, 10],
  moveAnims: BN_MOVES, movesOrigin: [72 / 184, 152 / 192],
  originY: 96 / 104,
  handOffset: { x: 20, y: -36 },
  portrait: [40, 28, 32, 32],
  fxColor: 0x66becb,
  swingSfx: 'swing',
  pal: PAL_BOUNCE,
  body: { w: 22, h: 60 },
  headTop: 66,
  tagY: 76,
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
    sounds: [[4, 'djump', 0.4, 1.2], [12, 'djump', 0.4, 1.3], [20, 'djump', 0.4, 1.4], [30, 'ding', 0.5, 1.4]] },

  // Every normal is his own (the animations are cut from the template's frames - tools/sprites/bounce_sheet.py):
  // the template's PLANK combo, SPRING GLOVES on coils, a jack-in-the-box spring, a pogo stick.
  // (fx 'none': no generic swooshes - his animations carry their own slashes, springs and gloves)
  moves: {
    // SPRING HAND (grab): a short spring shoots his glove out to grab - long reach
    grab: { fx: 'none', frames: 26, grab: true, hits: [{ from: 4, to: 9, box: [12, -48, 50, 24] }] },
    throws: {
      forward: { dmg: 8, angle: 38, base: 4.2, growth: 4.6 },      // the glove sprung out again, punching them away
      back: { dmg: 9, angle: 140, base: 4.2, growth: 5.0 },        // turned round and sprung behind him
      up: { dmg: 8, angle: 90, base: 4.4, growth: 5.0 },           // the jack-in-the-box spring out of his head
      down: { dmg: 6, angle: 75, base: 3.0, growth: 2.6 },         // stamped down - they pop up off the floor
    },
    // ---- ground
    // PLANK SWIPE (jab): the template's own combo - a big swing of his plank with a white slash, the plank
    // crumbling to splinters after
    jab: { fx: 'none', frames: 30, hits: [{ from: 2, to: 8, box: [14, -64, 70, 60], dmg: 5, angle: 35, base: 3.2, growth: 3.0 }] },
    // SPRING GLOVE (forward tilt): a boxing glove on a coil shot out of his fist - long and fast
    ftilt: { fx: 'none', frames: 22, hits: [{ from: 5, to: 13, box: [20, -48, 62, 24], dmg: 8, angle: 32, base: 3.2, growth: 5.4 }] },
    // JACK-IN-THE-BOX (up tilt): a spring with a glove pops straight up out of his head
    utilt: { fx: 'none', frames: 22, hits: [{ from: 4, to: 13, box: [-14, -116, 28, 56], dmg: 7, angle: 88, base: 3.2, growth: 5.0 }] },
    // LOW PLANK (down tilt): the plank swept along the floor - trips them up
    dtilt: { fx: 'none', frames: 22, hits: [{ from: 4, to: 9, box: [16, -22, 76, 22], dmg: 6, angle: 24, base: 2.6, growth: 3.6 }] },
    // PLANK SURF (dash attack): jumps on his plank and surfs straight through them
    dashAttack: { fx: 'none', frames: 34, slide: { from: 4, to: 28, vx: 6.6 }, hits: [
      { from: 4, to: 11, box: [-4, -48, 44, 48], dmg: 9, angle: 62, base: 3.4, growth: 4.6 },
      { from: 12, to: 27, box: [-4, -44, 40, 44], dmg: 5, angle: 50, base: 2.6, growth: 3.0 },
    ] },
    // ---- smashes
    // MEGA SPRING GLOVE (forward smash): wound back, then a BIG glove on a long spring - huge reach
    fsmash: { fx: 'none', frames: 46, hits: [
      { from: 18, to: 25, box: [26, -54, 86, 30], dmg: 16, angle: 36, base: 4.2, growth: 7.6 },
      { from: 26, to: 29, box: [26, -54, 64, 30], dmg: 11, angle: 40, base: 3.4, growth: 6.0 },
    ] },
    // JACK-IN-THE-BOX (up smash): crouched on a spring, then sprung straight up, arms flung up
    usmash: { fx: 'none', frames: 44, hits: [
      { from: 14, to: 17, box: [-30, -100, 60, 100], dmg: 14, angle: 88, base: 4.0, growth: 7.6 },
      { from: 18, to: 27, box: [-26, -136, 52, 100], dmg: 12, angle: 88, base: 3.6, growth: 7.0 },
    ] },
    // DOUBLE SPRING (down smash): a stomp - a spring with a glove pops out of the floor on BOTH sides
    dsmash: { fx: 'none', frames: 44, hits: [
      { from: 16, to: 29, box: [34, -28, 42, 28], dmg: 13, angle: 30, base: 3.8, growth: 6.8 },
      { from: 16, to: 29, box: [-76, -28, 42, 28], dmg: 13, angle: 150, base: 3.8, growth: 6.8 },
    ] },
    // ---- aerials
    // SPRING BALL (neutral air): balled up, a full spin
    nair: { fx: 'none', frames: 24, landLag: 6, hits: [{ from: 2, to: 15, box: [-26, -60, 52, 58], dmg: 8, angle: 45, base: 3.0, growth: 4.0 }] },
    // PLANK CHOP (forward air): the plank swung over his head and down in front
    fair: { fx: 'none', frames: 26, landLag: 9, hits: [{ from: 4, to: 11, box: [10, -84, 72, 72], dmg: 10, angle: 42, base: 3.0, growth: 6.0 }] },
    // MULE KICK (back air): both feet shot out behind him
    bair: { fx: 'none', frames: 24, landLag: 9, hits: [{ from: 6, to: 11, box: [-58, -48, 46, 28], dmg: 12, angle: 145, base: 3.2, growth: 6.4 }] },
    // SPRING CLAP (up air): arms flung up through a slash over his head
    uair: { fx: 'none', frames: 24, landLag: 6, hits: [{ from: 4, to: 13, box: [-30, -112, 60, 52], dmg: 8, angle: 86, base: 3.0, growth: 5.6 }] },
    // POGO STOMP (down air): a pogo stick under him, driven down - a spike, and he BOUNCES off whoever it hits
    // (`pogo` up, his jumps back)
    dair: { fx: 'none', frames: 34, landLag: 12, pogo: 9.6, hits: [{ from: 8, to: 19, box: [-12, -4, 24, 34], dmg: 10, angle: -72, base: 3.0, growth: 4.2 }] },
    // ---- specials (fighterBounce.js: `show: true`)
    // BOUNCY BALL (neutral): an overarm throw at `throwAt` (in the air: down and forward, `airVy`). The ball bounces off
    // floors (`floor` of its speed, at least `minUp`), off his SPRING WALL (x`wallBoost`) and TRAMPOLINES (`padV` up) -
    // each of those adds `boost` to its damage (up to `maxBoost`) - and off whoever it hits (`offFoe` up; it can hit
    // them again after its next bounce). It pops after `bounces` floor bounces or `life` frames.
    neutralB: { fx: 'none', frames: 34, show: true, landLag: 6, throwAt: 14,
      ball: { vx: 5.6, vy: -3.6, airVy: 2.4, gravity: 0.3, r: 7, life: 240, bounces: 4, floor: 0.72, minUp: 3.4, offFoe: 5.4,
        padV: 9.4, wallBoost: 1.2, boost: 2, maxBoost: 6, hit: { dmg: 6, angle: 48, base: 4.0, growth: 3.4 } } },
    // SPRING WALL (side): at `wallAt` a wall `h` tall (and in the air reaching `below` px under his feet) springs up `dist` in front of him for `life` frames, shoving
    // whoever is where it comes up (`pop`). In the air he WALL-JUMPS off it (`jumpV` up, `jumpVx` away; not again for
    // `again` frames); foes who touch it are sprung away (`spring`). Once per trip through the air.
    sideB: { fx: 'none', frames: 30, show: true, landLag: 8, wallAt: 8, dist: 34, h: 74, below: 70, life: 300, again: 18, jumpV: 10.4, jumpVx: 6.2,
      pop: { dmg: 8, angle: 40, base: 6.0, growth: 4.2 }, spring: { dmg: 5, angle: 32, base: 6.4, growth: 2.4 } },
    // LEDGE HOP (up): a squash, then at `springAt` he springs up at `riseV` (the stick steers a little), headbutting
    // on the way (`hits`); at `ledgeAt` a LEDGE pops out `ledgeOut` px beside him, `ledgeUp` above his feet, `ledgeW`
    // wide - only he can grab it, climb it or stand on it, for `ledgeLife` frames. `ledges` per trip through the air,
    // `maxLedges` at once. Not helpless after.
    upb: { fx: 'none', frames: 40, show: true, landLag: 8, springAt: 6, riseV: 10.6, ledgeAt: 14, ledgeOut: 34, ledgeUp: 18, ledgeW: 36, ledgeLife: 420, ledges: 2, maxLedges: 2,
      hits: [{ from: 6, to: 12, box: [-14, -104, 28, 36], dmg: 7, angle: 85, base: 5.6, growth: 3.4 }] },
    // TRAMPOLINE (down): at `padAt` he stamps a pad under his feet (popping anyone standing on it - `stomp`, `stompW` wide) (on the ground, or hanging in mid-air - once per trip
    // through the air) and BOINGS off it at once (`launch` x the pad's `selfV`).
    downB: { fx: 'none', frames: 26, show: true, landLag: 6, padAt: 10, launch: 0.85, stompW: 52, stomp: { dmg: 6, angle: 75, base: 5.0, growth: 2.6 } },
    // the TRAMPOLINES: `w` wide, `life` frames, `max` at once; dropping onto
    // one bounces him up at `selfV` (x `fastFall` if he was fast-falling) and anyone else at `foeV`
    pad: { w: 46, life: 540, max: 2, selfV: 12.4, fastFall: 1.15, foeV: 8.6 },
    // a rebound somersault (off a pad or a wall): no hits; cancel it into anything from `free` frames in
    flip: { fx: 'none', frames: 24, show: true, landLag: 2, free: 8 },
  },

  show: { kind: 'bounce' },

  // Limit: SEE YA! A side swipe with his fist on fire (`lim_swipe`; it catches during `swipeAt`..+5, up to `reach` in
  // front). A whiff ends it. A catch (no damage): he carries them up into the sky (`rise` frames, `riseH` up, the box kept
  // between `skyMin` / `skyMax`), a box of spring walls `box` [half-width, half-height] goes up round them (`walls`),
  // the camera closes in on him - SEE YA! (`seeya`) - and he flings himself round the box through them `hits` times,
  // one every `every` frames (`hit` 2% each = 60%), the last one (`final`) launching them out of the sky.
  limit: {
    name: 'SEE YA!', type: 'seeya', frames: 9999,
    swipeAt: 14, reach: 80,
    rise: 40, riseH: 220, skyMin: -240, skyMax: -150, box: [170, 96], walls: 32, seeya: 44,
    hits: 30, every: 4, hit: { dmg: 2, angle: 90, base: 0.5, growth: 0, stun: 4 },
    final: { dmg: 2, angle: 62, base: 9.5, growth: 6.4 },
    colors: PAL_BOUNCE,
  },
};

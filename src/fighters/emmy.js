// EMMY: a young crystal witch (Mason's frames: a lavender-haired girl in a white horned hat, a blue gold-trimmed robe,
// red boots and a wand) and her CRYSTAL, which floats at her shoulder and fights with her. A TEST FIGHTER for now.
// Made to be fun to pick up and deep to master: the crystal can be left anywhere on the stage (SHARD TOSS), and then
// it ECHOES every normal she does from where it is, fires her PRISM BEAM from its own angle, is where SHARD STEP takes
// her and what CRYSTAL WARD calls back - but foes can hit it, and if they break it she's alone until it grows back.
// Art: her own idle and walk (tools/sprites/art/emmy/), the other poses made from them by tools/sprites/emmy_sheet.py;
// the crystal is FrakAssets' free "crystal dark" (credited). Code: fighterEmmy.js. Data only - stats, sheets, every
// move's numbers (boxes [x, y, w, h] from her feet facing right, negative y = up). `vfx` = [tick, kind, options]: the
// magic each move draws (fighterEmmy.js `emVfx`).
import { EM_MOVES } from './emMoves.js';

// her colours: the crystal's magenta / violet, her robe's blue and gold
export const PAL_EMMY = { outline: 0x1a0a2a, deep: 0x6a1a78, mid: 0xc02a8a, light: 0xff6ad0, core: 0xffe0f8, shade: 0x3a0f5a, void: 0x0c0418, accent: 0xffa303 };

export const EMMY = {
  id: 'emmy',
  name: 'EMMY',
  sheets: { idle: 'em_idle', run: 'em_run', jump: 'em_jump', fall: 'em_fall', moves: 'em_moves' },
  // her run strip = 'from idle' (2 frames) + her whole 24-frame walk cycle, which is what loops
  frameCounts: { idle: 10, run: 26, jump: 4, fall: 4 },
  runCycle: [2, 24],
  runRate: 2.4,                      // her walk cycle is long (24 frames): played 2.4x as fast so her steps keep up with her speed
  moveAnims: EM_MOVES, movesOrigin: [56 / 112, 95 / 104],
  originY: 61 / 64,
  handOffset: { x: 14, y: -21 },     // her wand hand (the end of her front sleeve)
  portrait: [20, 4, 26, 26],
  fxColor: 0xff6ad0,
  swingSfx: 'swing',
  pal: PAL_EMMY,
  body: { w: 20, h: 50 },
  headTop: 58,
  tagY: 66,
  weight: 0.86,                      // light: a caster, she wants her crystal between her and them
  walkSpeed: 3.3, runAccel: 0.7, groundFriction: 0.55,
  airSpeed: 3.0, airAccel: 0.28, airFriction: 0.035,
  jumpV: -9.6, shortHopV: -6.2, doubleJumpV: -9.0,

  // TAUNT (1): a twirl of the wand and a little bow, the crystal spinning round her
  taunt: { name: 'TWIRL', frames: 64, lines: ['SPARKLE!', 'TA-DA!', 'SHINE ON!', "DON'T BLINK."],
    sounds: [[6, 'swing', 0.3, 1.6], [20, 'swing', 0.3, 1.8], [38, 'ding', 0.5, 1.6]] },

  // THE CRYSTAL (fighterEmmy.js). It floats at her shoulder (`follow`: `back` px behind, `up` px over her feet, easing
  // `ease` a frame), takes `hp` damage before it SHATTERS (gone for `respawn` frames, then it grows back at her side).
  // ASSIST: when one of her normals lands while it's with her, it darts at them and strikes (`assist`), then waits
  // `assistCd` frames. ECHO: while it's posted somewhere, every normal she starts it repeats from where it is `echoDelay`
  // frames later, at `echoDmg` of the damage. Posted, it waits `postLife` frames, then floats home.
  crystal: { back: 20, up: 58, ease: 0.16, hp: 32, respawn: 360, postLife: 480, echoDelay: 6, echoDmg: 0.55, echoKb: 0.8,
    assist: { dmg: 3, angle: 72, base: 3.6, growth: 1.2, stun: 12 }, assistCd: 36, box: [14, 26] },

  moves: {
    // SPARK (jab): two flicks of the wand, a spark off the tip each time
    jab: { show: true, frames: 30, multi: true, fx: 'none', hits: [
      { from: 2, to: 5, box: [8, -40, 30, 26], dmg: 2, angle: 30, base: 1.2, growth: 0, stun: 10 },
      { from: 12, to: 16, box: [8, -42, 36, 30], dmg: 4, angle: 38, base: 3.2, growth: 3.4 },
    ], vfx: [[2, 'spark', { dx: 30, dy: -28, s: 0.7 }], [12, 'spark', { dx: 34, dy: -26, s: 1 }], [12, 'slash', { dx: 10, dy: -26, r: 24, a0: -70, a1: 40, thick: 3 }]] },
    // SHARD LANCE (forward tilt): a lance of crystal shoots out of the wand - long and fast
    ftilt: { show: true, frames: 22, fx: 'none', hits: [{ from: 6, to: 13, box: [14, -32, 62, 18], dmg: 8, angle: 34, base: 3.2, growth: 5.6 }],
      vfx: [[6, 'lance', { dx: 22, dy: -23, len: 58, life: 10 }]] },
    // STARFOUNTAIN (up tilt): stars thrown up off the wand in a fan over her head
    utilt: { show: true, frames: 22, fx: 'none', hits: [{ from: 4, to: 11, box: [-28, -98, 56, 52], dmg: 7, angle: 88, base: 3.0, growth: 5.4 }],
      vfx: [[4, 'fountain', { dx: 4, dy: -56, n: 7 }]] },
    // CRYSTAL CREEP (down tilt): a row of little crystals pops out of the floor in front of her - trips them
    dtilt: { show: true, frames: 22, fx: 'none', hits: [{ from: 4, to: 9, box: [10, -18, 64, 18], dmg: 6, angle: 22, base: 2.6, growth: 3.6 }],
      vfx: [[4, 'spikes', { xs: [18, 32, 46, 60], h: 12, w: 7, gap: 2 }]] },
    // PRISM GLIDE (dash attack): skates in on a trail of light, wand first
    dashAttack: { show: true, frames: 34, fx: 'none', slide: { from: 4, to: 24, vx: 6.8 }, hits: [
      { from: 6, to: 11, box: [0, -46, 40, 46], dmg: 9, angle: 60, base: 3.4, growth: 4.4 },
      { from: 12, to: 23, box: [0, -42, 36, 42], dmg: 5, angle: 50, base: 2.6, growth: 3.0 },
    ], vfx: [[4, 'trail', { life: 22 }], [6, 'spark', { dx: 30, dy: -26, s: 1.2 }]] },
    // CRYSTAL SPIRE (forward smash): the wand raised behind her, then brought down - a spire of crystal bursts up out of
    // the floor in front of her (and in the air, a burst of shards)
    fsmash: { show: true, frames: 46, fx: 'none', hits: [
      { from: 18, to: 23, box: [26, -84, 48, 84], dmg: 16, angle: 50, base: 4.4, growth: 7.6 },
      { from: 24, to: 29, box: [26, -70, 48, 70], dmg: 10, angle: 55, base: 3.4, growth: 5.8 },
    ], vfx: [[6, 'charge', { dx: 6, dy: -52, life: 12 }], [18, 'spikes', { xs: [34, 50, 66], h: 70, w: 15, gap: 3, big: true }], [18, 'shake', { k: 6 }]] },
    // LIGHT PILLAR (up smash): crouched, then up on her toes - a pillar of crystal light straight up over her
    usmash: { show: true, frames: 44, fx: 'none', hits: [
      { from: 14, to: 19, box: [-22, -150, 44, 150], dmg: 15, angle: 90, base: 4.2, growth: 7.4 },
      { from: 20, to: 29, box: [-20, -150, 40, 120], dmg: 6, angle: 88, base: 3.0, growth: 4.0 },
    ], vfx: [[4, 'charge', { dx: 0, dy: -10, life: 10 }], [14, 'pillar', { dx: 0, h: 150, w: 34, life: 18 }]] },
    // SHATTER RING (down smash): the wand driven into the floor - crystals burst out on both sides
    dsmash: { show: true, frames: 44, fx: 'none', hits: [
      { from: 14, to: 21, box: [10, -40, 58, 40], dmg: 13, angle: 32, base: 3.8, growth: 6.8 },
      { from: 14, to: 21, box: [-68, -40, 58, 40], dmg: 13, angle: 148, base: 3.8, growth: 6.8 },
    ], vfx: [[4, 'charge', { dx: 14, dy: -30, life: 10 }], [14, 'spikes', { xs: [20, 36, 52, -20, -36, -52], h: 34, w: 11, gap: 2, big: true }], [14, 'shake', { k: 5 }]] },
    // ORBIT (neutral air): the wand spun all the way round her, a ring of sparkles
    nair: { show: true, frames: 24, landLag: 6, fx: 'none', hits: [{ from: 2, to: 17, box: [-30, -56, 60, 56], dmg: 8, angle: 45, base: 3.0, growth: 4.0 }],
      vfx: [[2, 'ring', { r: 30, life: 18 }]] },
    // CRESCENT (forward air): a crystal crescent slashed from over her head down in front
    fair: { show: true, frames: 26, landLag: 9, fx: 'none', hits: [{ from: 4, to: 11, box: [6, -72, 50, 66], dmg: 10, angle: 42, base: 3.0, growth: 6.0 }],
      vfx: [[4, 'slash', { dx: 4, dy: -32, r: 36, a0: -110, a1: 70, thick: 6, big: true }]] },
    // BACKLASH (back air): a burst of light out behind her - strong
    bair: { show: true, frames: 24, landLag: 9, fx: 'none', hits: [{ from: 4, to: 11, box: [-54, -46, 44, 32], dmg: 12, angle: 145, base: 3.2, growth: 6.4 }],
      vfx: [[4, 'burst', { dx: -30, dy: -30, s: 1.4 }]] },
    // STARBURST (up air): the wand swept up - a starburst over her head
    uair: { show: true, frames: 24, landLag: 6, fx: 'none', hits: [{ from: 2, to: 11, box: [-30, -100, 60, 50], dmg: 8, angle: 86, base: 3.0, growth: 5.6 }],
      vfx: [[2, 'slash', { dx: 0, dy: -46, r: 30, a0: 200, a1: 340, thick: 5 }], [6, 'burst', { dx: 0, dy: -78, s: 1 }]] },
    // SHARD DIVE (down air): a crystal shard driven down under her - a spike
    dair: { show: true, frames: 34, landLag: 12, fx: 'none', hits: [{ from: 4, to: 17, box: [-12, -6, 24, 36], dmg: 10, angle: -78, base: 3.0, growth: 4.2 }],
      vfx: [[4, 'drill', { life: 14 }]] },
    // TETHER (grab): a crystal tether out of the wand - long reach
    grab: { show: true, frames: 26, grab: true, fx: 'grab', hits: [{ from: 3, to: 8, box: [12, -42, 56, 26] }], vfx: [[3, 'tether', { len: 56, life: 10 }]] },
    throws: {
      forward: { dmg: 9, angle: 40, base: 4.2, growth: 4.8 },     // a burst of light in their face
      back: { dmg: 10, angle: 140, base: 4.4, growth: 5.2 },      // turned and blasted behind her
      up: { dmg: 8, angle: 90, base: 4.6, growth: 5.0 },          // a pillar of light lifts them
      down: { dmg: 6, angle: 75, base: 3.0, growth: 2.6 },        // crystals under them pop them up
    },

    // ---- specials (fighterEmmy.js)
    // PRISM BEAM (neutral): hold special to charge (frame `chargeAt` held, up to `max` frames); let go and the CRYSTAL
    // fires a beam from wherever it is - the way the stick points (none: at the nearest foe in front, else straight
    // ahead). `len` long, `w0`..`w1` thick, the hit growing from `hit0` to `hit1` with the charge. No crystal: a small
    // bolt off her wand instead (`bolt`).
    neutralB: { show: true, frames: 34, fx: 'none', landLag: 6, chargeAt: 7, max: 45, fireAt: 12, len: 340, w0: 8, w1: 18,
      hit0: { dmg: 7, angle: 0, base: 3.6, growth: 3.6 }, hit1: { dmg: 16, angle: 0, base: 5.4, growth: 6.4 },
      bolt: { vx: 6, life: 50, hit: { dmg: 5, angle: 30, base: 3.2, growth: 2.6 } } },
    // SHARD TOSS (side): sends the crystal flying the way the stick points (`speed`, slowing by `slow`, `flyT` frames,
    // hitting on the way - `hit`) and leaves it POSTED where it stops. Side again while it's posted: RECALL - it flies back
    // to her, hitting on the way (`back`).
    sideB: { show: true, frames: 30, fx: 'none', landLag: 6, tossAt: 6, speed: 10, slow: 0.45, flyT: 20, recallSpeed: 11,
      hit: { dmg: 6, angle: 40, base: 3.8, growth: 3.4 }, back: { dmg: 5, angle: 30, base: 3.6, growth: 2.4 } },
    // SHARD STEP (up): she breaks into light and steps to the crystal if it's out within `range` (not helpless after -
    // once a trip through the air); otherwise a short blink `short` px the way the stick points (helpless after).
    // Gone at `out`, there at `in`.
    upb: { show: true, frames: 30, fx: 'none', out: 6, in: 18, range: 340, short: 110, rise: 4 },
    // CRYSTAL WARD (down): the crystal snaps back and spins round her for `ward` frames - it hits anyone touching it
    // (`hit`, again every `every` frames) and turns their projectiles back. In the air she hangs while she raises it.
    downB: { show: true, frames: 20, fx: 'none', landLag: 4, ward: 70, r: 30, every: 12, hit: { dmg: 4, angle: 60, base: 4.2, growth: 1.8, stun: 10 } },
  },

  show: { kind: 'emmy' },

  // Limit: CRYSTAL CATHEDRAL. The sky goes dark; the crystal rises and splits into `shards` round her (`r` wide); one by
  // one they fire beams at her foes (`beam`, every `every` frames from `fireAt`); then they fly together over the most
  // hurt foe into one giant crystal and crash down on them at `crashAt` (`crash`).
  limit: {
    name: 'CRYSTAL CATHEDRAL', type: 'cathedral', frames: 190,
    shards: 8, r: 74, fireAt: 34, every: 9, beam: { dmg: 5, angle: 70, base: 2.4, growth: 0, stun: 16 },
    gatherAt: 120, crashAt: 150, crash: { dmg: 18, angle: 75, base: 8.4, growth: 6.6 },
    colors: PAL_EMMY,
  },
};

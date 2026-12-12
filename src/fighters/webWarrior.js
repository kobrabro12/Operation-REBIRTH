// WEB WARRIOR: Mason's "Web Surfer" sheet - a kid with an old computer monitor for a head, the globe of the web on its
// screen, a long jacket and cables streaming behind. A TEST FIGHTER for now, made to be fun and easy: four simple
// specials that each do one clear thing, and one meter you don't have to think about - SIGNAL. Every hit he lands adds
// to it (the Wi-Fi bars on his player plate); at four bars he has BROADBAND, and his next special comes out upgraded
// (a full-size blast at once, a paste that webs them, a faster swarm, hotter fire).
// Data only - stats, sheets, every move's numbers. Boxes are [x, y, w, h] from his feet facing right (negative y = up).
// Art: tools/sprites/webw_draw.py + tools/sprites/trio_moves.py ('webw'); code: fighterWeb.js.
import { DEFAULT_GRAB } from './common.js';
import { NU } from './nu.js';
import { tuned } from './moveTune.js';
import { WW_MOVES } from './wwMoves.js';

// his colours: Mason's purple, a white-hot globe
export const PAL_WEB = { outline: 0x1a1030, deep: 0x5a2ad0, mid: 0x9a6aff, light: 0xd8c6ff, core: 0xffffff, shade: 0x281c4a, void: 0x06040e, accent: 0x7aff9a };

// his drawn costumes (tools/sprites/webw_draw.py LOOKS) - BootScene loads them per match
export const SETS = ['retro', 'vapor', 'stream', 'wiper'];

export const WEB_WARRIOR = {
  id: 'webw',
  name: 'WEB WARRIOR',
  sheets: { idle: 'ww_idle', run: 'ww_run', jump: 'ww_jump', fall: 'ww_fall', moves: 'ww_moves' },
  costumeSheets: Object.fromEntries(SETS.map((s) => [s, Object.fromEntries(['idle', 'run', 'jump', 'fall', 'moves'].map((k) => [k, 'ww_' + s + '_' + k]))])),
  runCycle: [0, 8],
  moveAnims: WW_MOVES, movesOrigin: [56 / 112, 95 / 104],
  originY: 59 / 64,
  handOffset: { x: 16, y: -30 },
  portrait: [22, 2, 30, 30],
  fxColor: 0x9a6aff,
  swingSfx: 'swing',
  pal: PAL_WEB,
  body: { w: 20, h: 54 },
  headTop: 62,
  tagY: 72,
  weight: 0.96,                     // a skinny kid with a heavy head: just under middleweight
  walkSpeed: 3.6, runAccel: 0.8, groundFriction: 0.6,
  airSpeed: 3.0, airAccel: 0.28, airFriction: 0.04,
  jumpV: -9.4, shortHopV: -6.0, doubleJumpV: -8.8,

  // TAUNT (1): a shrug, a head-tilt like a loading wheel, then a dab. Mason's sound bytes play over it when he adds
  // them (`soundBytes.taunt`); until then a dial-up chirp.
  taunt: { name: 'BUFFERING...', frames: 70, lines: ['BUFFERING...', 'LAG!', 'GG EZ', 'BRB', 'LOL'],
    sounds: [[4, 'dialup', 0.35, 1.2], [44, 'popup', 0.5, 1]] },

  // SOUND BYTES: Mason's own clips for him, by moment - each a list of file names in public/assets/audio/webw/
  // (`<name>.ogg`; BootScene loads them, fighterWeb.js `webByte` plays one at random). Empty = the built-in sounds.
  //   taunt - he taunts            hurt - he takes a big hit (`bigHit`% or more)    ko - he KOs someone
  //   koed  - he gets KO'd         limit - he fires GO VIRAL                           win - he wins (results screen)
  //   crit  - he lands a CRITICAL hit (the critical zoom, critZoom.js) - in place of the usual crit sound
  //   idle  - he's stood still for `idleAfter` frames (then again every `idleEvery` while he stays put)
  //   falloff - he falls off the stage on his own (a blast-zone KO with nobody's hit on him) - otherwise a KO is `koed`
  //   mistake - he messes up: his shield breaks, or his GO VIRAL hits nobody
  soundBytes: { taunt: [], hurt: [], ko: [], koed: ['misinput'], limit: [], win: [], crit: [], idle: ['idle'], falloff: ['falloff'], mistake: ['glitched'] },
  // the least frames between two plays of one moment's sound byte (long clips don't stack)
  byteGap: { mistake: 900 },
  idleAfter: 240, idleEvery: 720,
  bigHit: 12,

  moves: {
    ...DEFAULT_GRAB,
    ...tuned(NU.moves, { dmg: 0.96, kb: 1.0, reach: 2 }),
    // ---- specials (fighterWeb.js: `show: true`)
    // INTERNET BLAST (neutral): he gathers a glowing globe at his chest - HOLD special and it LOADS (a bar over it,
    // `maxCharge` frames to full) - then throws it straight ahead. Tapped: a quick little globe; fully loaded: a big
    // slow one that goes through people. `shot` = small, `full` = loaded (mixed by how long it loaded).
    neutralB: { frames: 40, show: true, landLag: 6, chargeAt: 10, maxCharge: 60, fireAt: 14,
      shot: { r: 7, speed: 6.4, life: 70, hit: { dmg: 5, angle: 30, base: 3.2, growth: 3.0 } },
      full: { r: 15, speed: 4.6, life: 90, hit: { dmg: 15, angle: 38, base: 5.6, growth: 5.4 } } },
    // COPY (side): he drags a selection box out at them (a dashed marquee sent ahead at `sendAt`, `speed`, `life`,
    // `w` x `h`) - the first foe it touches is COPIED for `copyFor` frames (no damage; a marquee stays round them).
    // Once in the air.
    sideB: { frames: 28, show: true, landLag: 8, sendAt: 6, speed: 7.5, life: 26, w: 34, h: 50, copyFor: 180 },
    // PASTE (side again while someone is COPIED): CTRL+V - at `at` they're cut from where they are and pasted `gap` px
    // in front of him, straight into the slap (`hit`). With BROADBAND it hits `broad.mult` x harder and STUCKs them.
    paste: { frames: 32, show: true, landLag: 8, at: 8, gap: 34, hit: { dmg: 8, angle: 72, base: 5.2, growth: 3.8 } },
    // PIXEL SWARM (up): he GLITCHES (`glitchTo` frames, shaking), BREAKS INTO PIXELS (can't be hit) and the swarm
    // flies where the stick points at `speed` - always drifting up `rise` a frame - until `swarmTo`, nibbling anyone it
    // passes through (`nibble` every `every` frames in `r`), then the pixels pull back together into him. Helpless
    // after, in the air. BROADBAND: `broad.swarm` x faster and the nibbles hit twice as hard.
    upb: { frames: 64, show: true, landLag: 10, glitchTo: 12, swarmTo: 50, speed: 3.4, rise: 1.1, every: 8, r: 24,
      nibble: { dmg: 1.5, angle: 80, base: 2.2, growth: 0, noCut: true } },
    // FIREWALL (down): he pulls out a PIXELATED FIRE SHIELD - blocks of fire - and CARRIES it - hold special to keep it up (`wall`
    // loops, up to `hold` frames), walking behind it at `walk` px a frame (he keeps facing the same way). Hits from the
    // front are BLOCKED (`webCounter`: a projectile comes back as his own fireball at `sendBack` x, a punch gets the
    // wall swatted into them - `swat`: at least `minDmg`, `mult` x its damage); from behind they land as usual. Anyone
    // touching the flames (`burnBox`) is burned every `burnEvery` frames (`burn`).
    // Pressed while he's MOVING (`moving` px a frame or more, or the stick pushed to a side): FIREWALL CHARGE instead - move
    // `bash`. Carrying it (from `chargeFrom` frames in), pushing the stick to a side CHARGES that way; he's back behind
    // the wall after if special's still held; another charge only after `again` frames.
    downB: { frames: 16, show: true, landLag: 6, counterWin: [6, 16], walk: 1.5, hold: 300, burnBox: [12, -60, 26, 60], burnEvery: 14,
      burn: { dmg: 2, angle: 30, base: 3.4, growth: 1.0 }, mult: 1.2, minDmg: 8, sendBack: 1.3, moving: 1.2, chargeFrom: 8, again: 24 },
    wall: { frames: 48, show: true, counterWin: [0, 99] },
    // FIREWALL CHARGE: he puts his shoulder down behind the wall and rushes (`rushFrom`..`rushTo` at `speed`); the first
    // foe the wall meets (`box`) is LAUNCHED (`hit`) and the rush stops in a shove. Blocks from the front all the way.
    bash: { frames: 44, show: true, landLag: 12, counterWin: [0, 30], rushFrom: 4, rushTo: 30, speed: 7.8, box: [6, -60, 34, 60],
      hit: { dmg: 13, angle: 40, base: 7.2, growth: 6.2 } },
    swat: { frames: 24, show: true, hits: [{ from: 8, to: 12, box: [4, -50, 44, 46], dmg: 8, angle: 40, base: 5.4, growth: 4.6 }] },
  },

  // SIGNAL: `max`; a landed hit adds `perHit`, a projectile hit `perShot`; nothing landed for `idleAfter` frames and it
  // fades `decay` a frame. Full = BROADBAND: the next special is upgraded (`broad`), then SIGNAL starts again.
  //   blast: comes out fully loaded at once, with `extra` little globes either side
  //   paste: hits `mult` x harder and STUCKs them in a web (`stuck` frames; not again for `immune`)
  //   swarm: `swarm` x faster, nibbles twice as hard
  //   wall:  the flames burn `mult` x harder, the swat and the CHARGE hit `mult` x harder
  show: { kind: 'web',
    signal: { max: 100, perHit: 14, perShot: 10, idleAfter: 300, decay: 0.15 },
    broad: { extra: 2, stuck: 50, immune: 150, swarm: 1.35, mult: 1.5 } },

  // Limit: GO VIRAL. The sky turns to a web of purple links; pop-up windows rain down on every foe (`rainFrom` ..
  // `rainTo`, one each every `rainEvery`, `popup` a hit), then a giant globe comes down on each of them (`globeAt`).
  limit: {
    name: 'GO VIRAL', type: 'viral', frames: 150,
    rainFrom: 30, rainTo: 108, rainEvery: 6, spread: 30,
    popup: { dmg: 3, angle: 70, base: 1.0, growth: 0, stun: 14 },
    globeAt: 124, globe: { dmg: 18, angle: 80, base: 7.4, growth: 6.6 },
    colors: PAL_WEB,
  },
};

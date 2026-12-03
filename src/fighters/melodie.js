// MELODIE: the song at the end (Mason's sheet, "Final Boss"). A fighter in three MOVEMENTS, like a piece of music:
// everything she lands (and everything that lands on her, less) writes notes into her SCORE; with the score full her
// down special becomes MODULATE - she transforms into the next movement (I ADAGIO -> II ALLEGRO -> III CRESCENDO), each
// faster and harder-hitting, with more of her watching eyes round her; the third movement lasts `time` frames, then
// DA CAPO - back to the beginning. Her specials are the things on her sheet: GAZE (eyes that look, and go), REPERTOIRE
// (a door opens and a weapon comes out of it - gun, dagger, sword, cross, in turn), VEIL (down through one door and up out
// of another), FERMATA (the note held - a crescent guard that stuns whoever strikes it) and her Limit FINALE (an eye
// opens in the sky; pillars of light; "...this is not the end.").
// Data only - stats, sheets, every move's numbers. Boxes are [x, y, w, h] from her feet facing right (negative y = up).
// Art: tools/sprites/melodie_draw.py + trio_moves.py; code: fighterMelodie.js; her voice: jpVoice.js.
import { DEFAULT_GRAB } from './common.js';
import { NU } from './nu.js';
import { tuned } from './moveTune.js';
import { ML_MOVES } from './mlMoves.js';

// her colours: lilac light, indigo, white
export const PAL_SONG = { outline: 0x0c0820, deep: 0x5a3aa8, mid: 0xa68ae0, light: 0xe8dcff, core: 0xffffff, shade: 0x2c2450, void: 0x08060f, accent: 0xc8b4ff };

// her three costumes (melodie_draw.py LOOKS): TRUE ENDING, BAD ENDING, NEW GAME+
export const SETS = ['true', 'bad', 'newgame'];

export const MELODIE = {
  id: 'melodie',
  name: 'MELODIE',
  sheets: { idle: 'ml_idle', run: 'ml_run', jump: 'ml_jump', fall: 'ml_fall', moves: 'ml_moves' },
  costumeSheets: Object.fromEntries(SETS.map((s) => [s, Object.fromEntries(['idle', 'run', 'jump', 'fall', 'moves'].map((k) => [k, 'ml_' + s + '_' + k]))])),
  runCycle: [0, 8],
  moveAnims: ML_MOVES, movesOrigin: [56 / 112, 95 / 104],
  originY: 75 / 80,                 // her idle / run / jump / fall frames are 64x80 (16 rows on top for the halo), feet on row 74
  frameSizes: { strip: [64, 80], moves: [112, 104] },
  handOffset: { x: 14, y: -34 },
  portrait: [16, 16, 36, 32],
  fxColor: 0xa68ae0,
  swingSfx: 'swing',
  pal: PAL_SONG,
  body: { w: 18, h: 52 },
  headTop: 66,
  tagY: 76,
  weight: 0.9,                      // light on her feet
  walkSpeed: 3.4, runAccel: 0.7, groundFriction: 0.55,
  airSpeed: 3.1, airAccel: 0.3, airFriction: 0.04,
  jumpV: -9.6, shortHopV: -6.3, doubleJumpV: -9.0,
  // her theme (a mystical chase theme, tools/audio/melodie_music.py) - played when a player picks her (MatchScene.skinMusic);
  // its third-movement layer `bgm_melodie_iii` takes over while she's in III
  music: 'bgm_melodie', musicIII: 'bgm_melodie_iii',

  // TAUNT (1): a curtsy - the coat swept out, a deep bow, a flick of her hair
  taunt: { name: 'CURTSY', frames: 70, lines: ['ENCORE?', 'YOU MAY APPLAUD.', '...THIS IS NOT THE END.', 'AGAIN. FROM THE TOP.', 'LISTEN.'],
    sounds: [[10, 'whoosh', 0.3, 1.2], [40, 'ding', 0.35, 1.6], [54, 'whoosh', 0.3, 1.8]] },

  moves: {
    ...DEFAULT_GRAB,
    ...tuned(NU.moves, { dmg: 1.0, kb: 1, reach: 8 }),     // (her blade: a little more reach)
    // ---- specials (fighterMelodie.js: `show: true`)
    // GAZE 視線 (neutral): an eye opens in front of her palm and goes after the nearest foe, turning toward them for
    // `home` frames. II: two eyes, III: three, and each bursts into stars where it hits.
    neutralB: { frames: 30, show: true, landLag: 8, castAt: 12,
      eye: { speed: 4.2, life: 72, home: 40, turn: 0.07, r: 7, dmg: 5, angle: 42, base: 3.0, growth: 3.4, spread: 14 },
      stars: { n: 4, r: 20, dmg: 2, angle: 70, base: 1.6, growth: 1.2 } },
    // REPERTOIRE 演目 (side): she traces a door in the air and it opens `at` px ahead; out comes the next weapon of her
    // set (`set`, in turn - the HUD shows what's next): GUN (three shots), DAGGER (a fan of three, thrown), SWORD (falls
    // point-first out of the sky in front of the door), CROSS (a pillar of light up out of the floor). III: all four.
    sideB: { frames: 36, show: true, landLag: 10, openAt: 12, at: 46,
      set: ['gun', 'dagger', 'sword', 'cross'],
      gun: { shots: 3, every: 5, speed: 9, life: 40, dmg: 2, angle: 20, base: 1.4, growth: 0.6 },
      dagger: { n: 3, speed: 6.4, spread: 12, gravity: 0.12, life: 50, dmg: 3, angle: 35, base: 2.2, growth: 1.6 },
      sword: { from: 130, speed: 11, dmg: 9, angle: 75, base: 4.2, growth: 4.8, w: 14 },
      cross: { delay: 10, h: 110, w: 26, dmg: 7, angle: 88, base: 4.0, growth: 4.0 } },
    // VEIL 帳 (up): a door opens under her feet and she sinks into it (gone - can't be hit), then she rises out of
    // another `dist` px the way the stick points (up if it points nowhere); the door she comes out of bursts. Helpless after.
    upb: { frames: 44, show: true, landLag: 12, sinkAt: 8, outAt: 20, dist: 150,
      burst: { r: 34, dmg: 6, angle: 82, base: 3.6, growth: 4.2 } },
    // FERMATA (down): the note held - a crescent of light round her, the blade upright. Anything that strikes it in
    // `counterWin` is STUNNED (dizzy `stun` frames) and pushed back; a projectile is thrown back as an eye. Writes `score`
    // into her SCORE. With the SCORE full, down special is MODULATE instead.
    downB: { frames: 36, show: true, landLag: 8, counterWin: [4, 24], stun: 70, push: 5, score: 18 },
    // MODULATE (down, SCORE full): the transformation - she curls up, then opens, eyes everywhere: the next movement.
    // She can't be hurt while it plays (`armor` frames).
    modulate: { frames: 60, show: true, at: 32, armor: 44,
      burst: { r: 64, dmg: 4, angle: 60, base: 4.0, growth: 2.0 } },
  },

  // THE SCORE and her MOVEMENTS. `max` notes fill it; `hit` notes a hit she lands, `hurt` a hit she takes, `tick` a frame.
  // Each movement: `dmg` / `speed` multipliers, `eyes` watching round her (in III they shoot: a `ray` every `rayEvery`
  // frames at the nearest foe), `time` = how long it lasts (III only) before DA CAPO.
  show: { kind: 'melodie',
    score: { max: 100, hit: 8, hurt: 4, tick: 0.02 },
    movements: [
      { name: 'I', title: 'ADAGIO', dmg: 1, speed: 1, eyes: 0 },
      { name: 'II', title: 'ALLEGRO', dmg: 1.1, speed: 1.08, eyes: 2 },
      { name: 'III', title: 'CRESCENDO', dmg: 1.22, speed: 1.15, eyes: 4, time: 1080, rayEvery: 70, ray: { dmg: 2, angle: 50, base: 1.8, growth: 0.8 } },
    ] },

  // Limit: FINALE. The sky goes dark; a giant eye opens over the stage. Everyone near her is held where they stand;
  // pillars of light come down on them one after another (each holds them), the eye opens all the way, little eyes swarm
  // round them - and it all goes white: the explosion. "...これは終わりじゃない。" One foe: 5 x 3 + 20 = 35%.
  limit: {
    name: 'FINALE', type: 'finale', frames: 180,
    holdAt: 10, eyeAt: 20, pillarsAt: 44, every: 12, pillars: 5, swarmAt: 108, boomAt: 140,
    range: { x: 320, y: 240 },
    pillar: { dmg: 3, angle: 85, base: 0.6, growth: 0, stun: 80, w: 30 },
    final: { dmg: 20, angle: 50, base: 7.6, growth: 7.2 },
    colors: PAL_SONG,
  },
};

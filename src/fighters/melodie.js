// MELODIE: the song at the end (Mason's sheet, "Final Boss"). She fights in MELODIES: every special she uses plays a
// note (neutral ド DO, side ミ MI, up ソ SOL, down ラ LA) on the stave on her player plate, and the last three notes
// played close together make a phrase; a phrase that is one of her SONGS is sung at once - LULLABY puts everyone near
// her to sleep, CRESCENDO powers her up, REQUIEM raises pillars of sound along the floor, HYMN heals her and lets
// nothing make her flinch, DISSONANCE puts her foes out of tune (they take more from her). After a song she has to
// REST a moment before notes count again. Her specials: RESONANCE (strike the blade like a tuning fork - a ring of sound
// that throws projectiles back and leaves foes RESONATING, so her next hit on them rings out), REFLECTION (her
// reflection steps out of a mirror behind you and copies everything she does), VEIL (charged and aimed: down through
// one door and up out of another), FERMATA (the note held - a crescent guard that stuns whoever strikes it) and her
// Limit SYMPHONY NO. 0 (the lights go down, a shadow orchestra rises, she conducts twelve beats of notes onto everyone
// near her, and the final chord).
// Data only - stats, sheets, every move's numbers. Boxes are [x, y, w, h] from her feet facing right (negative y = up).
// Art: tools/sprites/melodie_draw.py + trio_moves.py; code: fighterMelodie.js; her voice: jpVoice.js.
import { DEFAULT_GRAB } from './common.js';
import { NU } from './nu.js';
import { tuned } from './moveTune.js';
import { ML_MOVES } from './mlMoves.js';

// her colours: lilac light, indigo, white
export const PAL_SONG = { outline: 0x0c0820, deep: 0x5a3aa8, mid: 0xa68ae0, light: 0xe8dcff, core: 0xffffff, shade: 0x2c2450, void: 0x08060f, accent: 0xc8b4ff };

// her drawn costumes (melodie_draw.py LOOKS): TRUE ENDING, BAD ENDING, NEW GAME+, SERAPH, ASTRAL (the last two float and move
// their own way - trio_moves.py melodie_own_for)
export const SETS = ['true', 'bad', 'newgame', 'seraph', 'astral'];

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
  // its third-movement layer `bgm_melodie_iii` takes over while CRESCENDO plays
  music: 'bgm_melodie', musicIII: 'bgm_melodie_iii',

  // TAUNT (1): a curtsy - the coat swept out, a deep bow, a flick of her hair
  taunt: { name: 'CURTSY', frames: 70, lines: ['ENCORE?', 'YOU MAY APPLAUD.', '...THIS IS NOT THE END.', 'AGAIN. FROM THE TOP.', 'LISTEN.'],
    sounds: [[10, 'whoosh', 0.3, 1.2], [40, 'ding', 0.35, 1.6], [54, 'whoosh', 0.3, 1.8]] },

  moves: {
    ...DEFAULT_GRAB,
    ...tuned(NU.moves, { dmg: 1.0, kb: 1, reach: 8 }),     // (her blade: a little more reach)
    // ---- specials (fighterMelodie.js: `show: true`)
    // RESONANCE 共鳴 (neutral): she strikes her blade like a tuning fork - hold special to charge it (up to `maxCharge`
    // frames at `chargeAt`) - and at `strikeAt` a ring of sound spreads from her out to `r` (bigger with the charge) over
    // `grow` frames. It hits each foe once (`hit`, more with the charge), throws back any enemy projectile it touches,
    // and leaves whoever it hits RESONATING for `mark` frames: her next hit on them rings out for `ring` more. Her
    // reflection strikes one too.
    neutralB: { frames: 30, show: true, landLag: 8, chargeAt: 8, maxCharge: 40, strikeAt: 12, grow: 14, r: [56, 96],
      hit: { dmg: [3, 6], angle: 45, base: 2.6, growth: 2.4 }, mark: 240,
      ring: { dmg: 6, angle: 50, base: 3.8, growth: 3.6 } },
    // REFLECTION 鏡像 (side): she opens a hand mirror of light and her reflection steps out of another on the far side
    // of the nearest foe (within `range`; else `ahead` px in front of her), arriving with a cut (`arrive`). For `life`
    // frames it does every attack she does, mirrored round itself, at `mirror` of the damage (RESONANCE too). Side special
    // again while it's out = SWITCH (move `swap`): she and her reflection change places, a cut (`slash` - never `cut`, a
    // key st_attack reads for THE DEVOTED) where she lands.
    sideB: { frames: 34, show: true, landLag: 10, openAt: 12, range: 220, behind: 40, ahead: 70, life: 300, mirror: 0.6,
      arrive: { r: 22, dmg: 5, angle: 40, base: 3.2, growth: 2.4 } },
    swap: { frames: 22, show: true, landLag: 6, at: 8,
      slash: { r: 20, dmg: 4, angle: 70, base: 3.0, growth: 2.2 } },
    // VEIL 帳 (up): charged and aimed. She holds at `chargeAt` while special is held (up to `maxCharge` frames), the stick
    // aiming (a dotted line, a ghost door where she'll come out); then a door opens under her feet, she sinks into it
    // (gone - can't be hit) and rises out of another `dist` px away (90 uncharged -> 200 full) the way she aimed; the
    // door bursts (`burst`: radius and damage grow with the charge). Helpless after.
    upb: { frames: 44, show: true, landLag: 12, chargeAt: 6, maxCharge: 50, sinkAt: 8, outAt: 20, dist: [90, 200],
      burst: { r: [28, 44], dmg: [5, 9], angle: 82, base: 3.6, growth: 4.2 } },
    // FERMATA (down): the note held - a crescent of light round her, the blade upright. Anything that strikes it in
    // `counterWin` is STUNNED (dizzy `stun` frames) and pushed back; a projectile is thrown back at whoever threw it.
    downB: { frames: 36, show: true, landLag: 8, counterWin: [4, 24], stun: 70, push: 5 },
  },

  // THE MELODY: each special plays its note; three notes in a row, each within `gap` frames of the one before, that
  // spell one of her SONGS sing it; then `rest` frames before notes count again.
  // Songs: `notes` (N = neutral ド, S = side ミ, U = up ソ, D = down ラ), the name (and in Japanese), and what it does:
  // LULLABY - foes within `r` fall asleep (dizzy) for `sleep` frames; CRESCENDO - `time` frames of `dmg` / `speed`
  // (and her theme's third-movement layer); REQUIEM - `n` pillars of sound up out of the floor ahead, `every` frames and
  // `step` px apart; HYMN - heals `heal`%, nothing makes her flinch for `time` frames; DISSONANCE - foes within `r` are
  // out of tune for `time` frames: her hits on them do `dmg` times as much.
  show: { kind: 'melodie',
    melody: { gap: 180, rest: 300 },
    songs: [
      { id: 'lullaby', notes: 'DND', name: 'LULLABY', jp: '子守唄', r: 150, sleep: 110 },
      { id: 'crescendo', notes: 'NSU', name: 'CRESCENDO', jp: '漸強', time: 540, dmg: 1.2, speed: 1.12 },
      { id: 'requiem', notes: 'USN', name: 'REQUIEM', jp: '鎮魂歌', n: 4, every: 7, step: 46, first: 30, w: 30, h: 90,
        hit: { dmg: 7, angle: 84, base: 4.6, growth: 4.4 } },
      { id: 'hymn', notes: 'UDU', name: 'HYMN', jp: '聖歌', heal: 10, time: 300 },
      { id: 'dissonance', notes: 'SDS', name: 'DISSONANCE', jp: '不協和音', r: 200, time: 420, dmg: 1.3 },
    ] },

  // Limit: SYMPHONY NO. 0. The lights go down and five stave lines stretch across the stage at the height of everyone
  // near her (held where they stand); a shadow orchestra rises along the bottom of the screen; she conducts `beats`
  // beats, one every `every` frames from `beatsAt` - on each a note lands on everyone caught (`beat`, holding them) -
  // and at `chordAt` every note on the stave flies into them: the final chord (`chord`). One foe: 12 x 1 + 22 = 34%.
  limit: {
    name: 'SYMPHONY NO. 0', type: 'symphony', frames: 180,
    holdAt: 8, staveAt: 12, orchestraAt: 20, beatsAt: 36, every: 9, beats: 12, chordAt: 150,
    range: { x: 320, y: 240 },
    beat: { dmg: 1, angle: 85, base: 0.5, growth: 0, stun: 80 },
    chord: { dmg: 22, angle: 50, base: 7.6, growth: 7.2 },
    colors: PAL_SONG,
  },
};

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
import { ML_SPEAR_MOVES } from './mlSpearMoves.js';

// her colours: lilac light, indigo, white
export const PAL_SONG = { outline: 0x0c0820, deep: 0x5a3aa8, mid: 0xa68ae0, light: 0xe8dcff, core: 0xffffff, shade: 0x2c2450, void: 0x08060f, accent: 0xc8b4ff };

// her drawn costumes (melodie_draw.py LOOKS): TRUE ENDING, BAD ENDING, NEW GAME+, SERAPH, ASTRAL (the last two float and move
// their own way - trio_moves.py melodie_own_for)
export const SETS = ['true', 'bad', 'newgame', 'seraph', 'astral', 'moonlight'];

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
    downB: { frames: 36, show: true, landLag: 8, counterWin: [4, 24], stun: 70, push: 5, switchAt: 18 },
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

// ---- THE SPEAR FORM. Down special (FERMATA, the weapon twirled overhead) turns her blade into a spear at `switchAt`
// - and back again. The spear has a whole moveset of its own: longer, two-handed thrusts and sweeps instead of NU's
// normals, and its own specials (each still plays its note: neutral ド, side ミ, up ソ, down ラ). Same body, stats a
// little heavier. Art: trio_moves.py's melodie_spear (MELODIE_SPEAR) -> public/assets/fighters/melodie/spear/.
const S = (from, to, box, dmg, angle, base, growth, more) => ({ from, to, box, dmg, angle, base, growth, ...more });
export const MELODIE_SPEAR = {
  ...MELODIE,
  sheets: { idle: 'ml_spear_idle', run: 'ml_spear_run', jump: 'ml_spear_jump', fall: 'ml_spear_fall', moves: 'ml_spear_moves' },
  costumeSheets: Object.fromEntries(SETS.map((s) => [s, Object.fromEntries(['idle', 'run', 'jump', 'fall', 'moves'].map((k) => [k, 'ml_spear_' + s + '_' + k]))])),
  moveAnims: ML_SPEAR_MOVES,
  weight: 0.95, walkSpeed: 3.2, airSpeed: 3.0,
  moves: {
    ...DEFAULT_GRAB,
    // ---- normals: the spear
    // DOUBLE THRUST: two quick jabs of the point
    jab: { frames: 22, multi: true, fx: 'thrust', hits: [S(3, 5, [14, -44, 40, 12], 2, 20, 1.6, 0, { stun: 10 }), S(12, 14, [14, -44, 46, 12], 4, 32, 3.0, 2.6)] },
    // LONG THRUST: the whole length of it
    ftilt: { frames: 28, fx: 'thrust', hits: [S(9, 12, [16, -46, 50, 14], 9, 34, 3.6, 5.2)] },
    // CRESCENT: swept up from low ahead to over her head and behind
    utilt: { frames: 28, fx: 'spin', hits: [S(7, 13, [-36, -96, 80, 56], 8, 96, 3.6, 5.0)] },
    // REAP: a low sweep that trips
    dtilt: { frames: 20, fx: 'low', hits: [S(6, 9, [10, -16, 50, 14], 6, 18, 3.0, 3.6)] },
    // LANCE RUN: flying in lance-first (her run is a flight)
    dashAttack: { frames: 34, fx: 'thrust', slide: { from: 2, to: 22, vx: 7.6 }, hits: [S(4, 12, [12, -48, 46, 18], 9, 40, 4.0, 4.2), S(22, 25, [16, -46, 44, 14], 5, 30, 2.6, 3.0)] },
    // PIERCE: wound right back, then the longest thrust she has
    fsmash: { frames: 48, lunge: 2.4, fx: 'thrust', hits: [S(18, 22, [18, -48, 62, 16], 17, 32, 4.6, 7.4)] },
    // SPIRE: the point driven straight up
    usmash: { frames: 44, fx: 'up', hits: [S(14, 20, [-12, -116, 30, 86], 15, 90, 4.6, 7.0)] },
    // TIDE: swept in front, then round behind her
    dsmash: { frames: 44, fx: 'low2', hits: [S(15, 18, [8, -18, 54, 16], 12, 28, 4.0, 6.4), S(23, 26, [-62, -18, 54, 16], 13, 150, 4.0, 6.6)] },
    // ---- aerials
    // WHEEL: the spear twirled round her
    nair: { frames: 28, landLag: 7, fx: 'spin', hits: [S(5, 18, [-44, -66, 88, 60], 7, 45, 3.0, 3.8)] },
    // LANCE: a thrust ahead
    fair: { frames: 26, landLag: 9, fx: 'thrust', hits: [S(6, 10, [14, -48, 48, 16], 10, 38, 3.2, 5.6)] },
    // RECOIL: thrust behind her
    bair: { frames: 24, landLag: 9, fx: 'back', hits: [S(5, 9, [-62, -46, 48, 16], 12, 145, 3.4, 6.2)] },
    // STEEPLE: the point straight up
    uair: { frames: 24, landLag: 6, fx: 'up', hits: [S(5, 11, [-12, -104, 26, 58], 9, 86, 3.2, 5.4)] },
    // PLUNGE: the spear driven down beneath her - a spike
    dair: { frames: 34, landLag: 14, fx: 'down', hits: [S(10, 16, [-8, -16, 18, 44], 11, -80, 3.0, 4.4)] },
    // ---- specials
    // LANCE OF LIGHT 光槍 (neutral): cocked back and thrown like a javelin - a spear of light flies straight ahead
    // through everyone in its way (`lance`); the real one stays in her hand
    neutralB: { frames: 32, show: true, landLag: 8, throwAt: 14,
      lance: { speed: 9.5, life: 38, w: 44, h: 10, dmg: 8, angle: 30, base: 3.6, growth: 3.8 } },
    // IMPALE 串刺し (side): a lunge, point first - a COMMAND GRAB (it goes through shields). Whoever the point catches
    // between `impale.from` and `.to` is IMPALED (`impale.dmg`) and held up on the spear (move spearHold) while she
    // picks a finish with the stick: back = DA CAPO, up = FORTISSIMO, down = CODA, forward (or attack / special) =
    // ACCELERANDO; nothing picked by the end of the hold = forward. Once per airtime.
    sideB: { frames: 36, show: true, landLag: 12, lunge: 3.4, impale: { from: 9, to: 16, box: [10, -64, 62, 50], dmg: 4 } },
    // the hold: they hang on the point (`at` = where, from her feet) for up to `frames`; the stick is read after `wait`
    spearHold: { frames: 150, show: true, clutch: { at: [52, -26], wait: 4 } },
    // DA CAPO (back): they vanish off the point and reappear BEHIND her (`blinkAt`, `behind` px); she wheels round
    // (`turnAt`) and cuts them down (`hitAt`)
    spearBack: { frames: 38, show: true, finish: 'back', blinkAt: 6, behind: 46, turnAt: 11, hitAt: 15,
      hit: { dmg: 9, angle: 38, base: 4.6, growth: 6.4 } },
    // FORTISSIMO (up): dropped off the point, the spear wound right back - a home-run swing that sends them sky-high
    spearUp: { frames: 42, show: true, finish: 'up', hitAt: 19, hit: { dmg: 11, angle: 80, base: 5.4, growth: 7.6 } },
    // CODA (down): she leaps (`jump`) with them over her head, turns over at the top (`flipAt`) and drives them down
    // into the floor (`slam` px a frame) - the slam knocks them back and throws out a shockwave (`wave`). With no
    // floor under her by `latest`, they're hit down there anyway.
    spearDown: { frames: 60, show: true, finish: 'down', jumpAt: 6, jump: -9.6, flipAt: 18, slam: 12, latest: 44,
      hit: { dmg: 12, angle: 42, base: 5.6, growth: 6.8 }, wave: { r: 70, dmg: 6, angle: 60, base: 4, growth: 3 } },
    // ACCELERANDO (forward): she lets go and blinks away (`blinkAt`, `back` px - never off her platform), leaving them
    // hanging stunned in the air, then flies back at them lance first (`chargeFrom`..`chargeTo`, `speed`) and runs
    // them through
    spearFwd: { frames: 46, show: true, finish: 'forward', blinkAt: 6, back: 120, chargeFrom: 15, chargeTo: 32, speed: 10.5,
      hit: { dmg: 11, angle: 34, base: 5.2, growth: 7.2 } },
    // SPIRAL 螺旋 (up): the spear spun over her head like a rotor as she rises (`rise`, slowing), hitting all the way
    // up, then thrust straight up. Helpless after.
    upb: { frames: 40, show: true, landLag: 12, multi: true, riseFrom: 4, riseTo: 30, rise: 8.4, hits: [
      S(8, 10, [-26, -92, 52, 44], 2, 90, 1.0, 0, { stun: 10 }), S(13, 15, [-26, -92, 52, 44], 2, 90, 1.0, 0, { stun: 10 }),
      S(18, 20, [-26, -92, 52, 44], 2, 90, 1.0, 0, { stun: 10 }), S(23, 25, [-26, -92, 52, 44], 2, 90, 1.0, 0, { stun: 10 }),
      S(32, 35, [-12, -116, 30, 60], 7, 88, 4.4, 4.6)] },
    // FERMATA / THE SWITCH (down): the same twirl - a guard that stuns - and back to her blade at `switchAt`
    downB: MELODIE.moves.downB,
  },
  taunt: { ...MELODIE.taunt, name: 'PLANTED' },
};
MELODIE.spear = MELODIE_SPEAR;
MELODIE_SPEAR.blade = MELODIE;

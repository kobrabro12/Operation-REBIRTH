// THE NEON ROOFTOP - the arena of KAGARI, THE MASK HUNTER (boss X; Trinkets > BOSS FIGHTS, src/data/bosses.js).
// An anime boss: a rooftop at night in the rain, high over a neon city - a water tower and a glowing billboard for
// ledges, puddles throwing the neon back, searchlights sweeping a sky where a dead kaiju lies across the far skyline.
// KAGARI is a devil hunter (an original character, drawn in the spirit of devil-hunter / kaiju-fighter anime): a lanky
// swordsman in a rain-soaked black suit, white shirt and loose red tie, a long torn coat, messy black hair with a red
// streak, a long katana - and a BELT OF FOUR DEMON MASKS. Putting one on changes his face and his whole moveset:
//   KITSUNE (the fox: blue foxfire that homes in - hit the wisps to pop them - and BLINK STRIKES from behind you),
//   SAME (the shark: he dives INTO the roof and his fin hunts you, then the jaws burst up; TIDE CUT water waves),
//   ONI (the demon: OVERHEAD CLEAVE from the sky with shockwaves; CRIMSON CRESCENTS thrown low, high, low).
//   RAIJIN (thunder: CALL THE STORM - Sprite Fusion lightning on marks - and CHAIN ARC), DOKU (poison: MIASMA flasks that
//   burst into clouds, VENOM POOLS), YAMI (the void: EVENT HORIZON - a black hole that drags you in - and VOID CANNON).
//   Every few attacks he SWAPS masks: a manga cut-in, and for a moment his face is bare - his head takes x1.8.
//   Any mask: DRAW CUT (a red line across the roof, then he's through you) and CROSS SLASH.
// THE FOURTH MASK (half health, a cutscene when watched): the masks crack, fly round him and slam into him - he
// becomes ROKUJIN, THE SIX-BLADED (kagariShura.js: a floating six-armed demon, a katana in every hand, all ten masks
// fused into one face, a burning halo; the CORE in his chest is the weak point, x1.6, x2.2 while it charges) - with
// his own moves, a finisher on the fight-ending KO (ROKUDOU) and his own death. Below `LOW.at` THE CORE IS EXPOSED.
// (The form's key is still 'kaiju' inside; the old kaiju's pound / rush / roar / claw / kfox and drawKaiju are retired.)
// He's a skeleton (`joints()`: hips, chest, head, arms, legs, the sword) posed by keyframes (`POSES`, `aim()`), like
// KARNAX, painted by `drawHunter` / `drawKaiju` with heavy ink outlines (`limb`, `poly`), anime effects on top: slash
// arcs (`arcs`), speed lines, afterimages (`ghosts`), IMPACT FRAMES (`impact()`, a couple of frames of inverted ink)
// and the mask CUT-IN (`cutin`, screen space). Hazards (VS too): NEON SIGN (a sign falls on the mark) and STEAM VENT.
// Music: `bgm_boss_kagari` = Mason's pixelated_audio 31 (the chase theme), vocals taken out.
import { HazardCycle } from './hazardCycle.js';
import { BossArena } from './bossBase.js';
import { sfx } from '../audio/sfx.js';
import { FONT, VIEW_W } from '../config.js';
import { magic } from '../fx/sfMagic.js';
import { KagariNeon } from './kagariNeon.js';
import { KagariBrick, STUN } from './kagariBrick.js';
import { KagariShura, SDIE } from './kagariShura.js';
import { KagariSwords } from './kagariSwords.js';
import { KagariHell } from './kagariHell.js';

/** A point along the way from a to b (k = 0..1). */
const lerp = (a, b, k) => a + (b - a) * k;
const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
const ease = (k) => { k = clamp(k, 0, 1); return k * k * (3 - 2 * k); };

// the ink every outline is drawn in, and the palette
const INK = 0x07060c;
const C = {
  sky: [0x05040e, 0x0a0a1e, 0x14102e, 0x22143e, 0x361a4a, 0x5a1e56, 0x8a2a5a],
  far: 0x1a1636, farLit: 0x6a5aa8, mid: 0x0e0c20, midLit: 0xffc870, neon: [0xff3aa8, 0x3af0ff, 0xffe04a, 0xa04aff],
  roof: [0x4a4a58, 0x3a3a48, 0x2a2a36, 0x1c1c26, 0x121218], steel: [0x8a8a9a, 0x5a5a6a, 0x3a3a48], rust: 0x6a3a2a,
  suit: 0x16161e, suit2: 0x262634, shirt: 0xe8eaf2, shirt2: 0xa8acc0, tie: 0xc0182a, skin: 0xf2cfae, skin2: 0xc89878,
  hair: 0x101018, red: 0xe0203a, coat: 0x1e1a26, coat2: 0x34303e, blade: 0xdfe6f2, bladeD: 0x8a96aa, tsuba: 0xd4a43a, wrap: 0x2a1a3a, belt: 0x3a2618,
  // the kaiju
  hide: 0x23302c, plate: 0x3e524a, plate2: 0x5a7064, muscle: 0xb0263a, muscle2: 0xe04a4a, bone: 0xe8e0cc, core: [0xffffff, 0xfff0a0, 0xffa030, 0xff5a1a], eye: 0xffe040,
};
// the masks on his belt: their look, his aura while wearing one, and the moves each gives him
const MASKS = {
  fox: { name: 'KITSUNE', sub: 'THE FOX MASK', col: 0xf6f2ea, acc: 0xd8203a, aura: 0x5ab8ff, moves: ['foxfire', 'blink', 'iai', 'foxfire'] },
  shark: { name: 'SAME', sub: 'THE SHARK MASK', col: 0x3a8aa8, acc: 0xeaf6ff, aura: 0x3ae0ff, moves: ['dive', 'tide', 'cross', 'dive'] },
  oni: { name: 'ONI', sub: 'THE DEMON MASK', col: 0xc8202a, acc: 0xf2c84a, aura: 0xff3a2a, moves: ['cleave', 'crimson', 'iai', 'cross'] },
  tengu: { name: 'TENGU', sub: 'THE CROW MASK', col: 0xd02a2a, acc: 0x15121c, aura: 0x9ad8ff, moves: ['gale', 'cyclone', 'cross', 'gale'] },
  kumo: { name: 'KUMO', sub: 'THE SPIDER MASK', col: 0x3a1e4a, acc: 0xff3aa8, aura: 0xc05aff, moves: ['web', 'drop', 'iai', 'drop'] },
  hollow: { name: 'HOLLOW', sub: 'THE CURSED MASK', col: 0xe8e4f0, acc: 0x8a2aff, aura: 0x8a2aff, moves: ['curse', 'gaze', 'cross', 'curse'] },
  // the Sprite Fusion masks: their attacks are drawn by src/fx's ported effects (magic()), the hits are his own
  raijin: { name: 'RAIJIN', sub: 'THE THUNDER MASK', col: 0x22285a, acc: 0xffe04a, aura: 0xffe04a, moves: ['thunder', 'chain', 'iai', 'thunder'] },
  doku: { name: 'DOKU', sub: 'THE POISON MASK', col: 0x3a6a2a, acc: 0xc8ff4a, aura: 0x8aff4a, moves: ['miasma', 'venom', 'cross', 'miasma'] },
  yami: { name: 'YAMI', sub: 'THE VOID MASK', col: 0x0e0a16, acc: 0xb06aff, aura: 0xa04aff, moves: ['void', 'cannon', 'iai', 'void'] },
  // HLB - HIT LIKE A BRICK: no demon in it, just weight. Every attack is slow and telegraphed, and every one can end a stock
  neon: { name: 'NEON', sub: 'THE NEON DEVIL', col: 0x0a0a14, acc: 0x3af0ff, aura: 0xff3ab8, moves: ['ray', 'lance', 'ray', 'iai'] },   // (only on a rival's roof: kagariNeon.js)
  hlb: { name: 'HLB', sub: 'HIT LIKE A BRICK', col: 0xa8442a, acc: 0xffd8a8, aura: 0xff7a3a, moves: ['hammer', 'wall', 'rubble', 'hammer'] },
};
// the masks he swaps between (each swap picks one he hasn't worn since he last went round them all)
const ORDER = ['fox', 'shark', 'oni', 'tengu', 'kumo', 'hollow', 'raijin', 'doku', 'yami'];
// every mask on his belt (the fourth - the kaiju - last)
// HLB - HIT LIKE A BRICK's look: his colours while he wears it (swapped in by drawHunter; the rest is kagariBrick.js)
const HLB_LOOK = { coat: 0x241a1a, coat2: 0x3a2622, hair: 0xd8d0c8, red: 0xff7a2a, tie: 0x7a1a1a, suit: 0x1a1414, suit2: 0x2a2020, wrap: 0x7a1a1a, tsuba: 0x5a4a44 };
const BELT = [...ORDER, 'hlb', 'neon', 'kaiju'];   // (HLB only hangs there once he's taken it out - `hlbOn`)
// his body: bone lengths (x `size`: 1 as a man, KAIJU.size as the kaiju), walk speeds, how far he may roam
const DM = { thigh: 25, shin: 27, torso: 38, neck: 6, head: 12, upper: 21, fore: 21, blade: 76, walk: 2.6, range: 252 };
// his standing legs (any pose that leaves them out) and his keyframes - angles in radians: lean = torso from upright,
// head = its tilt, u/f = upper / fore arm from straight down (+ = forward; 1 = front arm, 2 = back), sw = the
// sword (0 up, +pi/2 forward), t/s = thigh / shin (+ forward)
const LEGS = { t1: 0.28, s1: 0.02, t2: -0.26, s2: -0.34 };
const POSES = {
  idle: { lean: 0.08, head: 0.02, u1: 0.35, f1: 1.1, u2: -0.15, f2: 0.2, sw: 2.7 },
  stance: { lean: 0.22, head: -0.05, u1: 1.0, f1: 1.7, u2: 0.6, f2: 1.6, sw: 1.15, t1: 0.55, s1: -0.1, t2: -0.5, s2: -0.7 },
  draw: { lean: 0.5, head: -0.15, u1: -0.35, f1: 0.5, u2: 0.3, f2: 1.2, sw: 3.75, t1: 0.85, s1: -0.15, t2: -0.75, s2: -1.15 },
  cut: { lean: 0.35, head: -0.1, u1: 1.85, f1: 1.9, u2: -0.6, f2: -0.3, sw: 1.85, t1: 0.95, s1: 0.15, t2: -0.8, s2: -0.75 },
  up: { lean: -0.12, head: -0.25, u1: 2.9, f1: 3.1, u2: 2.6, f2: 2.9, sw: -0.3 },
  down: { lean: 0.55, head: 0.1, u1: 1.25, f1: 1.15, u2: 1.1, f2: 1.0, sw: 2.65, t1: 0.9, s1: 0.1, t2: -0.7, s2: -1.0 },
  s1: { lean: 0.28, head: 0, u1: 1.7, f1: 1.5, u2: -0.4, f2: -0.1, sw: 2.1, t1: 0.6, s1: 0.0, t2: -0.5, s2: -0.6 },
  s2: { lean: -0.08, head: -0.2, u1: 2.5, f1: 2.7, u2: -0.5, f2: -0.2, sw: 0.5 },
  mask: { lean: 0.05, head: 0.15, u1: 0.3, f1: 0.8, u2: 2.5, f2: 3.6, sw: 2.8 },
  throw: { lean: 0.4, head: 0, u1: 2.0, f1: 1.8, u2: -0.7, f2: -0.4, sw: 1.5, t1: 0.7, s1: 0.0, t2: -0.6, s2: -0.8 },
  crouch: { lean: 0.3, head: 0.1, u1: 0.6, f1: 1.3, u2: 0.2, f2: 0.6, sw: 2.4, t1: 1.2, s1: -0.3, t2: -0.9, s2: -1.6 },
  air: { lean: 0.1, head: 0, u1: 1.2, f1: 1.6, u2: 0.4, f2: 1.0, sw: 1.4, t1: 0.9, s1: -0.6, t2: 0.2, s2: -1.1 },
  kneel: { lean: 0.55, head: 0.45, u1: 0.9, f1: 0.9, u2: 0.4, f2: 0.6, sw: 2.9, t1: 1.5, s1: 0.0, t2: -0.1, s2: -1.65 },
  roar: { lean: -0.25, head: -0.55, u1: 1.3, f1: 0.6, u2: 1.3, f2: 0.6, sw: 2.6, t1: 0.5, s1: 0, t2: -0.5, s2: -0.6 },
  claw: { lean: 0.45, head: 0.05, u1: 2.0, f1: 1.6, u2: 0.9, f2: 1.3, sw: 1.9, t1: 0.7, s1: 0, t2: -0.6, s2: -0.8 },
  pound: { lean: 0.15, head: -0.2, u1: 2.8, f1: 3.0, u2: 2.8, f2: 3.0, sw: 0.2, t1: 0.9, s1: -0.9, t2: -0.2, s2: -1.2 },
};

// ---------------------------------------------------------------- tunables (frames at NORMAL - sp() shortens them)
// mask swaps: every `every` attacks; the swap's moments; how much more his bare face takes while it's off
const SWAP = { every: 3, off: 10, on: 24, len: 44, bare: 1.8 };
// DRAW CUT: walk in to `near`, crouch `wind` with a red line across the roof, dash `dash` px in `fast` frames
const IAI = { near: 190, wind: 36, dash: 270, fast: 7, hit: [13, [38, 6.2, 0.9]], late: [5, [60, 3.5, 0.3]] };
// CROSS SLASH: walk in to `reach`, then two cuts
const CROSS = { reach: 84, hits: [[9, [45, 5.4, 0.75]], [10, [78, 5.8, 0.85]]] };
// FOXFIRE: `n` wisps gather round him, then fly at you one by one, homing a little for `home` frames
const FOX = { n: 5, gather: 40, every: 12, speed: 4.2, turn: 0.07, home: 46, life: 150, r: 10, hit: [6, [62, 4.2, 0.5]] };
// BLINK STRIKE: `n` times he vanishes and reappears behind you (`warn` frames of blue fire there first) and cuts
const BLINK = { n: 3, warn: 22, behind: 46, hit: [9, [42, 5.6, 0.8]] };
// SHARK DIVE: into the roof, the fin chases you `chase` frames, then `warn` frames of ripples and the jaws burst up
const DIVE = { sink: 20, chase: 80, speed: 3.4, warn: 20, fin: [4, [70, 3.2, 0.2]], hit: [14, [86, 6.6, 0.95]] };
// TIDE CUT: two cuts, each sends a wave along the roof both ways - jump them
const TIDE = { wind: 18, gap: 34, speed: 6, h: 30, life: 70, hit: [8, [60, 5.2, 0.6]] };
// OVERHEAD CLEAVE: leaps (`rise` frames), hangs over you (`hang`), slams down - a burst and shockwaves both ways
const CLEAVE = { rise: 30, hang: 14, fall: 8, r: 66, hit: [15, [80, 6.8, 1.0]], wave: { speed: 7, life: 40, h: 26, hit: [8, [62, 5, 0.6]] } };
// CRIMSON CRESCENTS: three thrown slashes - low, high, low
const CRIMSON = { wind: 18, every: 22, speed: 7.5, ys: [-16, -62, -16], hit: [9, [40, 5.4, 0.7]] };
// GALE FEATHERS (TENGU): he leaps and throws `n` feathers fanned down at you, `volleys` times
const GALE = { rise: 22, volleys: 2, gap: 20, n: 5, spread: 0.5, speed: 6.5, hit: [6, [50, 4.4, 0.55]] };
// CYCLONE (TENGU): a whirlwind runs along the roof toward you, pulling you in, then bursts
const CYCLONE = { wind: 24, life: 150, speed: 1.8, pull: 0.35, reach: 150, w: 26, h: 110, tick: 18, hit: [3, [80, 2.4, 0.2]], burst: [9, [85, 6.2, 0.8]] };
// SILK SNARE (KUMO): web shots that splat into sticky patches on the roof (slow you to half) for `life` frames
const WEB = { n: 3, every: 16, speed: 7, w: 70, life: 300, slow: 6, hit: [5, [45, 3.6, 0.4]] };
// SPIDER DROP (KUMO): he climbs a silk line out of sight, hangs over you (`hang`), drops, then swings across the roof
const DROP = { climb: 26, hang: 40, fall: 9, swing: 60, r: 40, hit: [12, [80, 6.2, 0.9]], swingHit: [9, [40, 5.4, 0.7]] };
// GRASPING DARK (HOLLOW): marks under every player (and between), then black hands burst up from them, twice
const CURSE = { marks: 3, warn: 44, up: 26, rounds: 2, w: 30, h: 90, hit: [10, [88, 6, 0.85]] };
// THE GAZE (HOLLOW): the slit eye in the mask opens and sweeps a beam across the roof - low, then at ledge height
const GAZE = { open: 40, sweep: 64, w: 16, ys: [-14, -128], hit: [9, [40, 5, 0.6]] };
// CALL THE STORM (RAIJIN): Sprite Fusion lightning strikes on marks - one on every player, then more; each bolt lands
// `lead` frames after its effect starts (the effect's first stroke comes 0.62 s in)
const THUNDER = { n: 5, lead: 37, every: 12, r: 20, hit: [14, [80, 6.4, 0.9]] };
// CHAIN ARC (RAIJIN): he points the blade; a lightning arc hops from it to you and on along the roof, then burns `hold`
const CHAIN = { wind: 30, hop: 90, hops: 3, hold: 22, w: 12, hit: [12, [40, 5.6, 0.8]] };
// MIASMA (DOKU): flasks thrown at you burst into poison clouds that hang there - inside one you take `hit` every
// `tick` frames and move at half speed
const MIASMA = { n: 2, every: 26, land: 30, life: 230, r: 42, tick: 30, slow: 8, hit: [4, [80, 2, 0.1]] };
// VENOM POOLS (DOKU): poison bubbles up into pools under you (and either side) - standing in one hurts and slows
const VENOM = { n: 3, grow: 34, life: 300, w: 40, tick: 30, slow: 8, hit: [5, [80, 2.5, 0.15]] };
// EVENT HORIZON (YAMI): a black hole opens over the roof and drags everyone toward it; its middle hurts in ticks;
// then it collapses in a burst
const VOIDH = { y: -110, open: 30, life: 190, pull: 0.42, reach: 260, r: 26, tick: 18, hit: [6, [90, 2.5, 0.2]], burst: [14, [80, 7, 1.0]], br: 60 };
// VOID CANNON (YAMI): a violet beam charges in his hand (`charge` frames) and fires at where you were for `hold` frames
const CANNON = { charge: 33, hold: 60, w: 12, hit: [10, [30, 5.8, 0.85]] };
// AGGRESSION: the longest pause between his attacks (`waitLow` once enraged), how close he stalks you and how fast,
// and the chance a melee attack chains straight into its follow-up (`FOLLOW`: what comes next)
const AGGRO = { wait: 26, waitLow: 14, near: 120, chase: 1.3, follow: 0.45 };
const FOLLOW = { cross: 'iai', iai: 'cross', blink: 'cross', cleave: 'crimson', drop: 'cross', gale: 'iai', xcut: 'whirl', whirl: 'senjin', impale: 'xcut' };
// HLB - CONDEMNED: he trudges in, raises the blade for a long, shaking wind-up (a red mark shows where), then one slam
// that ends stocks; slow shockwaves roll off both ways and he's stuck in the roof for `rest` frames after (punish him)
const HAMMER = { near: 110, walk: 90, wind: 84, reach: 50, r: 80, hit: [30, [85, 4, 0.3]], wave: { speed: 3.4, life: 80, h: 40, hit: [16, [80, 3.6, 0.3]] }, rest: 60 };   // (low knockback: the chop leaves you STUNNED - kagariBrick.js)
// HLB - BRICK WALL: a long wind-up punch into the roof; a wall of bricks rises and grinds slowly along it at you - jump it
const WALL = { wind: 60, speed: 2.4, life: 240, h: 62, w: 20, hit: [22, [60, 4, 0.35]] };
// HLB - CAVE-IN: he stomps the roof; huge bricks fall slowly on long-warned shadows (one on every player first)
const CAVE = { wind: 56, n: 5, warn: 70, every: 14, s: 20, fall: 0.35, hit: [24, [80, 3.8, 0.3]] };
// THE CUTSCENES: at `brickAt` health he takes out HLB (BRICK), at `clashAt` the blade lock (CLASH); `bars` = letterbox height
const CINE = { brickAt: 0.75, clashAt: 0.15, bars: 30 };
// TAKE A HIT (the HLB cutscene): its beats in frames
const BRICKCUT = { n: 300, line1: 12, line2: 70, reach: 120, cutin: 150, on: 196, line3: 226 };
// CLASH (the blade-lock cutscene): the lunge, the lock (split panels), the core cracking; after it he's STAGGERED
// for `stag` frames - no attacks, the core x`mult`
const CLASH = { n: 230, run: 34, lock: 34, crack: 128, line1: 60, line2: 150, stag: 150, mult: 2.6 };
// THE KAIJU: his size, walk; GROUND POUND, RAMPAGE, ROAR, CORE BEAM, CLAW COMBO, KAIJU FOXFIRE
// ROKUJIN: how big, how fast he glides; `hp` = the share of his health left when THE FOURTH MASK goes on (bossBase's `rageAt`)
const KAIJU = { size: 1.5, walk: 2.2, hp: 0.3 };
const POUND = { rise: 26, mark: 46, fall: 10, r: 84, hit: [18, [78, 7.2, 1.05]], wave: { speed: 8, life: 46, h: 34, hit: [10, [60, 5.6, 0.7]] } };
const RUSH = { wind: 30, speed: 9, hit: [16, [35, 7.0, 1.0]] };
const ROAR = { wind: 24, len: 60, push: 0.9, rocks: 5, warn: 40, hit: [9, [80, 5, 0.6]] };
const BEAM = { charge: 64, fire: 34, w: 22, hit: [14, [45, 6.2, 0.9]] };
const CLAW = { reach: 120, hits: [[10, [40, 5.6, 0.8]], [10, [60, 5.8, 0.8]], [13, [70, 6.6, 1.0]]] };
// the core (the kaiju's weak point): x `mult`, x `charge` while it charges, x `low` once THE CORE IS EXPOSED
const CORE = { mult: 1.6, charge: 2.2, low: 2.0 };
// THE CORE IS EXPOSED: below this much health he's faster (`fast`) and the core is worth more
const LOW = { at: 0.1, fast: 1.25 };
// THE FOURTH MASK (the transformation cutscene): its beats
// THE FOURTH MASK (frames, 10 s): kneel, the masks tear off the belt, he draws the bone mask from his coat, stares into it while
// it whispers, raises it to his face as the world goes dark, it goes ON (the city ignites), the nine masks slam into him, he grows, roars
const FORM = { n: 600, kneel: 30, fly: 96, draw: 140, look: 190, raise: 300, on: 372, slam: [384, 440], grow: [446, 520], roar: 530 };
// the fourth mask while he holds it: how big, how far in front of his face it ends up
const FMASK = { s0: 1.1, s1: 1.35, front: 7 };
// his death (DEMASKED): the core bursts, the masks fall off, he shrinks back and kneels
// (`lines`: his last words, frame and text, in the letterbox when someone's watching)
const DIE = { burst: 60, shrink: [70, 150], line: 170, len: 330, lines: [[96, '...HAH. THEY\'RE ALL CRACKED.'], [170, '...NOT BAD, HUNTER.'], [250, 'THE ROOF\'S YOURS. FOR TONIGHT.']] };
// hazards: NEON SIGN (falls on the mark) and STEAM VENT
const SIGN = { warn: 56, fall: 16, w: 60, hit: [12, [70, 6, 0.8]] };
const VENT = { xs: [-118, 112], warn: 50, on: 56, hit: [6, [88, 5.2, 0.5]] };
// the sky's placement on the background camera (its horizon sits behind the rooftop)
const SKY = { x: 320, y: 250 };
// the ledges: the water tower (left) and the billboard catwalk (right)
const LEDGE = { y: -118, l: [-262, -168], r: [168, 262] };

/** THE NEON ROOFTOP and KAGARI (see the top of the file). */
export class KagariBossStage extends BossArena {
  constructor(scene) {
    super();
    this.scene = scene; this.t = 0; this.hazardsOn = true; this.music = 'bgm_boss_kagari'; this.rageAt = KAIJU.hp;
    this.platforms = [
      { x1: -280, x2: 280, y: 0, solid: true, bottom: 70 },
      { x1: LEDGE.l[0], x2: LEDGE.l[1], y: LEDGE.y, solid: false },
      { x1: LEDGE.r[0], x2: LEDGE.r[1], y: LEDGE.y, solid: false },
    ];
    this.spawns = [{ x: -150, y: 0 }, { x: -60, y: 0 }, { x: -100, y: 0 }, { x: 150, y: 0 }];
    this.cycle = new HazardCycle(this, ['sign', 'vent'], { color: '#ff5ac8', stroke: '#14061e', gap: 700 });
    this.k = { x: 120, y: 0, dir: -1, p: { ...LEGS, ...POSES.idle }, alpha: 1, size: 1, form: 'man', mask: null, walk: 0, sink: 0, hidden: false };
    this.since = 0; this.count = 0;
    this.fires = []; this.slashes = []; this.waves = []; this.rocks = []; this.feathers = []; this.webs = []; this.patches = []; this.hands = []; this.cyclone = null; this.gaze = null; this.silk = null; this.walls = []; this.barK = 0; this.stag = 0; this.strikes = []; this.zones = []; this.hole = null; this.ray = null; this.arcs2 = null; this.arcs = []; this.ghosts = []; this.lines = []; this.fin = null; this.beam = null; this.belt = 1;
    this.sign = null; this.vent = null; this.imp = 0;
    this.sparkColor = 0xff4a6a; this.bodyW = 90; this.bodyH = 140;
  }

  // ================================================================ the arena
  /** Builds the sky and the far city (background camera), the rooftop's props, his layer, the roof's front, the effects. */
  draw(world, bg) {
    const s = this.scene;
    const sky = s.add.graphics().setScrollFactor(0.12).setPosition(SKY.x, SKY.y); bg.push(sky); this.paintSky(sky); this.hellLayers('sky', bg);
    this.lightG = s.add.graphics().setScrollFactor(0.12).setPosition(SKY.x, SKY.y); bg.push(this.lightG);   // (searchlights, every frame)
    const city = s.add.graphics().setScrollFactor(0.3).setPosition(SKY.x, SKY.y + 20); bg.push(city); this.paintCity(city); this.hellLayers('city', bg);
    const back = s.add.graphics(); world.push(back); this.paintRoofBack(back);
    this.neonDraw(world, bg);                                                                // (a rival's roof: more neon - kagariNeon.js)
    this.signG = s.add.graphics(); world.push(this.signG);                                   // (the billboard's flickering glow)
    this.backFx = s.add.graphics(); world.push(this.backFx);                                 // (behind him: the fin's wake, marks)
    this.bodyG = s.add.graphics(); world.push(this.bodyG);
    const front = s.add.graphics(); world.push(front); this.paintRoofFront(front);
    this.fxG = s.add.graphics(); world.push(this.fxG);
    this.cycle.makeBanner(s);
  }
  /** The sky: night bands down to the city's magenta glow, stars, a huge moon behind thin clouds, the dead kaiju on the skyline. */
  paintSky(g) {
    const bands = C.sky, top = -330, bot = 40;
    bands.forEach((c, i) => { g.fillStyle(c, 1); g.fillRect(-420, top + i * (bot - top) / bands.length, 840, (bot - top) / bands.length + 1); });
    for (let i = 0; i < 70; i++) { const x = ((i * 137) % 820) - 410, y = top + ((i * 71) % 200); g.fillStyle(0xe8e0ff, i % 3 ? 0.5 : 0.9); g.fillRect(x, y, i % 5 ? 1 : 2, i % 5 ? 1 : 2); }
    const mx = 150, my = -190;
    for (let i = 6; i > 0; i--) { g.fillStyle(0xffd8e8, 0.03 * i); g.fillCircle(mx, my, 60 + i * 14); }
    g.fillStyle(0xf8eef4, 1); g.fillCircle(mx, my, 58); g.fillStyle(0xe0d0dc, 1); g.fillCircle(mx + 14, my + 12, 12); g.fillCircle(mx - 22, my - 8, 8); g.fillCircle(mx - 6, my + 26, 6);
    for (const [cx, cy, w] of [[100, -176, 190], [210, -212, 140], [-200, -150, 220]]) { g.fillStyle(0x2a1a3e, 0.75); g.fillEllipse(cx, cy, w, 14); g.fillStyle(0x4a2a58, 0.6); g.fillEllipse(cx + 10, cy - 4, w * 0.7, 6); }
    g.fillStyle(0x0e0a1e, 1);                                                                // THE DEAD KAIJU on the skyline: a ribbed back, spines, a skull
    g.fillEllipse(-210, 18, 300, 70);
    for (let i = 0; i < 9; i++) { const x = -330 + i * 28; g.fillTriangle(x, -6, x + 10, -46 - (i % 3) * 12 - Math.sin(i) * 8, x + 20, -6); }
    g.fillEllipse(-60, 6, 70, 40); g.fillTriangle(-40, -6, -10, -34, -24, 2); g.fillStyle(0xff3a5a, 0.8); g.fillCircle(-54, 0, 2);
    for (let i = 0; i < 5; i++) { g.fillStyle(0x0e0a1e, 1); g.fillRect(-300 + i * 50, 0, 4, 30); }                    // ribs
    for (let i = 0; i < 4; i++) { g.fillStyle(0xff2a3a, 0.9); g.fillRect(-280 + i * 70, -2 - (i % 2) * 12, 2, 2); }   // warning lights on the cordon
  }
  /** The city between: two rows of towers, windows, neon signs running up them, red lights on their tops. */
  paintCity(g) {
    let s = 9; const R = () => ((s = (s * 16807) % 2147483647) / 2147483647);
    for (const [col, lit, top, w0] of [[C.far, C.farLit, -150, 26], [C.mid, C.midLit, -110, 40]]) {
      let x = -460;
      while (x < 460) {
        const w = w0 + R() * w0, h = 60 + R() * (top < -120 ? 130 : 160);
        g.fillStyle(col, 1); g.fillRect(x, -h, w, h + 60);
        if (R() < 0.3) g.fillRect(x + w / 2 - 1, -h - 16, 2, 16);
        for (let wy = -h + 6; wy < 40; wy += 7) for (let wx = x + 3; wx < x + w - 3; wx += 5) if (R() < 0.18) { g.fillStyle(lit, 0.6 + R() * 0.4); g.fillRect(wx, wy, 2, 3); }
        if (R() < 0.45 && top > -130) {                                                    // a vertical neon sign
          const c = C.neon[Math.floor(R() * 4)], sx = R() < 0.5 ? x - 4 : x + w - 4, sy = -h + 20 + R() * 40, sh = 30 + R() * 40;
          g.fillStyle(0x07060c, 1); g.fillRect(sx, sy, 9, sh); g.lineStyle(1, c, 0.9); g.strokeRect(sx, sy, 9, sh); g.lineStyle(0);
          for (let k = sy + 4; k < sy + sh - 4; k += 7) { g.fillStyle(c, 0.9); g.fillRect(sx + 2, k, 5, 4); }
          g.fillStyle(c, 0.12); g.fillRect(sx - 8, sy - 6, 25, sh + 12);
        }
        if (R() < 0.5) { g.fillStyle(0xff2a3a, 1); g.fillRect(x + w / 2, -h - 2, 2, 2); }
        x += w + 2;
      }
    }
    g.fillStyle(0xff3aa8, 0.08); g.fillRect(-460, -30, 920, 90);                              // the street glow below
  }
  /** The rooftop's back: the water tower on stilts (left ledge), the billboard on its frame (right ledge), AC units, vents, an antenna, pipes. */
  paintRoofBack(g) {
    const [l1, l2] = LEDGE.l, y = LEDGE.y, cx = (l1 + l2) / 2;
    for (const x of [l1 + 10, l2 - 10, cx]) { g.fillStyle(INK, 1); g.fillRect(x - 4, y, 8, -y); g.fillStyle(C.rust, 1); g.fillRect(x - 2, y, 4, -y); }
    g.lineStyle(2, C.rust, 1); g.lineBetween(l1 + 10, y + 20, l2 - 10, -30); g.lineBetween(l2 - 10, y + 20, l1 + 10, -30); g.lineStyle(0);
    g.fillStyle(INK, 1); g.fillRect(l1 - 3, y - 3, l2 - l1 + 6, 9);
    g.fillStyle(0x5a3a2a, 1); g.fillRect(l1, y, l2 - l1, 5);
    g.fillStyle(INK, 1); g.fillRoundedRect(cx - 40, y - 92, 80, 92, 8);                       // the tank
    for (let i = 0; i < 7; i++) { g.fillStyle(i % 2 ? 0x4a3024 : 0x5a3a2a, 1); g.fillRect(cx - 37 + i * 10.6, y - 86, 10.6, 86); }
    g.fillStyle(0x7a5a44, 0.5); g.fillRect(cx - 30, y - 86, 6, 86);
    for (const by of [y - 70, y - 40, y - 12]) { g.fillStyle(INK, 1); g.fillRect(cx - 40, by, 80, 3); }
    g.fillStyle(INK, 1); g.fillTriangle(cx - 46, y - 90, cx + 46, y - 90, cx, y - 118); g.fillStyle(0x3a2a24, 1); g.fillTriangle(cx - 40, y - 92, cx + 40, y - 92, cx, y - 114);
    for (let ly = y - 4; ly > y - 90; ly -= 8) { g.fillStyle(C.steel[2], 1); g.fillRect(cx + 26, ly, 10, 2); } g.fillRect(cx + 26, y - 90, 2, 90); g.fillRect(cx + 34, y - 90, 2, 90);
    const [r1, r2] = LEDGE.r, bx = (r1 + r2) / 2;                                            // the billboard
    for (const x of [r1 + 12, r2 - 12]) { g.fillStyle(INK, 1); g.fillRect(x - 4, y - 120, 8, 120 - y); g.fillStyle(C.steel[2], 1); g.fillRect(x - 2, y - 120, 4, 120 - y); }
    g.lineStyle(2, C.steel[2], 1); g.lineBetween(r1 + 12, -10, r2 - 12, y + 10); g.lineBetween(r2 - 12, -10, r1 + 12, y + 10); g.lineStyle(0);
    g.fillStyle(INK, 1); g.fillRect(bx - 74, y - 132, 148, 106);
    g.fillStyle(0x14061e, 1); g.fillRect(bx - 70, y - 128, 140, 98);
    g.fillStyle(INK, 1); g.fillRect(r1 - 3, y - 3, r2 - r1 + 6, 8); g.fillStyle(C.steel[1], 1); g.fillRect(r1, y - 1, r2 - r1, 3);   // the catwalk
    for (let x = r1; x <= r2; x += 10) { g.fillStyle(C.steel[2], 1); g.fillRect(x, y - 14, 2, 14); } g.fillRect(r1, y - 14, r2 - r1, 2);
    for (const [ax, w] of [[-74, 58], [36, 46]]) {                                            // AC units
      g.fillStyle(INK, 1); g.fillRect(ax - 2, -34, w + 4, 36); g.fillStyle(C.steel[1], 1); g.fillRect(ax, -32, w, 32);
      g.fillStyle(C.steel[2], 1); g.fillCircle(ax + w / 2, -16, 11); g.fillStyle(INK, 1); g.fillCircle(ax + w / 2, -16, 9);
      for (let i = 0; i < 3; i++) { g.lineStyle(2, C.steel[2], 1); g.lineBetween(ax + w / 2, -16, ax + w / 2 + Math.cos(i * 2.1) * 8, -16 + Math.sin(i * 2.1) * 8); } g.lineStyle(0);
    }
    for (const vx of VENT.xs) { g.fillStyle(INK, 1); g.fillRect(vx - 9, -22, 18, 22); g.fillStyle(C.steel[2], 1); g.fillRect(vx - 7, -20, 14, 20); g.fillStyle(INK, 1); g.fillRect(vx - 11, -24, 22, 5); }
    g.fillStyle(INK, 1); g.fillRect(-8, -150, 3, 150); g.fillRect(-18, -136, 22, 2); g.fillRect(-14, -120, 14, 2);   // the antenna
    g.fillStyle(C.steel[2], 1); g.fillRect(-280, -8, 560, 4); g.fillRect(-200, -14, 3, 8); g.fillRect(150, -14, 3, 8);   // a pipe along the back
  }
  /** The roof slab's front: the lit top edge, the parapet, concrete with water stains, puddles that throw the neon back. */
  paintRoofFront(g) {
    g.fillStyle(INK, 1); g.fillRect(-286, -2, 572, 76);
    g.fillStyle(C.roof[1], 1); g.fillRect(-282, 0, 564, 8);
    g.fillStyle(C.roof[0], 1); g.fillRect(-282, 0, 564, 2);
    g.fillStyle(C.roof[3], 1); g.fillRect(-282, 8, 564, 62);
    for (let i = 0; i < 24; i++) { g.fillStyle(C.roof[4], 0.6); g.fillRect(-276 + i * 23, 10, 2 + (i % 3), 18 + (i * 7) % 30); }   // water stains running down
    g.fillStyle(C.roof[2], 1); for (let x = -282; x < 282; x += 46) g.fillRect(x, 8, 2, 62);
    for (const [px, w, c] of [[-150, 70, 0xff3aa8], [40, 90, 0x3af0ff], [210, 50, 0xffe04a]]) {   // puddles on the roof
      g.fillStyle(0x14141e, 1); g.fillEllipse(px, 3, w, 5); g.fillStyle(c, 0.5); g.fillEllipse(px - w * 0.15, 3, w * 0.4, 2); g.fillStyle(0xffffff, 0.4); g.fillRect(px + w * 0.1, 2, 6, 1);
    }
  }

  // ================================================================ the boss
  /** In a boss fight: hazards come less often, and the screen layer for his cut-ins and impact frames. */
  makeBoss(match) {
    this.cycle.gap = 1300; this.cycle.next = 1500;
    const s = match;
    this.uiG = s.add.graphics().setDepth(29);
    const T = (size, col) => s.add.text(0, 0, '', { fontFamily: FONT, fontSize: size + 'px', color: col, stroke: '#07060c', strokeThickness: Math.max(3, size / 3) }).setDepth(29).setVisible(false);
    this.cutT = T(26, '#ffffff'); this.cutS = T(8, '#ffffff'); this.sfxT = T(16, '#ffffff').setOrigin(0.5);
    this.whoT = T(7, '#ff4a5a').setOrigin(0.5, 0); this.subT = T(9, '#ffffff').setOrigin(0.5, 0).setAlign('center').setWordWrapWidth(560);
    s.addUI(this.uiG, this.cutT, this.cutS, this.sfxT, this.whoT, this.subT);
    this.neonSetup(match);
  }
  /** His chest: what the camera, the death and the CPU aim at. */
  core() { const j = this.joints(); return { x: j.chest.x, y: j.chest.y }; }
  /** The camera keeps the roof and him in view (up in the air too). */
  camPoints() {
    if (!this.boss) return [];
    const p = [{ x: -260, y: -200 }, { x: 260, y: 0 }];
    if (this.boss.dying) return p;
    if (this.k.y < -40 && !this.k.hidden) p.push({ x: this.k.x, y: this.k.y - 150 * this.k.size });
    return p;
  }
  /**
   * Where he can be hit. As a man: head (x1.3, x`SWAP.bare` while his face is bare in a swap), body x0.9, legs x0.7.
   * As the kaiju: the CORE x`CORE.mult` (more while it charges or once exposed), head x1, body x0.6, legs x0.5. Nothing while hidden.
   */
  hurt() {
    const K = this.k; if (K.hidden || K.alpha < 0.5) return [];
    const j = this.joints(), sc = K.size, hd = 13 * sc;
    if (K.form === 'kaiju') {
      const cm = this.stag > 0 ? CLASH.mult : this.beam && this.beam.st === 'charge' ? CORE.charge : this.low ? CORE.low : CORE.mult;
      return [{ x1: j.chest.x - 14 * sc, y1: j.chest.y - 4 * sc, x2: j.chest.x + 14 * sc, y2: j.chest.y + 22 * sc, mult: cm, core: true },
        { x1: j.head.x - hd, y1: j.head.y - hd, x2: j.head.x + hd, y2: j.head.y + hd, mult: 1 },
        { x1: Math.min(j.hip.x, j.chest.x) - 26 * sc, y1: j.chest.y - 12 * sc, x2: Math.max(j.hip.x, j.chest.x) + 26 * sc, y2: j.hip.y + 10, mult: 0.6 },
        { x1: Math.min(j.ft1.x, j.ft2.x) - 12, y1: j.hip.y, x2: Math.max(j.ft1.x, j.ft2.x) + 12, y2: Math.max(j.ft1.y, j.ft2.y), mult: 0.5 }];
    }
    const bare = this.boss && this.boss.atk && this.boss.atk.name === 'swap' && this.boss.atk.t > SWAP.off && this.boss.atk.t < SWAP.on + 8;
    return this.neonHurt([{ x1: j.head.x - hd, y1: j.head.y - hd - 4, x2: j.head.x + hd, y2: j.head.y + hd, mult: bare ? SWAP.bare : 1.3, head: true },
      { x1: Math.min(j.hip.x, j.chest.x) - 16, y1: j.chest.y - 6, x2: Math.max(j.hip.x, j.chest.x) + 16, y2: j.hip.y + 8, mult: 0.9 },
      { x1: Math.min(j.ft1.x, j.ft2.x, j.hip.x) - 10, y1: j.hip.y, x2: Math.max(j.ft1.x, j.ft2.x, j.hip.x) + 10, y2: Math.max(j.ft1.y, j.ft2.y), mult: 0.7 }]);
  }
  /**
   * His skeleton in world space from his position, facing, pose and size: hips (set so his lower foot is on the floor),
   * chest, head, shoulders / elbows / hands, knees / feet, and the sword (hilt to tip). Returns the points.
   */
  joints() {
    if (this.k.form === 'kaiju') return this.shuraJoints();                                   // (ROKUJIN: kagariShura.js)
    const K = this.k, p = K.p, d = K.dir, sc = K.size, down = (a, l) => ({ x: Math.sin(a) * d * l * sc, y: Math.cos(a) * l * sc });
    const k1 = down(p.t1, DM.thigh), f1 = down(p.s1, DM.shin), k2 = down(p.t2, DM.thigh), f2 = down(p.s2, DM.shin);
    const drop = Math.max(k1.y + f1.y, k2.y + f2.y);
    const hip = { x: K.x, y: K.y + K.sink - drop };
    const chest = { x: hip.x + Math.sin(p.lean) * d * DM.torso * sc, y: hip.y - Math.cos(p.lean) * DM.torso * sc };
    const nl = (DM.neck + DM.head) * sc, head = { x: chest.x + Math.sin(p.lean + p.head) * d * nl, y: chest.y - Math.cos(p.lean + p.head) * nl };
    const add = (a, v) => ({ x: a.x + v.x, y: a.y + v.y });
    const s1 = { x: chest.x + d * 7 * sc, y: chest.y + 4 * sc }, s2 = { x: chest.x - d * 7 * sc, y: chest.y + 3 * sc };
    const e1 = add(s1, down(p.u1, DM.upper)), h1 = add(e1, down(p.f1, DM.fore)), e2 = add(s2, down(p.u2, DM.upper)), h2 = add(e2, down(p.f2, DM.fore));
    const sv = { x: Math.sin(p.sw) * d, y: -Math.cos(p.sw) }, bl = DM.blade * (K.form === 'kaiju' ? 0.8 : 1) * sc;
    const kn1 = add(hip, k1), ft1 = add(kn1, f1), kn2 = add(hip, k2), ft2 = add(kn2, f2);
    return { hip, chest, head, s1, e1, h1, s2, e2, h2, kn1, ft1, kn2, ft2, sv, tip: { x: h1.x + sv.x * bl, y: h1.y + sv.y * bl } };
  }
  /** Moves his pose part of the way (k) toward a named pose (plus his standing legs where it gives none). */
  aim(name, k) { const P = { ...LEGS, ...POSES[name] }, p = this.k.p; for (const key of Object.keys(P)) p[key] = lerp(p[key] ?? P[key], P[key], k); }
  /** His walk: legs swinging, coat flapping, toward x at sp. Returns true once he's there. */
  walkTo(x, sp) {
    const K = this.k, dx = clamp(x, -DM.range, DM.range) - K.x;
    if (Math.abs(dx) < 6) return true;
    K.dir = Math.sign(dx); K.x += Math.sign(dx) * Math.min(Math.abs(dx), sp); K.walk += sp * 0.08;
    if (K.form === 'kaiju') { this.shuraIdle(); return false; }                              // (ROKUJIN glides)
    const w = Math.sin(K.walk);
    this.aim(K.form === 'kaiju' ? 'roar' : 'idle', 0.15); K.p.lean = K.form === 'kaiju' ? 0.3 : 0.18;
    K.p.t1 = 0.1 + w * 0.6; K.p.s1 = K.p.t1 - 0.3 - Math.max(0, -w) * 0.6; K.p.t2 = 0.1 - w * 0.6; K.p.s2 = K.p.t2 - 0.3 - Math.max(0, w) * 0.6;
    if (K.form === 'kaiju' && Math.floor(K.walk / Math.PI) !== Math.floor((K.walk - sp * 0.08) / Math.PI)) { sfx('land', 0.5, 0.5); this.match.shake(2.5, 4); }
    return false;
  }
  /** How fast he walks. */
  speed() { return this.k.form === 'kaiju' ? KAIJU.walk * (this.low ? 1.3 : 1) : DM.walk * (this.boss && this.boss.phase === 2 ? 1.2 : 1) * (this.k.mask === 'hlb' ? 0.7 : 1); }
  /** Wind-ups and pauses: the difficulty's speed, and quicker again once THE CORE IS EXPOSED. */
  sp(n) { return Math.max(1, Math.round(BossArena.prototype.sp.call(this, n) / (this.low ? LOW.fast : 1))); }
  /** Faces the nearest player (or keeps his way). */
  faceTo(tg) { if (tg) this.k.dir = Math.sign(tg.x - this.k.x) || this.k.dir; }
  /** Steps him n px the way he faces (kept on the roof). */
  nudge(n) { this.k.x = clamp(this.k.x + this.k.dir * n, -DM.range, DM.range); }
  /** Hitboxes along his blade (hilt to tip) for one swing. */
  swordHits(out, id, [dmg, kb], more = {}) {
    const j = this.joints(), r = 16 * this.k.size;
    for (let i = 1; i <= 4; i++) { const q = i / 4, x = lerp(j.h1.x, j.tip.x, q), y = lerp(j.h1.y, j.tip.y, q); out.push(this.bhit(id + i, x - r, y - r, x + r, y + r, dmg, kb, { dirX: this.k.dir, ...more })); }
  }
  /** A slash arc left in the air (white core, the aura's colour round it), from the sword's sweep. */
  arc(x, y, r, a0, a1, col) { this.arcs.push({ x, y, r, a0, a1, col, life: 12 }); }
  /** An afterimage of him in the aura colour. */
  ghost(col) { this.ghosts.push({ j: this.joints(), life: 12, col: col ?? this.aura(), size: this.k.size }); }
  /** An IMPACT FRAME: for a couple of frames the picture goes to inverted ink with a burst of lines (the big hits only). */
  impact(x, y) { this.imp = 3; this.impAt = { x, y }; }
  /** A big sound word in screen space over the action (SHING!, KRAK!, GRAAAH!). */
  word(text, col = '#ffffff') { this.wordT = { text, col, t: 0 }; }
  /** His masks (the belt): NEON only on a rival's roof. */
  beltList() { return BELT.filter((m) => m !== 'neon' || this.neonRival()); }
  /** His aura colour: his mask's, the kaiju's red, or the bare blade's white. */
  aura() { return this.k.form === 'kaiju' ? 0xff3a2a : this.k.mask ? MASKS[this.k.mask].aura : 0xd8e0ff; }

  /**
   * What he'll do. The kaiju has his own list; as a man, a mask SWAP first (and every `SWAP.every` attacks), then his
   * mask's moves (each mask also keeps DRAW CUT / CROSS SLASH). A follow-up picked by `aggro` (`next`) goes first.
   */
  pattern() {
    if (this.next) { const n = this.next; this.next = null; return [n]; }
    const neon = this.neonPattern(); if (neon) return neon;                                 // (the NEON mask: kagariNeon.js)
    if (this.k.form === 'kaiju') return this.shuraPattern();
    if (!this.k.mask || this.since >= SWAP.every) return ['swap'];
    return MASKS[this.k.mask].moves;
  }
  /** Every attack but the swap counts toward the next swap. */
  countUp(name) { if (name !== 'swap') this.since++; this.count++; }
  /** The drawing layers that make up the boss itself, for its death card's portrait (MatchScene.paintBossCard). */
  cardObjs() { return [this.bodyG]; }
  /** Which form he's in, for the death card's quote. */
  cardForm() { return this.k.form === 'kaiju' ? 'kaiju' : this.k.mask || 'base'; }
  rageLine() { return 'THE FOURTH MASK...'; }
  /** The camera for the mid-fight cutscenes and his death (when someone's watching), or the intro's. */
  introCam() {
    const B = this.boss;
    if (!this.cut && B && B.dying && this.watched && this.ccam) {                          // his death, framed close in the letterbox
      const j = this.joints(), w = B.dying < DIE.burst ? { x: j.chest.x, y: j.chest.y - 10, zoom: 1.45 } : B.dying < DIE.shrink[1] ? { x: j.chest.x, y: j.chest.y - 20, zoom: 1.25 } : { x: j.head.x, y: j.head.y + 30, zoom: 1.8 };
      this.ccam = { x: lerp(this.ccam.x, w.x, 0.06), y: lerp(this.ccam.y, w.y, 0.06), zoom: lerp(this.ccam.zoom, w.zoom, 0.06) };
      return { ...this.ccam, exact: true };
    }
    if (!this.cut) return BossArena.prototype.introCam.call(this);
    const w = this.cut.shot || { x: 0, y: -120, zoom: 1 }, k = this.cut.snap ? 1 : 0.08; this.cut.snap = false;
    this.ccam = { x: lerp(this.ccam.x, w.x, k), y: lerp(this.ccam.y, w.y, k), zoom: lerp(this.ccam.zoom, w.zoom, k) };
    return { ...this.ccam, exact: true };
  }
  /** A real player's intro: from now on mid-fight cutscenes play (`watched`). */
  startIntro(match) { BossArena.prototype.startIntro.call(this, match); this.watched = true; }

  /** At rest: he faces you, breathes in the rain, and stalks in close if you keep away (or sways, STAGGERED). */
  idle(match) {
    const K = this.k, tg = this.nearest(match, K.x);
    if (K.y < 0) { K.y = Math.min(0, K.y + 8); return; }
    if (this.stag > 0) { this.aim('crouch', 0.1); K.p.lean = 0.7 + Math.sin(this.t * 0.2) * 0.08; K.p.head = 0.4; return; }   // STAGGERED
    if (tg && Math.abs(tg.x - K.x) > AGGRO.near + 30) this.walkTo(tg.x - Math.sign(tg.x - K.x) * AGGRO.near, this.speed() * AGGRO.chase);
    else {
      this.faceTo(tg);
      if (K.form === 'kaiju') this.shuraIdle();
      else { this.aim('stance', 0.1); K.p.lean = 0.2 + Math.sin(this.t * 0.06) * 0.03; }
    }
  }

  // ---------------------------------------------------------------- the masks
  /** Picks his next mask: one he hasn't worn since he last went through them all (never the one he has on), and resets the swap count. */
  start_swap(match, a) {
    this.worn = this.worn || new Set(); if (this.k.mask) this.worn.add(this.k.mask);
    const all = [...ORDER, ...(this.hlbOn ? ['hlb'] : []), ...(this.neonOn ? ['neon'] : [])];
    let left = all.filter((m) => !this.worn.has(m) && m !== this.k.mask);
    if (!left.length) { this.worn.clear(); left = all.filter((m) => m !== this.k.mask); }
    if (this.hlbDue) { left = ['hlb']; this.hlbDue = false; }
    a.to = left[Math.floor(Math.random() * left.length)]; this.since = 0;
  }
  /**
   * MASK SWAP: his back hand goes to his face - the old mask comes off (his bare face: x`SWAP.bare` there), back on the
   * belt; he takes the next one off the belt and puts it on - a manga CUT-IN slides across the screen with its name.
   */
  atk_swap(match, a) {
    const K = this.k, t = a.t;
    this.aim('mask', 0.18);
    if (t === SWAP.off) { K.mask = null; sfx('whoosh', 0.6, 1.3); }
    if (t === SWAP.on) {
      K.mask = a.to; if (a.to === 'neon') this.odFired = false; const M = MASKS[a.to];
      sfx('shing', 0.9, 0.7); sfx('roar', 0.4, 1.6); match.shake(4, 8);
      this.cutin = { m: a.to, t: 0 };
      const j = this.joints();
      for (let i = 0; i < 26; i++) { const q = i / 26 * Math.PI * 2; match.particles.push({ x: j.head.x, y: j.head.y, vx: Math.cos(q) * 4, vy: Math.sin(q) * 4, life: 24, color: i % 2 ? M.aura : 0xffffff, size: 3, drag: 0.9 }); }
    }
    return t >= SWAP.len;
  }

  // ---------------------------------------------------------------- any mask
  start_iai() { this.countUp('iai'); }
  /** DRAW CUT: he walks in, crouches into his draw with a red line across the roof - then he's through you in a flash, and the cut opens a beat later. */
  atk_iai(match, a, out) {
    const K = this.k, tg = this.nearest(match, K.x);
    if (a.s == null) {
      if (!tg || Math.abs(tg.x - K.x) < IAI.near || a.t > 70 || this.walkTo(tg.x - Math.sign(tg.x - K.x) * IAI.near, this.speed())) { a.s = a.t; this.faceTo(tg); a.x0 = K.x; a.x1 = clamp(K.x + K.dir * IAI.dash, -DM.range, DM.range); }
      return false;
    }
    const t = a.t - a.s, w = this.sp(IAI.wind);
    if (t < w) { this.aim('draw', 0.2); this.lines = [{ x1: a.x0, x2: a.x1, y: -34, k: t / w, col: 0xff2a3a }]; if (t === Math.round(w * 0.6)) sfx('shing', 0.5, 1.6); return false; }
    if (t < w + IAI.fast) {
      if (t === w) { sfx('slash', 1, 0.5); sfx('whoosh', 0.8, 0.6); this.lines = []; }
      const k = (t - w + 1) / IAI.fast; this.ghost(); K.x = lerp(a.x0, a.x1, k); this.aim('cut', 0.6);
      const xa = Math.min(a.x0, K.x), xb = Math.max(a.x0, K.x);
      out.push(this.bhit('iai' + a.id, xa - 10, -70, xb + 10, -2, ...IAI.hit, { dirX: K.dir }));
      this.speedLines = 10;
      return false;
    }
    this.aim('cut', 0.15);
    if (t === w + IAI.fast + 12) {                                                       // the cut opens behind him: SHING
      sfx('shing', 1, 0.9); this.word('SHING!', '#ff5a6a');
      const xa = Math.min(a.x0, a.x1), xb = Math.max(a.x0, a.x1);
      this.arcs.push({ line: true, x1: xa, x2: xb, y: -34, col: 0xff2a3a, life: 14 });
      out.push(this.bhit('iai2' + a.id, xa, -60, xb, -10, ...IAI.late, { dirX: K.dir }));
    }
    return t > w + IAI.fast + 46;
  }
  start_cross() { this.countUp('cross'); }
  /** CROSS SLASH: he closes in and cuts an X - a slash, then a rising cut. */
  atk_cross(match, a, out) {
    const K = this.k, tg = this.nearest(match, K.x);
    if (a.s == null) {
      if (!tg || Math.abs(tg.x - K.x) < CROSS.reach || a.t > 80 || this.walkTo(tg.x - Math.sign(tg.x - K.x) * 70, this.speed() * 1.2)) { a.s = a.t; this.faceTo(tg); }
      return false;
    }
    const t = a.t - a.s, w = this.sp(14), j = this.joints();
    if (t < w) { this.aim('up', 0.2); return false; }
    if (t < w + 6) { this.aim('s1', 0.6); this.nudge(3); if (t === w) { sfx('slash', 0.9, 0.8); this.arc(j.chest.x, j.chest.y, 52, -1.6, 0.8, this.aura()); } this.swordHits(out, 'x1' + a.id, CROSS.hits[0]); return false; }
    if (t < w + 14) { this.aim('s1', 0.2); return false; }
    if (t < w + 20) { this.aim('s2', 0.55); this.nudge(2); if (t === w + 14) { sfx('slash', 0.9, 1.0); this.arc(j.chest.x, j.chest.y, 56, 0.9, -1.2, 0xffffff); } this.swordHits(out, 'x2' + a.id, CROSS.hits[1]); return false; }
    this.aim('stance', 0.1);
    return t > w + 50;
  }

  // ---------------------------------------------------------------- KITSUNE
  start_foxfire(match, a) { this.countUp('foxfire'); a.n = 0; }
  /** FOXFIRE: blue wisps gather round him one by one, then fly at you in turn, homing a little; hit one to pop it. */
  atk_foxfire(match, a) {
    const K = this.k, j = this.joints(), g = this.sp(FOX.gather);
    this.aim('stance', 0.1);
    if (a.t <= g && a.t % Math.max(1, Math.floor(g / FOX.n)) === 0 && a.n < FOX.n) {
      const q = a.n / FOX.n * Math.PI * 2; a.n++;
      this.fires.push({ ox: Math.cos(q) * 34, oy: Math.sin(q) * 22 - 50, st: 'orbit', t: 0, x: K.x, y: K.y - 60, vx: 0, vy: 0, id: this.sid('fox'), q, col: 0x5ab8ff });
      sfx('flame', 0.4, 1.6);
    }
    let i = 0;
    for (const f of this.fires) {
      if (f.st !== 'orbit') continue;
      if (a.t > g + 10 + i * this.sp(FOX.every)) { const tg = this.nearest(match, f.x); f.st = 'fly'; f.t = 0; const dx = (tg ? tg.x : f.x + K.dir * 100) - f.x, dy = (tg ? tg.y - 26 : f.y) - f.y, d = Math.hypot(dx, dy) || 1; f.vx = dx / d * FOX.speed; f.vy = dy / d * FOX.speed; sfx('whoosh', 0.4, 1.5); }
      i++;
    }
    for (const f of this.fires) if (f.st === 'orbit') { f.q += 0.06; f.x = j.chest.x + Math.cos(f.q) * 40; f.y = j.chest.y - 20 + Math.sin(f.q) * 26; }
    return a.t > g + 20 + FOX.n * this.sp(FOX.every) + 30;
  }
  /** Moves the foxfire (homing, then straight) and its hits. */
  stepFires(match, out) {
    for (const f of this.fires) {
      f.t++;
      if (f.st === 'fly') {
        if (f.t < FOX.home) { const tg = this.nearest(match, f.x); if (tg) { const a0 = Math.atan2(f.vy, f.vx), a1 = Math.atan2(tg.y - 26 - f.y, tg.x - f.x); let da = a1 - a0; while (da > Math.PI) da -= Math.PI * 2; while (da < -Math.PI) da += Math.PI * 2; const a = a0 + clamp(da, -FOX.turn, FOX.turn), s = Math.hypot(f.vx, f.vy) * 1.01; f.vx = Math.cos(a) * s; f.vy = Math.sin(a) * s; } }
        f.x += f.vx; f.y += f.vy;
        const r = (f.big ? 1.7 : 1) * FOX.r;
        out.push(this.bhit(f.id, f.x - r, f.y - r, f.x + r, f.y + r, ...(f.big ? [10, [62, 5.2, 0.7]] : FOX.hit), { dirX: Math.sign(f.vx) || 1 }));
        if (f.t > FOX.life || f.y > 4 || Math.abs(f.x) > 600) f.dead = true;
      }
      if (f.st === 'orbit' && (!this.boss || !this.boss.atk || !['foxfire', 'kfox'].includes(this.boss.atk.name))) f.st = 'fly';
      if (match.frame % 2 === 0) match.particles.push({ x: f.x, y: f.y, vx: -f.vx * 0.1, vy: -0.6, life: 14, color: f.t % 4 < 2 ? 0x5ab8ff : 0xd8f0ff, size: 2 });
    }
    this.fires = this.fires.filter((f) => !f.dead);
  }
  start_blink(match, a) { this.countUp('blink'); a.n = 0; a.ph = 'out'; a.pt = 0; }
  /** BLINK STRIKE: he bursts into blue fire, it flares behind you, and he steps out of it cutting - three times. */
  atk_blink(match, a, out) {
    const K = this.k; a.pt++;
    if (a.ph === 'out') {
      if (a.pt === 1) { this.puffFox(match); sfx('flame', 0.7, 1.3); }
      K.alpha = Math.max(0, 1 - a.pt / 6); K.hidden = a.pt > 6;
      if (a.pt > 8) { const tg = this.nearest(match, K.x); const fx = tg ? tg.facing || 1 : 1; a.x = clamp((tg ? tg.x : 0) - fx * BLINK.behind, -DM.range, DM.range); a.dir = Math.sign((tg ? tg.x : 0) - a.x) || 1; a.ph = 'warn'; a.pt = 0; }
      return false;
    }
    if (a.ph === 'warn') { this.blinkMark = { x: a.x, k: a.pt / this.sp(BLINK.warn) }; if (a.pt >= this.sp(BLINK.warn)) { a.ph = 'cut'; a.pt = 0; K.x = a.x; K.dir = a.dir; K.hidden = false; K.alpha = 1; K.y = 0; this.blinkMark = null; this.aim('up', 1); this.puffFox(match); sfx('slash', 1, 0.9); } return false; }
    if (a.ph === 'cut') {
      this.aim('s1', 0.5); this.nudge(2);
      if (a.pt === 2) { const j = this.joints(); this.arc(j.chest.x, j.chest.y, 50, -1.4, 1.0, 0x5ab8ff); }
      if (a.pt < 8) this.swordHits(out, 'bk' + a.id + '-' + a.n, BLINK.hit);
      if (a.pt > 22) { a.n++; if (a.n >= BLINK.n) { a.ph = 'end'; a.pt = 0; } else { a.ph = 'out'; a.pt = 0; } }
      return false;
    }
    this.aim('stance', 0.1); return a.pt > 30;
  }
  /** A burst of blue foxfire where he stands (vanishing or arriving). */
  puffFox(match) { const j = this.joints(); for (let i = 0; i < 20; i++) match.particles.push({ x: j.chest.x + (Math.random() - 0.5) * 30, y: j.chest.y + (Math.random() - 0.5) * 60, vx: (Math.random() - 0.5) * 3, vy: -1 - Math.random() * 2, life: 22, color: i % 3 ? 0x5ab8ff : 0xffffff, size: 3, drag: 0.94 }); }

  // ---------------------------------------------------------------- SAME (shark)
  start_dive(match, a) { this.countUp('dive'); }
  /** SHARK DIVE: he leaps and dives into the roof as if it were water; his fin hunts you; ripples, then the jaws burst up under you. */
  atk_dive(match, a, out) {
    const K = this.k, t = a.t, s = this.sp(DIVE.sink);
    if (t <= s) { this.aim('air', 0.2); K.y = -Math.sin(t / s * Math.PI) * 60; if (t === s) { K.hidden = true; K.y = 0; this.splash(match, K.x); this.fin = { x: K.x, t: 0, st: 'chase' }; sfx('whoosh', 0.8, 0.7); } return false; }
    const F = this.fin; if (!F) return true;
    F.t++;
    if (F.st === 'chase') {
      const tg = this.nearest(match, F.x); if (tg) F.x += clamp(tg.x - F.x, -DIVE.speed, DIVE.speed); F.x = clamp(F.x, -DM.range, DM.range);
      out.push(this.bhit('fin' + a.id + Math.floor(F.t / 20), F.x - 10, -16, F.x + 10, 0, ...DIVE.fin));
      if (F.t > this.sp(DIVE.chase)) { F.st = 'warn'; F.t = 0; sfx('rumble', 0.6, 1.2); }
      return false;
    }
    if (F.st === 'warn') { if (F.t > this.sp(DIVE.warn)) { F.st = 'jaws'; F.t = 0; K.x = F.x; K.hidden = false; K.y = 0; this.splash(match, F.x); sfx('bighit', 0.9, 0.8); sfx('roar', 0.5, 1.4); match.shake(8, 10); this.word('CHOMP!', '#7af0ff'); } return false; }
    if (F.st === 'jaws') {
      out.push(this.bhit('jaw' + a.id, F.x - 34, -150, F.x + 34, 0, ...DIVE.hit));
      K.y = -Math.sin(Math.min(1, F.t / 30) * Math.PI) * 120; this.aim('up', 0.3);
      if (F.t > 30) { this.fin = null; K.y = 0; return false; }
      return false;
    }
    return true;
  }
  /** A splash of water bursting off the roof at x (the dive and the jaws). */
  splash(match, x) { for (let i = 0; i < 24; i++) match.particles.push({ x: x + (Math.random() - 0.5) * 30, y: -2, vx: (Math.random() - 0.5) * 5, vy: -2 - Math.random() * 5, life: 26, color: i % 3 ? 0x7af0ff : 0xffffff, size: 3, grav: 0.25 }); }
  start_tide() { this.countUp('tide'); }
  /** TIDE CUT: two cuts into the roof, each sends a wave of water along it both ways - jump them. */
  atk_tide(match, a) {
    const K = this.k, t = a.t, w = this.sp(TIDE.wind), g = this.sp(TIDE.gap);
    if (t < w) { this.aim('up', 0.15); return false; }
    for (const at of [w, w + g]) if (t === at) {
      sfx('slash', 0.9, 0.7); sfx('whoosh', 0.7, 0.5); this.splash(match, K.x + K.dir * 30);
      const j = this.joints(); this.arc(j.chest.x, j.chest.y, 54, -1.2, 1.4, 0x3ae0ff);
      for (const d of [-1, 1]) this.waves.push({ x: K.x + d * 30, dir: d, sp: TIDE.speed, life: TIDE.life, h: TIDE.h, kind: 'water', id: this.sid('tide'), hit: TIDE.hit });
    }
    if (t >= w && t < w + 10 || t >= w + g && t < w + g + 10) this.aim('down', 0.5); else if (t > w) this.aim('up', 0.15);
    return t > w + g + 40;
  }

  // ---------------------------------------------------------------- ONI
  start_cleave(match, a) { this.countUp('cleave'); }
  /** OVERHEAD CLEAVE: he leaps high, hangs over you with the blade up - then slams down: an impact frame, a burst, shockwaves both ways. */
  atk_cleave(match, a, out) {
    const K = this.k, t = a.t, r = this.sp(CLEAVE.rise), h = this.sp(CLEAVE.hang);
    if (t === 1) { a.x0 = K.x; const tg = this.nearest(match, K.x); a.x1 = clamp(tg ? tg.x : K.x, -DM.range, DM.range); this.faceTo(tg); sfx('whoosh', 0.8, 0.6); }
    if (t <= r) { const k = t / r; K.x = lerp(a.x0, a.x1, k); K.y = -Math.sin(k * Math.PI / 2) * 200; this.aim('up', 0.2); this.mark = { x: a.x1, k }; return false; }
    if (t <= r + h) { this.aim('up', 0.3); const tg = this.nearest(match, K.x); if (tg) { a.x1 = clamp(lerp(a.x1, tg.x, 0.05), -DM.range, DM.range); K.x = a.x1; } this.mark = { x: a.x1, k: 1 }; return false; }
    if (t <= r + h + CLEAVE.fall) { const k = (t - r - h) / CLEAVE.fall; K.y = -200 * (1 - k); this.aim('down', 0.6); this.ghost(); this.swordHits(out, 'cv' + a.id, CLEAVE.hit); return false; }
    if (t === r + h + CLEAVE.fall + 1) {
      K.y = 0; this.mark = null; sfx('bighit', 1, 0.5); sfx('slash', 0.9, 0.4); match.shake(12, 14); this.impact(K.x, 0); this.word('KRAK!', '#ff5a3a');
      out.push(this.bhit('cvb' + a.id, K.x - CLEAVE.r, -CLEAVE.r, K.x + CLEAVE.r, 0, ...CLEAVE.hit, { radial: true }));
      for (const d of [-1, 1]) this.waves.push({ x: K.x + d * 40, dir: d, sp: CLEAVE.wave.speed, life: CLEAVE.wave.life, h: CLEAVE.wave.h, kind: 'oni', id: this.sid('cvw'), hit: CLEAVE.wave.hit });
      this.debrisBurst(match, K.x, 0xff3a2a);
    }
    this.aim('down', 0.1);
    return t > r + h + CLEAVE.fall + 46;
  }
  /** Chunks of roof and sparks thrown up where something big lands. */
  debrisBurst(match, x, col) { for (let i = 0; i < 22; i++) match.particles.push({ x: x + (Math.random() - 0.5) * 40, y: -4, vx: (Math.random() - 0.5) * 8, vy: -2 - Math.random() * 6, life: 30, color: i % 3 === 0 ? col : i % 3 === 1 ? C.roof[0] : C.roof[2], size: 3 + (i % 2), grav: 0.3 }); }
  start_crimson() { this.countUp('crimson'); }
  /** CRIMSON CRESCENTS: three red crescent slashes thrown along the roof - low, high, low. */
  atk_crimson(match, a) {
    const K = this.k, t = a.t, w = this.sp(CRIMSON.wind), e = this.sp(CRIMSON.every);
    const tg = this.nearest(match, K.x); if (t < w) { this.faceTo(tg); this.aim('up', 0.15); return false; }
    for (let i = 0; i < 3; i++) if (t === w + i * e) {
      sfx('slash', 0.9, 0.7 + i * 0.1); this.aim('throw', 1);
      const y = CRIMSON.ys[i]; this.slashes.push({ x: K.x + K.dir * 30, y, dir: K.dir, id: this.sid('crim'), t: 0 });
      const j = this.joints(); this.arc(j.chest.x, j.chest.y, 46, -1.2, 1.2, 0xff3a2a);
    }
    if ((t - w) % e > 8) this.aim('up', 0.2);
    return t > w + 3 * e + 30;
  }
  /** Moves the crimson crescents and their hits. */
  stepSlashes(match, out) {
    for (const s of this.slashes) {
      s.t++; s.x += s.dir * CRIMSON.speed;
      out.push(this.bhit(s.id, s.x - 16, s.y - 26, s.x + 16, s.y + 26, ...CRIMSON.hit, { dirX: s.dir }));
      if (Math.abs(s.x) > 620) s.dead = true;
    }
    this.slashes = this.slashes.filter((s) => !s.dead);
  }
  /** Moves the floor waves (water, the oni's shockwaves, the kaiju's) and their hits. */
  stepWaves(match, out) {
    for (const w of this.waves) {
      w.life--; w.x += w.dir * w.sp;
      out.push(this.bhit(w.id, w.x - 14, -w.h, w.x + 14, 0, ...w.hit, { dirX: w.dir, ...(w.daze ? { daze: w.daze } : {}) }));
      if (match.frame % 3 === 0) match.particles.push({ x: w.x, y: -w.h * 0.6, vx: w.dir * 0.5, vy: -1.5, life: 16, color: w.kind === 'water' ? 0x7af0ff : w.kind === 'oni' ? 0xff5a3a : 0xffa030, size: 3, grav: 0.2 });
      if (w.life <= 0 || Math.abs(w.x) > 290) w.dead = true;
    }
    this.waves = this.waves.filter((w) => !w.dead);
  }

  // ---------------------------------------------------------------- TENGU (crow)
  start_gale(match, a) { this.countUp('gale'); a.v = 0; }
  /** GALE FEATHERS: he leaps, his coat beating like wings, and throws fans of black steel feathers down at you. */
  atk_gale(match, a) {
    const K = this.k, t = a.t, r = this.sp(GALE.rise), g = this.sp(GALE.gap);
    if (t === 1) { this.faceTo(this.nearest(match, K.x)); sfx('whoosh', 0.8, 1.2); }
    if (t <= r) { K.y = -Math.sin(t / r * Math.PI / 2) * 130; this.aim('air', 0.2); return false; }
    if (a.v < GALE.volleys && t === r + a.v * g + 4) {
      const tg = this.nearest(match, K.x), j = this.joints(), base = Math.atan2((tg ? tg.y - 20 : 0) - j.chest.y, (tg ? tg.x : K.x + K.dir * 120) - j.chest.x);
      for (let i = 0; i < GALE.n; i++) { const q = base + (i - (GALE.n - 1) / 2) * GALE.spread / (GALE.n - 1) * 2; this.feathers.push({ x: j.chest.x, y: j.chest.y, vx: Math.cos(q) * GALE.speed, vy: Math.sin(q) * GALE.speed, id: this.sid('fth'), t: 0 }); }
      sfx('shuriken', 0.8, 1.1); this.aim('throw', 1); this.arc(j.chest.x, j.chest.y, 44, -1.0, 1.2, 0x9ad8ff); a.v++;
      for (let i = 0; i < 8; i++) match.particles.push({ x: j.chest.x, y: j.chest.y, vx: (Math.random() - 0.5) * 4, vy: (Math.random() - 0.5) * 4, life: 20, color: i % 2 ? 0x15121c : 0x9ad8ff, size: 3, drag: 0.92 });
    }
    if (t < r + GALE.volleys * g + 16) { this.aim('air', 0.1); return false; }
    K.y = Math.min(0, K.y + 9); this.aim('crouch', 0.15);
    if (K.y === 0 && !a.land) { a.land = t; sfx('land', 0.6, 1); }
    return a.land && t > a.land + 26;
  }
  /** Moves the feathers (they stick in the roof where they land) and their hits. */
  stepFeathers(match, out) {
    for (const f of this.feathers) {
      f.t++;
      if (f.stuck) { if (f.t > 60) f.dead = true; continue; }
      f.x += f.vx; f.y += f.vy;
      out.push(this.bhit(f.id, f.x - 7, f.y - 7, f.x + 7, f.y + 7, ...GALE.hit, { dirX: Math.sign(f.vx) || 1 }));
      if (f.y >= -2) { f.y = -2; f.stuck = true; f.t = 0; }
      if (Math.abs(f.x) > 620 || f.y < -500) f.dead = true;
    }
    this.feathers = this.feathers.filter((f) => !f.dead);
  }
  start_cyclone(match, a) { this.countUp('cyclone'); }
  /** CYCLONE: a sweep of his blade starts a whirlwind that creeps along the roof after you, dragging you in, then bursts. */
  atk_cyclone(match, a) {
    const K = this.k, t = a.t, w = this.sp(CYCLONE.wind);
    if (t < w) { this.faceTo(this.nearest(match, K.x)); this.aim('up', 0.15); return false; }
    if (t === w) { this.aim('cut', 1); sfx('whoosh', 1, 0.6); sfx('slash', 0.7, 0.7); const j = this.joints(); this.arc(j.chest.x, j.chest.y, 60, -1.8, 1.6, 0x9ad8ff); this.cyclone = { x: K.x + K.dir * 50, t: 0, id: this.sid('cyc') }; }
    this.aim('stance', 0.08);
    return t > w + 40;
  }
  /** Moves the cyclone: it creeps after the nearest player, pulls everyone near it in, hits in ticks, then bursts. */
  stepCyclone(match, out) {
    const Cy = this.cyclone; if (!Cy) return;
    Cy.t++;
    const tg = this.nearest(match, Cy.x); if (tg) Cy.x += clamp(tg.x - Cy.x, -CYCLONE.speed, CYCLONE.speed); Cy.x = clamp(Cy.x, -270, 270);
    for (const f of match.fighters) { if (!f.alive || f.state === 'respawn') continue; const dx = Cy.x - f.x; if (Math.abs(dx) < CYCLONE.reach && f.y > -CYCLONE.h - 40) f.vx += Math.sign(dx) * CYCLONE.pull * (1 - Math.abs(dx) / CYCLONE.reach); }
    if (Cy.t < CYCLONE.life) out.push(this.bhit(Cy.id + '-' + Math.floor(Cy.t / CYCLONE.tick), Cy.x - CYCLONE.w, -CYCLONE.h, Cy.x + CYCLONE.w, 0, ...CYCLONE.hit));
    if (Cy.t % 12 === 0) sfx('whoosh', 0.3, 0.8 + Math.random() * 0.3);
    if (Cy.t === CYCLONE.life) { sfx('bighit', 0.7, 1.1); out.push(this.bhit(Cy.id + 'b', Cy.x - CYCLONE.w * 2, -CYCLONE.h, Cy.x + CYCLONE.w * 2, 0, ...CYCLONE.burst, { radial: true })); for (let i = 0; i < 24; i++) match.particles.push({ x: Cy.x, y: -Math.random() * CYCLONE.h, vx: (Math.random() - 0.5) * 9, vy: -Math.random() * 4, life: 24, color: i % 3 ? 0xd8ecff : 0x9ad8ff, size: 3, drag: 0.93 }); this.cyclone = null; }
  }

  // ---------------------------------------------------------------- KUMO (spider)
  start_web(match, a) { this.countUp('web'); a.n = 0; }
  /** SILK SNARE: he spits web shots at your feet; each splats into a sticky patch on the roof that slows you down. */
  atk_web(match, a) {
    const K = this.k, t = a.t, e = this.sp(WEB.every);
    this.aim('throw', 0.12);
    if (t % e === 0 && a.n < WEB.n) {
      const tg = this.nearest(match, K.x); this.faceTo(tg); a.n++;
      const j = this.joints(), tx = clamp((tg ? tg.x : K.x + K.dir * 100) + (a.n - 2) * 40, -260, 260), dx = tx - j.head.x, T = Math.max(14, Math.abs(dx) / WEB.speed);
      this.webs.push({ x: j.head.x, y: j.head.y, vx: dx / T, vy: (0 - j.head.y) / T - 0.25 * T / 2, id: this.sid('web') });
      sfx('whoosh', 0.5, 1.6);
    }
    return t > e * WEB.n + 30;
  }
  /** Moves the web shots and the sticky patches (they slow whoever stands in them). */
  stepWebs(match, out) {
    for (const w of this.webs) {
      w.vy += 0.25; w.x += w.vx; w.y += w.vy;
      out.push(this.bhit(w.id, w.x - 8, w.y - 8, w.x + 8, w.y + 8, ...WEB.hit, { dirX: Math.sign(w.vx) || 1 }));
      if (w.y >= -2) { w.dead = true; this.patches.push({ x1: w.x - WEB.w / 2, x2: w.x + WEB.w / 2, life: WEB.life }); sfx('land', 0.4, 1.8); }
    }
    this.webs = this.webs.filter((w) => !w.dead);
    for (const P of this.patches) { P.life--; for (const f of match.fighters) if (f.alive && f.grounded && f.y > -4 && f.x > P.x1 && f.x < P.x2) f.slow = Math.max(f.slow || 0, WEB.slow); }
    this.patches = this.patches.filter((P) => P.life > 0);
  }
  start_drop(match, a) { this.countUp('drop'); }
  /** SPIDER DROP: he climbs a silk line out of sight, hangs above you (his shadow tracks you), drops on you, then swings across the roof on the line. */
  atk_drop(match, a, out) {
    const K = this.k, t = a.t, c = this.sp(DROP.climb), h = this.sp(DROP.hang);
    if (t === 1) { a.ax = K.x; sfx('whoosh', 0.6, 1.4); }
    if (t <= c) { K.y = -(t / c) * 420; this.aim('up', 0.2); this.silk = { x: K.x, y: K.y }; return false; }
    if (t <= c + h) { K.hidden = true; const tg = this.nearest(match, a.mx ?? K.x); a.mx = clamp(lerp(a.mx ?? K.x, tg ? tg.x : 0, 0.1), -240, 240); this.mark = { x: a.mx, k: (t - c) / h }; this.silk = { x: a.mx, y: -300 }; return false; }
    if (t <= c + h + DROP.fall) { K.hidden = false; K.x = a.mx; const k = (t - c - h) / DROP.fall; K.y = -420 * (1 - k) - 30 * k; this.aim('down', 0.5); this.silk = { x: K.x, y: K.y }; this.ghost(0xc05aff); out.push(this.bhit('dp' + a.id, K.x - DROP.r, K.y - 60, K.x + DROP.r, K.y + 10, ...DROP.hit)); return false; }
    if (t === c + h + DROP.fall + 1) { this.mark = null; sfx('bighit', 0.8, 0.8); match.shake(8, 10); this.impact(K.x, 0); this.word('SNAP!', '#ff5ac8'); a.px = K.x; a.dir = K.x > 0 ? -1 : 1; K.dir = a.dir; }
    const st = t - (c + h + DROP.fall + 1), sw = this.sp(DROP.swing);
    if (st < sw) {                                                                       // the swing: a pendulum from the anchor above
      const k = st / sw, ang = (-0.9 + 1.8 * ease(k)) * a.dir, L = 180, ax = a.px + a.dir * L * 0.9;
      K.x = clamp(ax + Math.sin(ang) * L, -DM.range, DM.range); K.y = Math.min(0, -L * (1 - Math.cos(ang)) * 0.9 - 6); this.silk = { x: K.x, y: K.y, ax, ay: -L - 10 };
      this.aim('s1', 0.3); if (st % 3 === 0) this.ghost(0xc05aff);
      out.push(this.bhit('dps' + a.id, K.x - 30, K.y - 70, K.x + 30, K.y + 4, ...DROP.swingHit, { dirX: a.dir }));
      return false;
    }
    this.silk = null; K.y = 0; this.aim('crouch', 0.15);
    return st > sw + 24;
  }

  // ---------------------------------------------------------------- HOLLOW (the cursed mask)
  start_curse(match, a) { this.countUp('curse'); a.round = 0; }
  /** GRASPING DARK: purple marks spread on the roof under every player (and between them); black hands burst up from them - twice. */
  atk_curse(match, a, out) {
    const K = this.k, t = a.t, w = this.sp(CURSE.warn), len = w + CURSE.up + 10;
    this.aim('mask', 0.08); K.p.u1 = lerp(K.p.u1, 2.4, 0.1);
    const rt = t - a.round * len;
    if (rt === 1) {
      if (a.round === 0) { sfx('laugh', 0.4, 0.5); this.word('...', '#c09aff'); }
      const xs = match.fighters.filter((f) => f.alive && f.state !== 'respawn').map((f) => f.x);
      while (xs.length < CURSE.marks) xs.push((Math.random() - 0.5) * 480);
      this.hands = xs.slice(0, CURSE.marks + 1).map((x) => ({ x: clamp(x + (a.round ? (Math.random() - 0.5) * 60 : 0), -260, 260), t: 0, id: this.sid('hand') }));
      sfx('rumble', 0.5, 1.4);
    }
    for (const H of this.hands) {
      H.t = rt; H.k = Math.min(1, rt / w);
      if (rt === w) { sfx('scream', 0.25, 0.6); sfx('bighit', 0.5, 0.7); }
      if (rt >= w && rt < w + CURSE.up) out.push(this.bhit(H.id, H.x - CURSE.w / 2, -CURSE.h, H.x + CURSE.w / 2, 0, ...CURSE.hit));
    }
    if (rt >= len) { a.round++; this.hands = []; if (a.round >= CURSE.rounds) return true; }
    return false;
  }
  start_gaze(match, a) { this.countUp('gaze'); a.i = 0; }
  /** THE GAZE: the slit eye in his mask opens wide and a beam sweeps the roof end to end - at floor height (jump), then at ledge height (get down). */
  atk_gaze(match, a, out) {
    const K = this.k, t = a.t, o = this.sp(GAZE.open), sw = this.sp(GAZE.sweep), len = o + sw + 16;
    const rt = t - a.i * len, j = this.joints();
    if (rt === 1) { this.faceTo(this.nearest(match, K.x)); sfx('buzz', 0.5, 0.4); this.gaze = { y: GAZE.ys[a.i], x0: j.head.x, y0: j.head.y, k: 0, on: false, from: -K.dir }; }
    const G = this.gaze; if (!G) return true;
    this.aim('roar', 0.06); K.p.lean = 0.05;
    if (rt < o) { this.gazeK = rt / o; G.k = rt / o; G.x0 = j.head.x; G.y0 = j.head.y; return false; }
    if (rt < o + sw) {
      if (rt === o) { sfx('laser', 0.9, 0.5); match.shake(5, 10); G.on = true; }
      const k = (rt - o) / sw, x = lerp(G.from * 280, -G.from * 280, k); G.x = x;
      out.push(this.bhit('gz' + a.id + a.i, x - GAZE.w, G.y - GAZE.w, x + GAZE.w, G.y + GAZE.w, ...GAZE.hit, { dirX: -G.from }));
      return false;
    }
    G.on = false; this.gazeK = Math.max(0, 1 - (rt - o - sw) / 16);
    if (rt >= len) { a.i++; this.gaze = null; if (a.i >= GAZE.ys.length) { this.gazeK = 0; return true; } }
    return false;
  }

  // ---------------------------------------------------------------- HLB - HIT LIKE A BRICK
  start_hammer(match, a) { this.countUp('hammer'); }
  /** CONDEMNED: he trudges in, raises the blade over his head for a long, shaking wind-up with a red mark where it'll land - then one slam that ends stocks, slow shockwaves both ways, and he's stuck in the roof a moment. */
  atk_hammer(match, a, out) {
    const K = this.k, tg = this.nearest(match, K.x);
    if (a.s == null) {
      if (!tg || Math.abs(tg.x - K.x) < HAMMER.near || a.t > HAMMER.walk || this.walkTo(tg.x - Math.sign(tg.x - K.x) * (HAMMER.near - 10), this.speed())) { a.s = a.t; this.faceTo(tg); this.word('!!', '#ff7a3a'); sfx('rumble', 0.7, 0.6); }
      return false;
    }
    const t = a.t - a.s, w = this.sp(HAMMER.wind), hx = K.x + K.dir * HAMMER.reach;
    if (t < w) {
      this.aim('up', 0.08); K.x += Math.sin(t * 1.7) * 0.5 * (t / w); this.charge = t / w;
      this.mark = { x: hx, k: t / w, big: true, col: 0xff5a2a };
      if (t % 12 === 0) { sfx('rumble', 0.3 + 0.4 * t / w, 0.5); match.shake(1 + 3 * t / w, 6); }
      if (t === w - 12) this.hatchetGlint(match);                                         // the glint before the chop
      return false;
    }
    if (t === w) {
      this.charge = 0; this.mark = null; this.aim('down', 1);
      sfx('bighit', 1, 0.3); sfx('bighit', 0.8, 0.45); match.shake(22, 24); this.hatchet(match, hx, -4, 70, 'BRICK!!');
      out.push(this.bhit('hm' + a.id, hx - HAMMER.r, -HAMMER.r * 1.3, hx + HAMMER.r, 0, ...HAMMER.hit, { radial: true, daze: STUN.chop }));
      for (const d of [-1, 1]) this.waves.push({ x: hx + d * 40, dir: d, sp: HAMMER.wave.speed, life: HAMMER.wave.life, h: HAMMER.wave.h, kind: 'brick', id: this.sid('hmw'), hit: HAMMER.wave.hit, daze: STUN.wave });
      this.debrisBurst(match, hx, 0xc8582a); this.debrisBurst(match, hx, 0xffd8a8);
      return false;
    }
    if (t < w + 3) { out.push(this.bhit('hm' + a.id, hx - HAMMER.r, -HAMMER.r * 1.3, hx + HAMMER.r, 0, ...HAMMER.hit, { radial: true, daze: STUN.chop })); return false; }
    this.aim('down', 0.05); K.p.lean = 0.7;                                                // stuck in the roof: hit him now
    return t > w + this.sp(HAMMER.rest);
  }
  start_wall(match, a) { this.countUp('wall'); }
  /** BRICK WALL: a long wind-up, then he punches the roof and a wall of bricks heaves up and grinds along it at you - jump it. */
  atk_wall(match, a) {
    const K = this.k, t = a.t, w = this.sp(WALL.wind);
    if (t < w) { this.faceTo(this.nearest(match, K.x)); this.aim('up', 0.08); this.charge = t / w; if (t % 15 === 0) sfx('rumble', 0.4, 0.7); if (t === w - 10) this.hatchetGlint(match); return false; }
    if (t === w) { this.charge = 0; this.aim('down', 1); sfx('bighit', 1, 0.4); match.shake(12, 14); this.hatchet(match, K.x + K.dir * 40, -4, 60, 'KRAK!'); this.debrisBurst(match, K.x + K.dir * 40, 0xc8582a); this.walls.push({ x: K.x + K.dir * 44, dir: K.dir, t: 0, id: this.sid('wall') }); }
    this.aim('stance', 0.05);
    return t > w + 40;
  }
  /** Moves the brick walls: they rise, grind along the roof (a hit ends many stocks) and crumble at the end. */
  stepWalls(match, out) {
    for (const W of this.walls) {
      W.t++; const rise = Math.min(1, W.t / 12), h = WALL.h * rise;
      if (W.t > 12) W.x += W.dir * WALL.speed;
      out.push(this.bhit(W.id, W.x - WALL.w, -h, W.x + WALL.w, 0, ...WALL.hit, { dirX: W.dir, daze: STUN.wall }));
      if (W.t % 8 === 0) { sfx('rumble', 0.25, 0.8); match.particles.push({ x: W.x - W.dir * WALL.w, y: -2, vx: -W.dir, vy: -1, life: 18, color: 0x8a8a96, size: 4, grav: 0.1 }); }
      if (W.t > WALL.life || Math.abs(W.x) > 285) { W.dead = true; this.debrisBurst(match, W.x, 0xc8582a); sfx('bighit', 0.5, 0.8); }
    }
    this.walls = this.walls.filter((W) => !W.dead);
  }
  start_rubble(match, a) { this.countUp('rubble'); }
  /** CAVE-IN: he stamps the roof so hard it splits; huge bricks drop slowly onto shadows - one under every player, then more. */
  atk_rubble(match, a) {
    const K = this.k, t = a.t, w = this.sp(CAVE.wind);
    if (t < w) { this.aim('up', 0.08); this.charge = t / w; if (t % 14 === 0) sfx('rumble', 0.4, 0.6); if (t === w - 10) this.hatchetGlint(match); return false; }
    if (t === w) {
      this.charge = 0; this.aim('down', 1); sfx('bighit', 1, 0.35); match.shake(16, 20); this.hatchet(match, K.x + K.dir * 44, -4, 64, 'CAVE-IN!'); this.debrisBurst(match, K.x, 0xc8582a);
      const tgs = match.fighters.filter((f) => f.alive && f.state !== 'respawn').map((f) => f.x);
      for (let i = 0; i < CAVE.n; i++) { const x = clamp(i < tgs.length ? tgs[i] : (Math.random() - 0.5) * 500, -262, 262); this.rocks.push({ x, y: -440, vy: 0, t: 0, warn: this.sp(CAVE.warn) + i * CAVE.every, id: this.sid('cave'), s: CAVE.s, hit: CAVE.hit, fall: CAVE.fall, brick: true, daze: STUN.cave }); }
    }
    this.aim('stance', 0.05);
    return t > w + 50;
  }

  // ---------------------------------------------------------------- RAIJIN (thunder) / DOKU (poison) / YAMI (the void) - Sprite Fusion
  /** A Sprite Fusion effect (src/fx/sfMagic.js) - only drawn, never in the sim (no draw there) and never able to break the fight. */
  sf(match, kind, o, box, depth = 7) { if (match.demo && !this.watched) return null; try { return magic(match, kind, { seed: (this.t * 7 + this.count) | 0, ...o }, box, depth); } catch (e) { return null; } }
  start_thunder(match, a) { this.countUp('thunder'); a.n = 0; }
  /** CALL THE STORM: blade to the sky - Sprite Fusion lightning bolts crash down on marks, one on every player first, then more along the roof. */
  atk_thunder(match, a) {
    const K = this.k, t = a.t;
    this.aim('up', 0.12); K.p.sw = lerp(K.p.sw, -0.1, 0.2);
    if (t === 1) { sfx('thunder', 0.6, 1.2); this.word('RAIJIN!', '#ffe04a'); }
    if (t > 10 && (t - 10) % this.sp(THUNDER.every) === 0 && a.n < THUNDER.n) {
      const tgs = match.fighters.filter((f) => f.alive && f.state !== 'respawn');
      const x = clamp(a.n < tgs.length ? tgs[a.n].x : (Math.random() - 0.5) * 500, -262, 262); a.n++;
      this.strikes.push({ x, t: 0, id: this.sid('bolt') });
      this.sf(match, 'lightning', { kind: 'strike', x, ground: 0, top: -380, strokes: 2, maxLife: 2.6 }, { x: x - 70, y: -400, w: 140, h: 420 });
    }
    return t > 10 + THUNDER.n * this.sp(THUNDER.every) + THUNDER.lead + 20;
  }
  start_chain(match, a) { this.countUp('chain'); }
  /** CHAIN ARC: he points the blade and a Sprite Fusion lightning arc hops from its tip to you, then on along the roof - stay off its line. */
  atk_chain(match, a, out) {
    const K = this.k, t = a.t, w = this.sp(CHAIN.wind), j = this.joints();
    if (t === 1) { const tg = this.nearest(match, K.x); this.faceTo(tg); sfx('buzz', 0.4, 1.4); a.tx = clamp(tg ? tg.x : K.x + K.dir * 120, -262, 262); a.ty = tg ? tg.y - 20 : -20; }
    this.aim(t < w ? 'stance' : 'cut', 0.15);
    if (t < w) { this.lines = [{ x1: Math.min(j.tip.x, a.tx), x2: Math.max(j.tip.x, a.tx), y: a.ty, k: t / w, col: 0xffe04a }]; return false; }
    if (t === w) {
      this.lines = []; sfx('thunder', 0.8, 1.4); sfx('laser', 0.5, 1.6); this.word('CRACKLE!', '#ffe04a');
      const pts = [[j.tip.x, j.tip.y], [a.tx, a.ty]]; let x = a.tx;
      for (let i = 1; i < CHAIN.hops; i++) { x = clamp(x + K.dir * CHAIN.hop, -262, 262); pts.push([x, -20 - (i % 2) * 40]); }
      this.arcs2 = { pts, t: 0, id: this.sid('arc') };
      this.sf(match, 'lightning', { kind: 'arc', from: pts[0], to: pts.slice(1), duration: (CHAIN.hold + 10) / 60, maxLife: 2 }, { x: -300, y: -260, w: 600, h: 300 });
    }
    const A = this.arcs2;
    if (A && t > w + 4 && t < w + 4 + CHAIN.hold) for (let i = 0; i < A.pts.length - 1; i++) {
      const [x0, y0] = A.pts[i], [x1, y1] = A.pts[i + 1];
      for (let k = 0; k <= 4; k++) { const x = lerp(x0, x1, k / 4), y = lerp(y0, y1, k / 4); out.push(this.bhit(A.id + i, x - CHAIN.w, y - CHAIN.w, x + CHAIN.w, y + CHAIN.w, ...CHAIN.hit, { dirX: Math.sign(x1 - x0) || 1 })); }
    }
    if (t > w + 4 + CHAIN.hold) this.arcs2 = null;
    return t > w + CHAIN.hold + 30;
  }
  start_miasma(match, a) { this.countUp('miasma'); a.n = 0; }
  /** MIASMA: he hurls glass flasks of poison; each bursts into a Sprite Fusion poison cloud that hangs on the roof - inside it you choke (ticks of damage) and slow. */
  atk_miasma(match, a) {
    const K = this.k, t = a.t, e = this.sp(MIASMA.every);
    this.aim(t % e < 8 ? 'throw' : 'stance', 0.2);
    if (t % e === 6 && a.n < MIASMA.n) {
      const tg = this.nearest(match, K.x), j = this.joints(); this.faceTo(tg);
      const x = clamp((tg ? tg.x : K.x + K.dir * 120) + (a.n ? K.dir * 60 : 0), -250, 250); a.n++;
      sfx('whoosh', 0.6, 1.3);
      this.zones.push({ kind: 'cloud', x, y: -40, r: MIASMA.r, t: -MIASMA.land, life: MIASMA.life, tick: MIASMA.tick, slow: MIASMA.slow, hit: MIASMA.hit, id: this.sid('mia') });
      this.sf(match, 'poison', { kind: 'cloud', x, ground: 0, from: [j.h1.x, j.h1.y], size: 0.9, maxLife: (MIASMA.life + MIASMA.land) / 60 }, { x: x - 110, y: -170, w: 220, h: 180 });
    }
    return t > e * MIASMA.n + 20;
  }
  start_venom(match, a) { this.countUp('venom'); }
  /** VENOM POOLS: he drives the blade into the roof and Sprite Fusion poison bubbles up into pools under you and either side - don't stand in them. */
  atk_venom(match, a) {
    const K = this.k, t = a.t;
    this.aim(t < 20 ? 'up' : 'down', 0.15);
    if (t === 20) {
      sfx('geyser', 0.6, 1.4); match.shake(5, 8);
      const tg = this.nearest(match, K.x), x0 = clamp(tg ? tg.x : K.x, -240, 240);
      for (let i = 0; i < VENOM.n; i++) {
        const x = clamp(x0 + (i - 1) * 95, -255, 255);
        this.zones.push({ kind: 'pool', x, y: -6, w: VENOM.w, t: -VENOM.grow, life: VENOM.life, tick: VENOM.tick, slow: VENOM.slow, hit: VENOM.hit, id: this.sid('ven') });
        this.sf(match, 'poison', { kind: 'puddle', x, ground: 0, size: 0.95, maxLife: (VENOM.life + VENOM.grow) / 60 }, { x: x - 70, y: -80, w: 140, h: 90 }, 4);
      }
    }
    return t > 60;
  }
  start_void(match, a) { this.countUp('void'); }
  /** EVENT HORIZON: his palm opens a Sprite Fusion black hole over the roof - it drags everyone toward it, its middle hurts, then it collapses in a burst. */
  atk_void(match, a) {
    const K = this.k, t = a.t;
    this.aim('mask', 0.1); K.p.u1 = lerp(K.p.u1, 2.6, 0.1);
    if (t === 10) {
      const tg = this.nearest(match, K.x), x = clamp(((tg ? tg.x : 0) + K.x) / 2, -200, 200);
      sfx('rumble', 0.8, 0.5); sfx('laser', 0.5, 0.4); this.word('YAMI.', '#c89aff');
      this.hole = { x, y: VOIDH.y, t: -VOIDH.open, id: this.sid('void') };
      this.sf(match, 'hole', { x, y: VOIDH.y, radius: 22, life: (VOIDH.life + VOIDH.open) / 60, maxLife: (VOIDH.life + VOIDH.open) / 60 + 2 }, { x: x - 110, y: VOIDH.y - 100, w: 220, h: 200 }, 4);
    }
    return t > 40;
  }
  start_cannon(match, a) { this.countUp('cannon'); }
  /** VOID CANNON: a violet Sprite Fusion beam charges in his hand, then fires along the line to where you stood - move off it. */
  atk_cannon(match, a, out) {
    const K = this.k, t = a.t, c = this.sp(CANNON.charge);
    if (t === 1) {
      const tg = this.nearest(match, K.x); this.faceTo(tg); this.aim('throw', 1);
      const j2 = this.joints(), hx2 = j2.h1.x, hy2 = j2.h1.y, tx = tg ? tg.x : hx2 + K.dir * 200, ty = tg ? tg.y - 20 : hy2;
      const dx = tx - hx2, dy = ty - hy2, L = Math.hypot(dx, dy) || 1;
      this.ray = { x0: hx2, y0: hy2, ux: dx / L, uy: dy / L, on: false, id: this.sid('can') };
      sfx('laser', 0.5, 0.6);
      this.sf(match, 'energy', { kind: 'beam', x: hx2, y: hy2, to: [hx2 + dx / L * 600, hy2 + dy / L * 600], charge: c / 60, hold: CANNON.hold / 60, width: 6, colors: 'pink', maxLife: (c + CANNON.hold) / 60 + 1.5 }, { x: -320, y: -330, w: 640, h: 380 });
    }
    this.aim('throw', 0.1);
    const R = this.ray; if (!R) return true;
    if (t < c) { this.charge = t / c; return false; }
    if (t === c) { sfx('laser', 1, 0.4); match.shake(8, 20); R.on = true; this.charge = 0; }
    if (t < c + CANNON.hold) {
      for (let i = 1; i <= 14; i++) { const x = R.x0 + R.ux * i * 40, y = R.y0 + R.uy * i * 40; if (y > 10) break; out.push(this.bhit(R.id, x - CANNON.w, y - CANNON.w, x + CANNON.w, y + CANNON.w, ...CANNON.hit, { dirX: Math.sign(R.ux) || 1 })); }
      return false;
    }
    this.ray = null; return t > c + CANNON.hold + 24;
  }
  /** Steps the storm masks' hazards: the lightning marks (their bolts land `THUNDER.lead` frames in), the poison clouds and pools (tick damage, slow), the black hole (pull, ticks, the final burst). */
  stepStorm(match, out) {
    for (const S of this.strikes) {
      S.t++;
      if (S.t === THUNDER.lead) { sfx('thunder', 0.9, 1.0 + Math.random() * 0.2); match.shake(6, 8); this.impact(S.x, -20); }
      if (S.t >= THUNDER.lead && S.t < THUNDER.lead + 6) out.push(this.bhit(S.id, S.x - THUNDER.r, -260, S.x + THUNDER.r, 0, ...THUNDER.hit));
      if (S.t > THUNDER.lead + 30) S.dead = true;
    }
    this.strikes = this.strikes.filter((S) => !S.dead);
    for (const Z of this.zones) {
      Z.t++;
      if (Z.t < 0) continue;
      const box = Z.kind === 'cloud' ? [Z.x - Z.r, Z.y - Z.r, Z.x + Z.r, Z.y + Z.r] : [Z.x - Z.w, -26, Z.x + Z.w, 0];
      if (Z.t % Z.tick === 0) out.push(this.bhit(Z.id + '-' + Math.floor(Z.t / Z.tick), ...box, ...Z.hit));
      for (const f of match.fighters) if (f.alive && f.x > box[0] && f.x < box[2] && f.y > box[1] && f.y - 30 < box[3]) f.slow = Math.max(f.slow || 0, Z.slow);
      if (Z.t > Z.life) Z.dead = true;
    }
    this.zones = this.zones.filter((Z) => !Z.dead);
    const H = this.hole;
    if (H) {
      H.t++;
      if (H.t >= 0 && H.t < VOIDH.life) {
        for (const f of match.fighters) { if (!f.alive || f.state === 'respawn') continue; const dx = H.x - f.x, dy = H.y - (f.y - 20), d = Math.hypot(dx, dy); if (d < VOIDH.reach && d > 4) { const k = VOIDH.pull * (1 - d / VOIDH.reach); f.vx += dx / d * k; if (!f.grounded) f.vy += dy / d * k * 0.6; } }
        if (H.t % VOIDH.tick === 0) out.push(this.bhit(H.id + '-' + Math.floor(H.t / VOIDH.tick), H.x - VOIDH.r, H.y - VOIDH.r, H.x + VOIDH.r, H.y + VOIDH.r, ...VOIDH.hit, { radial: true }));
        if (H.t % 30 === 0) sfx('rumble', 0.3, 0.5);
      }
      if (H.t === VOIDH.life) { sfx('bighit', 1, 0.4); match.shake(12, 14); this.impact(H.x, H.y); this.word('COLLAPSE!', '#c89aff'); out.push(this.bhit(H.id + 'b', H.x - VOIDH.br, H.y - VOIDH.br, H.x + VOIDH.br, H.y + VOIDH.br, ...VOIDH.burst, { radial: true })); }
      if (H.t > VOIDH.life + 4) this.hole = null;
    }
  }
  /** The storm masks' tells under the Sprite Fusion effects: a yellow mark where each bolt will land, faint outlines on the poison, a warning ring round the hole. */
  drawStorm(g, t) {
    for (const S of this.strikes) if (S.t < THUNDER.lead) { const k = S.t / THUNDER.lead; g.fillStyle(0xffe04a, 0.25 + 0.45 * k * (t % 6 < 3 ? 1 : 0.6)); g.fillEllipse(S.x, 0, 20 + 30 * k, 8); }
    for (const Z of this.zones) { if (Z.t < 0) continue; const a = Math.min(1, (Z.life - Z.t) / 30) * 0.18; g.fillStyle(0x8aff4a, a); if (Z.kind === 'cloud') g.fillCircle(Z.x, Z.y, Z.r); else g.fillEllipse(Z.x, -2, Z.w * 2, 8); }
    const H = this.hole; if (H && H.t < 0) { g.lineStyle(2, 0xa04aff, 0.6 * (t % 6 < 3 ? 1 : 0.5)); g.strokeCircle(H.x, H.y, VOIDH.r + 8 * (H.t / -VOIDH.open)); g.lineStyle(0); }
  }

  // ---------------------------------------------------------------- the cinematics
  /** A line in the letterbox (who speaks, what they say) for `life` frames. */
  say(text, who = 'KAGARI', life = 90, col = '#ff4a5a') { this.sub = { text, who, t: 0, life, col }; }
  /** Starts a mid-fight cutscene of a kind: everything in flight clears, the letterbox closes in, the camera takes over from where it is. */
  startCut(match, kind, n) {
    const B = this.boss; B.atk = null; this.next = null; this.lastAtk = null;
    this.clearFx();
    const cam = match.worldCam || match.cameras.main;
    this.cut = { kind, t: 0, n, once: new Set(), armed: false };
    this.ccam = { x: cam.midPoint.x, y: cam.midPoint.y, zoom: cam.zoom }; this.barsOn = true;
  }
  /** The cutscene is over: the letterbox opens and the fight goes on. */
  endCut() { this.cut = null; this.barsOn = false; this.sub = null; this.split = null; this.held = null; }
  /** One frame of whichever cutscene is playing (MatchScene, while `cut` is set). */
  cutStep(match) {
    const k = this.cut.kind;
    if (k === 'brick') this.brickStep(match); else if (k === 'clash') this.clashStep(match); else if (k === 'neon') this.neonStep(match); else if (k === 'exec') this.execStep(match); else this.kaijuStep(match);
  }
  /** A fresh press skips the rest of the cutscene playing - straight to how it ends. */
  skipCut(match) { const k = this.cut.kind; if (k === 'exec') this.endExec(match); else if (k === 'neon') this.endNeonCut(match); else if (k === 'brick') this.endBrick(match); else if (k === 'clash') this.endClash(match); else this.endKaiju(match); }
  /** Between attacks: the HLB cutscene at `CINE.brickAt`, the CLASH at `CINE.clashAt` (in the sim, just their results). */
  cineCheck(match) {
    const B = this.boss; if (!B || B.dying || B.atk || this.cut || match.over) return;
    if (this.neonCheck(match)) return;                                                     // a rival's roof: THE NEON DEVIL (kagariNeon.js)
    const k = B.hp / B.max;
    if (!this.hlbOn && !this.res && k <= CINE.brickAt) {
      if (this.k.form !== 'man' || B.phase === 2) { this.hlbOn = true; return; }
      if (this.watched) { this.startCut(match, 'brick', BRICKCUT.n); return; }
      this.hlbOn = true; this.hlbDue = true; this.since = SWAP.every; return;
    }
    if (!this.clashed && this.k.form === 'kaiju' && k <= CINE.clashAt) {
      this.clashed = true; const tg = this.nearest(match, this.k.x);
      if (this.watched && tg) { this.clashTg = tg; this.startCut(match, 'clash', CLASH.n); return; }
      this.staggerNow(match);
    }
  }
  /**
   * TAKE A HIT (at `CINE.brickAt`): he staggers, a hand on his mask - ...HAH. YOU'RE NOT LIKE THE OTHERS. -, pulls the
   * mask off, reaches into his coat for one that's not on the belt (a plain brick-red face), the HLB cut-in, he puts it
   * on - the roof cracks under him - LET'S SEE IF YOU CAN TAKE A HIT.
   */
  brickStep(match) {
    const C2 = this.cut, t = ++C2.t, K = this.k, j = this.joints(), Bc = BRICKCUT;
    const once = (key, at) => t >= at && !C2.once.has(key) && !!C2.once.add(key);
    this.t++; this.tickFx(); K.y = 0;
    if (t < Bc.line2) { this.aim(t < 30 ? 'crouch' : 'mask', 0.08); C2.shot = { x: j.head.x, y: j.head.y + 10, zoom: 1.9 }; }
    else if (t < Bc.reach) { this.aim('stance', 0.06); C2.shot = { x: j.chest.x - K.dir * 20, y: j.chest.y - 10, zoom: 1.45 }; }
    else if (t < Bc.on) { this.aim('mask', 0.1); K.p.u2 = lerp(K.p.u2, 1.4, 0.1); K.p.f2 = lerp(K.p.f2, 2.2, 0.1); C2.shot = { x: j.h2.x, y: j.h2.y, zoom: 2.2 }; }
    else { this.aim('stance', 0.08); C2.shot = { x: K.x, y: -90, zoom: 1.25 }; }
    if (once('stag', 2)) { sfx('hit', 0.8, 0.7); match.shake(4, 8); }
    if (once('l1', Bc.line1)) this.say('...HAH. YOU\'RE NOT LIKE THE OTHERS.');
    if (once('off', 40)) { K.mask = null; sfx('whoosh', 0.6, 1.2); }
    if (once('l2', Bc.line2)) this.say('THE MASKS ARE FOR DEVILS. FOR YOU... I NEED SOMETHING HEAVIER.', 'KAGARI', 110);
    if (once('reach', Bc.reach)) { this.held = 'hlb'; sfx('clang', 0.6, 0.6); }
    if (once('cutin', Bc.cutin)) { this.cutin = { m: 'hlb', t: 0 }; sfx('shing', 1, 0.5); sfx('bighit', 0.6, 0.5); }
    if (once('on', Bc.on)) {
      this.held = null; K.mask = 'hlb'; this.hlbOn = true; this.since = 0;
      sfx('bighit', 1, 0.3); sfx('rumble', 1, 0.5); match.shake(18, 30); this.impact(j.head.x, j.head.y); this.word('THUD.', '#ffd8a8');
      this.debrisBurst(match, K.x - 30, 0xc8582a); this.debrisBurst(match, K.x + 30, 0x8a8a96);
    }
    if (once('l3', Bc.line3)) this.say('LET\'S SEE IF YOU CAN TAKE A HIT.');
    if (t >= C2.n) this.endBrick(match);
  }
  /** TAKE A HIT is over (or skipped): he's wearing HLB. */
  endBrick() { Object.assign(this.k, { mask: 'hlb', y: 0 }); this.hlbOn = true; this.since = 0; this.endCut(); if (this.boss) this.boss.wait = 30; }
  /**
   * CLASH (at `CINE.clashAt`, the kaiju): he lunges at you and your weapons LOCK - the screen splits into two manga
   * panels, his burning eye and yours, shaking - then your blow wins: his core CRACKS, he's thrown back and
   * STAGGERED (no attacks, the core x`CLASH.mult`) for `CLASH.stag` frames.
   */
  clashStep(match) {
    const C2 = this.cut, t = ++C2.t, K = this.k, tg = this.clashTg, j = this.joints(), Cc = CLASH;
    const once = (key, at) => t >= at && !C2.once.has(key) && !!C2.once.add(key);
    this.t++; this.tickFx(); K.y = 0;
    const fx = tg ? tg.x : K.x + K.dir * 120, fy = tg ? tg.y : 0, mid = (K.x + fx) / 2;
    if (t < Cc.run) { this.faceTo(tg); this.aim('claw', 0.2); K.x = lerp(K.x, fx - K.dir * 70, 0.12); this.ghost(0xff3a2a); this.speedLines = 6; C2.shot = { x: mid, y: -70, zoom: 1.5 }; }
    else if (t < Cc.crack) { this.aim('claw', 0.1); K.x += Math.sin(t * 2.1) * 0.6; C2.shot = { x: mid + Math.sin(t * 1.3) * 2, y: (fy - 40 + j.chest.y) / 2, zoom: 1.9 }; }
    else { this.aim('crouch', 0.12); K.x = clamp(K.x - K.dir * Math.max(0, 6 - (t - Cc.crack) * 0.2), -DM.range, DM.range); C2.shot = { x: K.x, y: j.chest.y, zoom: 1.5 }; }
    if (once('roar', 2)) { sfx('roar', 0.9, 0.7); }
    if (once('lock', Cc.lock)) {
      sfx('clang', 1, 0.6); sfx('bighit', 1, 0.5); match.shake(14, 20); this.impact(mid, j.chest.y); this.flashW = 8; this.word('CLASH!!', '#ffffff');
      this.split = { t: 0, col: (tg && tg.def && (tg.def.fxColor ?? (tg.pal && tg.pal.main))) || 0x5ab8ff };
      for (let i = 0; i < 30; i++) match.particles.push({ x: mid, y: j.chest.y, vx: (Math.random() - 0.5) * 10, vy: (Math.random() - 0.5) * 8, life: 22, color: i % 2 ? 0xffe060 : 0xffffff, size: 2, drag: 0.92 });
    }
    if (this.split) this.split.t++;
    if (t > Cc.lock && t < Cc.crack && t % 10 === 0) sfx('clang', 0.35, 0.9 + Math.random() * 0.3);
    if (once('l1', Cc.line1)) this.say('GRRR... YOU\'RE STILL... STANDING?!', 'KAGARI', 60);
    if (once('crack', Cc.crack)) {
      this.split = null; sfx('glass', 1, 0.5); sfx('bighit', 1, 0.4); match.shake(18, 20); this.impact(j.chest.x, j.chest.y); this.flashW = 10; this.word('CRACK!', '#ffa030');
      for (let i = 0; i < 26; i++) { const q = i / 26 * Math.PI * 2; match.particles.push({ x: j.chest.x, y: j.chest.y + 8, vx: Math.cos(q) * 6, vy: Math.sin(q) * 6, life: 30, color: C.core[i % 4], size: 4, drag: 0.92 }); }
    }
    if (once('l2', Cc.line2)) this.say('...THE CORE... NO. NOT YET!!', 'KAGARI', 70);
    if (t >= C2.n) this.endClash(match);
  }
  /** CLASH is over (or skipped): he's STAGGERED. */
  endClash(match) { this.endCut(); this.staggerNow(match); }
  /** STAGGERED: the core cracked open - no attacks for `CLASH.stag` frames and the core takes x`CLASH.mult`. */
  staggerNow(match) {
    this.stag = CLASH.stag; this.lowCracked = true; Object.assign(this.k, { y: 0, hidden: false, alpha: 1 });
    if (this.boss) { this.boss.atk = null; this.rageText.setText('STAGGERED! HIT THE CORE!').setVisible(true); this.boss.rage = 90; }
    sfx('roar', 0.7, 0.9); if (match.shake) match.shake(6, 10);
  }
  /** After each attack: maybe chain a follow-up at once (`FOLLOW`), and never rest long (`AGGRO`); while STAGGERED, no attacks at all. */
  aggro() {
    const B = this.boss; if (!B || B.dying || this.cut) return;
    if (this.stag > 0) { this.stag--; B.atk = null; B.wait = Math.max(B.wait, 2); if (!this.stag) { sfx('roar', 0.8, 0.7); this.word('GRAAH!!', '#ff3a2a'); } return; }
    if (B.atk) { this.lastAtk = B.atk.name; return; }
    if (this.lastAtk) {
      const f = FOLLOW[this.lastAtk]; this.lastAtk = null;
      const ok = f && (this.k.form === 'kaiju') === ['whirl', 'senjin', 'xcut'].includes(f) && this.k.mask !== 'hlb';
      if (ok && Math.random() < AGGRO.follow * (B.phase === 2 ? 1.3 : 1)) { this.next = f; B.wait = Math.min(B.wait, 4); return; }
    }
    B.wait = Math.min(B.wait, this.sp(B.phase === 2 || this.low ? AGGRO.waitLow : AGGRO.wait));
  }

  // ---------------------------------------------------------------- THE FOURTH MASK
  /** Half health: THE FOURTH MASK - a cutscene if someone's watching, else the change at once. */
  onRage(match) {
    const B = this.boss; B.atk = null; B.wait = 60;
    if (this.res) this.endRes(match, true);
    this.clearFx();
    this.next = null; this.lastAtk = null;
    if (this.watched && this.startCard) {
      this.startCut(match, 'kaiju', FORM.n);
      this.rageText.setVisible(false); B.rage = 0;
      return;
    }
    this.kaijuNow(match);
  }
  /** Clears his effects in flight (before a cutscene or the change). */
  clearFx() { this.strikes = []; this.zones = []; this.hole = null; this.ray = null; this.arcs2 = null; this.walls = []; this.charge = 0; this.sign = null; this.vent = null; this.feathers = []; this.webs = []; this.patches = []; this.hands = []; this.cyclone = null; this.gaze = null; this.gazeK = 0; this.silk = null; this.fires = []; this.slashes = []; this.waves = []; this.fin = null; this.beam = null; this.lines = []; this.mark = null; this.blinkMark = null; this.rocks = []; this.neonClear(); this.shuraClear(); this.barsOn = !!this.cut; Object.assign(this.k, { hidden: false, alpha: 1, y: 0, sink: 0 }); }
  /** He's the KAIJU: his look, his size, the bar's name, his new list. */
  kaijuNow(match) {
    Object.assign(this.k, { form: 'kaiju', size: KAIJU.size, mask: null }); this.belt = 0;
    this.shuraGrow(1); this.goHell(true); if (this.barName) this.barName.setText('KAGARI - ROKUJIN'); this.rageText.setText('THE FOURTH MASK!'); this.boss.rage = 90; this.boss.wait = 50;
    sfx('roar', 1, 0.5); match.shake(10, 30);
  }
  /**
   * One frame of THE FOURTH MASK (cutStep, 10 s): ...FINE. - he drops to a knee; YOU WANTED TO SEE ALL MY FACES? - the
   * masks tear off his belt and circle him; he reaches into his coat and draws THE FOURTH MASK (bone, cracked, red light
   * in the cracks); a close-up as it whispers (...LET ME OUT.) with a taiko heartbeat; ...THEN LOOK. - he raises it to
   * his face as the screen closes to black and red; it goes ON - an impact frame, the cut-in, and the city ignites from
   * the middle outward under a black eclipse (kagariHell.js); the camera pulls wide over the burning city while the nine
   * masks slam into him one by one; he grows into ROKUJIN, the arms tearing out; ROKUJIN!! - then the card.
   */
  kaijuStep(match) {
    const C2 = this.cut, t = ++C2.t, K = this.k, F = FORM;
    const once = (key, at) => t >= at && !C2.once.has(key) && !!C2.once.add(key);
    this.t++; this.tickFx();
    const j = this.joints(), face = { x: j.head.x + K.dir * FMASK.front, y: j.head.y };
    if (K.form === 'kaiju') this.shuraStance(t < F.roar ? 'wheel' : 'raise', 0.12);
    else this.aim(t < F.slam[0] ? 'kneel' : 'roar', t < F.slam[0] ? 0.08 : 0.06);
    // ---- the camera
    if (t < F.fly) C2.shot = { x: j.chest.x, y: j.chest.y - 10, zoom: lerp(1.5, 1.7, t / F.fly) };
    else if (t < F.draw) C2.shot = { x: j.chest.x, y: j.chest.y - 20, zoom: 1.2 };
    else if (t < F.on) { const k = ease((t - F.draw) / (F.on - F.draw)); C2.shot = { x: lerp(j.chest.x, face.x, k), y: lerp(j.chest.y - 6, face.y, k), zoom: lerp(1.8, 3.0, k) }; }
    else if (t < F.slam[0]) C2.shot = { x: face.x, y: face.y, zoom: lerp(3.0, 1.6, (t - F.on) / (F.slam[0] - F.on)) };
    else if (t < F.grow[0]) C2.shot = { x: K.x * 0.6, y: -120, zoom: lerp(1.2, 0.8, ease((t - F.slam[0]) / (F.grow[0] - F.slam[0]))) };
    else if (t < F.roar) C2.shot = { x: K.x * 0.5, y: -130, zoom: 0.95 };
    else { C2.shot = { x: K.x * 0.5, y: -150, zoom: lerp(0.95, 0.8, ease((t - F.roar) / 40)) }; }
    // ---- he falls to a knee; the masks rattle and tear off the belt
    if (once('fall', 2)) { sfx('bighit', 0.6, 0.6); match.shake(4, 8); this.say('...FINE.', 'KAGARI', 40); }
    if (once('l2', F.kneel + 14)) this.say('YOU WANTED TO SEE ALL MY FACES?', 'KAGARI', 52);
    if (t > F.kneel && t < F.fly && t % 10 === 0) sfx('clang', 0.3, 1.4 + (t % 30) / 60);
    if (once('fly', F.fly)) { this.belt = 0; this.orbit = 0; sfx('glass', 0.8, 0.6); sfx('whoosh', 0.8, 0.5); match.shake(5, 8); }
    if (this.orbit != null && t < F.slam[0]) this.orbit = Math.min(0.35, (t - F.fly) / 400);
    this.orbitR = t < F.draw ? 70 : t < F.on ? lerp(70, 190, ease((t - F.draw) / 40)) : t < F.slam[0] ? 190 : lerp(190, 70, ease((t - F.slam[0]) / 20));   // (wide round him while he holds the mask, then in)
    // ---- he draws THE FOURTH MASK from his coat and stares into it
    if (once('draw', F.draw)) { sfx('shing', 0.5, 0.4); sfx('rumble', 0.5, 0.5); this.say('...I SWORE I\'D NEVER WEAR THIS ONE AGAIN.', 'KAGARI', 50); }
    if (t >= F.draw && t < F.on) {
      const hand = { x: j.h2.x, y: j.h2.y - 6 }, look = { x: face.x + K.dir * 22, y: face.y + 8 };
      const p = t < F.look ? ease((t - F.draw) / (F.look - F.draw)) * 0.5 : t < F.raise ? 0.5 : 0.5 + ease((t - F.raise) / (F.on - F.raise)) * 0.5;
      const from = p < 0.5 ? hand : look, to = p < 0.5 ? look : face, q = p < 0.5 ? p * 2 : (p - 0.5) * 2;
      this.fm = { x: lerp(from.x, to.x, q), y: lerp(from.y, to.y, q), s: lerp(FMASK.s0, FMASK.s1, p), glow: t < F.look ? 0.3 : 0.6 + 0.4 * Math.sin(t * 0.25) * (t > F.raise ? 1 : 0.5), face: p > 0.5 };
    }
    if (t >= F.look && t < F.on) {                                                          // the heartbeat, faster and faster
      const gap = Math.max(9, Math.round(lerp(34, 9, (t - F.look) / (F.on - F.look))));
      if ((t - F.look) % gap === 0) { sfx('taiko', 0.7, 0.5); sfx('taiko', 0.4, 0.45); match.shake(1.5, 4); }
    }
    if (once('w1', F.look + 10)) this.say('...LET ME OUT, KAGARI.', 'THE FOURTH MASK', 54, '#ff2a2a');
    if (once('w2', F.look + 66)) this.say('...LET ME SEE THEM. ALL OF THEM.', 'THE FOURTH MASK', 44, '#ff2a2a');
    if (once('l3', F.raise - 6)) this.say('...THEN LOOK.', 'KAGARI', 50);
    this.hellDark = t < F.raise ? 0 : t < F.on ? ease((t - F.raise) / (F.on - F.raise)) * 0.9 : Math.max(0, 0.9 - (t - F.on) / 30);
    // ---- IT GOES ON: the city ignites
    if (once('on', F.on)) {
      this.fm = null; K.mask = 'kaiju'; sfx('bighit', 1, 0.35); sfx('glass', 1, 0.4); sfx('roar', 0.7, 0.4); sfx('thunder', 0.9, 0.5); match.shake(18, 26);
      this.impact(face.x, face.y); this.flashW = 12; this.goHell(false); this.hellT = 0; this.hellK = 0.15;
      this.cutin = { m: 'kaiju', t: 0, look: { name: 'ROKUJIN', sub: 'THE FOURTH MASK', col: 0x1a0608, acc: 0xff3a2a, aura: 0xff2a2a } };
      this.word('...!!', '#ff3a2a');
    }
    if (t > F.on) this.hellK = Math.min(1, this.hellK + 0.012);
    if (t > F.on && t < F.slam[1] && t % 16 === 0) sfx('rumble', 0.5, 0.5 + (t - F.on) / 200);
    // ---- the nine masks slam into him, one after another
    if (t >= F.slam[0] && t < F.slam[1]) {
      const k = (t - F.slam[0]) / (F.slam[1] - F.slam[0]); this.orbit = 0.35 + k * 0.65;
      if ((t - F.slam[0]) % 6 === 0) { sfx('clang', 0.7, 0.6 + k * 0.6); match.shake(4, 4); this.impact(j.chest.x + (Math.random() - 0.5) * 30, j.chest.y + (Math.random() - 0.5) * 30); }
    }
    if (once('slam', F.slam[1])) { this.orbit = null; sfx('bighit', 1, 0.4); sfx('glass', 1, 0.5); match.shake(16, 20); this.impact(j.head.x, j.head.y); this.flashW = 10; }
    // ---- he grows into ROKUJIN, and roars
    const g = clamp((t - F.grow[0]) / (F.grow[1] - F.grow[0]), 0, 1);
    if (t >= F.grow[0]) { K.form = 'kaiju'; K.size = lerp(1, KAIJU.size, ease(g)); K.mask = null; this.shuraGrow(ease(g)); if (t % 6 === 0 && g < 1) { sfx('shing', 0.5, 0.8 + g * 0.6); } if (t % 3 === 0) match.particles.push({ x: j.chest.x + (Math.random() - 0.5) * 60, y: j.chest.y + (Math.random() - 0.5) * 80, vx: (Math.random() - 0.5) * 2, vy: -1.5 - Math.random() * 2, life: 40, color: t % 2 ? 0xff5a1a : 0x2a0a0a, size: 5, drag: 0.96 }); if (t % 14 === 0) { sfx('rumble', 0.6, 0.6); match.shake(4, 6); } }
    if (once('roar', F.roar)) { sfx('roar', 1, 0.4); sfx('thunder', 0.8, 0.6); match.shake(18, 40); this.word('ROKUJIN!!', '#ff3a2a'); this.say('...SIX BLADES. ONE FOR EACH OF YOUR SINS.', 'KAGARI', 70); for (let i = 0; i < 40; i++) { const q = i / 40 * Math.PI * 2; match.particles.push({ x: j.chest.x, y: j.chest.y, vx: Math.cos(q) * 8, vy: Math.sin(q) * 6, life: 34, color: i % 2 ? 0xff3a2a : 0xffa030, size: 4, drag: 0.94 }); } }
    if (t >= C2.n) this.endKaiju(match);
  }
  /** The change is done: the KAIJU, and his second name card. */
  endKaiju(match) {
    this.endCut(); this.orbit = null; this.orbitR = null; this.fm = null; this.hellDark = 0; this.kaijuNow(match); this.boss.rage = 0; this.rageText.setText('');
    this.startCard(match, { name: 'KAGARI - ROKUJIN', title: 'THE SIX-BLADED', tag: '-  FINAL FORM  -' });
  }

  // ---------------------------------------------------------------- THE KAIJU
  start_pound(match, a) { this.countUp('pound'); }
  /** GROUND POUND: he leaps out of sight, a red mark hunts you, then he drops on it - impact frame, shockwaves both ways, debris. */
  atk_pound(match, a, out) {
    const K = this.k, t = a.t, r = this.sp(POUND.rise), m = this.sp(POUND.mark);
    if (t <= r) { this.aim('pound', 0.15); K.y = -(t / r) * 480; if (t === 1) { sfx('roar', 0.6, 0.7); match.shake(6, 8); this.debrisBurst(match, K.x, 0xffa030); } return false; }
    if (t <= r + m) { K.hidden = true; const tg = this.nearest(match, a.mx ?? K.x); a.mx = clamp(lerp(a.mx ?? K.x, tg ? tg.x : 0, 0.12), -DM.range + 20, DM.range - 20); this.mark = { x: a.mx, k: (t - r) / m, big: true }; return false; }
    if (t <= r + m + POUND.fall) { K.hidden = false; K.x = a.mx; this.faceTo(this.nearest(match, K.x)); const k = (t - r - m) / POUND.fall; K.y = -480 * (1 - k); this.aim('pound', 0.5); this.ghost(0xff3a2a); return false; }
    if (t === r + m + POUND.fall + 1) {
      K.y = 0; this.mark = null; sfx('bighit', 1, 0.35); sfx('rumble', 1, 0.6); match.shake(18, 18); this.impact(K.x, 0); this.word('DOOM!', '#ffa030');
      out.push(this.bhit('pd' + a.id, K.x - POUND.r, -POUND.r * 1.2, K.x + POUND.r, 0, ...POUND.hit, { radial: true }));
      for (const d of [-1, 1]) this.waves.push({ x: K.x + d * 50, dir: d, sp: POUND.wave.speed, life: POUND.wave.life, h: POUND.wave.h, kind: 'kaiju', id: this.sid('pdw'), hit: POUND.wave.hit });
      this.debrisBurst(match, K.x, 0xffa030);
    }
    this.aim('crouch', 0.1);
    return t > r + m + POUND.fall + 50;
  }
  start_rush(match, a) { this.countUp('rush'); }
  /** RAMPAGE: he paws the roof, then charges the length of it shoulder first, skids at the far end and turns. */
  atk_rush(match, a, out) {
    const K = this.k, t = a.t, w = this.sp(RUSH.wind);
    if (t === 1) { this.faceTo(this.nearest(match, K.x)); a.dir = K.dir; sfx('roar', 0.7, 0.8); }
    if (t < w) { this.aim('crouch', 0.15); if (t % 8 === 0) { this.debrisBurst(match, K.x - K.dir * 20, 0xffa030); sfx('land', 0.4, 0.6); } return false; }
    if (!a.done) {
      K.dir = a.dir; this.walkTo(K.x + a.dir * 40, RUSH.speed); K.p.lean = 0.6; this.ghost(0xff3a2a); this.speedLines = 6;
      const j = this.joints(), sc = K.size;
      out.push(this.bhit('ru' + a.id + Math.floor(t / 14), j.chest.x - 30 * sc, j.chest.y - 30 * sc, j.chest.x + 30 * sc, 0, ...RUSH.hit, { dirX: a.dir }));
      if (Math.abs(K.x) >= DM.range - 2 || t > w + 120) { a.done = t; sfx('land', 0.8, 0.5); match.shake(6, 8); this.debrisBurst(match, K.x, 0xffa030); }
      return false;
    }
    this.aim('roar', 0.08); if (t - a.done === 10) K.dir = -a.dir;
    return t - a.done > 34;
  }
  start_roar(match, a) { this.countUp('roar'); }
  /** ROAR: he throws his head back and roars - a blast that shoves everyone away from him; chunks of the building rain on marks. */
  atk_roar(match, a, out) {
    const K = this.k, t = a.t, w = this.sp(ROAR.wind);
    if (t < w) { this.aim('crouch', 0.12); return false; }
    if (t === w) {
      sfx('roar', 1, 0.45); match.shake(14, 30); this.word('GRAAAAH!!', '#ff3a2a');
      const tgs = match.fighters.filter((f) => f.alive && f.state !== 'respawn');
      for (let i = 0; i < ROAR.rocks; i++) { const f = tgs[i % Math.max(1, tgs.length)], x = clamp((f ? f.x : 0) + (i - 2) * 60 + (Math.random() - 0.5) * 30, -270, 270); this.rocks.push({ x, y: -420 - i * 30, vy: 0, t: 0, warn: this.sp(ROAR.warn) + i * 8, id: this.sid('rock'), s: 10 + (i % 3) * 4 }); }
    }
    if (t >= w && t < w + ROAR.len) {
      this.aim('roar', 0.3); K.p.head = -0.6 + Math.sin(t * 1.3) * 0.06;
      for (const f of match.fighters) { if (!f.alive || f.state === 'respawn') continue; const d = Math.sign(f.x - K.x) || 1; f.vx += d * ROAR.push * (f.grounded ? 1 : 0.6); }
      if (t % 4 === 0) { const j = this.joints(); match.particles.push({ shape: 'ring', x: j.head.x, y: j.head.y, vx: 0, vy: 0, life: 16, maxLife: 16, color: 0xff7a5a, grav: 0, r: 10, dr: 6 }); }
      return false;
    }
    this.aim('roar', 0.08);
    return t > w + ROAR.len + 30;
  }
  /** The falling chunks of building (ROAR): a shadow on the roof, then they drop and shatter. */
  stepRocks(match, out) {
    for (const r of this.rocks) {
      r.t++;
      if (r.t < r.warn) continue;
      r.vy += r.fall || 0.6; r.y += r.vy;
      out.push(this.bhit(r.id, r.x - r.s, r.y - r.s, r.x + r.s, r.y + r.s, ...(r.hit || ROAR.hit), { radial: true, ...(r.daze ? { daze: r.daze } : {}) }));
      if (r.y >= -r.s) { r.dead = true; sfx('bighit', 0.5, 0.9); match.shake(4, 5); for (let i = 0; i < 10; i++) match.particles.push({ x: r.x, y: -4, vx: (Math.random() - 0.5) * 5, vy: -Math.random() * 4, life: 22, color: C.roof[i % 3], size: 3, grav: 0.3 }); }
    }
    this.rocks = this.rocks.filter((r) => !r.dead);
  }
  start_beam(match, a) { this.countUp('beam'); }
  /** CORE BEAM: the core in his chest charges (hit it now: x`CORE.charge`) while a line locks onto you - then it fires. */
  atk_beam(match, a, out) {
    const K = this.k, t = a.t, c = this.sp(BEAM.charge), j = this.joints();
    if (t === 1) { this.beam = { st: 'charge', k: 0 }; sfx('laser', 0.5, 0.5); }
    const B = this.beam; if (!B) return true;
    if (t < c) {
      this.aim('roar', 0.08); K.p.lean = -0.1; B.k = t / c;
      const tg = this.nearest(match, K.x); if (tg) { this.faceTo(tg); B.tx = lerp(B.tx ?? tg.x, tg.x, 0.1); B.ty = lerp(B.ty ?? tg.y - 20, tg.y - 20, 0.1); }
      B.x0 = j.chest.x; B.y0 = j.chest.y + 6;
      if (t % 10 === 0) sfx('buzz', 0.3, 0.6 + B.k);
      return false;
    }
    if (t < c + BEAM.fire) {
      if (t === c) { B.st = 'fire'; sfx('laser', 1, 0.4); sfx('bighit', 0.8, 0.5); match.shake(8, 30); this.word('CORE BLAST!', '#ffa030'); const dx = B.tx - B.x0, dy = B.ty - B.y0, d = Math.hypot(dx, dy) || 1; B.ux = dx / d; B.uy = dy / d; }
      for (let i = 1; i <= 14; i++) { const x = B.x0 + B.ux * i * 40, y = B.y0 + B.uy * i * 40; if (y > 10) break; out.push(this.bhit('bm' + a.id, x - BEAM.w, y - BEAM.w, x + BEAM.w, y + BEAM.w, ...BEAM.hit, { dirX: Math.sign(B.ux) || 1 })); }
      return false;
    }
    this.beam = null; this.aim('crouch', 0.1);
    return t > c + BEAM.fire + 30;
  }
  start_claw(match, a) { this.countUp('claw'); }
  /** CLAW COMBO: he closes in and rakes three times, the last with the bone blade. */
  atk_claw(match, a, out) {
    const K = this.k, tg = this.nearest(match, K.x);
    if (a.s == null) { if (!tg || Math.abs(tg.x - K.x) < CLAW.reach || a.t > 90 || this.walkTo(tg.x - Math.sign(tg.x - K.x) * 90, this.speed() * 1.4)) { a.s = a.t; this.faceTo(tg); } return false; }
    const t = a.t - a.s, w = this.sp(16), j = this.joints(), sc = K.size;
    for (let i = 0; i < 3; i++) {
      const at = w + i * this.sp(16);
      if (t === at) { sfx('slash', 0.9, 0.6 + i * 0.1); this.arc(j.chest.x + K.dir * 20, j.chest.y, 50 * sc, i % 2 ? 1.0 : -1.4, i % 2 ? -1.4 : 1.0, i === 2 ? 0xffffff : 0xff3a2a); }
      if (t >= at && t < at + 6) { this.aim(i % 2 ? 's2' : 'claw', 0.6); this.nudge(3); const x = j.chest.x + K.dir * 50 * sc; out.push(this.bhit('cl' + a.id + i, x - 40 * sc, j.chest.y - 40 * sc, x + 40 * sc, j.chest.y + 50 * sc, ...CLAW.hits[i], { dirX: K.dir })); }
    }
    if (t < w) this.aim('crouch', 0.2);
    return t > w + 3 * this.sp(16) + 30;
  }
  start_kfox(match, a) { this.countUp('kfox'); a.n = 0; }
  /** KAIJU FOXFIRE: the fox's fire, grown huge - three big wisps that hunt you. */
  atk_kfox(match, a) {
    const j = this.joints();
    this.aim('roar', 0.08);
    if (a.t % 14 === 1 && a.n < 3) { a.n++; this.fires.push({ st: 'orbit', t: 0, x: j.chest.x, y: j.chest.y, vx: 0, vy: 0, id: this.sid('kfox'), q: a.n * 2.1, big: true }); sfx('flame', 0.6, 0.9); }
    let i = 0; for (const f of this.fires) { if (f.st !== 'orbit') continue; f.q += 0.05; f.x = j.chest.x + Math.cos(f.q) * 70; f.y = j.chest.y - 30 + Math.sin(f.q) * 40; if (a.t > 50 + i * 16) { const tg = this.nearest(match, f.x), dx = (tg ? tg.x : 0) - f.x, dy = (tg ? tg.y - 26 : 0) - f.y, d = Math.hypot(dx, dy) || 1; f.st = 'fly'; f.t = 0; f.vx = dx / d * FOX.speed * 0.9; f.vy = dy / d * FOX.speed * 0.9; } i++; }
    return a.t > 50 + 3 * 16 + 30 && !this.fires.some((f) => f.st === 'orbit');
  }

  // ---------------------------------------------------------------- being hit
  /** Players' attacks: the foxfire pops when hit; then his own hurt boxes (bossBase). */
  strikeTargets(match, hbs) {
    for (const hb of hbs) {
      if (!hb.owner) continue;
      for (const f of this.fires) {
        if (f.dead) continue; const r = (f.big ? 1.7 : 1) * FOX.r;
        if (hb.x1 < f.x + r && hb.x2 > f.x - r && hb.y1 < f.y + r && hb.y2 > f.y - r) { f.dead = true; sfx('hit', 0.5, 1.6); match.puff(f.x, f.y, 0x5ab8ff, 6); match.popText({ x: f.x, y: f.y - 10 }, 'POP!', '#9ad8ff'); }
      }
    }
    BossArena.prototype.strikeTargets.call(this, match, hbs);
  }
  /** A hit on his bare face in a swap - OPENING!; on the core - it flares. */
  onHurt(match, r) {
    if (r.head && r.mult >= SWAP.bare) match.popText({ x: this.core().x, y: this.core().y - 70 }, 'OPENING!', '#ffe060');
    if (r.core) { const j = this.joints(); for (let i = 0; i < 6; i++) match.particles.push({ x: j.chest.x, y: j.chest.y + 8, vx: (Math.random() - 0.5) * 5, vy: (Math.random() - 0.5) * 5, life: 16, color: C.core[1 + i % 3], size: 3, drag: 0.9 }); }
    if (this.boss && !this.low && this.k.form === 'kaiju' && this.boss.hp <= this.boss.max * LOW.at) { this.low = true; this.rageText.setText('THE CORE IS EXPOSED!').setVisible(true); this.boss.rage = 90; sfx('roar', 0.9, 0.6); }
  }
  /** You lost: he rests the blade on his shoulder (or the kaiju roars at the sky). */
  onGloat(match, t) {
    const K = this.k; Object.assign(K, { hidden: false, alpha: 1 }); K.y = Math.min(0, K.y + 10);
    if (K.form === 'kaiju') this.shuraGloat(match, t);
    else { this.aim('idle', 0.1); K.p.sw = lerp(K.p.sw, -0.6, 0.1); K.p.u1 = lerp(K.p.u1, 2.2, 0.1); K.p.f1 = lerp(K.p.f1, 3.4, 0.1); }
  }

  // ---------------------------------------------------------------- his death: DEMASKED
  deathLen() { return this.shuDeath ? SDIE.n : DIE.len; }
  /** The death begins: whatever he had going stops; with someone watching, the letterbox closes and the camera moves in. */
  onDeath(match) {
    this.shuDeath = this.k.form === 'kaiju'; if (this.cut && this.cut.kind === 'exec') this.endExec(match);
    this.clearFx(); this.cut = null; this.orbit = null; this.stag = 0; this.next = null; if (this.rageText) this.rageText.setText('').setVisible(false);
    if (this.watched && match) { const cam = match.worldCam || match.cameras.main; this.ccam = { x: cam.midPoint.x, y: cam.midPoint.y, zoom: cam.zoom }; this.barsOn = true; }
  }
  /**
   * DEMASKED: the kaiju staggers, the core cracks and BURSTS (an impact frame) - the masks are thrown off him and clatter
   * onto the roof, broken; he shrinks back into the man, kneeling on his planted sword in the rain: ...NOT BAD.
   */
  stepDeath(match) {
    if (this.shuDeath) { this.shuraDeath(match); return; }                                  // (ROKUJIN's own death: kagariShura.js)
    const B = this.boss, t = B.dying, K = this.k, j = this.joints();
    K.y = 0; K.hidden = false; K.alpha = 1;
    if (t < DIE.burst) { this.aim('roar', 0.06); K.x += Math.sin(t * 0.9) * 0.8; if (t % 10 === 0) { sfx('bighit', 0.5, 0.6 + t / 200); match.shake(4, 6); match.particles.push({ x: j.chest.x, y: j.chest.y + 6, vx: (Math.random() - 0.5) * 6, vy: -Math.random() * 4, life: 20, color: C.core[2], size: 3 }); } }
    if (t === DIE.burst) {
      sfx('glass', 1, 0.4); sfx('bighit', 1, 0.4); match.shake(18, 20); this.impact(j.chest.x, j.chest.y); this.flashW = 12; this.word('CRACK!', '#ffa030');
      const BL = this.beltList(); this.fallen = BL.map((m, i) => ({ m, x: j.chest.x, y: j.chest.y, vx: (i - BL.length / 2) * 1.2, vy: -5 - (i % 4), a: 0, va: (i - 5) * 0.12, rest: false }));
      for (let i = 0; i < 40; i++) { const q = i / 40 * Math.PI * 2; match.particles.push({ x: j.chest.x, y: j.chest.y, vx: Math.cos(q) * 7, vy: Math.sin(q) * 7, life: 36, color: C.core[i % 4], size: 4, drag: 0.93 }); }
    }
    if (t > DIE.burst) {
      const g = clamp((t - DIE.shrink[0]) / (DIE.shrink[1] - DIE.shrink[0]), 0, 1);
      K.size = lerp(KAIJU.size, 1, ease(g)); if (g >= 0.5 && K.form === 'kaiju') { K.form = 'man'; K.mask = null; sfx('whoosh', 0.6, 0.6); if (this.barName) this.barName.setText('KAGARI, THE MASK HUNTER'); }
      if (g < 1 && t % 4 === 0) match.particles.push({ x: j.chest.x + (Math.random() - 0.5) * 50, y: j.chest.y + (Math.random() - 0.5) * 60, vx: 0, vy: -1.5, life: 34, color: 0xd8d8e8, size: 4, drag: 0.96 });
      this.aim('kneel', 0.06); K.p.sw = lerp(K.p.sw, 3.14, 0.1);
    }
    for (const m of this.fallen || []) { if (m.rest) continue; m.vy += 0.3; m.x = clamp(m.x + m.vx, -262, 262); m.y += m.vy; m.a += m.va; if (m.y >= -4) { m.y = -4; m.rest = true; m.a = Math.round(m.a / Math.PI) * Math.PI + 0.3; sfx('clang', 0.4, 1.4); } }
    if (this.watched) { for (const [at, line] of DIE.lines) if (t === at) this.say(line, 'KAGARI', 70); }
    else if (t === DIE.line) match.popText({ x: j.head.x, y: j.head.y - 40 }, '...NOT BAD, HUNTER.', '#ffffff');
  }

  // ---------------------------------------------------------------- the intro
  /** THE ENTRANCE (k = 0..1): he drops out of the rain onto the roof in a crouch, rises, flicks the rain off his blade, and puts on the fox mask. */
  introPose(match, k, t, n) {
    this.t++; this.tickFx();
    const K = this.k, e = (a, b) => clamp((k - a) / (b - a), 0, 1);
    K.x = 110; K.dir = -1;
    const fall = e(0, 0.22); K.y = -520 * (1 - fall * fall);
    if (k < 0.22) this.aim('air', 0.3);
    else if (k < 0.5) this.aim('crouch', 0.2);
    else if (k < 0.7) this.aim('stance', 0.08);
    else if (k < 0.86) this.aim('s1', 0.1);
    else this.aim('mask', 0.15);
    if (t === Math.round(0.22 * n)) { sfx('bighit', 1, 0.5); match.shake(10, 12); this.debrisBurst(match, K.x, 0xffffff); this.splash(match, K.x); this.impact(K.x, 0); }
    if (t === Math.round(0.72 * n)) { sfx('shing', 1, 0.8); const j = this.joints(); this.arc(j.chest.x, j.chest.y, 56, -1.2, 1.0, 0xffffff); }
    if (t === Math.round(0.92 * n)) { K.mask = 'fox'; this.since = 0; sfx('shing', 0.8, 0.6); }
    if (t === Math.round(0.6 * n)) this.say('...ANOTHER ONE. THE NIGHT SHIFT JUST GOT INTERESTING.', 'KAGARI', 120);
    if (k >= 1) K.y = 0;
  }
  /** The freeze frame: on his masked face and the blade. */
  introAt() { const j = this.joints(); return { x: j.chest.x, y: j.head.y + 26, zoom: 1.35 }; }
  /** The entrance's camera: up in the rain as he falls, punching in on the landing, then on him. */
  introShot(k) { const j = this.joints(); return k < 0.22 ? { x: 110, y: -200, zoom: 1.0 } : k < 0.5 ? { x: 110, y: -40, zoom: 1.6 } : { x: j.chest.x, y: j.chest.y - 10, zoom: 1.4 }; }
  /** After the intro he stands ready. */
  endIntro() { super.endIntro(); this.k.y = 0; this.sub = null; }

  // ---------------------------------------------------------------- hazards (VS too)
  start_sign(match, h) { h.title = 'NEON SIGN!'; const tg = this.nearest(match); h.x = clamp(tg ? tg.x : 0, -240, 240); h.col = C.neon[Math.floor(Math.random() * 4)]; this.sign = { x: h.x, y: -420, k: 0, col: h.col }; }
  /** NEON SIGN: a sign tears loose overhead (a flickering mark on the roof), then drops and shatters. */
  step_sign(match, h, out) {
    const S = this.sign; if (!S) return true;
    if (h.t < SIGN.warn) { S.k = h.t / SIGN.warn; return false; }
    if (h.t < SIGN.warn + SIGN.fall) { S.y = lerp(-420, -30, (h.t - SIGN.warn) / SIGN.fall); out.push(this.bhit('sg' + h.id, S.x - SIGN.w / 2, S.y - 20, S.x + SIGN.w / 2, S.y + 30, ...SIGN.hit)); return false; }
    sfx('glass', 0.9, 0.7); match.shake(6, 8); for (let i = 0; i < 18; i++) match.particles.push({ x: S.x + (Math.random() - 0.5) * SIGN.w, y: -10, vx: (Math.random() - 0.5) * 5, vy: -Math.random() * 5, life: 26, color: i % 2 ? S.col : 0xffffff, size: 2, grav: 0.3 });
    this.sign = null; return true;
  }
  start_vent(match, h) { h.title = 'STEAM VENT!'; h.x = VENT.xs[Math.floor(Math.random() * 2)]; this.vent = { x: h.x, k: 0, on: false }; }
  /** STEAM VENT: a roof vent shudders, then blasts a column of scalding steam. */
  step_vent(match, h, out) {
    const V = this.vent; if (!V) return true;
    if (h.t < VENT.warn) { V.k = h.t / VENT.warn; if (h.t % 10 === 0) sfx('buzz', 0.2, 0.6); return false; }
    if (h.t < VENT.warn + VENT.on) { V.on = true; if (h.t === VENT.warn) sfx('geyser', 0.9, 0.8); out.push(this.bhit('vt' + h.id + Math.floor(h.t / 18), V.x - 18, -200, V.x + 18, -20, ...VENT.hit)); return false; }
    this.vent = null; return true;
  }

  /** Moves the rooftop and KAGARI one frame; returns hazard + boss hitboxes. */
  step(match) {
    this.t++;
    const out = [];
    this.cycle.run(match, out);
    if (this.boss) {
      this.cineCheck(match); if (this.cut) return out;
      this.bossStep(match, out); this.aggro(); this.stepRes(match); this.watchStun(match);
      if (!this.boss.dying) { this.stepFires(match, out); this.stepSlashes(match, out); this.stepWaves(match, out); this.stepRocks(match, out); this.stepFeathers(match, out); this.stepCyclone(match, out); this.stepWebs(match, out); this.stepWalls(match, out); this.stepStorm(match, out); this.stepNeon(match, out); this.stepShura(match, out); }
      if (this.boss.atk && !['blink', 'dive', 'pound', 'drop', 'xcut'].includes(this.boss.atk.name)) this.k.hidden = false;
      if (!this.boss.atk || this.boss.atk.name !== 'drop') this.silk = null;
      if (!this.boss.atk && !this.boss.dying) { this.k.hidden = false; this.k.alpha = 1; this.blinkMark = null; if (!this.cut) this.mark = null; }
    }
    this.tickFx();
    return out;
  }
  /** Ages the short-lived effects (slash arcs, afterimages, speed lines, the cut-in, sound words, flashes, impact frames) - from step, the intro and cutscenes. */
  tickFx() {
    for (const a of this.arcs) a.life--; this.arcs = this.arcs.filter((a) => a.life > 0);
    for (const g of this.ghosts) g.life--; this.ghosts = this.ghosts.filter((g) => g.life > 0);
    if (this.speedLines > 0) this.speedLines--;
    if (this.cutin) { this.cutin.t++; if (this.cutin.t > 56) this.cutin = null; }
    if (this.wordT) { this.wordT.t++; if (this.wordT.t > 40) this.wordT = null; }
    if (this.flashW > 0) this.flashW--;
    if (this.imp > 0) this.imp--;
    this.barK = lerp(this.barK || 0, this.barsOn ? 1 : 0, 0.12);
    if (this.sub) { this.sub.t++; if (this.sub.t > this.sub.life) this.sub = null; }
  }

  // ================================================================ drawing
  /** Draws KAGARI (or, in VS, his sword planted with the masks on it), every effect, the rain, the hazards, the screen layer; the bar. */
  render() {
    const t = this.t, B = this.boss, K = this.k, g = this.bodyG, x = this.fxG, b = this.backFx;
    g.clear(); x.clear(); b.clear(); this.signG.clear(); this.lightG.clear();
    this.drawSearchlights(this.lightG, t); this.drawHell(t);
    this.drawBillboard(this.signG, t); this.drawRivalNeon(this.signG, t); this.drawCityNeon(t);
    if (this.mark) { const M = this.mark, w = (M.big ? 90 : 50) * (0.5 + 0.5 * M.k); b.fillStyle(M.col || 0xff2a3a, 0.25 + 0.35 * M.k * (t % 6 < 3 ? 1 : 0.6)); b.fillEllipse(M.x, 0, w, 10); }
    if (this.blinkMark) { const M = this.blinkMark; for (let i = 0; i < 5; i++) this.flame(b, M.x - 16 + i * 8, 0, 6 * M.k, 30 * M.k, t + i * 7, 0x5ab8ff); }
    if (this.fin) this.drawFin(b, this.fin, t);
    for (const P of this.patches) this.drawWebPatch(b, P, t);
    for (const H of this.hands) this.drawHand(b, H, t);
    this.drawStorm(b, t);
    if (this.silk) { b.lineStyle(1, 0xe8e0ff, 0.8); b.lineBetween(this.silk.ax ?? this.silk.x, this.silk.ay ?? -460, this.silk.x, this.silk.y - 60); b.lineStyle(0); }
    for (const gh of this.ghosts) this.drawGhost(g, gh);
    if (B) {
      if (!K.hidden && K.alpha > 0.02) { if (K.form === 'kaiju') this.drawShura(g, B.flash > 0, t); else this.drawHunter(g, B.flash > 0, t); }
      if (this.orbit != null) this.drawOrbit(x, t);
      for (const m of this.fallen || []) this.drawMask(x, m.m, m.x, m.y, 1.2, K.dir, m.a, true);
    } else this.drawPlanted(g, t);
    if (this.lines.length) for (const L of this.lines) { x.lineStyle(1 + L.k * 2, L.col, 0.3 + 0.6 * L.k * (t % 4 < 2 ? 1 : 0.5)); x.lineBetween(L.x1, L.y, L.x2, L.y); x.lineStyle(0); }
    this.drawShuraFx(x, t);
    for (const a of this.arcs) this.drawArc(x, a);
    for (const f of this.fires) this.drawWisp(x, f, t);
    for (const s of this.slashes) this.drawCrescent(x, s, t);
    for (const f of this.feathers) this.drawFeather(x, f);
    for (const W of this.walls) this.drawWall(x, W);
    for (const w of this.webs) { x.fillStyle(0xf2eef8, 0.9); x.fillCircle(w.x, w.y, 5); x.lineStyle(1, 0xf2eef8, 0.6); x.lineBetween(w.x, w.y, w.x - w.vx * 3, w.y - w.vy * 3); x.lineStyle(0); }
    if (this.cyclone) this.drawCyclone(x, this.cyclone, t);
    if (this.gaze) this.drawGaze(x, this.gaze, t);
    for (const w of this.waves) this.drawWave(x, w, t);
    for (const r of this.rocks) { if (r.t < r.warn) { const k = r.t / r.warn; x.fillStyle(0x000000, 0.25 + 0.3 * k); x.fillEllipse(r.x, 0, r.s * 3 * k, 6); continue; } if (r.brick) { this.drawBrick(x, r.x - r.s * 1.4, r.y - r.s, r.s * 2.8, r.s * 2); continue; } x.fillStyle(INK, 1); x.fillRect(r.x - r.s - 2, r.y - r.s - 2, r.s * 2 + 4, r.s * 2 + 4); x.fillStyle(C.roof[1], 1); x.fillRect(r.x - r.s, r.y - r.s, r.s * 2, r.s * 2); x.fillStyle(C.roof[0], 1); x.fillRect(r.x - r.s, r.y - r.s, r.s * 2, 3); }
    if (this.beam) this.drawBeam(x, this.beam, t);
    this.drawNeonFx(x, t); this.drawDemons(x, t); this.drawStun(x, t);
    if (this.sign) this.drawSign(x, this.sign, t);
    if (this.vent) this.drawVent(x, this.vent, t);
    this.drawRain(x, t); this.drawHellFx(x, t); if (this.fm) this.drawFourthMask(x, t);
    this.drawScreen(t);
    if (B) this.drawBar();
  }
  /** Ink-outlined limb: a thick line in ink, then the colour on it, with round joints. */
  limb(g, a, b, w, col) {
    g.lineStyle(w + 3, INK, 1); g.lineBetween(a.x, a.y, b.x, b.y); g.fillStyle(INK, 1); g.fillCircle(a.x, a.y, (w + 3) / 2); g.fillCircle(b.x, b.y, (w + 3) / 2);
    g.lineStyle(w, col, 1); g.lineBetween(a.x, a.y, b.x, b.y); g.fillStyle(col, 1); g.fillCircle(a.x, a.y, w / 2); g.fillCircle(b.x, b.y, w / 2); g.lineStyle(0);
  }
  /** An ink-outlined polygon. */
  poly(g, pts, col, alpha = 1) { g.fillStyle(col, alpha); g.fillPoints(pts, true); g.lineStyle(2, INK, alpha); g.strokePoints(pts, true); g.lineStyle(0); }
  /** A flame (a teardrop of `col` with a white core), its base at (x, y). */
  flame(g, x, y, w, h, t, col) {
    if (h < 1) return;
    const wob = Math.sin(t * 0.4) * w * 0.3;
    g.fillStyle(col, 0.75); g.fillTriangle(x - w, y, x + w, y, x + wob, y - h); g.fillCircle(x, y - w * 0.4, w);
    g.fillStyle(0xffffff, 0.8); g.fillTriangle(x - w * 0.4, y, x + w * 0.4, y, x + wob * 0.5, y - h * 0.5);
  }
  /**
   * KAGARI as a man (back to front): his coat flaring behind him, the back arm and leg, his white shirt and red tie
   * between the coat's open fronts, the mask belt, the front leg, his head (hair, eyes, or the mask he's wearing and
   * its demon touches), the front arm and the katana.
   */
  drawHunter(g, flash, t) {
    const K = this.k, j = this.joints(), d = K.dir, a = K.alpha, sc = K.size;
    const wind = Math.sin(t * 0.13) * 6 + (this.speedLines ? 18 : 0);
    const M = K.mask ? MASKS[K.mask] : null, H = K.mask === 'hlb';
    const saved = H ? Object.fromEntries(Object.keys(HLB_LOOK).map((k) => [k, C[k]])) : null; if (H) Object.assign(C, HLB_LOOK);   // (HLB: his look changes)
    if (M) { g.fillStyle(M.aura, 0.1 + 0.05 * Math.sin(t * 0.2)); g.fillEllipse(j.chest.x, j.chest.y + 10, 90, 150); }
    // the coat: from his shoulders, its torn hem streaming behind him
    const back = -d, hem = j.hip.y + 34;
    const coat = [{ x: j.s1.x + d * 4, y: j.chest.y - 2 }, { x: j.s2.x - d * 4, y: j.chest.y - 2 }];
    for (let i = 0; i <= 6; i++) { const u = i / 6; coat.push({ x: j.hip.x - d * 8 + back * (u * 30 + wind * u), y: hem + Math.sin(t * 0.2 + i) * 3 + (i % 2) * 6 }); }
    coat.push({ x: j.hip.x + d * 10, y: hem - 6 });
    this.poly(g, coat, C.coat); if (H) this.drawHlbCoat(g, coat, t);
    if (M && K.mask === 'fox') for (let i = 0; i < 3; i++) { const q = -0.6 + i * 0.5; this.flame(g, j.hip.x - d * 10 + back * 20 * Math.cos(q), j.hip.y - 10 + Math.sin(q) * 20, 6, 30 + Math.sin(t * 0.3 + i) * 6, t + i * 5, 0x5ab8ff); }   // fox tails of blue fire
    // back arm, back leg
    this.limb(g, j.s2, j.e2, 7, C.coat2); this.limb(g, j.e2, j.h2, 6, C.coat2); g.fillStyle(C.skin, a); g.fillCircle(j.h2.x, j.h2.y, 3.5);
    this.limb(g, j.hip, j.kn2, 9, C.suit); this.limb(g, j.kn2, j.ft2, 8, C.suit); this.poly(g, [{ x: j.ft2.x - d * 4, y: j.ft2.y - 4 }, { x: j.ft2.x + d * 10, y: j.ft2.y - 2 }, { x: j.ft2.x + d * 10, y: j.ft2.y + 2 }, { x: j.ft2.x - d * 4, y: j.ft2.y + 2 }], 0x0a0a10);
    // torso: shirt, tie, the coat's open fronts
    const sh = [{ x: j.chest.x - 9, y: j.chest.y - 3 }, { x: j.chest.x + 9, y: j.chest.y - 3 }, { x: j.hip.x + 8, y: j.hip.y + 2 }, { x: j.hip.x - 8, y: j.hip.y + 2 }];
    this.poly(g, sh, C.shirt);
    g.fillStyle(C.shirt2, 1); g.fillTriangle(j.chest.x - d * 9, j.chest.y, j.hip.x - d * 8, j.hip.y, j.hip.x - d * 2, j.hip.y);
    const tx = (j.chest.x + j.hip.x) / 2 + d * 3, ty = (j.chest.y + j.hip.y) / 2;
    this.poly(g, [{ x: j.chest.x - 2, y: j.chest.y }, { x: j.chest.x + 2, y: j.chest.y }, { x: tx + 3 + Math.sin(t * 0.15) * 2, y: ty + 6 }, { x: tx - 1 + Math.sin(t * 0.15) * 2, y: ty + 9 }], C.tie);
    for (const s of [-1, 1]) this.poly(g, [{ x: j.chest.x + s * 8, y: j.chest.y - 4 }, { x: j.chest.x + s * 13, y: j.chest.y - 2 }, { x: j.hip.x + s * 12, y: j.hip.y + 10 }, { x: j.hip.x + s * 7, y: j.hip.y + 4 }], C.coat);
    // the belt and its masks (the one he wears is missing)
    g.fillStyle(INK, 1); g.fillRect(j.hip.x - 19, j.hip.y - 4, 38, 6); g.fillStyle(C.belt, 1); g.fillRect(j.hip.x - 18, j.hip.y - 3, 36, 4);
    if (this.belt) { let i = 0; for (const m of BELT) { if (m === K.mask || (m === 'hlb' && !this.hlbOn) || (m === 'neon' && !this.neonRival())) { i++; continue; } this.drawMask(g, m, j.hip.x - d * 17 + d * i * 3.2, j.hip.y + 6 + (i % 2) * 3, 0.3, d, 0.1 * (i - 3) + Math.sin(t * 0.1 + i) * 0.08); i++; } }
    // front leg
    this.limb(g, j.hip, j.kn1, 9, C.suit2); this.limb(g, j.kn1, j.ft1, 8, C.suit2); this.poly(g, [{ x: j.ft1.x - d * 4, y: j.ft1.y - 4 }, { x: j.ft1.x + d * 11, y: j.ft1.y - 2 }, { x: j.ft1.x + d * 11, y: j.ft1.y + 2 }, { x: j.ft1.x - d * 4, y: j.ft1.y + 2 }], 0x0a0a10);
    // head
    const h = j.head, r = DM.head * sc;
    this.limb(g, j.chest, { x: h.x, y: h.y + r * 0.6 }, 6, C.skin);
    g.fillStyle(INK, 1); g.fillCircle(h.x, h.y, r + 2); g.fillStyle(C.skin, 1); g.fillCircle(h.x, h.y, r);
    g.fillStyle(C.skin2, 1); g.fillCircle(h.x - d * 3, h.y + 3, r * 0.7);
    // hair: a spiky cap over the top and back of his head, swept back by the wind, one red streak
    const hair = [];
    for (let i = 0; i <= 9; i++) { const q = 0.3 + i * (Math.PI + 0.25) / 9, rr = r + (i % 2 ? 1 : 6) + (i > 5 ? wind * 0.25 : 0); hair.push({ x: h.x + d * Math.cos(q) * rr, y: h.y - Math.sin(q) * rr * 0.95 }); }
    hair.push({ x: h.x - d * r * 0.5, y: h.y - r * 0.2 }, { x: h.x + d * r * 0.4, y: h.y - r * 0.45 });
    this.poly(g, hair, C.hair);
    g.lineStyle(2, C.red, 1); g.lineBetween(h.x - d * 2, h.y - r - 2, h.x + back * (r + 6 + wind * 0.3), h.y - r * 0.6); g.lineStyle(0);
    if (M) this.drawMask(g, K.mask, h.x + d * 2, h.y + 1, 1, d, 0);
    else {                                                                                // his bare face: a sharp eye, a scar, a grim mouth
      g.fillStyle(INK, 1); g.fillTriangle(h.x + d * 2, h.y - 2, h.x + d * 9, h.y - 3, h.x + d * 8, h.y); g.fillStyle(0xd8203a, 1); g.fillRect(h.x + d * 6 - 1, h.y - 2, 2, 2);
      g.lineStyle(1, 0xa04040, 1); g.lineBetween(h.x + d * 4, h.y - 7, h.x + d * 8, h.y + 3); g.lineStyle(0);
      g.fillStyle(INK, 1); g.fillRect(h.x + d * 3 - (d < 0 ? 5 : 0), h.y + 6, 5, 1);
    }
    if (M && K.mask === 'fox') for (const s of [-1, 1]) this.poly(g, [{ x: h.x + s * 5, y: h.y - r + 2 }, { x: h.x + s * 11, y: h.y - r - 14 }, { x: h.x + s * 13, y: h.y - r + 3 }], 0xf6f2ea);
    if (M && K.mask === 'shark') this.poly(g, [{ x: h.x - d * 6, y: h.y - r }, { x: h.x - d * 16, y: h.y - r - 16 }, { x: h.x + d * 4, y: h.y - r - 1 }], 0x3a8aa8);
    if (M && K.mask === 'tengu') for (let i = 0; i < 4; i++) this.poly(g, [{ x: h.x + back * 4, y: h.y - r + 2 + i * 4 }, { x: h.x + back * (16 + i * 3 + wind * 0.3), y: h.y - r - 6 + i * 6 }, { x: h.x + back * 6, y: h.y - r + 6 + i * 4 }], i % 2 ? 0x15121c : 0x2a2436);
    if (M && K.mask === 'kumo') for (const s2 of [-1, 1]) for (let i = 0; i < 2; i++) { g.lineStyle(2, 0x3a1e4a, 1); g.lineBetween(h.x + s2 * 6, h.y - r + 4 + i * 4, h.x + s2 * (16 + i * 3), h.y - r - 8 + i * 10); g.lineStyle(0); }
    if (M && K.mask === 'hollow') for (let i = 0; i < 3; i++) { const q = t * 0.05 + i * 2.1; g.fillStyle(0x8a2aff, 0.5); g.fillCircle(h.x + Math.cos(q) * (r + 8), h.y - 4 + Math.sin(q) * 6, 2.5); }
    if (M && K.mask === 'raijin') { g.lineStyle(2, 0xffe04a, 0.9); g.strokeCircle(h.x + back * 6, h.y - 2, r + 9); g.lineStyle(0); for (let i = 0; i < 8; i++) { const q = i / 8 * Math.PI * 2 + t * 0.02; g.fillStyle(0xffe04a, 1); g.fillCircle(h.x + back * 6 + Math.cos(q) * (r + 9), h.y - 2 + Math.sin(q) * (r + 9), 2.5); } }   // a ring of thunder drums
    if (M && K.mask === 'doku') for (let i = 0; i < 3; i++) { const q = t * 0.04 + i * 2.1; g.fillStyle(0x8aff4a, 0.35); g.fillCircle(h.x + Math.cos(q) * (r + 4), h.y - r - 4 - ((t + i * 20) % 40) * 0.3, 3 + i); }
    if (M && K.mask === 'yami') { g.lineStyle(1, 0xa04aff, 0.7); g.strokeEllipse(h.x, h.y - 2, (r + 10) * 2, 8); g.lineStyle(0); }
    if (M && K.mask === 'oni') for (const s of [-1, 1]) this.poly(g, [{ x: h.x + s * 4, y: h.y - r + 1 }, { x: h.x + s * 9, y: h.y - r - 13 }, { x: h.x + s * 10, y: h.y - r + 2 }], 0xf2c84a);
    if (this.held) this.drawMask(g, this.held, j.h2.x, j.h2.y - 6, 1.1, d, 0.2);              // a mask in his back hand (TAKE A HIT)
    if (this.charge > 0) { g.fillStyle(0xff5a2a, 0.15 + 0.25 * this.charge * (t % 4 < 2 ? 1 : 0.6)); g.fillCircle(j.tip.x, j.tip.y, 10 + 20 * this.charge); }
    // front arm, hand on the hilt, and the katana
    this.limb(g, j.s1, j.e1, 7, C.coat); this.limb(g, j.e1, j.h1, 6, C.coat);
    this.drawKatana(g, j.h1, j.tip, j.sv, M ? M.aura : 0xffffff, t);
    if (H) this.drawHlbGear(g, j, t);
    g.fillStyle(INK, 1); g.fillCircle(j.h1.x, j.h1.y, 5); g.fillStyle(C.skin, 1); g.fillCircle(j.h1.x, j.h1.y, 3.5);
    if (flash) { g.fillStyle(0xffffff, 0.45); g.fillCircle(j.chest.x, j.chest.y + 10, 30); g.fillCircle(h.x, h.y, r + 4); }
    if (saved) Object.assign(C, saved);
  }
  /** The katana from the hand (`h`) along `sv` to `tip`: wrapped hilt behind the hand, a gold guard, the long blade with a white edge and a glint in his aura's colour. */
  drawKatana(g, h, tip, sv, glow, t) {
    const hx2 = h.x - sv.x * 14, hy2 = h.y - sv.y * 14;
    g.lineStyle(5, INK, 1); g.lineBetween(hx2, hy2, h.x, h.y); g.lineStyle(3, C.wrap, 1); g.lineBetween(hx2, hy2, h.x, h.y); g.lineStyle(0);
    const nx = -sv.y, ny = sv.x, gx = h.x + sv.x * 3, gy = h.y + sv.y * 3;
    g.fillStyle(INK, 1); g.fillEllipse(gx, gy, 10, 10); g.fillStyle(C.tsuba, 1); g.fillCircle(gx, gy, 3.5);
    const b0 = { x: h.x + sv.x * 6, y: h.y + sv.y * 6 };
    const blade = [{ x: b0.x + nx * 2.5, y: b0.y + ny * 2.5 }, { x: tip.x + nx * 1, y: tip.y + ny * 1 }, { x: tip.x + sv.x * 4, y: tip.y + sv.y * 4 }, { x: b0.x - nx * 2, y: b0.y - ny * 2 }];
    this.poly(g, blade, C.bladeD); g.lineStyle(1.5, C.blade, 1); g.lineBetween(b0.x + nx * 1.5, b0.y + ny * 1.5, tip.x + nx * 0.5, tip.y + ny * 0.5); g.lineStyle(0);
    const q = (t * 0.03) % 1.4; if (q < 1) { const px = lerp(b0.x, tip.x, q), py = lerp(b0.y, tip.y, q); g.fillStyle(glow, 0.9); g.fillCircle(px, py, 2.5); g.fillStyle(0xffffff, 1); g.fillRect(px - 0.5, py - 4, 1, 8); }
  }
  /**
   * One of his masks (as worn: size 1, on the belt: small; `rot` tilts it): KITSUNE white with red markings and slit
   * eyes, SAME teal with a white toothed grin, ONI red with gold fangs and brows, and the fourth - the KAIJU mask, a bone
   * skull with a crack. `broken`: split down the middle (his death).
   */
  drawMask(g, m, x, y, s, d, rot = 0, broken = false) {
    const cs = Math.cos(rot), sn = Math.sin(rot), P = (px, py) => ({ x: x + (px * d * cs - py * sn) * s, y: y + (px * d * sn + py * cs) * s });
    const look = m === 'kaiju' ? { col: C.bone, acc: 0x3a3028 } : MASKS[m];
    if (m === 'raijin') {                                                                  // RAIJIN: a navy oni-ish face, lightning-bolt brows, yellow eyes, a grin of fangs
      g.fillStyle(0xffe04a, 1); g.fillPoints([P(-9, -8), P(-5, -6), P(-6, -4), P(-2, -4), P(-3, -7)], true); g.fillPoints([P(9, -8), P(5, -6), P(6, -4), P(2, -4), P(3, -7)], true);
      g.fillStyle(0xfff4a0, 1); g.fillRect(P(5, -2).x - s, P(5, -2).y - s, 2 * s, 2 * s); g.fillRect(P(-5, -2).x - s, P(-5, -2).y - s, 2 * s, 2 * s);
      g.fillStyle(INK, 1); g.fillPoints([P(-6, 4), P(6, 4), P(4, 8), P(-4, 8)], true); g.fillStyle(0xf2eef8, 1); for (let i = -4; i < 5; i += 2.5) g.fillPoints([P(i, 4), P(i + 1.2, 4), P(i + 0.6, 6.5)], true);
    }
    if (m === 'doku') {                                                                    // DOKU: a green plague face, purple goggle eyes, a respirator snout with two filters
      g.fillStyle(INK, 1); g.fillCircle(P(-4, -3).x, P(-4, -3).y, 2.6 * s); g.fillCircle(P(4, -3).x, P(4, -3).y, 2.6 * s);
      g.fillStyle(0xc86aff, 1); g.fillCircle(P(-4, -3).x, P(-4, -3).y, 1.6 * s); g.fillCircle(P(4, -3).x, P(4, -3).y, 1.6 * s);
      this.poly(g, [P(-4, 2), P(4, 2), P(3, 9), P(-3, 9)], 0x2a3a22); g.fillStyle(0xc8ff4a, 1); g.fillCircle(P(-5, 7).x, P(-5, 7).y, 1.8 * s); g.fillCircle(P(5, 7).x, P(5, 7).y, 1.8 * s);
    }
    if (m === 'yami') {                                                                    // YAMI: a black face with one violet spiral eye in the middle and a thin ring
      g.lineStyle(1, 0x6a3aa8, 1); g.strokeCircle(P(0, 0).x, P(0, 0).y, 7 * s); g.lineStyle(0);
      for (let i = 0; i < 6; i++) { const q = i * 1.05 + (this.t || 0) * 0.08, rr = (1 + i * 0.7) * s; g.fillStyle(i % 2 ? 0xb06aff : 0xffffff, 1); g.fillCircle(P(0, -2).x + Math.cos(q) * rr, P(0, -2).y + Math.sin(q) * rr, 0.8 * s); }
      g.fillStyle(0xffffff, 1); g.fillCircle(P(0, -2).x, P(0, -2).y, 0.9 * s);
    }
    if (m === 'hlb') { const sq = [P(-10, -10), P(10, -10), P(10, 10), P(-10, 10)]; this.poly(g, sq, look.col); }
    const face = [P(-9, -10), P(9, -10), P(10, 2), P(5, 11), P(-5, 11), P(-10, 2)];
    this.poly(g, face, look.col);
    if (m === 'fox') { g.fillStyle(look.acc, 1); g.fillPoints([P(-2, -10), P(2, -10), P(0, -3)], true); g.fillPoints([P(3, -1), P(9, -4), P(7, 0)], true); g.fillPoints([P(-3, -1), P(-9, -4), P(-7, 0)], true); g.fillStyle(INK, 1); g.fillPoints([P(2, -3), P(7, -5), P(6, -2)], true); g.fillPoints([P(-2, -3), P(-7, -5), P(-6, -2)], true); g.fillStyle(look.acc, 1); g.fillPoints([P(-2, 7), P(2, 7), P(0, 10)], true); }
    if (m === 'shark') { g.fillStyle(INK, 1); g.fillPoints([P(2, -5), P(8, -6), P(6, -2)], true); g.fillPoints([P(-2, -5), P(-8, -6), P(-6, -2)], true); g.fillStyle(look.acc, 1); g.fillPoints([P(-7, 3), P(7, 3), P(5, 8), P(-5, 8)], true); g.fillStyle(INK, 1); for (let i = -6; i < 6; i += 3) { g.fillPoints([P(i, 3), P(i + 1.5, 6), P(i + 3, 3)], true); } g.lineStyle(1, 0x2a6a88, 1); for (let i = 0; i < 3; i++) { const a = P(-9 + i * 2, -2), b = P(-9 + i * 2, 2); g.lineBetween(a.x, a.y, b.x, b.y); } g.lineStyle(0); }
    if (m === 'oni') { g.fillStyle(look.acc, 1); g.fillPoints([P(-9, -7), P(-1, -5), P(-3, -3)], true); g.fillPoints([P(9, -7), P(1, -5), P(3, -3)], true); g.fillStyle(0xfff0a0, 1); g.fillRect(P(3, -3).x - 1.5 * s, P(3, -3).y - 1 * s, 3 * s, 2 * s); g.fillRect(P(-3, -3).x - 1.5 * s, P(-3, -3).y - 1 * s, 3 * s, 2 * s); g.fillStyle(INK, 1); g.fillPoints([P(-6, 4), P(6, 4), P(4, 9), P(-4, 9)], true); g.fillStyle(look.acc, 1); g.fillPoints([P(-5, 4), P(-3, 4), P(-4, 9)], true); g.fillPoints([P(5, 4), P(3, 4), P(4, 9)], true); }
    if (m === 'neon') {                                                                    // NEON: a black face traced in a neon tube, split down the middle like a cut moon, pink slash eyes, a zig-zag grin
      const c1 = this.rival === 'gnash' ? 0xc8ff3a : 0x3af0ff, c2 = 0xff3ab8, on = ((this.t || 0) % 97) > 3;
      g.lineStyle(Math.max(1, 1.2 * s), c1, on ? 1 : 0.4); g.strokePoints(face, true); const a1 = P(0, -10), b1 = P(-1, 11); g.lineBetween(a1.x, a1.y, b1.x, b1.y);
      g.lineStyle(Math.max(1, 1.4 * s), c2, on ? 1 : 0.5); for (const sd of [-1, 1]) { const e0 = P(sd * 2.5, -4), e1 = P(sd * 8, -6); g.lineBetween(e0.x, e0.y, e1.x, e1.y); }
      g.lineStyle(Math.max(1, s), c1, on ? 1 : 0.4); g.beginPath(); let z = P(-6, 5); g.moveTo(z.x, z.y); for (let i = 1; i <= 6; i++) { z = P(-6 + i * 2, i % 2 ? 7.5 : 5); g.lineTo(z.x, z.y); } g.strokePath(); g.lineStyle(0);
    }
    if (m === 'hlb') {                                                                     // HLB: a face of red bricks and mortar, two narrow slits, a crack
      g.lineStyle(1, 0xffd8a8, 0.8);
      for (const yy of [-5, 0, 5]) { const a1 = P(-9.5, yy), b1 = P(9.5, yy); g.lineBetween(a1.x, a1.y, b1.x, b1.y); }
      for (const [xx, y0, y1] of [[0, -10, -5], [-5, -5, 0], [5, -5, 0], [0, 0, 5], [-4, 5, 10], [4, 5, 10]]) { const a1 = P(xx, y0), b1 = P(xx, y1); g.lineBetween(a1.x, a1.y, b1.x, b1.y); }
      g.lineStyle(0); g.fillStyle(INK, 1); g.fillPoints([P(-8, -3), P(-2, -2.5), P(-2, -1), P(-8, -1.5)], true); g.fillPoints([P(8, -3), P(2, -2.5), P(2, -1), P(8, -1.5)], true);
      g.fillStyle(0xff7a3a, 1); g.fillRect(P(-5, -2).x - s, P(-5, -2).y - 0.5 * s, 2 * s, s); g.fillRect(P(5, -2).x - s, P(5, -2).y - 0.5 * s, 2 * s, s);
      g.lineStyle(1, INK, 1); const c1 = P(6, -10), c2 = P(3, -4), c3 = P(7, 3); g.lineBetween(c1.x, c1.y, c2.x, c2.y); g.lineBetween(c2.x, c2.y, c3.x, c3.y); g.lineStyle(0);
    }
    if (m === 'tengu') {                                                                   // a red crow face: black brows, a long black beak, white feather tufts
      g.fillStyle(INK, 1); g.fillPoints([P(1, -7), P(9, -9), P(8, -5), P(2, -4)], true); g.fillPoints([P(-1, -7), P(-9, -9), P(-8, -5), P(-2, -4)], true);
      g.fillStyle(0xffe04a, 1); g.fillRect(P(5, -3).x - s, P(5, -3).y - s, 2 * s, 2 * s); g.fillRect(P(-5, -3).x - s, P(-5, -3).y - s, 2 * s, 2 * s);
      this.poly(g, [P(-3, -2), P(3, -2), P(16, 6), P(0, 6)], 0x1a1622); g.fillStyle(0x4a4058, 1); g.fillPoints([P(-1, -1), P(2, -1), P(12, 5)], true);
      g.fillStyle(0xf2eef8, 1); g.fillPoints([P(-10, -6), P(-15, -12), P(-9, -2)], true); g.fillPoints([P(10, -6), P(15, -12), P(9, -2)], true);
    }
    if (m === 'kumo') {                                                                    // a spider: six pink eyes in two rows, fangs, a web traced on it
      g.lineStyle(1, 0x6a4a7a, 1); for (let i = 0; i < 5; i++) { const a0 = P(0, 1), b0 = P(Math.cos(i * 1.26) * 10, 1 + Math.sin(i * 1.26) * 10); g.lineBetween(a0.x, a0.y, b0.x, b0.y); } g.lineStyle(0);
      g.fillStyle(0xff3aa8, 1); for (const [ex, ey, er] of [[-5, -5, 2.2], [5, -5, 2.2], [-2, -7, 1.6], [2, -7, 1.6], [-8, -2, 1.3], [8, -2, 1.3]]) { const e = P(ex, ey); g.fillCircle(e.x, e.y, er * s); }
      g.fillStyle(0xf2eef8, 1); g.fillPoints([P(-3, 5), P(-1, 5), P(-2, 11)], true); g.fillPoints([P(3, 5), P(1, 5), P(2, 11)], true);
    }
    if (m === 'hollow') {                                                                  // the cursed mask: a blank white face, a crack, one slit eye up its middle, black tears
      const open = this.gazeK && this.k.mask === 'hollow' && s > 0.9 ? this.gazeK : 0.25;
      g.fillStyle(INK, 1); g.fillPoints([P(0, -9), P(1.5 + open * 2.5, -3), P(0, 3), P(-1.5 - open * 2.5, -3)], true);
      g.fillStyle(0x8a2aff, 1); const c = P(0, -3); g.fillCircle(c.x, c.y, (0.8 + open * 1.6) * s);
      g.fillStyle(INK, 1); g.fillPoints([P(-4, 2), P(-3, 2), P(-4, 11), P(-5, 11)], true); g.fillPoints([P(4, 0), P(5, 0), P(5, 9), P(4, 9)], true);
      g.lineStyle(1, 0x5a5468, 1); const a1 = P(6, -10), b1 = P(3, -6), c1 = P(7, -1); g.lineBetween(a1.x, a1.y, b1.x, b1.y); g.lineBetween(b1.x, b1.y, c1.x, c1.y); g.lineStyle(0);
    }
    if (m === 'kaiju') { g.fillStyle(INK, 1); g.fillPoints([P(1, -5), P(8, -5), P(6, 0), P(2, 0)], true); g.fillPoints([P(-1, -5), P(-8, -5), P(-6, 0), P(-2, 0)], true); g.fillStyle(0xff3a2a, 1); g.fillRect(P(5, -3).x - s, P(5, -3).y - s, 2 * s, 2 * s); g.fillStyle(INK, 1); for (let i = -5; i < 6; i += 2.5) g.fillRect(P(i, 6).x - 0.5 * s, P(i, 6).y, 1 * s, 4 * s); g.lineStyle(1, INK, 1); const a = P(-3, -10), b = P(0, -2), c = P(-2, 4); g.lineBetween(a.x, a.y, b.x, b.y); g.lineBetween(b.x, b.y, c.x, c.y); g.lineStyle(0); }
    if (broken) { g.lineStyle(2, INK, 1); const a = P(0, -11), b = P(-2, -2), c = P(2, 4), e = P(0, 12); g.lineBetween(a.x, a.y, b.x, b.y); g.lineBetween(b.x, b.y, c.x, c.y); g.lineBetween(c.x, c.y, e.x, e.y); g.lineStyle(0); }
  }
  /**
   * The KAIJU (his fourth mask): a hunched giant of plated dark hide split by red muscle, spines down his back, clawed
   * feet and hands, the masks fused into a skull face with burning eyes and a jaw of teeth, his katana grown out of his
   * forearm as a bone blade, and the CORE burning in his chest (white-hot as it charges).
   */
  drawKaiju(g, flash, t) {
    const K = this.k, j = this.joints(), d = K.dir, sc = K.size, back = -d;
    g.fillStyle(0xff3a2a, 0.08 + 0.04 * Math.sin(t * 0.15)); g.fillEllipse(j.chest.x, j.chest.y + 20, 120 * sc, 180 * sc);
    for (let i = 0; i < 6; i++) {                                                         // spines down his back
      const u = i / 5, x = lerp(j.head.x, j.hip.x, u) + back * 14 * sc, y = lerp(j.head.y + 8, j.hip.y, u);
      this.poly(g, [{ x: x - 5 * sc, y }, { x: x + back * (14 + (i % 2) * 6) * sc, y: y - (10 + (i % 3) * 4) * sc }, { x: x + 5 * sc, y: y + 4 }], i % 2 ? C.plate2 : C.bone);
    }
    this.poly(g, [{ x: j.hip.x + back * 8 * sc, y: j.hip.y - 4 }, { x: j.hip.x + back * 50 * sc, y: j.hip.y + 16 * sc + Math.sin(t * 0.1) * 4 }, { x: j.hip.x + back * 10 * sc, y: j.hip.y + 10 }], C.hide);   // a short tail
    const arm = (s, e, h, wU, wF) => { this.limb(g, s, e, wU, C.hide); this.limb(g, e, h, wF, C.hide); g.lineStyle(2, C.muscle, 1); g.lineBetween(s.x, s.y + 3, e.x, e.y); g.lineBetween(e.x, e.y + 2, h.x, h.y); g.lineStyle(0); };
    const claw = (h, a0) => { for (let i = -1; i <= 1; i++) { const q = a0 + i * 0.35; this.poly(g, [{ x: h.x - 3, y: h.y }, { x: h.x + Math.cos(q) * 14 * sc * d, y: h.y + Math.sin(q) * 14 * sc }, { x: h.x + 3, y: h.y + 2 }], C.bone); } };
    arm(j.s2, j.e2, j.h2, 16 * sc, 13 * sc); claw(j.h2, 0.6);
    this.limb(g, j.hip, j.kn2, 18 * sc, C.hide); this.limb(g, j.kn2, j.ft2, 14 * sc, C.hide); claw({ x: j.ft2.x, y: j.ft2.y - 2 }, 0.1);
    const w = 27 * sc;                                                                    // the chest plates
    this.poly(g, [{ x: j.chest.x - w, y: j.chest.y - 6 * sc }, { x: j.chest.x + w, y: j.chest.y - 6 * sc }, { x: j.hip.x + w * 0.7, y: j.hip.y + 4 }, { x: j.hip.x - w * 0.7, y: j.hip.y + 4 }], C.hide);
    for (let i = 0; i < 3; i++) { const y = lerp(j.chest.y, j.hip.y, 0.25 + i * 0.25), x = lerp(j.chest.x, j.hip.x, 0.25 + i * 0.25); this.poly(g, [{ x: x - w * 0.8, y: y - 4 }, { x: x + w * 0.8, y: y - 4 }, { x: x + w * 0.65, y: y + 7 }, { x: x - w * 0.65, y: y + 7 }], i % 2 ? C.plate : C.plate2); }
    g.lineStyle(2, C.muscle2, 1); g.lineBetween(j.chest.x - w * 0.9, j.chest.y, j.hip.x - w * 0.5, j.hip.y); g.lineBetween(j.chest.x + w * 0.9, j.chest.y, j.hip.x + w * 0.5, j.hip.y); g.lineStyle(0);
    const B = this.beam, ck = B && B.st === 'charge' ? B.k : B && B.st === 'fire' ? 1 : 0, cr = (8 + ck * 6 + Math.sin(t * 0.3) * 1.5) * sc, cy = j.chest.y + 8 * sc;
    for (let i = 4; i > 0; i--) { g.fillStyle(C.core[3], 0.08 * i * (0.6 + ck)); g.fillCircle(j.chest.x, cy, cr + i * 6 * (1 + ck)); }
    g.fillStyle(INK, 1); g.fillCircle(j.chest.x, cy, cr + 3); C.core.slice().reverse().forEach((c, i) => { g.fillStyle(c, 1); g.fillCircle(j.chest.x, cy, cr * (1 - i * 0.22)); });
    if (this.low) { g.lineStyle(2, INK, 1); g.lineBetween(j.chest.x - cr, cy - 3, j.chest.x + 2, cy + 1); g.lineBetween(j.chest.x + 2, cy + 1, j.chest.x + cr * 0.6, cy + cr * 0.8); g.lineStyle(0); }
    this.limb(g, j.hip, j.kn1, 18 * sc, C.plate); this.limb(g, j.kn1, j.ft1, 14 * sc, C.plate); claw({ x: j.ft1.x, y: j.ft1.y - 2 }, 0.1);
    const h = j.head, r = DM.head * sc * 1.1;                                              // the skull head
    this.limb(g, j.chest, h, 12 * sc, C.hide);
    this.poly(g, [{ x: h.x - d * r, y: h.y - r * 0.6 }, { x: h.x + d * r * 1.3, y: h.y - r * 0.3 }, { x: h.x + d * r * 1.4, y: h.y + r * 0.6 }, { x: h.x + d * r * 0.2, y: h.y + r * 1.1 }, { x: h.x - d * r, y: h.y + r * 0.5 }], C.bone);
    for (const s of [-1, 1]) this.poly(g, [{ x: h.x + back * 2 + s * 3, y: h.y - r * 0.5 }, { x: h.x + back * (r * 1.6) + s * 6, y: h.y - r * 1.6 - (s > 0 ? 6 : 0) }, { x: h.x + back * 4 + s * 6, y: h.y - r * 0.2 }], C.plate2);   // swept-back horns
    const open = this.boss && this.boss.atk && ['roar', 'beam'].includes(this.boss.atk.name) ? 6 * sc : 2 * sc;
    this.poly(g, [{ x: h.x + d * r * 0.1, y: h.y + r * 0.5 }, { x: h.x + d * r * 1.4, y: h.y + r * 0.5 }, { x: h.x + d * r * 1.2, y: h.y + r * 0.5 + open }, { x: h.x + d * r * 0.1, y: h.y + r * 0.6 + open }], 0x3a0a10);
    g.fillStyle(C.bone, 1); for (let i = 0; i < 5; i++) { const x = h.x + d * r * (0.2 + i * 0.25); g.fillTriangle(x - 2, h.y + r * 0.5, x + 2, h.y + r * 0.5, x, h.y + r * 0.5 + 4); }
    g.fillStyle(INK, 1); g.fillTriangle(h.x + d * r * 0.3, h.y - r * 0.2, h.x + d * r * 1.1, h.y - r * 0.25, h.x + d * r * 0.9, h.y + r * 0.15);
    g.fillStyle(C.eye, 1); g.fillRect(h.x + d * r * 0.75 - 2, h.y - r * 0.1, 4, 2); g.fillStyle(C.eye, 0.3); g.fillCircle(h.x + d * r * 0.75, h.y - r * 0.05, 6);
    g.fillStyle(0xd8203a, 1); g.fillPoints([{ x: h.x - d * r * 0.2, y: h.y - r * 0.55 }, { x: h.x + d * r * 0.3, y: h.y - r * 0.4 }, { x: h.x - d * r * 0.1, y: h.y - r * 0.2 }], true);   // the fox's red marking, fused in
    arm(j.s1, j.e1, j.h1, 17 * sc, 14 * sc);
    for (const sh of [j.s1]) for (let i = 0; i < 3; i++) this.poly(g, [{ x: sh.x - 10 * sc, y: sh.y + 4 }, { x: sh.x + d * (4 + i * 6) * sc - back * 4, y: sh.y - (16 + i * 5) * sc }, { x: sh.x + 10 * sc, y: sh.y + 2 }], i % 2 ? C.plate2 : C.bone);   // a spiked pauldron                                               // the blade arm: bone blade out of the forearm
    const nx = -j.sv.y, ny = j.sv.x;
    this.poly(g, [{ x: j.e1.x + nx * 4, y: j.e1.y + ny * 4 }, { x: j.tip.x, y: j.tip.y }, { x: j.h1.x - nx * 5, y: j.h1.y - ny * 5 }], C.bone);
    g.lineStyle(1, 0xffffff, 0.8); g.lineBetween(j.e1.x + nx * 3, j.e1.y + ny * 3, j.tip.x, j.tip.y); g.lineStyle(0);
    claw(j.h1, 0.3);
    if (flash) { g.fillStyle(0xffffff, 0.4); g.fillCircle(j.chest.x, j.chest.y + 10, 50 * sc); }
  }
  /** An afterimage: his skeleton in lines of his aura's colour, fading. */
  drawGhost(g, gh) {
    const j = gh.j, a = gh.life / 12 * 0.5, w = 6 * gh.size;
    g.lineStyle(w, gh.col, a);
    for (const [p, q] of [[j.hip, j.chest], [j.chest, j.head], [j.s1, j.e1], [j.e1, j.h1], [j.s2, j.e2], [j.e2, j.h2], [j.hip, j.kn1], [j.kn1, j.ft1], [j.hip, j.kn2], [j.kn2, j.ft2], [j.h1, j.tip]]) g.lineBetween(p.x, p.y, q.x, q.y);
    g.lineStyle(0); g.fillStyle(gh.col, a); g.fillCircle(j.head.x, j.head.y, 11 * gh.size);
  }
  /** A slash arc: a thick crescent of the colour round a white core, shrinking as it fades (or a straight cut line). */
  drawArc(g, A) {
    const k = A.life / 12;
    if (A.line) { g.lineStyle(6 * k, A.col, 0.8); g.lineBetween(A.x1, A.y, A.x2, A.y); g.lineStyle(2 * k, 0xffffff, 1); g.lineBetween(A.x1, A.y, A.x2, A.y); g.lineStyle(0); return; }
    const d = this.k.dir, pts = (r) => { const o = []; for (let i = 0; i <= 10; i++) { const q = lerp(A.a0, A.a1, i / 10); o.push({ x: A.x + Math.cos(q) * r * d, y: A.y + Math.sin(q) * r }); } return o; };
    g.lineStyle(10 * k, A.col, 0.7 * k); g.strokePoints(pts(A.r), false); g.lineStyle(3 * k, 0xffffff, k); g.strokePoints(pts(A.r), false); g.lineStyle(0);
  }
  /** A brick (CAVE-IN, the walls): red with a mortar edge, a highlight and a crack. */
  drawBrick(g, x, y, w, h) {
    g.fillStyle(INK, 1); g.fillRect(x - 1, y - 1, w + 2, h + 2); g.fillStyle(0xa8442a, 1); g.fillRect(x, y, w, h);
    g.fillStyle(0xc8623a, 1); g.fillRect(x, y, w, 2); g.fillStyle(0x6a2a1a, 1); g.fillRect(x, y + h - 2, w, 2);
    g.fillStyle(0x6a2a1a, 1); g.fillRect(x + w * 0.3, y + h * 0.3, 2, h * 0.4); g.fillRect(x + w * 0.3, y + h * 0.3, w * 0.2, 2);
  }
  /** A BRICK WALL grinding along the roof: rows of bricks, dust at its foot. */
  drawWall(g, W) {
    const h = WALL.h * Math.min(1, W.t / 12), bw = 14, bh = 8;
    for (let y = 0; y < h; y += bh) for (let i = -1; i < 2; i++) { const off = (Math.floor(y / bh) % 2) * bw / 2; this.drawBrick(g, W.x - WALL.w + i * bw + off + bw / 2 - 4, -y - bh, bw, bh); }
  }
  /** A black steel feather (GALE FEATHERS), pointing the way it flies, or stuck in the roof. */
  drawFeather(g, f) {
    const a = f.stuck ? Math.atan2(f.vy, f.vx) : Math.atan2(f.vy, f.vx), c = Math.cos(a), s = Math.sin(a), P = (u, v) => ({ x: f.x + c * u - s * v, y: f.y + s * u + c * v });
    this.poly(g, [P(9, 0), P(-2, -3.5), P(-9, 0), P(-2, 3.5)], 0x15121c, f.stuck ? Math.max(0, 1 - f.t / 60) : 1);
    if (!f.stuck) { g.lineStyle(1, 0x9ad8ff, 0.8); const q = P(-9, 0), r = P(-20, 0); g.lineBetween(q.x, q.y, r.x, r.y); g.lineStyle(0); }
  }
  /** The whirlwind (CYCLONE): stacked spinning rings of wind with leaves and grit caught in it. */
  drawCyclone(g, Cy, t) {
    const grow = Math.min(1, Cy.t / 20), H = CYCLONE.h * grow;
    for (let i = 0; i < 9; i++) { const y = -i * H / 8, w = (10 + i * 5) * grow, ph = t * 0.4 + i; g.lineStyle(3, i % 2 ? 0xd8ecff : 0x9ad8ff, 0.55); g.strokeEllipse(Cy.x + Math.sin(ph) * 4, y, w * 2, 8); }
    g.lineStyle(0);
    for (let i = 0; i < 6; i++) { const q = t * 0.3 + i * 1.05, y = -((t * 2 + i * 19) % H); g.fillStyle(i % 2 ? 0x15121c : 0xffffff, 0.8); g.fillRect(Cy.x + Math.cos(q) * (10 + -y * 0.25), y, 3, 2); }
  }
  /** A sticky web patch on the roof: radial strands and rings, fading out at the end. */
  drawWebPatch(g, P, t) {
    const a = Math.min(1, P.life / 40) * 0.8, cx = (P.x1 + P.x2) / 2, w = (P.x2 - P.x1) / 2;
    g.lineStyle(1, 0xf2eef8, a);
    for (let i = 0; i < 7; i++) { const q = Math.PI + i * Math.PI / 6; g.lineBetween(cx, 0, cx + Math.cos(q) * w, Math.sin(q) * 10); }
    for (const k of [0.35, 0.65, 0.95]) g.strokeEllipse(cx, 0, w * 2 * k, 18 * k);
    g.lineStyle(0);
  }
  /** GRASPING DARK: a spreading purple mark, then a black hand bursting up out of it, fingers clawing. */
  drawHand(g, H, t) {
    const k = H.k || 0, w = this.sp(CURSE.warn);
    g.fillStyle(0x8a2aff, 0.2 + 0.4 * k * (t % 6 < 3 ? 1 : 0.7)); g.fillEllipse(H.x, 0, CURSE.w * 2 * k + 6, 7);
    if (H.t < w) return;
    const u = Math.min(1, (H.t - w) / 6), top = -CURSE.h * u * (H.t > w + CURSE.up - 6 ? Math.max(0, (w + CURSE.up - H.t) / 6) : 1);
    this.poly(g, [{ x: H.x - 9, y: 0 }, { x: H.x - 7, y: top + 18 }, { x: H.x + 7, y: top + 18 }, { x: H.x + 9, y: 0 }], 0x0a0612);
    for (let i = 0; i < 4; i++) { const fx = H.x - 9 + i * 6; this.poly(g, [{ x: fx, y: top + 20 }, { x: fx + 2 + Math.sin(t * 0.5 + i) * 2, y: top - 4 - (i === 1 || i === 2 ? 6 : 0) }, { x: fx + 5, y: top + 20 }], 0x0a0612); }
    g.fillStyle(0x8a2aff, 0.6); g.fillCircle(H.x, top + 24, 3);
  }
  /** THE GAZE: a thin flickering line while the eye opens, then a purple beam from his mask to the sweeping point, with a burning band along it. */
  drawGaze(g, G, t) {
    if (!G.on) { g.lineStyle(1, 0x8a2aff, 0.2 + 0.6 * G.k * (t % 4 < 2 ? 1 : 0.5)); g.lineBetween(-290, G.y, 290, G.y); g.lineStyle(0); return; }
    g.lineStyle(GAZE.w * 1.6, 0x8a2aff, 0.3); g.lineBetween(G.x0, G.y0, G.x, G.y); g.lineStyle(GAZE.w * 0.7, 0xc89aff, 0.9); g.lineBetween(G.x0, G.y0, G.x, G.y); g.lineStyle(3, 0xffffff, 1); g.lineBetween(G.x0, G.y0, G.x, G.y); g.lineStyle(0);
    g.fillStyle(0xffffff, 1); g.fillCircle(G.x, G.y, 6); g.fillStyle(0x8a2aff, 0.4); g.fillCircle(G.x, G.y, 16);
  }
  /** A foxfire wisp: a blue flame with a white heart and a tail. */
  drawWisp(g, f, t) {
    const s = f.big ? 1.7 : 1;
    g.fillStyle(0x5ab8ff, 0.25); g.fillCircle(f.x, f.y, 16 * s);
    g.fillStyle(0x3a8aff, 0.9); g.fillCircle(f.x, f.y, 8 * s); g.fillTriangle(f.x - 7 * s, f.y - 2, f.x + 7 * s, f.y - 2, f.x - (f.vx || 0) * 3, f.y - 18 * s - Math.sin(t * 0.5 + f.q) * 3);
    g.fillStyle(0xffffff, 1); g.fillCircle(f.x, f.y, 3.5 * s);
  }
  /** A crimson crescent slash flying along the roof. */
  drawCrescent(g, s, t) {
    const d = s.dir, pts = [];
    for (let i = 0; i <= 10; i++) { const q = -1.3 + i * 0.26; pts.push({ x: s.x + Math.cos(q) * 24 * d, y: s.y + Math.sin(q) * 28 }); }
    for (let i = 10; i >= 0; i--) { const q = -1.3 + i * 0.26; pts.push({ x: s.x + Math.cos(q) * 14 * d - d * 4, y: s.y + Math.sin(q) * 20 }); }
    g.fillStyle(0xff2a3a, 0.35); g.fillEllipse(s.x - d * 10, s.y, 60, 50);
    this.poly(g, pts, 0xff3a3a); g.fillStyle(0xffffff, 0.9); g.fillRect(s.x + d * 18 - 1, s.y - 10, 2, 20);
    for (let i = 1; i < 4; i++) { g.lineStyle(2, 0xff5a5a, 0.5 - i * 0.12); g.lineBetween(s.x - d * i * 14, s.y - 16, s.x - d * i * 14, s.y + 16); } g.lineStyle(0);
  }
  /** A wave running along the roof: water (white-capped), the oni's red shockwave, the kaiju's orange one. */
  drawWave(g, w, t) {
    const col = w.kind === 'water' ? 0x3ae0ff : w.kind === 'oni' ? 0xff3a2a : w.kind === 'brick' ? 0xc8582a : 0xffa030, top = w.kind === 'water' ? 0xffffff : 0xffe0a0, d = w.dir;
    this.poly(g, [{ x: w.x - d * 18, y: 0 }, { x: w.x - d * 6, y: -w.h }, { x: w.x + d * 6, y: -w.h * 0.7 }, { x: w.x + d * 16, y: 0 }], col, 0.85);
    g.fillStyle(top, 0.9); g.fillCircle(w.x, -w.h + 2, 3); g.fillCircle(w.x + d * 6, -w.h * 0.7, 2);
  }
  /** The shark's fin cutting through the roof (the surface rippling as if it were water), then the rings before the jaws. */
  drawFin(g, F, t) {
    if (F.st === 'chase') {
      for (let i = 1; i < 5; i++) { g.lineStyle(1, 0x7af0ff, 0.5 - i * 0.1); g.strokeEllipse(F.x - i * 10 * Math.sign(F.dx || 1), 1, 20 + i * 6, 4); } g.lineStyle(0);
      this.poly(g, [{ x: F.x - 10, y: 0 }, { x: F.x + 2, y: -22 }, { x: F.x + 10, y: 0 }], 0x3a8aa8);
    } else if (F.st === 'warn') { const k = F.t / this.sp(DIVE.warn); for (let i = 0; i < 3; i++) { g.lineStyle(2, 0x7af0ff, 0.8 * k); g.strokeEllipse(F.x, 1, 20 + i * 18 * k + (t % 10), 6 + i * 2); } g.lineStyle(0); }
  }
  /** The core beam: a thin aim line while it charges, then a blazing beam with a white core. */
  drawBeam(g, B, t) {
    if (B.st === 'charge') { if (B.tx == null) return; g.lineStyle(1, 0xffa030, 0.3 + 0.6 * B.k * (t % 4 < 2 ? 1 : 0.4)); g.lineBetween(B.x0, B.y0, B.tx + (B.tx - B.x0) * 3, B.ty + (B.ty - B.y0) * 3); g.lineStyle(0); return; }
    const L = 560, x2 = B.x0 + B.ux * L, y2 = B.y0 + B.uy * L;
    g.lineStyle(BEAM.w * 2.6, 0xff5a1a, 0.35); g.lineBetween(B.x0, B.y0, x2, y2); g.lineStyle(BEAM.w * 1.4, 0xffa030, 0.9); g.lineBetween(B.x0, B.y0, x2, y2); g.lineStyle(BEAM.w * 0.5, 0xffffff, 1); g.lineBetween(B.x0, B.y0, x2, y2); g.lineStyle(0);
  }
  /** The masks circling him in THE FOURTH MASK, cracking more as they speed up. */
  drawOrbit(g, t) {
    const j = this.joints(), k = this.orbit;
    const BL = this.beltList(); BL.forEach((m, i) => { const q = t * (0.05 + k * 0.25) + i * Math.PI * 2 / BL.length, r = (this.orbitR || 70) - k * 40; this.drawMask(g, m, j.chest.x + Math.cos(q) * r, j.chest.y - 10 + Math.sin(q) * r * 0.5, 1.3, 1, q, k > 0.5); });
  }
  /** In VS: his katana planted in the roof, the four masks hanging off its guard on cords. */
  drawPlanted(g, t) {
    const h = { x: 20, y: -86 }, sv = { x: 0, y: 1 };
    this.drawKatana(g, h, { x: 20, y: -4 }, sv, 0xff3a5a, t);
    this.beltList().forEach((m, i) => { const x = -4 + i * 8 + Math.sin(t * 0.04 + i) * 2, y = -64 + (i % 2) * 6; g.lineStyle(1, INK, 1); g.lineBetween(20, -82, x, y - 8); g.lineStyle(0); this.drawMask(g, m, x, y, 0.5, 1, Math.sin(t * 0.04 + i) * 0.2); });
  }
  /** The falling neon sign: a flickering mark, then the sign in the air. */
  drawSign(g, S, t) {
    g.fillStyle(S.col, 0.2 + 0.3 * S.k * (t % 6 < 3 ? 1 : 0.5)); g.fillEllipse(S.x, 0, SIGN.w * (0.6 + 0.4 * S.k), 8);
    if (S.y > -400) { g.fillStyle(INK, 1); g.fillRect(S.x - SIGN.w / 2 - 2, S.y - 22, SIGN.w + 4, 34); g.fillStyle(0x14061e, 1); g.fillRect(S.x - SIGN.w / 2, S.y - 20, SIGN.w, 30); g.lineStyle(2, S.col, 1); g.strokeRect(S.x - SIGN.w / 2 + 3, S.y - 17, SIGN.w - 6, 24); for (let i = 0; i < 4; i++) g.fillStyle(S.col, 1), g.fillRect(S.x - 20 + i * 11, S.y - 10, 7, 10); g.lineStyle(0); }
  }
  /** A steam vent: shuddering puffs, then a column of steam. */
  drawVent(g, V, t) {
    if (!V.on) { if (t % 6 < 3) { g.fillStyle(0xd8d8e8, 0.3 * V.k); g.fillCircle(V.x + (Math.random() - 0.5) * 6, -30, 6 + V.k * 6); } return; }
    for (let i = 0; i < 8; i++) { const y = -24 - ((t * 5 + i * 26) % 180); g.fillStyle(0xe8e8f4, 0.5 - (-y - 24) / 400); g.fillCircle(V.x + Math.sin(t * 0.3 + i) * 6, y, 14 + (-y) * 0.08); }
  }
  /** The billboard's face: an abstract neon design that flickers, glowing onto the catwalk. */
  drawBillboard(g, t) {
    const [r1, r2] = LEDGE.r, bx = (r1 + r2) / 2, y = LEDGE.y - 128, on = (t % 211) > 6 || t % 3 === 0;
    if (!on) return;
    g.fillStyle(0xff3aa8, 0.07); g.fillRect(bx - 90, y - 16, 180, 130);
    g.lineStyle(3, 0xff3aa8, 0.95); g.strokeCircle(bx - 30, y + 46, 26); g.lineStyle(3, 0x3af0ff, 0.95); g.strokeCircle(bx - 30, y + 46, 14);
    g.fillStyle(0xffe04a, 1); g.fillCircle(bx - 30, y + 46, 5);
    for (let i = 0; i < 5; i++) { g.fillStyle(i % 2 ? 0x3af0ff : 0xff3aa8, (t + i * 9) % 40 < 34 ? 1 : 0.3); g.fillRect(bx + 8, y + 18 + i * 14, 40 + (i % 3) * 10, 6); }
    g.lineStyle(2, 0xa04aff, 0.9); g.strokeRect(bx - 66, y + 4, 132, 90); g.lineStyle(0);
    g.fillStyle(0xff3aa8, 0.12); g.fillRect(LEDGE.r[0], LEDGE.y - 2, LEDGE.r[1] - LEDGE.r[0], 4);
  }
  /** The searchlights sweeping the sky behind the city (background camera). */
  drawSearchlights(g, t) {
    for (let i = 0; i < 3; i++) {
      const bx = -260 + i * 220, a = -Math.PI / 2 + Math.sin(t * 0.008 + i * 2) * 0.5, L = 380, w = 0.06;
      g.fillStyle(0xd8e8ff, 0.07); g.fillTriangle(bx, 20, bx + Math.cos(a - w) * L, 20 + Math.sin(a - w) * L, bx + Math.cos(a + w) * L, 20 + Math.sin(a + w) * L);
    }
  }
  /** The rain: slanted streaks over everything, splashes on the roof. */
  drawRain(g, t) {
    const cam = this.match && (this.match.worldCam || this.match.cameras.main), v = cam ? cam.worldView : { x: -400, y: -400, width: 800, height: 600 };
    const dry = 1 - (this.hellK || 0); if (dry < 0.02) return;
    g.lineStyle(1, 0xb8c8ff, 0.35 * dry);
    for (let i = 0; i < 90; i++) { const x = v.x + ((i * 97 + t * 3) % (v.width + 80)) - 40, y = v.y + ((i * 53 + t * 14) % (v.height + 40)) - 20; g.lineBetween(x, y, x - 3, y + 12); }
    g.lineStyle(0);
    for (let i = 0; i < 12; i++) { const x = -270 + ((i * 47 + t * 7) % 540), k = (t + i * 5) % 10; if (k < 4) { g.fillStyle(0xd8e8ff, (0.5 - k * 0.1) * dry); g.fillEllipse(x, -1, 4 + k * 2, 2); } }
  }
  /**
   * The screen layer (UI camera): the mask CUT-IN (a slanted manga panel sliding across with speed lines, his eye
   * through the mask's hole and its name), the big sound WORDS, white flashes and the IMPACT FRAMES.
   */
  drawScreen(t) {
    const g = this.uiG; if (!g) return;
    g.clear(); this.cutT.setVisible(false); this.cutS.setVisible(false); this.sfxT.setVisible(false); this.whoT.setVisible(false); this.subT.setVisible(false);
    const W = VIEW_W, H = 360;
    if (this.split) this.drawSplit(g, this.split, t);
    this.drawExecScreen(g, t); this.drawHellScreen(g, t);
    if (this.barK > 0.01) { const bh = CINE.bars * this.barK; g.fillStyle(0x000000, 1); g.fillRect(0, 0, W, bh); g.fillRect(0, H - bh, W, bh); }
    if (this.cutin) {
      const C2 = this.cutin, M = C2.look || MASKS[C2.m], k = C2.t, slide = k < 8 ? 1 - k / 8 : k > 48 ? (k - 48) / 8 : 0, ox = slide * W * (k < 8 ? 1 : -1);
      const y0 = 118, y1 = 210;
      g.fillStyle(INK, 1); g.fillPoints([{ x: ox - 20, y: y0 - 4 }, { x: ox + W + 20, y: y0 - 14 }, { x: ox + W + 20, y: y1 + 4 }, { x: ox - 20, y: y1 + 14 }], true);
      g.fillStyle(M.col, 1); g.fillPoints([{ x: ox, y: y0 }, { x: ox + W, y: y0 - 10 }, { x: ox + W, y: y1 }, { x: ox, y: y1 + 10 }], true);
      for (let i = 0; i < 30; i++) { const yy = y0 + ((i * 37) % (y1 - y0)), xx = ox + ((i * 131 + k * 40) % W); g.fillStyle(i % 3 ? INK : M.acc, 0.35); g.fillRect(xx, yy, 60 + (i % 4) * 30, 2); }
      const ex = ox + 170, ey = (y0 + y1) / 2;                                              // his eye in the mask's hole
      g.fillStyle(INK, 1); g.fillEllipse(ex, ey, 150, 52); g.fillStyle(0xf2cfae, 1); g.fillEllipse(ex, ey, 132, 38);
      g.fillStyle(0xffffff, 1); g.fillEllipse(ex + 6, ey, 84, 26); g.fillStyle(M.aura, 1); g.fillCircle(ex + 14, ey, 13); g.fillStyle(INK, 1); g.fillCircle(ex + 14, ey, 7); g.fillStyle(0xffffff, 1); g.fillCircle(ex + 10, ey - 5, 3);
      g.fillStyle(INK, 1); g.fillTriangle(ex - 70, ey - 16, ex + 70, ey - 26, ex + 60, ey - 14);
      this.cutT.setText(M.name).setPosition(ox + 290, y0 + 18).setColor('#' + M.acc.toString(16).padStart(6, '0')).setVisible(true);
      this.cutS.setText(M.sub).setPosition(ox + 294, y0 + 58).setColor('#ffffff').setVisible(true);
    }
    if (this.wordT) { const Wd = this.wordT, s = 1 + Math.max(0, 6 - Wd.t) * 0.12; this.sfxT.setText(Wd.text).setColor(Wd.col).setScale(s).setPosition(W / 2 + Math.sin(Wd.t * 0.9) * (Wd.t < 10 ? 3 : 0), 96).setAlpha(Wd.t > 30 ? (40 - Wd.t) / 10 : 1).setVisible(true); }
    if (this.flashW > 0) { g.fillStyle(0xffffff, this.flashW / 12 * 0.7); g.fillRect(0, 0, W, H); }
    if (this.imp > 0) {                                                                    // IMPACT FRAME: ink, white rays from the hit
      const cam = this.match && (this.match.worldCam || this.match.cameras.main), P = this.impAt || { x: 0, y: 0 };
      const sx = cam ? (P.x - cam.worldView.x) * cam.zoom : W / 2, sy = cam ? (P.y - cam.worldView.y) * cam.zoom : H / 2;
      g.fillStyle(this.imp % 2 ? 0x000000 : 0xffffff, 0.3); g.fillRect(0, 0, W, H);
      g.fillStyle(this.imp % 2 ? 0xffffff : 0x000000, 0.45);
      for (let i = 0; i < 18; i++) { const q = i / 18 * Math.PI * 2 + i * 0.3, L = 700; g.fillTriangle(sx, sy, sx + Math.cos(q - 0.03) * L, sy + Math.sin(q - 0.03) * L, sx + Math.cos(q + 0.03) * L, sy + Math.sin(q + 0.03) * L); }
    }
    if (this.speedLines > 0) for (let i = 0; i < 14; i++) { const y = (i * 29 + t * 7) % H; g.fillStyle(0xffffff, 0.2); g.fillRect(((i * 211 + t * 60) % (W + 200)) - 100, y, 90, 1); }
    if (this.sub) {                                                                        // the subtitle: who speaks, what they say
      const S = this.sub, a = Math.min(1, S.t / 6, (S.life - S.t) / 8), shown = S.text.slice(0, Math.ceil(S.t * 1.6)), y = H - 60;
      g.fillStyle(0x000000, 0.85 * a); g.fillRect(W / 2 - 290, y - 4, 580, 36);
      g.fillStyle(0xff2a4a, a); g.fillRect(W / 2 - 290, y - 4, 3, 36);
      this.whoT.setText(S.who).setColor(S.col || '#ff4a5a').setPosition(W / 2, y).setAlpha(a).setVisible(!!S.who);
      this.subT.setText(shown).setPosition(W / 2, y + 12).setAlpha(a).setVisible(true);
    }
    this.drawNeonScreen(g, t);
  }
  /**
   * The CLASH split: the screen cut into two slanted manga panels - his burning kaiju eye on the left, yours on the right
   * (its iris in your fighter's colour), shaking, speed lines - sliding in, then out.
   */
  drawSplit(g, S, t) {
    const W = VIEW_W, H = 360, k = Math.min(1, S.t / 8), sh = Math.sin(t * 2.3) * 2, mx = W / 2;
    g.fillStyle(0x000000, 0.75 * k); g.fillRect(0, 0, W, H);
    const panel = (pts, col) => { g.fillStyle(INK, 1); g.fillPoints(pts.map((p) => ({ x: p.x + (p.x < mx ? -3 : 3), y: p.y })), true); g.fillStyle(col, 1); g.fillPoints(pts, true); };
    const L = [{ x: -10, y: 40 }, { x: mx + 30, y: 40 }, { x: mx - 30, y: H - 40 }, { x: -10, y: H - 40 }].map((p) => ({ x: p.x - (1 - k) * W / 2 + sh, y: p.y }));
    const R = [{ x: mx + 40, y: 40 }, { x: W + 10, y: 40 }, { x: W + 10, y: H - 40 }, { x: mx - 20, y: H - 40 }].map((p) => ({ x: p.x + (1 - k) * W / 2 - sh, y: p.y }));
    panel(L, 0x2a0a0e); panel(R, 0x0e1424);
    for (let i = 0; i < 22; i++) { const yy = 50 + ((i * 41) % (H - 100)), xx = ((i * 137 + t * 50) % (W / 2)); g.fillStyle(i % 2 ? 0xff3a2a : 0xffffff, 0.25); g.fillRect(xx - (1 - k) * W / 2, yy, 50, 2); g.fillStyle(0xffffff, 0.2); g.fillRect(W / 2 + xx + (1 - k) * W / 2, yy, 50, 2); }
    const ex = W * 0.25 - (1 - k) * W / 2 + sh, ey = H / 2;                                // his eye: bone, a burning slit
    g.fillStyle(C.bone, 1); g.fillEllipse(ex, ey, 200, 110); g.fillStyle(INK, 1); g.fillTriangle(ex - 90, ey - 10, ex + 90, ey - 30, ex + 70, ey + 20); g.fillStyle(C.eye, 1); g.fillEllipse(ex + 6, ey - 6, 70, 16); g.fillStyle(0xff3a2a, 1); g.fillEllipse(ex + 6, ey - 6, 10, 16);
    g.fillStyle(0xff3a2a, 0.3); g.fillCircle(ex + 6, ey - 6, 40);
    const fx = W * 0.76 + (1 - k) * W / 2 - sh;                                            // your eye: determined, in your colour
    g.fillStyle(INK, 1); g.fillEllipse(fx, ey, 170, 60); g.fillStyle(0xffffff, 1); g.fillEllipse(fx - 4, ey + 2, 140, 40);
    g.fillStyle(S.col, 1); g.fillCircle(fx - 14, ey + 2, 18); g.fillStyle(INK, 1); g.fillCircle(fx - 14, ey + 2, 9); g.fillStyle(0xffffff, 1); g.fillCircle(fx - 20, ey - 4, 4);
    g.fillStyle(INK, 1); g.fillTriangle(fx - 90, ey - 38, fx + 80, ey - 20, fx + 80, ey - 30);
    g.lineStyle(4, 0xffffff, k); g.lineBetween(mx + 30, 40, mx - 30, H - 40); g.lineStyle(0);
  }
}

/** THE NEON ROOFTOP's miniature for the stage select screen: night sky, moon, towers, the rooftop and his silhouette with the blade. */
export function drawNeonRooftopPreview(g, x, y, w, h) {
  C.sky.forEach((c, i, A) => { g.fillStyle(c, 1); g.fillRect(x, y + i * h / A.length, w, h / A.length + 1); });
  g.fillStyle(0xf8eef4, 1); g.fillCircle(x + w * 0.72, y + h * 0.25, h * 0.13);
  g.fillStyle(C.mid, 1); for (let i = 0; i < 8; i++) g.fillRect(x + i * w / 8, y + h * (0.4 + (i % 3) * 0.06), w / 8 - 1, h);
  g.fillStyle(0xff3aa8, 1); g.fillRect(x + w * 0.2, y + h * 0.5, 2, h * 0.12); g.fillStyle(0x3af0ff, 1); g.fillRect(x + w * 0.66, y + h * 0.46, 2, h * 0.14);
  g.fillStyle(C.roof[2], 1); g.fillRect(x + w * 0.06, y + h * 0.74, w * 0.88, h * 0.16);
  g.fillStyle(0x5a3a2a, 1); g.fillRect(x + w * 0.1, y + h * 0.46, w * 0.12, h * 0.16);
  const cx = x + w * 0.55, fy = y + h * 0.74;
  g.fillStyle(C.coat, 1); g.fillTriangle(cx - 4, fy - h * 0.34, cx + 4, fy - h * 0.34, cx - 10, fy - h * 0.04); g.fillRect(cx - 3, fy - h * 0.34, 6, h * 0.3);
  g.fillStyle(0xf6f2ea, 1); g.fillCircle(cx, fy - h * 0.38, h * 0.05); g.fillStyle(0xd8203a, 1); g.fillRect(cx - 1, fy - h * 0.4, 2, 2);
  g.lineStyle(2, C.blade, 1); g.lineBetween(cx + 4, fy - h * 0.24, cx + w * 0.16, fy - h * 0.48); g.lineStyle(0);
}

for (const k of Object.getOwnPropertyNames(KagariNeon.prototype)) {   // THE NEON MASK and the rival fights (kagariNeon.js)
  if (k === 'constructor') continue;
  if (Object.prototype.hasOwnProperty.call(KagariBossStage.prototype, k)) throw new Error('KagariNeon: ' + k + ' already exists on KagariBossStage');
  KagariBossStage.prototype[k] = KagariNeon.prototype[k];
}

for (const k of Object.getOwnPropertyNames(KagariBrick.prototype)) {   // HLB's look, demon ghosts, chops and STUNNED (kagariBrick.js)
  if (k === 'constructor') continue;
  if (Object.prototype.hasOwnProperty.call(KagariBossStage.prototype, k)) throw new Error('KagariBrick: ' + k + ' already exists on KagariBossStage');
  KagariBossStage.prototype[k] = KagariBrick.prototype[k];
}

for (const k of Object.getOwnPropertyNames(KagariShura.prototype)) {   // ROKUJIN, THE SIX-BLADED - his look, moves, finisher and death (kagariShura.js)
  if (k === 'constructor') continue;
  if (Object.prototype.hasOwnProperty.call(KagariBossStage.prototype, k)) throw new Error('KagariShura: ' + k + ' already exists on KagariBossStage');
  KagariBossStage.prototype[k] = KagariShura.prototype[k];
}

for (const k of Object.getOwnPropertyNames(KagariSwords.prototype)) {   // ROKUJIN's THIRTY SWORDS (kagariSwords.js)
  if (k === 'constructor') continue;
  if (Object.prototype.hasOwnProperty.call(KagariBossStage.prototype, k)) throw new Error('KagariSwords: ' + k + ' already exists on KagariBossStage');
  KagariBossStage.prototype[k] = KagariSwords.prototype[k];
}

for (const k of Object.getOwnPropertyNames(KagariHell.prototype)) {   // THE BURNING CITY (kagariHell.js)
  if (k === 'constructor') continue;
  if (Object.prototype.hasOwnProperty.call(KagariBossStage.prototype, k)) throw new Error('KagariHell: ' + k + ' already exists on KagariBossStage');
  KagariBossStage.prototype[k] = KagariHell.prototype[k];
}

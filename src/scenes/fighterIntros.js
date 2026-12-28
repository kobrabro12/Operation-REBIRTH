// ARRIVALS: how each fighter (and each special costume) gets onto the stage during the "3, 2, 1" countdown - not a
// cutscene, just a short entrance. MatchScene makes one FighterIntros; step() runs every countdown tick, draw() runs
// after the fighters have drawn themselves (it hides them until they arrive and adds the effects). Off in training
// and in the title demo (they have no countdown).
//
// An intro is { kind, ...options }. Kinds:
//   rise    a pillar of colour rises from the ground and they rise up out of it          (color, color2, shape)
//   drop    they fall from the top of the screen and land hard: dust, a shockwave         (color, trail)
//   swarm   things swirl in from all around and gather into them                          (shape, colors, n)
//   portal  a ring opens on the ground and they come up through it                        (color, color2)
//   warp    a scan line sweeps, they flicker and glitch into place                        (color)
//   n64     a smooth-shaded crystal with stars round it spins down, shatters into gems     (color, gem: facet colours)
//   bubble  a bubble drifts down with them inside, then pops                              (color)
//   flicker darkness, a light that won't stay on - they're there in the flashes           (color)
//   bolt    a bolt of lightning strikes the spot and they're standing in it              (color)
//   iris    a spotlight opens like an old film iris                                       (color)
//   slash   two brush strokes cut across the spot and they're there                       (color)
//   shapes for swarm/rise: wisp, bat, petal, note, pixel, star, leaf, ember, bubble, drop, coin, ring
// `sfx`: [name, volume, rate] played on arrival; `pre`: one played as the intro starts.
import { n64Gem, n64Star, shadeCol } from '../fighters/n64Draw.js';
import { drawPremiumEntrance } from './premiumEntrances.js';
import { drawCostumeEntrance } from './costumeEntrances.js';
import { drawLostEntrance } from './lostEntrances.js';
import { drawMuertosEntrance } from './muertosIntro.js';
import { drawEncoreEntrance } from './encoreEntrances.js';
import { drawMythicEntrance } from './mythicEntrances.js';
import { syncAzureCape } from '../fighters/azureCape.js';
import { sfx } from '../audio/sfx.js';
import { skinInfo } from '../fighters/skins.js';

// how long one arrival takes (frames), when in it they actually arrive (0-1), and the gap between fighters
const TIME = { dur: 72, arrive: 0.62, first: 8, gap: 14 };

// each fighter's own arrival
export const INTROS = {
  'young-link': {kind:'drop',color:0xa5e86b,trail:0xd9f6b6,sfx:['shing',.6,1.3]},
  'soul-summoner': { kind: 'rise', color: 'pal', shape: 'wisp', pre: ['summon', 0.5, 0.8], sfx: ['flame', 0.6, 1] },
  'mr-wake': { kind: 'portal', color: 0x1a3a5a, color2: 0x5aa0d8, pre: ['geyser', 0.4, 0.8], sfx: ['staff', 0.5, 0.9] },
  'hero-knight': { kind: 'drop', color: 0xd8e8ff, trail: 0xbff6ff, sfx: ['shing', 0.7, 1] },
  'nu': { kind: 'drop', color: 0xc8ff5a, trail: 0xc8ff5a, notes: true, sfx: ['bighit', 0.5, 1.2] },
  'aero': { kind: 'bubble', color: 0x7ad8f0, pre: ['popup', 0.3, 1.2], sfx: ['glass', 0.5, 1.4] },
  'what-once-was': { kind: 'warp', color: 0x9affd8, pre: ['glitch', 0.5, 0.8], sfx: ['buzz', 0.4, 0.8] },
  // THE DEVOTED crawls up out of a pool of black sludge (kind 'pool': pool = its colours, lava = glowing + embers)
  devoted: { kind: 'pool', dur: 120, pool: { deep: 0x060508, mid: 0x1a1720, rim: 0x2e2a38, sheen: 0x4a4458 }, pre: ['geyser', 0.35, 0.45], sfx: ['curse', 0.45, 0.6] },
  // LUMEN: a falling star; VANTA: a neon grid boots him in, line by line; KAMI: a sheet of paper that folds into him
  lumen: { kind: 'starfall', color: 0xa862ff, color2: 0xd6a0ff, pre: ['whoosh', 0.4, 1.6], sfx: ['ding', 0.6, 1.4], shape: 'star' },
  vanta: { kind: 'boot', color: 0x3af0ff, color2: 0xff2ad8, pre: ['glitch', 0.4, 1.4], sfx: ['shing', 0.6, 1.5] },
  kami: { kind: 'fold', color: 0xf0503c, color2: 0xffffff, pre: ['petal', 0.45, 1.6], sfx: ['whoosh', 0.5, 1.8], shape: 'pixel' },
  // VITRAIL: shards of coloured glass fly in from everywhere and lead themselves together into him
  vitrail: { kind: 'glass', color: 0xb87aff, color2: 0xf2c84a, pre: ['glass', 0.45, 0.8], sfx: ['ding', 0.6, 1.0] },
  // NULL: a cut opens in the air and he steps out of it
  null: { kind: 'slash', color: 0xa060ff, sfx: ['shing', 0.7, 0.6] },
  melodie: { kind: 'portal', color: 0xa68ae0, color2: 0xffffff, sfx: ['ding', 0.6, 0.8] },
  'last-seen': { kind: 'flicker', color: 0xfff0c0, pre: ['buzz', 0.35, 0.6], sfx: ['curse', 0.35, 0.7] },
};

// the special costumes' own arrivals ('fighter id:COSTUME NAME')
export const SKIN_INTROS = {
  // NULL's video-game costumes
  'melodie:TRUE ENDING': { kind: 'rise', color: 0xfcd870, shape: 'star', pre: ['ding', 0.5, 1.6], sfx: ['limitready', 0.5, 1.0] },
  'melodie:BAD ENDING': { kind: 'portal', color: 0xe0202e, color2: 0x140810, pre: ['glitch', 0.5, 0.6], sfx: ['bighit', 0.6, 0.7] },
  'melodie:NEW GAME+': { kind: 'flicker', color: 0x3ae8ff, pre: ['menu', 0.5, 1.4], sfx: ['ding', 0.5, 2.2] },
  'melodie:SERAPH': { kind: 'rise', color: 0xffd060, shape: 'star', pre: ['limitready', 0.5, 1.4], sfx: ['ding', 0.6, 1.2] },
  'melodie:ASTRAL': { kind: 'starfall', color: 0x9ad8ff, color2: 0xf08aff, shape: 'star', pre: ['ding', 0.4, 2.0], sfx: ['ding', 0.5, 0.8] },
  'null:DOT MATRIX': { kind: 'flicker', color: 0x9bbc0f, pre: ['menu', 0.5, 1.6], sfx: ['ding', 0.5, 2.0] },
  'null:NIGHT CARTRIDGE': { kind: 'bolt', color: 0xf8b800, sfx: ['thunder', 0.5, 1.3] },
  'null:WORLD WARRIOR': { kind: 'drop', color: 0xffc83a, trail: 0xffffff, sfx: ['bighit', 0.6, 1.1] },
  'null:CRYSTAL HERO': { kind: 'n64', color: 0x7ae8ff, color2: 0xe83a4a, gem: [0x7ae8ff, 0xd8fcff, 0x3a8ac8, 0xe83a4a], pre: ['glass', 0.4, 1.4], sfx: ['limitready', 0.5, 1.2] },
  'null:SLUGGER': { kind: 'walkup', color: 0xffd23f },
  'null:ASHEN': { kind: 'rise', color: 0xff8a2a, shape: 'wisp', pre: ['flame', 0.5, 0.7], sfx: ['clang', 0.5, 0.7] },
  'soul-summoner:JUDGMENT':{kind:'judgment-door',dur:100,color:0x77eaff,color2:0xf3f9ff,pre:['glass',.25,.8],sfx:['ding',.3,.7]},
  'soul-summoner:ORRERY':{kind:'clockwork',dur:100,shape:'ring',color:0xd9bb74,color2:0x95ebcf,pre:['clocktick',.35,.8],sfx:['glass',.35,.8]},
  'hero-knight:PRISM REGENT':{kind:'prism-shell',dur:100,shape:'star',color:0xa2eee7,color2:0xe4b5f5,pre:['glass',.3,.8],sfx:['glass',.4,1.2]},
  // the miracle costumes STORMCALLER / SUN PHARAOH / SPACEWALK (costumeEntrances.js)
  'soul-summoner:STORMCALLER': { kind: 'stormcall', dur: 110, pre: ['rumble', 0.4, 0.7], sfx: ['thunder', 0.7, 0.9] },
  'mr-wake:SUN PHARAOH': { kind: 'sun-rise', dur: 110, pre: ['summon', 0.4, 0.6], sfx: ['ding', 0.5, 0.6] },
  'aero:SPACEWALK': { kind: 're-entry', dur: 110, pre: ['whoosh', 0.5, 0.5], sfx: ['bighit', 0.6, 0.8] },
  'mr-wake:ABYSSAL CHOIR':{kind:'choir-tide',dur:100,shape:'bubble',color:0x123347,color2:0x8cebd4,pre:['glass',.25,.6],sfx:['ding',.35,.5]},
  // GNASH's map costumes (costumeEntrances.js)
  'gnash:HIGH SCORE': { kind: 'insert-coin', dur: 110, pre: ['ding', 0.4, 1.6], sfx: ['limitready', 0.5, 1.2] },
  'gnash:GRAVEMOON': { kind: 'gargoyle', dur: 120, pre: ['rumble', 0.35, 0.6], sfx: ['bats', 0.6, 0.9] },
  'gnash:EXECUTIONER': { kind: 'headsman', dur: 130, pre: ['taiko', 0.5, 0.6], sfx: ['bighit', 0.7, 0.6] },
  'gnash:POP LINES': { kind: 'chalk-mural', dur: 120, pre: ['dodge', 0.4, 1.6], sfx: ['ding', 0.5, 1.2] },
  // the mythical MIRACLE shop costumes (mythicEntrances.js)
  'lumen:PHOENIX': { kind: 'phoenix-rise', dur: 120, pre: ['flame', 0.3, 0.5], sfx: ['ding', 0.3, 1.4] },
  'kami:KITSUNE': { kind: 'foxfire', dur: 115, pre: ['whoosh', 0.4, 0.8], sfx: ['ding', 0.3, 1.7] },
  'vitrail:JADE WYRM': { kind: 'wyrm-coil', dur: 120, pre: ['whoosh', 0.4, 0.6], sfx: ['shing', 0.4, 1.1] },
  // the ENCORE costumes (encoreEntrances.js)
  'null:REAPER': { kind: 'grave-rise', dur: 120, pre: ['soul', 0.4, 0.8], sfx: ['ding', 0.3, 0.6] },
  'vanta:CHROME': { kind: 'liquid-drop', dur: 110, pre: ['whoosh', 0.4, 1.4], sfx: ['shing', 0.5, 1.2] },
  'gnash:HEAVY METAL': { kind: 'mech-drop', dur: 120, pre: ['servo', 0.5, 0.8], sfx: ['servo', 0.6, 1.1] },
  'melodie:MOONLIGHT': { kind: 'moonrise', dur: 120, pre: ['piano', 0.3, 0.5], sfx: ['ding', 0.3, 1.6] },
  // LOST's costumes, out of HANZ's dream (lostEntrances.js)
  'soul-summoner:SLEEPWALKER': { kind: 'sleepwalk', dur: 120, pre: ['clocktick', 0.35, 0.6], sfx: ['ding', 0.3, 0.5] },
  'hero-knight:MELTED HOUR': { kind: 'clockmelt', dur: 120, pre: ['clocktick', 0.4, 1.0], sfx: ['shing', 0.5, 0.8] },
  'hero-knight:DE LOS MUERTOS': { kind: 'catrina', dur: 140, pre: ['ding', 0.3, 1.1], sfx: ['petal', 0.5, 1.0] },   // (muertosIntro.js)
  'gnash:TWO-FACED': { kind: 'twoface', dur: 110, pre: ['whoosh', 0.5, 0.5], sfx: ['bighit', 0.6, 0.7] },
  'gnash:INFECTED.EXE': { kind: 'virus-popup', dur: 110, pre: ['popup', 0.5, 1.0], sfx: ['glitch', 0.6, 0.9] },
  // the nesting-doll costumes (code PAPERSPLEASE)
  // the beach costumes NU and AERO arrived on the roster with
  'nu:SURF ROCK': { kind: 'wave', dur: 100, color: 0x2ad0d0, color2: 0xffffff, pre: ['whoosh', 0.5, 0.5], sfx: ['geyser', 0.6, 0.9] },
  'aero:TIDE POOL': { kind: 'pool', dur: 110, pool: { deep: 0x0a6a98, mid: 0x30c8e0, rim: 0xf0d48a, sheen: 0xffffff }, pre: ['geyser', 0.35, 1.1], sfx: ['glass', 0.5, 1.1] },
  // THE DEVOTED's drawn costumes
  'aero:AERO64': { kind: 'n64', color: 0x5ad8ff, color2: 0xffe848, gem: [0x5ad8ff, 0xffe848, 0x8ae83a, 0xff6a10], pre: ['glass', 0.4, 1.6], sfx: ['limitready', 0.5, 1.4] },
  'devoted:CARTRIDGE': { kind: 'n64', color: 0x20e8ff, color2: 0xff3ad8, gem: [0x2ac8c0, 0xffe848, 0x9038c0, 0xff9420], pre: ['glass', 0.4, 1.6], sfx: ['limitready', 0.5, 1.4] },
  'devoted:HOLLOW BRIDE': { kind: 'swarm', shape: 'petal', colors: [0xf6f2e6, 0x5a1420, 0xd6d0c2], n: 26, pre: ['whoosh', 0.35, 0.5], sfx: ['ding', 0.4, 0.5] },
  'devoted:CINDER WRAITH': { kind: 'rise', color: 0x5a5654, color2: 0xff7a1a, shape: 'ember', pre: ['rumble', 0.5, 0.8], sfx: ['flame', 0.6, 0.7] },   // out of a column of smoke and embers
  'devoted:HEARTWOOD': { kind: 'rise', color: 0xa86a2a, color2: 0xffb030, shape: 'leaf', pre: ['rumble', 0.5, 0.7], sfx: ['curse', 0.5, 0.8] },   // up out of a whirl of dead leaves
  'devoted:FORGEBOUND': { kind: 'rise', color: 0xff7a1a, color2: 0xfff0b8, shape: 'ember', pre: ['clang', 0.5, 0.7], sfx: ['clang', 0.7, 0.5] },   // out of a shower of sparks, an anvil ringing
  'devoted:THE LAST KEEPER': { kind: 'pool', dur: 120, color: 0x2a6a5e, pool: { deep: 0x040a0e, mid: 0x16303a, rim: 0xd8f0f0, sheen: 0x8ae0e0, glow: 0xffc040 }, pre: ['rumble', 0.4, 0.8], sfx: ['geyser', 0.5, 0.8] },   // up out of the black tide
  'devoted:EMBER SAINT': { kind: 'pool', dur: 120, lava: true, color: 0xff6a10, pool: { deep: 0x5a1408, mid: 0xff6a10, rim: 0xffe070, sheen: 0xfff4c0, glow: 0xff5a0a }, pre: ['rumble', 0.6, 0.6], sfx: ['flame', 0.7, 0.6] },   // up out of the lava
  'soul-summoner:TRICOLORE': { kind: 'swarm', shape: 'leaf', colors: [0x2a4ab8, 0xffffff, 0xe8303a], n: 24, pre: ['whoosh', 0.4, 0.8], sfx: ['shing', 0.5, 1.1] },
  'mr-wake:TEATIME': { kind: 'portal', color: 0x1a2a6a, color2: 0xd8203a, pre: ['glass', 0.4, 1.4], sfx: ['ding', 0.4, 1.6] },
  'hero-knight:LIBERTY': { kind: 'drop', color: 0xffd860, trail: 0xffffff, sfx: ['shing', 0.7, 1.2] },
  'nu:LUCKY RED': { kind: 'swarm', shape: 'ember', colors: [0xd8201e, 0xffc83a, 0xffffff], n: 26, pre: ['bighit', 0.3, 1.6], sfx: ['bighit', 0.5, 1.2] },
  'aero:AMBER': { kind: 'bubble', color: 0xe8a03a, pre: ['popup', 0.3, 1.0], sfx: ['glass', 0.5, 1.0] },
  // Soul Summoner
  "soul-summoner:JACK-O'-LANTERN": { kind: 'rise', color: 0xff8a1a, color2: 0x5aff5a, shape: 'ember', sfx: ['laugh', 0.4, 1.2] },
  'soul-summoner:HIGH NOON': { kind: 'swarm', shape: 'leaf', colors: [0xc8a060, 0x8a6a3a, 0xe8d0a0], n: 22, pre: ['whoosh', 0.4, 0.6], sfx: ['clang', 0.5, 0.6] },
  'soul-summoner:ECLIPSE': { kind: 'portal', color: 0x0a0806, color2: 0xf3c358, sfx: ['limitready', 0.5, 0.8] },
  'last-seen:RED ARMY': { kind: 'drop', color: 0x726a40, trail: 0xd8201e, sfx: ['go', 0.5, 1.0] },
  'soul-summoner:OLIVE DRAB': { kind: 'drop', color: 0x6a7232, trail: 0xffb84a, sfx: ['bighit', 0.6, 0.7] },
  'soul-summoner:CELESTIAL': { kind: 'swarm', shape: 'star', colors: [0xb4d2ff, 0xffffff, 0xb07ae0], n: 22, sfx: ['glass', 0.5, 1.3] },
  'soul-summoner:AURORA': { kind: 'swarm', shape: 'ring', colors: [0x3affa8, 0x5ad0ff, 0xd85aff], n: 18, sfx: ['glass', 0.5, 0.9] },
  'soul-summoner:THE HOLLOW KING': { kind: 'rise', color: 0x3a1a5a, color2: 0xf3c358, shape: 'star', sfx: ['roar', 0.4, 1.3] },
  'soul-summoner:1-BIT': { kind: 'warp', color: 0xffffff },
  // Mr Wake
  'mr-wake:ROSEBUD': { kind: 'swarm', shape: 'petal', colors: [0xff5a8a, 0xd8203a, 0xffb0c8], n: 26, sfx: ['petal', 0.6, 1] },
  'mr-wake:NEON': { kind: 'warp', color: 0xff4fd8, sfx: ['laser', 0.4, 1.4] },
  'mr-wake:CREATURE FEATURE': { kind: 'bolt', color: 0xffffff, sfx: ['thunder', 0.6, 1] },
  'mr-wake:VAMPIRE': { kind: 'swarm', shape: 'bat', colors: [0x1a0a14, 0x5a0a1a, 0x2a1a2a], n: 20, pre: ['bats', 0.5, 1], sfx: ['curse', 0.4, 1.2] },
  'mr-wake:THE ARTIST': { kind: 'paint', colors: [0xff2a4a, 0xffd400, 0x2a8aff, 0x2ad060], color: 0xff2a4a, color2: 0xffd400, sfx: ['whoosh', 0.6, 1.3] },
  'mr-wake:PLAGUE DOCTOR': { kind: 'quarantine-lantern', color: 0x1a2a1e, color2: 0x5aff6a, sfx: ['curse', 0.4, 0.7] },
  'mr-wake:SAKURA': { kind: 'swarm', shape: 'petal', colors: [0xffb8d0, 0xffd8e8, 0xff8ab0], n: 26, sfx: ['petal', 0.6, 1.2] },
  'mr-wake:TIDEFATHER': { kind: 'portal', color: 0x0a2a4a, color2: 0x5ae8ff, sfx: ['geyser', 0.6, 0.7] },
  // Lacy
  'hero-knight:SAMURAI': { kind: 'slash', color: 0x1a1414, sfx: ['slash', 0.7, 0.9] },
  'hero-knight:AKATSUKI': { kind: 'swarm', shape: 'leaf', colors: [0xe8202a, 0x1a1414, 0xffffff], n: 20, sfx: ['smoke', 0.5, 1] },
  'hero-knight:16-BIT HERO': { kind: 'warp', color: 0x5aff8a, pre: ['menu', 0.6, 1.4], sfx: ['ding', 0.5, 1] },
  'hero-knight:OBSIDIAN': { kind: 'rise', color: 0xff5a1a, color2: 0x2a1a1a, shape: 'ember', sfx: ['rumble', 0.6, 0.9] },
  'hero-knight:WILDWOOD': { kind: 'swarm', shape: 'leaf', colors: [0x8aff6a, 0x3aa84a, 0xe8ff9a], n: 24, sfx: ['petal', 0.6, 0.8] },
  'hero-knight:CYBERBLADE': { kind: 'warp', color: 0x3affff, pre: ['glitch', 0.4, 1.2], sfx: ['laser', 0.4, 1.8] },
  'hero-knight:SERAPH': { kind: 'drop', color: 0xfff4c0, trail: 0xffffff, feathers: true, sfx: ['limitready', 0.5, 1.2] },
  'hero-knight:SOLID GOLD': { kind: 'swarm', shape: 'coin', colors: [0xf3c358, 0xffe48a, 0xc8962a], n: 18, sfx: ['ding', 0.6, 1.2] },
  // NU
  'nu:INFERNO': { kind: 'rise', color: 0xff5a1a, color2: 0xffd23a, shape: 'ember', sfx: ['flame', 0.6, 0.8] },
  'nu:BLOCK BOSS': { kind: 'drop', color: 0xffffff, trail: 0xf3c358, notes: true, sfx: ['bighit', 0.5, 1.1] },
  'nu:BONEZ': { kind: 'rise', color: 0x5aff5a, color2: 0xe8e8d8, shape: 'wisp', sfx: ['laugh', 0.4, 0.8] },
  'nu:HOMEROOM': { kind: 'swarm', shape: 'note', colors: [0xffffff, 0xf3c358, 0x5ad0ff], n: 16, sfx: ['ding', 0.5, 0.9] },
  'nu:SILENT FILM': { kind: 'iris', color: 0xf4efe0, sfx: ['menu', 0.5, 0.6] },
  'nu:GLAM': { kind: 'drop', color: 0xff4ab8, trail: 0xffd23a, notes: true, sfx: ['ding', 0.5, 1.4] },
  'nu:VAPORWAVE': { kind: 'warp', color: 0xff8ad8, sfx: ['glitch', 0.4, 1.6] },
  // AERO
  'aero:KOI': { kind: 'bubble', color: 0xff8a2a, sfx: ['glass', 0.5, 1.2] },
  'aero:FORECAST': { kind: 'bolt', color: 0xfff4a8, sfx: ['thunder', 0.5, 1.3] },
  'nu:FROSTED TIPS': { kind: 'drop', color: 0x8ad8ff, trail: 0xffffff, notes: true, sfx: ['dialup', 0.4, 1.2] },
  'aero:HOLO 2K': { kind: 'bubble', color: 0xff9ad8, sfx: ['glass', 0.5, 1.3] },
  'aero:MIDNIGHT': { kind: 'bubble', color: 0x7a96ff, sfx: ['glass', 0.5, 0.7] },
  'aero:SUNSET': { kind: 'bubble', color: 0xffb84a, sfx: ['glass', 0.5, 1] },
  'aero:SCORCHED EARTH': { kind: 'rise', color: 0xd8401a, color2: 0xffd23a, shape: 'ember', pre: ['rumble', 0.6, 0.8], sfx: ['flame', 0.7, 0.7] },   // he rises out of a pool of lava
  // WHAT ONCE WAS
  'what-once-was:FRUTIGER': { kind: 'bubble', color: 0x7ad8f0, sfx: ['glass', 0.5, 1.2] },
  'what-once-was:ROOT ACCESS': { kind: 'warp', color: 0x5aff6a, pre: ['glitch', 0.5, 1], sfx: ['laser', 0.3, 0.8] },
  'what-once-was:RONIN': { kind: 'slash', color: 0x1a1414, sfx: ['slash', 0.6, 1] },
  'what-once-was:DIAL-UP': { kind: 'warp', color: 0x5ad0ff, pre: ['dialup', 0.3, 1.2], sfx: ['buzz', 0.4, 1.2] },
  // ROSEMARY
  'last-seen:DEEP SEA': { kind: 'bubble', color: 0x2a6a8a, lure: true, sfx: ['geyser', 0.4, 0.6] },
  'last-seen:AFTER HOURS': { kind: 'flicker', color: 0xff4fd8, rave: true, sfx: ['laser', 0.4, 1] },
  'last-seen:GRAND OPENING': { kind: 'iris', color: 0xffd23a, sfx: ['ding', 0.5, 0.8] },
  'last-seen:LAKEBED': { kind: 'portal', color: 0x1a2a2a, color2: 0x5a8a7a, sfx: ['geyser', 0.4, 0.5] },
};

export class FighterIntros {
  constructor(m) {
    this.m = m; this.t = 0; this.done = false;
    this.g = m.add.graphics().setDepth(6); m.addWorld(this.g);        // effects in the world, over the fighters
    this.list = m.fighters.map((f, i) => {
      const sk = skinInfo(f.def.id, f.skin);
      const I = SKIN_INTROS[f.def.id + ':' + sk.name] || INTROS[f.def.id] || INTROS['soul-summoner'];
      const col = I.color === 'pal' ? (f.pal && f.pal.light) || f.fxColor : I.color;
      return { f, I, col, col2: I.color2 ?? (f.pal && f.pal.core) ?? 0xffffff, start: TIME.first + i * TIME.gap, x: f.x, y: f.y, parts: [], arrived: false, played: false };
    });
  }
  // 0 before it starts, 0..1 through it, >1 when over
  prog(e) { return (this.t - e.start) / (e.I.dur||TIME.dur); }

  step() {
    if (this.done) return;
    this.t++;
    for (const e of this.list) {
      const p = this.prog(e);
      if (p >= 0 && !e.played) { e.played = true; if (e.I.pre) sfx(...e.I.pre); }
      if (p >= TIME.arrive && !e.arrived) this.arrive(e);
      for (const q of e.parts) { q.x += q.vx; q.y += q.vy; q.vy += q.grav || 0; q.vx *= q.drag || 1; q.vy *= q.drag || 1; q.life--; }
      e.parts = e.parts.filter((q) => q.life > 0);
    }
    if (this.list.every((e) => this.prog(e) > 1.2 && !e.parts.length)) this.finish();
  }
  finish() {
    this.done = true; this.g.clear();
    for (const e of this.list) { this.show(e.f, 1, 0, 1); if (e.I.kind === 'pool') e.f.sprite.setCrop(); }
  }
  // the moment they're here: a flash, a burst, a sound
  arrive(e) {
    e.arrived = true;
    const { f, I } = e, R = Math.random;
    f.flash = 3;
    if (I.sfx) sfx(...I.sfx);
    const burst = (n, cols, sp = 3, shape = 'pixel', grav = 0.05) => { for (let i = 0; i < n; i++) { const a = R() * Math.PI * 2, v = sp * (0.4 + R()); e.parts.push({ shape, x: e.x, y: e.y - 26, vx: Math.cos(a) * v, vy: Math.sin(a) * v - 1, life: 26 + R() * 16, max: 40, color: cols[i % cols.length], grav, drag: 0.95 }); } };
    if (I.kind === 'drop') {
      this.m.shake(5, 6);
      for (let i = 0; i < 16; i++) { const s = i % 2 ? 1 : -1; e.parts.push({ shape: 'dust', x: e.x + s * (4 + R() * 10), y: e.y - 2, vx: s * (1.5 + R() * 3), vy: -R() * 1.2, life: 24 + R() * 10, max: 34, color: 0xd8d0c0, drag: 0.92 }); }
      e.ring = { t: 0, color: e.col };
      if (I.notes) burst(8, [e.col, 0xffffff], 2.5, 'note', -0.02);
      if (I.feathers) burst(14, [0xffffff, 0xfff4c0], 2.2, 'petal', 0.02);
    } else if (I.kind === 'bubble') { burst(16, [e.col, 0xffffff], 2.6, 'drop', 0.12); }
    else if (I.kind === 'starfall') { burst(14, [e.col2, 0xffffff], 2.8, 'star', 0.02); e.ring = { t: 0, color: e.col2 }; this.m.shake(4, 6); }
    else if (I.kind === 'boot') { burst(14, [e.col, e.col2, 0xffffff], 3, 'pixel', 0.02); this.m.shake(3, 5); }
    else if (I.kind === 'fold') burst(14, [0xffffff, 0xece8dc, e.col], 2.6, 'pixel', 0.06);
    else if (I.kind === 'swarm') burst(10, I.colors || [e.col], 2.4, I.shape, 0.03);
    else if (I.kind === 'paint') { burst(18, I.colors || [e.col, e.col2], 3, 'drop', 0.15); this.m.shake(3, 5); }
    else if (I.kind === 'n64') { burst(10, I.gem, 3.2, 'polygem', 0.06); burst(8, [0xffe848, 0xffffff], 2.2, 'polystar', 0.02); e.ring = { t: 0, color: e.col }; this.m.shake(3, 5); }
    else burst(12, [e.col, e.col2, 0xffffff], 2.4, I.shape || 'pixel', 0.03);
  }

  // show/hide the fighter and everything that's part of them: vis 0..1, dy = pixels lower than normal, sc = scale
  show(f, vis, dy, sc) {
    const objs = [f.sprite, f.fx, f.fxBack, f.tag, f.headImg, f.scrImg, f.faceImg, ...(f.ghosts || [])].filter(Boolean);
    for (const o of objs) { if (o.setAlpha) o.setAlpha(o === f.tag ? Math.min(1, vis) : vis); }
    if (dy) for (const o of [f.sprite, f.headImg, f.scrImg, f.faceImg]) if (o) o.y += dy;
    if (sc !== 1) f.sprite.setScale(f.sprite.scaleX * sc, f.sprite.scaleY * sc);
    if(f.azureCape)syncAzureCape(f.azureCape,f.sprite,this.t);
  }

  draw() {
    if (this.done) return;
    const g = this.g, R = Math.random; g.clear();
    for (const e of this.list) {
      const p = this.prog(e), { f, I } = e, A = TIME.arrive, x = e.x, y = e.y, c = e.col, c2 = e.col2;
      const pre = Math.max(0, Math.min(1, p / A)), post = Math.max(0, (p - A) / (1 - A));   // before / after the arrival, 0..1
      let vis = p < A ? 0 : 1, dy = 0, sc = 1;
      const premium=drawPremiumEntrance(g,e,p,this.t)||drawCostumeEntrance(g,e,p,this.t)||drawLostEntrance(g,e,p,this.t)||drawMuertosEntrance(g,e,p,this.t)||drawEncoreEntrance(g,e,p,this.t)||drawMythicEntrance(g,e,p,this.t);
      if(premium){vis=premium.vis;dy=premium.dy;sc=premium.sc;}
      else if (p > 0 && p <= 1.05) switch (I.kind) {
        case 'rise': {                                                     // a pillar of colour, they come up out of it
          const hgt = 100 * Math.min(1, pre * 1.4) * (p > A ? Math.max(0, 1 - post * 1.4) : 1), w = 26 + 6 * Math.sin(this.t * 0.4);
          for (let i = 0; i < 4; i++) { g.fillStyle(i % 2 ? c2 : c, 0.18 + i * 0.12); g.fillRect(x - w / 2 + i * 3, y - hgt, w - i * 6, hgt); }
          g.fillStyle(0xffffff, 0.5 * (p < A ? pre : 1 - post)); g.fillEllipse(x, y, 40 + pre * 10, 8);
          if (this.t % 2 === 0 && p < A + 0.1) e.parts.push({ shape: I.shape || 'wisp', x: x + (R() - 0.5) * 24, y: y - R() * 20, vx: (R() - 0.5) * 0.6, vy: -1.5 - R() * 2, life: 30, max: 30, color: R() < 0.6 ? c : c2 });
          if (p >= A) { vis = Math.min(1, post * 4); dy = Math.max(0, 30 * (1 - post * 3)); }
          break;
        }
        case 'drop': {                                                     // falls from the sky, slams down
          if (p < A) { vis = 1; dy = -380 * Math.pow(1 - pre, 2); for (let i = 1; i < 5; i++) { g.fillStyle(I.trail ?? c, 0.18 - i * 0.03); g.fillRect(x - 8, y + dy - 50 - i * 18, 16, 18); } if (pre > 0.6) { g.fillStyle(0x000000, 0.25 * pre); g.fillEllipse(x, y, 30 * pre, 5); } }
          else sc = 1 + Math.max(0, 0.18 * (1 - post * 5)) * (post < 0.1 ? -1 : 1);
          if (e.ring) { e.ring.t++; const r = e.ring.t * 5; g.lineStyle(3, e.ring.color, Math.max(0, 1 - e.ring.t / 16)); g.strokeEllipse(x, y, r * 2, r * 0.45); }
          break;
        }
        case 'swarm': {                                                    // things swirl in and gather into them
          const n = I.n || 18, cols = I.colors || [c];
          if (p < A) for (let i = 0; i < n; i++) {
            const a = i / n * Math.PI * 2 + pre * 5 + i, r = 150 * (1 - pre) + 6, px = x + Math.cos(a) * r, py = y - 26 + Math.sin(a) * r * 0.6;
            this.shape(g, I.shape, px, py, cols[i % cols.length], 1, this.t + i * 7);
          }
          if (p >= A) { vis = Math.min(1, post * 6); sc = 1 + Math.max(0, 0.25 * (1 - post * 4)); }
          break;
        }
        case 'portal': {                                                   // a ring opens on the ground, they come up through it
          const open = p < A ? pre : Math.max(0, 1 - post * 1.6), w = 70 * open;
          g.fillStyle(c, 0.9); g.fillEllipse(x, y, w, w * 0.28); g.lineStyle(2, c2, 1); g.strokeEllipse(x, y, w, w * 0.28);
          for (let i = 1; i < 3; i++) { g.lineStyle(1, c2, 0.5 / i); g.strokeEllipse(x, y, w + i * 10 * ((this.t >> 2) % 3), (w + i * 10) * 0.28); }
          if (p >= A) { vis = Math.min(1, post * 5); dy = Math.max(0, 50 * (1 - post * 2.5)); }
          break;
        }
        case 'n64': {                                                      // a big smooth-shaded crystal spins down out of the sky with stars round it, shatters, and there she is
          const ease = (v) => v * v * (3 - 2 * v), gy = y - 40 - 220 * Math.pow(1 - ease(Math.min(1, pre * 1.25)), 2);
          if (p < A) {
            g.fillStyle(c, 0.12 + 0.06 * Math.sin(this.t * 0.3)); g.fillCircle(x, gy, 28); g.fillStyle(0xffffff, 0.1); g.fillCircle(x, gy, 16);
            n64Gem(g, x, gy, 15 + 3 * pre, this.t * 0.12, I.gem || [c, c2]);
            for (let i = 0; i < 5; i++) { const q = this.t * 0.07 + i * 1.2566, sx = x + Math.cos(q) * 30, sy = gy + Math.sin(q) * 10; n64Star(g, sx, sy, 4.5, this.t * 0.15 + i, i % 2 ? 0xffe848 : 0xffffff, 0.9); }
            g.fillStyle(0x000000, 0.25 * pre); g.fillEllipse(x, y, 10 + 30 * pre, 5);
          } else {
            vis = 1; sc = 1 + 0.22 * Math.sin(Math.min(1, post * 3) * Math.PI) * Math.max(0, 1 - post * 3);   // a little bounce as she pops out
            if (e.ring) { e.ring.t++; for (let i = 0; i < 8; i++) { const q = i * 0.785 + e.ring.t * 0.03, r = 10 + e.ring.t * 3.2; if (e.ring.t < 26) n64Star(g, x + Math.cos(q) * r, y - 26 + Math.sin(q) * r * 0.55, 4, this.t * 0.2 + i, i % 2 ? c : 0xffe848, Math.max(0, 1 - e.ring.t / 26)); } }
          }
          break;
        }
        case 'starfall': {                                                 // LUMEN: a falling star streaks down onto the spot, then a constellation draws itself round her
          if (p < A) {
            const k = Math.pow(pre, 1.6), hx = x + 280 * (1 - k), hy = y - 30 - 320 * (1 - k);
            for (let i = 8; i >= 0; i--) { const tx = hx + i * 14, ty = hy - i * 16, r = 1 + (8 - i) * 0.6; g.fillStyle(i < 2 ? 0xffffff : i < 5 ? c2 : c, 0.2 + (8 - i) * 0.08); g.fillCircle(tx, ty, r); }
            g.fillStyle(c, 0.3); g.fillCircle(hx, hy, 10); g.fillStyle(0xffffff, 1); g.fillRect(hx - 4, hy, 9, 1); g.fillRect(hx, hy - 4, 1, 9);
            g.fillStyle(0x000000, 0.2 * pre); g.fillEllipse(x, y, 30 * pre, 5);
          } else {
            vis = Math.min(1, post * 5);
            const pts = [[-34, -70], [-20, -92], [6, -84], [30, -96], [40, -64], [24, -40]], q = Math.min(1, post * 2.2), fade = Math.max(0, 1 - Math.max(0, post - 0.5) * 2);
            for (let i = 1; i < pts.length; i++) { const u = Math.max(0, Math.min(1, q * (pts.length - 1) - (i - 1))); if (u <= 0) break; const [ax, ay] = pts[i - 1], [bx, by] = pts[i]; g.lineStyle(1, c2, fade); g.lineBetween(x + ax, y + ay, x + ax + (bx - ax) * u, y + ay + (by - ay) * u); }
            g.lineStyle(0); for (const [px, py] of pts) { g.fillStyle(0xffffff, fade); g.fillRect(x + px - 1, y + py, 3, 1); g.fillRect(x + px, y + py - 1, 1, 3); }
          }
          if (e.ring) { e.ring.t++; const r = e.ring.t * 5; g.lineStyle(2, c2, Math.max(0, 1 - e.ring.t / 16)); g.strokeEllipse(x, y, r * 2, r * 0.45); g.lineStyle(0); }
          break;
        }
        case 'boot': {                                                     // VANTA: a cut of light down the spot, a neon wireframe of him scans in line by line, then he's solid
          const top = y - 60;
          if (p < A) {
            const k = pre, cut = Math.min(1, k * 3);
            g.fillStyle(c, 0.25 * cut); g.fillRect(x - 1, y - 380 * cut, 2, 380 * cut); g.fillStyle(0xffffff, cut); g.fillRect(x, y - 380 * cut, 1, 380 * cut);
            if (k > 0.3) { const s = Math.min(1, (k - 0.3) / 0.7), sy = y - 60 * s;
              for (let yy = y; yy > sy; yy -= 3) { const w = 10 + 6 * Math.sin((yy - top) * 0.2); g.fillStyle((yy / 3) % 2 ? c : c2, 0.5); g.fillRect(x - w, yy, w * 2, 1); }
              g.fillStyle(0xffffff, 1); g.fillRect(x - 18, sy, 36, 1); g.fillStyle(c2, 0.6); g.fillRect(x - 22, sy - 1, 44, 1); }
            g.lineStyle(1, c, 0.6); g.strokeEllipse(x, y, 30 + 20 * k, 6); g.lineStyle(0);
          } else { vis = Math.min(1, post * 5); if (post < 0.4 && this.t % 2) { g.fillStyle(c2, 0.5); g.fillRect(x - 14, y - 40 + ((this.t * 7) % 30), 28, 2); } }
          break;
        }
        case 'fold': {                                                     // KAMI: a sheet of paper drifts down, then folds itself up into him
          if (p < A) {
            const k = Math.min(1, pre * 1.3), cy = y - 30 - 240 * Math.pow(1 - k, 2) + Math.sin(pre * 14) * 6 * (1 - k), sw = Math.sin(pre * 9) * 10 * (1 - k);
            const fold = Math.max(0, (pre - 0.7) / 0.3), h = 30 * (1 - fold * 0.75), cx = x + sw;
            g.fillStyle(0x1a1418, 1); g.fillTriangle(cx - h - 1, cy, cx, cy - h - 1, cx + h + 1, cy); g.fillTriangle(cx - h - 1, cy, cx, cy + h + 1, cx + h + 1, cy);
            g.fillStyle(0xffffff, 1); g.fillTriangle(cx - h, cy, cx, cy - h, cx + h * (1 - fold), cy); g.fillStyle(0xece8dc, 1); g.fillTriangle(cx - h * (1 - fold), cy, cx, cy + h, cx + h, cy);
            g.lineStyle(1, 0xc4bcaa, 1); g.lineBetween(cx - h, cy, cx + h, cy); g.lineBetween(cx, cy - h, cx, cy + h); g.lineStyle(0);
            g.fillStyle(c, 1); g.fillRect(cx + 4, cy - 8, 4, 4);
          } else { vis = Math.min(1, post * 6); sc = 1 + Math.max(0, 0.2 * (1 - post * 5)); }
          break;
        }
        case 'glass': {                                                    // VITRAIL: glass shards spiral in from all round and lock into him; a flash of the rose
          const cols = [0xe0283e, 0x2a66e0, 0x26b45a, 0xf2b42a, 0x9a48e8, c];
          if (p < A) {
            for (let i = 0; i < 18; i++) {
              const a0 = i * 2.4, k = Math.min(1, pre * 1.15 + (i % 5) * 0.02), r = 140 * Math.pow(1 - k, 1.6), a = a0 + (1 - k) * 3;
              const sx = x + Math.cos(a) * r, sy = y - 30 + Math.sin(a) * r * 0.7, sz = 3 + (i % 3);
              g.fillStyle(0x0c0a12, 1); g.fillTriangle(sx, sy - sz - 1, sx + sz + 1, sy + sz, sx - sz - 1, sy + sz);
              g.fillStyle(cols[i % cols.length], 1); g.fillTriangle(sx, sy - sz + 1, sx + sz - 1, sy + sz - 1, sx - sz + 1, sy + sz - 1);
            }
            vis = pre > 0.85 ? (pre - 0.85) / 0.15 : 0;
          } else {
            vis = 1;
            if (post < 0.3) { const k = 1 - post / 0.3; g.lineStyle(2, I.color2 || 0xffffff, k); g.strokeCircle(x, y - 64, 10 + 30 * (1 - k)); g.fillStyle(0xffffff, 0.5 * k); g.fillCircle(x, y - 64, 8 * k); g.lineStyle(0); }
          }
          break;
        }
        case 'warp': {                                                     // a scan line sweeps; they flicker and glitch in
          const sy = y - 70 + pre * 70;
          if (p < A) { g.fillStyle(c, 0.8); g.fillRect(x - 24, sy, 48, 2); g.fillStyle(c, 0.15); g.fillRect(x - 24, sy, 48, y - sy); for (let i = 0; i < 6; i++) { g.fillStyle(c, R()); g.fillRect(x - 22 + R() * 44, sy + R() * (y - sy), 3, 3); } vis = pre > 0.4 && R() < pre * 0.5 ? 0.6 : 0; }
          else { vis = post < 0.25 ? (R() < 0.7 ? 1 : 0.3) : 1; if (post < 0.25) dy = 0, f.sprite.x += Math.round((R() - 0.5) * 6); }
          break;
        }
        case 'bubble': {                                                   // a bubble floats down with them inside, then pops
          const by = y - 30 - 160 * Math.pow(1 - pre, 2);
          if (p < A) { vis = 0.85; dy = by - (y - 30); g.fillStyle(c, 0.18); g.fillCircle(x, by, 34); g.lineStyle(2, 0xffffff, 0.8); g.strokeCircle(x, by, 34); g.lineStyle(2, c, 0.7); g.strokeCircle(x, by, 32); g.fillStyle(0xffffff, 0.8); g.fillEllipse(x - 14, by - 16, 10, 5); if (I.lure) { g.fillStyle(0xfff4a8, 0.6 + 0.4 * Math.sin(this.t * 0.3)); g.fillCircle(x + 20, by - 40, 4); g.lineStyle(1, 0x2a4a5a, 1); g.lineBetween(x + 6, by - 30, x + 20, by - 40); } }
          break;
        }
        case 'pool': {                                                     // a pool spreads on the floor, bubbling; they crawl up out of it
          const P = I.pool, ease = (v) => v * v * (3 - 2 * v), open = p < A ? ease(pre) : Math.max(0, 1 - Math.max(0, post - 0.6) * 2.5), w = 84 * open;
          if (P.glow) { for (let i = 0; i < 4; i++) { g.fillStyle(P.glow, 0.08); g.fillEllipse(x, y - 4, w * (1.4 + i * 0.3), w * (0.5 + i * 0.12)); } g.fillStyle(P.glow, 0.12); g.fillRect(x - w * 0.4, y - 90 * open, w * 0.8, 90 * open); }
          g.fillStyle(P.deep, 1); g.fillEllipse(x, y + 1, w, w * 0.24);
          g.fillStyle(P.mid, 0.9); g.fillEllipse(x + Math.sin(this.t * 0.07) * 4, y + 1, w * 0.62, w * 0.13);
          g.lineStyle(1, P.rim, 0.9); g.strokeEllipse(x, y + 1, w, w * 0.24);
          g.fillStyle(P.sheen, 0.7); g.fillRect(x - w * 0.22 + Math.sin(this.t * 0.05) * 6, y - 1, w * 0.12, 1);
          if (open > 0.2 && this.t % 3 === 0) {                              // bubbles (sludge) / spitting sparks (lava)
            const bx = x + (R() - 0.5) * w * 0.7;
            if (I.lava) e.parts.push({ shape: 'ember', x: bx, y: y, vx: (R() - 0.5) * 1.2, vy: -2 - R() * 3, life: 26, max: 26, color: R() < 0.5 ? P.mid : P.rim, grav: 0.08 });
            else e.parts.push({ shape: 'bubble', x: bx, y: y - 1, vx: 0, vy: -0.2, life: 10, max: 10, color: P.rim });
          }
          if (p < A && pre > 0.45) for (let i = 0; i < 3; i++) {             // strands reaching up out of it before she comes
            const sx = x + (i - 1) * 16, h = (pre - 0.45) * 60 * (0.6 + 0.4 * Math.sin(this.t * 0.2 + i));
            g.lineStyle(2, P.deep, 1); g.beginPath(); g.moveTo(sx, y); for (let k = 1; k <= 5; k++) g.lineTo(sx + Math.sin(this.t * 0.15 + k + i) * 3, y - h * k / 5); g.strokePath();
          }
          if (p >= A) {
            const up = ease(Math.min(1, post / 0.75));
            vis = 1; dy = 66 * (1 - up); e.crop = dy;
            if (post < 0.85 && this.t % 2 === 0) e.parts.push({ shape: 'drop', x: x + (R() - 0.5) * 20, y: y - (60 - dy) * R(), vx: 0, vy: 0.5, life: 18, max: 18, color: I.lava ? (R() < 0.5 ? P.mid : P.rim) : P.deep, grav: 0.25 });   // dripping off her
            if (post < 0.6 && this.t % 14 === 0) this.m.shake(2, 4);
          }
          break;
        }
        case 'wave': {                                                     // a wave rolls in across the stage, curls over the spot and crashes; they're standing in its spray
          const dir = x < 0 ? -1 : 1, wx = x - dir * (260 - pre * 260), hh = 70 * Math.sin(Math.min(1, pre) * Math.PI * 0.9) + 10;
          if (p < A) {
            for (let i = 0; i < 4; i++) { g.fillStyle([0x0a6a98, 0x109aa8, 0x2ad0d0, 0x8af4ec][i], 0.85); g.fillEllipse(wx - dir * i * 6, y - hh / 2 + i * 4, 120 - i * 14, hh - i * 8); }
            g.fillStyle(0xffffff, 0.9); for (let i = 0; i < 7; i++) g.fillCircle(wx + dir * (40 - i * 8) + Math.sin(this.t * 0.5 + i) * 3, y - hh + 4 + i * 2, 5 - i * 0.5);   // the white curl of foam on its lip
            if (this.t % 2 === 0) e.parts.push({ shape: 'drop', x: wx + (R() - 0.5) * 60, y: y - hh * R(), vx: dir * (1 + R() * 2), vy: -1 - R() * 2, life: 18, max: 18, color: R() < 0.5 ? 0xffffff : 0x8af4ec, grav: 0.15 });
          } else {
            if (post < 0.05) for (let i = 0; i < 26; i++) e.parts.push({ shape: 'drop', x: x + (R() - 0.5) * 40, y: y - 10, vx: (R() - 0.5) * 7, vy: -2 - R() * 5, life: 30, max: 30, color: R() < 0.5 ? 0xffffff : 0x8af4ec, grav: 0.22 });   // the crash
            g.fillStyle(0x8af4ec, 0.5 * Math.max(0, 1 - post * 1.5)); g.fillEllipse(x, y, 110 * (1 + post), 10);
            g.fillStyle(0xffffff, 0.6 * Math.max(0, 1 - post * 2)); g.fillEllipse(x, y, 70 * (1 + post), 5);
            vis = Math.min(1, post * 5);
          }
          break;
        }
        case 'flicker': {                                                  // the lights won't stay on; they're there in the flashes
          const on = p >= A ? (post > 0.3 || (this.t >> 1) % 3 !== 0) : (R() < pre * 0.35);
          const dark = p < A ? 0.55 : 0.55 * Math.max(0, 1 - post * 2);
          for (let i = 0; i < 12; i++) { g.fillStyle(0x000000, dark * 0.1); g.fillCircle(x, y - 30, 26 + i * 4); }   // soft-edged gloom
          if (on) { g.fillStyle(c, 0.22); g.fillTriangle(x, y - 120, x - 34, y, x + 34, y); g.fillStyle(c, 0.12); g.fillEllipse(x, y, 70, 10); }
          if (I.rave && on) for (let i = 0; i < 3; i++) { g.fillStyle([0xff4fd8, 0x5ad0ff, 0x7aff8a][(i + (this.t >> 3)) % 3], 0.25); g.fillTriangle(x + (i - 1) * 60, y - 140, x - 20 + (i - 1) * 10, y, x + 20 + (i - 1) * 10, y); }
          vis = on ? 1 : 0;
          break;
        }
        case 'bolt': {                                                     // lightning hits the spot
          if (p < A && pre > 0.75) { g.lineStyle(3, c, 1); let bx = x, byy = y - 300; for (let i = 0; i < 9; i++) { const nx = x + (R() - 0.5) * 30 * (1 - i / 9), ny = byy + 300 / 9; g.lineBetween(bx, byy, nx, ny); bx = nx; byy = ny; } }
          if (p >= A && post < 0.2) { g.fillStyle(c, 0.6 * (1 - post * 5)); g.fillRect(x - 400, y - 400, 800, 500); }
          if (p >= A) { g.fillStyle(0x000000, 0.4 * Math.max(0, 1 - post * 2)); g.fillEllipse(x, y, 40, 6); }
          break;
        }
        case 'paint': {                                                    // THE ARTIST: brush strokes of colour paint them in, one after another, then drip and fade
          const cols = I.colors || [c, c2], n = cols.length;
          for (let i = 0; i < n; i++) {
            const k = Math.max(0, Math.min(1, (pre - i / (n + 1)) * (n + 1))), fade = p >= A ? Math.max(0, 1 - post * 1.3) : 1;
            if (k <= 0) continue;
            const y0 = y - 66 + i * 14, x0 = x - 34 + (i % 2) * 6;
            g.fillStyle(cols[i], 0.85 * fade); g.fillRoundedRect(x0, y0, 68 * k, 13, 6);
            for (let q = 0; q < 4; q++) g.fillCircle(x0 + 68 * k * (q + 0.5) / 4, y0 + 13 + ((q * 7 + i * 3) % 6) * (p >= A ? 1 + post * 4 : 1), 2);   // drips
          }
          if (p >= A) vis = Math.min(1, post * 3);
          break;
        }
        case 'iris': {                                                     // an old-film iris opening on them
          const r = p < A ? 0 : Math.min(60, post * 140);
          if (p >= A - 0.15) { g.fillStyle(c, 0.25 * Math.max(0, 1 - post)); g.fillCircle(x, y - 30, r + 4); g.lineStyle(4, 0x1a1414, Math.max(0, 1 - post)); g.strokeCircle(x, y - 30, r + 6); }
          if (p >= A) vis = Math.min(1, post * 3);
          break;
        }
        case 'slash': {                                                    // two brush strokes cross the spot
          if (p > A - 0.25) {
            const k = Math.min(1, (p - (A - 0.25)) / 0.12), fade = p >= A ? Math.max(0, 1 - post * 1.6) : 1;
            for (const [s, ofs] of [[1, 0], [-1, 6]]) { g.lineStyle(5, c, 0.9 * fade); g.lineBetween(x - 50 * s, y - 70 + ofs, x - 50 * s + 100 * s * k, y - 70 + ofs + 60 * k); g.lineStyle(2, 0xe8202a, 0.6 * fade); g.lineBetween(x - 46 * s, y - 66 + ofs, x - 46 * s + 92 * s * k, y - 66 + ofs + 55 * k); }
          }
          if (p >= A) vis = Math.min(1, post * 6);
          break;
        }
      }
      if (p <= 0) vis = 0;
      if (p > 1.05) { vis = 1; dy = 0; sc = 1; }
      this.show(f, vis, dy, sc);
      if (I.kind === 'pool') {                                            // (the part of them still under the surface isn't drawn)
        const fr = f.sprite.frame;
        if (p >= A && p <= 1.05 && e.crop > 0) f.sprite.setCrop(0, 0, fr.width, Math.max(0, fr.height * (f.def.originY ?? 1) - e.crop / Math.abs(f.sprite.scaleY)));
        else f.sprite.setCrop();
      }
      // the arrival flash and the burst bits
      if (p >= A && post < 0.12) { g.fillStyle(0xffffff, 0.7 * (1 - post / 0.12)); g.fillCircle(x, y - 28, 30 + post * 120); }
      for (const q of e.parts) this.shape(g, q.shape, q.x, q.y, q.color, Math.min(1, q.life / ((q.max || 30) * 0.5)), this.t + q.x);
    }
  }

  // one little thing: a soul wisp, a bat, a petal, a note...
  shape(g, s, x, y, col, a, t) {
    g.fillStyle(col, a);
    switch (s) {
      case 'wisp': case 'ember': g.fillCircle(x, y, s === 'ember' ? 2 : 3); g.fillStyle(0xffffff, a * 0.6); g.fillRect(x - 1, y - 1, 1, 1); break;
      case 'bat': { const fl = (t >> 2) % 2; g.fillTriangle(x - 7, y - (fl ? 3 : -1), x, y, x - 2, y + 2); g.fillTriangle(x + 7, y - (fl ? 3 : -1), x, y, x + 2, y + 2); g.fillRect(x - 1, y - 1, 3, 3); break; }
      case 'petal': case 'leaf': g.fillEllipse(x, y, s === 'leaf' ? 6 : 5, 3); break;
      case 'note': g.fillCircle(x, y + 2, 2); g.fillRect(x + 1, y - 5, 1, 7); g.fillRect(x + 1, y - 5, 3, 1); break;
      case 'star': g.fillRect(x - 3, y, 7, 1); g.fillRect(x, y - 3, 1, 7); break;
      case 'coin': { const w = 3 + 2 * Math.abs(Math.cos(t * 0.2)); g.fillEllipse(x, y, w, 6); break; }
      case 'ring': g.lineStyle(1, col, a); g.strokeCircle(x, y, 3); break;
      case 'bubble': g.lineStyle(1, col, a); g.strokeCircle(x, y, 3); break;
      case 'drop': g.fillCircle(x, y, 2); break;
      case 'polygem': n64Gem(g, x, y, 3.5, t * 0.2, [col, shadeCol(col, 0.75), 0xffffff], a); break;
      case 'polystar': n64Star(g, x, y, 4, t * 0.2, col, a); break;
      case 'dust': g.fillStyle(col, a * 0.7); g.fillCircle(x, y, 3); break;
      default: g.fillRect(x - 1, y - 1, 3, 3);
    }
  }
  cleanup() { this.g.destroy(); }
}


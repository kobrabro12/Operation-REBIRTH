import {YOUNG_LINK_EYES} from './youngLinkEyes.js';
import {copyPackedFrames,expandPackedTexture} from '../mobileTextures.js';
import { PREMIUM_ANIMS } from './premiumAnimsData.js';
import { SKIN_UPGRADES } from './skinUpgradeData.js';
import { MASTER_SWORD_PATCHES } from './masterSwordPatches.js';
// Colour variations (alternate costumes). Each fighter's sprite uses a small palette, so a skin is a set of
// rules that recolour whole colour groups (armour trim, cape, flame, eyes...) by moving their hue,
// saturation and brightness together. The shading inside each group survives, so it still looks hand-made.
// Recoloured sprite sheets are built once, the first time a skin is shown, and cached as textures.

// colour groups, in HSV (h 0..360, s and v 0..1). The first group a colour falls in wins.
const SS = {
  eyes: { h: [318, 332], center: 324 },
  flame: { h: [200, 215], s: [0.3, 1], center: 207 },
  gold: { h: [20, 46], s: [0.45, 1], center: 37 },
  cape: { h: [262, 298], center: 280 },
  armor: { h: [0, 40], s: [0, 0.3], v: [0.15, 1], center: 25 },
};
const MW = {
  robe: { h: [325, 350], s: [0.4, 1], center: 334 },
  magic: { h: [255, 285], s: [0.25, 1], v: [0.4, 1], center: 268 },
  cloth: { h: [255, 300], s: [0.15, 0.6], v: [0.15, 0.4], center: 268 },
  wood: { h: [15, 40], s: [0.4, 1], center: 27 },
  staff: { s: [0, 0.12], v: [0.12, 0.4], center: 0 },     // the grey staff (and his boots)
};

// dark -> light polished gold
const GOLD_RAMP = [0x2a1804, 0x4a2c08, 0x6e440e, 0x965f16, 0xbb7f1f, 0xd9a32e, 0xedc04c, 0xf8d878, 0xfff0b8];

// ---- milestone costume ramps
const ABYSS_RAMP = [0x02060c, 0x041222, 0x072238, 0x0c3452, 0x13496c, 0x1c6288];
const RADIANT_RAMP = [0x5a3a10, 0x8a5e1c, 0xb8862b, 0xdcae4a, 0xf3cf74, 0xffe7a8, 0xfff6dc, 0xffffff];
const PUMPKIN_RAMP = [0x2a0e04, 0x5a2006, 0x8e3608, 0xc4520c, 0xe8701a, 0xffa040];
const KING_CAPE_RAMP = [0x050307, 0x0d0910, 0x17101a, 0x241826, 0x342234];

const NUG = {
  acid: { h: [65, 105], s: [0.35, 1], v: [0.3, 1], center: 84 },
  hair: { h: [38, 62], s: [0.06, 0.5], v: [0.6, 1], center: 48 },
  cloth: { h: [230, 300], s: [0.05, 0.35], v: [0.1, 0.4], center: 258 },
};
// WHAT ONCE WAS (test fighter): its wallpaper skin (the screen's warning sign is too saturated to count)
const WOWG = {
  skin: { h: [36, 62], s: [0.2, 0.72], v: [0.25, 1], center: 48 },
};
const AEG = {
  aqua: { h: [180, 215], s: [0.3, 1], v: [0.3, 1], center: 196 },
  lime: { h: [75, 110], s: [0.3, 1], center: 92 },
  fish: { h: [10, 40], s: [0.5, 1], v: [0.5, 1], center: 24 },
};
// LAST SEEN (test fighter): her raincoat and her hair (SEEN's rags are the same coat)
const LSG = {
  coat: { h: [35, 62], s: [0.3, 1], v: [0.2, 1], center: 44 },
  hair: { h: [10, 30], s: [0.45, 1], v: [0.25, 0.9], center: 20 },
};
const HK = {
  sash: { h: [0, 15], s: [0.4, 1], center: 0 },
  suit: { h: [185, 215], s: [0.12, 0.6], center: 197 },
  white: { s: [0, 0.06], v: [0.85, 1], center: 0 },
  steel: { s: [0, 0.1], center: 0 },
};

// rule fields: to = target hue for the group's centre (the whole ramp moves with it), hue = set an exact hue (for greys),
// sat / val = multipliers, satAdd = added saturation (for tinting greys)
export const SKINS = {
  'soul-summoner': [
    { name: 'SOULFIRE', swatch: 0x076cc2 },
    { name: 'EMBER', swatch: 0xe0502a, fx: 0xf08040, groups: SS, rules: { cape: { to: 355, sat: 1.7, val: 1.1 }, flame: { to: 18 }, eyes: { to: 50 } } },
    { name: 'FROST', swatch: 0x9ad8f0, fx: 0x9ad8f0, groups: SS, rules: { gold: { sat: 0.12, val: 1.05 }, armor: { to: 210, satAdd: 0.18 }, cape: { to: 195, sat: 1.4 }, flame: { to: 186 }, eyes: { to: 190 } } },
    { name: 'PLAGUE', swatch: 0x4caf50, fx: 0x7ccf6a, groups: SS, rules: { gold: { to: 26, sat: 0.8, val: 0.82 }, cape: { to: 125, sat: 1.3 }, flame: { to: 110 }, eyes: { to: 80 } } },
    { name: 'SHADOW', swatch: 0x6d26bd, fx: 0xb07ad0, groups: SS, rules: { armor: { val: 0.6 }, gold: { to: 282, sat: 0.9 }, cape: { sat: 0.25, val: 0.7 }, flame: { to: 272 }, eyes: { to: 0, sat: 0, val: 1.1 } } },
    { name: 'ROYAL', swatch: 0x2b4fd8, fx: 0xf3c358, groups: SS, rules: { cape: { to: 228, sat: 1.9, val: 1.15 }, flame: { to: 45, sat: 0.9 }, eyes: { to: 205 } } },
    // pure black and white like an old monochrome handheld, with a white outline so he reads on any
    // stage; he raises his own 1-bit ghosts instead of flaming skulls (tools/sprites/onebit_minion.py)
    { name: '1-BIT', swatch: 0xf4f4f0, fx: 0xf4f4f0, groups: { all: { center: 0 } }, rules: { all: { ramp: [0x0e0e10, 0xf4f4f0], lo: 0.2, hi: 0.5 } }, outline: 0xf4f4f0, minion: 'soul_minion_1bit', style: 'onebit',
      pal: { outline: 0xf4f4f0, deep: 0x0e0e10, mid: 0xf4f4f0, light: 0x2a2a2e, core: 0xf4f4f0, shade: 0x0e0e10, void: 0x050506 } },
    // a carved-pumpkin knight: orange cape, a candle-yellow flame, eyes like cut-out holes; his hits scatter bats
    { name: "JACK-O'-LANTERN", swatch: 0xf07a1a, fx: 0xffb02a, groups: SS, rules: { cape: { ramp: PUMPKIN_RAMP, lo: 0.08, hi: 0.55 }, flame: { to: 44, sat: 1.1, val: 1.2 }, gold: { to: 28, sat: 1.15, val: 1.05 }, eyes: { to: 50, val: 1.2 }, armor: { sat: 0.4, val: 0.55 } },
      vfx: { hit: { shape: 'bat', colors: [0x16101c, 0x2a1a30, 0xffb02a], n: 6, sparks: [0xffb02a, 0xf07a1a] }, minion: { flame: { to: 40, sat: 1.1 }, eyes: { to: 48 } } } },
    // HIGH NOON: an outlaw out of an old spaghetti western - a dust-brown duster for a cape, brass trim, and a soul
    // flame burning lantern-amber. Hits kick up desert dust. (Outro: a high-noon duel, winSkins.js)
    { name: 'HIGH NOON', swatch: 0x9a6a3a, fx: 0xffb84a, groups: SS, rules: { cape: { to: 26, sat: 0.75, val: 0.85 }, flame: { to: 38, sat: 1.1, val: 1.15 }, gold: { to: 34, sat: 0.9, val: 0.95 }, eyes: { to: 40 }, armor: { to: 30, satAdd: 0.16, val: 0.9 } },
      vfx: { hit: { shape: 'dust', colors: [0xd8b47a, 0x9a6a3a, 0xfff0c8], n: 9 }, minion: { flame: { to: 38, sat: 1.1 }, eyes: { to: 40 } } } },
    // ---- SHOP costumes (Trinkets > SHOP > COSTUMES): locked until bought (`shop`: the shop item's id)
    // ECLIPSE: armour gone black as a dead sun, the flame burning white-gold like a corona; his hits throw stars
    { name: 'ECLIPSE', sheetSet: 'eclipse', shop: 'cos-eclipse', swatch: 0x14101a, fx: 0xffe08a, groups: SS, rules: { armor: { sat: 0.2, val: 0.32 }, cape: { sat: 0.15, val: 0.35 }, gold: { to: 44, sat: 1.1, val: 1.25 }, flame: { to: 46, sat: 0.35, val: 1.35 }, eyes: { to: 48, sat: 0.3, val: 1.3 } },
      outline: 0x6a4a10,
      vfx: { hit: { shape: 'star', colors: [0xffe08a, 0xffffff, 0xf3c358], n: 9, ring: 0xffe08a, glint: true }, aura: { motes: { colors: [0xffe08a, 0xffffff], rate: 6 } }, minion: { flame: { to: 46, sat: 0.35, val: 1.3 }, eyes: { to: 48 } } } },
    // AURORA: northern lights - a deep teal cape, a flame that burns magenta, silver trim; wisps of light trail him
    { name: 'AURORA', sheetSet: 'aurora', shop: 'cos-aurora', swatch: 0x1ad0b0, fx: 0xff6ad8, groups: SS, rules: { cape: { to: 172, sat: 1.4, val: 0.9 }, flame: { to: 312, sat: 1.1, val: 1.15 }, gold: { sat: 0.12, val: 1.2 }, eyes: { to: 160, val: 1.2 }, armor: { to: 200, satAdd: 0.12, val: 0.8 } },
      vfx: { hit: { shape: 'wisp', colors: [0x5affd8, 0xff6ad8, 0xffffff], n: 7, ring: 0x5affd8 }, aura: { orbit: { n: 3, colors: [0x5affd8, 0xff6ad8], r: 24 } }, minion: { flame: { to: 312, sat: 1.1 }, eyes: { to: 160 } } } },
    // CELESTIAL: the night sky - a cape full of stars and a violet nebula, silver armour, a moonlight flame, a crescent moon
    // rising behind his silver crown; hits scatter stars and two little moons orbit him
    { name: 'CELESTIAL', sheetSet: 'celestial', shop: 'cos-celestial', swatch: 0x162458, fx: 0xb4d2ff, groups: SS, rules: { armor: { to: 222, sat: 0.25, val: 1.35 }, gold: { to: 210, sat: 0.35, val: 1.3 }, flame: { to: 196, sat: 0.55, val: 1.3 }, eyes: { to: 188, sat: 0.9, val: 1.3 }, cape: { to: 230, sat: 0.8, val: 0.5 } },
      vfx: { hit: { shape: 'star', colors: [0xb4d2ff, 0xffffff, 0xb07ae0], n: 9, ring: 0xb4d2ff, glint: true }, aura: { orbit: { n: 2, colors: [0xfff4c8, 0xb4d2ff], r: 22 } }, minion: { flame: { to: 196, sat: 0.55 }, eyes: { to: 188 } } } },
    // OLIVE DRAB (hidden: only on the shelf after the shopkeeper's code RIPHOOD): a WW2-era infantry look - a steel
    // helmet with netting, olive armour, a khaki greatcoat for a cape, brass trim, a flare-amber flame. No insignia.
    { name: 'OLIVE DRAB', sheetSet: 'olive', shop: 'cos-olive', swatch: 0x4a5424, fx: 0xffb84a, groups: SS, rules: { armor: { hue: 70, satAdd: 0.2, val: 0.85 }, cape: { to: 42, sat: 0.95, val: 1.75 }, gold: { to: 40, sat: 0.55, val: 0.9 }, flame: { to: 32, sat: 1.0, val: 1.2 }, eyes: { to: 18, sat: 1.0, val: 1.2 } },
      vfx: { hit: { shape: 'dust', colors: [0xc8b478, 0x6a6a3a, 0xffb84a], n: 9, ring: 0xffd88a }, minion: { flame: { to: 32, sat: 1.0 }, eyes: { to: 18 } } } },
    // ---- MILESTONES: "The Hollow Crown". A gravekeeper hears the dead whisper, binds them, becomes
    // a lich, and finally takes the throne of every soul he has ever raised.
    { name: 'GRAVEKEEPER', milestone: 1, swatch: 0x6f7d4a, fx: 0x9bbf6a,
      lore: 'A lowly gravekeeper hears the dead whisper his name.',
      groups: SS, rules: { cape: { to: 70, sat: 0.55, val: 0.72 }, flame: { to: 100, sat: 0.75 }, gold: { sat: 0.45, val: 0.75 }, eyes: { to: 95 }, armor: { val: 0.9 } },
      vfx: { hit: { shape: 'dust', colors: [0x9bbf6a, 0x6f7d4a, 0xc9c4a0], n: 8 }, minion: { flame: { to: 100, sat: 0.75 }, eyes: { to: 95 } } } },
    { name: 'WRAITHBINDER', milestone: 2, swatch: 0x1f8f8a, fx: 0x5ff0d6,
      lore: 'He learns to bind them. Two loyal wraiths never leave his side.',
      groups: SS, rules: { cape: { to: 182, sat: 0.8, val: 0.55 }, flame: { to: 170, sat: 1.1 }, gold: { sat: 0.1, val: 1.1 }, eyes: { to: 172 }, armor: { to: 195, satAdd: 0.1, val: 0.75 } },
      vfx: { hit: { shape: 'wisp', colors: [0x5ff0d6, 0xb8fff4, 0x1f8f8a], n: 6, ring: 0x5ff0d6 },
             aura: { orbit: { n: 2, colors: [0x5ff0d6, 0xb8fff4], r: 22 } }, minion: { flame: { to: 170, sat: 1.1 }, eyes: { to: 172 } } } },
    { name: 'LICH', milestone: 3, swatch: 0x7a3fd0, fx: 0xc77dff,
      lore: 'His flesh falls away. A crown of violet fire burns above his skull.',
      groups: SS, rules: { cape: { to: 272, sat: 1.25, val: 0.7 }, flame: { to: 278, sat: 1.1 }, gold: { to: 45, sat: 0.3, val: 1.2 }, eyes: { to: 118, sat: 1.2 }, armor: { to: 42, satAdd: 0.08, val: 1.3 } },
      vfx: { hit: { shape: 'skull', colors: [0xe8dcff, 0xc77dff], n: 3, ring: 0xc77dff, sparks: [0xc77dff, 0x7a3fd0] },
             aura: { crown: { n: 3, colors: [0xc77dff, 0xe8b8ff, 0xffffff] }, motes: { colors: [0xc77dff, 0x7a3fd0], rate: 6 } }, minion: { flame: { to: 278, sat: 1.1 }, eyes: { to: 118 } } } },
    { name: 'THE HOLLOW KING', milestone: 4, swatch: 0xf3c358, fx: 0xffe08a,
      lore: 'Every soul he ever raised kneels. The Hollow King takes his throne.',
      groups: SS, rules: { cape: { ramp: KING_CAPE_RAMP, lo: 0.1, hi: 0.6 }, armor: { sat: 0, val: 0.38 }, gold: { ramp: GOLD_RAMP, lo: 0.3, hi: 1 }, flame: { to: 46, sat: 0.55, val: 1.25 }, eyes: { to: 48, sat: 0.4, val: 1.2 } },
      outline: 0x8a6a20,
      vfx: { hit: { shape: 'shard', colors: [0xffe08a, 0xfff6dc, 0xf3c358], n: 12, ring: 0xffe08a, ring2: 0xffffff, flash: true },
             aura: { crown: { n: 5, colors: [0xffe08a, 0xfff6dc, 0xffffff], big: true }, orbit: { n: 4, colors: [0xffe08a, 0xfff6dc], r: 26 }, motes: { colors: [0xffe08a, 0xf3c358, 0xffffff], rate: 3 } },
             trail: 0xf3c358, minion: { flame: { to: 46, sat: 0.55, val: 1.25 }, eyes: { to: 48, sat: 0.4 } } } },
    // TRICOLORE (nesting dolls): a black bicorne with a tricolour cockade and gold lace instead of his crown, a cape in
    // bands of blue, white and red, a white sash over silver armour, a red flame (drawn: shop_costumes.py)
    { name: 'TRICOLORE', sheetSet: 'tricolore', shop: 'cos-tricolore', swatch: 0x2a4ab8, fx: 0xe8303a, groups: SS, rules: { cape: { to: 226, sat: 1.4, val: 0.95 }, gold: { sat: 0.08, val: 1.3 }, flame: { to: 356, sat: 1.3 }, eyes: { to: 0 } },
      pal: { outline: 0x0a0e2a, deep: 0x1a2a8a, mid: 0xe8303a, light: 0xffffff, core: 0xffffff, shade: 0x141a3a, void: 0x04060e },
      vfx: { hit: { shape: 'star', colors: [0x2a4ab8, 0xffffff, 0xe8303a], n: 10, ring: 0xffffff, glint: true },
             aura: { motes: { colors: [0x2a4ab8, 0xffffff, 0xe8303a], rate: 6 } }, trail: 0xe8303a } },
  ],
  'hero-knight': [
    { name: 'KNIGHT', swatch: 0x667980 },
    { name: 'CRIMSON', swatch: 0x8a2a32, fx: 0xe07070, groups: HK, rules: { suit: { to: 352, sat: 2.2 }, sash: { to: 45, sat: 1.2, val: 1.4 }, white: { hue: 0, satAdd: 0.12 } } },
    { name: 'GILDED', swatch: 0xd9a63c, fx: 0xf3c358, groups: HK, rules: { steel: { hue: 40, satAdd: 0.42 }, suit: { to: 28, sat: 1.6 }, white: { hue: 46, satAdd: 0.22 } } },
    // NOIR (sold in LOST, HANZ / $@L's room): a black suit, his blood-red sash, gunmetal steel - like his spy coat
    { name: 'NOIR', shop: 'cos-hknoir', swatch: 0x16161c, fx: 0xb8121c, groups: HK, rules: { suit: { sat: 0.15, val: 0.32 }, sash: { to: 356, sat: 1.3, val: 0.85 }, steel: { val: 0.62 } } },
    { name: 'VERDANT', swatch: 0x3f8f4c, fx: 0x9be36a, groups: HK, rules: { suit: { to: 135, sat: 2 }, sash: { to: 40 }, white: { hue: 110, satAdd: 0.18 } } },
    { name: 'SHADOW', swatch: 0x4a3a6a, fx: 0xb07ad0, groups: HK, rules: { suit: { to: 270, val: 0.65 }, steel: { val: 0.5 }, white: { hue: 275, satAdd: 0.4, val: 0.9 }, sash: { to: 280 } } },
    { name: 'AZURE', swatch: 0x2f6fd0, fx: 0x78a0c6, groups: HK, rules: { suit: { to: 220, sat: 2.6, val: 1.1 }, sash: { to: 45, val: 1.4 }, white: { hue: 205, satAdd: 0.2 } } },
    // every colour mapped by brightness onto a polished-gold ramp: armour, scarf, sash and sword all solid gold
    // changes during the match: the armour cracks more each time she loses a stock (see Fighter.updateWorn)
    { name: 'BATTLE-WORN', swatch: 0x6a5e58, worn: true },
    // red lacquered samurai armour, black kabuto with a gold crest, and a katana (pre-drawn strips, see heroKnight.costumeSheets)
    { name: 'SAMURAI', swatch: 0xb81e28, fx: 0xe85a4a, sheetSet: 'samurai', style: 'samurai',
      pal: { outline: 0x1a0406, deep: 0xa01820, mid: 0xe0402a, light: 0xffb7c5, core: 0xffffff, shade: 0x2a0a0c, void: 0x0a0204 } },
    { name: 'SOLID GOLD', swatch: 0xf3c358, fx: 0xffe08a, groups: { all: { center: 0 } }, rules: { all: { ramp: GOLD_RAMP, lo: 0.12, hi: 0.92 } } },
    // 1-BIT: the same monochrome-handheld look as Soul Summoner's 1-BIT - pure black and white with a white
    // outline. A blade that runs like a program: her specials and Limit glitch in pixels, and she talks
    // in terminal lines (Fighter.quip / cutLine)
    // edges: black lines drawn wherever two different parts of her meet (armour, cloth, hair, sword...)
    // and just inside her white outline, so the black-and-white body still reads
    { name: '1-BIT', swatch: 0xf4f4f0, fx: 0xf4f4f0, groups: { all: { center: 0 } }, rules: { all: { ramp: [0x0e0e10, 0xf4f4f0], lo: 0.2, hi: 0.5 } }, outline: 0xf4f4f0, edges: { color: 0x0e0e10, diff: 0.16, rim: true }, style: 'onebit',
      pal: { outline: 0xf4f4f0, deep: 0x0e0e10, mid: 0xf4f4f0, light: 0x2a2a2e, core: 0xf4f4f0, shade: 0x0e0e10, void: 0x050506 } },
    // AKATSUKI ("dawn"): a wandering hero out of a Japanese adventure story - crimson tunic, leather belt,
    // wrapped cloth boots and a crystal-bladed sword. She shouts her moves like an anime hero, her hits burst
    // into crystal shards with sound-effect lettering, and her Limit is a named secret art (style 'hero')
    { name: 'AKATSUKI', swatch: 0xb0202c, fx: 0x6fd6f0, sheetSet: 'akatsuki', style: 'hero',
      pal: { outline: 0x0a3a4a, deep: 0x2a8fb0, mid: 0x6fd6f0, light: 0xbff6ff, core: 0xffffff, shade: 0x0a2a3a, void: 0x04121a } },
    // STARLIGHT: a night-sky knight - midnight-blue suit, gold sash, silver-white steel; her hits throw stars
    { name: 'STARLIGHT', swatch: 0x22306a, fx: 0xffe08a, groups: HK, rules: { suit: { to: 228, sat: 2.0, val: 0.62 }, sash: { to: 44, sat: 1.1, val: 1.5 }, white: { hue: 50, satAdd: 0.12 }, steel: { hue: 220, satAdd: 0.1, val: 1.2 } },
      vfx: { hit: { shape: 'star', colors: [0xffe08a, 0xffffff, 0x9ab8ff], n: 7, glint: true } } },
    // 16-BIT HERO: the hero of an old cartridge role-playing game - royal-blue tunic, red sash, gold-trimmed armour.
    // Her hits pop out in chunky pixels. (Outro: a turn-based battle and a VICTORY screen, winSkins.js)
    { name: '16-BIT HERO', swatch: 0x2a5ad8, fx: 0xffe08a, groups: HK, rules: { suit: { to: 222, sat: 2.6, val: 1.15 }, sash: { to: 356, sat: 1.3, val: 1.3 }, steel: { hue: 44, satAdd: 0.3, val: 1.15 }, white: { hue: 200, satAdd: 0.1 } },
      vfx: { hit: { shape: 'pixel2', colors: [0xffe08a, 0xffffff, 0x2a5ad8, 0xe83a3a], n: 9, glint: true } } },
    // ---- SHOP costumes
    // OBSIDIAN: volcanic glass armour, black as night, with lava glowing through the cracks; her hits burst into flame
    { name: 'OBSIDIAN', sheetSet: 'obsidian', shop: 'cos-obsidian', swatch: 0x1a1018, fx: 0xff6a1a, groups: HK, rules: { suit: { to: 280, sat: 0.6, val: 0.32 }, sash: { to: 18, sat: 1.4, val: 1.6 }, steel: { hue: 270, satAdd: 0.08, val: 0.42 }, white: { hue: 22, satAdd: 0.55 } },
      vfx: { hit: { shape: 'flame', colors: [0xffd060, 0xff6a1a, 0xff3a1a], n: 8, ring: 0xff6a1a }, trail: 0xff6a1a } },
    // CYBERBLADE: chrome and neon - an electric-cyan suit, hot-magenta sash, mirror-bright steel; her hits glitch into pixels
    { name: 'CYBERBLADE', sheetSet: 'cyber', shop: 'cos-cyber', swatch: 0x2af0ff, fx: 0xff2ad8, groups: HK, rules: { suit: { to: 188, sat: 2.6, val: 1.2 }, sash: { to: 312, sat: 1.4, val: 1.5 }, steel: { hue: 200, satAdd: 0.06, val: 1.4 }, white: { hue: 300, satAdd: 0.3 } },
      vfx: { hit: { shape: 'pixel2', colors: [0x2af0ff, 0xff2ad8, 0xffffff], n: 10, ring: 0x2af0ff, sound: 'glitch' }, trail: 0x2af0ff } },
    // WILDWOOD: armour of living bark with moss in the grain, leaves sprouting from her helmet, a sword of glowing green wood;
    // her hits scatter leaves
    { name: 'WILDWOOD', sheetSet: 'verdant', shop: 'cos-verdant', swatch: 0x4a7a2a, fx: 0x8aff6a, groups: HK, rules: { suit: { to: 30, sat: 0.7, val: 0.6 }, sash: { to: 100, sat: 1.1, val: 1.2 }, steel: { hue: 34, satAdd: 0.25, val: 0.7 }, white: { hue: 90, satAdd: 0.3 } },
      vfx: { hit: { shape: 'sakura', colors: [0x8aff6a, 0x3aa84a, 0xe8ff9a], n: 9, ring: 0x8aff6a }, trail: 0x8aff6a } },
    // ---- MILESTONES: "The Oath". A squire in hand-me-down bronze swears an oath, earns her
    // knighthood, is blessed as a paladin, and finally rises as a seraph of the blade.
    { name: 'SQUIRE', milestone: 1, swatch: 0xa86a32, fx: 0xe0a060,
      lore: 'Hand-me-down bronze and a borrowed sword. She swears the oath anyway.',
      groups: HK, rules: { steel: { hue: 30, satAdd: 0.38, val: 0.95 }, suit: { to: 24, sat: 1.3, val: 0.9 }, sash: { to: 215, sat: 0.9 } },
      vfx: { hit: { shape: 'spark', colors: [0xe0a060, 0xffd8a0, 0xa86a32], n: 9 } } },
    { name: 'KNIGHT-CAPTAIN', milestone: 2, swatch: 0x2f5fc0, fx: 0x8fc0ff,
      lore: 'Knighted on the field. Polished steel, royal blue, and a blade that sings.',
      groups: HK, rules: { steel: { hue: 212, satAdd: 0.1, val: 1.15 }, suit: { to: 224, sat: 2.4, val: 1.05 }, sash: { to: 46, sat: 1.1, val: 1.5 } },
      vfx: { hit: { shape: 'spark', colors: [0x8fc0ff, 0xffffff, 0x2f5fc0], n: 10, ring: 0x8fc0ff, glint: true } } },
    { name: 'PALADIN', milestone: 3, swatch: 0xf0e6c8, fx: 0xffe08a,
      lore: 'Blessed in white and gold. Light gathers wherever her sword falls.',
      groups: HK, rules: { steel: { hue: 44, satAdd: 0.06, val: 1.45 }, suit: { to: 42, sat: 2.2, val: 1.25 }, sash: { to: 350, sat: 1.1, val: 1.1 }, white: { hue: 45, satAdd: 0.14 } },
      vfx: { hit: { shape: 'cross', colors: [0xffe08a, 0xffffff], n: 6, ring: 0xffe08a, glint: true },
             aura: { halo: 0xffe08a, motes: { colors: [0xffe08a, 0xffffff], rate: 7 } } } },
    { name: 'SERAPH', milestone: 4, swatch: 0xfff3c0, fx: 0xfff3c0,
      lore: 'The oath is fulfilled. She rises on wings of light, a seraph of the blade.',
      groups: HK, rules: { steel: { ramp: RADIANT_RAMP, lo: 0.25, hi: 0.8 }, suit: { ramp: RADIANT_RAMP.slice(0, 6), lo: 0.2, hi: 0.6 }, sash: { to: 192, sat: 0.9, val: 1.6 }, white: { hue: 48, satAdd: 0.1 } },
      outline: 0xb8862b,
      vfx: { hit: { shape: 'feather', colors: [0xffffff, 0xfff3c0, 0xffe08a], n: 10, ring: 0xfff3c0, ring2: 0xffffff, pillar: 0xfff3c0, flash: true },
             aura: { wings: [0xffffff, 0xfff3c0, 0xf3cf74], halo: 0xfff3c0, motes: { colors: [0xffffff, 0xfff3c0], rate: 4, feathers: true } },
             trail: 0xfff3c0 } },
    // LIBERTY (nesting dolls): navy armour scattered with white stars, a red-and-white striped scarf, a crown of gold rays on
    // her helmet and a golden blade (drawn: shop_costumes.py)
    { name: 'LIBERTY', sheetSet: 'liberty', shop: 'cos-liberty', swatch: 0x1a2a7a, fx: 0xffffff, groups: HK, rules: { suit: { to: 226, sat: 2.0, val: 0.8 }, sash: { to: 356, sat: 1.4 } },
      pal: { outline: 0x060a24, deep: 0x1a2a7a, mid: 0xd8203a, light: 0xffffff, core: 0xffffff, shade: 0x10163a, void: 0x04060e },
      vfx: { hit: { shape: 'star', colors: [0xffffff, 0xd8203a, 0x3a5ad8], n: 11, ring: 0xffd860, ring2: 0xffffff, glint: true },
             aura: { halo: 0xffd860, motes: { colors: [0xffd860, 0xffffff], rate: 6 } }, trail: 0xffd860 } },
  ],
  // NU (test fighter): a hit of his always throws out music notes in his colours
  'nu': [
    { name: 'ACID', swatch: 0x9be32a, vfx: { hit: { shape: 'note', colors: [0x9be32a, 0xe8ffb0, 0xffffff], n: 6 } } },
    { name: 'BLOODLINE', swatch: 0xe0302a, fx: 0xff5a4a, groups: NUG, rules: { acid: { to: 358, sat: 1.1 }, hair: { hue: 0, sat: 0.2, val: 0.32 }, cloth: { val: 0.85 } },
      pal: { outline: 0x1a0406, deep: 0x7a0a10, mid: 0xc81e28, light: 0xff5a4a, core: 0xffd0c8, shade: 0x2a0a0c, void: 0x0a0204 },
      vfx: { hit: { shape: 'note', colors: [0xff5a4a, 0xffd0c8, 0xffffff], n: 6 } } },
    { name: 'FROSTBITE', swatch: 0x5ad8f0, fx: 0x9ae8ff, groups: NUG, rules: { acid: { to: 192 }, hair: { hue: 200, sat: 0.15, val: 1.05 }, cloth: { to: 222, sat: 1.8, val: 1.1 } },
      pal: { outline: 0x0a1a2a, deep: 0x1a6a9a, mid: 0x3ab0e0, light: 0x9ae8ff, core: 0xf0fcff, shade: 0x0e2a3a, void: 0x040c12 },
      vfx: { hit: { shape: 'note', colors: [0x9ae8ff, 0xf0fcff, 0x3ab0e0], n: 6 } } },
    { name: 'TOXIC', swatch: 0xa04ae0, fx: 0xc88aff, groups: NUG, rules: { acid: { to: 280, sat: 1.0 }, hair: { to: 100, sat: 1.6, val: 0.9 }, cloth: { to: 280, sat: 1.4 } },
      pal: { outline: 0x14081e, deep: 0x4a1a7a, mid: 0x7a3ad0, light: 0xc88aff, core: 0xf0e0ff, shade: 0x1e0a2e, void: 0x08040e },
      vfx: { hit: { shape: 'note', colors: [0xc88aff, 0x9be32a, 0xffffff], n: 6 } } },
    { name: 'PLATINUM', swatch: 0xd8dce4, fx: 0xf3c358, groups: NUG, rules: { acid: { to: 44, sat: 0.9, val: 1.1 }, hair: { hue: 46, sat: 0.6 }, cloth: { sat: 0.15, val: 2.6 } },
      pal: { outline: 0x2a1c06, deep: 0x8a6a1c, mid: 0xd9a32e, light: 0xf3c358, core: 0xfff4c8, shade: 0x3a2a0a, void: 0x120c02 },
      vfx: { hit: { shape: 'note', colors: [0xf3c358, 0xfff4c8, 0xffffff], n: 7, glint: true } } },
    // INFERNO: the headliner of a show that's on fire - hair made of flame, studded leather, a burning skull
    // on his chest, platform boots with flames up the side (pre-drawn sheets, see nu.costumeSheets). Embers
    // rise off him, he scorches the floor when he runs, his hits burst into fire and on-beat hits go up in pyro.
    { name: 'INFERNO', swatch: 0xff7a1a, fx: 0xffa030, sheetSet: 'inferno', style: 'nuInferno',
      lore: 'The last show on the tour. The pyro went off early, and he kept singing.',
      pal: { outline: 0x1a0604, deep: 0xb8320a, mid: 0xff7a1a, light: 0xffd060, core: 0xfff6c8, shade: 0x2a0a06, void: 0x0a0202 },
      vfx: { hit: { shape: 'flame', colors: [0xffd060, 0xff7a1a, 0xff3a1a, 0xfff6c8], n: 9, ring: 0xff7a1a, sound: 'whoosh' },
             aura: { inferno: true }, trail: 0xff7a1a } },
    // BLOCK BOSS: straight off the street - a red snapback worn backwards, shades, an oversized white tee, a big gold
    // chain, baggy jeans with a bandana out the pocket, fresh high-tops (pre-drawn sheets). His chain throws off
    // bling, he leaves sneaker scuffs when he runs, and his hits burst into spray-paint splats.
    { name: 'BLOCK BOSS', swatch: 0xd8221e, fx: 0xffd23a, sheetSet: 'street', style: 'nuStreet',
      lore: 'Grew up two streets from the venue. Every wall between here and there has his tag on it.',
      pal: { outline: 0x14101c, deep: 0x8a0e0e, mid: 0xd8221e, light: 0xffd23a, core: 0xfff0a8, shade: 0x2a0a0a, void: 0x0a0204 },
      vfx: { hit: { shape: 'splat', colors: [0xd8221e, 0xffd23a, 0x3ac8ff, 0xffffff], n: 7 }, aura: { bling: true } } },
    // BONEZ: a black skeleton onesie that glows in the dark, the hood up with a skull on it (pre-drawn sheets). A
    // ghostly green glow pulses round him, wisps drift off, and his hits rattle out a spray of little bones.
    { name: 'BONEZ', swatch: 0x9aff6a, fx: 0x9aff6a, sheetSet: 'bones', style: 'nuBones',
      lore: 'Wore it to one Halloween show and never took it off. The bones started glowing on their own.',
      pal: { outline: 0x08060c, deep: 0x2a6a1a, mid: 0x4ab02a, light: 0x9aff6a, core: 0xe8ffd8, shade: 0x0e1a0a, void: 0x040804 },
      vfx: { hit: { shape: 'bones', colors: [0xe8ffd8, 0x9aff6a, 0xffffff], n: 6, ring: 0x9aff6a }, aura: { spooky: true }, trail: 0x9aff6a } },
    // HOMEROOM: a school uniform worn his way - navy blazer with a gold crest, loose red tie, grey slacks, loafers, a
    // red backpack and a red sweatband (pre-drawn sheets). His AMP DROP is a school locker with a boombox on top
    // (school/amp.png) that rings the school bell when it lands. Paper and chalk dust fly off his hits, paper
    // airplanes glide past, and his big hits fold up into paper airplanes of their own.
    { name: 'HOMEROOM', swatch: 0x2a3670, fx: 0xd8221e, sheetSet: 'school', style: 'nuSchool',
      lore: 'Front row of the school talent show, back row of every class. Got detention for the encore.',
      pal: { outline: 0x10101a, deep: 0x161d44, mid: 0x2a3670, light: 0xd8221e, core: 0xffffff, shade: 0x0a0e22, void: 0x04060e },
      vfx: { hit: { shape: 'paper', colors: [0xffffff, 0xe8f0ff, 0xd8221e], n: 7 }, aura: { school: true } } },
    { name: '1-BIT', swatch: 0xf4f4f0, fx: 0xf4f4f0, groups: { all: { center: 0 } }, rules: { all: { ramp: [0x0e0e10, 0xf4f4f0], lo: 0.12, hi: 0.4 } }, outline: 0xf4f4f0, edges: { color: 0x0e0e10, diff: 0.16, rim: true }, style: 'onebit',
      pal: { outline: 0xf4f4f0, deep: 0x0e0e10, mid: 0xf4f4f0, light: 0x2a2a2e, core: 0xf4f4f0, shade: 0x0e0e10, void: 0x050506 } },
    // SILENT FILM: a vaudeville star off a hand-cranked reel - every colour washed into sepia, with a dark outline
    // like a printed film frame. Hits burst into film-grain dust. (Outro: a silent comedy with intertitles, winSkins.js)
    { name: 'SILENT FILM', swatch: 0xb8946a, fx: 0xf0dcb0, groups: { all: { center: 0 } }, rules: { all: { ramp: [0x1e140c, 0x3a2a1a, 0x5e4630, 0x86684a, 0xae8e68, 0xd2b88e, 0xf0dcb0], lo: 0.06, hi: 0.9 } },
      outline: 0x1e140c, edges: { color: 0x1e140c, diff: 0.2 },
      pal: { outline: 0x1e140c, deep: 0x5e4630, mid: 0xae8e68, light: 0xf0dcb0, core: 0xfff6e0, shade: 0x3a2a1a, void: 0x0e0804 },
      vfx: { hit: { shape: 'dust', colors: [0xf0dcb0, 0xae8e68, 0xffffff], n: 9 } } },
    // VAPORWAVE (SHOP): pastel pink, cyan hair, a purple fit - an aesthetic straight off a 90s mall; his notes come out pink and teal
    { name: 'VAPORWAVE', sheetSet: 'vapor', shop: 'cos-vapor', swatch: 0xff7ad8, fx: 0x5af0f0, groups: NUG, rules: { acid: { to: 318, sat: 0.8, val: 1.1 }, hair: { hue: 184, sat: 0.9, val: 1.05 }, cloth: { to: 270, sat: 1.6, val: 1.3 } },
      pal: { outline: 0x1a0a2a, deep: 0x8a3ab0, mid: 0xff7ad8, light: 0x5af0f0, core: 0xffffff, shade: 0x2a1040, void: 0x0a0414 },
      vfx: { hit: { shape: 'note', colors: [0xff7ad8, 0x5af0f0, 0xffffff], n: 7, glint: true } } },
    // GLAM (SHOP): platinum hair dipped in hot pink, a lightning bolt down his cheek, pink lenses, a glittering gold jacket.
    // Every note comes out a star
    { name: 'GLAM', sheetSet: 'glam', shop: 'cos-glam', swatch: 0xffd23a, fx: 0xff4ab8, groups: NUG, rules: { acid: { to: 322, sat: 1.1, val: 1.15 }, hair: { sat: 0.2, val: 1.2 }, cloth: { to: 44, sat: 2.4, val: 2.2 } },
      pal: { outline: 0x2a0a20, deep: 0xb02a8a, mid: 0xff4ab8, light: 0xffd23a, core: 0xffffff, shade: 0x3a1030, void: 0x10040c },
      vfx: { hit: { shape: 'star', colors: [0xff4ab8, 0xffd23a, 0x3ad8ff, 0xffffff], n: 9, glint: true }, aura: { motes: { colors: [0xffd23a, 0xff4ab8], rate: 5 } } } },
    // SURF ROCK (arrived with him on the roster - free): an open coral Hawaiian shirt with hibiscus, board shorts, flip-flops,
    // sun-bleached spikes with aqua tips, mirrored sunset shades, a seashell mic (drawn: shop_costumes.py). Sea spray on
    // every hit, a shimmer of sun and droplets round him, a wave brings him in (SKIN_INTROS), its own outro (beachOutros.js)
    { name: 'SURF ROCK', sheetSet: 'surf', swatch: 0xff6a3a, fx: 0x2ad0d0, groups: NUG, rules: {},
      pal: { outline: 0x0a2a3a, deep: 0x109aa8, mid: 0x2ad0d0, light: 0xfff4a0, core: 0xffffff, shade: 0x0a3a4a, void: 0x041418 },
      vfx: { hit: { shape: 'drop', colors: [0xffffff, 0x8af4ec, 0x2ad0d0], n: 14, ring: 0x8af4ec, glint: true, flash: true },
             aura: { motes: { colors: [0xfff4a0, 0x8af4ec, 0xffffff], rate: 4 } }, trail: 0x2ad0d0 } },
    // FROSTED TIPS (SHOP, legendary - Y2K): bleached spikes over dark roots, an ice-blue shield visor, a chrome puffer
    // jacket, baggy dark-wash jeans, chunky white sneakers (drawn: shop_costumes.py). Hits throw chrome sparkles
    { name: 'FROSTED TIPS', sheetSet: 'frost', shop: 'cos-frost', swatch: 0xd8e0ea, fx: 0x8ad8ff, groups: NUG, rules: {},
      pal: { outline: 0x10182a, deep: 0x3a7aff, mid: 0x8ad8ff, light: 0xd8e0ea, core: 0xffffff, shade: 0x1a2440, void: 0x060a14 },
      vfx: { hit: { shape: 'star', colors: [0xffffff, 0x8ad8ff, 0xaab4c4, 0x7a4ad8], n: 11, ring: 0x8ad8ff, glint: true, flash: true },
             aura: { motes: { colors: [0xffffff, 0x8ad8ff], rate: 4 } }, trail: 0x8ad8ff } },
    // LUCKY RED (nesting dolls): a red silk jacket with gold cloud swirls and knotted gold buttons, black hair tied with a red
    // ribbon, gold-rimmed shades (drawn: shop_costumes.py)
    { name: 'LUCKY RED', sheetSet: 'luckyred', shop: 'cos-luckyred', swatch: 0xd8201e, fx: 0xffc83a, groups: NUG, rules: { acid: { to: 356, sat: 1.3, val: 1.0 }, hair: { to: 46, sat: 2.4, val: 1.05 }, cloth: { to: 0, sat: 1.6, val: 0.8 } },
      pal: { outline: 0x2a0606, deep: 0x8a100e, mid: 0xd8201e, light: 0xffc83a, core: 0xfff4c8, shade: 0x2a0a0a, void: 0x0a0202 },
      vfx: { hit: { shape: 'star', colors: [0xd8201e, 0xffc83a, 0xffffff], n: 12, ring: 0xffc83a, glint: true, flash: true },
             aura: { motes: { colors: [0xffc83a, 0xd8201e], rate: 5 } }, trail: 0xd8201e } },
  ],
  // WHAT ONCE WAS (test fighter): TV static bursts off every hit
  'what-once-was': [
    { name: 'WALLPAPER', swatch: 0xcdb85a, vfx: { hit: { shape: 'pixel2', colors: [0xf0f0f0, 0x9a9a9a, 0x4a4a4a], n: 7 } } },
    { name: 'POOLROOMS', swatch: 0xd8eef2, fx: 0xb8f0ff, groups: WOWG, rules: { skin: { to: 192, sat: 0.35, val: 1.18 } },
      pal: { outline: 0x0a1a24, deep: 0x1a7a9a, mid: 0x4ac0e0, light: 0xb8f0ff, core: 0xffffff, shade: 0x0e3a48, void: 0x041014 },
      vfx: { hit: { shape: 'drop', colors: [0xb8f0ff, 0xffffff, 0x4ac0e0], n: 8 } } },
    { name: 'ROT', swatch: 0x6a8a3a, fx: 0xb8e070, groups: WOWG, rules: { skin: { to: 92, sat: 0.9, val: 0.8 } },
      pal: { outline: 0x0e1406, deep: 0x3a5a1a, mid: 0x6a8a3a, light: 0xb8e070, core: 0xf0ffd0, shade: 0x1a2a0a, void: 0x060a02 },
      vfx: { hit: { shape: 'dust', colors: [0x6a8a3a, 0x2a3a14, 0xb8e070], n: 8 } } },
    { name: 'LIGHTS OUT', swatch: 0x34322e, fx: 0xff4a3a, groups: WOWG, rules: { skin: { sat: 0.15, val: 0.42 } },
      pal: { outline: 0x140406, deep: 0x5a0a10, mid: 0xb01a22, light: 0xff4a3a, core: 0xffc8c0, shade: 0x200608, void: 0x060102 },
      vfx: { hit: { shape: 'pixel2', colors: [0xff4a3a, 0x5a0a10, 0xffc8c0], n: 7 } } },
    // ---- costumes with their own drawing and their own effects, each almost a different fighter
    // FRUTIGER: glossy white glass full of aqua bubbles, a translucent blue CRT, leafy antennae. Bubbles and
    // glints everywhere; posters arrive inside bubbles, its door is a glass door onto a blue sky, its LEVEL 0
    // is an aqua office hallway.
    { name: 'FRUTIGER', swatch: 0x3fc8ea, fx: 0x9ff0ff, sheetSet: 'aero', style: 'wowAero',
      pal: { outline: 0x0d3550, deep: 0x1a8ab8, mid: 0x3fc8ea, light: 0x9ff0ff, core: 0xffffff, shade: 0x0d4a6a, void: 0x041a28 },
      vfx: { hit: { shape: 'bubble', colors: [0x9ff0ff, 0xffffff, 0x6fd03a], n: 9, ring: 0x9ff0ff, glint: true, sound: 'petal' }, trail: 0x9ff0ff,
             wow: { heal: 0xc8ff8a, rush: 0x9ff0ff, cord: 0x7ad8ec, shock: 0xffffff, taunt: ['HAVE A NICE DAY :)', 'YOUR DESKTOP IS READY', 'BLUE SKIES FOREVER', 'NO SIGNAL... ONLY SKY'] } } },
    // ROOT ACCESS: a black hoodie crawling with green code, a monitor head with a green phosphor screen. Code
    // rains off it and it talks like a terminal; posters are ERROR popups, its door is a wireframe portal,
    // its LEVEL 0 is a wireframe corridor.
    { name: 'ROOT ACCESS', swatch: 0x3ae060, fx: 0x3ae060, sheetSet: 'hack', style: 'wowHack',
      pal: { outline: 0x020a04, deep: 0x157a2e, mid: 0x2ad050, light: 0x3ae060, core: 0xb8ffc8, shade: 0x041a08, void: 0x000000 },
      vfx: { hit: { shape: 'pixel2', colors: [0x3ae060, 0xb8ffc8, 0x157a2e], n: 10, sound: 'glitch' }, trail: 0x3ae060,
             wow: { heal: 0x3ae060, rush: 0xff2a2a, cord: 0x2ad050, shock: 0xb8ffc8, taunt: ['> whoami', 'ACCESS GRANTED', 'sudo rm -rf /you', 'CONNECTION LOST'] } } },
    // RONIN: red lacquered armour with gold lacing, a kabuto with a gold crescent over its TV. Sakura petals
    // drift round it, its hits ring like steel with brush-stroke kanji; posters are paper talismans, its door
    // is a shoji screen, its LEVEL 0 is a lantern-lit corridor - and the thing in it is an oni.
    { name: 'RONIN', swatch: 0xb82a22, fx: 0xffe08a, sheetSet: 'ronin', style: 'wowRonin',
      pal: { outline: 0x1a0606, deep: 0x8a1a12, mid: 0xb82a22, light: 0xffe08a, core: 0xfff6dc, shade: 0x2a0808, void: 0x0a0202 },
      vfx: { hit: { shape: 'sakura', colors: [0xffb7c5, 0xffffff, 0xd9a32e], n: 8, ink: true, kanji: true, glint: true }, trail: 0xb82a22,
             wow: { heal: 0xffb7c5, rush: 0xe02a1a, cord: 0xb82a22, shock: 0xffe08a, taunt: ['...', 'THE BLADE REMEMBERS.', 'NO MASTER. NO SIGNAL.', 'COME.'] } } },
    // DIAL-UP: an old beige home computer - a PC-tower body with a floppy slot and blinking LEDs, a motherboard
    // in its tear, a beige CRT for a head with a ball webcam on top, a coiled phone cord. A mouse cursor follows
    // it around and clicks, an hourglass spins by its head, it dials in (with the screech) for its Limit; hits
    // burst into little error windows; posters are dialog boxes, its door is a window, its LEVEL 0 is a desktop.
    { name: 'DIAL-UP', swatch: 0xd8cfb0, fx: 0x2a6ad8, sheetSet: 'dial', style: 'wowDial',
      lore: 'Somewhere a modem is still dialling in. It never got through. Something else picked up.',
      pal: { outline: 0x0a0a14, deep: 0x0a2484, mid: 0x2a6ad8, light: 0x8ab8f0, core: 0xffffff, shade: 0x808080, void: 0x000020 },
      vfx: { hit: { shape: 'win95', colors: [0x2a6ad8, 0xc0c0c0, 0xffffff, 0x108484], n: 6, sound: 'popup' }, trail: 0x2a6ad8,
             wow: { heal: 0x3ae060, rush: 0xff2a1a, cord: 0xb0b0b0, shock: 0x8ab8f0, taunt: ['CONNECTING...', 'PLEASE WAIT...', 'PRESS ANY KEY', 'IT IS NOW SAFE TO TURN OFF YOUR COMPUTER.'] } } },
    { name: '1-BIT', swatch: 0xf4f4f0, fx: 0xf4f4f0, groups: { all: { center: 0 } }, rules: { all: { ramp: [0x0e0e10, 0xf4f4f0], lo: 0.15, hi: 0.5 } }, outline: 0xf4f4f0, edges: { color: 0x0e0e10, diff: 0.16, rim: true }, style: 'onebit',
      pal: { outline: 0xf4f4f0, deep: 0x0e0e10, mid: 0xf4f4f0, light: 0x2a2a2e, core: 0xf4f4f0, shade: 0x0e0e10, void: 0x050506 } },
  ],
  // LAST SEEN (test fighter): scraps of her missing poster fly off every hit (as SEEN: ink and static instead)
  'last-seen': [
    { name: 'ROSEMARY', swatch: 0xc8a240, vfx: { hit: { shape: 'paper', colors: [0xece6d4, 0xe8c86a, 0xc8281e], n: 6 } } },
    // RED ARMY (hidden in the shop until the code PAPERSPLEASE): a Soviet soldier of 1942 - fur hat with a red star, olive
    // greatcoat, a rifle (redrawn: last_seen_draw.py style 'soviet'). Her other form isn't SEEN: it's a TANK with its own
    // moves (`form: 'tank'`, lastSeen.js TANK; art rosemary_tank.py). Red stars fly off her hits; she shouts (QUIPS)
    { name: 'RED ARMY', sheetSet: 'soviet', shop: 'cos-redarmy', form: 'tank', style: 'soviet', swatch: 0x726a40, fx: 0xd8201e,
      pal: { outline: 0x2a0806, deep: 0x8a100e, mid: 0xd8201e, light: 0xffd040, core: 0xfff4c8, shade: 0x2a2614, void: 0x0a0604 },
      vfx: { hit: { shape: 'star', colors: [0xd8201e, 0xffd040, 0xffffff], n: 8, ring: 0xffd040 },
        seenHit: { shape: 'scrap', colors: [0xffd060, 0xd8201e, 0xffffff], n: 9 } } },
    { name: 'NIGHT RAIN', swatch: 0x2a3a6a, fx: 0x8ab0e8, groups: LSG, rules: { coat: { to: 222, sat: 0.8, val: 0.62 }, hair: { sat: 0.2, val: 0.45 } },
      pal: { outline: 0x0a0e1a, deep: 0x1a2a5a, mid: 0x3a5aa0, light: 0x8ab0e8, core: 0xe8f0ff, shade: 0x141a2a, void: 0x04060a },
      vfx: { hit: { shape: 'drop', colors: [0x8ab0e8, 0xe8f0ff, 0x3a5aa0], n: 8 } } },
    // DEEP SEA: a deep-blue raincoat - and SEEN is an anglerfish mascot, needle teeth and a glowing lure
    // (redrawn: last_seen_draw.py VARIANTS 'angler'). Bubbles, glowing spots, the lure's light in the dark
    { name: 'DEEP SEA', swatch: 0x1e4a7a, fx: 0x9af0ff, sheetSet: 'angler', groups: LSG, rules: { coat: { to: 205, sat: 0.9, val: 0.6 }, hair: { sat: 0.7, val: 0.7 } },
      pal: { outline: 0x060e1a, deep: 0x1e3a6a, mid: 0x2e6aa0, light: 0x9af0ff, core: 0xe8ffb0, shade: 0x0a1426, void: 0x02060c },
      vfx: { hit: { shape: 'bubble', colors: [0x9af0ff, 0xffffff, 0x2e6aa0], n: 8 },
        seenHit: { shape: 'drop', colors: [0x9af0ff, 0x2e6aa0, 0xe8ffb0], n: 9, bubbles: true },
        seen: { drips: [0x9af0ff, 0x2e6aa0], tuft: 0x34507a, sparks: [0x9af0ff, 0xe8ffb0], smoke: 0x0a1426 },
        aura: { angler: true } } },
    { name: 'FADED', swatch: 0x8a9478, fx: 0xb4bcb0, groups: LSG, rules: { coat: { to: 90, sat: 0.3, val: 0.85 }, hair: { sat: 0.15, val: 1.3 } },
      pal: { outline: 0x0e100e, deep: 0x3a4238, mid: 0x6a7468, light: 0xb4bcb0, core: 0xffffff, shade: 0x1a1e1a, void: 0x060806 },
      vfx: { hit: { shape: 'dust', colors: [0xb4bcb0, 0x6a7468, 0xffffff], n: 8 } } },
    // AFTER HOURS: a neon raincoat - and SEEN is a black-light party canary splattered in UV paint and glow sticks
    // (redrawn: tools/sprites/last_seen_draw.py VARIANTS). A pulsing rave glow, sweeping lasers, glow-stick drips
    { name: 'AFTER HOURS', swatch: 0xff2ad8, fx: 0x2af0ff, sheetSet: 'rave', groups: LSG, rules: { coat: { to: 285, sat: 1.2, val: 1.05 }, hair: { to: 318, sat: 1.1, val: 1.3 } },
      pal: { outline: 0x16083a, deep: 0x7a1ab8, mid: 0xff2ad8, light: 0x2af0ff, core: 0xffffff, shade: 0x1a0a30, void: 0x06020e },
      vfx: { hit: { shape: 'pixel2', colors: [0xff2ad8, 0x2af0ff, 0x39ff6a, 0xfff03a], n: 10, glint: true },
        seenHit: { shape: 'star', colors: [0xff2ad8, 0x2af0ff, 0x39ff6a, 0xfff03a], n: 9, sparks: [0xff2ad8, 0x2af0ff, 0x39ff6a], glint: true },
        seen: { drips: [0xff2ad8, 0x2af0ff, 0x39ff6a], tuft: 0x7a4ae0, sparks: [0x2af0ff, 0xffffff], smoke: 0x3a1a6a },
        aura: { rave: true } } },
    // GRAND OPENING: her coat in show red - and SEEN exactly as it looked on its first day: spotless gold, a top hat,
    // white gloves. A spotlight follows it; confetti on every hit
    { name: 'GRAND OPENING', swatch: 0xffd23a, fx: 0xffd23a, sheetSet: 'showtime', groups: LSG, rules: { coat: { to: 356, sat: 1.15, val: 0.95 }, hair: { to: 36, sat: 0.8, val: 1.3 } },
      pal: { outline: 0x3a1a04, deep: 0xc81a24, mid: 0xf0c428, light: 0xffe45a, core: 0xffffff, shade: 0x2a0a0a, void: 0x0a0402 },
      vfx: { hit: { shape: 'star', colors: [0xffd23a, 0xffffff, 0xe8202a], n: 7 },
        seenHit: { shape: 'paper', colors: [0xe8202a, 0xffd23a, 0x2a8af0, 0x39d86a, 0xffffff], n: 10, glint: true },
        seen: { drips: [0xffd23a, 0xe8202a, 0x2a8af0, 0xffffff], tuft: 0xffe45a, sparks: [0xffffff, 0xffd23a], smoke: 0xfff4c0, confetti: true },
        aura: { showtime: true } } },
    // LAKEBED: a drowned, waterlogged coat - and SEEN as what they pulled out of the lake: algae, barnacles, weed,
    // verdigris. Water streams off it, bubbles rise
    { name: 'LAKEBED', swatch: 0x4a7a5a, fx: 0x8ab8a0, sheetSet: 'drowned', groups: LSG, rules: { coat: { to: 150, sat: 0.45, val: 0.7 }, hair: { sat: 0.5, val: 0.6 } },
      pal: { outline: 0x10241e, deep: 0x2e5248, mid: 0x4a8070, light: 0x8ab8a0, core: 0xe0f4ec, shade: 0x142420, void: 0x040a08 },
      vfx: { hit: { shape: 'drop', colors: [0x8ab8c8, 0xc8e4ec, 0x4a8070], n: 9, bubbles: true },
        seenHit: { shape: 'drop', colors: [0x8ab8c8, 0x4a7a2a, 0xc8e4ec], n: 10, bubbles: true },
        seen: { drips: [0x8ab8c8, 0x4a7a5a], tuft: 0x4a7a2a, sparks: [0xc8e4ec, 0xffffff], smoke: 0x2e4c40 },
        aura: { drowned: true } } },
  ],
  // AERO (test fighter): glossy bubbles on every hit
  'aero': [
    { name: 'AERO', swatch: 0x3fc8ea, vfx: { hit: { shape: 'bubble', colors: [0x9ff0ff, 0xffffff], n: 7, ring: 0x9ff0ff, glint: true } } },
    { name: 'MEADOW', swatch: 0x8be04a, fx: 0xd6ff9a, groups: AEG, rules: { aqua: { to: 112, sat: 0.9 }, lime: { to: 52, sat: 1.1 } },
      pal: { outline: 0x1e3a0a, deep: 0x3a8a1a, mid: 0x6fd03a, light: 0xc8ff8a, core: 0xffffff, shade: 0x1e4a0a, void: 0x081404 },
      vfx: { hit: { shape: 'feather', colors: [0xc8ff8a, 0xffffff, 0x6fd03a], n: 6, glint: true } } },
    { name: 'BLOSSOM', swatch: 0xff9ad0, fx: 0xffc8e8, groups: AEG, rules: { aqua: { to: 330, sat: 0.7, val: 1.05 }, lime: { to: 300, sat: 0.6 }, fish: { to: 0, sat: 0.2, val: 1.2 } },
      pal: { outline: 0x4a0e30, deep: 0xc0408a, mid: 0xff7ac0, light: 0xffc8e8, core: 0xffffff, shade: 0x5a1a40, void: 0x180610 },
      vfx: { hit: { shape: 'sakura', colors: [0xffc8e8, 0xffffff, 0xff7ac0], n: 7 } } },
    { name: 'NIGHT GLASS', swatch: 0x1a2a6a, fx: 0x7ad6ff, groups: AEG, rules: { aqua: { to: 225, sat: 1.1, val: 0.55 }, lime: { to: 190 } },
      pal: { outline: 0x050a1e, deep: 0x1a2a6a, mid: 0x3a6ad0, light: 0x7ad6ff, core: 0xffffff, shade: 0x0a1030, void: 0x02040e },
      vfx: { hit: { shape: 'star', colors: [0x7ad6ff, 0xffffff, 0xffe08a], n: 6, glint: true } } },
    { name: 'KOI', swatch: 0xffffff, fx: 0xff6a4a, groups: AEG, rules: { aqua: { to: 12, sat: 0.9 }, lime: { to: 44, sat: 1.0 }, fish: { sat: 0.15, val: 1.3 } },
      pal: { outline: 0x3a0a04, deep: 0xc03a1a, mid: 0xff6a4a, light: 0xffc0a8, core: 0xffffff, shade: 0x4a1a0a, void: 0x140402 },
      vfx: { hit: { shape: 'bubble', colors: [0xffc0a8, 0xffffff], n: 7, ring: 0xff6a4a } } },
    { name: '1-BIT', swatch: 0xf4f4f0, fx: 0xf4f4f0, groups: { all: { center: 0 } }, rules: { all: { ramp: [0x0e0e10, 0xf4f4f0], lo: 0.2, hi: 0.6 } }, outline: 0xf4f4f0, edges: { color: 0x0e0e10, diff: 0.16, rim: true }, style: 'onebit',
      pal: { outline: 0xf4f4f0, deep: 0x0e0e10, mid: 0xf4f4f0, light: 0x2a2a2e, core: 0xf4f4f0, shade: 0x0e0e10, void: 0x050506 } },
    // FORECAST: the weather guy on 90s local TV - a navy blazer, a sunny-yellow tie of light, and a forecast that's
    // always clear. Hits burst into little sun and cloud icons. (Outro: his weather segment, winSkins.js)
    { name: 'FORECAST', swatch: 0x1a3a8a, fx: 0xffd23a, groups: AEG, rules: { aqua: { to: 226, sat: 1.1, val: 0.62 }, lime: { to: 50, sat: 1.1, val: 1.15 }, fish: { to: 44, sat: 0.9 } },
      pal: { outline: 0x060c26, deep: 0x1a3a8a, mid: 0x3a6ad8, light: 0xffd23a, core: 0xffffff, shade: 0x0a1640, void: 0x02040e },
      vfx: { hit: { shape: 'star', colors: [0xffd23a, 0xffffff, 0x8ab8f0], n: 7, glint: true } } },
    // TIDE POOL (arrived with him on the roster - free): his dome is a little tropical sea - turquoise water over sand, pink
    // coral, a starfish, a clownfish where the goldfish was - a white swimsuit with turquoise waves, a striped beach-towel
    // scarf, coral flippers, a scallop shell on his chest (drawn: shop_costumes.py). Bubbles and sea foam everywhere,
    // he rises out of a tide pool (SKIN_INTROS), its own outro (beachOutros.js)
    { name: 'TIDE POOL', sheetSet: 'tide', swatch: 0x2ad0d0, fx: 0xff7a5a, groups: AEG, rules: { lime: { to: 48, sat: 1.2, val: 1.15 } },
      pal: { outline: 0x0a2a48, deep: 0x0a8ab8, mid: 0x30c8e0, light: 0xf0d48a, core: 0xffffff, shade: 0x06304a, void: 0x02121c },
      vfx: { hit: { shape: 'bubble', colors: [0xffffff, 0x90f4f0, 0x30c8e0], n: 14, ring: 0x90f4f0, glint: true },
             aura: { motes: { colors: [0x90f4f0, 0xffffff, 0xff7a5a], rate: 5 } }, trail: 0x30c8e0 } },
    // SUNSET (SHOP): glass gone orange and magenta like the last hour of a summer day; his bubbles glow gold
    { name: 'SUNSET', sheetSet: 'sunset', shop: 'cos-sunset', swatch: 0xff8a3a, fx: 0xff5ab0, groups: AEG, rules: { aqua: { to: 24, sat: 1.0, val: 1.05 }, lime: { to: 322, sat: 0.9 }, fish: { to: 48, sat: 1.0, val: 1.1 } },
      pal: { outline: 0x3a0a14, deep: 0xc0401a, mid: 0xff8a3a, light: 0xffc87a, core: 0xffffff, shade: 0x4a1a1a, void: 0x140404 },
      vfx: { hit: { shape: 'bubble', colors: [0xffc87a, 0xff5ab0, 0xffffff], n: 8, ring: 0xff8a3a, glint: true } } },
    // MIDNIGHT (SHOP): his dome holds the night - stars, a crescent moon, its path on the water; navy glass, silver trim,
    // a starry scarf, and the goldfish has put on a nightcap
    { name: 'MIDNIGHT', sheetSet: 'midnight', shop: 'cos-midnight', swatch: 0x101a44, fx: 0x7a96ff, groups: AEG, rules: { aqua: { to: 232, sat: 1.0, val: 0.6 }, lime: { to: 268, sat: 0.5, val: 1.1 }, fish: { to: 44, sat: 0.9, val: 1.15 } },
      pal: { outline: 0x02040e, deep: 0x101a44, mid: 0x2a427a, light: 0x7a96ff, core: 0xfff4c8, shade: 0x060820, void: 0x010208 },
      vfx: { hit: { shape: 'star', colors: [0xfff4c8, 0x7a96ff, 0xffffff], n: 8, ring: 0x7a96ff, glint: true }, aura: { motes: { colors: [0xfff4c8, 0x7a96ff], rate: 7 } } } },
    // HOLO 2K (SHOP, legendary - Y2K): a see-through blue plastic dome with moulded ridges, a bubblegum-pink goldfish with a
    // star sticker, a holographic suit, a fuzzy pink boa with butterfly clips, platform sneakers (drawn: shop_costumes.py)
    { name: 'HOLO 2K', sheetSet: 'holo', shop: 'cos-holo', swatch: 0xff9ad8, fx: 0x9ae8ff, groups: AEG, rules: { lime: { to: 322, sat: 1.1, val: 1.15 } },
      pal: { outline: 0x1a1030, deep: 0x7a4ad8, mid: 0xff9ad8, light: 0x9ae8ff, core: 0xffffff, shade: 0x2a1840, void: 0x0a0614 },
      vfx: { hit: { shape: 'bubble', colors: [0xff9ad8, 0x9ae8ff, 0xd8a8ff, 0xffffff], n: 10, ring: 0xd8a8ff, glint: true, flash: true },
             aura: { motes: { colors: [0xff9ad8, 0x9ae8ff, 0xd8a8ff], rate: 5 } }, trail: 0xd8a8ff } },
    // AMBER (nesting dolls): his dome turned to Baltic amber with trapped bubbles and a fossil leaf, an ivory suit, a golden
    // goldfish, a scarf of folk paper-cut colours (drawn: shop_costumes.py)
    { name: 'AMBER', sheetSet: 'amber', shop: 'cos-amber', swatch: 0xe8a03a, fx: 0xffc860, groups: AEG, rules: { aqua: { to: 36, sat: 1.1, val: 1.0 }, lime: { to: 44, sat: 0.9 } },
      pal: { outline: 0x2a1404, deep: 0x8a4a10, mid: 0xe8a03a, light: 0xffd890, core: 0xfff4dc, shade: 0x2a1a0a, void: 0x0a0602 },
      vfx: { hit: { shape: 'shard', colors: [0xe8a03a, 0xffd890, 0xfff4dc], n: 10, ring: 0xffd890, glint: true },
             aura: { motes: { colors: [0xffd890, 0xe8a03a], rate: 6 } }, trail: 0xe8a03a } },
    // SCORCHED EARTH (Mason's drawing): a charcoal devil cooled out of lava - rock plates with molten cracks, curled lava
    // horns, a burning face-plate, lava soles, and a whip of a tail with an arrowhead that curls and cracks with every
    // swing (drawn: tools/sprites/aero_scorched.py). Heat glows off him, he stands in a little molten pool, embers rise,
    // lava drips off his tail, his footprints burn, and his hits burst into fire.
    { name: 'SCORCHED EARTH', sheetSet: 'scorched', swatch: 0xff6a1a, fx: 0xff8a1a,
      pal: { outline: 0x140808, deep: 0xb8320a, mid: 0xff7a1a, light: 0xffd23a, core: 0xfff4b0, shade: 0x2a0a06, void: 0x0a0202 },
      vfx: { hit: { shape: 'flame', colors: [0xffd23a, 0xff7a1a, 0xd8401a, 0xfff4b0], n: 10, ring: 0xff7a1a, sound: 'whoosh' },
             aura: { scorched: true }, trail: 0xff6a1a } },
    // AERO64: AERO as a real low-poly 3D model (Blender: tools/sprites/aero_3d.py) - a see-through glass fishbowl with
    // the goldfish swimming inside, a chunky white suit, big round aqua gloves and moon boots, a leaf scarf; smooth
    // Gouraud shading like a 64-bit game. Spinning 3D gems and stars for hits, a crystal arrival, its own outro
    { name: 'AERO64', sheetSet: 'n64', n64: true, swatch: 0x5ad8ff, fx: 0x5ad8ff,
      pal: { outline: 0x101830, deep: 0x1aa8e0, mid: 0x5ad8ff, light: 0xffe848, core: 0xffffff, shade: 0x0a3a6a, void: 0x02081a },
      vfx: { hit: { shape: 'poly', colors: [0x5ad8ff, 0xffe848, 0x8ae83a], n: 9, ring: 0x5ad8ff, glint: true },
             aura: { motes: { colors: [0x5ad8ff, 0xffe848, 0xff6a10], rate: 9, shape: 'polygem' } }, trail: 0x5ad8ff } },
  ],
  'mr-wake': [
    { name: 'CRIMSON', swatch: 0x651b3a },
    { name: 'TIDE', swatch: 0x1b8a8a, fx: 0x3ad0b0, groups: MW, rules: { robe: { to: 182 }, magic: { to: 160 } } },
    { name: 'GILDED', swatch: 0xb8862b, fx: 0xf0a040, groups: MW, rules: { robe: { to: 38 }, magic: { to: 28 } } },
    { name: 'GHOST', swatch: 0xc9c4dc, fx: 0x9ad8f0, groups: MW, rules: { robe: { sat: 0.12, val: 2.4 }, cloth: { sat: 0.4, val: 1.6 }, magic: { to: 190 } } },
    // THIRTEEN (sold in LOST): his colours - a blood-red robe, pale grey magic, a cloak gone dark as the hour
    { name: 'THIRTEEN', shop: 'cos-thirteen', swatch: 0x8a0e18, fx: 0xd2d0cc, groups: MW, rules: { robe: { to: 356, sat: 1.15, val: 0.8 }, magic: { sat: 0.06, val: 1.5 }, cloth: { sat: 0.1, val: 0.7 } } },
    { name: 'VENOM', swatch: 0x3f9a2a, fx: 0x9be564, groups: MW, rules: { robe: { to: 112 }, magic: { to: 84 } } },
    // overgrown with roses, and his staff is a giant tulip (pre-drawn sheet, see mrWake.costumeSheets)
    { name: 'ROSEBUD', swatch: 0xd6336c, fx: 0xff7aa8, sheetSet: 'roses', style: 'rose',
      pal: { outline: 0x3a0412, deep: 0x9a1240, mid: 0xd6336c, light: 0xff7aa8, core: 0xffc8da, shade: 0x1d3d1e, void: 0x0a1a0c } },
    { name: 'NOBLE', swatch: 0x24357a, fx: 0xf3c358, groups: MW, rules: { robe: { to: 228 }, magic: { to: 45 }, cloth: { to: 220 } } },
    // 1-BIT: the third of the monochrome-handheld set - black and white, a white outline, black lines where
    // his parts meet; his orb, pool and Undertow glitch in pixels and he talks like a terminal
    { name: '1-BIT', swatch: 0xf4f4f0, fx: 0xf4f4f0, groups: { all: { center: 0 } }, rules: { all: { ramp: [0x0e0e10, 0xf4f4f0], lo: 0.05, hi: 0.27 } }, outline: 0xf4f4f0, edges: { color: 0x0e0e10, diff: 0.16, rim: true }, style: 'onebit',
      pal: { outline: 0xf4f4f0, deep: 0x0e0e10, mid: 0xf4f4f0, light: 0x2a2a2e, core: 0xf4f4f0, shade: 0x0e0e10, void: 0x050506 } },
    // NEON: straight out of the Neon Arcade - hot pink robe, electric cyan gem, hits that burst into neon pixels
    { name: 'NEON', swatch: 0xff4fd8, fx: 0x4ff0ff, groups: MW, rules: { robe: { to: 318, sat: 1.25, val: 1.6 }, magic: { to: 186, sat: 1.1, val: 1.25 }, cloth: { to: 262, sat: 1.4, val: 1.2 }, wood: { to: 300, sat: 0.9 } },
      vfx: { hit: { shape: 'pixel2', colors: [0xff4fd8, 0x4ff0ff, 0xffffff, 0xb46bff], n: 9, ring: 0x4ff0ff } } },
    // CREATURE FEATURE: the monster from a 1950s black-and-white picture - every colour turned to silver-screen grey,
    // black lines where his parts meet. Hits splash grey sea foam. (Outro: he rises out of the harbour, winSkins.js)
    { name: 'CREATURE FEATURE', swatch: 0x8a8a8a, fx: 0xe8e8e8, groups: { all: { center: 0 } }, rules: { all: { ramp: [0x0a0a0a, 0x262626, 0x444444, 0x666666, 0x8a8a8a, 0xb0b0b0, 0xd4d4d4, 0xf4f4f4], lo: 0.04, hi: 0.75 } },
      outline: 0x0a0a0a, edges: { color: 0x0a0a0a, diff: 0.18 },
      pal: { outline: 0x0a0a0a, deep: 0x444444, mid: 0x8a8a8a, light: 0xe8e8e8, core: 0xffffff, shade: 0x262626, void: 0x050505 },
      vfx: { hit: { shape: 'drop', colors: [0xe8e8e8, 0x8a8a8a, 0xffffff], n: 10 } } },
    // ---- SHOP costumes
    // VAMPIRE: a midnight count - black-crimson robe, a blood-red gem, silver where the wood was; his hits scatter bats
    { name: 'VAMPIRE', sheetSet: 'vampire', shop: 'cos-vampire', swatch: 0x5a0a1a, fx: 0xe0283a, groups: MW, rules: { robe: { to: 350, sat: 1.15, val: 0.55 }, magic: { to: 356, sat: 1.2, val: 1.15 }, cloth: { to: 330, sat: 0.6, val: 0.45 }, wood: { sat: 0.1, val: 1.3 } },
      vfx: { hit: { shape: 'bat', colors: [0x16101c, 0x5a0a1a, 0xe0283a], n: 6, sparks: [0xe0283a, 0xffffff] } } },
    // SAKURA: cherry-blossom pink robes, a white-pink gem; petals fall wherever he hits
    { name: 'SAKURA', sheetSet: 'sakura', shop: 'cos-sakura', swatch: 0xffa8c8, fx: 0xffd0e0, groups: MW, rules: { robe: { to: 334, sat: 0.55, val: 1.9 }, magic: { to: 340, sat: 0.4, val: 1.3 }, cloth: { to: 300, sat: 0.9, val: 1.3 }, wood: { to: 18, sat: 0.7, val: 0.8 } },
      vfx: { hit: { shape: 'sakura', colors: [0xffc8dc, 0xffffff, 0xff8ab0], n: 8 } } },
    // PLAGUE DOCTOR: a black coat, leather hat and gloves, a long beaked mask with green-glass goggles; the staff carries
    // a caged lantern of sickly green fire. Hits puff out green miasma
    { name: 'PLAGUE DOCTOR', sheetSet: 'plague', shop: 'cos-plague', swatch: 0x1a2a1e, fx: 0x5aff6a, groups: MW, rules: { robe: { to: 150, sat: 0.25, val: 0.42 }, magic: { to: 118, sat: 1.1, val: 1.15 }, cloth: { to: 28, sat: 0.9, val: 1.1 }, wood: { to: 20, sat: 0.3, val: 0.6 } },
      vfx: { aura: { plagueRegalia: true }, hit: { shape: 'smoke', colors: [0x5aff6a, 0x2a8a3a, 0xc8ffb0], n: 14, sparks: [0x5aff6a, 0xe0c890] } } },
    // ---- MILESTONES: "The Abyss Answers". Every KO drags him deeper into the sea, until the
    // ocean itself crowns him.
    { name: 'RIPTIDE', milestone: 1, swatch: 0x2a8ad0, fx: 0x7ad0ff,
      lore: 'The tide turns. His cloak is soaked through with sea water.',
      groups: MW, rules: { robe: { to: 192, sat: 1.0, val: 1.4 }, magic: { to: 186 }, cloth: { to: 200, val: 1.25 } },
      vfx: { hit: { shape: 'drop', colors: [0x7ad0ff, 0xc8f0ff, 0x2a8ad0], n: 10 } } },
    { name: 'DEEPWATER', milestone: 2, swatch: 0x14306a, fx: 0x5ff0f0,
      lore: 'Pulled under. Bubbles stream from him as the gem learns to glow in the dark.',
      groups: MW, rules: { robe: { to: 224, sat: 1.0, val: 0.72 }, magic: { to: 182, val: 1.25 }, cloth: { to: 226, val: 0.8 } },
      vfx: { hit: { shape: 'bubble', colors: [0x5ff0f0, 0xc8f0ff], n: 8, ring: 0x5ff0f0, drops: true },
             aura: { bubbles: { colors: [0x5ff0f0, 0xc8f0ff], rate: 10 } } } },
    { name: "ANGLER'S PACT", milestone: 3, swatch: 0x0d3a36, fx: 0xd8ff6a,
      lore: 'In the black trench he strikes a pact. His staff becomes a lure; his skin, a lantern.',
      groups: MW, rules: { robe: { to: 172, sat: 0.9, val: 0.45 }, magic: { to: 72, sat: 1.1, val: 1.3 }, cloth: { to: 180, val: 0.6 }, wood: { to: 160, sat: 0.35, val: 0.8 }, staff: { hue: 150, satAdd: 0.22, val: 1.1 } },
      vfx: { hit: { shape: 'whirl', colors: [0xd8ff6a, 0x5ff0d0], n: 1, bubbles: true, ring: 0x5ff0d0 },
             aura: { bubbles: { colors: [0x5ff0d0, 0xd8ff6a], rate: 8 }, spots: { colors: [0x5ff0d0, 0xd8ff6a], n: 7 } } } },
    { name: 'TIDEFATHER', milestone: 4, swatch: 0x0a2a48, fx: 0x5ff0e6,
      lore: 'The abyss answers. Crowned in coral, the ocean itself moves when he does.',
      groups: MW, rules: { robe: { ramp: ABYSS_RAMP, lo: 0.08, hi: 0.5 }, magic: { to: 176, sat: 0.9, val: 1.35 }, cloth: { to: 214, val: 0.55 }, wood: { to: 44, sat: 1.1, val: 1.35 }, staff: { ramp: GOLD_RAMP.slice(1, 7), lo: 0.12, hi: 0.36 } },
      outline: 0x1f8f9a,
      vfx: { hit: { shape: 'drop', colors: [0x5ff0e6, 0xffffff, 0x1c6288], n: 14, ring: 0x5ff0e6, ring2: 0xffffff, whirl: true, bubbles: true, flash: true },
             aura: { ribbons: { colors: [0x5ff0e6, 0xb8fff4] }, coral: [0xff8a7a, 0xf3c358], bubbles: { colors: [0x5ff0e6, 0xffffff], rate: 5 } },
             trail: 0x5ff0e6 } },
    // TEATIME (nesting dolls): a red tartan cloak, a tartan hat band, a monocle, and a porcelain teapot - steam and all - for
    // the gem on his staff (drawn: shop_costumes.py)
    { name: 'TEATIME', sheetSet: 'teatime', shop: 'cos-teatime', swatch: 0x1a2a6a, fx: 0xd8203a, groups: MW, rules: { robe: { to: 224, sat: 1.0, val: 0.75 }, magic: { to: 356, sat: 1.2 }, cloth: { to: 220 } },
      pal: { outline: 0x060a1e, deep: 0x1a2a6a, mid: 0xd8203a, light: 0xf4f0e8, core: 0xffffff, shade: 0x101634, void: 0x04060e },
      vfx: { hit: { shape: 'drop', colors: [0xb8743a, 0xf4f0e8, 0xd8203a], n: 10, ring: 0xf4f0e8 },
             aura: { motes: { colors: [0xf4f0e8, 0xd8dce8], rate: 7 } }, trail: 0xd8203a } },
  ],
};

// Appended so existing saves and costume indices remain stable. This is a palette swap, not a redraw.
SKINS['hero-knight'].push({
  name: 'HYLIAN HERO', masterSword: true, swatch: 0x368647, fx: 0x8eeeff, groups: HK,
  rules: { suit: { to: 123, sat: 2.2, satAdd: .1, val: 1.12 },
    sash: { to: 29, sat: 1.1, val: .9 }, white: { hue: 46, satAdd: .55, val: 1.08 } },
  lore: 'Green cloth, golden highlights, and a little fairy who never leaves her side.',
  vfx: { aura: { fairy: true } },
});

// New costumes append to preserve saved skin indices.
SKINS['last-seen'].push({name:'BROKEN BUNNY',sheetSet:'bunny',swatch:0x559d98,fx:0xa7dfc7,
 lore:'The teal rabbit suit was sealed in the service room. Its jaw still moves when the power is off.',
 pal:{outline:0x0b1c22,deep:0x23494b,mid:0x559d98,light:0xb4dfcb,core:0xfff1cc,shade:0x142a30,void:0x03090e},
 vfx:{hit:{shape:'scrap',colors:[0x6da69c,0xd2c8aa,0x4b394f],n:9},seenHit:{shape:'scrap',colors:[0x6da69c,0xb8c8b5,0x754d3b],n:10},seen:{drips:[0x324d49,0x6a4438],tuft:0x559d98,sparks:[0xd2dbc0,0x9ac9bc],smoke:0x0c2125}}});
SKINS['soul-summoner'].push({name:'ORRERY',sheetSet:'orrery',shop:'cos-orrery',swatch:0xe0ba6d,fx:0x95ebcf,
 lore:'A walking clockwork observatory. Brass astrolabes orbit a glass soul, beneath a cloak of stained-glass constellations.',
 pal:{outline:0x14212c,deep:0x30565c,mid:0x4b9e98,light:0x95ebcf,core:0xffefb0,shade:0x283b40,void:0x08131c},
 vfx:{hit:{shape:'star',colors:[0xe0ba6d,0x95ebcf,0xffefb0],n:10,ring:0xe0ba6d,glint:true},trail:0x95ebcf,aura:{orrery:true},minion:{armor:{to:175,sat:.6,val:1.1},flame:{to:40,sat:.6,val:1.2}}}});

SKINS['hero-knight'].push({name:'PRISM REGENT',sheetSet:'prism',shop:'cos-prism',swatch:0xc8d8f4,fx:0x98eee2,
 lore:'A sovereign cut from living crystal: a faceted diadem, a spectral blade and a court of orbiting glass shards.',
 pal:{outline:0x151932,deep:0x4a496e,mid:0x8b9cce,light:0xb5f3e9,core:0xffe6fc,shade:0x2a2f52,void:0x0b1023},
 vfx:{hit:{shape:'star',colors:[0xa2eee7,0xe4b5f5,0xfff3c2],n:11,glint:true,ring:0xc2d8f8},trail:0xc6e7ff,aura:{prism:true}}});
// THE ARTIST (free; made for BOSS FIGHTS > SMUDGE, who gives it its own fight): a paint-spattered cream smock, a stained
// hat band, his staff turned into a giant paintbrush dripping red; hits splash paint, he leaves a trail of colour
SKINS['mr-wake'].push({ name: 'THE ARTIST', sheetSet: 'artist', style: 'artist', swatch: 0xf0e4c8, fx: 0xff2a4a, artist: true,
  lore: 'He swapped his gem for a brush and his robe for a smock. Somewhere a nine-year-old with a bucket on his head heard about it and took it personally.',
  pal: { outline: 0x2a1a12, deep: 0x8a2030, mid: 0xff2a4a, light: 0xffd0d8, core: 0xffffff, shade: 0x4a2a1a, void: 0x1a0a08 },
  vfx: { hit: { shape: 'drop', colors: [0xff2a4a, 0x2a8aff, 0xffd400, 0x2ad060], n: 12, ring: 0xffd400 }, trail: 0xff2a4a, aura: { motes: { colors: [0xff2a4a, 0x2a8aff, 0xffd400, 0x2ad060], rate: 8 } } } });
SKINS['mr-wake'].push({name:'ABYSSAL CHOIR',sheetSet:'choir',shop:'cos-choir',swatch:0x74d6cc,fx:0x8cebd4,
 lore:'A drowned cathedral given legs. Lantern bells drift around a bronze reliquary mask; every spell carries a ring of deep-sea light.',
 pal:{outline:0x091b29,deep:0x1e4356,mid:0x4c8991,light:0x8cebd4,core:0xf4e7ba,shade:0x143041,void:0x030e1c},
 vfx:{hit:{shape:'ring',colors:[0x8cebd4,0xd9c797,0xb5e8ff],n:10,ring:0x8cebd4},trail:0x6cc7c4,aura:{choir:true}}});

// Theme packs extend existing free skins without changing their positions in saved selections.
for(const u of SKIN_UPGRADES){
  const skin=SKINS[u.fighter].find(s=>s.name===u.name);
  skin.theme=u.key;skin.lore=u.lore;
  skin.vfx={...skin.vfx,hit:{shape:u.shape,colors:[u.light,u.mid,0xffffff],n:8,glint:true},aura:{...skin.vfx?.aura,theme:u.key},...(u.trail?{trail:u.trail}:{})};
}

import { getKOs, MILESTONE_KOS, owns } from '../progress.js';

// Miracle shop costume; its established skin index is preserved.
SKINS['soul-summoner'].push({name:'JUDGMENT',shop:'cos-judgment',sheetSet:'judgment',theme:'judgment',swatch:0x7cddff,fx:0x36d9ff,
 lore:'Bone-white armour, a midnight-blue cloak and one bright eye. Some souls refuse to let the last word be spoken.',
 pal:{outline:0x101929,deep:0x194780,mid:0x268bcd,light:0x65e6ff,core:0xf6fdff,shade:0x203457,void:0x050a15},
 vfx:{aura:{judgment:true},hit:{shape:'pixel2',colors:[0xf4f8ff,0x49dfff,0x6f91c8],n:10,ring:0x42d9ff},trail:0x78dfff,minion:{armor:{to:210,sat:.18,val:1.5},gold:{to:205,sat:.15,val:1.3},flame:{to:190,sat:.6,val:1.3},eyes:{to:185,sat:1,val:1.5}}}});

SKINS['young-link']=[{name:'DEFAULT',swatch:0x3b9c37},{name:'METALLIC BLUE',swatch:0x5a91dc,groups:{clothes:{h:[80,165],s:[.35,1],center:120}},rules:{clothes:{ramp:[0x101c36,0x213b68,0x365b98,0x638ec2,0x9bc5ec,0xe1f2ff],lo:.1,hi:.95}}}];
SKINS['young-link'].push({name:'SHADOW LINK',solidLinkEyes:true,swatch:0x352c46,groups:{eyes:{h:[208,220],s:[.6,1],v:[.25,.95],center:214},all:{center:0}},rules:{eyes:{ramp:[0x481021,0x96223e,0xf54c66],lo:0,hi:1},all:{ramp:[0x080810,0x181421,0x2d2639,0x4c425b,0x71677f,0xaaa2b5,0xd4cfde],lo:.03,hi:1}}});


// Free Fists palettes share the original pixels across every movement and attack strip.
const FISTS_GROUPS={cloth:{h:[330,360],s:[.35,1],v:[.15,1],center:350},clothWarm:{h:[0,14],s:[.35,1],v:[.15,1],center:4},gloves:{h:[208,238],s:[.35,1],v:[.15,1],center:220}};
const FISTS_AZURE=[0x112345,0x1b3d70,0x285ba3,0x4285d0,0x83b9f0];
const FISTS_VIOLET=[0x251334,0x45215d,0x69378d,0x9b5fbc,0xd09ce5];
SKINS.fists=[{name:'DEFAULT',swatch:0xc92a44},
 {name:'AZURE',swatch:0x4285d0,fx:0xffd568,groups:FISTS_GROUPS,rules:{cloth:{ramp:FISTS_AZURE,lo:.12,hi:.95},clothWarm:{ramp:FISTS_AZURE,lo:.12,hi:.95},gloves:{ramp:[0x624215,0xa27124,0xd7a83f,0xffdc7b,0xfff2bf],lo:.12,hi:.95}}},
 {name:'PHANTOM',swatch:0x9b5fbc,fx:0x78f0c5,groups:FISTS_GROUPS,rules:{cloth:{ramp:FISTS_VIOLET,lo:.12,hi:.95},clothWarm:{ramp:FISTS_VIOLET,lo:.12,hi:.95},gloves:{ramp:[0x123d38,0x246b5c,0x3caa8c,0x79e7bd,0xc8ffe4],lo:.12,hi:.95}}}
];

export function skinsFor(id) { return SKINS[id] || [{ name: 'DEFAULT', swatch: 0xffffff }]; }
export function skinInfo(id, i) { const s = skinsFor(id); return s[((i || 0) % s.length + s.length) % s.length]; }

function rgb2hsv(r, g, b) {
  r /= 255; g /= 255; b /= 255;
  const mx = Math.max(r, g, b), mn = Math.min(r, g, b), d = mx - mn;
  let h = 0;
  if (d) h = mx === r ? ((g - b) / d) % 6 : mx === g ? (b - r) / d + 2 : (r - g) / d + 4;
  return [(h * 60 + 360) % 360, mx ? d / mx : 0, mx];
}
function hsv2rgb(h, s, v) {
  const c = v * s, x = c * (1 - Math.abs(((h / 60) % 2) - 1)), m = v - c;
  const [r, g, b] = h < 60 ? [c, x, 0] : h < 120 ? [x, c, 0] : h < 180 ? [0, c, x] : h < 240 ? [0, x, c] : h < 300 ? [x, 0, c] : [c, 0, x];
  return [Math.round((r + m) * 255), Math.round((g + m) * 255), Math.round((b + m) * 255)];
}
const inRange = (val, r) => !r || (val >= r[0] && val <= r[1]);

function recolorFn(skin) {
  const cache = new Map();
  return (r, g, b) => {
    const k = (r << 16) | (g << 8) | b;
    if (cache.has(k)) return cache.get(k);
    let out = [r, g, b];
    const [h, s, v] = rgb2hsv(r, g, b);
    for (const [name, grp] of Object.entries(skin.groups)) {
      if (!inRange(h, grp.h) || !inRange(s, grp.s) || !inRange(v, grp.v)) continue;
      const rule = skin.rules[name];
      if (rule && rule.ramp) {                            // remap by brightness onto a fixed colour ramp (e.g. solid gold)
        const k = Math.min(1, Math.max(0, (v - (rule.lo ?? 0.05)) / ((rule.hi ?? 0.95) - (rule.lo ?? 0.05))));
        const c = rule.ramp[Math.min(rule.ramp.length - 1, Math.floor(k * rule.ramp.length))];
        out = [(c >> 16) & 255, (c >> 8) & 255, c & 255];
      } else if (rule) {
        const nh = rule.hue !== undefined ? rule.hue : rule.to !== undefined ? (h + rule.to - grp.center + 720) % 360 : h;
        const ns = Math.min(1, Math.max(0, s * (rule.sat ?? 1) + (rule.satAdd || 0)));
        const nv = Math.min(1, v * (rule.val ?? 1));
        out = hsv2rgb(nh, ns, nv);
      }
      break;
    }
    cache.set(k, out);
    return out;
  };
}

// The texture key of `key` recoloured with skin i of fighter `id` (built on first use).
export function skinTexture(scene, key, id, i) {
  const skin = skinInfo(id, i);
  if (!skin.rules || !key) return key;
  return recolorTexture(scene, key, key + '@' + skin.name, skin);
}

// The minion a milestone costume raises: Soul Summoner's soul sheet with its flame recoloured.
export function minionTexture(scene, id, i) {
  const skin = skinInfo(id, i), m = (skin.vfx && skin.vfx.minion) || (skin.groups === SS && skin.rules);   // milestone souls, or the costume's own colours
  if (!m || !scene.textures.exists('soul_minion')) return null;
  return recolorTexture(scene, 'soul_minion', 'soul_minion@' + skin.name, { groups: SS, rules: m });
}

// Pixels on a boundary between two clearly different colours of the ORIGINAL art (the lighter side of
// the boundary, so lines stay 1 px), and with rim: true every pixel touching transparency. Used by the
// monochrome costumes, where recolouring alone would merge neighbouring parts into one white blob.
function findEdges(p, W, H, fw, fh, opt) {
  const n = W * H, lum = new Float32Array(n), hue = new Float32Array(n), sat = new Float32Array(n), op = new Uint8Array(n), out = new Uint8Array(n);
  for (let i = 0; i < n; i++) {
    op[i] = p[i * 4 + 3] > 200 ? 1 : 0;
    if (!op[i]) continue;
    const [h, s, v] = rgb2hsv(p[i * 4], p[i * 4 + 1], p[i * 4 + 2]); lum[i] = v; hue[i] = h; sat[i] = s;
  }
  for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
    const i = y * W + x; if (!op[i]) continue;
    const fx = x % fw, fy = y % fh;
    for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
      const nx = fx + dx, ny = fy + dy;
      if (nx < 0 || ny < 0 || nx >= fw || ny >= fh) continue;
      const j = i + dy * W + dx;
      if (!op[j]) { if (opt.rim) out[i] = 1; continue; }
      const dh = Math.min(Math.abs(hue[i] - hue[j]), 360 - Math.abs(hue[i] - hue[j]));
      const different = Math.abs(lum[i] - lum[j]) > opt.diff || (sat[i] > 0.25 && sat[j] > 0.25 && dh > 40) || Math.abs(sat[i] - sat[j]) > 0.3;
      if (different && lum[i] >= lum[j]) out[i] = 1;
    }
  }
  return out;
}

function recolorTexture(scene, key, nk, skin) {
  const tm = scene.textures;
  if (tm.exists(nk)) return nk;
  const src = tm.get(key), f0 = src.get(0);
  const packed=!!src.customData.mobileAtlas && !skin.edges && skin.outline===undefined && !skin.masterSword;
  const img=src.customData.mobileAtlas&&!packed?expandPackedTexture(src):src.getSourceImage();
  const cv = document.createElement('canvas');
  cv.width = img.width; cv.height = img.height;
  const ctx = cv.getContext('2d');
  ctx.drawImage(img, 0, 0);
  const data = ctx.getImageData(0, 0, cv.width, cv.height), p = data.data, fn = recolorFn(skin);
  const edge = skin.edges ? findEdges(p, cv.width, cv.height, f0.realWidth, f0.realHeight, skin.edges) : null;
  for (let n = 0; n < p.length; n += 4) {
    if (!p[n + 3]) continue;
    const [r, g, b] = fn(p[n], p[n + 1], p[n + 2]);
    p[n] = r; p[n + 1] = g; p[n + 2] = b;
  }
  if (skin.masterSword) for (const [x,y,color] of MASTER_SWORD_PATCHES[key] || []) {
    const n=(y*cv.width+x)*4;p[n]=(color>>16)&255;p[n+1]=(color>>8)&255;p[n+2]=color&255;p[n+3]=255;
  }
  if (edge) { const c = skin.edges.color; for (let n = 0; n < edge.length; n++) if (edge[n]) { p[n * 4] = (c >> 16) & 255; p[n * 4 + 1] = (c >> 8) & 255; p[n * 4 + 2] = c & 255; } }
  if (skin.outline !== undefined) {                      // 1 px outline around the silhouette, inside each frame
    const W = cv.width, H = cv.height, fw = f0.realWidth, fh = f0.realHeight, o = skin.outline;
    const a = new Uint8Array(W * H);
    for (let n = 0; n < W * H; n++) a[n] = p[n * 4 + 3] > 0 ? 1 : 0;
    for (let y = 0; y < H; y++) {
      for (let x = 0; x < W; x++) {
        if (a[y * W + x]) continue;
        const fx = x % fw, fy = y % fh;
        if ((fx > 0 && a[y * W + x - 1]) || (fx < fw - 1 && a[y * W + x + 1]) || (fy > 0 && a[(y - 1) * W + x]) || (fy < fh - 1 && a[(y + 1) * W + x])) {
          const n = (y * W + x) * 4; p[n] = (o >> 16) & 255; p[n + 1] = (o >> 8) & 255; p[n + 2] = o & 255; p[n + 3] = 255;
        }
      }
    }
  }
  if(skin.solidLinkEyes){
    const eyes=YOUNG_LINK_EYES[key];
    if(eyes)for(let i=0;i<eyes.length;i++){
      const frame=src.get(i),trim=frame.data.spriteSourceSize;
      for(const [x,y] of eyes[i]){const xx=packed?frame.cutX+x-trim.x:frame.cutX+x,yy=packed?frame.cutY+y-trim.y:frame.cutY+y,n=(yy*cv.width+xx)*4;p[n]=255;p[n+1]=0;p[n+2]=0;}
    }
  }
  ctx.putImageData(data, 0, 0);
  if(packed)copyPackedFrames(tm,nk,cv,src);
  else tm.addSpriteSheet(nk, cv, { frameWidth: f0.realWidth, frameHeight: f0.realHeight });
  if (src.has('portrait')) { const pf = src.get('portrait'); tm.get(nk).add('portrait', 0, pf.cutX, pf.cutY, pf.cutWidth, pf.cutHeight); }
  return nk;
}

// All of a fighter's sheets for one skin: { idle, juggle, walk, ... } -> recoloured texture keys.
export function skinSheets(scene, def, i) {
  const set = skinInfo(def.id, i).sheetSet;
  if (set && def.costumeSheets && def.costumeSheets[set]) {const out={...def.costumeSheets[set]},anim=PREMIUM_ANIMS[def.id+':'+skinInfo(def.id,i).name];if(anim?.idleKey)out.idle=anim.idleKey;return out;}   // a costume with its own drawn strips
  const out = {};
  for (const [k, key] of Object.entries(def.sheets)) out[k] = skinTexture(scene, key, def.id, i);
  return out;
}

// ---- ability palettes: the colours a fighter's specials, projectiles and Limit are drawn in.
// The default costume keeps the fighter's own palette (def.pal); every other costume derives one from
// its signature colour (skin.fx) so fireballs, bolts, rings and beams match the outfit.
// keys: outline (darkest), deep, mid, light, core (brightest), shade and void (very dark, for pools/abysses)
export function paletteFor(def, i) {
  const skin = skinInfo(def.id, i);
  if (skin.pal) return skin.pal;                                   // special costumes pick their own
  if (!(i % skinsFor(def.id).length) || skin.fx === undefined) return def.pal;
  const c = skin.fx, [h, sat, v] = rgb2hsv((c >> 16) & 255, (c >> 8) & 255, c & 255);
  const hex = (hh, ss, vv) => { const [r, g, b] = hsv2rgb(hh, Math.max(0, Math.min(1, ss)), Math.max(0, Math.min(1, vv))); return (r << 16) | (g << 8) | b; };
  return {
    outline: hex(h, sat + 0.2, 0.16), deep: hex(h, sat + 0.15, Math.max(0.35, v * 0.55)), mid: hex(h, sat, v * 0.8),
    light: c, core: hex(h, sat * 0.3, 1), shade: hex(h, sat + 0.1, 0.25), void: hex(h, sat + 0.3, 0.08),
  };
}

// Milestone costumes are locked until the fighter has enough KOs (see progress.js).
export function skinTier(id, i) { return skinInfo(id, i).milestone || 0; }
export function skinUnlocked(id, i) { const sk = skinInfo(id, i); return sk.shop ? owns(sk.shop) : getKOs(id) >= MILESTONE_KOS[skinTier(id, i)]; }   // shop costumes: once bought
// next unlocked skin index from i in direction dir (+1 / -1), i itself if it's unlocked and dir is 0
export function stepSkin(id, i, dir) {
  const n = skinsFor(id).length;
  let s = ((i % n) + n) % n;
  if (!dir && skinUnlocked(id, s)) return s;
  for (let k = 0; k < n; k++) { s = (((s + (dir || 1)) % n) + n) % n; if (skinUnlocked(id, s)) return s; }
  return 0;
}

// Give every player a skin; two players on the same fighter never share one (and nobody gets a locked one).
export function resolveSkins(picks, wanted) {
  const used = {}, out = [];
  picks.forEach((id, slot) => {
    const n = skinsFor(id).length;
    let s = ((wanted[slot] || 0) % n + n) % n;
    used[id] = used[id] || new Set();
    if (!skinUnlocked(id, s)) s = stepSkin(id, s, 1);
    for (let k = 0; k < n && (used[id].has(s) || !skinUnlocked(id, s)); k++) s = (s + 1) % n;
    used[id].add(s); out.push(s);
  });
  return out;
}
// THE DEVOTED (WIP test fighter): his look changes with his sludge stage instead (devoted.js sludgeSheets)
// Costumes are recolours (DVG groups), applied to every sludge stage's sheets (fighterDevoted.js setSludge).
const DVG = {
  shirt: { h: [34, 52], s: [0.42, 1], v: [0.18, 1], center: 44 },      // the mustard shirt and its brown stripes
  hair: { h: [36, 54], s: [0.12, 0.41], v: [0.4, 1], center: 46 },     // his ashy-blond hair
  skin: { h: [16, 32], s: [0.1, 0.32], v: [0.6, 1], center: 25 },
  pants: { h: [225, 265], s: [0.1, 0.24], v: [0.2, 0.4], center: 240 },
  wing: { h: [275, 315], s: [0.3, 1], v: [0.08, 0.4], center: 290 },   // the purple sheen in his sludge and DROWNED's wing
};
SKINS['devoted'] = [
  { name: 'DEFAULT', swatch: 0xd2d2ca },
  // ZEALOT: a blood-red shirt, black hair
  { name: 'ZEALOT', swatch: 0xa01828, fx: 0xd8304a, groups: DVG, rules: { wing: { to: 352, sat: 1.2, val: 1.3 }, shirt: { to: 354, sat: 1.15, val: 0.85 }, hair: { to: 250, sat: 0.3, val: 0.32 } },
    vfx: { hit: { shape: 'spark', colors: [0xd8304a, 0x1a1418, 0xf0dccc], n: 8 } } },
  // PALE PILGRIM: bleached white shirt and hair, grey trousers - he's been out in the sun a long time
  { name: 'PALE PILGRIM', swatch: 0xf0ece0, fx: 0xe8e4d8, groups: DVG, rules: { wing: { sat: 0.1, val: 2.6 }, shirt: { sat: 0.12, val: 1.18 }, hair: { sat: 0.08, val: 1.15 }, skin: { sat: 0.5, val: 1.04 }, pants: { sat: 0.2, val: 1.5 } } },
  // MIDNIGHT MASS: a violet shirt, red hair
  { name: 'MIDNIGHT MASS', swatch: 0x6a2aa8, fx: 0x9a4aff, groups: DVG, rules: { wing: { sat: 1.2, val: 1.5 }, shirt: { to: 274, sat: 1.1, val: 0.8 }, hair: { to: 12, sat: 2.2, val: 0.85 }, pants: { to: 262, sat: 1.6 } } },
  // ROTWOOD: a moss-green shirt, dark brown hair, sickly skin
  { name: 'ROTWOOD', swatch: 0x5a7a2a, fx: 0x8ab04a, groups: DVG, rules: { wing: { to: 96, sat: 0.9, val: 1.2 }, shirt: { to: 92, sat: 0.9, val: 0.85 }, hair: { to: 28, sat: 1.6, val: 0.5 }, skin: { to: 62, sat: 0.7, val: 0.92 } } },
  // CHOIRBOY: a sky-blue shirt, platinum hair, navy trousers
  // MAD MURDER: its own drawing (tools/sprites/devoted_draw.py --set murder): a grimy white shirt soaked in blood,
  // a smiling mask with a crack through it and one wild eye staring out
  { name: 'MAD MURDER', sheetSet: 'murder', swatch: 0x8e1a1e, fx: 0xc8202a, pal: { outline: 0x1a0608, deep: 0x3a0608, mid: 0x861418, light: 0xe4ddce, core: 0xffffff, shade: 0x0e0204, void: 0x000000 },
    vfx: { hit: { shape: 'spark', colors: [0xc8202a, 0x3a0608, 0xe4ddce], n: 10 } } },
  // CARTRIDGE: an original low-poly 64-bit-era adventurer (devoted_draw.py --set cartridge): flat-shaded polygons, a teal
  // jacket with a yellow zig-zag, purple trousers, orange boots, a blocky orange ponytail; her sludge is corrupted data
  // n64: everything the game draws for her (demons, tree, book, wheel, sludge, meter, Limit) comes out N64-style (n64Draw.js)
  { name: 'CARTRIDGE', sheetSet: 'cartridge', n64: true, swatch: 0x2ac8c0, fx: 0x20e8ff, pal: { outline: 0x10101a, deep: 0x3a1070, mid: 0x109098, light: 0x8af4ea, core: 0xffffff, shade: 0x0c0418, void: 0x000000 },
    vfx: { hit: { shape: 'poly', colors: [0x20e8ff, 0xff3ad8, 0xffe848], n: 9, ring: 0x20e8ff, glint: true }, aura: { motes: { colors: [0x20e8ff, 0xff3ad8, 0xffe848], rate: 9, shape: 'polygem' } } } },
  // HOLLOW BRIDE: an abandoned bride (--set bride): lace dress, torn veil, black hair, black tears, a bouquet of dead roses
  { name: 'HOLLOW BRIDE', sheetSet: 'bride', swatch: 0xf6f2e6, fx: 0xd6d0c2, pal: { outline: 0x0a0810, deep: 0x5a1420, mid: 0xb8b2a4, light: 0xf6f2e6, core: 0xffffff, shade: 0x050408, void: 0x000000 },
    vfx: { hit: { shape: 'sakura', colors: [0x5a1420, 0xf6f2e6, 0x7a2030], n: 9 }, aura: { motes: { colors: [0xf6f2e6, 0x5a1420], rate: 12 } } } },
  // EMBER SAINT: a burning martyr (--set ember): charred skin with glowing cracks, crimson robe, hair of fire, a gold halo
  { name: 'EMBER SAINT', sheetSet: 'ember', swatch: 0xff6a10, fx: 0xffb040, pal: { outline: 0x140604, deep: 0x5a1408, mid: 0xff6a10, light: 0xffe070, core: 0xfff8c0, shade: 0x140604, void: 0x000000 },
    vfx: { hit: { shape: 'flame', colors: [0xff6a10, 0xffe070, 0xa81808], n: 10, ring: 0xffb040 }, aura: { motes: { colors: [0xff9a20, 0xffe070, 0xff5a0a], rate: 5 } } } },
  // CINDER WRAITH: a hooded wanderer out of a burnt desert (--set cinder): sand-coloured wraps, a hood, a cracked
  // ash-grey mask with embers glowing behind the eye slits, a blade of cooling lava; her sludge is smoke and ash with
  // embers in it, and DROWNED burns her down to a smouldering shape with a wing of smoke ribbed with cinders
  { name: 'CINDER WRAITH', sheetSet: 'cinder', swatch: 0xb89e7a, fx: 0xff7a1a, pal: { outline: 0x0c0a0a, deep: 0x36302e, mid: 0xff7a1a, light: 0xdcc8a2, core: 0xfff0b8, shade: 0x0c0a0a, void: 0x000000 },
    vfx: { hit: { shape: 'flame', colors: [0xff7a1a, 0xffd080, 0x5a5654], n: 10, ring: 0xffa040 }, aura: { motes: { colors: [0xff7a1a, 0xffa040, 0x5a5654], rate: 7, shape: 'wisp' } } } },
  // ---- three lore costumes (devoted_draw.py --set heartwood|forge|keeper; their stories: SKIN_LORE in lore.js)
  // HEARTWOOD: the dying tree of her symbol has grown into her - bark skin split by glowing sap, branches from her
  // shoulders, dead leaves for hair, a weeping knot for a mouth, a black thorn for a blade
  { name: 'HEARTWOOD', sheetSet: 'heartwood', swatch: 0x6a4a30, fx: 0xffb030, pal: { outline: 0x0a0604, deep: 0x3a2410, mid: 0xc86a10, light: 0xffc040, core: 0xffe890, shade: 0x0a0604, void: 0x000000 },
    vfx: { hit: { shape: 'leaf', colors: [0xa86a2a, 0xd8a050, 0xffb030], n: 10 }, aura: { motes: { colors: [0xa86a2a, 0xd8a050, 0x7a4a1a], rate: 9 } } } },
  // FORGEBOUND: the smith of the faithful, who forges every karambit they carry - soot-black tunic, sleeves rolled
  // over scarred forearms, a leather apron, goggles up on a red head-cloth, a hammer at her hip, a blade still glowing
  // from the anvil; her sludge is slag and cooling iron, her wing a fan of hammered plates with molten seams
  { name: 'FORGEBOUND', sheetSet: 'forge', swatch: 0x9a1a12, fx: 0xff9a30, pal: { outline: 0x0a0606, deep: 0x3a1a10, mid: 0xe0500c, light: 0xffa030, core: 0xfff0b8, shade: 0x0a0606, void: 0x000000 },
    vfx: { hit: { shape: 'spark', colors: [0xffa030, 0xfff0b8, 0xe0500c], n: 12, ring: 0xff9a30 }, aura: { motes: { colors: [0xffa030, 0xff7a1a, 0x4a4a52], rate: 7 } } } },
  // THE LAST KEEPER: she kept the lighthouse that watched the black tide come in - sea-green oilskins, a rain hat,
  // a brass lantern glowing at her hip, a whalebone hook; her sludge is the tide, her wing kelp and torn net
  { name: 'THE LAST KEEPER', sheetSet: 'keeper', swatch: 0x2a6a5e, fx: 0xffc040, pal: { outline: 0x040a0e, deep: 0x16303a, mid: 0x2a6a5e, light: 0xd8f0f0, core: 0xffe890, shade: 0x040a0e, void: 0x000000 },
    vfx: { hit: { shape: 'drop', colors: [0xd8f0f0, 0x2a6a5e, 0xffc040], n: 10 }, aura: { motes: { colors: [0xffc040, 0xd8f0f0], rate: 10 } } } },
  { name: 'CHOIRBOY', swatch: 0x6aa8e0, fx: 0x9ad0ff, groups: DVG, rules: { wing: { to: 214, sat: 1.1, val: 1.5 }, shirt: { to: 208, sat: 0.9, val: 1.05 }, hair: { sat: 0.25, val: 1.12 }, pants: { to: 222, sat: 2.2, val: 0.9 } } },
];

// ======================================================================= MILESTONES FOR EVERYONE
// Every fighter has four milestone costumes (25 / 50 / 75 / 100 KOs with them - progress.js), a little story told in
// four steps (their full stories: MILESTONE_LORE in src/data/lore.js, shown on the MILESTONE ROAD in CHARACTER
// FILES). Soul Summoner, Mr Wake and Lacy have theirs above; these are everyone else's: recolours of their own
// sprites (colour groups + rules, like every recolour here) whose effects grow with the tier (`mvfx`).

// FISTS colour groups
const FIG = {
  red: { h: [330, 360], s: [0.5, 1], v: [0.2, 1], center: 345 },
  green: { h: [85, 130], s: [0.25, 1], v: [0.2, 1], center: 105 },
  blue: { h: [195, 230], s: [0.4, 1], v: [0.2, 1], center: 210 },
};
const YLG = { clothes: { h: [80, 165], s: [0.35, 1], center: 120 } };

/**
 * The effects of a milestone costume: hit sparks of its `shape` in its colours c = [main, light, white] always; from
 * tier 2 a ring and orbiting motes, from 3 sparks, drifting motes and a trail, at tier 4 a big crown, four orbiters,
 * a second ring and a flash on every hit. `more` adds or replaces fields.
 */
function mvfx(tier, c, shape, more = {}) {
  const [a, b, w] = c, hit = { shape, colors: [a, b, w], n: 6 + tier * 2 };
  if (tier >= 2) hit.ring = a;
  if (tier >= 3) hit.sparks = [a, b];
  if (tier >= 4) { hit.ring2 = w; hit.flash = true; hit.glint = true; }
  const aura = {};
  if (tier >= 2) aura.orbit = { n: tier >= 4 ? 4 : 2, colors: [a, b], r: tier >= 4 ? 26 : 22 };
  if (tier >= 3) aura.motes = { colors: [a, b, w], rate: tier >= 4 ? 3 : 6 };
  if (tier >= 4) aura.crown = { n: 5, colors: [a, b, w], big: true };
  const v = { hit };
  if (Object.keys(aura).length) v.aura = aura;
  if (tier >= 3) v.trail = a;
  return { ...v, ...more, aura: { ...(v.aura || {}), ...(more.aura || {}) } };
}
/** A milestone costume entry: name, tier (1-4), swatch, its one-line unlock story, colour groups + rules, effect shape and colours. */
const ms = (name, milestone, swatch, lore, groups, rules, shape, c, more = {}) => ({ name, milestone, swatch, fx: c[0], lore, groups, rules, vfx: mvfx(milestone, c, shape, more.vfx), ...(more.outline ? { outline: more.outline } : {}) });

// NU: THE WORLD TOUR - a garage band, a headline slot, a stadium, a legend
SKINS['nu'].push(
  ms('OPENING ACT', 1, 0x8a5a3a, 'Five people and a dog in a basement. He played like it was a stadium.', NUG, { acid: { to: 28, sat: 0.8, val: 0.9 }, cloth: { to: 20, sat: 1.6, val: 1.1 }, hair: { to: 30, sat: 1.2, val: 0.7 } }, 'note', [0xd88a3a, 0xffd8a0, 0xffffff]),
  ms('HEADLINER', 2, 0x7a3ad8, 'His name at the top of the poster, in letters you could see from the car park.', NUG, { acid: { to: 280, sat: 1.1, val: 1.1 }, cloth: { to: 268, sat: 1.8, val: 1.0 }, hair: { to: 290, sat: 1.0, val: 1.0 } }, 'note', [0xb070ff, 0xe8d0ff, 0xffffff]),
  ms('STADIUM GOD', 3, 0xd8dce8, 'Ninety thousand people, one voice, and his was the loudest.', NUG, { acid: { to: 190, sat: 1.2, val: 1.2 }, cloth: { sat: 0.1, val: 2.4 }, hair: { sat: 0.05, val: 1.15 } }, 'note', [0x6ae8ff, 0xffffff, 0xd8f8ff], { vfx: { aura: { inferno: true } } }),
  ms('LEGEND OF THE LOUD', 4, 0xf3c358, 'The tour ended. The ringing in the world\'s ears never did.', NUG, { acid: { to: 46, sat: 1.0, val: 1.3 }, cloth: { ramp: KING_CAPE_RAMP, lo: 0.1, hi: 0.6 }, hair: { ramp: GOLD_RAMP, lo: 0.4, hi: 1 } }, 'note', [0xffd860, 0xfff6dc, 0xffffff], { outline: 0x6a4a10, vfx: { aura: { bling: true } } }),
);
// AERO: THE DEEP SKY - cadet, pilot, starfarer, the king of the stars
SKINS['aero'].push(
  ms('CADET', 1, 0xff8a2a, 'First day at the academy. The goldfish passed the test. He nearly did.', AEG, { aqua: { to: 26, sat: 1.0, val: 1.05 }, lime: { to: 200, sat: 0.6 } }, 'bubble', [0xff8a2a, 0xffd8a0, 0xffffff]),
  ms('ACE PILOT', 2, 0xe02a3a, 'A hundred flights, a hundred perfect landings, and one he does not talk about.', AEG, { aqua: { to: 354, sat: 1.1, val: 1.0 }, lime: { sat: 0.05, val: 1.6 } }, 'bubble', [0xff4a4a, 0xffd0d0, 0xffffff]),
  ms('STARFARER', 3, 0x4a2ad0, 'Past the last moon on any map. The fish has started steering.', AEG, { aqua: { to: 254, sat: 1.1, val: 0.8 }, lime: { to: 290, sat: 1.0, val: 1.2 }, fish: { to: 48, sat: 1.0, val: 1.2 } }, 'star', [0x8a6aff, 0xe0d8ff, 0xffffff]),
  ms('KING OF THE STARS', 4, 0xffd860, 'At the edge of everything there was a throne. The goldfish sat in it. AERO stood beside it, proud.', AEG, { aqua: { ramp: RADIANT_RAMP, lo: 0.2, hi: 1 }, lime: { to: 44, sat: 0.6, val: 1.3 }, fish: { to: 8, sat: 1.1 } }, 'star', [0xffd860, 0xfff6dc, 0xffffff], { outline: 0x6a4a10 }),
);
// WHAT ONCE WAS: DEEPER LEVELS - it keeps falling through the floor
SKINS['what-once-was'].push(
  ms('LEVEL 1', 1, 0x8a8a8a, 'It found the car park under the yellow rooms. Concrete, puddles, a light that will not turn off.', WOWG, { skin: { sat: 0.05, val: 0.8 } }, 'pixel2', [0xb8b8b8, 0xf0f0f0, 0x4a4a4a]),
  ms('LEVEL 37', 2, 0xa8e8f0, 'The poolrooms. Warm water, white tiles, no way out. It looked almost peaceful.', WOWG, { skin: { to: 188, sat: 0.6, val: 1.2 } }, 'bubble', [0x8ae8ff, 0xe0faff, 0xffffff]),
  ms('LEVEL FUN', 3, 0xff6ab0, 'Balloons. Streamers. Laughter from the next room. It does not like this level.', WOWG, { skin: { to: 330, sat: 1.4, val: 1.15 } }, 'splat', [0xff6ab0, 0xffe04a, 0x6ad8ff], { vfx: { aura: { spooky: true } } }),
  ms('THE END', 4, 0x14141c, 'The last level is a door with nothing behind it. It went through anyway, and came back wearing the dark.', WOWG, { skin: { ramp: KING_CAPE_RAMP, lo: 0.05, hi: 0.8 } }, 'pixel2', [0xff2a3a, 0xffffff, 0x2a2a3a], { outline: 0x5a0a14, vfx: { aura: { spooky: true } } }),
);
// ROSEMARY: FOUND - from a poster on a lamppost to the girl who came home
SKINS['last-seen'].push(
  ms('MISSING POSTER', 1, 0xd8c890, 'Faded by the rain, curling at the corners, still on every lamppost in town.', LSG, { coat: { to: 48, sat: 0.4, val: 1.15 }, hair: { sat: 0.6 } }, 'paper', [0xece6d4, 0xc8b878, 0x6a5a3a]),
  ms('SEARCH PARTY', 2, 0xff7a1a, 'Torches in the woods every night for a month. They called her name until it stopped sounding like a word.', LSG, { coat: { to: 24, sat: 1.3, val: 1.1 } }, 'paper', [0xff7a1a, 0xffe0b0, 0xffffff]),
  ms('COLD CASE', 3, 0x5a7a9a, 'A box in a basement with her name on it. Somebody still opens it on her birthday.', LSG, { coat: { to: 212, sat: 0.6, val: 0.8 }, hair: { to: 220, sat: 0.3, val: 0.9 } }, 'paper', [0x8ab0d8, 0xe0ecff, 0xffffff], { vfx: { aura: { spooky: true } } }),
  ms('FOUND', 4, 0xfff4d8, 'One morning the posters came down. She walked home in a white coat, and every streetlight on the way turned gold.', LSG, { coat: { ramp: RADIANT_RAMP, lo: 0.35, hi: 1 }, hair: { to: 36, sat: 0.9, val: 1.25 } }, 'star', [0xffe08a, 0xfff6dc, 0xffffff], { outline: 0x8a6a20, vfx: { aura: { halo: 0xffe08a } } }),
);
// THE DEVOTED: THE LITANY - novice, acolyte, martyr, saint of the sludge
SKINS['devoted'].push(
  ms('NOVICE', 1, 0x9a9890, 'A grey shirt, a borrowed knife and a prayer he only knows half of.', DVG, { shirt: { sat: 0.1, val: 0.9 }, wing: { sat: 0.2, val: 1.4 } }, 'spark', [0xb8b8b0, 0xf0f0e8, 0x4a4a4a]),
  ms('ACOLYTE', 2, 0x7a1a2a, 'Wine-red, like the candles in the chapel nobody else can find.', DVG, { shirt: { to: 350, sat: 1.1, val: 0.7 }, wing: { to: 352, sat: 1.2, val: 1.3 }, hair: { to: 20, sat: 0.6, val: 0.6 } }, 'spark', [0xc8203a, 0xffc0c8, 0xffffff]),
  ms('MARTYR', 3, 0xf4f0e4, 'White as a sheet, and calmer than he has any right to be.', DVG, { shirt: { sat: 0.08, val: 1.25 }, hair: { sat: 0.1, val: 1.2 }, wing: { to: 48, sat: 0.8, val: 1.6 } }, 'spark', [0xffe08a, 0xfff6dc, 0xffffff], { vfx: { aura: { halo: 0xffe08a } } }),
  ms('SAINT OF THE SLUDGE', 4, 0x2a1a0a, 'They built him a shrine out of the stains. It moves when nobody is looking. So does he.', DVG, { shirt: { ramp: KING_CAPE_RAMP, lo: 0.1, hi: 0.7 }, pants: { ramp: KING_CAPE_RAMP, lo: 0.05, hi: 0.5 }, hair: { ramp: GOLD_RAMP, lo: 0.4, hi: 1 }, wing: { ramp: GOLD_RAMP, lo: 0.2, hi: 0.9 } }, 'spark', [0xffd860, 0x9a4aff, 0xffffff], { outline: 0x6a4a10 }),
);
// FISTS: TITLE ROAD - a gym, a contender, the champion, undisputed
SKINS['fists'] = [{ name: 'DEFAULT', swatch: 0xd84a5a },
  ms('AMATEUR', 1, 0x3a8ad8, 'A borrowed pair of gloves and a gym that smelled like old pennies.', FIG, { red: { to: 212, sat: 0.9 } }, 'star', [0x6aa8ff, 0xd8e8ff, 0xffffff]),
  ms('CONTENDER', 2, 0x2ab85a, 'Ranked. Hungry. Every fight on the undercard ended before the bell.', FIG, { red: { to: 140, sat: 0.9 }, green: { to: 48, sat: 0.9 } }, 'star', [0x4ae07a, 0xd8ffe0, 0xffffff]),
  ms('CHAMPION', 3, 0xd8a020, 'The belt is heavier than it looks. So is everything that comes with it.', FIG, { red: { to: 40, sat: 1.0, val: 1.2 }, blue: { to: 0, sat: 1.0 } }, 'star', [0xffc040, 0xfff0b0, 0xffffff]),
  ms('UNDISPUTED', 4, 0x1a1a1a, 'Every belt, every weight, every rematch. Nobody left to fight but the mirror.', FIG, { red: { ramp: GOLD_RAMP, lo: 0.3, hi: 1 }, green: { ramp: KING_CAPE_RAMP, lo: 0.1, hi: 0.6 }, blue: { ramp: KING_CAPE_RAMP, lo: 0.1, hi: 0.6 } }, 'star', [0xffd860, 0xfff6dc, 0xffffff], { outline: 0x6a4a10 })];
// YOUNG LINK (the lab's test import): four tunics earned on the road
SKINS['young-link'].push(
  ms('MOSS', 1, 0x6a8a3a, 'A tunic dyed in the forest, the colour of old moss and quiet mornings.', YLG, { clothes: { to: 84, sat: 0.6, val: 0.8 } }, 'star', [0x9ac86a, 0xe8ffd8, 0xffffff]),
  ms('RIVER', 2, 0x2a8ad8, 'Soaked through in the river crossing; it dried a deeper blue.', YLG, { clothes: { to: 205, sat: 1.0 } }, 'bubble', [0x6ac8ff, 0xd8f4ff, 0xffffff]),
  ms('EMBER', 3, 0xd8402a, 'Walked out of the fire with the tunic still smoking. It never quite stopped.', YLG, { clothes: { to: 8, sat: 1.0, val: 1.1 } }, 'flame', [0xff6a2a, 0xffd060, 0xffffff]),
  ms('GILDED', 4, 0xffd860, 'Sewn with gold thread by everyone he ever helped, one stitch each.', YLG, { clothes: { ramp: RADIANT_RAMP, lo: 0.25, hi: 1 } }, 'star', [0xffd860, 0xfff6dc, 0xffffff], { outline: 0x6a4a10 }),
);

// ---- MIRACLE costumes (Trinkets > SHOP): their own drawing (tools/sprites/shop_costumes.py storm / pharaoh / starfarer),
// a custom aura (fighterCostumeFx.drawSkinAura: storm / pharaoh / starfarer), an arrival (costumeEntrances.js) and a
// cinematic outro with its own music (costumeOutros.js, tools/audio/costume_outros.py). Appended last so saved costume
// indices never move.
// STORMCALLER: steel armour veined with lightning, a crown of bolts, a thundercloud cape and an electric-blue soul flame;
// a little storm cloud follows him, rain falling from it, and now and then it strikes him with lightning
SKINS['soul-summoner'].push({ name: 'STORMCALLER', sheetSet: 'storm', shop: 'cos-storm', swatch: 0x3a465e, fx: 0x6ae0ff,
  lore: 'He was struck by lightning on the day he died. He has been calling it back down ever since.',
  pal: { outline: 0x0a1020, deep: 0x1a4a7a, mid: 0x3aa8e8, light: 0x8ae8ff, core: 0xfff8c0, shade: 0x1a2438, void: 0x05080e },
  vfx: { hit: { shape: 'star', colors: [0xffe040, 0x8ae8ff, 0xffffff], n: 11, ring: 0xffe040, glint: true }, trail: 0x8ae8ff, aura: { storm: true },
    minion: { flame: { to: 188, sat: 0.7, val: 1.4 }, eyes: { to: 52 } } } });
// SUN PHARAOH: a lapis-and-gold striped headdress with a cobra at the brow, a broad collar, gold hems, a sun disk on a gold
// staff; golden sand drifts round his feet, a sun halo turns behind him and two gold ankhs orbit him
SKINS['mr-wake'].push({ name: 'SUN PHARAOH', sheetSet: 'pharaoh', shop: 'cos-pharaoh', swatch: 0x2a44b8, fx: 0xffc840,
  lore: 'A king of a desert that drowned. He kept the sun in his staff so the dark under the sea could never have it.',
  pal: { outline: 0x1a0e04, deep: 0x8a5a10, mid: 0xe0aa30, light: 0xffd860, core: 0xfff8d8, shade: 0x0a1446, void: 0x050818 },
  vfx: { hit: { shape: 'dust', colors: [0xffd860, 0xe0aa30, 0xfff0c8], n: 11, ring: 0xffc840 }, trail: 0xffc840, aura: { pharaoh: true } } });
// SPACEWALK: a white spacesuit, a dome that is a window onto deep space (a nebula, a ringed planet), a jetpack, a mission
// patch, a red mission streamer and the goldfish in its own little helmet; a tiny moon orbits him, stars twinkle round
// him and his jetpack fires whenever he's in the air
SKINS['aero'].push({ name: 'SPACEWALK', sheetSet: 'starfarer', shop: 'cos-starfarer', swatch: 0xe8eef8, fx: 0xb07aff,
  lore: 'He left the meadow in a bowl of water and came back from the edge of the sky. The fish has seen things.',
  pal: { outline: 0x0a0618, deep: 0x3a1a7a, mid: 0x7a4ae0, light: 0xc8a8ff, core: 0xffffff, shade: 0x1a0e3a, void: 0x04020c },
  vfx: { hit: { shape: 'star', colors: [0xffffff, 0xc8a8ff, 0xff8a40], n: 10, ring: 0xc8a8ff, glint: true }, trail: 0xc8a8ff, aura: { starfarer: true } } });

// GNASH: Mason's street punk kid; drawn costumes BLOOD MOON / TOXIC (gnash_draw.py VARIANTS), then THE NEON ROAD
const GNG = {
  black: { s: [0, 0.3], v: [0, 0.42], center: 0 },                                  // the jacket, mask, hair and the axe's haft
  neon: { h: [290, 340], s: [0.45, 1], v: [0.35, 1], center: 312 },                 // the pink neon: horns, the axe's edge, the grin
  neon2: { h: [178, 200], s: [0.45, 1], v: [0.35, 1], center: 188 },                // the cyan neon: the X eyes, tape, laces, soles
};
SKINS['gnash'] = [
  { name: 'DEFAULT', swatch: 0xff3ad0, vfx: { hit: { shape: 'star', colors: [0xff3ad0, 0x3af0ff, 0xffffff], n: 9, ring: 0xff3ad0 }, trail: 0xff3ad0 } },
  // BLOOD MOON: a crimson jacket, red neon horns and edge, amber X eyes
  { name: 'BLOOD MOON', sheetSet: 'bloodmoon', style: 'gnashBlood', swatch: 0xd02a3a, fx: 0xff4a2a,
    lore: 'The night the sign over the arcade shorted out and burned red till morning. He thinks it looked better that way.',
    pal: { outline: 0x1a0204, deep: 0xb01a0a, mid: 0xff4a2a, light: 0xffc0a0, core: 0xffffff, shade: 0x2a0408, void: 0x0a0002 },
    vfx: { hit: { shape: 'star', colors: [0xff4a2a, 0xffb02a, 0xffffff], n: 10, ring: 0xff4a2a }, aura: { inferno: true }, trail: 0xff4a2a } },
  // TOXIC (sheets in gnash/gravestone/): a grey jacket, acid-green hair and neon, black jeans
  { name: 'TOXIC', sheetSet: 'gravestone', style: 'gnashStone', swatch: 0x8aff2a, fx: 0x8aff2a,
    lore: 'He dyed his hair in the river behind the chemical plant. It glowed for a month. So did the river.',
    pal: { outline: 0x103a04, deep: 0x3aa80a, mid: 0x8aff2a, light: 0xd8ffb0, core: 0xffffff, shade: 0x0a1a06, void: 0x040804 },
    vfx: { hit: { shape: 'splat', colors: [0x8aff2a, 0xd8ff3a, 0xffffff], n: 9, ring: 0x8aff2a }, aura: { motes: { colors: [0x8aff2a, 0xd8ff3a], rate: 9 } }, trail: 0x8aff2a } },
  ms('SKATE RAT', 1, 0xff8a2a, 'A board with three wheels, a borrowed jacket and the whole car park to himself after dark.', GNG, { neon: { to: 28, sat: 1.0 }, neon2: { to: 52, sat: 1.0 } }, 'star', [0xff8a2a, 0xffe060, 0xffffff]),
  ms('ALLEY KING', 2, 0x8a3aff, 'Every wall between the train line and the river has his tag on it. Nobody has seen him paint one.', GNG, { neon: { to: 272, sat: 1.1 }, neon2: { to: 300, sat: 1.0 }, black: { to: 270, sat: 3, val: 1.6 } }, 'star', [0xa86aff, 0xff9ae8, 0xffffff]),
  ms('CITY LIGHTS', 3, 0xe8f0ff, 'The whole skyline flickers when he walks under it. The power company has stopped asking why.', GNG, { black: { sat: 0.05, val: 4.5 }, neon: { to: 196, sat: 1.0 }, neon2: { to: 312, sat: 1.0 } }, 'star', [0x3af0ff, 0xffffff, 0xff3ad0], { vfx: { aura: { motes: { colors: [0x3af0ff, 0xff3ad0], rate: 6 } } } }),
  ms('NEON LEGEND', 4, 0xffd860, 'They put his mask on a sign over the city. It is the brightest thing in the sky, and it is grinning.', GNG, { black: { ramp: KING_CAPE_RAMP, lo: 0.1, hi: 0.6 }, neon: { ramp: GOLD_RAMP, lo: 0.4, hi: 1 }, neon2: { to: 46, sat: 1.0, val: 1.2 } }, 'star', [0xffd860, 0xfff6dc, 0xffffff], { outline: 0x6a4a10 }),
  // the three MAP COSTUMES, each drawn after a stage (gnash_draw.py arcade / gravemoon / infected), with their own idle,
  // SEETHE, effects (fighterGnash.js drawGnashSkinFx), arrival (SKIN_INTROS) and win cutscene (gnashOutros.js)
  // HIGH SCORE (NEON ARCADE): synthwave - a striped sunset sun in his axe, sunset horns, score pops on every hit
  { name: 'HIGH SCORE', sheetSet: 'arcade', style: 'gnashArcade', swatch: 0xff3fd0, fx: 0xff3fd0,
    lore: 'He holds every top score in the NEON ARCADE. The machines spell his name GNA because they only take three letters. He has asked them to fix it.',
    pal: { outline: 0x14042a, deep: 0xb01090, mid: 0xff3fd0, light: 0xffc85a, core: 0xffffff, shade: 0x1a0a2e, void: 0x06020c },
    vfx: { hit: { shape: 'star', colors: [0xff3fd0, 0x3af0ff, 0xffc85a], n: 10, ring: 0x3af0ff }, trail: 0xff3fd0 } },
  // GRAVEMOON (GRAVEMOON BRIDGE): a stone gargoyle - red eyes, fangs, a lantern on his belt, the moon in his axe; bats
  { name: 'GRAVEMOON', sheetSet: 'gravemoon', style: 'gnashMoon', swatch: 0x8aa8ff, fx: 0x8aa8ff,
    lore: 'He slept one night under GRAVEMOON BRIDGE. In the morning there was one more gargoyle on the parapet, and it was grinning.',
    pal: { outline: 0x0a0818, deep: 0x4a4c90, mid: 0x8aa8ff, light: 0xe6eaff, core: 0xffffff, shade: 0x17143e, void: 0x0b0922 },
    vfx: { hit: { shape: 'bat', colors: [0x17143e, 0x2c2c64, 0xff3a3a], n: 7, sparks: [0xe6eaff, 0x8aa8ff] }, aura: { spooky: true }, trail: 0x8aa8ff } },
  // INFECTED.EXE: the infected desktop - an ILOVEYOU heart in a Windows-window axe, RED ROOM crosshair eyes, glitching
  { name: 'INFECTED.EXE', sheetSet: 'infected', style: 'gnashVirus', swatch: 0x108484, fx: 0xff2a8a,
    lore: 'He opened the attachment. ILOVEYOU.TXT.VBS. Nobody has been able to close him since.',
    pal: { outline: 0x0a0a12, deep: 0x0a2484, mid: 0xff2a8a, light: 0xff7ab0, core: 0xffffff, shade: 0x2a0000, void: 0x0a0a12 },
    vfx: { hit: { shape: 'paper', colors: [0xfff6e8, 0xff7ab0, 0xff2a5a], n: 8 }, trail: 0xff2a8a } },
  // POP LINES (after 80s subway pop art, in a Keith Haring-like style; gnash_draw.py 'pop'): flat bright colours inside
  // thick black lines - red jacket, blue jeans, yellow high-tops, a white X-eyed mask, green horns, a white axe with a
  // big red heart. He dances on the spot; energy dashes pulse off him; hits burst into flat cartoon stars
  { name: 'POP LINES', sheetSet: 'pop', style: 'gnashPop', swatch: 0xe8281e, fx: 0xe8281e,
    lore: 'He used to fill the empty ad boards in the subway with chalk before the trains came. Now the whole city is his wall, and every line on it is dancing.',
    pal: { outline: 0x000000, deep: 0x1e64d8, mid: 0xe8281e, light: 0xffd21e, core: 0xffffff, shade: 0x000000, void: 0x000000 },
    vfx: { hit: { shape: 'star', colors: [0xe8281e, 0xffd21e, 0x1e64d8], n: 9, ring: 0x000000 }, trail: 0xe8281e } },
  // EXECUTIONER (gnash_draw.py 'exec'): the headsman - black hood with embers for eyes and stubby iron horns, leather
  // jerkin and a blood-spotted apron, a broad bearded iron headsman's axe. Idle: waiting, axe up, picking who's next;
  // SEETHE = THE VERDICT (the axe held high, trembling). Torch embers and crows round him; hits leave a dark red cleave
  // mark and toll a bell on the big ones. Arrival: the chopping block; outro: THE VERDICT (gnashOutros.js)
  { name: 'EXECUTIONER', sheetSet: 'exec', style: 'gnashExec', swatch: 0x52301c, fx: 0xff6a20,
    lore: 'Nobody in the old town remembers hiring a headsman. Nobody remembers the trial either. But every night the bell tolls, and every morning there is one fewer name on the list.',
    pal: { outline: 0x0a0604, deep: 0x5a0a0a, mid: 0x9a1a10, light: 0xff6a20, core: 0xffe0a0, shade: 0x1a0d08, void: 0x050303 },
    vfx: { hit: { shape: 'spark', colors: [0xff6a20, 0x9a1a10, 0x2a1a14], n: 8 }, trail: 0x9a1a10 } },
  // HEAVY METAL (gnash_draw.py 'metal'): GNASH in a walking mech suit - steel plates edged in hazard orange, a mono-eye
  // helmet, hydraulic-piston horns, exhaust stacks, a chest reactor and a CHAINSAW AXE. Idle STANDBY (the saw on his
  // shoulder, a hydraulic bob, a scan, a rev); SEETHE = REV (the saw thrust out, the mech shaking). Steam off the stacks,
  // clanking sparking footsteps, spark showers + iron clanks on hits, the saw screaming while he SEETHEs, TARGET
  // DESTROYED on every KO (fighterGnash.js 'gnashMetal', gnashKO); arrival `mech-drop`, outro: GNASH's own LAST CALL (encoreOutros.js)
  { name: 'HEAVY METAL', sheetSet: 'metal', style: 'gnashMetal', swatch: 0x747c8a, fx: 0xff7a1a,
    lore: 'The arcade sold for scrap. GNASH bought the scrap. It took him a summer and nine stolen car batteries to bolt it all together, and it still only runs on spite.',
    pal: { outline: 0x14161c, deep: 0xc84a0a, mid: 0xff7a1a, light: 0xffd21e, core: 0xfff8d8, shade: 0x464c58, void: 0x0a0a0e },
    vfx: { hit: { shape: 'spark', colors: [0xffd21e, 0xff7a1a, 0xffffff], n: 12, ring: 0xff7a1a }, trail: 0xaab2be, aura: { motes: { colors: [0xff7a1a, 0xffd21e], rate: 10 } } } },
];

// ---- LOST (sold by HANZ / $@L in his room, src/scenes/LostScene.js): things people lost in dreams. Drawn by
// tools/sprites/shop_costumes.py (sleep / melted ...). Appended last so saved costume indices never move.
// SLEEPWALKER: ivory wax armour, a crown of melting candles, a crimson cape dripping wax; his souls drip wax too
SKINS['soul-summoner'].push({ name: 'SLEEPWALKER', sheetSet: 'sleep', shop: 'cos-sleep', swatch: 0xe8dcc0, fx: 0xffb850,
  lore: 'He fell asleep in the room with the melting clock. His body still walks the stages. Nobody has told it.',
  pal: { outline: 0x1a0c06, deep: 0x7a1a14, mid: 0xd8a860, light: 0xffe0a0, core: 0xfff8e8, shade: 0x3a1a10, void: 0x0a0402 },
  vfx: { hit: { shape: 'dust', colors: [0xfff0d0, 0xffb850, 0xb8121c], n: 10, ring: 0xffd890 }, trail: 0xffd890,
    aura: { motes: { colors: [0xffb850, 0xfff0d0], rate: 7 } },
    minion: { flame: { to: 36, sat: 0.5, val: 1.5 }, eyes: { to: 20 } } } });
// MELTED HOUR: gold pocket-watch armour dripping off her, a clock-face scarf, a little melted dial on her helmet and a
// clock hand for a sword
SKINS['hero-knight'].push({ name: 'MELTED HOUR', sheetSet: 'melted', shop: 'cos-melted', swatch: 0xd29e32, fx: 0xffd678, groups: HK, rules: {},
  lore: 'She was always on time. Then she waited in his room for an hour that never came, and the hour melted.',
  pal: { outline: 0x1a0e04, deep: 0x5a380c, mid: 0xd29e32, light: 0xf6ce64, core: 0xfff0b4, shade: 0x2a1a08, void: 0x080402 },
  vfx: { hit: { shape: 'star', colors: [0xf6ce64, 0xfff0b4, 0x2a1a08], n: 10, ring: 0xf6ce64, glint: true }, trail: 0xf6ce64,
    aura: { motes: { colors: [0xf6ce64, 0xfff0b4], rate: 6 } } } });
// ROOM IN A BOWL: his dome holds HANZ's room, shrunk - the dusk, the red and grey walls, the melting clock, the door to
// nowhere, the checker floor - with the goldfish lost inside; a charcoal trench-coat suit with brass buttons
SKINS['aero'].push({ name: 'ROOM IN A BOWL', sheetSet: 'roombowl', shop: 'cos-roombowl', swatch: 0xf4c29a, fx: 0xb8121c,
  lore: 'The goldfish swam into the shop one night and could not find the way out. AERO carries the whole room around now, so it is never alone in there.',
  pal: { outline: 0x0a080c, deep: 0x860a12, mid: 0xb8121c, light: 0xf4c29a, core: 0xfff4e8, shade: 0x2b2a33, void: 0x050406 },
  vfx: { hit: { shape: 'dust', colors: [0xf4c29a, 0xb8121c, 0xd2d0cc], n: 10, ring: 0xf4c29a }, trail: 0xd8a0b0,
    aura: { motes: { colors: [0xf4c29a, 0xd2d0cc], rate: 8 } } } });
// TWO-FACED (gnash_draw.py 'twoface'): split down the middle like the shopkeeper - blood red with one devil horn down his
// back half, pale grey and hornless down the front; a red X eye and a tired grey one; an axe half red, half grey
SKINS['gnash'].push({ name: 'TWO-FACED', sheetSet: 'twoface', swatch: 0xb8121c, fx: 0xe8202c, shop: 'cos-twoface',
  lore: 'He stared at the man behind the counter too long, and the man stared back with both of his faces. GNASH walked out with one of each.',
  pal: { outline: 0x1a0204, deep: 0x6e0810, mid: 0xe8202c, light: 0xd2d0cc, core: 0xf4f2ee, shade: 0x2a2828, void: 0x060404 },
  vfx: { hit: { shape: 'spark', colors: [0xe8202c, 0xd2d0cc, 0xf4f2ee], n: 9, ring: 0xd2d0cc }, trail: 0xe8202c } });

// ---- LUMEN, VANTA, KAMI (tools/sprites/trio_moves.py): a DEFAULT, two drawn costumes each (their *_draw.py
// VARIANTS, sheets in <fighter>/<set>/), then four milestones with colour groups
// LUMEN: the star's last light. Groups: the night robe and hood, her crystal face and light, the gold
const LMG = {
  night: { h: [235, 262], s: [0.3, 1], v: [0.08, 0.85], center: 248 },
  crystal: { h: [262, 300], s: [0.2, 1], v: [0.35, 1], center: 278 },
  gold: { h: [28, 58], s: [0.35, 1], v: [0.3, 1], center: 42 },
};
SKINS['lumen'] = [
  { name: 'DEFAULT', swatch: 0xa862ff, vfx: { hit: { shape: 'star', colors: [0xd6a0ff, 0xffffff, 0xf8d460], n: 9, ring: 0xd6a0ff, glint: true }, trail: 0xd6a0ff } },
  // FIRST LIGHT (lumen_draw.py 'dawn'): a sunrise robe and a crystal of morning gold
  { name: 'FIRST LIGHT', sheetSet: 'dawn', swatch: 0xf8a070, fx: 0xffd070,
    lore: 'The Archivist found her on the bell tower at dawn, glowing like the sun had come up early just for her. She has never once been late since.',
    pal: { outline: 0x401418, deep: 0xa8443a, mid: 0xe0704a, light: 0xffd070, core: 0xffffff, shade: 0x5a2808, void: 0x200808 },
    vfx: { hit: { shape: 'star', colors: [0xffd070, 0xfff0c8, 0xffffff], n: 10, ring: 0xf8a070, glint: true }, trail: 0xffd070, aura: { motes: { colors: [0xffd070, 0xfff0c8], rate: 8 } } } },
  // EVENT HORIZON (lumen_draw.py 'void'): a robe of the dark between stars, a red crystal heart - what she'd be if VESPERION had caught her
  { name: 'EVENT HORIZON', sheetSet: 'void', swatch: 0xff6a8a, fx: 0xff6a8a,
    lore: 'A page in the archive nobody remembers writing: what the shard would have become if the Star-Eater had caught it. She read it once, and keeps the robe to remind herself to run.',
    pal: { outline: 0x000000, deep: 0x6a0a2a, mid: 0xc0244a, light: 0xff6a8a, core: 0xffffff, shade: 0x16161c, void: 0x000000 },
    vfx: { hit: { shape: 'shard', colors: [0xff6a8a, 0xffd0e0, 0xffffff], n: 10, ring: 0xc0244a }, trail: 0xff6a8a, aura: { motes: { colors: [0xff6a8a, 0x3a3a48], rate: 7 } } } },
  // lumen_draw.py: the northern lights for a robe, a rose crystal (aurora)
  { name: 'AURORA VEIL', sheetSet: 'aurora', swatch: 0x3ac8a0, fx: 0xff9ad0,
    lore: 'Far north of the Sanctum the sky still ripples green at night. She wove a robe out of it and nobody up there has noticed it missing yet.',
    pal: { outline: 0x041a16, deep: 0x1e8a72, mid: 0x3ac8a0, light: 0xff9ad0, core: 0xffffff, shade: 0x105244, void: 0x041a16 },
    vfx: { hit: { shape: 'star', colors: [0x8af0d0, 0xff9ad0, 0xffffff], n: 10, ring: 0x3ac8a0 }, trail: 0xff9ad0, aura: { motes: { colors: [0x8af0d0, 0xff9ad0], rate: 7 } } } },
  // lumen_draw.py: black robe, a crystal blazing like a corona (eclipse)
  { name: 'TOTAL ECLIPSE', sheetSet: 'eclipse', swatch: 0xffd040, fx: 0xffd040,
    lore: 'For one minute the moon covered the sun, and in that minute she was the only light left in the sky. She keeps the dark as a reminder.',
    pal: { outline: 0x000000, deep: 0xd89010, mid: 0xffd040, light: 0xfff0b0, core: 0xffffff, shade: 0x16131e, void: 0x000000 },
    vfx: { hit: { shape: 'star', colors: [0xffd040, 0xfff0b0, 0xffffff], n: 10, ring: 0xd89010 }, trail: 0xffd040, aura: { motes: { colors: [0xffd040, 0x3a3644], rate: 7 } } } },
  // lumen_draw.py: frost-white and ice, silver for gold (frost)
  { name: 'FROSTSTAR', sheetSet: 'frost', swatch: 0xa8d8f8, fx: 0xbfe8ff,
    lore: 'Stars are cold, up close. She fell through the coldest part of the sky on the way down and some of it never thawed.',
    pal: { outline: 0x1a2a48, deep: 0x6a9ac8, mid: 0xa8d8f8, light: 0xeefaff, core: 0xffffff, shade: 0x34506e, void: 0x0e1622 },
    vfx: { hit: { shape: 'shard', colors: [0xbfe8ff, 0xffffff, 0x7ab8e8], n: 10, ring: 0x6a9ac8 }, trail: 0xbfe8ff, aura: { motes: { colors: [0xffffff, 0xbfe8ff], rate: 7 } } } },
  // lumen_draw.py: a magenta cloud of a robe, a cyan crystal (nebula)
  { name: 'NEBULA', sheetSet: 'nebula', swatch: 0xd84ab0, fx: 0x6af0ff,
    lore: 'Every star starts as a cloud like this. She likes to wear where she came from.',
    pal: { outline: 0x200828, deep: 0x9a2a8a, mid: 0xd84ab0, light: 0x6af0ff, core: 0xffffff, shade: 0x5a1460, void: 0x200828 },
    vfx: { hit: { shape: 'star', colors: [0xff8ad8, 0x6af0ff, 0xffffff], n: 10, ring: 0xd84ab0 }, trail: 0x6af0ff, aura: { motes: { colors: [0xff8ad8, 0x6af0ff], rate: 7 } } } },
  // lumen_draw.py: the dying red of an old star, an orange crystal (cinder)
  { name: 'LAST EMBER', sheetSet: 'cinder', swatch: 0xc84a3a, fx: 0xffa040,
    lore: 'Not every star goes out in a flash. Some burn down to a red coal and glow for a billion years. She is patient like that.',
    pal: { outline: 0x160204, deep: 0x6a1414, mid: 0xc84a3a, light: 0xffa040, core: 0xffffff, shade: 0x400a0c, void: 0x160204 },
    vfx: { hit: { shape: 'spark', colors: [0xffa040, 0xffe0b0, 0xffffff], n: 10, ring: 0xc84a3a }, trail: 0xffa040, aura: { inferno: true } } },
  // PHOENIX (MIRACLE, shop: cos-phoenix; lumen_draw.py `phoenix`, animations trio_moves.py `phoenix_own`): the firebird
  // reborn - an ivory firebird mask with a gold beak, a crest of burning plumes, a tail fan, talons, a sun-ring staff; her
  // own idle EMBER HOVER, run THE GLIDE, up special and taunt REBIRTH; WINGS OF FIRE beat behind her, she sheds burning feathers, and every time she comes back
  // from a KO she rises out of her own ashes (aura `phoenix` in fighterCostumeFx.js); arrival `phoenix-rise`
  { name: 'PHOENIX', sheetSet: 'phoenix', shop: 'cos-phoenix', swatch: 0xff6a1a, fx: 0xffb03a,
    lore: 'The first star that ever fell did not go out. It burned down to ash, and out of the ash came a bird made of the same fire. Every time she falls, she remembers that.',
    pal: { outline: 0x2a0604, deep: 0xd8301a, mid: 0xff8a2a, light: 0xffd060, core: 0xffffff, shade: 0x9a1a12, void: 0x2a0604, accent: 0xffe08a },
    vfx: { hit: { shape: 'flame', colors: [0xffd060, 0xff7a1a, 0xffffff], n: 12, ring: 0xffb03a, glint: true }, trail: 0xff8a2a, aura: { phoenix: true } } },
  ms('NIGHT WATCH', 1, 0x4a7ae0, 'One night on the bell tower with nothing but the sky. She counted every star that came back.', LMG, { night: { to: 222, sat: 1.0 }, crystal: { to: 200, sat: 0.9 } }, 'star', [0x6aa8ff, 0xd8ecff, 0xffffff]),
  ms('CONSTELLATION', 2, 0x5ae0c0, 'She drew her own star map on the inside of her hood. The lines connect to something that is not there yet.', LMG, { night: { to: 180, sat: 0.9, val: 0.9 }, crystal: { to: 160, sat: 0.9 }, gold: { to: 52, sat: 0.6, val: 1.2 } }, 'star', [0x5ae0c0, 0xd0fff0, 0xffffff]),
  ms('SUPERNOVA', 3, 0xff8a3a, 'For one second she shone brighter than every world at once. The Star-Eater looked away.', LMG, { night: { to: 14, sat: 1.1, val: 1.1 }, crystal: { to: 36, sat: 1.0, val: 1.2 } }, 'star', [0xff8a3a, 0xffe0a0, 0xffffff], { vfx: { aura: { inferno: true } } }),
  ms('THE WHOLE STAR', 4, 0xfff0b8, 'Every shard she touched rang back. For a moment the purple star was whole again, and it remembered its name.', LMG, { night: { ramp: KING_CAPE_RAMP, lo: 0.1, hi: 0.6 }, crystal: { sat: 0.15, val: 1.3 }, gold: { ramp: GOLD_RAMP, lo: 0.4, hi: 1 } }, 'star', [0xffd860, 0xfff6dc, 0xffffff], { outline: 0x6a4a10 }),
];

// VANTA: the neon street samurai (vanta_draw.py LOOKS). Groups: the black cloth, the outline neon (cyan), the accent (magenta)
const VTG = {
  black: { s: [0, 0.35], v: [0, 0.42], center: 0 },
  neon: { h: [170, 200], s: [0.45, 1], v: [0.35, 1], center: 186 },
  accent: { h: [295, 335], s: [0.45, 1], v: [0.35, 1], center: 312 },
};
SKINS['vanta'] = [
  { name: 'DEFAULT', swatch: 0x3af0ff, vfx: { hit: { shape: 'spark', colors: [0x3af0ff, 0xff2ad8, 0xffffff], n: 9, ring: 0x3af0ff }, trail: 0x3af0ff } },
  // REDLINE (vanta_draw.py 'redline'): overheated - red neon, an amber visor, a blade like a hot wire
  { name: 'REDLINE', sheetSet: 'redline', swatch: 0xff3a2a, fx: 0xff5a2a,
    lore: 'He ran the whole city on the redline for a night - every light, every sign, every train - and the cooling fans gave up before he did. His neon never cooled back down.',
    pal: { outline: 0x0a0204, deep: 0x8a1a0a, mid: 0xff5a2a, light: 0xffb08a, core: 0xffffff, shade: 0x1c1c26, void: 0x07060e, accent: 0xffc83a },
    vfx: { hit: { shape: 'spark', colors: [0xff5a2a, 0xffc83a, 0xffffff], n: 10, ring: 0xff5a2a }, trail: 0xff5a2a, aura: { inferno: true } } },
  // GLITCHWAVE (vanta_draw.py 'glitch'): a chrome jacket, violet neon, a mint visor - he came back from a crash wrong, and better
  { name: 'GLITCHWAVE', sheetSet: 'glitch', swatch: 0xb06aff, fx: 0xb06aff,
    lore: 'The night the grid crashed he was halfway through a jump between two rooftops. He landed a second later in a chrome jacket nobody had sold him. He has never once landed late since.',
    pal: { outline: 0x07060e, deep: 0x5a2aa8, mid: 0xd8b8ff, light: 0xf0e8ff, core: 0xffffff, shade: 0x6a7088, void: 0x07060e, accent: 0x6affb0 },
    vfx: { hit: { shape: 'poly', colors: [0xd8b8ff, 0x6affb0, 0xffffff], n: 10, ring: 0xb06aff }, trail: 0xb06aff, aura: { motes: { colors: [0xb06aff, 0x6affb0], rate: 8 } } } },
  // vanta_draw.py: acid-green neon, a purple visor (toxic)
  { name: 'BIOHAZARD', sheetSet: 'toxic', swatch: 0x8aff2a, fx: 0x8aff2a,
    lore: 'He cut through a chemical plant on a dare. The neon came out green and it has not stopped glowing since.',
    pal: { outline: 0x07060e, deep: 0x2a6a0a, mid: 0x8aff2a, light: 0xd8ffa8, core: 0xffffff, shade: 0x1c1c26, void: 0x07060e, accent: 0xc84aff },
    vfx: { hit: { shape: 'spark', colors: [0x8aff2a, 0xc84aff, 0xffffff], n: 10, ring: 0x8aff2a }, trail: 0x8aff2a, aura: { motes: { colors: [0x8aff2a, 0xc84aff], rate: 7 } } } },
  // vanta_draw.py: frozen white-blue light (cryo)
  { name: 'CRYO', sheetSet: 'cryo', swatch: 0xa8e8ff, fx: 0xd8f4ff,
    lore: 'Frozen in a server room for a hundred years to keep the city running cool. Somebody unplugged him. Bad idea.',
    pal: { outline: 0x07060e, deep: 0x2a5a8a, mid: 0xa8e8ff, light: 0xffffff, core: 0xffffff, shade: 0x1c1c26, void: 0x07060e, accent: 0x4a8aff },
    vfx: { hit: { shape: 'shard', colors: [0xd8f4ff, 0x4a8aff, 0xffffff], n: 10, ring: 0xa8e8ff }, trail: 0xd8f4ff, aura: { motes: { colors: [0xd8f4ff, 0xffffff], rate: 7 } } } },
  // vanta_draw.py: sunset orange and hot pink (outrun)
  { name: 'OUTRUN', sheetSet: 'outrun', swatch: 0xff8a2a, fx: 0xff8a2a,
    lore: 'He drives at night down a highway that only exists in 1986. The sun is always setting there. He is always faster.',
    pal: { outline: 0x07060e, deep: 0x8a3a0a, mid: 0xff8a2a, light: 0xffc8a8, core: 0xffffff, shade: 0x1c1c26, void: 0x07060e, accent: 0xff3ab8 },
    vfx: { hit: { shape: 'spark', colors: [0xff8a2a, 0xff3ab8, 0xffffff], n: 10, ring: 0xff3ab8 }, trail: 0xff8a2a, aura: { motes: { colors: [0xff8a2a, 0xff3ab8], rate: 7 } } } },
  // vanta_draw.py: gold neon, a red visor (regal)
  { name: 'GOLD STANDARD', sheetSet: 'regal', swatch: 0xffd04a, fx: 0xffd04a,
    lore: 'The richest district in the city hired him once. He took the job, kept the colours and left without the money.',
    pal: { outline: 0x07060e, deep: 0x8a6a0a, mid: 0xffd04a, light: 0xfff0a0, core: 0xffffff, shade: 0x1c1c26, void: 0x07060e, accent: 0xff2a3a },
    vfx: { hit: { shape: 'star', colors: [0xffd04a, 0xff2a3a, 0xffffff], n: 10, ring: 0xffd04a }, trail: 0xffd04a, aura: { motes: { colors: [0xffd04a, 0xfff0a0], rate: 7 } } } },
  // vanta_draw.py: white light on chrome, one red eye (phantom)
  { name: 'PHANTOM', sheetSet: 'phantom', swatch: 0xf0f0ff, fx: 0xffffff,
    lore: 'The cameras never catch his face. They catch a white streak, a red dot and a clean cut in whatever was standing there.',
    pal: { outline: 0x07060e, deep: 0x6a7088, mid: 0xf0f0ff, light: 0xffffff, core: 0xffffff, shade: 0x6a7088, void: 0x07060e, accent: 0xff2a4a },
    vfx: { hit: { shape: 'poly', colors: [0xffffff, 0xff2a4a, 0xd8d8e8], n: 10, ring: 0xf0f0ff }, trail: 0xffffff, aura: { motes: { colors: [0xffffff, 0xff2a4a], rate: 7 } } } },
  // CHROME (vanta_draw.py 'chrome'): all of him liquid mirror - every part reflects a sky and a horizon line, an
  // oil-slick outline, rainbow visor / fins / scarf / blade edges. His own idle (QUICKSILVER), run (SLIPSTREAM) and taunt
  // (MIRROR CHECK) - trio_moves.py vanta_own_for; his effects run round the spectrum, every cut throws a red and a cyan
  // prism ghost, hits burst into mirror shards with a ringing ping, every KO cracks the screen - SHATTERED
  // (fighterVanta.js vtChrome / vtMirrorHit / vtShatter); arrival `liquid-drop`, outro: VANTA's own NEON NOIR (encoreOutros.js)
  { name: 'CHROME', sheetSet: 'chrome', swatch: 0xc8d8f0, fx: 0xd8e8ff,
    lore: 'During the eleven-minute blackout every screen in the city went dark at once - and in the black glass of all of them stood the same figure. When the power came back one of the reflections stayed out. He has never seen his own face. Only yours.',
    pal: { outline: 0x1a1830, deep: 0x6a72a8, mid: 0xd8e8ff, light: 0xffffff, core: 0xffffff, shade: 0x38406a, void: 0x1a1830, accent: 0xff8af0 },
    vfx: { hit: { shape: 'shard', colors: [0xffffff, 0xff8af0, 0x8af0ff, 0xfff08a], n: 12, ring: 0xd8e8ff }, trail: 0xd8e8ff, aura: { motes: { shape: 'star', colors: [0xff8af0, 0x8af0ff, 0xfff08a, 0x8aff9a, 0xffffff], rate: 6 } } } },
  ms('STREET RUNNER', 1, 0x6aff6a, 'A courier with a borrowed sword and a bad map. He was never late. He was never paid either.', VTG, { neon: { to: 120, sat: 1.0 }, accent: { to: 50, sat: 1.0 } }, 'spark', [0x6aff6a, 0xfff06a, 0xffffff]),
  ms('NIGHT CITY', 2, 0xff8a2a, 'Every billboard in the district flickered his colours one night. Nobody saw who hacked them.', VTG, { neon: { to: 28, sat: 1.0 }, accent: { to: 196, sat: 1.0 } }, 'spark', [0xff8a2a, 0x3af0ff, 0xffffff]),
  ms('GHOST PROTOCOL', 3, 0xe8f0ff, 'He moves so fast now that the cameras only catch the echo. The echo still cuts.', VTG, { black: { sat: 0.05, val: 4.2 }, neon: { to: 210, sat: 0.4, val: 1.4 }, accent: { to: 0, sat: 1.0 } }, 'spark', [0xe8f0ff, 0xff3a5a, 0xffffff], { vfx: { aura: { motes: { colors: [0xe8f0ff, 0xff3a5a], rate: 6 } } } }),
  ms('ZERO HOUR', 4, 0xffd860, 'When the whole city went dark, one blade stayed lit. They wrote his name on the sky in gold.', VTG, { black: { ramp: KING_CAPE_RAMP, lo: 0.1, hi: 0.6 }, neon: { ramp: GOLD_RAMP, lo: 0.4, hi: 1 }, accent: { to: 312, sat: 1.0 } }, 'spark', [0xffd860, 0xfff6dc, 0xffffff], { outline: 0x6a4a10 }),
];

// KAMI: the paper fighter. Groups: the paper and the red (seal and sash)
const KMG = {
  paper: { s: [0, 0.2], v: [0.55, 1], center: 0 },
  red: { h: [0, 14], s: [0.4, 1], v: [0.15, 1], center: 5 },
};
SKINS['kami'] = [
  { name: 'DEFAULT', swatch: 0xf0503c, vfx: { hit: { shape: 'paper', colors: [0xffffff, 0xf0503c, 0xece8dc], n: 9, ring: 0xf0503c }, trail: 0xffffff } },
  // EXTRA! EXTRA! (kami_draw.py 'newsprint'): folded from yesterday's front page, the seal in black ink
  { name: 'EXTRA! EXTRA!', sheetSet: 'newsprint', swatch: 0xd4ccb4, fx: 0x5a5a5a,
    lore: 'One morning he unfolded himself from a newspaper instead. He reads his own headlines when he thinks nobody is looking.',
    pal: { outline: 0x080808, deep: 0x3a3a3a, mid: 0x5a5a5a, light: 0xe6e0cc, core: 0xffffff, shade: 0xa49c84, void: 0x080808 },
    vfx: { hit: { shape: 'paper', colors: [0xf4f0e0, 0x5a5a5a, 0x1e1e1e], n: 9, ring: 0x3a3a3a }, trail: 0xe6e0cc } },
  // GOLD LEAF (kami_draw.py 'gold'): gilded paper and a pink silk sash, folded for a festival
  { name: 'GOLD LEAF', sheetSet: 'gold', swatch: 0xf0cc60, fx: 0xe04a9a,
    lore: 'Folded for the festival of lanterns out of the one sheet of gold leaf in the whole archive. The Archivist has asked for it back. Twice.',
    pal: { outline: 0x3a2808, deep: 0xb02870, mid: 0xe04a9a, light: 0xfce8a0, core: 0xffffff, shade: 0xc09430, void: 0x200414 },
    vfx: { hit: { shape: 'star', colors: [0xfce8a0, 0xe04a9a, 0xffffff], n: 10, ring: 0xf0cc60, glint: true }, trail: 0xfce8a0, aura: { motes: { colors: [0xfce8a0, 0xe04a9a], rate: 8 } } } },
  // kami_draw.py: blossom-pink paper, a leaf-green sash (sakura)
  { name: 'SAKURA FOLD', sheetSet: 'sakura', swatch: 0xffd0e0, fx: 0x4ab84a,
    lore: 'Folded from a cherry blossom festival poster on the one day a year the archive lets its windows open.',
    pal: { outline: 0x4a2030, deep: 0x2a8a3a, mid: 0x4ab84a, light: 0xffe8f0, core: 0xffffff, shade: 0xe8a0b8, void: 0x200810 },
    vfx: { hit: { shape: 'paper', colors: [0xffd0e0, 0x4ab84a, 0xffffff], n: 10, ring: 0xffd0e0 }, trail: 0x4ab84a, aura: { motes: { colors: [0xffd0e0, 0xffffff], rate: 7 } } } },
  // kami_draw.py: drafting paper with white lines (blueprint)
  { name: 'BLUEPRINT', sheetSet: 'blueprint', swatch: 0x4a8ae0, fx: 0xffffff,
    lore: 'He unfolded himself from the plans for the Sanctum. Every crease on him is a wall that was never built.',
    pal: { outline: 0x0a1a3a, deep: 0x2a5aa8, mid: 0x4a8ae0, light: 0xd8ecff, core: 0xffffff, shade: 0x2a5aa8, void: 0x0a1a3a },
    vfx: { hit: { shape: 'paper', colors: [0x9ac8ff, 0xffffff, 0x4a8ae0], n: 10, ring: 0x4a8ae0 }, trail: 0xffffff } },
  // kami_draw.py: sepia parchment and old wax red (scroll)
  { name: 'THE FIRST SCROLL', sheetSet: 'scroll', swatch: 0xd8b880, fx: 0xa8302a,
    lore: 'The oldest page in the archive is a scroll nobody can read. When he wears it, the writing on it moves.',
    pal: { outline: 0x3a2410, deep: 0x7a1a18, mid: 0xa8302a, light: 0xf0d8a8, core: 0xffffff, shade: 0xa88450, void: 0x1a0404 },
    vfx: { hit: { shape: 'paper', colors: [0xf0d8a8, 0xa8302a, 0xfff0d0], n: 10, ring: 0xd8b880 }, trail: 0xa8302a } },
  // kami_draw.py: indigo-dyed paper with a gold sash (washi)
  { name: 'WASHI NIGHT', sheetSet: 'washi', swatch: 0x3a4888, fx: 0xf8d060,
    lore: 'Indigo paper made by hand, folded under a lamp at midnight. The gold sash is the one sheet of leaf he got to keep.',
    pal: { outline: 0x0a0e24, deep: 0x222c5a, mid: 0x3a4888, light: 0xf8d060, core: 0xffffff, shade: 0x222c5a, void: 0x0a0e24 },
    vfx: { hit: { shape: 'star', colors: [0xf8d060, 0x8a9ae0, 0xffffff], n: 10, ring: 0x3a4888 }, trail: 0xf8d060, aura: { motes: { colors: [0xf8d060, 0x8a9ae0], rate: 7 } } } },
  // kami_draw.py: paper soaked black with ink, a crimson seal (inkwash)
  { name: 'INKWASH', sheetSet: 'inkwash', swatch: 0x38383f, fx: 0xe02a3a,
    lore: 'Somebody spilled the whole ink pot over him. He decided he liked it. The seal is the only part that stayed red.',
    pal: { outline: 0x08080a, deep: 0xa81020, mid: 0xe02a3a, light: 0x7a7a84, core: 0xffffff, shade: 0x22222a, void: 0x08080a },
    vfx: { hit: { shape: 'paper', colors: [0x38383f, 0xe02a3a, 0x7a7a84], n: 10, ring: 0xe02a3a }, trail: 0xe02a3a } },
  // KITSUNE (MIRACLE, shop: cos-kitsune; kami_draw.py `kitsune`, animations trio_moves.py `kitsune_own`): a fox spirit folded
  // from shrine paper - a snouted fox mask and ears, haori, shimenawa rope with shide, vermilion hakama, geta, a kagura suzu
  // bell tree; his own idle THE FOX, run THE FOX DASH, PAPER CUT pounce and taunt FOX LEAP;
  // NINE PAPER TAILS fan out behind him and sway, three foxfires circle him, his hits burst into blue foxfire (aura
  // `kitsune`); arrival `foxfire`
  { name: 'KITSUNE', sheetSet: 'kitsune', shop: 'cos-kitsune', swatch: 0xff4a2a, fx: 0x8ad8ff,
    lore: 'A fox lived in the shrine at the edge of the Archive for nine hundred years, and every hundred years it folded itself one more tail out of the prayers people left there.',
    pal: { outline: 0x2a0604, deep: 0xd8261a, mid: 0xff4a2a, light: 0xffffff, core: 0xffffff, shade: 0xd8c8b0, void: 0x0a1a2a, accent: 0x8ad8ff },
    vfx: { hit: { shape: 'wisp', colors: [0x8ad8ff, 0xffffff, 0x3a8aff], n: 10, ring: 0x8ad8ff }, trail: 0x8ad8ff, aura: { kitsune: true } } },
  ms('ORIGAMI', 1, 0x6ab0ff, 'His first fold was a crane. It took him four hundred tries. The other three hundred and ninety-nine are in the bin.', KMG, { paper: { to: 210, sat: 0.35 }, red: { to: 220, sat: 1.0 } }, 'paper', [0x6ab0ff, 0xd8ecff, 0xffffff]),
  ms('SENBAZURU', 2, 0xff9ac8, 'A thousand cranes, folded one a day. On the last one, he made a wish. He will not say what it was.', KMG, { paper: { to: 330, sat: 0.3 }, red: { to: 330, sat: 0.9, val: 1.1 } }, 'paper', [0xff9ac8, 0xffe0f0, 0xffffff]),
  ms('BLACK INK', 3, 0x2a2a36, 'He fell in the ink pot. He liked it. Every cut he makes now leaves a mark that does not wash out.', KMG, { paper: { to: 240, sat: 0.2, val: 0.28 }, red: { to: 0, sat: 1.1, val: 1.2 } }, 'splat', [0x2a2a36, 0xf0503c, 0xffffff]),
  ms('THE LAST PAGE', 4, 0xffd860, 'The final page of the archive, the one that ends the story. He folded it into himself so nobody could read it.', KMG, { paper: { ramp: GOLD_RAMP, lo: 0.55, hi: 1 }, red: { ramp: KING_CAPE_RAMP, lo: 0.1, hi: 0.6 } }, 'star', [0xffd860, 0xfff6dc, 0xffffff], { outline: 0x6a4a10 }),
];

// VITRAIL: the rose window. Groups: the lead came (dark), the star's violet, the gilt - and every glass colour by hue
const VRG = {
  lead: { s: [0, 0.4], v: [0, 0.5], center: 0 },
  violet: { h: [262, 300], s: [0.3, 1], v: [0.3, 1], center: 275 },
  gilt: { h: [36, 52], s: [0.45, 1], v: [0.45, 1], center: 44 },
  ruby: { h: [345, 360], s: [0.5, 1], v: [0.35, 1], center: 353 },
  sapphire: { h: [210, 232], s: [0.5, 1], v: [0.35, 1], center: 220 },
  emerald: { h: [130, 160], s: [0.5, 1], v: [0.3, 1], center: 143 },
};
SKINS['vitrail'] = [
  { name: 'DEFAULT', swatch: 0xb87aff, vfx: { hit: { shape: 'poly', colors: [0xe0283e, 0x2a66e0, 0xf2b42a, 0xffffff], n: 10, ring: 0xb87aff }, trail: 0xb87aff } },
  // THE NIGHT WINDOW (vitrail_draw.py 'nocturne'): the same window by moonlight - blues, teals and silver
  { name: 'THE NIGHT WINDOW', sheetSet: 'nocturne', swatch: 0x5a7ad8, fx: 0x9ac8ff,
    lore: 'Nobody in the chapel ever saw the window at night - they were all asleep. The window was not. It watched the moon cross the Sanctum ten thousand times, and it remembers every one in blue.',
    pal: { outline: 0x0e1020, deep: 0x24408e, mid: 0x9ac8ff, light: 0xe8f2ff, core: 0xffffff, shade: 0x3a4058, void: 0x0e1020, accent: 0xd8e2f4 },
    vfx: { hit: { shape: 'poly', colors: [0x9ac8ff, 0xc8d8f0, 0xffffff], n: 10, ring: 0x5a7ad8 }, trail: 0x9ac8ff, aura: { motes: { colors: [0x9ac8ff, 0xd8e2f4], rate: 6 } } } },
  // THE BURNING ROSE (vitrail_draw.py 'ember'): the window as it was on the night the chapel burned - amber and charred lead
  { name: 'THE BURNING ROSE', sheetSet: 'ember', swatch: 0xff8a2a, fx: 0xff8a2a,
    lore: 'Long before the Starfall, the chapel burned once. The window was the only thing left standing in the ash, glowing like a coal for three days. Some of the glass never cooled.',
    pal: { outline: 0x080404, deep: 0xa83a1a, mid: 0xff9a2a, light: 0xfff0b0, core: 0xffffff, shade: 0x241612, void: 0x080404, accent: 0xff6a1a },
    vfx: { hit: { shape: 'spark', colors: [0xff9a2a, 0xffc84a, 0xffffff], n: 11, ring: 0xff6a1a }, trail: 0xff8a2a, aura: { inferno: true } } },
  // vitrail_draw.py: moss robe, leaf-glass panes (verdant)
  { name: 'THE GREEN WINDOW', sheetSet: 'verdant', swatch: 0x4aa85a, fx: 0x8aff6a,
    lore: 'A window from the Elder Grove\'s old chapel, long overgrown. Ivy grew through the lead until the glass turned the colour of the leaves.',
    pal: { outline: 0x06180a, deep: 0x2a7a3a, mid: 0x4aa85a, light: 0xd4e8d0, core: 0xffffff, shade: 0x184a24, void: 0x06180a, accent: 0xf2c84a },
    vfx: { hit: { shape: 'poly', colors: [0x8aff6a, 0xffb03a, 0xffffff], n: 10, ring: 0x4aa85a }, trail: 0x8aff6a, aura: { motes: { colors: [0x8aff6a, 0xe8ff6a], rate: 7 } } } },
  // vitrail_draw.py: deep-sea teal, silver lead (abyss)
  { name: 'THE DROWNED WINDOW', sheetSet: 'abyss', swatch: 0x1e6a88, fx: 0x3af0ff,
    lore: 'A shipwreck\'s chapel window, lying at the bottom of the sea for three hundred years. It still glows the colour of the water.',
    pal: { outline: 0x02121c, deep: 0x104a66, mid: 0x1e6a88, light: 0xa8d8e8, core: 0xffffff, shade: 0x082e44, void: 0x02121c, accent: 0xb8d8e8 },
    vfx: { hit: { shape: 'poly', colors: [0x3af0ff, 0x8af0ff, 0xffffff], n: 10, ring: 0x1e6a88 }, trail: 0x3af0ff, aura: { motes: { colors: [0x8af0ff, 0xffffff], rate: 6 } } } },
  // vitrail_draw.py: a crimson robe with heavy gold, ivory glass (cardinal)
  { name: 'CARDINAL', sheetSet: 'cardinal', swatch: 0xc03a3a, fx: 0xffd04a,
    lore: 'Robes of office for a window that thinks it outranks everyone in the chapel. It is not wrong.',
    pal: { outline: 0x200408, deep: 0x8a1a22, mid: 0xc03a3a, light: 0xf4ecd8, core: 0xffffff, shade: 0x5a0a14, void: 0x200408, accent: 0xf2c84a },
    vfx: { hit: { shape: 'star', colors: [0xffd04a, 0xc03a3a, 0xffffff], n: 10, ring: 0xc03a3a }, trail: 0xffd04a, aura: { motes: { colors: [0xffd04a, 0xc03a3a], rate: 7 } } } },
  // vitrail_draw.py: bone-white robe, black lead, a red crack (ossuary)
  { name: 'OSSUARY', sheetSet: 'ossuary', swatch: 0xe8e0c8, fx: 0xff2a3a,
    lore: 'Some chapels keep their glass in the windows. One kept bones in them instead. He visited once. Something followed him back.',
    pal: { outline: 0x2a2418, deep: 0x8a7a5a, mid: 0xc8bc98, light: 0xfffbe8, core: 0xffffff, shade: 0x8a7a5a, void: 0x101014, accent: 0xff2a3a },
    vfx: { hit: { shape: 'shard', colors: [0xe8e0c8, 0xff2a3a, 0xffffff], n: 10, ring: 0xff2a3a }, trail: 0xff2a3a, aura: { motes: { colors: [0xe8e0c8, 0xff2a3a], rate: 7 } } } },
  // vitrail_draw.py: a white robe, clear glass, every pane a pure colour (prism)
  { name: 'PRISM', sheetSet: 'prism', swatch: 0xffffff, fx: 0x3ad8ff,
    lore: 'If you shine one light through him it comes out the other side as every colour at once. He considers this his best trick.',
    pal: { outline: 0x3a3a50, deep: 0x8a3aff, mid: 0x3ad8ff, light: 0xffffff, core: 0xffffff, shade: 0xa8a8c0, void: 0x0c0c12, accent: 0xffe83a },
    vfx: { hit: { shape: 'poly', colors: [0xff3a6a, 0x3ad8ff, 0xffe83a, 0x8a3aff], n: 10, ring: 0xffffff }, trail: 0x3ad8ff, aura: { motes: { colors: [0xff3a6a, 0x3ad8ff], rate: 7 } } } },
  // JADE WYRM (MIRACLE, shop: cos-wyrm; vitrail_draw.py `wyrm`, animations trio_moves.py `wyrm_own`): the dragon from the
  // window's lowest pane - a jade dragon helm with antlers and whiskers, a pale mane, scale armour, gold talons, the PEARL in
  // his hand; his own idle THE DRAGON STANCE, run THE SERPENT GLIDE, UMBRA strike and taunt THE PEARL; a GLASS DRAGON of jade panes coils round him, passing behind
  // and in front, its pearl glowing; hits scatter jade shards (aura `wyrm`); arrival `wyrm-coil`
  { name: 'JADE WYRM', sheetSet: 'wyrm', shop: 'cos-wyrm', swatch: 0x1a9a64, fx: 0x6affd8,
    lore: 'The bottom pane of the rose window showed a dragon guarding a pearl. When the star broke the glass, the dragon was the only thing that did not fall. It just uncoiled.',
    pal: { outline: 0x021a10, deep: 0x1a9a64, mid: 0x3ad890, light: 0xfff07a, core: 0xffffff, shade: 0x0c5a3a, void: 0x021a10, accent: 0xf2c84a },
    vfx: { hit: { shape: 'shard', colors: [0x3ad890, 0xf2c84a, 0xeafff4], n: 11, ring: 0x6affd8, glint: true }, trail: 0x3ad890, aura: { wyrm: true } } },
  ms('CHAPEL DUST', 1, 0xd8c8a8, 'A century of candle smoke had dulled every pane before the star came through. Some of it never washed off.', VRG, { ruby: { sat: 0.35 }, sapphire: { sat: 0.35 }, emerald: { sat: 0.35 }, violet: { sat: 0.5 }, gilt: { sat: 0.5 } }, 'poly', [0xd8c8a8, 0xf0e8d8, 0xffffff]),
  ms('VESPERS', 2, 0xff7aa8, 'The evening prayer, when the low sun came through the window sideways and turned the whole nave pink. He keeps that hour in his glass.', VRG, { ruby: { to: 330 }, sapphire: { to: 290 }, emerald: { to: 20 }, violet: { to: 320, sat: 1.0 } }, 'poly', [0xff7aa8, 0xffd0a0, 0xffffff]),
  ms('THE SEVENTH HOUR', 3, 0x6affd8, 'The window was named for seven hours. Nobody alive remembers what the seventh one was for. He does. He will not tell.', VRG, { ruby: { to: 170 }, sapphire: { to: 190 }, emerald: { to: 150 }, violet: { to: 165, sat: 1.0 }, lead: { val: 0.6 } }, 'poly', [0x6affd8, 0xd8fff4, 0xffffff], { vfx: { aura: { motes: { colors: [0x6affd8, 0xffffff], rate: 6 } } } }),
  ms('SANCTUM REBORN', 4, 0xffd860, 'Every pane of him gilded, the lead turned to gold. This is what the window looked like on the day the Sanctum was first built - before anyone needed it to remember anything.', VRG, { lead: { ramp: GOLD_RAMP, lo: 0.1, hi: 0.45 }, ruby: { to: 45 }, sapphire: { to: 40, sat: 0.6 }, emerald: { to: 50 }, violet: { to: 0, sat: 0, val: 1.5 } }, 'star', [0xffd860, 0xfff6dc, 0xffffff], { outline: 0x6a4a10 }),
];

// NULL: the swordsman with no shadow (null_draw.py LOOKS). Groups: the black (coat, hair, trousers), the violet (lining, eye, blade).
// His five drawn costumes are video-game homages of our own (no real game's characters, names or logos), and each has
// its own THEME (`music`): worn by a player in a match on AUTO, it plays instead of the stage's music (MatchScene.startMusic).
const NLG = {
  black: { s: [0, 0.45], v: [0, 0.45], center: 0 },
  violet: { h: [255, 295], s: [0.3, 1], v: [0.3, 1], center: 270 },
};
// LIMIT (sawLimit.js / limit_draw.py, a test fighter): one look for now - engine orange on black; his demon wears it too
// WEB WARRIOR (test fighter): DEFAULT + four drawn costumes
SKINS['sizzle'] = [
  { name: 'DEFAULT', swatch: 0xff7a1f, vfx: { hit: { shape: 'spark', colors: [0xfff6cf, 0xffc832, 0xff7a1f], n: 10, ring: 0xc92a12 }, trail: 0xff7a1f } },
];
SKINS['bounce'] = [
  { name: 'DEFAULT', swatch: 0x66becb, vfx: { hit: { shape: 'spark', colors: [0xffffff, 0xb8eef4, 0x66becb], n: 10, ring: 0x78a66c }, trail: 0x66becb } },
];
SKINS['webw'] = [
  { name: 'DEFAULT', swatch: 0x9a6aff, vfx: { hit: { shape: 'spark', colors: [0xffffff, 0xd8c6ff, 0x9a6aff], n: 10, ring: 0x5a2ad0 }, trail: 0x9a6aff } },
  // DIAL-UP 98 (webw_draw.py 'retro'): a beige computer kid - teal desktop on the screen, an hourglass; classic orange fire
  { name: 'DIAL-UP 98', sheetSet: 'retro', swatch: 0xd8c8a2, fx: 0x2ac8c8,
    lore: 'He found the old beige machine in a skip, still warm. It took eleven minutes to boot and screamed down the phone line the whole time, and when the noise stopped he was looking out through its screen. He does not mind the wait. Good things buffer.',
    pal: { outline: 0x2a2414, deep: 0x065a5a, mid: 0x2ac8c8, light: 0xb8fff8, core: 0xffffff, shade: 0x9a8a64, void: 0x0a0806, accent: 0xff9a2a },
    wwFx: { deep: 0x108a8a, mid: 0x2ac8c8, light: 0xc8fff8, green: 0xff9a2a, dark: 0x062a2a, ink: 0x2a2414, fire: [0xfff8d0, 0xffd84a, 0xff8a1a, 0xc83a08] },
    vfx: { hit: { shape: 'spark', colors: [0xffffff, 0x2ac8c8, 0xffd84a], n: 10, ring: 0x108a8a }, trail: 0x2ac8c8 } },
  // VAPOR DREAM (webw_draw.py 'vapor'): pastel pink and cyan, a sunset on the screen; pink-to-cyan fire
  { name: 'VAPOR DREAM', sheetSet: 'vapor', swatch: 0xff8ac8, fx: 0x7ae8f0,
    lore: 'Somewhere on the web there is a mall that closed in 1996 and never stopped playing its music. He lives there now, mostly. The fountain still works. The sun on his screen has been setting for thirty years and it is in no hurry.',
    pal: { outline: 0x3a1430, deep: 0xd85aa8, mid: 0xff8ac8, light: 0xffd8ec, core: 0xffffff, shade: 0x3ac0c8, void: 0x10042a, accent: 0x7ae8f0 },
    wwFx: { deep: 0xd85aa8, mid: 0xff8ac8, light: 0xb8fff8, green: 0x7affff, dark: 0x220a48, ink: 0x3a1430, fire: [0xffffff, 0xb8fff8, 0xff8ac8, 0x7a3ad0] },
    vfx: { hit: { shape: 'spark', colors: [0xffffff, 0xff8ac8, 0x7ae8f0], n: 10, ring: 0xd85aa8 }, trail: 0xff8ac8, aura: { motes: { colors: [0xff8ac8, 0x7ae8f0], rate: 7 } } } },
  // LIVE STREAMER (webw_draw.py 'stream'): black with RGB light strips, a headset, a grin on the screen; rainbow fire
  { name: 'LIVE STREAMER', sheetSet: 'stream', swatch: 0x3affd8, fx: 0xff3a7a,
    lore: 'He has been live for nine hundred days straight. The chat never sleeps, so neither does he. Every fight is content, every KO gets clipped, and the grin on his screen is the one thing that never lags. Like and subscribe. Or else.',
    pal: { outline: 0x040406, deep: 0x8a5aff, mid: 0x3affd8, light: 0xb8fff0, core: 0xffffff, shade: 0x26262e, void: 0x020204, accent: 0xff3a7a },
    wwFx: { deep: 0x26262e, mid: 0x3affd8, light: 0xb8fff0, green: 0xff3a7a, dark: 0x0e0e1a, ink: 0x040406, fire: [0xffffff, 0xfff0a0, 0xff3a7a, 0x8a5aff], rgb: true },
    vfx: { hit: { shape: 'spark', colors: [0xff3a7a, 0x3affd8, 0xfff03a], n: 12, ring: 0x8a5aff }, trail: 0x3affd8 } },
  // WIPERWARE (webw_draw.py 'wiper'): the final boss, made small - a beige all-in-one head with two red spikes and his
  // skull on a cracked red screen, a heart on wires, a red pixel cape, hazard-striped cables; red-and-black fire
  { name: 'WIPERWARE', sheetSet: 'wiper', swatch: 0xd6161e, fx: 0xff2a2a,
    lore: 'After SECTOR ZERO went quiet, one file was left on the board: a small copy of the thing that ran it, still warm, still grinning. He found it, opened it, and now it looks out through his screen. It says it is a backup. It says it only wants to help free up some space.',
    pal: { outline: 0x0b0306, deep: 0x5a080c, mid: 0xd6161e, light: 0xff8a8a, core: 0xffffff, shade: 0x222226, void: 0x020000, accent: 0xd9ccaa },
    wwFx: { deep: 0x5a080c, mid: 0xd6161e, light: 0xffb0b0, green: 0xd9ccaa, dark: 0x140406, ink: 0x0b0306, fire: [0xfff0e0, 0xff5a5a, 0xd6161e, 0x2a0406] },
    vfx: { hit: { shape: 'spark', colors: [0xffffff, 0xff3a3a, 0xd9ccaa], n: 12, ring: 0x9e1018 }, trail: 0xd6161e, aura: { motes: { colors: [0xd6161e, 0x9e1018], rate: 8 } } } },
];
SKINS['limit'] = [
  { name: 'DEFAULT', swatch: 0xf06a14, vfx: { hit: { shape: 'spark', colors: [0xfff0a0, 0xffa83a, 0xf06a14], n: 10, ring: 0xa03a0a }, trail: 0xf06a14 } },
  // HAZMAT (limit_draw.py 'hazmat'): yellow hazard suit, gas mask, a toxic barrel for an engine; green fire and sparks
  { name: 'HAZMAT', sheetSet: 'hazmat', swatch: 0xe8b818, fx: 0xa0f040,
    lore: 'The scrapyard took in a truckload of drums with the labels scratched off. He wore the suit to open them. The engine drank what was inside and has burned green ever since. He has stopped wearing the suit for safety. He wears it now so people know to stand back.',
    pal: { outline: 0x2a1e02, deep: 0x307010, mid: 0x60c020, light: 0xa0f040, core: 0xeaffc0, shade: 0x242c20, void: 0x040604, accent: 0xffe040 },
    ltFx: { fire: [0xeaffc0, 0xa0f040, 0x50c020, 0x1a5008], spark: [0xeaffc0, 0xa0ff40, 0xffe040, 0xffffff] },
    vfx: { hit: { shape: 'spark', colors: [0xeaffc0, 0xa0f040, 0xffe040], n: 10, ring: 0x307010 }, trail: 0xa0f040, aura: { motes: { colors: [0xa0f040, 0xeaffc0], rate: 6 } } } },
  // ONI LACQUER (limit_draw.py 'oni'): red lacquer plate over black, white hair, an oni half-mask; gold fire and sparks
  { name: 'ONI LACQUER', sheetSet: 'oni', swatch: 0xe8323a, fx: 0xffd84a,
    lore: 'A shrine at the edge of the yard had a mask nobody would touch. He touched it. He wears it on the side of his head so it can see where he is going, and when the engine takes him the mask takes his face. The lacquer was his idea. The mask approves.',
    pal: { outline: 0x1a0204, deep: 0x5a0810, mid: 0xe8323a, light: 0xffd84a, core: 0xfff4b0, shade: 0x2e0e10, void: 0x060202, accent: 0xffd84a },
    ltFx: { fire: [0xfff4b0, 0xffd84a, 0xe8323a, 0x6a0810], spark: [0xfff4b0, 0xffd84a, 0xffffff, 0xe8323a] },
    vfx: { hit: { shape: 'spark', colors: [0xfff4b0, 0xffd84a, 0xe8323a], n: 10, ring: 0xa8141e }, trail: 0xe8323a, aura: { motes: { colors: [0xffd84a, 0xe8323a], rate: 7 } } } },
  // ICEBREAKER (limit_draw.py 'frost'): parka, fur hood, snow goggles, ice saws; ice-blue fire, white sparks
  { name: 'ICEBREAKER', sheetSet: 'frost', swatch: 0x3a88d0, fx: 0x7ae8ff,
    lore: 'One winter the yard froze solid and the crushers stopped. His engine did not. He cut a road through the ice to the city and back, every day, for a month, with nobody asking him to. The engine runs cold now. It still burns.',
    pal: { outline: 0x061830, deep: 0x1a4a8a, mid: 0x3a88d0, light: 0x7ae8ff, core: 0xffffff, shade: 0x1a223a, void: 0x02040a, accent: 0xe8323a },
    ltFx: { fire: [0xffffff, 0xeaffff, 0x7ae8ff, 0x2aa8e8], spark: [0xffffff, 0xeaffff, 0x7ad8ff, 0xd8f4ff] },
    vfx: { hit: { shape: 'spark', colors: [0xffffff, 0x7ae8ff, 0x3a88d0], n: 10, ring: 0x1a4a8a }, trail: 0x7ae8ff, aura: { motes: { colors: [0xeaffff, 0x7ae8ff], rate: 6 } } } },
  // NIGHT RIDER (limit_draw.py 'rider'): leather jacket with flames, pompadour, shades, chrome saws; blue fire
  { name: 'NIGHT RIDER', sheetSet: 'rider', swatch: 0x2a2a32, fx: 0x5ab8ff,
    lore: 'He bolted the engine to a bike frame once, just to see. It went faster than the bike could hold together. He kept the jacket, the shades and the habit of riding the overpass at midnight, sparks off both hands like two exhausts.',
    pal: { outline: 0x040406, deep: 0x2a2a32, mid: 0x5ab8ff, light: 0xd8f4ff, core: 0xffffff, shade: 0x16161c, void: 0x040406, accent: 0xff6a14 },
    ltFx: { fire: [0xffffff, 0xd8f4ff, 0x5ab8ff, 0x2a5aff], spark: [0xffffff, 0xd8f4ff, 0x7ad8ff, 0xffc83a] },
    vfx: { hit: { shape: 'spark', colors: [0xffffff, 0x5ab8ff, 0x2a5aff], n: 10, ring: 0x0a1a6a }, trail: 0x5ab8ff, aura: { motes: { colors: [0x5ab8ff, 0xd8f4ff], rate: 7 } } } },
  // GOLDEN GEAR (limit_draw.py 'gold'): white and gold, royal purple, gilded saws with ruby chains; gold fire, ruby sparks
  { name: 'GOLDEN GEAR', sheetSet: 'gold', swatch: 0xffd84a, fx: 0xffd84a,
    lore: 'The scrapyard has a legend: a kid who once rebuilt a dead engine so well it sang. The legend says he wore white. He did not - he wore grease. But he heard the legend, and he liked it, and now on the nights that matter he wears white and gold, and the engine sings.',
    pal: { outline: 0x2a1802, deep: 0x8a5a08, mid: 0xffd84a, light: 0xfff4b0, core: 0xffffff, shade: 0xc8bca8, void: 0x2a241c, accent: 0xff3a5a },
    ltFx: { fire: [0xffffff, 0xfff4b0, 0xffd84a, 0xe0a018], spark: [0xffffff, 0xfff4b0, 0xffd84a, 0xff3a5a] },
    vfx: { hit: { shape: 'star', colors: [0xffffff, 0xffd84a, 0xff3a5a], n: 11, ring: 0xe0a018 }, trail: 0xffd84a, aura: { motes: { colors: [0xffd84a, 0xfff4b0], rate: 5 } } } },
];

SKINS['null'] = [
  { name: 'DEFAULT', swatch: 0xa060ff, vfx: { hit: { shape: 'spark', colors: [0xa060ff, 0xd8b8ff, 0xffffff], n: 9, ring: 0x6a3ec8 }, trail: 0xa060ff } },
  // DOT MATRIX (null_draw.py 'dotmatrix'): the handheld - four greens, nothing else
  { name: 'DOT MATRIX', sheetSet: 'dotmatrix', swatch: 0x8bac0f, fx: 0x9bbc0f, music: 'bgm_null_dotmatrix',
    lore: 'Somewhere there is a grey handheld with a cartridge nobody remembers buying. On its little green screen a swordsman with no shadow waits at the edge of every level. The batteries died in 1991. He did not.',
    pal: { outline: 0x0f380f, deep: 0x306230, mid: 0x8bac0f, light: 0x9bbc0f, core: 0x9bbc0f, shade: 0x0f380f, void: 0x0f380f, accent: 0x9bbc0f },
    vfx: { hit: { shape: 'square', colors: [0x9bbc0f, 0x8bac0f, 0x306230], n: 8, ring: 0x306230 }, trail: 0x8bac0f, aura: { motes: { colors: [0x8bac0f, 0x9bbc0f], rate: 7 } } } },
  // NIGHT CARTRIDGE (null_draw.py 'cartridge'): an 8-bit gothic vampire hunter - crimson coat, gold trim
  { name: 'NIGHT CARTRIDGE', sheetSet: 'cartridge', swatch: 0xa81000, fx: 0xf8b800, music: 'bgm_null_cartridge',
    lore: 'Stage 1: the castle gate. Stage 6: the clock tower. Stage 7 does not exist - the cartridge only holds six. He has been on stage 7 for a very long time.',
    pal: { outline: 0x000000, deep: 0x881400, mid: 0xf83800, light: 0xfcc0b0, core: 0xfcfcfc, shade: 0x503000, void: 0x000000, accent: 0xf8b800 },
    vfx: { hit: { shape: 'square', colors: [0xf83800, 0xf8b800, 0xfcfcfc], n: 9, ring: 0xa81000 }, trail: 0xf83800, aura: { motes: { colors: [0xf8b800, 0xf83800], rate: 6 } } } },
  // WORLD WARRIOR (null_draw.py 'warrior'): a 16-bit arcade fighter of our own - an indigo gi, a long white headband
  { name: 'WORLD WARRIOR', sheetSet: 'warrior', swatch: 0x5a4aa8, fx: 0xffc83a, music: 'bgm_null_warrior',
    lore: 'The cabinet said ROUND 1. It never said ROUND 2. He beat every challenger in the arcade, then the arcade, then the street outside it. He still bows before every fight.',
    pal: { outline: 0x0a061c, deep: 0x3a2e7a, mid: 0xffc83a, light: 0xfff0a0, core: 0xffffff, shade: 0x22184a, void: 0x0a061c, accent: 0xff5a3a },
    vfx: { hit: { shape: 'star', colors: [0xffc83a, 0xff5a3a, 0xffffff], n: 10, ring: 0xffc83a }, trail: 0xffc83a, aura: { motes: { colors: [0xffc83a, 0xffffff], rate: 6 } } } },
  // CRYSTAL HERO (null_draw.py 'crystal'): a 32-bit RPG hero - silver hair, midnight coat, crimson scarf, a crystal sword
  { name: 'CRYSTAL HERO', sheetSet: 'crystal', swatch: 0x3a5aa8, fx: 0x7ae8ff, music: 'bgm_null_crystal',
    lore: 'Disc 3 of 4. The hero was supposed to die here, under the crystal, so the story could go on without him. He read the script, put it down, and drew his sword instead.',
    pal: { outline: 0x040a1c, deep: 0x3a8ac8, mid: 0x7ae8ff, light: 0xd8fcff, core: 0xffffff, shade: 0x122248, void: 0x040a1c, accent: 0xe83a4a },
    vfx: { hit: { shape: 'poly', colors: [0x7ae8ff, 0xd8fcff, 0xffffff], n: 10, ring: 0x3a8ac8 }, trail: 0x7ae8ff, aura: { motes: { colors: [0x7ae8ff, 0xffffff], rate: 7 } } } },
  // ASHEN (null_draw.py 'ashen'): a dark-fantasy wanderer - a hooded ash-grey cloak, ember eyes, a broken greatsword
  { name: 'ASHEN', sheetSet: 'ashen', swatch: 0x6a6458, fx: 0xff8a2a, music: 'bgm_null_ashen',
    lore: 'A kingdom of ash where the fire is going out. Everyone there has died a hundred times and come back a little less. He came back a little MORE - which is how they knew he did not belong.',
    pal: { outline: 0x0c0a08, deep: 0xc04a14, mid: 0xff8a2a, light: 0xffd08a, core: 0xfff0c8, shade: 0x2e2a24, void: 0x0c0a08, accent: 0xffd08a },
    vfx: { hit: { shape: 'spark', colors: [0xff8a2a, 0xffd08a, 0xfff0c8], n: 10, ring: 0xc04a14 }, trail: 0xff8a2a, aura: { inferno: true } } },
  // SLUGGER (null_draw.py 'slugger'): a cleanup hitter of our own - pinstripes, a red 0, a navy cap, a wooden bat. His own
  // stance, run, swings, slide and called shot (trio_moves.py null_own_for), ballgame call-outs (fighterNull.js NL_SLUG),
  // a baseball for TSUKIGIRI, THE HOME RUN on every KO (nlHomeRun), a walk-up arrival and the WALK-OFF outro (nullOutros.js)
  { name: 'SLUGGER', sheetSet: 'slugger', swatch: 0x34428a, fx: 0xe8323a, music: 'bgm_null_slugger',
    lore: 'Bottom of the ninth, two outs, down by three. The batter walking up wears number 0 - which the league says is not a number. The pitcher throws it anyway. Nobody ever finds the ball.',
    pal: { outline: 0x060a1c, deep: 0x34428a, mid: 0xf2f0ea, light: 0xffffff, core: 0xffffff, shade: 0x1e285e, void: 0x060a1c, accent: 0xe8323a },
    vfx: { hit: { shape: 'star', colors: [0xffffff, 0xe8323a, 0xffd23f], n: 10, ring: 0xe8323a }, trail: 0xffffff, aura: { motes: { colors: [0xffd23f, 0xffffff], rate: 9 } } } },
  // REAPER (null_draw.py 'reaper'): the hooded harvester - a bone half-mask, a tattered robe with a ghost-green lining, a
  // SCYTHE for the katana. He floats; his own vigil, glide, reaping swing, soul harvest, sweep, toll and taunt
  // (trio_moves.py reaper_own); hits pull souls out of foes into his scythe, TSUKIGIRI throws soul flames, every KO raises a
  // gravestone (fighterNull.js nlReapSouls / nlGrave); the bell tolls on NULL's CLICK; arrival `grave-rise`, outro: NULL's own THE NULL SECOND (encoreOutros.js)
  { name: 'REAPER', sheetSet: 'reaper', swatch: 0x1a1824, fx: 0x7affc8, music: 'bgm_null_reaper',
    lore: 'The other half of the NULL SECOND. Every clock stopped at eleven past midnight - and somebody had to walk the souls that slipped through it home. He took the job without being asked. He has never once been late.',
    pal: { outline: 0x030206, deep: 0x0e7a54, mid: 0x2ad89a, light: 0x7affc8, core: 0xd8fff0, shade: 0x16131e, void: 0x030206, accent: 0x7affc8 },
    vfx: { hit: { shape: 'skull', colors: [0x7affc8, 0xd8fff0, 0x2ad89a], n: 10, ring: 0x2ad89a }, trail: 0x2ad89a, aura: { motes: { shape: 'wisp', colors: [0x7affc8, 0x2ad89a, 0xd8fff0], rate: 5 } } } },
  ms('UNSHEATHED', 1, 0x8a8a9a, 'The first time he drew the sword in front of anyone, the colour went out of everything near it. Some of it never came back.', NLG, { violet: { sat: 0.1, val: 1.2 } }, 'spark', [0xc8c8d8, 0xffffff, 0xffffff]),
  ms('BLOOD MOON CUT', 2, 0xe83a4a, 'KAGARI taught him to fight under a red moon - the only night devils come out without hiding. He learned to wear its colour.', NLG, { violet: { to: 355, sat: 1.0 } }, 'spark', [0xe83a4a, 0xff9a9a, 0xffffff]),
  ms('ELEVENTH MASK', 3, 0x3af0d8, 'The empty slot on KAGARI\'s belt. Every mask he tried to give him slid off his face - there was nothing for a devil to hold. That is the mask he wears: none.', NLG, { violet: { to: 172, sat: 1.0 }, black: { val: 0.8 } }, 'poly', [0x3af0d8, 0xd8fff8, 0xffffff], { vfx: { aura: { motes: { colors: [0x3af0d8, 0xffffff], rate: 6 } } } }),
  ms('THE ABSOLUTE', 4, 0xffffff, 'Zero is not nothing. Zero is where every number starts. Wearing white, he looks like the moment before the first star was lit.', NLG, { black: { ramp: [0x8a86a0, 0xb8b4cc, 0xdcd8ec, 0xf4f2fc, 0xffffff], lo: 0.1, hi: 0.45 }, violet: { to: 275, sat: 0.6, val: 1.3 } }, 'star', [0xffffff, 0xd8b8ff, 0xffffff], { outline: 0x3a3450 }),
];

// MELODIE (melodie.js / melodie_draw.py): three drawn costumes, each an ENDING - TRUE ENDING (white and gold), BAD
// ENDING (black and blood) and NEW GAME+ (cyan and magenta) - two that float and animate their own way (SERAPH, ASTRAL),
// MOONLIGHT (a midnight pianist), then four milestones. Her colour groups: her lilac light
// (hair, halo, lining) and the dark of her suit.
const MLG = {
  lilac: { h: [235, 300], s: [0.15, 1], v: [0.35, 1], center: 265 },
  dark: { s: [0, 0.6], v: [0, 0.35], center: 0 },
};
SKINS['melodie'] = [
  { name: 'DEFAULT', swatch: 0xa68ae0, vfx: { hit: { shape: 'star', colors: [0xa68ae0, 0xe8dcff, 0xffffff], n: 9, ring: 0x5a3aa8 }, trail: 0xa68ae0 } },
  // TRUE ENDING (melodie_draw.py 'true'): white and gold, an angel at the credits
  { name: 'TRUE ENDING', sheetSet: 'true', swatch: 0xf0d070, fx: 0xffd86a,
    lore: 'The ending you only get if you saved everyone. The credits roll over a field of white flowers and she is standing in it, waiting to thank you. Nobody has ever reached it. She is still waiting, and she has started to wonder whether she should go and get you.',
    pal: { outline: 0x4a3c22, deep: 0xd8a830, mid: 0xfcd870, light: 0xfff6c8, core: 0xffffff, shade: 0xc4b494, void: 0x3a2e1a, accent: 0xfff6c8 },
    vfx: { hit: { shape: 'star', colors: [0xfcd870, 0xffffff, 0xfff6c8], n: 11, ring: 0xd8a830 }, trail: 0xfcd870, aura: { motes: { colors: [0xffffff, 0xfcd870], rate: 5 } } } },
  // BAD ENDING (melodie_draw.py 'bad'): black and blood, the ending where nobody wins
  { name: 'BAD ENDING', sheetSet: 'bad', swatch: 0x8a0a16, fx: 0xff2a3a,
    lore: 'The ending where nobody wins. No credits - just the title screen again, a little darker, and her standing where the menu used to be. The halo cracked the first time she let someone lose. It has not stopped bleeding since.',
    pal: { outline: 0x050308, deep: 0x8a0a16, mid: 0xe0202e, light: 0xff6a6a, core: 0xffd0d0, shade: 0x241e2c, void: 0x050308, accent: 0xff2a3a },
    vfx: { hit: { shape: 'spark', colors: [0xe0202e, 0xff6a6a, 0x140810], n: 11, ring: 0x8a0a16 }, trail: 0xe0202e, aura: { motes: { colors: [0xe0202e, 0x140810], rate: 6 } } } },
  // NEW GAME+ (melodie_draw.py 'newgame'): the save file that remembered everything
  { name: 'NEW GAME+', sheetSet: 'newgame', swatch: 0x3ae8ff, fx: 0xff5ae0,
    lore: 'You finished it. You pressed START again. Everything was the same - except her. She remembered. NEW GAME+ keeps your items and your level; it also keeps whatever was watching you the first time.',
    pal: { outline: 0x10062a, deep: 0x2a7ad8, mid: 0x3ae8ff, light: 0xc8fcff, core: 0xffffff, shade: 0x1a2450, void: 0x04060f, accent: 0xff5ae0 },
    vfx: { hit: { shape: 'square', colors: [0x3ae8ff, 0xff5ae0, 0xffffff], n: 10, ring: 0xff5ae0 }, trail: 0x3ae8ff, aura: { motes: { colors: [0x3ae8ff, 0xff5ae0], rate: 6 } } } },
  // SERAPH (melodie_draw.py 'seraph'): six wings, a halo of eyes, a robe for legs - she floats and moves her own way
  // (trio_moves.py melodie_own_for: wings beating in three pairs, the halo rocking); feathers of light fall round her
  { name: 'SERAPH', sheetSet: 'seraph', swatch: 0xffd060, fx: 0xffb040,
    lore: 'What she was before the game made her its last boss: six wings, a halo of rings covered in eyes, a blindfold with one eye painted on it. She was never meant to touch the floor.',
    pal: { outline: 0x5a3a06, deep: 0xd89a20, mid: 0xffd060, light: 0xfff4c0, core: 0xffffff, shade: 0xc8b690, void: 0x4a3c22, accent: 0xffb040 },
    vfx: { mlAura: 'feather', hit: { shape: 'star', colors: [0xffd060, 0xffffff, 0xffb040], n: 12, ring: 0xd89a20 }, trail: 0xffd060, aura: { motes: { colors: [0xffffff, 0xffd060], rate: 5 } } } },
  // ASTRAL (melodie_draw.py 'astral'): the night in her shape - cross-legged on nothing, a zodiac wheel turning behind her
  { name: 'ASTRAL', sheetSet: 'astral', swatch: 0x5a4ae0, fx: 0x9ad8ff,
    lore: 'Turn the lights off in the last room and this is what is left of her: a girl-shaped hole in the night, stars showing through, the zodiac turning behind her.',
    pal: { outline: 0x0a0a30, deep: 0x4a5ad8, mid: 0x9ad8ff, light: 0xe8f0ff, core: 0xffffff, shade: 0x2e2888, void: 0x04020e, accent: 0xf08aff },
    vfx: { mlAura: 'star', hit: { shape: 'star', colors: [0x9ad8ff, 0xffffff, 0xf08aff], n: 12, ring: 0x4a5ad8 }, trail: 0x9ad8ff, aura: { motes: { colors: [0xffffff, 0x9ad8ff, 0xf08aff], rate: 5 } } } },
  // MOONLIGHT (melodie_draw.py 'moonlight'): a midnight pianist - a tailcoat with a keyboard round its hem, a crescent moon
  // for a halo; her own idle (NOCTURNE: swaying in three-four, playing an invisible keyboard) and taunt (CURTAIN CALL)
  // (trio_moves.py melodie_own_for); a keyboard of light under her that lights as she moves, notes of light rising
  // off her, every hit in a combo the next note of a piano scale, and her KOs end in NOCTURNE - a moon and FIN.
  // (fighterMelodie.js mlKeysStep / mlDrawKeys / mlNocturne); arrival `moonrise`, outro: her own ENCORE (encoreOutros.js)
  { name: 'MOONLIGHT', sheetSet: 'moonlight', swatch: 0x24306e, fx: 0xbcd4ff,
    lore: 'The concert hall at the end of the game has one piano and no audience. At midnight, when the moon is in the skylight, she plays it - the same piece every night, a little slower each time, as if she is waiting for someone to come in and ask her to stop.',
    pal: { outline: 0x060818, deep: 0x3c4a9e, mid: 0x8ea6d8, light: 0xd8e4ff, core: 0xffffff, shade: 0x24306e, void: 0x060818, accent: 0xbcd4ff },
    vfx: { mlAura: 'moon', hit: { shape: 'star', colors: [0xbcd4ff, 0xffffff, 0xfffbe6], n: 11, ring: 0x3c4a9e }, trail: 0xbcd4ff, aura: { motes: { colors: [0xffffff, 0xbcd4ff, 0xfffbe6], rate: 6 } } } },
  ms('PIANISSIMO', 1, 0xd8d4e4, 'Very softly. The colour drains out of her the way a held note fades - you lean in to hear the rest of it, and that is when she cuts.', MLG, { lilac: { sat: 0.12, val: 1.15 } }, 'star', [0xd8d4e4, 0xffffff, 0xffffff]),
  ms('MINOR KEY', 2, 0x3a6ad8, 'The same song, three notes lower. Everything she says sounds like an apology. None of it is one.', MLG, { lilac: { to: 220, sat: 0.9 } }, 'star', [0x3a6ad8, 0x9ac0ff, 0xffffff]),
  ms('DISSONANCE', 3, 0x3af0a0, 'Two notes that should never be played together, played together. Her eyes do not blink in this one. Nothing around her quite lines up.', MLG, { lilac: { to: 150, sat: 1.0 }, dark: { val: 0.7 } }, 'poly', [0x3af0a0, 0xd8fff0, 0xffffff], { vfx: { aura: { motes: { colors: [0x3af0a0, 0xffffff], rate: 6 } } } }),
  ms('THE LAST NOTE', 4, 0xfff4c8, 'The one the whole song was walking toward. Held until there is no breath left - white and gold, and then silence, and then, somewhere, applause.', MLG, { dark: { ramp: [0x8a7a5a, 0xc4b494, 0xf0e8d6, 0xfffdf6, 0xffffff], lo: 0.1, hi: 0.45 }, lilac: { to: 45, sat: 0.7, val: 1.3 } }, 'star', [0xfff4c8, 0xfcd870, 0xffffff], { outline: 0x4a3c22 }),
];

// DE LOS MUERTOS (shop_costumes.py 'muertos'): Lacy dressed for the Day of the Dead - a bone-white sugar-skull helmet
// with painted sockets and a crown of marigolds and roses, black-violet lacquer armour dotted with flowers, a papel
// picado scarf, bone gauntlets and an obsidian blade with a marigold edge. Her arrival (muertosIntro.js), her outro
// (muertosOutro.js), her GRAND SLAM's hit (vfx.slam) and her petals / sparks in motion (vfx.aura.muertos - both
// src/fx/muertosFx.js) are her own, and so are her idle VELORIO, flourish and taunt (premiumAnimsData.js, from
// tools/sprites/muertos_flourishes.py).
SKINS['hero-knight'].push({ name: 'DE LOS MUERTOS', sheetSet: 'muertos', swatch: 0xff9a1a, fx: 0xff3ab8, groups: HK, rules: {},
  lore: 'Once a year the knight of a fallen kingdom paints her face and walks the marigold road home - for everyone she could not save, and for the ones who still set a plate for her.',
  pal: { outline: 0x140a18, deep: 0x5a1a4a, mid: 0xff3ab8, light: 0xff9a1a, core: 0xfff0c8, shade: 0x2a1236, void: 0x08040c },
  vfx: { hit: { shape: 'muertos', colors: [0xff9a1a, 0xffc23a, 0xff3ab8, 0x16d0c0], n: 7, ring: 0xff9a1a }, slam: 'muertos', trail: 0xff9a1a,
    // her taunt ¡VIVA LA VIDA! (its frames are in premiumAnimsData.js): a spin, the leap through the petals, the landing and its glint
    taunt: { lines: ['¡VIVA LA VIDA!', '¡AJÚA!', 'FOR THE ONES WHO WAIT.'], fx: [],
      sounds: [[2, 'whoosh', 0.4, 1.3], [9, 'whoosh', 0.4, 1.5], [18, 'jump', 0.4, 1.1], [24, 'petal', 0.6, 1.0], [47, 'land', 0.5, 0.9], [48, 'ding', 0.35, 1.4]] },
    aura: { motes: { colors: [0xff9a1a, 0xff3ab8, 0xffc23a], rate: 6 }, muertos: true } } });

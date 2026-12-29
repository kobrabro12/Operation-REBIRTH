import {FISTS} from './fists.js';
import { YOUNG_LINK } from './youngLink.js';
// Every fighter slot shown on the fighter select screen, in grid order.
// Locked entries are placeholders for fighters still being made.
import { SOUL_SUMMONER } from './soulSummoner.js';
import { MR_WAKE } from './mrWake.js';
import { HERO_KNIGHT } from './heroKnight.js';
import { NU } from './nu.js';
import { AERO } from './aero.js';
import { DEVOTED } from './devoted.js';
import { GNASH } from './gnash.js';
import { LUMEN } from './lumen.js';
import { VANTA } from './vanta.js';
import { NULL } from './null.js';
import { LIMIT } from './sawLimit.js';
import { WEB_WARRIOR } from './webWarrior.js';
import { BOUNCE } from './bounce.js';
import { SIZZLE } from './sizzle.js';
import { MELODIE } from './melodie.js';
import { KAMI } from './kami.js';
import { VITRAIL } from './vitrail.js';
import { LAST_SEEN } from './lastSeen.js';
import { WHAT_ONCE_WAS } from './whatOnceWas.js';
import { PREMIUM_ANIMS } from './premiumAnimsData.js';
import { skinTexture, skinInfo } from './skins.js';

export const ROSTER = [
  { id: 'soul-summoner', name: 'SOUL SUMMONER', def: SOUL_SUMMONER, available: true },
  { id: 'mr-wake', name: 'MR WAKE', def: MR_WAKE, available: true },
  { id: 'hero-knight', name: 'LACY', def: HERO_KNIGHT, available: true },
  // graduated from TEST FIGHTERS (each arrived with a beach costume: SURF ROCK / TIDE POOL)
  { id: 'nu', name: 'NU', def: NU, available: true },
  { id: 'aero', name: 'AERO', def: AERO, available: true },
  // from Mason's sketch: the heavy with the giant axe
  { id: 'gnash', name: 'GNASH', def: GNASH, available: true },
  // the star's last light (lore: THE STARFALL), the neon street samurai, the paper fighter
  { id: 'lumen', name: 'LUMEN', def: LUMEN, available: true },
  { id: 'vanta', name: 'VANTA', def: VANTA, available: true },
  { id: 'kami', name: 'KAMI', def: KAMI, available: true },
  // the Sky Sanctum's broken rose window, reborn: the spell-weaver (the hardest fighter in the game)
  { id: 'vitrail', name: 'VITRAIL', def: VITRAIL, available: true },
  // the swordsman with no shadow (Mason's sheet "Project: Null"): KAGARI's lost apprentice
  { id: 'null', name: 'NULL', def: NULL, available: true },
  { id: 'melodie', name: 'MELODIE', def: MELODIE, available: true },
];

// TEST FIGHTERS (Trinkets > TEST FIGHTERS): experimental fighters people can try in training or against a
// CPU before they join the real roster. They never appear on the fighter select screen or as RANDOM.
export const TEST_ROSTER = [
  { id: 'sizzle', name: 'SIZZLE', def: SIZZLE, tag: 'PROTOTYPE 11',
    notes: 'A MAN MADE OF FIRE WITH A CRACKED MAGMA\nCORE - MASON\'S FIRST FIGHTER FROM HIS\nCHARACTER CREATOR. FAST, HITS HARD, AND\nHITS HARDER THE MORE HURT HE IS.\n\n'
      + 'K      SUPERNOVA FIST - A SLOW, HUGE PUNCH\n       THAT SETS THEM ON FIRE\nSIDE K FLASHOVER - DASH IN, LAUNCH UP\nUP K   SKY BURNER - ROCKET UP, BLOW UP\nDOWN K COMET KICK - A FLAMING DIVE KICK\n'
      + 'LIMIT  WILDFIRE - FIVE BURNING COPIES, THEN\n       A FIST FROM THE SKY\n1      TAUNT: A DIFFERENT ONE EVERY PRESS\n       (SHRED / HEADSPIN / THRONE / FLEX / CREW)' },
  { id: 'bounce', name: 'BOUNCE', def: BOUNCE, tag: 'PROTOTYPE 10',
    notes: 'A SPRINGY MANNEQUIN WHO BUILDS HIS OWN\nSTAGE. LIGHT AND FLOATY, TWO AIR JUMPS.\nEVERY BOUNCE GIVES YOUR JUMPS BACK.\n\n'
      + 'K      BOUNCY BALL - BOUNCES OFF EVERYTHING;\n       OFF YOUR WALL / PADS IT HITS HARDER\nSIDE K SPRING WALL - WALL-JUMP OFF IT\nUP K   LEDGE HOP - A LEDGE ONLY YOU CAN GRAB\nDOWN K TRAMPOLINE - STAMP ONE AND BOING\n'
      + 'LIMIT  SEE YA! - A FLAMING SWIPE: CATCH THEM\n       AND IT\'S 30 HITS IN A BOX IN THE SKY\n1      TAUNT: BOING!\nNORMALS: SPRING GLOVES, A POGO STICK (DOWN AIR\nBOUNCES OFF THEM), A PLANK, A JACK-IN-THE-BOX\n\nART: HERO TEMPLATE BY OZZBIT GAMES' },
  { id: 'webw', name: 'WEB WARRIOR', def: WEB_WARRIOR, tag: 'PROTOTYPE 09',
    notes: 'A KID WITH A MONITOR FOR A HEAD. EASY TO\nPICK UP: EVERY HIT FILLS HIS SIGNAL (THE\nWI-FI BARS). FOUR BARS = BROADBAND: YOUR\nNEXT SPECIAL COMES OUT UPGRADED.\n\n'
      + 'K      INTERNET BLAST (HOLD TO LOAD IT UP)\nSIDE K COPY - SIDE K AGAIN: PASTE THEM IN FRONT\nUP K   PIXEL SWARM - STEER YOUR PIXELS\nDOWN K FIREWALL - HOLD TO CARRY A FIRE SHIELD\n       (BLOCKS THE FRONT, BURNS) - WHILE MOVING:\n       FIREWALL CHARGE, LAUNCHES THEM\n'
      + 'BROADBAND: FULL BLAST + 4 MORE / A PASTE THAT\n           WEBS THEM / A FASTER SWARM / HOTTER FIRE\nLIMIT  GO VIRAL\n1      TAUNT: BUFFERING...' },
  { id: 'limit', name: 'LIMIT', def: LIMIT, tag: 'PROTOTYPE 08',
    notes: 'A SCRAPYARD KID WITH TWO CHAINSAWS AND AN\nENGINE FOR A HEART. SAW HITS REV IT UP\nTHROUGH 3 GEARS - HIGHER GEAR, FASTER GRIND.\n'
      + 'FULL REV? DOWN K = IGNITION: THE CHAINSAW\nDEMON. IT RUNS ON FUEL - HIT THINGS TO\nREFUEL, OR THE ENGINE STALLS.\n\n'
      + 'K      REV & RIP (HOLD TO REV - DON\'T OVERHEAT)\nSIDE K SAW SKID\nUP K   EXHAUST ROCKET\nDOWN K GROUND SAW / IGNITION\n'
      + 'DEMON: SAW STORM / DEMON RUSH (x2) /\n       HELL ENGINE / HELL DIVE\nLIMIT  REDLINE\nO AT 100%+  FATAL BLOW: LAST GEAR (ONCE A MATCH)\n1      TAUNT: FULL THROTTLE' },
  { id: 'devoted', name: 'THE DEVOTED', def: DEVOTED, tag: 'PROTOTYPE 07 (WIP)',
    notes: 'A QUIET WOMAN WITH A KNIFE. SHE GETS WORSE\nTHE LONGER THE MATCH GOES ON.\n\n'
      + 'HER SYMBOL (A DYING TREE) GROWS WHERE\nSHE FIRST LANDS. HITS FILL HER DEVOTION;\nFULL? PRAY AT THE TREE TO SINK DEEPER:\n'
      + 'DEFAULT > SEMI > TAKEN > DROWNED\nMORE SLUDGE, A WIDER SMILE, HARDER HITS.\nTHE SLUDGE STAINS THE STAGE.\n\n'
      + 'K      DEMONS - PICK 1 OF 5 (20 S), K = ITS ATTACK\nSIDE K CROSS CUTS - TAP K FOR MORE CUTS\nUP K   SLUDGE GEYSER\nDOWN K PRAY / ON SLUDGE: SWIM IN IT\n       (CLIMB SLUDGE POURING OFF EDGES)\nLIMIT  FEED THE DARK\n1      TAUNT: KNIFE TOSS' },
  {id:'fists',name:'FISTS',def:FISTS,tag:'PROTOTYPE 06',notes:'A FAST HAND-TO-HAND BRAWLER.\nNATIVE SPRITES BY THESPRITEANIMATIONS.\n\nJ  PUNCH COMBO / TILTS / SMASHES\nAIR J  KICKS, FLIPS AND A METEOR DIVE\n\nK      FLURRY\nSIDE K BURNING DROPKICK\nUP K   RISING UPPERCUT\nDOWN K LOW SWEEP\n\nLIMIT  COMET COMBO\n1      VICTORY TAUNT\n\nEXTRACTED AND ALIGNED FROM YOUR SHEET.'},
  { id: 'young-link', name: 'YOUNG LINK', def: YOUNG_LINK, tag: 'PROTOTYPE 05',
    notes: 'A QUICK, LIGHT KOKIRI SWORD FIGHTER.\nNATIVE SPRITE ART BY GREGARLINK10.\n\nJ  SWORD COMBOS / TILTS / SMASHES\nAIR J  DIRECTIONAL SWORD ATTACKS\n\nK      HOOKSHOT - CATCH RIVALS / AIR LEDGES\nSIDE K HOLD TO CHARGE A FORWARD RUSH\nUP K   RISING SPIN - CARRIES THEN LAUNCHES\nDOWN K BOMB - THROW, BOUNCE, EXPLODE\n\nLIMIT  TRIFORCE SLASH\n1      TAUNT\n\nEXTRACTED FROM THE SUPPLIED SHEET.\nSHARED POSES COVER MOVES WITHOUT UNIQUE FRAMES.' },
  { id: 'what-once-was', name: 'WHAT ONCE WAS', def: WHAT_ONCE_WAS, tag: 'PROTOTYPE 03',
    notes: 'LOST IN THE BACKROOMS SO LONG IT BECAME PART\nOF THEM. ITS HEAD IS AN OLD TV.\n\n'
      + 'JAB  SCREEN BASH     FTILT  LONG REACH\nFSMASH  CRT BLAST     USMASH  ANTENNA SURGE\nDSMASH  DEAD SIGNAL   DAIR  POWER CORD\n\n'
      + 'K      MISSING POSTER  SIDE K CHANNEL SURF\nUP K   OUT OF BODY     DOWN K WRONG DOOR\n\n'
      + 'FULL SIGNAL METER: IT TRANSFORMS AT RANDOM\nUNTIL KO - SEE (+20% DMG, NECK SNAP GRAB),\nINCOMING (+20% SPEED, TACKLE AND FURY),\nSMILE (HEALS, TELEPORT + CORD SHOCK)\n\n'
      + 'LIMIT  LEVEL 0 - THE BACTERIA HUNTS THEM' },
  { id: 'last-seen', name: 'ROSEMARY', def: LAST_SEEN, tag: 'PROTOTYPE 04',
    notes: 'SHE WENT MISSING. SOMETHING CAME BACK.\nSTARTS FRAIL: LIGHT, WEAK, EASY TO LAUNCH.\n\n'
      + 'SIGHTINGS (THE EYES OVER HER HEAD) FILL AS SHE\nDEALS AND TAKES DAMAGE. ALL OPEN: SHE TURNS\nINTO SEEN UNTIL KO - HEAVY, FAST, BRUTAL.\n\n'
      + 'K      FLYER / HEAVY SWING (HOLD, CHARGE)\nSIDE K PLEASE HELP ME (CLING ON) / LUNGE (FLURRY)\nUP K   JUMP / CLIMB\nDOWN K HIDE / SCREAM\n\n'
      + 'LIMIT  I SEE IT TOO - TURN NOW\n       THE BIRTHDAY SHOW (AS SEEN) - 52%' },
];

export const GRID_SLOTS = 14;          // tiles on the select grid; empty ones show as "???"

// Show a fighter's idle sprite on a menu: right texture, origin and facing (all face right on menus).
export function showFighter(sprite, def, frame = 0, skin = 0) {
  let key = skinTexture(sprite.scene, def.sheets.idle, def.id, skin);
  const set = skinInfo(def.id, skin).sheetSet;
  if (set && def.costumeSheets && def.costumeSheets[set]) key = def.costumeSheets[set].idle;
  if (def.menuSheets) key = set ? def.menuSheets[set] : skinTexture(sprite.scene, def.menuSheets.default, def.id, skin);   // headless sheets: show the one with the head
  if (skinInfo(def.id, skin).worn && def.wornSheets) key = def.wornSheets[Math.floor(sprite.scene.time.now / 1200) % 4].idle;   // preview every damage stage
  const premium=PREMIUM_ANIMS[def.id+':'+skinInfo(def.id,skin).name];
  if(premium?.idleKey){key=premium.idleKey;frame=Math.floor(sprite.scene.time.now/(1000/60*premium.idle[2]))%premium.idle[1];}
  else frame %= (def.frameCounts && def.frameCounts.idle) || 32;     // idle strips differ in length
  if (sprite.texture.key !== key) sprite.setTexture(key, frame); else sprite.setFrame(frame);
  sprite.setOrigin(def.originX ?? 0.5, def.originY).setFlipX(!!def.facesLeft);
  return sprite;
}

export function fighterById(id) {
  const avail = ROSTER.filter((f) => f.available);
  if (id === 'random' || !id) return avail[Math.floor(Math.random() * avail.length)];
  return ROSTER.find((f) => f.id === id && f.available) || TEST_ROSTER.find((f) => f.id === id) || avail[0];
}

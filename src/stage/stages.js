import {LiminalCastleStage,drawLiminalCastlePreview} from './liminalCastleStage.js';
// Every stage shown on the stage select screen, in grid order.
// Locked entries are placeholders for stages still being made.
import { SkyStage, PAL } from './skyStage.js';
import { SpireStage, drawSpirePreview } from './spireStage.js';
import { MoonStage, drawMoonPreview } from './moonStage.js';
import { ArcadeStage, drawArcadePreview } from './arcadeStage.js';
import { ForestStage, drawForestPreview } from './forestStage.js';
import { BackroomsStage, drawBackroomsPreview } from './backroomsStage.js';
import { InfectedStage, drawInfectedPreview } from './infectedStage.js';
import { AeroStage, drawAeroPreview } from './aeroStage.js';
import { BaseplateStage, drawBaseplatePreview } from './baseplateStage.js';
import { FracturedStage, drawFracturedPreview } from './fracturedStage.js';
import { MaskedStage, drawMaskedPreview } from './maskedStage.js';
import { StalingradStage, drawStalingradPreview } from './stalingradStage.js';
import { WillowStage, drawWillowPreview } from './willowStage.js';
import { DesertStage, drawDesertPreview } from './desertStage.js';
import { MatrixStage, drawMatrixPreview } from './matrixStage.js';
import { CastleCourtStage, drawCastleCourtPreview } from './castleCourtStage.js';
import { JungleFallsStage, drawJungleFallsPreview } from './jungleFallsStage.js';
import { StarlightFountainStage, drawStarlightFountainPreview } from './starlightFountainStage.js';
import { SteamBossStage, drawBrassFoundryPreview } from './steamBossStage.js';
import { PolyBossStage, drawPolygonPeakPreview } from './polyBossStage.js';
import { DemonBossStage, drawBurningKeepPreview } from './demonBossStage.js';
import { KnightBossStage, drawElderGrovePreview } from './knightBossStage.js';
import { MachineBossStage, drawDesktopPreview } from './machineBossStage.js';
import { SmudgeBossStage, drawBlankCanvasPreview } from './smudgeBossStage.js';
import { MaestroBossStage, drawGrandOperaPreview } from './maestroBossStage.js';
import { HoppleBossStage, drawHappyHillsPreview } from './hoppleBossStage.js';
import { KagariBossStage, drawNeonRooftopPreview } from './kagariBossStage.js';
import { ElmuenoBossStage, drawMictlanPreview } from './elmuenoBossStage.js';
import { TakeStage, drawTakePreview } from './takeStage.js';
import { StarBossStage, drawObservatoryPreview } from './starBossStage.js';
import { UndergroundStage, drawUndergroundPreview } from './undergroundStage.js';
import { ZenStage, drawZenPreview } from './zenStage.js';
import { KingdomStage, drawKingdomPreview } from './kingdomStage.js';
import { HanzBossStage, drawHanzPreview } from './hanzBossStage.js';
import { WiperwareBossStage, drawWiperPreview } from './wiperwareBossStage.js';
import { AtlantisStage, drawAtlantisPreview } from './atlantisStage.js';
import { YggdrasilStage, drawYggdrasilPreview } from './yggdrasilStage.js';
import { OlympusStage, drawOlympusPreview } from './olympusStage.js';
import { owns } from '../progress.js';

import { ScrapyardStage, drawScrapyardPreview } from './scrapyardStage.js';

export const STAGES = [
  {id:'endless-castle',music:'bgm_endless_castle',name:'ENDLESS CASTLE',available:true,make:scene=>new LiminalCastleStage(scene),blurb:['An abandoned checkerboard castle.', 'Uneven terraces and silent balconies.'],hazard:'NO STAGE HAZARDS.\nFIXED TERRACES / TWO BALCONIES.',preview:drawLiminalCastlePreview},
  {
    id: 'sky-sanctum', music: 'bgm_sky', name: 'SKY SANCTUM', available: true, make: (scene) => new SkyStage(scene),
    blurb: ['A flat island floating above the clouds,', 'with three cloud ledges to jump through.'],
    hazard: 'LIGHTNING STORM: A WARNING FLASHES,\nTHEN LIGHTNING STRIKES THAT SPOT.',
    preview: drawSkyPreview,
  },
  {
    id: 'verdant-spires', music: 'bgm_spires', name: 'VERDANT SPIRES', available: true, make: (scene) => new SpireStage(scene),
    blurb: ['A jungle island of rock spires above the sea,', 'with a shelf, a temple roof and a high crag.'],
    hazard: 'GEYSERS BLAST UP FROM BUBBLING GROUND;\nBOULDERS ROLL ACROSS THE ISLAND.',
    preview: drawSpirePreview,
  },
  {
    id: 'gravemoon-bridge', music: 'bgm_gravemoon', name: 'GRAVEMOON BRIDGE', available: true, make: (scene) => new MoonStage(scene),
    blurb: ['A stone bridge over a misty chasm, held up', 'by horned gargoyles under a giant moon.'],
    hazard: 'GARGOYLE GAZE AND BAT SWARMS.\nBREAK THE LANTERN: THE BRIDGE BURNS!',
    preview: drawMoonPreview,
  },
  {
    id: 'neon-arcade', music: 'bgm_arcade', name: 'NEON ARCADE', available: true, make: (scene) => new ArcadeStage(scene),
    blurb: ['The control panel of a giant arcade cabinet,', 'under a synthwave sunset. Insert coin!'],
    hazard: 'RETRO MOVES: PIXEL WAVE, SPIN DASH,\nBLOCK DROP AND INVADER RAID.',
    preview: drawArcadePreview,
  },
  {
    id: 'scrapyard', music: 'bgm_scrapyard', name: 'THE SCRAPYARD', available: true, make: (scene) => new ScrapyardStage(scene),
    blurb: ['LIMIT\'s junkyard under the neon overpass:', 'a wall of crushed cars, tyres and a crane.'],
    hazard: 'THE CRUSHER SLAMS DOWN; THE MAGNET LIFTS\nAND DROPS SCRAP; A LOOSE SAW BLADE ROLLS.',
    preview: drawScrapyardPreview,
  },
  {
    id: 'elderwood-hollow', music: 'bgm_forest', name: 'ELDERWOOD HOLLOW', available: true, make: (scene) => new ForestStage(scene),
    blurb: ['A mossy root at a glowing world tree, deep in', 'a mythical forest. Day slowly turns to night.'],
    hazard: 'BRAMBLE SNARE: THORNS BURST FROM THE MOSS;\nSPIRIT STAG: A GLOWING STAG CHARGES ACROSS.',
    preview: drawForestPreview,
  },
  {
    id: 'backrooms', music: 'bgm_backrooms', name: 'THE BACKROOMS', available: true, make: (scene) => new BackroomsStage(scene),
    blurb: ['A scrap of floor adrift in the back rooms of', 'reality. Every minute: NOCLIP to a new level.'],
    hazard: 'LIGHTS OUT, FALLING CRATES, STEAM VENTS,\nTHE SURGE - ONE FOR EACH OF ITS 4 LEVELS.',
    preview: drawBackroomsPreview,
  },
  {
    id: 'infected', music: 'bgm_infected', name: 'INFECTED.EXE', available: true, make: (scene) => new InfectedStage(scene),
    blurb: ['The taskbar of a giant old PC that opened', 'every attachment it was ever sent.'],
    hazard: 'YOU ARE AN IDIOT, ILOVEYOU AND\nTHE RED ROOM TAKE TURNS WITH THE PC.',
    preview: drawInfectedPreview,
  },
  {
    id: 'aero-meadow', music: 'bgm_aero', name: 'AERO MEADOW', available: true, make: (scene) => new AeroStage(scene),
    blurb: ['A glossy Frutiger Aero dream where old gadgets', 'were left in the grass and nature took them back.'],
    hazard: 'CD SHOWER: GLINTS IN THE SKY, THEN\nSPINNING CDS STREAK DOWN AT AN ANGLE.',
    preview: drawAeroPreview,
  },
  {
    id: 'baseplate', musicList: ['bgm_baseplate_4', 'bgm_baseplate_5', 'bgm_baseplate_6', 'bgm_baseplate_10'], name: 'BASEPLATE 2012', available: true, make: (scene) => new BaseplateStage(scene),
    blurb: ['A studded green baseplate from the old block', 'games, between two sword-fight towers.'],
    hazard: 'ROCKETS, FALLING BRICKS, LAG SPIKES -\nAND A GRIEFER WHO THROWS HIS GEAR AT YOU.',
    preview: drawBaseplatePreview,
  },
  {
    // `shop`: locked until that shop item is bought (the GALAXY FRAGMENT in EXTRAS)
    id: 'fractured', music: 'bgm_fractured', name: 'FRACTURED', available: true, shop: 'ext-fragment', make: (scene) => new FracturedStage(scene),
    blurb: ['A giant galaxy-crystal fragment adrift in', 'deep space, its broken shards floating nearby.'],
    hazard: 'SHARD RAIN: GLINTS, THEN CRYSTALS FALL.\nCRYSTAL SURGE: SPIKES BURST FROM THE CRACKS.',
    preview: drawFracturedPreview,
  },
  {
    // locked until the CROWN OF MASKS is bought (EXTRAS - hidden until the shopkeeper's code NOLI); music = Mason's pixelated_audio 14
    id: 'masked-throne', music: 'bgm_shop_noli', name: 'MASKED THRONE', available: true, shop: 'ext-crown', make: (scene) => new MaskedStage(scene),
    blurb: ['A dark ruin ruled by a faceless stone king in', 'a crown of masks. You fight by your own light.'],
    hazard: "THE KING'S SWORD, COMEDY & TRAGEDY\n(HEAL OR WEEP) AND LIGHTS OUT.",
    preview: drawMaskedPreview,
  },
  {
    // locked until the VODKA is bought (EXTRAS - hidden until the shopkeeper's code PAPERSPLEASE); music = Mason's pixelated_audio 17
    id: 'stalingrad', music: 'bgm_shop_soviet', name: 'STALINGRAD', available: true, shop: 'ext-vodka', make: (scene) => new StalingradStage(scene),
    blurb: ['A factory city in ruins on the Volga,', 'in the winter of 1942. Snow, fire and rubble.'],
    hazard: 'ARTILLERY, A SNIPER IN THE TOWER\nAND COLLAPSING WALLS.',
    preview: drawStalingradPreview,
  },
  {
    // locked until you type the shopkeeper's code 13 (`secret`); a 90s slasher homage (original - no real film or killer)
    id: 'willow-lane', music: 'bgm_slasher', name: '13 WILLOW LANE', available: true, secret: '13', make: (scene) => new WillowStage(scene),
    blurb: ['A stormy night in 1996. The party is over,', 'the phone keeps ringing - and he is in the house.'],
    hazard: 'THE CALL, BEHIND YOU AND THE STALK:\nA MASKED KILLER WHO CAN\'T BE STOPPED.',
    preview: drawWillowPreview,
  },
  {
    // locked until you type the shopkeeper's code HEISENBERG (`secret`); you fight on the roof of a speeding motorhome
    id: 'dust-runner', music: 'bgm_desert', name: 'DUST RUNNER', available: true, secret: 'HEISENBERG', make: (scene) => new DesertStage(scene),
    blurb: ['On the roof of a motorhome doing ninety', 'across the desert. Fall off and the road takes you.'],
    hazard: 'THE SWAT VAN: LASER SIGHTS, GUNFIRE\nAND GRENADES. THE ROAD DRAGS YOU AWAY.',
    preview: drawDesertPreview,
  },
  // three stages in real low-poly 3D (poly3d.js), original homages to the 64-bit era's stages
  {
    id: 'castle-court', music: 'bgm_castle_court', name: 'CASTLE COURT', available: true, make: (scene) => new CastleCourtStage(scene),
    blurb: ['A stone court floating over a white castle,', 'in real 64-bit-style 3D.'],
    hazard: 'THE BUMPER: A RED BUMPER SLIDES ON THE\nTOP LEDGE AND KNOCKS AWAY ANYONE IT TOUCHES.',
    preview: drawCastleCourtPreview,
  },
  {
    id: 'jungle-falls', music: 'bgm_jungle_falls', name: 'JUNGLE FALLS', available: true, make: (scene) => new JungleFallsStage(scene),
    blurb: ['A plank deck over a jungle waterfall, with', 'two circling log rafts. Low-poly 3D.'],
    hazard: 'THE BARREL: FALL INTO IT AND IT\nFIRES YOU STRAIGHT BACK UP.',
    preview: drawJungleFallsPreview,
  },
  {
    id: 'starlight-fountain', music: 'bgm_starlight_fountain', name: 'STARLIGHT FOUNTAIN', available: true, make: (scene) => new StarlightFountainStage(scene),
    blurb: ['A marble stage under a starry twilight sky,', 'before a great glittering fountain. Low-poly 3D.'],
    hazard: 'SIDE PLATFORMS RISE AND SINK.\nDREAM GEYSER: BUBBLES, THEN BURSTS UP.',
    preview: drawStarlightFountainPreview,
  },
  {
    id: 'the-construct', music: 'bgm_construct', name: 'THE CONSTRUCT', available: true, make: scene => new MatrixStage(scene),
    blurb: ['A code-rain rooftop inside a living simulation.', 'The system rewrites its floating platforms.'],
    hazard: 'MOVING LEDGES AND ARENA REWRITES.\nMARKED LANES WARN BEFORE SCAN BEAMS FIRE.',
    preview: drawMatrixPreview,
  },
  {
    id: 'underground', music: 'bgm_underground', name: 'THE UNDERGROUND', available: true, make: (scene) => new UndergroundStage(scene),
    blurb: ['A rap and rock show 300 feet under the city:', 'a floating stage over the pit, the crowd all round.'],
    hazard: 'NO STAGE HAZARDS.\nTONIGHT: BLACKTOP OR COFFIN NAILS LIVE.',
    preview: drawUndergroundPreview,
  },
  {
    id: 'zen-garden', music: 'bgm_zen_garden', name: 'ZEN GARDEN', available: true, make: (scene) => new ZenStage(scene),
    blurb: ['A raked stone garden on a floating terrace', 'at dawn: a koi pond, lanterns, a red gate.'],
    hazard: 'NO STAGE HAZARDS - TOURNAMENT LEGAL.\nTHREE PLATFORMS, CLEAN LEDGES.',
    preview: drawZenPreview,
  },
  {
    id: 'cartridge-kingdom', music: 'bgm_kingdom', name: 'CARTRIDGE KINGDOM', available: true, make: (scene) => new KingdomStage(scene),
    blurb: ['An 8-bit overworld - every colour from the', 'NES palette: hills, a castle, block ledges.'],
    hazard: 'BAD CARTRIDGE: A COLUMN CORRUPTS.\nCANNON VOLLEY / NIGHTFALL (PIXEL BATS).',
    preview: drawKingdomPreview,
  },
  // THE MYTH STAGES (mythKit.js): each changes as the match goes on
  {
    id: 'atlantis', music: 'bgm_atlantis', name: 'SUNKEN ATLANTIS', available: true, make: (scene) => new AtlantisStage(scene),
    blurb: ['The marble plaza of the drowned city at dusk.', 'The tide comes in: swim, ride the column tops.'],
    hazard: 'THE TIDE FLOODS THE PLAZA AND GOES OUT.\nLEVIATHAN / MAELSTROM / THE TRIDENT.',
    preview: drawAtlantisPreview,
  },
  {
    id: 'yggdrasil', music: 'bgm_yggdrasil', name: 'YGGDRASIL', available: true, make: (scene) => new YggdrasilStage(scene),
    blurb: ['One limb of the World Tree, the realms all round.', 'The seasons turn: branches grow, snap and ice over.'],
    hazard: 'SEASONS CHANGE THE BRANCHES (WINTER IS ICY).\nNIDHOGG / RATATOSKR / THE EAGLE.',
    preview: drawYggdrasilPreview,
  },
  {
    id: 'olympus', music: 'bgm_olympus', name: 'MOUNT OLYMPUS', available: true, make: (scene) => new OlympusStage(scene),
    blurb: ['A temple of the gods on a cloud at golden hour,', 'three cloud ledges circling it all match.'],
    hazard: 'THUNDERBOLTS FOLLOW YOU. THE SUN CHARIOT\nCROSSES (RIDE IT). A COLUMN TOPPLES.',
    preview: drawOlympusPreview,
  },
  // BOSS ARENAS (Trinkets > BOSS FIGHTS, src/data/bosses.js): `bossArena` = locked until that boss is beaten on HARD
  // or NIGHTMARE (then playable in VS with just its hazards); never RANDOM while locked.
  { id: 'brass-foundry', music: 'bgm_boss_colossus', name: 'BRASS FOUNDRY', available: true, bossArena: 'colossus', make: (scene) => new SteamBossStage(scene),
    blurb: ['A riveted iron deck in a giant steam foundry,', 'the switched-off Colossus standing behind it.'],
    hazard: 'PIPE BURST: STEAM BLASTS ACROSS THE CATWALKS.\nCRANE DROP: A CRATE FALLS ON THE MARKED SPOT.', preview: drawBrassFoundryPreview },
  { id: 'polygon-peak', music: 'bgm_boss_polygon', name: 'POLYGON PEAK', available: true, bossArena: 'polygon', make: (scene) => new PolyBossStage(scene),
    blurb: ['A checkerboard arena floating in a 64-bit sky,', 'the King\'s empty crown drifting overhead.'],
    hazard: 'PYLON ZAP: ARCS CRACKLE ALONG BOTH LEDGES.\nQUAKE RING: A SHOCKWAVE RUNS OUT - JUMP IT.', preview: drawPolygonPeakPreview },
  { id: 'burning-keep', music: 'bgm_boss_demon', name: 'THE BURNING KEEP', available: true, bossArena: 'demon', make: (scene) => new DemonBossStage(scene),
    blurb: ['The battlements of a keep under a red moon,', 'a demon\'s sword planted in the stone.'],
    hazard: 'CATAPULT STONE: A BOULDER LANDS ON THE MARK.\nBRAZIER FLARE: THE TOWER FIRES ERUPT.', preview: drawBurningKeepPreview },
  { id: 'elder-grove', music: 'bgm_boss_knight', name: 'THE ELDER GROVE', available: true, bossArena: 'knight', make: (scene) => new KnightBossStage(scene),
    blurb: ['A clearing deep in an ancient forest,', 'an empty suit of armour kneeling in the roots.'],
    hazard: 'THORN ROOTS: A LINE OF THORNS ERUPTS - JUMP IT.\nSPORE BURST: THE GLOWING MUSHROOMS PUFF SPORES.', preview: drawElderGrovePreview },
  { id: 'desktop', music: 'bgm_boss_machine', name: 'THE DESKTOP', available: true, bossArena: 'machine', make: (scene) => new MachineBossStage(scene),
    blurb: ['A taskbar floor on an old teal desktop,', 'a switched-off beige monitor looming behind.'],
    hazard: 'POP-UP: A WINDOW FALLS ON THE MARK - THEN IT IS A LEDGE.\nDIAL-UP: A SCREECHING BEAM SWEEPS A MARKED BAND.', preview: drawDesktopPreview },
  { id: 'blank-canvas', music: 'bgm_boss_smudge', name: 'THE BLANK CANVAS', available: true, bossArena: 'smudge', make: (scene) => new SmudgeBossStage(scene),
    blurb: ['A stretched canvas over an endless pattern,', 'a paint palette and a sketchbook for ledges.'],
    hazard: 'DRIP: A FAT DROP OF PAINT FALLS ON THE MARK.\nSPILL: PAINT FLOODS PART OF THE FLOOR - IT SLOWS YOU.', preview: drawBlankCanvasPreview },
  { id: 'grand-opera', music: 'bgm_boss_maestro', name: 'THE GRAND OPERA', available: true, bossArena: 'maestro', make: (scene) => new MaestroBossStage(scene),
    blurb: ['An opera stage in a horseshoe of gilded', 'balconies, a painted dome overhead.'],
    hazard: 'SANDBAG: A SANDBAG DROPS FROM THE FLY TOWER ON THE MARK.\nTRAPDOOR SMOKE: A TRAP IN THE FLOOR BLASTS SMOKE UP.', preview: drawGrandOperaPreview },
  { id: 'star-observatory', music: 'bgm_boss_stareater', name: 'THE LAST OBSERVATORY', available: true, bossArena: 'stareater', make: (scene) => new StarBossStage(scene),
    blurb: ['A ruined observatory adrift in deep space,', 'a sleeping titan filling the sky behind it.'],
    hazard: 'METEOR SHOWER: METEORS CRASH DOWN ON THE MARKS.\nSOLAR FLARE: A BEAM OF SUNLIGHT SWEEPS THE GLOWING BAND.', preview: drawObservatoryPreview },
  { id: 'happy-hills', music: 'bgm_boss_hopple', name: 'HAPPY HILLS (LOST BUILD)', available: true, bossArena: 'hopple', make: (scene) => new HoppleBossStage(scene),
    blurb: ['The first level of a 16-bit game nobody', 'released, played back off an old VHS tape.'],
    hazard: 'STATIC: A COLUMN OF STATIC FIZZES, THEN SHOCKS.\nTRACKING ROLL: A BAND OF BAD TAPE ROLLS ALONG THE FLOOR - JUMP IT.', preview: drawHappyHillsPreview },
  { id: 'neon-rooftop', music: 'bgm_boss_kagari', name: 'THE NEON ROOFTOP', available: true, bossArena: 'kagari', make: (scene) => new KagariBossStage(scene),
    blurb: ['A rooftop in the rain, high over a neon city,', 'a dead kaiju lying across the skyline.'],
    hazard: 'NEON SIGN: A SIGN TEARS LOOSE AND FALLS ON THE MARK.\nSTEAM VENT: A ROOF VENT BLASTS A COLUMN OF STEAM.', preview: drawNeonRooftopPreview },
  { id: 'road-to-mictlan', music: 'bgm_boss_elmueno', name: 'THE ROAD TO MICTLAN', available: true, bossArena: 'elmueno', make: (scene) => new ElmuenoBossStage(scene),
    blurb: ['A poor farmer\'s milpa on the Day of the Dead,', 'and the long marigold road down to Mictlan.'],
    hazard: 'CALAVERA RAIN: SUGAR SKULLS FALL ON THE GLOWING MARKS.\nCANDLE FLARE: A CANDLE FLARES INTO A COLUMN OF FIRE.', preview: drawMictlanPreview },
  { id: 'sector-zero', music: 'bgm_boss_wiperware', name: 'SECTOR ZERO', available: true, bossArena: 'wiperware', make: (scene) => new WiperwareBossStage(scene),
    blurb: ['The inside of a dying computer, hanging in', 'a red void. Something in it is still beating.'],
    hazard: 'POP-UP STORM: ERROR WINDOWS FALL, THEN LIE AS LEDGES.\nSCANNING: A RED SCAN LINE FIRES ACROSS THE FLOOR.', preview: drawWiperPreview },
  // a SECRET boss's arena (src/data/bosses.js SECRET_BOSSES): opens for VS once HANZ & $@L is beaten on HARD or NIGHTMARE
  { id: 'hanz-desk', music: 'bgm_boss_hanz', name: 'HIS DESK', available: true, bossArena: 'hanz', make: (scene) => new HanzBossStage(scene),
    blurb: ['His counter in his polygon world - you, shrunk', 'to the size of his things. He watches.'], hazard: 'NO HAZARDS.\nHE JUST WATCHES.', preview: drawHanzPreview },
];

// STORY MODE's own stages: only its battles use them (never the stage select, RANDOM, VS or the track list).
// THE TAKE = where the possessed fighters are freed (every rescue in src/data/story.js `RESCUES`).
export const STORY_STAGES = [
  { id: 'the-take', music: 'bgm_the_take', name: 'THE TAKE', available: true, story: true, make: (scene) => new TakeStage(scene),
    blurb: ['The hollow under the long night where the', 'Star-Eater keeps the fighters he took.'],
    hazard: 'THE GRASP: HANDS CLAW UP OUT OF THE FLOOR ON THE MARK.\nTHE PULL: THE DARK DRAGS EVERYONE TO THE MIDDLE.', preview: drawTakePreview },
];

// a stage you have to buy something in the shop to play (stage.shop) and haven't yet
// which secret codes have been found - achievements.js hands its check over on load (it imports this file, so this file
// can't import it back)
let foundSecret = () => false;
export function setSecretCheck(fn) { foundSecret = fn; }
/** Whether a stage can't be played yet: a shop item not bought, a secret code not found, a boss arena not won. */
export function stageLocked(st) { return !!(st && ((st.shop && !owns(st.shop)) || (st.secret && !foundSecret(st.secret)) || (st.bossArena && !arenaWon(st.bossArena)))); }
// a boss arena opens once its boss is beaten on HARD or NIGHTMARE (read straight from the save: src/data/bosses.js
// imports achievements.js, which imports this file, so this file can't import it)
function arenaWon(id) { try { const r = (JSON.parse(localStorage.getItem('rebirth.bosses') || '{}') || {})[id]; return !!(r && (r.won[1] || r.won[2])); } catch (e) { return false; } }   // (or a code you haven't found: `secret`)

// The tracks you can pick on the stage select screen (settings.track): AUTO (the stage's own music - or the shop track
// you switched on), any stage's music, the shop's tracks you own, or a random one. Stages above carry `music` / `musicList`
// (the same keys their stage files play).
export function trackList(owned = []) {
  return [{ id: 'auto', name: 'AUTO' }, { id: 'random', name: 'RANDOM' },
    ...STAGES.filter((s) => s.available && !stageLocked(s) && (s.music || s.musicList)).map((s) => ({ id: s.id, name: s.name, music: s.music, musicList: s.musicList })),
    ...owned.map((it) => ({ id: it.id, name: it.name, music: 'bgm_shop_' + it.id.slice(4), shop: true }))];
}

// tiles on the select grid (2 across; the last one is Random): 16 (8 rows), more rows when there are more stages
export const STAGE_SLOTS = Math.max(16, Math.ceil((STAGES.length + 1) / 2) * 2);

export function stageById(id) {
  const avail = STAGES.filter((s) => s.available);
  if (id === 'random' || !id) { const open = avail.filter((s) => !stageLocked(s)); return open[Math.floor(Math.random() * open.length)]; }   // (random never picks a locked one)
  return STAGES.find((s) => s.id === id && s.available) || STORY_STAGES.find((s) => s.id === id) || avail[0];
}

// Miniature of Sky Sanctum drawn into a box (x, y, w, h).
function drawSkyPreview(g, x, y, w, h) {
  const bands = [0x2463c8, 0x2f74d8, 0x3a8ae2, 0x4795e8, 0x5ba3ec, 0x7bbbf0, 0x9dd1f4];
  const bh = Math.ceil(h / bands.length);
  bands.forEach((c, i) => { g.fillStyle(c, 1); g.fillRect(x, y + i * bh, w, Math.min(bh, h - i * bh)); });
  const u = w / 100;                      // 1 unit = 1% of the box width
  const cloud = (cx, cy, cw) => {
    g.fillStyle(PAL.cloudShade, 1); g.fillRect(x + cx * u, y + cy * u + 2 * u, cw * u, 1.5 * u);
    g.fillStyle(PAL.cloud, 1); g.fillRect(x + cx * u, y + cy * u, cw * u, 2 * u); g.fillRect(x + (cx + cw * 0.3) * u, y + (cy - 1.2) * u, cw * 0.4 * u, 1.4 * u);
  };
  cloud(8, 8, 16); cloud(70, 5, 20); cloud(40, 14, 12);
  // island
  const top = y + h * 0.62, left = x + w * 0.18, right = x + w * 0.82;
  for (let r = 0; r < 6; r++) {
    const inset = r * r * u * 0.6 + r * u * 1.6;
    g.fillStyle(r < 2 ? PAL.dirt : r < 4 ? PAL.dirtDark : PAL.stoneDark, 1);
    g.fillRect(left + inset, top + 2 * u + r * 2.2 * u, right - left - inset * 2, 2.2 * u);
  }
  g.fillStyle(PAL.outline, 1); g.fillRect(left - u * 0.4, top - u * 0.4, right - left + u * 0.8, 2.8 * u);
  g.fillStyle(PAL.grass, 1); g.fillRect(left, top, right - left, 2 * u);
  g.fillStyle(PAL.grassLight, 1); g.fillRect(left, top, right - left, 0.7 * u);
  // pillars
  for (const px of [left + 3 * u, right - 5 * u]) {
    g.fillStyle(0xd8d0e0, 1); g.fillRect(px, top - 9 * u, 2 * u, 9 * u);
    g.fillStyle(PAL.gold, 1); g.fillRect(px - 0.5 * u, top - 10 * u, 3 * u, u);
  }
  // cloud ledges
  const ledge = (lx, ly, lw) => { g.fillStyle(PAL.cloud, 1); g.fillRect(x + lx * u, ly, lw * u, Math.max(2, 1.6 * u)); };
  ledge(30, top - h * 0.2, 13); ledge(57, top - h * 0.2, 13); ledge(44, top - h * 0.37, 12);
}

// STORY MODE: THE LONG NIGHT (main menu > STORY; StoryScene = the map, StoryCutScene = the cutscenes,
// src/scenes/storyRules.js = a battle's rules inside the match).
// The night the star was to be made whole, VESPERION the Star-Eater swallowed the sky - every shard, every fighter,
// every little thing the star had ever touched. Only LUMEN, the star's heart, got away. What the Star-Eater could not
// keep fell back down as ECHOES, and the echoes crawled into HOLLOWS - shadow copies of the fighters. LUMEN crosses
// the broken worlds freeing them: 50 SPIRIT BATTLES (each echo wears a hollow and fights its own way), 11 fighters to
// rescue (they join you), the wardens who took over while the sky was dark, and at the end VESPERION.
// Freed spirits can be taken into a battle as your SUPPORT: their POWER and a perk (storyRules.js PERK).
// Saved as `rebirth.story`.
import { skinsFor } from '../fighters/skins.js';
import { addCoins } from '../progress.js';
import { bossById } from './bosses.js';

// the regions: name, where their name is written on the map, colours (ground, glow), the cutscene that plays the
// first time you step into them, and the stage music... the map plays its own theme
export const REGIONS = {
  sanctum: { name: 'THE FALLEN SANCTUM', x: 330, y: 410, ground: 0x2a1f4a, glow: 0xb48aff, cut: null },
  gravemoon: { name: 'GRAVEMOON SHORE', x: 300, y: 32, ground: 0x12303a, glow: 0x7ad8e0, cut: 'r_gravemoon' },
  neon: { name: 'THE NEON DISTRICT', x: 420, y: 1004, ground: 0x2a0f34, glow: 0xff4ad8, cut: 'r_neon' },
  archive: { name: 'THE PAPER ARCHIVE', x: 900, y: 22, ground: 0x3a3020, glow: 0xffe0a0, cut: 'r_archive' },
  wilds: { name: 'THE BURNING WILDS', x: 1000, y: 1004, ground: 0x18301a, glow: 0xff8a3a, cut: 'r_wilds' },
  machines: { name: 'THE OLD MACHINES', x: 1275, y: 528, ground: 0x2a2a22, glow: 0x7aff9a, cut: 'r_machines' },
  edge: { name: 'THE EDGE OF NIGHT', x: 1335, y: 28, ground: 0x0a0a20, glow: 0xffffff, cut: 'r_edge' },
  // the wardens' own lands, each a short road of spirits up to its warden
  parade: { name: 'THE NIGHT PARADE', x: 360, y: 1300, ground: 0x2a0a14, glow: 0xff3a5a, cut: 'r_parade' },
  canvas: { name: 'THE BLANK CANVAS', x: 1420, y: 1290, ground: 0x6a6458, glow: 0xffffff, cut: 'r_canvas' },
  // the BONUS land: a portal by the start drops you into it (`warp` nodes); not needed for the story
  nomans: { name: 'NO MAN\'S LAND', x: 955, y: 1300, ground: 0x6a5a26, glow: 0xe8d870, cut: 'r_nomans', bonus: true },
  // NO MAN'S LAND's own hidden pocket: the door under THE LAST EXIT SIGN opens onto it
  softhours: { name: 'THE SOFT HOURS', x: 1545, y: 990, ground: 0xe8c0dc, glow: 0x9af0e8, cut: 'r_softhours', bonus: true },
  gameland: { name: 'VIDEO GAME LAND', x: 840, y: 690, ground: 0x4aa84a, glow: 0x7ae0ff, cut: 'r_gameland', bonus: true },
  foundry: { name: 'THE BRASS FOUNDRY', x: 1800, y: 880, ground: 0x3a2a18, glow: 0xffb03a, cut: 'r_foundry' },
  // THE BIG 3's last two lands, past the Edge of Night: they open once every other warden is beaten, and VESPERION waits for them
  mictlan: { name: 'THE ROAD OF MARIGOLDS', x: 2300, y: 20, ground: 0x4a2a14, glow: 0xffa020, cut: 'r_mictlan' },
  sector: { name: 'SECTOR ZERO', x: 2330, y: 1150, ground: 0x141a16, glow: 0x3aff6a, cut: 'r_sector' },
};
// how big the map is (px), and the spirits' tiers (as World of Light's: NOVICE .. LEGEND)
export const MAP = { w: 2620, h: 1480 };
export const TIERS = [
  { name: 'NOVICE', color: 0x7ad88a, cpu: 0, stocks: 1, coins: 60 },
  { name: 'ADVANCED', color: 0x5ab8ff, cpu: 1, stocks: 1, coins: 120 },
  { name: 'ACE', color: 0xffb03a, cpu: 2, stocks: 2, coins: 200 },
  { name: 'LEGEND', color: 0xff4a8a, cpu: 2, stocks: 2, coins: 320 },
  { name: 'MYTHIC', color: 0xffd23f, cpu: 2, stocks: 3, coins: 600 },   // the SECRET spirits
];
// the fighter you start with, and coins for a rescue / a boss / the end
export const STORY = { start: 'lumen', rescueCoins: 150, bossCoins: 300, endCoins: 2000, yourStocks: 2, basePower: 1200 };

// THE 50 SPIRITS. id, name, tier (1-4), power, region, the hollow(s) it wears ([fighter, costume name], one per foe),
// a tint over them, the stage, its rules (storyRules.js), the perk it gives as your SUPPORT, and its story.
// rules: giant tiny metal atk def speed jump gravity invisible heal poison fog wind rage limitFull foeStart start
// survive (s) stamina (hp) foeStocks items hazards ally (a fighter on your side; four fighters at most in all)
export const SPIRITS = [
  // ---------------------------------------------------------------- THE FALLEN SANCTUM
  { id: 'sanctum-bell', name: 'THE BELL THAT RANG TWICE', tier: 1, power: 1300, region: 'sanctum', foes: [['nu', 'PLATINUM']], stage: 'sky-sanctum', rules: {}, perk: 'atk',
    lore: 'The Sanctum\'s bell rang once at midnight, the way it always had. Then it rang again, for no one, as the sky went out.' },
  { id: 'pew-mouse', name: 'THE MOUSE IN THE PEWS', tier: 1, power: 1100, region: 'sanctum', foes: [['kami', 'ORIGAMI']], stage: 'sky-sanctum', rules: { tiny: true, speed: 1.25 }, perk: 'speed',
    lore: 'It lived under the third pew for nine hundred years and ate the crumbs of every prayer. It is very fast and very offended.' },
  { id: 'lantern-acolyte', name: 'THE LAST ACOLYTE', tier: 1, power: 1600, region: 'sanctum', foes: [['soul-summoner', 'WRAITHBINDER']], stage: 'verdant-spires', rules: { heal: true }, perk: 'regen',
    lore: 'The youngest of the Sanctum\'s keepers, who stayed to light the candles after the others left. She still lights them, in the dark.' },
  { id: 'broken-pane', name: 'A PANE OF BROKEN GLASS', tier: 2, power: 3100, region: 'sanctum', foes: [['vitrail', 'PRISM']], stage: 'sky-sanctum', rules: { atk: 1.25 }, perk: 'armor',
    lore: 'One pane of the rose window that never went back in. It remembers being part of something, and cuts whoever comes near.' },
  { id: 'fountain-wish', name: 'THE FOUNTAIN\'S LAST WISH', tier: 2, power: 2800, region: 'sanctum', foes: [['aero', 'BLOSSOM']], stage: 'starlight-fountain', rules: { items: true, heal: true }, perk: 'limit',
    lore: 'Somebody threw a coin into the Starlight Fountain and wished the night would never end. The fountain is very sorry.' },
  // ---------------------------------------------------------------- GRAVEMOON SHORE
  { id: 'bridge-lantern', name: 'THE BRIDGE LANTERN', tier: 1, power: 1800, region: 'gravemoon', foes: [['mr-wake', 'GHOST']], stage: 'gravemoon-bridge', rules: { fog: true }, perk: 'def',
    lore: 'It hung on Gravemoon Bridge and kept the travellers off the black water. Now it is the only light for miles, and it does not want company.' },
  { id: 'moth-choir', name: 'THE MOTH CHOIR', tier: 2, power: 3400, region: 'gravemoon', foes: [['aero', 'NIGHT GLASS'], ['aero', 'NIGHT GLASS'], ['aero', 'NIGHT GLASS']], stage: 'elderwood-hollow', rules: { tiny: true, jump: 1.2 }, perk: 'float',
    lore: 'A hundred moths who used to sing round the bridge lantern. Without the moon they have only each other, and you.' },
  { id: 'drowned-ferryman', name: 'THE DROWNED FERRYMAN', tier: 2, power: 4200, region: 'gravemoon', foes: [['soul-summoner', 'LICH']], stage: 'gravemoon-bridge', rules: { stamina: 120 }, perk: 'heavy',
    lore: 'He rowed the dead across before there was a bridge. He would like to be paid, and you look like you have something worth taking.' },
  { id: 'gentleman-below', name: 'THE GENTLEMAN BELOW', tier: 3, power: 7400, region: 'gravemoon', foes: [['mr-wake', 'DEEPWATER']], stage: 'gravemoon-bridge', rules: { giant: true, def: 0.9 }, perk: 'heavy',
    lore: 'Something very large and very polite lives under Gravemoon Bridge. It has always tipped its hat to the fishermen. Tonight it is hungry.' },
  { id: 'willow-whisper', name: 'THE WHISPERING WILLOW', tier: 2, power: 3800, region: 'gravemoon', foes: [['kami', 'INKWASH']], stage: 'elderwood-hollow', rules: { invisible: true }, perk: 'jump',
    lore: 'A willow at the edge of the hollow that tells secrets to anyone who stands under it. Most of them are about you.' },
  { id: 'grave-gardener', name: 'THE GRAVE GARDENER', tier: 1, power: 2000, region: 'gravemoon', foes: [['hero-knight', 'VERDANT']], stage: 'elderwood-hollow', rules: { poison: true }, perk: 'regen',
    lore: 'She grew flowers on the graves of people nobody else remembered. The flowers grew back wrong when the sky went out.' },
  { id: 'crow-court', name: 'THE COURT OF CROWS', tier: 3, power: 6800, region: 'gravemoon', foes: [['null', 'REAPER'], ['gnash', 'GRAVEMOON']], stage: 'endless-castle', rules: { start: 40 }, perk: 'atk',
    lore: 'The crows of Gravemoon hold court in the empty castle and judge whoever walks in. They have never once found anyone innocent.' },
  // ---------------------------------------------------------------- THE NEON DISTRICT
  { id: 'arcade-ghost', name: 'THE HIGH-SCORE GHOST', tier: 1, power: 2100, region: 'neon', foes: [['gnash', 'HIGH SCORE']], stage: 'neon-arcade', rules: { speed: 1.3 }, perk: 'speed',
    lore: 'Three letters at the top of every cabinet in the arcade. Nobody ever saw who put them there. Now you have.' },
  { id: 'last-coin', name: 'THE LAST QUARTER', tier: 1, power: 1900, region: 'neon', foes: [['nu', 'OPENING ACT']], stage: 'neon-arcade', rules: { items: true }, perk: 'limit',
    lore: 'The coin a kid saved for the last game before closing. The arcade closed for good that night. The coin is still waiting to be spent.' },
  { id: 'popup-swarm', name: 'THE POP-UP SWARM', tier: 2, power: 3900, region: 'neon', foes: [['vanta', 'GLITCHWAVE'], ['vanta', 'GLITCHWAVE'], ['vanta', 'GLITCHWAVE']], stage: 'infected', rules: { tiny: true }, perk: 'def',
    lore: 'CONGRATULATIONS! YOU ARE THE 1,000,000TH VISITOR! CLICK HERE! CLICK HERE! CLICK HERE!' },
  { id: 'static-hound', name: 'THE STATIC HOUND', tier: 2, power: 4600, region: 'neon', foes: [['gnash', 'INFECTED.EXE']], stage: 'infected', rules: { rage: true, speed: 1.15 }, perk: 'atk',
    lore: 'It lives in the noise between channels and bites whatever tunes in. The angrier it gets, the louder it gets.' },
  { id: 'level-zero', name: 'THE HUM OF LEVEL 0', tier: 3, power: 6900, region: 'neon', foes: [['melodie', 'DISSONANCE']], stage: 'backrooms', rules: { fog: true, atk: 1.2 }, perk: 'def',
    lore: 'The buzz of the lights in the yellow rooms. It has been humming the same note since before anyone found the rooms. Tonight it found a voice.' },
  { id: 'rooftop-runner', name: 'THE ROOFTOP COURIER', tier: 2, power: 4300, region: 'neon', foes: [['vanta', 'STREET RUNNER']], stage: 'the-construct', rules: { speed: 1.35, jump: 1.2 }, perk: 'speed',
    lore: 'She delivered across the whole district without once touching the street. She never missed a delivery. She has one for you.' },
  { id: 'bass-drop', name: 'THE BASS DROP', tier: 3, power: 7200, region: 'neon', foes: [['nu', 'HEADLINER']], stage: 'neon-arcade', rules: { giant: true, wind: true, survive: 45 }, perk: 'heavy',
    lore: 'The loudest moment of the last show before the night fell. It never stopped dropping. Stand back.' },
  { id: 'vapor-angel', name: 'THE VAPORWAVE ANGEL', tier: 3, power: 6400, region: 'neon', foes: [['melodie', 'NEW GAME+']], stage: 'the-construct', rules: { gravity: 0.6, jump: 1.1 }, perk: 'float',
    lore: 'A statue of an angel from a shopping mall that was never built, painted pink and teal and floating forever in a sunset that never ends.' },
  // ---------------------------------------------------------------- THE PAPER ARCHIVE
  { id: 'first-page', name: 'THE ARCHIVE\'S FIRST PAGE', tier: 2, power: 4800, region: 'archive', foes: [['kami', 'THE FIRST SCROLL']], stage: 'castle-court', rules: { stamina: 100 }, perk: 'armor',
    lore: 'Page one of the Archive. It says: EVERYTHING THAT HAPPENS SHOULD BE WRITTEN DOWN. It has been trying to write itself back ever since the night tore it out.' },
  { id: 'archive-cat', name: 'THE CAT IN THE STACKS', tier: 1, power: 2400, region: 'archive', foes: [['aero', 'KOI']], stage: 'endless-castle', rules: { tiny: true, speed: 1.3, jump: 1.25 }, perk: 'jump',
    lore: 'Nobody owns the cat in the stacks. It knocks books off the shelves whenever the Archivist is not looking. She swears it is on purpose.' },
  { id: 'gerald', name: 'GERALD', tier: 1, power: 1500, region: 'archive', foes: [['hero-knight', 'VERDANT']], stage: 'castle-court', rules: { giant: true, speed: 0.75, heal: true }, perk: 'regen',
    lore: 'The Archivist\'s potted plant. He sits on the counter and listens to everything. Nobody knew he could grow this big. Nobody knew he was angry.' },
  { id: 'ink-blot', name: 'THE INK THAT WON\'T DRY', tier: 2, power: 4100, region: 'archive', foes: [['kami', 'BLACK INK'], ['kami', 'BLACK INK']], stage: 'endless-castle', rules: { poison: true }, perk: 'def',
    lore: 'A spill on the reading desk that the Archivist never managed to blot. It has been spreading across the pages, one word at a time.' },
  { id: 'masked-courtier', name: 'THE MASKED COURTIER', tier: 3, power: 7800, region: 'archive', foes: [['null', 'ELEVENTH MASK']], stage: 'masked-throne', rules: { atk: 1.3, def: 0.9 }, perk: 'atk',
    lore: 'The Masked King\'s favourite. When the throne went dark he took the crown\'s last mask for himself. It does not fit. He does not care.' },
  { id: 'paper-tiger', name: 'THE PAPER TIGER', tier: 3, power: 8100, region: 'archive', foes: [['kami', 'GOLD LEAF']], stage: 'castle-court', rules: { giant: true, limitFull: true }, perk: 'limit',
    lore: 'Folded out of the gold leaf on the Archive\'s doors, as a warning to thieves. It was only ever meant to look frightening. It has learned to bite.' },
  { id: 'encore-ghost', name: 'THE GHOST WHO WANTED AN ENCORE', tier: 2, power: 4500, region: 'archive', foes: [['melodie', 'MOONLIGHT']], stage: 'endless-castle', rules: { invisible: true, heal: true }, perk: 'regen',
    lore: 'A pianist who played the castle\'s last ball and was never applauded. She will play for you. You will clap. You will clap.' },
  { id: 'torn-sonnet', name: 'THE TORN SONNET', tier: 2, power: 5000, region: 'archive', foes: [['melodie', 'MINOR KEY'], ['melodie', 'PIANISSIMO']], stage: 'castle-court', rules: {}, perk: 'jump',
    lore: 'Fourteen lines, torn down the middle. Each half thinks it is the poem. They have been arguing about it for two hundred years.' },
  // ---------------------------------------------------------------- THE BURNING WILDS
  { id: 'meadow-bees', name: 'THE MEADOW SWARM', tier: 1, power: 2600, region: 'wilds', foes: [['aero', 'MEADOW'], ['aero', 'MEADOW'], ['aero', 'MEADOW']], stage: 'aero-meadow', rules: { tiny: true }, perk: 'speed',
    lore: 'The bees of Aero Meadow kept the flowers going all through the night. They are exhausted, and very, very cross.' },
  { id: 'cinder-wren', name: 'THE CINDER WREN', tier: 2, power: 4400, region: 'wilds', foes: [['lumen', 'LAST EMBER']], stage: 'aero-meadow', rules: { speed: 1.2, jump: 1.25 }, perk: 'float',
    lore: 'A little bird that caught a spark from the burning keep and carried it all the way here in its beak. It will not drop it. Not for anyone.' },
  { id: 'koi-king', name: 'THE KOI KING', tier: 2, power: 5200, region: 'wilds', foes: [['aero', 'KOI']], stage: 'atlantis', rules: { giant: true }, perk: 'heavy',
    lore: 'The oldest fish in the drowned city, crowned by every fish who ever lost an argument to him. There have been a lot of arguments.' },
  { id: 'tide-mother', name: 'THE TIDE MOTHER', tier: 3, power: 8400, region: 'wilds', foes: [['mr-wake', 'TIDEFATHER']], stage: 'atlantis', rules: { stamina: 160, gravity: 0.7 }, perk: 'def',
    lore: 'She pulls the sea in and lets it go, twice a day, and has done since the first morning. Without the moon she has forgotten which way is which.' },
  { id: 'sunken-bell', name: 'THE SUNKEN BELL', tier: 3, power: 7600, region: 'wilds', foes: [['vitrail', 'THE DROWNED WINDOW']], stage: 'atlantis', rules: { fog: true, heal: true }, perk: 'armor',
    lore: 'Atlantis\'s chapel bell, still ringing at the bottom of the sea. Divers swear they can hear it. They can. It is ringing for them.' },
  { id: 'falls-hermit', name: 'THE HERMIT BEHIND THE FALLS', tier: 2, power: 5600, region: 'wilds', foes: [['hero-knight', 'SAMURAI']], stage: 'jungle-falls', rules: { wind: true, atk: 1.15 }, perk: 'atk',
    lore: 'He has meditated behind Jungle Falls for forty years and has reached perfect stillness. You are being very loud.' },
  { id: 'ember-stag', name: 'THE EMBER STAG', tier: 3, power: 8000, region: 'wilds', foes: [['gnash', 'BLOOD MOON']], stage: 'yggdrasil', rules: { atk: 1.2, poison: true }, perk: 'atk',
    lore: 'The king of the forest, set alight by the Mad Blade\'s fires. He runs through the trees with his antlers burning and spreads it everywhere he goes.' },
  { id: 'world-root', name: 'THE ROOT AT THE WORLD\'S BOTTOM', tier: 4, power: 11500, region: 'wilds', foes: [['soul-summoner', 'THE HOLLOW KING']], stage: 'yggdrasil', rules: { giant: true, metal: true, foeStocks: 2 }, perk: 'heavy',
    lore: 'The deepest root of the great tree. It has never seen the sky and has never wanted to. It has decided that you are the sky.' },
  // ---------------------------------------------------------------- THE OLD MACHINES
  { id: 'first-polygon', name: 'THE FIRST POLYGON', tier: 1, power: 2900, region: 'machines', foes: [['aero', 'AERO64']], stage: 'cartridge-kingdom', rules: { metal: true }, perk: 'armor',
    lore: 'One triangle. The first shape the old machine ever drew. Everything in the Cartridge Kingdom is made of its children.' },
  { id: 'brass-sparrow', name: 'THE BRASS SPARROW', tier: 2, power: 4700, region: 'machines', foes: [['aero', 'SCORCHED EARTH']], stage: 'cartridge-kingdom', rules: { tiny: true, metal: true, speed: 1.2 }, perk: 'heavy',
    lore: 'A wind-up bird from the Colossus\'s foundry. It was built to sing on the hour. The hours stopped, so now it just attacks them.' },
  { id: 'brick-builder', name: 'THE BRICK BUILDER', tier: 2, power: 5300, region: 'machines', foes: [['nu', '1-BIT']], stage: 'baseplate', rules: { giant: true, jump: 0.85 }, perk: 'armor',
    lore: 'The kid who built the whole of Baseplate one brick at a time, back when the servers were busy. Now it is just him, and he is very proud of it.' },
  { id: 'dial-tone', name: 'THE DIAL TONE', tier: 2, power: 4900, region: 'machines', foes: [['soul-summoner', '1-BIT']], stage: 'baseplate', rules: { speed: 1.3, items: true }, perk: 'speed',
    lore: 'The scream an old modem made while it was connecting. It got through, once, in 1999, and has been trying to get through again ever since.' },
  { id: 'save-file', name: 'THE CORRUPTED SAVE', tier: 3, power: 8700, region: 'machines', foes: [['null', 'NIGHT CARTRIDGE']], stage: 'cartridge-kingdom', rules: { invisible: true, rage: true }, perk: 'limit',
    lore: 'Somebody\'s ninety-nine hours of progress, corrupted the night the sky went out. It still remembers being a hero. It does not remember which side.' },
  { id: 'cursor', name: 'THE BLINKING CURSOR', tier: 3, power: 7900, region: 'machines', foes: [['vanta', 'GHOST PROTOCOL'], ['vanta', 'GHOST PROTOCOL'], ['vanta', 'GHOST PROTOCOL']], stage: 'the-construct', rules: { tiny: true, speed: 1.2 }, perk: 'speed',
    lore: '_  _  _  It is waiting for you to type something. It has been waiting a very long time.' },
  { id: 'screensaver', name: 'THE LAST SCREENSAVER', tier: 4, power: 12100, region: 'machines', foes: [['aero', 'NIGHT GLASS']], stage: 'the-construct', rules: { gravity: 0.55, invisible: true, atk: 1.3, foeStocks: 2 }, perk: 'float',
    lore: 'The flying toasters and the starfield and the pipes and the bouncing logo, all at once, on a monitor nobody has touched in thirty years. It refuses to turn off.' },
  // ---------------------------------------------------------------- THE EDGE OF NIGHT
  { id: 'orrery', name: 'THE BROKEN ORRERY', tier: 3, power: 9200, region: 'edge', foes: [['soul-summoner', 'ROYAL']], stage: 'olympus', rules: { gravity: 0.6, wind: true }, perk: 'float',
    lore: 'The great brass model of the sky in the Last Observatory. When the stars went out, its planets kept turning. They are looking for something to orbit.' },
  { id: 'fallen-crown', name: 'THE STAR-EATER\'S CROWN', tier: 4, power: 13200, region: 'edge', foes: [['lumen', 'TOTAL ECLIPSE']], stage: 'fractured', rules: { giant: true, metal: true, atk: 1.2, foeStocks: 2 }, perk: 'armor',
    lore: 'A gem from VESPERION\'s crown, knocked loose in the fight at the Sanctum. It still thinks it is part of him. It still wants what he wants.' },
  { id: 'olympian', name: 'THE LAST OLYMPIAN', tier: 4, power: 12600, region: 'edge', foes: [['hero-knight', 'SERAPH']], stage: 'olympus', rules: { limitFull: true, atk: 1.2, def: 0.85, foeStocks: 2 }, perk: 'atk',
    lore: 'The last god left on the mountain. The others went up to fight the Star-Eater and did not come back. She has been holding the gate alone.' },
  { id: 'twin-moons', name: 'THE TWIN MOONS', tier: 4, power: 12900, region: 'edge', foes: [['null', 'BLOOD MOON CUT'], ['gnash', 'BLOOD MOON']], stage: 'fractured', rules: { atk: 1.2, fog: true, ally: 'mr-wake' }, perk: 'atk',
    lore: 'Gravemoon\'s moon and its reflection in the black water. The Star-Eater swallowed one and the other went mad looking for it.' },
  { id: 'eclipse-choir', name: 'THE ECLIPSE CHOIR', tier: 4, power: 13600, region: 'edge', foes: [['melodie', 'SERAPH'], ['melodie', 'ASTRAL'], ['melodie', 'TRUE ENDING']], stage: 'fractured', rules: { start: 30, atk: 1.1 }, perk: 'limit',
    lore: 'They sang the star to sleep every night for a thousand years. When VESPERION came they sang for him instead. They want you to know they are sorry.' },
  { id: 'shooting-star', name: 'THE STAR THAT FELL FIRST', tier: 4, power: 13900, region: 'edge', foes: [['lumen', 'SUPERNOVA']], stage: 'starlight-fountain', rules: { speed: 1.25, atk: 1.15, rage: true, foeStocks: 2 }, perk: 'speed',
    lore: 'Before the purple star broke over the Sanctum, one spark fell ahead of it. It has been falling ever since, and it is very tired of falling.' },
  { id: 'hollow-self', name: 'YOUR OWN HOLLOW', tier: 4, power: 14800, region: 'edge', foes: [['$you', '']], stage: 'fractured', rules: { metal: true, limitFull: true, atk: 1.15, foeStocks: 2 }, perk: 'armor',
    lore: 'At the edge of the night there is a hollow waiting with your face. It is everything you were before the star found you. It would like to be that again.' },
  // ---------------------------------------------------------------- THE SECRETS (tier 5, MYTHIC): hidden off the
  // paths until found - `reveal` says how (every spirit and rescue of a region freed, or a STAR CACHE opened)
  { id: 'whole-star', name: 'THE WHOLE STAR', tier: 5, power: 17500, region: 'sanctum', secret: true, foes: [['lumen', 'THE WHOLE STAR']], stage: 'sky-sanctum', rules: { giant: true, metal: true, limitFull: true, atk: 1.35, def: 0.8, foeStocks: 3 }, perk: 'limit',
    lore: 'What the purple star would be, made whole. It is beautiful, and it is enormous, and it has no idea who you are. A heart is only a small part of a star.' },
  { id: 'thirteenth-hour', name: 'THE THIRTEENTH HOUR', tier: 5, power: 16800, region: 'gravemoon', secret: true, foes: [['soul-summoner', 'LICH'], ['mr-wake', "ANGLER'S PACT"]], stage: 'gravemoon-bridge', rules: { pulse: true, rage: true, atk: 1.3, def: 0.85, foeStocks: 2 }, perk: 'def',
    lore: 'The hour after midnight that the clocks of Gravemoon never strike. Something lives in it. Every time the bell goes, the lights go out, and it comes a little closer.' },
  { id: 'other-moon', name: 'THE OTHER HALF OF THE MOON', tier: 5, power: 16200, region: 'gravemoon', secret: true, foes: [['mr-wake', 'TIDEFATHER']], stage: 'atlantis', rules: { giant: true, gravity: 0.5, fog: true, heal: true, atk: 1.3, foeStocks: 3 }, perk: 'float',
    lore: 'The bite out of Gravemoon\'s moon did not go into the Star-Eater. It fell into the sea, and the sea has been keeping it, and it has grown very cold and very heavy down there.' },
  { id: 'game-over', name: 'GAME OVER', tier: 5, power: 17200, region: 'neon', secret: true, foes: [['gnash', 'NEON LEGEND'], ['vanta', 'ZERO HOUR'], ['nu', 'LEGEND OF THE LOUD']], stage: 'neon-arcade', rules: { atk: 1.3, speed: 1.25, def: 0.85, foeStocks: 2 }, perk: 'speed',
    lore: 'The three highest scores the district ever saw, still standing at the top of the board long after the arcade went dark. They will not let anyone put a new name above theirs.' },
  { id: 'last-page', name: 'THE LAST PAGE', tier: 5, power: 17000, region: 'archive', secret: true, foes: [['kami', 'THE LAST PAGE'], ['melodie', 'THE LAST NOTE']], stage: 'castle-court', rules: { invisible: true, heal: true, limitFull: true, atk: 1.3, foeStocks: 2 }, perk: 'regen',
    lore: 'The page at the very end of the Archive, the one the Archivist has never let herself read. It has the end of everything on it. It would like you to read it now.' },
  { id: 'first-fire', name: 'THE FIRST FIRE', tier: 5, power: 17800, region: 'wilds', secret: true, foes: [['nu', 'INFERNO']], stage: 'yggdrasil', rules: { giant: true, rage: true, poison: true, wind: true, atk: 1.4, def: 0.8, foeStocks: 3 }, perk: 'atk',
    lore: 'Before KARNAX, before the keep, before the forest, there was a fire. Everything that burns in the Wilds is a spark of it. It has woken up, and it is hungry for the trees again.' },
  { id: 'world-seed', name: 'THE SEED BEFORE THE TREE', tier: 5, power: 16500, region: 'wilds', secret: true, foes: [['vitrail', 'SANCTUM REBORN']], stage: 'yggdrasil', rules: { tiny: true, speed: 1.4, jump: 1.3, heal: true, atk: 1.3, foeStocks: 3 }, perk: 'jump',
    lore: 'Buried under the deepest root of the great tree: the seed the whole world grew from. It is very small, and very fast, and it has never once been caught.' },
  { id: 'kill-screen', name: 'THE KILL SCREEN', tier: 5, power: 17400, region: 'machines', secret: true, foes: [['null', 'DOT MATRIX'], ['aero', 'AERO64'], ['vanta', 'GLITCHWAVE']], stage: 'cartridge-kingdom', rules: { pulse: true, speed: 1.3, atk: 1.25, foeStocks: 2 }, perk: 'armor',
    lore: 'The level after the last level, where the old machine runs out of numbers and the screen fills with garbage. Nothing was ever meant to be here. Three things are.' },
  { id: 'empty-throne', name: 'THE EMPTY THRONE', tier: 5, power: 19500, region: 'edge', secret: true, foes: [['null', 'THE ABSOLUTE']], stage: 'fractured', rules: { metal: true, limitFull: true, atk: 1.5, def: 0.7, speed: 1.15, foeStocks: 3 }, perk: 'armor',
    lore: 'Behind the Star-Eater\'s observatory there is a throne nobody has ever sat on. Something sits on it now - a single cut through the dark, waiting for a hand to hold it.' },
  { id: 'first-star', name: 'THE FIRST STAR', tier: 5, power: 18800, region: 'edge', secret: true, foes: [['melodie', 'TRUE ENDING'], ['lumen', 'FIRST LIGHT']], stage: 'olympus', rules: { gravity: 0.6, limitFull: true, atk: 1.35, start: 50, foeStocks: 2 }, perk: 'limit',
    lore: 'Before the purple star there was another, the first one anyone ever wished on. It went out long ago. Its light is only now arriving, and it is not happy about where it has landed.' },
  // ---------------------------------------------------------------- THE NIGHT PARADE: the road to KAGARI (anime demons)
  { id: 'np-lantern', name: 'THE LANTERN GHOST', tier: 2, power: 4200, region: 'parade', foes: [['lumen', 'LAST EMBER']], stage: 'gravemoon-bridge', rules: { tiny: true, speed: 1.25 }, perk: 'speed',
    lore: 'A paper lantern with one eye and a long red tongue, hopping at the head of the parade. It lights the way for every demon behind it, and it giggles the whole time.' },
  { id: 'np-umbrella', name: 'THE UMBRELLA SPIRIT', tier: 2, power: 4600, region: 'parade', foes: [['aero', 'NIGHT GLASS']], stage: 'the-construct', rules: { gravity: 0.55, jump: 1.3 }, perk: 'float',
    lore: 'An old paper umbrella left out in the rain for a hundred years, until it grew one leg and a grudge. It floats down on you like a dandelion seed and kicks like a mule.' },
  { id: 'np-fox', name: 'THE FOX OF NINE FLAMES', tier: 3, power: 7200, region: 'parade', foes: [['kami', 'KITSUNE']], stage: 'jungle-falls', rules: { invisible: true, speed: 1.2 }, perk: 'speed',
    lore: 'A white fox with nine tails, each one a ghost-fire. She is never where you saw her: you were looking at the flame she left behind.' },
  { id: 'np-oni', name: 'THE ONI OF THE RED GATE', tier: 3, power: 7800, region: 'parade', foes: [['gnash', 'BLOOD MOON']], stage: 'masked-throne', rules: { giant: true, rage: true }, perk: 'heavy',
    lore: 'The red-skinned gatekeeper of the parade, with two horns, an iron club and a laugh you feel in your teeth. Nobody joins the march without getting past him.' },
  { id: 'np-noface', name: 'THE MASK WITH NO FACE', tier: 3, power: 8100, region: 'parade', foes: [['null', 'ELEVENTH MASK']], stage: 'endless-castle', rules: { invisible: true, atk: 1.2 }, perk: 'armor',
    lore: 'A smooth white mask with nothing painted on it, drifting along the parade with no body under it. It is looking for a face. It would like yours.' },
  { id: 'np-tengu', name: 'THE TENGU OF THE HIGH ROOF', tier: 3, power: 8300, region: 'parade', foes: [['hero-knight', 'AKATSUKI']], stage: 'olympus', rules: { wind: true, jump: 1.25, gravity: 0.8 }, perk: 'jump',
    lore: 'A long-nosed mountain demon in a black-feathered cloak who lives on the tallest roof in the city. One flap of his fan and the whole street blows sideways.' },
  { id: 'np-chain', name: 'THE CHAIN DEVIL', tier: 3, power: 8600, region: 'parade', foes: [['vanta', 'REDLINE'], ['vanta', 'REDLINE']], stage: 'neon-arcade', rules: { speed: 1.2, atk: 1.15 }, perk: 'atk',
    lore: 'Two devils bound wrist to wrist by a red chain, who have hated each other for a thousand years. The only thing they hate more is anyone who tries to cut it.' },
  { id: 'np-snow', name: 'THE SNOW WOMAN', tier: 4, power: 11400, region: 'parade', foes: [['melodie', 'MOONLIGHT']], stage: 'starlight-fountain', rules: { fog: true, heal: true, atk: 1.2, foeStocks: 2 }, perk: 'regen',
    lore: 'A pale woman in a white kimono who walks at the back of the parade, where the snow begins. Her breath freezes the lanterns. Her song freezes everything else.' },
  { id: 'np-eyes', name: 'THE HUNDRED EYES', tier: 4, power: 11800, region: 'parade', foes: [['vitrail', 'OSSUARY']], stage: 'backrooms', rules: { pulse: true, rage: true, foeStocks: 2 }, perk: 'def',
    lore: 'A demon made of nothing but eyes, all of them open, all of them on you. When the lights go out, you can still see every one of them blinking.' },
  { id: 'np-contract', name: 'THE CONTRACT DEVIL', tier: 4, power: 12600, region: 'parade', foes: [['nu', 'INFERNO'], ['gnash', 'NEON LEGEND']], stage: 'infected', rules: { limitFull: true, atk: 1.25, foeStocks: 2 }, perk: 'limit',
    lore: 'The devil every hunter in the city has made a deal with at least once. It keeps the contracts in its chest, signed in blood. KAGARI\'s is on top.' },
  // LIMIT's side road off the parade: the engine demons that broke out of THE SCRAPYARD with him, and guard him now he's HOLLOW (`ignite`: each foe starts every life as THE CHAINSAW DEMON)
  { id: 'np-sawmill', name: 'THE SAWMILL WIDOW', tier: 3, power: 8200, region: 'parade', foes: [['limit', 'HAZMAT']], stage: 'scrapyard', rules: { ignite: true, speed: 1.15, jump: 1.15 }, perk: 'speed',
    lore: 'A tall, thin demon whose spine is a stack of old mill blades, spinning one against the next. She lived in the sawmill at the edge of the yard until the night the sky went out. Now she lives wherever the screaming is.' },
  { id: 'np-redline', name: 'THE REDLINE TWINS', tier: 3, power: 8700, region: 'parade', foes: [['limit', 'NIGHT RIDER'], ['limit', 'GOLDEN GEAR']], stage: 'scrapyard', rules: { tiny: true, speed: 1.25, atk: 1.1 }, perk: 'atk',
    lore: 'Two little engine imps with exhaust pipes for horns, joined at the hip by one long drive belt. When one revs, the other has to run. They have never once agreed which way.' },
  { id: 'np-bodyguard', name: 'THE IRONCLAD BODYGUARD', tier: 4, power: 12900, region: 'parade', foes: [['limit', 'ONI LACQUER']], stage: 'scrapyard', rules: { ignite: true, giant: true, rage: true, atk: 1.2, foeStocks: 2 }, perk: 'armor',
    lore: 'A furnace on legs, wrapped in the chains it broke to get out of the crusher, red to the elbows and dented all over. It stands at the gate of the scrapyard where LIMIT sleeps, and it has not sat down since.' },
  // ---------------------------------------------------------------- THE BLANK CANVAS: the road to SMUDGE
  { id: 'bc-sketch', name: 'THE FIRST SKETCH', tier: 2, power: 4300, region: 'canvas', foes: [['kami', 'INKWASH']], stage: 'starlight-fountain', rules: { speed: 1.15, jump: 1.2 }, perk: 'jump',
    lore: 'A few quick pencil lines in the corner of the canvas - the start of something. It has been waiting to be finished so long it has decided to finish itself.' },
  { id: 'bc-palette', name: 'THE LIVING PALETTE', tier: 2, power: 4700, region: 'canvas', foes: [['aero', 'MEADOW'], ['aero', 'BLOSSOM'], ['aero', 'KOI']], stage: 'starlight-fountain', rules: { tiny: true, speed: 1.2 }, perk: 'speed',
    lore: 'Three blobs of paint that got up off the palette and ran. Green, pink and orange, and every one of them wants to be the colour of the sky.' },
  { id: 'bc-spill', name: 'THE SPILLED WATER JAR', tier: 3, power: 7100, region: 'canvas', foes: [['mr-wake', 'TIDE']], stage: 'jungle-falls', rules: { heal: true, wind: true, atk: 1.15 }, perk: 'regen',
    lore: 'The jar the brushes were washed in, knocked over at the worst moment. Every colour SMUDGE ever used is in it, all run together into a murky grey.' },
  { id: 'bc-frame', name: 'THE EMPTY FRAME', tier: 3, power: 7600, region: 'canvas', foes: [['vitrail', 'PRISM']], stage: 'castle-court', rules: { invisible: true, atk: 1.25 }, perk: 'armor',
    lore: 'A great gilt frame hanging on nothing, around nothing. Whatever was painted in it has climbed out. You can only see it when it moves.' },
  { id: 'bc-masterpiece', name: 'THE UNFINISHED MASTERPIECE', tier: 4, power: 11900, region: 'canvas', foes: [['mr-wake', 'THE ARTIST']], stage: 'the-construct', rules: { giant: true, limitFull: true, atk: 1.25, foeStocks: 2 }, perk: 'limit',
    lore: 'The painting SMUDGE never finished: a portrait of a gentleman, half done, brush still wet. It has stepped down off the easel to find someone to finish it on.' },
  { id: 'bc-stilllife', name: 'THE STILL LIFE', tier: 2, power: 4500, region: 'canvas', foes: [['aero', 'MEADOW'], ['aero', 'MEADOW']], stage: 'starlight-fountain', rules: { tiny: true, heal: true }, perk: 'regen',
    lore: 'A bowl of painted fruit that was told to keep still for a very long time. It has had enough of keeping still.' },
  { id: 'bc-portrait', name: 'THE PORTRAIT WHOSE EYES FOLLOW', tier: 3, power: 7400, region: 'canvas', foes: [['melodie', 'PIANISSIMO']], stage: 'castle-court', rules: { invisible: true, atk: 1.2 }, perk: 'def',
    lore: 'A lady in an oval frame on the gallery wall. Walk left and her eyes follow you. Walk right and they follow you. Turn your back and the frame is empty.' },
  { id: 'bc-statue', name: 'THE MARBLE STATUE', tier: 3, power: 8000, region: 'canvas', foes: [['hero-knight', 'STARLIGHT']], stage: 'olympus', rules: { giant: true, metal: true }, perk: 'heavy',
    lore: 'A hero carved out of white marble, the finest thing in the gallery. The sculptor gave her everything except permission to move. She took it anyway.' },
  { id: 'bc-ink', name: 'THE INK SPLATTER', tier: 3, power: 8400, region: 'canvas', foes: [['kami', 'BLACK INK'], ['kami', 'BLACK INK'], ['kami', 'BLACK INK']], stage: 'the-construct', rules: { tiny: true, poison: true }, perk: 'atk',
    lore: 'A bottle of ink knocked off the desk in a temper. Every drop became a little black figure, and every figure is still in a temper.' },
  { id: 'bc-selfportrait', name: 'THE SELF-PORTRAIT', tier: 4, power: 12800, region: 'canvas', foes: [['$you', '']], stage: 'starlight-fountain', rules: { limitFull: true, atk: 1.2, foeStocks: 2 }, perk: 'limit',
    lore: 'The last canvas before SMUDGE\'s studio, and the paint on it is still wet. It is a portrait of you. It is better at being you than you are.' },
  // ---------------------------------------------------------------- THE BRASS FOUNDRY: the road to THE COLOSSUS
  { id: 'bf-cog', name: 'THE LOOSE COG', tier: 2, power: 4500, region: 'foundry', foes: [['aero', 'SCORCHED EARTH']], stage: 'dust-runner', rules: { tiny: true, metal: true, speed: 1.25 }, perk: 'heavy',
    lore: 'One small cog that shook itself out of the great machine and rolled away. The whole foundry has been running a tooth short ever since, and it knows it.' },
  { id: 'bf-whistle', name: 'THE SHIFT WHISTLE', tier: 2, power: 4900, region: 'foundry', foes: [['nu', 'HEADLINER']], stage: 'dust-runner', rules: { wind: true, atk: 1.15 }, perk: 'atk',
    lore: 'The steam whistle that blew for the end of every shift. The last shift never ended, so it never stopped blowing. It is very, very loud.' },
  { id: 'bf-furnace', name: 'THE FURNACE HEART', tier: 3, power: 7700, region: 'foundry', foes: [['gnash', 'BLOOD MOON']], stage: 'stalingrad', rules: { poison: true, rage: true, atk: 1.2 }, perk: 'atk',
    lore: 'The fire at the bottom of the biggest furnace, fed for a hundred years and never let go out. The floor round it is too hot to stand on. It likes it that way.' },
  { id: 'bf-workers', name: 'THE NIGHT SHIFT', tier: 3, power: 8200, region: 'foundry', foes: [['hero-knight', 'BATTLE-WORN'], ['hero-knight', 'BATTLE-WORN'], ['gnash', 'HEAVY METAL']], stage: 'baseplate', rules: { metal: true, def: 0.9 }, perk: 'armor',
    lore: 'The workers who clocked on the night the sky went dark and never clocked off. They are still at their stations. They will not let you through without a pass.' },
  { id: 'bf-foreman', name: 'THE IRON FOREMAN', tier: 4, power: 12400, region: 'foundry', foes: [['hero-knight', 'SOLID GOLD']], stage: 'stalingrad', rules: { giant: true, metal: true, atk: 1.3, foeStocks: 2 }, perk: 'heavy',
    lore: 'He ran the floor for the COLOSSUS, and he has never once given anyone a day off. He is gold all the way through now. He took his own wages that way.' },
  { id: 'bf-canary', name: 'THE CLOCKWORK CANARY', tier: 2, power: 4300, region: 'foundry', foes: [['kami', 'BLUEPRINT']], stage: 'baseplate', rules: { tiny: true, metal: true, jump: 1.3 }, perk: 'jump',
    lore: 'A little brass bird that sang the miners down into the dark. Wind the key in its back and it sings. Nobody has wound it in years. It sings anyway.' },
  { id: 'bf-golem', name: 'THE BOILER GOLEM', tier: 3, power: 7900, region: 'foundry', foes: [['mr-wake', 'GILDED']], stage: 'stalingrad', rules: { giant: true, metal: true, poison: true }, perk: 'armor',
    lore: 'A boiler the size of a house that got tired of sitting in the basement. It walks on rivets and breathes scalding steam, and it leaves the floor too hot to touch.' },
  { id: 'bf-airship', name: 'THE AIRSHIP CAPTAIN', tier: 3, power: 8200, region: 'foundry', foes: [['soul-summoner', 'ROYAL']], stage: 'olympus', rules: { gravity: 0.6, wind: true }, perk: 'float',
    lore: 'Captain of the last airship to leave the foundry, brass goggles and all. The ship went down in the dark. The captain never noticed, and is still at the wheel.' },
  { id: 'bf-engine', name: 'THE DIFFERENCE ENGINE', tier: 3, power: 8500, region: 'foundry', foes: [['null', 'NIGHT CARTRIDGE'], ['null', 'NIGHT CARTRIDGE']], stage: 'cartridge-kingdom', rules: { pulse: true, speed: 1.2 }, perk: 'def',
    lore: 'A thinking machine of ten thousand brass wheels, built to work out the answer to everything. It worked out that it did not need its builders any more.' },
  { id: 'bf-twins', name: 'THE PISTON TWINS', tier: 4, power: 12100, region: 'foundry', foes: [['gnash', 'HEAVY METAL'], ['vanta', 'GOLD STANDARD']], stage: 'dust-runner', rules: { metal: true, atk: 1.25, foeStocks: 2 }, perk: 'atk',
    lore: 'Two great pistons that have driven the COLOSSUS\'s heart in turn for a century: one up, one down, never at the same time. Until now.' },
  // ---------------------------------------------------------------- NO MAN'S LAND (BONUS): what the Pull dropped between worlds
  { id: 'nm-hum', name: 'THE HUM', tier: 3, power: 7400, region: 'nomans', foes: [['aero', '1-BIT']], stage: 'backrooms', rules: { speed: 1.3, pulse: true }, perk: 'speed',
    lore: 'The buzz of the strip lights, given teeth. It is the first thing you hear in here and the last thing you stop hearing. It never once changes pitch.' },
  { id: 'nm-carpet', name: 'THE WET CARPET THING', tier: 3, power: 7900, region: 'nomans', foes: [['mr-wake', 'VENOM']], stage: 'backrooms', rules: { poison: true, heal: true }, perk: 'regen',
    lore: 'The carpet is damp everywhere, and it is damp because something under it is breathing. It rises when you are not looking and lies flat again when you are.' },
  { id: 'nm-crawler', name: 'THE CEILING CRAWLER', tier: 4, power: 10800, region: 'nomans', foes: [['null', 'REAPER']], stage: 'endless-castle', rules: { gravity: 0.6, invisible: true, speed: 1.2 }, perk: 'jump',
    lore: 'Long arms, too many joints, and it only ever moves along the ceiling tiles. You know it is there because one of the lights goes out, then the next, then the one above you.' },
  { id: 'nm-grin', name: 'THE GRIN IN THE DARK', tier: 4, power: 11300, region: 'nomans', foes: [['gnash', 'TOXIC']], stage: 'backrooms', rules: { fog: true, invisible: true, atk: 1.25, foeStocks: 2 }, perk: 'def',
    lore: 'Where the lights have died, a smile. Only a smile - wide, white, and much too high up. It does not blink, because there is nothing there to blink with.' },
  { id: 'nm-static', name: 'THE MAN MADE OF STATIC', tier: 4, power: 11700, region: 'nomans', foes: [['vanta', 'GLITCHWAVE'], ['vanta', 'GLITCHWAVE']], stage: 'infected', rules: { pulse: true, speed: 1.2, atk: 1.15 }, perk: 'atk',
    lore: 'He stands at the end of every corridor, a figure of snow and noise, and when the picture skips he is closer. Two of him, now. The picture keeps skipping.' },
  { id: 'nm-wearer', name: 'THE ONE WHO WEARS YOU', tier: 4, power: 12200, region: 'nomans', foes: [['$you', ''], ['$you', '']], stage: 'backrooms', rules: { rage: true, atk: 1.2, foeStocks: 2 }, perk: 'armor',
    lore: 'It learned to walk by watching you walk in. It learned to fight by watching you fight. It has your face on, and it has one spare.' },
  { id: 'nm-choir', name: 'THE CHOIR UNDER THE FLOOR', tier: 4, power: 12900, region: 'nomans', foes: [['melodie', 'DISSONANCE'], ['vitrail', 'OSSUARY'], ['kami', 'BLACK INK']], stage: 'backrooms', rules: { fog: true, rage: true, foeStocks: 2 }, perk: 'limit',
    lore: 'Put your ear to the carpet and they are singing down there: every voice the Pull ever dropped, one long note, slightly wrong. They would like you to join in.' },
  { id: 'nm-exit', name: 'THE LAST EXIT SIGN', tier: 5, power: 18200, region: 'nomans', foes: [['soul-summoner', 'THE HOLLOW KING'], ['hero-knight', 'OBSIDIAN']], stage: 'backrooms', rules: { giant: true, metal: true, limitFull: true, atk: 1.3, foeStocks: 3, pulse: true }, perk: 'armor',
    lore: 'A green EXIT sign, glowing in the middle of No Man\'s Land, over a door that opens onto more of No Man\'s Land. It is the thing that keeps everything else in here. It has never let anyone out.' },
  // ---------------------------------------------------------------- VIDEO GAME LAND (BONUS): 16-bit, pocket handheld and 64-bit, all sunny
  { id: 'vg-blocks', name: 'THE FALLING BLOCKS', tier: 2, power: 4200, region: 'gameland', foes: [['nu', '1-BIT']], stage: 'cartridge-kingdom', rules: { tiny: true, speed: 1.2 }, perk: 'speed',
    lore: 'Four happy little blocks that fell out of a puzzle game and never stopped falling. They like to land on things. They are very sorry about it. They do it again.' },
  { id: 'vg-pocket', name: 'THE POCKET CONSOLE', tier: 2, power: 4600, region: 'gameland', foes: [['mr-wake', '1-BIT'], ['soul-summoner', '1-BIT']], stage: 'cartridge-kingdom', rules: { tiny: true, heal: true }, perk: 'regen',
    lore: 'A chunky lilac handheld with four shades of green and batteries that last forever. Two friends live inside it, and they would love a rematch.' },
  { id: 'vg-hero', name: 'THE SIDE-SCROLLING HERO', tier: 3, power: 7100, region: 'gameland', foes: [['hero-knight', '16-BIT HERO']], stage: 'cartridge-kingdom', rules: { jump: 1.3, items: true }, perk: 'jump',
    lore: 'A goggled adventurer from the golden age of 16 bits, who has rescued the same castle four hundred times and enjoyed every single one. Today, for a change, you are the castle.' },
  { id: 'vg-kart', name: 'THE GO-KART GRAND PRIX', tier: 3, power: 7600, region: 'gameland', foes: [['aero', 'AERO64'], ['vanta', 'OUTRUN']], stage: 'castle-court', rules: { speed: 1.4, items: true }, perk: 'speed',
    lore: 'Two racers who skidded off the rainbow track and straight onto the map. They throw whatever they find. They are both absolutely certain they were winning.' },
  { id: 'vg-star', name: 'THE WISHING STAR', tier: 3, power: 8000, region: 'gameland', foes: [['lumen', 'FIRST LIGHT']], stage: 'starlight-fountain', rules: { gravity: 0.65, jump: 1.3, heal: true }, perk: 'float',
    lore: 'A big soft smiling star, the kind you jump for at the end of every level. It is LUMEN\'s cousin, more or less. It wants to see if you can catch it.' },
  // ---------------------------------------------------------------- THE SOFT HOURS (BONUS, behind NO MAN'S LAND): a pastel dream nobody is having
  { id: 'sh-door', name: 'THE DOOR THAT OPENS ON ITSELF', tier: 4, power: 12400, region: 'softhours', foes: [['aero', 'HOLO 2K']], stage: 'starlight-fountain', rules: { gravity: 0.5, invisible: true, jump: 1.3, foeStocks: 2 }, perk: 'jump',
    lore: 'A pink door standing in the middle of a pool. Open it and you are looking at the back of the same door, from the other side of the pool, a little further away. It finds this very funny.' },
  { id: 'sh-cloud', name: 'THE CLOUD THAT WATCHES', tier: 4, power: 13100, region: 'softhours', foes: [['melodie', 'ASTRAL'], ['lumen', 'AURORA VEIL']], stage: 'starlight-fountain', rules: { gravity: 0.55, heal: true, fog: true, foeStocks: 2 }, perk: 'float',
    lore: 'A soft white cloud drifting over the tiles with one enormous calm eye in it. It is not angry. It is not anything. It simply has not looked away from you since you arrived.' },
  { id: 'sh-sleeper', name: 'THE ONE WHO DREAMS YOU', tier: 5, power: 19200, region: 'softhours', foes: [['$you', ''], ['mr-wake', 'ROSEBUD']], stage: 'endless-castle', rules: { giant: true, gravity: 0.6, limitFull: true, atk: 1.3, foeStocks: 3, pulse: true }, perk: 'limit',
    lore: 'Somewhere at the bottom of the soft hours, someone is asleep, and you are what they are dreaming. They are dreaming you a little bigger than you are. They do not want to wake up.' },
  // ---------------------------------------------------------------- THE NIGHT PARADE: ROOFTOP ROW, the mask hunter's own road (KAGARI's masks, blades and city)
  { id: 'np-carver', name: 'THE MASK CARVER', tier: 3, power: 8600, region: 'parade', foes: [['kami', 'INKWASH']], stage: 'neon-rooftop', rules: { def: 1.25 }, perk: 'armor',
    lore: 'An old man in a shop under the tracks who carves every demon mask the hunters wear. He carved all ten on KAGARI\'s belt. He will not say who asked him for the fourth.' },
  { id: 'np-billboard', name: 'THE FLICKERING BILLBOARD', tier: 3, power: 9000, region: 'parade', foes: [['vanta', 'NIGHT CITY']], stage: 'neon-rooftop', rules: { pulse: true, speed: 1.15 }, perk: 'speed',
    lore: 'The sign on the rooftop over the parade. It has advertised the same drink for thirty years. Since the sky went out, the girl on it has started to turn her head and follow you.' },
  { id: 'np-brick', name: 'THE BRICK THAT HITS BACK', tier: 3, power: 9400, region: 'parade', foes: [['gnash', 'ALLEY KING']], stage: 'neon-rooftop', rules: { metal: true, atk: 1.3, speed: 0.85 }, perk: 'heavy',
    lore: 'A brick from the wall where a hunter first wore the mask called HIT LIKE A BRICK. It remembers the punch. It would like to give it back.' },
  { id: 'np-searchlight', name: 'THE SEARCHLIGHT', tier: 3, power: 9800, region: 'parade', foes: [['null', 'ELEVENTH MASK']], stage: 'neon-rooftop', rules: { fog: true, atk: 1.15 }, perk: 'def',
    lore: 'The city\'s searchlights used to hunt for kaiju in the clouds. One of them never switched off. Now it hunts in the dark for anything that moves, and the dark is very large.' },
  { id: 'np-swords', name: 'THE THIRTY SWORDS', tier: 4, power: 12200, region: 'parade', foes: [['null', 'UNSHEATHED'], ['vanta', 'ZERO HOUR']], stage: 'neon-rooftop', rules: { atk: 1.25, speed: 1.1, foeStocks: 2 }, perk: 'atk',
    lore: 'Thirty blades the mask hunter pulled out of the air one night and threw. They missed. They have been looking for whatever they were thrown at ever since, and they are not fussy.' },
  { id: 'np-fourth', name: 'THE FOURTH MASK', tier: 4, power: 13200, region: 'parade', foes: [['null', 'THE ABSOLUTE']], stage: 'neon-rooftop', rules: { giant: true, rage: true, limitFull: true, foeStocks: 2 }, perk: 'limit',
    lore: 'Bone-white and cracked, with red light in the cracks. It is the only mask on the belt that talks. It says LET ME OUT. Whoever wears it becomes ROKUJIN, and the city burns.' },
  // ---------------------------------------------------------------- THE ROAD OF MARIGOLDS: DON ELMUENO's land (the Day of the Dead - remembering, never mocking)
  { id: 'dm-candle', name: 'THE OFRENDA CANDLE', tier: 3, power: 10400, region: 'mictlan', foes: [['hero-knight', 'DE LOS MUERTOS']], stage: 'road-to-mictlan', rules: { heal: true }, perk: 'regen',
    lore: 'A candle on a family\'s ofrenda, lit every November so the dead can find their way home. When the sky went out, it was the only light left on the road - so it kept burning.' },
  { id: 'dm-xolo', name: 'THE XOLO WHO WAITS', tier: 3, power: 10600, region: 'mictlan', foes: [['aero', 'SCORCHED EARTH']], stage: 'road-to-mictlan', rules: { tiny: true, speed: 1.3, jump: 1.2 }, perk: 'speed',
    lore: 'The hairless spirit dog who guides souls across the river. It is supposed to lead you. It would rather chase you. It is very good at it.' },
  { id: 'dm-picado', name: 'THE PAPEL PICADO', tier: 3, power: 10800, region: 'mictlan', foes: [['kami', 'SAKURA FOLD'], ['kami', 'GOLD LEAF']], stage: 'road-to-mictlan', rules: { wind: true }, perk: 'float',
    lore: 'Strings of cut-paper banners that hang over every street in the fiesta. They flutter in a wind nobody else can feel, and they cut.' },
  { id: 'dm-mariachi', name: 'THE LAST MARIACHI', tier: 3, power: 11200, region: 'mictlan', foes: [['nu', 'BONEZ']], stage: 'endless-castle', rules: { rage: true, atk: 1.15 }, perk: 'atk',
    lore: 'A skeleton in a silver-studded charro suit who played at every wedding and every wake in the village. He is still playing. The song never ends, and neither does he.' },
  { id: 'dm-luchador', name: 'THE MASKED LUCHADOR', tier: 3, power: 11600, region: 'mictlan', foes: [['gnash', 'BLOOD MOON']], stage: 'road-to-mictlan', rules: { giant: true, def: 1.2 }, perk: 'heavy',
    lore: 'Undefeated in life, undefeated in death. He has never taken off the mask, and nobody has ever lasted three falls with him.' },
  { id: 'dm-loteria', name: 'THE LOTERÍA CALLER', tier: 3, power: 10900, region: 'mictlan', foes: [['vanta', 'REDLINE'], ['lumen', 'NEBULA'], ['melodie', 'MINOR KEY']], stage: 'road-to-mictlan', rules: { foeStocks: 1 }, perk: 'headstart',
    lore: 'She sings out the cards - the rooster, the moon, the heart, the star - and whatever she calls comes to life. Tonight she is calling three hollows at once.' },
  { id: 'dm-alebrije', name: 'THE JAGUAR ALEBRIJE', tier: 3, power: 11400, region: 'mictlan', foes: [['vitrail', 'THE BURNING ROSE']], stage: 'road-to-mictlan', rules: { speed: 1.2, jump: 1.3 }, perk: 'jump',
    lore: 'A spirit guide painted every colour there is - spots of orange, wings of turquoise, a tail of flame. It carries souls down the road. It does not like to be ridden.' },
  { id: 'dm-harvest', name: 'THE SCARECROW OF THE LAST HARVEST', tier: 3, power: 11800, region: 'mictlan', foes: [['soul-summoner', 'GRAVEKEEPER']], stage: 'road-to-mictlan', rules: { fog: true, poison: true }, perk: 'def',
    lore: 'It guarded one small milpa for forty years. The farmer is gone now. It still keeps the crows away - and anything else that comes near his corn.' },
  { id: 'dm-trajinera', name: 'THE BOATMAN OF THE MARIGOLDS', tier: 4, power: 12800, region: 'mictlan', foes: [['mr-wake', 'DEEPWATER']], stage: 'atlantis', rules: { gravity: 0.8, atk: 1.2, foeStocks: 2 }, perk: 'float',
    lore: 'He poles a flower-covered trajinera along the river of petals, carrying the dead home and back. MARÍA is painted on its arch. He will take you across. He will not bring you back.' },
  { id: 'dm-catrina', name: 'THE LADY OF MARIGOLDS', tier: 4, power: 13600, region: 'mictlan', foes: [['hero-knight', 'DE LOS MUERTOS'], ['melodie', 'BAD ENDING']], stage: 'road-to-mictlan', rules: { limitFull: true, atk: 1.2, foeStocks: 2 }, perk: 'limit',
    lore: 'The grandest skeleton at the fiesta, in a wide hat heavy with marigolds and a dress like a sunset. She reminds everyone that death comes for the rich and the poor alike - and then she asks you to dance.' },
  // ---------------------------------------------------------------- SECTOR ZERO: WIPERWARE's land (a dead machine full of its viruses)
  { id: 'sz-popup', name: 'THE POP-UP THAT WON\'T CLOSE', tier: 3, power: 11000, region: 'sector', foes: [['webw', 'DIAL-UP 98'], ['webw', 'VAPOR DREAM']], stage: 'infected', rules: { tiny: true, speed: 1.2 }, perk: 'speed',
    lore: 'CONGRATULATIONS! YOU ARE THE ONE MILLIONTH VISITOR! It has said it a million times. Close it and two more open. It has never once given anybody a prize.' },
  { id: 'sz-ransom', name: 'THE RANSOM NOTE', tier: 3, power: 11300, region: 'sector', foes: [['vanta', 'GHOST PROTOCOL']], stage: 'sector-zero', rules: { start: 60, atk: 1.15 }, perk: 'armor',
    lore: 'YOUR FILES HAVE BEEN ENCRYPTED. A red window with a countdown and a price. It has locked your health away too - you start the fight already hurt.' },
  { id: 'sz-trojan', name: 'THE FREE GIFT', tier: 3, power: 11500, region: 'sector', foes: [['gnash', 'INFECTED.EXE']], stage: 'infected', rules: { invisible: true, atk: 1.2 }, perk: 'atk',
    lore: 'A present with a bow on it: FREE_GIFT.EXE. Open it! What could be inside? Something with an axe, mostly. You will not see it coming.' },
  { id: 'sz-pixel', name: 'THE DEAD PIXEL', tier: 3, power: 11700, region: 'sector', foes: [['null', 'DOT MATRIX']], stage: 'the-construct', rules: { tiny: true, invisible: true }, perk: 'def',
    lore: 'One black square on the screen that never lights up. Everyone stops seeing it after a while. That is exactly when it moves.' },
  { id: 'sz-bluescreen', name: 'THE BLUE SCREEN', tier: 4, power: 12600, region: 'sector', foes: [['vanta', 'CRYO'], ['aero', 'FORECAST']], stage: 'sector-zero', rules: { speed: 0.85, atk: 1.4, foeStocks: 2 }, perk: 'heavy',
    lore: 'A FATAL EXCEPTION HAS OCCURRED. Everything stops. Everything goes blue. Then it hits you very, very hard, and asks you to press any key to continue.' },
  { id: 'sz-spam', name: 'THE SPAM BOT', tier: 3, power: 11200, region: 'sector', foes: [['nu', 'ACID'], ['nu', 'TOXIC'], ['nu', 'PLATINUM']], stage: 'baseplate', rules: { foeStocks: 1 }, perk: 'headstart',
    lore: 'HOT SINGLES IN YOUR AREA. CLAIM YOUR PRIZE. YOU WON\'T BELIEVE NUMBER SEVEN. It sends itself to everyone, three copies at a time.' },
  { id: 'sz-recycle', name: 'THE FULL RECYCLE BIN', tier: 3, power: 11600, region: 'sector', foes: [['kami', 'BLUEPRINT']], stage: 'the-construct', rules: { heal: true, def: 1.2 }, perk: 'regen',
    lore: 'Everything anyone ever deleted, still in here, still waiting to be restored. It is so full it has started restoring itself.' },
  { id: 'sz-firewall', name: 'THE BURNING FIREWALL', tier: 3, power: 12000, region: 'sector', foes: [['vitrail', 'THE BURNING ROSE']], stage: 'sector-zero', rules: { poison: true, atk: 1.2 }, perk: 'armor',
    lore: 'It was built to keep the viruses out. When WIPERWARE got in anyway, it caught fire - and it has been burning everything that comes near it, friend or virus, ever since.' },
  { id: 'sz-missing', name: 'THE MISSING FILE', tier: 4, power: 12900, region: 'sector', foes: [['$you', '']], stage: 'sector-zero', rules: { invisible: true, foeStocks: 2 }, perk: 'jump',
    lore: 'FILE NOT FOUND. Somewhere in the dead machine is a copy of you that WIPERWARE saved and never deleted. You cannot see it. It can see you.' },
  { id: 'sz-choir', name: 'THE HOLLOW CHOIR', tier: 4, power: 14000, region: 'sector', foes: [['melodie', 'DISSONANCE'], ['webw', 'WIPERWARE']], stage: 'sector-zero', rules: { pulse: true, atk: 1.25, foeStocks: 2 }, perk: 'limit',
    lore: 'Every process WIPERWARE ever killed, still running somewhere in the dark of the machine, singing one long broken note together. The last thing between you and THE LAST PROCESS.' },
];

// the fighters you free (each one fights you as a HOLLOW first - always in THE TAKE, the story's own stage where the
// possessed are kept): stage, CPU level, and the line when they join
export const RESCUES = {
  vitrail: { stage: 'the-take', cpu: 0, line: 'THE WINDOW REMEMBERS ITSELF.' },
  limit: { stage: 'the-take', cpu: 2, line: 'THE ENGINE TURNS OVER.' },
  'mr-wake': { stage: 'the-take', cpu: 1, line: 'A GENTLEMAN ALWAYS RETURNS.' },
  'soul-summoner': { stage: 'the-take', cpu: 1, line: 'THE GATE HOLDS AGAIN.' },
  nu: { stage: 'the-take', cpu: 1, line: 'THE CITY CAN HEAR AGAIN.' },
  gnash: { stage: 'the-take', cpu: 1, line: 'THE AXE COMES HOME.' },
  vanta: { stage: 'the-take', cpu: 2, line: 'SAVE STATE RESTORED.' },
  kami: { stage: 'the-take', cpu: 1, line: 'THE PAGE UNFOLDS.' },
  null: { stage: 'the-take', cpu: 2, line: 'THE SECOND THAT NEVER HAPPENED... HAPPENS.' },
  melodie: { stage: 'the-take', cpu: 2, line: 'THE SONG GOES ON.' },
  aero: { stage: 'the-take', cpu: 1, line: 'THE GOLDFISH IS FINE. THANKS FOR ASKING.' },
  'hero-knight': { stage: 'the-take', cpu: 2, line: 'THE ORDER HAS TWO KNIGHTS AGAIN.' },
};

// THE MAP. Every node: id, kind (start / spirit / fighter / boss / final), where it is, what it holds (`ref` = a spirit
// id, a fighter id or a boss id), the nodes it's linked to (a node shows once a node linked to it is cleared), what
// else must be cleared before it opens (`need`), whether it's a side path (`side`), and cutscenes (`before` plays
// before the fight, `after` once it's won).
export const NODES = [
  // THE FALLEN SANCTUM
  { id: 'start', kind: 'start', region: 'sanctum', x: 210, y: 560, links: ['sanctum-bell', 'lantern-acolyte', 'p-nomans', 'p-gameland'] },
  { id: 'p-gameland', kind: 'portal', region: 'sanctum', x: 95, y: 425, warp: 'vg-gate', look: 'game', title: 'TO VIDEO GAME LAND', sub: 'A BONUS LAND', lore: 'A PORTAL THAT PLAYS A LITTLE START-UP JINGLE. BEHIND IT: VIDEO GAME LAND, WHERE EVERY CARTRIDGE THE STARFALL TOUCHED WOKE UP SUNNY. COINS, ? BLOCKS AND KING POLYGON HOLDING COURT. WALK ONTO IT TO GO THROUGH.', links: ['vg-gate'] },
  // the BONUS portal, one step from the start: walk onto it and it drops you into NO MAN'S LAND (its `warp` node)
  { id: 'p-nomans', kind: 'portal', region: 'sanctum', x: 115, y: 525, warp: 'nm-gate', look: 'glitch', title: 'TO NO MAN\'S LAND', sub: 'A BONUS LAND', lore: 'A TEAR IN THE NIGHT, HUMMING LIKE A STRIP LIGHT. BEHIND IT: NO MAN\'S LAND, WHERE THE PULL DROPS WHAT IT CAN\'T CARRY. YELLOW ROOMS FOREVER, AND THINGS LIVING IN THEM. YOU DON\'T NEED TO GO IN. WALK ONTO IT TO GO THROUGH.', links: ['nm-gate'] },
  { id: 'sanctum-bell', kind: 'spirit', ref: 'sanctum-bell', region: 'sanctum', x: 300, y: 610, links: ['pew-mouse', 'fountain-wish'], after: 'first_echo' },
  { id: 'pew-mouse', kind: 'spirit', ref: 'pew-mouse', region: 'sanctum', x: 395, y: 575, links: ['f-vitrail'] },
  { id: 'fountain-wish', kind: 'spirit', ref: 'fountain-wish', region: 'sanctum', x: 190, y: 680, links: [], side: true },
  { id: 'lantern-acolyte', kind: 'spirit', ref: 'lantern-acolyte', region: 'sanctum', x: 235, y: 460, links: ['f-vitrail'] },
  { id: 'f-vitrail', kind: 'fighter', ref: 'vitrail', region: 'sanctum', x: 335, y: 480, links: ['broken-pane', 'bridge-lantern'] },
  { id: 'broken-pane', kind: 'spirit', ref: 'broken-pane', region: 'sanctum', x: 440, y: 480, links: ['arcade-ghost'] },
  // GRAVEMOON SHORE
  { id: 'bridge-lantern', kind: 'spirit', ref: 'bridge-lantern', region: 'gravemoon', x: 300, y: 345, links: ['f-wake', 'moth-choir'], need: ['f-vitrail'] },
  { id: 'f-wake', kind: 'fighter', ref: 'mr-wake', region: 'gravemoon', x: 395, y: 290, links: ['drowned-ferryman'] },
  { id: 'drowned-ferryman', kind: 'spirit', ref: 'drowned-ferryman', region: 'gravemoon', x: 470, y: 225, links: ['gentleman-below', 'crow-court'] },
  { id: 'gentleman-below', kind: 'spirit', ref: 'gentleman-below', region: 'gravemoon', x: 540, y: 300, links: [], side: true },
  { id: 'moth-choir', kind: 'spirit', ref: 'moth-choir', region: 'gravemoon', x: 225, y: 270, links: ['f-summoner', 'grave-gardener'] },
  { id: 'grave-gardener', kind: 'spirit', ref: 'grave-gardener', region: 'gravemoon', x: 120, y: 300, links: [], side: true },
  { id: 'f-summoner', kind: 'fighter', ref: 'soul-summoner', region: 'gravemoon', x: 215, y: 165, links: ['willow-whisper'] },
  { id: 'willow-whisper', kind: 'spirit', ref: 'willow-whisper', region: 'gravemoon', x: 305, y: 120, links: ['crow-court'] },
  { id: 'crow-court', kind: 'spirit', ref: 'crow-court', region: 'gravemoon', x: 400, y: 105, links: ['b-thornward'] },
  { id: 'b-thornward', kind: 'boss', ref: 'knight', region: 'gravemoon', x: 505, y: 120, links: ['first-page'], need: ['f-wake', 'f-summoner'] },
  // THE NEON DISTRICT
  { id: 'arcade-ghost', kind: 'spirit', ref: 'arcade-ghost', region: 'neon', x: 445, y: 680, links: ['last-coin', 'f-nu'], need: ['f-vitrail'] },
  { id: 'last-coin', kind: 'spirit', ref: 'last-coin', region: 'neon', x: 355, y: 735, links: ['level-zero', 'f-vanta'] },
  { id: 'f-nu', kind: 'fighter', ref: 'nu', region: 'neon', x: 520, y: 760, links: ['popup-swarm'] },
  { id: 'popup-swarm', kind: 'spirit', ref: 'popup-swarm', region: 'neon', x: 600, y: 815, links: ['f-gnash'] },
  { id: 'f-gnash', kind: 'fighter', ref: 'gnash', region: 'neon', x: 600, y: 905, links: ['static-hound', 'np-lantern'] },
  { id: 'static-hound', kind: 'spirit', ref: 'static-hound', region: 'neon', x: 500, y: 935, links: ['bass-drop', 'f-vanta'] },
  { id: 'level-zero', kind: 'spirit', ref: 'level-zero', region: 'neon', x: 245, y: 790, links: ['b-hopple'], side: true },
  { id: 'f-vanta', kind: 'fighter', ref: 'vanta', region: 'neon', x: 395, y: 865, links: ['rooftop-runner'] },
  { id: 'rooftop-runner', kind: 'spirit', ref: 'rooftop-runner', region: 'neon', x: 300, y: 930, links: ['vapor-angel'] },
  { id: 'vapor-angel', kind: 'spirit', ref: 'vapor-angel', region: 'neon', x: 185, y: 905, links: [], side: true },
  { id: 'bass-drop', kind: 'spirit', ref: 'bass-drop', region: 'neon', x: 520, y: 985, links: [], side: true },
  { id: 'b-hopple', kind: 'boss', ref: 'hopple', region: 'neon', x: 140, y: 760, links: [], side: true },
  // THE PAPER ARCHIVE
  { id: 'first-page', kind: 'spirit', ref: 'first-page', region: 'archive', x: 615, y: 150, links: ['archive-cat', 'f-kami'] },
  { id: 'archive-cat', kind: 'spirit', ref: 'archive-cat', region: 'archive', x: 680, y: 70, links: [], side: true },
  { id: 'f-kami', kind: 'fighter', ref: 'kami', region: 'archive', x: 700, y: 215, links: ['gerald', 'ink-blot'] },
  { id: 'gerald', kind: 'spirit', ref: 'gerald', region: 'archive', x: 765, y: 300, links: ['torn-sonnet'] },
  { id: 'ink-blot', kind: 'spirit', ref: 'ink-blot', region: 'archive', x: 800, y: 155, links: ['f-null'] },
  { id: 'f-null', kind: 'fighter', ref: 'null', region: 'archive', x: 890, y: 110, links: ['masked-courtier'] },
  { id: 'masked-courtier', kind: 'spirit', ref: 'masked-courtier', region: 'archive', x: 975, y: 165, links: ['paper-tiger'] },
  { id: 'torn-sonnet', kind: 'spirit', ref: 'torn-sonnet', region: 'archive', x: 865, y: 310, links: ['f-melodie'] },
  { id: 'f-melodie', kind: 'fighter', ref: 'melodie', region: 'archive', x: 960, y: 285, links: ['encore-ghost', 'paper-tiger'] },
  { id: 'encore-ghost', kind: 'spirit', ref: 'encore-ghost', region: 'archive', x: 1035, y: 345, links: [], side: true },
  { id: 'paper-tiger', kind: 'spirit', ref: 'paper-tiger', region: 'archive', x: 1050, y: 235, links: ['b-maestro'] },
  { id: 'b-maestro', kind: 'boss', ref: 'maestro', region: 'archive', x: 1140, y: 290, links: ['first-polygon'], need: ['f-kami', 'f-null', 'f-melodie'] },
  // THE BURNING WILDS
  { id: 'meadow-bees', kind: 'spirit', ref: 'meadow-bees', region: 'wilds', x: 770, y: 925, links: ['f-aero'] },
  { id: 'f-aero', kind: 'fighter', ref: 'aero', region: 'wilds', x: 845, y: 855, links: ['cinder-wren', 'koi-king'] },
  { id: 'cinder-wren', kind: 'spirit', ref: 'cinder-wren', region: 'wilds', x: 900, y: 950, links: ['f-lacy'] },
  { id: 'koi-king', kind: 'spirit', ref: 'koi-king', region: 'wilds', x: 905, y: 770, links: ['tide-mother', 'f-lacy'] },
  { id: 'tide-mother', kind: 'spirit', ref: 'tide-mother', region: 'wilds', x: 990, y: 705, links: ['sunken-bell'] },
  { id: 'sunken-bell', kind: 'spirit', ref: 'sunken-bell', region: 'wilds', x: 1075, y: 735, links: [], side: true },
  { id: 'f-lacy', kind: 'fighter', ref: 'hero-knight', region: 'wilds', x: 985, y: 880, links: ['falls-hermit'] },
  { id: 'falls-hermit', kind: 'spirit', ref: 'falls-hermit', region: 'wilds', x: 1070, y: 925, links: ['ember-stag'] },
  { id: 'ember-stag', kind: 'spirit', ref: 'ember-stag', region: 'wilds', x: 1150, y: 860, links: ['world-root', 'b-karnax'] },
  { id: 'world-root', kind: 'spirit', ref: 'world-root', region: 'wilds', x: 1170, y: 960, links: ['bc-sketch'], side: true },
  { id: 'b-karnax', kind: 'boss', ref: 'demon', region: 'wilds', x: 1225, y: 780, links: ['brass-sparrow'], need: ['f-aero', 'f-lacy'] },
  // THE OLD MACHINES
  { id: 'first-polygon', kind: 'spirit', ref: 'first-polygon', region: 'machines', x: 1190, y: 395, links: ['brick-builder'] },
  { id: 'brass-sparrow', kind: 'spirit', ref: 'brass-sparrow', region: 'machines', x: 1200, y: 640, links: ['dial-tone'] },
  { id: 'brick-builder', kind: 'spirit', ref: 'brick-builder', region: 'machines', x: 1280, y: 450, links: ['save-file', 'screensaver'] },
  { id: 'dial-tone', kind: 'spirit', ref: 'dial-tone', region: 'machines', x: 1285, y: 605, links: ['cursor', 'screensaver'] },
  { id: 'screensaver', kind: 'spirit', ref: 'screensaver', region: 'machines', x: 1370, y: 525, links: [], side: true },
  { id: 'save-file', kind: 'spirit', ref: 'save-file', region: 'machines', x: 1370, y: 405, links: ['b-polygon'] },
  { id: 'cursor', kind: 'spirit', ref: 'cursor', region: 'machines', x: 1375, y: 640, links: ['b-beige'] },
  { id: 'b-polygon', kind: 'boss', ref: 'polygon', region: 'machines', x: 1465, y: 360, links: ['orrery'] },
  { id: 'b-beige', kind: 'boss', ref: 'machine', region: 'machines', x: 1470, y: 650, links: ['orrery', 'bf-cog'] },
  // THE EDGE OF NIGHT
  { id: 'orrery', kind: 'spirit', ref: 'orrery', region: 'edge', x: 1515, y: 265, links: ['fallen-crown', 'olympian'], need: ['b-polygon', 'b-beige', 'b-maestro', 'b-karnax'] },
  { id: 'fallen-crown', kind: 'spirit', ref: 'fallen-crown', region: 'edge', x: 1410, y: 205, links: ['twin-moons', 'eclipse-choir'] },
  { id: 'olympian', kind: 'spirit', ref: 'olympian', region: 'edge', x: 1585, y: 190, links: ['eclipse-choir', 'hollow-self', 'dm-candle'] },
  { id: 'twin-moons', kind: 'spirit', ref: 'twin-moons', region: 'edge', x: 1320, y: 135, links: ['shooting-star'] },
  { id: 'shooting-star', kind: 'spirit', ref: 'shooting-star', region: 'edge', x: 1235, y: 70, links: [], side: true },
  { id: 'hollow-self', kind: 'spirit', ref: 'hollow-self', region: 'edge', x: 1595, y: 95, links: [], side: true },
  { id: 'eclipse-choir', kind: 'spirit', ref: 'eclipse-choir', region: 'edge', x: 1495, y: 125, links: ['final'] },
  // THE NIGHT PARADE: KAGARI's land, below the Neon District (anime demons)
  { id: 'np-lantern', kind: 'spirit', ref: 'np-lantern', region: 'parade', x: 560, y: 1075, links: ['np-umbrella', 'np-sawmill'], need: ['f-nu', 'f-gnash', 'f-vanta'] },
  { id: 'np-umbrella', kind: 'spirit', ref: 'np-umbrella', region: 'parade', x: 450, y: 1085, links: ['np-fox'] },
  { id: 'np-fox', kind: 'spirit', ref: 'np-fox', region: 'parade', x: 340, y: 1075, links: ['np-oni'] },
  { id: 'np-oni', kind: 'spirit', ref: 'np-oni', region: 'parade', x: 230, y: 1090, links: ['np-noface'] },
  { id: 'np-noface', kind: 'spirit', ref: 'np-noface', region: 'parade', x: 115, y: 1125, links: ['np-tengu'] },
  { id: 'np-tengu', kind: 'spirit', ref: 'np-tengu', region: 'parade', x: 150, y: 1225, links: ['np-chain'] },
  { id: 'np-chain', kind: 'spirit', ref: 'np-chain', region: 'parade', x: 270, y: 1235, links: ['np-snow', 'np-eyes'] },
  { id: 'np-snow', kind: 'spirit', ref: 'np-snow', region: 'parade', x: 385, y: 1180, links: ['np-contract'] },
  { id: 'np-eyes', kind: 'spirit', ref: 'np-eyes', region: 'parade', x: 400, y: 1270, links: ['np-contract', 'np-carver'] },
  { id: 'np-contract', kind: 'spirit', ref: 'np-contract', region: 'parade', x: 525, y: 1225, links: ['b-kagari'], need: ['np-snow', 'np-eyes'] },
  { id: 'b-kagari', kind: 'boss', ref: 'kagari', region: 'parade', x: 655, y: 1250, links: ['meadow-bees'], need: ['np-contract', 'np-fourth'] },
  // ROOFTOP ROW: the parade's second road, KAGARI's own - off THE HUNDRED EYES, along the rooftops to THE FOURTH MASK
  { id: 'np-carver', kind: 'spirit', ref: 'np-carver', region: 'parade', x: 330, y: 1360, links: ['np-billboard'] },
  { id: 'np-billboard', kind: 'spirit', ref: 'np-billboard', region: 'parade', x: 440, y: 1400, links: ['np-brick'] },
  { id: 'np-brick', kind: 'spirit', ref: 'np-brick', region: 'parade', x: 550, y: 1430, links: ['np-searchlight'] },
  { id: 'np-searchlight', kind: 'spirit', ref: 'np-searchlight', region: 'parade', x: 660, y: 1405, links: ['np-swords'] },
  { id: 'np-swords', kind: 'spirit', ref: 'np-swords', region: 'parade', x: 745, y: 1345, links: ['np-fourth'] },
  { id: 'np-fourth', kind: 'spirit', ref: 'np-fourth', region: 'parade', x: 725, y: 1260, links: ['b-kagari'] },
  // LIMIT's side road: off the head of the parade, through his three guards, to the yard where he sleeps HOLLOW
  { id: 'np-sawmill', kind: 'spirit', ref: 'np-sawmill', region: 'parade', x: 640, y: 1100, links: ['np-redline'], side: true },
  { id: 'np-redline', kind: 'spirit', ref: 'np-redline', region: 'parade', x: 620, y: 1170, links: ['np-bodyguard'], side: true },
  { id: 'np-bodyguard', kind: 'spirit', ref: 'np-bodyguard', region: 'parade', x: 545, y: 1150, links: ['f-limit'], side: true },
  { id: 'f-limit', kind: 'fighter', ref: 'limit', region: 'parade', x: 465, y: 1150, links: [], side: true },
  // THE BLANK CANVAS: SMUDGE's land, below the Burning Wilds (art)
  { id: 'bc-sketch', kind: 'spirit', ref: 'bc-sketch', region: 'canvas', x: 1230, y: 1085, links: ['bc-palette', 'bc-spill'] },
  { id: 'bc-palette', kind: 'spirit', ref: 'bc-palette', region: 'canvas', x: 1340, y: 1110, links: ['bc-stilllife'] },
  { id: 'bc-stilllife', kind: 'spirit', ref: 'bc-stilllife', region: 'canvas', x: 1450, y: 1080, links: ['bc-frame'] },
  { id: 'bc-frame', kind: 'spirit', ref: 'bc-frame', region: 'canvas', x: 1560, y: 1110, links: ['bc-portrait'] },
  { id: 'bc-portrait', kind: 'spirit', ref: 'bc-portrait', region: 'canvas', x: 1670, y: 1085, links: ['bc-selfportrait'] },
  { id: 'bc-spill', kind: 'spirit', ref: 'bc-spill', region: 'canvas', x: 1240, y: 1200, links: ['bc-ink'] },
  { id: 'bc-ink', kind: 'spirit', ref: 'bc-ink', region: 'canvas', x: 1350, y: 1235, links: ['bc-statue'] },
  { id: 'bc-statue', kind: 'spirit', ref: 'bc-statue', region: 'canvas', x: 1465, y: 1200, links: ['bc-masterpiece'] },
  { id: 'bc-masterpiece', kind: 'spirit', ref: 'bc-masterpiece', region: 'canvas', x: 1585, y: 1240, links: ['bc-selfportrait'] },
  { id: 'bc-selfportrait', kind: 'spirit', ref: 'bc-selfportrait', region: 'canvas', x: 1720, y: 1190, links: ['b-smudge'], need: ['bc-portrait', 'bc-masterpiece'] },
  { id: 'b-smudge', kind: 'boss', ref: 'smudge', region: 'canvas', x: 1835, y: 1175, links: [], need: ['bc-selfportrait'] },
  // THE BRASS FOUNDRY: THE COLOSSUS's land, past BEIGE.EXE (steampunk)
  { id: 'bf-cog', kind: 'spirit', ref: 'bf-cog', region: 'foundry', x: 1660, y: 690, links: ['bf-whistle', 'bf-canary'] },
  { id: 'bf-whistle', kind: 'spirit', ref: 'bf-whistle', region: 'foundry', x: 1700, y: 590, links: ['bf-engine'] },
  { id: 'bf-engine', kind: 'spirit', ref: 'bf-engine', region: 'foundry', x: 1780, y: 510, links: ['bf-airship'] },
  { id: 'bf-airship', kind: 'spirit', ref: 'bf-airship', region: 'foundry', x: 1700, y: 420, links: ['bf-workers'] },
  { id: 'bf-workers', kind: 'spirit', ref: 'bf-workers', region: 'foundry', x: 1790, y: 340, links: ['bf-foreman'] },
  { id: 'bf-foreman', kind: 'spirit', ref: 'bf-foreman', region: 'foundry', x: 1880, y: 280, links: ['b-colossus'] },
  { id: 'bf-canary', kind: 'spirit', ref: 'bf-canary', region: 'foundry', x: 1760, y: 770, links: ['bf-furnace'] },
  { id: 'bf-furnace', kind: 'spirit', ref: 'bf-furnace', region: 'foundry', x: 1870, y: 820, links: ['bf-golem'] },
  { id: 'bf-golem', kind: 'spirit', ref: 'bf-golem', region: 'foundry', x: 1950, y: 720, links: ['bf-twins'] },
  { id: 'bf-twins', kind: 'spirit', ref: 'bf-twins', region: 'foundry', x: 1900, y: 600, links: ['b-colossus'] },
  { id: 'b-colossus', kind: 'boss', ref: 'colossus', region: 'foundry', x: 1950, y: 420, links: [], need: ['bf-foreman', 'bf-twins'] },
  // NO MAN'S LAND (BONUS): its own gate (`warp` back to the portal by the start), then two roads to THE LAST EXIT SIGN
  { id: 'nm-gate', kind: 'portal', region: 'nomans', x: 800, y: 1180, warp: 'p-nomans', look: 'glitch', title: 'BACK TO THE SANCTUM', sub: 'THE WAY OUT', lore: 'THE TEAR YOU FELL THROUGH. IT STILL HUMS. WALK ONTO IT TO GO BACK TO THE SANCTUM.', links: ['nm-hum', 'nm-crawler'] },
  { id: 'nm-hum', kind: 'spirit', ref: 'nm-hum', region: 'nomans', x: 880, y: 1105, links: ['nm-carpet'] },
  { id: 'nm-carpet', kind: 'spirit', ref: 'nm-carpet', region: 'nomans', x: 975, y: 1090, links: ['nm-grin'] },
  { id: 'nm-grin', kind: 'spirit', ref: 'nm-grin', region: 'nomans', x: 1070, y: 1120, links: ['nm-choir'] },
  { id: 'nm-crawler', kind: 'spirit', ref: 'nm-crawler', region: 'nomans', x: 870, y: 1255, links: ['nm-static'] },
  { id: 'nm-static', kind: 'spirit', ref: 'nm-static', region: 'nomans', x: 965, y: 1270, links: ['nm-wearer'] },
  { id: 'nm-wearer', kind: 'spirit', ref: 'nm-wearer', region: 'nomans', x: 1060, y: 1240, links: ['nm-choir'] },
  { id: 'nm-choir', kind: 'spirit', ref: 'nm-choir', region: 'nomans', x: 1120, y: 1180, links: ['nm-exit'], need: ['nm-grin', 'nm-wearer'] },
  { id: 'nm-exit', kind: 'spirit', ref: 'nm-exit', region: 'nomans', x: 975, y: 1180, links: ['p-soft'] },
  // the door under THE LAST EXIT SIGN: a portal into THE SOFT HOURS
  { id: 'p-soft', kind: 'portal', region: 'nomans', x: 900, y: 1180, warp: 'sh-gate', look: 'dream', title: 'THE DOOR UNDER THE SIGN', sub: 'A PLACE BEHIND THE PLACE', lore: 'THE EXIT SIGN IS OUT. UNDER IT, A DOOR YOU ARE SURE WAS NOT THERE BEFORE, PAINTED PINK, SMELLING OF CHLORINE AND RAIN. BEHIND IT: THE SOFT HOURS. WALK ONTO IT TO GO THROUGH.', links: ['sh-gate'] },
  // VIDEO GAME LAND (BONUS): its gate (`warp` back to the portal by the start), two short roads to KING POLYGON's court
  { id: 'vg-gate', kind: 'portal', region: 'gameland', x: 690, y: 600, warp: 'p-gameland', look: 'game', title: 'BACK TO THE SANCTUM', sub: 'THE WAY OUT', lore: 'THE PORTAL YOU CAME IN BY, STILL PLAYING ITS LITTLE TUNE. WALK ONTO IT TO GO BACK TO THE SANCTUM.', links: ['vg-blocks', 'vg-pocket'] },
  { id: 'vg-blocks', kind: 'spirit', ref: 'vg-blocks', region: 'gameland', x: 760, y: 530, links: ['vg-hero'] },
  { id: 'vg-hero', kind: 'spirit', ref: 'vg-hero', region: 'gameland', x: 850, y: 490, links: ['vg-star'] },
  { id: 'vg-star', kind: 'spirit', ref: 'vg-star', region: 'gameland', x: 935, y: 505, links: ['b-vgking'] },
  { id: 'vg-pocket', kind: 'spirit', ref: 'vg-pocket', region: 'gameland', x: 780, y: 645, links: ['vg-kart'] },
  { id: 'vg-kart', kind: 'spirit', ref: 'vg-kart', region: 'gameland', x: 870, y: 620, links: ['b-vgking'] },
  { id: 'b-vgking', kind: 'boss', ref: 'polygon', region: 'gameland', x: 955, y: 585, links: [], need: ['vg-star', 'vg-kart'] },
  // THE SOFT HOURS (BONUS): its gate (`warp` back to the door under THE LAST EXIT SIGN), three spirits in a line
  { id: 'sh-gate', kind: 'portal', region: 'softhours', x: 1470, y: 860, warp: 'p-soft', look: 'dream', title: 'BACK TO NO MAN\'S LAND', sub: 'THE WAY OUT', lore: 'A DOOR IN THE MIDDLE OF THE WATER, ITS PAINT STILL WET. WALK ONTO IT TO GO BACK TO THE YELLOW ROOMS.', links: ['sh-door'] },
  { id: 'sh-door', kind: 'spirit', ref: 'sh-door', region: 'softhours', x: 1550, y: 820, links: ['sh-cloud'] },
  { id: 'sh-cloud', kind: 'spirit', ref: 'sh-cloud', region: 'softhours', x: 1625, y: 880, links: ['sh-sleeper'] },
  { id: 'sh-sleeper', kind: 'spirit', ref: 'sh-sleeper', region: 'softhours', x: 1545, y: 935, links: [] },
  // THE ROAD OF MARIGOLDS: DON ELMUENO's land, past the Edge (open once every other warden is beaten) - two roads to the ofrenda
  { id: 'dm-candle', kind: 'spirit', ref: 'dm-candle', region: 'mictlan', x: 2090, y: 170, links: ['dm-xolo', 'dm-loteria'], need: ['olympian', 'b-thornward', 'b-maestro', 'b-karnax', 'b-polygon', 'b-beige', 'b-kagari', 'b-smudge', 'b-colossus'] },
  { id: 'dm-xolo', kind: 'spirit', ref: 'dm-xolo', region: 'mictlan', x: 2185, y: 112, links: ['dm-picado'] },
  { id: 'dm-picado', kind: 'spirit', ref: 'dm-picado', region: 'mictlan', x: 2290, y: 82, links: ['dm-mariachi'] },
  { id: 'dm-mariachi', kind: 'spirit', ref: 'dm-mariachi', region: 'mictlan', x: 2395, y: 102, links: ['dm-luchador'] },
  { id: 'dm-luchador', kind: 'spirit', ref: 'dm-luchador', region: 'mictlan', x: 2495, y: 160, links: ['dm-catrina'] },
  { id: 'dm-loteria', kind: 'spirit', ref: 'dm-loteria', region: 'mictlan', x: 2135, y: 270, links: ['dm-alebrije'] },
  { id: 'dm-alebrije', kind: 'spirit', ref: 'dm-alebrije', region: 'mictlan', x: 2230, y: 320, links: ['dm-harvest'] },
  { id: 'dm-harvest', kind: 'spirit', ref: 'dm-harvest', region: 'mictlan', x: 2335, y: 292, links: ['dm-trajinera'] },
  { id: 'dm-trajinera', kind: 'spirit', ref: 'dm-trajinera', region: 'mictlan', x: 2420, y: 340, links: ['dm-catrina'] },
  { id: 'dm-catrina', kind: 'spirit', ref: 'dm-catrina', region: 'mictlan', x: 2530, y: 270, links: ['b-elmueno'], need: ['dm-luchador', 'dm-trajinera'] },
  { id: 'b-elmueno', kind: 'boss', ref: 'elmueno', region: 'mictlan', x: 2480, y: 420, links: ['sz-popup'], need: ['dm-catrina'] },
  // SECTOR ZERO: WIPERWARE's land, under the Road of Marigolds - two roads through the dead machine to THE LAST PROCESS
  { id: 'sz-popup', kind: 'spirit', ref: 'sz-popup', region: 'sector', x: 2430, y: 540, links: ['sz-ransom', 'sz-spam'] },
  { id: 'sz-ransom', kind: 'spirit', ref: 'sz-ransom', region: 'sector', x: 2525, y: 620, links: ['sz-trojan'] },
  { id: 'sz-trojan', kind: 'spirit', ref: 'sz-trojan', region: 'sector', x: 2505, y: 725, links: ['sz-pixel'] },
  { id: 'sz-pixel', kind: 'spirit', ref: 'sz-pixel', region: 'sector', x: 2535, y: 830, links: ['sz-bluescreen'] },
  { id: 'sz-bluescreen', kind: 'spirit', ref: 'sz-bluescreen', region: 'sector', x: 2450, y: 905, links: ['sz-choir'] },
  { id: 'sz-spam', kind: 'spirit', ref: 'sz-spam', region: 'sector', x: 2325, y: 610, links: ['sz-recycle'] },
  { id: 'sz-recycle', kind: 'spirit', ref: 'sz-recycle', region: 'sector', x: 2235, y: 690, links: ['sz-firewall'] },
  { id: 'sz-firewall', kind: 'spirit', ref: 'sz-firewall', region: 'sector', x: 2275, y: 795, links: ['sz-missing'] },
  { id: 'sz-missing', kind: 'spirit', ref: 'sz-missing', region: 'sector', x: 2330, y: 900, links: ['sz-choir'] },
  { id: 'sz-choir', kind: 'spirit', ref: 'sz-choir', region: 'sector', x: 2395, y: 985, links: ['b-wiperware'], need: ['sz-bluescreen', 'sz-missing'] },
  { id: 'b-wiperware', kind: 'boss', ref: 'wiperware', region: 'sector', x: 2310, y: 1075, links: [], need: ['sz-choir'] },
  { id: 'final', kind: 'final', ref: 'stareater', region: 'edge', x: 1440, y: 50, links: [], need: ['eclipse-choir', 'b-wiperware'], before: 'finale', after: 'ending' },
];
// STAR CACHES: chests on the map's side paths. Walk onto one and it opens (no fight): coins. [id, the node it hangs
// off, region, x, y, coins]
const CHESTS = [
  ['c-sanctum', 'fountain-wish', 'sanctum', 110, 640, 80], ['c-grave', 'grave-gardener', 'gravemoon', 62, 232, 120],
  ['c-moon', 'gentleman-below', 'gravemoon', 600, 335, 150], ['c-neon', 'vapor-angel', 'neon', 105, 945, 150],
  ['c-arcade', 'bass-drop', 'neon', 615, 985, 150], ['c-archive', 'encore-ghost', 'archive', 1110, 385, 200],
  ['c-wilds', 'sunken-bell', 'wilds', 1150, 690, 200], ['c-root', 'world-root', 'wilds', 1265, 985, 250],
  ['c-machine', 'screensaver', 'machines', 1445, 525, 250], ['c-edge', 'shooting-star', 'edge', 1160, 38, 300],
  ['c-rooftop', 'np-brick', 'parade', 520, 1350, 300], ['c-marigold', 'dm-harvest', 'mictlan', 2325, 400, 400], ['c-sector', 'sz-firewall', 'sector', 2165, 820, 400],
];
for (const [id, from, region, x, y, coins] of CHESTS) {
  NODES.push({ id, kind: 'chest', region, x, y, coins, links: [] });
  NODES.find((n) => n.id === from).links.push(id);
}
// THE SECRET SPIRITS' NODES: [spirit id, the node its path leads from, x, y, how it's found]. A secret node stays
// hidden (no land, no path, nothing) until `reveal` comes true: { region } = every spirit and rescue in that region
// freed, { node } = that node cleared (a STAR CACHE opened).
const SECRETS = [
  ['whole-star', 'broken-pane', 505, 562, { region: 'sanctum' }], ['thirteenth-hour', 'f-summoner', 108, 108, { region: 'gravemoon' }],
  ['other-moon', 'c-moon', 690, 385, { node: 'c-moon' }], ['game-over', 'popup-swarm', 705, 818, { region: 'neon' }],
  ['last-page', 'paper-tiger', 1215, 172, { region: 'archive' }], ['first-fire', 'f-lacy', 985, 1000, { region: 'wilds' }],
  ['world-seed', 'c-root', 1372, 958, { node: 'c-root' }], ['kill-screen', 'b-beige', 1565, 600, { region: 'machines' }],
  ['empty-throne', 'hollow-self', 1605, 22, { region: 'edge' }], ['first-star', 'c-edge', 1062, 62, { node: 'c-edge' }],
];
for (const [ref, from, x, y, reveal] of SECRETS) {
  const sp = SPIRITS.find((q) => q.id === ref);
  NODES.push({ id: 's-' + ref, kind: 'spirit', ref, region: sp.region, x, y, links: [], secret: true, reveal });
  NODES.find((n) => n.id === from).links.push('s-' + ref);
}
// each spirit's picture: its place in SPIRITS = its frame on the sheet (tools/sprites/story_spirits.py)
SPIRITS.forEach((sp, i) => { sp.art = i; });
export const ART = { key: 'story_spirits', file: 'assets/story/spirits.png', size: 96 };

const BY_ID = Object.fromEntries(NODES.map((n) => [n.id, n]));
const SP_BY_ID = Object.fromEntries(SPIRITS.map((s) => [s.id, s]));
/** A map node by id. */
export const nodeById = (id) => BY_ID[id];
/** A spirit by id. */
export const spiritById = (id) => SP_BY_ID[id];

// ------------------------------------------------------------------ the save: { started, at, cleared, spirits, freed, support, seen, done }
const KEY = 'rebirth.story';
let save = null;
/** The story save (made fresh the first time). */
export function storySave() {
  if (save) return save;
  try { save = JSON.parse(localStorage.getItem(KEY) || 'null'); } catch (e) { save = null; }
  if (!save || typeof save !== 'object') save = fresh();
  for (const k of ['cleared', 'spirits', 'freed', 'seen']) save[k] = save[k] || {};
  save.freed[STORY.start] = true;
  return save;
}
/** A new story: nothing cleared, only LUMEN. */
function fresh() { return { started: false, at: 'start', cleared: {}, spirits: {}, freed: { [STORY.start]: true }, support: null, seen: {}, done: false }; }
/** Writes the save. */
export function storeStory() { try { localStorage.setItem(KEY, JSON.stringify(storySave())); } catch (e) { /* storage unavailable */ } }
/** Starts the story over from the beginning. */
export function resetStory() { save = fresh(); storeStory(); return save; }

/** Whether a node is cleared. */
export const cleared = (id) => id === 'start' || !!storySave().cleared[id];
/** Whether every node in `need` is cleared. */
export const needsMet = (n) => (n.need || []).every(cleared);
/**
 * Where a node stands: 'cleared', 'open' (you can fight it), 'locked' (in sight, but something else must be cleared
 * first) or 'hidden' (no cleared node links to it yet).
 */
export function nodeState(id) {
  const n = BY_ID[id]; if (!n) return 'hidden';
  if (n.secret && !secretFound(n)) return 'hidden';
  if (cleared(id)) return 'cleared';
  const seen = NODES.some((m) => cleared(m.id) && m.links.includes(id));
  if (!seen) return 'hidden';
  return needsMet(n) ? 'open' : 'locked';
}
/** Has a SECRET node been found? (its `reveal`: a whole region freed, or a node cleared) */
export function secretFound(n) {
  const R = n.reveal || {};
  if (R.node) return cleared(R.node);
  if (R.region) return NODES.every((m) => m.region !== R.region || m.secret || (m.kind !== 'spirit' && m.kind !== 'fighter') || cleared(m.id));
  return true;
}
/** What it takes to find each secret, for the SPIRITS page (a hint, not the answer). */
export function secretHint(sp) {
  const n = NODES.find((m) => m.ref === sp.id && m.secret); if (!n) return '';
  return n.reveal.node ? 'SOMETHING IN ' + REGIONS[sp.region].name + ' IS KEEPING IT. OPEN WHAT THE STAR LEFT BEHIND.' : 'FREE EVERY SPIRIT AND FRIEND IN ' + REGIONS[sp.region].name + ' AND IT WILL SHOW ITSELF.';
}

/** Who's still holding a node shut, in words (for a locked node). */
export function lockReason(n) {
  const left = (n.need || []).filter((id) => !cleared(id)).map((id) => BY_ID[id]);
  const fighters = left.filter((m) => m.kind === 'fighter'), bosses = left.filter((m) => m.kind === 'boss'), other = left.filter((m) => m.kind === 'spirit');
  const parts = [];
  if (fighters.length) parts.push('FREE ' + fighters.length + ' MORE FIGHTER' + (fighters.length > 1 ? 'S' : '') + ' NEARBY');
  if (bosses.length) parts.push('DEFEAT ' + bosses.length + ' MORE WARDEN' + (bosses.length > 1 ? 'S' : ''));
  if (other.length) parts.push('FREE ' + other.map((m) => spiritById(m.ref).name).join(', '));
  return parts.join('  /  ') || 'NOT YET';
}

/** The fighters you've freed (you can fight as them), LUMEN first. */
export function freedFighters() { const s = storySave(); return Object.keys(s.freed).filter((k) => s.freed[k]); }
/** The spirits you've freed. */
export function ownedSpirits() { const s = storySave(); return SPIRITS.filter((p) => s.spirits[p.id]); }
/** The spirit you take into battles as your SUPPORT, or null. */
export function supportSpirit() { const s = storySave(); return s.support && s.spirits[s.support] ? spiritById(s.support) : null; }
/** Sets your SUPPORT spirit (null for none) - your MAIN SPIRIT on the battle-prep screen. It can't also be a primary. */
export function setSupport(id) { const s = storySave(); s.support = id; s.primaries = (s.primaries || []).filter((q) => q && q !== id); storeStory(); }
// PRIMARY SPIRITS (picked on the battle-prep screen after the main one): how many, and how much of each one's power
// they add to yours (their perk counts a tier lower - storyRules)
export const PRIMARY = { slots: 2, power: 0.4 };
/** Your PRIMARY spirits (freed ones only, never the main). */
export function primarySpirits() { const s = storySave(); return (s.primaries || []).filter((id) => id && s.spirits[id] && id !== s.support).map(spiritById).filter(Boolean).slice(0, PRIMARY.slots); }
/** Sets your PRIMARY spirits (ids; the main one and anything past the slots are dropped). */
export function setPrimaries(ids) { const s = storySave(); s.primaries = [...new Set(ids)].filter((id) => id && id !== s.support).slice(0, PRIMARY.slots); storeStory(); }
/** The perks you take into a battle: your main spirit's at its tier, each primary's a tier lower. [{ perk, tier }] */
export function battlePerks() { const m = supportSpirit(); return [...(m ? [{ perk: m.perk, tier: m.tier }] : []), ...primarySpirits().map((p) => ({ perk: p.perk, tier: Math.max(1, p.tier - 1) }))]; }
/** Your power in a battle: your MAIN spirit's (or the base), plus part of each PRIMARY spirit's. */
export function yourPower() { const sp = supportSpirit(); return (sp ? sp.power : STORY.basePower) + Math.round(primarySpirits().reduce((a, p) => a + p.power * PRIMARY.power, 0)); }
/** Whether a cutscene has been seen; marks it seen. */
export function seeCut(id) { const s = storySave(); const was = !!s.seen[id]; s.seen[id] = true; storeStory(); return was; }
/** How far through you are: spirits, fighters, bosses, and the whole as a percent. */
export function storyProgress() {
  const s = storySave(), spirits = Object.keys(s.spirits).length, fighters = freedFighters().length - 1;
  const bosses = NODES.filter((n) => (n.kind === 'boss' || n.kind === 'final') && s.cleared[n.id]).length, counted = NODES.filter((n) => n.kind !== 'start' && n.kind !== 'chest' && n.kind !== 'portal');
  const chests = NODES.filter((n) => n.kind === 'chest' && s.cleared[n.id]).length, secrets = SPIRITS.filter((p) => p.secret && s.spirits[p.id]).length;
  return { spirits, fighters, bosses, bossesAll: NODES.filter((n) => n.kind === 'boss' || n.kind === 'final').length, chests, chestsAll: CHESTS.length, secrets, secretsAll: SECRETS.length, pct: Math.round(100 * counted.filter((n) => s.cleared[n.id]).length / counted.length) };
}

/**
 * A node was won: clears it, frees what it held (a spirit joins your collection, a fighter joins you, the end is the
 * end), pays its coins. Returns what happened, for the map's banner: { kind, spirit?, fighter?, coins, first }.
 */
export function winNode(id) {
  const s = storySave(), n = BY_ID[id], first = !s.cleared[id];
  s.cleared[id] = true; s.at = id;
  let coins = 0;
  const out = { kind: n.kind, first };
  if (n.kind === 'spirit') { const sp = spiritById(n.ref); s.spirits[sp.id] = true; coins = first ? TIERS[sp.tier - 1].coins : 0; out.spirit = sp; }
  if (n.kind === 'fighter') { s.freed[n.ref] = true; coins = first ? STORY.rescueCoins : 0; out.fighter = n.ref; }
  if (n.kind === 'boss') coins = first ? STORY.bossCoins : 0;
  if (n.kind === 'final') { coins = first ? STORY.endCoins : 0; s.done = true; }
  if (n.kind === 'chest') coins = first ? n.coins : 0;
  if (coins) addCoins(coins);
  out.coins = coins; storeStory();
  return out;
}

/** A costume of a fighter, by its name (the first costume if there's none by that name). */
export function skinIndex(id, name) { const i = skinsFor(id).findIndex((k) => k.name === name); return i < 0 ? 0 : i; }

// how the rules read on the battle panel and the match's banner
const RULE_TEXT = {
  giant: 'THE ENEMY IS GIANT', tiny: 'THE ENEMY IS TINY', metal: 'THE ENEMY IS METAL', invisible: 'THE ENEMY IS INVISIBLE',
  heal: 'THE ENEMY HEALS OVER TIME', poison: 'THE FLOOR IS POISON', fog: 'A THICK DARKNESS', wind: 'A GALE BLOWS ACROSS THE STAGE',
  rage: 'THE ENEMY GROWS STRONGER AS IT IS HURT', ignite: 'THE ENEMY STARTS AS THE DEMON', limitFull: 'THE ENEMY\'S LIMIT IS CHARGED', items: 'ITEMS FALL FROM THE SKY',
};
/** A battle's rules as lines of text (for the panel and the banner). */
export function ruleLines(R, foes = 1) {
  const out = [];
  if (foes > 1) out.push(foes + ' ENEMIES AT ONCE');
  for (const [k, t] of Object.entries(RULE_TEXT)) if (R[k]) out.push(t);
  if (R.atk && R.atk > 1) out.push('THE ENEMY HITS HARDER');
  if (R.def && R.def < 1) out.push('THE ENEMY IS TOUGHER');
  if (R.speed && R.speed > 1) out.push('THE ENEMY IS FAST');
  if (R.speed && R.speed < 1) out.push('THE ENEMY IS SLOW');
  if (R.jump && R.jump > 1) out.push('THE ENEMY JUMPS HIGH');
  if (R.gravity && R.gravity < 1) out.push('LOW GRAVITY');
  if (R.gravity && R.gravity > 1) out.push('HEAVY GRAVITY');
  if (R.start) out.push('YOU START AT ' + R.start + '%');
  if (R.stamina) out.push('STAMINA BATTLE - ' + R.stamina + ' HP');
  if (R.pulse) out.push('THE LIGHTS GO OUT ON THE BELL');
  if (R.survive) out.push('SURVIVE FOR ' + R.survive + ' SECONDS');
  if (R.foeStocks > 1) out.push('THE ENEMY HAS ' + R.foeStocks + ' LIVES');
  if (R.ally) out.push('AN ALLY FIGHTS BESIDE YOU');
  return out.length ? out : ['NO TRICKS. JUST A FIGHT.'];
}

/**
 * The match MatchScene plays for a node (`data.story`, or `data.boss` for a warden / the end): fighters, costumes,
 * CPU levels, stage, mode and the rules. `pick` = { fighter, skin } you fight as; `base` = the player's settings (pad,
 * CRT).
 */
export function nodeMatch(n, pick, base) {
  const common = { minutes: 0, crt: base.crt, track: 'auto', p1Pad: base.p1Pad, extraPads: [], from: 'Story' };
  if (n.kind === 'boss' || n.kind === 'final') {
    return { boss: { id: n.ref, tier: 0, story: n.id, from: 'Story', setup: { ...common, mode: 'stock', stocks: n.kind === 'final' ? 3 : 2, hp: 150, items: false, hazards: true, stage: bossById(n.ref).stage, picks: [pick.fighter], skins: [pick.skin], cpuCount: 0, difficulty: 1, cpuLevels: [] } } };
  }
  const sp = n.kind === 'spirit' ? spiritById(n.ref) : null, R = sp ? sp.rules : { hollow: true, foeStocks: 2 };
  const foes = sp ? sp.foes.map(([id, costume]) => (id === '$you' ? [pick.fighter, null] : [id, costume])) : [[n.ref, null]];
  const lvl = sp ? TIERS[sp.tier - 1].cpu : RESCUES[n.ref].cpu;
  const ally = R.ally ? [R.ally] : [];
  const picks = [pick.fighter, ...foes.map((f) => f[0]), ...ally];
  const skins = [pick.skin, ...foes.map(([id, costume]) => (costume ? skinIndex(id, costume) : id === pick.fighter ? (pick.skin ? 0 : 1) : 0)), ...ally.map(() => 0)];
  const setup = { ...common, mode: R.stamina ? 'stamina' : 'stock', stocks: STORY.yourStocks, hp: R.stamina || 150, items: !!R.items, hazards: R.hazards !== false,
    stage: sp ? sp.stage : RESCUES[n.ref].stage, picks, skins, cpuCount: picks.length - 1, difficulty: lvl, cpuLevels: [lvl, ...picks.slice(1).map(() => lvl)], allies: ally.length };
  const sup = supportSpirit(), tier = sp ? sp.tier : 2;
  const foeStocks = R.foeStocks || (sp ? TIERS[sp.tier - 1].stocks : 2);
  return { story: { node: n.id, setup, rules: { ...R, foeStocks, hollow: !sp || R.hollow, ...(sp && sp.foes[0][0] === '$you' ? { hollow: true } : {}) },
    title: sp ? sp.name : 'HOLLOW ' + n.ref.toUpperCase().replace('-', ' '), label: sp ? sp.name.replace(/^THE /, '').split(' ').slice(0, 2).join(' ') : 'HOLLOW',
    ruleText: sp ? (sp.secret ? ['A SECRET SPIRIT'] : []).concat(ruleLines(R, sp.foes.length)) : ['FREE THEM FROM THE HOLLOW'], color: sp ? TIERS[tier - 1].color : 0xb48aff, rescue: !sp,
    tint: sp && sp.tint, power: sp ? sp.power : 2500 + lvl * 1500, yourPower: yourPower(), perk: sup ? sup.perk : null, perkTier: sup ? sup.tier : 1, perks: battlePerks() } };
}

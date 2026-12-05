// THE SHOP (Trinkets > SHOP, ShopScene.js): what's for sale.
// Each tab is a shelf; each item on it:
//   { name: 'ITEM NAME', price: 100, info: 'A LINE OR TWO\nABOUT IT.', color: 0xffd23a }
// (color: the tint of its placeholder icon until it has art). Empty shelf slots show COMING SOON.

// what the money is called, and its colour
export const CURRENCY = { name: 'COINS', color: 0xf3c358 };

// the shelves, left to right. Every item has an id (what's saved when you buy it) and a kind:
//   costume  a costume locked until bought (the skin in skins.js has `shop: <id>`) - pick it on the select screen
//   fx       a stage effect (matchExtras.js): switch one on and it plays over every stage
//   music    a battle track (tools/audio/shop_music.py -> bgm_shop_<id minus 'mus-'>): switch one on and it replaces
//            the stage music. Picking it in the shop plays a preview.
//   extra    a match extra (matchExtras.js): switch on as many as you like
//   unlock   unlocks something for good (ext-fragment -> FRACTURED, ext-crown -> MASKED THRONE: stages.js `shop:`); `img` = its card
//            picture, `stage` = the stage's name (for the shopkeeper's message)
// hidden: <tag> = not on the shelf (or in gacha machines) unless the tag is revealed (progress.js reveal) or you own it: 'noli' =
// while the shopkeeper is NOLI (until you leave the shop), after the shopkeeper's code NOLI; 'riphood' = after the code
// RIPHOOD (the WW2 shop: OLIVE DRAB, THE FRONT, the RIPHOOD tracks, NEWSREEL and the SUPPLY DROP machine, which only
// gives those); 'papers' = after the code PAPERSPLEASE (the PEOPLE'S STORE: RED ARMY, VODKA and the three MATRYOSHKA
// machines); 'doll' = never on sale - only found inside the MATRYOSHKA dolls (a drawn costume for each country the
// shopkeeper's souvenirs come from, the RED SQUARE / TAIGA / WHITE NIGHTS themes, four tracks, USHANKAS, FIREBIRD TRAILS
// and the DANCING BEAR). Hidden items don't count
// towards the COLLECTOR / COMPLETIONIST achievements.
// Prices: a match earns about 25-85 coins (progress.js COIN_RATES), so a cheap item is a few matches away and the
// whole shop takes a few hundred.
export const SHOP = [
  { name: 'COSTUMES', items: [
    // MYTHIC: the top tier - a mythical creature each, with its own aura, arrival and hit effects (skins.js, fighterCostumeFx.js)
    { id: 'cos-phoenix', kind: 'costume', rarity: 'mythic', fighter: 'lumen', skin: 'PHOENIX', name: 'PHOENIX', price: 3000, info: 'LUMEN. MYTHIC. THE FIREBIRD REBORN: A ROBE OF FLAME, A CREST OF BURNING PLUMES, WINGS OF FIRE THAT BEAT BEHIND HER. SHE RISES FROM HER OWN ASHES EVERY TIME SHE COMES BACK.' },
    { id: 'cos-kitsune', kind: 'costume', rarity: 'mythic', fighter: 'kami', skin: 'KITSUNE', name: 'KITSUNE', price: 3000, info: 'KAMI. MYTHIC. A FOX SPIRIT FOLDED FROM SHRINE PAPER: A FOX MASK AND EARS, NINE PAPER TAILS FANNING BEHIND HIM, THREE FOXFIRES CIRCLING. HITS BURST INTO BLUE FOXFIRE.' },
    { id: 'cos-wyrm', kind: 'costume', rarity: 'mythic', fighter: 'vitrail', skin: 'JADE WYRM', name: 'JADE WYRM', price: 3000, info: 'VITRAIL. MYTHIC. THE DRAGON FROM THE WINDOW: JADE GLASS SCALES, GOLD HORNS, AND A GLASS DRAGON THAT COILS ROUND HIM GUARDING ITS PEARL. HITS SCATTER JADE.' },
    {id:'cos-judgment',kind:'costume',rarity:'miracle',fighter:'soul-summoner',skin:'JUDGMENT',name:'JUDGMENT',price:2000,info:'SOUL SUMMONER. A SANS-INSPIRED COSTUME: CYAN EYE, PINK SLIPPERS, SKULL CANNONS, BONES AND A RED SOUL. INCLUDES ITS CUSTOM ENTRANCE AND VICTORY SCENE.'},
    { id: 'cos-prism', kind: 'costume', rarity: 'miracle', fighter: 'hero-knight', skin: 'PRISM REGENT', name: 'PRISM REGENT', price: 2000, info: 'LACY. FACETED CRYSTAL ARMOUR, A PRISMATIC BLADE, A GLASS DIADEM AND ORBITING SHARDS. HER GUARD REFRACTS INTO THREE COLOURS.' },
    { id: 'cos-choir', kind: 'costume', rarity: 'miracle', fighter: 'mr-wake', skin: 'ABYSSAL CHOIR', name: 'ABYSSAL CHOIR', price: 2000, info: 'MR WAKE. A DROWNED CATHEDRAL: BRONZE RELIQUARY MASK, LANTERN STAFF, EMBROIDERED ROBES AND DRIFTING BELLS THAT SEND OUT RINGS OF LIGHT.' },
    { id: 'cos-storm', kind: 'costume', rarity: 'miracle', fighter: 'soul-summoner', skin: 'STORMCALLER', name: 'STORMCALLER', price: 2000, info: 'SOUL SUMMONER. STEEL ARMOUR VEINED WITH LIGHTNING, A CROWN OF BOLTS AND A THUNDERCLOUD CAPE. A STORM FOLLOWS HIM. INCLUDES ITS OWN ENTRANCE AND VICTORY SCENE.' },
    { id: 'cos-pharaoh', kind: 'costume', rarity: 'miracle', fighter: 'mr-wake', skin: 'SUN PHARAOH', name: 'SUN PHARAOH', price: 2000, info: 'MR WAKE. A LAPIS-AND-GOLD HEADDRESS, A COBRA CROWN AND THE SUN ITSELF ON HIS STAFF. SAND AND ANKHS CIRCLE HIM. INCLUDES ITS OWN ENTRANCE AND VICTORY SCENE.' },
    { id: 'cos-starfarer', kind: 'costume', rarity: 'miracle', fighter: 'aero', skin: 'SPACEWALK', name: 'SPACEWALK', price: 2000, info: 'AERO. A SPACESUIT, A JETPACK AND A DOME FULL OF DEEP SPACE - THE FISH HAS ITS OWN HELMET. A TINY MOON ORBITS HIM. INCLUDES ITS OWN ENTRANCE AND VICTORY SCENE.' },
    { id: 'cos-orrery', kind: 'costume', rarity: 'miracle', fighter: 'soul-summoner', skin: 'ORRERY', name: 'ORRERY', price: 2000, info: 'SOUL SUMMONER. A WALKING CLOCKWORK OBSERVATORY: BRASS ASTROLABES, A STAINED-GLASS CLOAK, A CLOCK IN HIS CHEST AND ORBITING TIMEPIECES.' },
    { id: 'cos-eclipse', kind: 'costume', rarity: 'legendary', fighter: 'soul-summoner', skin: 'ECLIPSE', name: 'ECLIPSE', price: 1500, info: 'SOUL SUMMONER. ARMOUR BLACK AS A DEAD SUN, A FLAME LIKE ITS CORONA. HITS THROW STARS.' },
    { id: 'cos-aurora', kind: 'costume', rarity: 'epic', fighter: 'soul-summoner', skin: 'AURORA', name: 'AURORA', price: 1100, info: 'SOUL SUMMONER. NORTHERN LIGHTS: A TEAL CAPE AND A MAGENTA FLAME, WISPS ORBITING HIM.' },
    { id: 'cos-vampire', kind: 'costume', rarity: 'epic', fighter: 'mr-wake', skin: 'VAMPIRE', name: 'VAMPIRE', price: 1300, info: 'MR WAKE. A MIDNIGHT COUNT IN BLACK AND CRIMSON. HIS HITS SCATTER BATS.' },
    { id: 'cos-sakura', kind: 'costume', rarity: 'epic', fighter: 'mr-wake', skin: 'SAKURA', name: 'SAKURA', price: 1000, info: 'MR WAKE. CHERRY-BLOSSOM ROBES. PETALS FALL WHEREVER HE HITS.' },
    { id: 'cos-obsidian', kind: 'costume', rarity: 'legendary', fighter: 'hero-knight', skin: 'OBSIDIAN', name: 'OBSIDIAN', price: 1300, info: 'LACY. VOLCANIC GLASS ARMOUR WITH LAVA IN THE CRACKS. HITS BURST INTO FLAME.' },
    { id: 'cos-cyber', kind: 'costume', rarity: 'legendary', fighter: 'hero-knight', skin: 'CYBERBLADE', name: 'CYBERBLADE', price: 1400, info: 'LACY. CHROME AND NEON. HER HITS GLITCH INTO PIXELS.' },
    { id: 'cos-celestial', kind: 'costume', rarity: 'legendary', fighter: 'soul-summoner', skin: 'CELESTIAL', name: 'CELESTIAL', price: 1600, info: 'SOUL SUMMONER. A CAPE FULL OF STARS, SILVER ARMOUR, A CRESCENT MOON RISING BEHIND HIS CROWN. TWO LITTLE MOONS ORBIT HIM.' },
    { id: 'cos-plague', kind: 'costume', rarity: 'legendary', fighter: 'mr-wake', skin: 'PLAGUE DOCTOR', name: 'PLAGUE DOCTOR', price: 1400, info: 'MR WAKE. IVORY RESPIRATOR, JADE GOGGLES, BRASS-TRIMMED QUARANTINE COAT AND A CAGED SOUL LANTERN. LUMINOUS MOTHS ORBIT THROUGH DRIFTING MIASMA.' },
    { id: 'cos-verdant', kind: 'costume', rarity: 'epic', fighter: 'hero-knight', skin: 'WILDWOOD', name: 'WILDWOOD', price: 1300, info: 'LACY. ARMOUR OF LIVING BARK AND MOSS, LEAVES GROWING FROM HER HELMET, A BLADE OF GLOWING GREEN WOOD.' },
    { id: 'cos-frost', kind: 'costume', rarity: 'legendary', fighter: 'nu', skin: 'FROSTED TIPS', name: 'FROSTED TIPS', price: 1500, info: 'NU. STRAIGHT OUT OF 2001: FROSTED SPIKES, A WRAPAROUND ICE-BLUE VISOR, A CHROME PUFFER JACKET, BAGGY JEANS AND CHUNKY SNEAKERS.' },
    { id: 'cos-holo', kind: 'costume', rarity: 'legendary', fighter: 'aero', skin: 'HOLO 2K', name: 'HOLO 2K', price: 1500, info: 'AERO. A SEE-THROUGH BLUE PLASTIC DOME, A HOLOGRAPHIC SUIT, A FUZZY PINK BOA WITH BUTTERFLY CLIPS AND PLATFORM SNEAKERS. THE GOLDFISH GOT A STAR STICKER.' },
    { id: 'cos-glam', kind: 'costume', rarity: 'rare', fighter: 'nu', skin: 'GLAM', name: 'GLAM', price: 1000, info: 'NU. PLATINUM HAIR DIPPED IN PINK, A LIGHTNING BOLT, A GLITTERING GOLD JACKET. EVERY NOTE A STAR.' },
    { id: 'cos-midnight', kind: 'costume', rarity: 'rare', fighter: 'aero', skin: 'MIDNIGHT', name: 'MIDNIGHT', price: 1000, info: 'AERO. HIS DOME HOLDS THE NIGHT SKY AND A CRESCENT MOON. THE GOLDFISH WEARS A NIGHTCAP.' },
    { id: 'cos-vapor', kind: 'costume', rarity: 'common', fighter: 'nu', skin: 'VAPORWAVE', name: 'VAPORWAVE', price: 900, info: 'NU. PASTEL PINK AND TEAL, STRAIGHT OFF A 90S MALL.' },
    { id: 'cos-olive', kind: 'costume', rarity: 'epic', hidden: 'riphood', fighter: 'soul-summoner', skin: 'OLIVE DRAB', name: 'OLIVE DRAB', price: 1200, info: 'SOUL SUMMONER. A STEEL HELMET, OLIVE ARMOUR, A KHAKI GREATCOAT, A FLARE FOR A FLAME.' },
    { id: 'cos-redarmy', kind: 'costume', rarity: 'legendary', hidden: 'papers', fighter: 'last-seen', skin: 'RED ARMY', name: 'RED ARMY', price: 1941, info: 'ROSEMARY (TEST FIGHTER). A SOVIET SOLDIER OF 1942 - AND WHEN SHE TURNS, A TANK, WITH ITS OWN MOVES.' },
    // found in the MATRYOSHKA dolls only: a costume for each country the shopkeeper's souvenirs come from
    { id: 'cos-tricolore', kind: 'costume', rarity: 'rare', hidden: 'doll', fighter: 'soul-summoner', skin: 'TRICOLORE', name: 'TRICOLORE', price: 900, info: 'SOUL SUMMONER. A BLACK BICORNE WITH A TRICOLOUR COCKADE, A CAPE IN BLUE, WHITE AND RED, A WHITE SASH, A RED FLAME.' },
    { id: 'cos-teatime', kind: 'costume', rarity: 'epic', hidden: 'doll', fighter: 'mr-wake', skin: 'TEATIME', name: 'TEATIME', price: 900, info: 'MR WAKE. A RED TARTAN CLOAK, A MONOCLE, AND A PORCELAIN TEAPOT ON HIS STAFF, STILL STEAMING. HE ALWAYS STOPS AT FOUR.' },
    { id: 'cos-liberty', kind: 'costume', rarity: 'epic', hidden: 'doll', fighter: 'hero-knight', skin: 'LIBERTY', name: 'LIBERTY', price: 900, info: 'LACY. NAVY ARMOUR SCATTERED WITH STARS, A STRIPED SCARF, A CROWN OF GOLD RAYS AND A GOLDEN BLADE.' },
    { id: 'cos-luckyred', kind: 'costume', rarity: 'rare', hidden: 'doll', fighter: 'nu', skin: 'LUCKY RED', name: 'LUCKY RED', price: 900, info: 'NU. A RED SILK JACKET WITH GOLD CLOUDS AND KNOTTED BUTTONS, A RED RIBBON, GOLD SHADES. HITS BURST LIKE FIRECRACKERS.' },
    { id: 'cos-amber', kind: 'costume', rarity: 'epic', hidden: 'doll', fighter: 'aero', skin: 'AMBER', name: 'AMBER', price: 900, info: 'AERO. A DOME OF BALTIC AMBER WITH BUBBLES AND A FOSSIL LEAF TRAPPED INSIDE, AN IVORY SUIT, A FOLK-ART SCARF.' },
    { id: 'cos-sunset', kind: 'costume', rarity: 'common', fighter: 'aero', skin: 'SUNSET', name: 'SUNSET', price: 900, info: 'AERO. GLASS GONE ORANGE AND MAGENTA. GOLDEN BUBBLES.' },
  ] },
  { name: 'STAGES', items: [
    { id: 'fx-night', kind: 'fx', name: 'NIGHTFALL', price: 500, info: 'RE-THEMES ANY STAGE: A MOONLIT TOWN ON THE HILLS, STARS, AND LAMP POSTS ON THE STAGE.', color: 0x1a2a6a },
    { id: 'fx-storm', kind: 'fx', name: 'THUNDERSTORM', price: 750, info: 'RE-THEMES ANY STAGE: BLACK CLOUDS, A LIGHTHOUSE ON THE CLIFFS, POURING RAIN, LIGHTNING, PUDDLES.', color: 0x3a4a6a },
    { id: 'fx-snow', kind: 'fx', name: 'BLIZZARD', price: 600, info: 'RE-THEMES ANY STAGE: SNOWY PEAKS AND PINES, SNOW PILED ON EVERY PLATFORM, ICICLES, A BLIZZARD.', color: 0xd8e8ff },
    { id: 'fx-sakura', kind: 'fx', name: 'CHERRY BLOSSOM', price: 600, info: 'RE-THEMES ANY STAGE: A PINK EVENING, A PAGODA, CHERRY TREES ON THE STAGE, PETALS EVERYWHERE.', color: 0xffb8d0 },
    { id: 'fx-fireflies', kind: 'fx', name: 'FIREFLIES', price: 550, info: 'RE-THEMES ANY STAGE: A VIOLET DUSK FOREST, GLOWING MUSHROOMS, PAPER LANTERNS, FIREFLIES.', color: 0xd8ff6a },
    { id: 'fx-bloodmoon', kind: 'fx', name: 'BLOOD MOON', price: 800, info: 'RE-THEMES ANY STAGE: A GRAVEYARD UNDER A HUGE RED MOON - GRAVESTONES, A DEAD TREE, CANDLES.', color: 0xc81a1a },
    { id: 'fx-sand', kind: 'fx', name: 'SANDSTORM', price: 500, info: 'RE-THEMES ANY STAGE: DUNES AND PYRAMIDS, SAND DRIFTS, CACTI, AND DUST STREAMING PAST.', color: 0xc89a5a },
    { id: 'fx-neon', kind: 'fx', name: 'NEON CITY', price: 850, info: 'RE-THEMES ANY STAGE: A SYNTHWAVE NIGHT - STRIPED SUN, WIREFRAME GRID, NEON TUBES AND SIGNS, NEON RAIN.', color: 0xff3ad8 },
    { id: 'fx-candy', kind: 'fx', name: 'CANDY LAND', price: 650, info: 'RE-THEMES ANY STAGE: GUMDROP HILLS, A CANDY CASTLE, FROSTED PLATFORMS, CANDY CANES, LOLLIPOPS, SPRINKLES.', color: 0xff9ac8 },
    { id: 'fx-sunken', kind: 'fx', name: 'SUNKEN RUINS', price: 800, info: 'RE-THEMES ANY STAGE: THE SEA FLOOR - LIGHT SHAFTS, A DROWNED COLONNADE, KELP, CORAL, BUBBLES.', color: 0x2a7ab0 },
    { id: 'fx-harvest', kind: 'fx', name: 'HARVEST MOON', price: 600, info: 'RE-THEMES ANY STAGE: AN AUTUMN EVENING - RED AND GOLD WOODS, PUMPKINS, HAY BALES, A SCARECROW, FALLING LEAVES.', color: 0xe8822a },
    { id: 'fx-front', kind: 'fx', hidden: 'riphood', name: 'THE FRONT', price: 900, info: 'RE-THEMES ANY STAGE: A RUINED TOWN AT DUSK, SEARCHLIGHTS, SANDBAGS, BARBED WIRE, CRATES. ASH FALLS.', color: 0x806a44 },
    { id: 'fx-redsquare', kind: 'fx', hidden: 'doll', name: 'RED SQUARE', price: 900, info: 'RE-THEMES ANY STAGE: A WINTER NIGHT UNDER ONION DOMES AND A RED BRICK WALL, A CLOCK TOWER WITH A RED STAR, BANNERS ON THE PLATFORMS. (FOUND IN THE DOLLS)', color: 0xc8201e },
    { id: 'fx-taiga', kind: 'fx', hidden: 'doll', name: 'TAIGA', price: 800, info: 'RE-THEMES ANY STAGE: A WINTER FOREST OF BIRCHES AND FIRS, A LOG CABIN WITH A LIT WINDOW, A CHAPEL ON THE HILL. (FOUND IN THE DOLLS)', color: 0x2e4a3e },
    { id: 'fx-whitenights', kind: 'fx', hidden: 'doll', name: 'WHITE NIGHTS', price: 800, info: 'RE-THEMES ANY STAGE: A SUMMER NIGHT THAT NEVER GETS DARK - A PINK SKY, A CANAL, PALACE FRONTS AND A GOLD SPIRE. (FOUND IN THE DOLLS)', color: 0xe8b0c8 },
    { id: 'fx-aurora', kind: 'fx', name: 'AURORA', price: 900, info: 'RE-THEMES ANY STAGE: A POLAR NIGHT, ICY MOUNTAINS, ICE CRYSTALS AND RIBBONS OF LIGHT.', color: 0x3affa8 },
  ] },
  { name: 'MUSIC', items: [
    { id: 'mus-neon', kind: 'music', name: 'NEON DRIVE', price: 400, info: 'SYNTHWAVE. PULSING BASS, BIG DRUMS, A NIGHT DRIVE.', color: 0xff4fd8 },
    { id: 'mus-lofi', kind: 'music', name: 'LOFI DOJO', price: 350, info: 'LO-FI BEATS AND A KOTO. TRAIN TO RELAX TO.', color: 0xc8a8ff },
    { id: 'mus-chip', kind: 'music', name: '8-BIT RUSH', price: 300, info: 'A FAST CHIPTUNE STRAIGHT OUT OF A CARTRIDGE.', color: 0x5aff8a },
    { id: 'mus-organ', kind: 'music', name: 'GRAVEYARD SHIFT', price: 350, info: 'A SPOOKY WALTZ ON A PIPE ORGAN. BELLS TOLL.', color: 0x8a6aff },
    { id: 'mus-surf', kind: 'music', name: "SURF'S UP", price: 300, info: 'SURF ROCK. TREMOLO GUITAR AND A DRIVING BEAT.', color: 0x4ac8ff },
    { id: 'mus-jazz', kind: 'music', name: 'BLUE HOUR', price: 400, info: 'A JAZZ TRIO AND A SAXOPHONE, LATE AT NIGHT.', color: 0x3a6ad8 },
    { id: 'mus-taiko', kind: 'music', name: 'TAIKO THUNDER', price: 450, info: 'WAR DRUMS, A SHAKUHACHI AND A KOTO.', color: 0xe8202a },
    { id: 'mus-dream', kind: 'music', name: 'STARLIGHT', price: 300, info: 'A MUSIC BOX UNDER THE STARS. GENTLE.', color: 0xffe08a },
    { id: 'mus-boss', kind: 'music', name: 'FINAL BOSS', price: 500, info: 'CHUGGING GUITARS, DOUBLE KICKS, A SCREAMING LEAD AND A CHURCH ORGAN. FOR THE LAST STOCK.', color: 0xd8202a },
    { id: 'mus-rain', kind: 'music', name: 'RAINY WINDOW', price: 350, info: 'SOFT PIANO AND BRUSHES WHILE RAIN TAPS THE GLASS. THUNDER, FAR OFF.', color: 0x6a8ab8 },
    { id: 'mus-sugar', kind: 'music', name: 'SUGAR RUSH', price: 400, info: 'BUBBLEGUM POP: BOUNCY PLUCKS, CLAPS AND A HOOK YOU CAN\'T SHAKE.', color: 0xff8ad8 },
    { id: 'mus-disco', kind: 'music', name: 'MIRRORBALL', price: 450, info: 'DISCO. FOUR ON THE FLOOR, A RESTLESS BASS, STRING STABS. DANCE BETWEEN STOCKS.', color: 0xc8a8ff },
    { id: 'mus-showtime', kind: 'music', name: 'SHOWSTOPPER', price: 450, info: 'BIG-BAND SWING: A HORN SECTION, A MUTED TRUMPET AND A WALKING BASS. PURE SHOWTIME.', color: 0xffc83a },
    { id: 'mus-noli', kind: 'music', hidden: 'noli', name: 'THE MASKED KING', price: 1000, info: 'MASON\'S PIXELATED AUDIO 14 - THE MASKED THRONE\'S OWN THEME. ONLY FOR THOSE WHO KNOW HIS NAME.', color: 0x8a3ad8 },
    { id: 'mus-riphood', kind: 'music', hidden: 'riphood', name: 'RIPHOOD', price: 1000, info: 'MASON\'S PIXELATED AUDIO 15 - THE SONG THAT PLAYS WHEN YOU TYPE RIPHOOD.', color: 0x8a9a4a },
    { id: 'mus-riphood2', kind: 'music', hidden: 'riphood', name: 'RIPHOOD II', price: 500, info: 'MASON\'S PIXELATED AUDIO 16 - THE SECOND SONG FROM THE SUPPLY DEPOT.', color: 0x6a7a3a },
    { id: 'mus-soviet', kind: 'music', hidden: 'doll', name: "THE PEOPLE'S ANTHEM", price: 1000, info: 'MASON\'S PIXELATED AUDIO 17 - THE ANTHEM THE RADIO BLASTS IN THE PEOPLE\'S STORE. (FOUND IN THE DOLLS)', color: 0xd8201e },
    { id: 'mus-korobeiniki', kind: 'music', hidden: 'doll', name: 'KOROBEINIKI', price: 500, info: 'THE OLD RUSSIAN PEDDLERS\' SONG ON BALALAIKA AND ACCORDION - IT GETS FASTER EVERY TIME (IT DOESN\'T). (FOUND IN THE DOLLS)', color: 0xffc83a },
    { id: 'mus-balalaika', kind: 'music', hidden: 'doll', name: 'BALALAIKA', price: 500, info: 'A STOMPING DANCE: TREMOLO BALALAIKA, ACCORDION, CLAPS. HEY! (FOUND IN THE DOLLS)', color: 0xe8702a },
    { id: 'mus-troika', kind: 'music', hidden: 'doll', name: 'TROIKA', price: 500, info: 'A SLEIGH RIDE AT A GALLOP: JINGLING BELLS, BALALAIKA AND ACCORDION. (FOUND IN THE DOLLS)', color: 0x6ad0ff },
    { id: 'mus-mason', kind: 'music', name: "THE ARTIST'S CUT", price: 800, info: 'LIVE ON FOREVER DAFT PUNK...', color: 0xf3c358, rgb: true },   // rgb: its record glows through the rainbow (ShopScene vinyl)
  ] },
  { name: 'EXTRAS', items: [
    { id: 'ext-numbers', kind: 'extra', name: 'DAMAGE NUMBERS', price: 400, info: 'EVERY HIT POPS UP ITS DAMAGE. BIG ONES IN RED.', color: 0xffb84a },
    { id: 'ext-confetti', kind: 'extra', name: 'CONFETTI KOS', price: 500, info: 'EVERY KO BURSTS INTO CONFETTI.', color: 0xff6ad8 },
    { id: 'ext-finalcam', kind: 'extra', name: 'FINAL KO CAM', price: 900, info: 'THE MATCH-WINNING KO PLAYS IN SLOW MOTION.', color: 0xffffff },
    { id: 'ext-hats', kind: 'extra', name: 'PARTY HATS', price: 600, info: 'EVERY FIGHTER WEARS A PARTY HAT. EVERY MATCH IS A PARTY.', color: 0x5ad0ff },
    { id: 'ext-moon', kind: 'extra', name: 'MOON GRAVITY', price: 1200, info: 'LOW GRAVITY: FLOATY JUMPS, SLOW FALLS. CHANGES HOW MATCHES PLAY!', color: 0xd8d8e8 },
    { id: 'ext-airhorn', kind: 'extra', name: 'AIRHORN KOS', price: 450, info: 'EVERY KO GETS AN AIRHORN.', color: 0xf3c358 },
    { id: 'ext-rainbow', kind: 'extra', name: 'RAINBOW TRAILS', price: 700, info: 'LAUNCHED FIGHTERS LEAVE A RAINBOW BEHIND THEM.', color: 0x8a6aff },
    { id: 'ext-fragment', kind: 'unlock', img: 'shop_fragment', stage: 'FRACTURED', name: 'GALAXY FRAGMENT', price: 500, info: 'A SHARD OF A SHATTERED STAR. UNLOCKS A NEW STAGE: FRACTURED.', color: 0x6888fc },
    { id: 'ext-comic', kind: 'extra', name: 'COMIC HITS', price: 650, info: 'BIG HITS BURST INTO COMIC-BOOK WORDS: POW! BAM! WHAM! THE BIGGEST GO KA-BOOM!', color: 0xffe03a },
    { id: 'ext-combo', kind: 'extra', name: 'COMBO COUNTER', price: 550, info: 'COUNTS EVERY HIT YOU LAND BEFORE THEY RECOVER. 5 HITS GLOWS ORANGE, 8 GOES RED.', color: 0xffb84a },
    { id: 'ext-ghosts', kind: 'extra', name: 'GHOST TRAILS', price: 750, info: 'FIGHTERS MOVING FAST LEAVE GLOWING AFTERIMAGES IN THEIR COSTUME\'S COLOUR.', color: 0x8affff },
    { id: 'ext-disco', kind: 'extra', name: 'DISCO FLOOR', price: 850, info: 'EVERY PLATFORM BECOMES A LIGHT-UP DANCE FLOOR. A MIRROR BALL, SWEEPING SPOTLIGHTS.', color: 0xff3ad8 },
    { id: 'ext-crown', kind: 'unlock', hidden: 'noli', img: 'shop_crown', stage: 'MASKED THRONE', name: 'CROWN OF MASKS', price: 1000, info: 'A BLACK CROWN WITH TWO FACES: ONE LAUGHS, ONE WEEPS. UNLOCKS A NEW STAGE: MASKED THRONE.', color: 0x8a3ad8 },
    { id: 'ext-newsreel', kind: 'extra', hidden: 'riphood', name: 'NEWSREEL', price: 700, info: 'MATCHES PLAY LIKE A 1940S NEWSREEL: SEPIA, FILM GRAIN, SCRATCHES AND A FLICKERING PROJECTOR.', color: 0xd8c8a0 },
    { id: 'ext-vodka', kind: 'unlock', hidden: 'papers', img: 'shop_dolls', imgFrame: 9, stage: 'STALINGRAD', name: 'VODKA', price: 1942, info: 'A BOTTLE OF THE GOOD STUFF. UNLOCKS A NEW STAGE: STALINGRAD, A CITY IN RUINS IN THE WINTER OF 1942.', color: 0xd8ecf4 },
    { id: 'ext-ushanka', kind: 'extra', hidden: 'doll', name: 'USHANKAS', price: 600, info: 'EVERY FIGHTER WEARS A FUR HAT WITH A RED STAR. IT IS COLD OUT THERE. (FOUND IN THE DOLLS)', color: 0x8a6a4a },
    { id: 'ext-firebird', kind: 'extra', hidden: 'doll', name: 'FIREBIRD TRAILS', price: 750, info: 'LAUNCHED FIGHTERS SHED THE BURNING FEATHERS OF THE FIREBIRD - RED, ORANGE AND GOLD. (FOUND IN THE DOLLS)', color: 0xff6a1a },
    { id: 'ext-bear', kind: 'extra', hidden: 'doll', name: 'DANCING BEAR', price: 650, info: 'A LITTLE BEAR CUB IN A RED WAISTCOAT DANCES ALONG THE STAGE - AND CLAPS FOR EVERY KO. (FOUND IN THE DOLLS)', color: 0x8a5a2a },
    { id: 'ext-impact', kind: 'extra', name: 'IMPACT FRAMES', price: 800, info: 'BIG HITS FLASH BLACK AND WHITE, LIKE AN ANIME.', color: 0xe8e8e8 },
  ] },
  // GAMBLING: gacha capsule machines - pay, turn the crank, get a random prize from the shelf the machine stocks
  // (gacha.pool: a shelf name, or ANY for every shelf). A prize you already own is a dud: you get some coins back
  // (GACHA_REFUND). The GOLDEN machine only gives things you don't own yet. A machine with nothing new left is SOLD OUT.
  { name: 'GAMBLING', items: [
    { id: 'gacha-costume', name: 'COSTUME CAPSULE', price: 650, info: 'ONE RANDOM COSTUME.', gacha: { machine: 'costume', pool: 'COSTUMES', pulls: 1 }, color: 0xc77dff },
    { id: 'gacha-stage', name: 'WEATHER CAPSULE', price: 380, info: 'ONE RANDOM STAGE EFFECT.', gacha: { machine: 'stage', pool: 'STAGES', pulls: 1 }, color: 0x4ac8ff },
    { id: 'gacha-music', name: 'MIXTAPE CAPSULE', price: 200, info: 'ONE RANDOM BATTLE TRACK.', gacha: { machine: 'music', pool: 'MUSIC', pulls: 1 }, color: 0xff6ad8 },
    { id: 'gacha-extra', name: 'PARTY CAPSULE', price: 400, info: 'ONE RANDOM MATCH EXTRA.', gacha: { machine: 'extra', pool: 'EXTRAS', pulls: 1 }, color: 0x7aff8a },
    { id: 'gacha-mystery', name: 'MYSTERY CAPSULE', price: 450, info: 'ONE PRIZE FROM ANY SHELF. ANYTHING COULD BE INSIDE.', gacha: { machine: 'mystery', pool: 'ANY', pulls: 1 }, color: 0x8a6aff },
    { id: 'gacha-costume5', name: '5 COSTUME PULLS', price: 2900, info: 'FIVE COSTUME PULLS FOR THE PRICE OF ABOUT FOUR AND A HALF.', gacha: { machine: 'costume', pool: 'COSTUMES', pulls: 5 }, color: 0xc77dff },
    { id: 'gacha-mystery5', name: '5 MYSTERY PULLS', price: 2000, info: 'FIVE PRIZES FROM ANY SHELF.', gacha: { machine: 'mystery', pool: 'ANY', pulls: 5 }, color: 0x8a6aff },
    { id: 'gacha-supply', hidden: 'riphood', name: 'SUPPLY DROP', price: 800, info: 'A CRATE ON A PARACHUTE. INSIDE: ONE OF THE RIPHOOD ITEMS.', gacha: { machine: 'supply', pool: 'riphood', pulls: 1 }, color: 0x6a7232 },
    // the MATRYOSHKA dolls (code PAPERSPLEASE): open a doll, find a smaller one inside, and a prize in each - the rarer the
    // doll, the more of them nest inside (pulls). They only hold the 'doll' prizes; `odds` = how much likelier (or rarer)
    // a prize is than the rest (1 = normal)
    { id: 'gacha-doll1', hidden: 'papers', name: 'LITTLE DOLL', price: 700, info: 'ONE DOLL, ONE PRIZE: A COSTUME, A STAGE THEME, A TRACK OR AN EXTRA.', img: 'shop_dolls', imgFrame: 0, gacha: { machine: 'doll', paint: 0, pool: 'doll', pulls: 1 }, color: 0xd8201e },
    { id: 'gacha-doll3', hidden: 'papers', name: 'PAINTED DOLL', price: 1800, info: 'THREE DOLLS, ONE INSIDE THE OTHER, A PRIZE IN EACH.', img: 'shop_dolls', imgFrame: 3, gacha: { machine: 'doll', paint: 1, pool: 'doll', pulls: 3 }, color: 0x2a5ad8 },
    { id: 'gacha-doll5', hidden: 'papers', name: 'GOLDEN DOLL', price: 3500, info: 'FIVE DOLLS DEEP, AND NEVER A PRIZE YOU OWN ALREADY.', img: 'shop_dolls', imgFrame: 6, gacha: { machine: 'doll', paint: 2, pool: 'doll', pulls: 5, fresh: true }, color: 0xffc83a },
    { id: 'gacha-golden', name: 'GOLDEN CAPSULE', price: 1100, info: 'ONE PRIZE FROM ANY SHELF - ALWAYS ONE YOU DO NOT OWN YET.', gacha: { machine: 'golden', pool: 'ANY', pulls: 1, fresh: true }, color: 0xf3c358 },
  ] },
  // LOST: not a shelf - its tab opens HANZ / $@L's room (src/scenes/LostScene.js), dark until you type his name. His
  // things are hidden: 'lost' (never in the other shelves or the gacha machines) and are sold in his room, in MEMORIES
  { name: 'LOST', lost: true, items: [
    { id: 'cos-sleep', kind: 'costume', rarity: 'legendary', hidden: 'lost', fighter: 'soul-summoner', skin: 'SLEEPWALKER', name: 'SLEEPWALKER', price: 2500, info: 'SOUL SUMMONER. IVORY WAX ARMOUR, A CROWN OF MELTING CANDLES, A CAPE DRIPPING WAX. HIS SOULS DRIP TOO.' },
    { id: 'cos-melted', kind: 'costume', rarity: 'legendary', hidden: 'lost', fighter: 'hero-knight', skin: 'MELTED HOUR', name: 'MELTED HOUR', price: 2500, info: 'LACY. GOLD POCKET-WATCH ARMOUR MELTING OFF HER, A CLOCK-FACE SCARF AND A CLOCK HAND FOR A SWORD.' },
    { id: 'cos-roombowl', kind: 'costume', rarity: 'legendary', hidden: 'lost', fighter: 'aero', skin: 'ROOM IN A BOWL', name: 'ROOM IN A BOWL', price: 2500, info: 'AERO. HIS DOME HOLDS THIS WHOLE ROOM, SHRUNK. THE GOLDFISH IS LOST IN THERE SOMEWHERE. A CHARCOAL TRENCH-COAT SUIT.' },
    { id: 'cos-twoface', kind: 'costume', rarity: 'legendary', hidden: 'lost', fighter: 'gnash', skin: 'TWO-FACED', name: 'TWO-FACED', price: 2500, info: 'GNASH. SPLIT DOWN THE MIDDLE LIKE HIM: BLOOD RED WITH ONE DEVIL HORN, PALE GREY AND TIRED. AN AXE HALF OF EACH.' },
    { id: 'fx-dream', kind: 'fx', hidden: 'lost', name: 'THE WAITING DREAM', price: 1200, info: 'RE-THEMES ANY STAGE AS HIS ROOM: A PEACH DUSK, A SPLIT MOON, STAIRS HANGING FROM NOTHING, CLOCKS MELTING OFF THE EDGES.', color: 0xf4c29a },
    { id: 'ext-opinion', kind: 'extra', hidden: 'lost', name: 'SECOND OPINION', price: 800, info: 'AFTER EVERY KO HE POPS UP AT THE EDGE OF THE SCREEN AND SAYS WHAT HE THINKS. ONE OF HIM, ANYWAY.', color: 0xb8121c },
    { id: 'ext-doors', kind: 'extra', hidden: 'lost', name: 'DOOR TO NOWHERE', price: 800, info: 'TWO DOORS STAND ON THE STAGE. WALK INTO ONE, COME OUT OF THE OTHER. THEY MOVE WHEN YOU AREN\'T LOOKING.', color: 0x5a2a2a },
    { id: 'cos-thirteen', kind: 'costume', rarity: 'rare', hidden: 'lost', fighter: 'mr-wake', skin: 'THIRTEEN', name: 'THIRTEEN', price: 900, info: 'MR WAKE IN HIS COLOURS: A BLOOD-RED ROBE AND PALE GREY MAGIC. THE HOUR THAT ISN\'T ON ANY CLOCK.' },
    { id: 'cos-hknoir', kind: 'costume', rarity: 'rare', hidden: 'lost', fighter: 'hero-knight', skin: 'NOIR', name: 'NOIR', price: 900, info: 'LACY IN A SPY\'S COLOURS: A BLACK SUIT, A BLOOD-RED SASH, GUNMETAL STEEL. NOBODY SAW HER COME IN.' },
    { id: 'fx-drawn', kind: 'fx', hidden: 'lost', name: 'THE DRAWN ROOM', price: 1500, info: 'THE WORLD HE SNAPS HIS FINGERS INTO: INK AND WATERCOLOUR, AN EYE FOR A MOON, A FISH WITH A HOUSE ON ITS BACK. THE PLATFORMS GET INKED TOO.', color: 0xe8c890 },
    { id: 'mus-thirteen', kind: 'music', hidden: 'lost', name: 'THIRTEEN O\'CLOCK', price: 700, info: 'A WOOZY WALTZ FROM HIS ROOM: A DRUNK PIANO, A MUSIC BOX GOING OUT OF TUNE, A CLOCK THAT STRIKES THIRTEEN.', color: 0x8a6a4a },
    { id: 'ext-eye', kind: 'extra', hidden: 'lost', name: 'THE EYE', price: 900, info: 'HIS DRAWN EYE HANGS IN THE SKY OVER EVERY FIGHT. IT WATCHES WHOEVER GOT HIT. IT FLINCHES AT KOS.', color: 0x3c8c8c },
  ] },
];

// a prize you already own pays back this share of its shop price
export const GACHA_REFUND = 0.25;

// what a machine can give: every item on its shelf (or every shelf but GAMBLING for ANY)
export function gachaPool(g) {
  const all = SHOP.filter((t) => t.name !== 'GAMBLING').flatMap((t) => t.items);
  if (g.pool === 'riphood') return all.filter((it) => it.hidden === 'riphood');   // the SUPPLY DROP: only the RIPHOOD things
  if (g.pool === 'doll') return all.filter((it) => it.hidden === 'doll');         // the MATRYOSHKA dolls: only their own prizes
  return SHOP.filter((t) => t.name !== 'GAMBLING' && (g.pool === 'ANY' || t.name === g.pool)).flatMap((t) => t.items).filter(shown);
}
// is an item on the shelf? (hidden ones wait for their reveal)
export function shown(it) { return !it.hidden || revealed(it.hidden) || owns(it.id); }   // (bought ones stay, so they can be switched on and off)
// a shelf's items as the player sees them
export function shelfItems(tab) {
  const v = tab.items.filter(shown), fresh = (it) => it.hidden && revealed(it.hidden);   // (a secret's items go first while it's on)
  return [...v.filter(fresh), ...v.filter((it) => !fresh(it))];
}

// how much money the player has (earned in matches, saved in progress.js)
export { getCoins } from '../progress.js';
import { revealed, owns } from '../progress.js';

// THE SHOPKEEPER: an old TV sitting on a desk (ShopScene.keeper). His faces are Mason's drawings
// (public/assets/shop/face_<name>.png, originals in tools/sprites/art/shopkeeper/) - each one a strip of 64x64 frames,
// so a face can be an animation: add frames to the right and they play at `fps`. Which face shows depends on what
// you're doing:
//   calm   his resting face        happy  greeting you, or showing you another shelf
//   money  you're looking at something for sale, or buying it
//   shock  you tried to buy nothing, or something you can't afford - or you poked his screen
//   smug   you bought something, or switched something on
export const KEEPER = {
  // money: Mason's 9-frame animation (strip from tools/sprites/art/shopkeeper/face_money_anim.png); glasses: putting on
  // his specs to inspect a costume PREVIEW
  faces: { noli_tap: { fps: 1 }, scar: { fps: 1 }, calm: { fps: 6 }, happy: { fps: 6 }, money: { fps: 10 }, shock: { fps: 8 }, smug: { fps: 6 }, glasses: { fps: 6 },
    // grin: an achievement / a new gacha prize; melt: a duplicate prize; bow: switching something off, a sold-out machine;
    // stare: the bell rung, or you've gone quiet for a while
    grin: { fps: 6 }, melt: { fps: 6 }, bow: { fps: 6 }, stare: { fps: 6 },
    // noli: Mason's NOLI drawing - his only face for good once the code NOLI is typed (it jumps now and then: glitched frames)
    noli: { fps: 8 },
    // sickle: the code PAPERSPLEASE - a gold hammer and sickle under a red star, a shine sweeping over it (shown in its own
    // colours, not tinted like the others; tools/sprites/soviet_art.py)
    sickle: { fps: 8 } },
  // how long a reaction face stays up before he goes back to happy (frames)
  hold: 100,
  // what he says
  lines: {
    hello: ['WELCOME, WELCOME!', 'BROWSE ALL YOU LIKE.', 'NEW STOCK... EVENTUALLY.'],
    look: ['OOH, A FINE PICK.', 'THAT ONE? GOOD EYE.', 'CHA-CHING...'],
    empty: ['NOTHING THERE YET!', "THAT SHELF'S BARE, FRIEND.", 'COME BACK LATER!'],
    broke: ["YOU CAN'T AFFORD THAT!", 'NOT ENOUGH ' + 'COINS!', 'NO COIN, NO DEAL.'],
    bought: ['PLEASURE DOING BUSINESS!', 'SOLD!'],
    tab: ['RIGHT THIS WAY.', 'HAVE A LOOK.', 'ANOTHER SHELF!'],
    gamble: ['FEELING LUCKY?', 'ONE MORE PULL...', 'THE HOUSE ALWAYS WINS. JUST SAYING.'],
    jackpot: ['WOW! A NEW ONE!', 'LUCKY YOU!', 'JACKPOT!'],
    dud: ['A DUPLICATE. HERE, HAVE SOME COINS.', 'ALREADY HAD IT? TOUGH LUCK.', 'BETTER LUCK NEXT TIME!'],
    soldout: ['SOLD OUT! YOU OWN EVERYTHING IN THERE.', 'THAT MACHINE IS EMPTY FOR YOU.'],
    preview: ['TRY IT ON!', 'LOOKING SHARP.', 'IT SUITS YOU.'],
    spin: ['NOT ENOUGH COINS TO SPIN!', 'THE CRANK NEEDS COINS, PAL.'],
    equip: ['GOOD CHOICE.', 'LOOKS GOOD ON YOU.', "NOW WE'RE TALKING."],
    unequip: ['TAKING IT OFF? SURE.', 'BACK IN THE BOX IT GOES.'],
    owned: ['YOU ALREADY OWN THAT ONE.', 'ALREADY YOURS, FRIEND.'],
    secret: ['...THREE RINGS. YOU KNOW THE DRILL.', 'A CUSTOMER WITH A SECRET?', 'TYPE IT IN. I WON\'T TELL.'],
    wrongcode: ['NOPE.', 'THAT\'S NOT A CODE.', 'NICE TRY.'],
    stilllife: ['NOW PLAYING: STILL LIFE.', 'SHH. THIS ONE\'S SPECIAL.'],
    noli: ['...NOLI.', 'I FEEL DIFFERENT.', 'THIS IS MY FACE NOW.', 'YOU CAN\'T UNDO IT.'],
    rtd: ['...REMEMBER THAT DAY?', 'I TOLD YOU NOT TO ASK.', 'SHE NEVER STOPS.'],
    desert: ['...SAY THE CODE AGAIN.', 'YOU\'RE GOING THE WRONG WAY.', 'BUCKLE UP.'],
    desert2: ['HOLD ON TO SOMETHING - IT DOESN\'T STOP.', 'DON\'T LOOK BACK. THEY\'RE RIGHT BEHIND YOU.', 'THE ROAD WON\'T WAIT FOR YOU IF YOU FALL.'],
    thirteen: ['...HELLO?', 'WHO IS THIS?', 'IT\'S FOR YOU.'],
    thirteen2: ['THE CALL IS COMING FROM INSIDE THE HOUSE.', 'DON\'T GO IN THERE.', 'NEVER SAY "I\'LL BE RIGHT BACK."'],
    off: ['BACK TO BUSINESS.', 'CHANNEL CHANGED.', 'WHERE WERE WE?'],
    quiet: ['...', 'STILL THERE?', 'TAKE YOUR TIME.'],
    poke: ['HEY! NO TOUCHING THE SCREEN.', 'PLEASE DO NOT TAP THE GLASS.', 'OW. FINGERPRINTS.'],
  },
  // what he says while the shop is the PEOPLE'S STORE (the code PAPERSPLEASE). eggs: what he says when you click the
  // other countries' things on his shelves
  soviet: {
    soviet: ['HELLO COMRADE!'],
    hello: ['HELLO COMRADE!', 'WELCOME, COMRADE.', 'THE QUEUE IS SHORT TODAY. LUCKY YOU.'],
    look: ['FINE GOODS, COMRADE.', 'MADE IN THE PEOPLE\'S FACTORY.', 'A GOOD CHOICE. VERY PROLETARIAN.'],
    empty: ['EMPTY. THE QUEUE TOOK EVERYTHING.', 'NOTHING HERE. TRY AGAIN NEXT FIVE-YEAR PLAN.'],
    broke: ['NOT ENOUGH RUBLES, COMRADE.', 'NO RUBLES, NO GOODS.'],
    bought: ['SPASIBO, COMRADE!', 'IT BELONGS TO THE PEOPLE NOW. AND YOU.'],
    tab: ['NEXT SHELF, COMRADE.', 'THIS WAY. KEEP UP.'],
    gamble: ['DOLLS INSIDE DOLLS INSIDE DOLLS...', 'OPEN IT. SEE WHAT HIDES INSIDE.'],
    jackpot: ['URA! A NEW ONE!', 'MAGNIFICENT, COMRADE!'],
    dud: ['ANOTHER ONE OF THOSE. HAVE SOME RUBLES BACK.', 'A TWIN! THE STATE REFUNDS YOU.'],
    soldout: ['NOTHING LEFT INSIDE, COMRADE.'],
    preview: ['VERY SMART UNIFORM.', 'STAND TALL, COMRADE!'],
    spin: ['NOT ENOUGH RUBLES TO OPEN IT.'],
    equip: ['GLORIOUS.', 'DA. GOOD CHOICE.'],
    unequip: ['BACK TO THE WAREHOUSE.'],
    owned: ['YOU ALREADY HAVE THIS, COMRADE.'],
    secret: ['...PAPERS, PLEASE.', 'CODE, COMRADE?'],
    wrongcode: ['YOUR PAPERS ARE NOT IN ORDER.', 'DENIED.'],
    off: ['BACK ON THE AIR, COMRADE.'],
    quiet: ['STILL IN THE QUEUE, COMRADE?', 'SO QUIET. LIKE SIBERIA.'],
    poke: ['HANDS OFF STATE PROPERTY!', 'CAREFUL! THIS SET IS PEOPLE\'S PROPERTY.'],
    tea: ['THE BRITISH SENT TEA. AGAIN.', 'TEA FROM LONDON. VERY POLITE PEOPLE.'],
    beret: ['A BERET AND A BAGUETTE, FROM OUR FRIENDS IN PARIS.', 'OUI, OUI. THE FRENCH SAY HELLO.'],
    jazz: ['AMERICAN JAZZ RECORD. VERY... SWINGING.', 'A GIFT FROM AMERICA. AND CHEWING GUM.'],
    panda: ['A PANDA FROM OUR FRIENDS IN CHINA.', 'HE IS CALLED COMRADE BAMBOO.'],
    pierogi: ['PIEROGI FROM POLAND! STILL WARM.', 'A POLISH CHEF LEFT THESE. DELICIOUS.'],
  },
  // what he says while the shop is a supply depot (the code RIPHOOD): a radio operator. Any line missing here falls
  // back to his normal one.
  riphood: {
    riphood: ['RIPHOOD. MOVE OUT!', 'CODEWORD ACCEPTED. OVER.', 'SUPPLY LINES ARE OPEN.'],
    hello: ['REPORTING FOR DUTY.', 'SUPPLIES ARE IN, SOLDIER.', 'KEEP YOUR HEAD DOWN.'],
    look: ['STANDARD ISSUE. MOSTLY.', 'A FINE PIECE OF KIT.', 'ROGER THAT.'],
    empty: ['NOTHING IN THIS CRATE.', 'SUPPLIES ARE LATE.'],
    broke: ['NOT ENOUGH COINS, PRIVATE.', 'RATIONS ONLY, I\'M AFRAID.', 'NEGATIVE. NO FUNDS.'],
    bought: ['ISSUED! OVER.', 'SIGNED AND DELIVERED.'],
    tab: ['NEXT CRATE.', 'MOVING OUT.', 'THIS WAY, SOLDIER.'],
    gamble: ['A SUPPLY DROP? COULD BE ANYTHING.', 'LUCK OF THE DRAW.'],
    jackpot: ['NOW THAT\'S A HAUL!', 'MISSION SUCCESS!'],
    dud: ['DOUBLE ISSUE. HAVE SOME COINS BACK.', 'ALREADY IN YOUR KIT BAG.'],
    soldout: ['NOTHING LEFT IN THAT DROP.', 'ALL SUPPLIES ISSUED.'],
    preview: ['LOOKING SHARP, SOLDIER.', 'FALL IN!', 'ATTEN-TION!'],
    spin: ['NOT ENOUGH COINS FOR A DROP.'],
    equip: ['LOCKED AND LOADED.', 'GOOD CALL. OVER.'],
    unequip: ['BACK TO THE QUARTERMASTER.', 'STOWED.'],
    owned: ['ALREADY ISSUED TO YOU.', 'THAT\'S IN YOUR KIT ALREADY.'],
    secret: ['...CODEWORD?', 'GO AHEAD. OVER.'],
    wrongcode: ['WRONG CODEWORD.', 'NEGATIVE.'],
    off: ['BACK ON THE AIR.', 'SIGNAL RESTORED.'],
    quiet: ['STILL THERE? OVER.', 'COME IN, SOLDIER...'],
    poke: ['HANDS OFF THE SET, PRIVATE.', 'EASY! THAT\'S ARMY PROPERTY.'],
  },
};

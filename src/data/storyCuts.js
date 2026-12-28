// STORY MODE's cutscenes (played by src/scenes/StoryCutScene.js). A cutscene is a list of SHOTS:
//   bg      what's behind: 'sky' (the night), 'sanctum' (the Sky Sanctum, `ruined` after the night fell), 'star'
//           (the purple star over the Sanctum), 'eater' (VESPERION filling the sky, `open` = how wide his mouth is),
//           'void' (the dark he swallowed everything into), 'dawn' (the sky coming back), 'land:<kind>' (a region's or a
//           warden's land, LANDS in StoryCutScene.js: bridge, grove, city, rooftop, shrine, yellow, pixel, dream, hills, shelves, opera, canvas,
//           wilds, keep, blocks, peak, desktop, foundry, dome, mictlan, sector), 'stage:<id>' (a stage's select-screen picture)
//   actors  fighters standing in it: { f: fighter id, skin, x, y (feet), s (scale, x the fighter's menu size),
//           flip, to: [x, y] (walks there over the shot), hollow (the Star-Eater's dark on them), unhollow (frame
//           they're freed), rise (frame the PULL takes them up into the sky), fade ('in' / 'out'), glow (an aura) }
//   fx      'stars' (shooting stars), 'shards' (purple shards falling), 'pull' (everything streaming up),
//           'echo' (dark wisps), 'embers', 'flash@N' / 'shake@N' (a white flash / the screen shaking at frame N)
//   lines   [speaker, text]: typed out at the bottom, one after another (J goes on, K skips the whole cutscene).
//           Speaker '' = the narration, without a name.
//   title   [big, small]: a title card instead of lines. len = frames when there are no lines.
// `music` = what plays under it. All the words here are our own.
import { bossById } from './bosses.js';

// who talks in which colour
export const SPEAKERS = { 'DON ELMUENO': '#ffa020', WIPERWARE: '#ff2a2a', 'THE ARCHIVIST': '#ffe08a', LUMEN: '#d8b4ff', VESPERION: '#ff4a6a', 'MR WAKE': '#7ad8e0', VITRAIL: '#ff9ad8', NU: '#ffd060',
  GNASH: '#ff5ad8', VANTA: '#3ae0ff', KAMI: '#f0e6c8', NULL: '#c9c4dc', MELODIE: '#b8d0ff', AERO: '#7aff9a', LACY: '#ffb03a', 'SOUL SUMMONER': '#9ad8ff' };

// everyone, for the crowd shots: [fighter id, x]
const CROWD = [['soul-summoner', 70], ['mr-wake', 115], ['hero-knight', 160], ['nu', 205], ['aero', 250], ['gnash', 295], ['lumen', 340], ['vanta', 385], ['kami', 430], ['vitrail', 475], ['null', 520], ['melodie', 565]];
/** The whole cast standing in a row (rise = frames the PULL takes each one; stagger between them). */
const crowd = (y, o = {}) => CROWD.map(([f, x], i) => ({ f, x, y, s: 0.42, flip: x > 320, ...(o.rise != null && f !== 'lumen' ? { rise: o.rise + i * 6 } : {}), ...(o.hollow && f !== 'lumen' ? { hollow: true } : {}) }));

const A = 'THE ARCHIVIST';
export const CUTS = {
  opening: { music: 'bgm_story_cut', shots: [
    { bg: 'sky', fx: ['stars'], lines: [[A, 'THIS IS THE LAST PAGE I WROTE BEFORE THE DARK CAME. I WANT IT KEPT.'], [A, 'THE NIGHT THE STAR WAS TO BE MADE WHOLE, THEY ALL CAME HOME TO THE SKY SANCTUM.']] },
    { bg: 'sanctum', actors: crowd(268), fx: ['stars'], lines: [[A, 'EVERY FIGHTER THE STARFALL EVER REBORN. EVERY SHARD, RINGING AT ONCE. YOU COULD HEAR IT FOR MILES.'], ['LUMEN', 'IT\'S HAPPENING. I CAN FEEL IT COMING BACK TOGETHER.'], ['MR WAKE', 'THEN LET US BE ON OUR BEST BEHAVIOUR. ONE IS ONLY MADE WHOLE ONCE.']] },
    { bg: 'star', actors: crowd(268), lines: [[A, 'AND THEN, FROM THE EDGE OF THE SKY, THE STARS BEGAN TO GO OUT.'], [A, 'NOT FALLING. NOT FADING. EATEN. ONE BY ONE, INWARD, TOWARD US.']] },
    { bg: 'eater', open: 0.3, fx: ['shake@20'], lines: [['VESPERION', 'THERE YOU ARE.'], ['VESPERION', 'LITTLE HEART. YOU RAN SO VERY FAR. AND YOU BROUGHT ME... ALL OF THEM.']] },
    { bg: 'sanctum', open: 1, actors: crowd(268, { rise: 40 }), fx: ['pull', 'shake@30', 'flash@36'], lines: [[A, 'HE DIDN\'T FIGHT THEM. HE ONLY BREATHED IN.'], ['NU', 'SOMETHING\'S PULLING - I CAN\'T -'], ['LACY', 'HOLD ON TO SOMETHING! ANYTHING!']] },
    { bg: 'void', actors: [{ f: 'lumen', x: 320, y: 230, s: 0.8, glow: true, to: [320, 250] }], fx: ['shards'], lines: [[A, 'THE SKY SWALLOWED THEM ALL. EVERY FIGHTER. EVERY SHARD. EVERY LITTLE THING THE STAR HAD EVER LOVED.'], [A, 'ALL BUT ONE. THE STAR\'S OWN HEART WAS TOO BRIGHT TO HOLD, AND IT FELL.']] },
    { bg: 'sanctum', ruined: true, actors: [{ f: 'lumen', x: 320, y: 268, s: 0.62, glow: true }, { f: 'gnash', x: 90, y: 268, s: 0.42, hollow: true, fade: 'in' }, { f: 'kami', x: 160, y: 268, s: 0.42, hollow: true, fade: 'in' }, { f: 'null', x: 500, y: 268, s: 0.42, hollow: true, flip: true, fade: 'in' }, { f: 'aero', x: 560, y: 268, s: 0.42, hollow: true, flip: true, fade: 'in' }], fx: ['echo'],
      lines: [[A, 'WHAT HE COULDN\'T KEEP FELL BACK DOWN AS ECHOES - SPIRITS - AND THE ECHOES CRAWLED INTO HOLLOWS.'], [A, 'SHADOWS WEARING OUR FRIENDS\' FACES. THEY WALK THE BROKEN WORLDS NOW, AND THEY DO NOT REMEMBER US.'], ['LUMEN', '...THEN I\'LL GO AND GET THEM BACK.'], ['LUMEN', 'EVERY ONE. EVERY LAST LITTLE ONE.']] },
    { bg: 'void', fx: ['shards'], title: ['THE LONG NIGHT', 'OPERATION REBIRTH  -  STORY MODE'], len: 200 },
  ] },
  first_echo: { music: 'bgm_story_cut', shots: [
    { bg: 'sanctum', ruined: true, actors: [{ f: 'lumen', x: 300, y: 268, s: 0.6, glow: true }], fx: ['stars'], orb: [370, 220],
      lines: [[A, 'THAT WAS AN ECHO. A SPIRIT - THE BELL THAT RANG TWICE. A LITTLE THING THE STAR LOVED, LOST IN THE DARK.'], [A, 'FREED, IT WANTS TO HELP. TAKE A SPIRIT WITH YOU AS YOUR SUPPORT (T ON THE MAP): IT LENDS YOU ITS POWER AND A GIFT.'],
        [A, 'THE STRONGER THE ECHO YOU FACE, THE MORE YOUR SUPPORT MATTERS. LEGENDS DO NOT FALL TO NOVICES.'], ['LUMEN', 'HOLD ON, LITTLE BELL. WE\'RE GOING TO FIND THE OTHERS.']] },
  ] },
  r_gravemoon: { music: 'bgm_story_cut', shots: [
    { bg: 'land:bridge', actors: [{ f: 'lumen', x: 240, y: 280, s: 0.5, glow: true }, { f: 'vitrail', x: 300, y: 280, s: 0.5 }], fx: ['echo'], lines: [[A, 'GRAVEMOON SHORE. THE MOON THAT HUNG OVER THE BRIDGE IS GONE. HALF OF IT, ANYWAY.'], ['VITRAIL', 'I HEAR A CANE TAPPING ON THE BRIDGE. AND AN OLD GATE, GROANING IN THE HOLLOW.'], ['LUMEN', 'MR WAKE. AND THE SUMMONER. THEY\'RE HERE.']] },
    { bg: 'land:grove', fx: ['echo'], lines: [[A, 'AND NORTH, IN THE ELDER GROVE, THORNWARD HAS WOUND HIS ROOTS ROUND THE ONLY ROAD OUT.'], [A, 'FREE THE TWO OF THEM FIRST. HE WILL NOT LET YOU PASS ALONE.']] },
  ] },
  r_neon: { music: 'bgm_story_cut', shots: [
    { bg: 'land:city', actors: [{ f: 'lumen', x: 260, y: 280, s: 0.5, glow: true }, { f: 'vitrail', x: 330, y: 280, s: 0.5 }], lines: [[A, 'THE NEON DISTRICT NEVER SLEPT. NOW IT CAN\'T WAKE UP.'], ['VITRAIL', 'THREE SHARDS RING DOWN THERE. LOUD ONES. ANGRY ONES.'], ['LUMEN', 'NU. GNASH. VANTA. OF COURSE THEY\'D BE TOGETHER.']] },
    { bg: 'land:rooftop', fx: ['embers'], lines: [[A, 'ON THE HIGHEST ROOF, A DEVIL HUNTER WAITS. KAGARI. SHE HUNTS FOR PAY, AND NOBODY HAS PAID HER SINCE THE SKY WENT OUT.'], [A, 'SO NOW SHE HUNTS EVERYONE. SOMEWHERE IN THE LOST BUILD OF THE HILLS, SOMETHING ELSE IS HUNTING TOO. LEAVE IT BE, IF YOU CAN.']] },
  ] },
  r_archive: { music: 'bgm_story_cut', shots: [
    { bg: 'land:shelves', actors: [{ f: 'lumen', x: 220, y: 280, s: 0.5, glow: true }, { f: 'mr-wake', x: 290, y: 280, s: 0.5 }, { f: 'soul-summoner', x: 360, y: 280, s: 0.5 }], fx: ['shards'],
      lines: [[A, 'THE PAPER ARCHIVE. MY ARCHIVE. ...I WOULD LIKE IT BACK, PLEASE.'], [A, 'THE PAGES ARE TEARING THEMSELVES OUT OF THE BOOKS. THE PHANTOM MAESTRO HAS MADE THEM HIS ORCHESTRA.'], ['MR WAKE', 'KAMI IS IN THERE SOMEWHERE. AND NULL. AND THE SINGER - YOU CAN HEAR HER, IF YOU LISTEN.']] },
  ] },
  r_wilds: { music: 'bgm_story_cut', shots: [
    { bg: 'land:wilds', actors: [{ f: 'lumen', x: 220, y: 280, s: 0.5, glow: true }, { f: 'gnash', x: 300, y: 280, s: 0.5 }, { f: 'nu', x: 380, y: 280, s: 0.5 }], fx: ['embers'],
      lines: [[A, 'THE BURNING WILDS. KARNAX\'S FIRES GOT LOOSE WHEN THE SKY WENT DARK, AND NOTHING HAS PUT THEM OUT.'], ['GNASH', 'SMELLS LIKE A BARBECUE.'], ['LUMEN', 'AERO\'S HERE. AND LACY - I\'D KNOW THAT SWORD ANYWHERE.']] },
    { bg: 'land:keep', fx: ['embers', 'shake@40'], lines: [[A, 'AT THE HEART OF IT, THE MAD BLADE SITS ON HIS BURNING THRONE AND WAITS FOR SOMETHING WORTH CUTTING.']] },
  ] },
  r_machines: { music: 'bgm_story_cut', shots: [
    { bg: 'land:blocks', actors: [{ f: 'lumen', x: 270, y: 280, s: 0.5, glow: true }, { f: 'vitrail', x: 340, y: 280, s: 0.5 }],
      lines: [[A, 'THE OLD MACHINES. WORLDS THAT WERE BUILT, NOT BORN. THEY REMEMBER EVERYTHING - EVEN THE THINGS THAT HURT.'], ['VITRAIL', 'KING POLYGON AT THE TOP OF HIS PEAK. THAT BEIGE BOX IN ITS DESKTOP. TWO LOCKS ON ONE DOOR.'], [A, 'AND PAST THAT DOOR, THE EDGE OF THE NIGHT.']] },
  ] },
  r_edge: { music: 'bgm_story_cut', shots: [
    { bg: 'land:dome', actors: crowd(290), fx: ['echo'], lines: [[A, 'THE EDGE OF NIGHT. NOTHING GROWS HERE. NOTHING SHINES. THIS IS WHERE HE SLEEPS IT OFF.'], ['LUMEN', 'EVERYONE\'S BACK. EVERYONE BUT THE SKY.'], ['SOUL SUMMONER', 'THEN WE GO AND TAKE THAT BACK TOO.']] },
  ] },
  r_parade: { music: 'bgm_story_demon', shots: [
    { bg: 'land:shrine', actors: [{ f: 'lumen', x: 250, y: 280, s: 0.5, glow: true }, { f: 'vanta', x: 320, y: 280, s: 0.5 }, { f: 'gnash', x: 390, y: 280, s: 0.5 }], lines: [[A, 'THE NIGHT PARADE. EVERY DEMON THE CITY EVER HUNTED, MARCHING UNDER A RED MOON THAT NEVER SETS.'], ['VANTA', 'LANTERNS WITH TONGUES. UMBRELLAS WITH LEGS. I LIKE THIS PLACE LESS EVERY STEP.'], ['GNASH', 'I LIKE IT MORE.'], [A, 'AT THE END OF THE ROAD STANDS THE HUNTER WHO WEARS THEM ALL ON HER BELT. KAGARI. SHE IS WAITING FOR THE PARADE TO REACH HER.']] },
  ] },
  r_mictlan: { music: 'bgm_boss_elmueno', shots: [
    { bg: 'land:mictlan', actors: [{ f: 'lumen', x: 240, y: 280, s: 0.5, glow: true }, { f: 'hero-knight', x: 320, y: 280, s: 0.5 }, { f: 'mr-wake', x: 395, y: 280, s: 0.5 }], fx: ['embers'], lines: [[A, 'THE ROAD OF MARIGOLDS. EVERY NOVEMBER THE DEAD WALK IT HOME, FOLLOWING THE PETALS AND THE CANDLES THEIR FAMILIES LEAVE OUT.'], [A, 'WHEN THE SKY WENT OUT, THE ROAD WENT DARK. THE DEAD HAVE BEEN STANDING ON IT EVER SINCE, WAITING FOR A LIGHT.'], ['LACY', 'THEN WE LIGHT IT.'], [A, 'AT THE END OF IT, AN OLD FARMER GUARDS HIS LITTLE FIELD. DON ELMUENO. HE IS NOT CRUEL. BUT HE HAS WAITED A LONG TIME TO GO HOME, AND HE WILL NOT LET ANYONE STAND IN HIS WAY.'], ['MR WAKE', 'A GENTLEMAN RESPECTS HIS ELDERS. AND THEN, REGRETTABLY, HE FIGHTS THEM.']] },
  ] },
  r_sector: { music: 'bgm_boss_wiperware', shots: [
    { bg: 'land:sector', actors: [{ f: 'lumen', x: 250, y: 280, s: 0.5, glow: true }, { f: 'vanta', x: 330, y: 280, s: 0.5 }, { f: 'aero', x: 405, y: 280, s: 0.5 }], fx: ['shake@40'], lines: [[A, '...SECTOR ZERO. THE MACHINE UNDER EVERY MACHINE. MY PAGES DON\'T WORK DOWN HERE. THE INK KEEPS TURNING INTO NUMBERS.'], ['AERO', 'IT\'S SO... INFECTED. EVERYTHING IN HERE HAS A VIRUS. I CAN FEEL IT TRYING TO GET INTO ME.'], ['VANTA', 'SAVE STATE WON\'T LOAD. WHATEVER RUNS THIS PLACE DOESN\'T WANT US COMING BACK.'], [A, 'IT IS WIPERWARE. THE LAST PROCESS. WHEN EVERYTHING ELSE IS SWITCHED OFF, IT WILL STILL BE RUNNING. IT HAS ALREADY DELETED MORE WORLDS THAN I HAVE WRITTEN DOWN.'], ['LUMEN', 'THEN THIS IS THE LAST DOOR BEFORE THE STAR-EATER. LET\'S KICK IT DOWN.']] },
  ] },
  r_nomans: { music: 'bgm_backrooms', shots: [
    { bg: 'land:yellow', actors: [{ f: 'lumen', x: 270, y: 280, s: 0.5, glow: true }], fx: ['shake@30'], lines: [[A, '...THAT ISN\'T ON MY MAP. THAT ISN\'T ON ANY MAP.'], [A, 'NO MAN\'S LAND. WHERE THE PULL DROPS WHAT IT CAN\'T CARRY. YELLOW ROOMS, FOREVER, AND THINGS THAT GREW UP IN THEM.'], ['LUMEN', 'IT HUMS. EVERYTHING IN HERE HUMS.'], [A, 'DON\'T TRUST THE EXIT SIGNS. AND IF THE WORLD STARTS TO CRACK... THAT ISN\'T THE WORLD. THAT\'S YOU.']] },
  ] },
  r_gameland: { music: 'bgm_kingdom', shots: [
    { bg: 'land:pixel', actors: [{ f: 'lumen', x: 250, y: 280, s: 0.5, glow: true }, { f: 'aero', x: 320, y: 280, s: 0.5 }], lines: [[A, 'VIDEO GAME LAND! EVERY CARTRIDGE THE STARFALL EVER TOUCHED WOKE UP HERE - AND EVERY ONE OF THEM WOKE UP IN A GOOD MOOD.'], ['AERO', 'I KNOW THIS PLACE! THE MUSIC! THE COINS! THE LITTLE SMILING CLOUDS!'], ['LUMEN', 'IT\'S SO... BRIGHT. I LIKE IT.'], [A, 'KING POLYGON HOLDS COURT AT THE END OF THE LEVEL. BEAT HIS FRIENDS FIRST, THEN BRING HIM A HIGH SCORE.']] },
  ] },
  r_softhours: { music: 'bgm_shop_dream', shots: [
    { bg: 'land:dream', actors: [{ f: 'lumen', x: 300, y: 270, s: 0.5, glow: true }], lines: [[A, '...THE DOOR UNDER THE SIGN. I DIDN\'T KNOW IT OPENED.'], [A, 'THE SOFT HOURS. IT ISN\'T A PLACE, EXACTLY. IT\'S WHAT NO MAN\'S LAND DREAMS ABOUT WHEN THE LIGHTS STOP HUMMING.'], ['LUMEN', 'IT\'S... NICE? WHY IS IT NICE? I DON\'T LIKE THAT IT\'S NICE.'], [A, 'THREE OF THEM LIVE HERE. ONE OF THEM IS ASLEEP. TRY NOT TO WAKE IT - AND TRY HARDER NOT TO BE WHAT IT\'S DREAMING.']] },
  ] },
  r_canvas: { music: 'bgm_story_paint', shots: [
    { bg: 'land:canvas', actors: [{ f: 'lumen', x: 260, y: 280, s: 0.5, glow: true }, { f: 'mr-wake', x: 330, y: 280, s: 0.5 }], lines: [[A, 'THE BLANK CANVAS. SMUDGE\'S STUDIO - A WHITE WORLD WAITING FOR A FIRST STROKE.'], ['MR WAKE', 'HE AND I HAVE... HISTORY. HE NEVER DID FORGIVE ME FOR THE ART-OFF.'], [A, 'HIS UNFINISHED WORK HAS GOT UP OFF THE EASELS - THE STILL LIFES, THE STATUES, THE PORTRAITS THAT WATCH YOU.'], ['MR WAKE', 'AND AT THE END OF THE GALLERY, I HEAR, A PORTRAIT OF WHOEVER WALKS IN. MIND THE WET PAINT.']] },
  ] },
  r_foundry: { music: 'bgm_story_steam', shots: [
    { bg: 'land:foundry', actors: [{ f: 'lumen', x: 260, y: 280, s: 0.5, glow: true }, { f: 'vitrail', x: 330, y: 280, s: 0.5 }], fx: ['embers'], lines: [[A, 'THE BRASS FOUNDRY. THE LAST SHIFT NEVER ENDED. THE FURNACES NEVER WENT OUT.'], ['VITRAIL', 'I CAN HEAR SOMETHING ENORMOUS TICKING UNDER THE FLOOR.'], [A, 'THE COLOSSUS. IT KEEPS TIME FOR A FACTORY THAT WENT COLD A CENTURY AGO - AND IT HAS NO INTENTION OF STOPPING.'], ['VITRAIL', 'TEN OF ITS CREATIONS BETWEEN US AND IT. CLOCKWORK, PISTONS, AIRSHIPS.'], [A, 'MIND THE STEAM.']] },
  ] },
  secret: { music: 'bgm_story_cut', shots: [
    { bg: 'void', fx: ['shards', 'flash@6'], actors: [{ f: 'lumen', x: 320, y: 262, s: 0.8, glow: true }], orb: [420, 170], lines: [[A, '...THAT ISN\'T ON ANY MAP I EVER DREW.'], [A, 'SOME ECHOES HID DEEPER THAN THE REST. THEY ARE OLDER, AND STRONGER, AND THEY DID NOT WANT TO BE FOUND.'], [A, 'TEN OF THEM, IF THE OLD STORIES ARE RIGHT. THEY WILL NOT GO EASY.'], ['LUMEN', 'THEN THEY SHOULDN\'T HAVE GLOWED SO BRIGHT.']] },
  ] },
  finale: { music: 'bgm_story_cut', shots: [
    { bg: 'eater', open: 0.15, actors: crowd(300), lines: [[A, 'THE LAST OBSERVATORY. EVERY ONE OF THEM CAME BACK FOR THIS.'], ['VESPERION', 'YOU BROUGHT ME ALL OF THEM AGAIN. HOW THOUGHTFUL.']] },
    { bg: 'eater', open: 0.5, actors: [{ f: 'lumen', x: 320, y: 300, s: 0.8, glow: true }], fx: ['shake@10', 'shards'], lines: [['LUMEN', 'I BROUGHT THEM HOME. YOU\'RE JUST IN THE WAY.'], ['MR WAKE', 'SHALL WE?'], ['GNASH', 'LET\'S BREAK HIM.']] },
  ] },
  ending: { music: 'bgm_story_dawn', shots: [
    { bg: 'void', fx: ['flash@4', 'shards', 'stars'], lines: [[A, 'AND THE STAR-EATER OPENED HIS MOUTH ONE LAST TIME - AND EVERYTHING HE HAD SWALLOWED CAME OUT.'], [A, 'EVERY STAR. EVERY SHARD. EVERY LITTLE ECHO, FALLING HOME.']] },
    { bg: 'dawn', actors: crowd(268), fx: ['stars'], lines: [['LUMEN', 'WE DID IT. ALL OF US.'], ['NU', 'CAN WE SLEEP NOW? I FEEL LIKE WE CAN SLEEP NOW.'], [A, 'THE STAR IS NOT WHOLE YET. BUT FOR THE FIRST TIME IN A LONG WHILE, IT IS CLOSE.'], [A, 'I\'LL KEEP WRITING. SOMEONE HAS TO.']] },
    { bg: 'dawn', fx: ['stars'], title: ['THE END', 'THANK YOU FOR PLAYING'], len: 240 },
  ] },
};

// what a fighter says when they're freed (a rescue's cutscene: `join:<id>`)
const JOIN = {
  vitrail: [['VITRAIL', '...THE LIGHT. I HAD FORGOTTEN WHAT COLOUR LOOKED LIKE.'], ['LUMEN', 'WELCOME BACK.']],
  'mr-wake': [['MR WAKE', 'A GENTLEMAN NEVER STAYS DOWN LONGER THAN IS POLITE. THANK YOU, MY DEAR.']],
  'soul-summoner': [['SOUL SUMMONER', 'THE GATE. I WAS STILL HOLDING THE GATE, IN THE DARK. FOR WHO, I DON\'T KNOW.'], ['LUMEN', 'FOR US. YOU CAN LET GO NOW.']],
  nu: [['NU', 'WHOA. WHAT DID I MISS? ...WHY IS IT SO QUIET?']],
  gnash: [['GNASH', 'I DREAMED I LOST THE AXE.'], ['GNASH', '...WHERE\'S THE AXE.']],
  vanta: [['VANTA', 'SAVE STATE LOADED. SORRY. I THINK I SWUNG AT YOU.'], ['LUMEN', 'SEVERAL TIMES.']],
  kami: [['KAMI', 'I WAS A BLANK PAGE FOR A WHILE. IT WAS VERY RESTFUL. LET\'S NEVER DO IT AGAIN.']],
  null: [['NULL', 'A SECOND THAT NEVER ENDED. YOU BROKE IT.'], ['NULL', 'I OWE YOU ONE.']],
  melodie: [['MELODIE', 'THE SONG STOPPED. YOU STARTED IT AGAIN.'], ['MELODIE', 'WHAT SHALL WE PLAY NEXT?']],
  aero: [['AERO', 'IS THE GOLDFISH OKAY? THE GOLDFISH IS OKAY. COOL. HI.']],
  limit: [['LIMIT', '...THE ENGINE WENT QUIET. FIRST TIME SINCE I WAS A KID.'], ['LIMIT', 'DON\'T GET USED TO IT. WHO ARE WE CUTTING?']],
  'hero-knight': [['LACY', 'I SWORE AN OATH TO GUARD THE SANCTUM. I MEAN TO KEEP IT.'], ['LACY', 'LEAD ON.']],
};
// a warden's cutscene before its fight (`warden:<boss id>`): the Archivist, then the warden
const WARDEN = {
  knight: ['THORNWARD GUARDED THE ELDER GROVE FOR A THOUSAND YEARS. IN THE DARK, HE FORGOT WHO HE WAS GUARDING IT FOR.', 'NONE PASS THE ROOTS. NOT EVEN THE LIGHT.'],
  kagari: ['TEN MASKS ON HER BELT, AND NOT ONE OF THEM HAS BEEN PAID FOR SINCE THE SKY WENT OUT.', 'NOTHING PERSONAL. THE DARK PUT A PRICE ON YOUR HEAD.'],
  hopple: ['THE HILLS ARE STILL HAPPY. THAT IS THE PROBLEM. DON\'T LOOK AT THE POSTERS.', 'COME AND PLAY.'],
  maestro: ['THE PHANTOM MAESTRO HAS TAKEN MY ARCHIVE\'S PAGES AND MADE THEM SING FOR HIM.', 'SILENCE IN THE HALL. THE FINAL MOVEMENT BEGINS.'],
  smudge: ['SMUDGE PAINTS OVER WHATEVER HE DOESN\'T LIKE. HE DOESN\'T LIKE ANYTHING, TONIGHT.', 'HOLD STILL. YOU\'RE RUINING THE COMPOSITION.'],
  demon: ['KARNAX, THE MAD BLADE. THE FIRES IN THE WILDS ARE HIS, AND HE HAS NO WISH TO PUT THEM OUT.', 'HE TOOK THE SKY. I\'LL TAKE EVERYTHING UNDER IT.'],
  colossus: ['THE BRASS COLOSSUS STILL KEEPS TIME FOR A FOUNDRY THAT WENT COLD CENTURIES AGO.', 'WORK. SHIFT. NEVER. ENDS.'],
  polygon: ['KING POLYGON RULES A KINGDOM OF TRIANGLES, AND HE HAS DECIDED YOU ARE THE WRONG SHAPE.', 'BOW BEFORE THE FIRST KING OF THE THIRD DIMENSION!'],
  machine: ['BEIGE.EXE HAS BEEN RUNNING SINCE THE DAY IT WAS PLUGGED IN. NOBODY HAS EVER TURNED IT OFF.', 'ACCESS DENIED. ACCESS DENIED. ACCESS DENIED.'],
  elmueno: ['DON ELMUENO. A POOR FARMER, A FATHER, A HUSBAND - AND EVERY QUARTER OF HIS STRENGTH YOU TAKE, THE MORE OF MICTLAN HE REMEMBERS.', '¡AY, AMIGO! YOU CAME ALL THIS WAY TO STAND IN AN OLD MAN\'S FIELD? THEN STAY FOR THE LAST HARVEST.'],
  wiperware: ['WIPERWARE. NO FACE OF ITS OWN - ONLY SCREENS. IT DOES NOT HATE YOU. IT HAS SIMPLY DECIDED YOU ARE A FILE THAT SHOULD NOT EXIST.', 'ERROR: USER FOUND. RUNNING FORMAT C: ... THIS WILL ONLY HURT FOREVER.'],
};

// where each warden's cutscene is set (LANDS in StoryCutScene.js)
const WARDEN_LAND = { elmueno: 'mictlan', wiperware: 'sector', knight: 'grove', kagari: 'shrine', hopple: 'hills', maestro: 'opera', smudge: 'canvas', demon: 'keep', colossus: 'foundry', polygon: 'peak', machine: 'desktop' };

/** A cutscene by id: one of CUTS, a fighter's rescue (`join:<id>`) or a warden's entrance (`warden:<boss id>`). */
export function cutById(id) {
  if (CUTS[id]) return CUTS[id];
  const [kind, ref] = id.split(':');
  if (kind === 'join') return { music: 'bgm_story_cut', shots: [{ bg: 'void', actors: [{ f: ref, x: 320, y: 262, s: 0.9, hollow: true, unhollow: 50, glow: true }], fx: ['shards', 'flash@50'], len: 80, lines: JOIN[ref] || [] }] };
  if (kind === 'warden') {
    const B = bossById(ref), W = WARDEN[ref] || ['ITS SHADOW IS ON THE ROAD AHEAD.', '...'];
    return { music: 'bgm_story_cut', shots: [{ bg: 'land:' + (WARDEN_LAND[ref] || 'dome'), fx: ['echo', 'shake@30'], lines: [[A, W[0]], [B.short, W[1]]] }] };
  }
  return null;
}

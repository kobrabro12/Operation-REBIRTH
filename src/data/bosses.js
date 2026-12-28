// BOSS FIGHTS (Trinkets > BOSS FIGHTS, src/scenes/BossFightsScene.js): the bosses, each in its own arena with
// its own hazards, each harder than the last (all open from the start - pick any), and each
// on three difficulties. The higher the difficulty, the bigger the rewards (src/scenes/BossRewardScene.js shows
// them). The bosses themselves live in their arenas: src/stage/bossBase.js + steamBossStage.js / polyBossStage.js /
// demonBossStage.js / knightBossStage.js / machineBossStage.js / smudgeBossStage.js /
// maestroBossStage.js / starBossStage.js / hoppleBossStage.js / kagariBossStage.js / elmuenoBossStage.js / wiperwareBossStage.js (the final boss).
import { addCoins } from '../progress.js';
import { recordBoss } from '../achievements.js';

// The difficulties. stocks = your lives; hp / dmg = the boss's health and how hard it hits (x its own numbers);
// speed = how fast it attacks (shorter pauses, quicker wind-ups); coins = x the boss's coins.
export const TIERS = [
  { name: 'NORMAL', color: 0x5ad86a, stocks: 3, hp: 1.0, dmg: 1.0, speed: 1.0, coins: 1 },
  { name: 'HARD', color: 0xffa83a, stocks: 2, hp: 1.35, dmg: 1.25, speed: 1.25, coins: 2.5 },
  { name: 'NIGHTMARE', color: 0xff3a5a, stocks: 1, hp: 1.75, dmg: 1.5, speed: 1.5, coins: 5 },
];
// a repeat win pays this much of the coins (the first win on each difficulty pays them in full, and a bonus)
export const REPEAT_PAY = 0.4;
// the first win on a difficulty pays this much extra
export const FIRST_BONUS = 1.0;

// The bosses, easiest first. hp = health on NORMAL; coins = what a NORMAL win pays; stage = its arena (stages.js);
// trophy = the TROPHY HALL trophy for beating it on NIGHTMARE (TROPHY_GOALS in achievements.js).
export const BOSSES = [
  { id: 'colossus', name: 'THE CLOCKWORK COLOSSUS', short: 'THE COLOSSUS', title: 'THE CLOCKWORK GUARDIAN OF THE FOUNDRY', stage: 'brass-foundry', arena: 'BRASS FOUNDRY', hp: 300, coins: 120, color: 0xe0a040, trophy: 'brass-heart',
    blurb: 'A STEAM-DRIVEN GIANT OF BRASS AND RIVETS,\nBUILT TO GUARD THE FOUNDRY. ITS FURNACE\nHEART OVERHEATS - THAT IS WHEN IT BREAKS.',
    taunts: ['TICK. TOCK. YOUR TIME IS UP.', 'MAINTENANCE COMPLETE. PEST REMOVED.', 'YOU WERE NEVER BUILT FOR THIS.'],
    // the death card when you lose (src/ui/deathCard.js): its quote by the form it was in when it beat you, and the phase marks on the progress line ([fraction of the fight, name])
    card: { marks: [[0.5, 'OVERDRIVE'], [0.8, 'CORE BROKEN']], quotes: { base: 'TICK... TOCK. I WAS WOUND BEFORE YOUR GRANDFATHER WAS BORN. I WILL BE TICKING LONG AFTER YOU.', rage: 'PRESSURE RISING. TEMPERATURE RISING. YOUR CHANCES? FALLING.', broken: 'CRACKED, LEAKING, HALF MY GEARS ON THE FLOOR... AND STILL I OUTLASTED YOU.', gotcha: 'NOW I\'VE GOTCHA. NEXT TIME, MIND THE CLOCK.' } },
    hazards: 'PIPE BURSTS / CRANE DROPS' },
  { id: 'polygon', name: 'KING POLYGON', short: 'KING POLYGON', title: 'RULER OF THE 64-BIT SKY', stage: 'polygon-peak', arena: 'POLYGON PEAK', hp: 360, coins: 180, color: 0x5ad8ff, trophy: 'golden-cartridge',
    blurb: 'THE LOW-POLY RULER OF A 64-BIT SKY, A\nCROWNED HEAD AND TWO GIANT HANDS. HIT\nTHE HEAD. NEAR THE END, HE BATS IT AT YOU.',
    taunts: ['GAME OVER! INSERT ANOTHER CHALLENGER!', 'NOT EVEN ONE FRAME OF RESISTANCE.', 'TOO FEW POLYGONS. TOO MUCH CONFIDENCE.'],
    // the death card when you lose (src/ui/deathCard.js): its quote by the form it was in when it beat you, and the phase marks on the progress line ([fraction of the fight, name])
    card: { marks: [[0.5, 'OVERCLOCKED'], [0.7, 'BATTER UP']], quotes: { base: 'EVERY KING NEEDS A SUBJECT TO STEP ON. THANK YOU FOR VOLUNTEERING.', rage: 'MY POLYGONS ARE SHARP. MY FRAMERATE IS SHARPER. YOU? NEITHER.', low: 'STRIKE THREE. YOU\'RE OUT. THE CROWD GOES... NOWHERE. IT IS JUST ME.', legend: 'A LEGEND NEEDS A STORY. YOURS ENDS HERE - IN 64 GLORIOUS BITS.' } },
    hazards: 'PYLON ZAPS / QUAKE RINGS' },
  { id: 'demon', name: 'KARNAX, THE MAD BLADE', short: 'KARNAX', title: 'THE MAD BLADE', stage: 'burning-keep', arena: 'THE BURNING KEEP', hp: 430, coins: 260, color: 0xff3a2a, trophy: 'mad-blade',
    blurb: 'A HORNED DEMON WITH A GRIN TOO WIDE AND\nA SWORD TOO BIG. AT HALF HEALTH HE GOES\nMAD - NEAR THE END HE BREAKS HIS CHAINS.',
    taunts: ['HA! HA HA! IS THAT ALL?!', 'COME BACK! I WAS JUST STARTING TO HAVE FUN!', 'YOUR SCREAMS ARE MUSIC, LITTLE ONE.'],
    // the death card when you lose (src/ui/deathCard.js): its quote by the form it was in when it beat you, and the phase marks on the progress line ([fraction of the fight, name])
    card: { marks: [[0.5, 'MAD'], [0.72, 'UNCHAINED']], quotes: { base: 'HA! I HAVEN\'T EVEN DRAWN BLOOD YET - AND YOU\'RE ALREADY ON THE FLOOR!', rage: 'THE MADNESS SANG AND YOU DANCED SO BADLY. HA! HA HA HA!', unchained: 'YOU BROKE MY CHAINS FOR ME. HOW KIND. NOW BURN WITH THE REST OF THE KEEP!' } },
    hazards: 'CATAPULT STONES / BRAZIER FLARES' },
  { id: 'knight', name: 'THORNWARD, THE ROOTBOUND KNIGHT', short: 'THORNWARD', title: 'GUARDIAN OF THE ELDER GROVE', stage: 'elder-grove', arena: 'THE ELDER GROVE', hp: 480, coins: 340, color: 0x6ae060, trophy: 'verdant-helm',
    blurb: 'A HOLLOW KNIGHT BOUND BY ROOTS. HIS ARMOUR\nCAN\'T BE HURT - HIT HIS SOUL WHEN IT COMES\nOUT TO TAUNT YOU. BELOW 25% HE GOES BERSERK.',
    taunts: ['NYAH! TOO SLOW! TOO SLOW!', 'THE ROOTS WILL KEEP YOU NOW.', 'HEHEHE - BETTER LUCK NEXT SEASON!'],
    // the death card when you lose (src/ui/deathCard.js): its quote by the form it was in when it beat you, and the phase marks on the progress line ([fraction of the fight, name])
    card: { marks: [[0.5, 'IN BLOOM'], [0.75, 'BERSERK']], quotes: { bloom: 'SO MANY FLOWERS AND YOU STILL HIT THE ARMOUR! HEHEHE - THE GROVE SAYS THANK YOU FOR THE COMPOST.', base: 'NYAH! YOU HIT THE ARMOUR AGAIN, DIDN\'T YOU? EVERYBODY HITS THE ARMOUR.', rage: 'THE HELM IS OPEN AND STILL YOU COULDN\'T CATCH ME. THE GROVE KEEPS YOU NOW.' } },
    hazards: 'THORN ROOTS / SPORE BURSTS' },
  { id: 'machine', name: 'BEIGE.EXE, THE OLD MACHINE', short: 'BEIGE.EXE', title: 'THE COMPUTER THAT WILL NOT SHUT DOWN', stage: 'desktop', arena: 'THE DESKTOP', hp: 640, coins: 420, color: 0x30c8b0, trophy: 'golden-floppy',
    blurb: 'A SNOBBY 90S COMPUTER THAT NEVER SHUT\nDOWN. NEAR THE END IT DIALS UP AND GOES\nONLINE. HIT ITS SCREEN WHEN IT FREEZES.',
    taunts: ['PLAYER HAS PERFORMED AN ILLEGAL OPERATION AND WILL BE SHUT DOWN.', 'ARE YOU SURE YOU WANT TO QUIT?  ...TOO LATE.', 'PRESS ANY KEY TO CONTINUE LOSING.'],
    // the death card when you lose (src/ui/deathCard.js): its quote by the form it was in when it beat you, and the phase marks on the progress line ([fraction of the fight, name])
    card: { marks: [[0.5, 'FATAL EXCEPTION'], [0.65, 'MUSIC TRAY'], [0.8, 'ONLINE']], quotes: { online: 'YOU HAVE BEEN UNSUBSCRIBED. FROM LIFE.', base: 'YOUR PROGRAM HAS STOPPED RESPONDING. HOW... PRIMITIVE.', rage: 'A BLUE SCREEN IS A BADGE OF HONOUR. YOU HAVE NO SCREEN AT ALL.', low: 'I PLAYED YOU OUT WITH MY FAVOURITE TRACK. IT WAS ON SHUFFLE. YOU WERE NOT.' } },
    hazards: 'POP-UPS / DIAL-UP' },
  { id: 'smudge', name: 'SMUDGE, THE LITTLE MASTER', short: 'SMUDGE', title: 'THE KID WHO REPAINTS THE WORLD', stage: 'blank-canvas', arena: 'THE BLANK CANVAS', hp: 680, coins: 560, color: 0xff2a6a, trophy: 'golden-brush',
    blurb: 'A NINE-YEAR-OLD ART PRODIGY WITH A BUCKET\nON HIS HEAD. EVERY FEW ATTACKS HE REPAINTS\nHIMSELF - AND THE WORLD - IN A NEW STYLE.',
    taunts: ['I\'M PUTTING YOU ON THE FRIDGE!', 'SIGNED: SMUDGE. AGE NINE. MASTERPIECE.', 'NEEDS MORE COLOUR. AND MORE WINNING.'],
    // the death card when you lose (src/ui/deathCard.js): its quote by the form it was in when it beat you, and the phase marks on the progress line ([fraction of the fight, name])
    card: { marks: [[0.5, 'MASTERPIECE MODE'], [0.7, 'ACTION PAINTING']], quotes: { sketch: 'YOU WERE JUST A ROUGH SKETCH ANYWAY. I\'LL ERASE YOU LATER.', pop: 'KA-POW! THAT\'S YOU! THAT SOUND WAS YOU LOSING!', cubist: 'I PAINTED YOU FROM EVERY SIDE AT ONCE. ALL OF THEM LOST.', starry: 'OOOH, PRETTY! YOU LOOK SO NICE ALL SWIRLY AND DEFEATED.', splatter: 'SPLAT! SPLAT! SPLAAAT! ...MOOOM, I MADE A MESS. IT\'S THEM.', artoff: 'NO FAIR! YOU\'RE GROWN-UP! ...WAIT, I WON?! THE REAL ARTIST IS ME!' } },
    tip: 'HIT HIM WHILE HE REPAINTS HIMSELF - WET PAINT TAKES MORE DAMAGE.',
    hazards: 'DRIPS / SPILLS' },
  { id: 'maestro', name: 'THE PHANTOM MAESTRO', short: 'THE PHANTOM', title: 'HE HAUNTS THE GRAND OPERA', stage: 'grand-opera', arena: 'THE GRAND OPERA', hp: 480, coins: 700, color: 0xd03050, trophy: 'golden-baton',
    blurb: 'A MASKED GHOST WHO HAUNTS THE OPERA.\nHE SPLITS INTO ILLUSIONS, SINGS GHOST\nNOTES, CALLS HANDS UP FROM THE STAGE.',
    taunts: ['THE CURTAIN FALLS. ON YOU.', 'BOX FIVE WILL ALWAYS BE MINE.', 'THE AUDIENCE DEMANDS AN ENCORE - OF YOUR DEFEAT!'],
    // the death card when you lose (src/ui/deathCard.js): its quote by the form it was in when it beat you, and the phase marks on the progress line ([fraction of the fight, name])
    card: { marks: [[0.5, 'THE MASK SLIPS'], [0.7, 'THE FINAL ACT']], quotes: { base: 'THE OPERA IS MINE. EVERY SEAT, EVERY SHADOW... AND NOW, YOU.', rage: 'YOU SAW MY FACE. NOW NO ONE WILL EVER SEE YOURS AGAIN.', low: 'A FINALE NEEDS A FALLEN HERO. HOW KIND OF YOU TO VOLUNTEER.' } },
    tip: 'IN HIS MASQUERADE, ONLY THE REAL ONE WEARS A ROSE - HIT HIM AND THE ACT BREAKS. GHOST NOTES POP IF YOU HIT THEM. WHEN THE BOARDS GLOW BLUE, MOVE.',
    hazards: 'SANDBAGS / TRAPDOOR SMOKE' },
  { id: 'stareater', name: 'VESPERION, THE STAR-EATER', short: 'VESPERION', title: 'HE SWALLOWS THE SKY', stage: 'star-observatory', arena: 'THE OBSERVATORY', hp: 760, coins: 860, color: 0xb48aff, trophy: 'stolen-star',
    blurb: 'A TITAN WHO HAS EATEN EVERY STAR BUT\nYOURS. NOTHING TOUCHES HIM - BUT HIT HIS\nFALLEN STARS AND THEY FLY HOME TO HIS HEART.',
    taunts: ['ANOTHER LIGHT GOES OUT.', 'I HAVE EATEN SUNS. YOU WERE A CANDLE.', 'THE SKY IS MINE. NOW, SO ARE YOU.'],
    // the death card when you lose (src/ui/deathCard.js): its quote by the form it was in when it beat you, and the phase marks on the progress line ([fraction of the fight, name])
    card: { marks: [[0.5, 'THE CORRUPTED HEART'], [0.75, 'THE STAR KING']], quotes: { base: 'YOU STRUCK THE VOID AND THE VOID DID NOT EVEN NOTICE. LOOK UP NEXT TIME. LOOK AT THE STARS.', rage: 'MY HEAD IS NOTHING. THE SKY WAS NEVER IN MY HEAD.', heart: 'YOU CLIMBED INSIDE ME. BRAVE. NOW YOU ARE ONE MORE SKULL ON MY TONGUE.', crown: 'I SPUN MY OWN HEAD AND CROWNED IT. WHAT DID YOU EXPECT TO DO AGAINST A KING?', low: 'SO CLOSE. I FELT THE STARS STIRRING IN MY HEART. THEY WILL NEVER COME HOME NOW.' } },
    tip: 'YOUR HITS CAN\'T TOUCH HIM. HIT THE FALLEN STARS - THEY FLY INTO HIS HEART. AT HALF HIS HEAD FALLS: JUMP INTO ITS MOUTH. INSIDE, HIT THE HEART\'S BIG EYE AND JUMP ITS FLATLINE SPIKES. CROWNED, HIT HIS CHEST WOUND - HARDEST WHILE HE POWERS UP.',
    hazards: 'METEOR SHOWERS / SOLAR FLARES' },
  { id: 'hopple', name: 'HOPPLE, THE FRIEND WHO STAYED', short: 'HOPPLE', title: 'THE MASCOT OF A GAME NOBODY RELEASED', stage: 'happy-hills', arena: 'HAPPY HILLS', hp: 700, coins: 900, color: 0xff3a3a,
    blurb: 'THE CHEERFUL RABBIT FROM A LOST 1994\nCARTRIDGE, PLAYED BACK OFF AN OLD TAPE.\nHIS EYES ARE NOT ALWAYS CARTOON EYES.',
    taunts: ['YOU CAN STAY HERE WITH ME. FOREVER.', 'GAME OVER! LET\'S PLAY AGAIN! AND AGAIN! AND AGAIN!', 'NOBODY EVER LEAVES HAPPY HILLS.'],
    // the death card when you lose (src/ui/deathCard.js): its quote by the form it was in when it beat you, and the phase marks on the progress line ([fraction of the fight, name])
    card: { marks: [[0.5, 'LOST BUILD']], quotes: { base: 'HOPPLE WINS! DON\'T WORRY, FRIEND. YOU HAVE INFINITE CONTINUES NOW.', lost: 'YOU SHOULD HAVE TURNED THE TAPE OFF WHEN IT TOLD YOU TO.' } },
    tip: 'HIT HIS BIG HEAD. MOVE OFF THE RED X\'S BEFORE THE TEST CARD ENDS. POP HIS LETTERS AND LIFE HEADS. WHEN THE LIGHTS GO OUT, GET UP ON A ? BLOCK.',
    hazards: 'STATIC / TRACKING ROLLS' },
  { id: 'kagari', name: 'KAGARI, THE MASK HUNTER', short: 'KAGARI', title: 'THE DEVIL HUNTER WITH ELEVEN FACES', stage: 'neon-rooftop', arena: 'THE NEON ROOFTOP', hp: 640, coins: 960, color: 0xff2a4a,
    blurb: 'A DEVIL HUNTER ON A ROOFTOP IN THE RAIN.\nTEN DEMON MASKS AND ONE BRICK - AND\nTHE ONE HE WEARS DECIDES HOW HE FIGHTS.',
    taunts: ['TOO SLOW. THE FOX SAW THAT COMING.', 'ANOTHER DEVIL FOR THE BELT.', 'GO HOME. IT\'S RAINING.'],
    // the death card when you lose (src/ui/deathCard.js): its quote by the mask / form it was in when it beat you, and the phase marks on the progress line ([fraction of the fight, name])
    card: { marks: [[0.25, 'HIT LIKE A BRICK'], [0.5, 'THE FOURTH MASK'], [0.75, 'CLASH']], quotes: {
      base: 'NO MASK. JUST ME. AND THAT WAS ENOUGH.',
      fox: 'THE FOX LIES. YOU BELIEVED IT. THAT\'S ON YOU.',
      shark: 'YOU NEVER SEE THE SHARK. YOU ONLY SEE THE FIN - AND THEN IT\'S OVER.',
      oni: 'THE DEMON DOESN\'T DO SUBTLE.',
      tengu: 'THE CROW SAW YOU FROM THE SKY BEFORE YOU EVER SAW ME.',
      kumo: 'STUCK? THAT\'S THE POINT OF A WEB.',
      hollow: 'THAT MASK HAS NO FACE. NOW NEITHER DO YOU.',
      hlb: 'THEY CALL THAT ONE HIT LIKE A BRICK. NOW YOU KNOW WHY.',
      raijin: 'YOU CAN\'T OUTRUN WEATHER.',
      doku: 'BREATHE IN. NO - ALL THE WAY IN.',
      yami: 'THE VOID DOESN\'T HATE YOU. IT JUST WANTS YOU CLOSER.',
      neon: 'THE NEON DEVIL ALWAYS FINDS ITS WAY HOME. TONIGHT IT WENT THROUGH YOU.',
      kaiju: 'SIX BLADES. SIX PATHS. YOU WALKED NONE OF THEM. NOBODY SEES THE FOURTH MASK TWICE.' } },
    tip: 'WATCH HIS MASK: FOX = HIT THE WISPS, SHARK = KEEP MOVING OFF THE FIN, DEMON / SPIDER = GET OUT FROM UNDER HIM, CROW = DON\'T GET DRAGGED INTO THE WIND, CURSED = MOVE OFF THE PURPLE MARKS AND JUMP OR DUCK THE GAZE. THUNDER = GET OFF THE YELLOW MARKS. POISON = STAY OUT OF THE GREEN. VOID = RUN FROM THE HOLE. HLB IS SLOW - WAIT OUT THE WIND-UP, THEN PUNISH HIM WHILE HIS BLADE IS STUCK IN THE ROOF. HIT HIS FACE WHILE HE SWAPS. AS THE KAIJU, HIT THE CORE - HARDEST WHILE IT CHARGES.',
    hazards: 'NEON SIGNS / STEAM VENTS' },
  { id: 'elmueno', name: 'DON ELMUENO', short: 'DON ELMUENO', title: 'THE LAST HARVEST', stage: 'road-to-mictlan', arena: 'THE ROAD TO MICTLAN', hp: 900, coins: 1100, color: 0xff9a1a,
    blurb: 'A POOR SKELETON FARMER HOME FOR THE DAY\nOF THE DEAD. EVERY QUARTER OF HIS LIFE HE\nGROWS STRONGER - ALL THE WAY TO MICTLAN.',
    taunts: ['¡AJUA! THE OLD MAN STILL HAS IT!', 'COME BACK NEXT YEAR, AMIGO. I\'LL SAVE YOU A PLATE.', 'THE HARVEST IS IN. AND YOU WERE IT.'],
    // the death card when you lose (src/ui/deathCard.js): its quote by the act it beat you in, and the act marks on the progress line
    card: { marks: [[0.25, 'EL LUCHADOR'], [0.5, 'THE MARIGOLD BRIDGE'], [0.75, 'LORD OF MICTLAN']], quotes: {
      milpa: 'FORTY YEARS I WORKED THIS FIELD. YOU THOUGHT ONE AFTERNOON WOULD BE ENOUGH?',
      fiesta: 'THE FIESTA ISN\'T OVER UNTIL THE OLD MAN SAYS IT\'S OVER. ¡ARRIBA!',
      bridge: 'THE MARIGOLDS LIGHT THE WAY HOME. NOT FOR YOU. NOT TONIGHT.',
      mictlan: 'DOWN HERE, I AM KING. UP THERE, I WAS JUST A FARMER. ...I LIKE IT DOWN HERE.' } },
    tip: 'FOUR ACTS - HE CHANGES EVERY QUARTER OF HIS HEALTH. FROM ACT II HE FLIPS BETWEEN THE LIVING AND THE DEAD (THE TAB UNDER HIS BAR SAYS WHICH): ONLY THE WORLD SHOWING CAN HURT YOU - FAINT THINGS ARE HARMLESS UNTIL HE FLIPS. PUNISH HIM WHEN HE\'S DIZZY AFTER A MISSED HEADBUTT OR GRAB. ON THE BRIDGE, WATCH FOR RED CRACKS. IN MICTLAN, SMASH THE SKELETONS FAST.',
    hazards: 'CALAVERA RAIN / CANDLE FLARES' },
  { id: 'wiperware', name: 'WIPERWARE, THE LAST PROCESS', short: 'WIPERWARE', title: 'THE LAST PROCESS', stage: 'sector-zero', arena: 'SECTOR ZERO', hp: 1500, coins: 1200, color: 0xff2a2a, final: true,
    blurb: 'THE FINAL BOSS. A DYING COMPUTER WITH A\nHUMAN HEART. HE DELETES WHATEVER HE\nTOUCHES - AND AT THE END, EVERYTHING.',
    taunts: ['YOUR FILES HAVE BEEN DELETED. ALL OF THEM. :)', 'SPACE FREED UP: ONE USER.', 'HOPE IT WASN\'T ANYTHING IMPORTANT.'],
    // the death card when you lose (src/ui/deathCard.js): its quote by the phase it beat you in, and the phase marks on the progress line
    card: { marks: [[0.35, 'FORMAT C:'], [0.7, 'FULL SYSTEM WIPE'], [0.9, 'DECAY']], quotes: { base: 'YOU WERE TAKING UP A LITTLE TOO MUCH SPACE. I TIDIED.', format: 'I SHOWED YOU MY HEART. YOU STILL MISSED IT. HOW EMBARRASSING.', wipe: 'WIPE COMPLETE. 0 FILES REMAINING. 0 USERS REMAINING. :)', decay: 'WELCOME TO THE RECYCLE BIN. THEY\'VE BEEN WAITING FOR YOU.' } },
    tip: 'HIT HIS SCREEN - HARDEST WHEN HIS FIST IS STUCK AND HE LEANS IN. FROM FORMAT C: ON HIT HIS HEART. CLOSE POP-UPS BY HITTING THEM; GET OFF THE BAR BEFORE IT DELETES THE BOARD. IN THE WIPE, BEAT HIM BEFORE THE BAR HITS 100%. IN DECAY MODE, ESCAPE THE CHOIR\'S RING THROUGH ITS GAP.',
    hazards: 'POP-UPS / SCAN LINES' },
];
// SECRET BOSSES: never on the BOSS FIGHTS screen, in BOSS RUSH, CLASSIC or MONSTER HUNTER - you find them.
// HANZ & $@L: poke him enough in the LOST shop (LostScene.settle) and he fights you on his own desk
// (src/stage/hanzBossStage.js + hanzCinema.js); `from` = the scene a win or a quit goes back to.
export const SECRET_BOSSES = [
  { id: 'hanz', name: 'HANZ & $@L, THE TRUE SHOPKEEPER', short: 'HANZ & $@L', title: 'THE TRUE SHOPKEEPER', stage: 'hanz-desk', arena: 'HIS DESK', hp: 720, coins: 1000, color: 0xff3a46, secret: true, from: 'Lost', lives: 3,   // (lives: your lives against him, whatever the difficulty)
   
    blurb: 'ONE MAN, TWO HALVES, NO FACE. HE FIGHTS\nYOU ON HIS OWN DESK: POLYGONS, INK,\nNOTHING AT ALL - AND THEN THE STARS.',
    taunts: ['HAHAHA! THANK YOU, COME AGAIN!', 'NO REFUNDS. NO RETURNS. NO YOU.', 'THE SHOP ALWAYS WINS.'],
    // the death card when you lose (src/ui/deathCard.js): its quote by the world he beat you in, and the act marks on the progress line
    card: { marks: [[0.28, 'THE DRAWN ROOM'], [0.54, 'NOTHING UNDER THE MASK'], [0.78, 'THE TRUE FACE']], quotes: {
      poly: 'BEHOLD! FEWER POLYGONS, MORE STYLE. ...AND ONE LESS CUSTOMER.',
      drawn: 'I DREW YOU A LITTLE SMALLER. THEN I RUBBED YOU OUT.',
      void: 'YOU SAW WHAT\'S UNDER THE MASK. NOW YOU\'RE PART OF IT.',
      stars: 'MAKE A WISH, CUSTOMER. ...TOO LATE.' } },
    tip: 'HIT HIS HEAD - JUMP FROM THE TILL OR THE SLAB. JUMP HIS SLAM\'S SHOCKWAVES; GET ON A LEDGE WHEN THE WHALE COMES. EACH CLOCK RING HAS ONE GAP. AT THE END: GET UNDER HIS SUPERNOVA, FIND THE GAP IN EVERY RING, AND RUN FROM THE BLACK HOLE.',
    hazards: 'NONE - JUST HIM' },
];

/** The boss with this id (a BOSSES or SECRET_BOSSES entry). */
export const bossById = (id) => BOSSES.find((b) => b.id === id) || SECRET_BOSSES.find((b) => b.id === id);

// what you've beaten, saved in this browser: { [bossId]: { won: [n, n, n] (wins per difficulty), best: [frames...] } }
const KEY = 'rebirth.bosses';
let save = {};
try { save = JSON.parse(localStorage.getItem(KEY) || '{}') || {}; } catch (e) { save = {}; }
const store = () => { try { localStorage.setItem(KEY, JSON.stringify(save)); } catch (e) { /* storage unavailable */ } };
const rec = (id) => (save[id] = save[id] || { won: [0, 0, 0], best: [0, 0, 0] });

/** How many times a boss has been beaten on a difficulty (0 = never). */
export function bossWins(id, tier) { return (save[id] && save[id].won[tier]) || 0; }
/** The fastest win on a difficulty, in frames (0 = none yet). */
export function bossBest(id, tier) { return (save[id] && save[id].best[tier]) || 0; }
/** Whether a boss can be fought: every one is open from the start (they used to unlock in order). */
export function bossOpen(i) { return !!BOSSES[i]; }
/** Whether a boss's arena has been opened for ordinary matches (by beating the boss on HARD or NIGHTMARE). */
export function arenaOpen(bossId) { return bossWins(bossId, 1) + bossWins(bossId, 2) > 0; }

/**
 * Pays out a boss fight that was won and remembers it: coins (more for each difficulty; a first win pays in
 * full plus a bonus, a repeat less), on a first HARD/NIGHTMARE win the arena opens for ordinary matches, and a
 * NIGHTMARE win earns its trophy (via the trophy check in achievements.js - recordBoss). Returns the reward lines
 * for the reward screen: [{ text, coins?, kind }].
 */
export function claimBossRewards(id, tier, frames) {
  const B = bossById(id), T = TIERS[tier], r = rec(id), first = !r.won[tier], out = [];
  const arenaWasOpen = arenaOpen(id);
  const base = Math.round(B.coins * T.coins * (first ? 1 : REPEAT_PAY));
  out.push({ kind: 'coins', text: T.name + ' VICTORY', coins: base });
  if (first) out.push({ kind: 'coins', text: 'FIRST ' + T.name + ' WIN BONUS', coins: Math.round(B.coins * T.coins * FIRST_BONUS) });
  const fast = frames < 60 * 90;                                        // under a minute and a half
  if (fast) out.push({ kind: 'coins', text: 'SPEED KILL (UNDER 1:30)', coins: Math.round(B.coins * 0.25 * T.coins) });
  const newBest = !r.best[tier] || frames < r.best[tier];
  r.won[tier]++; if (newBest) r.best[tier] = frames;
  store();
  if (tier >= 1 && !arenaWasOpen) out.push({ kind: 'unlock', text: 'ARENA UNLOCKED: ' + B.arena + ' (PLAY IT IN VS)' });
  if (newBest && !first) out.push({ kind: 'record', text: 'NEW BEST TIME' });
  const pay = out.reduce((n, o) => n + (o.coins || 0), 0); addCoins(pay);
  recordBoss(id, tier);                                                 // (the NIGHTMARE trophies are checked from this)
  return out;
}
// THE RESULTS' GRADE (BossReward after a win, in the spirit of old cartoon run-and-gun results screens): points for
// each line, out of 100 - the time against par (`par` seconds on NORMAL, longer as the boss gets tougher), lives kept,
// damage taken, weak-spot hits, Limits fired and the difficulty - then the letter
const GRADE = { par: 120, slow: 2.5, time: 25, lives: 25, hurt: 20, hurtPer: 12, weak: 10, limits: 5, perLimit: 2.5, skill: [3, 8, 15] };
// the letters (best first) and the score each needs; S only on NIGHTMARE without losing a life
const LETTERS = [['S', 94], ['A+', 88], ['A', 80], ['A-', 74], ['B+', 68], ['B', 60], ['B-', 54], ['C+', 48], ['C', 40], ['C-', 34], ['D+', 28], ['D', 20], ['D-', 0]];
/**
 * Grades a won boss fight (R = BossReward's data.boss). Returns { grade, score, rows } - rows are the results lines:
 * { label, value (the text), have, max (for counting up), pts }.
 */
export function bossGrade(R) {
  const T = TIERS[R.tier], par = GRADE.par * T.hp * 60, lives = (R.lives || 0) + (R.falls || 0) || 1, kept = Math.max(0, lives - (R.falls || 0));
  const tPts = R.time <= par ? GRADE.time : Math.max(0, GRADE.time * (1 - (R.time - par) / (par * (GRADE.slow - 1))));
  const rows = [
    { label: 'TIME', value: clock(R.time) + ' / ' + clock(par), pts: tPts },
    { label: 'LIVES KEPT', value: kept + ' / ' + lives, pts: GRADE.lives * kept / lives },
    { label: 'DAMAGE TAKEN', value: (R.taken || 0) + '%', pts: Math.max(0, GRADE.hurt - (R.taken || 0) / GRADE.hurtPer) },
    { label: 'WEAK SPOT HITS', value: String(R.weak || 0), pts: Math.min(GRADE.weak, R.weak || 0) },
    { label: 'LIMITS FIRED', value: String(R.limits || 0), pts: Math.min(GRADE.limits, (R.limits || 0) * GRADE.perLimit) },
    { label: 'SKILL LEVEL', value: T.name, stars: R.tier + 1, pts: GRADE.skill[R.tier] },
  ];
  for (const r of rows) if (!Number.isFinite(r.pts)) r.pts = 0;                      // (missing numbers never break the grade)
  const score = Math.round(rows.reduce((n, r) => n + r.pts, 0));
  const ok = (L) => L !== 'S' || (R.tier === 2 && !R.falls);
  const grade = (LETTERS.find(([L, need]) => score >= need && ok(L)) || ['D-'])[0];
  return { grade, score, rows };
}
/** Remembers a grade if it's the best yet for that boss and difficulty; returns true if it is. */
export function recordGrade(id, tier, grade) {
  const r = rec(id), order = LETTERS.map((l) => l[0]); r.grade = r.grade || ['', '', ''];
  const better = !r.grade[tier] || order.indexOf(grade) < order.indexOf(r.grade[tier]);
  if (better) { r.grade[tier] = grade; store(); }
  return better;
}
/** The best grade on a difficulty ('' = none yet). */
export function bestGrade(id, tier) { return (save[id] && save[id].grade && save[id].grade[tier]) || ''; }
/** m:ss for a number of frames. */
export function clock(frames) { const s = Math.floor(frames / 60); return Math.floor(s / 60) + ':' + String(s % 60).padStart(2, '0'); }

# Operation REBIRTH — Design

How the game works **right now**, written from the code. When code and this doc disagree, the code wins:
fix the doc. Sections marked **(decide)** are open design questions, not settled rules.

Units: everything runs at a fixed 60 ticks per second. Speeds are pixels per tick, times are ticks
(60 = 1 second), damage is %.

---

## 1. The match

| | |
|---|---|
| Players | 2–4. Player 1 is keyboard/touch (plus a pad); extra pads join on the setup screen; CPUs fill the rest. |
| View | 640×360, pixel art, camera zooms to keep every fighter on screen. |
| Modes | **Stock** (default 3 lives), **Timed Battle** (default 3 min, score = KOs − falls), **Stamina** (150 HP, KO at 0), **Training** (dummy, no KOs counted). |
| KO | Crossing a blast line: x < −600 or > 600, y < −380 (top) or > 320 (bottom). |
| Win | Stock/Stamina: last fighter standing ("GAME!"). Timed: best KOs − falls, ties go to lower %. |
| Start | "3, 2, 1, GO!" countdown (200 ticks). |

## 2. Damage and knockback

Every hit has `dmg`, `angle`, `base` and `growth`.

- **Damage** is added to the target's %, capped at 999. Cursed attackers deal ×0.7 (rounded, min 1).
- **Knockback** = `(base + growth × % / 100) / weight`, using the target's % *after* the hit.
  Stamina mode uses `40 + 50 × (HP lost / max HP)` in place of %, so low HP launches harder.
- **Angle**: 0 = straight forward, 90 = up, >90 = backwards, <0 = down (spikes).
  Spiking a grounded target pops them up at half strength.
- **Hitstun** = 4 ticks per unit of knockback (min 8), or the move's own `stun` value.
  Knockback above 6 makes the target tumble.
- **Hitstop** (freeze on impact) = 3 + dmg/2.5 ticks, max 14, applied to both fighters for melee hits.
- Launch speed decays by 0.075 per tick, and gravity is reduced to 35% while flying from a hit.
- Each swing gets a fresh attack id, so a hitbox hits each target at most once per swing.
  Multi-hit moves start a new id for each hit window.
- Getting hit refunds your double jump, up-special and air dodge.

## 3. Movement

Shared physics: gravity 0.42, max fall 6.5, fast fall 9.5. Per-fighter values (in the fighter's def):
`walkSpeed`, `runAccel`, `groundFriction`, `airSpeed`, `airAccel`, `airFriction`, `jumpV`, `shortHopV`,
`doubleJumpV`, `weight`.

- Jumpsquat 4 ticks; tap = short hop, hold = full jump; one double jump.
- Platforms: the main stage is solid; clouds/ledges are pass-through (hold down to drop).
- Inputs are buffered for 7 ticks, so an early press fires as soon as the fighter can act.
- A direction tapped within 6 ticks before attack = a smash attack (where the fighter has one).

## 4. Defence

- **Shield** (L): 60 HP, drains by 1.3 × the blocked damage, regenerates 0.12 per tick when not shielding.
  It breaks at 0 and leaves you dizzy for about 2.5 s. Blocking pushes you back and gives brief shield stun.
- **Roll / spot dodge** (L + direction on the ground) and **air dodge** (L in the air): intangible frames.
- **Ledges**: falling or recovering next to the main stage's edge grabs it. The first grab gives brief invincibility.
  From the ledge: toward the stage or up = climb, jump = jump up, attack = climb with an attack (7%),
  shield = roll onto the stage, away or down = let go.

## 5. Grabs and throws

Grab (I) only catches grounded targets. Throw by direction: forward, back, up, down; each fighter defines
throw damage and launch in `moves.throws`. Grabs ignore shields.

## 6. Limit (super)

- Every fighter has a Limit gauge (max 100) that fills by the damage **taken**. It doesn't fill while you're
  using your Limit. "LIMIT READY!" pops up when it's full; press O.
- In a boss fight a Limit also lands on the boss: when it ends (and the boss can be hurt) the boss loses 10% of its health, minus whatever the Limit already hit it for (`BOSS_SUPER`, `stepBossSupers` in MatchScene, `superHit` in bossBase.js).
- The game freezes for 34 ticks (cinematic) and only the user moves. Other fighters' projectiles vanish.
- Limit types: `beam` (Soul Summoner, 50% total), `undertow` (Mr Wake, 45%), `blade` (Lacy).

## 7. Items

They drop every 10–16 s (first at 7 s), max 2 on screen, and disappear after 15 s (blinking for the last 2.5 s).
Walk over one to use it.

| Item | Effect |
|---|---|
| Soul Heart | −25% (or +25 HP in Stamina) |
| Limit Orb | +50 Limit |
| Cursed Skull | 8 s curse: ×0.6 speed, ×0.7 damage dealt |
| Mystery Box | a gift box: opens into a random item, or TA-DA! - a burst of cards that hits every foe within 90 px (10%, `MYSTERY` in items.js) |

## 8. Stages

Each stage has solid ground, pass-through platforms, spawn points, music, an announcer line, and **hazards**.
Most stages run their hazards through one shared rhythm (`HazardCycle`): one at a time, 10–14 s after the previous one ends
(the first comes 7–11 s in), each announced by a flashing CAUTION banner for 1.5 s. Sky Sanctum's lightning and Neon
Arcade's hazards use their own timers in the same spirit. Hazards can be turned off on the setup screen.

| Stage | Layout | Hazards |
|---|---|---|
| Sky Sanctum | flat island, 3 cloud ledges | lightning (warning flash, then strike) |
| Verdant Spires | jungle rock spires, shelf, temple roof, crag | geysers; rolling boulders |
| Gravemoon Bridge | stone bridge over a chasm, gargoyles | gargoyle gaze; bat swarms; breakable lantern sets the bridge on fire |
| Neon Arcade | giant arcade control panel | pixel wave, spin dash, block drop, invader raid |
| The Scrapyard | LIMIT's junkyard at night under the Neon District's overpass: a wall of crushed cars, a wrecked car roof and a stack of tyres as ledges, the crane's girder up top; neon signs, floodlights, junk heaps. Music "Redline Rattle" (152 BPM, revving saws over distorted guitar) | THE CRUSHER (a hydraulic press slams down on one side after a warning: 18%); THE MAGNET (the crane's electromagnet sweeps across, lifting fighters and dropping scrap: 7% a piece); LOOSE BLADE (a giant saw blade breaks loose and rolls across the floor: 13%, jump it) |
| Elderwood Hollow | mossy root at a world tree; day turns to night | bramble snare; spirit stag charge |
| The Backrooms | a floor adrift in the Backrooms; every minute everyone NOCLIPs to the next of 4 levels (new background + floating platforms) | one per level: lights out (a Smiler lunges in the dark); falling crates; steam vents; the surge (a wave across the floor) |
| INFECTED.EXE | the taskbar of a giant old CRT, 3 window title bars above (the top one a red error dialog) | YOU ARE AN IDIOT (about 14 s; 20 big laughing pop-ups bounce around to its song, `sfx_idiot`; attacks don't close them); ILOVEYOU ("You've got mail!" - love letters rain and burst into hearts, then a second wave drops on each fighter); THE RED ROOM (the screen goes red under flashing Japanese - "welcome to the red room", "she's still alive", "it's your fault for doing this" - a crosshair follows one fighter, locks, and a red window slams down for 15%) |
| Aero Meadow | a grassy island on a block of aquarium glass; a mossy keyboard, a vine-wrapped CD player, a CRT monitor top (Frutiger Aero, old gadgets overgrown by nature) | CD SHOWER (glints in the sky, then two volleys of spinning CDs streak down at an angle, 6% each) |
| Baseplate 2012 | a studded green baseplate (an original homage to 2010-2016 block-building games) between a red and a blue sword-fight tower (their tops are ledges); a grey brick slides back and forth above (carries you); two jump pads fling you up; guests (Mason's drawing; 1 in 50 is his glitched one) spawn in and chat in the background; a blimp drifts by; music rotates Mason's three tracks | ROCKET BARRAGE (crosshairs, then rockets from the tower tops blow up on them, 13%); LOOSE BRICKS (shadows grow, bricks fall and tumble away, 9%); LAG SPIKE (the connection bars flicker, everything freezes, then everyone snaps back to where they were a second ago); THE GRIEFER (a blocky troublemaker joins on a tower top and throws 6 pieces of classic gear at the players - a spinning sword 8%, a bouncing superball 5% a bounce, a timebomb that ticks then blows 14%, a soda can that bursts into fizz, a rocket 12% - then logs off); THE HACKER (a hooded exploiter in green code joins mid-air: flies across the plate twice in a spinning blur flinging anyone it touches 9%, then teleports two fighters into each other's places with green beams, then gets a red BANNED stamp and vanishes) |
| Fractured | a giant galaxy-crystal fragment adrift in deep space (Mason's GALAXY FRAGMENT gem, grown huge): a flat cut top, a cracked indigo underside with a galaxy glowing inside, 3 floating shard ledges, chips and far fragments bobbing, a nebula sky; music "Shattered Starlight" (123 BPM interstellar house). Locked until the GALAXY FRAGMENT is bought in the shop (EXTRAS, 1500 coins) | SHARD RAIN (four-point glints in the sky, then two volleys of crystal shards drop straight down, 7%); CRYSTAL SURGE (three cracks in the floor glow, then crystal spikes burst up out of them, 10%) |
| Masked Throne | a dark ruin in a purple void (from Mason's picture): a studded slate yard, two broken zigzag pillars as ledges, the king's floating stone palm up top; behind it a giant faceless stone king on a pedestal, sword raised, wearing the CROWN OF MASKS; pink crystal growths, a brazier, purple light leaking from cracks. **The whole stage is dark**: a darkness layer covers the screen and only the fighters' own glow, the brazier and the seams light it. Locked until the CROWN OF MASKS is bought (hidden in EXTRAS until the shopkeeper's code NOLI). Music: Mason's pixelated_audio 14 | THE KING'S SWORD (the statue's eyes light, a purple line marks a spot over a fighter, the sword falls out of the sky: 17%, then a floor shockwave both ways: 6%); COMEDY & TRAGEDY (two giant masks over each half for 10 s: under COMEDY you heal 1% every 22 ticks, under TRAGEDY purple tears fall, 4% each; they swap sides halfway); LIGHTS OUT (8 s: the dark closes in to a sliver of light round each fighter, eyes open in the dark) |
| The Underground | one floating stage deck over the mosh pit; a giant speaker stack in the middle and a big one either side (scenery, not platforms) with tonight's act on them - the rapper BLACKTOP or the band COFFIN NAILS, taking turns every fight; a giant ring of crowd round it all cheering, jumping and waving banners; its own opening (a room at street level, someone walks in, the camera sinks down into the cavern, the announcer calls the fighters, a flash to the act) | none |
| Cartridge Kingdom | an 8-bit overworld drawn only in the NES's own 54 colours (Mason's palette): a grass-and-brick island of 8x8 tiles drawn at 2x, two floating block ledges and a cloud on top; snow-capped mountains, round hills, a castle with a red flag, drifting clouds. Music "Press Start" (two pulses, a triangle, noise) | BAD CARTRIDGE (a column of the screen flickers with garbage tiles near a fighter, then corrupts: 13%); CANNON VOLLEY (a cannon rises at each end and fires four cannonballs, low then high - jump or duck: 9%); NIGHTFALL (the palette swaps to night and pixel bats swoop at the nearest fighters: 5%) |
| Sunken Atlantis | the marble plaza of the drowned city on the open sea at dusk (a meander mosaic, broken columns), an arch whose lintel is the top ledge, two broken column tops either side; the ruined towers and the sea god's colossus (trident raised) behind. **THE TIDE** comes in and goes out all match: dry for 15 s, rising for 7 s, the plaza under water for 12 s, falling for 7 s; in the water you drift and slow, float back up when you're off the floor and can always kick out; the column tops float up with it as rafts. Music "The Drowned Hymn" | THE LEVIATHAN (its shadow swims in under the water, red marks show the height, then it bursts out and lunges right across the stage: 15%); THE MAELSTROM (a whirlpool off one edge drags everyone near toward it for 7 s, nicking whoever's in it, then spouts straight up: 11%); THE TRIDENT (the colossus's trident glows, three marks across the plaza, struck one after another: 13% each) |
| Yggdrasil | one limb of the World Tree in the cosmos, its trunk right behind the fight with runes glowing up it, the nine realms (a golden hall, ice peaks, a fire realm far below) in the far branches, aurora. **THE SEASONS** turn every 30 s and change the stage: SPRING grows two high branches, SUMMER has all five branch ledges, AUTUMN cracks one high branch (2 s of creaking) and it snaps and falls on whoever's under it (12%), WINTER withers the high branches and ices the limb and the low branches (you slide - a quarter of your grip). Petals, fireflies, falling leaves, snow. Music "Nine Realms" | NIDHOGG (the dragon at the roots gnaws: the limb rumbles, then bucks twice - anyone standing on it is popped up, 6% - be in the air); RATATOSKR (the squirrel races along the limb and back - jump it: 8%); THE EAGLE (wingbeats in the crown, a gale that shoves everyone sideways for 2 s, then a dive at someone: 13%) |
| Mount Olympus | the floor of a ruined temple of the gods on a great cloud above the summit at golden hour, four columns, braziers; the peak with its palace behind, a sea of clouds below. **THREE CLOUD LEDGES CIRCLE THE TEMPLE** all match (always - a lap every 25 s), out past both edges and back over the middle, carrying whoever's on them. Music "Ascent of the Gods" | THUNDERBOLTS (a storm face looks down through the clouds; three bolts, each mark creeping after someone before it falls: 14% each); THE SUN CHARIOT (it crosses the sky over the temple: the fire horses burn, 12%; the gold car is a moving ledge you can ride); THE FALLING COLUMN (a column wobbles and cracks, then topples across the floor: 13%; it's rebuilt in golden light 25 s later) |
| His Desk (secret boss arena) | his counter in his polygon world, the old till and a floating slab as ledges; HANZ & $@L floats on the desk with you, legs dangling, about three times your height, turned toward you like a fighter, and fights by mood - smug, furious, gloomy or laughing; in the last act THE STARFALL breaks his mask and he fights WHOLE under the night sky with five moves of his own; in every act he can also REWIND time (you're thrown back to where you were and your own past chases you), work you on strings like a MARIONETTE, or FOLD the room over like paper; one of the dimensions he shifts the room into is THE ESCAPE, a dreamcore pool room where he hides behind one of five doors - NO EXIT (idle in VS) | none |
| Brass Foundry (boss arena) | riveted iron deck in a steam foundry, two catwalks; THE CLOCKWORK COLOSSUS stands behind it (switched off in VS) | PIPE BURST (steam across the catwalks); CRANE DROP (a crate on a marked spot) |
| Polygon Peak (boss arena) | real low-poly 3D checkerboard arena in a 64-bit sky, two ledges, crystal pylons; KING POLYGON (his empty crown in VS). Faced by THE DEVOTED in CARTRIDGE he becomes LEGENDARY KING POLYGON after a cutscene (OUR FIGHT WILL BE LEGENDARY): obsidian and gold, more health, his own theme (Mason's pixelated_audio 22), new attacks (warp strike, shard storm, bad sector, twin cannons, cartridge crush, pixel vomit - corrupted floor that burns and slows; enraged: a bear-trap hand that squishes you for a lost life). At half health a mini cutscene (LET ME SETTLE THIS - fist slams, a snap) removes the ledges; beating him plays a finale (an anime-style exchange, her karambit in his eye, IN ANOTHER GAME..., he explodes into white), and the whole cartridge corrupts into a glitching void. Below 30% he plays BATTER UP: bats his own head at you (HOME RUN / POP FLY) while GLITCH TILES burn in the floor and two POLY BUMPERS float in | PYLON ZAP (arcs along both ledges); QUAKE RING (a floor shockwave - jump it) |
| The Burning Keep (boss arena) | castle battlement walk at night, two towers with braziers; KARNAX the horned demon fights on the walk (his sword planted in it in VS) | CATAPULT STONE (a boulder on a marked spot, then rolling); BRAZIER FLARE (the tower fires erupt) |
| The Elder Grove (boss arena) | a misty forest clearing between two giant trees whose roots hold up the ledges, a ruined archway, glowing mushrooms; THORNWARD the rootbound knight (his empty armour kneeling in VS). His armour is immune: hit his soul when it comes out to taunt you; below 25% it's bared for good and he goes BERSERK | THORN ROOTS (a line of thorns erupts across the floor); SPORE BURST (the mushrooms puff stinging spores) |
| The Desktop (boss arena) | a bedroom at dusk: the desk (on legs) is the floor, two wall shelves are the ledges; BEIGE.EXE (a snobby beige CRT with a monocle, a face and a giant cursor) sits on the desk and attacks with programs, paint sludge (slows you) and, when low, CDs from its tray. Fallen error windows become ledges; near the end it DIALS UP and goes ONLINE: junk-mail spam that homes in, ad banners scrolling across at three heights, and the snake game slithering out after you | POP-UP (a window falls on the mark and lies there as a ledge); DIAL-UP (a screeching modem beam sweeps a marked band) |
| The Blank Canvas (boss arena) | a stretched canvas over an endless 3D pattern that changes art style (sketch, pop art, cubism, impressionism, action painting), a palette and a sketchbook as ledges; SMUDGE, a kid with a paint bucket on his head (his MASTERPIECE: a charged dash - if it catches you, a brush-flurry cutscene and an exploding canvas for 50%) | DRIP (a drop of paint falls on a mark); SPILL (paint floods part of the floor and slows you) |
| The Grand Opera (boss arena) | an opera stage in a 3D horseshoe of gilded balconies; THE PHANTOM MAESTRO (a caped, half-masked opera ghost in a haunted house of floating candles and mist) splits into illusions (only the real one wears a rose), sings ghost notes at you, calls spectral hands up through the stage, dives from the rafters, throws roses that stun, vanishes into his cape to appear behind you, and throws a long punch sequence; the chandelier falls; at half health his mask shatters and the roof tears away; hazards sandbags and trapdoor smoke |
| Happy Hills (Lost Build) (boss arena) | the first level of an unreleased 16-bit platformer, played off a worn VHS tape (scanlines, a tracking band, PLAY > and a timecode, the game's own HUD in the corner): a checkered dirt island, striped hills, a smiling sun and clouds with faces, two rows of ? blocks as ledges. HOPPLE, its rabbit mascot (pixel art, twice your height, eyes that aren't always cartoon eyes) does a BIG HOP onto your shadow, drops an RPG text box on you and fires its letters, skips frames to appear behind you, sends his HUD life icons after you, cuts to a PLEASE STAND BY test card while spikes come up under the red X's, and rains bleeding coins, and sends his little cartoon FRIENDS after you. At half health THE LOST BUILD: a cutscene goes black - a MISSING poster of a little girl strobes out of the dark while YOU DID THIS TO HER fills the screen, then his gored face lunges at you - and the level comes back drowned in blood rain, the girl standing on the hills in the lightning, the ? blocks bobbing and bleeding; he's gored and adds RUN. (an all-fours charge), CREDITS ROLL (rising bars with one gap), HIDE AND SEEK (his eyes creep under the floor while he counts, then he bursts up), SAVE FILE (stand in the EMPTY save slot before the others are erased), PLAYER 2 (a shadow of him mirrors you across the island), CONTINUE? (a giant bloody glove slams down three times, then GAME OVER rolls along the floor), and an EMERGENCY BROADCAST (crawling text bars at floor / ledge height), DEBUG MODE (SOLID blocks that drop and lie as ledges) and IT SEES YOU (lights out, his face rises behind the hills - get on a ? block before the jumpscare bite). Death: GAME OVER, he falls to pixels, THANK YOU FOR PLAYING, the tape stops | STATIC (a column of static, then a shock); TRACKING ROLL (a band of bad tape rolls along the floor - jump it) |
| The Neon Rooftop (boss arena) | a rooftop at night in the rain over a neon city, a water tower and a billboard catwalk for ledges, a dead kaiju on the skyline. KAGARI, an anime devil hunter with a katana and a BELT OF SEVEN DEMON MASKS: the mask he wears decides his moves, and every few attacks he swaps (a manga cut-in; his bare face takes extra damage). KITSUNE: homing FOXFIRE (hit the wisps to pop them) and BLINK STRIKES from behind you. SAME: he dives into the roof and his fin hunts you before the jaws burst up; TIDE CUT water waves. ONI: OVERHEAD CLEAVE from the sky with shockwaves; CRIMSON CRESCENTS low, high, low. TENGU (crow): fans of steel feathers from the air; a CYCLONE that drags you in. KUMO (spider): web shots that leave sticky, slowing patches; a SPIDER DROP from a silk line, then a swing across the roof. HOLLOW (a cursed, faceless mask): black hands burst from purple marks under you; THE GAZE, a beam swept along the roof at floor then ledge height. RAIJIN (thunder): lightning strikes on marks and a CHAIN ARC; DOKU (poison): MIASMA clouds and VENOM POOLS that hurt and slow; YAMI (the void): EVENT HORIZON, a black hole that drags you in, and a VOID CANNON beam - all three drawn with the Sprite Fusion effects. At 75% a cutscene: he takes out HLB - HIT LIKE A BRICK, a mask of bricks: his look changes (charcoal coat with ember cracks, ash-white hair, an iron cleaver for a sword with red demon ghosts pouring off it) and every attack is a slow, telegraphed executioner's chop (a glint, then a huge red-gold arc) that leaves you STUNNED (dizzy) on the ground (CONDEMNED, a 30% chop; BRICK WALL; CAVE-IN). He's aggressive - short pauses, he stalks you, and melee attacks chain into follow-ups. At 25% the CLASH cutscene: your weapons lock in split manga panels, his core cracks and he's STAGGERED. Any mask: DRAW CUT (a red line, then he's through you) and CROSS SLASH. At half health THE FOURTH MASK: the masks crack, orbit him and slam into him and he becomes a KAIJU (GROUND POUND, RAMPAGE, ROAR with falling debris, CORE BEAM, CLAW COMBO, giant foxfire) - hit the CORE in his chest, hardest while it charges; below 20% THE CORE IS EXPOSED. Death: the core bursts, the masks fall off broken, he kneels as a man: ...NOT BAD. RIVALS: against VANTA or GNASH (who each carry a piece of THE NEON DEVIL) the city blazes with extra neon (kanji signs, tubes, their own sign on the billboard), a dialogue cutscene ties it to the Starfall, and for 30 s NEON RESONANCE forces him into the NEON mask (he takes x1.35 damage): RAY bolts off his blade, a sweeping LANCE beam, and OVERDRIVE - he charges a giant beam, speaks in Japanese, waits a second and fires: anyone in front of him on the roof is KO'd outright (get behind him, onto a ledge or up high); afterwards NEON joins his masks | NEON SIGN (a sign falls on the mark); STEAM VENT (a column of steam from a roof vent) |
| Sector Zero (boss arena, THE FINAL BOSS) | the inside of a dying computer in a red void: a giant motherboard for a floor, two RAM sticks for ledges, server towers and thorny cables behind. WIPERWARE, THE LAST PROCESS: a beige all-in-one computer for a head (two red spikes, a screen with seven faces), a PC-tower chest with a human heart beating inside, a pixel cape, and clawed robot hands that fly on cables. Everything he says is an error pop-up. Phase 1: hit his SCREEN (the ribs cover his heart) - CLAW RAKE, DOUBLE CLICK (two fist slams, then his fist sticks and he leans in: his screen comes within reach), PING SHOT, POP-UP STORM (windows that land become ledges; hit them to close them), SCANNING. At 65% FORMAT C:: he deletes the RAM sticks and tears his ribs off - hit his HEART; DELETE (a bar fills, then a stretch of the board is gone), WORLD WIDE WEB (sticky webs), HEARTBEAT (rings with one gap), CLAW DIVE. At 30% FULL SYSTEM WIPE: a bar counts to 100% (95 / 85 / 75 s) - the board's ends break off at 40% and 70%, and at 100% everyone is deleted; PIXEL STORM and FORMAT join in. Death: DELETE WIPERWARE? YES - he's erased from the top down and his heart falls onto the board and stops | POP-UP STORM; SCANNING (VS only) |

The boss arenas (`bossArena` in stages.js) are where Trinkets > BOSS FIGHTS are fought (src/data/bosses.js); each opens for VS once its boss is beaten on HARD or NIGHTMARE.

The stage grid has 12 slots, 2 across and 6 down (last = Random); 11 stages fill it. A stage with `shop:` in stages.js is locked (padlock, can't be picked, never RANDOM) until that shop item is owned.

## 9. Fighters

The select grid has 14 slots (7 x 2); 12 fighters are playable (Soul Summoner, Mr Wake, Lacy, NU, AERO, GNASH, LUMEN, VANTA, KAMI, VITRAIL, NULL, MELODIE). Fighter files are **data only**; behaviour lives in `src/fighters/fighter*.js`.

### Soul Summoner — summoner / all-rounder (weight 1.0)
- **Neutral special**: fireball, hold to charge (full at 84 ticks), 4–16%.
- **Side special**: Soul Hex, a short-range curse. The target walks toward the nearest edge for up to 2.5 s; mashing breaks free sooner. 4 s immunity afterwards.
- **Down special**: summon a soul from the grave (max 2, 1 s cooldown). Souls bite enemies and can be destroyed.
- **Up special**: Soulfire Jet, steerable flame thrust. Burns those below, ends in a burst. Helpless after.
- **Limit**: Soulfire Beam, 5 holding hits + a launcher = 50%.

### Mr Wake — zoner, fights from the staff's gem end (weight 0.95)
Move numbers come from the designer's file `tools/sprites/mr-wake-reference.js`, converted by `convert()`.
- **Neutral special**: Void Orb, a slow swelling orb. Press again to detonate (pulls in 2×2%, explodes 9%); it also pops on contact or at the end of its flight (about 1.7 s).
- **Side special**: Drifting Soul, a slow projectile that curves toward a foe.
- **Down special**: Shadow Pool, a 4% splash. The puddle lasts 4 s and slows anyone in it for 2 s.
- **Up special**: Gem Rocket, blasts down and launches up. Helpless after.
- **Limit**: The Undertow. A flood across the main platform; anyone caught is chomped 5×6% and spat out for 15% (45%). Jumping avoids it.

### Lacy (`hero-knight`) — swordfighter (weight 1.0)
Only the jab and specials are fully designed; tilts and aerials have their own art but placeholder tuning.
- **Neutral special**: Grand Slam, a chargeable home-run swing (full charge 3 s). Always 20%; knockback grows with charge.
- **Side special**: Blade Toss. The sword spins in place (hits every 12 ticks), then returns. No attacks until it's back; special recalls it early.
- **Down special**: Riposte, a counter (guard up ticks 5–28). Strikes back for 1.2× the blocked damage (min 8%).
- **Up special**: Cyclone Slash. In the air she rises spinning, with four dragging hits then a launcher (helpless after). On the ground, hold to charge (up to 1 s) and release for one big spin all around her (9–16%).
- **Limit**: Thousand Cuts (`blade` cutscene).

### GNASH (`gnash`, on the select grid) — heavy hitter (weight 1.2)
Mason's street punk kid: all-black clothes outlined in neon, a mask with neon X eyes, neon horns, and a giant black axe (longer than he is tall, a neon diamond in the blade) held in both hands and dragged along the floor behind him (and from his sketch, the zig-zag grin). Normals share NU's poses and timings, 5% more damage, 2% more knockback and hitboxes 10 px wider / 8 px taller (the axe's reach). Slow on the ground and in the air.
- **Passive — PSYCHO**: a meter on his player plate, beside his damage %, fills slowly from damage taken (x0.25) and dealt (x0.15), or by SEETHING (10 s from empty); it also shows over his head. Full = PSYCHO READY: the next special he uses becomes its PSYCHO version - a cinematic cut-in (about 1.2 s, everyone frozen, drawn like an old arcade game: a synthwave sunset and grid, his mask as a chunky pixel sprite, 1UP / HI-SCORE, PSYCHO! blinking, the move's name), then the special buffed (x1.45 damage, x1.25 knockback, nothing makes him flinch).
- **Neutral special**: SEETHE. Hold to roar and fill PSYCHO (empty to full in 10 s, up to 11 s a hold); a 4% shove as it starts. PSYCHO SCREAM: one neon shockwave round him (150 px, 18%).
- **Side special**: AXE THROW. The axe flies straight ahead (14%), drops and sticks in the floor; he is UNARMED until he walks over it (fists x0.6 damage, no side or down special; off the stage it comes back after 3 s). PSYCHO THROW: twice the size and speed, cuts through everyone (18%), blows up where it lands (14%) and flies back to his hand.
- **Up special**: SKYSPLITTER, a rising axe uppercut (8% then a 14% launcher). Helpless after. PSYCHO RISE: higher, inside a neon pillar that hits five times and launches.
- **Down special**: GROUND SPLITTER. Chops the floor (14%) and is thrown high into the air, hangs there for a second, then plunges axe first (12%) and slams: a shockwave hits everyone on that floor within 90 px (9%), and he bounces back up - higher the further he fell. PSYCHO METEOR: thrown higher, a longer charge, a 260 px shockwave (18%) with neon pillars.
- **Map costumes**: HIGH SCORE (NEON ARCADE), GRAVEMOON (GRAVEMOON BRIDGE) and INFECTED.EXE - each drawn after its stage, with its own idle, SEETHE animation, hit effects, arrival and win cutscene. And POP LINES (drawn like a Keith Haring figure: one flat colour, no face, heavy black lines) and EXECUTIONER (a hooded headsman with a broad iron axe), the same treatment.
- **Limit**: EXECUTIONER. Leaps, hangs over the nearest foe (a neon X), then drops: 32% and a huge launch where he lands, plus a 150 px shockwave (10%). Brings the axe back if it was thrown.

### LUMEN (`lumen`) — trap zoner, floaty (weight 0.88)
The purple star's heart-shard (the lore fighter: see THE STARFALL in loreArchive.js). Normals are NU's at 90% damage, 95% knockback. She floats: gentle falls (gravity x0.82, max fall 5.2) and a hover over the floor.
- **CONSTELLATIONS**: up to 3 stars of hers hang in the air at once (20 s each; a fourth replaces the oldest). Touching one stings (4%, again every 40 ticks). Her player plate shows a pip per star.
- **Neutral special**: PLANT STAR, ahead of her staff.
- **Side special**: COMET (6%). Passing through a star RELAYS it to her next star (or the nearest foe after the last): +3% and faster each time.
- **Up special**: STARBLINK (the Sprite Fusion blink, `src/fx/sfMovement.js`): aimed with the stick, she bursts into pixels and reappears up to 128 px away - or at one of her stars that way (snaps to it, spends it, and she isn't helpless after). An 8% burst where she lands.
- **Down special**: CONSTELLATE. Beams join her staff and stars in planting order (5% to anyone a line crosses), then every star bursts (9%). With no stars, a small flare (6%).
- **Limit**: THE STARFALL. The sky goes dark, her heart-shard rises and breaks; shards rain on every foe (5% each, they hold), then a pillar of light under each (16% and a launch). Up to about 40%.

### VANTA (`vanta`) — neon street samurai, experimental speedster (weight 0.92)
GNASH's kind of fighter (black clothes outlined in neon, a meter that unlocks a cinematic power) with TWO katanas, both in a REVERSE GRIP (blade down out of the bottom of the fist, trailing back along the forearm): the front one in his blade colour, the back one in his accent colour. Normals are NU's with 6 px more reach; every swing draws a neon blade arc and, two frames later, a twin arc back the other way from the second sword (src/fx/sfSlash.js, built on the Sprite Fusion port).
- **NEON PANELS** (his own comic-book streak, `vantaPanels.js`): comic panels slam onto the top of the screen - at combo 3 / 5 / 8 / 12 (then every 4; hits within 16 frames count once, 70 frames without a hit ends it), on a big hit (11+ base damage or 8.5+ knockback: CRITICAL, with the victim's silhouette cut through), and on every KO: a three-panel page (TARGET LOCKED -> the cut -> DELETED. / DOUBLE DELETE / TRIPLE DELETE / RAMPAGE.EXE / UNSTOPPABLE - his KO STREAK, KOs without being KO'd). Purely visual; the match keeps running.
- **Up tilt / up smash**: RISING MOON. A crouch, then the blade whips up from low in front, over his head and behind: a pillar of light shoots up off the floor with a pop-up hit (3% / 4%), then a crescent moon (and an accent moon a beat later) launches (6% / 11%). The smash sinks deeper, hops off the floor on the swing and bursts light overhead.
- **SYNC / OVERCLOCK**: hits he lands (x1.0) and takes (x0.6) fill SYNC (ten cells on his plate). Full: his next special plays the OVERCLOCK cut-in (a cyberpunk HUD screen), then for 5 s everyone else runs at half speed, he's 15% faster, hits 10% harder, and every normal leaves an ECHO cut a beat later (40% damage).
- **Neutral special**: IAI. Hold to sink into a draw stance while a ring closes in; let go to cut (8-13%, longer with the hold). Let go while the ring flashes white for a PERFECT DRAW: a cut 190 px long (18%), everything hit freezes, +30 SYNC.
- **Side special**: GHOST DASH. A Sprite Fusion dash 92 px in any of 8 directions; press again for up to 3 in a row (3 per airtime). Each leaves an echo; when the chain ends every echo cuts along its own path at once (5% each, the last 7%).
- **Up special**: NEON WIRE. A grapple aimed with the stick: latches a platform's edge or top and zips him there (no helpless fall), or catches an opponent, yanks them in and cuts (9%). A miss leaves him helpless.
- **Down special**: SAVE STATE. First press saves (a glitching ghost of him stays, 10 s); the next REWINDS him there with the Sprite Fusion blink - the glitch trail cuts everything on the way (9%) and he gets back half the damage taken since he saved. 2 s cooldown.
- **Limit**: BLACKOUT. The lights die; only neon shows. He's beside each foe in turn (3 cuts each, 4% that hold them), back where he started, sheathes the blade - click - and every cut lands at once (22% and a huge launch).

### KAMI (`kami`) — paper shapeshifter (weight 0.9)
A page of THE ARCHIVE folded into a fighter. Normals are NU's. FOLDS change his stats and his neutral special:
- **CRANE** (white): 0.9x damage, an extra air jump, slow falls. Neutral: a paper crane that drifts toward the nearest foe (7%).
- **FROG** (green): 0.9x speed, takes 15% less knockback, jumps 16% higher. Neutral: a hop - stomping down on anyone under him (6%), a 10% shockwave where he lands.
- **BLADE** (steel blue): 1.2x damage, 1.1x speed, takes 15% more knockback. Neutral: three paper shuriken (3% each).
- **Down special**: FOLD into the next one (CRANE > FROG > BLADE).
- **Side special**: PAPER CUT (the Sprite Fusion dash): a 120 px blur; a beat later the cut lands on everyone along the line (11%). Once per airtime.
- **Up special**: KITE. A gust under him (6%) lifts him on a paper kite, then he glides down.
- **Limit**: PAPER TIGER. Paper folds itself into a giant origami tiger that roars and pounces across the stage; its claws catch everyone in the way (14%), then its red ink seal stamps down on them (18% and a launch).

### VITRAIL (`vitrail`) — the combo caster, ADVANCED (weight 0.96)
The Sky Sanctum chapel's great rose window (THE ROSE OF SEVEN HOURS), broken by the star and reborn in the shape of the monks who sat under it: a deep hood round a smooth white glass mask with one glowing crack down it, a long indigo robe with gilt trim and a leaded-glass stole, and the rose itself behind his head as a halo - four quarters: FIRE, ICE, LIGHTNING and THE VOID. Four element shards orbit him. Slow on foot (walk 2.9, air 2.7); his normals are NU's at 0.95x damage, 0.9x knockback - they're there to start chains.
- **Side special**: CINDER STEP (FIRE) - a burst forward in flame, palm first (6%), it BURNS them (1% every 1/3 s for 1 s). Once in the air.
- **Down special**: RIME BLOOM (ICE) - ice blooms up round him (5%, pops them up, frozen a beat).
- **Up special**: FULGURITE (LIGHTNING) - he becomes a bolt and strikes 124 px the way the stick points, hitting everything on the line (6%). Helpless after - unless it was a chain cancel.
- **Neutral special**: UMBRA (THE VOID) - a small black hole opens 56 px ahead of his palms, drags whoever is near into it (1% a tick) and pops (5%).
- **THE CHAIN**: any of his moves that LANDS (normals too) can be cancelled into an element special not yet in the chain (special + direction). An element landing opens the chain for 1.5 s; each element already in it makes the next one hit 12% harder. All four in one chain = **PRISM BREAK**: holy light and a burst where the fourth hit (8% and a big launch), and his up and side specials come back. A hit on him breaks the chain. Shards round him and his HUD rose light up with the chain.
- **Limit**: THE ROSE OF SEVEN HOURS. The sky darkens and the great rose window hangs over the stage; its panes light one by one in the four colours, and each hour a shaft of holy light comes down on a foe (3% each, holds them); then the eighth hour on everyone at once (18% and a huge launch). One foe: 39%.
- Every effect he makes is one of Sprite Fusion's (src/fx/sfMagic.js).

### NULL (`null`) — the swordsman with no shadow, ADVANCED (weight 0.94)
Mason's "Project: Null": a cyber-gothic swordsman - spiky black hair, one violet eye, a long tattered black coat, a belt and chain, and a long katana with a violet edge. Born in the NULL SECOND (eleven past midnight, the Starfall) with no shadow; KAGARI found him, named him, and he once cut her free of the FOURTH MASK. Quick (walk 3.2, air 3.0); his normals are NU's with a katana's reach (+8 px, 1.02x damage), and every one draws a violet blade arc.
- **SEVER** (passive): every attack of his that lands leaves a glowing CUT on the foe (up to 5; they fade 8 s after the last). Each cut makes his hits on that foe 5% harder. Cut pips over the foe and on his player plate.
- **Neutral special**: TSUKIGIRI 月斬り (MOON CUT) - a rising cut that throws a crescent moon across the stage (5%). Hold special to charge: two moons, then three with the last one big (9%). Every moon that lands is a cut.
- **Side special**: UTSUSEMI 空蝉 (CICADA SHELL) - he glides forward in a low guard; anything that hits him in the window strikes a hollow grey shell instead - he appears BEHIND whoever hit him and cuts (11%, a strong launch; 後ろだ。 BEHIND YOU.). A projectile: he steps through it. Nothing hits him: a short slash at the end (5%). Once per airtime.
- **Up special**: KAGEROU 陽炎 (HEAT HAZE) - he hurls the blade straight up, spinning (4% on the way), vanishes into the haze, reappears where it is (intangible), catches it and cuts down (7%). About 130 px up; lean it left or right. Helpless after.
- **His run** is a phantom thief's sprint: bent forward and low, arms swept back, the blade trailing, the coat streaming out behind - the fastest run on the roster (4.0). His katana is long and sharp to a one-pixel point, drawn on a padded 96x96 layer so it's never cut off.
- **HIS VOICE**: Japanese call-outs pop up big beside him with his specials, combos (3 / 5 / 8 / 12 hits: 遅い。 TOO SLOW. / 見えたか？ DID YOU SEE THAT? / もう斬った。 ALREADY CUT. / 終わりだ。 IT'S OVER.), big hits (一閃。 ONE FLASH.), SEVERED, ERASED and KOs (消えろ。 VANISH.), the English small in their corner; every cut flashes 斬 and the count on the foe.
- **Down special**: NULL - he sheathes the blade, slowly... CLICK: every cut on every foe opens at once (3% a cut, knockback growing with the count). Five cuts = ERASED: +8% and a huge launch. No cuts out: a small burst round him (4%).
- **Limit**: ZERO. He raises the blade and the world stops - grey-violet, everyone near him frozen and drawn into a void that opens in front of him (零). A storm of ten cuts (2% each, holding them), he's back where he started sheathing, the cuts freeze white, the screen cracks... CLICK - it shatters like glass (22% and a huge launch). One foe: 42%.
- **Costumes / MUSIC SKINS**: five drawn costumes, each in a video-game era and each with its own theme that plays when a player wears it (MatchScene `skinMusic`): DOT MATRIX (a handheld's four greens), NIGHT CARTRIDGE (an 8-bit gothic castle's palette), WORLD WARRIOR (a 16-bit fighter's indigo gi, headband and bare feet), CRYSTAL HERO (a JRPG hero: silver hair, blue coat, crimson scarf, crystal blade) and ASHEN (a hooded, ember-eyed knight with a broken greatsword). All five themes are the same leitmotif in five eras (`tools/audio/null_music.py`).
- **SLUGGER** (a sixth music skin, the high-quality one): NULL as a cleanup hitter of our own - a cream pinstriped jersey with a red 0, white pants with navy piping, red stirrups, a navy cap with a red brim and a star, a navy jacket tied round his waist, eye black, batting gloves and a wooden bat for the katana. His own batting stance (idle, the bat waggling), a trot for a run, and his own moves: a LINE DRIVE for TSUKIGIRI (the moons fly as baseballs with speed lines), a full HOME RUN swing for his forward smash, a feet-first SLIDE for his dash attack, a cap tip after the CLICK of his down special and a CALLED SHOT taunt (pointing the bat at the stands). Ballgame calls instead of his Japanese ones (STRIKE ONE / TWO / THREE in combos, PLAY BALL!, HOME RUN!), and every KO he scores is a HOME RUN: the ball streaks off into the sky, HOME RUN! slams onto the screen and fireworks burst all over it. Arrival WALK-UP (the lights come up, a pitch, CRACK). Outro WALK-OFF (bottom of the ninth under the lights - the swing - the ball leaves the park, fireworks, a grand slam on the scoreboard, a trot round the bases past the beaten in the dugout). Theme "Ninth Inning" (the ballpark organ) and its own outro music.

### MELODIE (`melodie`) — the song at the end, ADVANCED (weight 0.9)
Mason's "Final Boss" sheet, made more of a sorceress: a halo of thin light with fine radiating spikes and an eye at its top, long wavy lavender hair past her hips with starlight caught in it, a circlet with a violet stone, glowing white eyes, a long open coat that fades from white at her shoulders into a starry night at the hem with her runes stitched along it, two paper talismans at her belt, rune bands at her cuffs, a dark suit and a violet tie, an eye brooch, a long thin glowing blade. In the game runes of light drift up round her and a slow circle of runes turns on the floor under her. The song from the last room of a game nobody finished, wearing its final boss's shape. Light (walk 3.4); her normals are NU's with a blade's reach. She doesn't run - she FLIES: **IRON FLIGHT**, a hover a hand's width off the floor, laid out almost flat and pitched into it, head up, arms down at her sides with the palms back like thrusters, legs trailing, light jetting off her soles and palms with a glow on the floor under her (SERAPH and ASTRAL keep their own glide and seated drift). Her idle / run / jump / fall frames are 64x80 so the halo fits.
- **THE MELODY** (her mechanic - no meter): every special she uses plays a note - neutral ド DO, side ミ MI, up ソ SOL, down ラ LA - shown on the stave on her player plate. Three notes in a row, each within 3 s of the last, that spell one of her five **SONGS** sing it at once (its name pops in Japanese and English, its three notes ring out); then she has to **REST** for 5 s before notes count again. The plate shows the songs the notes so far could still become and the note each needs next.
  - **LULLABY** 子守唄 (down, neutral, down): everyone within 150 px falls asleep (dizzy) for ~2 s.
  - **CRESCENDO** 漸強 (neutral, side, up - climbing): 9 s of x1.2 damage and x1.12 speed, notes circling her, her theme's third-movement layer.
  - **REQUIEM** 鎮魂歌 (up, side, neutral - falling): four pillars of sound burst up out of the floor ahead of her one after another (7% each, upward).
  - **HYMN** 聖歌 (up, down, up): heals 10% and for 5 s nothing makes her flinch (hits still do damage; a gold shell round her).
  - **DISSONANCE** 不協和音 (side, down, side): everyone within 200 px is out of tune for 7 s (a cracked flat over them) - her hits on them do x1.3.
- **Neutral special**: RESONANCE 共鳴 - she strikes her blade like a tuning fork (hold to charge, up to 40 frames: the blade hums). A ring of sound spreads from her (radius 56 -> 96 with the charge) and hits each foe once (3% -> 6%), throws back any enemy projectile it touches, and leaves whoever it hits RESONATING for 4 s (sound waves either side of them): her next hit on them rings out for 6% more. Her reflection strikes a smaller ring too.
- **Side special**: REFLECTION 鏡像 - she looks into her blade like a mirror and flicks it out: a mirror of light opens and her REFLECTION steps out of another on the far side of the nearest foe (within 220 px; else 70 px in front of her), arriving with a cut (5%). For 5 s it does every attack she does, mirrored round itself, at 60% damage (RESONANCE too: it strikes a ring of its own) - so a foe between them gets hit from both sides. Side special again while it's out = SWITCH: she and her reflection change places (a 4% cut where she lands; once per reflection). It flickers before it breaks into glass. Its time shows under her stave. Once per airtime.
- **Up special**: VEIL 帳 - charged and aimed. Hold special: she crouches over the door she's drawing while the stick aims (a dotted line and a ghost of the door where she'll come out; up if it points nowhere, never more than a little down) and a ring fills (up to 50 frames). Let go: she sinks into the door (she can't be hit) and rises out of another 90 px away uncharged, up to 200 px full; the door bursts - 5% / radius 28 uncharged up to 9% / radius 44 full. Helpless after.
- **Down special**: FERMATA / THE SWITCH - her weapon twirled overhead: a crescent of light that STUNS whoever strikes it (dizzy, pushed back; a projectile comes back at its owner as an eye) - and halfway through the twirl, under a flash, her blade becomes a SPEAR (or the spear the blade again). It's the LA in three of her songs.
- **THE SPEAR FORM** 槍 - a whole moveset of its own (a little heavier, walk 3.2); her songs, RESONANCE rings and REFLECTION already out keep working (the reflection copies the spear's attacks too):
  - Normals: DOUBLE THRUST (jab), LONG THRUST (ftilt, 9%), CRESCENT (utilt: low ahead, over her head, behind), REAP (dtilt: a low tripping sweep), LANCE RUN (dash attack: flying in lance-first), PIERCE (fsmash: wound right back, the longest thrust, 17%), SPIRE (usmash: straight up, 15%), TIDE (dsmash: in front then behind), WHEEL (nair: twirled round her), LANCE (fair), RECOIL (bair, 12%), STEEPLE (uair), PLUNGE (dair: a spike).
  - Neutral special: LANCE OF LIGHT 光槍 - cocked back and thrown like a javelin: a spear of light flies straight ahead through everyone in its way (8%).
  - Side special: IMPALE 串刺し - a COMMAND GRAB: a lunge, point first, that goes through shields. Whoever it catches is run through (4%) and held up on the spear for up to 2.5 s while she picks a finish with the stick (attack / special = forward; nothing = forward when the hold runs out). Once per airtime.
    - Back: DA CAPO - they vanish off the point and reappear behind her; she wheels round and cuts them down (9).
    - Up: FORTISSIMO - wound right back and swung up through them like a bat: a HOME RUN straight up (11).
    - Down: CODA - she leaps with them over her head, turns over and drives them into the floor; the slam knocks them back (12) and throws out a shockwave that hits anyone else near (6).
    - Forward: ACCELERANDO - she lets go and blinks away (never off her platform), leaving them hanging, then flies back at them lance first and runs them through (11).
  - Up special: SPIRAL 螺旋 - the spear spun over her head like a rotor as she rises, hitting all the way up, then thrust straight up (4 x 2 + 7). Helpless after.
  - Down special: FERMATA / THE SWITCH - back to the blade.
  - Taunt: PLANTED - the spear twirled and planted butt-first in the floor.
- **Limit**: SYMPHONY NO. 0 交響曲 第零番. The lights go down to a single spotlight on her; five stave lines stretch across the stage at the height of everyone near her (they're held where they stand); a shadow orchestra rises along the bottom of the screen, bows moving on the beat; she conducts twelve beats with her blade - on each a note lands on the stave over everyone caught (1% each, holding them) - and on the last bar every note on the stave flies into them: the final chord (22%, a huge launch), then a bow. One foe: 34%.
- **HER VOICE**: Japanese call-outs with the English small in the corner (`jpVoice.js`): her specials, each note she plays (ド DO / ミ MI / ソ SOL / ラ LA), every song by name, a RESONATING foe ringing out (共鳴！ RESONANCE!), combos (3 / 5 / 8 / 12: きれいな音。 WHAT A PRETTY SOUND. / もっと聞かせて。 LET ME HEAR MORE. / アンコール！ ENCORE! / フィナーレ。 FINALE.), big hits, KOs (おやすみ。 GOOD NIGHT.); every hit in a combo sings the next note of the scale (ド DO, レ RE, ミ MI...).
- **Costumes**: three drawn ENDINGS - TRUE ENDING (white and gold: an ornate double halo with a cross, gold-embroidered coat with a stave of sheet music round the tails, a white rose, small folded wings, a gold blade with a ribbon), BAD ENDING (black and blood: a cracked, bleeding halo, a torn coat with red eyes printed down the tails, black tears, a bandaged arm, a cracked crimson blade), NEW GAME+ (cyan to magenta hair, a halo of square pixels, a split cyan/magenta outline and a binary print, a pixel '+' in each eye, a laser blade, a floating '+'). Two that float and move their own way (their own idle, glide, jump, fall and taunt, every other move re-posed for the float): SERAPH (six wings of light that beat in three pairs, a halo of two crossing rings covered in eyes, a robe for legs, a gold blindfold with one eye painted on it, a flaming sword; feathers of light fall round her; taunt BE NOT AFRAID - wings flung open, then wrapped round her and opened again) and ASTRAL (the night in her shape - stars showing through her, constellations drawn over her, nebula hair, a crescent-moon halo with three planets on an orbit, a zodiac wheel turning behind her, a sword of starlight; she sits cross-legged on nothing; stars blink round her; taunt ALIGNMENT - palms together, the wheel spinning twice round). Four milestones: PIANISSIMO, MINOR KEY, DISSONANCE, THE LAST NOTE.
- **Her theme**: a mystical chase theme (`bgm_melodie`, "...This Is Not The End"), played when a player picks her; while CRESCENDO plays it switches to `bgm_melodie_iii` ("Crescendo").

### EMMY (`emmy`, a TEST FIGHTER - Trinkets > TEST FIGHTERS) — crystal witch, a caster with a second body (weight 0.86)
Mason's young witch (lavender hair, a white horned hat, a blue gold-trimmed robe, a wand) and her CRYSTAL (FrakAssets' crystal, credited), which floats at her shoulder and fights with her. Easy to cast with, hard to master.
- **THE CRYSTAL**: with her, every normal of hers that lands brings it darting in for an extra 3% (ASSIST, then a short cooldown) - free combo extensions. Posted somewhere (SHARD TOSS), every normal she starts it ECHOES from where it is a beat later (55% damage) - two angles at once. Foes can hit it: 32 HP, then it SHATTERS and grows back at her side after 6 s.
- **Normals** (magic): SPARK jab (2% + 4%), SHARD LANCE ftilt (8%, a crystal lance out of the wand), STARFOUNTAIN utilt (7%), CRYSTAL CREEP dtilt (6%, little crystals out of the floor), PRISM GLIDE dash (9% / 5%), CRYSTAL SPIRE fsmash (16%, a spire of crystal out of the floor in front), LIGHT PILLAR usmash (15%), SHATTER RING dsmash (13%, both sides), ORBIT nair (8%), CRESCENT fair (10%), BACKLASH bair (12%), STARBURST uair (8%), SHARD DIVE dair (10% spike), TETHER grab (long reach).
- **PRISM BEAM** (neutral): hold to charge (up to 0.75 s); the CRYSTAL fires a beam from wherever it is, the way the stick points (none: at the nearest foe in front). 7% -> 16% with the charge. No crystal: a little wand bolt.
- **SHARD TOSS** (side): sends the crystal out the way the stick points (8 ways), hitting on the way (6%), and leaves it posted there for 8 s. Side again: RECALL - it flies back to her, hitting on the way (5%).
- **SHARD STEP** (up): she breaks into light and steps to the crystal if it's out within 340 px - NOT helpless after; otherwise a short blink (helpless after).
- **CRYSTAL WARD** (down): the crystal snaps back and spins round her for a second, hitting anyone it touches (4%) and turning their projectiles back.
- **Limit: CRYSTAL CATHEDRAL** - the sky goes dark, the crystal splits into eight round her; one by one they fire beams at her foes (5% each), then they gather over the most hurt foe into one giant crystal that crashes down on them (18%, launches).
- **Taunt**: TWIRL.

### BOUNCE (`bounce`, a TEST FIGHTER - Trinkets > TEST FIGHTERS) — light, floaty combo fighter (weight 0.84)
Ozzbit Games' free hero template, his original sprite sheet (credited), who makes his own platforms and fights with springs. Floaty (gravity 0.78x, slow fall) with two air jumps; every bounce gives his jumps back.
- **Normals**: PLANK SWIPE jab (5%), SPRING GLOVE ftilt (8%, long), JACK-IN-THE-BOX utilt (7%, a spring out of his head), LOW PLANK dtilt (6%), PLANK SURF dash attack (9% / 5%), MEGA SPRING GLOVE fsmash (16%, huge reach), JACK-IN-THE-BOX usmash (14%), DOUBLE SPRING dsmash (13%, both sides), SPRING BALL nair (8%), PLANK CHOP fair (10%), MULE KICK bair (12%), SPRING CLAP uair (8%), POGO STOMP dair (10% spike - he bounces back up off them).
- **BOUNCY BALL** (neutral): an overarm throw of a rubber ball (6%) that keeps bouncing - off the floor (it pops after 4), off whoever it hits (it can hit them again after its next bounce), and off his SPRING WALL and TRAMPOLINES, each of which sends it off faster and +2% harder (up to +6%).
- **SPRING WALL** (side): a wall springs up in front of him and pops anyone it comes up under. Jump into it (or drift into it in the air) for a WALL-JUMP; foes who hit it get sprung back.
- **SPRING LEDGE** (up): a spring launch with a headbutt, then a little ledge sticks out of the air beside him - only he can GRAB it, climb onto it or stand on it (two at a time; they fade after 7 s).
- **TRAMPOLINE** (down): stamps a pad under him (6% to anyone standing there) and bounces off it. Pads (two at a time, 9 s) BOUNCE ANYONE who lands on them - foes too; fast-falling onto one sends him higher. Every bounce is a FLIP that can be cancelled into an attack.
- **Limit: SEE YA!** - a side swipe with his fist on fire. If it catches someone he carries them up into the sky on a flaming uppercut, a giant box of spring walls goes up round them, the camera closes in on him - "SEE YA!" - and he flings himself round the box through them 30 times (2% each = 60%), the last one launching them out of the sky. A miss just ends it.
- **Taunt**: BOING!

### WEB WARRIOR (`webw`, a TEST FIGHTER - Trinkets > TEST FIGHTERS) — an easy all-rounder (weight 0.96)
Mason's "Web Surfer": a kid with an old monitor for a head. Built to be fun and easy to pick up.
- **SIGNAL**: every hit he lands fills four Wi-Fi bars on his player plate (14 a hit, 10 a projectile hit, out of 100; fades if he lands nothing for 5 s). Full = **BROADBAND**: his next special comes out upgraded, then the bars start again.
- **INTERNET BLAST** (neutral): hold to LOAD a globe (1 s to full), let go to throw it. Tapped 5%, fully loaded 15% and it goes through people. BROADBAND: full at once, plus four little globes.
- **COPY / PASTE** (side): he drags a selection box out at them - the first foe it touches is COPIED (no damage, a dashed box stays round them for 3 s). Side again: PASTE - they're cut from wherever they are and pasted right in front of him into a slap (8%, pops them up). Great for pulling someone off a ledge or out of the air. BROADBAND: the paste hits 1.5x and STUCKs them in a web.
- **PIXEL SWARM** (up): he GLITCHES, then breaks into a swarm of pixels you can steer around (always drifting up; can't be hit; nibbles anyone it flies through, 1.5% a bite), then the pixels pull back together into him. Helpless after. BROADBAND: a faster swarm, double bites.
- **FIREWALL** (down): he pulls out a PIXELATED FIRE SHIELD (blocks of fire); hold special to keep it up (up to 5 s) and walk behind it. Hits from the front are BLOCKED - a projectile comes back as his fireball (1.3x), a punch gets the wall swatted into them (1.2x its damage, at least 8%); hits from behind land. Anyone touching the flames burns (2% every 14 frames, pushed back). Pressed while moving: **FIREWALL CHARGE** - a rush behind the wall that LAUNCHES the first foe it meets (13%). BROADBAND: hotter fire, a harder swat and charge (1.5x).
- **Costumes**: DEFAULT, DIAL-UP 98 (beige computer, teal desktop, orange fire), VAPOR DREAM (pastel sunset, pink-cyan fire), LIVE STREAMER (RGB strips, a headset, rainbow fire).
- **Limit: GO VIRAL** - the sky turns into a purple grid; pop-up windows rain on every foe (3% each), then a giant globe lands on each (18%, launches).
- **Taunt**: BUFFERING... (a shrug, a loading-wheel head tilt, a dab). Mason's own sound bytes go in `soundBytes` (taunt / big hit / KO / Limit).

### LIMIT (`limit`, a TEST FIGHTER - Trinkets > TEST FIGHTERS) — chainsaw rushdown with a transformation (weight 1.0; the demon 1.28)
An original anime-style scrapyard kid whose HANDS are chainsaws (one built onto each forearm) and a salvaged engine on his back.
- **Passive — TWIN SAW**: both hands are saws, so every normal that lands is followed 4 frames later by a bite from the other one (45% of its damage, the same knockback). His normals are NU's at x0.82 damage (the demon's x1.05) to make room for it.
- **Passive — REV**: a meter on his player plate in three GEARS (34 / 67 / 100). Saw hits rev it (7 a hit, 2.2 a grind bite), holding REV & RIP revs it, being hit costs a little (0.6 x the damage), and it idles down after 4 s without revving. Every saw special GRINDS - bites over and over that hold the foe on the chain - every 6 / 4 / 3 frames by gear, and his hits land 1 / 1.06 / 1.12x harder.
- **Neutral special**: REV & RIP - saws raised and revved (hold to keep revving; hold too long at full REV and the engine OVERHEATS: 8% to him, a blast round him, REV to 0), then a thrust that grinds and throws.
- **Side special**: SAW SKID - a low skid along the floor, saws dragging sparks (grinding), into a rising X-cut that launches. Once in the air.
- **Up special**: EXHAUST ROCKET - the engine backfires him upward, spinning like a buzz blade (grinds all round him). Helpless after.
- **Down special**: GROUND SAW - saws driven into the floor, a fan of sparks and splinters, grinding, then a pop-up; in the air a plunge. At FULL REV it's **IGNITION**: he becomes THE CHAINSAW DEMON (a cut-in freezes the world; a fire blast round him).
- **THE CHAINSAW DEMON**: heavier, longer and harder saws (x1.28 damage, x1.12 knockback), hits under 7% don't make it flinch, runs on FUEL (100, about 10 s) that every hit refuels (+3.2). Empty = the engine STALLS: back to himself, slowed (x0.7) and smoking for ~1.7 s. Specials: SAW STORM (a ring of red-hot chain flung out, hanging there grinding, then back), DEMON RUSH (a flat-out lunge goring through, press again for a second), HELL ENGINE (rising on fire, spinning), HELL DIVE (a slam that splits the floor, fire bursting up either side).
- **FATAL BLOW — LAST GEAR** (like MK11's): once he's at 100% or more (stamina: 30% health left), O fires it instead of his Limit (the Limit gauge keeps its charge). An armoured wind-up and a lunge; if it connects, a cinematic: his face, the rev, three slow cuts (6% each), the engine taking him, then the demon's uppercut - 32% in all and a huge launch - and he comes out of it as the demon on 60% fuel. It lands once per match; a whiff can be tried again after 8 s.
- **Limit**: REDLINE - the sky burns red, he becomes the demon (fuel full) and lunges from foe to foe (8 lunges x 2 bites), then one huge chop: 40% on one foe.
- **Costumes**: DEFAULT, HAZMAT (yellow suit, gas mask, green fire), ONI LACQUER (red-black lacquer plates and an oni mask, violet fire), ICEBREAKER (frosted saws and icicles, blue fire), NIGHT RIDER (rider's helmet and leathers, white-blue fire) and GOLDEN GEAR (gold trim and gilded saws, gold fire) - each redraws both forms and recolours his flames and sparks. His stage is THE SCRAPYARD; he has three loading screens (THE SCRAPYARD, IGNITION, NIGHT RIDER).

### HOW HARD?
Every fighter is rated 1-5 TO PLAY (execution) and TO LEARN (knowledge) in `src/data/fighterDifficulty.js`; the harder of the two is the rank (EASY / STRAIGHTFORWARD / INTERMEDIATE / ADVANCED / EXPERT). Shown in THE DOSSIERS (the HOW HARD? page and a tag on the file) and in THE RECORDS OFFICE's files.

## 10. Costumes and unlocks

- Each fighter has several colour variations, built by shifting hue/saturation/value of colour groups
  (`skins.js`), so shading survives.
- Some costumes swap whole sprite sets (Lacy: Samurai, Akatsuki, Battle-Worn).
- Some reshape effects and voice (`style`): `onebit` (terminal speech, glitch FX), `hero` (anime shouts, crystal blade),
  `rose` (petals), `samurai` (sakura, kanji, spin dragon).
- **Milestones**: every 25 KOs by a human with a fighter (25/50/75/100) unlocks one of four milestone costumes,
  saved in the browser. CPU, training and self-destruct KOs don't count. `?kos=N` in the URL sets the count for testing.
- **Picking a costume**: on FIGHTER SELECT every card has a SHIRT button in its top-left corner; click it (or Q / E, pad X / Y) and the card opens its WARDROBE - the costume swatches run down both sides of the fighter. Clicking one swaps the costume with a pixel dissolve: the old look breaks into blocks that fade away in a sweep as the new one shows through.
- Copies of the same fighter are told apart by costume, not tint.
- **LOST** (the shop's last tab): the TRUE SHOPKEEPER, HANZ / $@L - one man split down the middle: $@L the left half
  (blood red, one devil horn: sneaky, quick to anger, foolish) and HANZ the right (pale grey: tired, sad, smart). A 3D
  low-poly figure (rendered in Blender in a PS1 look: low resolution, wobbly vertices, baked light, dithered colour)
  leaning over a counter in a dark, dreamlike surrealist room, in a noir spy trench with a ring collar. Left alone he
  fidgets: twitches, kicks his feet up on the desk, or takes his mask off (a black void with two pinprick eyes); stand
  there 30 s doing nothing and he holds out his dripping clock-heart and stares at it. Now and then $@L snaps his
  fingers: fire sparks off them and the whole room turns hand-drawn (ink and watercolour, an eye for a moon, a fish
  with a house on its back, stairs into a cloud) while he stays 3D - snap again and it's back. Or he CLAPS: polygon shards burst off his
  hands and the room becomes a low-poly world (a faceted vapour-sun dusk, a candy checkerboard plain, pyramids with an
  eye, a polygon whale swimming through the sky, a gem with an eye on his desk) - clap again and it's back. Poke him too often and he settles it: a SECRET BOSS FIGHT on his own
  desk on HARD - three acts in three worlds (polygons, ink, the void once he takes his face off), each with its own
  cutscene, and a death where he shatters. He lets slip the deep
  lore now and then (what MEMORIES are, the star that split him, the dream, the crown's two faces, the Star-Eater).
  Sometimes his whole body glitches apart and pulls itself back together, and he sighs. He never stands perfectly still.
  His shelf: 4 drawn costumes, 2 recolours (THIRTEEN, NOIR), THE WAITING DREAM and THE DRAWN ROOM themes, the
  THIRTEEN O'CLOCK track, and the extras SECOND OPINION, DOOR TO NOWHERE and THE EYE. After a sale he may cackle into his palm.
  Everything on his desk can be clicked: each thing has its own lines, several hint at the TV shopkeeper's secret
  codes, the till pays out once, the candle can be blown out. The room is dark
  until you type HANZ or $@L (the name decides who greets you first); after that he's unlocked for good. He sells, in
  MEMORIES (the same coins): SLEEPWALKER (Soul Summoner), MELTED HOUR (Lacy), ROOM IN A BOWL (AERO), TWO-FACED (GNASH),
  2500 each; the stage theme THE WAITING DREAM (1200); the extras SECOND OPINION (his head pops up after KOs with a
  comment) and DOOR TO NOWHERE (two doors on the stage that teleport you), 800 each. His things are never on the other
  shelves or in the gacha machines.
- Three of his costumes come in and win out of his dream (arrival + win cutscene): SLEEPWALKER (a ring of candles lights,
  his floating door rises and opens and he drifts out asleep; outro DON'T WAKE UP - the beaten asleep in a four-poster
  bed, the room falling away into HANZ's dusk, the beaten turned to wax candles, the clock strikes thirteen and he blows
  them out), MELTED HOUR (a gold pocket watch swings in, its hands spinning backwards, melts into a pool and she rises out
  of it; outro OUT OF TIME - a clock tower, its face melting with the beaten sliding down it, a dream desert where they
  lie draped like melted watches, a pocket watch snapping shut on them) and TWO-FACED (a red and a grey mask half spin in
  and slam together over the spot, crack and burst; outro HEADS OR TAILS - a coin toss in a red-and-grey room, HEADS: the
  axe comes round, the screen split between laughing red and sorry grey, the coin landing on its edge). Their outros use
  HANZ's own music (THIRTEEN O'CLOCK, the dream track, CLOSING HOUR). ROOM IN A BOWL has neither yet.
- **ENCORE costumes** (one high-quality costume each, own animations, effects, sounds, a KO effect and an arrival):
  NULL REAPER (a scythe, souls pulled out of foes on hits, a gravestone with the victim's name on every KO, the bell
  on his CLICK, its own theme "Last Rites"), VANTA CHROME (liquid mirror, rainbow-shifting effects, mirror shards,
  KOs crack the screen - SHATTERED), GNASH HEAVY METAL (a mech suit with a chainsaw-axe, sparks and steam, TARGET
  DESTROYED on KOs) and MELODIE MOONLIGHT (a midnight pianist: piano keys of light under her feet as she moves, every
  hit in a combo the next note of a piano scale, KOs end in NOCTURNE - a crescent moon and FIN.).
- **CRITICAL ZOOM**: like Smash - a hit that will KO (its launch is run forward to see if it leaves a blast zone) or a
  huge one (knockback 15+) freezes the match for 0.7 s with the camera slammed in on the victim, the world dark round
  them, speed lines and an impact star in the attacker's colour, a boom; then a moment of slow motion as they fly.
- **Mythical MIRACLE costumes** (shop, 2000 coins): LUMEN PHOENIX (a firebird: beaked mask, burning crest, tail fan,
  talons; hovers and glides, wings of fire, reborn from her ashes on every respawn), KAMI KITSUNE (a paper fox spirit:
  snouted fox mask, hakama, a bell tree; crouches, dashes and pounces like a fox; nine paper tails, foxfires), VITRAIL
  JADE WYRM (a jade dragon: dragon helm with antlers, scale armour, the pearl in his hand; a dragon stance and a serpent
  glide; a glass dragon coiled round him) - each its own drawing, idle, run, taunt, one special's animation and arrival.
- **Own win cutscenes** for VANTA (NEON NOIR: a neon rooftop in the rain, one cut across the screen, comic panels, the
  city's lights going out), NULL (THE NULL SECOND: a clock stopped one tick before midnight, the world frozen grey,
  CLICK), GNASH (LAST CALL: a basement punk show, a stage dive, the axe through the amp) and MELODIE (ENCORE: a concert
  hall, the beaten as her orchestra, a bow and the curtain), each with its own short score. Then LUMEN (THE LAST STAR:
  the stars come down into a constellation round each of the beaten, then fall on them; a new purple star opens over her)
  and VITRAIL (THE ROSE WINDOW: in the Sanctum's chapel the empty window fills with glass a quarter at a time, then blazes
  and turns the beaten to stained glass that shatters).

## 11. CPU

CPUs press buttons on a virtual controller like a human. The difficulty settings (`DIFFICULTY` in config.js) are:

| | React (ticks) | Aggression | Shield chance | Accuracy | Mash |
|---|---|---|---|---|---|
| Easy | 26 | 0.35 | 0.08 | 0.6 | 0.08 |
| Medium | 14 | 0.6 | 0.22 | 0.8 | 0.18 |
| Hard | 6 | 0.85 | 0.4 | 0.95 | 0.32 |

## 12. Presentation

Pixel font "Press Start 2P", optional CRT filter, chiptune music per stage (generated by `tools/audio`),
an announcer voice for each fighter and stage, and a title screen with a live all-CPU demo match behind the logo.
Six menu styles to pick from in OPTIONS (BOLD ARCADE, RETRO REWIND, BUBBLE BLAST, GRAFFITI, SLICK!, CORRUPTED CODE);
they change only the menus - a match looks the same in every one.
The lore lives behind a counter: Trinkets > LORE is THE RECORDS OFFICE, where THE ARCHIVIST (a PS1-look 3D clerk whose
hand-drawn face the game animates) fetches a file on any name you type - fighters, bosses (their best pages sealed
until you beat them), world words and secret names (BACKROOMS: she reaches through a portal for it) - and every file
she gives you stays in your BRIEFCASE. Between requests she lives there: she changes the cassette in her boombox when a tape
ends (Mason's songs), makes herself hot cocoa, and five more secret names (internet mysteries) each have their own scene - and five video game legends, and three
CONFIDENTIAL files she fetches through a door that appears in the wall and vanishes when she snaps.
Left alone for 30 seconds she snaps herself into one of ten old video game worlds (our own homages: falling blocks, a neon maze, a marching sky, brick hills, a green field, a court, duck season, a sunset circuit, a rock field, a text cave) through a portal styled like it, grabs its iconic thing and snaps home; it goes on her TRINKET SHELF, each with a card of real history and her lore.

STORY MODE (main menu, the centre tile) is THE LONG NIGHT, in the spirit of Smash's World of Light: VESPERION has swallowed the sky and every fighter with it; you start as LUMEN and cross a world map of seven regions, freeing 50 SPIRITS (echoes wearing hollow copies of the fighters, each battle with its own rules - giant, metal, invisible, fog, poison floor, wind, low gravity, stamina, several foes at once...), rescuing the eleven other fighters (each freed in THE TAKE, a gloomy hollow stage used only for that; they then become playable in it) and beating the wardens who took the land, up to VESPERION himself. A freed spirit can go with you as your SUPPORT: its power and a perk. Before every battle a BATTLE PREP screen shows who you're about to fight and lets you pick your MAIN spirit (its full power and perk) and then up to two PRIMARY spirits (40% of their power each and their perk a tier weaker), and your fighter and costume, then FIGHT!. Three wardens - KAGARI, SMUDGE and THE COLOSSUS - have their own lands (THE NIGHT PARADE of anime demons, THE BLANK CANVAS of living art, THE BRASS FOUNDRY of steampunk machines), each a road of ten themed spirits up to the fight; standing in one changes the atmosphere - its colour over the screen, its own weather, its own music. A BONUS PORTAL one step from the start drops you into NO MAN'S LAND, a glitching sickly-yellow maze of demonic entities where the screen itself sometimes cracks (eight spirits, the last one MYTHIC); beating THE LAST EXIT SIGN opens the door under it into THE SOFT HOURS, a pastel dream with three more spirits and a calm eye in the sky. A second BONUS PORTAL leads to VIDEO GAME LAND, a sunny pixel world of pocket-handheld, 16-bit and 64-bit homages - five cheery spirits and KING POLYGON at the end of the level. Ten SECRET spirits (MYTHIC, the hardest battles in the game) hide off the paths until you free a whole region or open the right STAR CACHE. Cutscenes tell the story (the opening, each region, every rescue and warden, the finale and the ending).

---

## Design pillars (decided)
- **Every fighter plays completely differently.** No clones, no shared kits: each has their own mechanics
  (summons, possession, detonated orbs, a thrown sword, counters...). A new fighter should introduce at
  least one mechanic nobody else has.
- **Technical depth.** Characters reward practice: charge timing, setups (orb detonation, sword recall,
  souls), resource management (Limit, shield). Easy to start, with a lot to master.
- **Unique play styles.** Archetypes stay distinct (summoner, zoner, swordfighter...) and the roster keeps
  covering new ones rather than doubling up.

## Balance targets (decided)
- A typical **3-stock match lasts about 3 minutes** (4 players, CPUs on Hard).
- Fighters are usually **KO'd at around 120%**: a strong finisher (smash, back air, throw) at the ledge should
  kill around there, so the median damage at a KO should land near 120%.
- Measure with `npm run sim -- --matches 20 --stocks 3 --frames 72000`, which prints median KO % and match length.
- **Where it stands (Oct 2026, all-CPU sim):** KO % median about 117 (on target: Soul Summoner 119, Lacy 118,
  Mr Wake 112). Matches run about 90–115 s, Hard or Medium, 1v1 or 4 players: well short of 3 minutes. Damage piles up
  about 1.7× too fast for the target. (CPU-only matches likely run faster than human ones.)

## Notes
- Lacy is "she".
- Mr Wake's "Wake Bolt" was cut.

## Open design questions (decide)
- Lacy's tilt and aerial numbers (currently placeholders).
- Fighters 4+ and stages 6–7: planned names and concepts.

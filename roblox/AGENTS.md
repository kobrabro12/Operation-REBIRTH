# The Roblox port (`roblox/`)

A 2D Roblox version of Operation REBIRTH: same pixel art and fighting, drawn in a ScreenGui, plus Roblox features (lobby you walk around, queues, coins, a battle pass, daily/weekly challenges, a cosmetic locker, game passes, badges). It is **separate from the web game**: nothing here is in `npm run build`, and the web game never imports it.

Roster: all 12 main fighters, all free - Soul Summoner and Mr Wake (base + 4 costumes, their full ports), and LACY, NU, AERO, GNASH, LUMEN, VANTA, KAMI, VITRAIL, NULL, MELODIE (base + 2 costumes each; specials and Limits through `Sim/Kit`). Match stages: 7 of the web stages (`ROBLOX_STAGES` in `capture_stage.mjs`: Sky Sanctum, Verdant Spires, Gravemoon Bridge, Neon Arcade, Elderwood Hollow, Zen Garden, Aero Meadow; Castle Court's capture comes out empty, so it's skipped), captured with their platforms, spawns and blast zones. Before every match the players VOTE on one of 3 random stages (`beginVote` / `updateVotes` / `handlers.vote` in the server, `Screens.vote`; `VOTE_SECONDS` / `VOTE_CHOICES` in Config; a tie or no votes = random among the leaders). Lobby: THE SKY CITY.

Attack effects: every normal and up special sends a `swoosh` event (`Fighter:emitSwoosh`, shape by move in `SWOOSH_BY_MOVE`: arcs, low bars, jab streaks, spin rings), drawn by `drawSwooshes` in Renderer in the fighter's fx colour. Grabs, moves with their own `anim` and Lacy's strips skip it.

## The new fighters' specials (`Sim/Specials` + `Sim/Kit`)
The web game gives each newer fighter its own big code file; the Roblox version plays their specials through a few shared building blocks instead: shots (`Entities.Shot`: boomerangs, homing cranes, bubbles, axes), zones (`Entities.Zone`: NU's amp, LUMEN's stars, VITRAIL's void, VANTA's echo / save-state ghost), bursts, boxes, dashes, rises, flights, blinks (to the stick / behind the nearest foe), counters and heals, at set frames, with hold-to-charge. Each fighter's four specials + Limit are a spec in `Specials.luau`, numbers taken from the web def where they fit. Every Limit is the same shape: catch everyone in range (and in front, for some), hit them N times, launch them; `fx` picks its look (slash / sound / bubbles / axe / stars / neon / paper / glass / void / notes) and `dark` dims the stage. LACY is drawn with her own strips (`stripFor`), not a moves sheet.

## THE SKY CITY (the lobby)
`tools/roblox/lobby_art.py` draws it AND writes its collision (`Generated/LobbyMap.luau`), so they can't drift: three isles (west: TRAINING yard + LOCKER boutique; PLAZA: star statue, fountain, CHALLENGES board; east: the ARENA with three gates = the queue pads), rope bridges, cloud decks (SHOP tent, BATTLE PASS tower, sky garden, HALL OF CHAMPIONS balcony). Walk into a menu spot and press E (or tap the prompt) to open it; the TRAINING spot warps you to the VS CPU gate; the HALL shows the most wins (ordered data store `RebirthWins_v1`). The camera follows you between the city's bounds. Edit the layout in the script's `ISLES` / `BRIDGES` / `CLOUDS` / `PADS` / `SPOTS`, rerun it and `npm run roblox:plugin`.

## Layout
| Path | What |
|---|---|
| `src/shared/Config.luau` | Physics (`PHYS`, from `src/config.js`), blast zones, `MATCH` rules, lobby `PADS`, `GAMEPASS` ids (VIP, PREMIUM_PASS, XP2X, COINS2X - live on Roblox) / `PRODUCTS` / `BADGES` ids (0 = not set up: Studio falls back to coins), `SEASON` (30 tiers x 1000 XP, end date) |
| `src/shared/Cosmetics.luau` | Every item (costumes, KO effects, name plates, trails), rarity, how it's earned (`get`), the battle pass track `PASS`, daily / weekly challenge pools |
| `src/shared/Sim/` | The game itself, ported from the web game: `Fighter`, `Entities` (fireball, energy bolt, void orb, shadow pool, souls), `Match` (tick, hits, KOs, snapshot), `Cpu`, `Controller`. Runs on the server at 60 steps a second. |
| `src/shared/Generated/` | **Generated** by `tools/roblox/export.mjs` / `capture_stage.mjs`: fighter defs + frame tables (one `Frames_<atlas>` module per sheet page, because a Roblox script's Source is capped at 200,000 characters), stage art. Don't hand-edit. |
| `src/server/Main.server.luau` | Remotes, the lobby match, pads -> queues -> matches, results + rewards, the menu requests (`handlers.*`), purchases (`ProcessReceipt`), the Heartbeat loop |
| `src/server/PlayerData.luau` | DataStore `RebirthPlayers_v1`: coins, XP / tier, premium, owned, equipped, stats, claimed tiers, challenge progress, badges |
| `src/client/` | `Main` (remotes, sounds, F2 debug line in Studio), `Renderer` (sprites, effects, camera), `Hud`, `Screens` (locker, pass, challenges, shop, results, toasts), `Input` (keyboard / gamepad / touch), `Sprites`, `Ui` (the look kit) |
| `plugin/Builder.server.luau` | The `RebirthBuilder` Studio plugin's code |

Networking: the server owns the match. Clients send input every frame (`Input`, unreliable); the server sends a snapshot 30 times a second (`Snap`, unreliable), events (`Events`), screen changes (`State`) and answers menu requests (`Request`, a RemoteFunction). The client interpolates snapshots. A quick tap is latched in `Controller` so it still counts.

## Building and installing
1. `npm run roblox:export` - trims the fighter frames into 1024 px pages (`roblox/assets/`, git-ignored) and writes `src/shared/Generated/`; then renders Sky Sanctum from the web game (needs Chrome).
2. `python3 tools/roblox/lobby_art.py` (the city), then `npm run roblox:plugin` - packs every script into `roblox/build/RebirthBuilder.rbxmx` (the plugin) and `roblox/build/scripts.json`, and the art pages into art packs `roblox/build/art/art_<fighter>.json` (one per fighter + `art_stages`; ~29 MB, too much to carry inside the plugin). Fails if a script is over the 200,000-character limit.
3. In Studio (once): right-click ServerStorage > Insert > Import Roblox Model > the .rbxmx, then right-click it > Save / Export > **Save as Local Plugin**, and delete the copy. Studio Settings > "Allow Local Plugins To Create Assets" must be on.
4. The **Operation REBIRTH** toolbar: **Install Game** (writes every script into the place), **Upload Art** (pick every file in `roblox/build/art/` - type the names into the file box as `"a.json" "b.json"`; uploads each page as an image and writes `ReplicatedStorage.Rebirth.Assets`; skips pages already uploaded, so re-running after a failure only does the rest), **Update From File** (pick `scripts.json`: replaces the scripts, keeps the art - the fast loop after a code change).
5. F5 to playtest. In Studio, 2 CPU strollers fill the lobby and F2 shows what input is being sent.

Mason's place is saved as `Documents\OperationREBIRTH.rbxl` and published as the experience **Operation REBIRTH** (id 10789744685, start place 77759795092665; private until Mason releases it).
The game page's icon (512) and four 1920x1080 thumbnails come from `python3 tools/roblox/promo_art.py` (built from the real sprites and stage art at 640x360, scaled x3, titles in the game's pixel font) -> `roblox/build/promo/`; upload them in the Creator Hub (Game details).

## Before publishing (Mason's side)
- Game Settings > Security: **Enable Studio Access to API Services** (DataStore saving).
- Game passes are made: VIP 299, Premium Pass - Season 1 399, 2x Battle Pass XP 199, 2x Coins 249 (ids in `Config.GAMEPASS`; no pass pictures yet). Still to make: developer products (coin packs, tier skip) and badges.
- Music: the plugin can't upload audio; upload the tracks in the Creator Hub and add their ids.
- Only original content: YOUNG LINK / Navi / Triforce and any other borrowed characters must never come over.

## Gotchas
- Fonts have no star / sparkle glyphs: draw icons from Frames (see `DRAWN_KO` in Screens), don't use Unicode symbols beyond ✓ ★ ▼ ▦.
- `UDim2` has no `.Scale` - use `.X.Scale` / `.Y.Scale`.
- Snapshots: an `UnreliableRemoteEvent` drops anything over ~900 bytes, so a big snapshot (lots of shots / zones) goes through the reliable `SnapBig` instead; the client keeps them in frame order.
- A negative `ImageRectSize.X` flips a sprite (used for facing left).
- Keep match logic on frame counts and the match's `Random` - same rule as the web game.

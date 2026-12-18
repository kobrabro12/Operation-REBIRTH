# The Roblox port (`roblox/`)

A 2D Roblox version of Operation REBIRTH: same pixel art and fighting, drawn in a ScreenGui, plus Roblox features (lobby you walk around, queues, coins, a battle pass, daily/weekly challenges, a cosmetic locker, game passes, badges). It is **separate from the web game**: nothing here is in `npm run build`, and the web game never imports it.

Roster so far: Soul Summoner and Mr Wake (base look + 4 costumes each). Stage: Sky Sanctum.

## Layout
| Path | What |
|---|---|
| `src/shared/Config.luau` | Physics (`PHYS`, from `src/config.js`), blast zones, `MATCH` rules, lobby `PADS`, `GAMEPASS` / `PRODUCTS` / `BADGES` ids (0 = not set up: Studio falls back to coins), `SEASON` (30 tiers x 1000 XP, end date) |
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
2. `npm run roblox:plugin` - packs every script + every page into `roblox/build/RebirthBuilder.rbxmx` (the plugin, ~7 MB) and `roblox/build/scripts.json` (scripts only). Fails if a script is over the 200,000-character limit.
3. In Studio (once): right-click ServerStorage > Insert > Import Roblox Model > the .rbxmx, then right-click it > Save / Export > **Save as Local Plugin**, and delete the copy. Studio Settings > "Allow Local Plugins To Create Assets" must be on.
4. The **Operation REBIRTH** toolbar: **Install Game** (writes every script into the place), **Upload Art** (uploads the pages as images and writes `ReplicatedStorage.Rebirth.Assets`; skips pages already uploaded), **Update From File** (pick `scripts.json`: replaces the scripts, keeps the art - the fast loop after a code change).
5. F5 to playtest. In Studio, 2 CPU strollers fill the lobby and F2 shows what input is being sent.

Mason's place is saved as `Documents\OperationREBIRTH.rbxl`.

## Before publishing (Mason's side)
- Game Settings > Security: **Enable Studio Access to API Services** (DataStore saving).
- Create the game passes (VIP, Premium Pass), developer products (coin packs, tier skip) and badges, and put their ids in `Config.luau`.
- Music: the plugin can't upload audio; upload the tracks in the Creator Hub and add their ids.
- Only original content: YOUNG LINK / Navi / Triforce and any other borrowed characters must never come over.

## Gotchas
- Fonts have no star / sparkle glyphs: draw icons from Frames (see `DRAWN_KO` in Screens), don't use Unicode symbols beyond ✓ ★ ▼ ▦.
- `UDim2` has no `.Scale` - use `.X.Scale` / `.Y.Scale`.
- A negative `ImageRectSize.X` flips a sprite (used for facing left).
- Keep match logic on frame counts and the match's `Random` - same rule as the web game.

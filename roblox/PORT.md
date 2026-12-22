# Porting to Studio - the EZ way

Everything is already built. When Studio is open with `OperationREBIRTH.rbxl`:

1. **Get the files**: `roblox/build/RebirthBuilder.rbxmx`, `roblox/build/scripts.json` and every file in `roblox/build/art/` (Claude stages them in one folder; `npm run roblox:plugin` rebuilds them).
2. **Plugin (only when it changed)**: copy `RebirthBuilder.rbxmx` into `%LOCALAPPDATA%\Roblox\Plugins` and restart Studio (or Insert > Import model > Save as Local Plugin). Studio Settings > "Allow Local Plugins To Create Assets" stays on.
3. **Click INSTALL EVERYTHING** on the Operation REBIRTH toolbar and pick `scripts.json` + all the `art_*.json` at once (Ctrl+A in the folder). Scripts go in first, then any new art uploads (already-uploaded pages are skipped, so it's quick after the first time).
4. **F5**: play. Check THE RIFT (story), THE BREACH (bosses + DAILY BREACH), the PARTY button, G for emotes, the locker's EMOTES / TITLES tabs, the shop's second row.
5. **Publish** (File > Publish to Roblox).

## Creator Hub, when you want the money / badges live
- Developer products: COINS_500 (49), COINS_1500 (129), SKIP_TIER (75), STARTER_PACK (99), EMOTE_PACK (149) -> put the ids in `Config.PRODUCTS`.
- Badges: the ids in `Config.BADGES` (each is 0 until made; 0 = skipped).
- Until then Studio tests everything for free.

## What's in this pack (not yet in Studio)
STORY MODE, BOSS FIGHTS, and the feature pack (login streak, fighter mastery + GOLD looks, titles, emotes + wheel, DAILY BREACH, parties + friend bonus, starter / emote packs, 9 badges). Details: `AGENTS.md`.

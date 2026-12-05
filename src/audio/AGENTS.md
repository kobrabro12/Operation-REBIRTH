# src/audio/ — audio and voice lines

Sound effects, music, announcer and Mason's own voice lines.
The root `AGENTS.md` (rules, stack, map) applies too. Keep this file up to date when you change what it describes.

## Voice lines
Files: `src/data/voiceLines.js` (the list), `src/audio/voiceLines.js` (`voiceLine(scene, fighterId, event)`), files `public/assets/audio/voice/custom/`

Mason's own lines, made in the VOICE STUDIO artifact (source `tools/audio/voice_studio.html`: drop a recording, 28-band vocoder robot voice snapped to a key, SEND TO GAME -> artifact db collection `lines` {name, fighter, event, asset, seconds, preset, created} + a JSON asset {format: 'wav-base64', data}). "Add my voice lines" = ArtifactData list `lines`, Artifact read each `asset` id into a folder as `<id>.json`, then `python3 tools/audio/import_voice_lines.py rows.json folder` (rewrites the list, ogg+mp3). Recording: claude.ai pages can't use a microphone, so the same page is also served from the game site at `/voice-studio/` (`public/voice-studio/index.html` = `voice_studio.html` wrapped in a document - re-copy it after editing); there `HOSTED` is true: RECORD works and SAVE FOR THE GAME downloads `<fighter>__<event>__<name>.wav`; when Mason attaches those, `python3 tools/audio/import_voice_lines.py --wav FILES` adds them. The artifact copy's RECORD MY VOICE button links there. Events: pick (select screen, replaces the announcer) / taunt / limit / ko (gets KO'd) / win (results screen).

## Music notes
- `GAIN` in music.js: per-track volume multiplier on top of `playMusic`'s volume (`bgm_boss_kagari` x1.25; its file was also compressed to about -9 LUFS - original kept out of the repo).
- NULL's music skins `bgm_null_dotmatrix|cartridge|warrior|crystal|ashen|slugger` (SLUGGER = the ballpark organ: `organ()` drawbars + spinning speaker, `stomp()` / `clap()`; its outro `bgm_outro_slugger`, 12 s, timed to nullOutros.js) (`tools/audio/null_music.py`: one leitmotif in five eras of game music, levelled to -12 LUFS by `level()`); played when a human wears the costume (MatchScene.skinMusic).
- THE ARCHIVIST's tapes add `bgm_tape_internet` / `bgm_tape_shop` (Mason's lofi WAVs, `loudnorm` I=-11).
- MELODIE's theme `bgm_melodie` ("...This Is Not The End") and its third-movement layer `bgm_melodie_iii` ("Crescendo"): `tools/audio/melodie_music.py` - a mystical chase theme in the spirit of horror-game chase music (808, trap hats, a detuned lead, choir, risers, stutters) with a music box, harp and bells; levelled to -11 LUFS. Played by `skinMusic` from her def's `music`; fighterMelodie.js `mlMusic` swaps the two (music.js `nowPlaying()`).
- THE RECORDS OFFICE's theme `bgm_records_theme` = Mason's pixelated_audio 32 (`loudnorm` I=-11): the first of THE ARCHIVIST's TAPES and what plays with the tapes off.
- ENCORE sounds in sfx.js (sine partials): `toll` (REAPER's bell), `chrome` (CHROME's ping), `piano` (a C5 - play it at rate 2^(n/12) for other notes; MOONLIGHT), `soul` (a ghost's sigh), `steam`, `servo`, `clank` (HEAVY METAL).
- `tools/audio/encore_music.py`: NULL's REAPER music skin `bgm_null_reaper` ("Last Rites": low church organ, bell every two bars, choir, a walking pluck) and the default outros of VANTA / NULL / GNASH / MELODIE `bgm_outro_vanta|null|gnash|melodie` (10 s cutscenes, written ~11.5 s long so the loop's fold-round lands after the scene ends). New instruments there: `pluck`, `piano` (a grand), `guitar` (distorted power chords), `tick`, `glassnote`, `rain`.
- `crit` (a crack, then a deep rolling boom) and `critwhoosh` (the air rushing back in) - the CRITICAL ZOOM (src/scenes/critZoom.js).

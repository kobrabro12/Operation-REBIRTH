// Background music: one looping track at a time, shared by every scene. Asking for the track that is
// already playing does nothing, so the menu theme carries on unbroken from screen to screen.
// Volume follows settings.musicVolume (0..1) and changes live from the setup screen.
//
// Music STREAMS: each track plays from an <audio> element that downloads as it plays, instead of being
// loaded at boot and decoded whole into memory (a 3-minute stereo track is ~80 MB once decoded, and the
// game has ~45 minutes of music). Only the track that's playing is ever fetched.
// The element is wired into Phaser's Web Audio output, so the volume works on iPhones (which ignore
// <audio>.volume) and the game's mute applies. Sound effects and NU's amp songs (which need exact
// timing for ON BEAT) still load and play through Phaser as before.
import { settings } from '../settings.js';
import { audioCtx } from './sfx.js';

// Every music track: key 'bgm_<name>' plays public/assets/audio/music/<name>.ogg (or .mp3 where the
// browser can't play Vorbis). Add a new track's name here (tools/audio/*.py write the files).
export const TRACKS = [
  'title', 'select', 'arcade', 'sky', 'spires', 'forest', 'gravemoon', 'backrooms', 'aero', 'desert', 'slasher',
  'fractured', 'infected', 'endless_castle', 'construct', 'underground', 'zen_garden', 'baseplate_4', 'baseplate_5', 'baseplate_6', 'baseplate_10',
  // the 3D stages (tools/audio/n64_stage_music.py)
  'castle_court', 'jungle_falls', 'starlight_fountain',
  // CARTRIDGE KINGDOM, the NES stage (tools/audio/kingdom_music.py)
  'kingdom',
  // the MYTH stages (tools/audio/myth_music.py)
  'atlantis', 'yggdrasil', 'olympus',
  // HANZ & $@L's secret boss theme (tools/audio/hanz_boss_music.py)
  'boss_hanz',
  // WIPERWARE's DECAY MODE (tools/audio/boss_music.py decay)
  'boss_wiperware_decay',
  // STORY MODE: the map, the cutscenes, the ending (tools/audio/story_music.py)
  'story_map', 'story_cut', 'story_dawn', 'story_demon', 'story_steam', 'story_paint', 'the_take', 'scrapyard',
  // the BOSS FIGHTS themes (tools/audio/boss_music.py)
  'boss_colossus', 'boss_polygon', 'boss_demon', 'boss_knight', 'boss_machine', 'boss_smudge', 'boss_maestro', 'boss_stareater', 'boss_hopple', 'boss_kagari', 'boss_wiperware',
  // LEGENDARY KING POLYGON's theme: Mason's pixelated_audio 22
  'boss_legend',
  // the miracle costumes' outros (tools/audio/costume_outros.py)
  'outro_storm', 'outro_pharaoh', 'outro_starfarer',
  // battle music sold in the shop (tools/audio/shop_music.py; 'mason' = Mason's own pixelated_audio 12)
  ...['neon', 'lofi', 'chip', 'organ', 'surf', 'jazz', 'taiko', 'dream', 'boss', 'rain', 'sugar', 'disco', 'showtime', 'thirteen', 'mason',
    'noli', 'riphood', 'riphood2', 'soviet', 'korobeiniki', 'balalaika', 'troika'].map((n) => 'shop_' + n),
  // the TROPHY HALL (tools/audio/trophy_hall_music.py)
  'trophy_hall',
  // THE ARCHIVIST's cassettes in the RECORDS OFFICE: Mason's pixelated_audio 25, 27, 28 + his two lofi tapes (RUNNING FROM THE INTERNET, the pixel lofi shop theme)
  'tape_25', 'tape_27', 'tape_28', 'tape_internet', 'tape_shop',
  // THE RECORDS OFFICE's own theme: Mason's pixelated_audio 32 (the first cassette, and what plays with the tapes off)
  'records_theme',
  // NULL's five costume themes (tools/audio/null_music.py; skins.js `music`, played by MatchScene.skinMusic)
  'null_dotmatrix', 'null_cartridge', 'null_warrior', 'null_crystal', 'null_ashen', 'null_slugger', 'outro_slugger',
  // the ENCORE music (tools/audio/encore_music.py): REAPER's theme, the outros of VANTA / NULL / GNASH / MELODIE
  'null_reaper', 'outro_vanta', 'outro_null', 'outro_gnash', 'outro_melodie', 'outro_lumen', 'outro_vitrail',
  // MELODIE's theme (a mystical chase theme) and its THIRD MOVEMENT layer (tools/audio/melodie_music.py; melodie.js `music` / `musicIII`)
  'melodie', 'melodie_iii',
  // costume outro music (tools/audio/outro_music.py)
  ...['shrine', 'rosebud', 'abyss', 'dialup', 'western', 'monster', 'ragtime', 'victory', 'weather', 'cartridge', 'bride', 'ember', 'murder', 'heartwood', 'forge', 'keeper', 'devoted', 'surf', 'tide', 'aero64', 'pop', 'exec', 'sunshine', 'campfire'].map((n) => 'outro_' + n),
];
// the soul battles' themes (src/souls/encounters.js `music`), streamed from assets/audio/soul-battles/ like the rest
const SOUL_TRACKS = ['bill-cipher', 'shadow-young-link'];
const KNOWN = new Set([...TRACKS.map((n) => 'bgm_' + n), ...SOUL_TRACKS.map((n) => 'soul_music_' + n)]);
// tracks whose file name isn't simply the key without 'bgm_'
const FILES = { endless_castle: 'endless-castle' };
// tracks played louder than the volume asked for (Web Audio only - a plain <audio> element stops at 1)
const GAIN = { bgm_boss_kagari: 1.25, bgm_boss_wiperware: 0.6 };   // (WIPERWARE's: Mason's own track, mastered much louder than the rest)
export function musicExists(key) { return KNOWN.has(key); }
/** The key of the music playing now (null if none) - MELODIE switches her theme's layer by it. */
export function nowPlaying() { return currentKey; }

let ext = null;
function trackUrl(key) {
  if (!ext) ext = document.createElement('audio').canPlayType('audio/ogg; codecs="vorbis"') ? 'ogg' : 'mp3';
  if (key.startsWith('soul_music_')) return 'assets/audio/soul-battles/' + key.slice(11) + '.' + ext;
  const name = key.slice(4);
  return 'assets/audio/music/' + (FILES[name] || name) + '.' + ext;
}

let current = null, currentKey = null, base = 1;
const rotation = {};                                 // playlists: which track each one starts on next time

function setVol(t, v) {
  if (t.phaser) t.phaser.setVolume(v);
  else if (t.gain) t.gain.gain.value = v;
  else t.el.volume = Math.max(0, Math.min(1, v));
}

/**
 * Music that isn't one of the streamed TRACKS but was loaded into Phaser's audio cache (e.g. the soul
 * battle themes, `soul_music_<id>` in BootScene) plays through Phaser, the way all music used to.
 * Returns a track with the same shape as makeTrack's, or null when there's no such sound.
 */
function makePhaserTrack(scene, key, loop) {
  if (!scene.cache.audio.exists(key)) return null;
  const snd = scene.sound.add(key, { loop, volume: base * settings.musicVolume });
  return { key, phaser: snd, hidden: false };
}

// ONE <audio> element plays every streamed track, made once and kept: phones (iOS above all) only let an element play
// on its own after it has played once inside a touch, so a fresh element per track went silent whenever the music
// changed mid-game (a boss's second theme, the end of a cutscene) until the next tap. The first press primes it
// (`primeMusic`); after that any track can start on it. It's routed through Web Audio when there is a context -
// Phaser's, or on phones (where Phaser uses HTML5 audio) the sound effects' one - because iOS ignores an element's
// own volume: without the gain node the music slider and the cutscenes' ducking did nothing there.
const SILENT = 'data:audio/wav;base64,UklGRogAAABXQVZFZm10IBAAAAABAAEAQB8AAEAfAAABAAgAZGF0YWQAAACAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICA';
let shared = null;
/** The one music element (made on first use) and its gain node, if Web Audio could take it. */
function musicEl(scene) {
  if (!shared) {
    const el = new Audio(); el.preload = 'auto'; el.setAttribute('playsinline', '');
    shared = { el, gain: null };
    GESTURES.forEach((g) => window.addEventListener(g, primeMusic, { capture: true, passive: true }));
  }
  const sm = scene.sound, ctx = (sm && sm.context) || audioCtx();
  if (!shared.gain && ctx && ctx.createMediaElementSource) {
    try {
      const src = ctx.createMediaElementSource(shared.el), gain = ctx.createGain();
      src.connect(gain); gain.connect((sm && sm.context === ctx && sm.destination) || ctx.destination);
      shared.gain = gain;
    } catch (e) { shared.gain = null; }              // no Web Audio: the element's own volume instead
  }
  return shared;
}
/** The first press: if no track is waiting, a silent sound plays on the music element so the browser lets it play later. */
function primeMusic() {
  const el = shared && shared.el; if (!el) return;
  const done = () => GESTURES.forEach((g) => window.removeEventListener(g, primeMusic, { capture: true }));   // (only once a play worked: a press that doesn't count as one - a touch's pointerdown - leaves it listening)
  if (current && current.el === el) { if (el.paused && !current.hidden && current.want) el.play().then(done, () => {}); else if (!el.paused) done(); return; }
  el.src = SILENT; el.loop = false;
  el.play().then(() => { done(); if (!current || current.el !== el) { el.pause(); el.removeAttribute('src'); el.load(); } }).catch(() => {});   // (unless a track took the element meanwhile)
}

/** A streamed track `key` on the shared music element (looping or not), at the current music volume. */
function makeTrack(scene, key, loop) {
  const M = musicEl(scene), el = M.el;
  el.onended = null; el.loop = loop;
  const t = { el, key, gain: M.gain, src: null, hidden: false, shared: true, want: false };
  // its source can arrive late (the claude.ai copy hands it over as a blob: URL a moment after), and setting it
  // pauses the element - so once it can play, a track that should be playing starts (again)
  el.oncanplay = () => { if (current === t && t.want && el.paused && !t.hidden) el.play().catch(() => {}); };
  el.src = trackUrl(key);
  setVol(t, base * settings.musicVolume);
  return t;
}

// Browsers block audio until the first click / key press / tap: Phaser's own sounds wait for its unlock; if the
// browser still refuses, try again on the next press.
// the presses a browser counts as a user's go-ahead for sound (a touch counts at touchend / pointerup, not pointerdown)
const GESTURES = ['pointerdown', 'pointerup', 'mousedown', 'touchend', 'click', 'keydown'];
function start(scene, t) {
  t.pending = true;
  const go = () => {
    if (current !== t) return;
    t.pending = false;
    if (t.phaser) { t.phaser.pendingPlay = false; t.phaser.play(); return; }
    t.want = true;
    const p = t.el.play();
    if (p && p.catch) p.catch(() => {
      const off = () => GESTURES.forEach((g) => window.removeEventListener(g, retry));
      const retry = () => { if (current !== t) { off(); return; } if (t.hidden || !t.el.paused) return; t.el.play().then(off, () => {}); };   // (every press until one works)
      GESTURES.forEach((g) => window.addEventListener(g, retry));
    });
  };
  if (t.phaser && scene.sound.locked) { t.phaser.pendingPlay = true; scene.sound.once('unlocked', go); }
  else go();   // (a streamed track just tries: on phones Phaser's HTML5 audio can stay 'locked' for good, which left every track after the first waiting forever - a refusal waits for the next press instead)
}

function drop(t) {
  if (t.phaser) { try { t.phaser.stop(); t.phaser.destroy(); } catch (e) { /* already gone */ } return; }
  t.want = false;
  try { t.el.onended = null; t.el.oncanplay = null; t.el.pause(); t.el.removeAttribute('src'); t.el.load(); } catch (e) { /* already gone */ }   // (the element is kept for the next track)
}

// The game pauses its sounds when the tab is hidden; music does the same.
if (typeof document !== 'undefined') {
  document.addEventListener('visibilitychange', () => {
    if (!current || current.phaser) return;             // (Phaser pauses its own sounds)
    if (document.hidden) { current.hidden = !current.el.paused; if (current.hidden) current.el.pause(); }
    else if (current.hidden) { current.hidden = false; current.el.play().catch(() => {}); }
  });
}

/**
 * Plays one looping track: a streamed TRACKS key ('bgm_title'), or any music Phaser has loaded
 * ('soul_music_bill-cipher'). Asking for the track already playing does nothing.
 */
export function playMusic(scene, key, volume = 0.6) {
  if (key && key === currentKey && current) return;
  stopMusic();
  if (!key) return;
  base = volume * (GAIN[key] || 1);
  const t = KNOWN.has(key) ? makeTrack(scene, key, true) : makePhaserTrack(scene, key, true);
  if (!t) return;
  currentKey = key; current = t;
  start(scene, current);
}

// A rotating soundtrack: plays each track through once, then the next, round and round. Each time the
// same playlist is started again (the next match on that stage) it begins one track further on.
export function playPlaylist(scene, keys, volume = 0.6) {
  keys = keys.filter((k) => KNOWN.has(k));
  if (!keys.length) { stopMusic(); return; }
  const id = 'list:' + keys.join(',');
  if (id === currentKey && current) return;
  stopMusic();
  let i = rotation[id] || 0; rotation[id] = (i + 1) % keys.length;
  currentKey = id; base = volume;
  const next = () => {
    if (currentKey !== id) return;
    if (current) drop(current);
    const t = makeTrack(scene, keys[i % keys.length], false);
    i++;
    current = t;
    t.el.onended = () => { if (current === t) next(); };
    start(scene, t);
  };
  next();
}

/**
 * Plays a streamed track ONCE (no loop) and calls onEnd() when it finishes - THE ARCHIVIST's cassettes, where she
 * changes the tape when one runs out. Asking for the track already playing does nothing.
 */
export function playTrack(scene, key, onEnd, volume = 0.6) {
  if (key && key === currentKey && current) return;
  stopMusic();
  if (!KNOWN.has(key)) return;
  base = volume;
  const t = makeTrack(scene, key, false);
  currentKey = key; current = t;
  t.el.onended = () => { if (current === t && onEnd) onEnd(); };
  start(scene, t);
}

export function stopMusic() {
  if (current) drop(current);
  current = null; currentKey = null;
}

/**
 * What music is on right now, for tests and debugging (it doesn't matter whether a track streams or
 * plays through Phaser): key, whether it loops, plays or waits for the browser to allow sound, and its
 * length in seconds once known.
 */
export function musicState() {
  if (!current) return { key: null, loop: false, playing: false, pending: false, duration: 0 };
  if (current.phaser) {
    const s = current.phaser;
    return { key: current.key, loop: !!s.loop, playing: !!s.isPlaying, pending: !!current.pending || !!s.pendingPlay, duration: s.duration || s.totalDuration || 0, streaming: false };
  }
  const el = current.el;
  return { key: current.key, loop: el.loop, playing: !el.paused, pending: !!current.pending, duration: Number.isFinite(el.duration) ? el.duration : 0, streaming: true };
}

/** Turns the music down to `k` of its volume (0 = silent, 1 = back to normal) - a cutscene's silence. */
export function duckMusic(k) { if (current) setVol(current, base * settings.musicVolume * k); }

export function updateMusicVolume() { if (current) setVol(current, base * settings.musicVolume); }

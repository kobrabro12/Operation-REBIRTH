"""STORY MODE's music (src/scenes/StoryScene.js / StoryCutScene.js). All original, all synthesized (instruments from
n64_stage_music.py / null_music.py / encore_music.py / outro_music.py).

  story_map    "The Long Night"   the world map: 88 BPM, D minor turning to F major and back - a harp walking under a
                                  lone flute (LUMEN crossing the dark), strings underneath, a soft timpani on the bar;
                                  the second half lifts to F with a horn answering the flute (someone freed), then the
                                  flute alone again. 64 beats, loops.
  story_cut    "Echoes"           the cutscenes: 70 BPM, a low organ pedal, a slow choir and a bell tolling every bar,
                                  glass notes drifting like falling shards. 32 beats, loops under the talking.
  story_dawn   "First Light"      the ending: 96 BPM, C major - strings and choir, piano arpeggios, bells, the flute's
                                  theme from the map in full. 48 beats, loops.
  story_demon  "The Night Parade" KAGARI's land: 96 BPM, D in-scale (D Eb G A Bb) - taiko marching under it, a koto
                                  rippling, a shakuhachi's long bent notes, a low drone. 48 beats, loops.
  story_steam  "The Brass Foundry" THE COLOSSUS's land: 116 BPM, C minor oom-pah - a tuba-ish bass on the beat, an anvil
                                  on every fourth, ticking clockwork, a music box carrying the tune. 48 beats, loops.
  the_take     "The Take"         THE TAKE, the stage where the possessed fighters are freed: 60 BPM, nothing you could
                                  call a tune - a low organ drone with a minor second rubbing against it, a slow
                                  heartbeat on the timpani, a far-off choir breathing, a bell a long way down, glass
                                  notes falling a semitone apart. 32 beats, loops.
  story_paint  "The Blank Canvas" SMUDGE's land: 84 BPM, F lydian, a lazy waltz - pizzicato strings, a harp, glass notes
                                  dabbed on like paint. 48 beats, loops.

Run:  python3 tools/audio/story_music.py [name ...]   -> public/assets/audio/music/<name>.ogg (bgm_<name>)
"""
import os, sys
import numpy as np
sys.path.insert(0, os.path.dirname(__file__))
from outro_music import pad, timpani
from n64_stage_music import Song, strings, flute, harp, horn, crash
from null_music import choir, bell, organ
from encore_music import piano, glassnote, tick
from outro_music import shakuhachi, koto, musicbox
from n64_stage_music import pizz, bass
from shop_music import taiko
from boss_music import anvil

# the map's theme (MIDI note, beats); None = a rest. D minor, then F major
THEME_A = [(62, 1.5), (65, 0.5), (69, 2), (67, 1), (65, 1), (64, 2), (62, 2), (None, 2), (60, 1.5), (62, 0.5), (64, 2), (65, 1), (64, 1), (62, 4)]
THEME_B = [(65, 1.5), (69, 0.5), (72, 2), (70, 1), (69, 1), (67, 2), (69, 2), (None, 2), (72, 1.5), (74, 0.5), (72, 2), (70, 1), (67, 1), (69, 4)]


def tune(s, notes, start, inst, **kw):
    """Plays a list of (note, beats) from `start`; returns the beat after it."""
    b = start
    for mi, d in notes:
        if mi is not None: s.put(inst(mi, d * s.beat * 0.95, **kw), b, 0.15)
        b += d
    return b


def story_map():
    """THE LONG NIGHT (see the top of the file)."""
    s = Song(88, 64)
    prog = [(50, 'm'), (46, 'M'), (48, 'M'), (45, 'm'), (50, 'm'), (46, 'M'), (43, 'm'), (45, 'M'),       # Dm Bb C Am Dm Bb Gm A
            (53, 'M'), (48, 'M'), (50, 'm'), (46, 'M'), (53, 'M'), (48, 'M'), (46, 'M'), (45, 'M')]       # F C Dm Bb F C Bb A
    for i, (r, q) in enumerate(prog):
        third = 4 if q == 'M' else 3
        s.put(strings([r - 12, r, r + third + 12, r + 19], 4 * s.beat, 0.45), i * 4, 0)
        for k, m in enumerate([r, r + 7, r + 12, r + third + 12, r + 19, r + third + 12, r + 12, r + 7]):   # the walking harp
            s.put(harp(m + 12, 1.2, 0.55 if k % 2 else 0.7), i * 4 + k * 0.5, -0.3)
        s.put(timpani(r - 12, 1.2, 0.35 if i % 2 else 0.5), i * 4, 0)
    tune(s, THEME_A, 2, flute, vel=0.7)                                             # the lone flute
    tune(s, THEME_B, 34, flute, vel=0.75)                                            # F major: it lifts
    tune(s, [(m - 12 if m else None, d) for m, d in THEME_B[:7]], 42, horn, vel=0.55)  # (a horn answers)
    for b in (16, 48): s.put(bell(86, 2.5, 0.35), b, 0.5)
    s.render('story_map', wet=0.45, room=3.2)


def story_cut():
    """ECHOES (see the top of the file)."""
    s = Song(70, 32)
    for i, r in enumerate([38, 34, 36, 33, 38, 34, 31, 33]):                       # D Bb C A D Bb G A (low)
        for m in (r, r + 12): s.put(organ(m, 4 * s.beat, 0.3), i * 4, 0)
        s.put(bell(r + 36, 3.0, 0.3), i * 4, -0.4)
    s.put(choir([50, 57, 62, 65], 16 * s.beat, 0.45, 'oh'), 0, 0)
    s.put(choir([46, 53, 58, 62], 16 * s.beat, 0.45, 'oh'), 16, 0)
    rng = np.random.default_rng(7)
    for i in range(18):                                                              # shards falling
        s.put(glassnote(int(74 + rng.choice([0, 3, 5, 7, 10, 12])), 1.4, 0.25), float(rng.uniform(0, 31)), float(rng.uniform(-0.7, 0.7)))
    s.render('story_cut', wet=0.6, room=4.0)


def story_dawn():
    """FIRST LIGHT (see the top of the file)."""
    s = Song(96, 48)
    prog = [48, 43, 45, 41, 48, 43, 41, 43, 48, 45, 41, 43]                         # C G Am F C G F G C Am F G
    minor = {45}
    for i, r in enumerate(prog):
        t3 = 3 if r in minor else 4
        s.put(strings([r - 12, r, r + t3 + 12, r + 19], 4 * s.beat, 0.6), i * 4, 0)
        s.put(choir([r + 12, r + t3 + 12, r + 19], 4 * s.beat, 0.4, 'ah'), i * 4, 0)
        for k, m in enumerate([r + 12, r + 19, r + 24, r + t3 + 24]):
            s.put(piano(m, 1.0, 0.45), i * 4 + k, 0.2)
    up = [(m + 10 if m else None, d) for m, d in THEME_A]                            # the map's theme, in C, in the light
    b = tune(s, up, 0, flute, vel=0.8)
    tune(s, [(m + 7 if m else None, d) for m, d in THEME_B[:10]], b, horn, vel=0.6)
    s.put(crash(0.5), 0, 0); s.put(timpani(36, 1.5, 0.7, roll=0.4), 0, 0)
    for k in range(6): s.put(bell(84 + [0, 4, 7, 12, 7, 4][k], 2.5, 0.35), 24 + k * 0.5, (-1) ** k * 0.4)
    s.render('story_dawn', wet=0.45, room=3.4)


def story_demon():
    """THE NIGHT PARADE (see the top of the file)."""
    s = Song(96, 48)
    IN = [50, 51, 55, 57, 58, 62, 63, 67, 69, 70, 74]                                # D in-scale over two octaves
    for bar in range(12):
        b = bar * 4
        s.put(pad([38, 45, 50], 4 * s.beat, 0.35), b, 0)                              # the low drone
        for k, (big, v) in enumerate([(1, 1), (0, 0.5), (0, 0.6), (1, 0.8), (0, 0.5), (1, 0.9), (0, 0.4), (0, 0.6)]):
            s.put(taiko(0.55 * v, big=bool(big)), b + k * 0.5, -0.2 if big else 0.25)  # the parade marching
        for k in range(8):                                                           # the koto rippling up and down
            i = [0, 2, 3, 4, 5, 4, 3, 2][k] + (2 if bar % 4 == 3 else 0)
            s.put(koto(IN[i] + 12, 1.2, 0.35 if k % 2 else 0.45), b + k * 0.5, 0.35)
    mel = [(74, 3), (70, 1), (69, 2), (67, 2), (63, 3), (62, 1), (58, 4), (None, 4),
           (62, 2), (63, 1), (67, 1), (69, 3), (70, 1), (69, 2), (67, 1), (63, 1), (62, 8)]
    b = 4
    for mi, d in mel:                                                                 # the shakuhachi, bending into its notes
        if mi is not None: s.put(shakuhachi(mi, d * s.beat * 0.95, 0.5, accent=d >= 3), b, -0.15)
        b += d
    for b in (0, 16, 32): s.put(bell(74, 3.0, 0.3), b, 0.5)
    s.render('story_demon', wet=0.5, room=3.4)


def story_steam():
    """THE BRASS FOUNDRY (see the top of the file)."""
    s = Song(116, 48)
    prog = [36, 41, 43, 36, 32, 34, 43, 36, 36, 41, 32, 43]                           # Cm Fm G Cm Ab Bb G Cm Cm Fm Ab G
    minor = {36, 41}
    for i, r in enumerate(prog):
        t3 = 3 if r in minor else 4
        for k in range(4):                                                            # oom-pah: bass on 1 and 3, chord on 2 and 4
            if k % 2 == 0: s.put(bass(r + (7 if k == 2 else 0), 0.8 * s.beat, 0.8), i * 4 + k, -0.1)
            else: s.put(strings([r + 12, r + t3 + 12, r + 19], 0.4 * s.beat, 0.35), i * 4 + k, 0.1)
        s.put(anvil(0.6), i * 4 + 3.5, 0.45)                                          # the anvil on the off-beat of four
        for k in range(8): s.put(tick(0.45 if k % 2 else 0.7), i * 4 + k * 0.5, -0.5)   # the clockwork
    mel = [(72, 1), (75, 1), (79, 2), (77, 1), (75, 1), (74, 2), (72, 1), (74, 1), (75, 1), (77, 1), (79, 4),
           (80, 1), (79, 1), (77, 2), (75, 1), (74, 1), (72, 2), (71, 1), (72, 1), (74, 1), (71, 1), (72, 4)]
    b = tune(s, mel, 0, musicbox, vel=0.55)
    tune(s, [(m - 12, d) for m, d in mel[:11]], b, musicbox, vel=0.45)
    s.render('story_steam', wet=0.3, room=2.2)


def story_paint():
    """THE BLANK CANVAS (see the top of the file)."""
    s = Song(84, 48)                                                                  # sixteen bars of 3/4
    prog = [53, 55, 57, 52, 53, 55, 50, 48, 53, 55, 57, 52, 50, 55, 48, 53]          # F G(lydian II) Am Em F G Dm C ...
    minor = {57, 52, 50}
    for i, r in enumerate(prog):
        t3 = 3 if r in minor else 4
        s.put(pizz(r - 12, 0.5, 0.8), i * 3, -0.2)                                    # oom-pah-pah
        for k in (1, 2): s.put(pizz(r + t3, 0.35, 0.5), i * 3 + k, 0.15); s.put(pizz(r + 7, 0.35, 0.45), i * 3 + k, 0.25)
        s.put(harp(r + 12 + [0, t3, 7][i % 3], 1.6, 0.45), i * 3 + 1.5, 0.4)
    mel = [(77, 2), (79, 1), (81, 2), (83, 1), (84, 3), (None, 3), (81, 2), (79, 1), (77, 2), (76, 1), (74, 3), (None, 3),
           (77, 2), (79, 1), (81, 1), (83, 1), (84, 1), (88, 3), (86, 3), (84, 2), (83, 1), (81, 3), (77, 6)]
    tune(s, mel, 0, flute, vel=0.5)
    rng = np.random.default_rng(11)
    for i in range(14):                                                               # dabs of paint
        s.put(glassnote(int(84 + rng.choice([0, 2, 4, 6, 7, 9, 11])), 1.2, 0.22), float(rng.uniform(0, 47)), float(rng.uniform(-0.7, 0.7)))
    s.render('story_paint', wet=0.45, room=2.8)


def the_take():
    """THE TAKE (see the top of the file)."""
    s = Song(60, 32)
    for i in range(4):                                                               # the drone, a semitone rubbing at it
        s.put(organ(26, 8 * s.beat, 0.35, bright=0.4), i * 8, -0.2); s.put(organ(38, 8 * s.beat, 0.2, bright=0.4), i * 8, 0.2)
        s.put(pad([39, 45] if i % 2 else [39, 46], 8 * s.beat, 0.22), i * 8, 0)
        s.put(choir([50, 53, 56] if i % 2 else [50, 53, 57], 8 * s.beat, 0.16, 'oh'), i * 8, 0.3)
    for b in range(0, 32, 2):                                                        # the heartbeat
        s.put(timpani(31, 0.6, 0.5), b, 0); s.put(timpani(31, 0.5, 0.32), b + 0.35, 0)
    for b in (4, 20): s.put(bell(50, 5.0, 0.28), b, -0.5)
    rng = np.random.default_rng(13)
    for i in range(10):                                                              # glass notes, a semitone apart
        m = int(rng.choice([74, 75, 79, 80, 86])); at = float(rng.uniform(0, 30))
        s.put(glassnote(m, 1.6, 0.16), at, float(rng.uniform(-0.8, 0.8))); s.put(glassnote(m + 1, 1.4, 0.1), at + 0.5, float(rng.uniform(-0.8, 0.8)))
    s.render('the_take', wet=0.7, room=4.6)


if __name__ == '__main__':
    names = sys.argv[1:] or ['story_map', 'story_cut', 'story_dawn', 'story_demon', 'story_steam', 'story_paint', 'the_take']
    for n in names: globals()[n](); print('wrote', n)

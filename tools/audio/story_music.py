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

Run:  python3 tools/audio/story_music.py [name ...]   -> public/assets/audio/music/<name>.ogg (bgm_<name>)
"""
import os, sys
import numpy as np
sys.path.insert(0, os.path.dirname(__file__))
from outro_music import pad, timpani
from n64_stage_music import Song, strings, flute, harp, horn, crash
from null_music import choir, bell, organ
from encore_music import piano, glassnote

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


if __name__ == '__main__':
    names = sys.argv[1:] or ['story_map', 'story_cut', 'story_dawn']
    for n in names: globals()[n](); print('wrote', n)

"""The win-cutscene scores of LUMEN and VITRAIL (sanctumOutros.js, 600 frames = 10 s each, written ~11.5 s long so the
cutscene ends before the loop folds round). All original, all synthesized (instruments from encore_music.py /
null_music.py / n64_stage_music.py / outro_music.py). Beats at 120 BPM: beat b = b / 2 seconds = frame 30 b.

  outro_lumen    "The Last Star"    D major: a soft pad and twinkling high bells for the night (0-2.3 s); a rising piano
                                    arpeggio as she lifts her staff, one chime for each constellation lighting (2.8 / 3.3 /
                                    3.8 s); a choir swell on her eyes (4.8 s); a falling glissando of bells for the STARFALL
                                    and the hit (6.6 s) - timpani, crash, strings; a glass note and the choir for the new
                                    star (7.2 s on)
  outro_vitrail  "The Rose Window"  A minor to C: a tolling bell and an organ pedal in the dark chapel (0-2.2 s); a chord
                                    and a glass chime for each quarter of the window filling (2.5 / 3.1 / 3.6 / 4.2 s); a
                                    high choir on his mask (5 s); the full organ and choir as the window blazes (6.7 s),
                                    a cluster of bells for the glass shattering (7.4 s), a held C major to the end

Run:  python3 tools/audio/sanctum_outros.py [name ...]   -> public/assets/audio/music/<name>.ogg (bgm_<name>)
"""
import os, sys
import numpy as np
sys.path.insert(0, os.path.dirname(__file__))
from outro_music import SR, secs, bp, noise, pad, timpani
from n64_stage_music import Song, strings, crash
from null_music import choir, bell, organ, level
from encore_music import piano, glassnote


def shatter(vel=1.0):
    """Glass breaking: a bright crack of noise, then a scatter of tiny high pings."""
    n = secs(1.6); t = np.arange(n) / SR; x = bp(noise(n), 3000, 11000) * np.exp(-t / 0.05) * 0.6
    rng = np.random.default_rng(3)
    for i in range(40):
        k = int(rng.integers(secs(0.02), n - 2000)); f = rng.uniform(3000, 7000); m = np.arange(1800) / SR
        x[k:k + 1800] += np.sin(2 * np.pi * f * m) * np.exp(-m / 0.03) * 0.12 * np.exp(-k / n * 2)
    return x * vel


def outro_lumen():
    """THE LAST STAR (see the top of the file)."""
    s = Song(120, 23); D = 62
    s.put(pad([D - 24, D - 12, D - 8, D - 5, D - 1], 9 * s.beat, 0.7), 0, 0)             # the night: Dmaj7
    rng = np.random.default_rng(11)
    for i in range(14):                                                                  # stars twinkling
        s.put(bell(D + 24 + int(rng.choice([0, 2, 4, 7, 9, 11])), 1.6, 0.35), i * 0.33, float(rng.uniform(-0.6, 0.6)))
    for i, m in enumerate([D, D + 4, D + 7, D + 11, D + 12, D + 16, D + 19, D + 23]):    # she lifts the staff: a rising arpeggio
        s.put(piano(m, 0.5, 0.5 + i * 0.05), 4.66 + i * 0.25, 0.1)
    for i, m in enumerate([D + 19, D + 23, D + 26]):                                     # a chime per constellation
        s.put(bell(m + 12, 3.0, 0.8), 5.66 + i, -0.4 + i * 0.4); s.put(glassnote(m + 12, 1.2, 0.6), 5.66 + i, 0)
    s.put(pad([D - 17, D - 10, D - 5, D], 4 * s.beat, 0.7), 8, 0)                       # (G under the third one)
    s.put(choir([D - 5, D, D + 4, D + 9], 2.6 * s.beat, 0.8, 'ah'), 9.66, 0)            # her eyes
    for i in range(16):                                                                  # the STARFALL: bells tumbling down
        s.put(bell(D + 36 - [0, 2, 4, 7, 9][i % 5] - 12 * (i // 5), 1.2, 0.55), 12 + i * 0.07, (-1) ** i * 0.5)
    HIT = 13.14
    s.put(timpani(D - 24, 1.5, 1.0, roll=0.3), HIT, 0); s.put(crash(1.1), HIT, 0)
    s.put(strings([D - 12, D - 5, D, D + 4, D + 7], 3 * s.beat, 1.0), HIT, 0)
    s.put(piano(D - 24, 3.0, 0.9), HIT, 0); s.put(piano(D - 12, 3.0, 0.7), HIT, 0)
    s.put(glassnote(D + 31, 4.0, 1.0), 14.33, 0); s.put(bell(D + 36, 4.0, 0.7), 14.33, 0.2)   # the new star
    s.put(choir([D - 12, D - 5, D + 4, D + 7, D + 12], 6.5 * s.beat, 0.85, 'ah'), 15.66, 0)
    s.put(strings([D - 24, D - 12, D - 5, D + 4], 6.5 * s.beat, 0.7), 15.66, 0)
    s.render('outro_lumen', wet=0.5, room=3.8)


def outro_vitrail():
    """THE ROSE WINDOW (see the top of the file)."""
    s = Song(120, 23); A = 57
    s.put(bell(A - 24, 5.0, 1.0), 0, 0); s.put(bell(A - 24, 4.0, 0.7), 2.4, 0)          # the toll
    s.put(organ(A - 36, 4.6 * s.beat, 0.7, 0.2), 0, 0)
    s.put(choir([A - 12, A - 9, A - 5], 4.4 * s.beat, 0.4, 'oh'), 0.5, 0)
    chords = [[A - 12, A - 9, A - 5], [A - 16, A - 12, A - 9], [A - 9, A - 5, A - 2], [A - 14, A - 10, A - 7]]   # Am, F, C, G
    for q, at in enumerate((5.0, 6.13, 7.27, 8.4)):                                      # each quarter of the window filling
        s.put(organ(chords[q][0] - 12, 1.1 * s.beat * 2, 0.6, 0.5), at, 0)
        for m in chords[q]: s.put(organ(m, 1.1 * s.beat * 2, 0.35, 0.7), at, 0)
        s.put(glassnote(chords[q][2] + 24, 1.4, 0.8), at, (q - 1.5) * 0.4); s.put(bell(chords[q][2] + 24, 1.6, 0.5), at, (q - 1.5) * 0.4)
    s.put(choir([A, A + 3, A + 7, A + 12], 3 * s.beat, 0.8, 'ah'), 10, 0)                # his mask in the coloured light
    C = 60
    s.put(organ(C - 36, 7 * s.beat, 1.0, 0.6), 13.33, 0)                                  # the window blazes
    for m in (C - 24, C - 12, C - 5, C, C + 4, C + 7): s.put(organ(m, 7 * s.beat, 0.45, 1.0), 13.33, 0)
    s.put(choir([C - 12, C - 5, C, C + 4, C + 7], 7 * s.beat, 1.0, 'ah'), 13.33, 0); s.put(crash(0.9), 13.33, 0)
    s.put(timpani(C - 24, 1.4, 0.9, roll=0.6), 12.66, 0)
    s.put(shatter(1.0), 14.8, 0)                                                           # the glass shatters
    for i, m in enumerate([C + 36, C + 31, C + 28, C + 24, C + 19, C + 16]): s.put(bell(m, 1.6, 0.5), 14.8 + i * 0.1, (-1) ** i * 0.5)
    s.render('outro_vitrail', wet=0.55, room=4.2)


SONGS = {'outro_lumen': outro_lumen, 'outro_vitrail': outro_vitrail}
if __name__ == '__main__':
    for name in (sys.argv[1:] or SONGS):
        SONGS[name]()
        level(name)

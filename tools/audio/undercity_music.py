"""THE UNDERCITY's theme for the Roblox version of Operation REBIRTH, made with chiptune.py.
Run:  python3 tools/audio/undercity_music.py OUT_DIR      (writes undercity.wav)
then  ffmpeg -i undercity.wav -c:a libvorbis -q:a 4 undercity.ogg      (upload it in the Creator Hub, id -> Config.MUSIC)

"Level Hum": an original 8-bit Backrooms track - only the four NES-style channels (two pulses, a triangle, noise), no
reverb or tape effects; any echo is the old trick of replaying a note quieter a beat later. 72 BPM, 32 bars (about
1:47), loops seamlessly.
  the hum     - a low 12.5% pulse droning on one note, pulsing like a fluorescent tube that's about to go
  the flicker - short noise ticks in uneven clumps (a light stuttering), and now and then a long buzz
  the bass    - a triangle creeping up and down a half step, never settling
  the maze    - a slow pulse arpeggio over whole-tone chords (no home key), with its echo, the same shape every
                time but shifted, like walking past the same corner again
  the call    - a thin melody fragment a tritone away, sparse, that stops before it finishes
"""
import os, sys
import numpy as np
sys.path.insert(0, os.path.dirname(__file__))
from chiptune import Track, SR

OUT = sys.argv[1] if len(sys.argv) > 1 else '.'
BARS = 32
BEATS = BARS * 4
t = Track(72, BEATS)
rng = np.random.default_rng(1717)

# ---- the hum: a low pulse note re-struck every half beat, its volume wavering like a failing tube
for k in range(BEATS * 2):
    b = k * 0.5
    g = 0.026 + 0.01 * np.sin(k * 0.37) + (0.012 if k % 7 == 0 else 0)
    t.pulse(34, 0.5, b, g, duty=0.125, release=0.02)
    t.pulse(46, 0.5, b, g * 0.35, duty=0.125, release=0.02)   # its buzzing overtone

# ---- the bass: a triangle that creeps a half step and back, 4 bars per move
BASS = [38, 39, 38, 37, 38, 39, 41, 39]
for i in range(BARS // 4):
    t.tri(BASS[i % len(BASS)], 15.5, i * 16, 0.12)

# ---- the maze: whole-tone chord arpeggios (C D E F# G# A#), 2 bars each, the shape repeated but shifted
WHOLE = [[60, 64, 68, 72], [62, 66, 70, 74], [58, 62, 66, 70], [64, 68, 72, 76]]
for i in range(BARS // 2):
    if i in (6, 7, 14):
        continue   # gaps where it just goes quiet
    ch = WHOLE[i % 4]
    beat = i * 8
    pattern = [0, 2, 1, 3, 2, 0, 3, 1]
    for k, p in enumerate(pattern):
        m = ch[p]
        b = beat + k
        t.pulse(m, 0.45, b, 0.11, duty=0.25, decay=3, release=0.08)
        t.pulse(m, 0.45, b + 0.75, 0.045, duty=0.25, decay=3, release=0.08)   # the echo: same note, quieter, later

# ---- the call: a thin fragment a tritone up, that never gets to finish (bars 9-12, 21-24, 29-30)
CALL = [(78, 1.5), (77, 0.5), (73, 3), (None, 1), (78, 1), (77, 1), (72, 4), (None, 4)]
for start in (32, 80, 112):
    b = start
    for m, length in CALL:
        if start == 112 and b >= start + 7:
            break   # the last time it stops mid-phrase
        if m is not None:
            t.pulse(m, length * 0.9, b, 0.085, duty=0.5, vib=0.004, attack=0.03, release=0.15)
            t.pulse(m, length * 0.9, b + 0.5, 0.022, duty=0.5, attack=0.03, release=0.15)
        b += length

# ---- the flicker: noise ticks in uneven clumps, and a long buzz every so often
b = 0.0
while b < BEATS - 1:
    b += float(rng.choice([1.5, 2.25, 3.0, 4.75, 6.0]))
    for k in range(int(rng.integers(2, 6))):
        tb = b + k * 0.125
        if tb < BEATS - 0.1:
            t.hat(tb, 0.12, 0.03)
for buzz in (24, 56, 88, 120):   # a long electrical buzz: a 120 Hz square roughened with noise
    n = int(1.5 * 60 / 72 * SR)
    tt = np.arange(n) / SR
    env = np.minimum(1, tt / 0.05) * np.minimum(1, (tt[-1] - tt) / 0.2)
    sig = np.sign(np.sin(2 * np.pi * 120 * tt)) * 0.6 + rng.choice([-1.0, 1.0], n) * 0.4
    t.add(sig * env, buzz, 0.035)

secs = t.save(os.path.join(OUT, 'undercity.wav'))
print('undercity.wav', round(secs, 1), 's')

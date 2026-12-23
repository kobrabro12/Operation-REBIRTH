"""THE UNDERCITY's theme for the Roblox version of Operation REBIRTH, made with chiptune.py.
Run:  python3 tools/audio/undercity_music.py OUT_DIR      (writes undercity.wav)
then  ffmpeg -i undercity.wav -c:a libvorbis -q:a 4 undercity.ogg      (upload it in the Creator Hub, id -> Config.MUSIC)

"Lantern Hours": 62 BPM, 32 bars (about two minutes), loops seamlessly. An original liminal 8-bit piece: the feeling
of a place you half remember - warm, empty, and very slightly wrong.
  the chords   - D major 7, B minor 9, G major 7 #11, A suspended: soft, unresolved, never landing on home
  the bass     - a 4-bit triangle on long roots
  the music box - a slow 12.5% pulse arpeggio, echoing as if down a long hall
  the melody   - two square waves a few cents apart (they beat against each other), long notes, sighing down
  wrong notes  - now and then a flattened sixth where the major one should be
  the tape     - everything wobbles in pitch (wow and flutter), with soft hiss and cave drips
  the room     - a long circular echo, so the tail wraps into the loop's start
"""
import os, sys
import numpy as np
sys.path.insert(0, os.path.dirname(__file__))
from chiptune import Track, SR

OUT = sys.argv[1] if len(sys.argv) > 1 else '.'
BARS = 32
t = Track(62, BARS * 4)
rng = np.random.default_rng(1313)

# ---- chords, one per 2 bars (8 beats); the last pass slips a flattened 6th in
CHORDS = [
    (38, [62, 66, 69, 73]),   # D maj7
    (35, [59, 62, 66, 73]),   # B min9
    (31, [59, 62, 66, 73]),   # G maj7 #11 (over G)
    (33, [57, 62, 64, 69]),   # A sus2/4
]
for i in range(BARS // 2):
    root, notes = CHORDS[i % 4]
    beat = i * 8
    t.tri(root, 8, beat, 0.40)
    t.tri(root + 12, 2, beat + 6, 0.14)
    # the music box: up-and-down arpeggio, quavers, very soft
    seq = notes + notes[-2:0:-1]
    for k in range(16):
        m = seq[k % len(seq)] + 12
        if i >= 12 and m % 12 == 11 and k % 3 == 0:
            m -= 1   # the wrong note: a flat 6th where the major one belongs
        t.pulse(m, 0.42, beat + k * 0.5, 0.05, duty=0.125, decay=5, release=0.12)

# ---- the melody (bars 5-12 and 17-28), two detuned pulses, long notes falling
A = [(78, 3), (76, 1), (73, 4), (None, 2), (74, 2), (73, 2), (71, 2), (69, 8), (None, 4),
     (71, 3), (73, 1), (74, 4), (76, 2), (73, 2), (69, 12)]
B = [(81, 4), (78, 4), (76, 2), (74, 2), (73, 4), (None, 4),
     (74, 3), (73, 1), (71, 4), (70, 2), (69, 2), (66, 12), (None, 4)]


def lead(notes, start, gain):
    """Plays a melody on two pulses a few cents apart, gently, with vibrato and slow attacks."""
    b = start
    for m, length in notes:
        if m is not None:
            t.pulse(m, length * 0.94, b, gain, duty=0.25, vib=0.005, release=0.35, attack=0.09)
            t.pulse(m + 0.09, length * 0.94, b + 0.02, gain * 0.55, duty=0.5, vib=0.004, release=0.35, attack=0.14)
        b += length


lead(A, 16, 0.13)
lead(B, 64, 0.12)
lead(A, 96, 0.11)

# ---- footsteps far away (a very soft kick on 1 and 3, from bar 9)
for beat in range(32, BARS * 4, 2):
    t.kick(beat, 0.10)

# ---- cave drips: single high blips with an echo, at odd moments
for beat in rng.uniform(0, BARS * 4, 26):
    m = int(rng.choice([93, 96, 98, 100]))
    for e, g in enumerate((0.05, 0.025, 0.012)):
        t.pulse(m, 0.06, beat + e * 0.6, g, duty=0.5, decay=40, release=0.02)

x = t.out.copy()
n = len(x)

# ---- the room: a long circular echo (rolled copies wrap, so the loop stays seamless)
d = int(SR * 0.43)
wet = np.zeros(n)
for k, g in enumerate((0.42, 0.26, 0.16, 0.10, 0.06), start=1):
    wet += np.roll(x, d * k) * g
x = x + wet
x = np.convolve(np.concatenate([x[-8:], x, x[:8]]), np.ones(5) / 5, mode='same')[8:-8]   # duller, like tape

# ---- tape wow and flutter: read the loop at a slowly wandering speed (circular, so it still loops)
tt = np.arange(n) / SR
loop_s = n / SR
wow = 0.0022 * np.sin(2 * np.pi * tt * (round(0.27 * loop_s) / loop_s)) + 0.0007 * np.sin(2 * np.pi * tt * (round(5.3 * loop_s) / loop_s))
pos = np.arange(n) + np.cumsum(wow) * SR * 0.02
x = np.interp(pos % n, np.arange(n + 1), np.append(x, x[0]))

# ---- hiss, and a low cave hum under everything
x += rng.normal(0, 0.006, n) * np.max(np.abs(x))
x += np.sin(2 * np.pi * 55 * tt) * 0.012 * np.max(np.abs(x))

t.out = x
secs = t.save(os.path.join(OUT, 'undercity.wav'))
print('undercity.wav', round(secs, 1), 's')

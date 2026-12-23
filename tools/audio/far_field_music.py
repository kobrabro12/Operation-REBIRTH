"""LEVEL 4 - THE FAR FIELD's theme for the Roblox version of Operation REBIRTH ("Golden Hour, Somewhere").
Run:  python3 tools/audio/far_field_music.py OUT_DIR      (writes far_field.ogg; upload it in the Creator Hub,
      id -> Config.MUSIC.field)

An original, very calm ambient piece for the endless green field: 60 BPM, 32 bars (2:08), loops seamlessly (the tails
of the last bars are folded back onto the start).
  the pads      - warm, slow-breathing chords (D major with added 9ths and a soft Lydian G#), each swelling in over
                  two seconds and fading out under the next, a little detuned for width
  the music box - a sparse pentatonic melody, a few notes a bar, plinked like a toy that has been playing for years,
                  with a soft echo to the other side
  the bass      - one round, low note per chord, barely there
  the air       - a light wind that rises and falls, and now and then a bird far away
  a big soft hall reverb over all of it, so it feels open (a field with no walls)
No samples: everything is made here from sine waves and noise.
"""
import os
import subprocess
import sys
import numpy as np

OUT = sys.argv[1] if len(sys.argv) > 1 else '.'
SR = 44100
BPM = 60
BARS = 32
BEAT = 60 / BPM
LEN = BARS * 4 * BEAT
N = int(LEN * SR)
TAIL = int(8 * SR)
rng = np.random.default_rng(4040)
L = np.zeros(N + TAIL, np.float32)
R = np.zeros(N + TAIL, np.float32)


def hz(m):
    """MIDI note -> frequency."""
    return 440.0 * 2 ** ((m - 69) / 12)


def add(sig, start, pan=0.0, gain=1.0):
    """Mixes a mono signal in at `start` seconds, panned -1 (left) .. 1 (right)."""
    i = int(start * SR)
    sig = sig[: len(L) - i] * gain
    L[i:i + len(sig)] += sig * np.sqrt((1 - pan) / 2)
    R[i:i + len(sig)] += sig * np.sqrt((1 + pan) / 2)


def pad_note(m, dur):
    """A warm pad voice: three slightly detuned soft tones (sine + a little 2nd/3rd harmonic), slow swell and fade."""
    n = int((dur + 3) * SR)
    t = np.arange(n) / SR
    s = np.zeros(n, np.float32)
    for det in (-0.07, 0.0, 0.06):
        f = hz(m + det)
        ph = rng.uniform(0, 6)
        s += np.sin(2 * np.pi * f * t + ph) + 0.18 * np.sin(4 * np.pi * f * t + ph) + 0.05 * np.sin(6 * np.pi * f * t)
    env = np.minimum(1, t / 2.2) * np.clip((dur + 3 - t) / 3, 0, 1)
    breathe = 1 + 0.12 * np.sin(2 * np.pi * 0.11 * t + rng.uniform(0, 6))
    return (s * env * breathe / 3).astype(np.float32)


def music_box(m, ring=2.6):
    """A music-box plink: a pure tone with a bright, quickly fading overtone and a slow ring-out."""
    n = int(ring * SR)
    t = np.arange(n) / SR
    f = hz(m)
    s = np.sin(2 * np.pi * f * t) * np.exp(-t * 1.6) + 0.35 * np.sin(2 * np.pi * f * 3.01 * t) * np.exp(-t * 6) \
        + 0.12 * np.sin(2 * np.pi * f * 5.98 * t) * np.exp(-t * 11)
    s *= np.minimum(1, t / 0.004)
    return s.astype(np.float32)


def bass_note(m, dur):
    """A round, low sine with a soft attack."""
    n = int((dur + 1) * SR)
    t = np.arange(n) / SR
    s = np.sin(2 * np.pi * hz(m) * t) + 0.1 * np.sin(4 * np.pi * hz(m) * t)
    env = np.minimum(1, t / 0.25) * np.exp(-t * 0.35) * np.clip((dur + 1 - t), 0, 1)
    return (s * env).astype(np.float32)


def bird(start):
    """A far-off bird: two to four quick rising-falling chirps."""
    for k in range(rng.integers(2, 5)):
        d = rng.uniform(0.06, 0.12)
        n = int(d * SR)
        t = np.arange(n) / SR
        f0 = rng.uniform(2600, 3600)
        f = f0 + 900 * np.sin(np.pi * t / d) * rng.choice([-1, 1])
        ph = 2 * np.pi * np.cumsum(f) / SR
        s = np.sin(ph) * np.sin(np.pi * t / d) ** 2
        add(s.astype(np.float32), start + k * rng.uniform(0.13, 0.2), pan=rng.uniform(-0.8, 0.8), gain=0.035)


# ---- the chords: 2 bars each, a slow loop of 8 (twice through the 32 bars)
CHORDS = [  # (bass, pad notes)
    (38, [62, 66, 69, 76]),        # Dmaj9
    (35, [59, 62, 66, 73]),        # Bm9
    (43, [59, 62, 67, 71, 73]),    # Gmaj7 (#11 sparkle, the Lydian colour)
    (45, [61, 64, 69, 71]),        # A add9
    (38, [62, 66, 69, 73]),        # Dmaj7
    (42, [61, 66, 69, 73]),        # F#m7
    (43, [62, 66, 67, 71]),        # Gmaj7
    (45, [62, 64, 69, 71]),        # Asus2/4, leaning home
]
BAR = 4 * BEAT
for i in range(BARS // 2):
    b, notes = CHORDS[i % len(CHORDS)]
    t0 = i * 2 * BAR
    for j, m in enumerate(notes):
        add(pad_note(m, 2 * BAR), t0, pan=(j / max(1, len(notes) - 1)) * 1.2 - 0.6, gain=0.055)
    add(bass_note(b, 2 * BAR), t0, gain=0.11)

# ---- the music box: a gentle pentatonic phrase per chord (D E F# A B), a few notes, and long rests
MELODY = [  # per chord: (beat offset within its 2 bars, note)
    [(0, 78), (1.5, 76), (3, 74), (6, 73)],
    [(1, 74), (2, 76), (4, 78), (7, 71)],
    [(0, 74), (3, 71), (4.5, 73), (6, 74)],
    [(2, 76), (5, 73)],
    [(0, 81), (1, 78), (2, 76), (4, 78), (6, 74)],
    [(1, 73), (3, 76), (6, 78)],
    [(0, 79), (2, 78), (3.5, 76), (5, 74)],
    [(2, 76), (4, 73), (7, 74)],
]
for i in range(BARS // 2):
    phrase = MELODY[i % len(MELODY)]
    if i in (0, 1):   # it starts with only pads, and the box comes in after
        continue
    t0 = i * 2 * BAR
    for (beat, m) in phrase:
        sw = rng.uniform(-0.02, 0.03)   # a hand-wound box is never quite on time
        add(music_box(m), t0 + beat * BEAT + sw, pan=-0.25, gain=0.09)
        add(music_box(m) * 0.5, t0 + beat * BEAT + sw + 0.75 * BEAT, pan=0.45, gain=0.06)   # its echo

# ---- the air: far birds (the wind is added after the loop is folded, so it loops on its own)
for _ in range(14):
    bird(rng.uniform(4, LEN - 4))

# ---- a big soft hall: convolve with a decaying, darkening noise tail (FFT), mixed under the dry sound
irn = int(3.8 * SR)
it_ = np.arange(irn) / SR
ir = rng.standard_normal(irn).astype(np.float32) * np.exp(-it_ * 1.5)
for _ in range(2):
    c = np.cumsum(np.concatenate([[0], ir]))
    ir = np.concatenate([(c[12:] - c[:-12]) / 12, np.zeros(11)]).astype(np.float32)
ir /= np.sqrt(np.sum(ir ** 2))


def verb(x, ir_):
    """FFT convolution of x with the hall."""
    n = len(x) + len(ir_)
    f = 1 << (n - 1).bit_length()
    return np.fft.irfft(np.fft.rfft(x, f) * np.fft.rfft(ir_, f), f)[:len(x)].astype(np.float32)


wetL, wetR = verb(L, ir), verb(R, np.roll(ir, 37))
L, R = L * 0.75 + wetL * 0.45, R * 0.75 + wetR * 0.45

# ---- loop it: fold everything past the end back onto the start, then level it
L[:TAIL] += L[N:N + TAIL]
R[:TAIL] += R[N:N + TAIL]
L, R = L[:N], R[:N]
# the wind: low-passed noise made in one loop's length (an FFT filter is circular, so it joins up with itself), rising
# and falling on two slow swells that both fit the loop exactly
def wind_ch(seed):
    """One channel of soft, looping wind."""
    w = np.random.default_rng(seed).standard_normal(N)
    F = np.fft.rfft(w)
    fr = np.fft.rfftfreq(N, 1 / SR)
    F *= 1 / (1 + (fr / 260) ** 4)
    return np.fft.irfft(F, N).astype(np.float32)


tt = np.arange(N) / SR
gust = 0.5 + 0.5 * np.sin(2 * np.pi * tt * 5 / LEN) * np.sin(2 * np.pi * tt * 13 / LEN + 1)
for ch, seed in ((L, 11), (R, 12)):
    w = wind_ch(seed)
    w /= np.abs(w).max()
    ch += w * (0.25 + 0.75 * gust) * 0.05 * max(np.abs(L).max(), np.abs(R).max())
peak = max(np.abs(L).max(), np.abs(R).max())
L, R = L / peak * 0.8, R / peak * 0.8
pcm = (np.stack([L, R], 1) * 32767).astype(np.int16)

os.makedirs(OUT, exist_ok=True)
raw = os.path.join(OUT, 'far_field.raw')
pcm.tofile(raw)
ogg = os.path.join(OUT, 'far_field.ogg')
subprocess.run(['ffmpeg', '-y', '-loglevel', 'error', '-f', 's16le', '-ar', str(SR), '-ac', '2', '-i', raw,
                '-c:a', 'libvorbis', '-q:a', '4', ogg], check=True)
os.remove(raw)
print('wrote', ogg, '%.0f s' % LEN)

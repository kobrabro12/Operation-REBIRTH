"""ZEN GARDEN's theme and its little sounds, all synthesized (numpy + scipy), for Operation REBIRTH.
Run:  python3 tools/audio/zen_music.py            (writes public/assets/audio/music/zen_garden.ogg
                                                    and public/assets/audio/sfx/zen_drip|zen_tok|zen_bell|zen_gust.ogg)

"Still Water" - 63 BPM, 32 bars (about 2 minutes), loops seamlessly (the reverb tail is folded back onto the start).
In the D yo scale (D E G A B), peaceful: a breathy bamboo flute leads (a shakuhachi-like voice: it scoops up into each
note, swells, gets a slow vibrato late in long notes and sighs down at the end of a phrase, breath noise on the
attacks), a koto answers (Karplus-Strong plucks), under a sho-like drone that breathes, a brook, and now and then a
temple bell or the knock of the garden's bamboo deer-scarer.
  intro (4 bars)  - water, the drone fading in, a few koto notes, a bell
  A     (8 bars)  - the flute's first song, koto arpeggios under it
  B     (8 bars)  - the koto takes the tune, the flute answers above it
  A'    (8 bars)  - the flute an octave of colour higher, the koto in steady eighths
  outro (4 bars)  - the flute's last long D, the drone and water carry back round to the start
"""
import os
import subprocess
import numpy as np
from scipy.signal import fftconvolve, butter, lfilter
from scipy.io import wavfile

SR = 48000
BPM = 63
BEAT = 60 / BPM
BARS = 32
LEN = BARS * 4 * BEAT
TAIL = 7.0
ROOT = os.path.join(os.path.dirname(__file__), '..', '..', 'public', 'assets', 'audio')
rng = np.random.default_rng(1997)


def hz(m):
    return 440.0 * 2 ** ((m - 69) / 12)


def bp(x, lo, hi, order=2):
    b, a = butter(order, [lo / (SR / 2), hi / (SR / 2)], btype='band')
    return lfilter(b, a, x)


def lp(x, f, order=2):
    b, a = butter(order, f / (SR / 2))
    return lfilter(b, a, x)


class Mix:
    """A stereo buffer you add sounds into, panned."""

    def __init__(self, secs):
        self.L = np.zeros(int(secs * SR) + SR)
        self.R = np.zeros_like(self.L)

    def add(self, at, sig, gain=1.0, pan=0.0):
        i = int(at * SR)
        n = min(len(sig), len(self.L) - i)
        if n <= 0:
            return
        l, r = np.cos((pan + 1) * np.pi / 4), np.sin((pan + 1) * np.pi / 4)
        self.L[i:i + n] += sig[:n] * gain * l * 1.41
        self.R[i:i + n] += sig[:n] * gain * r * 1.41


def flute(m, dur, vel=1.0, scoop=1.0, sigh=False):
    """The bamboo flute: a scoop up into the note, a swell, late vibrato, breath on the attack, a sigh down at a phrase's end."""
    n = int((dur + 0.35) * SR)
    t = np.arange(n) / SR
    semis = -1.1 * scoop * np.exp(-t / 0.06)                                   # (the scoop up from below)
    vib_amt = np.clip((t - max(0.35, dur * 0.45)) / 0.6, 0, 1) * 0.22
    semis += vib_amt * np.sin(2 * np.pi * 4.8 * t + 0.4 * np.sin(2 * np.pi * 0.7 * t))
    if sigh:
        semis -= np.clip((t - dur + 0.25) / 0.3, 0, 1) ** 2 * 1.6             # (the fall at the end of a phrase)
    f = hz(m) * 2 ** (semis / 12)
    ph = 2 * np.pi * np.cumsum(f) / SR
    tone = np.sin(ph) + 0.32 * np.sin(2 * ph + 0.3) + 0.1 * np.sin(3 * ph + 1.1) + 0.04 * np.sin(4 * ph)
    env = np.clip(t / 0.07, 0, 1) * (0.85 + 0.25 * np.sin(np.pi * np.clip(t / max(dur, 0.1), 0, 1)))   # (attack, then a swell)
    env *= np.clip((dur + 0.3 - t) / 0.3, 0, 1)
    noise = rng.standard_normal(n)
    breath = bp(noise, hz(m) * 1.3, min(hz(m) * 4.5, 15000)) * (0.55 * np.exp(-t / 0.09) + 0.1)
    air = bp(noise, 3000, 9000) * 0.03
    return (tone * 0.55 + breath * 0.9 + air) * env * vel


def koto(m, vel=1.0, dur=2.6):
    """A koto pluck: Karplus-Strong, a bright attack that mellows."""
    f = hz(m)
    N = max(2, int(SR / f))
    n = int(dur * SR)
    out = np.zeros(n + N)
    out[:N] = lp(rng.uniform(-1, 1, N), min(9000, f * 9)) * 1.4
    decay = 0.996 if m < 60 else 0.993
    for i in range(N, n + N, N):
        prev = out[i - N:i]
        nxt = 0.5 * (prev + np.roll(prev, 1)) * decay
        k = min(N, n + N - i)
        out[i:i + k] = nxt[:k]
    sig = out[N:N + n]
    sig *= np.clip((dur - np.arange(n) / SR) / 0.4, 0, 1)
    return lp(sig, 6000) * vel


def bell(f=1180.0, dur=6.0, vel=1.0):
    """A temple rin: inharmonic partials ringing down."""
    t = np.arange(int(dur * SR)) / SR
    s = np.zeros_like(t)
    for ratio, amp, dec in [(1, 1, 2.6), (2.76, 0.5, 1.6), (5.4, 0.25, 0.9), (8.93, 0.12, 0.5), (1.003, 0.6, 2.4)]:
        s += amp * np.sin(2 * np.pi * f * ratio * t) * np.exp(-t / dec)
    return s * np.clip(t / 0.003, 0, 1) * vel * 0.25


def tok(vel=1.0):
    """The deer-scarer's bamboo knocking on its stone: a hollow wooden clack."""
    t = np.arange(int(0.6 * SR)) / SR
    s = 0.9 * np.sin(2 * np.pi * 520 * t) * np.exp(-t / 0.05) + 0.5 * np.sin(2 * np.pi * 1340 * t) * np.exp(-t / 0.025)
    s += 0.35 * np.sin(2 * np.pi * 260 * t) * np.exp(-t / 0.09)
    s += bp(rng.standard_normal(len(t)), 1500, 6000) * np.exp(-t / 0.006) * 0.8
    return s * vel * 0.6


def drip(vel=1.0):
    """A single water drop into still water: a quick rising plink and a bubble."""
    t = np.arange(int(0.5 * SR)) / SR
    f = 900 + 2600 * (1 - np.exp(-t / 0.02))
    s = np.sin(2 * np.pi * np.cumsum(f) / SR) * np.exp(-t / 0.05)
    s += 0.3 * np.sin(2 * np.pi * 420 * t) * np.exp(-t / 0.12)
    return s * vel * 0.5


def gust(dur=2.6):
    """A breath of wind through leaves."""
    n = int(dur * SR)
    t = np.arange(n) / SR
    s = bp(rng.standard_normal(n), 300, 2800) * np.sin(np.pi * t / dur) ** 2
    s += bp(rng.standard_normal(n), 3000, 8000) * 0.25 * np.sin(np.pi * t / dur) ** 3
    return s * 0.45


def reverb(L, R, secs=3.4, wet=0.33):
    """A big soft hall: decaying noise, darker as it goes."""
    n = int(secs * SR)
    t = np.arange(n) / SR
    out = []
    for ch, seed in ((L, 1), (R, 2)):
        g = np.random.default_rng(seed)
        ir = g.standard_normal(n) * np.exp(-t / (secs / 5.5))
        ir = 0.5 * ir + 0.5 * lp(ir, 2600)
        ir[: int(0.018 * SR)] = 0
        ir /= np.sqrt(np.sum(ir ** 2))
        out.append(ch * (1 - wet * 0.5) + fftconvolve(ch, ir)[: len(ch)] * wet)
    return out


# ------------------------------------------------------------------ the score
D3, A3, D4, E4, G4, A4, B4, D5, E5, G5, A5 = 50, 57, 62, 64, 67, 69, 71, 74, 76, 79, 81
G3, E3, B3 = 55, 52, 59
mix = Mix(LEN + TAIL)
b = lambda bar, beat=0: (bar * 4 + beat) * BEAT  # noqa: E731


def phrase(bar, notes, vel=0.9, pan=0.05):
    """The flute plays a list of (midi or None, beats) starting at `bar`; the last note sighs."""
    at = b(bar)
    for i, (m, d) in enumerate(notes):
        if m is not None:
            mix.add(at, flute(m, d * BEAT * 0.96, vel, scoop=1.0 if i == 0 or d >= 2 else 0.5, sigh=(i == len(notes) - 1)), 0.55, pan)
        at += d * BEAT


# A: the first song
phrase(4, [(A4, 2), (B4, 1), (A4, 1), (G4, 3), (E4, 1), (D4, 4)])
phrase(8, [(D5, 2), (B4, 1), (D5, 1), (E5, 3), (D5, 1), (B4, 2), (A4, 2), (A4, 4)])
# B: the flute answers the koto (two short answers)
phrase(14, [(None, 2), (D5, 1), (E5, 1), (D5, 4)], 0.75, 0.25)
phrase(18, [(None, 2), (B4, 1), (A4, 1), (G4, 2), (A4, 2)], 0.75, 0.25)
# A': higher
phrase(20, [(E5, 2), (G5, 1), (E5, 1), (D5, 3), (B4, 1), (A4, 2), (B4, 1), (D5, 1), (E5, 4)])
phrase(24, [(G5, 1.5), (A5, 0.5), (G5, 2), (E5, 2), (D5, 2), (B4, 3), (A4, 1), (D5, 4)])
# outro: the last long D
phrase(28, [(A4, 2), (G4, 1), (E4, 1), (D4, 8)], 0.8)

# koto: sparse in the intro, arpeggios in A, the tune in B, eighths in A'
for bar, ms in [(1, [D4, A4]), (2, [E4]), (3, [G4, A4, D5])]:
    for k, m in enumerate(ms):
        mix.add(b(bar, k * 1.5), koto(m, 0.7), 0.5, -0.3)
ARP = {0: [D3, A3, D4, E4], 1: [G3, D4, E4, B4], 2: [E3, B3, E4, G4], 3: [A3, E4, A4, B4]}
for bar in range(4, 12):
    for k, m in enumerate(ARP[bar % 4]):
        mix.add(b(bar, k), koto(m, 0.45), 0.45, -0.35 + k * 0.1)
KOTO_TUNE = [(D5, 1), (B4, .5), (A4, .5), (G4, 1), (A4, 1), (B4, 2), (D5, 1), (E5, 1), (D5, 1), (B4, .5), (A4, .5), (G4, 2),
             (E4, 1), (G4, 1), (A4, 1), (B4, 1), (A4, 2), (G4, 1), (E4, 1), (D4, 1), (E4, .5), (G4, .5), (A4, 2), (D5, 2)]
at = b(12)
for m, d in KOTO_TUNE:
    mix.add(at, koto(m, 0.8), 0.55, -0.2)
    at += d * BEAT
for bar in range(12, 20):
    mix.add(b(bar), koto(ARP[bar % 4][0], 0.5), 0.45, -0.4)
for bar in range(20, 28):
    for k in range(8):
        mix.add(b(bar, k * 0.5), koto(ARP[bar % 4][k % 4] + (12 if k >= 4 else 0), 0.35 if k % 2 else 0.45), 0.4, -0.4 + (k % 4) * 0.15)
for bar, ms in [(28, [D4, A4]), (29, [E4]), (30, [D4, A4, D5]), (31, [A3])]:
    for k, m in enumerate(ms):
        mix.add(b(bar, k * 1.5), koto(m, 0.55), 0.45, -0.3)

# the drone: a sho-like chord breathing in and out, under everything
n = int((LEN + TAIL) * SR)
t = np.arange(n) / SR
drone = np.zeros(n)
for m, a in [(D3, 0.5), (A3, 0.4), (E4, 0.22), (A4, 0.16), (D4, 0.3)]:
    for det in (-0.12, 0.12):
        drone += a * np.sin(2 * np.pi * hz(m + det / 10) * t + det * 7)
drone *= 0.55 + 0.45 * np.sin(2 * np.pi * t / (BEAT * 8) - np.pi / 2) ** 2   # (breathing every two bars)
drone *= np.clip(t / 2.0, 0, 1) * 0.06
drone = lp(drone, 1800)
mix.add(0, drone, 1.0, 0.0)

# the brook: soft bubbling water across the whole loop, and drips now and then
brook = bp(rng.standard_normal(n), 900, 4200) * (0.6 + 0.4 * lp(np.abs(rng.standard_normal(n)), 6)) * 0.016
mix.add(0, brook, 1.0, 0.45)
for k in range(10):
    mix.add(rng.uniform(1, LEN - 1), drip(0.5), 0.35, rng.uniform(-0.6, 0.6))
# bells at the sections, the deer-scarer's knock every 8 bars
for bar in (0, 4, 12, 20, 28):
    mix.add(b(bar), bell(1180 if bar % 8 else 880), 0.7, 0.3)
for bar in (7, 15, 23, 31):
    mix.add(b(bar, 2.5), tok(), 0.5, 0.5)

L, R = reverb(mix.L, mix.R)
# fold the tail back onto the start so the loop is seamless
N = int(LEN * SR)
tail = int(TAIL * SR)
L[:tail] += L[N:N + tail]
R[:tail] += R[N:N + tail]
L, R = L[:N], R[:N]
peak = max(np.abs(L).max(), np.abs(R).max())
st = np.stack([L, R], 1) / peak
st = np.tanh(st * 1.8) / np.tanh(1.8) * 0.88                                          # (a gentle soft-clip: louder, the bells' peaks rounded off)


def save(name, data, folder, q=4):
    """Writes a WAV to a temp file and converts it to OGG (no MP3: the build makes it)."""
    wav = '/tmp/' + name + '.wav'
    wavfile.write(wav, SR, (np.clip(data, -1, 1) * 32767).astype(np.int16))
    out = os.path.join(ROOT, folder, name + '.ogg')
    subprocess.run(['ffmpeg', '-y', '-loglevel', 'error', '-i', wav, '-c:a', 'libvorbis', '-q:a', str(q), '-ar', '48000', out], check=True)
    print('wrote', out)


save('zen_garden', st, 'music', 3)


def mono_fx(sig, wet=0.25):
    """A little sound with a touch of the hall."""
    L, R = reverb(np.concatenate([sig, np.zeros(SR)]), np.concatenate([sig, np.zeros(SR)]), 1.6, wet)
    st = np.stack([L, R], 1)
    return st / np.abs(st).max() * 0.8


save('zen_drip', mono_fx(drip()), 'sfx')
save('zen_tok', mono_fx(tok()), 'sfx')
save('zen_bell', mono_fx(bell(880, 5)), 'sfx')
save('zen_gust', mono_fx(gust(), 0.15), 'sfx')

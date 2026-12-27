"""DON ELMUENO's music (THE ROAD TO MICTLAN, boss XI) - two original pieces in the spirit of mariachi and son jarocho,
all synthesized: nylon guitars and vihuela strums (Karplus-Strong), a bowed violin section, bright mariachi trumpets,
a guitarron bass, cajon and shakers - and, for Mictlan, the same band dragged down into the dark.

  boss_elmueno          "La Ultima Cosecha" (The Last Harvest)  D minor / F major, 3/4 at 176 BPM - acts I-III.
                        A lone nylon guitar under the dusk sky, then the vihuela and guitarron come in with the violins'
                        tune, the trumpets take the chorus in thirds, and the last verse is the whole band at full tilt.
  boss_elmueno_mictlan  "Corona de Huesos" (Crown of Bones)     D phrygian dominant, 4/4 at 138 BPM - act IV.
                        War drums, a growling distorted guitarron, low brass stabs, the trumpet's tune turned sinister,
                        a choir pad, neon square-wave arpeggios (a nod to his rave glow) and a skull whistle's shriek.

Run:  python3 tools/audio/elmueno_music.py [boss_elmueno | boss_elmueno_mictlan]   -> public/assets/audio/music/<name>.ogg
"""
import os, sys
import numpy as np
sys.path.insert(0, os.path.dirname(__file__))
from outro_music import SR, hz, secs, lp, hp, bp, noise, adsr, pad, timpani, drum_kick, drum_snare, drum_hat
from n64_stage_music import Song, m, seq, chord, shaker, conga, crash, bass, horn

rng = np.random.default_rng(31)


# ------------------------------------------------------------------ instruments (each returns a mono array)
def pluck(mi, dur, vel=1.0, bright=0.5, decay=0.996):
    """A plucked string (Karplus-Strong), worked a whole period at a time so it's quick: a burst of noise in a delay
    line, averaged and damped every pass. `bright` = how sharp the pick is, `decay` = how long it rings."""
    f = hz(mi); N = max(2, int(round(SR / f))); n = secs(dur)
    buf = rng.uniform(-1, 1, N); buf = lp(buf, 1200 + 6000 * bright) if N > 12 else buf
    out = np.zeros(n + N); out[:N] = buf; i = N
    while i < n:
        prev = out[i - N:i]; out[i:i + N] = decay * 0.5 * (prev + np.roll(prev, 1)); i += N
    x = out[:n] * adsr(n, 0.002, 0, 1, 0.03)
    return x * vel * 0.6


def nylon(mi, dur, vel=1.0):
    """A warm nylon-string guitar note."""
    return pluck(mi, dur, vel, bright=0.35, decay=0.997)


def strum(mids, dur, vel=1.0, down=True, gap=0.012):
    """A vihuela strum: the chord's strings plucked one after another (down or up), short and bright."""
    n = secs(dur); x = np.zeros(n + secs(0.2)); order = mids if down else mids[::-1]
    for k, mi in enumerate(order):
        s = pluck(mi, dur, vel * (1 if k else 1.15), bright=0.8, decay=0.99); j = secs(k * gap); x[j:j + len(s)] += s[:len(x) - j]
    return x[:n] * 0.55


def violin(mi, dur, vel=1.0):
    """A small violin section: three detuned bowed saws with vibrato that blooms, a soft attack, a little bow noise."""
    n = secs(dur); t = np.arange(n) / SR; x = np.zeros(n)
    vib = 0.22 * np.sin(2 * np.pi * 5.6 * t) * np.clip((t - 0.12) / 0.25, 0, 1)
    for d in (-0.06, 0, 0.07):
        f = hz(mi + d) * 2 ** (vib / 12); ph = np.cumsum(f) / SR; x += 2 * (ph % 1) - 1
    x = lp(x, 3800) * 0.6 + bp(noise(n), 2500, 6000) * 0.03
    return x * adsr(n, 0.06, 0.1, 0.85, min(0.12, dur * 0.3)) * vel * 0.22


def trumpet(mi, dur, vel=1.0):
    """A bright mariachi trumpet: a brassy blat on the attack, a fast wide vibrato on long notes."""
    n = secs(dur); t = np.arange(n) / SR
    f = hz(mi) * 2 ** ((0.32 * np.sin(2 * np.pi * 6.4 * t) * np.clip((t - 0.2) / 0.2, 0, 1)) / 12) * (1 + 0.02 * np.exp(-t * 40))
    ph = np.cumsum(f) / SR; saw = 2 * (ph % 1) - 1
    w = np.exp(-t * 7) * 0.6 + 0.4
    x = lp(saw, 2200) * (1 - w) + lp(saw, 6000) * w
    return np.tanh(x * 1.6) * adsr(n, 0.018, 0.08, 0.8, min(0.08, dur * 0.25)) * vel * 0.22


def guitarron(mi, dur, vel=1.0, dirty=0.0):
    """The guitarron: a big round plucked bass; `dirty` saturates it into a growl (Mictlan)."""
    x = pluck(mi, dur, vel, bright=0.25, decay=0.998) * 1.2 + bass(mi, dur, vel * 0.6) * 0.6
    if dirty: x = np.tanh(x * (1 + dirty * 6)) * 0.6
    return lp(x, 1800 + dirty * 2000)


def cajon(low, vel=1.0):
    """A cajon: a deep thump (low) or a snappy slap."""
    n = secs(0.25); t = np.arange(n) / SR
    if low: return np.sin(2 * np.pi * (60 + 80 * np.exp(-t * 30)) * t) * np.exp(-t * 14) * vel * 0.8
    return (hp(noise(n), 1500) * np.exp(-t * 26) * 0.5 + np.sin(2 * np.pi * 220 * t) * np.exp(-t * 30) * 0.2) * vel


def taiko(vel=1.0):
    """A war drum: a huge low boom with a slap of skin."""
    n = secs(0.9); t = np.arange(n) / SR
    return (np.sin(2 * np.pi * (48 + 60 * np.exp(-t * 14)) * t) * np.exp(-t * 4) + lp(noise(n), 500) * np.exp(-t * 25) * 0.8) * vel * 0.9


def arp(mi, dur, vel=1.0):
    """A neon square-wave pluck through a closing filter (the LORD's rave glow)."""
    n = secs(dur); t = np.arange(n) / SR; ph = hz(mi) * t
    x = np.where((ph % 1) < 0.3, 1.0, -1.0)
    cut = 600 + 5000 * np.exp(-t * 10)
    y = np.zeros(n); a = 0.0
    for i in range(0, n, 64):                                     # (a cheap sweeping one-pole, a block at a time)
        k = 1 - np.exp(-2 * np.pi * cut[i] / SR); seg = x[i:i + 64]; o = np.empty_like(seg)
        for q in range(len(seg)): a += k * (seg[q] - a); o[q] = a
        y[i:i + 64] = o
    return y * np.exp(-t * 6) * vel * 0.16


def whistle(dur=1.2, vel=1.0):
    """A skull whistle's shriek: a rushing band of noise that rises then falls, with a rough scream in it."""
    n = secs(dur); t = np.arange(n) / SR; x = np.zeros(n)
    centre = 1400 + 1600 * np.sin(np.pi * t / dur)
    for i in range(0, n, 1600):
        c = centre[i]; seg = bp(noise(min(1600, n - i) + 400), c * 0.8, c * 1.25)[400:]; x[i:i + len(seg)] = seg
    x *= np.sin(np.pi * t / dur) ** 0.6 * (0.8 + 0.2 * np.sin(2 * np.pi * 31 * t))
    return x * vel * 0.4


# ------------------------------------------------------------------ "La Ultima Cosecha"
def boss_elmueno():
    """Intro (lone guitar) 8 bars, A (violins + vihuela + guitarron) 16, B (trumpets in thirds) 16, A2 (everyone) 16."""
    BPB = 3
    A_CH = [('D3', 'min'), ('D3', 'min'), ('G3', 'min'), ('D3', 'min'), ('A2', '7'), ('A2', '7'), ('D3', 'min'), ('D3', 'min'),
            ('F3', 'maj'), ('C3', 'maj'), ('Bb2', 'maj'), ('F3', 'maj'), ('G3', 'min'), ('A2', '7'), ('D3', 'min'), ('A2', '7')]
    B_CH = [('F3', 'maj'), ('F3', 'maj'), ('C3', '7'), ('C3', '7'), ('C3', '7'), ('C3', '7'), ('F3', 'maj'), ('F3', 'maj'),
            ('Bb2', 'maj'), ('Bb2', 'maj'), ('F3', 'maj'), ('D3', 'min'), ('G3', 'min'), ('C3', '7'), ('F3', 'maj'), ('A2', '7')]
    A = seq('A4:1 D5:1 E5:1  F5:2 E5:1  D5:1 G5:1 F5:1  E5:2 D5:1  C#5:1 E5:1 A5:1  G5:2 E5:1  F5:1.5 E5:.5 D5:1  A4:3 '
            'C5:1 F5:1 A5:1  G5:2 E5:1  D5:1 F5:1 Bb5:1  A5:2 F5:1  G5:1 Bb5:1 D6:1  C#6:1.5 Bb5:.5 A5:1  F5:1 E5:1 D5:1  E5:2 r:1')
    B = seq('C6:1 A5:1 F5:1  C6:2 A5:1  Bb5:1 G5:1 E5:1  Bb5:2 G5:1  C6:1 Bb5:1 A5:1  G5:1 A5:1 Bb5:1  A5:3  r:3 '
            'D6:1 Bb5:1 F5:1  D6:2 Bb5:1  C6:1 A5:1 F5:1  A5:2 D5:1  G5:1 Bb5:1 D6:1  C6:1 Bb5:1 G5:1  A5:2 F5:1  E5:2 C#5:1')
    INTRO = seq('r:1 A4:1 D5:1  F5:3  E5:1 D5:1 C#5:1  D5:3  r:1 F5:1 G5:1  A5:2 G5:1  F5:1 E5:1 C#5:1  D5:3')
    plan = [('intro', A_CH[:8], INTRO), ('A', A_CH, A), ('B', B_CH, B), ('A2', A_CH, A)]
    beats = (8 + 16 * 3) * BPB
    S = Song(176, beats)
    s0 = 0
    for kind, chs, mel in plan:
        if kind == 'intro': S.line(mel, s0, nylon, pan=0.1, gain=1.4)
        elif kind == 'A': S.line(mel, s0, violin, pan=-0.2, gain=1.25)
        elif kind == 'B':
            S.line(mel, s0, trumpet, pan=0.25, gain=1.1); S.line(mel, s0, trumpet, pan=-0.25, gain=0.8, shift=-4)   # (two trumpets, roughly in thirds)
            S.line(A, s0, violin, pan=-0.45, gain=0.45, shift=-12)
        else:
            S.line(mel, s0, violin, pan=-0.3, gain=1.1); S.line(mel, s0, trumpet, pan=0.3, gain=0.9, shift=12)
        for bi, (r, k) in enumerate(chs):
            b = s0 + bi * BPB; root = m(r); tones = chord(root + 12, k)
            hi = [t + 12 for t in tones] + [tones[0] + 24]
            if kind == 'intro':                                                   # the lone guitar: a slow arpeggio
                for q, t in enumerate([root, tones[1], tones[2], tones[1] + 12, tones[2], tones[1]]): S.put(nylon(t + (12 if q else 0), 1.2, 0.55), b + q * 0.5, -0.1 + 0.05 * q, 0.9)
                continue
            # the vihuela: a 3/4 rasgueo - down on 1, down-up on 2, down on 3 (a flourish on every 4th bar in A2)
            pat = [(0, True, 1.0), (1, True, 0.75), (1.5, False, 0.6), (2, True, 0.8)] + ([(2.5, False, 0.6)] if kind == 'A2' and bi % 4 == 3 else [])
            for off, dn, v in pat: S.put(strum(hi, 0.45, v * (1.1 if kind == 'A2' else 0.9), down=dn), b + off, 0.35, 0.9)
            # the guitarron: root on 1, fifth on 3 (walking up into the next chord in A2)
            S.put(guitarron(root - 12, 0.9, 1.0), b, 0, 1.0); S.put(guitarron(root - 5, 0.6, 0.8), b + 2, 0, 0.9)
            # cajon and shaker (from B on), a soft violin pad in A
            if kind in ('B', 'A2'):
                S.put(cajon(True, 0.9), b, -0.1); S.put(cajon(False, 0.7), b + 1, 0.15); S.put(cajon(False, 0.6), b + 2, 0.15)
                for q in range(6): S.put(shaker(0.5 + 0.4 * (q % 2 == 0)), b + q * 0.5, 0.5, 0.7)
            if kind == 'A': S.put(pad([t + 12 for t in tones], BPB * S.beat * 1.05, 0.28), b, -0.5, 0.6)
            if kind == 'A2' and bi % 8 == 0: S.put(crash(0.7), b, 0.4, 0.6)
        s0 += len(chs) * BPB
    S.render('boss_elmueno', wet=0.2, room=2.0)


# ------------------------------------------------------------------ "Corona de Huesos"
def boss_elmueno_mictlan():
    """Intro (drums + growl) 4 bars, A (trumpet tune over war drums, brass stabs) 8, B (choir + neon arps) 8, A2 (all) 8."""
    BPB = 4
    CH = [('D3', 'maj'), ('Eb3', 'maj'), ('D3', 'maj'), ('C3', 'min'), ('D3', 'maj'), ('Eb3', 'maj'), ('G3', 'min'), ('D3', 'maj')]
    A = seq('D5:1 Eb5:.5 F#5:.5 G5:1 A5:1  Bb5:1.5 A5:.5 G5:1 F#5:1  G5:1 F#5:.5 Eb5:.5 D5:2  C5:1 Eb5:1 D5:2 '
            'D5:1 F#5:1 A5:1 D6:1  Eb6:1.5 D6:.5 C6:1 Bb5:1  A5:1 G5:1 F#5:1 Eb5:1  D5:4')
    B = seq('A5:2 Bb5:2  A5:1 G5:1 F#5:2  G5:2 A5:2  F#5:4  A5:2 C6:2  Bb5:1 A5:1 G5:2  F#5:1 G5:1 Eb5:1 F#5:1  D5:4')
    plan = [('intro', CH[:4], None), ('A', CH, A), ('B', CH, B), ('A2', CH, A)]
    beats = (4 + 8 * 3) * BPB
    S = Song(138, beats)
    s0 = 0
    for kind, chs, mel in plan:
        if mel is not None:
            if kind == 'A': S.line(mel, s0, trumpet, pan=0.2, gain=1.2); S.line(mel, s0, trumpet, pan=-0.2, gain=0.7, shift=-12)
            elif kind == 'B': S.line(mel, s0, violin, pan=-0.25, gain=1.2); S.line(mel, s0, violin, pan=0.25, gain=0.6, shift=-12)
            else: S.line(mel, s0, trumpet, pan=0.25, gain=1.1); S.line(mel, s0, violin, pan=-0.3, gain=0.9, shift=12); S.line(mel, s0, trumpet, pan=-0.1, gain=0.6, shift=-12)
        for bi, (r, k) in enumerate(chs):
            b = s0 + bi * BPB; root = m(r); tones = chord(root + 12, k)
            # war drums: boom on 1 and the "and" of 2, a big one on 3; toms rolling into every 4th bar
            for q, v in [(0, 1.0), (1.5, 0.7), (2, 1.0), (3.5, 0.6)]: S.put(taiko(v), b + q, -0.15 if q % 2 else 0.15, 0.95)
            if bi % 4 == 3:
                for q in range(8): S.put(timpani(root - 12 + (q % 2) * 7, 0.4, 0.5 + q * 0.06), b + 2 + q * 0.25, 0.2, 0.8)
            # the growling guitarron, eighth notes
            for q in range(8): S.put(guitarron(root - 12 + (7 if q in (3, 6) else 0), 0.24, 0.9, dirty=0.6), b + q * 0.5, 0, 0.75)
            if kind != 'intro':
                S.put(drum_kick(0.8), b, 0, 0.6); S.put(drum_snare(0.6), b + 1, 0.1, 0.6); S.put(drum_snare(0.6), b + 3, 0.1, 0.6)
                for q in range(8): S.put(drum_hat(0.6 + 0.3 * (q % 2 == 0)), b + q * 0.5, 0.45, 0.6)
                for q in (0, 2.5): S.put(horn(tones[0], 0.3, 1.0, bright=0.8), b + q, -0.35, 0.9); S.put(horn(tones[1], 0.3, 0.8, bright=0.8), b + q, -0.35, 0.7)   # low brass stabs
            if kind in ('B', 'A2'):
                S.put(pad([t + 12 for t in tones], BPB * S.beat * 1.05, 0.45), b, 0.4, 0.8)        # the choir
                ar = [tones[0] + 12, tones[1] + 12, tones[2] + 12, tones[0] + 24]
                for q in range(16): S.put(arp(ar[q % 4] + (12 if q % 8 >= 4 else 0), 0.3, 0.8), b + q * 0.25, 0.55 if q % 2 else -0.55, 0.7)   # neon arps
            if bi % 8 == 0 and kind != 'intro': S.put(crash(0.8), b, 0.4, 0.7)
        if kind in ('intro', 'B'): S.put(whistle(1.4, 0.9), s0 + len(chs) * BPB - 2, -0.4, 0.8)     # a skull whistle's shriek before the next section
        s0 += len(chs) * BPB
    S.render('boss_elmueno_mictlan', wet=0.26, room=2.6)


PIECES = {'boss_elmueno': boss_elmueno, 'boss_elmueno_mictlan': boss_elmueno_mictlan}
if __name__ == '__main__':
    for nm in (sys.argv[1:] or PIECES): PIECES[nm]()

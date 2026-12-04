"""NULL's five costume themes - his music skins (skins.js `music`: MatchScene.skinMusic plays a human's costume track).
One leitmotif, the NULL SECOND (a falling fifth, a climb to the minor third, a leading tone that won't resolve), played
through five eras of game music. All original, all synthesized; each loops seamlessly (n64_stage_music.py's Song).

  null_dotmatrix  "Four Shades of Nothing"  E minor, 150 BPM - a handheld: two thin pulses, a 4-bit wave bass, noise kit
  null_cartridge  "Castle at 11:00 PM"      D minor, 168 BPM - an 8-bit gothic castle: pulse lead + arpeggios, driving
                                            triangle bass, noise drums, a pipe-organ-ish intro
  null_warrior    "Round Zero"              A minor, 138 BPM - a 16-bit arcade fighter stage: FM slap bass, brass stabs,
                                            a screaming synth lead, orchestra hits, a gated snare
  null_crystal    "The Blade That Cut the Light"  C minor, 160 BPM - a JRPG battle: a string ostinato, horns on the
                                            theme, timpani, harp sweeps, a piano answer
  null_ashen      "Unkindled"               D minor, 72 BPM - a dark-souls-like boss hymn: a choir of 'ah's, low strings,
                                            a cello on the theme, a tolling bell, timpani
  null_slugger    "Ninth Inning"            G minor, 132 BPM - the ballpark organ (SLUGGER): a drawbar organ with a spinning
                                            speaker on the theme, oom-pah organ bass, stomp-stomp-clap, a crowd of claps
  outro_slugger   "Walk-Off"                the SLUGGER outro (~12 s, nullOutros.js): an organ build-up, the CRACK, the
                                            theme in G major for the trot, a held organ chord

Form (each): intro (4 bars) - A (8) - B (8) - A' (8, harmony / variation). ~45-95 s.
Run:  python3 tools/audio/null_music.py [name ...]   -> public/assets/audio/music/<name>.ogg (bgm_<name>)
"""
import os, sys
import numpy as np
sys.path.insert(0, os.path.dirname(__file__))
from outro_music import SR, hz, secs, lp, hp, bp, noise, adsr, pad, timpani, drum_kick, drum_snare, drum_hat, fm_piano
from n64_stage_music import Song, seq, horn, harp, pizz, bass, strings, crash, chord

# ------------------------------------------------------------------ the theme (written in E minor; shifted per song)
A = seq('E5:.5 B4:.5 E5:.5 F#5:.5 G5:1 F#5:.5 E5:.5 D#5:1.5 B4:.5 E5:2 '
        'G5:.5 A5:.5 B5:1 A5:.5 G5:.5 F#5:1 E5:.5 F#5:.5 G5:.5 B5:.5 E6:2 '
        'E5:.5 B4:.5 E5:.5 F#5:.5 G5:1 F#5:.5 E5:.5 D#5:1.5 B4:.5 E5:2 '
        'C6:1 B5:.5 A5:.5 G5:1 E5:1 F#5:1 D#5:1 E5:2')
B = seq('C6:1.5 B5:.5 A5:1 G5:1 A5:1.5 G5:.5 F#5:2 '
        'B5:1.5 A5:.5 G5:1 F#5:1 G5:1 E5:1 B4:2 '
        'C6:1 D6:1 E6:1.5 D6:.5 C6:1 B5:1 A5:2 '
        'B5:.5 A5:.5 G5:.5 F#5:.5 E5:.5 D#5:.5 F#5:.5 A5:.5 B5:4')
INTRO_M = seq('E4:1 B3:1 E4:1 F#4:1 G4:2 F#4:1 D#4:1 E4:4 B3:4')            # the motif slow, in the bass
E3 = 52
CH = {'Em': (E3, 'min'), 'B7': (E3 + 7, '7'), 'G': (E3 + 3, 'maj'), 'Am': (E3 + 5, 'min'), 'C': (E3 + 8, 'maj'), 'D': (E3 - 2, 'maj')}
A_CH = ['Em', 'B7', 'G', 'Em', 'Em', 'B7', 'Am', 'B7']
B_CH = ['C', 'D', 'G', 'Em', 'C', 'Am', 'B7', 'B7']
INTRO_CH = ['Em', 'Em', 'B7', 'B7']
FORM = INTRO_CH + A_CH + B_CH + A_CH                                         # 28 bars
BEATS = len(FORM) * 4


def tones(name, k=0):
    """The chord's notes, shifted k semitones."""
    r, kind = CH[name]
    return [m + k for m in chord(r, kind)]


def harmony(notes, k):
    """A third below in E minor's scale (D# kept as the leading tone): a cheap diatonic harmony line."""
    pcs = [4, 6, 7, 9, 11, 0, 2, 3]                                          # E F# G A B C D, then D#
    out = []
    for mi, d in notes:
        if mi is None: out.append((None, d)); continue
        pc = mi % 12
        i = pcs.index(pc) if pc in pcs else 0
        tgt = pcs[(i - 2) % 7] if pc != 3 else 11                         # (D# -> B under it)
        down = (pc - tgt) % 12
        out.append((mi - down + k, d))
    return out


# ------------------------------------------------------------------ instruments
def pulse(mi, dur, vel=1.0, duty=0.5, vib=0.0, decay=0.0):
    """A chip pulse channel: hard edges, an instant attack, a short release, optional delayed vibrato / volume decay."""
    n = secs(dur); t = np.arange(n) / SR
    f = hz(mi) * 2 ** (vib * np.sin(2 * np.pi * 5.8 * t) * np.clip((t - 0.15) / 0.2, 0, 1) / 12)
    ph = np.cumsum(f) / SR
    env = adsr(n, 0.003, 0, 1, min(0.03, dur * 0.2)) * (np.exp(-t * decay) if decay else 1)
    return np.where(ph % 1 < duty, 1.0, -1.0) * env * vel * 0.18


def wave4(mi, dur, vel=1.0):
    """The handheld's wave channel: a 4-bit stepped triangle-ish bass."""
    n = secs(dur); t = np.arange(n) / SR; ph = (t * hz(mi)) % 1
    x = np.round((np.abs(ph * 2 - 1) * 2 - 1) * 7.5) / 7.5
    return x * adsr(n, 0.002, 0, 1, 0.02) * vel * 0.32


def tri(mi, dur, vel=1.0):
    """The NES triangle: 16 steps, no volume control (so no envelope but a click-free edge)."""
    n = secs(dur); t = np.arange(n) / SR; ph = (t * hz(mi)) % 1
    x = np.round((np.abs(ph * 2 - 1) * 2 - 1) * 7.5) / 7.5
    return x * adsr(n, 0.001, 0, 1, 0.01) * vel * 0.4


def nkick(vel=1.0):
    """A noise-channel kick: a pitched-down blip and a burst of low noise."""
    n = secs(0.12); t = np.arange(n) / SR
    return (np.sign(np.sin(2 * np.pi * np.cumsum(180 * np.exp(-t * 30) + 50) / SR)) * 0.5 + lp(noise(n), 900) * 0.6) * np.exp(-t * 28) * vel * 0.35


def nsnare(vel=1.0):
    n = secs(0.14); t = np.arange(n) / SR
    return np.sign(noise(n)) * np.exp(-t * 22) * vel * 0.16


def nhat(vel=1.0):
    n = secs(0.04); t = np.arange(n) / SR
    return np.sign(hp(noise(n), 6000)) * np.exp(-t * 90) * vel * 0.07


def fm_bass(mi, dur, vel=1.0):
    """A 16-bit FM slap bass: a bright metallic attack that closes fast."""
    n = secs(dur); t = np.arange(n) / SR; f = hz(mi)
    mod = np.sin(2 * np.pi * f * t) * (3.5 * np.exp(-t * 14) + 0.6)
    return np.sin(2 * np.pi * f * t + mod) * adsr(n, 0.002, 0.15, 0.55, 0.03) * vel * 0.5


def saw_lead(mi, dur, vel=1.0, bend=True):
    """The arcade synth lead: two detuned saws, a scoop into each note, vibrato that grows, a touch of FM bite."""
    n = secs(dur); t = np.arange(n) / SR
    m = mi + (-0.7 * np.exp(-t / 0.03) if bend else 0) + 0.22 * np.sin(2 * np.pi * 6 * t) * np.clip((t - 0.2) / 0.3, 0, 1)
    x = np.zeros(n)
    for d in (-0.08, 0.08):
        ph = np.cumsum(hz(0) * 2 ** ((m + d) / 12)) / SR; x += 2 * (ph % 1) - 1
    x = lp(x, 3800) * 0.7 + lp(x, 1200) * 0.3
    return x * adsr(n, 0.01, 0.08, 0.85, min(0.06, dur * 0.25)) * vel * 0.2


def orch_hit(mi, vel=1.0):
    """The famous early-90s orchestra stab: a brass-and-string chord with a burst of noise, cut short."""
    n = secs(0.55); t = np.arange(n) / SR; x = np.zeros(n)
    for k in (0, 7, 12, 15, 19):
        for d in (-0.1, 0.1): x += 2 * ((t * hz(mi + k + d)) % 1) - 1
    x = lp(x, 2600) / 10 + lp(noise(n), 1500) * np.exp(-t * 30) * 0.5
    return x * np.exp(-t * 6) * adsr(n, 0.004, 0, 1, 0.05) * vel * 0.6


def gated_snare(vel=1.0):
    """A big gated snare: a thick body and a noise tail chopped off sharp."""
    n = secs(0.22); t = np.arange(n) / SR
    x = hp(noise(n), 900) * 0.55 + np.sin(2 * np.pi * 185 * t) * np.exp(-t * 18) * 0.5
    g = np.ones(n); g[secs(0.16):] = np.linspace(1, 0, n - secs(0.16))
    return x * g * vel


def choir(mids, dur, vel=1.0, vowel='ah'):
    """A choir of 'ah's: detuned saws per voice through three vowel formants, slow swell and a little chorus."""
    n = secs(dur); t = np.arange(n) / SR; x = np.zeros(n)
    for mi in mids:
        for d in (-0.12, 0, 0.11):
            f = hz(mi + d) * 2 ** (0.08 * np.sin(2 * np.pi * (4.6 + d * 3) * t) / 12)
            x += 2 * ((np.cumsum(f) / SR) % 1) - 1
    F = {'ah': [(700, 1.0), (1220, 0.5), (2600, 0.25)], 'oh': [(450, 1.0), (800, 0.45), (2830, 0.15)]}[vowel]
    y = sum(bp(x, f * 0.88, f * 1.12) * a for f, a in F) + bp(noise(n), 2000, 6000) * 0.02 * len(mids)
    return y * adsr(n, min(0.6, dur * 0.4), 0, 1, min(0.8, dur * 0.4)) * vel / len(mids) * 0.9


def cello(mi, dur, vel=1.0):
    """A bowed cello: a saw darkened, with bow noise and a slow vibrato."""
    n = secs(dur); t = np.arange(n) / SR
    f = hz(mi) * 2 ** (0.14 * np.sin(2 * np.pi * 5 * t) * np.clip((t - 0.25) / 0.4, 0, 1) / 12)
    x = 2 * ((np.cumsum(f) / SR) % 1) - 1
    x = lp(x, 1500) * 0.8 + lp(x, 600) * 0.4 + bp(noise(n), 1500, 4000) * 0.02
    return x * adsr(n, 0.12, 0.1, 0.9, min(0.3, dur * 0.3)) * vel * 0.35


def bell(mi, dur=4.0, vel=1.0):
    """A church bell: inharmonic partials (hum, prime, tierce, quint, nominal) ringing out."""
    n = secs(dur); t = np.arange(n) / SR; f = hz(mi); x = np.zeros(n)
    for r, a, d in [(0.5, 0.6, 0.5), (1, 1, 0.9), (1.19, 0.5, 1.2), (1.5, 0.35, 1.5), (2, 0.4, 1.8), (2.74, 0.2, 2.5), (3.76, 0.1, 3.5)]:
        x += a * np.sin(2 * np.pi * f * r * t) * np.exp(-t * d)
    k = secs(0.01); x[:k] += noise(k) * 0.3
    return x * vel * 0.25


def drop(notes, start, k, oct=0):
    """Shifts a theme line by k semitones (+ octaves)."""
    return [(None if m is None else m + k + 12 * oct, d) for m, d in notes]


def lines(s, section_notes, k, inst, at, pan=0.0, gain=1.0, **kw):
    """Plays a melody shifted by k from beat `at`."""
    return s.line(drop(section_notes, at, k), at, inst, pan, gain, **kw)


# ------------------------------------------------------------------ DOT MATRIX
def null_dotmatrix():
    k = 0; s = Song(150, BEATS)
    for bar, c in enumerate(FORM):
        b0 = bar * 4; tn = tones(c, k); root = tn[0] - 12
        for i, off in enumerate([0, 12, 7, 12, 0, 12, 7, 10 if c == 'B7' else 12]):   # wave bass: root-octave-fifth
            s.put(wave4(root + off, 0.42 * s.beat), b0 + i * 0.5, 0)
        if bar >= 4:                                                          # pulse 2: chopped arpeggio
            for i in range(8): s.put(pulse(tn[i % len(tn)] + 12, 0.2 * s.beat, 0.55, 0.125), b0 + i * 0.5 + 0.25, 0.35)
        for i in range(4):
            s.put(nkick(1 if i % 2 == 0 else 0.7), b0 + i, 0)
            if i % 2: s.put(nsnare(), b0 + i, 0)
            s.put(nhat(0.8), b0 + i + 0.5, 0)
        if bar in (3, 11, 19, 27):
            for j in range(4): s.put(nsnare(0.5 + j * 0.15), b0 + 3 + j * 0.25, 0)
    lines(s, INTRO_M, k + 12, pulse, 0, -0.3, 0.6, duty=0.25, vib=0.2)
    lines(s, A, k, pulse, 16, -0.25, 1.0, duty=0.5, vib=0.25, decay=1.5)
    lines(s, B, k, pulse, 48, -0.25, 1.0, duty=0.25, vib=0.25)
    lines(s, A, k + 12, pulse, 80, -0.25, 0.7, duty=0.125, vib=0.25, decay=1.5)
    s.line(harmony(A, k), 80, pulse, 0.3, 0.55, duty=0.5, decay=2.5)
    s.render('null_dotmatrix', wet=0.08, room=0.8)


# ------------------------------------------------------------------ NIGHT CARTRIDGE
def null_cartridge():
    k = -2; s = Song(168, BEATS)
    for bar, c in enumerate(FORM):
        b0 = bar * 4; tn = tones(c, k); root = tn[0] - 12
        for i in range(8):                                                    # driving triangle eighths
            s.put(tri(root + (12 if i % 2 else 0), 0.48 * s.beat), b0 + i * 0.5, 0)
        if bar < 4:                                                           # the organ intro: held pulse chord
            for j, m in enumerate(tn): s.put(pulse(m + 12, 3.9 * s.beat, 0.45, 0.5, vib=0.1), b0, -0.3 + j * 0.3)
        else:                                                                 # castle arpeggio, 16ths
            arp = tn + [tn[0] + 12]
            for i in range(16): s.put(pulse(arp[(i if (i // 4) % 2 == 0 else 3 - i % 4) % len(arp)] + 12, 0.22 * s.beat, 0.45, 0.25), b0 + i * 0.25, 0.4)
        for i in range(4):
            s.put(nkick(), b0 + i, 0)
            if i % 2: s.put(nsnare(1.1), b0 + i, 0)
            s.put(nhat(), b0 + i + 0.5, 0)
            if bar >= 12 and bar < 20: s.put(nhat(0.7), b0 + i + 0.25, 0); s.put(nhat(0.7), b0 + i + 0.75, 0)
        if bar in (3, 11, 19, 27):
            for j in range(8): s.put(nsnare(0.4 + j * 0.1), b0 + 2 + j * 0.25, 0)
    lines(s, INTRO_M, k + 12, pulse, 0, -0.35, 0.8, duty=0.5, vib=0.15)
    lines(s, A, k, pulse, 16, -0.3, 1.0, duty=0.25, vib=0.3)
    lines(s, B, k, pulse, 48, -0.3, 1.0, duty=0.5, vib=0.3)
    lines(s, A, k, pulse, 80, -0.3, 1.0, duty=0.25, vib=0.3)
    s.line(drop(A, 0, k - 12), 80.5, pulse, 0.45, 0.45, duty=0.5)         # an echo an eighth behind, an octave down
    s.render('null_cartridge', wet=0.12, room=1.2)


# ------------------------------------------------------------------ WORLD WARRIOR
def null_warrior():
    k = 5; s = Song(138, BEATS)
    for bar, c in enumerate(FORM):
        b0 = bar * 4; tn = tones(c, k); root = tn[0] - 24
        pat = [(0, 0, .5), (.75, 12, .25), (1.5, 0, .5), (2, 10 if c == 'B7' else 7, .5), (2.75, 12, .25), (3.25, 0, .25), (3.5, 12, .5)]
        for at, off, d in pat: s.put(fm_bass(root + off, d * s.beat * 0.95), b0 + at, 0)
        if bar >= 4:                                                          # brass stabs on the off-beats
            for at in (0.5, 1.75, 3):
                for j, m in enumerate(tn): s.put(horn(m + 12, 0.3 * s.beat, 0.8), b0 + at, -0.25 + j * 0.25)
            if bar % 4 == 0: s.put(orch_hit(tn[0] + 12, 0.9), b0, 0); s.put(crash(0.8), b0, 0.2)
        else:
            s.put(orch_hit(tn[0] + 12, 0.8 + 0.1 * bar), b0, 0); s.put(orch_hit(tn[0] + 12, 0.6), b0 + 2.5, 0)
        for i in range(4):
            s.put(drum_kick(1.1), b0 + i if i % 2 == 0 else b0 + i + 0.5, 0)
            if i % 2: s.put(gated_snare(0.9), b0 + i, 0)
            for h in (0, 0.5): s.put(drum_hat(1.2 if h else 0.8), b0 + i + h, 0.3)
        if bar in (3, 11, 19, 27):
            for j in range(4): s.put(gated_snare(0.4 + j * 0.15), b0 + 3 + j * 0.25, 0)
    s.line(drop(INTRO_M, 0, k), 0, horn, -0.1, 1.0)
    lines(s, A, k - 12, saw_lead, 16, 0, 1.0)
    lines(s, B, k - 12, saw_lead, 48, 0, 1.0)
    lines(s, A, k - 12, saw_lead, 80, -0.1, 1.0)
    s.line(harmony(A, k - 12), 80, saw_lead, 0.3, 0.6)
    s.render('null_warrior', wet=0.18, room=1.6)


# ------------------------------------------------------------------ CRYSTAL HERO
def null_crystal():
    k = -4; s = Song(160, BEATS)
    for bar, c in enumerate(FORM):
        b0 = bar * 4; tn = tones(c, k); root = tn[0] - 12
        for i in range(16):                                                   # string ostinato: root, fifth, octave rocking
            m = [root, root + 7, root + 12, root + 7][i % 4] + 12
            s.put(pizz(m, 0.3, 0.7 + 0.3 * (i % 4 == 0)), b0 + i * 0.25, -0.3)
        for at, d in ((0, 1.5), (1.5, 1), (2.5, 1.5)): s.put(bass(root - 12, d * s.beat * 0.9, 0.9), b0 + at, 0)
        if bar >= 4: s.put(strings([m + 12 for m in tn], 4 * s.beat, 0.55), b0, 0.2)
        s.put(timpani(root, 1.0, 0.9), b0, 0)
        if bar % 2: s.put(timpani(root - 5, 0.8, 0.7), b0 + 3, 0)
        for i in range(4):
            if i % 2: s.put(drum_snare(0.55), b0 + i, 0.1)
            s.put(drum_kick(0.7), b0 + i if i % 2 == 0 else b0 + i + 0.5, 0)
        if bar % 8 == 3:                                                      # harp sweep into the next section
            for j in range(12): s.put(harp(tn[j % 3] + 12 * (1 + j // 3), 1.2, 0.5), b0 + 2 + j / 6, 0.4)
    s.line(drop(INTRO_M, 0, k), 0, horn, -0.15, 1.0, bright=0.8)
    lines(s, A, k, horn, 16, -0.1, 1.2)
    lines(s, A, k + 12, fm_piano, 16.5, 0.45, 0.06)                          # a piano echo behind the horns
    lines(s, B, k, strings_lead, 48, 0, 1.0)
    lines(s, A, k, horn, 80, -0.1, 1.2)
    s.line(harmony(A, k), 80, horn, 0.25, 0.8)
    s.render('null_crystal', wet=0.3, room=2.4)


def strings_lead(mi, dur, vel=1.0):
    """The violins on the B theme: the pad's string section on one note, a quicker bow."""
    n = secs(dur); t = np.arange(n) / SR; x = np.zeros(n)
    f = hz(mi) * 2 ** (0.12 * np.sin(2 * np.pi * 5.6 * t) / 12)
    for d in (-0.06, 0, 0.06): x += 2 * ((np.cumsum(f * 2 ** (d / 12)) / SR) % 1) - 1
    return lp(x, 3000) * adsr(n, 0.04, 0.05, 0.9, min(0.15, dur * 0.3)) * vel * 0.12


# ------------------------------------------------------------------ ASHEN
def null_ashen():
    k = -2; s = Song(72, BEATS)
    for bar, c in enumerate(FORM):
        b0 = bar * 4; tn = tones(c, k); root = tn[0] - 12
        s.put(choir([m + 12 for m in tn], 4.05 * s.beat, 1.0 if bar >= 4 else 0.7, 'ah' if bar % 2 == 0 else 'oh'), b0, 0)
        s.put(strings([root, root + 7], 4 * s.beat, 0.8), b0, -0.2)
        if bar >= 12 and bar < 20:                                            # B: low strings move in eighths, timpani roll
            for i in range(8): s.put(cello(root + (0 if i % 2 == 0 else 7) - 12, 0.45 * s.beat, 0.6), b0 + i * 0.5, 0.25)
            s.put(timpani(root, 2.0, 0.6, roll=1.0), b0 + 2, 0)
        if bar % 2 == 0: s.put(bell(tn[0], 5.0, 0.9), b0, 0.3)
        s.put(timpani(root - 12, 2.2, 1.0), b0, 0)
        if bar >= 20: s.put(timpani(root - 12, 1.2, 0.6), b0 + 2.5, 0); s.put(timpani(root - 12, 1.2, 0.7), b0 + 3, 0)
    s.line(drop(INTRO_M, 0, k - 12), 0, cello, 0, 1.1)
    lines(s, A, k - 12, cello, 16, -0.05, 1.1)
    lines(s, B, k - 12, cello, 48, -0.05, 1.1)
    s.line([(None if m is None else m + k, d) for m, d in A], 80, lambda mi, d, vel=1.0: choir([mi], d * 1.05, vel * 1.6), 0, 1.0)
    lines(s, A, k - 24, cello, 80, -0.2, 0.9)
    s.render('null_ashen', wet=0.42, room=3.4)


# ------------------------------------------------------------------ THE BALLPARK ORGAN (SLUGGER)
def organ(mi, dur, vel=1.0, bright=1.0):
    """A drawbar organ through a spinning speaker: sines at the footages (16', 8', 5 1/3', 4', 2', 1'), a quick click
    on the attack, and a tremolo + slight pitch wobble from the rotor."""
    n = int(dur * SR); t = np.arange(n) / SR; f = hz(mi)
    rot = 1 + 0.004 * np.sin(2 * np.pi * 6.4 * t)                            # the rotor's doppler wobble
    ph = 2 * np.pi * f * np.cumsum(rot) / SR
    x = np.zeros(n)
    for mult, g in ((0.5, 0.5), (1, 1.0), (1.5, 0.45), (2, 0.6 * bright), (4, 0.35 * bright), (8, 0.18 * bright)):
        x += g * np.sin(ph * mult)
    x *= 1 + 0.22 * np.sin(2 * np.pi * 6.4 * t + 1.0)                        # tremolo
    env = np.minimum(1, t / 0.006) * np.minimum(1, (dur - t) / 0.02).clip(0, 1)
    click = np.exp(-t / 0.004) * noise(n) * 0.25
    return (x / 3.2 * env + click * (t < 0.02)) * vel * 0.32


def clap(vel=1.0):
    """A stadium hand clap: a few bursts of band-passed noise, smeared like a crowd."""
    n = int(0.25 * SR); t = np.arange(n) / SR; x = np.zeros(n)
    for d in (0.0, 0.008, 0.017, 0.03):
        k = int(d * SR); x[k:] += noise(n - k) * np.exp(-(t[:n - k]) / 0.03)
    return bp(x, 900, 2600) * 0.55 * vel


def stomp(vel=1.0):
    """A bleacher stomp: a low thud with a woody knock."""
    x = drum_kick(vel * 0.9) * 0.9; n = min(len(x), int(0.08 * SR))
    x[:n] += lp(noise(n) * np.exp(-np.arange(n) / SR / 0.02), 600) * 0.4 * vel
    return x


def null_slugger():
    k = 3; s = Song(132, BEATS)
    for bar, c in enumerate(FORM):
        b0 = bar * 4; tn = tones(c, k); root = tn[0] - 12
        for i in range(4):                                                    # oom-pah: organ pedal root, chord on 2 & 4
            if i % 2 == 0: s.put(organ(root - 12 + (7 if i == 2 else 0), 0.9 * s.beat, 0.9, 0.3), b0 + i, 0)
            else:
                for j, m in enumerate(tn): s.put(organ(m, 0.42 * s.beat, 0.45, 0.6), b0 + i, -0.2 + j * 0.2)
        if bar >= 4:                                                          # the bleachers: stomp, stomp, CLAP
            s.put(stomp(), b0, 0); s.put(stomp(0.9), b0 + 1, 0); s.put(clap(), b0 + 2, 0)
            if bar % 2: s.put(clap(0.6), b0 + 3, 0.2); s.put(clap(0.6), b0 + 3.5, -0.2)
        if bar in (3, 11, 19, 27):                                            # the organ's rising run into each section
            for j in range(8): s.put(organ(root + 12 + [0, 2, 4, 5, 7, 9, 11, 12][j], 0.22 * s.beat, 0.55), b0 + 2 + j * 0.25, 0.2)
    lines(s, INTRO_M, k + 12, organ, 0, -0.1, 0.9)
    lines(s, A, k, organ, 16, -0.15, 1.1, bright=1.2)
    lines(s, B, k, organ, 48, -0.15, 1.1, bright=1.2)
    lines(s, A, k + 12, organ, 80, -0.15, 0.85, bright=0.8)
    s.line(harmony(A, k), 80, organ, 0.25, 0.6)
    s.render('null_slugger', wet=0.25, room=2.6)


def outro_slugger():
    """WALK-OFF: 12 s for the 720-frame outro - the ninth (0-3.3 s: a creeping organ pedal and claps), the swing (3.3-5.5:
    a rising organ run, CRACK at 4.3 s), GONE (5.5-7.8: the theme's first phrase over fireworks), the trot (7.8-12: the
    theme's end in G major and a held chord)."""
    k = 3; s = Song(120, 24)
    for b in range(6):                                                        # the ninth: a pedal, claps building
        s.put(organ(43 + k - 12, 0.95 * s.beat, 0.7, 0.2), b, 0)
        if b >= 2: s.put(clap(0.4 + b * 0.1), b + 0.5, 0)
    for j in range(8): s.put(organ(55 + k + [0, 2, 4, 5, 7, 9, 11, 12][j], 0.24 * s.beat, 0.6), 6.6 + j * 0.25, 0.1)   # the run
    s.put(crash(1.0), 8.6, 0); s.put(stomp(1.2), 8.6, 0)                     # CRACK
    s.line(drop(A[:9], 0, k), 11, organ, -0.1, 1.1, bright=1.3)              # GONE
    for b in range(11, 24, 2): s.put(clap(0.8), b, 0.2); s.put(clap(0.6), b + 1, -0.2)
    maj = [55 + k, 59 + k, 62 + k, 67 + k]
    for j, m in enumerate(maj): s.put(organ(m, 6.5 * s.beat, 0.55, 1.1), 17, -0.3 + j * 0.2)   # the held major chord
    s.put(organ(43 + k - 12, 6.5 * s.beat, 0.8, 0.3), 17, 0)
    s.render('outro_slugger', wet=0.25, room=2.6)


def level(name, target=-12):
    """Brings a written track to the same loudness as the rest (`target` LUFS, peaks under -1 dB), so no costume's theme
    is louder than another's: the chip songs come out of the mixer ~5 dB hotter than the hymn."""
    import subprocess, tempfile
    from n64_stage_music import OUT
    path = os.path.join(OUT, name + '.ogg'); tmp = os.path.join(tempfile.gettempdir(), name + '_lv.ogg')
    subprocess.run(['ffmpeg', '-y', '-loglevel', 'error', '-i', path, '-af', 'loudnorm=I=%d:TP=-1:LRA=11' % target, '-ar', str(SR),
                    '-c:a', 'libvorbis', '-q:a', '4', tmp], check=True)
    os.replace(tmp, path)


SONGS = {'null_dotmatrix': null_dotmatrix, 'null_cartridge': null_cartridge, 'null_warrior': null_warrior,
         'null_crystal': null_crystal, 'null_ashen': null_ashen, 'null_slugger': null_slugger, 'outro_slugger': outro_slugger}
if __name__ == '__main__':
    for name in (sys.argv[1:] or SONGS):
        SONGS[name]()
        level(name)

"""MELODIE's theme - a mystical chase theme, written in the spirit of a horror-game chase theme (the layered,
pounding kind that builds as the thing hunting you gets closer: a distorted 808 bass, driving drums with trap hat rolls,
an eerie detuned lead, choir, risers and glitch stutters) - and made hers with a music box, a harp, bells and reversed
swells. All original, all synthesized. F# minor with a phrygian G, 150 BPM. Two files, one tune:

  melodie      "...This Is Not The End"   the whole song: the music box alone in the dark (her motif), a choir, a
               heartbeat; the riser and the drop into the chase; a break where everything falls away but the music box
               and a stutter; the chase again, an octave up, bells answering - and back round
  melodie_iii  "Crescendo"                her THIRD MOVEMENT (fighterMelodie.js mlMusic switches to it while she's in
               III): no intro - straight into the chase with every layer at once, double-time hats, the choir singing the
               motif, an arpeggiator running underneath

Run:  python3 tools/audio/melodie_music.py [melodie|melodie_iii]  -> public/assets/audio/music/<name>.ogg (bgm_<name>)
"""
import os, sys
import numpy as np
sys.path.insert(0, os.path.dirname(__file__))
from outro_music import SR, hz, secs, lp, hp, bp, noise, adsr, musicbox, drum_kick, drum_hat
from n64_stage_music import Song, seq, harp, chord
from null_music import saw_lead, choir, bell, level

BPM = 150
# the progression, a chord a bar: i - bII (the phrygian G) - i - VII ... iv - bII - V (C# major, the leading tone)
F3 = 54
CH = {'F#m': (F3, 'min'), 'G': (F3 + 1, 'maj'), 'E': (F3 - 2, 'maj'), 'Bm': (F3 + 5, 'min'), 'D': (F3 - 4, 'maj'), 'C#': (F3 - 5, 'maj')}
A_BARS = ['F#m', 'G', 'F#m', 'E', 'D', 'G', 'Bm', 'C#']
# her motif (the music box): a fall, a reach up to the phrygian G, a sigh down
MOTIF = seq('F#5:.5 C#5:.5 F#5:.5 G5:.5 A5:1 G5:.5 F#5:.5 E5:.5 F#5:.5 C#5:1 r:1 '
            'D5:.5 E5:.5 F#5:.5 A5:.5 G5:1 F#5:.5 E5:.5 D5:.5 C#5:.5 E#5:1 F#5:1')
# the chase lead (8 bars): the motif pushed hard, then a climb
LEAD = seq('F#5:.75 F#5:.25 C#6:.5 A5:.5 G5:1 F#5:.5 E5:.5 '
           'F#5:.5 G5:.5 A5:.5 C#6:.5 B5:1.5 A5:.5 '
           'F#5:.75 F#5:.25 C#6:.5 A5:.5 G5:1 A5:.5 B5:.5 '
           'C#6:1 B5:.5 A5:.5 G5:1 E5:1 '
           'D5:.5 F#5:.5 A5:.5 D6:.5 C#6:1 A5:1 '
           'G5:.5 B5:.5 D6:.5 G6:.5 F#6:1.5 E6:.5 '
           'D6:.5 C#6:.5 B5:.5 A5:.5 G5:.5 F#5:.5 E5:.5 D5:.5 '
           'C#5:1 E#5:1 G#5:1 C#6:1')


def tones(name, k=0):
    """The chord's notes, shifted k semitones."""
    r, kind = CH[name]
    return [m + k for m in chord(r, kind)]


# ------------------------------------------------------------------ instruments
def bass808(mi, dur, vel=1.0, slide_from=None):
    """A distorted 808: a sine with a pitch drop on the attack (sliding in from `slide_from` if given), driven hard."""
    n = secs(dur); t = np.arange(n) / SR
    m0 = slide_from if slide_from is not None else mi + 12
    m = mi + (m0 - mi) * np.exp(-t / (0.06 if slide_from is None else 0.09))
    ph = 2 * np.pi * np.cumsum(hz(0) * 2 ** (m / 12)) / SR
    x = np.sin(ph) + 0.25 * np.sin(2 * ph)
    x = np.tanh(x * 3.2) * 0.8 + lp(np.tanh(x * 6) * 0.2, 1800)
    return x * adsr(n, 0.003, 0.2, 0.75, min(0.08, dur * 0.3)) * vel * 0.5


def kick(vel=1.0):
    """A hard kick: a clicky attack over a deep pitch drop."""
    n = secs(0.32); t = np.arange(n) / SR
    x = np.sin(2 * np.pi * np.cumsum(42 + 160 * np.exp(-t * 34)) / SR) * np.exp(-t * 9)
    x[:secs(0.004)] += hp(noise(secs(0.004)), 3000) * 0.6
    return np.tanh(x * 1.8) * vel * 0.9


def clap(vel=1.0):
    """A snare and a clap together: a tight body, noise, three quick flams."""
    n = secs(0.26); t = np.arange(n) / SR; x = np.zeros(n)
    for d in (0, 0.009, 0.018): k = secs(d); x[k:] += bp(noise(n - k), 900, 5000) * np.exp(-t[:n - k] * 28) * 0.4
    x += np.sin(2 * np.pi * 200 * t) * np.exp(-t * 30) * 0.4 + hp(noise(n), 2000) * np.exp(-t * 14) * 0.25
    return x * vel


def hat(vel=1.0, open_=False):
    """A hi-hat (open rings longer)."""
    n = secs(0.18 if open_ else 0.05); t = np.arange(n) / SR
    return hp(noise(n), 8000) * np.exp(-t * (18 if open_ else 70)) * 0.3 * vel


def riser(beats, song):
    """A white-noise riser: filter opening and getting louder over `beats` beats."""
    n = secs(beats * song.beat); t = np.arange(n) / n; x = noise(n)
    out = np.zeros(n); step = secs(0.05)
    for i in range(0, n, step):
        f = 400 + 9000 * t[i] ** 2; out[i:i + step] = bp(x[i:i + step + 200], f * 0.8, min(f * 1.25, SR / 2 - 100))[:len(out[i:i + step])]
    return out * t ** 1.5 * 0.35


def swell(mids, dur):
    """A reversed swell: a bell-ish chord played backwards, rising into the downbeat."""
    x = sum(bell(m, dur, 0.5) for m in mids) + choir(mids, dur, 0.6)
    return x[::-1] * np.linspace(0, 1, len(x)) ** 2


def mixed(a, b):
    """Two sounds laid on top of each other (the longer one's length)."""
    n = max(len(a), len(b)); out = np.zeros(n); out[:len(a)] += a; out[:len(b)] += b; return out


def stutter(x, beat, reps=8, frac=0.125):
    """A glitch stutter: the first `frac` of a beat of `x` repeated `reps` times, each a little quieter and darker."""
    seg = x[:secs(beat * frac)]; out = []
    for i in range(reps): out.append(lp(seg, max(700, 9000 - i * 500)) * max(0.2, 1 - i * 0.05))
    return np.concatenate(out)


def drums_bar(s, b0, intense=False, last=False):
    """One bar of the chase kit: a syncopated kick, the clap on 2 and 4, eighth hats with trap rolls (double-time when
    `intense`), an open hat to lift the bar, a fill on the last bar of a phrase."""
    for at in (0, 0.75, 1.5, 2.5, 3.25):
        s.put(kick(1.0 if at in (0, 2.5) else 0.8), b0 + at, 0)
    for at in (1, 3): s.put(clap(0.9), b0 + at, 0.05)
    step = 0.25 if intense else 0.5
    i = 0.0
    while i < 4:
        s.put(hat(0.8 if (i * 2) % 2 == 0 else 0.5), b0 + i, 0.25); i += step
    if not last:
        for k in range(6): s.put(hat(0.4 + k * 0.08), b0 + 3.5 + k / 12, 0.25)     # the trap roll into the next bar
    s.put(hat(0.6, True), b0 + 1.5, -0.2)
    if last:
        for k in range(8): s.put(clap(0.35 + k * 0.08), b0 + 2 + k * 0.25, 0)


def bass_bar(s, b0, name, k=-12):
    """One bar of 808: the root on the downbeat sliding, re-hits on the off-beats, a slide up to the fifth at the end."""
    r = tones(name)[0] + k
    s.put(bass808(r, 1.4 * s.beat, 1.0, slide_from=r + 7), b0, 0)
    s.put(bass808(r, 0.7 * s.beat, 0.8), b0 + 1.5, 0)
    s.put(bass808(r, 0.5 * s.beat, 0.8), b0 + 2.5, 0)
    s.put(bass808(r + 7, 0.9 * s.beat, 0.7, slide_from=r), b0 + 3, 0)


def arp_bar(s, b0, name, gain=0.6, octave=12):
    """A harp arpeggio over the chord, sixteenths, rising and falling."""
    t = tones(name, octave); seq_ = t + [t[0] + 12] + t[::-1][1:]
    for i in range(16): s.put(harp(seq_[i % len(seq_)] + 12, 0.8, 0.5), b0 + i * 0.25, 0.35 if i % 2 else -0.35, gain)


# ------------------------------------------------------------------ the songs
def melodie():
    """The whole theme (52 bars ~ 83 s): intro (8) - build (4) - chase A (16) - break (4) - chase B (16) - turn (4)."""
    INTRO, BUILD, A, BREAK, B, TURN = 8, 4, 16, 4, 16, 4
    bars = INTRO + BUILD + A + BREAK + B + TURN
    s = Song(BPM, bars * 4); bt = s.beat
    prog = lambda i: A_BARS[i % 8]
    # ---- intro: the music box alone in the dark, a choir, a heartbeat
    s.line(MOTIF, 0, lambda mi, d, vel=1.0: musicbox(mi, 1.6, vel * 0.5), 0.1)
    for bar in range(INTRO):
        b0 = bar * 4
        s.put(choir([m + 12 for m in tones(prog(bar))], 4.1 * bt, 0.55, 'oh' if bar % 2 else 'ah'), b0, 0)
        s.put(kick(0.55), b0, 0); s.put(kick(0.35), b0 + 0.35, 0)                       # lub-dub
        if bar % 4 == 3: s.put(bell(tones(prog(bar))[0] + 24, 4.0, 0.5), b0 + 2, 0.3)
    s.put(swell(tones('F#m', 12), 4 * bt), (INTRO - 1) * 4, 0, 0.8)
    # ---- build: the riser, a snare roll, the 808 hits
    b = INTRO * 4
    s.put(riser(BUILD * 4, s), b, 0, 1.0)
    for i in range(BUILD * 8): s.put(clap(0.15 + 0.6 * i / (BUILD * 8)), b + i * 0.5 + (0.25 if i > BUILD * 6 else 0), 0)
    for bar in range(BUILD):
        s.put(bass808(tones(prog(bar))[0] - 12, 0.9 * bt, 0.7), b + bar * 4, 0)
        s.line(MOTIF[:8], b + bar * 4, lambda mi, d, vel=1.0: musicbox(mi, 1.0, vel * 0.35), -0.1)
    # ---- chase A
    b = (INTRO + BUILD) * 4
    for bar in range(A):
        b0 = b + bar * 4; name = prog(bar)
        drums_bar(s, b0, last=bar % 8 == 7); bass_bar(s, b0, name)
        s.put(choir([m + 12 for m in tones(name)], 4.05 * bt, 0.45), b0, 0)
        if bar >= 8: arp_bar(s, b0, name, 0.45)
    s.line(LEAD, b, saw_lead, -0.05, 1.0); s.line(LEAD, b + 32, saw_lead, -0.05, 1.0)
    s.line([(None if m is None else m - 12, d) for m, d in LEAD], b + 32, saw_lead, 0.3, 0.45)
    # ---- break: everything falls away but the music box; a stutter; the choir
    b = (INTRO + BUILD + A) * 4
    s.line(MOTIF, b, lambda mi, d, vel=1.0: musicbox(mi, 1.6, vel * 0.55), 0)
    for bar in range(BREAK):
        s.put(choir([m + 12 for m in tones(prog(bar))], 4.1 * bt, 0.5, 'oh'), b + bar * 4, 0)
    st = stutter(mixed(bass808(tones('F#m')[0] - 12, bt, 1.0), kick(0.8)), bt, 16, 0.0625)
    s.put(st, b + 12, 0, 0.9); s.put(riser(4, s), b + 12, 0, 0.9)
    # ---- chase B: an octave up, bells answering
    b = (INTRO + BUILD + A + BREAK) * 4
    for bar in range(B):
        b0 = b + bar * 4; name = prog(bar)
        drums_bar(s, b0, intense=bar >= 8, last=bar % 8 == 7); bass_bar(s, b0, name)
        s.put(choir([m + 12 for m in tones(name)], 4.05 * bt, 0.5), b0, 0); arp_bar(s, b0, name, 0.5)
        if bar % 2 == 1: s.put(bell(tones(name)[0] + 24, 3.0, 0.45), b0 + 3, 0.35)
    s.line([(None if m is None else m + 12, d) for m, d in LEAD], b, saw_lead, -0.1, 0.8)
    s.line(LEAD, b, saw_lead, 0.2, 0.5)
    s.line(LEAD, b + 32, saw_lead, -0.05, 1.0)
    s.line([(None if m is None else m + 12, d) for m, d in MOTIF], b + 32, lambda mi, d, vel=1.0: musicbox(mi, 1.2, vel * 0.4), 0.3)
    # ---- turn: back to the dark - the riser falls, the choir holds, round to the music box
    b = (INTRO + BUILD + A + BREAK + B) * 4
    for bar in range(TURN):
        s.put(choir([m + 12 for m in tones(prog(bar))], 4.1 * bt, 0.5 - 0.08 * bar, 'oh'), b + bar * 4, 0)
        s.put(kick(0.5 - 0.1 * bar), b + bar * 4, 0)
    s.put(bell(F3 + 24, 6.0, 0.6), b, 0.2); s.put(swell(tones('F#m', 12), 4 * bt), b + 12, 0, 0.7)
    s.render('melodie', wet=0.28, room=2.8)


def melodie_iii():
    """Her THIRD MOVEMENT (32 bars ~ 51 s): the chase from the first beat, every layer, double-time hats, the choir
    singing the motif over the lead, an arpeggiator underneath, a stutter drop half way."""
    bars = 32
    s = Song(BPM, bars * 4); bt = s.beat
    for bar in range(bars):
        b0 = bar * 4; name = A_BARS[bar % 8]
        drums_bar(s, b0, intense=True, last=bar % 8 == 7); bass_bar(s, b0, name)
        s.put(choir([m + 12 for m in tones(name)], 4.05 * bt, 0.55), b0, 0); arp_bar(s, b0, name, 0.5)
        for i in range(8): s.put(saw_lead(tones(name)[i % 3] + 24, 0.2 * bt, 0.35, bend=False), b0 + i * 0.5 + 0.25, 0.45 if i % 2 else -0.45)   # the arpeggiator
        if bar % 4 == 3: s.put(bell(tones(name)[0] + 24, 3.0, 0.5), b0 + 2, 0.3)
    for k in (0, 64):
        s.line(LEAD, k, saw_lead, -0.05, 1.0)
        s.line([(None if m is None else m + 12, d) for m, d in LEAD], k, saw_lead, 0.25, 0.4)
        s.line([(None if m is None else m, d) for m, d in MOTIF], k + 32, lambda mi, d, vel=1.0: choir([mi], d * 1.05, vel * 1.4), 0, 0.9)
    st = stutter(mixed(clap(1.0), kick(0.9)), bt, 16, 0.0625)
    s.put(st, 15 * 4 + 2, 0, 0.8); s.put(riser(4, s), 14 * 4, 0, 0.8)
    s.render('melodie_iii', wet=0.24, room=2.4)


SONGS = {'melodie': melodie, 'melodie_iii': melodie_iii}
if __name__ == '__main__':
    for name in (sys.argv[1:] or SONGS):
        SONGS[name]()
        level(name, -11)

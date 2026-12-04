"""The ENCORE music (each outro is written ~11.5 s long, so the 10 s cutscene ends before the loop folds round): NULL's REAPER theme (a music skin, skins.js `music`) and the win-cutscene scores of VANTA, NULL, GNASH
and MELODIE (encoreOutros.js, 600 frames = 10 s each). All original, all synthesized (the instruments come from
null_music.py / outro_music.py / n64_stage_music.py).

  null_reaper    "Last Rites"      D minor, 76 BPM - the NULL SECOND motif on a low church organ, a bell tolling every two
                                   bars, a choir, a harpsichord-ish pluck walking under it; loops (intro - A - B - A')
  outro_vanta    "Neon Noir"       10 s: rain, a slow synth pad, the theme on a saw lead, a gated snare at the draw (2.2 s),
                                   comic-panel hits (3.7 - 5 s), the lights going out (7 s) on a low drone
  outro_null     "The Null Second" 10 s: a ticking clock and a cello; silence at the stop (2.3 s) but a high glass note;
                                   the CLICK (5.8 s); the theme on bells and strings for the fall
  outro_gnash    "Last Call"       10 s: a punk band - distorted power chords, fast drums, the slam (3.2 s), a breakdown, a
                                   blown fuse and feedback at the end
  outro_melodie  "Encore"          10 s: a grand piano and strings - an opening flourish, a conducted waltz, a rising run
                                   for the bloom, a final cadence as the curtain comes down

Run:  python3 tools/audio/encore_music.py [name ...]   -> public/assets/audio/music/<name>.ogg (bgm_<name>)
"""
import os, sys
import numpy as np
sys.path.insert(0, os.path.dirname(__file__))
from outro_music import SR, hz, secs, lp, hp, bp, noise, adsr, pad, timpani, drum_kick, drum_snare, drum_hat, fm_piano
from n64_stage_music import Song, seq, strings, crash, chord
from null_music import (A, B, INTRO_M, FORM, BEATS, tones, drop, lines, choir, cello, bell, organ, saw_lead, fm_bass,
                        gated_snare, level)


def pluck(mi, dur, vel=1.0):
    """A harpsichord-ish pluck: a bright, buzzy string that dies fast."""
    n = secs(max(dur, 0.6)); t = np.arange(n) / SR; f = hz(mi)
    x = sum(np.sin(2 * np.pi * f * k * t) / k ** 0.8 * np.exp(-t * (3 + k * 1.4)) for k in range(1, 9))
    return x * np.minimum(1, t / 0.002) * vel * 0.18


def piano(mi, dur, vel=1.0):
    """A grand piano: hammered partials, slightly stretched, the high ones dying first, a felt thump."""
    n = secs(max(dur, 1.2) + 0.6); t = np.arange(n) / SR; f = hz(mi); x = np.zeros(n)
    for k, a in ((1, 1.0), (2, 0.5), (3, 0.28), (4, 0.16), (5, 0.08), (6, 0.05)):
        x += a * np.sin(2 * np.pi * f * k * (1 + 0.0004 * k * k) * t) * np.exp(-t * (0.8 + k * 0.7) * (1 + (mi - 60) / 48))
    k0 = secs(0.015); x[:k0] += lp(noise(k0), 800) * 0.2
    rel = np.clip((dur + 0.3 - t) / 0.3, 0, 1)                                     # the damper coming down
    return x * rel * np.minimum(1, t / 0.003) * vel * 0.2


def guitar(mids, dur, vel=1.0, mute=False):
    """A distorted electric guitar playing `mids` together (a power chord): saws, clipped hard, a cab's low-pass."""
    n = secs(dur); t = np.arange(n) / SR; x = np.zeros(n)
    for mi in mids:
        for d in (-0.06, 0.06): x += 2 * ((t * hz(mi + d)) % 1) - 1
    x = np.tanh(x * 3.5) * 0.8
    x = lp(x, 3200 if not mute else 1400) + lp(x, 300) * 0.4
    env = adsr(n, 0.003, 0.05, 0.85 if not mute else 0.2, 0.04) * (np.exp(-t * 12) if mute else 1)
    return x * env * vel * 0.17


def tick(vel=1.0):
    """A clock's tick: a short woody click."""
    n = secs(0.05); t = np.arange(n) / SR
    return bp(noise(n), 2500, 6000) * np.exp(-t / 0.006) * vel * 0.5


def glassnote(mi, dur, vel=1.0):
    """A held high glass tone (the frozen second)."""
    n = secs(dur); t = np.arange(n) / SR
    x = np.sin(2 * np.pi * hz(mi) * t) + 0.3 * np.sin(2 * np.pi * hz(mi) * 2.01 * t)
    return x * adsr(n, 0.3, 0.2, 0.8, min(0.6, dur * 0.3)) * vel * 0.12


def rain(dur, vel=1.0):
    """Rain on a roof: band-passed noise with drops."""
    n = secs(dur); x = bp(noise(n), 1500, 7000) * 0.06
    for i in range(int(dur * 30)):
        k = int(np.random.default_rng(i).integers(0, n - 400)); x[k:k + 300] += bp(noise(300), 3000, 8000) * np.exp(-np.arange(300) / 60) * 0.15
    return x * vel


# ------------------------------------------------------------------ REAPER: LAST RITES (a music skin)
def null_reaper():
    k = -2; s = Song(76, BEATS)
    for bar, c in enumerate(FORM):
        b0 = bar * 4; tn = tones(c, k); root = tn[0] - 12
        s.put(organ(root - 12, 4.0 * s.beat, 0.8, 0.2), b0, 0)                      # the pedal
        for j, m in enumerate(tn): s.put(organ(m, 3.9 * s.beat, 0.35, 0.5), b0, -0.25 + j * 0.25)
        if bar >= 4: s.put(choir([m + 12 for m in tn], 4.05 * s.beat, 0.55, 'oh' if bar % 2 else 'ah'), b0, 0)
        if bar % 2 == 0: s.put(bell(root - 12, 6.0, 1.0), b0, 0.3)                    # the toll
        for i in range(8):                                                          # the walking pluck
            if bar >= 4: s.put(pluck(tn[i % 3] + (12 if i % 4 == 3 else 0), 0.45 * s.beat, 0.55), b0 + i * 0.5, 0.35)
        if 12 <= bar < 20: s.put(timpani(root - 12, 2.0, 0.7, roll=0.8), b0 + 2, 0)
    lines(s, INTRO_M, k, organ, 0, -0.1, 1.0, bright=0.4)
    lines(s, A, k - 12, organ, 16, -0.1, 1.1, bright=0.9)
    lines(s, B, k - 12, cello, 48, -0.1, 1.2)
    lines(s, A, k - 12, organ, 80, -0.1, 1.0, bright=1.1)
    s.line([(None if m is None else m + k - 12, d) for m, d in A], 80, lambda mi, d, vel=1.0: choir([mi], d * 1.05, vel * 1.4), 0.1, 0.8)
    s.render('null_reaper', wet=0.45, room=3.6)


# ------------------------------------------------------------------ the outros (10 s each)
def outro_vanta():
    """NEON NOIR: rain (0-2.2 s) and a pad; the draw (2.2) - a gated snare and a stab; the panels (3.7-5.2) - three
    hits; the theme on the saw lead; lights out (7) - everything cut but a low drone and the rain."""
    k = -3; s = Song(120, 23)
    s.put(rain(10), 0, 0)
    for b, c in ((0, 'Em'), (4, 'C')): s.put(pad([m + k for m in tones(c)], 4 * s.beat, 0.7), b, 0)
    s.put(gated_snare(1.1), 4.4, 0); s.put(crash(0.8), 4.4, 0)
    for i in range(3): s.put(gated_snare(0.9), 7.4 + i * 0.85, 0); s.put(fm_bass(40 + k + [0, 3, 7][i], 0.4 * s.beat, 0.8), 7.4 + i * 0.85, 0)
    s.line(drop(A[:9], 0, k), 6, saw_lead, -0.1, 1.0)
    for b in range(6, 14): s.put(drum_kick(0.8), b, 0); s.put(drum_hat(0.4), b + 0.5, 0.2)
    s.put(pad([28 + k, 35 + k], 6 * s.beat, 0.8), 14, 0)
    s.render('outro_vanta', wet=0.35, room=3.0)


def outro_null():
    """THE NULL SECOND: ticks (0-2.3 s) and a cello; the stop - silence but a high glass note (2.3-5); CLICK (5.8); the
    theme on bells and strings for the fall (6.3-10)."""
    k = 0; s = Song(120, 23)
    for i in range(9): s.put(tick(0.8 if i % 2 else 1.0), i * 0.5, 0.2 * (1 if i % 2 else -1))
    s.put(cello(40, 2.3, 0.8), 0, 0)
    s.put(glassnote(88, 3.0, 1.0), 4.6, 0); s.put(glassnote(95, 2.6, 0.6), 5.2, 0.2)
    s.put(tick(1.4), 11.6, 0)                                                       # the CLICK
    s.line(drop(A[:9], 0, k), 12.6, lambda mi, d, vel=1.0: bell(mi, 2.0, vel * 0.7), 0, 0.9)
    s.put(strings([40, 47, 52, 55], 7 * s.beat, 0.7), 12.6, 0)
    s.put(bell(28, 6.0, 1.0), 12.6, 0)
    s.render('outro_null', wet=0.4, room=3.4)


def outro_gnash():
    """LAST CALL: count-in, a punk riff at 180 BPM (0-3.2 s), the slam (3.2), a half-time breakdown for the stage dive,
    then the amp - a crash and feedback, and nothing."""
    s = Song(180, 35); E = 40
    for i in range(4): s.put(drum_hat(1.0), i, 0)                                    # sticks
    riff = [E, E, E + 3, E + 5, E, E, E + 7, E + 5]
    for b in range(4, 10):
        for i in range(2):
            r = riff[(b * 2 + i) % 8]; s.put(guitar([r, r + 7, r + 12], 0.48 * s.beat, 1.0), b + i * 0.5, -0.3)
            s.put(fm_bass(r - 12, 0.45 * s.beat, 0.8), b + i * 0.5, 0.1)
        s.put(drum_kick(1.0), b, 0); s.put(drum_snare(1.0), b + 0.5, 0); s.put(drum_hat(0.5), b + 0.25, 0.2); s.put(drum_hat(0.5), b + 0.75, 0.2)
    s.put(crash(1.2), 10, 0); s.put(drum_kick(1.3), 10, 0); s.put(guitar([E - 12, E - 5, E], 2 * s.beat, 1.2), 10, 0)   # the SLAM
    for b in range(12, 20, 2):                                                       # the breakdown
        s.put(guitar([E - 12, E - 5], 0.3 * s.beat, 1.0, mute=True), b, -0.3); s.put(guitar([E - 12, E - 5], 0.3 * s.beat, 1.0, mute=True), b + 0.75, -0.3)
        s.put(drum_kick(1.1), b, 0); s.put(drum_snare(1.1), b + 1, 0); s.put(crash(0.5), b, 0.3)
    for b in range(20, 24):
        r = riff[b % 8]; s.put(guitar([r, r + 7, r + 12], 0.9 * s.beat, 1.0), b, -0.3); s.put(drum_kick(1.0), b, 0); s.put(drum_snare(1.0), b + 0.5, 0)
    s.put(crash(1.4), 24, 0); s.put(guitar([E - 12, E - 5, E, E + 7], 4 * s.beat, 1.3), 24, 0)   # the amp goes
    n = secs(2.5); t = np.arange(n) / SR
    s.put(np.sin(2 * np.pi * 1760 * t) * np.minimum(1, t / 0.6) * np.exp(-np.maximum(0, t - 1.6) * 6) * 0.08, 25, 0.2)   # feedback
    s.render('outro_gnash', wet=0.2, room=1.8)


def outro_melodie():
    """ENCORE: a piano flourish (0-1 s), a waltz in 3/4 with strings while she conducts (2.5-5 s), a rising run for the
    bloom (5-7), and the cadence as the curtain falls (7-10)."""
    s = Song(144, 28); C = 60
    for i, m in enumerate([C + 12, C + 16, C + 19, C + 24, C + 28, C + 31]): s.put(piano(m, 0.3, 0.8), i * 0.25, 0.1)   # the flourish
    s.put(piano(C - 12, 2.5, 0.9), 0, 0); s.put(piano(C - 5, 2.5, 0.6), 0, 0)
    prog = [(C - 12, [C + 4, C + 7]), (C - 7, [C + 5, C + 9]), (C - 5, [C + 5, C + 7, C + 11]), (C - 12, [C + 4, C + 7])]
    for j, (bs, ch) in enumerate(prog):                                               # the waltz: oom-pah-pah
        b0 = 6 + j * 3
        s.put(piano(bs, 0.8 * s.beat, 0.8), b0, -0.2)
        for i in (1, 2):
            for m in ch: s.put(piano(m, 0.6 * s.beat, 0.45), b0 + i, 0.15)
        s.put(strings([m + 12 for m in ch], 3 * s.beat, 0.6), b0, 0)
    s.line(drop(A[:9], 0, -4 + 12), 6, piano, 0.1, 1.0)                             # (the theme, in C, on top)
    for i in range(12): s.put(piano(C + [0, 2, 4, 5, 7, 9, 11, 12, 14, 16, 17, 19][i], 0.25, 0.7), 14 + i * 0.25, 0.2)   # the run
    s.put(strings([C - 5, C + 2, C + 7, C + 11], 2 * s.beat, 0.8), 17, 0)
    for m in (C - 24, C - 12, C, C + 4, C + 7, C + 12, C + 16): s.put(piano(m, 4.0, 0.7), 19, 0)   # the final chord
    s.put(strings([C - 12, C - 5, C + 4, C + 7], 4 * s.beat, 0.9), 19, 0); s.put(timpani(C - 24, 2.0, 0.8, roll=1.0), 18, 0)
    s.render('outro_melodie', wet=0.42, room=3.2)


SONGS = {'null_reaper': null_reaper, 'outro_vanta': outro_vanta, 'outro_null': outro_null, 'outro_gnash': outro_gnash, 'outro_melodie': outro_melodie}
if __name__ == '__main__':
    for name in (sys.argv[1:] or SONGS):
        SONGS[name]()
        level(name)

"""THE BACKROOMS' level themes for the Roblox version of Operation REBIRTH - one original track for each level that
didn't have its own (LEVEL 0 keeps the web game's backrooms.ogg, LEVEL 4 has far_field_music.py).
Run:  python3 tools/audio/backrooms_levels_music.py OUT_DIR   (writes concrete_halls.ogg, deep_end.ogg, never_party.ogg;
      upload them in the Creator Hub, ids -> Config.MUSIC.concrete / .pool / .party)
All three loop seamlessly, are made only from sine waves and noise (ambient_kit.py), and stay gentle - liminal and a
little strange, never scary.

LEVEL 1 - THE CONCRETE HALLS, "Level B1" (60 BPM, 32 bars, 2:08): an empty car park that goes on forever.
  a breathing drone, flickering lamp buzz, a lonely electric piano whose few notes echo off far walls, drips, a lift
  chiming on another floor, and - faint, muffled, through the concrete - an old shop's cheerful music playing to
  nobody, drifting in and out.
LEVEL 2 - THE DEEP END, "Still Water" (56 BPM, 24 bars, 1:43): bright, quiet poolrooms where every sound goes on.
  glassy shimmering chords, celesta notes and bubbles that bounce left and right down the halls (ping-pong echoes),
  water lapping, all in a huge 11-second echo.
LEVEL 3 - THE NEVER PARTY, "Happy ??? Day" (88 BPM, 48 bars, 2:11): the party tape is wearing out.
  an original toy-piano party tune (not any real birthday song) on a piano out of tune with itself, chords that
  slip into minor, a kazoo that sags, a music-box harmony a tritone off, claps that sometimes don't come, the
  room's murmur stopping dead for a while, balloons slowly going down - and the tape dragging and sagging three
  times a loop. Creepy, never scary.
"""
import sys
import os
import numpy as np
sys.path.insert(0, os.path.dirname(__file__))
from ambient_kit import Mix, SR, tone, sweep, thump, lowpass

OUT = sys.argv[1] if len(sys.argv) > 1 else '.'


def concrete_halls():
    """LEVEL 1's "Level B1": an empty car park that goes on forever. Almost nothing happens, and it happens far away:
    a breathing drone, lamps buzzing, a lonely electric piano whose notes echo off walls you can't see, water dripping
    somewhere, a lift chiming on another floor, and - very faint, through the concrete - an old shop's cheerful
    background music playing to nobody."""
    BPM, BARS = 60, 32
    B = 60 / BPM
    m = Mix(BARS * 4 * B, 101, tail=10)
    rng = m.rng
    # the drone: A and E, very low, swelling every 4 bars
    for i in range(BARS // 4):
        t0 = i * 16 * B
        for note, g in ((33, 0.14), (40, 0.07), (45, 0.04)):
            m.add(tone(note, 16 * B, harm=(1, 0.3, 0.12), attack=4.0, release=4.0, wobble=0.05, seed=i), t0, gain=g)
    # chords under it, barely there: Am9 / Fmaj7 / Dm9 / Em7, 8 bars each
    CH = [[57, 60, 64, 71], [53, 57, 60, 64], [50, 57, 60, 64], [52, 55, 59, 62]]
    for i in range(BARS // 8):
        for j, note in enumerate(CH[i % 4]):
            m.add(tone(note, 32 * B, harm=(1, 0.2), attack=6, release=6, wobble=0.07, seed=10 + j), i * 32 * B,
                  pan=-0.5 + j / 3, gain=0.026)
    # the electric piano: a few notes every other phrase, each answered by its own long echo off the far walls
    MOT = [[69, 72, 76], [67, 71], [64, 67, 71], [72, 69], [69, 72, 74], [71, 67], [64, 69, 71], [76]]
    for i in range(BARS // 2):
        if i < 2 or i % 2:
            continue
        t0 = i * 8 * B + rng.uniform(0, 0.2)
        for k, note in enumerate(MOT[(i // 2) % len(MOT)]):
            ep = tone(note, 1.8, harm=(1, 0.0, 0.0, 0.25, 0, 0.06), attack=0.004, decay=1.6, release=0.8, wobble=0.06, seed=k)
            m.echo(ep, t0 + k * 1.25 * B, 1.5 * B, 0.5, 5, pan=-0.3, gain=0.09, darken=700)
    # drips, somewhere: fewer, each with its echo
    for _ in range(18):
        f = rng.uniform(900, 1500)
        m.echo(sweep(f, f * 0.55, 0.09, curve=0.6), rng.uniform(1, m.len - 4), 0.42, 0.45, 3, pan=rng.uniform(-0.9, 0.9), gain=0.045)
    # a lift chiming on another floor (twice a loop), and a door far off
    for at in (m.len * 0.31, m.len * 0.79):
        for k, note in enumerate((76, 72)):
            ch = lowpass(tone(note, 1.6, harm=(1, 0, 0.2), attack=0.003, decay=1.5, release=0.6, seed=k), 1800)
            m.echo(ch, at + k * 0.55, 0.9, 0.5, 4, pan=0.6, gain=0.05, darken=600)
    for k in range(3):
        m.add(thump(0.8, 70, k), rng.uniform(5, m.len - 5), pan=rng.uniform(-0.6, 0.6), gain=0.3)
    m.hall(8.0, 0.75, dark=8)
    m.fold()
    # the shop music through the walls: a cheerful little loop in D major (Dmaj7 / Bm7 / Em7 / A7), muffled and
    # drowned in echo, fading in and out as if you walked past a door that isn't there
    mz = np.zeros(m.n, np.float32)
    MB = 60 / 96
    MCH = [(50, [62, 66, 69, 73]), (47, [62, 66, 69, 71]), (52, [62, 64, 67, 71]), (45, [61, 64, 67, 69])]
    MEL = [[78, 0, 76, 74, 0, 73, 74, 0], [76, 0, 74, 71, 0, 0, 69, 0], [71, 74, 76, 0, 79, 0, 78, 76], [73, 0, 0, 0, 69, 0, 0, 0]]
    bar, t0 = 0, 0.0
    while t0 < m.len:
        b, chord = MCH[bar % 4]
        for beat in range(4):
            for note in ([b] if beat % 2 == 0 else chord):
                x = tone(note, 0.4 * MB, harm=(1, 0.3), attack=0.01, decay=4, release=0.2, seed=beat)
                i0 = int((t0 + beat * MB) * SR)
                idx = (np.arange(len(x)) + i0) % m.n
                mz[idx] += x * (0.6 if note == b else 0.25)
        for k, note in enumerate(MEL[bar % 4]):
            if note:
                x = tone(note, 0.45 * MB, harm=(1, 0, 0.3), attack=0.01, decay=3, release=0.2, seed=k)
                idx = (np.arange(len(x)) + int((t0 + k * 0.5 * MB) * SR)) % m.n
                mz[idx] += x * 0.4
        bar += 1
        t0 += 4 * MB
    mz = m.wash(lowpass(mz, 420), 5.0)
    near = 0.15 + 0.85 * m.lfo(2, -1.2) ** 3
    m.bed(mz * near, np.roll(mz, 2500) * near, 0.085)
    # the sodium lamps' buzz, flickering, and the air of the place
    t = np.arange(m.n) / SR
    buzz = (np.sin(2 * np.pi * 120 * t) + 0.5 * np.sin(2 * np.pi * 240 * t) + 0.25 * np.sin(2 * np.pi * 360 * t)).astype(np.float32)
    flick = 0.6 + 0.4 * m.lfo(11) * m.lfo(29, 1.0)
    air = m.loop_noise(160, 3)
    m.bed(buzz * flick * 0.4 + air, buzz * flick * 0.4 + np.roll(air, 3000), 0.06)
    m.write(OUT, 'concrete_halls')


def deep_end():
    """LEVEL 2's "Still Water": bright, quiet poolrooms where every sound goes on and on - each celesta note and
    bubble bounces left and right down the tiled halls, and the whole piece sits in a huge, airy echo."""
    BPM, BARS = 56, 24
    B = 60 / BPM
    m = Mix(BARS * 4 * B, 202, tail=14)
    rng = m.rng
    # glassy chords: Emaj9 / C#m9 / Amaj7#11 / Bsus, 6 bars each, each note with its octave shimmer and a slow chorus
    CH = [(40, [64, 68, 71, 75, 78]), (37, [61, 64, 68, 71, 75]), (33, [61, 64, 68, 69, 75]), (35, [63, 66, 68, 71, 73])]
    for i in range(BARS // 6):
        b, notes = CH[i % 4]
        t0 = i * 24 * B
        m.add(tone(b, 24 * B, harm=(1, 0.15), attack=2, release=4), t0, gain=0.08)
        for j, note in enumerate(notes):
            v = tone(note, 24 * B, harm=(1, 0.0, 0.08), attack=3, release=5, vib=0.06, vib_hz=0.3 + j * 0.07, seed=j)
            v += 0.35 * tone(note + 12, 24 * B, attack=4, release=5, vib=0.08, vib_hz=0.23 + j * 0.05, seed=j + 9)
            m.add(v, t0, pan=-0.7 + j * 0.35, gain=0.03)
    # celesta: fewer notes now, each bouncing down the halls (ping-pong echo, duller every time)
    for i in range(BARS // 2):
        if i < 1:
            continue
        b, notes = CH[(i // 3) % 4]
        t0 = i * 8 * B
        seq = [notes[0] + 12, notes[3] + 12, notes[1] + 24] if i % 2 else [notes[1] + 12, notes[4] + 12]
        for k, note in enumerate(seq):
            c = tone(note, 2.5, harm=(1, 0, 0.3, 0, 0.08), attack=0.003, decay=1.4, release=1.0, seed=k)
            m.echo(c, t0 + k * 2 * B + rng.uniform(0, 0.03), 0.75 * B, 0.62, 8, pan=0.5 - k * 0.5, gain=0.065, darken=450)
    # bubbles rising, with their echoes
    for _ in range(26):
        t0 = rng.uniform(1, m.len - 3)
        f = rng.uniform(350, 700)
        for k in range(rng.integers(1, 4)):
            m.echo(sweep(f * (1 + k * 0.2), f * 2.4 * (1 + k * 0.2), 0.05), t0 + k * 0.09, 0.33, 0.5, 4, pan=rng.uniform(-0.8, 0.8), gain=0.03)
    m.hall(11.0, 0.95, dark=6)
    m.fold()
    # water lapping against the tiles: soft noise rising and falling in slow waves
    lap_l = m.loop_noise(500, 21) * (0.3 + 0.7 * m.lfo(31) * m.lfo(7, 0.5))
    lap_r = m.loop_noise(500, 22) * (0.3 + 0.7 * m.lfo(29, 2.0) * m.lfo(7, 0.5))
    m.bed(lap_l, lap_r, 0.06)
    m.write(OUT, 'deep_end')


def never_party():
    """LEVEL 3's "Happy ??? Day": the party has been going so long the tape is wearing out. The toy piano is out of
    tune with itself, the cheerful chords keep slipping into minor ones, the tape drags and sags, a harmony comes in a
    tritone off, the room's murmur suddenly stops and nobody claps, balloons slowly go down. Creepy, not scary."""
    BPM, BARS = 88, 48
    B = 60 / BPM
    m = Mix(BARS * 4 * B, 303, tail=6)
    rng = m.rng
    WOB = 0.32   # how much the old tape's pitch drifts (semitones)
    # cheerful, then wrong: C - Cm - Ab - G, then Am - E - F - Fm; one bar each
    PROG = [(36, [60, 64, 67]), (36, [60, 63, 67]), (32, [56, 60, 63]), (31, [55, 59, 62]),
            (33, [57, 60, 64]), (28, [56, 59, 64]), (29, [57, 60, 65]), (29, [56, 60, 65])]
    # the tune (bars of 8 eighth-notes; 0 = rest): an original party melody
    TUNE = [
        [72, 0, 76, 79, 0, 76, 72, 0], [69, 0, 72, 76, 0, 0, 74, 72], [77, 0, 76, 74, 72, 0, 69, 0], [71, 72, 74, 0, 79, 0, 0, 0],
        [72, 0, 76, 79, 0, 81, 79, 76], [80, 0, 79, 76, 0, 0, 71, 0], [77, 76, 74, 72, 74, 0, 77, 0], [79, 0, 77, 74, 71, 0, 0, 0],
    ]
    MINOR = {76: 75, 64: 63, 69: 68, 81: 80}   # how the tune goes wrong in its minor bars
    for bar in range(BARS):
        b, chord = PROG[bar % 8]
        t0 = bar * 4 * B
        lap = (bar // 8) % 6
        sour = bar % 8 in (1, 2, 7)
        # oom-pah: bass on 1 and 3, chord stabs on 2 and 4 (a toy organ)
        for beat in (0, 2):
            note = b + (7 if beat == 2 and bar % 2 else 0)
            m.add(tone(note + 12, 0.5 * B, harm=(1, 0.4, 0.1), attack=0.005, decay=4, release=0.1, wobble=WOB, seed=bar), t0 + beat * B, gain=0.15)
        for beat in (1, 3):
            for j, note in enumerate(chord):
                m.add(tone(note, 0.35 * B, harm=(1, 0.5, 0.25, 0.1), attack=0.004, decay=6, release=0.1, wobble=WOB, seed=j), t0 + beat * B, pan=-0.3 + j * 0.3, gain=0.035)
        if bar < 4:
            continue
        # claps on 2 and 4 - but now and then nobody claps
        for beat in (1, 3):
            if rng.random() < 0.3 or lap == 4:
                continue
            n = int(0.08 * SR)
            cl = (rng.standard_normal(n) * np.exp(-np.arange(n) / SR * 45)).astype(np.float32)
            c2 = np.cumsum(np.concatenate([[0], cl]))
            cl = np.concatenate([(c2[4:] - c2[:-4]) / 4, np.zeros(3)]).astype(np.float32)
            m.add(cl, t0 + beat * B + 0.005, pan=0.2, gain=0.03)
        # the toy piano: two strings a little out of tune with each other; its minor bars go wrong
        phrase = TUNE[bar % 8]
        for k, note in enumerate(phrase):
            if not note:
                continue
            if sour:
                note = MINOR.get(note, note)
            st = t0 + k * 0.5 * B
            pn = tone(note, 0.4 * B, harm=(1, 0, 0.45, 0, 0.2, 0.1), attack=0.003, decay=4, release=0.3, wobble=WOB, seed=k)
            pn += 0.7 * tone(note + 0.28, 0.4 * B, harm=(1, 0, 0.4), attack=0.003, decay=4, release=0.3, wobble=WOB, seed=k + 3)
            m.add(pn, st, pan=-0.15, gain=0.1)
            if lap in (1, 4):   # a soft kazoo-ish lead an octave down, sagging
                m.add(tone(note - 12, 0.45 * B, harm=(1, 0.6, 0.45, 0.3, 0.2, 0.12), attack=0.03, release=0.1, vib=0.3, vib_hz=5, wobble=WOB * 1.5, seed=k), st, pan=0.3, gain=0.04)
            if lap in (2, 5) and k % 2 == 0:   # a music box a tritone below, the harmony that doesn't fit
                m.echo(tone(note - 6, 0.4 * B, harm=(1, 0, 0.3), attack=0.003, decay=3, release=0.4, wobble=WOB * 2, seed=k), st, 0.75 * B, 0.4, 2, pan=0.5, gain=0.05)
        # balloons slowly going down, a party blower that sighs instead of squeaks
        if bar % 8 == 3:
            m.add(sweep(900, 260, 1.6, 0.8) * 0.8, t0 + 2.5 * B, pan=rng.uniform(-0.7, 0.7), gain=0.035)
        if bar % 8 == 7:
            m.add(sweep(700, 330, 0.7), t0 + 3 * B, pan=rng.uniform(-0.7, 0.7), gain=0.035)
    m.hall(2.8, 0.42, dark=10)
    m.fold()
    # the tape: always wavering, and three times a loop it drags right down and back
    m.tape(9, 0.006, [(m.len * 0.27, 1.4, 0.22), (m.len * 0.58, 2.0, 0.32), (m.len * 0.9, 1.2, 0.18)])
    # the room's murmur - which stops dead for a while (lap 4), then comes back as if nothing happened
    room = m.loop_noise(300, 31)
    t = np.arange(m.n) / SR
    lap4 = (t >= 32 * 4 * B) & (t < 40 * 4 * B)
    gate = np.where(lap4, 0.0, 1.0).astype(np.float32)
    k = int(0.05 * SR)
    gate = np.convolve(np.concatenate([gate[-k:], gate]), np.ones(k) / k, 'valid')[: m.n].astype(np.float32)
    m.bed(room * gate, np.roll(room, 7000) * gate, 0.025)
    m.write(OUT, 'never_party')


concrete_halls()
deep_end()
never_party()

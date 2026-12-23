"""THE BACKROOMS' level themes for the Roblox version of Operation REBIRTH - one original track for each level that
didn't have its own (LEVEL 0 keeps the web game's backrooms.ogg, LEVEL 4 has far_field_music.py).
Run:  python3 tools/audio/backrooms_levels_music.py OUT_DIR   (writes concrete_halls.ogg, deep_end.ogg, never_party.ogg;
      upload them in the Creator Hub, ids -> Config.MUSIC.concrete / .pool / .party)
All three loop seamlessly, are made only from sine waves and noise (ambient_kit.py), and stay gentle - liminal and a
little strange, never scary.

LEVEL 1 - THE CONCRETE HALLS, "Level B1" (70 BPM, 32 bars, 1:50): an empty car park at night.
  a low drone that breathes, the buzz of the sodium lamps, slow water drips that ring out in the huge concrete room,
  a soft electric piano playing three notes and waiting for them to echo back, a far-off door thudding now and then.
LEVEL 2 - THE DEEP END, "Still Water" (56 BPM, 24 bars, 1:43): bright, quiet poolrooms.
  glassy shimmering chords that drift like light on water, slow celesta arpeggios, water lapping, small bubbles
  rising, and a very long, airy echo - tiles all the way up.
LEVEL 3 - THE NEVER PARTY, "Happy ??? Day" (104 BPM, 48 bars, 1:51): a party that has been going on forever.
  a bouncy toy piano tune of its own (not any real birthday song), oom-pah bass, a soft kazoo-ish lead,
  hand-claps - all played on a tape that's slowly stretching (the pitch wobbles), with party blowers and balloon
  squeaks in the gaps.
"""
import sys
import os
import numpy as np
sys.path.insert(0, os.path.dirname(__file__))
from ambient_kit import Mix, SR, tone, sweep, thump, hz

OUT = sys.argv[1] if len(sys.argv) > 1 else '.'


def concrete_halls():
    """LEVEL 1's "Level B1"."""
    BPM, BARS = 70, 32
    B = 60 / BPM
    m = Mix(BARS * 4 * B, 101)
    rng = m.rng
    # the drone: A and E, very low, swelling every 4 bars
    for i in range(BARS // 4):
        t0 = i * 16 * B
        for note, g in ((33, 0.16), (40, 0.08), (45, 0.05)):
            m.add(tone(note, 16 * B, harm=(1, 0.3, 0.12), attack=3.0, release=3.0, wobble=0.04, seed=i), t0, gain=g)
    # chords under it: Am9 / Fmaj7 / Dm9 / Em7, 8 bars each, a soft pad
    CH = [[57, 60, 64, 71], [53, 57, 60, 64], [50, 57, 60, 64], [52, 55, 59, 62]]
    for i in range(BARS // 8):
        for j, note in enumerate(CH[i % 4]):
            m.add(tone(note, 32 * B, harm=(1, 0.2), attack=4, release=4, wobble=0.05, seed=10 + j), i * 32 * B,
                  pan=-0.5 + j / 3, gain=0.035)
    # the electric piano: three notes, then waiting for the echo; a slightly different answer each time
    MOT = [[69, 72, 76], [69, 72, 74], [67, 71, 74], [64, 67, 71], [69, 72, 76], [72, 76, 79], [71, 74, 76], [64, 69, 71]]
    for i in range(BARS // 2):
        if i < 2:
            continue
        t0 = i * 8 * B
        for k, note in enumerate(MOT[i % len(MOT)]):
            ep = tone(note, 1.6, harm=(1, 0.0, 0.0, 0.25, 0, 0.06), attack=0.004, decay=1.8, release=0.6, seed=k)
            m.add(ep, t0 + k * 0.75 * B, pan=-0.3, gain=0.10)
            m.add(ep * 0.45, t0 + k * 0.75 * B + 3 * B, pan=0.5, gain=0.10)   # the echo off the far wall
    # drips: a little pitch drop each, ringing out
    for _ in range(46):
        t0 = rng.uniform(1, m.len - 1)
        f = rng.uniform(900, 1500)
        m.add(sweep(f, f * 0.55, 0.09, curve=0.6), t0, pan=rng.uniform(-0.9, 0.9), gain=0.05)
    # a door far away, now and then
    for k in range(6):
        m.add(thump(0.6, 90, k), rng.uniform(5, m.len - 5), pan=rng.uniform(-0.6, 0.6), gain=0.35)
    m.hall(5.5, 0.6, dark=8)
    m.fold()
    # the sodium lamps' buzz (a quiet hum with harmonics, flickering) and the air of the place
    t = np.arange(m.n) / SR
    buzz = (np.sin(2 * np.pi * 120 * t) + 0.5 * np.sin(2 * np.pi * 240 * t) + 0.25 * np.sin(2 * np.pi * 360 * t)).astype(np.float32)
    flick = 0.6 + 0.4 * m.lfo(11) * m.lfo(29, 1.0)
    air = m.loop_noise(180, 3)
    m.bed(buzz * flick * 0.5 + air, buzz * flick * 0.5 + np.roll(air, 3000), 0.06)
    m.write(OUT, 'concrete_halls')


def deep_end():
    """LEVEL 2's "Still Water"."""
    BPM, BARS = 56, 24
    B = 60 / BPM
    m = Mix(BARS * 4 * B, 202, tail=10)
    rng = m.rng
    # glassy chords: Emaj9 / C#m9 / Amaj7#11 / Bsus, 6 bars each, each note with its octave shimmer and a slow chorus
    CH = [(40, [64, 68, 71, 75, 78]), (37, [61, 64, 68, 71, 75]), (33, [61, 64, 68, 69, 75]), (35, [63, 66, 68, 71, 73])]
    for i in range(BARS // 6):
        b, notes = CH[i % 4]
        t0 = i * 24 * B
        m.add(tone(b, 24 * B, harm=(1, 0.15), attack=2, release=4), t0, gain=0.09)
        for j, note in enumerate(notes):
            v = tone(note, 24 * B, harm=(1, 0.0, 0.08), attack=3, release=5, vib=0.06, vib_hz=0.3 + j * 0.07, seed=j)
            v += 0.35 * tone(note + 12, 24 * B, attack=4, release=5, vib=0.08, vib_hz=0.23 + j * 0.05, seed=j + 9)
            m.add(v, t0, pan=-0.7 + j * 0.35, gain=0.035)
    # celesta arpeggios: slow, upward then floating, one per two bars
    for i in range(BARS // 2):
        if i < 1:
            continue
        b, notes = CH[(i // 3) % 4]
        t0 = i * 8 * B
        seq = [notes[0] + 12, notes[2] + 12, notes[3] + 12, notes[1] + 24] if i % 2 else [notes[1] + 12, notes[3] + 12, notes[4] + 12]
        for k, note in enumerate(seq):
            c = tone(note, 2.5, harm=(1, 0, 0.3, 0, 0.08), attack=0.003, decay=1.4, release=1.0, seed=k)
            m.add(c, t0 + k * 1.5 * B + rng.uniform(0, 0.03), pan=0.6 - k * 0.3, gain=0.07)
    # bubbles rising
    for _ in range(40):
        t0 = rng.uniform(1, m.len - 1)
        f = rng.uniform(350, 700)
        for k in range(rng.integers(1, 4)):
            m.add(sweep(f * (1 + k * 0.2), f * 2.4 * (1 + k * 0.2), 0.05), t0 + k * 0.09, pan=rng.uniform(-0.8, 0.8), gain=0.03)
    m.hall(7.0, 0.75, dark=6)
    m.fold()
    # water lapping against the tiles: soft noise rising and falling in slow waves
    lap_l = m.loop_noise(500, 21) * (0.3 + 0.7 * m.lfo(31) * m.lfo(7, 0.5))
    lap_r = m.loop_noise(500, 22) * (0.3 + 0.7 * m.lfo(29, 2.0) * m.lfo(7, 0.5))
    m.bed(lap_l, lap_r, 0.07)
    m.write(OUT, 'deep_end')


def never_party():
    """LEVEL 3's "Happy ??? Day"."""
    BPM, BARS = 104, 48
    B = 60 / BPM
    m = Mix(BARS * 4 * B, 303, tail=5)
    rng = m.rng
    WOB = 0.18   # how much the old tape's pitch drifts (semitones)
    # C - Am - F - G, then C - E7 - F - G7; one bar each
    PROG = [(36, [60, 64, 67]), (33, [57, 60, 64]), (29, [57, 60, 65]), (31, [55, 59, 62]),
            (36, [60, 64, 67]), (28, [56, 59, 64]), (29, [57, 60, 65]), (31, [55, 59, 65])]
    # the tune (bars of 8 eighth-notes; 0 = rest): an original bouncy party melody
    TUNE = [
        [72, 0, 76, 79, 0, 76, 72, 0], [69, 0, 72, 76, 0, 0, 74, 72], [77, 0, 76, 74, 72, 0, 69, 0], [71, 72, 74, 0, 79, 0, 0, 0],
        [72, 0, 76, 79, 0, 81, 79, 76], [80, 0, 79, 76, 0, 0, 71, 0], [77, 76, 74, 72, 74, 0, 77, 0], [79, 0, 77, 74, 71, 0, 0, 0],
    ]
    for bar in range(BARS):
        b, chord = PROG[bar % 8]
        t0 = bar * 4 * B
        intro = bar < 4
        # oom-pah: bass on 1 and 3, chord stabs on 2 and 4 (a soft toy organ)
        for beat in (0, 2):
            note = b + (7 if beat == 2 and bar % 2 else 0)
            m.add(tone(note + 12, 0.5 * B, harm=(1, 0.4, 0.1), attack=0.005, decay=5, release=0.1, wobble=WOB, seed=bar), t0 + beat * B, gain=0.16)
        for beat in (1, 3):
            for j, note in enumerate(chord):
                m.add(tone(note, 0.35 * B, harm=(1, 0.5, 0.25, 0.1), attack=0.004, decay=7, release=0.1, wobble=WOB, seed=j), t0 + beat * B, pan=-0.3 + j * 0.3, gain=0.04)
        if intro:
            continue
        # claps on 2 and 4 (a burst of bright noise)
        for beat in (1, 3):
            n = int(0.08 * SR)
            cl = (rng.standard_normal(n) * np.exp(-np.arange(n) / SR * 45)).astype(np.float32)
            c2 = np.cumsum(np.concatenate([[0], cl]))   # take the hiss off it (a softer, rounder clap)
            cl = np.concatenate([(c2[4:] - c2[:-4]) / 4, np.zeros(3)]).astype(np.float32)
            m.add(cl, t0 + beat * B + 0.005, pan=0.2, gain=0.035)
        # the toy piano tune; second time round a soft kazoo-ish lead doubles it an octave down
        phrase = TUNE[bar % 8]
        lap = (bar // 8) % 3
        for k, note in enumerate(phrase):
            if not note:
                continue
            st = t0 + k * 0.5 * B
            m.add(tone(note, 0.4 * B, harm=(1, 0, 0.45, 0, 0.2, 0.1), attack=0.003, decay=4.5, release=0.25, wobble=WOB, seed=k), st, pan=-0.15, gain=0.13)
            if lap == 1:
                m.add(tone(note - 12, 0.45 * B, harm=(1, 0.6, 0.45, 0.3, 0.2, 0.12), attack=0.03, release=0.08, vib=0.25, vib_hz=6, wobble=WOB, seed=k), st, pan=0.3, gain=0.05)
            if lap == 2 and k % 2 == 0:   # third time: a music-box harmony a sixth below, the party getting sleepy
                m.add(tone(note - 9, 0.4 * B, harm=(1, 0, 0.3), attack=0.003, decay=3, release=0.3, wobble=WOB * 1.5, seed=k), st, pan=0.5, gain=0.07)
        # party blowers and balloon squeaks in the gaps
        if bar % 8 == 3:
            m.add(sweep(420, 900, 0.5, 0.6), t0 + 3 * B, pan=rng.uniform(-0.7, 0.7), gain=0.05)
        if bar % 8 == 7:
            m.add(sweep(1300, 700, 0.25), t0 + 3.2 * B, pan=rng.uniform(-0.7, 0.7), gain=0.035)
    m.hall(1.6, 0.3, dark=10)
    m.fold()
    room = m.loop_noise(300, 31)   # the murmur of a room full of party
    m.bed(room, np.roll(room, 7000), 0.02)
    m.write(OUT, 'never_party')


concrete_halls()
deep_end()
never_party()

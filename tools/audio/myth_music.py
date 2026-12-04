"""The music of the three MYTH stages - original tunes on the 3D stages' sampled-style instruments (n64_stage_music.py),
each looping seamlessly.

  atlantis   "The Drowned Hymn"     D minor, 104 BPM - harp ripples and a celesta like light through water; a flute
              sings the hymn, low strings swell in like the tide, timpani rolls; a brass middle section (the god)
  yggdrasil  "Nine Realms"          E minor (dorian), 120 BPM - a folk tune over a drone: horn calls, war drums on
              the beat, a flute and pizzicato dance section, a big all-in last verse
  olympus    "Ascent of the Gods"   C major (with a lydian F#), 132 BPM - a heroic brass fanfare over harp runs and
              strings, snare and timpani; a soaring strings-and-flute middle, the fanfare again higher

Run:  python3 tools/audio/myth_music.py [name ...]   -> public/assets/audio/music/<name>.ogg (bgm_<name>)
"""
import os, sys
sys.path.insert(0, os.path.dirname(__file__))
from n64_stage_music import Song, seq, m, chord, harp, flute, horn, strings, bass, pizz, chime, crash, marimba
from outro_music import musicbox, timpani, drum_kick, drum_snare, drum_hat


# ------------------------------------------------------------------ SUNKEN ATLANTIS
def atlantis():
    """A (celesta + harp, the hymn) - A2 (flute takes it, strings swell) - B (brass: the god rises) - A3 (all, softer)."""
    BPB = 4
    A_CH = [('D3', 'min'), ('Bb2', 'maj7'), ('G2', 'm7'), ('A2', 'sus'), ('D3', 'min'), ('F3', 'maj'), ('C3', 'maj'), ('A2', '7')]
    B_CH = [('Bb2', 'maj'), ('C3', 'maj'), ('A2', 'min'), ('D3', 'min'), ('G2', 'min'), ('Bb2', 'maj'), ('E2', 'dim'), ('A2', '7')]
    A = seq('A4:1 D5:1 E5:1 F5:1  G5:2 F5:1 E5:1  D5:1 F5:1 Bb5:1.5 A5:.5  A5:3 r:1 '
            'F5:1 A5:1 D6:1 C6:.5 A5:.5  C6:2 A5:1 F5:1  G5:1 E5:1 C5:1 E5:1  E5:3 r:1')
    A2 = A[:-2] + seq('C#5:2 E5:2')
    B = seq('D5:1 F5:1 Bb5:2  C6:1.5 Bb5:.5 G5:2  A5:1 C6:1 E6:1 D6:1  D6:3 r:1 '
            'Bb5:1 D6:1 G5:1 Bb5:1  F5:1 A5:1 D6:2  E5:1 G5:1 Bb5:1 G5:1  A5:3 r:1')
    plan = [(A_CH, A, 'A'), (A_CH, A2, 'A2'), (B_CH, B, 'B'), (A_CH, A2, 'A3')]
    S = Song(104, 32 * BPB)
    for si, (chs, mel, kind) in enumerate(plan):
        s0 = si * 8 * BPB
        if kind == 'A':
            S.line(mel, s0, lambda mi, d: musicbox(mi, max(1.6, d * 1.4), 1.0), pan=0.2, gain=1.1)
        elif kind == 'A2':
            S.line(mel, s0, flute, pan=0.15, gain=1.1)
            S.line(mel, s0, lambda mi, d: musicbox(mi, 1.6, 0.35), pan=-0.4, gain=1.0, shift=12)
        elif kind == 'B':
            S.line(mel, s0, horn, pan=0.05, gain=1.0, legato=0.95, bright=0.8)
            S.line(mel, s0, flute, pan=0.35, gain=0.3, shift=12)
        else:
            S.line(mel, s0, flute, pan=0.25, gain=0.85)
            S.line(mel, s0, lambda mi, d: musicbox(mi, 1.8, 0.7), pan=-0.25, gain=1.0, shift=12)
        for bi, (r, k) in enumerate(chs):
            b = s0 + bi * BPB; root = m(r); tones = chord(root + 12, k)
            arp = [root, tones[1], tones[2], tones[0] + 12, tones[2] + 12, tones[0] + 12, tones[2], tones[1]]   # harp: up and back like a wave
            for q, t in enumerate(arp): S.put(harp(t + 12, 1.8, 0.8 if q else 1.0), b + q * 0.5, -0.4 + 0.1 * q, 0.85)
            S.put(bass(root - 12, BPB * S.beat * 0.95, 0.75), b, 0, 0.6)
            S.put(strings([t + 12 for t in tones[:3]], BPB * S.beat * 1.1, 0.45 if kind == 'A' else 0.85), b, 0.4, 0.8)
            if kind != 'A':                                                                           # the tide: soft kick + brush, a timpani swell every 4 bars
                S.put(drum_kick(0.45), b, 0, 0.6); S.put(drum_kick(0.3), b + 2.5, 0, 0.5)
                S.put(drum_snare(0.25, brush=True), b + 1, 0.3, 0.8); S.put(drum_snare(0.25, brush=True), b + 3, 0.3, 0.8)
            if bi % 4 == 3: S.put(timpani(root - 12, 2.0, 0.8, roll=0.6), b + 2, -0.1, 0.8)
            if bi % 4 == 0: S.put(chime(0.6), b, 0.55 if bi % 8 == 0 else -0.55, 0.5)
        if kind == 'B': S.put(crash(0.7), s0, 0.4, 0.7)
    S.render('atlantis', wet=0.4, room=3.0)


# ------------------------------------------------------------------ YGGDRASIL
def yggdrasil():
    """Drone intro (4 bars) - A (horn call) - B (flute + pizzicato dance) - A2 (horns in 5ths + flute) - C (big finish)."""
    BPB = 4
    A_CH = [('E3', 'min'), ('E3', 'min'), ('D3', 'maj'), ('E3', 'min'), ('C3', 'maj'), ('D3', 'maj'), ('A2', 'min'), ('B2', 'min')]
    B_CH = [('E3', 'min'), ('D3', 'maj'), ('C3', 'maj'), ('D3', 'maj'), ('E3', 'min'), ('G2', 'maj'), ('A2', 'min'), ('B2', 'min')]
    A = seq('E4:1.5 G4:.5 A4:1 B4:1  D5:2 B4:1 A4:1  B4:1.5 A4:.5 G4:1 F#4:1  E4:3 r:1 '
            'G4:1 B4:1 E5:1.5 D5:.5  D5:1 C#5:1 A4:2  A4:1 C5:1 B4:1 A4:1  B4:3 r:1')
    B = seq('B4:.5 E5:.5 E5:.5 D5:.5 E5:1 B4:1  A4:.5 D5:.5 D5:.5 C#5:.5 D5:1 A4:1  G4:.5 C5:.5 E5:.5 C5:.5 D5:1 B4:1  A4:.5 B4:.5 D5:.5 F#5:.5 E5:2 '
            'B4:.5 E5:.5 G5:.5 E5:.5 F#5:1 D5:1  D5:.5 G5:.5 B5:.5 G5:.5 A5:1 G5:1  E5:.5 C5:.5 A4:.5 C5:.5 B4:1 A4:1  B4:2 F#4:2')
    C = seq('E5:1 G5:1 B5:2  A5:1.5 G5:.5 F#5:2  G5:1 E5:1 C5:1 E5:1  D5:3 r:1  B4:1 E5:1 G5:1 B5:1  A5:2 C6:2  B5:1 A5:1 G5:1 F#5:1  E5:4')
    plan = [(A_CH[:4], None, 'intro'), (A_CH, A, 'A'), (B_CH, B, 'B'), (A_CH, A, 'A2'), (B_CH, C, 'C')]
    S = Song(120, (4 + 32) * BPB)
    s0 = 0
    for chs, mel, kind in plan:
        if mel is not None:
            if kind == 'A': S.line(mel, s0, horn, pan=0.0, gain=1.05, legato=0.95, bright=0.85)
            elif kind == 'B':
                S.line(mel, s0, flute, pan=0.2, gain=1.15)
            elif kind == 'A2':
                S.line(mel, s0, horn, pan=-0.2, gain=0.9, legato=0.95, bright=0.85)
                S.line(mel, s0, horn, pan=0.3, gain=0.5, legato=0.95, shift=7, bright=0.7)                # a fifth above
                S.line(mel, s0, flute, pan=0.4, gain=0.35, shift=12)
            else:
                S.line(mel, s0, horn, pan=0.0, gain=1.1, legato=0.95, bright=1.1)
                S.line(mel, s0, flute, pan=0.35, gain=0.45, shift=12)
        for bi, (r, k) in enumerate(chs):
            b = s0 + bi * BPB; root = m(r); tones = chord(root + 12, k)
            S.put(strings([m('E2'), m('B2'), root], BPB * S.beat * 1.05, 0.55), b, -0.3, 0.75)        # the drone (always E and B under the chord)
            S.put(bass(root - 12, BPB * S.beat * 0.45), b, 0, 0.65); S.put(bass(root - 12, BPB * S.beat * 0.45), b + 2, 0, 0.55)
            # war drums: low on every beat, a double on 4, the snare's rattle on 2 and 4 once the tune starts
            for q in range(4): S.put(timpani(root - 12 if q == 0 else m('E2'), 0.6, 0.6 + 0.3 * (q == 0)), b + q, -0.05, 0.75)
            S.put(drum_kick(0.8), b, 0, 0.8); S.put(drum_kick(0.6), b + 3.5, 0, 0.7)
            if kind != 'intro':
                for q in (1, 3): S.put(drum_snare(0.45), b + q, 0.15, 0.6)
            if kind in ('B', 'C'):
                for q in range(8): S.put(pizz(tones[q % 3] + 12, 0.25, 0.7), b + q * 0.5, 0.45, 0.7)
                for q in range(8): S.put(drum_hat(0.4), b + q * 0.5, 0.35, 0.45)
            if kind == 'C' and bi % 2 == 0: S.put(strings([t + 24 for t in tones[:3]], BPB * S.beat * 2, 0.5), b, 0.45, 0.7)
        if kind in ('A', 'C'): S.put(crash(0.6), s0, -0.3, 0.6)
        s0 += len(chs) * BPB
    S.render('yggdrasil', wet=0.3, room=2.8)


# ------------------------------------------------------------------ MOUNT OLYMPUS
def olympus():
    """A (brass fanfare) - B (strings + flute soar) - A2 (fanfare up a 4th, harmony) - C (bridge, rising to the loop)."""
    BPB = 4
    A_CH = [('C3', 'maj'), ('G2', 'maj'), ('A2', 'min'), ('F2', 'maj'), ('C3', 'maj'), ('D3', '7'), ('F2', 'maj'), ('G2', 'maj')]
    B_CH = [('F2', 'maj7'), ('G2', 'maj'), ('E3', 'm7'), ('A2', 'min'), ('D3', 'm7'), ('G2', 'maj'), ('C3', 'maj'), ('G2', 'sus')]
    C_CH = [('A2', 'min'), ('F2', 'maj'), ('C3', 'maj'), ('G2', 'maj'), ('D3', 'min'), ('Bb2', 'maj'), ('F2', 'maj'), ('G2', '7')]
    A = seq('G4:.5 C5:.5 E5:1 G5:1.5 E5:.5  D5:1 B4:1 G4:2  A4:.5 C5:.5 E5:1 A5:1.5 G5:.5  F5:3 r:1 '
            'E5:1 G5:1 C6:1.5 B5:.5  A5:1 F#5:1 D5:2  F5:1 A5:1 C6:1 A5:1  G5:3 r:1')
    A2 = A[:-2] + seq('G5:1 C6:1 E6:2')
    B = seq('A5:2 C6:2  B5:1.5 A5:.5 G5:2  E5:1 G5:1 B5:1 D6:1  C6:3 r:1 '
            'F5:1 A5:1 D6:2  D6:1 C6:1 B5:2  E5:1 G5:1 C6:1 E6:1  D6:4')
    C = seq('C5:1 E5:1 A5:2  A5:1 G5:1 F5:2  E5:1 G5:1 C6:2  B5:3 r:1  A5:1 F5:1 D5:1 F5:1  Bb5:1 A5:1 G5:1 F5:1  A5:1 C6:1 F6:2  G5:.5 A5:.5 B5:.5 D6:.5 G6:2')
    plan = [(A_CH, A, 'A'), (B_CH, B, 'B'), (A_CH, A2, 'A2'), (C_CH, C, 'C')]
    S = Song(132, 32 * BPB)
    for si, (chs, mel, kind) in enumerate(plan):
        s0 = si * 8 * BPB
        if kind == 'A': S.line(mel, s0, horn, pan=0.05, gain=1.1, legato=0.9, bright=1.15)
        elif kind == 'B':
            S.line(mel, s0, flute, pan=0.2, gain=1.1)
            S.line(mel, s0, horn, pan=-0.25, gain=0.3, shift=-12, bright=0.6)
        elif kind == 'A2':
            S.line(mel, s0, horn, pan=0.05, gain=1.1, legato=0.9, bright=1.2)
            S.line(mel, s0, horn, pan=-0.35, gain=0.45, legato=0.9, shift=-4, bright=0.8)            # a third below
            S.line(mel, s0, flute, pan=0.35, gain=0.3, shift=12)
        else:
            S.line(mel, s0, horn, pan=0.0, gain=1.0, legato=0.9, bright=1.0)
            S.line(mel, s0, flute, pan=0.3, gain=0.5, shift=12)
        for bi, (r, k) in enumerate(chs):
            b = s0 + bi * BPB; root = m(r); tones = chord(root + 12, k)
            for q in range(8): S.put(harp(tones[q % len(tones)] + 12 * (1 + q // 4), 1.4, 0.7), b + q * 0.5, -0.45 + 0.1 * q, 0.75)   # harp runs up
            S.put(strings([t + 12 for t in tones[:3]], BPB * S.beat * 1.05, 0.6 if kind != 'B' else 0.95), b, 0.35, 0.8)
            S.put(bass(root - 12, BPB * S.beat * 0.45), b, 0, 0.65); S.put(bass(root - 5, BPB * S.beat * 0.45), b + 2, 0, 0.55)
            for q in (0, 2): S.put(drum_kick(0.75), b + q, 0, 0.75)
            for q in (1, 3): S.put(drum_snare(0.55), b + q, 0.1, 0.65)
            for q in range(8): S.put(drum_hat(0.45 + 0.25 * (q % 2 == 0)), b + q * 0.5, 0.3, 0.5)
            if bi % 2 == 0: S.put(timpani(root - 12, 1.2), b, -0.1, 0.9)
            if bi % 4 == 3:
                for q in range(8): S.put(drum_snare(0.2 + q * 0.06), b + 2 + q * 0.25, 0.1, 0.5)
        S.put(crash(0.7), s0, 0.4, 0.7)
        if kind == 'B': S.put(chime(0.7), s0 + 16, -0.5, 0.6)
    S.render('olympus', wet=0.3, room=2.6)


PIECES = {'atlantis': atlantis, 'yggdrasil': yggdrasil, 'olympus': olympus}
if __name__ == '__main__':
    for nm in (sys.argv[1:] or PIECES): PIECES[nm]()

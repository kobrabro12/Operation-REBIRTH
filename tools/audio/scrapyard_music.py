"""THE SCRAPYARD's music (LIMIT's stage, src/stage/scrapyardStage.js). All original, all synthesized.

  scrapyard  "Redline Rattle"  152 BPM in E minor: chugging, palm-muted distorted guitar on low E with power-chord
                               hits, a pumping bass, a hard four-on-the-floor kit, anvil clanks on the off-beats like
                               the crusher, and a lead like a chainsaw - a detuned saw with a fast tremolo, bending up
                               into each phrase. Bars 9-12 break down to an idling engine and the clanks alone, then a
                               riser and everything back. 24 bars, loops.

Run:  python3 tools/audio/scrapyard_music.py   -> public/assets/audio/music/scrapyard.ogg (bgm_scrapyard)
"""
import os, sys
import numpy as np
sys.path.insert(0, os.path.dirname(__file__))
from outro_music import SR, secs, hz, lp, hp, add, adsr, reverb, finish, OUT, noise
from boss_music import drive, anvil, drums
from encore_music import guitar


def sawlead(mi, dur, vel=1.0, bend=0.0):
    """THE CHAINSAW LEAD: two detuned saws, a fast tremolo (the chain), clipped, a pitch bend up from `bend` semitones
    below over the first eighth of the note."""
    n = secs(dur); t = np.arange(n) / SR
    b = np.where(t < 0.08, bend * (1 - t / 0.08), 0.0)
    ph1 = np.cumsum(hz(mi - b + 0.08) / SR); ph2 = np.cumsum(hz(mi - b - 0.08) / SR)
    x = (2 * (ph1 % 1) - 1) + (2 * (ph2 % 1) - 1)
    x = np.tanh(x * 2.2) * (0.72 + 0.28 * np.sign(np.sin(2 * np.pi * 26 * t)))
    return lp(x, 3800) * adsr(n, 0.004, 0.06, 0.8, 0.05) * vel * 0.16


def putt(dur, vel=1.0):
    """An engine ticking over: pops of low noise, 12 a second, for `dur` seconds."""
    n = secs(dur); out = np.zeros(n)
    for k in range(int(dur * 12)):
        m = secs(0.07); p = lp(noise(m), 260) * np.exp(-np.arange(m) / SR * 40) * vel * 0.5
        a = secs(k / 12); out[a:a + m] += p[:max(0, min(m, n - a))]
    return out


def scrapyard():
    """REDLINE RATTLE (see the top of the file)."""
    b = 60 / 152; bars = 24; out = np.zeros(secs(bars * 4 * b + 3))
    roots = [40, 40, 43, 38, 40, 40, 45, 47]                                    # E E G D E E A B
    brk = range(8, 12)
    for bar in range(bars):
        r = roots[bar % 8]; t0 = bar * 4 * b
        if bar in brk:
            add(out, putt(4 * b, 0.9), t0)                                       # the engine idling
            continue
        for i in range(16):                                                      # chugging 16ths on low E, the chord hits on the riff
            hit = i in (0, 3, 6, 10, 12)
            add(out, guitar([r, r + 7, r + 12] if hit else [40, 47], b / 4 * (1.6 if hit else 0.9), 0.95 if hit else 0.7, mute=not hit), t0 + i * b / 4)
    drums(out, b, 8, 'k.k...k.k.k...k.|....s.......s...|..a...a...a...a.', 1.0)
    drums(out, b, 4, '..a.....a.....a.|t...............'.replace('t', '.'), 0.9, 8 * 4 * b)
    drums(out, b, 12, 'k.k...k.kk....k.|....s.......s.s.|..a...a...a...a.', 1.05, 12 * 4 * b)
    # the chainsaw lead: bars 4-7 and 16-23
    mel = [(0, 64, 1, 3), (1, 67, 0.5, 0), (1.5, 69, 0.5, 0), (2, 71, 1.5, 2), (3.5, 69, 0.5, 0), (4, 67, 1, 0), (5, 64, 1, 0), (6, 62, 2, 2),
           (8, 64, 1, 3), (9, 67, 0.5, 0), (9.5, 71, 0.5, 0), (10, 74, 2, 3), (12, 72, 1, 0), (13, 71, 1, 0), (14, 69, 1, 0), (15, 71, 1, 2)]
    for start in (4 * 4, 16 * 4, 20 * 4):
        for beat, m, d, bend in mel: add(out, sawlead(m + (12 if start == 20 * 4 else 0), d * b * 0.95, 1.0, bend), (start + beat) * b)
    m = secs(4 * b); add(out, hp(noise(m), 2500) * np.linspace(0, 1, m) ** 2 * 0.25, 11 * 4 * b)   # the riser out of the breakdown
    R = reverb(out, 1.2, 3, 0.16)
    R[:len(out)] += drive(len(out), b, bars, roots, 0.8, quiet=brk)[:len(R)]
    n = secs(bars * 4 * b); tail = R[n:]; R = R[:n].copy(); R[:len(tail)] += tail[:n]
    finish(R, 'scrapyard_tmp', peak=0.85, fade=0.005)
    for ext in ('ogg', 'mp3'):
        src = os.path.join(OUT, 'outro_scrapyard_tmp.' + ext)
        if ext == 'ogg': os.replace(src, os.path.join(OUT, 'scrapyard.ogg'))
        elif os.path.exists(src): os.remove(src)


if __name__ == '__main__':
    scrapyard()

"""The music for the two win cutscenes ANY fighter can get (src/scenes/winGeneric.js), 12 s each:

  sunshine  THE SUNSHINE STATE: warm retro synth over a sunset drive - soft pads and a bubbling arpeggio along the
            causeway [0]; the beat drops in (gated snare, punchy bass, a siren-like synth stab) on the neon strip
            while the police lights flash [200]; the whole thing with a bright lead on the poster shot [380]; a
            last big chord [660]
  campfire  SCARY STORIES: crickets and a crackling fire throughout; a few soft plucked chords by the fire [0]; the
            music drops to a low drone as the torch comes up under the winner's chin [170]; a music box in a minor
            key over low strings while the story is told [330]; a STING and a burst of noise as everyone jumps [460];
            crickets again, the music box very quietly, a last low note as the eyes open in the trees [560]

Run:  python3 tools/audio/win_generic.py [name ...]  -> public/assets/audio/music/outro_<name>.ogg (bgm_outro_<name>)
"""
import os, sys
import numpy as np
sys.path.insert(0, os.path.dirname(__file__))
from outro_music import SR, secs, lp, hp, bp, noise, add, finish, reverb, sq, drum_kick, drum_snare, drum_hat, pad, musicbox, brass, timpani, hz
from n64_stage_music import bass, crash, harp, strings
from devoted_outros import crackle

F = 1 / 60                                                                          # one game frame, in seconds


def saw(midi, dur, vel=1.0, cut=2400, detune=0.12):
    """A soft detuned saw lead (two voices, low-passed), with a quick attack and a gentle fall."""
    n = secs(dur); t = np.arange(n) / SR; f = hz(midi)
    x = sum(((t * f * (1 + d / 100)) % 1.0) * 2 - 1 for d in (-detune, detune)) / 2
    env = np.minimum(1, t / 0.01) * np.exp(-t * 1.2)
    return lp(x * env, cut) * vel * 0.35


def gated_snare(vel=1.0):
    """The big 80s snare: a snare with a burst of reverb noise that cuts off dead."""
    out = np.zeros(secs(0.35)); add(out, drum_snare(vel), 0)
    tail = bp(noise(secs(0.28)), 300, 6000) * 0.35 * vel; tail[-secs(0.02):] *= np.linspace(1, 0, secs(0.02))
    add(out, tail, 0.01); return out


def crickets(dur, vel=1.0, seed=5):
    """Crickets: a few chirping voices, each a fast-pulsed high tone that comes and goes."""
    r = np.random.default_rng(seed); n = secs(dur); t = np.arange(n) / SR; out = np.zeros(n)
    for i in range(4):
        f = 4200 + r.uniform(-500, 600); rate = r.uniform(14, 22); phase = r.uniform(0, 6)
        gate = (np.sin(2 * np.pi * rate * t) > 0.3) * (np.sin(2 * np.pi * r.uniform(0.25, 0.6) * t + phase) > -0.2)
        out += np.sin(2 * np.pi * f * t) * gate * 0.05
    return lp(out, 7000) * vel


def sunshine():
    """THE SUNSHINE STATE (see the top of this file)."""
    L = 12.0; out = np.zeros(secs(L)); bpm = 104; b = 60 / bpm
    prog = [(57, [57, 60, 64, 67]), (53, [53, 57, 60, 64]), (48, [55, 60, 64, 67]), (55, [55, 59, 62, 67])]   # Am7 Fmaj7 C(add) G
    def chords(t0, bars, vel):
        for i in range(bars):
            root, ch = prog[i % 4]; add(out, pad([m + 12 for m in ch], 4 * b, 0.5 * vel), t0 + i * 4 * b)
    def arp(t0, bars, vel):
        for i in range(bars):
            root, ch = prog[i % 4]
            for j in range(16): add(out, sq(ch[j % 4] + 24, b / 4 * 0.8, 0.18 * vel, 0.25), t0 + i * 4 * b + j * b / 4)
    def beat(t0, bars, vel):
        for i in range(bars):
            tb = t0 + i * 4 * b
            for k in (0, 2): add(out, drum_kick(0.95 * vel), tb + k * b)
            for k in (1, 3): add(out, gated_snare(0.8 * vel), tb + k * b)
            for h in range(8): add(out, drum_hat(0.3 * vel), tb + h * b / 2)
            root, ch = prog[i % 4]
            for e in range(8): add(out, bass(root - 12 + (12 if e % 2 else 0), b * 0.42, 0.75 * vel), tb + e * b / 2)
    t1 = 200 * F; t2 = 380 * F; t3 = 660 * F
    chords(0, 2, 0.8); arp(0, 2, 0.7)                                                   # [0] the sunset drive
    for k in range(6): add(out, saw(76 + (k % 3) * 2, 0.4, 0.25), 0.4 + k * 0.5)     # (a little shimmer)
    chords(t1, 3, 0.9); arp(t1, 3, 0.8); beat(t1, 3, 0.9)                               # [200] the neon strip
    for k in range(3): add(out, saw(84 if k % 2 == 0 else 81, 0.35, 0.5, cut=4000), t1 + k * 0.7)   # siren-like stabs
    lead = [(76, 1), (79, 0.5), (81, 1.5), (79, 0.5), (76, 0.5), (74, 1), (72, 1), (74, 0.5), (76, 1.5)]   # [380] the poster
    chords(t2, 3, 1.0); arp(t2, 3, 0.85); beat(t2, 3, 1.0)
    t = t2
    for mi, d in lead: add(out, saw(mi, d * b * 1.1, 0.9, cut=3600), t); t += d * b
    add(out, crash(0.8), t3); add(out, drum_kick(1.0), t3); add(out, pad([57, 64, 69, 72, 76], 2.2, 0.9), t3)   # [660] the last chord
    add(out, saw(81, 1.8, 0.6), t3)
    finish(reverb(out, 1.8, 3.0, 0.28), 'sunshine', fade=0.9)


def campfire():
    """SCARY STORIES (see the top of this file)."""
    L = 12.0; out = np.zeros(secs(L))
    t1, t2, t3, t4 = 170 * F, 330 * F, 460 * F, 560 * F
    add(out, crickets(L, 1.0), 0)
    fire = crackle(L, 0.6); add(out, fire, 0)
    for i, ch in enumerate(([50, 57, 62, 66], [52, 55, 59, 64], [50, 57, 62, 66])):   # [0] soft plucked chords by the fire
        for j, m in enumerate(ch): add(out, harp(m, 1.6, 0.55), i * 0.9 + j * 0.07)
    drone = lp(sum(np.sin(2 * np.pi * hz(m) * np.arange(secs(t2 - t1 + 2.6)) / SR) for m in (38, 45)), 400) * 0.2   # [170] a low drone
    drone *= np.minimum(1, np.arange(len(drone)) / secs(1.2)); add(out, drone, t1)
    tune = [(69, 0.4), (72, 0.4), (76, 0.4), (75, 0.8), (72, 0.4), (69, 0.4), (68, 0.8), (64, 0.8)]   # [330] the music box, minor
    t = t2
    for mi, d in tune: add(out, musicbox(mi, 1.4, 0.7), t); t += d * 0.45
    add(out, strings([45, 52, 57], 2.2, 0.5), t2)
    for m in (45, 51, 56, 62): add(out, brass(m, 0.9, 0.9, bright=1.4), t3)            # [460] the STING
    add(out, timpani(33, 1.2, 1.0), t3); add(out, crash(0.6), t3)
    add(out, hp(noise(secs(0.6)), 1800) * np.exp(-np.arange(secs(0.6)) / SR * 5) * 0.4, t3 + 0.05)
    for mi, d in [(69, 0.6), (72, 0.6), (68, 1.2)]: add(out, musicbox(mi, 1.6, 0.35), t4 + 0.6 + [0, 0.6, 1.2][[69, 72, 68].index(mi)])   # [560] quietly again
    add(out, lp(np.sin(2 * np.pi * hz(33) * np.arange(secs(2.5)) / SR), 200) * np.exp(-np.arange(secs(2.5)) / SR * 1.2) * 0.5, t4 + 1.2)   # a last low note
    finish(reverb(out, 2.4, 2.6, 0.3), 'campfire', fade=1.0)


if __name__ == '__main__':
    names = sys.argv[1:] or ['sunshine', 'campfire']
    for n in names: globals()[n]()

"""A small kit for THE BACKROOMS' level themes (Roblox version): soft synth voices made from sine waves and noise, a
stereo mix with panning, an FFT hall reverb, seamless looping and OGG export. Used by backrooms_levels_music.py.
No samples."""
import os
import subprocess
import numpy as np

SR = 44100


def hz(m):
    """MIDI note -> frequency."""
    return 440.0 * 2 ** ((m - 69) / 12)


class Mix:
    """A stereo track of `seconds`, with an extra tail that gets folded back onto the start so it loops."""

    def __init__(self, seconds, seed, tail=8):
        self.len = seconds
        self.n = int(seconds * SR)
        self.tail = int(tail * SR)
        self.L = np.zeros(self.n + self.tail, np.float32)
        self.R = np.zeros(self.n + self.tail, np.float32)
        self.rng = np.random.default_rng(seed)

    def add(self, sig, start, pan=0.0, gain=1.0):
        """Mixes a mono signal in at `start` seconds, panned -1 (left) .. 1 (right)."""
        i = int(start * SR)
        if i >= len(self.L):
            return
        sig = sig[: len(self.L) - i] * gain
        self.L[i:i + len(sig)] += sig * np.sqrt((1 - pan) / 2)
        self.R[i:i + len(sig)] += sig * np.sqrt((1 + pan) / 2)

    def loop_noise(self, cutoff, seed):
        """Low-passed noise exactly one loop long (an FFT filter is circular, so it joins itself), peak 1."""
        w = np.random.default_rng(seed).standard_normal(self.n)
        F = np.fft.rfft(w)
        fr = np.fft.rfftfreq(self.n, 1 / SR)
        F *= 1 / (1 + (fr / cutoff) ** 4)
        w = np.fft.irfft(F, self.n).astype(np.float32)
        return w / np.abs(w).max()

    def lfo(self, cycles, phase=0.0):
        """A sine 0..1 that runs a whole number of `cycles` per loop (so it loops too)."""
        t = np.arange(self.n) / SR
        return (0.5 + 0.5 * np.sin(2 * np.pi * t * cycles / self.len + phase)).astype(np.float32)

    def hall(self, seconds, wet, dark=12, seed=7):
        """A soft hall: convolve both sides with a decaying (and darkened) noise tail, mixed under the dry sound."""
        rr = np.random.default_rng(seed)
        irn = int(seconds * SR)
        t = np.arange(irn) / SR
        out = []
        for ch in (self.L, self.R):
            ir = rr.standard_normal(irn).astype(np.float32) * np.exp(-t * 5.5 / seconds)
            c = np.cumsum(np.concatenate([[0], ir]))
            ir = np.concatenate([(c[dark:] - c[:-dark]) / dark, np.zeros(dark - 1)]).astype(np.float32)
            ir /= np.sqrt(np.sum(ir ** 2))
            n = len(ch) + irn
            f = 1 << (n - 1).bit_length()
            out.append(np.fft.irfft(np.fft.rfft(ch, f) * np.fft.rfft(ir, f), f)[:len(ch)].astype(np.float32))
        self.L = self.L * (1 - wet * 0.5) + out[0] * wet
        self.R = self.R * (1 - wet * 0.5) + out[1] * wet

    def echo(self, sig, start, delay, fb, taps, pan=0.0, gain=1.0, darken=0):
        """Mixes `sig` in with a ping-pong echo: `taps` repeats every `delay` seconds, each `fb` times quieter,
        bouncing left and right (and a little duller each time if `darken` > 0)."""
        g, p, x = gain, pan, sig
        for k in range(taps + 1):
            self.add(x, start + k * delay, pan=max(-1, min(1, p)), gain=g)
            g *= fb
            p = -0.8 if p >= 0 else 0.8
            if darken:
                x = lowpass(x, max(300, 6000 - darken * (k + 1)))

    def tape(self, wow_cycles, wow_depth, dips):
        """An old tape: the whole loop is re-read at a slightly wavering speed (`wow_depth` seconds of drift,
        `wow_cycles` whole cycles a loop) and, at each (time, seconds, depth) in `dips`, it drags - the pitch sags
        and comes back. The read position always ends where it started, so it still loops."""
        t = np.arange(self.n) / SR
        off = wow_depth * np.sin(2 * np.pi * t * wow_cycles / self.len)
        for (at, width, depth) in dips:
            d = (t - at + self.len / 2) % self.len - self.len / 2
            off -= depth * np.exp(-(d / width) ** 2)
        pos = (t + off) * SR
        idx = np.arange(self.n)
        self.L = np.interp(pos, idx, self.L, period=self.n).astype(np.float32)
        self.R = np.interp(pos, idx, self.R, period=self.n).astype(np.float32)

    def wash(self, sig, seconds, seed=5):
        """A loop-long mono layer drenched in its own long reverb (wrapping round the loop): something heard from
        far away, through walls. Returns the washed signal (peak 1); add it with `bed`."""
        rr = np.random.default_rng(seed)
        irn = int(seconds * SR)
        t = np.arange(irn) / SR
        ir = np.zeros(self.n, np.float32)
        ir[:irn] = rr.standard_normal(irn) * np.exp(-t * 5.5 / seconds)
        ir[0] += 2.0
        out = np.fft.irfft(np.fft.rfft(sig, self.n) * np.fft.rfft(ir, self.n), self.n).astype(np.float32)
        return out / max(1e-9, np.abs(out).max())

    def fold(self):
        """Folds the tail back onto the start: from here the track is exactly one loop long."""
        self.L[:self.tail] += self.L[self.n:]
        self.R[:self.tail] += self.R[self.n:]
        self.L, self.R = self.L[:self.n], self.R[:self.n]

    def bed(self, sig_l, sig_r, gain):
        """Adds a loop-long layer after folding (wind, water, hum), scaled against the music's peak."""
        pk = max(np.abs(self.L).max(), np.abs(self.R).max())
        self.L += sig_l * gain * pk
        self.R += sig_r * gain * pk

    def write(self, out_dir, name, peak=0.8):
        """Levels the track and writes OUT/name.ogg (Vorbis q4, under 160 kbps)."""
        pk = max(np.abs(self.L).max(), np.abs(self.R).max())
        pcm = (np.stack([self.L, self.R], 1) / pk * peak * 32767).astype(np.int16)
        os.makedirs(out_dir, exist_ok=True)
        raw = os.path.join(out_dir, name + '.raw')
        pcm.tofile(raw)
        ogg = os.path.join(out_dir, name + '.ogg')
        subprocess.run(['ffmpeg', '-y', '-loglevel', 'error', '-f', 's16le', '-ar', str(SR), '-ac', '2', '-i', raw,
                        '-c:a', 'libvorbis', '-q:a', '4', ogg], check=True)
        os.remove(raw)
        print('wrote', ogg, '%.0f s' % self.len)


def tone(m, dur, harm=(1.0,), attack=0.01, decay=None, release=0.3, vib=0.0, vib_hz=5.0, wobble=0.0, seed=0):
    """A note: sine harmonics (`harm` = amplitude of partial 1, 2, 3...), an attack, either an exponential `decay`
    (per second) or a sustain, a release; `vib` = vibrato depth (semitones), `wobble` = slow tape drift (semitones)."""
    n = int((dur + release) * SR)
    t = np.arange(n) / SR
    rr = np.random.default_rng(seed)
    bend = vib * np.sin(2 * np.pi * vib_hz * t) + wobble * np.sin(2 * np.pi * 0.7 * t + rr.uniform(0, 6))
    f = hz(m) * 2 ** (bend / 12)
    ph = 2 * np.pi * np.cumsum(f) / SR
    s = np.zeros(n)
    for k, a in enumerate(harm):
        if a:
            s += a * np.sin(ph * (k + 1))
    env = np.minimum(1, t / max(attack, 1e-4))
    if decay:
        env *= np.exp(-t * decay)
    env *= np.clip((dur + release - t) / release, 0, 1)
    return (s * env).astype(np.float32)


def lowpass(sig, cutoff):
    """A soft FFT low-pass: what a sound is like heard through a wall, or far away."""
    F = np.fft.rfft(sig)
    fr = np.fft.rfftfreq(len(sig), 1 / SR)
    F *= 1 / (1 + (fr / cutoff) ** 4)
    return np.fft.irfft(F, len(sig)).astype(np.float32)


def sweep(f0, f1, dur, curve=1.0):
    """A sine gliding from f0 to f1 Hz (a bubble, a drip, a party blower), shaped by a soft bell envelope."""
    n = int(dur * SR)
    t = np.arange(n) / SR
    q = (t / dur) ** curve
    f = f0 * (f1 / f0) ** q
    ph = 2 * np.pi * np.cumsum(f) / SR
    return (np.sin(ph) * np.sin(np.pi * t / dur) ** 1.5).astype(np.float32)


def thump(dur, cutoff, seed):
    """A muffled low thud (a far door, a car park's echo): low-passed noise with a fast decay."""
    rr = np.random.default_rng(seed)
    n = int(dur * SR)
    w = rr.standard_normal(n)
    k = max(2, int(SR / cutoff))
    for _ in range(3):   # three passes of a running average: a soft low-pass with no bright edge
        c = np.cumsum(np.concatenate([[0], w]))
        w = np.concatenate([(c[k:] - c[:-k]) / k, np.zeros(k - 1)])
    t = np.arange(n) / SR
    w = w * np.exp(-t * 7) * np.minimum(1, t / 0.03)
    return (w / max(1e-9, np.abs(w).max()) * 0.5).astype(np.float32)

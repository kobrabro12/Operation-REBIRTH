"""STORY MODE's spirit pictures: one 96x96 pixel-art portrait per spirit, in the style of the SOUL BOARD's soul art
(a subject on a clear background, hard edges, a dark outline, three-tone shading lit from the top left).

Every picture is drawn in code from simple parts: each part is a mask, shaded automatically (`part`): its
bottom-right edge darker, its top-left edge lit. Glows go behind (`glow`), sparkles and lines on top.
The sheet is 10 pictures across, a row per ten spirits, in the order of SPIRITS in src/data/story.js (each spirit's
`art` is its place in that list): a new spirit = a new function here, named in ART in the same place.

Run:  python3 tools/sprites/story_spirits.py [--preview FILE]   -> public/assets/story/spirits.png (+ a 2x preview on a dark backdrop)
"""
import os, sys, math
import numpy as np
from PIL import Image, ImageDraw

S = 96                                     # a picture's size (px)
COLS = 10                                  # pictures across the sheet
HERE = os.path.dirname(os.path.abspath(__file__))
OUT = os.path.join(HERE, '..', '..', 'public', 'assets', 'story', 'spirits.png')


def rgb(h):
    """'#rrggbb' or 0xrrggbb -> (r, g, b)."""
    if isinstance(h, str): h = int(h.lstrip('#'), 16)
    return ((h >> 16) & 255, (h >> 8) & 255, h & 255)


def tone(c, k):
    """A darker (k < 1, cooler) or lighter (k > 1, warmer) version of a colour."""
    r, g, b = c
    if k < 1: return (int(r * k * 0.92), int(g * k * 0.95), int(min(255, b * k * 1.05 + 10)))
    t = k - 1
    return (int(r + (255 - r) * t), int(g + (255 - g) * t * 0.95), int(b + (255 - b) * t * 0.85))


class Pic:
    """One portrait being drawn: an RGBA canvas plus the mask of everything drawn so far (for the outline)."""
    def __init__(self):
        self.c = np.zeros((S, S, 4), np.uint8); self.solid = np.zeros((S, S), bool); self.fx = np.zeros((S, S, 4), np.uint8)

    @staticmethod
    def mask(fn):
        """Runs an ImageDraw function on a blank mask and returns it as a bool array."""
        im = Image.new('L', (S, S), 0); fn(ImageDraw.Draw(im)); return np.array(im) > 127

    def part(self, m, col, shade=True, lit=1.35, dark=0.62, depth=2):
        """Paints a mask in a colour with its own shading: lit top-left edge, mid body, dark bottom-right edge."""
        col = rgb(col); out = np.zeros((S, S, 3), np.uint8); out[:] = col
        if shade:
            sh = np.zeros_like(m); sh[:-depth, :-depth] = m[depth:, depth:]           # is the pixel depth down-right also inside?
            hi = np.zeros_like(m); hi[1:, 1:] = m[:-1, :-1]                           # is the pixel one up-left inside?
            out[m & ~sh] = tone(col, dark); out[m & ~hi] = tone(col, lit)
        self.c[m, :3] = out[m]; self.c[m, 3] = 255; self.solid |= m
        return m

    def ellipse(self, box, col, **k): return self.part(self.mask(lambda d: d.ellipse(box, fill=255)), col, **k)
    def circle(self, x, y, r, col, **k): return self.ellipse((x - r, y - r, x + r, y + r), col, **k)
    def poly(self, pts, col, **k): return self.part(self.mask(lambda d: d.polygon([tuple(p) for p in pts], fill=255)), col, **k)
    def rect(self, box, col, **k): return self.part(self.mask(lambda d: d.rectangle(box, fill=255)), col, **k)
    def rrect(self, box, r, col, **k): return self.part(self.mask(lambda d: d.rounded_rectangle(box, r, fill=255)), col, **k)
    def line(self, pts, w, col, **k): return self.part(self.mask(lambda d: d.line([tuple(p) for p in pts], fill=255, width=w, joint='curve')), col, **k)
    def arc(self, box, a0, a1, w, col, **k): return self.part(self.mask(lambda d: d.arc(box, a0, a1, fill=255, width=w)), col, **k)

    def px(self, x, y, col, a=255, top=True):
        """One pixel (on top of everything when top - sparkles, eyes)."""
        if 0 <= x < S and 0 <= y < S:
            L = self.fx if top else self.c
            L[int(y), int(x)] = (*rgb(col), a)
            if not top: self.solid[int(y), int(x)] = True

    def spark(self, x, y, col='#ffffff', r=2):
        """A little four-point twinkle on top."""
        for i in range(-r, r + 1): self.px(x + i, y, col); self.px(x, y + i, col)

    def glow(self, x, y, r, col, a=110):
        """A light behind the subject, as an ordered dither (the pictures have hard alpha): dense near the middle,
        thinning out to the edge. `a` = how strong (0-255)."""
        col = rgb(col); g = getattr(self, 'back', np.zeros((S, S, 4), np.uint8))
        yy, xx = np.mgrid[0:S, 0:S]; d = np.hypot(xx - x, yy - y) / r
        bayer = np.array([[0, 8, 2, 10], [12, 4, 14, 6], [3, 11, 1, 9], [15, 7, 13, 5]]) / 16.0
        th = bayer[yy % 4, xx % 4]; on = (d < 1) & ((1 - d) * (a / 255) * 1.1 > th)
        g[on] = (*col, 255); self.back = g

    def finish(self, outline='#0b0818'):
        """Outline round the subject, glow behind, sparkles on top, hard alpha: the finished 96x96 RGBA image."""
        o = rgb(outline); m = self.solid; edge = np.zeros_like(m)
        for dx, dy in ((1, 0), (-1, 0), (0, 1), (0, -1)):
            edge |= np.roll(np.roll(m, dy, 0), dx, 1)
        edge &= ~m; edge[0, :] = edge[-1, :] = edge[:, 0] = edge[:, -1] = False
        img = np.zeros((S, S, 4), np.uint8)
        if hasattr(self, 'back'): img[:] = self.back
        img[edge] = (*o, 255); img[m] = self.c[m]
        f = self.fx[..., 3] > 0; img[f] = self.fx[f]
        img[..., 3] = np.where(img[..., 3] >= 128, 255, 0)
        return Image.fromarray(img, 'RGBA')


# ------------------------------------------------------------------ the fifty pictures (same order as SPIRITS)
def sanctum_bell(p):
    """THE BELL THAT RANG TWICE: a bronze bell with a crack, ringing."""
    p.glow(48, 50, 40, '#9a5af0', 70)
    p.rect((44, 8, 52, 18), '#6a4a2a'); p.arc((40, 4, 56, 18), 180, 360, 4, '#8a6a3a')
    p.poly([(30, 70), (34, 30), (40, 20), (56, 20), (62, 30), (66, 70)], '#c8922c')
    p.rrect((24, 66, 72, 76), 4, '#a8761e'); p.circle(48, 80, 6, '#7a5418')
    p.line([(42, 30), (46, 42), (42, 52), (47, 62)], 2, '#3a2410', shade=False)
    for s in (-1, 1):
        for i, r in enumerate((32, 39)): p.arc((48 - r, 46 - r, 48 + r, 46 + r), 300 if s > 0 else 200, 340 if s > 0 else 240, 2, '#e8d8ff', shade=False)
    p.spark(20, 18, '#ffe08a'); p.spark(78, 24)


def pew_mouse(p):
    """THE MOUSE IN THE PEWS: a grey mouse peeking over a wooden pew."""
    p.rect((6, 56, 90, 90), '#6a3a1e'); p.rect((6, 52, 90, 60), '#8a5228'); p.rect((10, 62, 86, 64), '#4a2812', shade=False)
    p.circle(30, 34, 10, '#a8a0b8'); p.circle(66, 34, 10, '#a8a0b8'); p.circle(30, 34, 5, '#e8a0b0', shade=False); p.circle(66, 34, 5, '#e8a0b0', shade=False)
    p.ellipse((28, 30, 68, 62), '#b8b0c8'); p.circle(48, 58, 4, '#e86a8a')
    p.circle(40, 46, 3, '#0b0818', shade=False); p.circle(56, 46, 3, '#0b0818', shade=False); p.px(39, 45, '#ffffff'); p.px(55, 45, '#ffffff')
    for s in (-1, 1): p.line([(48 + s * 6, 57), (48 + s * 22, 54)], 1, '#e8e0f0', shade=False); p.line([(48 + s * 6, 59), (48 + s * 22, 61)], 1, '#e8e0f0', shade=False)
    p.circle(22, 60, 4, '#b8b0c8'); p.circle(74, 60, 4, '#b8b0c8')


def lantern_acolyte(p):
    """THE LAST ACOLYTE: a small hooded keeper holding up a candle lantern."""
    p.glow(66, 34, 26, '#ffd060', 90)
    p.poly([(26, 92), (32, 46), (48, 28), (64, 46), (70, 92)], '#3a2a6a')
    p.ellipse((36, 30, 60, 56), '#4a3a8a'); p.ellipse((40, 38, 56, 54), '#120a22', shade=False)
    p.px(44, 46, '#ffe08a'); p.px(52, 46, '#ffe08a')
    p.line([(58, 64), (66, 46)], 4, '#4a3a8a')
    p.line([(66, 22), (66, 28)], 2, '#8a8070', shade=False)
    p.rrect((59, 28, 73, 46), 2, '#c8a050'); p.rect((62, 31, 70, 43), '#ffe8a0', shade=False); p.rect((65, 33, 67, 40), '#ff9a3a', shade=False)
    p.spark(80, 18, '#ffe08a')


def broken_pane(p):
    """A PANE OF BROKEN GLASS: a jagged shard of stained glass in four colours."""
    p.glow(48, 48, 40, '#ff9ad8', 60)
    p.poly([(48, 6), (78, 40), (66, 90), (26, 80), (18, 34)], '#2a2040')
    cols = ['#ff5a7a', '#5ab8ff', '#ffd060', '#9a5af0', '#5ad88a']
    pts = [(48, 10), (74, 40), (63, 86), (28, 77), (22, 36)]
    for i in range(5):
        a, b = pts[i], pts[(i + 1) % 5]
        p.poly([(48, 48), (a[0] + (48 - a[0]) * 0.12, a[1] + (48 - a[1]) * 0.12), (b[0] + (48 - b[0]) * 0.12, b[1] + (48 - b[1]) * 0.12)], cols[i])
    p.circle(48, 48, 6, '#ffffff')
    p.spark(16, 14); p.spark(82, 76, '#ffd060')


def fountain_wish(p):
    """THE FOUNTAIN'S LAST WISH: a stone fountain with a coin sinking and sparkles."""
    p.glow(48, 30, 26, '#8ad8ff', 70)
    p.ellipse((10, 60, 86, 84), '#8a84a8'); p.ellipse((16, 62, 80, 76), '#3a7ab8', shade=False)
    p.rect((42, 36, 54, 64), '#a8a0c0'); p.ellipse((30, 30, 66, 40), '#b8b0d0')
    for i in range(5): p.arc((34 - i * 2, 14 + i, 62 + i * 2, 56), 200, 340, 2, '#9ad8ff', shade=False)
    p.circle(58, 70, 4, '#ffd060'); p.spark(58, 70, '#fff8c0', 3)
    for x, y in ((24, 20), (70, 16), (80, 48)): p.spark(x, y, '#ffffff')


def bridge_lantern(p):
    """THE BRIDGE LANTERN: an iron lantern on a crooked post, burning in the fog."""
    p.glow(52, 34, 30, '#7ad8e0', 90)
    p.rect((26, 20, 32, 92), '#2a2a3a'); p.line([(29, 22), (52, 14)], 3, '#2a2a3a')
    p.line([(52, 14), (52, 20)], 2, '#5a5a6a', shade=False)
    p.poly([(42, 22), (62, 22), (66, 30), (38, 30)], '#3a3a4a'); p.rect((40, 30, 64, 52), '#2a2a3a')
    p.rect((43, 32, 61, 50), '#c8f8f0', shade=False); p.ellipse((47, 35, 57, 48), '#7ad8e0', shade=False)
    p.rect((38, 52, 66, 56), '#3a3a4a')
    for i in range(5): p.ellipse((4 + i * 18, 78 - (i % 2) * 6, 26 + i * 18, 90 - (i % 2) * 6), '#5a6a7a', lit=1.15)


def moth_choir(p):
    """THE MOTH CHOIR: three pale moths singing round a light."""
    p.glow(48, 48, 22, '#ffe8a0', 110)
    for (x, y, s) in ((26, 30, 1), (70, 34, -1), (48, 72, 1)):
        p.poly([(x, y), (x - 16 * s, y - 12), (x - 18 * s, y + 4)], '#c8c0e0'); p.poly([(x, y), (x + 16 * s, y - 12), (x + 18 * s, y + 4)], '#c8c0e0')
        p.poly([(x, y), (x - 10, y + 12), (x - 4, y + 4)], '#a89ac8'); p.poly([(x, y), (x + 10, y + 12), (x + 4, y + 4)], '#a89ac8')
        p.ellipse((x - 3, y - 7, x + 3, y + 9), '#6a5a8a')
        p.line([(x - 1, y - 7), (x - 5, y - 13)], 1, '#6a5a8a', shade=False); p.line([(x + 1, y - 7), (x + 5, y - 13)], 1, '#6a5a8a', shade=False)
    p.circle(48, 48, 6, '#fff8d0')
    for x, y in ((40, 18), (58, 60), (30, 54)): p.px(x, y, '#ffe08a'); p.px(x + 1, y - 1, '#ffe08a')


def drowned_ferryman(p):
    """THE DROWNED FERRYMAN: a hooded boatman in a long boat, oar in hand."""
    p.glow(48, 40, 30, '#4a8a9a', 70)
    p.line([(70, 18), (50, 84)], 3, '#6a4a2a')
    p.poly([(36, 66), (40, 30), (52, 20), (62, 32), (64, 66)], '#2a3a3a'); p.ellipse((42, 24, 60, 42), '#1a2a2a'); p.ellipse((46, 30, 56, 42), '#05080a', shade=False)
    p.px(49, 35, '#9affe0'); p.px(53, 35, '#9affe0')
    p.poly([(6, 66), (90, 66), (78, 82), (16, 82)], '#5a3a1e'); p.rect((10, 66, 86, 69), '#7a5228')
    for i in range(6): p.arc((i * 18 - 6, 80, i * 18 + 14, 92), 180, 360, 2, '#4a8aa8', shade=False)


def gentleman_below(p):
    """THE GENTLEMAN BELOW: a top hat and two glowing eyes rising out of black water, a tentacle tipping the hat."""
    p.glow(48, 50, 36, '#2a6a8a', 80)
    p.ellipse((14, 44, 82, 96), '#14202a'); p.px(36, 60, '#9affe0'); p.px(37, 60, '#9affe0'); p.px(58, 60, '#9affe0'); p.px(59, 60, '#9affe0')
    p.circle(36, 60, 4, '#9affe0', shade=False); p.circle(58, 60, 4, '#9affe0', shade=False); p.circle(37, 60, 1, '#05080a', shade=False); p.circle(59, 60, 1, '#05080a', shade=False)
    p.rect((30, 16, 64, 42), '#1a1a22'); p.rect((22, 40, 72, 46), '#1a1a22'); p.rect((30, 34, 64, 38), '#8a2a3a', shade=False)
    p.line([(80, 90), (86, 60), (78, 40), (66, 30)], 5, '#3a5a6a')
    for i in range(5): p.arc((i * 20 - 8, 84, i * 20 + 14, 96), 180, 360, 2, '#3a7a9a', shade=False)


def willow_whisper(p):
    """THE WHISPERING WILLOW: a willow whose bark has a face, its long hair hanging."""
    p.rect((38, 40, 58, 92), '#4a3a2a'); p.ellipse((16, 6, 80, 50), '#3a6a3a')
    for i in range(9):
        x = 18 + i * 7; p.line([(x, 30), (x + (i % 3 - 1) * 2, 70 + (i % 2) * 10)], 2, '#5a9a4a')
    p.ellipse((42, 54, 47, 60), '#0b0818', shade=False); p.ellipse((50, 54, 55, 60), '#0b0818', shade=False)
    p.ellipse((44, 66, 52, 76), '#0b0818', shade=False); p.px(45, 56, '#ffe08a'); p.px(52, 56, '#ffe08a')


def grave_gardener(p):
    """THE GRAVE GARDENER: a gravestone grown over with flowers, a watering can beside it."""
    p.rrect((24, 20, 60, 86), 14, '#8a92a0'); p.line([(34, 40), (50, 40)], 2, '#5a6270', shade=False); p.line([(42, 32), (42, 52)], 2, '#5a6270', shade=False)
    p.rect((14, 84, 84, 92), '#3a2a1e')
    for x, c in ((22, '#ff6a8a'), (30, '#ffd060'), (56, '#c88aff'), (64, '#ff6a8a')): p.line([(x, 86), (x, 72)], 2, '#4a8a3a'); p.circle(x, 70, 4, c)
    p.rrect((64, 58, 84, 80), 3, '#6a9ab8'); p.line([(84, 64), (92, 56)], 3, '#6a9ab8'); p.arc((60, 52, 80, 70), 180, 300, 2, '#4a6a88')


def crow_court(p):
    """THE COURT OF CROWS: three crows on a dead branch, red-eyed."""
    p.line([(4, 70), (92, 62)], 4, '#3a2a1e'); p.line([(60, 64), (74, 80)], 3, '#3a2a1e')
    for (x, y) in ((24, 52), (48, 48), (72, 46)):
        p.ellipse((x - 9, y - 6, x + 9, y + 16), '#1a1424'); p.circle(x + 2, y - 6, 6, '#241c30')
        p.poly([(x + 7, y - 7), (x + 14, y - 5), (x + 7, y - 3)], '#c8a03a'); p.px(x + 4, y - 8, '#ff3a4a'); p.px(x + 4, y - 7, '#ff3a4a')
        p.poly([(x - 9, y + 12), (x - 16, y + 20), (x - 5, y + 14)], '#1a1424')
    p.rect((44, 26, 52, 30), '#e8e0d0'); p.circle(42, 30, 3, '#e8e0d0'); p.circle(54, 30, 3, '#e8e0d0')   # (the judge's wig on the middle one)


def arcade_ghost(p):
    """THE HIGH-SCORE GHOST: a little ghost hovering over an arcade cabinet showing AAA."""
    p.poly([(22, 92), (22, 30), (30, 16), (66, 16), (74, 30), (74, 92)], '#2a1a4a'); p.rect((28, 24, 68, 54), '#0a0a1a', shade=False)
    for i, x in enumerate((32, 44, 56)):
        p.poly([(x, 46), (x + 4, 30), (x + 8, 46)], '#ff4ad8', shade=False); p.rect((x + 2, 40, x + 6, 42), '#0a0a1a', shade=False)
    p.rect((26, 58, 70, 66), '#4a2a7a'); p.circle(38, 62, 2, '#ff3a3a', shade=False); p.circle(50, 62, 2, '#3ae0ff', shade=False)
    p.poly([(54, 6), (50, 0), (70, 0), (76, 8)], '#e8e0ff', shade=False)
    p.ellipse((52, 2, 80, 26), '#e8e0ff'); p.poly([(52, 16), (52, 34), (58, 28), (64, 34), (70, 28), (80, 34), (80, 16)], '#e8e0ff')
    p.circle(61, 14, 2, '#0b0818', shade=False); p.circle(70, 14, 2, '#0b0818', shade=False)


def last_coin(p):
    """THE LAST QUARTER: one shining coin, standing on its edge."""
    p.glow(48, 48, 40, '#ffd060', 80)
    p.ellipse((22, 12, 74, 84), '#a87818'); p.ellipse((26, 14, 74, 82), '#e8b030')
    p.ellipse((34, 24, 66, 72), '#c8901e'); p.poly([(46, 36), (54, 36), (56, 44), (50, 60), (44, 44)], '#ffe080')
    for x, y in ((20, 20), (80, 30), (74, 80)): p.spark(x, y, '#fff8c0', 3)


def popup_swarm(p):
    """THE POP-UP SWARM: a pile of shouting little windows."""
    for i, (x, y) in enumerate(((8, 52), (30, 34), (14, 12), (44, 8), (50, 56))):
        p.rect((x, y, x + 40, y + 30), '#d8d8e0'); p.rect((x, y, x + 40, y + 6), ['#2a3aa8', '#a82a3a', '#2a8a3a', '#8a2aa8', '#2a3aa8'][i], shade=False)
        p.rect((x + 33, y + 1, x + 38, y + 5), '#d8d8e0', shade=False)
        p.rect((x + 6, y + 12, x + 34, y + 14), '#5a5a6a', shade=False); p.rect((x + 12, y + 20, x + 28, y + 26), '#a8a8b8')
        p.px(x + 4, y + 13, '#ff3a3a')


def static_hound(p):
    """THE STATIC HOUND: a dog's head made of TV snow, snarling."""
    m = p.mask(lambda d: (d.ellipse((20, 22, 70, 72), fill=255), d.polygon([(26, 30), (20, 6), (40, 24)], fill=255), d.polygon([(60, 24), (70, 4), (72, 34)], fill=255), d.rounded_rectangle((44, 48, 90, 74), 8, fill=255)))
    p.part(m, '#8a8a9a')
    rng = np.random.default_rng(16)
    ys, xs = np.nonzero(m)
    for y, x in zip(ys, xs):
        v = rng.integers(60, 230); p.c[y, x, :3] = (v, v, int(v * 1.05))
    p.rect((56, 66, 86, 70), '#0b0818', shade=False)
    for x in range(58, 86, 5): p.poly([(x, 66), (x + 2, 72), (x + 4, 66)], '#ffffff', shade=False)
    p.circle(44, 40, 4, '#ff3a4a', shade=False); p.px(44, 40, '#ffffff')


def level_zero(p):
    """THE HUM OF LEVEL 0: a doorway into endless yellow rooms, a light panel buzzing."""
    p.rect((8, 10, 88, 90), '#c8b86a'); p.rect((8, 74, 88, 90), '#8a7a3a')
    for x in range(14, 88, 10): p.line([(x, 12), (x, 72)], 1, '#b8a85a', shade=False)
    p.rect((32, 30, 64, 76), '#5a4e22', shade=False); p.rect((38, 38, 58, 76), '#7a6a30', shade=False); p.rect((44, 46, 52, 76), '#958540', shade=False)
    p.rect((24, 12, 72, 18), '#fff8d0', shade=False); p.glow(48, 16, 30, '#fff8a0', 60)


def rooftop_runner(p):
    """THE ROOFTOP COURIER: a parcel with little wings flying over the rooftops."""
    for i, (x, h) in enumerate(((0, 30), (22, 44), (46, 24), (68, 38))): p.rect((x, 96 - h, x + 22, 96), '#1a1430'); p.rect((x + 4, 100 - h, x + 8, 104 - h), '#ff4ad8', shade=False)
    p.rrect((30, 26, 66, 54), 3, '#c8904a'); p.rect((46, 26, 50, 54), '#e8d0a0', shade=False); p.rect((30, 38, 66, 42), '#e8d0a0', shade=False)
    for s in (-1, 1): p.poly([(48 + s * 18, 34), (48 + s * 40, 18), (48 + s * 36, 30), (48 + s * 42, 36), (48 + s * 20, 44)], '#f0f0ff')
    for i in range(4): p.line([(10 - i * 2, 40 + i * 4), (24, 40 + i * 4)], 1, '#3ae0ff', shade=False)


def bass_drop(p):
    """THE BASS DROP: a huge speaker pushing out rings of sound."""
    for r in (44, 36, 28): p.arc((48 - r, 48 - r, 48 + r, 48 + r), 0, 360, 2, '#ff4ad8' if r == 44 else '#3ae0ff', shade=False)
    p.rrect((24, 16, 72, 84), 4, '#1a1424'); p.circle(48, 60, 16, '#3a2a4a'); p.circle(48, 60, 8, '#5a4a6a'); p.circle(48, 30, 8, '#3a2a4a'); p.circle(48, 30, 3, '#5a4a6a')


def vapor_angel(p):
    """THE VAPORWAVE ANGEL: a pink marble bust before a striped sunset and a grid."""
    for i, c in enumerate(('#ff8ad8', '#ff9ac8', '#ffaab8', '#ffbaa8')): p.rect((26, 14 + i * 8, 70, 20 + i * 8), c, shade=False) if i % 2 == 0 else None
    p.ellipse((26, 8, 70, 52), '#ff9ad8', shade=False)
    for y in (18, 28, 38): p.rect((26, y, 70, y + 2), '#2a1440', shade=False)
    p.poly([(16, 92), (24, 70), (36, 62), (60, 62), (72, 70), (80, 92)], '#e8e0f0'); p.ellipse((34, 28, 62, 64), '#f0e8f8'); p.rect((44, 56, 52, 66), '#e8e0f0')
    for s in (-1, 1): p.poly([(48 + s * 14, 70), (48 + s * 42, 50), (48 + s * 38, 66), (48 + s * 44, 76), (48 + s * 20, 82)], '#8af0f0')
    p.line([(40, 44), (46, 44)], 1, '#a898c0', shade=False); p.line([(50, 44), (56, 44)], 1, '#a898c0', shade=False)


def first_page(p):
    """THE ARCHIVE'S FIRST PAGE: a glowing page with a big 1 on it, lifting off the book."""
    p.glow(48, 40, 34, '#ffe0a0', 80)
    p.poly([(10, 80), (48, 86), (86, 80), (86, 90), (48, 94), (10, 90)], '#6a3a1e')
    p.poly([(24, 12), (70, 6), (76, 72), (30, 78)], '#f0e6c8')
    p.poly([(42, 26), (52, 22), (54, 62), (46, 62), (45, 34), (40, 36)], '#3a2a1e', shade=False)
    for y in (66, 70): p.line([(34, y), (70, y - 4)], 1, '#a8987a', shade=False)
    p.spark(16, 20, '#ffe08a'); p.spark(84, 30)


def archive_cat(p):
    """THE CAT IN THE STACKS: a black cat perched on a pile of books, one book falling."""
    for i, (c, w) in enumerate((('#8a2a2a', 50), ('#2a4a8a', 44), ('#a8882a', 48))): p.rect((24, 74 - i * 10, 24 + w, 82 - i * 10), c)
    p.ellipse((30, 30, 66, 58), '#1a1424'); p.circle(42, 26, 11, '#1a1424')
    p.poly([(34, 18), (33, 6), (40, 14)], '#1a1424'); p.poly([(46, 14), (52, 6), (50, 18)], '#1a1424')
    p.circle(38, 25, 2, '#ffe060', shade=False); p.circle(46, 25, 2, '#ffe060', shade=False)
    p.line([(64, 52), (80, 40), (78, 26)], 3, '#1a1424')
    p.poly([(74, 6), (88, 10), (84, 22), (70, 18)], '#3a8a4a')


def gerald(p):
    """GERALD: the Archivist's potted plant, grown huge and furious."""
    p.poly([(28, 62), (68, 62), (62, 92), (34, 92)], '#c86a3a'); p.rect((26, 58, 70, 66), '#d87a4a')
    for (x, y, a) in ((48, 10, 0), (24, 26, -1), (72, 26, 1), (32, 44, -1), (64, 44, 1)):
        p.ellipse((x - 12, y - 8, x + 12, y + 14), '#4a9a3a')
    p.line([(48, 60), (48, 20)], 4, '#3a7a2a')
    p.ellipse((36, 30, 60, 56), '#5aaa4a')
    p.line([(40, 38), (46, 41)], 2, '#0b0818', shade=False); p.line([(56, 38), (50, 41)], 2, '#0b0818', shade=False)
    p.ellipse((42, 46, 54, 52), '#0b0818', shade=False)


def ink_blot(p):
    """THE INK THAT WON'T DRY: a toppled ink bottle, its spill crawling with eyes."""
    p.ellipse((10, 54, 90, 90), '#14102a'); p.circle(24, 50, 10, '#14102a'); p.circle(70, 48, 8, '#14102a')
    for (x, y) in ((30, 66), (56, 70), (72, 60)): p.circle(x, y, 4, '#e8e0ff', shade=False); p.circle(x + 1, y + 1, 2, '#0b0818', shade=False)
    p.poly([(40, 20), (62, 30), (56, 52), (34, 42)], '#5a8aa8'); p.poly([(56, 14), (70, 20), (66, 28), (54, 24)], '#3a2a1e')
    p.spark(20, 20, '#9a8aff')


def masked_courtier(p):
    """THE MASKED COURTIER: an ornate gold and white masquerade mask on a stick, feathers above."""
    for i, c in enumerate(('#ff4a6a', '#9a5af0', '#3ae0ff')): p.line([(40 + i * 8, 30), (30 + i * 12, 4)], 3, c)
    p.poly([(12, 40), (30, 28), (48, 34), (66, 28), (84, 40), (74, 60), (48, 56), (22, 60)], '#f0e8f0')
    p.line([(12, 40), (30, 28), (48, 34), (66, 28), (84, 40)], 3, '#e8b030')
    p.ellipse((26, 38, 42, 48), '#0b0818', shade=False); p.ellipse((54, 38, 70, 48), '#0b0818', shade=False)
    p.line([(70, 58), (86, 92)], 3, '#c8901e')


def paper_tiger(p):
    """THE PAPER TIGER: a folded gold-leaf tiger's head, all facets."""
    p.glow(48, 50, 40, '#ffd060', 60)
    p.poly([(48, 20), (76, 36), (70, 70), (48, 84), (26, 70), (20, 36)], '#e8b030')
    p.poly([(48, 20), (48, 84), (26, 70), (20, 36)], '#c8901e', shade=False)
    p.poly([(24, 34), (18, 12), (38, 26)], '#e8b030'); p.poly([(72, 34), (78, 12), (58, 26)], '#c8901e')
    p.poly([(34, 46), (44, 48), (36, 52)], '#0b0818', shade=False); p.poly([(62, 46), (52, 48), (60, 52)], '#0b0818', shade=False)
    p.poly([(44, 62), (52, 62), (48, 68)], '#8a3a1e', shade=False)
    for s in (-1, 1): p.line([(48 + s * 8, 30), (48 + s * 14, 40)], 2, '#5a3a10', shade=False)


def encore_ghost(p):
    """THE GHOST WHO WANTED AN ENCORE: a ghost at a little grand piano, hands raised."""
    p.poly([(10, 60), (70, 60), (86, 74), (86, 82), (10, 82)], '#1a1424'); p.rect((10, 56, 60, 62), '#e8e0e8')
    for x in range(12, 60, 5): p.rect((x, 56, x + 1, 60), '#1a1424', shade=False)
    p.rect((14, 82, 18, 94), '#1a1424'); p.rect((78, 82, 82, 94), '#1a1424')
    p.ellipse((52, 10, 84, 46), '#e8f0ff'); p.poly([(52, 30), (52, 54), (58, 48), (66, 56), (74, 48), (84, 54), (84, 30)], '#e8f0ff')
    p.circle(62, 24, 2, '#0b0818', shade=False); p.circle(72, 24, 2, '#0b0818', shade=False); p.ellipse((64, 30, 70, 36), '#0b0818', shade=False)
    p.line([(54, 40), (44, 30)], 3, '#e8f0ff'); p.line([(82, 40), (90, 28)], 3, '#e8f0ff')
    for x, y in ((20, 20), (34, 12)): p.ellipse((x, y, x + 6, y + 5), '#ffe08a', shade=False); p.line([(x + 6, y + 2), (x + 6, y - 8)], 1, '#ffe08a', shade=False)


def torn_sonnet(p):
    """THE TORN SONNET: a page of verse torn in two, a quill between the halves."""
    p.poly([(10, 14), (44, 10), (40, 30), (46, 50), (38, 70), (44, 86), (12, 88)], '#f0e6c8')
    p.poly([(54, 12), (86, 16), (84, 90), (52, 86), (60, 70), (52, 50), (58, 30)], '#e8dcb8')
    for y in range(22, 84, 8): p.line([(16, y), (36, y)], 1, '#8a7a5a', shade=False); p.line([(62, y + 2), (80, y + 2)], 1, '#8a7a5a', shade=False)
    p.line([(36, 92), (64, 8)], 2, '#5a3a1e'); p.poly([(64, 8), (72, 2), (60, 30), (56, 26)], '#c8c8e0')


def meadow_bees(p):
    """THE MEADOW SWARM: a big daisy and three cross bees round it."""
    for k in range(10):
        a = k * math.pi / 5; p.ellipse((48 + math.cos(a) * 16 - 7, 60 + math.sin(a) * 16 - 7, 48 + math.cos(a) * 16 + 7, 60 + math.sin(a) * 16 + 7), '#f8f0ff')
    p.circle(48, 60, 9, '#ffc030'); p.line([(48, 76), (48, 96)], 3, '#4a8a3a')
    for (x, y) in ((22, 22), (52, 14), (78, 32)):
        p.ellipse((x - 5, y - 10, x + 3, y - 2), '#e8f8ff', shade=False); p.ellipse((x - 9, y - 4, x + 9, y + 6), '#ffc030')
        p.rect((x - 3, y - 4, x - 1, y + 6), '#1a1424', shade=False); p.rect((x + 3, y - 4, x + 5, y + 6), '#1a1424', shade=False)
        p.line([(x - 7, y - 3), (x - 4, y)], 1, '#1a1424', shade=False)


def cinder_wren(p):
    """THE CINDER WREN: a round little bird carrying a burning ember in its beak."""
    p.glow(70, 50, 18, '#ff8a3a', 100)
    p.ellipse((20, 30, 62, 70), '#8a5a3a'); p.ellipse((24, 44, 50, 66), '#d8b080'); p.poly([(20, 44), (4, 30), (24, 52)], '#6a4228')
    p.poly([(38, 40), (60, 48), (40, 60)], '#6a4228')
    p.circle(50, 38, 3, '#0b0818', shade=False); p.px(49, 37, '#ffffff')
    p.poly([(60, 44), (70, 47), (60, 50)], '#e8b030')
    p.circle(72, 48, 5, '#ff6a1a'); p.circle(72, 47, 2, '#fff0a0', shade=False)
    p.line([(34, 70), (34, 80)], 2, '#5a3a1e'); p.line([(44, 70), (44, 80)], 2, '#5a3a1e')
    for x, y in ((80, 36), (76, 28), (84, 44)): p.px(x, y, '#ffb03a')


def koi_king(p):
    """THE KOI KING: a fat orange and white koi wearing a tiny crown."""
    p.poly([(70, 56), (92, 40), (88, 58), (92, 76)], '#ff7a3a')
    p.ellipse((10, 36, 76, 76), '#f8f0e8')
    for (x, y, r) in ((28, 48, 10), (50, 58, 9), (62, 46, 7)): p.circle(x, y, r, '#ff7a3a')
    p.circle(20, 52, 3, '#0b0818', shade=False); p.px(19, 51, '#ffffff')
    p.line([(12, 60), (4, 66)], 1, '#e8a080', shade=False)
    p.poly([(30, 70), (40, 86), (46, 72)], '#ffb090')
    p.poly([(18, 34), (20, 22), (26, 30), (30, 20), (34, 30), (40, 22), (40, 36)], '#ffd040'); p.px(30, 26, '#ff3a6a')


def tide_mother(p):
    """THE TIDE MOTHER: a curling wave with a calm face in it, a moon above."""
    p.circle(72, 18, 9, '#e8f0e0')
    p.poly([(4, 90), (4, 60), (16, 40), (36, 28), (58, 30), (70, 46), (60, 50), (50, 40), (38, 44), (32, 60), (44, 74), (92, 74), (92, 90)], '#2a7ab8')
    p.poly([(16, 40), (36, 28), (58, 30), (70, 46), (60, 50), (50, 40), (38, 44)], '#8ad8f8')
    p.line([(20, 66), (26, 64)], 2, '#0a2a4a', shade=False); p.line([(32, 70), (38, 68)], 2, '#0a2a4a', shade=False); p.arc((22, 72, 36, 82), 20, 160, 2, '#0a2a4a', shade=False)
    for x in (52, 66, 80): p.circle(x, 76, 3, '#e8f8ff', shade=False)


def sunken_bell(p):
    """THE SUNKEN BELL: a green-bronze chapel bell on the sea floor, bubbles rising."""
    p.glow(48, 50, 40, '#2a6a8a', 70)
    p.poly([(26, 74), (30, 34), (40, 22), (56, 22), (66, 34), (70, 74)], '#5a9a7a'); p.rrect((20, 70, 76, 78), 3, '#4a8a6a')
    p.circle(48, 80, 5, '#3a6a5a')
    for (x, y) in ((40, 36), (58, 50), (34, 56)): p.circle(x, y, 3, '#7ab89a', shade=False)
    p.rect((6, 84, 90, 94), '#c8b080')
    for (x, y, r) in ((70, 14, 4), (76, 4, 3), (64, 4, 2), (22, 20, 3)): p.arc((x - r, y - r, x + r, y + r), 0, 360, 1, '#c8f0ff', shade=False)
    for x in (10, 86): p.line([(x, 92), (x - 4, 60), (x + 2, 40)], 2, '#3a8a4a')


def falls_hermit(p):
    """THE HERMIT BEHIND THE FALLS: a seated figure seen through a curtain of falling water."""
    p.rect((14, 4, 82, 86), '#2a6a9a')
    for x in range(16, 82, 6): p.line([(x, 4), (x, 86)], 1, '#8ad8f8', shade=False)
    p.ellipse((34, 46, 62, 76), '#1a3a4a', shade=False); p.circle(48, 40, 7, '#1a3a4a', shade=False); p.px(46, 40, '#ffe08a'); p.px(50, 40, '#ffe08a')
    p.rect((30, 32, 66, 34), '#1a3a4a', shade=False)
    p.ellipse((4, 80, 92, 96), '#e8f8ff')


def ember_stag(p):
    """THE EMBER STAG: a stag's head with antlers burning like torches."""
    for s in (-1, 1):
        p.line([(48 + s * 8, 34), (48 + s * 26, 14), (48 + s * 34, 2)], 3, '#6a4a2a'); p.line([(48 + s * 20, 20), (48 + s * 16, 4)], 3, '#6a4a2a'); p.line([(48 + s * 28, 12), (48 + s * 40, 14)], 3, '#6a4a2a')
        for (x, y) in ((48 + s * 34, 0), (48 + s * 16, 2), (48 + s * 40, 12)): p.poly([(x - 4, y + 6), (x, y - 6), (x + 4, y + 6)], '#ff7a1a'); p.px(x, y + 2, '#fff0a0')
    p.poly([(36, 30), (60, 30), (58, 60), (52, 80), (44, 80), (38, 60)], '#a8683a')
    p.poly([(36, 32), (26, 26), (32, 40)], '#a8683a'); p.poly([(60, 32), (70, 26), (64, 40)], '#a8683a')
    p.ellipse((44, 72, 52, 80), '#3a1a10'); p.circle(42, 44, 2, '#ff6a1a', shade=False); p.circle(54, 44, 2, '#ff6a1a', shade=False)


def world_root(p):
    """THE ROOT AT THE WORLD'S BOTTOM: knotted roots round one great glowing eye."""
    p.glow(48, 50, 20, '#9aff7a', 100)
    for (pts) in (((4, 20), (30, 34), (40, 50)), ((92, 14), (66, 32), (58, 48)), ((10, 90), (30, 70), (42, 58)), ((90, 88), (70, 70), (56, 58)), ((48, 0), (46, 24), (48, 36))):
        p.line(list(pts), 7, '#5a3a22')
    p.ellipse((30, 38, 66, 62), '#3a2a1a'); p.ellipse((34, 42, 62, 58), '#e8f0c0'); p.circle(48, 50, 6, '#5aca3a'); p.circle(48, 50, 2, '#0b0818', shade=False)


def first_polygon(p):
    """THE FIRST POLYGON: one big flat-shaded triangle, floating over its own shadow."""
    p.ellipse((22, 80, 74, 90), '#2a2a22', shade=False)
    p.poly([(48, 8), (84, 70), (12, 70)], '#7aff9a'); p.poly([(48, 8), (84, 70), (48, 70)], '#3aaa5a', shade=False)
    p.poly([(48, 8), (48, 70), (12, 70)], '#9affb8', shade=False)


def brass_sparrow(p):
    """THE BRASS SPARROW: a clockwork bird with a wind-up key in its back."""
    p.ellipse((18, 30, 66, 70), '#c8922c'); p.circle(64, 34, 12, '#d8a23c'); p.poly([(74, 32), (88, 36), (74, 40)], '#8a6a2a')
    p.circle(66, 32, 3, '#3ae0ff', shade=False)
    p.poly([(20, 40), (2, 30), (12, 50)], '#a8761e')
    p.poly([(32, 42), (52, 48), (34, 60)], '#a8761e')
    for k in range(6): a = k * math.pi / 3; p.circle(40 + math.cos(a) * 4, 50 + math.sin(a) * 4, 2, '#8a6a2a', shade=False)
    p.line([(36, 30), (30, 18)], 3, '#8a8a9a'); p.ellipse((20, 6, 40, 20), '#a8a8b8'); p.ellipse((26, 10, 34, 16), '#2a2a3a', shade=False)
    p.line([(34, 70), (34, 82)], 2, '#8a6a2a'); p.line([(46, 70), (46, 82)], 2, '#8a6a2a')


def brick_builder(p):
    """THE BRICK BUILDER: a little tower of stacking blocks with round studs on top."""
    blocks = [((12, 70, 50, 90), '#e83a3a'), ((46, 70, 84, 90), '#3a7ae8'), ((28, 50, 66, 70), '#ffd030'), ((38, 30, 58, 50), '#3ac85a')]
    for box, c in blocks:
        p.rect(box, c)
        for x in range(box[0] + 5, box[2] - 4, 9): p.rect((x, box[1] - 4, x + 5, box[1]), c)
    p.spark(80, 30, '#ffffff')


def dial_tone(p):
    """THE DIAL TONE: an old desk modem with its lights blinking and the noise coming out."""
    p.rrect((12, 50, 84, 78), 4, '#d8d0b8'); p.rect((12, 72, 84, 78), '#a8a088')
    for i, c in enumerate(('#3aff6a', '#3aff6a', '#ffb03a', '#ff3a3a')): p.rect((22 + i * 10, 58, 26 + i * 10, 62), c, shade=False)
    for k in range(4): p.arc((44 - k * 8, 20 - k * 6, 52 + k * 8, 50 + k * 4), 220, 320, 2, '#9ad8ff', shade=False)
    p.line([(70, 50), (76, 30)], 2, '#5a5a6a')


def save_file(p):
    """THE CORRUPTED SAVE: a game cartridge breaking up into glitched stripes."""
    p.poly([(20, 10), (76, 10), (76, 84), (66, 90), (20, 90)], '#4a4a5a'); p.rect((28, 20, 68, 56), '#d8d0e8')
    p.rect((32, 26, 64, 50), '#9a5af0', shade=False); p.poly([(40, 42), (48, 30), (56, 42)], '#ffe08a', shade=False)
    for x in range(28, 70, 8): p.rect((x, 78, x + 4, 90), '#c8a030', shade=False)
    for (y, dx, c) in ((34, 10, '#ff3a6a'), (46, -8, '#3ae0ff'), (62, 12, '#3aff6a')):
        p.rect((20 + dx, y, 76 + dx, y + 3), c, shade=False)


def cursor(p):
    """THE BLINKING CURSOR: a big text cursor and an arrow pointer, waiting."""
    p.rect((14, 20, 82, 76), '#0a1a12', shade=False); p.rect((20, 30, 34, 36), '#3aff6a', shade=False); p.rect((38, 30, 44, 36), '#3aff6a', shade=False)
    p.rect((20, 44, 30, 62), '#3aff6a', shade=False)
    p.poly([(52, 40), (52, 80), (62, 70), (70, 86), (76, 82), (68, 68), (80, 66)], '#f8f8f8')


def screensaver(p):
    """THE LAST SCREENSAVER: a dusty monitor showing a starfield rushing out of the middle."""
    p.rrect((8, 10, 88, 74), 6, '#c8c0a8'); p.rect((16, 18, 80, 64), '#05040e', shade=False)
    for k in range(18):
        a = k * 2.4; r0, r1 = 4 + (k * 7) % 12, 14 + (k * 11) % 18
        p.line([(48 + math.cos(a) * r0, 41 + math.sin(a) * r0 * 0.7), (48 + math.cos(a) * r1, 41 + math.sin(a) * r1 * 0.7)], 1, '#ffffff' if k % 3 else '#7aff9a', shade=False)
    p.rect((38, 74, 58, 82), '#a8a088'); p.rect((26, 82, 70, 88), '#b8b098')


def orrery(p):
    """THE BROKEN ORRERY: brass rings round a sun, little planets on their arms."""
    p.glow(48, 48, 14, '#ffd060', 110)
    for r, a in ((40, 20), (30, 0), (20, 40)): p.arc((48 - r, 48 - r * 0.55, 48 + r, 48 + r * 0.55), 0, 360, 2, '#c8922c')
    p.circle(48, 48, 8, '#ffc030')
    for (x, y, r, c) in ((86, 46, 5, '#5ab8ff'), (20, 56, 4, '#ff6a4a'), (60, 37, 3, '#c8c0e0'), (34, 40, 3, '#5ad88a')): p.circle(x, y, r, c)
    p.line([(48, 56), (48, 84)], 3, '#8a6a2a'); p.rect((36, 84, 60, 90), '#6a4a1e')


def fallen_crown(p):
    """THE STAR-EATER'S CROWN: a broken jagged crown set with a violet gem, crackling."""
    p.glow(48, 50, 36, '#9a5af0', 90)
    p.poly([(14, 74), (14, 40), (26, 54), (34, 26), (44, 50), (54, 18), (62, 46), (70, 30), (82, 52), (82, 74)], '#3a2a14')
    p.rect((14, 64, 82, 76), '#5a4220')
    p.poly([(48, 46), (58, 56), (48, 70), (38, 56)], '#b48aff'); p.px(46, 52, '#ffffff'); p.px(47, 51, '#ffffff')
    p.line([(66, 40), (72, 56), (66, 76)], 1, '#0b0818', shade=False)
    for x, y in ((20, 20), (84, 26), (76, 84)): p.spark(x, y, '#d8b4ff')


def olympian(p):
    """THE LAST OLYMPIAN: a gold-crested helmet over a laurel wreath and a spear."""
    p.line([(84, 4), (40, 92)], 3, '#8a6a3a'); p.poly([(84, 4), (90, 14), (80, 12)], '#d8d8e8')
    p.ellipse((22, 26, 70, 74), '#d8a838'); p.rect((32, 46, 60, 52), '#1a1424', shade=False); p.rect((44, 52, 48, 70), '#1a1424', shade=False)
    p.poly([(26, 30), (40, 4), (66, 4), (70, 30), (58, 22), (46, 26)], '#c83a3a')
    for s in (-1, 1):
        for k in range(5): p.ellipse((46 + s * (24 + k * 2) - 4, 78 - k * 9 - 3, 46 + s * (24 + k * 2) + 4, 78 - k * 9 + 3), '#5aaa4a')


def twin_moons(p):
    """THE TWIN MOONS: a white moon and its red reflection, back to back."""
    p.glow(30, 30, 24, '#ffffff', 50); p.glow(66, 66, 24, '#ff3a4a', 60)
    p.circle(30, 30, 20, '#e8f0e0'); p.circle(24, 24, 4, '#c8d0c0', shade=False); p.circle(36, 38, 3, '#c8d0c0', shade=False)
    p.circle(66, 66, 20, '#c83a3a'); p.circle(72, 72, 4, '#8a1a2a', shade=False); p.circle(60, 58, 3, '#8a1a2a', shade=False)
    for k in range(6): p.px(48 + k * 2 - 6, 48 - k * 2 + 6, '#ffffff')


def eclipse_choir(p):
    """THE ECLIPSE CHOIR: a black sun in a burning ring, notes drifting out of it."""
    p.glow(48, 44, 38, '#ffe08a', 90)
    p.circle(48, 44, 28, '#ffd060'); p.circle(48, 44, 24, '#0b0818', shade=False)
    for (x, y) in ((14, 76), (40, 84), (70, 78), (86, 20)):
        p.ellipse((x, y, x + 7, y + 5), '#d8b4ff'); p.line([(x + 7, y + 2), (x + 7, y - 10)], 1, '#d8b4ff', shade=False)


def shooting_star(p):
    """THE STAR THAT FELL FIRST: a star blazing down with a long trail."""
    for k in range(5): p.line([(84 - k * 3, 6 + k * 2), (40, 50)], 3 - (k > 2), ['#9a5af0', '#b48aff', '#d8b4ff', '#ffffff', '#ffe08a'][k], shade=False)
    pts = [(36 + math.cos(-math.pi / 2 + i * math.pi / 5) * (16 if i % 2 == 0 else 7), 58 + math.sin(-math.pi / 2 + i * math.pi / 5) * (16 if i % 2 == 0 else 7)) for i in range(10)]
    p.glow(36, 58, 22, '#ffe08a', 100); p.poly(pts, '#fff0a0')
    p.spark(14, 84); p.spark(70, 80, '#ffe08a')


def hollow_self(p):
    """YOUR OWN HOLLOW: a dark figure in a cracked mirror, two purple eyes."""
    p.rrect((16, 4, 80, 92), 30, '#a8a0c0'); p.rrect((21, 9, 75, 87), 26, '#1a1430', shade=False)
    p.ellipse((36, 22, 60, 46), '#05040a', shade=False); p.poly([(28, 86), (34, 50), (48, 44), (62, 50), (68, 86)], '#05040a', shade=False)
    p.rect((41, 32, 45, 35), '#b48aff', shade=False); p.rect((51, 32, 55, 35), '#b48aff', shade=False)
    p.line([(66, 14), (56, 40), (64, 58), (52, 84)], 1, '#e8e0ff', shade=False)


ART = [sanctum_bell, pew_mouse, lantern_acolyte, broken_pane, fountain_wish, bridge_lantern, moth_choir, drowned_ferryman,
       gentleman_below, willow_whisper, grave_gardener, crow_court, arcade_ghost, last_coin, popup_swarm, static_hound,
       level_zero, rooftop_runner, bass_drop, vapor_angel, first_page, archive_cat, gerald, ink_blot, masked_courtier,
       paper_tiger, encore_ghost, torn_sonnet, meadow_bees, cinder_wren, koi_king, tide_mother, sunken_bell, falls_hermit,
       ember_stag, world_root, first_polygon, brass_sparrow, brick_builder, dial_tone, save_file, cursor, screensaver,
       orrery, fallen_crown, olympian, twin_moons, eclipse_choir, shooting_star, hollow_self]


# ------------------------------------------------------------------ the ten SECRET spirits (tier 5, MYTHIC): more
# parts, more light, and a gold dither halo behind each (`mythic`)
FONT3 = {   # a 3x5 pixel font for the few words the pictures spell
    'G': ['111', '100', '101', '101', '111'], 'A': ['010', '101', '111', '101', '101'], 'M': ['101', '111', '111', '101', '101'],
    'E': ['111', '100', '110', '100', '111'], 'O': ['111', '101', '101', '101', '111'], 'V': ['101', '101', '101', '101', '010'],
    'R': ['110', '101', '110', '101', '101'], '1': ['010', '110', '010', '010', '111'], '3': ['111', '001', '011', '001', '111'],
}


def word(p, x, y, text, col, k=1):
    """Spells `text` in the 3x5 pixel font at (x, y), each dot k px."""
    for ch in text:
        for r, row in enumerate(FONT3.get(ch, ['000'] * 5)):
            for c, b in enumerate(row):
                if b == '1':
                    for dy in range(k):
                        for dx in range(k): p.px(x + c * k + dx, y + r * k + dy, col)
        x += 4 * k


def mythic(p, x=48, y=48, r=46, col='#ffd23f'):
    """The MYTHIC halo: a gold dither glow with a ring of light behind the subject."""
    p.glow(x, y, r, col, 120)
    yy, xx = np.mgrid[0:S, 0:S]; d = np.hypot(xx - x, yy - y)
    ring = (np.abs(d - r * 0.86) < 1.2) & (((xx + yy) % 3) != 0)
    p.back[ring] = (*rgb('#fff0a0'), 255)


def star_pts(cx, cy, n, r1, r2, rot=-math.pi / 2):
    """The points of an n-pointed star."""
    return [(cx + math.cos(rot + i * math.pi / n) * (r1 if i % 2 == 0 else r2), cy + math.sin(rot + i * math.pi / n) * (r1 if i % 2 == 0 else r2)) for i in range(n * 2)]


def whole_star(p):
    """THE WHOLE STAR: the purple star made whole - a radiant eight-pointed star with a sleeping face, rays all round,
    and one small dark hole where its heart should be."""
    mythic(p, col='#b48aff')
    for i in range(16):
        a = i * math.pi / 8; L = 46 if i % 2 == 0 else 36
        p.line([(48 + math.cos(a) * 30, 48 + math.sin(a) * 30), (48 + math.cos(a) * L, 48 + math.sin(a) * L)], 2, '#e8d8ff', shade=False)
    p.poly(star_pts(48, 48, 8, 40, 20), '#9a5af0')
    p.poly(star_pts(48, 48, 8, 32, 17, -math.pi / 2 + math.pi / 8), '#c8a8ff')
    p.circle(48, 48, 17, '#e8d8ff')
    p.arc((36, 40, 46, 48), 20, 160, 2, '#4a2a8a', shade=False); p.arc((50, 40, 60, 48), 20, 160, 2, '#4a2a8a', shade=False)   # closed eyes
    p.arc((44, 50, 52, 58), 20, 160, 1, '#4a2a8a', shade=False)
    p.circle(48, 62, 4, '#1a0a30', shade=False); p.px(48, 62, '#ff9ad8')                                       # the hole where the heart was
    for (x, y) in ((10, 12), (86, 14), (84, 84), (12, 82)): p.spark(x, y, '#ffffff', 3)


def thirteenth_hour(p):
    """THE THIRTEENTH HOUR: a cracked clock face with thirteen marks, both hands on the thirteenth, a bell on top,
    and two eyes opening in the dark of the dial."""
    mythic(p, col='#7ad8e0')
    p.rect((44, 2, 52, 8), '#5a4a2a'); p.poly([(36, 18), (40, 6), (56, 6), (60, 18)], '#c8922c'); p.circle(48, 19, 3, '#8a6a2a')
    p.circle(48, 54, 38, '#3a3020'); p.circle(48, 54, 35, '#c8b080'); p.circle(48, 54, 31, '#141820', shade=False)
    for i in range(13):
        a = -math.pi / 2 + i * 2 * math.pi / 13; big = i == 0
        p.line([(48 + math.cos(a) * (24 if big else 26), 54 + math.sin(a) * (24 if big else 26)), (48 + math.cos(a) * 30, 54 + math.sin(a) * 30)], 3 if big else 2, '#e8f0e0' if big else '#a8b0a0', shade=False)
    word(p, 43, 30, '13', '#ff6a6a')
    p.line([(48, 54), (48, 32)], 3, '#e8e0c8', shade=False); p.line([(48, 54), (46, 38)], 2, '#e8e0c8', shade=False); p.circle(48, 54, 3, '#c8922c')
    for x in (34, 62): p.ellipse((x - 5, 62, x + 5, 70), '#9affe0', shade=False); p.rect((x - 1, 63, x + 1, 69), '#05080a', shade=False)
    p.line([(70, 30), (62, 46), (68, 58), (60, 74)], 1, '#e8f8ff', shade=False)
    for (x, y) in ((12, 20), (84, 86)): p.spark(x, y, '#7ad8e0', 3)


def other_moon(p):
    """THE OTHER HALF OF THE MOON: the bitten-off half, sunk in the sea - a cold blue crescent with a sleeping face,
    frost on it, kelp round it, bubbles rising."""
    mythic(p, col='#5ab8ff')
    p.rect((4, 70, 92, 94), '#0a2a4a'); p.rect((4, 70, 92, 72), '#3a7ab8', shade=False)
    m = p.mask(lambda d: d.ellipse((18, 14, 78, 74), fill=255)); cut = p.mask(lambda d: d.ellipse((36, 6, 92, 66), fill=255))
    p.part(m & ~cut, '#c8e8ff', lit=1.25)
    p.arc((24, 38, 34, 46), 200, 340, 1, '#3a6a8a', shade=False); p.arc((26, 54, 36, 62), 200, 340, 1, '#3a6a8a', shade=False)
    for (x, y) in ((28, 26), (22, 50), (30, 64)): p.px(x, y, '#ffffff'); p.px(x + 1, y, '#ffffff')
    for x in (10, 86, 74): p.line([(x, 94), (x - 4, 76), (x + 3, 62), (x - 2, 50)], 3, '#2a8a5a')
    for (x, y, r) in ((60, 40, 3), (66, 28, 2), (58, 18, 3), (70, 10, 2)): p.arc((x - r, y - r, x + r, y + r), 0, 360, 1, '#e8f8ff', shade=False)
    p.spark(84, 20, '#c8e8ff', 3)


def game_over(p):
    """GAME OVER: a dead arcade screen with GAME OVER burning on it and three names on the board under it."""
    mythic(p, col='#ff4ad8')
    p.rrect((8, 10, 88, 86), 4, '#2a1a4a'); p.rect((14, 16, 82, 70), '#05040e', shade=False)
    for y in range(16, 70, 3): p.line([(14, y), (82, y)], 1, '#0e0a1e', shade=False)
    word(p, 20, 22, 'GAME', '#ff4ad8', 2); word(p, 20, 36, 'OVER', '#ff4ad8', 2)
    for i, c in enumerate(('#3ae0ff', '#ffd060', '#7aff9a')):
        y = 52 + i * 5; word(p, 22, y, '1' if i == 0 else '3' if i == 2 else 'A', c); p.line([(34, y + 2), (72, y + 2)], 1, c, shade=False)
    p.rect((20, 74, 76, 82), '#4a2a7a'); p.circle(34, 78, 3, '#ff3a3a', shade=False); p.circle(46, 78, 3, '#3ae0ff', shade=False); p.line([(60, 78), (64, 72)], 2, '#c8c8d8'); p.circle(64, 72, 2, '#ff3a3a')
    for (x, y) in ((6, 6), (90, 40)): p.spark(x, y, '#ff4ad8', 3)


def last_page(p):
    """THE LAST PAGE: an open book with one page lifting off it, burning gold, an eye drawn on it, ink dripping."""
    mythic(p, col='#ffe0a0')
    p.poly([(4, 70), (48, 78), (92, 70), (92, 84), (48, 92), (4, 84)], '#5a2a14')
    p.poly([(8, 70), (48, 76), (48, 86), (8, 80)], '#e8dcb8'); p.poly([(48, 76), (88, 70), (88, 80), (48, 86)], '#d8ccA8'.lower())
    p.poly([(30, 8), (72, 14), (66, 70), (24, 62)], '#fff4d8')
    p.ellipse((36, 28, 62, 46), '#3a2a1e', shade=False); p.ellipse((40, 30, 58, 44), '#fff4d8', shade=False); p.circle(49, 37, 5, '#3a2a1e', shade=False); p.px(48, 35, '#ffffff')
    for y in (52, 56): p.line([(32, y), (62, y + 1)], 1, '#a8987a', shade=False)
    p.line([(56, 62), (57, 70), (55, 78)], 2, '#1a1424'); p.circle(55, 80, 2, '#1a1424')
    for (x, y) in ((22, 10), (78, 20), (74, 60), (20, 48)): p.spark(x, y, '#ffe08a', 2)


def first_fire(p):
    """THE FIRST FIRE: the flame everything else in the Wilds was lit from - layered tongues of fire with a face."""
    mythic(p, col='#ff8a3a')
    p.poly([(14, 90), (18, 56), (28, 40), (26, 20), (40, 34), (46, 4), (56, 30), (68, 14), (70, 40), (82, 56), (82, 90)], '#c83a1a')
    p.poly([(22, 90), (26, 62), (36, 48), (36, 32), (46, 44), (50, 20), (58, 44), (66, 34), (70, 60), (74, 90)], '#ff7a1a')
    p.poly([(30, 90), (34, 68), (42, 58), (46, 44), (54, 58), (60, 52), (64, 70), (66, 90)], '#ffc030')
    p.poly([(38, 90), (42, 74), (48, 64), (54, 74), (58, 90)], '#fff0a0')
    p.ellipse((38, 60, 45, 68), '#3a0a04', shade=False); p.ellipse((51, 60, 58, 68), '#3a0a04', shade=False)
    p.px(41, 63, '#fff0a0'); p.px(54, 63, '#fff0a0')
    p.poly([(39, 72), (57, 72), (54, 80), (51, 76), (48, 81), (45, 76), (42, 80)], '#3a0a04', shade=False)   # a jagged, hungry mouth
    p.line([(36, 58), (44, 61)], 2, '#3a0a04', shade=False); p.line([(60, 58), (52, 61)], 2, '#3a0a04', shade=False)   # angry brows
    for (x, y) in ((12, 30), (84, 26), (20, 8), (76, 6), (88, 50)): p.px(x, y, '#ffd060'); p.px(x, y - 1, '#ff8a3a')


def world_seed(p):
    """THE SEED BEFORE THE TREE: a glowing seed in a knot of roots, one green shoot uncurling out of it."""
    mythic(p, col='#9aff7a')
    for pts in (((4, 88), (24, 74), (36, 70)), ((92, 86), (72, 76), (60, 70)), ((10, 60), (26, 66), (38, 66)), ((88, 58), (70, 64), (58, 66))):
        p.line(list(pts), 5, '#5a3a22')
    p.ellipse((32, 50, 64, 82), '#8a5a2a'); p.ellipse((36, 54, 60, 78), '#c8904a')
    p.line([(48, 54), (48, 78)], 1, '#6a4020', shade=False)
    p.line([(48, 54), (46, 40), (52, 28), (46, 18)], 3, '#5ac83a')
    p.ellipse((48, 14, 66, 24), '#7ae85a'); p.ellipse((30, 26, 46, 34), '#7ae85a')
    for (x, y) in ((24, 40), (72, 36), (80, 16), (16, 18)): p.spark(x, y, '#d8ffb0', 2)


def kill_screen(p):
    """THE KILL SCREEN: a screen split down the middle - a neat little maze on the left, broken garbage on the right."""
    mythic(p, col='#7aff9a')
    p.rrect((6, 8, 90, 84), 4, '#c8c0a8'); p.rect((12, 14, 84, 72), '#05040e', shade=False)
    for (x0, y0, x1, y1) in ((16, 18, 44, 18), (16, 18, 16, 68), (16, 68, 44, 68), (24, 26, 40, 26), (24, 26, 24, 44), (32, 34, 44, 34), (24, 52, 40, 52), (32, 44, 32, 60)):
        p.line([(x0, y0), (x1, y1)], 2, '#3a6aff', shade=False)
    for (x, y) in ((20, 30), (28, 40), (36, 48), (20, 60), (40, 62)): p.px(x, y, '#ffe0a0')
    rng = np.random.default_rng(256)
    for _ in range(140):
        x, y = int(rng.integers(46, 82)), int(rng.integers(16, 70)); c = ['#ff3a6a', '#3ae0ff', '#ffd060', '#7aff9a', '#ffffff', '#9a5af0'][int(rng.integers(0, 6))]
        w = int(rng.integers(1, 5)); p.rect((x, y, min(82, x + w), y + 1), c, shade=False)
    p.line([(46, 14), (46, 72)], 1, '#ffffff', shade=False)
    p.rect((36, 84, 60, 90), '#a8a088')
    p.spark(90, 4, '#7aff9a', 3)


def empty_throne(p):
    """THE EMPTY THRONE: a tall black throne with nobody on it - only a single blade of light floating where a hand
    would be, and a broken crown hanging over the seat."""
    mythic(p, col='#c8c0e8')
    p.poly([(26, 92), (26, 28), (34, 8), (48, 2), (62, 8), (70, 28), (70, 92)], '#1a1424')
    p.poly([(32, 92), (32, 32), (48, 16), (64, 32), (64, 92)], '#2a2034')
    p.rect((18, 60, 78, 70), '#241c30'); p.rect((22, 70, 74, 92), '#1a1424')
    p.line([(30, 86), (68, 30)], 3, '#ffffff', shade=False); p.line([(29, 87), (67, 31)], 1, '#c8e8ff', shade=False)
    p.poly([(36, 46), (40, 36), (44, 44), (48, 32), (52, 44), (56, 36), (60, 46)], '#e8b030'); p.rect((36, 46, 60, 50), '#c8901e'); p.px(48, 47, '#ff3a6a')
    for (x, y) in ((12, 14), (84, 12), (86, 80)): p.spark(x, y, '#ffffff', 3)


def first_star(p):
    """THE FIRST STAR: an ancient pale star in a ring of old light, two wish-ribbons trailing off it."""
    mythic(p, col='#8ad8ff')
    p.line([(48, 52), (20, 70), (30, 80), (8, 92)], 3, '#ff8ad8'); p.line([(48, 52), (74, 74), (64, 84), (88, 92)], 3, '#ffd060')
    p.arc((10, 14, 86, 90), 0, 360, 2, '#c8e8ff', shade=False)
    p.poly(star_pts(48, 50, 5, 34, 14), '#e8f4ff', lit=1.1)
    p.poly(star_pts(48, 50, 5, 22, 9), '#ffffff', shade=False)
    p.circle(48, 50, 5, '#8ad8ff')
    for (x, y) in ((14, 20), (82, 18), (86, 60), (10, 56)): p.spark(x, y, '#e8f8ff', 2)


ART += [whole_star, thirteenth_hour, other_moon, game_over, last_page, first_fire, world_seed, kill_screen, empty_throne, first_star]


# ------------------------------------------------------------------ the wardens' lands: HAPPY HILLS, THE BLANK CANVAS,
# THE BRASS FOUNDRY (five each, the road up to HOPPLE / SMUDGE / THE COLOSSUS)
def hh_welcome(p):
    """WELCOME TO HAPPY HILLS: the park's gate sign on two posts, a cartoon rabbit waving, its smile run in the rain."""
    p.rect((16, 40, 22, 92), '#6a4a2a'); p.rect((74, 40, 80, 92), '#6a4a2a')
    p.rrect((8, 14, 88, 52), 6, '#f0e0a8'); p.rrect((12, 18, 84, 48), 4, '#ff9ad8', lit=1.2)
    p.ellipse((36, 20, 60, 46), '#f8f0f0'); p.ellipse((38, 6, 46, 28), '#f8f0f0'); p.ellipse((50, 6, 58, 28), '#f8f0f0')
    p.ellipse((40, 10, 44, 24), '#ffb0c8', shade=False); p.ellipse((52, 10, 56, 24), '#ffb0c8', shade=False)
    p.circle(43, 31, 2, '#0b0818', shade=False); p.circle(53, 31, 2, '#0b0818', shade=False)
    p.arc((36, 28, 60, 44), 10, 170, 2, '#c83a4a', shade=False)                                    # the smile, run all the way round
    for x in (37, 59): p.line([(x, 38), (x + (1 if x < 48 else -1), 50)], 1, '#c83a4a', shade=False)
    p.line([(60, 34), (72, 24)], 3, '#f8f0f0'); p.circle(73, 23, 3, '#f8f0f0')
    for x in range(10, 90, 9): p.px(x, 54 + (x % 3), '#8ab8e8'); p.px(x + 3, 60 + (x % 4), '#8ab8e8')        # rain


def hh_balloon(p):
    """THE LAST BALLOON: one red balloon on a long string tied to nothing, a little shine on it."""
    p.glow(48, 34, 30, '#ff6a6a', 60)
    p.line([(48, 60), (44, 72), (50, 82), (46, 94)], 1, '#e8e0f0', shade=False)
    p.ellipse((28, 6, 68, 56), '#e83a4a', lit=1.3); p.poly([(44, 56), (52, 56), (48, 62)], '#b82a3a')
    p.ellipse((36, 14, 44, 26), '#ffb0b0', shade=False)


def hh_tape(p):
    """THE TAPE MARKED DO NOT WATCH: a black video cassette with a hand-written label, its window full of snow."""
    p.rrect((8, 22, 88, 74), 4, '#1a1a22'); p.rect((18, 28, 78, 44), '#f0e8d0')
    for x in (22, 28, 34, 46, 52, 64, 70): p.line([(x, 34), (x + 3, 38)], 1, '#3a2a8a', shade=False)          # scrawled writing
    p.line([(22, 40), (74, 40)], 1, '#c83a4a', shade=False)
    p.rect((26, 50, 70, 66), '#05040a', shade=False)
    rng = np.random.default_rng(13)
    for _ in range(120):
        x, y = int(rng.integers(27, 70)), int(rng.integers(51, 66)); v = int(rng.integers(90, 250)); p.px(x, y, '#%02x%02x%02x' % (v, v, v))
    p.circle(36, 58, 5, '#3a3a44'); p.circle(60, 58, 5, '#3a3a44')
    p.px(48, 57, '#ffffff'); p.px(47, 58, '#ffffff'); p.px(49, 58, '#ffffff')                               # something waving in the snow


def hh_poster(p):
    """THE MISSING POSTER: a faded poster taped to a lamp post, a blank face in the photo, its tabs torn off."""
    p.rect((70, 0, 78, 96), '#3a3a44')
    p.poly([(14, 10), (66, 8), (68, 80), (12, 82)], '#e8e4d8')
    p.rect((20, 14, 60, 20), '#1a1a22', shade=False)
    p.rect((24, 26, 56, 56), '#a8a4a0', shade=False); p.ellipse((32, 30, 48, 48), '#d8d4d0', shade=False); p.rect((30, 46, 50, 56), '#d8d4d0', shade=False)
    for y in (60, 64): p.line([(22, y), (58, y)], 1, '#5a5a62', shade=False)
    for x in range(16, 66, 8): p.line([(x, 70), (x + 1, 80)], 1, '#8a8a92', shade=False)
    p.poly([(14, 70), (66, 70), (60, 76), (54, 72), (46, 77), (38, 72), (30, 76), (22, 72)], '#d8d4c8')          # the torn tabs
    p.rect((10, 8, 18, 12), '#c8c0a0'); p.rect((62, 6, 70, 10), '#c8c0a0')


def hh_mascot(p):
    """THE EMPTY MASCOT: the spare rabbit suit standing on its own, its eye holes black, its zip hanging open."""
    p.ellipse((30, 2, 42, 34), '#d8d0d8'); p.ellipse((54, 2, 66, 34), '#d8d0d8'); p.ellipse((33, 6, 39, 30), '#ffb0c8', shade=False)
    p.ellipse((26, 18, 70, 58), '#e8e0e8')
    p.ellipse((34, 32, 44, 42), '#05040a', shade=False); p.ellipse((52, 32, 62, 42), '#05040a', shade=False)
    p.circle(48, 46, 3, '#ff8aa8'); p.rect((44, 50, 52, 54), '#f8f8f8', shade=False)
    p.rrect((22, 54, 74, 94), 10, '#d8d0d8'); p.ellipse((34, 62, 62, 88), '#f8f0f8', shade=False)
    p.line([(48, 56), (48, 90)], 1, '#3a3a44', shade=False); p.rect((46, 90, 50, 94), '#a8a8b8', shade=False)
    p.line([(22, 62), (10, 82)], 6, '#d8d0d8'); p.line([(74, 62), (86, 82)], 6, '#d8d0d8')


def bc_sketch(p):
    """THE FIRST SKETCH: a few loose pencil lines of a figure on cream paper, the pencil still on it."""
    p.rect((10, 8, 86, 88), '#f0ead8'); p.rect((10, 84, 86, 88), '#d8d0b8', shade=False)
    for pts in (((42, 22), (48, 18), (54, 22), (52, 30), (44, 30), (42, 22)), ((48, 30), (48, 58)), ((48, 38), (34, 48)), ((48, 38), (62, 44)), ((48, 58), (38, 76)), ((48, 58), (58, 76))):
        p.line(list(pts), 1, '#5a5a62', shade=False)
    for k in range(5): p.line([(20 + k * 3, 70 - k * 2), (28 + k * 3, 66 - k * 2)], 1, '#a8a8b0', shade=False)
    p.line([(60, 70), (84, 40)], 4, '#ffd060'); p.poly([(58, 72), (60, 66), (64, 70)], '#e8c8a0'); p.rect((82, 38, 86, 42), '#ff8a8a')


def bc_palette(p):
    """THE LIVING PALETTE: a wooden palette with three blobs of paint getting up and running off it."""
    p.ellipse((6, 40, 90, 88), '#c8904a'); p.circle(24, 68, 6, '#0b0818', shade=False)
    for (x, y, c) in ((52, 56, '#5ad86a'), (70, 66, '#ff8ad8'), (50, 76, '#ff9a3a')):
        p.ellipse((x - 9, y - 7, x + 9, y + 7), c)
    for (x, y, c, dx) in ((30, 22, '#5ad86a', -1), (58, 16, '#ff8ad8', 0), (80, 28, '#ff9a3a', 1)):
        p.ellipse((x - 8, y - 9, x + 8, y + 9), c); p.px(x - 3, y - 2, '#0b0818'); p.px(x + 2, y - 2, '#0b0818')
        p.line([(x - 3, y + 8), (x - 6 + dx * 2, y + 14)], 2, c); p.line([(x + 3, y + 8), (x + 6 + dx * 2, y + 14)], 2, c)


def bc_spill(p):
    """THE SPILLED WATER JAR: a tipped glass jar of murky brush water pouring out, a brush in it."""
    p.ellipse((4, 70, 92, 92), '#6a6a78'); p.ellipse((10, 74, 70, 88), '#8a8898', shade=False)
    p.poly([(44, 40), (86, 54), (80, 76), (38, 62)], '#c8e0e8'); p.poly([(50, 50), (82, 60), (78, 74), (44, 62)], '#7a7a8a', shade=False)
    p.ellipse((34, 36, 48, 66), '#a8c0c8')
    p.line([(62, 50), (90, 10)], 3, '#8a5a2a'); p.poly([(88, 8), (94, 2), (92, 12)], '#3a2a1e')
    for (x, y, c) in ((20, 80, '#ff6a8a'), (30, 84, '#5ab8ff'), (14, 84, '#ffd060')): p.circle(x, y, 2, c, shade=False)


def bc_frame(p):
    """THE EMPTY FRAME: a heavy carved gilt frame round nothing, a few smears of paint where something climbed out."""
    p.rect((6, 6, 90, 90), '#c8901e'); p.rect((14, 14, 82, 82), '#8a6018')
    for (x, y) in ((6, 6), (82, 6), (6, 82), (82, 82)): p.circle(x + 4, y + 4, 6, '#e8b030')
    p.rect((20, 20, 76, 76), '#0b0a14', shade=False)
    p.line([(76, 40), (86, 44), (92, 52)], 3, '#ff6a8a'); p.line([(76, 60), (88, 64)], 2, '#5ab8ff'); p.circle(92, 54, 3, '#ff6a8a')
    for (x, y) in ((40, 40), (52, 56)): p.spark(x, y, '#ffe08a', 2)


def bc_masterpiece(p):
    """THE UNFINISHED MASTERPIECE: a portrait on an easel, the gentleman's face half painted, half bare pencil."""
    p.line([(20, 94), (36, 10)], 3, '#8a5a2a'); p.line([(76, 94), (60, 10)], 3, '#8a5a2a'); p.line([(48, 94), (48, 70)], 3, '#8a5a2a')
    p.rect((18, 14, 78, 72), '#f0ead8'); p.rect((14, 70, 82, 74), '#6a4a2a')
    p.rect((26, 18, 48, 30), '#2a2a3a'); p.rect((22, 28, 52, 32), '#2a2a3a'); p.ellipse((28, 30, 48, 54), '#e8c0a0'); p.circle(36, 40, 2, '#2a3a8a', shade=False)
    p.rect((26, 52, 48, 70), '#6a2a3a')
    for pts in (((48, 30), (66, 30), (64, 54), (48, 54)), ((52, 40), (56, 40)), ((48, 22), (66, 22))): p.line(list(pts), 1, '#8a8a92', shade=False)
    p.line([(48, 18), (48, 70)], 1, '#c8c0b0', shade=False)
    p.line([(70, 60), (88, 40)], 3, '#ffd060'); p.circle(88, 40, 2, '#c83a4a')


def bf_cog(p):
    """THE LOOSE COG: a small brass cog rolling away on its own, a spark flying off a tooth."""
    p.glow(48, 50, 34, '#ffb03a', 60)
    for k in range(10):
        a = k * math.pi / 5; p.poly([(48 + math.cos(a - 0.18) * 28, 50 + math.sin(a - 0.18) * 28), (48 + math.cos(a - 0.12) * 38, 50 + math.sin(a - 0.12) * 38), (48 + math.cos(a + 0.12) * 38, 50 + math.sin(a + 0.12) * 38), (48 + math.cos(a + 0.18) * 28, 50 + math.sin(a + 0.18) * 28)], '#c8922c')
    p.circle(48, 50, 30, '#d8a23c'); p.circle(48, 50, 18, '#a8761e'); p.circle(48, 50, 8, '#3a2a14', shade=False)
    for k in range(4): a = k * math.pi / 2 + 0.4; p.circle(48 + math.cos(a) * 13, 50 + math.sin(a) * 13, 3, '#3a2a14', shade=False)
    for i in range(4): p.line([(6 + i * 3, 50 + i * 6), (16, 50 + i * 6)], 1, '#ffd060', shade=False)
    p.spark(84, 16, '#ffd060', 3)


def bf_whistle(p):
    """THE SHIFT WHISTLE: a brass steam whistle on a pipe, shrieking out a great plume of steam."""
    p.rect((42, 60, 54, 94), '#6a6a72'); p.rect((36, 56, 60, 62), '#8a8a92')
    p.rrect((36, 24, 60, 58), 4, '#d8a23c'); p.rect((36, 34, 60, 38), '#a8761e', shade=False); p.ellipse((34, 16, 62, 28), '#e8b24c')
    p.line([(60, 46), (76, 40)], 3, '#6a4a2a'); p.circle(77, 40, 3, '#c83a3a')
    for (x, y, r) in ((40, 14, 10), (52, 9, 8), (28, 9, 8), (64, 14, 7), (18, 18, 6)): p.circle(x, y, r, '#f0f0f8', lit=1.1)
    for k in range(3): p.arc((24 - k * 6, 18 - k * 6, 72 + k * 6, 66 + k * 6), 200, 240, 1, '#ffffff', shade=False)


def bf_furnace(p):
    """THE FURNACE HEART: an iron furnace with its door thrown open on a white-hot fire."""
    p.rrect((10, 14, 86, 92), 6, '#3a3a42'); p.rect((10, 14, 86, 22), '#4a4a52')
    for (x, y) in ((16, 18), (80, 18), (16, 86), (80, 86)): p.circle(x, y, 2, '#6a6a72')
    p.ellipse((24, 34, 72, 82), '#1a1a20'); p.ellipse((28, 40, 68, 80), '#c83a1a', shade=False)
    p.poly([(32, 80), (36, 58), (44, 66), (48, 46), (54, 64), (60, 54), (64, 80)], '#ff8a1a', shade=False); p.poly([(40, 80), (46, 64), (52, 72), (56, 80)], '#fff0a0', shade=False)
    p.poly([(72, 40), (92, 30), (92, 74), (72, 70)], '#2a2a32')
    for (x, y) in ((30, 30), (60, 28), (76, 8)): p.px(x, y, '#ffb03a'); p.px(x + 1, y - 2, '#ff6a1a')


def bf_workers(p):
    """THE NIGHT SHIFT: three hard hats with lamps lit, hanging on pegs over a time clock still waiting for cards."""
    p.rect((4, 22, 92, 26), '#5a3a22')
    for i, x in enumerate((20, 48, 76)):
        p.line([(x, 26), (x, 30)], 2, '#3a3a42'); p.ellipse((x - 14, 28, x + 14, 52), '#ffc030'); p.rect((x - 18, 46, x + 18, 50), '#e8a020')
        p.circle(x, 36, 4, '#fff8c0'); p.glow(x, 36, 10, '#fff8c0', 90)
    p.rrect((30, 60, 66, 94), 3, '#6a6a72'); p.circle(48, 74, 9, '#f0f0e8'); p.line([(48, 74), (48, 67)], 1, '#1a1a22', shade=False); p.line([(48, 74), (53, 76)], 1, '#1a1a22', shade=False)
    p.rect((40, 86, 56, 90), '#1a1a22', shade=False)


def bf_foreman(p):
    """THE IRON FOREMAN: a gold-plated foreman's head, moustache and all, a whistle on a chain, a clipboard."""
    p.glow(48, 44, 40, '#ffd060', 60)
    p.ellipse((26, 6, 70, 34), '#ffc030'); p.rect((20, 26, 76, 32), '#e8a020')
    p.ellipse((28, 24, 68, 70), '#e8b030'); p.rect((28, 34, 44, 40), '#3a2a14', shade=False); p.rect((52, 34, 68, 40), '#3a2a14', shade=False)
    p.circle(36, 46, 3, '#1a1a22', shade=False); p.circle(60, 46, 3, '#1a1a22', shade=False)
    p.poly([(32, 56), (48, 52), (64, 56), (58, 60), (48, 57), (38, 60)], '#8a5a14')
    p.line([(32, 70), (48, 82), (64, 70)], 1, '#c8c8d0', shade=False); p.rect((44, 80, 52, 86), '#c8c8d0')
    p.rect((70, 60, 90, 90), '#8a6a3a'); p.rect((72, 64, 88, 88), '#f0ead8', shade=False); p.rect((76, 58, 84, 62), '#a8a8b0')
    for y in (70, 76, 82): p.line([(74, y), (86, y)], 1, '#5a5a62', shade=False)


ART += [hh_welcome, hh_balloon, hh_tape, hh_poster, hh_mascot, bc_sketch, bc_palette, bc_spill, bc_frame, bc_masterpiece, bf_cog, bf_whistle, bf_furnace, bf_workers, bf_foreman]


def main():
    """Draws every picture onto the sheet (and a 3x preview with a dark backdrop to look at)."""
    rows = (len(ART) + COLS - 1) // COLS
    sheet = Image.new('RGBA', (COLS * S, rows * S), (0, 0, 0, 0))
    for i, fn in enumerate(ART):
        p = Pic(); fn(p); sheet.alpha_composite(p.finish(), ((i % COLS) * S, (i // COLS) * S))
    os.makedirs(os.path.dirname(OUT), exist_ok=True)
    sheet = sheet.quantize(colors=255, method=Image.Quantize.FASTOCTREE, dither=Image.Dither.NONE).convert('RGBA')
    sheet.save(OUT)
    if '--preview' in sys.argv:
        prev = Image.new('RGBA', sheet.size, (24, 18, 40, 255)); prev.alpha_composite(sheet)
        prev.resize((sheet.width * 2, sheet.height * 2), Image.NEAREST).save(sys.argv[sys.argv.index('--preview') + 1])
    print('wrote', OUT, len(ART), 'pictures')


if __name__ == '__main__':
    main()

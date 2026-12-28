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
    'R': ['110', '101', '110', '101', '101'], 'X': ['101', '101', '010', '101', '101'], 'Z': ['111', '001', '010', '100', '111'], 'I': ['111', '010', '010', '010', '111'], 'T': ['111', '010', '010', '010', '010'], '1': ['010', '110', '010', '010', '111'], '3': ['111', '001', '011', '001', '111'],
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


# ------------------------------------------------------------------ the wardens' lands: THE NIGHT PARADE (anime demons),
# THE BLANK CANVAS (art), THE BRASS FOUNDRY (steampunk) - ten each, the road up to KAGARI / SMUDGE / THE COLOSSUS
def np_lantern(p):
    """THE LANTERN GHOST: a torn paper lantern with one big eye and a long red tongue, hopping, ghost-fire round it."""
    p.glow(48, 44, 40, '#ff8a3a', 80)
    p.line([(48, 2), (48, 12)], 2, '#3a2a1e'); p.rect((36, 10, 60, 16), '#2a1a14')
    p.ellipse((22, 12, 74, 78), '#f0d8a0', lit=1.15)
    for y in (24, 36, 48, 60, 70): p.arc((22, y - 30, 74, y + 30), 60, 120, 1, '#c8a060', shade=False)
    p.poly([(60, 20), (74, 34), (66, 40)], '#2a0a14', shade=False)                                         # the tear
    p.ellipse((32, 26, 58, 50), '#fff8f0'); p.circle(46, 39, 7, '#c81e2a', shade=False); p.circle(46, 39, 3, '#0b0818', shade=False); p.px(43, 36, '#ffffff')
    p.ellipse((34, 54, 56, 66), '#2a0a14', shade=False); p.poly([(40, 60), (52, 60), (54, 84), (46, 90), (42, 80)], '#e8384a')
    p.rect((36, 76, 60, 82), '#2a1a14'); p.line([(48, 82), (48, 94)], 3, '#c8a060')
    for (x, y) in ((12, 20), (84, 30), (10, 66), (86, 72)):
        p.poly([(x, y + 8), (x - 4, y + 2), (x, y - 6), (x + 4, y + 2)], '#5ab8ff', shade=False); p.px(x, y + 2, '#e0f4ff')


def np_umbrella(p):
    """THE UMBRELLA SPIRIT: an old oiled-paper umbrella with one eye, a tongue and a single wooden leg, rain round it."""
    p.poly([(48, 6), (90, 44), (6, 44)], '#c83a4a')
    for k in range(-3, 4): p.line([(48, 8), (48 + k * 13, 44)], 1, '#7a1a2a', shade=False)
    for x in range(10, 90, 13): p.arc((x - 7, 38, x + 7, 52), 0, 180, 2, '#c83a4a')
    p.circle(48, 6, 3, '#3a2a1e')
    p.ellipse((38, 18, 58, 34), '#fff8f0'); p.circle(48, 26, 5, '#0b0818', shade=False); p.px(46, 24, '#ffffff')
    p.poly([(56, 34), (66, 34), (70, 48), (62, 46)], '#ff5a6a')
    p.line([(48, 44), (48, 80)], 4, '#a8783a'); p.ellipse((40, 78, 58, 86), '#e8d0a8')
    p.rect((42, 84, 54, 92), '#3a2a1e')
    for x in (12, 24, 70, 84, 30, 64): p.line([(x, 56 + x % 7), (x - 2, 62 + x % 7)], 1, '#8ab8e8', shade=False)


def np_fox(p):
    """THE FOX OF NINE FLAMES: a white fox face with red markings, nine tails of blue ghost-fire fanned behind it."""
    p.glow(48, 50, 46, '#5ab8ff', 70)
    for k in range(9):
        a = math.pi + k * math.pi / 8
        c, sn, nx, ny = math.cos(a), math.sin(a), -math.sin(a), math.cos(a)
        tail = [(48 + nx * 5, 62 + ny * 5), (48 + c * 30 + nx * 7, 62 + sn * 30 + ny * 7), (48 + c * 44, 62 + sn * 44), (48 + c * 30 - nx * 7, 62 + sn * 30 - ny * 7), (48 - nx * 5, 62 - ny * 5)]
        p.poly(tail, '#5ab8ff', lit=1.4); p.poly([(48 + c * 28 + nx * 3, 62 + sn * 28 + ny * 3), (48 + c * 40, 62 + sn * 40), (48 + c * 28 - nx * 3, 62 + sn * 28 - ny * 3)], '#e0f4ff', shade=False)
    p.poly([(26, 20), (36, 40), (22, 44)], '#f8f4f0'); p.poly([(70, 20), (60, 40), (74, 44)], '#f8f4f0')
    p.poly([(28, 26), (34, 38), (26, 40)], '#ff8aa8', shade=False); p.poly([(68, 26), (62, 38), (70, 40)], '#ff8aa8', shade=False)
    p.poly([(22, 42), (74, 42), (66, 66), (48, 84), (30, 66)], '#f8f4f0')
    p.poly([(30, 52), (42, 54), (36, 58)], '#c81e2a', shade=False); p.poly([(66, 52), (54, 54), (60, 58)], '#c81e2a', shade=False)
    p.line([(31, 50), (42, 52)], 1, '#0b0818', shade=False); p.line([(65, 50), (54, 52)], 1, '#0b0818', shade=False)
    p.poly([(44, 44), (52, 44), (48, 50)], '#c81e2a', shade=False)
    p.circle(48, 80, 3, '#1a1a22', shade=False)
    p.spark(16, 12, '#e0f4ff', 2); p.spark(84, 14, '#e0f4ff', 2)


def np_oni(p):
    """THE ONI OF THE RED GATE: a red oni mask with two horns, wild white hair, gold eyes and tusks, an iron club."""
    p.line([(78, 94), (90, 24)], 6, '#4a4a52'); p.ellipse((80, 10, 96, 40), '#5a5a62')
    for (x, y) in ((84, 18), (92, 26), (86, 32)): p.circle(x, y, 2, '#8a8a92')
    for k in range(7): p.line([(48, 20), (10 + k * 13, 6 + (k % 2) * 6)], 4, '#f0ece8')
    p.poly([(26, 26), (18, 2), (34, 22)], '#f0e0b0'); p.poly([(70, 26), (78, 2), (62, 22)], '#f0e0b0')
    p.ellipse((18, 16, 78, 88), '#d82a2a')
    p.poly([(26, 40), (44, 44), (40, 48), (28, 46)], '#0b0818', shade=False); p.poly([(70, 40), (52, 44), (56, 48), (68, 46)], '#0b0818', shade=False)
    p.circle(36, 48, 4, '#ffd23f', shade=False); p.circle(60, 48, 4, '#ffd23f', shade=False)
    p.px(36, 48, '#0b0818'); p.px(60, 48, '#0b0818')
    p.poly([(44, 52), (52, 52), (54, 62), (42, 62)], '#b81e1e')
    p.rrect((30, 66, 66, 80), 4, '#2a0a0a', shade=False)
    for x in range(33, 64, 6): p.rect((x, 66, x + 3, 70), '#f8f0e0', shade=False)
    p.poly([(32, 74), (36, 60), (40, 74)], '#f8f0e0'); p.poly([(56, 74), (60, 60), (64, 74)], '#f8f0e0')


def np_noface(p):
    """THE MASK WITH NO FACE: a smooth white mask with no features at all, a black shroud under it, drifting."""
    p.glow(48, 40, 40, '#b48aff', 50)
    p.poly([(20, 44), (76, 44), (86, 94), (10, 94)], '#14101c')
    for x in (18, 34, 50, 66, 80): p.line([(x, 60), (x - 2, 94)], 1, '#2a2438', shade=False)
    p.ellipse((26, 6, 70, 62), '#f4f0ec', lit=1.1)
    p.ellipse((32, 10, 44, 20), '#ffffff', shade=False)
    p.line([(48, 8), (48, 14)], 1, '#d8d0d8', shade=False)
    p.px(37, 36, '#d8d0d8'); p.px(59, 36, '#d8d0d8')
    p.ellipse((36, 54, 40, 58), '#d8d0d8', shade=False)
    for (x, y) in ((12, 20), (84, 16), (88, 52)): p.spark(x, y, '#d8c8ff', 1)


def np_tengu(p):
    """THE TENGU OF THE HIGH ROOF: a red long-nosed tengu face, a little black cap, a feathered cloak and a leaf fan."""
    for k in range(6): p.poly([(48, 60), (6 + k * 3, 30 + k * 10), (14 + k * 3, 40 + k * 10)], '#1a1a22')
    for k in range(6): p.poly([(48, 60), (90 - k * 3, 30 + k * 10), (82 - k * 3, 40 + k * 10)], '#1a1a22')
    p.ellipse((26, 18, 70, 70), '#c82a2a')
    p.rect((40, 6, 56, 18), '#14101c'); p.rect((36, 16, 60, 20), '#14101c')
    p.line([(28, 30), (42, 36)], 3, '#f0ece8'); p.line([(68, 30), (54, 36)], 3, '#f0ece8')
    p.circle(36, 40, 3, '#ffd23f', shade=False); p.circle(60, 40, 3, '#ffd23f', shade=False)
    p.poly([(44, 42), (52, 42), (54, 48), (84, 58), (82, 62), (46, 56)], '#e83a3a')
    p.poly([(30, 56), (48, 70), (66, 56), (60, 76), (36, 76)], '#f0ece8')
    p.line([(10, 94), (22, 70)], 2, '#5a3a1e')
    for k in range(5): a = -math.pi / 2 + (k - 2) * 0.45; p.ellipse((22 + math.cos(a) * 12 - 5, 66 + math.sin(a) * 12 - 8, 22 + math.cos(a) * 12 + 5, 66 + math.sin(a) * 12 + 8), '#4ab85a')
    for i in range(3): p.line([(66, 84 + i * 3), (92, 80 + i * 3)], 1, '#e0f0ff', shade=False)


def np_chain(p):
    """THE CHAIN DEVIL: two small horned devils back to back, bound wrist to wrist by a red chain, glaring apart."""
    p.glow(48, 50, 42, '#ff3a5a', 60)
    for (cx, flip) in ((28, -1), (68, 1)):
        p.poly([(cx - 10, 26), (cx - 14, 8), (cx - 4, 22)], '#e8e0d0'); p.poly([(cx + 10, 26), (cx + 14, 8), (cx + 4, 22)], '#e8e0d0')
        p.ellipse((cx - 16, 20, cx + 16, 54), '#2a1a2a'); p.rrect((cx - 14, 50, cx + 14, 90), 6, '#1a1020')
        ex = cx + flip * 6
        p.poly([(ex - 6, 34), (ex + 6, 34), (ex + flip * 6, 40)], '#ff3a3a', shade=False)
        p.line([(cx - 6, 46), (cx + 6, 46)], 1, '#ff8a8a', shade=False)
    for k in range(6):
        x = 38 + k * 4; p.ellipse((x - 3, 58 + (k % 2) * 2, x + 3, 64 + (k % 2) * 2), '#e8283a', shade=False); p.px(x, 61 + (k % 2) * 2, '#2a0a10')
    p.rect((36, 58, 40, 66), '#a8a8b0'); p.rect((56, 58, 60, 66), '#a8a8b0')


def np_snow(p):
    """THE SNOW WOMAN: a pale woman in a white kimono, long black hair, her breath a plume of snow, flakes falling."""
    p.glow(48, 40, 44, '#a8d8ff', 70)
    p.poly([(26, 26), (70, 26), (80, 94), (16, 94)], '#0e0e1a')
    p.poly([(30, 50), (66, 50), (72, 94), (24, 94)], '#f4f8ff', lit=1.05)
    p.poly([(48, 50), (40, 72), (48, 94)], '#c8d8f0', shade=False); p.rect((30, 66, 66, 72), '#8ab8e8')
    p.ellipse((34, 14, 62, 48), '#f0f4fa'); p.poly([(32, 14), (64, 14), (62, 24), (34, 24)], '#0e0e1a')
    p.line([(38, 32), (44, 33)], 1, '#3a4a6a', shade=False); p.line([(52, 33), (58, 32)], 1, '#3a4a6a', shade=False)
    p.rect((46, 40, 49, 42), '#5a7aaa', shade=False)
    for k in range(5): p.circle(30 - k * 5, 40 - k * 3, 2 + k // 2, '#e0f0ff', shade=False)
    for (x, y) in ((12, 14), (82, 22), (76, 60), (10, 76), (86, 84), (20, 54)): p.spark(x, y, '#ffffff', 2)


def np_eyes(p):
    """THE HUNDRED EYES: a dark mass of shadow covered in open eyes of every size, all of them looking at you."""
    p.ellipse((6, 10, 90, 92), '#1a0a1e'); p.ellipse((14, 18, 82, 84), '#2a1030', shade=False)
    rng = np.random.default_rng(7)
    spots = [(48, 50, 10)] + [(int(rng.integers(16, 80)), int(rng.integers(20, 84)), int(rng.integers(3, 7))) for _ in range(40)]
    used = []
    for (x, y, r) in spots:
        if any(math.hypot(x - u, y - v) < r + q + 2 for (u, v, q) in used): continue
        if math.hypot(x - 48, y - 51) > 38 - r: continue
        used.append((x, y, r))
        p.ellipse((x - r - 2, y - r, x + r + 2, y + r), '#f8f0e0', shade=False)
        p.circle(x, y, max(1, r - 2), '#ff3a5a' if r > 5 else '#ffd23f', shade=False); p.px(x, y, '#0b0818')
        if r > 4: p.px(x - 1, y - 2, '#ffffff')


def np_contract(p):
    """THE CONTRACT DEVIL: a long devil's scroll signed in blood, a horned shadow behind it, a red seal on the bottom."""
    p.glow(48, 40, 46, '#ff3a5a', 80)
    p.poly([(16, 22), (8, 2), (28, 18)], '#2a0a14'); p.poly([(80, 22), (88, 2), (68, 18)], '#2a0a14')
    p.ellipse((16, 8, 80, 50), '#1a0610')
    p.poly([(28, 26), (40, 30), (30, 34)], '#ff3a3a', shade=False); p.poly([(68, 26), (56, 30), (66, 34)], '#ff3a3a', shade=False)
    p.rect((22, 36, 74, 92), '#f0e0c0'); p.ellipse((18, 30, 78, 42), '#d8c8a0'); p.ellipse((18, 86, 78, 96), '#d8c8a0')
    for y in range(46, 76, 5): p.line([(28, y), (68 - (y % 3) * 4, y)], 1, '#5a4a3a', shade=False)
    p.line([(30, 78), (38, 74), (44, 80), (52, 74), (60, 78)], 1, '#c81e2a', shade=False)
    p.circle(62, 84, 6, '#c81e2a'); p.spark(62, 84, '#ff8a8a', 1)
    p.line([(74, 70), (88, 50)], 2, '#e8e0d0'); p.circle(74, 71, 2, '#c81e2a', shade=False)


def np_sawmill(p):
    """THE SAWMILL WIDOW: a tall thin demon whose spine is a stack of round mill blades, long bony arms, one amber eye,
    sawdust drifting."""
    p.glow(48, 46, 44, '#ff8a2a', 70)
    for (x, y) in ((40, 88), (60, 88)): p.line([(48, 70), (x, y)], 3, '#3a2a2a')                  # stilt legs
    for i, y in enumerate(range(70, 22, -11)):                                                     # the spine of blades
        r = 9 - i // 2
        p.circle(48, y, r + 2, '#9aa0a8', lit=1.4)
        for k in range(10):
            import math
            a = k * math.pi / 5 + i * 0.3; p.px(int(48 + math.cos(a) * (r + 3)), int(y + math.sin(a) * (r + 3)), '#d8dce0')
        p.circle(48, y, 2, '#2a1a1a', shade=False)
    p.line([(44, 40), (26, 54), (18, 74)], 2, '#3a2a2a'); p.line([(52, 40), (72, 50), (82, 70)], 2, '#3a2a2a')   # long arms
    p.poly([(14, 74), (22, 74), (18, 82)], '#c8ccd0'); p.poly([(78, 70), (86, 70), (82, 78)], '#c8ccd0')         # hooked fingers
    p.ellipse((40, 8, 56, 22), '#2a1a1a'); p.circle(48, 15, 3, '#ffb030', shade=False); p.px(48, 14, '#ffffff')
    for (x, y) in ((20, 30), (76, 24), (30, 60), (70, 84), (12, 46)): p.px(x, y, '#e8c890')


def np_redline(p):
    """THE REDLINE TWINS: two little engine imps with exhaust-pipe horns, one red one gold, joined by a drive belt."""
    p.glow(48, 56, 44, '#ff3a3a', 60)
    p.ellipse((14, 64, 82, 82), '#1a1a1e', shade=False); p.ellipse((18, 67, 78, 79), '#0b0b10', shade=False)   # the belt
    for cx, body, trim in ((30, '#b8282a', '#ff8a5a'), (66, '#c8a030', '#fff0a0')):
        p.rrect((cx - 13, 42, cx + 13, 72), 5, body)
        for y in (48, 54, 60): p.rect((cx - 11, y, cx + 11, y + 1), trim, shade=False)                       # cooling fins
        p.rect((cx - 10, 20, cx - 7, 42), '#6a6a72'); p.rect((cx + 7, 22, cx + 10, 42), '#6a6a72')            # pipe horns
        p.circle(cx - 8, 16, 4, '#8a8a92', lit=1.1); p.circle(cx + 9, 16, 3, '#8a8a92', lit=1.1)              # smoke
        p.rect((cx - 7, 32, cx + 7, 40), '#1a1418'); p.px(cx - 3, 35, '#ffe060'); p.px(cx + 3, 35, '#ffe060')
        p.rect((cx - 4, 38, cx + 4, 39), '#ff5a2a', shade=False)                                             # grin
        p.line([(cx - 6, 72), (cx - 8, 84)], 2, '#2a2a30'); p.line([(cx + 6, 72), (cx + 8, 84)], 2, '#2a2a30')
    p.spark(48, 26, '#ffd060', 2)


def np_bodyguard(p):
    """THE IRONCLAD BODYGUARD: a riveted furnace on legs, its fire showing through a grate in its chest, a small horned
    iron head, broken chains round its arms, a great cleaver blade."""
    p.glow(48, 50, 46, '#ff5a1a', 80)
    p.rect((30, 72, 42, 92), '#2a2226'); p.rect((54, 72, 66, 92), '#2a2226')                              # legs
    p.rrect((20, 28, 76, 76), 8, '#6a2a26')                                                               # the furnace body
    for x in (24, 72):
        for y in (34, 46, 58, 70): p.px(x, y, '#c8a080')                                                  # rivets
    p.rect((32, 44, 64, 64), '#1a0806'); 
    for x in range(34, 64, 6): p.rect((x, 44, x + 2, 64), '#3a2a26', shade=False)                         # the grate
    p.rect((34, 54, 62, 63), '#ff6a1a', shade=False); p.rect((36, 58, 60, 62), '#ffd060', shade=False)   # the fire
    p.poly([(40, 30), (36, 10), (44, 24)], '#3a2a2a'); p.poly([(56, 30), (60, 10), (52, 24)], '#3a2a2a')   # horns
    p.rrect((38, 16, 58, 32), 4, '#4a4048'); p.rect((41, 22, 55, 24), '#0b0808', shade=False)
    p.px(44, 23, '#ff4a1a'); p.px(52, 23, '#ff4a1a')
    p.line([(20, 36), (10, 60)], 6, '#6a2a26'); p.line([(76, 36), (84, 58)], 6, '#6a2a26')               # arms
    for (x, y) in ((12, 50), (15, 44), (80, 46), (82, 52)): p.ellipse((x - 3, y - 2, x + 3, y + 2), '#8a8a90', lit=1.2)   # chains
    p.line([(10, 60), (6, 70)], 1, '#8a8a90', shade=False); p.line([(84, 58), (90, 66)], 1, '#8a8a90', shade=False)
    p.poly([(82, 60), (92, 30), (96, 34), (88, 64)], '#b8bcc4', lit=1.4)                                  # the cleaver
    p.circle(30, 40, 3, '#3a2622', shade=False); p.circle(66, 68, 2, '#3a2622', shade=False)              # dents
    p.spark(48, 58, '#ffe08a', 2)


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


def bc_stilllife(p):
    """THE STILL LIFE: a bowl of painted fruit on a draped table, one apple rolling away, a pear with tiny eyes."""
    p.poly([(4, 70), (92, 70), (96, 96), (0, 96)], '#6a3a5a'); p.rect((4, 66, 92, 72), '#8a4a7a')
    p.ellipse((18, 48, 78, 76), '#e8e0d0'); p.ellipse((22, 50, 74, 60), '#c8c0b0', shade=False)
    p.circle(34, 46, 10, '#7a3aa8'); p.circle(42, 40, 9, '#8a4ab8'); p.circle(30, 38, 7, '#6a2a98')                     # grapes
    p.ellipse((48, 28, 64, 54), '#c8d84a'); p.line([(56, 28), (58, 22)], 2, '#5a3a1e')
    p.px(53, 40, '#0b0818'); p.px(59, 40, '#0b0818'); p.line([(54, 45), (58, 45)], 1, '#5a5a2a', shade=False)
    p.circle(66, 46, 9, '#ff8a2a')
    p.circle(84, 82, 8, '#e8283a'); p.line([(84, 74), (86, 70)], 2, '#5a3a1e'); p.ellipse((86, 70, 94, 74), '#4ab85a')
    for i in range(3): p.line([(68 - i * 4, 84 + i * 3), (74 - i * 4, 84 + i * 3)], 1, '#e8c8d8', shade=False)


def bc_portrait(p):
    """THE PORTRAIT WHOSE EYES FOLLOW: an oval gilt frame, a pale lady in a dark dress, her eyes turned hard to one side."""
    p.ellipse((10, 4, 86, 94), '#c8901e'); p.ellipse((16, 10, 80, 88), '#8a6018')
    p.ellipse((20, 14, 76, 84), '#2a3a2a', shade=False)
    p.ellipse((30, 18, 66, 60), '#3a2014'); p.ellipse((36, 26, 60, 56), '#f0dcc8')
    p.poly([(26, 84), (32, 60), (64, 60), (70, 84)], '#1a1a3a'); p.rect((44, 56, 52, 62), '#f0dcc8')
    p.ellipse((38, 36, 46, 42), '#ffffff', shade=False); p.ellipse((50, 36, 58, 42), '#ffffff', shade=False)
    p.rect((44, 37, 46, 41), '#0b0818', shade=False); p.rect((56, 37, 58, 41), '#0b0818', shade=False)              # looking right at you
    p.line([(45, 49), (51, 49)], 1, '#a83a4a', shade=False)
    p.circle(48, 66, 3, '#e8e0f0', shade=False)
    for (x, y) in ((10, 48), (86, 48), (48, 4), (48, 94)): p.circle(x, y, 4, '#e8b030')


def bc_statue(p):
    """THE MARBLE STATUE: a white marble heroine on a plinth, sword raised, one crack running down her with light in it."""
    p.glow(48, 40, 42, '#ffe8a8', 50)
    p.rect((20, 80, 76, 94), '#c8c4c0'); p.rect((16, 76, 80, 82), '#e0dcd8')
    p.poly([(36, 46), (60, 46), (66, 78), (30, 78)], '#e8e4e0')
    for x in (38, 46, 54, 62): p.line([(x, 52), (x - 2, 78)], 1, '#c8c4c0', shade=False)
    p.ellipse((38, 22, 58, 46), '#f0ece8'); p.ellipse((36, 18, 60, 32), '#e0dcd8')
    p.line([(58, 50), (70, 34)], 4, '#e8e4e0'); p.line([(72, 34), (80, 4)], 3, '#f4f0ec'); p.rect((66, 32, 76, 36), '#d8d4d0')
    p.line([(34, 50), (26, 66)], 4, '#e8e4e0')
    p.line([(44, 26), (48, 40), (44, 56), (50, 70), (46, 78)], 1, '#ffd23f', shade=False)
    p.line([(45, 33), (46, 33)], 1, '#8a8a92', shade=False); p.line([(51, 33), (52, 33)], 1, '#8a8a92', shade=False)
    p.spark(80, 6, '#ffffff', 2)


def bc_ink(p):
    """THE INK SPLATTER: a knocked-over ink bottle and a black splash, three little ink people climbing out of it, cross."""
    p.ellipse((4, 58, 92, 94), '#0e0c18'); p.circle(14, 54, 4, '#0e0c18'); p.circle(86, 50, 3, '#0e0c18'); p.circle(72, 52, 2, '#0e0c18')
    p.poly([(60, 78), (80, 64), (92, 76), (72, 90)], '#2a2a44'); p.rect((84, 62, 92, 70), '#5a4a3a')
    for (x, y, h) in ((26, 30, 30), (48, 22, 38), (68, 34, 26)):
        p.ellipse((x - 9, y, x + 9, y + 16), '#14121e'); p.rrect((x - 7, y + 14, x + 7, y + h), 4, '#14121e')
        p.line([(x - 6, y + 20), (x - 14, y + 12)], 3, '#14121e'); p.line([(x + 6, y + 20), (x + 14, y + 12)], 3, '#14121e')
        p.line([(x - 5, y + 6), (x - 1, y + 8)], 1, '#ffffff', shade=False); p.line([(x + 5, y + 6), (x + 1, y + 8)], 1, '#ffffff', shade=False)
    p.ellipse((36, 66, 52, 72), '#3a3a5a', shade=False)


def bc_selfportrait(p):
    """THE SELF-PORTRAIT: a canvas on an easel showing a hooded silhouette with your own glowing eyes, the paint still wet."""
    p.line([(20, 94), (34, 6)], 3, '#8a5a2a'); p.line([(76, 94), (62, 6)], 3, '#8a5a2a')
    p.rect((16, 10, 80, 74), '#f0ead8'); p.rect((12, 72, 84, 76), '#6a4a2a')
    p.rect((20, 14, 76, 70), '#3a2a5a', shade=False); p.glow(48, 40, 26, '#ff8ad8', 90)
    p.ellipse((32, 20, 64, 54), '#0b0818', shade=False); p.poly([(26, 70), (34, 48), (62, 48), (70, 70)], '#0b0818', shade=False)
    p.rect((38, 34, 44, 38), '#ffd23f', shade=False); p.rect((52, 34, 58, 38), '#ffd23f', shade=False)
    for (x, y, c) in ((30, 70, '#ff8ad8'), (52, 70, '#5ab8ff'), (66, 70, '#ffd23f')): p.line([(x, y), (x, y + 8)], 2, c, shade=False)
    p.line([(70, 60), (92, 34)], 3, '#ffd060'); p.circle(92, 34, 2, '#ff8ad8')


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


def bf_canary(p):
    """THE CLOCKWORK CANARY: a little brass bird with riveted wings and a wind-up key in its back, singing a note."""
    p.glow(48, 50, 36, '#ffd060', 50)
    p.line([(10, 84), (86, 84)], 3, '#5a3a1e')
    p.ellipse((26, 36, 70, 74), '#e8b030'); p.circle(64, 36, 13, '#f0c040')
    p.poly([(76, 34), (90, 38), (76, 42)], '#c87a1e'); p.circle(66, 32, 3, '#1a1a22', shade=False); p.px(65, 31, '#ffffff')
    p.poly([(30, 50), (12, 40), (20, 62), (40, 66)], '#c8922c')
    for k in range(3): p.line([(16 + k * 6, 46 + k * 4), (36, 62)], 1, '#8a5a14', shade=False)
    for (x, y) in ((40, 52), (52, 60), (46, 68)): p.circle(x, y, 1, '#8a5a14', shade=False)
    p.poly([(26, 60), (6, 68), (24, 70)], '#a8761e')
    p.line([(44, 74), (42, 84)], 2, '#6a6a72'); p.line([(54, 74), (56, 84)], 2, '#6a6a72')
    p.line([(40, 38), (34, 24)], 2, '#a8a8b0'); p.ellipse((22, 14, 34, 24), '#c8c8d0'); p.ellipse((32, 14, 44, 24), '#c8c8d0')
    p.line([(78, 22), (86, 14), (88, 20)], 1, '#ffffff', shade=False); p.circle(86, 21, 2, '#ffffff', shade=False)


def bf_golem(p):
    """THE BOILER GOLEM: a riveted iron boiler on stubby legs, a pressure gauge for a face, steam pouring from its stack."""
    for (x, y, r) in ((70, 12, 9), (80, 6, 6), (60, 6, 6)): p.circle(x, y, r, '#f0f0f8', lit=1.1)
    p.rect((64, 14, 76, 30), '#3a3a42')
    p.rrect((18, 24, 78, 82), 14, '#5a5a62')
    for y in (34, 52, 70): p.line([(20, y), (76, y)], 1, '#3a3a42', shade=False)
    for y in (34, 52, 70):
        for x in range(24, 76, 8): p.px(x, y - 2, '#a8a8b0')
    p.circle(48, 44, 13, '#c8922c'); p.circle(48, 44, 10, '#f0ece0', shade=False)
    for k in range(7): a = math.pi * (0.8 + k * 0.23); p.px(48 + math.cos(a) * 8, 44 + math.sin(a) * 8, '#1a1a22')
    p.line([(48, 44), (55, 38)], 1, '#c81e2a', shade=False)
    p.rrect((34, 60, 62, 76), 3, '#1a1a20'); p.rect((38, 64, 58, 74), '#ff6a1a', shade=False)
    p.rect((24, 80, 38, 94), '#3a3a42'); p.rect((58, 80, 72, 94), '#3a3a42')
    p.line([(18, 46), (6, 64)], 6, '#5a5a62'); p.line([(78, 46), (90, 64)], 6, '#5a5a62')


def bf_airship(p):
    """THE AIRSHIP CAPTAIN: a striped brass-ribbed airship balloon over a wooden gondola, propeller spinning, clouds below."""
    p.ellipse((8, 8, 88, 50), '#c83a2a')
    for x in (24, 40, 56, 72): p.arc((x - 30, 8, x + 30, 50), 270, 90, 1, '#e8b030', shade=False) if x > 48 else p.arc((x - 30, 8, x + 30, 50), 90, 270, 1, '#e8b030', shade=False)
    p.line([(10, 29), (86, 29)], 2, '#e8b030', shade=False)
    p.poly([(82, 22), (94, 14), (94, 44), (82, 36)], '#8a2a1e')
    for x in (30, 66): p.line([(x, 48), (x + (8 if x < 48 else -8), 62)], 1, '#3a2a1e', shade=False)
    p.rrect((30, 60, 66, 74), 3, '#8a5a2a'); p.rect((30, 60, 66, 63), '#a8762e')
    for x in (36, 44, 52, 60): p.circle(x, 68, 2, '#ffd060', shade=False)
    p.line([(20, 60), (28, 66)], 2, '#a8a8b0'); p.ellipse((12, 52, 22, 70), '#c8c8d0', shade=False)
    for (x, y, r) in ((14, 86, 8), (28, 88, 9), (70, 86, 9), (84, 88, 8), (48, 90, 7)): p.circle(x, y, r, '#e8e8f4', lit=1.1)


def bf_engine(p):
    """THE DIFFERENCE ENGINE: a tower of brass number wheels between iron posts, a punch-card feeding out, one lamp lit."""
    p.rect((10, 8, 16, 92), '#3a3a42'); p.rect((80, 8, 86, 92), '#3a3a42'); p.rect((6, 6, 90, 12), '#4a4a52'); p.rect((6, 86, 90, 92), '#4a4a52')
    for r in range(4):
        y = 18 + r * 17
        for c in range(4):
            x = 26 + c * 15
            p.ellipse((x - 6, y, x + 6, y + 13), '#d8a23c'); p.line([(x - 5, y + 6), (x + 5, y + 6)], 1, '#8a5a14', shade=False)
            p.px(x, y + 3, '#3a2a14'); p.px(x - 1, y + 9, '#3a2a14')
    p.line([(20, 16), (20, 84)], 2, '#a8a8b0'); p.line([(76, 16), (76, 84)], 2, '#a8a8b0')
    p.circle(48, 10, 3, '#7aff9a', shade=False); p.glow(48, 10, 9, '#7aff9a', 120)
    p.poly([(86, 60), (96, 56), (96, 80), (86, 76)], '#f0e8d0')
    for (x, y) in ((89, 62), (92, 66), (89, 70), (93, 74)): p.px(x, y, '#1a1a22')


def bf_twins(p):
    """THE PISTON TWINS: two great brass pistons side by side, one thrust up and one down, steam spurting, sparks flying."""
    p.rect((6, 84, 90, 94), '#3a3a42')
    for (x, top) in ((28, 8), (68, 34)):
        p.rect((x - 14, top + 30, x + 14, 84), '#5a5a62'); p.rect((x - 16, top + 28, x + 16, top + 34), '#6a6a72')
        p.rect((x - 4, top, x + 4, top + 30), '#c8c8d0'); p.rrect((x - 12, top - 6, x + 12, top + 4), 3, '#d8a23c')
        for y in range(top + 40, 84, 10): p.line([(x - 13, y), (x + 13, y)], 1, '#3a3a42', shade=False)
        p.circle(x, top + 56, 5, '#c8922c')
    for (x, y, r) in ((48, 62, 6), (52, 54, 5), (46, 48, 4)): p.circle(x, y, r, '#f0f0f8', lit=1.1)
    p.spark(48, 30, '#ffd060', 3); p.spark(86, 22, '#ffd060', 2); p.spark(10, 50, '#ffd060', 2)


ART += [np_lantern, np_umbrella, np_fox, np_oni, np_noface, np_tengu, np_chain, np_snow, np_eyes, np_contract, np_sawmill, np_redline, np_bodyguard,
        bc_sketch, bc_palette, bc_spill, bc_frame, bc_masterpiece, bc_stilllife, bc_portrait, bc_statue, bc_ink, bc_selfportrait,
        bf_cog, bf_whistle, bf_furnace, bf_workers, bf_foreman, bf_canary, bf_golem, bf_airship, bf_engine, bf_twins]


# ------------------------------------------------------------------ NO MAN'S LAND (the BONUS land): the things in the yellow rooms
def yellow_room(p, light=True):
    """The backdrop for NO MAN'S LAND's pictures: a scrap of yellow wallpaper behind, a strip light above."""
    p.rect((4, 4, 92, 92), '#c8b860', shade=False)
    for x in range(8, 92, 7): p.rect((x, 4, x + 1, 92), '#a89848', shade=False)
    if light: p.rect((24, 6, 72, 10), '#fff8d8', shade=False)


def nm_hum(p):
    """THE HUM: a strip light grown a mouth of buzzing teeth, its tube bent into a grin, sparks spitting off it."""
    yellow_room(p, False)
    p.glow(48, 46, 40, '#fff4b0', 120)
    p.rrect((10, 34, 86, 58), 6, '#fff8d8', lit=1.05)
    p.rect((10, 30, 86, 34), '#8a8a92'); p.rect((10, 58, 86, 62), '#8a8a92')
    p.rect((18, 42, 78, 52), '#1a1408', shade=False)
    for x in range(20, 78, 6): p.poly([(x, 42), (x + 5, 42), (x + 2.5, 48)], '#fffef0', shade=False); p.poly([(x + 3, 52), (x + 8, 52), (x + 5.5, 46)], '#fffef0', shade=False)
    p.circle(28, 38, 2, '#ff2a2a', shade=False); p.circle(68, 38, 2, '#ff2a2a', shade=False)
    for (x, y) in ((8, 26), (88, 70), (14, 72), (84, 22)): p.spark(x, y, '#fff4b0', 2)


def nm_carpet(p):
    """THE WET CARPET THING: a hump of soaked yellow carpet rising like something breathing under it, black water seeping out."""
    yellow_room(p)
    p.ellipse((4, 66, 92, 94), '#8a7a30'); p.ellipse((12, 36, 84, 86), '#9a8a3a')
    for y in range(44, 82, 6): p.arc((14, y - 20, 82, y + 20), 200, 340, 1, '#6a5a20', shade=False)
    p.ellipse((32, 52, 44, 60), '#07060e', shade=False); p.ellipse((54, 52, 66, 60), '#07060e', shade=False)
    p.circle(38, 56, 1, '#fff4b0', shade=False); p.circle(60, 56, 1, '#fff4b0', shade=False)
    for x in (20, 46, 72): p.line([(x, 80), (x - 2, 92)], 3, '#1a1408')
    p.ellipse((10, 86, 86, 94), '#14100a', shade=False)


def nm_crawler(p):
    """THE CEILING CRAWLER: a long pale thing clinging upside down to the ceiling tiles, too many joints, one light gone out."""
    p.rect((4, 4, 92, 92), '#8a7a40', shade=False)
    for x in range(4, 92, 22): p.rect((x, 4, x + 1, 40), '#6a5a26', shade=False)
    p.rect((4, 22, 92, 23), '#6a5a26', shade=False); p.rect((4, 40, 92, 41), '#6a5a26', shade=False)
    p.rect((30, 8, 64, 14), '#3a3420', shade=False)
    p.ellipse((30, 20, 66, 40), '#e8e0d0')
    for (a, b, c) in (((34, 30), (16, 44), (6, 26)), ((40, 34), (26, 58), (12, 56)), ((62, 30), (80, 44), (90, 26)), ((56, 34), (70, 60), (86, 58))):
        p.line([a, b, c], 3, '#d8d0c0')
    p.ellipse((40, 36, 58, 58), '#e8e0d0')
    p.ellipse((43, 44, 48, 49), '#07060e', shade=False); p.ellipse((51, 44, 56, 49), '#07060e', shade=False)
    p.rect((44, 52, 55, 54), '#3a0a10', shade=False)


def nm_grin(p):
    """THE GRIN IN THE DARK: pitch black but for a huge white grin and two slit eyes far too high up, a dead strip light."""
    p.rect((4, 4, 92, 92), '#05040a', shade=False)
    p.rect((26, 6, 70, 10), '#3a3420', shade=False)
    p.glow(48, 62, 34, '#fffef0', 40)
    p.poly([(14, 56), (82, 56), (70, 72), (48, 78), (26, 72)], '#fffef0')
    for x in range(18, 80, 6): p.line([(x, 57), (x + (1 if x < 48 else -1), 70 if 26 < x < 72 else 63)], 1, '#1a1a22', shade=False)
    p.line([(16, 63), (80, 63)], 1, '#1a1a22', shade=False)
    p.poly([(26, 30), (40, 34), (28, 36)], '#fffef0', shade=False); p.poly([(70, 30), (56, 34), (68, 36)], '#fffef0', shade=False)


def nm_static(p):
    """THE MAN MADE OF STATIC: a figure of TV snow at the end of a yellow corridor, a second one just behind him."""
    p.rect((4, 4, 92, 92), '#c8b860', shade=False)
    p.poly([(4, 4), (36, 30), (36, 76), (4, 92)], '#b8a850', shade=False); p.poly([(92, 4), (60, 30), (60, 76), (92, 92)], '#b8a850', shade=False)
    p.rect((36, 30, 60, 76), '#8a7a40', shade=False)
    rng = np.random.default_rng(31)
    for (cx, top, w) in ((48, 22, 18), (60, 34, 10)):
        m = Pic.mask(lambda d: (d.ellipse((cx - w * 0.35, top, cx + w * 0.35, top + w * 0.7), fill=255), d.rounded_rectangle((cx - w / 2, top + w * 0.6, cx + w / 2, top + w * 3.2), 4, fill=255)))
        ys, xs = np.nonzero(m); p.solid |= m
        for y, x in zip(ys, xs):
            v = int(rng.integers(40, 255)); p.c[y, x] = (v, v, v, 255)
    for y in (40, 58, 70): p.rect((4, y, 92, y + 1), '#ff2a6a', shade=False)


def nm_wearer(p):
    """THE ONE WHO WEARS YOU: a tall grey shape holding up a face like a mask - and a spare face hanging from its other hand."""
    yellow_room(p)
    p.poly([(30, 92), (36, 30), (60, 30), (66, 92)], '#4a4652')
    p.ellipse((36, 14, 60, 40), '#4a4652')
    p.line([(36, 40), (22, 52), (26, 30)], 4, '#4a4652'); p.line([(60, 40), (76, 60), (74, 76)], 4, '#4a4652')
    p.ellipse((16, 18, 36, 42), '#e8c8a0'); p.ellipse((20, 26, 24, 30), '#07060e', shade=False); p.ellipse((28, 26, 32, 30), '#07060e', shade=False); p.arc((20, 30, 32, 38), 20, 160, 1, '#8a3a3a', shade=False)
    p.ellipse((64, 70, 84, 92), '#d8b890'); p.ellipse((68, 76, 72, 80), '#07060e', shade=False); p.ellipse((76, 76, 80, 80), '#07060e', shade=False)
    p.circle(44, 26, 2, '#fffef0', shade=False); p.circle(52, 26, 2, '#fffef0', shade=False)


def nm_choir(p):
    """THE CHOIR UNDER THE FLOOR: the carpet torn open on a pit of pale open-mouthed faces singing up out of the dark."""
    yellow_room(p)
    p.ellipse((6, 46, 90, 94), '#8a7a30'); p.ellipse((14, 54, 82, 90), '#07060e', shade=False)
    for (x, y, r) in ((30, 66, 8), (48, 62, 9), (66, 66, 8), (38, 78, 7), (58, 79, 7)):
        p.ellipse((x - r, y - r * 1.2, x + r, y + r * 1.2), '#d8d4e0')
        p.circle(x - r * 0.4, y - r * 0.3, 1.5, '#07060e', shade=False); p.circle(x + r * 0.4, y - r * 0.3, 1.5, '#07060e', shade=False)
        p.ellipse((x - r * 0.3, y + r * 0.1, x + r * 0.3, y + r * 0.8), '#07060e', shade=False)
    for (x, y) in ((28, 40), (48, 34), (68, 40)):
        for k in range(2): p.arc((x - 6 - k * 4, y - 6 - k * 4, x + 6 + k * 4, y + 6 + k * 4), 200, 340, 1, '#fff4b0', shade=False)


def nm_exit(p):
    """THE LAST EXIT SIGN: a green EXIT sign burning over a door that opens on more yellow rooms; a hand on the frame."""
    mythic(p, 48, 48, 46, '#3aff6a')
    p.rect((14, 8, 82, 92), '#c8b860', shade=False)
    for x in range(16, 82, 7): p.rect((x, 8, x + 1, 92), '#a89848', shade=False)
    p.rect((24, 34, 72, 92), '#3a3014'); p.rect((28, 38, 68, 92), '#e8d870', shade=False)
    p.rect((36, 46, 60, 92), '#c8b860', shade=False); p.rect((42, 54, 54, 92), '#b8a850', shade=False); p.rect((46, 62, 50, 92), '#07060e', shade=False)   # rooms inside rooms
    p.rrect((24, 12, 72, 28), 2, '#1a3a1a'); p.glow(48, 20, 22, '#3aff6a', 110)
    word(p, 30, 17, 'EXIT', '#7aff9a', 2)
    p.line([(70, 40), (76, 44), (74, 52)], 2, '#e8e0d0')


ART += [nm_hum, nm_carpet, nm_crawler, nm_grin, nm_static, nm_wearer, nm_choir, nm_exit]

# ------------------------------------------------------------------ VIDEO GAME LAND (the BONUS land): sunny 16-bit, pocket handheld and 64-bit things
def sky_bg(p, top='#5ab8ff', low='#aae0ff'):
    """A sunny pixel sky behind, in two bands."""
    p.rect((4, 4, 92, 50), top, shade=False); p.rect((4, 50, 92, 92), low, shade=False)


def vg_blocks(p):
    """THE FALLING BLOCKS: four chunky blocks in four colours tumbling down, the front one smiling, in a pocket-green well."""
    p.rect((14, 4, 82, 92), '#9bbc0f', shade=False); p.rect((14, 4, 18, 92), '#306230', shade=False); p.rect((78, 4, 82, 92), '#306230', shade=False)
    for (x, y, c) in ((26, 66, '#306230'), (38, 66, '#306230'), (50, 66, '#306230'), (62, 78, '#306230'), (26, 78, '#306230'), (38, 78, '#306230'), (50, 78, '#306230'), (62, 66, '#306230')):
        p.rect((x, y, x + 11, y + 11), c)
    for (x, y, c) in ((32, 18, '#ff5a5a'), (44, 18, '#ff5a5a'), (44, 30, '#ff5a5a'), (56, 30, '#ff5a5a')):
        p.rect((x, y, x + 11, y + 11), c)
    p.px(47, 34, '#07060e'); p.px(52, 34, '#07060e'); p.line([(47, 37), (49, 38), (52, 37)], 1, '#07060e', shade=False)
    for (x, y) in ((24, 12), (70, 40), (66, 14)): p.spark(x, y, '#e0f8d0', 2)


def vg_pocket(p):
    """THE POCKET CONSOLE: a chunky lilac handheld held sideways, a happy face on its green screen, a d-pad and two buttons."""
    sky_bg(p)
    p.rrect((6, 28, 90, 72), 12, '#b8a8e0'); p.rrect((28, 33, 68, 67), 4, '#4a4a5a')
    p.rect((32, 37, 64, 63), '#9bbc0f', shade=False)
    p.rect((40, 44, 43, 48), '#0f380f', shade=False); p.rect((53, 44, 56, 48), '#0f380f', shade=False); p.arc((38, 44, 58, 58), 20, 160, 2, '#0f380f', shade=False)
    p.rect((15, 46, 19, 58), '#2a2a32'); p.rect((11, 50, 23, 54), '#2a2a32')
    p.circle(78, 46, 4, '#ff8a3a'); p.circle(80, 58, 4, '#5ab8ff')
    p.circle(34, 76, 1, '#ffffff', shade=False)
    for (x, y) in ((14, 14), (82, 16), (48, 84)): p.spark(x, y, '#ffffff', 2)


def vg_hero(p):
    """THE SIDE-SCROLLING HERO: a goggled 16-bit adventurer in a teal hoodie and orange scarf mid-jump over a brick, a coin popping out."""
    sky_bg(p)
    p.rect((4, 80, 92, 92), '#c86a2a'); p.rect((4, 78, 92, 81), '#4ac85a', shade=False)
    p.rect((56, 56, 72, 72), '#c86a2a'); p.rect((56, 63, 72, 64), '#8a4a1a', shade=False)
    p.ellipse((44, 12, 52, 26), '#ffd23f'); p.rect((47, 16, 49, 22), '#fff0a0', shade=False)
    p.poly([(30, 36), (14, 44), (20, 50), (36, 42)], '#ff8a3a')
    p.rrect((28, 34, 44, 54), 3, '#2ab8a8'); p.rect((30, 46, 42, 48), '#1a8a80', shade=False)
    p.circle(36, 28, 8, '#e8b890'); p.ellipse((26, 18, 46, 28), '#5a3a2a'); p.rect((30, 24, 44, 27), '#3a3a42'); p.circle(35, 25, 2, '#7ae0ff'); p.circle(41, 25, 2, '#7ae0ff')
    p.line([(42, 36), (48, 26)], 4, '#e8b890'); p.circle(48, 25, 3, '#2ab8a8')
    p.line([(32, 54), (26, 64)], 4, '#3a3a5a'); p.line([(40, 54), (46, 62)], 4, '#3a3a5a')


def vg_kart(p):
    """THE GO-KART GRAND PRIX: a smooth-shaded little kart drifting round a corner of a rainbow track, a star bouncing behind."""
    sky_bg(p, '#7ad0ff', '#c8f0ff')
    for i, c in enumerate(('#ff5a5a', '#ffb03a', '#ffe85a', '#5ae06a', '#5ab8ff', '#b48aff')):
        p.arc((-20, 50 + i * 5, 116, 140 + i * 5), 200, 340, 4, c, shade=False)
    p.ellipse((22, 56, 78, 84), '#e83a3a', lit=1.25); p.rect((40, 46, 58, 62), '#3a3a42'); p.circle(49, 44, 7, '#ffd23f')
    for x in (28, 70): p.circle(x, 80, 7, '#1a1a22'); p.circle(x, 80, 3, '#8a8a92')
    p.rect((70, 56, 82, 60), '#3a3a42')
    for i in range(4): p.line([(4 + i * 4, 70 + i * 3), (16 + i * 4, 70 + i * 3)], 1, '#ffffff', shade=False)
    p.poly(star_pts(80, 22, 5, 9, 4), '#ffe85a'); p.spark(80, 22, '#ffffff', 1)


def vg_star(p):
    """THE WISHING STAR: a big soft rounded star with happy closed eyes, rosy cheeks and a smile, glowing, sparkles round it."""
    sky_bg(p, '#3a6ad8', '#7aa8f0')
    p.glow(48, 48, 44, '#fff0a0', 120)
    p.poly(star_pts(48, 52, 5, 38, 22, -math.pi / 2 + 0.2), '#f8c030', lit=1.3)
    p.circle(48, 52, 20, '#ffd84a', shade=False)
    p.arc((34, 42, 44, 52), 200, 340, 2, '#07060e', shade=False); p.arc((52, 42, 62, 52), 200, 340, 2, '#07060e', shade=False)
    p.circle(34, 56, 3, '#ff8aa8', shade=False); p.circle(62, 56, 3, '#ff8aa8', shade=False)
    p.arc((42, 52, 54, 62), 20, 160, 2, '#07060e', shade=False)
    for (x, y) in ((12, 16), (86, 22), (14, 78), (84, 80), (48, 6)): p.spark(x, y, '#ffffff', 2)

ART += [vg_blocks, vg_pocket, vg_hero, vg_kart, vg_star]

# ------------------------------------------------------------------ THE SOFT HOURS (behind NO MAN'S LAND): a pastel dream
def pastel_bg(p):
    """A pastel dream sky - pink over mint - and a strip of white pool tiles."""
    p.rect((4, 4, 92, 46), '#ffc8e6', shade=False); p.rect((4, 46, 92, 70), '#e8e0ff', shade=False); p.rect((4, 70, 92, 92), '#f8f8ff', shade=False)
    for x in range(4, 92, 11): p.rect((x, 70, x + 1, 92), '#d8e0f0', shade=False)
    p.rect((4, 80, 92, 81), '#d8e0f0', shade=False)


def sh_door(p):
    """THE DOOR THAT OPENS ON ITSELF: a pink door open in a pool, through it the same door from behind, smaller, and again."""
    pastel_bg(p); p.rect((10, 74, 86, 90), '#9af0e8', shade=False)
    for i, (x, y, w, h) in enumerate(((28, 18, 40, 60), (40, 30, 20, 32), (46, 38, 9, 15))):
        p.rect((x, y, x + w, y + h), '#ff9ad0' if i % 2 == 0 else '#ffb8dc')
        p.rect((x + 3, y + 3, x + w - 3, y + h - 3), '#e8e0ff' if i < 2 else '#9af0e8', shade=False)
    p.poly([(68, 18), (80, 22), (80, 74), (68, 78)], '#ff9ad0')
    p.circle(75, 48, 2, '#ffe85a')
    for (x, y) in ((14, 14), (84, 10), (18, 60)): p.spark(x, y, '#ffffff', 2)


def sh_cloud(p):
    """THE CLOUD THAT WATCHES: a soft white cloud over the tiles with one enormous calm teal eye looking right at you."""
    pastel_bg(p)
    p.glow(48, 40, 40, '#ffffff', 90)
    for (x, y, r) in ((30, 42, 16), (48, 34, 20), (66, 42, 16), (40, 50, 14), (58, 50, 14)): p.circle(x, y, r, '#fdfcff', lit=1.02, dark=0.85)
    p.ellipse((30, 30, 66, 52), '#ffffff')
    p.circle(48, 41, 9, '#3ab8b0'); p.circle(48, 41, 4, '#0a2a3a', shade=False); p.px(45, 38, '#ffffff'); p.px(46, 38, '#ffffff')
    p.arc((30, 30, 66, 52), 200, 340, 2, '#d8a0c8', shade=False)
    for x in range(34, 64, 6): p.line([(x, 31), (x - 1, 27)], 1, '#d8a0c8', shade=False)


def sh_sleeper(p):
    """THE ONE WHO DREAMS YOU: a huge sleeping pale face lying in the pool, eyes shut, little floating Z's and a dreaming silhouette over it."""
    mythic(p, 48, 48, 46, '#ffc8e6')
    pastel_bg(p); p.rect((6, 62, 90, 90), '#9af0e8', shade=False)
    p.ellipse((14, 46, 82, 90), '#f0e0e8')
    p.arc((26, 58, 42, 68), 20, 160, 2, '#6a5a7a', shade=False); p.arc((54, 58, 70, 68), 20, 160, 2, '#6a5a7a', shade=False)
    p.circle(30, 74, 3, '#ffb8d0', shade=False); p.circle(66, 74, 3, '#ffb8d0', shade=False)
    p.ellipse((44, 74, 52, 78), '#c89aa8', shade=False)
    p.ellipse((40, 14, 56, 30), '#1a1430'); p.rrect((38, 26, 58, 44), 5, '#1a1430')          # what it is dreaming: you
    p.px(45, 21, '#ffd23f'); p.px(51, 21, '#ffd23f')
    for (x, y) in ((68, 30), (74, 20), (80, 10)): word(p, x, y, 'Z', '#b48aff', 1)


ART += [sh_door, sh_cloud, sh_sleeper]


# ------------------------------------------------------------------ THE BIG 3's lands: ROOFTOP ROW (the parade's second road,
# KAGARI's masks and city), THE ROAD OF MARIGOLDS (DON ELMUENO, the Day of the Dead) and SECTOR ZERO (WIPERWARE's dead machine)
FONT3.update({'N': ['101', '111', '111', '111', '101'], 'D': ['110', '101', '101', '101', '110'], 'F': ['111', '100', '110', '100', '100'],
              'L': ['100', '100', '100', '100', '111'], 'S': ['111', '100', '111', '001', '111'], 'C': ['111', '100', '100', '100', '111'],
              'P': ['111', '101', '111', '100', '100'], '0': ['111', '101', '101', '101', '111'], '4': ['101', '101', '111', '001', '001'],
              '!': ['010', '010', '010', '000', '010'], ':': ['000', '010', '000', '010', '000'], '(': ['001', '010', '010', '010', '001'], 'K': ['101', '110', '100', '110', '101'], 'W': ['101', '101', '111', '111', '101']})
PICADO = ['#ff4a8a', '#ffd040', '#3ad8c8', '#ff7a1a', '#b05aff']


def night_city(p, glow='#ff3a6a'):
    """A night skyline along the bottom of a picture, windows lit in neon."""
    for i, (x, h) in enumerate(((2, 30), (16, 44), (30, 26), (62, 38), (76, 50), (88, 30))):
        p.rect((x, 94 - h, x + 12, 95), '#0e0a1a', shade=False)
        for wy in range(94 - h + 4, 92, 6): p.px(x + 3, wy, glow if (wy + i) % 3 else '#3ae0ff'); p.px(x + 8, wy + 2, glow)


def mask_face(p, x, y, r, base, eye='#07060e', horns=None):
    """A little demon mask: a face oval, two slit eyes, optional horns."""
    if horns: p.poly([(x - r * 0.7, y - r * 0.5), (x - r * 0.9, y - r * 1.4), (x - r * 0.3, y - r * 0.8)], horns); p.poly([(x + r * 0.7, y - r * 0.5), (x + r * 0.9, y - r * 1.4), (x + r * 0.3, y - r * 0.8)], horns)
    p.ellipse((x - r, y - r, x + r, y + r * 1.1), base)
    p.poly([(x - r * 0.6, y - r * 0.15), (x - r * 0.15, y - r * 0.05), (x - r * 0.55, y + r * 0.15)], eye, shade=False)
    p.poly([(x + r * 0.6, y - r * 0.15), (x + r * 0.15, y - r * 0.05), (x + r * 0.55, y + r * 0.15)], eye, shade=False)


def np_carver(p):
    """THE MASK CARVER: an old man's hands over a half-carved demon mask, a knife, wood shavings, masks on the wall behind."""
    p.glow(48, 44, 44, '#ffb060', 70)
    for i, (x, c) in enumerate(((18, '#f0f0e8'), (48, '#c8202a'), (78, '#3aa8c8'))): mask_face(p, x, 16, 8, c, horns='#2a1a14' if i == 1 else None)
    p.rect((8, 70, 88, 92), '#5a3a20'); p.rect((8, 70, 88, 74), '#7a5a3a')
    mask_face(p, 48, 54, 16, '#d8b888'); p.line([(36, 46), (60, 62)], 1, '#a8885a', shade=False)
    p.ellipse((14, 58, 34, 74), '#d8a878'); p.ellipse((62, 58, 82, 74), '#d8a878')
    p.line([(70, 62), (82, 48)], 2, '#c8c8d0'); p.rect((66, 62, 72, 70), '#3a2a20')
    for (x, y) in ((24, 80), (40, 84), (58, 79), (72, 85)): p.arc((x, y, x + 8, y + 6), 180, 360, 1, '#e8c898', shade=False)


def np_billboard(p):
    """THE FLICKERING BILLBOARD: a rooftop billboard on a frame, the girl on it turning her head to look at you, neon round it."""
    night_city(p); p.glow(48, 36, 44, '#ff3a6a', 90)
    for x in (24, 72): p.rect((x - 2, 56, x + 2, 90), '#2a2a34')
    p.line([(20, 90), (76, 56)], 1, '#2a2a34', shade=False); p.line([(76, 90), (20, 56)], 1, '#2a2a34', shade=False)
    p.rect((8, 10, 88, 58), '#1a1030'); p.rect((12, 14, 84, 54), '#ff7ab0', shade=False)
    p.circle(40, 34, 13, '#f8d8c0'); p.ellipse((26, 18, 54, 34), '#2a1a3a'); p.rect((26, 26, 30, 48), '#2a1a3a', shade=False)
    p.circle(44, 34, 2, '#ffffff', shade=False); p.px(45, 34, '#000000'); p.px(44, 34, '#000000')
    p.line([(36, 41), (44, 42)], 1, '#c8204a', shade=False)
    p.rrect((58, 22, 78, 48), 4, '#3ae0ff'); p.rect((62, 18, 74, 24), '#e8e8f0')
    for x in range(10, 88, 6): p.px(x, 11, '#ffd060'); p.px(x + 3, 56, '#ffd060')


def np_brick(p):
    """THE BRICK THAT HITS BACK: a cracked red brick with an angry face, fists of rubble, dust and a little burning cleaver mark."""
    p.glow(48, 48, 44, '#ff5a2a', 80)
    p.rect((18, 30, 78, 70), '#a83a24'); p.rect((18, 30, 78, 34), '#c85a3a', shade=False)
    for (x0, y0) in ((30, 44), (50, 40), (40, 56)): p.circle(x0, y0, 2, '#7a2a1a', shade=False)
    p.line([(48, 30), (44, 44), (52, 52), (46, 70)], 1, '#3a0a06', shade=False)
    p.poly([(28, 46), (40, 42), (40, 48)], '#07060e', shade=False); p.poly([(68, 46), (56, 42), (56, 48)], '#07060e', shade=False)
    p.px(36, 45, '#ff3a1a'); p.px(60, 45, '#ff3a1a')
    p.rect((36, 58, 60, 62), '#07060e', shade=False)
    p.circle(10, 54, 8, '#8a3a24'); p.circle(86, 50, 8, '#8a3a24')
    for (x, y) in ((6, 76), (20, 82), (76, 80), (88, 72)): p.rect((x, y, x + 5, y + 4), '#7a2a1a')
    p.line([(26, 20), (70, 20)], 2, '#ffd060')


def np_searchlight(p):
    """THE SEARCHLIGHT: a big rooftop searchlight swinging its beam through the dark, catching something with eyes in it."""
    night_city(p, '#3ae0ff')
    p.poly([(52, 58), (96, 4), (96, 36)], '#e8f0ff', shade=False)
    p.circle(84, 22, 4, '#07060e', shade=False); p.px(82, 21, '#ff2a2a'); p.px(86, 21, '#ff2a2a')
    p.rect((30, 66, 62, 74), '#3a3a44'); p.rect((40, 74, 52, 92), '#2a2a34')
    p.ellipse((34, 40, 66, 70), '#5a5a68'); p.ellipse((42, 46, 62, 66), '#fff8d0'); p.spark(54, 52, '#ffffff', 2)


def np_swords(p):
    """THE THIRTY SWORDS: a fan of black demon blades with red-hot edges and eye guards, all pointing at you."""
    p.glow(48, 50, 46, '#ff2a2a', 90)
    import math as _m
    for i in range(9):
        a = _m.pi * (0.1 + i * 0.1); x0, y0 = 48 + _m.cos(a) * 14, 70 - _m.sin(a) * 14; x1, y1 = 48 + _m.cos(a) * 44, 70 - _m.sin(a) * 44
        p.line([(x0, y0), (x1, y1)], 3, '#1a1420'); p.line([(x0, y0), (x1, y1)], 1, '#ff3a3a', shade=False)
        p.circle(x0, y0, 3, '#d4a43a'); p.px(x0, y0, '#ff2a2a')
    p.circle(48, 72, 6, '#ff3a3a'); p.circle(48, 72, 3, '#fff0a0', shade=False)


def np_fourth(p):
    """THE FOURTH MASK: the bone-white cracked mask with red light in its cracks, its three eyes, a whisper of smoke."""
    p.glow(48, 46, 46, '#ff2a2a', 110)
    p.ellipse((20, 14, 76, 86), '#e8e0d0')
    for (pts) in ([(48, 14), (42, 34), (52, 48), (46, 70)], [(70, 30), (58, 42), (64, 56)], [(26, 44), (36, 52), (30, 64)]): p.line(pts, 2, '#ff2a2a', shade=False)
    p.poly([(28, 42), (42, 40), (40, 48)], '#07060e', shade=False); p.poly([(68, 42), (54, 40), (56, 48)], '#07060e', shade=False)
    p.px(36, 44, '#ff3a1a'); p.px(60, 44, '#5ab8ff')
    p.ellipse((44, 22, 52, 34), '#07060e', shade=False); p.px(48, 28, '#b06aff')
    p.rect((34, 62, 62, 68), '#07060e', shade=False)
    for x in range(36, 62, 4): p.poly([(x, 62), (x + 2, 66), (x + 4, 62)], '#f0f0f0', shade=False)
    for (x, y) in ((60, 8), (66, 4), (72, 10)): p.circle(x, y, 2, '#3a0a0a')


def dm_candle(p):
    """THE OFRENDA CANDLE: a tall candle on an ofrenda step with marigolds and a sugar skull, its flame lighting the dark road."""
    p.glow(48, 30, 44, '#ffd060', 110)
    p.rect((6, 72, 90, 92), '#6a2a5a'); p.rect((6, 72, 90, 76), '#ff4a8a', shade=False)
    p.rect((40, 34, 56, 74), '#f4ecdc'); p.ellipse((40, 30, 56, 38), '#fff8e8')
    p.poly([(48, 6), (42, 24), (48, 32), (54, 24)], '#ffb030'); p.poly([(48, 14), (45, 25), (48, 30), (51, 25)], '#fff0a0', shade=False)
    for (x, y) in ((16, 66), (26, 70), (70, 68), (80, 66)):
        for k in range(5): p.circle(x + _cos(k) * 4, y + _sin(k) * 4, 3, '#ff9a1a')
        p.circle(x, y, 2, '#ffd040', shade=False)
    p.circle(70, 54, 8, '#f8f0e0'); p.px(67, 52, '#07060e'); p.px(73, 52, '#07060e'); p.px(70, 49, '#ff4a8a'); p.rect((67, 57, 73, 58), '#3ad8c8', shade=False)


def _cos(k): return math.cos(k * 1.256)
def _sin(k): return math.sin(k * 1.256)


def dm_xolo(p):
    """THE XOLO WHO WAITS: a lean hairless spirit dog, dark grey with turquoise painted markings, glowing eyes, mid-leap."""
    p.glow(48, 50, 42, '#3ad8c8', 90)
    p.ellipse((22, 40, 70, 62), '#3a3a44')
    for x in (28, 38, 58, 66): p.line([(x, 58), (x - 4, 80)], 3, '#3a3a44')
    p.line([(68, 44), (88, 30)], 3, '#3a3a44')
    p.ellipse((12, 28, 36, 46), '#3a3a44'); p.poly([(14, 30), (12, 12), (22, 28)], '#3a3a44'); p.poly([(30, 30), (34, 12), (24, 28)], '#3a3a44')
    p.px(20, 36, '#ffd040'); p.px(28, 36, '#ffd040'); p.poly([(8, 40), (14, 38), (14, 42)], '#2a2a34')
    for (x, y) in ((34, 46), (46, 44), (58, 48)): p.circle(x, y, 2, '#3ad8c8', shade=False)
    p.line([(30, 52), (60, 54)], 1, '#ff9a1a', shade=False)


def dm_picado(p):
    """THE PAPEL PICADO: three strings of cut-paper flags in bright colours, the skulls cut out of them, fluttering."""
    p.glow(48, 48, 44, '#ffd040', 60)
    for r in range(3):
        y = 14 + r * 26; p.line([(2, y), (48, y + 6), (94, y)], 1, '#3a2a20', shade=False)
        for i in range(4):
            x = 6 + i * 22; c = PICADO[(i + r) % 5]
            p.poly([(x, y + 1), (x + 18, y + 1), (x + 18, y + 18), (x + 9, y + 22), (x, y + 18)], c)
            p.rect((x + 4, y + 6, x + 7, y + 9), '#07060e', shade=False); p.rect((x + 11, y + 6, x + 14, y + 9), '#07060e', shade=False); p.rect((x + 6, y + 13, x + 12, y + 14), '#07060e', shade=False)


def dm_mariachi(p):
    """THE LAST MARIACHI: a skeleton in a black charro jacket with silver studs and a wide sombrero, playing a guitar."""
    p.glow(48, 40, 44, '#c8c8d8', 70)
    p.ellipse((6, 10, 90, 30), '#1a1a22'); p.ellipse((30, 2, 66, 22), '#1a1a22'); p.line([(8, 22), (88, 22)], 1, '#c8c8d8', shade=False)
    p.circle(48, 34, 11, '#f0ece0'); p.circle(44, 33, 3, '#07060e', shade=False); p.circle(52, 33, 3, '#07060e', shade=False); p.rect((44, 40, 52, 42), '#07060e', shade=False)
    p.rect((32, 46, 64, 84), '#1a1a22')
    for y in range(50, 82, 6): p.px(34, y, '#e8e8f0'); p.px(62, y, '#e8e8f0')
    p.ellipse((34, 58, 66, 88), '#c8882a'); p.circle(50, 72, 4, '#3a1a0a', shade=False); p.line([(56, 66), (86, 40)], 3, '#5a3a1a')
    p.line([(30, 60), (40, 72)], 2, '#f0ece0'); p.line([(66, 60), (74, 52)], 2, '#f0ece0')


def dm_luchador(p):
    """THE MASKED LUCHADOR: a huge skeleton wrestler in a bright mask with flame shapes, a title belt, flexing."""
    p.glow(48, 50, 46, '#ff4a8a', 80)
    p.ellipse((30, 8, 66, 44), '#3ad8c8'); p.poly([(36, 14), (48, 4), (60, 14), (48, 22)], '#ffd040')
    p.ellipse((34, 22, 46, 30), '#ffffff'); p.ellipse((50, 22, 62, 30), '#ffffff'); p.px(40, 26, '#07060e'); p.px(56, 26, '#07060e')
    p.rect((42, 34, 54, 38), '#07060e', shade=False)
    p.ellipse((22, 42, 74, 76), '#f0ece0')
    for y in (50, 56, 62): p.line([(34, y), (62, y)], 1, '#b8b0a0', shade=False)
    p.circle(14, 44, 9, '#f0ece0'); p.circle(82, 44, 9, '#f0ece0'); p.line([(14, 52), (24, 60)], 4, '#f0ece0'); p.line([(82, 52), (72, 60)], 4, '#f0ece0')
    p.rect((26, 70, 70, 80), '#d4a43a'); p.ellipse((40, 68, 56, 82), '#ffe07a'); p.px(48, 75, '#c81e2a')


def dm_loteria(p):
    """THE LOTERÍA CALLER: three big bordered cards fanned out - a rooster, a moon, a heart - with a skeleton hand holding them."""
    p.glow(48, 44, 46, '#ffd040', 70)
    for i, (x, rot, c) in enumerate(((22, -6, '#ff4a4a'), (48, 0, '#3a6ad8'), (74, 6, '#ff4a8a'))):
        p.poly([(x - 14 + rot, 14), (x + 14 + rot, 14 - rot), (x + 14 - rot, 70), (x - 14 - rot, 70 + rot)], '#f8f0dc')
        p.rect((x - 10, 20, x + 10, 60), c, shade=False)
    p.circle(22, 40, 6, '#ffd040'); p.poly([(22, 30), (18, 26), (26, 26)], '#ff2a2a')
    p.circle(48, 40, 8, '#fff0a0'); p.circle(52, 37, 7, '#3a6ad8', shade=False)
    p.poly([(68, 36), (74, 32), (80, 36), (74, 48)], '#ff2a4a')
    for x in range(30, 66, 8): p.line([(x, 92), (x + 2, 74)], 3, '#f0ece0')


def dm_alebrije(p):
    """THE JAGUAR ALEBRIJE: a winged spirit jaguar painted in every colour - orange spots, turquoise wings, a flame tail."""
    p.glow(48, 48, 46, '#ff7a1a', 90)
    p.poly([(40, 40), (6, 10), (22, 44)], '#3ad8c8'); p.poly([(56, 40), (90, 10), (74, 44)], '#3ad8c8')
    for (x, y) in ((14, 18), (20, 28), (82, 18), (76, 28)): p.circle(x, y, 2, '#ff4a8a', shade=False)
    p.ellipse((24, 40, 74, 70), '#ffb030')
    for (x, y) in ((32, 50), (44, 46), (56, 52), (66, 48), (40, 60), (60, 62)): p.circle(x, y, 3, '#b05aff', shade=False)
    for x in (30, 40, 58, 68): p.line([(x, 66), (x, 84)], 4, '#ffb030')
    p.ellipse((12, 34, 38, 58), '#ffb030'); p.poly([(16, 38), (14, 26), (24, 36)], '#ff4a8a'); p.poly([(32, 38), (36, 26), (28, 36)], '#ff4a8a')
    p.px(20, 44, '#3ad8c8'); p.px(30, 44, '#3ad8c8'); p.poly([(18, 50), (24, 54), (30, 50)], '#07060e', shade=False)
    p.poly([(72, 54), (90, 48), (84, 60), (94, 66), (80, 66)], '#ff4a1a')


def dm_harvest(p):
    """THE SCARECROW OF THE LAST HARVEST: a scarecrow in a straw hat and plaid shirt on a pole in tall corn, crows round it."""
    p.glow(48, 40, 44, '#ffa020', 70)
    for x in range(4, 96, 10): p.line([(x, 96), (x + 2, 58)], 2, '#6a8a2a'); p.ellipse((x - 2, 52, x + 6, 66), '#d8b040')
    p.rect((46, 30, 50, 96), '#5a3a20'); p.line([(18, 40), (78, 40)], 3, '#5a3a20')
    p.rect((32, 36, 64, 62), '#c83a2a'); p.line([(32, 46), (64, 46)], 1, '#7a1a10', shade=False); p.line([(48, 36), (48, 62)], 1, '#7a1a10', shade=False)
    p.circle(48, 24, 10, '#d8c090'); p.px(44, 22, '#07060e'); p.px(52, 22, '#07060e'); p.line([(43, 28), (53, 28)], 1, '#07060e', shade=False)
    p.ellipse((28, 12, 68, 20), '#e8c860'); p.ellipse((38, 4, 58, 16), '#e8c860')
    for (x, y) in ((14, 30), (82, 26), (76, 10)): p.poly([(x - 5, y), (x, y - 3), (x + 5, y), (x, y + 2)], '#1a1a22')


def dm_trajinera(p):
    """THE BOATMAN OF THE MARIGOLDS: a flower-covered boat with MARIA on its arch on a river of petals, a skeleton poling it."""
    p.glow(48, 44, 46, '#ffa020', 70)
    p.rect((0, 72, 96, 96), '#2a1a3a', shade=False)
    for i in range(30): p.circle((i * 13) % 96, 76 + (i * 7) % 18, 2, '#ff9a1a' if i % 2 else '#ffc040', shade=False)
    p.poly([(8, 62), (88, 62), (78, 76), (18, 76)], '#3ad8c8'); p.rect((14, 62, 82, 66), '#ff4a8a', shade=False)
    p.arc((24, 22, 72, 70), 180, 360, 4, '#ffd040')
    for k in range(9): p.circle(24 + k * 6, 46 - abs(4 - k) * 4 + 2, 3, PICADO[k % 5])
    word(p, 36, 30, 'MARIA', '#ffffff')
    p.circle(80, 40, 6, '#f0ece0'); p.line([(80, 46), (80, 62)], 3, '#1a1a22'); p.line([(70, 16), (92, 90)], 2, '#7a5a3a')


def dm_catrina(p):
    """THE LADY OF MARIGOLDS: an elegant skeleton lady in a huge marigold-laden hat, painted calavera face, lace collar."""
    p.glow(48, 44, 46, '#ff4a8a', 100)
    p.ellipse((2, 18, 94, 40), '#2a1a3a'); p.ellipse((20, 4, 76, 30), '#2a1a3a')
    for k in range(9): p.circle(14 + k * 9, 20 + (k % 2) * 4, 4, '#ff9a1a' if k % 3 else '#ff4a8a'); p.circle(14 + k * 9, 20 + (k % 2) * 4, 1, '#ffd040', shade=False)
    p.ellipse((32, 30, 64, 64), '#f8f4ec')
    p.circle(41, 44, 5, '#07060e', shade=False); p.circle(55, 44, 5, '#07060e', shade=False)
    for a in range(6): p.px(41 + _cos(a) * 7, 44 + _sin(a) * 7, '#ff4a8a'); p.px(55 + _cos(a) * 7, 44 + _sin(a) * 7, '#3ad8c8')
    p.poly([(46, 50), (50, 50), (48, 54)], '#07060e', shade=False); p.rect((40, 57, 56, 59), '#07060e', shade=False)
    for x in range(41, 56, 3): p.px(x, 56, '#07060e'); p.px(x, 60, '#07060e')
    p.poly([(20, 70), (76, 70), (88, 96), (8, 96)], '#b81e3a')
    for x in range(22, 76, 6): p.circle(x, 70, 3, '#f8f4ec')


def sz_popup(p):
    """THE POP-UP THAT WON'T CLOSE: a stack of pop-up windows, a flashing YOU WIN! banner and a cursor clicking an X that doesn't work."""
    p.glow(48, 48, 44, '#3aff6a', 60)
    for i, (x, y) in enumerate(((8, 10), (20, 22), (32, 34))):
        p.rect((x, y, x + 56, y + 40), '#d8d8d8'); p.rect((x, y, x + 56, y + 8), '#1a3a8a' if i < 2 else '#c81e1e', shade=False); p.rect((x + 48, y + 1, x + 54, y + 7), '#e8e8e8', shade=False)
    word(p, 40, 52, 'WIN!', '#c81e1e', 2)
    p.poly([(78, 40), (78, 58), (82, 54), (86, 62), (89, 60), (85, 52), (91, 52)], '#ffffff')


def sz_ransom(p):
    """THE RANSOM NOTE: a red window with a padlock, a countdown and a skull, files chained shut behind it."""
    p.glow(48, 48, 46, '#ff2a2a', 90)
    for (x, y) in ((10, 64), (24, 70), (70, 66)): p.rect((x, y, x + 14, y + 18), '#e8d8a0'); p.line([(x - 2, y + 8), (x + 16, y + 10)], 2, '#8a8a94')
    p.rect((14, 8, 82, 60), '#c81e1e'); p.rect((14, 8, 82, 16), '#7a0a0a', shade=False)
    p.rrect((38, 26, 58, 44), 3, '#ffd040'); p.arc((40, 16, 56, 34), 180, 360, 3, '#c8c8d0'); p.rect((47, 32, 49, 38), '#07060e', shade=False)
    word(p, 30, 48, '00:13', '#ffffff')


def sz_trojan(p):
    """THE FREE GIFT: a wrapped present with a big bow, the lid lifting and red eyes and a glowing axe edge inside."""
    p.glow(48, 50, 44, '#ff2a2a', 80)
    p.rect((18, 46, 78, 88), '#3ab84a'); p.rect((44, 46, 52, 88), '#ffd040', shade=False)
    p.poly([(14, 30), (82, 22), (84, 34), (16, 42)], '#4ad85a'); p.poly([(44, 26), (52, 25), (54, 37), (46, 38)], '#ffd040', shade=False)
    p.ellipse((30, 12, 48, 28), '#ffd040'); p.ellipse((50, 10, 68, 26), '#ffd040')
    p.rect((20, 40, 76, 48), '#07060e', shade=False); p.px(36, 44, '#ff2a2a'); p.px(42, 44, '#ff2a2a')
    p.line([(58, 44), (74, 38)], 2, '#3ae0ff', shade=False)
    word(p, 24, 64, 'FREE', '#07060e')


def sz_pixel(p):
    """THE DEAD PIXEL: a big glowing screen with one black square on it - and the square has two tiny eyes."""
    p.glow(48, 48, 44, '#5ab8ff', 70)
    p.rect((8, 10, 88, 72), '#2a2e2a'); p.rect((14, 16, 82, 66), '#3a8ad8', shade=False)
    for y in range(16, 66, 3): p.line([(14, y), (82, y)], 1, '#2a6ab8', shade=False)
    p.rect((52, 28, 62, 38), '#000000', shade=False); p.px(55, 32, '#ffffff'); p.px(59, 32, '#ffffff')
    p.rect((40, 72, 56, 82), '#2a2e2a'); p.rect((28, 82, 68, 88), '#2a2e2a')


def sz_bluescreen(p):
    """THE BLUE SCREEN: a monitor full of blue with a sad face and lines of white text, cracks spreading from its middle."""
    p.glow(48, 48, 46, '#3a6ad8', 100)
    p.rect((6, 8, 90, 74), '#1a1e1a'); p.rect((12, 14, 84, 68), '#1a3ad8', shade=False)
    word(p, 18, 20, ':(', '#ffffff', 3)
    for y in (40, 46, 52, 58): p.line([(18, y), (18 + (y * 7) % 50 + 20, y)], 1, '#e8e8ff', shade=False)
    p.line([(60, 30), (70, 40), (64, 50), (76, 58)], 1, '#ffffff', shade=False)
    p.rect((40, 74, 56, 84), '#1a1e1a'); p.rect((26, 84, 70, 90), '#1a1e1a')


def sz_spam(p):
    """THE SPAM BOT: three grinning envelopes with little legs marching out of a mail slot, HOT! stamped on them."""
    p.glow(48, 48, 44, '#3aff6a', 70)
    for i, (x, y) in enumerate(((10, 30), (36, 44), (62, 26))):
        p.rect((x, y, x + 26, y + 18), '#e8e8e8'); p.poly([(x, y), (x + 13, y + 10), (x + 26, y)], '#c8c8c8')
        p.px(x + 8, y + 12, '#07060e'); p.px(x + 18, y + 12, '#07060e'); p.line([(x + 8, y + 15), (x + 18, y + 15)], 1, '#c81e1e', shade=False)
        p.line([(x + 6, y + 18), (x + 4, y + 26)], 1, '#07060e', shade=False); p.line([(x + 20, y + 18), (x + 22, y + 26)], 1, '#07060e', shade=False)
        p.circle(x + 22, y + 4, 3, '#c81e1e')
    p.rect((20, 80, 76, 90), '#2a2e2a'); p.rect((26, 83, 70, 86), '#07060e', shade=False)


def sz_recycle(p):
    """THE FULL RECYCLE BIN: an overflowing wire bin of crumpled files and broken icons, an arrow of light pulling them back out."""
    p.glow(48, 50, 44, '#3aff6a', 70)
    p.poly([(22, 40), (74, 40), (68, 90), (28, 90)], '#8a9a94')
    for x in range(28, 72, 8): p.line([(x, 42), (x + 2, 88)], 1, '#5a6a64', shade=False)
    for (x, y, c) in ((32, 30, '#f0e8d0'), (46, 24, '#e8d8a0'), (60, 30, '#f0e8d0'), (40, 36, '#3a8ad8'), (56, 36, '#ffd040')): p.circle(x, y, 7, c)
    p.arc((60, 2, 92, 34), 180, 360, 3, '#3aff6a'); p.poly([(90, 18), (94, 10), (86, 12)], '#3aff6a')


def sz_firewall(p):
    """THE BURNING FIREWALL: a brick wall of glowing circuit-blocks on fire, green flames turning red at the top."""
    p.glow(48, 44, 46, '#ff4a1a', 100)
    for r in range(4):
        for c in range(5):
            x = 4 + c * 18 + (9 if r % 2 else 0); y = 56 + r * 10
            if x < 90: p.rect((x, y, x + 16, y + 8), '#2a3a2a'); p.line([(x + 2, y + 4), (x + 12, y + 4)], 1, '#3aff6a', shade=False)
    for i in range(8):
        x = 8 + i * 11; h = 26 + (i * 13) % 22
        p.poly([(x - 6, 58), (x, 58 - h), (x + 6, 58)], '#ff4a1a'); p.poly([(x - 3, 58), (x, 58 - h * 0.6), (x + 3, 58)], '#ffd040', shade=False)


def sz_missing(p):
    """THE MISSING FILE: a folder lying open and empty, a dashed outline of YOU where the file should be, a ? over it."""
    p.glow(48, 48, 44, '#b48aff', 70)
    p.poly([(10, 50), (36, 50), (42, 56), (86, 56), (86, 88), (10, 88)], '#e8c060'); p.poly([(14, 60), (90, 60), (82, 90), (8, 90)], '#f8d870')
    for k in range(0, 24, 3): p.px(40 + k % 6, 14 + k, '#ffffff'); p.px(56 - k % 6, 14 + k, '#ffffff')
    for y in range(12, 50, 4): p.px(36, y, '#ffffff'); p.px(60, y, '#ffffff')
    p.circle(48, 18, 6, '#1a1430'); p.px(46, 17, '#ffd23f'); p.px(50, 17, '#ffd23f')
    word(p, 66, 10, '404', '#ff2a2a')


def sz_choir(p):
    """THE HOLLOW CHOIR: a row of dead monitors with mouths open singing one broken note, a red waveform tearing across them."""
    p.glow(48, 48, 46, '#ff2a2a', 100)
    for i, x in enumerate((6, 34, 62)):
        y = 24 + (i % 2) * 8; p.rect((x, y, x + 26, y + 22), '#1a1e1a'); p.rect((x + 3, y + 3, x + 23, y + 19), '#200404', shade=False)
        p.px(x + 8, y + 8, '#ff2a2a'); p.px(x + 17, y + 8, '#ff2a2a'); p.ellipse((x + 9, y + 11, x + 17, y + 17), '#ff2a2a', shade=False)
        p.rect((x + 10, y + 22, x + 16, y + 30), '#1a1e1a')
    p.line([(2, 72), (14, 64), (22, 80), (34, 60), (46, 84), (58, 58), (70, 78), (82, 62), (94, 72)], 2, '#ff2a2a', shade=False)


ART += [np_carver, np_billboard, np_brick, np_searchlight, np_swords, np_fourth,
        dm_candle, dm_xolo, dm_picado, dm_mariachi, dm_luchador, dm_loteria, dm_alebrije, dm_harvest, dm_trajinera, dm_catrina,
        sz_popup, sz_ransom, sz_trojan, sz_pixel, sz_bluescreen, sz_spam, sz_recycle, sz_firewall, sz_missing, sz_choir]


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

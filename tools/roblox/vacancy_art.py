"""The secret boss VACANCY, THE MANAGER OF EVERY LEVEL (Roblox version of Operation REBIRTH): his arena THE FRONT DESK -
AFTER HOURS and every picture of him, drawn in pixel art. Writes:
  roblox/assets/boss_vacancy_sky.png, boss_vacancy_back1/2.png, boss_vacancy_front1.png (the arena),
  roblox/assets/boss_vacancy_p1.png (+ p2..) (his parts, packed), and
  roblox/src/shared/Generated/BossArtVacancy.luau (the arena's platforms / spawns / tiles and each part's place on its
  page and offset from its anchor - the same shape as Generated/BossArt; shared/BossArtAll merges them).
Run:  python3 tools/roblox/vacancy_art.py   (then npm run roblox:plugin; the pages go in art_boss.json)

His look: a towering hotel manager the Backrooms grew. A crown of buzzing fluorescent tubes; for a face a glowing red
EXIT sign whose letters make his expressions; a suit of yellow Backrooms wallpaper with dark lapels, a red tie, a name
tag (HELLO MY NAME IS VACANCY) and a ring of brass room keys at his belt; arms of orange extension cord ending in
light-switch-plate hands; his legs dissolve into noclip static. The master KEYCARD in his chest is his heart.
"""
import json
import math
import os
import random
from PIL import Image, ImageDraw

ROOT = os.path.join(os.path.dirname(__file__), '..', '..')
OUT = os.path.join(ROOT, 'roblox', 'assets')
GEN = os.path.join(ROOT, 'roblox', 'src', 'shared', 'Generated', 'BossArtVacancy.luau')
os.makedirs(OUT, exist_ok=True)


def C(h, a=255):
    """0xRRGGBB -> RGBA."""
    return ((h >> 16) & 255, (h >> 8) & 255, h & 255, a)


def mix(a, b, k):
    return tuple(int(a[i] + (b[i] - a[i]) * k) for i in range(3)) + (a[3] if len(a) > 3 else 255,)


BAYER = [[0, 8, 2, 10], [12, 4, 14, 6], [3, 11, 1, 9], [15, 7, 13, 5]]


def dith(k, x, y):
    return k * 16 > BAYER[y % 4][x % 4] + 0.5


# ---- a 3x5 pixel font (caps, digits, a few marks)
FONT = {
    'A': ['010', '101', '111', '101', '101'], 'B': ['110', '101', '110', '101', '110'], 'C': ['011', '100', '100', '100', '011'],
    'D': ['110', '101', '101', '101', '110'], 'E': ['111', '100', '110', '100', '111'], 'F': ['111', '100', '110', '100', '100'],
    'G': ['011', '100', '101', '101', '011'], 'H': ['101', '101', '111', '101', '101'], 'I': ['111', '010', '010', '010', '111'],
    'K': ['101', '101', '110', '101', '101'], 'L': ['100', '100', '100', '100', '111'], 'M': ['101', '111', '111', '101', '101'],
    'N': ['110', '101', '101', '101', '101'], 'O': ['111', '101', '101', '101', '111'], 'P': ['110', '101', '110', '100', '100'],
    'R': ['110', '101', '110', '101', '101'], 'S': ['011', '100', '010', '001', '110'], 'T': ['111', '010', '010', '010', '010'],
    'U': ['101', '101', '101', '101', '111'], 'V': ['101', '101', '101', '101', '010'], 'W': ['101', '101', '111', '111', '101'],
    'X': ['101', '101', '010', '101', '101'], 'Y': ['101', '101', '010', '010', '010'], 'Z': ['111', '001', '010', '100', '111'],
    ' ': ['000', '000', '000', '000', '000'], '!': ['1', '1', '1', '0', '1'], '?': ['110', '001', '010', '000', '010'],
    '.': ['0', '0', '0', '0', '1'], '-': ['000', '000', '111', '000', '000'], '0': ['111', '101', '101', '101', '111'],
}


class Pic:
    """A transparent picture to draw on in pixels."""

    def __init__(self, w, h):
        self.im = Image.new('RGBA', (w, h), (0, 0, 0, 0))
        self.d = ImageDraw.Draw(self.im)
        self.w, self.h = w, h

    def put(self, x, y, c):
        x, y = int(x), int(y)
        if 0 <= x < self.w and 0 <= y < self.h:
            if len(c) > 3 and c[3] < 255:
                o = self.im.getpixel((x, y))
                a = c[3] / 255
                na = a + o[3] / 255 * (1 - a)
                if na <= 0:
                    return
                c = tuple(int((c[i] * a + o[i] * o[3] / 255 * (1 - a)) / na) for i in range(3)) + (int(na * 255),)
            self.im.putpixel((x, y), c)

    def rect(self, x1, y1, x2, y2, c):
        if len(c) > 3 and c[3] < 255:
            for y in range(int(y1), int(y2)):
                for x in range(int(x1), int(x2)):
                    self.put(x, y, c)
        else:
            self.d.rectangle([int(x1), int(y1), int(x2) - 1, int(y2) - 1], fill=c)

    def ell(self, x1, y1, x2, y2, c):
        self.d.ellipse([int(x1), int(y1), int(x2), int(y2)], fill=c)

    def poly(self, pts, c):
        self.d.polygon([(int(x), int(y)) for x, y in pts], fill=c)

    def line(self, x1, y1, x2, y2, c, w=1):
        self.d.line([int(x1), int(y1), int(x2), int(y2)], fill=c, width=w)

    def glow(self, cx, cy, R, c, k=1.0):
        for y in range(int(cy - R), int(cy + R) + 1):
            for x in range(int(cx - R), int(cx + R) + 1):
                d = math.hypot(x - cx, y - cy) / R
                if d < 1 and dith((1 - d) ** 2 * 0.55 * k, x, y):
                    self.put(x, y, c[:3] + (110,))

    def text(self, cx, y, s, c, sc=1):
        widths = [len(FONT.get(ch, FONT[' '])[0]) for ch in s]
        total = sum(w + 1 for w in widths) * sc - sc
        x = cx - total / 2
        for ch, w in zip(s, widths):
            for ry, row in enumerate(FONT.get(ch, FONT[' '])):
                for rx, bit in enumerate(row):
                    if bit == '1':
                        self.rect(x + rx * sc, y + ry * sc, x + rx * sc + sc, y + ry * sc + sc, c)
            x += (w + 1) * sc

    def outline(self, c=C(0x14080c)):
        """A 1-pixel dark outline round everything drawn so far (the game's sprite look)."""
        a = self.im.split()[3].load()
        src = self.im.copy().load()
        for y in range(self.h):
            for x in range(self.w):
                if a[x, y] == 0:
                    for dx, dy in ((1, 0), (-1, 0), (0, 1), (0, -1)):
                        nx, ny = x + dx, y + dy
                        if 0 <= nx < self.w and 0 <= ny < self.h and src[nx, ny][3] > 128:
                            self.im.putpixel((x, y), c)
                            break


# ---------------------------------------------------------------- palette
PAPER, PAPER2, PAPER3, STRIPE = C(0xd8c46a), C(0xc4ae58), C(0x9a8640), C(0xe8d888)
LAPEL, LAPEL2 = C(0x3a2e1e), C(0x2a2016)
TIE, TIE2 = C(0xb0202a), C(0x801820)
CORD, CORD2 = 0xe8781e, 0xffb050
PLATE, PLATE2, PLATE3 = C(0xf0ead6), C(0xcfc8b0), C(0x9a947e)
RED, RED2, REDG = C(0xff2a3a), C(0xb01020), C(0xff6070)
TUBE, TUBE2, TUBEOFF = C(0xf4fff8), C(0xb8f0ff), C(0x6a7a7e)
BRASS, BRASS2 = C(0xe0b040), C(0xa07a20)
INK = C(0x14080c)


def body(fr):
    """His body (150 x 240, anchor at the bottom centre = where his static fades out at floor level): the wallpaper
    suit, lapels, tie, name tag, the keycard pocket, key ring; legs dissolving into noclip static (moves each frame)."""
    W, H = 150, 240
    p = Pic(W, H)
    rr = random.Random(fr * 31 + 7)
    cx = W // 2
    breathe = [0, 1, 1, 2, 1, 1][fr % 6]
    top = 16 + breathe
    # the jacket: wide shoulders, narrowing to the waist, long tails
    p.poly([(cx - 66, top + 10), (cx + 66, top + 10), (cx + 58, top + 30), (cx + 34, 124), (cx + 54, 174), (cx - 54, 174), (cx - 34, 124), (cx - 58, top + 30)], PAPER)
    for x in range(cx - 66, cx + 67):   # wallpaper stripes on the suit
        for y in range(top + 10, 174):
            if (x - cx) % 10 in (0, 1) and p.im.getpixel((x, y))[3]:
                p.put(x, y, STRIPE)
            elif (x + y) % 23 == 0 and p.im.getpixel((x, y))[3]:
                p.put(x, y, PAPER2)
    p.poly([(cx + 20, top + 10), (cx + 66, top + 10), (cx + 58, top + 30), (cx + 34, 124), (cx + 54, 174), (cx + 26, 174)], PAPER2)
    for x in range(cx + 22, cx + 67):   # shading on his right, and a rim of light on his left
        for y in range(top + 10, 174):
            if p.im.getpixel((x, y))[3] and dith(0.25 + (x - cx - 22) / 80, x, y):
                p.put(x, y, PAPER3)
    for y in range(top + 12, 170):
        for x in range(cx - 66, cx - 30):
            if p.im.getpixel((x, y))[3]:
                p.put(x, y, mix(STRIPE, (255, 255, 230, 255), 0.35))
                break
    # ragged coat tails: wallpaper strips hanging and swaying
    for k, tx in enumerate(range(cx - 46, cx + 46, 13)):
        sway = math.sin(fr * 1.05 + k * 1.7) * 3
        ln = 14 + (k * 7) % 12
        p.poly([(tx, 168), (tx + 10, 168), (tx + 8 + sway, 172 + ln), (tx + 2 + sway, 170 + ln)], PAPER2 if k % 2 else PAPER3)
    # a patch where the wallpaper has peeled away and there's nothing behind it but the void and stars
    p.poly([(cx - 44, 104), (cx - 22, 98), (cx - 18, 118), (cx - 40, 126)], C(0x07040c))
    for k in range(7):
        p.put(cx - 40 + (k * 5) % 18, 104 + (k * 7) % 18, C(0xe8f0ff) if k % 2 else C(0x8a6aff))
    p.poly([(cx - 22, 98), (cx - 14, 92), (cx - 12, 112), (cx - 18, 118)], STRIPE)   # the curled flap
    # noclip cracks: jagged lines of cold light splitting the suit
    for (pts, k) in (([(cx + 44, 60), (cx + 36, 72), (cx + 40, 84), (cx + 30, 100)], 0), ([(cx - 10, 140), (cx - 2, 150), (cx - 8, 162)], 1)):
        on = (fr + k) % 3 != 2
        for (a_, b_) in zip(pts, pts[1:]):
            p.line(a_[0], a_[1], b_[0], b_[1], C(0x5ad0ff) if on else C(0x2a6a8a), 2)
            p.line(a_[0] + 1, a_[1], b_[0] + 1, b_[1], C(0xeaffff) if on else C(0x3a8aaa), 1)
    # lapels, the shirt, the tie
    p.poly([(cx - 22, top + 8), (cx + 22, top + 8), (cx + 6, 100), (cx - 6, 100)], C(0xf0ead6))
    p.poly([(cx - 24, top + 8), (cx - 6, 100), (cx - 18, 100), (cx - 34, top + 30)], LAPEL)
    p.poly([(cx + 24, top + 8), (cx + 6, 100), (cx + 18, 100), (cx + 34, top + 30)], LAPEL2)
    p.poly([(cx - 5, top + 12), (cx + 5, top + 12), (cx + 7, 86), (cx, 96), (cx - 7, 86)], TIE)
    p.line(cx + 3, top + 14, cx + 5, 86, TIE2)
    # the name tag
    p.rect(cx + 26, top + 38, cx + 52, top + 54, C(0xfafafa))
    p.rect(cx + 26, top + 38, cx + 52, top + 43, C(0xd82030))
    p.text(cx + 39, top + 47, 'VACANCY' if False else 'VCNCY', INK)
    # the keycard pocket (his heart sits here: drawn as its own part when exposed)
    p.rect(cx - 50, top + 40, cx - 28, top + 46, LAPEL)
    p.rect(cx - 46, top + 34, cx - 34, top + 41, C(0x5ad0ff))
    # belt and the ring of room keys
    p.rect(cx - 35, 122, cx + 35, 128, LAPEL2)
    p.rect(cx - 6, 121, cx + 6, 129, BRASS)
    kx, ky = cx + 26, 136
    p.d.ellipse([kx - 7, ky - 7, kx + 7, ky + 7], outline=BRASS, width=2)
    for k, ang in enumerate((0.3, 0.9, 1.6, 2.3)):
        a = ang + math.sin(fr * 1.05 + k) * 0.15
        ex, ey = kx + math.cos(a) * 7, ky + math.sin(a) * 7
        fx, fy = kx + math.cos(a) * 18, ky + math.sin(a) * 18
        p.line(ex, ey, fx, fy, BRASS2, 2)
        p.rect(fx - 3, fy - 2, fx + 3, fy + 3, BRASS)
    # shoulder pads made of ceiling tiles, a little crooked
    for (sx, tilt) in ((cx - 72, -2), (cx + 42, 2)):
        p.poly([(sx, top + 6 + tilt), (sx + 30, top + 4 - tilt), (sx + 30, top + 14 - tilt), (sx, top + 16 + tilt)], C(0xe8e2cc))
        p.line(sx, top + 15 + tilt, sx + 30, top + 13 - tilt, C(0xb8b2a0), 2)
        for k in range(4):
            p.put(sx + 4 + k * 7, top + 9, C(0xc8c2ac))
    # shoulders: cord sockets where his arms plug in
    for sx in (cx - 64, cx + 56):
        p.rect(sx, top + 10, sx + 8, top + 22, PLATE2)
        p.rect(sx + 2, top + 13, sx + 3, top + 18, INK)
        p.rect(sx + 5, top + 13, sx + 6, top + 18, INK)
    # the legs: two dark trouser shapes that fall apart into static
    for lx in (cx - 30, cx + 6):
        p.rect(lx, 170, lx + 24, 200, C(0x2a2418))
    for y in range(172, H):
        k = (y - 172) / (H - 172)
        for x in range(cx - 50, cx + 50):
            inside = abs(x - cx) < 46 - k * 12
            if inside and rr.random() < (0.85 - k * 0.8):
                v = rr.random()
                c = C(0x1a1a22) if v < 0.5 else (C(0xe8e8f0) if v < 0.7 else (C(0xd8c46a) if v < 0.85 else C(0x5ad0ff)))
                p.put(x + rr.randint(-int(k * 10), int(k * 10)), y, c)
    for _ in range(6):   # horizontal glitch slices
        y = rr.randint(176, H - 4)
        off = rr.randint(-10, 10)
        for x in range(cx - 40, cx + 40):
            if rr.random() < 0.7:
                p.put(x + off, y, C(0xffffff, 160))
    p.outline()
    return p.im, (-W // 2, -H + 4)


def head(fr, lit=True):
    """His head (130 x 130, anchor = the middle bottom of the sign, where his neck is): a black housing with a red
    EXIT sign glowing in it (his face is drawn over it) and, fanned up behind, five fluorescent tubes that buzz and
    flicker - frame `fr` picks which tubes flicker; `lit` False = all out (LIGHTS OUT)."""
    W, H = 130, 130
    p = Pic(W, H)
    cx, base = W // 2, H - 4
    tubes = [-58, -30, 0, 30, 58]
    for i, deg in enumerate(tubes):
        a = math.radians(deg - 90)
        on = lit and not (fr % 4 == i % 4 and fr % 2 == 1)
        x0, y0 = cx + math.cos(a) * 30, base - 36 + math.sin(a) * 18
        x1, y1 = cx + math.cos(a) * 78, base - 36 + math.sin(a) * 76
        if on:
            for k in range(3):
                p.line(x0, y0, x1, y1, C(0xb8f0ff, 60), 12 - k * 3)
        p.line(x0, y0, x1, y1, TUBE if on else TUBEOFF, 5)
        p.line(x0 + 1, y0, x1 + 1, y1, TUBE2 if on else C(0x4a5a5e), 2)
        for (ex, ey) in ((x0, y0), (x1, y1)):
            p.rect(ex - 3, ey - 3, ex + 3, ey + 3, C(0x8a8a80))
    # the sign housing and its glowing red face plate (blank: the face is its own part)
    p.rect(cx - 36, base - 46, cx + 36, base, C(0x1a1214))
    p.rect(cx - 32, base - 42, cx + 32, base - 4, RED2 if lit else C(0x401016))
    p.rect(cx - 30, base - 40, cx + 30, base - 6, C(0x3a0a10))
    p.rect(cx - 6, base, cx + 6, H, C(0x2a2016))
    p.outline()
    return p.im, (-W // 2, -H + 4)


FACES = {
    'calm': ['E    T', ' X  I ', '      '],
    'mad': ['\\    /', ' EXIT ', '      '],
}


def face(kind):
    """His face (60 x 34, anchor = its centre), lit in the sign: two eyes made of the letters of EXIT and a mouth -
    calm (half-lidded E . T eyes, a flat smile), mad (slanted, EXIT for teeth), stun (x x and OUT OF ORDER scrolling),
    closed (CLOSED), dark (just two burning dots)."""
    W, H = 60, 34
    p = Pic(W, H)
    G = RED if kind != 'stun' else C(0xffb030)
    glow_ = REDG
    if kind == 'calm':   # half-lidded, pleased: two glowing slits with pupils, a thin polite smile
        for ex in (17, 43):   # ^ ^ : smiling eyes
            for dx in range(-6, 7):
                y = 9 + abs(dx) * 0.7
                p.rect(ex + dx, y, ex + dx + 1, y + 2, G)
        for x in range(18, 43):   # a wide, thin, polite smile
            y = 22 + (1 if 21 < x < 39 else 0) + (1 if 25 < x < 35 else 0)
            p.rect(x, y, x + 1, y + 2, G)
    elif kind == 'mad':
        p.line(10, 4, 22, 10, G, 2)
        p.line(50, 4, 38, 10, G, 2)
        p.text(16, 10, 'X', G, 2)
        p.text(44, 10, 'X', G, 2)
        p.rect(14, 22, 46, 30, G)
        p.text(30, 24, 'EXIT', C(0x3a0a10), 1)
    elif kind == 'stun':
        p.text(18, 4, 'X', G, 2)
        p.text(42, 4, 'X', G, 2)
        p.text(30, 20, 'OUT OF', G, 1)
        p.text(30, 26, 'ORDER', G, 1)
    elif kind == 'closed':
        p.text(30, 12, 'CLOSED', C(0xff6070), 1)
    elif kind == 'dark':
        p.rect(14, 12, 20, 18, C(0xffffff))
        p.rect(40, 12, 46, 18, C(0xffffff))
        p.glow(17, 15, 9, C(0xff4050))
        p.glow(43, 15, 9, C(0xff4050))
    if kind != 'dark':
        for y in range(H):
            for x in range(W):
                o = p.im.getpixel((x, y))
                if o[3] and o[:3] == G[:3] and (x + y) % 2 == 0:
                    p.put(x, y, mix(G, (255, 255, 255, 255), 0.3))
    return p.im, (-W // 2, -H // 2)


def hand(kind):
    """A hand (40 x 44, anchor = the wrist, where the cord plugs in): a light-switch plate for a palm, its switch for
    a thumb and three bent cord fingers; 'fist' curls them in, 'open' spreads them."""
    W, H = 40, 44
    p = Pic(W, H)
    p.rect(8, 12, 32, 40, PLATE)
    p.rect(28, 12, 32, 40, PLATE2)
    p.rect(17, 20, 23, 32, PLATE3)
    p.rect(18, 21 if kind == 'open' else 26, 22, 27 if kind == 'open' else 31, C(0xffffff))
    p.rect(19, 14, 21, 16, PLATE3)
    p.rect(19, 36, 21, 38, PLATE3)
    for k, fx in enumerate((10, 18, 26)):
        if kind == 'open':
            p.line(fx + 2, 12, fx - 4 + k * 4, 0, C(CORD), 4)
        else:
            p.line(fx + 2, 12, fx + 2, 6, C(CORD), 4)
            p.line(fx + 2, 6, fx + 6, 10, C(CORD), 4)
    p.rect(16, 40, 24, 44, C(0x5a4a3a))
    p.outline()
    return p.im, (-W // 2, -H + 2)


def door(kind):
    """A hotel room door (64 x 110, anchor = the bottom centre): shut, humming (a green light round its edges, the
    right one) or open (light pouring out)."""
    W, H = 64, 110
    p = Pic(W, H)
    if kind == 'hum':
        for k in range(6):
            p.rect(4 - k, 4 - k, W - 4 + k, H, C(0x5aff8a, 40))
    p.rect(6, 6, W - 6, H, C(0x3a1c10))
    if kind == 'open':
        p.rect(10, 10, W - 10, H, C(0xfff8e0))
        for k in range(10, W - 10, 4):
            p.line(k, 10, k + 8, H, C(0xffffff, 120))
        p.poly([(10, 10), (22, 16), (22, H - 4), (10, H)], C(0x6a3a20))
    else:
        p.rect(10, 10, W - 10, H, C(0x6a3a20))
        p.rect(16, 18, W - 16, 52, C(0x5a3018))
        p.rect(16, 60, W - 16, H - 10, C(0x5a3018))
        p.rect(W - 18, 56, W - 14, 62, BRASS)
        p.rect(24, 22, W - 24, 32, BRASS)
        p.text(W // 2, 25, '???', C(0x3a1c10))
    if kind == 'hum':
        p.rect(10, H - 3, W - 10, H, C(0x5aff8a))
    p.outline()
    return p.im, (-W // 2, -H)


def switch(kind):
    """The giant light switch he hangs from the ceiling to flip a level (80 x 140, anchor = its top, on the cord)."""
    W, H = 80, 140
    p = Pic(W, H)
    p.line(W // 2, 0, W // 2, 24, C(CORD), 4)
    p.rect(10, 24, W - 10, H - 4, PLATE)
    p.rect(W - 16, 24, W - 10, H - 4, PLATE2)
    p.rect(30, 54, 50, 110, PLATE3)
    if kind == 'up':
        p.rect(32, 56, 48, 84, C(0xffffff))
        p.rect(32, 80, 48, 84, PLATE2)
    else:
        p.rect(32, 80, 48, 108, C(0xffffff))
        p.rect(32, 80, 48, 84, PLATE2)
    p.rect(37, 34, 43, 40, PLATE3)
    p.rect(37, H - 22, 43, H - 16, PLATE3)
    p.text(W // 2, 44, 'ON' if kind == 'up' else 'OFF', C(0x6a645a))
    p.outline()
    return p.im, (-W // 2, 0)


def tile():
    """A falling ceiling tile (44 x 14, anchor = centre), stained, a corner broken off."""
    p = Pic(44, 14)
    p.rect(0, 0, 44, 14, C(0xe8e2cc))
    p.rect(0, 11, 44, 14, C(0xb8b2a0))
    for x in range(0, 44, 3):
        p.put(x, 4 + (x % 5), C(0xc8c2ac))
    p.ell(14, 2, 28, 10, C(0xc8b080))
    p.poly([(36, 0), (44, 0), (44, 8)], (0, 0, 0, 0))
    p.outline()
    return p.im, (-22, -7)


def balloon(col):
    """A party balloon bomb (26 x 44, anchor = its centre): a shiny balloon with a lit fuse-string."""
    p = Pic(26, 44)
    p.ell(1, 0, 25, 28, col)
    p.ell(14, 2, 24, 26, mix(col, (0, 0, 0, 255), 0.25))
    p.rect(6, 6, 10, 12, C(0xffffff, 200))
    p.poly([(11, 28), (15, 28), (13, 32)], mix(col, (0, 0, 0, 255), 0.3))
    for y in range(32, 44):
        p.put(13 + int(math.sin(y * 0.6) * 2), y, C(0xf0e8d8))
    p.outline()
    return p.im, (-13, -16)


def heart():
    """The master KEYCARD (44 x 30, anchor = centre), glowing cyan: his heart, exposed when he's OUT OF ORDER."""
    p = Pic(44, 30)
    p.glow(22, 15, 22, C(0x5ad0ff))
    p.rect(6, 5, 38, 25, C(0xeaf8ff))
    p.rect(6, 5, 38, 11, C(0x1a6aa8))
    p.rect(10, 15, 18, 21, BRASS)
    p.text(28, 15, 'ALL', C(0x1a6aa8))
    p.outline()
    return p.im, (-22, -15)


# ---------------------------------------------------------------- the arena: THE FRONT DESK - AFTER HOURS
def arena():
    """The sky (640 x 360: a dark gold void with drifting doors), the room behind him (1400 x 520 from x -700, y -460:
    a grand lobby gone wrong - gold damask walls, an endless key wall, a mezzanine, doors stacked up into the dark, a
    chandelier of fluorescent tubes, the VACANCY sign) and the floor in front (a marble slab and the front desk)."""
    sky = Image.new('RGBA', (640, 360), (0, 0, 0, 255))
    rr = random.Random(9)
    for y in range(360):
        k = y / 360
        for x in range(640):
            c = mix(C(0x0e0806), C(0x3a2410), k)
            if dith(k * 0.5, x, y) and k > 0.5:
                c = mix(c, C(0x5a3a18), 0.4)
            sky.putpixel((x, y), c)
    sd = ImageDraw.Draw(sky)
    for _ in range(26):   # doors floating in the void
        x, y, s = rr.uniform(0, 640), rr.uniform(0, 260), rr.uniform(0.4, 1.0)
        w, h = 14 * s, 24 * s
        sd.rectangle([x, y, x + w, y + h], fill=C(0x2a1a10))
        if rr.random() < 0.3:
            sd.rectangle([x + 2, y + 2, x + w - 2, y + h], fill=C(0xffe8b0))
    sky.save(os.path.join(OUT, 'boss_vacancy_sky.png'))

    W, H, X0, Y0 = 1400, 520, -700, -460
    b = Pic(W, H)
    for y in range(H):
        for x in range(W):
            wy = Y0 + y
            if wy < -60:
                dx, dy = (x % 36) - 18, (y % 44) - 22
                c = C(0x6a4a18) if (abs(dx) + abs(dy * 0.8)) > 12 else C(0x5a3c12)
                if abs(abs(dx) + abs(dy * 0.8) - 12) < 0.9:
                    c = C(0x9a7a30)
                k = min(1, abs(x - W / 2) / (W / 2))
                if dith(k * 0.7, x, y):
                    c = mix(c, C(0x1a0e06), 0.6)
                if wy < -380 and dith((-380 - wy) / 80, x, y):
                    c = C(0x120a04)
                b.im.putpixel((x, y), c)
            else:
                b.im.putpixel((x, y), C(0x2a1a0c))
    # doors stacked up the walls into the dark, some lit
    for row, yy in enumerate((-380, -300, -220)):
        for k in range(14):
            x = 40 + k * 98 + (row % 2) * 49
            if abs(x - W / 2) < 260:
                continue
            b.rect(x, yy - Y0, x + 34, yy - Y0 + 56, C(0x2a1408))
            b.rect(x + 3, yy - Y0 + 3, x + 31, yy - Y0 + 56, C(0xffe0a0) if (k + row) % 5 == 0 else C(0x4a2a14))
            b.rect(x - 4, yy - Y0 + 56, x + 38, yy - Y0 + 60, C(0x9a7a30))
    # the endless key wall behind him
    kx1, kx2 = W / 2 - 250, W / 2 + 250
    b.rect(kx1, -260 - Y0, kx2, -70 - Y0, C(0x3a2010))
    for ky in range(-250, -80, 14):
        for kx in range(int(kx1) + 8, int(kx2) - 8, 12):
            b.line(kx, ky - Y0, kx, ky - Y0 + 7, BRASS2)
            b.rect(kx - 1, ky - Y0 + 7, kx + 2, ky - Y0 + 11, BRASS if (kx + ky) % 7 else C(0x5ad0ff))
    # the chandelier of fluorescent tubes
    cx = W / 2
    b.line(cx, 0, cx, -400 - Y0, C(0x8a8a80), 2)
    for k in range(-4, 5):
        x1, y1 = cx + k * 26, -400 - Y0 + abs(k) * 6
        b.line(x1 - 10, y1, x1 + 10, y1 + 2, TUBE, 4)
        b.glow(x1, y1, 30, C(0xb8f0ff), 0.7)
    # the VACANCY sign, high up, half its letters dead
    b.rect(cx - 120, -440 - Y0, cx + 120, -410 - Y0, C(0x140a0a))
    b.text(cx - 40, -434 - Y0, 'VACANCY', C(0xff3a5a), 3)
    b.text(cx + 70, -434 - Y0, 'NO', C(0x4a1418), 3)
    b.glow(cx - 40, -425 - Y0, 90, C(0xff3a5a), 0.8)
    # marble floor beyond the slab
    for y in range(-60 - Y0, H):
        for x in range(W):
            c = C(0x3a2a1a) if ((x // 40) + (y // 20)) % 2 else C(0x32241a)
            b.im.putpixel((x, y), c)
    b.im.save(os.path.join(OUT, 'boss_vacancy_back1.png'), )
    back = [b.im.crop((0, 0, 1024, H)), b.im.crop((1024, 0, W, H))]
    back[0].save(os.path.join(OUT, 'boss_vacancy_back1.png'))
    back[1].save(os.path.join(OUT, 'boss_vacancy_back2.png'))

    # the slab you fight on and the front desk in front of it (drawn in front of him)
    FW, FH = 700, 130
    f = Pic(FW, FH)
    f.rect(10, 10, FW - 10, 40, C(0xe8dcc0))
    for x in range(10, FW - 10):
        for y in range(10, 40):
            if (x * 3 + y * 7) % 41 == 0:
                f.put(x, y, C(0xc8b890))
    f.rect(10, 10, FW - 10, 13, C(0xfff4d8))
    f.rect(10, 40, FW - 10, 70, C(0x6a3a20))
    for x in range(20, FW - 20, 40):
        f.rect(x, 46, x + 30, 66, C(0x5a3018))
        f.rect(x, 46, x + 30, 48, BRASS2)
    f.rect(10, 70, FW - 10, 76, BRASS)
    for x in range(10, FW - 10):
        for y in range(76, FH):
            if dith(1 - (y - 76) / (FH - 76), x, y):
                f.put(x, y, C(0x2a1a0c))
    f.outline()
    f.im.save(os.path.join(OUT, 'boss_vacancy_front1.png'))
    return dict(sky='boss_vacancy_sky',
                back=[dict(img='boss_vacancy_back1', x=X0, y=Y0, w=1024, h=H), dict(img='boss_vacancy_back2', x=X0 + 1024, y=Y0, w=W - 1024, h=H)],
                front=[dict(img='boss_vacancy_front1', x=-350, y=-10, w=FW, h=FH)])


def pack(parts):
    """Packs the parts onto 1024-wide pages (shelf packing), saves them, returns { name: { img, x, y, w, h, ox, oy } }."""
    order = sorted(parts.items(), key=lambda kv: -kv[1][0].size[1])
    pages, out = [], {}
    page = Image.new('RGBA', (1024, 1024), (0, 0, 0, 0))
    x = y = shelf = 0
    n = 1
    for name, (im, (ox, oy)) in order:
        w, h = im.size
        if x + w > 1024:
            x, y, shelf = 0, y + shelf + 1, 0
        if y + h > 1024:
            pages.append(page)
            page = Image.new('RGBA', (1024, 1024), (0, 0, 0, 0))
            n += 1
            x = y = shelf = 0
        page.alpha_composite(im, (x, y))
        out[name] = dict(img='boss_vacancy_p%d' % n, x=x, y=y, w=w, h=h, ox=ox, oy=oy)
        x += w + 1
        shelf = max(shelf, h)
    pages.append(page)
    for i, pg in enumerate(pages):
        bb = pg.getbbox()
        pg.crop((0, 0, 1024, bb[3] if bb else 1)).save(os.path.join(OUT, 'boss_vacancy_p%d.png' % (i + 1)))
    return out


def lua(v, ind=0):
    """A Python value as Luau."""
    sp = '\t' * ind
    if isinstance(v, dict):
        items = []
        for k, x in v.items():
            key = k if k.isidentifier() else '["%s"]' % k
            items.append('%s\t%s = %s,' % (sp, key, lua(x, ind + 1)))
        return '{\n' + '\n'.join(items) + '\n' + sp + '}'
    if isinstance(v, list):
        return '{ ' + ', '.join(lua(x, ind + 1) for x in v) + ' }'
    if isinstance(v, bool):
        return 'true' if v else 'false'
    if isinstance(v, str):
        return '"%s"' % v
    return repr(round(v, 2)) if isinstance(v, float) else str(v)


def main():
    parts = {}
    for i in range(6):
        parts['body_%d' % i] = body(i)
    for i in range(4):
        parts['head_%d' % i] = head(i)
    parts['head_off'] = head(0, lit=False)
    for k in ('calm', 'mad', 'stun', 'closed', 'dark'):
        parts['face_' + k] = face(k)
    for k in ('fist', 'open'):
        parts['hand_' + k] = hand(k)
    for k in ('shut', 'hum', 'open'):
        parts['door_' + k] = door(k)
    for k in ('up', 'down'):
        parts['switch_' + k] = switch(k)
    parts['tile'] = tile()
    for n, col in (('r', C(0xff5a7a)), ('b', C(0x5ac8ff)), ('y', C(0xffd040))):
        parts['balloon_' + n] = balloon(col)
    parts['heart'] = heart()
    # the menu / card picture: him whole
    pose = Image.new('RGBA', (170, 360), (0, 0, 0, 0))
    bim, (bx, by) = parts['body_1']
    him, (hx, hy) = parts['head_0']
    fim, (fx, fy) = parts['face_calm']
    pose.alpha_composite(bim, (85 + bx, 356 + by))
    neck = 356 + by + 18
    pose.alpha_composite(him, (85 + hx, neck + hy))
    pose.alpha_composite(fim, (85 + fx, neck - 25 + fy))
    parts['pose'] = (pose, (-85, -356))
    placed = pack(parts)
    a = arena()
    data = dict(vacancy=dict(name='THE FRONT DESK - AFTER HOURS',
                             platforms=[dict(x1=-300, x2=300, y=0, solid=True, bottom=60),
                                        dict(x1=-250, x2=-140, y=-100, solid=False), dict(x1=140, x2=250, y=-100, solid=False),
                                        dict(x1=-60, x2=60, y=-196, solid=False)],
                             spawns=[dict(x=-150, y=0), dict(x=150, y=0), dict(x=-60, y=0), dict(x=60, y=0)],
                             sky=a['sky'], back=a['back'], front=a['front'], parts=placed))
    with open(GEN, 'w') as fh:
        fh.write('-- GENERATED by tools/roblox/vacancy_art.py - do not edit by hand.\n'
                 '-- The secret boss VACANCY: his arena and his pictures (same shape as Generated/BossArt; merged by shared/BossArtAll).\n'
                 'return ' + lua(data) + '\n')
    print('vacancy: %d parts, arena + pages written' % len(placed))


main()

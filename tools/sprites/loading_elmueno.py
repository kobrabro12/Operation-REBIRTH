"""DON ELMUENO's three LOADING SCREENS (the boss of THE ROAD TO MICTLAN), one per look:
  elmueno-harvest   THE LAST HARVEST   - his milpa at dusk under a giant striped sun, the corn lit gold at the edges,
                                         his adobe hut, a chapel on the hill, a path of marigolds and candles
  elmueno-fiesta    LA FIESTA          - the cemetery fiesta at night: a full moon, fireworks, rows of papel picado,
                                         string lights, an arch of marigolds over the ofrenda, candlelit graves
  elmueno-mictlan   MICTLAN            - the land of the dead: a black sun in a burning corona, neon lightning, a
                                         stepped temple traced in neon, towers of skulls, the river of souls

Backdrops are painted at 320x180 with loading_screens.py's kit (dithered bands, rays, glows). The heroes come from
his real in-game 3D model (src/stage/elmueno3d.js): tools/sprites/art/elmueno/hero_<id>_model.png is the model alone
on magenta and hero_<id>_glow.png its glow layer on black (both 640x360 screenshots of the running game); here they
are keyed, the glow's bright cores (eye-lights, flames, the neon) baked in, shrunk to pixel-art size, held to a small
palette and outlined. To re-shoot the heroes, render him in the game in the same poses (farmer / luchador / LORD,
pose 'raise', facing left).

Writes public/assets/ui/loading/elmueno-<id>_bg.png + _hero.png. Run after loading_screens.py (which keeps them).
Run:  python3 tools/sprites/loading_elmueno.py [--preview FILE]
"""
import os, sys, math, random
import numpy as np
from PIL import Image, ImageDraw, ImageFilter
sys.path.insert(0, os.path.dirname(__file__))
from loading_screens import bands, dither_blend, rays, glow, to_im, poly, stars, hexc, outline, shadowed, BG_W, BG_H, OUT

ART = os.path.join(os.path.dirname(__file__), 'art/elmueno')
MARI = ['#ff9a1a', '#ffc63a', '#ff7a1a']


# ---------------------------------------------------------------------------------------------- shared bits
def marigolds(d, x, y, n, spread, seed, big=False):
    """A cluster of marigold blossoms (orange and gold dots with a darker heart)."""
    r = random.Random(seed)
    for _ in range(n):
        px, py = x + r.uniform(-spread, spread), y + r.uniform(-spread * 0.4, spread * 0.4)
        s = 2 if big and r.random() < 0.5 else 1
        d.ellipse((px - s, py - s, px + s, py + s), fill=hexc(r.choice(MARI)))
        d.point((px, py), fill=hexc('#c84a0a'))


def candle(d, a, x, y, h=6, k=1.0):
    """A candle with its flame and a glow round it (glow painted into the array a)."""
    glow(a, x, y - h - 2, 9 * k, '#ffb84a', 0.55)
    d.rectangle((x - 1, y - h, x + 1, y), fill=hexc('#fff0d0'))
    d.point((x, y - h - 1), fill=hexc('#ffe070')); d.point((x, y - h - 2), fill=hexc('#ffffff')); d.point((x, y - h - 3), fill=hexc('#ff9a3a'))


def papel(d, x0, x1, y, sag, cols, seed, w=9, h=11):
    """A string of papel picado: a sagging line with cut-paper flags hanging off it, each with a little cut pattern."""
    r = random.Random(seed); n = int((x1 - x0) / (w + 3))
    pts = [(x0 + (x1 - x0) * i / 40, y + sag * math.sin(math.pi * i / 40)) for i in range(41)]
    d.line(pts, fill=hexc('#2a1a3a'), width=1)
    for i in range(n):
        u = (i + 0.5) / n; fx = x0 + (x1 - x0) * u - w / 2; fy = y + sag * math.sin(math.pi * u) + 1
        c = cols[i % len(cols)]; d.rectangle((fx, fy, fx + w, fy + h), fill=hexc(c))
        for k in range(0, w, 2): d.point((fx + k + 1, fy + h), fill=hexc(c))                     # (the fringe at the bottom)
        pat = r.randrange(3)
        dark = '#1a0a2a'
        if pat == 0: d.ellipse((fx + 2, fy + 3, fx + w - 2, fy + h - 3), outline=hexc(dark))
        elif pat == 1: d.point((fx + 3, fy + 4), fill=hexc(dark)); d.point((fx + w - 3, fy + 4), fill=hexc(dark)); d.line((fx + 3, fy + 7, fx + w - 3, fy + 7), fill=hexc(dark))
        else: d.polygon([(fx + w / 2, fy + 2), (fx + w - 2, fy + h / 2), (fx + w / 2, fy + h - 2), (fx + 2, fy + h / 2)], outline=hexc(dark))


def sugar_skull(d, x, y, s, c='#f6eedb', petals=('#ff3a9a', '#16d0c0', '#ffd83a')):
    """A little calavera: skull, flowered eye sockets, a nose, a row of teeth."""
    d.ellipse((x - 4 * s, y - 4 * s, x + 4 * s, y + 3 * s), fill=hexc(c)); d.rectangle((x - 2.6 * s, y + 1 * s, x + 2.6 * s, y + 4.6 * s), fill=hexc(c))
    for i, ex in enumerate((-1.8, 1.8)):
        d.ellipse((x + ex * s - 1.6 * s, y - 1.4 * s, x + ex * s + 1.6 * s, y + 1.4 * s), fill=hexc(petals[i]))
        d.ellipse((x + ex * s - 0.9 * s, y - 0.8 * s, x + ex * s + 0.9 * s, y + 0.8 * s), fill=hexc('#1a0a14'))
    d.point((x, y + 2 * s), fill=hexc('#1a0a14'))
    for k in range(-2, 3): d.point((x + k * s * 0.9, y + 3.8 * s), fill=hexc('#1a0a14'))


# ---------------------------------------------------------------------------------------------- the backdrops
def bg_harvest():
    """THE LAST HARVEST: dusk over his milpa - a giant striped sun sinking behind purple hills, long pink clouds, a
    chapel on the far hill, his adobe hut with a lit door, rows of corn rim-lit gold, a scarecrow, and a path of
    marigolds and candles leading to where he stands."""
    a = bands([(0, '#24104a'), (0.28, '#5a2078'), (0.52, '#c8407a'), (0.74, '#ff8a4a'), (1, '#ffd884')], y1=118)
    rays(a, 116, 100, 14, '#ffd884', 0.18, 0.1)
    glow(a, 116, 100, 90, '#ffb860', 0.55)
    h, w = a.shape[:2]; yy, xx = np.mgrid[0:h, 0:w]
    sun = np.hypot(xx - 116, yy - 100) < 44
    stripe = (yy > 96) & (((yy - 96) // 3) % 3 == 0)                                            # the retro sun's slits
    a[sun] = np.where(((yy[sun] - 56) / 88)[..., None] < 0.5, hexc('#fff2a8'), hexc('#ffb048'))
    a[sun & (yy > 100)] = hexc('#ff8a3a')
    a[sun & stripe] = hexc('#ff6a5a')
    im = to_im(a); d = ImageDraw.Draw(im)
    for (x, y, L, c) in [(10, 54, 120, '#e870a0'), (150, 62, 150, '#f088a0'), (40, 76, 90, '#b04a8a'), (190, 82, 120, '#c85a8a'), (70, 30, 70, '#8a3a8a')]:   # long streak clouds
        d.rectangle((x, y, x + L, y + 2), fill=hexc(c)); d.rectangle((x + 8, y - 2, x + L - 20, y - 1), fill=hexc(c))
    for (x, y) in [(150, 40), (160, 34), (172, 42), (60, 46)]: d.line((x - 3, y, x, y + 2, x + 3, y), fill=hexc('#2a1030'))   # birds
    poly(d, [(0, 120), (40, 104), (80, 114), (128, 98), (170, 110), (220, 96), (270, 108), (320, 100), (320, 140), (0, 140)], '#7a2a70')   # far hills
    poly(d, [(0, 128), (60, 116), (110, 124), (160, 114), (240, 122), (300, 112), (320, 116), (320, 168), (0, 168)], '#4a1650')
    cx, cy = 232, 104                                                                             # a chapel on the hill: bell tower, cross, a lit window
    d.rectangle((cx - 10, cy - 8, cx + 10, cy + 8), fill=hexc('#3a1040')); d.rectangle((cx + 4, cy - 22, cx + 10, cy - 8), fill=hexc('#3a1040'))
    d.polygon([(cx - 12, cy - 8), (cx, cy - 16), (cx + 4, cy - 12)], fill=hexc('#3a1040')); d.line((cx + 7, cy - 28, cx + 7, cy - 22), fill=hexc('#3a1040')); d.line((cx + 5, cy - 26, cx + 9, cy - 26), fill=hexc('#3a1040'))
    d.point((cx - 3, cy), fill=hexc('#ffd27a')); d.point((cx - 2, cy), fill=hexc('#ffd27a')); d.point((cx + 7, cy - 16), fill=hexc('#ffd27a'))
    # the corn: three rows of stalks, the far ones dark, the near ones taller, every one rim-lit gold on its sun side
    def hut():
        # his adobe hut on the left: warm walls lit by the sun, tile roof, the lit doorway
        d.rectangle((14, 116, 74, 150), fill=hexc('#a05a3a')); d.rectangle((14, 116, 20, 150), fill=hexc('#7a3a2a'))
        poly(d, [(8, 118), (44, 104), (80, 118)], '#8a2a1a')
        for x in range(10, 80, 5): d.point((x, 117), fill=hexc('#c84a2a'))
        d.rectangle((38, 128, 50, 150), fill=hexc('#ffb84a')); d.rectangle((40, 130, 48, 150), fill=hexc('#ffe08a'))
        d.rectangle((58, 124, 66, 132), fill=hexc('#2a1020')); d.point((62, 128), fill=hexc('#ffb84a'))
        papel(d, 74, 160, 106, 10, ['#ff3a9a', '#16d0c0', '#ffd83a', '#8a3ad8', '#ff7a1a'], 3, w=7, h=8)
        d.line((160, 104, 160, 150), fill=hexc('#2a1030'))                                           # (the pole the papel picado's tied to)
    r = random.Random(7)
    for row, (base, hmin, hmax, col, rim, step) in enumerate([(150, 18, 28, '#3a1240', '#8a4a4a', 7), (160, 26, 40, '#2a0c30', '#c8643a', 9), (180, 40, 62, '#1a0820', '#ffa040', 12)]):
        if row == 2: hut()
        x = -4 + row * 3
        while x < BG_W + 4:
            if row == 2 and (140 < x < 262 or x < 90): x += step; continue                                      # (a clearing where he stands)
            hgt = r.randint(hmin, hmax); top = base - hgt
            d.line((x, base, x, top), fill=hexc(col), width=2 if row else 1)
            for k in range(3):
                ly = top + 6 + k * (hgt // 4); side = 1 if k % 2 else -1
                d.line((x, ly, x + side * (6 + row * 2), ly - 3 + k), fill=hexc(col), width=1)
            sunside = 1 if x < 116 else -1
            if r.random() < 0.55: d.line((x + sunside, top + 2, x + sunside, top + hgt // 3), fill=hexc(rim))
            if r.random() < 0.35: d.ellipse((x + 1, top + hgt // 3, x + 4, top + hgt // 3 + 6), fill=hexc('#e8b830' if row == 2 else '#8a6a2a'))
            d.line((x - 1, top, x, top - 4, x + 1, top), fill=hexc('#c8a050' if row == 2 else '#8a6a4a'))                          # the tassel
            x += step + r.randint(-1, 2)
    sx = 120                                                                                       # the scarecrow in the near corn
    d.line((sx, 150, sx, 118), fill=hexc('#2a1020'), width=2); d.line((sx - 12, 126, sx + 12, 126), fill=hexc('#2a1020'), width=2)
    d.ellipse((sx - 5, 110, sx + 5, 120), fill=hexc('#2a1020')); poly(d, [(sx - 10, 113), (sx + 10, 113), (sx + 5, 107), (sx - 5, 107)], '#2a1020')
    # the ground and the marigold path with its candles, winding in from the bottom left to his clearing
    poly(d, [(0, 160), (320, 156), (320, 180), (0, 180)], '#1a0618')
    for i in range(16):
        u = i / 15; x = 8 + u * 230; y = 176 - u * 14 + math.sin(u * 5) * 3
        marigolds(d, x, y, 7, 6, 40 + i, big=True)
        if i % 3 == 1: candle(d, None, x + 3, y - 2) if False else None
    arr = np.array(im.convert('RGB'))
    for i in range(1, 16, 3):
        u = i / 15; x = 8 + u * 230; y = 176 - u * 14 + math.sin(u * 5) * 3
        glow(arr, x + 3, y - 10, 10, '#ffb84a', 0.5)
    im = to_im(arr); d = ImageDraw.Draw(im)
    for i in range(1, 16, 3):
        u = i / 15; x = 8 + u * 230; y = 176 - u * 14 + math.sin(u * 5) * 3
        d.rectangle((x + 2, y - 7, x + 4, y - 1), fill=hexc('#fff0d0')); d.point((x + 3, y - 8), fill=hexc('#ffffff')); d.point((x + 3, y - 9), fill=hexc('#ffb84a'))
    return im


def bg_fiesta():
    """LA FIESTA: the cemetery at night on the Day of the Dead - a huge full moon, fireworks bursting, rows of papel
    picado and string lights across the sky, a church on the hill, crosses and stones lit by candles and heaped with
    marigolds, and a great arch of marigolds over an ofrenda behind where he stands."""
    a = bands([(0, '#05031a'), (0.4, '#160a3a'), (0.72, '#3a1060'), (1, '#6a1a6a')], y1=132)
    glow(a, 70, 44, 70, '#8a6ad8', 0.45)
    h, w = a.shape[:2]; yy, xx = np.mgrid[0:h, 0:w]
    moon = np.hypot(xx - 70, yy - 44) < 24
    a[moon] = hexc('#fff4d8'); a[moon & (np.hypot(xx - 62, yy - 38) < 5)] = hexc('#e8d8b8'); a[moon & (np.hypot(xx - 78, yy - 52) < 4)] = hexc('#e8d8b8'); a[moon & (np.hypot(xx - 74, yy - 34) < 2.5)] = hexc('#e8d8b8')
    for (fx, fy, r, c) in [(188, 34, 22, '#ff3a9a'), (262, 52, 18, '#16d0c0'), (138, 22, 13, '#ffd83a')]:   # fireworks
        glow(a, fx, fy, r * 1.6, c, 0.35)
    im = to_im(a); d = ImageDraw.Draw(im); stars(d, 90, '#e8e0ff', 11, 120)
    for (fx, fy, r, c) in [(188, 34, 22, '#ff3a9a'), (262, 52, 18, '#16d0c0'), (138, 22, 13, '#ffd83a')]:
        for k in range(16):
            q = k / 16 * math.pi * 2
            for s in range(3): d.point((fx + math.cos(q) * r * (0.45 + s * 0.25), fy + math.sin(q) * r * (0.45 + s * 0.25) + s), fill=hexc(c if s < 2 else '#ffffff'))
    # rows of papel picado and a string of lights
    papel(d, -4, 170, 8, 16, ['#ff3a9a', '#16d0c0', '#ffd83a', '#8a3ad8', '#ff7a1a', '#3aa84a'], 1)
    papel(d, 150, 324, 14, 18, ['#16d0c0', '#ff3a9a', '#ff7a1a', '#ffd83a', '#8a3ad8'], 2)
    for i in range(48):
        u = i / 47; x = u * 320; y = 64 + 14 * math.sin(math.pi * (u * 2 % 1))
        d.point((x, y), fill=hexc('#ffe8a0' if i % 2 else '#ffb84a'))
    # the hill, a church with a lit rose window, the cemetery
    poly(d, [(0, 132), (70, 118), (150, 126), (230, 112), (320, 124), (320, 180), (0, 180)], '#1c0a2e')
    cx = 236; d.rectangle((cx - 16, 92, cx + 16, 114), fill=hexc('#120620')); poly(d, [(cx - 18, 92), (cx, 80), (cx + 18, 92)], '#120620')
    d.rectangle((cx + 10, 70, cx + 18, 92), fill=hexc('#120620')); d.line((cx + 14, 62, cx + 14, 70), fill=hexc('#120620')); d.line((cx + 11, 65, cx + 17, 65), fill=hexc('#120620'))
    d.ellipse((cx - 5, 94, cx + 5, 104), fill=hexc('#ffb84a')); d.point((cx, 99), fill=hexc('#ff3a9a')); d.rectangle((cx - 3, 106, cx + 3, 114), fill=hexc('#ff9a3a'))
    arr = np.array(im.convert('RGB'))
    graves = [(20, 152, 'cross'), (52, 146, 'stone'), (84, 156, 'cross'), (116, 148, 'stone'), (150, 158, 'cross'), (286, 154, 'stone'), (306, 148, 'cross')]
    for (x, y, k) in graves: glow(arr, x, y + 4, 14, '#ffb84a', 0.45)
    glow(arr, 214, 134, 44, '#ff9a3a', 0.45)
    im = to_im(arr); d = ImageDraw.Draw(im)
    poly(d, [(0, 156), (320, 150), (320, 180), (0, 180)], '#140620')
    for (x, y, k) in graves:
        if k == 'cross': d.rectangle((x - 1, y - 16, x + 1, y + 4), fill=hexc('#6a5a7a')); d.rectangle((x - 6, y - 11, x + 6, y - 9), fill=hexc('#6a5a7a'))
        else: d.rounded_rectangle((x - 7, y - 14, x + 7, y + 4), 5, fill=hexc('#5a4a6a')); d.line((x - 3, y - 8, x + 3, y - 8), fill=hexc('#3a2a4a'))
        marigolds(d, x, y + 6, 9, 9, x, big=True)
        for c in (-5, 4): d.rectangle((x + c - 1, y, x + c + 1, y + 5), fill=hexc('#fff0d0')); d.point((x + c, y - 1), fill=hexc('#ffe070'))
    # the ofrenda behind him: a great arch of marigolds, tiers with sugar skulls, candles and a photo frame
    ax, ay, R = 214, 150, 40
    for k in range(60):
        q = math.pi + k / 59 * math.pi
        for s in (0, 3): d.ellipse((ax + math.cos(q) * (R - s) - 2, ay + math.sin(q) * (R - s) * 1.15 - 2, ax + math.cos(q) * (R - s) + 2, ay + math.sin(q) * (R - s) * 1.15 + 2), fill=hexc(MARI[(k + s) % 3]))
    d.rectangle((ax - 30, 136, ax + 30, 160), fill=hexc('#6a1a4a')); d.rectangle((ax - 22, 126, ax + 22, 136), fill=hexc('#8a2a5a'))
    for i, x in enumerate(range(ax - 24, ax + 26, 12)): sugar_skull(d, x, 146, 1.1, petals=[('#ff3a9a', '#16d0c0'), ('#ffd83a', '#ff3a9a'), ('#16d0c0', '#ffd83a')][i % 3])
    d.rectangle((ax - 5, 116, ax + 5, 126), fill=hexc('#d8b060')); d.rectangle((ax - 3, 118, ax + 3, 124), fill=hexc('#3a2a3a'))
    for x in range(ax - 28, ax + 30, 8): d.rectangle((x, 130, x + 1, 135), fill=hexc('#fff0d0')); d.point((x, 129), fill=hexc('#ffe070'))
    marigolds(d, 160, 172, 40, 70, 99, big=True)
    return im


def bg_mictlan():
    """MICTLAN: the land of the dead under a black sun in a burning corona, the red sky split by neon lightning, a
    stepped temple traced in neon with a fire on top, towers of skulls, floating souls, and the river of souls
    winding through the dark with marigold petals on it."""
    a = bands([(0, '#080206'), (0.3, '#24060e'), (0.58, '#5a0a1a'), (0.82, '#9a1a1a'), (1, '#ff5a2a')], y1=140)
    cx, cy = 210, 58
    rays(a, cx, cy, 18, '#ff3ab8', 0.25, 0.2)
    glow(a, cx, cy, 80, '#ff5a2a', 0.6); glow(a, cx, cy, 46, '#ffb84a', 0.75)
    h, w = a.shape[:2]; yy, xx = np.mgrid[0:h, 0:w]
    dd = np.hypot(xx - cx, yy - cy)
    a[(dd < 36) & (dd >= 33)] = hexc('#fff0c0'); a[dd < 33] = hexc('#050106')                    # the black sun and its white-hot rim
    im = to_im(a); d = ImageDraw.Draw(im); stars(d, 50, '#ff8a8a', 5, 60)
    r = random.Random(3)
    for (x0, c) in [(40, '#ff3ab8'), (128, '#3af0ff'), (296, '#ff3ab8')]:                         # neon lightning
        x, y = x0, 0
        while y < 90: nx, ny = x + r.randint(-8, 8), y + r.randint(6, 12); d.line((x, y, nx, ny), fill=hexc(c)); d.line((x + 1, y, nx + 1, ny), fill=hexc('#ffffff')); x, y = nx, ny
    poly(d, [(0, 120), (50, 106), (100, 116), (160, 102), (240, 114), (320, 100), (320, 150), (0, 150)], '#2a0610')
    # the temple: six steps, a stair up the middle, a shrine with a fire on top, every edge traced in neon
    tx, base = 88, 156
    for i in range(6):
        wdt = 70 - i * 10; top = base - (i + 1) * 9
        d.rectangle((tx - wdt, top, tx + wdt, top + 9), fill=hexc('#14040c'))
        d.line((tx - wdt, top, tx + wdt, top), fill=hexc('#ff3ab8')); d.point((tx - wdt, top + 1), fill=hexc('#ff3ab8')); d.point((tx + wdt, top + 1), fill=hexc('#ff3ab8'))
    d.rectangle((tx - 8, base - 54, tx + 8, base), fill=hexc('#0a0206'))
    for y in range(base - 54, base, 3): d.line((tx - 8, y, tx + 8, y), fill=hexc('#3a0a1a'))
    d.rectangle((tx - 12, base - 70, tx + 12, base - 54), fill=hexc('#14040c')); d.rectangle((tx - 4, base - 64, tx + 4, base - 54), fill=hexc('#ff7a2a'))
    d.line((tx - 12, base - 70, tx + 12, base - 70), fill=hexc('#3af0ff'))
    arr = np.array(im.convert('RGB')); glow(arr, tx, base - 76, 18, '#ff9a3a', 0.8); glow(arr, 30, 150, 30, '#16d0c0', 0.3); glow(arr, 290, 150, 30, '#16d0c0', 0.3)
    im = to_im(arr); d = ImageDraw.Draw(im)
    for k in range(7): fy = base - 72 - k * 3; d.line((tx - 3 + r.randint(-2, 2), fy, tx + 3 + r.randint(-2, 2), fy), fill=hexc(['#ffe070', '#ff9a3a', '#ff5a2a'][k % 3]))
    for x0 in (8, 300):                                                                             # towers of skulls at the edges
        for k in range(8): sugar_skull(d, x0 + (k % 2) * 3, 150 - k * 11, 1.3, c='#d8ccae', petals=('#ff3ab8', '#3af0ff', '#b8ff3a'))
    # the ground, the river of souls and its petals
    poly(d, [(0, 150), (320, 146), (320, 180), (0, 180)], '#0e0208')
    pts = [(x, 166 + 6 * math.sin(x * 0.04)) for x in range(-4, 330, 4)]
    for wdt, c in [(9, '#0a5a5a'), (5, '#16d0c0'), (1, '#c8fff8')]: d.line(pts, fill=hexc(c), width=wdt)
    for i in range(30):
        x = r.randint(0, 319); y = 166 + 6 * math.sin(x * 0.04) + r.randint(-3, 3)
        d.point((x, y), fill=hexc(r.choice(MARI)))
    for i in range(14):                                                                              # floating souls
        x, y = r.randint(130, 316), r.randint(80, 140)
        d.ellipse((x - 2, y - 2, x + 2, y + 2), fill=hexc('#9afff0')); d.point((x, y + 3), fill=hexc('#16d0c0')); d.point((x + 1, y + 5), fill=hexc('#0a8a8a'))
    return im


# ---------------------------------------------------------------------------------------------- the heroes
def hero(name, height):
    """His 3D model in a pose (the game's own render): keyed off magenta, the glow layer's bright cores baked in
    (eye-lights, flames, neon), shrunk to `height` px with an area filter, held to a small palette, outlined."""
    A = np.array(Image.open(os.path.join(ART, 'hero_%s_model.png' % name)).convert('RGB')).astype(np.float32)
    G = np.array(Image.open(os.path.join(ART, 'hero_%s_glow.png' % name)).convert('RGB')).astype(np.float32)
    mag = np.array([255, 0, 255], np.float32)
    dist = np.abs(A - mag).sum(-1)
    al = np.clip((dist - 50) / 160, 0, 1)
    rgb = np.where(al[..., None] > 0.02, (A - (1 - al[..., None]) * mag) / np.maximum(al[..., None], 0.02), 0)
    lum = G.max(-1) / 255
    core = lum > 0.78
    rgb = np.where(core[..., None], np.clip(G * 1.15 + 30, 0, 255), np.clip(rgb + G * 0.15 * (al[..., None] > 0.5), 0, 255))
    al = np.maximum(al, np.where(core, 1.0, 0.0))
    ys, xs = np.nonzero(al > 0.5); y0, y1, x0, x1 = ys.min(), ys.max() + 1, xs.min(), xs.max() + 1
    rgb, al = rgb[y0:y1, x0:x1], al[y0:y1, x0:x1]
    k = height / (y1 - y0); W2, H2 = max(1, round((x1 - x0) * k)), height
    pre = Image.fromarray(np.dstack([rgb * al[..., None], al * 255]).clip(0, 255).astype(np.uint8), 'RGBA')
    small = np.array(pre.resize((W2, H2), Image.BOX)).astype(np.float32)
    a2 = small[..., 3] / 255; c2 = small[..., :3] / np.maximum(a2[..., None], 1e-3)
    on = a2 > 0.42
    img = Image.fromarray(np.clip(c2, 0, 255).astype(np.uint8), 'RGB')
    img = img.filter(ImageFilter.UnsharpMask(1.2, 60, 2)).quantize(40, dither=Image.NONE).convert('RGB')
    out = np.zeros((H2, W2, 4), np.uint8); out[..., :3] = np.array(img); out[..., 3] = np.where(on, 255, 0)
    return outline(Image.fromarray(out, 'RGBA'))


SCREENS = {'elmueno-harvest': (bg_harvest, 'harvest', 132), 'elmueno-fiesta': (bg_fiesta, 'luchador', 128), 'elmueno-mictlan': (bg_mictlan, 'mictlan', 132)}


def main():
    os.makedirs(OUT, exist_ok=True); previews = []
    for sid, (bgf, hname, hh) in SCREENS.items():
        bg = bgf(); hr = shadowed(hero(hname, hh))
        bg.convert('RGB').quantize(255, dither=Image.NONE).save(os.path.join(OUT, sid + '_bg.png'), optimize=True)
        hr.save(os.path.join(OUT, sid + '_hero.png'), optimize=True)
        print(sid, bg.size, hr.size)
        if '--preview' in sys.argv:
            p = bg.resize((BG_W * 3, BG_H * 3), Image.NEAREST); hh3 = hr.resize((hr.width * 3, hr.height * 3), Image.NEAREST)
            p.alpha_composite(hh3, (int(BG_W * 3 * 0.66 - hh3.width / 2), BG_H * 3 - hh3.height - 12)); previews.append(p)
    if previews:
        sheet = Image.new('RGBA', (BG_W * 3, BG_H * 3 * len(previews)))
        for i, p in enumerate(previews): sheet.paste(p, (0, i * BG_H * 3))
        sheet.save(sys.argv[sys.argv.index('--preview') + 1])


if __name__ == '__main__':
    main()

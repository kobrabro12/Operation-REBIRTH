"""LOADING ANIME: five story loading screens painted like anime key frames - big skies, hard cel shadows, speed lines,
light bloom, a single strong colour per picture - on the same kit as loading_legends.py (hall_paintings.py + its depth
helpers). Every sprite at a whole-number scale, so nothing shimmers when the page blows it up.

  rain      THE MASK HUNTER: KAGARI on the water tower in the rain, the giant moon behind him, his coat streaming,
            the masks on his belt catching the neon; the city glowing far below
  kaiju     THE FOURTH MASK: the kaiju rising between the towers, its core burning, searchlights crossing on it;
            a tiny fighter on a rooftop in the foreground looking up
  brick     HIT LIKE A BRICK: a manga impact panel - the brick mask in close-up, one slit eye burning, the frame
            cracked by the hit, speed lines rushing in, chips of brick flying
  standoff  THE LAST STAND AT DUSK: two fighters facing off across a field of tall grass under a huge setting sun,
            the wind tearing petals off the trees between them
  train     LAST TRAIN HOME: a little station at sunset - power lines, a crossing signal, towering pink clouds - the
            train pulling in, one fighter waiting on the platform

Writes public/assets/ui/loading/story-<id>_bg.png (their entries are in public/loading-screens.js). Run after
loading_screens.py (it clears the folder):  python3 tools/sprites/loading_anime.py [--only a,b] [--preview FILE]
"""
import os, sys, math
import numpy as np
from PIL import Image
sys.path.insert(0, os.path.dirname(__file__))
import hall_paintings as P
from loading_legends import layer, fog, shaft, over, motes, a

P.W, P.H = 320, 180
W, H = P.W, P.H
OUT = os.path.join(P.ROOT, 'public/assets/ui/loading')
hx = P.hexc
INK = 0x07060c


def rain(cv, n, col, alpha, seed, slant=-3, ln=10):
    """Slanted rain streaks over the whole picture."""
    r = np.random.default_rng(seed)
    def f(d):
        for _ in range(n):
            x, y = r.uniform(0, W + 40), r.uniform(-20, H)
            d.line([(x, y), (x + slant, y + ln)], fill=a(col, alpha))
    return over(cv, f)


def towers(cv, base, col, lit, seed, w0=10, w1=26, h0=30, h1=90, wp=0.18):
    """A row of city towers along `base`, windows lit here and there."""
    r = np.random.default_rng(seed); d = P.draw(cv); x = -4
    while x < W:
        w = int(r.integers(w0, w1)); h = int(r.integers(h0, h1))
        d.rectangle([x, base - h, x + w, H], fill=hx(col))
        if r.random() < 0.3: d.line([(x + w // 2, base - h - 8), (x + w // 2, base - h)], fill=hx(col))
        for wy in range(base - h + 3, H, 4):
            for wx in range(x + 2, x + w - 1, 3):
                if r.random() < wp: d.point((wx, wy), fill=hx(lit))
        x += w + 1
    return cv


def mask_face(d, cx, cy, s, kind):
    """A small mask on his belt / in close-up (fox, shark, oni, brick) - flat shapes."""
    col = {'fox': 0xf6f2ea, 'shark': 0x3a8aa8, 'oni': 0xc8202a, 'brick': 0xa8442a}[kind]
    d.polygon([(cx - 9 * s, cy - 10 * s), (cx + 9 * s, cy - 10 * s), (cx + 10 * s, cy + 2 * s), (cx + 5 * s, cy + 11 * s), (cx - 5 * s, cy + 11 * s), (cx - 10 * s, cy + 2 * s)], fill=a(col, 255), outline=a(INK, 255))


# ------------------------------------------------------------------ 1 THE MASK HUNTER
def s_rain():
    """THE MASK HUNTER: KAGARI on the water tower in the rain against a giant moon."""
    img = P.sky(0x05040e, 0x14102e, 0x361a4a, 0x8a2a5a, 0xc84a6a)
    img = P.radial(200, 70, 62, [0xfff4f8, 0xf0dce8, 0xc8a8c8], img, 1, 1.2)
    cv = P.to_im(img)
    P.glow(cv, 200, 70, 120, 0xffd8e8, 60)
    over(cv, lambda d: [d.ellipse([x - w, y - 4, x + w, y + 4], fill=a(0x2a1a3e, 200)) for x, y, w in ((150, 76, 70), (260, 58, 50), (60, 40, 60))])
    cv = towers(cv, 150, 0x1a1636, 0x6a5aa8, 3, 14, 30, 30, 80, 0.15)
    cv = towers(cv, 168, 0x0e0c20, 0xffc870, 5, 18, 36, 20, 60, 0.2)
    for x, c in ((40, 0xff3aa8), (118, 0x3af0ff), (270, 0xffe04a)): P.glow(cv, x, 150, 16, c, 110); over(cv, lambda d, x=x, c=c: d.rectangle([x - 2, 128, x + 2, 162], fill=a(c, 255)))
    cv = fog(cv, 140, 180, 0xff3aa8, 70)
    d = P.draw(cv)
    tx = 150                                                                                 # the water tower he stands on
    for lx in (tx - 26, tx + 26, tx): d.line([(lx, 128), (lx + (lx - tx) * 0.2, H)], fill=hx(0x2a1414), width=3)
    d.rectangle([tx - 34, 124, tx + 34, 130], fill=hx(0x1a0c0c))
    cx, fy = tx, 124                                                                         # KAGARI, a black cut-out with rim light
    K = 0x0a0810
    over(cv, lambda d: (
        d.polygon([(cx - 6, fy - 46), (cx + 6, fy - 46), (cx + 4, fy - 20), (cx - 30, fy - 8), (cx - 48, fy - 12), (cx - 40, fy - 22), (cx - 58, fy - 26), (cx - 30, fy - 30)], fill=a(K, 255)),   # coat streaming
        d.polygon([(cx - 7, fy - 48), (cx + 7, fy - 48), (cx + 6, fy - 22), (cx - 6, fy - 22)], fill=a(K, 255)),         # body
        d.polygon([(cx - 6, fy - 22), (cx - 10, fy), (cx - 5, fy), (cx, fy - 14), (cx + 5, fy), (cx + 10, fy), (cx + 6, fy - 22)], fill=a(K, 255)),   # legs
        d.ellipse([cx - 6, fy - 61, cx + 6, fy - 48], fill=a(K, 255)),                                                       # head
        d.polygon([(cx - 6, fy - 58), (cx - 16, fy - 64), (cx - 8, fy - 61), (cx - 18, fy - 56), (cx - 6, fy - 54)], fill=a(K, 255)),   # hair flying
        d.line([(cx + 6, fy - 40), (cx + 18, fy - 30)], fill=a(K, 255), width=3),                                           # arm
        d.line([(cx + 18, fy - 30), (cx + 60, fy - 2)], fill=a(0xe8eef8, 255), width=1),                                     # the katana
        d.line([(cx + 1, fy - 46), (cx + 2, fy - 34)], fill=a(0xd8203a, 255), width=2)))                                     # his tie
    over(cv, lambda d: (d.line([(cx + 7, fy - 48), (cx + 6, fy - 22)], fill=a(0xffd8e8, 230)), d.arc([cx - 6, fy - 61, cx + 6, fy - 48], 250, 70, fill=a(0xffd8e8, 255)),
                         d.line([(cx - 16, fy - 64), (cx - 8, fy - 61)], fill=a(0xd8203a, 255))))   # rim light from the moon, the red streak
    d = P.draw(cv)
    for i, k in enumerate(('fox', 'shark', 'oni', 'brick')): mask_face(d, cx - 6 + i * 4, fy - 22, 0.18, k)
    P.glow(cv, cx + 2, fy - 54, 6, 0xffffff, 90); d.point((cx + 3, fy - 55), fill=hx(0xff3a4a))                               # the fox mask's eye
    cv = rain(cv, 180, 0xb8c8ff, 110, 7)
    motes(cv, 20, (0xff3aa8, 0x3af0ff), 120, 175, 1, 4)
    return P.grade(cv, 0x8a2a5a, 0.06)


# ------------------------------------------------------------------ 2 THE FOURTH MASK
def s_kaiju():
    """THE FOURTH MASK: the kaiju rising between the towers, core burning, searchlights on it; a tiny fighter looks up."""
    img = P.sky(0x0a0408, 0x2a0a14, 0x5a1218, 0x9a2a1a, 0xe0602a)
    cv = P.to_im(img)
    for sx, ang in ((40, -0.3), (290, 0.35), (170, 0.05)): shaft(cv, sx, 0, 10, ang, 0xd8e8ff, 40, 170)
    cv = towers(cv, 120, 0x2a0e14, 0xff8a4a, 13, 10, 22, 20, 60, 0.1)
    kx, ky = 175, 92                                                                         # the kaiju
    K = 0x1c2a24
    RIM = a(0xff6a2a, 255)
    over(cv, lambda d: (
        d.polygon([(kx - 40, 180), (kx - 46, ky + 10), (kx - 30, ky - 30), (kx - 6, ky - 46), (kx + 22, ky - 40), (kx + 44, ky - 8), (kx + 52, ky + 30), (kx + 40, 180)], fill=a(K, 255), outline=RIM),
        d.polygon([(kx - 4, ky - 44), (kx + 4, ky - 82), (kx + 30, ky - 70), (kx + 38, ky - 44), (kx + 20, ky - 36)], fill=a(0xd8ccb0, 255), outline=a(INK, 255)),           # the skull head
        *[d.polygon([(kx - 30 + i * 12, ky - 28 - i * 4), (kx - 44 + i * 12, ky - 58 - i * 6), (kx - 22 + i * 12, ky - 34 - i * 4)], fill=a(K, 255)) for i in range(4)],   # spines
        d.polygon([(kx + 40, ky - 4), (kx + 84, ky + 24), (kx + 96, ky + 60), (kx + 80, ky + 30), (kx + 44, ky + 18)], fill=a(K, 255), outline=RIM),            # the arm
        d.polygon([(kx + 92, ky + 50), (kx + 130, ky + 90), (kx + 96, ky + 66)], fill=a(0xe8e0cc, 255)),                                          # the bone blade
        d.polygon([(kx - 46, ky + 4), (kx - 80, ky + 40), (kx - 70, ky + 50), (kx - 40, ky + 22)], fill=a(K, 255), outline=RIM)))
    over(cv, lambda d: [d.line([(kx - 34 + i * 2, ky - 20 + i * 14), (kx + 40 - i * 2, ky - 10 + i * 14)], fill=a(0x3e524a, 255), width=2) for i in range(1, 4)])   # chest plates
    cv = towers(cv, 168, 0x12060a, 0xff8a4a, 9, 16, 34, 30, 70, 0.12)                    # the towers in front of him
    P.glow(cv, kx + 2, ky + 4, 22, 0xff7a2a, 170); P.glow(cv, kx + 2, ky + 4, 10, 0xffe0a0, 230)
    over(cv, lambda d: (d.ellipse([kx - 6, ky - 2, kx + 10, ky + 12], fill=a(0xfff0b0, 255)), d.line([(kx + 18, ky - 60), (kx + 26, ky - 58)], fill=a(0xffe040, 255), width=2),
                         d.line([(kx - 30, ky - 20), (kx - 6, ky + 30)], fill=a(0xb0263a, 200)), d.line([(kx + 30, ky - 10), (kx + 20, ky + 40)], fill=a(0xb0263a, 200))))
    P.glow(cv, kx + 22, ky - 59, 10, 0xffe040, 120)
    cv = fog(cv, 140, 180, 0xff5a2a, 70)
    d = P.draw(cv)
    d.polygon([(0, 160), (120, 150), (130, 180), (0, 180)], fill=hx(0x07040a))                 # the rooftop in front
    d.line([(0, 160), (120, 150)], fill=hx(0x5a2a2a))
    P.put(cv, P.silhouette(P.strip('vanta/idle_sheet.png', 1), (8, 4, 8)), 66, 156, light=hx(0xff7a3a), side=1)
    motes(cv, 60, (0xffb040, 0xff5a1a, 0xffe08a), 0, 170, 1, 12)
    return P.grade(cv, 0x9a2a1a, 0.06)


# ------------------------------------------------------------------ 3 HIT LIKE A BRICK
def s_brick():
    """HIT LIKE A BRICK: the brick mask in a cracked manga panel, one slit eye burning, speed lines, flying chips."""
    img = P.sky(0xf0e6d0, 0xe8d8b8, 0xd8c0a0)
    cv = P.to_im(img)
    P.speed(cv, 160, 92, INK, n=140, alpha=200, r0=60, seed=3)
    over(cv, lambda d: d.polygon([(0, 0), (90, 0), (40, 180), (0, 180)], fill=a(0xa8442a, 255)))          # a red panel on the left
    P.speed(cv, 40, 90, 0xffd8a8, n=30, alpha=120, r0=10, seed=5)
    cx, cy, s = 168, 92, 4.2                                                                  # the mask, huge
    over(cv, lambda d: d.rectangle([cx - 46 - 3, cy - 46 - 3, cx + 46 + 3, cy + 46 + 3], fill=a(INK, 255)))
    over(cv, lambda d: d.rectangle([cx - 46, cy - 46, cx + 46, cy + 46], fill=a(0xa8442a, 255)))
    d = P.draw(cv)
    for row in range(8):                                                                       # mortar
        y = cy - 46 + row * 11.5; d.line([(cx - 46, y), (cx + 46, y)], fill=hx(0xffd8a8), width=2)
        off = 0 if row % 2 else 11
        for x in range(int(cx - 46 + off), int(cx + 46), 22): d.line([(x, y), (x, y + 11)], fill=hx(0xffd8a8), width=2)
    for row in range(8):
        y = cy - 46 + row * 11.5; d.line([(cx - 44, y + 2), (cx + 44, y + 2)], fill=hx(0xc8623a))
    d.polygon([(cx - 36, cy - 10), (cx - 8, cy - 8), (cx - 8, cy - 2), (cx - 36, cy - 4)], fill=hx(INK))       # the slits
    d.polygon([(cx + 36, cy - 10), (cx + 8, cy - 8), (cx + 8, cy - 2), (cx + 36, cy - 4)], fill=hx(INK))
    P.glow(cv, cx - 22, cy - 6, 14, 0xff7a3a, 200); over(cv, lambda d: d.rectangle([cx - 25, cy - 8, cx - 19, cy - 4], fill=a(0xffe0a0, 255)))
    d = P.draw(cv)
    d.line([(cx + 30, cy - 46), (cx + 16, cy - 18), (cx + 34, cy + 10), (cx + 20, cy + 46)], fill=hx(INK), width=3)   # the crack
    d.line([(cx + 16, cy - 18), (cx + 2, cy - 22)], fill=hx(INK), width=2)
    r = np.random.default_rng(11)
    for _ in range(26):                                                                       # chips flying off
        x, y = cx + r.uniform(-80, 110), cy + r.uniform(-80, 80)
        if abs(x - cx) < 50 and abs(y - cy) < 50: continue
        w = r.uniform(3, 9); d.polygon([(x, y), (x + w, y + 1), (x + w * 0.8, y + w * 0.6), (x - 1, y + w * 0.5)], fill=hx(0xa8442a), outline=hx(INK))
    P.burst(cv, 270, 150, 34, 0xffd8a8, 0xa8442a, n=11)
    over(cv, lambda d: d.line([(0, 178), (W, 140)], fill=a(INK, 255), width=4))             # the panel split by the hit
    over(cv, lambda d: d.line([(220, 0), (300, 180)], fill=a(INK, 255), width=3))
    return P.grade(cv, 0xa8442a, 0.03, vig=0.25)


# ------------------------------------------------------------------ 4 THE LAST STAND AT DUSK
def s_standoff():
    """THE LAST STAND AT DUSK: two fighters face off in tall grass under a huge setting sun, petals on the wind."""
    img = P.sky(0x3a1a4a, 0x8a2a5a, 0xe0603a, 0xffa040, 0xffd890)
    img = P.radial(160, 120, 70, [0xfffbe0, 0xffe0a0, 0xffb060], img, 1, 1.2)
    cv = P.to_im(img)
    P.rays(cv, 160, 120, 16, 0xfff0c0, 22, length=300)
    over(cv, lambda d: [d.ellipse([x - w, y - 5, x + w, y + 5], fill=a(c, 220)) for x, y, w, c in ((70, 50, 60, 0xb04a6a), (250, 40, 70, 0xc0506a), (160, 70, 90, 0xe0704a))])
    cv = layer(cv, 132, 6, 0x5a2a3a, 4, step=3)
    cv = layer(cv, 146, 4, 0x2a1020, 8, step=2)
    d = P.draw(cv); r = np.random.default_rng(2)
    for x in range(0, W, 2):                                                                    # tall grass, leaning in the wind
        h = 18 + r.uniform(0, 16); d.line([(x, H), (x + 6, H - h)], fill=hx(0x1a0a14 if x % 4 else 0x2a1220))
        if r.random() < 0.3: d.point((x + 6, H - h), fill=hx(0xffa060))
    P.put(cv, P.silhouette(P.strip('gnash/idle_sheet.png', 0, 160, 96), (10, 4, 12)), 70, 164, light=hx(0xffc070), side=1)
    P.put(cv, P.silhouette(P.strip('vanta/idle_sheet.png', 2), (10, 4, 12)), 250, 164, flip=True, light=hx(0xffc070), side=-1)
    r = np.random.default_rng(6)
    def petals(d):
        for _ in range(40):
            x, y = r.uniform(0, W), r.uniform(20, 170); d.ellipse([x, y, x + 3, y + 2], fill=a(0xffb8c8, 230))
    over(cv, petals)
    over(cv, lambda d: [d.line([(x, y), (x + 40, y - 3)], fill=a(0xffe8c8, 120)) for x, y in ((20, 90), (110, 110), (200, 84), (240, 126))])   # wind lines
    return P.grade(cv, 0xe0603a, 0.05)


# ------------------------------------------------------------------ 5 LAST TRAIN HOME
def s_train():
    """LAST TRAIN HOME: a small station at sunset, power lines, a crossing signal, pink cloud towers, the train pulling in."""
    img = P.sky(0x2a3a8a, 0x6a5ab0, 0xd87aa8, 0xffb08a, 0xffe0a0)
    cv = P.to_im(img)
    for cx, cy, r in ((70, 70, 34), (100, 58, 28), (50, 86, 24), (250, 60, 40), (220, 76, 26), (282, 82, 24)):   # cumulus towers
        over(cv, lambda d, cx=cx, cy=cy, r=r: (d.ellipse([cx - r, cy - r, cx + r, cy + r], fill=a(0xffd8e0, 255)), d.ellipse([cx - r + 4, cy - r + 10, cx + r - 2, cy + r], fill=a(0xe8a0b8, 255))))
    P.glow(cv, 160, 118, 60, 0xffe0a0, 90)
    cv = layer(cv, 118, 5, 0x5a4a8a, 3, step=3)
    d = P.draw(cv)
    for px in (40, 150, 260):                                                                    # power poles + lines
        d.line([(px, 30), (px, 130)], fill=hx(0x1a1430), width=2); d.line([(px - 10, 38), (px + 10, 38)], fill=hx(0x1a1430), width=2)
    for k, yy in enumerate((38, 44)):
        pts = [(x, yy + 6 * math.sin((x - 40) / 110 * math.pi) ** 2 * (1 if (x // 110) % 2 == 0 else 1)) for x in range(-10, W + 10, 4)]
        d.line(pts, fill=hx(0x1a1430))
    d.rectangle([0, 132, W, 140], fill=hx(0x4a3a6a))                                            # the platform
    d.rectangle([0, 140, W, H], fill=hx(0x2a2040))
    d.line([(0, 132), (W, 132)], fill=hx(0xffe0a0))
    d.rectangle([150, 104, 210, 132], fill=hx(0x2a2040)); d.polygon([(144, 104), (216, 104), (206, 96), (154, 96)], fill=hx(0x1a1430))   # the shelter
    d.rectangle([168, 110, 192, 114], fill=hx(0xffe0a0))
    d.line([(290, 60), (290, 132)], fill=hx(0x1a1430), width=2)                                 # the crossing signal
    over(cv, lambda d: (d.ellipse([282, 62, 289, 69], fill=a(0xff3a3a, 255)), d.ellipse([291, 62, 298, 69], fill=a(0x3a1010, 255)), d.line([(276, 74), (304, 82)], fill=a(0xf8f8f8, 255), width=2), d.line([(276, 82), (304, 74)], fill=a(0xf8f8f8, 255), width=2)))
    P.glow(cv, 285, 65, 10, 0xff3a3a, 160)
    tr = 0                                                                                       # the train, coming in from the left
    over(cv, lambda d: (d.rectangle([tr - 10, 108, tr + 120, 140], fill=a(0xe8e4f0, 255)), d.rectangle([tr - 10, 128, tr + 120, 132], fill=a(0x3a8aff, 255)),
                         *[d.rectangle([tr + i * 22, 112, tr + i * 22 + 16, 122], fill=a(0xffd890, 255)) for i in range(5)], d.polygon([(tr + 120, 108), (tr + 132, 116), (tr + 132, 140), (tr + 120, 140)], fill=a(0xd0ccdc, 255))))
    P.glow(cv, tr + 130, 128, 12, 0xfff8d0, 160)
    over(cv, lambda d: [d.line([(x, 124), (x - 30, 124)], fill=a(0xffffff, 120)) for x in (10, 60, 100)])   # motion lines
    P.put(cv, P.strip('nu/idle_sheet.png', 1), 232, 132, light=hx(0xffd8a0), side=-1)
    motes(cv, 16, (0xffffff, 0xffe0f0), 20, 120, 1, 3)
    return P.grade(cv, 0xd87aa8, 0.05, vig=0.25)


ANIME = {'rain': s_rain, 'kaiju': s_kaiju, 'brick': s_brick, 'standoff': s_standoff, 'train': s_train}


def main():
    os.makedirs(OUT, exist_ok=True); shots = []
    only = sys.argv[sys.argv.index('--only') + 1].split(',') if '--only' in sys.argv else None
    for sid, fn in ANIME.items():
        if only and sid not in only: continue
        P.rng = np.random.default_rng(len(sid) * 41)
        im = fn().convert('RGB')
        im.quantize(255, dither=Image.NONE).save(os.path.join(OUT, 'story-' + sid + '_bg.png'), optimize=True)
        shots.append(im); print('anime', sid)
    if '--preview' in sys.argv:
        sheet = Image.new('RGB', (W * 2 * 2, H * 2 * ((len(shots) + 1) // 2)))
        for i, im in enumerate(shots): sheet.paste(im.resize((W * 2, H * 2), Image.NEAREST), ((i % 2) * W * 2, (i // 2) * H * 2))
        sheet.save(sys.argv[sys.argv.index('--preview') + 1])


if __name__ == '__main__':
    main()

"""WIPERWARE's face screens: 64x64 pictures for the screen on his head (PS1-sized textures, drawn pixel by pixel
with PIL, no smoothing). The default is the skull (wiperware_3d.skull_texture); these are his five moods:
SMUG, FURIOUS, LAUGHING, SCANNING and CORRUPTED."""
import random
from PIL import Image, ImageDraw

W = (250, 246, 238); K = (18, 10, 12); RED = (196, 20, 28); DRED = (140, 10, 18); HOT = (255, 60, 60)

# a tiny 3x5 pixel font for the words on his screen
GLYPHS = {
    'H': ['101', '101', '111', '101', '101'], 'A': ['010', '101', '111', '101', '101'], 'E': ['111', '100', '110', '100', '111'],
    'R': ['110', '101', '110', '101', '101'], '!': ['010', '010', '010', '000', '010'], '?': ['110', '001', '010', '000', '010'],
    'S': ['011', '100', '010', '001', '110'], 'C': ['011', '100', '100', '100', '011'], 'N': ['101', '111', '111', '111', '101'],
    'O': ['010', '101', '101', '101', '010'], ':': ['000', '010', '000', '010', '000'], ')': ['100', '010', '010', '010', '100'],
    '.': ['000', '000', '000', '000', '010'], 'X': ['101', '101', '010', '101', '101'], ' ': ['000'] * 5,
    'I': ['111', '010', '010', '010', '111'], 'G': ['011', '100', '101', '101', '011'], 'L': ['100', '100', '100', '100', '111'],
    '0': ['111', '101', '101', '101', '111'], '%': ['101', '001', '010', '100', '101'],
    '_': ['000', '000', '000', '000', '111'], '-': ['000', '000', '111', '000', '000'],
    'l': ['100', '100', '100', '100', '110'], 'o': ['000', '010', '101', '101', '010'],
    'D': ['110', '101', '101', '101', '110'], 'Y': ['101', '101', '010', '010', '010'],
}


def word(d, x, y, text, col, s=1):
    """Writes `text` in the 3x5 pixel font at (x, y), each font pixel s x s."""
    for ch in text:
        for r, row in enumerate(GLYPHS.get(ch, GLYPHS[' '])):
            for c, bit in enumerate(row):
                if bit == '1': d.rectangle((x + c * s, y + r * s, x + c * s + s - 1, y + r * s + s - 1), fill=col)
        x += 4 * s


def backdrop(bg=RED, dark=DRED, seed=2, lines=(170, 14, 22)):
    """The screen's red glow: scrolling binary in a darker red and scanlines."""
    im = Image.new('RGB', (64, 64), bg); d = ImageDraw.Draw(im); rr = random.Random(seed)
    for y in range(1, 64, 5):
        for x in range(1, 64, 4):
            if rr.random() < 0.7:
                if rr.random() < 0.5: d.rectangle((x, y, x, y + 2), fill=dark)
                else: d.rectangle((x, y, x + 1, y + 2), outline=dark)
    for y in range(0, 64, 2): d.line((0, y, 63, y), fill=lines)
    return im, d


def smug():
    """SMUG: a white pixel face with heavy half-closed lids, one brow up, and a lopsided smirk. ':)' in the corner."""
    im, d = backdrop()
    for ex, lift in ((20, 0), (44, -3)):
        d.rectangle((ex - 7, 22 + lift, ex + 7, 30 + lift), fill=W)                    # the eye
        d.rectangle((ex - 8, 18 + lift, ex + 8, 25 + lift), fill=RED)                 # the heavy lid over its top half
        d.line((ex - 8, 25 + lift, ex + 8, 25 + lift), fill=K, width=2)
        d.rectangle((ex + 1, 26 + lift, ex + 5, 30 + lift), fill=K)                   # pupils looking sideways at you
        d.rectangle((ex + 3, 27 + lift, ex + 3, 27 + lift), fill=HOT)
    d.line((13, 15, 26, 17), fill=W, width=2); d.line((38, 12, 51, 8), fill=W, width=2)   # one brow flat, one raised
    pts = [(16, 44), (24, 45), (32, 45), (40, 43), (47, 39), (51, 34)]                 # the smirk, pulled up on one side
    d.line(pts, fill=W, width=3); d.line((51, 34, 53, 37), fill=W, width=2)
    word(d, 49, 54, ':)', W)
    return im


def furious():
    """FURIOUS: the screen burns darker, two slanted glowing eyes under a hard V brow, a clenched jagged grin,
    veins of red static round the edge and '!!'."""
    im, d = backdrop(bg=(110, 6, 10), dark=(60, 2, 6), seed=5, lines=(90, 4, 8))
    rr = random.Random(6)
    for _ in range(26):                                                                # cracks / veins at the edges
        x, y = rr.choice(((rr.randrange(64), rr.choice((0, 63))), (rr.choice((0, 63)), rr.randrange(64))))
        for _ in range(5):
            nx, ny = x + rr.randint(-4, 4), y + rr.randint(-4, 4)
            d.line((x, y, nx, ny), fill=(230, 30, 36)); x, y = nx, ny
    d.polygon([(8, 20), (28, 28), (28, 34), (10, 30)], fill=HOT); d.polygon([(56, 20), (36, 28), (36, 34), (54, 30)], fill=HOT)   # eyes
    d.polygon([(12, 24), (26, 29), (26, 32), (13, 28)], fill=(255, 230, 200)); d.polygon([(52, 24), (38, 29), (38, 32), (51, 28)], fill=(255, 230, 200))
    d.line((6, 14, 30, 24), fill=W, width=3); d.line((58, 14, 34, 24), fill=W, width=3)   # the V brow
    d.rectangle((14, 40, 50, 52), fill=W); d.rectangle((14, 40, 50, 52), outline=K)  # the clenched grin
    for x in range(18, 50, 5): d.line((x, 40, x, 52), fill=K)
    d.line((14, 46, 50, 46), fill=K)
    word(d, 54, 3, '!!', W)
    return im


def laughing():
    """LAUGHING: the skull thrown back with its jaw hanging open, eyes squeezed shut into > <, tears of static,
    HA HA HA all over the screen."""
    im, d = backdrop(seed=9)
    word(d, 2, 3, 'HA', W); word(d, 44, 6, 'HA', W); word(d, 3, 52, 'HA', (255, 200, 200)); word(d, 46, 55, 'HA', W)
    d.ellipse((17, 9, 47, 37), fill=W)                                                # skull, tipped back
    d.line((21, 18, 28, 22), fill=K, width=2); d.line((28, 22, 21, 26), fill=K, width=2)   # >
    d.line((43, 18, 36, 22), fill=K, width=2); d.line((36, 22, 43, 26), fill=K, width=2)   # <
    d.polygon([(32, 27), (30, 31), (34, 31)], fill=K)
    d.rectangle((22, 32, 42, 35), fill=W)
    for x in range(24, 42, 4): d.line((x, 32, x, 35), fill=K)                      # top teeth
    d.polygon([(20, 36), (44, 36), (40, 41), (24, 41)], fill=K)                       # the open mouth
    d.rectangle((22, 42, 42, 48), fill=W)                                             # the dropped jaw
    for x in range(24, 42, 4): d.line((x, 42, x, 45), fill=K)
    for tx in (19, 45):                                                               # tears
        for k in range(4): d.point((tx + (k % 2), 28 + k * 3), fill=(255, 200, 200))
    return im


def scanning():
    """SCANNING: one huge pixel eye looking you over, a crosshair locked on, a sweeping scan line and a loading bar."""
    im, d = backdrop(seed=12)
    d.ellipse((6, 14, 58, 46), fill=W)                                               # the eye
    d.ellipse((22, 16, 42, 44), fill=(255, 70, 70)); d.ellipse((26, 20, 38, 40), fill=(150, 10, 18))   # iris
    d.rectangle((29, 25, 35, 35), fill=K); d.rectangle((30, 26, 31, 27), fill=W)    # pupil + glint
    d.line((6, 30, 22, 30), fill=K); d.line((42, 30, 58, 30), fill=K)
    for y in (14, 46): d.line((14, y, 50, y), fill=RED)                               # lids
    d.line((32, 8, 32, 52), fill=(255, 255, 255)); d.line((4, 30, 60, 30), fill=(255, 255, 255))   # crosshair
    for a, b in (((24, 22), (40, 38)),): d.rectangle((a[0], a[1], b[0], b[1]), outline=(255, 255, 255))
    d.line((0, 40, 63, 40), fill=(255, 120, 120))                                    # the scan line sweeping down
    word(d, 3, 53, 'SCAN', W); d.rectangle((22, 54, 60, 58), outline=W); d.rectangle((24, 56, 46, 56), fill=W)
    word(d, 54, 3, '?', W, 2)
    return im


def corrupted():
    """CORRUPTED (hurt): the skull torn into shifted bands, red/cyan split, X X eyes, dead blocks and static -
    the screen is breaking."""
    base = Image.new('RGB', (64, 64), (60, 8, 14)); d = ImageDraw.Draw(base); rr = random.Random(14)
    for _ in range(500): d.point((rr.randrange(64), rr.randrange(64)), fill=rr.choice(((110, 20, 30), (30, 4, 8), (200, 200, 200))))
    d.ellipse((17, 8, 47, 38), fill=W); d.rectangle((22, 30, 42, 44), fill=W)
    for cx in (25, 39):                                                               # X X eyes
        d.line((cx - 4, 17, cx + 4, 25), fill=K, width=2); d.line((cx + 4, 17, cx - 4, 25), fill=K, width=2)
    for x in range(24, 42, 4): d.line((x, 38, x, 44), fill=K)
    d.line((23, 41, 41, 41), fill=K)
    im = base.copy()
    for y0, h, dx in ((6, 5, 6), (18, 3, -5), (27, 4, 9), (36, 6, -7), (46, 3, 4)):  # shifted bands
        band = base.crop((0, y0, 64, y0 + h)); im.paste(band, (dx, y0))
    r, g, b = im.split()
    r = r.transform((64, 64), Image.AFFINE, (1, 0, -2, 0, 1, 0)); b = b.transform((64, 64), Image.AFFINE, (1, 0, 2, 0, 1, 0))
    im = Image.merge('RGB', (r, g, b)); d = ImageDraw.Draw(im)
    for _ in range(7):                                                                # dead blocks
        x, y = rr.randrange(60), rr.randrange(60); d.rectangle((x, y, x + rr.randint(2, 8), y + rr.randint(1, 3)), fill=rr.choice((K, (0, 200, 220), W)))
    word(d, 2, 56, 'ERR', (255, 230, 230)); word(d, 46, 2, 'X.X', W)
    return im


def talk(open_k):
    """TALKING (angry - shown whenever one of Mason's clips plays, the mouth following the sound): FURIOUS's burning
    screen and V brow, the eyes narrowed, and a mouth open by `open_k` (0 shut, 1 half, 2 wide: teeth top and bottom,
    a black throat), and a little sound meter jumping in the corner."""
    im, d = backdrop(bg=(120, 6, 12), dark=(66, 2, 6), seed=21, lines=(96, 4, 8))
    d.polygon([(8, 19), (28, 26), (28, 31), (10, 28)], fill=HOT); d.polygon([(56, 19), (36, 26), (36, 31), (54, 28)], fill=HOT)   # narrowed eyes
    d.polygon([(13, 23), (26, 27), (26, 29), (14, 26)], fill=(255, 230, 200)); d.polygon([(51, 23), (38, 27), (38, 29), (50, 26)], fill=(255, 230, 200))
    d.line((6, 12, 30, 23), fill=W, width=3); d.line((58, 12, 34, 23), fill=W, width=3)   # the V brow
    h = (2, 7, 13)[open_k]; top = 44 - h // 2
    if open_k == 0:
        d.rectangle((14, 41, 50, 49), fill=W); d.rectangle((14, 41, 50, 49), outline=K)
        for x in range(18, 50, 5): d.line((x, 41, x, 49), fill=K)
        d.line((14, 45, 50, 45), fill=K)
    else:
        d.polygon([(12, top - 3), (52, top - 3), (48, top + h + 4), (16, top + h + 4)], fill=K)   # the open mouth
        d.rectangle((14, top - 3, 50, top), fill=W); d.rectangle((16, top + h + 1, 48, top + h + 4), fill=W)   # teeth
        for x in range(18, 50, 5): d.line((x, top - 3, x, top), fill=K); d.line((x, top + h + 1, x, top + h + 4), fill=K)
        if open_k == 2: d.rectangle((26, top + h - 2, 38, top + h), fill=(200, 40, 50))             # a red tongue
    for i, bh in enumerate(((2, 5, 3), (4, 8, 6), (7, 10, 9))[open_k]):                            # the sound meter
        d.rectangle((50 + i * 4, 60 - bh, 52 + i * 4, 60), fill=W)
    word(d, 3, 3, '!!', W)
    return im


def fear():
    """FEAR (the end of his deletion): the screen drained dark, two huge round eyes with tiny pupils, brows pushed up,
    a small wobbling mouth, a drop of sweat, '...'."""
    im, d = backdrop(bg=(70, 8, 14), dark=(40, 2, 6), seed=31, lines=(58, 4, 10))
    for ex in (21, 43):
        d.ellipse((ex - 9, 16, ex + 9, 36), fill=W); d.ellipse((ex - 9, 16, ex + 9, 36), outline=K)
        d.rectangle((ex - 1, 25, ex + 1, 28), fill=K)                                   # tiny pupils
    d.line((12, 14, 28, 9), fill=W, width=2); d.line((52, 14, 36, 9), fill=W, width=2)   # brows pushed up
    d.line([(22, 46), (26, 44), (30, 46), (34, 44), (38, 46), (42, 44)], fill=W, width=2)   # a wobbling mouth
    d.polygon([(56, 18), (54, 23), (58, 23)], fill=(200, 230, 255)); d.ellipse((54, 22, 58, 26), fill=(200, 230, 255))   # sweat
    word(d, 3, 55, '...', W)
    return im


def flatline():
    """FLATLINE (his heart has stopped): a black screen, a faint grid, a red trace - one last blip, then flat -
    a faded skull and NO SIGNAL."""
    im = Image.new('RGB', (64, 64), (8, 2, 4)); d = ImageDraw.Draw(im)
    for x in range(0, 64, 8): d.line((x, 0, x, 63), fill=(30, 6, 10))
    for y in range(0, 64, 8): d.line((0, y, 63, y), fill=(30, 6, 10))
    d.ellipse((24, 8, 40, 24), fill=(60, 14, 20)); d.rectangle((27, 20, 37, 27), fill=(60, 14, 20))   # a faded skull
    d.rectangle((28, 14, 30, 17), fill=(8, 2, 4)); d.rectangle((34, 14, 36, 17), fill=(8, 2, 4))
    pts = [(0, 40), (14, 40), (17, 36), (20, 40), (23, 40), (26, 30), (29, 50), (32, 40), (63, 40)]
    d.line(pts, fill=(255, 40, 50), width=1); d.line([(p[0], p[1] + 1) for p in pts], fill=(140, 10, 18))
    word(d, 14, 52, 'NO SIGNAL', (255, 80, 90))
    return im


def snob(open_k=None):
    """SNOB (his win screen): looking down his nose at you - heavy half-lids over eyes rolled to the side, one brow
    arched high, a tight little closed smirk ('lol' in the corner); `open_k` 1 / 2 = talking (a small sneering mouth
    open by that much), for when he says his clips there."""
    im, d = backdrop(seed=41)
    for ex, lift in ((20, 2), (44, 0)):
        d.rectangle((ex - 8, 24 + lift, ex + 8, 31 + lift), fill=W)
        d.rectangle((ex - 9, 19 + lift, ex + 9, 27 + lift), fill=RED)                  # half-lids, nearly shut
        d.line((ex - 9, 27 + lift, ex + 9, 27 + lift), fill=K, width=2)
        d.rectangle((ex - 7, 28 + lift, ex - 3, 31 + lift), fill=K)                     # eyes rolled away to the side
    d.line((12, 17, 27, 19), fill=W, width=2)                                          # one brow flat...
    d.line((36, 14, 44, 7), fill=W, width=2); d.line((44, 7, 53, 10), fill=W, width=2) # ...one arched way up
    d.line((30, 34, 33, 38), fill=(255, 200, 200)); d.line((33, 38, 30, 38), fill=(255, 200, 200))   # nose, up in the air
    if not open_k:
        d.line([(24, 46), (32, 46), (40, 45), (44, 42)], fill=W, width=2)               # the tight smirk
    else:
        h = (0, 3, 6)[open_k]
        d.polygon([(23, 44), (41, 43), (44, 40), (40, 44 + h), (25, 45 + h)], fill=K)   # a sneer, open at one side
        d.line([(23, 44), (41, 43), (44, 40)], fill=W, width=2)
        d.rectangle((28, 44, 38, 45), fill=W)
    word(d, 46, 55, 'lol', W)
    return im


def roll(k, open_k=0):
    """THE EYE ROLL (when he lands the same attack on you again and again): heavy half-lids, the pupils sliding up and
    round over `k` (0 middle, 1 up-left, 2 up - only the whites below them, 3 up-right), a flat sideways 'ugh' mouth;
    `open_k` 1 / 2 = talking (bored, eyes still up), with '-_-' in the corner."""
    im, d = backdrop(seed=51)
    px, py = ((0, 0), (-3, -3), (0, -4), (3, -3))[k]
    for ex in (20, 44):
        d.rectangle((ex - 9, 22, ex + 9, 32), fill=W)
        d.rectangle((ex - 10, 17, ex + 10, 24 + (1 if k == 2 else 0)), fill=RED)       # the heavy lids
        d.line((ex - 10, 24, ex + 10, 24), fill=K, width=2)
        if k == 2: d.rectangle((ex - 3 + px, 25, ex + 3 + px, 26), fill=K)               # (pupils almost gone up under the lids)
        else: d.rectangle((ex - 3 + px, 26 + py + 2, ex + 3 + px, 31 + py), fill=K)
    d.line((11, 16, 28, 18), fill=W, width=2); d.line((36, 18, 53, 16), fill=W, width=2)
    if not open_k: d.line([(22, 46), (34, 46), (42, 44)], fill=W, width=2)
    else:
        h = (0, 4, 7)[open_k]
        d.ellipse((26, 42, 38, 44 + h), fill=K); d.ellipse((26, 42, 38, 44 + h), outline=W)
    word(d, 46, 55, '-_-' if open_k else '...', W)
    return im


# ------------------------------------------------------------------ DECAY MODE (his true final form): everything turns on his BLEEDING EYES
VK = (4, 0, 0); VD = (40, 0, 4); VT = (255, 40, 40); VV = (150, 0, 14); VW = (255, 120, 110); VR = (255, 30, 30)   # (SOLID RED AND BLACK)
BL = (150, 6, 18); BL2 = (220, 24, 36); BLK = (70, 0, 8)                # blood: dark, bright, nearly black


def dk_backdrop(seed=61, hot=False):
    """DECAY MODE's screen: near-black, teal static, scanlines, a crack through the glass (`hot`: it flares)."""
    import math
    im = Image.new('RGB', (64, 64), VK); d = ImageDraw.Draw(im); rr = random.Random(seed)
    for _ in range(80): d.point((rr.randint(0, 63), rr.randint(0, 63)), fill=rr.choice((VD, VD, (70, 0, 8))))
    for y in range(0, 64, 2): d.line((0, y, 63, y), fill=(14, 0, 2))
    x, y, a = 63, 3, 2.5; pts = [(x, y)]
    for _ in range(6): a += rr.uniform(-0.6, 0.6); x += 5 * math.cos(a); y += 5 * math.sin(a); pts.append((x, y))
    d.line(pts, fill=VW if hot else VT)
    return im, d


def bleed(d, x, y, seed, long=1.0, wide=3):
    """Blood pouring from an eye at (x, y) down the screen: a thick main run, thinner runs beside it, drops at the ends."""
    rr = random.Random(seed)
    for k, (dx, w, ln) in enumerate(((0, wide, 1.0), (-3, 1, 0.6), (3, 1, 0.75), (-1, 1, 0.4))):
        ln = int((26 + rr.randint(0, 12)) * ln * long); xx = x + dx
        for yy in range(y, min(63, y + ln)):
            xx += rr.choice((0, 0, 0, 1, -1)) if k else 0
            d.line((xx - w // 2, yy, xx + (w - 1) // 2, yy), fill=BL2 if yy < y + 3 or (yy + k) % 7 == 0 else BL)
        if k == 0: e = min(63, y + ln); d.ellipse((xx - w, e - 1, xx + w, e + 2), fill=BL2)
    d.line((x - wide, y, x - wide, y + 6), fill=BLK)


def hollow(d, x, y, rx, ry, pin=(0, 0)):
    """A hollow eye: a black ragged socket with a red rim and a tiny white pinprick for a pupil (off-centre by `pin`)."""
    d.ellipse((x - rx - 1, y - ry - 1, x + rx + 1, y + ry + 1), fill=BL)
    d.ellipse((x - rx, y - ry, x + rx, y + ry), fill=(0, 0, 0))
    d.point((x + pin[0], y + pin[1]), fill=(255, 90, 80))


def bloodshot(d, x, y, r, pupil=1):
    """A wide bloodshot eye: off-white, red veins creeping in from the edge, a tiny pupil."""
    import math
    d.ellipse((x - r, y - r, x + r, y + r), fill=VW); d.ellipse((x - r, y - r, x + r, y + r), outline=BL)
    rr = random.Random(x * 7 + y)
    for k in range(7):
        a = rr.uniform(0, 6.28); p0 = (x + math.cos(a) * r, y + math.sin(a) * r); p1 = (x + math.cos(a + 0.3) * r * 0.45, y + math.sin(a + 0.3) * r * 0.45)
        d.line((p0, p1), fill=BL2)
    d.ellipse((x - pupil, y - pupil, x + pupil, y + pupil), fill=(0, 0, 0))


def dk_idle():
    """DECAY (rest): two hollow black eyes with pinprick pupils, both pouring blood down the screen, and a smile sewn
    shut and torn at one end."""
    im, d = dk_backdrop()
    bleed(d, 20, 28, 1); bleed(d, 44, 28, 2, 0.9)
    hollow(d, 20, 22, 7, 8, (2, 1)); hollow(d, 44, 22, 7, 8, (-2, 1))
    d.line([(14, 47), (24, 50), (36, 50), (46, 47)], fill=VW); d.line([(46, 47), (52, 42)], fill=BL2)
    for x in range(16, 46, 4): d.line((x, 46, x + 1, 52), fill=(130, 0, 10))
    return im


def dk_rage():
    """DECAY (rage): wide bloodshot eyes with pinprick pupils, blood gushing, the lids torn back, teeth bared."""
    im, d = dk_backdrop(hot=True)
    bleed(d, 19, 30, 3, 1.1, 3); bleed(d, 45, 30, 4, 1.1, 3)
    bloodshot(d, 19, 22, 9); bloodshot(d, 45, 22, 9)
    d.line((8, 11, 28, 16), fill=BL2, width=2); d.line((56, 11, 36, 16), fill=BL2, width=2)
    d.rectangle((14, 42, 50, 52), fill=(0, 0, 0))
    for x in range(14, 50, 3): d.polygon([(x, 42), (x + 3, 42), (x + 1, 47)], fill=VW); d.polygon([(x, 52), (x + 3, 52), (x + 1, 48)], fill=VW)
    return im


def dk_laugh():
    """DECAY (laughing): eyes squeezed into crescents that still bleed, a grin far too wide, too many teeth, blood
    running into it."""
    im, d = dk_backdrop(seed=63)
    for ex in (19, 45): d.arc((ex - 9, 14, ex + 9, 30), 200, 340, fill=BL2, width=3); bleed(d, ex, 26, ex, 0.7)
    d.chord((4, 26, 60, 60), 0, 180, fill=(0, 0, 0)); d.arc((4, 26, 60, 60), 0, 180, fill=BL2)
    for x in range(8, 58, 3): d.rectangle((x, 43, x + 1, 46), fill=VW)
    for x in range(13, 52, 3): d.rectangle((x, 55, x + 1, 57), fill=VW)
    for x in (18, 44): d.line((x, 43, x, 50), fill=BL2)
    return im


def dk_talk(open_k):
    """DECAY (talking - his clips in DECAY MODE): the hollow bleeding eyes and the sewn mouth tearing open by `open_k`
    (0 / 1 / 2), blood drooling out of it."""
    im, d = dk_backdrop(seed=64)
    bleed(d, 20, 28, 1); bleed(d, 44, 28, 2, 0.9)
    hollow(d, 20, 22, 7, 8, (1, 0)); hollow(d, 44, 22, 7, 8, (-1, 0))
    h = (2, 6, 11)[open_k]
    d.polygon([(14, 46), (50, 45), (46, 47 + h), (18, 47 + h)], fill=(0, 0, 0))
    d.line([(14, 46), (24, 47), (36, 47), (50, 45)], fill=VW)
    for x in range(18, 48, 5): d.rectangle((x, 47, x + 2, 48), fill=VW)
    if open_k: d.line((30, 47 + h, 30, 58), fill=BL2); d.line((34, 47 + h, 35, 62), fill=BL)
    return im


def dk_scream():
    """DECAY (THE HOLLOW CHOIR / the head smash): blown-out black sockets with blood falling out of them like
    waterfalls, a mouth pulled down past the bottom of the screen, the picture twisting."""
    im, d = dk_backdrop(seed=65, hot=True)
    for ex in (18, 46): bleed(d, ex, 30, ex + 5, 1.3, 4); hollow(d, ex, 20, 8, 12)
    d.ellipse((22, 36, 42, 82), fill=(0, 0, 0)); d.ellipse((22, 36, 42, 82), outline=BL2)
    import numpy as np
    a = np.array(im); yy, xx = np.mgrid[0:64, 0:64]; r = np.hypot(xx - 32, yy - 32); th = np.arctan2(yy - 32, xx - 32) + 0.5 * np.clip(1 - r / 34, 0, 1)
    sx = np.clip(np.round(32 + r * np.cos(th)), 0, 63).astype(int); sy = np.clip(np.round(32 + r * np.sin(th)), 0, 63).astype(int)
    return Image.fromarray(a[sy, sx])


def dk_hurt():
    """DECAY (hit hard / his head smashed): one eye burst - a red splash - the other squeezed shut and bleeding, blood
    spattered across the glass."""
    im, d = dk_backdrop(seed=66, hot=True)
    rr = random.Random(5)
    for _ in range(30): x, y = 20 + rr.randint(-14, 14), 22 + rr.randint(-12, 14); d.rectangle((x, y, x + rr.randint(0, 2), y + rr.randint(0, 2)), fill=rr.choice((BL, BL2)))
    d.ellipse((13, 15, 27, 29), fill=BL2); d.ellipse((16, 18, 24, 26), fill=BLK); bleed(d, 20, 28, 9, 1.2, 3)
    d.line((36, 18, 52, 24), fill=VW, width=2); d.line((36, 28, 52, 24), fill=VW, width=2); bleed(d, 44, 28, 8, 0.8)
    d.line([(16, 48), (24, 44), (32, 49), (40, 44), (48, 48)], fill=VW, width=2)
    return im


def dk_boot():
    """The screen rebooting in DECAY MODE: DECAY.SYS in red, the letters dripping, and a loading bar."""
    im, d = dk_backdrop(seed=67)
    word(d, 12, 14, 'DECAY', BL2, 2); word(d, 20, 28, '.SYS', VV)
    for x in (14, 23, 31, 41, 49): d.line((x, 24, x, 24 + (x * 7) % 9), fill=BL)
    d.rectangle((8, 44, 56, 50), outline=VW); d.rectangle((10, 46, 40, 48), fill=BL2)
    return im


def dk_fear():
    """DECAY (afraid - nearly deleted): wide bloodshot eyes shrunk to pinpricks, crying blood, a mouth stitched tight."""
    im, d = dk_backdrop(seed=68)
    bleed(d, 20, 31, 11); bleed(d, 44, 31, 12)
    bloodshot(d, 20, 22, 9, 0); bloodshot(d, 44, 22, 9, 0)
    d.line([(16, 49), (22, 47), (28, 49), (34, 47), (40, 49), (46, 47)], fill=VW)
    return im


def dk_void():
    """DECAY (the bouncing eye): his screen emptied to black and red static - the game bounces his loose eye around on
    it (wiperwareDecay.js, THE DRAGON NEST)."""
    im, d = dk_backdrop(seed=69, hot=True); rr = random.Random(70)
    for _ in range(140): d.point((rr.randint(0, 63), rr.randint(0, 63)), fill=rr.choice(((90, 0, 8), (160, 0, 14), (30, 0, 2))))
    return im

FACES = {'smug': smug, 'furious': furious, 'laughing': laughing, 'scanning': scanning, 'corrupted': corrupted,
         'talk0': lambda: talk(0), 'talk1': lambda: talk(1), 'talk2': lambda: talk(2), 'fear': fear, 'flatline': flatline,
         'snob': lambda: snob(), 'snob1': lambda: snob(1), 'snob2': lambda: snob(2),
         'roll0': lambda: roll(0), 'roll1': lambda: roll(1), 'roll2': lambda: roll(2), 'roll3': lambda: roll(3), 'bored1': lambda: roll(2, 1), 'bored2': lambda: roll(2, 2),
         'dk_idle': dk_idle, 'dk_rage': dk_rage, 'dk_laugh': dk_laugh, 'dk_talk0': lambda: dk_talk(0), 'dk_talk1': lambda: dk_talk(1), 'dk_talk2': lambda: dk_talk(2),
         'dk_scream': dk_scream, 'dk_hurt': dk_hurt, 'dk_boot': dk_boot, 'dk_fear': dk_fear, 'dk_void': dk_void}

if __name__ == '__main__':
    import sys
    sheet = Image.new('RGB', (68 * len(FACES) + 4, 72), (30, 30, 34))
    for i, f in enumerate(FACES.values()): sheet.paste(f(), (4 + i * 68, 4))
    sheet.resize((sheet.width * 4, sheet.height * 4), Image.NEAREST).save(sys.argv[1] if len(sys.argv) > 1 else '/tmp/faces.png')

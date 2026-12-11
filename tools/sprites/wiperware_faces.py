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


FACES = {'smug': smug, 'furious': furious, 'laughing': laughing, 'scanning': scanning, 'corrupted': corrupted}

if __name__ == '__main__':
    import sys
    sheet = Image.new('RGB', (64 * 5 + 24, 72), (30, 30, 34))
    for i, f in enumerate(FACES.values()): sheet.paste(f(), (4 + i * 68, 4))
    sheet.resize((sheet.width * 4, sheet.height * 4), Image.NEAREST).save(sys.argv[1] if len(sys.argv) > 1 else '/tmp/faces.png')

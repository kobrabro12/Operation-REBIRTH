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
    'T': ['111', '010', '010', '010', '010'], 'K': ['101', '110', '100', '110', '101'], 'P': ['110', '101', '110', '100', '100'],
    'B': ['110', '101', '110', '101', '110'], 'W': ['101', '101', '111', '111', '101'], 'U': ['101', '101', '101', '101', '111'],
    'M': ['101', '111', '111', '101', '101'], "'": ['010', '010', '000', '000', '000'], '>': ['100', '010', '001', '010', '100'],
    '1': ['010', '110', '010', '010', '111'], '2': ['110', '001', '010', '100', '111'], '3': ['110', '001', '010', '001', '110'],
    '4': ['101', '101', '111', '001', '001'], '5': ['111', '100', '110', '001', '110'], '6': ['011', '100', '110', '101', '010'],
    '7': ['111', '001', '010', '010', '010'], '8': ['010', '101', '010', '101', '010'], '9': ['010', '101', '011', '001', '110'],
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


# ------------------------------------------------------------------ THE FINAL KILL (your last life, about to fly off)
def kill_lock():
    """TARGET LOCKED (he catches you with his program): a dark screen, both eyes are red crosshairs fixed on you, a thin
    flat line of a grin, LOCK blinking in the corner."""
    im, d = backdrop(bg=(60, 4, 10), dark=(34, 2, 6), seed=61, lines=(48, 2, 6))
    for ex in (20, 44):
        d.ellipse((ex - 9, 17, ex + 9, 35), outline=HOT, width=2)                       # the reticle
        d.line((ex - 12, 26, ex - 4, 26), fill=HOT); d.line((ex + 4, 26, ex + 12, 26), fill=HOT)
        d.line((ex, 14, ex, 22), fill=HOT); d.line((ex, 30, ex, 38), fill=HOT)
        d.rectangle((ex - 1, 25, ex + 1, 27), fill=W)                                   # locked: a white dot
    d.line((6, 12, 28, 16), fill=W, width=2); d.line((58, 12, 36, 16), fill=W, width=2)
    d.line([(16, 46), (32, 48), (48, 46)], fill=W, width=2)                             # the flat grin
    word(d, 3, 55, 'LOCK', HOT)
    return im


def kill_talk(open_k):
    """THE TAUNT (shown while he says the final kill's clips, the mouth following the sound): looking down at you
    under heavy half-lids, one brow cocked, a wide grin of jagged teeth open by `open_k` (0 shut, 1 half, 2 wide),
    'lol' in the corner."""
    im, d = backdrop(bg=(170, 12, 22), dark=(110, 6, 14), seed=63)
    for ex, lift in ((20, 1), (44, -2)):
        d.rectangle((ex - 8, 21 + lift, ex + 8, 29 + lift), fill=W)
        d.rectangle((ex - 9, 16 + lift, ex + 9, 24 + lift), fill=RED)                   # heavy lids
        d.line((ex - 9, 24 + lift, ex + 9, 24 + lift), fill=K, width=2)
        d.rectangle((ex - 2, 25 + lift, ex + 2, 29 + lift), fill=K)                     # looking DOWN at you
    d.line((11, 15, 27, 17), fill=W, width=2); d.line((37, 12, 45, 6), fill=W, width=2); d.line((45, 6, 54, 9), fill=W, width=2)
    h = (2, 6, 11)[open_k]; top = 40
    d.polygon([(8, top - 4), (56, top - 4), (50, top + h + 4), (14, top + h + 4)], fill=K)   # the grin, wide as the screen
    for x in range(10, 55, 5):                                                          # jagged teeth, top and bottom
        d.polygon([(x, top - 4), (x + 4, top - 4), (x + 2, top + 1)], fill=W)
        d.polygon([(x + 2, top + h + 4), (x + 6, top + h + 4), (x + 4, top + h - 1)], fill=W)
    if open_k == 2: d.rectangle((26, top + h - 1, 38, top + h + 1), fill=(220, 50, 60))
    word(d, 49, 55, 'lol', W)
    return im


def kill_grin():
    """GG (his hands come together): the eyes squeezed into happy ^ ^ crescents, the widest grin of jagged teeth,
    GG in the corner."""
    im, d = backdrop(bg=(190, 16, 26), dark=(130, 8, 16), seed=65)
    for ex in (20, 44):
        d.line([(ex - 8, 28), (ex, 20), (ex + 8, 28)], fill=W, width=3)                 # ^ ^
    d.polygon([(6, 36), (58, 36), (52, 54), (12, 54)], fill=K)
    for x in range(8, 57, 5):
        d.polygon([(x, 36), (x + 4, 36), (x + 2, 42)], fill=W); d.polygon([(x + 1, 54), (x + 5, 54), (x + 3, 48)], fill=W)
    word(d, 3, 3, 'GG', W)
    return im


def kill_smash():
    """SMASH (the moment his hands crush you): a manic screen - eyes blown wide with pinprick pupils under a hard V
    brow, teeth clenched in a huge grin, cracks round the edge, '!!!'."""
    im, d = backdrop(bg=(120, 6, 12), dark=(70, 2, 8), seed=67, lines=(96, 4, 8))
    rr = random.Random(68)
    for _ in range(18):
        x, y = rr.choice(((rr.randrange(64), rr.choice((0, 63))), (rr.choice((0, 63)), rr.randrange(64))))
        for _ in range(4):
            nx, ny = x + rr.randint(-5, 5), y + rr.randint(-5, 5); d.line((x, y, nx, ny), fill=W); x, y = nx, ny
    for ex in (20, 44):
        d.ellipse((ex - 10, 15, ex + 10, 35), fill=W); d.ellipse((ex - 10, 15, ex + 10, 35), outline=K)
        d.rectangle((ex - 1, 24, ex + 1, 26), fill=K)                                   # pinprick pupils
    d.line((6, 10, 30, 20), fill=W, width=3); d.line((58, 10, 34, 20), fill=W, width=3)
    d.rectangle((8, 40, 56, 54), fill=W); d.rectangle((8, 40, 56, 54), outline=K)       # the clenched grin
    for x in range(12, 56, 4): d.line((x, 40, x, 54), fill=K)
    d.line((8, 47, 56, 47), fill=K)
    word(d, 3, 3, '!!!', W)
    return im


# ------------------------------------------------------------------ DECAY MODE (his true final form): ANALOG HORROR
# Every DECAY face is a found-footage frame: a low-resolution, almost-photographic face (built as light and shadow on a
# 32x32 grid, then doubled up - blocky like a bad tape), run through a dying VCR (grain, rows slipping sideways, a
# tracking band, light bleeding right, a dark vignette), then mapped onto a red-to-black ramp (DECAY MODE is solid red
# and black) with PLAY > and a timestamp burnt in. Blood is painted on after, in red.
import numpy as np

RAMP = [(0.0, (0, 0, 0)), (0.22, (34, 0, 4)), (0.48, (110, 6, 14)), (0.74, (205, 36, 36)), (1.0, (255, 196, 184))]
BLOOD, BLOOD2 = (200, 6, 18), (255, 40, 40)


def tone(L):
    """Light (0..1) -> DECAY's red-to-black ramp (an RGB array)."""
    L = np.clip(L, 0, 1); out = np.zeros(L.shape + (3,))
    for (a, ca), (b, cb) in zip(RAMP, RAMP[1:]):
        m = (L >= a) & (L <= b); k = ((L - a) / (b - a))[..., None]
        out[m] = (np.array(ca) + (np.array(cb) - np.array(ca)) * k)[m]
    return out


def blob(L, x, y, rx, ry, v, soft=1.0):
    """Paints a soft oval of light `v` (dark if low) into the 32x32 light field L, centred x, y."""
    yy, xx = np.mgrid[0:L.shape[0], 0:L.shape[1]]
    d = ((xx - x) / rx) ** 2 + ((yy - y) / ry) ** 2
    k = np.clip((1 - d) / max(0.05, 0.35 * soft) , 0, 1)
    L[:] = L * (1 - k) + v * k


def head(rx=10, ry=13, cx=16, cy=15, seed=1):
    """A pale face in the dark (32x32 light): the oval lit from above, cheek and brow shadows, a nose's shade, grain."""
    rr = np.random.default_rng(seed); L = 0.06 + rr.random((32, 32)) * 0.05
    blob(L, cx, cy, rx, ry, 0.72, 1.4); blob(L, cx, cy - ry * 0.35, rx * 0.8, ry * 0.5, 0.84, 1.5)
    blob(L, cx, cy + ry * 0.55, rx * 0.7, ry * 0.3, 0.6, 1.5)
    blob(L, cx, cy + ry * 0.1, 1.4, ry * 0.22, 0.5, 1.0)
    return L


def vhs(L, seed, band=None, shift=4, ghost=0):
    """The dying VCR: doubles the 32x32 field to 64x64 (blocky), adds grain, slips a few rows sideways, runs a noisy
    tracking band through it (`band` = its row), lets light bleed right, darkens the corners; `ghost` = a faint copy
    shifted that far (a shaking camera). Returns light 64x64."""
    rr = np.random.default_rng(seed)
    F = np.kron(L, np.ones((2, 2)))
    if ghost: F = np.maximum(F, np.roll(F, ghost, axis=1) * 0.45)
    F = F + (rr.random(F.shape) - 0.5) * 0.14
    for _ in range(shift): y = rr.integers(0, 60); h = rr.integers(1, 4); F[y:y + h] = np.roll(F[y:y + h], rr.integers(-5, 6), axis=1)
    b = rr.integers(6, 54) if band is None else band
    F[b:b + 4] = F[b:b + 4] * 0.5 + rr.random((min(4, 64 - b), 64)) * 0.6
    F = np.maximum(F, np.roll(F, 1, axis=1) * 0.7)
    yy, xx = np.mgrid[0:64, 0:64]; F *= np.clip(1.25 - np.hypot(xx - 32, yy - 32) / 40, 0.25, 1)
    for y in range(0, 64, 2): F[y] *= 0.86
    return F


def burn(F, seed, label='PLAY >', clock=True):
    """The light field to a picture, with the tape's text burnt in: `label` top-left, a timestamp bottom-right."""
    im = Image.fromarray(tone(F).astype(np.uint8)); d = ImageDraw.Draw(im)
    if label: word(d, 3, 3, label, (255, 150, 140))
    if clock: rr = random.Random(seed); word(d, 33, 57, '0%d:%d%d:%d%d' % (rr.randint(0, 3), rr.randint(0, 5), rr.randint(0, 9), rr.randint(1, 5), rr.randint(0, 9))[:7], (255, 120, 110))
    return im, d


def tears(d, pts, long=14):
    """Blood running down from each (x, y) on the 64x64 picture."""
    for k, (x, y) in enumerate(pts):
        rr = random.Random(x * 3 + y); xx = x
        for yy in range(y, min(63, y + long + rr.randint(0, 10))):
            if rr.random() < 0.2: xx += rr.choice((-1, 1))
            d.line((xx, yy, xx + 1, yy), fill=BLOOD if yy % 5 else BLOOD2)


def dk_idle():
    """DECAY (rest): a pale face staring out of a bad tape - two black holes for eyes, blood running from them, a thin
    smile that's slightly too long."""
    L = head(seed=1); blob(L, 12, 13, 2.6, 2.4, 0.0, 0.5); blob(L, 20, 13, 2.6, 2.4, 0.0, 0.5)
    blob(L, 16, 22, 6.5, 0.8, 0.12, 0.6)
    im, d = burn(vhs(L, 11), 11); tears(d, [(24, 30), (40, 30)])
    return im


def dk_talk(open_k):
    """DECAY (talking): the staring face, its mouth opening by `open_k` (0 / 1 / 2) into a black hole."""
    L = head(seed=1); blob(L, 12, 13, 2.6, 2.4, 0.0, 0.5); blob(L, 20, 13, 2.6, 2.4, 0.0, 0.5)
    blob(L, 16, 22 + open_k * 0.6, 5, 0.9 + open_k * 1.4, 0.0, 0.6)
    im, d = burn(vhs(L, 20 + open_k), 11); tears(d, [(24, 30), (40, 30)])
    return im


def dk_rage():
    """DECAY (rage): the face lunging at the lens, shaking - huge black eyes, a mouth torn open on a row of teeth."""
    L = head(12, 15, seed=3); blob(L, 11, 12, 3.4, 3.2, 0.0, 0.4); blob(L, 21, 12, 3.4, 3.2, 0.0, 0.4)
    blob(L, 16, 23, 8, 3.2, 0.0, 0.5)
    for x in range(9, 24, 2): L[21, x] = 1.0; L[25, x + 1] = 0.95
    im, d = burn(vhs(L, 31, shift=7, ghost=3), 31, 'REC'); tears(d, [(22, 30), (42, 30)], 20)
    return im


def dk_laugh():
    """DECAY (laughing): eyes squeezed to black crescents, a grin wider than the face itself, full of teeth."""
    L = head(seed=4)
    for x in range(9, 15): L[13 - (1 if 10 < x < 14 else 0), x] = 0.0
    for x in range(18, 24): L[13 - (1 if 19 < x < 23 else 0), x] = 0.0
    yy, xx = np.mgrid[0:32, 0:32]; m = (((xx - 16) / 14) ** 2 + ((yy - 18) / 8) ** 2 < 1) & (yy > 19)
    L[m] = 0.0
    for x in range(4, 29, 2): L[20, x] = 0.95; L[25 - abs(x - 16) // 6, x] = 0.9
    im, d = burn(vhs(L, 41), 41); tears(d, [(22, 28), (44, 28)], 10)
    return im


def dk_scream():
    """DECAY (the choir / the head smash): the face pulled long like it's melting down the tape - long black eyes,
    a mouth stretching off the bottom."""
    L = head(8, 17, seed=5); blob(L, 12, 10, 2.2, 4.2, 0.0, 0.4); blob(L, 20, 10, 2.2, 4.2, 0.0, 0.4)
    blob(L, 16, 24, 3.4, 8, 0.0, 0.5)
    im, d = burn(vhs(L, 51, shift=8, ghost=2), 51, 'REC'); tears(d, [(24, 30), (40, 30)], 26)
    return im


def dk_hurt():
    """DECAY (hit hard): the picture tearing sideways through his face, one eye blown out white."""
    L = head(seed=6); blob(L, 12, 13, 2.6, 2.4, 1.0, 0.5); blob(L, 20, 13, 2.6, 2.4, 0.0, 0.5); blob(L, 16, 22, 6, 1.2, 0.1, 0.6)
    F = vhs(L, 61, shift=14)
    for y in range(18, 46, 3): F[y:y + 2] = np.roll(F[y:y + 2], 8 + y % 5, axis=1)
    im, d = burn(F, 61, 'ERR'); tears(d, [(40, 30)], 18)
    return im


def dk_boot():
    """DECAY.SYS booting: a test card in red - bars, a circle, DECAY.SYS and PLEASE STAND BY - on the tape."""
    L = np.zeros((32, 32))
    for i in range(8): L[:20, i * 4:(i + 1) * 4] = (7 - i) / 7
    L[20:24] = 0.3; L[24:] = 0.05
    F = vhs(L, 71, band=40, shift=2)
    im, d = burn(F, 71, '', False)
    d.ellipse((18, 6, 46, 34), outline=(255, 190, 180)); word(d, 15, 18, 'DECAY', (0, 0, 0)); word(d, 22, 25, '.SYS', (0, 0, 0))
    word(d, 4, 50, 'PLEASE STAND BY', (255, 150, 140))
    return im


def dk_fear():
    """DECAY (afraid - nearly deleted): he's far away now, a small pale face in the dark, two white pinpricks."""
    L = head(4.5, 5.5, 16, 15, seed=7) * 0.8; L[L > 0.2] *= 0.85
    L[14, 14] = 1.0; L[14, 18] = 1.0
    im, d = burn(vhs(L, 81), 81, 'PAUSE'); tears(d, [(28, 30), (36, 30)], 8)
    return im


def dk_void():
    """DECAY (the bouncing eye): the screen emptied to static - the game bounces his loose eye around on it."""
    rr = np.random.default_rng(9); L = rr.random((32, 32)) * 0.3
    im, d = burn(vhs(L, 91, shift=6), 91, 'NO SIGNAL', False)
    return im


def dk_smile():
    """DECAY (rest, now and then): no eyes at all - smooth skin where they should be - and a huge smile full of teeth."""
    L = head(seed=10); blob(L, 16, 21, 9, 3, 0.0, 0.5)
    for x in range(8, 25, 2): L[20, x] = 1.0; L[22, x + 1] = 0.9
    im, d = burn(vhs(L, 101), 101)
    return im


def dk_watch():
    """DECAY (rest, now and then): far too close - one eye fills the whole screen, veins, a pinprick pupil, watching."""
    yy, xx = np.mgrid[0:32, 0:32]; L = np.full((32, 32), 0.08)
    eye = ((xx - 16) / 15) ** 2 + ((yy - 16) / 8) ** 2 < 1; L[eye] = 0.85
    r = np.hypot(xx - 16, yy - 16); L[eye & (r < 7)] = 0.4; L[eye & (r < 5)] = 0.25; L[eye & (r < 1.5)] = 0.0
    rr = random.Random(3)
    for _ in range(8):
        a = rr.uniform(0, 6.28); x, y = 16 + math.cos(a) * 14, 16 + math.sin(a) * 7
        for _k in range(5): x += (16 - x) * 0.15 + rr.uniform(-1, 1); y += (16 - y) * 0.15; L[int(y) % 32, int(x) % 32] = 0.5
    im, d = burn(vhs(L, 111), 111)
    return im


def dk_sub():
    """A subliminal frame (shown for a few frames now and then): the smile without eyes, in negative, and DON'T LOOK."""
    L = head(seed=10); blob(L, 16, 21, 9, 3, 0.0, 0.5)
    F = 1 - vhs(L, 121, shift=10)
    im, d = burn(F, 121, '', False); word(d, 13, 28, "DON'T LOOK", (0, 0, 0), 1)
    return im
import math


# ------------------------------------------------------------------ three animated expressions (frames cycled by the game)
WHEEL = [(255, 255, 255), (255, 200, 200), (255, 130, 130), (230, 60, 70), (180, 30, 40), (130, 16, 26), (100, 10, 20), (80, 8, 16)]


def buffering(k):
    """BUFFERING (thinking up something nasty; frame k of 6): both eyes are spinning loading wheels (the right one a
    step behind), one brow cocked, the mouth a progress bar crawling along, LOADING and its dots ticking, a ? blinking."""
    im, d = backdrop(seed=31 + k % 2)
    for (cx, cy), lag in (((20, 26), 0), ((44, 26), 3)):
        d.ellipse((cx - 11, cy - 11, cx + 11, cy + 11), fill=(24, 2, 6)); d.ellipse((cx - 11, cy - 11, cx + 11, cy + 11), outline=(110, 10, 18))                 # the socket
        for i in range(8):
            import math
            q = i / 8 * math.tau - math.pi / 2
            age = (k * 8 // 6 + lag - i) % 8                                            # (the head runs round as k counts)
            x, y = cx + math.cos(q) * 7, cy + math.sin(q) * 7
            d.rectangle((round(x) - 2, round(y) - 2, round(x) + 1, round(y) + 1), fill=WHEEL[age])
    d.line((9, 12, 30, 12), fill=W, width=2); d.line((34, 13, 55, 8), fill=W, width=2)   # one brow flat, one cocked
    d.rectangle((12, 42, 52, 49), outline=W)                                            # the progress bar
    fill = 2 + k * 7
    d.rectangle((14, 44, 14 + fill, 47), fill=W)
    for x in range(16, 14 + fill, 4): d.point((x, 45), fill=RED)                         # (stripes in it)
    word(d, 4, 55, 'LOADING' + '.' * (k % 4), W)
    if k % 2 == 0: word(d, 55, 3, '?', W, 2)
    return im


def lol(k):
    """LOL (mocking you after a hit lands; frame k of 4): one eye winked shut, the other rolling at you, a wide grin with
    its tongue waggling out side to side, the face bobbing with the laugh, LOL bouncing in the corner."""
    im, d = backdrop(seed=33 + k)
    dy = (0, -2, 0, 2)[k]
    d.ellipse((10, 17 + dy, 28, 33 + dy), fill=W)                                       # the open eye
    px = (19, 21, 22, 20)[k]; d.rectangle((px - 2, 22 + dy, px + 2, 28 + dy), fill=K); d.point((px - 1, 23 + dy), fill=W)
    d.line([(37, 27 + dy), (45, 21 + dy), (53, 27 + dy)], fill=W, width=3)              # the wink: ^
    d.line((9, 13 + dy, 28, 10 + dy), fill=W, width=2); d.line((37, 16 + dy, 55, 15 + dy), fill=W, width=2)
    top = 39 + dy
    d.polygon([(10, top), (54, top), (46, top + 12), (18, top + 12)], fill=K)             # the grin, wide open
    d.rectangle((11, top, 53, top + 3), fill=W)
    for x in range(15, 53, 5): d.line((x, top, x, top + 3), fill=K)
    tx = 32 + (-4, 0, 4, 0)[k]                                                          # the tongue, waggling
    d.ellipse((tx - 6, top + 5, tx + 6, top + 17), fill=(236, 90, 110)); d.line((tx, top + 7, tx, top + 14), fill=(170, 40, 60))
    word(d, 42, (4, 2, 4, 6)[k], 'LOL', W)
    for i in range(2): d.point((8 + i * 2, 36 + dy + (k + i) % 3), fill=(255, 200, 200))   # (a tear of laughter)
    return im


def overheat(k):
    """OVERHEAT (boiling with rage after you land hit after hit; frame k of 6): the screen flickering hot, eyes of fire,
    a hard V brow shaking, a clenched grin rattling, steam boiling off the top and a thermometer climbing into the red."""
    hot = k % 2
    im, d = backdrop(bg=(150 + hot * 40, 12, 10), dark=(90, 4, 6), seed=40 + k, lines=(120 + hot * 30, 8, 8))
    sx = (-1, 1, 0, 1, -1, 0)[k]
    for cx in (19, 43):                                                                 # eyes of fire
        tip = 13 + (k * 3 + cx) % 5
        d.polygon([(cx - 8 + sx, 32), (cx - 5 + sx, 21), (cx - 2 + sx, 25), (cx + sx, tip), (cx + 3 + sx, 24), (cx + 6 + sx, 19), (cx + 8 + sx, 32)], fill=HOT)
        d.polygon([(cx - 5 + sx, 32), (cx - 2 + sx, 26), (cx + sx, tip + 6), (cx + 3 + sx, 26), (cx + 5 + sx, 32)], fill=(255, 200, 60))
        d.rectangle((cx - 2 + sx, 29, cx + 2 + sx, 32), fill=W)
    d.line((5 + sx, 12, 29 + sx, 22), fill=W, width=3); d.line((57 + sx, 12, 33 + sx, 22), fill=W, width=3)   # the V brow
    my = 41 + (0, 1, 0, -1, 1, 0)[k]
    d.rectangle((12 + sx, my, 46 + sx, my + 9), fill=W); d.rectangle((12 + sx, my, 46 + sx, my + 9), outline=K)   # the clenched grin
    for x in range(16, 46, 5): d.line((x + sx, my, x + sx, my + 9), fill=K)
    d.line((12 + sx, my + 4, 46 + sx, my + 4), fill=K)
    for i in range(4):                                                                  # steam boiling off the top
        y = 9 - (k * 2 + i * 5) % 10; x = 8 + i * 13 + (k + i) % 3
        d.ellipse((x, y, x + 6 + i % 2 * 2, y + 5), fill=(230, 220, 220) if i % 2 else (190, 170, 170))
    d.rectangle((53, 8, 59, 50), outline=W); d.ellipse((51, 48, 61, 58), fill=W)       # the thermometer
    lvl = 48 - k * 7
    d.rectangle((55, lvl, 57, 50), fill=HOT); d.ellipse((53, 50, 59, 56), fill=HOT)
    if k >= 4: word(d, 46, 2 + hot, '!', W, 2)
    return im

FACES = {'smug': smug, 'furious': furious, 'laughing': laughing, 'scanning': scanning, 'corrupted': corrupted,
         'talk0': lambda: talk(0), 'talk1': lambda: talk(1), 'talk2': lambda: talk(2), 'fear': fear, 'flatline': flatline,
         'snob': lambda: snob(), 'snob1': lambda: snob(1), 'snob2': lambda: snob(2),
         'roll0': lambda: roll(0), 'roll1': lambda: roll(1), 'roll2': lambda: roll(2), 'roll3': lambda: roll(3), 'bored1': lambda: roll(2, 1), 'bored2': lambda: roll(2, 2),
         'dk_idle': dk_idle, 'dk_rage': dk_rage, 'dk_laugh': dk_laugh, 'dk_talk0': lambda: dk_talk(0), 'dk_talk1': lambda: dk_talk(1), 'dk_talk2': lambda: dk_talk(2),
         'dk_scream': dk_scream, 'dk_hurt': dk_hurt, 'dk_boot': dk_boot, 'dk_fear': dk_fear, 'dk_void': dk_void,
         'dk_smile': dk_smile, 'dk_watch': dk_watch, 'dk_sub': dk_sub,
         'kl_lock': kill_lock, 'kl_talk0': lambda: kill_talk(0), 'kl_talk1': lambda: kill_talk(1), 'kl_talk2': lambda: kill_talk(2), 'kl_grin': kill_grin, 'kl_smash': kill_smash,
         **{'buf%d' % k: (lambda k=k: buffering(k)) for k in range(6)}, **{'lol%d' % k: (lambda k=k: lol(k)) for k in range(4)},
         **{'heat%d' % k: (lambda k=k: overheat(k)) for k in range(6)}}

if __name__ == '__main__':
    import sys
    sheet = Image.new('RGB', (68 * len(FACES) + 4, 72), (30, 30, 34))
    for i, f in enumerate(FACES.values()): sheet.paste(f(), (4 + i * 68, 4))
    sheet.resize((sheet.width * 4, sheet.height * 4), Image.NEAREST).save(sys.argv[1] if len(sys.argv) > 1 else '/tmp/faces.png')

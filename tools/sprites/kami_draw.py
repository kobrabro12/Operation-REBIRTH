"""KAMI - the paper fighter. His drawing, part by part on NU's joints (nu_draw.ORDER / RIG), animated by
trio_moves.py with the puppet rig.

An original design: a little person folded out of one sheet of white paper - every part angular, with crisp crease
lines; a head folded like a diamond with two round ink dots for eyes and a tiny ink smile; a small paper CRANE perched
on his head (NU's `hair` slot, so it bobs); a red paper sash knotted at the waist with its tail flying; a red ink seal
stamped on his chest; folded triangle mitts and feet; and a folded paper fan (red and white pleats) in his front hand
(the `mic` slot). He is white so the game can tint him for his three FOLDS (CRANE / FROG / BLADE - fighterKami.js).

Every part is a 64x64 layer facing right, feet on row 58, shaded with nu_draw.shade5. draw_parts() returns
{name: RGBA array}.
"""
import math
import numpy as np
from PIL import Image, ImageDraw
from nu_draw import blank, shade5, put, limb, hx, ORDER, RIG, composite   # noqa: F401

VARIANT = 'default'
PAPER = (0xffffff, 0xf8f6f0, 0xece8dc, 0xc4bcaa, 0x3a3430)
RED = (0xff9a8a, 0xf0503c, 0xc82a1e, 0x8a1410, 0x2a0806)
INK = 0x1a1418

VARIANTS = {
    'default': {},
    # KITSUNE (MIRACLE, shop): a fox spirit folded from shrine paper - every part redrawn by `kitsune()`; the game adds nine tails
    'kitsune': {'PAPER': (0xffffff, 0xfffaf2, 0xf4ecdc, 0xd8c8b0, 0x3a2a20), 'RED': (0xff8a6a, 0xff4a2a, 0xd8261a, 0x8a1210, 0x2a0604)},
    'newsprint': {'PAPER': (0xf4f0e0, 0xe6e0cc, 0xd4ccb4, 0xa49c84, 0x2a2620), 'RED': (0x8a8a8a, 0x5a5a5a, 0x3a3a3a, 0x1e1e1e, 0x080808)},
    'gold': {'PAPER': (0xfff8d0, 0xfce8a0, 0xf0cc60, 0xc09430, 0x3a2808), 'RED': (0xff8ac8, 0xe04a9a, 0xb02870, 0x6a1040, 0x200414)},
    # SAKURA FOLD: blossom-pink paper, a leaf-green sash
    'sakura': {'PAPER': (0xffffff, 0xffe8f0, 0xffd0e0, 0xe8a0b8, 0x4a2030), 'RED': (0x9ae88a, 0x4ab84a, 0x2a8a3a, 0x145a22, 0x041a08)},
    # BLUEPRINT: drafting paper, white lines for the seal and sash
    'blueprint': {'PAPER': (0xd8ecff, 0x9ac8ff, 0x4a8ae0, 0x2a5aa8, 0x0a1a3a), 'RED': (0xffffff, 0xf0f4ff, 0xd8e4f8, 0xa8b8d8, 0x2a3a5a)},
    # THE FIRST SCROLL: sepia parchment, an old wax red
    'scroll': {'PAPER': (0xfff0d0, 0xf0d8a8, 0xd8b880, 0xa88450, 0x3a2410), 'RED': (0xd85a4a, 0xa8302a, 0x7a1a18, 0x4a0a0a, 0x1a0404)},
    # WASHI NIGHT: indigo-dyed paper with a gold sash
    'washi': {'PAPER': (0x8a9ae0, 0x5a6ab8, 0x3a4888, 0x222c5a, 0x0a0e24), 'RED': (0xfff0b0, 0xf8d060, 0xd8a030, 0x9a6810, 0x3a2408)},
    # INKWASH: paper soaked through with ink, a crimson seal
    'inkwash': {'PAPER': (0x7a7a84, 0x56565e, 0x38383f, 0x22222a, 0x08080a), 'RED': (0xff6a6a, 0xe02a3a, 0xa81020, 0x6a0814, 0x200206)},
}

def R(name):
    """A ramp, swapped for the current costume's if it has one."""
    return VARIANTS.get(VARIANT, {}).get(name, globals()[name])

def over(a, b):
    """Lays layer b's pixels onto a."""
    m = b[..., 3] > 0; a[m] = b[m]; return a

def setp(a, pts, c):
    """Sets pixels whether or not the layer has anything there."""
    for (x, y) in pts:
        if 0 <= y < 64 and 0 <= x < 64: a[y, x] = hx(c)

def crease(a, p0, p1, c):
    """A fold line across a part (only where the part is)."""
    (x0, y0), (x1, y1) = p0, p1; n = max(abs(x1 - x0), abs(y1 - y0), 1)
    put(a, [(int(round(x0 + (x1 - x0) * i / n)), int(round(y0 + (y1 - y0) * i / n))) for i in range(n + 1)], c)

def folded(pts, pal, creases=()):
    """A flat paper polygon, shaded, with fold lines."""
    im = blank(); d = ImageDraw.Draw(im); d.polygon(pts, fill=hx(pal[2])); a = shade5(im, pal)
    for p0, p1 in creases: crease(a, p0, p1, pal[3])
    return a

# KITSUNE's own ramps
KT_GOLD = (0xfff8c8, 0xffd860, 0xe0a428, 0xa06a10, 0x3a2004)      # bells, cords, the fox's eyes
KT_WOOD = (0xd8a070, 0xb07a48, 0x8a5430, 0x5a3418, 0x1e1006)      # geta
KT_LACQ = (0x5a4a5a, 0x3a2c3a, 0x241a24, 0x140e14, 0x060406)      # black lacquer: ear tips, the nose

def kt_ribbon(a, x0, y0, length, col, phase=0.0, amp=1.4):
    """A paper ribbon hanging down from (x0, y0), waving, two pixels wide, darker on its shaded edge."""
    for i in range(length):
        x = x0 + math.sin(i * 0.45 + phase) * amp - i * 0.18
        setp(a, [(round(x), y0 + i)], col[1]); setp(a, [(round(x) + 1, y0 + i)], col[3] if i % 4 else col[2])

def kt_shide(a, x0, y0, n, pa):
    """A shide: a zig-zag streamer of folded white paper hanging from (x0, y0), n steps long."""
    for k in range(n):
        x = x0 + (2 if k % 2 else 0); y = y0 + k * 2
        for (dx, dy) in [(0, 0), (1, 0), (2, 0), (0, 1), (1, 1), (2, 1)]: setp(a, [(x + dx, y + dy)], pa[1] if dy == 0 else pa[2])
        setp(a, [(x + (3 if k % 2 == 0 else -1), y + 1)], pa[4])

def kitsune(P, PA, RD):
    """KITSUNE - a whole new KAMI: a fox spirit folded out of shrine paper. A fox mask with a long folded snout, a black
    lacquered nose, vermilion flame markings and narrow gold eyes; two tall ears (vermilion inside, lacquer tips) and a
    paper streamer tied behind them; a white haori with a vermilion collar, a twisted gold shimenawa rope for a belt
    with zig-zag shide streamers; wide pleated vermilion hakama; wide sleeves edged in vermilion; white tabi on wooden
    geta; and in his hand a kagura suzu - a bell tree of gold bells with long ribbons streaming from it."""
    # ---------------- head: the fox mask
    a = folded([(33, 8), (38, 8), (41, 11), (47, 15), (46, 17), (41, 18), (38, 21), (33, 21), (30, 16), (31, 10)], PA,
               [((38, 8), (36, 21)), ((41, 11), (46, 16)), ((31, 13), (41, 13))])
    setp(a, [(46, 15), (47, 15), (47, 16), (46, 16)], KT_LACQ[2]); setp(a, [(46, 15)], KT_LACQ[0])                 # the lacquered nose
    for (x, y) in [(41, 12), (42, 13), (43, 13), (44, 14), (45, 14)]: put(a, [(x, y)], RD[2])                        # a vermilion line down the snout
    for (x, y) in [(36, 13), (37, 13), (38, 12), (39, 12)]: put(a, [(x, y)], INK)                                    # a narrow eye, slanting up...
    for (x, y) in [(37, 12), (38, 11)]: put(a, [(x, y)], KT_GOLD[1])                                                 # ...with a gold iris above the lid
    for (x, y) in [(35, 11), (36, 10), (37, 10), (38, 10)]: put(a, [(x, y)], RD[2])                                  # a flame brow
    for (x, y) in [(34, 15), (35, 15), (36, 16), (37, 16), (38, 16)]: put(a, [(x, y)], RD[2])                        # one swoosh under the eye
    for (x, y) in [(42, 17), (43, 17), (44, 17)]: put(a, [(x, y)], RD[3])                                            # the mouth line
    P['head'] = a
    # ---------------- hair: two tall folded ears, a streamer tied behind them
    ears = blank_arr()
    kt_ribbon(ears, 27, 11, 15, RD, phase=0.5, amp=1.0); kt_ribbon(ears, 25, 12, 12, PA, phase=1.6, amp=1.2)      # the streamer
    over(ears, folded([(30, 11), (29, 0), (35, 8)], PA, [((30, 1), (32, 9))]))
    over(ears, folded([(36, 8), (40, -1), (42, 10)], PA, [((40, 0), (39, 9))]))
    for (x, y) in [(31, 4), (31, 5), (32, 6), (31, 7), (32, 8), (39, 3), (39, 4), (40, 5), (39, 6), (40, 7), (40, 8)]: setp(ears, [(x, y)], RD[2])
    for (x, y) in [(29, 0), (29, 1), (30, 1), (40, 0), (40, 1), (39, 1)]: setp(ears, [(x, y)], KT_LACQ[2])
    setp(ears, [(27, 11), (28, 11), (29, 11), (28, 10)], KT_GOLD[2])                                                           # the knot
    P['hair'] = ears
    # ---------------- torso: the haori, its vermilion collar, the shimenawa belt and its shide
    a = folded([(29, 21), (37, 21), (40, 25), (39, 33), (41, 41), (26, 41), (27, 33), (26, 25)], PA, [((26, 25), (31, 33)), ((40, 25), (36, 33))])
    for k in range(4): put(a, [(32 - k // 2, 21 + k), (34 + k // 2, 21 + k), (33, 21 + k)], RD[2])                  # the vermilion collar
    for (x, y) in [(29, 27), (30, 28), (36, 27), (37, 28)]: put(a, [(x, y)], KT_GOLD[2])                              # gold cord ties
    for x in range(25, 42):                                                                                          # the twisted rope
        put(a, [(x, 34)], KT_GOLD[1] if (x % 3) else KT_GOLD[3]); put(a, [(x, 35)], KT_GOLD[2] if (x % 3) != 1 else KT_GOLD[3])
        setp(a, [(x, 34), (x, 35)], KT_GOLD[1] if (x % 3) else KT_GOLD[3])
    setp(a, [(x, 33) for x in range(26, 41)], KT_GOLD[4]); setp(a, [(x, 36) for x in range(26, 41)], KT_GOLD[4])
    kt_shide(a, 28, 37, 4, PA); kt_shide(a, 35, 37, 4, PA)
    P['torso'] = a
    # ---------------- legs: wide pleated hakama, white tabi on geta
    for side, hip, knee, ank in (('b', (28, 40), (25, 48), (24, 54)), ('f', (37, 40), (40, 48), (40, 54))):
        R = RD if side == 'f' else tuple(tone(c, -0.15) for c in RD)
        P[side + 'thigh'] = folded([(hip[0] - 3, hip[1] - 2), (hip[0] + 3, hip[1] - 2), (knee[0] + 3, knee[1] + 1), (knee[0] - 3, knee[1] + 1)], R,
                                   [((hip[0] - 1, hip[1]), (knee[0] - 2, knee[1])), ((hip[0] + 2, hip[1]), (knee[0] + 2, knee[1]))])
        P[side + 'shin'] = folded([(knee[0] - 3, knee[1] - 1), (knee[0] + 3, knee[1] - 1), (ank[0] + 4, ank[1]), (ank[0] - 4, ank[1])], R,
                                  [((knee[0] - 1, knee[1]), (ank[0] - 2, ank[1] - 1)), ((knee[0] + 2, knee[1]), (ank[0] + 2, ank[1] - 1))])
        x0 = ank[0] - 3
        a = folded([(x0, 53), (x0 + 5, 53), (x0 + 8, 55), (x0 + 8, 56), (x0, 56)], PA)                               # the tabi
        over(a, folded([(x0 - 1, 56), (x0 + 9, 56), (x0 + 9, 57), (x0 - 1, 57)], KT_WOOD))                            # the geta: a block...
        setp(a, [(x0, 58), (x0 + 1, 58), (x0 + 6, 58), (x0 + 7, 58)], KT_WOOD[3])                                    # ...on two teeth
        setp(a, [(x0 + 5, 54), (x0 + 6, 55)], RD[2])                                                                  # the thong
        P[side + 'shoe'] = a
    # ---------------- arms: wide sleeves edged in vermilion
    P['bupper'] = folded([(25, 23), (29, 23), (27, 32), (23, 31)], PA, [((27, 24), (25, 31))])
    a = folded([(21, 30), (28, 30), (29, 41), (20, 42)], PA, [((24, 31), (24, 41))])                                  # the hanging sleeve
    setp(a, [(x, 42) for x in range(20, 30)] + [(20, 41), (29, 41)], RD[2])
    over(a, folded([(24, 39), (29, 39), (26, 44)], PA)); P['bfore'] = a
    P['fupper'] = folded([(37, 23), (41, 24), (44, 31), (40, 32)], PA, [((39, 24), (42, 31))])
    a = folded([(40, 30), (44, 31), (46, 27), (43, 26)], PA)
    over(a, folded([(41, 31), (44, 30), (45, 37), (40, 37)], PA, [((42, 31), (42, 37))]))                             # the sleeve hanging from the forearm
    setp(a, [(x, 37) for x in range(40, 46)], RD[2]); P['ffore'] = a
    # ---------------- the kagura suzu: a handle angled forward, four tiers of gold bells, ribbons streaming down from it
    m = blank_arr()
    for (i, c) in enumerate([RD, PA, KT_GOLD, RD, PA]):
        kt_ribbon(m, 45 + i, 28, 13 + (i % 3) * 3, c, phase=i * 0.9, amp=1.5)
    for i in range(12):                                                                                              # the handle, up and forward
        x, y = round(45 + i * 0.5), 28 - i; setp(m, [(x, y)], KT_WOOD[2]); setp(m, [(x + 1, y)], KT_WOOD[3])
    def bell(x, y):
        for (dx, dy, c) in [(0, 0, KT_GOLD[1]), (1, 0, KT_GOLD[2]), (0, 1, KT_GOLD[2]), (1, 1, KT_GOLD[3]), (0, -1, KT_GOLD[0]), (1, -1, KT_GOLD[4])]: setp(m, [(x + dx, y + dy)], c)
    for i in range(10): setp(m, [(51 + (i > 4), 16 - i)], KT_GOLD[3])
    for (y, xs) in [(6, (51,)), (9, (49, 53)), (12, (48, 51, 54)), (15, (47, 50, 53, 56))]:
        for x in xs: bell(x, y)
    setp(m, [(51, 4), (52, 5)], KT_GOLD[0])
    P['mic'] = m
    P['ffist'] = folded([(42, 24), (47, 25), (45, 29), (42, 28)], PA)

def blank_arr(): return np.zeros((64, 64, 4), np.uint8)

def tone(c, k):
    """Colour c lightened (k > 0) or darkened (k < 0)."""
    r, g, b = (c >> 16) & 255, (c >> 8) & 255, c & 255
    if k >= 0: r, g, b = r + (255 - r) * k, g + (255 - g) * k, b + (255 - b) * k
    else: r, g, b = r * (1 + k), g * (1 + k), b * (1 + k)
    return (int(r) << 16) | (int(g) << 8) | int(b)

def draw_parts():
    """KAMI, part by part (see the top of the file)."""
    PA, RD = R('PAPER'), R('RED')
    P = {}
    # ---------------- legs: folded strips with a crease down each, triangle feet
    for side, hip, knee, ank in (('b', (28, 40), (25, 48), (24, 54)), ('f', (37, 40), (40, 48), (40, 54))):
        P[side + 'thigh'] = folded([(hip[0] - 3, hip[1] - 1), (hip[0] + 3, hip[1] - 1), (knee[0] + 2, knee[1] + 1), (knee[0] - 2, knee[1] + 1)], PA, [((hip[0], hip[1]), (knee[0], knee[1]))])
        P[side + 'shin'] = folded([(knee[0] - 2, knee[1] - 1), (knee[0] + 2, knee[1] - 1), (ank[0] + 2, ank[1]), (ank[0] - 2, ank[1])], PA, [((knee[0] + 1, knee[1]), (ank[0] + 1, ank[1] - 1))])
        x0 = ank[0] - 3
        P[side + 'shoe'] = folded([(x0, 53), (x0 + 5, 53), (x0 + 10, 58), (x0, 58)], PA, [((x0 + 2, 54), (x0 + 6, 58))])
    # ---------------- back arm: a folded tube and a triangle mitt
    P['bupper'] = folded([(25, 23), (29, 23), (27, 32), (23, 31)], PA, [((27, 24), (25, 31))])
    a = folded([(23, 30), (27, 31), (28, 36), (24, 36)], PA)
    over(a, folded([(23, 35), (29, 35), (26, 41)], PA))
    P['bfore'] = a
    # ---------------- torso: a folded body (a centre crease, two diagonal folds), the red seal, the sash and its tail
    a = folded([(29, 21), (37, 21), (40, 25), (38, 33), (39, 41), (27, 41), (28, 33), (26, 25)], PA, [((33, 21), (33, 41)), ((26, 25), (33, 31)), ((40, 25), (33, 31))])
    put(a, [(x, y) for x in range(34, 37) for y in range(26, 29)], RD[2]); put(a, [(35, 26), (35, 27), (34, 27), (36, 27)], PA[1])   # the red seal
    sash = folded([(26, 35), (40, 35), (40, 39), (26, 39)], RD)
    over(sash, folded([(27, 36), (22, 37), (16, 41), (18, 42), (23, 39), (27, 38)], RD))                 # the knot's tail, flying back
    put(sash, [(x, 37) for x in range(27, 40)], RD[1])
    over(a, sash)
    P['torso'] = a
    # ---------------- head: a folded diamond, two ink eyes, a tiny smile
    a = folded([(35, 7), (41, 13), (39, 19), (33, 21), (30, 15), (31, 10)], PA, [((35, 7), (33, 21)), ((31, 10), (41, 13))])
    put(a, [(36, 13), (37, 13), (36, 14), (37, 14)], INK); put(a, [(39, 13), (39, 14)], INK)                # the ink eyes
    put(a, [(36, 13)], 0xffffff)
    put(a, [(37, 17), (38, 17), (39, 16)], INK)                                                              # a tiny smile
    put(a, [(35, 16)], 0xffb0a0)
    P['head'] = a
    # ---------------- hair = the paper CRANE perched on his head: body, raised wings, a long neck and tail
    cr = folded([(31, 7), (36, 4), (41, 6), (36, 9)], PA, [((31, 7), (41, 6))])                             # body
    over(cr, folded([(35, 5), (28, 0), (30, 4), (34, 7)], PA, [((29, 1), (34, 6))]))                        # one wing, swept up and back
    over(cr, folded([(40, 6), (44, 2), (45, 3), (41, 7)], PA))                                               # the neck forward...
    over(cr, folded([(44, 1), (48, 2), (45, 4)], RD))                                                        # ...a red beak
    over(cr, folded([(32, 7), (24, 5), (25, 7), (31, 8)], PA))                                               # the tail, straight back
    setp(cr, [(44, 3)], INK)
    P['hair'] = cr
    # ---------------- front arm: a folded tube, a mitt; the paper fan (mic slot) - red and white pleats
    P['fupper'] = folded([(37, 23), (41, 24), (44, 31), (40, 32)], PA, [((39, 24), (42, 31))])
    P['ffore'] = folded([(40, 30), (44, 31), (46, 27), (43, 26)], PA)
    fan = blank(); df = ImageDraw.Draw(fan)
    import math
    for k in range(7):                                                                                       # seven pleats fanning up and forward from the hand
        a0 = math.radians(-55 + k * 16); a1 = math.radians(-55 + (k + 1) * 16); r = 11
        df.polygon([(44, 26), (44 + r * math.cos(a0), 26 + r * math.sin(a0)), (44 + r * math.cos(a1), 26 + r * math.sin(a1))], fill=hx(RD[2] if k % 2 else PA[2]))
    fa = np.array(fan)
    ring = np.zeros((64, 64, 4), np.uint8)
    for y in range(64):
        for x in range(64):
            if fa[y, x, 3] and any(not (0 <= y + dy < 64 and 0 <= x + dx < 64) or not fa[y + dy, x + dx, 3] for dx, dy in ((1, 0), (-1, 0), (0, 1), (0, -1))): ring[y, x] = hx(RD[4])
    over(fa, ring)
    for k in range(8):
        a0 = math.radians(-55 + k * 16)
        for r in range(3, 10): setp(fa, [(int(round(44 + r * math.cos(a0))), int(round(26 + r * math.sin(a0))))], RD[3] if r < 9 else RD[4])   # the ribs
    P['mic'] = fa
    a = folded([(42, 24), (47, 25), (45, 29), (42, 28)], PA); P['ffist'] = a
    P['can'] = np.zeros((64, 64, 4), np.uint8)
    if VARIANT == 'kitsune': kitsune(P, PA, RD)
    return P

if __name__ == '__main__':
    import sys
    c = composite(draw_parts())
    bg = Image.new('RGBA', (64, 64), (60, 70, 110, 255)); bg.alpha_composite(Image.fromarray(c))
    bg.resize((512, 512), Image.NEAREST).save(sys.argv[1] if len(sys.argv) > 1 else 'kami_preview.png')

"""LIMIT - the scrapyard kid with two chainsaws and an engine for a heart (an original anime-style fighter). His
drawing, part by part on NU's joints (nu_draw RIG + `coat` = the engine pack on his back and his scarf, + `bsaw` = the
chainsaw in his back hand), animated by trio_moves.py with the puppet rig.

TWO FORMS (FORM, set by trio_moves.py):
  'base'  - a wiry punk mechanic: messy black hair with burnt-orange tips and welding goggles pushed up on it, a sticking
            plaster over his nose and a grin with one fang, a black sleeveless work vest with hazard-stripe edges over a
            grimy white tank, bandaged forearms, olive cargo trousers with steel knee pads, heavy boots. On his back a
            salvaged two-stroke ENGINE PACK with two exhaust pipes over his shoulder and a red rag of a scarf streaming
            off it. Both his HANDS are CHAINSAWS - an orange engine housing strapped over each wrist and a steel bar with a running
            chain straight off the end of the forearm.
  'demon' - THE CHAINSAW DEMON: the engine takes him over. Skin gone charcoal and armoured, split by glowing orange
            cracks; two black horns sweeping back off his brow; the goggles down over his eyes, burning red; a furnace
            grille glowing in his chest and a jagged grin of light; the engine pack grown to three stacks with a saw-tooth
            fin down his spine; both saws bigger, black, their chains red-hot.

Every part is a 64x64 layer facing right, feet on row 58, shaded with nu_draw.shade5 (5 tones: highlight, light, base,
shadow, outline); the saws are drawn on a padded 96x96 layer (KPAD) so their bars are never clipped. draw_parts() returns
{name: RGBA array}.
"""
import math
import numpy as np
from PIL import Image, ImageDraw
from nu_draw import blank, shade5, limb, hx, ORDER as NU_ORDER, RIG as NU_RIG

VARIANT = 'default'
FORM = 'base'
# NU's parts + `coat` (behind everything: the engine pack and scarf) + `bsaw` (the back hand's chainsaw, under its glove)
ORDER = ['coat'] + list(NU_ORDER)
ORDER.insert(ORDER.index('bfore'), 'bsaw')
RIG = {**NU_RIG, 'coat': ((30, 22), 'torso'), 'bsaw': ((26, 37), 'bfore')}

# the padded layers (the saws' long bars) - trio_moves.py's padded_rig pads every part to match
KPAD = 16
PADDED = True

LOOKS = {
    'default': dict(
        vest=(0x5a5660, 0x3a3840, 0x26242c, 0x16141a, 0x060508), tank=(0xfffaf0, 0xe8e0d0, 0xc8bca8, 0x8a7e6a, 0x2a241c),
        orange=(0xffe08a, 0xffa83a, 0xf06a14, 0xa03a0a, 0x2a0c02), pants=(0x8a8a6a, 0x66664a, 0x4a4a34, 0x2e2e20, 0x0c0c08),
        boot=(0x8a5a3a, 0x6a4228, 0x4a2c18, 0x2e1a0c, 0x0c0604), skin=(0xffe4c8, 0xf4c49c, 0xd89a70, 0xa06a44, 0x3a2010),
        hair=(0x5a5060, 0x34303c, 0x1e1a24, 0x100e14, 0x040306), steel=(0xffffff, 0xd8dce6, 0xa0a6b8, 0x5e6474, 0x141820),
        wrap=(0xfffcf4, 0xf0e8d8, 0xd8ccb4, 0xa09478, 0x2a2418), scarf=(0xff8a7a, 0xe8323a, 0xb01a24, 0x6a0a12, 0x200408),
        eye=0xffa83a, lens=(0xfff0a0, 0xffc83a, 0xc87a14)),
}
VARIANTS = {k: {} for k in LOOKS}
# the demon's colours (every look): charcoal armour, the glow in its cracks, horn
DEMON = dict(dark=(0x6a5a5a, 0x4a3e40, 0x2e2628, 0x1a1416, 0x060404), glow=(0xffffff, 0xfff0a0, 0xffa82a, 0xff4a0a, 0x8a1404),
             horn=(0xfff4e0, 0xe0d0b0, 0xa8946e, 0x5e4c34, 0x140e08), blade=(0x8a8e9a, 0x4a4e5a, 0x2a2c34, 0x16161c, 0x040406))

def L():
    """The current look."""
    return LOOKS.get(VARIANT, LOOKS['default'])

def demon():
    """Drawing the CHAINSAW DEMON?"""
    return FORM == 'demon'

def blank_arr(): return np.zeros((64, 64, 4), np.uint8)

def over(a, b):
    """Lays layer b's pixels onto a."""
    m = b[..., 3] > 0; a[m] = b[m]; return a

def setp(a, pts, c):
    """Sets pixels whether or not the layer has anything there."""
    H, W = a.shape[:2]
    for (x, y) in pts:
        x, y = int(round(x)), int(round(y))
        if 0 <= y < H and 0 <= x < W: a[y, x] = hx(c)

def put(a, pts, c):
    """Paints over the layer's existing pixels only."""
    H, W = a.shape[:2]
    for (x, y) in pts:
        if 0 <= y < H and 0 <= x < W and a[y, x, 3]: a[y, x] = hx(c)

def line(a, p0, p1, c, only=False):
    """A one-pixel line (only=True: only over existing pixels)."""
    (x0, y0), (x1, y1) = p0, p1; n = max(abs(x1 - x0), abs(y1 - y0), 1)
    pts = [(int(round(x0 + (x1 - x0) * i / n)), int(round(y0 + (y1 - y0) * i / n))) for i in range(int(n) + 1)]
    (put if only else setp)(a, pts, c)

def poly(pts, ramp):
    """A shaded polygon layer in a 5-tone ramp."""
    im = blank(); ImageDraw.Draw(im).polygon(pts, fill=hx(ramp[2])); return shade5(im, ramp)

def cracks(a, segs, G):
    """THE DEMON's glowing cracks: hot lines over a layer's pixels (each a polyline), a white-hot pixel at the joints."""
    for pts in segs:
        for p0, p1 in zip(pts, pts[1:]): line(a, p0, p1, G[3], only=True)
        for p in pts[1:-1]: put(a, [p], G[1])
    return a

def chainsaw(fist, lk, big=False, deg=-28):
    """A CHAINSAW HAND: the saw built onto the end of his forearm where the hand should be, pointing along the forearm
    (`deg`, screen degrees): the engine housing strapped over the wrist (a strap band, a grille, a pull-start knob at its
    back), then a long flat bar with a running chain - dark teeth and bright links alternating round its edge - and a
    rounded nose. `big`: the demon's - longer, wider, black, its chain red-hot. Drawn on the 96x96 layer (KPAD in)."""
    S = 64 + 2 * KPAD; k = np.zeros((S, S, 4), np.uint8)
    fx, fy = fist[0] + KPAD, fist[1] + KPAD
    ang = math.radians(deg); ux, uy = math.cos(ang), math.sin(ang); nx, ny = -uy, ux
    D, G, O, ST = DEMON['blade'], DEMON['glow'], lk['orange'], lk['steel']
    HO = D if big else O                                                                  # the housing: orange, or the demon's black
    Q = lambda u, v: (fx + ux * u + nx * v, fy + uy * u + ny * v)
    # the housing: a block from just behind the fist to past it, hanging below the bar's line
    for u in np.arange(-7, 6, 0.5):
        for v in np.arange(-3.5, 4, 0.5):
            edge = u < -6.5 or u > 5.4 or abs(v) > 3.1
            col = HO[4] if edge else HO[1] if v < -1.5 else HO[3] if v > 1.5 else HO[2]
            setp(k, [Q(u, v)], col)
    for v in np.arange(-3, 3.5, 0.5): setp(k, [Q(-4, v), Q(-3.5, v)], 0x2a2418 if not big else D[4])   # the strap round his wrist
    setp(k, [Q(-4, 0)], ST[1])                                                            # its buckle
    for u in (0, 2, 4): setp(k, [Q(u, -1), Q(u, 1)], HO[4] if not big else G[3])          # the cooling grille (the demon's glows)
    setp(k, [Q(-8, -1), Q(-8, 0), Q(-9, -1)], ST[2])                                      # the pull-start knob at the back
    if big:                                                                                  # cracks of light in the demon's housing
        for (u, v) in [(-4, 0), (-3, 1), (0, -1), (1, 0), (4, 1)]: setp(k, [Q(u, v)], G[2])
    # the bar
    length = 30 if big else 24; w = 3 if big else 2
    BAR = D if big else ST
    for u in np.arange(5, length + 0.5, 0.5):
        tip = u > length - w                                                              # the rounded nose
        ww = w if not tip else max(0, w - (u - (length - w)) * 1.3)
        for v in np.arange(-ww, ww + 0.5, 0.5):
            setp(k, [Q(u, v)], BAR[2] if abs(v) < ww - 0.6 else BAR[1] if v < 0 else BAR[3])
        setp(k, [Q(u, 0)], BAR[3] if not big else BAR[4])                                 # the groove down its middle
        # the chain round the edge: teeth (dark / glowing) and links (bright), alternating
        j = int(u * 2)
        for side in (-1, 1):
            col = (G[2] if j % 4 < 2 else G[3]) if big else (BAR[4] if j % 4 < 2 else BAR[0])
            setp(k, [Q(u, side * (ww + 1))], col)
            if j % 4 == 0: setp(k, [Q(u, side * (ww + 2))], G[3] if big else BAR[4])     # a tooth sticking out
    setp(k, [Q(length + 1.2, 0)], G[1] if big else ST[0])                                 # the nose
    return k

def draw_parts():
    """LIMIT, part by part, in his current FORM (see the top of the file)."""
    lk = L(); dm = demon(); P = {}
    VE, TA, OR, PA, BO, SK, HA, ST, WR, SC = (lk[n] for n in ('vest', 'tank', 'orange', 'pants', 'boot', 'skin', 'hair', 'steel', 'wrap', 'scarf'))
    DK, G, HO = DEMON['dark'], DEMON['glow'], DEMON['horn']
    BODY = DK if dm else SK                                                                  # his skin: the demon's is armour
    # ---------------- his back: the engine pack, its exhaust over his shoulder, the scarf streaming off it
    a = blank_arr()
    if dm:
        over(a, poly([(14, 22), (20, 18), (24, 22), (21, 30), (24, 36), (17, 33), (12, 38), (14, 29)], DK))   # the saw-tooth fin down his spine
        cracks(a, [[(15, 26), (19, 23)], [(15, 32), (20, 29)]], G)
        over(a, poly([(19, 19), (29, 18), (30, 34), (20, 35)], DK))                                 # the engine, grown
        for y in range(21, 33, 3): line(a, (22, y), (28, y), G[3] if y % 2 else G[2], only=True)   # its burning grille
        for i, x in enumerate((20, 24, 28)):                                                         # three stacks
            h = (6, 10, 7)[i]
            over(a, poly([(x - 1, 19), (x + 2, 19), (x + 2, 19 - h), (x - 1, 19 - h)], DK))
            setp(a, [(x, 18 - h), (x + 1, 18 - h)], G[2]); setp(a, [(x, 17 - h)], G[1])               # fire at their mouths
    else:
        over(a, poly([(20, 22), (24, 18), (34, 22), (12, 27), (6, 30), (12, 29), (5, 34), (14, 30)], SC))   # the scarf, streaming back
        line(a, (24, 21), (10, 28), SC[3], only=True)
        over(a, poly([(20, 21), (29, 20), (30, 33), (21, 34)], OR))                                 # the engine pack
        for y in range(23, 32, 2): line(a, (22, y), (28, y), OR[3], only=True)                     # its fins
        over(a, poly([(21, 29), (29, 28), (30, 34), (21, 34)], VE))                                 # the strap block
        for x in (22, 26):                                                                           # two exhaust pipes over his shoulder
            over(a, poly([(x, 21), (x + 2, 21), (x + 2, 13), (x, 13)], ST))
            setp(a, [(x, 12), (x + 1, 12), (x + 2, 12)], ST[4])
    P['coat'] = a
    # ---------------- legs: cargo trousers with steel knee pads and work boots / the demon's armoured legs and claws
    for side, hip, knee, ank in (('b', (28, 40), (25, 48), (24, 54)), ('f', (37, 40), (40, 48), (40, 54))):
        im = blank(); d = ImageDraw.Draw(im); limb(d, hip, knee, 6, hx((DK if dm else PA)[2])); a = shade5(im, DK if dm else PA)
        if dm: cracks(a, [[(hip[0], hip[1] + 2), (hip[0] - 1, hip[1] + 5), (knee[0] + 1, knee[1] - 2)]], G)
        else:
            put(a, [(hip[0] + 2, hip[1] + 4), (hip[0] + 3, hip[1] + 4), (hip[0] + 2, hip[1] + 5), (hip[0] + 3, hip[1] + 5)], PA[3])   # a cargo pocket
        P[side + 'thigh'] = a
        im = blank(); d = ImageDraw.Draw(im); limb(d, knee, ank, 5, hx((DK if dm else PA)[2])); a = shade5(im, DK if dm else PA)
        kp = [(knee[0] + dx, knee[1] + dy) for dx in (-1, 0, 1, 2) for dy in (-1, 0, 1)]
        put(a, kp, (G[3] if dm else ST[2])); put(a, [(knee[0] + 1, knee[1] - 1)], G[1] if dm else ST[0])   # knee pad / glowing knee
        P[side + 'shin'] = a
        im = blank(); d = ImageDraw.Draw(im); x0 = ank[0] - 3
        if dm:                                                                                       # clawed feet
            d.polygon([(x0 + 1, 52), (x0 + 6, 52), (x0 + 7, 55), (x0 + 11, 57), (x0 + 11, 58), (x0, 58)], fill=hx(DK[2])); a = shade5(im, DK)
            for tx in (x0 + 9, x0 + 11): setp(a, [(tx, 58), (tx + 1, 58)], HO[1])
        else:
            d.polygon([(x0, 51), (x0 + 6, 51), (x0 + 7, 54), (x0 + 10, 55), (x0 + 10, 58), (x0, 58)], fill=hx(BO[2])); a = shade5(im, BO)
            line(a, (x0, 58), (x0 + 10, 58), BO[4]); line(a, (x0 + 1, 53), (x0 + 6, 53), BO[3], only=True)   # sole, laces
            put(a, [(x0 + 8, 55), (x0 + 9, 55)], ST[2])                                                    # a steel toecap
        P[side + 'shoe'] = a
    # ---------------- back arm: bare upper arm, a bandaged forearm, a fingerless glove gripping the second saw
    a = poly([(25, 22), (29, 23), (28, 31), (23, 31)], BODY)
    if dm: cracks(a, [[(26, 24), (25, 27), (27, 29)]], G)
    P['bupper'] = a
    a = poly([(23, 30), (28, 30), (28, 36), (23, 36)], DK if dm else WR)
    if dm:
        cracks(a, [[(24, 31), (26, 34)]], G); setp(a, [(22, 31), (21, 32)], HO[2])                  # a spur off the forearm
    else:
        for y in (31, 33, 35): line(a, (23, y), (28, y + 1), WR[3], only=True)                    # the wraps
    P['bfore'] = a
    P['bsaw'] = chainsaw((26, 37), lk, big=dm, deg=80)                                    # the back hand IS a chainsaw, along the forearm
    # ---------------- torso
    a = blank_arr()
    if dm:
        over(a, poly([(27, 18), (40, 18), (42, 30), (40, 40), (27, 40), (25, 30)], DK))              # armoured chest
        for y in (24, 26, 28, 30): line(a, (31, y), (37, y), G[2] if y % 4 else G[3])              # THE FURNACE: a grille of fire
        line(a, (30, 23), (38, 23), DK[4]); line(a, (30, 31), (38, 31), DK[4]); setp(a, [(34, 27)], G[0])
        cracks(a, [[(28, 20), (30, 22)], [(39, 33), (36, 36), (38, 39)], [(28, 34), (30, 37)]], G)
        for x in range(26, 42): setp(a, [(x, 38)], HO[3] if x % 2 else HO[1])                       # a belt of chain
        over(a, poly([(26, 18), (31, 17), (31, 21), (26, 22)], HO)); over(a, poly([(37, 17), (42, 18), (42, 22), (37, 21)], HO))   # shoulder plates
    else:
        over(a, poly([(29, 18), (38, 18), (39, 30), (38, 39), (28, 39), (28, 30)], TA))              # the grimy tank
        for (x, y) in [(31, 27), (36, 31), (33, 34)]: put(a, [(x, y), (x + 1, y)], TA[3])            # oil stains
        over(a, poly([(27, 18), (31, 19), (30, 30), (29, 39), (26, 39), (26, 28)], VE))              # the vest's open fronts
        over(a, poly([(37, 19), (40, 18), (41, 30), (41, 39), (38, 39), (38, 29)], VE))
        for i, y in enumerate(range(19, 39, 2)):                                                     # hazard stripes down their edges
            put(a, [(30 if y < 30 else 29, y), (30 if y < 30 else 29, y + 1)], OR[2] if i % 2 else VE[4])
            put(a, [(38, y), (38, y + 1)], OR[2] if i % 2 else VE[4])
        for x in range(26, 42): setp(a, [(x, 38)], 0x2a2418); setp(a, [(x, 37)], 0x4a3e2e)          # the belt
        setp(a, [(33, 37), (34, 37), (33, 38), (34, 38)], ST[1])
        over(a, poly([(39, 36), (42, 36), (42, 41), (39, 41)], OR))                                  # a fuel flask on his hip
        setp(a, [(40, 35), (41, 35)], ST[3])
    P['torso'] = a
    # ---------------- head
    a = poly([(31, 10), (37, 9), (40, 11), (41, 15), (41, 19), (38, 21), (33, 21), (31, 18), (30, 13)], BODY)
    if dm:
        for x in range(35, 42): setp(a, [(x, 13)], DK[4]); setp(a, [(x, 14)], 0xff2a1a if x % 2 else 0xff6a3a)   # the goggles down: burning
        setp(a, [(38, 14), (39, 14)], 0xffe0a0)
        for x in range(35, 41): setp(a, [(x, 18)], G[2] if x % 2 else G[0]); setp(a, [(x, 19)], G[3] if x % 2 else DK[4])   # a jagged grin of light
        cracks(a, [[(33, 11), (32, 15), (33, 17)]], G)
    else:
        setp(a, [(38, 14), (39, 14), (39, 15)], lk['eye']); setp(a, [(38, 15)], 0xffffff); setp(a, [(38, 13), (39, 13), (40, 13)], SK[4])   # his eye
        setp(a, [(35, 14), (34, 14)], SK[3])
        setp(a, [(40, 16), (41, 16), (39, 17)], 0xfffcf0)                                            # a sticking plaster over his nose
        for x in range(36, 41): setp(a, [(x, 18)], SK[4])                                            # the grin
        setp(a, [(39, 19)], 0xffffff); setp(a, [(36, 17)], SK[4])                                    # one fang, the curl of it
    P['head'] = a
    # ---------------- hair (+ the goggles pushed up on it / the demon's horns)
    a = blank_arr(); cx, cy = 35, 11
    tips = [(160, 13), (130, 14), (100, 12), (70, 9), (40, 11), (10, 12), (-20, 11), (-50, 13), (-85, 14), (-115, 12), (-150, 14), (195, 11)]
    pts = []
    for deg, r in tips:
        q = math.radians(deg); pts.append((cx + math.cos(q) * r, cy + math.sin(q) * r * 0.9))
        q2 = math.radians(deg - 15); pts.append((cx + math.cos(q2) * 8, cy + math.sin(q2) * 7.5))
    over(a, poly(pts, DK if dm else HA))
    a[12:22, 33:43] = 0; a[11, 36:43] = 0                                                            # (his face under it)
    for (x0, y0, x1, y1) in [(36, 9, 36, 14), (40, 9, 41, 13)]: over(a, poly([(x0 - 1, y0), (x0 + 2, y0), (x1, y1)], DK if dm else HA))   # a fringe
    tipc = G[2] if dm else OR[2]
    for deg, r in tips[2:9]:                                                                         # burnt-orange tips (the demon's burn)
        q = math.radians(deg); setp(a, [(cx + math.cos(q) * (r - 1), cy + math.sin(q) * (r - 1) * 0.9)], tipc)
    if dm:                                                                                           # the horns, sweeping back off his brow
        for (bx, by, mx, my, tx, ty) in [(33, 7, 26, 2, 17, 3), (39, 8, 44, 3, 44, 0)]:
            over(a, poly([(bx - 2, by + 2), (bx + 2, by), (mx + 1, my - 1), (tx, ty), (mx - 1, my + 2)], HO))
            setp(a, [(tx, ty)], HO[0]); line(a, (bx, by + 1), (mx, my + 1), HO[3], only=True)
    else:                                                                                            # the welding goggles on his brow
        for x in range(29, 43): setp(a, [(x, 7)], 0x2a2418)
        for (gx, gy) in ((36, 6), (40, 6)):
            setp(a, [(gx, gy), (gx + 1, gy), (gx, gy + 1), (gx + 1, gy + 1)], lk['lens'][1]); setp(a, [(gx, gy)], lk['lens'][0])
            setp(a, [(gx - 1, gy), (gx + 2, gy + 1)], ST[3])
    P['hair'] = a
    # ---------------- front arm: bare upper arm, the bandaged forearm, the glove round the first saw's grip
    a = poly([(36, 22), (40, 22), (43, 30), (39, 31)], BODY)
    if dm: cracks(a, [[(38, 23), (40, 27), (41, 29)]], G)
    P['fupper'] = a
    a = poly([(40, 29), (44, 30), (45, 26), (42, 25)], DK if dm else WR)
    if dm: setp(a, [(39, 30), (38, 31)], HO[2])
    else: line(a, (41, 27), (44, 29), WR[3], only=True)
    P['ffore'] = a
    P['mic'] = chainsaw((44, 26), lk, big=dm, deg=-68)                                   # the front hand IS a chainsaw, along the forearm
    P['ffist'] = blank_arr()
    P['can'] = blank_arr()
    return P

def composite(P, hide=('can',)):
    """All his parts layered in ORDER (previews and the rig's base picture)."""
    out = np.zeros((64, 64, 4), np.uint8)
    for n in ORDER:
        if n in hide or n not in P: continue
        a = P[n]
        if a.shape[0] != 64: a = a[KPAD:KPAD + 64, KPAD:KPAD + 64]
        m = a[..., 3] > 0; out[m] = a[m]
    return out

if __name__ == '__main__':
    import sys
    outp = sys.argv[1] if len(sys.argv) > 1 else 'limit_preview.png'
    row = []
    for f in ('base', 'demon'):
        FORM = f; globals()['FORM'] = f
        parts = draw_parts(); c = np.zeros((96, 96, 4), np.uint8)
        for n in ORDER:
            if n == 'can' or n not in parts: continue
            a = parts[n]
            if a.shape[0] == 64: b = np.zeros((96, 96, 4), np.uint8); b[KPAD:KPAD + 64, KPAD:KPAD + 64] = a; a = b
            m = a[..., 3] > 0; c[m] = a[m]
        bg = Image.new('RGBA', (96, 96), (34, 26, 52, 255)); bg.alpha_composite(Image.fromarray(c)); row.append(bg.resize((480, 480), Image.NEAREST))
    sheet = Image.new('RGBA', (480 * len(row), 480)); [sheet.paste(r, (i * 480, 0)) for i, r in enumerate(row)]; sheet.save(outp)

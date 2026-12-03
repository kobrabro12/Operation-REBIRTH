"""MELODIE - the song at the end (Mason's sheet, "Final Boss"). Her drawing, part by part on NU's joints (nu_draw RIG
plus three parts of her own), animated by trio_moves.py with the puppet rig.

After Mason's sheet: a halo of thin light behind her head - a ring with long, fine spikes radiating out, little four-point
stars on the longest; long, thick, wavy lavender hair falling past her hips (the `mane`: its own swinging layer behind
her back) with heavy locks in front of her shoulders and a fringe; a pale face, two glowing white eyes with no pupils, a
small knowing smile; a long open coat (the `coat` part: its tails flare behind her to the knee, a lilac lining), worn
over a dark suit - waistcoat, a pale shirt collar, a thin violet tie, an eye-shaped brooch on the lapel; dark gloves;
slim trousers into heeled knee boots; and a long, thin, glowing blade in her front hand (the `mic` slot).

The halo and the blade are drawn on 96x96 layers (KPAD px of room each way - PADDED: trio_moves.py's padded rig pads the
rest to match), so neither is ever cut off at the edge of a 64x64 part. Every other part is a 64x64 layer facing right,
feet on row 58, shaded with nu_draw.shade5 (5-tone ramps: highlight, light, base, shadow, outline).

LOOKS = her costumes. Three are drawn as their own costumes, not recolours - each an ENDING:
  true     TRUE ENDING  - white and gold: platinum hair with gold glints, an ornate double halo with a cross, a white
           coat embroidered in gold (a stave of sheet music running round the tails, gold notes on it), a white rose on
           the lapel, gold buttons and cuffs, a ribbon on the hilt, small white wings folded at her shoulders, gold eyes
  bad      BAD ENDING   - black and blood: black hair bleeding to crimson at the tips, a CRACKED halo (a gap, broken
           and bent spikes, a drip), a black coat torn at the hem with a blood-red lining and red eyes printed down the
           tails, black tears from red eyes, a crimson shirt, a bandaged arm, a crimson blade cracked with black
  newgame  NEW GAME+    - a save file that remembers: hair from cyan to magenta, a halo of square pixels with a
           loading ring, a white coat with a cyan/magenta split outline and a binary print on the tails, a pixel '+'
           in each eye, a navy suit with a cyan tie, a laser blade (white core, cyan edge, magenta glow), a little
           floating '+' over her shoulder
"""
import math
import numpy as np
from PIL import Image, ImageDraw
from nu_draw import blank, shade5, limb, hx, ORDER as NU_ORDER, RIG as NU_RIG
from null_draw import blank_arr, over, setp, put, line, poly

VARIANT = 'default'
KPAD = 16
PADDED = True
# her idle / run / jump / fall frames are 64x80 (16 rows more on top, for the halo's spikes): feet on row 74
TALL = 16
S96 = 64 + 2 * KPAD
# her own parts: the halo (behind her head), the coat's tails and the long back of her hair, both swinging off her
ORDER = ['halo', 'coat', 'mane'] + list(NU_ORDER)
RIG = {**NU_RIG, 'halo': ((33, 21), 'head'), 'coat': ((31, 23), 'torso'), 'mane': ((33, 13), 'head')}

LOOKS = {
    # MELODIE: lavender hair, a white-lilac coat over a dark indigo suit, a violet tie, a pale halo, glowing white eyes
    'default': dict(hair=(0xf6eeff, 0xd2bef4, 0xa68ae0, 0x7058b0, 0x241446), coat=(0xffffff, 0xf0eafc, 0xcfc4ec, 0x9286c0, 0x2a2046),
                    lining=(0xe8d8ff, 0xc0a0ff, 0x8a68e0, 0x5a3aa8, 0x1c0e40), suit=(0x6a5a9a, 0x463a72, 0x2c2450, 0x1a1432, 0x08060f),
                    shirt=(0xffffff, 0xeeeaf8, 0xc8c2de), tie=0x9a5cff, skin=(0xffffff, 0xf8f0fc, 0xe2d6ee, 0xae9ec8, 0x2c2040),
                    boot=(0x5a4a7a, 0x3a3058, 0x24203a, 0x141026, 0x06040c), glove=(0x4a3e6a, 0x302848, 0x1e1830, 0x120e1e, 0x06040c),
                    halo=(0xffffff, 0xeee4ff, 0xc8b0ff, 0x8a6ae8, 0x3a2480), blade=(0xffffff, 0xe0f4ff, 0x8ac4ff, 0x3a3a80, 0x0c0a24),
                    eye=0xffffff, glow=0xc8b4ff, trim=0xc8b0ff, brooch=(0xffffff, 0x9a5cff)),
    # TRUE ENDING: white and gold, an angel at the credits
    'true': dict(hair=(0xfffcee, 0xfbecbc, 0xeed08a, 0xbe9a52, 0x4a3414), coat=(0xffffff, 0xfffdf6, 0xf0e8d6, 0xc4b494, 0x4a3c22),
                 lining=(0xfff4c8, 0xfadc78, 0xe2b440, 0xa67c1c, 0x3c2806), suit=(0xfff8ec, 0xf2e6cc, 0xdccaa6, 0xae9a74, 0x3e3020),
                 shirt=(0xffffff, 0xfffbf0, 0xeee4cc), tie=0xe8b440, skin=(0xffffff, 0xfff6ee, 0xf0dccc, 0xc8a48e, 0x40281c),
                 boot=(0xfff8ec, 0xe8dcc4, 0xc8b490, 0x8a7656, 0x302414), glove=(0xffffff, 0xf6f0e4, 0xe0d6c0, 0xaa9a7a, 0x3a2e1a),
                 halo=(0xffffff, 0xfff6c8, 0xfcd870, 0xd8a830, 0x5a3c08), blade=(0xffffff, 0xfffae0, 0xffd86a, 0x8a6a2a, 0x2a1c06),
                 eye=0xfff4b0, glow=0xffd86a, trim=0xe8b440, brooch=(0xffffff, 0xe83a5a), true=True),
    # BAD ENDING: black and blood, the ending where nobody wins
    'bad': dict(hair=(0x6a5a6a, 0x3a3040, 0x1e1824, 0x100c14, 0x040206), coat=(0x5a5060, 0x3a3242, 0x241e2c, 0x14101a, 0x050308),
                lining=(0xff8a8a, 0xe8283a, 0xa8101e, 0x5a0610, 0x1c0204), suit=(0xe8505a, 0xb8202e, 0x7c1220, 0x480812, 0x160206),
                shirt=(0xff9a9a, 0xd83040, 0x8a1424), tie=0x0a0608, skin=(0xf4f0f4, 0xe0d8e0, 0xc4b8c4, 0x8a7a8a, 0x1c1018),
                boot=(0x4a4048, 0x2c2430, 0x1a141c, 0x0e0a10, 0x040204), glove=(0x3a3038, 0x241c24, 0x161016, 0x0c080c, 0x040204),
                halo=(0xffd0d0, 0xff6a6a, 0xe0202e, 0x8a0a16, 0x2a0206), blade=(0xffe0e0, 0xff6a6a, 0xe0202e, 0x3a0a10, 0x0c0204),
                eye=0xff2a3a, glow=0xff2a3a, trim=0xe0202e, brooch=(0xffd0d0, 0xe0202e), bad=True),
    # NEW GAME+: the save that remembered everything - cyan and magenta, pixels and light
    'newgame': dict(hair=(0xe8ffff, 0x9af6ff, 0x4ad8ff, 0x2a7ad8, 0x0a1a48), coat=(0xffffff, 0xf2fcff, 0xd2e6f4, 0x8aa6c4, 0x1a2a44),
                    lining=(0xffd0ff, 0xff7ae8, 0xe83ad0, 0x9a1a8a, 0x2c0628), suit=(0x4a5aa8, 0x2c3a7a, 0x1a2450, 0x0e1432, 0x04060f),
                    shirt=(0xffffff, 0xeefcff, 0xc0e0f0), tie=0x3ae8ff, skin=(0xffffff, 0xf2f8ff, 0xdce6f2, 0xa0b0c8, 0x1c2438),
                    boot=(0xffffff, 0xd8e8f4, 0xa8c0d8, 0x5a7090, 0x101c2c), glove=(0x2c3a7a, 0x1a2450, 0x101836, 0x0a0e20, 0x02040a),
                    halo=(0xffffff, 0xc8fcff, 0x4ae8ff, 0xff5ae0, 0x2a0a48), blade=(0xffffff, 0xc8fcff, 0x3ae8ff, 0xff3ad8, 0x10062a),
                    eye=0x7afcff, glow=0xff5ae0, trim=0x3ae8ff, brooch=(0xffffff, 0xff5ae0), ng=True),
}
VARIANTS = {k: {} for k in LOOKS}

def L():
    """The current look."""
    return LOOKS.get(VARIANT, LOOKS['default'])

def big(): return np.zeros((S96, S96, 4), np.uint8)

def star4(a, x, y, c, c2, r=2):
    """A little four-point star of light at (x, y) (on any size layer)."""
    setp(a, [(x, y)], c)
    for d in range(1, r + 1): setp(a, [(x + d, y), (x - d, y), (x, y + d), (x, y - d)], c2 if d == r else c)

def hair_gradient(a, lk):
    """BAD ENDING / NEW GAME+: the hair's colour changes down its length (crimson tips; cyan to magenta)."""
    if not (lk.get('bad') or lk.get('ng')): return a
    m = a[..., 3] > 0; ys = np.nonzero(m.any(1))[0]
    if not len(ys): return a
    y0, y1 = ys.min(), ys.max()
    for y in range(y0, y1 + 1):
        q = (y - y0) / max(1, y1 - y0)
        row = m[y]
        if lk.get('bad') and q > 0.62:                                                           # bleeding to crimson
            k = (q - 0.62) / 0.38; tgt = np.array([0xc8, 0x10, 0x24]) if k > 0.5 else np.array([0x6a, 0x08, 0x14])
            a[y, row, :3] = (a[y, row, :3] * (1 - min(1, k * 1.3)) + tgt * min(1, k * 1.3)).astype(np.uint8)
        if lk.get('ng'):                                                                          # cyan at the roots, magenta at the ends
            tgt = np.array([0xff, 0x5a, 0xe0]); k = max(0, q - 0.25) / 0.75
            lum = a[y, row, :3].astype(float).mean(-1, keepdims=True) / 255
            a[y, row, :3] = (a[y, row, :3] * (1 - k * 0.8) + tgt * lum * 1.1 * k * 0.8).clip(0, 255).astype(np.uint8)
    return a

def draw_parts():
    """MELODIE, part by part (see the top of the file)."""
    lk = L(); HA, CO, LI, SU, SH, SK, BO, GL = lk['hair'], lk['coat'], lk['lining'], lk['suit'], lk['shirt'], lk['skin'], lk['boot'], lk['glove']
    P = {}
    # ---------------- the halo: a thin ring behind her head, long fine spikes radiating out, stars on the longest
    P['halo'] = halo(lk)
    # ---------------- the coat's tails: long, split behind her into two points, flaring, the lining showing
    hem = [(36, 52), (33, 49), (30, 54), (27, 48), (22, 51), (19, 44)] if not lk.get('bad') else [(36, 53), (34, 48), (32, 55), (30, 49), (27, 54), (25, 47), (22, 52), (20, 45), (18, 49), (18, 42)]
    pts = [(36, 22), (29, 22), (24, 27), (21, 34), (19, 41)] + hem[::-1] + [(37, 40)]
    a = poly(pts, CO)
    line(a, (34, 25), (35, 51), LI[1], only=True); line(a, (33, 26), (34, 50), LI[2], only=True)      # the lining down the inside
    line(a, (30, 46), (30, 53), LI[2], only=True)                                                      # the split between the tails
    for (x, y) in [(22, 37), (25, 42), (28, 39), (24, 47)]: put(a, [(x, y), (x + 1, y + 1)], CO[3])   # folds
    if lk.get('true'):                                                                                 # TRUE ENDING: a stave of sheet music in gold round the tails, gold notes
        for k in range(5): line(a, (20, 40 + k), (34, 44 + k), lk['trim'] if k % 2 == 0 else CO[2], only=True)
        for (x, y) in [(23, 41), (27, 43), (31, 44)]: put(a, [(x, y), (x, y - 1), (x, y - 2), (x + 1, y)], 0xa67c1c)
        for (x, y) in [(20, 46), (24, 49), (28, 50), (33, 51)]: put(a, [(x, y)], lk['trim'])           # gold hem stitches
    if lk.get('bad'):                                                                                  # BAD ENDING: red eyes printed down the tails
        for (x, y) in [(24, 36), (27, 44), (22, 45)]:
            put(a, [(x - 1, y), (x + 1, y)], LI[2]); put(a, [(x, y)], 0xff3a4a); put(a, [(x, y - 1), (x, y + 1)], LI[3])
    if lk.get('ng'):                                                                                   # NEW GAME+: a binary print, a split outline
        bits = '1011001110100101'
        for i, b in enumerate(bits):
            x, y = 21 + (i % 8) * 2, 38 + (i // 8) * 5 + (i % 3)
            put(a, [(x, y)] if b == '1' else [(x, y), (x, y + 1)], lk['trim'] if b == '1' else LI[2])
        ring = (a[..., 3] > 0)
        edge = ring & ~np.roll(ring, 1, 1)
        a[np.roll(edge, -1, 1) & ~ring] = hx(0x3ae8ff)
    P['coat'] = a
    # ---------------- the long back of her hair: thick waves falling past her hips
    a = blank_arr(); im = blank(); d = ImageDraw.Draw(im)
    pts = [(30, 6), (25, 9), (23, 15), (24, 21), (22, 26), (23, 31), (20, 36), (22, 41), (19, 46), (22, 50), (26, 47), (28, 51), (31, 46), (30, 41), (32, 36), (30, 31), (33, 26), (32, 21), (35, 14), (35, 8)]
    d.polygon(pts, fill=hx(HA[2])); a = shade5(im, HA)
    for (x0, y0, x1, y1) in [(25, 14, 23, 30), (27, 20, 25, 40), (29, 28, 26, 48), (24, 34, 21, 45)]:  # strands
        line(a, (x0, y0), (x1, y1), HA[3], only=True)
    for (x0, y0, x1, y1) in [(26, 11, 25, 20), (24, 26, 23, 32), (28, 36, 27, 42)]: line(a, (x0, y0), (x1, y1), HA[0], only=True)   # sheen
    P['mane'] = hair_gradient(a, lk)
    # ---------------- legs: slim trousers into heeled knee boots
    for side, hip, knee, ank in (('b', (28, 40), (26, 48), (24, 54)), ('f', (36, 40), (39, 48), (40, 54))):
        im = blank(); d = ImageDraw.Draw(im); limb(d, hip, knee, 5, hx(SU[2])); a = shade5(im, SU)
        P[side + 'thigh'] = a
        im = blank(); d = ImageDraw.Draw(im); limb(d, knee, ank, 4, hx(BO[2])); a = shade5(im, BO)
        line(a, (knee[0] - 1, knee[1] + 1), (knee[0] + 2, knee[1] + 1), lk['trim'], only=True)        # the boot's cuff
        P[side + 'shin'] = a
        im = blank(); d = ImageDraw.Draw(im); x0 = ank[0] - 3
        d.polygon([(x0 + 1, 51), (x0 + 5, 51), (x0 + 6, 55), (x0 + 9, 56), (x0 + 9, 57), (x0 + 3, 57), (x0 + 2, 58), (x0, 58), (x0, 54)], fill=hx(BO[2]))
        a = shade5(im, BO); setp(a, [(x0, 58), (x0 + 1, 58)], BO[4]); put(a, [(x0 + 5, 53)], lk['trim'])   # a heel; a clasp
        P[side + 'shoe'] = a
    # ---------------- back arm: the coat sleeve, a lilac cuff, a dark glove
    P['bupper'] = poly([(25, 22), (29, 23), (28, 31), (24, 31)], CO)
    a = poly([(23, 30), (28, 30), (28, 35), (23, 35)], CO); line(a, (23, 34), (28, 34), LI[2], only=True)
    if lk.get('bad'):                                                                                  # BAD ENDING: bandages round the forearm
        for y in (31, 33): line(a, (23, y), (28, y), 0xd8d0c8, only=True)
    g = blank(); ImageDraw.Draw(g).ellipse([24, 35, 28, 39], fill=hx(GL[2])); over(a, shade5(g, GL))
    P['bfore'] = a
    # ---------------- torso: waistcoat, shirt collar, tie, the coat's open fronts and lapels, the brooch
    a = blank_arr()
    over(a, poly([(29, 18), (38, 18), (38, 29), (37, 34), (36, 39), (29, 39), (30, 31), (29, 27)], SU))    # the waistcoat - a slim waist
    over(a, poly([(31, 17), (36, 17), (35, 22), (33, 24), (32, 22)], (SH[0], SH[0], SH[1], SH[2], SU[4])))   # the shirt's collar
    for y in range(21, 31): setp(a, [(33, y)], lk['tie']); setp(a, [(34, y)], lk['tie'] if y > 22 else SH[1])   # the tie
    setp(a, [(33, 31), (34, 31)], lk['tie']); setp(a, [(33, 32)], lk['tie'])
    for y in (26, 29, 32, 35): put(a, [(36, y)], SU[0])                                                 # waistcoat buttons
    over(a, poly([(27, 18), (31, 18), (32, 24), (30, 31), (29, 39), (29, 47), (26, 48), (26, 32)], CO))   # the coat's open fronts, to her thighs
    over(a, poly([(37, 18), (40, 18), (41, 30), (42, 40), (43, 47), (39, 47), (38, 38), (37, 30)], CO))
    line(a, (31, 19), (30, 30), LI[2], only=True); line(a, (37, 20), (38, 31), LI[2], only=True)
    over(a, poly([(31, 18), (33, 22), (31, 25), (29, 21)], CO)); over(a, poly([(37, 18), (39, 21), (37, 25), (36, 21)], CO))   # the lapels
    line(a, (31, 19), (32, 22), CO[3], only=True); line(a, (37, 19), (38, 22), CO[3], only=True)
    bx, by = 38, 23; B = lk['brooch']                                                                   # the eye brooch on her lapel
    setp(a, [(bx - 1, by), (bx + 1, by), (bx, by - 1), (bx, by + 1)], B[1]); setp(a, [(bx, by)], B[0])
    for x in range(29, 38): put(a, [(x, 37)], SU[4])                                                    # a thin belt
    if lk.get('true'):                                                                                  # TRUE ENDING: gold embroidery down the fronts, gold buttons, a white rose
        for y in range(20, 47, 2): put(a, [(28 + (y > 32), y), (40 + (y > 32), y)], lk['trim'])
        for y in (24, 30, 36): put(a, [(30, y), (38, y)], 0xfadc78)
        setp(a, [(39, 22), (40, 22), (39, 23), (40, 23), (41, 22)], 0xffffff); setp(a, [(40, 21), (38, 23)], 0xf0dccc); setp(a, [(39, 24)], 0x6ab04a)
    if lk.get('bad'):                                                                                   # BAD ENDING: the torn edge of the fronts, a red slash of lining
        for (x, y) in [(27, 44), (28, 47), (42, 45), (40, 47)]: a[y, x] = 0
        line(a, (40, 30), (42, 42), LI[1], only=True)
    if lk.get('ng'):                                                                                    # NEW GAME+: a save-slot badge, a cyan seam
        setp(a, [(30, 33), (31, 33), (30, 34), (31, 34)], 0x3ae8ff); setp(a, [(31, 33)], 0xffffff)
        line(a, (39, 26), (41, 44), 0xff5ae0, only=True)
    P['torso'] = a
    # ---------------- head: pale, two glowing white eyes with no pupils, a small smile
    a = poly([(31, 10), (37, 9), (40, 11), (41, 15), (40, 19), (37, 21), (33, 21), (31, 18), (30, 13)], SK)
    E, G = lk['eye'], lk['glow']
    setp(a, [(37, 13), (38, 13), (39, 13), (40, 13), (34, 13), (35, 13)], SK[4])                      # dark lashes over both eyes
    setp(a, [(38, 14), (39, 14)], E); setp(a, [(38, 15), (39, 15), (40, 14)], G); setp(a, [(37, 14)], SK[3])   # the near eye: a white glow
    setp(a, [(34, 14)], E); setp(a, [(35, 14), (34, 15)], G)                                            # the far eye
    put(a, [(36, 16), (40, 17)], SK[2])                                                                 # the shadow of her nose, her cheek
    if lk.get('ng'): setp(a, [(39, 14)], 0xffffff); setp(a, [(38, 14), (39, 13), (40, 14), (39, 15)], lk['glow'])   # a pixel '+'
    if lk.get('bad'): setp(a, [(38, 16), (38, 17), (39, 18), (34, 16), (34, 17)], 0x140810)           # black tears
    put(a, [(37, 18), (38, 18)], SK[3]); put(a, [(39, 17)], SK[3])                                      # a small smile
    P['head'] = a
    # ---------------- hair: the crown and fringe, heavy wavy locks over her shoulders in front
    a = blank_arr()
    over(a, poly([(29, 5), (33, 2), (39, 3), (43, 7), (44, 12), (42, 11), (40, 9), (36, 9), (32, 10), (30, 13), (28, 11)], HA))
    for (x0, y0, x1, y1) in [(33, 8, 32, 14), (36, 8, 37, 13), (40, 9, 42, 14), (42, 9, 44, 16)]:     # the fringe
        over(a, poly([(x0 - 1, y0), (x0 + 2, y0), (x1, y1)], HA))
    lock = [(41, 10), (44, 13), (44, 19), (42, 23), (43, 28), (41, 31), (39, 28), (40, 23), (39, 18), (40, 13)]   # the lock in front of her near shoulder
    over(a, poly(lock, HA))
    over(a, poly([(30, 11), (31, 16), (29, 21), (30, 26), (28, 28), (27, 22), (28, 16), (28, 12)], HA))   # one behind her far cheek
    a[12:21, 33:40] = 0                                                                                 # (her face shows under the fringe)
    for (x0, y0, x1, y1) in [(42, 14, 41, 26), (29, 15, 29, 25)]: line(a, (x0, y0), (x1, y1), HA[3], only=True)
    for (x, y) in [(33, 4), (37, 3), (41, 6), (43, 16)]: put(a, [(x, y), (x + 1, y)], HA[0])            # sheen
    if lk.get('true'):                                                                                  # TRUE ENDING: gold glints, a small hairpin star
        for (x, y) in [(31, 6), (39, 5), (42, 20)]: put(a, [(x, y)], 0xfff6c8)
        star4(a, 30, 8, 0xffffff, 0xfadc78, 1)
    if lk.get('bad'):                                                                                   # BAD ENDING: a strand across her face
        line(a, (37, 9), (36, 17), HA[2])
    P['hair'] = hair_gradient(a, lk)
    # ---------------- front arm: the coat sleeve, the cuff, the glove round the hilt
    P['fupper'] = poly([(36, 22), (40, 22), (43, 30), (39, 31)], CO)
    a = poly([(40, 29), (44, 30), (45, 26), (42, 25)], CO); line(a, (42, 26), (45, 27), lk['trim'], only=True)
    P['ffore'] = a
    P['mic'] = blade(lk)
    g = blank(); ImageDraw.Draw(g).ellipse([42, 23, 46, 28], fill=hx(GL[2])); P['ffist'] = shade5(g, GL)
    if lk.get('true'):                                                                                  # TRUE ENDING: small folded wings at her shoulders (drawn on the coat's back)
        w = P['coat']
        over(w, poly([(30, 19), (25, 15), (21, 16), (19, 20), (22, 21), (19, 24), (23, 24), (21, 27), (26, 26), (29, 24)], (0xffffff, 0xfffdf6, 0xf2ead8, 0xc8b898, 0x4a3c22)))
        for (x0, y0, x1, y1) in [(28, 20, 22, 18), (28, 22, 21, 22), (27, 24, 22, 25)]: line(w, (x0, y0), (x1, y1), 0xd8c8a8, only=True)
    if lk.get('ng'):                                                                                    # NEW GAME+: a little floating '+' over her shoulder (on the halo's layer)
        h = P['halo']; ox, oy = 24 + KPAD, 18 + KPAD
        for (x, y) in [(ox, oy - 1), (ox, oy), (ox, oy + 1), (ox - 1, oy), (ox + 1, oy)]: setp(h, [(x, y)], 0x3ae8ff)
        setp(h, [(ox, oy)], 0xffffff)
    P['can'] = blank_arr()
    return P

def halo(lk):
    """The halo on its 96x96 layer, centred behind her head: a thin ring, fine spikes radiating from it (long and short
    in turn, the longest with a four-point star), a diamond at the top. TRUE ENDING: a second, inner ring and a cross;
    BAD ENDING: broken - a gap in the ring, spikes snapped and bent, a drip; NEW GAME+: square pixels and a loading
    ring with a gap that the game's frames turn."""
    a = big(); H = lk['halo']; cx, cy = 34 + KPAD - 1, 10 + KPAD; R = 8
    gap = (math.radians(20), math.radians(70)) if lk.get('bad') else None
    def on_gap(t): return gap and gap[0] <= (t % (2 * math.pi)) <= gap[1]
    for i in range(72):                                                                                # the ring
        t = 2 * math.pi * i / 72
        if on_gap(t): continue
        x, y = cx + math.cos(t) * R, cy + math.sin(t) * R
        if lk.get('ng'):
            if i % 6 < 4: setp(a, [(int(round(x)), int(round(y)))], H[2] if i % 12 < 6 else H[3])
            continue
        setp(a, [(int(round(x)), int(round(y)))], H[1]); setp(a, [(int(round(cx + math.cos(t) * (R + 1))), int(round(cy + math.sin(t) * (R + 1))))], H[3])
    n = 16
    for i in range(n):                                                                                 # the spikes
        t = 2 * math.pi * i / n - math.pi / 2
        if on_gap(t): continue
        long_ = i % 2 == 0; L = 7 if long_ else 3
        if lk.get('bad') and i in (3, 11): L = 3                                                       # snapped
        r0 = R + 2
        for s in range(L):
            bend = (0.05 * s * s * 0.1) if (lk.get('bad') and i in (6, 14)) else 0
            x, y = cx + math.cos(t + bend) * (r0 + s), cy + math.sin(t + bend) * (r0 + s)
            c = H[0] if s > L - 3 else (H[1] if long_ else H[2])
            if lk.get('ng') and s % 2: continue                                                         # (NEW GAME+: dotted, like pixels)
            setp(a, [(int(round(x)), int(round(y)))], c)
        if long_ and i % 4 == 0 and not lk.get('ng'):                                                   # a star on every other long spike
            star4(a, int(round(cx + math.cos(t) * (r0 + L + 1))), int(round(cy + math.sin(t) * (r0 + L + 1))), 0xffffff, H[2], 1)
    star4(a, cx, cy - R - 11, 0xffffff, H[1], 2)                                                        # the diamond on top
    if lk.get('true'):                                                                                  # a second, inner ring and a cross on top
        for i in range(48):
            t = 2 * math.pi * i / 48
            setp(a, [(int(round(cx + math.cos(t) * (R - 3))), int(round(cy + math.sin(t) * (R - 3))))], H[2] if i % 4 else H[0])
        for d in range(-3, 3): setp(a, [(cx, cy - R - 14 + d)], H[0])
        for d in (-2, -1, 1, 2): setp(a, [(cx + d, cy - R - 15)], H[0])
    if lk.get('bad'):                                                                                   # a red drip off the ring
        for d in range(4): setp(a, [(cx + 6, cy + R - 1 + d)], H[2] if d < 3 else H[3])
    if lk.get('ng'):                                                                                    # square pixels floating round it
        for (dx, dy) in [(-13, -4), (12, -8), (-9, 9), (14, 6), (2, -16)]:
            setp(a, [(cx + dx, cy + dy), (cx + dx + 1, cy + dy), (cx + dx, cy + dy + 1), (cx + dx + 1, cy + dy + 1)], H[2] if dx < 0 else H[3])
    return a

def blade(lk):
    """Her sword on its 96x96 layer, in the front fist pointing ahead and a little up: a dark grip, a small guard with an
    eye set in it, then a long, thin glowing blade tapering to a sharp one-pixel point (ramp: core, edge, glow, spine,
    outline). TRUE ENDING ties a ribbon to the hilt; BAD ENDING cracks the blade with black; NEW GAME+ makes it a laser
    - a white core, a cyan edge, a magenta glow either side."""
    fx, fy = 44 + KPAD, 26 + KPAD; k = big(); B = lk['blade']
    ang = math.radians(-26); ux, uy = math.cos(ang), math.sin(ang); nx, ny = -uy, ux
    P = lambda x, y: [(int(round(x)), int(round(y)))]
    for i in range(-5, 0): setp(k, P(fx + ux * i, fy + uy * i), lk['glove'][3] if i % 2 else lk['trim'])   # the grip
    setp(k, P(fx - ux * 6, fy - uy * 6), B[1])                                                          # the pommel
    for d in (-2, -1, 1, 2): setp(k, P(fx + ux * 2 + nx * d, fy + uy * 2 + ny * d), lk['trim'])          # the guard
    setp(k, P(fx + ux * 2, fy + uy * 2), lk['brooch'][1])                                               # the eye in it
    length = 32; end = 3 + length
    for i in range(3, end):
        rem = end - i
        for sub in (0, 0.5):
            x, y = fx + ux * (i + sub), fy + uy * (i + sub)
            if lk.get('ng'):
                setp(k, P(x - nx, y - ny), B[3]); setp(k, P(x + nx, y + ny), B[3]); setp(k, P(x, y), B[0] if rem > 1 else B[1])
                continue
            if rem <= 5:                                                                                 # the point: one pixel, the edge curving to it
                setp(k, P(x + nx * 0.5 * (rem / 5), y + ny * 0.5 * (rem / 5)), B[1]); continue
            setp(k, P(x, y), B[1]); setp(k, P(x + nx, y + ny), B[3]); setp(k, P(x - nx, y - ny), B[2])
            if i % 6 == 0: setp(k, P(x, y), B[0])
        if lk.get('bad') and i in (12, 13, 21, 27): setp(k, P(fx + ux * i, fy + uy * i), 0x0a0204)        # cracks
    tx, ty = fx + ux * (end - 0.2), fy + uy * (end - 0.2); setp(k, P(tx, ty), 0xffffff)
    if lk.get('true'):                                                                                  # a ribbon off the hilt
        for j, (dx, dy) in enumerate([(-1, 1), (-2, 2), (-2, 3), (-3, 4), (-4, 4), (-4, 5)]): setp(k, [(fx - 5 + dx, fy + dy)], 0xe83a5a if j % 2 else 0xff7a8a)
    return k

def composite(P, hide=('can',)):
    """All her parts layered in ORDER on a 64x64 picture (previews; the big layers are cropped to it)."""
    out = np.zeros((64, 64, 4), np.uint8)
    for n in ORDER:
        if n in hide or n not in P: continue
        a = P[n]
        if a.shape[0] != 64: a = a[KPAD:KPAD + 64, KPAD:KPAD + 64]
        m = a[..., 3] > 0; out[m] = a[m]
    return out

if __name__ == '__main__':
    import sys
    out = sys.argv[1] if len(sys.argv) > 1 else '/tmp/melodie.png'
    tiles = []
    for v in LOOKS:
        VARIANT = v; globals()['VARIANT'] = v
        P = draw_parts(); can = np.zeros((S96, S96, 4), np.uint8)
        for n in ORDER:
            if n == 'can' or n not in P: continue
            a = P[n]
            if a.shape[0] == 64: b = np.zeros((S96, S96, 4), np.uint8); b[KPAD:KPAD + 64, KPAD:KPAD + 64] = a; a = b
            m = a[..., 3] > 0; can[m] = a[m]
        tiles.append(Image.fromarray(can).resize((S96 * 5, S96 * 5), Image.NEAREST))
    sheet = Image.new('RGBA', (S96 * 5 * len(tiles), S96 * 5), (40, 36, 60, 255))
    for i, t in enumerate(tiles): sheet.alpha_composite(t, (i * S96 * 5, 0))
    sheet.save(out); print(out)

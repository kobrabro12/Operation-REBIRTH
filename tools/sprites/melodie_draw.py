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
# which weapon is in her front fist: 'blade' (her sword) or 'spear' (the spear form, built into melodie/spear/ by
# trio_moves.py's melodie_spear)
WEAPON = 'blade'
KPAD = 24                                   # (24: room for the spear's head when it points ahead)
PADDED = True
# her idle / run / jump / fall frames are 64x80 (16 rows more on top, for the halo's spikes): feet on row 74
TALL = 16
S96 = 64 + 2 * KPAD
# her own parts: the halo (behind her head), the coat's tails and the long back of her hair, both swinging off her
# (`wingu` / `wingm` / `wingl` - SERAPH's three pairs of wings - and `wings` - ASTRAL's zodiac wheel - only exist in those two looks; draw_parts() moves the halo's
# and the wings' pivots for them: the halo then turns round its own middle)
ORDER = ['wingl', 'wingm', 'wingu', 'wings', 'halo', 'coat', 'mane'] + list(NU_ORDER)
RIG_BASE = {**NU_RIG, 'halo': ((33, 21), 'head'), 'coat': ((31, 23), 'torso'), 'mane': ((33, 13), 'head')}
RIG = dict(RIG_BASE)

LOOKS = {
    # MELODIE: lavender hair, a white-lilac coat over a dark indigo suit, a violet tie, a pale halo, glowing white eyes
    'default': dict(hair=(0xf6eeff, 0xd2bef4, 0xa68ae0, 0x7058b0, 0x241446), coat=(0xffffff, 0xf0eafc, 0xcfc4ec, 0x9286c0, 0x2a2046),
                    lining=(0xe8d8ff, 0xc0a0ff, 0x8a68e0, 0x5a3aa8, 0x1c0e40), suit=(0x6a5a9a, 0x463a72, 0x2c2450, 0x1a1432, 0x08060f),
                    shirt=(0xffffff, 0xeeeaf8, 0xc8c2de), tie=0x9a5cff, skin=(0xffffff, 0xf8f0fc, 0xe2d6ee, 0xae9ec8, 0x2c2040),
                    boot=(0x5a4a7a, 0x3a3058, 0x24203a, 0x141026, 0x06040c), glove=(0x4a3e6a, 0x302848, 0x1e1830, 0x120e1e, 0x06040c),
                    halo=(0xffffff, 0xeee4ff, 0xc8b0ff, 0x8a6ae8, 0x3a2480), blade=(0xffffff, 0xe0f4ff, 0x8ac4ff, 0x3a3a80, 0x0c0a24),
                    eye=0xffffff, glow=0xc8b4ff, trim=0xc8b0ff, brooch=(0xffffff, 0x9a5cff), mystic=True),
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
    # SERAPH: what she was before she was a boss - six wings of light, a halo of turning rings covered in eyes, a robe
    # instead of legs, a blindfold with one eye painted on it, a flaming sword. She doesn't walk; she is carried.
    'seraph': dict(hair=(0xffffff, 0xfff8e0, 0xf4e2b0, 0xc8a868, 0x4a3414), coat=(0xffffff, 0xfffcf4, 0xf2ead6, 0xc8b690, 0x4a3c22),
                   lining=(0xfff4c8, 0xffd86a, 0xe8b440, 0xa67c1c, 0x3c2806), suit=(0xffffff, 0xfffaf0, 0xeee4cc, 0xc0ac84, 0x4a3c22),
                   shirt=(0xffffff, 0xfffbf0, 0xeee4cc), tie=0xe8b440, skin=(0xffffff, 0xfff6ee, 0xf0dccc, 0xc8a48e, 0x40281c),
                   boot=(0xffffff, 0xfffaf0, 0xeee4cc, 0xc0ac84, 0x4a3c22), glove=(0xffffff, 0xfff6e0, 0xf4dca0, 0xc49a4a, 0x4a3414),
                   halo=(0xffffff, 0xfff4c0, 0xffd060, 0xd89a20, 0x5a3a06), blade=(0xffffff, 0xfff4c0, 0xffb040, 0xe86a10, 0x4a1a02),
                   eye=0xfff4b0, glow=0xffd060, trim=0xe8b440, brooch=(0xffffff, 0xffb040), seraph=True,
                   wing=(0xffffff, 0xfffcf0, 0xf6ecd4, 0xd4c094, 0x5a4626), wingfar=(0xf6ecd4, 0xe8d8b4, 0xd4c094, 0xa89060, 0x4a3a1c)),
    # ASTRAL: no body at all - a girl-shaped hole in the night with the stars showing through, constellations drawn
    # over her, a nebula for hair, a crescent moon for a halo with three little planets going round it, a zodiac wheel
    # turning behind her. She sits cross-legged on nothing.
    'astral': dict(hair=(0xffd8ff, 0xf08aff, 0xb050e8, 0x5a2aa8, 0x14062e), coat=(0x8a8af0, 0x5452c0, 0x302a86, 0x1a144e, 0x8a7aff),
                   lining=(0xff9ae8, 0xd050c8, 0x8a2a9a, 0x4a1260, 0x14041c), suit=(0x7a7ae0, 0x4a46b0, 0x2a2478, 0x161246, 0x8a7aff),
                   shirt=(0x8a8aff, 0x4a4ac0, 0x2a2a80), tie=0xffffff, skin=(0x8a8af4, 0x5250c4, 0x2e2888, 0x181450, 0x9a8aff),
                   boot=(0x7a7ae0, 0x4a46b0, 0x2a2478, 0x161246, 0x8a7aff), glove=(0x8a8af4, 0x5250c4, 0x2e2888, 0x181450, 0x9a8aff),
                   halo=(0xffffff, 0xfff6d0, 0xffe08a, 0xc8a040, 0x3a2a08), blade=(0xffffff, 0xe8f0ff, 0x9ac8ff, 0x4a5ad8, 0x0a0a30),
                   eye=0xffffff, glow=0x9ad8ff, trim=0xb8d4ff, brooch=(0xffffff, 0x9ad8ff), astral=True),
    # MOONLIGHT: a midnight pianist - a midnight-blue tailcoat with a keyboard round its hem, silver-blue hair, a crescent
    # moon for a halo with notes drifting off it, a silver blade like a moonbeam, stars in the coat
    'moonlight': dict(hair=(0xd4e0fa, 0x9aaedc, 0x6a7ec0, 0x3a4a8a, 0x0e1438), coat=(0x6a7ad0, 0x3c4a9e, 0x24306e, 0x141c46, 0x060818),
                      lining=(0xffffff, 0xe0e8f8, 0xaab8dc, 0x6a7aa8, 0x1c2240), suit=(0x3a4282, 0x242a5c, 0x161a3e, 0x0c0e24, 0x04040c),
                      shirt=(0xffffff, 0xeef2fc, 0xc4cce4), tie=0xc8d8ff, skin=(0xffffff, 0xf4f6fc, 0xdee2f0, 0xa4aac8, 0x222640),
                      boot=(0x2c3260, 0x1c2046, 0x12142e, 0x0a0c1c, 0x020208), glove=(0xffffff, 0xeef2fc, 0xc8d0e8, 0x8a94b8, 0x1c2038),
                      halo=(0xffffff, 0xfffbe6, 0xf4e8b8, 0xc8b47a, 0x3a3018), blade=(0xffffff, 0xeef6ff, 0xb4d0ff, 0x4a5aa8, 0x0a0c2a),
                      eye=0xffffff, glow=0xbcd4ff, trim=0xd8e4ff, brooch=(0xffffff, 0x8ab4ff), moon=True),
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
    if lk.get('mystic'): mystic(P, lk)
    if lk.get('seraph'): seraph(P, lk)
    if lk.get('astral'): astral(P, lk)
    if lk.get('moon'): moonlight(P, lk)
    if WEAPON == 'spear': P['mic'] = spear(lk)
    globals()['RIG'] = {**RIG_BASE, **({'halo': ((33, 10), 'head'), 'wingu': ((29, 21), 'torso'), 'wingm': ((28, 24), 'torso'), 'wingl': ((29, 29), 'torso')} if lk.get('seraph') else {}),
                        **({'halo': ((33, 10), 'head'), 'wings': ((33, 30), 'torso')} if lk.get('astral') else {})}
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

# ======================================================================= the mystic touches and the two wild costumes
K = KPAD
NIGHT = (0x5a4ab0, 0x34287a, 0x1e1650, 0x100c30, 0x04020c)       # the default coat fades into this toward the hem
GLYPH3 = [[(0, 0), (1, 1), (2, 0), (1, 2)], [(0, 1), (1, 0), (2, 1), (1, 2)], [(1, 0), (0, 1), (1, 1), (2, 1), (1, 2)], [(0, 0), (2, 0), (1, 1), (0, 2), (2, 2)],
          [(0, 0), (1, 0), (2, 0), (1, 1), (1, 2)], [(0, 2), (1, 1), (2, 0), (2, 2)]]

def rng(seed): return np.random.default_rng(seed)

def setb(a, x, y, c, al=255):
    """Sets one pixel on any layer (rounded, clipped), with an alpha."""
    x, y = int(round(x)), int(round(y)); H, W = a.shape[:2]
    if 0 <= y < H and 0 <= x < W: a[y, x] = (*hx(c)[:3], al)

def putb(a, x, y, c):
    """Paints one pixel over a layer's existing pixels only (any size)."""
    x, y = int(round(x)), int(round(y)); H, W = a.shape[:2]
    if 0 <= y < H and 0 <= x < W and a[y, x, 3]: a[y, x] = hx(c)

def polyb(pts, ramp, size=S96):
    """A shaded polygon on a layer of any size."""
    im = Image.new('RGBA', (size, size), (0, 0, 0, 0)); ImageDraw.Draw(im).polygon([(int(round(x)), int(round(y))) for x, y in pts], fill=hx(ramp[2])); return shade5(im, ramp)

def fade(a, y0, y1, ramp):
    """Blends a layer's colours toward `ramp` (by brightness) from row y0 (none) to y1 (all) - the coat turning into night."""
    m = a[..., 3] > 0
    for y in range(max(0, y0), min(a.shape[0], y1 + 1)):
        q = (y - y0) / max(1, y1 - y0); row = m[y]
        if not row.any(): continue
        lum = a[y, row, :3].astype(float).mean(-1) / 255
        idx = np.clip(((1 - lum) * 4.2).astype(int), 0, 4)
        tgt = np.array([hx(ramp[i])[:3] for i in range(5)])[idx]
        a[y, row, :3] = (a[y, row, :3] * (1 - q) + tgt * q).astype(np.uint8)
    for y in range(min(a.shape[0], y1 + 1), a.shape[0]):
        row = m[y]
        if not row.any(): continue
        lum = a[y, row, :3].astype(float).mean(-1) / 255
        a[y, row, :3] = np.array([hx(ramp[i])[:3] for i in range(5)])[np.clip(((1 - lum) * 4.2).astype(int), 0, 4)]

def stars(a, n, seed, y0=0, y1=None, cols=(0xffffff, 0xd8ccff), dark_only=True):
    """Sprinkles star pixels over a layer's darker pixels."""
    r = rng(seed); H, W = a.shape[:2]; y1 = H if y1 is None else y1
    ys, xs = np.nonzero(a[..., 3] > 0)
    keep = (ys >= y0) & (ys < y1)
    if dark_only: keep &= a[ys, xs, :3].astype(int).sum(-1) < 330
    ys, xs = ys[keep], xs[keep]
    if not len(ys): return
    for i in r.choice(len(ys), size=min(n, len(ys)), replace=False):
        a[ys[i], xs[i]] = hx(cols[i % len(cols)])

def glyph(a, x, y, i, c, only=True):
    """One of her little runes (3x3) at (x, y)."""
    for (dx, dy) in GLYPH3[i % len(GLYPH3)]: (putb if only else lambda A, X, Y, C: setb(A, X, Y, C))(a, x + dx, y + dy, c)

def eye_px(a, x, y, iris, lash=0x2a1a08, big=False):
    """A tiny eye (an almond 3 or 5 wide): white, a coloured iris, a lash over it."""
    xs = range(-2, 3) if big else range(-1, 2)
    for dx in xs: setb(a, x + dx, y, 0xffffff)
    if big: setb(a, x - 1, y - 1, 0xffffff); setb(a, x, y - 1, 0xffffff); setb(a, x + 1, y - 1, 0xffffff); setb(a, x, y + 1, 0xffffff)
    setb(a, x, y, iris)
    for dx in (range(-2, 3) if big else range(-1, 2)): setb(a, x + dx, y - (2 if big else 1), lash)

def mystic(P, lk):
    """MELODIE's own look, more of a sorceress: the coat fades from white at her shoulders into the night at the hem with
    stars in it and her runes stitched along the edge; starlight caught in her hair; two paper talismans at her belt; a
    crescent hairpin; and an eye at the top of her halo instead of the diamond."""
    co = P['coat']; fade(co, 36, 50, NIGHT); stars(co, 16, 3, 36, 64)
    for j, (x, y) in enumerate([(20, 44), (23, 47), (26, 49), (30, 50), (33, 49)]): glyph(co, x, y, j, lk['trim'])
    t = P['torso']; fade(t, 36, 46, NIGHT); stars(t, 5, 4, 38, 64)
    for (x, y) in [(27, 44), (41, 44)]: glyph(t, x - 1, y, x, lk['trim'])
    for (x0, c) in [(31, 0xfff6e6), (35, 0xfff6e6)]:                                                 # two talismans hanging off the belt
        for y in range(38, 45): setb(t, x0, y, c); setb(t, x0 + 1, y, 0xe8dcc8 if y % 2 else c)
        setb(t, x0, 40, 0xd8203a); setb(t, x0 + 1, 41, 0xd8203a); setb(t, x0, 42, 0xd8203a); setb(t, x0 + 1, 44, 0xc8b8a0)
    mn = P['mane']
    for (x, y) in [(25, 18), (29, 30), (23, 40), (27, 46), (31, 24)]: putb(mn, x, y, 0xffffff)
    star4(mn, 26, 36, 0xffffff, lk['glow'], 1)
    h = P['hair']
    for (x, y) in [(30, 6), (29, 7), (29, 8), (30, 9)]: setb(h, x, y, 0xfff2c0)                    # a crescent hairpin
    setb(h, 31, 6, 0xffffff)
    for x in range(31, 43): putb(h, x, 9 + (x > 38), lk['trim'] if x % 3 else 0xffffff)            # a thin circlet across her brow ...
    setb(h, 36, 9, 0xffffff); setb(h, 36, 10, lk['tie']); setb(h, 35, 9, lk['tie']); setb(h, 37, 9, lk['tie'])   # ... a violet stone in it
    for (a0, b0) in [((23, 34), (28, 34)), ((40, 27), (45, 28))]:                                     # rune bands at her cuffs
        for x in range(a0[0], b0[0] + 1, 2): putb(P['bfore'] if a0[0] < 30 else P['ffore'], x, a0[1] + (x - a0[0]) * (b0[1] - a0[1]) // max(1, b0[0] - a0[0]), lk['glow'])
    ha = P['halo']; cx, cy = 34 + K - 1, 10 + K
    for dy in range(-22, -15):                                                                      # (the diamond goes ...)
        for dx in range(-3, 4): ha[cy + dy, cx + dx] = 0
    eye_px(ha, cx, cy - 19, lk['tie'], lash=0xc8b0ff, big=True)                                     # (... an eye opens there)
    for dx in (-4, 4): setb(ha, cx + dx, cy - 19, lk['halo'][2])
    setb(ha, cx, cy - 23, 0xffffff); setb(ha, cx, cy - 15, lk['halo'][2])

def keyboard(a, rows=4):
    """MOONLIGHT: a piano keyboard round the bottom edge of a layer - white keys with dark seams, a short black key over
    every other seam in the 2-3 pattern of a real keyboard."""
    m = a[..., 3] > 0; H, W = m.shape
    for x in range(W):
        ys = np.nonzero(m[:, x])[0]
        if not len(ys) or ys.max() - ys.min() < rows + 2: continue
        yb = ys.max()
        for y in range(yb - rows + 1, yb + 1):
            if m[y, x]: a[y, x, :3] = hx(0x2a2e58 if x % 3 == 2 else (0xf6f8ff if y < yb else 0xc4cce4))[:3]
        if (x // 3) % 7 in (0, 1, 3, 4, 5) and x % 3 == 2:                                          # the black keys sit on the seams
            for y in range(yb - rows + 1, yb - 1):
                for dx in (0, 1):
                    if 0 <= x + dx < W and m[y, x + dx]: a[y, x + dx, :3] = hx(0x0a0a1a)[:3]

def moonlight(P, lk):
    """MOONLIGHT: the tailcoat's hem and the coat's fronts end in a keyboard, stars in the midnight blue, a moonflower
    on her lapel, silver glints in her hair; the halo becomes a crescent moon with a scatter of stars and two notes
    drifting off it."""
    co = P['coat']; keyboard(co, 5); stars(co, 14, 11, 20, 46, cols=(0xffffff, 0xbcd4ff))
    t = P['torso']; keyboard(t, 3); stars(t, 4, 12, 30, 44, cols=(0xffffff, 0xbcd4ff))
    setb(t, 38, 22, 0xffffff); setb(t, 39, 23, 0xffffff); setb(t, 37, 23, 0xffffff); setb(t, 38, 24, 0xffffff); setb(t, 38, 23, 0x8ab4ff)
    for (x, y) in [(31, 5), (38, 4), (42, 8), (26, 24), (24, 38)]: putb(P['hair'] if y < 12 else P['mane'], x, y, 0xffffff)
    ha = P['halo']; ha[...] = 0; H = lk['halo']; cx, cy = 31 + K - 1, -1 + K; R = 7   # (high and behind her head, clear of the hair)
    for y in range(cy - R - 1, cy + R + 2):                                                          # the crescent: a disc minus a disc
        for x in range(cx - R - 1, cx + R + 2):
            d0 = math.hypot(x - cx, y - cy); d1 = math.hypot(x - cx - 5, y - cy + 3)
            if d0 <= R and d1 > R - 1.5:
                rim = d0 > R - 1 or d1 < R - 0.5
                setb(ha, x, y, H[3] if (rim and d0 > R - 1) else (H[0] if d1 < R else H[1] if (x + y) % 5 else H[2]))
    for (x, y, c) in [(-12, -9, 0xffffff), (13, -12, 0xd8e4ff), (-7, -15, 0xffffff), (9, 8, 0xbcd4ff)]: star4(ha, cx + x, cy + y, c, lk['glow'], 1)
    for (nx_, ny_) in [(cx + 8, cy - 4), (cx + 13, cy + 1)]:                                         # two eighth notes drifting off the horn
        setb(ha, nx_, ny_, 0xffffff); setb(ha, nx_ + 1, ny_, 0xffffff); setb(ha, nx_ + 1, ny_ - 1, 0xffffff)
        for d in range(2, 5): setb(ha, nx_ + 1, ny_ - d, 0xd8e4ff)
        setb(ha, nx_ + 2, ny_ - 4, 0xd8e4ff); setb(ha, nx_ + 3, ny_ - 3, 0xbcd4ff)

def wing(a, root, d, L, W, hint, ramp, eyes=True, iris=0xffb040, seed=0):
    """One feathered wing on a big layer: a leading edge from `root` along direction `d` (L px), feathers fanning to the
    side `hint` points (W px deep at the widest), scalloped tips, quill lines, and (SERAPH) eyes among the feathers."""
    dx, dy = d; n0 = math.hypot(dx, dy); dx, dy = dx / n0, dy / n0
    nx, ny = -dy, dx
    if nx * hint[0] + ny * hint[1] < 0: nx, ny = -nx, -ny
    lead = [(root[0] + dx * L * s - nx * 1.5 * math.sin(math.pi * s), root[1] + dy * L * s - ny * 1.5 * math.sin(math.pi * s)) for s in np.linspace(0, 1, 10)]
    trail = []
    F = 7
    for i in range(F * 2 + 1):
        s = 1 - i / (F * 2); w = W * (0.25 + 0.75 * math.sin(math.pi * min(1, s * 1.15)) ** 0.7) * (1.0 if i % 2 == 0 else 0.72)
        trail.append((root[0] + dx * L * s + nx * w - dx * 2 * (i % 2 == 0), root[1] + dy * L * s + ny * w - dy * 2 * (i % 2 == 0)))
    lay = polyb(lead + trail, ramp)
    for i in range(0, F * 2 + 1, 2):                                                               # the quills
        s = 1 - i / (F * 2); bx, by = root[0] + dx * L * s, root[1] + dy * L * s
        tx, ty = trail[i]
        for q in np.linspace(0.2, 0.9, 6): putb(lay, bx + (tx - bx) * q, by + (ty - by) * q, ramp[3])
    for s in np.linspace(0.05, 0.95, 12): putb(lay, root[0] + dx * L * s, root[1] + dy * L * s, ramp[0])   # the bright leading edge
    if eyes:
        for s in (0.45, 0.75):
            ex, ey = root[0] + dx * L * s + nx * W * 0.45, root[1] + dy * L * s + ny * W * 0.45
            eye_px(lay, ex, ey, iris, lash=ramp[4])
    over(a, lay)

def seraph(P, lk):
    """SERAPH: six wings, a halo of eyes, a robe instead of legs, a blindfold with an eye painted on it, a flaming sword."""
    W, WF, HA, CO, LI = lk['wing'], lk['wingfar'], lk['halo'], lk['coat'], lk['lining']
    # ---- the six wings (three a side; the far ones a shade darker and a little up and ahead) on their own layer
    R = (29 + K, 21 + K)
    for nm, dr, d, L, Wd, hint in (('wingu', (0, 0), (-0.3, -1), 30, 10, (-1, 0.1)), ('wingm', (-1, 3), (-1, -0.35), 32, 11, (0.1, 1)), ('wingl', (0, 8), (-0.85, 0.75), 24, 9, (-0.4, -1))):
        a = big()                                                                                   # (each pair its own part, so they beat apart)
        for far in (True, False):
            o = (3, -2) if far else (0, 0)
            wing(a, (R[0] + dr[0] + o[0], R[1] + dr[1] + o[1]), d, L, Wd, hint, WF if far else W, iris=lk['glow'])
        P[nm] = a
    # ---- the halo: two rings of gold crossing, covered in eyes, a thin ring of light inside them
    a = big(); cx, cy = 33 + K, 10 + K
    for (rx, ry, rot) in ((19, 6, 0.35), (6, 19, 0.35)):
        for i in range(120):
            t = 2 * math.pi * i / 120; x0, y0 = math.cos(t) * rx, math.sin(t) * ry
            x, y = cx + x0 * math.cos(rot) - y0 * math.sin(rot), cy + x0 * math.sin(rot) + y0 * math.cos(rot)
            setb(a, x, y, HA[2]); setb(a, x + 0.6, y + 0.6, HA[3])
        for j in range(6):
            t = 2 * math.pi * (j + 0.5) / 6; x0, y0 = math.cos(t) * rx, math.sin(t) * ry
            eye_px(a, cx + x0 * math.cos(rot) - y0 * math.sin(rot), cy + x0 * math.sin(rot) + y0 * math.cos(rot), 0xd89a20, lash=HA[4])
    for i in range(48):
        t = 2 * math.pi * i / 48; setb(a, cx + math.cos(t) * 8, cy + math.sin(t) * 8, HA[0] if i % 4 else 0xffffff, 200)
    star4(a, cx, cy - 22, 0xffffff, HA[2], 2)
    P['halo'] = a
    # ---- the robe: longer, fuller tails to the floor, a gold hem with a sun on it
    a = polyb([(36 + K, 22 + K), (29 + K, 22 + K), (24 + K, 28 + K), (20 + K, 38 + K), (17 + K, 48 + K), (16 + K, 56 + K), (20 + K, 61 + K), (25 + K, 58 + K),
               (29 + K, 62 + K), (34 + K, 59 + K), (38 + K, 50 + K)], CO)
    for x in range(14 + K, 40 + K):
        for y in range(54 + K, 64 + K):
            if a[y, x, 3] and (y - 54 - K) > 3 + math.sin(x * 0.7) * 1.5: a[y, x] = hx(LI[2] if (x + y) % 3 else LI[1])
    for j, (x, y) in enumerate([(19, 46), (23, 50), (28, 52), (33, 50)]): glyph(a, x + K, y + K, j + 2, lk['trim'])
    P['coat'] = a
    # ---- legs: the robe's skirt in two panels (they hang together while she floats), tattered into light at the bottom
    for side, hip, knee in (('b', (29, 40), (28, 49)), ('f', (35, 40), (36, 49))):
        im = blank(); d = ImageDraw.Draw(im); limb(d, hip, knee, 10, hx(CO[2])); P[side + 'thigh'] = shade5(im, CO)
        pts = [(knee[0] - 5, knee[1] - 1), (knee[0] + 5, knee[1] - 1), (knee[0] + 5, knee[1] + 6)] + [(knee[0] + 5 - i * 2, knee[1] + 9 + (i % 2) * 3) for i in range(6)] + [(knee[0] - 5, knee[1] + 7)]
        a = poly(pts, CO)
        for x in range(knee[0] - 5, knee[0] + 6): put(a, [(x, knee[1] + 3)], lk['trim'])
        for y in range(knee[1] + 7, 64):
            for x in range(64):
                if a[y, x, 3] and (x + y) % 2: a[y, x] = hx(LI[1] if y % 3 else 0xffffff)
        P[side + 'shin'] = a
        P[side + 'shoe'] = blank_arr()
    # ---- body: a white robe with a gold stole and a sun on her chest; wide sleeves
    t = blank_arr()
    over(t, poly([(28, 18), (39, 18), (40, 30), (41, 40), (27, 40), (28, 30)], CO))
    for y in range(18, 41): setb(t, 31, y, lk['trim']); setb(t, 37 if y < 30 else 38, y, lk['trim'])     # the stole
    for (dx, dy) in [(0, -2), (0, 2), (-2, 0), (2, 0), (-1, -1), (1, 1), (1, -1), (-1, 1)]: setb(t, 34 + dx, 26 + dy, 0xffb040)
    setb(t, 34, 26, 0xffffff)
    for x in range(28, 41): put(t, [(x, 37)], lk['trim'])
    P['torso'] = t
    P['bupper'] = poly([(25, 22), (29, 23), (29, 31), (23, 32)], CO)
    a = poly([(22, 30), (29, 30), (29, 36), (21, 37)], CO); line(a, (21, 36), (29, 35), lk['trim'], only=True)
    g = blank(); ImageDraw.Draw(g).ellipse([24, 35, 28, 39], fill=hx(lk['glove'][2])); over(a, shade5(g, lk['glove'])); P['bfore'] = a
    P['fupper'] = poly([(36, 22), (40, 22), (44, 30), (39, 32)], CO)
    a = poly([(39, 28), (45, 29), (46, 25), (42, 24)], CO); line(a, (42, 25), (46, 26), lk['trim'], only=True); P['ffore'] = a
    # ---- the head: a gold blindfold with one eye painted on it
    h = P['head']
    for x in range(30, 42):
        for y in (13, 14, 15): setb(h, x, y, lk['trim'] if y != 14 else 0xffd060)
        if h[12, x, 3] == 0: pass
    eye_px(h, 38, 14, 0xc85a10, lash=0x5a3a06)
    setb(h, 29, 15, lk['trim']); setb(h, 28, 16, lk['trim']); setb(h, 28, 17, 0xffd060)              # the knot's tails
    # ---- the flaming sword: a wavy white-gold blade wreathed in flame
    a = big(); fx, fy = 44 + K, 26 + K; ang = math.radians(-26); ux, uy = math.cos(ang), math.sin(ang); nx, ny = -uy, ux; B = lk['blade']
    for i in range(-5, 0): setb(a, fx + ux * i, fy + uy * i, lk['glove'][3] if i % 2 else lk['trim'])
    for d in (-3, -2, -1, 1, 2, 3): setb(a, fx + ux * 2 + nx * d, fy + uy * 2 + ny * d, lk['trim'])
    end = 36
    for i in np.arange(3, end, 0.5):
        w = math.sin(i * 0.9) * 1.2 * (1 - i / end) + 0
        x, y = fx + ux * i + nx * w, fy + uy * i + ny * w
        setb(a, x, y, B[0]); setb(a, x + nx, y + ny, B[1] if i < end - 3 else B[2]); setb(a, x - nx, y - ny, B[2])
        if int(i * 2) % 5 == 0: setb(a, x + nx * 2.5, y + ny * 2.5 - 1, B[3]); setb(a, x - nx * 2.5, y - ny * 2.5 - 1, B[2])
        if int(i * 2) % 9 == 0: setb(a, x + nx * 3.5, y + ny * 3.5 - 2, B[3], 180)
    setb(a, fx + ux * end, fy + uy * end, 0xffffff)
    P['mic'] = a

def astral(P, lk):
    """ASTRAL: the night itself in her shape - stars through her, constellations drawn over her, nebula hair, a crescent
    moon halo with planets on an orbit, a zodiac wheel behind her, a sword of starlight."""
    CONST = 0xa8c4ff
    for n, part in P.items():
        if n in ('halo', 'mic', 'can') or part.shape[0] != 64: continue
        if n in ('hair', 'mane'): continue
        stars(part, 6 if n in ('torso', 'coat') else 2, hash(n) % 999, cols=(0xffffff, 0xc8d8ff, 0xffe8a0))
    t = P['torso']                                                                                  # the constellations over her
    for (a0, b0) in [((31, 20), (34, 26)), ((34, 26), (38, 24)), ((34, 26), (33, 33)), ((33, 33), (30, 38)), ((33, 33), (37, 38))]:
        line(t, a0, b0, CONST, only=True)
        for q in (a0, b0): put(t, [q], 0xffffff)
    co = P['coat']
    for (a0, b0) in [((22, 36), (26, 42)), ((26, 42), (24, 48)), ((26, 42), (31, 46))]:
        line(co, a0, b0, CONST, only=True)
        for q in (a0, b0): put(co, [q], 0xffffff)
    r = rng(9)                                                                                      # stardust falling off the hem
    for i in range(14): setb(co, 18 + r.integers(0, 18), 50 + r.integers(0, 12), [0xffffff, 0xc8d8ff, 0x8a7aff][i % 3], 220 - i * 8)
    for side in ('b', 'f'):
        line(P[side + 'thigh'], (28 if side == 'b' else 36, 41), (26 if side == 'b' else 39, 47), CONST, only=True)
        P[side + 'shoe'] = poly([(22 if side == 'b' else 38, 53), (27 if side == 'b' else 43, 53), (28 if side == 'b' else 44, 56), (22 if side == 'b' else 38, 56)], lk['skin'])
    # ---- the face: night, two stars for eyes, a little crescent smile
    h = P['head']
    for (x, y) in [(37, 13), (38, 13), (39, 13), (40, 13), (34, 13), (35, 13), (38, 14), (39, 14), (38, 15), (39, 15), (40, 14), (37, 14), (34, 14), (35, 14), (34, 15)]: put(h, [(x, y)], lk['skin'][2])
    star4(h, 38, 14, 0xffffff, 0x9ad8ff, 1); setb(h, 34, 14, 0xffffff); setb(h, 35, 14, 0x9ad8ff)
    put(h, [(37, 18), (38, 18), (39, 17)], 0xc8d8ff)
    stars(h, 3, 12, cols=(0xffffff,))
    # ---- nebula hair: pink into violet into teal, full of stars
    for n in ('hair', 'mane'):
        a = P[n]; m = a[..., 3] > 0; ys, xs = np.nonzero(m)
        if not len(ys): continue
        lum = a[m][:, :3].astype(float).mean(-1) / 255
        q = (ys - ys.min()) / max(1, ys.max() - ys.min())
        c1, c2, c3 = np.array([0xff, 0x8a, 0xe8]), np.array([0x8a, 0x4a, 0xe8]), np.array([0x3a, 0xd8, 0xe0])
        col = np.where(q[:, None] < 0.5, c1 * (1 - q[:, None] * 2) + c2 * q[:, None] * 2, c2 * (1 - (q[:, None] - 0.5) * 2) + c3 * (q[:, None] - 0.5) * 2)
        col = col * (0.35 + 0.85 * lum[:, None]); col = (col // 24) * 24 + 12; edge = lum < 0.15                # (posterised: a few bands)
        col[edge] = [0x10, 0x06, 0x2e]
        a[ys, xs, :3] = col.clip(0, 255).astype(np.uint8)
        stars(a, 8 if n == 'mane' else 5, 21 + len(n), cols=(0xffffff, 0xfff0c0), dark_only=False)
    # ---- the halo: a crescent moon behind her head, an orbit round it with three planets, little stars
    a = big(); cx, cy = 33 + K, 9 + K
    for y in range(cy - 13, cy + 14):
        for x in range(cx - 13, cx + 14):
            d1 = math.hypot(x - cx, y - cy); d2 = math.hypot(x - (cx + 5), y - (cy - 3))
            if d1 <= 11.5 and d2 > 9.5:
                c = lk['halo'][1] if d1 < 10.5 and d2 > 10.5 else lk['halo'][3]
                if d1 < 9 and d2 > 12: c = lk['halo'][0]
                setb(a, x, y, c)
    for i in range(140):
        t = 2 * math.pi * i / 140; x0, y0 = math.cos(t) * 21, math.sin(t) * 6; rot = -0.25
        if i % 3: setb(a, cx + x0 * math.cos(rot) - y0 * math.sin(rot), cy + 2 + x0 * math.sin(rot) + y0 * math.cos(rot), 0x8a9ae8, 190)
    def planet(t, rad, cols, ring=False):
        x0, y0 = math.cos(t) * 21, math.sin(t) * 6; rot = -0.25; px, py = cx + x0 * math.cos(rot) - y0 * math.sin(rot), cy + 2 + x0 * math.sin(rot) + y0 * math.cos(rot)
        for yy in range(-rad, rad + 1):
            for xx in range(-rad, rad + 1):
                if xx * xx + yy * yy <= rad * rad + 0.5: setb(a, px + xx, py + yy, cols[0] if xx + yy < 0 else cols[1])
        if ring:
            for xx in range(-rad - 3, rad + 4): setb(a, px + xx, py + xx * 0.2, 0xffe8b0)
    planet(0.3, 2, (0xffd8a0, 0xc88a40), ring=True); planet(2.4, 1, (0xff8a6a, 0xa83a2a)); planet(4.3, 1, (0x9ad8ff, 0x3a6ad8))
    for (dx, dy) in [(-16, -8), (14, -12), (-6, -17), (18, 8)]: star4(a, cx + dx, cy + dy, 0xffffff, 0x9ad8ff, 1)
    P['halo'] = a
    # ---- the zodiac wheel behind her: two thin rings of faint light, twelve marks round it, dotted
    a = big(); cx, cy = 33 + K, 30 + K
    for i in range(220):
        t = 2 * math.pi * i / 220
        setb(a, cx + math.cos(t) * 27, cy + math.sin(t) * 27, 0x8a7aff, 150)
        if i % 2: setb(a, cx + math.cos(t) * 23, cy + math.sin(t) * 23, 0x6a8aff, 120)
    for j in range(12):
        t = 2 * math.pi * j / 12; gx, gy = cx + math.cos(t) * 25 - 1, cy + math.sin(t) * 25 - 1
        for (dx, dy) in GLYPH3[j % len(GLYPH3)]: setb(a, gx + dx, gy + dy, 0xd8e4ff, 210)
        setb(a, cx + math.cos(t + 0.26) * 29, cy + math.sin(t + 0.26) * 29, 0xffffff, 230)
    P['wings'] = a
    # ---- the sword of starlight: a thin ray, sparks along it, a star at its point, a crescent for a guard
    a = big(); fx, fy = 44 + K, 26 + K; ang = math.radians(-26); ux, uy = math.cos(ang), math.sin(ang); nx, ny = -uy, ux; B = lk['blade']
    for i in range(-4, 0): setb(a, fx + ux * i, fy + uy * i, 0x4a5ad8)
    for d in (-3, -2, 2, 3): setb(a, fx + ux * (2 + abs(d) * 0.4) + nx * d, fy + uy * (2 + abs(d) * 0.4) + ny * d, lk['halo'][1])
    for i in np.arange(3, 34, 0.5):
        x, y = fx + ux * i, fy + uy * i; setb(a, x, y, B[0] if i % 4 < 2 else B[1]); setb(a, x + nx, y + ny, B[3], 160)
        if int(i * 2) % 7 == 0: setb(a, x - nx * 2, y - ny * 2, 0xffffff, 200)
    star4(a, int(round(fx + ux * 35)), int(round(fy + uy * 35)), 0xffffff, B[2], 2)
    P['mic'] = a


def spear(lk):
    """Her spear (the spear form) on its padded layer, in the front fist pointing ahead and a little up like the blade: a
    dark shaft wound with her trim, 14 px behind the fist and 30 ahead, a crescent guard, a ribbon, then a long leaf-shaped
    head of her blade's light tapering to a one-pixel point (each look's own blade colours: NEW GAME+'s a laser head,
    BAD ENDING's cracked, SERAPH's burning, ASTRAL's starlight)."""
    fx, fy = 44 + KPAD, 26 + KPAD; k = big(); B = lk['blade']
    ang = math.radians(-26); ux, uy = math.cos(ang), math.sin(ang); nx, ny = -uy, ux
    at = lambda i, d=0: (fx + ux * i + nx * d, fy + uy * i + ny * d)
    shaft, dark = lk['suit'][2], lk['suit'][4]
    for i in np.arange(-14, 30, 0.5):                                                                  # the shaft
        x, y = at(i); setb(k, x, y, shaft); setb(k, x + nx, y + ny, dark)
        if int(i) % 6 == 0: setb(k, x, y, lk['trim']); setb(k, x + nx, y + ny, lk['trim'])               # (wound with trim)
    x, y = at(-15); setb(k, x, y, lk['trim']); setb(k, x + nx, y + ny, B[1])                         # the butt cap
    for d in (-4, -3, -2, 2, 3, 4):                                                                    # the crescent guard, curving back
        x, y = at(29 - abs(d) * 0.6, d); setb(k, x, y, lk['trim'])
    x, y = at(29); setb(k, x, y, lk['brooch'][1])                                                      # the eye in it
    rib = 0xe83a5a if lk.get('true') else lk['glow']
    for j, (a, d) in enumerate([(27, 2), (26, 3), (25, 4), (25, 5), (24, 6)]): x, y = at(a, d); setb(k, x, y, rib)   # a ribbon off the neck
    L0, L1 = 30, 43
    for i in np.arange(L0, L1, 0.5):                                                                   # the head: a leaf of light
        q = (i - L0) / (L1 - L0); w = 2.6 * math.sin(math.pi * min(1, q * 1.25)) ** 0.8 * (1 - q * 0.35)
        for d in np.arange(-w, w + 0.01, 0.5):
            x, y = at(i, d); c = B[0] if abs(d) < 0.6 else (B[1] if abs(d) < w - 0.8 else B[3])
            if lk.get('ng'): c = B[0] if abs(d) < 0.6 else (B[3] if abs(d) < w - 0.8 else B[2])
            setb(k, x, y, c)
        if lk.get('bad') and int(i * 2) in (66, 75): x, y = at(i); setb(k, x, y, 0x0a0204)
        if lk.get('seraph') and int(i * 2) % 5 == 0: x, y = at(i, w + 1.5); setb(k, x, y - 1, B[3], 200)
        if lk.get('astral') and int(i * 2) % 6 == 0: x, y = at(i, -w - 1.5); setb(k, x, y, 0xffffff, 220)
    x, y = at(L1); setb(k, x, y, 0xffffff)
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

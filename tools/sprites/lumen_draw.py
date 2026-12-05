"""LUMEN - the star's last light. Her drawing, part by part on NU's joints (nu_draw.ORDER / RIG), animated by
trio_moves.py with the puppet rig.

An original design: a slight figure in a deep-indigo hood whose point streams back like a comet's tail, a face that
is a cracked violet crystal with one star for an eye (no mouth), three gold shard-points floating over her hood like a
broken crown, a short night-sky robe with tiny stars and a gold star-buckled belt, the HEART SHARD glowing in her
chest, sleeves that flare at the cuff over hands made of pale light, dark tights and pointed gold-tipped boots, and a
silver staff topped with a gold crescent cradling a star (in NU's `mic` slot).

Every part is a 64x64 layer facing right, feet on row 58, shaded with nu_draw.shade5 (5-tone ramps: highlight, light,
base, shadow, outline). draw_parts() returns {name: RGBA array}.
"""
import math
import numpy as np
from PIL import Image, ImageDraw
from nu_draw import blank, shade5, put, limb, hx, ORDER, RIG, composite   # noqa: F401  (ORDER / RIG / composite: the rig uses them)

VARIANT = 'default'
# 5-tone ramps: highlight, light, base, shadow, outline
NIGHT = (0x6a5ac8, 0x4a3c9e, 0x2e2470, 0x1e174e, 0x0c0822)       # the robe and hood
CRYST = (0xffffff, 0xf0d8ff, 0xc89af8, 0x8a5ae0, 0x2b1569)       # her crystal face
LIGHT = (0xffffff, 0xf8f0ff, 0xe4d4ff, 0xb49ae8, 0x3a2a6a)       # her hands of light
TIGHT = (0x4a3e78, 0x34295c, 0x241c44, 0x16102e, 0x0a0618)       # tights
GOLD = (0xfff4b0, 0xf8d460, 0xd8a030, 0x9a6810, 0x3a2408)
SILVER = (0xffffff, 0xe0e6f4, 0xb0bad0, 0x707a94, 0x22283a)
STAR_W, STAR_V, SHARD = 0xffffff, 0xd6a0ff, 0xa862ff

# costumes: palette swaps of the five ramps (name -> ramps); the game's skins.js lists the same names
VARIANTS = {
    # PHOENIX (MIRACLE, shop): the firebird reborn - every part redrawn by `phoenix()` (its own PX_* ramps); these ramps
    # only colour what it doesn't redraw; the game adds the wings of fire
    'phoenix': {'NIGHT': (0xffd060, 0xff8a2a, 0xe0401a, 0x9a1a12, 0x2a0604), 'CRYST': (0xffffff, 0xfff6c8, 0xffd86a, 0xf0a030, 0x5a2408),
                'LIGHT': (0xffffff, 0xfff8d8, 0xffe08a, 0xffa040, 0x5a2008), 'TIGHT': (0x6a2a1a, 0x4a1a12, 0x30100c, 0x1e0808, 0x0c0202),
                'GOLD': (0xffffff, 0xfff0a0, 0xffc83a, 0xd8801a, 0x4a1a04), 'SILVER': (0xfff0c0, 0xffd070, 0xe09030, 0xa0501a, 0x3a1404)},
    'default': {},
    'dawn': {'NIGHT': (0xffd0a0, 0xf8a070, 0xe0704a, 0xa8443a, 0x401418), 'CRYST': (0xffffff, 0xfff0c8, 0xffd070, 0xe09030, 0x5a2808),
             'TIGHT': (0x8a4a5a, 0x6a3448, 0x4a2434, 0x2e1420, 0x140810)},
    'void': {'NIGHT': (0x3a3a48, 0x26262f, 0x16161c, 0x0c0c10, 0x000000), 'CRYST': (0xffffff, 0xffd0e0, 0xff6a8a, 0xc0244a, 0x3a0010),
             'GOLD': (0xffffff, 0xd8d8e8, 0xa0a0b8, 0x60607a, 0x1a1a28)},
    # AURORA VEIL: the northern lights for a robe, a rose-pink crystal
    'aurora': {'NIGHT': (0x8af0d0, 0x3ac8a0, 0x1e8a72, 0x105244, 0x041a16), 'CRYST': (0xffffff, 0xffd8f0, 0xff9ad0, 0xd85aa0, 0x4a1030),
               'TIGHT': (0x2a5a54, 0x1e443e, 0x14302c, 0x0a1e1a, 0x040c0a)},
    # TOTAL ECLIPSE: a robe of the black disk, a crystal burning like the corona
    'eclipse': {'NIGHT': (0x3a3644, 0x24202e, 0x16131e, 0x0c0a12, 0x000000), 'CRYST': (0xffffff, 0xfff0b0, 0xffd040, 0xd89010, 0x4a2804),
                'GOLD': (0xffffff, 0xfff8d8, 0xffe8a0, 0xd8b060, 0x4a3410), 'LIGHT': (0xffffff, 0xfff8e0, 0xffe8b0, 0xe8c070, 0x4a3410)},
    # FROSTSTAR: frost-white and ice, silver for gold
    'frost': {'NIGHT': (0xffffff, 0xd8f0ff, 0xa8d8f8, 0x6a9ac8, 0x1a2a48), 'CRYST': (0xffffff, 0xeefaff, 0xbfe8ff, 0x7ab8e8, 0x1a3a6a),
              'GOLD': (0xffffff, 0xe0e6f4, 0xb0bad0, 0x707a94, 0x22283a), 'TIGHT': (0x6a8ab0, 0x4a6a90, 0x34506e, 0x22344a, 0x0e1622)},
    # NEBULA: a magenta cloud of a robe and a cyan crystal
    'nebula': {'NIGHT': (0xff8ad8, 0xd84ab0, 0x9a2a8a, 0x5a1460, 0x200828), 'CRYST': (0xffffff, 0xd0ffff, 0x6af0ff, 0x2ab0d8, 0x0a3a5a),
               'TIGHT': (0x4a2a6a, 0x341c50, 0x241238, 0x160a22, 0x08040e)},
    # LAST EMBER: the dying red of an old star, an orange crystal
    'cinder': {'NIGHT': (0xc84a3a, 0x9a2a22, 0x6a1414, 0x400a0c, 0x160204), 'CRYST': (0xffffff, 0xffe0b0, 0xffa040, 0xe0601a, 0x4a1404),
               'TIGHT': (0x4a2a24, 0x341c18, 0x241210, 0x160a08, 0x080404)},
}

def R(name):
    """A ramp, swapped for the current costume's if it has one."""
    return VARIANTS.get(VARIANT, {}).get(name, globals()[name])

def over(a, b):
    """Lays layer b's pixels onto a."""
    m = b[..., 3] > 0; a[m] = b[m]; return a

def setp(a, pts, c):
    """Sets pixels whether or not the layer has anything there (put() only paints over existing pixels)."""
    for (x, y) in pts:
        if 0 <= y < 64 and 0 <= x < 64: a[y, x] = hx(c)

def star(a, x, y, c=STAR_W, arm=1):
    """A little four-point star of pixels."""
    setp(a, [(x, y)], c)
    for d in range(1, arm + 1): setp(a, [(x + d, y), (x - d, y), (x, y + d), (x, y - d)], c)

# PHOENIX's own ramps (highlight, light, base, shadow, outline)
PX_FIRE = (0xfff8d0, 0xffd04a, 0xff8a22, 0xd8401a, 0x4a0a04)      # flame feathers
PX_EMBER = (0xff9a5a, 0xe8481e, 0xb02414, 0x6e0e0a, 0x240202)     # deep red plumage
PX_GOLD = (0xffffff, 0xfff0a0, 0xf2be3a, 0xb47a14, 0x3a1c04)      # gilt mask, greaves, talons
PX_MASK = (0xffffff, 0xfff8e8, 0xf4e4c0, 0xd0a878, 0x3a1406)       # the ivory firebird mask
PX_HOT = (0xffffff, 0xfffbe8, 0xfff0b0, 0xffc860, 0x7a2a06)       # white-hot core

def px_shape(fn, ramp):
    """A PHOENIX part drawn with PIL (fn(d) fills in ramp[2]) and shaded with shade5."""
    im = blank(); fn(ImageDraw.Draw(im)); return shade5(im, ramp)

def px_feather(a, root, tip, w, ramp=PX_FIRE, bow=2.0, eye=True, core=True):
    """One long feather laid onto layer a, from root to tip: a tapered, bowed blade shaded with its own outline, a light
    shaft down its middle, a hot spot near the tip (its 'eye'). w = half-width at the root."""
    (x0, y0), (x1, y1) = root, tip
    L = max(1.0, math.hypot(x1 - x0, y1 - y0)); nx, ny = -(y1 - y0) / L, (x1 - x0) / L
    mid, left, right = [], [], []
    for i in range(13):
        u = i / 12; bw = math.sin(u * math.pi) * bow
        cx, cy = x0 + (x1 - x0) * u + nx * bw, y0 + (y1 - y0) * u + ny * bw
        ww = w * (1 - u) ** 0.7 * (0.75 + 0.25 * math.sin(min(1, u * 3) * math.pi / 2))
        mid.append((cx, cy)); left.append((cx + nx * ww, cy + ny * ww)); right.append((cx - nx * ww, cy - ny * ww))
    im = blank(); ImageDraw.Draw(im).polygon(left + right[::-1], fill=hx(ramp[2])); f = shade5(im, ramp)
    if core:
        for (cx, cy) in mid[1:9]: put(f, [(round(cx), round(cy))], ramp[1])
    if eye:
        ex, ey = mid[9]; put(f, [(round(ex), round(ey))], 0xffffff)
    return over(a, f)

def phoenix(P):
    """PHOENIX - a whole new LUMEN: a gilt firebird mask with a hooked beak and a white-hot eye, a cowl of red plumage
    and a crest of five burning plumes; a feathered breast scaled like a bird's with a flame for a heart, a skirt of
    flight feathers and a long fan of tail plumes sweeping back from her hips; wing-sleeves with flight feathers hanging
    from both forearms; red plumed thighs, gold greaves and talons for feet; hands of fire; and her staff a gold sun
    ring wreathed in flame."""
    # ---------------- head: the firebird mask - ivory, crimson flame markings, a hooked gold beak, a white-hot eye
    a = px_shape(lambda d: d.polygon([(31, 10), (35, 8), (39, 9), (41, 12), (41, 17), (38, 20), (34, 21), (31, 18)], fill=hx(PX_MASK[2])), PX_MASK)
    over(a, px_shape(lambda d: d.polygon([(40, 12), (44, 13), (47, 15), (47, 17), (45, 16), (40, 17)], fill=hx(PX_GOLD[2])), PX_GOLD))   # the beak
    setp(a, [(41, 15), (42, 15), (43, 15), (44, 15)], PX_GOLD[3]); setp(a, [(42, 13), (43, 13)], PX_GOLD[0])
    for (x, y) in [(36, 12), (37, 12), (38, 12), (37, 13), (38, 13)]: setp(a, [(x, y)], PX_EMBER[1])                 # the eye's crimson flame mark...
    for (x, y) in [(35, 11), (34, 10), (35, 14), (34, 15), (33, 16), (36, 15)]: setp(a, [(x, y)], PX_EMBER[2])       # ...flaring back over the mask
    for (x, y) in [(39, 11), (40, 11), (37, 10), (38, 10)]: setp(a, [(x, y)], PX_EMBER[3])                           # the brow
    setp(a, [(37, 12), (38, 12)], 0xffffff); setp(a, [(39, 12)], PX_FIRE[1])                                          # the white-hot eye
    for (x, y) in [(35, 18), (36, 19), (37, 18), (38, 19)]: setp(a, [(x, y)], PX_FIRE[2])                            # flame tracery on the jaw
    P['head'] = a
    # ---------------- hair: the cowl of plumage round the back of her head, the crest of five burning plumes
    a = blank_arr()
    for (r, t, w) in [((31, 12), (22, 18), 2.2), ((31, 15), (24, 21), 2.0), ((32, 9), (25, 13), 2.0)]:                 # the cowl
        px_feather(a, r, t, w, PX_EMBER, bow=1.2, eye=False)
    for (r, t, w, b, rp) in [((31, 12), (11, 15), 2.0, 1.5, PX_EMBER), ((31, 10), (10, 6), 2.4, 2.0, PX_FIRE), ((32, 9), (16, 0), 2.6, 3.0, PX_EMBER),
                             ((33, 8), (25, 0), 2.2, 2.0, PX_FIRE), ((34, 8), (33, 0), 1.6, 1.0, PX_FIRE)]:
        px_feather(a, r, t, w, rp, bow=b)
    P['hair'] = a
    # ---------------- torso: the feathered breast, the flame heart, a skirt of flight feathers, the tail fan
    def body(d):
        d.polygon([(29, 21), (37, 21), (40, 25), (39, 32), (40, 38), (26, 38), (27, 32), (26, 25)], fill=hx(PX_EMBER[2]))
    a = blank_arr()
    for (t, w) in [((10, 52), 2.6), ((8, 46), 2.4), ((14, 56), 2.4), ((12, 40), 2.0), ((19, 57), 2.0)]:               # the tail fan, behind
        px_feather(a, (28, 38), t, w, PX_FIRE if t[1] in (46, 56) else PX_EMBER, bow=2.5)
    for x in (27, 30, 33, 36, 39):                                                                                    # the skirt: flight feathers hanging down
        px_feather(a, (x, 37), (x + (x - 33) // 3 + 1, 47 + (x % 2)), 1.8, PX_FIRE if x % 2 else PX_EMBER, bow=0.6, eye=x % 2 == 1)
    over(a, px_shape(body, PX_EMBER))
    for y in range(24, 35, 4):                                                                                        # breast feathers: rows of chevrons
        for x in range(28 + (y // 4) % 2 * 2, 39, 4):
            put(a, [(x - 1, y), (x + 1, y)], PX_EMBER[3]); put(a, [(x, y + 1)], PX_EMBER[3]); put(a, [(x, y - 1)], PX_EMBER[1])
    for (x, y, c) in [(33, 24, PX_HOT[3]), (32, 25, PX_HOT[2]), (33, 25, PX_HOT[1]), (34, 26, PX_HOT[3]), (32, 26, PX_HOT[1]), (33, 26, 0xffffff),
                      (31, 27, PX_FIRE[1]), (32, 27, PX_HOT[2]), (33, 27, 0xffffff), (34, 27, PX_HOT[2]), (32, 28, PX_FIRE[1]), (33, 28, PX_HOT[3]), (34, 28, PX_FIRE[2])]:
        put(a, [(x, y)], c)                                                                                           # the flame heart
    put(a, [(x, 37) for x in range(26, 40)], PX_GOLD[2]); put(a, [(x, 36) for x in range(27, 40)], PX_GOLD[1])         # the gold girdle
    put(a, [(33, 36), (33, 37)], 0xffffff)
    put(a, [(x, 21) for x in range(29, 37)], PX_GOLD[1]); put(a, [(30, 22), (35, 22)], PX_GOLD[2])                     # gold collar
    P['torso'] = a
    # ---------------- arms: wing-sleeves, flight feathers hanging back from each forearm, hands of fire
    P['bupper'] = px_shape(lambda d: limb(d, (27, 24), (25, 31), 5, hx(PX_EMBER[2])), tuple(tone(c, -0.2) for c in PX_EMBER))
    a = blank_arr()
    for (r, t) in [((26, 32), (18, 42)), ((25, 34), (20, 45)), ((26, 35), (23, 46))]:
        px_feather(a, r, t, 1.7, PX_FIRE, bow=1.0, eye=False)
    over(a, px_shape(lambda d: limb(d, (25, 31), (26, 36), 5, hx(PX_EMBER[2])), tuple(tone(c, -0.2) for c in PX_EMBER)))
    put(a, [(x, 36) for x in range(23, 29)], PX_GOLD[2])
    over(a, px_shape(lambda d: d.ellipse([24, 36, 28, 40], fill=hx(PX_FIRE[2])), PX_FIRE)); setp(a, [(25, 37)], 0xffffff)
    P['bfore'] = a
    P['fupper'] = px_shape(lambda d: limb(d, (38, 24), (42, 31), 5, hx(PX_EMBER[2])), PX_EMBER)
    a = blank_arr()
    for (r, t) in [((42, 31), (34, 38)), ((43, 29), (36, 40)), ((44, 28), (39, 41))]:
        px_feather(a, r, t, 1.6, PX_FIRE, bow=-1.0, eye=False)
    over(a, px_shape(lambda d: limb(d, (42, 31), (44, 28), 5, hx(PX_EMBER[2])), PX_EMBER))
    put(a, [(41, 27), (42, 27), (43, 27), (44, 27), (45, 27)], PX_GOLD[1])
    P['ffore'] = a
    a = px_shape(lambda d: d.ellipse([42, 23, 46, 28], fill=hx(PX_FIRE[2])), PX_FIRE); setp(a, [(43, 24), (44, 24)], 0xffffff); P['ffist'] = a
    # ---------------- legs: red plumed thighs, gold greaves, talons
    for side, hip, knee, ank in (('b', (28, 40), (25, 48), (24, 54)), ('f', (37, 40), (40, 48), (40, 54))):
        R = PX_EMBER if side == 'f' else tuple(tone(c, -0.2) for c in PX_EMBER)
        a = px_shape(lambda d: limb(d, hip, knee, 5, hx(R[2])), R)
        for k in range(3):
            u = (k + 0.5) / 3; x, y = round(hip[0] + (knee[0] - hip[0]) * u), round(hip[1] + (knee[1] - hip[1]) * u)
            put(a, [(x - 1, y), (x + 1, y)], R[3]); put(a, [(x, y + 1)], PX_FIRE[2])
        P[side + 'thigh'] = a
        G = PX_GOLD if side == 'f' else tuple(tone(c, -0.2) for c in PX_GOLD)
        a = px_shape(lambda d: limb(d, knee, ank, 4, hx(G[2])), G)
        put(a, [(knee[0] - 1, knee[1] + 1), (knee[0], knee[1] + 1), (knee[0] + 1, knee[1] + 1)], G[0]); P[side + 'shin'] = a
        x0 = ank[0] - 3
        def foot(d):
            d.polygon([(x0, 53), (x0 + 5, 53), (x0 + 6, 56), (x0 + 6, 58), (x0 + 1, 58)], fill=hx(G[2]))
            for (tx, ty) in ((x0 + 9, 58), (x0 + 11, 57), (x0 + 8, 55)):                                          # three talons forward
                d.line([(x0 + 5, 56), (tx, ty)], fill=hx(G[2]), width=2)
            d.line([(x0 + 1, 56), (x0 - 2, 58)], fill=hx(G[2]), width=1)                                              # a spur behind
        a = px_shape(foot, G)
        setp(a, [(x0 + 10, 58), (x0 + 12, 57), (x0 + 9, 55), (x0 - 3, 58)], 0xfff8e0)
        P[side + 'shoe'] = a
    # ---------------- staff: a gold sun ring wreathed in flame on a gilt shaft
    a = px_shape(lambda d: d.line([(46, 12), (43, 42)], fill=hx(PX_GOLD[2]), width=2), PX_GOLD)
    for k in range(10):                                                                                               # flame tongues licking off the ring
        t = k / 10 * math.pi * 2 - math.pi / 2; L = 5.5 + (2.5 if k % 2 == 0 else 1)
        px_feather(a, (47 + math.cos(t) * 4, 6 + math.sin(t) * 4), (47 + math.cos(t) * (4 + L), 6 + math.sin(t) * (4 + L)), 1.2, PX_FIRE, bow=0.8, eye=False, core=False)
    for y in range(64):
        for x in range(64):
            d = math.hypot(x - 47, y - 6)
            if 3.0 <= d < 4.6: setp(a, [(x, y)], PX_GOLD[1] if y < 6 else PX_GOLD[2])
            elif d < 3.0: setp(a, [(x, y)], 0xffffff if d < 1.5 else PX_HOT[2])
    put(a, [(43, 41), (43, 42)], PX_GOLD[0]); setp(a, [(45, 18), (46, 18), (44, 30), (45, 30)], PX_EMBER[2])
    P['mic'] = a

def tone(c, k):
    """Colour c lightened (k > 0) or darkened (k < 0)."""
    r, g, b = (c >> 16) & 255, (c >> 8) & 255, c & 255
    if k >= 0: r, g, b = r + (255 - r) * k, g + (255 - g) * k, b + (255 - b) * k
    else: r, g, b = r * (1 + k), g * (1 + k), b * (1 + k)
    return (int(r) << 16) | (int(g) << 8) | int(b)

def draw_parts():
    """LUMEN, part by part (see the top of the file)."""
    NI, CR, LI, TI, GO, SI = (R(n) for n in ('NIGHT', 'CRYST', 'LIGHT', 'TIGHT', 'GOLD', 'SILVER'))
    P = {}
    # ---------------- legs: slim dark tights, pointed boots with gold toes and cuffs
    for side, hip, knee, ank in (('b', (28, 40), (25, 48), (24, 54)), ('f', (37, 40), (40, 48), (40, 54))):
        im = blank(); d = ImageDraw.Draw(im); limb(d, hip, knee, 4, hx(TI[2])); P[side + 'thigh'] = shade5(im, TI)
        im = blank(); d = ImageDraw.Draw(im); limb(d, knee, ank, 4, hx(TI[2])); P[side + 'shin'] = shade5(im, TI)
        im = blank(); d = ImageDraw.Draw(im); x0 = ank[0] - 3
        d.polygon([(x0, 53), (x0 + 5, 53), (x0 + 6, 55), (x0 + 10, 57), (x0 + 10, 58), (x0, 58)], fill=hx(NI[2]))
        a = shade5(im, NI)
        put(a, [(x0 + 8, 57), (x0 + 9, 57), (x0 + 10, 57), (x0 + 10, 58)], GO[1]); put(a, [(x0 + 9, 58)], GO[2])    # gold toe
        put(a, [(x, 53) for x in range(x0, x0 + 5)], GO[2]); put(a, [(x0 + 1, 53)], GO[0])                        # gold cuff
        put(a, [(x, 58) for x in range(x0, x0 + 8)], NI[4])
        P[side + 'shoe'] = a
    # ---------------- back arm: a flared sleeve, a hand of light
    im = blank(); d = ImageDraw.Draw(im); limb(d, (27, 24), (25, 31), 4, hx(NI[2])); P['bupper'] = shade5(im, NI)
    im = blank(); d = ImageDraw.Draw(im); limb(d, (25, 31), (26, 35), 4, hx(NI[2]))
    d.polygon([(23, 34), (29, 34), (30, 37), (22, 37)], fill=hx(NI[2])); a = shade5(im, NI)       # the flared cuff
    put(a, [(x, 37) for x in range(22, 31)], GO[2])
    h = blank(); dh = ImageDraw.Draw(h); dh.ellipse([24, 37, 28, 41], fill=hx(LI[2])); over(a, shade5(h, LI))
    P['bfore'] = a
    # ---------------- torso: the night-sky robe, gold belt with a star buckle, the HEART SHARD; a short flared hem
    im = blank(); d = ImageDraw.Draw(im)
    d.polygon([(29, 21), (37, 21), (39, 24), (38, 32), (39, 38), (41, 46), (36, 47), (33, 45), (30, 47), (25, 46), (27, 38), (28, 31), (27, 24)], fill=hx(NI[2]))
    a = shade5(im, NI)
    for (x, y) in [(30, 26), (36, 29), (29, 34), (37, 41), (31, 43), (27, 44), (34, 37)]: put(a, [(x, y)], STAR_W if (x + y) % 3 else STAR_V)   # tiny stars
    put(a, [(x, 38) for x in range(27, 40)], GO[2]); put(a, [(x, 39) for x in range(27, 40)], GO[3])                                # the belt
    star(a, 33, 38, GO[0]); put(a, [(33, 38)], STAR_W)
    put(a, [(x, 46) for x in range(25, 41)] + [(41, 45)], GO[2])                                                                    # gold hem
    put(a, [(32, 21), (33, 21), (34, 21)], NI[1])
    # the heart shard: a glowing violet diamond with a white core
    for (x, y, c) in [(33, 25, CR[2]), (32, 26, CR[2]), (34, 26, CR[2]), (33, 26, STAR_W), (32, 27, CR[3]), (33, 27, CR[1]), (34, 27, CR[2]), (33, 28, CR[3])]: put(a, [(x, y)], c)
    P['torso'] = a
    # ---------------- head: a cracked violet crystal face with one star for an eye
    im = blank(); d = ImageDraw.Draw(im)
    d.polygon([(32, 10), (37, 9), (40, 12), (40, 16), (38, 19), (34, 20), (31, 18), (31, 12)], fill=hx(CR[2]))
    a = shade5(im, CR)
    put(a, [(33, 11), (34, 12), (35, 14), (35, 15), (36, 17)], CR[3]); put(a, [(39, 13), (38, 14)], CR[3])   # facet lines / cracks
    star(a, 37, 14, STAR_W, 1); put(a, [(38, 13), (36, 15), (38, 15), (36, 13)], CR[1])               # the star eye
    put(a, [(32, 11), (33, 10)], CR[0])
    P['head'] = a
    # ---------------- hair = the HOOD: deep indigo round her face, its point streaming back like a comet; the crown of shards
    im = blank(); d = ImageDraw.Draw(im)
    d.polygon([(30, 18), (29, 12), (31, 8), (36, 6), (41, 8), (42, 11), (39, 10), (35, 9), (32, 11), (32, 18)], fill=hx(NI[2]))   # round the face
    d.polygon([(30, 9), (24, 7), (16, 8), (10, 11), (18, 11), (25, 12), (29, 14)], fill=hx(NI[2]))                               # the comet tail
    a = shade5(im, NI)
    for (x, y) in [(14, 10), (19, 9), (23, 10), (27, 9), (36, 7)]: put(a, [(x, y)], STAR_W)
    put(a, [(x, 11) for x in range(11, 17)], STAR_V)
    put(a, [(32, y) for y in range(11, 18)] + [(33, 10), (34, 9), (35, 9), (36, 8), (37, 8), (38, 9), (39, 9), (40, 10)], GO[2])   # gold trim round the face
    for (cx, cy, c) in [(31, 4, GO[1]), (36, 2, STAR_W), (41, 4, GO[1])]:                                                        # three floating shard points
        setp(a, [(cx, cy - 2), (cx - 1, cy - 1), (cx, cy - 1), (cx + 1, cy - 1), (cx - 1, cy), (cx + 1, cy), (cx, cy + 1)], GO[3]); setp(a, [(cx, cy)], c); setp(a, [(cx, cy - 1)], STAR_W)
    P['hair'] = a
    # ---------------- front arm: sleeve, flared cuff, hand of light; the staff (mic slot) and the fist round it
    im = blank(); d = ImageDraw.Draw(im); limb(d, (38, 24), (42, 31), 4, hx(NI[2])); P['fupper'] = shade5(im, NI)
    im = blank(); d = ImageDraw.Draw(im); limb(d, (42, 31), (44, 28), 4, hx(NI[2]))
    d.polygon([(41, 27), (47, 27), (47, 30), (42, 31)], fill=hx(NI[2])); a = shade5(im, NI)
    put(a, [(41, 27), (42, 27), (43, 27), (44, 27), (45, 27), (46, 27)], GO[2])
    P['ffore'] = a
    im = blank(); d = ImageDraw.Draw(im)
    d.line([(46, 9), (43, 42)], fill=hx(SI[2]), width=2)
    a = shade5(im, SI)
    cres = blank(); dc = ImageDraw.Draw(cres)                                                                                        # the crescent cradling a star
    dc.ellipse([42, 1, 52, 11], fill=hx(GO[2])); dc.ellipse([44, -1, 54, 8], fill=(0, 0, 0, 0))
    over(a, shade5(cres, GO))
    star(a, 47, 4, STAR_W, 2); put(a, [(47, 4)], STAR_W)
    put(a, [(43, 41), (43, 42)], GO[2]); put(a, [(45, 20), (45, 21)], GO[2])
    P['mic'] = a
    im = blank(); d = ImageDraw.Draw(im); d.ellipse([42, 23, 46, 28], fill=hx(LI[2])); a = shade5(im, LI); put(a, [(43, 24)], LI[0]); P['ffist'] = a
    P['can'] = blank_arr()
    if VARIANT == 'phoenix': phoenix(P)
    return P

def blank_arr(): return np.zeros((64, 64, 4), np.uint8)

if __name__ == '__main__':
    import sys
    c = composite(draw_parts())
    bg = Image.new('RGBA', (64, 64), (60, 70, 110, 255)); bg.alpha_composite(Image.fromarray(c))
    bg.resize((512, 512), Image.NEAREST).save(sys.argv[1] if len(sys.argv) > 1 else 'lumen_preview.png')

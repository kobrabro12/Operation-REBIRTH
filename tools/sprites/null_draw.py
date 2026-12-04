"""NULL - the swordsman with no shadow (Mason's character sheet "Project: Null"). His drawing, part by part on NU's
joints (nu_draw RIG + his own `coat`), animated by trio_moves.py with the puppet rig.

After Mason's sheet: a wild mane of black hair with violet sheen (a spiky crown, a curl standing up, long bangs over
his face - one violet eye glowing through), a pale face, a long black coat with a tall collar, worn open - violet
lining, a long TATTERED back panel that streams behind him (the `coat` part: its own swinging layer behind his body),
a dark waistcoat with a silver cross, a belt with a heavy silver buckle and a chain looping off his hip, baggy black
trousers tucked into strapped boots, black gloves, and a LONG KATANA in a normal grip (the `mic` slot): black wrapped
hilt, a round guard, a dark blade with a glowing violet edge.

Every part is a 64x64 layer facing right, feet on row 58, shaded with nu_draw.shade5 (5-tone ramps: highlight, light,
base, shadow, outline). draw_parts() returns {name: RGBA array}. VARIANTS = his costumes (null_draw LOOKS, below).
"""
import math
import numpy as np
from PIL import Image, ImageDraw
from nu_draw import blank, shade5, limb, hx, ORDER as NU_ORDER, RIG as NU_RIG

VARIANT = 'default'
# NU's parts plus `coat`: the long tattered back of his coat, drawn behind everything, swinging off his shoulders
ORDER = ['coat'] + list(NU_ORDER)
RIG = {**NU_RIG, 'coat': ((31, 23), 'torso')}

# each look (the five costumes are original homages to video-game eras - no real game's characters or logos):
#   cloth = coat / trousers (5 tones), lining = the coat's inside + cuffs, vest, hair (5), skin (5), metal (buckle,
#   chain, cross), blade (5: edge glow first), eye, extras
LOOKS = {
    # NULL: black on black, violet lining, a violet edge on the blade, one violet eye
    'default': dict(cloth=(0x4a3e6e, 0x30284c, 0x1e1832, 0x120e20, 0x06040c), lining=(0xd2b4ff, 0xa478f4, 0x6a3ec8, 0x3e2080, 0x14082c),
                    vest=(0x3a3050, 0x262036, 0x181424, 0x0e0c16, 0x06040c), hair=(0x6a5a9a, 0x3a305c, 0x1c1630, 0x100c1c, 0x040308),
                    skin=(0xfaf2ff, 0xe8dcf4, 0xcab8de, 0x9a84b4, 0x2a1e3a), metal=(0xffffff, 0xd8d4ec, 0x9a94b8), boot=(0x3a3450, 0x24203a, 0x16122a, 0x0c0a18, 0x040308),
                    blade=(0xffffff, 0xd8b8ff, 0xa060ff, 0x2a2440, 0x0a0614), eye=0xc89aff, hilt=0x6a3ec8),
    # DOT MATRIX: the handheld - four greens and nothing else, a chunky outline, the blade a bar of the lightest green
    'dotmatrix': dict(cloth=(0x8bac0f, 0x306230, 0x306230, 0x0f380f, 0x0f380f), lining=(0x9bbc0f, 0x8bac0f, 0x8bac0f, 0x306230, 0x0f380f),
                      vest=(0x8bac0f, 0x306230, 0x0f380f, 0x0f380f, 0x0f380f), hair=(0x306230, 0x0f380f, 0x0f380f, 0x0f380f, 0x0f380f),
                      skin=(0x9bbc0f, 0x9bbc0f, 0x8bac0f, 0x306230, 0x0f380f), metal=(0x9bbc0f, 0x8bac0f, 0x306230), boot=(0x306230, 0x0f380f, 0x0f380f, 0x0f380f, 0x0f380f),
                      blade=(0x9bbc0f, 0x9bbc0f, 0x8bac0f, 0x306230, 0x0f380f), eye=0x9bbc0f, hilt=0x306230, flat=True),
    # NIGHT CARTRIDGE: an 8-bit gothic vampire hunter - crimson coat, gold trim, a leather whip-chain, a silver blade
    'cartridge': dict(cloth=(0xf83800, 0xa81000, 0x881400, 0x503000, 0x000000), lining=(0xfcc0b0, 0xf8b800, 0xac7c00, 0x503000, 0x000000),
                      vest=(0x7c7c7c, 0x503000, 0x503000, 0x000000, 0x000000), hair=(0xc84c0c, 0x881400, 0x503000, 0x503000, 0x000000),
                      skin=(0xfcfcfc, 0xfcd8a8, 0xfcd8a8, 0xc84c0c, 0x000000), metal=(0xfcfcfc, 0xf8b800, 0xac7c00), boot=(0xac7c00, 0x503000, 0x503000, 0x000000, 0x000000),
                      blade=(0xfcfcfc, 0xfcfcfc, 0xbcbcbc, 0x7c7c7c, 0x000000), eye=0xf83800, hilt=0x881400, nes=True),
    # WORLD WARRIOR: a 16-bit arcade fighter of our own - an indigo gi with the sleeves torn off, a long white headband, a crimson belt, bare feet
    'warrior': dict(cloth=(0x8a7ad8, 0x5a4aa8, 0x3a2e7a, 0x22184a, 0x0a061c), lining=(0xffffff, 0xf0eef8, 0xd0cce0, 0x8a86a0, 0x2a2838),
                    vest=(0x8a7ad8, 0x5a4aa8, 0x3a2e7a, 0x22184a, 0x0a061c), hair=(0x4a4458, 0x2a2636, 0x16141e, 0x0c0a12, 0x040306),
                    skin=(0xffe0c0, 0xf0b888, 0xd08858, 0x9a5a34, 0x3a1a0a), metal=(0x4a4a4a, 0x2a2a2a, 0x101010), boot=(0xffe0c0, 0xf0b888, 0xd08858, 0x9a5a34, 0x3a1a0a),
                    blade=(0xffffff, 0xfff0a0, 0xffc83a, 0x6a5a40, 0x1a1408), eye=0xffffff, hilt=0xe82a2a, gi=True),
    # CRYSTAL HERO: a 32-bit RPG hero - silver hair, a midnight-blue coat with a crimson scarf, a big crystal sword
    'crystal': dict(cloth=(0x6a8ad8, 0x3a5aa8, 0x223a78, 0x122248, 0x040a1c), lining=(0xff9a9a, 0xe83a4a, 0xa81a2a, 0x5a0a14, 0x1c0408),
                    vest=(0x5a6a8a, 0x3a4a6a, 0x26304a, 0x161c30, 0x060a14), hair=(0xffffff, 0xe8eef8, 0xc0cce0, 0x8a98b8, 0x2a3048),
                    skin=(0xfff4ec, 0xf8dcc8, 0xe0b8a0, 0xa8806a, 0x3a2418), metal=(0xffffff, 0xd0e8ff, 0x7aa8d8), boot=(0x5a4a3a, 0x3a2e24, 0x241c14, 0x16100a, 0x060402),
                    blade=(0xffffff, 0xd8fcff, 0x7ae8ff, 0x3a8ac8, 0x0a2048), eye=0x7ae8ff, hilt=0xe83a4a, crystal=True),
    # ASHEN: a dark-fantasy wanderer - a hooded, ash-grey cloak over cracked armour, ember eyes, a broken greatsword
    'ashen': dict(cloth=(0x8a8478, 0x6a6458, 0x4a463e, 0x2e2a24, 0x0c0a08), lining=(0xffd08a, 0xff8a2a, 0xc04a14, 0x6a1e08, 0x1c0602),
                  vest=(0x9a968e, 0x6e6a62, 0x4a4842, 0x2c2a26, 0x0c0a08), hair=(0x6a6458, 0x4a463e, 0x2e2a24, 0x1c1a16, 0x060504),
                  skin=(0x8a8478, 0x5a564c, 0x3a3830, 0x22201c, 0x0a0908), metal=(0xc8c0b0, 0x8a8478, 0x5a564c), boot=(0x5a564c, 0x3e3a34, 0x2a2622, 0x1a1816, 0x060504),
                  blade=(0xfff0c8, 0xffb05a, 0xff6a1a, 0x4a4238, 0x100c08), eye=0xff8a2a, hilt=0x5a3a24, hood=True),
    # SLUGGER: a cleanup hitter of our own (no real team): a cream pinstriped jersey with a red 0, a navy cap with a red
    # brim (his spikes sticking out under it), eye black, white pants, red stirrup socks, black cleats, his warm-up
    # jacket tied round his waist (the `coat` slot - it swings), white batting gloves and a wooden bat
    'slugger': dict(cloth=(0x5a6ab8, 0x34428a, 0x1e285e, 0x121a3e, 0x060a1c), lining=(0xff8a8a, 0xe8323a, 0xb01a24, 0x6a0a12, 0x200408),
                    vest=(0xffffff, 0xf2f0ea, 0xdcd8cc, 0xa8a294, 0x2a2840), hair=(0x4a3e6e, 0x30284c, 0x1e1832, 0x120e20, 0x06040c),
                    skin=(0xfaf2ff, 0xe8dcf4, 0xcab8de, 0x9a84b4, 0x2a1e3a), metal=(0xffffff, 0xd8dcec, 0x9a9cb8), boot=(0x5a5a6a, 0x34343e, 0x1c1c24, 0x0e0e14, 0x040406),
                    blade=(0xfff0c8, 0xf0c880, 0xc8904a, 0x8a5a2a, 0x2a1808), eye=0xc89aff, hilt=0x16121e, ball=True),
    # REAPER: the hooded harvester (an original design): a deep black hood with a ragged edge, a bone half-mask over his
    # face (skull on the side you see, his own pale skin and violet eye under the other half), a tattered black robe with
    # a ghost-green lining whose hem hangs in long tatters to the floor, bone gauntlets, a rope belt with a little
    # brass hourglass of green sand, and a SCYTHE in the katana's place - a gnarled black snath, a long crescent blade
    # with a ghost-green edge
    'reaper': dict(cloth=(0x3a3448, 0x24202e, 0x16131e, 0x0c0a12, 0x030206), lining=(0xd8fff0, 0x7affc8, 0x2ad89a, 0x0e7a54, 0x02261a),
                   vest=(0x2a2632, 0x1c1a24, 0x121018, 0x0a080e, 0x030206), hair=(0x3a3448, 0x24202e, 0x16131e, 0x0c0a12, 0x030206),
                   skin=(0xfaf2ff, 0xe8dcf4, 0xcab8de, 0x9a84b4, 0x2a1e3a), metal=(0xffe8a8, 0xd8b060, 0x8a6a2a), boot=(0x2a2632, 0x1c1a24, 0x121018, 0x0a080e, 0x030206),
                   blade=(0xffffff, 0xd8fff0, 0x7affc8, 0x5e6478, 0x10101a), eye=0x7affc8, hilt=0x2a1e14, reap=True,
                   bone=(0xfffcf0, 0xf0e8d4, 0xd4c8aa, 0x9a8a6a, 0x2a2014)),
}
VARIANTS = {k: {} for k in LOOKS}

def L():
    """The current look."""
    return LOOKS.get(VARIANT, LOOKS['default'])

def blank_arr(): return np.zeros((64, 64, 4), np.uint8)

def over(a, b):
    """Lays layer b's pixels onto a."""
    m = b[..., 3] > 0; a[m] = b[m]; return a

def setp(a, pts, c):
    """Sets pixels whether or not the layer has anything there."""
    H, W = a.shape[:2]
    for (x, y) in pts:
        if 0 <= y < H and 0 <= x < W: a[y, x] = hx(c)

def put(a, pts, c):
    """Paints over the layer's existing pixels only."""
    for (x, y) in pts:
        if 0 <= y < 64 and 0 <= x < 64 and a[y, x, 3]: a[y, x] = hx(c)

def line(a, p0, p1, c, only=False):
    """A one-pixel line (only=True: only over existing pixels)."""
    (x0, y0), (x1, y1) = p0, p1; n = max(abs(x1 - x0), abs(y1 - y0), 1)
    pts = [(int(round(x0 + (x1 - x0) * i / n)), int(round(y0 + (y1 - y0) * i / n))) for i in range(n + 1)]
    (put if only else setp)(a, pts, c)

def poly(pts, ramp):
    """A shaded polygon layer in a 5-tone ramp."""
    im = blank(); ImageDraw.Draw(im).polygon(pts, fill=hx(ramp[2])); return shade5(im, ramp)

def flat_fix(a, lk):
    """DOT MATRIX: the handheld only had four shades - snap every pixel to the nearest of them."""
    if not lk.get('flat'): return a
    pal = np.array([[0x0f, 0x38, 0x0f], [0x30, 0x62, 0x30], [0x8b, 0xac, 0x0f], [0x9b, 0xbc, 0x0f]])
    m = a[..., 3] > 0; px = a[m][:, :3].astype(int)
    d = ((px[:, None, :] - pal[None]) ** 2).sum(-1); a[m, :3] = pal[d.argmin(1)]
    return a

def draw_parts():
    """NULL, part by part (see the top of the file)."""
    if L().get('ball'): return slugger_parts(L())
    if L().get('reap'): return reaper_parts(L())
    lk = L(); CL, LI, VE, HA, SK, ME, BO, BL = lk['cloth'], lk['lining'], lk['vest'], lk['hair'], lk['skin'], lk['metal'], lk['boot'], lk['blade']
    P = {}
    # ---------------- the long back of the coat: from his shoulders to his ankles, flaring back, the hem torn into points
    if lk.get('gi'):                                                                                 # WORLD WARRIOR: the headband's long tails instead
        a = blank_arr(); im = blank(); d = ImageDraw.Draw(im)
        d.polygon([(30, 12), (24, 13), (17, 17), (13, 19), (17, 18), (24, 15), (30, 14)], fill=hx(LI[2]))
        d.polygon([(30, 14), (25, 17), (20, 22), (18, 25), (22, 22), (27, 18), (30, 16)], fill=hx(LI[2]))
        over(a, shade5(im, LI)); P['coat'] = a
    else:
        hem = [(36, 56), (33, 52), (31, 57), (28, 51), (25, 55), (23, 49), (19, 53), (19, 46), (15, 49), (17, 40)]
        pts = [(36, 21), (29, 21), (24, 26), (20, 33), (17, 40)] + hem[::-1][1:] + [(36, 56), (37, 40)]
        a = poly(pts, CL)
        line(a, (33, 24), (34, 54), LI[1], only=True); line(a, (34, 25), (35, 53), LI[2], only=True)   # the violet lining showing down the inside
        for (x, y) in [(21, 36), (19, 43), (24, 44), (28, 47)]: put(a, [(x, y), (x + 1, y + 1)], CL[3])   # tears and creases
        if lk.get('hood'):                                                                           # ASHEN: the cloak's hood hangs off his back
            over(a, poly([(30, 16), (24, 18), (22, 24), (25, 28), (31, 26)], CL))
        P['coat'] = flat_fix(a, lk)
    # ---------------- legs: baggy trousers tucked into strapped boots
    for side, hip, knee, ank in (('b', (28, 40), (25, 48), (24, 54)), ('f', (37, 40), (40, 48), (40, 54))):
        im = blank(); d = ImageDraw.Draw(im); limb(d, hip, knee, 6, hx(CL[2])); a = shade5(im, CL)
        line(a, (hip[0] + 1, hip[1] + 2), (knee[0] + 1, knee[1] - 1), CL[3], only=True)            # a fold down the leg
        P[side + 'thigh'] = flat_fix(a, lk)
        if lk.get('gi'):                                                                             # WORLD WARRIOR: gi trousers to the shin, bare feet
            im = blank(); d = ImageDraw.Draw(im); limb(d, knee, (ank[0], ank[1] - 2), 6, hx(CL[2])); a = shade5(im, CL)
            P[side + 'shin'] = a
            im = blank(); d = ImageDraw.Draw(im); x0 = ank[0] - 3
            d.polygon([(x0 + 1, 53), (x0 + 5, 53), (x0 + 6, 56), (x0 + 9, 57), (x0 + 9, 58), (x0, 58)], fill=hx(SK[2])); P[side + 'shoe'] = shade5(im, SK)
            continue
        im = blank(); d = ImageDraw.Draw(im); limb(d, knee, ank, 5, hx(CL[2])); a = shade5(im, CL)
        P[side + 'shin'] = flat_fix(a, lk)
        im = blank(); d = ImageDraw.Draw(im); x0 = ank[0] - 3
        d.polygon([(x0 + 1, 49), (x0 + 6, 49), (x0 + 6, 54), (x0 + 9, 55), (x0 + 9, 58), (x0, 58), (x0, 52)], fill=hx(BO[2]))
        a = shade5(im, BO)
        for y in (51, 54): line(a, (x0, y), (x0 + 6, y), BO[4], only=True); put(a, [(x0 + 4, y)], ME[1])   # straps, buckles
        line(a, (x0, 58), (x0 + 9, 58), BO[4])
        P[side + 'shoe'] = flat_fix(a, lk)
    # ---------------- back arm: a wide coat sleeve with a turned-back violet cuff, a black glove
    a = poly([(25, 22), (29, 23), (28, 31), (23, 31)], CL); P['bupper'] = flat_fix(a, lk)
    a = poly([(23, 30), (28, 30), (28, 35), (23, 35)], CL); line(a, (23, 34), (28, 34), LI[2], only=True); line(a, (23, 35), (28, 35), LI[1], only=True)
    g = blank(); ImageDraw.Draw(g).ellipse([24, 35, 28, 39], fill=hx(VE[2])); over(a, shade5(g, SK if lk.get('gi') else VE))
    P['bfore'] = flat_fix(a, lk)
    # ---------------- torso: the coat's front (open), the tall collar, the waistcoat, the cross, the belt and its chain
    a = blank_arr()
    if lk.get('gi'):
        over(a, poly([(28, 18), (39, 18), (40, 30), (39, 40), (27, 40), (27, 30)], SK))              # bare chest under the open gi
        over(a, poly([(27, 18), (31, 18), (35, 30), (34, 40), (26, 41), (26, 30)], CL))             # the gi's crossed front
        over(a, poly([(40, 18), (36, 18), (34, 26), (37, 34), (41, 40), (41, 28)], CL))
        line(a, (31, 19), (34, 29), CL[3], only=True)
        for y in (37, 38, 39): line(a, (26, y), (41, y), 0xc81a2a)                                   # the crimson belt
        line(a, (33, 40), (31, 46), 0xc81a2a); line(a, (34, 40), (36, 46), 0xa8101e)
        P['torso'] = a
    else:
        over(a, poly([(29, 18), (38, 18), (39, 30), (38, 39), (28, 39), (28, 30)], VE))              # the waistcoat
        for y in range(23, 37, 3): put(a, [(33, y)], ME[2])                                          # its buttons
        cr = [(34, 24), (34, 25), (34, 26), (34, 27), (34, 28), (33, 25), (35, 25)]                 # the silver cross
        if not lk.get('nes') and not lk.get('crystal'): put(a, cr, ME[0])
        # the coat's open fronts: down past his hips, the lining showing at the edges
        over(a, poly([(27, 18), (31, 19), (31, 30), (30, 39), (29, 46), (26, 47), (26, 30)], CL))
        over(a, poly([(37, 19), (40, 18), (41, 30), (42, 40), (43, 47), (39, 46), (38, 38), (37, 28)], CL))
        line(a, (31, 20), (30, 38), LI[2], only=True); line(a, (37, 20), (38, 38), LI[2], only=True)
        # the tall collar standing up round his neck
        over(a, poly([(28, 13), (31, 16), (32, 20), (28, 21), (26, 17)], CL)); over(a, poly([(39, 14), (37, 17), (36, 20), (40, 20), (41, 17)], CL))
        line(a, (29, 15), (31, 19), LI[1], only=True); line(a, (39, 16), (37, 19), LI[1], only=True)
        for x in range(27, 42): put(a, [(x, 38)], ME[2] if lk.get('nes') else 0x16121e); put(a, [(x, 37)], 0x2a2436)   # the belt
        setp(a, [(32, 36), (33, 36), (34, 36), (35, 36), (32, 39), (35, 39)], ME[1]); setp(a, [(32, 37), (32, 38), (35, 37), (35, 38)], ME[1]); setp(a, [(33, 36), (34, 36)], ME[0])   # the buckle
        ch = [(36, 39), (37, 41), (38, 42), (39, 43), (40, 42), (41, 41)]                            # the chain looping off his hip
        for i, p in enumerate(ch): setp(a, [p], ME[0] if i % 2 else ME[2])
        if lk.get('crystal'): over(a, poly([(29, 17), (38, 17), (40, 20), (35, 22), (30, 22), (27, 20)], LI))   # CRYSTAL HERO: a crimson scarf
        if lk.get('hood'):                                                                           # ASHEN: cracked pauldron plates
            over(a, poly([(26, 19), (31, 18), (32, 23), (27, 24)], lk['vest'])); line(a, (28, 20), (30, 22), lk['lining'][1], only=True)
        P['torso'] = flat_fix(a, lk)
    # ---------------- head: a pale face, mostly in shadow under the hair; one violet eye
    a = poly([(31, 10), (37, 9), (40, 11), (41, 15), (40, 19), (37, 21), (33, 21), (31, 18), (30, 13)], SK)
    E = lk['eye']
    if lk.get('hood'):
        a = poly([(31, 10), (37, 9), (40, 11), (41, 15), (40, 19), (37, 21), (33, 21), (31, 18), (30, 13)], SK)   # ASHEN: a hollow, grey face
    setp(a, [(38, 14), (39, 14), (39, 15)], E); setp(a, [(38, 15)], 0xffffff if not lk.get('flat') else 0x9bbc0f); setp(a, [(38, 13), (39, 13)], SK[4])   # the eye (a lid line over it)
    setp(a, [(35, 14), (34, 14)], SK[3])                                                              # the other, in shadow
    if lk.get('gi'): setp(a, [(38, 14), (39, 14)], 0x101010); setp(a, [(38, 15), (39, 15)], 0x8a7ad8)
    put(a, [(37, 19), (38, 19)], SK[3])                                                               # a thin mouth
    P['head'] = flat_fix(a, lk)
    # ---------------- hair: a wild crown of spikes, a curl standing up, long bangs over his face
    a = blank_arr()
    if lk.get('hood'):                                                                               # ASHEN: the hood up instead
        over(a, poly([(33, 3), (40, 5), (43, 10), (43, 18), (41, 22), (40, 14), (36, 9), (31, 10), (29, 16), (27, 21), (25, 14), (27, 7)], HA))
        setp(a, [(38, 14), (39, 14)], lk['eye']); setp(a, [(37, 14)], lk['lining'][0])
    elif lk.get('gi'):                                                                               # WORLD WARRIOR: short spiky hair under a red headband
        over(a, poly([(30, 6), (34, 4), (38, 5), (41, 8), (42, 12), (31, 12), (28, 11)], HA))
        for (x, y) in [(31, 4), (35, 3), (39, 4)]: over(a, poly([(x - 2, y + 4), (x, y - 1), (x + 2, y + 4)], HA))
        over(a, poly([(29, 11), (42, 10), (42, 13), (29, 14)], LI)); setp(a, [(40, 11), (41, 11)], 0xc81a2a)   # a red mark on the headband
    else:
        # the mane: a ring of spikes round his head (angles in degrees, 0 = ahead, 90 = down), long ones swept back
        cx, cy = 35, 12
        tips = [(165, 14), (135, 15), (105, 13), (80, 9), (55, 12), (25, 14), (-5, 12), (-38, 14), (-72, 15), (-105, 13), (-140, 15), (200, 12)]
        if lk.get('crystal'): tips = [(a, r + 1) for (a, r) in tips]
        pts = []
        for i, (deg, r) in enumerate(tips):
            q = math.radians(deg); pts.append((cx + math.cos(q) * r, cy + math.sin(q) * r * 0.95))
            q2 = math.radians(deg - 15); pts.append((cx + math.cos(q2) * 8.5, cy + math.sin(q2) * 8))
        over(a, poly(pts, HA))
        a[12:22, 33:43] = 0; a[11, 36:43] = 0                                                        # (his face shows under the mane)
        # the bangs falling over his face - jagged strands, one eye glowing through the gap
        for (x0, y0, x1, y1) in [(34, 9, 34, 18), (37, 9, 36, 13), (41, 9, 42, 13), (43, 10, 44, 16)]:
            over(a, poly([(x0 - 1, y0), (x0 + 2, y0), (x1, y1)], HA))
        over(a, poly([(33, 3), (35, -1), (38, -1), (36, 1), (35, 4)], HA))                          # the curl standing up
        for (x, y) in [(29, 6), (33, 4), (37, 3), (41, 6), (27, 12), (31, 9)]: put(a, [(x, y), (x + 1, y + 1)], HA[0])   # violet sheen
        line(a, (29, 8), (39, 5), HA[1], only=True)
    P['hair'] = flat_fix(a, lk)
    # ---------------- front arm: the coat sleeve, the violet cuff, the glove round the hilt
    a = poly([(36, 22), (40, 22), (43, 30), (39, 31)], CL); P['fupper'] = flat_fix(a, lk)
    a = poly([(40, 29), (44, 30), (45, 26), (42, 25)], CL); line(a, (42, 26), (45, 27), LI[1], only=True)
    if lk.get('gi'): a = poly([(40, 29), (44, 30), (45, 26), (42, 25)], SK)
    P['ffore'] = flat_fix(a, lk)
    P['mic'] = flat_fix(katana((44, 26), BL, lk), lk)
    g = blank(); ImageDraw.Draw(g).ellipse([42, 23, 46, 28], fill=hx(VE[2])); a = shade5(g, SK if lk.get('gi') else VE)
    if lk.get('gi'): setp(a, [(43, 23), (44, 23), (45, 23)], 0xffffff)                               # taped knuckles
    P['ffist'] = flat_fix(a, lk)
    P['can'] = blank_arr()
    return P

def slugger_parts(lk):
    """SLUGGER, part by part: the same body on the same joints, dressed for the ballpark (see LOOKS['slugger'])."""
    NV, RD, JE, HA, SK, ME, BK, WD = lk['cloth'], lk['lining'], lk['vest'], lk['hair'], lk['skin'], lk['metal'], lk['boot'], lk['blade']
    PA = (0xffffff, 0xeceae4, 0xcfcbc1, 0x908c82, 0x2a2830)                                          # the pants
    P = {}
    # ---------------- his warm-up jacket, tied round his waist: the sleeves knotted at his front, the body hanging behind
    a = poly([(36, 37), (28, 37), (24, 40), (21, 46), (20, 52), (24, 50), (27, 53), (30, 49), (33, 52), (36, 47)], NV)
    line(a, (24, 41), (21, 50), RD[1], only=True); line(a, (36, 38), (24, 38), RD[2], only=True)       # a red stripe down it, the collar
    for (x, y) in [(26, 45), (29, 47), (32, 44)]: put(a, [(x, y)], NV[3])                             # creases
    P['coat'] = a
    # ---------------- legs: white baseball pants to just below the knee (a navy stripe down the side), red stirrup socks
    # over white, black cleats with a white stripe
    for side, hip, knee, ank in (('b', (28, 40), (25, 48), (24, 54)), ('f', (37, 40), (40, 48), (40, 54))):
        im = blank(); d = ImageDraw.Draw(im); limb(d, hip, knee, 6, hx(PA[2])); a = shade5(im, PA)
        line(a, (hip[0] + 2, hip[1] + 1), (knee[0] + 2, knee[1]), NV[1], only=True)                    # the piping
        P[side + 'thigh'] = a
        im = blank(); d = ImageDraw.Draw(im); limb(d, knee, ank, 5, hx(RD[1])); a = shade5(im, RD)
        mid = (knee[0] + (ank[0] - knee[0]) * 0.35, knee[1] + (ank[1] - knee[1]) * 0.35)
        for dy in (-1, 0):                                                                            # the pants' bloused cuff over the sock
            line(a, (knee[0] - 3, knee[1] + dy), (knee[0] + 3, knee[1] + dy), PA[1 if dy < 0 else 2], only=True)
        put(a, [(int(mid[0]) + dx, int(mid[1]) + 3) for dx in (-1, 0, 1)], 0xffffff)                    # the stirrup's cut-out, white showing
        P[side + 'shin'] = a
        im = blank(); d = ImageDraw.Draw(im); x0 = ank[0] - 3
        d.polygon([(x0 + 1, 52), (x0 + 6, 52), (x0 + 7, 55), (x0 + 10, 56), (x0 + 10, 58), (x0, 58), (x0, 54)], fill=hx(BK[2]))
        a = shade5(im, BK)
        line(a, (x0 + 1, 55), (x0 + 7, 55), 0xffffff, only=True)                                       # the stripe
        for sx in (x0 + 1, x0 + 4, x0 + 8): setp(a, [(sx, 59)], ME[2])                                # spikes
        P[side + 'shoe'] = a
    # ---------------- back arm: the jersey's short sleeve, a navy undershirt, a white batting glove
    a = poly([(25, 22), (29, 23), (28, 29), (23, 29)], JE); line(a, (23, 28), (28, 28), NV[1], only=True); P['bupper'] = a
    a = poly([(23, 29), (28, 29), (28, 35), (23, 35)], NV)
    g = blank(); ImageDraw.Draw(g).ellipse([24, 35, 28, 39], fill=hx(PA[1])); over(a, shade5(g, PA)); setp(a, [(24, 36), (25, 36)], RD[1])
    P['bfore'] = a
    # ---------------- torso: the cream jersey, navy pinstripes, the placket and buttons, a red 0 on his chest, the belt
    a = poly([(27, 18), (40, 18), (41, 30), (40, 39), (27, 39), (26, 30)], JE)
    for x in range(28, 41, 3):                                                                        # pinstripes (thin, soft)
        for y in range(19, 37): put(a, [(x, y)], 0x8a94c4)
    for y in range(19, 37): put(a, [(33, y)], JE[3])                                                  # the placket
    for y in range(21, 37, 4): put(a, [(34, y)], ME[2])
    zero = [(36, 22), (37, 22), (38, 22), (36, 23), (38, 23), (36, 24), (38, 24), (36, 25), (38, 25), (36, 26), (37, 26), (38, 26)]
    put(a, [(x + 1, y) for (x, y) in zero], NV[3]); put(a, zero, RD[1])                               # the 0 (a navy shadow under it)
    line(a, (29, 18), (33, 21), NV[1], only=True); line(a, (38, 18), (34, 21), NV[1], only=True)       # the V collar's piping
    for x in range(26, 42): setp(a, [(x, 38)], NV[3]); setp(a, [(x, 37)], NV[2])                      # the belt
    setp(a, [(32, 37), (33, 37), (32, 38), (33, 38)], ME[1])
    P['torso'] = a
    # ---------------- head: the pale face, one violet eye, eye black under both, a smirk
    a = poly([(31, 10), (37, 9), (40, 11), (41, 15), (40, 19), (37, 21), (33, 21), (31, 18), (30, 13)], SK)
    setp(a, [(38, 14), (39, 14), (39, 15)], lk['eye']); setp(a, [(38, 15)], 0xffffff); setp(a, [(38, 13), (39, 13)], SK[4])
    setp(a, [(35, 14), (34, 14)], SK[3])
    setp(a, [(37, 16), (38, 16), (39, 16), (34, 16), (35, 16)], 0x16121e)                             # eye black
    setp(a, [(37, 19), (38, 19), (39, 18)], SK[3])                                                    # a smirk
    P['head'] = a
    # ---------------- the cap (navy, a red brim pulled low, a white star on the front) and his spikes poking out under it
    a = blank_arr()
    for (x0, y0, x1, y1) in [(30, 11, 25, 13), (30, 13, 26, 17), (31, 9, 26, 8), (32, 15, 29, 19)]:   # black spikes out the back
        over(a, poly([(x0, y0 - 1), (x0, y0 + 2), (x1, y1)], HA))
    over(a, poly([(30, 11), (31, 6), (34, 4), (38, 4), (41, 6), (42, 10), (42, 12), (30, 12)], NV))     # the crown
    over(a, poly([(40, 10), (46, 11), (47, 13), (41, 13)], RD))                                        # the brim
    line(a, (31, 12), (42, 12), RD[2], only=True)
    setp(a, [(36, 3), (37, 3)], RD[1])                                                                 # the button on top
    for (x, y) in [(39, 7), (38, 8), (39, 8), (40, 8), (39, 9), (38, 10), (40, 10)]: setp(a, [(x, y)], 0xffffff)   # the star
    for (x0, y0, x1, y1) in [(41, 12, 43, 16), (39, 12, 40, 15)]: over(a, poly([(x0 - 1, y0), (x0 + 1, y0), (x1, y1)], HA))   # bangs under the brim
    P['hair'] = a
    # ---------------- front arm: the sleeve, the undershirt, a white batting glove with a red strap round the bat
    a = poly([(36, 22), (40, 22), (42, 28), (38, 29)], JE); line(a, (38, 28), (42, 27), NV[1], only=True); P['fupper'] = a
    P['ffore'] = poly([(40, 29), (44, 30), (45, 26), (42, 25)], NV)
    P['mic'] = bat((44, 26), WD, lk)
    g = blank(); ImageDraw.Draw(g).ellipse([42, 23, 46, 28], fill=hx(PA[1])); a = shade5(g, PA); setp(a, [(43, 27), (44, 27), (45, 27)], RD[1])
    P['ffist'] = a
    P['can'] = blank_arr()
    return P

def reaper_parts(lk):
    """REAPER, part by part: the same joints, a hooded harvester (see LOOKS['reaper'])."""
    CL, LI, HA, SK, ME, BO, BL, BN = lk['cloth'], lk['lining'], lk['hair'], lk['skin'], lk['metal'], lk['boot'], lk['blade'], lk['bone']
    P = {}
    # ---------------- the back of the robe: from his shoulders to the floor, the hem torn into long tatters, green inside
    hem = [(37, 58), (34, 54), (32, 60), (29, 53), (26, 59), (24, 51), (20, 57), (19, 48), (14, 53), (16, 42)]
    a = poly([(37, 20), (29, 20), (23, 26), (19, 34), (16, 42)] + hem[::-1][1:] + [(37, 58), (38, 40)], CL)
    line(a, (34, 23), (35, 56), LI[3], only=True); line(a, (35, 24), (36, 55), LI[2], only=True)      # the ghost-green lining down the inside
    for (x, y) in [(22, 38), (19, 46), (25, 47), (29, 50), (32, 44)]: put(a, [(x, y), (x + 1, y + 1)], CL[3])
    for (x, y) in [(20, 56), (26, 58), (31, 58)]: put(a, [(x, y)], LI[3])                           # green fraying at the tips
    P['coat'] = a
    # ---------------- legs: the robe's front panels over thin legs, ragged at the shin; bare bone feet
    for side, hip, knee, ank in (('b', (28, 40), (25, 48), (24, 54)), ('f', (37, 40), (40, 48), (40, 54))):
        im = blank(); d = ImageDraw.Draw(im); limb(d, hip, knee, 7, hx(CL[2])); a = shade5(im, CL)
        line(a, (hip[0] + 1, hip[1] + 2), (knee[0] + 1, knee[1] - 1), CL[3], only=True); P[side + 'thigh'] = a
        im = blank(); d = ImageDraw.Draw(im); limb(d, knee, ank, 7, hx(CL[2])); a = shade5(im, CL)
        for j in range(-3, 4, 2): put(a, [(ank[0] + j, ank[1] + 1)], CL[4])                          # the ragged hem at the shin
        line(a, (knee[0] - 3, knee[1] + 3), (ank[0] - 3, ank[1]), LI[3], only=True)
        P[side + 'shin'] = a
        im = blank(); d = ImageDraw.Draw(im); x0 = ank[0] - 3
        d.polygon([(x0 + 2, 54), (x0 + 5, 54), (x0 + 6, 56), (x0 + 9, 57), (x0 + 9, 58), (x0 + 1, 58)], fill=hx(BO[2]))
        a = shade5(im, BO)                                                                           # feet bound in black rags,
        for tx in (x0 + 7, x0 + 9): setp(a, [(tx, 57)], BN[1]); setp(a, [(tx, 58)], BN[3])           # bone toes poking out
        P[side + 'shoe'] = a
    # ---------------- back arm: a wide ragged sleeve, a bone gauntlet
    a = poly([(25, 22), (29, 23), (29, 31), (22, 32)], CL); P['bupper'] = a
    a = poly([(22, 30), (29, 30), (29, 34), (27, 36), (24, 35), (21, 36)], CL); line(a, (22, 33), (28, 33), LI[3], only=True)
    g = blank(); ImageDraw.Draw(g).ellipse([24, 34, 28, 39], fill=hx(BN[2])); over(a, shade5(g, BN)); setp(a, [(25, 38), (27, 38)], BN[3])
    P['bfore'] = a
    # ---------------- torso: the robe crossed over his chest, a strap of bone beads, a rope belt with the hourglass
    a = poly([(27, 18), (40, 18), (41, 30), (40, 40), (27, 40), (26, 30)], CL)
    over(a, poly([(27, 19), (31, 19), (36, 30), (35, 40), (27, 40), (26, 30)], CL))                  # the crossed front
    line(a, (31, 19), (35, 30), LI[2], only=True); line(a, (32, 19), (36, 30), LI[3], only=True)
    for i, (x, y) in enumerate([(29, 20), (31, 23), (33, 26), (35, 29), (37, 32), (38, 35)]): setp(a, [(x, y)], BN[1] if i % 2 else BN[2])   # bone beads
    for x in range(26, 42): setp(a, [(x, 38)], 0x8a7a5a if x % 2 else 0x6a5a3a)                     # the rope belt
    hg = [(36, 39), (39, 39), (36, 44), (39, 44)]                                                      # the hourglass: brass frame, green sand
    for (x, y) in hg: setp(a, [(x, y)], ME[1])
    for y in range(40, 44): setp(a, [(36, y), (39, y)], ME[2])
    setp(a, [(37, 40), (38, 40), (37, 41), (38, 43), (37, 43)], 0xd8fff0); setp(a, [(38, 41), (37, 42), (38, 42)], LI[1])
    P['torso'] = a
    # ---------------- head: under the hood, half his face a skull mask (the side you see), one green eye burning in it
    a = poly([(31, 10), (37, 9), (40, 11), (41, 15), (40, 19), (37, 21), (33, 21), (31, 18), (30, 13)], SK)
    over(a, poly([(35, 9), (38, 9), (41, 11), (42, 15), (41, 19), (39, 21), (35, 21)], BN))             # the bone mask
    setp(a, [(37, 13), (38, 13), (39, 13), (37, 14), (38, 14), (39, 14), (38, 15)], 0x06040a)          # its socket
    setp(a, [(38, 14)], LI[1]); setp(a, [(38, 13)], LI[0])                                             # the green eye in it
    setp(a, [(40, 17)], 0x06040a)                                                                      # the nose hole
    for x in range(36, 41): setp(a, [(x, 19)], 0x06040a if x % 2 else BN[3])                           # the teeth
    setp(a, [(34, 14), (33, 14)], SK[3])                                                               # his own eye, in shadow
    P['head'] = a
    # ---------------- the hood: deep and pointed, falling to his shoulders, a ragged edge round his face, green inside
    a = blank_arr()
    over(a, poly([(31, 2), (37, 1), (43, 5), (45, 11), (44, 18), (42, 22), (41, 13), (37, 8), (31, 9), (29, 15), (30, 22), (25, 22), (24, 14), (26, 6)], HA))
    over(a, poly([(30, 4), (23, 1), (19, 3), (24, 6), (27, 8)], HA))                                    # the point falling back
    for (x, y) in [(41, 12), (42, 15), (43, 18), (31, 11), (30, 14)]: put(a, [(x, y)], LI[3])          # green light inside the hood's rim
    for (x, y) in [(44, 19), (43, 21), (26, 21), (28, 22)]: setp(a, [(x, y)], HA[4])                   # the ragged edge
    P['hair'] = a
    # ---------------- front arm: the sleeve, a bone gauntlet round the snath
    a = poly([(36, 22), (40, 22), (43, 30), (38, 31)], CL); P['fupper'] = a
    a = poly([(40, 30), (44, 31), (46, 26), (42, 24), (39, 26)], CL); line(a, (42, 25), (46, 27), LI[3], only=True); P['ffore'] = a
    P['mic'] = scythe((44, 26), BL, lk)
    g = blank(); ImageDraw.Draw(g).ellipse([42, 23, 46, 28], fill=hx(BN[2])); a = shade5(g, BN); setp(a, [(43, 27), (45, 27)], BN[3])
    P['ffist'] = a
    P['can'] = blank_arr()
    return P

def scythe(fist, B, lk):
    """REAPER's scythe in his front fist, pointing where the katana does: a gnarled black snath (a knob behind the fist,
    a grip peg, knots along it), and at its far end a long crescent blade hooking out at a right angle and curving back
    toward him - dark steel with a ghost-green edge on its inside curve and a white glint. On the 96x96 layer."""
    fx, fy = fist[0] + KPAD, fist[1] + KPAD; S = 64 + 2 * KPAD; k = np.zeros((S, S, 4), np.uint8)
    ang = math.radians(-28); ux, uy = math.cos(ang), math.sin(ang); nx, ny = -uy, ux
    Q = lambda x, y: [(int(round(x)), int(round(y)))]
    W = (0x6a5a48, 0x4a3a2a, 0x2a1e14, 0x1a120a, 0x060402)
    for i in range(-7, 23):                                                                           # the snath
        for sub in (0, 0.5):
            x, y = fx + ux * (i + sub), fy + uy * (i + sub)
            setp(k, Q(x, y), W[2]); setp(k, Q(x - nx, y - ny), W[1] if i % 6 else W[0]); setp(k, Q(x + nx, y + ny), W[4])
    for i in (-7, 8, 17): setp(k, Q(fx + ux * i - nx * 2, fy + uy * i - ny * 2), W[3])                  # knots
    setp(k, Q(fx + ux * 12 + nx * 2, fy + uy * 12 + ny * 2), W[2]); setp(k, Q(fx + ux * 12 + nx * 3, fy + uy * 12 + ny * 3), W[4])   # the grip peg
    tx, ty = fx + ux * 22, fy + uy * 22                                                               # the blade
    for (x, y) in [(tx, ty), (tx - nx, ty - ny), (tx + ux, ty + uy)]: setp(k, Q(x, y), lk['metal'][2])  # the brass collar
    L = 20
    for s in range(0, 61):
        q = s / 60; a = q * math.pi * 0.62
        bx = tx + nx * (L * math.sin(a) * 0.95) - ux * (L * (1 - math.cos(a)) * 1.05)
        by = ty + ny * (L * math.sin(a) * 0.95) - uy * (L * (1 - math.cos(a)) * 1.05)
        tnx, tny = ux * math.cos(a) - nx * math.sin(a) * 0.4, uy * math.cos(a) - ny * math.sin(a) * 0.4   # outward, across the blade
        w = max(0, 4.6 * (1 - q) ** 0.75)
        for j in range(0, int(w) + 1): setp(k, Q(bx + tnx * j, by + tny * j), B[3] if j < w - 0.8 else B[4])
        setp(k, Q(bx - tnx, by - tny), B[1]); setp(k, Q(bx - tnx * 2, by - tny * 2), B[2])           # the green edge on the inside curve
        if s % 12 == 6: setp(k, Q(bx, by), B[0])
    return k

def bat(fist, W, lk):
    """SLUGGER's bat in his front fist, pointing where the katana does (ahead and a little up): the knob behind his
    fist, a thin handle wrapped in black tape, swelling to a fat wooden barrel with grain and a red brand oval, a round
    end. Ramp W: highlight, light, wood, shadow, outline. On the same 96x96 layer as the katana."""
    fx, fy = fist[0] + KPAD, fist[1] + KPAD; S = 64 + 2 * KPAD; k = np.zeros((S, S, 4), np.uint8)
    ang = math.radians(-28); ux, uy = math.cos(ang), math.sin(ang); nx, ny = -uy, ux
    Q = lambda x, y: [(int(round(x)), int(round(y)))]
    for d in (-1, 0, 1): setp(k, Q(fx - ux * 4 + nx * d, fy - uy * 4 + ny * d), W[4] if d else W[3])  # the knob
    length = 30
    for i in range(-3, length):
        u = max(0.0, (i - 6) / (length - 8)); r = 0.6 + 1.9 * min(1.0, u * 1.4)                         # thin handle, swelling to the barrel
        for sub in (0, 0.5):
            x, y = fx + ux * (i + sub), fy + uy * (i + sub)
            rr = int(round(r))
            for j in range(-rr, rr + 1):
                col = W[3] if j > rr * 0.4 else W[2] if j > -rr * 0.3 else W[1]
                if i < 6: col = 0x16121e if (i % 2 == 0 or j == 0) else 0x2a2436                       # the taped handle
                setp(k, Q(x + nx * j, y + ny * j), col)
            setp(k, Q(x + nx * (rr + 1), y + ny * (rr + 1)), W[4]); setp(k, Q(x - nx * (rr + 1), y - ny * (rr + 1)), W[4])
            if i > 8 and i % 5 == 0: setp(k, Q(x - nx * max(0, rr - 1), y - ny * max(0, rr - 1)), W[0])   # grain catching the light
    bx, by = fx + ux * 20, fy + uy * 20                                                                 # the brand
    for (a, b) in [(0, 0), (1, 0), (-1, 0), (0, 1)]: setp(k, Q(bx + ux * a + nx * b, by + uy * a + ny * b), 0xd02a2a)
    ex, ey = fx + ux * length, fy + uy * length                                                         # the rounded end
    for j in (-2, -1, 0, 1, 2): setp(k, Q(ex + nx * j - ux * (abs(j) == 2), ey + ny * j - uy * (abs(j) == 2)), W[4])
    return k

# The katana is drawn on a bigger layer than the rest of him (KPAD px of room each way: 96x96), so the long blade is never
# cut off at the edge of a 64x64 part; trio_moves.py's padded rig pads every other part to match (PADDED).
KPAD = 16
PADDED = True

def katana(fist, B, lk):
    """The sword in his front fist (a normal grip), pointing ahead and up: a black wrapped hilt with a pommel behind
    the fist, a round guard, then a long dark blade with a glowing edge that tapers to a sharp point - the kissaki
    sweeps back to a one-pixel tip (ramp B: glow, edge, edge colour, steel, outline). CRYSTAL HERO swings a broad
    crystal blade; ASHEN a broken greatsword with a jagged end; DOT MATRIX a light-green bar. Drawn on the 96x96 layer
    (`KPAD` in from its corner)."""
    fx, fy = fist[0] + KPAD, fist[1] + KPAD; S = 64 + 2 * KPAD; k = np.zeros((S, S, 4), np.uint8)
    ang = math.radians(-28)                                                                          # the blade's angle: ahead and a little up
    ux, uy = math.cos(ang), math.sin(ang); nx, ny = -uy, ux
    P = lambda x, y: [(int(round(x)), int(round(y)))]
    for i in range(-6, 0):                                                                           # the hilt behind the fist, wrapped
        x, y = fx + ux * i, fy + uy * i
        setp(k, P(x, y), 0x100c18 if i % 2 else lk['hilt'])
        setp(k, P(x + nx, y + ny), 0x06040c)
    setp(k, P(fx - ux * 7, fy - uy * 7), lk['metal'][1])                                             # the pommel
    for d in (-2, -1, 0, 1, 2):                                                                       # the guard
        setp(k, P(fx + ux * 2 + nx * d, fy + uy * 2 + ny * d), lk['metal'][2] if abs(d) == 2 else lk['metal'][1])
    broken = lk.get('hood')
    length = 27 if lk.get('crystal') else 30
    if broken: length = 22
    w = 2 if lk.get('crystal') or broken else 1
    end = 3 + length
    for i in range(3, end):
        rem = end - i                                                                                 # how far from the tip
        for sub in (0, 0.5):
            x, y = fx + ux * (i + sub), fy + uy * (i + sub)
            if not broken and rem <= 6:                                                               # the kissaki: the edge curves back to a point
                q = (6 - rem + sub) / 6; back = q * q * (w + 0.6)
                ww = max(0, w - int(q * (w + 1)))
                for j in range(-ww, 1): setp(k, P(x + nx * (j + back), y + ny * (j + back)), B[3])
                setp(k, P(x + nx * (1 + back * 0.5), y + ny * (1 + back * 0.5)), B[4])
                setp(k, P(x - nx * (ww - back), y - ny * (ww - back)), B[1])
                if rem > 2: setp(k, P(x - nx * (ww + 1 - back), y - ny * (ww + 1 - back)), B[2])
                continue
            for j in range(-w, 1):
                setp(k, P(x + nx * j, y + ny * j), B[3])                                             # the steel
            setp(k, P(x + nx, y + ny), B[4])                                                         # the back outline
            setp(k, P(x - nx * w, y - ny * w), B[1])                                                 # the bright edge
            setp(k, P(x - nx * (w + 1), y - ny * (w + 1)), B[2])                                     # its glow
            if (i + int(sub * 2)) % 7 == 0: setp(k, P(x - nx * (w - 0.6), y - ny * (w - 0.6)), B[0]) # a glint running down the edge
    tx, ty = fx + ux * (end - 0.5), fy + uy * (end - 0.5)
    if broken:                                                                                        # ASHEN: snapped off - a jagged end
        for j, d in enumerate((-1, 0, 1, 2)): setp(k, P(tx - ux * (j % 2) + nx * (d - 1), ty - uy * (j % 2) + ny * (d - 1)), B[4])
    else:
        setp(k, P(tx, ty), 0xffffff); setp(k, P(tx + ux * 0.8, ty + uy * 0.8), B[1])                  # the point, one white pixel
    if lk.get('crystal'):                                                                             # facets in the crystal
        for i in range(6, end - 4, 4): setp(k, P(fx + ux * i - nx, fy + uy * i - ny), B[0])
    return k

def composite(P, hide=('can',)):
    """All his parts layered in ORDER (previews and the rig's base picture)."""
    out = np.zeros((64, 64, 4), np.uint8)
    for n in ORDER:
        if n in hide or n not in P: continue
        a = P[n]
        if a.shape[0] != 64: a = a[KPAD:KPAD + 64, KPAD:KPAD + 64]                               # (the katana's bigger layer)
        m = a[..., 3] > 0
        out[m] = a[m]
    return out

if __name__ == '__main__':
    import sys
    outp = sys.argv[1] if len(sys.argv) > 1 else 'null_preview.png'
    row = []
    for v in LOOKS:
        VARIANT = v; globals()['VARIANT'] = v
        c = composite(draw_parts())
        bg = Image.new('RGBA', (64, 64), (34, 26, 52, 255)); bg.alpha_composite(Image.fromarray(c)); row.append(bg.resize((384, 384), Image.NEAREST))
    sheet = Image.new('RGBA', (384 * len(row), 384)); [sheet.paste(r, (i * 384, 0)) for i, r in enumerate(row)]; sheet.save(outp)

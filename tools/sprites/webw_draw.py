"""WEB WARRIOR - Mason's "Web Surfer" sheet: a kid with an old computer monitor for a head, the globe of the web on
its screen. His drawing, part by part on NU's joints (nu_draw RIG + `coat` = the long tails of his jacket and the
cables streaming off the back of his monitor), animated by trio_moves.py with the puppet rig.

Him: a chunky lavender-white monitor for a head (bezel, a dark screen with a glowing globe on it, a status light, an
antenna stub on top); thick purple cables trailing back off it like long hair; a long white-lavender jacket worn
open with a tall collar and long split tails that flutter behind him, the sleeves pushed up, over a dark shirt with a
purple tie; dark purple baggy cargo trousers, chunky white sneakers with purple soles; white gloves. Everything in
Mason's purple. Nothing in his hands (`mic` blank) - the game draws his web, globe and pop-up windows.

Every part is a 64x64 layer facing right, feet on row 58, shaded with nu_draw.shade5 (5 tones: highlight, light, base,
shadow, outline). draw_parts() returns {name: RGBA array}.
"""
import math
import numpy as np
from PIL import Image, ImageDraw
from nu_draw import blank, shade5, limb, hx, ORDER as NU_ORDER, RIG as NU_RIG

VARIANT = 'default'
# NU's parts + `coat` (behind everything: jacket tails and the monitor's cables)
ORDER = ['coat'] + list(NU_ORDER)
RIG = {**NU_RIG, 'coat': ((30, 30), 'torso')}

LOOKS = {
    'default': dict(
        jacket=(0xffffff, 0xeee8ff, 0xcfc2f2, 0x8e7cc4, 0x1c1236), shirt=(0x5a4a8a, 0x3c2e68, 0x281c4a, 0x170f30, 0x06040e),
        pants=(0x6e5cae, 0x4e3e8c, 0x36296c, 0x201646, 0x08061a), shoe=(0xffffff, 0xf0ecff, 0xcdc2ec, 0x8c7ebc, 0x1c1638),
        sole=0x7a52e0, bezel=(0xffffff, 0xe6defc, 0xbcaeea, 0x7c6ab8, 0x1a1030), screen=(0x2a1660, 0x160a38, 0x0a0420),
        globe=(0xffffff, 0xd8c6ff, 0x9a6aff), cable=(0x9a7ae8, 0x7454c8, 0x52369c, 0x30205e, 0x0c0622),
        glove=(0xffffff, 0xf2eefc, 0xd2c8ea, 0x948ab4, 0x201a32), tie=(0xd8b8ff, 0xa070ff, 0x6a3ad0, 0x3a1a80, 0x10062a),
        light=0x7aff9a, screen_kind='globe'),
    # DIAL-UP 98: a beige tower-era computer kid - a chunky beige CRT with a floppy slot and an orange power light, a
    # teal desktop on the screen with a little window and an hourglass, a grey bevelled jacket, a navy tie, a grey
    # ribbon-cable ponytail, beige sneakers
    'retro': dict(
        jacket=(0xffffff, 0xd8d8d0, 0xb8b8b0, 0x808078, 0x202018), shirt=(0x4a5a7a, 0x34405a, 0x222c40, 0x141a28, 0x04060c),
        pants=(0x6a6a72, 0x50505a, 0x3a3a42, 0x24242a, 0x0a0a0e), shoe=(0xfff8e8, 0xf0e4c8, 0xd8c8a0, 0x9a8a62, 0x2a2414),
        sole=0x8a7a58, bezel=(0xfffaf0, 0xf0e6cc, 0xd8c8a2, 0x9a8a64, 0x2a2414), screen=(0x2ac8c8, 0x108a8a, 0x065a5a),
        globe=(0xffffff, 0xd0d0d0, 0x2a2aa0), cable=(0xd8d8d8, 0xb0b0b0, 0x8a8a8a, 0x5a5a5a, 0x1a1a1a),
        glove=(0xffffff, 0xf2f0e8, 0xd2ccc0, 0x948a7a, 0x201a12), tie=(0x7a8ad8, 0x3a4ab0, 0x202a80, 0x101850, 0x04061a),
        light=0xff9a2a, screen_kind='desktop', touch='retro'),
    # VAPOR DREAM: a pastel sunset kid - pink jacket, cyan trousers, the monitor's case fading pink to cyan, a striped
    # sunset over a grid on the screen, a checkerboard tie, pink and cyan cables, white sneakers with pink soles
    'vapor': dict(
        jacket=(0xffffff, 0xffd8ec, 0xffa8d4, 0xd86aa8, 0x3a1430), shirt=(0x4a3a8a, 0x3a2a6a, 0x281c4a, 0x170f30, 0x06040e),
        pants=(0xb8fff8, 0x7ae8e8, 0x3ac0c8, 0x1a7a8a, 0x062a30), shoe=(0xffffff, 0xf8f0ff, 0xe0d0f0, 0xa08ac0, 0x2a1a3a),
        sole=0xff7ac8, bezel=(0xffffff, 0xffe0f0, 0xf0b8e0, 0xa878c0, 0x2a1a3a), screen=(0x3a1a6a, 0x220a48, 0x10042a),
        globe=(0xfff0a0, 0xff9ad0, 0xff5aa8), cable=(0xffb8e0, 0xff8ac8, 0xd85aa8, 0x8a2a6a, 0x2a0a20),
        glove=(0xffffff, 0xfff0f8, 0xf0d0e8, 0xa88aa8, 0x2a1a2a), tie=(0xffffff, 0xf0f0f0, 0x2a2a3a, 0x1a1a24, 0x06060a),
        light=0x7affff, screen_kind='sunset', touch='vapor'),
    # LIVE STREAMER: always on air - a black jacket with RGB light strips down its edges, a gaming headset over the
    # monitor (mic boom out front), a big pixel grin on the screen with a red LIVE dot, black sneakers with glowing soles
    'stream': dict(
        jacket=(0x5a5a66, 0x3a3a44, 0x26262e, 0x16161c, 0x040406), shirt=(0x2a2a32, 0x1e1e26, 0x141418, 0x0c0c10, 0x020204),
        pants=(0x4a4a56, 0x36363e, 0x24242a, 0x16161a, 0x040406), shoe=(0x5a5a66, 0x3a3a44, 0x26262e, 0x16161c, 0x040406),
        sole=0x3affd8, bezel=(0x6a6a78, 0x4a4a56, 0x32323c, 0x1c1c24, 0x060608), screen=(0x1a1a2a, 0x0e0e1a, 0x06060c),
        globe=(0xffffff, 0x7affd8, 0xff3a7a), cable=(0x6a6a78, 0x4a4a56, 0x32323c, 0x1c1c24, 0x060608),
        glove=(0x5a5a66, 0x3a3a44, 0x26262e, 0x16161c, 0x040406), tie=(0xff8ab8, 0xff3a7a, 0xc81a5a, 0x6a0a2a, 0x200410),
        light=0xff2a3a, screen_kind='live', touch='stream'),
    # WIPERWARE (the final boss, made small): his beige all-in-one computer for a head with two red spikes and a
    # cracked red screen showing his skull, a black jacket with red trim over a dark red shirt, a human heart on wires
    # where the tie was, the jacket's tails his long red pixel cape (fraying into loose pixels), black-and-red hazard-
    # striped cables, black gloves with red claw tips, black trousers and sneakers with red soles
    'wiper': dict(
        jacket=(0x5a5a62, 0x34343a, 0x222226, 0x131316, 0x030304), shirt=(0x6a1418, 0x4a0c10, 0x34070a, 0x200406, 0x080102),
        pants=(0x48484e, 0x2e2e34, 0x1e1e22, 0x111114, 0x030304), shoe=(0x5a5a62, 0x3a3a40, 0x26262a, 0x141418, 0x030304),
        sole=0xd6161e, bezel=(0xf6eed6, 0xe2d6b6, 0xc8b892, 0x8e7e5c, 0x241c10), screen=(0xd6161e, 0xa50e16, 0x5a060c),
        globe=(0xfaf6ee, 0xd8ccb0, 0x140406), cable=(0x3a3a40, 0x26262a, 0x18181c, 0x0c0c0e, 0x020202),
        glove=(0x5a5a62, 0x3a3a40, 0x26262a, 0x141418, 0x030304), tie=(0x3a1418, 0x24080c, 0x160406, 0x0c0204, 0x020000),
        cape=(0xff5a5a, 0xd6161e, 0x9e1018, 0x5a080c, 0x1a0204),
        light=0xff2a2a, screen_kind='skull', touch='wiper'),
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
    for (x, y) in pts:
        x, y = int(round(x)), int(round(y))
        if 0 <= y < 64 and 0 <= x < 64: a[y, x] = hx(c)


def put(a, pts, c):
    """Paints over the layer's existing pixels only."""
    for (x, y) in pts:
        x, y = int(round(x)), int(round(y))
        if 0 <= y < 64 and 0 <= x < 64 and a[y, x, 3]: a[y, x] = hx(c)


def line(a, p0, p1, c, only=False):
    """A one-pixel line (only=True: only over existing pixels)."""
    (x0, y0), (x1, y1) = p0, p1; n = max(abs(x1 - x0), abs(y1 - y0), 1)
    pts = [(x0 + (x1 - x0) * i / n, y0 + (y1 - y0) * i / n) for i in range(int(n) + 1)]
    (put if only else setp)(a, pts, c)


def poly(pts, ramp):
    """A shaded polygon layer in a 5-tone ramp."""
    im = blank(); ImageDraw.Draw(im).polygon(pts, fill=hx(ramp[2])); return shade5(im, ramp)


def globe(a, cx, cy, r, G):
    """The web's globe on his screen: a ring, its equator and two meridians, a bright pixel top-left."""
    for q in range(0, 360, 12):
        setp(a, [(cx + math.cos(math.radians(q)) * r, cy + math.sin(math.radians(q)) * r)], G[1])
    line(a, (cx - r, cy), (cx + r, cy), G[2]); line(a, (cx, cy - r), (cx, cy + r), G[2])
    for s in (-1, 1): setp(a, [(cx + s * r * 0.5, cy + dy) for dy in (-r * 0.7, -r * 0.3, 0, r * 0.3, r * 0.7)], G[2])
    setp(a, [(cx - r * 0.6, cy - r * 0.6)], G[0])


def scr_globe(a, lk): globe(a, 37, 11.5, 3.6, lk['globe'])


def scr_desktop(a, lk):
    """DIAL-UP 98's screen: a teal desktop, a little window with a blue title bar, an hourglass, a taskbar."""
    for x in range(32, 43): setp(a, [(x, 15)], 0xc0c0c0)                                       # the taskbar
    setp(a, [(32, 15), (33, 15)], 0x2a8a2a)
    for y in range(9, 14):
        for x in range(33, 41): setp(a, [(x, y)], 0xe8e8e8 if y > 9 else 0x2a2aa0)              # a window
    setp(a, [(40, 9)], 0xffffff); setp(a, [(34, 11), (35, 11), (36, 11), (34, 12), (35, 12)], 0x808080)
    for (x, y) in ((39, 11), (38, 12), (39, 12), (40, 12), (39, 13)): setp(a, [(x, y)], 0xd8a040)   # the hourglass


def scr_sunset(a, lk):
    """VAPOR DREAM's screen: a striped sun setting over a purple grid."""
    G = lk['globe']
    for y in range(8, 13):
        w = [2, 3, 4, 4, 4][y - 8]
        if y in (10, 12): continue                                                              # the sun's stripes
        for x in range(37 - w, 38 + w): setp(a, [(x, y)], G[0] if y < 10 else G[1] if y < 12 else G[2])
    for x in range(32, 43): setp(a, [(x, 13)], 0xff5aa8)                                        # the horizon
    for x in range(32, 43, 3): setp(a, [(x, 14), (x + (1 if x > 37 else -1), 15)], 0x7a3ad0)   # the grid
    for x in range(32, 43): setp(a, [(x, 15)], 0x7a3ad0)


def scr_live(a, lk):
    """LIVE STREAMER's screen: a big pixel grin (two eyes, a wide smile) and a red LIVE dot in the corner."""
    for (x, y) in ((35, 10), (35, 11), (39, 10), (39, 11)): setp(a, [(x, y)], 0x7affd8)       # eyes
    for (x, y) in ((34, 13), (35, 14), (36, 14), (37, 14), (38, 14), (39, 14), (40, 13)): setp(a, [(x, y)], 0x7affd8)   # the grin
    setp(a, [(32, 8), (33, 8)], 0xff2a3a); setp(a, [(32, 9)], 0xff2a3a)                        # LIVE


def scr_skull(a, lk):
    """WIPERWARE's screen: his white pixel skull - dome, two black eye sockets, a nose notch, a row of teeth - and a
    crack across the glass."""
    B, M, D = lk['globe']
    for (x0, x1, y) in ((35, 39, 8), (34, 40, 9), (34, 40, 10), (34, 40, 11), (35, 39, 12)):
        for x in range(x0, x1 + 1): setp(a, [(x, y)], B)
    setp(a, [(35, 10), (36, 10), (35, 11), (38, 10), (39, 10), (39, 11)], D)                  # the eye sockets
    setp(a, [(37, 12)], D)                                                                     # the nose
    for x in range(35, 40): setp(a, [(x, 13)], B if x % 2 else M)                              # the teeth
    for x in range(36, 39): setp(a, [(x, 14)], M)
    line(a, (41, 7), (42, 11), 0xffb0b0); setp(a, [(43, 12), (40, 9)], 0xffb0b0)               # the crack


SCREEN = {'globe': scr_globe, 'skull': scr_skull, 'desktop': scr_desktop, 'sunset': scr_sunset, 'live': scr_live}


def t_retro(P, lk):
    """DIAL-UP 98: a floppy slot and a badge on the case, bevel lines on the jacket, a striped ribbon cable."""
    a = P['head']
    for x in range(31, 37): setp(a, [(x, 18)], 0x4a4232)                                       # the floppy slot under the screen
    setp(a, [(38, 18), (39, 18)], 0x9a8a64)
    t = P['torso']
    line(t, (26, 19), (26, 40), 0xffffff, only=True); line(t, (41, 19), (41, 40), 0x404040, only=True)   # bevels
    h = P['hair']
    for y in range(64):
        for x in range(64):
            if h[y, x, 3] and (x + y) % 3 == 0: h[y, x] = (0x6a, 0x8a, 0xd8, 255)                  # the ribbon cable's coloured wires


def t_vapor(P, lk):
    """VAPOR DREAM: the case fading pink at the top to cyan at the bottom, a checkerboard tie, a palm leaf pin."""
    a = P['head']
    for y in range(4, 20):
        for x in range(25, 47):
            if a[y, x, 3] and not (31 <= x <= 43 and 7 <= y <= 16):
                k = (y - 4) / 15; r, g, b = (int(0xff * (1 - k) + 0x9a * k), int(0xb8 * (1 - k) + 0xf0 * k), int(0xe0 * (1 - k) + 0xf8 * k))
                if a[y, x, 0] > 120: a[y, x] = (r, g, b, 255)
    t = P['torso']
    for y in range(20, 34):
        for x in range(31, 36):
            if t[y, x, 3] and t[y, x, 2] < 80 and t[y, x, 0] < 80: pass
    for (x, y) in ((32, 23), (33, 24), (32, 25), (33, 26), (32, 27), (33, 28), (32, 29), (33, 30)): put(t, [(x, y)], 0xffffff)   # checkerboard
    for (x, y) in ((38, 24), (39, 23), (40, 24), (39, 25)): setp(t, [(x, y)], 0x3ad88a)         # a palm-leaf pin
    h = P['hair']
    for y in range(64):
        for x in range(64):
            if h[y, x, 3] and x < 20 and h[y, x, 0] > 100: h[y, x] = (0x7a, 0xe8, 0xf0, 255)        # cables fading cyan at the ends


def t_stream(P, lk):
    """LIVE STREAMER: a gaming headset over the monitor (band, ear cup, mic boom), RGB strips down the jacket's
    edges, glowing plugs."""
    a = P['head']
    for x in range(28, 46): setp(a, [(x, 2)], 0x1a1a22); setp(a, [(x, 3)], 0x3a3a44)          # the headband over the top
    setp(a, [(27, 3), (46, 3), (27, 4), (46, 4)], 0x1a1a22)
    h = P['hair']
    for y in range(6, 16):
        for x in range(25, 31): setp(h, [(x, y)], 0x111118 if (x in (25, 30) or y in (6, 15)) else 0x3a3a44)   # the ear cup (in the cables' layer, so it sits over them)
    for y in range(9, 13): setp(h, [(27, y), (28, y)], 0x3affd8)                                # its light strip
    line(a, (30, 14), (33, 19), 0x111118); setp(a, [(34, 19), (34, 20), (35, 20)], 0x3affd8)   # the mic boom
    t = P['torso']; RGB = [0xff3a7a, 0xffb83a, 0xfff03a, 0x3aff7a, 0x3ad8ff, 0x8a5aff]
    for i, y in enumerate(range(19, 41)):
        put(t, [(30 if y < 30 else 29, y)], RGB[i % 6]); put(t, [(37 if y < 29 else 38, y)], RGB[(i + 3) % 6])
    h = P['hair']
    for y in range(64):
        for x in range(64):
            if h[y, x, 3] and x < 14: h[y, x] = (0x3a, 0xff, 0xd8, 255)                             # glowing plugs


def t_wiper(P, lk):
    """WIPERWARE: two red spikes on the case, a red power light; red trim down the jacket; a human heart hanging on
    wires on his chest; the jacket's tails recoloured as his red cape, fraying into loose pixels; hazard stripes on
    the cables; red claw tips on the gloves."""
    a = P['head']
    for (bx, tip) in ((29, (27, 0)), (41, (45, 0))):                                           # the two spikes
        over(a, poly([(bx, 6), (bx + 4, 5), tip], (0xff5a5a, 0xd6161e, 0xa5121b, 0x5a080c, 0x1a0204)))
    for y in range(0, 5):
        for x in range(34, 39): a[y, x] = 0                                                    # (no antenna)
    setp(a, [(44, 17), (43, 17)], 0xff2a2a)
    t = P['torso']
    line(t, (30, 21), (29, 40), 0xd6161e, only=True); line(t, (37, 21), (38, 40), 0xd6161e, only=True)   # red trim
    for (x, y) in ((31, 22), (32, 23), (35, 22), (34, 23)): setp(t, [(x, y)], 0x4a4a52)         # the wires it hangs on
    for (x, y, c) in ((32, 24, 0xd63a4a), (33, 24, 0xb01828), (34, 24, 0xd63a4a), (31, 25, 0xb01828), (32, 25, 0xff8a9a),
                      (33, 25, 0xd63a4a), (34, 25, 0xb01828), (35, 25, 0x8a0e1a), (32, 26, 0xb01828), (33, 26, 0xb01828),
                      (34, 26, 0x8a0e1a), (33, 27, 0x6a0812)):
        setp(t, [(x, y)], c)                                                                   # the heart
    co = P['coat'], lk['jacket'], lk['cape']
    c, J, C = co
    for y in range(64):                                                                        # the tails become his red cape
        for x in range(64):
            if c[y, x, 3]:
                px = (int(c[y, x, 0]) << 16) | (int(c[y, x, 1]) << 8) | int(c[y, x, 2])
                k = min(range(5), key=lambda i: abs(((J[i] >> 16) & 255) - (px >> 16 & 255)) + abs(((J[i] >> 8) & 255) - (px >> 8 & 255)))
                c[y, x] = hx(C[k])
                if y > 46 and (x * 7 + y * 13) % 5 == 0: c[y, x] = 0                           # fraying into pixels at the hem
    for (x, y) in ((10, 53), (13, 55), (8, 50), (16, 57), (20, 56), (6, 54), (11, 58)): setp(c, [(x, y)], C[(x + y) % 3])   # loose pixels drifting off
    h = P['hair']
    for y in range(64):
        for x in range(64):
            if h[y, x, 3] and ((x + y) // 2) % 2 == 0 and h[y, x, 0] < 120: h[y, x] = (0xd6, 0x16, 0x1e, 255)   # hazard stripes
    for part, pts in (('ffist', ((46, 25), (46, 26), (47, 26))), ('bfore', ((27, 38), (26, 39), (24, 39)))):
        put(P[part], pts, 0xff3a3a)                                                            # red claw tips


TOUCH = {'retro': t_retro, 'vapor': t_vapor, 'stream': t_stream, 'wiper': t_wiper}


def draw_parts():
    """WEB WARRIOR, part by part (see the top of the file)."""
    lk = L(); P = {}
    JA, SH, PA, SO, BZ, SC, GL, CA, GV, TI = (lk[n] for n in ('jacket', 'shirt', 'pants', 'shoe', 'bezel', 'screen', 'globe', 'cable', 'glove', 'tie'))
    # ---------------- behind him: the jacket's long split tails, and the cables off the back of his monitor
    a = blank_arr()
    over(a, poly([(26, 30), (32, 30), (27, 42), (16, 52), (11, 51), (19, 42)], JA))                # the back tail, flaring out behind
    over(a, poly([(28, 31), (34, 31), (31, 44), (22, 54), (17, 53), (24, 44)], JA))                # the near tail
    line(a, (29, 33), (15, 50), JA[3], only=True); line(a, (31, 34), (21, 52), JA[3], only=True)    # folds
    line(a, (11, 51), (16, 52), JA[1], only=True); line(a, (17, 53), (22, 54), JA[1], only=True)
    cab = blank_arr()
    for i, (sx, sy, mx, my, tx, ty) in enumerate([(28, 8, 20, 7, 11, 10), (28, 11, 19, 13, 9, 17), (28, 14, 20, 19, 12, 24)]):   # three cables off the back of his monitor, streaming back
        im = blank(); d = ImageDraw.Draw(im)
        d.line([(sx, sy), (mx, my), (tx, ty)], fill=hx(CA[2]), width=2, joint='curve')
        over(cab, shade5(im, CA))
        setp(cab, [(tx - 1, ty), (tx, ty - 1)], CA[0])                                              # a plug at each end
        setp(cab, [(tx - 2, ty)], lk['light'] if i == 1 else CA[1])
    P['coat'] = a
    # ---------------- legs: baggy cargo trousers bunched over chunky sneakers
    for side, hip, knee, ank in (('b', (28, 40), (25, 48), (24, 54)), ('f', (37, 40), (40, 48), (40, 54))):
        im = blank(); d = ImageDraw.Draw(im); limb(d, hip, knee, 7, hx(PA[2])); a = shade5(im, PA)
        put(a, [(hip[0] + 2, hip[1] + 4), (hip[0] + 3, hip[1] + 4), (hip[0] + 2, hip[1] + 5), (hip[0] + 3, hip[1] + 5)], PA[3])   # a cargo pocket
        P[side + 'thigh'] = a
        im = blank(); d = ImageDraw.Draw(im); limb(d, knee, ank, 6, hx(PA[2]))
        d.polygon([(ank[0] - 4, ank[1] - 2), (ank[0] + 4, ank[1] - 2), (ank[0] + 4, ank[1] + 1), (ank[0] - 4, ank[1] + 1)], fill=hx(PA[2]))   # bunched at the ankle
        a = shade5(im, PA); put(a, [(ank[0] - 2, ank[1] - 1), (ank[0], ank[1]), (ank[0] + 2, ank[1] - 1)], PA[3])
        P[side + 'shin'] = a
        im = blank(); d = ImageDraw.Draw(im); x0 = ank[0] - 4                                       # a chunky white sneaker
        d.polygon([(x0, 52), (x0 + 6, 52), (x0 + 8, 54), (x0 + 11, 55), (x0 + 11, 58), (x0, 58)], fill=hx(SO[2]))
        a = shade5(im, SO)
        put(a, [(x, 58) for x in range(x0, x0 + 12)] + [(x, 57) for x in range(x0, x0 + 12)], lk['sole'])   # the thick purple sole
        put(a, [(x0 + 2, 54), (x0 + 3, 55), (x0 + 4, 54), (x0 + 5, 55)], SO[3])                     # laces
        put(a, [(x0 + 8, 56), (x0 + 9, 56)], 0xffffff)
        P[side + 'shoe'] = a
    # ---------------- back arm: the jacket sleeve pushed up, a white glove
    a = poly([(25, 22), (30, 23), (28, 31), (23, 31)], JA); P['bupper'] = a
    a = poly([(23, 30), (28, 30), (28, 35), (23, 35)], JA)
    line(a, (23, 34), (28, 34), JA[3], only=True)
    im2 = blank(); ImageDraw.Draw(im2).ellipse([23, 34, 28, 39], fill=hx(GV[2])); over(a, shade5(im2, GV))
    P['bfore'] = a
    # ---------------- torso: the dark shirt and tie under the open jacket with its tall collar
    a = blank_arr()
    over(a, poly([(29, 19), (37, 19), (39, 30), (38, 40), (28, 40), (27, 30)], SH))                 # the shirt
    over(a, poly([(32, 20), (34, 20), (35, 23), (34, 33), (33, 35), (32, 33), (31, 23)], TI))       # the tie
    setp(a, [(33, 21)], TI[0])
    over(a, poly([(26, 18), (31, 19), (31, 28), (30, 41), (26, 41), (25, 29)], JA))                 # the jacket's open fronts
    over(a, poly([(36, 19), (40, 18), (42, 29), (42, 41), (37, 41), (37, 29)], JA))
    over(a, poly([(25, 13), (29, 15), (31, 20), (26, 21)], JA)); over(a, poly([(37, 20), (40, 14), (43, 16), (41, 21)], JA))   # the tall collar
    line(a, (30, 21), (29, 40), JA[3], only=True); line(a, (37, 21), (38, 40), JA[3], only=True)    # the fronts' inner edges
    for y in (25, 31, 37): setp(a, [(39, y), (40, y)], TI[2])                                       # purple piping
    for x in range(26, 42): setp(a, [(x, 39)], SH[4])                                              # the belt
    setp(a, [(33, 39), (34, 39)], BZ[1])
    P['torso'] = a
    # ---------------- head: THE MONITOR - bezel, screen, globe, status light, a stub of antenna
    a = blank_arr()
    over(a, poly([(31, 19), (37, 19), (36, 22), (32, 22)], BZ))                                     # its neck / stand
    over(a, poly([(27, 5), (45, 4), (46, 18), (28, 19)], BZ))                                       # the case
    over(a, poly([(25, 7), (28, 6), (29, 18), (26, 17)], BZ))                                       # its deep back (an old CRT)
    for y in range(7, 17):
        for x in range(31, 44):
            edge = y in (7, 16) or x in (31, 43)
            setp(a, [(x, y)], SC[2] if edge else SC[1] if (x + y) % 5 else SC[0])                   # the screen, faint scanlines
    SCREEN[lk.get('screen_kind', 'globe')](a, lk)
    setp(a, [(44, 17), (43, 17)], lk['light']); setp(a, [(29, 17)], BZ[3])                          # status light, a vent
    for y in range(8, 16, 2): setp(a, [(26, y), (27, y)], BZ[3])                                    # vents in its back
    over(a, poly([(35, 4), (36, 4), (37, 1), (36, 0)], BZ)); setp(a, [(36, 0)], lk['light'])       # an antenna stub
    P['head'] = a
    P['hair'] = cab
    # ---------------- front arm: the jacket sleeve, a white glove
    a = poly([(36, 22), (41, 22), (43, 30), (39, 31)], JA); P['fupper'] = a
    a = poly([(40, 29), (44, 30), (45, 26), (42, 25)], JA)
    line(a, (42, 26), (44, 29), JA[3], only=True)
    P['ffore'] = a
    P['mic'] = blank_arr()
    im = blank(); ImageDraw.Draw(im).ellipse([42, 23, 47, 28], fill=hx(GV[2])); a = shade5(im, GV)
    put(a, [(43, 25), (44, 25), (45, 25)], GV[3]); P['ffist'] = a
    P['can'] = blank_arr()
    if lk.get('touch'): TOUCH[lk['touch']](P, lk)
    return P


def composite(P, hide=('can',)):
    """All his parts layered in ORDER (previews and the rig's base picture)."""
    out = np.zeros((64, 64, 4), np.uint8)
    for n in ORDER:
        if n in hide or n not in P: continue
        m = P[n][..., 3] > 0; out[m] = P[n][m]
    return out


if __name__ == '__main__':
    import sys
    outp = sys.argv[1] if len(sys.argv) > 1 else 'webw_preview.png'
    row = []
    for v in LOOKS:
        VARIANT = v; globals()['VARIANT'] = v
        parts = draw_parts(); c = np.zeros((64, 64, 4), np.uint8)
        for n in ORDER:
            if n == 'can' or n not in parts: continue
            m = parts[n][..., 3] > 0; c[m] = parts[n][m]
        bg = Image.new('RGBA', (64, 64), (34, 26, 52, 255)); bg.alpha_composite(Image.fromarray(c)); row.append(bg.resize((320, 320), Image.NEAREST))
    out = Image.new('RGBA', (320 * len(row), 320)); [out.paste(r, (i * 320, 0)) for i, r in enumerate(row)]; out.save(outp); print('wrote', outp)

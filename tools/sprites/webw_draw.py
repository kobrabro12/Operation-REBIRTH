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
        light=0x7aff9a),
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
    globe(a, 37, 11.5, 3.6, GL)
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

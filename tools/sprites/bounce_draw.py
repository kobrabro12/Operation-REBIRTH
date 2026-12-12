"""BOUNCE - drawn from Ozzbit Games' free "male hero template" (the art pack Mason picked; its licence asks for the credit
"Ozzbit Games", which is in the game's credits / the fighter's dossier). The template is a 20x32 mannequin with a
handful of animations; here he is redrawn at fighter size, part by part on NU's joints (nu_draw RIG), so trio_moves.py
can pose him through every move: a big round cyan head with one square black eye, a green top, a salmon front arm
and a magenta back arm, light-blue front leg and a navy back leg - flat colours, a one-pixel black outline, no shading
(the template's look). Nothing in his hands (`mic` blank) - the game draws his platforms, pads and walls.

Every part is a 64x64 layer facing right, feet on row 58. draw_parts() returns {name: RGBA array}.
"""
import numpy as np
from PIL import Image, ImageDraw
from nu_draw import blank, limb, hx, ORDER as NU_ORDER, RIG as NU_RIG

VARIANT = 'default'
ORDER = list(NU_ORDER)
RIG = dict(NU_RIG)

# the template's own colours (sampled from its sheets): head, eye, top, front arm, back arm (+ its dark), front leg, back leg
LOOKS = {
    'default': dict(head=0x66becb, eye=0x000000, top=0x78a66c, farm=0xd77e7e, barm=0xa94277, bdark=0x5c2c4f, fleg=0x5489b1, bleg=0x283584, line=0x000000),
}
VARIANTS = {k: {} for k in LOOKS}


def L():
    """The current look."""
    return LOOKS.get(VARIANT, LOOKS['default'])


def flat(img, col):
    """The template's look: the shape filled with one flat colour and a one-pixel black outline round its edge (pixels
    already painted another colour inside it are kept)."""
    a = np.array(img); solid = a[..., 3] > 0
    er = solid.copy()
    er[1:, :] &= solid[:-1, :]; er[:-1, :] &= solid[1:, :]; er[:, 1:] &= solid[:, :-1]; er[:, :-1] &= solid[:, 1:]
    out = np.zeros_like(a); c = hx(col); k = hx(L()['line'])
    out[solid] = c; out[solid & ~er] = k
    return out


def shape(draw_fn, col):
    """A part: `draw_fn(d)` draws its silhouette, then it's filled flat and outlined."""
    im = blank(); d = ImageDraw.Draw(im); draw_fn(d); return flat(im, col)


def setp(a, pts, c):
    """Sets pixels."""
    for (x, y) in pts:
        if 0 <= y < 64 and 0 <= x < 64: a[int(y), int(x)] = hx(c)


def draw_parts():
    """BOUNCE, part by part (see the top of the file)."""
    lk = L(); P = {}
    # legs: thick straight jeans legs, a blunt foot at the bottom (the template has no shoes)
    for side, hip, knee, ank, col in (('b', (28, 40), (25, 48), (24, 54), lk['bleg']), ('f', (37, 40), (40, 48), (40, 54), lk['fleg'])):
        P[side + 'thigh'] = shape(lambda d: limb(d, hip, knee, 8, (255, 255, 255, 255)), col)
        P[side + 'shin'] = shape(lambda d: limb(d, knee, ank, 7, (255, 255, 255, 255)), col)
        x0 = ank[0] - 4
        P[side + 'shoe'] = shape(lambda d: d.polygon([(x0, 52), (x0 + 7, 52), (x0 + 9, 55), (x0 + 9, 58), (x0, 58)], fill=(255, 255, 255, 255)), col)
    # back arm: magenta, hanging by his side, a darker hand
    P['bupper'] = shape(lambda d: limb(d, (27, 24), (25, 31), 8, (255, 255, 255, 255)), lk['barm'])
    a = shape(lambda d: limb(d, (25, 31), (25, 37), 7, (255, 255, 255, 255)), lk['barm'])
    setp(a, [(24, 37), (25, 37), (24, 38)], lk['bdark'])
    P['bfore'] = a
    # torso: the green top, a plain block with rounded shoulders
    P['torso'] = shape(lambda d: d.rounded_rectangle([26, 19, 40, 41], 3, fill=(255, 255, 255, 255)), lk['top'])
    # head: the big round cyan head, one square black eye toward the front
    a = shape(lambda d: d.rounded_rectangle([26, 4, 41, 20], 6, fill=(255, 255, 255, 255)), lk['head'])   # (a rounded block, like the template's)
    for y in range(10, 13):
        for x in range(36, 39): a[y, x] = hx(lk['eye'])
    P['head'] = a
    P['hair'] = np.zeros((64, 64, 4), np.uint8)
    # front arm: salmon, upper arm down, forearm up, a darker knuckle
    P['fupper'] = shape(lambda d: limb(d, (38, 24), (41, 31), 8, (255, 255, 255, 255)), lk['farm'])
    P['ffore'] = shape(lambda d: limb(d, (42, 31), (44, 27), 7, (255, 255, 255, 255)), lk['farm'])
    P['mic'] = np.zeros((64, 64, 4), np.uint8)
    a = shape(lambda d: d.ellipse([41, 23, 47, 29], fill=(255, 255, 255, 255)), lk['farm'])
    setp(a, [(43, 27)], lk['bdark'])
    P['ffist'] = a
    P['can'] = np.zeros((64, 64, 4), np.uint8)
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
    outp = sys.argv[1] if len(sys.argv) > 1 else 'bounce_preview.png'
    c = composite(draw_parts())
    bg = Image.new('RGBA', (64, 64), (60, 60, 70, 255)); bg.alpha_composite(Image.fromarray(c)); bg.resize((320, 320), Image.NEAREST).save(outp); print('wrote', outp)

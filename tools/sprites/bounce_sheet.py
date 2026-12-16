#!/usr/bin/env python3
"""BOUNCE's sprite sheets, built from his ORIGINAL sprite sheet: Ozzbit Games' free "male hero template"
(tools/sprites/art/bounce/male_hero_template.png - credit "Ozzbit Games", personal / non-commercial use, modifications
allowed: art/bounce/LICENSE.txt).

Idle, walk / run, jump, fall and the plank combo are the template's own frames, pixel for pixel. Every other pose is
made FROM those frames: each frame is cut into its body parts by colour (the template gives every part its own flat
colour: cyan head, green top, salmon front arm, magenta back arm, blue legs), parts are turned about their joints /
moved, his props (plank, springs, boxing gloves, pogo stick) are drawn in the same flat-colour style, and the black
1 px outline is put back round every part the way the template draws it. Whole-body spins use RotSprite (scale2x x3,
turn, sample) so the pixels stay pixels. Everything is drawn at the template's size, then doubled (nearest) - his
pixels are 2x2 in the game.

    python3 tools/sprites/bounce_sheet.py            -> public/assets/fighters/bounce/*.png + src/fighters/bnMoves.js
    python3 tools/sprites/bounce_sheet.py --preview DIR   (also writes a big contact sheet per move)
"""
import json, math, os, sys
import numpy as np
from PIL import Image, ImageDraw
from scipy.ndimage import binary_dilation

ROOT = os.path.dirname(os.path.dirname(os.path.dirname(os.path.abspath(__file__))))
SRC = os.path.join(ROOT, 'tools/sprites/art/bounce/male_hero_template.png')
OUT = os.path.join(ROOT, 'public/assets/fighters/bounce')
JS = os.path.join(ROOT, 'src/fighters/bnMoves.js')
SCALE = 2
FOOT = (64, 80)                     # the template's feet (x centre, ground row) in every 128x128 frame
STRIP = (28, 28, 48, 4)             # strips: px left / right of the feet, above / below them (native)
MOVE = (36, 56, 76, 20)             # moves: the same, with room for planks, springs and gloves
PER_ROW = 22

# the template's colours -> body parts (and the plank / slash of its combo)
INK = (0, 0, 0)
PART_OF = {(102, 190, 203): 'head', (120, 166, 108): 'top', (215, 126, 126): 'farm', (225, 125, 125): 'farm',
           (169, 66, 119): 'barm', (92, 44, 79): 'barm', (84, 137, 177): 'fleg', (40, 53, 132): 'bleg',
           (166, 252, 219): 'blade', (255, 255, 255): 'slash'}
# his props, in the same flat style: the combo's blade becomes a springy PLANK (wood), springs are steel
WOOD, WOOD_D, WOOD_L = (222, 168, 98), (160, 104, 58), (246, 206, 140)
STEEL, STEEL_D = (206, 212, 226), (120, 128, 150)
GLOVE, GLOVE_D, CUFF = (232, 72, 72), (160, 38, 52), (255, 255, 255)
CYAN, WHITE = (102, 190, 203), (255, 255, 255)
# back to front
Z = ['barm', 'bleg', 'fleg', 'top', 'head', 'farm']

SHEET = np.array(Image.open(SRC).convert('RGBA'))
ROW = {'idle': 1, 'walk': 2, 'run': 3, 'jump': 4, 'fall': 5, 'floop': 6, 'combo': 7, 'cend': 8}


def frame(name, i):
    """One 128x128 frame of the template (RGBA array)."""
    r = ROW[name]
    return SHEET[r * 128:(r + 1) * 128, i * 128:(i + 1) * 128].copy()


def hull_fill(mask):
    """A part's mask with its holes filled to its convex hull (the head and top are round boxes: what another part
    hid of them comes back when that part moves)."""
    ys, xs = np.nonzero(mask)
    if len(xs) < 3:
        return mask
    pts = sorted(set(zip(xs.tolist(), ys.tolist())))
    def cross(o, a, b): return (a[0] - o[0]) * (b[1] - o[1]) - (a[1] - o[1]) * (b[0] - o[0])
    lo, up = [], []
    for p in pts:
        while len(lo) >= 2 and cross(lo[-2], lo[-1], p) <= 0: lo.pop()
        lo.append(p)
    for p in reversed(pts):
        while len(up) >= 2 and cross(up[-2], up[-1], p) <= 0: up.pop()
        up.append(p)
    poly = lo[:-1] + up[:-1]
    im = Image.new('L', (mask.shape[1], mask.shape[0]), 0)
    ImageDraw.Draw(im).polygon([(x, y) for x, y in poly], fill=1, outline=1)
    return mask | (np.array(im) > 0)


class Doll:
    """A template frame cut into parts (colour layers, no outline), to be posed and drawn again."""

    def __init__(self, name, i, keep_blade=False):
        f = frame(name, i)
        rgb = [tuple(p) for p in f[..., :3].reshape(-1, 3)]
        a = f[..., 3].reshape(-1) > 0
        self.layers = {}
        for k in Z + ['blade', 'slash']:
            self.layers[k] = np.zeros((128, 128, 4), np.uint8)
        for idx, (c, on) in enumerate(zip(rgb, a)):
            if not on: continue
            p = PART_OF.get(c)
            if p is None: continue
            y, x = divmod(idx, 128)
            self.layers[p][y, x] = (*c, 255)
        for k in ('head', 'top'):                                    # fill what the arms hid
            L = self.layers[k]; m = L[..., 3] > 0
            if m.any():
                col = tuple(L[m][0][:3]); full = hull_fill(m)
                L[full & ~m] = (*col, 255)
        if not keep_blade:
            self.layers['blade'][:] = 0; self.layers['slash'][:] = 0
        else:
            self.plankify()
        self.props = []        # (z, layer, outline?)
        self.order = list(Z)

    def plankify(self):
        """The combo's glowing blade becomes his PLANK: wood with a light top edge."""
        L = self.layers['blade']; m = L[..., 3] > 0
        if not m.any(): return
        L[m] = (*WOOD, 255)
        up = m & ~np.roll(m, 1, axis=0)
        L[up] = (*WOOD_L, 255)

    def joint(self, part):
        """Where a part meets the body - the point it turns about: an arm's shoulder (its pixel nearest the top of the
        torso), a leg's hip (nearest the bottom of the torso), the head's neck."""
        m = self.layers[part][..., 3] > 0
        t = self.layers['top'][..., 3] > 0
        if not m.any() or not t.any(): return FOOT
        ty, tx = np.nonzero(t)
        cx = tx.mean()
        target = {'farm': (cx + 1, ty.min() + 2), 'barm': (cx - 1, ty.min() + 2), 'fleg': (cx + 1, ty.max()),
                  'bleg': (cx - 1, ty.max()), 'head': (cx, ty.min())}.get(part, (cx, ty.mean()))
        ys, xs = np.nonzero(m)
        d = (xs - target[0]) ** 2 + (ys - target[1]) ** 2
        j = np.argsort(d)[:3]
        return xs[j].mean() + 0.5, ys[j].mean() + 0.5

    def rot(self, part, deg, pivot=None):
        """Turns one part `deg` degrees (clockwise on screen, + = forward-and-down for an arm held out) about its joint."""
        px, py = pivot or self.joint(part)
        self.layers[part] = rotsprite(self.layers[part], deg, (px, py))
        return self

    def mv(self, part, dx, dy):
        """Moves one part (whole pixels)."""
        self.layers[part] = shift(self.layers[part], dx, dy)
        return self

    def hide(self, *parts):
        for p in parts: self.layers[p][:] = 0
        return self

    def prop(self, layer, z='front', outline=True):
        """Adds a drawn prop: z = 'front' (over everything), 'back' (behind everything) or a part it goes just behind."""
        self.props.append((z, layer, outline))
        return self

    def render(self):
        """The doll drawn: every part (and prop) in order, each with the template's 1 px black outline round it."""
        seq = []
        for z, L, o in self.props:
            if z == 'back': seq.append((L, o))
        for k in self.order + ['blade']:
            for z, L, o in self.props:
                if z == k: seq.append((L, o))
            seq.append((self.layers[k], True))
        for z, L, o in self.props:
            if z == 'front': seq.append((L, o))
        img = np.zeros((128, 128, 4), np.uint8)
        k4 = np.array([[0, 1, 0], [1, 1, 1], [0, 1, 0]], bool)
        for L, o in seq:
            m = L[..., 3] > 0
            if not m.any(): continue
            if o:
                ring = binary_dilation(m, k4) & ~m
                img[ring] = (0, 0, 0, 255)
            img[m] = L[m]
        s = self.layers['slash']; m = s[..., 3] > 0; img[m] = s[m]      # the slash arcs: no outline, on top (as drawn)
        return img


# ---------------------------------------------------------------- pixel tools
def shift(L, dx, dy):
    """A layer moved by whole pixels (what falls off the edge is lost)."""
    out = np.zeros_like(L)
    h, w = L.shape[:2]
    ys = slice(max(0, dy), min(h, h + dy)); yd = slice(max(0, -dy), min(h, h - dy))
    xs = slice(max(0, dx), min(w, w + dx)); xd = slice(max(0, -dx), min(w, w - dx))
    out[ys, xs] = L[yd, xd]
    return out


def scale2x(a):
    """EPX / Scale2x: doubles pixel art keeping its edges (RotSprite's first step)."""
    h, w = a.shape[:2]
    p = np.pad(a, ((1, 1), (1, 1), (0, 0)), mode='edge')
    B, D, E, F, H = p[:-2, 1:-1], p[1:-1, :-2], p[1:-1, 1:-1], p[1:-1, 2:], p[2:, 1:-1]
    eq = lambda u, v: np.all(u == v, axis=-1)
    e0 = np.where((eq(D, B) & ~eq(B, F) & ~eq(D, H))[..., None], D, E)
    e1 = np.where((eq(B, F) & ~eq(B, D) & ~eq(F, H))[..., None], F, E)
    e2 = np.where((eq(D, H) & ~eq(D, B) & ~eq(H, F))[..., None], D, E)
    e3 = np.where((eq(H, F) & ~eq(D, H) & ~eq(B, F))[..., None], F, E)
    out = np.zeros((h * 2, w * 2, a.shape[2]), a.dtype)
    out[0::2, 0::2], out[0::2, 1::2], out[1::2, 0::2], out[1::2, 1::2] = e0, e1, e2, e3
    return out


def rotsprite(L, deg, pivot):
    """RotSprite: scale2x three times, turn `deg` about `pivot` (nearest), sample back down - pixels stay pixels."""
    if abs(deg) < 0.01: return L
    big = scale2x(scale2x(scale2x(L)))
    H, W = big.shape[:2]
    a = math.radians(deg); c, s = math.cos(a), math.sin(a)
    out = np.zeros_like(L)
    yy, xx = np.mgrid[0:L.shape[0], 0:L.shape[1]]
    X = xx + 0.5 - pivot[0]; Y = yy + 0.5 - pivot[1]
    sx = (c * X + s * Y + pivot[0]) * 8; sy = (-s * X + c * Y + pivot[1]) * 8
    ix, iy = np.floor(sx).astype(int), np.floor(sy).astype(int)
    ok = (ix >= 0) & (ix < W) & (iy >= 0) & (iy < H)
    out[ok] = big[iy[ok], ix[ok]]
    return out


def turn(img, deg, pivot=(64, 62)):
    """A whole drawn frame turned (spins, somersaults, leans)."""
    return rotsprite(img, deg, pivot)


def canvas():
    return Image.new('RGBA', (128, 128), (0, 0, 0, 0))


def arr(im):
    return np.array(im)


# ---------------------------------------------------------------- his props, drawn in the template's style
def plank_layer(x1, y1, x2, y2, th=3):
    """His PLANK from (x1,y1) to (x2,y2): wood, a light top edge, two bolt holes."""
    im = canvas(); d = ImageDraw.Draw(im)
    d.line([(x1, y1), (x2, y2)], fill=WOOD, width=th)
    L = arr(im); m = L[..., 3] > 0
    up = m & ~np.roll(m, 1, axis=0); L[up] = (*WOOD_L, 255)
    for t in (0.25, 0.75):
        bx, by = round(x1 + (x2 - x1) * t), round(y1 + (y2 - y1) * t)
        if m[by, bx]: L[by, bx] = (*WOOD_D, 255)
    return L


def spring_layer(x1, y1, x2, y2, coils=None, r=2):
    """A steel coil spring from (x1,y1) to (x2,y2): a zig-zag of coils, black under (3 px) and steel on top (1 px),
    the coils' back halves a darker steel - its own outline, so it isn't outlined again."""
    im = canvas(); d = ImageDraw.Draw(im)
    ln = math.hypot(x2 - x1, y2 - y1)
    if ln < 1: return arr(im)
    ux, uy = (x2 - x1) / ln, (y2 - y1) / ln; nx, ny = -uy, ux
    n = coils or max(2, int(ln / 3))
    pts = [(x1, y1)]
    for i in range(1, n + 1):
        t = (i - 0.5) / n; sgn = 1 if i % 2 else -1
        pts.append((x1 + ux * ln * t + nx * r * sgn, y1 + uy * ln * t + ny * r * sgn))
    pts.append((x2, y2))
    P = [(round(px), round(py)) for px, py in pts]
    d.line(P, fill=INK, width=3)
    for i in range(len(P) - 1):
        d.line([P[i], P[i + 1]], fill=STEEL if i % 2 == 0 else STEEL_D, width=1)
    return arr(im)


def glove_layer(cx, cy, r=4, face=1):
    """A red boxing glove at (cx, cy), facing `face` (1 = right): a darker underside, a shine, a white cuff behind it
    and the thumb's seam."""
    im = canvas(); d = ImageDraw.Draw(im)
    d.ellipse([cx - r, cy - r, cx + r, cy + r], fill=GLOVE)
    d.chord([cx - r, cy - r, cx + r, cy + r], 20, 160, fill=GLOVE_D)
    d.ellipse([cx - r + 1, cy - r + 1, cx + r - 1, cy + r - 2], fill=GLOVE)
    cxx = cx - face * r
    d.rectangle([min(cxx, cxx - face * 2), cy - r + 2, max(cxx, cxx - face * 2), cy + r - 2], fill=CUFF)
    d.line([(cxx - face * 1, cy - r + 2), (cxx - face * 1, cy + r - 2)], fill=(200, 204, 216))
    L = arr(im)
    for k in range(r - 1): L[cy + 1, cx - face * (r - 2) + face * k] = (*GLOVE_D, 255)      # the thumb's seam
    L[cy - r + 2, cx + face * (r - 3)] = (255, 170, 160, 255); L[cy - r + 2, cx + face * (r - 2)] = (255, 170, 160, 255)
    return L


def pogo_layer(x, top, bottom):
    """His POGO STICK: handlebar at `top`, steel pole, foot pegs, a spring and a rubber tip at `bottom`."""
    im = canvas(); d = ImageDraw.Draw(im)
    d.line([(x - 4, top), (x + 4, top)], fill=GLOVE, width=2)                     # handlebar grips
    d.line([(x, top), (x, bottom - 9)], fill=STEEL, width=2)                       # pole
    d.line([(x - 4, bottom - 9), (x + 4, bottom - 9)], fill=STEEL_D, width=2)      # foot pegs
    L = arr(im)
    S = spring_layer(x, bottom - 8, x, bottom - 2, coils=3, r=2); m = S[..., 3] > 0; L[m] = S[m]
    im2 = Image.fromarray(L); d2 = ImageDraw.Draw(im2)
    d2.rectangle([x - 1, bottom - 2, x + 1, bottom], fill=(40, 40, 52))           # rubber tip
    return arr(im2)


def slash_layer(cx, cy, r0, r1, a0, a1, w=3):
    """A white crescent slash arc (the template draws its slashes white, no outline): centre, radii, angles (deg)."""
    im = canvas(); d = ImageDraw.Draw(im)
    for k in range(w):
        rr = r1 - k
        d.arc([cx - rr, cy - rr, cx + rr, cy + rr], a0 + k * 6, a1 - k * 6, fill=WHITE, width=1)
    return arr(im)


def lines_layer(segs, col=WHITE):
    """Speed lines / small strokes (no outline)."""
    im = canvas(); d = ImageDraw.Draw(im)
    for s in segs: d.line(s, fill=col, width=1)
    return arr(im)


def sparks_layer(pts, col=CYAN):
    im = canvas(); L = arr(im)
    for x, y in pts: L[y, x] = (*col, 255)
    return L


# ---------------------------------------------------------------- poses
def orig(name, i):
    """A template frame exactly as drawn (the plank recoloured from the blade)."""
    return plank_orig(name, i) if name in ('combo', 'cend') else frame(name, i)


def plank_orig(name, i):
    """A combo frame, pixel for pixel, with the blade's mint recoloured to his plank's wood."""
    f = frame(name, i)
    m = (f[..., 0] == 166) & (f[..., 1] == 252) & (f[..., 2] == 219)
    f[m] = (*WOOD, 255)
    up = m & ~np.roll(m, 1, axis=0); f[up] = (*WOOD_L, 255)
    return f


def doll(name, i):
    return Doll(name, i)


def off(img, dx, dy):
    return shift(img, dx, dy)


def squash(img, sy):
    """Squash / stretch from the feet (nearest): a springy body."""
    if abs(sy - 1) < 0.01: return img
    h = img.shape[0]; out = np.zeros_like(img)
    for y in range(h):
        src = FOOT[1] - (FOOT[1] - y - 0.5) / sy
        sy_i = int(math.floor(src))
        if 0 <= sy_i < h: out[y] = img[sy_i]
    return out


def arm_out(d, deg_f=None, deg_b=None):
    if deg_f is not None: d.rot('farm', deg_f)
    if deg_b is not None: d.rot('barm', deg_b)
    return d


def hand(d, part='farm'):
    """The far end of an arm (its fist) - where a prop is held."""
    L = d.layers[part]; m = L[..., 3] > 0
    jx, jy = d.joint(part)
    ys, xs = np.nonzero(m)
    k = np.argmax((xs - jx) ** 2 + (ys - jy) ** 2)
    return int(xs[k]), int(ys[k])


def glove_punch(ext, base=('idle', 0), lift=0, big=False, coils=None, aim=0, guard=True):
    """SPRING GLOVE: his lead arm (the far, magenta one - his shoulder on the side he faces) straight out, the near arm
    up in a guard, and a coil spring from his fist out `ext` px to a boxing glove."""
    d = doll(*base)
    d.rot('barm', -92 + aim)
    if guard: d.rot('farm', -70)
    hx, hy = hand(d, 'barm')
    a = math.radians(aim)
    r = 6 if big else 4
    gx, gy = round(hx + r - 1 + ext * math.cos(a)), round(hy + lift + ext * math.sin(a))
    if ext > 2: d.prop(spring_layer(hx + 1, hy, gx - r + 1, gy, coils=coils, r=2 if not big else 3), 'front', outline=False)
    d.prop(glove_layer(gx, gy, r), 'front')
    return d.render()


def up_spring(ext, base=('idle', 0), big=False):
    """SPRING HAT (up tilt): a jack-in-the-box spring pops out of his head with a glove on top."""
    d = doll(*base)
    hm = d.layers['head'][..., 3] > 0; ys, xs = np.nonzero(hm); top = ys.min(); cx = int(round(xs.mean()))
    r = 5 if big else 4
    if ext > 1: d.prop(spring_layer(cx, top - 1, cx, top - ext + r, coils=max(2, ext // 3), r=2), 'back', outline=False)
    d.prop(glove_layer(cx, top - ext, r), 'front')
    return d.render()


def strip(name, idxs):
    return [orig(name, i) for i in idxs]


def curled(deg, base=('run', 7)):
    """Balled up (the run's tucked frame), turned `deg`."""
    return turn(frame(*base) if base[0] not in ('combo', 'cend') else plank_orig(*base), deg, pivot=(63, 66))


def floor_spring(img, ext, x=64):
    """A spring under his feet: he stands on it `ext` px up (drawn behind him)."""
    out = off(img, 0, -ext)
    if ext > 1:
        S = spring_layer(x, 80 - ext + 1, x, 79, coils=max(2, ext // 2), r=3)
        m = (S[..., 3] > 0) & (out[..., 3] == 0); out[m] = S[m]
    return out


def compose(*layers):
    """Draws layers over each other (each an RGBA array); outlined props first through `outlined`."""
    out = np.zeros((128, 128, 4), np.uint8)
    for L in layers:
        m = L[..., 3] > 0; out[m] = L[m]
    return out


def outlined(L):
    """A prop layer with the template's 1 px outline."""
    out = np.zeros_like(L); m = L[..., 3] > 0
    ring = binary_dilation(m, np.array([[0, 1, 0], [1, 1, 1], [0, 1, 0]], bool)) & ~m
    out[ring] = (0, 0, 0, 255); out[m] = L[m]
    return out


def flipx(img, about=64):
    return shift(img[:, ::-1], 2 * about - 128 + 1, 0)


# ---------------------------------------------------------------- the moves (pose, hold) - all at STEP ticks a frame
def moves():
    M = {}
    I0 = frame('idle', 0)
    crouch = frame('jump', 0)
    tall = frame('jump', 1)
    yarms = frame('floop', 0)

    # JAB - PLANK SWIPE: the template's own combo, a plank in his hands (2 ticks a frame)
    M['jab'] = (2, [(doll('idle', 0).rot('farm', 40).render(), 1)] + [(plank_orig('combo', i), 2) for i in range(3)] + [(plank_orig('cend', i), 2) for i in range(4)])

    # FTILT - SPRING GLOVE: a boxing glove on a spring shot straight out of his fist
    M['ftilt'] = (2, [(glove_punch(0), 2), (glove_punch(10), 1), (glove_punch(22), 3), (glove_punch(16), 1), (glove_punch(8), 1), (glove_punch(0), 2), (I0, 1)])

    # UTILT - SPRING HAT: a jack-in-the-box spring pops out of his head
    M['utilt'] = (2, [(squash(I0, 0.9), 2), (up_spring(8), 1), (up_spring(20), 3), (up_spring(14), 1), (up_spring(6), 2), (I0, 2)])

    # DTILT - LOW PLANK: down low, the plank swept along the floor (the combo's low frame)
    low = plank_orig('combo', 2)
    M['dtilt'] = (2, [(squash(plank_orig('cend', 0), 0.9), 2), (low, 3), (plank_orig('cend', 0), 2), (plank_orig('cend', 3), 2), (I0, 2)])

    # DASH ATTACK - PLANK SURF: he jumps onto his plank and surfs into them
    def surf(dy=0, lines=True):
        d = doll('run', 3)
        img = off(d.render(), 0, -3 + dy)
        P = outlined(plank_layer(48, 80, 82, 80, th=3))
        ln = lines_layer([(30, 70, 42, 70), (34, 60, 44, 60), (28, 76, 40, 76)]) if lines else np.zeros_like(P)
        return compose(ln, P, img)
    M['dashAttack'] = (2, [(crouch, 2), (surf(-2), 2), (surf(0), 4), (surf(-1), 4), (surf(0), 3), (squash(I0, 0.92), 2)])

    # FSMASH - MEGA SPRING GLOVE: wound back, then a BIG glove on a long spring
    def wind_glove():
        d = doll('idle', 0).rot('barm', 50).rot('farm', -60)
        hx, hy = hand(d, 'barm'); d.prop(glove_layer(hx - 2, hy, 6, 1), 'barm')
        return squash(d.render(), 0.94)
    wind = wind_glove()
    M['fsmash'] = (2, [(wind, 4), (squash(wind, 0.92), 4), (glove_punch(14, big=True), 1), (glove_punch(34, big=True, coils=11), 4), (glove_punch(28, big=True, coils=10), 2), (glove_punch(14, big=True), 2), (glove_punch(0, big=True), 3), (I0, 3)])

    # USMASH - JACK-IN-THE-BOX: crouched on a spring, then sprung straight up, arms flung up
    M['usmash'] = (2, [(crouch, 4), (squash(crouch, 0.88), 3), (floor_spring(tall, 8), 1), (floor_spring(yarms, 16), 4), (floor_spring(yarms, 12), 2), (floor_spring(tall, 6), 3), (floor_spring(I0, 2), 2), (I0, 3)])

    # DSMASH - DOUBLE SPRING: stomps, and a spring with a glove pops out of the ground on BOTH sides
    def dsm(ext):
        d = doll('jump', 0).render()
        out = np.zeros((128, 128, 4), np.uint8)
        for side in (1, -1):
            x = 64 + side * (14 + ext)
            S = spring_layer(64 + side * 8, 79, x - side * 3, 75, coils=max(2, ext // 3), r=2) if ext > 0 else None
            G = outlined(glove_layer(x, 74, 4, side))
            for L in ([S] if S is not None else []) + [G]:
                m = L[..., 3] > 0; out[m] = L[m]
        m = d[..., 3] > 0; out[m] = d[m]
        return out
    M['dsmash'] = (2, [(frame('jump', 1), 4), (squash(crouch, 0.85), 4), (dsm(4), 1), (dsm(16), 4), (dsm(12), 2), (dsm(6), 2), (crouch, 3), (I0, 2)])

    # NAIR - SPRING BALL: balled up, a full spin
    M['nair'] = (2, [(curled(0), 1)] + [(curled(a), 1) for a in (45, 90, 135, 180, 225, 270, 315, 360)] + [(frame('jump', 4), 3)])

    # FAIR - PLANK CHOP: the combo swung over his head and down in front
    M['fair'] = (2, [(turn(plank_orig('cend', 3), -30), 2)] + [(turn(plank_orig('combo', i), -20 + i * 10), 2) for i in range(3)] + [(turn(plank_orig('cend', i), 10), 1) for i in range(4)] + [(frame('jump', 4), 1)])

    # BAIR - MULE KICK: both legs shot out behind him
    def mule(k):
        d = doll('jump', 3)
        d.rot('fleg', 70 * k).rot('bleg', 85 * k)
        img = d.render()
        if k >= 1: img = compose(lines_layer([(30, 66, 40, 70), (28, 72, 38, 74)]), img)
        return img
    M['bair'] = (2, [(mule(0), 2), (mule(0.5), 1), (mule(1), 3), (mule(0.7), 2), (mule(0.3), 2), (frame('jump', 4), 2)])

    # UAIR - SPRING CLAP: arms flung up through a slash over his head
    M['uair'] = (2, [(frame('fall', 0), 2), (compose(frame('floop', 1), slash_layer(64, 46, 10, 14, 200, 340)), 2), (compose(frame('floop', 2), slash_layer(64, 44, 10, 14, 220, 320)), 3), (frame('floop', 0), 3), (frame('jump', 4), 2)])

    # DAIR - POGO STOMP: a pogo stick under him, driven down (he bounces off whoever it hits)
    def pogo(dy):
        d = doll('jump', 1).rot('farm', -20).rot('barm', 20)
        img = d.render()
        P = outlined(pogo_layer(64, 66, 94 + dy))
        return compose(P, img)
    M['dair'] = (2, [(frame('jump', 0), 2), (pogo(-6), 2), (pogo(0), 6), (pogo(0), 3), (frame('jump', 4), 4)])

    # GRAB - SPRING HAND: a short spring out of his fist, the glove open to grab
    M['grab'] = (2, [(glove_punch(0), 2), (glove_punch(12), 3), (glove_punch(6), 3), (glove_punch(0), 3), (I0, 2)])
    M['holding'] = (2, [(glove_punch(4), 6), (glove_punch(5), 6)], True)
    M['throw_forward'] = (2, [(glove_punch(6), 2), (glove_punch(20), 4), (glove_punch(0), 3)])
    M['throw_back'] = (2, [(flipx(glove_punch(6)), 3), (flipx(glove_punch(18)), 3), (I0, 3)])
    M['throw_up'] = (2, [(crouch, 3), (up_spring(18), 4), (I0, 2)])
    M['throw_down'] = (2, [(squash(crouch, 0.85), 4), (crouch, 3), (I0, 2)])

    # being hit, shielding, held, hanging on a ledge
    M['hitstun'] = (2, [(turn(frame('fall', 0), -18), 4), (turn(frame('fall', 1), -12), 4)], True)
    M['shield'] = (2, [(crouch, 12)], True)
    M['grabbed'] = (2, [(turn(frame('fall', 1), -10), 4), (turn(frame('fall', 1), -6), 4)], True)
    M['ledge'] = (2, [(yarms, 6), (frame('floop', 1), 6)], True)

    # NEUTRAL B - PLANK FLING: the plank swung back, then flung (it leaves his hands)
    def windp():
        d = doll('idle', 0).rot('farm', 120)
        hx, hy = hand(d)
        d.prop(plank_layer(hx - 2, hy - 14, hx + 2, hy + 4), 'barm')
        return d.render()
    fling = doll('combo', 0).render()                                # the swing with empty hands: the plank is flying
    M['neutralB'] = (2, [(windp(), 4), (squash(windp(), 0.94), 3), (fling, 3), (compose(fling, lines_layer([(80, 50, 92, 46), (82, 56, 94, 54)])), 3), (doll('cend', 2).render(), 2), (doll('cend', 3).render(), 2)])

    # SIDE B - SPRING WALL: both hands slapped forward - the wall springs up
    push = doll('jump', 2).rot('farm', -40).rot('barm', -30).render()
    M['sideB'] = (2, [(doll('idle', 0).rot('farm', 50).render(), 3), (push, 4), (push, 4), (doll('jump', 2).render(), 4)])

    # UP B - SPRING LEDGE: crouched on a spring, sprung up, arms up
    M['upb'] = (2, [(floor_spring(crouch, 3), 3), (floor_spring(tall, 10), 2), (tall, 3), (yarms, 4), (frame('floop', 1), 4), (frame('floop', 2), 4)])

    # DOWN B - TRAMPOLINE: knees up, stamp
    M['downB'] = (2, [(frame('jump', 4), 3), (squash(crouch, 0.9), 2), (crouch, 4), (tall, 4)])

    # the rebound somersault
    M['flip'] = (2, [(curled(a), 1) for a in (0, 45, 90, 135, 180, 225, 270, 315)] + [(frame('jump', 4), 2), (frame('jump', 5), 2)])

    # LIMIT - BOUNCE HOUSE: balled up, spinning (loops)
    M['limit'] = (2, [(curled(a), 1) for a in (0, 45, 90, 135, 180, 225, 270, 315)], True)

    # TAUNT - BOING!: three springy hops, then TA-DA
    M['taunt'] = (2, [(squash(I0, 0.88), 2), (off(tall, 0, -6), 2), (squash(crouch, 0.95), 2), (off(tall, 0, -10), 2), (crouch, 2), (off(tall, 0, -14), 2), (crouch, 2),
                      (doll('jump', 2).rot('farm', -60).rot('barm', -50).render(), 8), (doll('jump', 2).rot('farm', -70).rot('barm', -60).render(), 6), (I0, 4)])
    return M


# ---------------------------------------------------------------- output
def crop(img, win):
    """The window round the feet (native), doubled."""
    l, r, u, d = win
    c = img[FOOT[1] - u:FOOT[1] + d, FOOT[0] - l:FOOT[0] + r]
    return Image.fromarray(c).resize(((l + r) * SCALE, (u + d) * SCALE), Image.NEAREST)


def write_strip(path, frames, win=STRIP):
    ims = [crop(f, win) for f in frames]
    W, H = ims[0].size
    sh = Image.new('RGBA', (W * len(ims), H), (0, 0, 0, 0))
    for i, im in enumerate(ims): sh.paste(im, (i * W, 0))
    sh.save(path)
    return sh


def main():
    preview = sys.argv[sys.argv.index('--preview') + 1] if '--preview' in sys.argv else None
    os.makedirs(OUT, exist_ok=True)
    write_strip(os.path.join(OUT, 'idle_sheet.png'), strip('idle', range(10)))
    write_strip(os.path.join(OUT, 'run_sheet.png'), strip('run', range(10)))
    write_strip(os.path.join(OUT, 'jump_sheet.png'), [frame('jump', i) for i in (2, 3, 4, 5)])
    write_strip(os.path.join(OUT, 'fall_sheet.png'), [frame('floop', i) for i in (0, 1, 2, 1)])
    M = moves()
    frames, table = [], {}
    for k, v in M.items():
        step, seq = v[0], v[1]; loop = len(v) > 2 and v[2]
        first = len(frames)
        for img, hold in seq: frames.extend([img] * hold)
        table[k] = [first, len(frames) - first, step] + ([1] if loop else [])
    ims = [crop(f, MOVE) for f in frames]
    W, H = ims[0].size
    rows = (len(ims) + PER_ROW - 1) // PER_ROW
    sh = Image.new('RGBA', (W * PER_ROW, H * rows), (0, 0, 0, 0))
    for i, im in enumerate(ims): sh.paste(im, ((i % PER_ROW) * W, (i // PER_ROW) * H))
    sh.save(os.path.join(OUT, 'moves_sheet.png'))
    l, r, u, d = MOVE
    with open(JS, 'w') as f:
        f.write('// Generated by tools/sprites/bounce_sheet.py (from the template sheet) - do not edit by hand.\n')
        f.write(f'// move animations in moves_sheet.png ({W}x{H} frames, {PER_ROW} to a row, feet at {l * SCALE},{u * SCALE}):\n')
        f.write('// move: [first frame, frame count, game ticks per frame, loops?]\n')
        f.write('export const BN_MOVES = {\n' + ''.join(f'  {json.dumps(k)}: {json.dumps(v)},\n' for k, v in table.items()) + '};\n')
        f.write(f'// strips (idle 10 / run 10 / jump 4 / fall 4): {(STRIP[0] + STRIP[1]) * SCALE}x{(STRIP[2] + STRIP[3]) * SCALE}, feet at {STRIP[0] * SCALE},{STRIP[2] * SCALE}\n')
        f.write(f'export const BN_SIZES = {{ strip: [{(STRIP[0] + STRIP[1]) * SCALE}, {(STRIP[2] + STRIP[3]) * SCALE}], moves: [{W}, {H}] }};\n')
    print('moves:', len(frames), 'frames ->', sh.size)
    for k, (a, n, s, *_) in table.items(): print(f'  {k}: {n} frames x {s} = {n * s} ticks')
    if preview:
        os.makedirs(preview, exist_ok=True)
        for k, (a, n, s, *_) in table.items():
            uniq = []
            for i in range(a, a + n):
                if not uniq or not np.array_equal(frames[i], frames[uniq[-1]]): uniq.append(i)
            row = Image.new('RGBA', (W * len(uniq), H), (190, 196, 210, 255))
            for j, i in enumerate(uniq): row.alpha_composite(ims[i], (j * W, 0))
            row.save(os.path.join(preview, k + '.png'))


if __name__ == '__main__':
    main()

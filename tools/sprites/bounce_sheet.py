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
from scipy.ndimage import binary_dilation, binary_fill_holes, label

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
                eye = binary_fill_holes(m) & ~m if k == 'head' else np.zeros_like(m)
                L[full & ~m] = (*col, 255)
                L[eye] = (0, 0, 0, 255)                              # HIS EYE: the hole in the head - kept, it turns with the head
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
        self.layers[part] = tidy(rotsprite(self.layers[part], deg, (px, py)))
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


def tidy(L, least=3):
    """Drops the stray specks a turn can leave (bits smaller than `least` pixels, not touching the rest)."""
    m = L[..., 3] > 0
    lab, n = label(m, structure=np.ones((3, 3), bool))
    if n <= 1: return L
    sizes = np.bincount(lab.ravel())
    for i in range(1, n + 1):
        if sizes[i] < least: L[lab == i] = 0
    return L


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


def pogo_layer(x, top, feet, bottom):
    """His POGO STICK: red handlebar grips at `top`, a steel pole, foot pegs under his feet at `feet`, a fat spring
    and a rubber tip down to `bottom`."""
    im = canvas(); d = ImageDraw.Draw(im)
    d.line([(x, top), (x, feet + 2)], fill=STEEL, width=3)                         # pole
    d.line([(x + 1, top + 1), (x + 1, feet + 1)], fill=STEEL_D, width=1)
    d.line([(x - 5, top), (x + 5, top)], fill=GLOVE, width=3)                     # handlebar grips
    d.line([(x - 6, feet + 1), (x + 6, feet + 1)], fill=STEEL_D, width=2)          # foot pegs
    L = arr(im)
    S = spring_layer(x, feet + 3, x, bottom - 3, coils=4, r=3); m = S[..., 3] > 0; L[m] = S[m]
    im2 = Image.fromarray(L); d2 = ImageDraw.Draw(im2)
    d2.rectangle([x - 2, bottom - 3, x + 2, bottom], fill=(40, 40, 52))           # rubber tip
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


def glove_punch(ext, base=('idle', 0), lift=0, big=False, coils=None, aim=0, guard=True, arm=-92, fire=None, sq=1.0):
    """SPRING GLOVE: his lead arm (the far, magenta one - his shoulder on the side he faces) turned `arm` degrees
    (-92 = straight out), the near arm up in a guard, and a coil spring from his fist out `ext` px to a boxing glove.
    `fire` = (length, phase): the glove on fire, flames streaming back off it."""
    d = doll(*base)
    d.rot('barm', arm + aim)
    if guard: d.rot('farm', -70)
    hx, hy = hand(d, 'barm')
    r = 6 if big else 4
    a = math.radians(aim + arm + 92)
    gx, gy = round(hx + (r - 1) * math.cos(a) + ext * math.cos(a)), round(hy + lift + (r - 1) * math.sin(a) + ext * math.sin(a))
    if ext > 2: d.prop(spring_layer(hx + 1, hy, round(gx - (r - 1) * math.cos(a)), round(gy - (r - 1) * math.sin(a)), coils=coils, r=2 if not big else 3), 'front', outline=False)
    if fire: d.prop(flame_layer(gx, gy, -math.cos(a), -math.sin(a), fire[0], fire[1], r), 'front', outline=False)
    d.prop(glove_layer(gx, gy, r), 'front')
    return squash(d.render(), sq)


def flame_layer(x, y, dx, dy, length, phase, r=4):
    """FLAMES streaming off a fist at (x, y) toward (dx, dy): three tongues of fire - red outside, orange, a yellow core,
    a hot white heart - flickering with `phase`. Its own dark-red edge, no black outline (fire isn't solid)."""
    im = canvas(); d = ImageDraw.Draw(im)
    nx, ny = -dy, dx
    rng = np.random.RandomState(1000 + int(phase) * 7)
    for col, k, wk in (((150, 30, 30), 1.0, 1.0), ((226, 64, 40), 0.92, 0.82), ((246, 140, 48), 0.72, 0.62), ((252, 214, 90), 0.48, 0.42), ((255, 250, 220), 0.22, 0.22)):
        for tongue in (-1, 0, 1):
            L = length * k * (1.0 if tongue == 0 else 0.7) * (0.85 + 0.3 * rng.rand())
            w = (r + 2) * wk * (1.0 if tongue == 0 else 0.75)
            off = tongue * r * 0.7
            bx, by = x + nx * off, y + ny * off
            wav = math.sin(phase * 1.7 + tongue * 2) * 2
            tip = (bx + dx * L + nx * wav, by + dy * L + ny * wav)
            pts = [(bx + nx * w, by + ny * w), (bx + dx * L * 0.5 + nx * w * 0.8 + nx * wav * 0.5, by + dy * L * 0.5 + ny * w * 0.8 + ny * wav * 0.5), tip,
                   (bx + dx * L * 0.5 - nx * w * 0.8 + nx * wav * 0.5, by + dy * L * 0.5 - ny * w * 0.8 + ny * wav * 0.5), (bx - nx * w, by - ny * w)]
            d.polygon([(round(px), round(py)) for px, py in pts], fill=col)
    for i in range(3):                                                         # embers flicking off it
        t = 0.6 + 0.5 * rng.rand(); o = (rng.rand() - 0.5) * 2 * r
        ex, ey = round(x + dx * length * t + nx * o), round(y + dy * length * t + ny * o)
        if 0 <= ex < 128 and 0 <= ey < 128: im.putpixel((ex, ey), (252, 214, 90, 255))
    return arr(im)


def ball_layer(cx, cy, r=4):
    """His BOUNCY BALL: yellow rubber with a cyan stripe round it and a white shine."""
    im = canvas(); d = ImageDraw.Draw(im)
    d.ellipse([cx - r, cy - r, cx + r, cy + r], fill=(244, 208, 74))
    d.chord([cx - r, cy - r, cx + r, cy + r], 30, 150, fill=(200, 150, 40))
    d.line([(cx - r + 1, cy), (cx + r - 1, cy - 1)], fill=CYAN, width=2)
    L = arr(im); L[cy - r + 2, cx - 1] = (255, 255, 255, 255); L[cy - r + 2, cx - 2] = (255, 255, 255, 255)
    return L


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


# ---------------------------------------------------------------- the moves - every frame its own pose (2 ticks each)
def each(fn, vals):
    """One frame per value: [(fn(v), 1), ...] - how the smooth moves are written (a value per frame)."""
    return [(fn(v), 1) for v in vals]


def moves():
    M = {}
    I0 = frame('idle', 0)
    crouch = frame('jump', 0)
    tall = frame('jump', 1)
    yarms = frame('floop', 0)
    G = lambda e, **k: glove_punch(e, **k)

    # JAB - PLANK SWIPE: the template's own combo, a plank in his hands
    M['jab'] = (2, [(doll('idle', 0).rot('farm', 40).render(), 1)] + [(plank_orig('combo', i), 2) for i in range(3)] + [(plank_orig('cend', i), 2) for i in range(4)])

    # FTILT - SPRING GLOVE: the glove shot out on its coil and pulled back
    M['ftilt'] = (2, each(lambda v: G(v[1], arm=v[0]), [(-75, 0), (-88, 0), (-92, 6), (-92, 16), (-92, 24), (-92, 26), (-92, 22), (-92, 14), (-90, 7), (-85, 2), (-75, 0)]))

    # UTILT - JACK-IN-THE-BOX: a spring pops out of his head
    M['utilt'] = (2, [(squash(I0, 0.94), 1), (squash(I0, 0.88), 1)] + each(lambda e: up_spring(e), [6, 16, 24, 26, 22, 16, 10, 4]) + [(I0, 1)])

    # DTILT - LOW PLANK: the template's low frame between its own recoveries
    M['dtilt'] = (2, [(squash(plank_orig('cend', 0), 0.94), 1), (squash(plank_orig('cend', 0), 0.9), 1), (plank_orig('combo', 1), 1), (plank_orig('combo', 2), 2), (plank_orig('cend', 0), 2), (plank_orig('cend', 2), 1), (plank_orig('cend', 3), 2), (I0, 1)])

    # DASH ATTACK - PLANK SURF
    def surf(dy=0, lean=0, lines=True):
        img = turn(off(doll('run', 3).render(), 0, -3 + dy), lean, pivot=(64, 78))
        P = outlined(plank_layer(48, 80, 82, 80, th=3))
        ln = lines_layer([(30, 70, 42, 70), (34, 60, 44, 60), (28, 76, 40, 76)]) if lines else np.zeros_like(P)
        return compose(ln, P, img)
    M['dashAttack'] = (2, [(crouch, 1), (squash(crouch, 0.9), 1)] + each(lambda v: surf(v[0], v[1]), [(-4, -6), (-2, -4), (0, -2), (0, 0), (-1, 0), (0, 2), (0, 0), (-1, -2), (0, 0), (0, 2), (0, 0), (-1, 0), (0, -2)]) + [(squash(crouch, 0.92), 1), (I0, 1)])

    # FSMASH - MEGA SPRING GLOVE: wound right back (the glove trembling), then a BIG glove on a long spring
    wind = lambda v: G(0, big=True, arm=v[0], sq=v[1], lift=v[2])
    M['fsmash'] = (2, each(wind, [(-80, 1, 0), (-20, 0.98, 0), (40, 0.96, 0), (75, 0.95, 0), (95, 0.94, 0), (100, 0.94, 1), (100, 0.94, 0), (102, 0.94, 1), (100, 0.94, 0)])
                   + each(lambda e: G(e, big=True, coils=max(3, e // 3)), [22, 34, 38, 38, 34, 28, 20, 12, 6, 2])
                   + each(lambda a: G(0, big=True, arm=a), [-70, -50]) + [(I0, 2)])

    # USMASH - JACK-IN-THE-BOX: crouched on a spring, then sprung straight up, arms flung up
    M['usmash'] = (2, each(lambda q: squash(crouch, q), [1, 0.96, 0.92, 0.88, 0.86, 0.86]) + [(floor_spring(tall, 6), 1)]
                   + each(lambda e: floor_spring(yarms, e), [12, 17, 19, 19, 18, 16, 13])
                   + each(lambda e: floor_spring(tall, e), [9, 5, 2]) + [(squash(crouch, 0.94), 1), (crouch, 1), (I0, 3)])

    # DSMASH - DOUBLE SPRING: hops, stomps, and a spring with a glove pops out of the ground on BOTH sides
    def dsm(ext):
        d = doll('jump', 0).render()
        out = np.zeros((128, 128, 4), np.uint8)
        for side in (1, -1):
            x = 64 + side * (14 + ext)
            S = spring_layer(64 + side * 8, 79, x - side * 3, 75, coils=max(2, ext // 3), r=2) if ext > 0 else None
            Gl = outlined(glove_layer(x, 74, 4, side))
            for L in ([S] if S is not None else []) + [Gl]:
                m = L[..., 3] > 0; out[m] = L[m]
        m = d[..., 3] > 0; out[m] = d[m]
        return out
    M['dsmash'] = (2, [(squash(I0, 0.94), 1), (off(tall, 0, -2), 1), (off(tall, 0, -5), 2), (off(tall, 0, -3), 1), (squash(crouch, 0.9), 1), (squash(crouch, 0.85), 2)]
                   + each(dsm, [4, 10, 15, 18, 18, 17, 15, 12, 9, 6, 3]) + [(crouch, 1), (squash(I0, 0.95), 1), (I0, 1)])

    # NAIR - SPRING BALL: balled up, a full smooth spin
    M['nair'] = (2, each(curled, [0, 30, 60, 90, 120, 150, 180, 210, 240, 270, 300]) + [(frame('jump', 4), 1)])

    # FAIR - PLANK CHOP: the combo swung over his head and down in front
    M['fair'] = (2, [(turn(plank_orig('cend', 3), -40), 1), (turn(plank_orig('cend', 3), -30), 1)] + [(turn(plank_orig('combo', i), -20 + i * 10), 2) for i in range(3)] + [(turn(plank_orig('cend', i), 10 - i * 3), 1) for i in range(4)] + [(frame('jump', 4), 1)])

    # BAIR - MULE KICK: both legs shot out behind him
    def mule(k):
        d = doll('jump', 3)
        d.rot('fleg', 70 * k).rot('bleg', 85 * k)
        img = d.render()
        if k >= 0.95: img = compose(lines_layer([(30, 66, 40, 70), (28, 72, 38, 74)]), img)
        return img
    M['bair'] = (2, each(mule, [0, 0.15, 0.45, 0.8, 1, 1, 1, 0.8, 0.6, 0.4, 0.2]) + [(frame('jump', 4), 1)])

    # UAIR - SPRING CLAP: arms flung up through a slash over his head
    M['uair'] = (2, [(frame('fall', 0), 1), (frame('fall', 1), 1), (compose(frame('floop', 1), slash_layer(64, 48, 10, 13, 200, 300)), 1), (compose(frame('floop', 1), slash_layer(64, 46, 10, 14, 200, 340)), 1),
                     (compose(frame('floop', 2), slash_layer(64, 44, 10, 14, 220, 340)), 2), (compose(frame('floop', 2), slash_layer(64, 44, 11, 13, 280, 340)), 1), (frame('floop', 0), 2), (frame('fall', 1), 1), (frame('jump', 4), 2)])

    # DAIR - POGO STOMP: a pogo stick under him, driven down (he bounces off whoever it hits)
    def pogo(dy, sq=1.0):
        d = doll('jump', 1).rot('farm', -25).rot('barm', -25)
        img = off(squash(d.render(), sq), 0, dy - 4)
        P = outlined(pogo_layer(64, 64 + dy, 76 + dy, 98 + dy))
        return compose(img, P)
    M['dair'] = (2, [(frame('jump', 0), 1), (frame('jump', 1), 1)] + each(lambda v: pogo(*v), [(-8, 1), (-5, 1), (-2, 1), (0, 1), (1, 0.96), (1, 0.94), (0, 0.96), (0, 1), (0, 1), (0, 1), (-1, 1), (-3, 1), (-5, 1)]) + [(frame('jump', 4), 2)])

    # GRAB - SPRING HAND: a short spring out of his fist
    M['grab'] = (2, each(lambda v: G(v[1], arm=v[0]), [(-80, 0), (-90, 4), (-92, 10), (-92, 14), (-92, 14), (-92, 12), (-92, 8), (-92, 4), (-90, 1), (-85, 0), (-75, 0)]) + [(I0, 2)])
    M['holding'] = (2, [(G(4), 6), (G(5), 6)], True)
    M['throw_forward'] = (2, each(lambda e: G(e), [4, 2, 10, 20, 24, 22, 14, 6, 0]))
    M['throw_back'] = (2, each(lambda e: flipx(G(e)), [2, 8, 16, 20, 18, 12, 6]) + [(I0, 2)])
    M['throw_up'] = (2, [(squash(crouch, 0.94), 1), (crouch, 1)] + each(up_spring, [8, 18, 24, 20, 12, 4]) + [(I0, 1)])
    M['throw_down'] = (2, [(off(tall, 0, -3), 2), (squash(crouch, 0.85), 3), (squash(crouch, 0.92), 2), (I0, 2)])

    # being hit, shielding, held, hanging on a ledge
    M['hitstun'] = (2, [(turn(frame('fall', 0), -18), 4), (turn(frame('fall', 1), -12), 4)], True)
    M['shield'] = (2, [(crouch, 12)], True)
    M['grabbed'] = (2, [(turn(frame('fall', 1), -10), 4), (turn(frame('fall', 1), -6), 4)], True)
    M['ledge'] = (2, [(yarms, 6), (frame('floop', 1), 6)], True)

    # NEUTRAL B - BOUNCY BALL: wound back with the ball, then a big overarm throw (the ball leaves his hand at frame 7)
    def throw(v):
        arm, ball, sq = v
        d = doll('idle', 0).rot('barm', arm).rot('farm', -50 if arm < 0 else 20)
        if ball:
            hx, hy = hand(d, 'barm'); d.prop(ball_layer(hx, hy - 2, 4), 'front')
        img = squash(d.render(), sq)
        if arm < -60 and not ball: img = compose(lines_layer([(76, 50, 88, 44), (78, 56, 92, 52)]), img)
        return img
    M['neutralB'] = (2, each(throw, [(10, 1, 1), (35, 1, 0.98), (60, 1, 0.96), (80, 1, 0.95), (95, 1, 0.94), (100, 1, 0.94), (40, 1, 0.98),
                                     (-40, 0, 1), (-100, 0, 1), (-125, 0, 1), (-130, 0, 1), (-120, 0, 1), (-105, 0, 1), (-85, 0, 1), (-60, 0, 1), (-30, 0, 1), (0, 0, 1)]))

    # SIDE B - SPRING WALL: both hands slapped forward - the wall springs up
    push = lambda k: doll('jump', 2).rot('farm', -40 * k).rot('barm', -30 * k).render()
    M['sideB'] = (2, [(doll('idle', 0).rot('farm', 30).render(), 1), (doll('idle', 0).rot('farm', 50).render(), 2)] + each(push, [0.4, 0.8, 1, 1, 1, 1, 0.9, 0.7, 0.5, 0.3, 0.1, 0]))

    # UP B - SPRING LEDGE: crouched on a spring, sprung up, arms up
    M['upb'] = (2, [(floor_spring(crouch, 2), 1), (squash(floor_spring(crouch, 3), 0.94), 2), (floor_spring(tall, 8), 1), (floor_spring(tall, 12), 1), (off(tall, 0, -2), 1), (tall, 2),
                    (yarms, 3), (frame('floop', 1), 3), (frame('floop', 2), 3), (frame('floop', 1), 3)])

    # DOWN B - TRAMPOLINE: knees up, stamp
    M['downB'] = (2, [(frame('jump', 4), 2), (frame('jump', 5), 1), (squash(crouch, 0.9), 2), (crouch, 4), (tall, 4)])

    # the rebound somersault
    M['flip'] = (2, each(curled, [0, 36, 72, 108, 144, 180, 216, 252, 288, 324]) + [(frame('jump', 4), 1), (frame('jump', 5), 1)])

    # ---- LIMIT - SEE YA!  (the game plays these clips itself - fighterBounce.js `seeyaLimit`)
    # the side swipe: his fist catches fire, winds back, sweeps across in front of him
    sw = lambda v: G(0, arm=v[0], fire=(v[1] * 1.6, v[2]) if v[1] else None)
    M['lim_swipe'] = (2, each(sw, [(-60, 0, 0), (-20, 4, 1), (20, 7, 2), (50, 9, 3), (65, 10, 4), (70, 11, 5), (10, 12, 6)])
                      + [(compose(G(0, arm=-92, fire=(16, 7)), slash_layer(66, 58, 14, 20, 300, 60)), 1), (compose(G(0, arm=-118, fire=(16, 8)), slash_layer(66, 58, 15, 20, 320, 60)), 1),
                         (G(0, arm=-132, fire=(14, 9)), 1), (G(0, arm=-128, fire=(11, 10)), 1)])
    # whiffed: the flame dies out, back to his stance
    M['lim_whiff'] = (2, each(sw, [(-125, 8, 11), (-110, 5, 12), (-90, 3, 13), (-70, 0, 0), (-55, 0, 0)]) + [(I0, 2)])
    # carrying them up: a flaming uppercut held overhead, legs trailing (loops)
    def carry(ph):
        img = G(0, base=('jump', 1), arm=-178, fire=(18 + ph % 2 * 3, ph))
        return compose(lines_layer([(58, 92, 58, 100), (70, 94, 70, 102), (64, 96, 64, 106)]) if ph % 2 else lines_layer([(60, 94, 60, 104), (68, 92, 68, 100)]), img)
    M['lim_carry'] = (2, each(carry, [0, 1, 2, 3]), True)
    # the walls go up: arms flung wide
    spread = lambda k: doll('jump', 2).rot('farm', 60 * k).rot('barm', -110 * k).render()
    M['lim_summon'] = (2, each(spread, [0, 0.4, 0.8, 1, 1, 1, 1, 1]), True)
    # SEE YA!: pointing right at them, a little bounce on his heels (loops)
    def point(v):
        return off(G(1, arm=-96, sq=v[1]), 0, v[0])
    M['lim_seeya'] = (2, each(point, [(0, 1), (0, 0.97), (0, 0.95), (-1, 1), (-2, 1), (-1, 1)]), True)
    # flung round the box: balled up, spinning fast (loops, a tick a frame)
    M['lim_ball'] = (1, each(curled, [0, 30, 60, 90, 120, 150, 180, 210, 240, 270, 300, 330]), True)
    # landing back on the stage
    M['lim_land'] = (2, [(squash(crouch, 0.86), 2), (crouch, 2), (squash(I0, 0.96), 1), (I0, 1)])

    # TAUNT - BOING!: three springy hops (squash, stretch, hang, land), then TA-DA
    hop = lambda h: [(squash(I0, 0.9), 1), (squash(crouch, 0.95), 1), (off(tall, 0, -h // 2), 1), (off(tall, 0, -h), 1), (off(tall, 0, -h), 1), (off(tall, 0, -h // 2), 1), (squash(crouch, 0.92), 1)]
    tada = lambda k: doll('jump', 2).rot('farm', -60 * k).rot('barm', -50 * k).render()
    M['taunt'] = (2, hop(6) + hop(9) + hop(13) + each(tada, [0.3, 0.7, 1, 1, 1, 1, 1, 1, 1, 1]) + [(I0, 1)])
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

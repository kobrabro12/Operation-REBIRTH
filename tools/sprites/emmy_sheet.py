#!/usr/bin/env python3
"""EMMY's sprite sheets, built from Mason's own frames (tools/sprites/art/emmy/: idle.png = 10 frames of 46x55,
walk.png = 24 frames of 45x58 (4 a row), from_idle.png = 2; drawn facing left, so every frame is flipped to face right
here) and her crystal (art/emmy/crystal_dark_32x32_24f_20d.png - FrakAssets' free "crystal dark", 24 turning frames).

Idle and run are her frames as drawn. Every other pose is made FROM them: her WAND is cut out of the idle frames (its
own colours, on her back side), the body is leaned / squashed / lifted (RotSprite, so the pixels stay pixels) and the
wand is put back turned to any angle, held at her back hand, her front sleeve or up over her head, with a glint at its
tip when she casts. The magic itself (slashes, crystal spikes, beams, the crystal) is drawn by the game
(fighterEmmy.js), so the frames stay clean.

    python3 tools/sprites/emmy_sheet.py [--preview DIR]
      -> public/assets/fighters/emmy/{idle,run,jump,fall,moves}_sheet.png + crystal.png, src/fighters/emMoves.js
"""
import json, math, os, sys
import numpy as np
from PIL import Image
from scipy.ndimage import label

HERE = os.path.dirname(os.path.abspath(__file__))
sys.path.insert(0, HERE)
from bounce_sheet import rotsprite  # noqa: E402  (RotSprite: scale2x x3, turn, sample)

ROOT = os.path.dirname(os.path.dirname(HERE))
ART = os.path.join(HERE, 'art/emmy')
OUT = os.path.join(ROOT, 'public/assets/fighters/emmy')
JS = os.path.join(ROOT, 'src/fighters/emMoves.js')
C = 128                       # working canvas
FOOT = (64, 100)              # her feet on the working canvas
STRIP = (32, 32, 61, 3)       # strips 64x64: px left / right of the feet, above / below
MOVE = (56, 56, 95, 9)        # moves 112x104, feet at 56,95
PER_ROW = 36
# her wand's colours (dark violet wood, a grey-violet sheen, gold bands)
WAND = {(47, 24, 80), (81, 55, 63), (166, 75, 10)}


def load(name, fw, fh, n, cols, foot_x):
    """The frames of one of her sheets, flipped to face right, all placed by the SAME anchor (`foot_x` = her feet's
    middle in the drawn cell, the cell's bottom row = the floor), so her own sway and steps stay exactly as drawn."""
    sh = np.array(Image.open(os.path.join(ART, name)).convert('RGBA'))
    out = []
    for i in range(n):
        r, c = divmod(i, cols)
        f = sh[r * fh:(r + 1) * fh, c * fw:(c + 1) * fw][:, ::-1]
        cv = np.zeros((C, C, 4), np.uint8)
        ox, oy = FOOT[0] - (fw - 1 - foot_x), FOOT[1] - fh
        cv[oy:oy + fh, ox:ox + fw] = f
        out.append(cv)
    return out


IDLE = load('idle.png', 46, 55, 10, 10, 20)
WALK = load('walk.png', 45, 58, 24, 4, 18)          # her walk cycle (walk.aseprite's 'walk cylcle' tag, 24 frames)
FROM = load('from_idle.png', 45, 58, 2, 2, 18)       # its 'from idle' tag: the two steps into it


def wand_mask(img):
    """Her wand in a frame: its colours, on her back side (left of her middle, now she faces right), the biggest piece."""
    rgb = img[..., :3]; a = img[..., 3] > 0
    m = np.zeros(a.shape, bool)
    for c in WAND: m |= (rgb[..., 0] == c[0]) & (rgb[..., 1] == c[1]) & (rgb[..., 2] == c[2])
    m &= a
    m[:, FOOT[0] - 4:] = False
    m[:FOOT[1] - 40] = False
    lab, n = label(m, structure=np.ones((3, 3), bool))
    if n == 0: return m
    sizes = np.bincount(lab.ravel()); sizes[0] = 0
    return lab == sizes.argmax()


def split(img):
    """(body without the wand, the wand alone, its grip (the end at her hand), its tip)."""
    m = wand_mask(img)
    body = img.copy(); body[m] = 0
    wand = np.zeros_like(img); wand[m] = img[m]
    ys, xs = np.nonzero(m)
    # the grip: the wand pixel lowest and nearest her (the end at her hand); the tip: the farthest from it
    k = np.argmax(ys * 2 + xs)
    g = (xs[k] + 0.5, ys[k] + 0.5)
    d = (xs - g[0]) ** 2 + (ys - g[1]) ** 2
    t = (xs[np.argmax(d)] + 0.5, ys[np.argmax(d)] + 0.5)
    return body, wand, g, t


PARTS = [split(f) for f in IDLE]
# where she can hold it: her back hand (as drawn), the end of her front sleeve, over her head
SLEEVE = (FOOT[0] + 14, FOOT[1] - 21)
HEAD = (FOOT[0] + 7, FOOT[1] - 50)
SKIN, SKIN_D = (255, 140, 94), (224, 94, 43)


def shift(L, dx, dy):
    out = np.zeros_like(L); h, w = L.shape[:2]
    ys = slice(max(0, dy), min(h, h + dy)); yd = slice(max(0, -dy), min(h, h - dy))
    xs = slice(max(0, dx), min(w, w + dx)); xd = slice(max(0, -dx), min(w, w - dx))
    out[ys, xs] = L[yd, xd]
    return out


def squash(img, sy, sx=1.0):
    """Squash / stretch from her feet (nearest)."""
    if abs(sy - 1) < 0.005 and abs(sx - 1) < 0.005: return img
    out = np.zeros_like(img)
    yy, xx = np.mgrid[0:C, 0:C]
    sy_i = np.floor(FOOT[1] - (FOOT[1] - yy - 0.5) / sy).astype(int)
    sx_i = np.floor(FOOT[0] + (xx + 0.5 - FOOT[0]) / sx).astype(int)
    ok = (sy_i >= 0) & (sy_i < C) & (sx_i >= 0) & (sx_i < C)
    out[ok] = img[sy_i[ok], sx_i[ok]]
    return out


def over(a, b):
    """b drawn over a."""
    out = a.copy(); m = b[..., 3] > 0; out[m] = b[m]; return out


def glint(img, x, y, big=False):
    """A pink-white glint at the wand's tip (a little 4-point star)."""
    out = img.copy(); x, y = int(round(x)), int(round(y))
    pts = [(0, 0, (255, 255, 255))] + [(dx, dy, (255, 150, 230)) for dx, dy in ((1, 0), (-1, 0), (0, 1), (0, -1))]
    if big: pts += [(dx, dy, (200, 60, 200)) for dx, dy in ((2, 0), (-2, 0), (0, 2), (0, -2))]
    for dx, dy, c in pts:
        if 0 <= x + dx < C and 0 <= y + dy < C: out[y + dy, x + dx] = (*c, 255)
    return out


def pose(i=0, lean=0, sq=1.0, dx=0, dy=0, wand=None, hold='back', glow=False, big=False, sx=1.0):
    """One pose from idle frame i: the body leaned `lean` degrees (+ = forward), squashed `sq`, moved (dx, dy); the
    wand pointing `wand` degrees (0 = straight ahead, -90 = up, 90 = down, 180 = behind; None = as drawn), held at
    `hold` ('back' hand / 'sleeve' / 'head'); `glow` = a glint at its tip."""
    body, wd, g, t = PARTS[i % 10]
    if wand is None:
        img = over(body, wd); tip = t
    else:
        gx, gy = {'back': g, 'sleeve': SLEEVE, 'head': HEAD}[hold]
        a0 = math.degrees(math.atan2(t[1] - g[1], t[0] - g[0]))
        W = rotsprite(wd, wand - a0, g)
        W = shift(W, int(round(gx - g[0])), int(round(gy - g[1])))
        L = math.hypot(t[0] - g[0], t[1] - g[1])
        tip = (gx + math.cos(math.radians(wand)) * L, gy + math.sin(math.radians(wand)) * L)
        if hold != 'back':                                  # held out: a dark edge so it reads against her robe, and her hand on it
            from scipy.ndimage import binary_dilation
            m = W[..., 3] > 0; ring = binary_dilation(m) & ~m & (body[..., 3] > 0)
            W[ring] = (30, 12, 50, 255)
            hx, hy = int(round(gx)), int(round(gy))
            for dx, dy, c in ((-1, -1, SKIN), (0, -1, SKIN), (-1, 0, SKIN_D), (0, 0, SKIN), (1, 0, SKIN_D), (0, 1, SKIN_D)):
                W[hy + dy, hx + dx] = (*c, 255)
        behind = hold == 'back' and (wand > 120 or wand < -150)
        img = over(W, body) if behind else over(body, W)
    if glow: img = glint(img, *tip, big=big)
    if lean: img = rotsprite(img, lean, (FOOT[0], FOOT[1] - 1))
    img = squash(img, sq, sx)
    return shift(img, dx, dy)


def each(fn, vals):
    return [(fn(v), 1) for v in vals]


def P(**k):
    return pose(**k)


# ---------------------------------------------------------------- her moves (2 ticks a frame; a pose per frame)
def moves():
    M = {}
    F = lambda w, **k: pose(wand=w, **k)
    # JAB - SPARK: two quick flicks of the wand, a spark off the tip each time
    M['jab'] = (2, each(lambda v: F(v[0], hold='sleeve', lean=v[1], glow=v[2]), [(-40, 0, 0), (-10, 2, 1), (5, 3, 1), (0, 2, 0), (-35, 1, 0), (-20, 2, 0), (0, 4, 1), (8, 5, 1), (4, 4, 1), (-10, 3, 0), (-30, 2, 0), (-45, 1, 0), (-60, 0, 0), (-70, 0, 0), (None, 0, 0)]))
    # FTILT - SHARD LANCE: leans in, wand thrust ahead - a crystal lance shoots out of the tip
    M['ftilt'] = (2, each(lambda v: F(v[0], hold='sleeve', lean=v[1], glow=v[2], big=v[2]), [(-60, -2, 0), (-50, -4, 0), (-20, 2, 0), (0, 8, 1), (0, 10, 1), (0, 10, 1), (2, 9, 1), (0, 7, 0), (-15, 4, 0), (-40, 2, 0), (None, 0, 0)]))
    # UTILT - STARFOUNTAIN: wand swept up overhead
    M['utilt'] = (2, each(lambda v: F(v[0], hold=v[1], lean=v[2], sq=v[3], glow=v[4]), [(20, 'sleeve', 0, 0.96, 0), (-20, 'sleeve', -2, 0.98, 0), (-70, 'head', -4, 1.03, 1), (-90, 'head', -6, 1.05, 1), (-95, 'head', -6, 1.05, 1), (-90, 'head', -5, 1.04, 1), (-80, 'head', -4, 1.02, 0), (-60, 'sleeve', -2, 1, 0), (-30, 'sleeve', 0, 1, 0), (-10, 'sleeve', 0, 1, 0), (None, 'back', 0, 1, 0)]))
    # DTILT - CRYSTAL CREEP: crouched low, wand along the floor
    M['dtilt'] = (2, each(lambda v: F(v[0], hold='sleeve', sq=v[1], lean=v[2], glow=v[3], dy=v[4]), [(30, 0.92, 2, 0, 0), (40, 0.86, 4, 0, 1), (30, 0.84, 6, 1, 1), (25, 0.84, 6, 1, 1), (25, 0.84, 6, 1, 1), (30, 0.85, 5, 0, 1), (35, 0.87, 4, 0, 1), (40, 0.9, 2, 0, 0), (None, 0.95, 0, 0, 0), (None, 1, 0, 0, 0), (None, 1, 0, 0, 0)]))
    # DASH ATTACK - PRISM GLIDE: leaning right in, wand ahead, skating on light
    M['dashAttack'] = (2, each(lambda v: F(v[0], hold='sleeve', lean=v[1], glow=1, dy=v[2], sq=v[3]), [(-10, 6, 0, 0.96), (-5, 12, -1, 1), (0, 16, -2, 1)] + [(2 * (k % 2), 18, -2 - (k % 2), 1) for k in range(9)] + [(0, 14, -1, 1), (-10, 8, 0, 0.97), (-30, 4, 0, 0.98), (-50, 2, 0, 1), (None, 0, 0, 1)]))
    # FSMASH - CRYSTAL SPIRE: wand raised behind her (charging), then brought down ahead - a spire of crystal bursts up
    M['fsmash'] = (2, each(lambda v: F(v[0], hold=v[1], lean=v[2], sq=v[3], glow=v[4], big=v[4] > 1), [(-60, 'sleeve', -2, 1, 0), (-110, 'head', -5, 1.02, 0), (-140, 'head', -8, 1.03, 1), (-150, 'head', -10, 1.03, 1), (-152, 'head', -10, 1.03, 2), (-150, 'head', -10, 1.03, 2), (-152, 'head', -10, 1.03, 2), (-150, 'head', -10, 1.03, 2), (-152, 'head', -10, 1.03, 2),
                                                                                                  (-60, 'head', 4, 0.98, 2), (20, 'sleeve', 12, 0.94, 2), (35, 'sleeve', 14, 0.92, 2), (35, 'sleeve', 14, 0.92, 2), (35, 'sleeve', 13, 0.93, 1), (34, 'sleeve', 12, 0.94, 1), (30, 'sleeve', 10, 0.95, 1), (25, 'sleeve', 8, 0.96, 0), (15, 'sleeve', 6, 0.97, 0), (0, 'sleeve', 4, 0.98, 0), (-20, 'sleeve', 2, 1, 0), (-40, 'sleeve', 1, 1, 0), (None, 'back', 0, 1, 0), (None, 'back', 0, 1, 0)]))
    # USMASH - LIGHT PILLAR: crouch, then up on her toes with the wand straight up
    M['usmash'] = (2, each(lambda v: F(v[0], hold=v[1], sq=v[2], glow=v[3], big=v[3] > 1, dy=v[4]), [(20, 'sleeve', 0.94, 0, 0), (40, 'sleeve', 0.88, 0, 0), (45, 'sleeve', 0.86, 1, 0), (45, 'sleeve', 0.86, 1, 0), (45, 'sleeve', 0.86, 1, 0), (45, 'sleeve', 0.86, 2, 0), (40, 'sleeve', 0.87, 2, 0),
                                                                                                  (-60, 'head', 1.04, 2, -1), (-90, 'head', 1.08, 2, -3), (-90, 'head', 1.08, 2, -4), (-90, 'head', 1.07, 2, -4), (-90, 'head', 1.06, 2, -3), (-90, 'head', 1.05, 2, -2), (-88, 'head', 1.04, 1, -2), (-85, 'head', 1.03, 1, -1), (-75, 'head', 1.02, 0, 0), (-60, 'sleeve', 1, 0, 0), (-40, 'sleeve', 0.97, 0, 0), (-20, 'sleeve', 0.98, 0, 0), (None, 'back', 1, 0, 0), (None, 'back', 1, 0, 0), (None, 'back', 1, 0, 0)]))
    # DSMASH - SHATTER RING: the wand driven down into the floor - crystals burst out both sides
    M['dsmash'] = (2, each(lambda v: F(v[0], hold='sleeve', sq=v[1], glow=v[2], big=v[2] > 1, lean=v[3]), [(-40, 1, 0, 0), (-80, 1.03, 0, -2), (-100, 1.05, 1, -3), (-100, 1.05, 1, -3), (-100, 1.05, 2, -3), (-100, 1.05, 2, -3), (-100, 1.05, 2, -3),
                                                                                                  (40, 0.92, 2, 4), (80, 0.84, 2, 6), (85, 0.82, 2, 6), (85, 0.82, 2, 6), (85, 0.83, 1, 6), (85, 0.84, 1, 6), (85, 0.85, 1, 5), (80, 0.87, 0, 4), (70, 0.9, 0, 3), (50, 0.93, 0, 2), (20, 0.96, 0, 1), (-10, 1, 0, 0), (None, 1, 0, 0), (None, 1, 0, 0), (None, 1, 0, 0)]))
    # NAIR - ORBIT: the wand spun all the way round her
    M['nair'] = (2, each(lambda a: F(a, hold='sleeve', glow=1), [0, 40, 80, 120, 160, 200, 240, 280, 320, 360]) + [(F(-20, hold='sleeve'), 1), (pose(), 1)])
    # FAIR - CRESCENT: a slash from over her head down in front
    M['fair'] = (2, each(lambda v: F(v[0], hold=v[1], lean=v[2], glow=v[3]), [(-120, 'head', -4, 0), (-100, 'head', -2, 1), (-60, 'head', 2, 1), (-10, 'sleeve', 6, 1), (30, 'sleeve', 8, 1), (55, 'sleeve', 8, 1), (65, 'sleeve', 7, 0), (60, 'sleeve', 5, 0), (40, 'sleeve', 3, 0), (10, 'sleeve', 2, 0), (-20, 'sleeve', 0, 0), (-40, 'sleeve', 0, 0), (None, 'back', 0, 0)]))
    # BAIR - BACKLASH: a burst behind her, wand pointed straight back
    M['bair'] = (2, each(lambda v: F(v[0], hold='back', lean=v[1], glow=v[2], big=v[2] > 1), [(150, 2, 0), (170, 4, 1), (180, 6, 2), (180, 7, 2), (180, 7, 2), (178, 6, 1), (175, 5, 1), (170, 4, 0), (160, 2, 0), (None, 0, 0), (None, 0, 0), (None, 0, 0)]))
    # UAIR - STARBURST: wand swept from front to straight up
    M['uair'] = (2, each(lambda v: F(v[0], hold=v[1], lean=v[2], glow=v[3]), [(-20, 'sleeve', 0, 0), (-50, 'head', -2, 1), (-80, 'head', -4, 1), (-95, 'head', -5, 1), (-110, 'head', -5, 1), (-120, 'head', -4, 1), (-115, 'head', -3, 0), (-100, 'head', -2, 0), (-70, 'sleeve', -1, 0), (-40, 'sleeve', 0, 0), (None, 'back', 0, 0), (None, 'back', 0, 0)]))
    # DAIR - SHARD DIVE: wand pointed straight down under her, stretched
    M['dair'] = (2, each(lambda v: F(v[0], hold='sleeve', sq=v[1], glow=v[2], big=v[2] > 1, lean=v[3]), [(-60, 0.95, 0, 0), (-90, 0.94, 0, -2), (60, 1.03, 1, 2), (90, 1.06, 2, 3), (90, 1.06, 2, 3), (90, 1.06, 2, 3), (90, 1.06, 2, 3), (90, 1.05, 2, 3), (88, 1.04, 1, 2), (80, 1.03, 1, 2), (70, 1.02, 0, 1), (60, 1.01, 0, 1), (40, 1, 0, 0), (10, 1, 0, 0), (-20, 1, 0, 0), (None, 1, 0, 0), (None, 1, 0, 0)]))
    # GRAB - TETHER: wand ahead, a crystal tether reaches out
    M['grab'] = (2, each(lambda v: F(v[0], hold='sleeve', lean=v[1], glow=v[2]), [(-40, 0, 0), (-10, 3, 1), (0, 6, 1), (0, 7, 1), (0, 7, 1), (0, 6, 1), (0, 5, 1), (-10, 4, 0), (-20, 3, 0), (-35, 2, 0), (-50, 1, 0), (None, 0, 0), (None, 0, 0)]))
    M['holding'] = (2, [(F(0, hold='sleeve', lean=4, glow=1), 6), (F(-4, hold='sleeve', lean=5, glow=1), 6)], True)
    M['throw_forward'] = (2, each(lambda v: F(v[0], hold='sleeve', lean=v[1], glow=1), [(0, 4), (-30, 0), (-10, 6), (10, 10), (15, 12), (10, 10), (0, 6), (-20, 3), (-40, 0)]))
    M['throw_back'] = (2, each(lambda v: F(v[0], hold='back', lean=v[1], glow=1), [(100, 2), (150, 0), (180, -4), (185, -8), (180, -8), (170, -6), (150, -3), (120, 0), (100, 0)]))
    M['throw_up'] = (2, each(lambda v: F(v[0], hold=v[1], sq=v[2], glow=1), [(20, 'sleeve', 0.92), (40, 'sleeve', 0.88), (-60, 'head', 1.04), (-90, 'head', 1.07), (-92, 'head', 1.06), (-90, 'head', 1.04), (-70, 'head', 1.02), (-40, 'sleeve', 1), (-20, 'sleeve', 1)]))
    M['throw_down'] = (2, each(lambda v: F(v[0], hold='sleeve', sq=v[1], glow=1, lean=v[2]), [(-60, 1.03, -2), (-90, 1.05, -3), (60, 0.92, 4), (90, 0.85, 6), (90, 0.85, 6), (85, 0.87, 5), (70, 0.9, 3), (40, 0.95, 1), (10, 1, 0)]))
    # being hit, shielding, held, hanging on a ledge
    M['hitstun'] = (2, [(pose(i=0, lean=-14, wand=150, hold='back'), 4), (pose(i=2, lean=-10, wand=140, hold='back'), 4)], True)
    M['shield'] = (2, [(F(-80, hold='head', glow=1, sq=0.96), 6), (F(-82, hold='head', glow=1, sq=0.96), 6)], True)
    M['grabbed'] = (2, [(pose(i=1, lean=-8, wand=130), 4), (pose(i=1, lean=-5, wand=135), 4)], True)
    M['ledge'] = (2, [(F(-90, hold='head', sq=1.06, dy=6), 6), (F(-88, hold='head', sq=1.05, dy=6), 6)], True)
    # NEUTRAL B - PRISM BEAM: the wand pointed where the crystal should fire (the game holds frame 4 while she charges)
    M['neutralB'] = (2, each(lambda v: F(v[0], hold='sleeve', lean=v[1], glow=v[2], big=v[2] > 1), [(-50, 0, 0), (-30, -2, 1), (-20, -3, 1), (-15, -4, 2), (-15, -4, 2), (-10, 2, 2), (0, 6, 2), (0, 7, 2), (0, 7, 1), (0, 6, 1), (-5, 5, 1), (-10, 4, 0), (-20, 3, 0), (-35, 2, 0), (-50, 1, 0), (None, 0, 0), (None, 0, 0)]))
    # SIDE B - SHARD TOSS: a sweep of the wand that sends the crystal flying
    M['sideB'] = (2, each(lambda v: F(v[0], hold=v[1], lean=v[2], glow=v[3]), [(-130, 'head', -6, 0), (-120, 'head', -6, 1), (-60, 'head', 0, 1), (-10, 'sleeve', 8, 2), (10, 'sleeve', 10, 2), (10, 'sleeve', 10, 1), (5, 'sleeve', 8, 1), (-10, 'sleeve', 6, 0), (-25, 'sleeve', 4, 0), (-40, 'sleeve', 2, 0), (-55, 'sleeve', 1, 0), (None, 'back', 0, 0), (None, 'back', 0, 0), (None, 'back', 0, 0), (None, 'back', 0, 0)]))
    # UP B - SHARD STEP: the wand raised - she breaks into light (the game blinks her across)
    M['upb'] = (2, each(lambda v: F(v[0], hold=v[1], sq=v[2], glow=v[3], big=v[3] > 1), [(-40, 'sleeve', 0.94, 1), (-80, 'head', 1.0, 1), (-90, 'head', 1.04, 2), (-90, 'head', 1.06, 2), (-90, 'head', 1.06, 2), (-90, 'head', 1.05, 2), (-88, 'head', 1.04, 1), (-80, 'head', 1.02, 1), (-70, 'head', 1, 1), (-60, 'sleeve', 1, 0), (-40, 'sleeve', 1, 0), (-30, 'sleeve', 1, 0), (-20, 'sleeve', 1, 0), (None, 'back', 1, 0), (None, 'back', 1, 0)]))
    # DOWN B - CRYSTAL WARD: the wand held up in front, the crystal spinning round her (loops while it spins)
    M['downB'] = (2, each(lambda v: F(v[0], hold='sleeve', sq=v[1], glow=1, big=1), [(-60, 0.98), (-75, 1.0), (-80, 1.01), (-82, 1.02), (-80, 1.02), (-78, 1.01)]))
    # LIMIT - CRYSTAL CATHEDRAL: the wand raised high, lifted off her feet (loops)
    M['limit'] = (2, each(lambda v: F(-90, hold='head', sq=v[0], glow=1, big=1, dy=v[1]), [(1.04, -2), (1.05, -3), (1.06, -4), (1.05, -4), (1.04, -3), (1.04, -2)]), True)
    # TAUNT - TWIRL: the wand twirled round twice, then a bow with a sparkle
    M['taunt'] = (2, each(lambda a: F(a, hold='sleeve', glow=a % 90 == 0), [-40, -80, -120, -160, -200, -240, -280, -320, -360, -400, -440, -480, -520, -560, -600, -640, -680, -720])
                  + each(lambda v: F(v[0], hold='sleeve', lean=v[1], glow=v[2], big=v[2]), [(-60, 4, 0), (20, 10, 1), (30, 14, 1), (30, 14, 1), (30, 14, 1), (30, 14, 1), (25, 12, 0), (10, 8, 0), (-20, 4, 0), (-40, 2, 0), (None, 0, 0), (None, 0, 0), (None, 0, 0), (None, 0, 0)]))
    return M


# ---------------------------------------------------------------- output
def crop(img, win):
    l, r, u, d = win
    return Image.fromarray(img[FOOT[1] - u:FOOT[1] + d, FOOT[0] - l:FOOT[0] + r])


def write_strip(path, frames, win=STRIP):
    ims = [crop(f, win) for f in frames]
    W, H = ims[0].size
    sh = Image.new('RGBA', (W * len(ims), H), (0, 0, 0, 0))
    for i, im in enumerate(ims): sh.paste(im, (i * W, 0))
    sh.save(path)


def main():
    preview = sys.argv[sys.argv.index('--preview') + 1] if '--preview' in sys.argv else None
    os.makedirs(OUT, exist_ok=True)
    write_strip(os.path.join(OUT, 'idle_sheet.png'), IDLE)
    write_strip(os.path.join(OUT, 'run_sheet.png'), FROM + WALK)                      # 'from idle' (2) then her whole walk cycle (24) - runCycle [2, 24]
    # jump: lifted, stretched, the wand up behind; fall: hanging, the wand up overhead
    write_strip(os.path.join(OUT, 'jump_sheet.png'), [pose(i=k, sq=1.05 - 0.01 * k, wand=-120 + k * 5, hold='back') for k in range(4)])
    write_strip(os.path.join(OUT, 'fall_sheet.png'), [pose(i=k * 2, sq=0.98 + 0.01 * (k % 2), wand=-100 - k * 4, hold='head') for k in range(4)])
    Image.open(os.path.join(ART, 'crystal_dark_32x32_24f_20d.png')).convert('RGBA').save(os.path.join(OUT, 'crystal.png'))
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
    with open(JS, 'w') as f:
        f.write('// Generated by tools/sprites/emmy_sheet.py (from Mason\'s frames) - do not edit by hand.\n')
        f.write(f'// move animations in moves_sheet.png ({W}x{H} frames, {PER_ROW} to a row, feet at {MOVE[0]},{MOVE[2]}):\n')
        f.write('// move: [first frame, frame count, game ticks per frame, loops?]\n')
        f.write('export const EM_MOVES = {\n' + ''.join(f'  {json.dumps(k)}: {json.dumps(v)},\n' for k, v in table.items()) + '};\n')
    print('moves:', len(frames), 'frames ->', sh.size)
    for k, (a, n, s, *_) in table.items(): print(f'  {k}: {n} x {s} = {n * s} ticks')
    if preview:
        os.makedirs(preview, exist_ok=True)
        for k, (a, n, s, *_) in table.items():
            uniq = []
            for i in range(a, a + n):
                if not uniq or not np.array_equal(frames[i], frames[uniq[-1]]): uniq.append(i)
            row = Image.new('RGBA', (W * len(uniq), H), (150, 160, 190, 255))
            for j, i in enumerate(uniq): row.alpha_composite(ims[i], (j * W, 0))
            row.save(os.path.join(preview, k + '.png'))
        for n in ('idle', 'run', 'jump', 'fall'):
            im = Image.open(os.path.join(OUT, n + '_sheet.png')); bg = Image.new('RGBA', im.size, (150, 160, 190, 255)); bg.alpha_composite(im); bg.save(os.path.join(preview, '_' + n + '.png'))


if __name__ == '__main__':
    main()

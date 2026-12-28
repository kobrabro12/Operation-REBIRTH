"""The shop costumes (Trinkets > SHOP): each one is its own drawing, not just a recolour - new parts (crowns,
halos, collars, horns, visors, shades...), reshaped capes and robes, new weapons - on top of the costume's colours.

  python3 tools/sprites/shop_costumes.py [tricolore teatime liberty luckyred amber olive eclipse aurora celestial vampire sakura plague obsidian cyber verdant vapor glam
                                           sunset midnight frost holo] [--preview DIR]

How each fighter is done:
  Soul Summoner, Mr Wake  their puppets (ss_rig.py / mw_rig.py, cut from Mason's idle drawing) get the costume's
                          colours and new parts, then play every move (soul_summoner_moves.py / mr_wake_moves.py).
                          Mason's hand-made idle and run strips get the same changes grafted on, frame by frame
                          (costume_kit.graft finds each body part in the frame).
  Lacy                    her hand-drawn strips are repainted pixel by pixel, placed from the top of her scarf
                          (as hero_knight_samurai.py does); then hero_knight_moves.py builds her moves sheet.
  NU, AERO                their part drawings (nu_draw.py / aero_draw.py) get the colours and new parts, then
                          every animation is rebuilt (nu_moves.py build_all).
Output: public/assets/fighters/<fighter>/<costume>/<strip>_sheet.png - the same layout as the normal sheets, so the
game's frame indexes work for both. In the game each costume is a skin with `sheetSet` (src/fighters/skins.js).
"""
import os, sys, math
import math
import numpy as np
from PIL import Image
sys.path.insert(0, os.path.dirname(__file__))
import costume_kit as K

ROOT = os.path.join(os.path.dirname(__file__), '..', '..')
FIG = os.path.join(ROOT, 'public/assets/fighters')
PREVIEW = sys.argv[sys.argv.index('--preview') + 1] if '--preview' in sys.argv else None

def rad(cx, cy):
    yy, xx = np.mgrid[0:64, 0:64]
    return np.hypot(xx - cx, yy - cy), np.degrees(np.arctan2(yy - cy, xx - cx))

def blank(): return np.zeros((64, 64, 4), np.uint8)

# ====================================================================== SOUL SUMMONER
SSG = {'eyes': {'h': (318, 332), 'center': 324}, 'flame': {'h': (200, 215), 's': (0.3, 1), 'center': 207},
       'gold': {'h': (20, 46), 's': (0.45, 1), 'center': 37}, 'cape': {'h': (262, 298), 'center': 280},
       'armor': {'h': (0, 40), 's': (0, 0.3), 'v': (0.15, 1), 'center': 25}}

def cape_bottoms(lay):
    """for each column, the lowest pixel of the layer"""
    out = {}
    ys, xs = np.nonzero(lay[..., 3] > 0)
    for x, y in zip(xs, ys): out[x] = max(out.get(x, 0), y)
    return out

def ss_eclipse(N, L):
    G = [0x4a2c06, 0x8a5a12, 0xd0a030, 0xffdc80, 0xfff6d8]
    pal = {str(i): G[i] for i in range(5)}
    # a taller sunburst crown with a white-gold gem
    K.stamp(N['head'], 27, 0, ["......4......",
                               "..4...3...4..",
                               "..3..343..3..",
                               "4.2..232..2.4",
                               "3.21.121.12.3"], pal)
    # the cape: a torn hem, trimmed in gold
    cape = N['cape']
    for x, y in cape_bottoms(cape).items():
        if y < 44: continue
        cut = [0, 3, 1, 4, 2, 0, 2][x % 7]
        for d in range(cut): cape[y - d] [x] = 0
        yb = y - cut
        if cape[yb, x, 3]: K.put(cape, x, yb, G[2]); K.put(cape, x, yb - 1, G[1]) if cape[yb - 1, x, 3] else None
    # the eclipse: a black sun with a burning ring and corona behind his head
    cor = blank(); r, a = rad(33, 11)
    cor[(r > 8.4) & (r <= 9.4)] = (*K.hexrgb(G[1]), 255)
    cor[(r > 9.4) & (r <= 10.4)] = (*K.hexrgb(G[3]), 255)
    rays = (r > 11.2) & (r <= 14.5) & (((a + 375) % 30) < 7) & ((a > -40) & (a < 220))
    cor[rays] = (*K.hexrgb(G[2]), 255)
    cor[rays & (r > 13.2)] = (*K.hexrgb(G[4]), 255)
    return [('corona', cor, 'head', (34, 17), -1)], {'corona'}, None

def ss_aurora(N, L):
    ICE = {'o': 0x0c3a4a, '1': 0x1a9ab8, '2': 0x5ae0f8, '3': 0xbaffff, '4': 0xffffff}
    # a crown of ice shards
    K.stamp(N['head'], 27, 0, ["......o......",
                               "..o..o4o..o..",
                               ".o3o.o3o.o3o.",
                               "o3o2o232o2o3o",
                               "o2o1o121o1o2o"], ICE)
    # the cape: ribbons of green and magenta light rippling down it, and stars
    for n in N: aurora_paint(N[n], mask=ss_cape_mask(L[n]))      # (the cape's purple runs into the robe layers too)
    # ice on his front pauldron
    K.stamp(N['fupper'], 36, 19, ["..o..", ".o4o.", "o232o"], ICE, only_empty=True)
    return [], set(), lambda orig, out: aurora_paint(out, mask=ss_cape_mask(orig))

def ss_storm(N, L):
    """STORMCALLER: a crown of lightning bolts, a cape that is a thundercloud split by a lightning strike."""
    BOLT = {'o': 0x1a2030, '1': 0xc8a010, '2': 0xffe040, '3': 0xfff8c0, '4': 0xffffff}
    K.stamp(N['head'], 26, 0, ["..o....o....o..",
                               ".o3o..o4o..o3o.",
                               ".o2...32o...2o.",
                               "..o3..o23..3o..",
                               ".o21o.o12o.12o.",
                               "o2.1o.o21o.1.2o"], BOLT)
    for n in N: storm_paint(N[n], mask=ss_cape_mask(L[n]))
    # a little storm cloud of fur on his back pauldron
    K.stamp(N['bupper'], 15, 16, [".oo.", "o22o", ".oo."], {'o': 0x2a3448, '2': 0x8a9ab8}, only_empty=True)
    return [], set(), lambda orig, out: storm_paint(out, mask=ss_cape_mask(orig))

def storm_paint(cape, mask=None):
    """a thundercloud: billows of slate and blue-grey, and a jagged lightning bolt forking down through it"""
    ys, xs = np.nonzero(mask if mask is not None else cape[..., 3] > 0)
    if not len(xs): return
    x0, x1, y0, y1 = xs.min(), xs.max(), ys.min(), ys.max()
    bolt = set()
    bx = x0 + (x1 - x0) * 0.6
    for y in range(y0, y1 + 1):                                                  # the bolt: zigzags down, with a fork
        bx += [1.6, -1.2, 1.4, -1.8, 1.0][(y // 3) % 5] * 0.6
        bolt.add((int(round(bx)), y))
        if y > y0 + (y1 - y0) * 0.45 and y < y0 + (y1 - y0) * 0.75: bolt.add((int(round(bx - (y - y0 - (y1 - y0) * 0.45) * 0.8)), y))
    for x, y in zip(xs, ys):
        v = K.shade_of(cape[y, x])
        puff = math.sin(x * 0.7) * math.cos(y * 0.5) + math.sin((x + y) * 0.33)
        ramp = [0x1e2638, 0x303c58, 0x485676, 0x687896] if puff < 0.6 else [0x3a465e, 0x5a6a88, 0x8494b4, 0xb8c6dc]
        cape[y, x, :3] = K.hexrgb(K.ramp_pick(ramp, v, 0.0, 0.5))
        if (x, y) in bolt: cape[y, x, :3] = (255, 248, 192)
        elif (x - 1, y) in bolt or (x + 1, y) in bolt: cape[y, x, :3] = (255, 220, 64)

def ss_cape_mask(frame):
    """pixels of his cape (by its colours) in one of Mason's frames"""
    f = K.color_fn(SSG, {})
    m = np.zeros(frame.shape[:2], bool)
    ys, xs = np.nonzero(frame[..., 3] > 0)
    for x, y in zip(xs, ys):
        h, s_, v = K._rgb2hsv(*(int(c) for c in frame[y, x, :3]))
        if 262 <= h <= 298: m[y, x] = True
    return m

def aurora_paint(cape, mask=None):
    ys, xs = np.nonzero(mask if mask is not None else cape[..., 3] > 0)
    for x, y in zip(xs, ys):
        v = K.shade_of(cape[y, x])
        band = math.sin(x * 0.55 + y * 0.22)
        if band > 0.3: cape[y, x, :3] = K.hexrgb(K.ramp_pick([0x5a1a6a, 0xa02aa0, 0xe050c8, 0xff9ae8], v, 0.0, 0.42))
        elif band < -0.3: cape[y, x, :3] = K.hexrgb(K.ramp_pick([0x14604a, 0x22a070, 0x4ae890, 0xb8ffd8], v, 0.0, 0.42))
        else: cape[y, x, :3] = K.hexrgb(K.ramp_pick([0x0c3a5a, 0x16608a, 0x2a90c0, 0x6ad0f0], v, 0.0, 0.42))
        if (x * 13 + y * 7) % 41 == 0: cape[y, x, :3] = (255, 255, 255)

def ss_celestial(N, L):
    MOON = {'o': 0x1a2040, '1': 0x8a9ac8, '2': 0xc8d4f0, '3': 0xf4f8ff, 'c': 0x7ae8ff}
    # a silver crown with a star-shaped gem
    K.stamp(N['head'], 27, 0, ["......c......",
                               "..2..ccc..2..",
                               "..3...c...3..",
                               "2.21.121.12.2",
                               "3.21.121.12.3"], MOON)
    # a crescent moon rising behind his head
    m = blank(); r, _ = rad(33, 9); r2, _ = rad(37, 6)
    cres = (r <= 10.5) & (r2 > 9)
    m[cres] = (*K.hexrgb(MOON['2']), 255); m[cres & (r <= 9.5) & (r2 > 10.2)] = (*K.hexrgb(MOON['3']), 255)
    outline(m, MOON['o'])
    # the cape becomes the night sky
    for n in N: starfield_paint(N[n], mask=ss_cape_mask(L[n]))
    return [('moon', m, 'head', (34, 17), -1)], {'moon'}, lambda orig, out: starfield_paint(out, mask=ss_cape_mask(orig))

def starfield_paint(cape, mask=None):
    """the night sky: deep blue, a violet nebula drifting across, stars (some with a cross-shaped glint)"""
    ys, xs = np.nonzero(mask if mask is not None else cape[..., 3] > 0)
    for x, y in zip(xs, ys):
        v = K.shade_of(cape[y, x])
        neb = math.sin(x * 0.35 - y * 0.28)
        ramp = [0x2a1060, 0x4a1a8a, 0x7a3ab8, 0xb07ae0] if neb > 0.55 else [0x06081c, 0x0c1438, 0x162458, 0x24387a]
        cape[y, x, :3] = K.hexrgb(K.ramp_pick(ramp, v, 0.0, 0.42))
        k = (x * 31 + y * 17) % 53
        if k == 0: cape[y, x, :3] = (255, 255, 255)
        elif k in (7, 29): cape[y, x, :3] = (170, 200, 255)

def ss_olive(N, L):
    """OLIVE DRAB (the RIPHOOD code's costume): a steel helmet with netting instead of his crown, a chinstrap,
    a canvas belt of pouches across the chest - a WW2-era infantry look with no flags or insignia"""
    OL = [0x15180a, 0x2e3516, 0x4a5424, 0x667232, 0x86924a, 0xaab46a]
    hd = N['head']
    hd[:11] = 0                                                            # the crown comes off
    hel = blank()
    for y in range(3, 12):
        for x in range(22, 45):
            dy = (y - 10.5) / 7.0; dx = (x - 33) / (9.2 if y >= 10 else 7.6)
            if dx * dx + dy * dy > 1 or y > 11: continue
            lit = 1 - (dx + 1) * 0.35 - (y - 3) * 0.06                        # the light from the upper left
            c = OL[5] if lit > 0.62 else OL[4] if lit > 0.42 else OL[3] if lit > 0.22 else OL[2]
            if y >= 10: c = OL[2] if y == 10 else OL[1]                       # the brim
            if y < 10 and (x + y) % 4 == 0 and (x - y) % 4 == 0: c = OL[1]   # the netting
            hel[y, x] = (*K.hexrgb(c), 255)
    outline(hel, OL[0])
    for y in range(12, 18): K.put(hd, 27 + (y - 12) // 3, y, 0x5a4424)     # the chinstrap, down the side of his face
    for y in range(12, 18): K.put(hd, 39 - (y - 12) // 3, y, 0x3a2a14)
    # a canvas webbing belt across the chest, with ammo pouches
    t = N['torso']; ys, xs = np.nonzero(t[..., 3] > 0)
    if len(ys):
        top, bot = ys.min(), ys.max()
        for x, y in zip(xs, ys):
            d = (x - xs.min()) - (y - top) * 0.9
            if 6 <= d <= 8: t[y, x, :3] = K.hexrgb(0x8a7a4a if d < 8 else 0x5a4c2a)
            if top + (bot - top) * 0.62 <= y <= top + (bot - top) * 0.62 + 1: t[y, x, :3] = K.hexrgb(0x7a6a3a)
        my = int(top + (bot - top) * 0.62) + 2
        for px in range(xs.min() + 3, xs.max() - 2, 4): K.stamp(t, px, my, ["ooo", "o1o", "ooo"], {'o': 0x4a3e22, '1': 0x8a7a4a}, only_full=True)
    return [('helmet', hel, 'head', (33, 16), 1.5)], set(), None

def ss_tricolore(N, L):
    """TRICOLORE (from the shop's nesting dolls): a black bicorne hat with a blue-white-red cockade and gold lace in
    place of his crown, a cape in three bands of blue, white and red, and a white sash across his silver breastplate"""
    hd = N['head']; hd[:11] = 0                                                # the crown comes off
    hat = blank()
    poly(hat, [(19, 11), (22, 6), (27, 3), (33, 2), (39, 3), (44, 6), (47, 11), (42, 10), (33, 9), (24, 10)], 0x16141c)
    for x in range(20, 47):                                                     # the lace along its edge, a shine on the crown
        for y in range(1, 12):
            if hat[y, x, 3] and not hat[y - 1, x, 3]: K.put(hat, x, y, 0xd8a838)
    for x, y in ((27, 5), (28, 4), (30, 4), (31, 3)): K.put(hat, x, y, 0x3a3644)
    K.stamp(hat, 36, 4, [".bbb.", "bwwwb", "bwrwb", "bwwwb", ".bbb."], {'b': 0x2a4ab8, 'w': 0xf4f4f8, 'r': 0xe0303a})   # the cockade
    outline(hat, 0x08060c)
    for n in N: tricolore_paint(N[n], mask=ss_cape_mask(L[n]))
    t = N['torso']; ys, xs = np.nonzero(t[..., 3] > 0)                          # a white sash from shoulder to hip
    if len(ys):
        for x, y in zip(xs, ys):
            d = (x - xs.min()) - (y - ys.min()) * 0.85
            if 5 <= d <= 7: t[y, x, :3] = K.hexrgb(0xf4f4f8 if d < 7 else 0xb8bcd0)
    return [('bicorne', hat, 'head', (33, 16), 1.5)], set(), lambda orig, out: tricolore_paint(out, mask=ss_cape_mask(orig))

def tricolore_paint(cape, mask=None):
    """the cape in three bands - blue, white, red - shaded by how lit the original pixel was"""
    ys, xs = np.nonzero(mask if mask is not None else cape[..., 3] > 0)
    if not len(xs): return
    x0, x1 = xs.min(), xs.max() + 1; w = max(1, x1 - x0)
    for x, y in zip(xs, ys):
        v = K.shade_of(cape[y, x]); band = (x - x0) * 3 // w
        ramp = [[0x0e1a5a, 0x1a2e8a, 0x2a4ab8, 0x4a6ad8], [0x9098b0, 0xc8ccdc, 0xecedf4, 0xffffff], [0x6a0a12, 0xa8141e, 0xe0303a, 0xff6a6a]][min(2, band)]
        cape[y, x, :3] = K.hexrgb(K.ramp_pick(ramp, v, 0.0, 0.42))

def ss_sleep(N, L):
    """SLEEPWALKER (LOST): armour gone soft as candle wax, a deep crimson wax cape running in drips, a crown of three lit
    candles, wax dripping off his shoulders, a candle-flame soul."""
    K.stamp(N['head'], 27, 0, ["..f...f...f..",
                               "..y...y...y..",
                               "..o...o...o..",
                               ".wd..wd..wd..",
                               ".wd..wd..wd..",
                               ".w...wd..w..."], {'f': 0xff8a1a, 'y': 0xfff0a0, 'o': 0x2a1a10, 'w': 0xf4ead0, 'd': 0xc8b890}, only_empty=True)
    cape = N['cape']                                                             # the cape's hem drips
    for x, y in cape_bottoms(cape).items():
        if y < 40 or x % 3: continue
        n = 2 + (x * 7) % 5
        for d in range(1, n + 1):
            if y + d <= 63: K.put(cape, x, y + d, 0x7a0a14 if d < n else 0x5a0810)
    for n in ('bupper', 'fupper', 'torso'):                                      # wax runs off his shoulders and chest
        lay = N.get(n)
        if lay is None: continue
        for x, y in cape_bottoms(lay).items():
            if (x * 5) % 7: continue
            for d in range(1, 3 + x % 3):
                if y + d <= 63 and lay[y + d, x, 3] == 0: K.put(lay, x, y + d, 0xf4ead0 if d < 2 else 0xc8b890)
    for n in N: wax_paint(N[n], mask=ss_cape_mask(L[n]))
    return [], set(), lambda orig, out: wax_paint(out, mask=ss_cape_mask(orig))

def wax_paint(cape, mask=None):
    """streaks of melted wax running down the cape: lighter runs every few columns"""
    ys, xs = np.nonzero(mask if mask is not None else cape[..., 3] > 0)
    for x, y in zip(xs, ys):
        if x % 5 == 1 and (y + x * 3) % 11 < 5: cape[y, x, :3] = K.hexrgb(0xb0182a)

SS_LOOKS = {
    'sleep': (ss_sleep, {'armor': {'to': 42, 'satAdd': 0.1, 'val': 3.1}, 'cape': {'to': 352, 'sat': 1.1, 'val': 1.0}, 'gold': {'to': 30, 'sat': 0.7, 'val': 0.62}, 'flame': {'to': 38, 'sat': 0.9, 'val': 1.35}, 'eyes': {'to': 30, 'sat': 0.5, 'val': 0.9}}, (255, 214, 140)),
    'tricolore': (ss_tricolore, {'armor': {'sat': 0.08, 'val': 1.55}, 'gold': {'to': 44, 'sat': 1.0, 'val': 1.15}, 'flame': {'to': 356, 'sat': 1.1, 'val': 1.2}, 'eyes': {'to': 220, 'sat': 0.9, 'val': 1.3}}, (232, 64, 72)),
    'olive': (ss_olive, {'armor': {'hue': 70, 'satAdd': 0.2, 'val': 0.85}, 'cape': {'to': 42, 'sat': 0.95, 'val': 1.75}, 'gold': {'to': 40, 'sat': 0.55, 'val': 0.9}, 'flame': {'to': 32, 'sat': 1.0, 'val': 1.2}, 'eyes': {'to': 18, 'sat': 1.0, 'val': 1.2}}, (200, 186, 120)),
    'eclipse': (ss_eclipse, {'armor': {'sat': 0.2, 'val': 0.32}, 'cape': {'sat': 0.15, 'val': 0.35}, 'gold': {'to': 44, 'sat': 1.1, 'val': 1.25}, 'flame': {'to': 46, 'sat': 0.35, 'val': 1.35}, 'eyes': {'to': 48, 'sat': 0.3, 'val': 1.3}}, (255, 220, 128)),
    'celestial': (ss_celestial, {'armor': {'to': 222, 'sat': 0.25, 'val': 1.35}, 'gold': {'to': 210, 'sat': 0.35, 'val': 1.3}, 'flame': {'to': 196, 'sat': 0.55, 'val': 1.3}, 'eyes': {'to': 188, 'sat': 0.9, 'val': 1.3}, 'cape': {'to': 230, 'sat': 0.8, 'val': 0.5}}, (180, 210, 255)),
    'storm': (ss_storm, {'armor': {'to': 212, 'satAdd': 0.18, 'val': 2.2}, 'gold': {'to': 50, 'sat': 1.15, 'val': 1.3}, 'flame': {'to': 188, 'sat': 0.7, 'val': 1.4}, 'eyes': {'to': 52, 'sat': 1.0, 'val': 1.35}, 'cape': {'to': 220, 'sat': 0.35, 'val': 1.1}}, (255, 230, 80)),
    'aurora': (ss_aurora, {'cape': {'to': 172, 'sat': 1.4, 'val': 0.9}, 'flame': {'to': 312, 'sat': 1.1, 'val': 1.15}, 'gold': {'sat': 0.12, 'val': 1.2}, 'eyes': {'to': 160, 'val': 1.2}, 'armor': {'to': 200, 'satAdd': 0.12, 'val': 0.8}}, (90, 224, 248)),
}

def build_ss(name):
    import ss_rig, soul_summoner_moves as SSM
    edit, rules, ghost = SS_LOOKS[name]
    src = os.path.join(FIG, 'soul-summoner')
    sheet = np.array(Image.open(os.path.join(src, 'idle_sheet.png')).convert('RGBA'))
    base, L, flames = ss_rig.layers_from(sheet)
    fn = K.color_fn(SSG, rules); rc = lambda a: K.recolor(a, SSG, rules, fn)
    N = {n: rc(L[n]) for n in L}; NF = [rc(f) for f in flames]
    extras, behind, paint = edit(N, L)
    small, big = K.rig_from(N, ss_rig.ORDER, ss_rig.PARENT, ss_rig.FEET, (112, 104), (24, 36), follow=SSM.FOLLOW,
                            variants={'flame': NF}, upright={'flame': 0.75, 'cape': 0.55}, extras=extras)
    out = os.path.join(src, name); os.makedirs(out, exist_ok=True)
    SSM.SMALL, SSM.BIG, SSM.DIR, SSM.JS, SSM.GHOST = small, big, out, os.devnull, ghost
    moves = SSM.build()
    for strip in ('idle', 'run', 'juggle'):
        frames = K.strip_frames(Image.open(os.path.join(src, strip + '_sheet.png')), 64, 64)
        res = [K.graft(f, L, N, rc, extras, parts=[p for p in ss_rig.ORDER if p != 'flame'], search=4 if strip == 'idle' else 7, behind=behind, paint=paint) for f in frames]
        K.save_strip(res, os.path.join(out, strip + '_sheet.png'), 64, 64)
    return moves


# ====================================================================== MR WAKE
MWG = {'robe': {'h': (325, 350), 's': (0.4, 1), 'center': 334}, 'magic': {'h': (255, 285), 's': (0.25, 1), 'v': (0.4, 1), 'center': 268},
       'cloth': {'h': (255, 300), 's': (0.15, 0.6), 'v': (0.15, 0.4), 'center': 268}, 'wood': {'h': (15, 40), 's': (0.4, 1), 'center': 27},
       'staff': {'s': (0, 0.12), 'v': (0.12, 0.4), 'center': 0}}

def poly(lay, pts, col):
    from PIL import ImageDraw
    im = Image.fromarray(lay, 'RGBA'); ImageDraw.Draw(im).polygon(pts, fill=(*K.hexrgb(col), 255))
    lay[:] = np.array(im)

def outline(lay, col, only=None):
    """a 1 px outline round everything in the layer (or round the mask `only`)"""
    m = lay[..., 3] > 0 if only is None else only
    o = np.zeros_like(m)
    o[1:] |= m[:-1]; o[:-1] |= m[1:]; o[:, 1:] |= m[:, :-1]; o[:, :-1] |= m[:, 1:]
    o &= ~m & (lay[..., 3] == 0)
    lay[o] = (*K.hexrgb(col), 255)

def scallop(lay, depth, edge, period=5, below=40):
    """cuts the bottom edge of a layer into scallops (a bat wing's hem), edged in `edge`"""
    for x, y in cape_bottoms(lay).items():
        if y < below: continue
        cut = round(depth * abs(math.sin(x * math.pi / period)))
        for d in range(cut): lay[y - d, x] = 0
        if lay[y - cut, x, 3]: K.put(lay, x, y - cut, edge)

def mw_vampire(N, L):
    R = [0x2a0408, 0x6a0a14, 0xb01a28, 0xe8384a]
    # a tall, flared collar behind his head: black outside, blood-red lining
    col = blank()
    poly(col, [(24, 12), (33, 18), (37, 23), (41, 23), (45, 18), (54, 13), (50, 21), (44, 26), (34, 26), (28, 21)], 0x120a12)
    poly(col, [(26, 14), (34, 19), (37, 22), (41, 22), (45, 19), (52, 15), (48, 21), (43, 24), (35, 24), (29, 20)], R[2])
    for x, y in ((27, 15), (28, 17), (51, 16), (50, 18), (29, 19), (49, 20)): K.put(col, x, y, R[3])
    outline(col, 0x08040a)
    # bat wings on the staff head, either side of the (now blood-red) gem
    WING = {'o': 0x0a060c, 'w': 0x2a1a2e, 'r': R[2]}
    K.stamp(N['staff'], 2, 9, ["o.....",
                               "oo...o",
                               "owo.oo",
                               "owwoww",
                               "owwwwo",
                               ".orwwo",
                               "..oro."], WING, only_empty=True)
    K.stamp(N['staff'], 19, 8, [".....o",
                                "o...oo",
                                "oo.owo",
                                "wwowwo",
                                "owwwwo",
                                "owwro.",
                                ".oro.."], WING, only_empty=True)
    # the cloak's hem cut into bat-wing scallops
    scallop(N['cape'], 3, R[2]); scallop(N['bskirt'], 2, R[2], 4, 50); scallop(N['fskirt'], 2, R[2], 4, 50)
    return [('collar', col, 'torso', (38, 21), 10.5)], {'collar'}, None

def mw_sakura(N, L):
    P = {'o': 0x8a2a4a, '1': 0xe86a9a, '2': 0xffb0cc, '3': 0xffe4ee, 'y': 0xffe060, 'b': 0x4a2a1a, 'B': 0x6a3e24}
    FLOWER = [".2.", "2y2", ".1."]
    BIG = [".22.", "23y2", "2y31", ".11."]
    # a blossom branch along his hat brim
    h = N['head']
    for x in range(30, 50): K.put(h, x, 10 + (1 if 36 <= x <= 43 else 0) - (1 if x > 46 else 0), P['b'] if x % 3 else P['B'])
    for (x, y, art) in ((29, 7, BIG), (34, 8, FLOWER), (40, 9, BIG), (45, 7, FLOWER), (48, 9, FLOWER)): K.stamp(h, x, y, art, P)
    # blossoms up the staff, and a big bloom round the gem
    ax, ay, bx, by = 14, 15, 59, 33
    for t in (0.22, 0.4, 0.62, 0.8):
        x, y = round(ax + (bx - ax) * t), round(ay + (by - ay) * t)
        K.stamp(N['staff'], x - 1, y - 3, FLOWER, P)
    K.stamp(N['staff'], 8, 8, ["..2.2..", ".2121..", "212y212", ".2y3y2.", "212y212", ".21212.", "..2.2.."], P, only_empty=True)
    # blossom prints scattered over the robe and cloak
    for n in ('cape', 'bskirt', 'fskirt'):
        lay = N[n]; spots = []
        ys, xs = np.nonzero(lay[..., 3] > 0)
        for x, y in sorted(zip(xs, ys)):
            if all(lay[y + dy, x + dx, 3] for dx in range(3) for dy in range(3) if y + dy < 64 and x + dx < 64) and all(abs(x - a) + abs(y - b) > 11 for a, b in spots) and (x * 5 + y * 3) % 4 == 0:
                spots.append((x, y)); K.stamp(lay, x, y, FLOWER, P, only_full=True)
    return [], set(), None

def mw_plague(N, L):
    # Ivory respirator, jade lenses, brass quarantine regalia and a caged soul lantern.
    P={'o':0x121d20,'1':0x5d695c,'2':0xa7b899,'3':0xd9dfbe,'4':0xfff4d0,'b':0x927344,'g':0xbee87e,'j':0x4da773}
    hd=N['head']
    for y in range(8,23):
        for x in range(32,47):
            if hd[y,x,3]:
                r,g,b=(int(c) for c in hd[y,x,:3]);h,sa,v=K._rgb2hsv(r,g,b)
                if v>.65 and sa<.3: hd[y,x,:3]=K.hexrgb(0xe5e5c8 if v>.85 else 0xa7b899)
    K.stamp(hd,42,14,['ooo.......','3443oo....','233443ooo.','122233443o','.oo11122oo','....oooo..'],P)
    K.stamp(hd,37,12,['obbbbo','bgggjb','bg44jb','objjbo'],P)
    # Brass hatband, broad black brim and a wax seal, all head-rigged.
    K.stamp(hd,29,8,['obbbbbbbbbbbbbbo','o11111111111111o'],P)
    K.stamp(hd,31,5,['.b.','bgb','.b.'],P)
    for name in ('cape','bskirt','fskirt','torso'):
        lay=N[name];ys,xs=np.nonzero(lay[...,3]>0)
        for x,y in zip(xs,ys):
            if y>31 and y<58 and (x*3+y)%19==0: K.put(lay,x,y,0x788052)
            if y>40 and (y%9==0) and x+1<64 and not lay[y,x+1,3]: K.put(lay,x,y,0xb79b61)
    # Raised brass collar, buttons and alchemical embroidery.
    K.stamp(N['torso'],35,23,['b......b','ob....bo','.b.oo.b.','..bgjb..','...bb...'],P,only_full=True)
    for y in (32,37,42): K.stamp(N['torso'],42,y,['b','g'],P,only_full=True)
    staff=N['staff']
    K.stamp(staff,8,7,['.....b.....','....b.b....','...bbbbb...','..booooob..','.bojjjjjob.','.bojjggjob.','.bojg4gjob.','.bojjggjob.','.bojjjjjob.','.bojjjjjob.','..booooob..','...bbbbb...','....b.b....','.....b.....'],P)
    return [], set(), None

def mw_teatime(N, L):
    """TEATIME (from the shop's nesting dolls): a red tartan cloak, a band of tartan round his hat, a fine porcelain
    teapot - white with blue flowers - in place of the gem on his staff, and a gold monocle"""
    for n in ('cape', 'bskirt', 'fskirt'): tartan_paint(N[n])
    h = N['head']
    for x in range(30, 50):                                                     # the hat band
        y = 10 + (1 if 36 <= x <= 43 else 0) - (1 if x > 46 else 0)
        for d in (0, 1):
            if h[y + d, x, 3]: K.put(h, x, y + d, 0xc8202a if (x + d) % 4 else 0x1a3a2a)
    K.stamp(N['staff'], 6, 8, ["....oo....",
                               "...o33o...",
                               ".oo3333o..",
                               "o3333b33o.",
                               "o33bwb33oooo",
                               "o333b3333o.o",
                               "o3b333b33o..",
                               ".o333333o...",
                               "..oooooo...."], {'o': 0x3a4a6a, '3': 0xf4f4f8, 'b': 0x2a5ad8, 'w': 0xffffff})
    K.stamp(N['staff'], 9, 4, ["..w.", ".w..", "..w.", ".w.."], {'w': 0xd8dce8}, only_empty=True)   # a wisp of steam
    for x, y in ((40, 13), (41, 13), (42, 14), (39, 14), (40, 15), (41, 15)): K.put(h, x, y, 0xe8c040) if h[y, x, 3] else None   # the monocle's rim
    for y in range(16, 22): K.put(h, 42, y, 0xc8a030) if h[y, 42, 3] else None                                                   # and its chain
    return [], set(), None

def mw_artist(N, L):
    """THE ARTIST (made for the fight with SMUDGE): a cream painter's smock spattered with every colour, a red beret
    with a stalk on top in place of his hat's band, a palette-knife-straight posture - and his staff is now a giant
    paintbrush: a silver ferrule and a fat bristle tuft loaded with dripping red paint where the gem was"""
    P = {'o': 0x2a1a12, 'f': 0xc8ccd8, 'F': 0xf0f2f8, 'b': 0xe8c890, 'B': 0xc89a60, 'r': 0xff2a4a, 'R': 0xb01830, 'w': 0xffd0d8}
    SPL = [0xff2a4a, 0x2a8aff, 0xffd400, 0x2ad060, 0xff8a1a, 0xb04ae0]
    for n in ('cape', 'bskirt', 'fskirt', 'torso'):                              # paint spatters all over the smock
        lay = N[n]; ys, xs = np.nonzero(lay[..., 3] > 0)
        for x, y in zip(xs, ys):
            k = (x * 7 + y * 13) % 41
            if k == 0 or (k == 1 and (x + y) % 3 == 0):
                c = SPL[(x * 3 + y) % len(SPL)]
                for dx, dy in ((0, 0), (1, 0), (0, 1)) if k == 0 else ((0, 0),):
                    if y + dy < 64 and x + dx < 64 and lay[y + dy, x + dx, 3]: K.put(lay, x + dx, y + dy, c)
    h = N['head']
    for x in range(30, 50):                                                     # a paint-stained band where the hat meets the head
        y = 10 + (1 if 36 <= x <= 43 else 0) - (1 if x > 46 else 0)
        if h[y, x, 3]: K.put(h, x, y, SPL[(x // 3) % len(SPL)])
    K.stamp(h, 38, 2, ['.oo.', 'orro', '.oR.'], P, only_empty=True)            # the beret's little stalk
    staff = N['staff']                                                          # the gem becomes a paintbrush head
    K.stamp(staff, 6, 3, ['....oo.....',
                          '...orro....',
                          '..orrrro...',
                          '..orwrrro..',
                          '.orrrrrro..',
                          '.orrrwrrro.',
                          '.oRrrrrrRo.',
                          '..oRrrrRo..',
                          '..offFffo..',
                          '..oFffFfo..',
                          '..offFffo..',
                          '...oBbbo...'], P)
    for x, y in ((9, 15), (9, 16), (13, 16), (13, 17), (13, 18)): K.put(staff, x, y, P['r']) if not staff[y, x, 3] else None   # drips off the tuft
    return [], set(), None

def mw_pharaoh(N, L):
    """SUN PHARAOH: his hat becomes a striped lapis-and-gold headdress with a gold cobra at the brow, a broad
    beaded collar, gold hems on the robes, and a blazing sun disk crowning the gold staff."""
    G = {'o': 0x3a2208, '1': 0x9a6a14, '2': 0xe0aa30, '3': 0xffe07a, '4': 0xfff8d8, 'r': 0xd8301a, 'R': 0xff7a3a, 't': 0x1ab0a8, 'b': 0x1a3a9a}
    LAPIS = [0x0a1446, 0x14247a, 0x2a44b8, 0x5a7ae8]
    GOLD = [0x6a440c, 0xb07e1c, 0xe8b440, 0xffe490]
    h = N['head']
    ys, xs = np.nonzero(h[..., 3] > 0)
    for x, y in zip(xs, ys):                                                       # the headdress: stripes on the hat (not the white mask)
        c = h[y, x, :3]
        if y > 15 or max(c) > 200 and min(c) > 170: continue
        v = K.shade_of(c)
        h[y, x, :3] = K.hexrgb(K.ramp_pick(GOLD if (y // 2) % 2 else LAPIS, v, 0.0, 0.5))
    K.stamp(h, 37, 6, [".o.", "o3o", "o2o", ".2.", "o1o"], G)                       # the cobra at his brow
    K.stamp(h, 36, 4, ["..oo..", ".o32o.", ".o2ro."], G)
    K.stamp(N['torso'], 30, 17, ["o2t2b2t2b2t2o", ".o2t2b2t2b2o.", "..o3333333o.."], G, only_full=True)   # the broad collar
    for n in ('cape', 'bskirt', 'fskirt', 'torso'):                              # gold hems
        lay = N[n]
        for x in range(64):
            col = np.nonzero(lay[:, x, 3] > 0)[0]
            if len(col) and col.max() > 40:
                yb = col.max(); K.put(lay, x, yb, G['2']); K.put(lay, x, yb - 1, G['1'] if (x % 3) else G['3'])
    K.stamp(N['staff'], 6, 6, ["..3.3.3..", ".3o222o3.", "3o2RRR2o3", ".2RrrrR2.", "32RrrrR23", ".2RrrrR2.", "3o2RRR2o3", ".3o222o3.", "..3.3.3.."], G)   # the sun disk
    return [], set(), None

def tartan_paint(lay):
    """a red tartan: red ground, dark green and navy bands crossing, thin yellow and white lines - shaded by the original"""
    ys, xs = np.nonzero(lay[..., 3] > 0)
    for x, y in zip(xs, ys):
        v = K.shade_of(lay[y, x]); k = max(0.35, min(1.25, v / 0.32))
        bx, by = x % 12, y % 12
        c = (176, 24, 34)
        if bx in (4, 5, 6) or by in (4, 5, 6): c = (24, 70, 44) if (bx in (4, 5, 6)) != (by in (4, 5, 6)) else (16, 28, 64)
        if bx == 10 or by == 10: c = (230, 196, 60)
        if bx == 0 or by == 0: c = (232, 228, 220)
        lay[y, x, :3] = tuple(min(255, int(ch * k)) for ch in c)

MW_LOOKS = {
    'artist': (mw_artist, {'robe': {'to': 40, 'sat': 0.22, 'val': 2.1}, 'magic': {'to': 210, 'sat': 1.2, 'val': 1.2}, 'cloth': {'to': 356, 'sat': 1.3, 'val': 1.25}, 'wood': {'to': 30, 'sat': 0.8, 'val': 1.1}}),
    'teatime': (mw_teatime, {'robe': {'to': 224, 'sat': 1.0, 'val': 0.75}, 'magic': {'to': 214, 'sat': 0.8, 'val': 1.2}, 'cloth': {'to': 220, 'sat': 0.6}, 'wood': {'to': 28, 'sat': 0.8, 'val': 1.0}}),
    'vampire': (mw_vampire, {'robe': {'to': 350, 'sat': 1.15, 'val': 0.55}, 'magic': {'to': 356, 'sat': 1.2, 'val': 1.15}, 'cloth': {'to': 330, 'sat': 0.6, 'val': 0.45}, 'wood': {'sat': 0.1, 'val': 1.3}}),
    'plague': (mw_plague, {'robe': {'to': 150, 'sat': 0.25, 'val': 0.42}, 'magic': {'to': 118, 'sat': 1.1, 'val': 1.15}, 'cloth': {'to': 28, 'sat': 0.9, 'val': 1.1}, 'wood': {'to': 20, 'sat': 0.3, 'val': 0.6}}),
    'pharaoh': (mw_pharaoh, {'robe': {'to': 224, 'sat': 1.0, 'val': 0.85}, 'magic': {'to': 40, 'sat': 1.1, 'val': 1.3}, 'cloth': {'to': 214, 'sat': 0.9, 'val': 1.0}, 'wood': {'to': 42, 'sat': 0.9, 'val': 1.3}, 'staff': {'to': 42, 'satAdd': 0.65, 'val': 2.6}}),
    'sakura': (mw_sakura, {'robe': {'to': 334, 'sat': 0.55, 'val': 1.9}, 'magic': {'to': 340, 'sat': 0.4, 'val': 1.3}, 'cloth': {'to': 300, 'sat': 0.9, 'val': 1.3}, 'wood': {'to': 18, 'sat': 0.7, 'val': 0.8}}),
}

def build_mw(name):
    import mw_rig, mr_wake_moves as MWM
    edit, rules = MW_LOOKS[name]
    src = os.path.join(FIG, 'mr-wake')
    base = np.array(Image.open(os.path.join(src, 'idle_sheet.png')).convert('RGBA'))[:64, :64]
    L = mw_rig.layers_from(base)
    fn = K.color_fn(MWG, rules); rc = lambda a: K.recolor(a, MWG, rules, fn)
    N = {n: rc(L[n]) for n in L}
    extras, behind, paint = edit(N, L)
    small, big = K.rig_from(N, mw_rig.ORDER, mw_rig.PARENT, mw_rig.FEET, (176, 120), (56, 48), follow=MWM.FOLLOW, upright={'cape': 0.5}, extras=extras)
    nbase = rc(base)
    real = mw_rig.build_rig
    mw_rig.build_rig = lambda *a, **kw: (small, big, N, nbase)
    os.makedirs(os.path.join(src, name), exist_ok=True)
    try: moves, _ = MWM.build('idle_sheet.png', name)
    finally: mw_rig.build_rig = real
    out = os.path.join(src, name)
    parts = [p for p in mw_rig.ORDER if L[p][..., 3].any()]
    for strip in ('idle', 'run'):
        frames = K.strip_frames(Image.open(os.path.join(src, strip + '_sheet.png')), 64, 64)
        res = [K.graft(f, L, N, rc, extras, parts=parts, search=4 if strip == 'idle' else 7, behind=behind, paint=paint) for f in frames]
        K.save_strip(res, os.path.join(out, strip + '_sheet.png'), 64, 64)
    return moves


# ====================================================================== LACY
def hk_helpers():
    import importlib.util
    path = os.path.join(os.path.dirname(__file__), 'hero_knight_samurai.py')
    src = open(path).read(); ns = {'__file__': path}
    exec(src[:src.index("od = os.path.join")], ns)          # just the helpers (anchor, blade finding...), not the samurai run
    return ns

def hk_look(frame, H, look, fallback=None):
    FW, FH = H['FW'], H['FH']
    hsv, ramp, is_red, is_plate, is_cloth, is_grey = H['hsv'], H['ramp'], H['is_red'], H['is_plate'], H['is_cloth'], H['is_grey']
    BLADE = H['BLADE']
    out = frame.copy(); px = out.load(); src = frame.load()
    a = H['anchor'](frame) or fallback
    if not a: return out
    ax, ay = round(a[0]), round(a[1])
    blade = set(H['blade_pixels'](src))
    helmet = lambda x, y: ax - 6 <= x <= ax + 10 and ay - 11 <= y <= ay and is_grey(src[x, y]) and src[x, y][:3] not in BLADE
    helm_pts = []
    for y in range(FH):
        for x in range(FW):
            p = src[x, y]
            if p[3] == 0: continue
            if p[3] < 255 and p[:3] == (255, 255, 255): px[x, y] = look['swipe'] + (p[3],); continue
            h, s_, v = hsv(p)
            inside = all(0 <= x + dx < FW and 0 <= y + dy < FH and is_plate(src[x + dx, y + dy]) for dx, dy in ((1, 0), (-1, 0), (0, 1), (0, -1)))
            if is_plate(p): px[x, y] = look['plate'](x - ax, y - ay, v, inside) + (255,)
            elif is_cloth(p): px[x, y] = ramp(look['cloth'], v, 0.2, 0.32) + (255,)
            elif is_red(p): px[x, y] = (look['scarf_fn'](x - ax, y - ay, v) if look.get('scarf_fn') else ramp(look['scarf'], v, 0.4, 0.56)) + (255,)
            elif helmet(x, y): px[x, y] = ramp(look['helm'], v, 0.26, 0.66) + (255,); helm_pts.append((x, y))
            elif (x, y) in blade or p[:3] in BLADE: px[x, y] = look['blade']((x, y), v) + (255,)
            elif is_grey(p) and v < 0.68 and x >= ax - 2 and y > ay - 4: px[x, y] = ramp(look['glove'], v, 0.26, 0.66) + (255,)
            elif is_grey(p) and v >= 0.68 and look.get('hair'): px[x, y] = look['hair'](v) + (255,)
    if blade and look.get('glow'):                                  # a glow round the blade
        for (x, y) in blade:
            for dx, dy in ((1, 0), (-1, 0), (0, 1), (0, -1), (1, 1), (-1, -1)):
                X, Y = x + dx, y + dy
                if 0 <= X < FW and 0 <= Y < FH and src[X, Y][3] == 0 and px[X, Y][3] == 0: px[X, Y] = look['glow']
    if helm_pts and look.get('crown'): look['crown'](px, src, helm_pts, FW, FH)
    if look.get('post'): look['post'](px, src, FW, FH, is_plate)
    return out

def horns(px, src, pts, FW, FH):
    """two obsidian horns sweeping up and back off her helmet, glowing at the tips"""
    top = min(y for x, y in pts); xs = [x for x, y in pts if y <= top + 1]; tx = round(sum(xs) / len(xs))
    D, M, T = (34, 22, 40), (70, 46, 80), (255, 150, 40)
    for side, path in ((-1, [(0, 0), (0, -1), (-1, -2), (-1, -3), (-2, -4), (-3, -4)]), (1, [(0, 0), (0, -1), (1, -2), (1, -3), (2, -4), (3, -5)])):
        bx = tx + side * 3
        for i, (dx, dy) in enumerate(path):
            X, Y = bx + dx, top + dy
            if 0 <= X < FW and 0 <= Y < FH and src[X, Y][3] < 255:
                px[X, Y] = (T if i >= len(path) - 1 else M if i % 2 else D) + (255,)
            if 0 <= X + side < FW and 0 <= Y < FH and i < 3 and src[X + side, Y][3] < 255: px[X + side, Y] = D + (255,)

def visor(px, src, pts, FW, FH):
    """a glowing cyan visor band across her helmet, poking out at the front"""
    top = min(y for x, y in pts); bot = max(y for x, y in pts); vy = top + max(2, (bot - top) // 2)
    row = [x for x, y in pts if y == vy]
    if not row: return
    for x in range(min(row), max(row) + 3):
        if 0 <= x < FW:
            px[x, vy] = (120, 250, 255, 255) if (x - min(row)) % 4 else (255, 255, 255, 255)
            if 0 <= vy + 1 < FH and src[x, vy + 1][3]: px[x, vy + 1] = (20, 160, 200, 255)

def obsidian_plate(dx, dy, v, inside):
    glass = [(16, 10, 22), (30, 20, 40), (50, 34, 62), (80, 56, 96), (130, 104, 150)]
    if inside and ((dx * 3 + dy * 5) % 13 == 0 or (dx * 5 - dy * 2) % 17 == 0): return (255, 120 + (dx * 7 + dy) % 3 * 40, 30)   # lava in the cracks
    return glass[min(4, int(max(0, v - 0.2) / 0.55 * 5))]

def obsidian_blade(p, v):
    x, y = p
    return (255, 200, 80) if (x + y) % 4 == 0 else (255, 110, 30) if (x + y) % 4 == 2 else (40, 26, 50)

def cyber_plate(dx, dy, v, inside):
    chrome = [(60, 70, 96), (110, 124, 150), (170, 186, 206), (220, 232, 244), (250, 252, 255)]
    if inside and (dy % 6 == 3 or (dx % 7 == 2 and dy % 6 > 3)): return (0, 230, 255)            # circuit lines
    return chrome[min(4, int(max(0, v - 0.2) / 0.55 * 5))]

def cyber_blade(p, v): return (255, 255, 255) if v > 0.77 else (255, 90, 220)

def leaf_crown(px, src, pts, FW, FH):
    """leaves sprouting from the top of her helmet"""
    top = min(y for x, y in pts); xs = sorted(x for x, y in pts if y <= top + 1)
    for i, x in enumerate(range(xs[0] - 1, xs[-1] + 2, 2)):
        h = 2 + (i % 2)
        for d in range(h):
            Y = top - 1 - d
            if 0 <= x < FW and 0 <= Y < FH and src[x, Y][3] < 255: px[x, Y] = ((90, 190, 70) if d < h - 1 else (180, 240, 110)) + (255,)

def verdant_plate(dx, dy, v, inside):
    bark = [(40, 26, 16), (70, 46, 26), (104, 72, 40), (140, 104, 60), (176, 140, 90)]
    if inside and ((dx * 2 + dy * 3) % 11 == 0 or (dx - dy) % 9 == 0): return (70, 140, 50) if v < 0.6 else (110, 180, 70)   # moss in the grain
    if inside and dy % 5 == 0: return (52, 34, 20)                                                     # bark ridges
    return bark[min(4, int(max(0, v - 0.2) / 0.55 * 5))]

def verdant_blade(p, v):
    x, y = p
    return (230, 255, 170) if (x + y) % 5 == 0 else (120, 240, 120) if v > 0.6 else (40, 150, 70)

def ray_crown(px, src, pts, FW, FH):
    """LIBERTY: seven gold rays standing up off her helmet like a crown of light"""
    top = min(y for x, y in pts); xs = sorted(x for x, y in pts if y <= top + 1); cx = (xs[0] + xs[-1]) / 2
    for k in range(-3, 4):
        a = math.radians(90 + k * 22)
        for d in range(1, 6 - abs(k) // 2):
            X, Y = round(cx + math.cos(a) * d * 1.1), round(top - math.sin(a) * d)
            if 0 <= X < FW and 0 <= Y < FH and src[X, Y][3] < 255: px[X, Y] = ((255, 236, 140) if d > 2 else (232, 176, 40)) + (255,)

def liberty_plate(dx, dy, v, inside):
    navy = [(10, 16, 48), (20, 32, 86), (34, 54, 130), (60, 86, 176), (120, 150, 220)]
    if inside and (dx * 5 + dy * 7) % 19 == 0: return (255, 255, 255)                                # white stars
    return navy[min(4, int(max(0, v - 0.2) / 0.55 * 5))]

def liberty_scarf(dx, dy, v):
    red = (220, 36, 48) if v > 0.6 else (150, 20, 32)
    return red if (dy // 2) % 2 == 0 else ((250, 250, 252) if v > 0.6 else (190, 194, 210))       # red and white stripes

def liberty_blade(p, v):
    x, y = p
    return (255, 252, 220) if v > 0.8 or (x + y) % 6 == 0 else (240, 196, 70)

def melted_plate(dx, dy, v, inside):
    """MELTED HOUR: gold pocket-watch armour with dark hour marks scattered over it"""
    gold = [(90, 56, 14), (150, 100, 24), (210, 158, 50), (246, 206, 100), (255, 240, 180)]
    if inside and (dx * 4 + dy * 7) % 23 == 0: return (40, 26, 12)
    return gold[min(4, int(max(0, v - 0.2) / 0.55 * 5))]

def melted_scarf(dx, dy, v):
    """a clock face: cream cloth with black tick marks"""
    if dy % 4 == 0 and dx % 3 == 0: return (30, 24, 20)
    return (240, 232, 206) if v > 0.6 else (198, 186, 150)

def melted_blade(p, v):
    """a clock hand: black iron, gold along its edges"""
    x, y = p
    return (246, 206, 100) if v > 0.82 else (40, 36, 44) if (x + y) % 5 else (90, 80, 96)

def melted_dial(px, src, pts, FW, FH):
    """a little melted clock dial on top of her helmet, its lower edge sagging"""
    top = min(y for x, y in pts); xs = [x for x, y in pts if y <= top + 1]
    if not xs: return
    cx = (min(xs) + max(xs)) // 2
    rows = [".ooo.", "ocpco", "occco", ".occo.", "..oo"]
    pal = {'o': (30, 24, 20), 'c': (240, 232, 206), 'p': (150, 20, 20)}
    for r, row in enumerate(rows):
        for c, ch in enumerate(row):
            X, Y = cx - 2 + c, top - 5 + r
            if ch in pal and 0 <= X < FW and 0 <= Y < FH and src[X, Y][3] < 255: px[X, Y] = pal[ch] + (255,)

def melted_drips(px, src, FW, FH, is_plate):
    """gold dripping off the bottom edge of her armour plates"""
    for x in range(FW):
        for y in range(FH - 1, -1, -1):
            if is_plate(src[x, y]) and (x * 7) % 4 == 0:
                for d in range(1, 2 + (x * 3) % 3):
                    if y + d < FH and src[x, y + d][3] == 0 and px[x, y + d][3] == 0: px[x, y + d] = ((210, 158, 50) if d < 2 else (150, 100, 24)) + (255,)
                break


def muertos_plate(dx, dy, v, inside):
    """DE LOS MUERTOS: black-violet lacquer armour painted like a sugar skull - marigold, magenta and teal flower dots"""
    lac = [(14, 10, 20), (30, 22, 40), (52, 40, 66), (84, 66, 104), (132, 112, 152)]
    if inside and (dx * 5 + dy * 3) % 29 == 0: return (255, 154, 26)
    if inside and (dx * 3 - dy * 5) % 31 == 0: return (255, 58, 184)
    if inside and (dx + dy * 7) % 37 == 0: return (22, 208, 192)
    return lac[min(4, int(max(0, v - 0.2) / 0.55 * 5))]

def muertos_scarf(dx, dy, v):
    """a papel picado scarf: bands of magenta, marigold and teal with little cut-outs"""
    band = [(255, 58, 184), (255, 154, 26), (22, 208, 192)][(dy // 3) % 3]
    if (dx + dy * 2) % 6 == 0: return tuple(int(c * 0.45) for c in band)
    return band if v > 0.55 else tuple(int(c * 0.72) for c in band)

def muertos_blade(p, v):
    """an obsidian blade with a marigold edge burning along it"""
    x, y = p
    return (255, 214, 120) if v > 0.86 else (255, 154, 26) if v > 0.72 else (255, 58, 184) if (x + y) % 5 == 0 else (26, 16, 36)

def muertos_crown(px, src, pts, FW, FH):
    """a CATRINA crown: marigolds and roses along the top of her (bone-white, sugar-skull) helmet, black eye sockets at its front"""
    top = min(y for x, y in pts); xs = sorted(x for x, y in pts if y <= top + 1)
    cols = [(255, 154, 26), (255, 58, 184), (255, 210, 60), (200, 24, 60)]
    for i, x in enumerate(range(xs[0] - 1, xs[-1] + 2, 2)):
        c = cols[i % 4]
        for (ox, oy) in ((0, -1), (1, -1), (0, -2), (1, -2)) if i % 2 == 0 else ((0, -1), (1, -1), (0, -2)):
            X, Y = x + ox, top + oy
            if 0 <= X < FW and 0 <= Y < FH and src[X, Y][3] < 255: px[X, Y] = c + (255,)
        if 0 <= x < FW and 0 <= top - 3 < FH and src[x, top - 3][3] < 255 and i % 3 == 1: px[x, top - 3] = (90, 200, 70, 255)   # a leaf
    P = set(pts); fx = max(x for x, y in pts); bot = max(y for x, y in pts); ey = top + max(2, round((bot - top) * 0.42))
    def put(X, Y, c):
        if (X, Y) in P: px[X, Y] = c + (255,)
    for ox, ring in ((-3, (255, 58, 184)), (-7, (22, 208, 192))):                 # two black eye sockets, each ringed in colour
        for X, Y in ((fx + ox - 1, ey - 1), (fx + ox, ey - 1), (fx + ox + 1, ey), (fx + ox - 2, ey), (fx + ox - 1, ey + 2), (fx + ox, ey + 2)): put(X, Y, ring)
        for X, Y in ((fx + ox - 1, ey), (fx + ox, ey), (fx + ox - 1, ey + 1), (fx + ox, ey + 1)): put(X, Y, (20, 10, 24))
    put(fx - 5, ey + 3, (20, 10, 24))                                             # the nose
    for i, X in enumerate(range(fx - 8, fx)): put(X, ey + 5, (20, 10, 24) if i % 2 else (255, 250, 240))   # stitched teeth

def muertos_bones(px, src, FW, FH, is_plate):
    """whatever steel is left (her back arm) turns to bone too"""
    for y in range(FH):
        for x in range(FW):
            p = src[x, y]
            if p[3] < 255 or px[x, y] != p: continue
            mx, mn = max(p[:3]), min(p[:3]); v = mx / 255
            if mx - mn < 26 and 0.28 < v < 0.8:
                k = min(3, int((v - 0.28) / 0.52 * 4)); px[x, y] = [(150, 140, 130), (200, 192, 180), (236, 230, 218), (255, 250, 240)][k] + (255,)

HK_LOOKS = {
    'muertos': dict(plate=muertos_plate, cloth=[(40, 10, 30), (70, 20, 54)], scarf=[(150, 30, 110), (255, 58, 184), (255, 170, 230)], scarf_fn=muertos_scarf,
                    helm=[(150, 140, 130), (205, 196, 184), (240, 234, 222), (255, 252, 244)], glove=[(150, 140, 130), (200, 192, 180), (236, 230, 218), (255, 250, 240)],
                    blade=muertos_blade, swipe=(255, 170, 60), crown=muertos_crown, hair=lambda v: (int(70 * v), int(34 * v), int(90 * v)), glow=(255, 154, 26, 110), post=muertos_bones),
    'melted': dict(plate=melted_plate, cloth=[(30, 18, 10), (56, 34, 18)], scarf=[(198, 186, 150), (240, 232, 206), (255, 250, 236)], scarf_fn=melted_scarf,
                   helm=[(90, 56, 14), (150, 100, 24), (210, 158, 50), (246, 206, 100)], glove=[(60, 40, 14), (110, 76, 24), (160, 116, 40), (200, 156, 70)],
                   blade=melted_blade, swipe=(255, 214, 120), crown=melted_dial, hair=lambda v: (int(236 * v), int(222 * v), int(196 * v)), glow=(255, 200, 90, 100), post=melted_drips),
    'liberty': dict(plate=liberty_plate, cloth=[(8, 12, 34), (18, 26, 64)], scarf=[(150, 20, 32), (220, 36, 48), (255, 140, 140)], scarf_fn=liberty_scarf,
                    helm=[(10, 16, 48), (20, 32, 86), (40, 62, 140), (80, 110, 196)], glove=[(120, 90, 30), (180, 140, 50), (232, 190, 80), (255, 230, 150)],
                    blade=liberty_blade, swipe=(255, 230, 140), crown=ray_crown, hair=lambda v: (int(250 * v), int(226 * v), int(170 * v)), glow=(255, 210, 90, 110)),
    'obsidian': dict(plate=obsidian_plate, cloth=[(10, 8, 12), (22, 18, 26)], scarf=[(200, 60, 10), (255, 140, 30), (255, 220, 120)],
                     helm=[(14, 10, 20), (30, 20, 40), (54, 38, 66), (90, 66, 106)], glove=[(14, 10, 20), (30, 20, 40), (54, 38, 66), (90, 66, 106)],
                     blade=obsidian_blade, swipe=(255, 160, 90), crown=horns, hair=lambda v: (int(232 * v), int(214 * v), int(200 * v)), glow=(255, 110, 30, 110)),
    'verdant': dict(plate=verdant_plate, cloth=[(14, 30, 18), (28, 52, 30)], scarf=[(40, 110, 40), (90, 170, 60), (190, 230, 110)],
                    helm=[(20, 40, 20), (40, 80, 36), (70, 120, 50), (110, 160, 80)], glove=[(40, 26, 16), (70, 46, 26), (104, 72, 40), (140, 104, 60)],
                    blade=verdant_blade, swipe=(170, 255, 150), crown=leaf_crown, hair=lambda v: (int(240 * v), int(200 * v), int(120 * v)), glow=(120, 255, 120, 100)),
    'cyber': dict(plate=cyber_plate, cloth=[(10, 12, 26), (22, 26, 48)], scarf=[(150, 10, 120), (255, 42, 216), (255, 160, 240)],
                  helm=[(10, 12, 22), (24, 28, 44), (46, 52, 76), (80, 90, 120)], glove=[(10, 12, 22), (24, 28, 44), (46, 52, 76), (80, 90, 120)],
                  blade=cyber_blade, swipe=(255, 150, 240), crown=visor, hair=lambda v: (int(140 * v), int(250 * v), 255), glow=(255, 60, 210, 120)),
}

def build_hk(name):
    H = hk_helpers(); d = H['DIR']; od = os.path.join(d, name); os.makedirs(od, exist_ok=True)
    FW, FH = H['FW'], H['FH']
    for strip in H['STRIPS']:
        sheet = Image.open(os.path.join(d, strip + '_sheet.png')).convert('RGBA')
        res = Image.new('RGBA', sheet.size, (0, 0, 0, 0))
        for i in range(sheet.width // FW):
            res.alpha_composite(hk_look(sheet.crop((i * FW, 0, (i + 1) * FW, FH)), H, HK_LOOKS[name], H['ANCHOR_FALLBACK'].get((strip, i))), (i * FW, 0))
        res.save(os.path.join(od, strip + '_sheet.png'))
    # her moves sheet: hero_knight_moves.py (its COSTUMES list includes this costume)


# ====================================================================== NU and AERO (drawn in parts)
NUG = {'acid': {'h': (65, 105), 's': (0.35, 1), 'v': (0.3, 1), 'center': 84}, 'hair': {'h': (38, 62), 's': (0.06, 0.5), 'v': (0.6, 1), 'center': 48},
       'cloth': {'h': (230, 300), 's': (0.05, 0.35), 'v': (0.1, 0.4), 'center': 258}}
AEG = {'aqua': {'h': (180, 215), 's': (0.3, 1), 'v': (0.3, 1), 'center': 196}, 'lime': {'h': (75, 110), 's': (0.3, 1), 'center': 92},
       'fish': {'h': (10, 40), 's': (0.5, 1), 'v': (0.5, 1), 'center': 24}}

def nu_vapor(N):
    # hair: pastel pink fading into teal
    h = N['hair']; ys, xs = np.nonzero(h[..., 3] > 0)
    for x, y in zip(xs, ys):
        v = K.shade_of(h[y, x])
        h[y, x, :3] = K.hexrgb(K.ramp_pick([0xb04a9a, 0xff7ad0, 0xffb8e8, 0xffe8f6] if y <= 4 else [0x2a8a9a, 0x4ad0d8, 0x9af0f0, 0xe0ffff], v, 0.3, 1.0))
    # shutter shades with gradient lenses: pink, violet, cyan - and a glint
    hd = N['head']
    for y, col in ((11, 0xff6ac8), (12, 0xb47aff), (13, 0x5ae6ff)):
        for x in range(26, 41):
            if hd[y, x, 3] and K.shade_of(hd[y, x]) < 0.25: hd[y, x, :3] = K.hexrgb(col)
    for x in range(26, 41):
        if hd[11, x, 3] and tuple(hd[11, x, :3]) == K.hexrgb(0xff6ac8): K.put(hd, x, 11, 0xffffff); break
    # a sunset print on the hoodie: a striped sun over a grid line
    K.stamp(N['torso'], 29, 25, ["..yyyy..",
                                 ".yyyyyy.",
                                 "pppppppp",
                                 "........",
                                 "oooooooo",
                                 ".mmmmmm.",
                                 "........",
                                 "cccccccc"], {'y': 0xffe27a, 'p': 0xffa07a, 'o': 0xff6aa0, 'm': 0xd84ab8, 'c': 0x5af0f0}, only_full=True)

def aero_sunset(N):
    hd = N['head']; yy = np.arange(64)[:, None] + np.zeros((1, 64), int)
    SKY = [0x6a3aa8, 0x9a4ab8, 0xd85ab0, 0xff7a9a, 0xff9a7a, 0xffbe7a]
    glass = (hd[..., 3] > 0) & (yy >= 5) & (yy < 13) & ~np.all(hd[..., :3] == (255, 255, 255), -1) & (hd[..., :3].max(-1) > 80)
    for y, x in zip(*np.nonzero(glass)): hd[y, x, :3] = K.hexrgb(SKY[min(5, (y - 5) * 6 // 8)])
    r, _ = rad(28, 13)                                       # the sun setting into the water
    sun = (r <= 4) & (yy <= 13) & (hd[..., 3] > 0) & (hd[..., :3].max(-1) > 80)
    hd[sun & (r > 2.6), :3] = K.hexrgb(0xffd25a); hd[sun & (r <= 2.6), :3] = K.hexrgb(0xfff2a8)
    sea = (hd[..., 3] > 0) & (yy >= 14) & (yy <= 20) & (hd[..., :3].max(-1) > 80)
    for y, x in zip(*np.nonzero(sea)):
        if (x + y * 3) % 7 == 0: hd[y, x, :3] = K.hexrgb(0xffd8a0)    # sun sparkles on the water
    # the goldfish wears sunglasses
    K.stamp(N['fish'], 34, 13, ["kkkk", ".kp."], {'k': 0x14101c, 'p': 0x8a3aa8})
    # the chest orb becomes a sun with rays
    K.stamp(N['torso'], 29, 23, ["....y....", ".y.....y.", "........."], {'y': 0xffe27a}, only_full=True)
    for x, y in ((29, 28), (37, 28), (30, 31), (36, 31)): K.put(N['torso'], x, y, 0xffe27a) if N['torso'][y, x, 3] else None
    # the leaf scarf becomes a palm frond: notched along its edges
    sc = N['scarf']; m = sc[..., 3] > 0
    edge = m & ~(np.roll(m, 1, 0) & np.roll(m, -1, 0))
    for y, x in zip(*np.nonzero(edge)):
        if x % 3 == 0 and x < 26: sc[y, x] = 0

def nu_glam(N):
    # platinum hair with hot-pink tips
    h = N['hair']; ys, xs = np.nonzero(h[..., 3] > 0); top = ys.min() if len(ys) else 0
    for x, y in zip(xs, ys):
        v = K.shade_of(h[y, x])
        h[y, x, :3] = K.hexrgb(K.ramp_pick([0xb02a8a, 0xff4ab8, 0xff9ad8, 0xffe0f4] if y >= top + 9 else [0x8a8aa8, 0xc8c8e0, 0xececf8, 0xffffff], v, 0.3, 1.0))
    # a lightning bolt painted down his cheek, and star-shaped lens glints
    hd = N['head']
    for (x, y, c) in ((37, 15, 0x3ad8ff), (36, 16, 0x3ad8ff), (37, 16, 0xffffff), (36, 17, 0x3ad8ff), (35, 18, 0x3ad8ff)):
        if hd[y, x, 3]: K.put(hd, x, y, c)
    for y in range(11, 15):
        for x in range(30, 42):
            if hd[y, x, 3] and K.shade_of(hd[y, x]) < 0.25: hd[y, x, :3] = K.hexrgb(0xff4ab8 if (x + y) % 3 else 0xffd8f0)
    # a glittering gold jacket: sparkles over the cloth
    for n in ('torso', 'bupper', 'fupper', 'bfore', 'ffore'):
        lay = N.get(n)
        if lay is None: continue
        ys, xs = np.nonzero(lay[..., 3] > 0)
        for x, y in zip(xs, ys):
            r, g_, b = (int(c) for c in lay[y, x, :3]); hh, ss, vv = K._rgb2hsv(r, g_, b)
            if 30 <= hh <= 60 and ss > 0.35 and (x * 7 + y * 3) % 9 == 0: lay[y, x, :3] = (255, 250, 210)

def aero_midnight(N):
    hd = N['head']; yy = np.arange(64)[:, None] + np.zeros((1, 64), int)
    SKY = [0x060820, 0x0a1030, 0x101a44, 0x182658, 0x22346c, 0x2a427a]
    glass = (hd[..., 3] > 0) & (yy >= 3) & (yy < 13) & (hd[..., :3].max(-1) > 80)
    for y, x in zip(*np.nonzero(glass)):
        hd[y, x, :3] = K.hexrgb(SKY[min(5, max(0, (y - 3) * 6 // 10))])
        if (x * 13 + y * 7) % 23 == 0: hd[y, x, :3] = (255, 255, 255)                 # stars inside the dome
    r, _ = rad(36, 7); r2, _ = rad(38, 6)                                             # a crescent moon
    moon = (r <= 3) & (r2 > 2.6) & (hd[..., 3] > 0)
    hd[moon, :3] = K.hexrgb(0xfff4c8)
    sea = (hd[..., 3] > 0) & (yy >= 13) & (yy <= 22) & (hd[..., :3].max(-1) > 60)
    for y, x in zip(*np.nonzero(sea)):
        if abs(x - 36) <= 1 and (y % 2 == 0): hd[y, x, :3] = K.hexrgb(0xfff4c8)     # the moon's path on the water
    # the goldfish in a nightcap (drawn on the dome, just over where the fish swims)
    K.stamp(hd, 33, 9, [".....w", "...bb.", ".bbbbb"], {'b': 0xe84a5a, 'w': 0xffffff})
    # the scarf: midnight blue, little stars
    sc = N['scarf']; ys, xs = np.nonzero(sc[..., 3] > 0)
    for x, y in zip(xs, ys):
        if (x * 5 + y * 11) % 17 == 0: sc[y, x, :3] = (255, 244, 200)

def aero_starfarer(N):
    """SPACEWALK (AERO; sheets in aero/starfarer/): his dome is a window onto deep space - a nebula, stars and a ringed planet - a gold visor glint, the
    goldfish in its own tiny space helmet, a jetpack on his back, a mission patch, and the scarf a red mission streamer."""
    hd = N['head']; yy = np.arange(64)[:, None] + np.zeros((1, 64), int)
    SPACE = [0x02020c, 0x080620, 0x120a34, 0x1e0e48, 0x2a1460]
    glass = (hd[..., 3] > 0) & (yy >= 3) & (yy < 21) & (hd[..., :3].max(-1) > 80)
    for y, x in zip(*np.nonzero(glass)):
        neb = math.sin(x * 0.4 + y * 0.3)
        hd[y, x, :3] = K.hexrgb(SPACE[min(4, max(0, (y - 3) * 5 // 18))]) if neb < 0.5 else K.hexrgb(0x5a2a8a if neb < 0.85 else 0x9a4ab8)
        if (x * 13 + y * 7) % 19 == 0: hd[y, x, :3] = (255, 255, 255)
    r, _ = rad(29, 9)                                                               # a ringed planet
    planet = (r <= 2.6) & glass
    hd[planet, :3] = K.hexrgb(0xe8a060); hd[planet & (yy < 9), :3] = K.hexrgb(0xffd090)
    for dx in range(-5, 6): K.put(hd, 29 + dx, 9 + (1 if dx > 2 else -1 if dx < -2 else 0), 0xf0e0b0) if glass[9, min(63, 29 + dx)] else None
    K.stamp(hd, 38, 5, ["33", "3."], {'3': 0xffe080})                               # the visor's glint
    fh = N['fish']; ys, xs = np.nonzero(fh[..., 3] > 0)
    if len(xs):                                                                    # the goldfish's own little helmet
        cx, cy = int(xs.mean()), int(ys.mean()); r2, _ = rad(cx, cy)
        ring = (r2 > 3.6) & (r2 <= 4.4)
        fh[ring & (fh[..., 3] == 0)] = (200, 240, 255, 255)
    K.stamp(N['torso'], 20, 22, ["oooo.", "o22o.", "o12oo", "o12o.", "o12o.", "o22o.", "oooo.", "rr.rr", "R..R."],
            {'o': 0x2a2a34, '1': 0x8a8a9a, '2': 0xc8c8d4, 'r': 0xff7a20, 'R': 0xffd040}, only_empty=True)   # the jetpack
    K.stamp(N['torso'], 31, 26, [".oo.", "o32o", "o23o", ".oo."], {'o': 0x1a2a6a, '2': 0x3a6aff, '3': 0xffe040}, only_full=True)   # mission patch
    sc = N['scarf']; ys, xs = np.nonzero(sc[..., 3] > 0)
    for x, y in zip(xs, ys):
        v = K.shade_of(sc[y, x]); sc[y, x, :3] = K.hexrgb(K.ramp_pick([0x7a0a10, 0xc81a20, 0xff4a3a, 0xff9a80], v, 0.2, 0.95))
        if (x + y) % 6 == 0: sc[y, x, :3] = (255, 255, 255)

def nu_luckyred(N):
    """LUCKY RED (from the shop's nesting dolls): a red silk jacket with gold cloud swirls and knotted gold buttons
    down the front, black hair tied with a red ribbon, gold-rimmed shades"""
    h = N['hair']; ys, xs = np.nonzero(h[..., 3] > 0)
    for x, y in zip(xs, ys): h[y, x, :3] = K.hexrgb(K.ramp_pick([0x0a0a10, 0x1a1a24, 0x2e2e3e, 0x4a4a60], K.shade_of(h[y, x]), 0.3, 1.0))
    if len(ys):
        bx, by = int(np.median(xs)) - 4, int(ys.max()) - 2
        K.stamp(h, bx, by, ["rr.rr", ".rRr.", "r...r"], {'r': 0xd8202a, 'R': 0xffc040})   # the ribbon
    hd = N['head']
    for y in range(10, 15):
        for x in range(24, 42):
            if hd[y, x, 3] and K.shade_of(hd[y, x]) < 0.25: hd[y, x, :3] = K.hexrgb(0xe8b030 if y in (10, 14) else 0x2a0a0a)
    for n in ('torso', 'bupper', 'fupper', 'bfore', 'ffore', 'bthigh', 'fthigh'):
        lay = N.get(n)
        if lay is None: continue
        ys, xs = np.nonzero(lay[..., 3] > 0)
        for x, y in zip(xs, ys):
            r, g_, b = (int(c) for c in lay[y, x, :3]); hh, ss, vv = K._rgb2hsv(r, g_, b)
            if (hh >= 340 or hh <= 15) and ss > 0.4:                            # the red silk: gold cloud swirls
                u = (x * 0.9 + y * 0.45) % 9; w = (x * 0.4 - y * 0.9) % 11
                if (2.2 < u < 3.2 and w < 5) or (6 < w < 7 and u < 4): lay[y, x, :3] = K.hexrgb(0xffc040 if vv > 0.5 else 0xb8801c)
    t = N['torso']; ys, xs = np.nonzero(t[..., 3] > 0)
    if len(ys):
        cx = int(np.median(xs)) + 2
        for y in range(ys.min() + 3, ys.max() - 4, 3):                         # frog buttons: little gold knots in pairs
            for x in (cx - 1, cx, cx + 1):
                if t[y, x, 3]: K.put(t, x, y, 0xffd060 if x == cx else 0xc8901c)

def aero_amber(N):
    """AMBER (from the shop's nesting dolls): his dome turned to Baltic amber - honey glass with trapped bubbles and a
    tiny fossil leaf - a golden goldfish, and a scarf of folk paper-cut patterns: red, green and blue on wheat"""
    hd = N['head']; yy = np.arange(64)[:, None] + np.zeros((1, 64), int)
    HONEY = [0x8a3a06, 0xb85a0e, 0xd8801a, 0xeca030, 0xf8c060, 0xffe0a0]
    glass = (hd[..., 3] > 0) & (yy >= 3) & (yy < 22) & (hd[..., :3].max(-1) > 80) & ~np.all(hd[..., :3] >= 240, -1)
    for y, x in zip(*np.nonzero(glass)):
        v = K.shade_of(hd[y, x]); hd[y, x, :3] = K.hexrgb(K.ramp_pick(HONEY, v, 0.45, 1.3))
        if (x * 17 + y * 11) % 37 == 0: hd[y, x, :3] = (255, 244, 210)          # trapped bubbles
    K.stamp(hd, 26, 15, ["..f", ".ff", "fff", ".f."], {'f': 0x5a2a06}, only_full=True)   # a fossil leaf caught in it
    for n in ('torso', 'bupper', 'fupper', 'bfore', 'ffore', 'ffist', 'bthigh', 'fthigh', 'bshin', 'fshin'):   # his white suit: warm cream, like old ivory
        lay = N.get(n)
        if lay is None: continue
        ys, xs = np.nonzero(lay[..., 3] > 0)
        for x, y in zip(xs, ys):
            r, g_, b = (int(c) for c in lay[y, x, :3]); hh, ss, vv = K._rgb2hsv(r, g_, b)
            if ss < 0.18 and vv > 0.55: lay[y, x, :3] = K.hexrgb(K.ramp_pick([0xc89a5a, 0xe8c48a, 0xf8e0b0, 0xfff4dc], vv, 0.55, 1.0))
    sc = N['scarf']; ys, xs = np.nonzero(sc[..., 3] > 0)
    for x, y in zip(xs, ys):
        v = K.shade_of(sc[y, x]); sc[y, x, :3] = K.hexrgb(K.ramp_pick([0x8a6a2a, 0xc8a050, 0xe8cc80, 0xfff0c0], v, 0.2, 1.0))
        k = (x * 3 + y * 5) % 13
        if k == 0: sc[y, x, :3] = (216, 32, 42)
        elif k == 4: sc[y, x, :3] = (40, 140, 60)
        elif k == 8: sc[y, x, :3] = (40, 90, 200)

def nu_surf(N):
    """SURF ROCK (beach): an open coral Hawaiian shirt covered in white hibiscus and palm leaves over a white tank,
    turquoise board shorts with a white side stripe, bare shins and flip-flops, sun-bleached spikes with aqua tips,
    mirrored sunset shades, and a mic wrapped in a pink seashell."""
    CORAL = [0x8a2a1a, 0xc8462a, 0xff6a3a, 0xff9a6a, 0xffc8a0]
    TURQ = [0x0a5a6a, 0x109aa8, 0x2ad0d0, 0x8af4ec]
    SKIN = [0x8a4a2a, 0xb87048, 0xd89a6a, 0xf0c090]
    def paint(lay, ramp, pattern=None):
        ys, xs = np.nonzero(lay[..., 3] > 0)
        for x, y in zip(xs, ys):
            r, g_, b = (int(c) for c in lay[y, x, :3]); hh, ss, vv = K._rgb2hsv(r, g_, b)
            if vv < 0.16: continue                                             # (outline stays)
            c = K.ramp_pick(ramp, vv, 0.12, 0.55)
            if pattern: c = pattern(x, y, vv) or c
            lay[y, x, :3] = K.hexrgb(c)
    def hibiscus(x, y, v):                                                     # the shirt's print: white flowers, green leaves
        u, w = (x + y * 3) % 9, (x * 3 - y) % 10
        if u in (0, 1, 2) and w in (0, 1, 2): return 0xffd23a if (u, w) == (1, 1) else (0xfff4f0 if v > 0.3 else 0xe8c8c0)
        if u in (5, 6) and w in (5, 6, 7): return 0x2a9a4a if v > 0.3 else 0x1a6a34
        return None
    for n in ('bupper', 'fupper', 'bfore', 'ffore'): paint(N[n], CORAL, hibiscus)
    t = N['torso']; ys, xs = np.nonzero(t[..., 3] > 0); cx = int(np.median(xs)) if len(xs) else 32
    top = ys.min() if len(ys) else 20
    ys2, xs2 = np.nonzero(t[..., 3] > 0)
    for x, y in zip(xs2, ys2):                                                 # open shirt over a white tank, the NU gone
        r, g_, b = (int(c) for c in t[y, x, :3]); hh, ss, vv = K._rgb2hsv(r, g_, b)
        if vv < 0.16 and abs(x - cx) > 5: continue
        if abs(x - cx - 1) <= 3 and y < ys.max() - 3: t[y, x, :3] = K.hexrgb(0xf4f4ec if (x - cx) % 3 else 0xd8d8d0)
        elif abs(x - cx - 1) == 4: t[y, x, :3] = K.hexrgb(0xc8462a)               # the shirt's open edge
        else: t[y, x, :3] = K.hexrgb(hibiscus(x, y, vv) or K.ramp_pick(CORAL, vv, 0.12, 0.55))
    K.stamp(t, cx - 2, top + 1, ["s.s", ".s."], {'s': 0xf0c090})                  # (a tanned neck in the V)
    def shorts(x, y, v):
        if x % 9 == 4: return 0xffffff                                         # the side stripe
        return None
    for n in ('bthigh', 'fthigh'): paint(N[n], TURQ, shorts)
    for n in ('bshin', 'fshin'): paint(N[n], SKIN)
    for n in ('bshoe', 'fshoe'):                                               # flip-flops: tan feet, a yellow strap, a blue sole
        lay = N[n]; ys, xs = np.nonzero(lay[..., 3] > 0)
        if not len(ys): continue
        bot = ys.max()
        for x, y in zip(xs, ys):
            r, g_, b = (int(c) for c in lay[y, x, :3]); hh, ss, vv = K._rgb2hsv(r, g_, b)
            if vv < 0.16: continue
            lay[y, x, :3] = K.hexrgb(0x1a6ad8 if y >= bot - 1 else 0xffd23a if y == bot - 3 else K.ramp_pick(SKIN, vv, 0.2, 0.9))
    h = N['hair']; ys, xs = np.nonzero(h[..., 3] > 0); top = ys.min() if len(ys) else 0
    for x, y in zip(xs, ys):
        v = K.shade_of(h[y, x])
        h[y, x, :3] = K.hexrgb(K.ramp_pick([0x2a9ab0, 0x4ad8e0, 0x9af4f4, 0xe8ffff] if y <= top + 3 else [0xb88a4a, 0xe8c070, 0xfff0b0, 0xffffff], v, 0.3, 1.0))
    hd = N['head']
    for y in range(9, 16):                                                     # mirrored sunset shades
        for x in range(24, 42):
            if hd[y, x, 3] and K.shade_of(hd[y, x]) < 0.32: hd[y, x, :3] = K.hexrgb([0xff3a8a, 0xff6a5a, 0xff9a3a, 0xffd23a, 0xfff4a0, 0xffd23a, 0xff9a3a][(y - 9) % 7])
    for y in range(9, 16):
        for x in range(24, 42):
            if hd[y, x, 3] and (x + y) % 9 == 0 and tuple(hd[y, x, :3]) == K.hexrgb(0xffd23a): K.put(hd, x, y, 0xffffff)
    m = N['mic']; ys, xs = np.nonzero(m[..., 3] > 0)                          # the mic's head wrapped in a pink seashell
    if len(ys):
        cy_ = int(np.percentile(ys, 25))
        for x, y in zip(xs, ys):
            if y <= cy_ + 1:
                r, g_, b = (int(c) for c in m[y, x, :3]); hh, ss, vv = K._rgb2hsv(r, g_, b)
                if vv > 0.16: m[y, x, :3] = K.hexrgb(0xffd8e0 if (x + y) % 2 else 0xff9ab8)

def aero_tide(N):
    """TIDE POOL (beach): his dome is a little tropical sea - turquoise water over sand, pink coral and a starfish -
    with a clownfish where the goldfish was; a white swim-suit with turquoise waves, a striped beach-towel scarf, coral
    flippers, a seashell on his chest."""
    hd = N['head']; yy = np.arange(64)[:, None] + np.zeros((1, 64), int)
    SEA = [0x0a8ab8, 0x18a8d0, 0x30c8e0, 0x58e0ea, 0x90f4f0]
    glass = (hd[..., 3] > 0) & (hd[..., :3].max(-1) > 80) & ~np.all(hd[..., :3] >= 240, -1) & (yy >= 3) & (yy <= 20)
    ys, xs = np.nonzero(glass)
    if len(ys):
        g0, g1 = 3, 20
        for y, x in zip(ys, xs):
            k = (y - g0) / (g1 - g0)
            if y >= 18: hd[y, x, :3] = K.hexrgb(0xf0d48a if (x + y) % 3 else 0xd8b468)          # sand on the bottom
            else: hd[y, x, :3] = K.hexrgb(SEA[min(4, int((1 - k) * 4.9))])
            if y < 17 and (x * 13 + y * 7) % 29 == 0: hd[y, x, :3] = (255, 255, 255)           # bubbles
        bx = int(np.percentile(xs, 15)); by = 18
        K.stamp(hd, bx, by - 3, ["p.p.", "pppp", ".pp."], {'p': 0xff6a9a}, only_full=True)      # pink coral
        K.stamp(hd, bx + 9, by - 1, [".s.", "sss", "s.s"], {'s': 0xffa03a}, only_full=True)     # a starfish
    f = N['fish']; ys, xs = np.nonzero(f[..., 3] > 0)                          # the clownfish: orange, white bands edged black
    for x, y in zip(xs, ys):
        r, g_, b = (int(c) for c in f[y, x, :3]); hh, ss, vv = K._rgb2hsv(r, g_, b)
        if vv < 0.2: continue
        f[y, x, :3] = K.hexrgb(0xff7a1a if vv < 0.85 else 0xffa04a)
    if len(xs):
        x0, x1 = xs.min(), xs.max()
        for bxx in (x0 + (x1 - x0) // 3, x0 + 2 * (x1 - x0) // 3 + 1):
            for y in range(ys.min(), ys.max() + 1):
                if f[y, bxx, 3] and K.shade_of(f[y, bxx]) > 0.2: f[y, bxx, :3] = (255, 255, 255)
                if bxx + 1 <= 63 and f[y, bxx + 1, 3] and K.shade_of(f[y, bxx + 1]) > 0.2: f[y, bxx + 1, :3] = (20, 16, 28)
    for n in ('torso', 'bupper', 'fupper', 'bfore', 'ffore', 'bthigh', 'fthigh', 'bshin', 'fshin'):   # turquoise waves on the white suit
        lay = N.get(n)
        if lay is None: continue
        ys, xs = np.nonzero(lay[..., 3] > 0)
        for x, y in zip(xs, ys):
            r, g_, b = (int(c) for c in lay[y, x, :3]); hh, ss, vv = K._rgb2hsv(r, g_, b)
            if ss < 0.18 and vv > 0.6 and (y + int(2 * math.sin(x * 0.9))) % 7 == 0: lay[y, x, :3] = K.hexrgb(0x2ad0d0 if vv > 0.8 else 0x109aa8)
    K.stamp(N['torso'], 30, 25, [".www.", "wpwpw", "wwwww", ".w.w."], {'w': 0xfff0e8, 'p': 0xff9ab8}, only_full=True)   # a scallop shell on his chest
    for n in ('bshoe', 'fshoe', 'ffist'):                                       # coral flippers and glove (the outline stays navy)
        lay = N.get(n); ys, xs = np.nonzero(lay[..., 3] > 0)
        for x, y in zip(xs, ys):
            r, g_, b = (int(c) for c in lay[y, x, :3]); hh, ss, vv = K._rgb2hsv(r, g_, b)
            if 170 <= hh <= 220 and ss > 0.3 and vv > 0.45: lay[y, x, :3] = K.hexrgb(K.ramp_pick([0xa8281a, 0xe84a3a, 0xff7a5a, 0xffb090], vv, 0.45, 1.0))
    sc = N['scarf']; ys, xs = np.nonzero(sc[..., 3] > 0)                       # a striped beach towel
    for x, y in zip(xs, ys):
        if K.shade_of(sc[y, x]) < 0.15: continue
        sc[y, x, :3] = K.hexrgb([0xff4a4a, 0xffffff, 0xffd23a, 0xffffff, 0x2ab0e8, 0xffffff][(x + y) // 2 % 6])

def y2k_paint(lay, fn):
    """Calls fn(x, y, hue, sat, val) for every coloured (non-outline) pixel of a layer; a colour it returns replaces it."""
    if lay is None: return
    ys, xs = np.nonzero(lay[..., 3] > 0)
    for x, y in zip(xs, ys):
        r, g_, b = (int(c) for c in lay[y, x, :3]); hh, ss, vv = K._rgb2hsv(r, g_, b)
        if vv < 0.16: continue                                                 # (outline stays)
        c = fn(x, y, hh, ss, vv)
        if c is not None: lay[y, x, :3] = K.hexrgb(c) if isinstance(c, int) else c

def nu_frost(N):
    """FROSTED TIPS (shop, legendary - Y2K): spiky hair dark at the roots, bleached frost on the tips, a wraparound
    shield visor in ice blue, a chrome puffer jacket quilted in bands, baggy dark-wash jeans and chunky white sneakers,
    a chrome flip-phone-silver mic."""
    h = N['hair']; ys, xs = np.nonzero(h[..., 3] > 0); top = ys.min() if len(ys) else 0
    for x, y in zip(xs, ys):
        v = K.shade_of(h[y, x])
        h[y, x, :3] = K.hexrgb(K.ramp_pick([0xa8b8c8, 0xd8e4f0, 0xf4f8ff, 0xffffff] if y <= top + 4 else [0x2a1a10, 0x4a3020, 0x6a4a30, 0x8a6a48], v, 0.3, 1.0))
    hd = N['head']
    for y in range(9, 16):                                                     # the shield visor: ice blue fading to violet
        for x in range(23, 43):
            if hd[y, x, 3] and K.shade_of(hd[y, x]) < 0.32: hd[y, x, :3] = K.hexrgb([0xe8f8ff, 0x8ad8ff, 0x4aa8ff, 0x3a7aff, 0x5a5ae8, 0x7a4ad8, 0x9a5ae8][(y - 9) % 7])
    CHROME = [0x4a5468, 0x7a869a, 0xaab4c4, 0xd8e0ea, 0xffffff]
    def puffer(x, y, hh, ss, vv):
        if y % 7 == 0 and vv > 0.3: return 0x8a94a8                            # the quilting seams (soft)
        c = K.ramp_pick(CHROME, vv, 0.12, 0.6)
        if (x - y) % 11 == 0 and vv > 0.3: return 0xffffff                     # chrome glints
        return 0x8ad8ff if (x + y) % 23 == 0 else c                            # (and a blue sheen)
    for n in ('torso', 'bupper', 'fupper', 'bfore', 'ffore'): y2k_paint(N.get(n), puffer)
    DENIM = [0x10203a, 0x1a3458, 0x2a4a78, 0x4a6a98]
    def jeans(x, y, hh, ss, vv):
        if x % 7 == 3 and y % 2 == 0: return 0xd8a040                          # gold stitching
        return K.ramp_pick(DENIM, vv, 0.12, 0.6)
    for n in ('bthigh', 'fthigh', 'bshin', 'fshin'): y2k_paint(N.get(n), jeans)
    for n in ('bshoe', 'fshoe'):                                               # chunky white sneakers: a thick sole, a blue swoosh
        lay = N.get(n); ys, xs = np.nonzero(lay[..., 3] > 0)
        if not len(ys): continue
        bot = ys.max()
        y2k_paint(lay, lambda x, y, hh, ss, vv: 0xc8ccd8 if y >= bot - 1 else 0x3a7aff if y == bot - 3 else K.ramp_pick([0xc8ccd8, 0xeef0f6, 0xffffff], vv, 0.2, 0.8))
    y2k_paint(N.get('mic'), lambda x, y, hh, ss, vv: K.ramp_pick(CHROME, vv, 0.15, 0.9))

def aero_holo(N):
    """HOLO 2K (shop, legendary - Y2K): his dome is see-through blue plastic like an old translucent computer, with
    moulded ridges, the goldfish turned bubblegum pink with a star sticker; a holographic suit that shifts pink, lilac
    and aqua, a fuzzy pink boa with butterfly clips for a scarf, chunky platform sneakers."""
    hd = N['head']; yy = np.arange(64)[:, None] + np.zeros((1, 64), int)
    PLASTIC = [0x0a5a8a, 0x1a7ab0, 0x3aa0d0, 0x6ac8ea, 0xb8ecff]
    glass = (hd[..., 3] > 0) & (yy >= 3) & (yy < 22) & (hd[..., :3].max(-1) > 80) & ~np.all(hd[..., :3] >= 240, -1)
    for y, x in zip(*np.nonzero(glass)):
        v = K.shade_of(hd[y, x]); c = K.ramp_pick(PLASTIC, v, 0.4, 1.2)
        if x % 4 == 0: c = PLASTIC[max(0, PLASTIC.index(c) - 1)]               # moulded ridges in the plastic
        hd[y, x, :3] = K.hexrgb(c)
        if (x * 11 + y * 5) % 31 == 0: hd[y, x, :3] = (255, 255, 255)
    f = N['fish']; y2k_paint(f, lambda x, y, hh, ss, vv: 0xff5ab8 if vv < 0.85 else 0xffa8dc)
    ys, xs = np.nonzero(f[..., 3] > 0)
    if len(xs): K.stamp(f, int(np.median(xs)) - 1, int(np.median(ys)) - 1, [".y.", "yyy", ".y."], {'y': 0xffe85a}, only_full=True)   # a star sticker
    HOLO = [0xff9ad8, 0xd8a8ff, 0x9ae8ff, 0xb8ffe0, 0xffd8f4]
    def holo(x, y, hh, ss, vv):
        if ss < 0.2 and vv > 0.5:                                              # the white suit: holographic film
            c = HOLO[(x + y * 2) // 3 % len(HOLO)]
            if vv < 0.7: c = {0xff9ad8: 0xc85aa8, 0xd8a8ff: 0x9a6ad8, 0x9ae8ff: 0x4ab0d8, 0xb8ffe0: 0x5ac8a0, 0xffd8f4: 0xd890c0}[c]
            return 0xffffff if (x * 5 + y) % 19 == 0 else c
        return None
    for n in ('torso', 'bupper', 'fupper', 'bfore', 'ffore', 'bthigh', 'fthigh', 'bshin', 'fshin'): y2k_paint(N.get(n), holo)
    K.stamp(N['torso'], 30, 24, ["b.b.b", "bbbbb", ".bbb.", "b.b.b"], {'b': 0x7a4ad8}, only_full=True)   # a butterfly on his chest
    sc = N['scarf']; ys, xs = np.nonzero(sc[..., 3] > 0)                       # the fuzzy pink boa
    for x, y in zip(xs, ys):
        v = K.shade_of(sc[y, x]); c = K.ramp_pick([0xb02a8a, 0xff5ab8, 0xff9ad8, 0xffe0f4], v, 0.15, 1.0)
        sc[y, x, :3] = K.hexrgb(0xffffff if (x * 7 + y * 3) % 5 == 0 and v > 0.4 else c)
    if len(xs):                                                                # butterfly clips along it
        for i, (bx, col) in enumerate(((np.percentile(xs, 20), 0x3ad8ff), (np.percentile(xs, 55), 0xffe85a), (np.percentile(xs, 85), 0x8a5aff))):
            bx = int(bx); col_y = ys[xs == bx]
            if len(col_y): K.stamp(sc, bx - 1, int(col_y.min()), ["c.c", ".k.", "c.c"], {'c': col, 'k': 0x1a1028}, only_full=True)
    for n in ('bshoe', 'fshoe', 'ffist'):                                       # platform sneakers + glove: white with a lilac sole
        lay = N.get(n); ys, xs = np.nonzero(lay[..., 3] > 0)
        if not len(ys): continue
        bot = ys.max()
        y2k_paint(lay, lambda x, y, hh, ss, vv: (0xb88aff if y >= bot - 2 else 0xffffff if vv > 0.6 else 0xd8d0e8) if n != 'ffist' else (0xffffff if vv > 0.6 else 0xd8c8f0))

def aero_roombowl(N):
    """ROOM IN A BOWL (LOST): his dome holds HANZ's room itself, shrunk - the peach dusk, the leaning walls, the
    melting clock, the door to nowhere, his red and grey walls, the checker floor; the goldfish is lost inside it; a charcoal trench-coat suit with brass buttons, a scarf split red / grey."""
    hd = N['head']; yy = np.arange(64)[:, None] + np.zeros((1, 64), int)
    glass = (hd[..., 3] > 0) & (hd[..., :3].max(-1) > 80) & ~np.all(hd[..., :3] >= 240, -1) & (yy >= 3) & (yy <= 20)
    ys, xs = np.nonzero(glass)
    if len(ys):
        x0, x1, y0, y1 = xs.min(), xs.max() + 1, ys.min(), ys.max() + 1
        w, h = x1 - x0, y1 - y0
        SKY = [0xf4c29a, 0xeeb09a, 0xd8a0b0, 0xb890c0, 0x8a78b8]              # his room's dusk (hanz_room.py SKY)
        for y, x in zip(ys, xs):
            u, k = (x - x0) / w, (y - y0) / h
            if k > 0.74: c = 0x1a1820 if ((x // 2) + (y // 2)) % 2 else 0xe8e0cc         # the checker floor
            elif u < 0.2 + 0.08 * k: c = 0xb8121c if x % 2 else 0x860a12                    # $@L's wall, leaning in
            elif u > 0.8 - 0.08 * k: c = 0xd2d0cc if x % 2 else 0xa8a6a2                    # HANZ's wall
            else: c = SKY[min(4, int(k / 0.74 * 5))]
            hd[y, x, :3] = K.hexrgb(c)
        cx, cy = x0 + w // 2 - 2, y0 + 2                                       # the melting clock, a drip off its bottom
        K.stamp(hd, cx, cy, [".cc.", "cbbc", "cbcc", ".cc.", "..c.", "..c."], {'c': 0xf4ecd0, 'b': 0x1a1820}, only_full=True)
        K.stamp(hd, x0 + int(w * 0.66), y0 + int(h * 0.42), ["dd", "dd", "dd", "dd"], {'d': 0x2a1418}, only_full=True)   # a door to nowhere
        for y, x in zip(ys, xs):                                               # a glint on the glass
            if (x - x0) - (y - y0) in (2, 3) and y - y0 < h // 2: hd[y, x, :3] = (255, 250, 240)
    f = N['fish']; ys, xs = np.nonzero(f[..., 3] > 0)                          # the goldfish, bright so he shows up lost in there
    if len(xs):
        mid = (xs.min() + xs.max()) / 2
        for x, y in zip(xs, ys):
            vv = K.shade_of(f[y, x])
            if vv < 0.2: continue
            f[y, x, :3] = K.hexrgb(K.ramp_pick([0xc85a08, 0xff8a1a, 0xffc04a], vv, 0.3, 1.0))
    COAT = [0x1e1d25, 0x2b2a33, 0x3a3944, 0x55546a]
    for n in ('torso', 'bupper', 'fupper', 'bfore', 'ffore', 'bthigh', 'fthigh', 'bshin', 'fshin'):
        y2k_paint(N.get(n), lambda x, y, hh, ss, vv: K.ramp_pick(COAT, vv, 0.2, 1.0))
    K.stamp(N['torso'], 31, 24, ["b", ".", "b", ".", "b"], {'b': 0xc8a040}, only_full=True)   # brass buttons
    for n in ('bshoe', 'fshoe', 'ffist'): y2k_paint(N.get(n), lambda x, y, hh, ss, vv: K.ramp_pick([0x161519, 0x2a2830, 0x46444e], vv, 0.2, 1.0))
    sc = N['scarf']; ys, xs = np.nonzero(sc[..., 3] > 0)
    if len(xs):
        mid = (xs.min() + xs.max()) / 2
        for x, y in zip(xs, ys):
            vv = K.shade_of(sc[y, x])
            if vv < 0.15: continue
            sc[y, x, :3] = K.hexrgb(K.ramp_pick([0x860a12, 0xb8121c, 0xe8404a] if x < mid else [0x8a8884, 0xd2d0cc, 0xf4f2ee], vv, 0.3, 1.0))

PART_LOOKS = {
    'roombowl': ('aero', 'aero_draw', AEG, {'aqua': {'to': 42, 'sat': 0.7, 'val': 0.85}}, aero_roombowl, (184, 18, 28)),
    'luckyred': ('nu', 'nu_draw', NUG, {'acid': {'to': 44, 'sat': 1.2, 'val': 1.1}, 'hair': {'sat': 0.2, 'val': 0.3}, 'cloth': {'to': 356, 'sat': 3.2, 'val': 1.7}}, nu_luckyred, (255, 64, 56)),
    'amber': ('aero', 'aero_draw', AEG, {'aqua': {'to': 30, 'sat': 0.9, 'val': 1.0}, 'lime': {'to': 44, 'sat': 0.8, 'val': 1.1}, 'fish': {'to': 46, 'sat': 1.1, 'val': 1.2}}, aero_amber, (255, 176, 70)),
    'vapor': ('nu', 'nu_draw', NUG, {'acid': {'to': 318, 'sat': 0.8, 'val': 1.1}, 'hair': {'hue': 184, 'sat': 0.9, 'val': 1.05}, 'cloth': {'to': 270, 'sat': 1.6, 'val': 1.3}}, nu_vapor, (255, 122, 208)),
    'glam': ('nu', 'nu_draw', NUG, {'acid': {'to': 322, 'sat': 1.1, 'val': 1.15}, 'hair': {'sat': 0.2, 'val': 1.2}, 'cloth': {'to': 44, 'sat': 2.4, 'val': 2.2}}, nu_glam, (255, 74, 184)),
    'starfarer': ('aero', 'aero_draw', AEG, {'aqua': {'to': 215, 'sat': 0.18, 'val': 0.95}, 'lime': {'to': 0, 'sat': 1.0, 'val': 1.0}}, aero_starfarer, (255, 140, 70)),
    'midnight': ('aero', 'aero_draw', AEG, {'aqua': {'to': 232, 'sat': 1.0, 'val': 0.6}, 'lime': {'to': 268, 'sat': 0.5, 'val': 1.1}, 'fish': {'to': 44, 'sat': 0.9, 'val': 1.15}}, aero_midnight, (122, 150, 255)),
    'surf': ('nu', 'nu_draw', NUG, {}, nu_surf, (42, 208, 208)),
    'frost': ('nu', 'nu_draw', NUG, {}, nu_frost, (138, 216, 255)),
    'holo': ('aero', 'aero_draw', AEG, {'lime': {'to': 322, 'sat': 1.1, 'val': 1.15}}, aero_holo, (255, 154, 216)),
    'tide': ('aero', 'aero_draw', AEG, {'lime': {'to': 48, 'sat': 1.2, 'val': 1.15}}, aero_tide, (42, 208, 224)),
    'sunset': ('aero', 'aero_draw', AEG, {'aqua': {'to': 24, 'sat': 1.0, 'val': 1.05}, 'lime': {'to': 322, 'sat': 0.9}, 'fish': {'to': 2, 'sat': 1.1, 'val': 1.0}}, aero_sunset, (255, 154, 90)),
}

def retile(path, cols=36, fw=112, fh=104):
    """Re-lays a moves sheet with more frames per row so neither side passes 4096 px (frame numbers don't change)."""
    im = Image.open(path).convert('RGBA'); c0 = im.width // fw
    frames = [im.crop((i % c0 * fw, i // c0 * fh, i % c0 * fw + fw, i // c0 * fh + fh)) for i in range(c0 * (im.height // fh))]
    while frames and not frames[-1].getbbox(): frames.pop()
    out = Image.new('RGBA', (cols * fw, math.ceil(len(frames) / cols) * fh))
    for i, f in enumerate(frames): out.paste(f, (i % cols * fw, i // cols * fh))
    out.save(path)

def build_parts(name):
    import importlib, types
    fighter, mod, groups, rules, edit, ghost = PART_LOOKS[name]
    D = importlib.import_module(mod)
    fn = K.color_fn(groups, rules)
    layers = {n: K.recolor(a, groups, rules, fn) for n, a in D.draw_parts().items()}
    edit(layers)
    look = types.SimpleNamespace(draw_parts=lambda: {n: a.copy() for n, a in layers.items()}, composite=D.composite, ORDER=D.ORDER, RIG=D.RIG)
    out = os.path.join(FIG, fighter, name)
    if fighter == 'nu':
        import nu_moves as M
        small, big = M.build_rig(look, M.FOLLOW)
        M.GHOST = ghost
        res = M.build_all(small, big, M.MOVES, out, os.devnull, 'NU_MOVES', 'nu_moves.py')
        if name in ('surf', 'frost'): retile(os.path.join(out, 'moves_sheet.png'))      # (new sheets must stay under 4096 px)
        return res
    import aero_moves as A
    small, big = A.N.build_rig(look, A.FOLLOW)
    A.N.GHOST = ghost
    res = A.N.build_all(small, big, A.MOVES, out, os.devnull, 'AERO_MOVES', 'aero_moves.py', life_fn=A.life, idle=A.idle_keys)
    if name in ('tide', 'holo', 'starfarer', 'roombowl'): retile(os.path.join(out, 'moves_sheet.png'))
    return res

# ====================================================================== run
LOOKS = {'roombowl': build_parts, 'melted': build_hk, 'muertos': build_hk, 'sleep': build_ss, 'artist': build_mw, 'tricolore': build_ss, 'teatime': build_mw, 'liberty': build_hk, 'luckyred': build_parts, 'amber': build_parts, 'olive': build_ss, 'eclipse': build_ss, 'aurora': build_ss, 'celestial': build_ss, 'vampire': build_mw, 'sakura': build_mw, 'plague': build_mw,
         'obsidian': build_hk, 'cyber': build_hk, 'verdant': build_hk, 'vapor': build_parts, 'glam': build_parts, 'sunset': build_parts, 'midnight': build_parts, 'surf': build_parts, 'tide': build_parts, 'frost': build_parts, 'holo': build_parts, 'storm': build_ss, 'pharaoh': build_mw, 'starfarer': build_parts}

if __name__ == '__main__':
    names = [a for a in sys.argv[1:] if a in LOOKS] or list(LOOKS)
    for n in names:
        LOOKS[n](n)
        print(n, 'done')

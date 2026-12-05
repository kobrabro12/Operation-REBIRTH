"""LOADING TALES: five more story loading screens, for the newest fighters and costumes, on the same kit as
loading_anime.py (hall_paintings.py + loading_legends.py's depth helpers). Every sprite at a whole-number scale.

  firebird  THE FIREBIRD: a burnt field at dawn, a pillar of fire splitting the sky, LUMEN as the PHOENIX rising out of
            it with embers and ash in the air
  gates     THE THOUSAND GATES: a stone stair climbing a mountain at dusk through rows of vermilion gates, stone lanterns
            lit, blue foxfires drifting, maple leaves falling - KAMI as the KITSUNE on the steps
  rose      THE LIGHT COMES BACK: inside the Sanctum's chapel, the rose window whole again in fire, ice, lightning and
            void, its four colours lying across the floor - VITRAIL kneeling in the light
  nocturne  NOCTURNE: a rooftop above the sleeping city, a crescent moon, a grand piano left open under it - MELODIE in
            MOONLIGHT beside it
  rites     LAST RITES: a graveyard in the mist under a bell tower and a green moon, souls drifting up out of the graves -
            NULL as the REAPER among the stones

Writes public/assets/ui/loading/story-<id>_bg.png (their entries are in public/loading-screens.js). Run after
loading_screens.py (it clears the folder):  python3 tools/sprites/loading_tales.py [--only a,b] [--preview FILE]
"""
import os, sys, math
import numpy as np
from PIL import Image
sys.path.insert(0, os.path.dirname(__file__))
import hall_paintings as P
from loading_legends import layer, fog, shaft, over, motes, a

P.W, P.H = 320, 180
W, H = P.W, P.H
OUT = os.path.join(P.ROOT, 'public/assets/ui/loading')
hx = P.hexc
INK = 0x07060c
P.MOVES['vr'] = ('vrMoves.js', 'vitrail/moves_sheet.png', 112, 104)   # (VITRAIL's VESPERS kneel)


def specks(cv, n, cols, seed, y0=0, y1=H, size=(1, 2), drift=0):
    """Ash, leaves or snow: little shapes scattered over the picture."""
    r = np.random.default_rng(seed)
    def f(d):
        for _ in range(n):
            x, y, s = r.uniform(0, W), r.uniform(y0, y1), int(r.integers(size[0], size[1] + 1))
            d.rectangle([x, y, x + s, y + max(1, s - 1)], fill=a(int(r.choice(cols)), int(r.integers(140, 255))))
    return over(cv, f)


# ------------------------------------------------------------------ 1 THE FIREBIRD
def s_firebird():
    """THE FIREBIRD: a burnt field at dawn, a pillar of fire, LUMEN as the PHOENIX rising out of it."""
    img = P.sky(0x1a0610, 0x4a0e1a, 0xa02a1a, 0xe8601a, 0xffb040)
    img = P.radial(160, 150, 70, [0xfff8d0, 0xffd060, 0xff8a2a], img, 1.6, 1.1)
    cv = P.to_im(img)
    for cx, cy, w in ((60, 60, 70), (250, 44, 80), (150, 30, 50)):                               # smoke clouds lit from below
        over(cv, lambda d, cx=cx, cy=cy, w=w: (d.ellipse([cx - w, cy - 10, cx + w, cy + 10], fill=a(0x3a0a12, 220)), d.ellipse([cx - w + 10, cy + 2, cx + w - 10, cy + 12], fill=a(0xc8401a, 160))))
    def pillar(d):                                                                               # the pillar of fire
        for w, c, al in ((36, 0xc8301a, 120), (24, 0xff7a1a, 170), (13, 0xffd060, 220), (5, 0xfff8e0, 255)):
            d.polygon([(160 - w, 150), (160 + w, 150), (160 + w * 0.5, 0), (160 - w * 0.5, 0)], fill=a(c, al))
    over(cv, pillar)
    P.glow(cv, 160, 120, 90, 0xff9a3a, 90)
    cv = layer(cv, 146, 6, 0x1a0608, 2, step=2)                                                  # the burnt field
    d = P.draw(cv)
    for x in (30, 70, 250, 290):                                                                 # dead trees
        d.line([(x, 148), (x + 2, 110)], fill=hx(0x0a0204), width=2)
        for k, dx in ((118, -8), (126, 9), (114, 6)): d.line([(x + 1, k), (x + 1 + dx, k - 7)], fill=hx(0x0a0204))
    d.rectangle([0, 150, W, H], fill=hx(0x140406))
    for x in range(0, W, 9): d.point((x, 152 + (x * 7) % 5), fill=hx(0xff6a1a))                  # embers in the ash
    P.put(cv, P.strip('lumen/phoenix/idle_sheet.png', 4), 160, 132, light=hx(0xffe0a0), side=1)
    def wings(d):                                                                                # wings of fire behind her
        for s in (-1, 1):
            for k in range(6):
                u = k / 5
                d.polygon([(160 + s * 6, 104), (160 + s * (30 + u * 40), 74 + u * 30), (160 + s * (24 + u * 30), 90 + u * 26)], fill=a([0xff7a1a, 0xffd060, 0xe0401a][k % 3], 190))
    ov = Image.new('RGBA', cv.size, (0, 0, 0, 0)); wings(P.draw(ov)); bg = cv.copy(); bg.alpha_composite(ov)
    cv = bg; P.put(cv, P.strip('lumen/phoenix/idle_sheet.png', 4), 160, 132, light=hx(0xffe0a0), side=1)   # (her again, in front of the wings)
    motes(cv, 50, (0xffd060, 0xff7a1a, 0xfff8e0), 10, 150, 1, 4)
    specks(cv, 30, (0x5a4a4a, 0x8a7a7a), 5, 0, 150)
    return P.grade(cv, 0xff6a1a, 0.06, vig=0.35)


# ------------------------------------------------------------------ 2 THE THOUSAND GATES
def s_gates():
    """THE THOUSAND GATES: a stone stair up the mountain through vermilion gates at dusk, KAMI as the KITSUNE on it."""
    img = P.sky(0x14102e, 0x2a1a4a, 0x6a2a5a, 0xc85a5a, 0xf0a070)
    cv = P.to_im(img)
    P.glow(cv, 250, 40, 40, 0xfff0d0, 80); over(cv, lambda d: d.ellipse([242, 32, 258, 48], fill=a(0xfff4e0, 255)))   # the moon
    cv = layer(cv, 70, 14, 0x3a2a52, 4, step=3)                                                 # far peaks
    cv = layer(cv, 96, 10, 0x241a38, 6, step=2)
    cv = fog(cv, 80, 120, 0xe08aa0, 70)
    d = P.draw(cv)
    d.polygon([(110, H), (210, H), (176, 70), (166, 70)], fill=hx(0x4a4458))                    # the stair, climbing away
    for i in range(30):
        y = H - i * (H - 70) / 30 ** 1.0; w = (100 - i * 3.2) / 2
        d.line([(171 - w, y), (171 + w, y)], fill=hx(0x2a2636))
    for i in range(9):                                                                           # the gates, far ones first, nearer = bigger
        k = i / 8; s = 0.14 + k ** 1.6 * 0.5; base = 74 + k ** 1.6 * 86; half = 52 * s; top = base - 92 * s
        col = 0xc8301a if i % 2 else 0xe0401a
        d.rectangle([171 - half - 3 * s, top, 171 - half + 3 * s, base], fill=hx(col))
        d.rectangle([171 + half - 3 * s, top, 171 + half + 3 * s, base], fill=hx(col))
        d.rectangle([171 - half - 10 * s, top - 4 * s, 171 + half + 10 * s, top + 3 * s], fill=hx(0x1a0c10))
        d.rectangle([171 - half - 4 * s, top + 10 * s, 171 + half + 4 * s, top + 14 * s], fill=hx(col))
    for x, y, s in ((60, 158, 1.0), (282, 160, 1.0), (98, 120, 0.6), (246, 122, 0.6)):           # stone lanterns, lit
        d.rectangle([x - 4 * s, y - 20 * s, x + 4 * s, y], fill=hx(0x5a5466)); d.polygon([(x - 8 * s, y - 20 * s), (x + 8 * s, y - 20 * s), (x, y - 28 * s)], fill=hx(0x3a3446))
        d.rectangle([x - 2 * s, y - 16 * s, x + 2 * s, y - 11 * s], fill=hx(0xffd080)); P.glow(cv, x, y - 13 * s, 10 * s, 0xffb060, 120)
    P.put(cv, P.strip('kami/kitsune/idle_sheet.png', 6), 168, 166, light=hx(0xffc0a0), side=1)
    for i, (fx, fy) in enumerate(((110, 110), (210, 100), (130, 80), (230, 140), (80, 90))):    # foxfires
        P.glow(cv, fx, fy, 10, 0x3a8aff, 140); over(cv, lambda d, fx=fx, fy=fy: (d.polygon([(fx - 3, fy + 2), (fx + 3, fy + 2), (fx, fy - 8)], fill=a(0x6ab8ff, 230)), d.ellipse([fx - 1, fy - 1, fx + 1, fy + 2], fill=a(0xffffff, 255))))
    specks(cv, 36, (0xe8401a, 0xff8a3a, 0xc83a2a), 7, 0, 175, (1, 2))                          # maple leaves
    return P.grade(cv, 0xc85a6a, 0.05, vig=0.35)


# ------------------------------------------------------------------ 3 THE LIGHT COMES BACK
def s_rose():
    """THE LIGHT COMES BACK: the chapel's rose window whole again, its colours across the floor, VITRAIL kneeling."""
    cv = P.to_im(P.sky(0x0c0a12, 0x141018, 0x1c1822))
    d = P.draw(cv)
    for y in range(0, 140, 7):                                                                   # stone courses
        for x in range((y // 7) % 2 * 9, W, 18): d.rectangle([x + 1, y + 1, x + 17, y + 6], fill=hx(0x221e2a if (x + y) % 3 else 0x1a1620))
    for x in (40, 280): d.rectangle([x - 10, 0, x + 10, 140], fill=hx(0x34303e)); d.rectangle([x + 4, 0, x + 8, 140], fill=hx(0x2a2632))
    cx, cy, R = 160, 58, 44
    ELS = [0xff6a2a, 0x6ad8ff, 0xffe04a, 0x9a4aff]
    arr = np.array(cv)
    for y in range(cy - R - 6, cy + R + 7):                                                      # the window, per pixel
        for x in range(cx - R - 6, cx + R + 7):
            dx, dy = x - cx, y - cy; r = math.hypot(dx, dy)
            if r > R + 5: continue
            if r > R: arr[y, x, :3] = hx(0x4a4458); continue
            ang = (math.atan2(dy, dx) + math.pi / 2) % (2 * math.pi); q = int(ang / (math.pi / 2)) % 4
            lead = r < 6 or abs(r - round(r / 9) * 9) < 0.8 or abs((ang % (math.pi / 10)) - math.pi / 20) > math.pi / 20 - 0.06 * (12 / max(r, 6))
            c = hx(0x0a080c) if lead and r > 6 else hx(0xe8c060) if r < 6 else hx(ELS[q])
            if not lead and int(r / 9 + ang * 3) % 2: c = tuple(min(255, int(v * 1.15) + 20) for v in c)
            arr[y, x, :3] = c
    cv = Image.fromarray(arr)
    for q, c in enumerate(ELS):                                                                  # its colours across the floor
        cv = shaft(cv, cx - 24 + q * 16, cy + 30, 8, (q - 1.5) * 0.5, c, 50, 90)
    d = P.draw(cv)
    d.rectangle([0, 140, W, H], fill=hx(0x1a1620)); d.line([(0, 140), (W, 140)], fill=hx(0x4a4458))
    for q, c in enumerate(ELS):
        over(cv, lambda d, q=q, c=c: d.ellipse([cx - 70 + q * 34, 146, cx - 40 + q * 34, 156], fill=a(c, 90)))
    for x in (90, 230):                                                                          # candles
        d.rectangle([x - 2, 126, x + 2, 140], fill=hx(0xe8e0d0)); P.glow(cv, x, 123, 8, 0xffc060, 140); d.point((x, 123), fill=hx(0xfff0c0))
    P.put(cv, P.move('vr', 'taunt', 0.4), 160, 148, light=hx(0xfff0c8), side=1)
    motes(cv, 30, tuple(ELS), 20, 140, 1, 9)
    return P.grade(cv, 0xc8a8ff, 0.04, vig=0.4)


# ------------------------------------------------------------------ 4 NOCTURNE
def s_nocturne():
    """NOCTURNE: a rooftop above the sleeping city, a crescent moon, a grand piano open under it, MELODIE in MOONLIGHT."""
    img = P.sky(0x02030e, 0x0a1030, 0x1a2458, 0x3a4a8a)
    cv = P.to_im(img)
    over(cv, lambda d: [d.point((int(x), int(y)), fill=a(0xffffff, int(al))) for x, y, al in np.random.default_rng(4).uniform([0, 0, 90], [W, 110, 255], (90, 3))])
    P.glow(cv, 236, 46, 46, 0xc8d8ff, 80)
    over(cv, lambda d: (d.ellipse([216, 26, 256, 66], fill=a(0xf0f4ff, 255)), d.ellipse([226, 20, 266, 60], fill=a(0x0a1030, 255))))   # the crescent
    from loading_anime import towers
    cv = towers(cv, 128, 0x141a3a, 0x8aa0ff, 3, 12, 26, 20, 60, 0.12)
    cv = towers(cv, 140, 0x0a0e22, 0xffd890, 8, 16, 30, 14, 40, 0.16)
    cv = fog(cv, 120, 150, 0x6a7ab8, 70)
    d = P.draw(cv)
    d.rectangle([0, 148, W, H], fill=hx(0x10121e)); d.line([(0, 148), (W, 148)], fill=hx(0x6a7ab8))   # the roof
    d.rectangle([0, 140, 6, 148], fill=hx(0x1a1e30)); d.rectangle([W - 6, 140, W, 148], fill=hx(0x1a1e30))
    px = 196                                                                                     # the grand piano: body, open lid, legs, keys
    d.polygon([(px - 40, 120), (px + 30, 120), (px + 44, 112), (px + 48, 120), (px + 44, 128), (px - 40, 128)], fill=hx(0x05060c))
    d.polygon([(px - 36, 120), (px + 36, 118), (px + 10, 84)], fill=hx(0x0a0c18)); d.line([(px - 30, 120), (px + 10, 84)], fill=hx(0x8a9ac8))
    for lx in (px - 34, px + 24, px + 40): d.line([(lx, 128), (lx, 148)], fill=hx(0x05060c), width=2)
    for k in range(20): d.rectangle([px - 40 + k * 2, 128, px - 39 + k * 2, 131], fill=hx(0xf0f0f8 if k % 7 not in (1, 3, 5) else 0x10121e))
    over(cv, lambda d: [d.ellipse([x, y, x + 3, y + 2], fill=a(0xd8e4ff, 220)) for x, y in ((180, 74), (196, 60), (214, 70), (230, 54))])   # notes rising off it
    over(cv, lambda d: [d.line([(x + 3, y + 1), (x + 3, y - 6)], fill=a(0xd8e4ff, 220)) for x, y in ((180, 74), (196, 60), (214, 70), (230, 54))])
    P.put(cv, P.strip('melodie/moonlight/idle_sheet.png', 3, 64, 80), 118, 148, light=hx(0xd8e4ff), side=1)
    motes(cv, 20, (0xd8e4ff, 0xffffff), 30, 140, 1, 12)
    return P.grade(cv, 0x6a7ab8, 0.05, vig=0.4)


# ------------------------------------------------------------------ 5 LAST RITES
def s_rites():
    """LAST RITES: a graveyard in the mist under a bell tower and a green moon, NULL as the REAPER among the stones."""
    img = P.sky(0x020806, 0x0a1a14, 0x1a3a2a, 0x3a5a3a)
    cv = P.to_im(img)
    P.glow(cv, 230, 44, 50, 0xb8ffc8, 90); over(cv, lambda d: d.ellipse([214, 28, 246, 60], fill=a(0xe0ffe8, 255)))
    d = P.draw(cv)
    tx = 64                                                                                      # the bell tower
    d.rectangle([tx - 14, 40, tx + 14, 150], fill=hx(0x06100c)); d.polygon([(tx - 18, 40), (tx + 18, 40), (tx, 10)], fill=hx(0x06100c))
    d.rectangle([tx - 6, 50, tx + 6, 66], fill=hx(0x1a3a2a)); d.polygon([(tx - 4, 62), (tx + 4, 62), (tx + 3, 54), (tx - 3, 54)], fill=hx(0xc8a040))
    cv = layer(cv, 120, 8, 0x0e1e16, 5, step=2)
    cv = fog(cv, 110, 160, 0x8ac8a0, 90)
    d = P.draw(cv)
    d.rectangle([0, 150, W, H], fill=hx(0x08120e))
    r = np.random.default_rng(9)
    for i in range(14):                                                                          # the gravestones
        x = int(r.uniform(10, W - 10)); y = int(r.uniform(132, 172)); s = 0.6 + (y - 132) / 40 * 0.6
        if abs(x - 170) < 26 and y < 160: continue
        if i % 3: d.rounded_rectangle([x - 6 * s, y - 16 * s, x + 6 * s, y], radius=int(4 * s), fill=hx(0x3a4a42))
        else: d.rectangle([x - 1.5 * s, y - 20 * s, x + 1.5 * s, y], fill=hx(0x3a4a42)); d.rectangle([x - 6 * s, y - 15 * s, x + 6 * s, y - 12 * s], fill=hx(0x3a4a42))
        if r.random() < 0.5:                                                                     # a soul drifting up out of it
            P.glow(cv, x, y - 30 * s, 6, 0x8affb0, 110); over(cv, lambda d, x=x, y=y, s=s: d.ellipse([x - 3, y - 34 * s, x + 3, y - 26 * s], fill=a(0xd8ffe0, 220)))
    P.put(cv, P.strip('null/reaper/idle_sheet.png', 2), 170, 158, light=hx(0xb8ffc8), side=1)
    motes(cv, 24, (0x8affb0, 0xd8ffe0), 40, 160, 1, 13)
    return P.grade(cv, 0x4a8a6a, 0.06, vig=0.45)


TALES = {'firebird': s_firebird, 'gates': s_gates, 'rose': s_rose, 'nocturne': s_nocturne, 'rites': s_rites}


def main():
    os.makedirs(OUT, exist_ok=True); shots = []
    only = sys.argv[sys.argv.index('--only') + 1].split(',') if '--only' in sys.argv else None
    for sid, fn in TALES.items():
        if only and sid not in only: continue
        P.rng = np.random.default_rng(len(sid) * 43)
        im = fn().convert('RGB')
        im.quantize(255, dither=Image.NONE).save(os.path.join(OUT, 'story-' + sid + '_bg.png'), optimize=True)
        shots.append(im); print('tale', sid)
    if '--preview' in sys.argv:
        sheet = Image.new('RGB', (W * 2 * 2, H * 2 * ((len(shots) + 1) // 2)))
        for i, im in enumerate(shots): sheet.paste(im.resize((W * 2, H * 2), Image.NEAREST), ((i % 2) * W * 2, (i // 2) * H * 2))
        sheet.save(sys.argv[sys.argv.index('--preview') + 1])


if __name__ == '__main__':
    main()

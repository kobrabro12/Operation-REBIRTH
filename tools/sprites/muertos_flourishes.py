"""Lacy's DE LOS MUERTOS costume's own animations, cut from its cels (hero_knight_moves.py's rig) with pixel effects
painted on every frame - the same premium idle / flourish / taunt slots as PRISM REGENT (premiumAnimsData.js):

  idle      VELORIO (THE VIGIL) - she breathes, the marigold edge of her blade burns in little flickering tongues, her
            sugar-skull eye sockets glow like candles now and then, petals fall from her flower crown, and a monarch
            butterfly (a soul come home) loops round her and lands on her blade tip, fanning its wings, then lifts off
  flourish  ¡FLOR DE MUERTO! - she sinks into guard, raises her blade like a candle; fire climbs it from the hilt, a
            marigold blooms on the tip, then bursts into petals
  taunt     ¡VIVA LA VIDA! - she spins on the spot kicking up petals, leaps through a burst of papel picado and
            marigolds, and lands blade-up in a ring of flowers with a calavera glint

Run by premium_flourishes.py (so a rerun of it keeps this costume), or alone:
  python3 tools/sprites/muertos_flourishes.py     (merges its entry into src/fighters/premiumAnimsData.js)
"""
from pathlib import Path
import sys, json, math
import numpy as np
from scipy import ndimage
sys.path.insert(0, str(Path(__file__).parent))
import hero_knight_moves as H
from puppet import save_atlas

ROOT = Path(__file__).resolve().parents[2]
NAME, FOLDER, KEY = 'DE LOS MUERTOS', 'muertos', 'hk_mue_cosmetics'
LABELS = ['¡FLOR DE MUERTO!', '¡VIVA LA VIDA!']
OX, OY, CW, CH = H.OX, H.OY, H.CW, H.CH
# her colours
MARI, GOLD, HOT, PINK, TEAL, ROSE, INK, BONE = (255, 154, 26), (255, 210, 60), (255, 214, 120), (255, 58, 184), (22, 208, 192), (200, 24, 60), (20, 10, 24), (255, 250, 240)
MONARCH = (255, 128, 16)
EMBER = (232, 72, 36)   # (flames' tips - not a crown colour, so crown() never finds them)
# a monarch butterfly, wings open and wings up (K ink, O orange, W white spot, Y body)
FLY_OPEN = ['KO.K.OK', 'OOOKOOO', '.OWKWO.', '..OKO..']
FLY_UP = ['.OO', 'OOK', '.OK', '..K']
# VELORIO: frames in the loop (ticks), when the butterfly lands on the tip and leaves, how often the eyes flare
IDLE = dict(len=120, land=(38, 56), leave=(92, 110), petals=[0, 40, 80], petalLife=70)


def put(img, x, y, c, a=1.0):
    """One pixel at cel coords (x, y) (the 150x90 drawing's), blended at opacity a."""
    X, Y = int(round(x)) + OX, int(round(y)) + OY
    if not (0 <= X < CW and 0 <= Y < CH) or a <= 0: return
    if img[Y, X, 3] == 0:
        img[Y, X, :3] = c; img[Y, X, 3] = int(255 * min(1, a))
    else:
        img[Y, X, :3] = (img[Y, X, :3] * (1 - a) + np.array(c) * a).astype(np.uint8); img[Y, X, 3] = max(img[Y, X, 3], int(255 * min(1, a)))


def find(img, cols):
    """Cel coords of every pixel in one of these exact colours."""
    m = np.zeros(img.shape[:2], bool)
    for c in cols: m |= np.all(img[..., :3] == c, axis=-1) & (img[..., 3] > 0)
    ys, xs = np.nonzero(m)
    return [(x - OX, y - OY) for x, y in zip(xs, ys)]


def blade(img):
    """Her blade's burning edge (the longest run of marigold / hot pixels - the dots on her armour are single specks),
    ordered hilt -> tip, and the tip (the edge pixel farthest from her middle)."""
    m = np.zeros(img.shape[:2], bool)
    for c in (HOT, MARI): m |= np.all(img[..., :3] == c, axis=-1) & (img[..., 3] > 0)
    lab, n = ndimage.label(m, structure=np.ones((3, 3)))
    if not n: return [], None
    sizes = ndimage.sum(m, lab, range(1, n + 1)); big = int(np.argmax(sizes)) + 1
    if sizes[big - 1] < 6: return [], None
    ys, xs = np.nonzero(lab == big)
    mid = centre(img)
    pts = sorted(((x - OX, y - OY) for x, y in zip(xs, ys)), key=lambda p: math.hypot(p[0] - mid[0], p[1] - mid[1]))
    return pts, pts[-1]


def centre(img):
    """The middle of her drawing (cel coords) - where her body is in whatever pose."""
    ys, xs = np.nonzero(img[..., 3] > 200)
    return (float(np.median(xs)) - OX, float(np.median(ys)) - OY)


def feet(img):
    """Where she stands in this frame: under her middle, at the bottom of her drawing."""
    ys, xs = np.nonzero(img[..., 3] > 200)
    return (float(np.median(xs)) - OX, float(ys.max()) - OY)


def crown(img):
    """The middle top of her flower crown (its gold and rose blooms)."""
    pts = find(img, [GOLD, ROSE])
    if not pts: return (66, 20)
    top = min(y for x, y in pts)
    xs = [x for x, y in pts if y <= top + 3]
    return (sum(xs) / len(xs), top)


def sockets(img, cr):
    """Her painted eye sockets: ink pixels on the helmet next to their coloured rings, close under the crown."""
    ink = find(img, [INK]); ring = set(find(img, [PINK, TEAL]))
    return [(x, y) for x, y in ink if cr[1] < y < cr[1] + 14 and abs(x - cr[0]) < 12 and any((x + dx, y + dy) in ring for dx in (-1, 0, 1) for dy in (-1, 0, 1))]


def glow_eyes(img, k):
    """The candle light in her sockets, k = 0..1."""
    if k <= 0.02: return
    for x, y in sockets(img, crown(img)):
        put(img, x, y, MARI, 0.85 * k)
        if k > 0.6: put(img, x, y, HOT, (k - 0.6) * 2)


def burn(img, t, upto=1.0, big=1.0):
    """Little flame tongues flickering up off her blade's hot edge (only the part from the hilt to `upto` of the way)."""
    pts, _ = blade(img)
    n = int(len(pts) * upto)
    for i, (x, y) in enumerate(pts[:n]):
        if i % 2: continue
        h = (0.35 + (math.sin(t * 0.55 + x * 1.7 + y) + 1) * 0.5) * 3.6 * big
        lean = 1 if (t // 4 + i) % 3 == 0 else 0
        put(img, x - 1, y, MARI, 0.35); put(img, x + 1, y, MARI, 0.35)        # a halo of heat round the edge
        for j in range(int(h) + 1):
            put(img, x + (lean if j > 1 else 0), y - 1 - j, [BONE, HOT, MARI, MARI, EMBER][min(4, j)], 1 - j * 0.16)


def petal(img, x, y, c, a=1.0):
    """A marigold petal: two pixels and a darker one under them."""
    put(img, x, y, c, a); put(img, x + 1, y, c, a); put(img, x, y + 1, tuple(int(v * 0.6) for v in c), a)


def monarch(img, x, y, open_, a=1.0):
    """A monarch butterfly, wings open or up, centred on (x, y)."""
    art = FLY_OPEN if open_ else FLY_UP
    w, h = len(art[0]), len(art)
    for r, row in enumerate(art):
        for q, ch in enumerate(row):
            c = {'K': INK, 'O': MONARCH, 'W': BONE}.get(ch)
            if c: put(img, x - w // 2 + q, y - h // 2 + r, c, a)


def bloom(img, x, y, r):
    """A marigold opening on a point: rings of petals round a gold heart, r = 0..6 px."""
    for rr in range(1, int(r) + 1):
        n = 6 + rr * 3
        for i in range(n):
            q = i / n * math.pi * 2 + rr * 0.4
            put(img, x + math.cos(q) * rr, y + math.sin(q) * rr * 0.9, [GOLD, MARI, MARI, EMBER][min(3, rr // 2)])
    put(img, x, y, (138, 58, 8))


def smooth(a, b, t):
    """0 before a, 1 after b, eased between."""
    k = min(1, max(0, (t - a) / max(1, b - a)))
    return k * k * (3 - 2 * k)


# ------------------------------------------------------------------ VELORIO (her idle)
def idle_fx(img, t, C):
    """VELORIO: burning edge, candle eyes, falling petals and the monarch that lands on her blade."""
    L = IDLE['len']
    cx, top = crown(img)
    burn(img, t)
    glow_eyes(img, max(0, math.sin(t / L * math.pi * 4 - 0.6)) ** 3)
    for i, s in enumerate(IDLE['petals']):                                       # petals falling from her crown
        age = (t - s) % L
        if age < IDLE['petalLife']:
            fade = min(1, (IDLE['petalLife'] - age) / 20) * min(1, age / 4)
            petal(img, cx + 3 + math.sin(age * 0.11 + i * 2) * 4 + age * 0.12, top + 2 + age * 0.62, [MARI, PINK, GOLD][i], fade)
    _, tip = blade(img)
    th = t / 60 * math.pi * 2                                                    # its loop round her head (period 60 - fits the 120 loop twice)
    fx, fy = cx + math.cos(th) * 26 + 4, top + 10 + math.sin(th * 2) * 7 - 4
    w = smooth(*IDLE['land'], t) * (1 - smooth(*IDLE['leave'], t))
    if tip: px, py = tip[0], tip[1] - 3
    else: px, py = fx, fy
    x, y = fx + (px - fx) * w, fy + (py - fy) * w
    perched = w > 0.98
    open_ = (t // 8) % 2 == 0 if perched else (t // 2) % 2 == 0
    monarch(img, x, y - (0 if perched or open_ else 1), open_)


# ------------------------------------------------------------------ ¡FLOR DE MUERTO! (the idle flourish)
def flourish_fx(img, t, C):
    """Fire climbs the raised blade, a marigold blooms on its tip and bursts into petals."""
    _, tip = blade(img)
    glow_eyes(img, smooth(18, 30, t) * (1 - smooth(58, 70, t)))
    if t < 22: burn(img, t, 1, 0.7)
    elif t < 56: burn(img, t, smooth(22, 42, t), 1.5)
    else: burn(img, t, 1, 0.8)
    if tip and 38 <= t < 56: bloom(img, tip[0], tip[1] - 3, 1 + 5 * smooth(38, 52, t))
    if tip and t >= 54:                                                          # the burst: petals flying out and falling
        a = t - 54
        for i in range(14):
            q = i / 14 * math.pi * 2 + 0.3
            sp = 1.2 + (i % 3) * 0.35
            petal(img, tip[0] + math.cos(q) * a * sp, tip[1] - 3 + math.sin(q) * a * sp + a * a * 0.04, [MARI, GOLD, PINK, MARI][i % 4], 1 - a / 20)


# ------------------------------------------------------------------ ¡VIVA LA VIDA! (her taunt)
def taunt_fx(img, t, C):
    """A spin that kicks up petals, a leap through papel picado and marigolds, and a landing in a ring of flowers."""
    fx, fy = feet(img); bx, by = centre(img); cx, top = crown(img)
    if 2 <= t <= 16:                                                             # petals whirling up round her feet
        for i in range(8):
            q = t * 0.5 + i / 8 * math.pi * 2
            petal(img, fx + math.cos(q) * (10 + i), fy - 2 - (t - 2) * 0.8 * (0.4 + (i % 3) * 0.3) + math.sin(q) * 2, [MARI, PINK, GOLD, TEAL][i % 4], 1 - (t - 2) / 16)
    if 22 <= t <= 44:                                                            # the burst at the top of her leap
        a = t - 22; r = 8 + a * 1.9
        for i in range(24):
            q = i / 24 * math.pi * 2 + a * 0.03
            x, y = bx + math.cos(q) * r, by + math.sin(q) * r * 0.85 + a * a * 0.02
            al = 1 - a / 22
            if i % 2:                                                            # a scrap of papel picado, turning
                wv = 1 + int(abs(math.cos(a * 0.4 + i)) * 3)
                c = [PINK, TEAL, MARI][(i // 2) % 3]
                for dx in range(wv):
                    for dy in range(3): put(img, x + dx, y + dy, c, al)
            else: petal(img, x, y, [MARI, GOLD][i // 2 % 2], al)
    if t >= 44: burn(img, t, 1, 1.2)
    glow_eyes(img, smooth(40, 46, t) * (1 - smooth(60, 66, t)))
    if 46 <= t <= 64:                                                            # the ring of marigolds where she lands
        a = t - 46; rx = 6 + a * 1.5; ry = 2 + a * 0.25
        for i in range(14):
            q = i / 14 * math.pi * 2
            x, y = fx + math.cos(q) * rx, fy + math.sin(q) * ry
            bloom(img, x, y, 2 if a < 12 else 1) if i % 2 == 0 else petal(img, x, y - a * 0.3, PINK, 1 - a / 18)
    if 48 <= t <= 58:                                                            # the calavera glint over her helmet
        H.glint(img, int(cx) + 2, int(top) - 4, [2, 4, 6, 4, 3, 2][min(5, (t - 48) // 2)], HOT)


def frames():
    """Renders the three animations on the DE LOS MUERTOS cels."""
    C = H.Costume(FOLDER); saved = dict(H.MOVES)
    K = H.K
    H.MOVES['mu_idle'] = (IDLE['len'], [K(t, 'idle', min(10, int(t / IDLE['len'] * 11)), (0, 0, -1.5 * math.sin(t * math.pi / IDLE['len']) ** 2)) for t in range(0, IDLE['len'], 10)] + [K(IDLE['len'], 'idle', 0)], H.FEET, idle_fx)
    H.MOVES['mu_flourish'] = (72, [K(0, 'idle', 0), K(10, 'guard', 0, (-2, 0, 1)), K(22, 'attack1', 0, (0, 0, -2, 0.97, 1.04), 'back'), K(54, 'attack1', 0, (0, 0, -3)),
                                   K(62, 'guard', 0, (2, 0, 0)), K(72, 'idle', 0)], H.FEET, flourish_fx)
    H.MOVES['mu_taunt'] = (66, [K(0, 'idle', 0), K(4, 'idle', 0, (0, 0, 0, 0.12, 1), 'in'), K(5, 'idle', 0, (0, 0, 0, 0.12, 1), 'linear', flip=True),
                                K(9, 'idle', 0, (0, 0, 0, 1, 1), 'out', flip=True), K(12, 'idle', 0, (0, 0, 0, 0.12, 1), 'in', flip=True),
                                K(13, 'idle', 0, (0, 0, 0, 0.12, 1), 'linear'), K(17, 'guard', 0, (0, 0, 2, 1.08, 0.9), 'out'),
                                K(24, 'jump', 1, (0, 0, -13, 0.95, 1.08), 'out'), K(36, 'jump', 1, (-6, 0, -14)), K(44, 'attack1', 0, (0, 0, -5)),
                                K(48, 'attack1', 0, (0, 0, 0, 1.08, 0.92), 'in'), K(56, 'attack1', 0, (0, 0, 0)), K(66, 'idle', 0)], H.FEET, taunt_fx)
    try: return {'flourish': H.render_move(C, 'mu_flourish'), 'taunt': H.render_move(C, 'mu_taunt'), 'idle': H.render_move(C, 'mu_idle')}
    finally: H.MOVES.clear(); H.MOVES.update(saved)


def build(data):
    """Writes the cosmetics sheet + her custom idle sheet and adds the costume's entry to `data` (PREMIUM_ANIMS)."""
    fr = frames()
    base = ROOT / 'public/assets/fighters/hero-knight' / FOLDER
    idx = save_atlas(fr, str(base / 'cosmetics_sheet.png'))
    origin = [(H.FEET[0] + OX) / CW, (H.FEET[1] + OY) / CH]
    nw, nh = H.FW, H.FH
    save_atlas({'idle': [f[OY:OY + nh, OX:OX + nw].copy() for f in fr['idle']]}, str(base / 'custom_idle_sheet.png'))
    data['hero-knight:' + NAME] = {'key': KEY, 'path': 'assets/fighters/hero-knight/' + FOLDER + '/cosmetics_sheet.png', 'width': CW, 'height': CH, 'origin': origin,
                                   'flourish': idx['flourish'] + [2], 'taunt': idx['taunt'] + [2], 'idle': idx['idle'] + [2], 'labels': LABELS,
                                   'idleKey': KEY + '_idle', 'idlePath': 'assets/fighters/hero-knight/' + FOLDER + '/custom_idle_sheet.png',
                                   'idleWidth': nw, 'idleHeight': nh, 'idleOrigin': [H.FEET[0] / nw, H.FEET[1] / nh]}
    print(NAME, [(n, len(f)) for n, f in fr.items()])
    return fr


if __name__ == '__main__':
    js = ROOT / 'src/fighters/premiumAnimsData.js'
    data = json.loads(js.read_text().split('=', 1)[1].strip().rstrip(';'))
    fr = build(data)
    js.write_text('// Generated by tools/sprites/premium_flourishes.py\nexport const PREMIUM_ANIMS=' + json.dumps(data, separators=(',', ':'), ensure_ascii=False) + ';\n')
    if '--preview' in sys.argv:
        from puppet import contact
        d = sys.argv[sys.argv.index('--preview') + 1]
        for n, f in fr.items(): contact(f, d + '/mu_' + n + '.png', scale=3, cols=12)

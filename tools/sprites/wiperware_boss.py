"""WIPERWARE AS HE FIGHTS (the final boss, src/stage/wiperwareBossStage.js) and his arena SECTOR ZERO, rendered with
HANZ / $@L's PS1 kit (hanz_3d.py) through his model (wiperware_3d.py) and the stage pieces (wiperware_stage.py).

He's rigged here: legs on the root, the torso on a waist pivot, the head on a neck pivot, arms from the shoulders to
the wrists - and NO HANDS: in the fight his hands are their own sprites, flying on cables from his wrist sockets. His
cape is rebuilt every frame (a wave runs down it), his halo turns. Two sets of every animation: with his ribs, and
`open` (torn away in FORMAT C:, his heart showing - the heart itself is its own sprite, it beats in the game).

  body_ribs.png / body_open.png  - idle (24, a loop), lean (10), roar (8), slump (8): frames in a grid
  hand_open / hand_fist / hand_claw.png - one hand, fingers up, palm to you (the game turns them)
  orb.png    - the WEB ORB, 8 frames turning        heart.png - his heart
  faces.png  - the screen pictures, 64x64 in a row: blank, skull, smug, furious, laughing, scanning, corrupted
  board.png / ram.png - the motherboard floor, the RAM-stick ledges
  bg.png     - the red void behind: server towers, thorny cables, pop-ups, drifting voxels
  -> public/assets/stages/wiperware/ + src/stage/wiperwareFrames.js (frame rects, and per frame where his screen's
     corners, wrists and heart are, relative to his hips, in render pixels; anchors of the stage pieces).

Run:  python3 tools/sprites/wiperware_boss.py [--only body,hands,orb,heart,faces,stage,bg]   (~3 min all)
"""
import os, sys, math, json, random, argparse
import numpy as np
from PIL import Image, ImageDraw
HERE = os.path.dirname(os.path.abspath(__file__))
sys.path.insert(0, HERE)
import wiperware_3d as W
import wiperware_stage as WS
import wiperware_faces as FX
from wiperware_3d import H, Mesh, sphere, disc, frame_at
import bpy
from bpy_extras.object_utils import world_to_camera_view
from mathutils import Matrix, Vector

ROOT = os.path.abspath(os.path.join(HERE, '..', '..'))
OUT = os.path.join(ROOT, 'public', 'assets', 'stages', 'wiperware')
JS = os.path.join(ROOT, 'src', 'stage', 'wiperwareFrames.js')
TMP = '/tmp/wiperware_boss'

# render pixels per model unit (the game shows every render at 2x: 1.7 world px per model unit)
PX = 0.85
# his body's render frame (px) and the model's turn toward his left (deg)
BW, BH, YAW = 300, 360, -14
# pivots in the model: the hips (his origin in the game), the waist, the neck, the shoulders
HIP, WAIST, NECK = Vector((0, 0, 120)), Vector((0, 0, 135)), Vector((0, 0, 218))
SH = {-1: Vector((-50, 0, 205)), 1: Vector((50, 0, 205))}
# arm poses: the elbow and wrist of his RIGHT arm (x > 0) in the torso's rest frame; the left mirrors it
ARMS = {
    'rest': ((76, -8, 172), (88, -26, 150)),
    'lean': ((74, -30, 170), (82, -62, 156)),
    'roar': ((94, -10, 226), (124, -22, 262)),
    'slump': ((60, -6, 160), (64, -10, 120)),
}
# the animations: frames, and the pose at 0..1 (lean / head pitch degrees, arms, bob)
ANIMS = {'idle': 24, 'lean': 10, 'roar': 8, 'slump': 8}
FACES = ['blank', 'skull', 'smug', 'furious', 'laughing', 'scanning', 'corrupted', 'talk0', 'talk1', 'talk2', 'fear', 'flatline', 'snob', 'snob1', 'snob2']


def save_pal(arr, path):
    """Saves an RGBA picture as a 256-colour palette PNG (the PS1 dither has thousands of colours; 256 look the same at
    this size and keep the download small - the build would otherwise keep it as a full-colour PNG + WebP)."""
    Image.fromarray(arr).quantize(colors=256, method=Image.Quantize.FASTOCTREE, dither=Image.Dither.NONE).save(path, optimize=False)


def ease(k): return 0.5 - 0.5 * math.cos(math.pi * max(0, min(1, k)))


def pose(anim, f):
    """His pose on frame f of an animation: lean (deg forward), head pitch (deg down), head roll, arms (blend of two
    ARMS poses), bob (model units up), cape / halo phase."""
    n = ANIMS[anim]; k = f / n; P = {'lean': 0, 'pitch': 0, 'roll': 0, 'arms': ('rest', 'rest', 0), 'bob': 0, 'ph': 0}
    if anim == 'idle':
        q = 2 * math.pi * k
        P.update(lean=1.6 * math.sin(q), pitch=2 * math.sin(q + 0.6), roll=1.2 * math.sin(q * 0.5 * 2), bob=2.5 * math.sin(q), ph=q, arms=('rest', 'lean', 0.12 + 0.12 * math.sin(q)))
    else:
        e = ease(f / (n - 1))
        if anim == 'lean': P.update(lean=24 * e, pitch=10 * e, arms=('rest', 'lean', e), bob=-6 * e, ph=e * 1.5)
        if anim == 'roar': P.update(lean=-9 * e, pitch=-20 * e, arms=('rest', 'roar', e), bob=4 * e, ph=e * 2)
        if anim == 'slump': P.update(lean=30 * e, pitch=26 * e, roll=8 * e, arms=('rest', 'slump', e), bob=-14 * e, ph=e)
    return P


def piv(p, R):
    """A rotation R about the point p."""
    return Matrix.Translation(p) @ R @ Matrix.Translation(-p)


def wrist_socket(m, el, wr):
    """The end of a forearm with no hand: a steel collar and the cable port the hand flies out of."""
    d = (Vector(wr) - Vector(el)).normalized()
    m.limb(tuple(Vector(wr) - d * 2), tuple(Vector(wr) + d * 6), 7, 6, W.CASE, sides=8)
    m.limb(tuple(Vector(wr) + d * 5), tuple(Vector(wr) + d * 8), 5, 4.5, W.STRIPE_R, sides=8)
    for a in range(3):
        o = Vector((math.cos(a * 2.1), 0, math.sin(a * 2.1))) * 2.4
        m.limb(tuple(Vector(wr) + d * 7 + o), tuple(Vector(wr) + d * 11 + o * 1.2), 1.1, 1.0, W.CABLE, sides=4)


def arm_mesh(s, P):
    """One arm (s = -1 his right on screen left... the side's x sign) in the torso's rest frame, posed: plates,
    pistons, joints, the wrist socket. Returns (mesh, joints mesh, wrist point, forearm direction)."""
    a, b, k = P['arms']
    (e0, w0), (e1, w1) = ARMS[a], ARMS[b]
    el = Vector([x + (y - x) * k for x, y in zip(e0, e1)]); wr = Vector([x + (y - x) * k for x, y in zip(w0, w1)])
    el.x *= s; wr.x *= s
    parts = {}
    W.arm(parts, 'a', tuple(SH[s]), tuple(el), tuple(wr), 'open')
    m = parts['a']; j = parts['a_joint']
    wrist_socket(m, el, wr)
    return m, j, wr + (wr - el).normalized() * 10, (wr - el).normalized()


def cape_mesh(ph):
    """The PIXEL CAPE for the fight: rows of red voxels hanging from his shoulders down behind him, widening, a wave
    running down it (`ph`), the hem jagged (the game blows loose pixels off it)."""
    m = Mesh(); rr = random.Random(5); g = 5.4; rows = 34
    cols = {}
    for r in range(rows):
        z = 214 - r * g; half = 30 + r * 1.9; nx = int(half * 2 / g)
        for ci in range(nx + 1):
            key = (r, ci)
            if key not in cols: cols[key] = rr.choice((W.CAPE1, W.CAPE2, W.CAPE2, W.CAPE3)) if rr.random() > 0.06 else W.CAPE4
            hem = rows - 3 + int(2.5 * math.sin(ci * 1.7) + (ci * 7 % 3) - 1)
            if r > hem: continue
            x = -half + ci * g
            wave = math.sin(ci * 0.45 + r * 0.16 - ph) * (2 + r * 0.22)
            y = 24 + r * 0.55 + wave + 3 * math.sin(ci * 0.3)
            m.box((x + math.sin(r * 0.2 - ph) * r * 0.12, y, z), (g, g * 0.8, g), cols[key])
    for s in (-1, 1): m.box((s * 34, 20, 216), (14, 8, 8), W.STEEL2)
    return m


def blank_tex():
    """The screen with nothing on it but its glow - the game lays his face over it."""
    im, d = FX.backdrop()
    p = os.path.join(TMP, 'blank.png'); im.save(p)
    t = bpy.data.images.load(p); t.colorspace_settings.name = 'sRGB'
    return t


def scene_base():
    bpy.ops.wm.read_factory_settings(use_empty=True)
    sc = bpy.context.scene
    H.render_settings(); H.lights()
    mats = H.materials(); mats['face'] = H.emit('m_screen', 'Lit', tex=blank_tex())
    cam = bpy.data.objects.new('cam', bpy.data.cameras.new('cam')); sc.collection.objects.link(cam); sc.camera = cam
    cam.data.type = 'ORTHO'; cam.data.clip_end = 6000
    return sc, cam, mats


def ortho(cam, center, scale, pitch=0.0, w=100, h=100):
    """Points the orthographic camera along +y at `center` (tilted `pitch` deg down), `scale` model units across the
    wider side, rendering w x h."""
    sc = bpy.context.scene
    sc.render.resolution_x, sc.render.resolution_y = w, h
    cam.data.ortho_scale = scale
    cam.data.sensor_fit = 'HORIZONTAL' if w >= h else 'VERTICAL'
    q = math.radians(90 - pitch)
    cam.rotation_euler = (q, 0, 0)
    cam.location = Vector(center) - Vector((0, math.sin(q), -math.cos(q))) * 1500                  # (back along where it looks)


def to_px(cam, p, w, h):
    """A world point -> render pixels (x right, y down)."""
    v = world_to_camera_view(bpy.context.scene, cam, Vector(p))
    return (v.x * w, (1 - v.y) * h)


def render(path):
    sc = bpy.context.scene; sc.render.filepath = path; bpy.ops.render.render(write_still=True)
    return np.array(Image.open(path).convert('RGBA'))


def clear_meshes():
    for ob in list(bpy.data.objects):
        if ob.type == 'MESH': bpy.data.objects.remove(ob, do_unlink=True)
    for me in list(bpy.data.meshes):
        if me.users == 0: bpy.data.meshes.remove(me)


# ------------------------------------------------------------------ his body
def body_frames(ribs):
    """Renders every animation of his body (ribs or the open chest). Returns ({anim: [rgba...]}, {anim: [frame data]})."""
    sc, cam, mats = scene_base()
    root = Matrix.Rotation(math.radians(YAW), 4, 'Z')
    center = root @ Vector((0, 0, 185))
    ortho(cam, center, BH / PX, pitch=-4, w=BW, h=BH)
    origin = to_px(cam, root @ HIP, BW, BH)
    stat = {}
    W.body(stat, ribs=ribs); W.head(stat)
    frames, data = {}, {}
    for anim, n in ANIMS.items():
        frames[anim] = []; data[anim] = []
        for f in range(n):
            sc, cam, mats = scene_base(); ortho(cam, center, BH / PX, pitch=-4, w=BW, h=BH)   # (a fresh scene every frame: re-made objects rendered wrong - too bright - in a reused one)
            P = pose(anim, f)
            rootM = Matrix.Translation((0, 0, P['bob'])) @ root
            waist = rootM @ piv(WAIST, Matrix.Rotation(math.radians(P['lean']), 4, 'X'))
            headM = waist @ piv(NECK, Matrix.Rotation(math.radians(P['pitch']), 4, 'X') @ Matrix.Rotation(math.radians(P['roll']), 4, 'Y'))
            objs = []
            for nm, m in stat.items():
                if not m.f: continue
                ob = H.to_object(nm + '_%d' % f, m, mats, face_box=(-38, 38, 231, 289) if nm == 'screen' else None)
                ob.matrix_world = rootM if nm == 'legs' else headM if nm in ('head', 'spike', 'screen', 'hair', 'halo') else waist
                if nm == 'halo': ob.matrix_world = headM @ piv(Vector((0, 14, 322)), Matrix.Rotation(P['ph'] * 0.5, 4, 'Z'))
                objs.append(ob)
            ob = H.to_object('cape_%d' % f, cape_mesh(P['ph']), mats); ob.matrix_world = waist; objs.append(ob)
            wr = {}
            for s in (-1, 1):
                am, jm, w_, d_ = arm_mesh(s, P)
                for nm, m in (('arm', am), ('joint', jm)):
                    ob = H.to_object('%s%d_%d' % (nm, s, f), m, mats); ob.matrix_world = waist; objs.append(ob)
                wr[s] = (waist @ w_, (waist.to_3x3() @ d_).normalized())
            for ob in objs: H.light_up(ob, cam, snap=False)
            img = render(os.path.join(TMP, 'b_%s_%d.png' % (anim, f)))
            def rel(p): x, y = to_px(cam, p, BW, BH); return [round(x - origin[0], 1), round(y - origin[1], 1)]
            scr = [rel(headM @ Vector(p)) for p in ((-38, -33, 289), (38, -33, 289), (38, -33, 231), (-38, -33, 231))]
            dirs = {s: rel(wr[s][0] + wr[s][1] * 10) for s in (-1, 1)}
            data[anim].append({'screen': scr, 'wl': rel(wr[-1][0]), 'wr': rel(wr[1][0]), 'dl': dirs[-1], 'dr': dirs[1],
                               'heart': rel(waist @ Vector(W.HEART_AT)), 'head': rel(headM @ Vector((0, 0, 262))), 'chest': rel(waist @ Vector((0, -16, 175)))})
            frames[anim].append(img)
            print('body', 'ribs' if ribs else 'open', anim, f, flush=True)
    return frames, data, origin


# ------------------------------------------------------------------ THE THINKER (his win screen: he sits and thinks)
# frames of his sitting loop; his arms (elbow, wrist) by side in the torso's rest frame: one up under his screen (the
# thinker's fist - the game puts a hand there), the other draped over his knee
SIT_N = 24
SIT_ARMS = {-1: ((-46, -44, 158), (-14, -50, 212)), 1: ((66, -24, 158), (52, -60, 126))}


def sit_legs(m):
    """His legs SITTING (hips on a toppled server tower): disc-drive thighs pointing at you, rack-rail shins hanging,
    printer feet on the floor - and the tower he sits on."""
    B = lambda c, n: W.BEIGE3 if abs(n[0]) > 0.6 else W.BEIGE2 if n[2] < -0.5 else W.BEIGE
    for s in (-1, 1):
        lx = s * 21
        for i in range(3): m.box((lx, -4 - i * 15, 110), (26, 13, 24), B); m.box((lx + 8, -4 - i * 15, 122.6), (1.6, 8, 1), W.CASE)   # thighs
        sphere(m, (lx, -50, 106), 7, W.STEEL2, n=5)                                                                       # knee
        for k in (-1, 1): m.limb((lx + k * 7, -52, 100), (lx + k * 8, -56, 50), 2.6, 2.6, W.STEEL, sides=4)              # rails
        m.limb((lx, -53, 98), (lx, -56, 54), 3.4, 3.0, W.STEEL2, sides=6)
        m.hull([(x, y, z) for x in (lx - 19, lx + 19) for y in (-80, -42) for z in (24, 46)], B)                           # printer feet
        m.box((lx, -80.6, 34), (28, 1.4, 3), W.CASE)
    m.box((0, 8, 70), (100, 64, 92), lambda c, n: W.CASE2 if n[2] > 0.5 else W.CASE)                                     # the toppled tower
    for r in range(3):
        m.box((0, -24.6, 92 - r * 18), (84, 1.2, 6), W.STEEL2)
        for k in range(5): m.box((-34 + k * 7, -25.2, 92 - r * 18), (2, 1, 2), W.LED)
    m.box((0, -24.6, 40), (40, 1.2, 14), W.FAN)


def sit_frames():
    """Renders THE THINKER loop: sitting on the tower, leaning in, fist under his screen, head tilting as he thinks.
    Returns (frames, frame data) like body_frames."""
    root = Matrix.Rotation(math.radians(YAW), 4, 'Z'); center = root @ Vector((0, 0, 160))
    frames, data = [], []
    for f in range(SIT_N):
        sc, cam, mats = scene_base(); ortho(cam, center, BH / PX, pitch=-4, w=BW, h=BH)
        origin = to_px(cam, root @ HIP, BW, BH)
        q = 2 * math.pi * f / SIT_N
        stat = {}; W.body(stat, ribs=True); W.head(stat); lg = Mesh(); sit_legs(lg)
        rootM = Matrix.Translation((0, 0, 0.8 * math.sin(q))) @ root
        waist = rootM @ piv(WAIST, Matrix.Rotation(math.radians(18 + 1.5 * math.sin(q)), 4, 'X'))
        headM = waist @ piv(NECK, Matrix.Rotation(math.radians(6 + 3 * math.sin(q + 0.8)), 4, 'X') @ Matrix.Rotation(math.radians(-10 + 4 * math.sin(q * 0.5 * 2)), 4, 'Y'))
        objs = []
        for nm, m in list(stat.items()) + [('legs', lg)]:
            if not m.f: continue
            if nm == 'legs' and m is not lg: continue
            ob = H.to_object(nm + '_s%d' % f, m, mats, face_box=(-38, 38, 231, 289) if nm == 'screen' else None)
            ob.matrix_world = rootM if nm == 'legs' else headM if nm in ('head', 'spike', 'screen', 'hair', 'halo') else waist
            if nm == 'halo': ob.matrix_world = headM @ piv(Vector((0, 14, 322)), Matrix.Rotation(q * 0.25, 4, 'Z'))
            objs.append(ob)
        ob = H.to_object('cape_s%d' % f, cape_mesh(q), mats); ob.matrix_world = waist; objs.append(ob)
        wr = {}
        for sd in (-1, 1):
            el, w0 = (Vector(v) for v in SIT_ARMS[sd])
            if sd == -1: w0 = w0 + Vector((0, 0, 2.5 * math.sin(q * 2)))                            # (tapping his chin)
            parts = {}; W.arm(parts, 'a', tuple(SH[sd]), tuple(el), tuple(w0), 'open')
            am, jm = parts['a'], parts['a_joint']; wrist_socket(am, el, w0)
            for nm, mm in (('arm', am), ('joint', jm)):
                o2 = H.to_object('%s%d_s%d' % (nm, sd, f), mm, mats); o2.matrix_world = waist; objs.append(o2)
            d_ = (w0 - el).normalized(); wr[sd] = (waist @ (w0 + d_ * 10), (waist.to_3x3() @ d_).normalized())
        for o in objs: H.light_up(o, cam, snap=False)
        img = render(os.path.join(TMP, 's_%d.png' % f))
        def rel(p): x, y = to_px(cam, p, BW, BH); return [round(x - origin[0], 1), round(y - origin[1], 1)]
        scr = [rel(headM @ Vector(p)) for p in ((-38, -33, 289), (38, -33, 289), (38, -33, 231), (-38, -33, 231))]
        data.append({'screen': scr, 'wl': rel(wr[-1][0]), 'wr': rel(wr[1][0]), 'dl': rel(wr[-1][0] + wr[-1][1] * 10), 'dr': rel(wr[1][0] + wr[1][1] * 10),
                     'head': rel(headM @ Vector((0, 0, 262)))})
        frames.append(img); print('sit', f, flush=True)
    return frames, data, origin


def pack(frames, name):
    """Packs frames (a list of equal-size RGBA arrays) into a grid sheet cropped to their joint bounding box.
    Returns {cell: [w, h], off: [x, y] (the crop's top-left in the full frame), cols}."""
    al = np.zeros(frames[0].shape[:2], bool)
    for f in frames: al |= f[..., 3] > 0
    ys, xs = np.where(al); x0, x1, y0, y1 = xs.min(), xs.max() + 1, ys.min(), ys.max() + 1
    cw, ch = x1 - x0, y1 - y0; cols = min(len(frames), max(1, 4000 // cw))
    rows = (len(frames) + cols - 1) // cols
    sheet = np.zeros((rows * ch, cols * cw, 4), np.uint8)
    for i, f in enumerate(frames):
        r, c = divmod(i, cols); sheet[r * ch:(r + 1) * ch, c * cw:(c + 1) * cw] = f[y0:y1, x0:x1]
    save_pal(H.ps1_post(sheet), os.path.join(OUT, name))
    return {'cell': [int(cw), int(ch)], 'off': [int(x0), int(y0)], 'cols': int(cols)}


# ------------------------------------------------------------------ hands, orb, heart
def hand_mesh(kind):
    """A hand alone, fingers pointing up (+z), palm to the camera: 'open', 'fist' or 'claw'. Built like the arm's hand
    (wiperware_3d.arm), bigger: the fight's hands are weapons."""
    hd = Mesh(); S = 1.8
    M = frame_at(Vector((0, 0, 0)), (0, 0, 1), (0.35, -1, 0) if kind == 'open' else (1, -0.25, 0))   # (open: palm to you; fist / claw side-on, so the curl shows)
    def L(x, y, z): return (x * S, y * S, z * S)
    hd.hull([L(x, y, z) for x in (-6, 4) for y in (-4.5, 4.5) for z in (-7, 7)], W.CASE, M)
    hd.hull([L(-8, -3, -4), L(-8, 3, -4), L(-8, -3, 4), L(-8, 3, 4), L(-6, -5, -6), L(-6, 5, -6), L(-6, -5, 6), L(-6, 5, 6)], W.STRIPE_R, M)   # the cable port
    hd.hull([L(4, -3, -7), L(4, 3, -7), L(4, -3, 7), L(4, 3, 7), L(16, -2.6, -8.5), L(16, 2.6, -8.5), L(16, -2.6, 8.5), L(16, 2.6, 8.5)],
            lambda c, n: W.ARMOR_R if n[1] > 0.3 else W.STEEL2 if abs(n[2]) > 0.5 else W.CASE2, M)
    if kind == 'open': hd.box(L(11, -3.4, 0), (5 * S, 1 * S, 6 * S), W.FAN, M)
    for i, zz in enumerate((-6.6, -2.2, 2.2, 6.6)):
        hd.box(L(16, 3.0, zz), (1.6 * S, 0.8 * S, 1.6 * S), W.LED, M)
        lens = (10, 8.5, 7) if i in (1, 2) else (9, 7.5, 6)
        angs = {'open': (0.1 + 0.05 * i, 0.3, 0.45), 'fist': (-0.4, -1.6, -2.5), 'claw': (-0.15, -0.75, -1.15)}[kind]
        p = np.array(L(16.5, 0, zz)); spread = (i - 1.5) * (0.1 if kind != 'fist' else 0)
        for k, (ln, a) in enumerate(zip(lens, angs)):
            q = p + np.array((math.cos(a), math.sin(a), spread)) * ln * S
            sphere(hd, (M @ Vector(p)).to_tuple(), 1.6 * S * (0.9 ** k), W.CASE, n=4)
            if k < 2: hd.limb(tuple(p), tuple(q), 1.6 * S * 0.9 ** k, 1.4 * S * 0.9 ** k, W.STEEL, sides=5, M=M)
            else: hd.limb(tuple(p), tuple(q + np.array((math.cos(a), math.sin(a), 0)) * 2.4 * S), 1.3 * S, 0.2, W.SPIKE, sides=5, M=M)
            p = q
    p = np.array(L(8, -2, -10)); tang = {'open': [(-0.9, -0.9), (-0.5, -0.3)], 'fist': [(-0.3, -1.2), (0.6, -1.0)], 'claw': [(-0.6, -0.9), (0.1, -0.6)]}[kind]
    for k, (ay, az) in enumerate(tang):
        q = p + np.array((math.cos(az), math.sin(ay) * 0.6, math.sin(az))) * 6.5 * S
        sphere(hd, (M @ Vector(p)).to_tuple(), 1.9 * S, W.CASE, n=4)
        hd.limb(tuple(p), tuple(q), 1.6 * S, 1.2 * S if k == 0 else 0.3, W.STEEL if k == 0 else W.SPIKE, sides=5, M=M); p = q
    return hd


def small(name, build, size, scale, center=(0, 0, 0), pitch=0, frames=1, spin=None):
    """Renders a small piece alone, `frames` times (spin(f) = its turn), into one strip. Returns the strip's frame size."""
    sc, cam, mats = scene_base()
    ortho(cam, center, scale, pitch=pitch, w=size[0], h=size[1])
    imgs = []
    for f in range(frames):
        sc, cam, mats = scene_base(); ortho(cam, center, scale, pitch=pitch, w=size[0], h=size[1])
        for nm, m in build(f).items():
            if not m.f: continue
            ob = H.to_object(nm + '_%d' % f, m, mats)
            if spin: ob.matrix_world = piv(Vector(center), Matrix.Rotation(spin(f), 4, 'Z'))
            H.light_up(ob, cam, snap=False)
        imgs.append(render(os.path.join(TMP, '%s_%d.png' % (name, f))))
    strip = np.concatenate(imgs, axis=1)
    save_pal(H.ps1_post(strip), os.path.join(OUT, name + '.png'))
    return list(size)


def faces():
    """The screen pictures in a row (64x64 each)."""
    im = Image.new('RGB', (64 * len(FACES), 64))
    for i, n in enumerate(FACES):
        if n == 'blank': f, _ = FX.backdrop()
        elif n == 'skull': f = skull_pic()
        else: f = FX.FACES[n]()
        im.paste(f, (i * 64, 0))
    im.save(os.path.join(OUT, 'faces.png'))


def skull_pic():
    """The default face: the skull and crossbones (wiperware_3d.skull_texture, drawn here without Blender)."""
    W.OUT = TMP
    p = os.path.join(TMP, 'skull_tex.png')
    if not os.path.exists(p): W.skull_texture()
    return Image.open(p).convert('RGB')


# ------------------------------------------------------------------ the arena
SPX = 0.5   # the stage pieces: render pixels per world px (the game shows them at 2x)
BG = (480, 270)


def stage_pieces():
    """The motherboard floor and a RAM stick - each rendered alone, front-on from a little above, with
    its anchor (the front edge of its top: where fighters stand) in its own pixels."""
    sc, cam, mats = scene_base()
    objs = {}; WS.stage(objs)
    out = {}
    for name, keys, center, wh, anchor in (('board', ('stage', 'stage_cables'), (0, 0, -70), (320, 150), (0, -70, 0)),
                                           ('ram', ('ram',), (165, 0, 89), (72, 26), (165, -5, 95))):
        clear_meshes()
        for k in keys:
            m = objs[k]
            if name == 'ram':                                                                   # (just the right-hand stick)
                mm = Mesh(); idx = [i for i, f in enumerate(m.f) if np.mean([m.v[v][0] for v in f]) > 0]
                vmap = {}
                for i in idx:
                    nf = []
                    for v in m.f[i]:
                        if v not in vmap: vmap[v] = len(mm.v); mm.v.append(m.v[v])
                        nf.append(vmap[v])
                    mm.f.append(nf); mm.c.append(m.c[i])
                m = mm
            ob = H.to_object(k, m, mats)
        w, h = wh
        ortho(cam, center, w / SPX, pitch=14, w=w, h=h)
        for ob in bpy.data.objects:
            if ob.type == 'MESH': H.light_up(ob, cam, snap=False)
        img = render(os.path.join(TMP, 'st_%s.png' % name))
        save_pal(H.ps1_post(img), os.path.join(OUT, name + '.png'))
        ax, ay = to_px(cam, anchor, w, h)
        out[name] = {'w': w, 'h': h, 'ax': round(ax, 1), 'ay': round(ay, 1)}
        print('stage', name, out[name], flush=True)
    return out


def background():
    """The red void behind the fight: a dark red gradient, falling binary and thorny cracks (2D), with the 3D backdrop -
    server towers, sagging thorny cables, error pop-ups, drifting voxels - rendered over it."""
    bpy.ops.wm.read_factory_settings(use_empty=True)
    sc = bpy.context.scene; H.render_settings(); H.lights()
    base = H.materials()
    objs = {}; WS.backdrop(objs, base, None, boss=True)
    for nm, m in objs.items():
        if isinstance(m, tuple): H.to_object(nm, m[0], m[1], face_box=m[2])
        else: H.to_object(nm, m, base)
    cam = bpy.data.objects.new('cam', bpy.data.cameras.new('cam')); sc.collection.objects.link(cam); sc.camera = cam
    cam.data.clip_end = 8000; cam.data.lens = 30
    cam.location = (0, -1000, 120); cam.rotation_euler = (Vector((0, 0, 60)) - cam.location).to_track_quat('-Z', 'Y').to_euler()
    for ob in sc.objects:
        if ob.type == 'MESH': H.light_up(ob, cam, snap=False)
    sc.render.resolution_x, sc.render.resolution_y = BG
    r = render(os.path.join(TMP, 'bg_raw.png'))
    w, h = BG; rr = random.Random(4)
    yy, xx = np.mgrid[0:h, 0:w]
    g = np.clip(1 - np.hypot((xx - w / 2) / w, (yy - h * 0.42) / h) * 1.25, 0, 1)
    px = np.zeros((h, w, 3)); px[..., 0] = 18 + 120 * g ** 2; px[..., 1] = 3 + 9 * g ** 2; px[..., 2] = 7 + 15 * g ** 2
    im = Image.fromarray(px.astype(np.uint8)); d = ImageDraw.Draw(im)
    for col in range(0, w, 6):                                                                    # falling binary
        y = rr.randint(-120, h)
        for k in range(rr.randint(5, 22)):
            a = max(0, 1 - k / 22); c = (int(70 + 110 * a), 8, 16)
            x0, y0 = col, y + k * 6
            if rr.random() < 0.5: d.rectangle((x0 + 1, y0, x0 + 1, y0 + 3), fill=c)
            else: d.rectangle((x0, y0, x0 + 2, y0 + 3), outline=c)
    def crack(x, y, ang, ln, depth, wid):
        if depth == 0 or ln < 3: return
        pts = [(x, y)]
        for i in range(5): ang += rr.uniform(-0.35, 0.35); x += math.cos(ang) * ln / 5; y += math.sin(ang) * ln / 5; pts.append((x, y))
        d.line(pts, fill=(16, 4, 6), width=wid + 1); d.line(pts, fill=(150, 14, 22), width=max(1, wid - 1))
        for _ in range(rr.choice((1, 2, 2, 3))): crack(x, y, ang + rr.uniform(-0.9, 0.9), ln * rr.uniform(0.5, 0.75), depth - 1, max(1, wid - 1))
    for (x, y, a) in ((0, 30, 0.3), (w, 40, 2.9), (0, 240, -0.4), (w, 230, 3.5), (w // 2, h, -1.6), (140, 0, 1.3), (340, 0, 1.9)):
        crack(x, y, a, 120, 5, 2)
    base = np.array(im.convert('RGBA'))
    a = r[..., 3:4] / 255.0
    r = r.astype(float); r[..., :3] *= np.array([0.7, 0.52, 0.56])                                   # (the backdrop sits in the red dark)
    base[..., :3] = (base[..., :3] * (1 - a) + r[..., :3] * a).astype(np.uint8); base[..., 3] = 255
    save_pal(H.ps1_post(base), os.path.join(OUT, 'bg.png'))
    return {'w': w, 'h': h}


def main():
    ap = argparse.ArgumentParser(); ap.add_argument('--only', default='')
    a = ap.parse_args(); only = set(a.only.split(',')) if a.only else None
    os.makedirs(OUT, exist_ok=True); os.makedirs(TMP, exist_ok=True)
    old = {}
    if os.path.exists(JS):
        txt = open(JS).read(); old = json.loads(txt[txt.index('{'):txt.rindex('}') + 1])
    data = dict(old)
    want = lambda k: only is None or k in only
    if want('faces'): faces(); data['faces'] = FACES
    if want('body'):
        for ribs, key in ((True, 'ribs'), (False, 'open')):
            fr, fd, origin = body_frames(ribs)
            order = [(an, i) for an in ANIMS for i in range(ANIMS[an])]
            P = pack([fr[an][i] for an, i in order], 'body_%s.png' % key)
            data['body_' + key] = {**P, 'origin': [round(origin[0], 1), round(origin[1], 1)], 'anims': {an: [order.index((an, i)) for i in range(ANIMS[an])] for an in ANIMS},
                                   'frames': [fd[an][i] for an, i in order]}
    if want('sit'):
        fr, fd, origin = sit_frames()
        P = pack(fr, 'body_sit.png')
        data['body_sit'] = {**P, 'origin': [round(origin[0], 1), round(origin[1], 1)], 'anims': {'think': list(range(SIT_N))}, 'frames': fd}
    if want('hands'):
        for k in ('open', 'fist', 'claw'): data['hand'] = small('hand_' + k, lambda f, k=k: {'h': hand_mesh(k)}, (84, 84), 84 / 1.0, center=(0, 0, 22))
    if want('orb'):
        def orb(f):
            parts = {}; W.web_orb(parts, (0, 0, 0), 17); return parts
        data['orb'] = {'size': small('orb', orb, (52, 52), 52 / 1.0, frames=8, spin=lambda f: f / 8 * math.pi / 2), 'n': 8}
    if want('heart'):
        def hb(f):
            parts = {}; W.heart(parts); return {'heart': parts['heart']}
        data['heart'] = small('heart', hb, (56, 64), 56 / 2.0, center=(0, 0, 3))
    if want('stage'): data['stage'] = stage_pieces()
    if want('bg'): data['bg'] = background()
    data['px'] = PX; data['spx'] = SPX
    with open(JS, 'w') as fh:
        fh.write('// WIPERWARE and SECTOR ZERO: written by tools/sprites/wiperware_boss.py - do not edit by hand.\n')
        fh.write('// body_*: frames in a grid of `cell`, cropped at `off` of the full render, his hips at `origin`; per frame (render px\n')
        fh.write('// from his hips) his screen\'s corners (TL TR BR BL), wrists (wl / wr) and a point along each forearm (dl / dr), heart, head, chest.\n')
        fh.write('export const WIPER_FRAMES = ' + json.dumps(data, separators=(',', ':')) + ';\n')
    print('wrote', JS)


if __name__ == '__main__':
    main()

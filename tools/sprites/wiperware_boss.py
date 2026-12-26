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
# THE TOPPLE (the start of DECAY MODE's cutscene): his screen falls over onto its side - its own sheet, open chest
TOPPLE = {'topple': 12}
# DECAY MODE (his true final form): his screen hangs this crooked (deg) after it fell over and he rebooted
DECAY_ROLL = 14
FACES = ['blank', 'skull', 'smug', 'furious', 'laughing', 'scanning', 'corrupted', 'talk0', 'talk1', 'talk2', 'fear', 'flatline', 'snob', 'snob1', 'snob2', 'roll0', 'roll1', 'roll2', 'roll3', 'bored1', 'bored2',
         'dk_idle', 'dk_rage', 'dk_laugh', 'dk_talk0', 'dk_talk1', 'dk_talk2', 'dk_scream', 'dk_hurt', 'dk_boot', 'dk_fear', 'dk_void', 'dk_smile', 'dk_watch', 'dk_sub',
         'kl_lock', 'kl_talk0', 'kl_talk1', 'kl_talk2', 'kl_grin', 'kl_smash',
         'buf0', 'buf1', 'buf2', 'buf3', 'buf4', 'buf5', 'lol0', 'lol1', 'lol2', 'lol3', 'heat0', 'heat1', 'heat2', 'heat3', 'heat4', 'heat5']   # (BUFFERING / LOL / OVERHEAT: the animated faces)


def save_pal(arr, path):
    """Saves an RGBA picture as a 256-colour palette PNG (the PS1 dither has thousands of colours; 256 look the same at
    this size and keep the download small - the build would otherwise keep it as a full-colour PNG + WebP)."""
    Image.fromarray(arr).quantize(colors=256, method=Image.Quantize.FASTOCTREE, dither=Image.Dither.NONE).save(path, optimize=False)


def ease(k): return 0.5 - 0.5 * math.cos(math.pi * max(0, min(1, k)))


def pose(anim, f, decay=False):
    """His pose on frame f of an animation: lean (deg forward), head pitch (deg down), head roll, arms (blend of two
    ARMS poses), bob (model units up), cape / halo phase. `decay`: his screen hangs crooked (DECAY_ROLL)."""
    n = {**ANIMS, **TOPPLE}[anim]; k = f / n; P = {'lean': 0, 'pitch': 0, 'roll': 0, 'arms': ('rest', 'rest', 0), 'bob': 0, 'ph': 0}
    if anim == 'idle':
        q = 2 * math.pi * k
        P.update(lean=1.6 * math.sin(q), pitch=2 * math.sin(q + 0.6), roll=1.2 * math.sin(q * 0.5 * 2), bob=2.5 * math.sin(q), ph=q, arms=('rest', 'lean', 0.12 + 0.12 * math.sin(q)))
    else:
        e = ease(f / (n - 1))
        if anim == 'lean': P.update(lean=24 * e, pitch=10 * e, arms=('rest', 'lean', e), bob=-6 * e, ph=e * 1.5)
        if anim == 'roar': P.update(lean=-9 * e, pitch=-20 * e, arms=('rest', 'roar', e), bob=4 * e, ph=e * 2)
        if anim == 'slump': P.update(lean=30 * e, pitch=26 * e, roll=8 * e, arms=('rest', 'slump', e), bob=-14 * e, ph=e)
        if anim == 'topple':                                                   # the screen tips, hangs, then falls over onto its side
            r = 10 * ease(f / 3) if f < 4 else 10 + 78 * min(1, ((f - 3) / (n - 4)) ** 1.6)
            P.update(lean=22 * e, pitch=14 * e, roll=r + (3 * math.sin(f * 2.1) if f == n - 1 else 0), arms=('rest', 'slump', e), bob=-18 * e, ph=e)
    if decay: P['roll'] += DECAY_ROLL
    return P


# ------------------------------------------------------------------ DECAY MODE's look
# his rotted colours: bone-grey plastic, violet-black case and bruise-violet armour, steel gone dull, and everything
# that glowed red now glows with the lost files' light (teal, violet, white)
DECAY_COL = {'BEIGE': 0x2a2224, 'BEIGE2': 0x1c1618, 'BEIGE3': 0x100c0d, 'CASE': 0x0c0809, 'CASE2': 0x18100f,
             'ARMOR_R': 0x9a0c14, 'ARMOR_R2': 0x5a060a, 'SPIKE': 0xff2a2a, 'SPIKE2': 0x8a0a10, 'STEEL': 0x3a3032, 'STEEL2': 0x241c1e,
             'FAN': 0xff1a1a, 'FAN2': 0x1a0204, 'PCB': 0x200408, 'GOLD': 0x5a1a1a, 'STRIPE_R': 0xff2020, 'STRIPE_K': 0x0a0606,
             'CAPE1': 0x8a0a12, 'CAPE2': 0x4a0408, 'CAPE3': 0xb81420, 'CAPE4': 0x080506, 'HALO': 0xff6060, 'LED': 0xff3030, 'CABLE': 0x0a0606, 'PLUG': 0x2a2022, 'PAPER': 0x6a0a10, 'KEY': 0x2a2224, 'KEYCAP': 0x3a2a2c}
# (DECAY MODE is SOLID RED AND BLACK: charred black plastic and steel, blood-red armour, everything that glows glows red)
D_GLOW, D_GLOW2, D_WHITE, D_ROT = 0xff2020, 0xc00a14, 0xff8a8a, 0x080404
H.KINDS.update({'d_plastic': (0x2a2224, 0x1c1618, 0x100c0d, D_ROT, 0x6a0a10, 0x3a2a2c), 'd_case': (0x0c0809, 0x18100f, 0x0a0606, 0x080506, 0x1a0204),
                'd_armor': (0x9a0c14, 0x5a060a, 0x200408), 'd_steel': (0x3a3032, 0x241c1e, 0x5a1a1a, 0x2a2022),
                'd_glow': (0xff2a2a, 0x8a0a10, 0xff1a1a, 0xff2020, 0xff6060, 0xff3030, D_GLOW2, D_WHITE), 'd_cape': (0x8a0a12, 0x4a0408, 0xb81420)})
H.LOOK.update({'d_plastic': (0.3, 0, 1), 'd_case': (0.45, 0, 1), 'd_armor': (0.6, 0, 1), 'd_steel': (0.6, 0, 1), 'd_glow': (0, 1.35, 1), 'd_cape': (0.15, 0, 1)})
# his lights in DECAY MODE: a dim pale key, a hard red rim from behind, red from below
DECAY_LIGHTS = [((0.55, 0.65, -0.55), (0.95, 0.82, 0.82), 0.95), ((-0.6, -0.55, -0.25), (1.0, 0.08, 0.08), 1.4), ((0.1, 0.35, 0.92), (1.0, 0.1, 0.1), 0.6)]


# FULL SYSTEM WIPE's look (phase 3 - his cape burst into pixels in the cutscene): no cape, everything that glowed now
# glows a cold deleting white, black holes where chunks of him are already gone, data blocks breaking off him
WIPE_COL = {'FAN': 0xf4f4ff, 'LED': 0xfefeff, 'HALO': 0xfbfbff, 'FAN2': 0x101014}
W_WHITE, W_HOLE = 0xf6f6fa, 0x020203
H.KINDS.update({'wp_glow': (0xf4f4ff, 0xfefeff, 0xfbfbff, W_WHITE), 'wp_hole': (W_HOLE, 0x101014)})
H.LOOK.update({'wp_glow': (0, 1.3, 1), 'wp_hole': (0, 0, 1)})


class wipe_look:
    """`with wipe_look():` - FULL SYSTEM WIPE's colours inside it (put back after)."""
    def __enter__(self):
        self.old = {k: getattr(W, k) for k in WIPE_COL}
        for k, v in WIPE_COL.items(): setattr(W, k, v)
    def __exit__(self, *a):
        for k, v in self.old.items(): setattr(W, k, v)


def wipe_extras(stat):
    """FULL SYSTEM WIPE's extra pieces: black holes where chunks of his head and chest are already deleted, and white
    and black data blocks breaking off round him."""
    rr = random.Random(21); ho = Mesh(); fr = Mesh()
    for (x, z, w, h) in ((-40, 284, 8, 6), (30, 224, 10, 5), (-36, 232, 6, 9)): ho.box((x, -31.6, z), (w, 1.2, h), W_HOLE)
    for s_ in (-1, 1): ho.box((s_ * 42.6, -10 + rr.uniform(-8, 8), 270), (1.2, 10, 8), W_HOLE)
    for _ in range(26):
        x, z = rr.uniform(-80, 80), rr.uniform(110, 300)
        if abs(x) < 34 and 130 < z < 300: x += 52 * (1 if x >= 0 else -1)
        sz = rr.uniform(3, 7); fr.box((x, rr.uniform(-12, 18), z), (sz, sz, sz), W_WHITE if rr.random() < 0.6 else W_HOLE)
    stat.update({'holes': ho, 'frags': fr})


class decay_look:
    """`with decay_look():` - his model's colours and lights are DECAY MODE's inside it (put back after)."""
    def __enter__(self):
        self.old = {k: getattr(W, k) for k in DECAY_COL}; self.lights = list(H.LIGHTS)
        for k, v in DECAY_COL.items(): setattr(W, k, v)
        H.LIGHTS[:] = DECAY_LIGHTS
    def __exit__(self, *a):
        for k, v in self.old.items(): setattr(W, k, v)
        H.LIGHTS[:] = self.lights


def jag(m, p, d, n, ln, r, col, rr):
    """A jagged line of `n` kinks from p along d (a crack, a broken antenna): limbs of radius r."""
    p = Vector(p); d = Vector(d).normalized()
    for i in range(n):
        q = p + (d + Vector((rr.uniform(-0.5, 0.5), rr.uniform(-0.15, 0.15), rr.uniform(-0.5, 0.5)))).normalized() * ln / n
        m.limb(tuple(p), tuple(q), r, r, col, sides=4); p = q
    return p


def decay_extras(stat):
    """DECAY MODE's extra pieces: glowing cracks over his head's case, a crown of broken antennas with the lost files'
    light at their tips (head), glowing veins over the tower and shoulders, and four spirit tendrils curling up off his
    back with wisps at their ends (torso)."""
    rr = random.Random(9)
    hc = Mesh()
    for a, b in (((-34, -20, 292.6), (1, 0.3, 0)), ((10, -26, 292.6), (0.4, 1, 0)), ((-38, -31.6, 284), (0.35, 0, -1)), ((30, -31.6, 224), (0.2, 0, 1))):
        jag(hc, a, b, 6, 46, 0.9, D_GLOW, rr)
    for s in (-1, 1):
        jag(hc, (s * 42.6, -24, 286), (0, 0.4, -1), 7, 58, 0.9, D_GLOW2, rr)
        jag(hc, (s * 42.6, 2, 230), (0, 0.6, 1), 5, 34, 0.8, D_GLOW, rr)
    cr = Mesh()
    for i in range(7):
        x = -30 + i * 10; p = (x, -6 + rr.uniform(-4, 6), 292)
        tip = jag(cr, p, (x / 30 * 0.8, rr.uniform(-0.2, 0.3), 1), 4, rr.uniform(26, 54), 1.4 - 0.1 * abs(i - 3), W.STEEL2, rr)
        sphere(cr, tuple(tip), 2.6 if i % 2 else 3.6, D_WHITE if i % 3 == 0 else D_GLOW if i % 2 else D_GLOW2, n=5)
        if i in (1, 5):                                                                       # a snapped cable dangling off one
            q = tip
            for k in range(4): q2 = q + Vector((rr.uniform(-3, 3), 0, -7)); cr.limb(tuple(q), tuple(q2), 0.9, 0.9, W.CABLE, sides=4); q = q2
    vn = Mesh()
    for s in (-1, 1):
        jag(vn, (s * 31.4, -8, 210), (0, 0.3, -1), 7, 70, 0.9, D_GLOW, rr)
        jag(vn, (s * 45 + s * 6, -11.6, 218), (s * 0.3, 0, -1), 4, 26, 0.8, D_GLOW2, rr)
        jag(vn, (s * 20, -14.8, 130), (s * 0.6, 0, -1), 3, 14, 0.7, D_GLOW, rr)
    td = Mesh()
    for s in (-1, 1):
        for j, (up, out) in enumerate(((1.0, 0.55), (0.65, 0.95))):
            p = Vector((s * 26, 26, 214 - j * 14)); d = Vector((s * out, 0.5, up)).normalized(); r = 4.2
            for k in range(9):
                q = p + d * (11 - k * 0.5)
                td.limb(tuple(p), tuple(q), r, r * 0.86, W.CAPE1 if k < 6 else D_GLOW2, sides=6); p = q; r *= 0.86
                d = (d + Vector((s * 0.08 * (1 if k < 5 else -1.6), 0.02, -0.18 if k > 3 else 0.05))).normalized()
            sphere(td, tuple(p), 4.5, D_GLOW, n=5); sphere(td, tuple(p + d * 4), 2.2, D_WHITE, n=4)
    stat.update({'hcrack': hc, 'crown': cr, 'veins': vn, 'tendril': td})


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


def cape_mesh(ph, decay=False):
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
            if decay and rr.random() < 0.2 + r * 0.006: continue                                      # (DECAY: torn full of holes)
            x = -half + ci * g
            wave = math.sin(ci * 0.45 + r * 0.16 - ph) * (2 + r * 0.22)
            y = 24 + r * 0.55 + wave + 3 * math.sin(ci * 0.3)
            m.box((x + math.sin(r * 0.2 - ph) * r * 0.12, y, z), (g, g * 0.8, g), D_GLOW2 if decay and (ci * 13 + r * 7) % 29 == 0 else cols[key])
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
def body_frames(ribs, decay=False, anims=ANIMS, wipe=False):
    """Renders every animation in `anims` of his body (ribs or the open chest; `decay` = DECAY MODE's look - call it inside
    decay_look()). Returns ({anim: [rgba...]}, {anim: [frame data]}, origin)."""
    sc, cam, mats = scene_base()
    root = Matrix.Rotation(math.radians(YAW), 4, 'Z')
    center = root @ Vector((0, 0, 185))
    ortho(cam, center, BH / PX, pitch=-4, w=BW, h=BH)
    origin = to_px(cam, root @ HIP, BW, BH)
    stat = {}
    W.body(stat, ribs=ribs); W.head(stat)
    if decay: decay_extras(stat)
    if wipe: wipe_extras(stat)
    frames, data = {}, {}
    for anim, n in anims.items():
        frames[anim] = []; data[anim] = []
        for f in range(n):
            sc, cam, mats = scene_base(); ortho(cam, center, BH / PX, pitch=-4, w=BW, h=BH)   # (a fresh scene every frame: re-made objects rendered wrong - too bright - in a reused one)
            P = pose(anim, f, decay)
            rootM = Matrix.Translation((0, 0, P['bob'])) @ root
            waist = rootM @ piv(WAIST, Matrix.Rotation(math.radians(P['lean']), 4, 'X'))
            headM = waist @ piv(NECK, Matrix.Rotation(math.radians(P['pitch']), 4, 'X') @ Matrix.Rotation(math.radians(P['roll']), 4, 'Y'))
            objs = []
            for nm, m in stat.items():
                if not m.f: continue
                ob = H.to_object(nm + '_%d' % f, m, mats, face_box=(-38, 38, 231, 289) if nm == 'screen' else None)
                ob.matrix_world = rootM if nm == 'legs' else headM if nm in ('head', 'spike', 'screen', 'hair', 'halo', 'hcrack', 'crown', 'holes') else waist
                if nm == 'halo': ob.matrix_world = headM @ piv(Vector((0, 14, 322)), Matrix.Rotation(P['ph'] * 0.5, 4, 'Z'))
                objs.append(ob)
            if not wipe: ob = H.to_object('cape_%d' % f, cape_mesh(P['ph'], decay), mats); ob.matrix_world = waist; objs.append(ob)   # (FULL SYSTEM WIPE: no cape)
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
            print('body', 'decay' if decay else 'wipe' if wipe else 'ribs' if ribs else 'open', anim, f, flush=True)
    return frames, data, origin


# ------------------------------------------------------------------ THE THINKER (his win screen: he sits and thinks)
# frames of his sitting loop; his arms (elbow, wrist) by side in the torso's rest frame: one up under his screen (the
# thinker's fist - the game puts a hand there), the other draped over his knee
SIT_N = 24
# the throne's render frame (px): taller than the fight's, for the backrest
TW, TH = 360, 470
SIT_ARMS = {-1: ((-46, -44, 158), (-14, -50, 212)), 1: ((66, -24, 158), (52, -60, 126))}


def sit_legs(m):
    """His legs SITTING (on his throne - rendered as its own layer, `throne_frame`): disc-drive thighs pointing at you,
    rack-rail shins hanging, printer feet on the floor."""
    B = lambda c, n: W.BEIGE3 if abs(n[0]) > 0.6 else W.BEIGE2 if n[2] < -0.5 else W.BEIGE
    for s in (-1, 1):
        lx = s * 21
        for i in range(3): m.box((lx, -4 - i * 15, 110), (26, 13, 24), B); m.box((lx + 8, -4 - i * 15, 122.6), (1.6, 8, 1), W.CASE)   # thighs
        sphere(m, (lx, -50, 106), 7, W.STEEL2, n=5)                                                                       # knee
        for k in (-1, 1): m.limb((lx + k * 7, -52, 100), (lx + k * 8, -56, 50), 2.6, 2.6, W.STEEL, sides=4)              # rails
        m.limb((lx, -53, 98), (lx, -56, 54), 3.4, 3.0, W.STEEL2, sides=6)
        m.hull([(x, y, z) for x in (lx - 19, lx + 19) for y in (-80, -42) for z in (24, 46)], B)                           # printer feet
        m.box((lx, -80.6, 34), (28, 1.4, 3), W.CASE)


# THE THRONE's monitors: (x, z) of each CRT on the backrest and the armrests (model units), their size, and how far
# back the backrest stands
THRONE_TV = [(-50, 236), (50, 236), (-50, 290), (50, 290), (-50, 344), (50, 344), (0, 398), (-76, 166), (76, 166)]
TV_SIZE, BACK_Y = (50, 30, 40), 74


def tv_front(x, z, arm=False):
    """The four corners (TL TR BR BL) of a throne monitor's glass, in the model."""
    y = (-34 if arm else BACK_Y) - TV_SIZE[1] / 2 - 0.6; w, h = TV_SIZE[0] * 0.78 / 2, TV_SIZE[2] * 0.7 / 2
    return [(x - w, y, z + h), (x + w, y, z + h), (x + w, y, z - h), (x - w, y, z - h)]


def tv_glass(m, x, z, arm, col):
    """A throne monitor's glowing glass: a thin slab just in front of its case."""
    c = tv_front(x, z, arm); m.box((x, c[0][1] + 0.2, z), (c[1][0] - c[0][0], 1.0, c[0][2] - c[3][2]), col)


def throne(m):
    """HIS THRONE, built out of the internet's junk: a circuit-board dais, a seat of server racks, server-tower armrests
    with a CRT on each, a tall backrest of stacked CRTs between two black pillars, a router crowned with antennas and
    spikes on top, and hazard cables hanging off it all. The screens glow; the game draws what's on them."""
    B = lambda c, n: W.BEIGE3 if abs(n[0]) > 0.6 else W.BEIGE2 if n[2] < -0.5 else W.BEIGE
    m.box((0, 10, 10), (230, 150, 20), lambda c, n: W.GOLD if n[2] < 0.5 else W.PCB)                    # the dais
    for k in range(6): m.box((-100 + k * 40, -65.6, 10), (20, 1.2, 3), W.GOLD)
    m.box((0, 10, 74), (124, 84, 108), lambda c, n: W.CASE2 if n[2] > 0.5 else W.CASE)                 # the seat: racks
    for r in range(4):
        m.box((0, -32.6, 112 - r * 22), (104, 1.2, 4), W.STEEL2)
        for k in range(7): m.box((-42 + k * 14, -33.2, 106 - r * 22), (3, 1, 2.4), W.LED if (k + r) % 3 else W.ORB_LINE)
    for s_ in (-1, 1):                                                                                     # armrests
        m.box((s_ * 76, -4, 92), (34, 66, 140), lambda c, n: W.CASE2 if n[2] > 0.5 else W.CASE)
        m.box((s_ * 76, -37.6, 120), (20, 1.2, 20), W.FAN)
        m.box((s_ * 76, -34, 166), TV_SIZE, B)                                                          # a CRT on each
        tv_glass(m, s_ * 76, 166, True, W.ORB_LINE)
    for s_ in (-1, 1):                                                                                     # the backrest's pillars
        m.box((s_ * 92, BACK_Y, 260), (22, 26, 330), lambda c, n: W.CASE2 if abs(n[0]) > 0.5 else W.CASE)
        for z in range(130, 420, 26): m.box((s_ * 92, BACK_Y - 13.6, z), (12, 1, 3), W.LED)
        m.limb((s_ * 92, BACK_Y, 425), (s_ * 110, BACK_Y - 6, 476), 7, 0.5, W.SPIKE, sides=5)              # spikes
    for (x, z) in THRONE_TV[:7]:                                                                          # the wall of CRTs
        m.box((x, BACK_Y, z), TV_SIZE, B); tv_glass(m, x, z, False, W.FAN if (x + z) % 3 else W.ORB_LINE)
    m.box((0, BACK_Y, 430), (90, 30, 14), W.CASE)                                                          # the router crown
    for k in (-2, -1, 0, 1, 2):
        m.limb((k * 18, BACK_Y, 436), (k * 30, BACK_Y - 4, 500 - abs(k) * 14), 1.6, 1.2, W.STEEL, sides=4)
        sphere(m, (k * 30, BACK_Y - 4, 500 - abs(k) * 14), 3, W.LED, n=4)
    for x in (-36, -12, 12, 36): m.box((x, BACK_Y - 15.6, 430), (5, 1, 3), W.LED)
    for i, (x0, x1) in enumerate(((-100, -112), (100, 116), (-60, -70), (60, 74))):                       # hanging hazard cables
        z0 = 400 - i * 40
        for k in range(8):
            t0, t1 = k / 8, (k + 1) / 8
            p0 = (x0 + (x1 - x0) * t0, BACK_Y - 18, z0 - t0 * (z0 - 24)); p1 = (x0 + (x1 - x0) * t1, BACK_Y - 18, z0 - t1 * (z0 - 24))
            m.limb(p0, p1, 3, 3, W.STRIPE_R if k % 2 else W.STRIPE_K, sides=5)


def throne_frame():
    """Renders HIS THRONE alone, once, through the same camera as the sitting loop (the game draws it behind him, the
    screen content on its monitors, then him on top). Returns (rgba, origin)."""
    root = Matrix.Rotation(math.radians(YAW), 4, 'Z'); center = root @ Vector((0, 0, 225))
    sc, cam, mats = scene_base(); ortho(cam, center, TH / PX, pitch=-4, w=TW, h=TH)
    m = Mesh(); throne(m); ob = H.to_object('throne', m, mats); ob.matrix_world = root; H.light_up(ob, cam, snap=False)
    return render(os.path.join(TMP, 'throne.png')), to_px(cam, root @ HIP, TW, TH)


def sit_frames():
    """Renders THE THINKER loop: sitting on the tower, leaning in, fist under his screen, head tilting as he thinks.
    Returns (frames, frame data) like body_frames."""
    root = Matrix.Rotation(math.radians(YAW), 4, 'Z'); center = root @ Vector((0, 0, 225))
    frames, data = [], []
    for f in range(SIT_N):
        sc, cam, mats = scene_base(); ortho(cam, center, TH / PX, pitch=-4, w=TW, h=TH)
        origin = to_px(cam, root @ HIP, TW, TH)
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
        def rel(p): x, y = to_px(cam, p, TW, TH); return [round(x - origin[0], 1), round(y - origin[1], 1)]
        scr = [rel(headM @ Vector(p)) for p in ((-38, -33, 289), (38, -33, 289), (38, -33, 231), (-38, -33, 231))]
        data.append({'screen': scr, 'wl': rel(wr[-1][0]), 'wr': rel(wr[1][0]), 'dl': rel(wr[-1][0] + wr[-1][1] * 10), 'dr': rel(wr[1][0] + wr[1][1] * 10),
                     'head': rel(headM @ Vector((0, 0, 262))),
                     'tv': [[rel(rootM @ Vector(p)) for p in tv_front(x, z, k >= 7)] for k, (x, z) in enumerate(THRONE_TV)]})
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


# ------------------------------------------------------------------ DECAY MODE: the lost files and the rotted void
SPIRIT = 48   # a lost file's frame (px); 4 kinds (rows) x 4 frames (columns)
SPIRIT_COL = [((255, 70, 70), (90, 0, 8)), ((230, 30, 40), (60, 0, 6)), ((255, 130, 120), (120, 10, 16)), ((190, 20, 30), (40, 0, 4))]   # (red and black)


def spirits():
    """THE LOST FILES (DECAY MODE's spirits): every file anyone ever deleted, come back wrong - a ghost with a melting
    face (4 kinds: the weeper, the screamer, the grinner, the one with too many eyes), its face swirling a different way
    each frame, a red / cyan fringe. -> spirits.png (4 rows of kinds, 4 frames each)."""
    N = SPIRIT; sheet = np.zeros((N * 4, N * 4, 4), np.uint8)
    yy, xx = np.mgrid[0:N, 0:N].astype(float)
    for kind in range(4):
        core, edge = (np.array(c, float) for c in SPIRIT_COL[kind])
        for fr in range(4):
            ph = fr * math.pi / 2 + kind
            img = np.zeros((N, N, 4), float)
            cx = 24 + 4 * np.sin(yy * 0.25 + ph) * np.clip((yy - 18) / 28, 0, 1)            # the tail waves
            hw = np.where(yy < 18, 0, 13 * np.clip(1 - (yy - 18) / 29, 0, 1) ** 0.8)
            head = ((xx - 24) / 12.5) ** 2 + ((yy - 18) / 13) ** 2
            inside = (head < 1) | ((np.abs(xx - cx) < hw) & (yy >= 18))
            d = np.where(yy < 18, np.sqrt(head), np.minimum(np.sqrt(head), np.abs(xx - cx) / np.maximum(hw, 0.1)))
            k = np.clip(1 - d, 0, 1) ** 0.7
            col = edge + (core - edge) * k[..., None]
            a = np.where(inside, 140 + 115 * k, 0) * np.where(yy > 30, np.clip(1 - (yy - 30) / 18, 0, 1), 1)
            img[..., :3] = col; img[..., 3] = a
            im = Image.fromarray(img.astype(np.uint8)); dr = ImageDraw.Draw(im)
            DK = (6, 3, 12, 255); PIN = (255, 255, 255, 255)
            if kind == 0:                                                                       # the weeper
                for (ex, ey, r) in ((19, 16, 3.6), (29, 17, 3)): dr.ellipse((ex - r, ey - r, ex + r, ey + r), fill=DK); dr.point((ex, ey), fill=PIN); dr.line((ex, ey + r, ex - 1, ey + r + 8), fill=DK, width=1)
                dr.ellipse((22, 23, 26, 30), fill=DK)
            elif kind == 1:                                                                     # the screamer
                dr.ellipse((16, 10, 21, 21), fill=DK); dr.ellipse((27, 11, 32, 20), fill=DK); dr.point((18, 15), fill=PIN)
                dr.ellipse((20, 22, 28, 38), fill=DK)
            elif kind == 2:                                                                     # the grinner
                dr.arc((15, 12, 23, 20), 200, 340, fill=DK, width=2); dr.arc((25, 12, 33, 20), 200, 340, fill=DK, width=2)
                dr.chord((13, 16, 35, 30), 10, 170, fill=DK)
                for tx in range(16, 33, 3): dr.rectangle((tx, 23, tx + 1, 24), fill=(240, 240, 230, 255))
            else:                                                                               # too many eyes
                rr = random.Random(7)
                for _ in range(8):
                    ex, ey = rr.randint(15, 33), rr.randint(9, 27); r = rr.choice((1, 1, 2))
                    dr.ellipse((ex - r, ey - r, ex + r, ey + r), fill=DK); dr.point((ex, ey), fill=(255, 80, 120, 255))
            arr = np.array(im).astype(float)
            # the melt: the face swirls round its middle, a different way each frame
            r = np.hypot(xx - 24, yy - 20); th = np.arctan2(yy - 20, xx - 24) + 0.45 * math.sin(ph) * np.clip(1 - r / 22, 0, 1)
            sx = np.clip(np.round(24 + r * np.cos(th)), 0, N - 1).astype(int); sy = np.clip(np.round(20 + r * np.sin(th) * (1 + 0.08 * math.cos(ph))), 0, N - 1).astype(int)
            arr = arr[sy, sx]
            out = arr.copy()                                                                    # the red / cyan fringe
            for dx, tint in ((-1, (255, 0, 30)), (1, (30, 0, 0))):
                sh = np.roll(arr[..., 3], dx, axis=1); m = (sh > 0) & (arr[..., 3] == 0)
                out[m, :3] = tint; out[m, 3] = 110
            sheet[kind * N:(kind + 1) * N, fr * N:(fr + 1) * N] = out.astype(np.uint8)
    Image.fromarray(sheet).save(os.path.join(OUT, 'spirits.png'))
    return {'size': N, 'kinds': 4, 'n': 4}


def bg_decay():
    """THE ROTTED VOID (DECAY MODE's background): SECTOR ZERO's void gone to rot - its reds mapped to bruise violet,
    sick teal and bone, mould blooming over it, a giant dead loading ring hanging broken in the middle, lost files
    faintly watching from the dark, the picture torn. -> bg_decay.png (same size as bg.png)."""
    src = np.array(Image.open(os.path.join(OUT, 'bg.png')).convert('RGB')).astype(float)
    h, w = src.shape[:2]; rr = random.Random(13)
    v = src.max(axis=2) / 255.0
    stops = [(0, (2, 0, 0)), (0.22, (24, 2, 4)), (0.45, (70, 4, 8)), (0.7, (150, 10, 16)), (1, (255, 70, 60))]   # (red and black)
    out = np.zeros_like(src)
    for (a, ca), (b, cb) in zip(stops, stops[1:]):
        m = (v >= a) & (v <= b); k = ((v - a) / (b - a))[..., None]; out[m] = (np.array(ca) + (np.array(cb) - np.array(ca)) * k)[m]
    im = Image.fromarray(out.astype(np.uint8)).convert('RGBA'); d = ImageDraw.Draw(im, 'RGBA')
    cx, cy, R = w // 2, int(h * 0.36), 74                                                  # the dead loading ring
    for i in range(14):
        if i in (3, 8, 9): continue
        a0 = i / 14 * 360; col = (200, 10, 20, 110) if i % 2 else (255, 50, 50, 80)
        d.arc((cx - R, cy - R, cx + R, cy + R), a0 + 3, a0 + 22, fill=col, width=7)
    for i in range(5): a = rr.uniform(0, 6.28); d.line((cx + math.cos(a) * (R - 6), cy + math.sin(a) * (R - 6), cx + math.cos(a) * (R + 14), cy + math.sin(a) * (R + 14)), fill=(255, 120, 110, 90), width=1)
    for _ in range(30):                                                                     # mould creeping up from below
        x, y = rr.randint(0, w), int(h * rr.uniform(0.62, 1.0))
        for k in range(rr.randint(8, 16)):
            ox, oy = rr.randint(-12, 12), rr.randint(-5, 5)
            d.point((x + ox, y + oy), fill=(90 + rr.randint(0, 60), 4, 8, 120))
            if k % 3 == 0: d.rectangle((x + ox, y + oy, x + ox + 1, y + oy + 1), fill=(50, 0, 4, 90))
    for _ in range(26):                                                                     # drips of rot down the dark
        x = rr.randint(0, w); y = rr.randint(0, h // 2); ln = rr.randint(10, 50)
        d.line((x, y, x, y + ln), fill=(110, 4, 10, 90), width=1)
    sp = Image.open(os.path.join(OUT, 'spirits.png')).convert('RGBA')                      # lost files watching, faintly
    for _ in range(9):
        k, f = rr.randint(0, 3), rr.randint(0, 3); g = sp.crop((f * SPIRIT, k * SPIRIT, (f + 1) * SPIRIT, (k + 1) * SPIRIT))
        a = np.array(g); a[..., 3] = (a[..., 3] * 0.22).astype(np.uint8); g = Image.fromarray(a)
        im.alpha_composite(g, (rr.randint(0, w - SPIRIT), rr.randint(0, int(h * 0.6))))
    arr = np.array(im)
    for _ in range(7):                                                                      # the picture torn
        y = rr.randint(0, h - 6); hh = rr.randint(2, 5); arr[y:y + hh] = np.roll(arr[y:y + hh], rr.randint(-14, 14), axis=1)
    arr[..., 3] = 255
    save_pal(H.ps1_post(arr), os.path.join(OUT, 'bg_decay.png'))
    return {'w': w, 'h': h}


# ------------------------------------------------------------------ DECAY MODE: his loose eye and the malware dragons
def eye_dragons():
    """THE DRAGON NEST's pictures (no Blender): his loose BLEEDING EYE (eye.png, 28x36: a red eye, a black slit, blood
    running off it) that bounces round his emptied screen, and the MALWARE DRAGONS it summons - long Eastern serpent
    dragons in red and black pixels, every frame 48x32 facing right (dragon.png): 0 head (jaw shut), 1 head (jaw open),
    2 a body segment (scales, a dorsal spike), 3 the tail (a flame tuft). The game strings the segments behind the head."""
    R0, R1, R2, R3, K, K2 = (255, 50, 40, 255), (200, 10, 20, 255), (120, 0, 10, 255), (255, 150, 130, 255), (8, 0, 2, 255), (36, 2, 6, 255)
    im = Image.new('RGBA', (28, 36), (0, 0, 0, 0)); d = ImageDraw.Draw(im)
    d.ellipse((1, 1, 26, 22), fill=K); d.ellipse((3, 3, 24, 20), fill=(255, 110, 100, 255))
    for a in range(8):
        q = a * 0.8; d.line((14 + math.cos(q) * 10, 12 + math.sin(q) * 8, 14 + math.cos(q + 0.3) * 6, 12 + math.sin(q + 0.3) * 5), fill=R1)
    d.ellipse((8, 6, 20, 18), fill=R1); d.ellipse((10, 8, 18, 16), fill=R2); d.rectangle((13, 6, 15, 18), fill=K); d.point((11, 9), fill=R3)
    for x, ln in ((9, 12), (16, 9), (19, 13)): d.line((x, 19, x, 19 + ln), fill=R1, width=2); d.ellipse((x - 2, 18 + ln, x + 1, 21 + ln), fill=R0)
    im.save(os.path.join(OUT, 'eye.png'))
    sheet = Image.new('RGBA', (48 * 4, 32), (0, 0, 0, 0))
    for fr in range(4):
        f = Image.new('RGBA', (48, 32), (0, 0, 0, 0)); d = ImageDraw.Draw(f); rr = random.Random(fr + 3)
        if fr < 2:
            op = 5 if fr else 0
            for k, (bx, by) in enumerate(((10, 6), (6, 12), (12, 2))): d.polygon([(bx, by + 6), (bx + 8, by + 4), (bx - 6, by - 2 + k * 2)], fill=K2 if k % 2 else R1)   # the mane
            d.polygon([(12, 8), (34, 8), (46, 13), (46, 16), (34, 17), (12, 19)], fill=K)            # head and upper jaw
            d.polygon([(14, 10), (33, 10), (43, 14), (33, 15), (14, 16)], fill=K2)
            d.polygon([(16, 18), (34, 18 + op // 2), (42, 19 + op), (34, 22 + op), (16, 22)], fill=K)   # lower jaw
            if op:
                d.polygon([(30, 17), (45, 16), (42, 19 + op), (30, 20)], fill=(60, 0, 6, 255))
                for x in range(31, 44, 3): d.polygon([(x, 16), (x + 2, 16), (x + 1, 19)], fill=R3); d.polygon([(x, 19 + op), (x + 2, 19 + op), (x + 1, 16 + op)], fill=R3)
            d.line((14, 8, 2, 1), fill=R1, width=2); d.line((18, 8, 8, 0), fill=R0, width=1)         # horns swept back
            d.rectangle((25, 11, 29, 12), fill=R0); d.point((29, 11), fill=R3)                       # the eye, a slit
            d.line([(43, 16), (34, 24), (22, 28), (8, 30)], fill=R1); d.line([(41, 13), (36, 6), (28, 3), (18, 4)], fill=R2)   # whiskers
            d.line((12, 8, 34, 8), fill=R1); d.line((12, 19, 16, 22), fill=R2)
        elif fr == 2:
            d.ellipse((14, 7, 34, 25), fill=K); d.ellipse((16, 9, 32, 23), fill=K2)
            for y in (11, 15, 19):
                for x in (18, 23, 28): d.line([(x, y), (x + 2, y + 2), (x + 4, y)], fill=R1)
            d.polygon([(20, 8), (24, 0), (28, 8)], fill=R1); d.line((24, 1, 24, 7), fill=R0)            # the dorsal spike
            d.line((16, 22, 32, 22), fill=R2)
        else:
            d.polygon([(26, 10), (40, 14), (40, 18), (26, 22)], fill=K); d.line((26, 16, 40, 16), fill=R1)
            for k in range(4): d.polygon([(10 + k * 3, 16 + (k - 1.5) * 5), (27, 13), (27, 19)], fill=[R0, R1, R2, R1][k])   # the flame tuft
        for _ in range(6):                                                                          # (malware: glitched pixels)
            x, y = rr.randint(10, 44), rr.randint(4, 28)
            if f.getpixel((x, y))[3]: d.rectangle((x, y, x + rr.randint(1, 3), y), fill=rr.choice((R0, K, R3)))
        sheet.paste(f, (fr * 48, 0))
    sheet.save(os.path.join(OUT, 'dragon.png'))
    return {'eye': [28, 36], 'frame': [48, 32]}


# ------------------------------------------------------------------ the void changing with his forms
def bg_format():
    """FORMAT C:'s void (phase 2): SECTOR ZERO's void darker and on alert - red hazard stripes across the top and
    bottom, white-hot cracks, and FORMATTING... pop-ups with progress bars all over the towers. -> bg_format.png"""
    src = np.array(Image.open(os.path.join(OUT, 'bg.png')).convert('RGB')).astype(float) * 0.7
    h, w = src.shape[:2]; rr = random.Random(31)
    im = Image.fromarray(src.astype(np.uint8)).convert('RGBA'); d = ImageDraw.Draw(im, 'RGBA')
    for y0 in (0, h - 14):                                                                      # hazard stripes
        for x in range(-20, w + 20, 16): d.polygon([(x, y0), (x + 8, y0), (x + 22, y0 + 14), (x + 14, y0 + 14)], fill=(200, 10, 20, 200))
        d.line((0, y0 + (14 if y0 == 0 else 0), w, y0 + (14 if y0 == 0 else 0)), fill=(255, 60, 60, 220))
    for _ in range(10):                                                                         # white-hot cracks
        x, y, a = rr.randint(0, w), rr.randint(20, h - 20), rr.uniform(0, 6.28); pts = [(x, y)]
        for _k in range(6): a += rr.uniform(-0.5, 0.5); x += 9 * math.cos(a); y += 9 * math.sin(a); pts.append((x, y))
        d.line(pts, fill=(255, 200, 180, 170), width=1)
    for _ in range(8):                                                                          # FORMATTING... pop-ups (dim: behind the fight)
        x, y = rr.randint(0, w - 70), rr.randint(18, h - 50); pw, ph = rr.randint(56, 80), rr.randint(26, 34)
        d.rectangle((x - 1, y - 1, x + pw + 1, y + ph + 1), fill=(10, 4, 6, 140)); d.rectangle((x, y, x + pw, y + ph), fill=(110, 100, 100, 120))
        d.rectangle((x + 2, y + 2, x + pw - 2, y + 7), fill=(214, 22, 30, 230))
        d.rectangle((x + 6, y + ph - 10, x + pw - 6, y + ph - 5), fill=(20, 20, 24, 230)); d.rectangle((x + 7, y + ph - 9, x + 7 + int((pw - 14) * rr.random()), y + ph - 6), fill=(214, 22, 30, 255))
        for k in range(2): d.rectangle((x + 8, y + 11 + k * 5, x + pw - 12 - k * 14, y + 12 + k * 5), fill=(30, 30, 34, 200))
    arr = np.array(im); arr[..., 3] = 255
    save_pal(H.ps1_post(arr), os.path.join(OUT, 'bg_format.png'))
    return {'w': w, 'h': h}


def bg_wipe():
    """FULL SYSTEM WIPE's void (phase 3 - faded in as the wipe counts up): the world being deleted - SECTOR ZERO
    reduced to thin white wireframe edges on black, a grid underneath, and whole rectangles already gone to pure
    black. -> bg_wipe.png"""
    src = np.array(Image.open(os.path.join(OUT, 'bg.png')).convert('RGB')).astype(float)
    h, w = src.shape[:2]; rr = random.Random(41)
    L = src.max(axis=2); gy, gx = np.gradient(L); e = np.hypot(gx, gy)
    out = np.zeros((h, w, 3)); k = np.clip((e - 12) / 40, 0, 1)
    out[..., 0] = 236 * k; out[..., 1] = 236 * k; out[..., 2] = 244 * k
    for x in range(0, w, 24): out[:, x] = np.maximum(out[:, x], 34)                            # the grid
    for y in range(0, h, 24): out[y, :] = np.maximum(out[y, :], 34)
    for _ in range(16):                                                                         # already deleted
        x, y, ww, hh = rr.randint(0, w - 20), rr.randint(0, h - 20), rr.randint(20, 90), rr.randint(10, 50); out[y:y + hh, x:x + ww] = 0
    im = Image.fromarray(out.astype(np.uint8)).convert('RGBA'); d = ImageDraw.Draw(im, 'RGBA')
    for _ in range(40): x, y = rr.randint(0, w), rr.randint(0, h); d.rectangle((x, y, x + rr.randint(2, 8), y + rr.randint(2, 8)), fill=(255, 255, 255, 200) if rr.random() < 0.7 else (200, 10, 20, 200))
    arr = np.array(im); arr[..., 3] = 255
    save_pal(H.ps1_post(arr), os.path.join(OUT, 'bg_wipe.png'))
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
    def put_body(key, fr, fd, origin, anims):
        order = [(an, i) for an in anims for i in range(anims[an])]
        P = pack([fr[an][i] for an, i in order], 'body_%s.png' % key)
        data['body_' + key] = {**P, 'origin': [round(origin[0], 1), round(origin[1], 1)], 'anims': {an: [order.index((an, i)) for i in range(anims[an])] for an in anims},
                               'frames': [fd[an][i] for an, i in order]}
    if want('topple'):
        with wipe_look(): put_body('topple', *body_frames(False, anims=TOPPLE, wipe=True), TOPPLE)   # (he topples in his WIPE look)
    if want('wipe'):
        with wipe_look(): put_body('wipe', *body_frames(False, wipe=True), ANIMS)
    if want('bgforms'): data['bg_format'] = bg_format(); data['bg_wipe'] = bg_wipe()
    if want('decay'):
        with decay_look(): put_body('decay', *body_frames(False, decay=True), ANIMS)
    if want('spirits'): data['spirits'] = spirits()
    if want('dragons'): data['dragons'] = eye_dragons()
    if want('bgdecay'): data['bg_decay'] = bg_decay()
    if want('sit'):
        fr, fd, origin = sit_frames()
        P = pack(fr, 'body_sit.png')
        data['body_sit'] = {**P, 'origin': [round(origin[0], 1), round(origin[1], 1)], 'anims': {'think': list(range(SIT_N))}, 'frames': fd}
        img, o2 = throne_frame(); T = pack([img], 'throne.png')
        data['throne'] = {**T, 'origin': [round(o2[0], 1), round(o2[1], 1)]}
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

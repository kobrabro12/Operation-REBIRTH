"""WIPERWARE - the final boss - as a low-poly 3D model in Blender, rendered with HANZ / $@L's PS1 kit
(tools/sprites/hanz_3d.py: convex-hull pieces, light baked into the vertices, 15-bit colour + ordered dither), then
framed in his red error-screen look (thorny red cracks, pop-up windows, CRT scanlines).

Him (our own design): a chunky beige all-in-one computer for a head - two red spikes bolted on, a big red screen with
a grinning skull and crossbones, a floppy-slot mouth, cables for hair, a loading-wheel halo - a RAM-stick neck,
speaker shoulders, a PC-tower torso with its side off (red fans glowing like a ribcage), a hazard-striped cable across
his chest, armoured robot arms with big jointed claw hands (the left grips a keyboard cleaver, the right is raised with
the WEB ORB floating over its palm and the mouse flail wound round its wrist), a motherboard hip plate, disc-drive
thighs on rack-rail shins, old printers for feet, and a long PIXEL CAPE of red voxels whose hem breaks apart.

Run:  python3 wiperware_3d.py OUT_DIR   ->  OUT_DIR/raw.png (the render), wiperware_render.png (framed, 3x)
"""
import os, sys, math, random
import numpy as np
from PIL import Image, ImageDraw, ImageFont

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import hanz_3d as H
from hanz_3d import Mesh, T
import bpy
from mathutils import Matrix, Vector

OUT = sys.argv[1] if len(sys.argv) > 1 and __name__ == '__main__' else '/tmp/wiperware_out'
os.makedirs(OUT, exist_ok=True)
RES = (360, 480)

# ------------------------------------------------------------------ colours
BEIGE, BEIGE2, BEIGE3 = 0xd9ccaa, 0xbfb08c, 0x9c8e6c        # yellowed old-computer plastic
CASE, CASE2 = 0x1d1c22, 0x2c2b33                          # the tower and armour: near-black
ARMOR_R, ARMOR_R2 = 0x8e0e16, 0x5e080e                    # red armour plates
SPIKE = 0xa5121b; SPIKE2 = 0x6e0a10
STEEL, STEEL2 = 0x8a8a96, 0x5a5a66                        # joints, rails, pistons
SCREEN = 0xfefefd                                         # (the skull texture carries the colour)
FAN = 0x8a1016; FAN2 = 0x300608                           # glowing fans / their dark blades
PCB, GOLD = 0x1e5a34, 0xd0a03c                            # circuit boards and their contacts
STRIPE_R, STRIPE_K = 0xe01a22, 0x121214                   # the hazard cable
CAPE1, CAPE2, CAPE3, CAPE4 = 0x9e1018, 0x7a0a10, 0x4a060a, 0x141416
KEY, KEYCAP = 0xcfc3a2, 0xe8dec4                          # the keyboard
PAPER = 0xf2efe6
ORB, ORB_NODE, ORB_LINE = 0x5a1020, 0xff4a50, 0xff8a8a    # the web orb: dark glass, glowing nodes and links
HALO = 0xfff0f0
LED = 0xff3a3a
CABLE = 0x18181c; PLUG = 0x9a9aa4
FLESH, FLESH2, ARTERY, VEIN, FAT, BLOOD = 0xb4202c, 0xd8404c, 0xe06070, 0x4a3c74, 0xd8b878, 0x5a0008

H.KINDS.update({
    'w_plastic': (BEIGE, BEIGE2, BEIGE3, KEY, KEYCAP, PAPER),
    'w_case': (CASE, CASE2, CABLE, CAPE4),
    'w_armor': (ARMOR_R, ARMOR_R2, SPIKE, SPIKE2),
    'w_steel': (STEEL, STEEL2, PLUG, GOLD),
    'w_screen': (SCREEN,),
    'w_glow': (FAN, ORB_NODE, ORB_LINE, HALO, LED, STRIPE_R),
    'w_dark': (FAN2, PCB, STRIPE_K),
    'w_cape': (CAPE1, CAPE2, CAPE3),
    'w_orb': (ORB,),
    'w_flesh': (FLESH, FLESH2, ARTERY, VEIN, FAT, BLOOD),
})
H.LOOK.update({'w_plastic': (0.18, 0, 1), 'w_case': (0.35, 0, 1), 'w_armor': (0.55, 0, 1), 'w_steel': (0.8, 0, 1),
               'w_screen': (0, 1.05, 1), 'w_glow': (0, 1.25, 1), 'w_cape': (0.1, 0, 1), 'w_orb': (0.9, 0.2, 0.5), 'w_flesh': (0.85, 0, 1)})
H.SMOOTH.update({'joint': 80, 'orb': 80, 'mouse': 80, 'halo': 80})
H.LIGHTS[:] = [((0.55, 0.65, -0.55), (1.0, 0.93, 0.86), 1.0),       # cold-white key, high on the left in front
               ((-0.6, -0.55, -0.25), (1.0, 0.12, 0.14), 1.25),     # hard red rim from behind on the right
               ((0.1, 0.35, 0.92), (0.9, 0.1, 0.12), 0.45)]          # red glow from below (his fans, the floor)
H.AMBIENT = (0.2, 0.17, 0.19)
H.FOG = (3000.0, 6000.0, (0.4, 0.4, 0.42), 0.0)


def sphere(m, c, r, col, n=6):
    """A low-poly ball (a hull of a latitude/longitude grid)."""
    pts = [(c[0], c[1], c[2] + r), (c[0], c[1], c[2] - r)]
    for i in range(1, n):
        a = math.pi * i / n
        for j in range(n + 2):
            b = 2 * math.pi * j / (n + 2)
            pts.append((c[0] + r * math.sin(a) * math.cos(b), c[1] + r * math.sin(a) * math.sin(b), c[2] + r * math.cos(a)))
    m.hull(pts, col)


def disc(m, c, r, thick, col, axis='y', n=10):
    """A short cylinder facing the camera (axis y): fans, speaker cones, dials."""
    pts = []
    for k in range(n):
        a = 2 * math.pi * k / n
        for t in (-thick / 2, thick / 2):
            if axis == 'y': pts.append((c[0] + r * math.cos(a), c[1] + t, c[2] + r * math.sin(a)))
            else: pts.append((c[0] + t, c[1] + r * math.cos(a), c[2] + r * math.sin(a)))
    m.hull(pts, col)


def frame_at(origin, d, toward=(0, -1, 0)):
    """A 4x4 frame at `origin` whose x axis points along `d` and whose y axis leans `toward` (the palm faces it)."""
    d = Vector(d).normalized(); t = Vector(toward)
    z = d.cross(t)
    if z.length < 1e-3: z = d.cross(Vector((0, 0, 1)))
    z.normalize(); y = z.cross(d).normalized()
    M = Matrix.Identity(4)
    for i in range(3): M[i][0], M[i][1], M[i][2], M[i][3] = d[i], y[i], z[i], origin[i]
    return M


# ------------------------------------------------------------------ him
def head(parts):
    """The computer head: case, CRT back, bezel, the textured skull screen, slot, dial, spikes, handle, cable hair."""
    m = Mesh(); cz = 257
    col = lambda c, n: BEIGE3 if n[0] > 0.6 else BEIGE2 if n[2] < -0.5 or n[0] < -0.6 else BEIGE
    m.hull([(x, y, z) for x in (-42, 42) for y in (-31, 8) for z in (220, 292)], col)                 # the front case
    m.hull([(x, y, z) for x in (-34, 34) for y in (8, 36) for z in (226, 286)], col)                  # the CRT back, tapering
    m.hull([(x, y, z) for x in (-20, 20) for y in (34, 40) for z in (240, 272)], col)
    for i in range(4): m.box((43, 12 + i * 5, 258), (2, 2.4, 30), BEIGE3)                           # side vents
    m.box((-8, -32, 226.5), (44, 2, 3.4), CASE)                                                          # the floppy-slot mouth
    disc(m, (29, -32, 226.5), 3, 2.5, BEIGE3, n=8); m.box((36, -32.4, 226.5), (2, 1, 2), LED)
    for s in (-1, 1):                                                                               # the carry handle
        m.limb((s * 18, -8, 292), (s * 15, -6, 303), 2.2, 2.2, BEIGE2, sides=6)
    m.limb((-15, -6, 303), (15, -6, 303), 2.2, 2.2, BEIGE2, sides=6)
    parts['head'] = m
    sp = Mesh()                                                                                     # the two bolted-on spikes
    for s in (-1, 1):
        base = (s * 34, -12, 290); tip = (s * 58, 0, 352)
        sp.limb(base, tip, 9, 0.6, lambda c, n: SPIKE if n[0] * s < 0.2 else SPIKE2, sides=6)
        sp.box((s * 34, -12, 293), (20, 20, 5), STEEL2)
        for k in (-1, 1): sp.box((s * 34 + k * 7, -22, 293), (2.5, 1, 2.5), STEEL)
    parts['spike'] = sp
    scr = Mesh()                                                                                    # the screen, bulging a little
    pts = []
    for x in np.linspace(-38, 38, 8):
        for z in np.linspace(231, 289, 7):
            bulge = 3.0 * (1 - (x / 38) ** 2) * (1 - ((z - 260) / 29) ** 2)
            pts.append((x, -31.5 - bulge, z))
    pts += [(x, -30.5, z) for x in (-38, 38) for z in (231, 289)]
    scr.hull(pts, SCREEN, uvface=lambda c, n: n[1] < -0.5)
    parts['screen'] = scr
    hair = Mesh()                                                                                   # cables streaming off the back
    rr = random.Random(4)
    for i in range(6):
        p = Vector((rr.uniform(-22, 22), 36, rr.uniform(242, 276)))
        d = Vector((-0.35 + rr.uniform(-0.3, 0.25), 0.8, rr.uniform(-0.2, 0.5))).normalized()
        for k in range(5):
            q = p + d * rr.uniform(12, 18); hair.limb(tuple(p), tuple(q), 1.8, 1.8, CABLE, sides=5)
            d = (d + Vector((rr.uniform(-0.3, 0.1), 0.1, -0.35))).normalized(); p = q
        hair.box(tuple(p), (6, 6, 6), PLUG); hair.box(tuple(p + d * 4), (1.2, 4, 1.2), GOLD)
    parts['hair'] = hair
    halo = Mesh()                                                                                   # the loading-wheel halo
    for i in range(10):
        a = 2 * math.pi * i / 10
        sphere(halo, (math.cos(a) * 30, 14 + math.sin(a) * 10, 322 + math.sin(a) * 4), 1.5 + i * 0.25, HALO if i > 4 else LED, n=4)
    parts['halo'] = halo


def body(parts, ribs=True):
    """RAM neck, speaker shoulders, the open PC tower with glowing fans and ribs (`ribs` False = torn away: his open
    chest), hazard sash -> parts['body']; hips, legs, printer feet -> parts['legs']."""
    m = Mesh(); lg = Mesh()
    for i in range(3):                                                                              # RAM-stick neck
        m.box((0, 2 + i * 3, 216 + i * 4), (28, 2, 4), PCB)
        for k in range(7): m.box((-12 + k * 4, 0.6 + i * 3, 216 + i * 4), (2, 0.6, 2.4), GOLD)
    case = lambda c, n: CASE2 if n[2] > 0.5 or n[0] < -0.5 else CASE
    m.box((0, 18, 174), (62, 4, 84), CASE); m.box((-29, 0, 174), (4, 40, 84), case); m.box((29, 0, 174), (4, 40, 84), case)   # tower: back + sides
    m.box((0, 0, 214), (62, 40, 4), case); m.box((0, 0, 134), (62, 40, 4), case)                     # top + bottom
    m.box((24, -19, 208), (8, 2, 4), CASE2); disc(m, (24, -20.5, 208), 2, 1.5, LED, n=6)             # power button
    m.box((-23, 4, 174), (3, 26, 78), PCB)                                                            # motherboard spine
    for k in range(6): m.box((-21, -9 + k * 0, 140 + k * 13), (1, 1, 6), GOLD)
    for fz in (148, 174, 200):                                                                        # three glowing fans
        disc(m, (2, 6, fz), 11, 2, FAN, n=12)
        for b in range(5):
            a = 2 * math.pi * b / 5 + fz
            m.hull([(2 + math.cos(a) * 2, 3, fz + math.sin(a) * 2), (2 + math.cos(a + 0.6) * 10, 3, fz + math.sin(a + 0.6) * 10),
                    (2 + math.cos(a + 0.2) * 10, 3, fz + math.sin(a + 0.2) * 10), (2 + math.cos(a) * 2, 2, fz + math.sin(a) * 2),
                    (2 + math.cos(a + 0.6) * 10, 2, fz + math.sin(a + 0.6) * 10)], FAN2)
        disc(m, (2, 2, fz), 3, 2, CASE2, n=8)
    for rz in (range(142, 210, 13) if ribs else ()):                                                    # ribs across the opening
        for s in (-1, 1):
            m.limb((0, -14, rz), (s * 14, -18, rz - 3), 1.1, 1.0, STEEL2, sides=5)
            m.limb((s * 14, -18, rz - 3), (s * 26, -16, rz - 8), 1.0, 0.9, STEEL2, sides=5)
    if ribs: m.box((0, -15, 174), (3.5, 3, 80), STEEL)                                                 # sternum
    else:
        for s in (-1, 1):                                                                            # torn rib stubs
            for rz in range(142, 210, 13): m.limb((s * 26, -16, rz - 8), (s * 21, -19, rz - 6), 1.0, 0.4, STEEL2, sides=4)
    for s in (-1, 1):                                                                                # speaker shoulders
        m.box((s * 45, 0, 206), (24, 22, 30), case)
        disc(m, (s * 45, -11.5, 203), 8, 2, CASE2, n=10); disc(m, (s * 45, -12.6, 203), 3, 1.5, STEEL, n=8)
        disc(m, (s * 45, -11.5, 216), 2.5, 1.5, STEEL2, n=6)
    for i in range(10):                                                                              # hazard-striped cable sash
        t0, t1 = i / 10, (i + 1) / 10
        p0 = Vector((-44 + 84 * t0, -22 - 3 * math.sin(t0 * 3.1), 182 - 46 * t0))
        p1 = Vector((-44 + 84 * t1, -22 - 3 * math.sin(t1 * 3.1), 182 - 46 * t1))
        m.limb(tuple(p0), tuple(p1), 4, 4, STRIPE_R if i % 2 else STRIPE_K, sides=6)
    m.hull([(x, y, z) for x, z in ((-36, 132), (36, 132), (32, 116), (-32, 116)) for y in (-14, 14)], PCB)   # hips
    for k in range(4): m.box((-21 + k * 14, -14.6, 124), (9, 1.4, 8), CASE)
    m, torso = lg, m
    for s in (-1, 1):
        lx = s * 20
        for i in range(3):                                                                           # disc-drive thighs
            m.box((lx, 0, 108 - i * 13), (26, 26, 11.5), lambda c, n: BEIGE3 if abs(n[0]) > 0.6 else BEIGE2 if n[2] < -0.5 else BEIGE)
            m.box((lx - 2, -13.3, 108 - i * 13), (14, 1, 1.6), CASE); disc(m, (lx + 8, -13.3, 108 - i * 13), 1.2, 1, LED, n=6)
        for k in (-1, 1):                                                                            # rack-rail shins
            m.limb((lx + k * 7, 0, 70), (lx + k * 8, -2, 26), 2.6, 2.6, STEEL, sides=4)
            for r in range(5): m.box((lx + k * 8, -4.6, 64 - r * 8), (2, 1, 2), CASE)
        m.limb((lx, -1, 66), (lx, -2, 30), 3.4, 3.0, STEEL2, sides=6)                               # a piston between them
        sphere(m, (lx, 0, 73), 6, STEEL2, n=5)
        m.hull([(x, y, z) for x in (lx - 19, lx + 19) for y in (-22, 16) for z in (0, 22)], lambda c, n: BEIGE3 if abs(n[0]) > 0.6 else BEIGE2 if n[2] < -0.5 else BEIGE)   # printer feet
        m.box((lx, -22.6, 8), (28, 1.4, 3), CASE)                                                    # paper slot
        m.hull([(lx - 13, 8, 22), (lx + 13, 8, 22), (lx - 13, 16, 34), (lx + 13, 16, 34), (lx - 13, 9, 22), (lx + 13, 17, 34)], PAPER)   # paper tray
        m.box((lx + 12, -10, 22.6), (6, 4, 1.2), CASE2)
    parts['body'] = torso; parts['legs'] = lg


def arm(parts, name, sh, el, wr, kind, hand_toward=(0, -1, 0)):
    """An armoured robot arm (red plates over black, pistons, steel ball joints) and a big jointed claw hand at `wr`."""
    m = Mesh(); j = Mesh()
    for a, b, r0, r1 in ((sh, el, 8, 7), (el, wr, 7, 5.5)):
        m.limb(a, b, r0, r1, lambda c, n: ARMOR_R if n[2] > -0.2 else ARMOR_R2, sides=6, twist=0.3)
        d = Vector(b) - Vector(a); off = d.cross(Vector((0, 1, 0))).normalized() * (r0 + 2.5)
        m.limb(tuple(Vector(a) + d * 0.1 + off), tuple(Vector(a) + d * 0.7 + off), 1.6, 1.6, STEEL, sides=5)   # piston
        m.limb(tuple(Vector(a) + d * 0.65 + off), tuple(Vector(a) + d * 0.95 + off * 0.8), 1.0, 1.0, STEEL2, sides=5)
        for t in (0.35, 0.6): m.limb(tuple(Vector(a) + d * (t - 0.04)), tuple(Vector(a) + d * (t + 0.04)), r0 * 1.06, r0 * 1.05, CASE, sides=6, twist=0.3)   # plate seams
    sphere(j, sh, 10, STEEL2, n=6); sphere(j, el, 8, STEEL2, n=6); sphere(j, wr, 6.5, STEEL2, n=6)
    d = Vector(wr) - Vector(el)
    M = frame_at(Vector(wr) + d.normalized() * 4, d, hand_toward)
    hd = Mesh(); S = 1.8
    def L(x, y, z): return (x * S, y * S, z * S)
    hd.hull([L(x, y, z) for x in (-3, 4) for y in (-4, 4) for z in (-6, 6)], CASE, M)                 # wrist cuff
    hd.hull([L(4, -3, -7), L(4, 3, -7), L(4, -3, 7), L(4, 3, 7), L(16, -2.6, -8.5), L(16, 2.6, -8.5), L(16, -2.6, 8.5), L(16, 2.6, 8.5)],
            lambda c, n: ARMOR_R if n[1] > 0.3 else STEEL2 if abs(n[2]) > 0.5 else CASE2, M)                                       # palm (red back)
    if kind == 'open':
        hd.box(L(11, -4.2, 0), (5 * S, 1 * S, 6 * S), FAN, M)                                          # glowing palm port
    for i, zz in enumerate((-6.6, -2.2, 2.2, 6.6)):
        hd.box(L(16, 3.0, zz), (1.6 * S, 0.8 * S, 1.6 * S), LED, M)                                    # knuckle LEDs
        lens = (10, 8.5, 7) if i in (1, 2) else (9, 7.5, 6)
        angs = (0.1 + 0.05 * i, 0.3, 0.45) if kind == 'open' else (-0.4, -1.6, -2.5)
        p = np.array(L(16.5, 0, zz)); a = 0.0; spread = (i - 1.5) * 0.08 if kind == 'open' else 0
        for k, (ln, da) in enumerate(zip(lens, angs)):
            a = da
            q = p + np.array((math.cos(a), math.sin(a), spread)) * ln * S
            sphere(hd, (M @ Vector(p)).to_tuple(), 1.6 * S * (0.9 ** k), CASE, n=4)
            if k < 2: hd.limb(tuple(p), tuple(q), 1.6 * S * 0.9 ** k, 1.4 * S * 0.9 ** k, STEEL, sides=5, M=M)
            else: hd.limb(tuple(p), tuple(q + np.array((math.cos(a), math.sin(a), 0)) * 2.4 * S), 1.3 * S, 0.2, SPIKE, sides=5, M=M)   # claw tip
            p = q
    # thumb
    p = np.array(L(8, -2, -10)); tang = [(-0.9, -0.9), (-0.5, -0.3)] if kind == 'open' else [(-0.3, -1.2), (0.6, -1.0)]
    for k, (ay, az) in enumerate(tang):
        q = p + np.array((math.cos(az), math.sin(ay) * 0.6, math.sin(az))) * 6.5 * S
        sphere(hd, (M @ Vector(p)).to_tuple(), 1.9 * S, CASE, n=4)
        hd.limb(tuple(p), tuple(q), 1.6 * S, 1.2 * S if k == 0 else 0.3, STEEL if k == 0 else SPIKE, sides=5, M=M); p = q
    parts[name] = m; parts[name + '_joint'] = j; parts[name + '_hand'] = hd
    return M


def keyboard(parts, M):
    """The keyboard cleaver, its end gripped in the left fist, swung out like a blade."""
    k = Mesh()
    k.hull([(x, y, z) for x in (30, 150) for y in (-3, 3) for z in (-4, 22)], lambda c, n: KEY if abs(n[1]) > 0.5 else BEIGE2, M)
    for r in range(3):
        for q in range(12):
            for yy in (-3.6, 3.6): k.box((38 + q * 9.5, yy, 1 + r * 6.5), (8, 1.6, 5), KEYCAP if (r + q) % 7 else CASE, M)
    k.box((150, 0, 9), (3, 7, 24), CASE, M)
    parts['keyboard'] = k


def mouse(parts, wr):
    """The mouse flail: its cable wound round the right wrist, hanging and swinging to the mouse."""
    m = Mesh(); c = Mesh()
    for i in range(3): c.limb((wr[0] - 7, wr[1] - 1, wr[2] - 2 + i * 2.4), (wr[0] + 7, wr[1] + 2, wr[2] - 1 + i * 2.4), 1.2, 1.2, CABLE, sides=5)
    p = Vector((wr[0] + 6, wr[1], wr[2] - 4))
    end = Vector((96, -26, 120))
    for i in range(10):
        t = (i + 1) / 10
        q = p.lerp(end, 1 / (10 - i)) + Vector((math.sin(t * 6) * 2.5, 0, -6 * math.sin(t * 3.1)))
        c.limb(tuple(p), tuple(q), 1.2, 1.2, CABLE, sides=5); p = q
    pts = []
    for i in range(12):
        a = 2 * math.pi * i / 12
        for zz, s in ((0, 1.0), (-6, 0.95), (-12, 0.7), (4, 0.65)):
            pts.append((end.x + math.cos(a) * 7 * s, end.y + math.sin(a) * 5 * s, end.z - 8 + zz))
    m.hull(pts, lambda c, n: BEIGE if n[2] > -0.3 else BEIGE2)
    m.box((end.x, end.y - 4.6, end.z - 6), (1, 1, 8), CASE); m.box((end.x, end.y - 4.8, end.z - 3), (2, 1.2, 3), CASE2)
    parts['mouse'] = m; parts['mouse_cable'] = c


def web_orb(parts, c, r):
    """The WEB ORB: dark glass, a web of glowing links between nodes, wrapped round it."""
    m = Mesh(); g = Mesh()
    sphere(g, c, r, ORB, n=7)
    rr = random.Random(9); nodes = []
    for _ in range(13):
        v = Vector((rr.uniform(-1, 1), rr.uniform(-1, 1), rr.uniform(-1, 1))).normalized()
        nodes.append(Vector(c) + v * (r + 0.6))
    for p in nodes: sphere(m, tuple(p), 1.5, ORB_NODE, n=4)
    for i, p in enumerate(nodes):
        near = sorted(nodes, key=lambda q: (q - p).length)[1:3]
        for q in near:
            mid = (p + q) / 2; mid = Vector(c) + (mid - Vector(c)).normalized() * (r + 0.8)
            m.limb(tuple(p), tuple(mid), 0.45, 0.45, ORB_LINE, sides=4); m.limb(tuple(mid), tuple(q), 0.45, 0.45, ORB_LINE, sides=4)
    for i in range(14):                                                                           # an orbit ring of bits
        a = 2 * math.pi * i / 14
        m.box((c[0] + math.cos(a) * (r + 7), c[1] + math.sin(a) * (r + 7) * 0.4, c[2] + math.sin(a) * 3), (1.6, 1.6, 1.6), ORB_NODE if i % 3 else HALO)
    parts['orb'] = m; parts['orb_glass'] = g


def cape(parts):
    """The long PIXEL CAPE: rows of red voxels hanging from the shoulders, blowing back and to his right (our left),
    the hem breaking apart into loose cubes."""
    m = Mesh(); rr = random.Random(5); g = 5.4
    rows = 38
    for r in range(rows):
        z = 214 - r * g
        half = 34 + r * 1.1
        off = -r * 1.5
        ny = int(half * 2 / g)
        for ci in range(ny + 1):
            x = off - half + ci * g
            edge_len = rows - 4 + int(3 * math.sin(ci * 1.7) + rr.uniform(-2, 2))
            y = 24 + r * 0.9 + 5 * math.sin(ci * 0.55 + r * 0.12) + 2.0 * math.sin(r * 0.3)
            if r > edge_len: continue
            colr = rr.choice((CAPE1, CAPE2, CAPE2, CAPE3)) if rr.random() > 0.06 else CAPE4
            if r > edge_len - 3:                                                                  # breaking up: gaps, drift
                if rr.random() < 0.35: continue
                x += rr.uniform(-3, 3); y += rr.uniform(0, 6)
            m.box((x, y, z), (g, g * 0.8, g), colr)
    for i in range(70):                                                                           # loose pixels blowing off
        t = rr.random()
        x = -40 - t * 110 + rr.uniform(-20, 20); z = 20 + rr.uniform(-10, 70) * (1 - t) + t * rr.uniform(0, 60)
        y = 50 + rr.uniform(-10, 30); s = g * (1 - t * 0.65)
        m.box((x, y, z), (s, s, s), rr.choice((CAPE1, CAPE2, CAPE3, CAPE4)))
    for s in (-1, 1): m.box((s * 34, 20, 216), (14, 8, 8), STEEL2)                                # clasps at the shoulders
    parts['cape'] = m


def skull_texture():
    """The screen's 64x64 picture: red, scrolling binary, a white grinning skull and crossbones."""
    im = Image.new('RGB', (64, 64), (196, 20, 28)); d = ImageDraw.Draw(im)
    rr = random.Random(2)
    for y in range(1, 64, 5):                                                                     # binary in darker red
        for x in range(1, 64, 4):
            if rr.random() < 0.7:
                if rr.random() < 0.5: d.rectangle((x, y, x, y + 2), fill=(140, 10, 18))
                else: d.rectangle((x, y, x + 1, y + 2), outline=(140, 10, 18))
    for y in range(0, 64, 2): d.line((0, y, 63, y), fill=(170, 14, 22))                         # scanlines
    W = (250, 246, 238)
    for a, b in (((10, 14), (54, 52)), ((54, 14), (10, 52))):                                    # crossbones
        d.line((a, b), fill=W, width=5)
        for p in (a, b): d.ellipse((p[0] - 4, p[1] - 4, p[0] + 4, p[1] + 4), fill=W)
    d.ellipse((17, 8, 47, 38), fill=W); d.rectangle((22, 30, 42, 44), fill=W)                  # skull
    for ex, h in ((25, 9), (39, 10)): d.ellipse((ex - 5, 19, ex + 5, 19 + h), fill=(18, 10, 12))
    d.rectangle((24, 23, 25, 24), fill=(255, 40, 40)); d.rectangle((38, 23, 39, 24), fill=(255, 40, 40))
    d.polygon([(32, 30), (29, 35), (35, 35)], fill=(18, 10, 12))
    for x in range(24, 42, 4): d.line((x, 38, x, 44), fill=(18, 10, 12))
    d.line((23, 41, 41, 41), fill=(18, 10, 12))
    p = os.path.join(OUT, 'skull_tex.png'); im.save(p)
    t = bpy.data.images.load(p); t.colorspace_settings.name = 'sRGB'
    return t


HEART_AT = Vector((9, -7, 190))      # where the heart hangs: inside his open chest, between the ribs and the fans
HS = 1.0                               # its size


def heart(parts):
    """A human heart, built round its own centre (so it can beat by scaling): two ventricles to an apex, the atria, the
    aortic arch, the pulmonary trunk, the vena cava, coronary vessels and a little fat - hanging from his open chest
    by four wires clipped to its vessels, with a drip of blood under it."""
    m = Mesh(); rr = random.Random(8)
    def ell(c, r, n=7, jit=0.0):
        pts = []
        for i in range(n + 1):
            a = math.pi * i / n
            for j in range(n + 2):
                b = 2 * math.pi * j / (n + 2)
                k = 1 + rr.uniform(-jit, jit)
                pts.append((c[0] + r[0] * k * math.sin(a) * math.cos(b), c[1] + r[1] * k * math.sin(a) * math.sin(b), c[2] + r[2] * k * math.cos(a)))
        return pts
    flesh = lambda c, n: FLESH2 if n[2] > 0.2 or n[0] < -0.4 else FLESH
    m.hull(ell((0, 0, 0), (8.5, 6.5, 8.5), jit=0.05) + [(5.5, -1.5, -13.5)], flesh)                # ventricles + apex
    m.hull(ell((-6.5, -0.5, 6), (4.6, 4.6, 4.2)), flesh)                                            # right atrium
    m.hull(ell((5, 2.5, 6.5), (4.2, 4, 3.8)), flesh)                                                 # left atrium
    def tube(pts, r, col):
        for a, b in zip(pts, pts[1:]): m.limb(a, b, r, r, col, sides=7)
        for p in pts[1:-1]: m.hull(ell(p, (r, r, r), n=4), col)
    tube([(1, -1, 7), (1.5, -1, 13), (-1.5, 0, 17.5), (-6, 1, 16.5), (-7.5, 2, 11)], 2.7, ARTERY)   # aortic arch
    for x in (-2, 0.5, 3): tube([(x * 0.6 - 0.5, -0.5, 16), (x, -0.5, 21)], 0.9, ARTERY)            # its branches
    tube([(-1, -4.5, 5), (1.5, -6, 11), (5.5, -5, 13.5)], 2.4, FLESH)                               # pulmonary trunk
    tube([(-7, 0, 8), (-7, 0.5, 17)], 2.1, VEIN)                                                     # superior vena cava
    tube([(-7, 1, -1), (-8.5, 1.5, -7)], 1.8, VEIN)                                                  # inferior vena cava
    for path in ([(-2, -6.3, 4), (0, -6.6, -2), (2.5, -5.8, -8), (4.5, -3.5, -12)], [(3, -5.5, 3), (6.5, -4.5, -3), (7, -2.5, -8)]):
        tube(path, 0.55, VEIN)                                                                       # coronary vessels
    for c in ((-3, -5.6, 3.5), (2.5, -5.4, 4.5), (-5, -4, 1)): m.hull(ell(c, (2.2, 1.4, 1.6), n=4), FAT)
    parts['heart'] = m
    w = Mesh()                                                                                       # the wires it hangs by
    C = HEART_AT
    for anchor, end, col in (((-6, -4, 211), (-7.5, 2, 13), CABLE), ((6, -8, 211.5), (-1, -0.5, 19), STRIPE_R),
                             ((16, -6, 211), (5.5, -5, 14), CABLE), ((24, -4, 209), (6, 2.5, 8), STEEL2)):
        a = Vector(anchor); b = C + Vector(end) * HS; prev = a
        for i in range(1, 9):
            t = i / 8
            q = a.lerp(b, t) + Vector((0, -0.6 * math.sin(t * math.pi), -1.5 * math.sin(t * math.pi)))
            w.limb(tuple(prev), tuple(q), 0.6, 0.6, col, sides=5); prev = q
        w.box(tuple(b), (2, 2, 2), STEEL); w.box(tuple(a), (3, 3, 2), STEEL)                  # clips
    for i, (dz, r) in enumerate(((-17, 1.1), (-21, 0.8), (-27, 0.9))):                              # a drip of blood
        w.hull(ell(tuple(C + Vector((5.5, -1.5, dz)) * HS), (r * HS, r * HS, r * HS * 1.6), n=4), BLOOD)
    parts['heart_wires'] = w


# ------------------------------------------------------------------ the scene
def build():
    bpy.ops.wm.read_factory_settings(use_empty=True)
    sc = bpy.context.scene
    H.render_settings(); H.lights()
    sc.render.resolution_x, sc.render.resolution_y = RES
    mats = H.materials(); mats['face'] = H.emit('m_screen', 'Lit', tex=skull_texture())
    parts = {}
    head(parts); body(parts); cape(parts); heart(parts)
    LM = arm(parts, 'arm_l', (-50, 0, 205), (-76, -8, 176), (-90, -22, 150), 'open', hand_toward=(0.3, -1, 0))
    RM = arm(parts, 'arm_r', (50, 0, 205), (80, -14, 184), (86, -40, 212), 'open', hand_toward=(0, -1, 0.2))
    mouse(parts, (86, -40, 212))
    web_orb(parts, (96, -66, 262), 17)
    for nm, m in parts.items():
        if not m.f: continue
        ob = H.to_object(nm, m, mats, face_box=(-38, 38, 231, 289) if nm == 'screen' else None)
        if nm == 'heart': ob.location = HEART_AT
    cam = bpy.data.objects.new('cam', bpy.data.cameras.new('cam')); sc.collection.objects.link(cam); sc.camera = cam
    cam.data.sensor_fit = 'VERTICAL'; cam.data.clip_end = 5000
    cam.location = (-210, -700, 240); cam.data.lens = 43
    tgt = Vector((-6, 0, 176)); cam.rotation_euler = (tgt - cam.location).to_track_quat('-Z', 'Y').to_euler()
    for ob in list(sc.objects):
        if ob.type == 'MESH': H.light_up(ob, cam, snap=False)
    return cam


if __name__ == '__main__':
    cam = build()
    sc = bpy.context.scene
    hob = bpy.data.objects['heart']
    BEAT = [1.0, 1.16, 1.06, 1.13, 1.02, 0.97, 0.96, 0.97, 0.98, 0.99]           # lub-dub, then rest
    for i, k in enumerate(BEAT):
        hob.scale = (k * HS, k * 0.97 * HS, k * HS)
        sc.render.filepath = os.path.join(OUT, 'beat_%02d.png' % i); bpy.ops.render.render(write_still=True)
    hob.scale = (1.06 * HS, 1.03 * HS, 1.06 * HS)
    sc.render.filepath = os.path.join(OUT, 'raw.png'); bpy.ops.render.render(write_still=True)
    # his moods: swap the screen's picture, render the whole of him and a close-up of his head for each
    import wiperware_faces as FX
    node = next(n for n in bpy.data.materials['m_screen'].node_tree.nodes if n.type == 'TEX_IMAGE')
    def head_shot(name):
        loc, lens = Vector(cam.location), cam.data.lens; rx, ry = sc.render.resolution_x, sc.render.resolution_y
        sc.render.resolution_x = sc.render.resolution_y = 240
        cam.location = (-50, -200, 274); cam.data.lens = 42
        cam.rotation_euler = (Vector((2, 0, 258)) - cam.location).to_track_quat('-Z', 'Y').to_euler()
        sc.render.filepath = os.path.join(OUT, 'head_%s.png' % name); bpy.ops.render.render(write_still=True)
        cam.location, cam.data.lens = loc, lens; sc.render.resolution_x, sc.render.resolution_y = rx, ry
        cam.rotation_euler = (Vector((-6, 0, 176)) - cam.location).to_track_quat('-Z', 'Y').to_euler()
    head_shot('skull')
    skull_img = node.image
    for name, fn in FX.FACES.items():
        p = os.path.join(OUT, 'face_%s.png' % name); fn().save(p)
        im = bpy.data.images.load(p); im.colorspace_settings.name = 'sRGB'; node.image = im
        sc.render.filepath = os.path.join(OUT, 'raw_%s.png' % name); bpy.ops.render.render(write_still=True)
        head_shot(name)
    node.image = skull_img
    bpy.ops.wm.save_as_mainfile(filepath=os.path.join(OUT, 'wiperware.blend'))
    print('rendered')

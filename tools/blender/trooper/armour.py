# POWER TRIP © 2026 Caleb Zinabu. All rights reserved. See LICENSE.
# THE TROOPER'S ARMOUR (Blender): every plate, helmet and marking the playable trooper wears, modelled over the hero body
# and written to src/player/model/hero-trooper.glb. kit.py is the modelling vocabulary; README.md says how to run it.
#   python tools/blender/trooper/armour.py [out.glb]      (FAST=1 skips the painted shade)
import bpy, sys, os, math
import numpy as np
HERE = os.path.dirname(os.path.abspath(__file__)); sys.path[:0] = [HERE, os.path.dirname(HERE)]
import detail_trooper      # (first: the kit it draws with opens the body in a scene of its own)
from kit import *
from packglb import pack
ROOT = os.path.abspath(os.path.join(HERE, '../../..'))
argv = sys.argv[sys.argv.index('--') + 1:] if '--' in sys.argv else sys.argv[1:]
OUT = os.path.abspath(argv[0]) if argv else os.path.join(ROOT, 'src/player/model/hero-trooper.glb')

bpy.ops.wm.read_factory_settings(use_empty=True)
bpy.ops.import_scene.gltf(filepath=os.path.join(ROOT, 'src/player/model/hero-body.glb'))
rig = next(o for o in bpy.data.objects if o.type == 'ARMATURE')
_b = next(o for o in bpy.data.objects if o.type == 'MESH' and o.name == 'body')
def _standard():   # the body as the standard build wears it, in the rig's frame
    names = {g.index: g.name for g in _b.vertex_groups}; P = []
    for v in _b.data.vertices:
        w = _b.matrix_world @ v.co; p = np.array([w.x, w.z, -w.y, 1]); t = sum(g.weight for g in v.groups) or 1
        P.append((sum((FITM.get(names[g.group], np.eye(4)) @ p) * g.weight for g in v.groups) / t)[:3] if v.groups else p[:3])
    P = np.array(P); return P, [list(f.vertices) for f in _b.data.polygons if P[list(f.vertices), 1].min() < 1.99]   # (no head under the bucket)
BODY = _standard()
_groups = list(_b.vertex_groups); _bodyW = [{_groups[g.group].name: g.weight for g in v.groups if g.weight > 1e-4} for v in _b.data.vertices]
for o in [o for o in bpy.data.objects if o.type == 'MESH']: bpy.data.objects.remove(o)

SIDES = (('R', 1), ('L', -1))
name = lambda mat, piece, slot, *vs: f'trooper__{mat}__{piece}__{slot}-{"+".join(vs)}'
PH2 = ('arc', 'phase2')                 # the slots' variants that wear Phase II plate
CHEST, HIPS, TORSO, HEAD = rigid(('chest', 1)), rigid(('hips', 1)), rigid(('torso', 1)), rigid(('head', 1))

# ================= THE TRUNK =================
TRUNK = Tube((0, 0, 0), (0, 1, 0), (0, 0, 1), (1, 0, 0), [
    (0.95, 0.120, 0.092, 0.075, 0.120), (1.05, 0.142, 0.128, 0.120, 0.142), (1.12, 0.158, 0.138, 0.122, 0.158), (1.20, 0.162, 0.130, 0.110, 0.162),
    (1.26, 0.152, 0.116, 0.112, 0.152), (1.33, 0.150, 0.114, 0.122, 0.150), (1.45, 0.174, 0.124, 0.146, 0.174), (1.54, 0.186, 0.148, 0.150, 0.186),
    (1.60, 0.194, 0.166, 0.150, 0.194), (1.68, 0.200, 0.172, 0.147, 0.200), (1.76, 0.200, 0.162, 0.141, 0.200), (1.82, 0.194, 0.140, 0.130, 0.194),
    (1.87, 0.180, 0.112, 0.113, 0.180), (1.92, 0.160, 0.078, 0.094, 0.160), (1.97, 0.14, 0.05, 0.075, 0.14)], n=2.7)
TRUNK.rows = TRUNK.rows[:, [0, 2, 1, 3, 4]]   # (typed as height, half-width, front, back)
def waist(P): return [{'hips': 1 - u, 'torso': u} if 0 < u < 1 else {'torso' if u >= 1 else 'hips': 1.0} for u in np.clip((P[:, 1] - 1.2) / 0.12, 0, 1)]

def trunk():
    F, K = Face(TRUNK), Face(TRUNK, back=True)
    T = ('torso',)
    # THE CHEST: one pressed plate, squared notch at the foot for the belly plate. The pecs stand off it over a hard
    # step, so the light breaks there, and a shallow valley runs down the breastbone
    pec = lambda x: 1.690 + 0.018 * bump(x, 0.05) + 0.5 * np.maximum(0, np.abs(x) - 0.11)
    F.press = lambda x, y: 0.013 * smooth(-0.007, 0.007, y - pec(x)) * smooth(1.915, 1.86, y) - 0.007 * bump(x, 0.012) * smooth(1.68, 1.72, y) * smooth(1.87, 1.82, y)
    chest = rounded(mirror([(0, 1.612), (0.07, 1.612), (0.084, 1.566), (0.15, 1.584), (0.182, 1.655), (0.192, 1.745), (0.178, 1.815), (0.148, 1.89), (0.118, 1.925), (0.088, 1.905), (0.05, 1.876), (0, 1.868)]), 0.012)
    plate(name('plate', 'chest', *T, *PH2), F, chest, CHEST, lift=0.012, thick=0.014, bevel=0.005, step=0.014, line=0.42)
    for x in (1, -1):   # the pec's shadow line, and the seam where the side of the plate is riveted on
        film(name('grey', 'chestlines', *T, *PH2), F, stroke(F, [(x * a, float(pec(np.array(a))) - 0.004) for a in (0.012, 0.045, 0.085, 0.12, 0.15, 0.17)], 0.005), CHEST, lift=0.0265, step=0.012)
        film(name('grey', 'chestlines', *T, *PH2), F, stroke(F, [(x * 0.128, 1.676), (x * 0.122, 1.635), (x * 0.118, 1.60)], 0.0035), CHEST, lift=0.0275, step=0.012)
    # THE BELLY: under the notch, three panels wide at the foot, their seams sunk into the plate
    belly = rounded(mirror([(0, 1.590), (0.064, 1.590), (0.08, 1.548), (0.132, 1.555), (0.140, 1.47), (0.118, 1.345), (0, 1.338)]), 0.01)
    seam = lambda x, y: -0.005 * bump(y - 1.500, 0.005) - 0.005 * bump(np.abs(x) - 0.047, 0.005) * smooth(1.505, 1.495, y) - 0.004 * bump(y - 1.415, 0.0045) * smooth(0.043, 0.05, np.abs(x))
    B = Face(TRUNK); B.press = seam
    plate(name('plate', 'belly', *T, *PH2, 'commando'), B, belly, TORSO, lift=0.006, thick=0.014, step=0.013, line=0.36)
    for q in ([(-0.128, 1.5), (0.128, 1.5)], [(0.047, 1.497), (0.047, 1.35)], [(-0.047, 1.497), (-0.047, 1.35)], [(0.051, 1.415), (0.122, 1.415)], [(-0.051, 1.415), (-0.122, 1.415)]):
        film(name('grey', 'bellylines', *T, *PH2, 'commando'), B, stroke(B, q, 0.0045), TORSO, lift=0.0212, step=0.012)
    # THE BACK: a plate to match, with the four sockets and five bars every trooper's carries
    back = rounded(mirror([(0, 1.548), (0.12, 1.548), (0.17, 1.615), (0.19, 1.72), (0.176, 1.815), (0.142, 1.90), (0.114, 1.932), (0.07, 1.93), (0, 1.905)]), 0.014)
    plate(name('plate', 'back', *T, *PH2, 'commando'), K, back, CHEST, lift=0.012, thick=0.014, bevel=0.005, step=0.016, line=0.42)
    plate(name('plate', 'backpanel', *T, *PH2), K, rounded([(-0.085, 1.64), (0.085, 1.64), (0.085, 1.84), (-0.085, 1.84)], 0.02), CHEST, lift=0.024, thick=0.009, step=0.02, line=0.2)
    for i in range(5): film(name('grey', 'backbars', *T, *PH2), K, rounded([(-0.05, 1.665 + i * 0.019), (0.05, 1.665 + i * 0.019), (0.05, 1.675 + i * 0.019), (-0.05, 1.675 + i * 0.019)], 0.004), CHEST, lift=0.0345)
    for i in range(4): disc(name('grey', 'backdots', *T, *PH2), seat(K, -0.054 + i * 0.036, 1.797, 0.032), [(0.0135, 0), (0.0135, 0.004), (0.010, 0.006), (0.0085, 0.002)], CHEST, seg=12, line=0)
    kidney = rounded(mirror([(0, 1.532), (0.118, 1.532), (0.150, 1.45), (0.126, 1.345), (0, 1.338)]), 0.012)
    plate(name('plate', 'kidney', *T, *PH2, 'commando'), K, kidney, TORSO, lift=0.006, thick=0.014, step=0.018, line=0.36)
    film(name('grey', 'kidneyline', *T, *PH2, 'commando'), K, stroke(K, [(-0.12, 1.435), (0.12, 1.435)], 0.0045), TORSO, lift=0.0212)
    for s, x in SIDES:   # the straps over the shoulders that join the two
        band(name('plate', 'strap', *T, *PH2), [(x * 0.108, 1.905, 0.105), (x * 0.108, 1.945, 0.075), (x * 0.108, 1.968, 0.03), (x * 0.108, 1.968, -0.03), (x * 0.108, 1.95, -0.08), (x * 0.108, 1.91, -0.112)], 0.05, 0.012, CHEST, (1, 0, 0), line=0.3)
    # THE BELT: a hard band cut into links, a box on each hip, the detonator across the small of the back
    lk = lambda d, y: -0.0045 * bump(((d + 15) % 30) - 15, 2.2)
    BT = TRUNK.with_(press=lk)
    plate(name('plate', 'belt', *T, *PH2, 'commando'), BT, ring([(d, 1.292) for d in (0, 45, 90, 135, 180)], [(d, 1.206) for d in (0, 45, 90, 135, 180)]), HIPS, lift=0.016, thick=0.013, step=0.017, closed=True, line=0.36)
    for d in range(-165, 181, 30):
        film(name('grey', 'beltlines', *T, *PH2, 'commando'), BT, stroke(BT, [(d, 1.212), (d, 1.286)], 0.004, taper=False), HIPS, lift=0.0302)
        if abs(d + 15) < 95: film(name('grey', 'beltlines', *T, *PH2, 'commando'), BT, rounded([(d + 9, 1.243), (d + 21, 1.243), (d + 21, 1.255), (d + 9, 1.255)], 0.003), HIPS, lift=0.0302)
    for s, x in SIDES:
        M = seat(TRUNK, 90 * x, 1.247, 0.022)
        box(name('plate', 'hipbox', *T, *PH2, 'commando'), shift(M, 0, -0.012, 0), (0.085, 0.112, 0.038), HIPS, top=0.9, bevel=0.007, line=0.34)
        box(name('grey', 'hipboxlid', *T, *PH2, 'commando'), shift(M, 0, 0.016, 0.0345), (0.064, 0.006, 0.004), HIPS, bevel=0, line=0)
    D = frame(V3(-0.075, 1.232, -0.162), V3(0, 0, -1), V3(0, 1, 0), V3(1, 0, 0))
    disc(name('plate', 'detonator', *T, *PH2, 'commando'), D, [(0.014, 0), (0.025, 0.004), (0.027, 0.012), (0.027, 0.138), (0.025, 0.146), (0.014, 0.15)], HIPS, seg=16, line=0.3)
    for z in (0.020, 0.126): disc(name('grey', 'detonatorbands', *T, *PH2, 'commando'), shift(D, z=z), [(0.0275, 0), (0.0278, 0.0005), (0.0278, 0.0035), (0.0275, 0.004)], HIPS, seg=16, line=0)
    # the codpiece and the seat, both hung from the belt
    C = Face(TRUNK); C.press = lambda x, y: 0.006 * bump(x, 0.03)
    plate(name('plate', 'cod', *T, *PH2, 'commando'), C, rounded(mirror([(0, 0.975), (0.03, 0.985), (0.052, 1.055), (0.088, 1.125), (0.098, 1.192), (0, 1.192)]), 0.012), HIPS, lift=0.011, thick=0.013, step=0.016, line=0.36)
    film(name('grey', 'codline', *T, *PH2, 'commando'), C, stroke(C, [(-0.072, 1.135), (-0.03, 1.12), (0.03, 1.12), (0.072, 1.135)], 0.004), HIPS, lift=0.0255)
    plate(name('plate', 'seat', *T, *PH2, 'commando'), Face(TRUNK, back=True), rounded(mirror([(0, 1.005), (0.07, 1.0), (0.12, 1.06), (0.142, 1.192), (0, 1.192)]), 0.016), HIPS, lift=0.011, thick=0.013, line=0.36)

    # ---- THE ARC'S HARNESS: a black collar plate over the breast, panelled, with his three ammo pouches on it ----
    Y = Face(TRUNK); Y.press = F.press
    yoke = rounded(mirror([(0, 1.792), (0.05, 1.792), (0.075, 1.81), (0.152, 1.822), (0.170, 1.852), (0.146, 1.90), (0.118, 1.932), (0.08, 1.918), (0.05, 1.886), (0, 1.878)]), 0.008)
    plate(name('grey', 'yoke', *T, 'arc'), Y, yoke, CHEST, lift=0.027, thick=0.009, step=0.015, line=0.32)
    for x0, x1 in ((-0.142, -0.086), (-0.076, -0.006), (0.006, 0.076), (0.086, 0.142)):   # its four panels, a step lighter
        s = 1 if x0 > 0 else -1; a, b = sorted((abs(x0), abs(x1)))
        q = [(a, 1.822 if b > 0.1 else 1.803), (b, 1.835 if b > 0.1 else 1.815), (b, 1.880), (a, 1.888 if b > 0.1 else 1.866)]
        plate(name('grey', 'yokepanels', *T, 'arc'), Y, rounded([(s * u, v) for u, v in q], 0.005), CHEST, lift=0.035, thick=0.004, bevel=0.0015, line=0, shade=1.7, step=0.03)
    for i in range(3):
        M = seat(TRUNK, 38, 1.80, 0.034); M = shift(M, (i - 1) * 0.039 - 0.002, -0.028, 0)
        box(name('grey', 'pouches', *T, 'arc'), M, (0.035, 0.078, 0.030), CHEST, top=0.92, bevel=0.005, line=0.22, shade=1.25)
        box(name('grey', 'pouches', *T, 'arc'), shift(M, 0, 0.024, 0.026), (0.036, 0.034, 0.008), CHEST, top=0.94, bevel=0.003, line=0.14, shade=1.7)
        disc(name('plate', 'snaps', *T, 'arc'), shift(M, 0, 0.014, 0.034), [(0.0045, 0), (0.0045, 0.002), (0.003, 0.0035)], CHEST, seg=8, line=0)
    for s, x in SIDES:
        band(name('grey', 'harness', *T, 'arc'), [(x * 0.112, 1.90, 0.122), (x * 0.112, 1.95, 0.085), (x * 0.112, 1.982, 0.03), (x * 0.112, 1.982, -0.03), (x * 0.112, 1.962, -0.088), (x * 0.112, 1.90, -0.132)], 0.066, 0.010, CHEST, (1, 0, 0), line=0.3)
        # two soft pouches at the back of the belt
        box(name('grey', 'rearpouch', *T, 'arc'), shift(seat(TRUNK, 142 * x, 1.247, 0.024), 0, -0.012, 0), (0.07, 0.088, 0.036), HIPS, top=0.88, bevel=0.007, line=0.3, shade=1.2)

# ================= THE LIMBS' SECTIONS (share of the limb: front, outside, back, inside) =================
THIGH = [(0.02, .126, .066, .102, .080), (0.12, .131, .073, .098, .088), (0.25, .134, .079, .086, .096), (0.40, .134, .081, .078, .098), (0.55, .125, .079, .073, .094), (0.70, .108, .073, .070, .086), (0.82, .092, .066, .068, .076), (0.95, .080, .060, .070, .068)]
SHIN = [(0.06, .066, .068, .088, .060), (0.18, .067, .078, .103, .061), (0.32, .061, .083, .107, .061), (0.48, .055, .078, .095, .057), (0.64, .050, .069, .080, .051), (0.80, .050, .062, .071, .046), (0.90, .056, .064, .074, .048), (0.96, .062, .067, .078, .050)]
BICEP = [(0.38, .088, .066, .088, .064), (0.5, .082, .063, .084, .062), (0.65, .075, .059, .077, .058), (0.85, .071, .054, .071, .056)]
FORE = [(-0.04, .058, .052, .058, .058), (0.12, .064, .060, .062, .062), (0.28, .062, .062, .064, .062), (0.48, .054, .058, .062, .053), (0.70, .044, .050, .057, .043), (0.85, .042, .048, .055, .040), (0.96, .044, .050, .057, .042)]
BELLS = {}   # each shoulder dome, for the pieces that sit over it

# ================= THE LEGS =================
def tube(limb, joint, rows, n=2.35, press=None):
    s = limb[3]; x = 1 if s == 'R' else -1; a, b = J[f'{limb}.{joint}'], J[f'{limb}.' + {'hip': 'knee', 'knee': 'ank', 'sh': 'el', 'el': 'wr'}[joint]]
    L = np.linalg.norm(b - a); return Tube(a, b - a, (0, 0, 1), (x, 0, 0), [(t * L, *r) for t, *r in rows], n, press), L
def legs():
    Lg = 'legs'
    for s, x in SIDES:
        leg = f'leg{s}'; m = lambda pts: [(d, t * L) for d, t in pts]
        # THE THIGH: a shell over the front and outside, a keel rising up it from the flat triangle above the knee
        def press(d, y): t = y / 0.49; return 0.007 * bump(d - 6, 9) * smooth(0.12, 0.3, t) * smooth(0.78, 0.6, t) - 0.004 * bump(d - 95, 5)
        S, L = tube(leg, 'hip', THIGH, press=press)
        thigh = m([(-58, .20), (-30, .14), (0, .115), (35, .085), (70, .045), (105, .04), (135, .10), (158, .19), (158, .74), (130, .80), (90, .845), (52, .86), (30, .80), (0, .775), (-28, .80), (-52, .845), (-58, .82)])
        plate(name('plate', f'thigh{s}', Lg, *PH2, 'commando'), S, rounded(thigh, 0.018, m=S.metric()), rigid((f'{leg}.hip', 1)), lift=0.010, thick=0.013, bevel=0.0045, step=0.018, line=0.42)
        nm = name('grey', f'thighlines{s}', Lg, *PH2, 'commando')
        for q in ([(-24, .735), (6, .585), (34, .735)], [(95, .10), (95, .45), (93, .80)]): film(nm, S, stroke(S, m(q), 0.0042), rigid((f'{leg}.hip', 1)), lift=0.0242, step=0.014)
        # THE KNEE: a domed cap that rides half the bend, so it stays over the joint
        o = J[f'{leg}.knee']
        KN = Tube(o, (0, -1, 0), (0, 0, 1), (x, 0, 0), [(-0.085, .074, .060, .06, .06), (-0.03, .083, .064, .06, .062), (0.02, .082, .066, .06, .064), (0.075, .070, .064, .06, .06)], 2.3, lambda d, y: 0.010 * bump(y + 0.005, 0.05) * bump(d, 45))
        cap = [(-34, -.078), (34, -.078), (56, -.030), (60, .012), (40, .050), (18, .072), (-18, .072), (-40, .050), (-60, .012), (-56, -.030)]
        for mat, v in (('plate', ('phase2',)), ('mark', ('arc',))):
            plate(name(mat, f'knee{s}', Lg, *v), KN, rounded(cap, 0.012, m=KN.metric()), rigid((f'{leg}.knm', 1)), lift=0.010, thick=0.013, bevel=0.0045, step=0.014, line=0.36)
        film(name('grey', f'kneeline{s}', Lg, *PH2), KN, stroke(KN, [(-46, .022), (0, .030), (46, .022)], 0.0045), rigid((f'{leg}.knm', 1)), lift=0.0242, step=0.012)
        # THE GREAVE: a full shell swelling over the calf, a triangle under the knee, a hard shin and a channel down the back
        def press(d, y): t = y / 0.45; return 0.009 * bump(d, 10) * smooth(0.24, 0.42, t) - 0.009 * bump(np.abs(d) - 180, 13) * smooth(0.35, 0.55, t)
        S, L = tube(leg, 'knee', SHIN, press=press)
        top = m([(-180, .13), (-120, .10), (-60, .16), (-25, .185), (0, .195), (25, .185), (60, .13), (120, .075), (180, .13)]); bot = m([(-180, .90), (-90, .915), (0, .89), (90, .915), (180, .90)])
        plate(name('plate', f'greave{s}', Lg, *PH2, 'commando'), S, ring(top, bot), rigid((f'{leg}.knee', 1)), lift=0.009, thick=0.012, bevel=0.004, step=0.018, line=0.42, closed=True)
        tri_ = m([(-30, .225), (30, .225), (22, .30), (0, .395), (-22, .30)])
        film(name('grey', f'shinlines{s}', Lg, 'phase2', 'commando'), S, stroke(S, tri_[1:] + tri_[:1], 0.0042, taper=False), rigid((f'{leg}.knee', 1)), lift=0.0222, step=0.012)
        plate(name('mark', f'shintri{s}', Lg, 'arc'), S, rounded(tri_, 0.006, m=S.metric()), rigid((f'{leg}.knee', 1)), lift=0.018, thick=0.006, bevel=0.002, step=0.014, line=0.16)
        film(name('grey', f'shinlines{s}', Lg, *PH2, 'commando'), S, stroke(S, m([(98, .14), (96, .45), (92, .88)]), 0.0038), rigid((f'{leg}.knee', 1)), lift=0.0222, step=0.014)
        # (an ARC's two bands round the outside of the calf)
        for t in (.47, .55): film(name('mark', f'calfbands{s}', Lg, 'arc'), S, rounded(m([(32, t), (150, t), (150, t + .045), (32, t + .045)]), 0.004, m=S.metric()), rigid((f'{leg}.knee', 1)), lift=0.0224, step=0.016)
        # THE BOOT: a shaft under the greave, a square-toed shoe, a strap across the instep pinned by a disc each side
        o = J[f'{leg}.ank']; w = rigid((f'{leg}.ank', 1)); xc = o[0] + 0.004 * x
        SH = Tube((o[0], 0, 0), (0, 1, 0), (0, 0, 1), (x, 0, 0), [(0.06, .066, .060, .084, .052), (0.12, .058, .060, .080, .050), (0.185, .050, .056, .072, .045)], 2.4)
        plate(name('plate', f'shaft{s}', Lg, *PH2, 'commando'), SH, ring([(0, .178), (90, .184), (180, .178)], [(0, .07), (180, .07)]), w, lift=0.0, thick=0.010, step=0.022, line=0.3, closed=True)
        BO = Tube((xc, 0.046, 0), (0, 0, 1), (0, 1, 0), (x, 0, 0), [(-0.104, .0, .0, .0, .0), (-0.100, .040, .034, .026, .032), (-0.088, .062, .048, .036, .045), (-0.05, .080, .056, .040, .053), (0.0, .078, .059, .040, .056), (0.045, .062, .062, .040, .057), (0.10, .045, .064, .040, .056), (0.155, .036, .060, .040, .052), (0.195, .025, .047, .037, .042), (0.214, .012, .028, .030, .026), (0.220, .0, .0, .0, .0)], 2.9,
                  lambda d, z: 0.005 * smooth(16, 12, np.abs(d)) * smooth(-0.02, 0.02, z) * smooth(0.215, 0.19, z), at=None)
        BO.at = [(r[0], r[0]) for r in BO.rows]
        plate(name('plate', f'shoe{s}', Lg, *PH2, 'commando'), BO, ring([(0, .2198), (180, .2198)], [(0, -.1038), (180, -.1038)]), w, lift=0.0, thick=0.0, bevel=0, step=0.015, line=0.4, closed=True, shade=0.9)
        plate(name('grey', f'sole{s}', Lg, *PH2, 'commando'), BO, [(112, -.097), (112, .20), (118, .212), (242, .212), (248, .20), (248, -.097)], w, lift=0.002, thick=0.004, bevel=0, step=0.024, line=0.12)
        plate(name('plate', f'instep{s}', Lg, *PH2, 'commando'), BO, [(-98, .012), (98, .012), (98, .052), (-98, .052)], w, lift=0.003, thick=0.007, bevel=0.003, step=0.016, line=0.24, shade=0.95)
        for d in (92, -92): disc(name('plate', f'bootdisc{s}', Lg, *PH2, 'commando'), seat(BO, d, .032, 0.006), [(0.021, 0), (0.021, 0.006), (0.016, 0.009)], w, seg=14, line=0.2)

# ================= THE ARMS =================
def arms():
    A = 'arms'; ALL = ('arc', 'captain', 'phase2')
    for s, x in SIDES:
        arm = f'arm{s}'
        # THE SHOULDER BELL: a dome over the joint, open toward the neck, its rim rounded and cut higher at front and back.
        # Its crown follows half the arm's swing and its rim all of it, so it lifts with the arm without biting the neck
        rows = [(0, .0, .0, .0, .0), (.02, .040, .034, .040, .030), (.05, .072, .060, .074, .05), (.09, .092, .076, .096, .06), (.135, .100, .083, .104, .066), (.19, .100, .083, .104, .066), (.25, .094, .078, .098, .062)]
        at = [(0, -.082), (.02, -.079), (.05, -.066), (.09, -.036), (.135, .006), (.19, .061), (.25, .121)]
        BL = Tube(J[f'{arm}.sh'] + V3(-0.004 * x, 0, 0), J[f'{arm}.el'] - J[f'{arm}.sh'], (0, 0, 1), (x, 0, 0), rows, 2.25, lambda d, t: -0.004 * bump(t - 0.205, 0.004), at)
        def bell_w(P, arm=arm):
            u = np.clip((J[f'{arm}.sh'][1] + 0.075 - P[:, 1]) / 0.13, 0, 1); return [{f'{arm}.shm': 1 - k, f'{arm}.up1': k} if 0 < k < 1 else {f'{arm}.up1' if k >= 1 else f'{arm}.shm': 1.0} for k in u]
        BELLS[s] = (BL, bell_w, rows, at)
        bell = [(-32, .10), (-24, .165), (0, .195), (45, .225), (90, .240), (135, .225), (180, .195), (204, .165), (212, .10), (180, .036), (90, .008), (0, .036)]
        plate(name('plate', f'bell{s}', A, *ALL), BL, rounded(bell, 0.02, m=BL.metric()), bell_w, lift=0.006, thick=0.013, bevel=0.005, step=0.014, line=0.42)
        film(name('grey', f'bellline{s}', A, *ALL), BL, stroke(BL, [(-14, .172), (30, .196), (90, .210), (150, .196), (194, .172)], 0.0045), bell_w, lift=0.0202, step=0.012)
        # the legion stripe down the outside of the bell and the bicep, as an ARC or a captain wears it
        if s == 'R': film(name('mark', f'bellstripe{s}', A, 'arc', 'captain'), BL, [(66, .058), (114, .058), (110, .200), (70, .200)], bell_w, lift=0.0206, step=0.014)
        # THE BICEP: a plain sleeve, a seam up its outside
        S, L = tube(arm, 'sh', BICEP, 2.25)
        m = lambda pts: [(d, t * L) for d, t in pts]; w = limb_share(f'{arm}.sh', 0.62)
        plate(name('plate', f'bicep{s}', A, *ALL, 'commando'), S, ring(m([(0, .47), (90, .42), (180, .46)]), m([(0, .775), (90, .80), (180, .80)])), w, lift=0.004, thick=0.011, step=0.018, line=0.36, closed=True)
        film(name('mark', f'bicepstripe{s}', A, 'arc', 'captain'), S, m([(68, .45), (112, .45), (110, .785), (70, .785)]), w, lift=0.0175, step=0.016)
        # THE GAUNTLET: from a peak behind the elbow to the wrist, thick over the forearm, a keypad on the right
        S, L = tube(arm, 'el', FORE, 2.35,
                    lambda d, y: -0.0045 * bump(y - 0.246, 0.004))
        m = lambda pts: [(d, t * L) for d, t in pts]; w = limb_share(f'{arm}.el', 0.6)
        plate(name('plate', f'gauntlet{s}', A, *ALL), S, ring(m([(-180, .06), (-100, .16), (0, .24), (60, .16), (120, .03), (150, .0), (180, .06)]), m([(0, .93), (90, .95), (180, .95)])), w, lift=0.004, thick=0.012, bevel=0.004, step=0.016, line=0.38, closed=True)
        film(name('grey', f'cuffline{s}', A, *ALL), S, ring([(0, .2435), (180, .2435)], [(0, .2485), (180, .2485)]), w, lift=0.0125, step=0.016, closed=True)
        film(name('mark', f'gauntletstripe{s}', A, 'arc', 'captain'), S, m([(112, .10), (150, .10), (146, .79), (120, .79)]), w, lift=0.0185, step=0.016)
        # what is fitted to it: buttons on the right, a grapple tube on an ARC's left
        M = seat(S, 62, .48 * L, 0.014)
        if s == 'R':
            box(name('plate', 'keypad', A, *ALL), M, (0.040, 0.088, 0.010), w, top=0.9, line=0.2)
            box(name('grey', 'keypadscreen', A, *ALL), shift(M, 0, 0.028, 0.009), (0.026, 0.017, 0.003), w, line=0, bevel=0)
            for i in range(6): box(name('grey', 'keys', A, *ALL), shift(M, -0.0075 + 0.015 * (i % 2), 0.007 - 0.014 * (i // 2), 0.009), (0.009, 0.009, 0.004), w, line=0, bevel=0)
        else:
            T0 = frame(S([[62, .26 * L]], 0.024)[0], V3(0, 0, 1), np.cross(S.ax, V3(0, 0, 1)), S.ax)
            disc(name('grey', 'grapple', A, 'arc'), T0, [(0.012, 0), (0.017, 0.004), (0.017, 0.088), (0.014, 0.092), (0.014, 0.112), (0.010, 0.113), (0.009, 0.104)], w, seg=14, line=0.2, shade=1.4)
        # the plate on the back of the hand
        wr = J[f'{arm}.wr']; H = Tube(wr, S.ax, (0, 0, 1), (x, 0, 0), [(0, .036, .030, .040, .03), (0.05, .044, .031, .046, .03), (0.10, .046, .031, .046, .03), (0.13, .044, .028, .044, .03)], 2.7)
        plate(name('plate', f'hand{s}', A, *ALL, 'commando'), H, rounded([(48, .020), (132, .020), (138, .070), (118, .098), (90, .108), (62, .098), (42, .070)], 0.008, m=H.metric()), rigid((f'{arm}.wr', 1)), lift=0.003, thick=0.009, step=0.014, line=0.24)
        if s == 'L':
            # THE PAULDRON over the left bell, in the legion colour: broad, panelled, edged in black
            for v, big in (('arc', 1.0), ('captain', 0.9)):
                P = Tube(BL.o, BL.ax, BL.fr, BL.sd, [(t, *(np.array(r) * (1.17 if t > .03 else 1.0) + (0.004 if t > .03 else 0))) for t, *r in rows] + [(.33, .124, .110, .128, .08)], 2.4, at=at + [(.33, .20)])
                lo = .30 if v == 'arc' else .225
                out = [(-40, .11), (-34, lo - .07), (0, lo - .035), (45, lo - .008), (90, lo), (135, lo - .008), (180, lo - .035), (214, lo - .07), (220, .11), (180, .036), (90, .006), (0, .036)]
                pw = lambda Q, f=bell_w: f(Q)
                plate(name('mark', 'pauldron', A, v), P, rounded(out, 0.02, m=P.metric()), pw, lift=0.012, thick=0.012, bevel=0.005, step=0.016, line=0.45)
                rim = [(d, t + 0.0) for d, t in out[1:8]]
                film(name('grey', 'pauldronrim', A, v), P, [(d, t - .001) for d, t in rim] + [(d, t - .019) for d, t in rim[::-1]], pw, lift=0.0246, step=0.014)
                for d in (42, 138): film(name('grey', 'pauldronrim', A, v), P, stroke(P, [(90 + (d - 90) * .55, .055), (90 + (d - 90) * .9, .13), (d, lo - .03)], 0.005), pw, lift=0.0246, step=0.014)

from helmets import helmets, phase1
from commando import commando
from options import options
trunk(); legs(); arms(); helmets(globals()); phase1(globals()); commando(globals())
CHESTFACE = Face(TRUNK); CHESTFACE.press = lambda x, y: 0.013 * smooth(-0.007, 0.007, y - 1.695) * smooth(1.915, 1.86, y)
options(globals())

# ---- the fit of the buckets: every helmet, and all that clips to it, drawn in round the head joint (side to side, up from
# the rim, front to back) ----
SLIM = tuple(float(x) for x in os.environ.get('SLIM', '0.86,0.97,0.92').split(',')); RIM = V3(0, 2.03 - 0.055, 0)
def slim(pieces):
    for p in pieces:
        if set(p.weight(p.v[:1])[0]) == {'head'}:
            p.v = RIM + (p.v - RIM) * SLIM; p.n = p.n / SLIM; p.n /= np.linalg.norm(p.n, axis=1)[:, None]

# (all of this only as the file's own script: ../prizes_trooper.py borrows the plates to lay its pieces on)
if __name__ == '__main__':
    detail_trooper.draw_all(dict(BODY=BODY, _bodyW=_bodyW))
    slim(PIECES)
    # ---- the painted shade in the creases: each look's plates darken each other ----
    if not os.environ.get('FAST'):
        wears = lambda p, v: v in p.name.split('__')[3].split('-')[1].split('+')
        # (a plate is shaded only by what is on over it in EVERY kit that wears it: the ARC's yoke never darkens a plain chest)
        KITS = ('arc', 'phase2', 'captain', 'commando', 'phase1'); groups = {}
        for p in PIECES:
            k = frozenset(v for v in KITS if wears(p, v))
            if k: groups.setdefault(k, []).append(p)
        groups = [(mine, [q for q in PIECES if all(wears(q, v) for v in k)]) for k, mine in groups.items()]
        groups = [([p for p in mine if not p.name.split('__')[2].startswith('shoe')], over) for mine, over in groups]   # (a shoe is too coarse to hold it: it smears)
        occlude(groups, BODY)
    tris = finish(rig, OUT); pack(OUT)
    for v in ('arc', 'phase2', 'captain', 'commando'): print(v, sum(t for n, t in tris.items() if v in n.split('__')[3].split('-')[1].split('+')))

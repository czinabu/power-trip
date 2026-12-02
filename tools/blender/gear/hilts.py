# POWER TRIP © 2026 Caleb Zinabu. All rights reserved. See LICENSE.
# THE SABER HILTS (model/hilt.js): each workbench part is its own gear (hilt-body-<id>, hilt-emitter-<id>,
# hilt-pommel-<id>), drawn in the part's own unscaled frame (hilt.js scales and places each piece). The fist closes at
# y 0 and the GRIP runs -0.17..+0.08 at no more than the old girth (radius 0.037) so the fingers close on it; the
# emitter fills +0.08..+0.17 (the blade leaves at 0.17), the pommel hangs below -0.17.
# Materials are the hilt's roles: metal, dark (its second metal), band (the lit accent), cloth; or 'leather'.
import math
from kit import Gear, box, lathe, prism, torus, cut, merge, place

LO, HI, EMIT = -0.17, 0.08, 0.17
N = 16

def body_apprentice():
    g = Gear('hilt-body-apprentice')
    # the steel tube: a lip at each end, a shallow channel down its back for the thumb
    t = lathe([(0.037, LO), (0.034, LO + 0.012), (0.0335, HI - 0.03), (0.036, HI - 0.018), (0.039, HI)], n=N)
    cut(t, box(0.016, 0.16, 0.02, pos=(0, -0.02, -0.038)))
    g(t, 'metal')
    # the leather wrap: six raised rounded rings, each a little torus
    for i in range(6): g(torus(0.0345, 0.0055, n=N, m=6, pos=(0, -0.135 + i * 0.03, 0)), 'leather')
    # the activator: a raised block on a collar plate, its switch in the dark metal
    g(box(0.03, 0.05, 0.012, pos=(0, 0.045, 0.034), bev=0.003), 'metal')
    g(box(0.016, 0.03, 0.012, pos=(0, 0.048, 0.042), bev=0.003), 'dark', False)

def emitter_plain():
    g = Gear('hilt-emitter-plain')
    e = lathe([(0.038, HI), (0.047, 0.1), (0.047, 0.112), (0.043, 0.118), (0.045, 0.15), (0.04, 0.16), (0.033, EMIT), (0.022, EMIT)], n=N)
    for i in range(6):   # heat slots round the head
        a = i * math.pi / 3
        cut(e, box(0.012, 0.024, 0.03, pos=(math.sin(a) * 0.046, 0.135, math.cos(a) * 0.046), rot=(0, a, 0)))
    g(e, 'metal')
    g(lathe([(0.02, EMIT - 0.01), (0.02, EMIT + 0.001)], n=12), 'dark', False)   # the dark emitter mouth

def pommel_cap():
    g = Gear('hilt-pommel-cap')
    g(lathe([(0.037, LO), (0.041, -0.2), (0.041, -0.215), (0.036, -0.232), (0.026, -0.245), (0.0, -0.247)], n=N, bev=0.002), 'metal')
    g(lathe([(0.042, -0.205), (0.042, -0.212)], n=N), 'dark', False)


def spin(count, fn, offset=0.0):
    """call fn(angle) round the hilt"""
    for i in range(count): fn(offset + i * 2 * math.pi / count)

def shard(w, h, d, pos, rot):
    """a pointed blade (a prong, a star ray): a flat diamond tapering to a tip at +y"""
    return place(prism([(-w/2, 0), (w/2, 0), (w * 0.3, h * 0.75), (0, h), (-w * 0.3, h * 0.75)], d, axis='z', bev=0.0015), pos, rot)

def activator(g, y=0.045, r=0.034, mat='dark', w=0.02, h=0.032):
    g(box(w + 0.008, h + 0.014, 0.01, pos=(0, y, r), bev=0.002), 'metal')
    g(box(w, h, 0.012, pos=(0, y, r + 0.006), bev=0.003), mat, False)

# ---------- BODIES ----------
def body_guardian():
    g = Gear('hilt-body-guardian')
    t = lathe([(0.04, LO), (0.04, HI)], n=8, phase=math.pi/8, bev=0.002)
    g(t, 'metal')
    for i in range(8): g(lathe([(0.0425, -0.155 + i * 0.03), (0.044, -0.151 + i * 0.03), (0.0425, -0.147 + i * 0.03)], n=8, phase=math.pi/8), 'dark', False)
    g(box(0.026, 0.03, 0.016, pos=(0, 0.05, 0.04), bev=0.003), 'accent', False)

def body_sentinel():
    g = Gear('hilt-body-sentinel')
    t = lathe([(0.032, LO), (0.032, HI)], n=N)
    spin(3, lambda a: cut(t, box(0.014, 0.19, 0.012, pos=(math.sin(a) * 0.032, -0.05, math.cos(a) * 0.032), rot=(0, a, 0))), math.pi/6)
    g(t, 'metal')
    spin(3, lambda a: g(box(0.01, 0.186, 0.008, pos=(math.sin(a) * 0.03, -0.05, math.cos(a) * 0.03), rot=(0, a, 0), bev=0.002), 'dark', False), math.pi/6)
    g(lathe([(0.036, LO), (0.037, LO + 0.004), (0.037, LO + 0.016), (0.035, LO + 0.02)], n=N), 'dark')
    g(lathe([(0.035, HI - 0.02), (0.038, HI - 0.016), (0.038, HI - 0.004), (0.037, HI)], n=N), 'dark')

def body_duelist():
    g = Gear('hilt-body-duelist')
    prof = [(0.038, LO), (0.034, -0.12), (0.029, -0.06), (0.034, 0.0), (0.039, HI)]
    t = lathe(prof, n=N)
    for i in range(5):
        y = -0.12 + i * 0.035
        cut(t, torus(0.029 + abs(y + 0.06) * 0.07 + 0.004, 0.0035, n=N, m=4, pos=(0, y, 0)))
    g(t, 'metal')
    activator(g, y=0.05, r=0.036)

def body_temple():
    g = Gear('hilt-body-temple')
    g(lathe([(0.035, LO), (0.035, HI)], n=N), 'metal')
    for y in (LO, -0.075, 0.0, HI - 0.016):
        g(lathe([(0.037, y), (0.039, y + 0.004), (0.039, y + 0.012), (0.037, y + 0.016)], n=N), 'trim', False)
    activator(g, y=0.04, r=0.034, mat='trim')

def body_exile():
    g = Gear('hilt-body-exile')
    g(lathe([(0.036, LO), (0.036, HI)], n=8, phase=math.pi/8), 'metal')
    for i in range(8): g(place(torus(0.037, 0.006, n=N, m=5), (0, -0.15 + i * 0.026, 0), (0.18, 0, 0.12)), 'cloth')
    g(place(prism([(0.0, 0.0), (0.012, -0.06), (0.002, -0.06)], 0.004, axis='x'), (0.0, -0.17, 0.038)), 'cloth', False)   # a loose tail
    activator(g, y=0.06, r=0.036)

def body_grandmaster():
    g = Gear('hilt-body-grandmaster')
    g(lathe([(0.037, LO), (0.034, -0.06), (0.038, HI)], n=12, phase=math.pi/12), 'metal')
    # the gold wire, wound up the grip in a true spiral
    for i in range(36):
        a = i * 0.35; y = -0.155 + i * 0.0063
        r = 0.0355 - 0.003 * max(0, 1 - abs(y + 0.06) / 0.1)
        g(place(box(0.012, 0.006, 0.006, bev=0.0), (math.sin(a) * r, y, math.cos(a) * r), (0, a + math.pi/2, 0.35)), 'dark', False)
    g(lathe([(0.04, -0.02), (0.043, -0.016), (0.043, -0.004), (0.04, 0.0)], n=12, phase=math.pi/12), 'dark')
    g(box(0.02, 0.024, 0.01, pos=(0, -0.01, 0.043), bev=0.003), 'band', False)

# ---------- EMITTERS ----------
def emitter_shroud():
    g = Gear('hilt-emitter-shroud')
    g(lathe([(0.04, HI), (0.043, 0.13), (0.035, EMIT), (0.022, EMIT)], n=N), 'metal')
    sh = lathe([(0.048, 0.09), (0.046, 0.15), (0.04, 0.2), (0.035, 0.205)], n=N, caps=True)
    cut(sh, lathe([(0.041, 0.08), (0.039, 0.15), (0.033, 0.21)], n=N), box(0.2, 0.2, 0.1, pos=(0, 0.15, 0.04)))
    g(sh, 'metal')
    g(lathe([(0.037, 0.16), (0.037, 0.168)], n=N), 'dark', False)
    g(lathe([(0.02, EMIT - 0.01), (0.02, EMIT + 0.001)], n=12), 'dark', False)

def emitter_crown():
    g = Gear('hilt-emitter-crown')
    g(lathe([(0.04, HI), (0.048, 0.115), (0.048, 0.125), (0.04, 0.135), (0.028, 0.14)], n=N, bev=0.001), 'metal')
    spin(4, lambda a: g(place(shard(0.024, 0.085, 0.012, (0, 0, 0), (0, 0, 0)), (math.sin(a) * 0.038, 0.115, math.cos(a) * 0.038), (math.cos(a) * 0.3, 0, -math.sin(a) * 0.3)), 'metal'), math.pi/4)

def emitter_bell():
    g = Gear('hilt-emitter-bell')
    b = lathe([(0.038, HI), (0.041, 0.11), (0.05, 0.14), (0.065, EMIT), (0.058, EMIT), (0.03, 0.145)], n=N, caps=False)
    g(b, 'metal')
    g(lathe([(0.03, 0.145), (0.03, 0.15), (0.0, 0.15)], n=N), 'dark', False)
    g(lathe([(0.05, 0.168), (0.05, 0.172)], n=N), 'dark', False)

def emitter_vented():
    g = Gear('hilt-emitter-vented')
    h = lathe([(0.043, HI), (0.043, EMIT - 0.01), (0.035, EMIT), (0.022, EMIT)], n=8, phase=math.pi/8, bev=0.002)
    spin(4, lambda a: cut(h, box(0.016, 0.05, 0.03, pos=(math.sin(a) * 0.043, 0.125, math.cos(a) * 0.043), rot=(0, a, 0))))
    g(h, 'metal')
    spin(4, lambda a: g(box(0.012, 0.046, 0.008, pos=(math.sin(a) * 0.036, 0.125, math.cos(a) * 0.036), rot=(0, a, 0)), 'gunDark', False))

def emitter_seeker():
    g = Gear('hilt-emitter-seeker')
    g(lathe([(0.039, HI), (0.04, 0.1), (0.04, 0.155), (0.035, EMIT), (0.022, EMIT)], n=N), 'metal')
    for y in (0.098, 0.14): g(lathe([(0.046, y), (0.048, y + 0.003), (0.048, y + 0.009), (0.046, y + 0.012)], n=N), 'dark')
    for sz in (-1, 1): g(box(0.022, 0.026, 0.012, pos=(0, 0.125, 0.04 * sz), bev=0.002), 'band', False)

def emitter_ascendant():
    g = Gear('hilt-emitter-ascendant')
    g(lathe([(0.039, HI), (0.045, 0.11), (0.042, 0.13), (0.032, EMIT), (0.022, EMIT)], n=N), 'metal')
    g(lathe([(0.047, 0.112), (0.047, 0.124)], n=N), 'band', False)
    spin(6, lambda a: g(place(shard(0.012, 0.1, 0.008, (0, 0, 0), (0, 0, 0)), (math.sin(a) * 0.044, 0.125, math.cos(a) * 0.044), (-math.cos(a) * 0.22, 0, math.sin(a) * 0.22)), 'dark'))

# ---------- POMMELS ----------
def pommel_ring():
    g = Gear('hilt-pommel-ring')
    g(lathe([(0.037, LO), (0.04, -0.2), (0.03, -0.215), (0.0, -0.216)], n=N, bev=0.001), 'metal')
    g(place(torus(0.024, 0.0065, n=16, m=6), (0, -0.24, 0), (0, 0, math.pi/2)), 'metal')

def pommel_flanged():
    g = Gear('hilt-pommel-flanged')
    g(lathe([(0.037, LO), (0.039, -0.2), (0.03, -0.235), (0.0, -0.236)], n=N), 'metal')
    spin(4, lambda a: g(place(prism([(-0.015, 0.0), (0.015, 0.0), (0.008, -0.06), (-0.004, -0.06)], 0.01, axis='z', bev=0.0015), (math.sin(a) * 0.045, -0.178, math.cos(a) * 0.045), (0, a + math.pi/2, 0)), 'metal'), math.pi/4)

def pommel_weighted():
    g = Gear('hilt-pommel-weighted')
    g(lathe([(0.037, LO), (0.028, -0.2)], n=N), 'metal')
    prof = [(math.sin(t) * 0.048, -0.235 - math.cos(t) * 0.048) for t in [i * math.pi / 8 for i in range(9)]]
    prof = [(max(r, 0.0), y) for r, y in reversed(prof)]
    g(lathe(prof, n=N), 'metal')
    g(lathe([(0.049, -0.237), (0.049, -0.233)], n=N), 'dark', False)

def pommel_spike():
    g = Gear('hilt-pommel-spike')
    g(lathe([(0.037, LO), (0.041, -0.2), (0.0, -0.285)], n=8, phase=math.pi/8, bev=0.001), 'metal')
    g(lathe([(0.042, -0.205), (0.042, -0.211)], n=8, phase=math.pi/8), 'dark', False)

def pommel_holocron():
    g = Gear('hilt-pommel-holocron')
    g(lathe([(0.037, LO), (0.029, -0.205)], n=N), 'metal')
    g(lathe([(0.036, -0.212), (0.036, -0.205)], n=N), 'dark', False)
    import bmesh
    from kit import _obj
    bm2 = bmesh.new()   # the little holocron: an octahedron set on its corner
    vs = [bm2.verts.new(v) for v in [(0.036, 0, 0), (-0.036, 0, 0), (0, 0.036, 0), (0, -0.036, 0), (0, 0, 0.036), (0, 0, -0.036)]]
    for f in [(0, 2, 4), (4, 2, 1), (1, 2, 5), (5, 2, 0), (4, 3, 0), (1, 3, 4), (5, 3, 1), (0, 3, 5)]: bm2.faces.new([vs[i] for i in f])
    bmesh.ops.recalc_face_normals(bm2, faces=bm2.faces)
    g(place(_obj(bm2, 'holo'), (0, -0.24, 0), (0, math.pi/4, 0)), 'band')

def pommel_starfall():
    g = Gear('hilt-pommel-starfall')
    g(lathe([(0.037, LO), (0.028, -0.2)], n=N), 'metal')
    g(lathe([(0.033, -0.207), (0.033, -0.2)], n=N), 'dark', False)
    spin(4, lambda a: g(place(shard(0.022, 0.06, 0.014, (0, 0, 0), (0, 0, 0)), (math.sin(a) * 0.02, -0.235, math.cos(a) * 0.02), (math.cos(a) * 1.57, 0, -math.sin(a) * 1.57)), 'band'))
    g(place(shard(0.024, 0.07, 0.016, (0, 0, 0), (0, 0, 0)), (0, -0.25, 0), (math.pi, 0, 0)), 'band')

ALL = [body_apprentice, body_guardian, body_sentinel, body_duelist, body_temple, body_exile, body_grandmaster,
       emitter_plain, emitter_shroud, emitter_crown, emitter_bell, emitter_vented, emitter_seeker, emitter_ascendant,
       pommel_cap, pommel_ring, pommel_flanged, pommel_weighted, pommel_spike, pommel_holocron, pommel_starfall]

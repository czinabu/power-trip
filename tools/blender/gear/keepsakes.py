# POWER TRIP © 2026 Caleb Zinabu. All rights reserved. See LICENSE.
# THE KEEPSAKES: what a story leaves in the hero's hands (src/data/keepsakes.js says which and why, src/world/keepsake-props.js
# stands them up). Written to a file of their own (GEAR_SET=keepsakes -> gear-keepsakes.glb). Each is modelled round its own
# middle and faces +z, about a hand's length in the world but drawn here near a helmet's size, so the ink line round it is a
# weapon's. The Jedi's own lightsaber and the small helmet off the throne aren't here: they are the game's own models.
import math, random
import bpy, bmesh
from mathutils import Vector, Matrix
from kit import Gear, box, lathe, prism, torus, cut, place, _obj
from prizes import sweep, arc, gem, ball
PI, TAU = math.pi, math.tau

def sheet(w, h, fn, nx=10, ny=12, t=0.004, edge=None):
    """a leaf of paper or foil: fn(u, v) gives its depth, edge(u) how far its top is torn down"""
    bm = bmesh.new(); F = []
    for s in (1, -1):
        G = []
        for j in range(ny + 1):
            row = []
            for i in range(nx + 1):
                u, v = i / nx * 2 - 1, j / ny * 2 - 1; y = v * h / 2
                if edge and j == ny: y -= edge(i)
                row.append(bm.verts.new((u * w / 2, y, fn(u, v) + s * t / 2)))
            G.append(row)
        F.append(G)
    for G, s in zip(F, (1, -1)):
        for j in range(ny):
            for i in range(nx):
                q = (G[j][i], G[j][i + 1], G[j + 1][i + 1], G[j + 1][i]); bm.faces.new(q if s > 0 else q[::-1])
    a, b = F; rim = [(j, 0) for j in range(ny + 1)] + [(ny, i) for i in range(1, nx + 1)] + [(j, nx) for j in range(ny - 1, -1, -1)] + [(0, i) for i in range(nx - 1, 0, -1)]
    for k in range(len(rim)):
        p, q = rim[k], rim[(k + 1) % len(rim)]; bm.faces.new((a[p[0]][p[1]], a[q[0]][q[1]], b[q[0]][q[1]], b[p[0]][p[1]]))
    bmesh.ops.recalc_face_normals(bm, faces=bm.faces)
    return _obj(bm, 'sheet')

def digits(g, text, x, y, z, h, mat, step=None, rot=0.0):
    """figures cut from seven bars each: a number stamped on a plate"""
    SEG = {'0': 'abcdef', '1': 'bc', '2': 'abged', '3': 'abgcd', '4': 'fgbc', '5': 'afgcd', '6': 'afgedc', '7': 'abc', '8': 'abcdefg', '9': 'abcdfg', '-': 'g'}
    w = h * 0.5; t = h * 0.15; step = step or w + t * 2.2
    for n, ch in enumerate(text):
        ox = x + (n - (len(text) - 1) / 2) * step
        if ch == ':':
            for s in (-1, 1): g(box(t, t, 0.006, pos=(ox, y + s * h * 0.2, z)), mat, False)
            continue
        for s in SEG[ch]:
            px, py, lx, ly = {'a': (0, h/2, w, t), 'd': (0, -h/2, w, t), 'g': (0, 0, w, t), 'b': (w/2, h/4, t, h/2), 'c': (w/2, -h/4, t, h/2), 'f': (-w/2, h/4, t, h/2), 'e': (-w/2, -h/4, t, h/2)}[s]
            g(box(lx, ly, 0.006, pos=(ox + px, y + py, z)), mat, False)

# ---------- THE JEDI ----------
def blade():
    """Ilsa's training blade: a plain school hilt, its grip bound in worn wrap, a brass limiter on the collar, her own red cord
    tied through the pommel ring"""
    g = Gear('keep-blade')
    g(lathe([(0.030, -0.170), (0.030, 0.070)], n=16), 'metal')
    for i in range(9): g(place(torus(0.0315, 0.0088, n=16, m=6), (0, -0.150 + i * 0.0205, 0), (0.14, 0, 0.06 * (-1) ** i)), 'leather', i % 2 == 0)
    g(lathe([(0.034, 0.045), (0.043, 0.052), (0.043, 0.082), (0.036, 0.092)], n=16), 'trim')
    g(lathe([(0.018, 0), (0.022, 0.004), (0.022, 0.016), (0.012, 0.022)], n=12, pos=(0, 0.067, 0.040), rot=(PI / 2, 0, 0)), 'dark')
    g(box(0.006, 0.022, 0.008, pos=(0.004, 0.071, 0.061), rot=(0, 0, -0.6)), 'mark', False)
    e = lathe([(0.034, 0.090), (0.040, 0.100), (0.040, 0.150), (0.034, 0.168), (0.022, 0.168), (0.022, 0.150)], n=16)
    for i in range(6): a = i / 6 * TAU; cut(e, box(0.010, 0.030, 0.030, pos=(math.sin(a) * 0.040, 0.126, math.cos(a) * 0.040), rot=(0, a, 0)))
    g(e, 'metal'); g(lathe([(0.021, 0.150), (0.021, 0.152)], n=12), 'dark', False)
    g(lathe([(0.032, -0.168), (0.038, -0.174), (0.038, -0.192), (0.026, -0.204), (0.0, -0.206)], n=16), 'metal')
    g(place(torus(0.017, 0.0048, n=14, m=6), (0, -0.219, 0), (PI / 2, 0, 0)), 'trim')
    for s in (-1, 1): g(sweep(arc((0, -0.232, 0.004), (0.05 * s, -0.25, 0.02), (0.036 * s, -0.330 + 0.02 * s, 0.012)), [0.0052] * 7 + [0.009], m=6), 'mark')
    g(ball(0.0125, (0, -0.236, 0.004), n=8, k=5), 'mark')

def page():
    """a leaf of the Ledger of Names, torn out at the spine: names in two columns, the burn at one corner"""
    g = Gear('keep-page'); R = random.Random(5); tear = [R.uniform(0, 0.022) for _ in range(13)]
    fn = lambda u, v: 0.030 * u * u - 0.020 * v * u + 0.012 * math.sin(v * 2.2)
    g(sheet(0.270, 0.360, fn, nx=12, ny=12, edge=lambda i: tear[i]), 'paper')
    for c in (-1, 1):
        for k in range(8):
            y = 0.118 - k * 0.034; w = 0.060 + R.uniform(0, 0.034); x = c * 0.064 - 0.047 + w / 2; u, v = x / 0.135, y / 0.18
            if c > 0 and k > 5: continue
            g(box(w, 0.0075, 0.003, pos=(x, y, fn(u, v) + 0.0032), rot=(-(0.0264 * math.cos(v * 2.2) - 0.02 * u) / 0.18, -(0.060 * u - 0.02 * v) / 0.135, 0)), 'ink', False)
    g(box(0.150, 0.011, 0.003, pos=(-0.018, 0.146, fn(-0.1, 0.8) + 0.004), rot=(0.05, 0.05, 0)), 'mark', False)
    char = sheet(0.092, 0.074, lambda u, v: fn((0.092 + u * 0.046) / 0.135, (-0.146 + v * 0.037) / 0.18), nx=8, ny=5, t=0.007, edge=lambda i: [0.050, 0.040, 0.043, 0.026, 0.030, 0.012, 0.016, 0.004, 0.0][i])
    g(place(char, (0.092, -0.146, 0)), 'ink', False)

def corner():
    """what the fire left of the Ledger: one brass corner of its cover, and the burnt edges of the leaves it held"""
    g = Gear('keep-corner'); R = random.Random(9)
    def slab(k, z, t, mat, ol=True):
        pts = [(-0.150, -0.165), (0.135 - R.uniform(0, 0.012), -0.165)]
        n = 13
        for i in range(n + 1):
            a = i / n; r = k * (0.292 + 0.017 * math.sin(i * 1.9 + z * 40) + R.uniform(-0.009, 0.009)); an = a * PI / 2
            pts.append((-0.150 + math.cos(an) * r, -0.165 + math.sin(an) * r * 1.08))
        pts.append((-0.150, -0.165 + k * 0.30))
        q = [pts[0]] + pts[2:-1]
        g(prism(q, t, pos=(0, 0, z), axis='z'), mat, ol)
    slab(1.0, -0.036, 0.016, 'leather')
    for i in range(5): slab(0.93 - 0.035 * (i % 3), -0.020 + i * 0.011, 0.0075, 'ink' if i % 2 else 'paper', False)
    slab(0.90, 0.036, 0.014, 'leather')
    for z in (0.047, -0.047):
        g(prism([(-0.158, -0.173), (0.016, -0.173), (-0.022, -0.128), (-0.092, -0.106), (-0.116, -0.040), (-0.158, 0.004)], 0.010, pos=(0, 0, z), axis='z', bev=0.003), 'trim')
    g(box(0.012, 0.176, 0.100, pos=(-0.158, -0.085, 0), bev=0.003), 'trim'); g(box(0.176, 0.012, 0.100, pos=(-0.071, -0.173, 0), bev=0.003), 'trim')
    for x, y in ((-0.140, -0.150), (-0.140, -0.040), (-0.030, -0.155)): g(ball(0.0085, (x, y, 0.053), n=8, k=4), 'metal', False)
    g(place(torus(0.022, 0.004, n=14, m=5), (-0.108, -0.126, 0.053), (PI / 2, 0, 0)), 'metal', False)

def doll():
    """a loth-cat somebody sewed out of a prisoner's blanket: one ear mended, one button eye, a tail of cord"""
    g = Gear('keep-doll')
    g(lathe([(0.0, -0.170), (0.055, -0.164), (0.078, -0.120), (0.070, -0.050), (0.044, 0.000), (0.0, 0.006)], n=12, sx=1.05), 'cloth')
    g(lathe([(0.0, -0.030), (0.060, -0.022), (0.098, 0.022), (0.100, 0.062), (0.066, 0.104), (0.0, 0.114)], n=12, sx=1.12), 'cloth')
    for s in (-1, 1):
        g(place(prism([(-0.040, 0.0), (0.036, 0.0), (0.012 * s, 0.096)], 0.024, axis='z', bev=0.006), (0.068 * s, 0.070, 0), (0, 0, -0.42 * s)), 'cloth' if s < 0 else 'patch')
        g(place(prism([(-0.022, 0.0), (0.020, 0.0), (0.007 * s, 0.058)], 0.006, axis='z'), (0.068 * s, 0.080, 0.013), (0, 0, -0.42 * s)), 'patch' if s < 0 else 'cloth', False)
        g(sweep([(0.062 * s, -0.030, 0.012), (0.106 * s, -0.062, 0.036), (0.112 * s, -0.098, 0.048)], [0.021, 0.024, 0.020], m=8), 'cloth')
        g(sweep([(0.040 * s, -0.140, 0.026), (0.058 * s, -0.158, 0.080), (0.060 * s, -0.150, 0.116)], [0.028, 0.030, 0.024], m=8), 'cloth')
        for k in range(2): g(sweep([(0.034 * s, 0.026 - k * 0.012, 0.090), (0.072 * s, 0.030 - k * 0.020, 0.080), (0.118 * s, 0.034 - k * 0.030, 0.050)], 0.0022, m=4), 'ink', False)
    g(lathe([(0.019, 0), (0.021, 0.003), (0.021, 0.008), (0.015, 0.011)], n=12, pos=(-0.040, 0.050, 0.090), rot=(PI / 2, -0.35, 0)), 'ink', False)      # the button
    for a in (0.7, -0.7): g(place(box(0.032, 0.006, 0.006), (0.042, 0.050, 0.091), (0, 0.38, a)), 'ink', False)                          # and the crossed stitch for the other
    g(ball(0.010, (0, 0.026, 0.103), n=8, k=4), 'mark', False)
    g(place(box(0.046, 0.040, 0.007, bev=0.004), (0.014, -0.092, 0.075), (0.10, 0.10, 0.22)), 'patch', False)
    for s in (-1, 1): g(place(box(0.005, 0.014, 0.006), (0.014 + s * 0.022, -0.092, 0.079), (0.10, 0.10, 0.22 + PI / 2)), 'ink', False)
    g(sweep(arc((0, -0.140, -0.060), (0.10, -0.170, -0.130), (0.130, -0.060, -0.080), 9), [0.015] * 8 + [0.011], m=6), 'patch')
    g(lathe([(0.052, -0.006), (0.056, 0.000), (0.052, 0.006)], n=12, sx=1.05), 'mark', False)

def clasp():
    """the clasp of Vael's cloak: two wings round a rising sun, in old bronze, its pin torn out and one edge scorched"""
    g = Gear('keep-clasp')
    d = lathe([(0.150, -0.014), (0.156, -0.006), (0.156, 0.008), (0.144, 0.016), (0.0, 0.016)], n=32, axis='z')
    g(d, 'trim')
    g(torus(0.140, 0.010, n=32, m=6, pos=(0, 0, 0.018), rot=(PI / 2, 0, 0)), 'trim')
    g(lathe([(0.122, 0.0), (0.122, 0.004), (0.0, 0.004)], n=28, axis='z', pos=(0, 0, 0.016)), 'dark', False)
    for s in (-1, 1):
        for k in range(4):   # the wings: four feathers a side, laid one over the next
            a = 0.30 + k * 0.38; L = 0.112 - k * 0.011
            g(place(prism([(-0.013, 0.0), (0.013, 0.0), (0.017, L * 0.55), (0.0, L), (-0.012, L * 0.6)], 0.012, axis='z', bev=0.003), (0.012 * s, -0.052, 0.026 + 0.002 * k), (0, 0, -a * s)), 'trim', False)
    for i in range(7): a = (i - 3) * 0.23; g(place(prism([(-0.006, 0.0), (0.006, 0.0), (0.0, 0.060)], 0.010, axis='z'), (math.sin(a) * 0.026, -0.020 + math.cos(a) * 0.026, 0.028), (0, 0, -a)), 'glint', False)
    g(ball(0.024, (0, -0.020, 0.026), n=12, k=6), 'mark', False)
    for s in (-1, 1): g(box(0.030, 0.050, 0.020, pos=(0.160 * s, 0, 0), bev=0.005), 'trim')
    g(torus(0.022, 0.006, n=14, m=6, pos=(-0.186, 0, 0), rot=(PI / 2, 0, 0)), 'metal')
    g(sweep([(0.172, 0.0, 0.0), (0.196, -0.012, 0.010), (0.206, -0.044, 0.026)], [0.0065, 0.006, 0.003], m=6), 'metal')   # the torn pin
    g(prism([(0.050, -0.142), (0.108, -0.106), (0.146, -0.042), (0.104, -0.060), (0.076, -0.094)], 0.004, pos=(0, 0, 0.0265), axis='z'), 'ink', False)

def crystal():
    """Ilsa's crystal, out of the blade she gave up: it bled red for years, and it is clearing from one end"""
    g = Gear('keep-crystal')
    def shard(w, h, pos, rot, mat, n=6, ol=False):
        b = lathe([(0.0, -h / 2), (w * 0.62, -h * 0.34), (w, -h * 0.06), (w * 0.92, h * 0.22), (0.0, h / 2)], n=n, phase=0.3); g(place(b, pos, rot), mat, ol)
    shard(0.050, 0.200, (0, -0.030, 0), (0, 0, 0.06), 'kyber'); 
    b = lathe([(0.047, 0.012), (0.040, 0.060), (0.0, 0.122)], n=6, phase=0.3); g(place(b, (-0.003, -0.006, 0), (0, 0, 0.06)), 'clear', False)
    shard(0.024, 0.110, (0.048, -0.066, 0.016), (0.10, 0.4, -0.42), 'kyber2'); shard(0.020, 0.090, (-0.046, -0.074, 0.010), (0.10, 0.2, 0.50), 'kyber2')
    # the cradle: three bent wires on a turned foot
    for i in range(3):
        a = i / 3 * TAU + 0.5; s, c = math.sin(a), math.cos(a)
        g(sweep([(s * 0.030, -0.160, c * 0.030), (s * 0.084, -0.110, c * 0.084), (s * 0.078, -0.040, c * 0.078), (s * 0.052, 0.004, c * 0.052)], [0.008, 0.007, 0.006, 0.0045], m=6), 'trim')
    g(lathe([(0.066, -0.190), (0.070, -0.184), (0.056, -0.168), (0.030, -0.158), (0.0, -0.158)], n=18), 'metal')

def redhilt():
    """the hilt she wore under the mask: an Inquisitor's, half its ring guard gone, its mouth burnt out"""
    g = Gear('keep-redhilt')
    g(lathe([(0.026, -0.150), (0.030, -0.140), (0.030, 0.120), (0.034, 0.126), (0.034, 0.150), (0.024, 0.158)], n=12, phase=PI / 12), 'dark')
    for i in range(6): g(lathe([(0.031, -0.118 + i * 0.026), (0.035, -0.113 + i * 0.026), (0.031, -0.108 + i * 0.026)], n=12, phase=PI / 12), 'metal', False)
    ring = torus(0.128, 0.0125, n=20, m=6, arc=PI * 1.18); g(place(ring, (0, 0.040, 0), (PI / 2, 0, 0)), 'metal')
    g(place(torus(0.128, 0.0045, n=20, m=5, arc=PI * 1.10), (0, 0.040, 0.013), (PI / 2, 0, 0)), 'mark', False)
    g(box(0.210, 0.022, 0.020, pos=(0.0, 0.040, 0), bev=0.005), 'dark')
    g(box(0.018, 0.040, 0.012, pos=(0, 0.080, 0.032), bev=0.003), 'mark', False)
    g(lathe([(0.030, -0.148), (0.036, -0.156), (0.036, -0.172), (0.014, -0.196), (0.0, -0.198)], n=12), 'metal')
    for i, h in enumerate((0.022, 0.012, 0.030, 0.016)): a = i / 4 * TAU + 0.4; g(place(prism([(-0.010, 0), (0.010, 0), (0.002, h)], 0.006, axis='z'), (math.sin(a) * 0.027, 0.154, math.cos(a) * 0.027), (0, a, 0)), 'ink', False)

# ---------- THE MANDALORIAN ----------
def plate():
    """the number plate off the freighter's locker: buckled by the fire, and three small dents low down, knocked from the inside"""
    g = Gear('keep-plate')
    fn = lambda u, v: 0.020 * u * v + 0.016 * max(0, u - 0.35) ** 2 * 6 - 0.010 * v * v
    g(sheet(0.330, 0.230, fn, nx=10, ny=8, t=0.012), 'steel')
    for s in (-1, 1):
        for t in (-1, 1):
            u, v = s * 0.86, t * 0.80; z = fn(u, v) + 0.006
            if (s, t) == (1, 1): g(lathe([(0.012, 0), (0.012, 0.002)], n=10, pos=(u * 0.165, v * 0.115, z), rot=(PI / 2, 0, 0)), 'ink', False)   # one rivet gone
            else: g(ball(0.0125, (u * 0.165, v * 0.115, z), n=10, k=4), 'metal')
    digits(g, '11', -0.055, 0.026, fn(-0.3, 0.2) + 0.008, 0.096, 'mark', step=0.070)
    g(box(0.076, 0.012, 0.005, pos=(0.062, 0.058, fn(0.4, 0.5) + 0.009)), 'dark', False); g(box(0.056, 0.012, 0.005, pos=(0.052, 0.034, fn(0.35, 0.3) + 0.009)), 'dark', False)
    for i in range(3):    # (three at a time, as he knocks: data/rook.js KNOCK)
        x, y = 0.028 + i * 0.042, -0.052 + 0.007 * (i % 2); z = fn(x / 0.165, y / 0.115) + 0.006
        g(lathe([(0.0175, 0.0), (0.0145, 0.0045), (0.0105, 0.0035)], n=14, pos=(x, y, z), rot=(PI / 2, 0, 0), caps=False), 'steel', False); g(lathe([(0.0125, 0.0), (0.0125, 0.0030)], n=12, pos=(x, y, z), rot=(PI / 2, 0, 0)), 'dark', False)
    g(prism([(-0.168, -0.118), (-0.086, -0.118), (-0.104, -0.088), (-0.132, -0.082), (-0.150, -0.050), (-0.168, -0.044)], 0.004, pos=(0, 0, fn(-0.8, -0.8) + 0.010), axis='z'), 'ink', False)

def puck():
    """a guild puck, the last one Ossik ever slid across a table: its light still on"""
    g = Gear('keep-puck'); T = lambda ob: place(ob, (0, 0, 0), (PI / 2 - 0.0, 0, 0))
    g(T(lathe([(0.112, -0.034), (0.128, -0.026), (0.132, 0.0), (0.128, 0.018), (0.108, 0.030), (0.092, 0.030)], n=28)), 'dark')
    g(T(lathe([(0.094, 0.024), (0.102, 0.034), (0.092, 0.038), (0.084, 0.030)], n=28, caps=False)), 'metal', False)
    g(T(lathe([(0.084, 0.026), (0.040, 0.036), (0.0, 0.038)], n=24)), 'glow', False)
    for i in range(6): a = i / 6 * TAU; g(T(place(box(0.036, 0.016, 0.018, bev=0.004), (math.sin(a) * 0.126, -0.004, math.cos(a) * 0.126), (0, a, 0))), 'metal')
    # the face of the mark, as a puck draws one: a hood and two eyes
    for ob in (prism([(-0.040, -0.044), (0.040, -0.044), (0.046, 0.010), (0.0, 0.056), (-0.046, 0.010)], 0.006, pos=(0, 0, 0.040), axis='z'),): g(ob, 'dark', False)
    for s in (-1, 1): g(box(0.018, 0.007, 0.006, pos=(0.016 * s, 0.002, 0.045), rot=(0, 0, 0.18 * s)), 'glow', False)

def horn():
    """the Houndmaster's horn: a beast's, banded in iron, a pelt cord to wear it by"""
    g = Gear('keep-horn')
    pts = arc((-0.150, 0.070, 0), (-0.020, -0.170, 0), (0.165, 0.060, 0), 13); R = [0.013 + 0.044 * (i / 12) ** 1.35 for i in range(13)]
    g(sweep(pts, R, m=12), 'bone')
    def ring(k, r, w, mat='metal', ol=True):
        p, q = Vector(pts[k]), Vector(pts[min(k + 1, 12)]) - Vector(pts[max(k - 1, 0)]); an = math.atan2(q.y, q.x) - PI / 2
        g(place(lathe([(r, -w), (r + 0.005, -w + 0.004), (r + 0.005, w - 0.004), (r, w)], n=14), tuple(p), (0, 0, an)), mat, ol)
    ring(1, 0.018, 0.012); ring(4, 0.025, 0.007, 'metal', False); ring(8, 0.041, 0.009); ring(12, 0.057, 0.012)
    p, q = Vector(pts[12]), Vector(pts[12]) - Vector(pts[11]); an = math.atan2(q.y, q.x) - PI / 2
    g(place(lathe([(0.047, 0.0125), (0.047, 0.0135)], n=14), tuple(p), (0, 0, an)), 'ink', False)
    for k in (5, 6, 7): ring(k, R[k] + 0.0005, 0.0022, 'ink', False)                              # cuts: a tally
    g(sweep(arc(tuple(pts[1]), (-0.02, 0.300, 0.03), tuple(pts[8]), 12), 0.0058, m=6), 'strap')
    for x, k in ((-0.006, 1), (0.0, 8)):
        b = Vector(pts[k]); g(place(prism([(-0.013, 0.0), (0.013, 0.0), (0.004, -0.076), (-0.007, -0.070)], 0.007, axis='z'), (b.x + x, b.y - 0.012, 0.030), (0.2, 0, 0.1 - x * 9)), 'mark', False)

def hammer():
    """a forge hammer from Caldus, its handle wound in somebody's own cloth: the smith you cut loose first left it on the ramp"""
    g = Gear('keep-hammer')
    g(sweep([(0, -0.200, 0), (0, -0.080, 0.004), (0, 0.060, 0.0), (0, 0.150, 0)], [0.0185, 0.0165, 0.0160, 0.0175], m=10), 'wood')
    for i in range(7): g(place(torus(0.0195, 0.0062, n=12, m=5), (0, -0.172 + i * 0.0145, 0), (0.16 * (-1) ** i, 0, 0.10)), 'cloth', i % 3 == 0)
    g(sweep([(0.017, -0.090, 0.010), (0.034, -0.120, 0.020), (0.030, -0.160, 0.024)], [0.006, 0.008, 0.006], m=5, flat=0.5), 'cloth', False)
    h = prism([(-0.108, 0.078), (-0.112, 0.090), (-0.112, 0.152), (-0.108, 0.164), (-0.052, 0.158), (0.052, 0.158), (0.120, 0.126), (0.120, 0.114), (0.052, 0.084), (-0.052, 0.084)], 0.074, axis='z', bev=0.006)
    g(h, 'steel')
    g(box(0.012, 0.094, 0.082, pos=(-0.106, 0.121, 0), bev=0.004), 'metal')
    for s in (-1, 1): g(place(torus(0.019, 0.0032, n=14, m=5), (0, 0.121, 0.0385 * s), (PI / 2, 0, 0)), 'mark', False)
    g(box(0.030, 0.014, 0.034, pos=(0, 0.162, 0), bev=0.003), 'metal', False)

def mould():
    """one half of a mould from the meltworks: the hollow of a helmet for a child of six, frost still in the grain"""
    g = Gear('keep-mould')
    b = box(0.290, 0.330, 0.110, pos=(0, 0, -0.030), bev=0.010)
    helm = [(0.080, -0.110), (0.086, -0.100), (0.088, -0.010), (0.080, 0.050), (0.052, 0.098), (0.0, 0.114)]
    cut(b, lathe(helm, n=20, pos=(0, 0, 0.026)))
    g(b, 'sand')
    # the visor's T stands up out of the hollow, where the metal must not run
    zf = lambda x: -0.056 + 0.0
    for s in (-1, 1): g(sweep([(0.004 * s, 0.006, -0.060), (0.040 * s, 0.006, -0.049), (0.070 * s, 0.006, -0.026)], [0.014, 0.014, 0.011], m=6), 'dark', False)
    g(box(0.026, 0.092, 0.018, pos=(0, -0.052, -0.056), bev=0.003), 'dark', False)
    edge = [(-r, y) for r, y in helm] + [(r, y) for r, y in reversed(helm)][1:]
    g(sweep([(x * 1.015, y * 1.015 + 0.001, 0.025) for x, y in edge], 0.0042, m=5), 'dark', False)          # soot, where the two halves met
    for x in (-0.118, 0.118):
        for y in (-0.135, 0.135): g(lathe([(0.012, 0), (0.012, 0.016), (0.009, 0.020)], n=10, pos=(x, y, 0.022), rot=(PI / 2, 0, 0)), 'dark', False)
    cx = prism([(-0.022, 0.0), (0.022, 0.0), (0.012, -0.060), (-0.012, -0.060)], 0.020, pos=(0, 0.166, 0.020), axis='z'); g(cx, 'dark', False)    # the pour
    g(box(0.306, 0.024, 0.122, pos=(0, -0.090, -0.030), bev=0.005), 'steel'); g(box(0.306, 0.024, 0.122, pos=(0, 0.118, -0.030), bev=0.005), 'steel')
    digits(g, '06', 0.108, -0.045, 0.027, 0.030, 'mark')
    # (the strap must not cross the hollow's face: it is cut back to the block's two edges in front)

def eye():
    """VX-7's eye: the optic that counted eleven foundlings, prised out of its housing with the wires still on"""
    g = Gear('keep-eye'); A = lambda ob: place(ob, (0, 0.020, 0), (0, 0, 0))
    g(A(lathe([(0.066, -0.080), (0.074, -0.066), (0.074, -0.020), (0.092, -0.006), (0.096, 0.020), (0.088, 0.034), (0.070, 0.034)], n=24, axis='z')), 'dark')
    g(A(lathe([(0.072, 0.030), (0.080, 0.042), (0.070, 0.046), (0.062, 0.034)], n=24, axis='z', caps=False)), 'metal', False)
    for i in range(3): r = 0.060 - i * 0.012; g(A(torus(r, 0.0035, n=20, m=5, pos=(0, 0, 0.036 + i * 0.003), rot=(PI / 2, 0, 0))), 'metal', False)
    g(A(lathe([(0.060, 0.028), (0.040, 0.038), (0.024, 0.044), (0.0, 0.046)], n=20, axis='z')), 'lens', False)
    g(A(ball(0.018, (0, 0, 0.042), n=12, k=6)), 'glow', False)
    for i in range(8): a = i / 8 * TAU; g(A(box(0.012, 0.018, 0.034, pos=(math.sin(a) * 0.094, math.cos(a) * 0.094, 0.006), rot=(0, 0, -a), bev=0.003)), 'metal', i % 2 == 0)
    # the jagged plate it was torn out with
    g(A(prism([(-0.120, 0.050), (-0.070, 0.108), (0.020, 0.124), (0.060, 0.096), (0.126, 0.066), (0.104, 0.010), (0.132, -0.040), (0.070, -0.070), (0.034, -0.112), (-0.046, -0.094), (-0.100, -0.080), (-0.092, -0.020)], 0.014, pos=(0, 0, -0.026), axis='z', bev=0.003)), 'steel')
    W = [((-0.030, -0.030, -0.076), (-0.060, -0.110, -0.080), (-0.036, -0.190, -0.020)), ((0.010, -0.040, -0.076), (0.020, -0.130, -0.100), (0.014, -0.212, -0.010)), ((0.036, -0.020, -0.076), (0.090, -0.100, -0.080), (0.058, -0.176, 0.010))]
    for k, (p, q, r) in enumerate(W): g(sweep(arc(p, q, r, 9), 0.0068, m=6), ('mark', 'strap', 'dark')[k]); g(ball(0.0062, r, n=6, k=4), 'glint', False)

# ---------- THE TROOPER ----------
def comm():
    """the comm you were wearing when the order came: its face cracked across, its clock stopped at midnight"""
    g = Gear('keep-comm')
    g(box(0.180, 0.250, 0.056, bev=0.014, segs=2), 'plate')
    g(box(0.192, 0.034, 0.066, pos=(0, -0.096, 0), bev=0.008), 'grey')
    g(box(0.146, 0.096, 0.010, pos=(0, 0.056, 0.028), bev=0.004), 'grey', False); g(box(0.130, 0.080, 0.006, pos=(0, 0.056, 0.033)), 'glass', False)
    digits(g, '00:00', 0, 0.056, 0.038, 0.040, 'glow', step=0.0265)
    for i in range(5): g(box(0.090, 0.006, 0.006, pos=(-0.020, -0.012 - i * 0.012, 0.029)), 'grey', False)
    g(lathe([(0.014, 0), (0.016, 0.003), (0.016, 0.008), (0.010, 0.011)], n=12, pos=(0.058, -0.036, 0.027), rot=(PI / 2, 0, 0)), 'mark', False)
    for a, b in (((-0.066, 0.088), (-0.010, 0.062)), ((-0.010, 0.062), (0.020, 0.074)), ((-0.010, 0.062), (0.012, 0.018)), ((0.012, 0.018), (0.058, 0.020))):
        dx, dy = b[0] - a[0], b[1] - a[1]; g(place(box(math.hypot(dx, dy), 0.0028, 0.003), ((a[0] + b[0]) / 2, (a[1] + b[1]) / 2, 0.0425), (0, 0, math.atan2(dy, dx))), 'crack', False)
    g(lathe([(0.012, 0.120), (0.012, 0.146), (0.0065, 0.152), (0.0065, 0.236), (0.009, 0.240), (0.0, 0.250)], n=10, pos=(0.062, 0, -0.004)), 'grey')
    g(prism([(-0.090, 0.126), (-0.040, 0.126), (-0.090, 0.092)], 0.003, pos=(0, 0, 0.0285), axis='z'), 'mark', False)

def ration():
    """the ration bar Vant owes Brisk: opened, one bite gone, folded shut again and never finished"""
    g = Gear('keep-ration')
    g(box(0.110, 0.250, 0.046, pos=(0, -0.045, 0), bev=0.010, segs=2), 'grey')
    g(box(0.116, 0.092, 0.052, pos=(0, -0.060, 0), bev=0.010), 'mark')
    g(place(prism([(-0.055 + i * 0.011, (0.014 if i % 2 else 0.0)) for i in range(11)] + [(0.055, -0.026), (-0.055, -0.026)], 0.010, axis='z'), (0, -0.182, 0), (0, 0, PI)), 'grey', False)
    bar = box(0.092, 0.092, 0.036, pos=(0, 0.116, 0), bev=0.006)
    cut(bar, lathe([(0.026, -0.05), (0.026, 0.05)], n=12, axis='z', pos=(0.022, 0.166, 0)), lathe([(0.020, -0.05), (0.020, 0.05)], n=12, axis='z', pos=(0.052, 0.146, 0)), lathe([(0.018, -0.05), (0.018, 0.05)], n=12, axis='z', pos=(-0.008, 0.172, 0)))
    g(bar, 'wood')
    R = random.Random(3)
    for i in range(9): g(ball(0.0055, (R.uniform(-0.036, 0.030), R.uniform(0.084, 0.126), 0.0175), n=6, k=3), 'crumb', False)
    for i in range(7):    # the foil torn open round it
        x = -0.051 + i * 0.017; h = 0.030 + 0.016 * (i * 7 % 3); s = 1 if i % 2 else -1
        for z in (-1, 1): g(place(prism([(-0.010, 0.0), (0.010, 0.0), (0.004 * s, h)], 0.003, axis='z'), (x, 0.066, z * 0.022), (0.34 * z, 0, 0)), 'foil', False)
    digits(g, '7714', 0, -0.060, 0.029, 0.034, 'plate')
    g(box(0.086, 0.006, 0.004, pos=(0, -0.090, 0.028)), 'plate', False); g(box(0.086, 0.006, 0.004, pos=(0, -0.030, 0.028)), 'plate', False)

def chip():
    """the Marshal's control chip on a surgeon's clamp: a wafer in a ring of its own leads"""
    g = Gear('keep-chip')
    g(box(0.128, 0.128, 0.020, pos=(0, 0.046, 0), bev=0.006), 'wafer'); g(box(0.092, 0.092, 0.012, pos=(0, 0.046, 0.010), bev=0.004), 'dark', False)
    for i in range(3): g(box(0.076 - i * 0.018, 0.0055, 0.004, pos=(-0.008 + i * 0.007, 0.022 + i * 0.020, 0.0175)), 'trim', False)
    g(ball(0.0135, (0.026, 0.076, 0.016), n=10, k=5), 'glow', False)
    for s in (-1, 1):
        for i in range(4):
            y = 0.046 + (i - 1.5) * 0.028
            g(sweep([(0.062 * s, y, 0), (0.088 * s, y + 0.004, 0.004), (0.104 * s, y - 0.014, 0.012 + 0.004 * i)], [0.0045, 0.0042, 0.0022], m=5), 'trim', False)
    g(sweep([(0.010, 0.108, 0), (0.024, 0.140, -0.004), (0.006, 0.168, 0.004)], [0.0055, 0.005, 0.0022], m=5), 'trim', False)
    # the clamp
    for s in (-1, 1): g(sweep([(0.012 * s, -0.150, 0), (0.044 * s, -0.110, 0), (0.044 * s, -0.052, 0), (0.026 * s, -0.012, 0)], [0.010, 0.009, 0.008, 0.007], m=8), 'metal')
    for s in (-1, 1): g(box(0.026, 0.018, 0.036, pos=(0.028 * s, -0.012, 0), bev=0.004), 'metal')
    g(lathe([(0.076, -0.196), (0.080, -0.190), (0.074, -0.172), (0.024, -0.160), (0.018, -0.146), (0.0, -0.146)], n=20), 'plate')
    g(lathe([(0.0805, -0.186), (0.0805, -0.180)], n=20), 'mark', False)

def podplate():
    """the plate off the pod you were grown in: a batch, a number, and nothing else"""
    g = Gear('keep-podplate')
    P = [(-0.170, -0.060), (-0.170, 0.060), (-0.120, 0.112), (0.120, 0.112), (0.170, 0.060), (0.170, -0.060), (0.120, -0.112), (-0.120, -0.112)]
    g(prism(P, 0.020, axis='z', bev=0.006), 'plate')
    g(prism([(x * 0.86, y * 0.82) for x, y in P], 0.008, pos=(0, 0, 0.011), axis='z', bev=0.002), 'grey', False)
    digits(g, '0452', 0.0, 0.020, 0.018, 0.070, 'glow')
    for i in range(12): g(box(0.006 + 0.004 * (i * 5 % 3), 0.026, 0.005, pos=(-0.088 + i * 0.016, -0.056, 0.017)), 'plate', False)
    for x in (-0.146, 0.146): g(lathe([(0.013, 0), (0.014, 0.004), (0.009, 0.009)], n=6, pos=(x, 0, 0.010), rot=(PI / 2, 0, 0)), 'metal', False)
    for x, y, h in ((-0.090, -0.110, 0.030), (-0.040, -0.112, 0.046), (0.074, -0.110, 0.024)): g(sweep([(x, y + 0.004, 0.012), (x + 0.004, y - h * 0.6, 0.012), (x + 0.002, y - h, 0.010)], [0.010, 0.007, 0.003], m=6), 'salt', False)   # salt, run down and dried

def cuffs():
    """binders off Vorn's wrists: one side sprung open"""
    g = Gear('keep-cuffs')
    g(box(0.076, 0.090, 0.050, bev=0.010), 'grey'); g(box(0.050, 0.050, 0.010, pos=(0, 0.004, 0.026), bev=0.004), 'dark', False)
    g(ball(0.0095, (0.0, 0.012, 0.031), n=8, k=4), 'glow', False); g(box(0.030, 0.007, 0.006, pos=(0, -0.012, 0.031)), 'plate', False)
    a = place(torus(0.070, 0.0155, n=22, m=8), (0, 0, 0), (PI / 2, 0, 0)); g(place(a, (-0.106, 0, 0)), 'plate')
    # (the other hangs open on its hinge: the lower half still on the bar, the upper swung out)
    half = lambda: place(torus(0.070, 0.0155, n=13, m=8, arc=PI * 0.94), (0, 0, 0), (PI / 2, 0, 0))
    b = place(half(), (0, 0, 0), (0, 0, PI)); g(place(b, (0.106, 0.004, 0)), 'plate')
    c = place(place(half(), (0, -0.070, 0)), (0, 0, 0), (0, 0, 0.95)); g(place(c, (0.106, 0.074, 0)), 'plate')
    for x in (-0.176, ): g(box(0.026, 0.044, 0.042, pos=(x, 0, 0), bev=0.006), 'grey')
    g(lathe([(0.012, -0.022), (0.012, 0.022)], n=10, axis='z', pos=(0.106, 0.070, 0)), 'metal')
    for x in (-0.106,): g(place(torus(0.070, 0.0060, n=22, m=5), (x, 0, 0.0125), (PI / 2, 0, 0)), 'mark', False)

def bars():
    """Captain Vorn's rank plaque: it came away in your hand with the list"""
    g = Gear('keep-bars')
    g(prism([(-0.150, -0.086), (0.150, -0.086), (0.164, -0.072), (0.164, 0.072), (0.150, 0.086), (-0.150, 0.086), (-0.164, 0.072), (-0.164, -0.072)], 0.020, axis='z', bev=0.005), 'grey')
    g(prism([(-0.146, -0.074), (0.146, -0.074), (0.146, 0.074), (-0.146, 0.074)], 0.006, pos=(0, 0, 0.011), axis='z'), 'dark', False)
    for r in range(2):
        for c in range(4):
            if (r, c) == (1, 3): continue                                                       # one tile gone
            g(box(0.056, 0.056, 0.014, pos=(-0.105 + c * 0.070, 0.036 - r * 0.072, 0.017), bev=0.005), ('mark', 'glint')[(r * 4 + c) in (0, 1, 4)], False)
    g(box(0.050, 0.050, 0.004, pos=(0.105, -0.036, 0.0145)), 'ink', False)
    for s in (-1, 1): g(sweep([(s * 0.120, 0.0, -0.010), (s * 0.126, -0.012, -0.040), (s * 0.108, -0.050, -0.046)], [0.0065, 0.006, 0.003], m=6), 'metal')
    g(prism([(-0.164, -0.080), (-0.118, -0.086), (-0.132, -0.046), (-0.150, -0.030), (-0.164, -0.034)], 0.003, pos=(0, 0, 0.0155), axis='z'), 'ink', False)

def chipfile():
    """your own file out of the Halcyon's core: the chip's trace, busy for years, and then flat"""
    g = Gear('keep-file')
    P = [(-0.120, -0.170), (0.120, -0.170), (0.120, 0.120), (0.076, 0.170), (-0.120, 0.170)]
    g(prism(P, 0.034, axis='z', bev=0.007), 'plate')
    g(box(0.204, 0.150, 0.010, pos=(0, 0.034, 0.016), bev=0.004), 'grey', False); g(box(0.188, 0.134, 0.006, pos=(0, 0.034, 0.021)), 'glass', False)
    T = [(-0.088, 0.0), (-0.076, 0.026), (-0.066, -0.022), (-0.054, 0.042), (-0.042, -0.030), (-0.030, 0.034), (-0.018, -0.012), (-0.008, 0.050), (0.004, -0.004), (0.012, 0.0), (0.088, 0.0)]
    for (x0, y0), (x1, y1) in zip(T, T[1:]):
        dx, dy = x1 - x0, y1 - y0; g(place(box(math.hypot(dx, dy) + 0.004, 0.0052, 0.004), ((x0 + x1) / 2, 0.034 + (y0 + y1) / 2, 0.026), (0, 0, math.atan2(dy, dx))), 'glow', False)
    g(box(0.003, 0.118, 0.004, pos=(0.010, 0.034, 0.0255)), 'mark', False)
    for i in range(3): g(box(0.120 - i * 0.026, 0.009, 0.005, pos=(-0.032 - i * 0.013, -0.068 - i * 0.020, 0.018)), 'grey', False)
    g(box(0.044, 0.044, 0.006, pos=(0.074, -0.086, 0.018), bev=0.003), 'mark', False)
    g(box(0.150, 0.020, 0.044, pos=(0, -0.160, 0), bev=0.005), 'grey')
    for i in range(7): g(box(0.010, 0.020, 0.028, pos=(-0.054 + i * 0.018, -0.176, 0)), 'trim', False)

def tag():
    """the Marshal's identity tag, off his neck: one number before yours"""
    g = Gear('keep-tag')
    T = [(-0.074, -0.110), (0.074, -0.110), (0.090, -0.090), (0.090, 0.060), (0.050, 0.106), (-0.050, 0.106), (-0.090, 0.060), (-0.090, -0.090)]
    t = prism(T, 0.016, axis='z', bev=0.004); cut(t, lathe([(0.013, -0.03), (0.013, 0.03)], n=12, axis='z', pos=(0, 0.080, 0)))
    g(place(t, (0, -0.040, 0), (0, 0, 0.10)), 'dark')
    g(place(prism([(x * 0.84, y * 0.84 - 0.012) for x, y in T[:4]] + [(-0.074, 0.030)], 0.006, axis='z'), (0, -0.040, 0.008), (0, 0, 0.10)), 'grey', False)
    h = Gear('_'); Gear.ALL.pop()
    digits(h, '0451', 0, -0.006, 0.014, 0.040, 'mark')
    for w, y in ((0.110, -0.046), (0.076, -0.066)): h(box(w, 0.0065, 0.005, pos=(-(0.110 - w) / 2, y, 0.014)), 'metal', False)
    for ob in h.parts: g(place(ob, (0, -0.040, 0), (0, 0, 0.10)), ob['gmat'], False)
    # the chain: beads on a loop
    for i in range(27):
        a = i / 27 * TAU; x = math.sin(a) * 0.088; y = 0.128 - math.cos(a) * 0.094
        g(ball(0.0082, (x - 0.008, y, 0.010 * math.sin(a * 2)), n=6, k=4), 'metal', False)

ALL = [blade, page, corner, doll, clasp, crystal, redhilt, plate, puck, horn, hammer, mould, eye, comm, ration, chip, podplate, cuffs, bars, chipfile, tag]

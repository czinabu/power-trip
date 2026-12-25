# POWER TRIP © 2026 Caleb Zinabu. All rights reserved. See LICENSE.
# THE FIRST SABER'S PARTS (data/saber-parts.js `earn: { built: 1 }`): what lies on the dojo floor beside the apprentice's own
# pieces when a Jedi builds their lightsaber by hand (game/ceremony.js). Plain, well-made things: nothing here outshines a
# part a ladder asks for. Same frame, girth and roles as hilts.py; built into gear-keepsakes.glb (build.py GEAR_SET=keepsakes).
import math
from kit import Gear, box, lathe, torus, cut, place
from prizes import sweep, arc, ball
from hilts import LO, HI, EMIT, N, spin, activator

def body_cord():
    """black steel under a flat pale cord, wound both ways so the steel shows in diamonds"""
    g = Gear('hilt-body-cord')
    g(lathe([(0.036, LO), (0.0315, LO + 0.01), (0.0315, HI - 0.03), (0.037, HI - 0.02), (0.038, HI)], n=N), 'metal')
    turns, n, lo, hi = 3.0, 42, LO + 0.012, HI - 0.034
    for s in (-1, 1):
        for off in (0, math.pi):
            pts = []
            for i in range(n + 1):
                t = i / n; a = off + s * t * turns * 2 * math.pi
                R = 0.0332 + 0.0016 * (0.5 + 0.5 * math.cos(2 * a * 1.0 + (0 if s > 0 else math.pi)))
                pts.append((math.sin(a) * R, lo + t * (hi - lo), math.cos(a) * R))
            g(sweep(pts, 0.0052, m=4, up=(0, 1, 0)), 'dark', False)
    for y in (LO + 0.004, HI - 0.034): g(lathe([(0.0365, y), (0.0385, y + 0.003), (0.0385, y + 0.009), (0.0365, y + 0.012)], n=N), 'metal')
    activator(g, y=HI - 0.014, r=0.037, w=0.016, h=0.016)

def body_willow():
    """carved wood, one long flute wound round it, between two plain steel ends"""
    g = Gear('hilt-body-willow')
    t = lathe([(0.0345, LO + 0.018), (0.0325, -0.11), (0.0345, -0.045), (0.0325, 0.015), (0.0355, HI - 0.022)], n=20)
    pts = lambda off: [(math.sin(off + k / 26 * 1.5 * math.pi * 2) * 0.0375, LO + 0.03 + k / 26 * (HI - LO - 0.064), math.cos(off + k / 26 * 1.5 * math.pi * 2) * 0.0375) for k in range(27)]
    for off in (0, math.pi): cut(t, sweep(pts(off), 0.0062, m=6, up=(0, 1, 0)))
    g(t, 'cloth')
    g(lathe([(0.0375, LO), (0.0375, LO + 0.014), (0.0345, LO + 0.02)], n=N), 'metal')
    g(lathe([(0.0345, HI - 0.026), (0.038, HI - 0.02), (0.038, HI)], n=N), 'metal')
    g(ball(0.0062, (0, HI - 0.011, 0.037), n=8, k=5), 'dark', False)

def mouth(g): g(lathe([(0.02, EMIT - 0.01), (0.02, EMIT + 0.001)], n=12), 'dark', False)

def emitter_stepped():
    """three plain rings, each narrower than the last"""
    g = Gear('hilt-emitter-stepped')
    g(lathe([(0.038, HI), (0.048, 0.088), (0.048, 0.106), (0.044, 0.110), (0.044, 0.128), (0.039, 0.132), (0.039, 0.150), (0.033, 0.154), (0.031, EMIT), (0.022, EMIT)], n=20, bev=0.001), 'metal')
    for r, y in ((0.0445, 0.1085), (0.0395, 0.1305), (0.0335, 0.1525)): g(torus(r, 0.0022, n=20, m=5, pos=(0, y, 0)), 'dark', False)
    mouth(g)

def emitter_notched():
    """a straight collar, three deep notches cut down from its lip"""
    g = Gear('hilt-emitter-notched')
    t = lathe([(0.038, HI), (0.043, 0.092), (0.045, 0.19), (0.036, 0.19), (0.036, 0.132), (0.0, 0.132)], n=24)
    spin(3, lambda a: cut(t, box(0.026, 0.064, 0.05, pos=(math.sin(a) * 0.042, 0.176, math.cos(a) * 0.042), rot=(0, a, 0), bev=0.0)))
    g(t, 'metal')
    g(lathe([(0.0455, 0.1), (0.0465, 0.102), (0.0465, 0.109), (0.0455, 0.111)], n=24), 'dark', False)
    g(lathe([(0.03, 0.133), (0.026, EMIT), (0.02, EMIT)], n=14), 'dark', False)

def pommel_disc():
    """a coin of steel set on edge, the Order's eight points cut into both faces"""
    g = Gear('hilt-pommel-disc')
    g(lathe([(0.037, LO), (0.037, LO - 0.008), (0.018, LO - 0.02), (0.018, LO - 0.03)], n=N), 'metal')
    g(place(lathe([(0.0, -0.009), (0.030, -0.009), (0.034, -0.006), (0.034, 0.006), (0.030, 0.009), (0.0, 0.009)], n=24), (0, -0.232, 0), (math.pi / 2, 0, 0)), 'metal')
    for s in (-1, 1):
        for i in range(8):
            a = i * math.pi / 4; L = 0.021 if i % 2 == 0 else 0.013
            g(place(box(0.004, L, 0.003), (math.sin(a) * (0.004 + L / 2), -0.232 + math.cos(a) * (0.004 + L / 2), 0.0095 * s), (0, 0, -a)), 'dark', False)

def pommel_knot():
    """a cord loop through a steel eye, its two ends hanging"""
    g = Gear('hilt-pommel-knot')
    g(lathe([(0.037, LO), (0.039, -0.186), (0.034, -0.2), (0.0, -0.201)], n=N, bev=0.001), 'metal')
    g(place(torus(0.012, 0.0045, n=14, m=6), (0, -0.206, 0), (0, 0, math.pi / 2)), 'metal')
    for s in (-1, 1): g(sweep(arc((0, -0.212, 0.002 * s), (0.030 * s, -0.232, 0.006 * s), (0.004 * s, -0.254, 0.0), 10), 0.0055, m=6), 'silk', False)
    g(ball(0.0105, (0, -0.256, 0), n=8, k=6), 'silk')
    for s in (-1, 1): g(sweep(arc((0.003 * s, -0.258, 0), (0.010 * s, -0.275, 0.004), (0.012 * s, -0.300, -0.002 * s), 6), [0.0052, 0.005, 0.0048, 0.0048, 0.005, 0.0058], m=6), 'silk', False)

ALL = [body_cord, body_willow, emitter_stepped, emitter_notched, pommel_disc, pommel_knot]

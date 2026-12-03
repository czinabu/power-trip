# POWER TRIP © 2026 Caleb Zinabu. All rights reserved. See LICENSE.
# THE MANDO's GADGETS (model/mando.js): the jetpacks and the vambrace gadgets. Each is drawn in the frame its procedural
# build used (the jetpack's own group, the back joint, the forearm joint), in the outfit's palette keys ('beskar',
# 'beskar2', 'suit', 'accent', 'strap'), so the customizer's colours still paint them. The lit parts (nozzle glow, fuel
# LEDs, seams) and the back missile's group stay the build's own. The pack's -z faces the camera.
import math
from kit import Gear, box, lathe, prism, torus, cut, place

def tank(g, x, y0, y1, r, mat='beskar2', z=0.015, dome=0.045, n=12):
    """a slim tank: a cylinder, a stepped band near its foot, a domed cap and a valve"""
    prof = [(r * 0.92, y0), (r, y0 + 0.01), (r, y1)]
    for i in range(1, 5):
        t = i / 4 * math.pi / 2
        prof.append((r * math.cos(t) * 0.98 + 0.001, y1 + math.sin(t) * dome))
    g(lathe(prof, n=n, pos=(x, 0, z), phase=math.pi/n), mat)
    g(lathe([(r * 1.04, y0 + 0.04), (r * 1.04, y0 + 0.055)], n=n, pos=(x, 0, z), phase=math.pi/n), 'suit', False)
    g(lathe([(0.012, y1 + dome - 0.005), (0.012, y1 + dome + 0.02), (0.018, y1 + dome + 0.025), (0.018, y1 + dome + 0.032)], n=8, pos=(x, 0, z)), 'beskar', False)

def nozzle(g, x, y, z, r0, r1, h, tilt=0.0):
    """a collar and a bell flaring downward, its throat dark"""
    g(lathe([(r0 * 0.75, y + 0.02), (r0 * 0.75, y - 0.02)], n=12, pos=(x, 0, z), rot=(0, 0, tilt)), 'suit')
    b = lathe([(r0 * 0.6, y - 0.02), (r0 * 0.65, y - 0.04), (r1 * 0.85, y - h + 0.01), (r1, y - h), (r1 * 0.88, y - h), (r0 * 0.45, y - 0.05)], n=12, pos=(x, 0, z), rot=(0, 0, tilt), caps=False)
    g(b, 'beskar')

def jetpack_standard():
    g = Gear('jetpack-standard')
    # the back plate: a shaped plate hugging the back, chamfered edges
    g(prism([(-0.17, -0.2), (0.17, -0.2), (0.17, 0.16), (0.12, 0.2), (-0.12, 0.2), (-0.17, 0.16)], 0.1, axis='z', pos=(0, 0, 0.04), bev=0.012, segs=2), 'suit')
    # the ribbed core between the tanks: a raised plate, ribs either side of a centre spine
    core = prism([(-0.08, -0.18), (0.08, -0.18), (0.08, 0.14), (0.05, 0.16), (-0.05, 0.16), (-0.08, 0.14)], 0.05, axis='z', pos=(0, 0, -0.025), bev=0.008)
    for i in range(5): cut(core, box(0.14, 0.012, 0.03, pos=(0, -0.13 + i * 0.06, -0.05)))
    g(core, 'beskar2')
    g(box(0.022, 0.32, 0.024, pos=(0, -0.01, -0.056), bev=0.004), 'accent')
    for sx in (-1, 1):
        g(box(0.03, 0.3, 0.03, pos=(0.1 * sx, -0.01, -0.02), bev=0.006), 'beskar')
        tank(g, 0.19 * sx, -0.19, 0.15, 0.057)
        nozzle(g, 0.19 * sx, -0.21, 0.015, 0.05, 0.045, 0.1)
        # a fuel line from the tank's foot into the core
        g(place(torus(0.05, 0.007, n=8, m=5, arc=math.pi/2), (0.14 * sx, -0.17, -0.01), (math.pi/2, 0, 0 if sx > 0 else math.pi/2)), 'suit', False)
    # the missile mount on top of the core
    g(lathe([(0.05, 0.19), (0.05, 0.23), (0.038, 0.25)], n=8, pos=(0, 0, 0.01), phase=math.pi/8, bev=0.003), 'beskar')

def jetpack_boba():
    """the bigger, boxier pack (drawn unscaled: the build scales its group 0.86)"""
    g = Gear('jetpack-boba')
    g(prism([(-0.2, -0.29), (0.2, -0.29), (0.2, 0.25), (0.15, 0.29), (-0.15, 0.29), (-0.2, 0.25)], 0.18, axis='z', bev=0.014, segs=2), 'suit')
    g(prism([(-0.12, -0.24), (0.12, -0.24), (0.12, 0.22), (0.09, 0.24), (-0.09, 0.24), (-0.12, 0.22)], 0.1, axis='z', pos=(0, 0, -0.1), bev=0.01), 'beskar2')
    for sx in (-1, 1):
        rb = box(0.08, 0.44, 0.06, pos=(0.055 * sx, 0, -0.16), bev=0.01)
        for i in range(5): cut(rb, box(0.1, 0.014, 0.03, pos=(0.055 * sx, -0.17 + i * 0.085, -0.19)))
        g(rb, 'beskar')
        tank(g, 0.2 * sx, -0.27, 0.2, 0.1, z=0.0, dome=0.1, n=14)
        g(place(lathe([(0.045, 0.08), (0.05, 0.06), (0.085, -0.08), (0.088, -0.09), (0.04, -0.06)], n=12, caps=False), (0.2 * sx, -0.35, 0.01), (0, 0, -0.1 * sx)), 'beskar')
    g(box(0.028, 0.46, 0.03, pos=(0, 0, -0.2), bev=0.005), 'accent')
    # the antenna and its rangefinder tip
    g(lathe([(0.015, -0.15), (0.011, 0.15)], n=6, pos=(0.13, 0.46, -0.02)), 'beskar')
    g(lathe([(0.012, 0.0), (0.02, 0.02), (0.0, 0.08)], n=6, pos=(0.13, 0.6, -0.02)), 'accent')
    g(lathe([(0.085, 0.27), (0.085, 0.32), (0.06, 0.37)], n=8, phase=math.pi/8, bev=0.004), 'beskar')

def jetpack_winged():
    """the forge's swept wings, in the back joint's frame, out past the standard pack's tanks"""
    g = Gear('jetpack-winged')
    for sx in (-1, 1):
        w = prism([(0, 0.14), (0.12, 0.1), (0.26, -0.02), (0.24, -0.08), (0.1, -0.04), (0, -0.12)], 0.022, axis='z', bev=0.005)
        cut(w, prism([(0.06, 0.04), (0.16, 0.02), (0.15, -0.0), (0.06, -0.02)], 0.01, axis='z', pos=(0, 0, -0.012)))   # a recessed panel line
        g(place(w, (0.23 * sx, 0.03, -0.2), (0, 0, -0.25 * sx), scale=(sx * 0.85, 0.85, 1)), 'beskar')
        st = prism([(0, 0.02), (0.2, -0.04), (0.2, -0.06), (0, -0.02)], 0.026, axis='z', bev=0.002)
        g(place(st, (0.25 * sx, 0.04, -0.215), (0, 0, -0.25 * sx), scale=(sx * 0.85, 0.85, 1)), 'accent', False)

def jetpack_heavy():
    """the forge's reserve canisters slung outboard, in the back joint's frame"""
    g = Gear('jetpack-heavy')
    for sx in (-1, 1):
        tank(g, 0.31 * sx, -0.21, 0.12, 0.05, mat='beskar', z=-0.19, dome=0.04)
        for y in (-0.1, 0.06): g(box(0.14, 0.02, 0.1, pos=(0.26 * sx, y, -0.19), bev=0.004), 'strap', False)
        g(lathe([(0.025, -0.2), (0.042, -0.25), (0.044, -0.26), (0.02, -0.25)], n=10, pos=(0.31 * sx, -0.04, -0.19), caps=False), 'beskar2')

def jet_missile():
    """the back missile, in its own group (the build scales it)"""
    g = Gear('jet-missile')
    g(lathe([(0.055, -0.15), (0.062, -0.14), (0.062, 0.15)], n=8, phase=math.pi/8, bev=0.003), 'beskar2')
    g(lathe([(0.062, 0.15), (0.05, 0.2), (0.025, 0.25), (0.0, 0.28)], n=8, phase=math.pi/8), 'accent')
    g(lathe([(0.064, 0.08), (0.064, 0.1)], n=8, phase=math.pi/8), 'accent', False)
    for i in range(3):
        a = i / 3 * math.pi * 2
        fin = prism([(0, 0), (0.05, -0.02), (0.05, -0.1), (0, -0.07)], 0.012, axis='z', bev=0.002)
        g(place(fin, (math.cos(a) * 0.05, -0.08, math.sin(a) * 0.05), (0, -a, 0)), 'beskar')

def vambrace_whistler():
    """the rocket rack on the LEFT forearm (its outside, x -0.075), tube mouths facing the wrist"""
    g = Gear('vambrace-whistler')
    s = -1
    rk = prism([(-0.04, -0.2), (0.04, -0.2), (0.04, -0.06), (0.02, -0.05), (-0.04, -0.05)], 0.055, axis='x', pos=(0.075 * s, 0, 0.008), bev=0.006)
    for i in range(3):
        for j in range(2):
            cut(rk, lathe([(0.009, -0.215), (0.009, -0.18)], n=8, pos=(0.075 * s + (j - 0.5) * 0.022, 0, -0.016 + i * 0.024)))
    g(rk, 'beskar2')
    g(box(0.06, 0.02, 0.085, pos=(0.075 * s, -0.07, 0.008), bev=0.003), 'accent', False)
    for i in range(3):
        for j in range(2):
            g(lathe([(0.007, -0.19), (0.007, -0.175), (0.0, -0.17)], n=6, pos=(0.075 * s + (j - 0.5) * 0.022, 0, -0.016 + i * 0.024)), 'accent', False)
    g(box(0.02, 0.05, 0.03, pos=(0.105 * s, -0.12, 0.008), bev=0.003), 'suit', False)   # a strap clamp

def vambrace_flame():
    """the flamethrower on the RIGHT forearm: a tank along its underside, the feed line, the nozzle under the wrist"""
    g = Gear('vambrace-flame')
    g(lathe([(0.016, -0.195), (0.02, -0.185), (0.02, -0.055), (0.014, -0.045)], n=12, pos=(0, 0, -0.066), bev=0.002), 'beskar2')
    for y in (-0.16, -0.08): g(lathe([(0.022, y), (0.022, y + 0.01)], n=12, pos=(0, 0, -0.066)), 'suit', False)
    g(lathe([(0.012, -0.19), (0.016, -0.215), (0.012, -0.23), (0.006, -0.23)], n=10, pos=(0, 0, -0.062), bev=0.001), 'accent')
    g(box(0.02, 0.06, 0.02, pos=(0, -0.17, -0.046), bev=0.004), 'suit', False)
    g(box(0.012, 0.012, 0.02, pos=(0, -0.222, -0.04), bev=0.002), 'accent', False)   # the pilot igniter

ALL = [jetpack_standard, jetpack_boba, jetpack_winged, jetpack_heavy, jet_missile, vambrace_whistler, vambrace_flame]

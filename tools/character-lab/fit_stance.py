"""Finds the stance the reference stands in, by laying a posed body's outline over his from the front and the side and moving only joints.
python -I fit_stance.py <body.blend> <folder of masks>"""
import bpy, sys, os, time
import numpy as np
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import pose, measure
from PIL import Image
f, masks = sys.argv[1:3]; bpy.ops.wm.open_mainfile(filepath=f, use_scripts=False)
rig = bpy.data.objects['skeleton']; body = [o for o in bpy.data.objects if o.type == 'MESH' and any(m.type == 'ARMATURE' for m in o.modifiers)][0]
for m in body.modifiers:
    if m.type != 'ARMATURE': m.show_viewport = False
PX = 300; ref = {}
for v, (n, floor) in dict(front=('front', 1030), side_l=('side_l', 1036)).items():
    m = measure.load(f'{masks}/{n}.png'); ys = np.flatnonzero(m.any(1)); m = m[ys[0]:floor]; k = PX / m.shape[0]
    im = Image.fromarray((m * 255).astype('uint8')).resize((round(m.shape[1] * k), PX), Image.LANCZOS); a = np.zeros((PX, 400), bool); w = np.asarray(im) > 127; a[:, 100:100 + w.shape[1]] = w; ref[v] = a
def off(a, b):          # share of the outline that doesn't match, at the best sideways fit
    from numpy.fft import rfft, irfft
    c = irfft((rfft(a.astype(float), axis=1) * np.conj(rfft(b.astype(float), axis=1))).sum(0), 400).max(); return 1 - c / (a.sum() + b.sum() - c)
N = ['upperarm x', 'forearm x', 'forearm y', 'hand x', 'thigh x', 'thigh y', 'shin x', 'shin y', 'hips lean', 'chest lean', 'head lean']
x = np.array([.24, .06, -.33, -.03, .07, .015, .045, .125, 0, 0, 0]); step = np.array([.04, .04, .08, .05, .02, .03, .02, .03, 1.5, 1.5, 1.5]); S = pose.STANCE
def score(x):
    lean = dict(hips=x[8], spine=(x[8] + x[9]) / 2, chest=x[9], neck=(x[9] + x[10]) / 2, head=x[10])
    for b in rig.pose.bones: b.matrix_basis.identity()
    pose.stand(rig, dict(upperarm=(x[0], S['upperarm'][1], -1), forearm=(x[1], x[2], -1), hand=(x[3], S['hand'][1], -1), thigh=(x[4], x[5], -1), shin=(x[6], x[7], -1), lean=lean))
    P, F = pose.baked(body); o = [off(ref[v], (lambda m: np.pad(m, ((0, max(0, PX - len(m))), (0, 0)))[:PX, :])(measure_small(P, F, v))) for v in ref]; keep = .004 * ((x[2] + .33) ** 2 / .02 + (x[10] / 4) ** 2 + (x[8] / 5) ** 2)
    return sum(o) + keep, o
def measure_small(P, F, v):
    from PIL import ImageDraw
    k = PX / np.ptp(P[:, 2]); u = (P[:, 0] if v == 'front' else P[:, 1]) * k + 200; w = (P[:, 2].max() - P[:, 2]) * k; im = Image.new('L', (400, PX)); d = ImageDraw.Draw(im); q = np.stack([u, w], 1)
    for f in F: d.polygon([tuple(q[i]) for i in f], fill=255)
    return np.asarray(im) > 127
t = time.time(); best, o = score(x); print('start', np.round(o, 3))
while time.time() - t < 50 and step[0] > .006:
    moved = False
    for i in range(len(x)):
        for s in (1, -1):
            y = x.copy(); y[i] += s * step[i]; b, q = score(y)
            if b < best - 1e-5: best, x, o, moved = b, y, q, True; break
    if not moved: step = step / 2
print('end', np.round(o, 3), round(time.time() - t), 's'); print({n: round(float(v), 3) for n, v in zip(N, x)})

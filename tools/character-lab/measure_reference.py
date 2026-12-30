"""Cuts the four figures out of the reference picture and measures them. The picture is another artist's work: it and everything cut
from it stay out of this repository (the masks go to the folder given), only the numbers are kept.
python -I measure_reference.py <picture> <folder for masks>"""
import sys, os, json
import numpy as np
from PIL import Image
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import measure
pic, out = sys.argv[-2:]
im = np.asarray(Image.open(pic).convert('RGB')).astype(float)
sat, lum = im.max(2) - im.min(2), im.mean(2); fg = (sat > 26) | (lum < 78)       # brown skin or black shorts, never the grey shadow
# figure: columns, and the floor under the middle of the body. The picture has perspective: near feet reach lower than far ones, so the
# floor is taken between toe and heel. That alone makes his height uncertain by about 1%.
FIG = dict(side_r=(130, 400, 1036), front=(530, 920, 1030), back=(990, 1385, 1030), side_l=(1550, 1790, 1036))
S = {}
for n, (a, b, floor) in FIG.items():
    m = fg[:, a:b].copy()
    if n == 'side_l': m[:75, 190:] = 0
    # keep the biggest connected piece, fill pinholes
    lab = np.zeros(m.shape, int); k = 0; best = (0, 0)
    for y, x in zip(*np.nonzero(m)):
        if lab[y, x]: continue
        k += 1; st = [(y, x)]; lab[y, x] = k; c = 0
        while st:
            p, q = st.pop(); c += 1
            for i, j in ((p + 1, q), (p - 1, q), (p, q + 1), (p, q - 1)):
                if 0 <= i < m.shape[0] and 0 <= j < m.shape[1] and m[i, j] and not lab[i, j]: lab[i, j] = k; st.append((i, j))
        best = max(best, (c, k))
    m = lab == best[1]
    hole = np.zeros(m.shape, bool); st = [(0, 0)]; hole[0, 0] = 1       # everything the outside can't reach is him
    H, W = m.shape
    while st:
        p, q = st.pop()
        for i, j in ((p + 1, q), (p - 1, q), (p, q + 1), (p, q - 1)):
            if 0 <= i < H and 0 <= j < W and not m[i, j] and not hole[i, j]: hole[i, j] = 1; st.append((i, j))
    inside = ~hole & ~m; m = m | inside & ((sat[:, a:b] > 14) | (lum[:, a:b] < 110))
    if n == 'back':                                                      # the light on his crown is as pale as the wall: the other half of the skull fills it in
        c = 1187 - a; t = slice(24, 110); w = min(c, m.shape[1] - c) - 1; m[t, c - w:c + w + 1] |= m[t, c - w:c + w + 1][:, ::-1]
    Image.fromarray((m * 255).astype('uint8')).save(f'{out}/{n}.png')
    S[n] = measure.Shape(m, floor=floor); print(n, 'top', S[n].top, 'height', S[n].H, 'middle', round(S[n].mid + a, 1))
R = {n: (measure.front if n in ('front', 'back') else measure.side)(s) for n, s in S.items()}
for a, b in (('front', 'back'), ('side_r', 'side_l')):
    for k in R[a]: print(f'{k:24s} {a} {R[a][k]:.3f}  {b} {R[b][k]:.3f}  middle {np.nanmean([R[a][k], R[b][k]]):.3f} +- {abs(R[a][k] - R[b][k]) / 2 + .003:.3f}')
print('front', S['front'].lines); print('back', S['back'].lines)
json.dump({n: {k: float(v) for k, v in r.items()} for n, r in R.items()}, open(f'{out}/reference.json', 'w'), indent=1)

"""THE PICTURE'S LIGHT. How bright the sculpt's clay is for each way its skin faces: 14 numbers a colour, read off the picture where our own skin lies under it. With them she can be drawn
in the picture's own light, so that form is compared with form (body.py), and the light can be read backwards, from brightness to form (volume.py). They stand in the recipe ("light").
WOMAN_WORK=<folder> clay.py        measures them again from what lies in the work folder and prints them"""
import json, os, sys
import numpy as np
from PIL import Image, ImageDraw
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from her import unit
GREY = 625.; TALL = 1169                              # the sculpt's picture: pixels a metre, height

def basis(n):
    """The smooth functions of a direction the light is made of. n: x across, y away from the lens, z up"""
    x, y, z = n[..., 0], n[..., 1], n[..., 2]; return np.stack([np.ones_like(x), x, y, z, x * x - z * z, y * y, x * y, y * z, x * z, y ** 3, z ** 3, x ** 3, y * y * z, y * y * x], -1)

def drawn(X, Q, box, scale):
    """X: points, x across, y away, z up, in metres; box: x0, x1, z0, z1 -> which way the skin faces at every pixel, and which square of the net is seen there (its number + 1; 0: none)"""
    W, H = int(round((box[1] - box[0]) * scale)), int(round((box[3] - box[2]) * scale)); q = X[Q]; n = unit(np.cross(q[:, 2] - q[:, 0], q[:, 3] - q[:, 1])); o = np.flatnonzero(n[:, 1] < 0); o = o[np.argsort(-q[o].mean(1)[:, 1])]; im = Image.new('I', (W, H), 0); d = ImageDraw.Draw(im)
    uv = np.stack([(q[..., 0] - box[0]) * scale, (box[3] - q[..., 2]) * scale], -1).reshape(len(q), 8)
    for i, p in zip(o.tolist(), uv[o].tolist()): d.polygon(p, fill=i + 1, outline=i + 1)
    I = np.asarray(im); vn = np.zeros_like(X); [np.add.at(vn, Q[:, k], n) for k in range(4)]; fn = unit(unit(vn)[Q].mean(1)); return np.where(I[..., None] > 0, fn[I - 1], 0), I

def shaded(N, I, light, cloth, back=47):
    """A picture of her in the sculpt's light. cloth: one number per square, 1 where the shorts and top lie: she is never drawn without them"""
    v = basis(N) @ light; k = np.where(I > 0, cloth[I - 1], 0)[..., None]; return np.where(I[..., None] > 0, np.clip(v * (1 - .62 * k), 0, 255), back).astype('uint8')

if __name__ == '__main__':
    from scipy import ndimage as ndi
    import body
    h = body.Body(); P = h.seen(h.P1); X, Y = [], []
    for v in h.views:
        S, (x0, x1) = P(v), (v.x0, v.x0 + v.mask.shape[1]); N, I = drawn(S, h.Q, (x0 / GREY, x1 / GREY, 0, TALL / GREY), GREY); r = h.picture[:, x0:x1]; m = ndi.binary_erosion(v.mask, iterations=5) & (I > 0) & ~ndi.binary_dilation((r.max(2) < 72) & v.mask, iterations=4) & (np.arange(TALL)[:, None] > 170); X.append(basis(N[m])); Y.append(r[m])          # her skin without its rim, the bra and briefs, and the face
    X, Y = np.concatenate(X), np.concatenate(Y); k = np.ones(len(X), bool)
    for _ in range(5): c = np.linalg.lstsq(X[k], Y[k], rcond=None)[0]; e = np.abs(X @ c - Y).mean(1); k = e < 2.5 * np.median(e)
    print('typically off by', round(float(np.median(e)), 1), 'of', round(float(Y.mean())), file=sys.stderr); print(json.dumps(np.round(c, 4).tolist()))

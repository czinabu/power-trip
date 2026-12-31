"""HER, FINISHED AND DRESSED. Her skin in the modelling pose for the model; and dressed in shorts and top, ready for the studio, in the lab's stance and once as each picture sees her.
WOMAN_WORK=<folder> finish.py        -> finished.npz, dressed.npz, as-g34.npz, as-gfront.npz, as-gback.npz, as-cside.npz"""
import json, os, sys, time
import numpy as np
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import body, fit, her, sportswear
from pictures import WINDOW
from work import STANCE, at, read

def dressed(h, P, st):
    """[(name, points, squares or triangles)]: skin, eyes and clothes in a stance, her soles on the floor"""
    R, X = her.stand(h.B, st); S = her.moved(P, h.W, h.B, R, X); lo = S[:, 2].min(); S[:, 2] -= lo; neck = np.array(h.B[h.i['head']][1], float); return [('skin', S, h.Z['Q3'])] + [('eye ' + s, (h.Z['eye' + s] - neck) @ R['head'].T + X['head'] - [0, 0, lo], h.Z['eyeQ' + s]) for s in 'LR'] + [q[:3] for q in sportswear.dress(S, h.Z['Q3'], h.U, h.top, h.shorts)]

def write(name, parts): np.savez(at(name), parts=json.dumps([p[0] for p in parts]), **{f'P{i}': p[1] for i, p in enumerate(parts)}, **{f'F{i}': p[2] for i, p in enumerate(parts)})

if __name__ == '__main__':
    t = time.time(); h = body.Body(settled=True); P = h.skin()[0]; n = len(h.Z['V']); W = h.W[:n].copy(); W[W < 1e-3] = 0; W /= W.sum(1)[:, None]; np.savez(at('finished.npz'), P=P, W=W.astype('f4'), names=json.dumps(list(h.i)), under=h.under[:n]); write('dressed.npz', dressed(h, P, read(STANCE)))
    for x, views in ((h.x, h.views), (h.gx, h.side)):              # flattened, so that a straight-on view of the studio gives the picture pixel for pixel
        A = dressed(h, P, h.stance(x))
        for i, v in enumerate(views):
            if v.name not in WINDOW: continue
            half, ppm, tall = WINDOW[v.name]; cam = x[i * 5:i * 5 + 5]; yaw = her.D(cam[0]); flat = []
            for k, p, f in A: uv = fit.seen(p, cam, x[5 * len(views)], v.mid); flat.append((k, np.stack([(uv[:, 0] - v.x0 - half) / ppm, p[:, 0] * np.sin(yaw) + p[:, 1] * np.cos(yaw), .945 + (tall / 2 - uv[:, 1]) / ppm], 1), f))
            write(f'as-{v.name}.npz', flat)
    print(round(time.time() - t, 1), 's')

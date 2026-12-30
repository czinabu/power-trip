"""WHAT SHOWS THAT SHOULD NOT, counted from eight sides at every moment: the inside of the sleeves and of the shirt above the belt, and shirt or collar through the strips. With pictures of the worst moments.
seen.py <cut.npz> <body-light.npz> <dressed.npz.pkl> <takes> [every so many frames] [picture folder] [the cloth it starts from: a folder of live.py]"""
import sys; args = sys.argv[1:]; sys.argv = sys.argv[:1]
from live import *
KINDS = ('skin', 'sleeve', 'inside of a sleeve', 'shirt', 'inside of the shirt', 'skirt', 'inside of the skirt', 'strips', 'inside of the strips', 'collar', 'stitches'); LOOK = np.array([[120, 80, 60], [228, 205, 150], [220, 20, 20], [235, 220, 180], [255, 0, 200], [205, 190, 150], [120, 120, 100], [110, 70, 40], [0, 120, 255], [250, 240, 200], [90, 90, 90], [255, 255, 255]], 'u1')
class Seen:
    def __init__(s, w, L, px=.004, sides=8):
        s.w, s.L, s.px, s.lib = w, L, px, build('seen.c'); l = L.l; full = rounder(w.tunic['P'], w.tunic['Q'])[0]; sleeve = np.asarray(full @ w.tunic['sleeve'].astype('f8')) > .5; z = np.asarray(full @ w.tunic['P'][:, 2]); nd1 = L.nums['L']['nd1']; nd, nv = L.nums['L']['nd'], L.nums['L']['nv']; assert nd1 == len(z)
        of = np.full(nd + L.nums['L']['nw'], 7); of[:nd1] = np.where(sleeve, 1, np.where(z > OBI[0], 3, 5)); of[nd:nd + L.nums['L']['nw1']] = 9; of[nd + L.nums['L']['nw1']:] = 10; vs, vt = np.array(l['vs']), np.array(l['vt']); k = of[vs]; inner = (vt > 0) & np.isin(k, (1, 3, 5, 7)); k = np.where(inner, k + 1, k)
        T = np.concatenate([np.asarray(m['idx']).reshape(-1, 3) + m['first'] for m in L.mesh.values()]); s.nv = nv; body = np.asarray(l['st']).reshape(-1, 3); s.T = np.ascontiguousarray(np.concatenate([T, body + nv]), 'i4'); s.kind = np.ascontiguousarray(np.r_[k[T].max(1), np.zeros(len(body), 'i4')], 'i4'); a = np.arange(sides) / sides * 2 * np.pi; s.sides = [(np.array([np.cos(q), np.sin(q), 0]), np.array([0, 0, 1.]), np.array([np.sin(q), -np.cos(q), 0])) for q in a]
        s.w_, s.h_ = int(1.6 / px), int(2.0 / px); s.room = np.zeros(s.w_ * s.h_, 'f4')
    def skin(s, J): l = s.L.l; W, X = J; j = np.asarray(l['sj']).reshape(-1, 4); q = np.asarray(l['sp']).reshape(-1, 3)[:, None] - np.asarray(l['jb']).reshape(-1, 3)[j]; return ((qrot(W[j], q) + X[j]) * np.asarray(l['sw']).reshape(-1, 4)[..., None]).sum(1)
    def look(s, J, hide=()):
        """a picture of numbers from each side"""
        x = np.concatenate([np.asarray(s.L.draw()[0]).reshape(-1, 3), s.skin(J)]).astype('f4'); f4 = lambda a: np.ascontiguousarray(a, 'f4').ctypes.data_as(F_); mid = J[1][0] * [1, 1, 0] + [0, 0, 1.05]; out = []
        for u, v, d in s.sides: o = np.empty(s.w_ * s.h_, 'i4'); s.lib.see(f4(x), s.T.ctypes.data_as(I_), C_.c_int32(len(s.T)), s.kind.ctypes.data_as(I_), f4(u), f4(v), f4(d), f4(mid), C_.c_float(s.px), C_.c_int32(s.w_), C_.c_int32(s.h_), o.ctypes.data_as(I_), s.room.ctypes.data_as(F_)); out.append(o.reshape(s.h_, s.w_))
        return np.stack(out)
def count(p): n = np.bincount(p.ravel() + 1, minlength=12)[1:]; return n
if __name__ == '__main__':
    cut, body, dressed, takes = args[:4]; every = int(args[4]) if len(args) > 4 else 4; pics = args[5] if len(args) > 5 else None; w = made(cut, body, dressed); L = Live(w, 8); kit = json.load(open(f'{args[6]}/live.json')); q = kit['at']['Cx']; start = np.frombuffer(open(f'{args[6]}/live.bin', 'rb').read(), 'f4', q[1], q[0]).copy().reshape(-1, 3); [(L.C.self.__setitem__(int(k[4:]), float(v)) if k[:4] == 'self' else setattr(L.C if hasattr(L.C, k) else L.L, k, float(v))) for k, v in (q.split('=') for q in os.environ.get('TRY', '').split())]; S = Seen(w, L); first = played(w, takes, 'idle')[0][0]
    for name in ('idle', 'run', 'cuts'):
        J, _ = played(w, takes, name); L.begin(start); rows = []; worst = []
        if name != 'idle': [L.frame(first) for _ in range(5)]
        for k, j in enumerate(J):
            L.frame(j)
            if k % every: continue
            p = S.look(j); n = np.array([count(q) for q in p]); rows.append(n.sum(0)); bad = n[:, 2] + n[:, 4]; worst.append((int(bad.max()), k, int(bad.argmax()), p[bad.argmax()]))
        r = np.array(rows); per = r[:, 2] / np.maximum(r[:, 1] + r[:, 2], 1) * 100; pe2 = r[:, 4] / np.maximum(r[:, 3] + r[:, 4], 1) * 100; print(f'{name}: inside of the sleeves {per.mean():.2f}% of what shows of them (worst moment {per.max():.2f}%), of the shirt above the belt {pe2.mean():.2f}% (worst {pe2.max():.2f}%); worst from one side:', [(k, side * 45, n) for n, k, side, _ in sorted(worst, key=lambda q: -q[0])[:4]])
        if pics:
            from PIL import Image; os.makedirs(pics, exist_ok=True); o = np.concatenate([LOOK[q[3]] for q in sorted(worst, key=lambda q: -q[0])[:4]], 1); Image.fromarray(o).save(f'{pics}/{name}.png')

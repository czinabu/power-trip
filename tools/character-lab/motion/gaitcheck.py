"""What a run is made of, in numbers: one left stride from landing to landing, any clip that is on the rig."""
from man import *
deg = np.degrees
def sole(r, S):
    """heel, ball and tip of the foot, as they lie on the floor in the modelling pose, against the ankle and the toes' joint"""
    a, b, t = r.head['foot' + S], r.head['toes' + S], r.tail['toes' + S]; f = unit(np.array([b[0] - a[0], b[1] - a[1], 0])); lo = r.P[:, 2].min(); z = lambda p: np.array([p[0], p[1], lo]); near = r.P[(np.linalg.norm(r.P[:, :2] - a[:2], axis=1) < .16) & (r.P[:, 2] < .03)]; back = ((near - a) @ f).min()
    return dict(heel=('foot' + S, z(a + f * (back + .02))), ball=('toes' + S, z(b)), tip=('toes' + S, z(t)))
def places(r, Rw, X, S): return {k: X[j] + qrot(Rw[j], np.broadcast_to(p - r.at(j), X[j].shape)) for k, (j, p) in sole(r, S).items()}
def curves(r, L, root, S='.L'):
    """angles in degrees, frame by frame: thigh from the plumb line (+ forward), knee, foot from flat (+ toes down), trunk lean, upper arm from the trunk's line (+ forward), elbow; and where the ankle is from the hip, in leg lengths (forward, up)"""
    Rw, X = r.worlds(L, root); o = {}; fwd = lambda v: np.arctan2(-v[..., 1], -v[..., 2])
    th, sh = X['shin' + S] - X['thigh' + S], X['foot' + S] - X['shin' + S]; o['thigh'] = deg(fwd(th)); a = np.arccos(np.clip((unit(th) * unit(sh)).sum(-1), -1, 1)); o['knee'] = deg(a); P = places(r, Rw, X, S); f = P['ball'] - P['heel']; o['foot'] = deg(np.arctan2(-f[..., 2], np.hypot(f[..., 0], f[..., 1])))
    t = X['neck'] - X['hips']; o['lean'] = deg(np.arctan2(-t[..., 1], t[..., 2])); u, w = X['forearm' + S] - X['upperarm' + S], X['hand' + S] - X['forearm' + S]; tr = qrot(qinv(Rw['chest']), u); o['arm'] = deg(np.arctan2(-tr[..., 1], -tr[..., 2])); o['elbow'] = deg(np.arccos(np.clip((unit(u) * unit(w)).sum(-1), -1, 1)))
    leg = np.linalg.norm(r.head['thigh.L'] - r.head['shin.L']) + np.linalg.norm(r.head['shin.L'] - r.head['foot.L']); d = X['foot' + S] - X['thigh' + S]; o['ahead'] = -d[..., 1] / leg; o['hiph'] = X['hips'][..., 2]; ax = qrot(Rw['hips'], np.array([1., 0, 0])); o['pelvis'] = deg(np.arctan2(-ax[..., 1], ax[..., 0])); ax = qrot(Rw['chest'], np.array([1., 0, 0])); o['chest'] = deg(np.arctan2(-ax[..., 1], ax[..., 0]))
    o['low'] = np.min([P[k][..., 2] for k in P], 0); o['hand_x'] = -(X['hand' + S] - X['neck'])[..., 1]; o['hand_z'] = X['hand' + S][..., 2]; o['side'] = np.abs((X['hand' + S] - X['neck'])[..., 0]); return o

"""CANDIDATE C, BUILT UP: his own scan, with size added where a man carries muscle. Every muscle is one shape key on his mesh (1 = one
centimetre at its fullest), fading out to nothing at its ends, and pushes the surface out along itself. How far each goes is not chosen
here: it is solved so that his outline, standing as the reference stands, meets the reference's from the front, back and both sides.
python -I build_c.py <c_source.blend> <folder of masks> <out.blend>"""
import bpy, sys, os, json, time
import numpy as np
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import candidate_c as C, pose, measure
H = C.H
SLID = '(profile slid)'      # not a muscle: how far the whole profile sits off the reference's, % of height

def bump(x, c, w): t = np.clip(1 - ((x - c) / w) ** 2, 0, 1); return t ** 2
def ramp(x, a, b): t = np.clip((x - a) / (b - a), 0, 1); return t * t * (3 - 2 * t)
def turn(a, c, w): return bump((a - c + 180) % 360 - 180, 0, w)

def muscles(V, F, J, W):
    """name -> (displacement of every point for 1 cm, displacement of the joints, least, most). W: how much each point belongs to a part."""
    E = np.array(sorted({tuple(sorted((f[i], f[(i + 1) % len(f)]))) for f in F for i in range(len(f))})); deg = np.bincount(E.ravel(), minlength=len(V))[:, None]
    def even(A, n):
        for _ in range(n): B = np.zeros_like(A); np.add.at(B, E[:, 0], A[E[:, 1]]); np.add.at(B, E[:, 1], A[E[:, 0]]); A = .5 * A + .5 * B / deg
        return A
    S = even(V.copy(), 6); N = np.zeros_like(V)
    for f in F: q = S[list(f[:4])]; n = np.cross(q[2] - q[0], q[-1] - q[1]); N[list(f)] += n
    N = even(N / np.linalg.norm(N, axis=1)[:, None], 3); N /= np.linalg.norm(N, axis=1)[:, None]
    X, side = np.abs(V[:, 0]), np.where(V[:, 0] < 0, -1, 1); M = V * np.c_[side, np.ones(len(V)), np.ones(len(V))]       # everyone on his left side
    z = V[:, 2]; arm, thigh, shin, head = (even(W[k][:, None], 3)[:, 0] for k in ('arm', 'thigh', 'shin', 'head')); K = {}
    mid = np.interp(z, [.85, 1.0, 1.15, 1.35, 1.5, 1.6], [.005, 0, -.01, .0, .02, .015]); phi = np.degrees(np.arctan2(X, -(V[:, 1] - mid)))       # round the trunk: 0 in front, 90 at the side, 180 behind
    trunk = np.clip(1 - arm - head, 0, 1) * (1 - .5 * shin)
    def out(n, w, lo=0, hi=2.2): K[n] = (N * w[:, None] * .01, {}, lo, hi)
    def limb(a, b):         # along a bone 0..1, and round it: 0 in front, 90 outside, 180 behind, -90 inside
        a, b = J[a], J[b]; u = (b - a) / np.linalg.norm(b - a); o = np.array([1, 0, 0]) - u * u[0]; o /= np.linalg.norm(o); fr = np.array([0, -1, 0]) + u * u[1]; fr -= o * (fr @ o); fr /= np.linalg.norm(fr)
        q = M - a; return q @ u / np.linalg.norm(b - a), np.degrees(np.arctan2(q @ o, q @ fr))
    # the frame: shoulders out and up, with the whole arm; ribs
    girdle = np.clip(ramp(X, .05, .17) * ramp(z, 1.30, 1.44) * (1 - head) + arm, 0, 1); joints = {k: 1. for k in ('shoulder', 'elbow', 'wrist') + tuple(f'{g}{i}' for g in pose.FINGERS + ['thumb'] for i in (1, 2, 3, 4))}
    K['shoulders wider'] = (np.c_[side * girdle * .01, 0 * z, 0 * z], {k: np.array([.01, 0, 0]) for k in joints}, -1, 2)
    K['shoulders higher'] = (np.c_[0 * z, 0 * z, girdle * .01], {k: np.array([0, 0, .01]) for k in joints}, -1, 2.5)
    rib = bump(z, 1.33, .30) * trunk; K['ribs deeper'] = (np.c_[0 * z, np.clip((V[:, 1] - mid) / .11, -1.2, 1.2) * rib * .01, 0 * z], {}, -.5, 1.6); K['ribs wider'] = (np.c_[np.clip(V[:, 0] / .16, -1.2, 1.2) * bump(z, 1.27, .24) * trunk * .01, 0 * z, 0 * z], {}, -.5, 1.6)
    apart = np.maximum(ramp(X, .0, .075), (z < .855) * 1.) * ramp(z, 1.10, .95) * (1 - arm); K['hips wider'] = (np.c_[side * apart * .01, 0 * z, 0 * z], {k: np.array([.01, 0, 0]) for k in ('hip', 'knee', 'ankle', 'ball', 'toe')}, -.5, 2)      # the pelvis, and both legs with it
    # neck and trunk
    def near(p, q, r): p, q = np.array(p), np.array(q); d = q - p; t = np.clip((M - p) @ d / (d @ d), 0, 1); return bump(np.linalg.norm(M - p - t[:, None] * d, axis=1), 0, r)
    out('neck', bump(z, 1.60, .09) * (1 - .7 * head) * (X < .11), -1, 1.2)
    out('trapezius', near([.045, .045, 1.585], [.15, .03, 1.50], .085) * np.clip(1 - .6 * arm, 0, 1))
    out('chest upper', turn(phi, 30, 52) * bump(z, 1.41, .10) * trunk); out('chest lower', turn(phi, 34, 50) * bump(z, 1.32, .10) * trunk)
    out('upper back', turn(phi, 160, 55) * bump(z, 1.40, .16) * trunk); out('lats', turn(phi, 118, 52) * bump(z, 1.28, .18) * trunk)
    out('lower back', (turn(phi, 160, 42)) * bump(z, 1.14, .15) * trunk); out('mid back', turn(phi, 165, 52) * bump(z, 1.23, .13) * trunk, -.5, 1.5); out('stomach', turn(phi, 0, 62) * bump(z, 1.19, .15) * trunk, -1.2, 1.2); out('lower belly', turn(phi, 0, 62) * bump(z, 1.075, .10) * trunk, -2, 1); out('waist', turn(phi, 88, 58) * bump(z, 1.115, .15) * trunk, -2, 1)
    down = np.c_[0 * z, 0 * z, -np.ones(len(z))]; down -= N * (down * N).sum(1)[:, None]; K['stomach lower'] = (down * (bump(z, 1.125, .17) * turn(phi, 0, 95) * trunk)[:, None] * .01, {}, 0, 3)      # slides along the skin: navel and the bands across the stomach
    out('hips at the side', turn(phi, 95, 55) * bump(z, .955, .12)); out('glutes', turn(phi, 158, 52) * bump(z, .945, .12), 0, 1.2); out('glutes high', turn(phi, 158, 60) * bump(z, 1.0, .085), 0, 2.); out('glutes low', turn(phi, 165, 60) * bump(z, .868, .085) * (1 - .3 * thigh), -2.2, .3); out('groin', turn(phi, 0, 60) * bump(z, .95, .10), -.5, 1.6)
    # legs
    t, a = limb('hip', 'knee'); w = thigh
    out('thigh front', turn(a, 5, 75) * bump(t, .50, .50) * w); out('thigh outside', turn(a, 88, 62) * bump(t, .48, .48) * w); out('thigh back', turn(a, 180, 70) * bump(t, .50, .48) * w); out('thigh inside', turn(a, -90, 62) * bump(t, .35, .36) * w, -1.2, 1.5)
    out('thigh back high', turn(a, 180, 80) * bump(t, .16, .24) * np.clip(1.3 * w, 0, 1), 0, 2.)
    out('knee front', turn(a, 0, 60) * bump(t, 1.0, .16), -.5, 1.2); out('knee back', turn(a, 180, 60) * bump(t, 1.04, .18), -.5, 1.2); out('knee sides', (turn(a, 90, 55) + turn(a, -90, 55)) * bump(t, .97, .16), -.8, .3)
    t, a = limb('knee', 'ankle'); w = shin
    out('calf back', turn(a, 180, 80) * bump(t, .28, .30) * w); out('calf inside', turn(a, -100, 60) * bump(t, .30, .30) * w); out('calf outside', turn(a, 100, 60) * bump(t, .26, .30) * w)
    out('calf low', turn(a, 180, 80) * bump(t, .62, .30) * w); out('shin', turn(a, 15, 70) * bump(t, .40, .42) * w)
    # arms
    t, a = limb('shoulder', 'elbow'); w = np.clip(arm * 1.4, 0, 1)
    out('deltoid', turn(a, 90, 105) * bump(t, .16, .40) * w); out('biceps', turn(a, 0, 70) * bump(t, .62, .36) * w); out('triceps', turn(a, 180, 78) * bump(t, .52, .42) * w); out('upper arm outside', turn(a, 90, 60) * bump(t, .60, .36) * w, -.5, 1.5); out('upper arm inside', turn(a, -90, 60) * bump(t, .62, .34) * w, -.5, 1.5)
    t, a = limb('elbow', 'wrist'); [out(f'forearm {n}', turn(a, c, 75) * bump(t, .20, .36) * w, -.5, 1.6) for n, c in dict(front=0, outside=90, back=180, inside=-90).items()]; out('forearm top', (turn(a, 90, 70) + turn(a, -90, 70)) * bump(t, .10, .20) * w, -.5, 1.2); out('forearm middle', (turn(a, 90, 70) + turn(a, -90, 70)) * bump(t, .46, .24) * w, -1.2, .5); out('forearm low', bump(t, .72, .24) * w, -.8, .5); out('wrist', bump(t, 1.0, .20) * w, -.8, .5)
    # the hand: measured, not solved (its outline is hidden against the thigh)
    hand = ramp(t, .93, 1.08) * w; wr, el = J['wrist'], J['elbow']; far = [f'{g}{i}' for g in pose.FINGERS + ['thumb'] for i in (1, 2, 3, 4)]; mir = np.c_[side, np.ones(len(V)), np.ones(len(V))]; up = (el - wr) / np.linalg.norm(el - wr)
    al = J['middle1'] - wr; al = al / np.linalg.norm(al); ac = J['pinky1'] - J['index1']; ac = ac - al * (ac @ al); ac = ac / np.linalg.norm(ac); grow = lambda q: ((q @ al)[..., None] * al * 1. + (q @ ac)[..., None] * ac * .7 + (q @ np.cross(al, ac))[..., None] * np.cross(al, ac) * .1) * .1
    K['hands larger'] = (grow(M - wr) * mir * hand[:, None], {k: grow(np.array(J[k]) - wr) for k in far}, 0, 2)                     # 1 = a tenth longer, a little wider, hardly thicker
    K['wrists higher'] = (up * mir * (ramp(t, .35, 1.0) * w)[:, None] * .01, {k: up * .01 for k in far + ['wrist']}, 0, 2)
    for n in ('shoulders wider', 'shoulders higher', 'hips wider'): K[n] = (even(K[n][0], 4),) + K[n][1:]
    return K

if __name__ == '__main__':
    src, masks, out = sys.argv[1:4]; T0 = time.time(); body, eyes, J = C.man(src); me = body.data; V = np.array([v.co[:] for v in me.vertices]); F = [tuple(p.vertices) for p in me.polygons]
    rig = pose.build(J); pose.skin(body, rig); names = [g.name for g in body.vertex_groups]; W = {k: np.zeros(len(V)) for k in ('arm', 'thigh', 'shin', 'head')}
    part = lambda n: 'arm' if n[:-2].rstrip('123') in ('upperarm', 'forearm', 'hand', 'thumb', *pose.FINGERS) else 'thigh' if n.startswith('thigh') else 'shin' if n.startswith(('shin', 'foot', 'toes')) else 'head' if n == 'head' else None
    for i, v in enumerate(me.vertices):
        for g in v.groups:
            p = part(names[g.group])
            if p: W[p][i] += g.weight
    K = muscles(V, F, J, W); K[SLID] = (np.zeros_like(V), {}, -.6, .6); N = list(K); lo, hi = np.array([K[n][2] for n in N]), np.array([K[n][3] for n in N]); det = body.modifiers['Multires']
    R = {n: measure.Shape(measure.load(f'{masks}/{n}.png'), floor=f) for n, f in dict(front=1030, back=1030, side_l=1036, side_r=1036).items()}; A, B = measure.outline(R['front'], R['side_l']), measure.outline(R['back'], R['side_r'], 1)
    ARM = {.72: 7.5, .70: 7.1, .68: 6.6, .66: 6.2, .64: 6.3, .62: 7.35, .60: 7.05, .58: 6.2, .56: 5.25, .54: 4.45}      # the arm from the side, front to back, % of height: read by eye off both profiles, +-0.3
    FIXED = {'hands larger': 1.0, 'wrists higher': .9, 'stomach lower': 2.5, 'glutes low': -1.1, 'thigh back high': 2.0}      # his navel is 61.4% of the way up, the reference's 60%; wrist crease to fingertip is 10.5% of his height in the reference, 9.3% on the scan; the wrist sits .5% higher; his seat meets the thigh without a step, as under the reference's shorts
    keys = [k for k in A if k != 'leg 0.42']; want = np.array([np.nanmean([A[k], B[k]]) for k in keys]); err = np.array([abs(A[k] - B[k]) / 2 + (.007 if k.startswith('depth 0.') and float(k[6:]) < .36 else .0035) for k in keys])
    want, err = np.r_[want, [v / 100 for v in ARM.values()]], np.r_[err, [.003] * len(ARM)]; on_arm = W['arm'] > .5
    def stand(x, level):      # the last number of x slides the whole profile over the reference's, whose middle is only known to half a centimetre
        me.vertices.foreach_set('co', (V + sum(K[n][0] * a for n, a in zip(N, x))).ravel()); me.update(); j = {k: np.array(v, float) + sum((K[n][1].get(k, np.zeros(3)) * a for n, a in zip(N, x)), np.zeros(3)) for k, v in J.items()}
        bpy.context.view_layer.objects.active = rig; bpy.ops.object.mode_set(mode='EDIT')
        for n, h, t, _ in pose.bones(j): e = rig.data.edit_bones[n]; e.head, e.tail = h, t
        bpy.ops.object.mode_set(mode='OBJECT')
        for b in rig.pose.bones: b.matrix_basis.identity()
        det.show_viewport = level > 0; det.levels = level; pose.stand(rig); P, Fs = pose.baked(body); sd = measure.silhouette(P, Fs, 'side_l', 800); m = measure.outline(measure.silhouette(P, Fs, 'front', 800), sd)
        if level not in arm_of: n = len(V); own = np.r_[on_arm & (V[:, 0] > 0), np.zeros(len(P) - n, bool)]; arm_of[level] = [f for f in Fs if any(i < n and own[i] for i in f)] if level else [f for f in Fs if all(own[i] for i in f)]
        a = measure.silhouette(P, arm_of[level], 'side_l', 800); a.top, a.floor, a.H = sd.top, sd.floor, sd.H; return np.r_[[m[k] + (.01 * x[N.index(SLID)] if k.startswith('front') else 0) for k in keys], [np.ptp(np.array(r)) / a.H if (r := a.at(h)) else np.nan for h in ARM]], j
    arm_of = {}; fixed = np.array([n in FIXED for n in N]); x = np.array([FIXED.get(n, 0.) for n in N]); m, _ = stand(x, 1); c, _ = stand(x, 0); r = lambda m: np.nan_to_num((m - want) / err); say = lambda m: round(float(np.sqrt((r(m) ** 2).mean())), 2); print('as he comes', say(m), 'error bars off')
    G = np.nan_to_num(np.stack([(stand(x + np.eye(len(N))[i], 0)[0] - c) / err for i in range(len(N))], 1)); print('sliders tried', round(time.time() - T0), 's'); soft = .35; G[:, fixed] = 0
    for it in range(4):
        y, free = x.copy(), ~fixed
        for _ in range(20):
            Gf = G[:, free]; b = -r(m) + G @ x - G[:, ~free] @ y[~free]; y[free] = np.linalg.solve(Gf.T @ Gf + soft * np.eye(free.sum()), Gf.T @ b); bad = free & ((y < lo) | (y > hi)); y = np.clip(y, lo, hi)
            if not bad.any(): break
            free &= ~bad
        x = x + (y - x) * (1 if it == 0 else .7); m, j = stand(x, 1); print('round', it + 1, say(m))
    print({n: round(float(a), 2) for n, a in zip(N, x)}); print('left over, % of height:', {k: round(float(q) * 100, 1) for k, q in zip(keys + [f'arm depth {h}' for h in ARM], m - want) if abs(q) > .006}); print('all rows:', {k: f'{w * 100:.1f} {(q - w) * 100:+.1f}' for k, q, w in zip(keys + [f'arm depth {h}' for h in ARM], m, want)}); print(round(time.time() - T0), 's')
    json.dump({n: float(a) for n, a in zip(N, x)}, open(out.replace('.blend', '-muscles.json'), 'w'), indent=1)
    # back to the modelling pose, the muscles as sliders
    me.vertices.foreach_set('co', V.ravel()); me.update(); body.modifiers.remove(body.modifiers['Armature'] if 'Armature' in body.modifiers else [q for q in body.modifiers if q.type == 'ARMATURE'][0]); body.parent = None; body.vertex_groups.clear(); bpy.data.objects.remove(rig)
    body.shape_key_add(name='as scanned', from_mix=False)
    for n, a in zip(N, x):
        if n == SLID: continue
        k = body.shape_key_add(name=n, from_mix=False); k.data.foreach_set('co', (V + K[n][0]).ravel()); k.slider_min, k.slider_max = -3, 4; k.value = a
    det.show_viewport = True; det.levels = det.render_levels = 2; J = j
    pose.finish(body, eyes, J, out, H, note="Blender Studio Human Base Meshes 1.4.1, 'Body Male - Realistic', Dan Ulrich, CC0, built up: each shape key is one muscle, 1 = 1 cm. Set them all to 0 for the scan as it came. Modelling pose: set the skeleton to Rest Position.")

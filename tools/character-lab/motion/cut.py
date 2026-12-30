"""One move of the game's, played by the lab's body and written as a GLB: a saber form's cuts with the hilt in his hands, or a bare-handed move.
    python cut.py <body.npz> <take.json from game/record.mjs> <move> <out.glb> [bare]"""
import sys
from man import *; from play import *; import glb
body, take, move, out, *bare = sys.argv[1:]; r = Rig(body); t = Take(take, move); R, root, K = onto(r, t); R = solve(r, t, R, root, K)
if bare: how, extra = {'.R': 'run', '.L': 'run'}, []
else: w = wield(r, t, R, root, K); how, extra = {'.R': 'grip', '.L': [('easy', 1 - w), ('grip', w)]}, saber(r)      # w: how much of the left hand is on the hilt, frame by frame
L = r.local(R); fingers(r, L, how, t.n); r.helpers(L); glb.write(out, r, meshes(r) + extra, {move: (L, root)}, fps=60); print(out, t.n, 'frames,', 'bare hands' if bare else f'left hand on the hilt for {(w > .5).mean():.0%} of it')

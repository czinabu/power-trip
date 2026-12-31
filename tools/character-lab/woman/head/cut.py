"""HER HEAD CUT OUT OF THE FULL BODY, in the modelling pose: base.npz (the fine skin of head and neck, which cage face every fine face belongs to, the eyes) and loops.npz (which faces lie inside mouth, nose and lids, and the borders where they begin)."""
import numpy as np, json, sys
r=np.load('../light/read.npz',allow_pickle=True); P,N,Q=r['P'],r['N'],r['Q'].reshape(-1,4); L,c,u=r['loops'],r['count'],r['uv']; Z=1.36
f_of=np.repeat(np.arange(len(c)),c*16)      # a face of c corners becomes c*4^(level-1) fine ones
assert len(f_of)==len(Q)
keep=(P[Q][:,:,2]>Z).all(1)&(abs(P[Q][:,:,0])<.2).all(1); q=Q[keep]; use,inv=np.unique(q,return_inverse=True); q=inv.reshape(-1,4)
d=np.load('../light/body-light.npz',allow_pickle=True); eyes=json.loads(str(d['eyes']))
print(len(use),len(q),[ (e[0],len(e[1]),len(e[2])) for e in eyes]); E=np.array(eyes[0][1]); print('eye',E.min(0),E.max(0)); print('head',P[use].min(0),P[use].max(0))
np.savez('base.npz',P=P[use],N=N[use],Q=q,use=use,face=f_of[keep],cage=use<L.max()+1,eyes=str(d['eyes']))

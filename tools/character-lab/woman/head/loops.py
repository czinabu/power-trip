"""Which faces of the net lie inside her mouth, her nose and behind her lids, and the border of each: loops.npz."""
import os,sys,numpy as np; sys.path.insert(0,os.path.join(os.path.dirname(os.path.abspath(__file__)),'..','..'))
import light
r=np.load('../light/read.npz',allow_pickle=True); z={k:r[k] for k in r.files}; name,side=light.pieces(z); L,c,P=z['loops'],z['count'],z['P']; st=np.r_[0,np.cumsum(c)[:-1]]
fid=np.repeat(np.arange(len(c)),c); mid=np.add.reduceat(P[L],st)/c[:,None]; seen=[]
from scipy import sparse as sp
nxt=np.arange(len(L))+1; nxt[st+c-1]=st; e=np.sort(np.stack([L,L[nxt]],1),1); key=e[:,0]*10**6+e[:,1]; o=np.argsort(key); same=key[o][1:]==key[o][:-1]; a,b=fid[o][:-1][same],fid[o][1:][same]; E=e[o][:-1][same]
ins=name=='inside'; m=ins[a]&ins[b]; n,lab=sp.csgraph.connected_components(sp.coo_matrix((np.ones(m.sum()),(a[m],b[m])),(len(c),)*2),directed=False)
for k in np.unique(lab[ins]): f=lab==k; print('inside',k,f.sum(),mid[f].min(0).round(4),mid[f].max(0).round(4))
print('head faces',(name=='head').sum(),'ear',(name=='ear').sum())
# borders between inside and head
B={}
for k in np.unique(lab[ins]):
    q=((lab[a]==k)&ins[a]&~ins[b])|((lab[b]==k)&ins[b]&~ins[a]); v=np.unique(E[q]); print(k,'border',q.sum(),len(v),P[v].min(0).round(4),P[v].max(0).round(4)); B[str(k)]=E[q]
# open edges
o1=np.ones(len(o),bool); o1[1:]&=~same; o1[:-1]&=~same; op=e[o][o1]; op=op[P[op][:,:,2].min(1)>1.4]; print('open edges',len(op)); 
m=sp.coo_matrix((np.ones(len(op)),(op[:,0],op[:,1])),(len(P),)*2); n2,l2=sp.csgraph.connected_components(m,directed=False)
for k in np.unique(l2[np.unique(op)]): v=np.flatnonzero(l2==k); print('hole',len(v),P[v].min(0).round(4),P[v].max(0).round(4))
np.savez('loops.npz',name=name.astype('U11'),lab=lab,ins=ins,**{'b'+k:v for k,v in B.items()})

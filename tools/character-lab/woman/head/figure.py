"""HER WHOLE FIGURE FOR THE STAGE: figure.json. The light body with its joints and moves, her own head on it with the joints of her face, eyes, brows, lashes, teeth and tongue, and hair, whose tail hangs on joints of its own. She wears shorts and a sports top.
figure.py <hairstyles...>, always with all of them (tied bob curls), or the one left out has no hair to show"""
import sys,json,base64,numpy as np; from PIL import Image; from scipy.spatial import cKDTree
import glb, joints as J; from pack import *; from eyes import eye; from hairs import brows,lashes; from own import smooth,own
z=np.load('head.npz'); P=z['P']; Pm=own(z['P0'],False)
def ball(P,c,r): X=np.c_[abs(P[:,0]),P[:,1:]]; d=(((X-np.array(c))/np.array(r))**2).sum(1); return np.clip(1-d,0,1)**2
quiet=np.maximum.reduce([ball(Pm,(.0335,-.142,1.641),(.030,.03,.022)),ball(Pm,(.010,-.165,1.600),(.034,.040,.028)),ball(Pm,(0,-.160,1.570),(.044,.04,.024)),1.3*ball(Pm,(.0655,-.050,1.581),(.016,.030,.024)),.8*smooth(.0655,.069,abs(Pm[:,0]))*(Pm[:,2]<1.66)*smooth(1.566,1.576,Pm[:,2])*smooth(-.09,-.07,Pm[:,1])*smooth(0,-.02,Pm[:,1])])
ink=(1-.55*smooth(-.095,-.135,Pm[:,1]))*(1-smooth(0,.45,quiet))*.8*(1-z['inside'])
def head(): 
    out=[part('skin','skin',P,z['T'],N=z['N'],C=np.ones(len(P)),uv=z['uv'],pic='face',ink=ink)]
    for s in (1,-1):
        for q in eye(s):
            n=q['name'].split('.')[0]; C=q['C']; out.append(part(q['name'],{'white':'sclera','iris':'eyes','glint':'sclera'}[n],q['P'],q['F'],C=C/{'white':(.62,.60,.57),'iris':(.105,.050,.022),'glint':(2,2,2)}[n],over=dict(noRim=1),shadow=False))
        B,F,C,O=brows(s); out.append(part('brow'+'RL'[s>0],'hair',B,F,N=O,C=C,over=dict(noRim=1,side=2),shadow=False))
        for up in (True,False): B,F,C,O=lashes(s,up); out.append(part(('lash' if up else 'lashlow')+'RL'[s>0],'hair',B,F,N=O,C=np.full(len(B),1.),over=dict(noRim=1,side=2,c=0x0b0706),shadow=False))
    return out
def strands(path='strand.png',S=512):      # the hair's own picture: fine strands, light and dark (red) and how far each stands out (green)
    from scipy import ndimage as nd
    r=np.random.default_rng(1); a=np.zeros((S,S)); 
    for sx,sy,k in ((.7,60,.9),(1.6,110,1.0),(4.0,160,.8),(9,200,.45)): g=nd.gaussian_filter(r.normal(size=(S,S)),(sy,sx),mode='wrap'); a+=k*g/g.std()
    a/=a.std(); red=np.clip(.80+.11*a,.35,1.0); gr=np.clip(.5+.16*a,0,1); Image.fromarray((np.stack([red,gr,gr],-1)*255).astype('u1')).save(path)
def hairs_of(name):
    h=np.load(name+'.npz'); keys=sorted({k.rsplit('_',1)[0] for k in h.files}); out=[]
    for k in keys:
        P,F,C=h[k+'_P'],h[k+'_F'],h[k+'_C']
        if k=='band': out.append(part(k,'leather',P,F,C=C,ink=.35,when='hair='+name))
        elif k=='dome': out.append(part(k,'hair',P,F,C=C,uv=np.zeros((len(P),2)),curl='curl',ink=.10*smooth(.62,.80,C),over=dict(noRim=1),when='hair='+name))
        elif k.startswith('baby'): out.append(part(k,'hair',P,F,N=h[k+'_N'],C=C,over=dict(noRim=1,side=2),shadow=False,when='hair='+name))
        else: out.append(part(k,'hair',P,F,C=C,uv=(h[k+'_V'] if len(h[k+'_V'])==len(P) else exit(f'{name} {k}: no places on the picture')),strand='strand',ink=dict(swept=.16,loose=.10,bob=.18,inner=0.,over=.09,ends=.05,curls=0.,under=0.).get(k,.22)*(1-smooth(*((.26,.44) if k=='bob' else (.50,.92)),h[k+'_t'])*(k in ('tail','loose','over','bob','ends'))),over=dict(side=2,noRim=1) if k=='curls' else dict(side=2) if k in ('bob','inner','ends') else {},when='hair='+name))
    return out
# her head's joints and what moves with them
j=np.load('joints.npz',allow_pickle=True); NAMES=[str(n) for n in j['names']]; AT={n:a for n,a in zip(NAMES,j['at'])}; ON={n:str(o) for n,o in zip(NAMES,j['on'])}; SHUT=float(j['shut'])
order=['head']+NAMES[1:]; number={'root':0,**{n:i+1 for i,n in enumerate(order)}}
def four(W):      # the four largest shares a point, by joint number
    W=np.asarray(W); i=np.argsort(-W,1)[:,:4]; s=np.take_along_axis(W,i,1); s=s/s.sum(1,keepdims=True); return np.array([number[n] for n in NAMES])[i],s
W=j['W']; outer=np.flatnonzero(~z['inside']); TREE=cKDTree(P[outer])
def shares(p,among=None):      # as the skin beneath a spot
    k=outer if among is None else np.flatnonzero(among); t=TREE if among is None else cKDTree(P[k]); d,i=t.query(p,3); w=1/(d+1e-4)**2; w/=w.sum(1,keepdims=True); return (W[k[i]]*w[...,None]).sum(1)
def solid(n,k): w=np.zeros((k,len(NAMES))); w[:,NAMES.index(n)]=1; return four(w)
def hairs(w,each): foot=w.reshape(-1,each,w.shape[1])[:,:2].mean(1); return np.repeat(foot,each,0)
def moving(parts):
    for q in parts:
        n=q['name']; p=np.frombuffer(base64.b64decode(q['P']['b']),'<f4').reshape(-1,3); p=np.stack([p[:,0],-p[:,2],p[:,1]],1); s=n[-1] if n[-1] in 'RL' else ''
        if n=='skin': w=four(W)
        elif n[:3]=='bro': w=four(hairs(shares(p),7))
        elif n[:4]=='lash': low=n.startswith('lashlow'); e=z['eye'+s]; q3=(e>=2)&(e<=3)&~z['inside']&(W[:,NAMES.index(('low' if low else 'lid')+'LR'[s=='L'])]>.02); w=four(hairs(shares(p,q3),7 if low else 9))
        elif n.split('.')[0] in ('white','iris'): w=solid('eye'+'LR'[n.endswith('.L')],len(p))
        elif n.split('.')[0]=='glint': w=np.zeros((len(p),len(NAMES))); w[:,NAMES.index('eye'+'LR'[n.endswith('.L')])]=.5; w[:,0]=.5; w=four(w)
        else: w=solid('head',len(p))
        q['wi'],q['w']=b(w[0],'u2'),b(w[1],'f4')
    return parts
def mouth():
    t=np.load('teeth.npz'); out=[]
    for k,joint in (('upper','head'),('lower','jaw'),('gumup','head'),('gumlow','jaw'),('tongue','jaw')): out.append(part(k,'sclera',t[k+'_P'],t[k+'_T'],C=t[k+'_C'],w=solid(joint,len(t[k+'_P'])),over=dict(noRim=1,c=0xffffff),shadow=False))
    return out
# the light body, and her head on it
GB,GP,GM=glb.read('light-body.glb'); d=np.load('../light/body-light.npz',allow_pickle=True); SHOWN=np.unique(d['skinT'][d['skinShow']]); at=np.full(len(d['skin']),-1); at[SHOWN]=np.arange(len(SHOWN)); H=z['use']; back=lambda p: np.stack([p[:,0],-p[:,2],p[:,1]],1)
BN=[q['n'] for q in GB]; bones=[dict(n=q['n'],p=q['p'],t=[float(v) for v in q['t']]) for q in GB]; hb=BN.index('head'); world=[]; 
for q in GB: world.append(np.array(q['t'],float)+(world[q['p']] if q['p']>=0 else 0))
HEAD=world[hb]; num={n:i for i,n in enumerate(BN)}
for n in NAMES[1:]: up='head' if ON[n]=='head' else ON[n]; o=HEAD if up=='head' else J.three(AT[up]); num[n]=len(bones); bones.append(dict(n=n,p=num[up],t=[float(v) for v in J.three(AT[n])-o]))
TAIL=[]      # joints down the middle of the tail: name, place
def give(W1,own=None):      # shares by joint number, from a table over the face's joints; its 'head' column stands for the body's own shares there
    W1=np.asarray(W1,float); n=len(W1); out=np.zeros((n,len(bones)))
    for i,k in enumerate(NAMES): out[:,num[k]]+=W1[:,i]
    if own is not None: s=out[:,num['head']].copy(); h=own[:,hb]; out*=h[:,None]; out[:,:len(BN)]+=own*(np.arange(len(BN))!=hb)      # (what her neck and chest carry stays theirs)
    i=np.argsort(-out,1)[:,:4]; s=np.take_along_axis(out,i,1); return i,s/s.sum(1,keepdims=True)
def full4(j4,w4): o=np.zeros((len(j4),len(BN))); [np.add.at(o,(np.arange(len(j4)),j4[:,k].astype(int)),w4[:,k]) for k in range(4)]; return o
def calm(p,n):      # her ink on the body: none in the hollow before the shoulder's slope, where it would draw a stray hair of a line, not an edge
    f=lambda c,r: np.clip(1-(((np.c_[abs(p[:,0]),p[:,1:]]-np.array(c))/np.array(r))**2).sum(1),0,1); a=np.maximum(f((.080,-.045,1.447),(.052,.060,.045)),f((.055,-.035,1.480),(.040,.075,.045))); return .8*(1-np.maximum(smooth(0,.35,a)*smooth(.05,.35,-n[:,1]-.25*n[:,2]),smooth(0,.4,f((.077,-.022,1.442),(.040,.044,.026)))))
def hollow(p,T,n):      # how hollow each spot is (1/m, below 0 where it bulges): a hollow is never the edge of her, so no ink there at the foot of her neck, where it left a tick by the strap
    _,g=np.unique(p.round(5),axis=0,return_inverse=True); g=g.ravel(); m=g.max()+1; q=np.zeros((m,3)); q[g]=p; N=np.zeros((m,3)); np.add.at(N,g,n); N/=np.maximum(np.linalg.norm(N,axis=1,keepdims=True),1e-9); e=np.unique(np.sort(np.r_[g[T[:,[0,1]]],g[T[:,[1,2]]],g[T[:,[2,0]]]],1),axis=0); e=e[e[:,0]!=e[:,1]]; L=np.zeros((m,3)); c=np.zeros(m)
    for a,b_ in ((0,1),(1,0)): v=q[e[:,b_]]-q[e[:,a]]; np.add.at(L,e[:,a],v/(v**2).sum(1)[:,None]); np.add.at(c,e[:,a],1)
    return ((L*N).sum(1)/np.maximum(c,1)*2)[g]
def edge(p,T):
    _,g=np.unique(p.round(5),axis=0,return_inverse=True); g=g.ravel(); e=np.sort(np.r_[g[T[:,[0,1]]],g[T[:,[1,2]]],g[T[:,[2,0]]]],1); e,c=np.unique(e,axis=0,return_counts=True); r=np.unique(e[c==1]); q=np.zeros((g.max()+1,3)); q[g]=p; return q[r]
def hem(p,T):      # how far each point of a cloth is from its edge: no ink runs along an edge that lies on the skin
    _,g=np.unique(p.round(5),axis=0,return_inverse=True); g=g.ravel(); e=np.sort(np.r_[g[T[:,[0,1]]],g[T[:,[1,2]]],g[T[:,[2,0]]]],1); e,c=np.unique(e,axis=0,return_counts=True); r=np.unique(e[c==1]); q=np.zeros((g.max()+1,3)); q[g]=p; return cKDTree(q[r]).query(p)[0] if len(r) else np.ones(len(p))
def under(hems):      # skin the light body leaves out because cloth lies on it, near a cloth's edge: from the side one sees in under a strap
    F=d['skinT'][~d['skinShow']]; c=d['skin'][F].mean(1); return F[(cKDTree(hems).query(c)[0]<.012)&(cKDTree(d['skin'][SHOWN]).query(c)[0]<.012)]      # (and near skin that shows: not along the seam of waistband and shorts, where it came through at the crease of a raised leg)
def figure(styles):
    sk=GP['skin']; own=full4(sk['JOINTS_0'],sk['WEIGHTS_0']); inhead=np.zeros(len(d['skin']),bool); inhead[H]=True; T=sk['T']; Tb=T[~(inhead[SHOWN[T]].all(1))]; u=np.unique(Tb); new=np.full(len(SHOWN),-1); new[u]=np.arange(len(u)); parts=[]
    Pb,Nb=back(sk['POSITION'][u]),back(sk['NORMAL'][u]); Fu=under(np.concatenate([edge(back(GP[n]['POSITION']),GP[n]['T']) for n in ('shorts','shorts band')])); v=np.setdiff1d(np.unique(Fu),SHOWN[u]); full=normals(d['skin'],d['skinT'].astype(int)); to=np.full(len(d['skin']),-1); to[SHOWN[u]]=np.arange(len(u)); to[v]=len(u)+np.arange(len(v)); near_=cKDTree(d['skin'][SHOWN]).query(d['skin'][v])[1]; print('skin under the edges',len(Fu),'triangles')
    q=part('body','skin',np.r_[Pb,d['skin'][v]-full[v]*.0004],np.r_[new[Tb],to[Fu]],N=np.r_[Nb,full[v]],uv=d['skinUV'][np.r_[SHOWN[u],v]],ink=np.r_[calm(Pb,Nb)*(1-smooth(8,26,hollow(Pb,new[Tb],Nb))*smooth(1.415,1.43,Pb[:,2])),np.zeros(len(v))],w=(np.r_[sk['JOINTS_0'][u],sk['JOINTS_0'][near_]].astype(int),np.r_[sk['WEIGHTS_0'][u],sk['WEIGHTS_0'][near_]])); q['normal']='normal'; parts.append(q)
    p=head(); lowN=back(sk['NORMAL'][at[H]]); k=smooth(1.515,1.480,P[:,2])[:,None]; N=np.array(z['N']); N=N*(1-k)+lowN*k; N/=np.linalg.norm(N,axis=1,keepdims=True); p[0]['N']=b(three(N),'f4'); p[0]['uv1']=b(d['skinUV'][H],'f4'); p[0]['normal']='normal'; p[0]['channel']=1; low_=smooth(1.52,1.50,P[:,2]); p[0]['ink']=b(np.maximum(ink,.8*k[:,0])*(1-low_*(1-calm(P,N)/.8*(1-smooth(8,26,hollow(P,z['T'],N))))),'f4')
    p=moving(p); p[0]['wi'],p[0]['w']=[b(a,c) for a,c in zip(give(W,own[at[H]]),('u2','f4'))]
    for q in p[1:]+mouth(): 
        if q in p: pass
        i=np.frombuffer(base64.b64decode(q['wi']['b']),'<u2').reshape(-1,4).astype(int); w=np.frombuffer(base64.b64decode(q['w']['b']),'<f4').reshape(-1,4); m=np.array([0]+[num[n] for n in order]); q['wi']=b(m[i],'u2'); parts.append(q)
    parts.insert(1,p[0])
    for n in styles: parts+=hairs4(n)
    for n,c in (('shorts',0x343a44),('shorts band',0x1d2026)): g=GP[n]; p_=back(g['POSITION']); parts.append(part(n,'leather',p_,g['T'],N=back(g['NORMAL']),ink=.7*smooth(.002,.016,hem(p_,g['T'])),C=(1+1.9*(p_[:,2]>1.27) if n=='shorts band' else np.ones(len(p_))),w=(g['JOINTS_0'].astype(int),g['WEIGHTS_0']),over=dict(c=c)))      # (the binding round straps and neck in the cloth's own colour, the bands at waist and ribs dark)
    return parts
def chain(C,name):      # a row of joints along C, hung from her head
    up=num['head']; o=HEAD; ids=[]
    for i,c in enumerate(C): c=J.three(np.asarray(c)); n=f'{name}{i}'; num[n]=len(bones); bones.append(dict(n=n,p=up,t=[float(v) for v in c-o])); up=num[n]; o=c; ids.append(num[n])
    TAIL.append(ids); return ids
def hairs4(style):
    out=hairs_of(style); h=np.load(style+'.npz')
    for q in out:
        p=np.frombuffer(base64.b64decode(q['P']['b']),'<f4').reshape(-1,3); p=back(p); i=np.zeros((len(p),4),int); i[:,0]=num['head']; w=np.zeros((len(p),4)); w[:,0]=1
        if q['name']=='tail':
            import tied; C=tied.middle(); s=np.r_[0,np.cumsum(np.linalg.norm(np.diff(C,axis=0),axis=1))]; t=np.array([.02,.055,.105,.165,.225,s[-1]]); K=np.stack([np.interp(t,s,C[:,j]) for j in range(3)],1); ids=chain(K,'tail')
            fine=np.stack([np.interp(np.linspace(0,s[-1],300),s,C[:,j]) for j in range(3)],1); a=np.linspace(0,s[-1],300)[cKDTree(fine).query(p)[1]]; x=np.interp(a,np.r_[0,t],np.arange(7)); k=np.clip(np.floor(x).astype(int),0,5); f=x-k; f=f*f*(3-2*f); row=np.array([num['head']]+ids); i[:,0]=row[k]; i[:,1]=row[np.minimum(k+1,5)]; w[:,0]=1-f; w[:,1]=f; q['tail']=1
        q['wi'],q['w']=b(i,'u2'),b(w,'f4')
    return out
if __name__=='__main__':
    strands(); parts=figure(sys.argv[1:]); pics=dict(face=picture('face.png'),strand=picture('strand.png'),fold=picture('fold.png'),curl=picture('curl.png'),normal=picture('../light/light-normal.png'))
    moves={n:[dict(n=c[0],path=c[1],t=b(c[2],'f4'),v=b(c[3],'f4')) for c in m if c[0]!='saber'] for n,m in GM.items()}
    json.dump(dict(bones=bones,parts=parts,pics=pics,shut=SHUT,K=float(j['K']),moves=moves,tail=TAIL),open('figure.json','w')); import os; print('figure',len(parts),'parts',len(bones),'joints',os.path.getsize('figure.json')>>20,'MB'); print({q['name']:len(q['T']['b'])*3//4//12 for q in parts if len(q['T']['b'])>40000})

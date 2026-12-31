"""HER EYES: a white ball, an iris lying a little inside it with its fibres, dark rim and pupil, one light in it. Colours are linear."""
import numpy as np
from own import smooth
C=np.array([.0334769,-.1321845,1.6403521]); R=.01215; IRIS=.0060; PUPIL=.0024
def disc(n,rings):      # triangles of rings of n points round a middle point (0)
    F=[(0,1+i,1+(i+1)%n) for i in range(n)]
    for k in range(rings-1): a,b=1+k*n,1+(k+1)*n; F+=[t for i in range(n) for t in ((a+i,b+i,b+(i+1)%n),(a+i,b+(i+1)%n,a+(i+1)%n))]
    return np.array(F)
def cap(half,n,rings,r=1.0,power=1.0):      # points of a ball about -y, from its front, out to `half`
    out=[(0,-r,0)]; 
    for k in range(1,rings+1): a=half*(k/rings)**power; out+=[(np.sin(a)*np.cos(t),-np.cos(a)*r,np.sin(a)*np.sin(t)) for t in np.arange(n)/n*2*np.pi]
    return np.array(out)
def look(P,yaw,pitch):      # turned: yaw to her left (+x), pitch up
    a,b=np.radians(yaw),np.radians(pitch); x,y,z=P.T; y,z=y*np.cos(b)+z*np.sin(b),-y*np.sin(b)+z*np.cos(b); x,y=x*np.cos(a)-y*np.sin(a),x*np.sin(a)+y*np.cos(a); return np.stack([x,y,z],1)
def eye(s,colour=(.105,.050,.022),yaw=0,pitch=0):
    c=C*np.array([s,1,1]); n=56; parts=[]
    B=cap(np.radians(105),n,18); a=np.arccos(-B[:,1]); lim=np.arcsin(IRIS/R); B[:,1]+= -.0*a
    # the ball: a hole-free white, dipping in under the iris; pinker towards the corners
    dip=smooth(lim*1.02,lim*.90,a); W=B*(R-dip[:,None]*.0008); X=abs(B[:,0]); white=np.array([.62,.60,.57]); red=np.array([.52,.36,.32]); k=smooth(.55,.98,X)[:,None]; Cw=white*(1-k)+red*k; lid=smooth(.0046,.0001,.0048-(B[:,2]*R-.0002)); Cw=Cw*(1-.62*smooth(.0016,.0052,B[:,2]*R))[:,None]*(1-.18*smooth(-.0028,-.0050,B[:,2]*R))[:,None]
    parts.append(('white',W,disc(n,18),Cw,'eye'))
    # the iris: a shallow bowl behind the surface of the eye
    nr=12; rr=np.r_[0,np.linspace(PUPIL*.75,IRIS*1.015,nr)]; P=[(0,0,0)]; col=[(.002,.002,.002)]; rng=np.random.default_rng(3); fib=rng.normal(size=n); fib=(fib+np.roll(fib,1)*.4)/1.1
    for r in rr[1:]:
        for i in range(n):
            t=i/n*2*np.pi; P.append((r*np.cos(t),0,r*np.sin(t))); q=r/IRIS
            v=1+.24*fib[i]*np.sin(np.pi*np.clip((q-.35)/.6,0,1)); low=.5-.5*np.sin(t); ring=(1.1+1.1*low)*np.exp(-((q-.60)/.16)**2); base=np.array(colour)*(1.0*v+.8*ring); dark=smooth(.80,1.0,q); base=base*(1-.88*dark); pup=smooth(PUPIL/IRIS*1.06,PUPIL/IRIS*.94,q); up=1-.45*np.clip((r*np.sin(t)-.0012)/.0045,0,1); col.append(tuple((base*(1-pup)+.002*pup)*up))
    P=np.array(P); h=np.linalg.norm(P[:,[0,2]],axis=1); P[:,1]=-(np.sqrt(R*R-np.minimum(h,IRIS)**2)-.00025*0)-.00012+.0007*smooth(IRIS,0,h)      # (almost on the ball's own curve)
    parts.append(('iris',P,disc(n,nr),np.array(col),'iris'))
    g=cap(.10,14,2)*(R+.0004); parts.append(('glint',look(g,-17 if s>0 else -17,20),disc(14,2),np.ones((len(g),3))*3,'glint'))
    out=[]
    for name,P,F,col,kind in parts: out.append(dict(name=f'{name}.{"L" if s>0 else "R"}',P=look(P,yaw,pitch)*1.0+c if name!='glint' else P+c,F=F,C=np.asarray(col),kind=kind))
    return out

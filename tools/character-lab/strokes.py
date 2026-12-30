"""Round 2's sculpting plan for candidate C, as a sculptor's strokes. Places are % of his height, across from his middle and up from the
floor, read off the reference; r is the brush's reach (% of height), mm how far it raises (+) or presses in (-).
python3 strokes.py recipes/c-round-2.json     then     python -I define_c.py <body.blend> recipes/c-round-2.json <out.blend>"""
import json, sys
S=[]
def st(view,pts,r,mm,both=True,**k): S.append(dict(view=view,pts=pts,r=r,mm=round(mm,2),both=both,**k))
def front(k=1.):
    st('front',[[0,71.8],[0,68],[0,65],[0,62.4]],.95,-2.6*k,False)                                   # the line down the middle
    st('front',[[2.5,70.4],[2.5,66],[2.4,61],[2.2,58]],3.0,1.6*k)                                    # the stomach muscle as a whole
    for h,e,mm in ((68.6,.6,2.0),(65.1,.45,2.8),(61.7,.8,2.6)): st('front',[[.35,h+.1],[2.2,h-.15],[3.9,h+e]],.95,-mm*k)  # the bands across it
    for h,r,mm in ((70.1,1.8,1.0),(66.85,1.9,2.4),(63.4,1.9,2.4)): st('front',[[1.6,h],[2.9,h+.15]],r,mm*k)
    st('front',[[5.0,69.6],[4.95,66],[4.8,63],[4.8,60.5],[4.5,57.6]],1.1,-2.6*k)                    # its outer edge
    for a,b,c in (([9.2,70.6],[7.6,69.1],[6.1,67.3]),([8.9,67.9],[7.4,66.3],[5.9,64.6]),([8.4,65.2],[7.2,63.8],[5.9,62.3])): st('front',[a,b,c],.9,-2.6*k)     # fingers of muscle over the ribs
    for a,b,c in (([9.1,69.2],[7.6,67.7],[6.2,66.0]),([8.7,66.5],[7.4,65.0],[6.1,63.4])): st('front',[a,b,c],1.05,2.0*k)
    st('front',[[6.8,61.4],[6.7,58.8]],2.1,1.6*k)
    st('front',[[0,60.75]],.75,-3.0*k,False,taper=False)                                             # navel
    st('front',[[.9,71.7],[3.2,70.6],[5.6,69.9],[8.0,70.6],[9.6,72.4]],.9,-1.6*k)                    # under the chest
    st('front',[[9.7,75.5],[9.3,78.2],[8.2,80.8]],1.4,-1.5*k)                                        # chest and shoulder
    st('front',[[3.2,78.6],[6.2,77.6]],4.0,1.4*k); st('front',[[4.4,72.4],[7.6,72.6]],1.9,-1.8*k)
def back(k=1.):
    st('back',[[2.6,65.6],[3.8,64.0],[5.2,63.0],[7.4,62.5]],1.2,-2.8*k,taper=.35)                              # lower edge of the lats
    st('back',[[7.8,71.4],[6.6,68.2],[5.2,66.2]],3.1,3.2*k,taper=.4)
    st('back',[[5.2,73.0],[4.3,70.0],[3.6,66.8]],1.2,-1.8*k,taper=.4)
    st('back',[[3.5,81.2],[3.8,78.7],[4.6,76.6],[6.4,75.0]],1.15,-2.2*k); st('back',[[2.0,80.5],[1.9,76.5],[1.5,73.0]],1.6,1.6*k)                              # inner edge of the shoulder blade
    st('back',[[6.4,79.6],[7.4,78.0]],2.2,1.6*k)
    st('back',[[2.3,71],[2.1,66],[1.9,61.5],[1.7,56.4]],1.5,2.8*k,taper=.45); st('back',[[0,70],[0,56.8]],.8,-2.4*k,False,taper=.4)       # the two columns beside the spine
    st('back',[[3.9,62.0],[3.4,57.0]],1.1,-1.8*k,taper=.4); st('back',[[5.8,60.4],[5.6,58.6]],1.9,1.2*k)
def arms(k=1.):
    st('front',[[11.2,75.4],[12.8,73.7],[14.2,71.9]],.9,-2.0*k); st('front',[[15.6,74.4],[14.7,72.0]],.8,-1.4*k)      # the shoulder muscle ends in a point
    st('front',[[13.6,76.0],[14.3,73.6]],1.3,1.6*k)
    st('back',[[14.1,73.4],[14.2,69.4]],.9,-1.8*k); st('back',[[14.3,68.6],[14.4,65.4]],1.2,-1.6*k)
    st('back',[[15.7,72.6],[15.8,69.6]],1.3,1.7*k); st('back',[[12.2,73.2],[12.0,69.4]],1.4,1.7*k)
def legs(k=1.):
    st('front',[[10.9,45.0],[9.9,41.0],[8.6,37.2],[7.7,34.6],[6.9,32.8]],1.1,-4.4*k)                 # the long line down the thigh, hip to inside of the knee
    st('front',[[6.6,39.4],[5.7,36.4],[5.35,34.2]],2.1,5.4*k,taper=.2)                                 # the teardrop above the knee
    st('front',[[7.2,33.2],[6.3,31.9],[5.2,31.5],[4.1,32.4]],.9,-3.4*k)                               # and its lower edge
    st('front',[[10.9,42.0],[10.2,37.8],[9.5,35.2]],1.8,4.0*k); st('front',[[10.3,33.9],[9.4,32.9]],.9,-2.4*k)      # the outer one, ending higher
    st('front',[[7.9,44.0],[7.5,40.0],[7.1,36.8]],2.1,2.8*k)
    st('front',[[2.2,42.6],[3.4,39.6],[4.5,36.8]],1.0,-2.2*k)
    st('front',[[7.5,30.4],[7.5,29.4]],1.5,2.8*k,taper=0); st('front',[[6.1,28.1],[7.4,27.3],[8.7,28.1]],.85,-2.2*k)      # kneecap
    st('front',[[5.7,30.8],[5.9,29.0]],.9,-2.0*k); st('front',[[9.2,31.2],[9.1,29.4]],.9,-1.8*k); st('front',[[7.5,26.6],[7.6,25.6]],.9,1.6*k)
    st('back',[[7.2,42.5],[7.4,38.0],[7.6,33.6]],1.0,-2.4*k); st('back',[[5.4,41.0],[5.6,37.0],[5.9,33.8]],1.8,2.4*k); st('back',[[9.4,41.0],[9.4,37.0],[9.3,33.4]],1.8,2.4*k)      # back of the thigh, two long muscles
def shins(k=1.):
    st('back',[[6.3,25.4],[6.0,21.4],[6.3,18.9]],1.8,4.4*k); st('back',[[9.8,25.8],[10.1,22.4],[9.8,19.9]],1.7,3.8*k)      # the two heads of the calf
    st('back',[[8.1,25.4],[8.0,21.4],[8.0,18.2]],.95,-2.4*k)
    st('back',[[5.0,18.1],[6.3,17.1],[7.6,17.8]],.95,-4.0*k); st('back',[[8.3,18.9],[9.5,18.1],[10.8,19.2]],.95,-3.6*k)
    st('front',[[6.9,24.6],[7.2,20.5],[7.6,16.0]],.9,-1.6*k); st('front',[[9.6,24.0],[9.7,20.0]],1.4,1.6*k)      # the shin's edge and the muscle beside it
def write(out,areas,level=(0.3,1.1,2.0),most=4.5): json.dump({"level":list(level),"most":most,"areas":areas,"strokes":S},open(out,'w'),indent=0)

if __name__ == '__main__':
    front(1.35); back(1.15); arms(1.1); legs(1.15); shins(1.25)
    write(sys.argv[1], {"stomach": .6, "chest": .4, "upper back": .6, "lower back": 0, "shoulder": .7, "upper arm": .8, "forearm": .7, "thigh": .7, "calf": .7, "knee": .3, "neck": .6, "seat": .3})

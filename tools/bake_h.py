import numpy as np,ctypes,cv2,time
L=ctypes.CDLL('/home/claude/tools/c/erode.so');fp=np.ctypeslib.ndpointer(np.float32,flags='C')
L.erode.argtypes=[fp,ctypes.c_int,ctypes.c_int,ctypes.c_int]+[ctypes.c_float]*3;L.thermal.argtypes=[fp,ctypes.c_int,ctypes.c_int,ctypes.c_float]
N=768
def noise(f,rs):
    g=rs.rand(f+4,f+4).astype(np.float32);sc=N/f;a=cv2.resize(g,None,fx=sc,fy=sc,interpolation=cv2.INTER_CUBIC);m=int(1.5*sc);return a[m:m+N,m:m+N]*2-1
def fbm(seed,f0=2,o=8,g=.5):
    rs=np.random.RandomState(seed);s=0;a=1
    for i in range(o):
        f=f0*2**i
        if f>N//2:break
        s=s+a*noise(f,rs);a*=g
    return s
def warp(h,seed,k,f=3):
    a=fbm(seed,f,4)*k;b=fbm(seed+1,f,4)*k;y,x=np.mgrid[0:N,0:N].astype(np.float32);return cv2.remap(h,x+a.astype(np.float32),y+b.astype(np.float32),cv2.INTER_CUBIC,borderMode=cv2.BORDER_REFLECT)
def ridged(seed,f0=2,o=8):
    rs=np.random.RandomState(seed);s=0;a=1;w=1
    for i in range(o):
        f=f0*2**i
        if f>N//2:break
        n=1-np.abs(noise(f,rs));n=n*n*w;w=np.clip(n*1.6,0,1);s=s+a*n;a*=.5
    return s
def norm(h): return (h-h.min())/(h.max()-h.min())
def save(n,h):
    h=norm(h);v=(h*65535).astype(np.uint16);cv2.imwrite(f'/home/claude/film/assets/h_{n}.png',np.dstack([np.zeros_like(v,np.uint8),(v&255).astype(np.uint8),(v>>8).astype(np.uint8)]))
    gx=np.gradient(h,axis=1);gy=np.gradient(h,axis=0);sh=np.clip(.5+(gx*-.7+gy*-.7)*N*.35,0,1);return (sh*255).astype(np.uint8)
t=time.time();P=[]
y,x=np.mgrid[0:N,0:N]/N-.5
h=warp(ridged(11,3),21,16,4);h=norm(h)**1.35*.85+norm(fbm(5,2))*.25;h=norm(h).astype(np.float32).copy()
L.erode(h,N,700000,7,.35,.25,3.2);L.thermal(h,N,12,.006);P.append(save('alps',h))
# volcanic province: overlapping cones, craters and flow fields
rs=np.random.RandomState(8);h=norm(warp(fbm(3,2,8,.52),4,30))*.22
for cx,cy,r,a in [(.02,-.20,.30,1.),(-.30,-.02,.17,.42),(.31,.05,.15,.36),(-.12,.31,.11,.2),(.24,-.34,.16,.4),(-.36,-.33,.2,.5)]:
    d=np.hypot(x-cx,y-cy)*(1+.10*fbm(int(a*100),3,4));c=np.exp(-d/r*2.6)*a;cr=np.clip(1-d/(r*.085),0,1);c=np.where(d<r*.085,np.exp(-.085*2.6)*a-cr*.05*a-.0,c);h=np.maximum(h,h*.6+c)
h=(h+.03*fbm(9,8,7,.55)*(h+.15)).astype(np.float32);h=norm(h).copy();L.erode(h,N,260000,3,.3,.3,3.);P.append(save('volc',h))
h=norm(warp(fbm(31,2,8,.46),33,50));h=(h**1.3).astype(np.float32).copy();L.erode(h,N,350000,5,.3,.3,3.);L.thermal(h,N,20,.0022);P.append(save('hills',h))
cv2.imwrite('/tmp/h.jpg',np.hstack(P));print(time.time()-t)

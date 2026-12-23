import numpy as np,cv2,os
from scipy.ndimage import gaussian_filter
O='/home/claude/film/assets/tex/';os.makedirs(O,exist_ok=True);D='/home/claude/dl/'
def rd(p,s=1024): 
    a=cv2.imread(D+p,cv2.IMREAD_UNCHANGED)
    return a
def blur(a,s): return gaussian_filter(a,s,mode='wrap')
def nrm_from_h(h,k): 
    gx=(np.roll(h,-1,1)-np.roll(h,1,1))*k;gy=(np.roll(h,-1,0)-np.roll(h,1,0))*k
    l=1/np.sqrt(gx*gx+gy*gy+1);return -gx*l,gy*l   # y up (image flipped at load)
def save(name,rgb,nx,ny,h,size=1024,q=84):
    a=cv2.resize(np.clip(rgb,0,255).astype(np.uint8),(size,size),interpolation=cv2.INTER_AREA)
    cv2.imwrite(O+name+'_a.jpg',a,[cv2.IMWRITE_JPEG_QUALITY,q])
    h=(h-np.percentile(h,1))/(np.percentile(h,99)-np.percentile(h,1)+1e-6)
    n=np.dstack([np.clip(h,0,1)*255,(ny*.5+.5)*255,(nx*.5+.5)*255]) # BGR -> r=nx g=ny b=h
    n=cv2.resize(np.clip(n,0,255).astype(np.uint8),(size,size),interpolation=cv2.INTER_AREA)
    cv2.imwrite(O+name+'_n.jpg',n,[cv2.IMWRITE_JPEG_QUALITY,88])
def tile(a,m=96):  # make tileable by cross-fading edges
    a=a.astype(np.float32);h,w=a.shape[:2];r=a.copy()
    wx=np.clip((np.arange(w)-0)/m,0,1);b=np.roll(a,w//2,1);k=np.minimum(np.arange(w),np.arange(w)[::-1])/m;k=np.clip(k,0,1);k=k*k*(3-2*k);k=k[None,:,None] if a.ndim==3 else k[None,:]
    r=a*k+b*(1-k);b=np.roll(r,h//2,0);k=np.minimum(np.arange(h),np.arange(h)[::-1])/m;k=np.clip(k,0,1);k=k*k*(3-2*k);k=k[:,None,None] if a.ndim==3 else k[:,None]
    return r*k+b*(1-k)
# photographic sets with supplied normals + height
for nm,f in (('moss','t3d/textures/ground037'),('cliff','t3d/textures/rock023')):
    a=rd(f+'_alb_ht.png').astype(np.float32);n=rd(f+'_nrm_rgh.png').astype(np.float32)
    nx=n[...,2]/127.5-1;ny=n[...,1]/127.5-1
    save(nm,a[...,:3],nx,ny,a[...,3])
a=rd('btex/rockyGround_basecolor.png').astype(np.float32);n=rd('btex/rockyGround_normal.png').astype(np.float32)
save('scree',a,n[...,2]/127.5-1,n[...,1]/127.5-1,blur(a.mean(2),1.5))
def fromalb(nm,f,k,crop=None,size=1024,t=True):
    a=rd(f).astype(np.float32)[...,:3]
    a=cv2.resize(a,(1024,1024),interpolation=cv2.INTER_AREA if a.shape[0]>=1024 else cv2.INTER_CUBIC)
    if t: a=tile(a)
    g=a.mean(2);lo=blur(g,40);a=a*(lo.mean()/np.maximum(lo,1))[...,None]
    g=a.mean(2);h=(g-blur(g,24))/255
    h=blur(h,.8)*1.0+blur(h,3)*1.5
    nx,ny=nrm_from_h(h,k);save(nm,a,nx,ny,h,size)
fromalb('sand','btex/sand.jpg',5);fromalb('grass','three/terrain/grasslight-big.jpg',6,t=False);fromalb('dirt','btex/dirt.jpg',10)
fromalb('gravel','btex/ground.jpg',7,t=False,size=1024)
# procedural: snow / smooth ice, cooled lava, tidal mud
N=1024;rs=np.random.RandomState(3)
def fbm(oct,b=2,p=.5):
    s=np.zeros((N,N),np.float32);a=1
    for o in range(oct):
        f=b*2**o
        if f>N//2: break
        g=rs.rand(f,f).astype(np.float32);g=np.pad(g,2,mode='wrap');sc=N/f
        g=cv2.resize(g,None,fx=sc,fy=sc,interpolation=cv2.INTER_CUBIC);m=int(2*sc);s+=a*g[m:m+N,m:m+N];a*=p
    return (s-s.min())/(s.max()-s.min())
f=fbm(9,3,.62);r=fbm(8,8,.7);h=f*.7+r*.3;nx,ny=nrm_from_h(h,26);save('snow',np.dstack([232+14*(r-.5),226+18*(r-.5),218+22*(r-.5)]),nx,ny,h,512)
def voro(n,seed):
    rs=np.random.RandomState(seed);p=rs.rand(n,2)*N;q=np.concatenate([p+np.array([i,j])*N for i in(-1,0,1) for j in(-1,0,1)])
    from scipy.spatial import cKDTree
    yy,xx=np.mgrid[0:N,0:N];w1=(fbm(6,4)-.5)*70;w2=(fbm(6,4)-.5)*70
    d,i=cKDTree(q).query(np.stack([xx+w1,yy+w2],-1).reshape(-1,2),k=2);return d[:,0].reshape(N,N),d[:,1].reshape(N,N),(i[:,0]%n).reshape(N,N)
d1,d2,i=voro(90,5);e=np.clip((d2-d1)/26,0,1);ropes=np.sin(fbm(5,3)*70+fbm(7,6)*9)*.5+.5
h=e**.5*.8+ropes*.10*e+fbm(9,8,.65)*.35;nx,ny=nrm_from_h(blur(h,.7),9)
base=(24+26*fbm(8,6,.65)+10*ropes)*(.35+.65*e**.4);save('basalt',np.dstack([base*1.02,base*1.0,base*1.04]),nx,ny,h)
d1,d2,i=voro(420,9);e=np.clip((d2-d1)/7,0,1);h=e**.6*.5+fbm(8,6,.6)*.6;nx,ny=nrm_from_h(blur(h,.8),8);b=70+50*fbm(8,4,.6);save('mud',np.dstack([b*.72,b*.86,b])*(.55+.45*e)[...,None],nx,ny,h)
# water ripples (existing tiling normal map)
w=cv2.imread(D+'three/waternormals.jpg');cv2.imwrite(O+'water_n.jpg',cv2.resize(w,(1024,1024)),[cv2.IMWRITE_JPEG_QUALITY,88])
os.system(f'cp {D}three/planets/moon_1024.jpg {O}moon.jpg')
# Earth maps
E='/home/claude/film/assets/earth/';os.makedirs(E,exist_ok=True)
p=cv2.imread('/home/claude/film/assets/plates.png') if os.path.exists('/home/claude/film/assets/plates.png') else None
if p is not None:
    b,g,r=cv2.split(p);cv2.imwrite(E+'plate_id.png',r)
    from scipy.ndimage import distance_transform_edt as edt
    L=np.hstack([g,g,g])>127;sd=(edt(L)-edt(~L))[:,2048:4096]
    sd=np.where(np.abs(sd)<1.5,(g.astype(float)-127.5)/127.5*1.2,sd)
    s=np.clip(sd/24*.5+.5,0,1)*255
    cv2.imwrite(E+'plate_land.png',np.dstack([b,s.astype(np.uint8),np.zeros_like(b)]))
d=cv2.imread(D+'earth/2_no_clouds_4k.jpg');cv2.imwrite(E+'day.jpg',d,[cv2.IMWRITE_JPEG_QUALITY,82])
c=cv2.imread(D+'earth/fair_clouds_4k.png',cv2.IMREAD_UNCHANGED);print('clouds',c.shape)
c=c[...,3] if c.ndim==3 and c.shape[2]==4 else (c if c.ndim==2 else c[...,0]);print(c.mean());cv2.imwrite(E+'clouds.jpg',cv2.resize(c,(4096,2048),interpolation=cv2.INTER_AREA),[cv2.IMWRITE_JPEG_QUALITY,80])
n=cv2.imread(D+'three/planets/earth_lights_2048.png');print('lights',n.shape,n.mean());cv2.imwrite(E+'night.jpg',n,[cv2.IMWRITE_JPEG_QUALITY,88])
os.system(f'ls -la {O} {E}')

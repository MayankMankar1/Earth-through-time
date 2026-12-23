import gzip,re,numpy as np,json
from PIL import Image,ImageDraw
D='/home/claude/dl/plates/MERDITH2021/'
W,H=2048,1024
rot={}
for l in open(D+'1000_0_rotfile_Merdith_et_al.rot',errors='ignore'):
    p=l.split('!')[0].split()
    if len(p)<6: continue
    try: m,t,la,lo,an,f=int(p[0]),float(p[1]),float(p[2]),float(p[3]),float(p[4]),int(p[5])
    except: continue
    if m==999: continue
    rot.setdefault(m,[]).append((t,la,lo,an,f))
def q_of(la,lo,an):
    la,lo,an=np.radians([la,lo,an]);s=np.sin(an/2)
    return np.array([np.cos(an/2),s*np.cos(la)*np.cos(lo),s*np.cos(la)*np.sin(lo),s*np.sin(la)])
def qm(a,b):
    w,x,y,z=a;W_,X,Y,Z=b
    return np.array([w*W_-x*X-y*Y-z*Z,w*X+x*W_+y*Z-z*Y,w*Y-x*Z+y*W_+z*X,w*Z+x*Y-y*X+z*W_])
def slerp(a,b,u):
    d=a@b
    if d<0:b=-b;d=-d
    if d>.99999:
        r=a+(b-a)*u;return r/np.linalg.norm(r)
    th=np.arccos(d);return (np.sin((1-u)*th)*a+np.sin(u*th)*b)/np.sin(th)
def R(pid,t,depth=0):
    if pid==0 or depth>30: return np.array([1.,0,0,0])
    s=rot.get(pid)
    if not s: return None
    for i in range(len(s)-1):
        a,b=s[i],s[i+1]
        if a[0]<=t<=b[0] and b[0]>a[0] and a[4]==b[4]:
            q=slerp(q_of(*a[1:4]),q_of(*b[1:4]),(t-a[0])/(b[0]-a[0]))
            p=R(a[4],t,depth+1)
            return None if p is None else qm(p,q)
    last=s[-1]
    if t>=last[0]:
        p=R(last[4],t,depth+1); return None if p is None else qm(p,q_of(*last[1:4]))
    return None
txt=gzip.open(D+'shapes_static_polygons_Merdith_et_al.gpmlz').read().decode('utf8','ignore')
feats=txt.split('<gml:featureMember>')[1:]
polys=[]
for f in feats:
    m=re.search(r'<gpml:reconstructionPlateId>.*?<gpml:value>(\d+)</gpml:value>',f,re.S)
    if not m: continue
    pid=int(m.group(1))
    for g in re.findall(r'<gml:exterior>.*?<gml:posList[^>]*>(.*?)</gml:posList>',f,re.S):
        a=np.array(g.split(),float).reshape(-1,2);polys.append((pid,a))
print('polys',len(polys))
im=Image.new('I',(W,H),0);d=ImageDraw.Draw(im)
area=[]
for pid,a in polys:
    lon=np.degrees(np.unwrap(np.radians(a[:,1])));area.append(abs(np.sum((lon-np.roll(lon,1))*(a[:,0]+np.roll(a[:,0],1))/2)))
for k in np.argsort(area)[::-1]:
    pid,a=polys[k];lat=a[:,0];lon=np.degrees(np.unwrap(np.radians(a[:,1])))
    if abs(lon[-1]-lon[0])>180: # polar
        s=-90 if lat.mean()<0 else 90
        lat=np.r_[lat,s,s];lon=np.r_[lon,lon[-1],lon[0]]
    for sh in (-360,0,360):
        x=(lon+sh+180)/360*W;y=(90-lat)/180*H
        if x.max()<0 or x.min()>W: continue
        d.polygon(list(zip(x,y)),fill=pid)
ids=np.array(im)
# land mask (continental area of interest)
elev=np.array(Image.open('/home/claude/dl/earth/elev_bump_4k.jpg').resize((W,H),Image.BOX),float)
water=np.array(Image.open('/home/claude/dl/earth/water_4k.png').convert('L').resize((W,H),Image.BOX),float)
land=water<128
print('land frac',land.mean())
from collections import Counter
latw=np.cos(np.radians(90-(np.arange(H)+.5)/H*180))[:,None]*np.ones((1,W))
cnt=Counter()
for p in np.unique(ids[land]): cnt[int(p)]=float(latw[land&(ids==p)].sum())
top=[p for p,_ in cnt.most_common(400) if p and R(p,250) is not None]
T=np.arange(0,755,5.)
N=30
main=top[:N]
Q={p:np.array([ (lambda q:q if q is not None else np.array([np.nan]*4))(R(p,t)) for t in T]) for p in top}
# assign all other plates to the main plate with closest motion
def dist(p,q):
    a,b=Q[p],Q[q];ok=~np.isnan(a[:,0])&~np.isnan(b[:,0])&(T<=300)
    return np.mean(2*np.arccos(np.clip(np.abs((a[ok]*b[ok]).sum(1)),0,1)))
mp={}
for p in top: mp[p]=main.index(p) if p in main else int(np.argmin([dist(p,q) for q in main]))
idx=np.full(ids.shape,255,np.uint8)
for p,i in mp.items(): idx[ids==p]=i
# fill unassigned via nearest
from scipy.ndimage import distance_transform_edt
miss=(idx==255)
ii=distance_transform_edt(miss,return_distances=False,return_indices=True)
near=idx[ii[0],ii[1]]
idx2=near.copy()
cov=[ (cnt[p]) for p in main]
print('coverage',sum(cov)/sum(cnt.values()),main)
Qm=np.stack([Q[p] for p in main]) # N,T,4
# fill nans by holding last valid
for i in range(N):
    for j in range(1,len(T)):
        if np.isnan(Qm[i,j,0]): Qm[i,j]=Qm[i,j-1]
        if Qm[i,j]@Qm[i,j-1]<0: Qm[i,j]*=-1
np.save('/home/claude/out/plates_q.npy',Qm)
# RGBA-less data png: R=plate idx*8 , G = land (antialiased), B = elevation
landA=(255-np.array(Image.open('/home/claude/dl/earth/water_4k.png').convert('L').resize((W,H),Image.LANCZOS)))
e=np.clip((elev-24)/(255-24),0,1)*255
out=np.dstack([idx2*8,landA,e.astype(np.uint8)]).astype(np.uint8)
Image.fromarray(out).save('/home/claude/film/assets/plates.png')
json.dump({'dt':5,'n':N,'t':len(T),'ids':main,'q':[[ [round(float(v),4) for v in q] for q in Qm[i]] for i in range(N)]},open('/home/claude/film/assets/plates.json','w'),separators=(',',':'))
# preview
def recon(t,w=1000):
    h=w//2;la=np.radians(90-(np.arange(h)+.5)/h*180)[:,None]*np.ones((1,w));lo=np.radians((np.arange(w)+.5)/w*360-180)[None,:]*np.ones((h,1))
    v=np.stack([np.cos(la)*np.cos(lo),np.cos(la)*np.sin(lo),np.sin(la)],-1)
    img=np.zeros((h,w,3),np.uint8);img[:]=(20,40,80);best=np.full((h,w),-1.)
    j=t/5;j0=int(j);u=j-j0
    for i in range(N):
        q=slerp(Qm[i,j0],Qm[i,min(j0+1,len(T)-1)],u);w_,x,y,z=q
        M=np.array([[1-2*(y*y+z*z),2*(x*y-z*w_),2*(x*z+y*w_)],[2*(x*y+z*w_),1-2*(x*x+z*z),2*(y*z-x*w_)],[2*(x*z-y*w_),2*(y*z+x*w_),1-2*(x*x+y*y)]])
        p=v@M  # inverse rotate
        X=((np.degrees(np.arctan2(p[...,1],p[...,0]))+180)/360*W).astype(int)%W;Y=np.clip(((90-np.degrees(np.arcsin(np.clip(p[...,2],-1,1))))/180*H).astype(int),0,H-1)
        k=(idx2[Y,X]==i)&(landA[Y,X]>128)
        c=60+e[Y,X]*0.7
        img[k]=np.stack([c*1.0,c*1.1,c*.6],-1).clip(0,255)[k]
    return img
s=np.vstack([np.hstack([recon(0),recon(66)]),np.hstack([recon(150),recon(252)]),np.hstack([recon(510),recon(717)])])
Image.fromarray(s).save('/tmp/plates.jpg')

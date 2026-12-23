import numpy as np,ctypes,json,struct,time,os
from skimage.measure import marching_cubes
import pyfqmr
L=ctypes.CDLL('/home/claude/tools/c/sdf.so');fp=np.ctypeslib.ndpointer(np.float32,flags='C')
L.tube.argtypes=[fp,ctypes.c_long,fp,ctypes.c_int,ctypes.c_float,ctypes.c_float,fp,fp,fp,fp,ctypes.c_float]
FLIP=False
def crom(P,m):
    P=np.asarray(P,float);n=len(P)
    if n==2: t=np.linspace(0,1,m)[:,None];return P[0]*(1-t)+P[1]*t
    d=np.linalg.norm(np.diff(P[:,:3],axis=0),axis=1);u=np.r_[0,np.cumsum(np.maximum(d,1e-6)**.5)]
    from scipy.interpolate import PchipInterpolator,CubicSpline
    t=np.linspace(0,u[-1],m)
    a=CubicSpline(u,P[:,:3],bc_type='natural')(t);b=PchipInterpolator(u,P[:,3:])(t);return np.hstack([a,b]),u/u[-1]
class Tube:
    def __init__(s,pts,bones,k=.08,up=(0,1,0),m=28,sub=False,cap=(1,1),hard=False,bw=.5,name='',ups=None,tag=0):
        """pts: [x,y,z,half-width,half-height]; bones: [(s,bone)...] or bone name"""
        P=np.asarray(pts,float)
        if len(P)==2: q=crom(P,m);uk=np.array([0,1.])
        else: q,uk=crom(P,m)
        s.uk=uk;U=np.tile(np.asarray(up,float),(m,1)) if ups is None else np.stack([np.interp(np.linspace(0,1,m),uk,np.asarray(ups,float)[:,i]) for i in range(3)],-1)
        s.S=np.hstack([q[:,:3],U,np.maximum(q[:,3:5],1e-4)]).astype(np.float32).copy();s.k=k;s.sub=sub;s.cap=cap;s.bw=bw;s.name=name;s.tag=tag
        s.bones=[(0,bones)] if isinstance(bones,str) else [((uk[int(a[1:])] if isinstance(a,str) else a),b) for a,b in bones]
    def ev(s,P,cut):
        n=len(P);D=np.empty(n,np.float32);A=np.empty(n,np.float32);U=np.empty(n,np.float32);V=np.empty(n,np.float32)
        L.tube(P,n,s.S,len(s.S),s.cap[0],s.cap[1],D,A,U,V,cut);return D,A,U,V
    def wts(s,a,bi,nb):
        W=np.zeros((len(a),nb),np.float32);B=s.bones
        if len(B)==1: W[:,bi[B[0][1]]]=1;return W
        ss=[b[0] for b in B]+[1.0]
        for i,(s0,b) in enumerate(B):
            s1=ss[i+1];w=np.ones(len(a))
            if i>0:
                h=min(s0-ss[i-1],s1-s0)*s.bw;w=np.minimum(w,np.clip((a-(s0-h))/(2*h+1e-6),0,1))
            if i<len(B)-1:
                h=min(s1-s0,(ss[i+2] if i+2<len(ss) else 1)-s1)*s.bw;w=np.minimum(w,1-np.clip((a-(s1-h))/(2*h+1e-6),0,1))
            w=w*w*(3-2*w);W[:,bi[b]]+=w
        return W/np.maximum(W.sum(1,keepdims=True),1e-6)
def smin(a,b,k):
    h=np.maximum(k-np.abs(a-b),0)/k;return np.minimum(a,b)-h*h*h*k/6
class Creature:
    def __init__(s,name): s.name=name;s.bones=[];s.t=[];s.parts=[];s.meta={}
    def bone(s,n,parent,pos): s.bones.append((n,parent,[float(x) for x in pos]))
    def tube(s,*a,mirror=False,**k):
        s.t.append(Tube(*a,**k))
        if mirror:
            pts=[[p[0],p[1],-p[2]]+list(p[3:]) for p in a[0]];f=lambda b:b[:-2]+'_R' if b.endswith('_L') else b
            b=a[1];b=f(b) if isinstance(b,str) else [(x,f(y)) for x,y in b];kk=dict(k)
            if 'up' in kk: u=kk['up'];kk['up']=(u[0],u[1],-u[2])
            if kk.get('ups') is not None: kk['ups']=[(u[0],u[1],-u[2]) for u in kk['ups']]
            s.t.append(Tube(pts,b,*a[2:],**kk))
    def mbone(s,n,parent,pos): # left/right pair
        p2=lambda q,sd:q+sd if q.endswith('_') else q
        s.bone(n+'_L',p2(parent,'L'),pos);s.bone(n+'_R',p2(parent,'R'),(pos[0],pos[1],-pos[2]))
    def sdf(s,P,cut):
        d=np.full(len(P),1e3,np.float32)
        for t in [t for t in s.t if not t.sub]: d=smin(d,t.ev(P,cut)[0],t.k)
        for t in [t for t in s.t if t.sub]: e=t.ev(P,cut)[0];d=-smin(-d,e,t.k)
        return d
    def build(s,vox,tris,detail=None,smooth=0,agg=5):
        t0=time.time();lo=np.min([ (t.S[:,:3]-t.S[:,6:].max(1)[:,None]).min(0) for t in s.t if not t.sub],0)-vox*3;hi=np.max([(t.S[:,:3]+t.S[:,6:].max(1)[:,None]).max(0) for t in s.t if not t.sub],0)+vox*3
        n=np.ceil((hi-lo)/vox).astype(int)+1
        F=np.full(n,vox*4,np.float32)
        # coarse-to-fine: only evaluate near the surface
        c=4;ax=[lo[i]+np.arange(0,n[i]+c,c)*vox for i in range(3)];G=np.stack(np.meshgrid(*ax,indexing='ij'),-1).reshape(-1,3).astype(np.float32).copy()
        g=s.sdf(G,vox*c*4).reshape([len(a) for a in ax]);near=np.abs(g)<vox*c*2.6
        from scipy.ndimage import maximum_filter,zoom
        big=np.repeat(np.repeat(np.repeat(near,c,0),c,1),c,2);big=np.roll(big,(-c//2+0,-c//2,-c//2),(0,1,2))
        gs=np.repeat(np.repeat(np.repeat(g,c,0),c,1),c,2)
        big=big[:n[0],:n[1],:n[2]];F=np.where(gs[:n[0],:n[1],:n[2]]<0,-vox*4,vox*4).astype(np.float32)
        I=np.argwhere(big);
        for a in range(0,len(I),2000000):
            J=I[a:a+2000000];P=(lo+J*vox).astype(np.float32).copy();F[J[:,0],J[:,1],J[:,2]]=s.sdf(P,vox*c*4)
        V,T,_,_=marching_cubes(F,0,spacing=(vox,)*3);V=V+lo;T=T[:,::-1] if FLIP else T.copy()
        # keep largest pieces
        q=pyfqmr.Simplify();q.setMesh(V,T)
        if len(T)>tris: q.simplify_mesh(target_count=tris,aggressiveness=agg,preserve_border=True,verbose=False)
        V,T,_=q.getMesh();V=V.astype(np.float32)
        def grad(P,e): 
            o=np.zeros_like(P)
            for i in range(3):
                a=P.copy();a[:,i]+=e;b=P.copy();b[:,i]-=e;o[:,i]=s.sdf(a,vox*30)-s.sdf(b,vox*30)
            return o/np.maximum(np.linalg.norm(o,axis=1,keepdims=True),1e-9)
        N=grad(V,vox*.6);V=(V-N*s.sdf(V,vox*30)[:,None]*.9).astype(np.float32)
        # ambient occlusion and cavity straight from the distance field
        ao=np.zeros(len(V));w=1.;tot=0
        size=np.linalg.norm(hi-lo)
        for i in range(1,6):
            h=size*.012*i*(1+.35*i);d=s.sdf((V+N*h).astype(np.float32).copy(),size*.4);ao+=w*np.clip((h-d)/h,0,1);tot+=w;w*=.7
        ao=1-ao/tot
        # per-vertex skinning and body coordinates
        bi={b[0]:i for i,b in enumerate(s.bones)};nb=len(s.bones);W=np.zeros((len(V),nb),np.float32);best=np.full(len(V),1e9);bs=np.zeros(len(V));bv=np.zeros(len(V));bt=np.zeros(len(V),int);dm=np.full(len(V),1e9,np.float32);E=[]
        solid=[t for t in s.t if not t.sub]
        for t in solid:
            d,a,u,v=t.ev(V,vox*60);E.append((d,a,v));dm=np.minimum(dm,d)
        for t,(d,a,v) in zip(solid,E):
            w=np.exp(-np.clip((d-dm)/(t.k*.30+vox),0,30))[:,None];W+=w*t.wts(a,bi,nb);m=d<best;best[m]=d[m];bs[m]=a[m];bv[m]=(v/np.sqrt(np.maximum((v*v)+1e-6+(np.clip(1-v*v,0,1)),1e-6)))[m];bt[m]=t.tag
        W/=W.sum(1,keepdims=True)
        C=np.stack([bs,np.clip(bv,-1,1)*.5+.5,bt/16],-1)
        if detail is not None:
            V,extra=detail(V,N,bs,bv,bt);V=V.astype(np.float32)
            fn=np.cross(V[T[:,1]]-V[T[:,0]],V[T[:,2]]-V[T[:,0]]);N2=np.zeros_like(V)
            for i in range(3): np.add.at(N2,T[:,i],fn)
            N=N2/np.maximum(np.linalg.norm(N2,axis=1,keepdims=True),1e-12)
        s.V,s.T,s.N,s.AO,s.W,s.C=V,T.astype(np.int64),N,ao,W,C
        for p in s.parts: s._add(*p)
        print(s.name,'grid',n,'v',len(s.V),'t',len(s.T),'%.1fs'%(time.time()-t0));return s
    def _add(s,V,T,bone,tag,ao,N=None,W=None):
        V=np.asarray(V,np.float32);T=np.asarray(T,np.int64);b=len(s.V)
        if N is None:
            fn=np.cross(V[T[:,1]]-V[T[:,0]],V[T[:,2]]-V[T[:,0]]);N=np.zeros_like(V)
            for i in range(3): np.add.at(N,T[:,i],fn)
            N/=np.maximum(np.linalg.norm(N,axis=1,keepdims=True),1e-12)
        if W is None: W=np.zeros((len(V),len(s.bones)),np.float32);W[:,[x[0] for x in s.bones].index(bone)]=1
        s.V=np.vstack([s.V,V]);s.N=np.vstack([s.N,N]);s.T=np.vstack([s.T,T+b]);s.W=np.vstack([s.W,W]);s.AO=np.r_[s.AO,np.full(len(V),ao)];s.C=np.vstack([s.C,np.tile([0,.5,tag/16],(len(V),1))])
    def part(s,V,T,bone,tag,ao=1.,mirror=False):
        s.parts.append((V,T,bone,tag,ao))
        if mirror:
            V=np.array(V,float);V[:,2]*=-1;s.parts.append((V,np.asarray(T)[:,::-1],bone[:-2]+'_R' if bone.endswith('_L') else bone,tag,ao))
    def eye(s,c,r,bone,mirror=True,n=20,tag=15,sc=(1,1,1)):
        V=[];T=[]
        for j in range(n+1):
            for i in range(n*2):
                a=j/n*np.pi;b=i/(n*2)*2*np.pi;V.append([c[0]+r*sc[0]*np.sin(a)*np.cos(b),c[1]+r*sc[1]*np.sin(a)*np.sin(b),c[2]+r*sc[2]*np.cos(a)])
        for j in range(n):
            for i in range(n*2):
                p=j*n*2+i;q=j*n*2+(i+1)%(n*2);T+=[[p,p+n*2,q],[q,p+n*2,q+n*2]]
        s.part(V,T,bone,tag,1.,mirror)
    def cone(s,base,tip,r,bone,tag=14,seg=7,bend=0,mirror=False,rings=4,flat=1.):
        base=np.array(base,float);tip=np.array(tip,float);ax=tip-base;l=np.linalg.norm(ax);ax/=l;x=np.cross(ax,[0,0,1] if abs(ax[2])<.9 else [1,0,0]);x/=np.linalg.norm(x);y=np.cross(ax,x);V=[];T=[]
        for j in range(rings):
            t=j/rings;rr=r*(1-t)**.75
            for i in range(seg): a=i/seg*2*np.pi;V.append(base+ax*l*t+(x*np.cos(a)+y*np.sin(a)*flat)*rr+np.array([-1,0,0])*bend*l*t*t)
        V.append(tip+np.array([-1,0,0])*bend*l)
        for j in range(rings-1):
            for i in range(seg): p=j*seg+i;q=j*seg+(i+1)%seg;T+=[[p,q,p+seg],[q,q+seg,p+seg]]
        for i in range(seg): T.append([(rings-1)*seg+i,(rings-1)*seg+(i+1)%seg,rings*seg])
        s.part(V,T,bone,tag,.9,mirror)
    def export(s,path='/home/claude/film/assets/crea/'):
        os.makedirs(path,exist_ok=True);V=s.V;lo=V.min(0);sz=(V.max(0)-lo).max()
        p=np.round((V-lo)/sz*65535).astype(np.uint16);p=np.hstack([p,np.zeros((len(p),1),np.uint16)])
        N=np.hstack([np.round(np.clip(s.N,-1,1)*127),np.zeros((len(V),1))]).astype(np.int8)
        if s.W.shape[1]<4: s.W=np.hstack([s.W,np.zeros((len(s.W),4-s.W.shape[1]),np.float32)])
        o=np.argsort(-s.W,1)[:,:4];w=np.take_along_axis(s.W,o,1);w/=w.sum(1,keepdims=True);w=np.round(w*255);w[:,0]+=255-w.sum(1)
        c=np.round(np.clip(np.hstack([s.AO[:,None],s.C]),0,1)*255).astype(np.uint8)
        c[:,3]=np.round(s.C[:,2]*16)
        T=s.T.astype(np.uint32 if len(V)>65535 else np.uint16)
        bufs=[p.tobytes(),N.tobytes(),c.tobytes(),o.astype(np.uint8).tobytes(),w.astype(np.uint8).tobytes(),T.tobytes()]
        h=json.dumps({'n':len(V),'t':len(T),'i32':len(V)>65535,'lo':[float(x) for x in lo],'sz':float(sz),'bones':s.bones,'meta':s.meta}).encode();h+=b' '*((4-(len(h)+4)%4)%4)
        with open(path+s.name+'.bin','wb') as f:
            f.write(struct.pack('<I',len(h)));f.write(h)
            for b in bufs: f.write(b);f.write(b'\0'*((4-len(b)%4)%4))
        print('  wrote',os.path.getsize(path+s.name+'.bin')//1024,'KB')
def vnoise(P,f,seed=0):
    rs=np.random.RandomState(seed);R=rs.rand(4096).astype(np.float32);X=P*f+seed*7.3;I=np.floor(X).astype(np.int64);F=X-I;F=F*F*(3-2*F)
    h=lambda i,j,k:R[(i*73856093^j*19349663^k*83492791)&4095]
    i,j,k=I.T;u,v,w=F.T;l=lambda a,b,t:a+(b-a)*t
    return l(l(l(h(i,j,k),h(i+1,j,k),u),l(h(i,j+1,k),h(i+1,j+1,k),u),v),l(l(h(i,j,k+1),h(i+1,j,k+1),u),l(h(i,j+1,k+1),h(i+1,j+1,k+1),u),v),w)

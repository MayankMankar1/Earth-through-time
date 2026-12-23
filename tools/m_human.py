# Hominins from MakeHuman's CC0 anatomical base mesh
from crea import *
import re,math
D='/home/claude/dl/makehuman/makehuman/data/'
V0=[];G={};g=None
for l in open(D+'3dobjs/base.obj'):
    if l.startswith('v '): V0.append([float(x) for x in l.split()[1:4]])
    elif l.startswith('g '): g=l.split()[1]
    elif l.startswith('f '): G.setdefault(g,[]).append([int(t.split('/')[0])-1 for t in l.split()[1:]])
V0=np.array(V0)
def tgt(n):
    d=np.zeros_like(V0)
    for l in open(D+'targets/'+n+'.target',errors='ignore'):
        if l[0] in '#\n': continue
        p=l.split();d[int(p[0])]=[float(x) for x in p[1:4]]
    return d
WJ=json.load(open(D+'rigs/default_weights.mhw'))['weights'];SK=json.load(open(D+'rigs/default.mhskel'))
MB=['pelvis','spine','chest','neck','head','thigh_L','shin_L','foot_L','toe_L','thigh_R','shin_R','foot_R','toe_R','uarm_L','farm_L','hand_L','fing_L','uarm_R','farm_R','hand_R','fing_R']
PAR={'pelvis':None,'spine':'pelvis','chest':'spine','neck':'chest','head':'neck',**{a+s:(b+s if b[-1]=='_' else b) for s in 'LR' for a,b in [('thigh_','pelvis'),('shin_','thigh_'),('foot_','shin_'),('toe_','foot_'),('uarm_','chest'),('farm_','uarm_'),('hand_','farm_'),('fing_','hand_')]}}
def m2(n):
    s='';b=n
    if n[-2:] in('.L','.R'): s={'L':'R','R':'L'}[n[-1]];b=n[:-2]   # +x (left) becomes -z after turning to face +X
    if re.match('pelvis|root|spine05',b): return 'pelvis'
    if re.match('spine0[34]',b): return 'spine'
    if re.match('spine0[12]|breast|clavicle|shoulder',b): return 'chest'
    if b.startswith('neck'): return 'neck'
    for a,c in [('upperarm','uarm_'),('lowerarm','farm_'),('upperleg','thigh_'),('lowerleg','shin_'),('foot','foot_'),('toe','toe_'),('wrist','hand_'),('metacarpal','hand_')]:
        if b.startswith(a): return c+s
    if b.startswith('finger'): return ('hand_' if b[6]=='1' and b[-1]=='1' else 'fing_')+s
    return 'head'
W0=np.zeros((len(V0),len(MB)))
for b,v in WJ.items():
    k=MB.index(m2(b))
    for i,w in v: W0[i,k]+=w
W0[W0.sum(1)==0,0]=1;W0/=W0.sum(1,keepdims=True)
J=SK['joints'];BN=SK['bones']
def joint(V,bone,end='head'): return V[J[BN[bone][end]]].mean(0)
def tri(F): return [[f[0],f[1],f[2]] for f in F]+[[f[0],f[2],f[3]] for f in F if len(f)==4]
def make(name,T,height,post=None,robe=None,tris=None,arm=1.0):
    V=V0.copy()
    for n,w in T: V+=w*tgt(n)
    if post is not None: V=post(V)
    jp={'pelvis':joint(V,'spine05'),'spine':joint(V,'spine04'),'chest':joint(V,'spine02'),'neck':joint(V,'neck01'),'head':joint(V,'head')}
    for s,o in (('L','.R'),('R','.L')):
        for a,b in [('thigh_','upperleg01'),('shin_','lowerleg01'),('foot_','foot'),('toe_','toe3-1'),('uarm_','upperarm01'),('farm_','lowerarm01'),('hand_','wrist'),('fing_','finger3-1')]: jp[a+s]=joint(V,b+o)
    # turn to face +X, metres
    f=lambda P:np.stack([P[...,2],P[...,1],-P[...,0]],-1)*.1
    V=f(V);jp={k:f(v) for k,v in jp.items()};body=np.unique(np.array(G['body']))
    y0=V[body,1].min();h=V[body,1].max()-y0;s=height/h
    V=(V-[0,y0,0])*s;jp={k:(v-[0,y0,0])*s for k,v in jp.items()}
    x0=jp['pelvis'][0];V[:,0]-=x0
    for v in jp.values(): v[0]-=x0
    # lower the arms to hang naturally, then keep that as the rest pose
    M={k:(np.eye(3),np.zeros(3)) for k in MB}
    def rx(a): c,s=math.cos(a),math.sin(a);return np.array([[1,0,0],[0,c,-s],[0,s,c]])
    def rz(a): c,s=math.cos(a),math.sin(a);return np.array([[c,-s,0],[s,c,0],[0,0,1]])
    for sd,sg in (('L',1),('R',-1)):
        a=jp['farm_'+sd]-jp['uarm_'+sd];ang=math.atan2(a[2]*sg,-a[1])-math.radians(9);R=rx(ang*sg*arm)
        p=jp['uarm_'+sd];R2=R@np.eye(3);el=R@(jp['farm_'+sd]-p)+p;fa=R2@(jp['hand_'+sd]-jp['farm_'+sd]);b=math.atan2(fa[2]*sg,-fa[1])-math.radians(4);R3=rx(b*sg)@R;fb=R3@(jp['hand_'+sd]-jp['farm_'+sd]);Rf=rz(math.radians(11)-math.atan2(fb[0],-fb[1]))@R3
        wr=Rf@(jp['hand_'+sd]-jp['farm_'+sd])+el;fi=Rf@(jp['fing_'+sd]-jp['hand_'+sd])+wr
        M['uarm_'+sd]=(R,p-R@p);M['farm_'+sd]=(Rf,el-Rf@jp['farm_'+sd]);M['hand_'+sd]=(Rf,wr-Rf@jp['hand_'+sd]);cu=rz(math.radians(24))@Rf;M['fing_'+sd]=(cu,fi-cu@jp['fing_'+sd]);jp['farm_'+sd]=el;jp['hand_'+sd]=wr;jp['fing_'+sd]=fi
    P=sum(W0[:,i:i+1]*(V@M[k][0].T+M[k][1]) for i,k in enumerate(MB))
    c=Creature(name)
    for k in MB: c.bone(k,PAR[k],jp[k])
    H=height
    faces=np.array(tri(G['body']));used=np.zeros(len(P),bool);used[faces]=True
    extra=[(np.array(tri(G['helper-l-eye'])),15),(np.array(tri(G['helper-r-eye'])),15)]
    c.T=np.zeros((0,3),int);c.V=np.zeros((0,3),np.float32);c.N=np.zeros((0,3));c.AO=np.zeros(0);c.W=np.zeros((0,len(MB)),np.float32);c.C=np.zeros((0,3))
    def nrm(P,F):
        n=np.zeros_like(P);fn=np.cross(P[F[:,1]]-P[F[:,0]],P[F[:,2]]-P[F[:,0]])
        for i in range(3): np.add.at(n,F[:,i],fn)
        return n/np.maximum(np.linalg.norm(n,axis=1,keepdims=True),1e-12)
    def add(P,F,W,tag,ao,s=None):
        u=np.unique(F);r=np.full(len(P),-1);r[u]=np.arange(len(u));N=nrm(P,F)[u];b=len(c.V)
        c.V=np.vstack([c.V,P[u].astype(np.float32)]);c.N=np.vstack([c.N,N]);c.T=np.vstack([c.T,r[F]+b]);c.W=np.vstack([c.W,W[u]]);c.AO=np.r_[c.AO,np.broadcast_to(ao,len(P))[u]]
        sv=P[u,1]/H if s is None else s[u];tg=np.broadcast_to(tag,len(P))[u];c.C=np.vstack([c.C,np.stack([np.clip(sv,0,1),np.clip(N[:,1]*.5+.5,0,1),tg/16],-1)])
    # ambient occlusion by casting short cones against a voxel occupancy
    from scipy.spatial import cKDTree
    N=nrm(P,faces);kt=cKDTree(P[body]);idx=np.where(used)[0];ao=np.ones(len(P));acc=np.zeros(len(idx))
    for r in (.03,.07,.13):
        q=P[idx]+N[idx]*r*H*.6;d,_=kt.query(q);acc+=np.clip(1-d/(r*H*.6),0,1)
    ao[idx]=1-acc/3*.85
    tag=np.ones(len(P))
    scalp=np.unique(np.array(G['helper-hair']))
    Fb=faces
    if robe:
        y=P[:,1]/H;arm_=W0[:,[MB.index(k) for k in MB if k[1:5]=='arm_' or k[:4] in('hand','fing')]].sum(1);tor=(arm_<.45)&(y<robe['top'])&(y>robe['cut'])&used
        # torso garment: swollen, smoothed skin
        Fr=faces[tor[faces].all(1)];n=nrm(P,faces);Q=P.copy();off=robe.get('off',.020);Q[used]+=n[used]*off
        from scipy.sparse import coo_matrix
        e=np.vstack([faces[:,[0,1]],faces[:,[1,2]],faces[:,[2,0]]]);e=np.vstack([e,e[:,::-1]]);A=coo_matrix((np.ones(len(e)),(e[:,0],e[:,1])),shape=(len(P),)*2).tocsr();A.data[:]=1;dg=np.maximum(np.asarray(A.sum(1)).ravel(),1)
        for _ in range(26): Q=np.where(used[:,None],.35*Q+.65*(A@Q)/dg[:,None],Q)
        inside=((Q-P)*n).sum(1);Q+=n*np.maximum(off*.8-inside,0)[:,None]*used[:,None];Q+=n*((vnoise(Q,16,3)-.5)*.022+(vnoise(Q*[1,.35,1],40,4)-.5)*.010)[:,None]*used[:,None]
        add(Q,Fr,W0,10,ao)
        # kilt / cloak skirt from the helper cage
        sk=np.array(tri(G['helper-skirt']));sv=np.unique(sk);S=P.copy();ys=P[sv,1];ytop=ys.max();ybot=ys.min();hem=robe.get('hem',.36)*H
        S[sv,1]=ytop+(ys-ytop)*(ytop-hem)/(ytop-ybot);cx=jp['pelvis'][0];rad=np.stack([S[sv,0]-cx,S[sv,2]],-1);k=(ytop-S[sv,1])/(ytop-hem);S[sv,0]=cx+rad[:,0]*(1.10-.10*k);S[sv,2]=rad[:,1]*(1.08-.13*k)
        S[sv]+=np.stack([(vnoise(P[sv]*[1,.25,1],22,5)-.5)*.035,np.where(k>.9,(vnoise(P[sv],14,6)-.5)*.10*H*.5,0),(vnoise(P[sv]*[1,.25,1],22,7)-.5)*.035],-1)
        WS=W0.copy();a=np.clip(k*1.3-.1,0,1)*.62;side=np.clip(S[sv,2]/(.10*H)*.5+.5,0,1);WS[sv]=0;WS[sv,MB.index('pelvis')]=1-a;WS[sv,MB.index('thigh_L')]=a*side;WS[sv,MB.index('thigh_R')]=a*(1-side)
        add(S,sk,WS,11,.9);add(S,sk[:,::-1],WS,11,.35)
        hid=tor&(y<robe['top']-.03)&(y>robe['cut']+.03)
        Fb=faces[~hid[faces].all(1)]
    add(P,Fb,W0,tag,ao)
    for F,t in extra: add(P,F,W0,t,1.)
    c.meta={'H':H,'eye':[float(x) for x in P[np.unique(np.array(G['helper-l-eye']))].mean(0)],'scalp':[float(x) for x in np.r_[P[scalp].min(0),P[scalp].max(0)]]}
    print(name,'v',len(c.V),'t',len(c.T),{k:[round(float(x),3) for x in v] for k,v in jp.items() if k[-2:] !='_R'});c.export()
two=lambda n,w:[(n.replace('?','l'),w),(n.replace('?','r'),w)]
def ape(V): # Australopithecus afarensis: small vault, projecting face, long arms
    e=(joint(V,'eye.L')+joint(V,'eye.R'))/2;hd=W0[:,MB.index('head')]
    y=V[:,1]-e[1];z=V[:,2]-e[2]
    V=V.copy();up=np.clip(y/1.4,0,1);V[:,1]-=hd*up*up*(3-2*up)*.62;V[:,2]-=hd*np.clip(y,0,2)*.16*(z>-.6)
    mz=np.exp(-((y+.62)/.52)**2)*np.clip((z+.75)/.75,0,1);V[:,2]+=hd*mz*.50;V[:,1]+=hd*np.exp(-((y+1.25)/.4)**2)*np.clip((z+.6)/.7,0,1)*.18
    br=np.exp(-((y-.17)/.13)**2)*np.clip((z+.25)/.3,0,1);V[:,2]+=hd*br*.13
    ns=np.exp(-((y+.42)/.20)**2)*np.exp(-(V[:,0]/.17)**2)*np.clip((z-.0)/.25,0,1);V[:,2]-=hd*ns*.20
    c=e+np.array([0,-.35,-.9]);V=np.where(hd[:,None]>0,c+(V-c)*(1+hd[:,None]*.06),V);return V
P='macrodetails/'
make('austra',[(P+'african-male-young',1.),(P+'universal-male-young-maxmuscle-minweight',.8),(P+'universal-male-young-maxmuscle-averageweight',.2)]+two('armslegs/?-lowerarm-scale-vert-incr',.9)+two('armslegs/?-upperarm-scale-vert-incr',.55)+two('armslegs/?-upperleg-scale-vert-decr',.9)+two('armslegs/?-lowerleg-scale-vert-decr',.9)+two('armslegs/?-hand-fingers-length-incr',.5)+[('nose/nose-compression-compress',.8),('nose/nose-scale-horiz-incr',.8),('chin/chin-prominent-decr',.9),('mouth/mouth-scale-horiz-incr',.9),('torso/torso-vshape-decr',.6),('torso/torso-scale-depth-incr',.5)],1.42,post=ape)
make('sapiens',[(P+'african-male-young',1.),(P+'universal-male-young-averagemuscle-averageweight',.45),(P+'universal-male-young-maxmuscle-minweight',.55)],1.72,robe={'top':.80,'cut':.50,'hem':.33})
make('sapiensf',[(P+'african-female-young',1.),(P+'universal-female-young-averagemuscle-averageweight',1.)],1.60,robe={'top':.81,'cut':.50,'hem':.30})

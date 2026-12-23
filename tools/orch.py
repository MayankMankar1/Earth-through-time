import numpy as np,glob,os,re,soundfile as sf
from scipy.signal import butter,sosfilt,oaconvolve
SR=44100;R='/home/claude/dl/VSCO-2-CE/';TOT=704.
rg=np.random.default_rng(7)
NN={'C':0,'D':2,'E':4,'F':5,'G':7,'A':9,'B':11}
def m(s):
    if isinstance(s,(int,float)):return s
    r=re.match(r'([A-G])([#b]?)(-?\d)$',s);return NN[r[1]]+{'#':1,'b':-1,'':0}[r[2]]+12*(int(r[3])+1)
I={'vlns':('Strings/Violin Section/susVib',12,-.32,'f'),'vlas':('Strings/Viola Section/susvib',12,.10,'f'),'vcs':('Strings/Cello Section/susvib',12,.30,'f'),'cb':('Strings/Solo Contrabass/SusVib',12,.35,'f'),'vln':('Strings/Solo Violin/Arco Vib',0,-.12,'n'),'harp':('Strings/Harp',0,-.40,'n'),'horn':('Brass/F Horn/sus',12,-.22,'f'),'tbn':('Brass/Tenor Trombone/sus',12,.28,'f'),'tuba':('Brass/Tuba/sus',12,.2,'f'),'pno':('Keys/Upright Nr1',0,.06,'n'),'fl':('Woodwinds/Flute/susvib',12,-.10,'n'),'ob':('Woodwinds/Oboe/Vib',12,.12,'n'),'vspic':('Strings/Violin Section/Spic',12,-.30,'f'),'cspic':('Strings/Cello Section/spic',12,.28,'f'),'ctrem':('Strings/Cello Section/trem',12,.28,'f'),'vtrem':('Strings/Violin Section/Trem',12,-.30,'f')}
VO={'p':0,'pp':0,'mf':1,'f':2,'ff':3}
bank={}
def load(name):
    if name in bank:return bank[name]
    if name=='choir':bank[name]=choir_bank();return bank[name]
    d,off,_,_=I[name];L=[]
    for p in sorted(glob.glob(R+d+'/*.wav')):
        b=os.path.basename(p);r=re.search(r'_([A-G])(#?)(-?\d)_',b)
        if not r:continue
        n=NN[r[1]]+(1 if r[2] else 0)+12*(int(r[3])+1)+off
        v=re.search(r'_v(\d)',b);q=re.search(r'_(pp|mf|p|ff|f)[_.]',b);v=int(v[1]) if v else VO.get(q[1],1) if q else 1
        L.append([n,v,p,None])
    bank[name]=L;return L
def get(e):
    if e[3] is None:
        x,sr=sf.read(e[2],dtype='float32',always_2d=True)
        if x.shape[1]==1:x=np.repeat(x,2,1)
        a=np.abs(x).max(1);k=int(np.argmax(a>.03*a.max()));x=x[max(0,k-200):]
        q=x[:int(.22*sr)] if 'pic' in e[2] else x[int(.25*sr):int(1.6*sr)];rms=np.sqrt((q**2).mean())+1e-6 if len(q)>4000 else a.max()/4
        # steady region end
        w=2205;en=np.sqrt(np.add.reduceat((x**2).mean(1),np.arange(0,len(x)//w*w,w))/w+1e-12);ok=np.where(en>.45*np.median(en[4:max(6,len(en)//2)]))[0];end=min(len(x),(ok[-1]-3)*w if len(ok) else len(x))
        e[3]=(x/rms*.1,max(end,int(.8*sr)))
    return e[3]
def choir_bank():
    # an additive 'ah/oo' choir, rendered to samples every three semitones
    L=[];D=9.;t=np.arange(int(D*SR))/SR
    F=[(560,90,1.),(980,110,.45),(2500,180,.10),(3100,220,.05)]
    for n in range(43,86,3):
        for layer,F in ((0,[(330,80,1.),(800,120,.22),(2400,200,.02)]),(2,[(640,100,1.),(1080,130,.55),(2550,200,.13),(3200,260,.06)])):
            f=440*2**((n-69)/12);X=np.zeros((len(t),2),np.float32)
            for v in range(9):
                dt=rg.normal(0,.0035);vr=rg.uniform(4.6,5.8);vd=rg.uniform(.0025,.006);ph=rg.uniform(0,6.28);dr=np.cumsum(rg.normal(0,1,len(t)//2205+2));dr=dr/np.abs(dr).max()*.0025
                fi=f*(1+dt)*(1+vd*np.sin(2*np.pi*vr*t+ph)+np.interp(t,np.arange(len(dr))*.05,dr));P=2*np.pi*np.cumsum(fi)/SR
                y=np.zeros(len(t),np.float32)
                for h in range(1,26):
                    fh=h*f
                    if fh>5200:break
                    a=sum(g/(1+((fh-c)/w)**2) for c,w,g in F)+.02;y+=(a/h**.55*np.sin(h*P+rg.uniform(0,6.28))).astype(np.float32)
                y*=1+.12*np.sin(2*np.pi*rg.uniform(.15,.4)*t+ph);p=rg.uniform(.15,.85);X[:,0]+=y*np.sqrt(1-p);X[:,1]+=y*np.sqrt(p)
            br=sosfilt(butter(2,[1500,5000],'band',fs=SR,output='sos'),rg.normal(0,1,(len(t),2)),axis=0)*.02*np.abs(X).max();X+=br.astype(np.float32)
            X*=np.minimum(1,t/.12)[:,None].astype(np.float32);X/=np.sqrt((X[SR:SR*3]**2).mean())/.1;L.append([n,layer,'',(X,len(X)-200)])
    return L
class Mix:
    def __init__(s):
        N=int(TOT*SR);s.b={k:np.zeros((N,2),np.float32) for k in('n','f','d','x','xw')}
    def add(s,bus,t,x):
        i=int(t*SR)
        if i<0:x=x[-i:];i=0
        B=s.b[bus];j=min(len(B),i+len(x));B[i:j]+=x[:j-i]
M=Mix();I['choir']=('',0,0,'f')
def note(inst,t,dur,p,vel=.5,atk=.02,rel=.35,env=None,pan=None,cut=None):
    p=m(p);L=load(inst);n0=min(L,key=lambda e:(abs(e[0]-p),))[0];C=[e for e in L if e[0]==n0];vs=sorted(set(e[1] for e in C));want=vs[min(len(vs)-1,int(vel*len(vs)*.999))];C=[e for e in C if e[1]==want];e=C[rg.integers(len(C))]
    x,end=get(e);r=2**((p-n0)/12);T=dur+rel;need=int(T*SR*r)+4
    if inst not in('pno','harp','vspic','cspic') and need>end:
        a0=int(1.0*SR) if end>3*SR else int(.4*end);xf=min(int(.6*SR),(end-a0)//3);seg=x[a0:end];out=x[:end].copy();w=np.linspace(0,np.pi/2,xf)[:,None].astype(np.float32)
        while len(out)<need:
            s2=seg.copy();s2[:xf]=s2[:xf]*np.sin(w)+out[-xf:]*np.cos(w);out=np.concatenate([out[:-xf],s2])
        x=out
    N=min(int(T*SR),int((len(x)-2)/r))
    if N<10:return
    q=np.arange(N)*r;i=q.astype(np.int64);f=(q-i).astype(np.float32)[:,None];y=x[i]*(1-f)+x[i+1]*f
    tt=np.arange(N)/SR;g=np.minimum(1,tt/max(atk,.002))*np.clip((dur+rel-tt)/rel,0,1)**1.6
    if env is not None:g=g*np.interp(tt/dur,[a for a,_ in env],[b for _,b in env])
    pn=I[inst][2] if pan is None else pan
    y=y*(g*vel**1.35).astype(np.float32)[:,None];y=y*np.array([min(1,1-pn),min(1,1+pn)],np.float32)
    if cut:y=sosfilt(butter(2,cut,fs=SR,output='sos'),y,axis=0).astype(np.float32)
    M.add(I[inst][3],t+(rg.normal(0,.006) if t>1 else 0),y)
LV={'vlns':.62,'vlas':.60,'vcs':.72,'cb':.85,'vln':.62,'horn':.72,'tbn':.62,'tuba':.75,'choir':.62,'fl':.45,'ob':.40,'pno':1.0,'harp':.75,'vspic':.75,'cspic':.9,'ctrem':.7,'vtrem':.45}
def pl(inst,t,d,p,v=.5,**k):
    g=LV.get(inst,1);note(inst,t,d,p,min(1,v)*1.0 if g==1 else max(.02,v)*g**.74,**k)
SW=[(0,.55),(.45,1),(1,.55)];UP=[(0,.25),(.92,1),(1,1)];DN=[(0,1),(.3,.8),(1,.25)];FL=[(0,1),(1,1)]
def strs(t,d,ch,v=.4,env=SW,atk=.7,rel=1.3,trem=False,dbl=True):
    for s in ch.split():
        p=m(s);i='cb' if p<41 else 'vcs' if p<55 else 'vlas' if p<64 else 'vlns'
        if trem:i='ctrem' if p<62 else 'vtrem'
        pl(i,t,d,p,v,atk=atk,rel=rel,env=env)
        if i=='cb' and dbl and p+12>=36 and not trem:pl('vcs',t,d,p+12,v*.7,atk=atk,rel=rel,env=env)
def brass(t,d,ch,v=.5,env=SW,atk=.25,rel=.9):
    for s in ch.split():
        p=m(s);i='tuba' if p<43 else 'tbn' if p<53 else 'horn';pl(i,t,d,p,v,atk=atk,rel=rel,env=env)
def choir(t,d,ch,v=.4,env=SW,atk=1.2,rel=2.):
    for s in ch.split():pl('choir',t,d,s,v,atk=atk,rel=rel,env=env)
def mel(inst,t,beat,s,v=.5,leg=1.06,atk=.09,rel=.45,tr=0,env=[(0,.75),(.35,1),(1,.72)],arc=True):
    seq=[x.split(':') for x in s.split()];tot=sum(float(b) for _,b in seq);k=0
    for n,b in seq:
        b=float(b)
        if n!='-':
            a=.78+.34*np.sin(np.pi*(k+b*.4)/tot) if arc else 1;pl(inst,t+k*beat,b*beat*leg,m(n)+tr,v*a,atk=atk,rel=rel,env=env)
        k+=b
    return t+k*beat
def arp(inst,t0,t1,step,notes,v=.35,env=None,rel=2.2,dur=None,jit=.012,skip=0):
    N=notes.split();k=0;t=t0
    while t<t1-1e-6:
        n=N[k%len(N)]
        if n!='-' and rg.random()>=skip:
            g=v*(1 if env is None else np.interp((t-t0)/(t1-t0),[a for a,_ in env],[b for _,b in env]));pl(inst,t+rg.normal(0,jit),dur or step,n,g*rg.uniform(.85,1.1),atk=.002,rel=rel)
        k+=1;t+=step
def ost(inst,t0,t1,step,notes,v=.5,env=None,acc=4):
    N=notes.split();n=int(round((t1-t0)/step))
    for k in range(n):
        q=N[k%len(N)]
        if q=='-':continue
        g=v*(1 if env is None else np.interp(k/n,[a for a,_ in env],[b for _,b in env]))*(1.25 if k%acc==0 else .85);pl(inst,t0+k*step,.3,q,min(1,g),atk=.001,rel=.5)
_pc={}
def smp(p,t,g=1.,rate=1.,pan=0,bus='d',cut=None,fade=None,rev=False,start=0,wet=None):
    if p not in _pc:
        f=R+p;x,sr=sf.read(f,dtype='float32',always_2d=True)
        if x.shape[1]==1:x=np.repeat(x,2,1)
        _pc[p]=x/np.abs(x).max()
    x=_pc[p][int(start*SR):]
    if rate!=1:
        q=np.arange(int((len(x)-2)/rate))*rate;i=q.astype(np.int64);f=(q-i).astype(np.float32)[:,None];x=x[i]*(1-f)+x[i+1]*f
    if rev:x=x[::-1]
    if fade:n=int(fade*SR);x=x[:n]*np.linspace(1,0,len(x[:n]))[:,None].astype(np.float32)
    if cut:x=sosfilt(butter(2,cut,fs=SR,output='sos'),x,axis=0).astype(np.float32)
    x=x*g*np.array([min(1,1-pan),min(1,1+pan)],np.float32);M.add(bus,t-(len(x)/SR if rev else 0),x.astype(np.float32))
P='Percussion/';VB='VSCO 1 Percussion/drums/bass/'
def bd(t,g=.5,rate=1.):smp(P+('BDrumNewhit_v7_rr%d_Sum.wav' if g>.6 else 'BDrumNewhit_v5_rr%d_Sum.wav' if g>.3 else 'BDrumNewhit_v3_rr%d_Sum.wav')%rg.integers(1,3),t,g,rate)
TP={1:41,2:43,3:46,4:50,5:53}
def timp(t,p='D3',g=.5):
    p=m(p);k=min(TP,key=lambda a:abs(TP[a]-p));smp(P+'Timpani/Timpani%d_Hit_v%d_rr%d_Sum.wav'%(k,3 if g<.75 or k==1 else 4 if k==2 else 3,rg.integers(1,3)),t,g,2**((p-TP[k])/12))
def sus(t,g=.4,kind='Median'):smp(P+'susCymb1-cresc-%s_v1.wav'%kind,t,g)
def crash(t,g=.5):smp(P+'cymbal-crash1_%s_rr1.wav'%('ff' if g>.4 else 'mp'),t,g)
def gong(t,g=.5):smp(P+'gongHit_%s.wav'%('fff' if g>.6 else 'mf'),t,g)
# ---------- synthesis: drones, impacts, weather, voices ----------
def tarr(d):return np.arange(int(d*SR))/SR
def cur(t,pts):return np.interp(t,[a for a,_ in pts],[b for _,b in pts]).astype(np.float32)
def nz(d,lo=None,hi=None,o=2,st=True):
    n=int(d*SR);x=rg.standard_normal((n,2) if st else (n,1)).astype(np.float32)
    if not st:x=np.repeat(x,2,1)
    if lo and hi:x=sosfilt(butter(o,[lo,hi],'band',fs=SR,output='sos'),x,axis=0)
    elif lo:x=sosfilt(butter(o,lo,'high',fs=SR,output='sos'),x,axis=0)
    elif hi:x=sosfilt(butter(o,hi,fs=SR,output='sos'),x,axis=0)
    return (x/np.sqrt((x**2).mean())*.1).astype(np.float32)
def put(t,x,g=1.,pan=0,bus='x'):
    if x.ndim==1:x=np.repeat(x[:,None],2,1)
    M.add(bus,t,(x*g*np.array([min(1,1-pan),min(1,1+pan)],np.float32)).astype(np.float32))
def bed(t,d,lo,hi,pts,g=.3,o=2,gust=0,rate=.3,bus='x'):
    x=nz(d,lo,hi,o);tt=tarr(d)
    if gust:
        n=int(d*rate)+4;k=1-gust+gust*np.interp(tt*rate,np.arange(n),rg.random(n))*1.6;x*=k.astype(np.float32)[:,None]
    put(t,x*cur(tt,pts)[:,None],g,bus=bus)
def sub(t,d,f0,f1,pts,g=.4,h=.25):
    tt=tarr(d);f=f0*(f1/f0)**(tt/d);ph=2*np.pi*np.cumsum(f)/SR;x=np.sin(ph)+h*np.sin(2*ph+.4)+h*.5*np.sin(3*ph);put(t,(x*.2).astype(np.float32)*cur(tt,pts),g)
def drone(t,d,p,pts,g=.3):
    tt=tarr(d);f=440*2**((m(p)-69)/12);x=np.zeros((len(tt),2),np.float32)
    for k in range(6):
        ph=2*np.pi*f*(1+rg.normal(0,.0016))*tt+rg.uniform(0,6);mo=1+.4*np.sin(2*np.pi*rg.uniform(.05,.17)*tt+rg.uniform(0,6));y=sum(np.sin(h*ph)*(1/h**(1.2+.5*np.sin(tt*.11+k))) for h in(1,2,3,4,5,7))*mo;a=rg.uniform(.2,.8);x[:,0]+=y*a;x[:,1]+=y*(1-a)
    put(t,x*.02*cur(tt,pts)[:,None],g,bus='f')
def boom(t,g=1.,d=5.,f=62):
    tt=tarr(d);fr=22+(f-22)*np.exp(-tt*3.2);ph=2*np.pi*np.cumsum(fr)/SR;x=np.tanh(2.2*np.sin(ph)*np.exp(-tt*(3.6/d)))*np.minimum(1,tt/.004)
    n=nz(d,None,900)*np.exp(-tt*5)[:,None]*4+nz(d,None,110)*np.exp(-tt*(3/d))[:,None]*3;put(t,x[:,None]*.55+n*.5,g*.7)
def riser(t0,t1,g=.4,lo=200,hi=5000):
    d=t1-t0;tt=tarr(d);u=tt/d;x=nz(d,lo,hi)*(u**3)[:,None];put(t0,x.astype(np.float32),g)
def thunder(t,g=.6,far=.3):
    d=7.;tt=tarr(d);e=np.zeros(len(tt));
    for _ in range(9):
        a=rg.uniform(0,2.2);e+=np.where(tt>a,np.exp(-(tt-a)*rg.uniform(1.5,5)),0)*rg.uniform(.3,1)
    e+=np.where(tt>.0,np.exp(-tt*9)*2.2,0)*(1-far);x=nz(d,None,140)*2.2+nz(d,90,700)*(1.3*(1-far))+nz(d,900,5000)*.5*(1-far)*np.exp(-tt*10)[:,None];put(t,x*(e*np.clip((d-tt)/2,0,1))[:,None].astype(np.float32),g,pan=rg.uniform(-.4,.4))
def drops(t,d,rate,pts,g=.3,f=(900,3200),bus='xw'):
    n=int(d*rate);
    for a in np.sort(rg.uniform(0,d,n)):
        k=np.interp(a,[p for p,_ in pts],[q for _,q in pts])
        if rg.random()>k:continue
        fr=rg.uniform(*f);dd=.05+.05*rg.random();tt=tarr(dd);x=np.sin(2*np.pi*(fr*tt+fr*3*tt*tt))*np.exp(-tt*70)*np.minimum(1,tt/.001);put(t+a,x.astype(np.float32),g*rg.uniform(.1,1)*k,pan=rg.uniform(-.8,.8),bus=bus)
def bubbles(t,d,rate,g=.15,f=(260,1100)):
    for a in rg.uniform(0,d,int(d*rate)):
        fr=rg.uniform(*f);dd=rg.uniform(.04,.12);tt=tarr(dd);x=np.sin(2*np.pi*(fr*tt+fr*2.2*tt*tt))*np.sin(np.pi*tt/dd)**2;put(t+a,x.astype(np.float32),g*rg.uniform(.15,1),pan=rg.uniform(-.7,.7),bus='xw')
def crackle(t,d,rate,pts,g=.5):
    for a in rg.uniform(0,d,int(d*rate)):
        k=np.interp(a,[p for p,_ in pts],[q for _,q in pts]);dd=rg.uniform(.004,.03);tt=tarr(dd+.01);x=rg.standard_normal(len(tt))*np.exp(-tt/dd*5);put(t+a,x.astype(np.float32),g*k*rg.random()**3,pan=rg.uniform(-.4,.4))
def voice(t,d,f,form,g=.5,rough=.5,noise=.3,pts=None,growl=28,pan=0,bus='xw'):
    # a throat: glottal pulse with sub-harmonic roughness through formants
    tt=tarr(d);fr=cur(tt/d,f);n=np.interp(tt*18,np.arange(int(d*18)+3),rg.normal(0,1,int(d*18)+3));fr=fr*(1+.03*n*rough);ph=np.cumsum(fr)/SR;saw=2*(ph%1)-1;am=1-rough*(.5+.5*np.sin(2*np.pi*np.cumsum(growl*(1+.2*n))/SR))*.9
    src=saw*am+noise*rg.standard_normal(len(tt))*(.4+.6*(ph%1));y=np.zeros(len(tt))
    for c,q,a in form:y+=a*sosfilt(butter(1,[c/q,c*q],'band',fs=SR,output='sos'),src)
    e=cur(tt/d,pts or[(0,0),(.12,1),(.7,.9),(1,0)]);y=np.tanh(y*1.6)*e;put(t,(y*.35).astype(np.float32),g,pan=pan,bus=bus)
def step_(t,g=.5,f=48,pan=0):
    d=1.1;tt=tarr(d);x=np.sin(2*np.pi*(f*.55*tt+f*.45*(1-np.exp(-tt*14))/14))*np.exp(-tt*6);x=x[:,None]*.5+nz(d,None,260)*np.exp(-tt*9)[:,None]*1.6+nz(d,600,3000)*np.exp(-tt*18)[:,None]*.22;put(t,x.astype(np.float32),g,pan=pan)
def insects(t,d,pts,g=.06,f=4600,rate=17,pan=0):
    tt=tarr(d);x=np.zeros(len(tt))
    for k in range(5):
        a=np.clip(np.sin(2*np.pi*(rate*rg.uniform(.9,1.1))*tt+rg.uniform(0,6)),0,1)**2*(.5+.5*np.sin(2*np.pi*rg.uniform(.08,.3)*tt+rg.uniform(0,6)));x+=np.sin(2*np.pi*f*rg.uniform(.9,1.12)*tt)*a
    put(t,(x*.12).astype(np.float32)*cur(tt,pts),g,pan=pan)
def waves(t,d,pts,g=.3,per=6.5):
    tt=tarr(d);x=nz(d,150,2200);e=np.zeros(len(tt))
    for a in np.arange(-3,d,per):a+=rg.uniform(-.8,.8);z=(tt-a)/per;e+=np.where((z>0)&(z<1.4),np.sin(np.pi*np.clip(z/1.4,0,1))**2.2,0)
    put(t,x*(e*.8+.18)[:,None].astype(np.float32)*cur(tt,pts)[:,None],g)
def ir(rt=2.9,pre=.022,seed=3):
    r=np.random.default_rng(seed);n=int(rt*1.25*SR);t=np.arange(n)/SR;o=np.zeros((n,2))
    for lo,hi,k,g in((90,400,1.05,1.),(400,1500,1.,.95),(1500,4500,.72,.75),(4500,11000,.42,.45)):o+=g*sosfilt(butter(2,[lo,hi],'band',fs=SR,output='sos'),r.standard_normal((n,2)),axis=0)*np.exp(-6.9*t/(rt*k))[:,None]
    o*=np.minimum(1,t/.03)[:,None];o/=np.sqrt((o**2).sum(0));p=np.zeros((int(pre*SR),2));return np.concatenate([p,o]).astype(np.float32)
def rev(x,h):return np.stack([oaconvolve(x[:,c],h[:,c])[:len(x)] for c in(0,1)],1).astype(np.float32)

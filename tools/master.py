import numpy as np,json,os,subprocess,soundfile as sf,pyloudnorm as pl
from scipy.signal import butter,sosfilt,oaconvolve
from scipy.ndimage import uniform_filter1d,maximum_filter1d
from orch import ir,SR
CH=json.load(open('/home/claude/tools/script.json'));t=0;T=[]
for c in CH:
    if c['id']=='epilogue':c['dur']=46
    T.append((c['id'],t,c['dur']));t+=c['dur']
json.dump(CH,open('/home/claude/tools/script.json','w'),ensure_ascii=False)
mus=np.load('/tmp/mus.npy');fx=np.load('/tmp/fx.npy');dk=np.load('/tmp/dk.npy');vo=np.load('/tmp/vo.npy')
V=(1-dk)/.40
x=mus*.80*dk+fx*.80*(1-.28*V);del mus,fx
x=sosfilt(butter(2,30,'high',fs=SR,output='sos'),x,axis=0).astype(np.float32)
# glue: lift the quiet passages a little, hold the loud ones
e=np.sqrt(np.maximum(0,uniform_filter1d((x.astype(np.float64)**2).mean(1),int(.35*SR))))+1e-5;L=20*np.log10(e)
g=np.where(L>-19,-(L+19)*.45,np.clip((-19-L)*.22,0,4.5));g=uniform_filter1d(g,int(.25*SR));x*=(10**(g/20))[:,None].astype(np.float32)
def limit(x,c=.89):
    pk=np.abs(x).max(1) if x.ndim>1 else np.abs(x);r=np.minimum(1,c/(maximum_filter1d(pk,int(.008*SR))+1e-9));r=uniform_filter1d(r,int(.006*SR));k=np.minimum(r,1)
    # slow release
    s=uniform_filter1d(maximum_filter1d(1-k,int(.10*SR)),int(.08*SR));k=np.minimum(k,1-s);return np.clip(x*(k[:,None] if x.ndim>1 else k),-.97,.97).astype(np.float32)
x=limit(x*1.12)
v=sosfilt(butter(2,72,'high',fs=SR,output='sos'),vo);v=v+.16*sosfilt(butter(1,[2500,6500],'band',fs=SR,output='sos'),v)
ev=np.sqrt(np.maximum(0,uniform_filter1d(v.astype(np.float64)**2,int(.03*SR))))+1e-5;gv=np.minimum(0,-(20*np.log10(ev)+20)*.42);gv=uniform_filter1d(gv,int(.02*SR));v=v*10**(gv/20)
h=ir(.75,.010,9);vw=np.stack([oaconvolve(v,h[:,c])[:len(v)] for c in(0,1)],1)*.10+v[:,None];vw=vw.astype(np.float32)
m=pl.Meter(SR);vw*=10**((-16.5-m.integrated_loudness(vw))/20);vw=limit(vw,.94)
print('score LUFS',m.integrated_loudness(x),'peak',np.abs(x).max(),' voice',m.integrated_loudness(vw),np.abs(vw).max(),' mix peak',np.abs(x+vw).max())
o='/home/claude/film/audio';os.makedirs(o,exist_ok=True);os.makedirs('/tmp/wav',exist_ok=True)
for k,(i,a,d) in enumerate(T):
    s,e_=int(a*SR),int((a+d+(.7 if k<len(T)-1 else 0))*SR)
    for n,y,br in((i,x,'160k'),(i+'_v',vw,'96k')):
        w='/tmp/wav/%s.wav'%n;sf.write(w,y[s:e_],SR,subtype='PCM_16');subprocess.run(['ffmpeg','-y','-loglevel','error','-i',w,'-codec:a','libmp3lame','-b:a',br,'%s/%s.mp3'%(o,n)],check=True)
sf.write('/tmp/full.wav',x+vw,SR,subtype='PCM_16')

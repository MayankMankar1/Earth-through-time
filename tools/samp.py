import numpy as np,glob,os,re,json,soundfile as sf
R='/home/claude/dl/VSCO-2-CE/'
D={'vlns':('Strings/Violin Section/susVib',),'vlas':('Strings/Viola Section/susvib',),'vcs':('Strings/Cello Section/susvib',),'cb':('Strings/Solo Contrabass/SusVib',),'vln':('Strings/Solo Violin/Arco Vib',),'harp':('Strings/Harp',),'horn':('Brass/F Horn/sus',),'tbn':('Brass/Tenor Trombone/sus',),'tuba':('Brass/Tuba/sus',),'pno':('Keys/Upright Nr1',),'fl':('Woodwinds/Flute/susvib',),'ob':('Woodwinds/Oboe/Vib',),'vspic':('Strings/Violin Section/Spic',),'cspic':('Strings/Cello Section/spic',),'ctrem':('Strings/Cello Section/trem',),'vtrem':('Strings/Violin Section/Trem',),'vpizz':('Strings/Violin Section/Pizz',),'cpizz':('Strings/Cello Section/pizzicato',)}
N={'C':0,'D':2,'E':4,'F':5,'G':7,'A':9,'B':11}
def f0(x,sr,f):
    # harmonic-sum score for candidate fundamental f
    n=min(len(x),sr);w=x[:n]*np.hanning(n);S=np.abs(np.fft.rfft(w,sr*4));o=0
    for h in range(1,7):
        k=int(f*h*4)
        if k+20<len(S):o+=S[max(0,int(k*.985)):int(k*1.015)+2].max()/h**.3
    # penalise energy between
    for h in (.5,1.5,2.5):
        k=int(f*h*4);o-=.9*S[max(0,int(k*.985)):int(k*1.015)+2].max()
    return o
if __name__=='__main__':
    out={}
    for k,(d,) in D.items():
        L=sorted(glob.glob(R+d+'/*.wav'));vote={}
        ds=[]
        for p in L[:]:
            m=re.search(r'_([A-G])(#?)(-?\d)_',os.path.basename(p))
            if not m:continue
            n=N[m[1]]+(1 if m[2] else 0)+12*(int(m[3])+1)
            x,sr=sf.read(p);x=x.mean(1) if x.ndim>1 else x;ds.append(len(x)/sr)
            a=int(np.argmax(np.abs(x)>.02*np.abs(x).max()));y=x[a+int(.15*sr):a+int(1.15*sr)]
            if len(y)<2000:continue
            sc=[f0(y,sr,440*2**((n+o-69)/12)) if n+o>20 else -9e9 for o in (-12,0,12)]
            vote.setdefault((-12,0,12)[int(np.argmax(sc))],[]).append(1)
        ex=os.listdir(R+d)[:2] if os.path.isdir(R+d) else 'MISSING'
        print(k,len(L),{a:len(b) for a,b in vote.items()},'len %.1f-%.1f'%(min(ds or[0]),max(ds or[0])),ex,sr if L else '')

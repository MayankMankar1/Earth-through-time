import numpy as np,pyloudnorm as pl,json
SR=44100;m=pl.Meter(SR,block_size=.4)
CH=json.load(open('/home/claude/tools/script.json'));mus=np.load('/tmp/mus.npy',mmap_mode='r');fx=np.load('/tmp/fx.npy',mmap_mode='r');vo=np.load('/tmp/vo.npy',mmap_mode='r');t=0
for c in CH:
    d=46 if c['id']=='epilogue' else c['dur'];a,b=int(t*SR),int((t+d)*SR);r=[]
    for x in(mus,fx):
        y=np.asarray(x[a:b]);r+=['%.1f'%m.integrated_loudness(y),'pk%.2f'%np.abs(y).max()]
    def env(x):
        y=np.asarray(x[a:b]);n=int(2*SR);return ' '.join('%d'%(20*np.log10(np.sqrt((y[i:i+n]**2).mean())+1e-9)) for i in range(0,len(y)-n+1,n))
    print('%-13s mus %s %s  fx %s %s  vo %.1f'%(c['id'],*r,m.integrated_loudness(np.asarray(vo[a:b]))));print('   M',env(mus));print('   X',env(fx));t+=d

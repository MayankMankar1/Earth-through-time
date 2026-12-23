import json,numpy as np,soundfile as sf,os,sys
from kokoro_onnx import Kokoro
D='/home/claude/dl/kokoro/'
k=Kokoro(D+'kokoro-v1.0.onnx',D+'voices-v1.0.bin')
g=k.get_voice_style('bm_george');l=k.get_voice_style('bm_lewis');f=k.get_voice_style('bm_fable')
v=(0.72*g+0.28*l).astype(np.float32)
S=json.load(open('/home/claude/tools/script.json'))
os.makedirs('/home/claude/out/vo',exist_ok=True)
only=set(sys.argv[1:])
tot=0
FIX={'Anomalocaris':'ɐnˌɒməlˈɒkəɹɪs','Dunkleosteus':'dˌʌŋkəlˈɒstiəs','Tiktaalik':'tɪktˈɑːlɪk','Sauropods':'sˈɔːɹəpˌɒdz'}
rep=[]
for c in S:
    end=0
    for i,(t,txt) in enumerate(c['lines']):
        fn=f"/home/claude/out/vo/{c['id']}_{i}.wav"
        if only and c['id'] not in only and os.path.exists(fn):
            a,sr=sf.read(fn)
        else:
            ph=k.tokenizer.phonemize(txt,'en-gb')
            for w,p in FIX.items():
                if w in txt:
                    q=k.tokenizer.phonemize(w,'en-gb').strip()
                    if q in ph: ph=ph.replace(q,p)
                    else: print('NOFIX',w,q,'|',ph)
            a,sr=k.create(ph,voice=v,speed=0.86,is_phonemes=True)
            sf.write(fn,a,sr)
        d=len(a)/sr;tot+=d
        gap=t-end
        rep.append(f"{c['id']:14s}{i} t={t:5.1f} d={d:5.2f} end={t+d:5.1f}/{c['dur']} gap={gap:4.1f}{'  <<<' if gap<0.8 else ''}")
        end=t+d
print('\n'.join(rep));print('speech',tot,'film',sum(c['dur'] for c in S))

# usage: shot.py chapterfile[,..] id:t [id:t ...] [-w W] [-o out.jpg]   -> contact sheet of frames
import sys,base64,io,time,threading,http.server,functools,os
from playwright.sync_api import sync_playwright
from PIL import Image,ImageDraw
a=sys.argv[1:];W=960;out='/tmp/s.jpg';cols=2;extra=''
def opt(f,d,t=str):
    global a
    if f in a: i=a.index(f);v=t(a[i+1]);a=a[:i]+a[i+2:];return v
    return d
W=opt('-w',960,int);out=opt('-o','/tmp/s.jpg');cols=opt('-c',2,int);extra=opt('-x','')
ev=opt('-e','')
H=int(W/2.39)//2*2
class Hd(http.server.SimpleHTTPRequestHandler):
    def log_message(s,*x):pass
    def end_headers(s): s.send_header('Cache-Control','no-store');super().end_headers()
srv=http.server.ThreadingHTTPServer(('127.0.0.1',0),functools.partial(Hd,directory='/home/claude/film'));threading.Thread(target=srv.serve_forever,daemon=True).start()
with sync_playwright() as p:
    b=p.chromium.launch(args=['--use-angle=swiftshader','--enable-unsafe-swiftshader','--ignore-gpu-blocklist','--no-sandbox']);pg=b.new_page(viewport={'width':W,'height':H})
    logs=[];pg.on('console',lambda m:logs.append(m.type+': '+m.text[:1800]) if m.type in('error','warning') else None);pg.on('pageerror',lambda e:logs.append('PE '+str(e)))
    t=time.time();pg.goto(f'http://127.0.0.1:{srv.server_port}/test.html?ch={a[0]}&w={W}&h={H}{extra}');pg.wait_for_function('window.ready||window.err',timeout=280000)
    e=pg.evaluate('window.err')
    print('boot %.1fs'%(time.time()-t),e or '')
    ims=[]
    if not e:
        for s in a[1:]:
            c,tt=s.split(':')
            try:
                t=time.time();r=pg.evaluate('([c,t])=>window.shoot(c,t)',[c,float(tt)]);im=Image.open(io.BytesIO(base64.b64decode(r['u'].split(',')[1]))).convert('RGB');ImageDraw.Draw(im).text((6,4),s,fill=(255,255,0));ims.append(im);print(s,'%.0fms total %.1fs'%(r['ms'],time.time()-t),r['info'])
            except Exception as ex: print('FAIL',s,str(ex)[:600])
    if ev: print('EVAL',pg.evaluate(ev))
    seen=set()
    for l in logs:
        k=l[:160]
        if k in seen or 'GPU stall' in l or 'GL Driver' in l: continue
        seen.add(k);print('LOG',l[:1500])
        if len(seen)>7:break
    b.close()
if ims:
    n=len(ims);R=(n+cols-1)//cols;S=Image.new('RGB',(W*cols,H*R))
    for i,im in enumerate(ims):S.paste(im,((i%cols)*W,(i//cols)*H))
    S.save(out,quality=90)

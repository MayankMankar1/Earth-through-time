import sys,http.server,threading,functools
from playwright.sync_api import sync_playwright
class Hd(http.server.SimpleHTTPRequestHandler):
    def log_message(s,*x):pass
srv=http.server.ThreadingHTTPServer(('127.0.0.1',0),functools.partial(Hd,directory='/home/claude/film'));threading.Thread(target=srv.serve_forever,daemon=True).start()
ids='dust,theia,rain,life,oxygen,snowball,cambrian,devonian,carboniferous,dying,jurassic,cretaceous,impact,mammals,humans,civilisation,epilogue'
with sync_playwright() as p:
    b=p.chromium.launch(args=['--use-angle=swiftshader','--enable-unsafe-swiftshader','--ignore-gpu-blocklist','--no-sandbox']);pg=b.new_page(viewport={'width':320,'height':134})
    pg.goto(f'http://127.0.0.1:{srv.server_port}/test.html?ch={ids}&w=320&h=134');pg.wait_for_function('window.ready||window.err',timeout=280000)
    r=pg.evaluate('''async()=>{const o=[];let last=performance.now(),mx=0,sum=0;const ch=new MessageChannel();let on=true;ch.port1.onmessage=()=>{const n=performance.now();if(n-last>40)sum+=n-last;mx=Math.max(mx,n-last);last=n;if(on)ch.port2.postMessage(0)};ch.port2.postMessage(0);
     for(const c of F.ch)for(const n in c.sets){const t=performance.now();mx=0;sum=0;last=t;const s=await c.sets[n](F.ctx);const syn=performance.now()-t;F.busy=1;await F.drain();await new Promise(r=>setTimeout(r,30));let tr=0;s.scene.traverse(m=>{if(m.geometry){const g=m.geometry,k=(g.index?g.index.count:g.attributes.position?.count||0)/3;tr+=k*(m.isInstancedMesh?m.count:g.isInstancedBufferGeometry?(g.instanceCount===Infinity?1:g.instanceCount):1)}});o.push(c.id+'/'+n+' total '+(performance.now()-t|0)+'ms longest '+(mx|0)+' busy '+(sum|0)+' sync '+(syn|0)+' tris '+(tr/1e3|0)+'k')}on=false;return o}''')
    print('\n'.join(r));b.close()

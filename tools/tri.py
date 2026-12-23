import sys,http.server,threading,functools
from playwright.sync_api import sync_playwright
class Hd(http.server.SimpleHTTPRequestHandler):
    def log_message(s,*x):pass
srv=http.server.ThreadingHTTPServer(('127.0.0.1',0),functools.partial(Hd,directory='/home/claude/film'));threading.Thread(target=srv.serve_forever,daemon=True).start()
L=sys.argv[1].split(',')
with sync_playwright() as p:
    b=p.chromium.launch(args=['--use-angle=swiftshader','--enable-unsafe-swiftshader','--ignore-gpu-blocklist','--no-sandbox']);pg=b.new_page(viewport={'width':320,'height':134})
    pg.goto(f'http://127.0.0.1:{srv.server_port}/test.html?ch={",".join(dict.fromkeys(x.split("/")[0] for x in L))}&w=320&h=134');pg.wait_for_function('window.ready||window.err',timeout=280000)
    for x in L:
        r=pg.evaluate('''async([c,n])=>{const s=await F.ch.find(q=>q.id===c).sets[n](F.ctx);const o=[];s.scene.traverse(m=>{if(m.geometry){const g=m.geometry,k=(g.index?g.index.count:g.attributes.position?.count||0)/3,i=m.isInstancedMesh?m.count:g.isInstancedBufferGeometry?(g.instanceCount===Infinity?1:g.instanceCount):1;o.push([k*i/1e3|0,k|0,i,m.castShadow?'S':'',m.material?.customProgramCacheKey?.()?.slice(0,20)||m.material?.type,m.type])}});return o.sort((a,b)=>b[0]-a[0]).slice(0,6).map(v=>v.join(' ')).join(' | ')}''',x.split('/'))
        print(x,r)
    b.close()

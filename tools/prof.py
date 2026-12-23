import sys,http.server,threading,functools,json
from playwright.sync_api import sync_playwright
class Hd(http.server.SimpleHTTPRequestHandler):
    def log_message(s,*x):pass
srv=http.server.ThreadingHTTPServer(('127.0.0.1',0),functools.partial(Hd,directory='/home/claude/film'));threading.Thread(target=srv.serve_forever,daemon=True).start()
with sync_playwright() as p:
    b=p.chromium.launch(args=['--use-angle=swiftshader','--enable-unsafe-swiftshader','--ignore-gpu-blocklist','--no-sandbox']);pg=b.new_page(viewport={'width':320,'height':134});cd=pg.context.new_cdp_session(pg)
    pg.goto(f'http://127.0.0.1:{srv.server_port}/test.html?ch={sys.argv[1].split("/")[0]}&w=320&h=134');pg.wait_for_function('window.ready||window.err',timeout=280000)
    n=sys.argv[1].split('/')[1];cd.send('Profiler.enable');cd.send('Profiler.start');pg.evaluate('async n=>{await F.ch[0].sets[n](F.ctx);return 1}',n);r=cd.send('Profiler.stop')['profile']
    dt=r['timeDeltas'];N={x['id']:x for x in r['nodes']};T={}
    for s,d in zip(r['samples'],dt):c=N[s]['callFrame'];k=(c['functionName'],c['url'].split('/')[-1],c['lineNumber']+1);T[k]=T.get(k,0)+d
    for k,v in sorted(T.items(),key=lambda x:-x[1])[:9]:print('%6.0fms'%(v/1e3),k)
    b.close()

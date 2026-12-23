import sys,threading,http.server,functools,time
from playwright.sync_api import sync_playwright
class Hd(http.server.SimpleHTTPRequestHandler):
    def log_message(s,*x):pass
srv=http.server.ThreadingHTTPServer(('127.0.0.1',0),functools.partial(Hd,directory='/home/claude/film'));threading.Thread(target=srv.serve_forever,daemon=True).start()
with sync_playwright() as p:
    b=p.chromium.launch(args=['--use-angle=swiftshader','--enable-unsafe-swiftshader','--ignore-gpu-blocklist','--no-sandbox','--autoplay-policy=no-user-gesture-required'])
    cx=b.new_context(viewport={'width':360,'height':240});pg=cx.new_page();logs=[]
    def r(route):
        f='/home/claude/film/node_modules/three/build/'+route.request.url.split('/build/')[1];route.fulfill(body=open(f,'rb').read(),content_type='text/javascript',headers={'access-control-allow-origin':'*'})
    pg.route('**/cdn.jsdelivr.net/**',r)
    pg.on('console',lambda m:logs.append(m.type+': '+m.text[:500]) if m.type in('error','warning') and 'GPU stall' not in m.text else None);pg.on('pageerror',lambda e:logs.append('PE '+str(e)[:900]));pg.on('requestfailed',lambda q:logs.append('RF '+q.url+' '+str(q.failure)))
    pg.goto(f'http://127.0.0.1:{srv.server_port}/index.html?dev=1');pg.wait_for_function('window.__p',timeout=200000)
    pg.evaluate("__p.R.scale=0;__p.size()")
    st="(()=>{const P=__p;if(!P.film)return 'rebuilding';return P.tier+' '+P.t.toFixed(2)+(P.playing?' play':' stop')+(P.waiting?' WAIT':'')+' ac='+P.S.ac?.state+' live='+P.S.live.map(l=>l.c.id).join('/')+' sets='+[...P.film.live.values()].map(l=>l.k.split('/').pop()+(l.set?'':'…')).join(',')+' w='+P.eng.w+' fps'+P.R.fps})()"
    def look(n,d):
        for _ in range(n):time.sleep(d);print('  ',pg.evaluate(st),flush=True)
    pg.click('#go');look(4,2)
    for c in sys.argv[1:]:
        if c.startswith('look'):n,d=c[4:].split('x');look(int(n),float(d))
        else:print('>',c,pg.evaluate(c),flush=True);look(1,.6)
    print('\n'.join(dict.fromkeys(logs[:20])));b.close()

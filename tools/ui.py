# ui.py WxH[@dpr] step,step..  steps: intro | t=SEC | js:... | wait=SEC
import sys,base64,threading,http.server,functools,time,os
from playwright.sync_api import sync_playwright
class Hd(http.server.SimpleHTTPRequestHandler):
    def log_message(s,*x):pass
    def end_headers(s): s.send_header('Cache-Control','no-store');super().end_headers()
srv=http.server.ThreadingHTTPServer(('127.0.0.1',0),functools.partial(Hd,directory='/home/claude/film'));threading.Thread(target=srv.serve_forever,daemon=True).start()
sz=sys.argv[1];w,h=map(int,sz.split('x'));out=[]
with sync_playwright() as p:
    b=p.chromium.launch(args=['--use-angle=swiftshader','--enable-unsafe-swiftshader','--ignore-gpu-blocklist','--no-sandbox','--autoplay-policy=no-user-gesture-required'])
    cx=b.new_context(viewport={'width':w,'height':h},has_touch=w<900,is_mobile=w<900);pg=cx.new_page();cd=cx.new_cdp_session(pg);pg.add_init_script("localStorage.setItem('ett.q','\"%s\"')"%os.environ.get('QL','low'))
    def r(route):
        f='/home/claude/film/node_modules/three/build/'+route.request.url.split('/build/')[1];route.fulfill(body=open(f,'rb').read(),content_type='text/javascript',headers={'access-control-allow-origin':'*'})
    pg.route('**/cdn.jsdelivr.net/**',r);logs=[]
    pg.on('console',lambda m:logs.append(m.type+': '+m.text[:500]) if m.type in('error','warning') and 'GPU stall' not in m.text else None);pg.on('pageerror',lambda e:logs.append('PE '+str(e)[:600]));pg.on('requestfailed',lambda q:logs.append('RF '+q.url))
    pg.goto(f'http://127.0.0.1:{srv.server_port}/index.html?dev=1&hold=1');t0=time.time()
    try:pg.wait_for_function('window.__p||document.body.classList.contains("fatal")',timeout=200000)
    except Exception as e:print('TIMEOUT',pg.evaluate('document.querySelector("#goT").textContent'))
    print('ready %.1fs'%(time.time()-t0));time.sleep(1.5)
    for i,s in enumerate(sys.argv[2:]):
        if s.startswith('t='):
            x=float(s[2:]);pg.evaluate('''async x=>{const P=window.__p;P.force(x);const f=P.film;await Promise.all([...f.live.values()].map(l=>l.p)),sh=f.shotAt(x);await f.load(sh.ch,sh.set,true);const i=f.shots.indexOf(sh);if(sh.diss&&x-sh.t0<sh.diss)await f.load(f.shots[i-1].ch,f.shots[i-1].set,true);f.render(x);P.titles();P.layout();f.render(x);P.eng.r.getContext().finish()}''',x);pg.evaluate('new Promise(r=>setTimeout(r,900))')
        elif s.startswith('js:'):print('JS',pg.evaluate(s[3:]))
        elif s.startswith('wait='):time.sleep(float(s[5:]))
        elif s=='intro':pg.evaluate('window.__p&&(window.__p.intro(),window.__p.eng.r.getContext().finish())');time.sleep(.8)
        if not s.startswith(('js:','wait=')):f=f'/tmp/ui_{sz}_{i}.png';open(f,'wb').write(base64.b64decode(cd.send('Page.captureScreenshot',{'format':'png'})['data']));out.append(f)
    print('\n'.join(dict.fromkeys(logs[:14])));b.close()
print(out)

import cairocffi as C,numpy as np,cv2,math
W,H=512,1024;rs=np.random.RandomState(7)
def cell():
    s=C.ImageSurface(C.FORMAT_ARGB32,W,H);return s,C.Context(s)
def arr(s):
    a=np.frombuffer(s.get_data(),np.uint8).reshape(H,W,4).astype(np.float32);A=a[...,3:4]/255;rgb=np.where(A>0,a[...,:3]/np.maximum(A,1e-3),0);return np.clip(rgb,0,255),A[...,0]
def leaf(c,x,y,a,l,w,col,mid=.45,vein=True):
    c.save();c.translate(x,y);c.rotate(a);c.move_to(0,0);c.curve_to(l*mid*.6,-w,l*.75,-w*.8,l,0);c.curve_to(l*.75,w*.8,l*mid*.6,w,0,0);c.set_source_rgb(*col);c.fill_preserve()
    if vein and l>10:
        g=C.LinearGradient(0,-w,0,w);g.add_color_stop_rgba(0,1,1,1,.13);g.add_color_stop_rgba(.5,0,0,0,.10);g.add_color_stop_rgba(1,0,0,0,.18);c.set_source(g);c.fill();c.move_to(0,0);c.line_to(l*.92,0);c.set_source_rgba(1,1,.8,.22);c.set_line_width(max(w*.12,.7));c.stroke()
    else: c.new_path()
    c.restore()
def G(b=.0,h=0): # leaf green with variation
    k=.85+.3*rs.rand()+b;return (min(.30*k+h*.25,1),min(.44*k+h*.06,1),min(.135*k,1))
def stem(c,p,w,col):
    for i in range(len(p)-1):
        t=i/(len(p)-1);c.set_line_width(w*(1-.8*t));c.move_to(*p[i]);c.line_to(*p[i+1]);c.set_source_rgb(*col);c.stroke()
cells=[]
# 0 fern frond, bipinnate, base at the bottom
s,c=cell();c.set_line_cap(C.LINE_CAP_ROUND)
for i in range(34):
    t=i/33;y=H-30-t*(H-60);L=232*math.sin(math.pi*min(.10+.90*(t**.72),1)*.98)**.8*(1-.15*t)+6
    if t<.06: L*=.4
    for sd in (-1,1):
        a0=(-.30-.35*t);n=int(max(L/9,3))
        for k in range(n):
            u=(k+.6)/n;px=W/2+sd*u*L*math.cos(a0);py=y+u*L*math.sin(a0)-u*u*10;ll=(24*(1-u)**.8+4)*(.55+.45*min(L/200,1));col=G(-.10+.2*u)
            for q in (-1,1): leaf(c,px,py,(a0+q*1.15) if sd>0 else math.pi-a0-q*1.15,ll,ll*.24,col,vein=False)
        c.set_line_width(1.6);c.move_to(W/2,y);c.line_to(W/2+sd*L*math.cos(a0),y+L*math.sin(a0)-10);c.set_source_rgb(.34,.40,.16);c.stroke()
stem(c,[(W/2,H),(W/2,H*.5),(W/2,20)],8,(.33,.27,.13));cells.append(arr(s))
# 1 cycad frond: stiff narrow leaflets
s,c=cell()
for i in range(62):
    t=i/61;y=H-90-t*(H-110);L=225*(math.sin(math.pi*min(.16+.84*t,1))**.55)*(1-.25*t)+14
    for sd in (-1,1): a=-.42-.55*t;leaf(c,W/2,y,a if sd>0 else math.pi-a,L*(.94+.1*rs.rand()),6.4,G(-.12),mid=.3)
stem(c,[(W/2,H),(W/2,H*.5),(W/2,25)],9,(.40,.36,.17));cells.append(arr(s))
# 2 conifer bough
s,c=cell()
def bough(x,y,a,l,d):
    n=int(l/5);px,py=x,y;aa=a
    for i in range(n):
        t=i/n;px+=5*math.cos(aa);py+=5*math.sin(aa);aa+=(rs.rand()-.5)*.05
        if d>0 and i%6==3 and t<.92: bough(px,py,aa+(-1)**(i//6)*(.75+.2*rs.rand()),l*(.33*(1-t*.75)),d-1)
        for q in (-1,1):
            for _ in range(2): leaf(c,px,py,aa+q*(.55+.5*rs.rand()),(15+8*rs.rand())*(1-.3*t),1.6,G(-.22+.18*rs.rand()),vein=False)
    c.set_line_width(2.2+d*1.8);c.move_to(x,y);c.line_to(px,py);c.set_source_rgb(.24,.17,.10);c.stroke()
bough(W/2,H-4,-math.pi/2,H*.93,2);cells.append(arr(s))
# 3 lycopsid leaf tuft: long grassy leaves around a forking twig
s,c=cell()
def tuft(x,y,a,l,d):
    n=int(l/7);px,py=x,y;aa=a
    for i in range(n):
        px+=7*math.cos(aa);py+=7*math.sin(aa);aa+=(rs.rand()-.5)*.06
        for q in (-1,1): leaf(c,px,py,aa+q*(.35+.75*rs.rand()),75+55*rs.rand(),2.5,G(-.10+.2*rs.rand(),.04),vein=False)
    c.set_line_width(5+d*3);c.move_to(x,y);c.line_to(px,py);c.set_source_rgb(.26,.21,.12);c.stroke()
    if d>0:
        for q in (-1,1): tuft(px,py,aa+q*.42,l*.66,d-1)
tuft(W/2,H-4,-math.pi/2,310,2);cells.append(arr(s))
# 4 broadleaf branch
s,c=cell()
def br(x,y,a,l,d):
    n=int(l/9);px,py=x,y;aa=a
    for i in range(n):
        px+=9*math.cos(aa);py+=9*math.sin(aa);aa+=(rs.rand()-.5)*.14
        if d>0 and i%6==4: br(px,py,aa+(-1)**(i//6)*(.7+.3*rs.rand()),l*.33*(1.25-i/n),d-1)
        if d<2: leaf(c,px,py,aa+(-1)**i*(.7+.5*rs.rand()),46+20*rs.rand(),12+4*rs.rand(),G(-.12+.25*rs.rand()))
    c.set_line_width(1.5+2.2*d);c.move_to(x,y);c.line_to(px,py);c.set_source_rgb(.25,.18,.11);c.stroke()
br(W/2,H-4,-math.pi/2,H*.88,2);cells.append(arr(s))
# 5 acacia spray: clouds of tiny leaflets
s,c=cell()
for _ in range(26):
    x=W/2+rs.randn()*105;y=H*.42+rs.randn()*190;c.set_source_rgb(.23,.18,.12);c.set_line_width(1.3);c.move_to(W/2+(x-W/2)*.3,H*.95);c.line_to(x,y);c.stroke()
for _ in range(620):
    x=np.clip(W/2+rs.randn()*112,26,W-26);y=np.clip(H*.42+rs.randn()*205,30,H-60);a=rs.rand()*6.28;col=G(-.10+.22*rs.rand(),.05)
    for k in range(7):
        for q in (-1,1): leaf(c,x+k*5.5*math.cos(a),y+k*5.5*math.sin(a),a+q*1.25,10,2.4,col,vein=False)
cells.append(arr(s))
# 6 bare twigs
s,c=cell()
def tw(x,y,a,l,w):
    if l<14: return
    px,py=x,y;aa=a
    for i in range(6): qx=px+l/6*math.cos(aa);qy=py+l/6*math.sin(aa);c.set_line_width(max(w*(1-i*.08),.8));c.move_to(px,py);c.line_to(qx,qy);k=.8+.4*rs.rand();c.set_source_rgb(.23*k,.19*k,.155*k);c.stroke();px,py=qx,qy;aa+=(rs.rand()-.5)*.35
    for q in (-1,1):
        if rs.rand()<.92: tw(px,py,aa+q*(.30+.4*rs.rand()),l*(.70+.12*rs.rand()),w*.66)
    if rs.rand()<.5: tw((x+px)/2,(y+py)/2,a+(.9 if rs.rand()<.5 else -.9),l*.55,w*.5)
tw(W/2,H-2,-math.pi/2,265,15);cells.append(arr(s))
# 7 horsetail whorls
s,c=cell()
for i in range(15):
    y=H-30-i*66;L=215*(1-(i/15)**1.6*.75)
    for k in range(17):
        a=-math.pi/2+(k/16-.5)*2.75;x2=W/2+L*math.cos(a);y2=y+L*math.sin(a)*.42+abs(math.cos(a))*L*.12;c.set_line_width(3.1);c.move_to(W/2,y);c.curve_to(W/2+(x2-W/2)*.5,y-8,x2,y2+12,x2,y2);c.set_source_rgb(*G(-.1+.2*rs.rand()));c.stroke()
stem(c,[(W/2,H),(W/2,H*.5),(W/2,10)],10,(.30,.40,.17));cells.append(arr(s))
A=np.zeros((H*2,W*4,4),np.float32)
for i,(rgb,a) in enumerate(cells):
    # bleed colour under the transparent area so mip-maps don't darken the edges
    m=(a>.5).astype(np.float32);col=rgb*m[...,None];w=m.copy()
    for k in (3,9,27,81): b=cv2.blur(col,(k,k));bw=cv2.blur(w,(k,k))[...,None];col=np.where(m[...,None]>0,col,np.where(bw>1e-3,b/np.maximum(bw,1e-3),col));w=np.maximum(w,(bw[...,0]>1e-3).astype(np.float32));m=np.maximum(m,(bw[...,0]>1e-3))
    A[(i//4)*H:(i//4+1)*H,(i%4)*W:(i%4+1)*W]=np.dstack([col,a*255])
cv2.imwrite('/home/claude/film/assets/tex/leaf.webp',A.astype(np.uint8),[cv2.IMWRITE_WEBP_QUALITY,86])
v=A.copy();k=v[...,3:]/255;cv2.imwrite('/tmp/leaf.jpg',cv2.resize((v[...,:3]*k+255*(1-k)*.9).astype(np.uint8),(1024,1024),interpolation=cv2.INTER_AREA))

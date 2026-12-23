import sys,json,os,time
from orch import *
from scipy.ndimage import uniform_filter1d
CH=json.load(open('/home/claude/tools/script.json'));T={};t=0
for c in CH:
    if c['id']=='epilogue':c['dur']=46
    T[c['id']]=t;t+=c['dur']
END=t
def dust(o):
    drone(o,36,'D1',[(0,0),(5,1),(28,.9),(36,.2)],.55);drone(o+3,33,'A1',[(0,0),(8,.7),(28,.7),(33,0)],.3)
    bed(o,38,60,420,[(0,0),(4,.5),(17,.4),(30,.8),(38,.9)],.16,gust=.6);bed(o,38,2500,9000,[(0,0),(6,.25),(38,.15)],.035,gust=.7)
    for a,n,v in((2.6,'D5',.34),(3.7,'A4',.26),(9.0,'F5',.34),(10.2,'E5',.24),(15.0,'A5',.3),(16.0,'D5',.24)):pl('pno',o+a,3,n,v,rel=3.5)
    choir(o+4,12.6,'D4 A4',.20,env=UP,atk=4);strs(o+6,11,'D2 A2',.22,env=UP,atk=4)
    sus(o+17.2-3.4,.16,'Long');timp(o+17.2,'D2',.5);bd(o+17.2,.55)
    # main title
    strs(o+17.2,4.6,'D2 A2 D3 F3 A3 E4 A4',.62,env=DN,atk=.35);strs(o+21.4,3.2,'Bb1 F2 D3 F3 Bb3 D4 A4',.52);strs(o+24.2,3.4,'C2 G2 E3 G3 C4 E4',.46,env=DN)
    choir(o+17.2,9.6,'D4 F4 A4',.34);mel('horn',o+17.3,.82,'D4:3 A4:3 G4:1 F4:1 E4:4',.62);pl('harp',o+17.2,4,'D2',.6,rel=3);arp('harp',o+17.6,o+21,.2,'D3 A3 E4 F4 A4 E5 F5 A5 D6',.24)
    # accretion
    strs(o+27,5.6,'G1 D2 Bb2 D3 G3',.34);strs(o+32.2,6.2,'A1 E2 A2 C#3 E3 Bb3',.40,env=UP);ost('cspic',o+27.4,o+38,.265,'G2 - D3 G2 - Bb2 D3 -',.34,[(0,.3),(1,1)]);sub(o+29,9,34,30,[(0,0),(8,1),(9,1)],.5)
    for a in(28.6,30.9,32.6,34.3,35.6,36.6,37.3):boom(o+a,.16+.02*(a-28),2.2,70)
def theia(o):
    strs(o,7.4,'D2 A2 Eb3 A3',.44,trem=True,env=UP);strs(o+7,6.1,'D2 Ab2 Eb3 Ab3 D4 Ab4',.60,trem=True,env=UP,rel=.25)
    brass(o+1.2,3.6,'D2 A2',.40);brass(o+5.0,3.4,'Eb2 Bb2',.48);brass(o+8.8,4.2,'D2 Ab2 D3 F3',.72,env=UP,rel=.2)
    p=.0;st=1.55
    while p<12.6:bd(o+p,.35+.03*p);timp(o+p+st/2,'D2',.22+.03*p);p+=st;st*=.88 if st>.45 else 1
    ost('cspic',o+4,o+13.0,.194,'D3 D3 Eb3 D3 D3 Ab3 G3 Eb3',.55,[(0,.35),(1,1.2)]);choir(o+6,7.0,'D4 Eb4 Ab4',.45,env=UP,rel=.2);riser(o+7,o+13.25,.7);sub(o,13.2,30,46,[(0,.3),(13,1),(13.2,0)],.6)
    boom(o+13.6,1.7,9,80);boom(o+13.9,1.0,6,60);gong(o+13.62,.9);bd(o+13.6,1);timp(o+13.6,'D2',1);crash(o+13.6,.8);brass(o+13.6,5.4,'D1 D2 A2 D3 F3 A3',.95,env=DN,atk=.02,rel=2);strs(o+13.6,5.4,'D2 A2 F3 D4 A4 D5',.85,env=DN,atk=.05);choir(o+13.6,7,'D4 F4 A4 D5',.72,env=DN,atk=.1)
    bed(o+13.6,14,None,260,[(0,1.4),(3,1),(9,.45),(14,0)],.95,gust=.5,rate=2);bed(o+13.6,9,500,4000,[(0,.9),(2,.4),(9,0)],.32)
    strs(o+20,3.6,'Bb1 F2 D3 A3 D4 F4',.42,atk=1.4);strs(o+23.4,3.0,'F2 C3 A3 C4 E4 A4',.40);strs(o+26.2,2.8,'G1 D2 Bb2 F3 Bb3 D4',.38);strs(o+28.8,3.4,'A1 E2 A2 D3 E3 A3',.34,env=DN)
    mel('vln',o+20.2,.72,'D5:3 A5:3 G5:1 F5:1 E5:3 D5:1 E5:4',.52);arp('harp',o+20.2,o+31,.36,'Bb2 F3 D4 A4 F4 D4 A3 F3',.20);choir(o+20,11,'D4 A4',.22)
def rain(o):
    drone(o,17,'C#1',[(0,.3),(4,1),(13,1),(17,0)],.75);strs(o+.4,8,'C#2 G#2 D3',.38);strs(o+8,8,'C2 G2 Db3 Ab3',.36);brass(o+5,4,'C#2 G#2',.34);brass(o+10,3.6,'C2 G2 Db3',.38)
    bed(o,21.5,None,160,[(0,0),(1.2,1),(13.5,1),(16,.7),(21.5,.2)],.75,gust=.7,rate=1.4);bed(o,21.5,300,1500,[(0,0),(2,.5),(13.5,.6),(21.5,.1)],.12,gust=.8,rate=2.)
    for a in(1.6,4.3,7.1,9.0,11.4,12.9,15.2):boom(o+a,rg.uniform(.16,.34),2.4,rg.uniform(50,90))
    bubbles(o,20,16,.28,(70,240));crackle(o,20,24,[(0,.6),(14,.8),(20,.2)],.28)
    # the sky begins to fall
    strs(o+16,5.6,'Bb1 F2 D3 F3 C4',.36,atk=1.6);strs(o+21.2,3.6,'F2 C3 A3 C4 F4',.46);strs(o+24.4,3.8,'G1 D2 Bb2 D3 G3 Bb3 D4',.54);strs(o+27.8,4.0,'A1 E2 A2 C#3 E3 G3 E4',.62,env=UP)
    for k in range(26):pl('pno',o+18.6+k*.21*(1-.004*k),.8,['A5','D6','F5','C6','A5','E6'][k%6],.12+.008*k,rel=2)
    arp('harp',o+21.4,o+31.4,.177,'F3 A3 C4 F4 A4 C5 F5 C5 A4 F4 C4 A3',.26);ost('cspic',o+21.4,o+31.4,.177*2,'F2 C3 F3 C3',.42,[(0,.5),(1,1)]);choir(o+22,9.4,'A4 D5',.34,env=UP)
    drops(o+18.8,24,150,[(0,.02),(1.5,.25),(4,1),(13,.8),(17,.2),(24,0)],.10);bed(o+19.4,22,900,9000,[(0,0),(3,.8),(5,1.2),(11.6,1.1),(15,.35),(22,0)],.36,gust=.3,rate=.8);bed(o+19.4,20,120,700,[(0,0),(4,1),(11.6,1),(20,0)],.20)
    for a,g,f in((21.6,.4,.7),(24.6,1.1,.05),(27.3,.9,.2),(29.8,1.2,.0),(33.5,.3,.85)):thunder(o+a+.15,g,f)
    sus(o+31.6-2.2,.35,'Median');timp(o+31.6,'D2',.8);bd(o+31.6,.7)
    strs(o+31.6,3.8,'D2 A2 D3 F#3 A3 D4 F#4 A4',.80,env=DN,atk=.3);strs(o+35.0,3.4,'G2 D3 B3 D4 G4',.55);strs(o+38.0,4.0,'D2 A2 F#3 A3 E4',.40,env=DN);mel('horn',o+31.7,.70,'D4:3 A4:3 G4:1 F#4:1 E4:4',.68);choir(o+31.6,9.6,'D4 F#4 A4',.42,env=DN)
    waves(o+30.5,12.5,[(0,0),(2.5,1),(12.5,.8)],.75,4.6);bed(o+30,12.5,40,180,[(0,0),(3,1),(12.5,.6)],.3)
def under(o,d,g=.5,dark=0):
    bed(o,d,None,190-90*dark,[(0,0),(1.2,1),(d-1.3,1),(d,0)],.55*g,gust=.45);bed(o,d,200,620,[(0,0),(1.2,1),(d-1.3,1),(d,0)],.16*g,gust=.6);bubbles(o,d,3.5,.18*g)
def life(o):
    under(o,36,.8,1);drone(o,36,'G1',[(0,0),(4,1),(20,.7),(30,.0)],.4);bed(o,21,60,300,[(0,0),(2,1),(19,.8),(21,0)],.35,gust=.5,rate=1.8)
    arp('pno',o+2,o+20.6,.62,'G3 D4 A4 Bb4 F4 D5 - Bb4 A4 D4',.22,rel=3.4,skip=.06);arp('harp',o+7,o+21,.31,'- D5 - G5 - A5 - - Bb5 - F5 -',.12,env=[(0,.3),(1,1)])
    strs(o+4,7,'G2 D3 A3',.24,atk=2.4);strs(o+11,5.4,'Eb2 Bb2 G3 D4',.28,atk=2);strs(o+16,5.2,'F2 C3 A3 C4',.32);choir(o+9,12,'G4 D5',.20,atk=3)
    strs(o+21,3.9,'Bb1 F2 D3 F3 C4 F4',.46);strs(o+24.6,3.8,'F2 C3 A3 C4 E4',.44);strs(o+28.0,3.6,'C2 G2 E3 G3 D4 G4',.48);strs(o+31.2,4.8,'D2 A2 D3 F3 A3 D4',.44,env=DN)
    arp('pno',o+21,o+33.5,.31,'Bb3 F4 D5 C5 F4 D4 A3 E4 C5 E5 A4 C4',.24,rel=2.6);mel('fl',o+21.6,.62,'D5:3 A5:3 G5:1 F5:1 E5:4 - :0'.replace('- :0','').strip()+' D5:2 E5:1 F5:1 A5:4',.42);choir(o+21,13,'F4 A4 D5',.28)
def oxygen(o):
    waves(o,8.4,[(0,0),(1,.6),(7.6,.6),(8.4,0)],.35,4.5);under(o+8,10,.55);waves(o+17.4,17,[(0,0),(1,.6),(15,.7),(17,.2)],.42,5)
    strs(o+.4,8,'G2 D3 A3 D4',.24,atk=2.5);pl('pno',o+1.0,4,'D5',.28,rel=3);pl('pno',o+4.6,4,'B4',.24,rel=3);bubbles(o+8.2,9.6,16,.22,(700,2400))
    st=.268;arp('harp',o+8.4,o+33,st,'G3 D4 G4 B4 D5 B4 G4 D4 F#3 D4 A4 D5 F#5 D5 A4 D4',.26,env=[(0,.5),(.7,1.1),(1,.7)],dur=.6)
    ost('vspic',o+12.7,o+30.6,st,'D5 - B4 D5 - G4 B4 - D5 - A4 D5 - F#4 A4 -',.30,[(0,.1),(.8,1),(1,1)]);ost('cspic',o+17,o+30.6,st*2,'G2 D3 G3 D3 D2 A2 D3 A2',.42,[(0,.3),(.8,1),(1,1)])
    for a,d,c,v in((8.4,4.7,'G2 D3 B3 D4',.26),(12.7,4.9,'E2 B2 G3 D4',.30),(17.2,4.5,'C2 G2 E3 B3 D4',.40),(21.5,4.5,'G2 D3 B3 D4 G4',.50),(25.8,4.4,'A1 E2 C3 G3 C4 E4 A4',.60),(30.0,4.2,'D2 A2 D3 G3 A3 D4 A4',.52)):strs(o+a,d,c,v)
    mel('horn',o+17.3,st*2,'G4:3 D5:3 C5:1 B4:1 A4:4 - :0'.replace(' - :0','')+' G4:3 E5:3 D5:1 C5:1 B4:3',.56);mel('vlns',o+25.8,st*2,'E5:2 G5:2 A5:3 G5:1 D5:7',.55);choir(o+21.5,12.4,'G4 D5',.34);timp(o+21.5,'G2',.35);sus(o+25.8-1.8,.2,'Short');timp(o+25.8,'A2',.5)
def snowball(o):
    bed(o,23.6,250,1700,[(0,0),(1.5,.55),(13,.6),(14.2,1.5),(23,1.4),(23.6,0)],.42,o=1,gust=.75,rate=.6);bed(o+13,10.6,1800,8000,[(0,0),(1.2,1),(10,1),(10.6,0)],.12,gust=.8,rate=.7)
    pl('vtrem',o+.3,12.5,'E6',.20,atk=3,rel=2);pl('vtrem',o+2,11,'B5',.18,atk=3,rel=2);strs(o+2,6,'A1 E2 C3 E3',.26,atk=2.5);strs(o+7.6,6.2,'F1 C2 A2 E3',.28,atk=2);strs(o+13.4,5.4,'D2 A2 F3 C4',.34);strs(o+18.4,5.6,'E2 B2 E3 G3 B3',.32)
    for a,n in((1.2,'E5'),(3.2,'B5'),(6.0,'C6'),(8.6,'A5'),(11.4,'E5'),(14.8,'F5'),(18.6,'B5'),(21.4,'E6')):pl('pno',o+a,3,n,.26,rel=4)
    choir(o+5,17.6,'E4 B4',.24,atk=4);mel('vln',o+14.0,.9,'A4:2 E5:3 D5:1 C5:1 B4:3',.34)
    for a in(4.4,9.8,16.1,20.4):
        boom(o+a,.35,2.6,110);x=nz(1.2,700,6000)*np.exp(-tarr(1.2)*12)[:,None];put(o+a,x,.9);voice(o+a+.1,1.8,[(0,320),(1,90)],[(300,1.6,1),(900,2,.5)],.10,.1,.2,[(0,1),(.3,.5),(1,0)])
    under(o+23.3,9,.9,1);strs(o+23.6,8.8,'G2 D3 A3 D4',.36,env=UP,atk=2);arp('harp',o+24,o+32,.29,'D4 A4 D5 E5 A5 E5 D5 A4',.18,env=[(0,.3),(1,1.2)]);choir(o+24,8.2,'D5 A5',.24,env=UP,atk=2);sus(o+32-2.0,.22,'Median')
def cambrian(o):
    under(o,44,.7);st=.2145
    g=[(0,.5),(.25,1),(1,1)]
    arp('harp',o+.2,o+18.4,st,'D4 F#4 A4 D5 A4 F#4 E4 G4 B4 E5 B4 G4',.28,env=g,dur=.5);ost('cspic',o+2.8,o+18.4,st*3,'D2 A2 D3 A2 E2 B2 E3 B2',.46,g);ost('vspic',o+5.4,o+18.4,st,'A4 - D5 F#5 - D5 B4 - E5 G5 - E5',.28,g,3)
    for k,c in enumerate(('D2 A2 F#3 A3 D4','E2 B2 G3 B3 E4','D2 A2 F#3 A3 D4','E2 B2 G3 D4 E4','G2 D3 B3 D4 G4','A2 E3 C#4 E4 A4','G2 D3 B3 D4 B4')):strs(o+.2+k*2.574,2.8,c,.34+.02*k,atk=.4)
    mel('fl',o+5.4,st,'A5:3 F#5:2 D5:1 E5:3 G5:2 B5:1 A5:6 F#5:3 A5:3 B5:3 G5:2 E5:1 F#5:3 E5:2 D5:1 E5:9',.44,leg=.98);mel('ob',o+15.7,st,'D5:3 B4:2 D5:1 G5:3 F#5:2 E5:1',.40)
    timp(o+.2,'D2',.5);crash(o+.2,.22)
    # the hunter
    drone(o+18,17,'D1',[(0,0),(3,1),(14,1),(17,0)],.7);strs(o+18.6,6.4,'D2 Ab2 D3 F3',.44,trem=True);strs(o+25,5,'Bb1 F2 Db3 F3 Bb3',.58);strs(o+29.8,4.8,'A1 E2 Bb2 E3 A3 C#4',.62,trem=True,env=UP)
    brass(o+25,4.4,'Bb1 F2 Db3',.62,env=DN,atk=.12);brass(o+29.8,4.4,'A1 E2 Bb2',.55);ost('cspic',o+21,o+34.4,st*2,'D2 - F2 D2 - Ab2 G2 -',.52,[(0,.3),(.3,.9),(1,1.1)]);bd(o+25,.7);timp(o+25,'D2',.6);timp(o+29.8,'A2',.6);bd(o+29.8,.6);bed(o+25,8,30,160,[(0,0),(1.5,1),(6,.8),(8,0)],.6,gust=.6,rate=1)
    for k,c in enumerate(('G2 D3 B3 D4 G4','A2 E3 C#4 E4 A4','B2 F#3 D4 F#4 B4','G2 D3 B3 G4 D5')):strs(o+34.6+k*2.4,2.8,c,.52-.05*(k==3),atk=.3,env=DN if k==3 else SW)
    mel('horn',o+34.6,.6,'D4:3 A4:3 G4:1 F#4:1 E4:3 D4:5',.55);arp('harp',o+34.6,o+43.4,st,'G3 B3 D4 G4 B4 D5 A3 C#4 E4 A4 C#5 E5',.26);choir(o+34.6,9,'D4 A4',.26)
def devonian(o):
    under(o,23.4,1.,1);drone(o,23,'E1',[(0,0),(3,1),(13,1),(23,0)],.8)
    strs(o+.4,8.8,'E2 B2 F3',.38,trem=True,atk=2);pl('ctrem',o+4,9.6,'E3',.32,env=UP);
    for a,v in((1.4,.3),(4.2,.36),(6.6,.42),(8.6,.5),(10.2,.55),(11.4,.6),(12.3,.65),(13.0,.7)):
        bd(o+a,v);pl('cb',o+a,1.4,'E2',v,atk=.05,rel=.9,env=DN);pl('tuba',o+a+.02,1.1,'E2',v*.8,atk=.05,rel=.8,env=DN)
    ost('cspic',o+5.0,o+13.7,.232,'E2 E2 F2 E2 Bb2 A2 F2',.55,[(0,.25),(1,1.15)],7);strs(o+9.2,4.4,'E2 Bb2 F3 Bb3 E4 B4',.60,trem=True,env=UP,rel=.12);brass(o+9.4,4.2,'E2 Bb2 F3',.62,env=UP,rel=.12);riser(o+10,o+13.7,.35,120,2500)
    boom(o+13.85,1.1,5,95);bd(o+13.85,1);x=nz(.5,900,6500)*np.exp(-tarr(.5)*26)[:,None];put(o+13.85,x,3.2);put(o+13.98,x,1.6);brass(o+13.85,2.2,'E1 E2 F2 Bb2',.9,env=DN,atk=.01);bubbles(o+13.9,4,60,.5)
    strs(o+15.6,7.8,'E2 B2 G3 B3',.32,env=DN);mel('vcs',o+16.2,.8,'B3:3 G3:1 F#3:3',.36)
    # the shallows
    waves(o+22.8,23.2,[(0,0),(1.4,.55),(21,.7),(23.2,.2)],.34,5.2);insects(o+30,16,[(0,0),(3,.6),(14,.7),(16,0)],.05,3900,9)
    strs(o+23.2,4.6,'G2 D3 B3 D4',.34,atk=1.2);strs(o+27.6,3.8,'E2 B2 G3 D4',.36);strs(o+31.0,3.6,'C2 G2 E3 G3 D4',.42);strs(o+34.2,4.2,'G1 D2 G2 B2 D3 G3 B3 D4',.58,atk=.6);strs(o+38,3.4,'D2 A2 D3 F#3 A3 D4 A4',.62);strs(o+41,5,'C2 G2 E3 G3 C4 E4 G4 D5',.72,env=DN,atk=.4)
    mel('ob',o+23.8,.62,'G4:3 D5:3 C5:1 B4:1 A4:4 - :0'.replace(' - :0',''),.42);arp('harp',o+24,o+45,.31,'G3 D4 B4 D5 B4 G4 E3 B3 G4 D5 G4 B3',.22,env=[(0,.6),(.8,1.2),(1,.6)]);mel('horn',o+34.3,.60,'G4:3 D5:3 C5:1 B4:1 A4:3 D5:5',.62);mel('vlns',o+38,.6,'F#5:3 A5:2 G5:7',.5);choir(o+34.2,11.6,'G4 D5',.38);timp(o+34.2,'G2',.5);timp(o+41,'C3',.6);sus(o+41-1.8,.22,'Short')
def carboniferous(o):
    insects(o,22.4,[(0,0),(1,1),(20,1),(22.4,0)],.16,4700,16,-.3);insects(o,22.4,[(0,0),(2,.8),(20,.8),(22.4,0)],.10,3300,7,.4);drops(o,22,6,[(0,1),(22,.6)],.12,(500,1500));bed(o,22.4,200,900,[(0,0),(2,.6),(20,.6),(22.4,0)],.10,gust=.8)
    for k,c in enumerate(('C2 G2 E3 B3 F#4','D2 A2 F#3 E4','C2 G2 E3 B3 D4','D2 A2 F#3 C#4 E4','E2 B2 G3 D4 F#4','C2 G2 E3 B3 G4')):strs(o+.3+k*3.55,4.0,c,.36,atk=1.2)
    arp('harp',o+.4,o+21.4,.222,'C3 G3 B3 E4 F#4 B4 E5 B4 F#4 E4 B3 G3 D3 A3 E4 F#4 A4 C#5 E5 C#5 A4 F#4 E4 A3',.22);mel('fl',o+2.6,.74,'E5:2 F#5:1 B5:4 A5:1 F#5:1 E5:3 D5:1 E5:3',.36);mel('ob',o+14.4,.74,'B4:2 D5:1 F#5:3 E5:1 D5:3',.36);choir(o+8,13,'B4 E5',.22,atk=3)
    # Meganeura's wings
    d=5.6;tt=tarr(d);e=np.exp(-((tt-2.7)/.75)**2);dop=30*(1+.05*np.tanh((2.7-tt)/.5));ph=2*np.pi*np.cumsum(dop)/SR;x=sum(np.sin(h*ph+h)*1/h**.55 for h in range(1,26))*e*(.8+.2*np.sin(2*np.pi*7*tt));put(o+12.2,(x*.06).astype(np.float32),.55);
    # coal
    drone(o+21,12,'C1',[(0,0),(2,1),(10,1),(12,.4)],.8);strs(o+21.4,6,'C2 G2 Eb3 G3',.42);strs(o+27,6.2,'Ab1 Eb2 C3 Eb3 Bb3',.44);brass(o+21.6,4,'C2 G2',.34);crackle(o+21,12,60,[(0,.2),(3,1),(12,1)],.22);bed(o+21,12,None,200,[(0,0),(3,1),(12,1)],.5,gust=.4)
    for a in(22.6,25.0,27.4,29.8,31.6):pl('pno',o+a,3,'C2',.34,rel=3);smp(P+'Anvil_Hit1_v2_Sum.wav',o+a,.05,.55)
def dying(o):
    bed(o,20,None,180,[(0,.4),(1.5,1.5),(9.6,1.3),(17,1),(20,0)],1.0,gust=.6,rate=2.4);bed(o,20,250,2600,[(0,.2),(1.5,1),(9.6,.9),(17,.6),(20,0)],.30,gust=.6,rate=3)
    boom(o+1.2,1.0,6,70);bd(o+1.2,.9);gong(o+1.2,.45)
    for a in np.arange(3,18,1.25):boom(o+a+rg.uniform(-.3,.3),rg.uniform(.15,.4),2.6,rg.uniform(50,90))
    brass(o+1.2,4.2,'C1 C2 G2 Db3',.72,env=DN,atk=.05);brass(o+5.2,4.2,'B1 F#2 D3',.62);brass(o+9.4,4.4,'Bb1 F2 Db3',.60);brass(o+13.6,4.4,'A1 E2 C3',.52,env=DN);strs(o+1.2,8,'C2 G2 Db3 G3',.55,trem=True);strs(o+9.4,8.6,'Bb1 F2 Db3 F3',.48,trem=True,env=DN);choir(o+5,13,'Db4 F4',.36);crackle(o,19,50,[(0,.5),(2,1),(19,.3)],.22)
    bed(o+18.6,14.4,200,900,[(0,0),(2,1),(12,.8),(14.4,.3)],.22,gust=.9,rate=.5)
    strs(o+19.2,7,'A1 E2 C3',.24,atk=2.4);strs(o+26,7,'D2 A2 F3',.22,env=DN);mel('vcs',o+19.6,.86,'A3:3 E4:3 D4:1 C4:1 B3:4 A3:2 G#3:2',.46,atk=.16)
    for a in(25.4,26.0,28.6,29.2,31.6):step_(o+a,.26*(1-(a-25)/12),38)
def jurassic(o):
    st=.236;bed(o,13.4,300,1200,[(0,0),(2,.3),(12,.3),(13.4,0)],.10,gust=.6)
    ost('vspic',o+1.4,o+13.0,st,'D4 F4 A4 D5 A4 F4 C4 F4 A4 C5 A4 F4',.30,[(0,.2),(1,1.2)],6);ost('cspic',o+4.2,o+13.0,st*2,'D2 A2 D3 F2 C3 F3',.45,[(0,.3),(1,1.2)],3);strs(o+.6,4.6,'D2 A2 D3 A3',.30,atk=2);strs(o+4.8,4.2,'Bb1 F2 D3 F3 Bb3',.42);strs(o+8.8,4.6,'C2 G2 C3 E3 G3 C4 E4',.56,env=UP);mel('horn',o+5.0,.62,'D4:2 F4:1 G4:3 A4:1 C5:5',.45);sus(o+13.4-2.4,.45,'Median');riser(o+9,o+13.35,.25)
    # the valley: the theme in full
    timp(o+13.4,'D2',1);bd(o+13.4,.95);crash(o+13.4,.55);b=.80
    H=(('F2 C3 F3 A3 C4 F4 A4 C5',3),('C2 G2 E3 G3 C4 E4 G4',2.5),('D2 A2 D3 F3 A3 D4 A4',2.5),('Bb1 F2 D3 F3 Bb3 D4 F4 D5',3),('F2 C3 A3 C4 F4 A4',2.5),('G1 D2 G2 Bb2 D3 G3 Bb3 D4',2.5),('C2 G2 C3 E3 G3 C4 G4',4))
    a=13.4
    for c,n in H:strs(o+a,n*b+.5,c,.82,env=FL,atk=.18,rel=1);brass(o+a,n*b+.2,' '.join(c.split()[:4]),.66,env=DN,atk=.08);timp(o+a,c.split()[0].replace('1','2'),.55);a+=n*b
    mel('horn',o+13.4,b,'F4:1.5 C5:1.5 Bb4:.5 A4:.5 G4:2 F4:1.5 A4:.5 D5:3 C5:1 A4:1.5 F4:.5 G4:3 E4:1 G4:2',.90);mel('vlns',o+13.4,b,'F5:1.5 C6:1.5 Bb5:.5 A5:.5 G5:2 F5:1.5 A5:.5 D6:3 C6:1 A5:1.5 F5:.5 G5:3 E5:1 G5:2',.72);choir(o+13.4,a-13.4,'F4 A4 C5',.50,env=FL)
    ost('cspic',o+13.4,o+a,b/3,'F2 C3 F3',.46,None,3)
    for q in np.arange(13.9,37,1.32):step_(o+q,.55 if q<27 else .85,46,rg.uniform(-.4,.4));step_(o+q+.62,.35 if q<27 else .6,42,rg.uniform(-.4,.4))
    for q,f in((18.2,58),(23.0,46),(31.5,52),(40.4,50)):voice(o+q,3.4,[(0,f),(.3,f*1.35),(1,f*.8)],[(150,1.3,1),(340,1.8,.6),(700,2.5,.15)],.50,.35,.16,None,11,rg.uniform(-.4,.4))
    a0=a
    strs(o+a0,5.2,'F2 C3 A3 C4 F4',.50);strs(o+a0+4.8,5.0,'Bb1 F2 D3 A3 D4 F4',.44);strs(o+a0+9.4,o*0+50.6-a0-9.4,'C2 G2 F3 G3 C4',.36,env=DN);mel('ob',o+a0+.8,.72,'C5:2 F5:1.5 E5:.5 D5:2 C5:1.5 A4:.5 Bb4:3',.42);arp('harp',o+a0,o+48,.30,'F3 C4 F4 A4 C5 A4 F4 C4 Bb2 F3 D4 F4 A4 F4 D4 F3',.22)
    insects(o+13,37,[(0,0),(3,.4),(24,.5),(30,1),(37,.6)],.10,4300,13,.2);bed(o+13,37,250,1500,[(0,0),(2,.5),(35,.5),(37,.2)],.11,gust=.7)
def cretaceous(o):
    insects(o,38,[(0,.3),(1,.8),(8,.5),(21,.5),(27,1),(37,.8),(38,0)],.12,4500,14,-.3);insects(o+25,13,[(0,0),(3,1),(12,1),(13,0)],.08,2900,5,.5);bed(o,27,180,900,[(0,.2),(2,.6),(27,.4)],.14,gust=.8)
    drone(o,27,'C1',[(0,0),(3,1),(20,1),(27,0)],.8);strs(o+.4,7.4,'C2 G2 Db3',.32,trem=True,atk=2);strs(o+7.6,6,'C2 Gb2 C3 Eb3',.42,trem=True);strs(o+13.4,8,'B1 F#2 C3 F3',.44,trem=True,env=SW)
    for q,g in((2.2,.4),(4.0,.5),(5.8,.62),(7.6,.8),(9.4,.95),(11.2,1.05),(13.4,.9)):step_(o+q,g*1.2,44);bd(o+q,g*.45);smp(P+'bassdrum_rub1_v1.wav',o+q+.1,.05*g)
    brass(o+7.6,3.2,'C2 Gb2',.42);brass(o+11.4,3.6,'C2 G2 Db3',.62,env=DN)
    # breathing, and a closed-mouth rumble you feel more than hear
    for q in(5.0,9.6,14.2,17.6,20.4,23.6):
        d=1.9;tt=tarr(d);x=nz(d,140,1400)*(np.sin(np.pi*np.clip(tt/d,0,1))**1.6)[:,None];put(o+q,x.astype(np.float32),.34);voice(o+q+.1,1.8,[(0,30),(1,24)],[(90,1.2,1),(240,1.6,.5)],.42,.6,.25,None,9)
    voice(o+16.0,2.6,[(0,34),(.4,42),(1,27)],[(110,1.2,1),(300,1.5,.7),(800,2,.2)],.85,.7,.3,None,13)
    pl('vtrem',o+20.8,6,'C6',.2,env=UP,atk=2);pl('vtrem',o+20.8,6,'B5',.18,env=UP,atk=2)
    # the star
    strs(o+26.6,6,'F1 C2 Ab2 C3 Eb3',.30,atk=2);strs(o+32,6.2,'Db2 Ab2 F3 C4',.34,env=UP);choir(o+27,11,'C5 G5',.22,env=UP,atk=3)
    for a,n in((26.9,'C5'),(28.5,'G5'),(30.1,'F5'),(31.0,'Eb5'),(32.0,'D5'),(34.6,'C5'),(36.2,'G5')):pl('pno',o+a,3,n,.32,rel=4)
    pl('vln',o+27.5,10.4,'C6',.22,env=UP,atk=3)
def impact(o):
    drone(o,12.8,'C1',[(0,0),(4,1),(12,1.4),(12.8,0)],.9);pl('vtrem',o,12.6,'C6',.24,env=UP,rel=.1);pl('vtrem',o+3,9.6,'Db6',.24,env=UP,rel=.1);pl('vtrem',o+6,6.6,'G5',.3,env=UP,rel=.1);strs(o+2,10.6,'C2 G2 Db3 G3 Db4',.50,trem=True,env=UP,rel=.1);choir(o+4,8.6,'C4 Db4 G4 C5',.5,env=UP,rel=.1)
    k=0;a=.4;s=.62
    while a<12.4:pl('cspic',o+a,.2,'C3',.25+.045*a,atk=.001,rel=.3);smp(P+'Claves1_Hit_v1_rr1_Sum.wav',o+a,.05+.006*a,.6);a+=s;s=max(.155,s*.965)
    riser(o+5,o+12.72,.9,150,6000);brass(o+8.2,4.4,'C2 G2 Db3 Gb3',.8,env=UP,rel=.06);sub(o+2,10.7,28,60,[(0,0),(10.5,1),(10.7,0)],.8)
    # impact: a breath of silence, then everything
    boom(o+13,2.3,10,95);boom(o+13.35,1.6,9,60);boom(o+14.3,1.0,7,50);gong(o+13,1.);bd(o+13,1);timp(o+13,'C2',1);crash(o+13,.9);brass(o+13,6,'C1 C2 G2 C3 Eb3 G3',1.,env=DN,atk=.01,rel=2);strs(o+13,6,'C2 G2 Eb3 C4 G4 C5',.9,env=DN,atk=.03)
    bed(o+13,10.6,None,240,[(0,2),(2,1.4),(7,.8),(10.6,0)],1.2,gust=.5,rate=2.5);bed(o+13,10,400,5000,[(0,1.6),(1.6,.6),(10,0)],.45)
    choir(o+16,7.6,'C4 Eb4 G4 C5',.62,env=SW,atk=1);strs(o+16.4,3.6,'Ab1 Eb2 C3 Eb3 Ab3 C4',.60);strs(o+19.8,3.8,'F1 C2 Ab2 C3 F3 Ab3 C4',.55)
    drone(o+22.8,9,'C1',[(0,0),(2,1),(7,1.6),(8.4,0)],1.0);strs(o+23,7.8,'C2 G2 Db3 Gb3',.52,trem=True,env=UP,rel=.2);bed(o+22.8,9,None,130,[(0,0),(3,1),(7,1.8),(8.6,2),(9,0)],1.1,gust=.4,rate=2);insects(o+22.8,4,[(0,.8),(3,.5),(4,0)],.08)
    F=[(170,1.2,1.),(420,1.4,.9),(900,1.7,.5),(1900,2,.2)];voice(o+26.4,3.5,[(0,48),(.18,86),(.6,74),(1,40)],F,1.5,.75,.55,[(0,0),(.1,1),(.65,.95),(1,0)],24);voice(o+26.45,3.4,[(0,97),(.2,150),(.6,130),(1,70)],F,.55,.6,.5,[(0,0),(.14,1),(.6,.8),(1,0)],31)
    riser(o+27.6,o+30.5,.9,60,3000);boom(o+30.45,2.2,4.5,80);x=nz(2.4,60,7000,1)*np.exp(-tarr(2.4)*1.6)[:,None];put(o+30.45,x.astype(np.float32),2.4);crash(o+30.45,.7)
    # ash winter
    bed(o+32,12,220,1100,[(0,0),(2.2,1),(12,1)],.36,o=1,gust=.85,rate=.45);tt=tarr(6);put(o+32,(np.sin(2*np.pi*6100*tt)*np.exp(-tt*.9)*.02).astype(np.float32),.8)
    strs(o+34,9.8,'C2 G2',.18,atk=3);mel('vln',o+34.6,.95,'C5:2 G5:3 F5:1 Eb5:1 D5:3',.32,atk=.2)
def mammals(o):
    bed(o,22,200,900,[(0,.6),(4,.5),(12,.3),(22,0)],.18,gust=.8);drops(o,21,5,[(0,1),(21,.6)],.14,(500,1400))
    for a,n,v in((1.0,'C5',.3),(2.3,'G5',.28),(5.2,'F5',.28),(6.0,'Eb5',.26),(6.8,'D5',.3),(9.4,'Eb5',.28),(10.4,'F5',.3)):pl('pno',o+a,3,n,v,rel=3.4)
    strs(o+3,6,'C2 G2 Eb3',.22,atk=2.5);strs(o+8.6,3.4,'Ab1 Eb2 C3 G3',.26);strs(o+11.6,4.2,'Bb1 F2 D3 F3 C4',.34,atk=1);strs(o+15.4,3.6,'Eb2 Bb2 G3 Bb3 D4',.38);strs(o+18.6,3.4,'F2 C3 F3 A3 C4 F4',.46,env=UP)
    arp('harp',o+11.6,o+21.6,.30,'Bb2 F3 D4 F4 C5 F4 D4 F3',.24);mel('ob',o+12.4,.66,'Bb4:3 F5:3 Eb5:1 D5:1 C5:4 D5:2',.38)
    for q in(2.6,3.1,6.6,8.8,13.0,15.4,18.2):
        for k in range(rg.integers(3,7)):
            tt=tarr(.03);put(o+q+k*.065,(np.sin(2*np.pi*(5200+rg.uniform(-400,900))*tt)*np.sin(np.pi*tt/.03)).astype(np.float32),.022,pan=.1,bus='xw')
        put(o+q+.8,nz(.12,1800,7000)*np.hanning(int(.12*SR))[:,None].astype(np.float32),.10)
    # whale, horses, ice
    under(o+21.2,6,1.1);sus(o+21.6-1.8,.22,'Short');timp(o+21.6,'Bb2',.6);strs(o+21.6,5.4,'Bb1 F2 D3 F3 Bb3 D4 F4 Bb4',.70,env=SW,atk=.5);choir(o+21.6,5.2,'F4 Bb4 D5',.44)
    for q,f in((22.1,[(0,190),(.35,330),(.6,300),(1,150)]),(24.4,[(0,260),(.5,210),(1,420)])):
        d=2.2;tt=tarr(d);fr=cur(tt/d,f);ph=2*np.pi*np.cumsum(fr)/SR;x=(np.sin(ph)+.35*np.sin(2*ph)+.12*np.sin(3*ph))*np.sin(np.pi*tt/d)**.7;put(o+q,x.astype(np.float32),.09,bus='f')
    st=.155;ost('cspic',o+26.8,o+31.2,st,'Bb2 F3 Bb2 Bb2 F3 D3',.66,None,3);ost('vspic',o+26.8,o+31.2,st,'F4 Bb4 D5 F4 A4 D5',.46,None,3);strs(o+26.8,2.4,'G2 D3 Bb3 D4 G4',.62,atk=.15);strs(o+29,2.7,'F2 C3 A3 C4 F4 A4',.68,atk=.2,env=UP);mel('horn',o+26.8,.31,'D4:2 G4:4 A4:2 Bb4:2 C5:5',.72);timp(o+26.8,'G2',.5)
    for q in np.arange(26.7,31.4,.46):
        for k,j in((0,.5),(.11,.7),(.19,.7),(.30,.9)):step_(o+q+k+rg.uniform(-.01,.01),.30*j,95,rg.uniform(-.5,.5));step_(o+q+k+.16+rg.uniform(-.03,.03),.18*j,85,rg.uniform(-.6,.6))
    bed(o+31,17,250,1500,[(0,0),(1.6,1),(16,1),(17,.3)],.40,o=1,gust=.8,rate=.5);drone(o+31,17,'G1',[(0,0),(3,1),(14,1),(17,0)],.6)
    for k,(a,d,c) in enumerate(((31.4,4.6,'G1 D2 Bb2 D3 G3'),(35.8,4.4,'Eb2 Bb2 G3 Bb3 D4'),(40.0,4.2,'C2 G2 Eb3 G3 C4 Eb4'),(44.0,4.4,'D2 A2 D3 G3 A3'))):strs(o+a,d,c,.44,atk=.9);brass(o+a,d-.6,' '.join(c.split()[:3]),.42)
    mel('horn',o+31.8,.80,'G3:3 D4:3 C4:1 Bb3:1 A3:3 Bb3:1 C4:3 G4:3',.62);choir(o+35.8,12,'G4 D5',.30)
    for q,g in((32.4,.5),(33.7,.6),(35.0,.7),(36.3,.7),(37.6,.8),(38.9,.8),(40.2,.9),(41.5,.8),(42.8,.7),(44.1,.6),(45.4,.5)):step_(o+q,g,42,rg.uniform(-.3,.3))
    voice(o+38.2,2.0,[(0,210),(.2,430),(.7,390),(1,240)],[(700,1.3,1),(1500,1.6,.8),(2600,2,.4)],.24,.35,.25,[(0,0),(.1,1),(.7,.8),(1,0)],38,-.3);voice(o+42.0,3.0,[(0,40),(1,32)],[(120,1.3,1),(300,1.6,.5)],.6,.5,.2,None,12,.3)
def humans(o):
    insects(o,10,[(0,0),(1.4,1),(9,.8),(10,0)],.10,4100,11,.3);bed(o,10,250,2200,[(0,0),(1,.6),(9,.5),(10,0)],.14,gust=.8)
    strs(o+.4,4.8,'D2 A2 F3 A3',.36,atk=1.4);strs(o+5,4.8,'Bb1 F2 D3 F3 A3',.38);mel('vln',o+1.6,.74,'D4:3 A4:3 G4:1 F4:1 E4:3',.44)
    for a in np.arange(1.2,9.4,.74):smp(P+'Tumba-HitN_v1_rr1_Sum.wav',o+a,.10,.8)
    bed(o+9.4,11,200,1000,[(0,0),(1.4,1),(9.4,.9),(11,0)],.20,gust=.8);strs(o+9.8,5.2,'G2 D3 Bb3',.26);strs(o+14.8,5.6,'A2 E3 C#4 E4',.28);bed(o+9.6,11,None,90,[(0,0),(2,1),(11,0)],.4,gust=.5,rate=.8)
    for a,n,v in((10.0,'D4',.30),(11.4,'A4',.34),(13.0,'G4',.3),(13.6,'F4',.28),(14.2,'E4',.32),(16.2,'D4',.28),(17.4,'E4',.3),(18.6,'C#4',.32)):pl('pno',o+a,3,n,v,rel=3.2)
    # hearth
    crackle(o+20.2,13,110,[(0,0),(1,1),(12,1),(13,0)],.34);bed(o+20.2,13,120,900,[(0,0),(1,1),(12,1),(13,0)],.20,gust=.5,rate=5);insects(o+20.2,13,[(0,0),(2,1),(11,1),(13,0)],.09,3500,6,-.5)
    q=20.6;b=.47
    while q<32.4:
        for k,(f,g) in enumerate((('Tumba-HitN_v2_rr1_Sum.wav',.20),(None,0),('Conga-Tap1_v1_rr1_Sum.wav',.08),('Tumba-HitN_v1_rr2_Sum.wav',.13),(None,0),('Conga-HitN_v1_rr1_Sum.wav',.10))):
            if f:smp(P+f,o+q+k*b/1.5,g*min(1,(33.4-q)/3),.82)
        q+=b*4
    strs(o+20.6,6,'D2 A2 D3 F3',.28,atk=1.6);strs(o+26.4,6.6,'G1 D2 Bb2 D3 A3',.32);mel('fl',o+21.8,.47,'D5:1.5 F5:.5 G5:2 A5:4 G5:1 F5:1 D5:3 C5:1 D5:5',.36,atk=.05)
    # the cave
    bed(o+32.8,19,None,140,[(0,0),(1.5,1),(17,1),(19,0)],.35);drops(o+33,18,.9,[(0,1),(18,1)],.35,(700,1300),'f');crackle(o+33,18,14,[(0,1),(18,1)],.16)
    choir(o+33.4,11,'D4 A4',.24,atk=2.6);strs(o+33.6,10,'D2 A2',.20,atk=3)
    for q in(36.6,38.7,40.8):x=nz(1.5,1200,7000)*(np.interp(tarr(1.5),[0,.12,1.1,1.5],[0,1,.6,0]))[:,None];put(o+q,x.astype(np.float32),.42)
    pl('harp',o+45.0,4,'D3',.55,rel=4);pl('harp',o+45.05,4,'A3',.4,rel=4);pl('harp',o+45.12,4,'F#4',.42,rel=4);pl('harp',o+45.2,4,'D5',.42,rel=4);strs(o+44.8,7.4,'D2 A2 D3 F#3 A3 D4',.46,atk=1.2);choir(o+44.6,7.4,'F#4 A4 D5',.34)
def civilisation(o):
    b=.5;v=[(0,.25),(.5,.8),(1,1.2)]
    insects(o,9,[(0,0),(1,.6),(8,.5),(9,0)],.07,4400,14);bed(o,9.4,900,5000,[(0,0),(1,1),(8,1),(9.4,0)],.09,gust=.8,rate=.6);waves(o+8.6,11,[(0,0),(1.4,.6),(9.6,.6),(11,0)],.22,3.4)
    ost('vspic',o+1.2,o+30.2,b/2,'D5 A4 F#4 A4 E5 A4 F#4 A4',.36,v,4);ost('cspic',o+5.2,o+30.2,b/2,'D2 - D2 A2 - D3 A2 -',.50,v,4);arp('harp',o+1.2,o+19,b,'D4 A4 F#4 E5',.24)
    for a,d,c,g in((1.2,4.2,'D2 A2 F#3 A3',.30),(5.2,4.2,'B1 F#2 D3 F#3 A3',.36),(9.2,5.2,'G1 D2 B2 D3 G3 B3',.46),(14.2,5.2,'A1 E2 A2 C#3 E3 A3 E4',.54),(19.2,4.2,'B1 F#2 D3 F#3 B3 D4 F#4',.70),(23.2,4.2,'G1 D2 G2 B2 D3 G3 B3 D4 G4',.78),(27.2,3.7,'A1 E2 A2 D3 E3 A3 D4 E4 A4',.86)):strs(o+a,d,c,g,env=UP if a>27 else SW,atk=.35,rel=.5 if a>27 else 1)
    mel('horn',o+9.2,b,'D4:3 A4:3 G4:1 F#4:1 E4:4 C#4:2 E4:2 A4:4',.62);mel('vlns',o+19.2,b,'D5:3 A5:3 G5:1 F#5:1 D5:3 B5:3 A5:1 G5:1 A5:7',.70);mel('horn',o+19.2,b,'D4:3 A4:3 G4:1 F#4:1 D4:3 B4:3 A4:1 G4:1 A4:7',.82);brass(o+19.2,3.8,'B1 F#2 D3',.62);brass(o+23.2,3.8,'G2 D3',.68);brass(o+27.2,3.4,'A1 A2 E3',.80,env=UP,rel=.3);choir(o+19.2,11.4,'F#4 A4 D5',.52,env=UP,rel=.4)
    for k,a in enumerate(np.arange(9.2,30.4,1.)):timp(o+a,'D3' if k%2 else 'D2',.20+.022*k);(bd(o+a,.2+.03*k) if a>19 else 0)
    crash(o+19.2,.45);sus(o+30.6-2.6,.5,'Median');bed(o+18.6,12.4,80,600,[(0,0),(1,1),(11.6,1.4),(12.2,0)],.32,gust=.3,rate=1);bed(o+18.6,12.2,600,2500,[(0,0),(1,.7),(11.6,1),(12.2,0)],.08,gust=.5,rate=2);riser(o+26,o+30.7,.4)
    # silence; and then, home
    boom(o+31.0,.5,5,50);M_=o+34.2;b=.86
    k=0
    for s in 'D5:3 A5:3 G5:1 F#5:1 E5:4'.split():n,q=s.split(':');pl('pno',M_+k*b,float(q)*b,n,.36,rel=3);k+=float(q)
    for a,n in((34.2,'D3'),(36.8,'F#3'),(39.4,'G3'),(41.6,'A2')):pl('pno',o+a,2.4,n,.30,rel=3)
    strs(o+37.6,5,'D2 A2 F#3 A3 D4',.26,atk=3);strs(o+42.2,4.6,'G1 D2 B2 D3 A3 D4 G4',.44,atk=1.4);strs(o+46.4,4.6,'D2 A2 D3 F#3 A3 E4 A4',.50,atk=1);choir(o+42,9.4,'D4 A4 D5',.36);mel('vln',o+42.4,.80,'B5:2 A5:1 G5:1 F#5:5',.42)
def epilogue(o):
    b=.78
    strs(o,4.2,'G1 D2 B2 D3 G3 B3',.40,atk=1);strs(o+3.9,4.2,'D2 A2 F#3 A3 D4',.38);strs(o+7.8,4.0,'E2 B2 G3 B3 D4',.36);strs(o+11.6,4.6,'A1 E2 A2 C#3 E3 A3 D4',.44,env=UP);choir(o+1,15,'D4 F#4 A4',.26);arp('harp',o+.4,o+15.4,.39,'G3 D4 B4 D5 A4 D4 D3 A3 F#4 A4 D5 A4',.20)
    pl('pno',o+3,3,'D5',.26,rel=3);pl('pno',o+9.6,3,'B4',.26,rel=3);pl('pno',o+13.0,3,'A5',.3,rel=3);sus(o+15.8-2.4,.28,'Median')
    # the theme comes home
    a=15.8;timp(o+a,'D2',.7);bd(o+a,.6)
    for c,n,g in(('D2 A2 D3 F#3 A3 D4 F#4 A4',4,.74),('A1 E2 C#3 E3 A3 E4',4,.62),('G1 D2 B2 D3 G3 D4 G4',4,.70),('E2 B2 G3 B3 E4 B4',4,.62)):strs(o+a,n*b+.6,c,g,atk=.3,env=SW);a+=n*b
    mel('vlns',o+15.8,b,'D5:3 A5:3 G5:1 F#5:1 E5:3 D5:1 B5:4 A5:1 G5:3',.66);mel('horn',o+15.8,b,'D4:3 A4:3 G4:1 F#4:1 E4:3 D4:1 B4:4 A4:1 G4:3',.62);choir(o+15.8,12.6,'F#4 A4 D5',.44);arp('harp',o+15.8,o+36,b/2,'D3 A3 F#4 A4 D5 A4 E3 C#4 E4 A4 E4 C#4',.22)
    strs(o+a,3.2,'A1 E2 A2 D3 E3 A3',.46);strs(o+a+2.9,9.6,'D2 A2 D3 F#3 A3 D4 A4',.46,env=DN,atk=.8,rel=3);choir(o+a+2.9,9,'D4 A4 D5',.28,env=DN,rel=3)
    for q,n,v in((31.4,'F#5',.32),(33.0,'E5',.30),(34.4,'D5',.34),(37.4,'A5',.24),(39.4,'D6',.22)):pl('pno',o+q,4,n,v,rel=5)
    pl('pno',o+34.4,6,'D2',.34,rel=5);drone(o+30,16,'D1',[(0,0),(5,.8),(10,.6),(16,0)],.4)
FN={f.__name__:f for f in(dust,theia,rain,life,oxygen,snowball,cambrian,devonian,carboniferous,dying,jurassic,cretaceous,impact,mammals,humans,civilisation,epilogue)}
if __name__=='__main__':
    t0=time.time();only=sys.argv[1:] or list(FN)
    for k in only:
        rg.bit_generator.state=np.random.default_rng(list(FN).index(k)+11).bit_generator.state;FN[k](T[k]);print(k,round(time.time()-t0,1),flush=True)
    b=M.b;hall=ir(2.9);room=ir(1.6,.012,5)
    hp=butter(2,34,'high',fs=SR,output='sos')
    mus=b['f']*.80+rev(b['f'],hall)*.62;mus+=b['n']*.95+rev(b['n'],hall)*.40;mus+=b['d']*.9+rev(b['d'],hall)*.45
    fx=b['x']+b['xw']*.8+rev(b['xw'],hall)*.35;del b
    # keep the music under the narrator
    N=len(mus);V=np.zeros(N,np.float32);vo=np.zeros(N,np.float32)
    for c in CH:
        for i,(lt,_) in enumerate(c['lines']):
            x,sr=sf.read('/home/claude/out/vo/%s_%d.wav'%(c['id'],i),dtype='float32')
            if x.ndim>1:x=x.mean(1)
            q=np.arange(int(len(x)*SR/sr)-1)*sr/SR;x=np.interp(q,np.arange(len(x)),x).astype(np.float32);k=int((T[c['id']]+lt)*SR);x=x[:N-k];vo[k:k+len(x)]+=x;V[max(0,k-int(.25*SR)):k+len(x)+int(.25*SR)]=1
    V=uniform_filter1d(uniform_filter1d(V,int(.5*SR)),int(.4*SR));dk=(1-.40*V)[:,None]
    np.save('/tmp/mus.npy',mus);np.save('/tmp/fx.npy',fx);np.save('/tmp/dk.npy',dk.astype(np.float32));np.save('/tmp/vo.npy',vo);print('done',time.time()-t0)

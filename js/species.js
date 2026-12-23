import * as THREE from 'three';
import {skinMat,loadGeo,Rig,step,TAU,growFur} from './creature.js';
import {mat} from './engine.js';
import {clamp,lerp,smooth} from './engine.js';
const V=(x,y,z)=>new THREE.Vector3(x,y,z);
// eyes, teeth and claws are shared by most vertebrates: tags 15, 14, 13
const COMMON=(iris,opt={})=>`
 if(tag==15){vec3 q=normalize(vRN);vec3 ax=normalize(vec3(${(opt.ex??.25).toFixed(2)},0.02,sign(vOP.z)));float r=length(cross(q,ax));float f=dot(q,ax);vec2 pq=vec2(dot(q,normalize(cross(vec3(0,1,0),ax))),q.y);
   float pup=${opt.slit?'smoothstep(.0,.10,length(pq*vec2(4.2,1.05))-.42)':'smoothstep(.0,.08,length(pq)-.24)'};float ang=atan(pq.y,pq.x);float st=.65+.5*vnoise(vec3(ang*9.,r*5.,1.));c=mix(vec3(.004),${iris}*st*(1.-smoothstep(.35,.66,r)*.6),pup);c=mix(c,vec3(.02,.013,.01),smoothstep(.58,.68,r));if(f<0.)c=vec3(.01);gR=.03;gH=0.;ao=1.;}
 else if(tag==14){c=mix(vec3(.55,.46,.32),vec3(.32,.22,.12),vnoise(p*30.));gR=.28;gH=0.;}
 else if(tag==13){c=vec3(.035,.028,.022)*(.7+.6*vnoise(p*18.));gR=.4;gH=0.;}`;
const SAP=`float n=fbm3(p*8.);c=mix(vec3(.085,.043,.026),vec3(.145,.078,.048),n);gH=nzf(p,90.)*.5+nzf(p,260.)*.3;gR=.44;
 if(tag==10||tag==11){float w=fbm3(p*vec3(7.,3.,7.));c=mix(vec3(.10,.062,.036),vec3(.21,.14,.085),w);c=mix(c,vec3(.05,.032,.02),smoothstep(.55,.75,fbm3(p*3.+5.)));gR=.92;gH=nzf(p,40.)+nzf(p,130.)*.6;gK=2.2;}
 if(tag==15){vec3 q=normalize(vRN);float f=length(q.yz);c=q.x>.0&&f<.40?(f<.17?vec3(.004):vec3(.085,.035,.012)):vec3(.50,.45,.40);gR=.05;ao=1.;}`;
export const MAT={
 trex:e=>skinMat(e,{rough:.66,bump:.017,color:`
  float n1=fbm3(p*1.3),n2=fbm3(p*5.),fine=nzf(p,55.);
  vec3 back=mix(vec3(.070,.050,.032),vec3(.115,.082,.05),n2),side=mix(vec3(.19,.135,.085),vec3(.25,.185,.115),n2),belly=vec3(.36,.29,.205);
  float up=v;if(tag==0){up=clamp((p.y-mix(3.4,3.15,smoothstep(-2.,1.,p.x)))/mix(.35,.85,smoothstep(-4.,.5,p.x)),-1.,1.);if(p.x>2.6)up=clamp((p.y-(3.0+(p.x-2.6)*.93))/.5,-1.,1.);}else if(tag==2)up=clamp((p.y-4.5)/.3,-1.,1.);else if(tag==3)up=-.7;else up=.15-.2*smoothstep(1.6,.3,p.y);
  float band=smoothstep(.42,.62,vnoise(vec3(p.x*1.7+n1*1.4,p.y*.5,p.z*.3)))*smoothstep(-.35,.45,up);
  c=mix(belly,side,smoothstep(-.95,-.35,up+n1*.35-.17));c=mix(c,back,smoothstep(-.35,.45,up+n1*.6-.3));c=mix(c,back*.45,band*.75);
  if(tag==2||tag==3){c=mix(c,vec3(.105,.062,.040),.45);c=mix(c,vec3(.24,.075,.035),smoothstep(.35,.9,up)*smoothstep(.45,.7,n1+n2*.2)*.42);}
  if(tag>=4)c=mix(c,back*.75,smoothstep(1.3,.2,p.y)*.7);
  c*=.72+.56*fine;
  float sc=scales(p,tag==2||tag==3?62.:40.),sc2=scales(p+3.,130.);float big=nzf(p*vec3(1.,1.6,1.),9.);float wr=pow(1.-abs(nzf(p*vec3(1.,.55,1.)+n1*.4,13.)*2.-1.),5.);
  gH=sc*.30+sc2*.10+big*1.1-wr*.55+nzf(p,24.)*.45+fine*.10;c*=.74+.30*sc-.30*wr;gR=.56+.16*(1.-sc);
  // mouth lining
  float mu=0.;if(tag==2&&v<-.62&&p.x>4.5&&p.y<4.58)mu=smoothstep(-.62,-.8,v);if(tag==3&&v>.55&&p.x>4.5)mu=smoothstep(.55,.72,v);if(mu>0.){c=mix(c,mix(vec3(.30,.085,.07),vec3(.16,.035,.035),nzf(p,12.)),mu);gR=mix(gR,.26,mu);gH*=1.-mu*.8;}
  ${COMMON('vec3(.85,.42,.06)',{slit:true,ex:.45})}`}),

 brach:e=>skinMat(e,{rough:.78,bump:.032,color:`
  float n1=fbm3(p*.7),n2=fbm3(p*3.1);float up=clamp((p.y-(p.x<3.6?4.6:4.9+(p.x-3.6)*1.42))/(p.x<3.6?1.5:.6),-1.,1.);if(tag>=4)up=.1;
  vec3 back=mix(vec3(.085,.080,.072),vec3(.125,.115,.098),n2),side=mix(vec3(.17,.155,.13),vec3(.215,.195,.16),n2),belly=vec3(.30,.275,.225);
  c=mix(belly,side,smoothstep(-.9,-.25,up+n1*.4-.2));c=mix(c,back,smoothstep(-.2,.6,up+n1*.5-.25));c=mix(c,back*.6,smoothstep(.52,.66,vnoise(vec3(p.x*.9+n1*2.,p.y*.5,1.)))*smoothstep(-.4,.4,up)*.45);
  float dust=smoothstep(3.2,.2,p.y);c=mix(c,vec3(.20,.165,.12),dust*.45);
  bool hd=tag==2||tag==3;float sc=scales(p,hd?46.:16.);if(hd)gK=.28;float wr=pow(1.-abs(nzf(p*vec3(1.,.6,1.)+n1*.6,4.5)*2.-1.),4.);gH=sc*.22-wr*.8+nzf(p,7.)*.9+nzf(p,24.)*.2;c*=.76+.25*sc-.30*wr;gR=.74;
  ${COMMON('vec3(.35,.17,.05)',{ex:.15})}`}),
 ptero:e=>skinMat(e,{rough:.7,bump:.004,side:THREE.DoubleSide,trans:'(vC.w*255.>4.5&&vC.w*255.<5.5?vec3(.42,.17,.08):vec3(0.))',color:`float n=fbm3(p*22.);c=mix(vec3(.20,.15,.10),vec3(.34,.27,.19),n);if(tag==5){c=mix(vec3(.17,.10,.065),vec3(.25,.15,.09),n);c*=.75+.4*smoothstep(.3,.6,vnoise(vec3(p.x*8.,p.z*90.,0.)));}if(tag==2||tag==3)c=mix(c,vec3(.12,.07,.04),.6);gH=nzf(p,240.)+nzf(p,90.);
  ${COMMON('vec3(.5,.25,.05)')}`}),

 dunk:e=>skinMat(e,{rough:.42,bump:.016,color:`
  float n1=fbm3(p*2.),n2=fbm3(p*8.);bool arm=(tag==0&&p.x>.28)||tag==2||tag==3;float up=clamp((p.y-.05)/.62,-1.,1.);
  vec3 back=mix(vec3(.045,.055,.060),vec3(.08,.085,.085),n2),belly=vec3(.40,.38,.34);c=mix(belly,vec3(.16,.165,.16),smoothstep(-.75,-.15,up+n1*.3-.15));c=mix(c,back,smoothstep(-.2,.45,up+n1*.5-.25));
  if(arm){vec3 bone=mix(vec3(.13,.105,.078),vec3(.23,.19,.14),n2);c=mix(bone*1.5,bone*.55,smoothstep(-.5,.7,up+n1*.4-.2));
   // dermal plate sutures and tubercles
   vec3 q=vec3(p.x,p.y,abs(p.z));vec2 vv=voro(q*vec3(1.35,1.6,1.1)+vec3(3.1,1.7,.4)+.05*vec3(n2));float su=smoothstep(.0,.055,vv.y-vv.x);float seam=smoothstep(.0,.03,abs(p.x-.30-.05*sin(p.y*4.)));float tub=scales(p,58.);gH=tub*.30+nzf(p,20.)*.5;c*=mix(.66,1.,su)*mix(.55,1.,seam)*(.82+.24*tub);gR=.46;}
  else{float sp=smoothstep(.55,.7,vnoise(p*vec3(5.,7.,5.)+n1*2.));c=mix(c,back*.55,sp*.55*smoothstep(-.3,.3,up));gH=nzf(p,60.)*.3+nzf(p,16.)*.5;gR=.36;}
  if(tag==7){c=mix(back,vec3(.14,.13,.12),n1);gH=pow(abs(sin(p.x*60.+p.z*20.)),2.)*.35*smoothstep(.9,.2,vC.y);}
  if(tag==12){c=vec3(.34,.28,.2);gR=.35;}
  if((tag==2||tag==0)&&p.x>1.02&&p.y<-.10&&abs(p.z)<.36&&vRN.y<-.2){c=mix(c,vec3(.24,.075,.06),.85);}if(tag==3&&vRN.y>.45){c=mix(c,vec3(.26,.085,.07),.85);}
  ${COMMON('vec3(.30,.24,.12)',{ex:.12})} if(tag==14){c=mix(vec3(.50,.43,.32),vec3(.20,.14,.09),smoothstep(.0,.14,abs(p.y+.22)));gR=.3;}`}),
 fish:e=>skinMat(e,{rough:.25,bump:.003,color:`float up=clamp(p.y/.09,-1.,1.);c=mix(vec3(.62,.64,.62),vec3(.10,.13,.13),smoothstep(-.4,.7,up));float sc=scales(p,46.);gH=sc;c*=.75+.4*sc;gR=.22;if(tag==7)c=vec3(.25,.24,.2);if(tag==15){c=vec3(.02);gR=.05;}`}),
 tik:e=>skinMat(e,{rough:.36,bump:.0075,color:`float n1=fbm3(p*3.5),n2=fbm3(p*14.);float up=clamp((p.y-.15)/.10,-1.,1.);if(tag==2)up=.7;if(tag==3)up=-.6;
  vec3 back=mix(vec3(.055,.052,.030),vec3(.11,.098,.055),n2),side=vec3(.19,.165,.10),belly=vec3(.40,.35,.25);c=mix(belly,side,smoothstep(-.9,-.3,up));c=mix(c,back,smoothstep(-.35,.35,up+n1*.5-.25));
  float blot=smoothstep(.50,.62,vnoise(p*vec3(9.,6.,11.)+n1*2.));c=mix(c,back*.45,blot*.7*smoothstep(-.5,.2,up));
  vec3 q=vec3(p.x*1.25+abs(p.z)*.55,p.y,p.z);float sc=scales(q,tag==2||tag==3?62.:44.);gH=sc*.9+nzf(p,30.)*.5;c*=.70+.42*sc;gR=mix(.30,.46,1.-sc);
  if(tag==7){c=mix(vec3(.13,.11,.065),vec3(.24,.20,.12),n2)*(.7+.5*pow(abs(sin(vC.y*3.+p.x*150.+p.z*40.)),2.));gR=.4;}
  ${COMMON('vec3(.42,.30,.07)',{ex:.10})}`}),
 anomalo:e=>skinMat(e,{rough:.34,bump:.0045,trans:'(vC.w*255.>6.5&&vC.w*255.<7.5?vec3(.30,.10,.045):vec3(.02))',side:THREE.DoubleSide,color:`float n1=fbm3(p*8.),n2=fbm3(p*30.);float mid=smoothstep(.13,.0,abs(p.z));
  c=mix(vec3(.17,.060,.030),vec3(.33,.135,.055),n2);c=mix(c,vec3(.070,.030,.028),mid*.75*step(0.,p.y+.01));c=mix(c,vec3(.50,.33,.20),smoothstep(.0,-.05,p.y)*.7);
  if(tag==1)c=mix(c,vec3(.055,.022,.022),.6);if(tag==7){float r=vC.y;c=mix(vec3(.22,.075,.035),vec3(.50,.24,.11),r);float ray=pow(abs(sin(p.x*170.+p.z*24.)),3.);c*=.72+.4*ray;c=mix(c,vec3(.10,.05,.10),smoothstep(.70,1.,r)*.7);gH=ray*.4;}
  if(tag==4){float ring=pow(abs(sin(vC.y*41.)),4.);c=mix(vec3(.36,.15,.06),vec3(.10,.035,.025),1.-ring);gH=ring*.8;}if(tag==2)c=mix(c,vec3(.10,.04,.03),.6);
  gH+=nzf(p,90.)*.35;gR=.33;if(tag==12){vec2 v=voro(p*190.);c=mix(vec3(.004,.005,.007),vec3(.03,.032,.045),smoothstep(.0,.3,v.y-v.x));gR=.10;gH=smoothstep(.0,.25,v.y-v.x)*.12;}
  ${COMMON('vec3(.3)')}`}),
 trilo:e=>skinMat(e,{rough:.40,bump:.0042,vHead:'',vert:`{int tg=int(aC.w*255.+.5);if(tg==8){float ph=uT*7.+position.x*22.+(position.z>0.?0.:3.14159);float k=aC.y;transformed.x+=sin(ph)*.050*k;transformed.y+=max(cos(ph),0.)*.030*k;}}`,color:`float n1=fbm3(p*6.),n2=fbm3(p*24.);c=mix(vec3(.115,.070,.038),vec3(.235,.150,.080),n2);
  c=mix(c,vec3(.055,.038,.032),smoothstep(.45,.68,n1));if(tag==2)c*=.72;float gr=smoothstep(.55,.72,vnoise(p*150.));gH=nzf(p,70.)*.8+gr*.35;c*=.8+.3*nzf(p,70.);
  c=mix(c,vec3(.42,.30,.17),smoothstep(.075,.0,p.y)*.4);if(tag==5)c=mix(c,vec3(.33,.22,.12),.6);if(tag==8||tag==9){c=vec3(.26,.155,.085);gR=.35;}if(tag==3){vec2 v=voro(p*130.);c=mix(vec3(.012),vec3(.06,.05,.05),smoothstep(0.,.3,v.y-v.x));gR=.14;}gR=min(gR,.38);`}),
 mega:e=>skinMat(e,{rough:.30,bump:.0007,color:`float n=fbm3(p*70.);c=mix(vec3(.040,.055,.050),vec3(.095,.105,.070),n);if(tag==4){float b=smoothstep(.35,.65,fract((p.x+.05)/.027));c=mix(vec3(.23,.115,.030),vec3(.035,.030,.030),b);}if(tag==1)c=mix(c,vec3(.17,.12,.045),smoothstep(.45,.7,vnoise(p*vec3(60.,40.,110.)))*.8);if(tag==5)c=vec3(.025,.02,.018);gH=nzf(p,900.)*.5+nzf(p,300.);gR=.30;if(tag==12){vec2 v=voro(p*1500.);c=mix(vec3(.05,.075,.05),vec3(.11,.16,.09),smoothstep(-.005,.012,p.y))*(.7+.3*smoothstep(0.,.2,v.y-v.x));gR=.12;gH=0.;}`}),
 whale:e=>skinMat(e,{rough:.38,bump:.05,color:`float n=fbm3(p*1.2),n2=fbm3(p*5.);float up=clamp((p.y+.35)/1.0,-1.,1.);c=mix(vec3(.50,.52,.52),vec3(.045,.055,.065),smoothstep(-.6,-.15,up+n*.4-.2));c*=.7+.6*n2;float sc=smoothstep(.70,.78,vnoise(p*vec3(1.5,6.,6.)+n*4.));c=mix(c,vec3(.26),sc*.3);if(tag==7)c=mix(c,vec3(.45),smoothstep(.55,.65,n)*.5);if(tag==2){float b=smoothstep(.62,.72,vnoise(p*12.));c=mix(c,vec3(.45,.42,.36),b*.7);gH=b;}gH+=nzf(p,7.)*.5;gR=.4;${COMMON('vec3(.06,.04,.03)')}`}),

 mammoth:e=>skinMat(e,{rough:.85,bump:.012,color:`float n=fbm3(p*4.);c=mix(vec3(.060,.034,.018),vec3(.12,.070,.036),n);if(tag==6){c=mix(vec3(.095,.070,.052),vec3(.15,.11,.085),n);gH=pow(abs(sin(p.y*46.+p.x*20.)),3.)*.6;}if(tag==14){float t=vC.y;c=mix(vec3(.36,.27,.17),vec3(.60,.51,.38),smoothstep(.05,.6,t));c*=.72+.4*fbm3(vec3(p.x*3.,p.y*3.,p.z*3.)*3.);c=mix(c,vec3(.20,.13,.07),smoothstep(.2,.0,t)*.7);gR=.30;gH=nzf(p,40.)*.15;ao=1.;}gH+=nzf(p,60.)*.4;if(tag==15){c=vec3(.02,.01,.006);gR=.05;}`}),
 shrew:e=>skinMat(e,{rough:.7,bump:.0015,color:`float n=fbm3(p*14.);c=mix(vec3(.075,.045,.026),vec3(.15,.092,.052),n);c=mix(c,vec3(.33,.26,.185),smoothstep(.34,.20,p.y)*step(tag==6?1.:0.,.5));if(tag==5||tag==7)c=mix(vec3(.30,.17,.135),vec3(.40,.24,.19),n);if(tag==6)c=mix(vec3(.10,.065,.045),vec3(.17,.115,.08),n);if(tag==12){c=vec3(.12,.045,.04);gR=.25;}if(tag==15){c=vec3(.006,.004,.003);gR=.02;ao=1.;}gH=nzf(p,120.);`}),
 horse:e=>skinMat(e,{rough:.5,bump:.004,color:`float n=fbm3(p*4.);c=mix(vec3(.17,.098,.048),vec3(.26,.155,.078),n);c=mix(c,vec3(.40,.31,.21),smoothstep(1.0,.80,p.y)*step(.72,p.y)*step(float(tag),.5));c=mix(c,vec3(.028,.020,.016),tag==4?smoothstep(.75,.45,p.y):0.);if(tag==6||tag==5)c=vec3(.022,.016,.013);if(tag==2)c=mix(c,vec3(.03,.022,.018),smoothstep(1.35,1.5,p.x));if(tag==15){c=vec3(.01);gR=.05;}gH=nzf(p,50.);`}),

 austra:e=>skinMat(e,{rough:.62,bump:.0022,color:`float n=fbm3(p*9.);bool hd=p.y>1.18;c=mix(vec3(.060,.036,.026),vec3(.105,.064,.045),n);gH=nzf(p,70.)*.6+nzf(p,210.)*.3;gR=.52;if(tag==15){vec3 q=normalize(vRN);float f=length(q.yz*vec2(1.,1.)-vec2(0.));c=q.x>.0&&f<.42?(f<.18?vec3(.005):vec3(.10,.045,.015)):vec3(.32,.24,.18);gR=.05;ao=1.;}`}),
 sapiens:e=>skinMat(e,{rough:.5,bump:.0018,color:SAP}),sapiensf:e=>skinMat(e,{rough:.5,bump:.0018,color:SAP}),
};
const hairMat=(e,c0,c1,o={})=>mat(e,{key:'hair',params:{side:THREE.DoubleSide,roughness:.62},trans:o.trans||'vec3(.16,.085,.04)*vC.y',vHead:'attribute vec4 aC;varying vec4 vC;',noise:false,vert:'vC=aC;'+(o.sway?`transformed+=vec3(sin(uT*1.9+position.x*2.+aC.z*6.),0.,cos(uT*1.6+position.z*3.+aC.z*5.))*aC.y*aC.y*${o.sway.toFixed(3)};`:''),fHead:'varying vec4 vC;',color:`{vec3 a=mix(${c0},${c1},vC.y*.75+vC.z*.35);a*=.55+.75*vC.z;diffuseColor.rgb=a*mix(.16,1.,smoothstep(0.,.55,vC.y))*mix(.45,1.,vC.x);${o.x||''}}`});
const COAT={
 mammoth:{fur:{n:52000,segs:4,width:.0085,lift:.35,grav:.42,wild:.55,len:(p,t)=>{if(t===14||t===15)return 0;if(t===6)return p.y>1.5?.07:.035;if(t===4)return p.y<.16?0:p.y<.9?.17:.34;if(t===7)return .30;if(t===2)return p.x>2.72?.10:.24+.10*(p.y>3?1:0);const low=1-smooth(1.15,2.1,p.y);return .24+.42*low+.10*smooth(2.7,3.2,p.y)},dir:(p,n,e)=>e.set(-.55,-.75,0)},m:e=>hairMat(e,'vec3(.050,.024,.011)','vec3(.235,.115,.048)',{sway:.022})},
 shrew:{fur:{n:26000,segs:3,width:.0036,lift:.42,grav:.10,wild:.5,len:(p,t)=>t===15||t===12||t===5||t===7?0:t===6?.022:t===2?(Math.hypot(p.x-.645,p.y-.572,Math.abs(p.z)-.10)<.046?0:p.x>.80?.012:p.x>.6?.030:.05):t===4?.05:.095,dir:(p,n,e)=>e.set(-1,-.12,0)},m:e=>hairMat(e,'vec3(.050,.032,.020)','vec3(.27,.165,.090)',{trans:'vec3(.22,.13,.07)*vC.y',x:'diffuseColor.rgb=mix(diffuseColor.rgb,diffuseColor.rgb*1.7+.03,smoothstep(.33,.2,vOP.y));'})}};
// body hair for the australopith; head hair for the modern people
COAT.austra={fur:{n:56000,segs:3,width:.0015,lift:.22,grav:.30,wild:.45,len:(p,t)=>{if(t===15)return 0;const H=1.42;if(p.y>.80*H){const face=p.x>.045&&p.y<.955*H&&p.y>.81*H;return face?(Math.abs(p.z)>.060?.012:0):p.x>.03&&p.y>.95*H?.012:.026}const hand=p.y<.40*H&&Math.abs(p.z)>.17;if(hand)return .012;if(p.y<.05*H)return 0;return .022},dir:(p,n,e)=>e.set(-.15,-.9,0)},m:e=>hairMat(e,'vec3(.016,.011,.008)','vec3(.060,.036,.024)',{trans:'vec3(.14,.075,.035)*vC.y'})};
const locks=(H)=>({n:15000,segs:3,width:.0022,lift:.8,grav:.12,wild:1.4,len:(p,t)=>t===1&&p.y>.885*H&&(p.x<.052||p.y>.965*H)?.035:t===10||t===11?.022:0,dens:(p,t)=>t===1?14:1,dir:(p,n,e)=>e.set(-.3,-.25,0)});
COAT.sapiens={fur:locks(1.72),m:e=>hairMat(e,'vec3(.010,.008,.007)','(vC.w*255.>5.?vec3(.17,.115,.07):vec3(.030,.022,.018))',{trans:'vec3(.05,.03,.02)*vC.y'})};COAT.sapiensf={fur:locks(1.60),m:COAT.sapiens.m};
const furCache=new Map();
export async function spawn(eng,name,o={}){const g=await loadGeo(name);const m=o.mat||MAT[name](eng);const r=new Rig(g,m,o);
 if(COAT[name]&&o.fur!==false){const k=name+(o.furN||'');if(!furCache.has(k))furCache.set(k,growFur(g,{...COAT[name].fur,...(o.furN?{n:o.furN,width:COAT[name].fur.width*Math.sqrt(COAT[name].fur.n/o.furN)}:{})}));const f=new THREE.SkinnedMesh(furCache.get(k),COAT[name].m(eng));f.frustumCulled=false;f.castShadow=true;f.receiveShadow=true;f.bind(r.mesh.skeleton,new THREE.Matrix4());if(f.material.userData.depth)f.customDepthMaterial=f.material.userData.depth;r.obj.add(f);r.fur=f}
 return r}

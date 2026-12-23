// The Earth from space, at any moment of its history.
import * as THREE from 'three';
import {NOISE,ATMO} from './glsl.js';
import {Atmosphere,newSet,clamp} from './engine.js';
const FRAG=NOISE+ATMO+`
varying vec2 vUv;uniform mat4 uInvVP2,uVP2;uniform vec3 uCam;uniform vec3 uSun;uniform float uTm;
uniform sampler2D tPid,tPland,tDay,tNight,tCloud,tMoonT;uniform sampler3D tNoise3;
uniform vec4 uQ[30];uniform mat3 uRot;uniform mat3 uCRot;
uniform float uModern,uMolten,uOcean,uIce,uCloudAmt,uCloudHaze,uLights,uSeaGrow,uVeg,uAtmo,uIron,uLightn,uGlow,uStarsK,uSunK,uLand,uDark,uCrust,uPx;
uniform vec3 uCloudCol;
uniform vec4 uB2;uniform float uB2Molten,uB2Rough;uniform vec3 uB2Dir;uniform float uB2Moon;uniform float uB2Refl;
uniform vec4 uImp;uniform vec4 uImp2;
uniform float uRing;
vec3 qrot(vec4 q,vec3 v){vec3 t=2.*cross(q.yzw,v);return v+q.x*t+cross(q.yzw,t);}
vec2 ll(vec3 g){return vec2(atan(g.y,g.x)*.15915494+.5,asin(clamp(g.z,-1.,1.))*.31830989+.5);}
vec3 blackbody(float t){ // artistic magma ramp, 0..1
 t=max(t,0.);return vec3(1.,.21,.03)*t*t*5.+vec3(1.,.62,.26)*pow(max(t-.55,0.)*2.2,3.)*7.;}
vec3 starsF(vec3 d){vec3 col=vec3(0);for(int k=0;k<3;k++){float sc=110.+float(k)*130.;vec3 p=d*sc;vec3 i=floor(p);vec3 h=hash33(i+float(k)*17.);vec3 q=i+.5+(h-.5)*.7;float r=length(cross(d,normalize(q)))*sc;float b=pow(h.x,34.)*(k==0?6.:2.2);vec3 tint=mix(vec3(1.,.72,.45),vec3(.6,.78,1.35),h.y);col+=tint*b*exp(-r*r*90.);}
 float mw=exp(-pow(dot(d,normalize(vec3(.35,.75,-.5)))*2.6,2.));float n=fbm3(d*3.5),n2=fbm3(d*10.+3.);col+=mw*(.35+n)*vec3(.03,.029,.04)*smoothstep(.3,.8,n2+n*.35);return col;}
struct Surf{vec3 alb;float rough,spec;vec3 emi;vec3 n;float land;};
float gCloud(vec3 g,float t){float fd=smoothstep(3.,.8,uPx);vec3 w=g;vec3 e=vec3(fbm3(g*3.1+t*.010),fbm3(g*3.1+7.3+t*.010),fbm3(g*3.1+13.7))-.5;w=normalize(w+e*.20);
 float c=textureLod(tCloud,ll(uCRot*w),uPx).r;float d=texture(tNoise3,g*3.1+t*.006).r;float d2=texture(tNoise3,g*9.+t*.01).g;c=c*1.05+(d-.5)*.30+(d2-.55)*.18*fd*smoothstep(.05,.4,c);
 float v=c*mix(.6,1.7,uCloudAmt)+uCloudHaze*(.55+.6*(d-.4))+(fbm3(g*26.)-.5)*.22*fd*smoothstep(.02,.25,c);return smoothstep(.06,.95,v)*.96;}
void main(){
 vec4 a=uInvVP2*vec4(vUv*2.-1.,1.,1.);vec3 d=normalize(a.xyz/a.w-uCam);vec3 o=uCam;
 vec3 col=vec3(0);float depth=1.;float tHit=1e9;
 vec2 s=rsi(o,d,1.);float b2t=1e9;
 // second body (Theia, the Moon)
 if(uB2.w>0.){vec2 q=rsi(o-uB2.xyz,d,uB2.w);if(q.x>0.&&q.x<1e8)b2t=q.x;}
 bool hit=s.x>0.&&s.x<1e8&&s.x<b2t;
 bool any=hit||b2t<1e8;
 if(!any){col+=starsF(d)*uStarsK;float mu=dot(d,uSun);col+=vec3(1.,.95,.86)*uSunK*(smoothstep(.99993,.99998,mu)*160.+exp((mu-1.)*5200.)*5.+exp((mu-1.)*300.)*.24+exp((mu-1.)*26.)*.018);}
 if(b2t<1e8&&!hit){ // rocky body
  vec3 p=o+d*b2t;vec3 n=(p-uB2.xyz)/uB2.w;vec3 lp=n;vec3 alb;vec3 nn=n;vec3 em=vec3(0);
  if(uB2Moon>.5){vec3 u=normalize(cross(vec3(0,1,0),uB2Dir)),v=cross(uB2Dir,u);vec3 l=vec3(dot(n,u),dot(n,v),dot(n,uB2Dir));vec2 uv=vec2(atan(l.x,l.z)*.15915494+.5,asin(clamp(l.y,-1.,1.))*.31830989+.5);
   float e=.0012;vec3 tx=textureLod(tMoonT,uv,0.).rgb;alb=tx*tx*.42;float hx=textureLod(tMoonT,uv+vec2(e,0.),0.).r-tx.r,hy=textureLod(tMoonT,uv+vec2(0.,e),0.).r-tx.r;nn=normalize(n-(u*hx+v*hy)*.8);}
  else{float r1=ridged(lp*2.3+4.),r2=fbm6(lp*7.);alb=mix(vec3(.10,.085,.075),vec3(.23,.19,.16),r2);vec2 vo=voro(lp*4.);float cr=smoothstep(.0,.5,vo.x);nn=normalize(n+(vec3(fbm3(lp*9.),fbm3(lp*9.+5.),fbm3(lp*9.+9.))-.5)*.5*uB2Rough);alb*=.6+.5*cr;
   float cracks=pow(1.-abs(fbm6(lp*3.1+1.7)*2.-1.),9.);em=blackbody(clamp(cracks*1.1*uB2Molten+uB2Molten*uB2Molten*(.25+.7*r1),0.,1.25));}
  float nl=max(dot(nn,uSun),0.);float sh=1.;{vec2 q=rsi(p,uSun,1.);if(q.x>0.&&q.x<1e8)sh=0.;}
  col=alb*nl*sh*uSunE*.16+em;col+=alb*uB2Refl;tHit=b2t;
 }
 if(hit){
  tHit=s.x;vec3 p=o+d*s.x;vec3 n=normalize(p);vec3 w=uRot*n;vec3 g=vec3(w.x,-w.z,w.y);
  vec3 sunL=uSun;float nl0=dot(n,sunL);
  Surf S;S.emi=vec3(0);S.n=n;S.rough=.6;S.spec=0.;
  float lat=abs(g.z);
  // --- continents, carried by their plates ---
  float land=0.,elev=0.;vec2 muv=ll(g);vec3 mg=g;
  if(uLand>0.){ if(uModern>.995){vec4 L=textureLod(tPland,muv,0.);land=smoothstep(.47,.53,L.g);elev=L.b;}
   else{float bestv=-1.;for(int i=0;i<30;i++){vec4 q=uQ[i];vec3 pp=qrot(vec4(q.x,-q.yzw),g);vec2 uv=ll(pp);int id=int(texelFetch(tPid,ivec2(fract(uv.x)*2048.,min(uv.y,.9995)*1024.),0).r*255./8.+.5);if(id==i){vec4 L=textureLod(tPland,uv,0.);if(L.g>bestv){bestv=L.g;elev=L.b;muv=uv;mg=pp;}}}
    float nz=(fbm3(mg*14.)-.5)*.10*uSeaGrow+(fbm3(mg*45.)-.5)*.05*uSeaGrow;land=smoothstep(.485-uSeaGrow*.05,.515-uSeaGrow*.05,bestv+nz);}
   land*=uLand;}
  float e2=.0009;
  vec3 Rg=normalize(cross(vec3(0,0,1),g)+1e-5),Ug=cross(g,Rg);
  // relief
  if(land>.01){float hx=textureLod(tPland,muv+vec2(e2,0.),0.).b-textureLod(tPland,muv-vec2(e2,0.),0.).b;float hy=textureLod(tPland,muv+vec2(0.,e2*2.),0.).b-textureLod(tPland,muv-vec2(0.,e2*2.),0.).b;
   float nx=fbm3(mg*70.)-fbm3(mg*70.+vec3(.12,0.,0.)),ny=fbm3(mg*70.)-fbm3(mg*70.+vec3(0.,.12,0.));
   vec3 gb=-(Rg*(hx*2.4+nx*.35)+Ug*(hy*2.4+ny*.35))*land;S.n=normalize(n+vec3(gb.x,gb.z,-gb.y)*uRot);}
  // colours
  float bn=fbm6(mg*6.)-.5,bn2=fbm3(mg*23.)-.5;
  float la=lat+bn*.18;
  vec3 forest=mix(vec3(.018,.045,.012),vec3(.045,.07,.022),sat(bn2*1.6+.5));vec3 desert=mix(vec3(.30,.19,.105),vec3(.38,.27,.17),sat(bn2*2.+.5));vec3 temper=mix(vec3(.05,.075,.028),vec3(.10,.10,.05),sat(bn*2.+.5)),rockc=mix(vec3(.17,.115,.085),vec3(.25,.18,.14),sat(bn2*2.+.5));
  float dry=smoothstep(.24,.36,la)*smoothstep(.66,.50,la);
  vec3 bio=mix(forest,temper,smoothstep(.42,.62,la));bio=mix(bio,desert,dry*sat(.75+bn*2.2));bio=mix(bio,rockc,smoothstep(.25,.6,elev)*.8);
  bio=mix(rockc,bio,uVeg);bio=mix(bio,vec3(.62,.66,.7),smoothstep(.55,.8,elev+la*.25)*uVeg);
  vec3 day=textureLod(tDay,muv,uPx).rgb;day*=day;
  vec3 landc=mix(bio,day*1.15,uModern);
  float shelf=0.;
  vec3 sea=mix(vec3(.004,.018,.045),vec3(.010,.045,.075),sat(fbm3(g*5.)*.8));
  sea=mix(sea,vec3(.03,.065,.035),uIron);
  if(uLand>0.){vec4 L=textureLod(tPland,muv,0.);shelf=smoothstep(.36,.52,L.g)*uLand;sea=mix(sea,vec3(.018,.10,.115),shelf*.55*(1.-uIron));}
  S.alb=mix(sea,landc,land);S.spec=(1.-land)*uOcean;S.rough=mix(.36,.9,land);S.land=land;
  // ice
  if(uIce<1.2){float ed=lat+ (fbm6(g*4.5)-.5)*.22;float ic=smoothstep(uIce-.012,uIce+.02,ed);float flo=smoothstep(uIce-.14,uIce+.05,ed)*smoothstep(.38,.5,voro(g*46.).y-voro(g*46.).x+.3);float sl=max(ic,flo*.85);
   vec2 v=voro(g*9.+fbm3(g*20.)*.25);float ck=smoothstep(.0,.03,v.y-v.x);float fi=fbm6(g*7.+fbm3(g*3.)*2.);vec3 icec=mix(vec3(.34,.50,.60),vec3(.74,.80,.85),smoothstep(.30,.62,fi));icec=mix(icec,vec3(.24,.40,.50),(1.-smoothstep(.0,.035,v.y-v.x))*.45*smoothstep(.65,.35,fi));icec*=mix(.72,1.06,fbm6(g*19.));icec=mix(icec,vec3(.55,.52,.48),land*.35*smoothstep(.45,.7,elev+bn));
   S.alb=mix(S.alb,icec,sl);S.spec*=1.-sl;S.rough=mix(S.rough,.55,sl);float bx=fbm3(g*30.)-fbm3(g*30.+vec3(.08,0,0)),by=fbm3(g*30.)-fbm3(g*30.+vec3(0,.08,0));vec3 gb=(Rg*bx+Ug*by)*sl*.9;S.n=normalize(S.n+vec3(gb.x,gb.z,-gb.y)*uRot);}
  // magma ocean / young crust
  if(uMolten>0.||uCrust>0.){float tt=uTm*.006;vec3 q=g*2.2;vec3 wv=vec3(fbm3(q+tt),fbm3(q+4.1-tt),fbm3(q+8.3));float n1=fbm6(g*3.1+wv*1.8);float n3=fbm6(g*19.+wv*3.);
   // convecting magma: fine glowing fissures gathered into provinces, solid dark rafts between them
   float prov=smoothstep(.36,.66,fbm6(g*1.7+wv*.9+2.));float r1=1.-abs(n1*2.-1.);float r2=1.-abs(fbm6(g*8.+wv*4.)*2.-1.);float r3=1.-abs(fbm3(g*31.+wv*7.)*2.-1.);
   float cracks=pow(r1,14.)*.9+pow(r2,16.)*.55*prov+pow(r3,12.)*.30*prov;vec2 v=voro(g*5.+wv*3.2+n3*.35);float pl=smoothstep(.075,.0,v.y-v.x)*(.15+.85*prov);
   float temp=mix((cracks+pl*.45*(.3+n3))*(.35+.95*prov),.22+n1*.50+cracks*.45+.12*pl+(n3-.5)*.9,smoothstep(.45,1.,uMolten))*smoothstep(0.,.35,uMolten);
   temp=max(temp,0.);
   vec3 crust=mix(vec3(.030,.024,.021),vec3(.075,.06,.052),n3);S.alb=mix(S.alb,crust,max(uCrust,smoothstep(0.,.1,uMolten)));S.spec*=1.-uCrust;S.emi+=blackbody(temp*1.05);
   float bx=n3-fbm6(g*19.+wv*3.+vec3(.05,0,0));S.n=normalize(S.n+Rg.xzy*vec3(1,1,-1)*bx*1.2);}
  // impact front
  if(uImp.w>0.){float an=acos(clamp(dot(n,normalize(uImp.xyz)),-1.,1.));float r=uImp2.x;float hot=exp(-an*an/(uImp2.y*uImp2.y+1e-5))*uImp.w;float ring=exp(-pow((an-r)/(.02+r*.10),2.))*uImp.w*uImp2.z;float nn=.65+.7*fbm6(g*11.+r*2.);
   S.emi+=blackbody(clamp((hot*1.15+ring*.62)*nn,0.,1.15))*1.05;}
  // spreading veil of dust and soot
  float dv=0.;if(uImp2.w>0.){float an=acos(clamp(dot(n,normalize(uImp.xyz)),-1.,1.));float nn=fbm3(g*5.+uTm*.02)*.9+fbm3(g*17.)*.35;dv=smoothstep(uImp2.w*1.08,uImp2.w*.55,an+(nn-.55)*uImp2.w*.8)*smoothstep(0.,.12,uImp2.w);}
  // clouds
  float cl=0.,csh=0.;if(uCloudAmt+uCloudHaze>0.){cl=gCloud(g,uTm);vec3 pg=uRot*normalize(n+sunL*.012/max(nl0+.12,.12));csh=gCloud(vec3(pg.x,-pg.z,pg.y),uTm);}
  float nl=max(dot(S.n,sunL),0.)*smoothstep(-.03,.10,nl0);
  vec3 po=p*RG*1.00002;vec3 Tsun=nl0>-.12?extinct(optDepth(po*1.0,sunL,8)*uAtmo)*smoothstep(-.10,.03,nl0):vec3(0.);
  vec3 E=uSunE*.16;
  vec3 h=normalize(sunL-d);float ndh=max(dot(n,h),0.);float al=S.rough*S.rough;float D=al*al/(3.1416*pow(ndh*ndh*(al*al-1.)+1.,2.));float F=.02+.98*pow(1.-max(dot(h,-d),0.),5.);
  float shd=1.-csh*.72*step(.001,uCloudAmt+uCloudHaze);
  vec3 sur=S.alb*(nl*Tsun*shd+vec3(.018,.026,.045)*uAtmo*smoothstep(-.15,.4,nl0))*E;
  sur+=S.spec*min(D,14.)*F*max(nl0,0.)*Tsun*shd*E*.55;
  if(uLights>0.){float nt=smoothstep(.04,-.14,nl0);vec3 L=textureLod(tNight,muv,max(uPx-1.,0.)).rgb;float li=pow(max(L.r-.13,0.)*1.15,1.55);sur+=vec3(1.,.66,.32)*li*nt*uLights*(1.-cl*.8)*2.6;}
  sur+=S.emi;
  // cloud lighting
  if(cl>0.){float e=.35;vec3 cg=vec3(0);float cn=texture(tNoise3,g*6.).r;float cs=smoothstep(-.06,.32,nl0)*(.62+.55*cn);vec3 cc=uCloudCol*(cs*Tsun*1.02+vec3(.02,.028,.045)*smoothstep(-.12,.3,nl0))*E;
   if(uMolten>0.)cc+=S.emi*.16+vec3(.55,.12,.02)*uMolten*.4;
   if(uLightn>0.){float ti=floor(uTm*9.);for(int k=0;k<3;k++){vec3 h3=hash33(vec3(ti,float(k)*7.,3.));if(h3.x>.45){vec3 c0=normalize(vec3(h3.yz*2.-1.,hash11(ti+float(k))*2.-1.));float q=max(dot(n,c0),0.);cc+=vec3(.55,.65,1.)*uLightn*exp((q-1.)*1400.)*(.4+cn)*3.;}}}
   sur=mix(sur,cc,cl);}
  if(dv>0.){float tx=fbm6(g*13.+vec3(0.,uTm*.01,0.));vec3 dc=mix(vec3(.17,.115,.08),vec3(.30,.225,.165),tx)*(max(nl0,0.)*Tsun+.03)*E*1.1;sur=mix(sur,dc+S.emi*.35,dv*.93);}
  sur*=1.-uDark*(.75+.25*texture(tNoise3,g*1.5+uTm*.01).r);
  col=sur;
 }
 // atmosphere
 if(uAtmo>0.&&b2t>s.x){vec3 oo=o*RG;float tm=hit?tHit*RG:1e12;vec2 at=rsi(oo,d,RT);if(at.x<1e11&&at.y>0.){
   vec3 T=vec3(1.);if(hit){T=vec3(1.);float t0=max(at.x,0.);vec3 od=vec3(0);float ds=(tm-t0)/8.;for(int i=0;i<8;i++){vec3 q=oo+d*(t0+(float(i)+.5)*ds);float hh=max(length(q)-RG,0.);od+=vec3(exp(-hh/HR),exp(-hh/HM),max(0.,1.-abs(hh-25e3)/15e3))*ds;}T=extinct(od*uAtmo);}
   vec3 sc=scatter(oo,d,uSun,tm,hit?12:22);col=col*T+sc*uAtmo*uGlow*(1.-uDark*.85);}}
 if(any){vec4 cp=uVP2*vec4(o+d*tHit,1.);depth=clamp(cp.z/cp.w*.5+.5,0.,.999999);}
 gl_FragColor=vec4(min(max(col,vec3(0.)),vec3(3000.)),1.);gl_FragDepth=depth;}
`;
let PL=null;
export function setPlates(json,tex){PL={json,tex}}
const _a=new THREE.Quaternion(),_b=new THREE.Quaternion();
export function plateQuats(ma,out){const P=PL.json,j=clamp(ma/P.dt,0,P.t-1.0001),j0=Math.floor(j),u=j-j0;for(let i=0;i<P.n;i++){const a=P.q[i][j0],b=P.q[i][j0+1];_a.set(a[1],a[2],a[3],a[0]);_b.set(b[1],b[2],b[3],b[0]);_a.slerp(_b,u);out[i].set(_a.w,_a.x,_a.y,_a.z)}}
// Where does a present-day point sit at time ma? Returns a unit vector in planet space (y = north).
export function paleoPos(lat,lon,ma,plateIdx){const q=[];for(let i=0;i<30;i++)q.push(new THREE.Vector4());plateQuats(ma,q);const la=lat*Math.PI/180,lo=lon*Math.PI/180;const v=new THREE.Vector3(Math.cos(la)*Math.cos(lo),Math.cos(la)*Math.sin(lo),Math.sin(la));const k=q[plateIdx];v.applyQuaternion(new THREE.Quaternion(k.y,k.z,k.w,k.x));return new THREE.Vector3(v.x,v.z,-v.y)}
export function planetSet(eng,o={}){
 const atmo=o.atmo||new Atmosphere();
 const u=Object.assign(eng.atmoU(),{uInvVP2:{value:new THREE.Matrix4()},uVP2:{value:new THREE.Matrix4()},uCam:{value:new THREE.Vector3()},uSun:{value:new THREE.Vector3(1,.2,0).normalize()},uTm:eng.U.uT,tPid:{value:PL.tex.id},tPland:{value:PL.tex.land},tDay:{value:PL.tex.day},tNight:{value:PL.tex.night},tCloud:{value:PL.tex.cloud},tMoonT:{value:PL.tex.moon},tNoise3:eng.U.tNoise3,
  uQ:{value:Array.from({length:30},()=>new THREE.Vector4(1,0,0,0))},uRot:{value:new THREE.Matrix3()},uCRot:{value:new THREE.Matrix3()},uCloudCol:{value:new THREE.Vector3(.82,.84,.88)},uB2:{value:new THREE.Vector4(0,0,0,0)},uB2Dir:{value:new THREE.Vector3(0,0,1)},uImp:{value:new THREE.Vector4(0,0,0,0)},uImp2:{value:new THREE.Vector4(0,0,0,0)}});
 const S={modern:0,molten:0,ocean:1,ice:2,cloudAmt:.5,cloudHaze:0,lights:0,seaGrow:1,veg:1,atmo:1,iron:0,lightn:0,glow:.42,starsK:1,sunK:1,land:1,dark:0,crust:0,b2Molten:0,b2Rough:1,b2Moon:0,b2Refl:0,ring:0,px:1,ma:0,rotY:0,tilt:0,cloudRot:0,...o.state};
 for(const k in S)if(!['ma','rotY','tilt','cloudRot'].includes(k))u['u'+k[0].toUpperCase()+k.slice(1)]={value:S[k]};
 const m=new THREE.ShaderMaterial({vertexShader:`varying vec2 vUv;void main(){vUv=uv;gl_Position=vec4(position.xy,1.,1.);}`,fragmentShader:FRAG.replace('uniform float uRing;','uniform float uRing;'),uniforms:u,depthTest:false,depthWrite:true});
 const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.BufferAttribute(new Float32Array([-1,-1,0,3,-1,0,-1,3,0]),3));g.setAttribute('uv',new THREE.BufferAttribute(new Float32Array([0,0,2,0,0,2]),2));
 const q=new THREE.Mesh(g,m);q.frustumCulled=false;q.renderOrder=-1000;
 const set=newSet({mode:'space',near:.02,far:200,blur:.3,...o,shadows:false});set.scene.add(q);set.S=S;set.pu=u;
 let last=-1;const e=new THREE.Euler(),m4=new THREE.Matrix4();
 set.preRender=(en,C)=>{for(const k in S){const n='u'+k[0].toUpperCase()+k.slice(1);if(u[n]&&k!=='ma')u[n].value=S[k]}
  if(S.ma!==last){plateQuats(S.ma,u.uQ.value);last=S.ma}
  e.set(0,-S.rotY,S.tilt,'YXZ');m4.makeRotationFromEuler(new THREE.Euler(S.tilt,0,0)).premultiply(new THREE.Matrix4().makeRotationY(-S.rotY));u.uRot.value.setFromMatrix4(m4);
  m4.makeRotationZ(S.cloudRot);u.uCRot.value.setFromMatrix4(m4);
  u.uPx.value=Math.max(0,Math.log2(4096/6.283*2*Math.tan(C.fov*.00872665)/(eng.h||400)*Math.max(C.position.length()-1,.01)));eng.setAtmo(u,set.atmo||atmo);u.uCam.value.copy(C.position);u.uVP2.value.multiplyMatrices(C.projectionMatrix,C.matrixWorldInverse);u.uInvVP2.value.copy(u.uVP2.value).invert();u.uSun.value.copy(set.sunDir);if(set.sunLight){const c=set.sunCol||[3,3,3];set.sunLight.color.setRGB(...c)}};
 set.sunDir=o.sunDir||new THREE.Vector3(1,.2,.3).normalize();set.sunCol=o.sunCol||[3.2,3.1,3];
 return set;
}

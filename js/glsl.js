// Shared GLSL building blocks.
export const NOISE = /* glsl */`
float hash11(float p){p=fract(p*.1031);p*=p+33.33;p*=p+p;return fract(p);}
float hash12(vec2 p){vec3 p3=fract(vec3(p.xyx)*.1031);p3+=dot(p3,p3.yzx+33.33);return fract((p3.x+p3.y)*p3.z);}
float hash13(vec3 p3){p3=fract(p3*.1031);p3+=dot(p3,p3.zyx+31.32);return fract((p3.x+p3.y)*p3.z);}
vec2 hash22(vec2 p){vec3 p3=fract(vec3(p.xyx)*vec3(.1031,.1030,.0973));p3+=dot(p3,p3.yzx+33.33);return fract((p3.xx+p3.yz)*p3.zy);}
vec3 hash33(vec3 p3){p3=fract(p3*vec3(.1031,.1030,.0973));p3+=dot(p3,p3.yxz+33.33);return fract((p3.xxy+p3.yxx)*p3.zyx);}
float vnoise(vec3 x){vec3 i=floor(x),f=fract(x);f=f*f*f*(f*(f*6.-15.)+10.);
 return mix(mix(mix(hash13(i),hash13(i+vec3(1,0,0)),f.x),mix(hash13(i+vec3(0,1,0)),hash13(i+vec3(1,1,0)),f.x),f.y),
 mix(mix(hash13(i+vec3(0,0,1)),hash13(i+vec3(1,0,1)),f.x),mix(hash13(i+vec3(0,1,1)),hash13(i+vec3(1,1,1)),f.x),f.y),f.z);}
float vnoise2(vec2 x){vec2 i=floor(x),f=fract(x);f=f*f*(3.-2.*f);
 return mix(mix(hash12(i),hash12(i+vec2(1,0)),f.x),mix(hash12(i+vec2(0,1)),hash12(i+vec2(1,1)),f.x),f.y);}
const mat3 RM3=mat3(0.,.8,.6,-.8,.36,-.48,-.6,-.48,.64);
const mat2 RM2=mat2(.8,.6,-.6,.8);
float fbm3(vec3 p){float a=.5,s=0.;for(int i=0;i<5;i++){s+=a*vnoise(p);p=RM3*p*2.03;a*=.5;}return s;}
float fbm6(vec3 p){float a=.5,s=0.;for(int i=0;i<7;i++){s+=a*vnoise(p);p=RM3*p*2.03;a*=.5;}return s;}
float fbm2(vec2 p){float a=.5,s=0.;for(int i=0;i<5;i++){s+=a*vnoise2(p);p=RM2*p*2.03;a*=.5;}return s;}
float ridged(vec3 p){float a=.5,s=0.;for(int i=0;i<6;i++){float n=1.-abs(vnoise(p)*2.-1.);s+=a*n*n;p=RM3*p*2.07;a*=.5;}return s;}
vec2 voro(vec3 x){vec3 p=floor(x),f=fract(x);float a=8.,b=8.;for(int k=-1;k<=1;k++)for(int j=-1;j<=1;j++)for(int i=-1;i<=1;i++){
 vec3 g=vec3(i,j,k);vec3 r=g+hash33(p+g)-f;float d=dot(r,r);if(d<a){b=a;a=d;}else if(d<b)b=d;}return sqrt(vec2(a,b));}
vec2 voro2(vec2 x){vec2 p=floor(x),f=fract(x);float a=8.,b=8.;for(int j=-1;j<=1;j++)for(int i=-1;i<=1;i++){
 vec2 g=vec2(i,j);vec2 r=g+hash22(p+g)-f;float d=dot(r,r);if(d<a){b=a;a=d;}else if(d<b)b=d;}return sqrt(vec2(a,b));}
float sat(float x){return clamp(x,0.,1.);}
float ign(vec2 p){return fract(52.9829189*fract(dot(p,vec2(.06711056,.00583715))));}
`;
// Physically based single scattering, shared by the sky lookup and the planet.
export const ATMO = /* glsl */`
uniform vec3 uRay; uniform float uMie; uniform vec3 uMieAbs; uniform float uOzone; uniform vec3 uSunE;
const float RG=6360e3, RT=6440e3, HR=8000., HM=1200.;
vec2 rsi(vec3 o,vec3 d,float r){float b=dot(o,d),c=dot(o,o)-r*r,h=b*b-c;if(h<0.)return vec2(1e9,-1e9);h=sqrt(h);return vec2(-b-h,-b+h);}
vec3 optDepth(vec3 p,vec3 d,int n){float t=rsi(p,d,RT).y;float ds=t/float(n);vec3 o=vec3(0);for(int i=0;i<n;i++){vec3 q=p+d*(float(i)+.5)*ds;float h=max(length(q)-RG,0.);
 o+=vec3(exp(-h/HR),exp(-h/HM),max(0.,1.-abs(h-25e3)/15e3))*ds;}return o;}
vec3 extinct(vec3 o){return exp(-(uRay*o.x+uMie*(vec3(1.1)+uMieAbs)*o.y+uOzone*vec3(.65e-6,1.881e-6,.085e-6)*o.z));}
float hg(float c,float g){return (1.-g*g)/(12.566*pow(max(1.+g*g-2.*g*c,1e-4),1.5));}
vec3 scatter(vec3 o,vec3 d,vec3 sun,float tmax,int steps){
 vec2 a=rsi(o,d,RT);float t0=max(a.x,0.),t1=min(a.y,tmax);if(t1<=t0)return vec3(0);
 float ds=(t1-t0)/float(steps),mu=dot(d,sun);float pr=.0597*(1.+mu*mu),pm=hg(mu,.78);
 vec3 od=vec3(0),L=vec3(0);
 for(int i=0;i<steps;i++){vec3 p=o+d*(t0+(float(i)+.5)*ds);float h=max(length(p)-RG,0.);
  vec3 dn=vec3(exp(-h/HR),exp(-h/HM),max(0.,1.-abs(h-25e3)/15e3))*ds;od+=dn*.5;
  vec2 g=rsi(p,sun,RG);float sh=smoothstep(-60e3,60e3,(g.x>0.&&g.x<1e8)?-(sqrt(max(RG*RG-dot(p-sun*dot(p,sun),p-sun*dot(p,sun)),0.))-0.):60e3);
  if(g.x>0.&&g.x<1e8){float q=length(p-sun*dot(p,sun));sh=smoothstep(RG-40e3,RG,q);}
  vec3 T=extinct(od+optDepth(p,sun,5));
  L+=T*sh*(uRay*dn.x*pr+uMie*dn.y*pm);
  // cheap multiple scattering
  L+=T*sh*.045*(uRay*dn.x+uMie*dn.y)*.6;
  od+=dn*.5;}
 return L*uSunE;}
`;
export const LUTMAP = /* glsl */`
// sky-view lookup: u = azimuth from sun, v = non-linear elevation
vec2 dirToLut(vec3 d,vec3 sun){float el=asin(clamp(d.y,-1.,1.))/1.5707963;float v=.5+.5*sign(el)*sqrt(abs(el));
 vec2 a=normalize(d.xz+1e-6),b=normalize(sun.xz+1e-6);float az=acos(clamp(dot(a,b),-1.,1.))/3.14159265;return vec2(clamp(az,.002,.998),clamp(v,.002,.998));}
`;

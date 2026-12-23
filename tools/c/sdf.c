#include <math.h>
// distance from points to a swept elliptical tube. seg arrays of n samples: c(3) up(3) rx ry
void tube(const float*P,long np,const float*S,int n,float cap0,float cap1,float*D,float*SP,float*UU,float*VV,float cut){
 float mn[3]={1e9,1e9,1e9},mx[3]={-1e9,-1e9,-1e9};for(int i=0;i<n;i++)for(int k=0;k<3;k++){float r=fmaxf(S[i*8+6],S[i*8+7]);mn[k]=fminf(mn[k],S[i*8+k]-r);mx[k]=fmaxf(mx[k],S[i*8+k]+r);}
 #pragma omp parallel for schedule(static,20000)
 for(long q=0;q<np;q++){const float*p=P+q*3;float dd=0;for(int k=0;k<3;k++){float e=fmaxf(fmaxf(mn[k]-p[k],p[k]-mx[k]),0);dd+=e*e;}dd=sqrtf(dd);if(dd>cut){D[q]=dd+cut*0.2f;SP[q]=0;UU[q]=VV[q]=0;continue;}
  float best=1e9,bs=0,bu=0,bv=0;
  for(int i=0;i<n-1;i++){const float*a=S+i*8,*b=a+8;float t[3]={b[0]-a[0],b[1]-a[1],b[2]-a[2]};float l2=t[0]*t[0]+t[1]*t[1]+t[2]*t[2]+1e-12f;float w=((p[0]-a[0])*t[0]+(p[1]-a[1])*t[1]+(p[2]-a[2])*t[2])/l2;float wc=w<0?0:(w>1?1:w);
   float l=sqrtf(l2);t[0]/=l;t[1]/=l;t[2]/=l;float u[3];for(int k=0;k<3;k++)u[k]=a[3+k]+(b[3+k]-a[3+k])*wc;float du=u[0]*t[0]+u[1]*t[1]+u[2]*t[2];for(int k=0;k<3;k++)u[k]-=du*t[k];float ul=sqrtf(u[0]*u[0]+u[1]*u[1]+u[2]*u[2])+1e-9f;for(int k=0;k<3;k++)u[k]/=ul;
   float s[3]={t[1]*u[2]-t[2]*u[1],t[2]*u[0]-t[0]*u[2],t[0]*u[1]-t[1]*u[0]};float rx=a[6]+(b[6]-a[6])*wc,ry=a[7]+(b[7]-a[7])*wc;if(rx<1e-5f)rx=1e-5f;if(ry<1e-5f)ry=1e-5f;
   float v[3];for(int k=0;k<3;k++)v[k]=p[k]-(a[k]+(b[k]-a[k])*wc);float x=v[0]*s[0]+v[1]*s[1]+v[2]*s[2],y=v[0]*u[0]+v[1]*u[1]+v[2]*u[2],z=v[0]*t[0]+v[1]*t[1]+v[2]*t[2];
   float rz=(i==0&&w<0)?cap0*fminf(rx,ry):((i==n-2&&w>1)?cap1*fminf(rx,ry):fminf(rx,ry));if(rz<1e-5f)rz=1e-5f;
   float X=x/rx,Y=y/ry,Z=z/rz;float k0=sqrtf(X*X+Y*Y+Z*Z),k1=sqrtf(X*X/(rx*rx)+Y*Y/(ry*ry)+Z*Z/(rz*rz));float d=k1>1e-9f?k0*(k0-1)/k1:-fminf(rx,ry);
   if(d<best){best=d;bs=(i+wc)/(n-1);bu=X;bv=Y;}}
  D[q]=best;SP[q]=bs;UU[q]=bu;VV[q]=bv;}}

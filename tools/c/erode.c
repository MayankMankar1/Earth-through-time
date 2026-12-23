#include <math.h>
#include <stdlib.h>
#include <string.h>
static unsigned s=1;static float rf(){s=s*1664525u+1013904223u;return (s>>8)/16777216.f;}
void erode(float*h,int N,int drops,int seed,float ero,float dep,float cap){s=seed;int R=3;
 for(int d=0;d<drops;d++){float x=rf()*(N-3)+1,y=rf()*(N-3)+1,dx=0,dy=0,sp=1,w=1,sed=0;
  for(int l=0;l<90;l++){int i=x,j=y;float u=x-i,v=y-j;int k=j*N+i;float a=h[k],b=h[k+1],c=h[k+N],e=h[k+N+1];
   float gx=(b-a)*(1-v)+(e-c)*v,gy=(c-a)*(1-u)+(e-b)*u,hh=a*(1-u)*(1-v)+b*u*(1-v)+c*(1-u)*v+e*u*v;
   dx=dx*.06f-gx*.94f*1.f;dy=dy*.06f-gy*.94f;float L=sqrtf(dx*dx+dy*dy);if(L<1e-9f){float t=rf()*6.28f;dx=cosf(t);dy=sinf(t);L=1;}dx/=L;dy/=L;x+=dx;y+=dy;
   if(x<R+1||y<R+1||x>=N-R-2||y>=N-R-2)break;int i2=x,j2=y;float u2=x-i2,v2=y-j2;int k2=j2*N+i2;float n=h[k2]*(1-u2)*(1-v2)+h[k2+1]*u2*(1-v2)+h[k2+N]*(1-u2)*v2+h[k2+N+1]*u2*v2;float dh=n-hh;
   float c0=fmaxf(-dh*sp*w*cap,.00002f);
   if(sed>c0||dh>0){float am=dh>0?fminf(dh,sed):(sed-c0)*dep;sed-=am;h[k]+=am*(1-u)*(1-v);h[k+1]+=am*u*(1-v);h[k+N]+=am*(1-u)*v;h[k+N+1]+=am*u*v;}
   else{float am=fminf((c0-sed)*ero,-dh);float W=0;for(int q=-R;q<=R;q++)for(int p=-R;p<=R;p++){float r=R-sqrtf(p*p+q*q);if(r>0)W+=r;}for(int q=-R;q<=R;q++)for(int p=-R;p<=R;p++){float r=R-sqrtf(p*p+q*q);if(r>0)h[k+q*N+p]-=am*r/W;}sed+=am;}
   sp=sqrtf(fmaxf(sp*sp-dh*4.f,0.01f));w*=.985f;}}}
void thermal(float*h,int N,int it,float t){for(int n=0;n<it;n++)for(int j=1;j<N-1;j++)for(int i=1;i<N-1;i++){int k=j*N+i;int o[4]={1,-1,N,-N};for(int q=0;q<4;q++){float d=h[k]-h[k+o[q]];if(d>t){float m=(d-t)*.25f;h[k]-=m;h[k+o[q]]+=m;}}}}

export const QUAD = `#version 300 es
void main(){ vec2 p = vec2((gl_VertexID<<1)&2, gl_VertexID&2); gl_Position = vec4(p*2.-1.,0.,1.); }`;

// Einmal gebacken: kachelbares Rissmuster (r grob, g fein, a sehr grob) und Rauschen (b)
export const BAKE = `#version 300 es
precision highp float;
uniform sampler2D uNoise; out vec4 o;
vec2 h2(vec2 p){ return fract(sin(vec2(dot(p,vec2(127.1,311.7)),dot(p,vec2(269.5,183.3))))*43758.5453); }
float edge(vec2 x, float n){
  x*=n; vec2 g=floor(x), f=fract(x), mr=vec2(0.), mg=vec2(0.); float md=8.;
  for(int j=-1;j<=1;j++) for(int i=-1;i<=1;i++){ vec2 b=vec2(i,j), r=b+h2(mod(g+b,n))-f; float d=dot(r,r); if(d<md){md=d;mr=r;mg=b;} }
  md=8.;
  for(int j=-2;j<=2;j++) for(int i=-2;i<=2;i++){ vec2 b=mg+vec2(i,j), r=b+h2(mod(g+b,n))-f; if(dot(mr-r,mr-r)>1e-5) md=min(md,dot(.5*(mr+r),normalize(r-mr))); }
  return md;
}
void main(){
  vec2 u=gl_FragCoord.xy/1024.; vec4 n=texture(uNoise,u), k=texture(uNoise,u*3.);
  vec2 w=u+(n.rg-.5)*.022+(k.rg-.5)*.016;
  o=vec4(edge(w,5.), edge(w+.31,13.), n.b, edge(w+.67,3.));
}`;

export const ICE = `#version 300 es
precision highp float;
out vec4 o;
uniform vec2 uCenter, uRes;
uniform float uScale, uTime, uIce, uCrack, uFlash;
uniform mat3 uRot;                                // Würfel, lokal -> Welt
uniform sampler2D uNoise, uCells, uGlyph, uBack;

const vec3 B = vec3(.80,.80,.60);
const float R = .20, PLANE = -.95, CAM = 9.;

vec4 nz(vec2 p){ return textureLod(uNoise,p,0.); }
float bump(vec3 p){ return (nz(p.xy*.16+p.z*.10+.2).r + nz(p.zy*.17+p.x*.09+.4).g + nz(p.xz*.17+p.y*.08+.7).b - 1.5); }
float ice(vec3 p){
  vec3 q=abs(p)-B+R;
  float d=min(max(q.x,max(q.y,q.z)),0.)+length(max(q,0.))-R;
  d+=bump(p)*.10;
  if(uIce<.999) d=max(d, p.y-mix(-1.,1.05,uIce)-(nz(p.xz*.4).b-.5)*.35);
  return d;
}
vec3 nIce(vec3 p){
  vec2 e=vec2(.006,-.006);
  vec3 n=normalize(e.xyy*ice(p+e.xyy)+e.yyx*ice(p+e.yyx)+e.yxy*ice(p+e.yxy)+e.xxx*ice(p+e.xxx));
  vec4 a=nz(p.xy*.75+p.z*.6), b=nz(p.zy*.8+p.x*.5+.3);
  return normalize(n+(vec3(a.r,a.g,b.r)-.5)*.13);
}
float box(vec2 p, vec2 c, vec2 b, float s){ vec2 d=smoothstep(b+s,b-s,abs(p-c)); return d.x*d.y; }
float env(vec3 d){                                // schwarzes Studio mit harten Lichtleisten
  float w=nz(d.xy*.35+.1).r-.5;
  vec2 q=d.xy+w*.28;
  float c=.02+.22*smoothstep(.2,.95,d.z);
  c+=15.*box(q,vec2(-.62,.40),vec2(.10,.30),.03);
  c+=13.*box(q,vec2(.22,.74),vec2(.40,.055),.03);
  c+=11.*box(q,vec2(.80,.10),vec2(.05,.42),.03);
  c+=8.*box(q,vec2(-.20,-.80),vec2(.46,.05),.03);
  return c;
}
float behind(vec3 p, vec3 d){                     // Papier mit den Nachbarbuchstaben
  if(d.z>-.06) return env(d)*.5;
  vec2 q=p.xy+d.xy*((PLANE-p.z)/d.z);
  q*=CAM/(CAM-PLANE);
  vec2 uv=(uCenter+q*uScale)/uRes;
  float c=dot(textureLod(uBack,vec2(uv.x,1.-uv.y),0.).rgb,vec3(.333));
  return c*c;
}
float glyph(vec2 q){ return textureLod(uGlyph,vec2(q.x,-q.y)/1.56+.5,1.).a; }

// Strecke p..p+d*L im Würfel: eingefrorenes C, Blasen, Trübung
bool inside(inout float T, inout float col, vec3 p, vec3 d, float L){
  float z0=.15, a=(z0-p.z)/d.z, b=(-z0-p.z)/d.z, s0=max(min(a,b),0.), s1=min(max(a,b),L);
  float hit=-1.; 
  if(abs(p.z)<z0&&abs(d.z)<.02){ s0=0.; s1=L; }
  if(s1>s0) for(int i=0;i<8;i++){
    float t=mix(s0,s1,float(i)/7.); vec3 q=p+d*t;
    vec2 w=(vec2(nz(q.xy*.9).r,nz(q.xy*.9+.5).g)-.5)*.018;
    if(glyph(q.xy+w)>.5){ hit=t; break; }
  }
  float M=hit>=0.?hit:L;
  for(int j=0;j<3;j++){                           // kleine Luftblasen
    float z=.44-.30*float(j), t=(z-p.z)/d.z;
    if(t<0.||t>M) continue;
    vec2 q=(p+d*t).xy*7.+float(j)*3.7, g=floor(q), f=fract(q)-.5;
    vec2 h=fract(sin(vec2(dot(g,vec2(12.9,78.2)),dot(g,vec2(39.3,11.1))))*43758.5);
    f-=(h-.5)*.6; float r=length(f), Q=.05+.10*h.x*h.y, on=step(.70,fract(h.x*7.+h.y*3.));
    float ring=on*smoothstep(Q,Q-.03,r)*smoothstep(Q*.45,Q*.9,r), hi=on*smoothstep(.03,.0,length(f-vec2(-.3,.35)*Q));
    col+=T*(ring*.10+hi*.9); T*=1.-ring*.75;
  }
  for(int i=0;i<3;i++){                           // Schlieren, wie eingefrorenes Wasser
    float z=.36-.30*float(i), t=(z-p.z)/d.z;
    if(t<0.||t>M) continue;
    vec3 q=p+d*t; vec4 m=nz(q.xy*vec2(.42,.20)+float(i)*.37), f=nz(q.xy*vec2(1.4,.6)+float(i)*.21);
    float v=pow(1.-abs(2.*m.g-1.),14.)*smoothstep(.45,.75,f.r)*exp(-dot(q.xy,q.xy)*1.6);
    float on=.18+.6*(1.-glyph(q.xy)); col+=T*v*on*f.b*.8; T*=1.-v*on*.7;
  }
  T*=exp(-M*.05);
  if(hit>=0.){ vec3 q=p+d*hit; col+=T*(.004+.02*smoothstep(.0,.12,hit-s0)*nz(q.xy*1.2+q.z).r+uFlash*.05); return true; }
  return false;
}

void main(){
  vec2 s=(gl_FragCoord.xy-uCenter)/uScale;
  vec3 ro=vec3(0.,0.,CAM), rd=normalize(vec3(s,0.)-ro), r0=ro*uRot, d=rd*uRot, p;
  float te=-1.;
  if(uIce>.004){
    vec3 k=1./d, n1=k*r0, kk=abs(k)*(B+.09), a=-n1-kk, b=-n1+kk;
    float tn=max(max(a.x,a.y),max(a.z,0.)), tf=min(min(b.x,b.y),b.z);
    if(tn<tf){ float t=tn; for(int i=0;i<48;i++){ float h=ice(r0+d*t); if(h<.0015){ te=t; break; } t+=h*.85; if(t>tf) break; } }
  }
  if(te<0.){                                      // weicher Schatten auf dem Papier
    vec2 q=(s-vec2(.05,-.09))*mat2(uRot[0].xy,uRot[1].xy);
    vec2 e=abs(q)-.62; float g=length(max(e,0.))+min(max(e.x,e.y),0.);
    float a=.20*smoothstep(.42,.0,g)*uIce; o=vec4(0.,0.,0.,a); return;
  }
  float col=0., T=1.;
  p=r0+d*te; vec3 n=nIce(p);
  float F=.03+.97*pow(1.-clamp(-dot(d,n),0.,1.),5.);
  col+=F*env(uRot*reflect(d,n)); T*=1.-F;
  // helle, gebrochene Glanzstellen an den geschmolzenen Kanten
  vec3 nw=uRot*n; float rim=smoothstep(.97,.72,n.z);
  float gl1=smoothstep(.56,.66,nz(p.xy*vec2(.55,.9)+p.z*.5+.15).b+nz(p.xy*2.2).r*.16-.08)*rim*smoothstep(.0,.4,dot(nw,normalize(vec3(-.55,.70,.15)))+.12);
  col+=T*gl1*.75; T*=1.-gl1*.8;
  vec4 sc=textureLod(uCells,p.xy*.34+p.z*.3+.12,1.);
  float cr=min(exp(-sc.a*130.)*uCrack+exp(-sc.r*110.)*max(uCrack-.3,0.)*1.2+exp(-sc.g*90.)*max(uCrack-.65,0.)*1.1+uCrack*uCrack*.10*sc.b,.95);
  col+=T*cr*(.72+uFlash); T*=1.-cr;

  d=refract(d,n,1./1.31); p-=n*.008; bool done=false;
  for(int b=0;b<3;b++){
    float t=.004;
    for(int i=0;i<28;i++){ float h=-ice(p+d*t); if(h<.002) break; t+=h*.9; }
    if(inside(T,col,p,d,t)){ done=true; break; }
    p+=d*t; n=-nIce(p); vec3 r=refract(d,n,1.31);
    if(dot(r,r)<.5){ d=reflect(d,n); p+=n*.008; T*=.92; continue; }
    float f2=.03+.6*pow(1.-clamp(-dot(d,n),0.,1.),4.);
    col+=T*(1.-f2)*behind(uRot*p,uRot*r)+T*f2*env(uRot*reflect(d,n))*.3; done=true; break;
  }
  if(!done) col+=T*env(uRot*d)*.35;
  col=col/(1.+max(0.,col-.8)*.7);
  col=pow(clamp(col,0.,1.),1./2.2);
  col=mix(col,col*col*(3.-2.*col),.55);
  col+=(fract(sin(dot(floor(gl_FragCoord.xy/1.5),vec2(12.9898,78.233)))*43758.5453)-.5)*.055;
  o=vec4(vec3(clamp(col,0.,1.)),1.);
}`;

export const FXAA = `#version 300 es
precision highp float;
uniform sampler2D uTex; uniform vec2 uPx; out vec4 o;
float l(vec4 c){ return dot(c.rgb,vec3(.299,.587,.114))+1.-c.a; }
void main(){
  vec2 v=gl_FragCoord.xy*uPx; vec4 M=texture(uTex,v);
  float m=l(M),a=l(texture(uTex,v+vec2(-1,-1)*uPx)),b=l(texture(uTex,v+vec2(1,-1)*uPx)),c=l(texture(uTex,v+vec2(-1,1)*uPx)),d=l(texture(uTex,v+vec2(1,1)*uPx));
  float lo=min(m,min(min(a,b),min(c,d))),hi=max(m,max(max(a,b),max(c,d)));
  o=M; if(hi-lo<max(.06,hi*.12)) return;
  vec2 g=vec2(-((a+b)-(c+d)),(a+c)-(b+d)); float r=max((a+b+c+d)*.03125,.0078);
  g=clamp(g/(min(abs(g.x),abs(g.y))+r),-8.,8.)*uPx;
  vec4 A=.5*(texture(uTex,v+g*(1./3.-.5))+texture(uTex,v+g*(2./3.-.5)));
  vec4 B=A*.5+.25*(texture(uTex,v-g*.5)+texture(uTex,v+g*.5));
  float lb=l(B); o=(lb<lo||lb>hi)?A:B;
}`;

// Splitter: das letzte Bild des Würfels fliegt in Scherben auseinander
export const SHARD_V = `#version 300 es
in vec2 aPos, aCen; in vec4 aRnd;
uniform vec2 uRes, uMid; uniform float uT, uScale;
out vec2 vUv; out vec3 vBar; out float vLit, vA;
void main(){
  float t=uT; vec2 l=aPos-aCen, dir=(aCen-uMid)/uScale;
  vec3 ax=normalize(aRnd.xyz-.5+.001); float an=t*(2.+9.*aRnd.w), c=cos(an), s=sin(an);
  vec3 v=vec3(l,0.); v=v*c+cross(ax,v)*s+ax*dot(ax,v)*(1.-c);
  float e=1.-exp(-t*5.);
  vec2 p=aCen+dir*uScale*e*(1.1+1.7*aRnd.x)+vec2((aRnd.y-.5)*.8,.35+.9*aRnd.z)*uScale*e*.8;
  p.y-=4.6*uScale*t*t;
  float z=(aRnd.w*2.6*e)*uScale+v.z, f=1./max(.25,1.-z/(uScale*6.));
  p=uMid+(p+v.xy-uMid)*f;
  vUv=aPos/uRes; vBar=vec3(gl_VertexID%3==0,gl_VertexID%3==1,gl_VertexID%3==2);
  vec3 n=vec3(0,0,1); n=n*c+cross(ax,n)*s+ax*dot(ax,n)*(1.-c);
  vLit=pow(abs(n.x*.5+n.y*.6+n.z*.62),6.); vA=1.-smoothstep(.70,1.1,t);
  gl_Position=vec4(p/uRes*2.-1.,0.,1.);
}`;
export const SHARD_F = `#version 300 es
precision highp float;
in vec2 vUv; in vec3 vBar; in float vLit, vA; uniform sampler2D uShot; uniform float uT; out vec4 o;
void main(){
  vec4 t=texture(uShot,vUv); if(t.a<.5) discard;
  float e=min(vBar.x,min(vBar.y,vBar.z)), k=smoothstep(0.,.08,uT);
  float c=mix(t.r,t.r*.8+.05,k)+vLit*.75*k+smoothstep(.05,0.,e)*.5*k;
  float a=mix(1.,.93,k)*vA; o=vec4(vec3(min(c,1.))*a,a);
}`;

/*
 * The sculptures. Each is a small distance field, lit like marble and drawn at one ray per cell,
 * so a whole figure costs about as much as a thumbnail. The second pass sets the cells.
 *
 * Shader text is sent to visitors exactly as written, so names in it are short and explained here.
 * Given to both passes:
 *   uN     size of the grid, in cells            uT     time in seconds
 *   uW     1 on desktop, 0 on phones
 * Pass one (CARVE):
 *   uA uB  the figures to draw; -1 is none       uLook  which way the pointer turns them
 *   uUp    0 to 1 as the cube first assembles    uM uS uV  the cube's pose, moving side and move
 * Pass two (SET):
 *   uG     the grid from pass one                uC     size of a cell, in pixels
 *   uK     how far a change has come             uP uQ  the blue piece before and after: x, y, size
 *   uPt    the pointer, in pixels                uIn uF how far the page has opened; how much shows
 *   uInk uBlue  the theme's colours; pass one has uInk too, as on black the cube's top is its brightest side
 * Shapes give the distance from p to their surface: box, cap (a rod from a to b), cyl (upright
 * cylinder), can (one at height y). Figures give that and a material: 1 is stone, 2 is blue.
 * add joins a shape to a figure, map picks the figure F, nor finds the surface's direction, and
 * see follows one ray and lights what it meets.
 */
export const VERT = `#version 300 es
void main(){gl_Position=vec4(vec2(gl_VertexID&1,gl_VertexID>>1)*4.-1.,0.,1.);}`;

/** Pass one: brightness in red; in green, over .5 for blue parts, else a finer tone, for the figures uA and uB.
 * That tone stops at .4, or the brightest edges of the stone would turn blue.
 * On desktop (uW is 1) the figure keeps to the right 58 of the canvas's 80 vw; the rest is ground.
 * On upright phones it fills what 160 cells of text leave free, above the uLow cells a browser's bar may cover.
 * The cube starts from a real puzzle (Slothouber and Graatsma's): six 1x2x2 blocks and three single
 * cubes that only fit one way; three of the blocks are cut in two here. uUp brings the pieces together
 * when the page opens. Then, again and again, they spread (uV.x), the side facing uS lifts off (uV.y),
 * it turns by uV.w and the rest by uV.z, and all of it closes in a new arrangement. uM is how it lies. *
 * The figures:
 * - a capsule: one half fluted like a column, one half blue, its beads drifting out between them
 * - a round labyrinth: four ring walls, each with one way through, and a ball that knows the route
 * - a telescope, and the one star it is pointed at
 */
export const CARVE = `#version 300 es
precision highp float;precision highp int;
uniform vec2 uN,uLook;uniform float uT,uUp,uW,uLow;uniform vec3 uS,uInk;uniform vec4 uV;uniform mat3 uM;uniform int uA,uB;out vec4 o;
int F;
mat2 rot(float a){float c=cos(a),s=sin(a);return mat2(c,-s,s,c);}
float box(vec3 p,vec3 b,float r){vec3 q=abs(p)-b+r;return length(max(q,0.))+min(max(q.x,max(q.y,q.z)),0.)-r;}
float cap(vec3 p,vec3 a,vec3 b,float r,float s){vec3 q=p-a,d=b-a;float h=clamp(dot(q,d)/dot(d,d),0.,1.);return length(q-d*h)-mix(r,s,h);}
float cyl(vec3 p,float r,float h,float e){vec2 d=vec2(length(p.xz)-r,abs(p.y)-h)+e;return length(max(d,0.))+min(max(d.x,d.y),0.)-e;}
float can(vec3 p,float y,float r,float h,float e){p.y-=y;return cyl(p,r,h,e);}
vec2 add(vec2 a,float d,float m){return d<a.x?vec2(d,m):a;}
float open(float i){return uV.x+(1.6+i*.35)*pow(1.-uUp,2.);}
vec3 spin(vec3 v,float a){return v*cos(a)+cross(uS,v)*sin(a)+uS*dot(uS,v)*(1.-cos(a));}
float leaf(vec3 p,float i){float o=open(i),h=.982;p-=vec3(-1.-o,.5,-.5);
if(mod(i,2.)>.5){p.y=abs(p.y)-.5-o*.3;h=.482;}return box(p,vec3(.482,h,.982),.03);}
vec2 cube(vec3 p){
p.xz*=rot(-.7+.18*sin(uT*.26));
p=uM*((p+vec3(0.,.04,0.))/.56)+uS*uV.y*.45;
vec3 b=spin(p,-uV.z),g=spin(p-uS*uV.y,-uV.w);float f=box(b,vec3(.482),.03);
for(int i=0;i<3;i++){float k=uS[i],j=float(i);vec3 u=k<-.5?g:b,v=k>.5?g:b;
f=min(f,min(leaf(i==0?u:i==1?u.yzx:u.zxy,j),leaf(i==0?-v:i==1?-v.yzx:-v.zxy,j+3.)));}
float h=uS.x+uS.y+uS.z;f=min(f,box((h<0.?g:b)+1.,vec3(.482),.03));
return add(vec2(f*.56,1.),box((h>0.?g:b)-1.-open(6.)*1.25,vec3(.482),.03)*.56,2.);}
vec2 capsule(vec3 p){
p.xz*=rot(.50+.12*sin(uT*.35));float g=.24+.05*sin(uT*.8);
vec3 q=vec3(dot(p.xy,vec2(.74,.673)),dot(p.xy,vec2(-.673,.74)),p.z);
float a=atan(q.z,q.y),l=length(q.yz);
float A=length(vec3(q.x-clamp(q.x,-.80,0.),q.yz))-.43,B=length(vec3(q.x-clamp(q.x,0.,.80),q.yz))-.43;
float fl=.020*abs(sin(a*8.))*smoothstep(-.98,-.80,q.x)*smoothstep(-g-.05,-g-.09,q.x);
A=max(max(A+fl,q.x+g),-(A+.075));B=max(max(B,g-q.x),-(B+.075));
float f=9.;for(float i=0.;i<9.;i++){float w=i*2.4+uT*.25;
f=min(f,length(q-vec3((i-4.)*.085,(.10+.20*fract(i*.62))*vec2(cos(w),sin(w))))-.082);}
vec2 r=add(vec2(A*.85,1.),f,1.);return add(r,B,2.);}
vec2 column(vec3 p){
p.xz*=rot(.36+.16*sin(uT*.3));float a=atan(p.z,p.x),l=length(p.xz);vec2 r=vec2(9.,1.);
float g=.035+.03*sin(uT*.8);
for(float i=0.;i<6.;i++){float y=-.92+i*(.255+g),R=.40-.018*i;float fl=.022*abs(sin(a*8.));
vec3 q=p-vec3((i==3.?.13:0.),y,0.);float d=cyl(q,R-(i==3.?.0:fl),.12,.01);r=add(r,d*.85,i==3.?2.:1.);}
float t=-.92+6.*(.255+g);
r=add(r,max(l-mix(.30,.52,smoothstep(t-.13,t+.06,p.y)),abs(p.y-t+.03)-.09)*.7,1.);
r=add(r,can(p,t+.13,.58,.07,.015),1.);
r=add(r,can(p,-1.10,.50,.045,.03),1.);return add(r,can(p,-1.22,.62,.06,.015),1.);}
vec2 scales(vec3 p){
p.xz*=rot(.35+.12*sin(uT*.3));float k=.20+.03*sin(uT*.9);
vec2 r=vec2(can(p,-.1,.045,.98,.01),1.);
r=add(r,can(p,-1.1,.42,.06,.02),1.);r=add(r,can(p,-1.,.24,.06,.02),1.);
r=add(r,length(p-vec3(0.,.98,0.))-.09,1.);
vec3 b=p-vec3(0.,.80,0.);b.xy*=rot(-k);r=add(r,box(b,vec3(1.02,.036,.045),.01),1.);
for(float s=-1.;s<2.;s+=2.){vec3 e=vec3(s*1.*cos(k),.80+s*1.*sin(k),0.),q=p-e;
float a=atan(q.z,q.x),n=2.0944;a=mod(a+n*.5,n)-n*.5;float l=length(q.xz);
r=add(r,cap(vec3(l*cos(a),q.y,l*sin(a)),vec3(0.),vec3(.36,-.86,0.),.020,.020),1.);
vec3 c=q-vec3(0.,-.80,0.);float pan=max(abs(length(c)-.40)-.028,c.y+.08);r=add(r,pan,1.);
if(s<0.)r=add(r,length(c-vec3(0.,-.04,0.))-.27,1.);else r=add(r,length(c-vec3(0.,-.02,0.))-.21,2.);}
return r;}
vec3 ball;
void route(){
float u=mod(uT*.4+2.5,8.),k=smoothstep(0.,1.,fract(u));
float a=u<1.?1.57:u<2.?mix(1.57,3.6,k):u<3.?3.6:u<4.?mix(3.6,.9,k):u<5.?.9:u<6.?mix(.9,2.9,k):2.9;
float r=u<1.?mix(1.5,1.08,k):u<2.?1.08:u<3.?mix(1.08,.785,k):u<4.?.785:u<5.?mix(.785,.495,k):u<6.?.495:u<7.?mix(.495,0.,k):0.;
ball=vec3(r*cos(a),r*sin(a),.115*(u<1.?k:u>7.?1.-k:1.));}
float ring(vec2 q,float l,float R,float a){vec2 e=vec2(q.x*cos(a)+q.y*sin(a),q.y*cos(a)-q.x*sin(a));
return max(abs(l-R)-.036,-max(abs(e.y)-.135,-e.x));}
float bar(vec2 q,float R,float a){vec2 e=vec2(q.x*cos(a)+q.y*sin(a),q.y*cos(a)-q.x*sin(a));
return max(abs(e.x-R)-.15,abs(e.y)-.036);}
vec2 labyrinth(vec3 p){
p.yz*=rot(-.86);p.xz*=rot(.12*sin(uT*.3));vec2 q=p.xz;float l=length(q);
float w=min(min(ring(q,l,1.22,1.57),ring(q,l,.93,3.6)),min(ring(q,l,.64,.9),ring(q,l,.35,2.9)));
w=min(w,min(bar(q,1.08,5.2),min(bar(q,.785,5.4),bar(q,.495,4.7))));
float f=max(w,abs(p.y-.05)-.13);f=min(f,can(p,-.12,1.32,.06,.015));
return add(vec2(f*.9,1.),length(p-vec3(ball.x,.05,ball.y))-ball.z,2.);}
vec2 scope(vec3 p){
p.xz*=rot(.42+.10*sin(uT*.3));vec3 o=p-vec3(.16,.10,0.);float k=.60+.02*sin(uT*.5);
vec2 d=vec2(-cos(k),sin(k));vec3 q=vec3(dot(o.xy,vec2(d.y,-d.x)),dot(o.xy,d),o.z);
float f=can(q,.12,.225,.62,.01);
f=min(f,can(q,.86,.30,.22,.02));f=max(f,-can(q,1.05,.245,.16,.01));
f=min(f,can(q,-.16,.262,.035,.01));f=min(f,can(q,.40,.262,.035,.01));f=min(f,can(q,-.49,.255,.035,.01));
f=min(f,can(q,-.68,.160,.20,.01));f=min(f,can(q,-.88,.185,.03,.01));
f=min(f,can(q,-1.00,.110,.14,.01));f=min(f,can(q,-1.15,.160,.04,.015));
f=min(f,length(o-vec3(0.,-.32,0.))-.13);f=min(f,can(o,-.44,.17,.05,.015));
vec3 l=o-vec3(0.,-.46,0.);float a=atan(l.z,l.x)+.5,n=2.0944;a=mod(a+n*.5,n)-n*.5;float r=length(l.xz);
l=vec3(r*cos(a),l.y,r*sin(a));
f=min(f,cap(l,vec3(.08,0.,0.),vec3(.60,-.88,0.),.062,.040));f=min(f,cap(l,vec3(0.,-.46,0.),vec3(.34,-.46,0.),.020,.020));
vec3 s=o-vec3(d*1.62,0.);return add(vec2(f*.9,1.),length(s)-.15-.008*sin(uT*2.),2.);}
vec2 map(vec3 p){return F==0?cube(p):F==1?capsule(p):F==2?column(p):F==3?scales(p):F==4?labyrinth(p):scope(p);}
vec3 nor(vec3 p){vec2 h=vec2(.0016,-.0016);return normalize(h.xyy*map(p+h.xyy).x+h.yyx*map(p+h.yyx).x+h.yxy*map(p+h.yxy).x+h.xxx*map(p+h.xxx).x);}
vec2 see(vec2 uv,int f){
F=f;if(f<0)return vec2(0.);
route();
float lift=f==0?-.62:f>3?.12:f==2?.13:.22;
if(uW<1.&&f>0)uv*=f==2?.9:f==4?.76:f==5?.88:.8;
if(f==0)uv=uv*mix(.9,1.24,uW)-vec2(.2*uW,.02);if(f==5)uv=uv*1.24-vec2(.14,.02);if(f==4)uv=uv*1.12-vec2(0.,.04);
if(f==2)uv=uv*1.16+vec2(0.,-.03);if(f==1)uv=uv-vec2(.04,.04);
if(f==3)uv=uv*1.1-vec2(.07,0.);
vec3 a=vec3(0.,lift*5.,5.),d=normalize(vec3(uv*.273,-1.));
float c=atan(lift);a.yz=vec2(0.,length(a.yz));mat2 v=rot(c+uLook.y*.12);a.yz*=v;d.yz*=v;mat2 h=rot(uLook.x*.28);a.xz*=h;d.xz*=h;
float t=2.9;vec2 m;for(int i=0;i<90;i++){m=map(a+d*t);if(m.x<.0015)break;t+=m.x*.9;if(t>8.)return vec2(0.);}
vec3 p=a+d*t,n=nor(p),L=normalize(f==0?vec3(-.34,1.2,.66):f==5?vec3(.30,.80,.75):f==1?vec3(-.35,.75,.85):vec3(-.55,.85,.62));
float s=1.,k=.03;for(int i=0;i<26;i++){float q=map(p+n*.01+L*k).x;s=min(s,9.*q/k);k+=clamp(q,.02,.16);if(s<.01||k>2.6)break;}
float ao=0.,w=1.;for(float i=1.;i<5.;i++){float q=.05*i;ao+=w*(q-map(p+n*q).x);w*=.7;}ao=clamp(1.-3.2*ao,0.,1.);
float l=.80*max(dot(n,L),0.)*clamp(s,0.,1.)+.11*ao+.30*ao*max(dot(n,normalize(vec3(.35,-.1,1.))),0.);
l+=.25*pow(max(dot(reflect(d,n),L),0.),14.)*clamp(s,0.,1.);
if(f==0||f==1||f==5)l+=.20*ao*max(dot(n,-d),0.);
l*=mix(.35,1.,smoothstep(.05,.55,dot(n,-d)));
if(f==0)l+=ao*mix(.27,.34*n.y+.06,smoothstep(.2,.8,uInk.r));
if(m.y==2.)return vec2(.30+.85*l,1.);
return vec2(max(.02,pow(smoothstep(.0,.92,l),1.05)),min(l*.3,.4));}
void main(){vec2 n=uN,q=gl_FragCoord.xy;if(uW>0.){n.x*=.725;q+=n-uN;}else{float f=n.y-uLow-160.;n.y=clamp(f,74.,n.x);q-=vec2(.1*n.x,uLow+max(0.,f-n.y)*.4);}vec2 uv=(2.*q-n)/min(n.x,n.y)*1.14;if(uv.y>1.4){o=vec4(0.);return;}vec2 a=see(uv,uA);vec2 b=uA==uB?a:see(uv,uB);o=vec4(a,b);}`;

/**
 * Pass two: squares. Dithered from the brightness.
 * In order:
 * - noise with the clumps taken out, so tones look engraved rather than patterned
 * - while figures change, the blue piece stays whole: it glides from its old place and size (uP) to
 *   its new one (uQ). The old stone falls away, furthest from it first; the new stone rises around it
 * - dust: only empty cells may borrow from the figure, so solid parts stay solid
 * - the gap is counted in whole screen pixels, so it never vanishes on ordinary displays
 * - the ground the figure stands in: larger, fainter squares that come and go
 * - every cell of a figure is filled, so the whole shape shows on black and on paper. On black the stone
 *   has nine tones, from near black to white, and grain only mixes neighbours. On paper (uInk is dark) a
 *   cell is pale where lit and dark where shaded, and the ground is white
 * The ground runs to the edges of the screen and fades only towards text: to the left on desktop, and
 * on upright phones along a slant that rises to the right.
 */
export const SET = `#version 300 es
precision highp float;
uniform sampler2D uG;uniform vec2 uN,uPt;uniform float uC,uK,uT,uIn,uF,uW;uniform vec3 uInk,uBlue,uP,uQ;out vec4 o;
float hash(vec2 p){p=fract(p*vec2(123.34,456.21));p+=dot(p,p+45.32);return fract(p.x*p.y);}
float grain(vec2 c){float n=0.;for(int y=-1;y<2;y++)for(int x=-1;x<2;x++)n+=hash(c+vec2(x,y)+.5);
return clamp(.5+(hash(c+.5)-n/9.)*1.05,0.,1.);}
vec4 at(vec2 p){p/=uN;return p==clamp(p,0.,1.)?texture(uG,p):vec4(0.);}
void main(){
vec2 px=gl_FragCoord.xy,c=floor(px/uC);
float h=hash(c+.5),h2=hash(c.yx+7.3);
vec2 dir=vec2(cos(h*6.283),sin(h*6.283));
vec2 pt=c-uPt/uC;float near=exp(-dot(pt,pt)/60.);
vec2 p=c+.5+dir*near*3.*h2;
if(at(p).x+at(p).z<.01)p+=dir*step(.984,hash(c*1.7+3.1))*(8.+16.*h2)*(.8+.2*sin(uT*.6+h*20.));
vec2 v=at(p).xy;
if(uK>0.){
float k=2.*uK-1.;
vec2 e=clamp(4.*(vec2(length(p-uP.xy),length(p-uQ.xy))/min(uN.x,uN.y)+.15*h2+.25+1.3*vec2(k,-k)),0.,1.);
vec2 fall=vec2(dir.x*5.,22.*h2);
v=at(p+fall*e.x*e.x).xy*step(e.x,.1+.85*h);
vec2 w=at(p+fall*e.y*e.y).zw*step(e.y,.1+.85*h);v=v*step(v.y,.5)+w*step(w.y,.5);
k=smoothstep(.2,.8,uK);float q=smoothstep(.3,.7,k);
vec2 d=(p-mix(uP.xy,uQ.xy,k)-vec2(0.,.05*uN.y*sin(3.14159*k)))/mix(uP.z,uQ.z,k);
vec2 a=at(uP.xy+d*uP.z).xy,b=at(uQ.xy+d*uQ.z).zw;
a*=step(.5,a.y)*(1.-q);b*=step(.5,b.y)*q;
if(a.y+b.y>.01+.98*h2)v=vec2((a.x+b.x)/(a.y+b.y),1.);}
float on=step(grain(c)*.8+.06,v.x);
vec2 i=mod(px,uC);
float D=clamp(uInk.r*1.18-.08,0.,1.);vec3 T=mix(vec3(1.),vec3(.92,.91,.88),D);float a=step(.01,v.x);
vec3 col=v.y>.5?uBlue*(.45+.6*v.x):mix(mix(vec3(.2,.23,.29),mix(vec3(.64,.69,.77),T,smoothstep(.2,.32,v.y)),on),mix(vec3(.12,.12,.135),T,min(1.,floor(v.y*25.+grain(c))/8.)),D*D);
vec2 C=floor(c/4.),e=(fract(px/uC/4.)-.5);float H=hash(C+.3),w=.5+.5*sin(uT*(.3+H)+H*40.);
vec2 r=(C*4.+2.)/uN-.5;float field=(uW>0.?smoothstep(-.5,.05,r.x):smoothstep(-.03,.15,.36*r.x-.02-r.y))*(step(.72,H)*w*.115+exp(-dot(pt,pt)/420.)*.16*H);
float bg=field*step(max(abs(e.x),abs(e.y)),.43)*uIn*uF*mix(4.,1.,D);
a*=step(max(i.x,i.y),uC-max(1.,floor(uC*.18)));o=vec4(col*a+T*bg*(1.-a),a+bg*(1.-a));
}`;

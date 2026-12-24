// Car bodies. Each one is a skin wrapped round an outline, so arches, lights and glass follow the shape.
import * as THREE from 'three';
import {clamp,lerp,smooth,rng} from './util.js';

/* top: [z along the car from -1 tail to 1 nose, height as a share of the car's height] for the bonnet and boot line
   cab: base rear, base front, roof rear, roof front (share of half length), sq: how square the plan is */
const SHAPES={
 hatch:{top:[[-1,.60],[-.9,.63],[-.5,.63],[.25,.63],[.42,.61],[.85,.53],[1,.44]],cab:[-.93,.47,-.80,.10],sq:4.2,R:.30,ax:[-.62,.64],gc:.15,flare:.02,tuck:.12,wing:0,face:'round'},
 sedan:{top:[[-1,.60],[-.93,.655],[-.55,.65],[.2,.63],[.4,.62],[.85,.54],[1,.44]],cab:[-.66,.44,-.38,.08],sq:4.4,R:.315,ax:[-.60,.63],gc:.14,flare:.02,tuck:.12,wing:.5,face:'slim'},
 coupe:{top:[[-1,.60],[-.94,.68],[-.6,.67],[.1,.62],[.32,.61],[.8,.52],[1,.40]],cab:[-.74,.33,-.30,-.04],sq:3.8,R:.33,ax:[-.60,.62],gc:.12,flare:.045,tuck:.14,wing:.7,face:'slim'},
 muscle:{top:[[-1,.58],[-.95,.68],[-.6,.67],[0,.65],[.2,.66],[.88,.60],[1,.50]],cab:[-.72,.18,-.40,-.14],sq:5,R:.35,ax:[-.58,.62],gc:.12,flare:.05,tuck:.12,wing:.6,face:'bar',scoop:1},
 suv:{top:[[-1,.58],[-.92,.62],[-.5,.62],[.2,.61],[.42,.61],[.88,.56],[1,.47]],cab:[-.90,.46,-.74,.14],sq:5,R:.38,ax:[-.60,.62],gc:.21,flare:.05,tuck:.10,wing:.4,face:'bar',rails:1},
 wedge:{top:[[-1,.66],[-.96,.76],[-.6,.77],[-.2,.68],[.3,.60],[.8,.42],[1,.27]],cab:[-.62,.42,-.24,.00],sq:5.5,R:.34,ax:[-.58,.64],gc:.10,flare:.05,tuck:.16,wing:1,face:'thin',engine:1},
 super:{top:[[-1,.62],[-.95,.76],[-.6,.76],[-.2,.68],[.28,.60],[.75,.46],[1,.30]],cab:[-.66,.46,-.22,.04],sq:3.4,R:.35,ax:[-.58,.64],gc:.10,flare:.075,tuck:.18,wing:.9,face:'claw',engine:1},
 hyper:{top:[[-1,.60],[-.95,.75],[-.62,.78],[-.25,.68],[.3,.58],[.72,.45],[1,.27]],cab:[-.70,.52,-.20,.10],sq:3,R:.36,ax:[-.58,.65],gc:.09,flare:.10,tuck:.22,wing:1.2,face:'line',engine:1,fin:1},
 cop:{top:[[-1,.60],[-.93,.655],[-.55,.65],[.2,.63],[.4,.62],[.85,.54],[1,.44]],cab:[-.66,.44,-.38,.08],sq:4.4,R:.33,ax:[-.60,.63],gc:.15,flare:.03,tuck:.12,wing:0,face:'bar'},
};
function curve(pts,x){let i=0;while(i<pts.length-2&&x>pts[i+1][0])i++;const [x0,a]=pts[i],[x1,b]=pts[i+1];
  const s=(j)=>{const p=pts[Math.max(0,j-1)],q=pts[Math.min(pts.length-1,j+1)];return(q[1]-p[1])/(q[0]-p[0])},h=x1-x0,t=clamp((x-x0)/h,0,1),t2=t*t,t3=t2*t;
  return a*(2*t3-3*t2+1)+s(i)*h*(t3-2*t2+t)+b*(3*t2-2*t3)+s(i+1)*h*(t3-t2)}

/** Gathers triangles for one material. */
export class Buf{
  constructor(){this.p=[];this.n=[];this.u=[];this.c=[];this.i=[]}
  get count(){return this.p.length/3}
  add(geo,col,m){const g=geo,P=g.attributes.position,N=g.attributes.normal,U=g.attributes.uv,b=this.count,v=new THREE.Vector3(),nm=m?new THREE.Matrix3().getNormalMatrix(m):null,c=new THREE.Color(col||'#fff');
    for(let i=0;i<P.count;i++){v.fromBufferAttribute(P,i);if(m)v.applyMatrix4(m);this.p.push(v.x,v.y,v.z);v.fromBufferAttribute(N,i);if(nm)v.applyMatrix3(nm).normalize();this.n.push(v.x,v.y,v.z);this.u.push(U?U.getX(i):0,U?U.getY(i):0);this.c.push(c.r,c.g,c.b)}
    if(g.index)for(let i=0;i<g.index.count;i++)this.i.push(b+g.index.getX(i));else for(let i=0;i<P.count;i++)this.i.push(b+i);return this}
  box(w,h,d,x,y,z,col,ry=0,rx=0,rz=0){const m=new THREE.Matrix4().makeRotationFromEuler(new THREE.Euler(rx,ry,rz,'YXZ')).setPosition(x,y,z);return this.add(new THREE.BoxGeometry(w,h,d),col,m)}
  cyl(r0,r1,h,x,y,z,col,seg=8,rx=0,rz=0,open=false){const m=new THREE.Matrix4().makeRotationFromEuler(new THREE.Euler(rx,0,rz)).setPosition(x,y,z);return this.add(new THREE.CylinderGeometry(r0,r1,h,seg,1,open),col,m)}
  quad(a,b,c,d,col,uv=[0,0,1,0,1,1,0,1]){const e1=new THREE.Vector3(b[0]-a[0],b[1]-a[1],b[2]-a[2]),e2=new THREE.Vector3(d[0]-a[0],d[1]-a[1],d[2]-a[2]),n=e1.cross(e2).normalize(),k=this.count,C=new THREE.Color(col||'#fff');
    for(const v of [a,b,c,d]){this.p.push(...v);this.n.push(n.x,n.y,n.z);this.c.push(C.r,C.g,C.b)}this.u.push(...uv);this.i.push(k,k+1,k+2,k,k+2,k+3);return this}
  geo(){const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute(this.p,3));g.setAttribute('normal',new THREE.Float32BufferAttribute(this.n,3));g.setAttribute('uv',new THREE.Float32BufferAttribute(this.u,2));g.setAttribute('color',new THREE.Float32BufferAttribute(this.c,3));g.setIndex(this.count>65535?new THREE.Uint32BufferAttribute(this.i,1):new THREE.Uint16BufferAttribute(this.i,1));return g}
}
/** A grid of points as a smooth surface. f(i,j) -> [x,y,z,u,v] */
function sheet(nu,nv,f,flip){
  const g=new THREE.BufferGeometry(),p=[],u=[],ix=[];
  for(let j=0;j<=nv;j++)for(let i=0;i<=nu;i++){const q=f(i/nu,j/nv,i,j);p.push(q[0],q[1],q[2]);u.push(q[3]||0,q[4]||0)}
  for(let j=0;j<nv;j++)for(let i=0;i<nu;i++){const a=j*(nu+1)+i,b=a+1,c=a+nu+1,d=c+1;flip?ix.push(a,c,b,b,c,d):ix.push(a,b,c,b,d,c)}
  g.setAttribute('position',new THREE.Float32BufferAttribute(p,3));g.setAttribute('uv',new THREE.Float32BufferAttribute(u,2));g.setIndex(ix);g.computeVertexNormals();return g}

const cache=new Map();
/** Returns {paint,dark,glass,front,rear,wheel,rim, info}. detail 1 = full, 0 = light version for weak phones and distance. */
export function carGeometry(def,detail=1){
  const key=(def.id||def.body)+detail;if(cache.has(key))return cache.get(key);
  const S=SHAPES[def.body],[L,W,H]=def.dim||[4.6,1.86,1.44],hl=L/2,hw=W/2,R=S.R*(def.body==='hatch'?L/3.7:1),seed=rng((def.pr||5)*131);
  const jx=(seed()-.5)*.06,zR=S.ax[0]*hl,zF=S.ax[1]*hl,arch=R*1.17;
  const outX=z=>{const t=clamp(Math.abs(z)/hl,0,1),n=z>0?S.sq:S.sq+1;let w=hw*Math.pow(Math.max(0,1-Math.pow(t,n)),1/n);
    w*=1-.035*smooth(.35,0,Math.min(Math.abs(z-zR),Math.abs(z-zF))/hl*1.6)*0; // waist between the axles
    const f=Math.max(smooth(arch*1.7,arch*.6,Math.abs(z-zR))*1.2,smooth(arch*1.7,arch*.6,Math.abs(z-zF)));return w*(1-S.flare*.6)+S.flare*hw*f*.6-(S.tuck*.18*hw)*smooth(.1,.35,1-Math.abs((z-(zR+zF)/2)/((zF-zR)/2)))};
  const topY=z=>curve(S.top,clamp(z/hl,-1,1))*H;
  const bot=z=>{let y=S.gc*(1+.25*smooth(.7,1,Math.abs(z)/hl));for(const a of [zR,zF]){const d=Math.abs(z-a);if(d<arch)y=Math.max(y,R+Math.sqrt(arch*arch-d*d)*.98)}return y};
  const nu=detail?92:46,rows=detail?9:5;
  // t from 0 (tail centre) to 1 (nose centre) round the right-hand side; stations bunch up at the ends and arches
  const zs=[];{const N=nu/2;for(let i=0;i<=nu;i++){const a=i/nu*Math.PI;zs.push(-Math.cos(a)*hl*(1)+Math.sin(a*2)*-.06*hl*.0)}
    if(detail){const more=[];for(const a of [zR,zF])for(let k=-5;k<=5;k++)more.push(a+Math.sin(k/5*Math.PI/2)*arch);for(const m of more){let b=1;for(let i=2;i<zs.length-1;i++)if(Math.abs(zs[i]-m)<Math.abs(zs[b]-m))b=i;zs[b]=m}zs.sort((a,b)=>a-b)}}
  const prof=v=>{ // sideways inset for a height share, gives a shoulder and a tucked sill
    const lower=smooth(.42,0,v)*S.tuck*.55,upper=smooth(.55,1,v)*S.tuck*.55+smooth(.86,1,v)*.07;return 1-lower-upper};
  const lean=(z,v)=>{const e=smooth(.80,1,Math.abs(z)/hl);return z>0?-e*(.02+.26*v*v)*(S.face==='round'?.6:1)*H*.55:e*(.06*v+.10*smooth(.4,0,v))*H};
  const edgeY=z=>{let y=topY(z);for(const a of [zR,zF]){const h=R+arch+.045-(z-a)**2*(a===zF?.62:.5)/(hl*.42),d=h-y;if(d>-.12)y=y+(d>.12?d:(d+.12)**2/.48)}return y};
  const side=(z,v)=>{const y0=bot(z),y1=edgeY(z)-.015,y=lerp(y0,y1,v),full=(y-S.gc)/(y1-S.gc),x=outX(z)*prof(clamp(full,0,1));return [x,y,z+lean(z,clamp(full,0,1))]};
  const vRow=j=>{const t=j/rows;return 1-Math.pow(1-t,1.35)};
  const deckN=detail?6:3,total=rows*2+deckN*2;
  const skin=(k,z)=>{ // k from 0 (right sill) over the top to total (left sill)
    if(k<=rows)return side(z,vRow(k));if(k>=total-rows){const p=side(z,vRow(total-k));return[-p[0],p[1],p[2]]}
    const e=side(z,1),t=(k-rows)/(deckN*2),x=lerp(e[0],-e[0],t),q=1-Math.abs(t*2-1);let y=lerp(e[1],topY(z),smooth(.12,.62,q))+Math.sin(q*Math.PI/2)*.045*H*(1-.5*smooth(.85,1,Math.abs(z)/hl));
    if(S.scoop&&z>.25*hl&&z<.8*hl)y+=.035*smooth(.55,.75,q)*smooth(.25,.35,z/hl)*smooth(.8,.7,z/hl);
    if(S.face!=='round'&&z>.3*hl)y-=.012*smooth(.35,.55,q)*smooth(.95,.6,q);
    return [x,y,e[2]]};
  const paint=new Buf(),dark=new Buf(),glass=new Buf(),front=new Buf(),rear=new Buf();
  // decal space: sides use the lower half of the picture, bonnet and roof the upper half
  const uvOf=(k,p)=>k<=rows||k>=total-rows?[(p[2]/hl+1)/2,clamp(p[1]/H,0,1)*.5]:[(p[2]/hl+1)/2,.5+.5*(p[0]/hw+1)/2];
  paint.add(sheet(zs.length-1,total,(a,b,i,j)=>{const p=skin(j,zs[i]),uv=uvOf(j,p);return[...p,...uv]},true));
  // cabin
  const [c0,c1,r0,r1]=S.cab,zb0=c0*hl,zb1=c1*hl,zt0=r0*hl,zt1=r1*hl,nw=detail?40:22,nh=detail?6:3,belt=z=>topY(clamp(z,-hl*.98,hl*.98))-.05;
  const cabin=(t,v)=>{ // t round the cabin from the rear window centre along the right side to the windscreen and back
    const a=t*Math.PI*2,ca=-Math.cos(a),sa=Math.sin(a),n=2/5.2,sx=Math.sign(sa)*Math.pow(Math.abs(sa),n),sz=Math.sign(ca)*Math.pow(Math.abs(ca),n);
    const zB=(zb0+zb1)/2+(zb1-zb0)/2*sz,zT=(zt0+zt1)/2+(zt1-zt0)/2*sz,cur=v+.10*Math.sin(v*Math.PI),z=lerp(zB,zT,v),xb=Math.min(outX(clamp(zB,-hl*.9,hl*.9))*.925,hw*.93),xt=hw*(.92-S.tuck*1.05-.1),y=lerp(belt(zB),H*.985,cur>1?1:cur);
    return [sx*lerp(xb,xt,Math.pow(v,1.15)),v>=1?H*.975:y,z]};
  glass.add(sheet(nw,nh,(a,b)=>cabin(a,b*.93),true));
  const roofN=detail?5:3; // roof cap: rings shrinking to the middle
  paint.add(sheet(nw,roofN,(a,b,i,j)=>{const e=cabin(a,.9),k=1-j/roofN,cz=(zt0+zt1)/2,p=j===0?cabin(a,.86):[e[0]*Math.pow(k,.0)*(k),lerp(H,e[1]+.02*H,Math.pow(k,3)),lerp(cz,e[2],k)];return[p[0],p[1]+(j===0?.004:.006),p[2],(p[2]/hl+1)/2,.5+.5*(p[0]/hw+1)/2]},true));
  // pillars, laid just proud of the glass
  const strip=(t0,t1,s0,s1,buf,out,v1=.92,v0=0,col)=>{const g=sheet(2,nh,(a,b)=>{const v=lerp(v0,v1,b),p=cabin(lerp(lerp(t0,t1,a),lerp(s0,s1,a),b),v);return[p[0]*(1+out),p[1]+.002,p[2]*(1)+(p[2]-(zt0+zt1)/2)*out*.6,.985,.03]},true);buf.add(g,col)};
  const pill=(t0,t1,s0,s1)=>{strip(t0,t1,s0,s1,paint,.012);strip(1-t1,1-t0,1-s1,1-s0,paint,.012)};
  pill(.385,.408,.385,.415);pill(.10,.145,.10,.165);if(def.body==='sedan'||def.body==='suv'||def.body==='cop')for(const q of[.245])strip(q,q+.012,q,q+.012,dark,.010,.92,0,'#0b0c0e'),strip(1-q-.012,1-q,1-q-.012,1-q,dark,.010,.92,0,'#0b0c0e');
  // floor, wheel wells
  dark.box(W*.80,.06,L*.90,0,S.gc+.05,0,'#0b0c0e');
  for(const z of [zR,zF])for(const s of [-1,1]){dark.cyl(arch*.985,arch*.985,hw*.42,s*(hw*.74),R,z,'#070809',detail?20:12,0,Math.PI/2,false)}
  // lights follow the body: a patch between two stations and two heights, pushed out a little
  const patch=(buf,z0,z1,v0,v1,out,col,cut=0)=>{for(const s of [1,-1]){const e0=1-Math.abs(z0)/hl,e1=Math.max(0,1-Math.abs(z1)/hl),sgn=Math.sign(z0+z1),g=sheet(detail?12:6,2,(a,b)=>{const z=sgn*hl*(1-Math.pow(lerp(Math.pow(e0,.25),Math.pow(e1,.25),a),4)),v=lerp(v0+cut*(1-a),v1,b),p=side(z,v),dir=z>0?1:-1;return[s*(p[0]+out*.7*Math.min(1,p[0]*6)),p[1],p[2]+dir*out]},(s<0)!==(z1>z0));buf.add(g,col)}};
  const Z=f=>f*hl,F=S.face;
  if(F==='round')patch(front,Z(.93),Z(.995),.62,.90,.012,'#fff'),patch(dark,Z(.915),Z(.998),.57,.93,.006,'#15171a');
  else if(F==='slim')patch(front,Z(.90),Z(.988),.72,.88,.012,'#fff',.05),patch(dark,Z(.885),Z(.992),.67,.91,.006,'#101215',.05);
  else if(F==='bar')patch(front,Z(.955),Z(.9985),.70,.84,.012,'#fff'),patch(dark,Z(.95),Z(1),.60,.90,.006,'#0c0d10');
  else if(F==='thin')patch(front,Z(.93),Z(.997),.70,.82,.012,'#fff'),patch(dark,Z(.92),Z(.999),.62,.86,.006,'#0c0d10');
  else if(F==='claw')patch(front,Z(.80),Z(.965),.86,.95,.012,'#fff',.03),patch(front,Z(.92),Z(.975),.58,.84,.012,'#fff',.16),patch(dark,Z(.78),Z(.98),.55,.965,.006,'#0c0d10',.25);
  else patch(front,Z(.72),Z(.995),.90,.945,.014,'#fff'),patch(dark,Z(.70),Z(.998),.84,.965,.006,'#0c0d10');
  // rear lights
  if(F==='line'||F==='bar'||F==='thin')patch(rear,Z(-.94),Z(-1),.74,.83,.014,'#f00'),patch(dark,Z(-.93),Z(-1),.60,.92,.006,'#0c0d10');
  else if(F==='claw')patch(rear,Z(-.95),Z(-.999),.76,.84,.014,'#f00'),patch(rear,Z(-.95),Z(-.985),.58,.67,.014,'#f00'),patch(dark,Z(-.94),Z(-1),.52,.90,.006,'#0c0d10');
  else patch(rear,Z(-.90),Z(-.992),.66,.86,.012,'#f00',.04),patch(dark,Z(-.885),Z(-.995),.62,.90,.006,'#101215');
  // grille, lower intake, diffuser
  const grill=(z,v0,v1,col='#0a0b0d')=>patch(dark,Z(z),Z(1),v0,v1,.008,col);
  grill(.965,.10,.36);if(F==='slim'||F==='round')grill(.985,.44,.62);if(F==='claw'||F==='line'||F==='thin')patch(dark,Z(.90),Z(.965),.10,.40,.008,'#0a0b0d');patch(dark,Z(-.96),Z(-1),.06,.34,.008,'#0a0b0d');
  // splitter, skirts
  if(def.body!=='hatch'||def.pr>20){{const lip=o=>sheet(24,1,(a,b)=>{const k=a*2-1,z=hl*(1-Math.pow(Math.abs(k),4)*.17),p=side(z,0),sx=Math.sign(k)||1;return[sx*(p[0]+(b?o:-.06)),p[1]+(b?.004:.02),p[2]+(b?o*.9:-.06)]},false);const g=lip(.045);dark.add(g,'#131518');}for(const s of[-1,1])dark.box(.05,.05,(zF-zR)-arch*2.1,s*hw*.90,S.gc+.03,(zF+zR)/2,'#131518')}
  // door gaps and handles
  if(detail){const door=(f0,f1)=>{for(const s of[-1,1])dark.add(sheet(1,6,(a,b)=>{const v=lerp(.10,.985,b),p=side(lerp(f0,f1,v)+a*.012,v);return[s*(p[0]+.003),p[1],p[2]]},s>0),'#0d0e11')};
    const a0=zR+arch*1.02,a1=lerp(zb1,zt1,.05)-.02;door(a1-.10,a1);if(def.body==='sedan'||def.body==='suv'||def.body==='cop'){const m=(a0+a1)/2-.05;door(m,m+.02)}else door(a0+.02,a0+.10);
    for(const s of[-1,1]){const z=S.engine?a0+.30:a0+.24,p=side(z,.80);dark.box(.02,.028,.17,s*(p[0]+.008),p[1],p[2],'#1a1c20')}}
  // mirrors, plate, exhausts, handles
  for(const s of[-1,1]){const zM=lerp(zb1,zt1,.30);paint.box(.15,.095,.10,s*(hw*.93),belt(zM)+.13,zM,'#fff',s*.15);dark.box(.10,.025,.05,s*(hw*.86),belt(zM)+.08,zM,'#101215');const nE=F==='bar'||S.engine?2:1;for(let e=0;e<nE;e++)dark.cyl(.045,.045,.12,s*(S.engine?.12+e*.13:hw*.62-e*.13),S.gc+.10,-hl*.975,'#8b8f94',10,Math.PI/2)}
  dark.box(.46,.12,.02,0,lerp(S.gc,topY(-hl*.97),.52),-hl-.03+.06*H,'#f3c623');
  if(S.engine){for(let k=0;k<4;k++)dark.box(W*.42,.02,.10,0,topY(-hl*(.64+k*.07))+.055*H,-hl*(.66+k*.065),'#0c0d10',0,-.12);for(const s of[-1,1])dark.add(sheet(3,2,(a,b)=>{const p=side(lerp(zR+arch*1.15,zR+arch*2.3,a),lerp(.50+.12*(1-a),.80-.1*a,b));return[s*(p[0]+.008),p[1],p[2]]},s>0),'#0a0b0d')}
  if(S.rails)for(const s of[-1,1])dark.box(.04,.05,(zt1-zt0)*.9,s*hw*.60,H+.03,(zt0+zt1)/2,'#1b1d20');
  // rear wing
  if(S.wing){const y=topY(-hl*.93)+.05*H,h=.04+S.wing*.10,z=-hl*.90;if(S.wing<.65)paint.box(W*.70,.03,.16,0,y+.045,z,'#fff',0,-.18);else{dark.box(W*.84,.025,.26,0,y+h,z-.02,'#14161a',0,-.14);for(const s of[-1,1]){dark.box(.02,.10,.30,s*W*.42,y+h+.02,z-.02,'#14161a');dark.box(.03,h,.12,s*W*.28,y+h/2-.02,z+.02,'#14161a')}}}
  if(S.fin)paint.box(.03,.20,hl*.55,0,H*.93,-hl*.50,'#fff',0,-.22);
  if(def.body==='cop'){dark.box(W*.62,.05,.22,0,H+.02,(zt0+zt1)/2,'#15171b')}
  // wheels: +x is the outside
  const tyre=new Buf(),rim=new Buf(),wW=.20+(def.pr||5)*.0009,seg=detail?28:14;
  const pts=[[R*.66,-wW/2],[R*.93,-wW/2],[R,-wW/2+.03],[R,wW/2-.03],[R*.93,wW/2],[R*.68,wW/2]].map(q=>new THREE.Vector2(q[0],q[1])),turn=new THREE.Matrix4().makeRotationZ(-Math.PI/2);
  tyre.add(new THREE.LatheGeometry(pts,seg),'#17181b',turn);
  tyre.cyl(R*.66,R*.66,wW*.5,-wW*.15,0,0,'#0c0d0f',seg,0,Math.PI/2);tyre.cyl(R*.46,R*.46,.02,wW*.12,0,0,'#4b4f55',seg,0,Math.PI/2);
  const rims=[0,1,2,3].map(kind=>{const b=new Buf(),lip=[[R*.60,wW*.30],[R*.70,wW*.50],[R*.70,wW*.42],[R*.66,wW*.2]].map(q=>new THREE.Vector2(q[0],q[1]));b.add(new THREE.LatheGeometry(lip,seg),'#fff',turn);b.cyl(R*.13,R*.15,.05,wW*.40,0,0,'#dfe3e6',10,0,Math.PI/2);
    const n=[5,12,8,0][kind];for(let k=0;k<n;k++){const a=k/n*Math.PI*2;for(const q of kind===1?[-.28,.28]:kind===0&&detail?[-.10,.10]:[0]){const m=new THREE.Matrix4().makeRotationX(a+q).multiply(new THREE.Matrix4().makeTranslation(wW*.36,R*.36,0)).multiply(new THREE.Matrix4().makeRotationX(-q*1.5));b.add(new THREE.BoxGeometry(.035,R*.60,kind===1?.022:kind===2?.075:.045),'#fff',m)}}
    if(kind===3){b.add(new THREE.LatheGeometry([[0,wW*.34],[R*.3,wW*.40],[R*.62,wW*.32]].map(q=>new THREE.Vector2(...q)),seg),'#fff',turn)}
    return b.geo()});
  const out={paint:paint.geo(),dark:dark.geo(),glass:glass.geo(),front:front.geo(),rear:rear.geo(),tyre:tyre.geo(),rims,info:{L,W,H,R,zF,zR,track:hw-wW/2-.015+S.flare*hw*.3,exhaust:[S.engine?.18:hw*.62,S.gc+.10,-hl*.99],body:def.body}};
  cache.set(key,out);return out;
}

/* Painted decals. White areas take the body colour. */
const decals=new Map();
export function decalTexture(id,col){
  const key=id+col;if(decals.has(key))return decals.get(key);
  const c=document.createElement('canvas');c.width=1024;c.height=512;const g=c.getContext('2d');g.fillStyle=col;g.fillRect(0,0,1024,512);
  const lum=new THREE.Color(col);const bright=lum.r*.3+lum.g*.6+lum.b*.1>.35,ink=bright?'#17181c':'#f6efe0',gold='#ffc21a',red='#d8262c',teal='#0f8f86';
  // canvas y runs down: the top half is the bonnet and roof, the bottom half the sides
  if(id==='twin'){g.fillStyle=ink;g.fillRect(0,86,1024,30);g.fillRect(0,140,1024,30)}
  if(id==='flash'){g.fillStyle=ink;g.beginPath();g.moveTo(120,420);g.lineTo(700,372);g.lineTo(930,300);g.lineTo(960,330);g.lineTo(720,410);g.lineTo(150,452);g.fill();g.fillStyle=gold;g.beginPath();g.moveTo(150,458);g.lineTo(720,416);g.lineTo(960,336);g.lineTo(964,346);g.lineTo(724,428);g.lineTo(150,470);g.fill()}
  if(id==='garland'){ // truck-art flowers and zigzags
    const flower=(x,y,r,a,b)=>{for(let k=0;k<8;k++){const t=k/8*6.283;g.fillStyle=a;g.beginPath();g.ellipse(x+Math.cos(t)*r*.6,y+Math.sin(t)*r*.6,r*.5,r*.3,t,0,7);g.fill()}g.fillStyle=b;g.beginPath();g.arc(x,y,r*.34,0,7);g.fill()};
    for(const [y,h] of [[398,56],[92,72]]){g.fillStyle=teal;g.fillRect(60,y,900,h);g.fillStyle=gold;g.fillRect(60,y-6,900,6);g.fillRect(60,y+h,900,6);for(let x=60;x<960;x+=20){g.fillStyle=red;g.beginPath();g.moveTo(x,y+h+6);g.lineTo(x+10,y+h+20);g.lineTo(x+20,y+h+6);g.fill();g.beginPath();g.moveTo(x,y-6);g.lineTo(x+10,y-20);g.lineTo(x+20,y-6);g.fill()}
      for(let x=100;x<950;x+=74){flower(x,y+h/2,h*.42,x%148<74?'#ff7a1f':'#f6efe0',x%148<74?gold:red);g.fillStyle='#f6efe0';g.beginPath();g.arc(x+37,y+h/2,5,0,7);g.fill()}}}
  if(id==='wave'){const w=(col,o,a)=>{g.fillStyle=col;g.beginPath();g.moveTo(0,512);for(let x=0;x<=1024;x+=8)g.lineTo(x,o+Math.sin(x*.021+a)*16+Math.abs(Math.sin(x*.0105+a))*-20);g.lineTo(1024,512);g.fill()};w(bright?'#0b3954':'#e8f4f2',428,0);w(gold,452,1.4);w(teal,470,2.6);g.save();g.beginPath();g.rect(0,0,1024,256);g.clip();g.fillStyle=bright?'#0b3954':'#e8f4f2';for(let x=0;x<=1024;x+=8){g.fillRect(x,128-18-Math.sin(x*.03)*12,9,36+Math.sin(x*.021)*14)}g.restore()}
  if(id==='check'){g.fillStyle=ink;for(let x=0;x<14;x++)for(let y=0;y<4;y++)if((x+y)%2)g.fillRect(90+x*26,370+y*26,26,26);for(let x=0;x<16;x++)for(let y=0;y<10;y++)if((x+y)%2)g.fillRect(330+x*22,18+y*22,22,22)}
  const t=new THREE.CanvasTexture(c);t.colorSpace=THREE.SRGBColorSpace;t.anisotropy=4;decals.set(key,t);if(decals.size>40){const k=decals.keys().next().value;decals.get(k).dispose();decals.delete(k)}return t;
}

const shared={};
export function carMaterials(q){ // materials that every car shares, for one quality level
  if(shared.q===q.id)return shared;shared.q=q.id;const M=q.pbr?THREE.MeshStandardMaterial:THREE.MeshLambertMaterial;
  shared.dark=new M({vertexColors:true,...(q.pbr?{roughness:.55,metalness:.25}:{})});
  shared.glass=q.pbr?new THREE.MeshStandardMaterial({color:'#0a0f13',roughness:.04,metalness:.55,envMapIntensity:1.5}):new THREE.MeshPhongMaterial({color:'#10171c',specular:'#9fb4c0',shininess:90});
  shared.tyre=new M({vertexColors:true,...(q.pbr?{roughness:.85}:{})});
  shared.front=new THREE.MeshBasicMaterial({color:new THREE.Color(3.2,3.1,2.8)});
  return shared;
}
/** A car you can look at: body, four wheels that turn, lights and flames. */
export class CarModel{
  constructor(def,look={},q,main=false){
    const G=carGeometry(def,main||q.carDetail?1:0),S=carMaterials(q),I=G.info;this.info=I;this.q=q;this.group=new THREE.Group();this.body=new THREE.Group();this.group.add(this.body);
    this.paintMat=q.clearcoat?new THREE.MeshPhysicalMaterial({clearcoat:1,clearcoatRoughness:.05,roughness:.38,metalness:.35,envMapIntensity:1.15}):q.pbr?new THREE.MeshStandardMaterial({roughness:.26,metalness:.32,envMapIntensity:1.2}):new THREE.MeshPhongMaterial({shininess:70,specular:'#666'});
    this.rearMat=new THREE.MeshBasicMaterial({color:new THREE.Color(.9,.02,.02)});this.rimMat=q.pbr?new THREE.MeshStandardMaterial({color:'#cfd4d8',roughness:.25,metalness:.9}):new THREE.MeshPhongMaterial({color:'#b9bfc4',shininess:60});
    const mesh=(g,m,sh=true)=>{const o=new THREE.Mesh(g,m);o.castShadow=sh&&q.shadow>0;o.receiveShadow=false;this.body.add(o);return o};
    mesh(G.paint,this.paintMat);mesh(G.dark,S.dark);mesh(G.glass,S.glass);mesh(G.front,S.front,false);mesh(G.rear,this.rearMat,false);
    this.wheels=[];for(const [z,fr] of [[I.zF,1],[I.zR,0]])for(const s of [1,-1]){const p=new THREE.Group(),w=new THREE.Group();p.position.set(s*I.track,I.R,z);if(s<0)w.rotation.y=Math.PI;const a=new THREE.Mesh(G.tyre,S.tyre);a.castShadow=q.shadow>1;w.add(a);const b=new THREE.Mesh(G.rims[look.rim||0],this.rimMat);w.add(b);const spin=new THREE.Group();spin.add(w);p.add(spin);this.group.add(p);this.wheels.push({p,spin,fr,b,s})}
    this.flames=[];if(main||q.carDetail){const fg=new THREE.ConeGeometry(.075,.9,8,1,true);fg.translate(0,.45,0);fg.rotateX(-Math.PI/2);this.flameMat=new THREE.MeshBasicMaterial({color:new THREE.Color(.7,1.6,4),transparent:true,opacity:.85,blending:THREE.AdditiveBlending,depthWrite:false});for(const s of[-1,1]){const f=new THREE.Mesh(fg,this.flameMat);f.position.set(s*I.exhaust[0],I.exhaust[1],I.exhaust[2]);f.visible=false;this.body.add(f);this.flames.push(f)}}
    if(def.body==='cop'){this.siren=[-1,1].map(s=>{const m=new THREE.Mesh(new THREE.BoxGeometry(I.W*.26,.10,.18),new THREE.MeshBasicMaterial());m.position.set(s*I.W*.16,I.H+.09,-.15);this.body.add(m);return m})}
    this.glow=null;this.roll=0;this.setLook(look,def);
  }
  setLook(l,def){const col=l.paint||def.paint||'#f1f1ee';if(def.body==='cop'){this.paintMat.color.set('#e9edf0');this.paintMat.map=copTexture()}else{this.paintMat.color.set('#fff');this.paintMat.map=l.decal&&l.decal!=='none'?decalTexture(l.decal,col):null;if(!this.paintMat.map)this.paintMat.color.set(col)}this.paintMat.needsUpdate=true;
    if(l.rim!==undefined)for(const w of this.wheels)w.b.geometry=carGeometry(def,this.q.carDetail||1).rims[l.rim]||w.b.geometry;
    if(l.glow){if(!this.glow){this.glow=new THREE.Mesh(new THREE.PlaneGeometry(1,1),new THREE.MeshBasicMaterial({map:softDot(),transparent:true,blending:THREE.AdditiveBlending,depthWrite:false}));this.glow.rotation.x=-Math.PI/2;this.glow.position.y=.05;this.glow.scale.set(this.info.W*2.1,this.info.L*1.5,1);this.glow.renderOrder=2;this.group.add(this.glow)}this.glow.visible=true;this.glow.material.color.set(l.glow).multiplyScalar(.6)}else if(this.glow)this.glow.visible=false}
  /** c: a car from sim.js */
  update(c,dt,t){this.group.position.set(c.x,c.y,c.z);this.group.rotation.set(-Math.atan(c.gr||0)*Math.cos(0),c.yaw,0,'YXZ');this.body.rotation.set(-(c.pitch||0),0,(c.roll||0));
    this.roll=(this.roll+c.v*dt/this.info.R)%6.2832;for(const w of this.wheels){w.spin.rotation.x=this.roll;w.p.rotation.y=w.fr?-(c.steer||0)*.38+(c.drift?-(c.slip||0)*-.7:0):0}
    this.rearMat.color.setRGB(c.brake?5:1.3,c.brake?.12:.03,c.brake?.08:.03);
    for(const f of this.flames){f.visible=!!c.boost;if(c.boost){const k=.75+Math.random()*.55;f.scale.set(k,k,k*1.25)}}
    if(this.siren){const a=Math.sin(t*13)>0;this.siren[0].material.color.setRGB(a?6:.2,.05,.05);this.siren[1].material.color.setRGB(.05,.1,a?.3:7)}}
  dispose(){this.paintMat.dispose();this.rearMat.dispose();this.rimMat.dispose();this.flameMat&&this.flameMat.dispose();if(this.glow){this.glow.material.dispose();this.glow.geometry.dispose()}}
}
let cop;function copTexture(){if(cop)return cop;const c=document.createElement('canvas');c.width=512;c.height=256;const g=c.getContext('2d');g.fillStyle='#fff';g.fillRect(0,0,512,256);g.fillStyle='#1c4fa0';g.fillRect(0,196,512,22);g.fillStyle='#e0322b';g.fillRect(0,220,512,7);cop=new THREE.CanvasTexture(c);cop.colorSpace=THREE.SRGBColorSpace;return cop}
let dot;export function softDot(){if(dot)return dot;const c=document.createElement('canvas');c.width=c.height=64;const g=c.getContext('2d'),r=g.createRadialGradient(32,32,0,32,32,32);r.addColorStop(0,'rgba(255,255,255,1)');r.addColorStop(.35,'rgba(255,255,255,.45)');r.addColorStop(1,'rgba(255,255,255,0)');g.fillStyle=r;g.fillRect(0,0,64,64);return dot=new THREE.CanvasTexture(c)}

/* Traffic: one mesh each, drawn with instancing. */
const trafficCache={};
export function trafficGeometry(type){
  if(trafficCache[type])return trafficCache[type];const b=new Buf(),lamps=new Buf(),wh=(r,xs,zs)=>{for(const x of xs)for(const z of zs){b.cyl(r,r,.2,x,r,z,'#15161a',12,0,Math.PI/2);b.cyl(r*.55,r*.55,.21,x,r,z,'#9aa0a5',8,0,Math.PI/2)}};
  if(type==='hatch'||type==='sedan'){const def={id:'t'+type,body:type,pr:4,dim:type==='hatch'?[3.6,1.6,1.48]:[4.3,1.7,1.44]},G=carGeometry(def,0),I=G.info;
    b.add(G.paint,'#ffffff');b.add(G.dark);b.add(G.glass,'#10171c');lamps.add(G.front,'#fff4d6');lamps.add(G.rear,'#ff2020');wh(I.R,[-I.track,I.track],[I.zF,I.zR])}
  const body='#ffffff';
  if(type==='rick'){ // three-wheeler: rounded nose, canvas roof, open sides
    b.box(1.3,.42,1.5,0,.55,-.45,body);b.box(.98,.72,.5,0,.72,.92,body,0,-.18);b.box(.7,.4,.3,0,.55,1.15,body,0,-.3);b.box(1.3,.07,1.95,0,1.72,-.25,'#e9b20c');b.box(1.3,.62,.06,0,1.4,-1.18,'#e9b20c');b.box(1.05,.55,.03,0,1.36,.80,'#10171c',0,-.2);for(const s of[-1,1]){b.box(.05,.85,.05,s*.6,1.3,.62,'#22252a');b.box(.05,.95,.05,s*.62,1.25,-.35,'#22252a');b.box(.06,.25,.9,s*.62,.86,-.75,body)}b.box(1.1,.4,.12,0,.95,-.95,'#5a2f1d');b.cyl(.2,.2,.12,0,.2,1.0,'#15161a',12,0,Math.PI/2);for(const s of[-1,1])b.cyl(.2,.2,.12,s*.56,.2,-.75,'#15161a',12,0,Math.PI/2);
    lamps.cyl(.11,.11,.05,0,.92,1.24,'#fff4d6',10,Math.PI/2);for(const s of[-1,1])lamps.box(.12,.1,.03,s*.5,.6,-1.21,'#ff2020')}
  if(type==='van'){b.box(1.8,1.15,3.5,0,1.35,-.55,body);b.box(1.8,.75,1.3,0,.78,1.65,body);b.box(1.8,.5,4.7,0,.62,0,body);b.box(1.62,.6,.05,0,1.55,1.36,'#10171c',0,-.5);b.box(1.7,.7,.95,0,1.35,1.2,body,0,-.35);b.box(1.83,.42,1.2,0,1.5,.55,'#10171c');b.box(1.84,.2,4.4,0,.42,0,'#26292e');wh(.34,[-.82,.82],[1.55,-1.5]);for(const s of[-1,1]){lamps.box(.3,.16,.04,s*.68,.85,2.33,'#fff4d6');lamps.box(.12,.4,.04,s*.82,1.1,-2.32,'#ff2020')}}
  if(type==='bus'){b.box(2.4,2.35,9.4,0,1.75,0,body);b.box(2.44,.8,8.7,0,2.15,-.1,'#10171c');for(let z=-4;z<=4;z+=1.33)b.box(2.46,.8,.12,0,2.15,z,body);b.box(2.2,1.1,.06,0,2.0,4.70,'#10171c');b.box(2.43,.22,9.42,0,1.35,0,'#f3c623');b.box(2.0,.3,.05,0,2.76,4.71,'#ffb000');b.box(2.2,.16,8,0,3,0,'#c9ced2');b.box(2.3,.3,9.3,0,.5,0,'#1b1d21');wh(.48,[-1.08,1.08],[3,-2.8]);for(const s of[-1,1]){lamps.box(.4,.2,.04,s*.85,.95,4.73,'#fff4d6');lamps.box(.2,.5,.04,s*1.05,1.1,-4.73,'#ff2020')}}
  if(type==='truck'){ // painted lorry
    b.box(2.3,1.7,1.9,0,1.65,2.6,'#e8542b');b.box(2.1,.75,.05,0,1.95,3.57,'#10171c');b.box(2.36,.5,1.8,0,2.75,2.6,'#0f8f86');b.box(2.2,.3,.1,0,2.75,3.55,'#ffc21a');b.box(2.36,.28,.12,0,1.0,3.58,'#ffc21a');b.box(2.35,1.9,5.0,0,2.05,-1.05,body);for(let z=-3.3;z<=1.3;z+=.92)b.box(2.42,1.9,.09,0,2.05,z,'#0f8f86');b.box(2.42,.16,5.05,0,3.02,-1.05,'#ffc21a');b.box(2.42,.16,5.05,0,1.12,-1.05,'#d8262c');b.box(2.0,.3,7,0,.72,0,'#1b1d21');wh(.5,[-1.02,1.02],[2.5,-1.6,-2.8]);for(const s of[-1,1]){lamps.box(.3,.2,.04,s*.85,.92,3.66,'#fff4d6');lamps.box(.3,.16,.04,s*.8,.85,-3.6,'#ff2020')}b.box(1.2,.35,.03,0,1.6,-3.58,'#ffc21a')}
  return trafficCache[type]={geo:b.geo(),lamps:lamps.geo()};
}
export const TRAFFIC_COL=['#f1f1ee','#c9ced2','#2b3038','#b3262e','#1f5fa8','#e9b20c','#3b7a57','#7d8790','#e7d9bd','#8a3f1f'];

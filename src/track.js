// Roads. A track is a list of points four metres apart with height, width and bend.
import {rng,clamp,lerp,noise1,TAU} from './util.js';
export const STEP=4;
function resample(p,closed){ // even spacing
  const n=p.length,out=[];let carry=0;
  const m=closed?n:n-1;
  for(let i=0;i<m;i++){const a=p[i],b=p[(i+1)%n],L=Math.hypot(b[0]-a[0],b[1]-a[1]);let t=carry;
    while(t<L){out.push([a[0]+(b[0]-a[0])*t/L,a[1]+(b[1]-a[1])*t/L]);t+=STEP}carry=t-L}
  if(closed&&out.length>2){const a=out[out.length-1],b=out[0];if(Math.hypot(a[0]-b[0],a[1]-b[1])<STEP*.5)out.pop()}
  return out;
}
function loop(r,len,bend){
  // a ring pushed in and out, then relaxed until no corner is tighter than a car can take
  const n=9+Math.round(bend*4),R=len/TAU/1.12,ctl=[],w=r.range(.6,.85);
  for(let i=0;i<n;i++){const a=(i+r.range(-.25,.25))/n*TAU,k=R*(1+r.range(-.42,.38)*Math.min(1.1,.55+bend*.4));ctl.push([Math.sin(a)*k/w**.5,Math.cos(a)*k*w**.5])}
  let p=[];
  for(let i=0;i<n;i++){const [a,b,c,d]=[ctl[(i+n-1)%n],ctl[i],ctl[(i+1)%n],ctl[(i+2)%n]];
    for(let j=0;j<24;j++){const t=j/24,q=k=>.5*(2*b[k]+(c[k]-a[k])*t+(2*a[k]-5*b[k]+4*c[k]-d[k])*t*t+(3*b[k]-a[k]-3*c[k]+d[k])*t*t*t);p.push([q(0),q(1)])}}
  p=resample(p,true);
  for(let it=0;it<140;it++){const q=p,m=p.length;let bad=false;
    p=q.map((v,i)=>{const a=q[(i+m-5)%m],b=q[(i+5)%m],mx=(a[0]+b[0])/2,mz=(a[1]+b[1])/2,sag=Math.hypot(mx-v[0],mz-v[1]);
      const lim=(5*STEP)**2/2/38;if(sag>lim){bad=true;return[lerp(v[0],mx,.45),lerp(v[1],mz,.45)]}return v});
    if(!bad)break;if(it%10===9)p=resample(p,true)}
  for(let k=0;k<6;k++){const q=p,m=p.length;p=q.map((v,i)=>[(q[(i+m-1)%m][0]+2*v[0]+q[(i+1)%m][0])/4,(q[(i+m-1)%m][1]+2*v[1]+q[(i+1)%m][1])/4])}
  // scale to the asked length
  let L=0;p.forEach((v,i)=>{const b=p[(i+1)%p.length];L+=Math.hypot(b[0]-v[0],b[1]-v[1])});const s=Math.max(.9,len/L);
  p=resample(p.map(v=>[v[0]*s,v[1]*s]),true);
  // last check: open up any corner still tighter than 36 m
  for(let it=0;it<400;it++){const m=p.length,at=i=>p[(i+m)%m];let bad=0;const mark=new Uint8Array(m);
    for(let i=0;i<m;i++){const a=at(i-3),b=p[i],c=at(i+3),x1=b[0]-a[0],z1=b[1]-a[1],x2=c[0]-b[0],z2=c[1]-b[1],t=Math.abs(Math.atan2(x1*z2-z1*x2,x1*x2+z1*z2)),k=t/((Math.hypot(x1,z1)+Math.hypot(x2,z2))/2);if(k>1/38){bad++;for(let j=-9;j<=9;j++)mark[(i+j+m)%m]=1}}
    if(!bad)break;p=p.map((v,i)=>mark[i]?[(at(i-2)[0]+at(i+2)[0]+v[0]*2)/4,(at(i-2)[1]+at(i+2)[1]+v[1]*2)/4]:v);if(it%8===7)p=resample(p,true)}
  return resample(p,true);
}
function line(r,len,bend){
  // straights and arcs; the heading always swings back, so the road never crosses itself
  let h=0,x=0,z=0,s=0;const k=[];
  const push=(m,c)=>{for(let i=0;i<m/STEP;i++)k.push(c)};
  push(150,0);
  while(k.length*STEP<len){
    push(r.range(40,230)/(.55+bend*.6),0);
    const R=r()<.3*bend?r.range(42,75):r.range(80,300)/(.6+bend*.5),max=1.25;
    let dir=h>max*.6?-1:h<-max*.6?1:r()<.5?-1:1,ang=r.range(.3,1.15)*Math.min(1.35,.6+bend*.5);
    ang=Math.min(ang,Math.abs(dir*max-h));push(R*ang,dir/R);h+=dir*ang;
    if(r()<.4*bend){const a2=Math.min(ang*1.3,Math.abs(-dir*max-h));push(R*a2,-dir/R);h-=dir*a2}
  }
  push(220,0);
  const w=6,sm=k.map((_,i)=>{let t=0,c=0;for(let j=-w;j<=w;j++){const q=k[i+j];if(q!==undefined){t+=q;c++}}return t/c});
  h=0;const p=[];for(const c of sm){p.push([x,z]);h+=c*STEP;x+=Math.sin(h)*STEP;z+=Math.cos(h)*STEP}
  return p;
}
export function makeTrack({seed,loop:closed,len,D,bend}){
  if(bend)D={...D,bend:Math.max(D.bend,bend)};
  const r=rng(seed*31+7),p=closed?loop(r,len,D.bend):line(r,len,D.bend),n=p.length;
  const T={n,closed,len:(closed?n:n-1)*STEP,seed,hw:D.lanes===4?8.4:6.9,lanes:D.lanes,x:new Float32Array(n),y:new Float32Array(n),z:new Float32Array(n),tx:new Float32Array(n),tz:new Float32Array(n),k:new Float32Array(n),gr:new Float32Array(n),line:new Float32Array(n)};
  const at=i=>closed?(i+n)%n:clamp(i,0,n-1);T.at=at;
  for(let i=0;i<n;i++){T.x[i]=p[i][0];T.z[i]=p[i][1]}
  for(let i=0;i<n;i++){const a=at(i-1),b=at(i+1),dx=T.x[b]-T.x[a],dz=T.z[b]-T.z[a],L=Math.hypot(dx,dz)||1;T.tx[i]=dx/L;T.tz[i]=dz/L}
  for(let i=0;i<n;i++){const a=at(i-2),b=at(i+2);T.k[i]=Math.asin(clamp(T.tx[a]*T.tz[b]-T.tz[a]*T.tx[b],-1,1))/(STEP*4)} // plus = bends right
  // height
  const w=D.hills>10?260:200;let y=new Float32Array(n);
  for(let i=0;i<n;i++){let v;
    if(closed){const a=i/n*TAU,q=len/w/TAU*1.2;v=noise1(50+Math.cos(a)*q*2,seed)+noise1(80+Math.sin(a)*q*2,seed+1);v*=.5*Math.min(D.hills,16)}
    else{v=noise1(i*STEP/w,seed)*D.hills*.55+noise1(i*STEP/w/2.7,seed+3)*D.hills*.9;v*=clamp((i*STEP-60)/200,0,1)}
    y[i]=v}
  for(let k=0;k<30;k++){const q=y;y=q.map((v,i)=>(q[at(i-1)]+v*2+q[at(i+1)])/4)}
  T.y=y;for(let i=0;i<n;i++)T.gr[i]=(y[at(i+1)]-y[at(i-1)])/(2*STEP);
  // racing line: drift to the inside of the bend ahead
  let ln=Float32Array.from(T.k,k=>clamp(k*90,-1,1)*(T.hw-2.6));
  for(let k=0;k<60;k++){const q=ln;ln=q.map((v,i)=>(q[at(i-2)]+v*2+q[at(i+2)])/4)}
  T.line=ln;
  T.start=closed?0:40;T.finish=closed?T.len:T.len-130;
  return T;
}
/** Where a world point is on the road. hint: the last index, so this stays cheap. */
export function project(T,x,z,hint,out){
  let bi=-1,bd=1e18;const R=hint<0?0:14;
  if(hint<0){for(let i=0;i<T.n;i+=2){const d=(x-T.x[i])**2+(z-T.z[i])**2;if(d<bd){bd=d;bi=i}}}
  else for(let j=-R;j<=R;j++){const i=T.at(hint+j),d=(x-T.x[i])**2+(z-T.z[i])**2;if(d<bd){bd=d;bi=i}}
  const f=(x-T.x[bi])*T.tx[bi]+(z-T.z[bi])*T.tz[bi];
  out.i=bi;out.s=bi*STEP+clamp(f,-STEP,STEP);
  const j=T.at(bi+(f>=0?1:-1)),a=clamp(Math.abs(f)/STEP,0,1);
  let tx=lerp(T.tx[bi],T.tx[j],a),tz=lerp(T.tz[bi],T.tz[j],a);const L=Math.hypot(tx,tz)||1;tx/=L;tz/=L;
  const cx=lerp(T.x[bi],T.x[j],a),cz=lerp(T.z[bi],T.z[j],a);
  out.tx=tx;out.tz=tz;out.d=(z-cz)*tx-(x-cx)*tz;       // plus = right of the centre line
  out.y=lerp(T.y[bi],T.y[j],a);out.gr=lerp(T.gr[bi],T.gr[j],a);out.k=lerp(T.k[bi],T.k[j],a);out.cx=cx;out.cz=cz;return out;
}
/** World point for a distance along the road and an offset to the right. */
export function place(T,s,d,out){
  if(T.closed)s=((s%T.len)+T.len)%T.len;else s=clamp(s,0,T.len-.01);
  const i=Math.floor(s/STEP),j=T.at(i+1),a=s/STEP-i;
  let tx=lerp(T.tx[i],T.tx[j],a),tz=lerp(T.tz[i],T.tz[j],a);const L=Math.hypot(tx,tz)||1;tx/=L;tz/=L;
  out.tx=tx;out.tz=tz;out.x=lerp(T.x[i],T.x[j],a)-tz*d;out.z=lerp(T.z[i],T.z[j],a)+tx*d;
  out.y=lerp(T.y[i],T.y[j],a);out.gr=lerp(T.gr[i],T.gr[j],a);out.k=lerp(T.k[i],T.k[j],a);out.line=lerp(T.line[i],T.line[j],a);out.i=i;return out;
}

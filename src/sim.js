// The race itself: car handling, rivals, traffic, patrol cars and rules. No drawing in this file.
import {rng,clamp,lerp,damp,wrapAng,smooth} from './util.js';
import {STEP,project,place} from './track.js';
import {statsFor} from './data.js';
const P={},Q={};
export const LANES={4:{own:[-6.1,-2.1],on:[2.1,6.1]},3:{own:[-4.6,0],on:[4.6]}};

export function makeCar(o){return Object.assign({kind:'ai',x:0,y:0,z:0,yaw:0,vx:0,vz:0,v:0,vl:0,s:0,d:0,lap:0,prog:0,hint:-1,steer:0,drift:0,driftT:0,slip:0,nitro:.5,boost:false,roll:0,pitch:0,gr:0,k:0,L:4.4,W:1.85,stun:0,brake:false,done:false,out:false,time:0,hitT:0,off:0,lat:0,health:1,score:0,wallT:0},o)}

/** Put a car on the road at a distance and an offset. */
export function putCar(T,c,s,d){place(T,s,d,P);c.x=P.x;c.y=P.y;c.z=P.z;c.yaw=Math.atan2(P.tx,P.tz);c.s=T.closed?((s%T.len)+T.len)%T.len:s;c.prog=s;c.d=d;c.hint=P.i;c.gr=P.gr;c.vx=c.vz=c.v=0}

/** One physics step for a car that somebody steers. inp: steer -1..1 (plus = right), gas, brake, nitro. */
export function drive(T,c,inp,dt,help,emit){
  const st=c.stats;
  c.steer=damp(c.steer,inp.steer,Math.abs(inp.steer)<Math.abs(c.steer)?14:9,dt);
  let sn=Math.sin(c.yaw),cs=Math.cos(c.yaw),vf=c.vx*sn+c.vz*cs,vl=-c.vx*cs+c.vz*sn;
  const sp0=Math.hypot(vf,vl);
  // nitro
  if(inp.nitro&&(c.boost?c.nitro>0:c.nitro>.12)&&vf>5){if(!c.boost)emit('boost',c);c.boost=true}else c.boost=false;
  if(c.boost)c.nitro=Math.max(0,c.nitro-dt/st.nitro*.8);
  // sliding: brake and steer together to start, straighten up to stop
  if(!c.drift&&inp.brake&&Math.abs(c.steer)>.4&&vf>17){c.drift=Math.sign(c.steer);c.driftT=0;emit('drift',c)}
  if(c.drift){c.driftT+=dt;
    const against=c.steer*c.drift<-.35;
    if(vf<11||(c.driftT>.35&&((against&&Math.abs(c.slip)<.16)||(Math.abs(c.steer)<.12&&Math.abs(c.slip)<.1)))){c.drift=0;emit('driftEnd',c)}}
  // along the car
  const top=st.top*(c.boost?1.17:1),g=vf/top;let a=0;
  if(inp.gas&&!(inp.brake&&!c.drift))a=g<1?st.acc*(c.boost?1.75:1)*(1-g*g*g)*(vf<12?1.15:1):-6*(g-1)*8;
  else a=-1.6;
  if(inp.brake)a=c.drift?a-3.2:vf>.5?-19:-6*(vf>-8?1:0);
  a-=9.8*c.gr*.45;
  if(c.stun>0){c.stun-=dt;a*=.5}
  if(!c.drift)a-=Math.abs(c.steer)*vf*.028;
  vf+=a*dt;if(!inp.brake&&!inp.gas&&Math.abs(vf)<.4)vf=0;
  // turning
  const v=Math.max(Math.abs(vf),7);let rate;
  if(c.drift){
    const over=clamp((Math.abs(c.slip)-.35)/.45,0,1),want=c.drift*.62+c.steer*.95;
    rate=want*st.grip*1.45/v;if(want*c.drift>0)rate*=1-over;
  }else rate=c.steer*Math.min(1.9,st.grip*1.06/v)*(vf<0?-1:1)*Math.min(1,Math.abs(vf)/5);
  c.yaw-=rate*dt;
  // a little help: follow the road when the player is not turning against it
  const road=Math.atan2(c.tx||0,c.tz===undefined?1:c.tz),err=wrapAng(road-c.yaw);
  if(help>0&&!c.drift&&vf>6&&Math.abs(err)<.7){const free=1-Math.min(1,Math.abs(c.steer)*1.3);
    c.yaw-=c.k*vf*dt*help*.75;c.yaw+=err*free*help*2.2*dt}
  sn=Math.sin(c.yaw);cs=Math.cos(c.yaw);
  { // velocity turns towards where the car points
    const wx=c.vx,wz=c.vz;let nf=wx*sn+wz*cs,nl=-wx*cs+wz*sn;nf+=a*dt;
    const K=c.drift?clamp(st.grip*1.55/(v*.5),.9,3.4):11,m=Math.hypot(nf,nl);
    nl*=Math.exp(-K*dt);const keep=Math.sqrt(Math.max(0,m*m-nl*nl));
    nf=nf>0?lerp(nf,keep,c.drift?.9:.97):nf;vf=nf;vl=nl}
  c.slip=vf>4?Math.atan2(vl,vf):0;
  c.vx=vf*sn-vl*cs;c.vz=vf*cs+vl*sn;
  c.x+=c.vx*dt;c.z+=c.vz*dt;
  // road and walls
  const old=c.s;project(T,c.x,c.z,c.hint,P);
  const lim=T.hw+.7-c.W/2-Math.abs(Math.sin(wrapAng(Math.atan2(P.tx,P.tz)-c.yaw)))*c.L*.3;c.wallT-=dt;
  if(Math.abs(P.d)>lim){const sg=Math.sign(P.d),nx=-P.tz*sg,nz=P.tx*sg,push=Math.abs(P.d)-lim;
    c.x-=nx*push;c.z-=nz*push;const vn=c.vx*nx+c.vz*nz;
    if(vn>0){c.vx-=nx*vn*1.2;c.vz-=nz*vn*1.2;const loss=1-clamp(vn*.03,.0,.5);c.vx*=loss;c.vz*=loss;
      const e=wrapAng(Math.atan2(P.tx,P.tz)-c.yaw);c.yaw+=clamp(e,-.5,.5)*clamp(.05+vn*.06,0,.7);
      if(vn>3.2&&c.wallT<=0){c.wallT=.35;c.drift=0;emit('wall',c,vn)}}
    c.scrape=true;P.d=sg*lim}else c.scrape=false;
  let ds=P.s-old;if(T.closed){if(ds<-T.len/2)ds+=T.len;if(ds>T.len/2)ds-=T.len}
  c.prog+=ds;c.s=P.s;c.d=P.d;c.hint=P.i;c.tx=P.tx;c.tz=P.tz;c.k=P.k;c.gr=damp(c.gr,P.gr,12,dt);c.y=P.y;
  c.v=vf;c.vl=vl;c.brake=!!inp.brake&&!c.drift;
  c.nitro=clamp(c.nitro+dt*(.022+(c.drift&&Math.abs(c.slip)>.12?.17:0)),0,1);
  c.roll=damp(c.roll,clamp((c.drift?c.slip*.12:0)+rate*v*.0035,-.09,.09),7,dt);
  c.pitch=damp(c.pitch,clamp(-(Math.hypot(vf,vl)-sp0)/dt*.0022,-.035,.045),8,dt);
}

/** Steers a car the way a decent player would. Used for tests and after the finish line. */
export function autopilot(T,c,want=1,near=null){
  const look=10+c.v*.55,L=place(T,c.s+look,0,Q),d=clamp((near!==null?near:Q.line)*.8,-T.hw+2,T.hw-2);place(T,c.s+look,d,Q);
  const e=wrapAng(Math.atan2(Q.x-c.x,Q.z-c.z)-c.yaw),v=cornerSpeed(T,c.s,c.stats.grip*.98*want,15);
  return {steer:clamp(-e*3.2,-1,1),gas:c.v<v,brake:c.v>v+3,nitro:c.nitro>.5&&v>c.stats.top||(c.boost&&v>c.stats.top)};
}
export function cornerSpeed(T,s,grip,brake){
  let best=999;for(let x=0;x<=190;x+=x<60?8:16){const i=T.at(Math.floor((s+x)/STEP)%(T.closed?T.n:1e9)),k=Math.abs(T.k[i]);if(k>.002){const v=Math.sqrt(grip/k+2*brake*Math.max(0,x-4));if(v<best)best=v}}return best;
}

/** A rival. It runs on the road's own coordinates, which is cheap and never gets lost. */
function rival(R,c,dt){
  const T=R.T,st=c.stats,help=R.rubber(c);
  let vmax=cornerSpeed(T,c.s,st.grip*1.16*c.skill*c.skill,14)*help,top=st.top*c.skill*help*(c.boost?1.12:1);
  if(c.finished)top=Math.min(top,28);
  if(c.boostT>0){c.boostT-=dt;c.boost=vmax>top;}else{c.boost=false;if(R.t>4&&R.r()<dt*.09&&vmax>top*1.1)c.boostT=1.6+R.r()*1.4}
  // choose a line, and look for something slower ahead
  place(T,c.s+c.v*.5+6,0,P);
  let want=clamp(P.line*.75+c.lane*(1-Math.min(1,Math.abs(P.line)/6)*.6),-T.hw+1.6,T.hw-1.6),slow=999;
  const reach=8+c.v*1.25;
  for(const o of R.obstacles){if(o===c||o.gone)continue;let ds=R.gap(o.s-c.s);const rel=c.v-(o.vs===undefined?o.v:o.vs);
    if(ds<-3||ds>reach||rel<1&&ds>9)continue;const w=(o.W+c.W)/2+.7;
    if(Math.abs(o.d-want)<w){const a=o.d-w-.3,b=o.d+w+.3,room=T.hw-1.2;let pick=Math.abs(a-c.d)<Math.abs(b-c.d)?a:b;if(pick<-room)pick=b;if(pick>room)pick=a;want=pick}
    if(Math.abs(o.d-c.d)<w-.3&&ds>0){const vv=Math.max(0,(o.vs===undefined?o.v:o.vs))+Math.max(0,ds-6)*.9;slow=Math.min(slow,vv)}}
  const go=Math.min(vmax,top,slow);
  if(c.stun>0){c.stun-=dt;c.v=damp(c.v,c.v*.7,1.5,dt)}
  else if(c.v<go)c.v+=st.acc*(c.boost?1.6:1)*Math.max(.05,1-(c.v/(top*1.02))**3)*dt*(c.v<12?1.15:1);
  else c.v=Math.max(go,c.v-(c.v>top&&go>=top?4:17)*dt);
  c.brake=c.v>go+1.5;
  const vy=clamp((want-c.d)*2.1,-1,1)*Math.min(7.5,c.v*.28);c.lat=damp(c.lat,vy,5,dt);
  moveOnRoad(R,c,dt);
}
function moveOnRoad(R,c,dt){
  const T=R.T;c.d=clamp(c.d+c.lat*dt,-T.hw+.9,T.hw-.9);c.prog+=c.v*dt;c.s=T.closed?((c.prog%T.len)+T.len)%T.len:Math.min(c.prog,T.len-1);
  place(T,c.s,c.d,P);const bend=P.k*c.v*c.v/c.stats.grip;c.x=P.x;c.y=P.y;c.z=P.z;c.gr=P.gr;c.tx=P.tx;c.tz=P.tz;c.k=P.k;c.hint=P.i;
  const sl=clamp(bend*.12,-.2,.2)*(c.v>22?1:0);c.spin=damp(c.spin||0,0,2.4,dt);
  c.yaw=Math.atan2(P.tx,P.tz)-Math.atan2(c.lat,Math.max(c.v,5))-sl*.7+c.spin;c.steer=damp(c.steer,clamp(bend+c.lat*.08,-1,1),6,dt);
  c.roll=damp(c.roll,clamp(bend*.05,-.06,.06),5,dt);c.pitch=damp(c.pitch,c.brake?.025:-.008,5,dt);c.vx=Math.sin(c.yaw)*c.v;c.vz=Math.cos(c.yaw)*c.v;
}

/** A patrol car. It hangs behind the player, then lunges. */
function patrol(R,c,dt){
  const p=R.me,st=c.stats,ds=p.prog-c.prog;
  if(ds>160&&c.v>10){c.prog=p.prog-120;c.v=p.v+4}              // never left behind for good
  let want=p.v+clamp(ds*.35,-9,16);c.act-=dt;
  if(ds<16&&ds>-3&&c.act<0){c.act=4+R.r()*4;c.lunge=.9;c.side=R.r()<.5?-1:1}
  if(c.lunge>0){c.lunge-=dt;want+=10}
  want=Math.min(want,st.top*1.08);if(c.stun>0){c.stun-=dt;want*=.55}
  c.v+=clamp(want-c.v,-15*dt,st.acc*1.5*dt);c.v=Math.max(0,c.v);
  const d=c.lunge>0?p.d:clamp(p.d+c.side*2.6,-R.T.hw+1,R.T.hw-1);c.lat=damp(c.lat,clamp((d-c.d)*2.4,-6.5,6.5),6,dt);
  for(const o of R.obstacles)if(o.traffic&&!o.gone){const g=R.gap(o.s-c.s);if(g>0&&g<14&&Math.abs(o.d-c.d)<2.2)c.lat+=c.d>o.d?3:-3}
  c.brake=false;c.boost=false;moveOnRoad(R,c,dt);
}

export class Race{
  /* o: {T, ev, D, players:[{name,car,stats,look}], net, seed, onEvent} */
  constructor(o){
    Object.assign(this,o);const T=this.T,ev=this.ev;this.r=rng((ev.seed||1)*13+(o.runSeed||0));this.t=-3.2;this.cars=[];this.events=[];this.over=false;this.laps=ev.laps||1;
    this.goal=T.closed?this.laps*T.len:T.finish;this.help=o.help===undefined?.6:o.help;this.near={chain:0,t:0,n:0,best:0};this.driftPts={now:0,bank:0,chain:1,t:0};this.busted=false;
    this.order=[];this.cutT=0;
    const grid=[];let row=0;
    const add=c=>{grid.push(c);this.cars.push(c)};
    const riv=(o.rivals||[]).map(r=>makeCar({...r,kind:'ai',lane:lerp(-T.hw+3,T.hw-3,this.r()),nitro:1}));
    const ps=o.players.map((p,i)=>makeCar({...p,kind:p.kind||'me',slot:i}));
    // rivals line up ahead of the player, as a street grid would
    for(const c of riv)add(c);for(const c of ps)add(c);
    if(ev.fairGrid)grid.sort((a,b)=>(a.slot??9)-(b.slot??9));
    grid.forEach((c,i)=>{const n=grid.length,col=n===1?0:i%2?1:-1;putCar(T,c,(T.closed?-6:T.start+24)-Math.floor(i/2)*8-(i%2)*2,col*(T.hw*.36));c.prog=T.closed?c.prog:c.s});
    this.mine=ps.filter(c=>c.kind==='me');this.me=this.mine[0];
    this.cops=[];
    if(ev.mode==='getaway'){for(let i=0;i<3;i++){const c=makeCar({kind:'cop',name:'Patrol',stats:statsFor(ev.pr+10),def:{body:'cop'},L:4.6,W:1.86,side:i%2?1:-1,act:3+i*1.6,lunge:0});putCar(T,c,Math.max(6,T.start-14-i*9+20),[0,-3,3][i]);this.cops.push(c);this.cars.push(c)}
      this.blocks=[];for(let s=T.start+500;s<T.finish-250;s+=430+this.r()*220){const gap=lerp(-T.hw+3,T.hw-3,this.r());for(let d=-T.hw+2.3;d<=T.hw-2;d+=4.7)if(Math.abs(d-gap)>3.6)this.blocks.push({s,d,v:0,vs:0,L:1.9,W:4.6,block:true,gone:false,yaw:Math.PI/2+(this.r()-.5)*.3})}}
    if(ev.mode==='chase'){const c=riv[0];putCar(T,c,T.start+24+ev.lead,0);c.prog=c.s;c.v=16;c.react=0}
    if(ev.gates){this.gate=0;this.left=ev.budget}
    this.makeTraffic();
    this.barriers=this.blocks||[];
  }
  emit(k,c,v){this.events.push([k,c,v]);if(this.onEvent)this.onEvent(k,c,v)}
  gap(ds){const L=this.T.len;if(this.T.closed){if(ds>L/2)ds-=L;if(ds<-L/2)ds+=L}return ds}
  rubber(c){if(!this.me||this.net||this.ev.mode==='chase')return 1;return 1+clamp((this.me.prog-c.prog)/350,-1,1)*(this.ev.rivals===1?.045:.055)}
  makeTraffic(){
    const {T,ev}=this,r=rng((ev.seed||1)*71+3);this.traffic=[];if(!ev.density)return;
    const L=LANES[T.lanes],span=T.len;
    for(const [set,dir] of [[L.own,1],[L.on,-1]])for(const d of set){
      const v=(dir>0?15+r()*3:13+r()*3)*(1+ev.pr/320),gap=105/ev.density;let s=r()*gap;
      while(s<span-30){this.traffic.push({traffic:true,s0:s,s,d,d0:d,vs:dir*v,v,dir,type:r.pick(['hatch','hatch','sedan','sedan','rick','rick','van','bus','truck']),col:r.int(0,9),gone:true,late:s<T.start+150||(T.closed&&s>span-90)||(!T.closed&&s>span-40),hit:0,L:4.2,W:1.8});s+=gap*(.55+r()*.9)}
    }
    const dims={hatch:[3.6,1.6],sedan:[4.3,1.7],rick:[2.7,1.35],van:[4.8,1.85],bus:[9.5,2.4],truck:[7.4,2.35]};for(const t of this.traffic)[t.L,t.W]=dims[t.type];
  }
  stepTraffic(dt){const L=this.T.len,t=Math.max(0,this.t);
    for(const c of this.traffic){
      if(c.hit>0){c.hit-=dt;c.hs*=Math.exp(-.9*dt);c.s+=c.hs*dt;c.d=clamp(c.d+c.hd*dt,-this.T.hw-.4,this.T.hw+.4);c.hd*=Math.exp(-1.2*dt);c.spinA+=c.hw*dt;c.hw*=Math.exp(-1.1*dt);c.up=Math.max(0,c.up+c.uv*dt);c.uv-=16*dt;if(c.hit<=0)c.dead=8;continue}
      if(c.dead>0){c.dead-=dt;c.gone=true;continue}
      const raw=c.s0+c.vs*t,w=Math.floor(raw/L);c.s=raw-w*L;c.d=c.d0+Math.sin(raw*.013+c.s0)*.25;c.gone=c.late&&w===0;c.spinA=0;c.up=0}
  }
  step(dt,inputs){
    this.t+=dt;const T=this.T;this.stepTraffic(dt);
    const idle={steer:0,gas:false,brake:false,nitro:false},go=this.t>=0;
    this.obstacles=[...this.cars.filter(c=>!c.out),...this.traffic,...this.barriers];
    for(const c of this.cars){if(c.out){continue}
      if(c.kind==='me'){let i=go?inputs[this.mine.indexOf(c)]||idle:idle;if(c.done)i=autopilot(T,c,.7);if(go||c.done)drive(T,c,i,dt,this.help,(k,a,v)=>{if(k==='wall')this.crack(a,clamp(v*.006,.02,.07));this.emit(k,a,v)})}
      else if(c.kind==='ai'){if(go&&this.t>(c.react||0))rival(this,c,dt)}
      else if(c.kind==='cop'){if(go)patrol(this,c,dt)}
      else if(c.kind==='net')this.ghost(c,dt);
      c.hitT-=dt}
    if(go){this.touch();for(const m of this.mine)this.tricks(m,dt);this.rules(dt)}
  }
  /** A friend's car: keep moving it the way it was last seen, and slide onto each new report. */
  ghost(c,dt){const n=c.netState;if(!n)return;n.age+=dt;const a=Math.min(n.age,.5),x=n.x+n.vx*a,z=n.z+n.vz*a,ox=c.x,oz=c.z;
    const far=Math.hypot(x-c.x,z-c.z)>18;c.x=far?x:damp(c.x+n.vx*dt,x,9,dt);c.z=far?z:damp(c.z+n.vz*dt,z,9,dt);c.yaw+=wrapAng(n.yaw-c.yaw)*(1-Math.exp(-11*dt));
    project(this.T,c.x,c.z,far?-1:c.hint,P);c.hint=P.i;c.s=P.s;c.d=P.d;c.y=P.y;c.gr=P.gr;c.tx=P.tx;c.tz=P.tz;c.prog=n.prog+n.v*a;c.v=n.v;c.vx=n.vx;c.vz=n.vz;c.boost=n.boost;c.drift=n.drift;c.slip=n.drift?.3:0;c.steer=damp(c.steer,n.steer||0,9,dt)}
  touch(){
    const A=this.cars;
    for(let i=0;i<A.length;i++){const a=A[i];if(a.out)continue;
      for(let j=i+1;j<A.length;j++){const b=A[j];if(b.out)continue;this.bump(a,b)}
      if(a.kind==='me'||a.kind==='cop'){for(const t of this.traffic)if(!t.gone&&t.hit<=0)this.crash(a,t);for(const t of this.barriers)if(!t.gone)this.crash(a,t)}}
  }
  shove(c,dd,dv,dl){ // sideways metres, change along the road, sideways speed
    if(c.kind==='net')return;
    if(c.kind==='me'){c.x-=c.tz*dd;c.z+=c.tx*dd;c.vx+=c.tx*dv-c.tz*dl;c.vz+=c.tz*dv+c.tx*dl}
    else{c.d+=dd;c.v=Math.max(0,c.v+dv);c.lat+=dl}}
  bump(a,b){
    const ds=this.gap(b.s-a.s);if(Math.abs(ds)>5)return;const dd=b.d-a.d,ps=(a.L+b.L)/2*.94-Math.abs(ds),pd=(a.W+b.W)/2*.98-Math.abs(dd);if(ps<=0||pd<=0)return;
    const va=a.v,vb=b.v,rel=va-vb,me=a.kind==='me'?a:b.kind==='me'?b:null,ot=me===a?b:a;
    if(pd<ps*.8){const g=dd>=0?1:-1;this.shove(a,-g*pd*.5,0,-g*1.4);this.shove(b,g*pd*.5,0,g*1.4);
      if(me&&me.hitT<=0){me.hitT=.6;this.emit('rub',me,3);if(ot.kind==='cop')this.hurt(me,.008);this.crack(me,.05)}}
    else{const g=ds>=0?1:-1,push=ps*.5;
      if(rel*g>0){this.shove(a,0,-rel*.55,0);this.shove(b,0,rel*.55,0);
        if(me&&me.hitT<=0){me.hitT=.5;this.emit('hit',me,Math.abs(rel));if(ot.kind==='cop')this.hurt(me,.014+Math.abs(rel)*.0014);this.crack(me,.08)}
        const f=g>0?b:a;if(f.kind==='ai'&&Math.abs(rel)>7){f.spin=(this.r()-.5)*.9;f.stun=.5}}
      this.slide(a,-g*push);this.slide(b,g*push)}
  }
  slide(c,m){if(c.kind==='net')return;if(c.kind==='me'){c.x+=c.tx*m;c.z+=c.tz*m}else c.prog+=m}
  crash(a,t){
    const ds=this.gap(t.s-a.s);if(Math.abs(ds)>9)return;const dd=t.d-a.d,ps=(a.L+t.L)/2*.93-Math.abs(ds),pd=(a.W+t.W)/2*.95-Math.abs(dd);if(ps<=0||pd<=0)return;
    const rel=a.v-(t.vs||0);
    if(pd<ps*.45&&Math.abs(dd)>.3){const g=dd>=0?1:-1;this.shove(a,-g*pd,-a.v*.05,-g*2);if(t.traffic){t.d0t=0}
      if(a.kind==='me'&&a.hitT<=0){a.hitT=.4;this.emit('rub',a,4);this.breakChain(a);if(this.ev.mode==='getaway')this.hurt(a,.015);this.crack(a,.06)}return}
    const heavy=t.type==='bus'||t.type==='truck'?1:t.block?.35:.55;
    if(a.kind==='cop'){a.stun=1;a.v*=.6}else{const lose=clamp(rel*heavy,0,a.v*.82);this.shove(a,0,-lose,0);a.stun=.35;a.drift=0;a.boost=false;
      if(a.hitT<=0){a.hitT=.6;this.emit('crash',a,Math.abs(rel));this.breakChain(a);if(this.ev.mode==='getaway')this.hurt(a,.036);this.crack(a,.11)}}
    t.hit=3.2;t.hs=(t.vs||0)+rel*(heavy===1?.35:.8);t.hd=(dd>=0?1:-1)*(2+rel*.09)*(heavy===1?.4:1);t.hw=(this.r()-.5)*rel*(heavy===1?.03:.16);t.spinA=t.spinA||0;t.up=0;t.uv=heavy===1?1:Math.min(5.5,rel*.09);
    if(t.block){t.gone=true;t.hitAway=true}
  }
  hurt(c,k){if(this.ev.mode!=='getaway')return;c.health=Math.max(0,c.health-k);if(c.health<=0&&!this.over)this.end('wrecked')}
  /** Glass cargo: every knock costs some of the load. */
  crack(c,k){if(this.ev.mode!=='cargo'||c!==this.me||c.done)return;c.health=Math.max(0,c.health-k);if(c.health<=0&&!this.over)this.end('broken')}
  breakChain(c){if(c!==this.me)return;this.near.chain=0;this.driftPts.now=0}
  tricks(c,dt){
    // close passes and slipstream
    for(const t of this.traffic){if(t.gone||t.hit>0){t['p'+c.slot]=0;continue}const g=this.gap(t.s-c.s),was=t['p'+c.slot];t['p'+c.slot]=g>40||g<-40?0:g>0?1:-1;
      if(was===1&&g<=0&&c.v>17&&c.hitT<=0){const room=Math.abs(t.d-c.d)-(t.W+c.W)/2;if(room<1.45&&room>-.2){c.nitro=clamp(c.nitro+.13,0,1);
        if(c===this.me){const n=this.near;n.chain++;n.t=4.5;n.n++;n.best=Math.max(n.best,n.chain);const pts=Math.round((60+(room<.6?40:0)+(t.dir<0?50:0))*Math.min(6,1+(n.chain-1)*.25));if(this.ev.mode==='traffic')c.score+=pts;this.emit('near',c,{pts,chain:n.chain,room})}}}}
    if(c===this.me&&this.near.chain){this.near.t-=dt;if(this.near.t<=0)this.near.chain=0}
    c.draft=0;for(const o of this.cars)if(o!==c&&!o.out){const g=this.gap(o.s-c.s);if(g>5&&g<22&&Math.abs(o.d-c.d)<1.5&&c.v>25){c.draft=1;c.nitro=clamp(c.nitro+.07*dt,0,1);c.vx+=c.tx*1.6*dt;c.vz+=c.tz*1.6*dt;break}}
    if(c===this.me){const D=this.driftPts;
      if(c.drift&&Math.abs(c.slip)>.1){D.now+=Math.abs(c.slip)*c.v*dt*9*D.chain;D.t=2.2}
      else if(D.now>0&&!c.drift){if(D.now>25){D.bank+=D.now;if(this.ev.mode==='drift'){c.score+=D.now;this.emit('driftBank',c,Math.round(D.now))}D.chain=Math.min(4,D.chain+.5)}D.now=0}
      if(!c.drift){D.t-=dt;if(D.t<=0)D.chain=1}}
    // too slow in a chase
    if(this.ev.mode==='getaway'&&!c.done&&this.t>6){const close=this.cops.some(k=>Math.abs(k.prog-c.prog)<14);this.box=clamp((this.box||0)+(c.v<9&&close?dt/2.6:-dt/2),0,1);if(this.box>=1)this.end('boxed')}
  }
  rank(){const l=this.cars.filter(c=>c.kind!=='cop');l.sort((a,b)=>(a.out-b.out)||(b.done-a.done)||(a.done?a.time-b.time:a.out?b.outAt-a.outAt:b.prog-a.prog));return l}
  rules(dt){
    const ev=this.ev;
    for(const c of this.cars){if(c.kind==='cop'||c.out)continue;
      if(!c.done&&c.kind!=='net'&&c.prog>=this.goal){c.done=true;c.finished=true;c.time=this.t-(c.prog-this.goal)/Math.max(5,c.v);this.emit('finish',c)}
      const lap=this.T.closed?clamp(Math.floor(c.prog/this.T.len)+1,1,this.laps):1;if(lap!==c.lap){if(c.lap&&lap>c.lap&&c.kind==='me')this.emit('lap',c,lap);c.lap=lap}
      if(c.kind==='me'){const wrong=c.v>4&&(c.tx*Math.sin(c.yaw)+c.tz*Math.cos(c.yaw))<-.3;c.wrong=wrong?(c.wrong||0)+dt:0}}
    if(ev.mode==='knockout'&&!this.over){const live=this.rank().filter(c=>!c.out);this.cutT-=dt;
      if(this.cutT<=0){if(this.cutN===undefined){this.cutN=0;this.cutT=(ev.cut||20)*1.35}
        else if(live.length>1){this.cutT=ev.cut||20;const last=live[live.length-1];last.out=true;last.outAt=this.t;last.done=last.done||false;this.emit('cut',last);if(last===this.me)return this.end('cut');if(live.length===2)return this.end('won')}}
    }
    if(ev.gates&&!this.me.done&&!this.over){this.left-=dt;
      while(this.gate<ev.gates.length&&this.me.prog>=ev.gates[this.gate]){this.gate++;this.left+=ev.gain;this.emit('gate',this.me,ev.gain)}
      if(this.left<=0)return this.end('late')}
    if(ev.mode==='chase'&&!this.over){const run=this.cars.find(c=>c.kind==='ai');this.lead=run.prog-this.me.prog;
      if(this.lead<5.5){this.caughtAt=(this.me.prog-T0(this))/(this.goal-T0(this));return this.end('caught')}
      if(run.prog>=this.goal)return this.end('lost')}
    if(ev.limit&&this.t>ev.limit&&!this.me.done&&!this.over)return this.end('late');
    if(!this.over&&this.mine.length&&this.mine.every(c=>c.done))this.end('done');
  }
  end(why){if(this.over)return;this.over=true;this.why=why;this.place=this.rank().indexOf(this.me)+1;this.emit('over',this.me,why)}
}

const T0=R=>R.T.start+24;
/** How long a strong run takes on this road with this rating. Sets targets for clock and knockout. */
export function parTime(T,ev,pr=ev.pr){
  const e={...ev,density:0,mode:'sprint'},R=new Race({T,ev:e,players:[],rivals:[{stats:statsFor(pr),skill:1,name:''}]});R.rubber=()=>1;R.rules=()=>{};
  const c=R.cars[0];let n=0;while(c.prog<R.goal&&n++<40000)R.step(1/30,[]);return R.t;
}
/** Fills in the targets that depend on the road. */
export function prepare(T,ev){
  const par=parTime(T,ev);ev={...ev,par};
  if(ev.mode==='clock'){ev.targets=[par*1.30,par*1.17,par*1.07];ev.limit=ev.targets[0]}
  if(ev.mode==='knockout')ev.cut=par/5.9;
  if(ev.mode==='drift'){let turn=0;for(const k of T.k)turn+=Math.abs(k)*STEP;const b=(turn*85+T.len*.12)*(1+ev.pr/120);ev.targets=[b*.5,b,b*1.7].map(v=>Math.round(v/50)*50)}
  if(ev.mode==='traffic'){const b=T.len*.55*(1+ev.pr/300);ev.targets=[b*.5,b,b*1.7].map(v=>Math.round(v/50)*50)}
  if(ev.mode==='check'){const from=T.start+24,n=Math.max(4,Math.round((T.finish-from)/620)),leg=(T.finish-from)/n;
    ev.gates=Array.from({length:n-1},(_,i)=>from+leg*(i+1));ev.gain=Math.ceil(par/n*1.25);ev.budget=Math.ceil(par/n*1.25+6);ev.targets=[par*1.7,par*1.22,par*1.1]}
  if(ev.mode==='cargo'){ev.targets=[.01,.4,.75];ev.limit=par*1.75}
  if(ev.mode==='chase')ev.lead=Math.round(70+(T.finish-T.start)*.028);
  return ev;
}
export function starsFor(R){
  const m=R.ev.mode,c=R.me,w=R.why;
  if(m==='clock'||m==='check')return w==='done'?(c.time<=R.ev.targets[2]?3:c.time<=R.ev.targets[1]?2:1):0;
  if(m==='drift'||m==='traffic'){const s=c.score;return w==='done'?R.ev.targets.filter(t=>s>=t).length:0}
  if(m==='getaway')return w==='done'?(c.health>.6?3:c.health>.3?2:1):0;
  if(m==='cargo')return w==='done'?R.ev.targets.filter(t=>c.health>=t-1e-6).length:0;
  if(m==='chase')return w==='caught'?(R.caughtAt<.55?3:R.caughtAt<.8?2:1):0;
  if(m==='captain'||m==='duel')return R.place===1&&w!=='late'?3:0;
  return R.place<=3?4-R.place:0;
}
/** The other drivers in a career event. */
const NAMES=['Pinto','Jaya','Kabir','Meenu','Arjun','Lata','Farhan','Sunny','Devika','Oomen','Tashi','Rekha','Imran','Gauri','Bittu','Noor','Vikram','Malli','Joseph','Pari'];
export function rivalsFor(ev,D,CARS,seed=0){
  const r=rng(ev.seed*5+11+seed),pool=[...NAMES],out=[];
  for(let i=0;i<ev.rivals;i++){const boss=ev.boss,run=ev.mode==='chase',t=ev.rivals<2?1:1-i/(ev.rivals-1),pr=ev.pr+(boss?-3:run?-8:ev.final?-4:-9+t*8)-(ev.di===0?4:ev.di===1?2:0);
    const near=[...CARS].filter(c=>c.id!=='kaveri').sort((a,b)=>Math.abs(a.pr+8-pr)-Math.abs(b.pr+8-pr)).slice(0,4),def=boss?CARS.find(c=>c.id===D.car):r.pick(near);
    out.push({name:boss?D.captain:pool.splice(r.int(0,pool.length-1),1)[0],def,stats:statsFor(pr),skill:boss||ev.final?.985:run?.915:.90+t*.075,react:.05+r()*.35,look:{paint:boss?def.paint:null,seed:r.int(0,99),decal:boss?'garland':r.pick(['none','none','twin','flash','wave','check']),rim:r.int(0,3),glow:''},L:def.dim[0],W:def.dim[1]})}
  return out;
}

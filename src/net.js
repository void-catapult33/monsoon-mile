// Friend rooms over one Wi-Fi or hotspot. Link.java carries lines of text; this file gives them meaning.
export const NET_VERSION=1;
const num=(v,a,b,d=0)=>typeof v==='number'&&isFinite(v)?Math.min(b,Math.max(a,v)):d,str=(v,n)=>String(v??'').replace(/[\u0000-\u001f]/g,'').slice(0,n);
export const cleanLook=(l,o)=>({paint:/^#[0-9a-f]{6}$/i.test(l?.paint)?l.paint:null,decal:o.decals.includes(l?.decal)?l.decal:'none',rim:num(l?.rim,0,3)|0,glow:o.glows.includes(l?.glow)?l.glow:''});
export class Net{
  constructor(o){Object.assign(this,o);this.bridge=window.AndroidLink;this.reset()}
  get can(){return!!this.bridge}
  reset(){this.role=null;this.players=[];this.me=0;this.found=new Map();this.here=[];this.cfg={district:0,laps:0,traffic:true,equal:true,mode:'sprint',seed:1};this.stage='idle';this.ready=new Set()}
  host(me){this.reset();this.role='host';this.stage='room';this.players=[{slot:0,...me}];this.bridge.host(str(me.name,14)||'Player')}
  search(me){this.reset();this.role='guest';this.mine=me;this.stage='search';this.bridge.search()}
  join(ip){this.stage='joining';this.bridge.join(ip)}
  leave(){if(this.role&&this.bridge)this.bridge.stop();this.reset()}
  tell(o,to=-1){try{this.bridge.send(to,JSON.stringify(o))}catch(e){}}
  clean(p){return{name:str(p?.name,14)||'Friend',car:this.cars.includes(p?.car)?p.car:this.cars[0],pr:num(p?.pr,0,140,10),up:Object.fromEntries(['engine','gear','tyre','nitro'].map(k=>[k,num(p?.up?.[k],0,6)|0])),look:cleanLook(p?.look,this)}}
  share(){if(this.role==='host')this.tell({k:'room',players:this.players,cfg:this.cfg});this.changed()}
  /** called by Android: hosting, found, open, msg, left, closed, failed */
  on(kind,data){
    if(kind==='hosting'){this.here=data.split(' ').filter(Boolean);this.changed()}
    else if(kind==='found'){const i=data.indexOf(' ');this.found.set(data.slice(0,i),str(data.slice(i+1),14));this.changed()}
    else if(kind==='open'){this.stage='hello';this.tell({k:'hi',v:NET_VERSION,...this.mine});this.changed()}
    else if(kind==='failed'){this.stage=this.role==='host'?'failed':'nojoin';this.changed()}
    else if(kind==='left'){const s=+data;this.players=this.players.filter(p=>p.slot!==s);this.tell({k:'bye',i:s});this.gone(s);this.share();this.checkReady()}
    else if(kind==='closed'){const was=this.stage;this.reset();this.stage='lost';this.lost(was);this.changed()}
    else if(kind==='msg'){let from=0,t=data;if(this.role==='host'){const i=data.indexOf('|');from=+data.slice(0,i);t=data.slice(i+1)}let m;try{m=JSON.parse(t)}catch(e){return}if(m&&typeof m==='object')this.msg(m,from)}
  }
  msg(m,from){
    if(this.role==='host'){
      if(m.k==='hi'){if(m.v!==NET_VERSION)return this.tell({k:'old'},from);if(this.stage!=='room')return this.tell({k:'busy'},from);this.players=this.players.filter(p=>p.slot!==from);this.players.push({slot:from,...this.clean(m)});this.tell({k:'you',i:from},from);this.share()}
      else if(m.k==='me'){const p=this.players.find(p=>p.slot===from);if(p&&this.stage==='room'){Object.assign(p,this.clean(m));this.share()}}
      else if(m.k==='rdy'){this.ready.add(from);this.checkReady()}
      else if(m.k==='s'||m.k==='f'){m.i=from;const o=this.state(m);if(!o)return;for(const p of this.players)if(p.slot&&p.slot!==from)this.tell(o,p.slot);this.apply(o)}
    }else{
      if(m.k==='you'){this.me=num(m.i,1,3)|0;this.stage='room';this.changed()}
      else if(m.k==='room'&&Array.isArray(m.players)){this.players=m.players.slice(0,4).map(p=>({slot:num(p?.slot,0,3)|0,...this.clean(p)}));this.setCfg(m.cfg);if(this.stage==='hello')this.stage='room';this.changed()}
      else if(m.k==='go'){this.setCfg(m.cfg);if(Array.isArray(m.players))this.players=m.players.slice(0,4).map(p=>({slot:num(p?.slot,0,3)|0,...this.clean(p)}));this.stage='race';this.begin(this.cfg,this.players,this.me)}
      else if(m.k==='start')this.green();
      else if(m.k==='again'){this.stage='room';this.toRoom()}
      else if(m.k==='bye')this.gone(num(m.i,0,3)|0);
      else if(m.k==='old'||m.k==='busy'){const s=m.k;this.bridge.stop();this.reset();this.stage=s;this.changed()}
      else if(m.k==='s'||m.k==='f'){const o=this.state(m);if(o)this.apply(o)}
    }}
  setCfg(c){this.cfg={district:num(c?.district,0,9)|0,laps:num(c?.laps,0,5)|0,traffic:!!c?.traffic,equal:!!c?.equal,mode:c?.mode==='circuit'?'circuit':'sprint',seed:num(c?.seed,1,1e6,1)|0}}
  state(m){const i=num(m.i,0,3)|0;if(m.k==='f')return{k:'f',i,t:num(m.t,0,3600)};if(!Array.isArray(m.a)||m.a.length<9)return null;const a=m.a.map(v=>num(v,-1e5,1e5));return{k:'s',i,a}}
  apply(m){if(m.k==='f')this.finished(m.i,m.t);else{const a=m.a;this.moved(m.i,{x:a[0],z:a[1],yaw:a[2],vx:a[3],vz:a[4],prog:a[5],v:a[6],boost:!!(a[7]&1),drift:a[7]&2?1:0,steer:a[8],age:0})}}
  go(){this.cfg.seed=1+Math.floor(Math.random()*9e5);this.ready=new Set();this.stage='race';this.tell({k:'go',cfg:this.cfg,players:this.players});this.begin(this.cfg,this.players,0)}
  loaded(){if(this.role==='host'){this.ready.add(0);clearTimeout(this.wait);this.wait=setTimeout(()=>this.fire(),25000);this.checkReady()}else this.tell({k:'rdy'})}
  checkReady(){if(this.role==='host'&&this.stage==='race'&&this.ready.has(0)&&!this.lit&&this.players.every(p=>this.ready.has(p.slot)))this.fire()}
  fire(){if(this.stage!=='race'||this.lit)return;clearTimeout(this.wait);this.lit=true;this.tell({k:'start'});this.green()}
  again(){this.lit=false;this.stage='room';if(this.role==='host')this.tell({k:'again'});this.changed()}
  send(c){const r=(v,k=100)=>Math.round(v*k)/k;this.tell({k:'s',i:this.me,a:[r(c.x),r(c.z),r(c.yaw,1000),r(c.vx),r(c.vz),r(c.prog),r(c.v),(c.boost?1:0)|(c.drift?2:0),r(c.steer)]})}
  done(t){this.tell({k:'f',i:this.me,t})}
}

// Your best run on a road, kept on the phone and shown as a see-through car.
import {clamp,lerp,wrapAng} from './util.js';

const KEY='monsoon-mile-ghosts';
const RATE=5;          // samples each second
const FIELDS=5;        // x, y, z, distance along the race (all in cm, as steps), heading (in thousandths)
const KEEP=300;        // oldest runs are dropped after this many
/** Races that are decided by time, so a ghost makes sense. */
export const GHOST_MODES=['sprint','circuit','clock','captain','check','duel'];

const toText=a=>{const b=new Uint8Array(a.buffer);let s='';for(let i=0;i<b.length;i+=4096)s+=String.fromCharCode(...b.subarray(i,i+4096));return btoa(s)};
const fromText=t=>{const s=atob(t),b=new Uint8Array(s.length);for(let i=0;i<s.length;i++)b[i]=s.charCodeAt(i);return new Int16Array(b.buffer)};

export class Recorder{
  constructor(){this.data=[];this.n=0;this.last=[0,0,0,0]}
  /** Call after every physics step. Samples land on exact moments, so replays do not jitter. */
  step(t,car){
    while(t>=this.n/RATE&&this.n<RATE*600){
      const late=t-this.n/RATE,now=[car.x-car.vx*late,car.y,car.z-car.vz*late,car.prog-car.v*late].map(v=>Math.round(v*100));
      now.forEach((v,i)=>{const d=v-this.last[i];
        // the first sample can be far from zero, so it is stored on its own
        this.data.push(this.n?clamp(d,-32768,32767):0)});
      if(!this.n)this.start=now;
      this.data.push(Math.round(wrapAng(car.yaw)*1000));this.last=now;this.n++;
    }
  }
  finish(info){return{...info,start:this.start,d:toText(Int16Array.from(this.data))}}
}

export class Replay{
  constructor(run){
    const raw=fromText(run.d),n=Math.floor(raw.length/FIELDS),at=[...run.start];this.run=run;this.n=n;this.p=new Float32Array(n*FIELDS);
    for(let i=0;i<n;i++){for(let k=0;k<4;k++){at[k]+=raw[i*FIELDS+k];this.p[i*FIELDS+k]=at[k]/100}this.p[i*FIELDS+4]=raw[i*FIELDS+4]/1000}
    this.hint=0;
  }
  /** Where the ghost is at time t. Writes x, y, z, yaw and speed into `out`. */
  at(t,out){
    const p=this.p,f=clamp(t*RATE,0,this.n-1.001),i=Math.floor(f),u=f-i,a=i*FIELDS,b=a+FIELDS;
    out.x=lerp(p[a],p[b],u);out.y=lerp(p[a+1],p[b+1],u);out.z=lerp(p[a+2],p[b+2],u);
    out.yaw=p[a+4]+wrapAng(p[b+4]-p[a+4])*u;out.v=t>0?(p[b+3]-p[a+3])*RATE:0;out.over=t*RATE>this.n-1;return out;
  }
  /** Seconds between you and the ghost at this point of the road. Plus means you are ahead. */
  gap(t,prog){
    const at=i=>this.p[i*FIELDS+3];let i=clamp(this.hint,0,this.n-2);
    while(i<this.n-2&&at(i+1)<prog)i++;while(i>0&&at(i)>prog)i--;this.hint=i;
    const step=at(i+1)-at(i);return(i+(step>.01?clamp((prog-at(i))/step,0,1):0))/RATE-t;
  }
}

let runs=null;
const all=()=>{if(!runs){runs={};try{const o=JSON.parse(localStorage.getItem(KEY));if(o&&typeof o==='object')runs=o}catch(e){}}return runs};
/** The saved run for an event, or null if there is none or the road has changed. */
export function findGhost(ev){
  const r=all()[ev.id];if(!r||r.seed!==ev.seed||r.len!==ev.len)return null;
  try{const g=new Replay(r);return g.n>5?g:null}catch(e){return null}
}
export function keepGhost(ev,recorder,info){
  const o=all();delete o[ev.id];o[ev.id]=recorder.finish({seed:ev.seed,len:ev.len,...info});
  for(let ids=Object.keys(o);ids.length;ids=Object.keys(o)){
    if(ids.length<=KEEP)try{localStorage.setItem(KEY,JSON.stringify(o));return}catch(e){/* full: drop the oldest and try again */}
    delete o[ids[0]];
  }
}
export function wipeGhosts(){runs={};try{localStorage.removeItem(KEY)}catch(e){}}

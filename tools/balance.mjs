// Plays every event without drawing, with a computer driver, and prints how it went.
import {DISTRICTS,EVENTS,CARS,statsFor} from '../src/data.js';import {makeTrack} from '../src/track.js';import {Race,autopilot,prepare,rivalsFor,starsFor} from '../src/sim.js';
const only=process.argv[2],dpr=+(process.argv[3]||0),verbose=process.argv[4];const sum={};let total=0;
for(const e of EVENTS){if(only&&only!=='all'&&!only.split(',').some(k=>e.id.startsWith(k)))continue;const D=DISTRICTS[e.di],T=makeTrack({seed:e.seed,loop:e.loop,len:e.len,D,bend:e.bend}),ev=prepare(T,e);
 const R=new Race({T,ev,D,players:[{name:'me',stats:statsFor(ev.pr+dpr),L:4,W:1.8}],rivals:rivalsFor(ev,D,CARS)});let walls=0,crash=0,n=0,lane=null;R.onEvent=(k,c)=>{if(k==='wall'&&c===R.me)walls++;if(k==='crash')crash++};
 while(!R.over&&n++<60*400){const c=R.me;let near=null;
  if(n%6===0){let bestS=-1e9,ln=c.hint>=0?T.line[c.hint]:0;for(let d=-T.hw+1.6;d<=T.hw-1.6;d+=.8){let sc=-Math.abs(d-ln*.8)*.35-Math.abs(d-c.d)*.12;for(const o of R.obstacles||[]){if(o===c||o.gone||o.kind==='cop')continue;const g=R.gap(o.s-c.s),rel=c.v-(o.vs??o.v);if(g<-4||rel<1&&g>8)continue;const t=Math.max(0,g-4)/Math.max(rel,1);if(t<2.6&&Math.abs(o.d-d)<(o.W+1.8)/2+.45)sc-=(2.8-t)*9}if(sc>bestS){bestS=sc;lane=d}}}
  near=lane===null?null:lane/.8;const I=autopilot(T,c,1,near);if(ev.mode==='drift'&&c.hint>=0){const k=T.k[T.at(c.hint+Math.round(c.v*.35/4))];if(Math.abs(k)>.005&&c.v>18&&!c.drift){I.brake=true;I.steer=Math.sign(k)}else if(c.drift){I.brake=false;I.gas=true}}R.step(1/60,[I])}
 const st=starsFor(R),mk=Math.max(...T.k.map(Math.abs));total+=R.t;(sum[ev.mode]??=[]).push(st);
 if(verbose||only&&only!=='all')console.log(ev.id.padEnd(9),ev.mode.padEnd(9),'pr',ev.pr,'len',T.len*(ev.laps||1)|0,'minR',(1/mk)|0,'t',R.t.toFixed(0),'par',ev.par.toFixed(0),R.why,'place',R.place,'stars',st,'walls',walls,'crash',crash,'score',R.me.score|0,(ev.targets||[]).map(x=>x|0).join('/'),'near',R.near.n,'hp',R.me.health.toFixed(2),'v̄',(R.me.prog/R.t*3.6)|0)}
for(const k in sum)console.log(k,'avg stars',(sum[k].reduce((a,b)=>a+b)/sum[k].length).toFixed(2),sum[k].join(''));console.log('driving minutes',(total/60).toFixed(0));

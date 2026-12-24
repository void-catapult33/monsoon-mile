// Two copies of the game joined by a stand-in for Link.java, racing each other.
import {open,save} from './lib.mjs';
const bridge=`window.AndroidLink={host(n){window.__nh=n;relay('host',n)},search(){relay('search')},join(ip){relay('join',ip)},send(to,l){relay('send',to,l)},stop(){relay('stop')}};window.AndroidDevice={vibrate(){},tilt(){return 0}};`;
const [A,B]=await Promise.all([open({save:save('low',{told:['intro']}),init:bridge}),open({save:save('low',{name:'Ravi',told:['intro'],car:'chikoo'}),init:bridge})]);let sent=0,size=0;
const to=(g,k,d)=>g.p.evaluate(([k,d])=>MONSOON.link(k,d),[k,d]).catch(()=>{});
await A.p.exposeFunction('relay',async(k,a,b)=>{if(k==='host')await to(A,'hosting','192.168.43.1');if(k==='send'){sent++;size+=b.length;await to(B,'msg',b)}if(k==='stop')await to(B,'closed','')});
await B.p.exposeFunction('relay',async(k,a,b)=>{if(k==='search')await to(B,'found','192.168.43.1 Asha');if(k==='join')await to(B,'open','');if(k==='send')await to(A,'msg','1|'+b);if(k==='stop')await to(A,'left','1')});
await A.act('host');await B.act('seek');await B.p.waitForTimeout(200);await B.shot('n-search');await B.act('joinip','192.168.43.1');await B.p.waitForTimeout(400);await A.act('cfg','mode','sprint');await A.p.waitForTimeout(200);await A.shot('n-room');await B.shot('n-guest');
console.log('players',await A.p.evaluate(()=>MONSOON.net.players.map(p=>p.name+' '+p.car)),await B.p.evaluate(()=>MONSOON.net.players.length+' me '+MONSOON.net.me));
await A.act('ngo');await Promise.all([A.loaded(),B.loaded()]);await A.p.waitForTimeout(500);console.log('stage',await A.p.evaluate(()=>MONSOON.net.lit),'t',await B.p.evaluate(()=>MONSOON.race.t));
for(const g of[A,B])await g.p.evaluate(()=>{const M=MONSOON;M.stage.render=()=>{};M.input.read=p=>M.autopilot(M.race.T,M.race.me,M.net.me?.97:1);window.adv=n=>{for(let i=0;i<n;i++)M.advance(1/30)}});
let off=[];for(let i=0;i<1900;i++){await Promise.all([A,B].map(g=>g.p.evaluate(()=>adv(2))));if(i%50===25){const q=await Promise.all([A.p.evaluate(()=>{const c=MONSOON.race?.cars.find(c=>c.kind==='net');return c&&[c.x,c.z]}),B.p.evaluate(()=>[MONSOON.race.me.x,MONSOON.race.me.z])]);if(q[0])off.push(Math.hypot(q[0][0]-q[1][0],q[0][1]-q[1][1]))}
 const d=await Promise.all([A,B].map(g=>g.p.evaluate(()=>MONSOON.race.me.done)));if(d[0]&&d[1])break}
await A.p.waitForTimeout(2200);await A.shot('n-endA');await B.shot('n-endB');console.log('gap between real and shown position, m: max',Math.max(...off).toFixed(1),'avg',(off.reduce((a,b)=>a+b)/off.length).toFixed(1),'msgs',sent,'avg bytes',size/sent|0);
for(const g of[A,B])console.log((await g.p.evaluate(()=>document.querySelector('.sheet')?.innerText)).replace(/\s+/g,' '));
await A.act('nagain');await B.p.waitForTimeout(300);console.log('back in room',await B.p.evaluate(()=>MONSOON.screen()+' '+MONSOON.net.players.length));
// bad input must not break anything
await B.p.evaluate(()=>{for(const x of['{','null','{"k":"room","players":[{"name":"<img src=x onerror=boom()>","car":"zzz","look":{"paint":"red;x"}}],"cfg":{"district":99}}','{"k":"s","i":9,"a":[1,2]}'])MONSOON.link('msg',x)});console.log('bad input ->',await B.p.evaluate(()=>JSON.stringify(MONSOON.net.players)+MONSOON.net.cfg.district+' img '+document.querySelectorAll('img').length));
await A.act('leave');await B.p.waitForTimeout(300);console.log('host left ->',await B.p.evaluate(()=>MONSOON.net.stage));console.log('errors',A.errs.length+B.errs.length);await A.b.close();await B.b.close();

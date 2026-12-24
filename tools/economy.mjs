import {CAREER as EVENTS,CARS,upCost,tunedStats,UPGRADES} from '../src/data.js';import {payout} from '../src/save.js';
let coins=4000,car=CARS[0],up={},replay=0,log=[];const pr=()=>tunedStats(car,up).pr;
for(const e of EVENTS){let g=0;const need=e.pr+(e.boss?3:0);
 const buy=()=>{for(;;){const next=CARS.filter(c=>c.price>0&&c.pr>pr()&&c.price<=coins).pop();if(next&&next.pr>=pr()+3){coins-=next.price;car=next;up={};continue}const o=UPGRADES.map(u=>[u.id,up[u.id]||0]).filter(u=>u[1]<6).sort((a,b)=>a[1]-b[1])[0];const target=CARS.find(c=>c.price>0&&c.pr>pr()+4);if(o&&pr()<need){const c=upCost(car,o[1]);if(c<=coins){coins-=c;up[o[0]]=o[1]+1;continue}}break}};buy();
 while(pr()<need-1&&g++<60){const p=payout(EVENTS[Math.max(0,e.n-1)],{place:1,near:{n:6},driftPts:{bank:0}},3,3);coins+=p.base+p.style;replay++;buy()}
 const p=payout(e,{place:2,near:{n:5},driftPts:{bank:300}},e.boss?3:2,0);coins+=p.base+p.style+p.first;if(e.i===14)log.push(`${e.id} car ${car.name} pr ${pr()} vs ${e.pr} coins ${coins|0} replays ${replay}`)}
console.log(log.join('\n'));

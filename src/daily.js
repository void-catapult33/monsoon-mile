// One race a day. The date picks the road, the rules and a borrowed car, so it is the same on every phone.
import {rng} from './util.js';
import {CARS,DISTRICTS,EVENTS,tunedStats} from './data.js';

const MODES_OF_THE_DAY=['sprint','clock','drift','circuit','traffic','sprint','knockout'];
export const dayNumber=(d=new Date())=>d.getFullYear()*10000+(d.getMonth()+1)*100+d.getDate();

export function dailyRace(day=dayNumber()){
  const r=rng(day*31+7);for(let i=0;i<5;i++)r();
  const weekday=new Date(Math.floor(day/10000),Math.floor(day/100)%100-1,day%100).getDay();
  const mode=MODES_OF_THE_DAY[weekday],D=r.pick(DISTRICTS),car=r.pick(CARS.filter(c=>c.price>=0&&c.pr>=18)),up=3;
  const stats=tunedStats(car,{engine:up,gear:up,tyre:up,nitro:up}),loop=mode==='circuit'||mode==='knockout';
  return{D,car,stats,ev:{id:'daily',day,mode,loop,seed:day%900000+17,len:Math.round(loop?r.range(1600,2100):r.range(3000,3900)),
    laps:mode==='circuit'?2:mode==='knockout'?3:1,bend:mode==='drift'?1.25:0,pr:Math.max(6,stats.pr-3),
    rivals:['sprint','circuit','knockout'].includes(mode)?5:0,density:{traffic:1.6,drift:0,circuit:.25,knockout:.25}[mode]??.75,prize:0}};
}
/** Coins for each new star. It follows how far the career has come, so it stays worth driving. */
export function dailyCoins(isOpen){
  let best=EVENTS[0];for(const e of EVENTS)if(!e.boss&&isOpen(e))best=e;return Math.round(best.prize*.6/50)*50;
}

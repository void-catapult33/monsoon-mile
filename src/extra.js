// The 500 extra levels: every district again in five kinds of light and weather, ten levels in each.
import {rng,lerp} from './util.js';

/* A sky replaces the district's own light and weather. The road and the buildings stay the district's. */
export const SKIES=[
 {id:'dawn', name:'Dawn', line:'First light, long shadows and an empty city',
  sky:['#4a6fa8','#e0a0a8','#ffd9a0'],sun:[.08,2.6],sunC:'#ffc090',sunI:2.1,amb:1.1,fog:['#dcb0a4',480],night:.32,wet:.3,rain:0},
 {id:'noon', name:'Noon', line:'White heat and hard shadows',
  sky:['#2470c0','#8cc4ea','#eef3e6'],sun:[.85,1.1],sunC:'#fffbee',sunI:3.5,amb:1.25,fog:['#cfe2ea',780],night:0,wet:0,rain:0},
 {id:'rain', name:'Cloudburst', line:'The sky opens and the road shines',
  sky:['#26323b','#4c5d66','#8a938e'],sun:[.4,.8],sunC:'#c4d2d6',sunI:1.0,amb:1.15,fog:['#66767a',340],night:.5,wet:1,rain:1,storm:true},
 {id:'fog',  name:'Fog', line:'You hear the traffic before you see it',
  sky:['#8f9ca3','#b4bdbf','#ced2cf'],sun:[.25,3.6],sunC:'#fff0dc',sunI:1.1,amb:1.35,fog:['#b9c1c0',250],night:.35,wet:.5,rain:0},
 {id:'night',name:'Midnight', line:'Street lamps, stars and nobody to complain',
  sky:['#04060f','#0d1530','#26284c'],sun:[.55,4.6],sunC:'#9ab0ff',sunI:.6,amb:.72,fog:['#141a33',500],night:1,wet:.4,rain:0},
];
export const PER_SET=10;
export const WINS_TO_OPEN=6;    // levels to win in a set before its duel and the next set open
export const CAREER_TO_OPEN=3;  // career events to win in a district before its first set opens

/* Nine race types in a new order for each set, then a duel. */
const MIXES=[
 ['sprint','check','circuit','cargo','traffic','chase','clock','knockout','drift'],
 ['check','sprint','chase','circuit','drift','sprint','cargo','getaway','knockout'],
 ['cargo','circuit','sprint','traffic','check','knockout','chase','clock','sprint'],
 ['chase','sprint','cargo','knockout','check','getaway','circuit','sprint','traffic'],
 ['circuit','check','drift','sprint','chase','cargo','knockout','getaway','clock'],
];
const NAME_A=['Early','Late','Broken','Quiet','Copper','Paper','Second','Borrowed','Salt','Hungry','Blue','Crooked','Lucky','Hollow','Loose','Silver','Dusty','Brass','Last','Sleepy','Painted','Narrow','Secret','Rusty','Velvet'],
 NAME_B=['Chai','Signal','Bridge','Lantern','Ferry','Market','Kite','Anchor','Ticket','Shortcut','Whistle','Temple','Tailor','Horn','Corner','Ladder','Umbrella','Parade','Platform','Mango','Peacock','Staircase','Radio','Monkey','Bakery'];

/** Builds the list. Career names in a district are not used again. */
export function makeExtras(districts,career){
  let n=career.length;
  return districts.flatMap((d,di)=>{
    const r=rng(40087+di*131),used=new Set(career.filter(e=>e.di===di).map(e=>e.name));
    return SKIES.flatMap((sky,k)=>[...MIXES[(k+di)%MIXES.length],'duel'].map((mode,i)=>{
      let name;do name=r.pick(NAME_A)+' '+r.pick(NAME_B);while(used.has(name));used.add(name);
      const final=mode==='duel',loop=mode==='circuit'||mode==='knockout',from=d.pr[0]+1+k*3.6,pr=Math.round(lerp(from,from+7.5,i/(PER_SET-1)));
      const len=final?3700+di*150:mode==='drift'?2300+di*60+r.range(0,300):loop?1500+di*55+r.range(0,350):2800+di*170+r.range(0,800);
      return{id:`${d.id}-${sky.id}${i}`,n:n++,di,set:k+1,i,mode,boss:false,final,name:final?`${sky.name} duel`:name,pr,seed:50000+di*2000+k*200+i*13,loop,bend:mode==='drift'?1.25:0,
        laps:mode==='circuit'?(i>5?3:2):mode==='knockout'?3:1,len,rivals:final||mode==='chase'?1:mode==='knockout'||mode==='sprint'||mode==='circuit'?5:0,
        density:mode==='traffic'?1.7:mode==='drift'?0:loop?.25:mode==='chase'||final?.6:mode==='cargo'?.4:.75,
        prize:Math.round((900+Math.pow(pr,1.76)*12.6)*(final?1.7:.8)/50)*50};
    }));
  });
}
export const withSky=(D,sky)=>sky?{...D,...sky,id:D.id,name:D.name,line:D.line,look:sky.id,skyName:sky.name}:D;

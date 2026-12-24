// Cars, districts, events and story. Everything here is original to this game.
import {rng,clamp,lerp} from './util.js';
import {makeExtras,withSky,SKIES} from './extra.js';

/* A performance rating (PR) turns into the numbers the physics uses. A car leans towards speed,
   pull or grip with its `lean`, but two cars with the same PR are about equally quick overall. */
export function statsFor(pr,lean=[0,0,0]){
  const p=pr/100;
  return {pr,top:(46+p*50)*(1+.05*lean[0]),acc:(7.2+p*8.6)*(1+.10*lean[1]),grip:(15.5+p*9)*(1+.07*lean[2]),nitro:2.2+p*1.6};
}
export const CLASSES={D:'#8fd0c4',C:'#6fb7ff',B:'#ffc53d',A:'#ff7a45',S:'#ff4d7d'};
/* shape: see car.js. price 0 = the car you start with, price -1 = cannot be bought. */
export const CARS=[
 {id:'chikoo',  name:'Chikoo',      cls:'D',pr:8, price:0,      lean:[-1,0,1], body:'hatch', dim:[3.5,1.56,1.46],paint:'#e8442e',about:'Aunt Meher’s old delivery hatch. Small, loud and never late.'},
 {id:'bulbul',  name:'Bulbul',      cls:'D',pr:13,price:9000,   lean:[0,1,0],  body:'hatch', dim:[3.7,1.64,1.42],paint:'#f5b50a',about:'A light three-door that jumps off the line.'},
 {id:'cheetal', name:'Cheetal',     cls:'D',pr:18,price:17000,  lean:[1,0,0],  body:'sedan', dim:[4.3,1.68,1.42],paint:'#2f7fd6',about:'A family saloon with a tuned engine nobody asked about.'},
 {id:'jugnu',   name:'Jugnu 16',    cls:'D',pr:23,price:27000,  lean:[0,-1,1], body:'coupe', dim:[4.0,1.68,1.28],paint:'#19a974',about:'Tiny coupe. Holds a corner longer than it should.'},
 {id:'mirchi',  name:'Mirchi GT',   cls:'C',pr:28,price:42000,  lean:[0,1,1],  body:'hatch', dim:[3.95,1.78,1.40],paint:'#ff5a1f',about:'A hot hatch with wide arches and a short temper.'},
 {id:'tamarind',name:'Tamarind',    cls:'C',pr:33,price:62000,  lean:[1,0,-1], body:'muscle',dim:[4.8,1.88,1.34],paint:'#7a2e1d',about:'Long bonnet, big engine, not much interest in turning.'},
 {id:'kulfi',   name:'Kulfi RS',    cls:'C',pr:38,price:84000,  lean:[-1,1,1], body:'sedan', dim:[4.45,1.80,1.40],paint:'#e9e2d0',about:'Rally saloon. Rain is its favourite weather.'},
 {id:'dhanush', name:'Dhanush',     cls:'C',pr:43,price:112000, lean:[0,0,0],  body:'coupe', dim:[4.4,1.80,1.28],paint:'#3b4cca',about:'The bow. Balanced, tidy and easy to trust.'},
 {id:'nilgai',  name:'Nilgai',      cls:'B',pr:48,price:150000, lean:[-1,1,0], body:'suv',   dim:[4.6,1.94,1.64],paint:'#26606b',about:'A tall car that has no business being this fast.'},
 {id:'varuna',  name:'Varuna',      cls:'B',pr:53,price:195000, lean:[0,-1,1], body:'coupe', dim:[4.45,1.86,1.24],paint:'#0fa3b1',about:'Named for the lord of water. Sticks to a flooded road.'},
 {id:'baagh',   name:'Baagh V8',    cls:'B',pr:58,price:250000, lean:[1,1,-1], body:'muscle',dim:[4.85,1.94,1.32],paint:'#ff9f1c',about:'The tiger. All growl, all torque.'},
 {id:'zafran',  name:'Zafran',      cls:'B',pr:63,price:320000, lean:[0,0,1],  body:'wedge', dim:[4.3,1.88,1.16],paint:'#e63946',about:'A folded-paper wedge with the engine behind your ears.'},
 {id:'makara',  name:'Makara',      cls:'A',pr:68,price:420000, lean:[1,0,0],  body:'coupe', dim:[4.7,1.94,1.26],paint:'#14342b',about:'A grand tourer that eats expressways.'},
 {id:'shikra',  name:'Shikra GT',   cls:'A',pr:73,price:540000, lean:[0,1,0],  body:'super', dim:[4.45,1.96,1.18],paint:'#f1f1ee',about:'The small hawk. Quick to launch and quicker to strike.'},
 {id:'vajra',   name:'Vajra',       cls:'A',pr:78,price:600000, lean:[0,-1,1], body:'wedge', dim:[4.4,1.98,1.12],paint:'#5e2ca5',about:'Thunderbolt. Low enough to post under a gate.'},
 {id:'neelam',  name:'Neelam',      cls:'A',pr:83,price:730000, lean:[1,0,0],  body:'super', dim:[4.55,2.0,1.16],paint:'#1646d6',about:'Sapphire paint over a carbon frame.'},
 {id:'indrajaal',name:'Indrajaal',  cls:'S',pr:88,price:880000,lean:[0,1,0],  body:'super', dim:[4.6,2.02,1.14],paint:'#c9184a',about:'Its name means illusion. Most rivals only see tail lights.'},
 {id:'samudra', name:'Samudra One', cls:'S',pr:93,price:1080000,lean:[1,-1,1], body:'hyper', dim:[4.75,2.04,1.10],paint:'#0b7a75',about:'Shaped in a water tank, not a wind tunnel.'},
 {id:'airavat', name:'Airavat',     cls:'S',pr:98,price:1350000,lean:[1,1,0],  body:'hyper', dim:[4.8,2.06,1.12],paint:'#eef2f5',about:'The storm elephant. The heaviest shove in the city.'},
 {id:'kaveri',  name:'Kaveri',      cls:'S',pr:104,price:-1,    lean:[0,0,1],  body:'hyper', dim:[4.65,2.02,1.10],paint:'#ffb000',about:'The car Tara built. Win the Monsoon Mile to bring it home.'},
];
export const carById=id=>CARS.find(c=>c.id===id)||CARS[0];

/* Upgrades: six steps each. Fully tuned, a car gains 18 PR and moves about one class up. */
export const UPGRADES=[
 {id:'engine',name:'Engine',  what:'Top speed',icon:'top'},
 {id:'gear',  name:'Gearbox', what:'Pull',     icon:'acc'},
 {id:'tyre',  name:'Tyres',   what:'Grip',     icon:'grip'},
 {id:'nitro', name:'Nitro',   what:'Longer, stronger boost',icon:'nitro'},
];
export const UP_MAX=6;
export function upCost(car,level){const base=Math.max(500,(car.price>0?car.price:car.price<0?1800000:9000)*.018);return Math.round(base*(1+level*.55)/50)*50}
export function tunedStats(car,up={}){
  const a=statsFor(car.pr,car.lean),b=statsFor(car.pr+24,car.lean),k=id=>(up[id]||0)/UP_MAX;
  const s={top:lerp(a.top,b.top,k('engine')),acc:lerp(a.acc,b.acc,k('gear')),grip:lerp(a.grip,b.grip,k('tyre')),nitro:a.nitro*(1+.4*k('nitro'))};
  s.pr=Math.round(car.pr+24*(k('engine')*.27+k('gear')*.23+k('tyre')*.25)); s.pr+=Math.round(k('nitro')*2);
  return s;
}
export const PAINTS=['#e8442e','#ff7a1f','#f5b50a','#ffe07a','#19a974','#0b7a75','#0fa3b1','#2f7fd6','#1646d6','#5e2ca5','#c9184a','#ff8fb1','#f1f1ee','#8d9499','#2a2d33','#0c0d10'];
export const DECALS=[{id:'none',name:'Plain',price:0},{id:'twin',name:'Twin stripe',price:2500},{id:'flash',name:'Side flash',price:4000},{id:'garland',name:'Truck garland',price:8000},{id:'wave',name:'High tide',price:12000},{id:'check',name:'Rally check',price:15000}];
export const RIMS=[{id:0,name:'Five spoke',price:0},{id:1,name:'Mesh',price:3000},{id:2,name:'Blade',price:6000},{id:3,name:'Dish',price:9000}];
export const GLOWS=[{id:'',name:'None',price:0},{id:'#ffb000',name:'Marigold',price:12000},{id:'#19e0c2',name:'Lagoon',price:12000},{id:'#ff3d81',name:'Gulal',price:12000},{id:'#5a7bff',name:'Neelam',price:12000}];

/* Ten districts. `sky`: top, middle, horizon, sunlight colours. sun: [height, turn]. */
export const DISTRICTS=[
 {id:'dock',  name:'Kolwa Docks',   line:'Cranes, containers and salt air',captain:'Bosco',  plate:'KD',car:'cheetal',pr:[8,20],
  sky:['#28406b','#c4705a','#ffb36b'],sun:[.10,.9],sunC:'#ffa566',sunI:2.4,amb:1.0,fog:['#c98a6c',420],night:.45,wet:.25,ground:'#5d564b',style:'dock',lanes:4,hills:2,bend:.9,build:['shed','brick']},
 {id:'bazaar',name:'Purani Bazaar', line:'Narrow lanes and string lights',captain:'Zoya',  plate:'PB',car:'mirchi',pr:[18,30],
  sky:['#1b1f4a','#6d3f7d','#f0815a'],sun:[.05,2.2],sunC:'#ff9a78',sunI:1.5,amb:.95,fog:['#8a5470',330],night:.8,wet:.1,ground:'#6b5a49',style:'bazaar',lanes:3,hills:3,bend:1.25,build:['old','old2','brick']},
 {id:'marine',name:'Marine Sweep',  line:'One long curve beside the sea',captain:'Rustom', plate:'MS',car:'dhanush',pr:[27,39],
  sky:['#2f7fc4','#8fc9e8','#ffe2b0'],sun:[.42,1.2],sunC:'#fff0cf',sunI:3.2,amb:1.15,fog:['#bfe0ea',700],night:0,wet:0,ground:'#c9b387',style:'marine',lanes:4,hills:2,bend:.7,build:['deco','deco2','glass']},
 {id:'tea',   name:'Neelgiri Estate',line:'Switchbacks through the tea',captain:'Ammu',  plate:'NE',car:'kulfi',pr:[36,48],
  sky:['#3d8fcf','#a9d8e6','#eaf5dc'],sun:[.6,4.0],sunC:'#fff6dc',sunI:3.1,amb:1.2,fog:['#cfe6dc',620],night:0,wet:.05,ground:'#4c7a35',style:'tea',lanes:3,hills:26,bend:1.35,build:['cottage']},
 {id:'metro', name:'Pillar Road',   line:'Flat out under the metro line',captain:'Deep',   plate:'PR',car:'nilgai',pr:[45,57],
  sky:['#070b1e','#152248','#3b3a66'],sun:[.5,5.2],sunC:'#8fa6ff',sunI:.7,amb:.8,fog:['#1d2444',480],night:1,wet:.35,ground:'#3b3d42',style:'metro',lanes:4,hills:3,bend:.65,build:['flat','glass','brick']},
 {id:'salt',  name:'White Rann',    line:'Salt flats, heat and no speed limit',captain:'Harpal',plate:'WR',car:'baagh',pr:[54,66],
  sky:['#3a86c8','#bcd9e4','#fff1d8'],sun:[.72,.4],sunC:'#fffaf0',sunI:3.5,amb:1.3,fog:['#f0e6d6',800],night:0,wet:0,ground:'#e6ddcc',style:'salt',lanes:4,hills:1.5,bend:.55,build:['hut']},
 {id:'ghat',  name:'Bhor Ghat Pass',line:'Cliff on one side, fog on the other',captain:'Tenzing',plate:'BG',car:'varuna',pr:[63,75],
  sky:['#5d7488','#9fb2b8','#d9dcd2'],sun:[.3,3.3],sunC:'#ffe9cf',sunI:1.6,amb:1.25,fog:['#aebcba',300],night:.2,wet:.6,ground:'#45583a',style:'ghat',lanes:3,hills:34,bend:1.5,build:['cottage']},
 {id:'sky',   name:'Tower Mile',    line:'Glass, rain and expensive neighbours',captain:'Ira',plate:'TM',car:'makara',pr:[72,84],
  sky:['#060817','#1a1f45','#5a3a6b'],sun:[.5,1.0],sunC:'#9fb0ff',sunI:.6,amb:.75,fog:['#231f42',520],night:1,wet:1,rain:.6,ground:'#33363d',style:'sky',lanes:4,hills:4,bend:.8,build:['glass','glass2','flat']},
 {id:'flood', name:'Lower Causeway',line:'The old town in the middle of a storm',captain:'Nandini',plate:'LC',car:'shikra',pr:[81,93],
  sky:['#1d2a33','#3d5058','#76807a'],sun:[.35,2.6],sunC:'#b9cbd0',sunI:.9,amb:1.1,fog:['#4c5e62',300],night:.65,wet:1,rain:1,ground:'#4b4a3e',style:'flood',lanes:3,hills:5,bend:1.1,build:['old','deco','old2']},
 {id:'mile',  name:'The Monsoon Mile',line:'Every road at once, on the first night of rain',captain:'Raghav',plate:'MM',car:'kaveri',pr:[90,106],
  sky:['#0a0d1f','#33264f','#d1603d'],sun:[.06,.2],sunC:'#ff8a55',sunI:1.6,amb:.9,fog:['#5b3b4e',460],night:.9,wet:1,rain:.5,ground:'#3c3a3c',style:'mile',lanes:4,hills:9,bend:.95,build:['glass','deco2','old','flat']},
];

export const MODES={
 sprint:{name:'Sprint',goal:'Finish in the top three',how:'One run from start to finish.'},
 circuit:{name:'Circuit',goal:'Finish in the top three',how:'Laps of a closed loop.'},
 knockout:{name:'Knockout',goal:'Outlast the field',how:'Last place is dropped each time the clock runs out.'},
 clock:{name:'Beat the clock',goal:'Reach the end in time',how:'You are alone on the road. Every second counts.'},
 drift:{name:'Drift run',goal:'Score with long slides',how:'Brake and steer to slide. Longer slides score more.'},
 traffic:{name:'Traffic dash',goal:'Squeeze past traffic',how:'Pass close to other cars to score. A crash breaks your chain.'},
 getaway:{name:'Getaway',goal:'Lose the patrol',how:'Reach the finish before they box you in.'},
 check:{name:'Checkpoints',goal:'Keep the clock alive to the end',how:'Every arch adds seconds. Miss the time and it is over.'},
 cargo:{name:'Glass cargo',goal:'Deliver it in one piece',how:'You are carrying glass. Every knock breaks some of it.'},
 chase:{name:'Chase',goal:'Catch the runner',how:'One car has a head start. Reach it before the finish.'},
 duel:{name:'Duel',goal:'Finish first',how:'One strong rival, one run. Only a win counts.'},
 captain:{name:'Captain',goal:'Beat the captain',how:'One rival, one run. Only a win counts.'},
};
/* The career: 15 events in each district, 150 in all. The order mixes the modes, and each district ends on its captain. */
const ORDER=['sprint','sprint','circuit','clock','traffic','sprint','drift','knockout','circuit','getaway','sprint','clock','knockout','circuit','captain'];
const NAME_A=['Early','Late','Broken','Quiet','Copper','Paper','Second','Borrowed','Salt','Hungry','Blue','Crooked','Lucky','Hollow','Midnight','Loose','Silver','Dusty'],
 NAME_B=['Chai','Signal','Bridge','Lantern','Ferry','Market','Kite','Anchor','Ticket','Shortcut','Whistle','Temple','Tailor','Horn','Corner','Ladder','Umbrella','Parade'];
export const CAREER=DISTRICTS.flatMap((d,di)=>{
  const r=rng(9001+di*77),used=new Set();
  return ORDER.map((mode,i)=>{
    let name;do name=r.pick(NAME_A)+' '+r.pick(NAME_B);while(used.has(name));used.add(name);
    const t=i/(ORDER.length-1),pr=Math.round(lerp(d.pr[0],d.pr[1],t)),boss=mode==='captain';
    const loop=mode==='circuit'||mode==='knockout';
    const len=boss?3600+di*170:mode==='drift'?2300+di*60:loop?1500+di*55+r.range(0,250):2800+di*190+r.range(0,600);
    return {id:d.id+i,n:di*15+i,di,set:0,i,mode,boss,name:boss?d.captain+'’s run':name,pr,seed:1000*(di+1)+i*37+5,loop,bend:mode==='drift'?1.25:0,laps:mode==='circuit'?(i>9?3:2):mode==='knockout'?3:1,len,
      rivals:boss?1:mode==='knockout'?5:mode==='sprint'||mode==='circuit'?5:0,
      density:mode==='traffic'?1.7:mode==='drift'?0:mode==='circuit'||mode==='knockout'?.25:boss?.7:.75,
      prize:Math.round((900+Math.pow(pr,1.76)*12.6)*(boss?2.6:1)/50)*50};
  });
});
/* Every level: the career first, then the 500 extra ones. An id never changes, because saves use it. */
export const EXTRAS=makeExtras(DISTRICTS,CAREER);
export const EVENTS=[...CAREER,...EXTRAS];
/** The district as it looks in this event. */
export const placeOf=e=>withSky(DISTRICTS[e.di],SKIES[e.set-1]);
export const STARS_FOR_CAPTAIN=22;   // of the 42 in the 14 earlier events

export const PLAYER_START={coins:4000};

/* Story. Shown before and after a district, one line at a time. {p} is the player's name. */
const M='Meher',T='Tara',R='Raghav';
export const STORY={
 intro:[
  [M,'You’re late, {p}. The garage opened at seven. The shutters have been stuck since Tara left, so mind your head.'],
  [M,'Five years ago your sister built a car in this room. Kaveri. She drove it in the Monsoon Mile, the race they run on the first night of rain.'],
  [M,'She was leading. Then the lights on the causeway went out, and by morning Raghav had the win, the car and the city.'],
  [M,'Tara won’t talk about it. But the rain is ten weeks away, and I still have her toolbox.'],
  [M,'To enter the Mile you need nine plates, one from each district captain. We have one small hatchback. Start at the docks.'],
 ],
 before:{
  dock:[['Bosco','Meher’s kid? In the delivery car? I used to get my lunch from that car.'],['Bosco','Beat my night crew first. Then we’ll see who’s hungry.']],
  bazaar:[['Zoya','Lanes here are two metres wide and my cousins are parked on both sides.'],['Zoya','Your sister taught me that left by the spice shop. I’ll try not to hurt your feelings with it.']],
  marine:[['Rustom','Forty years I have walked this sea wall. It is one corner, my friend. One very long corner.'],['Rustom','People lose because they get bored and lift. Don’t get bored.']],
  tea:[['Ammu','Up here you don’t race the other car. You race the drop.'],['Ammu','Pick leaves for a season and your hands get quick. Show me yours.']],
  metro:[['Deep','I drive the first train at 5:10. That leaves me all night.'],['Deep','A hundred and sixty pillars. I’ve counted. Please don’t touch any.']],
  salt:[['Harpal','No walls, no corners, no excuses! Out here a car tells the truth.'],['Harpal','Bring more engine than you think is polite.']],
  ghat:[['Tenzing','Fog again. Good. Everyone is honest when they cannot see.'],['Tenzing','Tara came through here the week before the Mile. She asked who had been working on the causeway lights.']],
  sky:[['Ira','I manage buildings. Doors, lifts, lights. You’d be surprised who pays to have lights switched off.'],['Ira','Win, and I’ll tell you a name. Lose, and it’s just another wet Tuesday.']],
  flood:[['Nandini','The causeway floods from the left. It always has. Stay right of the white line.'],['Nandini','I was in second place that night, behind your sister. I’ve wanted a clean race on this road ever since.']],
  mile:[[T,'Hey, {p}. Meher told me. You got nine plates in a delivery car. I’m not even surprised.'],[T,'Kaveri pulls left under hard braking. Raghav never fixed it, because he never noticed.'],[R,'Sentimental, bringing the family. The lights will stay on this time. I’d like people to watch me win.']],
 },
 after:{
  dock:[['Bosco','Huh. Okay. Take the plate. And tell Meher I still want the Thursday lunch.'],[M,'One. Eight to go, and I’ve sent Zoya a message. She replied with a laughing face.']],
  bazaar:[['Zoya','You took the spice shop left! My own left!'],['Zoya','Take the plate. And eat something. You drive like you skipped dinner.']],
  marine:[['Rustom','Beautiful. You didn’t lift once. My knees hurt just watching.'],[M,'Rustom drove against your grandfather, you know. He’s crying a bit. Let him.']],
  tea:[['Ammu','Quick hands. The drop didn’t get you, and neither did I.'],['Ammu','Raghav bought the estate road last year. He put up a gate. We drive round it.']],
  metro:[['Deep','That was 4:52. I have a train to drive. Here, take the plate, I’m going to be late.'],[M,'Halfway, {p}. People at the tea stall have started asking who you are.']],
  salt:[['Harpal','Ha! The truth hurts! What have you put in that thing?'],['Harpal','If you get Kaveri back, bring her here once. She should hear herself with no walls.']],
  ghat:[['Tenzing','You were patient. It suits you.'],['Tenzing','The lights on the causeway are run from a tower office. Ask the building manager.']],
  sky:[['Ira','A deal is a deal. The order to cut the causeway lights came with a payment from R. Salvi.'],['Ira','I kept the paper. I should have shown somebody five years ago. I’m showing you.']],
  flood:[['Nandini','Clean. Finally, clean. Second place never felt so good.'],['Nandini','I’ve read Ira’s paper to every captain in the city. You have nine plates and nine witnesses.']],
  mile:[[R,'The lights were on. Everyone saw. ...Take the keys.'],[T,'She still pulls left. I can’t believe it. I’ll fix it on Sunday.'],[M,'The shutters are open, the rain’s coming in, and there’s a queue outside. Come home, both of you. Kaveri is yours, {p}.']],
 },
};

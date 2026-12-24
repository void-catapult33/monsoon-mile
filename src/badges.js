// Badges: small goals next to the career. Each one pays coins once.
import {CARS,DISTRICTS,CAREER,EXTRAS,UPGRADES,UP_MAX} from './data.js';

const captains=S=>DISTRICTS.filter((_,i)=>S.stars[CAREER[i*15+14].id]).length;
const owned=S=>Object.keys(S.own).length;
const bestDistrict=S=>Math.max(...DISTRICTS.map((_,i)=>CAREER.slice(i*15,i*15+15).reduce((n,e)=>n+(S.stars[e.id]||0),0)));
const bestTuned=S=>Math.max(...Object.values(S.own).map(o=>UPGRADES.reduce((n,u)=>n+(o.up?.[u.id]||0),0)));

const extras=S=>EXTRAS.filter(e=>S.stars[e.id]).length;
const duels=S=>EXTRAS.filter(e=>e.final&&S.stars[e.id]).length;
const bestExtra=S=>Math.max(...DISTRICTS.map((_,i)=>EXTRAS.slice(i*50,i*50+50).filter(e=>S.stars[e.id]).length));

/* have: how far you are, from the save. need: when it is won. */
export const BADGES=[
  {id:'first', name:'Dry start',      text:'Take three stars in any event',         need:1,   pay:1000,  have:S=>Object.values(S.stars).some(n=>n===3)?1:0},
  {id:'clean', name:'Not a scratch',  text:'Win a race without touching anything',  need:1,   pay:4000,  have:S=>S.stats.clean},
  {id:'chain', name:'Paper thin',     text:'Chain 10 close passes',                 need:10,  pay:3000,  have:S=>S.stats.chain},
  {id:'slide', name:'Sideways',       text:'Score 5,000 in slides in one race',     need:5000,pay:4000,  have:S=>S.stats.slide},
  {id:'ghost', name:'Own shadow',     text:'Beat your own ghost 10 times',          need:10,  pay:8000,  have:S=>S.stats.ghosts},
  {id:'far',   name:'No finish line', text:'Drive 15 km on the endless road',       need:15,  pay:8000,  have:S=>Math.floor(S.far/1000)},
  {id:'escape',name:'Gone',           text:'Shake off the patrol 5 times',          need:5,   pay:8000,  have:S=>S.stats.escapes},
  {id:'daily', name:'Regular',        text:'Earn a star in 7 daily races',          need:7,   pay:10000, have:S=>S.day.n},
  {id:'mate',  name:'Good company',   text:'Finish 3 races against a friend',       need:3,   pay:3000,  have:S=>S.stats.duels},
  {id:'cars5', name:'Second garage',  text:'Own 5 cars',                            need:5,   pay:10000, have:owned},
  {id:'cars',  name:'Full house',     text:'Own every car',                         need:CARS.length,pay:200000,have:owned},
  {id:'tuned', name:'Every last bolt',text:'Tune one car all the way',              need:UPGRADES.length*UP_MAX,pay:20000,have:bestTuned},
  {id:'cap1',  name:'Plate taken',    text:'Beat a captain',                        need:1,   pay:3000,  have:captains},
  {id:'cap5',  name:'Half the city',  text:'Beat 5 captains',                       need:5,   pay:30000, have:captains},
  {id:'cap10', name:'The Monsoon Mile',text:'Beat all 10 captains',                 need:10,  pay:150000,have:captains},
  {id:'all45', name:'Clean sweep',    text:'Take all 45 stars in one district',     need:45,  pay:25000, have:bestDistrict},
  {id:'duels', name:'Name your time',  text:'Win 5 duels in the extra levels',       need:5,   pay:15000, have:duels},
  {id:'ex50',  name:'All weathers',    text:'Win 50 extra levels',                   need:50,  pay:20000, have:extras},
  {id:'ex200', name:'Knows every lamp',text:'Win 200 extra levels',                  need:200, pay:80000, have:extras},
  {id:'exall', name:'Local legend',    text:'Win all 50 extra levels in one district',need:50, pay:60000, have:bestExtra},
  {id:'ex500', name:'Nothing left',    text:'Win all 500 extra levels',              need:500, pay:500000,have:extras},
  {id:'km100', name:'Hundred up',     text:'Drive 100 km',                          need:100, pay:5000,  have:S=>Math.floor(S.stats.km)},
  {id:'km1000',name:'Long way home',  text:'Drive 1,000 km',                        need:1000,pay:60000, have:S=>Math.floor(S.stats.km)},
];
/** Marks badges that have just been won, pays for them and returns them. */
export function award(S){
  const won=BADGES.filter(b=>!S.badges[b.id]&&b.have(S)>=b.need);
  for(const b of won){S.badges[b.id]=1;S.coins+=b.pay}
  return won;
}

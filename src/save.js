// Progress on this phone.
import {WINS_TO_OPEN,CAREER_TO_OPEN,PER_SET} from './extra.js';
import {CARS,CAREER,EXTRAS,EVENTS,STARS_FOR_CAPTAIN,PLAYER_START,tunedStats,carById} from './data.js';
const KEY='monsoon-mile-1';
const fresh=()=>({v:1,name:'',coins:PLAYER_START.coins,car:'chikoo',own:{chikoo:{up:{},look:{}}},stars:{},best:{},told:[],parts:{},far:0,set:{gfx:'auto',steer:'buttons',sens:1,help:.6,gas:true,vol:.8,mus:.5,cam:0,vib:true,ghost:true,fps:false},auto:null,badges:{},day:{date:0,stars:0,n:0,best:0},stats:{races:0,wins:0,km:0,clean:0,chain:0,slide:0,ghosts:0,escapes:0,duels:0}});
export const S=fresh();
export function load(){try{const o=JSON.parse(localStorage.getItem(KEY));if(o&&o.v===1){Object.assign(S,o);S.set={...fresh().set,...o.set};S.stats={...fresh().stats,...o.stats};S.day={...fresh().day,...o.day};S.badges={...o.badges};for(const k in S.own)if(!CARS.some(c=>c.id===k))delete S.own[k];if(!S.own.chikoo)S.own.chikoo={up:{},look:{}};if(!S.own[S.car])S.car='chikoo'}}catch(e){}}
export function store(){try{localStorage.setItem(KEY,JSON.stringify(S))}catch(e){}}
export function wipe(){for(const k in S)delete S[k];Object.assign(S,fresh());store()}
/** Swap in progress from another phone. Settings stay as they are on this one. */
export function replaceWith(o){const set=S.set,auto=S.auto;for(const k in S)delete S[k];Object.assign(S,fresh(),o,{set,auto});store()}
export const mine=(id=S.car)=>S.own[id]||{up:{},look:{}};
export const statsOf=(id=S.car)=>tunedStats(carById(id),mine(id).up);
export const lookOf=(id=S.car)=>({paint:carById(id).paint,decal:'none',rim:0,glow:'',...mine(id).look});
export const starsIn=di=>CAREER.filter(e=>e.di===di).reduce((a,e)=>a+(S.stars[e.id]||0),0);
export const beat=di=>!!S.stars[EVENTS[di*15+14].id];
export const openDistrict=di=>di===0||beat(di-1);
export const setOf=(di,k)=>k?EXTRAS.slice((di*5+k-1)*PER_SET,(di*5+k)*PER_SET):CAREER.slice(di*15,di*15+15);
export const winsIn=(di,k)=>setOf(di,k).filter(e=>S.stars[e.id]).length;
/** Extra levels open set by set: a few career wins, then most of the set before. */
export const openSet=(di,k)=>openDistrict(di)&&(!k||k===1&&(winsIn(di,0)>=CAREER_TO_OPEN||beat(di))||k>1&&openSet(di,k-1)&&winsIn(di,k-1)>=WINS_TO_OPEN);
export function openEvent(e){if(!openDistrict(e.di))return false;if(e.set)return openSet(e.di,e.set)&&(!e.final||!!S.stars[e.id]||winsIn(e.di,e.set)>=WINS_TO_OPEN);if(e.boss)return starsIn(e.di)-(S.stars[e.id]||0)>=STARS_FOR_CAPTAIN;return e.i===0||!!S.stars[EVENTS[e.n-1].id]||!!S.stars[e.id]||(e.i>1&&!!S.stars[EVENTS[e.n-2].id])}
export const totalStars=()=>Object.values(S.stars).reduce((a,b)=>a+b,0);
/** Coins for a result. Races you have already won pay a little less. */
export function payout(ev,R,stars,had){const pos=['sprint','circuit','knockout','captain','duel'].includes(ev.mode)?R.place:4-stars,share=[1,.7,.5,.28,.22,.18][Math.max(0,Math.min(5,pos-1))]*(stars?1:.6),base=ev.prize*share*(had===3?.6:1),style=Math.min(ev.prize*.35,R.near.n*ev.prize*.008+R.driftPts.bank*ev.prize*.00003);return{base:Math.round(base/10)*10,style:Math.round(style/10)*10,first:stars>had?Math.round(ev.prize*.25*(stars-had)/10)*10:0}}

// Progress on this phone.
import {CARS,EVENTS,STARS_FOR_CAPTAIN,PLAYER_START,tunedStats,carById} from './data.js';
const KEY='monsoon-mile-1';
const fresh=()=>({v:1,name:'',coins:PLAYER_START.coins,car:'chikoo',own:{chikoo:{up:{},look:{}}},stars:{},best:{},told:[],parts:{},far:0,set:{gfx:'auto',steer:'buttons',sens:1,help:.6,gas:true,vol:.8,mus:.5,cam:0,vib:true},auto:null,stats:{races:0,wins:0,km:0}});
export const S=fresh();
export function load(){try{const o=JSON.parse(localStorage.getItem(KEY));if(o&&o.v===1){Object.assign(S,o);S.set={...fresh().set,...o.set};S.stats={...fresh().stats,...o.stats};for(const k in S.own)if(!CARS.some(c=>c.id===k))delete S.own[k];if(!S.own.chikoo)S.own.chikoo={up:{},look:{}};if(!S.own[S.car])S.car='chikoo'}}catch(e){}}
export function store(){try{localStorage.setItem(KEY,JSON.stringify(S))}catch(e){}}
export function wipe(){for(const k in S)delete S[k];Object.assign(S,fresh());store()}
export const mine=(id=S.car)=>S.own[id]||{up:{},look:{}};
export const statsOf=(id=S.car)=>tunedStats(carById(id),mine(id).up);
export const lookOf=(id=S.car)=>({paint:carById(id).paint,decal:'none',rim:0,glow:'',...mine(id).look});
export const starsIn=di=>EVENTS.filter(e=>e.di===di).reduce((a,e)=>a+(S.stars[e.id]||0),0);
export const beat=di=>!!S.stars[EVENTS[di*15+14].id];
export const openDistrict=di=>di===0||beat(di-1);
export function openEvent(e){if(!openDistrict(e.di))return false;if(e.boss)return starsIn(e.di)-(S.stars[e.id]||0)>=STARS_FOR_CAPTAIN;return e.i===0||!!S.stars[EVENTS[e.n-1].id]||!!S.stars[e.id]||(e.i>1&&!!S.stars[EVENTS[e.n-2].id])}
export const totalStars=()=>Object.values(S.stars).reduce((a,b)=>a+b,0);
/** Coins for a result. Races you have already won pay a little less. */
export function payout(ev,R,stars,had){const pos=['sprint','circuit','knockout','captain'].includes(ev.mode)?R.place:4-stars,share=[1,.7,.5,.28,.22,.18][Math.max(0,Math.min(5,pos-1))]*(stars?1:.6),base=ev.prize*share*(had===3?.6:1),style=Math.min(ev.prize*.35,R.near.n*ev.prize*.008+R.driftPts.bank*ev.prize*.00003);return{base:Math.round(base/10)*10,style:Math.round(style/10)*10,first:stars>had?Math.round(ev.prize*.25*(stars-had)/10)*10:0}}

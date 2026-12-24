// Progress as a line of text, for moving to another phone or into the app.
import {CARS,EVENTS,DISTRICTS,UPGRADES,UP_MAX,DECALS,GLOWS,RIMS} from './data.js';
import {cleanLook} from './net.js';
import {BADGES} from './badges.js';

const MARK='MILE2',num=(v,a,b,d=0)=>typeof v==='number'&&isFinite(v)?Math.min(b,Math.max(a,v)):d;
const sum=s=>{let h=2166136261;for(let i=0;i<s.length;i++)h=Math.imul(h^s.charCodeAt(i),16777619);return(h>>>0).toString(36)};
const lists={decals:DECALS.map(d=>d.id),glows:GLOWS.map(g=>g.id)};
const pack=b=>{let s='';for(const x of b)s+=String.fromCharCode(x);return btoa(s)},unpack=t=>Uint8Array.from(atob(t),c=>c.charCodeAt(0));
const through=async(bytes,stream)=>new Uint8Array(await new Response(new Blob([bytes]).stream().pipeThrough(stream)).arrayBuffer());

/** Keeps only what the game knows, within sensible limits. A pasted code can hold anything. */
export function cleanSave(o){
  if(!o||typeof o!=='object')return null;
  const own={};for(const c of CARS){const m=o.own?.[c.id];if(!m)continue;
    own[c.id]={up:Object.fromEntries(UPGRADES.map(u=>[u.id,num(m.up?.[u.id],0,UP_MAX)|0]).filter(x=>x[1])),look:{}};
    const l=cleanLook(m.look,lists);if(l.paint)own[c.id].look.paint=l.paint;if(l.decal!=='none')own[c.id].look.decal=l.decal;if(l.rim)own[c.id].look.rim=l.rim;if(l.glow)own[c.id].look.glow=l.glow}
  own.chikoo=own.chikoo||{up:{},look:{}};
  const stars={},best={};for(const e of EVENTS){const n=num(o.stars?.[e.id],0,3)|0,t=num(o.best?.[e.id],1,3600);if(n)stars[e.id]=n;if(t)best[e.id]=t}
  const told=['intro',...DISTRICTS.flatMap(d=>['before:'+d.id,'after:'+d.id])].filter(k=>Array.isArray(o.told)&&o.told.includes(k));
  const partIds=[...DECALS.map(d=>'decal'+d.id),...RIMS.map(r=>'rim'+r.id),...GLOWS.map(g=>'glow'+g.id)],parts={};for(const k of partIds)if(o.parts?.[k])parts[k]=1;
  const badges={};for(const b of BADGES)if(o.badges?.[b.id])badges[b.id]=1;
  const stats={};for(const k of['races','wins','km','clean','chain','slide','ghosts','escapes','duels'])stats[k]=num(o.stats?.[k],0,1e7);
  return{v:1,name:String(o.name??'').replace(/[\u0000-\u001f]/g,'').slice(0,12),coins:Math.round(num(o.coins,0,1e10)),car:own[o.car]?o.car:'chikoo',own,stars,best,told,parts,far:num(o.far,0,1e7),badges,stats,
    day:{date:num(o.day?.date,0,99999999)|0,stars:num(o.day?.stars,0,3)|0,n:num(o.day?.n,0,1e5)|0,best:num(o.day?.best,0,1e8)}};
}
export async function makeCode(S){
  const text=JSON.stringify(cleanSave(S)),bytes=new TextEncoder().encode(text);let kind='P',body=bytes;
  try{body=await through(bytes,new CompressionStream('deflate-raw'));kind='Z'}catch(e){/* older phone: a longer code */}
  const b=pack(body);return `${MARK}.${kind}.${b}.${sum(b)}`;
}
/** Returns the progress in a code, or throws with a message for the player. */
export async function readCode(code){
  const [mark,kind,b,check]=String(code).replace(/\s+/g,'').split('.');
  if(mark!==MARK||!b)throw new Error('That is not a Monsoon Mile code.');
  if(sum(b)!==check)throw new Error('Part of the code is missing. Copy all of it and try again.');
  let bytes=unpack(b);if(kind==='Z')bytes=await through(bytes,new DecompressionStream('deflate-raw'));
  return cleanSave(JSON.parse(new TextDecoder().decode(bytes)));
}

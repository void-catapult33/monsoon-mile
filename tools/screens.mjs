// Takes the README pictures: node tools/screens.mjs (needs a build first)
import {open,save} from './lib.mjs';import {EVENTS,DISTRICTS} from '../src/data.js';
const stars=Object.fromEntries(EVENTS.slice(0,140).map((e,i)=>[e.id,1+i%3])),told=['intro',...DISTRICTS.flatMap(d=>['before:'+d.id,'after:'+d.id])];
const g=await open({w:1280,h:580,save:save('ultra',{told,stars,coins:248500,car:'varuna',badges:{first:1,cap1:1,cars5:1,chain:1},stats:{races:88,wins:31,km:412,chain:14,slide:2310,ghosts:4,escapes:3,duels:2},far:9200,day:{date:0,stars:0,n:4,best:0},own:Object.fromEntries([['chikoo',{}],['cheetal',{}],['mirchi',{decal:'garland'}],['varuna',{decal:'wave',glow:'#19e0c2'}]].map(([k,look])=>[k,{up:{engine:3,gear:2},look}]))})});
const M=f=>g.p.evaluate(f),want=process.argv.slice(2),on=n=>!want.length||want.includes(n);
const race=async(name,act,arg,sec)=>{if(!on(name))return;await g.act(act,...(arg?[arg]:[]));await g.loaded();await g.p.evaluate(s=>{const M=MONSOON,k=M.stage.render;M.setPaused(false);M.stage.render=()=>{};M.input.read=p=>M.autopilot(M.race.T,M.race.mine[p],1);for(let i=0;i<s*30;i++)M.advance(1/30);M.stage.render=k},sec);await g.p.waitForTimeout(900);await g.shot(name,12);await g.act('quit')};
const page=async(name,f)=>{if(!on(name))return;await M(f);await g.shot(name,14)};
await page('home',()=>MONSOON.home());await page('garage',()=>{MONSOON.S.car='mirchi';MONSOON.act.garage()});await page('store',()=>{MONSOON.act.shop();MONSOON.act.shopgo(5)});await page('career',()=>{MONSOON.S.car='varuna';MONSOON.act.career()});await page('events',()=>MONSOON.act.district(6));await page('badges',()=>MONSOON.act.badges());
await race('docks','run','5',14);await race('bazaar','run','20',16);await race('tea','run','45',16);await race('metro','run','65',12);await race('ghat','run','95',14);await race('flood','run','120',16.5);await race('split','dgo','',12);
console.log('errors',g.errs.length);await g.b.close();

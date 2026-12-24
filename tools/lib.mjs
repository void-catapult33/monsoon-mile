// Opens the built game in a headless browser. Needs Playwright: npm i --no-save playwright
// Set PLAYWRIGHT_FROM to a folder that already has it. Pictures go to $SHOTS, or shots/ here.
import {createRequire} from 'module';import {pathToFileURL,fileURLToPath} from 'url';import path from 'path';import fs from 'fs';
const root=path.join(path.dirname(fileURLToPath(import.meta.url)),'..'),shots=process.env.SHOTS||path.join(root,'shots');fs.mkdirSync(shots,{recursive:true});
const {chromium}=createRequire(process.env.PLAYWRIGHT_FROM||import.meta.url)('playwright');
export async function open(o={}){const b=await chromium.launch({args:['--allow-file-access-from-files','--use-angle=swiftshader','--enable-unsafe-swiftshader','--ignore-gpu-blocklist','--autoplay-policy=no-user-gesture-required']});const c=await b.newContext({viewport:{width:o.w||860,height:o.h||390},hasTouch:true});const p=await c.newPage();const errs=[];p.on('pageerror',e=>{errs.push(e.message);console.log('ERR',e.stack.slice(0,500))});p.on('console',m=>{const t=m.text();if(!/GL Driver|AudioContext/.test(t))console.log('LOG',t.slice(0,300))});
 if(o.init)await p.addInitScript(o.init);await p.addInitScript(s=>{window.__hold=true;if(s&&!localStorage.getItem('monsoon-mile-1'))localStorage.setItem('monsoon-mile-1',JSON.stringify(s))},o.save||null);await p.goto(pathToFileURL(path.join(root,'www/index.html')).href);await p.waitForFunction('window.MONSOON&&MONSOON.ready',null,{timeout:30000});
 const act=(...a)=>p.evaluate(a=>MONSOON.act[a[0]](...a.slice(1)),a);const loaded=()=>p.waitForFunction('MONSOON.race&&MONSOON.screen()==="race"',null,{timeout:35000});
 const shot=async(n,k=2)=>{await p.evaluate(k=>{for(let i=0;i<k;i++)MONSOON.advance(1/30)},k);await p.screenshot({path:`${shots}/u-${n}.png`,timeout:60000})};
 return {b,c,p,errs,act,loaded,shot}}
export const save=(gfx,x={})=>({v:1,name:'Asha',coins:52000,car:'mirchi',own:{chikoo:{up:{engine:2},look:{}},mirchi:{up:{engine:3,gear:2,tyre:1},look:{decal:'garland'}}},stars:{},best:{},told:[],parts:{decalgarland:1},far:0,set:{gfx},auto:null,...x});

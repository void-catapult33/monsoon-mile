// Fast checks that need no browser: npm test
import test from 'node:test';import {createHash} from 'node:crypto';import assert from 'node:assert/strict';
const store=new Map();globalThis.localStorage={getItem:k=>store.get(k)??null,setItem:(k,v)=>store.set(k,v),removeItem:k=>store.delete(k)};
const {EVENTS,CAREER,EXTRAS,placeOf,DISTRICTS,CARS,carById,tunedStats}=await import('../src/data.js'),{makeTrack}=await import('../src/track.js'),{Race,prepare,rivalsFor,autopilot,starsFor}=await import('../src/sim.js');
const {Recorder,Replay,findGhost,keepGhost}=await import('../src/ghost.js'),{dailyRace,dailyCoins}=await import('../src/daily.js'),{BADGES,award}=await import('../src/badges.js'),{makeCode,readCode,cleanSave}=await import('../src/backup.js');
const S0=()=>({v:1,name:'Asha',coins:52000,car:'mirchi',own:{chikoo:{up:{},look:{}},mirchi:{up:{engine:3},look:{decal:'garland',paint:'#19a974'}}},stars:{dock0:3,dock1:2},best:{dock0:61.5},told:['intro'],parts:{decalgarland:1},far:1200,badges:{},day:{date:0,stars:0,n:0,best:0},stats:{races:4,wins:1,km:12,clean:0,chain:0,slide:0,ghosts:0,escapes:0,duels:0}});

function run(D,ev,stats,def,each=()=>{}){
  const T=makeTrack({seed:ev.seed,loop:ev.loop,len:ev.len,D,bend:ev.bend||0});ev=prepare(T,ev);
  const R=new Race({T,ev,D,players:[{name:'You',def,stats,look:{},L:def.dim[0],W:def.dim[1]}],rivals:rivalsFor(ev,D,CARS)});
  for(let i=0;i<60*400&&!R.over;i++){R.step(1/60,[autopilot(T,R.me,1)]);each(R)}return R}

const {S,replaceWith,openEvent,openSet,setOf,winsIn}=await import('../src/save.js');

test('150 career events and 500 extra levels, each with its own id, road and name',()=>{
  assert.equal(CAREER.length,150);assert.equal(EXTRAS.length,500);assert.equal(EVENTS.length,650);
  assert.ok(EVENTS.every((e,i)=>e.n===i));assert.equal(new Set(EVENTS.map(e=>e.id)).size,650);assert.equal(new Set(EVENTS.map(e=>e.seed)).size,650);
  DISTRICTS.forEach((_,di)=>{const l=EVENTS.filter(e=>e.di===di&&!e.boss&&!e.final);assert.equal(new Set(l.map(e=>e.name)).size,l.length)})});
test('the career is the one that saves were made with',()=>{
  // If this fails, players would find old stars and ghosts on different roads. Do not change the career list.
  const sum=createHash('sha1').update(JSON.stringify(CAREER.map(e=>({...e,set:undefined})))).digest('hex');assert.equal(sum,'d15f1dd5354e31c18ad91f57902e2f1a5da77b49')});
test('extra sets open one after another and never touch the career',()=>{
  replaceWith({...S0(),stars:{dock0:1,dock1:1}});assert.ok(!openSet(0,1));S.stars.dock2=1;assert.ok(openSet(0,1)&&!openSet(0,2)&&!openSet(1,1));
  const set=setOf(0,1);assert.equal(set.length,10);assert.ok(set.every(e=>e.di===0&&e.set===1));assert.ok(openEvent(set[8])&&!openEvent(set[9]));
  for(const e of set.slice(0,6))S.stars[e.id]=2;assert.equal(winsIn(0,1),6);assert.ok(openEvent(set[9])&&openSet(0,2)&&!openSet(0,3));
  assert.ok(!openEvent(CAREER[14]),'extra stars must not open the captain')});
test('every kind of level comes to an end and can be won',()=>{
  for(const mode of new Set(EXTRAS.map(e=>e.mode))){const ends=[];for(const e of EXTRAS.filter(e=>e.mode===mode).slice(0,8)){const D=placeOf(e);assert.ok(D.look);const R=run(D,e,tunedStats(CARS[CARS.length-1],{engine:6,gear:6,tyre:6,nitro:6}),CARS[3]);assert.ok(R.over,e.id);ends.push(starsFor(R))}
    if(!['cargo','getaway','drift'].includes(mode))assert.ok(ends.some(n=>n>0),mode+' was never won')}});

test('a ghost follows the run it was made from',()=>{
  const ev=EVENTS[0],rec=new Recorder(),path=[];const R=run(DISTRICTS[0],ev,tunedStats(CARS[0]),CARS[0],R=>{if(R.t>=0&&!R.me.done){rec.step(R.t,R.me);path.push([R.t,R.me.x,R.me.z,R.me.prog])}});
  assert.equal(R.why,'done');keepGhost(ev,rec,{t:R.me.time,car:'chikoo'});
  const g=findGhost(ev),o={};assert.ok(g instanceof Replay);let gap=0;const off=[];
  for(const [t,x,z,prog] of path.slice(10,-15)){g.at(t,o);off.push(Math.hypot(o.x-x,o.z-z));gap=Math.max(gap,Math.abs(g.gap(t,prog)))}
  // a crash stops a car between two samples, so allow more there than on open road
  off.sort((a,b)=>a-b);assert.ok(off[Math.floor(off.length*.95)]<.4,`off by ${off[Math.floor(off.length*.95)].toFixed(2)} m`);assert.ok(off.at(-1)<4);assert.ok(gap<.1,`gap off by ${gap.toFixed(3)} s`);
  assert.equal(findGhost({...ev,seed:ev.seed+1}),null,'a changed road must not show an old ghost');
  assert.ok(store.get('monsoon-mile-ghosts').length<9000);
});

test('the daily race is the same for everyone and can be finished on any day',()=>{
  assert.deepEqual(dailyRace(20270101),dailyRace(20270101));const modes=new Set();
  for(let d=1;d<=14;d++){const x=dailyRace(20270100+d);modes.add(x.ev.mode);const R=run(x.D,x.ev,x.stats,x.car);assert.ok(R.over,`${20270100+d} ${x.ev.mode} never ended`);assert.ok(starsFor(R)>=0)}
  assert.ok(modes.size>=6);assert.ok(dailyCoins(e=>e.n===0)>0);
});

test('badges pay once',()=>{const S=S0(),a=award(S).map(b=>b.id);assert.deepEqual(a,['first']);assert.equal(S.coins,53000);assert.equal(award(S).length,0);assert.equal(new Set(BADGES.map(b=>b.id)).size,BADGES.length)});

test('a progress code comes back the same',async()=>{const S=S0(),code=await makeCode(S),o=await readCode(code.slice(0,40)+'\n '+code.slice(40));assert.deepEqual(o,cleanSave(S));assert.equal(o.coins,52000);assert.equal(o.own.mirchi.look.decal,'garland')});
test('broken codes are refused',async()=>{const code=await makeCode(S0());await assert.rejects(readCode('hello'),/not a Monsoon/);await assert.rejects(readCode(code.slice(0,-9)),/missing/);await assert.rejects(readCode(code.slice(0,20)+'x'+code.slice(21)),/missing/)});
test('a made-up save cannot bring in anything unexpected',()=>{
  const o=cleanSave({coins:'lots',car:'tank',own:{tank:{},mirchi:{up:{engine:99,rocket:5},look:{paint:'red"><img>',decal:'zzz'}}},stars:{dock0:9,x:3},badges:{nope:1},told:['<b>'],name:'a very long name indeed'});
  assert.equal(o.coins,0);assert.equal(o.car,'chikoo');assert.deepEqual(Object.keys(o.own).sort(),['chikoo','mirchi']);assert.deepEqual(o.own.mirchi,{up:{engine:6},look:{}});assert.deepEqual(o.stars,{dock0:3});assert.deepEqual(o.badges,{});assert.deepEqual(o.told,[]);assert.equal(o.name.length,12);assert.ok(carById(o.car))});

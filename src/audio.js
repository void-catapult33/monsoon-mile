// Every sound is made here from oscillators and noise. The tunes are written for this game.
import {clamp,lerp,rng} from './util.js';
export class Sound{
  constructor(){this.on=false;this.vol=.8;this.mus=.5;this.cars=[]}
  start(){if(this.x){this.x.state==='suspended'&&this.x.resume();return}const A=window.AudioContext||window.webkitAudioContext;if(!A)return;try{this.x=new A({latencyHint:'interactive'})}catch(e){return}
    const x=this.x;this.comp=x.createDynamicsCompressor();this.comp.threshold.value=-16;this.comp.ratio.value=5;this.comp.connect(x.destination);this.fx=x.createGain();this.fx.connect(this.comp);this.mg=x.createGain();this.mg.connect(this.comp);this.volumes(this.vol,this.mus);
    const n=x.sampleRate*2,b=x.createBuffer(1,n,x.sampleRate),d=b.getChannelData(0);let l=0;for(let i=0;i<n;i++){const w=Math.random()*2-1;l=l*.6+w*.4;d[i]=l*1.5}this.nb=b;this.on=true;
    const loop=(type,f,q)=>{const s=x.createBufferSource();s.buffer=b;s.loop=true;const k=x.createBiquadFilter();k.type=type;k.frequency.value=f;k.Q.value=q;const g=x.createGain();g.gain.value=0;s.connect(k).connect(g).connect(this.fx);s.start(0,Math.random());return{k,g}};
    this.wind=loop('bandpass',700,.6);this.tyre=loop('bandpass',1500,5);this.rain=loop('highpass',2600,.4);this.road=loop('lowpass',240,.5);
    this.eng=[0,1].map(()=>{const g=x.createGain();g.gain.value=0;const f=x.createBiquadFilter();f.type='lowpass';f.frequency.value=700;f.Q.value=2;const sh=x.createWaveShaper(),c=new Float32Array(257);for(let i=0;i<257;i++){const v=i/128-1;c[i]=Math.tanh(v*2.4)}sh.curve=c;const o=[['sawtooth',1,.42],['sawtooth',.502,.40],['square',.25,.26],['triangle',1.5,.18]].map(([t,m,a])=>{const o=x.createOscillator();o.type=t;const ga=x.createGain();ga.gain.value=a;o.connect(ga).connect(sh);o.start();return[o,m]});sh.connect(f).connect(g).connect(this.fx);return{g,f,o,gear:1,rpm:.2}});
    this.jet=loop('bandpass',900,.8);this.siren=null;this.play(this.tune||'menu')}
  volumes(v,m){this.vol=v;this.mus=m;if(this.x){this.fx.gain.value=v;this.mg.gain.value=m*.55}}
  /** c: the player's car, or null for silence */
  engine(i,c,dt,base=1){if(!this.on)return;const e=this.eng[i],t=this.x.currentTime;if(!c){e.g.gain.setTargetAtTime(0,t,.08);return}
    const top=c.stats.top,k=clamp(Math.abs(c.v)/top,0,1.2),lim=[0,.16,.30,.46,.64,.84,1.3];let g=1;while(g<6&&k>lim[g])g++;if(g!==e.gear){if(g>e.gear&&c.v>8)e.dip=.12;e.gear=g}
    const lo=lim[g-1]*.55,r=clamp((k-lo)/(lim[g]-lo),.12,1);e.rpm+=(r-e.rpm)*(1-Math.exp(-(e.dip>0?20:9)*dt));if(e.dip>0)e.dip-=dt;
    const f=(46+e.rpm*150)*base*(c.boost?1.06:1);for(const [o,m] of e.o)o.frequency.setTargetAtTime(f*m,t,.02);e.f.frequency.setTargetAtTime(380+e.rpm*1900+(c.boost?1200:0),t,.04);e.g.gain.setTargetAtTime((.10+.12*e.rpm)*(e.dip>0?.45:1)*(this.eng.length>1&&i?.7:1),t,.03);
    if(i===0){this.wind.g.gain.setTargetAtTime(clamp(c.v/90,0,1)**2*.32,t,.1);this.wind.k.frequency.setTargetAtTime(400+c.v*14,t,.1);this.road.g.gain.setTargetAtTime(clamp(c.v/60,0,1)*.32,t,.1);const sl=(c.drift?clamp(Math.abs(c.slip)*2,0,1):0)+(c.brake&&c.v>12?.35:0);this.tyre.g.gain.setTargetAtTime(sl*.30,t,.04);this.tyre.k.frequency.setTargetAtTime(1100+c.v*9+Math.sin(t*31)*90,t,.03);this.jet.g.gain.setTargetAtTime(c.boost?.5:0,t,c.boost?.03:.12)}}
  weather(r){if(this.on)this.rain.g.gain.setTargetAtTime(r*.13,this.x.currentTime,.4)}
  quiet(){if(!this.on)return;const t=this.x.currentTime;for(const k of[this.wind,this.tyre,this.rain,this.road,this.jet])k.g.gain.setTargetAtTime(0,t,.08);this.engine(0,null);this.engine(1,null);this.cop(0)}
  cop(near){if(!this.on)return;const t=this.x.currentTime;if(near>0&&!this.siren){const o=this.x.createOscillator(),g=this.x.createGain(),f=this.x.createBiquadFilter();o.type='square';f.type='bandpass';f.frequency.value=1100;f.Q.value=1;g.gain.value=0;const l=this.x.createOscillator(),lg=this.x.createGain();l.frequency.value=.9;lg.gain.value=230;l.connect(lg).connect(o.frequency);o.frequency.value=820;o.connect(f).connect(g).connect(this.fx);o.start();l.start();this.siren={o,g,l}}if(this.siren)this.siren.g.gain.setTargetAtTime(near*.10,t,.1)}
  hit(freq,len,vol,type='lowpass',q=1,at=0){const x=this.x,t=x.currentTime+at,s=x.createBufferSource();s.buffer=this.nb;const f=x.createBiquadFilter();f.type=type;f.frequency.setValueAtTime(freq,t);f.frequency.exponentialRampToValueAtTime(Math.max(40,freq*.3),t+len);f.Q.value=q;const g=x.createGain();g.gain.setValueAtTime(vol,t);g.gain.exponentialRampToValueAtTime(.001,t+len);s.connect(f).connect(g).connect(this.fx);s.start(t,Math.random(),len+.05)}
  tone(f,len,vol,type='triangle',at=0,to=null,bus=null){const x=this.x,t=x.currentTime+at,o=x.createOscillator(),g=x.createGain();o.type=type;o.frequency.setValueAtTime(f,t);if(to)o.frequency.exponentialRampToValueAtTime(to,t+len);g.gain.setValueAtTime(.0001,t);g.gain.linearRampToValueAtTime(vol,t+.008);g.gain.exponentialRampToValueAtTime(.001,t+len);o.connect(g).connect(bus||this.fx);o.start(t);o.stop(t+len+.05)}
  fxs(k,v=1){if(!this.on)return;switch(k){
    case'tap':this.tone(520,.07,.16,'square',0,700);break;case'back':this.tone(420,.08,.14,'square',0,300);break;case'no':this.tone(180,.18,.2,'square',0,130);break;
    case'buy':[523,659,784,1047].forEach((f,i)=>this.tone(f,.22,.2,'triangle',i*.07));break;case'up':this.hit(2400,.12,.3,'bandpass',4);this.tone(330,.18,.2,'square',.08,660);break;
    case'count':this.tone(440,.18,.3,'square');break;case'go':this.tone(880,.5,.32,'square');break;
    case'wall':this.hit(900,.3,clamp(v/14,.25,.9));this.tone(110,.2,.3,'sawtooth',0,60);break;case'rub':this.hit(1800,.16,.35,'bandpass',2);break;case'hit':this.hit(700,.25,.6);break;case'crash':this.hit(1500,.7,1);this.hit(380,.5,.9);this.tone(90,.4,.5,'sawtooth',0,40);for(let i=0;i<5;i++)this.tone(1800+Math.random()*2600,.12,.07,'triangle',.05+i*.05);break;
    case'near':this.hit(1500,.28,.3,'bandpass',1.2);this.tone(740+v*50,.10,.13,'triangle');break;case'boost':this.hit(500,.5,.6,'bandpass',.8);break;case'bank':this.tone(660,.1,.18,'triangle');this.tone(990,.18,.18,'triangle',.08);break;
    case'win':[392,523,659,784,1047].forEach((f,i)=>this.tone(f,.42,.22,'triangle',i*.11));break;case'lose':[392,349,311,262].forEach((f,i)=>this.tone(f,.4,.2,'triangle',i*.16));break;case'cut':this.tone(240,.5,.28,'sawtooth',0,90);break;
    case'thunder':this.hit(260,2.6,.9);this.hit(120,3,.8);break;case'horn':this.tone(392,.35,.14,'square');this.tone(494,.35,.14,'square');break}}
  /* Music: a small step sequencer. Each tune is a scale, a bass line and a drum pattern. */
  play(name){this.tune=name;if(!this.on)return;if(this.tm&&this.now===name)return;this.now=name;clearInterval(this.tm);this.step=0;this.next=this.x.currentTime+.08;const S=TUNES[name]||TUNES.menu,r=rng(name.length*91+name.charCodeAt(1)*7);
    // phrases are drawn once per tune, then answered and repeated
    const ph=()=>{let n=r.int(4,8);return Array.from({length:16},(_,i)=>r()<(i%4===0?.75:i%2===0?.42:.16)?(n=clamp(n+r.int(-2,2),1,11)):-1)};const A=ph(),B=ph(),C=A.map((v,i)=>i<8?v:B[i]),D=B.map((v,i)=>v<0?-1:clamp(v+2,0,12));this.phr=[A,C,A,B,D,C,D,B];this.S=S;
    this.tm=setInterval(()=>{if(this.x.state!=='running')return;if(this.next<this.x.currentTime-.5)this.next=this.x.currentTime+.05;while(this.next<this.x.currentTime+.18){this.tick(this.next-this.x.currentTime);this.next+=60/S.bpm/4*(1+(this.step%2?-S.swing:S.swing));this.step++}},45)}
  tick(at){at=Math.max(0,at);const S=this.S,i=this.step%16,bar=Math.floor(this.step/16),sec=Math.floor(bar/8)%4,m=this.mg,note=n=>S.root*Math.pow(2,(S.scale[((n%S.scale.length)+S.scale.length)%S.scale.length]+12*Math.floor(n/S.scale.length))/12),x=this.x,t=x.currentTime+at,drums=!(sec===0&&bar%8<2);
    const K=S.kick[i],Sn=S.snare[i],H=S.hat[i];if(drums&&K==='x')this.tone(130,.22,.62,'sine',at,42,m);if(drums&&K==='o')this.tone(210,.16,.3,'sine',at,120,m);
    const nz=(f,l,v,ty,q)=>{const s=x.createBufferSource();s.buffer=this.nb;const k=x.createBiquadFilter();k.type=ty;k.frequency.value=f;k.Q.value=q;const g=x.createGain();g.gain.setValueAtTime(v,t);g.gain.exponentialRampToValueAtTime(.001,t+l);s.connect(k).connect(g).connect(m);s.start(t,Math.random(),l+.02)};
    if(drums&&Sn==='x'){nz(1900,.16,.42,'bandpass',.7);this.tone(240,.1,.2,'triangle',at,150,m)}if(H==='x')nz(7500,.04,.13,'highpass',.7);if(H==='o')nz(6000,.14,.12,'highpass',.7);
    const ch=S.prog[bar%S.prog.length];if(S.bass[i]!=='.'){const f=note(ch)/2*(S.bass[i]==='8'?2:1),o=x.createOscillator(),k=x.createBiquadFilter(),g=x.createGain();o.type='sawtooth';o.frequency.value=f;k.type='lowpass';k.frequency.setValueAtTime(900,t);k.frequency.exponentialRampToValueAtTime(160,t+.2);k.Q.value=6;g.gain.setValueAtTime(.34,t);g.gain.exponentialRampToValueAtTime(.001,t+.24);o.connect(k).connect(g).connect(m);o.start(t);o.stop(t+.27)}
    if(i%8===0&&sec!==1)for(const d of[0,2,4])this.tone(note(ch+d),.9,.055,'sawtooth',at,null,m);
    if(sec>0){const n=this.phr[bar%8][i];if(n>=0){const f=note(n)*2;this.tone(f,.28,.12,S.lead,at,null,m);this.tone(f*1.004,.28,.07,'sawtooth',at,null,m);this.tone(f,.2,.035,S.lead,at+60/S.bpm*.75,null,m)}}}
}
const PH=[0,1,4,5,7,8,10],MI=[0,2,3,5,7,8,10],DO=[0,2,3,5,7,9,10],BH=[0,1,3,5,7,8,10],PE=[0,3,5,7,10];
const TUNES={
 menu:{bpm:92,swing:.12,root:146.8,scale:DO,prog:[0,0,3,4],kick:'x..o..o.x..o.o..',snare:'....x.......x..x',hat:'x.x.x.x.x.x.x.xo',bass:'x..x..x.x..x..8.',lead:'triangle'},
 street:{bpm:128,swing:.06,root:146.8,scale:PH,prog:[0,0,1,0,0,0,5,1],kick:'x..ox.o.x..ox.oo',snare:'....x.......x...',hat:'x.xxx.xxx.xxx.xo',bass:'x.x8x.x8x.x8x.8x',lead:'square'},
 night:{bpm:136,swing:0,root:130.8,scale:MI,prog:[0,5,3,4],kick:'x...x...x...x..o',snare:'....x..x....x...',hat:'..o...o...o...o.',bass:'.x8x.x8x.x8x.x8x',lead:'sawtooth'},
 hills:{bpm:118,swing:.14,root:164.8,scale:DO,prog:[0,3,0,4,0,3,6,4],kick:'x..o.ox.x..o.ox.',snare:'....x..x..x.x...',hat:'x.xox.xox.xox.xo',bass:'x..xx..xx..xx.8.',lead:'triangle'},
 storm:{bpm:144,swing:0,root:123.5,scale:BH,prog:[0,0,1,1,5,5,1,0],kick:'x.x...x.x.x..o.o',snare:'....x.......x.xx',hat:'xxxxxxxxxxxxxxxx',bass:'xx8xxx8xxx8xx8x8',lead:'square'},
};
export const TUNE_OF={dock:'street',bazaar:'street',marine:'hills',tea:'hills',metro:'night',salt:'hills',ghat:'storm',sky:'night',flood:'storm',mile:'storm'};

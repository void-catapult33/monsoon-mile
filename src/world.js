// Builds a district round a road: ground, houses, trees, lamps, water and sky. Split into 160 m pieces.
import * as THREE from 'three';
import {rng,lerp,clamp,smooth,noise1} from './util.js';
import {STEP,place} from './track.js';
import {Buf,softDot} from './car.js';
import * as Pn from './paint.js';
const CH=40,V=new THREE.Vector3();
const cache={};const once=(k,f)=>cache[k]||(cache[k]=f());
let lastPlace='';function forget(){for(const k in cache){for(const t of [cache[k],...Object.values(cache[k])])if(t&&t.isTexture)t.dispose();if(!cache[k].isBufferGeometry)delete cache[k]}} // free the last district's pictures
const CITY={dock:1,bazaar:1,marine:1,metro:1,sky:1,flood:1,mile:1};

export class World{
  constructor(T,D,q,scene){if(lastPlace!==D.id+(D.look||'')+q.id){forget();lastPlace=D.id+(D.look||'')+q.id}this.T=T;this.D=D;this.q=q;this.scene=scene;this.root=new THREE.Group();scene.add(this.root);this.chunks=[];this.time=0;this.own=[];this.r=rng(T.seed*17+5);this.night=D.night;this.view=Math.min(q.view,D.fog[1]*1.25);this.flash=0}
  keep(x){this.own.push(x);return x}
  *build(){ // a generator, so the loading bar can move
    const {T,D,q}=this;this.materials();this.makeSky();this.clearance();yield .1;
    const n=Math.ceil(T.n/CH);this.makeRoad();yield .16;
    for(let c=0;c<n;c++){this.chunk(c,n);if(c%3===2)yield .16+.8*c/n}
    this.special();yield 1;
  }
  materials(){
    const {D,q}=this,M=q.pbr?THREE.MeshStandardMaterial:THREE.MeshLambertMaterial,ts=q.tex,night=D.night,k=(n)=>D.style+n+q.id;
    const rt=once(k('road'),()=>Pn.roadTex(D,ts));rt.map.anisotropy=q.tex>256?12:4;
    const pbr=(o)=>q.pbr?o:{};
    const m=this.m={};
    m.road=q.pbr?new THREE.MeshStandardMaterial({map:rt.map,roughnessMap:rt.rough,roughness:lerp(.95,.55,D.wet),metalness:0,envMapIntensity:lerp(.5,1.25,D.wet)}):new M({map:rt.map});
    m.ground=new M({map:once('ground'+ts,()=>Pn.groundTex(Math.min(512,ts))),vertexColors:true,...pbr({roughness:.96-.3*D.wet})});
    m.prop=new M({vertexColors:true,...pbr({roughness:.72-.25*D.wet,metalness:.02})});
    m.leaf=new M({vertexColors:true,side:THREE.DoubleSide,...pbr({roughness:.8})});
    m.glow=new THREE.MeshBasicMaterial({vertexColors:true});
    for(const b of new Set([...D.build,'shed'])){const f=once('f'+b+ts,()=>Pn.facade(b,ts)),gl=b.startsWith('glass');m['f'+b]=new M({map:f.map,vertexColors:true,emissiveMap:f.light,emissive:new THREE.Color('#fff'),emissiveIntensity:night*1.5,...pbr({roughness:gl?.16:.88,metalness:gl?.55:0,envMapIntensity:gl?1.3:.7})})}
    const s=once('shops'+ts,()=>Pn.shopTex(Math.min(512,ts)));m.shop=new M({map:s.map,emissiveMap:s.light,emissive:new THREE.Color('#fff'),emissiveIntensity:.08+night*1.35,...pbr({roughness:.8})});
    const ad=once('ads'+ts,()=>Pn.adTex(ts));m.ad=new M({map:ad,emissiveMap:ad,emissive:new THREE.Color('#fff'),emissiveIntensity:night*.75,...pbr({roughness:.6})});
    m.pool=new THREE.MeshBasicMaterial({map:softDot(),vertexColors:true,transparent:true,blending:THREE.AdditiveBlending,depthWrite:false,polygonOffset:true,polygonOffsetFactor:-2,polygonOffsetUnits:-2,fog:true});
    const wn=once('wn',()=>Pn.waterNormal());
    m.water=q.pbr?new THREE.MeshStandardMaterial({color:D.style==='flood'?'#3a4238':'#0d4a5a',roughness:.12,metalness:.1,normalMap:wn,normalScale:new THREE.Vector2(.35,.35),envMapIntensity:1.3}):new THREE.MeshPhongMaterial({color:D.style==='flood'?'#4d5a50':'#1d6c80',specular:'#8fb3bd',shininess:60,normalMap:wn});
    for(const x in m)this.keep(m[x]);
  }
  makeSky(){
    const {D,scene,q}=this,el=Math.asin(D.sun[0]>0?clamp(D.sun[0],.04,1):.04),az=D.sun[1];
    this.sun=new THREE.Vector3(Math.sin(az)*Math.cos(el),Math.sin(el),Math.cos(az)*Math.cos(el));const C=c=>new THREE.Color(c);
    this.skyU={top:{value:C(D.sky[0])},mid:{value:C(D.sky[1])},hor:{value:C(D.sky[2])},sun:{value:this.sun},sunC:{value:C(D.sunC)},night:{value:D.night},time:{value:0},rain:{value:D.rain||0},flash:{value:0},fogC:{value:C(D.fog[0])}};
    const mat=this.keep(new THREE.ShaderMaterial({side:THREE.BackSide,depthWrite:false,fog:false,uniforms:this.skyU,vertexShader:'varying vec3 d;void main(){d=position;vec4 p=projectionMatrix*mat4(mat3(modelViewMatrix))*vec4(position,1.);gl_Position=p.xyww;}',
      fragmentShader:`varying vec3 d;uniform vec3 top,mid,hor,sun,sunC,fogC;uniform float night,time,rain,flash;
      float h(vec2 p){return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5453);}float n(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h(i),h(i+vec2(1,0)),f.x),mix(h(i+vec2(0,1)),h(i+vec2(1,1)),f.x),f.y);}
      float fb(vec2 p){float v=0.,a=.5;for(int i=0;i<${q.pbr?5:3};i++){v+=a*n(p);p=p*2.03+7.;a*=.5;}return v;}
      void main(){vec3 v=normalize(d);float y=max(v.y,0.);vec3 c=mix(hor,mid,smoothstep(0.,.28,y));c=mix(c,top,smoothstep(.2,.85,y));
       float s=max(dot(v,normalize(sun)),0.);c+=sunC*(pow(s,8.)*.22+pow(s,64.)*.5)*(1.-rain*.8);if(night<.7)c+=sunC*smoothstep(.9992,.9996,s)*14.*(1.-rain);else c+=vec3(.9,.95,1.)*smoothstep(.9994,.9997,s)*2.*(1.-rain);
       if(v.y>.01){vec2 p=v.xz/(v.y+.12)*1.1+time*.006;float q=fb(p),w=fb(p*2.+q);float k=smoothstep(mix(.52,.22,rain),mix(.80,.62,rain),q*.8+w*.25);vec3 lit=mix(mid*1.15,hor*1.25+sunC*.25,pow(s,2.)*.7+.25);vec3 dk=mix(mid*.55,top*.7,.4);c=mix(c,mix(lit,dk,smoothstep(.45,.8,w)*mix(.7,1.,rain)),k*smoothstep(.01,.16,v.y)*mix(.85,.96,rain));
        if(night>.5&&rain<.3){vec2 g=floor(v.xz/(v.y+.3)*160.);c+=vec3(.8,.9,1.)*step(.9965,h(g))*(1.-k)*h(g+3.)*.9;}c+=flash*vec3(.7,.8,1.)*(.4+k);}
       c=mix(fogC,c,smoothstep(-.02,.10,v.y));gl_FragColor=vec4(c,1.);
       #include <tonemapping_fragment>
       #include <colorspace_fragment>
      }`}));
    this.dome=new THREE.Mesh(this.keep(new THREE.SphereGeometry(10,32,20)),mat);this.dome.frustumCulled=false;this.dome.renderOrder=-10;this.root.add(this.dome);
    scene.fog=new THREE.Fog(D.fog[0],this.view*.12,this.view);
    this.hemi=new THREE.HemisphereLight(C(D.sky[1]).lerp(C('#ffffff'),.35),C(D.ground),D.amb*(q.pbr?.75:2.1));this.root.add(this.hemi);
    this.light=new THREE.DirectionalLight(D.sunC,D.sunI*(q.pbr?1:.95));this.light.position.copy(this.sun).multiplyScalar(120);this.root.add(this.light,this.light.target);
    if(q.shadow){const L=this.light;L.castShadow=true;L.shadow.mapSize.set(q.shadow,q.shadow);const e=q.shadow>1500?70:52,c=L.shadow.camera;c.left=-e;c.right=e;c.top=e;c.bottom=-e;c.near=1;c.far=320;L.shadow.bias=-.0006;L.shadow.normalBias=.05}
    // skyline ring
    const sl=once('sl'+D.style,()=>Pn.skyline(D.style,D.night)),col=C(D.fog[0]).lerp(C(D.sky[0]),D.night>.5?.45:.22);
    const ring=new THREE.CylinderGeometry(9,9,3.2,48,1,true);sl.map.repeat.x=1;const m=this.keep(new THREE.MeshBasicMaterial({map:sl.map,color:col,transparent:true,side:THREE.BackSide,depthWrite:false,fog:false,toneMapped:true}));
    m.onBeforeCompile=s=>{s.vertexShader=s.vertexShader.replace('#include <project_vertex>','vec4 mvPosition=vec4(mat3(modelViewMatrix)*transformed,1.);gl_Position=(projectionMatrix*mvPosition).xyww;')};
    this.ring=new THREE.Mesh(this.keep(ring),m);this.ring.position.y=0;this.ring.geometry.translate(0,1.45,0);this.ring.frustumCulled=false;this.ring.renderOrder=-9;this.root.add(this.ring);
    if(D.night>.3){const m2=this.keep(m.clone());m2.map=sl.light;m2.color.set('#ffffff').multiplyScalar(.8);m2.blending=THREE.AdditiveBlending;m2.onBeforeCompile=m.onBeforeCompile;const r2=new THREE.Mesh(this.ring.geometry,m2);r2.frustumCulled=false;r2.renderOrder=-8;this.root.add(r2)}
  }
  envMap(renderer){ // what paint, glass and puddles reflect
    const s=new THREE.Scene(),d=this.dome.clone();s.add(d);const r=rng(4),D=this.D;
    if(CITY[D.style]){const day=new THREE.Color(D.fog[0]).multiplyScalar(.35);for(let i=0;i<22;i++){const a=i/22*6.283,h=r.range(1,D.night>.5?5:3.4),b=new THREE.Mesh(new THREE.BoxGeometry(1.8,h,1),new THREE.MeshBasicMaterial({color:day}));b.position.set(Math.sin(a)*8,h/2-1,Math.cos(a)*8);b.lookAt(0,0,0);s.add(b);if(D.night>.3)for(let k=0;k<6;k++){const w=new THREE.Mesh(new THREE.PlaneGeometry(r.range(.2,.9),r.range(.05,.22)),new THREE.MeshBasicMaterial({color:new THREE.Color(r.pick(['#ffb45c','#ffd9a0','#7fc8ff','#ff5f8f','#ffb45c'])).multiplyScalar(4*D.night)}));w.position.set(Math.sin(a)*7.2+r.range(-.6,.6),r.range(-.6,h-1),Math.cos(a)*7.2);w.lookAt(0,w.position.y,0);s.add(w)}}}
    const g=new THREE.Mesh(new THREE.CircleGeometry(9.5,24),new THREE.MeshBasicMaterial({color:new THREE.Color(D.ground).multiplyScalar(.35+.4*(1-D.night))}));g.rotation.x=-Math.PI/2;g.position.y=-1.2;s.add(g);
    const p=new THREE.PMREMGenerator(renderer),t=p.fromScene(s,.02,.1,50,{size:this.q.env});p.dispose();this.env=t;this.scene.environment=t.texture;this.scene.environmentIntensity=lerp(.75,.95,D.night);
  }
  clearance(){ // how far sideways is free before another piece of road
    const T=this.T,cell=24,g=this.grid=new Map(),key=(a,b)=>a*73856093^b*19349663;
    for(let i=0;i<T.n;i+=2){const k=key(Math.floor(T.x[i]/cell),Math.floor(T.z[i]/cell));(g.get(k)||g.set(k,[]).get(k)).push(i)}
    this.near=(x,z,R,skip=-1,span=0)=>{const a=Math.floor(x/cell),b=Math.floor(z/cell),m=Math.ceil(R/cell);let d=R;for(let i=-m;i<=m;i++)for(let j=-m;j<=m;j++){const l=g.get(key(a+i,b+j));if(l)for(const k of l){if(skip>=0){let e=Math.abs(k-skip);if(T.closed)e=Math.min(e,T.n-e);if(e<span)continue}const q=Math.hypot(T.x[k]-x,T.z[k]-z);if(q<d)d=q}}return d};
    const wide=[new Float32Array(T.n),new Float32Array(T.n)];
    for(let i=0;i<T.n;i++)for(const s of[0,1]){const sg=s?1:-1;let o=T.hw+6;for(;o<190;o+=o<60?6:14){const x=T.x[i]-T.tz[i]*sg*o,z=T.z[i]+T.tx[i]*sg*o;if(this.near(x,z,T.hw+7,i,14)<T.hw+7)break}wide[s][i]=o-6}
    this.wide=wide.map(w=>w.map((v,i)=>{let m=v;for(let j=-4;j<=4;j++)m=Math.min(m,w[T.at(i+j)]);return m}));
  }
  /** Ground height above the road for an offset (metres from the middle, signed). */
  rise(i,o){
    const D=this.D,T=this.T,a=Math.abs(o)-T.hw-1,sg=Math.sign(o),s=i*STEP,n=noise1(s/38+sg*9,T.seed+5)*.6+noise1(s/11+Math.abs(o)*.09,T.seed+6)*.4;if(a<=.1)return 0;
    if(T.closed&&(D.style==='tea'||D.style==='ghat')&&this.wide[sg>0?1:0][i]<120)return a>4?-.4+n*1.6*smooth(4,20,a):0;
    switch(D.style){
      case 'tea':return sg<0?smooth(3,60,a)*22+a*.10+n*3*smooth(3,14,a):-smooth(3,70,a)*20-n*2.5*smooth(3,14,a);
      case 'ghat':return sg<0?smooth(1.5,26,a)*26+a*.35+n*6*smooth(1,10,a):-smooth(2.5,40,a)*42-a*.15+n*3*smooth(5,20,a);
      case 'salt':return smooth(6,40,a)*(1+n*2.2)*.8;
      case 'marine':return sg>0?-smooth(4,16,a)*2.4-smooth(16,60,a)*4:.16;
      case 'dock':return sg>0&&a>18?-6:.14;
      case 'flood':return a>5?-1.2:.22;
      default:return .16}
  }
  makeRoad(){ // one strip per piece, sharing a material
    this.roadW=this.T.hw+.7}
  pt(i,o,h){const T=this.T,j=T.at(i);return[T.x[j]-T.tz[j]*o,T.y[j]+h,T.z[j]+T.tx[j]*o]}
  mesh(c,buf,mat,o={}){if(!buf.count)return null;const g=buf.geo();g.computeBoundingSphere();const m=new THREE.Mesh(g,mat);m.castShadow=!!o.cast&&this.q.shadow>0;m.receiveShadow=o.recv!==false&&this.q.shadow>0;m.matrixAutoUpdate=false;if(o.order)m.renderOrder=o.order;c.g.add(m);this.own.push(g);return m}
  chunk(ci,cn){
    const {T,D,q}=this,r=rng(T.seed*101+ci*13),i0=ci*CH,i1=Math.min(T.closed?T.n:T.n-1,i0+CH);if(i1<=i0)return;
    const c={g:new THREE.Group(),i:Math.floor((i0+i1)/2),lamps:[]};c.x=T.x[T.at(c.i)];c.z=T.z[T.at(c.i)];this.root.add(c.g);this.chunks.push(c);
    const B={road:new Buf(),ground:new Buf(),prop:new Buf(),leaf:new Buf(),glow:new Buf(),shop:new Buf(),ad:new Buf(),pool:new Buf(),water:new Buf()};for(const k in this.m)if(k[0]==='f')B[k]=new Buf();this.B=B;this.c=c;this.cr=r;
    const w=this.roadW,rep=i=>i*STEP/24;
    this.strip(B.road,i0,i1,[[-w,0],[-w/3,0],[w/3,0],[w,0]],null,(o,i)=>[(o+w)/(2*w),rep(i)]);
    // kerbs and barriers
    const st=D.style,K={dock:['#e9b20c','#1b1c1f',.75],bazaar:['#f2efe6','#1b1c1f',.42],marine:['#efe4cd','#efe4cd',.62],tea:['#b9b4a4','#a39d8c',.62],metro:['#f2efe6','#1b1c1f',.34],salt:['#d8262c','#f6f2e8',.34],ghat:['#f0b323','#1b1c1f',.72],sky:['#aab4bc','#8d979f',.80],flood:['#f2efe6','#3b3f42',.55],mile:['#f0b323','#1b1c1f',.6]}[st];
    for(const s of[-1,1]){for(let i=i0;i<i1;i++){const col=K[(i>>(st==='salt'?1:0))%2],h=K[2],a=w,b=w+.34,P=(k,o,y)=>this.pt(k,s*o,y),f=(p,q2,r2,t)=>s>0?B.prop.quad(p,q2,r2,t,col):B.prop.quad(q2,p,t,r2,col);
        f(P(i,a,0),P(i+1,a,0),P(i+1,a+.08,h),P(i,a+.08,h));f(P(i,a+.08,h),P(i+1,a+.08,h),P(i+1,b,h),P(i,b,h));if(st==='tea'||st==='ghat'||st==='sky')f(P(i,b,h),P(i+1,b,h),P(i+1,b,-.2),P(i,b,-.2))}}
    // ground
    const base=new THREE.Color(D.ground),pave=new THREE.Color(D.ground).lerp(new THREE.Color('#b9b2a4'),CITY[st]?.55:.2);
    for(const s of[0,1]){const sg=s?1:-1,cols=[w+.3,w+3.6,w+9,w+18,w+34,w+60,w+100,w+165];
      this.strip(B.ground,i0,i1,sg>0?cols.map(o=>[o,0]):cols.map(o=>[-o,0]).reverse(),(i,o)=>{const a=Math.abs(o),m=this.wide[s][T.at(i)],oo=Math.min(a,Math.max(m,w+1));return[sg*oo,this.rise(T.at(i),sg*oo)-(a>m+1?.5:0)]},(o,i)=>[o/16,i*STEP/16],(o,h,i)=>{const a=Math.abs(o);if(a<w+4)return pave;const n=noise1(i*STEP/27+a*.05,3)*.5+.5;const k=base.clone().multiplyScalar(.8+n*.4);
        if(st==='ghat'&&sg<0)k.lerp(new THREE.Color('#7c7266'),clamp(.75-n*.5,0,1)*smooth(6,14,a-w)*smooth(60,30,a-w));if(st==='marine'&&sg>0)k.lerp(new THREE.Color('#e8d3a0'),.7);if(st==='salt')k.lerp(new THREE.Color('#fffaf0'),n*.7);if(st==='tea')k.lerp(new THREE.Color('#8a5a35'),smooth(16,4,a-w)*.55);return k})}
    if(st==='flood')for(const s of[-1,1])this.strip(B.water,i0,i1,s>0?[[w+4.2,-.16],[w+60,-.16],[w+165,-.16]]:[[-w-165,-.16],[-w-60,-.16],[-w-4.2,-.16]],(i,o)=>{const m=this.wide[s>0?1:0][T.at(i)];return[s*Math.min(Math.abs(o),Math.max(m,w+4.2)),-.16]},(o,i)=>[o/11,i*STEP/11]);
    // things beside the road
    this.lamps(i0,i1);this.signs(i0,i1);
    if(CITY[st])this.town(i0,i1,ci,cn);else this.country(i0,i1);
    this[st]&&this[st](i0,i1,ci,cn);
    if(!T.closed){const f=Math.floor(T.finish/STEP);if(f>=i0&&f<i1)this.arch(f,true);const s0=Math.floor((T.start+30)/STEP);if(s0>=i0&&s0<i1)this.arch(s0,false)}else if(i0===0)this.arch(0,true);
    for(const s of this.gates||[]){const f=Math.floor(s/STEP);if(f>=i0&&f<i1)this.arch(f,false)}
    this.mesh(c,B.road,this.m.road);this.mesh(c,B.ground,this.m.ground);this.mesh(c,B.prop,this.m.prop,{cast:true});this.mesh(c,B.leaf,this.m.leaf,{cast:true});this.mesh(c,B.glow,this.m.glow,{recv:false});this.mesh(c,B.shop,this.m.shop);this.mesh(c,B.ad,this.m.ad,{cast:true});this.mesh(c,B.pool,this.m.pool,{recv:false,order:1});this.mesh(c,B.water,this.m.water);
    for(const k in B)if(k[0]==='f')this.mesh(c,B[k],this.m[k],{cast:true});
    if(D.night>.25&&c.lamps.length)this.halos(c);this.B=null;
  }
  /** A ribbon along the road. cols: [offset, height] from left to right. */
  strip(buf,i0,i1,cols,shape,uv,colr){
    const T=this.T,b=buf.count,n=cols.length,rows=i1-i0,white=new THREE.Color('#fff'),pos=[];
    for(let k=0;k<=rows;k++){const i=i0+k;for(const [o,h] of cols){const q=shape?shape(i,o):[o,h],p=this.pt(i,q[0],q[1]),u=uv(q[0],i),cc=colr?colr(q[0],q[1],i):white;pos.push(p);buf.p.push(...p);buf.n.push(0,1,0);buf.u.push(u[0],u[1]);buf.c.push(cc.r,cc.g,cc.b)}}
    for(let k=0;k<rows;k++)for(let j=0;j<n-1;j++){const a=b+k*n+j,d=a+n;buf.i.push(a,a+1,d,a+1,d+1,d)}
    if(shape)for(let k=0;k<=rows;k++)for(let j=0;j<n;j++){const at=(kk,jj)=>pos[clamp(kk,0,rows)*n+clamp(jj,0,n-1)],l=at(k,j-1),rr=at(k,j+1),f=at(k+1,j),bk=at(k-1,j),e1=[rr[0]-l[0],rr[1]-l[1],rr[2]-l[2]],e2=[f[0]-bk[0],f[1]-bk[1],f[2]-bk[2]];let x=e1[1]*e2[2]-e1[2]*e2[1],y=e1[2]*e2[0]-e1[0]*e2[2],z=e1[0]*e2[1]-e1[1]*e2[0];if(y<0){x=-x;y=-y;z=-z}const L=Math.hypot(x,y,z)||1,q=(b+k*n+j)*3;buf.n[q]=x/L;buf.n[q+1]=y/L;buf.n[q+2]=z/L}
  }
  /** A box standing beside the road, turned to face it. a: along, o: offset of its middle. */
  frame(s,o,y=0){const p=place(this.T,s,o,{});return{p,yaw:Math.atan2(p.tx,p.tz),y:p.y+y,at:(f,sd,h)=>[p.x+p.tx*f-p.tz*sd,p.y+y+h,p.z+p.tz*f+p.tx*sd]}}
  block(buf,F,f0,f1,s0,s1,h0,h1,uv,col,faces=15){ // four walls with their own picture coordinates
    const A=F.at,[tw,th,u0,v0]=uv,U=(a,b)=>[a/tw+u0,h0/th+v0,b/tw+u0,h0/th+v0,b/tw+u0,h1/th+v0,a/tw+u0,h1/th+v0],w=f1-f0,d=s1-s0;
    if(faces&1)buf.quad(A(f1,s0,h0),A(f0,s0,h0),A(f0,s0,h1),A(f1,s0,h1),col,U(0,w)); // left face
    if(faces&2)buf.quad(A(f0,s1,h0),A(f1,s1,h0),A(f1,s1,h1),A(f0,s1,h1),col,U(0,w));
    if(faces&4)buf.quad(A(f0,s0,h0),A(f0,s1,h0),A(f0,s1,h1),A(f0,s0,h1),col,U(0,d));
    if(faces&8)buf.quad(A(f1,s1,h0),A(f1,s0,h0),A(f1,s0,h1),A(f1,s1,h1),col,U(0,d))}
  box(F,f,sd,h,l,w,t,col,buf){const b=buf||this.B.prop,p=F.at(f,sd,h+t/2);b.box(w,t,l,p[0],p[1],p[2],col,F.yaw)}
  free(F,l,d,m=3){for(const f of[-l/2,0,l/2])for(const s of[-d/2,d/2]){const p=F.at(f,s,0);if(this.near(p[0],p[2],this.T.hw+m+1)<this.T.hw+m)return false}return true}
  zone(ci,cn){return this.D.style==='mile'?['sky','bazaar','marine','metro','flood','sky'][Math.min(5,Math.floor(ci/cn*6))]:this.D.style}
  town(i0,i1,ci,cn){
    const {T,D,B,q}=this,r=this.cr,z=this.zone(ci,cn),Z={dock:[.45,8,14,1,2,.1],bazaar:[.98,7,12,2,5,.95],marine:[.85,14,24,3,8,.5],metro:[.9,14,26,4,12,.55],sky:[.95,18,32,8,30,.5],flood:[.9,9,16,2,5,.55]}[z],F=13/4;
    const tint={old:['#f3d9a8','#e8a07a','#9cc7bd','#e9c1c9','#f0e2c0','#a9c08a'],deco:['#ffe9d2','#cfe9e4','#ffe0de','#fff5d8'],glass:['#cfe4ee','#a9c9d8','#d8d3c4'],brick:['#f0d6c6','#d9b7a4','#efe2d2'],flat:['#f4ead8','#cfd8d8','#ecd2b4'],shed:['#7fa7b0','#c96a4a','#d9b24a','#8fa08a']};
    for(const s of[-1,1]){if((z==='marine'&&D.style==='marine'||z==='dock')&&s>0)continue;let a=i0*STEP+r()*3;const end=i1*STEP-2;
      while(a<end){const w=r.range(Z[1],Z[2]),dep=r.range(10,17),off=T.hw+4.6+(z==='bazaar'?r()*.8:r()*2);if(a+w>end+6)break;
        if(r()<Z[0]){const fr=this.frame(a+w/2,s*(off+dep/2)),fl=Math.round(lerp(Z[3],Z[4],Math.pow(r(),1.7))),h0=fr.y,sink=2.5;
          if(this.free(fr,w,dep)){const type=r.pick(D.build),gl=type.startsWith('glass'),col=r.pick(tint[type.replace(/\d/,'')]||tint.flat),shop=r()<Z[5],gh=shop?4:0,H=gh+Math.max(1,fl)*F,face=s>0?1:2,uw=w/Math.max(1,Math.round(w/(14/4)))*4;
            const L=w-.4,fs=s>0?-1:1,sF=s*0;
            this.block(B['f'+type],fr,-L/2,L/2,-dep/2,dep/2,gh,H,[uw,13,r.int(0,3)/4,-gh/13],col,15);
            if(shop){this.block(B.shop,fr,-L/2,L/2,-dep/2,dep/2,0,4,[32,4,r.int(0,7)/8,0],'#fff',face);this.block(B.prop,fr,-L/2,L/2,-dep/2,dep/2,0,4,[1,1,0,0],'#8d8578',15-face)}
            this.block(B.prop,fr,-L/2,L/2,-dep/2,dep/2,-sink,shop?.01:0,[1,1,0,0],'#6f6a60');
            const A=fr.at;B.prop.quad(A(-L/2,dep/2,H),A(L/2,dep/2,H),A(L/2,-dep/2,H),A(-L/2,-dep/2,H),gl?'#59636b':'#9a9184');
            // roof edge, tanks, masts
            const rim=gl?'#7f8d95':col;for(const e of[-1,1]){this.box(fr,0,e*(dep/2-.15),H,L,.3,.7,rim);this.box(fr,e*(L/2-.15),0,H,.3,dep,.7,rim)}
            if(q.dens>.6||r()<.4){const n=gl?1:r.int(1,3);for(let k=0;k<n;k++){const p=A(r.range(-.32,.32)*L,r.range(-.3,.3)*dep,H);if(gl)B.prop.box(4,2.4,4,p[0],p[1]+1.2,p[2],'#69747c',fr.yaw);else{B.prop.cyl(.8,.9,1.5,p[0],p[1]+1.6,p[2],r()<.7?'#17181b':'#d8d3c4',9);B.prop.box(1.5,.85,1.5,p[0],p[1]+.42,p[2],'#7d766a',fr.yaw)}}}
            if(gl&&fl>16){const p=A(0,0,H);B.prop.box(.25,9,.25,p[0],p[1]+4.5,p[2],'#8b949b');B.glow.box(.5,.5,.5,p[0],p[1]+9,p[2],new THREE.Color(5,.3,.2));if(D.night>.4)this.c.lamps.push([p[0],p[1]+9,p[2],3.5,'#ff3b2a'])}
            // a hoarding on some roofs, a vertical sign on some fronts
            if(!gl&&fl>1&&fl<9&&r()<.22){const ww=Math.min(L,10),k=r.int(0,7),u=(k%2)/2,v=1-(Math.floor(k/2)+1)/4,yy=H+1.2,sd=fs*(dep/2-.5),P=(x,y)=>fr.at(x*fs,sd,yy+y);B.ad.quad(P(-ww/2,0),P(ww/2,0),P(ww/2,ww/2),P(-ww/2,ww/2),'#fff',[u,v,u+.5,v,u+.5,v+.25,u,v+.25]);for(const e of[-.4,0,.4])this.box(fr,e*ww,sd-fs*.3,H,.18,.18,ww/2+1.2,'#4b4f55')}
            else if(shop&&fl>2&&r()<.5&&D.night>.3){const hh=r.range(4,7),c2=r.pick(['#ff4d6d','#ffb52e','#25d0b8','#5aa0ff','#ff7a2e']),e=(r()-.5)*L*.7,sd=fs*(dep/2+.75);this.box(fr,e,sd,5,.3,1.3,hh,'#1c1d22');const g2=new THREE.Color(c2).multiplyScalar(2.4*D.night);for(let k=0;k<Math.floor(hh/1.1);k++)this.box(fr,e,sd,5.35+k*1.05,.36,.8,.62,g2,B.glow);const p=fr.at(e,sd,5+hh/2);this.c.lamps.push([p[0],p[1],p[2],6,c2])}
          }}
        a+=w+(r()<.1?r.range(4,9):z==='bazaar'?.1:r.range(.2,2.4))}
      // a taller row behind
      if(z!=='bazaar'&&z!=='flood'||D.style==='mile'){let a=i0*STEP;while(a<end){const w=r.range(16,30),dep=18,off=T.hw+27+r()*14;if(r()<.75*q.dens){const fr=this.frame(a+w/2,s*(off+dep/2));if(this.free(fr,w,dep,12)){const type=r.pick(D.build.filter(b=>b!=='shed').length?D.build.filter(b=>b!=='shed'):D.build),H=Math.round(lerp(Z[3]+2,Z[4]*1.7,r()*r()))*F+4,uw=w/Math.round(w/3.5)*4;this.block(B['f'+type],fr,-w/2,w/2,-dep/2,dep/2,-3,H,[uw,13,0,0],r.pick(tint[type.replace(/\d/,'')]||tint.flat));const A=fr.at;B.prop.quad(A(-w/2,dep/2,H),A(w/2,dep/2,H),A(w/2,-dep/2,H),A(-w/2,-dep/2,H),'#8a8378')}}a+=w+r()*10}}
    }
    // street clutter
    const n=Math.round((z==='bazaar'?16:9)*q.dens);for(let k=0;k<n;k++){const s=r()<.5?-1:1,a=r.range(i0,i1)*STEP,o=s*(T.hw+r.range(1.9,3.6)),fr=this.frame(a,o,.16),t=r();if(z==='marine'&&s>0)continue;
      if(t<.3){const c2=r.pick(['#d8262c','#0f8f86','#ffc21a','#2d6aa3']);this.box(fr,0,0,0,1.8,1.1,.85,'#7a5436');for(const e of[-.8,.8])this.box(fr,e,-s*.45,.85,.06,.06,1.3,'#3b2a1f');const p=fr.at(0,-s*.1,2.2);B.prop.box(1.7,.06,2.3,p[0],p[1],p[2],c2,fr.yaw,0,s*.12);for(let g=0;g<5;g++)this.box(fr,-.7+g*.35,0,.85,.26,.7,.2,r.pick(['#ff8f1f','#8bbf3a','#e8442e','#f5d90a']))}
      else if(t<.55)this.box(fr,0,0,0,.7,.6,.7,r.pick(['#a9784a','#8d6238','#2f6d8a']));
      else if(t<.75){const p=fr.at(0,0,.45);B.prop.cyl(.3,.3,.9,p[0],p[1],p[2],r.pick(['#1f7a72','#d8262c','#3b3f45']),9)}
      else if(z!=='bazaar'||t>.9)this.tree(fr,r.range(.7,1),r.pick(['#3f7a35','#2f6b3a','#5a8a3a']))}
  }
  tree(F,k=1,col='#3f7a35'){const r=this.cr,p=F.at(0,0,0),h=3.6*k,B=this.B;B.prop.cyl(.12*k,.2*k,h,p[0],p[1]+h/2,p[2],'#5b4431',6);const n=this.q.dens>.7?4:2;for(let i=0;i<n;i++){const s=r.range(1.2,1.9)*k,m=new THREE.Matrix4().compose(V.set(p[0]+r.range(-1,1)*k,p[1]+h+r.range(-.3,1.4)*k,p[2]+r.range(-1,1)*k).clone(),new THREE.Quaternion().setFromEuler(new THREE.Euler(r()*3,r()*3,0)),new THREE.Vector3(s,s*.8,s)),c=new THREE.Color(col).multiplyScalar(r.range(.7,1.25));B.leaf.add(once('ico'+(this.q.dens>.7?1:0),()=>new THREE.IcosahedronGeometry(1,this.q.dens>.7?1:0)),c,m)}}
  palm(F,k=1){const r=this.cr,p=F.at(0,0,0),B=this.B,h=7.5*k,lean=r()*6.28,lx=Math.sin(lean)*.9,lz=Math.cos(lean)*.9;let x=p[0],y=p[1]-.3,z=p[2];const n=4;for(let i=0;i<n;i++){const t=(i+1)/n,nx=p[0]+lx*t*t,nz=p[2]+lz*t*t,ny=p[1]+h*t;B.prop.cyl(.15,.19,h/n+.1,(x+nx)/2,(y+ny)/2,(z+nz)/2,i%2?'#8a7358':'#7a6449',7);x=nx;y=ny;z=nz}
    for(let i=0;i<9;i++){const a=i/9*6.283+r()*.3,dx=Math.sin(a),dz=Math.cos(a),c=new THREE.Color(r.pick(['#4d8b3a','#3d7a34','#6a9a40'])),L=2.9*k;let q=[x,y,z],w=.12;for(let j=1;j<=3;j++){const t=j/3,e=[x+dx*L*t,y+.9*Math.sin(t*2.4)-t*t*1.5,z+dz*L*t],w2=[.48,.42,.04][j-1];B.leaf.quad([q[0]-dz*w,q[1]-w*.35,q[2]+dx*w],[e[0]-dz*w2,e[1]-w2*.35,e[2]+dx*w2],e,q,c);B.leaf.quad([q[0]+dz*w,q[1]-w*.35,q[2]-dx*w],q,e,[e[0]+dz*w2,e[1]-w2*.35,e[2]-dx*w2],c);q=e;w=w2}}}
  lamps(i0,i1){
    const {T,D,B,q}=this,st=D.style,gap=st==='bazaar'||st==='flood'?7:8,col=st==='metro'||st==='sky'?'#cfe0ff':'#ffb765',lit=D.night>.15;if(st==='salt')return;
    for(let i=Math.ceil(i0/gap)*gap;i<i1;i+=gap){if((st==='tea'||st==='ghat')&&i%(gap*2))continue;const s=(i/gap)%2?1:-1,F=this.frame(i*STEP,s*(T.hw+1.6),0),h=st==='bazaar'?6:7.6,arm=2.6;
      const p=F.at(0,0,h/2);B.prop.cyl(.07,.11,h,p[0],p[1],p[2],'#4a5056',6);this.box(F,0,-s*arm/2,h-.05,.09,arm,.09,'#4a5056');this.box(F,0,-s*arm,h-.13,.55,.9,.12,'#5a6066');
      if(lit){this.box(F,0,-s*arm,h-.17,.42,.75,.05,new THREE.Color(col).multiplyScalar(6*D.night),B.glow);const e=F.at(0,-s*arm,h-.2);this.c.lamps.push([e[0],e[1],e[2],5.5,col,1]);
        const y=.03,c=new THREE.Color(col).multiplyScalar(.36*D.night),R=9,A=(f,sd)=>{const o=clamp(s*(T.hw+1.6)-s*arm+sd,-T.hw-.6,T.hw+.6),t=place(T,i*STEP+f,o,{});return[t.x,t.y+y,t.z]};
        // a pool of light laid in three slices so it follows the slope
        for(let k=0;k<4;k++){const f0=-R+k*R/2,f1=f0+R/2,o=s*(T.hw+1.6-arm),lo=clamp(o-7,-T.hw-.6,T.hw+.6),hi=clamp(o+7,-T.hw-.6,T.hw+.6),P=(f,oo)=>{const t=place(T,i*STEP+f,oo,{});return[t.x,t.y+y,t.z]},ul=(lo-o+7)/14,uh=(hi-o+7)/14;B.pool.quad(P(f0,lo),P(f0,hi),P(f1,hi),P(f1,lo),c,[ul,k/4,uh,k/4,uh,(k+1)/4,ul,(k+1)/4])}}}
  }
  halos(c){ // glow round lamps, and long reflections on a wet road
    const {D,q}=this,L=c.lamps,g=new THREE.BufferGeometry(),p=[],col=[],sz=[];for(const l of L){p.push(l[0],l[1],l[2]);const k=new THREE.Color(l[4]);col.push(k.r,k.g,k.b);sz.push(l[3])}
    g.setAttribute('position',new THREE.Float32BufferAttribute(p,3));g.setAttribute('color',new THREE.Float32BufferAttribute(col,3));g.setAttribute('size',new THREE.Float32BufferAttribute(sz,1));this.own.push(g);
    if(!this.haloM){this.pxU={value:400};this.haloM=this.keep(new THREE.ShaderMaterial({transparent:true,depthWrite:false,blending:THREE.AdditiveBlending,uniforms:{map:{value:softDot()},px:this.pxU,k:{value:.42*D.night},far:{value:this.view}},vertexShader:'attribute float size;attribute vec3 color;varying vec3 c;uniform float px,far;void main(){vec4 m=modelViewMatrix*vec4(position,1.);c=color*(1.-smoothstep(far*.5,far,-m.z));gl_Position=projectionMatrix*m;gl_PointSize=min(240.,size*px/max(1.,-m.z));}',fragmentShader:'varying vec3 c;uniform sampler2D map;uniform float k;void main(){float a=texture2D(map,gl_PointCoord).a;gl_FragColor=vec4(c*a*k,1.);\n#include <tonemapping_fragment>\n#include <colorspace_fragment>\n}'}))}
    const m=new THREE.Points(g,this.haloM);m.renderOrder=5;m.matrixAutoUpdate=false;c.g.add(m);
    if(D.wet>.2&&q.streaks){const low=L.filter(l=>l[5]||l[3]>5);if(!low.length)return;const ig=new THREE.InstancedBufferGeometry();ig.setAttribute('position',new THREE.Float32BufferAttribute([-1,0,0, 1,0,0, 1,1,0, -1,1,0],3));ig.setIndex([0,1,2,0,2,3]);const a=[],b=[];for(const l of low){const j=this.closest(l[0],l[2],c.i);a.push(l[0],this.T.y[j]+.05,l[2],l[5]?1:1.5);const k=new THREE.Color(l[4]);b.push(k.r,k.g,k.b)}
      ig.setAttribute('at',new THREE.InstancedBufferAttribute(new Float32Array(a),4));ig.setAttribute('col',new THREE.InstancedBufferAttribute(new Float32Array(b),3));ig.instanceCount=low.length;this.own.push(ig);
      if(!this.streakM)this.streakM=this.keep(new THREE.ShaderMaterial({transparent:true,depthWrite:false,blending:THREE.AdditiveBlending,side:THREE.DoubleSide,polygonOffset:true,polygonOffsetFactor:-3,polygonOffsetUnits:-3,uniforms:{k:{value:D.wet*D.night*.55},far:{value:this.view}},vertexShader:'attribute vec4 at;attribute vec3 col;varying vec2 u;varying vec3 c;uniform float far;void main(){vec3 d=cameraPosition-at.xyz;d.y=0.;float L=length(d);d/=max(L,.01);vec3 s=vec3(d.z,0.,-d.x);float len=min(L*.62,34.);vec3 p=at.xyz+d*(position.y*len+L*.10)+s*position.x*(.55*at.w+L*.006);u=vec2(position.x,position.y);c=col*(1.-smoothstep(far*.35,far*.8,L))*smoothstep(3.,14.,L);gl_Position=projectionMatrix*viewMatrix*vec4(p,1.);}',fragmentShader:'varying vec2 u;varying vec3 c;uniform float k;void main(){float a=exp(-u.x*u.x*5.)*(1.-u.x*u.x)*smoothstep(0.,.12,u.y)*(1.-u.y);gl_FragColor=vec4(c*a*k,1.);\n#include <tonemapping_fragment>\n#include <colorspace_fragment>\n}'}));
      const s=new THREE.Mesh(ig,this.streakM);s.frustumCulled=false;s.renderOrder=2;c.g.add(s)}
  }
  closest(x,z,i){let b=i,d=1e9;for(let j=-26;j<=26;j++){const k=this.T.at(i+j),e=(this.T.x[k]-x)**2+(this.T.z[k]-z)**2;if(e<d){d=e;b=k}}return b}
  signs(i0,i1){ // arrow boards on the outside of tight bends
    const {T,B}=this;for(let i=i0;i<i1;i+=4){const k=T.k[i];if(Math.abs(k)<.0095)continue;const s=k>0?-1:1,F=this.frame(i*STEP,s*(T.hw+1.25),.55);this.box(F,0,s*.06,.35,1.7,.08,1.0,'#17181c');for(const e of[-.5,.5])this.box(F,e,s*.1,-.6,.1,.1,1,'#4a5056');
      const yl=new THREE.Color('#ffc21a').multiplyScalar(1+this.D.night*.6);for(const c of[-.42,.2]){const x=-s*.005,P=(f,h)=>F.at(f,x,h+.35);const d=1;const q=(a,b,c2,e)=>s>0?B.glow.quad(P(b[0],b[1]),P(a[0],a[1]),P(e[0],e[1]),P(c2[0],c2[1]),yl):B.glow.quad(P(a[0],a[1]),P(b[0],b[1]),P(c2[0],c2[1]),P(e[0],e[1]),yl);
        q([c+.05,.14],[c+.27,.14],[c+.47,.5],[c+.25,.5]);q([c+.25,.5],[c+.47,.5],[c+.27,.86],[c+.05,.86])}}
  }
  arch(i,fin){const {T,B}=this,F=this.frame(i*STEP,0),w=T.hw+1.6,c=fin?'#d8262c':'#0f8f86';for(const s of[-1,1]){this.box(F,0,s*w,0,1.1,1.1,7.4,c);for(let k=0;k<6;k++)this.box(F,0,s*w,.4+k*1.2,1.16,1.16,.3,'#ffc21a')}this.box(F,0,0,6.2,1.1,w*2+1.1,1.9,c);this.box(F,0,0,8.1,1.3,w*2+1.5,.25,'#ffc21a');this.box(F,0,0,5.95,1.3,w*2+1.5,.25,'#ffc21a');
    if(fin){const n=Math.floor(w*2/.75);for(let k=0;k<n;k++)for(let j=0;j<2;j++)this.box(F,-.02,-w+.5+k*.75,6.4+j*.75,1.16,.75,.75,(k+j)%2?'#17181c':'#f6f2e8');for(let k=0;k<Math.floor(T.hw*2/.8);k++)for(let j=0;j<2;j++){const P=(f,s)=>{const p=place(T,i*STEP+f,s,{});return[p.x,p.y+.025,p.z]},a=-T.hw+k*.8,f=j*.8;B.prop.quad(P(f,a),P(f,a+.8),P(f+.8,a+.8),P(f+.8,a),(k+j)%2?'#17181c':'#f6f2e8')}}
    else for(let k=0;k<12;k++){const e=-w+1+k*(w*2-2)/11;this.box(F,0,e,6.7,1.18,.7,.9,k%2?'#ffc21a':'#f6efe0')}
    // bunting
    for(let k=0;k<26;k++){const e=lerp(-w,w,k/25),p=F.at(-6+.0,e,6.2-Math.sin(k/25*Math.PI)*1.1);B.leaf.quad([p[0]-.18*F.p.tz*-1,p[1],p[2]+.18*F.p.tx*-1],[p[0]-.18*F.p.tz,p[1],p[2]+.18*F.p.tx],[p[0],p[1]-.55,p[2]],[p[0],p[1]-.55,p[2]],['#ff8f1f','#f6efe0','#19a974','#ffc21a','#d8262c'][k%5])}}
  // one method for each district's own things
  dock(i0,i1){const {T,B}=this,r=this.cr,cols=['#c8452f','#1f6f8a','#d99a26','#3b7a57','#8a8f94','#7a2e5d'];
    for(let a=i0*STEP;a<i1*STEP-13;a+=r.range(13,17)){if(r()<.25)continue;for(const row of[0,1]){const F=this.frame(a+6,T.hw+7+row*3.2);if(!this.free(F,12,2.5))continue;const n=r.int(1,4);for(let k=0;k<n;k++){const c=r.pick(cols),j=r.range(-.4,.4);this.box(F,j,0,.14+k*2.6,12,2.44,2.55,c);for(let e=-5.6;e<=5.6;e+=this.q.dens>.7?.8:1.6)for(const s of[-1,1])this.box(F,j+e,s*1.24,.3+k*2.6,.22,.06,2.2,new THREE.Color(c).multiplyScalar(.72))}}}
    if(r()<.55){const F=this.frame((i0+i1)/2*STEP,T.hw+25);if(this.free(F,16,18)){const c='#d9542b';for(const f of[-6,6])for(const s of[-7,7])this.box(F,f,s,-4,.9,.9,34,c);for(const s of[-7,7])this.box(F,0,s,12,13,.8,1,c);for(const f of[-6,6]){this.box(F,f,0,24,.9,15,1.2,c);this.box(F,f*.4,8,30,.9,46,1.4,'#e9e2d0')}this.box(F,0,-2,27.5,5,6,3.2,'#f1ead8');this.box(F,0,18,18,.12,.12,12,'#22252a');this.box(F,0,18,15.5,11,2.4,2.5,r.pick(cols));const p=F.at(0,30,31);B.glow.box(.6,.6,.6,p[0],p[1]+.5,p[2],new THREE.Color(6,.4,.2));this.c.lamps.push([p[0],p[1]+.5,p[2],5,'#ff3b2a'])}}}
  marine(i0,i1){const {T}=this,r=this.cr;for(let i=i0;i<i1;i+=5){const F=this.frame(i*STEP+r()*3,T.hw+5+r()*2,-.3);if(this.free(F,2,2,2))this.palm(F,r.range(.85,1.2))}
    for(let i=i0+2;i<i1;i+=9){const F=this.frame(i*STEP,T.hw+2.6,.05);this.box(F,0,0,.42,1.9,.5,.08,'#8a5a35');this.box(F,0,.24,.5,1.9,.06,.45,'#8a5a35');for(const e of[-.7,.7])this.box(F,e,0,0,.1,.45,.45,'#3b3f45')}
    for(let k=0;k<7;k++){const F=this.frame(r.range(i0,i1)*STEP,T.hw+r.range(13,19),-1.9),c=r.pick(['#d8262c','#ffc21a','#0f8f86','#f6efe0']),p=F.at(0,0,0);if(!this.free(F,3,3))continue;this.B.prop.cyl(.05,.05,2.3,p[0],p[1]+1.1,p[2],'#e9e2d0',5);this.B.prop.cyl(.05,1.5,.6,p[0],p[1]+2.4,p[2],c,8)}}
  bazaar(i0,i1){const {T,B,D}=this,r=this.cr;for(let i=i0+2;i<i1;i+=4){const lit=(i>>2)%2;const F=this.frame(i*STEP,0),w=T.hw+3.6,h=lit?6.8:8,n=this.q.dens>.7?18:11;let prev=null;for(let k=0;k<=n;k++){const t=k/n,p=F.at(0,lerp(-w,w,t),h-Math.sin(t*Math.PI)*1.3);if(prev&&this.q.dens>.7)B.prop.quad(prev,[prev[0],prev[1]+.03,prev[2]],[p[0],p[1]+.03,p[2]],p,'#22252a');prev=p;
      if(lit){const c=new THREE.Color(['#ffb52e','#ff5f4d','#35d0b0','#ffd98a'][k%4]).multiplyScalar(3.5);B.glow.box(.16,.2,.16,p[0],p[1]-.12,p[2],c);if(k%3===1)this.c.lamps.push([p[0],p[1]-.1,p[2],2.2,'#ffb765'])}
      else B.leaf.quad([p[0]+F.p.tz*.22,p[1],p[2]-F.p.tx*.22],[p[0]-F.p.tz*.22,p[1],p[2]+F.p.tx*.22],[p[0],p[1]-.7,p[2]],[p[0],p[1]-.7,p[2]],['#ff8f1f','#ffc21a','#d8262c','#19a974','#f6efe0'][k%5])}}}
  metro(i0,i1){const {T,B}=this;for(let i=i0;i<i1;i++){const w=3.6,y=9.2,P=(k,o,h)=>this.pt(k,o,y+h),q=(a,b,c,d,col)=>B.prop.quad(a,b,c,d,col);q(P(i,-w,0),P(i+1,-w,0),P(i+1,w,0),P(i,w,0),'#8d9094');for(const s of[-1,1]){const f=(a,b,c,d,col)=>s>0?q(a,b,c,d,col):q(b,a,d,c,col);f(P(i+1,s*w,0),P(i,s*w,0),P(i,s*w,1.9),P(i+1,s*w,1.9),'#a4a8ab');f(P(i,s*(w-.25),1.9),P(i+1,s*(w-.25),1.9),P(i+1,s*(w-.25),.6),P(i,s*(w-.25),.6),'#8d9094')}q(P(i+1,-w,.6),P(i,-w,.6),P(i,w,.6),P(i+1,w,.6),'#5d6064');}
    for(let i=Math.ceil(i0/9)*9;i<i1;i+=9){const F=this.frame(i*STEP,0),w=T.hw+2.6;for(const s of[-1,1]){this.box(F,0,s*w,-.5,1.5,1.3,9,'#9a9da0');for(let k=0;k<4;k++)this.box(F,0,s*w,.3+k*.35,1.54,1.34,.18,k%2?'#1b1c1f':'#f0b323')}this.box(F,0,0,8,1.9,w*2+1.4,1.2,'#a4a8ab');const c=new THREE.Color('#cfe0ff').multiplyScalar(4);for(const o of[-3,3]){this.box(F,0,o,7.93,2.2,.22,.06,c,B.glow);const p=F.at(0,o,7.9);this.c.lamps.push([p[0],p[1],p[2],4,'#cfe0ff',1])}}}
  sky(i0){}
  flood(i0,i1){const {T}=this,r=this.cr;for(let k=0;k<4;k++){const s=r()<.5?-1:1,F=this.frame(r.range(i0,i1)*STEP,s*(T.hw+r.range(6,7)),-.25);if(!this.free(F,4,2,2))continue;const c=r.pick(['#1f6f8a','#c8452f','#d99a26']);this.box(F,0,0,0,3.6,1.3,.5,c);this.box(F,0,0,.42,3.3,1.0,.1,'#5a4028');for(const e of[-1,1])this.box(F,e*1.95,0,.18,.6,.8,.42,c)}
    for(let i=i0+3;i<i1;i+=7){const F=this.frame(i*STEP,(i%2?-1:1)*(T.hw+5.4));if(this.free(F,2,2,2))this.palm(F,.9)}}
  mile(i0,i1,ci,cn){const z=this.zone(ci,cn);if(z==='bazaar')this.bazaar(i0,i1);if(z==='metro')this.metro(i0,i1);if(z==='marine'||z==='flood')for(let i=i0;i<i1;i+=6){const F=this.frame(i*STEP,(i%4?-1:1)*(this.T.hw+2.8),.1);this.palm(F,1)}}
  country(i0,i1){
    const {T,D,B,q}=this,r=this.cr,st=D.style,H=(i,o)=>this.rise(T.at(Math.round(i)),o),stand=(a,o)=>{const i=a/STEP;return this.frame(a,o,H(i,o)-.15)},free=(F,o)=>{const s=o>0?1:0;return Math.abs(o)<this.wide[s][T.at(Math.round(F.p.i))]-1};
    if(st==='tea'){ // clipped rows of bushes that follow the hill
      const g1=new THREE.Color('#3f7d2c'),g2=new THREE.Color('#7fb040');for(const s of[-1,1])for(let row=0;row<(q.dens>.7?9:5);row++){const o=T.hw+5.5+row*(q.dens>.7?3:4.6);for(let i=i0;i<i1;i+=1){const lim=this.wide[s>0?1:0][T.at(i)];if(o+2>lim||(i+row*3)%17===0)continue;const w=q.dens>.7?1.05:1.6,h=.95,P=(k,oo,hh)=>this.pt(k,s*oo,H(k,s*o)+hh),j=noise1(i*.7+row*5,2)*.14,j2=noise1((i+1)*.7+row*5,2)*.14,f=(a,b,c,d,col)=>s>0?B.leaf.quad(a,b,c,d,col):B.leaf.quad(b,a,d,c,col),c=g1.clone().lerp(g2,.5+noise1(i*.31+row,7)*.5);
          f(P(i,o-w,-.3),P(i+1,o-w,-.3),P(i+1,o-w*.65,h+j2),P(i,o-w*.65,h+j),c.clone().multiplyScalar(.72));f(P(i,o-w*.65,h+j),P(i+1,o-w*.65,h+j2),P(i+1,o+w*.65,h+j2),P(i,o+w*.65,h+j),c);f(P(i,o+w*.65,h+j),P(i+1,o+w*.65,h+j2),P(i+1,o+w,-.3),P(i,o+w,-.3),c.clone().multiplyScalar(.6))}}
      for(let k=0;k<13*q.dens;k++){const s=r()<.5?-1:1,o=s*(T.hw+r.range(5,70)),F=stand(r.range(i0,i1)*STEP,o);if(free(F,o))this.tree(F,r.range(1.2,2.2),r.pick(['#3a6b3a','#4f8240','#2f5f33']))}
      if(r()<.45){const s=r()<.5?-1:1,o=s*(T.hw+15),F=stand((i0+20)*STEP,o);if(this.free(F,12,9,6)&&free(F,Math.abs(o)+10))this.house(F,11,7,s)}}
    if(st==='ghat'){for(let k=0;k<34*q.dens;k++){const s=r()<.6?-1:1,o=s*(T.hw+(s<0?r.range(13,60):r.range(4,46))),F=stand(r.range(i0,i1)*STEP,o);if(free(F,o))this.tree(F,r.range(1.3,2.6),r.pick(['#35583a','#46683c','#2b4a33','#5a7040']))}
      for(let k=0;k<10*q.dens;k++){const o=-(T.hw+r.range(2.6,11)),F=stand(r.range(i0,i1)*STEP,o),p=F.at(0,0,.2),s=r.range(.6,2.2);if(free(F,o))B.prop.add(once('rock',()=>{const g=new THREE.IcosahedronGeometry(1,0);return g}),r.pick(['#6d655b','#7d7468','#5d574f']),new THREE.Matrix4().compose(new THREE.Vector3(...p),new THREE.Quaternion().setFromEuler(new THREE.Euler(r()*3,r()*3,r()*3)),new THREE.Vector3(s,s*.8,s*1.1)))}
      if(!T.closed){const c0=Math.floor(i0/CH);if(c0%5===2)this.tunnel(i0+6,i0+30)}}
    if(st==='salt'){for(let k=0;k<5;k++){const s=r()<.5?-1:1,o=s*(T.hw+r.range(10,55)),F=stand(r.range(i0,i1)*STEP,o),p=F.at(0,0,0),h=r.range(1,3);if(free(F,o))B.prop.cyl(.2,h*1.7,h,p[0],p[1]+h/2,p[2],'#fdfaf2',9)}
      for(let i=i0;i<i1;i+=6)for(const s of[-1,1]){const F=this.frame(i*STEP,s*(T.hw+1.8)),p=F.at(0,0,1.5);B.prop.cyl(.04,.04,3,p[0],p[1],p[2],'#e9e2d0',5);const c=['#d8262c','#ffc21a','#0f8f86','#ff8f1f'][(i/2|0)%4],a=F.at(0,0,2.95),b=F.at(-1.1,s*.2,2.7),d=F.at(-1,s*.25,2.05),e=F.at(0,0,2.15);B.leaf.quad(a,b,d,e,c)}
      if(r()<.6){const s=r()<.5?-1:1,o=s*(T.hw+r.range(45,80)),F=stand((i0+i1)/2*STEP,o),p=F.at(0,0,0);if(free(F,o)){B.prop.cyl(.5,1.1,40,p[0],p[1]+20,p[2],'#f4f4f0',9);this.turbines=this.turbines||[];const g=new THREE.Group();g.position.set(p[0],p[1]+40,p[2]);g.rotation.y=F.yaw;const b=new Buf();for(let k=0;k<3;k++){const m=new THREE.Matrix4().makeRotationZ(k*2.094).multiply(new THREE.Matrix4().makeTranslation(0,9,0));b.add(new THREE.BoxGeometry(1.1,18,.2),'#f7f7f4',m)}b.box(1.6,1.6,3,0,0,-1.2,'#e4e4df');const geo=b.geo();this.own.push(geo);const m=new THREE.Mesh(geo,this.m.prop);m.position.z=1.4;g.add(m);this.c.g.add(g);this.turbines.push(m)}}
      if(r()<.3){const s=r()<.5?-1:1,o=s*(T.hw+13),F=stand((i0+10)*STEP,o);if(this.free(F,8,8,5))this.house(F,6,5,s,'#c9a36b')}}
  }
  house(F,l,d,s,col='#f2e8d4'){const B=this.B,h=3.4,A=F.at;this.block(B.prop,F,-l/2,l/2,-d/2,d/2,-2,h,[1,1,0,0],col);const e=.7,rf='#a8462f',P=(f,sd,y)=>A(f,sd,y);B.prop.quad(P(l/2+e,-d/2-e,h-.2),P(-l/2-e,-d/2-e,h-.2),P(-l/2-e,0,h+2.2),P(l/2+e,0,h+2.2),rf);B.prop.quad(P(-l/2-e,d/2+e,h-.2),P(l/2+e,d/2+e,h-.2),P(l/2+e,0,h+2.2),P(-l/2-e,0,h+2.2),rf);for(const x of[-1,1]){const a=P(x*l/2,-d/2,h),b=P(x*l/2,d/2,h),c=P(x*l/2,0,h+2.1);x>0?B.prop.quad(b,a,c,c,col):B.prop.quad(a,b,c,c,col)}
    const f=-s*(d/2+.03);for(let k=-1;k<=1;k++)this.box(F,k*l*.3,f,k?1.1:0,1.2,.08,k?1.2:2.2,k?'#2f6d7a':'#6b4326')}
  tunnel(i0,i1){const {T,B}=this,n=10,R=T.hw+1.5,H=7.2,pr=[];for(let k=0;k<=n;k++){const a=k/n*Math.PI;pr.push([-Math.cos(a)*R,Math.pow(Math.sin(a),.7)*H])}
    for(let i=i0;i<i1;i++)for(let k=0;k<n;k++){const a=pr[k],b=pr[k+1],c=new THREE.Color('#5b554c').multiplyScalar(.75+.4*(noise1(i*.9+k*3.1,4)*.5+.5));B.prop.quad(this.pt(i,a[0],a[1]),this.pt(i,b[0],b[1]),this.pt(i+1,b[0],b[1]),this.pt(i+1,a[0],a[1]),c)}
    for(const [i,d] of [[i0,-1],[i1,1]]){const w=R+9,h=H+6;for(let k=0;k<n;k++){const a=pr[k],b=pr[k+1],q=[this.pt(i,a[0],a[1]),this.pt(i,b[0],b[1]),this.pt(i,b[0]*w/R,h+2),this.pt(i,a[0]*w/R,k===0?-1:h+2)];if(k===n-1)q[2]=this.pt(i,w,-1);d<0?B.prop.quad(q[1],q[0],q[3],q[2],'#7d7468'):B.prop.quad(q[0],q[1],q[2],q[3],'#7d7468')}}
    for(let i=i0;i<i1;i+=1)for(const s of[-1,1]){const P=(k,o,y)=>this.pt(k,s*o,y),f=(a,b,c,d,col)=>s<0?B.prop.quad(a,b,c,d,col):B.prop.quad(b,a,d,c,col);f(P(i+1,0,H+5),P(i,0,H+5),P(i,R+9,H-2),P(i+1,R+9,H-2),'#56663f')}
    for(let i=i0+1;i<i1;i+=3){const c=new THREE.Color('#ffc27a').multiplyScalar(4);for(const s of[-1,1]){const F=this.frame(i*STEP,s*(R-2.4),H-1.75);this.box(F,0,0,0,1.4,.3,.12,c,B.glow);const p=F.at(0,0,-.1);this.c.lamps.push([p[0],p[1],p[2],4,'#ffb765',1])}}}
  special(){ // big moving or far things
    const {T,D,q}=this,st=D.style;let lo=1e9,cx=0,cz=0;for(let i=0;i<T.n;i++){lo=Math.min(lo,T.y[i]);cx+=T.x[i]/T.n;cz+=T.z[i]/T.n}
    if(st==='marine'||st==='dock'){const g=this.keep(new THREE.PlaneGeometry(9000,9000,1,1));g.rotateX(-Math.PI/2);const u=g.attributes.uv;for(let i=0;i<u.count;i++)u.setXY(i,u.getX(i)*600,u.getY(i)*600);const m=new THREE.Mesh(g,this.m.water);m.position.set(cx,lo-2.6,cz);this.root.add(m)}
    else{const g=this.keep(new THREE.PlaneGeometry(9000,9000));g.rotateX(-Math.PI/2);const u=g.attributes.uv;for(let i=0;i<u.count;i++)u.setXY(i,u.getX(i)*560,u.getY(i)*560);const n=g.attributes.position.count,c=new THREE.Color(D.ground),a=new Float32Array(n*3);for(let i=0;i<n;i++)a.set([c.r*.8,c.g*.8,c.b*.8],i*3);g.setAttribute('color',new THREE.BufferAttribute(a,3));const m=new THREE.Mesh(g,this.m.ground);m.position.set(cx,lo-(st==='tea'?26:st==='ghat'?50:2.2),cz);this.root.add(m)}
    if(st==='metro'){const b=new Buf(),l=new Buf();b.box(2.8,2.9,17,0,1.6,0,'#dfe4e8');b.box(2.84,.35,17.02,0,.9,0,'#ff8f1f');for(const s of[-1,1])for(let k=0;k<6;k++)l.box(.04,1,2,s*1.42,2,-6.9+k*2.75,new THREE.Color(3,2.7,2));const G=this.keep(b.geo()),H=this.keep(l.geo());this.train=[];for(let k=0;k<5;k++){const g=new THREE.Group();g.add(new THREE.Mesh(G,this.m.prop),new THREE.Mesh(H,this.m.glow));this.root.add(g);this.train.push(g)}}
    this.gulls=null;
    if(D.rain){const n=q.drops,g=new THREE.InstancedBufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute([-1,0,0,1,0,0,0,1,0],3));g.setIndex([0,1,2]);const r=rng(6),a=new Float32Array(n*3);for(let i=0;i<n*3;i++)a[i]=r();g.setAttribute('at',new THREE.InstancedBufferAttribute(a,3));g.instanceCount=Math.round(n*(.5+D.rain*.5));this.keep(g);
      this.rainU={t:{value:0},cam:{value:new THREE.Vector3()},vel:{value:new THREE.Vector3()},op:{value:.18+.10*D.rain}};const m=this.keep(new THREE.ShaderMaterial({transparent:true,depthWrite:false,side:THREE.DoubleSide,uniforms:this.rainU,vertexShader:'attribute vec3 at;uniform float t;uniform vec3 cam,vel;varying float a;void main(){vec3 box=vec3(44.,22.,44.);vec3 w=at*box;w.y-=t*26.;w.x+=t*2.;w=mod(w-cam,box)-box*.5+cam;w.y+=5.;vec3 d=normalize(vec3(-.08,1.,0.)*26.+vel*.55);vec3 to=normalize(cameraPosition-w);vec3 s=normalize(cross(d,to));float L=length(cameraPosition-w);vec3 p=w+d*position.y*1.0+s*position.x*(.006+L*.0006);a=(1.-position.y)*smoothstep(1.,4.,L);gl_Position=projectionMatrix*viewMatrix*vec4(p,1.);}',fragmentShader:'varying float a;uniform float op;void main(){gl_FragColor=vec4(.78,.86,.95,a*op);}'}));this.rain=new THREE.Mesh(g,m);this.rain.frustumCulled=false;this.rain.renderOrder=20;this.root.add(this.rain)}
  }
  /** Move the sky with the camera, hide what is far away, run the weather. */
  update(dt,cam,focus,vel){
    this.time+=dt;const D=this.D,m=this.m;this.dome.position.copy(cam.position);this.skyU.time.value=this.time;
    if(m.water.normalMap)m.water.normalMap.offset.set(this.time*.013,this.time*.021);
    const v=this.view+110;for(const c of this.chunks)c.g.visible=(c.x-cam.position.x)**2+(c.z-cam.position.z)**2<v*v;
    if(this.light.castShadow){const f=V.set(Math.round(focus.x/4)*4,Math.round(focus.y),Math.round(focus.z/4)*4);this.light.target.position.copy(f);this.light.position.copy(f).addScaledVector(this.sun,150);this.light.target.updateMatrixWorld()}
    if(this.turbines)for(const t of this.turbines)t.rotation.z+=dt*.8;
    if(this.train){const T=this.T,P={};this.train.forEach((g,k)=>{const s=((this.time*24-k*18)%T.len+T.len)%T.len;place(T,s,0,P);g.position.set(P.x,P.y+9.9,P.z);g.rotation.y=Math.atan2(P.tx,P.tz)})}
    if(this.rain){const u=this.rainU;u.t.value=this.time;u.cam.value.copy(cam.position);u.vel.value.copy(vel||V.set(0,0,0))}
    if(D.storm||!D.look&&(D.id==='flood'||D.id==='mile')){this.flash=Math.max(0,this.flash-dt*3.2);if(Math.random()<dt*.09){this.flash=1;this.thunder=.6+Math.random()*1.8}this.skyU.flash.value=this.flash*(Math.random()*.4+.6)*.8;this.hemi.intensity=D.amb*(this.q.pbr?.75:2.1)*(1+this.flash*1.6);if(this.thunder>0&&(this.thunder-=dt)<=0)this.onThunder&&this.onThunder()}
  }
  dispose(){this.scene.remove(this.root);for(const o of this.own)o.dispose();if(this.env)this.env.dispose();this.scene.environment=null}
}

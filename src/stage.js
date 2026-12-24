// The 3D side of a race: takes a Race from sim.js and shows it.
import * as THREE from 'three';
import {World} from './world.js';import {CarModel,trafficGeometry,TRAFFIC_COL,carMaterials,softDot} from './car.js';import {Particles} from './view.js';import {clamp,lerp,damp} from './util.js';import {place} from './track.js';
const M4=new THREE.Matrix4(),Qt=new THREE.Quaternion(),Eu=new THREE.Euler(0,0,0,'YXZ'),V1=new THREE.Vector3(),ONE=new THREE.Vector3(1,1,1),Pp={};
export class Stage{
  constructor(view,D,T){this.view=view;this.q=view.q;this.D=D;this.T=T;this.scene=new THREE.Scene();this.world=new World(T,D,this.q,this.scene);this.models=[];this.fx=new Particles(this.scene,this.q.fx);this.hit=0;this.blur=0;this.traffic={}}
  *load(){for(const p of this.world.build())yield p*.95;if(this.q.pbr)this.world.envMap(this.view.r);yield 1}
  setRace(R){this.R=R;const q=this.q,sc=this.scene;for(const c of R.cars){const m=new CarModel(c.def,c.look||{},q,c.kind==='me');this.models.push([c,m]);sc.add(m.group)}
    // dark patch under every car
    this.shade=new THREE.InstancedMesh(new THREE.PlaneGeometry(1,1).rotateX(-Math.PI/2),new THREE.MeshBasicMaterial({map:blob(),transparent:true,depthWrite:false,color:'#000',opacity:q.shadow?.62:.8,polygonOffset:true,polygonOffsetFactor:-2,polygonOffsetUnits:-2}),80);this.shade.frustumCulled=false;this.shade.renderOrder=1;sc.add(this.shade);
    const S=carMaterials(q),body=q.pbr?new THREE.MeshStandardMaterial({vertexColors:true,roughness:.4,metalness:.15}):new THREE.MeshLambertMaterial({vertexColors:true});this.tm=body;this.tl=new THREE.MeshBasicMaterial({vertexColors:true,color:new THREE.Color(1,1,1).multiplyScalar(R.D.night>.3||R.D.rain?3:1)});
    const count={};for(const t of R.traffic)count[t.type]=(count[t.type]||0)+1;for(const k in count){const g=trafficGeometry(k),n=Math.min(count[k],26),a=new THREE.InstancedMesh(g.geo,body,n),b=new THREE.InstancedMesh(g.lamps,this.tl,n);a.setColorAt(0,new THREE.Color('#fff'));for(const o of[a,b]){o.frustumCulled=false;o.count=0;sc.add(o)}a.castShadow=q.shadow>0;this.traffic[k]=[a,b,n]}
    if(R.barriers.length){this.blocks=R.barriers.map(b=>{const m=new CarModel({body:'cop'},{},{...q,carDetail:0});place(R.T,b.s,b.d,Pp);m.group.position.set(Pp.x,Pp.y,Pp.z);m.group.rotation.y=Math.atan2(Pp.tx,Pp.tz)+b.yaw;sc.add(m.group);return[b,m]})}
    // headlamp beam of the player's car
    if(this.D.night>.3||this.D.rain){this.beams=R.mine.map(()=>{const b=new THREE.Mesh(new THREE.PlaneGeometry(9,22).rotateX(-Math.PI/2).translate(0,.06,13),new THREE.MeshBasicMaterial({map:beam(),transparent:true,blending:THREE.AdditiveBlending,depthWrite:false,color:new THREE.Color('#fff1d0').multiplyScalar(q.head?.16:.34),polygonOffset:true,polygonOffsetFactor:-2,polygonOffsetUnits:-2}));b.renderOrder=2;sc.add(b);return b});
      if(q.head&&R.mine.length<2){const l=this.spot=new THREE.SpotLight('#ffeccb',90,60,.5,.75,1.35);sc.add(l,l.target)}}
    if(!q.pbr)for(const m of this.models)0;
    R.onEvent=(k,c,v)=>this.event(k,c,v)}
  cam(c){const i=this.R.mine.indexOf(c);return i<0?null:this.view.cams[i]}
  event(k,c,v){const F=this.fx,w=this.cam(c);
    if(k==='wall'||k==='rub'||k==='hit'||k==='crash'){const n=k==='rub'?5:k==='crash'?26:12,sd=c.d>0?1:-1,rx=-(c.tz||0),rz=c.tx||0,x=c.x+(k==='wall'?rx*sd*.9:(c.vx||0)*.03),z=c.z+(k==='wall'?rz*sd*.9:(c.vz||0)*.03);for(let i=0;i<n;i++)F.add(x+(Math.random()-.5),c.y+.3+Math.random()*.5,z+(Math.random()-.5),(c.vx||0)*.6+(Math.random()-.5)*9,1.5+Math.random()*4,(c.vz||0)*.6+(Math.random()-.5)*9,.35+Math.random()*.4,.09,0,[5,2.6,.7],1,1,9);
      if(k==='crash')for(let i=0;i<9;i++)F.add(x,c.y+.6,z,(Math.random()-.5)*5+c.vx*.3,1+Math.random()*2,(Math.random()-.5)*5+c.vz*.3,.9,.8,2.4,[.22,.21,.2],.5);if(w){w.shake=Math.max(w.shake,k==='crash'?1:k==='rub'?.35:clamp((v||5)/14,.3,.9));if(k==='crash')this.hit=1}}
    this.heard&&this.heard(k,c,v)}
  update(dt,t){
    const R=this.R,q=this.q,F=this.fx,D=this.D;let n=0;const put=(x,y,z,yaw,gr,w,l)=>{if(n>=80)return;Eu.set(-Math.atan(gr||0),yaw,0);M4.compose(V1.set(x,y+.035,z),Qt.setFromEuler(Eu),new THREE.Vector3(w*1.35,1,l*1.18));this.shade.setMatrixAt(n++,M4)};
    for(const [c,m] of this.models){if(c.out){if(m.group.visible){m.group.visible=false}continue}m.update(c,dt,t);const me=c.kind==='me',far=me?0:Math.hypot(c.x-R.me?.x,c.z-R.me?.z);m.group.visible=far<this.world.view;put(c.x,c.y,c.z,c.yaw,c.gr,c.W,c.L);if(far>90||dt<=0)continue;
      const s=Math.sin(c.yaw),k=Math.cos(c.yaw),rear=(sd)=>[c.x-s*c.L*.33-k*sd*c.W*.4,c.y+.08,c.z-k*c.L*.33+s*sd*c.W*.4],rate=dt*60*(q.fx/320);
      if(c.drift||(c.stun>0&&c.v>10))for(const sd of[-1,1])if(Math.random()<.75*rate){const p=rear(sd),wet=D.wet>.4;F.add(p[0],p[1],p[2],c.vx*.25+(Math.random()-.5)*2,.5+Math.random(),c.vz*.25+(Math.random()-.5)*2,wet?.55:1.0,.5,wet?2.4:3,wet?[.55,.6,.65]:D.style==='salt'?[.9,.86,.78]:[.62,.62,.62],wet?.22:.26)}
      if((D.wet>.3||D.style==='salt')&&c.v>18)for(const sd of[-1,1])if(Math.random()<.5*rate*clamp(c.v/60,0,1)){const p=rear(sd);F.add(p[0],p[1]+.1,p[2],c.vx*.55+(Math.random()-.5)*2,1+Math.random()*1.6,c.vz*.55+(Math.random()-.5)*2,.5,.3,D.style==='salt'?4:2.6,D.style==='salt'?[.92,.88,.8]:[.6,.65,.7],D.style==='salt'?.22:.13,0,2)}
      if(c.boost&&Math.random()<.6*rate){const x=c.x-s*c.L*.55,z=c.z-k*c.L*.55;F.add(x,c.y+.35,z,c.vx*.7,.2,c.vz*.7,.18,.28,-.6,[.5,1.2,3],.8,1)}
      if(c.scrape&&c.v>9&&Math.random()<.8*rate){const sd=c.d>0?1:-1;F.add(c.x-c.tz*sd*.9,c.y+.4,c.z+c.tx*sd*.9,c.vx*.7+(Math.random()-.5)*4,1+Math.random()*2,c.vz*.7+(Math.random()-.5)*4,.35,.07,0,[5,2.6,.7],1,1,9)}}
    // traffic
    const cnt={};for(const k in this.traffic)cnt[k]=0;const me=R.me||R.cars[0],lim=Math.min(this.world.view,380);
    for(const c of R.traffic){if(c.gone)continue;const g=R.gap(c.s-me.s);if(Math.abs(g)>lim&&R.mine.length<2||Math.abs(g)>lim)continue;const [a,b,max]=this.traffic[c.type];if(cnt[c.type]>=max)continue;place(R.T,c.s,c.d,Pp);const yaw=Math.atan2(Pp.tx,Pp.tz)+(c.dir<0?Math.PI:0)+(c.spinA||0);if(R.mine.length<2&&Math.abs(g)<22&&this.inTheWay(c,yaw,me))continue;Eu.set(-Math.atan(Pp.gr)*c.dir,yaw,c.up>0?c.up*.35*Math.sign(c.hd):0);M4.compose(V1.set(Pp.x,Pp.y+(c.up||0),Pp.z),Qt.setFromEuler(Eu),ONE);const i=cnt[c.type]++;a.setMatrixAt(i,M4);b.setMatrixAt(i,M4);a.setColorAt(i,C.set(c.type==='rick'?['#1f8a4c','#1f8a4c','#e9b20c','#2f6d8a'][c.col%4]:c.type==='bus'?['#c8302a','#1f6f8a','#2f7d4f'][c.col%3]:c.type==='truck'?['#d9542b','#1f6f8a','#c9356b'][c.col%3]:TRAFFIC_COL[c.col]));if(Math.abs(g)<120)put(Pp.x,Pp.y,Pp.z,yaw,0,c.W,c.L)}
    for(const k in this.traffic){const [a,b]=this.traffic[k];a.count=b.count=cnt[k];a.instanceMatrix.needsUpdate=b.instanceMatrix.needsUpdate=true;a.instanceColor.needsUpdate=true}
    if(this.blocks)for(const [b,m] of this.blocks){if(b.hitAway){m.group.position.y+=dt*9;m.group.position.x+=dt*14*(b.d>0?-1:1);m.group.rotation.z+=dt*4;b.fly=(b.fly||0)+dt;if(b.fly>1.4)m.group.visible=false}else m.siren&&(m.siren[0].material.color.setRGB(Math.sin(t*13)>0?6:.2,.05,.05),m.siren[1].material.color.setRGB(.05,.1,Math.sin(t*13)>0?.3:7))}
    if(this.ghost)this.moveGhost(t);
    this.shade.count=n;this.shade.instanceMatrix.needsUpdate=true;
    if(this.beams)R.mine.forEach((c,i)=>{const b=this.beams[i];b.position.set(c.x,c.y,c.z);b.rotation.set(-Math.atan(c.gr||0),c.yaw,0,'YXZ')});
    if(this.spot&&me){const s=Math.sin(me.yaw),k=Math.cos(me.yaw);this.spot.position.set(me.x+s*1.6,me.y+.9,me.z+k*1.6);this.spot.target.position.set(me.x+s*22,me.y+.1+(me.gr||0)*22,me.z+k*22);this.spot.target.updateMatrixWorld()}
    F.update(dt);this.hit=Math.max(0,this.hit-dt*1.8);const top=me?.stats?.top||60;this.blur=damp(this.blur,me?.boost?1.25:clamp((me?.v||0)/top-.72,0,.3)*1.6,5,dt)}
  /** True when a car is between the camera and the player, where it would fill the screen. */
  inTheWay(c,yaw,me){
    const cam=this.view.cams[0].cam.position,s=Math.sin(yaw),k=Math.cos(yaw);
    for(let i=0;i<4;i++){const u=i/5,dx=lerp(cam.x,me.x,u)-Pp.x,dz=lerp(cam.z,me.z,u)-Pp.z;if(Math.abs(dx*s+dz*k)<c.L/2+.9&&Math.abs(dx*k-dz*s)<c.W/2+.5)return true}
    return false}
  /** Your best run: the same car as one flat, see-through colour. */
  setGhost(replay,def,look){
    const m=new CarModel(def,look,{...this.q,shadow:0,carDetail:0});this.ghost=replay;this.ghostPos={};this.ghostCar=m;
    this.ghostMat=new THREE.MeshBasicMaterial({color:'#5fe3d0',transparent:true,opacity:.34,depthWrite:false});
    m.group.traverse(o=>{if(o.isMesh)o.material=this.ghostMat});if(m.glow)m.glow.visible=false;m.group.visible=false;this.scene.add(m.group)}
  moveGhost(t){
    const R=this.R,g=this.ghost.at(R.t,this.ghostPos),m=this.ghostCar,me=R.me,far=Math.hypot(g.x-me.x,g.z-me.z);
    // it fades out when it is on top of you, so it never hides the road
    this.ghostMat.opacity=.34*clamp((far-2.5)/6,0,1);m.group.visible=!g.over&&far>2.6&&far<this.world.view;if(m.group.visible)m.update(g,1/60,t)}
  /** chase: draw from the players' cameras */
  render(dt,shots){const w=this.world,s=shots[0];w.update(dt,s.cam,s.focus||this.R?.me||s.cam.position,s.vel);
    for(const x of shots)x.before=h=>{if(w.pxU)w.pxU.value=h;this.fx.px.value=h;w.dome.position.copy(x.cam.position);if(w.rainU)w.rainU.cam.value.copy(x.cam.position)};
    this.view.draw(this.scene,shots,{blur:shots.length>1?0:this.blur,hit:shots.length>1?0:this.hit,ex:this.D.night>.5?1.12:1,bloom:lerp(.32,.6,this.D.night)})}
  dispose(){this.world.dispose();this.fx.dispose();for(const [,m] of this.models)m.dispose();if(this.ghostCar){this.ghostCar.dispose();this.ghostMat.dispose()}if(this.blocks)for(const [,m] of this.blocks)m.dispose();for(const k in this.traffic)for(const o of this.traffic[k].slice(0,2))o.dispose();this.shade&&this.shade.dispose();this.tm&&this.tm.dispose();this.tl&&this.tl.dispose()}
}
const C=new THREE.Color();let bl,bm;
function blob(){if(bl)return bl;const c=document.createElement('canvas');c.width=c.height=64;const g=c.getContext('2d');g.filter='none';for(let i=0;i<14;i++){g.fillStyle='rgba(255,255,255,.115)';const p=1+i*1.25;g.beginPath();g.roundRect(p,p,64-2*p,64-2*p,18-i);g.fill()}return bl=new THREE.CanvasTexture(c)}
function beam(){if(bm)return bm;const c=document.createElement('canvas');c.width=64;c.height=128;const g=c.getContext('2d'),im=g.createImageData(64,128);for(let y=0;y<128;y++)for(let x=0;x<64;x++){const t=1-y/127,w=.22+.75*(1-t);let a=0;for(const o of[-.16,.16]){const d=((x/63-.5)*2-o*2)/w;a+=Math.exp(-d*d*4)}const v=Math.min(1,a)*Math.sin(Math.min(1,(1-t)*1)*Math.PI)**.8,i=(y*64+x)*4;im.data[i]=im.data[i+1]=im.data[i+2]=255*v;im.data[i+3]=255}g.putImageData(im,0,0);return bm=new THREE.CanvasTexture(c)}

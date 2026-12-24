// Meher's garage: the room behind the menus, with the chosen car on show.
import * as THREE from 'three';
import {CarModel,Buf} from './car.js';import {rng,damp,lerp} from './util.js';
export class Garage{
  constructor(view,canvas){this.view=view;this.active=true;this.scene=new THREE.Scene();this.cam=new THREE.PerspectiveCamera(34,1.7,.1,100);this.yaw=.7;this.drag=0;this.off=0;this.offT=0;this.t=0;this.idle=0;this.build();
    let x=null;canvas.addEventListener('pointerdown',e=>{x=e.clientX});addEventListener('pointermove',e=>{if(x===null||!this.active)return;this.yaw+=(e.clientX-x)*.008;x=e.clientX;this.idle=3});addEventListener('pointerup',()=>x=null);addEventListener('pointercancel',()=>x=null)}
  build(){const s=this.scene,b=new Buf(),g=new Buf(),r=rng(12);
    // floor tiles, painted walls, shutter, shelves, tyres and tools
    for(let x=-9;x<9;x++)for(let z=-9;z<9;z++)b.quad([x,0,z],[x,0,z+1],[x+1,0,z+1],[x+1,0,z],(x+z)%2?'#7d2a20':'#c9b48c');
    const wall=(x,z,ry,w)=>{b.box(w,2,.2,x,1,z,'#0b5f58',ry);b.box(w,.16,.24,x,2.05,z,'#ffc21a',ry);b.box(w,.07,.24,x,2.22,z,'#c8281e',ry);b.box(w,3.4,.2,x,4,z,'#d9c79c',ry)};wall(0,-7,0,18);wall(-8,0,Math.PI/2,16);wall(8,0,Math.PI/2,16);wall(0,8.5,0,18);b.quad([-9,5.4,9],[-9,5.4,-9],[9,5.4,-9],[9,5.4,9],'#3b3026');
    for(let i=0;i<13;i++)b.box(6,.26,.12,-2.2,.18+i*.27,-6.86,i%2?'#a9b0b2':'#8d9598');b.box(6.4,.4,.4,-2.2,3.75,-6.8,'#5a4632');
    for(let k=0;k<3;k++){b.box(4.4,.08,.6,5,1+k*.8,-6.6,'#6b4a2e');for(let i=0;i<9;i++)b.box(.3,r.range(.2,.5),.3,3.2+i*.45,1.24+k*.8,-6.6,r.pick(['#c8281e','#ffc21a','#0b7269','#2d5f9a','#e9dfc6','#e8702a']))}
    for(let k=0;k<4;k++)b.cyl(.42,.42,.24,-6.7,.13+k*.25,-5.4,'#17181b',18);for(let k=0;k<3;k++)b.cyl(.42,.42,.24,-5.7,.13+k*.25,-5.8,'#1d1e22',18);b.box(1.5,1.0,.7,6.6,.5,-3.4,'#c8281e',-.6);b.box(1.55,.06,.75,6.6,1.03,-3.4,'#26282c',-.6);b.box(1.3,1.3,1.3,-6.8,.65,-1.8,'#8a6238',.3);b.box(1.0,.9,1.0,-6.5,.45,.2,'#a9784a',-.2);b.cyl(.35,.35,1,6.9,.5,-.8,'#0b7269',14);
    for(const x of[-3.4,3.4])for(const z of[-3.5,1.5]){b.box(.25,.12,3.6,x,4.9,z,'#22252a');g.box(.13,.05,3.4,x,4.82,z,new THREE.Color(5.5,5.1,4.3))}
    // flower strings
    for(let k=0;k<44;k++){const t=k/43,x=lerp(-7.5,7.5,t);b.box(.13,.13,.13,x,4.7-Math.sin(t*Math.PI)*.8-Math.sin(t*Math.PI*4)**2*.25,-6.6,k%2?'#ff8f1f':'#ffc21a')}
    this.room=[b.geo(),g.geo()];this.dress();
    const L=this.key=new THREE.SpotLight('#fff0d8',62,24,.75,.7,1.7);L.position.set(3.5,5.2,5);L.target.position.set(0,.3,0);s.add(L,L.target);const R=new THREE.SpotLight('#9fd8ff',30,24,.8,.8,1.7);R.position.set(-5,4.4,-4.5);R.target.position.set(0,.4,0);s.add(R,R.target,new THREE.HemisphereLight('#ffe9c8','#4a2a20',.55));
    const cv=document.createElement('canvas');cv.width=cv.height=128;const c=cv.getContext('2d'),q=c.createRadialGradient(64,64,10,64,64,62);q.addColorStop(0,'rgba(0,0,0,.85)');q.addColorStop(.55,'rgba(0,0,0,.6)');q.addColorStop(1,'rgba(0,0,0,0)');c.fillStyle=q;c.fillRect(0,0,128,128);this.sh=new THREE.Mesh(new THREE.PlaneGeometry(1,1).rotateX(-Math.PI/2),new THREE.MeshBasicMaterial({map:new THREE.CanvasTexture(cv),transparent:true,depthWrite:false}));this.sh.position.y=.012;s.add(this.sh)}
  dress(){const s=this.scene,q=this.view.q;if(this.walls)for(const m of this.walls){s.remove(m);m.material.dispose()}const M=q.pbr?new THREE.MeshStandardMaterial({vertexColors:true,roughness:.42,metalness:.05,envMapIntensity:.6}):new THREE.MeshLambertMaterial({vertexColors:true});this.walls=[new THREE.Mesh(this.room[0],M),new THREE.Mesh(this.room[1],new THREE.MeshBasicMaterial({vertexColors:true}))];
    if(this.env)this.env.dispose();this.env=null;s.environment=null;const sh=this.sh;if(this.car)s.remove(this.car.group);if(sh)s.remove(sh);
    if(q.pbr){const e=new THREE.Scene();e.background=new THREE.Color('#2a1f18');const w=[new THREE.Mesh(this.room[0],new THREE.MeshBasicMaterial({vertexColors:true,color:'#777'})),new THREE.Mesh(this.room[1],new THREE.MeshBasicMaterial({vertexColors:true}))];e.add(...w);e.position.y=0;const g=new THREE.Group();g.add(...w);g.position.y=-1;e.add(g);const p=new THREE.PMREMGenerator(this.view.r);this.env=p.fromScene(e,.02,.1,60,{size:Math.max(128,q.env)});p.dispose();s.environment=this.env.texture;s.environmentIntensity=.85}
    s.add(...this.walls);if(sh)s.add(sh)}
  requality(){this.dress();const [d,l]=this.last||[];this.car&&this.car.dispose();this.car=null;this.id=null;if(d)this.show(d,l)}
  show(def,look){this.last=[def,look];const k=def.id+this.view.q.id;if(this.id!==k){if(this.car){this.scene.remove(this.car.group);this.car.dispose()}this.car=new CarModel(def,look,this.view.q,true);this.scene.add(this.car.group);this.id=k;this.t=0;this.sh.scale.set(def.dim[1]*1.55,1,def.dim[0]*1.28)}else this.car.setLook(look,def)}
  focus(x){this.offT=x}
  update(dt){this.t+=dt;this.idle-=dt;if(this.idle<0)this.yaw+=dt*.16;this.off=damp(this.off,this.offT,6,dt);const pop=1-Math.exp(-this.t*7);if(this.car)this.car.update({x:0,y:0,z:0,yaw:0,v:0,steer:-.35,pitch:0,roll:0,gr:0,brake:false,boost:false},dt,this.t);
    const c=this.cam,w=innerWidth/innerHeight,d=(w<1.6?10.6:8.4)*lerp(1.12,1,pop),e=this.yaw;c.position.set(Math.sin(e)*d*.72,1.75,Math.abs(Math.cos(e))*d*.35*Math.sign(Math.cos(e)||1)+Math.cos(e)*d*.45);c.position.x=THREE.MathUtils.clamp(c.position.x,-7.6,7.6);c.position.z=THREE.MathUtils.clamp(c.position.z,-6.6,8);c.lookAt(0,.62,0);c.fov=w<1.6?40:34;
    c.setViewOffset?.(1000,1000/w,this.off*1000*(this.offSign||1),0,1000,1000/w)}
  draw(){const s=this.cam;s.dirty=true;this.view.draw(this.scene,[{cam:s}],{bloom:.35,ex:1.02})}
}

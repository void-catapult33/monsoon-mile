// Camera, drawing, light bloom, particles. One View is used for the race, the garage and the title.
import * as THREE from 'three';
import {clamp,lerp,damp,wrapAng,rng} from './util.js';
import {softDot} from './car.js';
const FS='varying vec2 u;void main(){u=uv;gl_Position=vec4(position.xy,0.,1.);}';
export class View{
  constructor(canvas,q){this.canvas=canvas;this.r=new THREE.WebGLRenderer({canvas,antialias:false,powerPreference:'high-performance',stencil:false});this.r.outputColorSpace=THREE.SRGBColorSpace;this.r.info.autoReset=false;this.res=1;this.setQuality(q);
    this.fsScene=new THREE.Scene();this.fsCam=new THREE.OrthographicCamera(-1,1,1,-1,0,1);this.quad=new THREE.Mesh(new THREE.PlaneGeometry(2,2));this.quad.frustumCulled=false;this.fsScene.add(this.quad);
    const M=(u,f)=>new THREE.ShaderMaterial({uniforms:u,vertexShader:FS,fragmentShader:f,depthTest:false,depthWrite:false});
    this.down=M({t:{value:null},px:{value:new THREE.Vector2()},first:{value:0}},'varying vec2 u;uniform sampler2D t;uniform vec2 px;uniform float first;void main(){vec3 c=texture2D(t,u).rgb*.4;c+=(texture2D(t,u+px).rgb+texture2D(t,u-px).rgb+texture2D(t,u+vec2(px.x,-px.y)).rgb+texture2D(t,u+vec2(-px.x,px.y)).rgb)*.15;if(first>.5){float l=max(c.r,max(c.g,c.b));c=min(c,vec3(9.))*smoothstep(.95,2.1,l);}gl_FragColor=vec4(c,1.);}');
    this.up=M({t:{value:null},px:{value:new THREE.Vector2()}},'varying vec2 u;uniform sampler2D t;uniform vec2 px;void main(){vec3 c=texture2D(t,u).rgb*.25;c+=(texture2D(t,u+vec2(px.x,0.)).rgb+texture2D(t,u-vec2(px.x,0.)).rgb+texture2D(t,u+vec2(0.,px.y)).rgb+texture2D(t,u-vec2(0.,px.y)).rgb)*.125;c+=(texture2D(t,u+px).rgb+texture2D(t,u-px).rgb+texture2D(t,u+vec2(px.x,-px.y)).rgb+texture2D(t,u+vec2(-px.x,px.y)).rgb)*.0625;gl_FragColor=vec4(c,1.);}');this.up.blending=THREE.AdditiveBlending;this.up.transparent=true;
    this.final=M({t:{value:null},b:{value:null},bl:{value:.55},blur:{value:0},vig:{value:.32},ex:{value:1},lift:{value:new THREE.Color(0,0,0)},hit:{value:0},time:{value:0}},`varying vec2 u;uniform sampler2D t,b;uniform float bl,blur,vig,ex,hit,time;uniform vec3 lift;
      vec3 aces(vec3 v){const mat3 A=mat3(.59719,.076,.0284,.35458,.90834,.13383,.04823,.01566,.83777),B=mat3(1.60475,-.10208,-.00327,-.53108,1.10813,-.07276,-.07367,-.00605,1.07602);v=A*v;vec3 a=v*(v+.0245786)-.000090537,c=v*(.983729*v+.4329510)+.238081;return clamp(B*(a/c),0.,1.);}
      void main(){vec2 c=u-vec2(.5,.52);vec3 k=texture2D(t,u).rgb;float d=length(c*vec2(1.25,1.));if(blur>.01){float w=1.;for(int i=1;i<6;i++){float s=1.-float(i)*.022*blur*smoothstep(.12,.7,d);k+=texture2D(t,vec2(.5,.52)+c*s).rgb;w+=1.;}k/=w;}
      k+=texture2D(b,u).rgb*bl;k*=ex/.6;k*=1.-vig*smoothstep(.35,1.05,d);k=aces(k);k=pow(k,vec3(1./2.2));k=mix(k,k*k*(3.-2.*k),.22);k+=lift*(1.-k);k=mix(k,vec3(.55,.05,.03),hit*smoothstep(.3,.95,d)*.6);
      k+=(fract(sin(dot(gl_FragCoord.xy,vec2(12.9,78.2))+time)*43758.5)-.5)/200.;gl_FragColor=vec4(k,1.);}`);
    this.parts=null;this.cams=[new Chase(),new Chase()]}
  setQuality(q){this.q=q;const r=this.r;r.shadowMap.enabled=q.shadow>0;r.shadowMap.type=THREE.PCFShadowMap;r.toneMapping=q.post?THREE.NoToneMapping:THREE.ACESFilmicToneMapping;r.toneMappingExposure=1;this.size(true)}
  size(force){const w=this.canvas.clientWidth||innerWidth,h=this.canvas.clientHeight||innerHeight,q=this.q;let d=Math.min(devicePixelRatio||1,3)*q.scale*this.res;d=Math.min(d,Math.sqrt(q.maxPx/(w*h)));if(!force&&w===this.w&&h===this.h&&d===this.d)return;this.w=w;this.h=h;this.d=d;this.r.setPixelRatio(d);this.r.setSize(w,h,false);this.rt&&this.rt.dispose();this.bl&&this.bl.forEach(t=>t.dispose());this.rt=null;this.bl=null;
    if(q.post){const W=Math.floor(w*d),H=Math.floor(h*d),o={type:THREE.HalfFloatType,depthBuffer:true,samples:q.aa};this.rt=new THREE.WebGLRenderTarget(W,H,o);this.bl=[];for(let i=1;i<=(q.aa?5:4);i++)this.bl.push(new THREE.WebGLRenderTarget(Math.max(2,W>>i),Math.max(2,H>>i),{type:THREE.HalfFloatType,depthBuffer:false}))}}
  pass(mat,to){this.quad.material=mat;this.r.setRenderTarget(to);this.r.render(this.fsScene,this.fsCam)}
  /** shots: [{cam, view:[x,y,w,h] as shares}] */
  draw(scene,shots,fx={}){
    this.size();const r=this.r,q=this.q,out=q.post?this.rt:null;r.info.reset();r.setRenderTarget(out);const many=shots.length>1;r.autoClear=!many;const W=out?out.width:this.w,H=out?out.height:this.h;
    if(many){r.setScissorTest(false);r.clear()}
    for(const s of shots){const [x,y,w,h]=s.view||[0,0,1,1],a=(w*this.w)/(h*this.h);if(s.cam.aspect!==a||s.cam.dirty){s.cam.aspect=a;s.cam.dirty=false}s.cam.updateProjectionMatrix();if(s.before)s.before(h*H/(2*Math.tan(s.cam.fov*Math.PI/360)));
      if(many){if(out){out.viewport.set(x*W,y*H,w*W,h*H);out.scissor.set(x*W,y*H,w*W,h*H);out.scissorTest=true}else{r.setViewport(x*W,y*H,w*W,h*H);r.setScissor(x*W,y*H,w*W,h*H);r.setScissorTest(true)}r.setRenderTarget(out)}
      r.render(scene,s.cam)}
    if(many){if(out){out.viewport.set(0,0,W,H);out.scissor.set(0,0,W,H);out.scissorTest=false}else{r.setViewport(0,0,W,H);r.setScissorTest(false)}}r.autoClear=true;
    if(q.post){const b=this.bl;let src=this.rt;b.forEach((t,i)=>{this.down.uniforms.t.value=src.texture;this.down.uniforms.px.value.set(1/src.width,1/src.height);this.down.uniforms.first.value=i?0:1;this.pass(this.down,t);src=t});r.autoClear=false;for(let i=b.length-1;i>0;i--){this.up.uniforms.t.value=b[i].texture;this.up.uniforms.px.value.set(1/b[i].width,1/b[i].height);this.pass(this.up,b[i-1])}r.autoClear=true;
      const u=this.final.uniforms;u.t.value=this.rt.texture;u.b.value=b[0].texture;u.blur.value=q.aa?(fx.blur||0):(fx.blur||0)*.7;u.ex.value=fx.ex||1;u.hit.value=fx.hit||0;u.bl.value=fx.bloom||.5;u.time.value=(performance.now()/1000)%60;this.pass(this.final,null)}
  }
}
/** The chase camera. It trails the car, widens with speed and shakes on impact. */
export class Chase{
  constructor(){this.cam=new THREE.PerspectiveCamera(62,1.7,.3,2400);this.yaw=0;this.shake=0;this.fov=62;this.mode=0;this.y=0;this.pull=0;this.first=true}
  snap(){this.first=true}
  update(c,dt,o={}){
    const v=Math.max(0,c.v),sp=clamp(v/80,0,1),target=c.yaw+(c.drift?-(c.slip||0)*.55:-(c.slip||0)*.3);if(this.first){this.yaw=c.yaw;this.y=c.y;this.first=false;this.pull=0}
    this.yaw+=wrapAng(target-this.yaw)*(1-Math.exp(-(5.5+sp*3)*dt));this.y=damp(this.y,c.y,14,dt);this.pull=damp(this.pull,(c.boost?1.1:0)+sp*.5-(c.brake?.8:0),3,dt);this.shake=Math.max(0,this.shake-dt*2.2);
    const m=this.mode,tall=o.tall||0,dist=(m===1?7.8:m===2?-.4:5.7)+this.pull*(m===2?0:1)+tall*1.6,h=(m===1?3.0:m===2?.98:2.05)+tall*.5,sh=this.shake*this.shake*.16+(c.boost?.012:0)+sp*sp*.007,t=performance.now()*.001,jx=(Math.sin(t*61)+Math.sin(t*37))*.5*sh,jy=(Math.sin(t*53+1)+Math.sin(t*71))*.5*sh,s=Math.sin(this.yaw),k=Math.cos(this.yaw),g=c.gr||0,cam=this.cam;
    cam.position.set(c.x-s*dist+k*jx,this.y+h-g*dist*(m===2?0:.75)+jy,c.z-k*dist-s*jx);const ah=m===2?20:7.5;cam.lookAt(c.x+s*ah,this.y+(m===2?.9:1.02)+g*ah*.85+jy,c.z+k*ah);cam.rotateZ((c.roll||0)*.35);
    this.fov=damp(this.fov,58+sp*15+(c.boost?9:0)+tall*8,4,dt);cam.fov=this.fov}
}
/** Smoke, spray, sparks and dust in one draw call. */
export class Particles{
  constructor(scene,n){this.n=n;this.i=0;this.scene=scene;const g=this.g=new THREE.BufferGeometry();this.p=new Float32Array(n*3);this.c=new Float32Array(n*4);this.s=new Float32Array(n);this.v=new Float32Array(n*3);this.l=new Float32Array(n);this.m=new Float32Array(n);this.gr=new Float32Array(n);this.gy=new Float32Array(n);this.a=new Float32Array(n);
    g.setAttribute('position',new THREE.BufferAttribute(this.p,3).setUsage(THREE.DynamicDrawUsage));g.setAttribute('col',new THREE.BufferAttribute(this.c,4).setUsage(THREE.DynamicDrawUsage));g.setAttribute('size',new THREE.BufferAttribute(this.s,1).setUsage(THREE.DynamicDrawUsage));
    this.px={value:500};this.mat=new THREE.ShaderMaterial({transparent:true,depthWrite:false,blending:THREE.CustomBlending,blendSrc:THREE.OneFactor,blendDst:THREE.OneMinusSrcAlphaFactor,uniforms:{map:{value:softDot()},px:this.px},vertexShader:'attribute vec4 col;attribute float size;varying vec4 c;uniform float px;void main(){c=col;vec4 m=modelViewMatrix*vec4(position,1.);gl_Position=projectionMatrix*m;gl_PointSize=clamp(size*px/max(.4,-m.z),0.,400.);if(col.a<=0.&&col.r<=0.)gl_Position=vec4(2.,2.,2.,1.);}',fragmentShader:'varying vec4 c;uniform sampler2D map;void main(){float k=texture2D(map,gl_PointCoord).a;gl_FragColor=vec4(c.rgb*k,c.a*k);\n#include <tonemapping_fragment>\n#include <colorspace_fragment>\n}'});this.o=new THREE.Points(g,this.mat);this.o.frustumCulled=false;this.o.renderOrder=15;scene.add(this.o)}
  /** glow 1 = light that adds up, 0 = solid smoke */
  add(x,y,z,vx,vy,vz,life,size,grow,col,alpha,glow=0,fall=0){const i=this.i;this.i=(i+1)%this.n;this.p.set([x,y,z],i*3);this.v.set([vx,vy,vz],i*3);this.l[i]=this.m[i]=life;this.s[i]=size;this.gr[i]=grow;this.a[i]=alpha;this.gy[i]=fall;this.c[i*4]=col[0];this.c[i*4+1]=col[1];this.c[i*4+2]=col[2];this.c[i*4+3]=glow?0:1;this.k=this.k||new Float32Array(this.n*4);this.k.set([col[0],col[1],col[2],glow?0:1],i*4)}
  update(dt){for(let i=0;i<this.n;i++){if(this.l[i]<=0)continue;this.l[i]-=dt;const j=i*3,f=Math.max(0,this.l[i]/this.m[i]);this.p[j]+=this.v[j]*dt;this.p[j+1]+=this.v[j+1]*dt;this.p[j+2]+=this.v[j+2]*dt;this.v[j+1]-=this.gy[i]*dt;const d=Math.exp(-1.6*dt);this.v[j]*=d;this.v[j+2]*=d;this.s[i]+=this.gr[i]*dt;const a=this.a[i]*f*Math.min(1,(1-f)*8+.25);for(let k=0;k<4;k++)this.c[i*4+k]=this.k[i*4+k]*a;if(f<=0)this.c.fill(0,i*4,i*4+4)}
    for(const k of['position','col','size'])this.g.attributes[k].needsUpdate=true}
  dispose(){this.scene.remove(this.o);this.g.dispose();this.mat.dispose()}
}

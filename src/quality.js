// Graphics levels, and the choice of one for this phone.
export const LEVELS={
 low:   {id:'low',   name:'Low',   pbr:false,clearcoat:false,shadow:0,   scale:.72,maxPx:900e3, aa:0,bloom:false,post:false,view:330,carDetail:0,tex:256, traffic:.7, drops:350, fx:90,  grass:0,  env:64, streaks:false,head:false,dens:.55},
 medium:{id:'medium',name:'Medium',pbr:true, clearcoat:false,shadow:0,   scale:.85,maxPx:1.4e6, aa:0,bloom:true, post:true, view:480,carDetail:0,tex:512, traffic:1,  drops:700, fx:180, grass:.5, env:128,streaks:true, head:false,dens:.8},
 high:  {id:'high',  name:'High',  pbr:true, clearcoat:true, shadow:1024,scale:1,  maxPx:2.2e6, aa:4,bloom:true, post:true, view:650,carDetail:1,tex:1024,traffic:1,  drops:1300,fx:320, grass:1,  env:256,streaks:true, head:true, dens:1},
 ultra: {id:'ultra', name:'Ultra', pbr:true, clearcoat:true, shadow:2048,scale:1.35,maxPx:3.6e6,aa:4,bloom:true, post:true, view:900,carDetail:1,tex:1024,traffic:1,  drops:2200,fx:520, grass:1.6,env:256,streaks:true, head:true, dens:1.15},
};
export const ORDER=['low','medium','high','ultra'];
/** Guess from the graphics chip's name, memory and cores. The game then corrects itself while you race. */
export function guess(gl){
  let n='';try{const e=gl.getExtension('WEBGL_debug_renderer_info');n=String(gl.getParameter(e?e.UNMASKED_RENDERER_WEBGL:gl.RENDERER))}catch(e){}
  const mem=navigator.deviceMemory||4,cores=navigator.hardwareConcurrency||4;let lv='medium',m;
  if(/swiftshader|llvmpipe|software|basic render/i.test(n))lv='low';
  else if((m=/adreno[^0-9]*(\d{3,4})/i.exec(n))){const g=+m[1];lv=g>=830&&g<1000||g>=740&&g<800?'ultra':g>=725||g>=650&&g<700?'high':g>=612?'medium':'low'}
  else if((m=/immortalis[^0-9]*(\d+)/i.exec(n)))lv='ultra';
  else if((m=/mali-g(\d+)/i.exec(n))){const g=+m[1];lv=g>=715&&g<1000||g===78||g===77?'high':g===76||g===72||g===615||g===610||g===68||g===57?'medium':'low'}
  else if(/xclipse/i.test(n))lv='high';
  else if(/apple/i.test(n))lv='high';
  else if(/nvidia|geforce|radeon|rtx|arc/i.test(n))lv='ultra';
  else if(/intel/i.test(n))lv='high';
  else if(/mali-t|mali-4|powervr|videocore/i.test(n))lv='low';
  if(mem<=2)lv='low';else if(mem<=3&&lv!=='low')lv='medium';if(cores<=4&&lv==='ultra')lv='high';
  return {level:lv,gpu:n};
}

(function(root,factory){
 'use strict';const m=factory();if(typeof module==='object'&&module.exports)module.exports=m;else root.DolphinModel=m;
})(globalThis,()=>{
 'use strict';
 const phases=Object.freeze({plus:Object.freeze([90,-90,120]),minus:Object.freeze([-90,90,-120])});
 const rad=x=>x*Math.PI/180;
 const quant=x=>Math.abs(x)<1e-10?0:Number(x.toFixed(5));
 function amplitudes(reference,enabled){
  return Object.fromEntries(Object.entries(phases).map(([k,p])=>[k,p.map((x,i)=>enabled?quant(Math.cos(rad(x-reference[i]))):0)]));
 }
 function point(sign,t,a){
  if(t===0)return [0,0,0];
  const w=t*Math.PI*5,q=Math.min(t*6,1);
  // A branch coordinate spreads the two sides. The displayed per-axis oscillations retain sign.
  return [sign*2.7*t+.40*q*a[0]*Math.sin(w),.82*q*a[1]*Math.sin(w+Math.PI/2),.82*q*a[2]*Math.sin(w)];
 }
 function projection([x,y,z],yaw,pitch){
  const u=Math.cos(yaw)*x-Math.sin(yaw)*z,d=Math.sin(yaw)*x+Math.cos(yaw)*z;
  return [u,Math.cos(pitch)*y-Math.sin(pitch)*d,Math.sin(pitch)*y+Math.cos(pitch)*d];
 }
 return Object.freeze({phases,amplitudes,point,projection});
});

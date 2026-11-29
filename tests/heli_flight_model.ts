// Apply identical helicopter inputs at several time steps and compare position and speed.
import {newHeli,stepHeli,hoverOk,HELI} from '../src/heliSim';
function run(fps:number){
  const s=newHeli(0,1.145,0), dt=1/fps; const t=(sec:number,inp:any,g=1.145)=>{for(let i=0;i<sec*fps;i++)stepHeli(s,inp,dt,g);};
  s.engine=true; t(4,{fwd:0,yaw:0,climb:0}); const rpm4=s.rpm; t(6,{fwd:0,yaw:0,climb:0});
  const rpm10=s.rpm, yGround=s.y;
  t(5,{fwd:0,yaw:0,climb:1});           // climb ~5 s
  const climbed=s.y; t(4,{fwd:0,yaw:0,climb:0}); const holdY1=s.y; t(6,{fwd:0,yaw:0,climb:0}); const drift=Math.abs(s.y-holdY1);
  t(8,{fwd:1,yaw:0,climb:0}); const cruise=Math.hypot(s.vx,s.vz); const dist=Math.hypot(s.x,s.z); t(3,{fwd:0,yaw:0,climb:0}); const stop=Math.hypot(s.vx,s.vz);
  t(6,{fwd:0,yaw:0,climb:-1});          // descend
  return {rpm4:+rpm4.toFixed(2),rpm10:+rpm10.toFixed(2),gnd:yGround,climbed:+climbed.toFixed(1),holdDrift:+drift.toFixed(3),cruise:+cruise.toFixed(1),dist:+dist.toFixed(0),stopSpeed:+stop.toFixed(2),finalY:+s.y.toFixed(2),touchVy:+s.touchVy.toFixed(2),onGround:s.onGround};
}
const a=run(30),b=run(60),c=run(120);
console.log('30fps',JSON.stringify(a));console.log('60fps',JSON.stringify(b));console.log('120fps',JSON.stringify(c));
// no lift before the rotor is up
const s=newHeli(0,1.145,0);s.engine=false;for(let i=0;i<300;i++)stepHeli(s,{fwd:0,yaw:0,climb:1},1/60,1.145);console.log('engine off + full climb -> y',s.y.toFixed(2),'(stays on the ground)');
// hover test
const h=newHeli(10,20,10);h.rpm=1;h.engine=true;console.log('hover ok at roof:',JSON.stringify(hoverOk(h,10.5,10,8)),' too low:',JSON.stringify(hoverOk(newHeli(10,12,10),10,10,8)));

// Compare straight travel, turning and reversing in the trailer simulation.
import {RIG,initTrailer,stepTrailer,hitchPoint,foldAngle,trailerCorners,truckCorners} from '../src/trailerSim';
import {cornersInsideRect,hitObstacle} from '../src/geometry2d';
// simulate: bicycle-model truck, fixed 1/120 s
function run(label:string,speedFn:(t:number)=>number,steerFn:(t:number)=>number,T:number,hz=120){
  let px=0,pz=0,h=0; const s=initTrailer(px,pz,h); const dt=1/hz; let maxFold=0;
  for(let t=0;t<T;t+=dt){
    const v=speedFn(t),sa=steerFn(t);
    const H0=hitchPoint(px,pz,h);
    h+=v/4.4*Math.tan(sa)*dt; px+=-Math.sin(h)*v*dt; pz+=-Math.cos(h)*v*dt;
    const H1=hitchPoint(px,pz,h); stepTrailer(s,H1[0]-H0[0],H1[1]-H0[1],H1[0],H1[1]);
    maxFold=Math.max(maxFold,Math.abs(foldAngle(h,s)));
  }
  console.log(label,'truck',px.toFixed(2),pz.toFixed(2),'h',h.toFixed(2),'fold',foldAngle(h,s).toFixed(3),'maxFold',maxFold.toFixed(2),'axleDist',Math.hypot(s.ax-hitchPoint(px,pz,h)[0],s.az-hitchPoint(px,pz,h)[1]).toFixed(3));
  return {px,pz,h,s};
}
run('straight 30m',()=>5,()=>0,6);
run('left turn 8s @4m/s',()=>4,()=>0.4,8);
// tracking: during a turn the trailer rear cuts inside (off-tracking)
run('reverse straight',()=>-2,()=>0,6);
run('reverse w/ steer (jackknife test)',()=>-2.5,()=>0.5,12);
// 30 vs 60 fps determinism
const a=run('turn 60fps',()=>4,()=>0.35,6,60), b=run('turn 120fps',()=>4,()=>0.35,6,120);
console.log('fps diff fold',Math.abs(foldAngle(a.h,a.s)-foldAngle(b.h,b.s)).toFixed(4));

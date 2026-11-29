// Explore steering corrections for reversing an articulated trailer into a marked bay.
import {RIG,initTrailer,stepTrailer,hitchPoint,foldAngle} from '../src/trailerSim';
import {cornersInsideRect} from '../src/geometry2d';
import {trailerCorners} from '../src/trailerSim';
const bay={minx:84.4,maxx:89.6,minz:-92,maxz:-74};
function run(so:number,si:number,ko:number,ka:number,kf:number,x0:number){
  let px=x0,pz=-52,h=Math.PI; const s=initTrailer(px,pz,h); const dt=1/120; let steer=0;
  for(let t=0;t<45;t+=dt){
    const err=s.ax-87, trAng=Math.atan2(s.ux,s.uz);
    const angDes=Math.max(-.35,Math.min(.35,so*ko*err));
    const foldDes=Math.max(-.6,Math.min(.6,si*ka*(angDes-trAng)));
    const fold=foldAngle(h,s);
    const cmd=Math.max(-1,Math.min(1,kf*(foldDes-fold)*si));
    steer+=(cmd*0.55-steer)*(1-Math.exp(-9*dt));
    const v=-2.2,H0=hitchPoint(px,pz,h);
    h+=v/4.4*Math.tan(steer)*dt; px+=-Math.sin(h)*v*dt; pz+=-Math.cos(h)*v*dt;
    const H1=hitchPoint(px,pz,h); stepTrailer(s,H1[0]-H0[0],H1[1]-H0[1],H1[0],H1[1]);
    if(Math.abs(foldAngle(h,s))>RIG.maxFold)return null;
    if(cornersInsideRect(trailerCorners(s),bay,.12)&&Math.abs(s.ux)<.14)return {t:+t.toFixed(1),ax:+s.ax.toFixed(2),az:+s.az.toFixed(1)};
  }
  return null;
}
let found=0;
for(const so of [1,-1]) for(const si of [1,-1]) for(const ko of [.05,.1,.2]) for(const ka of [.5,1,2,4]) for(const kf of [1,3,6]){
  const rs=[86.2,88.4,87.9,86].map(x0=>run(so,si,ko,ka,kf,x0));
  if(rs.every(r=>r)){found++; if(found<=3)console.log('ALL OK',so,si,ko,ka,kf,JSON.stringify(rs));}
}
console.log('combos that park from all four offsets:',found);

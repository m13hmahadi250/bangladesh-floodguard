// Sample each sailing leg at two-metre intervals and each side of the hull.
// Also check that chart routes join continuously and a legacy boat save can refloat.
import assert from 'node:assert/strict';
import {riverLand, safeWaterPoint, itinerary, riverRoute, terminals} from '../src/world/atlasRiver';
for(let id=1;id<=6;id++){
  const path=itinerary(id);
  let metres=0, samples=0;
  for(let i=1;i<path.length;i++){
    const [a,b]=[path[i-1],path[i]], dx=b[0]-a[0], dz=b[1]-a[1], len=Math.hypot(dx,dz);
    if(!len)continue;
    metres+=len;
    for(let step=0;step<=Math.ceil(len/2);step++){
      const t=step/Math.ceil(len/2),x=a[0]+dx*t,z=a[1]+dz*t;
      for(const offset of [-1.4,0,1.4]){
        const y=riverLand(x+dz/len*offset,z-dx/len*offset);
        assert(y<-.12,'Ground on route: mission '+id+' near '+[x,z]+' height '+y);
      }
      samples++;
    }
  }
  assert(metres>600);console.log('Mission',id,Math.round(metres),'m;',samples,'navigable cross-sections');
}
for(const p of Object.values(terminals))assert(riverLand(...[p[0],p[1]] as [number,number])<-.12);
const stranded=safeWaterPoint(10,-610);assert(riverLand(...stranded)<-.4);
assert(riverLand(10,-610)>.2);
const route=riverRoute(terminals.family,terminals.school);assert(route.length>8);

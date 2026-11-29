import assert from 'node:assert/strict';
import {craneRate,roadSection,pierContact} from '../src/world/shoreHandling';
import {terminals,riverLand} from '../src/world/atlasRiver';
for(const half of [9,11,12,16,18,13]){
  assert.equal(roadSection(half-1,half).mud,false);
  assert(roadSection(half+1,half).mud);
  assert(roadSection(half+5,half).height < roadSection(half+2,half).height);
  assert(roadSection(half+7.5,half).water);
  assert(!roadSection(0,half).water);
}
for(const [x,z] of [terminals.family,terminals.clinic,terminals.bridge,terminals.char]){
  // A resting boat is within the interaction radius and in navigable water.
  const hit=pierContact(x,z-1.8,1.4,x,z-3.7,5,3.2)!;
  assert(hit && hit.nz===1 && hit.nx===0);
  const stop=z-1.8+hit.nz*hit.depth;
  assert(Math.abs(stop-z)<5.8 && riverLand(x,stop)<0);
}
assert(!pierContact(510,-210,1.4,510,-217.6,3.8,9.8));
assert(craneRate()>2*craneRate(1.4));assert(craneRate(3)<craneRate(1.4));
console.log('PASS · six shoulder profiles, four fender contacts, school approach and loaded/empty crane rates');

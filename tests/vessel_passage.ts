import assert from 'node:assert/strict';
import {cargoChannel,riverLand,terminals} from '../src/world/atlasRiver';
import {createCargoShip} from '../src/graphics/ship';
import {Box3} from 'three';

// Test the charted heavy-ship route at hull beam and ensure the deck register
// used by the crane still puts its pallet slots inside the finished ship.
let length=0;
for(let i=1;i<cargoChannel.length;i++){
  const [[x,z],[xx,zz]]=cargoChannel.slice(i-1,i+1);
  const dx=xx-x,dz=zz-z,d=Math.hypot(dx,dz);
  length+=d;
  for(let step=0;step<=Math.ceil(d);step++){
    const t=step/Math.ceil(d);
    for(const side of [-4.25,0,4.25])assert.ok(riverLand(x+t*dx+side*dz/d,z+t*dz-side*dx/d)<-.12,JSON.stringify([i,x+t*dx,z+t*dz,side]));
  }
}
assert.deepEqual(cargoChannel.at(-1),terminals.anchor);
assert.ok(length/6.6>=60 && length/6.6<=120);
const rig=createCargoShip(),bounds=new Box3().setFromObject(rig.root);
for(const z of [...rig.slotZ,rig.cradleZ])assert.ok(z>bounds.min.z && z<bounds.max.z);
console.log('Cargo channel',length.toFixed(0),'m;', (length/6.6).toFixed(0),'s at cruise; hull clearance and deck slots passed.');

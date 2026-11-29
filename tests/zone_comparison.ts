import assert from 'node:assert/strict';
import {exposure,surveyCurrent,steeringGain,passengerDraft} from '../src/world/waterZones';
import {sampleWaterHeight} from '../src/graphics/waterAndEffects';
for(const [x,z] of [[87,-108],[37,-245],[360,-345]]){
  let sq=0,pitch=0,roll=0;
  for(let k=0;k<600;k++){
    const h=(a:number,b:number)=>sampleWaterHeight(a,b,k/60);
    sq+=h(x,z)**2;
    pitch+=Math.atan2(h(x,z-2.2)-h(x,z+2.2),4.4)**2;
    roll+=Math.atan2(h(x+1.05,z)-h(x-1.05,z),2.1)**2;
  }
  console.log(x,z,'height RMS m',Math.sqrt(sq/600).toFixed(3),'pitch/roll RMS degrees',...[pitch,roll].map(v=>(Math.sqrt(v/600)*180/Math.PI).toFixed(2)),surveyCurrent(x,z,{x:0,z:0}));
}
assert(exposure(87,-108)<exposure(37,-245)&&exposure(37,-245)<exposure(360,-345));
for(const n of [0,2,4])console.log(n,'passengers',passengerDraft(n),'m extra draft',steeringGain(n).toFixed(3),'steering gain');
assert(steeringGain(0)>steeringGain(2)&&steeringGain(2)>steeringGain(4));

// Sample the two return approaches from the family landing to the main river.
import {riverLand,type Point} from '../src/world/atlasRiver';
const fork:Point=[150,-330];
const branches:Point[][]=[
  [[-153,-349],[-149,-309],[-113,-293],[-74,-275],[-53,-237],[-8,-227],[37,-245],[87,-230],fork],
  [[-153,-349],[-126,-335],[-101,-350],[-81,-385],[-27,-393],[26,-367],[66,-359],[111,-376],fork]
];
for(const branch of branches){
  let distance=0;
  for(let i=1;i<branch.length;i++){
    const [x,z]=branch[i-1],[a,b]=branch[i],len=Math.hypot(a-x,b-z);distance+=len;
    for(let k=0;k<=Math.ceil(len);k++){
      const t=k/Math.ceil(len);
      for(const offset of [-1.4,0,1.4])assert(riverLand(x+t*(a-x)+offset*(b-z)/len,z+t*(b-z)-offset*(a-x)/len)<-.12);
    }
  }
  console.log('Branch clearance passed',distance.toFixed(1),'m');
}

// Sweep crane load footprints past dock geometry to measure the smallest clearance.
import {obb,hitObstacle,Obstacle} from '../src/geometry2d';
// crane obstacles exactly as built in relief.ts (legs x=87±5.9 at z=-66, booth at 98.2,-68.4)
const obs:Obstacle[]=[];
for(const sx of [-1,1]){const lx=87+sx*5.9;obs.push({name:'crane leg',minx:lx-.65,maxx:lx+.65,minz:-66-.65,maxz:-66+.65,miny:1.1,maxy:11.9});}
obs.push({name:'crane booth',minx:96.7,maxx:99.7,minz:-69.9,maxz:-66.9,miny:1.1,maxy:4});
obs.push({name:'bay end kerb',minx:87-2.6-.7,maxx:87+2.6+.7,minz:-93.3,maxz:-92.5,miny:1.1,maxy:1.7});
for(const sx of [-1,1])obs.push({name:'bay kerb post',minx:87+sx*2.95-.3,maxx:87+sx*2.95+.3,minz:-92.6,maxz:-92,miny:1.1,maxy:2});
// widest launch (RIB/pontoon ~2.9 m beam at scale 1.25) on the longest trailer, mis-parked up to 1.0 m sideways and 4° skewed
const boats=[{n:'standard launch ×1.25',hx:1.45*1.25,hz:2.55*1.25},{n:'standard launch ×1.0',hx:1.45,hz:2.55}];
let worst=1e9,fails=0,tests=0;const byName:Record<string,number>={},maxY:Record<string,number>={};
for(const b of boats){
  for(let dx=-1.2;dx<=1.2;dx+=.2)for(const yaw of [-.07,0,.07])for(let z=-112;z<=-70;z+=.5)for(let y=0.1;y<=9;y+=.5){
    tests++;
    const c=obb(87+dx,z,-Math.sin(yaw),-Math.cos(yaw),b.hz,b.hz,b.hx);
    const h=hitObstacle(c,y,y+2.3*(b.hx>2?1.25:1),obs,.12);
    if(h){fails++;byName[h.name]=(byName[h.name]||0)+1;maxY[h.name]=Math.max(maxY[h.name]||0,y);}
  }
}
// clearance to legs (closest approach of the swept hull envelope)
const hullHalf=1.45*1.25+1.2*0+1.0; // + 1 m sideways mis-park
console.log('sweeps:',tests,'collisions:',fails,'| widest hull half-width incl. 1.0 m offset =',hullHalf.toFixed(2),'m vs inner leg face at',(5.9-.65).toFixed(2),'m  => clearance',((5.9-.65)-hullHalf).toFixed(2),'m');
console.log(JSON.stringify(byName),'highest hit y per obstacle',JSON.stringify(maxY));

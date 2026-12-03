// One indexed surface supplies the wet sand, banks and raised fields. The same
// survey is sampled by boat contact and the paper chart so both banks are visible.
import {plantRice} from './paddy';
import * as T from 'three';
import { riverLand, terminals } from '../world/atlasRiver';
import { tropicalGrove } from './riverArt';
import type { TreePlacement } from '../world/mapData';

export function addAtlasLandscape(scene:T.Scene, bark:T.MeshStandardMaterial) {
  const geometry=new T.PlaneGeometry(1152,824,288,206);
  geometry.rotateX(-Math.PI/2); geometry.translate(160,0,-492);
  const pos=geometry.getAttribute('position');
  const colors:number[]=[];
  const depths=new Uint8Array(pos.count);
  const wet=new T.Color('#917a5c'), grass=new T.Color('#899250'), hedge=new T.Color('#657c45'), color=new T.Color();
  for(let i=0;i<pos.count;i++){
    const x=pos.getX(i), z=pos.getZ(i), y=riverLand(x,z);
    pos.setY(i,y);
    depths[i]=Math.round(255*Math.max(0,Math.min(1,(y+3)/3)));
    color.copy(wet).lerp(grass,T.MathUtils.smoothstep(y,0.1,1.6));
    const field=Math.sin(x*.041+Math.sin(z*.04))*.5+.5;
    color.lerp(hedge,field*T.MathUtils.smoothstep(y,.8,2.2)*.85);
    color.multiplyScalar(.97+.025*Math.cos(x*.6+z*.2));
    colors.push(color.r,color.g,color.b);
  }
  geometry.setAttribute('color',new T.Float32BufferAttribute(colors,3));geometry.computeVertexNormals();
  const land=new T.Mesh(geometry,new T.MeshStandardMaterial({vertexColors:true,roughness:1}));
  land.receiveShadow=true;scene.add(land);
  // Cluster riverside species at their sampled soil elevations. Geometry is
  // instanced per spatial tile so hundreds of plants share only a few draws.
  const bands=new Map<string,(TreePlacement & {soilY:number})[]>();
  let seed=7851;
  const random=()=>{seed=(Math.imul(1664525,seed)+1013904223)>>>0;return seed/4294967296;};
  const terraces:T.Vector3[]=[];
  for(let i=0;i<1200;i++){
    const x=-300+random()*995,z=-120-random()*635,y=riverLand(x,z);
    if(y<1.25 || Object.values(terminals).some(p=>Math.hypot(p[0]-x,p[1]-z)<28) ||
        [[285,-640],[-60,-560]].some(p=>Math.hypot(p[0]-x,p[1]-z)<32))continue;
    const shore=y<2.6; if(!shore && random()>.30)continue;
    if(shore && i%3===0)terraces.push(new T.Vector3(x,y,z));
    const band=Math.floor(x/144)+","+Math.floor(z/144), list=bands.get(band)??[];
    const k=random();
    list.push({x,z,soilY:y-.12,kind:k<.36?'coconut':k<.68?'banana':'mango',scale:.79+random()*.55,rotationY:random()*6.28});
    bands.set(band,list);
  }
  for(const plants of bands.values()){
    const grove=tropicalGrove(plants);
    grove.traverse(node=>{
      if(node instanceof T.Mesh && node.material?.userData?.pbrRole==='bark') node.material=bark;
    });
    scene.add(grove);
  }
  // One byte per terrain vertex. Water reads the same elevations used by the bank mesh.
  const chart=new T.DataTexture(depths,289,207,T.RedFormat);
  chart.magFilter=chart.minFilter=T.LinearFilter;chart.needsUpdate=true;
  return {chart,wind:plantRice(scene,terraces)};
}

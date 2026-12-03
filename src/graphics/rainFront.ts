// A moving band crosses the outer estuary. A single line batch recycles drops around
// the camera; it changes visibility and sound without modifying navigation physics.
import {windEast} from '../world/monsoon';
import * as T from 'three';
export class RainFront {
  private readonly drops:T.LineSegments<T.BufferGeometry,T.LineBasicMaterial>;
  private readonly vertices=new Float32Array(180*6);
  constructor(scene:T.Scene){
    const geometry=new T.BufferGeometry();
    geometry.setAttribute('position',new T.BufferAttribute(this.vertices,3).setUsage(T.DynamicDrawUsage));
    this.drops=new T.LineSegments(geometry,new T.LineBasicMaterial({color:0xa6c2cf,transparent:true,depthWrite:false}));
    this.drops.frustumCulled=false;this.drops.visible=false;scene.add(this.drops);
  }
  update(camera:T.Camera,t:number,x:number,low:boolean){
    const centre=280+Math.sin(t*.014)*80;
    const amount=1-T.MathUtils.smoothstep(Math.abs(x-centre),12,95);
    this.drops.visible=amount>.02;
    if(!this.drops.visible)return 0;
    const count=low?48:180;
    const slant=windEast(t,camera.position.x,camera.position.z,amount)*.085;
    this.drops.position.copy(camera.position);this.drops.material.opacity=amount*.45;
    for(let i=0;i<count;i++){
      const n=i*6,y=10-((t*10+i*7.382)%16);
      const dx=(i*9.713%34)-17+y*slant,dz=(i*6.371%34)-17;
      this.vertices[n]=dx;this.vertices[n+1]=y;this.vertices[n+2]=dz;
      this.vertices[n+3]=dx-.64*slant;this.vertices[n+4]=y-.64;this.vertices[n+5]=dz;
    }
    this.drops.geometry.setDrawRange(0,count*2);this.drops.geometry.attributes.position.needsUpdate=true;
    return amount;
  }
}

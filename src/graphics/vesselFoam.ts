// World-space foam parcels expand away from the heading at emission. Turning the vessel
// never rotates earlier parcels. All three bands and spray share one instanced draw.
import * as T from 'three';
import { waveGLSL } from './waterAndEffects';

export class VesselFoam {
  readonly mesh: T.InstancedMesh;
  private readonly slots = 240;
  private readonly anchor = new T.InstancedBufferAttribute(new Float32Array(this.slots*4),4);
  private readonly motion = new T.InstancedBufferAttribute(new Float32Array(this.slots*4),4);
  private readonly shape = new T.InstancedBufferAttribute(new Float32Array(this.slots*4),4);
  private readonly time = {value:0};
  private cursor = 0;
  private next = 0;
  private expires = 0;

  constructor(){
    const g=new T.PlaneGeometry(2,2,2,4);
    g.setAttribute('anchor',this.anchor);g.setAttribute('motion',this.motion);g.setAttribute('shape',this.shape);
    const m=new T.ShaderMaterial({transparent:true,depthWrite:false,side:T.DoubleSide,uniforms:{t:this.time},
      vertexShader:waveGLSL+`
      attribute vec4 anchor,motion,shape;
      uniform float t; varying vec2 uvFoam; varying float opacity,seed;
      void main(){
        float age=t-anchor.w, progress=clamp(age/max(.01,motion.w),0.,1.);
        vec2 right=vec2(cos(anchor.z),-sin(anchor.z)), aft=vec2(-right.y,right.x);
        vec2 p=anchor.xy+age*motion.xy +right*position.x*shape.x*(1.+progress*.65)
                 +aft*position.y*shape.y;
        float lift=shape.w*4.*progress*(1.-progress);
        vec3 world=vec3(p.x,riverHeight(p,t)+.12+lift,p.y);
        gl_Position=projectionMatrix*viewMatrix*vec4(world,1.);
        uvFoam=position.xy; seed=anchor.w*3.7;
        opacity=motion.z*(1.-smoothstep(.22,1.,progress))*step(0.,age);
      }`,
      fragmentShader:`
      varying vec2 uvFoam; varying float opacity,seed;
      void main(){
        vec2 p=uvFoam;
        float fringe=sin(p.y*9.+seed)*.09+sin(p.y*17.-seed)*.04;
        float edge=length(vec2(p.x+fringe,p.y));
        float grain=.73+.27*sin(p.x*19.+p.y*12.+seed)*sin(p.y*17.-seed);
        float a=opacity*(1.-smoothstep(.24,1.,edge))*grain;
        if(a<.015)discard;
        gl_FragColor=vec4(.83,.96,.92,a);
        #include <colorspace_fragment>
      }`});
    this.mesh=new T.InstancedMesh(g,m,this.slots);this.mesh.count=0;this.mesh.frustumCulled=false;this.mesh.renderOrder=4;this.mesh.visible=false;
  }
  private emit(x:number,z:number,h:number,t:number,vx:number,vz:number,alpha:number,life:number,w:number,l:number,lift=0){
    const i=this.cursor++%this.slots;
    this.mesh.count=Math.min(this.cursor,this.slots);
    this.anchor.setXYZW(i,x,z,h,t);this.motion.setXYZW(i,vx,vz,alpha,life);this.shape.setXYZW(i,w,l,0,lift);
    this.anchor.needsUpdate=this.motion.needsUpdate=this.shape.needsUpdate=true;
    this.expires=Math.max(this.expires,t+life);
  }
  trail(x:number,z:number,h:number,v:number,t:number,length:number,beam:number){
    if(Math.abs(v)<.4||t<this.next)return;
    this.next=t+.09;
    if(v<0)h+=Math.PI;
    const k=Math.min(1,Math.abs(v)/8),s=Math.sin(h),c=Math.cos(h);
    for(const side of [-1,1]){
      const lateral=side*(.5+2.5*k+beam*.22);
      this.emit(x-s*length*.66+c*side*beam,z-c*length*.66-s*side*beam,h-side*.23,t,
        c*lateral+s*.4,-s*lateral+c*.4,.15+.78*k,3.8,beam*.23+.28,1.1+k*1.6);
    }
    this.emit(x+s*length,z+c*length,h,t,s*.35,c*.35,.12+.7*k,4.5,beam*.46+.22,1.25+k);
  }
  splash(x:number,z:number,h:number,t:number,power:number,high:boolean){
    const count=high?12:4;
    for(let i=0;i<count;i++){
      const angle=h+(i/count-.5)*Math.PI*1.6;
      this.emit(x,z,angle,t,Math.sin(angle)*2.5,-Math.cos(angle)*2.5,.9,.4+.2*power,.2,.39,.65*power);
    }
  }
  update(t:number){this.time.value=t;this.mesh.visible=t<this.expires;}
}

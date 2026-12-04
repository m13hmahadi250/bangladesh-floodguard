/**
 * Renders floodwater and recycles wake particles. sampleWaterHeight supplies the river height at a world position for vessel motion.
 * Referenced by: boatController.ts, relief.ts, sceneManager.ts.
 */
import { exposure,zoneShader } from '../world/waterZones';
import { Water } from 'three/addons/objects/Water.js';
import * as THREE from 'three';

/**
 * Generates a fallback tileable normal map in case the external waternormals.jpg
 * has not finished loading yet.
 */
function createFallbackWaterNormalTexture(): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 128;
  canvas.height = 128;
  const ctx = canvas.getContext('2d')!;
  ctx.fillStyle = 'rgb(128, 128, 255)';
  ctx.fillRect(0, 0, 128, 128);
  const tex = new THREE.CanvasTexture(canvas);
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  return tex;
}

/**
 * Generates a soft radial wake foam alpha/color decal texture so boat wake
 * ripples blend organically into the floodwater without hard polygonal edges.
 */
function createWakeFoamTexture(): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 128;
  canvas.height = 128;
  const ctx = canvas.getContext('2d')!;

  const grad = ctx.createRadialGradient(64, 64, 4, 64, 64, 60);
  grad.addColorStop(0, 'rgba(248, 253, 255, 0.92)');
  grad.addColorStop(0.45, 'rgba(224, 244, 250, 0.65)');
  grad.addColorStop(0.78, 'rgba(186, 228, 238, 0.25)');
  grad.addColorStop(1, 'rgba(186, 228, 238, 0.0)');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, 128, 128);

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

/**
 * Shared water surface height function matching the FloodWaterSurface GLSL vertex shader.
 * Used by the boat, floating dynamic debris, and vegetation so all floating objects
 * bob in exact phase with the rendered floodwater waves.
 */
// Amplitude, two horizontal wave numbers, angular frequency and phase.
// Emit the same equation for both materials and use the coefficients on the CPU for hull motion.
const riverWaves = [
  [.19,.108,.078,1.08,.4], [.095,-.125,.153,1.42,1.1],
  [.052,.29,-.18,1.86,2.7], [.026,.47,.37,2.3,.2],
] as const;
export function sampleWaterHeight(x: number,z: number,time: number) {
  let y=0;
  for (const [a,kx,kz,w,phase] of riverWaves) y+=a*Math.sin(kx*x+kz*z-w*time+phase);
  return y*exposure(x,z);
}
export const waveGLSL = zoneShader+'float riverHeight(vec2 p,float t){return riverExposure(p)*(' + riverWaves.map(([a,kx,kz,w,phase]) =>
  a+'*sin(dot(p,vec2('+kx+','+kz+'))-'+w+'*t+'+phase+')').join('+')+');}';

// Pack vertices near the camera where the hull meets water. Farther out, reflections read as the horizon.
function riverGrid(segments:number) {
  const geometry=new THREE.PlaneGeometry(540,540,segments,segments), pts=geometry.attributes.position;
  const warp=(v:number)=>{const u=v/270; return 270*(.21*u+.79*u*u*u);};
  for(let i=0;i<pts.count;i++)pts.setXY(i,warp(pts.getX(i)),warp(pts.getY(i)));
  return geometry;
}

/**
 * Believable Inland Bangladeshi Floodwater Surface:
 * - Layered dual-scrolling normal maps (using bundled waternormals.jpg)
 * - Gentle calm inland wave vertex displacement (no oversized ocean swells)
 * - Fresnel-based sky/sun highlights and depth-varied blue-green/teal water palette
 * - Flow direction awareness matching monsoon current channels
 */
export class FloodWaterSurface {
  public mesh: THREE.Mesh;
  public material: THREE.MeshStandardMaterial;
  public reflection: Water;
  private timeUniform = { value: 0 };
  private normalMapUniform: { value: THREE.Texture };
  private flowSpeedUniform = { value: 1.0 };
  private originUniform = { value: new THREE.Vector2(0, 0) };
  private deepUniform = { value: new THREE.Color(0.23, 0.20, 0.12) };
  private midUniform = { value: new THREE.Color(0.36, 0.29, 0.17) };
  private glintUniform = { value: new THREE.Color(0.82, 0.77, 0.62) };

  constructor(quality: 'Low' | 'Medium' | 'High', waterNormalTex?: THREE.Texture) {
    const segments = quality === 'Low' ? 48 : quality === 'Medium' ? 96 : 144;
    const geometry = riverGrid(segments);
    geometry.rotateX(-Math.PI / 2);

    const initialNormal = waterNormalTex || createFallbackWaterNormalTexture();
    initialNormal.wrapS = THREE.RepeatWrapping;
    initialNormal.wrapT = THREE.RepeatWrapping;
    this.normalMapUniform = { value: initialNormal };

    this.reflection = new Water(riverGrid(144), {
      textureWidth: 384,
      textureHeight: 384,
      waterNormals: initialNormal,
      sunDirection: new THREE.Vector3(0.6, 0.82, 0.55).normalize(),
      sunColor: 0xffe1ab,
      waterColor: 0x96865e,
      distortionScale: 2.4,
      fog: true,
    });
    // Reuse the last mirror image for one frame during slow camera motion.
    // The surface waves still animate each frame. Turns and camera cuts refresh immediately.
    const renderMirror = this.reflection.onBeforeRender.bind(this.reflection);
    const lastEye = new THREE.Vector3();
    const lastRotation = new THREE.Quaternion();
    let canReuse = false;
    this.reflection.onBeforeRender = (...args) => {
      const camera = args[2];
      if (canReuse && camera.position.distanceToSquared(lastEye) < 0.09 &&
          lastRotation.angleTo(camera.quaternion) < 0.006) {
        canReuse = false;
        return;
      }
      renderMirror(...args);
      lastEye.copy(camera.position);
      lastRotation.copy(camera.quaternion);
      canReuse = true;
    };
    // Water.js projects reflected light from world positions. Displace those same vertices
    // before projection so the reflection, skyline silhouette and boat share one river surface.
    const reflective = this.reflection.material;
    reflective.uniforms.riverTime = this.timeUniform;
    reflective.vertexShader =
      'uniform float riverTime;\n' + waveGLSL + '\n' +
      reflective.vertexShader.replace('worldPosition = mirrorCoord.xyzw;',
        'mirrorCoord.y += riverHeight(mirrorCoord.xz,riverTime); worldPosition = mirrorCoord;')
        .replace('modelViewMatrix * vec4( position, 1.0 )', 'viewMatrix * worldPosition');
    // Derivatives of the two long swells bend reflected light. Fine ripple normals supply the shorter waves.
    const longSlope = riverWaves.slice(0,2).map(([a,kx,kz,w,phase]) =>
      `vec2(${kx},${kz})*${a}*cos(dot(worldPosition.xz,vec2(${kx},${kz}))-${w}*riverTime+${phase})`).join('+');
    reflective.fragmentShader = zoneShader+'uniform float riverTime;\n' + reflective.fragmentShader.replace(
      'vec3 diffuseLight = vec3(0.0);',
      `vec2 slope=(${longSlope})*riverExposure(worldPosition.xz);
       surfaceNormal=normalize(surfaceNormal + vec3(-slope.x,0.,-slope.y)*2.4);
       vec3 diffuseLight = vec3(0.0);`);
    this.reflection.rotation.x = -Math.PI / 2;
    this.reflection.material.uniforms.size.value = 2.8;
    // Inland floodwater carries silt. Preserve its body colour even at grazing angles.
    this.reflection.material.fragmentShader = this.reflection.material.fragmentShader.replace(
      'vec3 outgoingLight = albedo;',
      'vec3 outgoingLight = mix(waterColor * mix(vec3(1.22,1.04,.83),vec3(.91,1.,1.02),riverExposure(worldPosition.xz)*.76) * (0.82 + 0.28 * surfaceNormal.y), albedo, 0.12 + 0.27 * reflectance);',
    );
    this.material = new THREE.MeshStandardMaterial({
      color: 0x98865d,
      roughness: 0.2,
      metalness: 0.12,
      envMapIntensity: 0.68,
    });

    this.material.onBeforeCompile = (shader) => {
      shader.uniforms.uTime = this.timeUniform;
      shader.uniforms.uWaterNormalMap = this.normalMapUniform;
      shader.uniforms.uFlowSpeed = this.flowSpeedUniform;
      shader.uniforms.uOrigin = this.originUniform;
      shader.uniforms.uDeep = this.deepUniform;
      shader.uniforms.uMid = this.midUniform;
      shader.uniforms.uGlint = this.glintUniform;

      shader.vertexShader = waveGLSL +
        `
        uniform float uTime;
        uniform vec2 uOrigin;
        varying float vWaveHeight;
        varying vec3 vWorldPos;
      ` + shader.vertexShader;

      shader.vertexShader = shader.vertexShader.replace(
        '#include <begin_vertex>',
        `
        #include <begin_vertex>
        vec2 wp = (modelMatrix * vec4(position,1.)).xz;
        vWaveHeight = riverHeight(wp,uTime);
        transformed.y += vWaveHeight;
        vWorldPos = vec3(wp.x, transformed.y, wp.y);
        `,
      );

      shader.fragmentShader = zoneShader +
        `
        uniform float uTime;
        uniform sampler2D uWaterNormalMap;
        uniform float uFlowSpeed;
        uniform vec3 uDeep, uMid, uGlint;
        varying float vWaveHeight;
        varying vec3 vWorldPos;
      ` + shader.fragmentShader;

      shader.fragmentShader = shader.fragmentShader.replace(
        '#include <color_fragment>',
        `
        #include <color_fragment>
        // Sample two counter-scrolling layers of the real water normal map
        vec2 uvA = vWorldPos.xz * 0.055 + vec2(uTime * 0.022, -uTime * 0.031 * uFlowSpeed);
        vec2 uvB = vWorldPos.xz * 0.092 + vec2(-uTime * 0.027, uTime * 0.019);
        vec3 nA = texture2D(uWaterNormalMap, uvA).rgb * 2.0 - 1.0;
        vec3 nB = texture2D(uWaterNormalMap, uvB).rgb * 2.0 - 1.0;
        vec3 rippleN = normalize(vec3((nA.xy + nB.xy) * 0.65, 1.0));

        // Silt-bearing inland floodwater palette with subtle muddy-shallows variation
        vec3 deepWater = uDeep;
        vec3 midWater = uMid;
        vec3 shallowSilt = vec3(0.34, 0.25, 0.14);
        vec3 skyGlint = uGlint;

        float waveMix = smoothstep(-0.08, 0.06, vWaveHeight + rippleN.x * 0.04);
        vec3 baseCol = mix(deepWater, midWater, waveMix);

        // Subtle organic spatial depth & silt variation across channels
        float siltZone = smoothstep(-0.4, 0.7, sin(vWorldPos.x * 0.035) * cos(vWorldPos.z * 0.035));
        baseCol = mix(baseCol, shallowSilt, siltZone * 0.26);

        // Fresnel-inspired grazing angle & wave-crest sheen
        float crestHighlight = smoothstep(0.32, 0.78, rippleN.x + rippleN.y + vWaveHeight * 4.5);
        diffuseColor.rgb = mix(baseCol, skyGlint, crestHighlight * 0.30)*mix(vec3(1.22,1.04,.83),vec3(.91,1.,1.02),riverExposure(vWorldPos.xz)*.76);
        `,
      );

      shader.fragmentShader = shader.fragmentShader.replace(
        '#include <normal_fragment_maps>',
        `
        #include <normal_fragment_maps>
        vec2 nUv1 = vWorldPos.xz * 0.055 + vec2(uTime * 0.022, -uTime * 0.031 * uFlowSpeed);
        vec2 nUv2 = vWorldPos.xz * 0.092 + vec2(-uTime * 0.027, uTime * 0.019);
        vec3 wn1 = texture2D(uWaterNormalMap, nUv1).rgb * 2.0 - 1.0;
        vec3 wn2 = texture2D(uWaterNormalMap, nUv2).rgb * 2.0 - 1.0;
        normal = normalize(mat3(viewMatrix) * normalize(vec3((wn1.x+wn2.x)*.24,1.,(wn1.y+wn2.y)*.24)));
        `,
      );
    };

    this.mesh = new THREE.Mesh(geometry, this.material);
    this.mesh.receiveShadow = true;
    this.mesh.position.y = 0;
    this.setQuality(quality);
  }

  public setQuality(quality: string) {
    this.reflection.visible = quality !== 'Low';
    this.mesh.visible = !this.reflection.visible;
  }
  public setWaterNormalTexture(tex: THREE.Texture, hasCurrents = false): void {
    tex.wrapS = THREE.RepeatWrapping;
    tex.wrapT = THREE.RepeatWrapping;
    this.normalMapUniform.value = tex;
    this.reflection.material.uniforms.normalSampler.value = tex;
    this.flowSpeedUniform.value = hasCurrents ? 1.55 : 1.0;
    this.material.needsUpdate = true;
  }

  public setCurrentFlowMultiplier(mult: number): void {
    this.flowSpeedUniform.value = mult;
  }

  /** Palette for the Low-quality surface (the High surface takes waterColor from the reflection uniforms). */
  public setPalette(deep: number, mid: number, glint: number): void {
    this.deepUniform.value.setHex(deep);
    this.midUniform.value.setHex(mid);
    this.glintUniform.value.setHex(glint);
  }

  /** Re-centre both surfaces under the player in coarse steps so the wave pattern stays world-anchored. */
  public follow(x: number, z: number, step = 12): void {
    const cx = Math.round(x / step) * step,
      cz = Math.round(z / step) * step;
    this.mesh.position.x = cx;
    this.mesh.position.z = cz;
    this.reflection.position.x = cx;
    this.reflection.position.z = cz;
    this.originUniform.value.set(cx, cz);
  }

  // Use surveyed bank elevation for a turbid edge, suspended sediment and a thin wash line.
  // Apply to both shaders only in the campaign, which owns this atlas.
  setDepthChart(chart: THREE.DataTexture){
    const declarations=`uniform sampler2D depthChart;
    vec3 shoreTint(vec3 base,vec2 p,float t){
      vec2 outlet=p-vec2(-668.,19.7);
      float downstream=-outlet.y;
      if(downstream>0. && downstream<30. && abs(outlet.x)<8.){
        float w=.65+.16*downstream;
        float eddy=sin(downstream*1.9-t*2.4+.65*sin(outlet.x*2.+t));
        float silt=exp(-downstream*.103-outlet.x*outlet.x/(w*w));
        base=mix(base,vec3(.32,.235,.135),silt*.65);
        base+=vec3(.17,.16,.125)*silt*smoothstep(.57,.98,eddy);
      }
      vec2 uv=(p-vec2(-416.,-904.))/vec2(1152.,824.);
      if(any(lessThan(uv,vec2(0.)))||any(greaterThan(uv,vec2(1.))))return base;
      float shoal=texture2D(depthChart,uv).r;
      float sediment=smoothstep(.20,.89,shoal);
      float light=.5+.5*sin(p.x*.8+t*.92+sin(p.y*.86-t));
      vec3 col=mix(base,vec3(.42,.32,.19),sediment*.54);
      col+=vec3(.044,.036,.021)*sediment*pow(light,5.);
      float shore=smoothstep(.83,.96,shoal)*(1.-smoothstep(.96,1.,shoal));
      return mix(col,vec3(.68,.73,.55),shore*(.28+.20*light));
    }`;
    const reflect=this.reflection.material;
    reflect.uniforms.depthChart={value:chart};
    reflect.fragmentShader=declarations+reflect.fragmentShader.replace('#include <tonemapping_fragment>',
      'gl_FragColor.rgb=shoreTint(gl_FragColor.rgb,worldPosition.xz,riverTime);\n#include <tonemapping_fragment>');
    const previous=this.material.onBeforeCompile.bind(this.material);
    this.material.onBeforeCompile=(shader,renderer)=>{
      previous(shader,renderer);shader.uniforms.depthChart={value:chart};
      shader.fragmentShader=declarations+shader.fragmentShader.replace('#include <alphamap_fragment>',
        'diffuseColor.rgb=shoreTint(diffuseColor.rgb,vWorldPos.xz,uTime);\n#include <alphamap_fragment>');
    };
    this.material.needsUpdate=reflect.needsUpdate=true;
  }

  public get time() { return this.timeUniform.value; }

  public update(dt: number, freezeAnimation: boolean): void {
    if (!freezeAnimation) {
      this.timeUniform.value += dt;
      this.reflection.material.uniforms.time.value += dt * 0.58 * this.flowSpeedUniform.value;
    }
  }

  public dispose(): void {
    this.reflection.geometry.dispose();
    this.reflection.material.dispose();
    this.mesh.geometry.dispose();
    this.material.dispose();
  }
}

interface WakeParticle {
  active: boolean;
  x: number;
  y: number;
  z: number;
  vx: number;
  vz: number;
  age: number;
  maxAge: number;
  baseScaleX: number;
  baseScaleZ: number;
  heading: number;
}

/**
 * Zero-allocation Pooled Particle System using THREE.InstancedMesh with a soft radial
 * foam decal texture for the boat's V-wake arms, hull ripples, and stern outboard prop-wash.
 */
export class WakeParticlePool {
  public instancedMesh: THREE.InstancedMesh;
  private particles: WakeParticle[] = [];
  private maxCount: number;
  private spawnTimer = 0;
  private activeCount = 0;
  private dummyMatrix = new THREE.Matrix4();
  private dummyPos = new THREE.Vector3();
  private dummyScale = new THREE.Vector3();
  private dummyQuat = new THREE.Quaternion();
  private upAxis = new THREE.Vector3(0, 1, 0);

  constructor(maxCount = 180) {
    this.maxCount = maxCount;
    const geo = new THREE.PlaneGeometry(0.95, 0.95);
    geo.rotateX(-Math.PI / 2);

    const foamTex = createWakeFoamTexture();
    const mat = new THREE.MeshBasicMaterial({
      map: foamTex,
      color: 0xf4fbff,
      transparent: true,
      opacity: 0.78,
      depthWrite: false,
      polygonOffset: true,
      polygonOffsetFactor: -1,
    });

    this.instancedMesh = new THREE.InstancedMesh(geo, mat, maxCount);
    this.instancedMesh.frustumCulled = false;

    for (let i = 0; i < maxCount; i++) {
      this.particles.push({
        active: false,
        x: 0,
        y: -10,
        z: 0,
        vx: 0,
        vz: 0,
        age: 0,
        maxAge: 1,
        baseScaleX: 1,
        baseScaleZ: 1,
        heading: 0,
      });
      this.dummyPos.set(0, -10, 0);
      this.dummyScale.setScalar(0.001);
      this.dummyMatrix.compose(this.dummyPos, this.dummyQuat, this.dummyScale);
      this.instancedMesh.setMatrixAt(i, this.dummyMatrix);
    }
    this.instancedMesh.instanceMatrix.needsUpdate = true;
  }

  public spawnAtBoat(
    boatX: number,
    boatZ: number,
    boatHeading: number,
    speed: number,
    dt: number,
    quality: 'Low' | 'Medium' | 'High',
  ): void {
    const absSpeed = Math.abs(speed);
    const rate = quality === 'Low' ? 0.055 : quality === 'Medium' ? 0.03 : 0.018;
    this.spawnTimer += dt;
    if (this.spawnTimer < rate) return;
    this.spawnTimer = 0;

    const sinH = Math.sin(boatHeading);
    const cosH = Math.cos(boatHeading);
    const sternX = boatX + sinH * 2.35;
    const sternZ = boatZ + cosH * 2.35;

    // 1. Center Stern Prop-Wash Churn
    const centerSlot = this.particles.find((p) => !p.active);
    if (centerSlot) {
      this.activeCount++;
      centerSlot.active = true;
      centerSlot.x = sternX + (Math.random() - 0.5) * 0.45;
      centerSlot.y = 0.065;
      centerSlot.z = sternZ + (Math.random() - 0.5) * 0.45;
      centerSlot.vx = sinH * (1.0 + absSpeed * 0.22) + (Math.random() - 0.5) * 0.4;
      centerSlot.vz = cosH * (1.0 + absSpeed * 0.22) + (Math.random() - 0.5) * 0.4;
      centerSlot.age = 0;
      centerSlot.maxAge = 1.25;
      centerSlot.baseScaleX = 0.9 + Math.min(absSpeed / 11, 1.05);
      centerSlot.baseScaleZ = 1.15 + Math.min(absSpeed / 10, 1.25);
      centerSlot.heading = boatHeading + (Math.random() - 0.5) * 0.35;
    }

    if (absSpeed < 0.35) return;

    // 2. Port & Starboard V-Wake Foam Arms along hull sides (matching reference white V-wake)
    for (const side of [-1, 1]) {
      const slot = this.particles.find((p) => !p.active);
      if (!slot) break;

      this.activeCount++;
      slot.active = true;
      slot.x = boatX + sinH * 0.7 + cosH * side * 1.18;
      slot.y = 0.062;
      slot.z = boatZ + cosH * 0.7 - sinH * side * 1.18;
      slot.vx = cosH * side * (1.1 + absSpeed * 0.14) + sinH * 0.75;
      slot.vz = -sinH * side * (1.1 + absSpeed * 0.14) + cosH * 0.75;
      slot.age = 0;
      slot.maxAge = 1.35;
      slot.baseScaleX = 0.75 + Math.min(absSpeed / 13, 0.9);
      slot.baseScaleZ = 1.1 + Math.min(absSpeed / 11, 1.1);
      slot.heading = boatHeading - side * 0.38;
    }
  }

  public update(dt: number, riverTime?: number): void {
    this.instancedMesh.visible=this.activeCount>0;
    if(!this.activeCount)return;
    for (let i = 0; i < this.maxCount; i++) {
      const p = this.particles[i];
      if (!p.active) continue;

      p.age += dt;
      if (p.age >= p.maxAge) {
        this.activeCount--;
        p.active = false;
        this.dummyPos.set(0, -10, 0);
        this.dummyScale.setScalar(0.001);
        this.dummyMatrix.compose(this.dummyPos, this.dummyQuat, this.dummyScale);
        this.instancedMesh.setMatrixAt(i, this.dummyMatrix);
        continue;
      }

      p.x += p.vx * dt;
      p.z += p.vz * dt;
      const t = p.age / p.maxAge;
      const envelope = (1 + t * 1.75) * (1 - t * 0.86);

      this.dummyPos.set(p.x, p.y + (riverTime === undefined ? 0 : sampleWaterHeight(p.x,p.z,riverTime)), p.z);
      this.dummyQuat.setFromAxisAngle(this.upAxis, p.heading);
      this.dummyScale.set(p.baseScaleX * envelope, 1, p.baseScaleZ * envelope);
      this.dummyMatrix.compose(this.dummyPos, this.dummyQuat, this.dummyScale);
      this.instancedMesh.setMatrixAt(i, this.dummyMatrix);
    }
    this.instancedMesh.instanceMatrix.needsUpdate = true;
  }

  public reset(): void {
    this.activeCount=0;this.instancedMesh.visible=false;
    for (let i = 0; i < this.maxCount; i++) {
      this.particles[i].active = false;
      this.dummyPos.set(0, -10, 0);
      this.dummyScale.setScalar(0.001);
      this.dummyMatrix.compose(this.dummyPos, this.dummyQuat, this.dummyScale);
      this.instancedMesh.setMatrixAt(i, this.dummyMatrix);
    }
    this.instancedMesh.instanceMatrix.needsUpdate = true;
  }

  public dispose(): void {
    this.instancedMesh.geometry.dispose();
    if (Array.isArray(this.instancedMesh.material)) {
      this.instancedMesh.material.forEach((m) => m.dispose());
    } else {
      this.instancedMesh.material.dispose();
    }
  }
}

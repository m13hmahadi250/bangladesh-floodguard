/**
 * Sets up daylight and dusk lighting, fog, sky and reflections. Scene updates move the environment with the camera.
 * Referenced by: relief.ts.
 */
import * as THREE from 'three';

/**
 * Shared atmosphere: a procedural cloudy sky dome plus two lighting "looks"
 * (day and blue-hour dusk) used by both the expedition and the river scene.
 * Nothing here loads from the network.
 */
export type LookName = 'day' | 'dusk';

export interface Look {
  skyTop: number;
  skyMid: number;
  skyHorizon: number;
  cloudLit: number;
  cloudShade: number;
  cloudCover: number;
  sunDir: [number, number, number];
  sunGlow: number;
  fog: number;
  fogDensity: number;
  hemiSky: number;
  hemiGround: number;
  hemiIntensity: number;
  sunColor: number;
  sunIntensity: number;
  exposure: number;
  envIntensity: number;
  water: number;
  windowGlow: number;
  lamps: number;
}

export const LOOKS: Record<LookName, Look> = {
  day: {
    skyTop: 0x2f6fb4,
    skyMid: 0x79b5df,
    skyHorizon: 0xd9e6ea,
    cloudLit: 0xffffff,
    cloudShade: 0xaebdcc,
    cloudCover: 0.46,
    sunDir: [0.55, 0.72, 0.42],
    sunGlow: 0.7,
    fog: 0xc7cfc9,
    fogDensity: 0.0036,
    hemiSky: 0xcfe3f5,
    hemiGround: 0x635e43,
    hemiIntensity: 1.05,
    sunColor: 0xfff0d2,
    sunIntensity: 2.20,
    exposure: 0.99,
    envIntensity: 0.42,
    water: 0x918663,
    windowGlow: 0.0,
    lamps: 0.0,
  },
  dusk: {
    skyTop: 0x1d2a57,
    skyMid: 0x5b5f93,
    skyHorizon: 0xe3a98f,
    cloudLit: 0xf0a98e,
    cloudShade: 0x39466f,
    cloudCover: 0.62,
    sunDir: [-0.75, 0.2, -0.45],
    sunGlow: 1.0,
    fog: 0x6a7ca8,
    fogDensity: 0.0047,
    hemiSky: 0x93a7dc,
    hemiGround: 0x474053,
    hemiIntensity: 1.0,
    sunColor: 0xffa56a,
    sunIntensity: 1.25,
    exposure: 1.3,
    envIntensity: 0.35,
    water: 0x8f8064,
    windowGlow: 2.4,
    lamps: 3.0,
  },
};

const vert = /* glsl */ `
varying vec3 vDir;
void main(){
  vDir = normalize(position);
  vec4 p = modelViewMatrix * vec4(position,1.0);
  gl_Position = projectionMatrix * p;
  gl_Position.z = gl_Position.w; // always at the far plane
}`;

const frag = /* glsl */ `
precision highp float;
varying vec3 vDir;
uniform vec3 uTop, uMid, uHorizon, uCloudLit, uCloudShade, uSunDir;
uniform float uCover, uSunGlow, uTime;
float hash(vec2 p){ return fract(sin(dot(p, vec2(127.1,311.7))) * 43758.5453); }
float noise(vec2 p){
  vec2 i = floor(p), f = fract(p); f = f*f*(3.0-2.0*f);
  return mix(mix(hash(i), hash(i+vec2(1,0)), f.x), mix(hash(i+vec2(0,1)), hash(i+vec2(1,1)), f.x), f.y);
}
float fbm(vec2 p){ float a = .5, s = 0.; for(int i=0;i<5;i++){ s += a*noise(p); p = p*2.03 + 7.1; a *= .5; } return s; }
void main(){
  vec3 d = normalize(vDir);
  float h = clamp(d.y, -0.2, 1.0);
  vec3 sky = mix(uHorizon, uMid, smoothstep(0.0, 0.22, h));
  sky = mix(sky, uTop, smoothstep(0.18, 0.85, h));
  float sunAmt = max(dot(d, normalize(uSunDir)), 0.0);
  sky += uHorizon * pow(sunAmt, 6.0) * 0.55 * uSunGlow + vec3(1.0,0.85,0.65) * pow(sunAmt, 90.0) * 0.6 * uSunGlow;
  // cloud layer projected on a plane
  vec2 uv = d.xz / max(d.y + 0.18, 0.06) * 0.55 + vec2(uTime * 0.004, 0.0);
  float c = fbm(uv * 1.6);
  float cl = smoothstep(1.0 - uCover, 1.0 - uCover + 0.28, c) * smoothstep(0.0, 0.14, d.y);
  float light = clamp(fbm(uv * 1.6 + uSunDir.xz * 0.35) - c + 0.55, 0.0, 1.0);
  vec3 cloud = mix(uCloudShade, uCloudLit, light);
  cloud = mix(cloud, uHorizon, smoothstep(0.25, 0.0, d.y) * 0.55);
  vec3 col = mix(sky, cloud, cl * 0.92);
  gl_FragColor = vec4(col, 1.0);
  #include <tonemapping_fragment>
  #include <colorspace_fragment>
}`;

export class Atmosphere {
  readonly dome: THREE.Mesh;
  private mat: THREE.ShaderMaterial;
  look: LookName = 'day';

  constructor(
    readonly scene: THREE.Scene,
    private hemi: THREE.HemisphereLight,
    private sun: THREE.DirectionalLight,
    private renderer: THREE.WebGLRenderer,
  ) {
    this.mat = new THREE.ShaderMaterial({
      vertexShader: vert,
      fragmentShader: frag,
      side: THREE.BackSide,
      depthWrite: false,
      fog: false,
      uniforms: {
        uTop: { value: new THREE.Color() },
        uMid: { value: new THREE.Color() },
        uHorizon: { value: new THREE.Color() },
        uCloudLit: { value: new THREE.Color() },
        uCloudShade: { value: new THREE.Color() },
        uSunDir: { value: new THREE.Vector3(0, 1, 0) },
        uCover: { value: 0.5 },
        uSunGlow: { value: 1 },
        uTime: { value: 0 },
      },
    });
    this.dome = new THREE.Mesh(new THREE.SphereGeometry(1, 32, 16), this.mat);
    this.dome.scale.setScalar(500);
    this.dome.frustumCulled = false;
    this.dome.renderOrder = -10;
    scene.add(this.dome);
    scene.background = null;
  }

  /** Keep the dome centred on the camera and animate the cloud drift. */
  update(camera: THREE.Camera, time: number) {
    this.dome.position.copy(camera.position);
    this.mat.uniforms.uTime.value = time;
  }

  apply(name: LookName) {
    const L = LOOKS[name];
    this.look = name;
    const u = this.mat.uniforms;
    (u.uTop.value as THREE.Color).setHex(L.skyTop);
    (u.uMid.value as THREE.Color).setHex(L.skyMid);
    (u.uHorizon.value as THREE.Color).setHex(L.skyHorizon);
    (u.uCloudLit.value as THREE.Color).setHex(L.cloudLit);
    (u.uCloudShade.value as THREE.Color).setHex(L.cloudShade);
    (u.uSunDir.value as THREE.Vector3).set(...L.sunDir).normalize();
    u.uCover.value = L.cloudCover;
    u.uSunGlow.value = L.sunGlow;
    this.scene.fog = new THREE.FogExp2(L.fog, L.fogDensity);
    this.hemi.color.setHex(L.hemiSky);
    this.hemi.groundColor.setHex(L.hemiGround);
    this.hemi.intensity = L.hemiIntensity;
    this.sun.color.setHex(L.sunColor);
    this.sun.intensity = L.sunIntensity;
    this.renderer.toneMappingExposure = L.exposure;
    this.scene.environmentIntensity = L.envIntensity;
    const photographicSky=name==='day' && !!this.scene.environment;
    this.dome.visible=!photographicSky;
    this.scene.background=photographicSky?this.scene.environment:null;
    this.scene.backgroundIntensity=.82;
    // glass / lamp emissives follow the look
    this.scene.traverse((n) => {
      const m = (n as THREE.Mesh).material as THREE.Material | undefined;
      if (m instanceof THREE.MeshStandardMaterial) {
        if (m.name === 'Shelter glass') {
          m.emissive.setHex(0xffa843);
          m.emissiveIntensity = Math.max(0.2, L.windowGlow);
        }
        if (m.name === 'Lamp glow') {
          m.emissive.setHex(0xffb25a);
          m.emissiveIntensity = L.lamps;
        }
      }
    });
  }

  cloudFront(amount:number){
    const look=LOOKS[this.look];
    this.mat.uniforms.uCover.value=look.cloudCover+.20*amount;
    this.sun.intensity=look.sunIntensity*(1-.28*amount);
  }
  // Blend the sky and key light over the loaded return leg without traversing scene meshes.
  twilight(t:number){
    const a=LOOKS.day,b=LOOKS.dusk;
    for(const [uniform,key] of [['uTop','skyTop'],['uMid','skyMid'],['uHorizon','skyHorizon']] as const)
      this.mat.uniforms[uniform].value.setHex(a[key]).lerp(new THREE.Color(b[key]),t);
    this.sun.color.setHex(a.sunColor).lerp(new THREE.Color(b.sunColor),t);
    this.sun.intensity=THREE.MathUtils.lerp(a.sunIntensity,b.sunIntensity,t);
    this.hemi.intensity=THREE.MathUtils.lerp(a.hemiIntensity,b.hemiIntensity,t);
  }
  /** Direction (normalised) from the scene towards the sun, for lights that should follow it. */
  get sunDirection() {
    return new THREE.Vector3(...LOOKS[this.look].sunDir).normalize();
  }
}

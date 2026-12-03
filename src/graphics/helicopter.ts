/**
 * Builds the helicopter body, rotor assemblies, hook and cable. The campaign places these meshes using the state computed by heliSim.
 * Referenced by: relief.ts.
 */
import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';

/** Procedural medium rescue helicopter (white with a red stripe, open cabin door, side winch). Origin = ground contact, nose = -Z. */
export interface HeliRig {
  root: THREE.Group; // position/yaw here; pitch/roll on `body`
  body: THREE.Group;
  setRpm(rpm: number, t: number): void;
  winch: THREE.Vector3; // winch arm tip in `body` space
  cable: THREE.Line; // world-space line, updated by the caller
  hook: THREE.Mesh;
}
const rb = (w: number, h: number, d: number, r = 0.12) => new RoundedBoxGeometry(w, h, d, 3, r);
export function createHelicopter(): HeliRig {
  const root = new THREE.Group();
  root.name = 'RescueHelicopter';
  const body = new THREE.Group();
  root.add(body);
  const white = new THREE.MeshPhysicalMaterial({
    color: 0xf6c52e,
    roughness: 0.35,
    metalness: 0.3,
    clearcoat: 0.6,
  });
  const red = new THREE.MeshStandardMaterial({ color: 0xc42b2a, roughness: 0.45, metalness: 0.2 });
  const glass = new THREE.MeshPhysicalMaterial({
    color: 0x101a22,
    roughness: 0.05,
    metalness: 0.2,
    clearcoat: 1,
  });
  const grey = new THREE.MeshStandardMaterial({ color: 0x4b545b, roughness: 0.55, metalness: 0.6 });
  const dark = new THREE.MeshStandardMaterial({ color: 0x1c2024, roughness: 0.8 });
  const add = (
    g: THREE.BufferGeometry,
    m: THREE.Material,
    x: number,
    y: number,
    z: number,
    p: THREE.Object3D = body,
  ) => {
    const o = new THREE.Mesh(g, m);
    o.position.set(x, y, z);
    o.castShadow = true;
    p.add(o);
    return o;
  };
  // fuselage
  add(rb(2.5, 2.35, 6.4, 0.5), white, 0, 2.6, 0.2);
  const nose = add(new THREE.SphereGeometry(1.2, 20, 14), white, 0, 2.5, -3.0);
  nose.scale.set(1.04, 0.95, 1.35);
  add(rb(2.52, 0.3, 4.6, 0.1), red, 0, 2.0, 0.6); // red belly stripe
  add(rb(2.55, 0.12, 6.2, 0.05), red, 0, 3.15, 0.2); // roof accent
  const wind = add(
    new THREE.SphereGeometry(1.0, 18, 12, 0, Math.PI * 2, 0, Math.PI / 2.1),
    glass,
    0,
    2.9,
    -3.1,
  );
  wind.scale.set(1.0, 0.85, 1.3);
  wind.rotation.x = -0.5;
  for (const s of [-1, 1]) {
    add(rb(0.05, 0.8, 0.9, 0.02), glass, s * 1.28, 3.0, -2.0);
    add(rb(0.05, 0.8, 1.0, 0.02), glass, s * 1.28, 3.0, -0.8);
  }
  // open cabin door on the left (-x): dark interior + sliding door rail
  add(rb(0.06, 1.2, 1.9, 0.03), dark, -1.27, 2.6, 1.35);
  add(rb(0.12, 0.08, 2.3, 0.02), grey, -1.3, 3.25, 1.35);
  add(rb(0.12, 0.08, 2.3, 0.02), grey, -1.3, 1.95, 1.35);
  // Door runner, external step and search lamp remain fixed to the banking fuselage.
  add(rb(.11,.09,1.85,.03),grey,-1.51,1.61,1.25);
  for(const z of [.52,1.98])add(rb(.47,.08,.09,.02),grey,-1.31,1.62,z);
  const lamp=add(new THREE.SphereGeometry(.32,14,10),grey,.62,1.66,-2.78);
  lamp.scale.z=1.3;
  const lens=add(new THREE.CircleGeometry(.23,16),new THREE.MeshStandardMaterial({color:0xffefc7,emissive:0xffc67a,emissiveIntensity:.65}),.62,1.65,-3.09);
  lens.rotation.y=Math.PI;
  // engines, mast, hub
  add(rb(1.5, 0.8, 2.2, 0.25), grey, 0, 3.55, 0.6);
  for (const s of [-1, 1]) {
    const ex = add(new THREE.CylinderGeometry(0.22, 0.28, 0.9, 12), dark, s * 0.45, 3.6, 1.8);
    ex.rotation.x = Math.PI / 2;
  }
  add(new THREE.CylinderGeometry(0.18, 0.22, 0.8, 12), grey, 0, 4.1, 0.4);
  // tail boom and fins
  const boom = add(new THREE.CylinderGeometry(0.18, 0.5, 6.2, 14), white, 0, 2.9, 6.6);
  boom.rotation.x = Math.PI / 2;
  add(rb(0.12, 1.5, 1.2, 0.05), red, 0, 3.7, 9.4);
  const hs = add(rb(2.2, 0.08, 0.7, 0.03), white, 0, 3.0, 9.2);
  void hs;
  // main rotor (4 blades) with a translucent blur disc that fades in with rpm
  const rotor = new THREE.Group();
  rotor.position.set(0, 4.55, 0.4);
  body.add(rotor);
  const bladeMat = new THREE.MeshStandardMaterial({ color: 0x23282c, roughness: 0.6, metalness: 0.4 });
  const tipMat = new THREE.MeshStandardMaterial({ color: 0xc42b2a });
  for (let i = 0; i < 4; i++) {
    const arm = new THREE.Group();
    arm.rotation.y = (i * Math.PI) / 2;
    rotor.add(arm);
    const bl = new THREE.Mesh(new THREE.BoxGeometry(7.0, 0.06, 0.42), bladeMat);
    bl.position.x = 3.7;
    bl.castShadow = true;
    arm.add(bl);
    const tip = new THREE.Mesh(new THREE.BoxGeometry(0.9, 0.065, 0.43), tipMat);
    tip.position.x = 6.9;
    arm.add(tip);
  }
  const discMat = new THREE.MeshBasicMaterial({
    color: 0xd8dde0,
    transparent: true,
    opacity: 0,
    depthWrite: false,
    side: THREE.DoubleSide,
  });
  const disc = new THREE.Mesh(new THREE.CircleGeometry(7.3, 40), discMat);
  disc.rotation.x = -Math.PI / 2;
  disc.position.set(0, 4.58, 0.4);
  body.add(disc);
  // tail rotor
  const tail = new THREE.Group();
  tail.position.set(0.35, 3.9, 9.5);
  body.add(tail);
  for (let i = 0; i < 4; i++) {
    const b = new THREE.Mesh(new THREE.BoxGeometry(0.06, 0.9, 0.16), bladeMat);
    b.position.y = 0.45;
    const g = new THREE.Group();
    g.rotation.x = (i * Math.PI) / 2;
    g.add(b);
    tail.add(g);
  }
  // wheeled undercarriage like the reference aircraft
  for (const s of [-1, 1]) {
    add(new THREE.CylinderGeometry(0.05, 0.05, 1.0, 8), grey, s * 0.9, 1.35, 0.7).rotation.z = s * 0.3;
    const w = add(new THREE.CylinderGeometry(0.3, 0.3, 0.22, 16), dark, s * 1.05, 0.3, 0.7);
    w.rotation.z = Math.PI / 2;
  }
  add(new THREE.CylinderGeometry(0.04, 0.04, 0.9, 8), grey, 0, 1.3, -2.4);
  const nw = add(new THREE.CylinderGeometry(0.22, 0.22, 0.16, 14), dark, 0, 0.25, -2.4);
  nw.rotation.z = Math.PI / 2;
  add(rb(2.0, 0.1, 0.6, 0.03), grey, 0, 1.55, 0.7);
  // winch arm on the door side and a hook
  const winch = new THREE.Vector3(-1.8, 3.05, 1.2);
  add(rb(0.9, 0.12, 0.12, 0.03), grey, -1.5, 3.1, 1.2);
  add(rb(0.14, 0.5, 0.14, 0.03), grey, -1.05, 2.9, 1.2);
  add(new THREE.SphereGeometry(0.12, 10, 8), red, -1.95, 3.05, 1.2);
  // anti-collision light
  const beacon = add(
    new THREE.SphereGeometry(0.11, 8, 6),
    new THREE.MeshStandardMaterial({ color: 0xff2a2a, emissive: 0xff1a1a, emissiveIntensity: 2 }),
    0,
    3.28,
    4.2,
  );
  const hook = new THREE.Mesh(
    new THREE.BoxGeometry(0.24, 0.32, 0.24),
    new THREE.MeshStandardMaterial({ color: 0xe9a022, roughness: 0.5, metalness: 0.6 }),
  );
  hook.visible = false;
  const cable = new THREE.Line(
    new THREE.BufferGeometry().setFromPoints([new THREE.Vector3(), new THREE.Vector3(0, -1, 0)]),
    new THREE.LineBasicMaterial({ color: 0xdfe3e6 }),
  );
  cable.frustumCulled = false;
  cable.visible = false;
  let lastRotorTime=0;
  return {
    root,
    body,
    winch,
    cable,
    hook,
    setRpm(rpm, t) {
      const dt=Math.min(.12,Math.max(0,t-lastRotorTime));lastRotorTime=t;
      rotor.rotation.y-=dt*rpm*38;tail.rotation.x+=dt*rpm*70;
      discMat.opacity = Math.min(0.22, Math.max(0, (rpm - 0.35) * 0.32));
      const blink = Math.sin(t * 7) > 0.55;
      (beacon.material as THREE.MeshStandardMaterial).emissiveIntensity = blink ? 3 : 0.2;
    },
  };
}

// Geometry regression checks for the character, island vegetation and school.
// A canvas stub lets these checks run without a GPU. It only supplies the drawing API.
import assert from 'node:assert/strict';
import * as T from 'three';
import { createVillagerCharacterMesh, setVillagerPostureAndVest, createSchoolShelterMesh } from '../src/graphics/proceduralAssets';
import { buildShoals } from '../src/graphics/shoals';
import { SHELTER_CONFIG } from '../src/world/mapData';
const context = new Proxy({}, {
  get(_, key) {
    if (key === 'getImageData') return () => ({ data: new Uint8ClampedArray(128 * 128 * 4) });
    if (String(key).includes('Gradient')) return () => ({ addColorStop() {} });
    return () => {};
  }
});
Object.defineProperty(globalThis, 'document', { value: { createElement: () => ({ getContext: () => context }) } });
for (const outfit of ['saree', 'lungi_shirt', 'salwar', 'tupi_kurta'] as const) {
  const person = createVillagerCharacterMesh(outfit, 0x437681, 0xc87041);
  const arm = person.getObjectByName('rightArmPivot')!;
  const legs = person.getObjectByName('seatedLegs')!;
  arm.rotation.z = 2.3;
  setVillagerPostureAndVest(person, true, true);
  const hip = legs.children[0].getWorldPosition(new T.Vector3());
  const shoulder = arm.getWorldPosition(new T.Vector3());
  assert(hip.y > .06 && hip.y < .10);
  assert(shoulder.y - hip.y > .45);
  assert(Math.abs(arm.rotation.z) < .2);
  assert(legs.visible && person.getObjectByName('lifeJacket')!.visible);
  const thigh = legs.children[0].children[0].children[0] as T.Mesh;
  const geom = thigh.geometry;
  const pos = geom.getAttribute('position'), normal = geom.getAttribute('normal');
  let outward = 0;
  for (let i = 0; i < pos.count; i++)
    if (pos.getX(i)*normal.getX(i) + pos.getZ(i)*normal.getZ(i) > .001) outward++;
  assert(outward > pos.count * .55, 'thigh surface should face outward');
  setVillagerPostureAndVest(person, false, false);
  assert(!legs.visible && person.getObjectByName('standingLegs')!.visible);
  assert(!person.getObjectByName('lifeJacket')!.visible);
}
const scene = new T.Scene();
const shoals = buildShoals(scene, [], []);
assert(shoals.filter(s => s.solid).length > 0);
const grove = scene.children.at(-1)!;
assert(grove.children.length >= 6 && grove.position.y >= 1);
const school = createSchoolShelterMesh(1, new T.CanvasTexture({} as HTMLCanvasElement), new T.CanvasTexture({} as HTMLCanvasElement));
for (const slot of school.safeVillagerSlots.slice(0, 5)) {
  assert.equal(slot.y, SHELTER_CONFIG.verandaY);
  const localZ = slot.z - SHELTER_CONFIG.centerZ;
  assert(localZ > 3 && localZ < SHELTER_CONFIG.depth / 2);
}
console.log('PASS: four outfits board and stand, limbs face out, crowns have depth, school slots lie on the veranda.');

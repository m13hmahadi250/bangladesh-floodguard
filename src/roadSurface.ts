/**
 * Creates muddy sections along the road and returns a position test. The physics loop queries exactly the patches that the player can see.
 * Referenced by: relief.ts.
 */
import * as T from 'three';

// A deterministic local texture shared by mud strips. Alpha feathers the
// verge into the existing asphalt and the two dark ruts follow the road UVs.
export function addMud(scene: T.Scene, roadX: (z: number) => number, level: number) {
  // Rut position and shoulder placement repeat deterministically on reload.
  const strips=[4510,4210,3820,3430,2920,2410,2120,1860,1390,1030,795,535,345]
    .map((z,i)=>({z,length:34+(i%4)*9,offset:(i%2===0?1:-1)*2.4}));
  if(level===6) for(let z=805;z<=1050;z+=35) for(const offset of [-4,0,4]) strips.push({z,length:42,offset});
  const w = 192,
    h = 384,
    c = document.createElement('canvas');
  c.width = w;
  c.height = h;
  const ctx = c.getContext('2d')!,
    im = ctx.createImageData(w, h);
  let seed = 8321;
  for (let y = 0; y < h; y++)
    for (let x = 0; x < w; x++) {
      seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0;
      const u = x / w,
        v = y / h,
        n = seed / 4294967296;
      const groove = Math.exp(-Math.pow((Math.abs(u - 0.5) - 0.24) * 29, 2));
      const edge = Math.min(u, 1 - u, v, 1 - v) * 11 + 0.1 * Math.sin(y * 0.09 + x * 0.05);
      const shade = 5 * Math.sin(y * 0.11 + u * 6) + 20 * n - 20 * groove;
      const i = 4 * (x + y * w);
      im.data.set([92 + shade, 72 + shade, 49 + shade, Math.max(0, Math.min(1, edge)) * 235], i);
    }
  ctx.putImageData(im, 0, 0);
  const map = new T.CanvasTexture(c);
  map.colorSpace = T.SRGBColorSpace;
  const material = new T.MeshStandardMaterial({
    map,
    transparent: true,
    depthWrite: false,
    roughness: 0.58,
    polygonOffset: true,
    polygonOffsetFactor: -3,
  });
  // Align the visual patch with the road centre at this section.
  for (const strip of strips) {
    const g = new T.PlaneGeometry(5.4, strip.length, 10, 40);
    g.rotateX(-Math.PI / 2);
    const attr = g.getAttribute('position');
    for (let i = 0; i < attr.count; i++) {
      const z = strip.z + attr.getZ(i);
      attr.setXYZ(i, roadX(z) + strip.offset + attr.getX(i), 1.337+.046*(.5+.5*Math.sin(z*1.8))+.03*Math.cos(attr.getX(i)*2.4+z*.83), z);
    }
    g.computeVertexNormals();g.computeBoundingSphere();
    const mesh = new T.Mesh(g, material);
    mesh.receiveShadow = true;
    scene.add(mesh);
  }
  return (x: number, z: number) =>
    strips.some((s) => Math.abs(z - s.z) < s.length / 2 && Math.abs(x - roadX(z) - s.offset) < 2.55);
}

/**
 * Represents footprints in the horizontal XZ plane. Separating-axis tests detect overlap between vehicles, crane loads and dock obstacles.
 * Referenced by: relief.ts, trailerSim.ts.
 */
/** Small 2D helpers shared by the trailer, the parking bays and the crane clearance checks (pure, no three.js). */
export type V2 = [number, number];
export interface Rect {
  minx: number;
  maxx: number;
  minz: number;
  maxz: number;
}
export interface Obstacle extends Rect {
  name: string;
  miny: number;
  maxy: number;
}

/** Corners of an oriented box. (fx,fz) is its forward unit vector; front/back are extents along it. */
export function obb(
  cx: number,
  cz: number,
  fx: number,
  fz: number,
  front: number,
  back: number,
  halfW: number,
): V2[] {
  const rx = -fz,
    rz = fx; // right-hand side in the xz plane
  return [
    [cx + fx * front + rx * halfW, cz + fz * front + rz * halfW],
    [cx + fx * front - rx * halfW, cz + fz * front - rz * halfW],
    [cx - fx * back - rx * halfW, cz - fz * back - rz * halfW],
    [cx - fx * back + rx * halfW, cz - fz * back + rz * halfW],
  ];
}

export const cornersInsideRect = (c: V2[], r: Rect, margin = 0) =>
  c.every(
    ([x, z]) => x >= r.minx + margin && x <= r.maxx - margin && z >= r.minz + margin && z <= r.maxz - margin,
  );

/** Separating-axis test between an oriented box and an axis-aligned rectangle. */
export function obbOverlapsRect(c: V2[], r: Rect): boolean {
  const xs = c.map((p) => p[0]),
    zs = c.map((p) => p[1]);
  if (
    Math.max(...xs) < r.minx ||
    Math.min(...xs) > r.maxx ||
    Math.max(...zs) < r.minz ||
    Math.min(...zs) > r.maxz
  )
    return false;
  const rc: V2[] = [
    [r.minx, r.minz],
    [r.maxx, r.minz],
    [r.maxx, r.maxz],
    [r.minx, r.maxz],
  ];
  for (let i = 0; i < 2; i++) {
    const a = c[i],
      b = c[i + 1];
    const ax = -(b[1] - a[1]),
      az = b[0] - a[0];
    const proj = (pts: V2[]) => pts.map((p) => p[0] * ax + p[1] * az);
    const pa = proj(c),
      pb = proj(rc);
    if (Math.max(...pa) < Math.min(...pb) || Math.max(...pb) < Math.min(...pa)) return false;
  }
  return true;
}

/** Which named obstacle (if any) an oriented item (with a vertical extent) touches. */
export function hitObstacle(
  c: V2[],
  y0: number,
  y1: number,
  obstacles: Obstacle[],
  margin = 0,
): Obstacle | null {
  for (const o of obstacles) {
    if (y1 < o.miny || y0 > o.maxy) continue;
    const r = { minx: o.minx - margin, maxx: o.maxx + margin, minz: o.minz - margin, maxz: o.maxz + margin };
    if (obbOverlapsRect(c, r)) return o;
  }
  return null;
}

export const wrapPi = (a: number) => {
  while (a > Math.PI) a -= 2 * Math.PI;
  while (a < -Math.PI) a += 2 * Math.PI;
  return a;
};

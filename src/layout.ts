// Read-only reconstruction of the finished surroundings. The builders in
// site.ts, city.ts and planting.ts register one template per object, and
// environment-layout.json places them.
import layout from "../environment-layout.json";
import * as T from "three";
import { scene, collect, V, up, obstacles, type Piece } from "./core";
import { streets } from "./streets";
export type Triple = [number, number, number];
export interface Item {
  id: string;
  type: string;
  template: string;
  position: Triple;
  rotation: number;
  dimensions: Triple;
  parentBed?: string;
  road?: {
    points: Triple[];
    width: number;
    pavement: number;
    curve: boolean;
    pedestrian: boolean;
    crossings: number[];
  };
}
const objects = layout.objects as unknown as Item[];
const wanted = new Set(objects.map((o) => o.template));
const templates = new Map<string, { parts: Piece[]; collision: number[][] }>();
const matrix = (o: Pick<Item, "position" | "rotation" | "dimensions">) =>
  new T.Matrix4().compose(
    V(...o.position),
    new T.Quaternion().setFromAxisAngle(up, (o.rotation * Math.PI) / 180),
    V(...o.dimensions),
  );
export function register(
  type: string,
  position: Triple,
  dimensions: Triple,
  yaw: number,
  draw: () => void,
  id = type + "-" + position[0].toFixed(2) + "-" + position[2].toFixed(2),
) {
  const first = scene.children.length,
    n = obstacles.length;
  // Always draw: every template advances the shared random sequence that
  // shapes the ones after it, whether or not the layout still uses it.
  const parts = collect(draw);
  const collision = obstacles.splice(n);
  const meshes = scene.children.slice(first) as T.Mesh[];
  scene.remove(...meshes);
  if (!wanted.has(id)) return;
  for (const m of meshes) {
    m.updateMatrix();
    parts.push({
      g: m.geometry,
      m: m.material as T.Material,
      matrix: m.matrix,
      tint: new T.Color(0xffffff),
      shadow: m.castShadow,
    });
  }
  const inverse = matrix({
    position,
    rotation: (yaw * 180) / Math.PI,
    dimensions,
  }).invert();
  for (const p of parts) p.matrix.premultiply(inverse);
  templates.set(id, { parts, collision });
}
export function environment() {
  const group = new T.Group();
  group.name = "Surroundings";
  scene.add(group);
  const batches = new Map<string, { p: Piece; matrix: T.Matrix4 }[]>();
  for (const o of objects) {
    if (o.road) continue;
    const { parts, collision } = templates.get(o.template)!;
    const m = matrix(o);
    for (const p of parts) {
      const key = [
        p.g.id,
        p.m.uuid,
        p.shadow,
        Math.floor(o.position[0] / 155),
        Math.floor(o.position[2] / 155),
      ].join("/");
      if (!batches.has(key)) batches.set(key, []);
      batches
        .get(key)!
        .push({ p, matrix: new T.Matrix4().multiplyMatrices(m, p.matrix) });
    }
    for (const [, , r, d] of collision) {
      const [x, , z] = o.position;
      obstacles.push(
        d
          ? [
              x,
              z,
              Math.max(r, o.dimensions[0] * 0.5),
              Math.max(d, o.dimensions[2] * 0.5),
            ]
          : [x, z, r],
      );
    }
  }
  for (const list of batches.values()) {
    const { g, m, shadow } = list[0].p,
      mesh = new T.InstancedMesh(g, m, list.length);
    mesh.castShadow = shadow;
    mesh.receiveShadow = true;
    list.forEach(({ p, matrix }, i) => {
      mesh.setMatrixAt(i, matrix);
      mesh.setColorAt(i, p.tint);
    });
    group.add(mesh);
  }
  streets(
    group,
    objects.filter((o) => o.road),
  );
  templates.clear();
}

const beds = objects.filter((o) => o.type === "bed");
export function inBed(x: number, z: number) {
  for (const o of beds) {
    const a = (o.rotation * Math.PI) / 180,
      u = x - o.position[0],
      v = z - o.position[2];
    const w = o.dimensions[0] * 0.5,
      d = o.dimensions[2] * 0.5;
    const f = o.template === "island" ? 0.48 : 0.12;
    const dx = Math.max(
      0,
      Math.abs(u * Math.cos(a) - v * Math.sin(a)) - w * (1 - f),
    );
    const dz = Math.max(
      0,
      Math.abs(v * Math.cos(a) + u * Math.sin(a)) - d * (1 - f),
    );
    if ((dx / (w * f + 0.18)) ** 2 + (dz / (d * f + 0.18)) ** 2 < 1)
      return true;
  }
  return false;
}

import * as T from "three";
import { V, Surface, type Vec } from "./core";
import { stone, asphalt, concrete, iron, lamp } from "./materials";
import { pavingSlab, apron } from "./plaza";

let rim: number[][] = [];
export function inCut(x: number, z: number) {
  let inside = false;
  for (let i = 0, j = rim.length - 1; i < rim.length; j = i++) {
    const [a, b] = rim[j],
      [c, d] = rim[i];
    if (z > b != z > d && x < a + ((c - a) * (z - b)) / (d - b))
      inside = !inside;
  }
  return inside;
}
export function foundations(group: T.Group, cut: number[][]) {
  rim = cut;
  const outside = [
    [-1350, -1350],
    [1350, -1350],
    [1350, 1350],
    [-1350, 1350],
  ];
  // The open trench cuts both terrain skins. The approach from the west
  // is paved up to the tree line, independently of the underground carriageway.
  const square = [
    [-272, -162],
    [119, -162],
    [119, 162],
    [-272, 162],
  ];
  for (const [g, m] of [
    [pavingSlab(outside, [square], -1.69, false), asphalt],
    [pavingSlab(square, rim.length ? [rim] : [], -1.602, false), apron()],
  ] as const) {
    const o = new T.Mesh(g, m);
    o.receiveShadow = true;
    group.add(o);
  }
}
const walls = [concrete, stone, asphalt, iron, lamp].map((m) => {
  const a = m.clone();
  a.side = T.DoubleSide;
  a.vertexColors = true;
  return a;
});
export function portal(
  group: T.Group,
  pts: Vec[],
  dirs: Vec[],
  w: number,
  length: number,
) {
  const ds = length / (pts.length - 1),
    count = Math.min(pts.length - 1, Math.ceil(57 / ds));
  const edge = w + 0.42,
    surfaces = walls.map(() => new Surface());
  const row = (i: number, u: number, y: number) =>
    pts[i].clone().addScaledVector(dirs[i], u).setY(y);
  const left: number[][] = [],
    right: number[][] = [];
  const top = -1.59;
  for (let i = 0; i <= count; i++) {
    const t = i / count;
    pts[i].y -= 5.08 * (1 - t * t * (3 - 2 * t));
    for (const s of [-1, 1]) {
      const p = row(i, s * edge, 0);
      (s < 0 ? left : right).push([p.x, p.z]);
    }
  }
  const add = (k: number, a: Vec, b: Vec, c: Vec, d: Vec, lo = 1, hi = lo) =>
    surfaces[k].quad(
      a,
      b,
      c,
      d,
      a.distanceTo(b) / 4,
      b.distanceTo(c) / 4,
      lo,
      hi,
    );
  for (let i = 0; i < count; i++) {
    for (const s of [-1, 1]) {
      const u = s * (w + 0.07),
        v = s * (edge + 0.035),
        h = top + 0.34;
      const f = (j: number, x: number) => row(j, x, pts[j].y - 0.27);
      const shade =
        (0.74 + 0.18 * Math.min(i / 7, 1)) * (i % 3 === 0 ? 0.97 : 1);
      add(
        0,
        f(i, u),
        f(i + 1, u),
        row(i + 1, u, h),
        row(i, u, h),
        0.27 * shade,
        shade,
      );
      add(1, f(i, v), f(i + 1, v), row(i + 1, v, h), row(i, v, h));
      add(0, row(i, u, h), row(i + 1, u, h), row(i + 1, v, h), row(i, v, h));
      if (i % 4 === 1 && i < count * 0.65) {
        const y = pts[i].y + 1.14;
        for (const [k, d, r] of [
          [3, 0.026, 0.13],
          [4, 0.047, 0.07],
        ]) {
          const p = row(i, u - s * d, y),
            q = p.clone().lerp(row(i + 1, u - s * d, y), 0.32);
          add(
            k,
            p.clone().add(V(0, -r)),
            q.clone().add(V(0, -r)),
            q.clone().add(V(0, r)),
            p.clone().add(V(0, r)),
          );
        }
      }
    }
  }
  const forward = V(-dirs[0].z, 0, dirs[0].x);
  const local = (u: number, y: number, l: number) =>
    row(0, u, y).addScaledVector(forward, l);
  const floor = pts[0].y,
    ceiling = top - 0.49;
  // The clear opening has radiused wall heads. The recessed liner and
  // diminishing luminance lead into a short, closed continuation below grade.
  const profile = [[-w, floor - 0.04]];
  for (let i = 0; i <= 10; i++) {
    let a = (i * Math.PI) / 20;
    profile.push([
      -w + 1.1 * (1 - Math.cos(a)),
      ceiling - 1.1 * (1 - Math.sin(a)),
    ]);
  }
  profile.push(
    ...profile
      .slice()
      .reverse()
      .map(([u, y]) => [-u, y]),
  );
  for (let i = 1; i < profile.length; i++) {
    const [u, y] = profile[i - 1],
      [v, h] = profile[i];
    const back = (a: number, b: number, l: number) => local(a, b, l);
    for (const [from, to, lo, hi] of [
      [0, -3, 0.55, 0.16],
      [-3, -23, 0.16, 0.008],
    ])
      add(
        1,
        back(u, y, from),
        back(v, h, from),
        back(v, h, to),
        back(u, y, to),
        lo,
        hi,
      );
    add(
      0,
      local(u, y, 0.015),
      local(v, h, 0.015),
      local(v, top + 0.018, 0.015),
      local(u, top + 0.018, 0.015),
      0.71,
      1,
    );
  }
  add(
    2,
    local(-w, floor, 0),
    local(w, floor, 0),
    local(w, floor, -23),
    local(-w, floor, -23),
    0.95,
    0.01,
  );
  add(
    3,
    local(-w, floor, -23),
    local(w, floor, -23),
    local(w, ceiling, -23),
    local(-w, ceiling, -23),
    0.015,
  );
  for (const s of [-1, 1]) {
    add(
      1,
      local(s * w, floor, 0),
      local(s * edge, floor, 0),
      local(s * edge, top + 0.34, 0),
      local(s * w, top + 0.34, 0),
    );
    for (let i = 1; i < 21; i += 4) {
      const a = local(s * (w - 0.065), floor + 1.1, -i);
      add(
        4,
        a,
        a.clone().addScaledVector(forward, -0.52),
        a.clone().addScaledVector(forward, -0.52).add(V(0, 0.1)),
        a.clone().add(V(0, 0.1)),
      );
    }
  }
  surfaces.forEach((s, i) => {
    const a = new T.Mesh(s.geometry(), walls[i]);
    a.receiveShadow = true;
    a.castShadow = i === 0;
    group.add(a);
  });
  return left.concat(right.reverse());
}

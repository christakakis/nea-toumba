import * as T from "three";
import { mesh, box, pi } from "./core";
import { concrete, std } from "./materials";
type Ring = number[][];
// Normalized outlines measured off the four successive reveals in D4.
export const glyphs: Ring[][] = [
  [
    [
      [0, 0],
      [0, 1],
      [1, 1],
      [1, 0],
      [0.7, 0],
      [0.7, 0.74],
      [0.3, 0.74],
      [0.3, 0],
    ],
  ],
  [
    [
      [0, 0],
      [0.318, 1],
      [0.682, 1],
      [1, 0],
      [0.71, 0],
      [0.65, 0.21],
      [0.35, 0.21],
      [0.29, 0],
    ],
    [
      [0.397, 0.41],
      [0.5, 0.765],
      [0.603, 0.41],
    ],
  ],
  [
    [
      [0, 0.075],
      [0, 0.925],
      [0.055, 0.987],
      [0.11, 1],
      [0.89, 1],
      [0.96, 0.98],
      [1, 0.93],
      [1, 0.07],
      [0.94, 0.014],
      [0.89, 0],
      [0.11, 0],
      [0.053, 0.014],
    ],
    [
      [0.29, 0.263],
      [0.29, 0.737],
      [0.71, 0.737],
      [0.71, 0.263],
    ],
  ],
  [
    [
      [0, 0],
      [0, 1],
      [0.29, 1],
      [0.29, 0.61],
      [0.66, 1],
      [1, 1],
      [0.54, 0.51],
      [1, 0],
      [0.65, 0],
      [0.29, 0.4],
      [0.29, 0],
    ],
  ],
];
export function glyph(n: number, w: number, h: number, inverse = false) {
  const paths = glyphs[n].map(
    (r) =>
      new T.Shape(
        r.map(([x, y]) => new T.Vector2((x - 0.5) * w, (y - 0.5) * h)),
      ),
  );
  if (!inverse) {
    if (paths[1]) paths[0].holes.push(paths[1]);
    return paths[0];
  }
  const slab = new T.Shape(
    [
      [-1.65, -2.43],
      [1.65, -2.43],
      [1.65, 2.43],
      [-1.65, 2.43],
    ].map(([x, y]) => new T.Vector2(x, y)),
  );
  slab.holes.push(paths[0]);
  return paths[1] ? [slab, paths[1]] : [slab];
}
const reveal = std(0xb6a798, 0.83);
export function returns() {
  for (let n = 0; n < 4; n++) {
    let z = -4 + (n - 1.5) * 8.27 - 2.19,
      x = -84.63 + 0.0005 * (z + 4) ** 2,
      a = -pi / 2 - 0.39;
    const slab = new T.ExtrudeGeometry(glyph(n, 2.1, 2.39, true), {
      depth: 0.235,
      bevelSegments: 2,
      bevelSize: 0.017,
      bevelThickness: 0.018,
    });
    const pier = mesh(slab, concrete);
    pier.rotation.y = a;
    pier.position.set(x, 7.55, z);
    box(
      reveal,
      x - 0.13 * Math.sin(a),
      7.55,
      z - 0.13 * Math.cos(a),
      3.3,
      4.87,
      0.2,
      a,
    );
    // Anchor the reveal in the inclined bay, including the soffit above.
    box(concrete, x + 0.97, 9.98, z, 3.65, 0.18, 3.36);
    box(concrete, x + 1.69, 7.53, z - 1.42, 2.22, 4.87, 0.17);
    // Outer jamb and deep shadow return close each sawtooth against the curtain wall.
    box(concrete, x + 0.95, 7.55, z + 1.55, 3.19, 4.88, 0.16);
  }
}

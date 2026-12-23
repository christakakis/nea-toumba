import { register } from "./layout";
import * as T from "three";
import {
  ground,
  V,
  box,
  beam,
  mesh,
  Surface,
  pi,
  canvas,
  instance
} from "./core";
import {
  stone,
  concrete,
  steel, std, iron, glass,
  chalk,
  noise
} from "./materials";
const pool = std(0x67c8e8, 0.17, 0.08, {
  transparent: true,
  opacity: 0.69,
  bumpMap: noise(512, 39),
  bumpScale: 0.036,
  envMapIntensity: 1.75,
  depthWrite: false,
});
const red = std(0xaa3e37, 0.5),
  tile = std(0x89bfd3),
  lane = std(0x1d3858);
export function aquatic() {
  // Municipal pool, 50 m basin with eight lanes and a west-side access opening
  const cx = 38,
    cz = -141;
  function part(
    m: T.Material,
    x: number,
    y: number,
    z: number,
    w: number,
    h: number,
    d: number,
  ) {
    box(m, x + cx, y, z + cz, w, h, d);
  }
  part(concrete, 0, -0.8, 0, 65, 1.66, 32);
  part(tile, 0, 0.071, 0, 50, 0.08, 22);
  for (let i = 0; i < 8; i++) {
    let z = (i - 3.5) * 2.75;
    part(lane, 0, 0.12, z, 46, 0.025, 0.21);
    for (let s of [-1, 1]) {
      part(lane, 23 * s, 0.12, z, 0.24, 0.025, 1.06);
      part(steel, 25.69 * s, 0.54, z, 0.32, 0.56, 0.32);
      part(chalk, 25.69 * s, 0.85, z, 0.73, 0.11, 0.73);
    }
    if (i < 7)
      for (let k = 0; k < 50; k++)
        part(
          k < 5 || k >= 45 ? red : k % 2 ? chalk : lane,
          -24.5 + k,
          0.267,
          z + 1.375,
          0.99,
          0.063,
          0.078,
        );
  }
  ground(pool, cx, 0.245, cz, 50, 22, 0, 5);
  for (let s of [-1, 1]) {
    part(chalk, 0, 0.26, s * 11.11, 50.4, 0.33, 0.23);
    part(chalk, 25.1 * s, 0.24, 0, 0.24, 0.33, 22.17);
    part(concrete, 32.43 * s, 1.13, -2.62, 0.35, 3.54, 25.8);
    part(concrete, 31 * s, 1.11, 14, 2.95, 3.57, 3.88);
    for (let i = 0; i < 6; i++)
      part(iron, s * 32.61, 1.21, -10 + i * 3.47, 0.07, 0.45, 1.14);
  }
  part(concrete, 0, 1.05, 15.92, 65, 3.39, 0.33);
  for (let i = 0; i < 18; i++)
    part(iron, -29 + i * 3.4, 1.43, 16.14, 1.26, 0.43, 0.09);
  part(concrete, 0, 1.95, -22.3, 65, 7, 9);
  part(glass, 0, 3.56, -26.91, 63, 2.04, 0.21);
  part(glass, 0, 4.56, -17.74, 63, 1.5, 0.21);
  part(stone, 0, 5.64, -22.3, 65.6, 0.41, 9.73);
  for (let i = 0; i < 12; i++) {
    const x = -29.6 + i * 5.4;
    for (let s of [-1, 1]) {
      part(concrete, x, 2.81, -22.3 + s * 4.68, 0.34, 5.57, 0.32);
      if (s === 1) part(steel, x, 5.96, -22.3 + s * 2.7, 1.2, 0.24, 1.21);
      if (s === 1) part(glass, x, 6.12, -22.3 + s * 2.7, 0.98, 0.12, 0.97);
    }
  }
  for (let r = 0; r < 7; r++) {
    const z = -12.5 - 0.76 * r,
      y = 0.44 + r * 0.48;
    part(concrete, 0, y / 2, z, 61, y, 0.8);
    for (let n = -54; n <= 54; n++)
      if (Math.abs(n) % 26 > 2) {
        part(
          r % 2 === 0 && Math.abs(n) % 13 > 2 ? red : chalk,
          n * 0.54,
          y + 0.108,
          z,
          0.468,
          0.206,
          0.477,
        );
      }
  }
  for (let side of [-1, 1])
    part(concrete, side * 30, 2.17, -14.5, 4.3, 4.34, 6.4);
}
const grille = canvas(128, 128, (c) => {
  c.lineWidth = 2.2;
  c.strokeStyle = "#2d3432";
  for (let i = -128; i <= 256; i += 16) {
    c.beginPath();
    c.moveTo(i, 0);
    c.lineTo(i + 128, 128);
    c.moveTo(i, 0);
    c.lineTo(i - 128, 128);
    c.stroke();
  }
});
const fence = std(0x8e9ca4, 0.59, 0.22, {
  side: T.DoubleSide,
  map: grille,
  transparent: true,
  opacity: 0.83,
  depthWrite: false,
});
function boundary(coords: number[][]) {
  const box = new T.Box3().setFromPoints(coords.map(([x, z]) => V(x, 0, z)));
  const c = box.getCenter(V()),
    d = box.getSize(V());
  register("fence", [c.x, 0, c.z], [d.x, 3.8, d.z], 0, () => drawFence(coords));
}
function drawFence(coords: number[][]) {
  const s = new Surface();
  for (let i = 0; i < coords.length; i++) {
    const [x, z] = coords[i],
      [X, Z] = coords[(i + 1) % coords.length];
    const a = V(x, 0.32, z),
      b = V(X, 0.32, Z);
    const between = (u: number, v: number) => {
      let l = a.clone().lerp(b, u),
        r = a.clone().lerp(b, v);
      s.quad(l, r, r.clone().setY(3.75), l.clone().setY(3.75));
    };
    if (i === 0) {
      between(0, 0.45);
      between(0.55, 1);
    } else between(0, 1);
    const count = Math.ceil(a.distanceTo(b) / 3.2);
    for (let j = 0; j < count; j++) {
      if (i === 0 && Math.abs(j / count - 0.5) < 0.05) continue;
      const p = a.clone().lerp(b, j / count);
      beam(iron, p, p.clone().setY(3.81), 0.088);
    }
    if (i === 0) {
      const a1 = a.clone().lerp(b, 0.45),
        b1 = a.clone().lerp(b, 0.55);
      beam(concrete, a, a1, 0.56, false);
      beam(concrete, b1, b, 0.56, false);
      for (const v of [a1, b1])
        beam(concrete, v.clone().setY(0), v.clone().setY(4), 0.37, false);
      beam(iron, a1.clone().setY(0.09), b1.clone().setY(0.09), 0.13, false);
    } else beam(concrete, a, b, 0.56, false);
    beam(iron, a.clone().setY(3.74), b.clone().setY(3.74), 0.077);
  }
  s.end(fence, false);
}
export function school() {
  const grounds = std(0xb7afa4),
    clay = std(0x977164);
  const corners = [
    [-183, -134],
    [-81, -134],
    [-83, -113],
    [-173, -1],
    [-192, -13],
  ];
  const parcel = new T.ShapeGeometry(
    new T.Shape(corners.map(([x, z]) => new T.Vector2(x, -z))),
  );
  parcel.rotateX(-pi / 2);
  mesh(parcel, grounds, false).position.y = 0.015;
  for (let i = 0; i < corners.length; i++) {
    const [x, z] = corners[i],
      [X, Z] = corners[(i + 1) % corners.length];
    box(
      stone,
      (x + X) / 2,
      -0.81,
      (z + Z) / 2,
      Math.hypot(X - x, Z - z),
      1.68,
      0.31,
      -Math.atan2(Z - z, X - x),
    );
  }
  boundary([
    corners[0],
    corners[1],
    corners[2],
    [-114.5, -73.8],
    [-187.32, -73.8],
  ]);
  boundary(
    [[-187.32, -73.8], [-114.5, -73.8], corners[3], corners[4]].reverse(),
  );
  // Cross-fence between the two northwestern properties

  for (const z of [-63, -4]) {
    box(grounds, 140, -0.83, z, 47, 1.69, 56);
    boundary([
      [116.5, z + 28],
      [116.5, z - 28],
      [163.5, z - 28],
      [163.5, z + 28],
    ]);
  }
  const slab = new T.PlaneGeometry(30, 17).rotateX(-pi / 2),
    flat = new T.Quaternion().setFromAxisAngle(V(1, 0, 0), -pi / 2),
    one = V(1, 1, 1),
    torus = new T.TorusGeometry(0.23, 0.026, 6, 24),
    centre = new T.RingGeometry(1.75, 1.84, 42),
    arcs = [1, -1].map(
      (s) => new T.RingGeometry(6.65, 6.75, 48, 1, (s * pi) / 2, pi),
    );
  for (let [x, z] of [
    [-139, -89],
    [-153, -52],
    [132.5, -59],
    [132.5, 0],
    [-108, -111],
  ]) {
    register("court", [x, 0, z], [30, 3.91, 17], 0, () => {
      instance(slab, clay, V(x, 0.042, z), one, 0, 0xffffff, false);
      for (const s of [-1, 1]) {
        box(chalk, x, 0.057, z + s * 7.5, 28, 0.02, 0.094);
        box(chalk, x + 14 * s, 0.057, z, 0.091, 0.02, 15);
        for (let k of [-1, 1])
          box(chalk, x + 11 * s, 0.055, z + 2.42 * k, 6, 0.02, 0.078);
        box(chalk, x + 8.1 * s, 0.055, z, 0.09, 0.02, 4.86);
        box(steel, x + s * 14.66, 1.69, z, 0.15, 3.35, 0.15);
        box(chalk, x + s * 13.21, 3.36, z, 0.094, 1.08, 1.8);
        box(iron, x + s * 13.89, 3.26, z, 1.63, 0.105, 0.1);
        instance(torus, red, V(x + s * 12.89, 3.07, z), one, flat);
        instance(
          arcs[s === 1 ? 0 : 1],
          chalk,
          V(x + 12.61 * s, 0.061, z),
          one,
          flat,
          0xffffff,
          false,
        );
      }
      box(chalk, x, 0.057, z, 0.093, 0.017, 15);
      instance(centre, chalk, V(x, 0.063, z), one, flat, 0xffffff, false);
    });
  }
  for (let i = 0; i < 7; i++)
    box(
      concrete,
      -142,
      0.14 + i * 0.21,
      -99 - i * 0.72,
      51,
      0.34 + i * 0.42,
      0.74,
    );
}

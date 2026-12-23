import { plantingAssets } from "./planting";
import { register, environment } from "./layout";
import { street, bridge, church } from "./city";
import { tree, shrubs } from "./trees";
import { plaza, level } from "./plaza";
import { aquatic, school } from "./neighbours";
import * as T from "three";
import {
  V,
  box,
  beam, collect,
  rand,
  pi,
  ground,
  instance,
  obstacles,
  Surface
} from "./core";
import {
  noise,
  std,
  iron,
  steel,
  stone, dark, contact,
  paving, concrete,
  glass,
  lamp,
  office
} from "./materials";
import { halo } from "./roof";
const wood = std(0x865f3e),
  red = std(0x925c45);
const shade = new T.PlaneGeometry(1, 1).rotateX(-pi / 2);
function light(x: number, z: number, y = 0) {
  register("light", [x, y, z], [0.95, 6, 0.48], 0, () => {
    beam(iron, V(x, y, z), V(x, y + 5.9, z), 0.128);
    box(iron, x, y + 5.87, z, 0.95, 0.135, 0.48);
    box(lamp, x, y + 5.79, z, 0.82, 0.055, 0.38);
    halo(V(x, y + 5.56, z), 4.65);
    obstacles.push([x, z, 0.32]);
  });
}
function bench(x: number, z: number, y = 0) {
  register("bench", [x, y, z], [0.71, 0.52, 2.58], 0, () => {
    for (let d of [-0.98, 0.98])
      box(iron, x, y + 0.21, z + d, 0.63, 0.42, 0.125);
    for (let n = -2; n <= 2; n++)
      box(wood, x + n * 0.135, y + 0.468, z, 0.123, 0.093, 2.58);
    obstacles.push([x, z, 0.65, 1.61]);
    instance(
      shade,
      contact,
      V(x, y + 0.043, z),
      V(1.7, 1, 4.4),
      0,
      0xffffff,
      false,
    );
  });
}
const wall = std(0xeeeae0, 0.91, 0, { map: noise(128, 12, 225) });
const cityColors = [0xd9c7af, 0xe5ddd4, 0xb3ada3, 0xfff1de, 0xd9c5b7, 0xd6d4cb];
let schoolCount = 0;
function block(
  x: number,
  z: number,
  w: number,
  d: number,
  h: number,
  angle = 0,
  near = true,
) {
  register(
    schoolCount++ < 7 ? "school" : "building",
    [x, 0, z],
    [w, h, d],
    angle,
    () => drawBlock(x, z, w, d, h, angle, near),
  );
}
function drawBlock(
  x: number,
  z: number,
  w: number,
  d: number,
  h: number,
  angle = 0,
  near = true,
) {
  const c = cityColors[Math.floor(rand() * cityColors.length)],
    co = Math.cos(angle),
    si = Math.sin(angle);
  function part(
    m: T.Material,
    u: number,
    y: number,
    v: number,
    W: number,
    H: number,
    D: number,
    col = 0xffffff,
    cast = false,
  ) {
    box(
      m,
      x + u * co + v * si,
      y,
      z + v * co - u * si,
      W,
      H,
      D,
      angle,
      col,
      cast,
    );
  }
  part(wall, 0, h * 0.5 - 0.92, 0, w, h + 1.84, d, c, true);
  part(stone, 0, h + 0.14, 0, w + 0.46, 0.28, d + 0.46);
  part(concrete, 1, h + 1.16, -1, w * 0.26, 2.1, d * 0.33, c);
  if (near) {
    for (let k = 0; k < 4; k++) {
      const x0 = -w * 0.32 + k * 3.46;
      part(iron, x0, h + 0.56, d * 0.29, 2.09, 0.76, 0.14);
      part(steel, x0, h + 0.98, d * 0.29, 2.07, 0.23, 0.55);
    }
    for (const s of [-1, 1]) {
      part(wall, 0, h + 0.55, s * (d / 2 - 0.16), w, 0.9, 0.28, c);
      part(wall, s * (w / 2 - 0.16), h + 0.55, 0, 0.26, 0.9, d, c);
    }
    for (let i = 0; i < 4; i++) {
      let u = rand() * w * 0.65 - w * 0.32,
        v = rand() * d * 0.65 - d * 0.32;
      part(steel, u, h + 0.7, v, 1.4, 0.84, 0.82);
      part(iron, u, h + 0.86, v + 0.55, 1.6, 0.09, 0.75);
    }
  }
  let tint = rand() < 0.52 ? 0xffdda8 : 0xbac7ce;
  for (let y = 2; y < h - 1; y += near ? 3.14 : 5.7) {
    for (let s of [-1, 1]) {
      part(glass, 0, y, s * d * 0.5, w * 0.9, 1.74, 0.083);
      part(glass, s * w * 0.5, y, 0, 0.082, 1.66, d * 0.83);
      if (rand() < 0.43)
        part(
          office,
          w * (rand() - 0.5) * 0.57,
          y,
          s * (d * 0.5 + 0.056),
          w * 0.22,
          1.5,
          0.04,
          tint,
        );
      if (near) {
        for (let l = -3; l <= 3; l++) {
          if (rand() < 0.53)
            part(wall, l * w * 0.134, y, s * d * 0.5, 0.92, 2.1, 0.23, c);
          if (rand() < 0.47)
            part(wall, s * w * 0.5, y, l * d * 0.136, 0.27, 2.27, 0.97, c);
          if (rand() < 0.19)
            part(
              wall,
              l * w * 0.134,
              y + 0.92,
              s * (d * 0.5 + 0.65),
              w * 0.145,
              0.28,
              1.34,
              [0x94a58a, 0xeed7b2, 0xa9aea8][Math.floor(rand() * 3)],
            );
        }
        part(
          concrete,
          0,
          y - 1.11,
          s * (d * 0.5 + 0.44),
          w + 0.19,
          0.28,
          1.85,
          c,
        );
        part(iron, 0, y - 0.26, s * (d * 0.5 + 1.29), w, 0.085, 0.07);
        part(
          concrete,
          s * (w * 0.5 + 0.22),
          y - 1.11,
          0,
          1.39,
          0.24,
          d + 0.48,
          c,
        );
        for (let j = -2; j <= 2; j++) {
          part(
            concrete,
            j * w * 0.178,
            y,
            s * (d * 0.5 + 0.13),
            0.47,
            2.94,
            0.76,
            c,
          );
          part(
            iron,
            j * w * 0.208,
            y - 0.74,
            s * (d * 0.5 + 1.29),
            0.045,
            0.95,
            0.058,
          );
        }
      }
    }
  }
}
export function site() {
  plaza();
  street();
  bridge();
  church();
  ground(paving, 29, -1.584, -161, 136, 48, 0, 17);
  for (let k = 0; k < 12; k++) {
    const x = -19 + k * 9.67;
    if (k < 2 || k > 9) tree(x, -140, 9 + k * 0.23, -1.57, false);
    tree(x, -177 + 2 * Math.cos(k), 8 + k * 0.24, -1.57, false);
  }
  aquatic();
  school();
  block(-175, -105, 13, 48, 11, 0.06);
  block(-145, -122, 48, 16, 11, -0.04);
  block(-179, -43, 11, 45, 11, 0.05);
  for (const z of [-63, -4]) {
    block(154, z, 11, 41, 11, 0);
    block(132, z - 21, 34, 10, 10, 0);
    for (const x of [122, 133, 145, 156])
      tree(x, z + 22, 8 + rand() * 2, 0.01, false);
    tree(122, z - 12, 9, 0.01, false);
  }
  for (const [x, z, w, d] of [
    [-130, 7, 5, 8],
    [-121, -23, 6, 11],
    [-144, 25, 5, 8],
    [-113, 87, 11, 5],
    [-80, 88, 4, 9],
    [-91, 92, 7, 4],
    [-62, 106, 5, 8],
    [-151, 51, 5, 11],
    [-109, -52, 4, 10],
    [-71, -109, 6, 7],
  ]) {
    const h = level(x, z);
    // Draw and discard retired shrubs: they advance the shared random sequence
    // that shapes every building and tree after them.
    collect(() => shrubs(x, z, h + 0.57, w - 0.6, d - 0.6));
    tree(x, z, 9.3 + rand() * 4, h + 0.65);
    bench(x + w / 2 + 0.82, z, level(x + w / 2 + 0.82, z));
    light(
      x + w / 2 + 0.79,
      z + d * 0.52,
      level(x + w / 2 + 0.79, z + d * 0.52),
    );
  }
  // Low planting skirts the southwest approach and leaves the inlaid word open.
  for (let k = 0; k < 8; k++) {
    const x = k === 7 ? -103 : -154 + k * 7.9,
      z = k === 7 ? 87 : 63 + Math.sin(k * 0.39) * 11,
      y = level(x, z);
    if (k === 0 || k === 1 || (k > 4 && k < 7)) continue;
    collect(() => shrubs(x, z, y + 0.29, 5.3, 1.96));
    bench(x + 3.68, z, y);
    if (k % 2 === 0) tree(x, z, 8 + k * 0.49, y + 0.27);
    light(x - 3.1, z + 1.6, y);
  }
  for (let k = 0; k < 16; k++) {
    let x = -93 + 12 * k,
      z = 118;
    if (x < -54) continue;
    box(stone, x, -0.78, z, 11.9, 1.59, 3.52);
    if (k % 2 === 0) {
      tree(x, z, 8 + k * 0.15, 0, false);
      light(x + 4, z);
    }
  }
  for (let i = 0; i < 19; i++) {
    let z = -131 + i * 9.5,
      x = -148 - 0.748 * z;
    for (let d of [-10.7, 10.7]) {
      let X = x + d,
        Y = level(X, z);
      if (
        X < -183 ||
        (X > -89 && z > -109) ||
        (X > -104 && z > -88) ||
        (z > 2 && d < 0)
      )
        continue;
      tree(X, z, 8 + rand() * 5, Y);
      if (i % 2 === 0) light(X, z + 3.1, level(X, z + 3.1));
    }
  }
  for (let i = 0; i < 17; i++) {
    let z = -104 + i * 12.7;
    tree(98, z, 7 + rand() * 4, level(98, z), false);
    light(99, z + 4, level(99, z + 4));
  }
  for (let i = 0; i < 20; i++) {
    let x = -88 + i * 9;
    tree(x, -121 - rand() * 3, 7 + rand() * 5, level(x, -122), false);
    if ((i < 10 && i !== 2) || i > 17)
      tree(x, -148, 10 + rand() * 5, -1.6, false);
    if (i % 2 === 1) tree(x, 111, 9 + rand() * 4, level(x, 111), false);
  }
  for (let k = 0; k < 19; k++)
    tree(-197, -122 + k * 12, 8 + rand() * 6, -1.61, false);
  // Continue the residential edge beyond the curve of Mikras Asias.
  for (const [x, z, w, d, a] of [
    [-181, 80, 17, 18, -0.77],
    [-162, 101, 21, 17, -0.66],
    [-139, 119, 19, 17, -0.54],
    [-113, 132, 21, 14, -0.38],
    [-181, 129, 20, 19, 0],
  ]) {
    block(x, z, w, d, 13 + Math.floor(rand() * 4) * 3, a);
    tree(x + 6, z - 10, 8, -1.59, false);
  }
  // Apartments with deep balcony bands, service cores and solar cylinders
  for (let x = -19; x <= 19; x++)
    for (let z = -19; z <= 19; z++) {
      let X = x * 32 + (rand() - 0.5) * 5,
        Z = z * 30 + (rand() - 0.5) * 4;
      if (
        (X > -204 && X < 124 && Z > -153 && Z < 148) ||
        (X > 102 && X < 182 && Z > -111 && Z < 43) ||
        (X > 100 && X < 198 && Z > 105 && Z < 145) ||
        (X > -108 && X < 126 && Z < -142 && Z > -195) ||
        (X > -17 && X < 93 && Z < -176 && Z > -245) ||
        (X < -168 && X > -225 && Z < -37 && Z > -109) ||
        (Math.abs(X) < 100 && Z < -149 && Z > -185)
      )
        continue;
      if (rand() < 0.14) continue;
      let dist = Math.hypot(X, Z),
        h = 8 + Math.floor(rand() * 6) * 3;
      if (dist > 320) {
        let w = 18 + rand() * 10,
          d = 15 + rand() * 11,
          angle = (rand() - 0.5) * 0.43;
        let H = h + Math.max(0, dist - 370) * 0.073;
        box(
          wall,
          X,
          H / 2,
          Z,
          w,
          H,
          d,
          angle,
          cityColors[Math.floor(rand() * 6)],
          false,
        );
        box(
          stone,
          X,
          H + 0.3,
          Z,
          w + 0.3,
          0.7,
          d + 0.3,
          angle,
          0xffffff,
          false,
        );
        for (let yy = 3; yy < H; yy += 5.6) {
          box(glass, X, yy, Z, w + 0.23, 1.7, d + 0.23, angle, 0x999999, false);
          if (rand() < 0.53)
            box(
              office,
              X,
              yy,
              Z,
              w + 0.31,
              0.8,
              d + 0.31,
              angle,
              0xffca8d,
              false,
            );
        }
      } else {
        block(
          X,
          Z,
          18 + rand() * 8,
          14 + rand() * 9,
          h,
          (rand() - 0.5) * 0.21,
          dist < 233,
        );
        if (rand() < 0.77) tree(X - 12, Z + 12, 8 + rand() * 7, 0, false);
      }
    }
  for (let k = 0; k < 24; k++) {
    let x = 104.4,
      z = -108 + k * 9.4 + rand() * 1.7;
    if (Math.abs(z) < 6 || rand() < 0.25) continue;
    let t = [0xf1f1ed, 0x353942, 0x969da4, 0x80362c, 0x37455a][
      Math.floor(rand() * 5)
    ];
    register("car", [x, 0, z], [1.9, 1.56, 4.52], 0, () => {
      box(steel, x, 0.64, z, 1.89, 0.71, 4.48, 0, t);
      box(glass, x, 1.16, z - 0.11, 1.71, 0.66, 2.52);
      box(steel, x, 1.48, z - 0.11, 1.76, 0.11, 2.56, 0, t);
      for (let s of [-1, 1])
        for (let u of [-1, 1]) {
          beam(
            dark,
            V(x + s * 0.8, 0.36, z + u * 1.44),
            V(x + s * 0.98, 0.36, z + u * 1.44),
            0.66,
          );
          box(
            u === 1 ? red : lamp,
            x + s * 0.62,
            0.66,
            z + u * 2.25,
            0.48,
            0.19,
            0.05,
          );
        }
    });
  }
  plantingAssets();
  environment();
  // Two overlapping ridgelines beyond the city, with continuous profiles and foothills.
  for (let n = 0; n < 2; n++) {
    const hills = new Surface();
    function peak(i: number, j: number) {
      const theta = (i * pi) / 288,
        f = 735 + n * 277 + j * 27;
      let h =
        46 +
        n * 31 +
        17 * Math.cos(4 * theta + n) +
        10 * Math.sin(theta * 13 + n) +
        5 * Math.cos(theta * 31) +
        3 * Math.sin(theta * 72) +
        Math.cos(theta * 217);
      return V(
        Math.cos(theta) * f,
        (h - 31 * Math.sin(theta)) * (j / 4) - 6 * (4 - j),
        Math.sin(theta) * f,
      );
    }
    for (let i = 0; i < 576; i++)
      for (let j = 0; j < 4; j++) {
        const c =
          0.84 + 0.039 * Math.cos(i * 0.11) + 0.013 * Math.sin(i * 0.47);
        hills.quad(
          peak(i, j),
          peak(i + 1, j),
          peak(i + 1, j + 1),
          peak(i, j + 1),
          1,
          1,
          c * 0.82,
          c,
        );
      }
    const ridge = hills.end(std(n ? 0x9ea9b7 : 0x758281), false);
    const normals = ridge.geometry.attributes.normal;
    for (let i = 0; i < normals.count; i++) normals.setXYZ(i, 0, 1, 0);
  }
}

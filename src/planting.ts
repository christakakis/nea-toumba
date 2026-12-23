import * as T from "three";
import { register } from "./layout";
import { V, canvas, instance, box, pi } from "./core";
import { std, stone, concrete, iron, lamp } from "./materials";
import { groveTree, shrubs } from "./trees";

// Shared instancing templates. The layout places the lined receptacle, its
// planting and its trees as separate records.
function planter(radius: number) {
  function layer(w: number, d: number, y: number, h: number, m: T.Material) {
    const path = new T.Shape(),
      r = radius * w,
      s = radius * d;
    const x = w / 2,
      z = d / 2;
    path.moveTo(-x + r, -z);
    path.lineTo(x - r, -z);
    path.quadraticCurveTo(x, -z, x, -z + s);
    path.lineTo(x, z - s);
    path.quadraticCurveTo(x, z, x - r, z);
    path.lineTo(-x + r, z);
    path.quadraticCurveTo(-x, z, -x, z - s);
    path.lineTo(-x, -z + s);
    path.quadraticCurveTo(-x, -z, -x + r, -z);
    const g = new T.ExtrudeGeometry(path, {
      depth: h,
      bevelEnabled: false,
      curveSegments: 9,
    }).rotateX(-pi / 2);
    instance(g, m, V(0, y, 0), V(1, 1, 1), 0);
  }
  layer(3.2, 9, -0.08, 0.59, stone);
  layer(3.23, 9.03, 0.51, 0.09, concrete);
  layer(3, 8.73, 0.6, 0.015, std(0x484939));
}
export function plantingAssets() {
  for (let n = 0; n < 5; n++)
    register(
      "tree",
      [0, 0, 0],
      [7.6, 10, 7.6],
      0,
      () => groveTree(n),
      "grove-" + n,
    );
  register(
    "bed",
    [0, 0, 0],
    [3.23, 0.6, 9.03],
    0,
    () => planter(0.48),
    "island",
  );
  register(
    "bed",
    [0, 0, 0],
    [3.23, 0.6, 9.03],
    0,
    () => planter(0.1),
    "border",
  );
  let seed = 4414;
  const rand = () =>
    (seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0) / 4294967296;
  const tuft = new T.PlaneGeometry(1, 1);
  for (const [k, id] of ["meadow", "sage", "evergreen"].entries()) {
    const blades = canvas(256, 256, (c) => {
      for (let j = 0; j < 320; j++) {
        const x = 115 + 28 * rand(),
          ex = 9 + 238 * rand(),
          ey = 28 + rand() * 127 + Math.abs(ex - 130) * 0.31;
        c.strokeStyle = ["#798443", "#9ca887", "#526537"][k];
        c.lineWidth = 1 + rand() * 2.2;
        c.beginPath();
        c.moveTo(x, 255);
        c.quadraticCurveTo((ex + x) * 0.5, ey, ex, ey);
        c.stroke();
        if (k < 2 && j % 3 === 0) {
          c.fillStyle = k ? "#b6a0be" : "#fff7da";
          c.beginPath();
          c.ellipse(ex, ey, 3.8, 5.2, rand() * 2, 0, 2 * pi);
          c.fill();
        }
      }
    });
    const mat = std(0xffffff, 0.91, 0, {
      map: blades,
      alphaTest: 0.47,
      side: T.DoubleSide,
    });
    register(
      "planting",
      [0, 0, 0],
      [3, 0.83, 8.6],
      0,
      () => {
        shrubs(0, 0, 0, 1.96, 7.44);
        for (let i = 0; i < 42; i++) {
          const a = i * 2.39,
            x = (rand() - 0.5) * 2.42,
            z = (rand() - 0.5) * 7.78;
          if (Math.hypot(x / 1.49, z / 4.5) > 1.05) continue;
          for (const angle of [a, a + 1.57])
            instance(
              tuft,
              mat,
              V(x, 0.42, z),
              V(0.87 + rand() * 0.45, 0.68 + rand() * 0.56, 1),
              angle,
              0xffffff,
              false,
            );
        }
      },
      id,
    );
  }
  register(
    "bollard",
    [0, 0, 0],
    [0.18, 0.88, 0.18],
    0,
    () => {
      box(iron, 0, 0.37, 0, 0.16, 0.74, 0.16);
      box(lamp, 0, 0.79, 0, 0.145, 0.1, 0.145);
      box(iron, 0, 0.86, 0, 0.18, 0.04, 0.18);
    },
    "path-lamp",
  );
}

import * as T from "three";
import { ground, V, box, beam, mesh, pi } from "./core";
import {
  paving,
  stone,
  concrete,
  steel,
  bronze,
  std,
  warm,
  iron, glass, noise
} from "./materials";
import { tree } from "./trees";
export function street() {
  // Tree templates along the south road. The road itself comes from the layout.
  const curve = new T.CatmullRomCurve3(
    [
      [-154, 7],
      [-175.53, 35.86],
      [-169, 51],
      [-145, 78],
      [-116, 97],
      [-73, 122],
      [-42, 128],
      [52, 128],
      [108, 128],
      [185, 128],
    ].map(([x, z]) => V(x, -1.47, z)),
  );
  function at(t: number, u = 0, h = 0) {
    const n = curve.getTangentAt(t);
    return curve.getPointAt(t).add(V(n.z * u, h, -n.x * u));
  }
  for (let i = 0; i < 200; i++) {
    const a = i / 200;
    if (i > 19 && i % 6 === 0 && i < 154) {
      const p = at(a, 8.85);
      tree(p.x, p.z, 9 + (i % 5), -1.6, false);
    }
  }
}
export function bridge() {
  // The northern support of the pool carries the central span.
  ground(paving, 0, -1.57, -177, 198, 54, 0, 22);
  const z = -164.7,
    h = 6.88;
  for (let x = -70; x <= 90; x += 10) {
    box(concrete, x, h - 0.33, z, 9.997, 0.66, 6.35);
    for (let s of [-1, 1]) {
      box(iron, x, h - 0.68, z + s * 2.7, 10, 0.37, 0.31);
      box(warm, x, h - 0.3, z + s * 3.19, 9.67, 0.06, 0.025);
      if (s > 0 && (x === -70 || x === 90)) continue;
      for (let y of [0.23, 0.62, 1.15])
        box(steel, x, h + y, z + 3.03 * s, 10, 0.053, 0.049);
      for (let j = 0; j < 8; j++)
        box(iron, x - 5 + j * 1.25, h + 0.56, z + 3.03 * s, 0.055, 1.16, 0.061);
    }
  }
  for (const x of [-72, -55, -37, -20, -2, 75, 92]) {
    box(concrete, x, 2.25, z, 1.03, 7.88, 2.23);
    box(stone, x, 5.56, z, 1.28, 0.6, 5.97);
  }
  for (const x of [-72, 92]) {
    for (let i = 0; i < 50; i++) {
      const Z = z + 3.2 + i * 0.34 + Math.floor(i / 17) * 1.62,
        top = h - i * 0.169;
      box(
        concrete,
        x,
        top - 0.24,
        Z + (i % 17 === 16 ? 0.81 : 0),
        4.75,
        0.48,
        i % 17 === 16 ? 1.97 : 0.35,
      );
      for (let s of [-1, 1]) {
        let p = V(x + 2.25 * s, top + 1, Z);
        if (i % 3 === 0) beam(iron, p, p.clone().setY(top), 0.052);
        if (i !== 49)
          beam(
            steel,
            p,
            p.clone().add(V(0, -0.169, i % 17 === 16 ? 1.96 : 0.34)),
            0.063,
          );
      }
    }
    for (const s of [-1, 1])
      box(iron, x + 2.26 * s, h + 0.54, z + 1.5, 0.06, 1.12, 3);
  }
}
export function church() {
  const ochre = std(0xd0a47c, 0.8),
    tile = std(0xac5739, 0.74, 0, { map: noise(128, 17, 220) });
  ground(paving, 36, -1.58, -206, 70, 53, 0, 8);
  const cx = 36,
    cz = -206;
  function drum(
    x: number,
    z: number,
    y: number,
    r: number,
    h: number,
    m: T.Material,
    n = 16,
  ) {
    const o = mesh(new T.CylinderGeometry(r, r, h, n), m);
    o.position.set(cx + x, y + h * 0.5, cz + z);
  }
  function dome(x: number, z: number, y: number, r: number) {
    drum(x, z, y, r, r * 0.79, ochre);
    for (let j = 0; j < 16; j++) {
      const a = (j * pi) / 8;
      box(
        glass,
        cx + x + Math.sin(a) * r * 0.987,
        y + r * 0.39,
        cz + z + Math.cos(a) * r * 0.987,
        r * 0.173,
        r * 0.54,
        0.12,
        a,
      );
    }
    drum(x, z, y + r * 0.78, r * 1.064, 0.28, concrete);
    const o = mesh(
      new T.SphereGeometry(r * 1.07, 24, 12, 0, 2 * pi, 0, pi / 2),
      tile,
    );
    o.position.set(cx + x, y + r * 0.79, cz + z);
    o.scale.y = 0.74;
    box(bronze, cx + x, y + r * 1.72, cz + z, 0.115, r * 0.46, 0.115);
    box(bronze, cx + x, y + r * 1.8, cz + z, r * 0.28, 0.114, 0.118);
  }
  for (let j = 0; j < 2; j++) {
    const w = j ? 14 : 35,
      d = j ? 27 : 16,
      y = j ? 12 : 11;
    box(ochre, cx, y / 2 - 0.8, cz, w, y + 1.6, d);
    const g = new T.CylinderGeometry(1, 1, j ? 28 : 36, 3);
    g.rotateZ(pi / 2);
    g.scale(1, 3.8, j ? 9 : 10);
    if (j) g.rotateY(pi / 2);
    mesh(g, tile).position.set(cx, y + 1.75, cz);
  }
  for (const s of [-1, 1]) {
    box(ochre, cx - 14, 6, cz + s * 8, 5.1, 15.2, 5.1);
    dome(-14, s * 8, 13.6, 2.48);
    for (let k = -3; k <= 3; k++) {
      let x = cx + k * 3.75,
        z = cz + s * (Math.abs(k) < 2 ? 13.52 : 8.03);
      box(glass, x, 5, z, 1.64, 4, 0.12);
      box(concrete, x + 1.42, 4.43, z, 0.43, 10.73, 0.41);
      box(steel, x, 5, z, 0.083, 4, 0.18);
    }
  }
  // Recesses, bell openings and colonnaded west narthex
  for (const sign of [-1, 1]) {
    const z = cz + sign * 8;
    box(concrete, cx - 14, 12.79, z, 5.49, 0.31, 5.5);
    box(concrete, cx - 14, 8.29, z, 5.49, 0.25, 5.5);
    for (const a of [0, (sign * pi) / 2]) {
      for (const dx of [-1.04, 1.04]) {
        const x0 = cx - 14 - 2.57 * Math.cos(a) + dx * Math.sin(a),
          z0 = z + 2.57 * Math.sin(a) + dx * Math.cos(a);
        box(glass, x0, 10.32, z0, 0.1, 2.88, 1.14, a);
        box(steel, x0, 10.32, z0, 0.14, 2.9, 0.066, a);
        box(iron, x0, 4, z0, 0.15, 4.35, 0.67, a);
      }
    }
  }
  for (const i of [-1, 0, 1]) {
    const z = cz + i * 3.59;
    box(iron, cx - 17.57, 1.05, z, 0.2, 4.9, 2.47);
    box(bronze, cx - 17.71, 1.05, z, 0.06, 3.98, 2.31);
    box(glass, cx - 17.57, 7.16, z, 0.2, 3.97, 1.44);
    box(steel, cx - 17.69, 7.16, z, 0.08, 4, 0.09);
  }
  for (let i = 0; i < 4; i++) {
    const z = cz + (i - 1.5) * 3.58;
    drum(-21, z - cz, -0.46, 0.32, 4.89, concrete, 10);
    box(ochre, cx - 21, 4.1, z, 0.91, 0.52, 0.91);
    box(
      stone,
      cx - 20.7 - i * 0.32,
      -0.61 - i * 0.26,
      cz,
      6.6,
      0.24,
      12.82 + i * 0.32,
    );
  }
  box(tile, cx - 19.51, 4.53, cz, 5.66, 0.47, 12.61);
  box(concrete, cx - 19.51, 4.22, cz, 5.62, 0.21, 12.57);
  drum(16, 0, -1.6, 5.6, 10, ochre);
  dome(16, 0, 8.4, 5.57);
  dome(0, 0, 14.61, 6.33);
  for (let i = -3; i <= 3; i++)
    for (let s of [-1, 1])
      tree(cx + i * 9, cz + 20 * s, 8 + Math.cos(i) * 2, -1.56, false);
}

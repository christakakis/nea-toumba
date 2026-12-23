import { returns } from "./returns";
import { arcade } from "./arcade";
import * as T from "three";
import {
  V, band,
  loop,
  box,
  beam,
  pi,
  Surface, instance,
  up
} from "./core";
import {
  concrete,
  shell,
  stone,
  iron,
  glass,
  dark,
  steel, warm,
  led,
  paving,
  label
} from "./materials";
import { memorial } from "./relief";
import { eagle } from "./eagle";
export const podium = 5.1;
export const facade = (y: number, inset = 0) =>
  loop(
    82 + (y - podium) * 0.144 - inset,
    104 + (y - podium) * 0.144 - inset,
    42 - inset,
    y,
    -4,
    2,
    11,
    8,
    15,
  );
export const deck = (y: number) => loop(93, 115, 49, y, -4, 1, 11, 8, 15);
export function december() {
  const upper = facade(40);
  band(facade(5.1, 2.2), facade(10, 2.2), dark);
  band(facade(10, 1.52), facade(28.7, 1.52), glass, 0.46, 0.92);
  band(facade(28.7, 0.52), facade(34, 0.52), glass);
  band(facade(34), upper, shell, 0.74, 1);
  for (let [y, d] of [
    [10, 0.45],
    [28.6, 0.47],
    [33.83, 0.21],
    [39.8, 0.34],
  ]) {
    band(facade(y, 0.92), facade(y, -0.25), concrete);
    band(facade(y, -0.25), facade(y + d, -0.25), shell);
  }
  for (let h of [15.2, 21.6, 27.5])
    band(facade(h, 1.4), facade(h + 0.5, 1.4), stone);
  const soffit = new Surface();
  for (let i = 0; i < upper.length; i++) {
    const j = (i + 1) % upper.length,
      A = upper[i],
      B = upper[j],
      angle = -Math.atan2(B.z - A.z, B.x - A.x),
      width = A.distanceTo(B);
    function pt(t: number, y: number, inset = 0) {
      let a = facadeAt(i, y),
        b = facadeAt(j, y);
      return a
        .lerp(b, t)
        .add(V(Math.sin(angle) * inset, 0, Math.cos(angle) * inset));
    }
    function facadeAt(k: number, y: number) {
      return upper[k].clone().lerp(low[k], (40 - y) / 34.9);
    }
    function rib(
      t: number,
      lo: number,
      hi: number,
      w: number,
      depth: number,
      inset: number,
    ) {
      const a = pt(t, lo, inset),
        b = pt(t, hi, inset),
        q = new T.Quaternion()
          .setFromAxisAngle(up, angle)
          .multiply(new T.Quaternion().setFromAxisAngle(V(1, 0, 0), -0.143));
      instance(
        depth < 0.3 ? blade : unit,
        depth < 0.3 ? fin : concrete,
        a.clone().lerp(b, 0.5),
        V(w, a.distanceTo(b), depth),
        q,
      );
    }
    for (const t of [-0.022, 0.022]) rib(t, 5.1, 40, 0.26, 1.39, -0.53);
    const fins = Math.round(width / 0.632);
    for (let q = 1; q < fins; q++)
      rib(q / fins, 10.36, 28.75, 0.121, 0.206, 0.14);
    for (let q = 0; q < 5; q++) rib(q / 5, 28.9, 34, 0.083, 0.15, 0.45);
    const w = low[i].distanceTo(low[j]);
    function bay(
      t: number,
      y: number,
      offset: number,
      W: number,
      H: number,
      D: number,
      m: T.Material,
    ) {
      let p = pt(t, 5.1, offset);
      box(m, p.x, y, p.z, W, H, D, angle);
    }
    bay(0.5, 7.53, 1.61, w + 0.08, 4.9, 0.26, concrete);
    bay(0.5, 7.36, 1.4, w * 0.78, 4.5, 0.22, iron);
    bay(0.5, 7.36, 1.25, w * 0.738, 4.29, 0.1, glass);
    for (let n = 0; n < 5; n++)
      bay(0.135 + n * 0.183, 7.38, 1.15, 0.088, 4.3, 0.14, iron);
    bay(0.5, 8.52, 1.16, w * 0.74, 0.1, 0.16, iron);
    for (let n of [0.47, 0.53]) bay(n, 6.37, 1.08, 0.055, 0.86, 0.12, steel);
    bay(0.5, 9.78, 0.42, w * 0.78, 0.065, 0.17, led);
    soffit.quad(
      pt(0, 10, 2.6),
      pt(1, 10, 2.6),
      pt(1, 10, -0.3),
      pt(0, 10, -0.3),
    );
    if (i >= 3 && i <= 7) {
      let p = pt(0.5, 5.1, 1.11);
      p.y = 9.04;
      label("ΘΥΡΑ   4", p, 3.5, 0.82, angle + pi, "#ffdea4");
    }
    if (i >= 2 && i <= 8)
      for (let k = -2; k <= 2; k++)
        bay(0.5 + k * 0.14, 5.68, -1, 0.27, 1.14, 1.16, iron);
  }
  soffit.end(stone);
  returns();
  eagle(0, 43.32, -68.8, 8.35, true);
  return eagle(-88.36, 17.1, -4, 23.2);
}

export function promenade() {
  const base = deck(5.1);
  const tiles = paving.clone();
  tiles.map = paving.map!.clone();
  tiles.map.repeat.set(0.125, 0.125);
  tiles.roughnessMap = tiles.bumpMap = tiles.map;
  band(facade(5.1, 4), base, tiles, 0.55, 1);
  band(deck(4.61), base, concrete);
  band(facade(4.62, 1), deck(4.62), stone);
  band(facade(-0.1, -0.7), facade(4.6, -0.7), stone);
  for (let i = 0; i < base.length; i++) {
    let j = (i + 1) % base.length,
      a = base[i],
      b = base[j];
    if (a.x < -87 && a.z > b.z) {
      if (a.z > 51.5 && b.z < 58.8) {
        if (a.z > 58.8) b = b.clone().setZ(58.8);
        else if (b.z < 51.5) a = a.clone().setZ(51.5);
        else continue;
      } else if (a.z > -31 && b.z < -25) {
        if (a.z > -25) b = b.clone().setZ(-25);
        else if (b.z < -31) a = a.clone().setZ(-31);
        else continue;
      }
    }
    {
      for (let y of [0.22, 0.49, 0.76, 1.05])
        beam(
          steel,
          a.clone().add(V(0, y)),
          b.clone().add(V(0, y)),
          y === 1.05 ? 0.078 : 0.032,
        );
      for (let k = 0; k < 6; k++) {
        let p = a.clone().lerp(b, k / 6);
        beam(iron, p, p.clone().add(V(0, 1.08)), 0.055);
      }
    }
  }
  arcade();
  memorial();
  const x = -98.1;
  box(concrete, -97.5, 2.52, 55, 12, 5.16, 7.5);
  for (let k = 0; k < 30; k++) {
    const h = 5.1 - k * 0.17,
      Z = 58.91 + k * 0.445,
      W = 10.72 + k * 0.12;
    box(concrete, x, h / 2, Z, W, h, 0.456);
    box(iron, x, h - 0.038, Z + 0.229, W, 0.023, 0.014);
    if (k % 3 === 0) box(warm, x, h - 0.124, Z + 0.23, W - 0.25, 0.034, 0.02);
  }
  for (const ratio of [-0.985, 0, 0.985]) {
    const pt = (t: number) =>
      V(x + (5.36 + t * 1.8) * ratio, 5.1 - t * 5.1, 58.74 + t * 13.19);
    for (let i = 0; i < 7; i++) {
      const a = pt(i / 6);
      beam(iron, a, a.clone().add(V(0, 1.04)), 0.056);
    }
    for (let h of [0.65, 1.01])
      beam(steel, pt(0).add(V(0, h)), pt(1).add(V(0, h)), 0.065);
  }
  for (let h of [0.47, 1.02]) {
    beam(steel, V(-103.43, h + 5.1, 51.58), V(-103.43, h + 5.1, 58.7), 0.08);
    beam(steel, V(-103.43, h + 5.1, 51.58), V(-93, h + 5.1, 51.58), 0.08);
  }
  // Inclined external route behind the north planting strip
  const ramp = new Surface();
  for (let side of [-1, 1]) {
    let x = -96.5 + side * 2.5;
    ramp.quad(V(x, -0.1, -80), V(x, -0.1, -31), V(x, 5.1, -31), V(x, 0, -80));
    for (let h of [0.54, 1.04])
      beam(steel, V(x, h, -80), V(x, 5.1 + h, -31), 0.074);
    for (let i = 0; i <= 24; i++) {
      let p = V(x, (5.1 * i) / 24, -80 + (49 * i) / 24);
      beam(iron, p, p.clone().add(V(0, 1.06)), 0.061);
    }
  }
  ramp.quad(V(-99, 0, -80), V(-94, 0, -80), V(-94, 5.1, -31), V(-99, 5.1, -31));
  ramp.end(concrete);
  box(concrete, -96, 2.52, -28, 6, 5.16, 6);
  for (let h of [0.47, 1.02]) {
    beam(steel, V(-99, h + 5.1, -31), V(-99, h + 5.1, -25), 0.08);
    beam(steel, V(-99, h + 5.1, -25), V(-93, h + 5.1, -25), 0.08);
  }
}
const unit = new T.BoxGeometry(),
  low = facade(5.1);
const fin = concrete.clone();
fin.roughness = 0.54;
const blade = new T.CylinderGeometry(0.5, 0.5, 1, 8).scale(1.035, 1, 1.035);

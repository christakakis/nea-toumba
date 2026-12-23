import * as T from "three";
import { V, oval, box, beam, Surface, obstacles } from "./core";
import {
  std,
  concrete,
  stone, iron,
  bronze,
  warm, steel,
  paving
} from "./materials";
const shop = std(0x8899a5, 0.115, 0.31, {
  transparent: true,
  opacity: 0.275,
  depthWrite: false,
  envMapIntensity: 1.75,
  side: T.DoubleSide,
});
const timber = std(0xac865e, 0.64);
export function arcade() {
  const pane = new Surface();
  for (let sign of [1, -1]) {
    const points = [
      [-86, 6.6],
      [-90.9, 6.6],
      [-92.15, 6.94],
      [-93, 7.7],
      [-93.5, 9],
      [-93.6, 10.4],
    ];
    for (let j = 1; j <= 10; j++) {
      let t = j / 10;
      points.push([-93.6 + 1.16 * t * t, 10.4 + 4.57 * j]);
    }
    points.push([-92.1, 58], [-90.9, 59.7], [-89.1, 60.9], [-86, 61.3]);
    const stations = points.map(([x, d]) => V(x, 0, -4 + sign * d));
    for (let i = 1; i < stations.length; i++) {
      const a = stations[i - 1],
        b = stations[i],
        w = a.distanceTo(b),
        dir = b.clone().sub(a).normalize(),
        angle = -Math.atan2(dir.z, dir.x);
      const p = (u: number, y: number, d = 0) =>
        a
          .clone()
          .addScaledVector(dir, u)
          .add(V(sign * Math.sin(angle) * d, y, sign * Math.cos(angle) * d));
      function part(
        m: T.Material,
        u: number,
        y: number,
        d: number,
        W: number,
        H: number,
        D: number,
      ) {
        const q = p(u, y, d);
        box(m, q.x, y, q.z, W, H, D, angle);
      }
      part(concrete, w / 2, 4.18, -0.21, w + 0.13, 0.93, 1.14);
      part(concrete, w / 2, 0.107, -0.23, w + 0.1, 0.214, 1.1);
      part(iron, w / 2, 3.636, -0.17, w, 0.15, 0.154);
      part(iron, w / 2, 0.26, -0.17, w, 0.1, 0.154);
      part(warm, w / 2, 3.67, -0.41, w - 0.1, 0.042, 0.06);
      const count = Math.ceil(w / 1.58);
      for (let k = 0; k < count; k++) {
        let l = (k * w) / count,
          r = l + w / count;
        pane.quad(
          p(l, 0.21, -0.19),
          p(r, 0.21, -0.19),
          p(r, 3.67, -0.19),
          p(l, 3.67, -0.19),
        );
        part(iron, l, 1.95, -0.2, 0.072, 3.54, 0.13);
        if (i % 3 === 0 && count > 1)
          part(bronze, l + 0.139, 1.15, -0.3, 0.034, 0.91, 0.072);
      }
      part(concrete, 0, 2.15, -0.18, w > 3 ? 0.46 : 0.12, 4.3, 0.52);
      if (i > 5 && i <= 15) {
        part(i % 2 ? stone : timber, w * 0.5, 2, -5.7, w + 0.13, 4, 0.34);
        part(stone, w * 0.5, 3.91, -2.74, w + 0.12, 0.19, 5.51);
        part(paving, w * 0.5, 0.06, -2.74, w + 0.12, 0.12, 5.51);
        for (let d of [1.32, 3.84])
          part(warm, w * 0.5, 3.787, -d, w * 0.83, 0.066, 0.12);
        for (let j = 0; j < 7; j++)
          part(timber, j * 0.23 + 0.17, 1.9, -4.72, 0.079, 3.8, 0.14);
        part(i % 2 ? timber : iron, w * 0.5, 0.54, -2.9, w * 0.6, 1.08, 0.75);
        part(warm, w * 0.5, 0.977, -2.5, w * 0.61, 0.03, 0.056);
        for (let j = 1; j <= 3; j++) {
          const drop = 2.38 + 0.17 * ((i + j) % 3);
          const loc = p(w * j * 0.25, drop, -2.16);
          beam(iron, loc, p(w * j * 0.25, 3.8, -2.16), 0.017);
          oval(warm, loc, V(0.27, 0.29, 0.27));
          part(iron, w * j * 0.25, drop + 0.13, -2.16, 0.19, 0.107, 0.19);
        }
        for (let y of [1.73, 2.12, 2.53]) {
          part(iron, w * 0.71, y, -5.27, w * 0.49, 0.067, 0.56);
          part(warm, w * 0.71, y - 0.048, -5.12, w * 0.42, 0.023, 0.06);
        }
        part(timber, w * 0.5, 1.105, -2.9, w * 0.66, 0.08, 0.91);
        for (let j = 0; j < 3; j++)
          part(iron, w * 0.14 + j * 0.76, 0.43, -1.69, 0.39, 0.86, 0.37);
      }
    }
  }
  pane.end(shop, false);
  box(timber, -84.62, 2.28, -4, 0.2, 4.56, 13.3);
  for (let n = -6; n <= 6; n++) {
    box(n % 2 ? warm : iron, -84.79, 2.1, -4 + n * 1.065, 0.16, 3.71, 0.16);
    box(iron, -85.16, 0.44, -4 + n * 1.065, 0.22, 0.93, 0.95);
  }
  box(iron, -86.19, 3.39, -4, 0.1, 0.078, 13.3);

  box(shop, -86.05, 2.28, -4, 0.18, 4.5, 13.23);
  for (let k = -6; k <= 6; k++) {
    const z = -4 + k * 1.065;
    box(bronze, -86.18, 2.21, z, 0.13, 4.45, 0.067);
    box(steel, -86.32, 1.29, z + 0.18, 0.05, 0.92, 0.047);
    for (let x of [-88, -90.5, -93]) box(warm, x, 4.56, z, 0.14, 0.08, 0.17);
  }
  for (let z of [-8.65, 0.65]) {
    beam(concrete, V(-91, 0, z), V(-91, 4.64, z), 0.485);
    obstacles.push([-91, z, 0.37]);
  }
}

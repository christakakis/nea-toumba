import * as T from "three";
import { V, Vec, Surface, beam, box, canvas, instance } from "./core";
import {
  steel,
  iron,
  dark,
  warm,
  glass,
  stone,
  std,
  office,
} from "./materials";
export const step = 0.795;
export function rise(r: number, west = false, home = false) {
  return (
    0.86 +
    0.344 * r +
    0.00352 * r * r +
    (home ? 0 : (r >= 24 ? 2.16 : 0) + (west && r >= 11 ? 2.34 : 0))
  );
}
export const depth = (r: number, home = false) =>
  r * step + (!home && r >= 24 ? 1.44 : 0);
export const landing = (r: number, west: boolean) =>
  r === 23 || (west && r === 10);
export const divisions = (r: number) => (r < 12 ? 2 : r < 34 ? 3 : 4);
const laminated = std(0xacc6d4, 0.13, 0.25, {
  transparent: true,
  opacity: 0.22,
  depthWrite: false,
  side: T.DoubleSide,
});
const ad = canvas(1024, 84, (c) => {
  c.fillStyle = "#101216";
  c.fillRect(0, 0, 1024, 84);
  c.font = "bold 43px Arial";
  c.fillStyle = "#fcfaf5";
  c.textAlign = "center";
  c.fillText("P A O K   F C       /       Ν Ε Α   Τ Ο Υ Μ Π Α", 512, 58);
  for (let y = 0; y < 84; y += 4) {
    c.fillStyle = "#08081055";
    c.fillRect(0, y, 1024, 1);
  }
});
const ribbon = new T.MeshBasicMaterial({ map: ad, side: T.DoubleSide }),
  plane = new T.PlaneGeometry();
export function balustrade(a: Vec, b: Vec, h: number, panes: Surface) {
  const count = Math.ceil(a.distanceTo(b) / 1.53);
  const at = (u: number, y: number) => a.clone().lerp(b, u).add(V(0, y));
  beam(steel, at(0, h), at(1, h), 0.043);
  beam(iron, at(0, 0.085), at(1, 0.085), 0.036, false);
  for (let n = 0; n <= count; n++) {
    let t = n / count;
    beam(iron, at(t, 0), at(t, h), 0.035, false);
    beam(steel, at(t, 0.01), at(t, 0.05), 0.115, false, 0xffffff, false, 32);
    if (n < count)
      panes.quad(
        at(t + 0.008, 0.12),
        at((n + 1) / count - 0.008, 0.12),
        at((n + 1) / count - 0.008, h - 0.055),
        at(t + 0.008, h - 0.055),
      );
  }
}
export function barriers(panes: Surface) {
  panes.end(laminated, false);
}
export function gallery(a: Vec, b: Vec, west: boolean, panes: Surface) {
  const t = b.clone().sub(a).normalize(),
    n = V(-t.z, 0, t.x);
  const w = a.distanceTo(b),
    angle = -Math.atan2(t.z, t.x);
  function p(u: number, y: number, inset: number) {
    return a.clone().lerp(b, u).addScaledVector(n, inset).add(V(0, y));
  }
  function slab(
    mat: T.Material,
    y: number,
    d: number,
    width: number,
    h: number,
    l: number,
    u = 0.5,
  ) {
    const q = p(u, y, d);
    box(mat, q.x, q.y, q.z, width, h, l, angle);
  }
  // Top of the structural slab is the elevated cross-aisle. A projecting
  // fascia and soffit screen the recessed opening below it.
  slab(stone, -0.19, -0.55, w, 0.3, 2.52);
  slab(iron, -0.4, 0.74, w + 0.025, 0.86, 0.14);
  slab(steel, -0.82, 0.77, w, 0.04, 0.16);
  instance(
    plane,
    ribbon,
    p(0.5, -0.4, 0.82),
    V(w - 0.055, 0.79, 1),
    angle,
    0xffffff,
    false,
  );
  if (west) {
    slab(dark, -1.54, -1.59, w, 2.37, 0.1);
    for (let i = 0; i < 18; i++) {
      const q = p((i + 0.5) / 18, -1.41, -1.48);
      box(
        office,
        q.x,
        q.y,
        q.z,
        w / 18 - 0.04,
        1.93,
        0.11,
        angle,
        [0xa4886e, 0xbba389, 0x806454, 0xc0ad98, 0x998473][i % 5],
      );
    }
    slab(iron, -0.94, -1.36, w, 0.055, 0.12);
    slab(steel, -2.36, -1.23, w, 0.065, 0.37);
    for (let i = 0; i < 9; i++) {
      slab(iron, -1.51, -1.36, 0.063, 2.42, 0.12, i / 9);
      if (i % 3 === 0)
        slab(glass, -1.54, -1.42, w / 9 - 0.06, 2.37, 0.06, (i + 0.5) / 9);
    }
    slab(warm, -0.46, -1.28, w, 0.064, 0.13);
    slab(iron, -2.62, -1.24, w, 0.19, 0.5);
  } else {
    slab(dark, -1.43, -1.56, w, 2.3, 0.15);
    for (let u of [0.05, 0.95]) slab(stone, -1.48, -0.77, 0.32, 2.5, 1.54, u);
    slab(warm, -0.48, -1.41, w, 0.055, 0.12);
  }
  balustrade(p(0, 0, 0.62), p(1, 0, 0.62), 1.04, panes);
}

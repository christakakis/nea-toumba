import * as T from "three";
import { RoundedBoxGeometry } from "three/addons/geometries/RoundedBoxGeometry.js";
import { V, box, beam, instance, Surface, pi, ground } from "./core";
import {
  iron,
  steel,
  dark,
  stone,
  bronze,
  warm,
  contact,
  led,
  label,
  std,
  chalk,
} from "./materials";
export function tunnelMouth() {
  box(iron, -46.1, 3.68, 0, 0.58, 0.52, 5.39);
  box(dark, -46.48, 1.9, 0, 0.24, 3.8, 5.25);
  box(iron, -43.1, 3.46, 0, 6.52, 0.23, 5.2);
  box(dark, -41, 0.051, 0, 11, 0.096, 5.23);
  for (const s of [-1, 1]) {
    box(stone, -43.1, 1.73, 2.54 * s, 6.46, 3.46, 0.21);
    box(iron, -42.98, 1.58, 2.39 * s, 6.31, 3.16, 0.11);
    for (let i = 0; i < 7; i++) {
      const x = -40.02 - i * 0.96;
      box(steel, x, 1.64, 2.29 * s, 0.064, 3.28, 0.074);
      box(iron, x, 3.29, 0, 0.063, 0.1, 4.57);
      box(warm, x - 0.39, 3.31, 2.18 * s, 0.77, 0.045, 0.086);
      box(led, x, 0.24, 2.24 * s, 0.13, 0.06, 0.062);
      box(bronze, x, 0.106, 2.22 * s, 0.91, 0.01, 0.03);
    }
    beam(steel, V(-46.1, 0.95, 2.14 * s), V(-39.79, 0.95, 2.14 * s), 0.051);
    box(stone, -39.92, 1.58, 2.51 * s, 0.49, 3.16, 0.46);
  }
  box(dark, -39.86, 3.23, 0, 0.46, 0.58, 5.53);
  label(
    "Π Α Ο Κ     /     1 9 2 6",
    V(-39.619, 3.22, 0),
    3.49,
    0.47,
    pi / 2,
    "#fcf6ef");
  box(led, -39.76, 2.92, 0, 0.068, 0.025, 4.57);
}
export function dugouts() {
  const cushion = new RoundedBoxGeometry(1, 1, 1, 2, 0.19);
  const leather = std(0x16181d, 0.59, 0.08),
    pipe = std(0x606974, 0.32, 0.56);
  const shield = std(0x8498a7, 0.12, 0.19, {
    transparent: true,
    opacity: 0.38,
    side: T.DoubleSide,
    depthWrite: false,
    envMapIntensity: 1.75,
  });
  const screens = new Surface();
  for (let s of [-1, 1]) {
    const z = s * 12.33;
    box(iron, -38.41, 0.054, z, 2.65, 0.105, 15.46);
    box(dark, -39, 0.215, z, 1.04, 0.25, 15.46);
    ground(contact, -38.2, 0.009, z, 5.9, 20);
    for (const rear of [false, true]) {
      const x = rear ? -38.97 : -37.88,
        base = rear ? 0.34 : 0.105;
      box(iron, x, base + 0.24, z, 0.135, 0.091, 14.95);
      for (let i = -10; i <= 10; i++) {
        const w = z + i * 0.71;
        const pad = (
          m: T.Material,
          a: number,
          b: number,
          c: number,
          W: number,
          H: number,
          D: number,
          r = 0,
        ) => {
          instance(
            cushion,
            m,
            V(x + a, base + b, w + c),
            V(W, H, D),
            new T.Quaternion().setFromAxisAngle(V(0, 0, 1), r),
            0xffffff,
            false,
            32,
          );
        };
        box(iron, x, base + 0.18, w, 0.17, 0.36, 0.15);
        pad(leather, 0.04, 0.424, 0, 0.56, 0.15, 0.54, -0.055);
        pad(leather, -0.24, 0.806, 0, 0.15, 0.87, 0.57, 0.165);
        pad(leather, -0.299, 1.238, 0, 0.19, 0.26, 0.38, 0.17);
        pad(steel, -0.197, 1.239, 0, 0.007, 0.057, 0.051, 0.17);
        for (let q of [-1, 1]) {
          pad(leather, -0.14, 0.86, 0.24 * q, 0.22, 0.61, 0.104, 0.18);
          pad(pipe, -0.02, 0.85, 0.247 * q, 0.011, 0.59, 0.014, 0.18);
          pad(leather, 0.045, 0.644, 0.292 * q, 0.43, 0.075, 0.075);
          box(iron, x, base + 0.473, w + q * 0.292, 0.054, 0.3, 0.042);
        }
        // Compact one-piece outline for the far representation.
        box(dark, x - 0.298, base + 0.827, w, 0.071, 0.91, 0.47);
        box(dark, x, base + 0.38, w, 0.48, 0.085, 0.48);
      }
    }
    const points = [
      [-39.68, 0.1],
      [-39.68, 1.26],
      [-39.62, 1.62],
      [-39.46, 1.92],
      [-39.23, 2.13],
      [-38.94, 2.24],
      [-38.62, 2.295],
      [-36.98, 2.295],
    ];
    const vertex = (i: number, q: number) =>
      V(...(points[i] as [number, number]), z + q * 7.69);
    for (let i = 1; i < points.length; i++) {
      screens.quad(
        vertex(i - 1, -1),
        vertex(i - 1, 1),
        vertex(i, 1),
        vertex(i, -1),
      );
      for (let j = -4; j <= 4; j++)
        beam(iron, vertex(i - 1, j / 4), vertex(i, j / 4), 0.058, false);
      for (let q of [-1, 1])
        screens.quad(
          vertex(i - 1, q),
          vertex(i, q),
          V(-36.98, 0.11, z + q * 7.69),
          V(-36.98, 0.1, z + q * 7.69),
        );
    }
    for (let q of [-1, 1])
      box(steel, -36.99, 1.175, z + q * 7.69, 0.048, 2.25, 0.04);
    box(iron, -37, 2.25, z, 0.13, 0.216, 15.46);
    box(led, -37.15, 2.251, z, 0.026, 0.014, 15.2);
    label(
      "P A O K     F C",
      V(-36.92, 2.25, z),
      1.76,
      0.203,
      pi / 2,
      "#ece4d8");
    for (let i = -18; i <= 18; i++)
      box(chalk, -35, 0.012, z + i * 0.47, 0.075, 0.012, 0.247);
    for (let q of [-1, 1])
      for (let i = 0; i < 10; i++)
        box(chalk, -35 - i * 0.47, 0.012, z + q * 8.46, 0.25, 0.012, 0.075);
  }
  screens.end(shield, false);
}

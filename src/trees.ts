import { register } from "./layout";
import * as T from "three";
import {
  V,
  Vec, instance,
  rand,
  pi,
  canvas,
  obstacles,
  up
} from "./core";
import { contact, std, noise } from "./materials";
const bark = std(0x756050, 0.92, 0, { map: noise(128, 28) });
const shaft = new T.CylinderGeometry(0.31, 0.53, 1, 7);
const spray = new T.PlaneGeometry(1, 1),
  shade = new T.PlaneGeometry(1, 1).rotateX(-pi / 2);
const leaves = canvas(512, 512, (c) => {
  // Branchlets terminate in clusters of individually oriented lanceolate leaves.
  function leaf(x: number, y: number, r: number, a: number, shade: number) {
    c.save();
    c.translate(x, y);
    c.rotate(a);
    const light = shade + rand() * 20;
    c.fillStyle =
      "hsl(" +
      (64 + rand() * 27) +
      " " +
      (14 + rand() * 16) +
      "% " +
      light +
      "%)";
    c.beginPath();
    c.moveTo(0, 0);
    c.bezierCurveTo(r * 0.26, -0.46 * r, r * 0.83, -r * 0.22, r, 0);
    c.bezierCurveTo(0.8 * r, 0.3 * r, 0.2 * r, 0.36 * r, 0, 0);
    c.fill();
    c.restore();
  }
  for (let n = 0; n < 128; n++) {
    const a = rand() * pi * 2,
      r =
        Math.sqrt(rand()) * (175 + 28 * Math.cos(5 * a) + 13 * Math.sin(8 * a));
    const x = 256 + Math.cos(a) * r,
      y = 254 + Math.sin(a) * r;
    c.lineWidth = 1.6;
    c.strokeStyle = "#574637";
    c.beginPath();
    c.moveTo(256, 308);
    c.quadraticCurveTo(x * 0.7 + 82, y + 36, x, y);
    c.stroke();
    for (let j = 0; j < 54; j++) {
      const u = rand() * pi * 2,
        l = Math.sqrt(rand()) * 39;
      leaf(
        x + l * Math.cos(u),
        y + l * Math.sin(u),
        6 + rand() * 13,
        u + (rand() - 0.5) * 2,
        20 + (512 - y) * 0.06 + rand() * 8,
      );
    }
  }
});
const green = std(0xffffff, 0.85, 0, {
  map: leaves,
  alphaTest: 0.39,
  side: T.DoubleSide,
});
const shades = [0xc3ca91, 0x93af82, 0xdedbb8, 0x9ca375, 0xabc4b1, 0xc0b878];
function wood(p: Vec, q: Vec, r: number) {
  instance(
    shaft,
    bark,
    p.clone().lerp(q, 0.5),
    V(r, p.distanceTo(q), r),
    new T.Quaternion().setFromUnitVectors(up, q.clone().sub(p).normalize()),
  );
}
function cloud(
  p: Vec,
  size: number,
  a: number,
  tint: T.Color,
  tilt: number,
  wide = 1,
) {
  const q = new T.Quaternion().setFromEuler(
    new T.Euler(tilt, a, rand() * 0.94 - 0.47, "YXZ"),
  );
  instance(spray, green, p, V(size * wide, size, 1), q, tint);
}
export function tree(x: number, z: number, h = 10, y = 0, near = true) {
  if (Math.hypot(x, z) < 320)
    register("tree", [x, y, z], [h * 0.76, h, h * 0.76], 0, () =>
      grow(x, z, h, y, near),
    );
  else grow(x, z, h, y, near);
}
function grow(x: number, z: number, h: number, y: number, near: boolean) {
  const p = V(x, y, z),
    k = rand() * pi,
    slim = 0.62 + rand() * 0.45;
  const start = p
    .clone()
    .add(V((rand() - 0.5) * h * 0.04, h * 0.27, (rand() - 0.5) * h * 0.055));
  wood(p, start, h * 0.046);
  instance(
    shade,
    contact,
    p.clone().add(V(0, 0.044)),
    V(h * 0.93, 1, h * 0.92),
    0,
    0xffffff,
    false,
  );
  instance(
    shade,
    contact,
    p.clone().add(V(0, 0.052)),
    V(h * 0.32, 1, h * 0.32),
    0,
    0xffffff,
    false,
  );
  if (near) obstacles.push([x, z, 0.34]);
  const shadeTint = new T.Color(shades[Math.floor(rand() * shades.length)]);
  for (let i = 0; i < (near ? 10 : 5); i++) {
    const a = i * 2.39996 + k,
      b = i / (near ? 10 : 5),
      r = h * slim * (0.15 + 0.19 * rand()) * Math.sqrt(1 - b);
    const branch = start
      .clone()
      .add(
        V(
          0.52 * r * Math.cos(a + 0.27),
          h * (0.105 + b * 0.29),
          0.52 * r * Math.sin(a + 0.27),
        ),
      );
    const q = p
      .clone()
      .add(
        V(
          r * Math.cos(a),
          h * (0.5 + b * 0.356 + rand() * 0.08),
          r * Math.sin(a),
        ),
      );
    if (near) {
      wood(start, branch, h * (0.018 - 0.007 * b));
      wood(branch, q, h * 0.011);
    } else wood(start, q, h * 0.019);
    const tint = shadeTint
      .clone()
      .multiplyScalar(0.48 + 0.68 * b + rand() * 0.32);
    for (let j = 0; j < (near ? 4 : 3); j++) {
      const az = a + j * 2.23;
      const e = q
        .clone()
        .add(
          V(
            Math.cos(az) * h * 0.072,
            (rand() - 0.46) * h * 0.115,
            Math.sin(az) * h * 0.072,
          ),
        );
      if (near) wood(q, e, h * 0.005);
      cloud(
        e,
        h * (near ? 0.31 + rand() * 0.154 : 0.61),
        az,
        tint,
        j === 2 ? 1.32 : rand() * 0.9 - 0.44,
        slim * 1.23,
      );
    }
  }
}
export function shrubs(x: number, z: number, y: number, w: number, d: number) {
  for (let i = 0; i < Math.ceil(w * d * 0.93); i++) {
    const p = V(
      x + (rand() - 0.5) * w,
      y + 0.27 + rand() * 0.32,
      z + (rand() - 0.5) * d,
    );
    for (let j = 0; j < 3; j++)
      cloud(
        p,
        1.1 + rand() * 0.58,
        j * 1.99,
        new T.Color(shades[i % 6]),
        j === 2 ? 1.44 : 0.12,
        1.45,
      );
  }
}

// A continuously tapering leader with secondary forks and smaller leaf sprays.
// Only the west plaza uses these richer templates.
export function groveTree(kind: number) {
  const taper = (a: Vec, b: Vec, r: number) =>
    instance(
      fork,
      bark,
      a.clone().lerp(b, 0.5),
      V(r, a.distanceTo(b) + 0.03, r),
      new T.Quaternion().setFromUnitVectors(up, b.clone().sub(a).normalize()),
    );
  const sway = kind * 0.12 - 0.2,
    root = V(),
    first = V(0.07, 2.15, sway),
    second = V(0.27, 4.2, sway + 0.22),
    third = V(-0.02, 6.35, 0.2);
  taper(root, first, 0.5);
  taper(first, second, 0.34);
  taper(second, third, 0.21);
  obstacles.push([0, 0, 0.29]);
  instance(shade, contact, V(0, 0.026), V(3.2, 1, 3.2), 0, 0xffffff, false);
  const color = new T.Color(
    [0xc2c68d, 0xafbd93, 0xd3cd90, 0xc0c193, 0xacc180][kind],
  );
  for (let i = 0; i < 16; i++) {
    const t = i / 16,
      angle = i * 2.39996 + kind * 0.23,
      r = 2.2 * (1 - t * t) * (0.79 + rand() * 0.45);
    const start =
      i < 7
        ? first.clone().lerp(second, 0.04 + i * 0.129)
        : second.clone().lerp(third, (i - 7) * 0.12);
    const mid = start
      .clone()
      .add(
        V(
          Math.cos(angle) * r * 0.58,
          1.15 + rand() * 0.48,
          Math.sin(angle) * r * 0.58,
        ),
      );
    taper(start, mid, 0.148 - 0.07 * t);
    for (let j = 0; j < 3; j++) {
      const a = angle + (j - 1) * 0.84;
      const end = mid
        .clone()
        .add(
          V(
            Math.cos(a) * (0.65 + 0.44 * r),
            0.74 + rand() * 1.27,
            Math.sin(a) * (0.65 + 0.44 * r),
          ),
        );
      taper(mid, end, 0.074 - 0.035 * t);
      const tint = color
        .clone()
        .multiplyScalar(0.52 + 0.57 * t + rand() * 0.36);
      for (let f = 0; f < 3; f++) {
        const d = a + f * 2.1;
        const tip = end
          .clone()
          .add(V(0.39 * Math.cos(d), rand() * 0.68 - 0.24, 0.39 * Math.sin(d)));
        cloud(
          tip,
          1.63 + rand() * 0.89,
          d,
          tint,
          f === 2 ? 1.09 : rand() - 0.6,
          1.2,
        );
      }
    }
  }
}
const fork = new T.CylinderGeometry(0.28, 0.5, 1, 9);

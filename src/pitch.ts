import { dugouts } from "./technical";
import * as T from "three";
import {
  V,
  box,
  beam,
  canvas,
  coarse,
  rand,
  pi,
  ground, Surface
} from "./core";
import {
  noise,
  std, steel,
  stone,
  chalk,
  label,
  dark,
  bronze
} from "./materials";
function pitchTexture() {
  const scale = coarse ? 24 : 32;
  return canvas(80 * scale, 120 * scale, (c) => {
    c.scale(scale, scale);
    c.translate(40, 60);
    const n = noise(1024, 12, 235);
    for (let i = 0; i < 20; i++) {
      c.fillStyle = i % 2 ? "#56823d" : "#679048";
      c.fillRect(-40, (i - 10) * 5.25, 80, 5.251);
    }
    c.fillStyle = "#517939";
    c.fillRect(-40, -60, 80, 7.5);
    c.fillRect(-40, 52.5, 80, 7.5);
    c.globalCompositeOperation = "multiply";
    c.drawImage(n.image, -40, -60, 80, 120);
    c.globalAlpha = 0.46;
    for (let x = -40; x < 40; x += 8)
      for (let y = -60; y < 60; y += 8) c.drawImage(n.image, x, y, 8, 8);
    c.globalAlpha = 1;
    c.globalCompositeOperation = "source-over";
    for (let i = 0; i < 230000; i++) {
      c.fillStyle = rand() < 0.5 ? "#e7eb9950" : "#07272544";
      c.fillRect(rand() * 80 - 40, rand() * 120 - 60, 0.018, 0.057);
    }
    c.strokeStyle = "#fcffef";
    c.fillStyle = "#fcffef";
    c.lineWidth = 0.117;
    function arc(x: number, z: number, r: number, a = 0, b = 2 * pi) {
      c.beginPath();
      c.arc(x, z, r, a, b);
      c.stroke();
    }
    function dot(z: number) {
      c.beginPath();
      c.arc(0, z, 0.145, 0, 2 * pi);
      c.fill();
    }
    c.strokeRect(-34, -52.5, 68, 105);
    c.fillRect(-34, -0.06, 68, 0.12);
    dot(0);
    arc(0, 0, 9.15);
    for (let s = 0; s < 2; s++) {
      c.rotate(pi);
      dot(41.5);
      c.strokeRect(-20.16, 36, 40.32, 16.5);
      c.strokeRect(-9.16, 47, 18.32, 5.5);
      const a = Math.asin(5.5 / 9.15);
      arc(0, 41.5, 9.15, pi + a, 2 * pi - a);
      arc(34, 52.5, 1, pi, pi * 1.5);
      arc(-34, 52.5, 1, pi * 1.5, 2 * pi);
    }
  });
}
export function pitch() {
  ground(stone, 0, -0.077, 0, 84, 126);
  const turf = std(0xffffff, 0.99, 0, {
    map: pitchTexture(),
    bumpMap: noise(1024, 37),
    bumpScale: 0.007,
  });
  turf.bumpMap!.repeat.set(29, 43.5);
  ground(turf, 0, 0, 0, 80, 120);
  // Plane UVs are dimensionless for this surveyed marking atlas.
  const netTexture = canvas(128, 128, (c) => {
    c.fillStyle = "#ffffffee";
    c.fillRect(0, 0, 4, 128);
    c.fillRect(0, 0, 128, 4);
  });
  netTexture.repeat.set(8, 8);
  const net = std(0xffffff, 0.83, 0, {
    map: netTexture,
    transparent: true,
    opacity: 0.84,
    depthWrite: false,
    side: T.DoubleSide,
  });
  const nets = new Surface();
  for (let s of [-1, 1]) {
    let z = s * 52.5;
    for (let side of [-1, 1]) {
      let x = side * 3.66;
      beam(chalk, V(x, 0, z), V(x, 2.44, z), 0.12);
      beam(steel, V(x, 0, z + 2.35 * s), V(x, 2.56, z + 2.35 * s), 0.051);
      beam(chalk, V(x, 0.03, z), V(x, 0.03, z + 2.35 * s), 0.063);
      nets.quad(
        V(x, 0, z),
        V(x, 0, z + 2.35 * s),
        V(x, 2.44, z + 1.78 * s),
        V(x, 2.44, z),
      );
      beam(chalk, V(x, 2.44, z), V(x, 2.44, z + 1.78 * s), 0.044);
      beam(chalk, V(34 * side, 0, z), V(34 * side, 1.58, z), 0.038);
      box(bronze, 34 * side + 0.14, 1.42, z, 0.32, 0.28, 0.018);
    }
    beam(chalk, V(-3.66, 2.44, z), V(3.66, 2.44, z), 0.12);
    nets.quad(
      V(-3.66, 2.44, z),
      V(3.66, 2.44, z),
      V(3.66, 2.44, z + 1.78 * s),
      V(-3.66, 2.44, z + 1.78 * s),
    );
    nets.quad(
      V(-3.66, 0, z + 2.35 * s),
      V(3.66, 0, z + 2.35 * s),
      V(3.66, 2.44, z + 1.78 * s),
      V(-3.66, 2.44, z + 1.78 * s),
    );
    for (let k = 0; k < 6; k++) {
      let x = k * 11.9 - 29.75;
      box(dark, x, 0.41, 56.5 * s, 11.87, 0.82, 0.16);
      label(
        k % 2 ? "P A O K   F C" : "Ν Ε Α   Τ Ο Υ Μ Π Α",
        V(x, 0.44, 56.39 * s),
        7.35,
        0.86,
        s === 1 ? pi : 0,
        "#eee8df");
    }
    for (let i = -4; i <= 4; i++) {
      let Z = i * 11.5;
      if (s < 0 && Math.abs(i) <= 2) continue;
      box(dark, s * 38.37, 0.41, Z, 0.15, 0.82, 11.47);
      label(
        i % 2 ? "P A O K   F C" : "Θ Ε Σ Σ Α Λ Ο Ν Ι Κ Η",
        V(s * 38.27, 0.44, Z),
        7.92,
        0.84,
        (-s * pi) / 2,
        "#ede6d9");
    }
  }
  nets.end(net, false);
  dugouts();
}

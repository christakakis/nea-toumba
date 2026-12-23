import * as T from "three";
import { canvas, instance, rand, V, Vec } from "./core";
export const std = (
  color: T.ColorRepresentation,
  roughness = 0.78,
  metalness = 0,
  extra: T.MeshStandardMaterialParameters = {},
) => new T.MeshStandardMaterial({ color, roughness, metalness, ...extra });
const basic = (color: T.ColorRepresentation) =>
  new T.MeshBasicMaterial({ color });
// Tileable multi-frequency aggregate, with independent fine grain.
export function noise(size: number, strength: number, base = 209) {
  const data = new Float32Array(size * size);
  for (let n = 4; n <= size; n *= 2) {
    const layer = Float32Array.from({ length: n * n }, () => rand() - 0.5);
    for (let y = 0; y < size; y++)
      for (let x = 0; x < size; x++) {
        let u = (x * n) / size,
          v = (y * n) / size,
          i = u | 0,
          j = v | 0,
          a = u - i,
          b = v - j;
        let f = (dx: number, dy: number) =>
          layer[((i + dx) % n) + ((j + dy) % n) * n];
        data[y * size + x] +=
          ((f(0, 0) * (1 - a) + f(1, 0) * a) * (1 - b) +
            (f(0, 1) * (1 - a) + f(1, 1) * a) * b) *
          (n >= size / 2 ? 2.3 : 0.62);
      }
  }
  return canvas(size, size, (c) => {
    let im = c.createImageData(size, size);
    for (let i = 0; i < data.length; i++) {
      let v = base + strength * data[i];
      im.data.set([0, 0, 0, 255], i * 4);
      im.data[i * 4] = im.data[i * 4 + 1] = im.data[i * 4 + 2] = v;
    }
    c.putImageData(im, 0, 0);
  });
}
const fine = noise(512, 13, 233);
export const concrete = std(0xfaf1e5, 0.79, 0, {
  map: fine,
  bumpMap: fine,
  bumpScale: 0.008,
  roughnessMap: fine,
});
export const shell = concrete.clone();
shell.map = fine.clone();
shell.map.repeat.set(0.22, 0.22);
shell.bumpMap = shell.map;
export const chalk = std(0xf6f3eb, 0.52, 0.09),
  iron = std(0x363c42, 0.47, 0.54),
  silver = std(0xb7bdc0, 0.39, 0.61),
  dark = std(0x181b1e),
  stone = std(0x9b9791, 0.93, 0, { map: fine }),
  steel = std(0xc9c9c4, 0.44, 0.47);
export const glass = std(0x464e56, 0.14, 0.31, { envMapIntensity: 1.55 }),
  bronze = std(0xc48b50, 0.36, 0.78),
  gold = std(0xe4ae66, 0.32, 0.72);
export const led = basic(0xffefd6),
  lamp = basic(0xfaf2db),
  warm = basic(0x483d30),
  office = basic(0x48515a);
export const pavement = noise(1024, 15, 219);
const pc = pavement.image.getContext("2d");
for (let y = 0; y < 16; y++)
  for (let x = 0; x < 8; x++) {
    const X = x * 128 + (y % 2) * 64,
      Y = y * 64;
    pc.fillStyle = "rgba(80,60,50," + rand() * 0.11 + ")";
    pc.fillRect(X, Y, 128, 64);
    pc.strokeStyle = "#7d79767d";
    pc.lineWidth = 1.45;
    pc.strokeRect(X, Y, 128, 64);
    pc.strokeStyle = "#ffffff6b";
    pc.strokeRect(X + 1, Y + 1, 126, 62);
  }
export const paving = std(0xd3cfc8, 0.79, 0, {
  map: pavement,
  bumpMap: pavement,
  bumpScale: 0.022,
  roughnessMap: pavement,
});
export const asphalt = std(0x696768, 0.94, 0, { map: noise(512, 30) });
// Lit lettering. Repeated signs share one texture and one draw call.
const plate = new T.PlaneGeometry(),
  signs = new Map<string, T.Material>();
export function label(
  text: string,
  p: Vec,
  w: number,
  h: number,
  angle: number,
  ink: string,
) {
  let sign = signs.get(text + ink);
  if (!sign) {
    const map = canvas(1024, 256, (c) => {
      c.fillStyle = ink;
      c.font = "bold 165px Arial";
      c.textAlign = "center";
      c.textBaseline = "middle";
      c.fillText(text, 512, 135, 950);
    });
    sign = new T.MeshBasicMaterial({ map, transparent: true });
    signs.set(text + ink, sign);
  }
  instance(plate, sign, p, V(w, h, 1), angle, 0xffffff, false);
}
const shadowMap = canvas(128, 128, (c) => {
  let g = c.createRadialGradient(64, 64, 0, 64, 64, 64);
  g.addColorStop(0, "#000b");
  g.addColorStop(0.45, "#0006");
  g.addColorStop(1, "#0000");
  c.fillStyle = g;
  c.fillRect(0, 0, 128, 128);
});
export const contact = new T.MeshBasicMaterial({
  transparent: true,
  map: shadowMap,
  opacity: 0.68,
  depthWrite: false,
});

import * as T from "three";
import { pi } from "./core";
// Linear, high dynamic range lat-long sky probe. Filtered by Three's PMREM on use.
export function probe(
  zenith: T.Color,
  horizon: T.Color,
  dir: T.Vector3,
  tone: T.Color,
  n: number,
) {
  const w = 512,
    h = 256,
    data = new Uint16Array(w * h * 4);
  const rnd = (i: number) => Math.abs((Math.sin(247.619 * i) * 9719.3321) % 1);
  const street = new T.Color(0x9d9790).multiplyScalar(1 - 0.94 * n);
  const sky = new T.Color();
  for (let x = 0; x < w; x++) {
    const a = 2 * pi * (x / w - 0.5),
      lot = Math.floor(x / 7),
      t = rnd(lot),
      roof = 0.045 + 0.26 * t;
    for (let y = 0; y < h; y++) {
      const elev = (y / h - 0.5) * pi,
        alt = Math.sin(elev),
        r = Math.cos(elev);
      const cosine = Math.max(
        0,
        dir.x * r * Math.cos(a) + dir.y * alt + dir.z * r * Math.sin(a),
      );
      sky.copy(horizon).lerp(zenith, Math.sqrt(Math.max(0, alt)));
      if (alt < roof) {
        sky.copy(street);
        if (alt > -0.15) {
          const on = x % 3 !== 1 && y % 4 < 2;
          sky.multiplyScalar(on ? 0.29 : 0.5 + t * 0.36);
          if (on && rnd(x + y * 3) > 0.81)
            sky.add(new T.Color(0xffcf87).multiplyScalar(n * 1.35));
        }
      } else {
        const shine =
          (Math.pow(cosine, 18) * 0.5 +
            Math.pow(cosine, 650) * 3.1 +
            Math.pow(cosine, 8100) * 86) *
          (1 - n);
        sky.r += tone.r * shine;
        sky.g += tone.g * shine;
        sky.b += tone.b * shine;
      }
      const o = 4 * (y * w + x);
      for (let j = 0; j < 4; j++)
        data[o + j] = T.DataUtils.toHalfFloat([sky.r, sky.g, sky.b, 1][j]);
    }
  }
  const tex = new T.DataTexture(data, w, h, T.RGBAFormat, T.HalfFloatType);
  tex.colorSpace = T.LinearSRGBColorSpace;
  tex.mapping = T.EquirectangularReflectionMapping;
  tex.minFilter = tex.magFilter = T.LinearFilter;
  tex.needsUpdate = true;
  return tex;
}

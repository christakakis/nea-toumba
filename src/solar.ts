import { V, box, Surface, canvas, sdf } from "./core";
import { std, iron } from "./materials";
import { occupied } from "./emblem";
// Recover the head and tail above and below the skylight. Use the shield's
// shoulders as the longitudinal returns on either side of the glass.
function cell(x: number, z: number) {
  const v =
    z < -67
      ? ((z + 107) * 0.253) / 40
      : z < 67
        ? 0.253 + ((z + 67) * 0.471) / 134
        : 0.724 + ((z - 67) * 0.276) / 33;
  const spread =
    z < -67
      ? Math.max(0.69, 1 - (-67 - z) * 0.011)
      : z > 67
        ? Math.max(0.76, 1 - (z - 67) * 0.01)
        : 1;
  const u =
    x < 48
      ? (x / 48) * 0.5 * spread
      : 0.5 * spread + ((x - 48) / 34) * (1 - 0.5 * spread);
  if (z < -68) {
    const t = Math.min(1, (-68 - z) / 15);
    const head = u * (1 - t) + (x / 69) * t;
    // Allow a cell of tolerance at the eye aperture on a 2.21 m grid.
    return (
      occupied(head, v) &&
      !(
        v < 0.068 &&
        v > 0.02 &&
        head > 0.62 &&
        head < 0.76 &&
        (!occupied(head, v - 0.008) || !occupied(head, v + 0.008))
      )
    );
  }
  return occupied(u, v);
}
export function solar() {
  const grid = canvas(256, 512, (c) => {
    c.fillStyle = "#748192";
    c.fillRect(0, 0, 256, 512);
    for (let i = 0; i < 6; i++)
      for (let j = 0; j < 12; j++) {
        const x = 5 + i * 41,
          y = 4 + j * 42;
        c.fillStyle = j % 3 ? "#1f2835" : "#202b39";
        c.beginPath();
        c.roundRect(x, y, 40.5, 41.5, 3);
        c.fill();
        c.fillStyle = "#99aabb88";
        for (let k = 1; k <= 4; k++) c.fillRect(x + 8 * k, y, 0.66, 41);
      }
  });
  const pv = std(0xffffff, 0.29, 0.45, {
    map: grid,
    envMapIntensity: 0.48,
    polygonOffset: true,
    polygonOffsetFactor: -0.25,
    polygonOffsetUnits: -2,
  });
  const top = new Surface();
  for (let i = 0; i < 74; i++)
    for (let j = -49; j < 46; j++) {
      const X = (i + 0.5) * 1.12,
        z = (j + 0.5) * 2.21;
      if (sdf(X, z, 86, 108, 42) > -1 || sdf(X, z, 48.6, 68.25, 17, 0) < 0)
        continue;
      if (!cell(X, z) || Math.hypot(X, (z + 68.8) * 1.5) < 3.15) continue;
      for (let x of [-X, X]) {
        box(iron, x, 40.147, z, 1.103, 0.091, 2.184, 0, 0x78797e, false);
        top.quad(
          V(x - 0.551, 40.196, z + 1.09),
          V(x + 0.551, 40.196, z + 1.09),
          V(x + 0.551, 40.196, z - 1.09),
          V(x - 0.551, 40.196, z - 1.09),
          1,
          1,
        );
        for (let s of [-1, 1])
          box(
            iron,
            x,
            40.057,
            z + 0.68 * s,
            1.12,
            0.1,
            0.07,
            0,
            0xffffff,
            false,
            32,
          );
      }
    }
  top.end(pv, false);
}

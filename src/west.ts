import { V, box, beam, Surface } from "./core";
import {
  stone,
  steel,
  iron,
  dark,
  bronze,
  warm,
  office,
  std,
} from "./materials";
import { depth, rise } from "./terraces";

const openings = [
  { start: 2, end: 8, axes: [37, 38, 40, 41] },
  { start: 13, end: 19, axes: [36, 37, 38, 39, 40, 41, 42] },
] as const;
const bay = 103 / 8;
export function westOpening(j: number, r: number) {
  return openings.some(
    (o) => r >= o.start && r < o.end && o.axes.some((a) => a === j),
  );
}

export function westStand() {
  const inset = new Surface();
  // The roofs meet the first intact tread above each six-row opening.
  for (const { start, end, axes } of openings)
    for (const axis of axes) {
      const z = (39 - axis) * bay,
        x = -40 - depth(start),
        back = -40 - depth(end);
      const base = rise(start, true),
        top = rise(end, true),
        lintel = top - 0.205;
      const lip = x - 0.53,
        mid = (lip + back) / 2;
      box(stone, (x + back) / 2, base - 0.103, z, x - back, 0.206, 2.92);
      box(stone, mid, top - 0.1025, z, lip - back, 0.205, 2.92);
      box(dark, back - 0.08, (base + lintel) / 2, z, 0.16, lintel - base, 2.92);
      box(warm, lip - 0.19, lintel - 0.032, z, 0.045, 0.045, 2.05);
      for (const s of [-1, 1]) {
        const inner = z + s * 1.235;
        box(
          stone,
          (x + back) / 2,
          (top + base) / 2,
          z + s * 1.348,
          x - back,
          top - base,
          0.226,
        );
        const p = (u: number, h: number) => V(u, h, inner - 0.005 * s);
        inset.quad(
          p(lip, base),
          p(lip, lintel),
          p(back, lintel),
          p(back, base),
          1,
          1,
          0.65,
          0.025,
        );
        beam(
          steel,
          p(x - 0.05, base + 0.93).add(V(0, 0, -s * 0.095)),
          p(back + 0.02, base + 0.93).add(V(0, 0, -s * 0.095)),
          0.045,
        );
        for (const a of [x - 0.14, mid, back + 0.18])
          beam(
            iron,
            p(a, base + 0.93),
            p(a, base + 0.93).add(V(0, 0, -s * 0.095)),
            0.035,
          );
        for (const a of [lip, mid, back])
          beam(
            iron,
            V(a, top, z + s * 1.34),
            V(a, top + 0.95, z + s * 1.34),
            0.046,
          );
        for (const h of [0.46, 0.95])
          beam(
            steel,
            V(lip, top + h, z + s * 1.34),
            V(back, top + h, z + s * 1.34),
            0.044,
          );
      }
      for (const h of [0.46, 0.95])
        beam(
          steel,
          V(lip, top + h, z - 1.34),
          V(lip, top + h, z + 1.34),
          0.044,
        );
      inset.quad(
        V(x, base + 0.005, z - 1.23),
        V(x, base + 0.005, z + 1.23),
        V(back, base + 0.005, z + 1.23),
        V(back, base + 0.005, z - 1.23),
        1,
        1,
        0.98,
        0.025,
      );
    }
  inset.end(std(0x756f69)).name = "West • passage reveals";
  // Glazed rooms fit between the existing rear parapet and the roof truss.
  const glass = std(0xadc4d6, 0.12, 0.34, {
    transparent: true,
    opacity: 0.32,
    depthWrite: false,
    envMapIntensity: 1.75,
  });
  const front = -40 - depth(47) - 0.1,
    y = rise(47, true) + 0.83,
    w = bay / 2,
    run = 3.72,
    h = 33.42 - y;
  const cx = front - run / 2;
  box(stone, cx, y - 0.16, 0, run, 0.32, 103);
  box(iron, cx, y + h + 0.09, 0, run, 0.18, 103);
  for (let i = 0; i <= 16; i++) {
    const a = -51.5 + i * w,
      z = a + w / 2;
    box(stone, cx, y + h / 2, a, run, h, 0.15);
    box(steel, front + 0.06, y + h / 2, a, 0.24, h, 0.125);
    if (i === 16) break;
    box(
      office,
      front - run,
      y + h / 2,
      z,
      0.15,
      h,
      w - 0.15,
      0,
      [0xf1bc83, 0xffefd7, 0xb59779, 0xffdda1, 0xc3b7a3][i % 5],
    );
    box(iron, front - run + 0.12, y + 1.77, z, 0.18, 1.05, 1.82);
    box(bronze, front - 1, y + 1.12, z, 0.52, 0.085, w - 1);
    for (let s of [-1, 1]) {
      box(iron, front - 1, y + 0.56, z + 2.42 * s, 0.42, 1.12, 0.08);
      box(warm, front - 1.55, y + h - 0.07, z + s * 1.55, 0.14, 0.08, 2.26);
    }
    for (let j = 0; j < 4; j++) {
      const c = a + ((j + 0.5) * w) / 4;
      box(
        glass,
        front,
        y + (h + 0.41) / 2,
        c,
        0.025,
        h - 0.41,
        w / 4 - 0.045,
        0,
        0xffffff,
        false,
      );
      if (j)
        box(iron, front + 0.02, y + h / 2, a + (j * w) / 4, 0.14, h, 0.062);
      box(dark, front - 1.61, y + 0.74, c, 0.45, 0.115, 0.48);
      box(steel, front - 1.61, y + 0.36, c, 0.084, 0.72, 0.084);
      box(iron, front - 1.84, y + 0.938, c, 0.08, 0.42, 0.465);
    }
    for (const H of [0.46, h - 0.56, h])
      box(iron, front + 0.035, y + H, z, 0.17, 0.1, w);
  }
}

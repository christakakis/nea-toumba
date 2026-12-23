import * as T from "three";
import { V, mesh, Surface, pi, canvas, coarse } from "./core";
import { stone, paving } from "./materials";
import { glyphs } from "./returns";
import { etching } from "./inlay";

type XY = number[];
// Each tread follows the plan of its own flight, including the re-entrant
// corner beside the eagle. Offset the tangent intersections, then fillet.
function contour(n: number) {
  const jump = n >= 5,
    k = n * 0.62,
    j = (n - 5) * 0.62;
  const nodes = [
    [-49, -128, 10],
    [-98 - k, -88, 9],
    [-106 - k, -49, 7],
    ...(!jump
      ? [
          [-108 - k, -21, 5],
          [-115 - k, -14, 5],
          [-129 - k, 53, 8],
          [-109 - k, 76 + k, 7],
        ]
      : [
          [-111 - j, -21, 5],
          [-126 - j, -5, 5],
          [-142 - j, 20, 5],
          [-148 - j, 30 + j, 4],
          [-128.4 - j, 34 + j, 2.7],
          [-135 - j, 58 + j, 6],
          [-111 - j, 80 + j, 7],
        ]),
    [-83 - k, 82 + k, 6],
    [-74 - k, 98 + k, 6],
    [-41, 112 + k, 7],
    [100, 114 + k, 7],
    [100, -128, 6],
  ];
  const pts: XY[] = [];
  nodes.forEach(([x, z, r], i) => {
    const dir = (di: number) => {
      let [a, b] = nodes[(i + di + nodes.length) % nodes.length];
      return new T.Vector2(a - x, b - z).normalize();
    };
    const a = dir(-1),
      b = dir(1);
    for (let t = 0; t <= 12; t++) {
      const f = t / 12,
        g = r * (1 - f) ** 2,
        h = r * f * f;
      pts.push([x + a.x * g + b.x * h, z + a.y * g + b.y * h]);
    }
  });
  return pts;
}
const steps = Array.from({ length: 10 }, (_, i) => contour(i));
export function level(x: number, z: number) {
  for (let n = 0; n < steps.length; n++) {
    let inside = false;
    const path = steps[n];
    for (let i = 0, j = path.length - 1; i < path.length; j = i++) {
      const [a, b] = path[j],
        [c, d] = path[i];
      if (z > b != z > d && x < a + ((c - a) * (z - b)) / (d - b))
        inside = !inside;
    }
    if (inside) return -0.16 * n;
  }
  return -1.6;
}

// World-aligned courses. A single UV chart across the west plaza keeps
// the inlays flush with their host stone, even at grazing incidence.
const extent = 128,
  density = coarse ? 16 : 24;
function westStone() {
  const size = density * extent;
  let seed = 3185;
  const rnd = () =>
    (seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0) / 4294967296;
  const tex = canvas(size, size, (c) => {
    c.scale(density, density);
    // X on this drawing increases toward the south and Y toward the west.
    c.translate(25, -81);
    c.fillStyle = "#cabfb6";
    c.fillRect(-25, 81, 128, 128);
    c.save();
    c.translate(21, 137);
    c.rotate(0.205);
    for (let i = -16; i <= 17; i++) {
      c.fillStyle = i % 2 ? "#b2aaa6" : "#e6dbcd";
      c.beginPath();
      c.moveTo(6, 12 + i * 3.3);
      c.lineTo(42, 12 + i * 3.3);
      c.lineTo(93, -9 + i * 3.3);
      c.lineTo(93, -9 + (i + 1) * 3.3);
      c.lineTo(42, 12 + (i + 1) * 3.3);
      c.lineTo(6, 12 + (i + 1) * 3.3);
      c.fill();
    }
    c.restore();
    c.fillStyle = "#c8bfb8";
    c.beginPath();
    c.moveTo(-25, 80);
    c.lineTo(104, 80);
    c.lineTo(104, 86);
    c.lineTo(80, 115);
    c.lineTo(56, 141);
    c.lineTo(32, 135);
    c.lineTo(31, 157);
    c.lineTo(-25, 144);
    c.fill();
    c.save();
    c.translate(15, 107.8);
    c.rotate(0.203);
    glyphs.forEach((g, i) => {
      c.beginPath();
      g.forEach((poly) => {
        poly.forEach(([x, y], j) => {
          const a = (i - 1.5) * 10.2 + (x - 0.5) * 9.1,
            b = (0.5 - y) * 11.8;
          if (j) c.lineTo(a, b);
          else c.moveTo(a, b);
        });
        c.closePath();
      });
      c.strokeStyle = "#8b8178";
      c.lineWidth = 0.09;
      c.stroke();
      c.fillStyle = "#fff6e2";
      c.fill("evenodd");
    });
    c.restore();
    c.save();
    c.translate(25, 135.5);
    c.rotate(0.205);
    const mask = document.createElement("canvas");
    mask.width = 600;
    mask.height = 770;
    const mc = mask.getContext("2d")!;
    mc.fillStyle = "black";
    etching.forEach((row, y) => {
      for (let i = 0; i < row.length; i += 2)
        mc.fillRect(row[i], y, row[i + 1] - row[i], 1);
    });
    const im = mc.getImageData(0, 0, 600, 770),
      buf = im.data.slice();
    for (let n = 0; n < buf.length; n += 4) {
      const ink = buf[n + 3] > 0;
      let edge = false;
      for (const d of [4, 8, -4, -8, 2400, -2400, 4800, -4800])
        if (buf[n + d + 3] > 0 !== ink) {
          edge = true;
          break;
        }
      let v = edge ? 95 : 156;
      im.data.set([v, v - 5, v - 9, edge ? 238 : ink ? 145 : 0], n);
    }
    mc.putImageData(im, 0, 0);
    c.drawImage(mask, -6.45, -8.2775, 12.9, 16.555);
    c.restore();
    c.save();
    c.translate(16, 120);
    c.rotate(0.205);
    // Joints run through the word and the engraving in the same stone grid.
    for (let j = -80; j < 135; j++)
      for (let i = -65; i < 90; i++) {
        const x = i * 1.25,
          y = j * 0.84;
        c.fillStyle =
          (rnd() < 0.5 ? "rgba(255,248,241," : "rgba(89,80,74,") +
          rnd() * 0.116 +
          ")";
        c.fillRect(x, y, 1.25, 0.84);
        c.strokeStyle = "rgba(98,88,81,.50)";
        c.lineWidth = 0.019;
        c.strokeRect(x, y, 1.25, 0.84);
        c.strokeStyle = "rgba(255,255,255,.4)";
        c.strokeRect(x + 0.03, y + 0.03, 1.19, 0.78);
      }
    c.restore();
    // Contact shading at the feet of both flights, in the stone chart.
    for (const ring of [steps[4], steps[9]]) {
      c.beginPath();
      ring.forEach(([x, z], i) => {
        if (!i) c.moveTo(z, -x);
        else c.lineTo(z, -x);
      });
      c.closePath();
      for (const width of [0.7, 0.37, 0.18, 0.1]) {
        c.strokeStyle = "rgba(57,44,31,.14)";
        c.lineWidth = width;
        c.stroke();
      }
    }
    const pixels = c.getImageData(0, 0, size, size),
      p = pixels.data;
    for (let j = 0; j < p.length; j += 4) {
      const d = (rnd() + rnd() - 1) * 17;
      p[j] += d;
      p[j + 1] += d;
      p[j + 2] += d;
    }
    c.putImageData(pixels, 0, 0);
  });
  tex.wrapS = tex.wrapT = T.ClampToEdgeWrapping;
  const m = paving.clone();
  m.color.setHex(0xfaf8f5);
  m.roughness = 0.91;
  m.userData.westStone = true;
  m.customProgramCacheKey = () => "west-apron-v8";
  m.map = tex;
  m.bumpMap = tex;
  m.bumpScale = 0.032;
  m.roughnessMap = null;
  return m;
}
const style = () => {
  const m = stone.clone();
  m.color.setHex(0xdcd2c7);
  return m;
};
export function pavingSlab(
  poly: XY[],
  holes: XY[][],
  y: number,
  chart: boolean,
) {
  const vec = (a: XY[]) => a.map(([x, z]) => new T.Vector2(x, -z));
  const s = new T.Shape(vec(poly));
  holes.forEach((h) => s.holes.push(new T.Path(vec(h))));
  const g = new T.ShapeGeometry(s).rotateX(-pi / 2);
  const p = g.attributes.position;
  for (let i = 0; i < p.count; i++) {
    const x = p.getX(i),
      z = p.getZ(i);
    g.attributes.uv.setXY(
      i,
      chart ? (z + 25) / extent : x / 8,
      chart ? 1 + (x + 81) / extent : -z / 8,
    );
  }
  return g.translate(0, y, 0);
}
let stoneChart: T.MeshStandardMaterial;
export function apron() {
  if (!stoneChart) stoneChart = westStone();
  return stoneChart;
}
export function plaza() {
  // Split the top into a west chart and the regular paving. The cut is
  // limited to the public forecourt, leaving the rest of the concourse intact.
  const core = [
    [-41, -59],
    [41, -59],
    [41, 59],
    [-41, 59],
  ];
  const faces = new Surface(),
    lip = new Surface(),
    treads = new Surface();
  for (let n = 0; n < 10; n++) {
    const pts = steps[n],
      y = -n * 0.16 - 0.006;
    if (n === 0 || n === 5) {
      const g = pavingSlab(pts, [core], y, false);
      const a = apron();
      a.userData.westStone = true;
      mesh(g, a, false);
    } else {
      // Grade each course toward its riser and retain a narrow polished edge.
      const prev = steps[n - 1];
      for (let i = 0; i < pts.length; i++) {
        const k = (i + 1) % pts.length;
        function point(j: number, t: number) {
          const [x, z] = prev[j],
            [a, b] = pts[j];
          return V(x + (a - x) * t, y, z + (b - z) * t);
        }
        for (const [a, b, lo, hi] of [
          [0, 0.22, 0.48, 0.89],
          [0.22, 0.93, 0.89, 0.97],
          [0.93, 1, 1.12, 1.12],
        ])
          treads.quad(
            point(i, a),
            point(k, a),
            point(k, b),
            point(i, b),
            point(i, 0).distanceTo(point(k, 0)) / 3,
            0.18,
            lo,
            hi,
          );
      }
    }
    for (let i = 0; i < pts.length; i++) {
      const [x, z] = pts[i],
        [u, v] = pts[(i + 1) % pts.length];
      const line = (
        s: Surface,
        t: number,
        b: number,
        dark: number,
        light: number,
      ) =>
        s.quad(
          V(x, b, z),
          V(u, b, v),
          V(u, t, v),
          V(x, t, z),
          Math.hypot(u - x, v - z) / 3,
          0.14,
          dark,
          light,
        );
      line(faces, y - 0.032, y - 0.16, 0.48, 0.74);
      line(lip, y, y - 0.032, 0.96, 1);
    }
  }
  faces.end(stone);
  lip.end(style());
  treads.end(style(), false);
}

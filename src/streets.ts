import { foundations, portal } from "./tunnel";
import * as T from "three";
import { Surface, V, up } from "./core";
import { asphalt, stone, chalk, paving } from "./materials";
import type { Item, Triple } from "./layout";
function world(o: Item, p: Triple) {
  return V(...p)
    .applyAxisAngle(up, (o.rotation * Math.PI) / 180)
    .add(V(...o.position));
}
function path(o: Item) {
  const r = o.road!,
    pts = r.points.map((p) => world(o, p));
  if (r.curve && pts.length > 2) return new T.CatmullRomCurve3(pts);
  const c = new T.CurvePath<T.Vector3>();
  for (let i = 1; i < pts.length; i++)
    c.add(new T.LineCurve3(pts[i - 1], pts[i]));
  return c;
}
const surfaces = [asphalt, stone, chalk, paving].map((m) => {
  const mat = m.clone();
  mat.side = T.DoubleSide;
  return mat;
});
export function streets(group: T.Group, objects: Item[]) {
  const strips = surfaces.map(() => new Surface());
  const routes = objects.map((o) => {
      const c = path(o),
        length = c.getLength(),
        n = Math.min(600, Math.max(8, Math.ceil(length / 1.53)));
      const pts = Array.from({ length: n + 1 }, (_, i) => c.getPointAt(i / n));
      return {
        o,
        n,
        length,
        pts,
        box: new T.Box3()
          .setFromPoints(pts)
          .expandByScalar(o.road!.width / 2 + 2),
      };
    });
  let opening: number[][] = [];
  routes.forEach(({ o, n, length, pts, box }, idx) => {
    const { width, pavement, pedestrian, crossings } = o.road!,
      w = width / 2;
    const other = routes.filter((r) => r.o !== o && r.box.intersectsBox(box));
    const dirs = pts.map((_, i) => {
      const a = pts[Math.min(n, i + 1)].clone().sub(pts[Math.max(0, i - 1)]);
      return V(a.z, 0, -a.x).normalize();
    });
    // Only the Kleanthous approach descends into the underground section.
    if (o.id === "south") opening = portal(group, pts, dirs, w, length);
    const pt = (i: number, x: number, h: number) =>
      pts[i]
        .clone()
        .addScaledVector(dirs[i], x)
        .add(V(0, h + idx * 0.004));
    for (let i = 0; i < n; i++) {
      const strip = (j: number, x: number, X: number, y: number, Y = y) => {
        const a = pt(i, x, y),
          b = pt(i, X, Y),
          c = pt(i + 1, X, Y),
          d = pt(i + 1, x, y);
        strips[j].quad(
          a,
          b,
          c,
          d,
          Math.hypot(X - x, Y - y) / 9,
          length / n / 9,
        );
      };
      strip(pedestrian ? 3 : 0, -w, w, 0);
      const open = (x: number) => {
        const p = pt(i, x, 0);
        return other.some(
          (t) =>
            t.box.containsPoint(p) &&
            t.pts.some(
              (q) =>
                Math.abs(p.y - q.y) < 0.8 &&
                Math.hypot(p.x - q.x, p.z - q.z) < t.o.road!.width / 2 + 1,
            ),
        );
      };
      for (const s of [-1, 1]) {
        if (open(s * w)) continue;
        if (pavement) {
          strip(1, s * w, s * w, 0, 0.14);
          strip(1, s * w, s * (w + pavement), 0.14);
          strip(1, s * (w + pavement), s * (w + pavement), 0.14, -0.07);
        }
        if (!pedestrian) strip(2, s * (w - 0.38), s * (w - 0.29), 0.023);
      }
      if (!pedestrian && !open(0)) {
        if (crossings.some((t) => Math.abs(i / n - t) * length < 1.85)) {
          for (let x = -w + 0.72; x < w - 0.72; x += 0.93)
            strip(2, x, x + 0.38, 0.03);
        } else if (i % 4 < 2) strip(2, -0.067, 0.067, 0.024);
      }
    }
  });
  strips.forEach((s, j) => {
    if (!s.idx.length) return;
    const m = new T.Mesh(s.geometry(), surfaces[j]);
    m.receiveShadow = true;
    group.add(m);
  });
  foundations(group, opening);
}

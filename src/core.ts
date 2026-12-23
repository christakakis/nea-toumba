import * as T from "three";
export const scene = new T.Scene(),
  camera = new T.PerspectiveCamera(60, 1, 0.065, 2050);
// Phones and tablets. Also evaluated by the Node checks, which have no window.
export const coarse = !!globalThis.matchMedia?.("(pointer: coarse)").matches;
export const V = (x = 0, y = 0, z = 0) => new T.Vector3(x, y, z),
  up = V(0, 1, 0),
  pi = Math.PI;
export type Vec = T.Vector3;
export const mix = (a: number, b: number, t: number) => a + (b - a) * t,
  clamp = T.MathUtils.clamp;
let seed = 1926;
export const rand = () =>
  (seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0) / 4294967296;
export const color = (s: T.ColorRepresentation) => new T.Color(s);
type Mat = T.Material;
const cube = new T.BoxGeometry(),
  cyl = new T.CylinderGeometry(0.5, 0.5, 1, 9),
  ball = new T.SphereGeometry(0.5, 14, 9);
export const obstacles: number[][] = [];
export const lod: { object: T.Object3D; range: number }[] = [];
const bins = new Map<
  string,
  {
    mat: Mat;
    geo: T.BufferGeometry;
    transforms: T.Matrix4[];
    tints: T.Color[];
    shadow: boolean;
    range: number;
  }
>();
export type Piece = {
  g: T.BufferGeometry;
  m: Mat;
  matrix: T.Matrix4;
  tint: T.Color;
  shadow: boolean;
};
let collector: Piece[] | undefined;
export function collect(draw: () => void) {
  const parts: Piece[] = [];
  collector = parts;
  try {
    draw();
  } finally {
    collector = undefined;
  }
  return parts;
}
export function instance(
  g: T.BufferGeometry,
  m: Mat,
  p: Vec,
  s: Vec,
  q: T.Quaternion | number = 0,
  tint: T.ColorRepresentation = 0xffffff,
  shadow = true,
  range = 0,
) {
  if (collector) {
    collector.push({
      g,
      m,
      matrix: new T.Matrix4().compose(
        p,
        typeof q === "number" ? new T.Quaternion().setFromAxisAngle(up, q) : q,
        s,
      ),
      tint: color(tint),
      shadow,
    });
    return;
  }
  const key = [
    g.id,
    m.uuid,
    shadow,
    range,
    range ? Math.floor(p.x / 42) + "," + Math.floor(p.z / 42) : "",
  ].join("/");
  if (!bins.has(key))
    bins.set(key, { geo: g, mat: m, transforms: [], tints: [], shadow, range });
  const b = bins.get(key)!;
  b.transforms.push(
    new T.Matrix4().compose(
      p,
      typeof q === "number" ? new T.Quaternion().setFromAxisAngle(up, q) : q,
      s,
    ),
  );
  b.tints.push(color(tint));
}
export function flush() {
  for (const b of bins.values()) {
    const mesh = new T.InstancedMesh(b.geo, b.mat, b.transforms.length);
    b.transforms.forEach((v, i) => {
      mesh.setMatrixAt(i, v);
      mesh.setColorAt(i, b.tints[i]);
    });
    mesh.castShadow = b.shadow;
    mesh.receiveShadow = true;
    mesh.computeBoundingSphere();
    scene.add(mesh);
    if (b.range) lod.push({ object: mesh, range: b.range });
  }
  bins.clear();
}
export function box(
  m: Mat,
  x: number,
  y: number,
  z: number,
  w: number,
  h: number,
  d: number,
  a = 0,
  t: T.ColorRepresentation = 0xffffff,
  shadow = true,
  range = 0,
) {
  instance(cube, m, V(x, y, z), V(w, h, d), a, t, shadow, range);
}
export function oval(
  m: Mat,
  p: Vec,
  s: Vec,
  t: T.ColorRepresentation = 0xffffff,
  q = 0,
) {
  instance(ball, m, p, s, q, t);
}
export function beam(
  m: Mat,
  p: Vec,
  e: Vec,
  r: number,
  round = true,
  t: T.ColorRepresentation = 0xffffff,
  shadow = true,
  range = 0,
) {
  const d = e.clone().sub(p);
  instance(
    round ? cyl : cube,
    m,
    p.clone().lerp(e, 0.5),
    V(r, d.length(), r),
    new T.Quaternion().setFromUnitVectors(up, d.normalize()),
    t,
    shadow,
    range,
  );
}
export function mesh(g: T.BufferGeometry, m: Mat, shadow = true) {
  const o = new T.Mesh(g, m);
  o.castShadow = shadow;
  o.receiveShadow = true;
  scene.add(o);
  return o;
}
const skins = new WeakMap<Mat, Mat>();
export class Surface {
  pos: number[] = [];
  uv: number[] = [];
  idx: number[] = [];
  colors: number[] = [];
  quad(
    a: Vec,
    b: Vec,
    c: Vec,
    d: Vec,
    w = a.distanceTo(b),
    h = b.distanceTo(c),
    shade = 1,
    top = shade,
  ) {
    const i = this.pos.length / 3;
    for (const p of [a, b, c, d]) this.pos.push(p.x, p.y, p.z);
    this.uv.push(0, 0, w, 0, w, h, 0, h);
    this.idx.push(i, i + 1, i + 2, i, i + 2, i + 3);
    for (const s of [shade, shade, top, top]) this.colors.push(s, s, s);
  }
  geometry() {
    let g = new T.BufferGeometry();
    g.setAttribute("position", new T.Float32BufferAttribute(this.pos, 3));
    g.setAttribute("uv", new T.Float32BufferAttribute(this.uv, 2));
    g.setAttribute("color", new T.Float32BufferAttribute(this.colors, 3));
    g.setIndex(this.idx);
    g.computeVertexNormals();
    return g;
  }
  end(m: Mat, shadow = true) {
    let mat = skins.get(m);
    if (!mat) {
      mat = m.clone();
      mat.vertexColors = true;
      mat.side = T.DoubleSide;
      skins.set(m, mat);
    }
    return mesh(this.geometry(), mat, shadow);
  }
}
export function ground(
  m: Mat,
  x: number,
  y: number,
  z: number,
  w: number,
  d: number,
  a = 0,
  repeat = 0,
) {
  const g = new T.PlaneGeometry(w, d);
  const uv = g.attributes.uv;
  for (let i = 0; i < 4; i++)
    uv.setXY(
      i,
      uv.getX(i) * (repeat || 1),
      uv.getY(i) * (repeat ? (repeat * d) / w : 1),
    );
  g.rotateX(-pi / 2);
  const o = mesh(g, m, false);
  o.position.set(x, y, z);
  o.rotation.y = a;
  return o;
}
// Path advances clockwise in plan from the north-west tangent.
// Straight faces can bow outward without changing the tangent stations.
export function loop(
  x: number,
  z: number,
  r: number,
  y: number,
  offset = -4,
  bow = 0,
  n = 12,
  k = 8,
  l = 16,
) {
  const a: Vec[] = [];
  for (let i = 0; i < 4; i++) {
    let ang = (i * pi) / 2,
      h = i % 2 ? z : x,
      b = i % 2 ? x : z,
      len = i % 2 ? l : n;
    function push(u: number, v: number) {
      a.push(
        V(
          u * Math.cos(ang) - v * Math.sin(ang),
          y,
          offset + v * Math.cos(ang) + u * Math.sin(ang),
        ),
      );
    }
    for (let j = 0; j < len; j++) {
      let t = j / len;
      push((2 * t - 1) * (h - r), -b - bow * 4 * t * (1 - t));
    }
    for (let j = 0; j < k; j++) {
      let u = (j * pi) / 2 / k;
      push(h - r + r * Math.sin(u), -b + r - r * Math.cos(u));
    }
  }
  return a;
}
export function band(
  a: Vec[],
  b: Vec[],
  m: Mat,
  shade = 1,
  top = shade,
  cast = true,
) {
  const s = new Surface();
  for (let i = 0; i < a.length; i++) {
    let j = (i + 1) % a.length;
    s.quad(a[i], a[j], b[j], b[i], undefined, undefined, shade, top);
  }
  return s.end(m, cast);
}
export function sdf(
  x: number,
  z: number,
  a: number,
  b: number,
  r: number,
  offset = -4,
) {
  const u = Math.abs(x) - a + r,
    v = Math.abs(z - offset) - b + r;
  return (
    Math.hypot(Math.max(0, u), Math.max(0, v)) + Math.min(Math.max(u, v), 0) - r
  );
}
export function canvas(
  w: number,
  h: number,
  paint: (c: CanvasRenderingContext2D) => void,
) {
  const e = document.createElement("canvas");
  e.width = w;
  e.height = h;
  paint(e.getContext("2d")!);
  const t = new T.CanvasTexture(e);
  t.colorSpace = T.SRGBColorSpace;
  t.anisotropy = 8;
  t.wrapS = t.wrapT = T.RepeatWrapping;
  return t;
}
export function panel(m: Mat, p: Vec, w: number, h: number, angle = 0) {
  const s = mesh(new T.PlaneGeometry(w, h), m, false);
  s.position.copy(p);
  s.rotation.y = angle;
  return s;
}
export function dispose() {
  const all = new Set<any>();
  scene.traverse((o) => {
    if (o instanceof T.Mesh || o instanceof T.Sprite) {
      all.add(o.geometry);
      all.add(o.material);
      if (o instanceof T.InstancedMesh) all.add(o);
      for (const v of Object.values(o.material))
        if (v instanceof T.Texture) all.add(v);
    }
  });
  all.forEach((a) => a.dispose?.());
}

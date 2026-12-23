import * as T from "three";
import {
  V,
  Vec,
  band,
  beam,
  box,
  oval,
  instance,
  Surface,
  canvas,
  mesh,
  mix,
  sdf,
} from "./core";
import {
  glass,
  iron,
  steel,
  led,
  std,
  concrete,
  shell,
} from "./materials";
import { facade, podium } from "./exterior";
import { amberMat, covering, poolMat } from "./roof";
import type { Access } from "./navigation";
import { stops } from "./navigation";
import { shots } from "./shots";

// One bay, read off the September renders and section:
//   ridge tube from the roof opening to a PEAK, two KNEES in front of and below
//   it, and two columns falling from the knees to a single FOOT on the deck.
//   Between bays the cloth is folded from three flat triangles that meet at a
//   NOSE just above the knees: a white one hanging from the roof edge between two
//   ridges, and one down to a knee on either side, white then black. The folds
//   run straight from the START of each ridge at the clear strip to the nose and
//   the knees. Below the nose hangs a shorter kite ending in a TIP. Both kites
//   are the same black membrane, and a perforated screen fills the rest down to
//   a hem well above the deck.
// Odd stations carry a full bay, even stations a hanging tip.
const count = 84,
  middle = 5, // the station in the middle of the north side
  quarter = count / 4;
// Plan outline made of arcs: tight round the corners, shallow along the sides
// and tangent where they meet. x, z is the centre of a corner, r its radius; a
// and b are the headings at which the north and the east side turn into it.
// Returns the point t quarters of the way round, clockwise from the middle of the
// north side, so equal steps of t are equal distances along the outline.
function outline(x: number, z: number, r: number, a: number, b: number) {
  const A = r + x / Math.sin(a),
    B = r + z / Math.sin(b),
    turn = Math.PI / 2 - a - b,
    length = A * a + r * turn + B * b;
  return (t: number) => {
    const side = Math.floor(t) & 3,
      part = t - Math.floor(t),
      s = (side & 1 ? 1 - part : part) * length;
    const [h, radius, u, v] =
      s < A * a
        ? [s / A, A, 0, z - (A - r) * Math.cos(a)]
        : s < A * a + r * turn
          ? [a + (s - A * a) / r, r, x, z]
          : [Math.PI / 2 - (length - s) / B, B, x - (B - r) * Math.cos(b), 0];
    return V(
      (u + radius * Math.sin(h)) * (side < 2 ? 1 : -1),
      0,
      (v + radius * Math.cos(h)) * (side % 3 ? 1 : -1),
    );
  };
}
const at = <P>(list: P[], i: number) => list[(i + count) % count];
const stations = [...Array(count).keys()];
// Every module is set out from its two knees: they stand at equal steps on one
// outline, concentric with the shared roof rim, and everything else lies on the
// line square to the middle of the chord between them.
const plan = outline(45, 67, 49.5, 0.0888, 0.0597);
const knee = stations.map((i) =>
  plan((i - middle + (i % 2 ? 0.52 : 0.48)) / quarter).add(V(0, 34.6, -4)),
);
const centre = knee.map((k, i) => at(knee, i - 1).clone().lerp(k, 0.5));
const normal = knee.map((k, i) => {
  const chord = k.clone().sub(at(knee, i - 1)).normalize();
  return V(chord.z, 0, -chord.x);
});
// A point on the axis of module i, set back from its knees.
const axis = (i: number, back: number, y: number) =>
  centre[i].clone().addScaledVector(normal[i], -back).setY(y);
const peak = stations.map((i) => axis(i, 3.6, 42.9)),
  nose = stations.map((i) => axis(i, 2, 37.4)),
  foot = stations.map((i) => axis(i, 8.5, 6.05));
// The ridges leave the outer edge of the shared clear strip at even steps too.
// The strip is centred 4 m south of the shell; the sine takes that up gradually,
// so the ridges in the middle of all four sides run square to it.
const strip = outline(31, 50, 17, 1e-4, 1e-4);
const start = stations.map((i) => {
  const t = (i - middle) / quarter;
  return strip(t - 0.0371 * Math.sin((t * Math.PI) / 2)).setY(40.5);
});
// Each ridge tube runs on in the same line to the edge of the opening.
const inner = start.map((r, i) => {
  let t = 1;
  while (sdf(mix(peak[i].x, r.x, t), mix(peak[i].z, r.z, t), 39, 58, 11, 0) > 0)
    t += 0.001;
  return peak[i].clone().lerp(r, t).setY(40.3);
});
// Outer edge of the flat covering under the folds. The straight folds down to
// the knees pass 0.3 m above it.
const eave = 35;
// The hanging tips shorten and the hem lifts from north (-z) to south.
const south = centre.map((p) => T.MathUtils.smoothstep(p.z, -80, 72));
const column = (i: number, side: number, t: number) =>
  at(knee, side < 0 ? i - 1 : i)
    .clone()
    .lerp(at(foot, i + side), t);
// Just behind the two columns, on the axis between them.
const tip = stations.map((i) => {
  const t = mix(0.79, 0.44, south[i]),
    p = column(i, -1, t).lerp(column(i, 1, t), 0.5);
  return axis(i, centre[i].clone().sub(p).dot(normal[i]) + 0.25, p.y);
});

// Offset so that cores and stairs flank the main entrance instead of blocking it.
const cores = stations.filter((i) => i % 8 === 2),
  flights = stations.filter((i) => i % 8 === 6);
// The lobby wall and its piers, less the width of a person.
const wall = facade(podium, 0.4);
const indoors = (x: number, z: number) => {
  let inside = false;
  for (let i = 0, j = wall.length - 1; i < wall.length; j = i++) {
    const a = wall[i],
      b = wall[j];
    if (a.z > z !== b.z > z && x < ((b.x - a.x) * (z - a.z)) / (b.z - a.z) + a.x)
      inside = !inside;
  }
  return inside;
};
// Where the axis of each module meets the face of the building.
const base = stations.map((i) => {
  let back = 10;
  for (let p = axis(i, back, podium); !indoors(p.x, p.z); p = axis(i, back, podium))
    back += 0.05;
  return axis(i, back - 0.4, podium);
});
const local = (i: number, x: number, z: number) => {
  const n = normal[i],
    dx = x - base[i].x,
    dz = z - base[i].z;
  return [dx * n.z - dz * n.x, dx * n.x + dz * n.z];
};
export const septemberAccess: Access = {
  arrivals: stops.map((s, i) =>
    i === 7
      ? [s[0], V(-66, 79, -105), V(4, 36, -38), 2, 64]
      : i === 0
        ? [s[0], s[1], V(-86, 18, -4), 0, 65]
        : s,
  ),
  blocks: (x, z) => {
    if (indoors(x, z)) return true;
    if (foot.some((p, i) => i % 2 && Math.hypot(x - p.x, z - p.z) < 0.85))
      return true;
    // u runs along the facade, o outwards. A flight blocks only where it is
    // lower than a person; walk under the rest.
    return (
      cores.some((i) => {
        const [u, o] = local(i, x, z);
        return Math.abs(u) < 2.95 && Math.abs(o) < 3.25;
      }) ||
      flights.some((i) => {
        const [u, o] = local(i, x, z);
        return u > -5.4 && u < 0 && o > 1.2 && o < 3.4;
      })
    );
  },
};
export const septemberTour = shots.map((s) => {
  if (s.id === "plaza-wide")
    return {
      ...s,
      path: () => [V(-193, 34, 60), V(-181, 29, 30), V(-171, 21, 5)],
      look: () => [V(-91, 19, 3), V(-91, 20, -7)],
    };
  if (s.id === "aerial-reveal")
    return {
      ...s,
      path: () => [V(-305, 56, -170), V(-277, 98, -129), V(-242, 156, -104)],
    };
  return s;
});

class Membrane extends Surface {
  private lamps: number[] = [];
  // Gives the faces added since the last call their own concealed lamp: the way
  // to it from every vertex, and its strength. Shaded in lighting.ts at night.
  lit(p: Vec, power: number) {
    for (let i = this.lamps.length / 4; i < this.pos.length / 3; i++)
      this.lamps.push(
        p.x - this.pos[i * 3],
        p.y - this.pos[i * 3 + 1],
        p.z - this.pos[i * 3 + 2],
        power,
      );
  }
  private lines: number[] = [];
  // The same for the orange lines hidden behind the tubes, given as start, end
  // and the strength at either: how far the nearest one is, and its strength.
  lined(...lines: [Vec, Vec, number, number][]) {
    const p = V(),
      q = V();
    for (let i = this.lines.length / 2; i < this.pos.length / 3; i++) {
      p.fromArray(this.pos, i * 3);
      let near = 0,
        power = 0;
      for (const [a, b, from, to] of lines) {
        const line = new T.Line3(a, b),
          t = line.closestPointToPointParameter(p, true),
          d = line.at(t, q).distanceTo(p),
          w = mix(from, to, t);
        if (w / (1 + d) > power / (1 + near)) [near, power] = [d, w];
      }
      this.lines.push(near, power);
    }
  }
  geometry() {
    this.lit(V(), 0);
    this.lined();
    return super
      .geometry()
      .setAttribute("lamp", new T.Float32BufferAttribute(this.lamps, 4))
      .setAttribute("line", new T.Float32BufferAttribute(this.lines, 2));
  }
  // Faces must wind outwards: the shadow lookup is offset along the normal.
  private faces(a: Vec, b: Vec, c: Vec) {
    const out = V(a.x, 60, a.z + 4);
    return b.clone().sub(a).cross(c.clone().sub(a)).dot(out) > 0;
  }
  // Flat gore with UVs in metres, or level with the ground when `along` is given.
  tri(a: Vec, b: Vec, c: Vec, tones: number[], along?: Vec) {
    const n = this.pos.length / 3,
      edge = b.clone().sub(a),
      w = edge.length(),
      side = c.clone().sub(a),
      u = side.dot(edge.normalize());
    for (const p of [a, b, c]) this.pos.push(...p.toArray());
    for (const s of tones) this.colors.push(s, s, s);
    if (along) for (const p of [a, b, c]) this.uv.push(p.dot(along), p.y);
    else
      this.uv.push(0, 0, w, 0, u, Math.sqrt(Math.max(0, side.lengthSq() - u * u)));
    if (this.faces(a, b, c)) this.idx.push(n, n + 1, n + 2);
    else this.idx.push(n, n + 2, n + 1);
  }
  // Tensioned kite. The straight edges are held by steel; the valley between
  // them is pulled in to a soft crease, so light grades across the cloth.
  kite(top: Vec, left: Vec, right: Vec, bottom: Vec) {
    const n = this.pos.length / 3,
      cols = [-1, -0.74, -0.48, -0.27, -0.12, 0, 0.12, 0.27, 0.48, 0.74, 1],
      rows = [0, 0.25, 0.5, 0.75, 1, 1.12, 1.25, 1.4, 1.55, 1.7, 1.85, 2],
      bend = (top.y - left.y) / (top.y - bottom.y),
      soft = 0.2,
      crest = Math.hypot(1, soft);
    for (const r of rows) {
      const upper = r <= 1,
        t = upper ? r : r - 1,
        L = upper ? top.clone().lerp(left, t) : left.clone().lerp(bottom, t),
        R = upper ? top.clone().lerp(right, t) : right.clone().lerp(bottom, t),
        s = upper ? r * bend : bend + (1 - bend) * t,
        mid = L.clone().lerp(R, 0.5),
        sink = top.clone().lerp(bottom, s).sub(mid),
        half = L.distanceTo(R) / 2;
      for (const u of cols) {
        const depth = (crest - Math.hypot(u, soft)) / (crest - soft);
        this.pos.push(
          ...L.clone()
            .lerp(R, (u + 1) / 2)
            .addScaledVector(sink, depth)
            .toArray(),
        );
        this.uv.push(u * half, s * top.distanceTo(bottom));
        const tone = 1 - 0.3 * depth * (1 - 0.5 * s);
        this.colors.push(tone, tone, tone);
      }
    }
    const w = cols.length,
      last = rows.length - 2,
      flip = !this.faces(top, left, right);
    for (let r = 0; r <= last; r++)
      for (let c = 0; c < w - 1; c++) {
        const a = n + r * w + c;
        const face = (b: number, c: number) =>
          flip ? this.idx.push(a, c, b) : this.idx.push(a, b, c);
        // The first and last rows collapse to a point.
        if (r < last) face(a + w, a + w + 1);
        if (r > 0) face(a + w + 1, a + 1);
      }
  }
}
// Coated cloth, 4.8 m per repeat: fine grain, faint tension marks and two welded
// seams. Its own pattern generator leaves the shared random seed of the stands untouched.
function cloth() {
  const map = canvas(1024, 1024, (c) => {
    c.fillStyle = "#f4f4f4";
    c.fillRect(0, 0, 1024, 1024);
    let n = 7;
    const next = () => (n = (Math.imul(n, 1664525) + 1013904223) >>> 0) >>> 12;
    for (let i = 0; i < 34; i++) {
      const x = next() % 1024,
        y = next() % 1024,
        r = 70 + (next() % 170);
      for (const dx of [-1024, 0, 1024])
        for (const dy of [-1024, 0, 1024]) {
          const g = c.createRadialGradient(x + dx, y + dy, 0, x + dx, y + dy, r);
          g.addColorStop(0, i % 2 ? "#ffffff18" : "#8080800e");
          g.addColorStop(1, i % 2 ? "#ffffff00" : "#80808000");
          c.fillStyle = g;
          c.fillRect(x + dx - r, y + dy - r, 2 * r, 2 * r);
        }
    }
    // Irregular grain: a ruled weave would shimmer at a distance.
    for (let i = 0; i < 60000; i++) {
      c.fillStyle = i % 2 ? "#ffffff24" : "#00000014";
      c.fillRect(next() % 1024, next() % 1024, 2, 2);
    }
    for (const x of [2, 514]) {
      c.fillStyle = "#ffffff38";
      c.fillRect(x, 0, 14, 1024);
      c.fillStyle = "#00000042";
      c.fillRect(x, 0, 2, 1024);
      c.fillRect(x + 14, 0, 2, 1024);
    }
  });
  map.repeat.set(1 / 4.8, 1 / 4.8);
  return map;
}
function fabric(color: number, rough: number, map: T.Texture, name: string) {
  const mat = std(color, rough, 0, {
    map,
    bumpMap: map,
    bumpScale: 0.004,
    roughnessMap: map,
    vertexColors: true,
    side: T.DoubleSide,
  });
  mat.userData.membrane = name;
  mat.customProgramCacheKey = () => name;
  return mat;
}
// Marks round members for a steady night wash, see lighting.ts.
function slim(mat: T.MeshStandardMaterial, name = "slim") {
  mat.userData.slim = mat.userData[name] = true;
  mat.customProgramCacheKey = () => name;
  return mat;
}
const upright = new T.PlaneGeometry(),
  flat = upright.clone().rotateX(-Math.PI / 2);
export function september() {
  const weave = cloth();
  const black = fabric(0x3c404c, 0.46, weave, "cloth"),
    white = fabric(0xe9e5e3, 0.62, weave, "cloth");
  // Perforations 48 mm wide on an 80 mm grid. Mipmaps average them to an even
  // veil, so the screen needs no separate distant material.
  const holes = canvas(256, 256, (c) => {
    c.fillStyle = "#fff";
    c.fillRect(0, 0, 256, 256);
    c.globalCompositeOperation = "destination-out";
    for (let y = 0; y < 8; y++)
      for (let x = 0; x < 8; x++) {
        c.beginPath();
        c.arc(x * 32 + (y % 2 ? 24 : 8), y * 32 + 16, 9.6, 0, 7);
        c.fill();
      }
  });
  holes.repeat.set(1 / 0.64, 1 / 0.64);
  // Coated metal mesh: it mirrors the cool sky rather than taking the warm sun
  // as a pale diffuse grey, which read salmon. Part opacity lets the lobby show.
  const veil = fabric(0x767d85, 0.56, holes, "screen");
  veil.metalness = 0.42;
  veil.opacity = 0.82;
  veil.bumpMap = veil.roughnessMap = null;
  veil.transparent = true;
  veil.depthWrite = false;
  veil.forceSinglePass = true;

  const satin = slim(std(0x8f929b, 0.34, 0.86)),
    // The tubes that hide the orange lines. Their tint is a direction, see hidden().
    raker = slim(satin.clone(), "raker"),
    bronze = slim(std(0x37363a, 0.42, 0.7)),
    rail = slim(steel.clone()),
    footing = slim(concrete.clone()),
    // Neutral grey: a warm wall behind the grey screen read as salmon through it.
    stone = std(0xa6a8ab, 0.84, 0, { map: shell.map }),
    slate = std(0x7c7f8a, 0.74),
    clear = std(0xc4d2d6, 0.12, 0.1, {
      transparent: true,
      opacity: 0.24,
      depthWrite: false,
    });
  const kites = new Membrane(),
    folds = new Membrane(),
    gores = new Membrane(),
    screens = new Membrane();
  const tube = (m: T.Material, a: Vec, b: Vec, d: number) =>
    beam(m, a, b, d, true, 0xffffff, d > 0.18);
  const node = (m: T.Material, p: Vec, d: number) => oval(m, p, V(d, d, d));

  for (let i = 0; i < count; i++) {
    const main = i % 2 === 1,
      left = at(knee, i - 1),
      right = knee[i];
    if (main) {
      const P = peak[i],
        R = start[i],
        F = foot[i];
      const lamp = F.clone().addScaledVector(normal[i], 0.95).setY(podium);
      kites.kite(P, left, right, F);
      kites.lit(lamp, 1);
      // Orange lines run behind the two upper tubes of the kite and fade out down
      // the columns. The tubes catch them on the side that faces into the kite.
      const spill = [left, right].map((k): [Vec, Vec, number, number] => [
          k,
          k.clone().lerp(F, 0.42),
          0.4,
          0,
        ]),
        // Into the kite, square to the tube and to the roof fold on its far side.
        hidden = (k: Vec) => {
          const d = P.clone().lerp(F, 0.3).sub(k),
            tube = P.clone().sub(k).normalize(),
            roof = R.clone().sub(k).projectOnPlane(tube).normalize();
          d.projectOnPlane(tube).projectOnPlane(roof).normalize();
          return new T.Color(d.x / 2 + 0.5, d.y / 2 + 0.5, d.z / 2 + 0.5);
        };
      kites.lined([P, left, 1, 1], [P, right, 1, 1], ...spill);
      tube(satin, inner[i], P, 0.5);
      node(satin, P, 0.62);
      const along = V(normal[i].z, 0, -normal[i].x);
      // Each valley is white on the side of the bay before it and black on the
      // side of the bay after it, the same way round the whole ring.
      for (const [k, s, skin] of [
        [left, at(nose, i - 1), gores],
        [right, at(nose, i + 1), folds],
      ] as const) {
        // Darker into the fold between the two, where less sky reaches.
        folds.tri(R, P, k, [0.7, 0.8, 0.62]);
        // Light lines lie hidden in the folds round the nose and fade away from it.
        const line = R.clone().lerp(s, 0.96).add(V(0, 2.4));
        folds.lit(line, 0.065);
        folds.lined([P, k, 0.1, 0.1]);
        skin.tri(R, k, s, [0.82, 0.76, 1]);
        skin.lit(line, skin === gores ? 0.014 : 0.08);
        skin.lined([k, k.clone().lerp(P, 0.3), skin === gores ? 0.006 : 0.08, 0]);
        beam(raker, P, k, 0.54, true, hidden(k));
        tube(satin, R, k, 0.2);
        tube(bronze, R, s, 0.13);
        tube(bronze, s, k, 0.15);
        tube(bronze, k, F, 0.6);
        oval(raker, k, V(0.66, 0.66, 0.66), hidden(k));
      }
      // White pedestal, base plate and a floor lamp at every foot.
      tube(footing, F.clone().setY(podium), F, 0.98);
      tube(rail, F, F.clone().setY(6.13), 1.1);
      instance(flat, poolMat, lamp.clone().setY(podium + 0.03), V(13, 1, 13), 0, 0xffffff, false);
      tube(led, lamp, lamp.clone().setY(podium + 0.05), 0.34);
      for (const side of [-1, 1])
        beam(
          led,
          lamp.clone().addScaledVector(along, side * 1.6),
          lamp.clone().addScaledVector(along, side * 5.4),
          0.07,
          false,
          0xffffff,
          false,
        );
      continue;
    }
    const S = nose[i],
      E = tip[i];
    kites.kite(S, left, right, E);
    kites.lit(E.clone().addScaledVector(normal[i], 2).setY(podium), 0.25);
    kites.lined(
      [left, column(i, -1, 0.42), 0.42, 0],
      [right, column(i, 1, 0.42), 0.42, 0],
    );
    tube(bronze, left, E, 0.11);
    tube(bronze, right, E, 0.11);
    // Central triangle, from where the shared transparent strip ends.
    const [a, b] = [at(start, i - 1), at(start, i + 1)];
    gores.tri(a, b, S, [1, 1, 1]);
    // Bounced off the lit folds either side of the nose.
    gores.lit(S.clone().add(V(0, 2.4)), 0.012);
    gores.quad(a.clone().setY(39.99), b.clone().setY(39.99), b, a);
    tube(rail, a, b, 0.12);
    const hem = mix(0.84, 0.75, south[i]),
      A = column(i, -1, hem),
      B = column(i, 1, hem);
    const along = V(normal[i].z, 0, -normal[i].x);
    screens.tri(left, A, E, [0.9, 1, 0.95], along);
    screens.tri(right, E, B, [0.9, 0.95, 1], along);
    screens.tri(A, B, E, [1, 1, 0.95], along);
    // An amber wall lamp in every bay, on the front of the lift core if there is
    // one. It shines through the screen and on to the deck.
    const out = i % 8 === 2 ? 2.95 : 0.65,
      spot = base[i].clone().addScaledVector(normal[i], out).setY(mix(10.2, 11, south[i])),
      turn = Math.atan2(normal[i].x, normal[i].z);
    box(iron, spot.x, spot.y - 0.3, spot.z, 0.7, 0.14, 0.24, turn, 0xffffff, false);
    instance(upright, amberMat, spot, V(out > 1 ? 5.2 : 10, 8.6, 1), turn, 0xffffff, false);
    instance(
      flat,
      amberMat,
      spot.clone().addScaledVector(normal[i], 1.5).setY(podium + 0.04),
      V(15, 1, 15),
      0,
      new T.Color(0.14, 0.32, 0.6),
      false,
    );
    screens.lit(spot, 1);
    tube(rail, A, B, 0.13);
  }
  lobby(stone, slate, clear, rail, bronze);
  covering(eave);

  // Close the inside of the top spandrel behind the trusses.
  const lining = new Surface(),
    sill = facade(34, 1.96),
    head = facade(eave + 0.4, 1.96);
  for (let i = 0; i < sill.length; i++) {
    const j = (i + 1) % sill.length;
    lining.quad(sill[i], sill[j], head[j], head[i], undefined, undefined, 0.74, 1);
  }
  const liner = shell.clone();
  liner.vertexColors = true;
  liner.color.set(0x8c8f93);
  mesh(lining.geometry(), liner, false);
  for (const [group, material] of [
    [kites, black],
    [folds, black],
    [gores, white],
    [screens, veil],
  ] as const) {
    const m = mesh(group.geometry(), material);
    if (material === veil) m.renderOrder = 1;
  }
}
// What shows below the hem and through the screen: a grey entrance level set
// back from the feet, open galleries, stair flights and solid lift cores.
function lobby(
  stone: T.Material,
  slate: T.Material,
  clear: T.Material,
  rail: T.Material,
  post: T.Material,
) {
  const floors = [14.3, 19.8, 25.3, 30.8],
    levels = [podium, ...floors, eave + 0.35];
  const rings = levels.map((h) => facade(h, 1.66)),
    n = rings[0].length;
  // Rooms behind the glass, lit from the ceiling at night, some more than others.
  const room = glass.clone();
  room.vertexColors = true;
  room.side = T.DoubleSide;
  room.userData.lobby = true;
  room.customProgramCacheKey = () => "lobby";
  const pane = new Surface();
  for (let k = 1; k < levels.length; k++) {
    if (k < 3) {
      band(rings[k - 1], rings[k], stone, 0.92, 0.78);
      continue;
    }
    for (let i = 0; i < n; i++)
      pane.quad(
        rings[k - 1][i],
        rings[k - 1][(i + 1) % n],
        rings[k][(i + 1) % n],
        rings[k][i],
        undefined,
        undefined,
        0.75 + 0.25 * Math.abs(Math.sin(i * 12.99 + k * 78.2)),
      );
  }
  mesh(pane.geometry(), room);
  for (const h of floors) {
    const edge = facade(h, -1.7),
      under = facade(h - 0.6, -1.7);
    band(facade(h - 0.6, 1.66), under, stone, 0.85, 1);
    band(under, edge, slate);
    band(edge, facade(h, 1.66), slate, 0.9);
    band(facade(h, -1.55), facade(h + 1.1, -1.55), clear, 1, 1, false);
  }
  const doors = new Surface();
  for (let i = 0; i < n; i++) {
    const j = (i + 1) % n;
    const p = (k: number, u: number, y: number, out: number) => {
      const t = (y - levels[k]) / (levels[k + 1] - levels[k]);
      const e = rings[k][j].clone().sub(rings[k][i]).normalize();
      return rings[k][i]
        .clone()
        .lerp(rings[k][j], u)
        .lerp(rings[k + 1][i].clone().lerp(rings[k + 1][j], u), t)
        .addScaledVector(V(e.z, 0, -e.x), out);
    };
    // Glazed entrance doors in every bay, under a lit header.
    doors.quad(p(0, 0.17, 5.12, 0.1), p(0, 0.83, 5.12, 0.1), p(0, 0.83, 8.7, 0.1), p(0, 0.17, 8.7, 0.1));
    for (let k = 0; k <= 4; k++)
      beam(iron, p(0, 0.17 + k * 0.165, 5.1, 0.14), p(0, 0.17 + k * 0.165, 8.75, 0.14), 0.11, false);
    for (const y of [7.6, 8.75])
      beam(iron, p(0, 0.17, y, 0.14), p(0, 0.83, y, 0.14), 0.12, false);
    for (const u of [0.17, 0.39, 0.61, 0.83])
      beam(iron, p(0, u, 9.1, 0.02), p(0, u, 13.7, 0.02), 0.07, false, 0xffffff, false);
    beam(led, p(0, 0.17, 8.95, 0.16), p(0, 0.83, 8.95, 0.16), 0.13, false, 0xffffff, false);
    beam(concrete, p(0, 0, 5.1, 0.25), p(0, 0, 13.7, 0.25), 0.7, false);
    for (const u of [0.25, 0.75])
      beam(led, p(0, u, 13.68, 1.1), p(0, u, 13.68, 2.5), 0.12, false, 0xffffff, false);
    for (let k = 2; k < 5; k++) {
      const [lo, hi] = [levels[k], levels[k + 1] - 0.6];
      for (const u of [0, 0.5])
        beam(iron, p(k, u, lo, 0.08), p(k, u, hi, 0.08), 0.14, false);
    }
  }
  mesh(doors.geometry(), room, false);
  for (const i of cores) {
    const q = normal[i],
      c = base[i].clone().addScaledVector(q, 1.15);
    box(slate, c.x, 19.2, c.z, 5.2, 28.2, 3.5, Math.atan2(q.x, q.z));
  }
  const rod = (m: T.Material, a: Vec, b: Vec, d: number) =>
    beam(m, a, b, d, true, 0xffffff, false);
  const cube = new T.BoxGeometry();
  for (const i of flights) {
    const q = normal[i],
      along = V(q.z, 0, -q.x);
    const p = (u: number, out: number, y: number) =>
      base[i].clone().addScaledVector(along, u).addScaledVector(q, out).setY(y);
    for (const [from, to] of [
      [p(-5, 2.3, podium), p(4, 2.3, 9.7)],
      [p(4, 0.6, 9.7), p(-5, 0.6, 14.3)],
    ]) {
      const run = to.clone().sub(from),
        d = run.clone().normalize();
      instance(
        cube,
        concrete,
        from.clone().lerp(to, 0.5).add(V(0, -0.3)),
        V(run.length(), 0.24, 1.5),
        new T.Quaternion().setFromRotationMatrix(
          new T.Matrix4().makeBasis(d, q.clone().cross(d), q),
        ),
      );
      for (let k = 0; k < 28; k++) {
        const s = from.clone().addScaledVector(run, (k + 0.5) / 28);
        box(concrete, s.x, s.y - 0.09, s.z, 0.34, 0.18, 1.5, Math.atan2(q.x, q.z));
      }
      for (const side of [-0.72, 0.72]) {
        const pt = (t: number, h: number) =>
          from.clone().addScaledVector(run, t).addScaledVector(q, side).add(V(0, h));
        for (const h of [0.55, 1.05]) rod(rail, pt(0, h), pt(1, h), 0.055);
        for (let k = 0; k <= 7; k++)
          rod(post, pt(k / 7, 0), pt(k / 7, 1.05), 0.045);
      }
    }
    const land = p(4.8, 1.45, 9.58);
    box(concrete, land.x, land.y, land.z, 1.7, 0.24, 3.2, Math.atan2(q.x, q.z));
    for (const h of [0.55, 1.05]) {
      const [a, b] = [p(5.6, -0.1, 9.7 + h), p(5.6, 3, 9.7 + h)];
      rod(rail, a, b, 0.055);
      rod(rail, b, p(4, 3, 9.7 + h), 0.055);
    }
    for (const out of [-0.1, 1.45, 3])
      rod(post, p(5.6, out, 9.7), p(5.6, out, 10.75), 0.045);
  }
}

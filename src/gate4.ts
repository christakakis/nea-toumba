import { V, Vec, Surface, beam, mix } from "./core";
import { stone, steel, iron, bronze, warm, std } from "./materials";
import { rise, divisions, balustrade } from "./terraces";
import { returnWall } from "./relief";
import { heraldry } from "./fanwall";

// Stations run uphill. The edges of the lower bank are the corner generators.
// Each interval is one seating tread except 25..27 (one in-rake landing).
const front = 25,
  rear = 27,
  last = 57,
  level = rise(front, false, true);
function elevation(r: number) {
  return rise(
    r <= front
      ? r
      : r < rear
        ? front
        : mix(26, last, (r - rear) / (last - rear)),
    false,
    true,
  );
}
const limit = (r: number) =>
  r < 47 ? 4 : 4 * Math.sqrt(Math.max(0, (56.55 - r) / 10));
const axes = [-3, -2, -1, 0, 1, 2, 3];
export const gateAudit = {
  level,
  wingSeats: 0,
  landingSpan: 0,
  centreSeats: 0,
  depth: 0,
  portals: 0,
  stairs: 0,
  flanks: 0,
  joinError: 0,
  seatsInCuts: 0,
  rows: [] as number[],
};

export function buildGate(
  crown: Vec[][],
  normal: Vec[][],
  treads: Surface,
  stairs: Surface,
  backs: Surface,
  panes: Surface,
  seat: (sector: number, p: Vec, yaw: number, white: boolean) => void,
) {
  const withHeight = (p: Vec, h: number) => p.clone().setY(h);
  const cast = new Surface(),
    soffit = new Surface(),
    paving = new Surface();
  const rails = (a: Vec, b: Vec, d = 0.043) => beam(steel, a, b, d);
  const shift = (r: number) =>
    r <= front
      ? 0
      : r < rear
        ? (1.44 * (r - front)) / 2
        : 1.44 * Math.max(0, (47 - r) / 20);
  // u is measured in bays. Linearly interpolate the eight straight chords, so
  // splitting a tread for a stair does not make cracks in the next riser.
  function at(r: number, u: number, h: number, dx = 0) {
    const k = Math.floor(r),
      f = r - k;
    const p = crown[k][6].clone().lerp(crown[Math.min(k + 1, last)][6], f);
    const half = p.x;
    const x = (u * half) / 4 + dx,
      a = Math.abs((4 * x) / half),
      n = Math.min(3, Math.floor(a));
    const bow = ((1.24 * r) / 57) * (half / 45) ** 2;
    return V(
      x,
      h,
      -58.5 -
        r * 0.795 -
        shift(r) +
        (bow * mix(n * n, (n + 1) ** 2, a - n)) / 16,
    );
  }
  const raise = (p: Vec, h: number) => p.clone().add(V(0, h));
  // A closed section swept between two end planes. The vertex gradient at
  // each footing gives a contact shadow even when the sun is behind the roof.
  function solid(
    a: Vec,
    b: Vec,
    c: Vec,
    d: Vec,
    ta: Vec,
    tb: Vec,
    tc: Vec,
    td: Vec,
    lo = 0.27,
    hi = 0.93,
  ) {
    cast.quad(a, b, tb, ta, undefined, undefined, lo, hi);
    cast.quad(b, c, tc, tb, undefined, undefined, lo, hi);
    cast.quad(c, d, td, tc, undefined, undefined, lo, hi);
    cast.quad(d, a, ta, td, undefined, undefined, lo, hi);
    cast.quad(ta, tb, tc, td);
    cast.quad(d, c, b, a, 1, 1, 0.26);
  }
  function cheek(
    u: number,
    x: number,
    w: number,
    r: number,
    q: number,
    y: number,
    Y: number,
    h: number,
    H: number,
  ) {
    const p = (s: number, z: number, b: number) => at(s, u, z, x + (b * w) / 2);
    solid(
      p(r, y, -1),
      p(r, y, 1),
      p(q, Y, 1),
      p(q, Y, -1),
      p(r, h, -1),
      p(r, h, 1),
      p(q, H, 1),
      p(q, H, -1),
    );
  }
  function guard(a: Vec, b: Vec, h = 0.97) {
    const n = Math.ceil(a.distanceTo(b) / 1.44);
    for (let i = 0; i <= n; i++) {
      const p = a.clone().lerp(b, i / n);
      beam(iron, p, raise(p, h), 0.043);
    }
    for (const z of h < 0.6 ? [h] : [0.32, 0.59, h])
      rails(raise(a, z), raise(b, z), z === h ? 0.055 : 0.028);
  }
  // The corridor has a common soffit, front downstand, and fully level floor.
  // Break the front rail only for the ordinary radial aisles.
  gateAudit.depth = at(front, 0, level).z - at(rear, 0, level).z;
  for (let u = -4; u < 4; u++) {
    const a = at(front, u, level),
      b = at(front, u + 1, level),
      c = at(rear, u + 1, level),
      d = at(rear, u, level);
    paving.quad(a, b, c, d, undefined, undefined, 0.8, 0.67);
    soffit.quad(
      raise(d, -0.31),
      raise(c, -0.31),
      raise(b, -0.31),
      raise(a, -0.31),
    );
    for (const [p, q] of [
      [a, b],
      [d, c],
      [a, d],
      [b, c],
    ])
      cast.quad(raise(p, -0.31), raise(q, -0.31), q, p);
    const start = at(front, u, level, 0.56),
      end = at(front, u + 1, level, -0.56);
    const edge = Math.abs(u + 0.5) > 3;
    const h = edge ? 0.83 : 0.16;
    solid(
      start,
      end,
      end.clone().add(V(0, 0, -0.17)),
      start.clone().add(V(0, 0, -0.17)),
      raise(start, h),
      raise(end, h),
      raise(end, h).add(V(0, 0, -0.17)),
      raise(start, h).add(V(0, 0, -0.17)),
    );
    beam(bronze, raise(start, h + 0.02), raise(end, h + 0.02), 0.052, false);
    guard(raise(start, h), raise(end, h), edge ? 0.22 : 0.86);
  }
  // Uprake portal voids. The branch stairs bypass both jambs and reunite
  // on a landing above the roof of each opening.
  for (const u of axes) {
    gateAudit.portals++;
    const p = (r: number, x: number, h: number) => at(r, u, level + h, x);
    const lintel = rear + 0.78,
      back = 32,
      clear = 2.28;
    const roof = elevation(back) - level;
    for (const s of [-1, 1]) {
      cheek(
        u,
        s * 1.22,
        0.2,
        rear,
        lintel,
        level - 0.32,
        level - 0.32,
        level + 1.04,
        level + 2.65,
      );
      cheek(
        u,
        s * 1.22,
        0.2,
        lintel,
        back,
        level - 0.32,
        level - 0.32,
        level + 2.65,
        level + roof,
      );
      const a = p(lintel, s * 1.115, 0),
        b = p(back, s * 1.115, 0);
      soffit.quad(a, raise(a, clear), raise(b, clear), b, 1, 1, 0.46, 0.03);
      rails(p(rear, s * 1.04, 0.93), p(back - 0.1, s * 1.04, 0.93));
      for (const k of [0.1, 2.4, 4.6])
        beam(
          iron,
          p(rear + k, s * 1.04, 0.92),
          p(rear + k, s * 1.12, 0.92),
          0.045,
        );
      guard(p(lintel, s * 1.22, 2.65), p(back, s * 1.22, roof), 0.91);
    }
    soffit.quad(
      p(rear, -1.12, 0),
      p(rear, 1.12, 0),
      p(back, 1.12, 0),
      p(back, -1.12, 0),
      1,
      1,
      1,
      0.04,
    );
    soffit.quad(
      p(lintel, -1.12, clear),
      p(lintel, 1.12, clear),
      p(back, 1.12, clear),
      p(back, -1.12, clear),
      1,
      1,
      0.3,
      0.04,
    );
    soffit.quad(
      p(back, -1.12, 0),
      p(back, 1.12, 0),
      p(back, 1.12, clear),
      p(back, -1.12, clear),
      1,
      1,
      0.009,
      0.038,
    );
    cast.quad(
      p(lintel, -1.12, clear),
      p(lintel, 1.12, clear),
      p(lintel, 1.12, 2.65),
      p(lintel, -1.12, 2.65),
      1,
      1,
      0.5,
      0.95,
    );
    cast.quad(
      p(lintel, -1.12, 2.65),
      p(lintel, 1.12, 2.65),
      p(back, 1.12, roof),
      p(back, -1.12, roof),
    );
    beam(
      warm,
      p(lintel + 0.1, -0.9, clear - 0.025),
      p(lintel + 0.1, 0.9, clear - 0.025),
      0.038,
      false,
    );
    guard(p(lintel, -1.22, 2.65), p(lintel, 1.22, 2.65), 0.91);
  }
  for (let r = 0; r < last; r++) {
    gateAudit.rows[r] = 0;
    if (r === front || r === front + 1) continue;
    const y = elevation(r),
      prev = r ? elevation(r - 1) : -0.08,
      edge = limit(r);
    const gap = (u: number) =>
      Math.abs(u) < 4 && r >= rear && r < 32 ? 1.32 : 0;
    function route(u: number) {
      if (gap(u)) return gap(u) + 0.94;
      if (r === 32 && Math.abs(u) < 4) return 2.26;
      return 0.52;
    }
    for (let j = -4; j < 4; j++) {
      let l = Math.max(-edge, j),
        h = Math.min(edge, j + 1);
      if (h <= l) continue;
      const P = (u: number, offset: number, s: number, z: number) =>
        at(r + s, u, z, offset);
      const a = P(l, gap(l), 0, y),
        b = P(h, -gap(h), 0, y),
        c = P(h, -gap(h), 1, y),
        d = P(l, gap(l), 1, y);
      treads.quad(a, b, c, d, 1, 1, 0.75, 0.19);
      if (r !== 32)
        backs.quad(
          a.clone().setY(prev),
          b.clone().setY(prev),
          b,
          a,
          1,
          1,
          0.18,
          0.61,
        );
      else {
        const L = P(l, l === -4 ? 0 : 1.32, 0, y),
          R = P(h, h === 4 ? 0 : -1.32, 0, y);
        backs.quad(
          L.clone().setY(prev),
          R.clone().setY(prev),
          R,
          L,
          1,
          1,
          0.18,
          0.61,
        );
      }
      if (!r) balustrade(a, b, 1.01, panes);
      const run = at(r, 4, y).x / 4;
      for (const [u, s] of [
        [l, 1],
        [h, -1],
      ]) {
        if (!Number.isInteger(u) || (h - l) * run < route(u)) continue;
        const stepAt = (dist: number, t: number, z: number) =>
          P(u, dist * s, t, z);
        // Three starting steps take up the first riser on the uphill edge.
        if (r === rear) {
          for (let i = 0; i < 3; i++) {
            const z = level + ((y - level) * (i + 1)) / 3;
            const A = stepAt(gap(u), (i - 3) * 0.153, z),
              B = stepAt(route(u), (i - 3) * 0.153, z);
            const C = stepAt(route(u), (i - 2) * 0.153, z),
              D = stepAt(gap(u), (i - 2) * 0.153, z);
            stairs.quad(A, B, C, D);
            stairs.quad(
              A.clone().setY(level),
              B.clone().setY(level),
              B,
              A,
              1,
              1,
              0.34,
              0.8,
            );
            for (const [a, b] of [
              [A, D],
              [B, C],
            ])
              stairs.quad(a.clone().setY(level), b.clone().setY(level), b, a);
          }
        }
        const n = divisions(r);
        for (let m = 0; m < n; m++) {
          const f = m / n,
            g = (m + 1) / n,
            z = y + 0.012 + (elevation(r + 1) - y) * f;
          const A = stepAt(gap(u), f, z),
            B = stepAt(route(u), f, z),
            C = stepAt(route(u), g, z),
            D = stepAt(gap(u), g, z);
          stairs.quad(A, B, C, D, 1, 1, 0.97, 0.76);
          const z1 = z + (elevation(r + 1) - y) / n;
          stairs.quad(
            D,
            C,
            C.clone().setY(z1),
            D.clone().setY(z1),
            1,
            1,
            0.42,
            0.8,
          );
          stairs.quad(
            B.clone().setY(y),
            C.clone().setY(y),
            C,
            B,
            1,
            1,
            0.41,
            0.69,
          );
        }
        if (s === 1 && r % 4 === 1 && !gap(u) && Math.abs(u) < 4 && r !== 17) {
          guard(
            stepAt(0.02, 0.07, y),
            stepAt(0.02, 0.78, mix(y, elevation(r + 1), 0.68)),
            0.88,
          );
        }
      }
      const left = l + (Number.isInteger(l) ? route(l) : 0.27) / run,
        right = h - (Number.isInteger(h) ? route(h) : 0.27) / run;
      const count = Math.floor(((right - left) * run) / 0.505);
      for (let i = 0; i < count; i++) {
        const u = mix(left, right, (i + 0.5) / count),
          p = P(u, 0, 0.54, y);
        const yaw = -Math.atan2(b.z - a.z, b.x - a.x);
        if (
          axes.some(
            (k) =>
              gap(k) > 0 && Math.abs(p.x - P(k, 0, 0.54, y).x) < gap(k) + 0.22,
          )
        )
          gateAudit.seatsInCuts++;
        gateAudit.rows[r]++;
        gateAudit.centreSeats++;
        seat(Math.floor((u + 4) * 0.75), p, yaw, heraldry(p.x, r));
      }
      if (r >= 46) {
        // Solid rear returns along the stepped crown, clipped at both sides.
        for (const [m, n] of [
          [l, Math.min(h, -limit(r + 1))],
          [Math.max(l, limit(r + 1)), h],
        ]) {
          if (n <= m) continue;
          const A = P(m, 0, 1, y),
            B = P(n, 0, 1, y);
          backs.quad(
            A.clone().setY(20),
            B.clone().setY(20),
            raise(B, 1.53),
            raise(A, 1.53),
          );
          beam(steel, raise(A, 1.53), raise(B, 1.53), 0.08, false);
        }
        for (const u of [l, h])
          if (Math.abs(u) === edge && r >= 47) {
            const A = P(u, 0, 0, y),
              B = P(u, 0, 1, y);
            backs.quad(
              A.clone().setY(20),
              B.clone().setY(20),
              raise(B, 1.53),
              raise(A, 1.53),
            );
            beam(steel, raise(A, 1.53), raise(B, 1.53), 0.06, false);
          }
      }
    }
  }
  // Absorb two facets of each north corner. The inner chord starts on
  // the retained fan, while the outer generator belongs to the next stand.
  // Every row is re-pitched by chord length, including the cutbacks.
  const lining = new Surface();
  for (const sign of [-1, 1]) {
    const j = sign > 0 ? 8 : 46;
    const index = sign > 0 ? 5 : 0;
    const edge = (r: number) => {
      const run = 0.795 * r + shift(r);
      // Invert the depth profile of the adjoining stand at its raised slab.
      const k =
        run < 23 * 0.795
          ? run / 0.795
          : run < 24 * 0.795 + 1.44
            ? 23 + (run - 23 * 0.795) / 2.235
            : (run - 1.44) / 0.795;
      const i = Math.floor(k + 0.000001);
      return normal[i][j].clone().lerp(normal[i + 1][j], k - i);
    };
    function wing(r: number, u: number, h: number) {
      const a = at(r, sign * 4, h),
        c = edge(r).setY(h);
      const mid = a.clone().lerp(c, 0.5);
      mid.x += sign * (0.31 + 0.045 * r);
      mid.z -= 0.36 + 0.031 * r;
      return u <= 1 ? a.lerp(mid, u) : mid.lerp(c, u - 1);
    }
    const cut = (r: number) =>
      r <= 29 ? 2 : r >= 47 ? 0 : 2 * (1 - Math.pow((r - 29) / 18, 1.26));
    // Seat treads and risers terminate together on a stepped rear parapet.
    for (let r = 0; r < 47; r++) {
      if (r === front || r === front + 1) continue;
      const y = elevation(r),
        prev = r ? elevation(r - 1) : -0.08;
      const end = cut(r);
      for (let f = 0; f < 2; f++) {
        const right = Math.min(f + 1, end);
        if (right <= f) continue;
        const a = wing(r, f, y),
          b = wing(r, right, y),
          c = wing(r + 1, right, y),
          d = wing(r + 1, f, y);
        const length = a.distanceTo(b),
          yaw = -Math.atan2((b.z - a.z) * sign, (b.x - a.x) * sign);
        treads.quad(a, b, c, d, 1, 1, 0.75, 0.19);
        backs.quad(
          a.clone().setY(prev),
          b.clone().setY(prev),
          b,
          a,
          1,
          1,
          0.18,
          0.61,
        );
        if (!r) balustrade(a, b, 1.01, panes);
        const inner = f === 0 ? 0.52 : 0.113,
          outer =
            right === 2
              ? r >= 11
                ? 1.32
                : 0.76
              : right === end
                ? 0.26
                : 0.113;
        const count = Math.floor((length - inner - outer) / 0.505);
        for (let i = 0; i < count; i++) {
          const v = mix(inner / length, 1 - outer / length, (i + 0.5) / count);
          const u = mix(f, right, v);
          const p = wing(r, u, y).lerp(wing(r + 1, u, y), 0.54);
          seat(index, p, yaw, false);
          gateAudit.rows[r]++;
          gateAudit.wingSeats++;
        }
        const path = (side: number, w: number) => {
          const steps = divisions(r);
          const point = (v: number, off: number, h: number) => {
            const A = a.clone().lerp(d, v),
              B = b.clone().lerp(c, v);
            return A.lerp(
              B,
              side + ((side ? -1 : 1) * off) / A.distanceTo(B),
            ).setY(h);
          };
          for (let m = 0; m < steps; m++) {
            const p = m / steps,
              q = (m + 1) / steps;
            const h = mix(y, elevation(r + 1), p) + 0.012,
              H = mix(y, elevation(r + 1), q) + 0.012;
            const L = point(q, 0, h),
              R = point(q, w, h);
            stairs.quad(point(p, 0, h), point(p, w, h), R, L);
            stairs.quad(
              L,
              R,
              withHeight(R, H),
              withHeight(L, H),
              1,
              1,
              0.44,
              0.75,
            );
          }
          if (r === rear)
            for (let i = 0; i < 3; i++) {
              const start = (i - 3) * 0.153,
                finish = (i - 2) * 0.153,
                h = mix(level, y, (i + 1) / 3);
              const a0 = point(start, 0, h),
                b0 = point(start, w, h);
              stairs.quad(a0, b0, point(finish, w, h), point(finish, 0, h));
              stairs.quad(withHeight(a0, level), withHeight(b0, level), b0, a0);
            }
        };
        if (!f && length > 0.55) path(0, 0.52);
        if (right === 2) path(1, outer);
        const next = Math.max(f, cut(r + 1));
        if (next < right) {
          const p = wing(r + 1, next, y);
          backs.quad(
            p.clone().setY(9),
            c.clone().setY(9),
            raise(c, 1.03),
            raise(p, 1.03),
          );
          beam(steel, raise(p, 1.045), raise(c, 1.045), 0.065, false);
        }
        if (right === end && right < 2) {
          backs.quad(
            b.clone().setY(9),
            c.clone().setY(9),
            raise(c, 1.03),
            raise(b, 1.03),
          );
          beam(steel, raise(b, 1.045), raise(c, 1.045), 0.065, false);
        }
      }
    }
    // Return the same flat cross-aisle all the way to the abutment.
    for (let f = 0; f < 2; f++) {
      const a = wing(front, f, level),
        b = wing(front, f + 1, level),
        c = wing(rear, f + 1, level),
        d = wing(rear, f, level);
      paving.quad(a, b, c, d, undefined, undefined, 0.8, 0.67);
      soffit.quad(
        raise(d, -0.31),
        raise(c, -0.31),
        raise(b, -0.31),
        raise(a, -0.31),
      );
      for (const [p, q] of [
        [a, b],
        [d, c],
        [a, d],
        [b, c],
      ])
        cast.quad(raise(p, -0.31), raise(q, -0.31), q, p);
      const dist = a.distanceTo(b);
      const A = a.clone().lerp(b, f ? 0 : 0.56 / dist),
        B = b.clone().lerp(a, f ? 1.36 / dist : 0);
      const off = V((B.z - A.z) * sign, 0, -(B.x - A.x) * sign)
        .normalize()
        .multiplyScalar(0.16);
      const C = B.clone().add(off),
        D = A.clone().add(off);
      solid(
        A,
        B,
        C,
        D,
        raise(A, 0.73),
        raise(B, 0.73),
        raise(C, 0.73),
        raise(D, 0.73),
      );
      rails(raise(A, 0.77), raise(B, 0.77));
      guard(A, B, 1.025);
    }

    // Raking concrete wall, with a folded return onto the rear glazing.
    // The top runs from the low bank to a short bearing below the truss.
    gateAudit.flanks++;
    for (let r = 0; r <= 22; r++)
      gateAudit.joinError = Math.max(
        gateAudit.joinError,
        wing(r, 2, elevation(r)).distanceTo(normal[r][j]),
      );
    const top = (r: number) =>
      r >= 48
        ? 33.55
        : Math.min(
            33.55,
            elevation(11) + 0.16 + (0.795 * (r - 11) + shift(r)) * 0.927,
          );
    const foot = (r: number) => Math.max(1, Math.min(elevation(r) - 4, 10));
    const offset = V(sign * 0.866, 0, 0.5);
    const side = (r: number, x: number, h: number) =>
      edge(r).setY(h).addScaledVector(offset, x);
    const final = 47 + 1.44 / 0.795;
    const stations = [11, 15, 19, 23, 25, 27, 31, 35, 39, 43, 47, final];
    for (let k = 1; k < stations.length; k++) {
      const r = stations[k - 1],
        q = stations[k];
      const a = side(r, -0.34, foot(r)),
        b = side(r, 0.34, foot(r)),
        c = side(q, 0.34, foot(q)),
        d = side(q, -0.34, foot(q));
      const A = withHeight(a, top(r)),
        B = withHeight(b, top(r)),
        C = withHeight(c, top(q)),
        D = withHeight(d, top(q));
      solid(a, b, c, d, A, B, C, D, 0.16, 0.85);
      for (const x of [-0.342, 0.342]) {
        beam(iron, side(r, x, foot(r)), side(r, x, top(r)), 0.017, false);
        beam(steel, side(r, x, top(r)), side(q, x, top(q)), 0.066, false);
      }
    }
    const A = at(57, sign * 4, 10),
      C = edge(final).setY(10);
    const B = A.clone()
      .lerp(C, 0.5)
      .add(V(sign * 1.72, 0, -1.65));
    returnWall(B, C, sign);
    {
      const a = A,
        b = B;
      const n = Math.ceil(a.distanceTo(b) / 1.44);
      for (let i = 0; i < n; i++) {
        const p = a.clone().lerp(b, i / n),
          q = a.clone().lerp(b, (i + 1) / n);
        lining.quad(
          p,
          q,
          withHeight(q, 34),
          withHeight(p, 34),
          1,
          1,
          0.18,
          0.96,
        );
        beam(iron, p, withHeight(p, 34), 0.115, false);
      }
      for (const h of [18, 24, 29.8, 33.65])
        beam(iron, withHeight(a, h), withHeight(b, h), 0.135, false);
    }
    gateAudit.landingSpan = Math.abs(wing(25, 2, level).x) * 2;
  }
  lining.end(std(0x536273, 0.255, 0.24, { envMapIntensity: 1.04 })).name =
    "Gate 4 • outer returns";

  cast.end(stone).name = "Gate 4 • concrete portals and abutments";
  soffit.end(std(0x655f59)).name = "Gate 4 • recesses";
  paving.end(std(0xbab5ab)).name = "Gate 4 • level cross aisle and stairs";
}

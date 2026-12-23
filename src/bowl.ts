import { westStand, westOpening } from "./west";
import { buildGate } from "./gate4";
import { signage, fanProfile, bankRows } from "./fanwall";
import * as T from "three";
import {
  V,
  Vec,
  Surface,
  beam,
  box, loop, pi,
  mix,
  scene,
  canvas,
  panel
} from "./core";
import {
  std, iron,
  stone,
  dark, steel, warm
} from "./materials";
import {
  balustrade,
  barriers,
  gallery,
  landing,
  divisions,
  rise,
  depth,
} from "./terraces";
import { tunnelMouth } from "./technical";
export { step, rise, depth } from "./terraces";
const row = (r: number, y = rise(r), home = false) =>
  fanProfile(
    loop(
      40 + depth(r, home),
      58.5 + depth(r, home),
      7 + depth(r, home),
      y,
      0,
      0,
      6,
      5,
      8,
    ),
    r,
  );
export const chairs: { near: T.InstancedMesh; far: T.InstancedMesh }[] = [];
function chair() {
  // Folded polymer shell in a continuous curved cross-section, with rolled top corners
  let s = new Surface(),
    profile = [
      [0.19, 0.36],
      [0.12, 0.33],
      [-0.11, 0.34],
      [-0.16, 0.4],
      [-0.18, 0.66],
      [-0.215, 0.775],
      [-0.237, 0.786],
      [-0.25, 0.745],
      [-0.211, 0.375],
      [-0.116, 0.315],
      [0.112, 0.295],
      [0.19, 0.326],
      [0.19, 0.36],
    ];
  for (let j = 0; j < 4; j++)
    for (let i = 0; i < profile.length - 1; i++) {
      function p(k: number, l: number) {
        let [z, y] = profile[l],
          t = (k - 2) * 0.5;
        return V(
          t * (l >= 5 && l <= 7 ? 0.186 : 0.224),
          y + (l >= 5 && l <= 7 ? -0.035 : 0.019) * t * t,
          z + 0.055 * t * t,
        );
      }
      s.quad(
        p(j, i),
        p(j + 1, i),
        p(j + 1, i + 1),
        p(j, i + 1),
        1,
        1,
        i < 3 ? 0.43 : i > 6 ? 0.39 : 0.82,
        i > 6 ? 0.67 : 1,
      );
    }
  s.quad(
    V(-0.115, 0.02, -0.09),
    V(0.115, 0.02, -0.09),
    V(0.115, 0.36, -0.09),
    V(-0.115, 0.36, -0.09),
    1,
    1,
    0.23,
    0.5,
  );
  for (let sign of [-1, 1]) {
    let x = sign * 0.131;
    s.quad(
      V(x, 0, -0.165),
      V(x, 0, -0.056),
      V(x, 0.32, 0.073),
      V(x, 0.32, -0.17),
      1,
      1,
      0.09,
      0.26,
    );
  }
  return s.geometry();
}
export function bowl() {
  const treads = new Surface(),
    stairs = new Surface(),
    backs = new Surface(),
    rails = new Surface();
  const shell = chair(),
    simple = new Surface();
  simple.quad(
    V(-0.226, 0.23, 0.14),
    V(0.226, 0.23, 0.14),
    V(0.226, 0.77, -0.19),
    V(-0.226, 0.77, -0.19),
    1,
    1,
    0.57,
    0.99,
  );
  const proxy = simple.geometry(),
    poly = std(0xffffff, 0.48, 0.06, {
      side: T.DoubleSide,
      vertexColors: true,
    });
  const gran = std(0x656567),
    walk = std(0x9b9891);
  const crown = Array.from({ length: 58 }, (_, r) =>
    row(r, rise(r, false, true), true),
  );
  const normal = Array.from({ length: 60 }, (_, r) => row(r)),
    N = normal[0].length;
  const bank = Array.from({ length: 6 }, () => ({
    matrices: [] as T.Matrix4[],
    hues: [] as T.Color[],
  }));
  buildGate(crown, normal, treads, stairs, backs, rails, (j, p, yaw, white) => {
    bank[j].matrices.push(new T.Matrix4().makeRotationY(yaw).setPosition(p));
    bank[j].hues.push(new T.Color(white ? 0xfffef5 : 0x1b1c21));
  });
  for (let j = 0; j < N; j++) {
    if (j === 6 || j === 7 || j >= 46) continue;
    const k = (j + 1) % N,
      home = j < 6,
      west = j >= 35 && j < 43,
      rows = bankRows(j),
      table = normal;
    const { matrices, hues } = bank[j] ?? {
      matrices: [] as T.Matrix4[],
      hues: [] as T.Color[],
    };
    if (!home)
      for (let r = 0; r < rows; r++) {
        let a = table[r][j],
          b = table[r][k],
          d = table[r + 1][j],
          c = table[r + 1][k],
          y = rise(r, west, home),
          yn = rise(r + 1, west, home);
        const length = b.distanceTo(a),
          t = b.clone().sub(a).normalize(),
          angle = -Math.atan2(t.z, t.x);
        let flat = (v: Vec, h = y) => v.clone().setY(h),
          pos = (u: number, v: number, h = y) =>
            flat(a.clone().lerp(b, u).lerp(d.clone().lerp(c, u), v), h);
        const gap = !home && landing(r, west),
          tunnel = west && (j === 38 || j === 39) && r < 8;
        const regular = r >= 24 && r <= 28;
        const portal =
          (regular && j !== 8 && j !== 35 && j !== 43) ||
          (west && westOpening(j, r));
        const cutEnd =
          (regular && j !== 45 && j !== 42 && j !== 34) ||
          (west && westOpening(j + 1, r));
        const corner = (j === 21 || j === 32) && r < 7;
        if (corner) {
          for (const v of [0, 1]) {
            const A = pos(v, 0, -0.04),
              B = pos(v, 1, -0.04);
            backs.quad(A, B, flat(B, yn + 0.85), flat(A, y + 0.85));
            beam(steel, flat(A, y + 0.85), flat(B, yn + 0.85), 0.045);
          }
          if (r === 6)
            backs.quad(
              pos(0, 1, 0),
              pos(1, 1, 0),
              pos(1, 1, yn),
              pos(0, 1, yn),
            );
          continue;
        }
        const outsideAisle = (j === 8 || j === 45) && r >= 11;
        const cut =
          (portal ? 2.54 : outsideAisle && j === 8 ? 1.45 : 0.74) / length;
        const start = portal
          ? 1.46 / length
          : tunnel && j === 39
            ? 2.6 / length
            : 0;
        const end = cutEnd
          ? 1 - 1.46 / length
          : tunnel && j === 38
            ? 1 - 2.6 / length
            : 1;
        if (start >= end) continue;
        if (gap) {
          gallery(pos(0, 0, yn), pos(1, 0, yn), west, rails);
          const lip = V(-t.z, 0, t.x).multiplyScalar(0.71);
          treads.quad(
            pos(0, 0, yn).add(lip),
            pos(1, 0, yn).add(lip),
            pos(1, 1, yn),
            pos(0, 1, yn),
          );
          continue;
        }
        let f0 = pos(start, 0),
          f1 = pos(end, 0),
          f2 = pos(end, 1),
          f3 = pos(start, 1);
        treads.quad(f0, f1, f2, f3, 1, 1, 0.78, gap ? 0.67 : 0.18);
        backs.quad(f3, f2, flat(f2, yn), flat(f3, yn), 1, 1, 0.16, 0.59);
        if (r === 0) backs.quad(flat(f0, -0.08), flat(f1, -0.08), f1, f0);
        if (west && (j === 35 || j === 42)) {
          const u = j === 35 ? 0 : 1;
          backs.quad(
            pos(u, 0, 0),
            pos(u, 1, 0),
            pos(u, 1, yn + 0.99),
            pos(u, 0, y + 0.99),
          );
          beam(steel, pos(u, 0, y + 1), pos(u, 1, yn + 1), 0.044);
        }
        {
          for (let side of [0, 1]) {
            if (tunnel && (j === 39 ? side === 0 : side === 1)) continue;
            const split = side ? cutEnd : portal,
              startEdge = split ? 1.53 : 0,
              finishEdge = split
                ? 2.48
                : outsideAisle && (j === 8 ? side === 0 : side === 1)
                  ? 1.41
                  : 0.71;
            const u = side ? 1 - finishEdge / length : startEdge / length,
              v = side ? 1 - startEdge / length : finishEdge / length;
            if (u < start || v > end) continue;
            const h = (yn - y) / divisions(r);
            for (let n = 0; n < divisions(r); n++) {
              const t0 = n / divisions(r),
                t1 = (n + 1) / divisions(r),
                h0 = y + n * h + 0.018;
              stairs.quad(
                pos(u, t0, h0),
                pos(v, t0, h0),
                pos(v, t1, h0),
                pos(u, t1, h0),
              );
              stairs.quad(
                pos(u, t1, h0),
                pos(v, t1, h0),
                pos(v, t1, h0 + h),
                pos(u, t1, h0 + h),
                1,
                1,
                0.48,
                0.89,
              );
            }
            if (r % 4 === 1 && !portal && !gap) {
              let p = pos(side ? 0.983 : 0.017, 0.25, y + 0.02),
                q = pos(side ? 0.983 : 0.017, 0.78, y + (yn - y) * 0.65);
              if (side === 0) {
                beam(iron, p, p.clone().add(V(0, 0.91)), 0.04);
                beam(iron, q, q.clone().add(V(0, 0.91)), 0.04);
                beam(
                  steel,
                  p.clone().add(V(0, 0.91)),
                  q.clone().add(V(0, 0.91)),
                  0.042,
                );
              }
            }
          }
        }
        if (r === 0) {
          balustrade(pos(start, 0.04), pos(end, 0.04), 1.01, rails);
        }
        if (r === 24 && !home && portal) {
          let P = pos(0, 4.35, y + 1.23);
          const block = (
            m: T.Material,
            p: Vec,
            w: number,
            h: number,
            l: number,
          ) => box(m, p.x, p.y, p.z, w, h, l, angle);
          block(dark, P, 2.96, 2.52, 0.38);
          block(warm, flat(P, y + 2.35), 2.8, 0.12, 0.62);
          for (let e of [-1, 1])
            block(
              stone,
              pos(0, 2.4, y + 1.18).addScaledVector(t, e * 1.48),
              0.18,
              2.52,
              2.96,
            );
          block(gran, pos(0, 2.68, y + 2.5), 3.14, 0.17, 2.93);
          for (let e of [-1, 1]) {
            let pp = pos(0, 0.15, y).addScaledVector(t, e * 1.42),
              qq = pos(0, 4.2, y).addScaledVector(t, e * 1.42);
            beam(iron, pp, flat(pp, y + 0.94), 0.055);
            beam(steel, flat(pp, y + 0.94), flat(qq, y + 3.12), 0.045);
          }
          for (let h of [2.67, 3.04, 3.47])
            beam(
              steel,
              pos(0, 4.16, y + h).addScaledVector(t, -1.49),
              pos(0, 4.16, y + h).addScaledVector(t, 1.49),
              0.053,
            );
          for (let i = -1; i <= 1; i++)
            beam(
              iron,
              pos(0, 4.16, y + 2.55).addScaledVector(t, i * 1.47),
              pos(0, 4.16, y + 3.48).addScaledVector(t, i * 1.47),
              0.052,
            );
        }
        let left = Math.max(cut, start),
          right = Math.min(
            1 -
              (cutEnd ? 2.54 : outsideAisle && j === 45 ? 1.45 : 0.74) / length,
            end,
          ),
          count = Math.floor(((right - left) * length) / 0.526);
        for (let i = 0; i < count; i++) {
          let u = mix(left, right, (i + 0.5) / count),
            p = pos(u, 0.54);
          const white = signage(j, r, u);
          let col = new T.Color(white ? 0xfffef5 : 0x1b1c21);
          matrices.push(new T.Matrix4().makeRotationY(angle).setPosition(p));
          hues.push(col);
        }
      }
    if (!home) {
      const a = table[rows][j].clone().setY(rise(rows, west)),
        b = table[rows][k].clone().setY(a.y);
      backs.quad(a, b, b.clone().add(V(0, 1.3)), a.clone().add(V(0, 1.3)));
    }
    const make = (g: T.BufferGeometry) => {
      let o = new T.InstancedMesh(g, poly, matrices.length);
      matrices.forEach((v, i) => {
        o.setMatrixAt(i, v);
        o.setColorAt(i, hues[i]);
      });
      o.receiveShadow = true;
      o.computeBoundingSphere();
      scene.add(o);
      return o;
    };
    chairs.push({ near: make(shell), far: make(proxy) });
  }
  treads.end(gran, false);
  backs.end(gran, false);
  stairs.end(walk, false);
  barriers(rails);
  const back = new Surface();
  for (let j = 0; j < 6; j++) {
    const A = crown[57][j],
      B = crown[57][j + 1];
    back.quad(
      A.clone().setY(23),
      B.clone().setY(23),
      B.clone().setY(34),
      A.clone().setY(34),
    );
    for (let m = 0; m < 10; m++) {
      const support = A.clone().lerp(B, m / 10);
      beam(
        iron,
        support.clone().setY(23),
        support.clone().setY(34),
        m ? 0.085 : 0.16,
        false,
      );
    }
    for (const h of [24, 29.8, 33.65])
      beam(iron, A.clone().setY(h), B.clone().setY(h), 0.135, false);
  }
  westStand();
  for (let j = 8; j < 46; j++) {
    if (j >= 35 && j <= 42) continue;
    let a = normal[bankRows(j)][j],
      b = normal[bankRows(j)][(j + 1) % N];
    back.quad(
      a.clone().setY(a.y + 1.3),
      b.clone().setY(b.y + 1.3),
      b.clone().setY(32),
      a.clone().setY(32),
    );
  }
  back.end(std(0x536273, 0.255, 0.24, { envMapIntensity: 1.04 }));
  for (let h of [26, 29.9, 31.8])
    for (let j = 8; j < 46; j++) {
      if (j >= 35 && j <= 42) continue;
      const a = normal[bankRows(j)];
      if (h > a[j].y)
        beam(
          iron,
          a[j].clone().setY(h),
          a[(j + 1) % N].clone().setY(h),
          0.145,
          false,
        );
    }
  const ring = row(47, 26.1);
  for (let i = 10; i < 45; i++)
    if (i <= 35 || i >= 43)
      beam(steel, ring[i], ring[i].clone().setY(34), 0.41);
  tunnelMouth();
  for (let s of [-1, 1]) {
    const z = s * 61.7;
    if (s < 0) continue;
    box(iron, 0, 31.22, z, 15.9, 8.48, 0.67);
    for (let x of [-6, -3, 3, 6]) beam(steel, V(x, 35, z), V(x, 39.6, z), 0.2);
    const screen = canvas(1024, 512, (c) => {
      c.fillStyle = "#0b1017";
      c.fillRect(0, 0, 1024, 512);
      for (let i = 0; i < 1024; i += 5) {
        c.fillStyle = "#ffffff0a";
        c.fillRect(i, 0, 1.6, 512);
      }
      c.textAlign = "center";
      c.fillStyle = "#d5ad76";
      c.font = "bold 34px Arial";
      c.fillText("Θ Ε Σ Σ Α Λ Ο Ν Ι Κ Η", 512, 109);
      c.fillStyle = "white";
      c.font = "900 198px Arial";
      c.fillText("ΠΑΟΚ", 512, 314);
      c.fillStyle = "#d5ad76";
      c.font = "bold 36px Arial";
      c.fillText("1 9 2 6", 512, 421);
    });
    panel(
      new T.MeshBasicMaterial({ map: screen }),
      V(0, 31.22, z - s * 0.38),
      15.32,
      7.96,
      s > 0 ? pi : 0,
    );
  }
}

import * as T from "three";
import { relief, perched } from "./castings";
import { mesh, box, beam, V } from "./core";
import { std, bronze, iron } from "./materials";

// Paired skins with quads closing every boundary, including undercut apertures.
// The third sample is a scalar describing recess staining, not a texture lookup.
export function eagle(
  x: number,
  y: number,
  z: number,
  span: number,
  roof = false,
) {
  const { width: w, height: h, data: src } = roof ? perched : relief,
    pos: number[] = [],
    colors: number[] = [],
    idx: number[] = [];
  const ids = new Int32Array(w * h).fill(-1);
  for (let i = 0; i < w * h; i++) {
    let radius = src[3 * i] / 127;
    if (!radius) continue;
    const axis = src[3 * i + 1] / 180 - 0.6,
      tone = src[3 * i + 2] / 255;
    const X = span * ((i % w) / (w - 1) - 0.5),
      Y = span * (0.5 - Math.floor(i / w) / (h - 1)) * (roof ? 0.68 : 0.606);
    ids[i] = pos.length / 3;
    for (const side of [1, -1]) {
      const D = (axis + radius * side) * (roof ? 1.54 : 0.93);
      if (roof) pos.push(X, Y, D);
      else pos.push(-D - 0.144 * Y, Y, X);
      const t = 0.07 + 1.31 * tone ** 1.5;
      colors.push(t, t * (0.78 + tone * 0.32), t * (0.74 + 0.4 * tone));
    }
  }
  const filled = (i: number) =>
    i % w !== w - 1 &&
    ids[i] >= 0 &&
    ids[i + 1] >= 0 &&
    ids[i + w] >= 0 &&
    ids[i + w + 1] >= 0;
  for (let i = 0; i < w * (h - 1); i++) {
    if (!filled(i)) continue;
    const a = ids[i],
      b = ids[i + 1],
      c = ids[i + w + 1],
      d = ids[i + w];
    idx.push(a, d, b, b, d, c, a + 1, b + 1, d + 1, b + 1, c + 1, d + 1);
    function edge(p: number, r: number) {
      idx.push(p, r, r + 1, p, r + 1, p + 1);
    }
    if (!filled(i - w)) edge(a, b);
    if (!filled(i + 1)) edge(b, c);
    if (!filled(i + w)) edge(c, d);
    if (!filled(i - 1)) edge(d, a);
  }
  const g = new T.BufferGeometry();
  g.setAttribute("position", new T.Float32BufferAttribute(pos, 3));
  g.setAttribute("color", new T.Float32BufferAttribute(colors, 3));
  g.setIndex(idx);
  g.computeVertexNormals();
  const bird = mesh(
    g,
    std(0xffc67d, 0.375, 0.68, { vertexColors: true, envMapIntensity: 1.55 }),
  );
  bird.position.set(x, y, z);
  if (roof) {
    g.computeBoundingBox();
    bird.position.y = 40.695 - g.boundingBox!.min.y;
    for (const [h, r, d] of [
      [40.225, 2.38, 0.45],
      [40.49, 2.21, 0.1],
      [40.62, 1.91, 0.18],
    ]) {
      const mount = mesh(
        new T.CylinderGeometry(r, r + 0.04, d, 64),
        h === 40.225 ? iron : bronze,
      );
      // Only the skirt meets the membrane. There is no underside cap at roof level.
      if (h === 40.225) {
        const groups = mount.geometry.groups;
        mount.geometry.setIndex(
          Array.from(
            mount.geometry.index!.array.slice(
              0,
              groups[0].count + groups[1].count,
            ),
          ),
        );
        mount.geometry.clearGroups();
      }
      mount.scale.z = 0.59;
      mount.position.set(x, h, z);
    }
  } else {
    for (const [offset, height] of [
      [0, 2],
      [0, -2],
      [-5, 1],
      [5, 1],
      [-8, -1],
      [8, -1],
    ]) {
      const p = V(x - height * 0.144, y + height, z + offset);
      const backing = p.clone().add(V(4.44));
      beam(iron, p, backing, 0.139);
      box(iron, backing.x, backing.y, backing.z, 0.12, 0.43, 0.48);
    }
  }
  return bird;
}

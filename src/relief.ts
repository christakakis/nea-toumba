import * as T from "three";
import { V, Vec, box, scene, canvas, panel } from "./core";
import { concrete, std, stone } from "./materials";
import { dies } from "./dies";

// Run-length solid strips give the graphic a true silhouette and reveal.
// All strips in a die share one draw call.
function relief(
  id: number,
  p: Vec,
  yaw: number,
  h: number,
  depth: number,
  colour: number,
) {
  const { w, height, bits } = { ...dies[id], height: dies[id].h },
    bytes = atob(bits);
  const step = h / height,
    m = std(colour, 0.68, 0.12);
  const rows: number[][] = [];
  for (let j = 0; j < height; j++) {
    let start = -1;
    for (let x = 0; x <= w; x++) {
      const i = j * w + x,
        on = x < w && bytes.charCodeAt(i >> 3) & (1 << i % 8);
      if (on && start < 0) start = x;
      if (!on && start >= 0) {
        rows.push([start, x, j]);
        start = -1;
      }
    }
  }
  const piece = new T.InstancedMesh(new T.BoxGeometry(), m, rows.length);
  const matrix = new T.Matrix4();
  rows.forEach(([a, b, j], i) =>
    piece.setMatrixAt(
      i,
      matrix
        .makeScale((b - a) * step, step, depth)
        .setPosition(
          ((a + b - w) / 2) * step,
          (height / 2 - j - 0.5) * step,
          depth / 2,
        ),
    ),
  );
  piece.receiveShadow = true;
  piece.castShadow = true;
  piece.rotation.y = yaw;
  piece.position.copy(p);
  return piece;
}

export function returnWall(b: Vec, c: Vec, sign: number) {
  const line = c.clone().sub(b).multiplyScalar(sign),
    yaw = -Math.atan2(line.z, line.x);
  const normal = V(Math.sin(yaw), 0, Math.cos(yaw)),
    mid = b.clone().lerp(c, 0.5);
  const t = 0.52;
  const wall = mid.clone().addScaledVector(normal, -t / 2);
  box(stone, wall.x, 21.8, wall.z, line.length() + 0.04, 23.6, t, yaw);
  const crest = relief(
    sign < 0 ? 0 : 1,
    mid.clone().setY(29.48).addScaledVector(normal, 0.002),
    yaw,
    sign < 0 ? 5.85 : 5.1,
    0.055,
    0x484645,
  );
  crest.name = sign < 0 ? "ΠΑΟΚ • FC" : "ΠΑΟΚ • 1926";
  scene.add(crest);
}

export function memorial() {
  // West face of the solid south stair landing. Local horizontal runs toward +Z.
  const yaw = -Math.PI / 2,
    z = 55;
  for (const s of [-1, 1]) {
    box(concrete, -103.71, 2.54, z + s * 3.48, 0.46, 5.08, 0.36);
    box(concrete, -103.6, 2.54, z + s * 3.24, 0.23, 5.08, 0.12);
  }
  box(concrete, -103.72, 4.96, z, 0.54, 0.25, 7.5);
  box(concrete, -103.58, 0.095, z, 0.2, 0.17, 6.65);
  const inset = std(0xe4cdb5, 0.84, 0, { map: concrete.map });
  box(inset, -103.535, 2.5, z, 0.09, 4.72, 6.47);
  scene.add(relief(2, V(-103.584, 3.35, z), yaw, 1.52, 0.038, 0x92755b));
  const letters = canvas(2048, 680, (c) => {
    c.fillStyle = "white";
    c.textAlign = "center";
    for (const [line, y, size] of [
      ["ΣΤΗ ΜΝΗΜΗ ΟΣΩΝ ΕΦΥΓΑΝ", 165, 108],
      ["ΓΙΑ ΠΑΝΤΑ ΣΤΗΝ ΚΑΡΔΙΑ ΜΑΣ", 352, 108],
      ["Η ΟΙΚΟΓΕΝΕΙΑ ΤΟΥ ΠΑΟΚ", 573, 82],
    ] as const) {
      c.font = size + "px Georgia, serif";
      c.letterSpacing = "8px";
      c.fillText(line, 1024, y, 1980);
    }
  });
  for (const [x, y, tint] of [
    [-103.59, 1.687, 0xffebce],
    [-103.594, 1.7, 0x604537],
  ]) {
    panel(
      std(tint, 0.79, 0.06, { map: letters, alphaTest: 0.37 }),
      V(x, y, z),
      4.63,
      1.537,
      yaw,
    );
  }
}

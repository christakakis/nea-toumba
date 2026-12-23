// Exercise the real shell builders in Node. Only 2D texture painting is stubbed.
import { build } from "esbuild";
import assert from "node:assert/strict";
const result = await build({
  stdin: {
    resolveDir: process.cwd(),
    contents: `
 export {designs,mount} from './src/designs'
 export {V,scene,camera,flush,lod} from './src/core'
 export {promenade,deck} from './src/exterior'
 export {roof} from './src/roof'
 export {Director,frame} from './src/director'
 export {surface,stops} from './src/navigation'
 export {Box3,Vector3,Raycaster,Triangle} from 'three'
`,
  },
  write: false,
  bundle: true,
  platform: "node",
  format: "cjs",
});
const noop = () => {},
  gradient = { addColorStop: noop };
globalThis.document = {
  createElement: () => ({
    getContext: () =>
      new Proxy(
        {
          createImageData: (w, h) => ({
            data: new Uint8ClampedArray(w * h * 4),
          }),
          createLinearGradient: () => gradient,
          createRadialGradient: () => gradient,
          measureText: () => ({ width: 1 }),
        },
        { get: (target, k) => target[k] ?? noop },
      ),
  }),
};
const lib = { exports: {} };
Function("module", "exports", result.outputFiles[0].text)(lib, lib.exports);
const {
  designs,
  mount,
  scene,
  camera,
  flush,
  lod,
  promenade,
  deck,
  roof,
  Director,
  frame,
  surface,
  stops,
  Box3,
  V,
  Raycaster,
  Triangle,
} = lib.exports;
promenade();
roof();
flush();
const shared = scene.children.slice();
const d = new Director(
  frame(new Box3(V(-80.86, 0, -100.7), V(80.86, 39.6, 100.7))),
);
const stats = {};
let previous;
for (const key of [...Object.keys(designs), ...Object.keys(designs)]) {
  const { access, tour } = designs[key];
  mount(key);
  mount(key);
  scene.updateMatrixWorld(true);
  const group = scene.getObjectByName(key);
  assert.equal(scene.children.length, shared.length + 1);
  assert.equal(previous?.parent ?? null, null);
  assert(shared.every((o) => o.parent === scene));
  assert.equal(access.arrivals.length, 9);
  for (let i = 0; i < 9; i++) {
    const [, pos] = access.arrivals[i];
    if (i < 7) assert.notEqual(surface(pos, i), null, "arrival " + i);
    if (i > 0 && i !== 7) assert.equal(access.arrivals[i], stops[i]);
  }
  const counts = [group.children.length, lod.length];
  if (stats[key]) assert.deepEqual(counts, stats[key]);
  stats[key] = counts;
  previous = group;
  const sep = key === "september2026";
  // September opens the covered strip between the feet and the lobby wall.
  assert.equal([...Array(30).keys()].some((z) => !access.blocks(85.4, z)), sep);
  // The promenade itself is clear all the way round.
  for (const p of deck(5.1))
    assert(!access.blocks(p.x * 0.98, (p.z + 4) * 0.98 - 4), "promenade blocked");
  assert(access.blocks(80, 1));
  const skins = group.children.filter((o) => o.material.userData.membrane);
  assert.equal(skins.length, sep ? 4 : 0);
  if (sep) {
    const [kites, folds, gores, screens] = skins;
    // One cloth all the way round: every fold and kite shares one material.
    assert.equal(kites.material, folds.material);
    for (const o of skins) {
      const { position, normal } = o.geometry.attributes,
        index = o.geometry.index;
      for (let i = 0; i < index.count; i += 3) {
        const [a, b, c] = [0, 1, 2].map((j) =>
          V().fromBufferAttribute(position, index.getX(i + j)),
        );
        assert(new Triangle(a, b, c).getArea() > 0.0001);
        // Outward winding, which the shadow offset depends on. The deep crease
        // of a kite may turn edge-on; the closing strips at 39.99 face the pitch.
        const n = V().fromBufferAttribute(normal, index.getX(i));
        if (Math.min(a.y, b.y, c.y) !== Math.fround(39.99))
          assert(n.dot(V(a.x, 60, a.z + 4).normalize()) > -0.05, "inward face");
        // Every roof fold runs straight from the clear strip to a peak, a nose
        // or a knee: no corner in between, so no bend, shoulder or crease.
        if (o === folds || o === gores)
          for (const p of [a, b, c])
            assert(
              [39.99, 40.5, 42.9, 37.4, 34.6].includes(+p.y.toFixed(2)),
              "bend in a roof fold at " + p.y,
            );
      }
    }
    // 84 kites of 12 x 11 points; every second one stands on the deck.
    const k = kites.geometry.attributes.position,
      size = 12 * 11;
    assert.equal(k.count, 84 * size);
    let feet = 0;
    for (let i = size - 1; i < k.count; i += size)
      if (k.getY(i) < 6.1) {
        feet++;
        assert(access.blocks(k.getX(i), k.getZ(i)));
      } else assert(k.getY(i) > 11, "hanging tip too low");
    assert.equal(feet, 42);
    // Every peak and nose, and every foot and tip, stands on the line square to the
    // middle of the chord between its knees. All bays are equally wide.
    const spots = [...Array(84).keys()].map((m) =>
      [0, 44, 54, size - 1].map((j) => V().fromBufferAttribute(k, m * size + j)),
    );
    const widths = [[], []];
    spots.forEach(([top, left, right, bottom], m) => {
      const chord = right.clone().sub(left),
        middle = left.clone().lerp(right, 0.5);
      widths[m % 2].push(chord.length());
      chord.normalize();
      for (const p of [top, bottom])
        assert(Math.abs(p.clone().sub(middle).dot(chord)) < 0.005, "off centre");
      assert(right.distanceTo(spots[(m + 1) % 84][1]) < 0.001, "gap between bays");
    });
    for (const w of widths)
      assert(Math.max(...w) - Math.min(...w) < 0.02, "uneven bays");
    // The hidden orange lines follow both upper edges of every tall kite alike.
    const { line } = kites.geometry.attributes;
    for (let m = 1; m < 84; m += 2)
      for (let j = 0; j < size; j++) {
        const [near, power] = [line.getX(m * size + j), line.getY(m * size + j)];
        if (j < 55 && (j % 11 === 0 || j % 11 === 10))
          assert(near < 0.001 && power === 1, "orange line off its edge");
        assert(Math.abs(near - line.getX(size + j)) < 0.05, "uneven orange line");
      }
    // Seen from above, the ridges turn steadily all the way round.
    const r = folds.geometry.attributes.position;
    const heading = [...Array(42).keys()].map((m) => {
      const [a, b] = [0, 1].map((j) => V().fromBufferAttribute(r, m * 9 + j));
      return Math.atan2(b.z - a.z, b.x - a.x);
    });
    heading.forEach((h, m) => {
      const step = (heading[(m + 1) % 42] - h + 4 * Math.PI) % (2 * Math.PI);
      assert(step > 0.12 && step < 0.18, "uneven ridges: " + step);
    });
    // The screen hem stays well clear of the 5.1 m deck on every side.
    const s = screens.geometry.attributes.position;
    for (let i = 0; i < s.count; i++) assert(s.getY(i) > 10.5);
    // Symmetric about x: no side or corner is treated differently. The white and
    // black roof cloth turn the same way round the ring, so mirror them together.
    for (const group of [[kites], [folds, gores], [screens]]) {
      const p = group.map((o) => o.geometry.attributes.position),
        key = (x, y, z) => [x, y, z].map((v) => Math.round(v * 20) || 0).join();
      const near = new Set();
      for (const a of p)
        for (let i = 0; i < a.count; i++)
          for (const dx of [-0.05, 0, 0.05])
            for (const dy of [-0.05, 0, 0.05])
              for (const dz of [-0.05, 0, 0.05])
                near.add(key(-a.getX(i) + dx, a.getY(i) + dy, a.getZ(i) + dz));
      for (const a of p)
        for (let i = 0; i < a.count; i++)
          assert(near.has(key(a.getX(i), a.getY(i), a.getZ(i))), "asymmetric envelope");
    }
    // Three flat triangles round each of the 42 noses. From outside, white, white,
    // black from left to right, each folded 25 degrees or more from the next.
    const noses = new Map();
    for (const o of [gores, folds]) {
      const p = o.geometry.attributes.position,
        index = o.geometry.index;
      for (let i = 0; i < index.count; i += 3) {
        const t = [0, 1, 2].map((j) => V().fromBufferAttribute(p, index.getX(i + j)));
        const tip = t.find((v) => Math.abs(v.y - 37.4) < 0.001);
        if (!tip) continue;
        const name = tip.toArray().map((v) => v.toFixed(2)).join();
        noses.set(name, [
          ...(noses.get(name) ?? []),
          {
            tip,
            white: o === gores,
            low: Math.min(...t.map((v) => v.y)),
            centre: t[0].clone().add(t[1]).add(t[2]).divideScalar(3),
            normal: new Triangle(...t).getNormal(V()),
          },
        ]);
      }
    }
    assert.equal(noses.size, 42);
    for (const faces of noses.values()) {
      const middle = faces.find((f) => f.low > 36);
      const right = middle.centre.clone().sub(middle.tip).cross(V(0, 1, 0));
      const across = (f) => f.centre.clone().sub(f.tip).dot(right);
      faces.sort((a, b) => across(a) - across(b));
      assert.equal(faces[1], middle);
      assert.deepEqual(faces.map((f) => f.white), [true, true, false]);
      for (const f of [faces[0], faces[2]])
        assert(f.normal.angleTo(middle.normal) > 0.436, "flat fold");
    }
    // The cloth covers the whole roof and clears the covering below it.
    const covering = group.children.find(
      (o) => o.material.color.getHexString() === "f5f2ee",
    );
    const ray = new Raycaster();
    let gap = Infinity;
    for (let x = -86; x < 87; x += 1.7)
      for (let z = -112; z < 105; z += 1.7) {
        ray.set(V(x, 60, z), V(0, -1, 0));
        const [under] = ray.intersectObject(covering, false);
        if (!under) continue;
        const [over] = ray.intersectObjects([folds, gores], false);
        assert(over, "uncovered roof at " + [x, z]);
        gap = Math.min(gap, over.point.y - under.point.y);
      }
    assert(gap > 0.2, "cloth meets the covering: " + gap);
  }
  assert.deepEqual(
    tour.map((s) => [s.id, s.light, s.caption, s.seconds]),
    designs.december2026.tour.map((s) => [s.id, s.light, s.caption, s.seconds]),
  );
  d.use(tour);
  for (let i = 0; i < 10; i++) {
    d.play(i);
    const prev = camera.position.clone();
    const ray = new Raycaster();
    for (let j = 1; j <= 120; j++) {
      d.time = (j * d.shot.seconds) / 120;
      d.pose();
      const p = camera.position;
      assert(Number.isFinite(p.x + p.y + p.z + camera.fov));
      if (sep && Math.abs(p.x) < 100 && Math.abs(p.z) < 125 && p.y < 50) {
        const delta = p.clone().sub(prev);
        ray.far = delta.length() + 0.04;
        ray.set(prev, delta.normalize());
        assert(
          !ray.intersectObjects(skins, false).length,
          "camera crosses shell in " + d.shot.id,
        );
      }
      prev.copy(p);
    }
  }
}
console.log(
  "Presentation rebuilds, membrane, walk boundaries, arrivals and camera splines OK",
  stats,
);

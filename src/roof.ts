
import * as T from "three";
import { V, loop, band, beam, box, canvas, instance } from "./core";
import { iron, steel, silver, chalk, led, std, noise } from "./materials";
import { facade } from "./exterior";
const glow = canvas(128, 128, (c) => {
  let g = c.createRadialGradient(64, 64, 0, 64, 64, 64);
  g.addColorStop(0, "#fff");
  g.addColorStop(0.09, "#ffdea6aa");
  g.addColorStop(0.38, "#f8cb832b");
  g.addColorStop(1, "#ffcb8800");
  c.fillStyle = g;
  c.fillRect(0, 0, 128, 128);
});
export const haloMat = new T.MeshBasicMaterial({
  map: glow,
  transparent: true,
  blending: T.AdditiveBlending,
  depthWrite: false,
  opacity: 0.97,
});
// Camera-facing quads, so every glow in a batch shares one draw call.
haloMat.onBeforeCompile = (s) => {
  s.vertexShader = s.vertexShader.replace(
    "#include <project_vertex>",
    `vec4 mvPosition=modelViewMatrix*vec4(instanceMatrix[3].xyz,1.);
 mvPosition.xy+=position.xy*vec2(length(instanceMatrix[0].xyz),length(instanceMatrix[1].xyz));
 gl_Position=projectionMatrix*mvPosition;`,
  );
};
// The same glow lying on the ground, for lamps that light the paving round them.
export const poolMat = new T.MeshBasicMaterial({
  map: glow,
  transparent: true,
  blending: T.AdditiveBlending,
  depthWrite: false,
  opacity: 0.85,
});
// Softer and amber, for the light September's wall lamps throw.
export const amberMat = poolMat.clone();
amberMat.color.setRGB(1.8, 0.34, 0.03);
amberMat.map = canvas(128, 128, (c) => {
  const g = c.createRadialGradient(64, 64, 0, 64, 64, 64);
  for (let k = 0; k <= 8; k++)
    g.addColorStop(k / 8, `rgba(255,255,255,${((1 - k / 8) ** 3).toFixed(3)})`);
  c.fillStyle = g;
  c.fillRect(0, 0, 128, 128);
});
const quad = new T.PlaneGeometry();
export function halo(p: T.Vector3, w: number, h = w) {
  instance(quad, haloMat, p, V(w, h, 1), 0, 0xffffff, false);
}
const inner = loop(39, 58, 11, 40, 0, 0, 11, 8, 15),
  lip = loop(48, 67, 17, 40, 0, 0, 11, 8, 15),
  under = loop(39, 58, 11, 38.46, 0, 0, 11, 8, 15),
  rim = facade(40, -0.42);
// Lower end of the truss at station i.
const foot = (i: number) => inner[i].clone().lerp(rim[i], 0.87).setY(33.8);
let skin: T.Material;
// The opaque covering and the upper half of the trusses, from the clear strip
// out to an outer edge at height y. Each presentation sets its own: level in
// December, falling under the folded cloth in September.
export function covering(y: number) {
  const outer = rim.map((p) => p.clone().setY(y));
  band(lip, outer, skin);
  band(facade(39.6, -0.42).map((p) => p.setY(y - 0.4)), outer, chalk);
  const seams = std(0xb9b6b0);
  for (let i = 0; i < rim.length; i++) {
    const j = (i + 1) % rim.length,
      a = inner[i],
      b = outer[i],
      c = under[i],
      end = foot(i);
    beam(steel, a, b, 0.22);
    for (let n = 0; n < 8; n++) {
      const l = n / 8,
        r = (n + 1) / 8,
        base = c.clone().lerp(end, l),
        next = c.clone().lerp(end, r),
        top = a.clone().lerp(b, l * 0.87),
        peak = a.clone().lerp(b, r * 0.87);
      beam(steel, base, top, 0.158);
      beam(steel, n % 2 ? base : top, n % 2 ? peak : next, 0.177);
    }
    beam(steel, end, b, 0.39);
    for (let n = 0; n < 3; n++)
      beam(
        seams,
        lip[i].clone().lerp(lip[j], n / 3),
        b.clone().lerp(outer[j], n / 3),
        0.041,
        false,
        0xffffff,
        false,
      );
    for (let n = 1; n < 6; n++)
      beam(
        seams,
        lip[i].clone().lerp(b, n / 6),
        lip[j].clone().lerp(outer[j], n / 6),
        0.044,
        false,
        0xffffff,
        false,
      );
  }
}
export function roof() {
  const map = noise(512, 5, 244);
  map.repeat.set(0.1, 0.1);
  skin = std(0xf5f2ee, 0.58, 0.13, { map });
  const clear = std(0xadc4d2, 0.27, 0.12, {
    transparent: true,
    opacity: 0.58,
    depthWrite: false,
  });
  band(inner, lip, clear, 1, 1, false);
  // Same plane: the band made last is drawn last and shows.
  band(inner, loop(39, 58, 11, 39.66, 0, 0, 11, 8, 15), chalk);
  band(inner, under, steel);
  for (let i = 0; i < rim.length; i++) {
    const j = (i + 1) % rim.length,
      a = inner[i],
      d = inner[j],
      c = under[i],
      end = foot(i),
      tip = foot(j);
    beam(steel, c, end, 0.32);
    beam(steel, c, under[j], 0.24);
    beam(chalk, a, d, 0.23);
    beam(steel, c, d, 0.13);
    beam(steel, a, under[j], 0.13);
    for (let l = 0; l < 1; l += 0.25)
      beam(steel, c.clone().lerp(end, l), under[j].clone().lerp(tip, l), 0.168);

    // Two short bearing plates below the north perimeter truss. Resolve
    // the seat of each plate on the actual chord, independent of roof scale.
    if (end.z < -85 && tip.z < -85) {
      for (const sign of [-1, 1]) {
        const x = sign * 61.165;
        if ((end.x - x) * (tip.x - x) < 0) {
          const q = end.clone().lerp(tip, (x - end.x) / (tip.x - end.x));
          box(
            iron,
            q.x,
            33.6,
            (q.z - 90.393) / 2,
            0.39,
            0.26,
            Math.abs(-90.393 - q.z),
          );
          box(steel, q.x, 33.69, q.z, 0.72, 0.14, 0.95);
        }
      }
    }
    beam(steel, end, tip, 0.32);
    for (let n = 0; n < 3; n++) {
      let t = n / 3;
      beam(
        silver,
        a.clone().lerp(d, t),
        lip[i].clone().lerp(lip[j], t),
        0.091,
        false,
      );
      beam(chalk, a.clone().lerp(lip[i], t), d.clone().lerp(lip[j], t), 0.106);
    }
    if (i % 2 === 0) {
      let center = c.clone().lerp(under[j], 0.5),
        delta = d.clone().sub(a).normalize(),
        angle = -Math.atan2(delta.z, delta.x);
      center.y = 38.22;
      box(iron, center.x, 38.22, center.z, 3.8, 0.72, 0.69, angle);
      let face = V(Math.sin(angle), 0, Math.cos(angle));
      for (let k = -2; k <= 2; k++) {
        let w = center
          .clone()
          .addScaledVector(delta, k * 0.73)
          .addScaledVector(face, 0.37);
        box(led, w.x, 38.18, w.z, 0.58, 0.53, 0.19, angle, 0xffffff, false);
      }
      halo(center.addScaledVector(face, 0.67), 10, 5.4);
    }
  }
}

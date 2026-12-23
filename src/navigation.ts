import { inCut } from "./tunnel";
import { inBed } from "./layout";
import { westOpening } from "./west";
import { level } from "./plaza";
import * as T from "three";
import { OrbitControls } from "three/addons/controls/OrbitControls.js";
import { V, camera, pi, clamp, sdf, obstacles, up, Vec } from "./core";
import { rise, depth, step, landing, divisions } from "./terraces";
export const modes = ["Walk", "Orbit", "Drone"];
export const stops = [
  [
    "Main Entrance",
    V(-119, 1.68 + level(-119, -4), -4),
    V(-84, 15.9, -4),
    0,
    55,
  ],
  ["Exterior Plaza", V(-158, 1.68 + level(-158, 39), 39), V(-99, 9, 2), 0, 49],
  [
    "Stadium Interior",
    V(40 + depth(21) + 0.051, rise(21) + 1.698, 38.625),
    V(-13, 9, -14),
    0,
    61,
  ],
  ["Pitch Level", V(-31.8, 1.68, 20.8), V(-36, 2.4, -5), 0, 57],
  ["Center Circle", V(0, 1.68, 0), V(0, 10.5, -64), 0, 53],
  [
    "Lower Seating Tier",
    V(-40 - depth(8) - 0.051, rise(8, true) + 1.698, 25.75),
    V(12, 7, -6),
    0,
    58,
  ],
  [
    "Upper Seating Tier",
    V(40 + depth(43) + 0.051, rise(43) + 1.698, 0),
    V(-7, 4.7, 0),
    0,
    62,
  ],
  ["Roof-Level Viewpoint", V(16, 87, -20), V(-4, 39, -79), 2, 59],
  ["Aerial Stadium Overview", V(-57, 256, 140), V(-11, 19, -4), 1, 49],
] as const;
const eye = 1.68;
type Arrival = readonly [string, Vec, Vec, number, number];
export type Access = {
  arrivals: readonly Arrival[];
  blocks: (x: number, z: number) => boolean;
};
export const standardAccess: Access = {
  arrivals: stops,
  blocks: (x, z) => sdf(x, z, 86.14, 107.8, 43) < 0,
};
let access = standardAccess;
export function useAccess(next: Access) {
  access = next;
}
export function surface(p: Vec, zone: number) {
  let { x, z } = p;
  if (zone === 3 || zone === 4) {
    if (
      Math.abs(x) > 37.55 ||
      Math.abs(z) > 55.91 ||
      (Math.abs(x) > 33.57 &&
        Math.abs(z) > 51.99 &&
        Math.abs(x) < 34.4 &&
        Math.abs(z) < 53.01)
    )
      return null;
    if (
      (Math.abs(x) < 4.03 && Math.abs(z) > 52.14) ||
      (x < -36.68 && Math.abs(Math.abs(z) - 12.33) < 8)
    )
      return null;
    return eye;
  }
  if (zone === 2 || zone === 5 || zone === 6) {
    const d = Math.abs(x) - 40;
    if (
      d < 0.22 ||
      d > depth(47) - 0.18 ||
      Math.abs(z) > 50.95 ||
      Math.sign(x) !== Math.sign(stops[zone][1].x)
    )
      return null;
    const aisle = Math.abs(z - Math.round(z / 12.875) * 12.875);
    let r =
      d < depth(24)
        ? Math.min(23, Math.floor(d / step))
        : Math.floor((d - 1.44) / step);
    const frac = (d - depth(r)) / (depth(r + 1) - depth(r));
    const west = x < 0;
    if (west && Math.abs(z) < 3 && r < 9) return null;
    if (landing(r, west)) return rise(r + 1, west) + eye;
    if (landing(r + 1, west) && frac > 0.06) return null;
    const portal =
      (r >= 24 && r <= 28) ||
      (west && westOpening(39 - Math.round(z / 12.875), r));
    if (portal && aisle < 1.73) return null;
    const path = portal ? aisle < 2.35 : aisle < 0.54;
    if (!path && frac > 0.21) return null;
    const n = divisions(r);
    return (
      rise(r, west) +
      eye +
      (Math.floor(frac * n) / n) * (rise(r + 1, west) - rise(r, west)) +
      0.018
    );
  }
  if (x < -176 || x > 99 || z < -120 || z > 111 || x + 0.747 * z < -162)
    return null;
  for (const [a, b, r, d] of obstacles)
    if (
      d
        ? Math.abs(x - a) < r && Math.abs(z - b) < d
        : Math.hypot(x - a, z - b) < r + 0.19
    )
      return null;
  if (inCut(x, z) || inBed(x, z)) return null;
  if (z >= -80 && z <= -25 && x >= -99.25 && x <= -93.25) {
    if (x < -98.69 || z > -25.34 || (z < -31 && x > -94.31)) return null;
    return eye + 5.1 * clamp((z + 80) / 49, 0, 1);
  }
  const progress = clamp((z - 58.74) / 13.19, 0, 1);
  if (z > 51.2 && z <= 72.39 && Math.abs(x + 98.1) < 5.66 + 1.8 * progress) {
    if (z < 51.94 || x < -103.15 - 1.8 * progress) return null;
    if (z < 58.7) return eye + 5.1;
    const t = (x + 98.1) / (5.36 + 1.8 * progress);
    if (Math.abs(t) > 0.934 || Math.abs(t) < 0.054) return null;
    return eye + clamp(Math.ceil((72.025 - z) / 0.445), 0, 30) * 0.17;
  }
  if (z > 52 && z < 58.5 && x > -93.2 && x < -91.4) return eye + 5.1;
  if (p.y < 3 && x > -94.62 && x < -80 && Math.abs(z + 4) < 6.13)
    return x < -86.61 ? eye : null;
  if (access.blocks(x, z)) return null;
  let deck = sdf(x, z, 93.25, 115, 49);
  if (deck < 0) return p.y < 3 ? null : eye + 5.1;
  if (deck < 1.01) return null;
  return eye + level(x, z);
}
const dir = V(),
  next = V(),
  lowest = V(-290, 0.25, -270),
  highest = V(285, 330, 270);
export class Navigator {
  orbit: OrbitControls;
  keys = new Set<string>();
  velocity = V();
  // Analog input from touch.ts: stick x = strafe, y = forward/back (-1 = forward).
  stick = new T.Vector2();
  lift = 0;
  run = false;
  zone = 8;
  mode = 1;
  speed = 20;
  canvas: HTMLCanvasElement;
  active = true;
  drag = false;
  moved = 0;
  dirty = true;
  targetHeight = 0;
  onJump = () => {}; // called before a teleport so the UI can crossfade
  constructor(
    el: HTMLCanvasElement,
    public updateUI: () => void,
  ) {
    this.canvas = el;
    this.orbit = this.newOrbit();
    camera.rotation.order = "YXZ";
    window.addEventListener("keydown", (e) => {
      if (
        !this.active ||
        e.altKey ||
        e.ctrlKey ||
        e.metaKey ||
        (e.target as Element)?.closest?.(
          "input,textarea,select,[contenteditable=true],#menu:not([hidden])",
        )
      )
        return;
      this.keys.add(e.code);
      if (!e.repeat && /^[1-9]$/.test(e.key)) this.go(+e.key - 1);
    });
    window.addEventListener("keyup", (e) => this.keys.delete(e.code));
    window.addEventListener("blur", () => {
      this.keys.clear();
      this.velocity.setScalar(0);
      this.drag = false;
    });
    el.addEventListener("pointerdown", (e) => {
      // Touch look and movement are handled by touch.ts.
      if (this.active && this.mode !== 1 && e.pointerType !== "touch") {
        this.drag = true;
        this.moved = 0;
      }
    });
    window.addEventListener("pointerup", (e) => {
      if (
        this.drag &&
        this.moved < 4 &&
        e.target === el &&
        !document.pointerLockElement &&
        e.pointerType === "mouse"
      )
        el.requestPointerLock?.()?.catch(() => {});
      this.drag = false;
    });
    window.addEventListener("pointermove", (e) => {
      if (
        !this.active ||
        this.mode === 1 ||
        e.pointerType === "touch" ||
        (!this.drag && !document.pointerLockElement)
      )
        return;
      let dx = e.movementX,
        dy = e.movementY;
      this.moved += Math.abs(dx) + Math.abs(dy);
      camera.rotation.y -= dx * 0.0023;
      camera.rotation.x = clamp(camera.rotation.x - dy * 0.0023, -1.54, 1.54);
      camera.rotation.z = 0;
      this.dirty = true;
    });
    el.addEventListener(
      "wheel",
      (e) => {
        if (this.active && this.mode === 2)
          this.speed = clamp(this.speed * Math.exp(-e.deltaY * 0.0017), 2, 90);
      },
      { passive: true },
    );
  }
  newOrbit() {
    let o = new OrbitControls(camera, this.canvas);
    o.minDistance = 42;
    o.maxDistance = 570;
    o.maxPolarAngle = pi * 0.493;
    o.enableDamping = true;
    o.dampingFactor = 0.119;
    o.addEventListener("change", () => (this.dirty = true));
    return o;
  }
  go(i: number) {
    const [, p, t, m, f] = access.arrivals[i];
    this.onJump();
    this.zone = i;
    this.mode = m;
    this.velocity.setScalar(0);
    this.keys.clear();
    this.drag = false;
    this.stick.set(0, 0);
    this.lift = 0;
    if (document.pointerLockElement) document.exitPointerLock();
    this.orbit.dispose();
    this.orbit = this.newOrbit();
    this.orbit.enabled = m === 1;
    camera.position.copy(p);
    camera.fov = f;
    camera.updateProjectionMatrix();
    camera.lookAt(t);
    this.targetHeight = p.y;
    this.orbit.target.copy(t);
    if (m === 1) this.orbit.update();
    this.dirty = true;
    this.updateUI();
  }
  switch(m: number) {
    if (m === this.mode) return;
    if (m === 0) {
      let valid = this.zone < 7 ? surface(camera.position, this.zone) : null;
      if (valid === null || Math.abs(valid - camera.position.y) > 5) {
        let idx = 0,
          best = Infinity;
        access.arrivals.slice(0, 7).forEach((a, i) => {
          let d = camera.position.distanceTo(a[1]);
          if (d < best) {
            best = d;
            idx = i;
          }
        });
        this.go(idx);
        return;
      }
      this.targetHeight = valid;
    }
    if (m === 1) {
      this.go(8);
      return;
    }
    this.mode = m;
    this.orbit.enabled = false;
    this.velocity.setScalar(0);
    this.dirty = true;
    this.updateUI();
  }
  tick(dt: number) {
    if (this.mode === 1) {
      this.orbit.update();
      return;
    }
    const pressed = (k: string) => Number(this.keys.has("Key" + k)),
      fast =
        this.run || this.keys.has("ShiftLeft") || this.keys.has("ShiftRight");
    dir
      .set(
        pressed("D") - pressed("A") + this.stick.x,
        0,
        pressed("S") - pressed("W") + this.stick.y,
      )
      .applyAxisAngle(up, camera.rotation.y);
    if (this.mode === 2) dir.y = pressed("E") - pressed("Q") + this.lift;
    const speed =
      this.mode === 2
        ? this.speed
        : this.zone === 2 || this.zone === 5 || this.zone === 6
          ? 1.18
          : 1.62;
    this.velocity.lerp(
      (dir.lengthSq() > 1 ? dir.normalize() : dir).multiplyScalar(
        speed * (fast ? 2.7 : 1),
      ),
      1 - Math.exp(-dt * 14),
    );
    if (
      this.velocity.lengthSq() < 0.0001 &&
      Math.abs(camera.position.y - this.targetHeight) < 0.001
    )
      return;
    this.dirty = true;
    if (this.active && this.mode === 2) {
      camera.position.addScaledVector(this.velocity, dt).clamp(lowest, highest);
      this.targetHeight = camera.position.y;
      return;
    }
    const n = Math.max(1, Math.ceil((this.velocity.length() * dt) / 0.095));
    for (let i = 0; i < n; i++)
      for (let axis of ["x", "z"] as const) {
        const p = next.copy(camera.position);
        p[axis] += (this.velocity[axis] * dt) / n;
        const h = surface(p, this.zone);
        if (h !== null && Math.abs(h - this.targetHeight) < 0.57) {
          camera.position[axis] = p[axis];
          this.targetHeight = h;
        }
      }
    camera.position.y = mixHeight(camera.position.y, this.targetHeight, dt);
  }
}
function mixHeight(a: number, b: number, dt: number) {
  return a + (b - a) * (1 - Math.exp(-dt * 19));
}
